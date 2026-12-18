import { RaceState } from "@app/proto/antigravity";

import { RacedayLongTaskMonitor } from "./raceday-long-task-monitor.helper";

describe("RacedayLongTaskMonitor (#1367)", () => {
  let host: any;

  beforeEach(() => {
    host = {
      raceState: RaceState.STARTING,
      logger: { warn: jasmine.createSpy("warn") },
    };
  });

  afterEach(() => RacedayLongTaskMonitor.stop(host));

  it("logs a freeze of 250 ms or more with the race state", () => {
    RacedayLongTaskMonitor.report(host, 612.4, []);
    expect(host.logger.warn).toHaveBeenCalledWith(
      "[PERF] Race Day page was frozen for 612 ms (race state: STARTING)",
    );
  });

  it("ignores normal page work", () => {
    RacedayLongTaskMonitor.report(host, 120, []);
    expect(host.logger.warn).not.toHaveBeenCalled();
  });

  it("logs at most 20 freezes a minute", () => {
    const sent: number[] = [];
    for (let i = 0; i < 30; i++) {
      RacedayLongTaskMonitor.report(host, 300, sent);
    }
    expect(host.logger.warn).toHaveBeenCalledTimes(20);
  });

  it("starts and stops a long-task observer", () => {
    RacedayLongTaskMonitor.start(host);
    const supported = (PerformanceObserver as any).supportedEntryTypes ?? [];
    if (supported.includes("longtask")) {
      expect(host.longTaskObserver).toBeTruthy();
    }
    const observer = host.longTaskObserver;
    if (observer) spyOn(observer, "disconnect").and.callThrough();
    RacedayLongTaskMonitor.stop(host);
    if (observer) expect(observer.disconnect).toHaveBeenCalled();
    expect(host.longTaskObserver).toBeNull();
  });

  it("stop is safe when it never started", () => {
    expect(() => RacedayLongTaskMonitor.stop({})).not.toThrow();
  });
});
