/**
 * Guided setup for the AI Assistant panel: a short, fixed list of tap-answer
 * questions that fills in a new race, track or slotcar, or walks through
 * connecting a lap counter. It runs entirely in the app (no AI call, no
 * quota); the fill-in setups end in the editor's normal change review.
 */
import type { ProposedChange } from "./assistant.service";

export type GuidedFlowId =
  | "race"
  | "track"
  | "car"
  | "hardware"
  | "laps"
  | "firstnight"
  | "season"
  | "team";
export type GuidedStepKind =
  | "choice"
  | "toggles"
  | "text"
  | "summary"
  | "steps";

export interface GuidedOption {
  key: string;
  labelKey: string;
  /** Plain text label (used for numbers and names that need no translation). */
  label?: string;
  descKey?: string;
  params?: Record<string, string | number>;
  suggested?: boolean;
}

/** One instruction of a show-me walkthrough, with what to highlight. */
export interface GuidedInstruction {
  textKey: string;
  /** Part of the page to highlight with "Show me where". */
  target?: string;
  /** Another guided setup this step can start. */
  flow?: GuidedFlowId;
  /** A page this step can open. */
  route?: string;
}

export interface GuidedStep {
  id: string;
  kind: GuidedStepKind;
  titleKey: string;
  hintKey: string;
  options: GuidedOption[];
  items?: GuidedInstruction[];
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

/** A practice: timed sessions until stopped, or one session without an end (#471). */
const PRACTICE_FORMATS = ["sessions", "endless"];
const PRACTICE_SESSIONS = ["T3", "T5", "T10", "T20"];
const PRACTICE_START_SECONDS = 10;
const RACE_KINDS = ["club", "practice", "endurance", "fun"];
const RACE_ENDS = ["T3", "T5", "T10", "T60", "L10", "L20", "L50"];
const RACE_WINS = ["LAP_COUNT", "TOTAL_TIME", "FASTEST_LAP", "AVERAGE_LAP"];
const RACE_EXTRAS = ["minlap", "yellow", "autonext", "fuel", "rank"];
const RACE_GROUPS = ["1", "2", "3", "4"];
const RACE_GROUP_OPTIONS = ["balance", "rotate", "emptylanes"];
export const GUIDED_CAR_BRANDS = [
  "Scalextric",
  "Carrera",
  "Slot.it",
  "NSR",
  "Policar",
  "SCX",
  "Ninco",
  "BRM",
];
const CAR_SCALES = ["1/32", "1/24", "1/43", "1/64"];
const CAR_CLASSES = [
  "gt",
  "openwheel",
  "touring",
  "prototype",
  "rally",
  "classic",
  "other",
];
const HW_DEVICES = ["arduino", "trackmate", "phidget", "ds", "unsure"];
const FUEL_LAPS = ["10", "20", "30", "50"];
const FUEL_OUT = ["DO_NOT_COUNT_LAPS", "POWER_STUTTER", "END_HEAT"];
const FUEL_REFUEL: Record<string, number> = { fast: 20, normal: 10, slow: 5 };
/** Average fuel used per lap with the default usage settings (3 to 5). */
const FUEL_PER_LAP = 4;
const LAPS_SYMPTOMS = ["none", "first", "dropped", "double", "always"];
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
  if (flow === "car") return { carscale: "1/32" };
  if (flow === "race") {
    return {
      groups: "1",
      groupopts: { balance: true, rotate: false, emptylanes: false },
      fuellaps: "20",
      fuelout: "DO_NOT_COUNT_LAPS",
      fuelrefuel: "normal",
      fuelreset: "full",
      extras: {
        minlap: true,
        yellow: true,
        autonext: false,
        fuel: false,
        rank: true,
      },
    };
  }
  if (flow !== "track") return {};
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
  if (flow === "race") return raceSteps(answers);
  if (flow === "car") return carSteps();
  if (flow === "hardware") return hardwareSteps(answers);
  if (flow === "laps") return lapsSteps(answers);
  if (flow === "firstnight" || flow === "season" || flow === "team") {
    return [walkthroughStep(flow)];
  }
  return trackSteps(answers, info);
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
  if (practice) {
    steps.push(choice("format", PRACTICE_FORMATS, "sessions", true));
    if (answers["format"] !== "endless") {
      steps.push(choice("session", PRACTICE_SESSIONS, "T10"));
    }
  } else {
    steps.push(choice("end", RACE_ENDS, suggestedRaceEnd(answers["kind"])));
    steps.push(choice("win", RACE_WINS, suggestedRaceWin(answers["end"])));
    const groups = choice("groups", RACE_GROUPS, "1", true);
    steps.push(groups);
    if (Number(answers["groups"]) > 1) {
      steps.push({
        ...choice("groupopts", RACE_GROUP_OPTIONS, undefined, true),
        kind: "toggles",
      });
    }
  }
  const extras = RACE_EXTRAS.filter((k) => !(practice && k === "rank"));
  steps.push({
    ...choice("extras", extras, undefined, true),
    kind: "toggles",
  });
  if (answers["extras"]?.["fuel"]) {
    steps.push(choice("fuellaps", FUEL_LAPS, "20"));
    steps.push(choice("fuelout", FUEL_OUT, "DO_NOT_COUNT_LAPS", true));
    steps.push(choice("fuelrefuel", Object.keys(FUEL_REFUEL), "normal", true));
    steps.push(choice("fuelreset", ["full", "carry"], "full", true));
  }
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

function carSteps(): GuidedStep[] {
  const brands = choice("brand", [...GUIDED_CAR_BRANDS, "other"], undefined);
  brands.options.forEach((o) => {
    if (o.key !== "other") o.label = o.key;
  });
  const scales = choice("carscale", CAR_SCALES, "1/32");
  scales.options.forEach((o) => (o.label = o.key));
  return [
    brands,
    scales,
    choice("carclass", CAR_CLASSES, undefined),
    choice("build", ["stock", "modified"], undefined, true),
    textStep("car_name"),
    summaryStep("car_summary"),
  ];
}

/** What to do, step by step, for each kind of lap counter. */
const HW_INSTRUCTIONS: Record<string, GuidedInstruction[]> = {
  arduino: [
    { textKey: `${P}HW_EDIT`, target: "edit-track-btn" },
    { textKey: `${P}HW_ARDUINO_ADD`, target: "interface-list-section" },
    { textKey: `${P}HW_ARDUINO_BOARD`, target: "arduino-main-config-0" },
    { textKey: `${P}HW_ARDUINO_PINS`, target: "arduino-digital-section-0" },
    { textKey: `${P}HW_SAVE_TEST` },
  ],
  trackmate: [
    { textKey: `${P}HW_EDIT`, target: "edit-track-btn" },
    { textKey: `${P}HW_TRACKMATE_ADD`, target: "interface-list-section" },
    { textKey: `${P}HW_TRACKMATE_PORT`, target: "trakmate-main-config-0" },
    { textKey: `${P}HW_TRACKMATE_SENSORS`, target: "trakmate-main-config-0" },
    { textKey: `${P}HW_SAVE_TEST` },
  ],
  phidget: [
    { textKey: `${P}HW_EDIT`, target: "edit-track-btn" },
    { textKey: `${P}HW_PHIDGET_ADD`, target: "interface-list-section" },
    { textKey: `${P}HW_PHIDGET_DEVICE`, target: "phidget-main-config-0" },
    {
      textKey: `${P}HW_PHIDGET_INPUTS`,
      target: "phidget-digital-in-section-0",
    },
    { textKey: `${P}HW_SAVE_TEST` },
  ],
  ds: [
    { textKey: `${P}HW_EDIT`, target: "edit-track-btn" },
    { textKey: `${P}HW_DS_ADD`, target: "interface-list-section" },
    { textKey: `${P}HW_DS_PORT`, target: "ds-main-config-0" },
    { textKey: `${P}HW_DS_LANES`, target: "ds-lanes-0" },
    { textKey: `${P}HW_SAVE_TEST` },
  ],
  unsure: [
    { textKey: `${P}HW_ABOUT_ARDUINO` },
    { textKey: `${P}HW_ABOUT_TRACKMATE` },
    { textKey: `${P}HW_ABOUT_PHIDGET` },
    { textKey: `${P}HW_ABOUT_DS` },
    { textKey: `${P}HW_ABOUT_OTHER` },
  ],
};

function hardwareSteps(answers: GuidedAnswers): GuidedStep[] {
  const device = choice("device", HW_DEVICES, undefined, true);
  const picked = String(answers["device"] || "arduino");
  return [
    device,
    {
      id: "howto",
      kind: "steps",
      titleKey: `${P}HW_HOWTO_${picked.toUpperCase()}_TITLE`,
      hintKey: `${P}HW_HOWTO_HINT`,
      options: [],
      items: HW_INSTRUCTIONS[picked] || HW_INSTRUCTIONS["arduino"],
    },
  ];
}

/** What to check for each lap counting problem, most likely first. */
const LAPS_INSTRUCTIONS: Record<string, GuidedInstruction[]> = {
  none: [
    { textKey: `${P}LAPS_CONNECTED`, target: "interface-list-section" },
    { textKey: `${P}LAPS_BADGE`, target: "arduino-digital-section-0" },
    { textKey: `${P}LAPS_RACE_TRACK` },
    { textKey: `${P}LAPS_REPORT` },
  ],
  first: [
    { textKey: `${P}LAPS_START_BEHIND` },
    { textKey: `${P}LAPS_FIX_NOW` },
  ],
  dropped: [
    { textKey: `${P}LAPS_MIN_LAP_LOWER` },
    { textKey: `${P}LAPS_FIX_NOW` },
  ],
  double: [
    { textKey: `${P}LAPS_MIN_LAP_RAISE` },
    { textKey: `${P}LAPS_DEBOUNCE`, target: "arduino-debounce-0" },
    { textKey: `${P}LAPS_FIX_NOW` },
  ],
  always: [
    { textKey: `${P}LAPS_NC`, target: "arduino-nc-sensors-0" },
    { textKey: `${P}LAPS_WIRING` },
    { textKey: `${P}LAPS_FIX_NOW` },
  ],
};

function lapsSteps(answers: GuidedAnswers): GuidedStep[] {
  const picked = String(answers["symptom"] || "none");
  return [
    choice("symptom", LAPS_SYMPTOMS, undefined, true),
    {
      id: "fix",
      kind: "steps",
      titleKey: `${P}LAPS_FIX_${picked.toUpperCase()}_TITLE`,
      hintKey: `${P}LAPS_FIX_HINT`,
      options: [],
      items: LAPS_INSTRUCTIONS[picked] || LAPS_INSTRUCTIONS["none"],
    },
  ];
}

/** One-page walkthroughs: the first race night, a season and a team. */
const WALKTHROUGHS: Record<string, GuidedInstruction[]> = {
  firstnight: [
    { textKey: `${P}FIRST_TRACK`, flow: "track" },
    { textKey: `${P}FIRST_HARDWARE`, flow: "hardware" },
    { textKey: `${P}FIRST_DRIVERS`, route: "/driver-editor" },
    { textKey: `${P}FIRST_RACE`, flow: "race" },
    { textKey: `${P}FIRST_RACEDAY`, route: "/raceday-setup" },
  ],
  season: [
    { textKey: `${P}SEASON_ADD` },
    { textKey: `${P}SEASON_NAME`, target: "season-name" },
    { textKey: `${P}SEASON_DROPS`, target: "season-drops" },
    { textKey: `${P}SEASON_RACEDAY`, route: "/raceday-setup" },
    { textKey: `${P}SEASON_PAST`, target: "btn-add-race" },
    { textKey: `${P}SEASON_STANDINGS`, target: "season-editor-standings" },
  ],
  team: [
    { textKey: `${P}TEAM_ADD` },
    { textKey: `${P}TEAM_NAME`, target: "team-name-input" },
    { textKey: `${P}TEAM_LOGO`, target: "avatar-selector" },
    { textKey: `${P}TEAM_MEMBERS`, target: "available-drivers-section" },
    { textKey: `${P}TEAM_ORDER`, target: "assigned-drivers-section" },
    { textKey: `${P}TEAM_SAVE` },
  ],
};

function walkthroughStep(flow: string): GuidedStep {
  const up = flow.toUpperCase();
  return {
    id: flow,
    kind: "steps",
    titleKey: `${P}${up}_TITLE`,
    hintKey: `${P}${up}_HINT`,
    options: [],
    items: WALKTHROUGHS[flow],
  };
}

export function buildCarChanges(
  answers: GuidedAnswers,
  name: string,
  className: string,
  reason = "Guided setup",
): ProposedChange[] {
  const changes: ProposedChange[] = [];
  const add = (path: string, value: any) =>
    changes.push({ path, value, reason });
  if (name.trim()) add("name", name.trim());
  const brand = String(answers["brand"] || "");
  if (brand && brand !== "other") add("brand", brand);
  if (answers["carscale"]) add("scale", String(answers["carscale"]));
  if (className.trim() && answers["carclass"] !== "other") {
    add("carClass", className.trim());
  }
  add("modified", answers["build"] === "modified");
  return changes;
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
    const endless = answers["format"] === "endless";
    const minutes = Number(String(answers["session"] || "T10").slice(1));
    add("heat_scoring.finish_method", "Timed");
    add("heat_scoring.finish_value", endless ? 0 : minutes * 60);
    add("heat_times_through", endless ? 1 : 0);
    add("heat_rotation_type", "SingleHeat");
    if (!endless) add("auto_start_time", PRACTICE_START_SECONDS);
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
    const groups = Number(answers["groups"]) || 1;
    const groupOpts = answers["groupopts"] || {};
    add("group_options.enabled", groups > 1);
    if (groups > 1) {
      add("group_options.max_groups", groups);
      add("group_options.balance", Boolean(groupOpts["balance"]));
      add("group_options.rotate_group_heats", Boolean(groupOpts["rotate"]));
      add("group_options.allow_empty_lanes", Boolean(groupOpts["emptylanes"]));
    }
    add("exclude_from_rankings", !extras["rank"]);
  }
  add("min_lap_time", extras["minlap"] ? DEFAULT_MIN_LAP_TIME : 0);
  add("racing_yellow_enabled", Boolean(extras["yellow"]));
  add("auto_advance_time", extras["autonext"] ? AUTO_NEXT_SECONDS : 0);
  add("fuel_options.enabled", Boolean(extras["fuel"]));
  if (extras["fuel"]) {
    add(
      "fuel_options.capacity",
      (Number(answers["fuellaps"]) || 20) * FUEL_PER_LAP,
    );
    add(
      "fuel_options.out_of_fuel_action",
      String(answers["fuelout"] || "DO_NOT_COUNT_LAPS"),
    );
    add(
      "fuel_options.refuel_rate",
      FUEL_REFUEL[String(answers["fuelrefuel"])] ?? FUEL_REFUEL["normal"],
    );
    add(
      "fuel_options.reset_fuel_at_heat_start",
      answers["fuelreset"] !== "carry",
    );
  }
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

/** "Sessions of 10:00 until you stop", or the never-ending session (#471). */
function practiceRow(answers: GuidedAnswers) {
  return {
    labelKey: `${P}SUMMARY_HEATS`,
    valueKey:
      answers["format"] === "endless"
        ? "RE_PF_ENDLESS"
        : "RE_PF_SUM_KEEP_GOING",
    params: { time: `${String(answers["session"] || "T10").slice(1)}:00` },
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
  if (flow === "car") {
    rows.push(
      answers["brand"] && answers["brand"] !== "other"
        ? { labelKey: `${P}SUMMARY_BRAND`, value: String(answers["brand"]) }
        : { labelKey: `${P}SUMMARY_BRAND`, valueKey: `${P}BRAND_OTHER` },
    );
    rows.push({
      labelKey: `${P}SUMMARY_SCALE`,
      value: String(answers["carscale"] || ""),
    });
    rows.push({
      labelKey: `${P}SUMMARY_CLASS`,
      valueKey: `${P}CARCLASS_${String(answers["carclass"] || "other").toUpperCase()}`,
    });
    rows.push({
      labelKey: `${P}SUMMARY_BUILD`,
      valueKey: `${P}BUILD_${String(answers["build"] || "stock").toUpperCase()}`,
    });
    return rows;
  }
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
    rows.push(practiceRow(answers));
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
    const groups = Number(answers["groups"]) || 1;
    rows.push({
      labelKey: `${P}SUMMARY_GROUPS`,
      valueKey: groups > 1 ? `${P}GROUPS_COUNT` : `${P}GROUPS_NONE`,
      params: { count: groups },
    });
  }
  for (const key of RACE_EXTRAS) {
    if (kind === "practice" && key === "rank") continue;
    rows.push({
      labelKey: `${P}EXTRAS_${key.toUpperCase()}`,
      valueKey: extras[key] ? `${P}ON` : `${P}OFF`,
    });
  }
  if (extras["fuel"]) {
    rows.push({
      labelKey: `${P}SUMMARY_FUEL`,
      valueKey: `${P}SUMMARY_FUEL_VALUE`,
      params: { laps: Number(answers["fuellaps"]) || 20 },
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
const CAR_CREATE =
  /\b(add|create|make|set\s*up|setup|enter|register)\s+(?:(?:a|an|my|the|our|new|another)\s+){0,3}(slot\s*car|slotcar|car)s?\b/i;
const CAR_NEW = /\bnew\s+(slot\s*car|slotcar|car)s?\b/i;
const HARDWARE_TOPIC =
  /\b(connect|set\s*up|setup|install|hook\s*up|add|configure|wire|use)\s+(?:(?:a|an|my|the|our|new)\s+){0,3}(lap\s*counter|lap\s*timer|arduino|track\s*mate|trakmate|trackmate|phidgets?|ds\s*\d*|sensors?|timing\s+hardware|hardware)\b/i;
const LAPS_TOPIC =
  /\b(laps?\b[^.?!]*\b(not|isn'?t|aren'?t|don'?t|doesn'?t|won'?t|never|stopped)\b[^.?!]*\b(count|counting|counted|register|registering|show|showing)|double\s+laps?|laps?\s+(are\s+)?count(ed|ing)?\s+twice|missing\s+laps?|ghost\s+laps?|false\s+laps?)/i;
const FIRSTNIGHT_TOPIC =
  /\b(first\s+race(\s+night)?|get(ting)?\s+started|where\s+do\s+i\s+(start|begin)|new\s+to\s+(rc\s*ai|race\s*coordinator)|first\s+time\s+(using|with))\b/i;
const SEASON_TOPIC =
  /\b((set\s*up|setup|create|make|start|add|run)\s+(?:(?:a|an|my|the|our|new)\s+){0,2}(season|championship)|new\s+(season|championship))\b/i;
const TEAM_TOPIC =
  /\b((set\s*up|setup|create|make|add|form)\s+(?:(?:a|an|my|the|our|new)\s+){0,2}team|new\s+team)\b/i;
const GROUPS_TOPIC =
  /\b(groups?\b.*\bdrivers?|drivers?\b.*\bgroups?|more\s+drivers\s+than\s+lanes|too\s+many\s+drivers|big\s+field|\d+\s+drivers)\b/i;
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
  if (LAPS_TOPIC.test(q)) return "laps";
  if (FIRSTNIGHT_TOPIC.test(q)) return "firstnight";
  if (HARDWARE_TOPIC.test(q)) return "hardware";
  if (SEASON_TOPIC.test(q)) return "season";
  if (TEAM_TOPIC.test(q)) return "team";
  if (CAR_CREATE.test(q) || CAR_NEW.test(q)) return "car";
  if (GROUPS_TOPIC.test(q)) return "race";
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

/** The page each guided setup works on; null means any page. */
export const GUIDED_FLOW_PAGES: Record<GuidedFlowId, string | null> = {
  race: "race-editor",
  track: "track-editor",
  car: "car-editor",
  hardware: "track-editor",
  laps: "track-editor",
  firstnight: null,
  season: "season-editor",
  team: "team-editor",
};

/** Guided setups that end in the change review (the others only guide). */
export function guidedFlowReviews(flow: GuidedFlowId): boolean {
  return flow === "race" || flow === "track" || flow === "car";
}
