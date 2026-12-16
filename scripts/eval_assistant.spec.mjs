import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkKnowledgeBaseFreshness } from "./build_kb.mjs";
import { buildAskPayload, evaluateResponseCase } from "./eval_assistant.mjs";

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
  const raceHtml = fs.readFileSync(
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
