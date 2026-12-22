import { RACE_SLOT_KEYS } from "@app/models/race-media";
import { RaceState } from "@app/proto/antigravity";
import { isRacingState } from "@app/utils/race-state.utils";

import { RacedayTimedAudioHelper } from "./raceday-timed-audio.helper";

/** A number this late is still played (late), so it is never lost; later
 * than this it would run into the next number, so it is skipped. */
const LATE_MS = 400;
/** A better clock estimate moves the plan when "Go" shifts by more than this. */
const REPLAN_MS = 15;
/** Anything due this soon is left alone when re-planning (it may be playing). */
const STARTED_MS = 30;
/** Clock samples kept for the offset (about 6 s of 100 ms ticks). */
const CLOCK_SAMPLES = 60;
/** Clear old clock-offset samples after an idle gap (e.g. break or standby)
 * so stale pre-break offsets cannot linger into the next countdown. */
const CLOCK_SAMPLE_RESET_GAP_MS = 10_000;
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
    const receivedAt = raceTime?.receivedAtMs > 0 ? raceTime.receivedAtMs : 0;
    // When the message arrived, not when a busy page got round to it (#1367).
    const sampleAt = receivedAt || Date.now();
    const lastSampleAt = host.lastServerClockSampleAt;
    if (
      typeof lastSampleAt === "number" &&
      (sampleAt - lastSampleAt > CLOCK_SAMPLE_RESET_GAP_MS ||
        sampleAt < lastSampleAt)
    ) {
      host.serverClockSamples = [];
    }
    host.lastServerClockSampleAt = sampleAt;
    const samples: number[] = host.serverClockSamples ?? [];
    samples.push(sampleAt - serverNow);
    if (samples.length > CLOCK_SAMPLES) samples.shift();
    host.serverClockSamples = samples;
    host.serverClockOffsetMs = Math.min(...samples);
  }

  /** True once the server sends its clock: it then also sends the countdown
   * schedule, so the schedule alone plays the numbers (#1367). */
  static serverHasClock(host: any): boolean {
    return (host.serverClockSamples?.length ?? 0) > 0;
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
    const now = Date.now();
    const endAt = RacedayCountdownClockHelper.clientTimeOf(host, endServer);
    const goAt = RacedayCountdownClockHelper.clientTimeOf(host, goAtServer);
    if (
      current?.goAtServer === goAtServer &&
      current?.endServer === endServer
    ) {
      // Same countdown. The first plan of a race can rest on one clock
      // sample from a message the page handled late; later ticks give a
      // better offset, so move what hasn't started yet (#1367).
      if (Math.abs(goAt - current.goAt) > REPLAN_MS) {
        RacedayCountdownClockHelper.replan(host, endAt, goAt, now);
      }
      return;
    }

    RacedayCountdownClockHelper.cancel(host);
    host.countdownClock = { goAtServer, endServer, endAt, goAt };
    host.countdownTimers = [];
    host.countdownAudioHandles = [];
    host.countdownPlan = [];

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

    RacedayCountdownClockHelper.planRedLamps(host, endAt, now);
    RacedayCountdownClockHelper.planGo(host, goAt, now);
    host.cdr?.markForCheck?.();
  }

  /**
   * Moves the countdown to a better clock estimate: numbers, red lamps and Go
   * that haven't started yet. Sounds already due are left alone, so nothing is
   * cut off or played twice.
   */
  private static replan(
    host: any,
    endAt: number,
    goAt: number,
    now: number,
  ): void {
    const clock = host.countdownClock;
    for (const entry of [...(host.countdownPlan ?? [])]) {
      if (entry.at <= now + STARTED_MS) continue;
      RacedayCountdownClockHelper.dropEntry(host, entry);
      const at = endAt - entry.n * 1000;
      if (at < now - LATE_MS) continue;
      RacedayCountdownClockHelper.scheduleNumber(
        host,
        entry.n,
        Math.max(0, at - now),
      );
    }
    RacedayCountdownClockHelper.planRedLamps(host, endAt, now);
    if (clock.goAt > now + STARTED_MS) {
      try {
        host.scheduledGoAudioHandle?.cancel?.();
      } catch {
        // ignore
      }
      if (host.scheduledGoLampTimer) clearTimeout(host.scheduledGoLampTimer);
      RacedayCountdownClockHelper.planGo(host, goAt, now);
    }
    clock.endAt = endAt;
    clock.goAt = goAt;
    host.cdr?.markForCheck?.();
  }

  /**
   * #1367: each red lamp is revealed on the page timeline at its own moment
   * (lamp i lights when the time left reaches total - i seconds), so the
   * lamps keep step with the voice even when the page is busy.
   */
  private static planRedLamps(host: any, endAt: number, now: number): void {
    const total = host.countdownTotalLamps || 0;
    const perf = perfNow();
    host.redRevealAts = Array.from(
      { length: total },
      (_, i) => perf + (endAt - (total - i) * 1000 - now),
    );
  }

  private static planGo(host: any, goAt: number, now: number): void {
    const goDelay = Math.max(0, goAt - now);
    host.scheduledGoArmed = true;
    RacedayCountdownClockHelper.scheduleAudio(host, 0, goDelay, true);
    RacedayCountdownClockHelper.scheduleGoLamps(host, goDelay);
    host.goRevealAt = perfNow() + goDelay;
  }

  private static dropEntry(host: any, entry: any): void {
    clearTimeout(entry.timer);
    try {
      entry.handle?.cancel?.();
    } catch {
      // ignore
    }
    host.countdownPlan = (host.countdownPlan ?? []).filter(
      (e: any) => e !== entry,
    );
    host.countdownTimers = (host.countdownTimers ?? []).filter(
      (t: any) => t !== entry.timer,
    );
    host.countdownAudioHandles = (host.countdownAudioHandles ?? []).filter(
      (h: any) => h !== entry.handle,
    );
  }

  /** Stops everything scheduled for the countdown. */
  static cancel(host: any): void {
    RacedayCountdownClockHelper.clearNumbers(host);
    host.countdownClock = null;
    host.goRevealAt = 0;
    host.redRevealAts = [];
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
    host.countdownPlan = [];
  }

  private static scheduleNumber(host: any, n: number, delayMs: number): void {
    const handle = RacedayCountdownClockHelper.scheduleAudio(
      host,
      n,
      delayMs,
      false,
    );
    const due = Date.now() + delayMs;
    const timer = setTimeout(() => {
      if (host.isDestroyed || host.raceState !== RaceState.STARTING) return;
      const lateMs = Date.now() - due;
      if (lateMs > 250) {
        host.logger?.warn?.(
          `[PERF] Countdown "${n}": page ran ${lateMs} ms late (voice and lamps stay on the clock)`,
        );
      }
      host.updateCountdownLamps?.(
        RacedayCountdownClockHelper.remainingSeconds(host),
      );
      host.lastPlayedCountdownSecond = n;
      host.cdr?.markForCheck?.();
      host.cdr?.detectChanges?.();
    }, delayMs);
    host.countdownTimers.push(timer);
    (host.countdownPlan ??= []).push({ n, at: due, handle, timer });
  }

  /** Audio set entry `index` ("Go" is 0) at `delayMs`, on the audio clock. */
  private static scheduleAudio(
    host: any,
    index: number,
    delayMs: number,
    isGo: boolean,
  ): { cancel: () => void } | null {
    const entry = host.getAudioFromSetEntry
      ? host.getAudioFromSetEntry(RACE_SLOT_KEYS.AUDIO_COUNTDOWN, index)
      : RacedayTimedAudioHelper.getAudioFromSetEntry(
          host,
          RACE_SLOT_KEYS.AUDIO_COUNTDOWN,
          index,
        );
    if (!entry) return null;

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
    return handle;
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
