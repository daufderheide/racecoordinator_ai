import assert from "node:assert/strict";
import test from "node:test";
import worker from "./index.js";

function createMemoryR2() {
  const store = new Map();
  return {
    store,
    async put(key, value, options = {}) {
      const bytes =
        value instanceof Uint8Array ? value : new Uint8Array(value);
      store.set(key, {
        body: bytes,
        httpMetadata: options.httpMetadata || {},
      });
    },
    async get(key) {
      return store.get(key) || null;
    },
  };
}

function createMemoryKv() {
  const map = new Map();
  return {
    async get(key) {
      return map.get(key) ?? null;
    },
    async put(key, value) {
      map.set(key, value);
    },
  };
}

test("POST /api/report stores screenshots and logs in R2 and creates a GitHub issue", async () => {
  const r2 = createMemoryR2();
  const kv = createMemoryKv();
  let capturedFetch = null;

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    capturedFetch = { url, init };
    return new Response(
      JSON.stringify({
        number: 142,
        html_url: "https://github.com/daufderheide/racecoordinator_ai/issues/142",
      }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const pngBase64 = btoa("fake-png-bytes");
    const req = new Request("https://relay.example.workers.dev/api/report", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "CF-Connecting-IP": "1.2.3.4",
      },
      body: JSON.stringify({
        title: "[Track Editor] -- Cannot save lane colors",
        body: "### What happened?\nSaving resets lane 1 color.",
        includeLogs: true,
        logs: "2026-12-15 INFO Saved track\n2026-12-15 ERROR Validation failed",
        screenshots: [
          {
            filename: "capture.png",
            contentType: "image/png",
            dataBase64: pngBase64,
          },
        ],
      }),
    });

    const res = await worker.fetch(req, {
      GITHUB_TOKEN: "ghp_test_token",
      GITHUB_OWNER: "daufderheide",
      GITHUB_REPO: "racecoordinator_ai",
      ATTACHMENTS: r2,
      RATE_LIMIT: kv,
    });

    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.issueNumber, 142);
    assert.equal(
      json.issueUrl,
      "https://github.com/daufderheide/racecoordinator_ai/issues/142",
    );
    assert.ok(json.reportId);

    assert.equal(
      capturedFetch.url,
      "https://api.github.com/repos/daufderheide/racecoordinator_ai/issues",
    );
    const sentIssue = JSON.parse(capturedFetch.init.body);
    assert.equal(sentIssue.title, "[Track Editor] -- Cannot save lane colors");
    assert.match(sentIssue.body, /Saving resets lane 1 color\./);
    assert.match(
      sentIssue.body,
      new RegExp(
        `!\\[Screenshot 1\\]\\(https://relay\\.example\\.workers\\.dev/attachments/${json.reportId}/screenshot-1\\.png\\)`,
      ),
    );
    assert.match(sentIssue.body, /Download full scrubbed log/);
    assert.match(sentIssue.body, /ERROR Validation failed/);

    // Verify attachment GET endpoint serves the stored screenshot
    const getRes = await worker.fetch(
      new Request(
        `https://relay.example.workers.dev/attachments/${json.reportId}/screenshot-1.png`,
      ),
      { ATTACHMENTS: r2 },
    );
    assert.equal(getRes.status, 200);
    assert.equal(getRes.headers.get("Content-Type"), "image/png");
    assert.equal(await getRes.text(), "fake-png-bytes");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("POST /api/report omits logs when user opts out", async () => {
  const r2 = createMemoryR2();
  let sentIssue = null;

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    sentIssue = JSON.parse(init.body);
    return new Response(
      JSON.stringify({
        number: 143,
        html_url: "https://github.com/daufderheide/racecoordinator_ai/issues/143",
      }),
      { status: 201 },
    );
  };

  try {
    const req = new Request("https://relay.example.workers.dev/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "[Raceday] -- Timer freeze",
        body: "Timer froze on heat 2.",
        includeLogs: false,
        logs: "should-not-be-included",
        screenshots: [],
      }),
    });

    const res = await worker.fetch(req, {
      GITHUB_TOKEN: "ghp_test",
      ATTACHMENTS: r2,
    });
    assert.equal(res.status, 201);
    assert.equal(r2.store.size, 0);
    assert.match(sentIssue.body, /User opted out of attaching logs/);
    assert.doesNotMatch(sentIssue.body, /should-not-be-included/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("POST /api/report enforces rate limits per IP", async () => {
  const kv = createMemoryKv();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ number: 1, html_url: "https://x/1" }), {
      status: 201,
    });

  try {
    for (let i = 0; i < 5; i++) {
      const res = await worker.fetch(
        new Request("https://relay.example.workers.dev/api/report", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "CF-Connecting-IP": "9.9.9.9",
          },
          body: JSON.stringify({
            title: `Bug ${i}`,
            body: "Details",
            includeLogs: false,
          }),
        }),
        { GITHUB_TOKEN: "ghp_test", RATE_LIMIT: kv },
      );
      assert.equal(res.status, 201);
    }

    const blocked = await worker.fetch(
      new Request("https://relay.example.workers.dev/api/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "CF-Connecting-IP": "9.9.9.9",
        },
        body: JSON.stringify({
          title: "Bug 6",
          body: "Details",
          includeLogs: false,
        }),
      }),
      { GITHUB_TOKEN: "ghp_test", RATE_LIMIT: kv },
    );
    assert.equal(blocked.status, 429);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("POST /api/report rejects unsupported screenshot MIME types", async () => {
  const r2 = createMemoryR2();
  const req = new Request("https://relay.example.workers.dev/api/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Bad attachment",
      body: "Details",
      includeLogs: false,
      screenshots: [
        {
          filename: "bad.svg",
          contentType: "image/svg+xml",
          dataBase64: btoa("<svg/>"),
        },
      ],
    }),
  });

  const res = await worker.fetch(req, {
    GITHUB_TOKEN: "ghp_test",
    ATTACHMENTS: r2,
  });
  assert.equal(res.status, 400);
});

test("GET /api/github-user verifies existing GitHub account and rejects missing ones", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (url.endsWith("/users/daufderheide")) {
      return new Response(
        JSON.stringify({
          login: "daufderheide",
          name: "Dave Aufderheide",
          avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
        }),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
  };

  try {
    const okRes = await worker.fetch(
      new Request("https://relay.example.workers.dev/api/github-user?username=@daufderheide"),
      { GITHUB_TOKEN: "ghp_test" },
    );
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.exists, true);
    assert.equal(okJson.login, "daufderheide");
    assert.equal(okJson.name, "Dave Aufderheide");

    const missingRes = await worker.fetch(
      new Request("https://relay.example.workers.dev/api/github-user?username=no-such-user-xyz"),
      { GITHUB_TOKEN: "ghp_test" },
    );
    assert.equal(missingRes.status, 404);
    const missingJson = await missingRes.json();
    assert.equal(missingJson.exists, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("POST /api/report includes Reported by @username when provided", async () => {
  let sentIssue = null;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    sentIssue = JSON.parse(init.body);
    return new Response(
      JSON.stringify({ number: 200, html_url: "https://github.com/daufderheide/racecoordinator_ai/issues/200" }),
      { status: 201 },
    );
  };

  try {
    const res = await worker.fetch(
      new Request("https://relay.example.workers.dev/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "[Raceday] -- Issue",
          body: "Details",
          githubUsername: "@daufderheide",
          includeLogs: false,
        }),
      }),
      { GITHUB_TOKEN: "ghp_test" },
    );
    assert.equal(res.status, 201);
    assert.match(sentIssue.body, /^\*\*Reported by:\*\* @daufderheide/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
