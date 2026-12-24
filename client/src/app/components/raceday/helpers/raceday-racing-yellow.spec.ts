import { of, throwError } from "rxjs";
import { RaceState } from "@app/proto/antigravity";

import { RacedayActionsMenuHelper } from "./raceday-actions-menu.helper";
import { RacedayRaceLifecycleHelper } from "./raceday-race-lifecycle.helper";
import { RacedaySubscriptionsHelper } from "./raceday-subscriptions.helper";

describe("Racing Yellow on Race Day (#1260)", () => {
  function lifecycleHost(state: RaceState): any {
    return {
      raceState: state,
      logger: { debug: () => {} },
      cdr: { markForCheck: () => {} },
      isDestroyed: false,
      handleRacingState: jasmine.createSpy("handleRacingState"),
      playRaceSound: jasmine.createSpy("playRaceSound"),
      resetRaceAudioTracking: () => {},
      audioService: { reset: () => {} },
    };
  }

  it("does not treat the end of a caution as a new start", () => {
    const host = lifecycleHost(RaceState.RACING);
    RacedayRaceLifecycleHelper.handleRaceStateChange(
      host,
      RaceState.RACING_YELLOW,
    );
    RacedayRaceLifecycleHelper.handleRaceStateChange(host, RaceState.RACING);
    expect(host.handleRacingState).not.toHaveBeenCalled();
  });

  it("does not treat the end of the countdown to green as a new start", () => {
    const host = lifecycleHost(RaceState.RACING);
    RacedayRaceLifecycleHelper.handleRaceStateChange(
      host,
      RaceState.RACING_YELLOW_RESTART,
    );
    RacedayRaceLifecycleHelper.handleRaceStateChange(host, RaceState.RACING);
    expect(host.handleRacingState).not.toHaveBeenCalled();
  });

  it("keeps the seconds to green only during the countdown", () => {
    const host: any = {
      raceState: RaceState.RACING_YELLOW_RESTART,
      previousAutoStartRemaining: 0,
      previousAutoAdvanceRemaining: 0,
      playedAutoStart: new Set(),
      playedAutoStartElapsed: new Set(),
      playedAutoAdvance: new Set(),
      playedAutoAdvanceElapsed: new Set(),
    };
    RacedaySubscriptionsHelper.updateAutoStartAndAdvance(host, {
      racingYellowRestartRemaining: 2.4,
    });
    expect(host.racingYellowRestartRemaining).toBe(2.4);
    expect(host.autoStartRemaining).toBe(0);

    host.raceState = RaceState.RACING;
    RacedaySubscriptionsHelper.updateAutoStartAndAdvance(host, {
      racingYellowRestartRemaining: 2.4,
    });
    expect(host.racingYellowRestartRemaining).toBe(0);
  });

  it("tracks allowFinishDnfRemaining during racing and clears it outside racing/paused", () => {
    const host: any = {
      raceState: RaceState.RACING,
      previousAutoStartRemaining: 0,
      previousAutoAdvanceRemaining: 0,
      playedAutoStart: new Set(),
      playedAutoStartElapsed: new Set(),
      playedAutoAdvance: new Set(),
      playedAutoAdvanceElapsed: new Set(),
    };
    RacedaySubscriptionsHelper.updateAutoStartAndAdvance(host, {
      allowFinishDnfRemaining: 14.2,
    });
    expect(host.allowFinishDnfRemaining).toBe(14.2);

    host.raceState = RaceState.HEAT_OVER;
    RacedaySubscriptionsHelper.updateAutoStartAndAdvance(host, {
      allowFinishDnfRemaining: 14.2,
    });
    expect(host.allowFinishDnfRemaining).toBe(0);
  });

  it("properly sets autoAdvanceRemaining to 0 when raceTime.autoAdvanceRemaining is 0 even if host.race has auto_advance_remaining_seconds", () => {
    const host: any = {
      raceState: RaceState.HEAT_OVER,
      race: { auto_advance_remaining_seconds: 60 },
      previousAutoStartRemaining: 0,
      previousAutoAdvanceRemaining: 0,
      playedAutoStart: new Set(),
      playedAutoStartElapsed: new Set(),
      playedAutoAdvance: new Set(),
      playedAutoAdvanceElapsed: new Set(),
    };
    RacedaySubscriptionsHelper.updateAutoStartAndAdvance(host, {
      autoAdvanceRemaining: 0,
    });
    expect(host.autoAdvanceRemaining).toBe(0);
  });

  it("properly sets autoStartRemaining to 0 when raceTime.autoStartRemaining is 0 even if host.race has auto_start_remaining_seconds", () => {
    const host: any = {
      raceState: RaceState.NOT_STARTED,
      race: { auto_start_remaining_seconds: 30 },
      previousAutoStartRemaining: 0,
      previousAutoAdvanceRemaining: 0,
      playedAutoStart: new Set(),
      playedAutoStartElapsed: new Set(),
      playedAutoAdvance: new Set(),
      playedAutoAdvanceElapsed: new Set(),
    };
    RacedaySubscriptionsHelper.updateAutoStartAndAdvance(host, {
      autoStartRemaining: 0,
    });
    expect(host.autoStartRemaining).toBe(0);
  });

  it("still runs the start for a normal STARTING to RACING change", () => {
    const host = lifecycleHost(RaceState.STARTING);
    RacedayRaceLifecycleHelper.handleRaceStateChange(host, RaceState.RACING);
    expect(host.handleRacingState).toHaveBeenCalledWith(RaceState.STARTING);
  });

  function actionHost(autoStartRemaining: number): any {
    return {
      autoStartRemaining,
      autoAdvanceRemaining: 0,
      logger: { debug: () => {}, error: () => {} },
      dataService: {
        abortTimers: jasmine.createSpy("abortTimers").and.returnValue(of(true)),
        pauseRace: jasmine.createSpy("pauseRace").and.returnValue(of(true)),
      },
    };
  }

  it("makes Track Call stop the auto timers like Pause does", () => {
    const host = actionHost(5);
    RacedayActionsMenuHelper.executePauseOrAbort(host, "TRACK_CALL");
    expect(host.dataService.abortTimers).toHaveBeenCalled();
    expect(host.dataService.pauseRace).not.toHaveBeenCalled();
    expect(host.autoStartRemaining).toBe(0);
  });

  it("sends a track call when no auto timer is running", () => {
    const host = actionHost(0);
    RacedayActionsMenuHelper.executePauseOrAbort(host, "TRACK_CALL");
    expect(host.dataService.pauseRace).toHaveBeenCalledWith(true);
    expect(host.dataService.abortTimers).not.toHaveBeenCalled();
  });

  it("optimistically pauses race and updates timer when PAUSE is called during RACING", () => {
    const host = actionHost(0);
    host.raceState = RaceState.RACING;
    host.handleRaceStateChange = jasmine.createSpy("handleRaceStateChange");
    host.raceTimeService = {
      handleRaceStateChange: jasmine.createSpy("raceTimeChange"),
    };
    host.raceFlagService = {
      handleRaceStateChange: jasmine.createSpy("raceFlagChange"),
    };

    RacedayActionsMenuHelper.executePauseOrAbort(host, "PAUSE");

    expect(host.handleRaceStateChange).toHaveBeenCalledWith(RaceState.PAUSED);
    expect(host.raceTimeService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.PAUSED,
    );
    expect(host.raceFlagService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.PAUSED,
    );
    expect(host.dataService.pauseRace).toHaveBeenCalled();
  });

  it("optimistically sets RACING_YELLOW when TRACK_CALL is called with racing yellow enabled", () => {
    const host = actionHost(0);
    host.raceState = RaceState.RACING;
    host.race = { racing_yellow_enabled: true };
    host.handleRaceStateChange = jasmine.createSpy("handleRaceStateChange");
    host.raceTimeService = {
      handleRaceStateChange: jasmine.createSpy("raceTimeChange"),
    };
    host.raceFlagService = {
      handleRaceStateChange: jasmine.createSpy("raceFlagChange"),
    };

    RacedayActionsMenuHelper.executePauseOrAbort(host, "TRACK_CALL");

    expect(host.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.RACING_YELLOW,
    );
    expect(host.raceTimeService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.RACING_YELLOW,
    );
    expect(host.raceFlagService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.RACING_YELLOW,
    );
  });

  it("reverts optimistic pause back to RACING if server command fails", () => {
    const host = actionHost(0);
    host.raceState = RaceState.RACING;
    host.handleRaceStateChange = jasmine
      .createSpy("handleRaceStateChange")
      .and.callFake((st: RaceState) => {
        host.raceState = st;
      });
    host.raceTimeService = {
      handleRaceStateChange: jasmine.createSpy("raceTimeChange"),
    };
    host.raceFlagService = {
      handleRaceStateChange: jasmine.createSpy("raceFlagChange"),
    };
    host.dataService.pauseRace = jasmine
      .createSpy("pauseRace")
      .and.returnValue(throwError(() => new Error("Network error")));

    RacedayActionsMenuHelper.executePauseOrAbort(host, "PAUSE");

    expect(host.handleRaceStateChange).toHaveBeenCalledWith(RaceState.PAUSED);
    expect(host.handleRaceStateChange).toHaveBeenCalledWith(RaceState.RACING);
    expect(host.raceTimeService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.RACING,
    );
    expect(host.raceFlagService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.RACING,
    );
  });

  it("optimistically pauses race and updates timer when PAUSE is called during STARTING", () => {
    const host = actionHost(0);
    host.raceState = RaceState.STARTING;
    host.handleRaceStateChange = jasmine.createSpy("handleRaceStateChange");
    host.raceTimeService = {
      handleRaceStateChange: jasmine.createSpy("raceTimeChange"),
    };
    host.raceFlagService = {
      handleRaceStateChange: jasmine.createSpy("raceFlagChange"),
    };
    host.cdr = {
      detectChanges: jasmine.createSpy("detectChanges"),
      markForCheck: jasmine.createSpy("markForCheck"),
    };

    RacedayActionsMenuHelper.executePauseOrAbort(host, "PAUSE");

    expect(host.handleRaceStateChange).toHaveBeenCalledWith(RaceState.PAUSED);
    expect(host.raceTimeService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.PAUSED,
    );
    expect(host.raceFlagService.handleRaceStateChange).toHaveBeenCalledWith(
      RaceState.PAUSED,
    );
    expect(host.cdr.markForCheck).toHaveBeenCalled();
  });

  it("clears raceTimeService timers on ABORT_TIMERS", () => {
    const host = actionHost(5);
    host.raceTimeService = {
      autoStartRemaining: 5,
      autoAdvanceRemaining: 5,
    };
    host.cdr = {
      markForCheck: jasmine.createSpy("markForCheck"),
    };

    RacedayActionsMenuHelper.executePauseOrAbort(host, "TRACK_CALL");

    expect(host.autoStartRemaining).toBe(0);
    expect(host.autoAdvanceRemaining).toBe(0);
    expect(host.raceTimeService.autoStartRemaining).toBe(0);
    expect(host.raceTimeService.autoAdvanceRemaining).toBe(0);
  });
});
