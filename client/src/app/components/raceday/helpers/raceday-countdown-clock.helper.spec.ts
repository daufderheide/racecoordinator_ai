import { fakeAsync, tick } from "@angular/core/testing";
import { RaceState } from "@app/proto/antigravity";

import { RacedayCountdownClockHelper } from "./raceday-countdown-clock.helper";

describe("RacedayCountdownClockHelper (#1367)", () => {
  let host: any;
  let scheduled: { url: string; delayMs: number; cancel: jasmine.Spy }[];

  beforeEach(() => {
    scheduled = [];
    host = {
      raceState: RaceState.STARTING,
      countdownTotalLamps: 3,
      countdownDurationSeconds: 3.5,
      lastPlayedCountdownSecond: -1,
      cdr: {
        markForCheck: jasmine.createSpy("markForCheck"),
        detectChanges: jasmine.createSpy("detectChanges"),
      },
      getAudioFromSetEntry: (_slot: string, index: number) => ({
        config: { type: "preset" },
        playableUrl: `sound-${index}.wav`,
      }),
      audioService: {
        scheduleSfx: (url: string, delayMs: number) => {
          const entry = { url, delayMs, cancel: jasmine.createSpy("cancel") };
          scheduled.push(entry);
          return { cancel: entry.cancel };
        },
      },
      updateCountdownLamps: jasmine.createSpy("updateCountdownLamps"),
      setAllLampsGo: jasmine.createSpy("setAllLampsGo"),
      playAudioFromSet: jasmine.createSpy("playAudioFromSet"),
    };
  });

  const clock = (now: number, endIn: number, goIn: number) => ({
    countdownEndEpochMs: now + endIn,
    goAtEpochMs: now + goIn,
    serverNowMs: now,
  });

  it("uses the fastest delivery seen as the clock offset", () => {
    spyOn(Date, "now").and.returnValues(1_000_250, 1_000_400, 1_000_900);
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_000_000,
    });
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_000_380,
    });
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_000_100,
    });
    expect(host.serverClockOffsetMs).toBe(20);
    expect(RacedayCountdownClockHelper.clientTimeOf(host, 5000)).toBe(5020);
  });

  it("schedules the numbers of this countdown and Go once, on the clock", fakeAsync(() => {
    const now = Date.now();
    // 3.5 s countdown, 0.8 s random delay: "3" at +0.5 s, ... Go at +4.3 s.
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 4300));
    expect(scheduled.map((s) => [s.url, s.delayMs])).toEqual([
      ["sound-3.wav", 500],
      ["sound-2.wav", 1500],
      ["sound-1.wav", 2500],
      ["sound-0.wav", 4300],
    ]);
    expect(host.scheduledGoAudioHandled).toBeTrue();
    expect(host.goRevealAt).toBeGreaterThan(0);

    // The same clock again (a later tick) schedules nothing new.
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 4300));
    expect(scheduled.length).toBe(4);

    tick(500);
    expect(host.updateCountdownLamps).toHaveBeenCalledTimes(1);
    expect(host.lastPlayedCountdownSecond).toBe(3);
    tick(3800);
    expect(host.setAllLampsGo).toHaveBeenCalled();
    expect(host.scheduledGoFiredAt).not.toBeNull();
  }));

  it("skips numbers already gone or already announced", () => {
    const now = Date.now();
    host.lastPlayedCountdownSecond = 2;
    // Joined late: 1.2 s to the end of the countdown.
    RacedayCountdownClockHelper.sync(host, clock(now, 1200, 1200));
    expect(scheduled.map((s) => s.url)).toEqual(["sound-1.wav", "sound-0.wav"]);
  });

  it("does nothing outside Starting or without clock times", () => {
    RacedayCountdownClockHelper.sync(host, { serverNowMs: Date.now() });
    host.raceState = RaceState.RACING;
    RacedayCountdownClockHelper.sync(host, clock(Date.now(), 1000, 1000));
    expect(scheduled.length).toBe(0);
    expect(RacedayCountdownClockHelper.isScheduled(host)).toBeFalse();
  });

  it("cancel stops numbers, Go stays for the caller to cancel", () => {
    RacedayCountdownClockHelper.sync(host, clock(Date.now(), 3500, 3500));
    RacedayCountdownClockHelper.cancel(host);
    expect(
      scheduled.slice(0, 3).every((s) => s.cancel.calls.count() === 1),
    ).toBeTrue();
    expect(host.goRevealAt).toBe(0);
    expect(RacedayCountdownClockHelper.isScheduled(host)).toBeFalse();
  });

  it("finish keeps the green layer but drops the countdown", () => {
    RacedayCountdownClockHelper.sync(host, clock(Date.now(), 3500, 3500));
    const at = host.goRevealAt;
    RacedayCountdownClockHelper.finish(host);
    expect(host.goRevealAt).toBe(at);
    expect(RacedayCountdownClockHelper.isScheduled(host)).toBeFalse();
  });

  it("falls back to a timer for spoken (TTS) countdowns", fakeAsync(() => {
    host.getAudioFromSetEntry = () => ({ config: { type: "tts" } });
    RacedayCountdownClockHelper.sync(host, clock(Date.now(), 1000, 1000));
    tick(1000);
    expect(host.playAudioFromSet).toHaveBeenCalledWith(jasmine.any(String), 1, {
      widgetType: "countdown",
    });
    expect(host.playAudioFromSet).toHaveBeenCalledWith(jasmine.any(String), 0, {
      widgetType: "countdown",
    });
  }));

  it("lights each red lamp at its own moment on the page timeline", () => {
    host.countdownTotalLamps = 4;
    spyOn(performance, "now").and.returnValue(50_000);
    const now = Date.now();
    // 3.5 s countdown with 4 lamps: lamp 0 is already on, then one per second.
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 3500));
    const offsets = host.redRevealAts.map((t: number) => t - 50_000);
    expect(offsets.length).toBe(4);
    [-500, 500, 1500, 2500].forEach((want, i) =>
      expect(offsets[i]).toBeCloseTo(want, -1),
    );
  });

  it("cancel clears the red lamp times", () => {
    RacedayCountdownClockHelper.sync(host, clock(Date.now(), 3500, 3500));
    expect(host.redRevealAts.length).toBe(3);
    RacedayCountdownClockHelper.cancel(host);
    expect(host.redRevealAts).toEqual([]);
  });

  it("plays a number that is a little late instead of dropping it", () => {
    const now = Date.now();
    // "2" was due 300 ms ago (a busy page): still played, at once.
    RacedayCountdownClockHelper.sync(host, clock(now, 1700, 1700));
    expect(scheduled.map((s) => [s.url, s.delayMs])).toEqual([
      ["sound-2.wav", 0],
      ["sound-1.wav", 700],
      ["sound-0.wav", 1700],
    ]);
  });

  it("skips a number so late it would run into the next one", () => {
    const now = Date.now();
    // "2" was due 500 ms ago: skipped, "1" follows in 500 ms.
    RacedayCountdownClockHelper.sync(host, clock(now, 1500, 1500));
    expect(scheduled.map((s) => s.url)).toEqual(["sound-1.wav", "sound-0.wav"]);
  });

  it("knows when the server sends its clock", () => {
    expect(RacedayCountdownClockHelper.serverHasClock(host)).toBeFalse();
    RacedayCountdownClockHelper.noteServerClock(host, { serverNowMs: 5 });
    expect(RacedayCountdownClockHelper.serverHasClock(host)).toBeTrue();
  });

  it("logs when the page ran a countdown step late", fakeAsync(() => {
    host.logger = { warn: jasmine.createSpy("warn") };
    const realNow = Date.now.bind(Date);
    let extra = 0;
    spyOn(Date, "now").and.callFake(() => realNow() + extra);
    RacedayCountdownClockHelper.sync(host, clock(Date.now(), 1000, 1000));
    extra = 600; // the page was frozen when the "1" timer was due
    tick(0);
    expect(host.logger.warn).toHaveBeenCalledWith(
      jasmine.stringMatching(/Countdown "1": page ran \d+ ms late/),
    );
    tick(1000);
  }));

  it("uses when a message arrived, not when the page handled it", () => {
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_000_000,
      receivedAtMs: 1_000_004,
    });
    expect(host.serverClockOffsetMs).toBe(4);
  });

  it("re-plans what hasn't started when the clock estimate improves", () => {
    const now = Date.now();
    // First plan from one late-handled sample: everything 300 ms too late.
    host.serverClockSamples = [300];
    host.serverClockOffsetMs = 300;
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 3500));
    expect(scheduled.map((s) => s.delayMs)).toEqual([800, 1800, 2800, 3800]);
    const first = [...scheduled];

    // A prompt tick shows the real offset: 0.
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: now,
      receivedAtMs: now,
    });
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 3500));

    expect(first.every((s) => s.cancel.calls.count() === 1)).toBeTrue();
    const moved = scheduled.slice(4).map((s) => [s.url, s.delayMs]);
    expect(moved.length).toBe(4);
    moved.forEach(([url, delay], i) => {
      expect(url).toBe(
        ["sound-3.wav", "sound-2.wav", "sound-1.wav", "sound-0.wav"][i],
      );
      expect(delay as number).toBeCloseTo([500, 1500, 2500, 3500][i], -1);
    });
    expect(host.countdownPlan.length).toBe(3);
  });

  it("leaves a number that is already playing alone when re-planning", () => {
    const now = Date.now();
    host.serverClockSamples = [300];
    host.serverClockOffsetMs = 300;
    // "1" is due right now; "Go" in 1.3 s.
    RacedayCountdownClockHelper.sync(host, clock(now, 700, 1000));
    const one = scheduled.find((s) => s.url === "sound-1.wav")!;
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: now,
      receivedAtMs: now,
    });
    RacedayCountdownClockHelper.sync(host, clock(now, 700, 1000));
    expect(one.cancel).not.toHaveBeenCalled();
    expect(scheduled.filter((s) => s.url === "sound-1.wav").length).toBe(1);
    expect(scheduled.filter((s) => s.url === "sound-0.wav").length).toBe(2);
  });

  it("does not re-plan for a tiny clock change", () => {
    const now = Date.now();
    host.serverClockSamples = [10];
    host.serverClockOffsetMs = 10;
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 3500));
    host.serverClockOffsetMs = 0;
    RacedayCountdownClockHelper.sync(host, clock(now, 3500, 3500));
    expect(scheduled.length).toBe(4);
  });

  it("reads the lamps from the clock", () => {
    spyOn(Date, "now").and.returnValue(10_000);
    host.countdownClock = { endAt: 12_500 };
    expect(RacedayCountdownClockHelper.remainingSeconds(host)).toBeCloseTo(
      2.48,
      5,
    );
  });

  it("resets stale clock samples after a long idle gap", () => {
    // Old sample from before a standby/clock shift (-1500 ms offset).
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_001_500,
      receivedAtMs: 1_000_000,
    });
    expect(host.serverClockOffsetMs).toBe(-1500);

    // After >10s idle gap, new sample reflects aligned clocks (~5 ms offset).
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_020_000,
      receivedAtMs: 1_020_005,
    });
    expect(host.serverClockOffsetMs).toBe(5);
    expect(host.serverClockSamples).toEqual([5]);
  });

  it("resets stale clock samples if wall clock moves backwards", () => {
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 1_001_500,
      receivedAtMs: 1_000_500,
    });
    expect(host.serverClockOffsetMs).toBe(-1000);

    // Wall clock steps backwards below last sample timestamp.
    RacedayCountdownClockHelper.noteServerClock(host, {
      serverNowMs: 999_990,
      receivedAtMs: 1_000_000,
    });
    expect(host.serverClockOffsetMs).toBe(10);
    expect(host.serverClockSamples).toEqual([10]);
  });
});
