import { Role } from "@app/models/role";
import { RaceState } from "@app/proto/antigravity";

import { RacedayRaceStatusHelper } from "./raceday-race-status.helper";

describe("RacedayRaceStatusHelper", () => {
  let host: any;
  let sysState: { canManualRestart?: boolean } | null;

  beforeEach(() => {
    sysState = { canManualRestart: true };
    host = {
      raceState: RaceState.NOT_STARTED,
      authService: { currentRole: Role.DIRECTOR },
      dataService: {
        getSystemStateValue: () => sysState,
      },
    };
  });

  describe("isRestartHeatDisabled", () => {
    it("should be enabled whenever the heat is stopped (NOT_STARTED, PAUSED, HEAT_OVER, UNKNOWN_STATE)", () => {
      for (const s of [
        RaceState.NOT_STARTED,
        RaceState.PAUSED,
        RaceState.HEAT_OVER,
        RaceState.UNKNOWN_STATE,
      ]) {
        host.raceState = s;
        expect(RacedayRaceStatusHelper.isRestartHeatDisabled(host))
          .withContext(
            `Expected Restart Heat enabled for state ${RaceState[s]}`,
          )
          .toBeFalse();
      }
    });

    it("should be disabled while counting down, actively racing, or when race is over", () => {
      for (const s of [
        RaceState.STARTING,
        RaceState.RACING,
        RaceState.RACING_YELLOW,
        RaceState.RACING_YELLOW_RESTART,
        RaceState.RACE_OVER,
      ]) {
        host.raceState = s;
        expect(RacedayRaceStatusHelper.isRestartHeatDisabled(host))
          .withContext(
            `Expected Restart Heat disabled for state ${RaceState[s]}`,
          )
          .toBeTrue();
      }
    });

    it("should be disabled for VIEWER role in all states", () => {
      host.authService.currentRole = Role.VIEWER;
      for (const s of [
        RaceState.NOT_STARTED,
        RaceState.PAUSED,
        RaceState.HEAT_OVER,
      ]) {
        host.raceState = s;
        expect(RacedayRaceStatusHelper.isRestartHeatDisabled(host)).toBeTrue();
      }
    });

    it("should be disabled when track interface forbids manual restart", () => {
      sysState = { canManualRestart: false };
      for (const s of [
        RaceState.NOT_STARTED,
        RaceState.PAUSED,
        RaceState.HEAT_OVER,
      ]) {
        host.raceState = s;
        expect(RacedayRaceStatusHelper.isRestartHeatDisabled(host)).toBeTrue();
      }
    });
  });
});
