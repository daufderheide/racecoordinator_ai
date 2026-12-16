/**
 * Guided setup for the AI Assistant panel: a short, fixed list of tap-answer
 * questions that fills in a new race or a track. It runs entirely in the app
 * (no AI call, no quota) and ends in the editor's normal change review.
 */
import type { ProposedChange } from "./assistant.service";

export type GuidedFlowId = "race" | "track";
export type GuidedStepKind = "choice" | "toggles" | "text" | "summary";

export interface GuidedOption {
  key: string;
  labelKey: string;
  /** Plain text label (used for numbers and names that need no translation). */
  label?: string;
  descKey?: string;
  params?: Record<string, string | number>;
  suggested?: boolean;
}

export interface GuidedStep {
  id: string;
  kind: GuidedStepKind;
  titleKey: string;
  hintKey: string;
  options: GuidedOption[];
}

export type GuidedAnswers = Record<string, any>;

/** What the guided setup needs to know about the editor that is open. */
export interface GuidedContextInfo {
  hasCurrentTrack?: boolean;
  currentTrackName?: string;
  currentLaneCount?: number;
  currentLanes?: any[];
}

export interface GuidedSummaryRow {
  labelKey: string;
  valueKey?: string;
  value?: string;
  params?: Record<string, string | number>;
}

const RACE_KINDS = ["club", "practice", "endurance", "fun"];
const RACE_ENDS = ["T3", "T5", "T10", "T60", "L10", "L20", "L50"];
const RACE_WINS = ["LAP_COUNT", "TOTAL_TIME", "FASTEST_LAP", "AVERAGE_LAP"];
const RACE_EXTRAS = ["minlap", "yellow", "autonext", "fuel", "rank"];
const TRACK_LANES = [2, 3, 4, 6, 8];
export const GUIDED_TRACK_SCALES: { key: string; value: number }[] = [
  { key: "1/24", value: 1 / 24 },
  { key: "1/32", value: 1 / 32 },
  { key: "1/43", value: 1 / 43 },
  { key: "1/64", value: 1 / 64 },
  { key: "1/87", value: 1 / 87 },
];
/** Lap length choices in metres; stored on the track in feet. */
const TRACK_LENGTHS_M = [6, 10, 15, 20, 30];
const FEET_PER_METRE = 3.28084;
const AUTO_NEXT_SECONDS = 30;
const DEFAULT_MIN_LAP_TIME = 1.5;

/** Standard lane colours for lanes a track does not have yet. */
export const GUIDED_LANE_COLORS: { bg: string; fg: string }[] = [
  { bg: "#e53935", fg: "#ffffff" },
  { bg: "#ffffff", fg: "#000000" },
  { bg: "#1e88e5", fg: "#ffffff" },
  { bg: "#fdd835", fg: "#000000" },
  { bg: "#43a047", fg: "#ffffff" },
  { bg: "#fb8c00", fg: "#000000" },
  { bg: "#8e24aa", fg: "#ffffff" },
  { bg: "#212121", fg: "#ffffff" },
];

const P = "ASSISTANT_GUIDE_";

export function suggestedRaceEnd(kind?: string): string {
  if (kind === "endurance") return "T60";
  if (kind === "fun") return "L10";
  return "T5";
}

export function suggestedRaceWin(end?: string): string {
  return (end || "T").startsWith("L") ? "TOTAL_TIME" : "LAP_COUNT";
}

/** Default answers for a flow, so most questions only need one tap. */
export function initialGuidedAnswers(
  flow: GuidedFlowId,
  info: GuidedContextInfo = {},
): GuidedAnswers {
  if (flow === "race") {
    return {
      extras: {
        minlap: true,
        yellow: true,
        autonext: false,
        fuel: false,
        rank: true,
      },
    };
  }
  const lanes = info.currentLaneCount;
  return {
    target: info.hasCurrentTrack ? undefined : "new",
    lanes: lanes && TRACK_LANES.includes(lanes) ? String(lanes) : "4",
    scale: "1/32",
  };
}

/** Called when a choice is made, so later questions get fitting defaults. */
export function applyGuidedChoice(
  flow: GuidedFlowId,
  answers: GuidedAnswers,
  stepId: string,
  key: string,
  info: GuidedContextInfo = {},
): GuidedAnswers {
  const next: GuidedAnswers = { ...answers, [stepId]: key };
  if (flow === "race" && stepId === "kind") {
    next["end"] = suggestedRaceEnd(key);
    next["win"] = suggestedRaceWin(next["end"]);
    next["name"] = undefined;
  }
  if (flow === "race" && stepId === "end") {
    next["win"] = suggestedRaceWin(key);
  }
  if (flow === "track" && stepId === "target") {
    next["name"] = key === "current" ? info.currentTrackName : undefined;
  }
  return next;
}

export function getGuidedSteps(
  flow: GuidedFlowId,
  answers: GuidedAnswers,
  info: GuidedContextInfo = {},
): GuidedStep[] {
  return flow === "race" ? raceSteps(answers) : trackSteps(answers, info);
}

function choice(
  id: string,
  keys: string[],
  suggested: string | undefined,
  withDesc = false,
): GuidedStep {
  const up = id.toUpperCase();
  return {
    id,
    kind: "choice",
    titleKey: `${P}${up}_TITLE`,
    hintKey: `${P}${up}_HINT`,
    options: keys.map((k) => ({
      key: k,
      labelKey: `${P}${up}_${k.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`,
      descKey: withDesc
        ? `${P}${up}_${k.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_DESC`
        : undefined,
      suggested: k === suggested,
    })),
  };
}

function raceSteps(answers: GuidedAnswers): GuidedStep[] {
  const practice = answers["kind"] === "practice";
  const steps: GuidedStep[] = [choice("kind", RACE_KINDS, undefined, true)];
  if (!practice) {
    steps.push(choice("end", RACE_ENDS, suggestedRaceEnd(answers["kind"])));
    steps.push(choice("win", RACE_WINS, suggestedRaceWin(answers["end"])));
  }
  const extras = RACE_EXTRAS.filter((k) => !(practice && k === "rank"));
  steps.push({
    ...choice("extras", extras, undefined, true),
    kind: "toggles",
  });
  steps.push(textStep("race_name"));
  steps.push(summaryStep("race_summary"));
  return steps;
}

function trackSteps(
  answers: GuidedAnswers,
  info: GuidedContextInfo,
): GuidedStep[] {
  const steps: GuidedStep[] = [];
  if (info.hasCurrentTrack) {
    steps.push(choice("target", ["new", "current"], undefined, true));
  }
  const lanes = choice("lanes", TRACK_LANES.map(String), undefined);
  lanes.options.forEach((o) => {
    o.label = o.key;
    o.suggested = o.key === "4";
  });
  steps.push(lanes);
  const scales = choice(
    "scale",
    GUIDED_TRACK_SCALES.map((s) => s.key),
    "1/32",
  );
  scales.options.forEach((o) => (o.label = o.key));
  steps.push(scales);
  const lengths = choice(
    "length",
    [...TRACK_LENGTHS_M.map(String), "unknown"],
    undefined,
  );
  lengths.options.forEach((o) => {
    if (o.key !== "unknown") {
      o.labelKey = `${P}LENGTH_METRES_FEET`;
      o.params = { m: Number(o.key), ft: metresToFeet(Number(o.key)) };
    }
  });
  steps.push(lengths);
  steps.push(textStep("track_name"));
  steps.push(summaryStep("track_summary"));
  return steps;
}

function textStep(id: string): GuidedStep {
  const up = id.toUpperCase();
  return {
    id: "name",
    kind: "text",
    titleKey: `${P}${up}_TITLE`,
    hintKey: `${P}${up}_HINT`,
    options: [],
  };
}

function summaryStep(id: string): GuidedStep {
  const up = id.toUpperCase();
  return {
    id: "summary",
    kind: "summary",
    titleKey: `${P}${up}_TITLE`,
    hintKey: `${P}${up}_HINT`,
    options: [],
  };
}

/** A step is answered when Next may be pressed. */
export function isGuidedStepAnswered(
  step: GuidedStep,
  answers: GuidedAnswers,
): boolean {
  if (step.kind === "choice") return Boolean(answers[step.id]);
  if (step.kind === "text") return true;
  return true;
}

export function metresToFeet(metres: number): number {
  return Math.round(metres * FEET_PER_METRE * 10) / 10;
}

export function buildRaceChanges(
  answers: GuidedAnswers,
  name: string,
  reason = "Guided setup",
): ProposedChange[] {
  const changes: ProposedChange[] = [];
  const add = (path: string, value: any) =>
    changes.push({ path, value, reason });
  const extras = answers["extras"] || {};
  if (name.trim()) add("name", name.trim());
  if (answers["kind"] === "practice") {
    add("practice", true);
    add("exclude_from_rankings", true);
  } else {
    const end = String(answers["end"] || suggestedRaceEnd(answers["kind"]));
    const amount = Number(end.slice(1));
    const timed = end.startsWith("T");
    add("heat_scoring.finish_method", timed ? "Timed" : "Lap");
    add("heat_scoring.finish_value", timed ? amount * 60 : amount);
    const win = String(answers["win"] || suggestedRaceWin(end));
    add("overall_scoring.ranking_method", win);
    if (win !== "AVERAGE_LAP") add("heat_scoring.heat_ranking", win);
    if (answers["kind"] === "endurance")
      add("heat_rotation_type", "SingleHeat");
    add("exclude_from_rankings", !extras["rank"]);
  }
  add("min_lap_time", extras["minlap"] ? DEFAULT_MIN_LAP_TIME : 0);
  add("racing_yellow_enabled", Boolean(extras["yellow"]));
  add("auto_advance_time", extras["autonext"] ? AUTO_NEXT_SECONDS : 0);
  add("fuel_options.enabled", Boolean(extras["fuel"]));
  return changes;
}

/**
 * Builds the track changes. Lanes keep the colours they have; only lanes the
 * track does not have yet get a standard colour.
 */
export function buildTrackChanges(
  answers: GuidedAnswers,
  name: string,
  currentLanes: any[] = [],
  reason = "Guided setup",
): ProposedChange[] {
  const changes: ProposedChange[] = [];
  if (name.trim()) changes.push({ path: "name", value: name.trim(), reason });
  const scale = GUIDED_TRACK_SCALES.find((s) => s.key === answers["scale"]);
  if (scale) {
    changes.push({ path: "track_scale", value: scale.value, reason });
  }
  const count = Number(answers["lanes"]) || currentLanes.length || 4;
  const metres = Number(answers["length"]);
  const lanes = Array.from({ length: count }, (_, i) =>
    guidedLane(currentLanes[i], i, metres > 0 ? metresToFeet(metres) : null),
  );
  changes.push({ path: "lanes", value: lanes, reason });
  return changes;
}

function guidedLane(existing: any, index: number, lengthFt: number | null) {
  const color = GUIDED_LANE_COLORS[index % GUIDED_LANE_COLORS.length];
  return {
    entity_id: existing?.entity_id || `lane-${index + 1}`,
    foreground_color: existing?.foreground_color || color.fg,
    background_color: existing?.background_color || color.bg,
    length: lengthFt ?? Number(existing?.length ?? 100),
  };
}

/** Rows for the summary card, as translation keys plus plain values. */
export function buildGuidedSummary(
  flow: GuidedFlowId,
  answers: GuidedAnswers,
  name: string,
): GuidedSummaryRow[] {
  const rows: GuidedSummaryRow[] = [
    { labelKey: `${P}SUMMARY_NAME`, value: name.trim() },
  ];
  if (flow === "track") {
    rows.push({
      labelKey: `${P}SUMMARY_TARGET`,
      valueKey: `${P}TARGET_${String(answers["target"] || "new").toUpperCase()}`,
    });
    rows.push({
      labelKey: `${P}SUMMARY_LANES`,
      value: String(answers["lanes"]),
    });
    rows.push({
      labelKey: `${P}SUMMARY_SCALE`,
      value: String(answers["scale"]),
    });
    const metres = Number(answers["length"]);
    rows.push(
      metres > 0
        ? {
            labelKey: `${P}SUMMARY_LENGTH`,
            valueKey: `${P}LENGTH_METRES_FEET`,
            params: { m: metres, ft: metresToFeet(metres) },
          }
        : { labelKey: `${P}SUMMARY_LENGTH`, valueKey: `${P}LENGTH_UNKNOWN` },
    );
    return rows;
  }
  const kind = String(answers["kind"] || "club");
  rows.push({
    labelKey: `${P}SUMMARY_KIND`,
    valueKey: `${P}KIND_${kind.toUpperCase()}`,
  });
  const extras = answers["extras"] || {};
  if (kind === "practice") {
    rows.push({
      labelKey: `${P}SUMMARY_HEATS`,
      valueKey: `${P}SUMMARY_PRACTICE_VALUE`,
    });
  } else {
    const end = String(answers["end"] || suggestedRaceEnd(kind));
    rows.push({
      labelKey: `${P}SUMMARY_HEATS`,
      valueKey: `${P}END_${end}`,
    });
    rows.push({
      labelKey: `${P}SUMMARY_WIN`,
      valueKey: `${P}WIN_${String(answers["win"] || suggestedRaceWin(end))}`,
    });
  }
  for (const key of RACE_EXTRAS) {
    if (kind === "practice" && key === "rank") continue;
    rows.push({
      labelKey: `${P}EXTRAS_${key.toUpperCase()}`,
      valueKey: extras[key] ? `${P}ON` : `${P}OFF`,
    });
  }
  return rows;
}

const QUESTION_START =
  /^\s*(how|what|why|where|when|which|who|can|does|do|is|are|should|wat|hoe|waar|wie|was|warum|comment|que|qué|cómo|come|como|perch[eé])\b/i;
const RACE_CREATE =
  /\b(set\s*up|setup|create|make|add|build|start|plan)\s+(?:(?:a|an|my|the|our|me|us|new|another|quick|club|fun)\s+){0,3}(race|practice|endurance|club\s+night)\b/i;
const RACE_NEW = /\bnew\s+(race|practice)\b/i;
const TRACK_CREATE =
  /\b(set\s*up|setup|create|make|add|build)\s+(?:(?:a|an|my|the|our|new|another|club|home)\s+){0,3}track\b/i;
const TRACK_NEW = /\bnew\s+track\b/i;
const NL_RACE =
  /\b(nieuwe\s+race|race\s+(aanmaken|maken|instellen|opzetten))\b/i;
const NL_TRACK =
  /\b(nieuwe\s+baan|baan\s+(aanmaken|maken|instellen|opzetten))\b/i;
const DE_RACE = /\b(neues\s+rennen|rennen\s+(erstellen|anlegen|einrichten))\b/i;
const DE_TRACK =
  /\b(neue\s+(bahn|strecke)|(bahn|strecke)\s+(erstellen|anlegen|einrichten))\b/i;

/**
 * Returns the guided flow for a typed request such as "I want to set up a
 * new race". Questions ("How do I…?") and requests that already give details
 * (numbers, a name) go to the AI as before.
 */
export function detectGuidedSetupIntent(question: string): GuidedFlowId | null {
  const q = (question || "").trim();
  if (!q || QUESTION_START.test(q)) return null;
  if (/\d/.test(q) || /\b(named|called|genaamd|namens)\b/i.test(q)) return null;
  return detectGuidedSetupTopic(q);
}

/**
 * Returns the guided flow when a text is about setting up a race or a track,
 * questions included ("How do I set up a new race?"). Used to offer the
 * guided setup under an AI answer.
 */
export function detectGuidedSetupTopic(text: string): GuidedFlowId | null {
  const q = (text || "").trim();
  if (!q) return null;
  if (
    RACE_CREATE.test(q) ||
    RACE_NEW.test(q) ||
    NL_RACE.test(q) ||
    DE_RACE.test(q)
  ) {
    return "race";
  }
  if (
    TRACK_CREATE.test(q) ||
    TRACK_NEW.test(q) ||
    NL_TRACK.test(q) ||
    DE_TRACK.test(q)
  ) {
    return "track";
  }
  return null;
}

export const GUIDED_FLOW_PAGES: Record<GuidedFlowId, string> = {
  race: "race-editor",
  track: "track-editor",
};
