import { AudioConfig } from "@app/models/driver";
import { deepCopy } from "@app/utils/clone.utils";

/** Returns a sanitized copy of a driver audio override map. */
export function normalizeDriverAudioOverrides(
  overrides?: Record<string, AudioConfig> | null,
): Record<string, AudioConfig> {
  if (!overrides || typeof overrides !== "object") {
    return {};
  }
  const normalized: Record<string, AudioConfig> = {};
  for (const [key, config] of Object.entries(overrides)) {
    if (key && config && typeof config === "object") {
      normalized[key] = deepCopy(config);
    }
  }
  return normalized;
}

/** Counts the number of active driver audio overrides. */
export function countDriverAudioOverrides(
  overrides?: Record<string, AudioConfig> | null,
): number {
  return overrides ? Object.keys(overrides).length : 0;
}

/** Applies or clears a single driver audio override key immutably. */
export function applyDriverAudioOverrideChange(
  currentOverrides: Record<string, AudioConfig> | undefined | null,
  event: { key: string; config: AudioConfig | null },
): Record<string, AudioConfig> {
  const nextOverrides: Record<string, AudioConfig> = {
    ...(currentOverrides || {}),
  };
  if (event.config) {
    nextOverrides[event.key] = event.config;
  } else {
    delete nextOverrides[event.key];
  }
  return nextOverrides;
}

/** Merges race and layout overrides with layout entries taking precedence. */
export function mergeDriverAudioOverrides(
  raceOverrides?: Record<string, AudioConfig> | null,
  layoutOverrides?: Record<string, AudioConfig> | null,
): Record<string, AudioConfig> {
  const merged: Record<string, AudioConfig> = {};
  for (const source of [raceOverrides, layoutOverrides]) {
    if (!source || typeof source !== "object") {
      continue;
    }
    for (const [key, config] of Object.entries(source)) {
      if (config !== undefined && config !== null) {
        merged[key] = config;
      }
    }
  }
  return merged;
}

/** Mutates a target entity's driver_audio_overrides for one key and records undo. */
export function updateTargetDriverAudioOverride(
  host: { isEditMode?: boolean; captureState?: () => void; cdr?: any },
  target:
    | { driver_audio_overrides?: Record<string, AudioConfig> }
    | null
    | undefined,
  event: { key: string; config: AudioConfig | null },
): void {
  if (!host.isEditMode || !target) return;
  target.driver_audio_overrides = applyDriverAudioOverrideChange(
    target.driver_audio_overrides,
    event,
  );
  host.captureState?.();
  host.cdr?.markForCheck?.();
}

/** Clears all driver_audio_overrides on a target entity and records undo. */
export function resetTargetDriverAudioOverrides(
  host: { isEditMode?: boolean; captureState?: () => void; cdr?: any },
  target:
    | { driver_audio_overrides?: Record<string, AudioConfig> }
    | null
    | undefined,
): void {
  if (!host.isEditMode || !target) return;
  target.driver_audio_overrides = {};
  host.captureState?.();
  host.cdr?.markForCheck?.();
}

/** Replaces a target entity's driver_audio_overrides with "none" configs and records undo. */
export function setAllTargetDriverAudioOverridesToNone(
  host: { isEditMode?: boolean; captureState?: () => void; cdr?: any },
  target:
    | { driver_audio_overrides?: Record<string, AudioConfig> }
    | null
    | undefined,
  overrides: Record<string, AudioConfig>,
): void {
  if (!host.isEditMode || !target) return;
  target.driver_audio_overrides = { ...overrides };
  host.captureState?.();
  host.cdr?.markForCheck?.();
}
