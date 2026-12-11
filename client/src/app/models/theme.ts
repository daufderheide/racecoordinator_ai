import { AudioConfig } from "./driver";
import { Model } from "./model";

/**
 * A theme groups visual and audio asset assignments into logical "slots."
 * Each slot maps a purpose (e.g., "flag.racing", "lamp.red.on") to an asset entity ID.
 *
 * Themes are stored server-side (SQLite) and selected per-client via Settings.
 */
export interface Theme extends Model {
  entity_id: string;
  name: string;
  is_default: boolean;
  slots: { [key: string]: string }; // image slot key → asset entity ID
  audio_slots: { [key: string]: AudioConfig }; // audio slot key → AudioConfig
  driver_audio_overrides?: { [key: string]: AudioConfig }; // driver audio property key → AudioConfig override

  uiId?: string;
  driver_station_theme_id?: string;
  driver_view_theme_id?: string;
  heat_results_theme_id?: string;
  race_results_theme_id?: string;
  season_results_theme_id?: string;
  prediction_results_theme_id?: string;
  elo_rankings_theme_id?: string;
  driver_results_theme_id?: string;
  companion_theme_ids?: string[];
}

export type WindowThemeRoleField =
  | "heat_results_theme_id"
  | "race_results_theme_id"
  | "season_results_theme_id"
  | "prediction_results_theme_id"
  | "elo_rankings_theme_id"
  | "driver_results_theme_id";

export interface WindowThemeSlotDefinition {
  field: WindowThemeRoleField;
  labelKey: string;
  defaultThemeId: string;
}

export const WINDOW_THEME_SLOTS: readonly WindowThemeSlotDefinition[] = [
  {
    field: "heat_results_theme_id",
    labelKey: "THM_WINDOW_HEAT_RESULTS",
    defaultThemeId: "heat_results_theme_rc_ai",
  },
  {
    field: "race_results_theme_id",
    labelKey: "THM_WINDOW_RACE_RESULTS",
    defaultThemeId: "race_results_theme_rc_ai",
  },
  {
    field: "season_results_theme_id",
    labelKey: "THM_WINDOW_SEASON_RESULTS",
    defaultThemeId: "season_results_theme_rc_ai",
  },
  {
    field: "prediction_results_theme_id",
    labelKey: "THM_WINDOW_PREDICTION_RESULTS",
    defaultThemeId: "prediction_results_theme_rc_ai",
  },
  {
    field: "elo_rankings_theme_id",
    labelKey: "THM_WINDOW_ELO_RANKINGS",
    defaultThemeId: "elo_rankings_theme_rc_ai",
  },
  {
    field: "driver_results_theme_id",
    labelKey: "THM_WINDOW_DRIVER_RESULTS",
    defaultThemeId: "driver_results_theme_rc_ai",
  },
];

/** All known theme slot keys for Phase 1 (images). */
export const THEME_SLOT_KEYS = {
  // Flags (Behavioral)
  FLAG_RACING: "flag.racing",
  FLAG_HEAT_PAUSED: "flag.heat_paused",
  FLAG_HEAT_OVER: "flag.heat_over",
  FLAG_RACE_OVER: "flag.race_over",
  FLAG_NOT_STARTED: "flag.not_started",
  FLAG_STARTING: "flag.starting",
  FLAG_RESTARTING: "flag.restarting",
  FLAG_ONE_LAP_TO_GO: "flag.one_lap_to_go",
  FLAG_HEAT_FINISHING: "flag.heat_finishing",
  FLAG_WARMUP: "flag.warmup",
  FLAG_RACING_YELLOW: "flag.racing_yellow",
  FLAG_DRIVER_FINISHED: "flag.driver_finished",
  FLAG_PENALTY: "flag.penalty",
  FLAG_DISQUALIFIED: "flag.disqualified",

  // Start lamps
  LAMP_RED_ON: "lamp.red.on",
  LAMP_RED_DIM: "lamp.red.dim",
  LAMP_GREEN: "lamp.green",

  // Fuel gauge
  FUEL_GAUGE: "gauge.fuel",

  // Audio Sets
  AUDIO_COUNTDOWN: "audio.countdown",
  AUDIO_SECONDS_LEFT: "audio.seconds_left",
  AUDIO_LAPS_LEFT: "audio.laps_left",
  AUDIO_AUTO_START: "audio.auto_start",
  AUDIO_AUTO_ADVANCE: "audio.auto_advance",

  // Audio (these keys map to audio_slots)
  AUDIO_YELLOW_FLAG: "audio.yellowflag",
  AUDIO_SECONDS_LEFT_HALFWAY: "audio.seconds_left.halfway",
  AUDIO_HEAT_OVER: "audio.heat_over",
  AUDIO_RACE_OVER: "audio.race_over",
  AUDIO_MIN_LAP_TIME: "audio.min_lap_time",
} as const;

/** All driver audio slot keys that can be overridden by a theme. */
export const THEME_DRIVER_AUDIO_SLOTS = {
  LAP: "lapAudio",
  BEST_LAP: "bestLapAudio",
  PENALTY: "penaltyAudio",
  HEAT_BEST_LAP: "heatBestLapAudio",
  RACE_BEST_LAP: "raceBestLapAudio",
  RACE_LANE_BEST_LAP: "raceLaneBestLapAudio",
  NEW_HEAT_LEADER: "newHeatLeaderAudio",
  NEW_RACE_LEADER: "newRaceLeaderAudio",
  OVERALL_BEST_LAP: "overallBestLapAudio",
  OVERALL_LANE_BEST_LAP: "overallLaneBestLapAudio",
  PIT_IN: "pitInAudio",
  FUEL: "fuelAudio",
  DRIFT_LAP: "driftLapAudio",
} as const;
