import { DRIVER_AUDIO_GROUPS } from "@app/components/shared/driver-audio-config/driver-audio-config.constants";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

const RACE_OPTION_DEFS: EditorOptionDef[] = [
  // General
  {
    id: "track-select",
    sectionId: "general-section",
    labelKey: "RM_LABEL_TRACK",
    hintKey: "RE_GRP_TRACK_LOOK",
  },
  {
    id: "layout-select",
    sectionId: "general-section",
    labelKey: "RM_LABEL_LAYOUT",
    hintKey: "RE_GRP_TRACK_LOOK",
  },
  {
    id: "min-lap-time-input",
    sectionId: "general-section",
    labelKey: "RE_MIN_LAP_TIME",
    hintKey: "RE_GRP_LAP_FILTERS",
  },
  {
    id: "drift-time-input",
    sectionId: "general-section",
    labelKey: "RE_DRIFT_TIME",
    hintKey: "RE_GRP_LAP_FILTERS",
  },
  {
    id: "auto-yellow-on-min-lap-time-input",
    sectionId: "general-section",
    labelKey: "RE_AUTO_YELLOW_ON_MIN_LAP_TIME",
    hintKey: "RE_GRP_LAP_FILTERS",
    keywordKeys: ["RE_HINT_AUTO_YELLOW_ON_MIN_LAP_TIME"],
  },
  {
    id: "practice-input",
    sectionId: "practice-format-section",
    labelKey: "RE_PRACTICE",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords:
      "unlimited practice, endless practice, never-ending, open practice, practice sessions, until I stop it",
  },
  {
    id: "use-for-rankings-input",
    sectionId: "general-section",
    labelKey: "RE_USE_FOR_RANKINGS",
    hintKey: "RE_GRP_OPTIONS",
    keywordKeys: ["RE_HINT_RANKINGS"],
  },
  {
    id: "adjust-drift-laps-input",
    sectionId: "general-section",
    labelKey: "RE_ADJUST_DRIFT_LAPS",
    hintKey: "RE_GRP_OPTIONS",
    keywordKeys: ["RE_HINT_DRIFT_LAPS"],
  },

  // Practice Format (only for a practice)
  {
    id: "practice-format-open",
    sectionId: "practice-format-section",
    labelKey: "RE_PF_OPEN",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords:
      "free practice, unlimited practice, endless practice, never-ending, until I stop it",
  },
  {
    id: "practice-format-turns",
    sectionId: "practice-format-section",
    labelKey: "RE_PF_TURNS",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords:
      "driver sessions, practice sessions, timed practice, everyone drives",
  },
  {
    id: "practice-heat-time",
    sectionId: "practice-format-section",
    labelKey: "RE_PF_HEAT_TIME",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords: "practice time, session time, session length",
  },
  {
    id: "practice-lanes",
    sectionId: "practice-format-section",
    labelKey: "RE_PF_LANES",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords:
      "rotating practice, rotate lanes, change lanes, stay on lane",
  },
  {
    id: "practice-times",
    sectionId: "practice-format-section",
    labelKey: "RE_PF_TIMES",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords:
      "repeat, rounds, number of sessions, unlimited, 0 times through",
  },
  {
    id: "practice-pause",
    sectionId: "practice-format-section",
    labelKey: "RE_PF_PAUSE",
    hintKey: "RE_PRACTICE_FORMAT_HEADER",
    extraKeywords: "break between sessions, auto start, auto advance",
  },

  // Heats
  {
    id: "heat-rotation-select",
    sectionId: "heats-section",
    labelKey: "RM_LABEL_HEAT_ROTATION",
    hintKey: "RE_GRP_ROTATION",
    keywordKeys: [
      "RE_ROTATION_ROUND_ROBIN",
      "RE_ROTATION_FRIENDLY_ROUND_ROBIN",
      "RE_ROTATION_EUROPEAN_ROUND_ROBIN",
      "RE_ROTATION_SINGLE_HEAT",
      "RE_ROTATION_SINGLE_HEAT_SOLO",
      "RE_ROTATION_CUSTOM_ROUND_ROBIN",
      "RE_ROTATION_CUSTOM",
    ],
  },
  {
    id: "custom-rotation-asset-select",
    sectionId: "heats-section",
    labelKey: "RE_CUSTOM_ROTATION_ASSET_LABEL",
    hintKey: "RE_GRP_ROTATION",
  },
  {
    id: "custom-sequence-input",
    sectionId: "heats-section",
    labelKey: "RE_CUSTOM_SEQUENCE_LABEL",
    hintKey: "RE_GRP_ROTATION",
  },
  {
    id: "heat-times-through-input",
    sectionId: "heats-section",
    labelKey: "RE_HEAT_TIMES_THROUGH",
    hintKey: "RE_GRP_ROTATION",
  },
  {
    id: "reverse-heats-input",
    sectionId: "heats-section",
    labelKey: "RE_REVERSE_HEATS",
    hintKey: "RE_GRP_ROTATION",
    keywordKeys: ["RE_HINT_REVERSE"],
  },
  {
    id: "auto-start-time-input",
    sectionId: "heats-section",
    labelKey: "RE_AUTO_START_TIME",
    hintKey: "RE_GRP_AUTO",
  },
  {
    id: "auto-start-warmup-time-input",
    sectionId: "heats-section",
    labelKey: "RE_AUTO_START_WARMUP_TIME",
    hintKey: "RE_GRP_AUTO",
  },
  {
    id: "auto-advance-time-input",
    sectionId: "heats-section",
    labelKey: "RE_AUTO_ADVANCE_TIME",
    hintKey: "RE_GRP_AUTO",
  },
  {
    id: "auto-advance-warmup-time-input",
    sectionId: "heats-section",
    labelKey: "RE_AUTO_ADVANCE_COOLDOWN_TIME",
    hintKey: "RE_GRP_AUTO",
  },
  {
    id: "allow-warmup-lap-counting-input",
    sectionId: "heats-section",
    labelKey: "RE_ALLOW_WARMUP_LAP_COUNTING",
    hintKey: "RE_GRP_AUTO",
    keywordKeys: ["RE_HINT_WARMUP_LAP_COUNTING"],
  },
  {
    id: "cars-stay-in-lanes-input",
    sectionId: "heats-section",
    labelKey: "RE_CARS_STAY_IN_LANES",
    hintKey: "RE_GRP_LANES",
    keywordKeys: ["RE_HINT_IROC"],
    extraKeywords: "IROC",
  },
  {
    id: "driver-lane-selection-input",
    sectionId: "heats-section",
    labelKey: "RE_DRIVER_LANE_SELECTION",
    hintKey: "RE_GRP_LANES",
    keywordKeys: ["RE_HINT_LANE_SELECTION"],
  },
  {
    id: "driver-count-section",
    sectionId: "heats-section",
    labelKey: "RE_LABEL_DRIVER_COUNT",
    hintKey: "RE_HEAT_PREVIEW",
    keywordKeys: ["RE_HEAT_PREVIEW"],
  },

  // Groups
  {
    id: "groups-enabled-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_ENABLED",
    hintKey: "RE_GROUPS_HEADER",
  },
  {
    id: "groups-max-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_MAX",
    hintKey: "RE_GRP_GROUP_SETUP",
  },
  {
    id: "groups-min-advancing-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_MIN_ADVANCING",
    hintKey: "RE_GRP_GROUP_SETUP",
  },
  {
    id: "groups-balance-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_BALANCE",
    hintKey: "RE_GRP_GROUP_SETUP",
    keywordKeys: ["RE_HINT_BALANCE_GROUPS"],
  },
  {
    id: "groups-allow-empty-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_ALLOW_EMPTY",
    hintKey: "RE_GRP_GROUP_HEATS",
    keywordKeys: ["RE_HINT_ALLOW_EMPTY"],
  },
  {
    id: "groups-force-multiple-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_FORCE_MULTIPLE",
    hintKey: "RE_GRP_GROUP_HEATS",
    keywordKeys: ["RE_HINT_FORCE_MULTIPLE"],
  },
  {
    id: "groups-rotate-heats-input",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_ROTATE_HEATS",
    hintKey: "RE_GRP_GROUP_HEATS",
    keywordKeys: ["RE_HINT_ROTATE_GROUPS"],
  },
  {
    id: "groups-names-section",
    sectionId: "group-section",
    labelKey: "RE_GROUPS_NAMES",
    hintKey: "RE_GROUPS_HEADER",
  },

  // Team Options
  {
    id: "team-heat-lap-limit-input",
    sectionId: "team-options-section",
    labelKey: "RE_TEAM_HEAT_LAP_LIMIT",
    hintKey: "RE_GRP_STINT_LIMITS",
  },
  {
    id: "team-heat-time-limit-input",
    sectionId: "team-options-section",
    labelKey: "RE_TEAM_HEAT_TIME_LIMIT",
    hintKey: "RE_GRP_STINT_LIMITS",
  },
  {
    id: "team-overall-lap-limit-input",
    sectionId: "team-options-section",
    labelKey: "RE_TEAM_OVERALL_LAP_LIMIT",
    hintKey: "RE_GRP_RACE_LIMITS",
  },
  {
    id: "team-overall-time-limit-input",
    sectionId: "team-options-section",
    labelKey: "RE_TEAM_OVERALL_TIME_LIMIT",
    hintKey: "RE_GRP_RACE_LIMITS",
  },
  {
    id: "team-pit-stop-change-driver-input",
    sectionId: "team-options-section",
    labelKey: "RE_TEAM_PIT_STOP_CHANGE_DRIVER",
    hintKey: "RE_GRP_DRIVER_SWAPS",
    keywordKeys: ["RE_HINT_PIT_SWAP"],
  },

  // Crash and Learn
  {
    id: "cnl-enabled-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_ENABLED",
    hintKey: "RE_CNL_HEADER",
  },
  {
    id: "cnl-auto-crash-time-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_AUTO_CRASH_TIME",
    hintKey: "RE_GRP_CRASHES",
  },
  {
    id: "cnl-max-crashes-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_MAX_CRASHES",
    hintKey: "RE_GRP_CRASHES",
  },
  {
    id: "cnl-pause-on-crash-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_PAUSE_ON_CRASH",
    hintKey: "RE_GRP_OPTIONS",
  },
  {
    id: "cnl-allow-multiple-crashes-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_ALLOW_MULTIPLE_CRASHES_PER_LAP",
    hintKey: "RE_GRP_OPTIONS",
  },
  {
    id: "cnl-reset-crashes-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_RESET_CRASHES_EACH_HEAT",
    hintKey: "RE_GRP_OPTIONS",
  },
  {
    id: "cnl-reset-dq-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_RESET_DQ_EACH_HEAT",
    hintKey: "RE_GRP_OPTIONS",
  },
  {
    id: "cnl-heat-crash-lap-penalty-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_HEAT_CRASH_LAP_PENALTY",
    hintKey: "RE_GRP_PENALTIES",
  },
  {
    id: "cnl-heat-time-penalty-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_HEAT_TIME_PENALTY",
    hintKey: "RE_GRP_PENALTIES",
  },
  {
    id: "cnl-dq-score-pct-input",
    sectionId: "crash-and-learn-section",
    labelKey: "RE_CNL_DQ_SCORE_PCT",
    hintKey: "RE_GRP_PENALTIES",
  },

  // Start Method
  {
    id: "start-time-input",
    sectionId: "start-method-section",
    labelKey: "RE_START_TIME",
    hintKey: "RE_GRP_COUNTDOWN",
  },
  {
    id: "restart-time-input",
    sectionId: "start-method-section",
    labelKey: "RE_RESTART_TIME",
    hintKey: "RE_GRP_COUNTDOWN",
  },
  {
    id: "start-randomizer-input",
    sectionId: "start-method-section",
    labelKey: "RE_START_RANDOMIZER",
    hintKey: "RE_GRP_COUNTDOWN",
  },
  {
    id: "restart-randomizer-input",
    sectionId: "start-method-section",
    labelKey: "RE_RESTART_RANDOMIZER",
    hintKey: "RE_GRP_COUNTDOWN",
  },
  {
    id: "restart-on-false-start-input",
    sectionId: "start-method-section",
    labelKey: "RE_RESTART_ON_FALSE_START",
    hintKey: "RE_GRP_RESTARTS",
    keywordKeys: ["RE_HINT_RESTART_FALSE"],
  },
  {
    id: "false-start-lap-penalty-input",
    sectionId: "start-method-section",
    labelKey: "RE_FALSE_START_LAP_PENALTY",
    hintKey: "RE_GRP_RESTARTS",
  },
  {
    id: "false-start-time-penalty-input",
    sectionId: "start-method-section",
    labelKey: "RE_FALSE_START_TIME_PENALTY",
    hintKey: "RE_GRP_RESTARTS",
  },
  {
    id: "racing-yellow-enabled",
    sectionId: "start-method-section",
    labelKey: "RE_RACING_YELLOW",
    hintKey: "RE_GRP_RESTARTS",
    keywordKeys: ["RE_HINT_RACING_YELLOW"],
  },
  {
    id: "racing-yellow-restart-time-input",
    sectionId: "start-method-section",
    labelKey: "RE_RACING_YELLOW_RESTART_TIME",
    hintKey: "RE_GRP_RESTARTS",
  },
  {
    id: "start-behind-sensor-input",
    sectionId: "start-method-section",
    labelKey: "RE_START_BEHIND_SENSOR",
    hintKey: "RE_GRP_START_POSITION",
    keywordKeys: ["RE_HINT_BEHIND_SENSOR"],
  },
  {
    id: "start-at-current-input",
    sectionId: "start-method-section",
    labelKey: "RE_START_AT_CURRENT",
    hintKey: "RE_GRP_START_POSITION",
    keywordKeys: ["RE_HINT_AT_CURRENT"],
  },
  {
    id: "hot-start-input",
    sectionId: "start-method-section",
    labelKey: "RE_HOT_START",
    hintKey: "RE_GRP_START_POSITION",
    keywordKeys: ["RE_HINT_HOT_START"],
  },

  // Scoring
  {
    id: "heat-ranking-select",
    sectionId: "scoring-section",
    labelKey: "RE_HEAT_RANKING",
    hintKey: "RE_HEAT_SCORING_HEADER",
  },
  {
    id: "heat-tiebreaker-select",
    sectionId: "scoring-section",
    labelKey: "RE_HEAT_TIEBREAKER",
    hintKey: "RE_HEAT_SCORING_HEADER",
  },
  {
    id: "finish-method-select",
    sectionId: "scoring-section",
    labelKey: "RE_FINISH_METHOD",
    hintKey: "RE_HEAT_SCORING_HEADER",
  },
  {
    id: "finish-value-input",
    sectionId: "scoring-section",
    labelKey: "RE_LAP_COUNT",
    altLabelKey: "RE_TIME_SECONDS",
    hintKey: "RE_HEAT_SCORING_HEADER",
    keywordKeys: ["RE_FINISH_METHOD"],
  },
  {
    id: "allow-finish-select",
    sectionId: "scoring-section",
    labelKey: "RE_ALLOW_FINISH",
    hintKey: "RE_HEAT_SCORING_HEADER",
  },
  {
    id: "overall-ranking-select",
    sectionId: "scoring-section",
    labelKey: "RE_OVERALL_RANKING",
    hintKey: "RE_OVERALL_SCORING_HEADER",
  },
  {
    id: "overall-tiebreaker-select",
    sectionId: "scoring-section",
    labelKey: "RE_OVERALL_TIEBREAKER",
    hintKey: "RE_OVERALL_SCORING_HEADER",
  },
  {
    id: "dropped-heats-input",
    sectionId: "scoring-section",
    labelKey: "RE_DROPPED_HEATS",
    hintKey: "RE_OVERALL_SCORING_HEADER",
  },
  {
    id: "step-up-input",
    sectionId: "scoring-section",
    labelKey: "RE_STEP_UP",
    hintKey: "RE_OVERALL_SCORING_HEADER",
  },

  // Points Scoring
  {
    id: "points-heat-position-points-section",
    sectionId: "points-scoring-section",
    labelKey: "RE_POINTS_HEAT_POSITION_POINTS",
    hintKey: "RE_POINTS_SCORING_HEADER",
  },
  {
    id: "points-overall-fastest-lap-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_FASTEST_LAP",
    hintKey: "RE_POINTS_OVERALL_BONUSES",
  },
  {
    id: "points-overall-fastest-lap-lane-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_FASTEST_LAP_LANE",
    hintKey: "RE_POINTS_OVERALL_BONUSES",
  },
  {
    id: "points-overall-most-laps-led-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_MOST_LAPS_LED",
    hintKey: "RE_POINTS_OVERALL_BONUSES",
  },
  {
    id: "points-overall-led-lap-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_LED_LAP",
    hintKey: "RE_POINTS_OVERALL_BONUSES",
  },
  {
    id: "points-overall-one-bonus-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_ONE_BONUS_PER_DRIVER",
    hintKey: "RE_POINTS_OVERALL_BONUSES",
  },
  {
    id: "points-heat-carry-over-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_CARRY_OVER_PCT",
    hintKey: "RE_POINTS_HEAT_BONUSES",
  },
  {
    id: "points-heat-fastest-lap-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_FASTEST_LAP",
    hintKey: "RE_POINTS_HEAT_BONUSES",
  },
  {
    id: "points-heat-most-laps-led-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_MOST_LAPS_LED",
    hintKey: "RE_POINTS_HEAT_BONUSES",
  },
  {
    id: "points-heat-led-lap-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_BONUS_LED_LAP",
    hintKey: "RE_POINTS_HEAT_BONUSES",
  },
  {
    id: "points-heat-one-bonus-input",
    sectionId: "points-scoring-section",
    labelKey: "SS_ONE_BONUS_PER_DRIVER",
    hintKey: "RE_POINTS_HEAT_BONUSES",
  },

  // Season Points
  {
    id: "season-position-points-section",
    sectionId: "season-points-section",
    labelKey: "SS_POSITION_POINTS",
    hintKey: "SS_TITLE",
  },
  {
    id: "season-heat-position-points-section",
    sectionId: "season-points-section",
    labelKey: "SS_HEAT_POSITION_POINTS",
    hintKey: "SS_TITLE",
  },
  {
    id: "season-overall-carry-over-input",
    sectionId: "season-points-section",
    labelKey: "SS_CARRY_OVER_PCT",
    hintKey: "SS_OVERALL_BONUSES",
  },
  {
    id: "season-overall-fastest-lap-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_FASTEST_LAP",
    hintKey: "SS_OVERALL_BONUSES",
  },
  {
    id: "season-overall-fastest-lap-lane-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_FASTEST_LAP_LANE",
    hintKey: "SS_OVERALL_BONUSES",
  },
  {
    id: "season-overall-most-laps-led-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_MOST_LAPS_LED",
    hintKey: "SS_OVERALL_BONUSES",
  },
  {
    id: "season-overall-led-lap-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_LED_LAP",
    hintKey: "SS_OVERALL_BONUSES",
  },
  {
    id: "season-overall-one-bonus-input",
    sectionId: "season-points-section",
    labelKey: "SS_ONE_BONUS_PER_DRIVER",
    hintKey: "SS_OVERALL_BONUSES",
  },
  {
    id: "season-heat-carry-over-input",
    sectionId: "season-points-section",
    labelKey: "SS_CARRY_OVER_PCT",
    hintKey: "SS_HEAT_BONUSES",
  },
  {
    id: "season-heat-fastest-lap-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_FASTEST_LAP",
    hintKey: "SS_HEAT_BONUSES",
  },
  {
    id: "season-heat-most-laps-led-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_MOST_LAPS_LED",
    hintKey: "SS_HEAT_BONUSES",
  },
  {
    id: "season-heat-led-lap-input",
    sectionId: "season-points-section",
    labelKey: "SS_BONUS_LED_LAP",
    hintKey: "SS_HEAT_BONUSES",
  },
  {
    id: "season-heat-one-bonus-input",
    sectionId: "season-points-section",
    labelKey: "SS_ONE_BONUS_PER_DRIVER",
    hintKey: "SS_HEAT_BONUSES",
  },

  // Analog Fuel
  {
    id: "fuel-enabled-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_ENABLED",
    hintKey: "RE_ANALOG_FUEL_HEADER",
  },
  {
    id: "fuel-usage-type-select",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_USAGE_TYPE",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "fuel-fastest-time-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_FASTEST_TIME",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "fuel-slowest-time-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_SLOWEST_TIME",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "fuel-max-usage-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_MAX_USAGE",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "fuel-min-usage-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_MIN_USAGE",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "fuel-capacity-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_CAPACITY",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-start-level-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_START_LEVEL",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-refuel-rate-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_REFUEL_RATE",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-pit-delay-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_FUEL_PIT_DELAY",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-reset-at-start-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_RESET_FUEL_AT_START",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-out-of-fuel-action-select",
    sectionId: "analog-fuel-section",
    labelKey: "RE_OUT_OF_FUEL_ACTION",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-power-stutter-on-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_POWER_STUTTER_ON_TIME",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "fuel-power-stutter-off-input",
    sectionId: "analog-fuel-section",
    labelKey: "RE_POWER_STUTTER_OFF_TIME",
    hintKey: "RE_GRP_TANK_PITS",
  },

  // Digital Fuel
  {
    id: "digital-fuel-enabled-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_DIGITAL_FUEL_ENABLED",
    hintKey: "RE_DIGITAL_FUEL_HEADER",
  },
  {
    id: "digital-fuel-usage-type-select",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_FUEL_USAGE_TYPE",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "digital-fuel-usage-rate-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_FUEL_USAGE_RATE",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "digital-fuel-capacity-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_FUEL_CAPACITY",
    hintKey: "RE_GRP_USAGE",
  },
  {
    id: "digital-fuel-start-level-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_FUEL_START_LEVEL",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "digital-fuel-refuel-rate-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_FUEL_REFUEL_RATE",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "digital-fuel-pit-delay-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_FUEL_PIT_DELAY",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "digital-fuel-reset-at-start-input",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_RESET_FUEL_AT_START",
    hintKey: "RE_GRP_TANK_PITS",
  },
  {
    id: "digital-fuel-out-of-fuel-action-select",
    sectionId: "digital-fuel-outer-section",
    labelKey: "RE_OUT_OF_FUEL_ACTION",
    hintKey: "RE_GRP_TANK_PITS",
  },

  // Tech Inspection Flags
  {
    id: "tech-flags-enabled-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_ENABLED",
    hintKey: "RE_TECH_FLAGS_HEADER",
  },
  {
    id: "tech-flags-after-each-heat-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_AFTER_EACH_HEAT",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_AFTER_EACH_HEAT_HINT"],
  },
  {
    id: "tech-flags-lap-ahead-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_LAP_AHEAD",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_LAP_AHEAD_HINT"],
  },
  {
    id: "tech-flags-lap-ahead-laps-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_LAP_AHEAD_VALUE",
    hintKey: "RE_TECH_FLAGS_LAP_AHEAD",
  },
  {
    id: "tech-flags-best-lap-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_BEST_LAP",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_BEST_LAP_HINT"],
  },
  {
    id: "tech-flags-best-lap-level-select",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_BEST_LAP_LEVEL",
    hintKey: "RE_TECH_FLAGS_BEST_LAP",
  },
  {
    id: "tech-flags-best-lap-margin-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_BEST_LAP_VALUE",
    hintKey: "RE_TECH_FLAGS_BEST_LAP",
  },
  {
    id: "tech-flags-top-group-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_TOP_GROUP",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_TOP_GROUP_HINT"],
  },
  {
    id: "tech-flags-top-group-laps-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_TOP_GROUP_VALUE",
    hintKey: "RE_TECH_FLAGS_TOP_GROUP",
  },
  {
    id: "tech-flags-top-group-size-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_TOP_GROUP_SIZE",
    hintKey: "RE_TECH_FLAGS_TOP_GROUP",
  },
  {
    id: "tech-flags-big-gap-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_BIG_GAP",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_BIG_GAP_HINT"],
  },
  {
    id: "tech-flags-big-gap-laps-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_BIG_GAP_VALUE",
    hintKey: "RE_TECH_FLAGS_BIG_GAP",
  },
  {
    id: "tech-flags-min-field-size-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_MIN_FIELD_SIZE",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_MIN_FIELD_SIZE_HINT"],
  },
  {
    id: "tech-flags-pace-history-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_PACE_HISTORY",
    hintKey: "RE_TECH_FLAGS_HEADER",
    keywordKeys: ["RE_TECH_FLAGS_PACE_HISTORY_HINT"],
  },
  {
    id: "tech-flags-pace-history-percent-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_PACE_HISTORY_VALUE",
    hintKey: "RE_TECH_FLAGS_PACE_HISTORY",
  },
  {
    id: "tech-flags-pace-history-races-input",
    sectionId: "tech-flags-section",
    labelKey: "RE_TECH_FLAGS_PACE_HISTORY_MIN_RACES",
    hintKey: "RE_TECH_FLAGS_PACE_HISTORY",
  },

  // Media: Images
  {
    id: "help-race-flag-racing",
    sectionId: "media-images-section",
    labelKey: "UE_LABEL_FLAG_RACING",
    hintKey: "RE_IMAGES_HEADER",
  },
  {
    id: "help-race-flag-not-started",
    sectionId: "media-images-section",
    labelKey: "UE_LABEL_FLAG_NOT_STARTED",
    hintKey: "RE_IMAGES_HEADER",
  },
  {
    id: "help-race-lamp-red-on",
    sectionId: "media-images-section",
    labelKey: "UE_LABEL_LAMP_RED_ON",
    hintKey: "RE_IMAGES_HEADER",
  },
  {
    id: "help-race-lamp-green",
    sectionId: "media-images-section",
    labelKey: "UE_LABEL_LAMP_GREEN",
    hintKey: "RE_IMAGES_HEADER",
  },
  {
    id: "help-race-fuel-gauge",
    sectionId: "media-images-section",
    labelKey: "RD_COL_FUEL_GAUGE",
    hintKey: "RE_IMAGES_HEADER",
  },

  // Media: Audio
  {
    id: "help-race-audio-countdown",
    sectionId: "media-audio-section",
    labelKey: "UE_LABEL_COUNTDOWN_AUDIO",
    hintKey: "RE_AUDIO_HEADER",
  },
  {
    id: "help-race-audio-seconds-left",
    sectionId: "media-audio-section",
    labelKey: "UE_LABEL_SECONDS_LEFT_AUDIO",
    hintKey: "RE_AUDIO_HEADER",
  },
  {
    id: "help-race-audio-yellowflag",
    sectionId: "media-audio-section",
    labelKey: "UE_LABEL_YELLOW_FLAG_AUDIO",
    hintKey: "RE_AUDIO_HEADER",
  },
  {
    id: "help-race-audio-heat-over",
    sectionId: "media-audio-section",
    labelKey: "UE_LABEL_HEAT_OVER_AUDIO",
    hintKey: "RE_AUDIO_HEADER",
  },
  {
    id: "help-race-audio-race-over",
    sectionId: "media-audio-section",
    labelKey: "UE_LABEL_RACE_OVER_AUDIO",
    hintKey: "RE_AUDIO_HEADER",
  },
  // Media: Driver Audio Overrides
  ...DRIVER_AUDIO_GROUPS.flatMap((group) =>
    group.items.map((item) => ({
      id: `race-driver-audio-${item.elementId}`,
      sectionId: "media-driver-audio-section",
      labelKey: item.labelKey,
      hintKey: "RE_DRIVER_AUDIO_OVERRIDES_HEADER",
    })),
  ),
];

/** Builds the localized catalog of Race Editor config options for search. */
export class RaceEditorOptionsHelper {
  static getNavOptions(
    translationService: TranslationService,
  ): EditorNavOption[] {
    return buildEditorNavOptions(RACE_OPTION_DEFS, translationService);
  }
}
