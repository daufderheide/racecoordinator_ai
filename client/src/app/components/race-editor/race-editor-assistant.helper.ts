import {
  DiffFieldDescriptor,
  DiffReviewController,
  DiffReviewItem,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  AssistantMessage,
  AssistantUiTarget,
  createToolbarEditHelpStep,
  createToolbarEditUiTarget,
  extractAssistantStepExcerpt,
  ProposedChange,
} from "@app/services/assistant.service";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { RaceEditorNormalizationHelper } from "./race-editor-normalization.helper";
import { RaceEditorOptionsHelper } from "./race-editor-options.helper";
import { RaceEditorPersistenceHelper } from "./race-editor-persistence.helper";
import { RaceEditorUiHelper } from "./race-editor-ui.helper";

export const RACE_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Race Name" },
  {
    path: "min_lap_time",
    type: "number",
    label:
      "Min Lap Time Filter (seconds; rejects false fast lap hits, NOT heat duration)",
    min: 0,
  },
  { path: "drift_time", type: "number", label: "Drift Time (s)", min: 0 },
  {
    path: "auto_yellow_on_min_lap_time",
    type: "boolean",
    label: "Auto Yellow on Min Lap Time",
  },
  {
    path: "practice",
    type: "boolean",
    label:
      "Practice Mode (true ONLY for non-scoring practice/qualifying; default false). One never-ending session: finish_method Timed, finish_value 0. Timed sessions until stopped: finish_value = session seconds, heat_times_through 0",
  },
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
  {
    path: "heat_times_through",
    type: "number",
    label:
      "Heat Times Through (0 = keep going until stopped; 0 ONLY when practice is true)",
    min: 0,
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
    label: "Heat Finish Method ('Timed' for timed heats, 'Lap' for lap races)",
    enumValues: ["Lap", "Timed"],
  },
  {
    path: "heat_scoring.finish_value",
    type: "number",
    label:
      "Heat Finish Value (total seconds when Timed e.g. 3 min = 180; lap count when Lap)",
    min: 1,
  },
  {
    path: "heat_scoring.heat_ranking",
    type: "string",
    label:
      "Heat Ranking (per-heat standings: LAP_COUNT, FASTEST_LAP, TOTAL_TIME; use overall_scoring.ranking_method for AVERAGE_LAP)",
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
    label:
      "Overall Ranking / Scoring Method (use AVERAGE_LAP when scoring by average lap time)",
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
  {
    path: "group_options.enabled",
    type: "boolean",
    label: "Groups Enabled (must be true whenever using driver groups)",
  },
  {
    path: "group_options.max_groups",
    type: "number",
    label: "Max Groups",
    min: 1,
  },
  {
    path: "group_options.min_advancing",
    type: "number",
    label: "Min Advancing per Group",
    min: 0,
  },
  {
    path: "group_options.balance",
    type: "boolean",
    label: "Balance Groups",
  },
  {
    path: "group_options.allow_empty_lanes",
    type: "boolean",
    label: "Allow Empty Lanes in Groups",
  },
  {
    path: "group_options.force_multiple_of_max",
    type: "boolean",
    label: "Force Multiple of Max Groups",
  },
  {
    path: "group_options.rotate_group_heats",
    type: "boolean",
    label: "Rotate Group Heats",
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
  "group_options.enabled": {
    label: "Groups Enabled",
    sectionId: "group-section",
  },
  "group_options.max_groups": {
    label: "Max Groups",
    sectionId: "group-section",
  },
  "group_options.min_advancing": {
    label: "Min Advancing",
    sectionId: "group-section",
  },
  "group_options.balance": {
    label: "Balance Groups",
    sectionId: "group-section",
  },
  "group_options.allow_empty_lanes": {
    label: "Allow Empty Lanes",
    sectionId: "group-section",
  },
  "group_options.force_multiple_of_max": {
    label: "Force Multiple of Max",
    sectionId: "group-section",
  },
  "group_options.rotate_group_heats": {
    label: "Rotate Group Heats",
    sectionId: "group-section",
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

export const RACE_FIELD_TO_OPTION_ID: Record<string, string> = {
  min_lap_time: "min-lap-time-input",
  drift_time: "drift-time-input",
  auto_yellow_on_min_lap_time: "auto-yellow-on-min-lap-time-input",
  practice: "practice-input",
  exclude_from_rankings: "use-for-rankings-input",
  adjust_drift_laps: "adjust-drift-laps-input",
  heat_rotation_type: "heat-rotation-select",
  heat_times_through: "heat-times-through-input",
  reverse_heats: "reverse-heats-input",
  cars_stay_in_lanes: "cars-stay-in-lanes-input",
  driver_lane_selection: "driver-lane-selection-input",
  auto_start_time: "auto-start-time-input",
  auto_advance_time: "auto-advance-time-input",
  start_time: "start-time-input",
  restart_time: "restart-time-input",
  start_randomizer: "start-randomizer-input",
  restart_randomizer: "restart-randomizer-input",
  racing_yellow_enabled: "racing-yellow-enabled",
  racing_yellow_restart_time: "racing-yellow-restart-time-input",
  "heat_scoring.finish_method": "finish-method-select",
  "heat_scoring.finish_value": "finish-value-input",
  "heat_scoring.heat_ranking": "heat-ranking-select",
  "heat_scoring.heat_ranking_tiebreaker": "heat-tiebreaker-select",
  "heat_scoring.allow_finish": "allow-finish-select",
  "overall_scoring.ranking_method": "overall-ranking-select",
  "overall_scoring.tiebreaker": "overall-tiebreaker-select",
  "overall_scoring.dropped_heats": "dropped-heats-input",
  "fuel_options.enabled": "fuel-enabled-input",
  "fuel_options.reset_fuel_at_heat_start": "fuel-reset-at-start-input",
  "fuel_options.capacity": "fuel-capacity-input",
  "fuel_options.start_level": "fuel-start-level-input",
  "fuel_options.usage_type": "fuel-usage-type-select",
  "fuel_options.out_of_fuel_action": "fuel-out-of-fuel-action-select",
  "fuel_options.refuel_rate": "fuel-refuel-rate-input",
  "fuel_options.pit_stop_delay": "fuel-pit-delay-input",
  "group_options.enabled": "groups-enabled-input",
  "group_options.max_groups": "groups-max-input",
  "group_options.min_advancing": "groups-min-advancing-input",
  "group_options.balance": "groups-balance-input",
  "group_options.allow_empty_lanes": "groups-allow-empty-input",
  "group_options.force_multiple_of_max": "groups-force-multiple-input",
  "group_options.rotate_group_heats": "groups-rotate-heats-input",
};

const OPTION_ID_TO_FIELD: Record<string, string> = Object.fromEntries(
  Object.entries(RACE_FIELD_TO_OPTION_ID).map(([path, id]) => [id, path]),
);

export function buildRaceUiTargets(
  translationService?: TranslationService,
): AssistantUiTarget[] {
  if (!translationService) return [];
  const options = RaceEditorOptionsHelper.getNavOptions(translationService);
  const targets: AssistantUiTarget[] = [
    createToolbarEditUiTarget(translationService),
    ...options.map((opt) => ({
      id: opt.id,
      sectionId: opt.sectionId,
      label: opt.label,
      path: OPTION_ID_TO_FIELD[opt.id],
      keywords:
        [opt.hint, opt.keywords].filter(Boolean).join(", ") || undefined,
    })),
  ];
  const tabs = RaceEditorUiHelper.getRaceTabs(translationService);
  for (const tab of tabs) {
    targets.push({
      id: tab.id,
      sectionId: tab.id,
      label: tab.label,
    });
  }
  return targets;
}

/** The Practice Format card and its settings. */
const PRACTICE_CARD_TARGET = /^practice-(format|keep|session|change)/;

export function resolveRaceHelpSteps(
  host: any,
  targetIds: string[],
  msg?: AssistantMessage,
): GuideStep[] {
  if (!targetIds || targetIds.length === 0) return [];
  const t: TranslationService | undefined = host?.translationService;
  // The Practice Format card is only there with Practice on (#471): show that switch first.
  const practice = !!host?.editingRace?.practice;
  const normalized = targetIds
    .map((id) => id.replace(/^#/, "").trim())
    .map((id) =>
      !practice && PRACTICE_CARD_TARGET.test(id) ? "practice-input" : id,
    )
    .filter((id, i, all) => all.indexOf(id) === i);
  const steps: GuideStep[] = [];
  const allHelpSteps: GuideStep[] = host?.getHelpSteps?.() || [];
  const helpStepById = new Map<string, GuideStep>();
  for (const step of allHelpSteps) {
    const sel = (step.selector || step.targetId || "").replace(/^#/, "").trim();
    if (sel && !helpStepById.has(sel)) {
      helpStepById.set(sel, step);
    }
  }

  if (t) {
    const options = RaceEditorOptionsHelper.getNavOptions(t);
    const byId = new Map(options.map((opt) => [opt.id, opt]));
    const tabById = new Map(
      RaceEditorUiHelper.getRaceTabs(t).map((tab) => [tab.id, tab]),
    );
    for (const id of normalized) {
      if (id === "edit-track-btn") {
        steps.push(createToolbarEditHelpStep(t, msg));
        continue;
      }
      const opt = byId.get(id);
      if (opt) {
        steps.push({
          targetId: opt.id,
          selector: `#${opt.id}`,
          title: opt.label,
          content: extractAssistantStepExcerpt(
            opt.hint ? `${opt.hint} — ${opt.label}` : opt.label,
            msg,
          ),
          position: "bottom",
          onEnter: () => {
            const sectionKey = RaceEditorUiHelper.sectionKeyOf(opt.sectionId);
            if (sectionKey && host.sectionsExpanded) {
              host.sectionsExpanded[sectionKey] = true;
              RaceEditorUiHelper.saveExpanderState(host.sectionsExpanded);
            }
            if (host.nav) {
              host.nav.activeSectionId = opt.sectionId;
              host.nav.activeOptionId = opt.id;
            }
            host.cdr?.detectChanges?.();
          },
        });
        continue;
      }
      const fallbackStep = helpStepById.get(id);
      const tab = tabById.get(id);
      if (fallbackStep) {
        steps.push({
          ...fallbackStep,
          content: extractAssistantStepExcerpt(fallbackStep.content || "", msg),
        });
      } else if (tab) {
        steps.push({
          targetId: tab.id,
          selector: `#${tab.id}`,
          title: tab.label,
          content: extractAssistantStepExcerpt(tab.label, msg),
          position: "bottom",
          onEnter: () => {
            const sectionKey = RaceEditorUiHelper.sectionKeyOf(tab.id);
            if (sectionKey && host.sectionsExpanded) {
              host.sectionsExpanded[sectionKey] = true;
              RaceEditorUiHelper.saveExpanderState(host.sectionsExpanded);
            }
            if (host.nav) {
              host.nav.activeSectionId = tab.id;
            }
            host.cdr?.detectChanges?.();
          },
        });
      }
    }
  }

  if (steps.length > 0) {
    return steps;
  }

  return allHelpSteps.filter((step) => {
    const sel = (step.selector || step.targetId || "").replace(/^#/, "");
    return Boolean(sel && normalized.includes(sel));
  });
}

function resolveUniqueDefaultRaceName(host: any): string {
  const translated = host.translationService?.translate?.(
    "RM_DEFAULT_RACE_NAME",
  );
  const defaultBaseName =
    translated && translated !== "RM_DEFAULT_RACE_NAME"
      ? translated
      : "New Race";
  const allRaces: any[] = host.allRaces || host.races || [];
  return RaceEditorPersistenceHelper.generateUniqueName(
    defaultBaseName,
    allRaces,
    false,
  );
}

function withUniqueRaceName(
  host: any,
  changes: ProposedChange[],
  createNew?: boolean,
): ProposedChange[] {
  const allRaces: any[] = host.allRaces || host.races || [];
  const competing = createNew
    ? allRaces
    : allRaces.filter((r) => r.entity_id !== host.editingRace?.entity_id);
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) =>
    RaceEditorPersistenceHelper.generateUniqueName(name, competing, false),
  );
}

export function buildRaceEditorContext(host: any): AssistantEditorContext {
  return {
    page: "race-editor",
    getEditorState: () => host.editingRace || null,
    allowedFields: RACE_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () => buildRaceUiTargets(host.translationService),
    resolveHelpSteps: (stepIds: string[], msg?: AssistantMessage) =>
      resolveRaceHelpSteps(host, stepIds, msg),
    filterProposedChanges: (
      changes: ProposedChange[],
      options?: { createNew?: boolean },
    ) => {
      const uniqueChanges = withUniqueRaceName(
        host,
        changes,
        options?.createNew,
      );
      if (options?.createNew) {
        const template =
          RaceEditorNormalizationHelper.createDefaultRaceTemplate(
            host.editingRace?.track?.entity_id || "",
            host.editingRace?.layout?.entity_id || "",
          );
        return DiffReviewController.filterEffectiveProposals(
          uniqueChanges,
          (path) => readNestedPath(template, path),
          RACE_DIFF_DESCRIPTORS,
        );
      }
      return host.editingRace
        ? DiffReviewController.filterEffectiveProposals(
            uniqueChanges,
            (path) => readNestedPath(host.editingRace, path),
            RACE_DIFF_DESCRIPTORS,
          )
        : uniqueChanges;
    },
    startReview: (
      changes: ProposedChange[],
      options?: { createNew?: boolean },
    ) => beginRaceDiffReview(host, changes, options),
  };
}

function restorePreCreateRaceSnapshot(host: any): void {
  const snap = host._preCreateRaceSnapshot;
  if (!snap) return;
  host.editingRace = snap.editingRace;
  host.originalRace = snap.originalRace;
  host.isEditMode = snap.isEditMode;
  host.defaultRaceName = snap.defaultRaceName;
  host.selectedRace = snap.selectedRace;
  host.selectedRaceId = snap.selectedRaceId;
  host.undoManager?.initialize?.(host.editingRace);
  delete host._preCreateRaceSnapshot;
}

export function beginRaceDiffReview(
  host: any,
  changes: ProposedChange[],
  options?: { createNew?: boolean },
): boolean {
  const controller: DiffReviewController = host.diffReview;
  if (!host.editingRace || !controller) return false;
  const resolvedChanges = withUniqueRaceName(host, changes, options?.createNew);
  if (options?.createNew && typeof host.createNewRace === "function") {
    host._preCreateRaceSnapshot = {
      editingRace: host.editingRace,
      originalRace: host.originalRace,
      isEditMode: host.isEditMode,
      defaultRaceName: host.defaultRaceName,
      selectedRace: host.selectedRace,
      selectedRaceId: host.selectedRaceId,
    };
    host.createNewRace();
    const uniqueDefaultName = resolveUniqueDefaultRaceName(host);
    const matchesExplicitDefault = resolvedChanges.some(
      (c) =>
        c.path === "name" &&
        typeof c.value === "string" &&
        c.value.trim().toLowerCase() === uniqueDefaultName.trim().toLowerCase(),
    );
    if (!matchesExplicitDefault && host.editingRace) {
      host.editingRace.name = uniqueDefaultName;
      host.defaultRaceName = uniqueDefaultName;
      host.undoManager?.initialize?.(host.editingRace);
    }
    host.selectedRace = host.editingRace;
    host.selectedRaceId = host.editingRace?.entity_id || "new";
  }
  const started = controller.beginReview(
    resolvedChanges,
    (path) => readNestedPath(host.editingRace, path),
    RACE_DIFF_DESCRIPTORS,
  );
  if (!started) {
    restorePreCreateRaceSnapshot(host);
    host.cdr?.detectChanges?.();
    return false;
  }
  if (host.sectionsExpanded) {
    host.sectionsExpanded.general = true;
    host.sectionsExpanded.heats = true;
    host.sectionsExpanded.start_method = true;
    host.sectionsExpanded.scoring = true;
    host.sectionsExpanded.groups = true;
    host.sectionsExpanded.fuel_analog = true;
    host.sectionsExpanded.fuel_digital = true;
    host.sectionsExpanded.crash_and_learn = true;
    host.sectionsExpanded.tech_flags = true;
  }
  host.cdr?.detectChanges?.();
  return true;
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
    const wasCreateNew = Boolean(host._preCreateRaceSnapshot);
    delete host._preCreateRaceSnapshot;
    if (
      !host.isEditMode &&
      (!host.selectedRace?.compatibility?.is_read_only ||
        host.editingRace?.entity_id === "new")
    ) {
      host.isEditMode = true;
    }
    for (const item of accepted) {
      writeNestedPath(host.editingRace, item.path, item.proposedValue);
    }
    if (
      (wasCreateNew || host.editingRace.entity_id === "new") &&
      !(host.editingRace.name || "").trim()
    ) {
      host.editingRace.name = resolveUniqueDefaultRaceName(host);
    }
    if (wasCreateNew && host.editingRace.name) {
      host.defaultRaceName = host.editingRace.name;
    }
    if (typeof host.captureState === "function") {
      host.captureState();
    }
  } else if (host._preCreateRaceSnapshot) {
    restorePreCreateRaceSnapshot(host);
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
  restorePreCreateRaceSnapshot(host);
  host.assistantService?.trackDiffReviewCompleted?.(
    "race-editor",
    "cancelled",
    totalCount,
    acceptedCount,
    rejectedCount,
  );
  host.cdr?.detectChanges?.();
}
