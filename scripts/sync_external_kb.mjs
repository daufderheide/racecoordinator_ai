#!/usr/bin/env node
/**
 * Syncs external knowledge sources configured in assistant_kb/sources.json
 * (GitHub repository issues and any explicitly authorized RSS feeds) into assistant_kb/forum_digest.json.
 *
 * Designed for scheduled GitHub Actions: safe if a site is temporarily unreachable
 * (preserves previously synced items unless valid fresh data is retrieved).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

export function stripHtml(html) {
  if (!html) return "";
  return String(html)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseRssItems(xml, source) {
  if (!xml || typeof xml !== "string") return [];
  const items = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const extract = (tag) => {
      const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i").exec(
        block,
      );
      return m ? stripHtml(m[1]) : "";
    };
    const title = extract("title");
    const link = extract("link");
    const description = extract("description") || extract("content:encoded");
    const pubDate = extract("pubDate");
    if (!title && !description) continue;
    items.push({
      id: `${source.id}:${Buffer.from(link || title).toString("base64url").slice(0, 20)}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceScope: source.sourceScope || "forum",
      priority: typeof source.priority === "number" ? source.priority : 0.4,
      title,
      url: link || source.url,
      content: description.slice(0, 1800),
      publishedAt: pubDate || null,
      minVersion: "1.0.0",
    });
    if (items.length >= (source.maxItems || 40)) break;
  }
  return items;
}

export function normalizeGithubIssues(issues, repo, maxItems = 60) {
  if (!Array.isArray(issues)) return [];
  return issues
    .filter((issue) => issue && !issue.pull_request && issue.title)
    .slice(0, maxItems)
    .map((issue) => {
      const body = stripHtml(issue.body || "").slice(0, 1500);
      return {
        id: `github-issue:${issue.number}`,
        sourceId: "github-issues",
        sourceName: `GitHub Issues (${repo})`,
        sourceScope: "rcai_github_issue",
        priority: 0.75,
        title: `#${issue.number}: ${issue.title}`,
        url: issue.html_url,
        content: body || issue.title,
        publishedAt: issue.updated_at || issue.created_at || null,
        minVersion: "1.0.0",
      };
    });
}

async function fetchText(url, headers = {}) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "RaceCoordinatorAI-KB-Sync/1.0",
      ...headers,
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return await res.text();
}

export async function syncExternalKb({
  rootDir = ROOT_DIR,
  fetcher = fetchText,
} = {}) {
  const sourcesPath = path.join(rootDir, "assistant_kb", "sources.json");
  const digestPath = path.join(rootDir, "assistant_kb", "forum_digest.json");

  const sources = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
  let previous = { updatedAt: null, items: [] };
  if (fs.existsSync(digestPath)) {
    try {
      previous = JSON.parse(fs.readFileSync(digestPath, "utf8"));
    } catch {
      previous = { updatedAt: null, items: [] };
    }
  }

  const activeSourceIds = new Set();
  if (sources.github?.issues?.enabled && sources.github?.repo) {
    activeSourceIds.add("github-issues");
  }
  for (const forum of sources.forums || []) {
    if (forum && forum.enabled !== false && forum.rssUrl && forum.id) {
      activeSourceIds.add(forum.id);
    }
  }

  const bySource = new Map();
  for (const item of previous.items || []) {
    if (!item?.sourceId || !activeSourceIds.has(item.sourceId)) continue;
    if (!bySource.has(item.sourceId)) bySource.set(item.sourceId, []);
    bySource.get(item.sourceId).push(item);
  }

  // Sync GitHub Issues if enabled
  if (sources.github?.issues?.enabled && sources.github?.repo) {
    try {
      const url = `https://api.github.com/repos/${sources.github.repo}/issues?state=${sources.github.issues.state || "all"}&per_page=${sources.github.issues.maxItems || 60}&sort=updated`;
      const headers = process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {};
      const json = JSON.parse(await fetcher(url, headers));
      const normalized = normalizeGithubIssues(
        json,
        sources.github.repo,
        sources.github.issues.maxItems || 60,
      );
      if (normalized.length > 0) {
        bySource.set("github-issues", normalized);
      }
    } catch (err) {
      console.warn(`[sync_external_kb] GitHub issues sync skipped: ${err.message}`);
    }
  }

  // Sync configured forums
  for (const forum of sources.forums || []) {
    if (forum.enabled === false || !forum.rssUrl) continue;
    try {
      const xml = await fetcher(forum.rssUrl);
      const parsed = parseRssItems(xml, forum);
      if (parsed.length > 0) {
        bySource.set(forum.id, parsed);
      }
    } catch (err) {
      console.warn(
        `[sync_external_kb] Forum sync skipped for ${forum.id}: ${err.message}`,
      );
    }
  }

  const mergedItems = Array.from(bySource.values()).flat();
  const output = {
    updatedAt: new Date().toISOString(),
    items: mergedItems,
  };
  fs.writeFileSync(digestPath, JSON.stringify(output, null, 2) + "\n", "utf8");
  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  syncExternalKb()
    .then((res) => {
      console.log(
        `Synced external KB: ${res.items.length} items at ${res.updatedAt}`,
      );
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
