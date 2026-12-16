#!/usr/bin/env node
/**
 * Builds version-aware, per-locale Knowledge Base bundles for Race Coordinator AI:
 *   - help_center/docs/*.md across all 7 languages (en, de, es, fr, it, nl, pt)
 *   - assistant_kb/guides/*.md + root documentation files listed in sources.json
 *   - assistant_kb/forum_digest.json (GitHub Issues & authorized feeds)
 *   - assistant_kb/recipes.json (deterministic Diff-Only configuration recipes)
 *
 * Writes:
 *   1. assistant_kb/dist/kb-manifest.json & kb-<lang>.json (for GitHub Pages online updates)
 *   2. server/src/main/resources/assistant_kb/... (for packaged offline fallback)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

export const SUPPORTED_LOCALES = ["en", "de", "es", "fr", "it", "nl", "pt"];

export function detectDocLocale(filename) {
  const m = /^(.+?)\.([a-z]{2})\.md$/i.exec(filename);
  if (m && SUPPORTED_LOCALES.includes(m[2].toLowerCase())) {
    return { baseName: m[1], locale: m[2].toLowerCase() };
  }
  if (filename.endsWith(".md")) {
    return { baseName: filename.slice(0, -3), locale: "en" };
  }
  return null;
}

export function cleanMarkdown(text) {
  return String(text || "")
    .replace(/\{:\s*#[^}]+\}/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function chunkMarkdown(markdown, meta) {
  const lines = String(markdown || "").split(/\r?\n/);
  const chunks = [];
  let docTitle = meta.defaultTitle || "";
  let currentHeading = "";
  let currentAnchor = "";
  let buffer = [];

  const flush = () => {
    const body = cleanMarkdown(buffer.join("\n"));
    if (!body || body.length < 25) {
      buffer = [];
      return;
    }
    const title = currentHeading || docTitle || meta.sourceName;
    const slug = meta.slug || "";
    const url = currentAnchor ? `${slug}#${currentAnchor}` : slug;
    chunks.push({
      id: `${meta.sourceType}:${meta.locale}:${meta.docId}:${chunks.length}`,
      title: docTitle && currentHeading && docTitle !== currentHeading
        ? `${docTitle} — ${currentHeading}`
        : title,
      content: body.slice(0, 1800),
      sourceType: meta.sourceType,
      sourceName: meta.sourceName,
      sourceScope: meta.sourceScope || "rcai_docs",
      page: meta.page || null,
      url,
      priority: meta.priority ?? 1.0,
      minVersion: meta.minVersion || "1.0.0",
      maxVersion: meta.maxVersion || null,
    });
    buffer = [];
  };

  for (const line of lines) {
    const h1 = /^#\s+(.+)$/.exec(line);
    const h23 = /^(#{2,3})\s+(.+)$/.exec(line);
    if (h1) {
      flush();
      const raw = h1[1].replace(/\{:\s*#([^}]+)\}/, "").trim();
      if (!docTitle) docTitle = raw;
      currentHeading = raw;
      currentAnchor = "";
      continue;
    }
    if (h23) {
      flush();
      const anchorMatch = /\{:\s*#([^}\s]+)\s*\}/.exec(h23[2]);
      currentAnchor = anchorMatch ? anchorMatch[1] : "";
      currentHeading = h23[2].replace(/\{:\s*#[^}]+\}/, "").trim();
      continue;
    }
    buffer.push(line);
  }
  flush();
  return chunks;
}

/**
 * FAQ and walkthrough sections end with a line such as "Page: `database-manager`" or
 * "Pages: `race-editor`, `raceday-setup`". The first page named there becomes the chunk's page,
 * so the Assistant can offer the right "Open Recommended Page" button for that answer.
 */
export function pageFromSectionFooter(content) {
  const m = /^Pages?:\s*`([a-z0-9-]+)`/im.exec(String(content || ""));
  return m ? m[1] : null;
}

/**
 * Curated answers win over raw Help Center text: an FAQ entry written for a
 * question should come first when that question is asked.
 */
export function guidePriority(base) {
  if (base === "faq") return 1.25;
  return 0.95;
}

export function withFooterPage(chunk) {
  const footerPage = pageFromSectionFooter(chunk.content);
  return footerPage ? { ...chunk, page: footerPage } : chunk;
}

export function inferPageFromSlug(baseName) {
  const knownPages = new Set([
    "race-editor",
    "track-editor",
    "driver-editor",
    "team-editor",
    "car-editor",
    "event-editor",
    "season-editor",
    "layout-editor",
    "ui-editor",
    "asset-manager",
    "database-manager",
    "raceday-setup",
    "elo-explorer",
  ]);
  return knownPages.has(baseName) ? baseName : null;
}

export function buildKnowledgeBase({
  rootDir = ROOT_DIR,
  outDirs = [
    path.join(ROOT_DIR, "assistant_kb", "dist"),
    path.join(ROOT_DIR, "server", "src", "main", "resources", "assistant_kb"),
  ],
  write = true,
} = {}) {
  const versionPath = path.join(rootDir, "VERSION");
  const currentVersion = fs.existsSync(versionPath)
    ? fs.readFileSync(versionPath, "utf8").trim()
    : "1.0.0";

  const sourcesPath = path.join(rootDir, "assistant_kb", "sources.json");
  const sources = fs.existsSync(sourcesPath)
    ? JSON.parse(fs.readFileSync(sourcesPath, "utf8"))
    : {};

  const recipesPath = path.join(rootDir, "assistant_kb", "recipes.json");
  const recipes = fs.existsSync(recipesPath)
    ? JSON.parse(fs.readFileSync(recipesPath, "utf8"))
    : [];

  const digestPath = path.join(rootDir, "assistant_kb", "forum_digest.json");
  const forumDigest = fs.existsSync(digestPath)
    ? JSON.parse(fs.readFileSync(digestPath, "utf8"))
    : { items: [] };

  // Collect Help Center chunks grouped by locale
  const helpDocsDir = path.join(rootDir, "help_center", "docs");
  const helpChunksByLocale = new Map(SUPPORTED_LOCALES.map((l) => [l, []]));

  if (fs.existsSync(helpDocsDir)) {
    const files = fs.readdirSync(helpDocsDir).sort();
    for (const file of files) {
      const parsed = detectDocLocale(file);
      if (!parsed) continue;
      const fullPath = path.join(helpDocsDir, file);
      if (!fs.statSync(fullPath).isFile()) continue;
      const content = fs.readFileSync(fullPath, "utf8");
      const slug =
        parsed.baseName === "index"
          ? "/help/"
          : `/help/${parsed.locale === "en" ? "" : `${parsed.locale}/`}${parsed.baseName}/`;
      const chunks = chunkMarkdown(content, {
        docId: parsed.baseName,
        locale: parsed.locale,
        sourceType: "help_center",
        sourceName: "Help Center",
        sourceScope: "rcai_docs",
        page: inferPageFromSlug(parsed.baseName),
        slug,
        priority: 1.0,
        minVersion: "1.0.0",
      });
      helpChunksByLocale.get(parsed.locale).push(...chunks);
    }
  }

  // Shared English KB guides & root repo docs (used as fallback across locales)
  const sharedChunks = [];
  const guidesDir = path.join(rootDir, "assistant_kb", "guides");
  if (fs.existsSync(guidesDir)) {
    for (const file of fs.readdirSync(guidesDir).sort()) {
      if (!file.endsWith(".md")) continue;
      const content = fs.readFileSync(path.join(guidesDir, file), "utf8");
      const base = file.replace(/\.md$/, "");
      const guideChunks = chunkMarkdown(content, {
        docId: base,
        locale: "en",
        sourceType: "kb_guide",
        sourceName: "RC AI Assistant Guide",
        sourceScope: "rcai_kb",
        page: base.includes("race")
          ? "race-editor"
          : base.includes("track")
            ? "track-editor"
            : null,
        slug: "",
        priority: guidePriority(base),
        minVersion: "1.0.0",
      });
      sharedChunks.push(...guideChunks.map(withFooterPage));
    }
  }

  for (const relDoc of sources.github?.includeDocs || []) {
    const fullPath = path.join(rootDir, relDoc);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    const base = path.basename(relDoc, ".md").toLowerCase();
    sharedChunks.push(
      ...chunkMarkdown(content, {
        docId: `repo-${base}`,
        locale: "en",
        sourceType: "repo_doc",
        sourceName: relDoc,
        sourceScope: "rcai_docs",
        page: null,
        slug: `https://github.com/${sources.github?.repo || "daufderheide/racecoordinator_ai"}/blob/main/${relDoc}`,
        priority: 0.85,
        minVersion: "1.0.0",
      }),
    );
  }

  const externalChunks = (forumDigest.items || []).map((item) => ({
    id: item.id,
    title: item.title,
    content: item.content,
    sourceType: item.sourceScope === "rcai_github_issue" ? "github_issue" : "forum",
    sourceName: item.sourceName,
    sourceScope: item.sourceScope || "rcai_github_issue",
    page: null,
    url: item.url || "",
    priority: typeof item.priority === "number" ? item.priority : 0.4,
    minVersion: item.minVersion || "1.0.0",
    maxVersion: item.maxVersion || null,
  }));

  if (write) {
    for (const dir of outDirs) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const manifestLocales = {};
  const bundlesByLocale = {};
  const generatedAt = new Date().toISOString();

  for (const locale of SUPPORTED_LOCALES) {
    const localeHelp = helpChunksByLocale.get(locale) || [];
    // Include English Help Center fallback only for pages missing in that locale
    const existingPages = new Set(localeHelp.map((c) => c.page).filter(Boolean));
    const enFallbackHelp =
      locale === "en"
        ? []
        : (helpChunksByLocale.get("en") || []).filter(
            (c) => c.page && !existingPages.has(c.page),
          );

    const bundle = {
      schemaVersion: 1,
      locale,
      generatedAt,
      appVersion: currentVersion,
      chunks: [...localeHelp, ...enFallbackHelp, ...sharedChunks, ...externalChunks],
      recipes,
    };
    bundlesByLocale[locale] = bundle;

    const json = JSON.stringify(bundle);
    const sha256 = crypto.createHash("sha256").update(json).digest("hex");
    const filename = `kb-${locale}.json`;
    manifestLocales[locale] = {
      file: filename,
      sha256,
      chunkCount: bundle.chunks.length,
      recipeCount: bundle.recipes.length,
    };

    if (write) {
      for (const dir of outDirs) {
        fs.writeFileSync(path.join(dir, filename), json, "utf8");
      }
    }
  }

  const manifest = {
    schemaVersion: 1,
    generatedAt,
    appVersion: currentVersion,
    locales: manifestLocales,
  };
  const manifestJson = JSON.stringify(manifest, null, 2) + "\n";
  if (write) {
    for (const dir of outDirs) {
      fs.writeFileSync(path.join(dir, "kb-manifest.json"), manifestJson, "utf8");
    }
  }

  return { ...manifest, bundlesByLocale };
}

export function checkKnowledgeBaseFreshness({
  rootDir = ROOT_DIR,
  targetDir = path.join(ROOT_DIR, "server", "src", "main", "resources", "assistant_kb"),
} = {}) {
  const built = buildKnowledgeBase({ rootDir, outDirs: [], write: false });
  const staleLocales = [];
  for (const locale of SUPPORTED_LOCALES) {
    const filePath = path.join(targetDir, `kb-${locale}.json`);
    if (!fs.existsSync(filePath)) {
      staleLocales.push(`${locale} (missing)`);
      continue;
    }
    const existing = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const expected = built.bundlesByLocale[locale];
    if (
      existing.appVersion !== expected.appVersion ||
      JSON.stringify(existing.chunks) !== JSON.stringify(expected.chunks) ||
      JSON.stringify(existing.recipes) !== JSON.stringify(expected.recipes)
    ) {
      staleLocales.push(locale);
    }
  }
  return { fresh: staleLocales.length === 0, staleLocales };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  if (process.argv.includes("--check")) {
    const res = checkKnowledgeBaseFreshness();
    if (!res.fresh) {
      console.error(
        `Stale Assistant KB bundles (${res.staleLocales.join(", ")}). Run: node scripts/build_kb.mjs`,
      );
      process.exit(1);
    }
    console.log("Assistant KB bundles are up to date.");
  } else {
    const manifest = buildKnowledgeBase();
    console.log(
      `Built Assistant KB v${manifest.appVersion} (${Object.keys(manifest.locales).length} locales, en chunks=${manifest.locales.en?.chunkCount})`,
    );
  }
}
