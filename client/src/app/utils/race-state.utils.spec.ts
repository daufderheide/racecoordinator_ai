import { RaceState } from "@app/proto/antigravity";

import { isRacingState, isRacingYellowState } from "./race-state.utils";

describe("isRacingState", () => {
  it("counts Racing and Racing Yellow as racing", () => {
    expect(isRacingState(RaceState.RACING)).toBeTrue();
    expect(isRacingState(RaceState.RACING_YELLOW)).toBeTrue();
    expect(isRacingState(RaceState.RACING_YELLOW_RESTART)).toBeTrue();
  });

  it("counts the caution and its countdown to green as Racing Yellow", () => {
    expect(isRacingYellowState(RaceState.RACING_YELLOW)).toBeTrue();
    expect(isRacingYellowState(RaceState.RACING_YELLOW_RESTART)).toBeTrue();
    expect(isRacingYellowState(RaceState.RACING)).toBeFalse();
    expect(isRacingYellowState(RaceState.STARTING)).toBeFalse();
    expect(isRacingYellowState(undefined)).toBeFalse();
  });

  it("does not count other states", () => {
    for (const s of [
      RaceState.UNKNOWN_STATE,
      RaceState.NOT_STARTED,
      RaceState.STARTING,
      RaceState.PAUSED,
      RaceState.HEAT_OVER,
      RaceState.RACE_OVER,
      undefined,
      null,
    ]) {
      expect(isRacingState(s)).toBeFalse();
    }
  });
});
