export interface TTSDriverData {
  name: string;
  nickname: string;
}

import { mergeDriverAudioOverrides } from "@app/components/shared/driver-audio-config/driver-audio-overrides.helper";
import { CustomUI } from "@app/models/custom-ui";
import { AudioConfig } from "@app/models/driver";
import type { Race } from "@app/models/race";
import type {
  AudioAssociation,
  AudioPriority,
} from "@app/services/audio.service";
import { LoggerService } from "@app/services/logger.service";

export interface TTSLapData {
  lastLapTime?: number;
  bestLapTime?: number;
  averageLapTime?: number;
  medianLapTime?: number;
  lapCount?: number;
  totalLaps?: number;
  totalTime?: number;
  gapLeader?: number | string;
  gapPosition?: number | string;
  rank?: number;
  lane?: number;
}

export interface TTSRaceData {
  name?: string;
  trackName?: string;
  totalHeats?: number;
  getNumTrackSections?: number;
  getLaneCount?: number;
  laneCount?: number;
  track?: TTSTrackData;
}

export interface TTSTrackData {
  name?: string;
  getNumTrackSections?: number;
  getLaneCount?: number;
  laneCount?: number;
}

export interface TTSHeatData {
  heatNumber?: number;
  number?: number;
}

export interface TTSContext {
  driver: TTSDriverData &
    TTSLapData & { driver: { name: string; nickname: string } };
  race?: TTSRaceData;
  track?: TTSTrackData;
  heat?: TTSHeatData;
  [key: string]: any;
}

export interface LapAudioCalloutInfo {
  config: AudioConfig;
  isVoice: boolean;
  priority: AudioPriority;
}

/**
 * Checks whether an audio configuration is defined, not set to 'none',
 * and contains playable content (non-empty URL or non-empty TTS text).
 */
export function isAudioConfigured(
  config?: AudioConfig | null,
): config is AudioConfig {
  if (!config) return false;
  if (config.type === "none") return false;
  if (config.type === "tts") {
    return !!config.text && config.text.trim().length > 0;
  }
  return !!config.url && config.url.trim().length > 0;
}

function extractDriverAudioOverrides(
  overrideSource?: CustomUI | Race | Record<string, AudioConfig> | null,
): Record<string, AudioConfig> | undefined {
  if (!overrideSource || typeof overrideSource !== "object") {
    return undefined;
  }
  const direct =
    (overrideSource as CustomUI | Race).driver_audio_overrides ??
    (overrideSource as CustomUI | Race).driverAudioOverrides;
  if (direct && typeof direct === "object") {
    return direct;
  }
  if (
    !("entity_id" in (overrideSource as any)) &&
    !("name" in (overrideSource as any))
  ) {
    return overrideSource as Record<string, AudioConfig>;
  }
  return undefined;
}

/**
 * Returns an effective driver with race and layout driver audio overrides applied.
 * Precedence is driver defaults < race overrides < layout overrides per key.
 */
export function getEffectiveDriver(
  driver: any,
  overrideSource?: CustomUI | Record<string, AudioConfig> | null,
  raceOverrideSource?: Race | Record<string, AudioConfig> | null,
): any {
  if (!driver) return driver;
  const overrides = mergeDriverAudioOverrides(
    extractDriverAudioOverrides(raceOverrideSource),
    extractDriverAudioOverrides(overrideSource),
  );
  if (Object.keys(overrides).length === 0) {
    return driver;
  }
  const effective: any = { ...driver };
  for (const [key, config] of Object.entries(overrides)) {
    if (config !== undefined && config !== null) {
      effective[key] = config;
    }
  }
  return effective;
}

/**
 * Resolves which audio configuration, voice status, and priority should be played for a lap
 * based on record tiers, leader status, and personal best status.
 *
 * All candidate milestone events are evaluated in descending priority order:
 * 0. Drift Lap - urgent
 * 1. Overall Best (Tier 6) - high
 * 2. Overall Lane Best (Tier 5 or 6) - high
 * 3. New Race Leader - high
 * 4. New Heat Leader - normal
 * 5. Race Best (Tier 4 or 6) - high
 * 6. Race Lane Best (Tier 3, 4, 5, or 6) - normal
 * 7. Heat Best (Tier 2, 4, or 6) - normal
 * 8. Personal Best (Tier 1..6 or isBestLap) - normal/high (SFX if preset, Voice if TTS)
 *
 * If the highest priority sound is configured as 'none' (or unconfigured), the system
 * cascades to the next highest priority sound triggered by that lap, and so on.
 */
interface RecordTiers {
  isTier6: boolean;
  isTier5: boolean;
  isTier4: boolean;
  isTier3: boolean;
  isTier2: boolean;
  isTier1: boolean;
}

function parseRecordTiers(
  recordTier?: number | string | null,
  isBestLap?: boolean | null,
): RecordTiers {
  const tier =
    typeof recordTier === "string"
      ? parseInt(recordTier, 10)
      : (recordTier ?? 0);

  return {
    isTier6: tier === 6 || recordTier === "RECORD_TIER_OVERALL_BEST",
    isTier5: tier === 5 || recordTier === "RECORD_TIER_OVERALL_LANE_BEST",
    isTier4: tier === 4 || recordTier === "RECORD_TIER_RACE_BEST",
    isTier3: tier === 3 || recordTier === "RECORD_TIER_RACE_LANE_BEST",
    isTier2: tier === 2 || recordTier === "RECORD_TIER_HEAT_BEST",
    isTier1:
      tier === 1 || recordTier === "RECORD_TIER_PERSONAL_BEST" || !!isBestLap,
  };
}

function resolveOverallRecordAudio(
  driver: any,
  tiers: RecordTiers,
): LapAudioCalloutInfo | undefined {
  if (tiers.isTier6 && isAudioConfigured(driver.overallBestLapAudio)) {
    return {
      config: driver.overallBestLapAudio,
      isVoice: true,
      priority: "high",
    };
  }
  if (
    (tiers.isTier5 || tiers.isTier6) &&
    isAudioConfigured(driver.overallLaneBestLapAudio)
  ) {
    return {
      config: driver.overallLaneBestLapAudio,
      isVoice: true,
      priority: "high",
    };
  }
  return undefined;
}

function resolveLeaderAudio(
  driver: any,
  isNewRaceLeader?: boolean | null,
  isNewHeatLeader?: boolean | null,
): LapAudioCalloutInfo | undefined {
  if (isNewRaceLeader && isAudioConfigured(driver.newRaceLeaderAudio)) {
    return {
      config: driver.newRaceLeaderAudio,
      isVoice: true,
      priority: "high",
    };
  }
  if (isNewHeatLeader && isAudioConfigured(driver.newHeatLeaderAudio)) {
    return {
      config: driver.newHeatLeaderAudio,
      isVoice: true,
      priority: "normal",
    };
  }
  return undefined;
}

function resolveSubRecordAudio(
  driver: any,
  tiers: RecordTiers,
): LapAudioCalloutInfo | undefined {
  const { isTier6, isTier5, isTier4, isTier3, isTier2, isTier1 } = tiers;

  if ((isTier4 || isTier6) && isAudioConfigured(driver.raceBestLapAudio)) {
    return {
      config: driver.raceBestLapAudio,
      isVoice: true,
      priority: "high",
    };
  }
  if (
    (isTier3 || isTier4 || isTier5 || isTier6) &&
    isAudioConfigured(driver.raceLaneBestLapAudio)
  ) {
    return {
      config: driver.raceLaneBestLapAudio,
      isVoice: true,
      priority: "normal",
    };
  }
  if (
    (isTier2 || isTier4 || isTier6) &&
    isAudioConfigured(driver.heatBestLapAudio)
  ) {
    return {
      config: driver.heatBestLapAudio,
      isVoice: true,
      priority: "normal",
    };
  }
  if (
    (isTier1 || isTier2 || isTier3 || isTier4 || isTier5 || isTier6) &&
    isAudioConfigured(driver.bestLapAudio)
  ) {
    const config = driver.bestLapAudio;
    const isVoice = config.type === "tts";
    const priority = isTier6 || isTier5 || isTier4 ? "high" : "normal";
    return { config, isVoice, priority };
  }
  return undefined;
}

export function resolveLapAudio(
  driver: any,
  recordTier?: number | string | null,
  isBestLap?: boolean | null,
  isNewRaceLeader?: boolean | null,
  isNewHeatLeader?: boolean | null,
  isDrift?: boolean | null,
  overrideSource?: CustomUI | Record<string, AudioConfig> | null,
): LapAudioCalloutInfo | undefined {
  if (!driver) return undefined;
  const resolvedDriver = overrideSource
    ? getEffectiveDriver(driver, overrideSource)
    : driver;

  // 0. Drift Lap (urgent)
  if (isDrift && isAudioConfigured(resolvedDriver.driftLapAudio)) {
    return {
      config: resolvedDriver.driftLapAudio,
      isVoice: true,
      priority: "urgent",
    };
  }

  const tiers = parseRecordTiers(recordTier, isBestLap);

  // 1-2. Overall Record audio (Tier 6, 5)
  const overallAudio = resolveOverallRecordAudio(resolvedDriver, tiers);
  if (overallAudio) return overallAudio;

  // 3-4. Leader audio
  const leaderAudio = resolveLeaderAudio(
    resolvedDriver,
    isNewRaceLeader,
    isNewHeatLeader,
  );
  if (leaderAudio) return leaderAudio;

  // 5-8. Sub-record audio (Tier 4, 3, 2, 1)
  return resolveSubRecordAudio(resolvedDriver, tiers);
}

/**
 * Resolves which audio configuration should be played for a lap based on record tiers
 * and personal best status.
 */
export function getLapAudioConfig(
  driver: any,
  recordTier?: number | string | null,
  isBestLap?: boolean | null,
  isNewRaceLeader?: boolean | null,
  isNewHeatLeader?: boolean | null,
  isDrift?: boolean | null,
  overrideSource?: CustomUI | Record<string, AudioConfig> | null,
): AudioConfig | undefined {
  return resolveLapAudio(
    driver,
    recordTier,
    isBestLap,
    isNewRaceLeader,
    isNewHeatLeader,
    isDrift,
    overrideSource,
  )?.config;
}

export interface AudioPlayer {
  playCallout(
    config: AudioConfig | undefined,
    priority: AudioPriority,
    context?: any,
    resolvedUrl?: string,
    association?: AudioAssociation,
  ): boolean;
  queueCallout?(
    config: AudioConfig | undefined,
    priority: AudioPriority,
    context?: any,
    resolvedUrl?: string,
    association?: AudioAssociation,
  ): boolean;
  playSfx(
    url: string | undefined,
    association?: AudioAssociation,
  ): HTMLAudioElement | void;
}

/**
 * Dispatches audio for a lap event according to priority and fallback rules:
 * 1. Resolves candidate milestone audio (Overall Best, Lane Best, Leader, Race Best, Heat Best).
 * 2. If milestone audio is configured and not 'none', attempts to play it via playCallout().
 * 3. If milestone audio wasn't played (due to priority drop, cooldown, set to 'none', or missing),
 *    falls back to personal best lap sound (if isBestLap) or normal lap sound.
 * 4. If fallback sound is set to 'none' or missing, no sound plays.
 * 5. Otherwise, if fallback is a preset SFX, it plays polyphonically via playSfx();
 *    if configured as TTS, it attempts playCallout().
 */
export function dispatchLapAudio(
  audioPlayer: AudioPlayer,
  driver: any,
  recordTier?: number | string | null,
  isBestLap?: boolean | null,
  isNewRaceLeader?: boolean | null,
  isNewHeatLeader?: boolean | null,
  ttsContext?: any,
  association?: AudioAssociation,
  isDrift?: boolean | null,
  overrideSource?: CustomUI | Record<string, AudioConfig> | null,
): void {
  if (!driver) return;
  const resolvedDriver = overrideSource
    ? getEffectiveDriver(driver, overrideSource)
    : driver;

  let played = false;
  const specialAudio = resolveLapAudio(
    resolvedDriver,
    recordTier,
    isBestLap,
    isNewRaceLeader,
    isNewHeatLeader,
    isDrift,
  );

  if (specialAudio && isAudioConfigured(specialAudio.config)) {
    const config = specialAudio.config;
    const resolvedAssociation = isDrift
      ? { ...association, eventType: "drift_lap" }
      : association;
    if (specialAudio.isVoice) {
      const result = resolvedAssociation
        ? audioPlayer.playCallout(
            config,
            specialAudio.priority,
            ttsContext,
            undefined,
            resolvedAssociation,
          )
        : audioPlayer.playCallout(config, specialAudio.priority, ttsContext);
      played = result !== false;
    } else {
      if (resolvedAssociation) {
        audioPlayer.playSfx(config.url, resolvedAssociation);
      } else {
        audioPlayer.playSfx(config.url);
      }
      played = true;
    }
  }

  // Drift laps at heat end must not trigger normal or personal best lap sound fallbacks
  if (isDrift) {
    return;
  }

  // If the sound for that lap wasn't played (either because of priority, set to none, or missing),
  // fallback to personal best lap sound (if isBestLap and configured) or normal lap sound.
  let fallbackAudio: AudioConfig | undefined;
  if (
    isBestLap &&
    isAudioConfigured(resolvedDriver.bestLapAudio) &&
    (!specialAudio || specialAudio.config !== resolvedDriver.bestLapAudio)
  ) {
    fallbackAudio = resolvedDriver.bestLapAudio;
  } else {
    fallbackAudio = resolvedDriver.lapAudio;
  }

  // Make sure we don't try to fallback to the exact same audio that just got dropped
  if (!played && (!specialAudio || specialAudio.config !== fallbackAudio)) {
    if (isAudioConfigured(fallbackAudio)) {
      if (fallbackAudio.type === "tts") {
        const calloutFn = audioPlayer.queueCallout
          ? audioPlayer.queueCallout.bind(audioPlayer)
          : audioPlayer.playCallout.bind(audioPlayer);
        if (association) {
          calloutFn(
            fallbackAudio,
            isBestLap ? "normal" : "low",
            ttsContext,
            undefined,
            association,
          );
        } else {
          calloutFn(fallbackAudio, isBestLap ? "normal" : "low", ttsContext);
        }
      } else {
        if (association) {
          audioPlayer.playSfx(fallbackAudio.url, association);
        } else {
          audioPlayer.playSfx(fallbackAudio.url);
        }
      }
    }
  }
}

export const DEFAULT_AUDIO_URLS: Record<string, string> = {
  default_beep: "/assets/default_beep_Lap_Beep",
  default_chimes: "/assets/default_chimes_Lap_Chimes",
  default_driveby: "/assets/default_driveby_Lap_Driveby",
  default_penalty: "/assets/default_penalty_Penalty",
  default_false_start: "/assets/default_penalty_Penalty",
  default_yellow_flag: "/assets/default_yellow_flag_Yellow_Flag",
  default_record_lap: "/assets/default_record_lap_Overall_Record_Lap",
  default_record_lane_lap:
    "/assets/default_record_lane_lap_Overall_Lane_Record_Lap",
  default_best_race_lap: "/assets/default_best_race_lap_Race_Best_Lap",
  default_best_race_lane_lap:
    "/assets/default_best_race_lane_lap_Race_Lane_Best_Lap",
  default_best_heat_lap: "/assets/default_best_heat_lap_Heat_Best_Lap",
  default_new_race_leader: "/assets/default_new_race_leader_New_Race_Leader",
  default_new_heat_leader: "/assets/default_new_heat_leader_New_Heat_Leader",
  default_pit_in: "/assets/default_pit_in_Pit_In",
  default_fuel_empty: "/assets/default_fuel_empty_Fuel_Empty",
  default_fuel_low: "/assets/default_fuel_low_Fuel_Low",
  default_fuel_full: "/assets/default_fuel_full_Fuel_Full",
  default_fuel_level: "/assets/default_best_heat_lap_Heat_Best_Lap",
  default_countdown_go: "/assets/default_countdown_go_Countdown_Go",
  default_countdown_1: "/assets/default_countdown_1_Countdown_1",
  default_countdown_2: "/assets/default_countdown_2_Countdown_2",
  default_countdown_3: "/assets/default_countdown_3_Countdown_3",
  default_countdown_4: "/assets/default_countdown_4_Countdown_4",
  default_countdown_5: "/assets/default_countdown_5_Countdown_5",
  default_seconds_left_300:
    "/assets/default_seconds_left_300_Seconds_Left_--_5_Minutes",
  default_seconds_left_240:
    "/assets/default_seconds_left_240_Seconds_Left_--_4_Minutes",
  default_seconds_left_180:
    "/assets/default_seconds_left_180_Seconds_Left_--_3_Minutes",
  default_seconds_left_120:
    "/assets/default_seconds_left_120_Seconds_Left_--_2_Minutes",
  default_seconds_left_60:
    "/assets/default_seconds_left_60_Seconds_Left_--_1_Minute",
  default_seconds_left_30:
    "/assets/default_seconds_left_30_Seconds_Left_--_30_Seconds",
  default_seconds_left_25:
    "/assets/default_seconds_left_25_Seconds_Left_--_25_Seconds",
  default_seconds_left_20:
    "/assets/default_seconds_left_20_Seconds_Left_--_20_Seconds",
  default_seconds_left_15:
    "/assets/default_seconds_left_15_Seconds_Left_--_15_Seconds",
  default_seconds_left_10:
    "/assets/default_seconds_left_10_Seconds_Left_--_10_Seconds",
  default_seconds_left_5:
    "/assets/default_seconds_left_5_Seconds_Left_--_5_Seconds",
  default_heat_half: "/assets/default_heat_half_Seconds_Left_--_Halfway",
  default_heat_over: "/assets/default_heat_over_Heat_Over",
  default_race_over: "/assets/default_race_over_Race_Over",
};

export const DEFAULT_AUDIO_NAMES: Record<string, string> = {
  default_beep: "Lap Beep",
  default_chimes: "Lap Chimes",
  default_driveby: "Lap Driveby",
  default_penalty: "Penalty",
  default_false_start: "Penalty",
  default_yellow_flag: "Yellow Flag",
  default_record_lap: "Overall Record Lap",
  default_record_lane_lap: "Overall Lane Record Lap",
  default_best_race_lap: "Race Best Lap",
  default_best_race_lane_lap: "Race Lane Best Lap",
  default_best_heat_lap: "Heat Best Lap",
  default_new_race_leader: "New Race Leader",
  default_new_heat_leader: "New Heat Leader",
  default_pit_in: "Pit In",
  default_fuel_empty: "Fuel Empty",
  default_fuel_low: "Fuel Low",
  default_fuel_full: "Fuel Full",
  default_fuel_level: "Default Fuel Level",
  default_countdown: "Default Countdown",
  default_countdown_go: "Countdown Go",
  default_countdown_1: "Countdown 1",
  default_countdown_2: "Countdown 2",
  default_countdown_3: "Countdown 3",
  default_countdown_4: "Countdown 4",
  default_countdown_5: "Countdown 5",
  default_seconds_left: "Default Seconds Left",
  default_seconds_left_300: "Seconds Left -- 5 Minutes",
  default_seconds_left_240: "Seconds Left -- 4 Minutes",
  default_seconds_left_180: "Seconds Left -- 3 Minutes",
  default_seconds_left_120: "Seconds Left -- 2 Minutes",
  default_seconds_left_60: "Seconds Left -- 1 Minute",
  default_seconds_left_30: "Seconds Left -- 30 Seconds",
  default_seconds_left_25: "Seconds Left -- 25 Seconds",
  default_seconds_left_20: "Seconds Left -- 20 Seconds",
  default_seconds_left_15: "Seconds Left -- 15 Seconds",
  default_seconds_left_10: "Seconds Left -- 10 Seconds",
  default_seconds_left_5: "Seconds Left -- 5 Seconds",
  default_laps_left: "Default Laps Left",
  default_auto_start: "Default Auto Start",
  default_auto_advance: "Default Auto Advance",
  default_heat_half: "Seconds Left -- Halfway",
  default_heat_over: "Heat Over",
  default_race_over: "Race Over",
};

/** Resolves a human-readable display name for a default preset ID or asset path. */
export function getDefaultAudioName(
  idOrUrl: string | undefined,
): string | undefined {
  if (!idOrUrl) return undefined;

  const trimmed = idOrUrl.trim();
  if (DEFAULT_AUDIO_NAMES[trimmed]) {
    return DEFAULT_AUDIO_NAMES[trimmed];
  }

  // Check reverse lookup in DEFAULT_AUDIO_URLS
  for (const [key, url] of Object.entries(DEFAULT_AUDIO_URLS)) {
    if (url === trimmed || trimmed.endsWith(url)) {
      return DEFAULT_AUDIO_NAMES[key];
    }
  }

  // Handle legacy filenames like /assets/default_beep_beep.wav or /assets/default_beep_Lap_Beep
  if (trimmed.includes("default_beep")) return "Lap Beep";
  if (trimmed.includes("default_chimes")) return "Lap Chimes";
  if (trimmed.includes("default_driveby")) return "Lap Driveby";
  if (
    trimmed.includes("default_penalty") ||
    trimmed.includes("default_false_start")
  )
    return "Penalty";
  if (trimmed.includes("default_record_lane_lap"))
    return "Overall Lane Record Lap";
  if (trimmed.includes("default_record_lap")) return "Overall Record Lap";
  if (trimmed.includes("default_best_race_lane_lap"))
    return "Race Lane Best Lap";
  if (trimmed.includes("default_best_race_lap")) return "Race Best Lap";
  if (trimmed.includes("default_best_heat_lap")) return "Heat Best Lap";
  if (trimmed.includes("default_new_race_leader")) return "New Race Leader";
  if (trimmed.includes("default_new_heat_leader")) return "New Heat Leader";
  if (trimmed.includes("default_pit_in")) return "Pit In";
  if (trimmed.includes("default_fuel_level")) return "Default Fuel Level";
  if (trimmed.includes("default_auto_start")) return "Default Auto Start";
  if (trimmed.includes("default_auto_advance")) return "Default Auto Advance";
  if (trimmed.includes("default_laps_left")) return "Default Laps Left";
  if (trimmed.includes("default_countdown")) return "Default Countdown";
  if (trimmed.includes("default_seconds_left")) return "Default Seconds Left";
  if (trimmed.includes("default_yellow_flag")) return "Yellow Flag";

  return undefined;
}

const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Resolves an audio URL or asset ID to a fully qualified URL for playback. */
export function resolveAudioUrl(
  url: string | undefined,
  serverUrl: string,
): string {
  if (!url) return "";
  const base = serverUrl.endsWith("/") ? serverUrl.slice(0, -1) : serverUrl;

  if (url.startsWith("http://") || url.startsWith("https://")) {
    try {
      const urlObj = new URL(url);
      const path = urlObj.pathname.startsWith("/")
        ? urlObj.pathname.slice(1)
        : urlObj.pathname;
      if (UUID_REGEX.test(path)) {
        return `${urlObj.origin}/api/assets/download/${path}`;
      }
    } catch {
      // invalid URL, fall through
    }
    return url;
  }

  if (url.startsWith("/")) {
    if (UUID_REGEX.test(url.slice(1))) {
      return `${base}/api/assets/download/${url.slice(1)}`;
    }
    return `${base}${url}`;
  }

  if (url.startsWith("assets/") || url.startsWith("api/")) {
    return `${base}/${url}`;
  }

  if (DEFAULT_AUDIO_URLS[url]) {
    return `${base}${DEFAULT_AUDIO_URLS[url]}`;
  }
  for (const defaultUrl of Object.values(DEFAULT_AUDIO_URLS)) {
    if (
      defaultUrl === `/${url}` ||
      defaultUrl === url ||
      defaultUrl === `/assets/${url}` ||
      defaultUrl.endsWith(`/${url}`)
    ) {
      return `${base}${defaultUrl}`;
    }
  }

  return `${base}/api/assets/download/${url}`;
}

export interface PlaySoundOptions {
  masterVolume?: number;
  ttsVoice?: string;
  ttsRate?: number;
  ttsPitch?: number;
  ttsVolume?: number;
}

function getSavedAudioSettings(): PlaySoundOptions {
  try {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem("racecoordinator_settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          masterVolume: parsed.masterVolume,
          ttsVoice: parsed.ttsVoice,
          ttsRate: parsed.ttsRate,
          ttsPitch: parsed.ttsPitch,
          ttsVolume: parsed.ttsVolume,
        };
      }
    }
  } catch {
    // LocalStorage unavailable or invalid JSON
  }
  return {};
}

import {
  ensureAudioAwake,
  getGlobalAudioContext,
  globalAudioBufferCache,
  initGlobalAudioUnlocker,
  isGlobalAudioUnlocked,
  isMobileDevice,
  playCachedWebAudioSfx,
  playWebAudioBufferSource,
  playWebAudioSfx,
  preloadWebAudioBuffer,
  releaseUtterance,
  resetGlobalAudioUnlockerForTesting,
  retainUtterance,
  scheduleCachedWebAudioSfx,
  ScheduledWebAudioHandle,
  setMobileDeviceForTesting,
  startWebAudioVoiceCallout,
  unlockGlobalAudio,
  WebAudioPlaybackHandle,
} from "./audio-unlocker";

export {
  ensureAudioAwake,
  getGlobalAudioContext,
  globalAudioBufferCache,
  initGlobalAudioUnlocker,
  isGlobalAudioUnlocked,
  isMobileDevice,
  playCachedWebAudioSfx,
  playWebAudioBufferSource,
  playWebAudioSfx,
  preloadWebAudioBuffer,
  releaseUtterance,
  resetGlobalAudioUnlockerForTesting,
  retainUtterance,
  scheduleCachedWebAudioSfx,
  setMobileDeviceForTesting,
  startWebAudioVoiceCallout,
  unlockGlobalAudio,
};
export type { ScheduledWebAudioHandle, WebAudioPlaybackHandle };

/** Resolves a matching TTS voice when a specific voiceName is configured; returns null to use the browser default when voiceName is empty. */
export function resolveBestTtsVoice(
  voices: SpeechSynthesisVoice[],
  voiceName?: string,
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0 || !voiceName || !voiceName.trim()) {
    return null;
  }

  const trimmed = voiceName.trim().toLowerCase();
  return (
    voices.find(
      (v) =>
        v.name === voiceName ||
        v.voiceURI === voiceName ||
        (v.name && v.name.trim().toLowerCase() === trimmed) ||
        (v.voiceURI && v.voiceURI.trim().toLowerCase() === trimmed),
    ) || null
  );
}

/**
 * Sets up start watchdog and completion/keep-alive timers to prevent Chromium speech synthesis stalls.
 */
export function setupTtsWatchdogs(
  utterance: SpeechSynthesisUtterance,
  isEnded: () => boolean,
  onComplete?: () => void,
): { clear: () => void } {
  let started = false;
  let startWatchdog: any = null;

  utterance.onstart = () => {
    started = true;
    if (startWatchdog) {
      clearTimeout(startWatchdog);
      startWatchdog = null;
    }
  };

  startWatchdog = setTimeout(() => {
    if (!started && !isEnded()) {
      try {
        if (
          typeof window !== "undefined" &&
          window.speechSynthesis &&
          window.speechSynthesis.paused
        ) {
          window.speechSynthesis.resume();
        }
      } catch {
        // ignore
      }
    }
  }, 1000);

  const keepAliveTimer: any = setInterval(() => {
    if (isEnded()) {
      clearInterval(keepAliveTimer);
      return;
    }
    try {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        } else if (
          started &&
          window.speechSynthesis.speaking === false &&
          window.speechSynthesis.pending === false
        ) {
          clearInterval(keepAliveTimer);
          onComplete?.();
        }
      }
    } catch {
      // ignore
    }
  }, 250);

  return {
    clear: () => {
      if (keepAliveTimer) clearInterval(keepAliveTimer);
      if (startWatchdog) clearTimeout(startWatchdog);
    },
  };
}

/**
 * Estimates the number of spoken words in a text string for TTS timing calculation.
 * Accurately accounts for decimal numbers (e.g. "4.356" is spoken as "four point three five six" = 5 words),
 * symbols (+/-), and multi-word phrases so that speech safety timeouts do not prematurely cut off speech.
 */
export function estimateSpokenWordCount(text: string): number {
  if (!text || !text.trim()) {
    return 0;
  }
  // Expand decimal numbers: e.g. "4.356" -> "4 point 3 5 6"
  let expanded = text.replace(/(\d+)\.(\d+)/g, (_match, whole, fraction) => {
    const fractionWords = fraction.split("").join(" ");
    return `${whole} point ${fractionWords}`;
  });
  // Replace symbols like + or - with words
  expanded = expanded.replace(/\+/g, " plus ").replace(/-/g, " minus ");
  const words = expanded
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  return words.length;
}

/**
 * Calculates a generous failsafe safety timeout in milliseconds for TTS playback.
 * The timeout ensures that TTS utterances have ample time to complete naturally without
 * being cut off mid-speech (especially for decimal lap times), while still providing
 * a watchdog to recover if the browser speech synthesis engine hangs.
 */
export function calculateTtsSafetyTimeout(text: string): number {
  const wordCount = estimateSpokenWordCount(text);
  return Math.max(4000, Math.min(15000, wordCount * 600 + 3000));
}

function playPresetAudio(
  url: string,
  serverUrl: string,
  masterVolume: number,
  logger?: LoggerService,
): HTMLAudioElement {
  const playableUrl = resolveAudioUrl(url, serverUrl);
  if (logger) logger.debug("Playing audio from URL:", playableUrl);
  const audio = new Audio(playableUrl);
  audio.volume = Math.max(0, Math.min(1, masterVolume / 100));
  audio.play().catch((err) => {
    if (logger) logger.error("Error playing sound", err);
  });
  return audio;
}

function playTtsAudio(
  text: string,
  data: any,
  options: {
    ttsVoice?: string;
    ttsRate?: number;
    ttsPitch?: number;
    ttsVolume?: number;
    masterVolume?: number;
  },
  logger?: LoggerService,
): void {
  let interpolatedText = text;
  if (data) {
    interpolatedText = interpolate(text, data);
  }

  if (!interpolatedText || !interpolatedText.trim()) {
    return;
  }

  if (!(window as any).SUPPRESS_AUDIO_LOGS && logger) {
    logger.debug("Playing TTS:", interpolatedText);
  }
  if (!window.speechSynthesis) {
    if (logger) logger.warn("Text-to-speech not supported in this browser.");
    return;
  }

  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore
  }
  const utterance = new SpeechSynthesisUtterance(interpolatedText);
  retainUtterance(utterance);
  utterance.onend = () => releaseUtterance(utterance);
  utterance.onerror = () => releaseUtterance(utterance);
  if (
    options.ttsVoice &&
    typeof window.speechSynthesis.getVoices === "function"
  ) {
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      const match = resolveBestTtsVoice(voices, options.ttsVoice);
      if (match) {
        utterance.voice = match;
      }
    } catch {
      // Ignored
    }
  }
  if (utterance.voice?.lang) {
    utterance.lang = utterance.voice.lang;
  } else if (!utterance.lang) {
    utterance.lang = "en-US";
  }
  if (options.ttsRate != null) {
    utterance.rate = Math.max(0.1, Math.min(10, options.ttsRate));
  }
  if (options.ttsPitch != null) {
    utterance.pitch = Math.max(0, Math.min(2, options.ttsPitch));
  }
  const effMaster =
    typeof options.masterVolume === "number" && !isNaN(options.masterVolume)
      ? options.masterVolume
      : 100;
  const effTts =
    typeof options.ttsVolume === "number" && !isNaN(options.ttsVolume)
      ? options.ttsVolume
      : 100;
  const masterVol = Math.max(0, Math.min(1, effMaster / 100));
  const ttsVol = Math.max(0, Math.min(1, effTts / 100));
  const finalVol = masterVol * ttsVol;
  utterance.volume = isNaN(finalVol) ? 1.0 : finalVol;

  if (window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
  window.speechSynthesis.speak(utterance);
}

/** Plays a sound based on the provided configuration. */
export function playSound(
  type: "preset" | "tts" | "none" | "audio_set" | undefined,
  url: string | undefined,
  text: string | undefined,
  serverUrl: string,
  data?: any,
  logger?: LoggerService,
  options?: PlaySoundOptions,
): HTMLAudioElement | void {
  if (type === "none") return;
  const saved = getSavedAudioSettings();
  const masterVolume =
    options?.masterVolume !== undefined
      ? options.masterVolume
      : (saved.masterVolume ?? 100);

  if (type === "preset" && url) {
    return playPresetAudio(url, serverUrl, masterVolume, logger);
  } else if (type === "tts" && text) {
    playTtsAudio(
      text,
      data,
      {
        ttsVoice: options?.ttsVoice ?? saved.ttsVoice,
        ttsRate: options?.ttsRate ?? saved.ttsRate ?? 1.0,
        ttsPitch: options?.ttsPitch ?? saved.ttsPitch ?? 1.0,
        ttsVolume: options?.ttsVolume ?? saved.ttsVolume ?? 100,
        masterVolume,
      },
      logger,
    );
  } else {
    if (logger) logger.debug("No sound to play (missing type, url, or text)");
  }
}

export function interpolate(text: string, data: any): string {
  if (!text || !data) {
    return text || "";
  }
  return text.replace(/\$?\{([^{}]+)\}/g, (match, path) => {
    const cleanPath = path.trim().replace(/\(\)$/, "");
    if (!cleanPath) {
      return match;
    }
    const parts = cleanPath.toLowerCase().split(".");
    let value: any = data;
    for (const part of parts) {
      if (value === undefined || value === null || typeof value !== "object") {
        value = undefined;
        break;
      }

      // Case-insensitive property lookup
      const keys = Object.keys(value);
      const key = keys.find((k) => k.toLowerCase() === part);
      value = key !== undefined ? value[key] : undefined;
    }

    if (value === undefined || value === null || typeof value === "object") {
      return match;
    }

    if (typeof value === "number") {
      // Format numbers to 3 decimal places if they have decimals
      return Number.isInteger(value) ? value.toString() : value.toFixed(3);
    }

    return value.toString();
  });
}

export function createTTSContext(
  driver?: TTSDriverData | null,
  driverData?: TTSLapData | null,
  race?: TTSRaceData | null,
  track?: TTSTrackData | null,
  heat?: TTSHeatData | null,
): TTSContext {
  const driverName = driver?.name ?? "";
  const driverNickname = driver?.nickname || driverName;
  const laps = driverData?.totalLaps ?? driverData?.lapCount ?? 0;
  return {
    name: driverName,
    nickname: driverNickname,
    driver: {
      name: driverName,
      nickname: driverNickname,
      driver: {
        name: driverName,
        nickname: driverNickname,
      },
      lastLapTime: driverData?.lastLapTime ?? 0,
      bestLapTime: driverData?.bestLapTime ?? 0,
      averageLapTime: driverData?.averageLapTime ?? 0,
      medianLapTime: driverData?.medianLapTime ?? 0,
      lapCount: laps,
      totalLaps: laps,
      totalTime: driverData?.totalTime ?? 0,
      gapLeader: driverData?.gapLeader ?? 0,
      gapPosition: driverData?.gapPosition ?? 0,
      rank: driverData?.rank ?? 0,
      lane: driverData?.lane ?? 0,
    },
    ...(race
      ? {
          race: {
            name: race.name || "",
            trackName: race.trackName || "",
            totalHeats: race.totalHeats || 0,
            getNumTrackSections: track?.getNumTrackSections ?? 0,
            getLaneCount: track?.getLaneCount ?? track?.laneCount ?? 0,
            laneCount: track?.laneCount ?? track?.getLaneCount ?? 0,
            track: {
              name: track?.name || race.trackName || "",
              getNumTrackSections: track?.getNumTrackSections ?? 0,
              getLaneCount: track?.getLaneCount ?? track?.laneCount ?? 0,
              laneCount: track?.laneCount ?? track?.getLaneCount ?? 0,
            },
          },
        }
      : {}),
    ...(track
      ? {
          track: {
            name: track.name || "",
            getNumTrackSections: track.getNumTrackSections ?? 0,
            getLaneCount: track.getLaneCount ?? track.laneCount ?? 0,
            laneCount: track.laneCount ?? track.getLaneCount ?? 0,
          },
        }
      : race?.trackName
        ? {
            track: {
              name: race.trackName,
              getNumTrackSections: 0,
              getLaneCount: 0,
              laneCount: 0,
            },
          }
        : {}),
    ...(heat
      ? {
          heat: {
            heatNumber: heat.heatNumber ?? heat.number ?? 0,
            number: heat.number ?? heat.heatNumber ?? 0,
          },
        }
      : {}),
  };
}

export function mockTTSContext(): TTSContext {
  return createTTSContext(
    { name: "Dave", nickname: "Dave" },
    {
      lastLapTime: 1.234,
      bestLapTime: 1.234,
      averageLapTime: 1.5,
      medianLapTime: 1.5,
      lapCount: 10,
      totalLaps: 10,
      totalTime: 15.0,
      gapLeader: "+0.500",
      gapPosition: "+0.200",
      rank: 1,
      lane: 1,
    },
    {
      name: "Grand Prix",
      trackName: "Speedway",
      totalHeats: 4,
    },
    {
      name: "Speedway",
    },
    {
      heatNumber: 1,
      number: 1,
    },
  );
}
