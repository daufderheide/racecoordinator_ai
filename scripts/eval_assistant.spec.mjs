import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkKnowledgeBaseFreshness } from "./build_kb.mjs";
import {
  buildAskPayload,
  computeRetryDelayMs,
  evaluateResponseCase,
  isTransientFallback,
  parseCliArgs,
  runEvalCase,
} from "./eval_assistant.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function extractStringArrayAfterField(source, fieldPath) {
  const escaped = fieldPath.replace(/\./g, "\\.");
  const re = new RegExp(
    `path:\\s*"${escaped}"[\\s\\S]{0,400}?enumValues:\\s*\\[([\\s\\S]*?)\\]`,
  );
  const m = re.exec(source);
  assert.ok(m, `Expected enumValues for '${fieldPath}'`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

test("packaged Assistant KB bundles match current Help Center & assistant_kb sources", () => {
  const res = checkKnowledgeBaseFreshness({ rootDir: ROOT_DIR });
  assert.equal(
    res.fresh,
    true,
    `Stale Assistant KB bundles (${res.staleLocales.join(", ")}). Run: node scripts/build_kb.mjs`,
  );
});

test("eval_cases.json cases are well-formed and produce valid payloads", () => {
  const cases = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, "assistant_kb", "eval_cases.json"), "utf8"),
  );
  assert.ok(Array.isArray(cases) && cases.length >= 10);
  const seenIds = new Set();
  for (const c of cases) {
    assert.ok(c.id && !seenIds.has(c.id), `Duplicate or missing id: ${c.id}`);
    seenIds.add(c.id);
    assert.ok(c.question && c.page);
    const payload = buildAskPayload(c);
    assert.ok(Array.isArray(payload.uiTargets) && payload.uiTargets.length > 0);
  }
});

test("evaluateResponseCase catches forbidden changes, echoes, wrong enums, and missing steps", () => {
  const evalCase = {
    id: "test-case",
    question: "Create a new friendly round robin race",
    expectedCreateNew: true,
    disallowEchoQuestion: true,
    proposedChangesInclude: { heat_rotation_type: "FriendlyRoundRobin" },
    forbiddenChangePaths: ["practice"],
    helpStepIdsInclude: ["heat-rotation-select"],
    expectedNavigateTo: null,
  };

  assert.deepEqual(
    evaluateResponseCase(evalCase, {
      answer: "Prepared FriendlyRoundRobin configuration.",
      createNew: true,
      proposedChanges: [{ path: "heat_rotation_type", value: "FriendlyRoundRobin" }],
      helpStepIds: ["heat-rotation-select"],
      navigateTo: null,
    }),
    [],
  );

  const errs = evaluateResponseCase(evalCase, {
    answer: "Create a new friendly round robin race",
    createNew: false,
    proposedChanges: [{ path: "practice", value: true }],
    helpStepIds: [],
    navigateTo: "/database-manager",
  });
  assert.ok(errs.length >= 5);
});

test("Race Editor allowed enumValues and UI target IDs match HTML templates", () => {
  const raceAssistantTs = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client",
      "src",
      "app",
      "components",
      "race-editor",
      "race-editor-assistant.helper.ts",
    ),
    "utf8",
  );
  const raceEditorHtml = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client",
      "src",
      "app",
      "components",
      "race-editor",
      "race-editor.component.html",
    ),
    "utf8",
  );
  // The Practice Format card has a template of its own.
  const practiceHtml = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client/src/app/components/race-editor/race-practice-format/race-practice-format.component.html",
    ),
    "utf8",
  );
  const raceHtml = raceEditorHtml + practiceHtml;
  const raceOptionsTs = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client",
      "src",
      "app",
      "components",
      "race-editor",
      "race-editor-options.helper.ts",
    ),
    "utf8",
  );
  const raceMediaTs = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client",
      "src",
      "app",
      "components",
      "race-editor",
      "race-editor-media.helper.ts",
    ),
    "utf8",
  );
  const toolbarHtml = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client",
      "src",
      "app",
      "components",
      "shared",
      "toolbar",
      "toolbar.component.html",
    ),
    "utf8",
  );
  const trackHtml = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "client",
      "src",
      "app",
      "components",
      "track-editor",
      "track-editor.component.html",
    ),
    "utf8",
  );

  for (const val of extractStringArrayAfterField(raceAssistantTs, "heat_rotation_type")) {
    assert.ok(
      raceHtml.includes(`value="${val}"`),
      `Missing heat_rotation_type option '${val}' in race-editor.component.html`,
    );
  }
  for (const val of extractStringArrayAfterField(raceAssistantTs, "heat_scoring.finish_method")) {
    assert.ok(
      raceHtml.includes(`value="${val}"`),
      `Missing finish_method option '${val}' in race-editor.component.html`,
    );
  }
  for (const val of extractStringArrayAfterField(raceAssistantTs, "heat_scoring.heat_ranking")) {
    assert.ok(
      raceHtml.includes(`value="${val}"`),
      `Missing heat_ranking option '${val}' in race-editor.component.html`,
    );
  }
  for (const val of extractStringArrayAfterField(
    raceAssistantTs,
    "overall_scoring.ranking_method",
  )) {
    assert.ok(
      raceHtml.includes(`value="${val}"`),
      `Missing overall ranking option '${val}' in race-editor.component.html`,
    );
  }

  for (const optId of [...raceOptionsTs.matchAll(/id:\s*"([^"]+)"/g)].map((x) => x[1])) {
    assert.ok(
      raceHtml.includes(`id="${optId}"`) ||
        raceHtml.includes(`sectionId="${optId}"`) ||
        raceHtml.includes(`switchId="${optId}"`) ||
        raceMediaTs.includes(`elementId: "${optId}"`),
      `Race Editor UI target '${optId}' missing from race-editor templates`,
    );
  }

  for (const tbId of ["report-bug-btn", "edit-track-btn", "help-center-btn"]) {
    assert.ok(toolbarHtml.includes(`id="${tbId}"`), `Toolbar ID '${tbId}' missing`);
  }

  for (const trackId of ["track-name-input", "num-track-sections-input", "track-scale-select"]) {
    assert.ok(trackHtml.includes(`id="${trackId}"`), `Track ID '${trackId}' missing`);
  }
});

test("parseCliArgs parses pacing, retry, and expect-mode flags", () => {
  const opts = parseCliArgs(
    [
      "--url",
      "http://127.0.0.1:7070/",
      "--case",
      "race-drift",
      "--delay-ms",
      "4500",
      "--retries",
      "3",
      "--retry-delay-ms",
      "10000",
      "--case-retries",
      "1",
      "--expect-mode",
      "GEMINI",
    ],
    {},
  );
  assert.equal(opts.baseUrl, "http://127.0.0.1:7070");
  assert.equal(opts.filterId, "race-drift");
  assert.equal(opts.delayMs, 4500);
  assert.equal(opts.retries, 3);
  assert.equal(opts.retryDelayMs, 10000);
  assert.equal(opts.caseRetries, 1);
  assert.equal(opts.expectMode, "GEMINI");
});

test("evaluateResponseCase enforces expected provider mode when requested", () => {
  const evalCase = { id: "c1", question: "What is drift time?", answerMustContainAny: ["drift"] };
  assert.deepEqual(
    evaluateResponseCase(evalCase, { modeUsed: "GEMINI", answer: "Drift window" }, "GEMINI"),
    [],
  );
  const wrongMode = evaluateResponseCase(
    evalCase,
    { modeUsed: "LOCAL", fallbackReason: "Gemini returned HTTP 429", answer: "Drift window" },
    "GEMINI",
  );
  assert.equal(wrongMode.length, 1);
  assert.match(wrongMode[0], /Expected modeUsed=GEMINI, got LOCAL \(Gemini returned HTTP 429\)/);
});

test("isTransientFallback and computeRetryDelayMs handle rate limits cleanly", () => {
  assert.equal(
    isTransientFallback({ modeUsed: "LOCAL", fallbackReason: "Gemini returned HTTP 429" }, "GEMINI"),
    true,
  );
  assert.equal(
    isTransientFallback({ modeUsed: "LOCAL", fallbackReason: "Gemini returned HTTP 503" }, "GEMINI"),
    true,
  );
  assert.equal(isTransientFallback({ modeUsed: "GEMINI", fallbackReason: null }, "GEMINI"), false);
  assert.equal(computeRetryDelayMs(8000, 0, false), 8000);
  assert.equal(computeRetryDelayMs(8000, 1, false), 16000);
  assert.equal(computeRetryDelayMs(8000, 0, true), 12000);
});

test("runEvalCase retries transient HTTP 429 and LOCAL fallback responses", async () => {
  const replies = [
    { status: 429, body: "rate limit" },
    { status: 200, json: { modeUsed: "LOCAL", fallbackReason: "Gemini returned HTTP 429", answer: "Local" } },
    { status: 200, json: { modeUsed: "GEMINI", answer: "Drift time allows coasting across the finish line." } },
  ];
  const delays = [];
  let idx = 0;

  const result = await runEvalCase(
    { id: "race-explain-drift-time", page: "race-editor", question: "What is drift time?", answerMustContainAny: ["drift"] },
    { baseUrl: "http://localhost:7070", retries: 2, retryDelayMs: 1000, caseRetries: 0, expectMode: "GEMINI" },
    {
      sleepFn: async (ms) => {
        delays.push(ms);
      },
      fetchFn: async () => {
        const next = replies[idx++];
        return {
          status: next.status,
          ok: next.status >= 200 && next.status < 300,
          text: async () => next.body || "",
          json: async () => next.json,
        };
      },
    },
  );

  assert.equal(idx, 3);
  assert.deepEqual(delays, [1500, 3000]);
  assert.deepEqual(result.failures, []);
  assert.equal(result.resp.modeUsed, "GEMINI");
});

test("runEvalCase retries assertion failure when caseRetries > 0", async () => {
  const replies = [
    { modeUsed: "GEMINI", answer: "Wrong answer missing keyword" },
    { modeUsed: "GEMINI", answer: "Drift time keeps counting laps while coasting." },
  ];
  let idx = 0;
  const delays = [];

  const result = await runEvalCase(
    { id: "c2", page: "race-editor", question: "What is drift time?", answerMustContainAny: ["drift"] },
    { baseUrl: "http://localhost:7070", delayMs: 250, retries: 0, retryDelayMs: 1000, caseRetries: 1, expectMode: "GEMINI" },
    {
      sleepFn: async (ms) => {
        delays.push(ms);
      },
      fetchFn: async () => ({
        status: 200,
        ok: true,
        json: async () => replies[idx++],
      }),
    },
  );

  assert.equal(idx, 2);
  assert.deepEqual(delays, [250]);
  assert.deepEqual(result.failures, []);
});
