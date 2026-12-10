import { CommonModule } from "@angular/common";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { Router } from "@angular/router";
import { BehaviorSubject, of, Subject } from "rxjs";
import { RaceState } from "@app/proto/antigravity";
import {
  EloRankingsService,
  LiveRatingsResponse,
} from "@app/services/elo-rankings.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";

import { DefaultEloRankingsComponent } from "./default-elo-rankings.component";

describe("DefaultEloRankingsComponent", () => {
  let component: DefaultEloRankingsComponent;
  let fixture: ComponentFixture<DefaultEloRankingsComponent>;
  let raceStateSubject: BehaviorSubject<RaceState>;
  let overallStandingsSubject: Subject<any>;
  let currentHeatSubject: Subject<any>;
  let selectedRaceSubject: Subject<any>;

  const mockTranslationService = {
    translate: (key: string, params?: any) => {
      if (params) {
        return `${key}:${JSON.stringify(params)}`;
      }
      return key;
    },
  };

  const mockRaceService = {
    getRace: () => ({ entity_id: "race_1", name: "Test Race", is_demo: false }),
    currentHeat$: undefined as any,
    selectedRace$: undefined as any,
  };

  let mockEloRankingsService: {
    getLiveRatings: jasmine.Spy;
  };
  let mockHelpLinkService: {
    openHelp: jasmine.Spy;
  };
  let mockRouter: {
    navigate: jasmine.Spy;
  };
  let mockRaceConnectionService: any;

  const createMockResponse = (
    overrides: Partial<LiveRatingsResponse> = {},
  ): LiveRatingsResponse => ({
    active_race: true,
    race_id: "race_1",
    race_name: "Grand Prix",
    race_state: "RACING",
    is_demo: false,
    counts_for_rankings: true,
    has_started: true,
    k_factor: 32,
    start_rating: 1500,
    provisional_races: 5,
    provisional_multiplier: 2,
    rankings: [
      {
        kind: "driver",
        id: "d1",
        name: "Alice",
        pre_race_position: 2,
        live_position: 1,
        pre_race_rating: 1500,
        live_rating: 1516,
        live_delta: 16,
        races: 6,
        wins: 2,
        last_change: 5.5,
        last_raced: 1000,
        provisional: false,
        in_current_race: true,
        group: 0,
        race_rank: 1,
        race_status: "FINISHED",
        heats_raced: 2,
        total_heats: 2,
        max_gain: 16,
        max_loss: -16,
        expected_rank: 1.5,
        matchups: [
          {
            opponent_id: "d2",
            opponent_name: "Bob",
            opponent_kind: "driver",
            opponent_rating: 1500,
            opponent_race_rank: 2,
            opponent_status: "RACING",
            win_probability: 0.5,
            gain_on_win: 16,
            loss_on_loss: -16,
            draw_delta: 0,
            live_delta: 16,
            outcome: "AHEAD",
          },
        ],
      },
      {
        kind: "driver",
        id: "d2",
        name: "Bob",
        pre_race_position: 1,
        live_position: 2,
        pre_race_rating: 1510,
        live_rating: 1494,
        live_delta: -16,
        races: 3,
        wins: 1,
        last_change: 10,
        last_raced: 900,
        provisional: true,
        in_current_race: true,
        group: 0,
        race_rank: 2,
        race_status: "RACING",
        heats_raced: 1,
        total_heats: 2,
        max_gain: 15.5,
        max_loss: -16.5,
        expected_rank: 1.4,
        matchups: [
          {
            opponent_id: "d1",
            opponent_name: "Alice",
            opponent_kind: "driver",
            opponent_rating: 1500,
            opponent_race_rank: 1,
            opponent_status: "FINISHED",
            win_probability: 0.5,
            gain_on_win: 15.5,
            loss_on_loss: -16.5,
            draw_delta: 0,
            live_delta: -16,
            outcome: "BEHIND",
          },
        ],
      },
      {
        kind: "driver",
        id: "d3",
        name: "Charlie",
        pre_race_position: 3,
        live_position: 3,
        pre_race_rating: 1470,
        live_rating: 1470,
        live_delta: 0,
        races: 8,
        wins: 1,
        last_change: -4.2,
        last_raced: 800,
        provisional: false,
        in_current_race: false,
        group: 0,
        race_rank: 0,
        race_status: "NOT_IN_RACE",
        heats_raced: 0,
        total_heats: 0,
        max_gain: 0,
        max_loss: 0,
        expected_rank: 0,
        matchups: [],
      },
    ],
    ...overrides,
  });

  beforeEach(async () => {
    raceStateSubject = new BehaviorSubject<RaceState>(RaceState.NOT_STARTED);
    overallStandingsSubject = new Subject<any>();
    currentHeatSubject = new Subject<any>();
    selectedRaceSubject = new Subject<any>();

    mockRaceService.currentHeat$ = currentHeatSubject.asObservable();
    mockRaceService.selectedRace$ = selectedRaceSubject.asObservable();

    mockRaceConnectionService = {
      raceState$: raceStateSubject.asObservable(),
      overallStandingsUpdate$: overallStandingsSubject.asObservable(),
      connect: jasmine.createSpy("connect"),
      disconnect: jasmine.createSpy("disconnect"),
    };

    mockEloRankingsService = {
      getLiveRatings: jasmine
        .createSpy("getLiveRatings")
        .and.returnValue(of(createMockResponse())),
    };

    mockHelpLinkService = {
      openHelp: jasmine.createSpy("openHelp"),
    };
    mockRouter = {
      navigate: jasmine.createSpy("navigate"),
    };

    await TestBed.configureTestingModule({
      imports: [DefaultEloRankingsComponent, CommonModule],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: EloRankingsService, useValue: mockEloRankingsService },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
        { provide: Router, useValue: mockRouter },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DefaultEloRankingsComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it("should create and connect to RaceConnectionService", () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(mockRaceConnectionService.connect).toHaveBeenCalled();
    expect(component.displayedRows.length).toBe(3);
  });

  it("should filter between all drivers and current race participants", () => {
    fixture.detectChanges();
    expect(component.displayedRows.length).toBe(3);

    component.setViewFilter("race");
    fixture.detectChanges();
    expect(component.displayedRows.length).toBe(2);
    expect(component.displayedRows.every((r) => r.in_current_race)).toBeTrue();
  });

  it("should expand and collapse head-to-head matchups on row click and expand-all", () => {
    fixture.detectChanges();
    const alice = component.displayedRows[0];
    expect(component.isExpanded(alice)).toBeFalse();

    component.toggleRow(alice);
    fixture.detectChanges();
    expect(component.isExpanded(alice)).toBeTrue();
    const drawer = fixture.debugElement.query(By.css(".matchups-drawer-row"));
    expect(drawer).toBeTruthy();
    expect(drawer.nativeElement.textContent).toContain("Bob");

    component.toggleExpandAll();
    expect(component.allExpanded).toBeTrue();
    component.toggleExpandAll();
    expect(component.allExpanded).toBeFalse();
  });

  it("should sort columns and update aria-sort attributes", () => {
    fixture.detectChanges();
    expect(component.getAriaSort("live_position")).toBe("ascending");
    expect(component.getAriaSort("name")).toBeNull();

    component.sortBy("name", "ELO_COL_DRIVER");
    fixture.detectChanges();
    expect(component.getAriaSort("name")).toBe("ascending");
    expect(component.getAriaSort("live_position")).toBeNull();
    expect(component.displayedRows.map((r) => r.name)).toEqual([
      "Alice",
      "Bob",
      "Charlie",
    ]);

    component.sortBy("name", "ELO_COL_DRIVER");
    fixture.detectChanges();
    expect(component.getAriaSort("name")).toBe("descending");
    expect(component.displayedRows.map((r) => r.name)).toEqual([
      "Charlie",
      "Bob",
      "Alice",
    ]);
  });

  it("should reload immediately when a driver finishes in currentHeat$ and pulse finished row", fakeAsync(() => {
    const initial = createMockResponse({
      rankings: [
        {
          ...createMockResponse().rankings[0],
          race_status: "RACING",
          live_delta: 0,
        },
        createMockResponse().rankings[1],
      ],
    });
    const afterFinish = createMockResponse();

    mockEloRankingsService.getLiveRatings.and.returnValue(of(initial));
    fixture.detectChanges();
    expect(
      component.isRecentlyFinished(component.displayedRows[0]),
    ).toBeFalse();

    // First heat emission sets baseline signature
    currentHeatSubject.next({
      heatDrivers: [
        { objectId: "p1", isFinished: false },
        { objectId: "p2", isFinished: false },
      ],
    });

    mockEloRankingsService.getLiveRatings.calls.reset();
    mockEloRankingsService.getLiveRatings.and.returnValue(of(afterFinish));

    // Driver finishes in heat -> immediate reload and recentlyFinished pulse
    currentHeatSubject.next({
      heatDrivers: [
        { objectId: "p1", isFinished: true },
        { objectId: "p2", isFinished: false },
      ],
    });
    expect(mockEloRankingsService.getLiveRatings).toHaveBeenCalledTimes(1);
    expect(component.isRecentlyFinished(component.displayedRows[0])).toBeTrue();

    tick(2600);
    expect(
      component.isRecentlyFinished(component.displayedRows[0]),
    ).toBeFalse();
  }));

  it("should show unranked notice when counts_for_rankings is false", () => {
    mockEloRankingsService.getLiveRatings.and.returnValue(
      of(createMockResponse({ counts_for_rankings: false })),
    );
    fixture.detectChanges();
    const banner = fixture.debugElement.query(By.css(".unranked-banner"));
    expect(banner).toBeTruthy();
  });

  it("should ask for the demo ranking during a demo race", () => {
    spyOn(mockRaceService, "getRace").and.returnValue({
      entity_id: "race_1",
      name: "Demo Race",
      is_demo: true,
    });
    fixture.detectChanges();
    expect(
      mockEloRankingsService.getLiveRatings.calls.mostRecent().args[0],
    ).toBe(true);
  });

  it("should ask for the real ranking during a real race", () => {
    spyOn(mockRaceService, "getRace").and.returnValue({
      entity_id: "race_1",
      name: "Real Race",
      is_demo: false,
    });
    fixture.detectChanges();
    expect(
      mockEloRankingsService.getLiveRatings.calls.mostRecent().args[0],
    ).toBe(false);
  });

  it("should clearly mark a demo ranking as demo data", () => {
    mockEloRankingsService.getLiveRatings.and.returnValue(
      of(createMockResponse({ is_demo: true })),
    );
    fixture.detectChanges();
    const banner = fixture.debugElement.query(By.css("#elo-demo-data-banner"));
    expect(banner.nativeElement.textContent).toContain("ELO_DEMO_DATA_NOTICE");
  });

  it("should not show the demo data banner for the real ranking", () => {
    fixture.detectChanges();
    expect(
      fixture.debugElement.query(By.css("#elo-demo-data-banner")),
    ).toBeNull();
  });

  it("should reload on debounced overallStandingsUpdate$", fakeAsync(() => {
    fixture.detectChanges();
    mockEloRankingsService.getLiveRatings.calls.reset();

    overallStandingsSubject.next({});
    overallStandingsSubject.next({});
    expect(mockEloRankingsService.getLiveRatings).not.toHaveBeenCalled();

    tick(300);
    expect(mockEloRankingsService.getLiveRatings).toHaveBeenCalledTimes(1);
  }));

  it("should open the Help Center article when the help button is clicked", () => {
    fixture.detectChanges();
    const helpBtn = fixture.debugElement.query(By.css(".help-btn"));
    expect(helpBtn).toBeTruthy();

    helpBtn.triggerEventHandler("click", null);
    expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith("elo-rankings");
  });

  it("should render all four scope/filter tabs when race is active and request raceId for race tabs", () => {
    const raceScopedResp = createMockResponse({
      scope_race_id: "race_1",
      rankings: [
        createMockResponse().rankings[0],
        createMockResponse().rankings[1],
      ],
    });

    fixture.detectChanges();
    const tabs = fixture.debugElement.queryAll(By.css(".filter-pill"));
    expect(tabs.length).toBe(4);
    expect(mockEloRankingsService.getLiveRatings).toHaveBeenCalledWith(
      false,
      undefined,
    );

    mockEloRankingsService.getLiveRatings.calls.reset();
    mockEloRankingsService.getLiveRatings.and.returnValue(of(raceScopedResp));

    // Switch to "This Race: All Drivers" tab
    tabs[2].triggerEventHandler("click", null);
    fixture.detectChanges();

    expect(mockEloRankingsService.getLiveRatings).toHaveBeenCalledWith(
      false,
      "race_1",
    );
    expect(component.ratingScope).toBe("race");
    expect(component.viewFilter).toBe("all");
    expect(component.cachedRaceAllCount).toBe(2);

    // Switch to "This Race: Current Race" (same scope, no extra HTTP fetch needed)
    mockEloRankingsService.getLiveRatings.calls.reset();
    tabs[3].triggerEventHandler("click", null);
    fixture.detectChanges();
    expect(mockEloRankingsService.getLiveRatings).not.toHaveBeenCalled();
    expect(component.ratingScope).toBe("race");
    expect(component.viewFilter).toBe("race");
    expect(component.displayedRows.length).toBe(2);

    // Switch back to "Overall: All Drivers" -> reloads overall scope
    mockEloRankingsService.getLiveRatings.and.returnValue(
      of(createMockResponse()),
    );
    tabs[0].triggerEventHandler("click", null);
    fixture.detectChanges();
    expect(mockEloRankingsService.getLiveRatings).toHaveBeenCalledWith(
      false,
      undefined,
    );
    expect(component.ratingScope).toBe("overall");
    expect(component.displayedRows.length).toBe(3);
  });

  it("should render app-elo-history-graph when displayedRows include history points", () => {
    const withHistory = createMockResponse({
      rankings: createMockResponse().rankings.map((r, idx) => ({
        ...r,
        history: [
          {
            race_id: "h1",
            race_name: "Qualifier",
            timestamp: 1700000000000,
            rating: 1500 + (2 - idx) * 10,
            is_live: false,
          },
          {
            race_id: "__live__",
            race_name: "Grand Prix",
            timestamp: 1700086400000,
            rating: r.live_rating,
            is_live: true,
          },
        ],
      })),
    });

    mockEloRankingsService.getLiveRatings.and.returnValue(of(withHistory));
    fixture.detectChanges();

    expect(component.hasGraphData).toBeTrue();
    const graphEl = fixture.debugElement.query(By.css("app-elo-history-graph"));
    expect(graphEl).toBeTruthy();
  });

  it("should navigate to /elo-explorer when open explorer button is clicked", () => {
    fixture.detectChanges();
    const explorerBtn = fixture.debugElement.query(
      By.css("#elo-open-explorer-btn"),
    );
    expect(explorerBtn).toBeTruthy();
    explorerBtn.triggerEventHandler("click", null);
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/elo-explorer"], {
      queryParams: { scope: "overall" },
    });
  });
});
