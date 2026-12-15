import {
  DiffFieldDescriptor,
  DiffReviewController,
  DiffReviewItem,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  ProposedChange,
} from "@app/services/assistant.service";

export const RACE_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Race Name" },
  { path: "min_lap_time", type: "number", label: "Min Lap Time (s)", min: 0 },
  { path: "drift_time", type: "number", label: "Drift Time (s)", min: 0 },
  {
    path: "auto_yellow_on_min_lap_time",
    type: "boolean",
    label: "Auto Yellow on Min Lap Time",
  },
  { path: "practice", type: "boolean", label: "Practice Mode" },
  {
    path: "exclude_from_rankings",
    type: "boolean",
    label: "Exclude from Rankings",
  },
  {
    path: "adjust_drift_laps",
    type: "boolean",
    label: "Exclude Drift Laps from Records",
  },
  {
    path: "heat_rotation_type",
    type: "string",
    label: "Heat Rotation",
    enumValues: [
      "RoundRobin",
      "Bracket",
      "Swiss",
      "CustomRoundRobin",
      "Custom",
    ],
  },
  {
    path: "heat_times_through",
    type: "number",
    label: "Heat Times Through",
    min: 1,
  },
  { path: "reverse_heats", type: "boolean", label: "Reverse Heats" },
  { path: "cars_stay_in_lanes", type: "boolean", label: "Cars Stay in Lanes" },
  {
    path: "driver_lane_selection",
    type: "boolean",
    label: "Driver Lane Selection",
  },
  {
    path: "auto_start_time",
    type: "number",
    label: "Auto Start Time (s)",
    min: 0,
  },
  {
    path: "auto_advance_time",
    type: "number",
    label: "Auto Advance Time (s)",
    min: 0,
  },
  { path: "start_time", type: "number", label: "Start Countdown (s)", min: 0 },
  {
    path: "restart_time",
    type: "number",
    label: "Restart Countdown (s)",
    min: 0,
  },
  {
    path: "start_randomizer",
    type: "number",
    label: "Start Randomizer (s)",
    min: 0,
  },
  {
    path: "restart_randomizer",
    type: "number",
    label: "Restart Randomizer (s)",
    min: 0,
  },
  {
    path: "racing_yellow_enabled",
    type: "boolean",
    label: "Racing Yellow Enabled",
  },
  {
    path: "racing_yellow_restart_time",
    type: "number",
    label: "Racing Yellow Restart Time (s)",
    min: 0,
  },
  {
    path: "heat_scoring.finish_method",
    type: "string",
    label: "Heat Finish Method",
    enumValues: ["Lap", "Timed"],
  },
  {
    path: "heat_scoring.finish_value",
    type: "number",
    label: "Heat Finish Value",
    min: 1,
  },
  {
    path: "heat_scoring.heat_ranking",
    type: "string",
    label: "Heat Ranking",
    enumValues: ["LAP_COUNT", "FASTEST_LAP", "TOTAL_TIME"],
  },
  {
    path: "heat_scoring.heat_ranking_tiebreaker",
    type: "string",
    label: "Heat Ranking Tiebreaker",
    enumValues: [
      "FIRST_TO_SET_TIME",
      "SECOND_BEST_LAP_TIME",
      "AVERAGE_LAP_TIME",
      "MEDIAN_LAP_TIME",
      "FASTEST_LAP_TIME",
    ],
  },
  {
    path: "heat_scoring.allow_finish",
    type: "string",
    label: "Allow Finish",
    enumValues: [
      "None",
      "Allow",
      "SingleLap",
      "NoneAutoSegments",
      "SingleLapAutoSegments",
    ],
  },
  {
    path: "overall_scoring.ranking_method",
    type: "string",
    label: "Overall Ranking Method",
    enumValues: [
      "LAP_COUNT",
      "FASTEST_LAP",
      "TOTAL_TIME",
      "AVERAGE_LAP",
      "POINTS",
    ],
  },
  {
    path: "overall_scoring.tiebreaker",
    type: "string",
    label: "Overall Tiebreaker",
    enumValues: [
      "FASTEST_LAP_TIME",
      "MEDIAN_LAP_TIME",
      "AVERAGE_LAP_TIME",
      "TOTAL_TIME",
      "LAP_COUNT",
    ],
  },
  {
    path: "overall_scoring.dropped_heats",
    type: "number",
    label: "Dropped Heats",
    min: 0,
  },
  {
    path: "fuel_options.enabled",
    type: "boolean",
    label: "Analog Fuel Enabled",
  },
  {
    path: "fuel_options.reset_fuel_at_heat_start",
    type: "boolean",
    label: "Reset Fuel at Heat Start",
  },
  {
    path: "fuel_options.capacity",
    type: "number",
    label: "Fuel Capacity",
    min: 1,
  },
  {
    path: "fuel_options.start_level",
    type: "number",
    label: "Fuel Start Level",
    min: 0,
  },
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
  {
    path: "fuel_options.refuel_rate",
    type: "number",
    label: "Refuel Rate",
    min: 0,
  },
  {
    path: "fuel_options.pit_stop_delay",
    type: "number",
    label: "Pit Stop Delay (s)",
    min: 0,
  },
];

export const RACE_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Race Name", sectionId: "race-name-section" },
  min_lap_time: { label: "Min Lap Time", sectionId: "general-section" },
  drift_time: { label: "Drift Time", sectionId: "general-section" },
  auto_yellow_on_min_lap_time: {
    label: "Auto Yellow on Min Lap Time",
    sectionId: "general-section",
  },
  practice: { label: "Practice Mode", sectionId: "general-section" },
  exclude_from_rankings: {
    label: "Exclude from Rankings",
    sectionId: "general-section",
  },
  adjust_drift_laps: {
    label: "Exclude Drift Laps",
    sectionId: "general-section",
  },
  heat_rotation_type: { label: "Heat Rotation", sectionId: "heats-section" },
  heat_times_through: {
    label: "Heat Times Through",
    sectionId: "heats-section",
  },
  reverse_heats: { label: "Reverse Heats", sectionId: "heats-section" },
  cars_stay_in_lanes: {
    label: "Cars Stay in Lanes",
    sectionId: "heats-section",
  },
  driver_lane_selection: {
    label: "Driver Lane Selection",
    sectionId: "heats-section",
  },
  auto_start_time: { label: "Auto Start Time", sectionId: "heats-section" },
  auto_advance_time: { label: "Auto Advance Time", sectionId: "heats-section" },
  start_time: { label: "Start Time", sectionId: "start-method-section" },
  restart_time: { label: "Restart Time", sectionId: "start-method-section" },
  start_randomizer: {
    label: "Start Randomizer",
    sectionId: "start-method-section",
  },
  restart_randomizer: {
    label: "Restart Randomizer",
    sectionId: "start-method-section",
  },
  racing_yellow_enabled: {
    label: "Racing Yellow",
    sectionId: "start-method-section",
  },
  racing_yellow_restart_time: {
    label: "Racing Yellow Restart Time",
    sectionId: "start-method-section",
  },
  "heat_scoring.finish_method": {
    label: "Finish Method",
    sectionId: "scoring-section",
  },
  "heat_scoring.finish_value": {
    label: "Finish Value",
    sectionId: "scoring-section",
  },
  "heat_scoring.heat_ranking": {
    label: "Heat Ranking",
    sectionId: "scoring-section",
  },
  "heat_scoring.heat_ranking_tiebreaker": {
    label: "Heat Tiebreaker",
    sectionId: "scoring-section",
  },
  "heat_scoring.allow_finish": {
    label: "Allow Finish",
    sectionId: "scoring-section",
  },
  "overall_scoring.ranking_method": {
    label: "Overall Ranking",
    sectionId: "scoring-section",
  },
  "overall_scoring.tiebreaker": {
    label: "Overall Tiebreaker",
    sectionId: "scoring-section",
  },
  "overall_scoring.dropped_heats": {
    label: "Dropped Heats",
    sectionId: "scoring-section",
  },
  "fuel_options.enabled": {
    label: "Analog Fuel Enabled",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.reset_fuel_at_heat_start": {
    label: "Reset Fuel at Heat Start",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.capacity": {
    label: "Fuel Capacity",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.start_level": {
    label: "Start Level",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.usage_type": {
    label: "Fuel Usage Type",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.out_of_fuel_action": {
    label: "Out of Fuel Action",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.refuel_rate": {
    label: "Refuel Rate",
    sectionId: "analog-fuel-section",
  },
  "fuel_options.pit_stop_delay": {
    label: "Pit Stop Delay",
    sectionId: "analog-fuel-section",
  },
};

export function readNestedPath(obj: any, path: string): any {
  if (!obj || !path) return undefined;
  return path
    .split(".")
    .reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
}

export function writeNestedPath(obj: any, path: string, value: any): void {
  if (!obj || !path) return;
  const parts = path.split(".");
  let target = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (target[parts[i]] == null || typeof target[parts[i]] !== "object") {
      target[parts[i]] = {};
    }
    target = target[parts[i]];
  }
  target[parts[parts.length - 1]] = value;
}

export function buildRaceEditorContext(host: any): AssistantEditorContext {
  return {
    page: "race-editor",
    getEditorState: () => host.editingRace || null,
    allowedFields: RACE_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    startReview: (changes: ProposedChange[]) =>
      beginRaceDiffReview(host, changes),
  };
}

export function beginRaceDiffReview(
  host: any,
  changes: ProposedChange[],
): boolean {
  const controller: DiffReviewController = host.diffReview;
  if (!host.editingRace || !controller) return false;
  const started = controller.beginReview(
    changes,
    (path) => readNestedPath(host.editingRace, path),
    RACE_DIFF_DESCRIPTORS,
  );
  if (started && host.sectionsExpanded) {
    host.sectionsExpanded.general = true;
    host.sectionsExpanded.heats = true;
    host.sectionsExpanded.start_method = true;
    host.sectionsExpanded.scoring = true;
    host.sectionsExpanded.fuel_analog = true;
  }
  host.cdr?.detectChanges?.();
  return started;
}

export function finishRaceDiffReview(host: any): void {
  const controller: DiffReviewController = host.diffReview;
  if (!controller) return;
  const totalCount = controller.items.length;
  const rejectedCount = controller.rejectedCount;
  const accepted: DiffReviewItem[] = controller.finishReview();
  host.assistantService?.trackDiffReviewCompleted?.(
    "race-editor",
    accepted.length > 0 ? "applied" : "applied_none",
    totalCount,
    accepted.length,
    rejectedCount,
  );
  if (accepted.length > 0 && host.editingRace) {
    if (!host.isEditMode && !host.selectedRace?.compatibility?.is_read_only) {
      host.isEditMode = true;
    }
    for (const item of accepted) {
      writeNestedPath(host.editingRace, item.path, item.proposedValue);
    }
    if (typeof host.captureState === "function") {
      host.captureState();
    }
  }
  host.cdr?.detectChanges?.();
}

export function cancelRaceDiffReview(host: any): void {
  const controller: DiffReviewController = host.diffReview;
  if (!controller) return;
  const totalCount = controller.items.length;
  const acceptedCount = controller.acceptedCount;
  const rejectedCount = controller.rejectedCount;
  controller.cancelReview();
  host.assistantService?.trackDiffReviewCompleted?.(
    "race-editor",
    "cancelled",
    totalCount,
    acceptedCount,
    rejectedCount,
  );
  host.cdr?.detectChanges?.();
}
