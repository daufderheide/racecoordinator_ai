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

  it("reads the lamps from the clock", () => {
    spyOn(Date, "now").and.returnValue(10_000);
    host.countdownClock = { endAt: 12_500 };
    expect(RacedayCountdownClockHelper.remainingSeconds(host)).toBeCloseTo(
      2.48,
      5,
    );
  });
});
