import { FinishMethod } from "@app/models/heat_scoring";
import { RaceState } from "@app/proto/antigravity";

import { RacedayTimerLayoutHelper } from "./raceday-timer-layout.helper";

describe("RacedayTimerLayoutHelper", () => {
  const createHost = (overrides: Record<string, any> = {}) => ({
    race: {
      practice: true,
      heat_scoring: { finishMethod: FinishMethod.Timed, finishValue: 180 },
    },
    raceState: RaceState.NOT_STARTED,
    autoStartRemaining: 0,
    autoAdvanceRemaining: 0,
    allowFinishDnfRemaining: 0,
    isRestarting: false,
    raceHasEnded: false,
    time: 0,
    timeFormat: "1.0-0",
    layout: { widgets: [] },
    ...overrides,
  });

  it("shows session length before start and counts down active timed practice sessions", () => {
    const host = createHost();
    expect(RacedayTimerLayoutHelper.getFormattedTime(host)).toBe("3:00");

    host.raceState = RaceState.RACING;
    host.time = 135;
    expect(RacedayTimerLayoutHelper.getFormattedTime(host)).toBe("2:15");

    host.time = 45;
    expect(RacedayTimerLayoutHelper.getFormattedTime(host)).toBe("45");
  });

  it("counts up open practice sessions with no session time limit", () => {
    const host = createHost({
      race: {
        practice: true,
        heat_scoring: { finishMethod: FinishMethod.Timed, finishValue: 0 },
      },
      raceState: RaceState.RACING,
      time: 42,
    });
    expect(RacedayTimerLayoutHelper.getFormattedTime(host)).toBe("42");
  });

  it("reports isAllowFinish only during racing when allowFinishDnfRemaining > 0", () => {
    const host = createHost({
      raceState: RaceState.RACING,
      allowFinishDnfRemaining: 12,
    });
    expect(RacedayTimerLayoutHelper.isAllowFinish(host)).toBeTrue();

    host.allowFinishDnfRemaining = 0;
    expect(RacedayTimerLayoutHelper.isAllowFinish(host)).toBeFalse();

    host.allowFinishDnfRemaining = 12;
    host.raceState = RaceState.PAUSED;
    expect(RacedayTimerLayoutHelper.isAllowFinish(host)).toBeFalse();

    host.raceState = RaceState.HEAT_OVER;
    expect(RacedayTimerLayoutHelper.isAllowFinish(host)).toBeFalse();
  });
});
