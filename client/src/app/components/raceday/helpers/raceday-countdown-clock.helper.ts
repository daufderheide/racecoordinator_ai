import { RACE_SLOT_KEYS } from "@app/models/race-media";
import { RaceState } from "@app/proto/antigravity";
import { isRacingState } from "@app/utils/race-state.utils";

import { RacedayTimedAudioHelper } from "./raceday-timed-audio.helper";

/** A number already this far in the past is skipped, not played late. */
const LATE_MS = 150;
/** Clock samples kept for the offset (about 6 s of 100 ms ticks). */
const CLOCK_SAMPLES = 60;
/** Lamps read the clock this much early, so a timer firing 1 ms early still
 * lands on the right second. */
const LAMP_EDGE_S = 0.02;

const perfNow = (): number =>
  typeof performance !== "undefined" ? performance.now() : Date.now();

/**
 * Runs the start countdown on the server's clock (#1367).
 *
 * When Starting begins, the server sends when the countdown reaches 0 and when
 * Racing starts ("Go", relay on), as wall-clock times. The browser schedules
 * "3, 2, 1, Go", the red lamps and the green "Go" lamps for those moments as
 * soon as it hears of them, seconds ahead. Ticks that arrive late or in a burst
 * (a busy page) no longer move anything: audio runs on the sound card's clock,
 * and the green layer on the page timeline.
 */
export class RacedayCountdownClockHelper {
  /** Keeps the server→browser clock offset: the fastest delivery seen. */
  static noteServerClock(host: any, raceTime: any): void {
    const serverNow = raceTime?.serverNowMs ?? 0;
    if (!(serverNow > 0)) return;
    const samples: number[] = host.serverClockSamples ?? [];
    samples.push(Date.now() - serverNow);
    if (samples.length > CLOCK_SAMPLES) samples.shift();
    host.serverClockSamples = samples;
    host.serverClockOffsetMs = Math.min(...samples);
  }

  /** A server wall-clock time as this browser's `Date.now()` time. */
  static clientTimeOf(host: any, serverMs: number): number {
    return serverMs + (host.serverClockOffsetMs ?? 0);
  }

  static isScheduled(host: any): boolean {
    return !!host.countdownClock;
  }

  /** Seconds until the countdown reaches 0, on the clock. */
  static remainingSeconds(host: any): number {
    const clock = host.countdownClock;
    if (!clock) return 0;
    return (clock.endAt - Date.now()) / 1000 - LAMP_EDGE_S;
  }

  /** Schedules the countdown from a RaceTime, once per countdown. */
  static sync(host: any, raceTime: any): void {
    if (host.isDestroyed || host.raceState !== RaceState.STARTING) return;
    const goAtServer = raceTime?.goAtEpochMs ?? 0;
    const endServer = raceTime?.countdownEndEpochMs ?? 0;
    if (!(goAtServer > 0) || !(endServer > 0)) return;
    const current = host.countdownClock;
    if (
      current?.goAtServer === goAtServer &&
      current?.endServer === endServer
    ) {
      return;
    }

    RacedayCountdownClockHelper.cancel(host);
    const now = Date.now();
    const endAt = RacedayCountdownClockHelper.clientTimeOf(host, endServer);
    const goAt = RacedayCountdownClockHelper.clientTimeOf(host, goAtServer);
    host.countdownClock = { goAtServer, endServer, endAt, goAt };
    host.countdownTimers = [];
    host.countdownAudioHandles = [];

    const duration = host.countdownDurationSeconds;
    const startAt =
      typeof duration === "number" && duration > 0
        ? endAt - duration * 1000
        : -Infinity;
    const top = Math.min(5, host.countdownTotalLamps || 5);
    for (let n = top; n >= 1; n--) {
      const at = endAt - n * 1000;
      // Not part of this countdown (e.g. "4" of a 3.5 s countdown), or gone.
      if (at < startAt - 1 || at < now - LATE_MS) continue;
      // Already announced when the countdown appeared (its first number).
      if (n === host.lastPlayedCountdownSecond) continue;
      RacedayCountdownClockHelper.scheduleNumber(
        host,
        n,
        Math.max(0, at - now),
      );
    }

    const goDelay = Math.max(0, goAt - now);
    host.scheduledGoArmed = true;
    RacedayCountdownClockHelper.scheduleAudio(host, 0, goDelay, true);
    RacedayCountdownClockHelper.scheduleGoLamps(host, goDelay);
    host.goRevealAt = perfNow() + goDelay;
    host.cdr?.markForCheck?.();
  }

  /** Stops everything scheduled for the countdown. */
  static cancel(host: any): void {
    RacedayCountdownClockHelper.clearNumbers(host);
    host.countdownClock = null;
    host.goRevealAt = 0;
  }

  /** Racing has started: drop leftover number timers, keep the green layer. */
  static finish(host: any): void {
    RacedayCountdownClockHelper.clearNumbers(host);
    host.countdownClock = null;
  }

  private static clearNumbers(host: any): void {
    for (const timer of host.countdownTimers ?? []) clearTimeout(timer);
    for (const handle of host.countdownAudioHandles ?? []) {
      try {
        handle?.cancel?.();
      } catch {
        // ignore
      }
    }
    host.countdownTimers = [];
    host.countdownAudioHandles = [];
  }

  private static scheduleNumber(host: any, n: number, delayMs: number): void {
    RacedayCountdownClockHelper.scheduleAudio(host, n, delayMs, false);
    const timer = setTimeout(() => {
      if (host.isDestroyed || host.raceState !== RaceState.STARTING) return;
      host.updateCountdownLamps?.(
        RacedayCountdownClockHelper.remainingSeconds(host),
      );
      host.lastPlayedCountdownSecond = n;
      host.cdr?.markForCheck?.();
      host.cdr?.detectChanges?.();
    }, delayMs);
    host.countdownTimers.push(timer);
  }

  /** Audio set entry `index` ("Go" is 0) at `delayMs`, on the audio clock. */
  private static scheduleAudio(
    host: any,
    index: number,
    delayMs: number,
    isGo: boolean,
  ): void {
    const entry = host.getAudioFromSetEntry
      ? host.getAudioFromSetEntry(RACE_SLOT_KEYS.AUDIO_COUNTDOWN, index)
      : RacedayTimedAudioHelper.getAudioFromSetEntry(
          host,
          RACE_SLOT_KEYS.AUDIO_COUNTDOWN,
          index,
        );
    if (!entry) return;

    let handle: { cancel: () => void } | null = null;
    if (
      entry.config.type !== "tts" &&
      entry.playableUrl &&
      typeof host.audioService?.scheduleSfx === "function"
    ) {
      handle = host.audioService.scheduleSfx(entry.playableUrl, delayMs, {
        widgetType: "countdown",
      });
    }
    if (!handle) {
      const timer = setTimeout(() => {
        if (host.isDestroyed) return;
        if (
          host.raceState !== RaceState.STARTING &&
          !isRacingState(host.raceState)
        ) {
          return;
        }
        host.playAudioFromSet?.(RACE_SLOT_KEYS.AUDIO_COUNTDOWN, index, {
          widgetType: "countdown",
        });
      }, delayMs);
      handle = { cancel: () => clearTimeout(timer) };
    }

    if (isGo) {
      host.scheduledGoAudioHandle = handle;
      host.scheduledGoAudioHandled = true;
    } else {
      host.countdownAudioHandles.push(handle);
    }
  }

  private static scheduleGoLamps(host: any, delayMs: number): void {
    host.scheduledGoLampTimer = setTimeout(() => {
      host.scheduledGoLampTimer = null;
      if (host.isDestroyed) return;
      if (
        host.raceState !== RaceState.STARTING &&
        !isRacingState(host.raceState)
      ) {
        return;
      }
      host.scheduledGoFiredAt = perfNow();
      if (host.setAllLampsGo) {
        host.setAllLampsGo();
      }
      host.cdr?.markForCheck?.();
      host.cdr?.detectChanges?.();
    }, delayMs);
  }
}
