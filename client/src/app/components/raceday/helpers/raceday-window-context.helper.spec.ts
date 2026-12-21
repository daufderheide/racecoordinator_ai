import { fakeAsync, tick } from "@angular/core/testing";
import { BehaviorSubject, of, Subject } from "rxjs";
import { RaceState } from "@app/proto/antigravity";

import {
  DEFAULT_WINDOW_LAYOUT_IDS,
  RacedayWindowContextHelper,
} from "./raceday-window-context.helper";

describe("RacedayWindowContextHelper", () => {
  it("should resolve default window layout IDs for each built-in window role", () => {
    expect(
      RacedayWindowContextHelper.resolveWindowLayoutId("heat-results"),
    ).toBe(DEFAULT_WINDOW_LAYOUT_IDS["heat-results"]);
    expect(
      RacedayWindowContextHelper.resolveWindowLayoutId("race-results"),
    ).toBe(DEFAULT_WINDOW_LAYOUT_IDS["race-results"]);
    expect(
      RacedayWindowContextHelper.resolveWindowLayoutId("elo-rankings"),
    ).toBe(DEFAULT_WINDOW_LAYOUT_IDS["elo-rankings"]);
    expect(Object.keys(DEFAULT_WINDOW_LAYOUT_IDS).length).toBe(6);
  });

  it("should apply route data and query parameters to host context", () => {
    const host: any = {
      ...RacedayWindowContextHelper.createInitialState(),
    };

    RacedayWindowContextHelper.applyRouteContext(
      host,
      { windowRole: "elo-rankings" },
      { scope: "team", filter: "active", driverKey: "d1", heat: "2" },
    );

    expect(host.windowRole).toBe("elo-rankings");
    expect(host.eloScope).toBe("team");
    expect(host.eloViewFilter).toBe("active");
    expect(host.selectedEloDriverKey).toBe("d1");
    expect(host.selectedHeatIndex).toBe(2);
    expect(host.isReviewingPastRace).toBeFalse();

    RacedayWindowContextHelper.applyRouteContext(
      host,
      { windowRole: "race-results" },
      { seasonId: "s1", raceId: "r1" },
    );
    expect(host.windowRole).toBe("race-results");
    expect(host.reviewSeasonId).toBe("s1");
    expect(host.reviewRaceId).toBe("r1");
    expect(host.isReviewingPastRace).toBeTrue();
  });

  it("should clamp selected heat index and clear elo driver selection on scope change", () => {
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const host: any = {
      ...RacedayWindowContextHelper.createInitialState(),
      heats: [{ objectId: "h1" }, { objectId: "h2" }, { objectId: "h3" }],
      currentHeat: { objectId: "h2" },
      cdr,
    };

    RacedayWindowContextHelper.syncDefaultSelectedHeatIndex(host);
    expect(host.selectedHeatIndex).toBe(1);

    RacedayWindowContextHelper.setSelectedHeatIndex(host, 99);
    expect(host.selectedHeatIndex).toBe(2);

    RacedayWindowContextHelper.setSelectedEloDriverKey(host, "driver_1");
    expect(host.selectedEloDriverKey).toBe("driver_1");

    RacedayWindowContextHelper.setEloScope(host, "team");
    expect(host.eloScope).toBe("team");
    expect(host.selectedEloDriverKey).toBe("");

    RacedayWindowContextHelper.setEloViewFilter(host, "season");
    expect(host.eloViewFilter).toBe("season");
    expect(cdr.markForCheck).toHaveBeenCalled();
  });

  it("should compute window context label values cleanly", () => {
    const host: any = {
      ...RacedayWindowContextHelper.createInitialState(),
      heats: [{}, {}, {}],
      selectedHeatIndex: 1,
      seasonData: { drops: 2, races: [{}, {}] },
      predictionRecord: {
        pre_race: { completed_laps: 12 },
        realtime_snapshots: [],
      },
      evaluationRecord: {
        brier_score: 0.125,
        rank_mae: 0.25,
        lap_projection_mae: 0.354,
        driver_evaluations: [
          { projected_rank: 1, actual_rank: 1 },
          { projected_rank: 2, actual_rank: 3 },
        ],
      },
      activeDriverId: "d1",
      participants: [
        {
          objectId: "d1",
          rank: 1,
          totalLaps: 20,
          bestLapTime: 4.123,
          driver: { entity_id: "d1", nickname: "Flash" },
        },
      ],
      eloRatingsData: {
        rankings: [
          { name: "Alice", live_rating: 1580.4, live_delta: 4.2 },
          { name: "Bob", live_rating: 1564.8, live_delta: 24.8 },
        ],
        k_factor: 32,
      },
    };

    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "seasonDrops",
      ),
    ).toBe("2");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "predictionConfidence",
      ),
    ).toBe("12");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "predictionExactRate",
      ),
    ).toBe("50.0%");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "driverResultsName",
      ),
    ).toBe("Flash");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "driverResultsBestLap",
      ),
    ).toBe("4.123");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "driverResultsLapCount",
      ),
    ).toBe("20");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "heatResultsTitle",
      ),
    ).toBe("HEAT 2 RESULTS");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "eloSummaryTopRanked",
      ),
    ).toBe("Alice · 1580.4");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "eloSummaryTopGainer",
      ),
    ).toBe("Bob · +24.8");
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "eloSummaryCommunity",
      ),
    ).toBe("K=32");
    host.race = { start_time_millis: 1735689600000 };
    expect(
      RacedayWindowContextHelper.getWindowContextLabelValue(
        host,
        "raceStartTime",
      ),
    ).toMatch(/^\(.+\)$/);
  });

  it("should bump lapToken on live race, lap, standings, heat, and socket events", () => {
    const laps$ = new Subject<any>();
    const standingsUpdate$ = new Subject<any>();
    const overallStandingsUpdate$ = new Subject<any>();
    const raceState$ = new Subject<any>();
    const selectedRace$ = new Subject<any>();
    const heats$ = new Subject<any>();
    const socketConnected$ = new Subject<boolean>();
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const host: any = {
      lapToken: 0,
      subscriptions: [],
      cdr,
      raceConnectionService: {
        laps$,
        standingsUpdate$,
        overallStandingsUpdate$,
        raceState$,
      },
      raceService: { selectedRace$, heats$ },
      dataService: { socketConnected$ },
    };

    RacedayWindowContextHelper.subscribeToGraphRefresh(host);

    laps$.next({});
    standingsUpdate$.next({});
    overallStandingsUpdate$.next({});
    raceState$.next(1);
    selectedRace$.next({});
    heats$.next([]);
    socketConnected$.next(false);
    expect(host.lapToken).toBe(6);

    socketConnected$.next(true);
    expect(host.lapToken).toBe(7);
    expect(cdr.markForCheck).toHaveBeenCalledTimes(7);

    host.subscriptions.forEach((s: any) => s.unsubscribe());
  });

  it("should load prediction data using current race fallback and demo flag, and refresh on race events", () => {
    const laps$ = new Subject<any>();
    const raceState$ = new Subject<any>();
    const selectedRace$ = new Subject<any>();
    const socketConnected$ = new Subject<boolean>();
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const predictionService = {
      getRacePredictions: jasmine
        .createSpy("getRacePredictions")
        .and.returnValue({
          subscribe: ({ next }: any) =>
            next({ pre_race: { projected_standings: [] } }),
        }),
      getPredictionEvaluation: jasmine
        .createSpy("getPredictionEvaluation")
        .and.returnValue({
          subscribe: ({ next }: any) => next(null),
        }),
    };
    const host: any = {
      windowRole: "prediction-results",
      lapToken: 0,
      subscriptions: [],
      cdr,
      predictionService,
      race: { practice: true },
      raceConnectionService: { laps$, raceState$ },
      raceService: { selectedRace$ },
      dataService: { socketConnected$ },
    };

    RacedayWindowContextHelper.ensurePredictionDataLoaded(host);
    expect(predictionService.getRacePredictions).toHaveBeenCalledWith(
      "current",
      true,
    );

    RacedayWindowContextHelper.subscribeToGraphRefresh(host);
    host.race = { entity_id: "r_123", practice: false };
    selectedRace$.next(host.race);
    expect(predictionService.getRacePredictions).toHaveBeenCalledWith(
      "r_123",
      false,
    );

    host.subscriptions.forEach((s: any) => s.unsubscribe());
  });

  it("should resolve canonical driver ID and preserve past race query params in openDriverResults", () => {
    const router = jasmine.createSpyObj("Router", ["navigate"]);
    const host: any = {
      router,
      participants: [{ objectId: "rp_1", driver: { entity_id: "driver_42" } }],
      heats: [],
      isReviewingPastRace: true,
      reviewSeasonId: "s1",
      reviewRaceId: "r9",
    };

    RacedayWindowContextHelper.openDriverResults(host, "rp_1");
    expect(router.navigate).toHaveBeenCalledWith(
      ["/driver-results", "driver_42"],
      { queryParams: { seasonId: "s1", raceId: "r9" } },
    );
  });

  it("should load overall vs race-scoped ELO data and refresh on elo-rankings events", () => {
    const selectedRace$ = new Subject<any>();
    const raceState$ = new Subject<any>();
    const currentHeat$ = new Subject<any>();
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const getLiveRatings = jasmine.createSpy("getLiveRatings").and.returnValue({
      subscribe: ({ next }: any) =>
        next({
          active_race: true,
          race_id: "r_elo_1",
          rankings: [{ id: "d1" }, { id: "d2" }],
        }),
    });
    const host: any = {
      ...RacedayWindowContextHelper.createInitialState(),
      windowRole: "elo-rankings",
      subscriptions: [],
      cdr,
      eloRankingsService: { getLiveRatings },
      race: { entity_id: "r_elo_1" },
      raceService: { selectedRace$, currentHeat$ },
      raceConnectionService: { raceState$ },
    };

    RacedayWindowContextHelper.ensureEloDataLoaded(host);
    expect(getLiveRatings).toHaveBeenCalledWith(undefined, undefined);
    expect(host.cachedOverallAllCount).toBe(2);

    RacedayWindowContextHelper.setEloRatingScope(host, "race");
    expect(getLiveRatings).toHaveBeenCalledWith(undefined, "r_elo_1");
    expect(host.cachedRaceAllCount).toBe(2);

    RacedayWindowContextHelper.subscribeToGraphRefresh(host);
    getLiveRatings.calls.reset();
    selectedRace$.next({});
    expect(getLiveRatings).toHaveBeenCalledTimes(1);

    host.race = { entity_id: "r_elo_1", is_demo: true };
    RacedayWindowContextHelper.ensureEloDataLoaded(host, true);
    expect(getLiveRatings).toHaveBeenCalledWith(true, "r_elo_1");

    host.subscriptions.forEach((s: any) => s.unsubscribe());
  });

  it("should load season data via id query param, race season_id, or fallback getSeasons and refresh on season-results events", () => {
    const selectedRace$ = new Subject<any>();
    const heats$ = new Subject<any>();
    const raceState$ = new Subject<any>();
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const getLiveSeasonStandings = jasmine
      .createSpy("getLiveSeasonStandings")
      .and.callFake((id: string) => ({
        subscribe: ({ next }: any) =>
          next({
            season: {
              entity_id: id,
              name: "Sample Season",
              drops: 2,
              races: [{ race_id: "r1", race_name: "Race 1", timestamp: 100 }],
            },
            standings: [{ driver_id: "d1", net_points: 25 }],
          }),
      }));
    const getSeasons = jasmine.createSpy("getSeasons").and.returnValue({
      subscribe: ({ next }: any) => next([{ entity_id: "s_fallback" }]),
    });

    const host: any = {
      ...RacedayWindowContextHelper.createInitialState(),
      windowRole: "season-results",
      subscriptions: [],
      cdr,
      dataService: { getLiveSeasonStandings, getSeasons },
      raceService: { selectedRace$, heats$ },
      raceConnectionService: { raceState$ },
    };

    RacedayWindowContextHelper.ensureSeasonDataLoaded(host);
    expect(getSeasons).toHaveBeenCalledTimes(1);
    expect(getLiveSeasonStandings).toHaveBeenCalledWith("s_fallback");
    expect(host.seasonData?.races?.length).toBe(1);

    RacedayWindowContextHelper.applyRouteContext(host, undefined, {
      id: "s_param",
    });
    expect(host.reviewSeasonId).toBe("s_param");
    RacedayWindowContextHelper.ensureSeasonDataLoaded(host);
    expect(getLiveSeasonStandings).toHaveBeenCalledWith("s_param");

    RacedayWindowContextHelper.subscribeToGraphRefresh(host);
    getLiveSeasonStandings.calls.reset();
    selectedRace$.next({});
    expect(getLiveSeasonStandings).toHaveBeenCalledWith("s_param");

    host.subscriptions.forEach((s: any) => s.unsubscribe());
  });

  it("should refresh prediction data when participants$ changes", () => {
    const selectedRace$ = new Subject<any>();
    const participants$ = new BehaviorSubject<any[]>([
      { objectId: "p1", driver: { entity_id: "d1" } },
    ]);
    const laps$ = new Subject<any>();
    const raceState$ = new Subject<any>();
    const socketConnected$ = new Subject<boolean>();
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const predictionService = {
      getRacePredictions: jasmine
        .createSpy("getRacePredictions")
        .and.returnValue({
          subscribe: ({ next }: any) =>
            next({ pre_race: { projected_standings: [] } }),
        }),
      getPredictionEvaluation: jasmine
        .createSpy("getPredictionEvaluation")
        .and.returnValue({
          subscribe: ({ next }: any) => next(null),
        }),
    };
    const host: any = {
      windowRole: "prediction-results",
      lapToken: 0,
      subscriptions: [],
      cdr,
      predictionService,
      race: { entity_id: "r_team", practice: false },
      raceConnectionService: { laps$, raceState$ },
      raceService: { selectedRace$, participants$ },
      dataService: { socketConnected$ },
    };

    RacedayWindowContextHelper.subscribeToGraphRefresh(host);
    expect(predictionService.getRacePredictions).not.toHaveBeenCalled();

    participants$.next([
      {
        objectId: "p_team",
        driver: { entity_id: "t_team1" },
        team: { entity_id: "team1", name: "The Boys" },
      },
    ]);
    expect(predictionService.getRacePredictions).toHaveBeenCalledWith(
      "r_team",
      false,
    );

    host.subscriptions.forEach((s: any) => s.unsubscribe());
  });

  it("should auto-poll post-race evaluation on RACE_OVER for prediction layouts without windowRole and stop once loaded", fakeAsync(() => {
    const raceState$ = new Subject<any>();
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    let evalCallCount = 0;
    let evalAvailable = false;
    const predictionService = {
      getRacePredictions: jasmine
        .createSpy("getRacePredictions")
        .and.callFake(() => of({ pre_race: { projected_standings: [] } })),
      getPredictionEvaluation: jasmine
        .createSpy("getPredictionEvaluation")
        .and.callFake(() => {
          evalCallCount++;
          return evalAvailable
            ? of({
                race_id: "r_post",
                brier_score: 0.05,
                rank_mae: 0.25,
                lap_projection_mae: 0.8,
                driver_evaluations: [],
              })
            : of(null);
        }),
    };
    const host: any = {
      ...RacedayWindowContextHelper.createInitialState(),
      // Opened via ?layoutId=... with no windowRole set
      windowRole: undefined,
      layout: {
        widgets: [{ id: "w-pr-table", widgetType: "prediction-table" }],
      },
      subscriptions: [],
      cdr,
      predictionService,
      race: { entity_id: "r_post", practice: false },
      raceConnectionService: { raceState$ },
    };

    RacedayWindowContextHelper.subscribeToGraphRefresh(host);
    raceState$.next(RaceState.RACE_OVER);

    // Immediate attempt returns null (#1)
    expect(evalCallCount).toBe(1);
    expect(host.evaluationRecord).toBeNull();

    // First poll at 250ms returns null (#2)
    tick(250);
    expect(evalCallCount).toBe(2);
    expect(host.evaluationRecord).toBeNull();

    // Second poll at +500ms returns evaluation record (#3)
    evalAvailable = true;
    tick(500);
    expect(evalCallCount).toBe(3);
    expect(host.evaluationRecord?.brier_score).toBe(0.05);
    expect(cdr.markForCheck).toHaveBeenCalled();

    // Polling stops once evaluationRecord is loaded
    tick(2000);
    expect(evalCallCount).toBe(3);

    // Starting a new race clears old evaluationRecord
    evalAvailable = false;
    raceState$.next(RaceState.NOT_STARTED);
    expect(host.evaluationRecord).toBeNull();

    host.subscriptions.forEach((s: any) => s.unsubscribe());
  }));

  it("should gate window data visibility until translations and initial role data settle or safety timer elapses", fakeAsync(() => {
    const cdr = jasmine.createSpyObj("ChangeDetectorRef", ["markForCheck"]);
    const eloResponse$ = new Subject<any>();
    const eloHost: any = {
      windowRole: "elo-rankings",
      _translationsReady: false,
      eloRatingsData: null,
      eloRankingsService: {
        getLiveRatings: jasmine
          .createSpy("getLiveRatings")
          .and.returnValue(eloResponse$.asObservable()),
      },
      translationService: {
        getTranslationsLoaded: () => of(true),
      },
      cdr,
    };

    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(eloHost),
    ).toBeTrue();
    eloHost._translationsReady = true;
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(eloHost),
    ).toBeTrue();

    RacedayWindowContextHelper.ensureEloDataLoaded(eloHost, true);
    eloResponse$.next({ rankings: [], active_race: false });
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(eloHost),
    ).toBeFalse();

    // Heat results waits for race or IDLE systemState or safety timer
    const heatHost: any = {
      windowRole: "heat-results",
      _translationsReady: true,
      race: undefined,
      cdr,
    };
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(heatHost),
    ).toBeTrue();
    RacedayWindowContextHelper.startInitialDataSafetyTimer(heatHost, 1200);
    tick(1199);
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(heatHost),
    ).toBeTrue();
    tick(1);
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(heatHost),
    ).toBeFalse();
    RacedayWindowContextHelper.clearInitialDataSafetyTimer(heatHost);

    // System state IDLE also unblocks heat-results immediately
    const idleSysState$ = new Subject<any>();
    const idleHeatHost: any = {
      windowRole: "race-results",
      _translationsReady: true,
      race: undefined,
      subscriptions: [],
      dataService: { getSystemState: () => idleSysState$.asObservable() },
      cdr,
    };
    RacedayWindowContextHelper.subscribeToGraphRefresh(idleHeatHost);
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(idleHeatHost),
    ).toBeTrue();
    idleSysState$.next({ resourceLockState: "IDLE" });
    expect(
      RacedayWindowContextHelper.isWaitingForWindowData(idleHeatHost),
    ).toBeFalse();
    idleHeatHost.subscriptions.forEach((s: any) => s.unsubscribe());
  }));
});
