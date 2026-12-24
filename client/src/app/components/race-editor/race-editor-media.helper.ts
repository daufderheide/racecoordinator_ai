import {
  normalizeDriverAudioOverrides,
  resetTargetDriverAudioOverrides,
  setAllTargetDriverAudioOverridesToNone,
  updateTargetDriverAudioOverride,
} from "@app/components/shared/driver-audio-config/driver-audio-overrides.helper";
import { DataService } from "@app/data.service";
import { AudioConfig } from "@app/models/driver";
import {
  createDefaultRaceAudioSlots,
  createDefaultRaceSlots,
  findRaceMediaAsset,
  RACE_SLOT_KEYS,
  resolveRaceAudioConfig,
  resolveRaceMediaAssetUrl,
  resolveRaceSlotAssetId,
} from "@app/models/race-media";

export const RACE_PREVIEW_TTS_CONTEXT = {
  driver: { name: "Driver", nickname: "Driver" },
  lane: 1,
  lap: 1,
  lapTime: 3.45,
};

export interface RaceImageSlotDef {
  slot: string;
  labelKey: string;
  elementId: string;
  assetType?: "image" | "image_set";
}

export interface RaceAudioSlotDef {
  slot: string;
  labelKey: string;
  elementId: string;
  mode: "single" | "set";
}

export const RACE_FLAG_SLOT_DEFS: readonly RaceImageSlotDef[] = [
  {
    slot: RACE_SLOT_KEYS.FLAG_RACING,
    labelKey: "UE_LABEL_FLAG_RACING",
    elementId: "help-race-flag-racing",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_RACING_YELLOW,
    labelKey: "UE_LABEL_FLAG_RACING_YELLOW",
    elementId: "help-race-flag-racing-yellow",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_HEAT_PAUSED,
    labelKey: "UE_LABEL_FLAG_HEAT_PAUSED",
    elementId: "help-race-flag-heat-paused",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_NOT_STARTED,
    labelKey: "UE_LABEL_FLAG_NOT_STARTED",
    elementId: "help-race-flag-not-started",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_STARTING,
    labelKey: "UE_LABEL_FLAG_STARTING",
    elementId: "help-race-flag-starting",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_RESTARTING,
    labelKey: "UE_LABEL_FLAG_RESTARTING",
    elementId: "help-race-flag-restarting",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_ONE_LAP_TO_GO,
    labelKey: "UE_LABEL_FLAG_ONE_LAP_TO_GO",
    elementId: "help-race-flag-one-lap-to-go",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_HEAT_FINISHING,
    labelKey: "UE_LABEL_FLAG_HEAT_FINISHING",
    elementId: "help-race-flag-heat-finishing",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_HEAT_OVER,
    labelKey: "UE_LABEL_FLAG_HEAT_OVER",
    elementId: "help-race-flag-heat-over",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_DRIVER_FINISHED,
    labelKey: "UE_LABEL_FLAG_DRIVER_FINISHED",
    elementId: "help-race-flag-driver-finished",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_RACE_OVER,
    labelKey: "UE_LABEL_FLAG_RACE_OVER",
    elementId: "help-race-flag-race-over",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_WARMUP,
    labelKey: "UE_LABEL_FLAG_WARMUP",
    elementId: "help-race-flag-warmup",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_PENALTY,
    labelKey: "UE_LABEL_FLAG_PENALTY",
    elementId: "help-race-flag-penalty",
  },
  {
    slot: RACE_SLOT_KEYS.FLAG_DISQUALIFIED,
    labelKey: "UE_LABEL_FLAG_DISQUALIFIED",
    elementId: "help-race-flag-disqualified",
  },
];

export const RACE_LAMP_SLOT_DEFS: readonly RaceImageSlotDef[] = [
  {
    slot: RACE_SLOT_KEYS.LAMP_RED_ON,
    labelKey: "UE_LABEL_LAMP_RED_ON",
    elementId: "help-race-lamp-red-on",
  },
  {
    slot: RACE_SLOT_KEYS.LAMP_RED_DIM,
    labelKey: "UE_LABEL_LAMP_RED_OFF",
    elementId: "help-race-lamp-red-dim",
  },
  {
    slot: RACE_SLOT_KEYS.LAMP_GREEN,
    labelKey: "UE_LABEL_LAMP_GREEN",
    elementId: "help-race-lamp-green",
  },
];

export const RACE_FUEL_GAUGE_SLOT_DEF: RaceImageSlotDef = {
  slot: RACE_SLOT_KEYS.FUEL_GAUGE,
  labelKey: "RD_COL_FUEL_GAUGE",
  elementId: "help-race-fuel-gauge",
  assetType: "image_set",
};

export const RACE_AUDIO_SLOT_DEFS: readonly RaceAudioSlotDef[] = [
  {
    slot: RACE_SLOT_KEYS.AUDIO_COUNTDOWN,
    labelKey: "UE_LABEL_COUNTDOWN_AUDIO",
    elementId: "help-race-audio-countdown",
    mode: "set",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT,
    labelKey: "UE_LABEL_SECONDS_LEFT_AUDIO",
    elementId: "help-race-audio-seconds-left",
    mode: "set",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
    labelKey: "UE_LABEL_SECONDS_LEFT_HALFWAY",
    elementId: "help-race-audio-halfway",
    mode: "single",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_LAPS_LEFT,
    labelKey: "UE_LABEL_LAPS_LEFT_AUDIO",
    elementId: "help-race-audio-laps-left",
    mode: "set",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_AUTO_START,
    labelKey: "UE_LABEL_AUTO_START_AUDIO",
    elementId: "help-race-audio-auto-start",
    mode: "set",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_AUTO_ADVANCE,
    labelKey: "UE_LABEL_AUTO_ADVANCE_AUDIO",
    elementId: "help-race-audio-auto-advance",
    mode: "set",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG,
    labelKey: "UE_LABEL_YELLOW_FLAG_AUDIO",
    elementId: "help-race-audio-yellowflag",
    mode: "single",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_HEAT_OVER,
    labelKey: "UE_LABEL_HEAT_OVER_AUDIO",
    elementId: "help-race-audio-heat-over",
    mode: "single",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_RACE_OVER,
    labelKey: "UE_LABEL_RACE_OVER_AUDIO",
    elementId: "help-race-audio-race-over",
    mode: "single",
  },
  {
    slot: RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME,
    labelKey: "UE_LABEL_MIN_LAP_TIME_AUDIO",
    elementId: "help-race-audio-min-lap-time",
    mode: "single",
  },
];

export function normalizeRaceSlots(
  rawSlots?: Record<string, string>,
): Record<string, string> {
  const slots: Record<string, string> = {
    ...createDefaultRaceSlots(),
    ...(rawSlots || {}),
  };
  return slots;
}

export function normalizeRaceAudioSlots(
  rawAudioSlots?: Record<string, AudioConfig>,
): Record<string, AudioConfig> {
  const defaults = createDefaultRaceAudioSlots();
  const result: Record<string, AudioConfig> = {};
  for (const key of Object.keys(defaults)) {
    const incoming = rawAudioSlots?.[key];
    result[key] =
      incoming && incoming.type ? { ...incoming } : { ...defaults[key] };
  }
  if (rawAudioSlots) {
    for (const [k, v] of Object.entries(rawAudioSlots)) {
      if (!result[k] && v && v.type) {
        result[k] = { ...v };
      }
    }
  }
  return result;
}

export function extractRaceAssetId(asset: any): string | null {
  if (typeof asset === "string") return asset;
  return (
    asset?.model?.entityId ||
    asset?.entity_id ||
    asset?.entityId ||
    asset?.id ||
    null
  );
}

export function getAssetForRaceSlot(
  race: any,
  slot: string,
  assets: any[],
): any | undefined {
  const assetId = resolveRaceSlotAssetId(race, slot);
  return findRaceMediaAsset(assets, assetId);
}

export function resolveRaceSlotUrl(
  race: any,
  slot: string,
  assets: any[],
  dataService: DataService,
): string | undefined {
  return resolveRaceMediaAssetUrl(slot, race, assets, dataService);
}

export function getAudioConfigForRaceSlot(
  race: any,
  slot: string,
): AudioConfig {
  return resolveRaceAudioConfig(race, slot);
}

export function resolveRaceAudioUrl(
  race: any,
  slot: string,
  assets: any[],
  dataService: DataService,
): string | undefined {
  const config = resolveRaceAudioConfig(race, slot);
  if ((config.type === "preset" || config.type === "audio_set") && config.url) {
    const asset = findRaceMediaAsset(assets, config.url);
    if (asset?.url) {
      return asset.url;
    }
    return dataService?.getAssetUrl
      ? dataService.getAssetUrl(config.url)
      : config.url;
  }
  return config.url;
}

export function applyRaceSlotUpdate(
  race: any,
  slot: string,
  asset: any,
  mediaAssets: any[],
): { mediaAssets: any[]; changed: boolean } {
  if (!race) return { mediaAssets, changed: false };
  const assetId = extractRaceAssetId(asset);
  if (!race.slots) race.slots = {};
  if (assetId === race.slots[slot]) {
    return { mediaAssets, changed: false };
  }
  let updatedAssets = mediaAssets;
  if (assetId) {
    race.slots[slot] = assetId;
    if (
      asset &&
      typeof asset === "object" &&
      !mediaAssets.find(
        (a) => (a.model?.entityId || a.entity_id || a.id) === assetId,
      )
    ) {
      updatedAssets = [...mediaAssets, asset];
    }
  } else {
    delete race.slots[slot];
  }
  return { mediaAssets: updatedAssets, changed: true };
}

export function applyRaceAudioUpdate(
  race: any,
  slot: string,
  field: "type" | "url" | "text",
  value: any,
): void {
  if (!race) return;
  if (!race.audio_slots) race.audio_slots = {};
  const current = resolveRaceAudioConfig(race, slot);
  race.audio_slots[slot] = { ...current, [field]: value };
}

export function canSetAllRaceAudioToNone(race: any): boolean {
  if (!race) return false;
  return RACE_AUDIO_SLOT_DEFS.some(
    ({ slot }) => resolveRaceAudioConfig(race, slot).type !== "none",
  );
}

export function setAllRaceAudioToNone(race: any): boolean {
  if (!canSetAllRaceAudioToNone(race)) return false;
  if (!race.audio_slots) race.audio_slots = {};
  let changed = false;
  for (const { slot } of RACE_AUDIO_SLOT_DEFS) {
    const current = resolveRaceAudioConfig(race, slot);
    if (current.type !== "none") {
      race.audio_slots[slot] = { ...current, type: "none" };
      changed = true;
    }
  }
  return changed;
}

/** Updates a race image/lamp/gauge slot on the editor host and captures undo state. */
export function handleRaceSlotChanged(
  host: any,
  slot: string,
  asset: any,
): void {
  const res = applyRaceSlotUpdate(
    host.editingRace,
    slot,
    asset,
    host.mediaAssets,
  );
  if (res.changed) {
    host.mediaAssets = res.mediaAssets;
    host.captureState();
  }
}

/** Updates a single race audio slot field on the editor host and captures undo state. */
export function handleRaceAudioChanged(
  host: any,
  slot: string,
  field: "type" | "url" | "text",
  value: any,
): void {
  applyRaceAudioUpdate(host.editingRace, slot, field, value);
  host.captureState();
}

/** Applies a chosen audio asset ID onto a race audio slot. */
export function handleAudioAssetSelected(
  host: any,
  slot: string,
  asset: any,
): void {
  const assetId = extractRaceAssetId(asset);
  if (assetId) {
    handleRaceAudioChanged(host, slot, "url", assetId);
  }
}

/** Sets every configured race audio slot to "none" when in edit mode. */
export function handleSetAllAudioToNone(host: any): void {
  if (!host.isEditMode) return;
  if (setAllRaceAudioToNone(host.editingRace)) {
    host.captureState();
  }
}

/** Applies or removes a race-level driver audio override and captures undo state. */
export function handleRaceDriverAudioOverrideChange(
  host: any,
  event: { key: string; config: AudioConfig | null },
): void {
  updateTargetDriverAudioOverride(host, host.editingRace, event);
}

/** Clears all race-level driver audio overrides and captures undo state. */
export function handleResetRaceDriverAudioOverrides(host: any): void {
  resetTargetDriverAudioOverrides(host, host.editingRace);
}

/** Sets all race-level driver audio overrides to "none" and captures undo state. */
export function handleSetAllRaceDriverAudioOverridesToNone(
  host: any,
  overrides: Record<string, AudioConfig>,
): void {
  setAllTargetDriverAudioOverridesToNone(host, host.editingRace, overrides);
}

/** Copies the active race's image, audio, and driver audio override slots to the media clipboard. */
export function handleCopyRaceMedia(host: any): void {
  if (!host.editingRace) return;
  host.mediaClipboard.copy({
    slots: host.editingRace.slots,
    audio_slots: host.editingRace.audio_slots,
    driver_audio_overrides: host.editingRace.driver_audio_overrides,
  });
  host.cdr.markForCheck();
}

/** Pastes copied image, audio, and driver audio override slots from the media clipboard onto the active race. */
export function handlePasteRaceMedia(host: any): void {
  if (!host.isEditMode || !host.editingRace) return;
  const copied = host.mediaClipboard.getCopied();
  if (!copied) return;
  host.editingRace.slots = normalizeRaceSlots(copied.slots);
  host.editingRace.audio_slots = normalizeRaceAudioSlots(copied.audio_slots);
  host.editingRace.driver_audio_overrides = normalizeDriverAudioOverrides(
    copied.driver_audio_overrides,
  );
  host.captureState();
  host.cdr.markForCheck();
}
