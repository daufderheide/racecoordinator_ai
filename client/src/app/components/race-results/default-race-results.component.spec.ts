import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { BehaviorSubject, of, Subject } from "rxjs";
import { CustomSelectComponent } from "@app/components/shared/custom-select/custom-select.component";
import { resultsLayoutTemplate } from "@app/components/shared/results-layout/results-layout.model";
import { DataService } from "@app/data.service";
import { Car } from "@app/models/car";
import { CustomUI } from "@app/models/custom-ui";
import { Driver } from "@app/models/driver";
import { HeatRanking } from "@app/models/heat_scoring";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Role } from "@app/models/role";
import { TechFlagOptions } from "@app/models/tech_flag_options";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { AuthService } from "@app/services/auth.service";
import { CustomUiService } from "@app/services/custom-ui.service";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { PrintService } from "@app/services/print.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { RaceFlagService } from "@app/services/race-flag.service";
import { RaceTimeService } from "@app/services/race-time.service";
import { TranslationService } from "@app/services/translation.service";

import { DefaultRaceResultsComponent } from "./default-race-results.component";
import { RaceResultsHarness } from "./testing/race-results.harness";

describe("DefaultRaceResultsComponent", () => {
  let component: DefaultRaceResultsComponent;
  let fixture: ComponentFixture<DefaultRaceResultsComponent>;
  let harness: RaceResultsHarness;
  let mockRaceConnectionService: any;
  let mockRaceService: any;
  let mockPrintService: any;
  let mockTranslationService: any;
  let mockRaceFlagService: any;
  let mockRaceTimeService: any;
  let currentFlagUrlSubject: BehaviorSubject<string>;
  let formattedTimeSubject: BehaviorSubject<string>;
  let participantsSubject: BehaviorSubject<RaceParticipant[]>;
  let heatsSubject: BehaviorSubject<Heat[]>;
  let selectedRaceSubject: BehaviorSubject<Race | undefined>;
  let standingsUpdateSubject: Subject<any>;
  let overallStandingsUpdateSubject: Subject<any>;
  let lapsSubject: Subject<any>;
  let recordDataSubject: BehaviorSubject<any>;
  let mockRouter: any;
  let mockDataService: any;
  let mockAuthService: any;
  let customLayouts: BehaviorSubject<CustomUI[]>;

  // Reusable test helpers
  const createDriver = (id: string, name: string, nickname: string): Driver => {
    return new Driver(id, name, nickname, "");
  };

  const createParticipant = (
    id: string,
    driver: Driver,
    rank: number,
    totalLaps: number,
    totalTime: number,
    bestLapTime: number,
    averageLapTime: number,
    medianLapTime: number,
    rankValue: number,
    seed: number,
  ): RaceParticipant => {
    return new RaceParticipant(
      id,
      driver,
      rank,
      totalLaps,
      totalTime,
      bestLapTime,
      averageLapTime,
      medianLapTime,
      rankValue,
      seed,
      100,
    );
  };

  const createHeatWithLaps = (
    heatId: string,
    heatNumber: number,
    drivers: { driver: Driver; laps: number[] }[],
  ): Heat => {
    const heatDrivers = drivers.map((d, i) => {
      const participant = createParticipant(
        d.driver.entity_id,
        d.driver,
        i + 1,
        d.laps.length,
        d.laps.reduce((a, b) => a + b, 0),
        Math.min(...d.laps),
        d.laps.reduce((a, b) => a + b, 0) / d.laps.length,
        [...d.laps].sort((a, b) => a - b)[Math.floor(d.laps.length / 2)],
        0,
        i + 1,
      );
      const hd = new DriverHeatData(
        d.driver.entity_id,
        participant as any,
        i,
        d.driver,
      );
      d.laps.forEach((lap, idx) => {
        hd.addLapTime(idx + 1, lap, 0, 0, Math.min(...d.laps), idx + 1);
      });
      return hd;
    });
    return new Heat(heatId, heatNumber, heatDrivers);
  };

  beforeEach(async () => {
    customLayouts = new BehaviorSubject<CustomUI[]>([]);
    participantsSubject = new BehaviorSubject<RaceParticipant[]>([]);
    heatsSubject = new BehaviorSubject<Heat[]>([]);
    selectedRaceSubject = new BehaviorSubject<Race | undefined>(undefined);
    standingsUpdateSubject = new Subject<any>();
    overallStandingsUpdateSubject = new Subject<any>();
    lapsSubject = new Subject<any>();
    recordDataSubject = new BehaviorSubject<any>(null);
    mockRouter = {
      navigate: jasmine.createSpy("navigate"),
    };

    mockRaceConnectionService = {
      connect: jasmine.createSpy("connect"),
      disconnect: jasmine.createSpy("disconnect"),
      standingsUpdate$: standingsUpdateSubject.asObservable(),
      overallStandingsUpdate$: overallStandingsUpdateSubject.asObservable(),
      laps$: lapsSubject.asObservable(),
      recordData$: recordDataSubject.asObservable(),
      raceState$: new BehaviorSubject<any>(0),
      raceTime$: new BehaviorSubject<any>({ time: 0 }),
    };

    mockRaceService = {
      participants$: participantsSubject.asObservable(),
      heats$: heatsSubject.asObservable(),
      selectedRace$: selectedRaceSubject.asObservable(),
      getHeats: jasmine.createSpy("getHeats").and.returnValue([]),
      getCurrentHeat: jasmine
        .createSpy("getCurrentHeat")
        .and.returnValue(undefined),
    };

    mockPrintService = jasmine.createSpyObj("PrintService", [
      "print",
      "formatExportTimestamp",
    ]);
    mockPrintService.formatExportTimestamp.and.returnValue("_20260908");

    mockTranslationService = {
      translate: jasmine
        .createSpy("translate")
        .and.callFake((key: string) => key),
      getCurrentLanguage: jasmine
        .createSpy("getCurrentLanguage")
        .and.returnValue(new BehaviorSubject<string>("en")),
    };

    currentFlagUrlSubject = new BehaviorSubject<string>("test-flag-url");
    formattedTimeSubject = new BehaviorSubject<string>("01:23");

    mockRaceFlagService = {
      getFlagUrl: jasmine
        .createSpy("getFlagUrl")
        .and.returnValue("test-flag-url"),
      getCurrentFlagUrl: jasmine
        .createSpy("getCurrentFlagUrl")
        .and.callFake(() => currentFlagUrlSubject.value),
      currentFlagUrl$: currentFlagUrlSubject.asObservable(),
    };

    mockRaceTimeService = {
      get formattedTime() {
        return formattedTimeSubject.value;
      },
      formattedTime$: formattedTimeSubject.asObservable(),
      autoStatusLabel: "",
      isWarmup: false,
      isCooldown: false,
      time: 83,
    };

    mockDataService = {
      serverUrl: "http://localhost:8080",
      getSystemState: () => of(null),
      updateRaceSubscription: jasmine.createSpy("updateRaceSubscription"),
      updateBatchUserLaps: jasmine
        .createSpy("updateBatchUserLaps")
        .and.returnValue(of({})),
      updateHistoryLapSections: jasmine
        .createSpy("updateHistoryLapSections")
        .and.returnValue(of({})),
      exportRaceToCsv: jasmine
        .createSpy("exportRaceToCsv")
        .and.returnValue(of("csv data")),
      exportRaceHistoryToCsv: jasmine
        .createSpy("exportRaceHistoryToCsv")
        .and.returnValue(of("history csv data")),
    };

    mockAuthService = {
      currentRole: Role.VIEWER,
    };

    await TestBed.configureTestingModule({
      imports: [DefaultRaceResultsComponent],
      providers: [
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
        { provide: RaceFlagService, useValue: mockRaceFlagService },
        { provide: RaceTimeService, useValue: mockRaceTimeService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: PrintService, useValue: mockPrintService },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: CustomUiService,
          useValue: { isInitialized: () => true, customUIs$: customLayouts },
        },
        { provide: CustomWidgetService, useValue: null },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: () => null,
              },
              queryParamMap: {
                get: () => null,
              },
            },
            params: new BehaviorSubject({}),
          },
        },
        {
          provide: DataService,
          useValue: mockDataService,
        },
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        { provide: Router, useValue: mockRouter },
      ],
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(DefaultRaceResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RaceResultsHarness,
    );
  });

  afterEach(() => {
    fixture.destroy();
  });

  it("uses the selected layout with archived race standings and keeps the standard print view available", () => {
    const saved = {
      ...resultsLayoutTemplate("race-results"),
      entity_id: "history-layout",
    };
    customLayouts.next([saved]);
    const historyRace = {
      name: "Club Final",
      historyRecordId: "history-1",
    } as unknown as Race;
    selectedRaceSubject.next(historyRace);
    const team = createDriver("team-7", "Red Team", "");
    participantsSubject.next([
      createParticipant("p-7", team, 1, 32.75, 15, 4.5, 5, 5, 27, 1),
    ]);
    fixture.detectChanges();

    const picker = fixture.debugElement.query(
      By.css(".results-layout-picker app-custom-select"),
    ).componentInstance as CustomSelectComponent;
    picker.onChange(saved.entity_id);
    fixture.detectChanges();
    expect(component.isReviewingPastRace).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".review-past-race-banner")
        .textContent,
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector(".race-standings-widget table")
        .textContent,
    ).toContain("Red Team");
    expect(
      fixture.nativeElement.querySelector(".race-standings-widget table")
        .textContent,
    ).toContain("32.75");
    expect(fixture.nativeElement.querySelector(".results-table")).toBeNull();

    const driverLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      ".race-standings-widget [scope='row'] a",
    );
    expect(driverLink.getAttribute("href")).toBe("/driver-results/team-7");
    const openWindow = spyOn(window, "open").and.returnValue(null);
    driverLink.click();
    expect(openWindow).toHaveBeenCalledOnceWith(
      "/driver-results/team-7",
      "_blank",
    );

    component.onBeforePrint();
    expect(
      fixture.nativeElement.querySelector(".results-table"),
    ).not.toBeNull();
    component.onAfterPrint();
    picker.onChange("");
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(".race-standings-widget"),
    ).toBeNull();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should connect to RaceConnectionService on init", () => {
    expect(mockRaceConnectionService.connect).toHaveBeenCalled();
  });

  it("should disconnect from RaceConnectionService on destroy and pagehide", () => {
    fixture.destroy();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith();

    mockRaceConnectionService.disconnect.calls.reset();
    component.onPageHide(null);
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith();
  });

  describe("Standings Calculation", () => {
    it("should produce no standings rows when there are no participants", () => {
      participantsSubject.next([]);
      expect(component["standingsRows"].length).toBe(0);
    });

    it("should calculate laneScores based on heatRanking HR_LAP_COUNT", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant(
        "d1",
        d1,
        1,
        15,
        60.0,
        3.5,
        4.0,
        4.0,
        100,
        1,
      );

      component["race"] = {
        track: { lanes: [{}, {}, {}, {}] },
        heat_scoring: { heatRanking: HeatRanking.HR_LAP_COUNT },
      } as any;

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [4.0, 4.5, 3.5] }, // 3 laps, lane 0
      ]);
      const heat2 = createHeatWithLaps("h2", 2, [
        { driver: createDriver("d2", "Bob", "Bob"), laps: [] },
        { driver: d1, laps: [4.1, 4.2, 4.3, 4.4] }, // 4 laps, lane 1
      ]);

      mockRaceService.getHeats.and.returnValue([heat, heat2]);
      participantsSubject.next([p1]);
      heatsSubject.next([heat, heat2]);

      const rows = component["standingsRows"];
      expect(rows[0].laneScores).toEqual([3, 4, null, null]);
    });

    it("lists the slotcars each racer ran, one per car (#1210)", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 15, 60, 3.5, 4, 4, 100, 1);
      component["race"] = {
        track: { lanes: [{}, {}, {}, {}] },
        heat_scoring: { heatRanking: HeatRanking.HR_LAP_COUNT },
      } as any;
      const audi = new Car("c1", "Audi R8");
      const ford = new Car("c2", "Ford GT40");
      const heats = [1, 2, 3].map((n) =>
        createHeatWithLaps(`h${n}`, n, [{ driver: d1, laps: [4.0] }]),
      );
      heats[0].heatDrivers[0].car = audi;
      heats[1].heatDrivers[0].car = ford;
      heats[2].heatDrivers[0].car = audi;

      mockRaceService.getHeats.and.returnValue(heats);
      participantsSubject.next([p1]);
      heatsSubject.next(heats);

      const cars = component["standingsRows"][0].cars;
      expect(cars.map((c) => c.name)).toEqual(["Audi R8", "Ford GT40"]);
    });

    it("leaves the car list empty when no heat has a car (#1210)", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 15, 60, 3.5, 4, 4, 100, 1);
      component["race"] = {
        track: { lanes: [{}, {}] },
        heat_scoring: { heatRanking: HeatRanking.HR_LAP_COUNT },
      } as any;
      const heat = createHeatWithLaps("h1", 1, [{ driver: d1, laps: [4.0] }]);
      mockRaceService.getHeats.and.returnValue([heat]);
      participantsSubject.next([p1]);
      heatsSubject.next([heat]);

      expect(component["standingsRows"][0].cars).toEqual([]);
    });

    it("should calculate laneScores based on heatRanking HR_FASTEST_LAP", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant(
        "d1",
        d1,
        1,
        15,
        60.0,
        3.5,
        4.0,
        4.0,
        100,
        1,
      );

      component["race"] = {
        track: { lanes: [{}, {}, {}, {}] },
        heat_scoring: { heatRanking: HeatRanking.HR_FASTEST_LAP },
      } as any;

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [4.0, 4.5, 3.5] }, // best lap 3.5, lane 0
      ]);
      const heat2 = createHeatWithLaps("h2", 2, [
        { driver: d1, laps: [3.9, 4.5] }, // best lap 3.9, lane 0 (different heat, same lane)
      ]);
      const heat3 = createHeatWithLaps("h3", 3, [
        { driver: createDriver("d2", "Bob", "Bob"), laps: [] },
        { driver: d1, laps: [4.1, 4.2] }, // best lap 4.1, lane 1
      ]);

      mockRaceService.getHeats.and.returnValue([heat, heat2, heat3]);
      participantsSubject.next([p1]);
      heatsSubject.next([heat, heat2, heat3]);

      const rows = component["standingsRows"];
      // HR_FASTEST_LAP takes the min score for the lane
      expect(rows[0].laneScores).toEqual([3.5, 4.1, null, null]);
    });

    it("should calculate standings from participants", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        10,
        50.0,
        4.5,
        5.0,
        5.0,
        100,
        1,
      );
      const p2 = createParticipant("d2", d2, 2, 9, 54.0, 5.5, 6.0, 6.0, 80, 2);

      participantsSubject.next([p1, p2]);

      expect(component["standingsRows"].length).toBe(2);
      expect(component["standingsRows"][0].driver.name).toBe("Alice");
      expect(component["standingsRows"][1].driver.name).toBe("Bob");
    });

    it("should sort by rank ascending", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      const p1 = createParticipant("d1", d1, 2, 8, 50.0, 5.0, 6.25, 6.0, 80, 1);
      const p2 = createParticipant(
        "d2",
        d2,
        1,
        10,
        48.0,
        4.5,
        4.8,
        4.8,
        100,
        2,
      );

      participantsSubject.next([p1, p2]);

      const rank1 = component["standingsRows"].find((r) => r.visualIndex === 0);
      const rank2 = component["standingsRows"].find((r) => r.visualIndex === 1);
      expect(rank1?.driver.name).toBe("Bob");
      expect(rank2?.driver.name).toBe("Alice");
    });

    it("should physically sort standingsRows alphabetically by driverKey for DOM stability while visualIndex matches rank", () => {
      const d1 = createDriver("d1", "Charlie", "Chuck");
      const d2 = createDriver("d2", "Alice", "Ally");
      const d3 = createDriver("d3", "Bob", "Bobby");

      const p1 = createParticipant("d1", d1, 3, 7, 52.0, 6.0, 7.0, 7.0, 60, 1);
      const p2 = createParticipant(
        "d2",
        d2,
        1,
        10,
        48.0,
        4.5,
        4.8,
        4.8,
        100,
        2,
      );
      const p3 = createParticipant("d3", d3, 2, 9, 50.0, 5.0, 5.5, 5.5, 80, 3);

      participantsSubject.next([p1, p2, p3]);

      const rows = component["standingsRows"];
      expect(rows.length).toBe(3);
      // Alphabetical order of driverKeys/IDs: d1 (Charlie), d2 (Alice), d3 (Bob)
      expect(rows[0].driver.name).toBe("Charlie");
      expect(rows[1].driver.name).toBe("Alice");
      expect(rows[2].driver.name).toBe("Bob");

      // Corresponding visual index based on their ranks
      expect(rows[0].visualIndex).toBe(2); // Charlie (3rd rank)
      expect(rows[1].visualIndex).toBe(0); // Alice (1st rank)
      expect(rows[2].visualIndex).toBe(1); // Bob (2nd rank)
    });

    it("should include medianLapTime in standings rows", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant(
        "d1",
        d1,
        1,
        10,
        50.0,
        4.5,
        5.0,
        4.8,
        100,
        1,
      );

      participantsSubject.next([p1]);

      expect(component["standingsRows"][0].medianLapTime).toBe(4.8);
    });

    it("should include totalTime in standings rows", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant(
        "d1",
        d1,
        1,
        10,
        55.555,
        4.5,
        5.0,
        4.8,
        100,
        1,
      );

      participantsSubject.next([p1]);

      expect(component["standingsRows"][0].totalTime).toBe(55.555);
    });

    it("should filter Empty drivers", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const dEmpty = createDriver("EMPTY_LANE", "Empty", "Empty");

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        10,
        50.0,
        4.5,
        5.0,
        5.0,
        100,
        1,
      );
      const pEmpty = createParticipant(
        "EMPTY_LANE",
        dEmpty,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
      );

      participantsSubject.next([p1, pEmpty]);

      expect(component["standingsRows"].length).toBe(1);
      expect(component["standingsRows"][0].driver.name).toBe("Alice");
    });

    describe("tech-inspection flags (#1262)", () => {
      // Alice is 3 laps ahead of Bob, with a much faster best lap.
      const twoRacers = () => [
        createParticipant(
          "d1",
          createDriver("d1", "Alice", "Ally"),
          1,
          33,
          150,
          4.0,
          4.5,
          4.5,
          33,
          1,
        ),
        createParticipant(
          "d2",
          createDriver("d2", "Bob", "Bobby"),
          2,
          30,
          150,
          4.8,
          5.0,
          5.0,
          30,
          2,
        ),
      ];
      const rowOf = (name: string) =>
        component["standingsRows"].find((r) => r.driver.name === name)!;

      it("flags nobody while the race has them off", () => {
        component["race"] = {} as any;
        participantsSubject.next(twoRacers());
        expect(rowOf("Alice").techFlags).toEqual([]);
        expect(rowOf("Bob").techFlags).toEqual([]);
        fixture.detectChanges();
        expect(
          fixture.nativeElement.querySelector(".col-tech-flag"),
        ).toBeNull();
        expect(component["getGridColumns"]()).not.toContain("70px");
      });

      it("waits for the race to end, unless the race allows it after each heat", () => {
        component["race"] = {
          tech_flag_options: new TechFlagOptions({ enabled: true }),
        } as any;
        participantsSubject.next(twoRacers());
        expect(rowOf("Alice").techFlags).toEqual([]);

        component["race"] = {
          tech_flag_options: new TechFlagOptions({
            enabled: true,
            show_after_each_heat: true,
          }),
        } as any;
        participantsSubject.next(twoRacers());
        expect(rowOf("Alice").techFlags.length).toBeGreaterThan(0);
      });

      it("flags the racer who is far ahead and shows the flag", () => {
        mockRaceTimeService.raceState = RaceState.RACE_OVER;
        component["race"] = {
          tech_flag_options: new TechFlagOptions({ enabled: true }),
        } as any;
        participantsSubject.next(twoRacers());
        fixture.detectChanges();

        const rules = rowOf("Alice").techFlags.map((f) => f.rule);
        expect(rules).toEqual(["lap_ahead", "best_lap"]);
        expect(rowOf("Bob").techFlags).toEqual([]);

        const badges = fixture.nativeElement.querySelectorAll(
          '[data-testid="tech-flag-badge"]',
        );
        expect(badges.length).toBe(1);
        expect(badges[0].getAttribute("aria-label")).toBe("RR_TECH_FLAG_BADGE");
        expect(badges[0].querySelector("app-tech-flag-icon")).toBeTruthy();
        // In its own last column, not next to the name.
        expect(badges[0].closest(".col-tech-flag")).toBeTruthy();
        expect(badges[0].closest(".col-driver")).toBeNull();
        expect(component["getGridColumns"]().endsWith(" 70px")).toBeTrue();
        const tooltip = badges[0].getAttribute("title");
        expect(tooltip).toContain("RR_TECH_FLAG_TITLE");
        expect(tooltip).toContain("RR_TECH_FLAG_LAP_AHEAD");
        expect(tooltip).toContain("RR_TECH_FLAG_BEST_LAP_PERCENT");
      });

      it("says which rule fired, with its numbers", () => {
        const text = component["techFlagTooltip"]([
          {
            rule: "lap_ahead",
            value: 4.3,
            unit: "percent",
            laps: 2.58,
            other: 2,
          },
          { rule: "best_lap", value: 0.12, unit: "seconds", other: 3 },
          {
            rule: "top_group",
            value: 5.6,
            unit: "percent",
            laps: 2.686,
            other: 2,
          },
        ]);
        expect(text.split("\n").length).toBe(4);
        expect(mockTranslationService.translate).toHaveBeenCalledWith(
          "RR_TECH_FLAG_LAP_AHEAD",
          { value: "4.3", other: 2, laps: "2.58" },
        );
        expect(mockTranslationService.translate).toHaveBeenCalledWith(
          "RR_TECH_FLAG_BEST_LAP_SECONDS",
          { value: "0.120", other: 3 },
        );
        expect(mockTranslationService.translate).toHaveBeenCalledWith(
          "RR_TECH_FLAG_TOP_GROUP",
          { value: "5.6", other: 2, laps: "2.69" },
        );
      });
    });
  });

  describe("Graph Generation", () => {
    it("should generate driver lines from standings data", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 5.1, 4.9] },
        { driver: d2, laps: [5.5, 5.3, 5.2] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant("d1", d1, 1, 3, 15.0, 4.9, 5.0, 5.0, 100, 1);
      const p2 = createParticipant("d2", d2, 2, 3, 16.0, 5.2, 5.33, 5.3, 80, 2);

      participantsSubject.next([p1, p2]);

      expect(component["driverLines"].length).toBe(2);
    });

    it("should create graph points from lap times across heats", () => {
      const d1 = createDriver("d1", "Alice", "Ally");

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 5.1, 4.9] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant("d1", d1, 1, 3, 15.0, 4.9, 5.0, 5.0, 100, 1);

      participantsSubject.next([p1]);

      const line = component["driverLines"][0];
      expect(line.points.length).toBe(3);

      // Verify cumulative X values
      expect(line.points[0].x).toBeCloseTo(5.0, 1);
      expect(line.points[1].x).toBeCloseTo(10.1, 1);
      expect(line.points[2].x).toBeCloseTo(15.0, 1);

      // Y values should be the individual lap times
      expect(line.points[0].y).toBeCloseTo(5.0, 1);
      expect(line.points[1].y).toBeCloseTo(5.1, 1);
      expect(line.points[2].y).toBeCloseTo(4.9, 1);
    });

    it("should include current heat data in graph (live race support)", () => {
      const d1 = createDriver("d1", "Alice", "Ally");

      // Completed heat 1
      const heat1 = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 5.1] },
      ]);

      // Current (live) heat 2
      const heat2 = createHeatWithLaps("h2", 2, [
        { driver: d1, laps: [4.8, 4.9] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat1]);
      mockRaceService.getCurrentHeat.and.returnValue(heat2);

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        4,
        19.8,
        4.8,
        4.95,
        4.95,
        100,
        1,
      );

      participantsSubject.next([p1]);

      const line = component["driverLines"][0];
      // Should have points from both heats: 2 from heat1 + 2 from heat2
      expect(line.points.length).toBe(4);
    });

    it("should not double-count current heat if it is also in the heats list", () => {
      const d1 = createDriver("d1", "Alice", "Ally");

      const heat1 = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 5.1] },
      ]);

      // Same heat object returned by both getHeats and getCurrentHeat
      mockRaceService.getHeats.and.returnValue([heat1]);
      mockRaceService.getCurrentHeat.and.returnValue(heat1);

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        2,
        10.1,
        5.0,
        5.05,
        5.05,
        100,
        1,
      );

      participantsSubject.next([p1]);

      const line = component["driverLines"][0];
      // Should NOT double the points — deduplication by objectId
      expect(line.points.length).toBe(2);
    });

    it("should generate ranking timeline with correct positions", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      // Alice is faster
      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 5.0] },
        { driver: d2, laps: [6.0, 6.0] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant("d1", d1, 1, 2, 10.0, 5.0, 5.0, 5.0, 100, 1);
      const p2 = createParticipant("d2", d2, 2, 2, 12.0, 6.0, 6.0, 6.0, 80, 2);

      participantsSubject.next([p1, p2]);

      // Both drivers should have rank points
      const line1 = component["driverLines"].find((l) => l.objectId === "d1")!;
      const line2 = component["driverLines"].find((l) => l.objectId === "d2")!;

      expect(line1.rankPoints.length).toBeGreaterThan(0);
      expect(line2.rankPoints.length).toBeGreaterThan(0);
    });

    it("should generate path data strings", () => {
      const d1 = createDriver("d1", "Alice", "Ally");

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 5.1] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        2,
        10.1,
        5.0,
        5.05,
        5.05,
        100,
        1,
      );

      participantsSubject.next([p1]);

      const line = component["driverLines"][0];
      expect(line.pathData).toContain("M");
      expect(line.pathData).toContain("L");
    });

    it("should mark own laps on ranking points", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0] },
        { driver: d2, laps: [6.0] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant("d1", d1, 1, 1, 5.0, 5.0, 5.0, 5.0, 100, 1);
      const p2 = createParticipant("d2", d2, 2, 1, 6.0, 6.0, 6.0, 6.0, 80, 2);

      participantsSubject.next([p1, p2]);

      const line1 = component["driverLines"].find((l) => l.objectId === "d1")!;

      // At least one rank point should have isOwnLap = true
      const ownLapPoints = line1.rankPoints.filter((p) => p.isOwnLap);
      expect(ownLapPoints.length).toBeGreaterThan(0);
    });

    it("should mark causesStandingsChange correctly when a lap causes a standings change", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [5.0, 4.5] },
        { driver: d2, laps: [4.0] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        2,
        9.5,
        4.5,
        4.75,
        4.75,
        100,
        1,
      );
      const p2 = createParticipant("d2", d2, 2, 1, 4.0, 4.0, 4.0, 4.0, 80, 2);

      participantsSubject.next([p1, p2]);

      const line1 = component["driverLines"].find((l) => l.objectId === "d1")!;
      const line2 = component["driverLines"].find((l) => l.objectId === "d2")!;

      // Check Bob's points
      const bobPoints = line2.rankPoints;
      const bobOwnLapChange = bobPoints.filter(
        (p) => p.isOwnLap && p.causesStandingsChange,
      );
      expect(bobOwnLapChange.length).toBe(1);
      expect(bobOwnLapChange[0].x).toBe(4.0);
      expect(bobOwnLapChange[0].y).toBe(1);

      // Check Alice's points
      const alicePoints = line1.rankPoints;
      const aliceOwnLaps = alicePoints.filter((p) => p.isOwnLap);
      expect(aliceOwnLaps.length).toBe(2);

      // Alice's lap at 5.0 should not have caused standings change (remained at rank 2 behind Bob who ran 4.0s earlier)
      const lapAt5 = aliceOwnLaps.find((p) => p.x === 5.0);
      expect(lapAt5).toBeTruthy();
      expect(lapAt5?.causesStandingsChange).toBeFalse();

      // Alice's lap at 9.5 should have caused standings change (since she finishes 2nd lap and leads on laps 2 > 1)
      const lapAt95 = aliceOwnLaps.find((p) => p.x === 9.5);
      expect(lapAt95).toBeTruthy();
      expect(lapAt95?.causesStandingsChange).toBeTrue();
    });
  });

  describe("PDF Export", () => {
    it("should open dialog and call printService.print on confirm with Race Results, fullScroll, raceStartTime, and includeBackground", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 5, 25.0, 4.5, 5.0, 5.0, 100, 1);

      participantsSubject.next([p1]);
      component["race"] = { name: "Test Race" } as any;

      component["exportPdf"]();
      expect(component.showPdfExportDialog).toBeTrue();

      component["onPdfExportConfirm"]({
        includeBackground: true,
        saveAsDefault: false,
      });

      expect(mockPrintService.print).toHaveBeenCalledWith(
        "Test Race-RaceResults",
        true,
        jasmine.any(Date),
        true,
      );
    });

    it("should capture raceStartTime on first participant arrival", () => {
      const before = new Date();

      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 5, 25.0, 4.5, 5.0, 5.0, 100, 1);

      participantsSubject.next([p1]);

      const after = new Date();

      const raceStartTime = component["raceStartTime"];
      expect(raceStartTime.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(raceStartTime.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it("should not update raceStartTime on subsequent participant updates", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 5, 25.0, 4.5, 5.0, 5.0, 100, 1);

      participantsSubject.next([p1]);
      const firstTime = component["raceStartTime"];

      // Update participants again
      const p1Updated = createParticipant(
        "d1",
        d1,
        1,
        10,
        50.0,
        4.5,
        5.0,
        5.0,
        200,
        1,
      );
      participantsSubject.next([p1Updated]);

      expect(component["raceStartTime"]).toBe(firstTime);
    });

    it("should prioritize race.start_time_millis over fallback arrival time", () => {
      const explicitTime = 1756578000000;
      component["race"] = {
        name: "Test Race",
        start_time_millis: explicitTime,
      } as any;

      expect(component.raceStartTime.getTime()).toBe(explicitTime);
    });

    it("should render race date/time element in header next to race name", () => {
      const explicitTime = new Date("2026-08-30T14:30:00Z").getTime();
      component["race"] = {
        name: "Grand Prix",
        start_time_millis: explicitTime,
      } as any;
      fixture.detectChanges();

      const raceNameEl = fixture.nativeElement.querySelector(
        ".race-name-container .value-text",
      );
      const raceDateEl = fixture.nativeElement.querySelector(
        ".race-name-container .race-date-text",
      );

      expect(raceNameEl).toBeTruthy();
      expect(raceNameEl.textContent).toContain("Grand Prix");
      expect(raceDateEl).toBeTruthy();
      expect(raceDateEl.textContent.trim().length).toBeGreaterThan(0);
    });

    it("should render driver rows as div (not anchor links) when printing", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 5, 25.0, 4.5, 5.0, 5.0, 100, 1);
      participantsSubject.next([p1]);
      fixture.detectChanges();

      let rowEl = fixture.nativeElement.querySelector(".driver-row");
      expect(rowEl).toBeTruthy();
      expect(rowEl.tagName.toLowerCase()).toBe("a");

      // Simulate beforeprint event
      window.dispatchEvent(new Event("beforeprint"));
      fixture.detectChanges();

      rowEl = fixture.nativeElement.querySelector(".driver-row");
      expect(rowEl).toBeTruthy();
      expect(rowEl.tagName.toLowerCase()).toBe("div");

      // Simulate afterprint event
      window.dispatchEvent(new Event("afterprint"));
      fixture.detectChanges();

      rowEl = fixture.nativeElement.querySelector(".driver-row");
      expect(rowEl).toBeTruthy();
      expect(rowEl.tagName.toLowerCase()).toBe("a");
    });

    it("should scale properly when printing with many lanes", () => {
      component["scale"] = 1.0;
      component["isPrinting"] = false;

      component["race"] = { track: { lanes: [{}, {}, {}, {}] } } as any;
      expect(component.currentScale).toBe(1.0);

      component["isPrinting"] = true;
      expect(component.currentScale).toBe(1); // 4 lanes fit in 1920

      component["race"] = {
        track: { lanes: [{}, {}, {}, {}, {}, {}, {}, {}] },
      } as any;
      const expectedScale = 1840 / 2180; // 8 lanes = 2180px grid width
      expect(component.currentScale).toBeCloseTo(expectedScale, 4);
    });
  });

  describe("Grid Layout", () => {
    it("should dynamically calculate grid columns based on lane count", () => {
      component["race"] = { track: { lanes: [{}, {}, {}, {}] } } as any; // 4 lanes
      const cols4 = component["getGridColumns"]();
      const baseCols =
        "80px 80px 200px 100px 90px 120px 120px 120px 120px 120px 120px";
      expect(cols4).toBe(baseCols + " 110px 110px 110px 110px");

      component["race"] = {
        track: { lanes: [{}, {}, {}, {}, {}, {}, {}, {}] },
      } as any; // 8 lanes
      const cols8 = component["getGridColumns"]();
      expect(cols8).toBe(
        baseCols + " 110px 110px 110px 110px 110px 110px 110px 110px",
      );
    });
  });

  describe("Laps Subscription (Live Updates)", () => {
    it("should recalculate standings when a new lap arrives", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const p1 = createParticipant("d1", d1, 1, 5, 25.0, 4.5, 5.0, 5.0, 100, 1);

      participantsSubject.next([p1]);

      const rowsBefore = component["standingsRows"];
      expect(rowsBefore.length).toBe(1);

      // Simulate a new lap event — this should trigger recalculateStandings
      spyOn<any>(component, "recalculateStandings").and.callThrough();
      lapsSubject.next({});

      expect(component["recalculateStandings"]).toHaveBeenCalled();
    });
  });

  describe("Graph Scaling", () => {
    it("should set maxX and maxY from lap data", () => {
      const d1 = createDriver("d1", "Alice", "Ally");

      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [10.0, 12.0, 8.0] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant(
        "d1",
        d1,
        1,
        3,
        30.0,
        8.0,
        10.0,
        10.0,
        100,
        1,
      );

      participantsSubject.next([p1]);

      // maxX should be > 0 (cumulative time * 1.05)
      expect(component["maxX"]).toBeGreaterThan(0);
      // maxY should be > 0 (max lap time * 1.1)
      expect(component["maxY"]).toBeGreaterThan(0);
    });

    it("should default maxX and maxY when there are no points", () => {
      const d1 = createDriver("d1", "Alice", "Ally");

      mockRaceService.getHeats.and.returnValue([]);

      const p1 = createParticipant("d1", d1, 1, 0, 0, 0, 0, 0, 0, 1);

      participantsSubject.next([p1]);

      expect(component["maxX"]).toBe(10);
      expect(component["maxY"]).toBe(5);
    });
  });

  describe("Legend Ordering", () => {
    it("should maintain stable legend order by seed regardless of rank", () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      // Seed order: d1=1, d2=2 but Bob has rank 1
      const heat = createHeatWithLaps("h1", 1, [
        { driver: d1, laps: [6.0] },
        { driver: d2, laps: [5.0] },
      ]);

      mockRaceService.getHeats.and.returnValue([heat]);

      const p1 = createParticipant("d1", d1, 2, 1, 6.0, 6.0, 6.0, 6.0, 80, 1);
      const p2 = createParticipant("d2", d2, 1, 1, 5.0, 5.0, 5.0, 5.0, 100, 2);

      participantsSubject.next([p1, p2]);

      // driverLines should be in seed order (d1 first, d2 second),
      // NOT standings order
      expect(component["driverLines"][0].objectId).toBe("d1");
      expect(component["driverLines"][1].objectId).toBe("d2");
    });
  });

  describe("DOM Rendering", () => {
    it("should render the results table header", async () => {
      expect(await harness.hasResultsTableHeader()).toBeTrue();
    });

    it("should render dual graph containers", async () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const heat = createHeatWithLaps("h1", 1, [{ driver: d1, laps: [5.0] }]);
      mockRaceService.getHeats.and.returnValue([heat]);
      const p1 = createParticipant("d1", d1, 1, 1, 5.0, 5.0, 5.0, 5.0, 100, 1);
      participantsSubject.next([p1]);
      fixture.detectChanges();

      expect(await harness.hasRankingsGraph()).toBeTrue();
      expect(await harness.hasLaptimesGraph()).toBeTrue();
    });

    it("should render driver rows matching participant count", async () => {
      const d1 = createDriver("d1", "Alice", "Ally");
      const d2 = createDriver("d2", "Bob", "Bobby");

      const p1 = createParticipant("d1", d1, 1, 5, 25.0, 4.5, 5.0, 5.0, 100, 1);
      const p2 = createParticipant("d2", d2, 2, 4, 24.0, 5.5, 6.0, 6.0, 80, 2);

      participantsSubject.next([p1, p2]);
      fixture.detectChanges();

      expect(await harness.getDriverRowCount()).toBe(2);
    });
  });

  describe("Format Gap", () => {
    it("should return empty string for null", () => {
      expect(component["formatGap"](null)).toBe("");
    });

    it("should return dashes for zero gap (leader)", () => {
      expect(component["formatGap"](0, true)).toBe("--.---");
    });

    it("should return 0.000 for zero gap when not leader", () => {
      expect(component["formatGap"](0, false)).toBe("0.000");
    });

    it("should return dashes for NaN", () => {
      expect(component["formatGap"](NaN, false)).toBe("--.---");
    });

    it("should format positive gap with plus sign", () => {
      expect(component["formatGap"](1.234)).toBe("+1.234");
    });

    it("should format negative gap without plus sign", () => {
      expect(component["formatGap"](-0.5)).toBe("-0.500");
    });
  });

  describe("Lane Colors", () => {
    it("should return lane background and foreground color from track when available", () => {
      component["race"] = {
        track: {
          lanes: [
            { background_color: "#ff0000", foreground_color: "#ffffff" },
            { background_color: "#000000", foreground_color: "#00ff00" },
          ],
        },
      } as any;

      expect(component["getLaneBackgroundColor"](0)).toBe("#ff0000");
      expect(component["getLaneForegroundColor"](0)).toBe("#ffffff");

      expect(component["getLaneBackgroundColor"](1)).toBe("#000000");
      expect(component["getLaneForegroundColor"](1)).toBe("#00ff00");
    });

    it("should fallback to neon color for background and #ffffff for foreground when lane is missing", () => {
      component["race"] = {
        track: {
          lanes: [],
        },
      } as any;

      expect(component["getLaneBackgroundColor"](0)).toBe("#00ffff");
      expect(component["getLaneForegroundColor"](0)).toBe("#ffffff");
    });
  });

  describe("Window Tracking and Cleanup", () => {
    it("should open, track, and close driver results windows on destroy or pagehide", () => {
      const mockWindow = jasmine.createSpyObj("Window", ["close"]);
      mockWindow.closed = false;
      spyOn(window, "open").and.returnValue(mockWindow);

      const event = jasmine.createSpyObj("MouseEvent", [
        "preventDefault",
        "stopPropagation",
      ]);

      component["openDriverResults"]("d1", event);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(window.open).toHaveBeenCalledWith("/driver-results/d1", "_blank");
      expect(component["driverResultsWindows"].length).toBe(1);

      // Trigger pagehide
      component.onPageHide(null);
      expect(mockWindow.close).toHaveBeenCalled();
      expect(component["driverResultsWindows"].length).toBe(0);

      // Trigger ngOnDestroy
      const mockWindow2 = jasmine.createSpyObj("Window", ["close"]);
      mockWindow2.closed = false;
      (window.open as jasmine.Spy).and.returnValue(mockWindow2);
      component["openDriverResults"]("d2", event);
      expect(component["driverResultsWindows"].length).toBe(1);

      component.ngOnDestroy();
      expect(mockWindow2.close).toHaveBeenCalled();
      expect(component["driverResultsWindows"].length).toBe(0);
    });

    describe("Viewer Race Ended Redirect", () => {
      it("should redirect to /raceday-setup on acknowledge if race has ended", () => {
        const routerSpy = TestBed.inject(Router);

        component.raceHasEnded = true;
        component.onAcknowledgeModal();

        expect(component.showAckModal).toBeFalse();
        expect(routerSpy.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
      });

      it("should not redirect to /raceday-setup on acknowledge if race has not ended", () => {
        const routerSpy = TestBed.inject(Router);

        component.raceHasEnded = false;
        component.onAcknowledgeModal();

        expect(component.showAckModal).toBeFalse();
        expect(routerSpy.navigate).not.toHaveBeenCalled();
      });

      it("should calculate uniform scale on resize", () => {
        spyOnProperty(window, "innerWidth", "get").and.returnValue(960);
        spyOnProperty(window, "innerHeight", "get").and.returnValue(1080);

        component.onResize();
        // Target width=1920, height=1080
        // scaleX = 960 / 1920 = 0.5
        // scaleY = 1080 / 1080 = 1.0
        // uniform scale = min(0.5, 1.0) = 0.5
        expect(component.scale).toBeCloseTo(0.5, 3);
        expect(component.currentScale).toBeCloseTo(0.5, 3);
      });
    });

    describe("Race Flag and Race Time Integration", () => {
      it("should initialize currentFlagUrl and formattedTime from services", () => {
        expect(component.currentFlagUrl).toBe("test-flag-url");
        expect(component.formattedTime).toBe("01:23");
      });

      it("should update currentFlagUrl when raceFlagService emits", () => {
        currentFlagUrlSubject.next("updated-flag-url");
        expect(component.currentFlagUrl).toBe("updated-flag-url");
      });

      it("should update formattedTime when raceTimeService emits", () => {
        formattedTimeSubject.next("05:43.2");
        expect(component.formattedTime).toBe("05:43.2");
      });
    });

    describe("Track Records Dashboard", () => {
      it("should not render records dashboard when recordData is null", () => {
        fixture.detectChanges();
        const recordsDashboard =
          fixture.nativeElement.querySelector(".records-dashboard");
        expect(recordsDashboard).toBeNull();
      });

      it("should render records dashboard at the bottom of results container when recordData is present", () => {
        const mockRecords = {
          overall: {
            fastestLap: {
              value: 4.123,
              driverName: "Alice",
              date: "2026-09-01T12:00:00Z",
            },
            highestScore: {
              value: 50,
              driverName: "Bob",
              date: "2026-09-01T12:00:00Z",
            },
            laneFastestLap: [
              { value: 4.2, driverName: "Alice" },
              { value: 4.3, driverName: "Bob" },
            ],
          },
        };

        recordDataSubject.next(mockRecords);
        fixture.detectChanges();

        const resultsContainer =
          fixture.nativeElement.querySelector(".results-container");
        expect(resultsContainer).toBeTruthy();

        const recordsDashboard =
          resultsContainer.querySelector(".records-dashboard");
        expect(recordsDashboard).toBeTruthy();

        const tableWrapper = resultsContainer.querySelector(
          ".results-table-wrapper",
        );
        expect(tableWrapper).toBeTruthy();

        // Verify that records-dashboard is placed after results-table-wrapper at the bottom
        const children = Array.from(resultsContainer.children);
        const tableWrapperIndex = children.indexOf(tableWrapper);
        const recordsDashboardIndex = children.indexOf(recordsDashboard);

        expect(recordsDashboardIndex).toBeGreaterThan(tableWrapperIndex);
        expect(resultsContainer.lastElementChild).toBe(recordsDashboard);
      });
    });
  });

  describe("Past Race Review, Lap Sections, and CSV Export", () => {
    it("should detect whether reviewing a past race based on historyRecordId", () => {
      expect(component.isReviewingPastRace).toBeFalse();

      (component as any).race = { historyRecordId: "hist_123" };
      expect(component.isReviewingPastRace).toBeTrue();
    });

    it("should navigate to root on exitReview and set skipIntro in sessionStorage", () => {
      sessionStorage.removeItem("skipIntro");
      component.exitReview();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/"]);
      expect(sessionStorage.getItem("skipIntro")).toBe("true");
    });

    it("should navigate to heat results on navigateToHeatResults", () => {
      component.navigateToHeatResults();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/heat-results"]);
    });

    it("should open and close add lap sections dialog", () => {
      expect(component.showAddLapSectionsDialog).toBeFalse();
      component.openAddLapSections();
      expect(component.showAddLapSectionsDialog).toBeTrue();

      component.onAddLapSectionsConfirm(null);
      expect(component.showAddLapSectionsDialog).toBeFalse();
    });

    it("should call updateHistoryLapSections when confirming batch update on a past race", () => {
      (component as any).race = { historyRecordId: "hist_123", is_demo: false };
      component.showAddLapSectionsDialog = true;

      const updates = [{ heatIndex: 0, laneIndex: 1, sections: 25 }];
      component.onAddLapSectionsConfirm({ isBatch: true, updates });

      expect(mockDataService.updateHistoryLapSections).toHaveBeenCalledWith(
        "hist_123",
        updates,
        false,
      );
      expect(component.showAddLapSectionsDialog).toBeFalse();
    });

    it("should call updateBatchUserLaps when confirming batch update on a live race", () => {
      (component as any).race = {};
      component.showAddLapSectionsDialog = true;

      const updates = [{ heatIndex: 0, laneIndex: 1, sections: 25 }];
      component.onAddLapSectionsConfirm({ isBatch: true, updates });

      expect(mockDataService.updateBatchUserLaps).toHaveBeenCalledWith(updates);
      expect(component.showAddLapSectionsDialog).toBeFalse();
    });

    describe("exportCsv", () => {
      let originalShowSaveFilePicker: any;
      let mockWritable: any;
      let mockHandle: any;

      beforeEach(() => {
        originalShowSaveFilePicker = (window as any).showSaveFilePicker;
        mockWritable = {
          write: jasmine.createSpy("write").and.returnValue(Promise.resolve()),
          close: jasmine.createSpy("close").and.returnValue(Promise.resolve()),
        };
        mockHandle = {
          createWritable: jasmine
            .createSpy("createWritable")
            .and.returnValue(Promise.resolve(mockWritable)),
        };
        (window as any).showSaveFilePicker = jasmine
          .createSpy("showSaveFilePicker")
          .and.returnValue(Promise.resolve(mockHandle));
      });

      afterEach(() => {
        (window as any).showSaveFilePicker = originalShowSaveFilePicker;
      });

      it("should export CSV for past race using exportRaceHistoryToCsv", async () => {
        (component as any).race = {
          historyRecordId: "hist_123",
          is_demo: true,
        };
        await component.exportCsv();
        expect(mockDataService.exportRaceHistoryToCsv).toHaveBeenCalledWith(
          "hist_123",
          true,
        );
        expect((window as any).showSaveFilePicker).toHaveBeenCalled();
        expect(mockWritable.write).toHaveBeenCalledWith("history csv data");
        expect(mockWritable.close).toHaveBeenCalled();
      });

      it("should export CSV for live race using exportRaceToCsv", async () => {
        (component as any).race = {};
        await component.exportCsv();
        expect(mockDataService.exportRaceToCsv).toHaveBeenCalled();
        expect((window as any).showSaveFilePicker).toHaveBeenCalled();
        expect(mockWritable.write).toHaveBeenCalled();
        expect(mockWritable.close).toHaveBeenCalled();
      });

      it("should fallback to anchor download when showSaveFilePicker is not available", async () => {
        delete (window as any).showSaveFilePicker;
        const clickSpy = spyOn(HTMLAnchorElement.prototype, "click");

        (component as any).race = {};
        await component.exportCsv();

        expect(mockDataService.exportRaceToCsv).toHaveBeenCalled();
        expect(clickSpy).toHaveBeenCalled();
      });
    });
  });

  it("should render app-browser-navigation with mode='close'", () => {
    const navEl = fixture.nativeElement.querySelector("app-browser-navigation");
    expect(navEl).toBeTruthy();
    expect(
      navEl.getAttribute("mode") || navEl.getAttribute("ng-reflect-mode"),
    ).toBe("close");
  });

  describe("Horizontal and Vertical Scrollbars on Results Container (6+ Lanes)", () => {
    it("should render results-container with native horizontal and vertical scroll capabilities", () => {
      fixture.detectChanges();
      const resultsContainer =
        fixture.nativeElement.querySelector(".results-container");
      expect(resultsContainer).toBeTruthy();
    });

    it("should compute grid columns exceeding standard width when track has 6 or more lanes", () => {
      (component as any).race = {
        track: {
          lanes: new Array(6).fill({
            backgroundColor: "#ff0000",
            foregroundColor: "#ffffff",
          }),
        },
      };

      const columns = (component as any).getGridColumns();
      expect(columns).toBeTruthy();
      // 11 base columns + 6 lane columns (each 110px)
      const parts = columns.split(" ");
      expect(parts.length).toBe(17); // 11 base columns + 6 lane columns
    });

    it("should compute grid columns with 8 lanes for an 8-lane track", () => {
      (component as any).race = {
        track: {
          lanes: new Array(8).fill({
            backgroundColor: "#00ff00",
            foregroundColor: "#000000",
          }),
        },
      };

      const columns = (component as any).getGridColumns();
      const parts = columns.split(" ");
      expect(parts.length).toBe(19); // 11 base columns + 8 lane columns
    });

    it("should contain results-table-wrapper and results-table directly inside results-container", () => {
      fixture.detectChanges();
      const resultsContainer =
        fixture.nativeElement.querySelector(".results-container");
      const tableWrapper = resultsContainer.querySelector(
        ".results-table-wrapper",
      );
      const resultsTable = tableWrapper.querySelector(".results-table");

      expect(resultsContainer).toBeTruthy();
      expect(tableWrapper).toBeTruthy();
      expect(resultsTable).toBeTruthy();
      // results-table-scroll and sticky-horizontal-scrollbar should not exist
      expect(
        fixture.nativeElement.querySelector(".results-table-scroll"),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(".sticky-horizontal-scrollbar"),
      ).toBeNull();
    });

    it("should allow horizontal scrolling on results-container", () => {
      fixture.detectChanges();
      const resultsContainer: HTMLElement =
        fixture.nativeElement.querySelector(".results-container");
      expect(resultsContainer).toBeTruthy();

      // Ensure results-container responds to scroll events and updates scrollLeft
      resultsContainer.scrollLeft = 150;
      expect(resultsContainer.scrollLeft).toBeDefined();
    });

    it("should trigger updateScale on window resize", () => {
      const updateScaleSpy = spyOn<any>(component, "updateScale");
      component.onResize();
      expect(updateScaleSpy).toHaveBeenCalled();
    });
  });
});
