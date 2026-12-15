import { AudioConfig } from "./driver";

export const DEFAULT_CUSTOM_UI_ID = "default_ui_layout_rc_ai";
export const PRACTICE_CUSTOM_UI_ID = "practice_ui_layout_rc_ai";
export const FUEL_CUSTOM_UI_ID = "default_fuel_ui_layout_rc_ai";
export const DRIVER_STATION_CUSTOM_UI_ID = "driver_station_ui_layout_rc_ai";

/**
 * Standard slot keys used for race-level images (flags, start lamps, fuel gauge)
 * and race-level system audio.
 */
export const RACE_SLOT_KEYS = {
  // Flags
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

  // Start Lamps
  LAMP_RED_ON: "lamp.red.on",
  LAMP_RED_DIM: "lamp.red.dim",
  LAMP_GREEN: "lamp.green",

  // Fuel Gauge
  FUEL_GAUGE: "gauge.fuel",

  // Audio Sets
  AUDIO_COUNTDOWN: "audio.countdown",
  AUDIO_SECONDS_LEFT: "audio.seconds_left",
  AUDIO_LAPS_LEFT: "audio.laps_left",
  AUDIO_AUTO_START: "audio.auto_start",
  AUDIO_AUTO_ADVANCE: "audio.auto_advance",

  // System Sounds
  AUDIO_YELLOW_FLAG: "audio.yellowflag",
  AUDIO_SECONDS_LEFT_HALFWAY: "audio.seconds_left.halfway",
  AUDIO_HEAT_OVER: "audio.heat_over",
  AUDIO_RACE_OVER: "audio.race_over",
  AUDIO_MIN_LAP_TIME: "audio.min_lap_time",
} as const;

export const DEFAULT_RACE_SLOTS: Readonly<Record<string, string>> = {
  [RACE_SLOT_KEYS.FLAG_RACING]: "default_flag_green",
  [RACE_SLOT_KEYS.FLAG_HEAT_PAUSED]: "default_flag_yellow",
  [RACE_SLOT_KEYS.FLAG_HEAT_OVER]: "default_flag_red",
  [RACE_SLOT_KEYS.FLAG_RACE_OVER]: "default_flag_checkered",
  [RACE_SLOT_KEYS.FLAG_NOT_STARTED]: "default_flag_red",
  [RACE_SLOT_KEYS.FLAG_STARTING]: "default_flag_red",
  [RACE_SLOT_KEYS.FLAG_RESTARTING]: "default_flag_yellow",
  [RACE_SLOT_KEYS.FLAG_ONE_LAP_TO_GO]: "default_flag_white",
  [RACE_SLOT_KEYS.FLAG_HEAT_FINISHING]: "default_flag_checkered",
  [RACE_SLOT_KEYS.FLAG_WARMUP]: "default_flag_green_yellow",
  [RACE_SLOT_KEYS.FLAG_RACING_YELLOW]: "default_flag_green_yellow",
  [RACE_SLOT_KEYS.FLAG_DRIVER_FINISHED]: "default_flag_red",
  [RACE_SLOT_KEYS.FLAG_PENALTY]: "default_flag_black",
  [RACE_SLOT_KEYS.FLAG_DISQUALIFIED]: "default_flag_black",
  [RACE_SLOT_KEYS.LAMP_RED_ON]: "default_start_red_on",
  [RACE_SLOT_KEYS.LAMP_RED_DIM]: "default_start_red_dim",
  [RACE_SLOT_KEYS.LAMP_GREEN]: "default_start_green",
  [RACE_SLOT_KEYS.FUEL_GAUGE]: "default_fuel_gauge",
};

export const DEFAULT_RACE_AUDIO_SLOTS: Readonly<Record<string, AudioConfig>> = {
  [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
    type: "audio_set",
    url: "default_countdown",
  },
  [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
    type: "audio_set",
    url: "default_seconds_left",
  },
  [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
    type: "audio_set",
    url: "default_laps_left",
  },
  [RACE_SLOT_KEYS.AUDIO_AUTO_START]: {
    type: "audio_set",
    url: "default_auto_start",
  },
  [RACE_SLOT_KEYS.AUDIO_AUTO_ADVANCE]: {
    type: "audio_set",
    url: "default_auto_advance",
  },
  [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
    type: "preset",
    url: "default_yellow_flag",
  },
  [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
    type: "preset",
    url: "default_heat_half",
  },
  [RACE_SLOT_KEYS.AUDIO_HEAT_OVER]: {
    type: "preset",
    url: "default_heat_over",
  },
  [RACE_SLOT_KEYS.AUDIO_RACE_OVER]: {
    type: "preset",
    url: "default_race_over",
  },
  [RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME]: {
    type: "tts",
    text: "Min lap time for {driver.nickname}",
  },
};

export function createDefaultRaceSlots(): Record<string, string> {
  return { ...DEFAULT_RACE_SLOTS };
}

export function createDefaultRaceAudioSlots(): Record<string, AudioConfig> {
  const result: Record<string, AudioConfig> = {};
  for (const [key, cfg] of Object.entries(DEFAULT_RACE_AUDIO_SLOTS)) {
    result[key] = { ...cfg };
  }
  return result;
}

export function resolveRaceSlotAssetId(
  race: { slots?: Record<string, string> } | undefined | null,
  slot: string,
): string | undefined {
  const direct = race?.slots?.[slot];
  if (direct) return direct;
  if (slot === RACE_SLOT_KEYS.FLAG_RACING_YELLOW) {
    const warmup = race?.slots?.[RACE_SLOT_KEYS.FLAG_WARMUP];
    if (warmup) return warmup;
  }
  return DEFAULT_RACE_SLOTS[slot];
}

export function resolveRaceAudioConfig(
  race:
    | {
        audio_slots?: Record<string, AudioConfig>;
        slots?: Record<string, string>;
      }
    | undefined
    | null,
  slot: string,
): AudioConfig {
  const configured =
    race?.audio_slots?.[slot] ?? (race as any)?.audioSlots?.[slot];
  if (configured && configured.type) {
    return configured;
  }
  const legacyAssetId = race?.slots?.[slot];
  const def = DEFAULT_RACE_AUDIO_SLOTS[slot];
  if (def) {
    if (legacyAssetId && def.type !== "tts") {
      return { type: def.type, url: legacyAssetId };
    }
    return { ...def };
  }
  return { type: "none" };
}

export function findRaceMediaAsset(
  assets: any[] | undefined,
  assetId: string | undefined | null,
): any | undefined {
  if (!assetId || !assets || assets.length === 0) {
    return undefined;
  }
  return assets.find(
    (a) =>
      a &&
      (a.model?.entityId === assetId ||
        a.entity_id === assetId ||
        a.entityId === assetId ||
        a._id === assetId ||
        a.id === assetId),
  );
}

export function resolveRaceMediaAssetUrl(
  slot: string,
  race: { slots?: Record<string, string> } | undefined | null,
  assets: any[] | undefined,
  dataService: { getAssetUrl?: (id: string) => string } | undefined | null,
  fallbackAssetId?: string,
): string | undefined {
  const assetId =
    race?.slots?.[slot] ||
    (slot === RACE_SLOT_KEYS.FUEL_GAUGE ? fallbackAssetId : undefined) ||
    DEFAULT_RACE_SLOTS[slot];
  if (!assetId) {
    return undefined;
  }
  const asset = findRaceMediaAsset(assets, assetId);
  if (asset?.url) {
    return asset.url;
  }
  return dataService?.getAssetUrl
    ? dataService.getAssetUrl(assetId)
    : undefined;
}
