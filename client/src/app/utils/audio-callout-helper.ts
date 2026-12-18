import {
  AUDIO_PRIORITY_WEIGHT,
  AudioAssociation,
  CalloutQueueItem,
  UrgentQueueItem,
} from "@app/models/audio";
import { AudioConfig } from "@app/models/driver";
import { isGlobalAudioUnlocked, isMobileDevice } from "@app/utils/audio";

/**
 * Returns a human-readable description for an AudioConfig.
 */
export function describeAudioConfig(
  config?: AudioConfig,
  resolvedUrl?: string,
): string {
  if (!config) return "undefined";
  if (config.type === "tts") {
    return `TTS("${config.text || ""}")`;
  }
  return `Preset("${resolvedUrl || config.url || ""}")`;
}

/**
 * Retrieves a paused or ended cached audio element or creates and caches a new one.
 */
export function getOrCreateCachedAudio(
  map: Map<string, HTMLAudioElement>,
  playableUrl: string,
  excludeElement?: HTMLAudioElement | null,
): HTMLAudioElement {
  const cached = map.get(playableUrl);
  if (cached && cached !== excludeElement && (cached.paused || cached.ended)) {
    try {
      cached.currentTime = 0;
    } catch {
      // ignore
    }
    return cached;
  }
  const audio = new Audio(playableUrl);
  map.set(playableUrl, audio);
  return audio;
}

/**
 * Finds the index of a matching queued callout by association (lane, driver, or widget).
 */
export function findQueuedCalloutIndex(
  queue: CalloutQueueItem[],
  association?: AudioAssociation,
): number {
  return queue.findIndex((item) => {
    if (
      association?.laneIndex !== undefined &&
      item.association?.laneIndex !== undefined
    ) {
      return item.association.laneIndex === association.laneIndex;
    }
    if (association?.driverId && item.association?.driverId) {
      return item.association.driverId === association.driverId;
    }
    if (
      (association?.widgetType === "timer" &&
        item.association?.widgetType === "timer") ||
      (association?.widgetType === "countdown" &&
        item.association?.widgetType === "countdown")
    ) {
      return true;
    }
    return false;
  });
}

/**
 * Sorts a callout queue by priority descending, then by enqueue timestamp ascending.
 */
export function sortCalloutQueue(queue: CalloutQueueItem[]): void {
  queue.sort((a, b) => {
    const pDiff =
      AUDIO_PRIORITY_WEIGHT[b.priority] - AUDIO_PRIORITY_WEIGHT[a.priority];
    if (pDiff !== 0) return pDiff;
    return a.enqueuedAt - b.enqueuedAt;
  });
}

/**
 * Sets up a watchdog failsafe for HTMLAudioElement playback.
 */
export function setupAudioWatchdog(
  audio: HTMLAudioElement,
  isEnded: () => boolean,
  onTimeout: () => void,
): { clear: () => void } {
  let timer: any = null;
  const startWatchdog = (timeoutMs: number) => {
    if (timer) {
      clearTimeout(timer);
    }
    timer = setTimeout(onTimeout, timeoutMs);
  };

  startWatchdog(10000);

  audio.onloadedmetadata = () => {
    if (
      !isEnded() &&
      audio.duration &&
      !isNaN(audio.duration) &&
      isFinite(audio.duration)
    ) {
      const dynamicTimeout = Math.max(
        3000,
        Math.min(10000, Math.ceil(audio.duration * 1000) + 1500),
      );
      startWatchdog(dynamicTimeout);
    }
  };

  return {
    clear: () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}

/**
 * Validates whether a callout config is enabled, non-empty, and playable on the current device state.
 */
export function isCalloutPlayable(
  config: AudioConfig | undefined,
  resolvedUrl?: string,
): config is AudioConfig {
  if (!config || config.type === "none") return false;

  if (isMobileDevice()) {
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "hidden"
    ) {
      return false;
    }
    if (config.type === "tts" && !isGlobalAudioUnlocked()) return false;
  }

  if (config.type === "preset" && !(resolvedUrl || config.url?.trim())) {
    return false;
  }
  if (config.type === "tts" && !config.text?.trim()) {
    return false;
  }
  return true;
}

/**
 * Inserts an item into the urgent queue ordered by priority descending (preserving FIFO for equal priorities).
 */
export function enqueueUrgentCallout(
  queue: UrgentQueueItem[],
  item: UrgentQueueItem,
): void {
  queue.push(item);
  queue.sort(
    (a, b) =>
      AUDIO_PRIORITY_WEIGHT[b.priority] - AUDIO_PRIORITY_WEIGHT[a.priority],
  );
}

/**
 * Prunes expired urgent callouts while protecting rare drift-lap announcements.
 */
export function pruneUrgentQueue(
  queue: UrgentQueueItem[],
  ttl: number,
  now: number,
): UrgentQueueItem[] {
  return queue.filter((item) => {
    if (
      item.association?.eventType === "drift_lap" ||
      item.config === (item.context?.driver?.driver as any)?.driftLapAudio ||
      item.config === (item.context?.driver as any)?.driftLapAudio
    ) {
      return now - item.enqueuedAt <= 60000;
    }
    return now - item.enqueuedAt <= ttl;
  });
}

/**
 * Plays a preloaded/cached HTMLAudioElement SFX with graceful error logging.
 */
export function playHtmlAudioSfx(
  preloadedAudioMap: Map<string, HTMLAudioElement>,
  playableUrl: string,
  finalVolume: number,
  logger: { debug: (...args: any[]) => void; error: (...args: any[]) => void },
): HTMLAudioElement {
  const audio = getOrCreateCachedAudio(preloadedAudioMap, playableUrl);
  audio.volume = finalVolume;
  audio.play().catch((err: any) => {
    if (err?.name === "AbortError" || err?.name === "NotAllowedError") {
      logger.debug("SFX playback aborted or paused", err?.message || err);
    } else {
      logger.error("Error playing SFX", err);
    }
  });
  return audio;
}
