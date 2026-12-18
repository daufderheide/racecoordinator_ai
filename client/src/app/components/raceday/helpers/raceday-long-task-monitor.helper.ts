import { RaceState } from "@app/proto/antigravity";

/** Freezes shorter than this are normal page work and not logged. */
const LOG_FROM_MS = 250;
/** At most this many lines per minute, so a struggling PC can't flood the log. */
const MAX_PER_MINUTE = 20;

/**
 * Logs when the Race Day page freezes (#1367).
 *
 * The browser reports every task that blocked the page for 50 ms or more
 * ("long task"). Freezes of 250 ms or more are logged with the race state, so
 * a session log shows how long the page froze and when (for example during a
 * countdown or a track call). The countdown itself no longer depends on the
 * page being free: voice and lamps run on the clock.
 */
export class RacedayLongTaskMonitor {
  static start(host: any): void {
    RacedayLongTaskMonitor.stop(host);
    if (typeof PerformanceObserver === "undefined") return;
    const supported = (PerformanceObserver as any).supportedEntryTypes;
    if (Array.isArray(supported) && !supported.includes("longtask")) return;
    const sent: number[] = [];
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          RacedayLongTaskMonitor.report(host, entry.duration, sent);
        }
      });
      observer.observe({ type: "longtask", buffered: false } as any);
      host.longTaskObserver = observer;
    } catch {
      host.longTaskObserver = null;
    }
  }

  static stop(host: any): void {
    try {
      host.longTaskObserver?.disconnect?.();
    } catch {
      // ignore
    }
    host.longTaskObserver = null;
  }

  /** Logs one freeze if it is long enough and the per-minute cap allows. */
  static report(host: any, durationMs: number, sent: number[]): void {
    if (!(durationMs >= LOG_FROM_MS)) return;
    const now = Date.now();
    while (sent.length && now - sent[0] > 60000) sent.shift();
    if (sent.length >= MAX_PER_MINUTE) return;
    sent.push(now);
    const state = RaceState[host.raceState] ?? String(host.raceState);
    host.logger?.warn?.(
      `[PERF] Race Day page was frozen for ${Math.round(durationMs)} ms (race state: ${state})`,
    );
  }
}
