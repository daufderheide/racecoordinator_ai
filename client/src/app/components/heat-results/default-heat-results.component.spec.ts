import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Pipe, PipeTransform } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { Router } from "@angular/router";
import { BehaviorSubject, of } from "rxjs";
import { CustomSelectComponent } from "@app/components/shared/custom-select/custom-select.component";
import { HeatDriverExpanderComponent } from "@app/components/shared/heat-driver-expander/heat-driver-expander.component";
import { TwinGraphsComponent } from "@app/components/shared/twin-graphs/twin-graphs.component";
import { DataService } from "@app/data.service";
import { CustomUI } from "@app/models/custom-ui";
import { Driver } from "@app/models/driver";
import { Race } from "@app/models/race";
import { Role } from "@app/models/role";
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

import { DefaultHeatResultsComponent } from "./default-heat-results.component";
import { heatResultsLayoutTemplate } from "./heat-results-layout.model";
import { HeatResultsHarness } from "./testing/heat-results.harness";

@Pipe({ name: "translate" })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe("DefaultHeatResultsComponent", () => {
  let component: DefaultHeatResultsComponent;
  let fixture: ComponentFixture<DefaultHeatResultsComponent>;
  let mockRaceConnectionService: any;
  let mockRaceService: any;
  let mockPrintService: any;
  let mockRouter: any;
  let currentFlagUrlSubject: BehaviorSubject<string>;
  let formattedTimeSubject: BehaviorSubject<string>;
  let mockRaceFlagService: any;
  let mockRaceTimeService: any;
  let mockTranslationService: any;
  let mockDataService: any;
  let mockAuthService: any;
  let customLayouts: BehaviorSubject<CustomUI[]>;

  beforeEach(async () => {
    mockRouter = {
      navigate: jasmine.createSpy("navigate"),
    };

    mockRaceConnectionService = {
      connect: jasmine.createSpy("connect"),
      disconnect: jasmine.createSpy("disconnect"),
      laps$: new BehaviorSubject<any>(null),
      standingsUpdate$: new BehaviorSubject<any>(null),
      driverRankings: new Map<string, number>(),
      raceState$: new BehaviorSubject<any>(0),
      raceTime$: new BehaviorSubject<any>({ time: 0 }),
    };

    mockRaceService = jasmine.createSpyObj("RaceService", [
      "getRace",
      "getCurrentHeat",
      "getHeats",
    ]);
    mockRaceService.currentHeat$ = of(null);
    mockRaceService.getHeats.and.returnValue([]);
    mockRaceService.participants$ = of([]);

    // Mock Setup Data
    const mockDriver1 = new Driver("d1", "Alice", "Ally", "");
    const mockDriver2 = new Driver("d2", "Bob", "Bobby", "");

    const hd1 = new DriverHeatData(
      "hd1",
      { driver: mockDriver1 } as any,
      0,
      mockDriver1,
    );
    hd1.addLapTime(1, 10.5, 10.5, 10.5, 10.5, 1);
    hd1.addLapTime(2, 10.2, 10.35, 10.35, 10.2, 2);

    const hd2 = new DriverHeatData(
      "hd2",
      { driver: mockDriver2 } as any,
      1,
      mockDriver2,
    );
    hd2.addLapTime(1, 11.1, 11.1, 11.1, 11.1, 1);
    hd2.addLapTime(2, 10.9, 11.0, 11.0, 10.9, 2);

    const mockHeat = new Heat("h1", 1, [hd1, hd2]);
    const mockRace = new Race(
      "r1",
      "Race 1",
      {
        lanes: [
          { background_color: "#ff0000" },
          { background_color: "#0000ff" },
        ],
      } as any,
      "RoundRobin",
    );

    mockRaceService.getRace.and.returnValue(mockRace);
    mockRaceService.getCurrentHeat.and.returnValue(mockHeat);

    mockPrintService = jasmine.createSpyObj("PrintService", ["print"]);

    currentFlagUrlSubject = new BehaviorSubject<string>("test-flag-url");
    formattedTimeSubject = new BehaviorSubject<string>("01:23");

    mockRaceFlagService = {
      getCurrentFlagUrl: jasmine
        .createSpy("getCurrentFlagUrl")
        .and.callFake(() => currentFlagUrlSubject.value),
      getFlagUrl: jasmine
        .createSpy("getFlagUrl")
        .and.returnValue("test-flag-url"),
      currentFlagUrl$: currentFlagUrlSubject.asObservable(),
    };

    mockRaceTimeService = {
      raceState: RaceState.RACING,
      raceState$: of(RaceState.RACING),
      get formattedTime() {
        return formattedTimeSubject.value;
      },
      formattedTime$: formattedTimeSubject.asObservable(),
    };

    mockTranslationService = {
      getCurrentLanguage: jasmine
        .createSpy("getCurrentLanguage")
        .and.returnValue(of("en")),
      translate: jasmine.createSpy("translate").and.callFake((k: string) => k),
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
    };

    mockAuthService = {
      currentRole: Role.VIEWER,
    };

    customLayouts = new BehaviorSubject<CustomUI[]>([]);
    await TestBed.configureTestingModule({
      imports: [DefaultHeatResultsComponent, MockTranslatePipe],
      providers: [
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: PrintService, useValue: mockPrintService },
        { provide: RaceFlagService, useValue: mockRaceFlagService },
        { provide: RaceTimeService, useValue: mockRaceTimeService },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: DataService,
          useValue: mockDataService,
        },
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        { provide: Router, useValue: mockRouter },
        {
          provide: CustomUiService,
          useValue: { customUIs$: customLayouts, isInitialized: () => true },
        },
        { provide: CustomWidgetService, useValue: null },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DefaultHeatResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("shows the selected saved heat in the custom layout during Race History review", () => {
    const previous = mockRaceService.getCurrentHeat() as Heat;
    const second = new Heat(
      "saved-h2",
      2,
      [previous.heatDrivers[1]],
      ["hd2"],
      true,
    );
    mockRaceService.getHeats.and.returnValue([previous, second]);
    mockRaceService.getRace.and.returnValue({
      ...mockRaceService.getRace(),
      historyRecordId: "saved-race",
    });
    component["loadRaceData"]();
    const saved = {
      ...heatResultsLayoutTemplate(),
      entity_id: "test-results-layout",
      name: "Club Results",
    };
    customLayouts.next([saved]);
    fixture.detectChanges();
    const layoutSelect = fixture.debugElement.query(
      By.css(".results-layout-picker app-custom-select"),
    ).componentInstance as CustomSelectComponent;
    layoutSelect.onChange(saved.entity_id);
    fixture.detectChanges();
    const heatSelect = fixture.debugElement.query(
      By.css(".heat-selector-widget app-custom-select"),
    ).componentInstance as CustomSelectComponent;
    heatSelect.onChange(1);
    fixture.detectChanges();

    expect(component.isReviewingPastRace).toBeTrue();
    expect(component.selectedHeatIndex).toBe(1);
    const table = (fixture.nativeElement as HTMLElement).querySelector(
      ".heat-standings-widget table",
    );
    expect(table?.textContent).toContain("Bobby");
    expect(table?.textContent).not.toContain("Ally");

    layoutSelect.onChange("");
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(".heat-standings-widget"),
    ).toBeNull();
  });

  it("should render dual graph containers in stacked layout with axis titles and dual legends", () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector(".rankings-graph")).toBeTruthy();
    expect(compiled.querySelector(".laptimes-graph")).toBeTruthy();

    const twinGraphsDebug = fixture.debugElement.query(
      By.directive(TwinGraphsComponent),
    );
    expect(twinGraphsDebug).toBeTruthy();
    expect(twinGraphsDebug.componentInstance.stacked).toBeTrue();

    // Verify top and bottom legends are rendered in stacked mode
    expect(compiled.querySelector(".top-legend")).toBeTruthy();
    expect(compiled.querySelector(".legend")).toBeTruthy();

    // Verify axis titles for both graphs are rendered (X and Y for each = 4 total)
    const axisTitles = compiled.querySelectorAll(".axis-title");
    expect(axisTitles.length).toBe(4);

    // Verify title above graphs is not rendered
    expect(compiled.querySelector(".graphs-section-title")).toBeNull();
  });

  it("should calculate ranking timeline correctly", () => {
    // Trigger graph update loop
    component.ngOnInit();

    expect(component["driverLines"].length).toBe(2);

    // Check first driver rank points
    const line1 = component["driverLines"][0];
    expect(line1.rankPoints.length).toBeGreaterThan(1);

    // Check points chronology ascending
    let prevX = -1;
    line1.rankPoints.forEach((p: any) => {
      expect(p.x).toBeGreaterThanOrEqual(prevX);
      prevX = p.x;
    });
  });

  it("should filter out Empty drivers from calculations", () => {
    const mockDriverEmpty = new Driver("d3", "Empty", "Empty", "");
    const hdEmpty = new DriverHeatData(
      "hdEmpty",
      { driver: mockDriverEmpty } as any,
      2,
      mockDriverEmpty,
    );

    const currentHeat = mockRaceService.getCurrentHeat();
    currentHeat.heatDrivers.push(hdEmpty);

    component.ngOnInit();

    // empty driver should be filtered
    expect(component["driverLines"].length).toBe(2);
  });

  it("should trigger PDF export with Heat Results and fullScroll enabled when exportPdf is confirmed", () => {
    component.exportPdf();
    expect(component.showPdfExportDialog).toBeTrue();

    component.onPdfExportConfirm({
      includeBackground: true,
      saveAsDefault: false,
    });

    expect(mockPrintService.print).toHaveBeenCalledWith(
      "Race 1-HeatResults",
      true,
      undefined,
      true,
    );
  });

  it("should pass groupNames to heat-driver-expander component when enabled", () => {
    (component as any).race = {
      name: "Group Race",
      group_options: {
        enabled: true,
        names: ["Novice Class", "Pro Class"],
      },
    };
    fixture.detectChanges();

    const expanderEl = fixture.nativeElement.querySelector(
      "app-heat-driver-expander",
    );
    expect(expanderEl).toBeTruthy();
  });

  it("should render empty state message when heatData is empty", () => {
    component["heatData"] = [];
    fixture.detectChanges();

    const noDataEl = fixture.nativeElement.querySelector(".no-heats-container");
    expect(noDataEl).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain("HR_NO_HEAT_DATA");
  });

  it("should open driver results window, track it, and close it on destroy or pagehide", () => {
    const mockWindow = jasmine.createSpyObj("Window", ["close"]);
    mockWindow.closed = false;
    spyOn(window, "open").and.returnValue(mockWindow);

    component["openDriverResults"]("d1");
    expect(window.open).toHaveBeenCalledWith("/driver-results/d1", "_blank");
    expect(component["driverResultsWindows"].length).toBe(1);

    // Call pagehide
    component.onPageHide(null);
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith();
    expect(mockWindow.close).toHaveBeenCalled();
    expect(component["driverResultsWindows"].length).toBe(0);

    // Test ngOnDestroy close
    mockRaceConnectionService.disconnect.calls.reset();
    const mockWindow2 = jasmine.createSpyObj("Window", ["close"]);
    mockWindow2.closed = false;
    (window.open as jasmine.Spy).and.returnValue(mockWindow2);
    component["openDriverResults"]("d2");
    expect(component["driverResultsWindows"].length).toBe(1);

    component.ngOnDestroy();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith();
    expect(mockWindow2.close).toHaveBeenCalled();
    expect(component["driverResultsWindows"].length).toBe(0);
  });

  it("shows the tech flags the server sent, also for a racer from a heat (#1262)", () => {
    const flag = {
      rule: "lap_ahead" as const,
      value: 10,
      unit: "percent" as const,
      laps: 3,
      other: 2,
    };
    component["participants"] = [
      { objectId: "p1", driver: { entity_id: "d1" }, techFlags: [flag] },
      { objectId: "p2", driver: { entity_id: "d2" }, techFlags: [] },
    ] as any;
    const fromHeat = (id: string) => ({ driver: { entity_id: id } }) as any;
    expect(component["techFlagsOf"](fromHeat("d1"))).toEqual([flag]);
    expect(component["techFlagsOf"](fromHeat("d2"))).toEqual([]);
    expect(component["techFlagsOf"](undefined)).toEqual([]);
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
  });

  describe("Heat Standings & Positions", () => {
    it("should resolve heat positions correctly from heat.standings", () => {
      const currentHeat = mockRaceService.getCurrentHeat();
      // hd2 is 1st, hd1 is 2nd
      currentHeat.standings = ["hd2", "hd1"];
      currentHeat.heatDrivers[0].rank = 0;
      currentHeat.heatDrivers[1].rank = 0;

      component["calculateHeatStandings"]();

      expect(component["heatData"].length).toBe(2);
      const row1 = component["heatData"].find(
        (d) => d.heatDriver.objectId === "hd1",
      )?.row;
      const row2 = component["heatData"].find(
        (d) => d.heatDriver.objectId === "hd2",
      )?.row;

      expect(row2?.rank).toBe(1);
      expect(row1?.rank).toBe(2);
    });

    it("should resolve heat positions directly from heatDriver.rank", () => {
      const currentHeat = mockRaceService.getCurrentHeat();
      currentHeat.standings = [];
      currentHeat.heatDrivers[0].rank = 2; // hd1
      currentHeat.heatDrivers[1].rank = 1; // hd2

      component["calculateHeatStandings"]();

      const row1 = component["heatData"].find(
        (d) => d.heatDriver.objectId === "hd1",
      )?.row;
      const row2 = component["heatData"].find(
        (d) => d.heatDriver.objectId === "hd2",
      )?.row;

      expect(row2?.rank).toBe(1);
      expect(row1?.rank).toBe(2);
    });

    it("should update heat positions when standingsUpdate$ emits", () => {
      const currentHeat = mockRaceService.getCurrentHeat();
      currentHeat.heatDrivers[0].rank = 1;
      currentHeat.heatDrivers[1].rank = 2;
      component["calculateHeatStandings"]();

      expect(
        component["heatData"].find((d) => d.heatDriver.objectId === "hd1")?.row
          .rank,
      ).toBe(1);
      expect(
        component["heatData"].find((d) => d.heatDriver.objectId === "hd2")?.row
          .rank,
      ).toBe(2);

      // Now server emits standings update swapping positions
      mockRaceConnectionService.driverRankings.set("hd1", 2);
      mockRaceConnectionService.driverRankings.set("hd2", 1);
      currentHeat.heatDrivers[0].rank = 2;
      currentHeat.heatDrivers[1].rank = 1;

      mockRaceConnectionService.standingsUpdate$.next({
        updates: [
          { objectId: "hd2", rank: 1 },
          { objectId: "hd1", rank: 2 },
        ],
      });

      expect(
        component["heatData"].find((d) => d.heatDriver.objectId === "hd1")?.row
          .rank,
      ).toBe(2);
      expect(
        component["heatData"].find((d) => d.heatDriver.objectId === "hd2")?.row
          .rank,
      ).toBe(1);
    });

    it("should default rank to 0 for unranked drivers instead of defaulting to 1", () => {
      const currentHeat = mockRaceService.getCurrentHeat();
      currentHeat.standings = [];
      currentHeat.heatDrivers[0].rank = 0;
      currentHeat.heatDrivers[1].rank = 0;
      mockRaceConnectionService.driverRankings.clear();

      component["calculateHeatStandings"]();

      const row1 = component["heatData"].find(
        (d) => d.heatDriver.objectId === "hd1",
      )?.row;
      const row2 = component["heatData"].find(
        (d) => d.heatDriver.objectId === "hd2",
      )?.row;

      expect(row1?.rank).toBe(0);
      expect(row2?.rank).toBe(0);
    });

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

  describe("Pacing and Trajectory Dialog", () => {
    it("should open trajectory comparison dialog when openHeatTrajectory is called", () => {
      const heatData = component["heatData"][0]; // Alice
      component.openHeatTrajectory(heatData);

      expect(component["showTrajectoryModal"]).toBeTrue();
      expect(component["trajectoryDriverAName"]).toBe("Ally");
      expect(component["trajectoryDriverALapTimes"]).toEqual([10.5, 10.2]);
      expect(component["trajectoryReferenceOptions"].length).toBe(1);
      expect(component["trajectoryReferenceOptions"][0].id).toBe("d2");
      expect(component["trajectoryReferenceOptions"][0].name).toBe("Bobby");
      expect(component["trajectoryReferenceOptions"][0].lapTimes).toEqual([
        11.1, 10.9,
      ]);
      expect(component["trajectoryInitialReferenceId"]).toBe("d2");

      component.closeTrajectoryDialog();
      expect(component["showTrajectoryModal"]).toBeFalse();
    });

    it("should trigger openHeatTrajectory when openTrajectory is emitted from heat-driver-expander", () => {
      spyOn(component, "openHeatTrajectory");
      const expanderDebugEl = fixture.debugElement.query(
        By.directive(HeatDriverExpanderComponent),
      );
      expect(expanderDebugEl).toBeTruthy();

      const testData = component["heatData"][0];
      expanderDebugEl.componentInstance.openTrajectory.emit(testData);

      expect(component.openHeatTrajectory).toHaveBeenCalledWith(testData);
    });

    it("should filter out empty drivers from reference options", () => {
      const emptyDriver = new Driver("empty_1", "Empty Lane", "Empty");
      const hdEmpty = new DriverHeatData(
        "hdEmpty",
        { driver: emptyDriver } as any,
        2,
        emptyDriver,
      );
      const currentHeat = mockRaceService.getCurrentHeat();
      currentHeat.heatDrivers.push(hdEmpty);

      const heatData = component["heatData"][0];
      component.openHeatTrajectory(heatData);

      expect(
        component["trajectoryReferenceOptions"].some(
          (opt) => opt.id === "empty_1" || opt.name === "Empty",
        ),
      ).toBeFalse();
    });

    it("should display app-ghost-trajectory-dialog in template when modal is open", () => {
      component["showTrajectoryModal"] = true;
      fixture.detectChanges();

      const dialogEl = fixture.nativeElement.querySelector(
        "app-ghost-trajectory-dialog",
      );
      expect(dialogEl).toBeTruthy();
    });

    it("should open trajectory dialog when clicking the trajectory button in the template", () => {
      expect(component["showTrajectoryModal"]).toBeFalse();

      const trajectoryBtn = fixture.nativeElement.querySelector(
        "app-heat-driver-expander .trajectory-btn",
      ) as HTMLButtonElement;
      expect(trajectoryBtn).toBeTruthy();

      trajectoryBtn.click();
      fixture.detectChanges();

      expect(component["showTrajectoryModal"]).toBeTrue();
      expect(component["trajectoryDriverAName"]).toBe("Ally");
      expect(component["trajectoryReferenceOptions"].length).toBe(1);

      const dialogEl = fixture.nativeElement.querySelector(
        "app-ghost-trajectory-dialog .trajectory-modal-container",
      );
      expect(dialogEl).toBeTruthy();
    });

    it("should open trajectory modal via component harness when trajectory button is clicked", async () => {
      const harness = await TestbedHarnessEnvironment.harnessForFixture(
        fixture,
        HeatResultsHarness,
      );

      expect(await harness.hasTrajectoryModal()).toBeFalse();
      expect(await harness.hasTrajectoryButton()).toBeTrue();

      await harness.clickTrajectoryButton();
      fixture.detectChanges();

      expect(await harness.hasTrajectoryModal()).toBeTrue();
    });
  });

  describe("raceStartTime and date header", () => {
    it("should return start_time_millis when present on race", () => {
      const explicitTime = 1788784800000;
      (component as any).race = {
        name: "Test Race",
        start_time_millis: explicitTime,
      };
      expect(component.raceStartTime.getTime()).toBe(explicitTime);
    });

    it("should render race-date-text when race and raceStartTime exist", () => {
      (component as any).race = {
        name: "Test Race",
        start_time_millis: 1788784800000,
      };
      fixture.detectChanges();

      const dateEl = fixture.nativeElement.querySelector(
        ".race-name-container .race-date-text",
      );
      expect(dateEl).toBeTruthy();
      expect(dateEl.textContent).toContain("26");
    });
  });

  describe("Past Race Review, Heat Selection, and Lap Sections", () => {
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

    it("should navigate to race results on navigateToRaceResults", () => {
      component.navigateToRaceResults();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/race-results"]);
    });

    it("should switch heat on onHeatSelected", () => {
      const mockH1 = new Heat("h1", 1, []);
      const mockH2 = new Heat("h2", 2, []);
      mockRaceService.getHeats.and.returnValue([mockH1, mockH2]);

      expect(component.heats.length).toBe(2);

      component.onHeatSelected(1);
      expect(component.selectedHeatIndex).toBe(1);
      expect((component as any).heat).toBe(mockH2);
    });

    it("should configure heat selector with extendToPageBottom and fitWidestOption", () => {
      const mockH1 = new Heat("h1", 1, []);
      const mockH2 = new Heat("h2", 2, []);
      mockRaceService.getHeats.and.returnValue([mockH1, mockH2]);
      fixture.detectChanges();

      const selectDebug = fixture.debugElement.query(
        By.directive(CustomSelectComponent),
      );
      expect(selectDebug).toBeTruthy();
      const selectInst = selectDebug.componentInstance as CustomSelectComponent;
      expect(selectInst.extendToPageBottom()).toBeTrue();
      expect(selectInst.fitWidestOption()).toBeTrue();
    });

    it("should filter heats after the current heat during an active race", () => {
      const h1 = new Heat("h1", 1, []);
      const h2 = new Heat("h2", 2, []);
      const h3 = new Heat("h3", 3, []);
      const h4 = new Heat("h4", 4, []);
      mockRaceService.getHeats.and.returnValue([h1, h2, h3, h4]);
      mockRaceService.getCurrentHeat.and.returnValue(h2);

      expect(component.selectableHeats).toEqual([h1, h2]);
      expect(component.isCurrentHeat(h1)).toBeFalse();
      expect(component.isCurrentHeat(h2)).toBeTrue();
      expect(component.isCurrentHeat(h3)).toBeFalse();
      expect(component.getHeatIndex(h2)).toBe(1);
    });

    it("should allow all heats when reviewing a past race or when race is over", () => {
      const h1 = new Heat("h1", 1, []);
      const h2 = new Heat("h2", 2, []);
      const h3 = new Heat("h3", 3, []);
      mockRaceService.getHeats.and.returnValue([h1, h2, h3]);
      mockRaceService.getCurrentHeat.and.returnValue(h1);

      // Reviewing past race
      (component as any).race = { historyRecordId: "hist_123" };
      expect(component.isReviewingPastRace).toBeTrue();
      expect(component.selectableHeats).toEqual([h1, h2, h3]);
      expect(component.isCurrentHeat(h1)).toBeFalse();

      // Live race over via raceState
      (component as any).race = {};
      mockRaceTimeService.raceState = RaceState.RACE_OVER;
      expect(component.isRaceOver).toBeTrue();
      expect(component.selectableHeats).toEqual([h1, h2, h3]);
      expect(component.isCurrentHeat(h1)).toBeFalse();

      // Live race over via raceHasEnded
      mockRaceTimeService.raceState = RaceState.RACING;
      component.raceHasEnded = true;
      expect(component.isRaceOver).toBeTrue();
      expect(component.selectableHeats).toEqual([h1, h2, h3]);
    });

    it("should return all heats if currentHeat is not set", () => {
      const h1 = new Heat("h1", 1, []);
      const h2 = new Heat("h2", 2, []);
      mockRaceService.getHeats.and.returnValue([h1, h2]);
      mockRaceService.getCurrentHeat.and.returnValue(undefined);

      expect(component.selectableHeats).toEqual([h1, h2]);
    });

    it("should reset selected heat to current heat if pointing to a filtered-out heat", () => {
      const h1 = new Heat("h1", 1, []);
      const h2 = new Heat("h2", 2, []);
      const h3 = new Heat("h3", 3, []);
      mockRaceService.getHeats.and.returnValue([h1, h2, h3]);
      mockRaceService.getCurrentHeat.and.returnValue(h2);

      component.selectedHeatIndex = 2; // h3 is not selectable
      (component as any).loadRaceData();

      expect(component.selectedHeatIndex).toBe(1); // falls back to h2 (index 1)
      expect((component as any).heat).toBe(h2);
    });

    it("should render selectable heats in dropdown and label current heat", () => {
      const h1 = new Heat("h1", 1, []);
      const h2 = new Heat("h2", 2, []);
      const h3 = new Heat("h3", 3, []);
      mockRaceService.getHeats.and.returnValue([h1, h2, h3]);
      mockRaceService.getCurrentHeat.and.returnValue(h2);
      mockRaceTimeService.raceState = RaceState.RACING;
      fixture.detectChanges();

      const optionEls =
        fixture.nativeElement.querySelectorAll("app-custom-option");
      expect(optionEls.length).toBe(2);
      expect(optionEls[0].textContent).toContain("HR_TITLE");
      expect(optionEls[0].textContent).not.toContain("HR_CURRENT_HEAT_BADGE");
      expect(optionEls[1].textContent).toContain("HR_TITLE");
      expect(optionEls[1].textContent).toContain("HR_CURRENT_HEAT_BADGE");
    });

    it("should open and close add lap sections dialog", () => {
      expect(component.showAddLapSectionsDialog).toBeFalse();
      component.openAddLapSections();
      expect(component.showAddLapSectionsDialog).toBeTrue();

      component.onAddLapSectionsConfirm(null);
      expect(component.showAddLapSectionsDialog).toBeFalse();
    });

    it("should call updateHistoryLapSections when confirming batch update on past race", () => {
      (component as any).race = { historyRecordId: "hist_456", is_demo: true };
      component.showAddLapSectionsDialog = true;

      const updates = [{ heatIndex: 0, laneIndex: 0, sections: 50 }];
      component.onAddLapSectionsConfirm({ isBatch: true, updates });

      expect(mockDataService.updateHistoryLapSections).toHaveBeenCalledWith(
        "hist_456",
        updates,
        true,
      );
      expect(component.showAddLapSectionsDialog).toBeFalse();
    });

    it("should call updateBatchUserLaps when confirming batch update on live race", () => {
      (component as any).race = {};
      component.showAddLapSectionsDialog = true;

      const updates = [{ heatIndex: 0, laneIndex: 0, sections: 50 }];
      component.onAddLapSectionsConfirm({ isBatch: true, updates });

      expect(mockDataService.updateBatchUserLaps).toHaveBeenCalledWith(updates);
      expect(component.showAddLapSectionsDialog).toBeFalse();
    });
  });

  it("should render app-browser-navigation with mode='close'", () => {
    const navEl = fixture.nativeElement.querySelector("app-browser-navigation");
    expect(navEl).toBeTruthy();
    expect(
      navEl.getAttribute("mode") || navEl.getAttribute("ng-reflect-mode"),
    ).toBe("close");
  });
});
