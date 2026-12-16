import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  normalizeGithubIssues,
  parseRssItems,
  stripHtml,
  syncExternalKb,
} from "./sync_external_kb.mjs";

test("stripHtml cleans tags and entities", () => {
  const result = stripHtml("<p>Hello &amp; <b>World</b></p><br/>Line 2");
  assert.equal(result, "Hello & World\n\nLine 2");
});

test("parseRssItems extracts community feed items with scope and priority", () => {
  const xml = `
    <rss><channel>
      <item>
        <title>Lap counting issue</title>
        <link>https://community.example.com/threads/123</link>
        <description><![CDATA[<p>Increase min lap time to 2s.</p>]]></description>
        <pubDate>Mon, 01 Jan 2026 00:00:00 GMT</pubDate>
      </item>
    </channel></rss>
  `;
  const items = parseRssItems(xml, {
    id: "community-rss",
    name: "Community Feed - RC",
    sourceScope: "community_feed",
    priority: 0.4,
    maxItems: 10,
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Lap counting issue");
  assert.equal(items[0].sourceScope, "community_feed");
  assert.equal(items[0].priority, 0.4);
  assert.match(items[0].content, /Increase min lap time/);
});

test("normalizeGithubIssues excludes pull requests", () => {
  const normalized = normalizeGithubIssues(
    [
      { number: 1, title: "Bug report", body: "Crash", html_url: "https://example/1" },
      { number: 2, title: "PR", pull_request: {}, html_url: "https://example/2" },
    ],
    "owner/repo",
  );
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].id, "github-issue:1");
});

test("syncExternalKb preserves prior items when fetcher fails", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rcai-sync-"));
  fs.mkdirSync(path.join(tmp, "assistant_kb"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "assistant_kb", "sources.json"),
    JSON.stringify({
      github: { repo: "o/r", issues: { enabled: true } },
      forums: [{ id: "sf", name: "SF", rssUrl: "https://sf/rss", enabled: true }],
    }),
  );
  fs.writeFileSync(
    path.join(tmp, "assistant_kb", "forum_digest.json"),
    JSON.stringify({
      updatedAt: "2026-01-01T00:00:00Z",
      items: [{ id: "sf:1", sourceId: "sf", title: "Cached", content: "Kept" }],
    }),
  );

  const out = await syncExternalKb({
    rootDir: tmp,
    fetcher: async () => {
      throw new Error("Network down");
    },
  });
  assert.equal(out.items.length, 1);
  assert.equal(out.items[0].title, "Cached");
});

test("syncExternalKb purges cached items from removed forum sources", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rcai-purge-"));
  fs.mkdirSync(path.join(tmp, "assistant_kb"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "assistant_kb", "sources.json"),
    JSON.stringify({
      github: { repo: "o/r", issues: { enabled: true } },
      forums: [],
    }),
  );
  fs.writeFileSync(
    path.join(tmp, "assistant_kb", "forum_digest.json"),
    JSON.stringify({
      updatedAt: "2026-01-01T00:00:00Z",
      items: [
        { id: "old:1", sourceId: "removed-forum", title: "Old Forum", content: "Drop me" },
        { id: "github-issue:1", sourceId: "github-issues", title: "GH", content: "Keep me" },
      ],
    }),
  );

  const out = await syncExternalKb({
    rootDir: tmp,
    fetcher: async () => {
      throw new Error("Network down");
    },
  });
  assert.equal(out.items.length, 1);
  assert.equal(out.items[0].sourceId, "github-issues");
});
