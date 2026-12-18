import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildKnowledgeBase,
  buildKnowledgeBaseWithVectors,
  checkKnowledgeBaseFreshness,
  chunkMarkdown,
  detectDocLocale,
  guidePriority,
  pageFromSectionFooter,
  quantizeVectorToInt8Base64,
  SUPPORTED_LOCALES,
  withFooterPage,
} from "./build_kb.mjs";

test("detectDocLocale detects localized and English markdown files", () => {
  assert.deepEqual(detectDocLocale("race-editor.md"), {
    baseName: "race-editor",
    locale: "en",
  });
  assert.deepEqual(detectDocLocale("race-editor.de.md"), {
    baseName: "race-editor",
    locale: "de",
  });
  assert.equal(detectDocLocale("image.png"), null);
});

test("chunkMarkdown splits headings and strips mkdocs anchors", () => {
  const md = [
    "# Race Editor",
    "",
    "Intro paragraph that is long enough to be kept as a chunk.",
    "",
    "## Heat Scoring {: #heat-scoring }",
    "",
    "Choose Lap or Timed mode to decide how heats end.",
  ].join("\n");

  const chunks = chunkMarkdown(md, {
    docId: "race-editor",
    locale: "en",
    sourceType: "help_center",
    sourceName: "Help Center",
    page: "race-editor",
    slug: "/help/race-editor/",
  });
  assert.equal(chunks.length, 2);
  assert.equal(chunks[1].title, "Race Editor — Heat Scoring");
  assert.equal(chunks[1].url, "/help/race-editor/#heat-scoring");
  assert.equal(chunks[1].page, "race-editor");
});

test("buildKnowledgeBase creates per-locale bundles and manifest", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rcai-kb-"));
  const out = path.join(tmp, "out");
  fs.mkdirSync(path.join(tmp, "help_center", "docs"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "assistant_kb", "guides"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "VERSION"), "1.2.0\n");
  fs.writeFileSync(
    path.join(tmp, "help_center", "docs", "race-editor.md"),
    "# Race Editor\n\nConfigure race heats and fuel simulation settings here.",
  );
  fs.writeFileSync(
    path.join(tmp, "assistant_kb", "recipes.json"),
    JSON.stringify([{ id: "r1", page: "race-editor", title: "Recipe", changes: [] }]),
  );

  const manifest = buildKnowledgeBase({ rootDir: tmp, outDirs: [out] });
  assert.equal(manifest.appVersion, "1.2.0");
  assert.equal(Object.keys(manifest.locales).length, SUPPORTED_LOCALES.length);
  const enBundle = JSON.parse(fs.readFileSync(path.join(out, "kb-en.json"), "utf8"));
  assert.ok(enBundle.chunks.length >= 1);
  assert.equal(enBundle.recipes.length, 1);

  assert.equal(checkKnowledgeBaseFreshness({ rootDir: tmp, targetDir: out }).fresh, true);
  fs.writeFileSync(
    path.join(tmp, "help_center", "docs", "race-editor.md"),
    "# Race Editor\n\nUpdated docs content that invalidates cached KB.",
  );
  const stale = checkKnowledgeBaseFreshness({ rootDir: tmp, targetDir: out });
  assert.equal(stale.fresh, false);
  assert.ok(stale.staleLocales.includes("en"));
});

test("guide sections take their page from the Page footer line", () => {
  assert.equal(
    pageFromSectionFooter("Reset to Factory.\n\nPage: `database-manager`"),
    "database-manager",
  );
  assert.equal(
    pageFromSectionFooter("Steps...\nPages: `race-editor`, `raceday-setup`"),
    "race-editor",
  );
  assert.equal(pageFromSectionFooter("No footer here."), null);
  assert.equal(
    withFooterPage({ content: "x\nPage: `track-editor`", page: null }).page,
    "track-editor",
  );
  const untouched = { content: "no footer", page: "race-editor" };
  assert.equal(withFooterPage(untouched), untouched);
});

test("FAQ entries rank above other guides and raw docs", () => {
  assert.equal(guidePriority("faq"), 1.25);
  assert.equal(guidePriority("walkthroughs"), 0.95);
  assert.equal(guidePriority("track-hardware-guide"), 0.95);
});

test("quantizeVectorToInt8Base64 normalizes and encodes signed int8 vectors", () => {
  const b64 = quantizeVectorToInt8Base64([0, 3, -4]);
  const buf = Buffer.from(b64, "base64");
  assert.equal(buf.length, 3);
  const ints = new Int8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  assert.equal(ints[0], 0);
  assert.equal(ints[1], 95);
  assert.equal(ints[2], -127);
});

test("buildKnowledgeBaseWithVectors deduplicates identical texts and updates dist manifest", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rcai-kb-vec-"));
  const out = path.join(tmp, "out");
  const distOut = path.join(tmp, "dist");
  fs.mkdirSync(path.join(tmp, "help_center", "docs"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "assistant_kb", "guides"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "VERSION"), "1.2.0\n");
  fs.writeFileSync(
    path.join(tmp, "help_center", "docs", "race-editor.md"),
    "# Race Editor\n\nConfigure practice mode and heat rotation options.",
  );

  const seenBatches = [];
  const fakeFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    seenBatches.push(body.texts);
    return {
      ok: true,
      async json() {
        return {
          model: "@cf/baai/bge-m3",
          dimensions: 4,
          vectors: body.texts.map(() => [0.5, 0.5, 0.5, 0.5]),
        };
      },
    };
  };

  const result = await buildKnowledgeBaseWithVectors({
    rootDir: tmp,
    outDirs: [out, distOut],
    vectorOutDirs: [distOut],
    adminToken: "test-admin-secret",
    fetchImpl: fakeFetch,
  });

  assert.equal(result.vectorsBuilt, true);
  // English race-editor fallback chunk is identical across all 7 locales -> embedded once!
  assert.equal(seenBatches.length, 1);
  assert.equal(seenBatches[0].length, 1);

  const distManifest = JSON.parse(fs.readFileSync(path.join(distOut, "kb-manifest.json"), "utf8"));
  assert.equal(distManifest.locales.en.vectorFile, "kb-vectors-en.json");
  assert.ok(distManifest.locales.en.vectorSha256);

  const vecBundle = JSON.parse(fs.readFileSync(path.join(distOut, "kb-vectors-en.json"), "utf8"));
  assert.equal(vecBundle.model, "@cf/baai/bge-m3");
  assert.equal(vecBundle.dimensions, 4);
  assert.equal(Object.keys(vecBundle.vectors).length, result.bundlesByLocale.en.chunks.length);
});
