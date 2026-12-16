#!/usr/bin/env node
/**
 * Runs the golden Assistant evaluation suite (`assistant_kb/eval_cases.json`)
 * against a live Race Coordinator AI server (`http://localhost:7070` by default).
 *
 * Usage:
 *   node scripts/eval_assistant.mjs
 *   node scripts/eval_assistant.mjs --url http://localhost:7070
 *   node scripts/eval_assistant.mjs --case race-create-friendly-rr-20lap-avglap
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const RACE_ALLOWED_FIELDS = [
  { path: "name", type: "string", label: "Race Name" },
  {
    path: "min_lap_time",
    type: "number",
    label: "Min Lap Time Filter (seconds; rejects false fast lap hits, NOT heat duration)",
    min: 0,
  },
  { path: "drift_time", type: "number", label: "Drift Time (s)", min: 0 },
  { path: "auto_yellow_on_min_lap_time", type: "boolean", label: "Auto Yellow on Min Lap Time" },
  {
    path: "practice",
    type: "boolean",
    label: "Practice Mode (true ONLY for non-scoring practice/qualifying; default false)",
  },
  { path: "exclude_from_rankings", type: "boolean", label: "Exclude from Rankings" },
  { path: "adjust_drift_laps", type: "boolean", label: "Exclude Drift Laps from Records" },
  {
    path: "heat_rotation_type",
    type: "string",
    label: "Heat Rotation",
    enumValues: [
      "RoundRobin",
      "FriendlyRoundRobin",
      "EuropeanRoundRobin",
      "SingleHeat",
      "SingleHeatSolo",
      "SingleHeatSoloAllLanes",
      "SingleHeatSoloAllLanesAccumulate",
      "CustomRoundRobin",
      "Custom",
    ],
  },
  { path: "heat_times_through", type: "number", label: "Heat Times Through", min: 1 },
  {
    path: "heat_scoring.finish_method",
    type: "string",
    label: "Heat Finish Method ('Timed' for timed heats, 'Lap' for lap races)",
    enumValues: ["Lap", "Timed"],
  },
  {
    path: "heat_scoring.finish_value",
    type: "number",
    label: "Heat Finish Value (total seconds when Timed e.g. 3 min = 180; lap count when Lap)",
    min: 1,
  },
  {
    path: "heat_scoring.heat_ranking",
    type: "string",
    label: "Heat Ranking (per-heat standings: LAP_COUNT, FASTEST_LAP, TOTAL_TIME; use overall_scoring.ranking_method for AVERAGE_LAP)",
    enumValues: ["LAP_COUNT", "FASTEST_LAP", "TOTAL_TIME"],
  },
  {
    path: "heat_scoring.allow_finish",
    type: "string",
    label: "Allow Finish",
    enumValues: ["None", "Allow", "SingleLap", "NoneAutoSegments", "SingleLapAutoSegments"],
  },
  {
    path: "overall_scoring.ranking_method",
    type: "string",
    label: "Overall Ranking / Scoring Method (use AVERAGE_LAP when scoring by average lap time)",
    enumValues: ["LAP_COUNT", "FASTEST_LAP", "TOTAL_TIME", "AVERAGE_LAP", "POINTS"],
  },
  { path: "fuel_options.enabled", type: "boolean", label: "Analog Fuel Enabled" },
  { path: "fuel_options.capacity", type: "number", label: "Fuel Capacity", min: 1 },
  { path: "fuel_options.start_level", type: "number", label: "Fuel Start Level", min: 0 },
  {
    path: "fuel_options.usage_type",
    type: "string",
    label: "Fuel Usage Curve",
    enumValues: ["LINEAR", "QUADRATIC", "CUBIC", "CUSTOM_CURVE"],
  },
  {
    path: "fuel_options.out_of_fuel_action",
    type: "string",
    label: "Out of Fuel Action",
    enumValues: ["DO_NOT_COUNT_LAPS", "END_HEAT", "POWER_STUTTER"],
  },
  { path: "fuel_options.refuel_rate", type: "number", label: "Refuel Rate", min: 0 },
  { path: "fuel_options.pit_stop_delay", type: "number", label: "Pit Stop Delay (s)", min: 0 },
  { path: "group_options.enabled", type: "boolean", label: "Groups Enabled (must be true whenever using driver groups)" },
  { path: "group_options.max_groups", type: "number", label: "Max Groups", min: 1 },
  { path: "group_options.min_advancing", type: "number", label: "Min Advancing per Group", min: 0 },
  { path: "group_options.balance", type: "boolean", label: "Balance Groups" },
  { path: "group_options.allow_empty_lanes", type: "boolean", label: "Allow Empty Lanes in Groups" },
  { path: "group_options.force_multiple_of_max", type: "boolean", label: "Force Multiple of Max Groups" },
  { path: "group_options.rotate_group_heats", type: "boolean", label: "Rotate Group Heats" },
];

const TRACK_ALLOWED_FIELDS = [
  { path: "name", type: "string", label: "Track Name" },
  { path: "num_track_sections", type: "number", label: "Number of Track Sections", min: 1 },
  { path: "track_scale", type: "number", label: "Track Scale", min: 0.001, max: 1 },
  { path: "lanes", type: "array", label: "Lanes" },
];

const TOOLBAR_UI_TARGETS = [
  {
    id: "report-bug-btn",
    sectionId: "toolbar-container",
    label: "Report a Bug",
    keywords: "report bug problem issue error crash broken defect glitch feedback github logs screenshot toolbar",
  },
  {
    id: "edit-track-btn",
    sectionId: "toolbar-container",
    label: "Edit",
    keywords: "edit read-only readonly locked unlock pencil toggle editing configuration modify change disabled",
  },
  {
    id: "help-center-btn",
    sectionId: "toolbar-container",
    label: "Help Center",
    keywords: "help center documentation manual docs guide",
  },
];

const RACE_UI_TARGETS = [
  ...TOOLBAR_UI_TARGETS,
  { id: "drift-time-input", sectionId: "general-section", label: "Drift Time", path: "drift_time", keywords: "Lap Filters" },
  { id: "min-lap-time-input", sectionId: "general-section", label: "Min Lap Time", path: "min_lap_time", keywords: "Lap Filters" },
  { id: "heat-rotation-select", sectionId: "heats-section", label: "Heat Rotation", path: "heat_rotation_type" },
  { id: "finish-method-select", sectionId: "scoring-section", label: "Finish Method", path: "heat_scoring.finish_method" },
  { id: "finish-value-input", sectionId: "scoring-section", label: "Lap Count / Time (s)", path: "heat_scoring.finish_value" },
  { id: "overall-ranking-select", sectionId: "scoring-section", label: "Overall Ranking", path: "overall_scoring.ranking_method" },
  { id: "fuel-enabled-input", sectionId: "analog-fuel-section", label: "Analog Fuel Enabled", path: "fuel_options.enabled" },
  { id: "fuel-out-of-fuel-action-select", sectionId: "analog-fuel-section", label: "Out of Fuel Action", path: "fuel_options.out_of_fuel_action" },
  { id: "groups-enabled-input", sectionId: "group-section", label: "Groups Enabled", path: "group_options.enabled" },
  { id: "groups-max-input", sectionId: "group-section", label: "Max Groups", path: "group_options.max_groups" },
  {
    id: "groups-allow-empty-input",
    sectionId: "group-section",
    label: "Allow Empty Lanes",
    path: "group_options.allow_empty_lanes",
    keywords: "Group heats Heats may run with empty lanes",
  },
  {
    id: "groups-force-multiple-input",
    sectionId: "group-section",
    label: "Force Multiple of Max",
    path: "group_options.force_multiple_of_max",
    keywords: "Heats come in multiples of the group size",
  },
  { id: "group-section", sectionId: "group-section", label: "Groups" },
];

const TRACK_UI_TARGETS = [
  ...TOOLBAR_UI_TARGETS,
  { id: "track-name-input", sectionId: "track-general-settings", label: "Track Name", path: "name" },
  { id: "num-track-sections-input", sectionId: "track-general-settings", label: "Number of Track Sections", path: "num_track_sections" },
  { id: "track-scale-select", sectionId: "track-general-settings", label: "Track Scale", path: "track_scale" },
  { id: "lane-editor-section", sectionId: "lane-editor-section", label: "Lanes", path: "lanes" },
  {
    id: "interface-list-section",
    sectionId: "interface-list-section",
    label: "Hardware Interfaces",
    keywords: "arduino phidget trakmate ds bart sensor debounce hardware pin interface",
  },
];

function defaultEditorStateForPage(page) {
  if (page === "race-editor") {
    return {
      name: "Default Timed Race",
      min_lap_time: 1.5,
      drift_time: 0.5,
      practice: false,
      exclude_from_rankings: false,
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Timed", finish_value: 60, heat_ranking: "LAP_COUNT" },
      overall_scoring: { ranking_method: "LAP_COUNT" },
      fuel_options: { enabled: false, out_of_fuel_action: "DO_NOT_COUNT_LAPS" },
    };
  }
  if (page === "track-editor") {
    return {
      name: "Club Track",
      num_track_sections: 100,
      track_scale: 0.043478,
      lanes: [{}, {}],
    };
  }
  return null;
}

export function buildAskPayload(evalCase) {
  const page = evalCase.page || "raceday-setup";
  return {
    question: evalCase.question,
    page,
    locale: evalCase.locale || "en",
    appVersion: "1.2.0",
    editorState: evalCase.editorState ?? defaultEditorStateForPage(page),
    allowedFields:
      page === "race-editor"
        ? RACE_ALLOWED_FIELDS
        : page === "track-editor"
          ? TRACK_ALLOWED_FIELDS
          : [],
    uiTargets:
      page === "race-editor"
        ? RACE_UI_TARGETS
        : page === "track-editor"
          ? TRACK_UI_TARGETS
          : TOOLBAR_UI_TARGETS,
  };
}

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function evaluateResponseCase(evalCase, resp) {
  const failures = [];
  if (!resp || typeof resp.answer !== "string" || !resp.answer.trim()) {
    failures.push("Empty assistant answer");
    return failures;
  }

  if (evalCase.disallowEchoQuestion && norm(resp.answer) === norm(evalCase.question)) {
    failures.push(`Answer echoed question verbatim: "${resp.answer}"`);
  }

  if (typeof evalCase.expectedCreateNew === "boolean") {
    if (Boolean(resp.createNew) !== evalCase.expectedCreateNew) {
      failures.push(`Expected createNew=${evalCase.expectedCreateNew}, got ${Boolean(resp.createNew)}`);
    }
  }

  if (evalCase.expectedNavigateTo !== undefined) {
    const actualNav = resp.navigateTo || null;
    if (actualNav !== evalCase.expectedNavigateTo) {
      failures.push(`Expected navigateTo=${evalCase.expectedNavigateTo}, got ${actualNav}`);
    }
  }

  const changesByPath = new Map((resp.proposedChanges || []).map((c) => [c.path, c.value]));
  if (evalCase.proposedChangesInclude) {
    for (const [fieldPath, expectedVal] of Object.entries(evalCase.proposedChangesInclude)) {
      if (!changesByPath.has(fieldPath)) {
        failures.push(`Missing proposedChange for '${fieldPath}' (expected ${JSON.stringify(expectedVal)})`);
      } else {
        const actualVal = changesByPath.get(fieldPath);
        const eq =
          typeof expectedVal === "number"
            ? Number(actualVal) === expectedVal
            : actualVal === expectedVal;
        if (!eq) {
          failures.push(
            `Wrong value for '${fieldPath}': expected ${JSON.stringify(expectedVal)}, got ${JSON.stringify(actualVal)}`,
          );
        }
      }
    }
  }

  for (const forbidden of evalCase.forbiddenChangePaths || []) {
    if (changesByPath.has(forbidden)) {
      failures.push(
        `Forbidden proposedChange '${forbidden}'=${JSON.stringify(changesByPath.get(forbidden))}`,
      );
    }
  }

  const stepIds = new Set(resp.helpStepIds || []);
  for (const requiredId of evalCase.helpStepIdsInclude || []) {
    if (!stepIds.has(requiredId)) {
      failures.push(`Missing helpStepId '${requiredId}' (got [${Array.from(stepIds).join(", ")}])`);
    }
  }

  if (Array.isArray(evalCase.answerMustContainAny) && evalCase.answerMustContainAny.length > 0) {
    const ansLower = resp.answer.toLowerCase();
    const matched = evalCase.answerMustContainAny.some((kw) => ansLower.includes(kw.toLowerCase()));
    if (!matched) {
      failures.push(
        `Answer missing any of [${evalCase.answerMustContainAny.join(", ")}]`,
      );
    }
  }

  return failures;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(
      "Usage: node scripts/eval_assistant.mjs [--url http://localhost:7070] [--case <id>]",
    );
    return;
  }

  const urlIdx = args.indexOf("--url");
  const baseUrl = (urlIdx >= 0 && args[urlIdx + 1] ? args[urlIdx + 1] : "http://localhost:7070").replace(
    /\/+$/,
    "",
  );
  const caseIdx = args.indexOf("--case");
  const filterId = caseIdx >= 0 ? args[caseIdx + 1] : null;

  const casesPath = path.join(ROOT_DIR, "assistant_kb", "eval_cases.json");
  const allCases = JSON.parse(fs.readFileSync(casesPath, "utf8"));
  const selected = filterId ? allCases.filter((c) => c.id === filterId) : allCases;
  if (selected.length === 0) {
    console.error(`No matching eval cases found${filterId ? ` for '${filterId}'` : ""}.`);
    process.exit(1);
  }

  let passed = 0;
  for (const evalCase of selected) {
    const started = Date.now();
    let resp;
    try {
      const res = await fetch(`${baseUrl}/api/assistant/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildAskPayload(evalCase)),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${await res.text()}`);
      }
      resp = await res.json();
    } catch (err) {
      console.error(`FAIL  [${evalCase.id}] Request failed: ${err.message}`);
      continue;
    }

    const elapsedMs = Date.now() - started;
    const failures = evaluateResponseCase(evalCase, resp);
    if (failures.length === 0) {
      passed++;
      console.log(`PASS  [${evalCase.id}] (${resp.modeUsed || "?"}, ${elapsedMs}ms)`);
    } else {
      console.log(`FAIL  [${evalCase.id}] (${resp.modeUsed || "?"}, ${elapsedMs}ms)`);
      for (const f of failures) {
        console.log(`      - ${f}`);
      }
      console.log(`      answer: ${String(resp.answer || "").slice(0, 140)}`);
    }
  }

  console.log(`\nAssistant Live Eval: ${passed}/${selected.length} passed.`);
  if (passed !== selected.length) {
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
