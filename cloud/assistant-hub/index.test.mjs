import assert from "node:assert/strict";
import test from "node:test";
import {
  extractJsonFromModelOutput,
  extractStructuredAiReply,
  handleRequest,
} from "./index.js";

function createMemoryKv() {
  const store = new Map();
  return {
    async get(key) {
      return store.get(key) ?? null;
    },
    async put(key, value) {
      store.set(key, value);
    },
  };
}

test("extractJsonFromModelOutput parses fenced and raw JSON", () => {
  assert.deepEqual(
    extractJsonFromModelOutput('```json\n{"answer":"ok","proposedChanges":[]}\n```'),
    { answer: "ok", proposedChanges: [] },
  );
  assert.deepEqual(
    extractJsonFromModelOutput('Prefix {"answer":"hi"} suffix'),
    { answer: "hi" },
  );
});

test("extractStructuredAiReply handles Workers AI object response and OpenAI choices", () => {
  const objReply = extractStructuredAiReply({
    choices: [{ message: { content: '{"answer":"raw"}' } }],
    response: { answer: "Clean parsed answer", navigateTo: "/elo-explorer" },
  });
  assert.equal(objReply.parsed.answer, "Clean parsed answer");

  const choicesReply = extractStructuredAiReply({
    id: "chatcmpl-1",
    choices: [
      {
        message: {
          role: "assistant",
          content: '{"answer":"From choices","proposedChanges":[]}',
        },
      },
    ],
  });
  assert.equal(choicesReply.parsed.answer, "From choices");
});

test("health endpoint returns ok", async () => {
  const res = await handleRequest(new Request("https://worker.test/health"), {
    AI_MODEL: "@cf/meta/llama-3.1-8b-instruct-fast",
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.equal(body.version, "2026-12-16.2");
});

test("POST /api/assistant/ask returns structured response and enforces daily quota", async () => {
  const kv = createMemoryKv();
  let capturedPrompt = "";
  const env = {
    DAILY_LIMIT: "1",
    ASSISTANT_LIMITS: kv,
    AI: {
      async run(_model, input) {
        capturedPrompt = input?.messages?.[1]?.content || "";
        return {
          response: {
            answer: "Set finish method to Timed and finish value to 180.",
            proposedChanges: [{ path: "heat_scoring.finish_value", value: 180, reason: "3 min" }],
            helpStepIds: ["heat-scoring-section"],
            navigateTo: "/raceday-setup",
          },
        };
      },
    },
  };

  const req1 = new Request("https://worker.test/api/assistant/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RCAI-Installation-Id": "inst-1",
    },
    body: JSON.stringify({
      question: "Make heats 3 minutes",
      page: "raceday-setup",
      appVersion: "1.2.0",
      uiTargets: [{ id: "finish-value-input", label: "Finish Value" }],
    }),
  });
  const res1 = await handleRequest(req1, env);
  assert.equal(res1.status, 200);
  const body1 = await res1.json();
  assert.equal(body1.answer, "Set finish method to Timed and finish value to 180.");
  assert.equal(body1.navigateTo, null);
  assert.equal(body1.proposedChanges.length, 1);
  assert.deepEqual(body1.helpStepIds, ["heat-scoring-section"]);
  assert.ok(capturedPrompt.includes("finish-value-input"));
  assert.equal(body1.remainingQuota, 0);

  const req2 = new Request("https://worker.test/api/assistant/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RCAI-Installation-Id": "inst-1",
    },
    body: JSON.stringify({ question: "Another question" }),
  });
  const res2 = await handleRequest(req2, env);
  assert.equal(res2.status, 429);
  const body2 = await res2.json();
  assert.equal(body2.error, "DAILY_QUOTA_EXCEEDED");
});

test("ELEVATED_INSTALLATIONS applies ELEVATED_DAILY_LIMIT only to matching installation IDs", async () => {
  const kv = createMemoryKv();
  const env = {
    DAILY_LIMIT: "1",
    ELEVATED_INSTALLATIONS: "dev-mac-1",
    ELEVATED_DAILY_LIMIT: "5",
    ASSISTANT_LIMITS: kv,
    AI: {
      async run() {
        return { response: { answer: "Ok", proposedChanges: [], helpStepIds: [] } };
      },
    },
  };

  for (let i = 0; i < 2; i++) {
    const res = await handleRequest(
      new Request("https://worker.test/api/assistant/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-RCAI-Installation-Id": "dev-mac-1" },
        body: JSON.stringify({ question: `Q${i}` }),
      }),
      env,
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.remainingQuota, 5 - (i + 1));
  }
});

test("DEV_BYPASS_TOKENS grants unrestricted quota for any listed token only", async () => {
  const kv = createMemoryKv();
  const env = {
    DAILY_LIMIT: "1",
    DEV_BYPASS_TOKENS: "dev-token-alice, dev-token-bob",
    ASSISTANT_LIMITS: kv,
    AI: {
      async run() {
        return { response: { answer: "Ok", proposedChanges: [], helpStepIds: [] } };
      },
    },
  };

  // Exhaust normal quota for this installation
  const first = await handleRequest(
    new Request("https://worker.test/api/assistant/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RCAI-Installation-Id": "dev-mac-2" },
      body: JSON.stringify({ question: "Q1" }),
    }),
    env,
  );
  assert.equal(first.status, 200);

  // Wrong token must still be rate-limited
  const blocked = await handleRequest(
    new Request("https://worker.test/api/assistant/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RCAI-Installation-Id": "dev-mac-2",
        "X-RCAI-Dev-Token": "wrong-token",
      },
      body: JSON.stringify({ question: "Q2" }),
    }),
    env,
  );
  assert.equal(blocked.status, 429);

  // Any token from the comma-separated list bypasses KV quota indefinitely
  for (const token of ["dev-token-alice", "dev-token-bob"]) {
    const bypassed = await handleRequest(
      new Request("https://worker.test/api/assistant/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-RCAI-Installation-Id": "dev-mac-2",
          "X-RCAI-Dev-Token": token,
        },
        body: JSON.stringify({ question: `Bypass ${token}` }),
      }),
      env,
    );
    assert.equal(bypassed.status, 200);
    const body = await bypassed.json();
    assert.equal(body.remainingQuota, null);
    assert.equal(body.quotaUnlimited, true);
  }
});

test("GET /api/assistant/quota reports remaining and unlimited status without incrementing", async () => {
  const counts = new Map();
  const env = {
    DAILY_LIMIT: "10",
    DEV_BYPASS_TOKENS: "dev-secret-1",
    ASSISTANT_LIMITS: {
      async get(key) {
        return counts.get(key) || null;
      },
      async put(key, value) {
        counts.set(key, value);
      },
    },
  };

  const before = await handleRequest(
    new Request("https://worker.test/api/assistant/quota", {
      method: "GET",
      headers: { "X-RCAI-Installation-Id": "user-1" },
    }),
    env,
  );
  assert.equal(before.status, 200);
  assert.deepEqual(await before.json(), {
    status: "ok",
    online: true,
    unlimited: false,
    remaining: 10,
    limit: 10,
  });

  // Reading quota did not consume a turn
  const second = await handleRequest(
    new Request("https://worker.test/api/assistant/quota", {
      method: "GET",
      headers: { "X-RCAI-Installation-Id": "user-1" },
    }),
    env,
  );
  assert.equal((await second.json()).remaining, 10);

  // Bypass token reports unlimited
  const unlimited = await handleRequest(
    new Request("https://worker.test/api/assistant/quota", {
      method: "GET",
      headers: {
        "X-RCAI-Installation-Id": "user-1",
        "X-RCAI-Dev-Token": "dev-secret-1",
      },
    }),
    env,
  );
  assert.deepEqual(await unlimited.json(), {
    status: "ok",
    online: true,
    unlimited: true,
    remaining: null,
    limit: null,
  });
});

test("extractJsonFromModelOutput strips <think> blocks even if braces appear inside thinking", () => {
  const raw =
    '<think>Consider {foo: 1} before outputting JSON.</think>\n{"answer":"Bereit.","createNew":true,"proposedChanges":[]}';
  assert.deepEqual(extractJsonFromModelOutput(raw), {
    answer: "Bereit.",
    createNew: true,
    proposedChanges: [],
  });
  const thoughtRaw =
    '<thought>Check {bar: 2} first.</thought>\n{"answer":"Listo.","createNew":false,"proposedChanges":[]}';
  assert.deepEqual(extractJsonFromModelOutput(thoughtRaw), {
    answer: "Listo.",
    createNew: false,
    proposedChanges: [],
  });
});

test("Gemma 4 disables default thinking overhead via chat_template_kwargs while Llama 3.1 omits it", async () => {
  const capturedInputs = [];
  const baseEnv = {
    DAILY_LIMIT: "10",
    ASSISTANT_LIMITS: createMemoryKv(),
    AI: {
      async run(model, input) {
        capturedInputs.push({ model, input });
        return {
          choices: [
            {
              message: {
                content: '{"answer":"Ok.","createNew":false,"proposedChanges":[],"helpStepIds":[],"navigateTo":null}',
              },
            },
          ],
        };
      },
    },
  };

  await handleRequest(
    new Request("https://worker.test/api/assistant/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RCAI-Installation-Id": "u1" },
      body: JSON.stringify({ question: "What is drift time?", page: "race-editor" }),
    }),
    { ...baseEnv, AI_MODEL: "@cf/google/gemma-4-26b-a4b-it" },
  );
  await handleRequest(
    new Request("https://worker.test/api/assistant/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RCAI-Installation-Id": "u2" },
      body: JSON.stringify({ question: "What is drift time?", page: "race-editor" }),
    }),
    { ...baseEnv, AI_MODEL: "@cf/meta/llama-3.1-8b-instruct-fast" },
  );

  assert.deepEqual(capturedInputs[0].input.chat_template_kwargs, { enable_thinking: false });
  assert.equal(capturedInputs[1].input.chat_template_kwargs, undefined);
});

test("POST /api/assistant/ask propagates createNew boolean and captures explicit createNew rule in prompt", async () => {
  const kv = createMemoryKv();
  let capturedSystemPrompt = "";
  const env = {
    DAILY_LIMIT: "5",
    ASSISTANT_LIMITS: kv,
    AI: {
      async run(_model, input) {
        capturedSystemPrompt = input?.messages?.[0]?.content || "";
        return {
          response: {
            answer: "Neues Rennen angelegt.",
            createNew: true,
            proposedChanges: [
              { path: "heat_scoring.finish_value", value: 20, reason: "20 Runden" },
            ],
            helpStepIds: [],
            navigateTo: null,
          },
        };
      },
    },
  };

  const res = await handleRequest(
    new Request("https://worker.test/api/assistant/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RCAI-Installation-Id": "de-user",
      },
      body: JSON.stringify({
        question: "Erstelle ein neues Rennen mit 20 Runden",
        page: "race-editor",
        locale: "de",
      }),
    }),
    env,
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.createNew, true);
  assert.equal(body.proposedChanges.length, 1);
  assert.ok(capturedSystemPrompt.includes('"createNew": false'));
});

test("POST /api/assistant/embed handles single query quota without consuming /ask quota and protects batch mode", async () => {
  const kv = createMemoryKv();
  let calledModel = "";
  const env = {
    DAILY_LIMIT: "5",
    EMBED_DAILY_LIMIT: "1",
    EMBED_ADMIN_TOKEN: "ci-embed-secret",
    ASSISTANT_LIMITS: kv,
    AI: {
      async run(model, input) {
        calledModel = model;
        const texts = Array.isArray(input?.text) ? input.text : [];
        return {
          data: texts.map((_, idx) => [0.1 + idx, 0.2, 0.3]),
        };
      },
    },
  };

  // Single query succeeds and enforces EMBED_DAILY_LIMIT independently of /ask quota
  const singleRes = await handleRequest(
    new Request("https://worker.test/api/assistant/embed", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RCAI-Installation-Id": "inst-embed-1",
      },
      body: JSON.stringify({ text: "practice session" }),
    }),
    env,
  );
  assert.equal(singleRes.status, 200);
  const singleBody = await singleRes.json();
  assert.equal(calledModel, "@cf/baai/bge-m3");
  assert.deepEqual(singleBody.vector, [0.1, 0.2, 0.3]);
  assert.equal(singleBody.dimensions, 3);
  assert.equal(singleBody.remainingQuota, 0);

  // /ask quota is still untouched
  const quotaRes = await handleRequest(
    new Request("https://worker.test/api/assistant/quota", {
      method: "GET",
      headers: { "X-RCAI-Installation-Id": "inst-embed-1" },
    }),
    env,
  );
  assert.equal((await quotaRes.json()).remaining, 5);

  // Second embed hits EMBED_DAILY_LIMIT
  const secondSingle = await handleRequest(
    new Request("https://worker.test/api/assistant/embed", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RCAI-Installation-Id": "inst-embed-1",
      },
      body: JSON.stringify({ text: "second query" }),
    }),
    env,
  );
  assert.equal(secondSingle.status, 429);

  // Batch embed without admin token is rejected
  const unauthBatch = await handleRequest(
    new Request("https://worker.test/api/assistant/embed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts: ["chunk 1", "chunk 2"] }),
    }),
    env,
  );
  assert.equal(unauthBatch.status, 403);

  // Batch embed with EMBED_ADMIN_TOKEN succeeds
  const adminBatch = await handleRequest(
    new Request("https://worker.test/api/assistant/embed", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RCAI-Embed-Token": "ci-embed-secret",
      },
      body: JSON.stringify({ texts: ["chunk 1", "chunk 2"] }),
    }),
    env,
  );
  assert.equal(adminBatch.status, 200);
  const adminBody = await adminBatch.json();
  assert.equal(adminBody.vectors.length, 2);
  assert.equal(adminBody.dimensions, 3);
});
