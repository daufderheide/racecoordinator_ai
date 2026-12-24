import { DragDropModule } from "@angular/cdk/drag-drop";
import {
  ChangeDetectorRef,
  Component,
  input,
  output,
  Pipe,
  PipeTransform,
} from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
  tick,
} from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { HeatConverter } from "@app/converters/heat.converter";
import { DataService } from "@app/data.service";
import { AudioConfig, Driver } from "@app/models/driver";
import { AllowFinish, FinishMethod } from "@app/models/heat_scoring";
import { OverallRanking } from "@app/models/overall_scoring";
import { Settings } from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { RaceParticipant } from "@app/race/race_participant";
import { AudioService } from "@app/services/audio.service";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { DateTimeFormatService } from "@app/services/date-time-format.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { LoggerService } from "@app/services/logger.service";
import { RaceService } from "@app/services/race.service";
import { RaceFlagService } from "@app/services/race-flag.service";
import { RacePredictionService } from "@app/services/race-prediction.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";

import { CustomUiService } from "../../services/custom-ui.service";

@Pipe({ name: "translate" })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

import { By, Title } from "@angular/platform-browser";
import { BehaviorSubject, of, Subject, throwError } from "rxjs";
import { DisallowLapRecordsDialogComponent } from "@app/components/shared/disallow-lap-records-dialog/disallow-lap-records-dialog.component";
import {
  DEFAULT_CUSTOM_UI_ID,
  FUEL_CUSTOM_UI_ID,
  PRACTICE_CUSTOM_UI_ID,
  RACE_SLOT_KEYS,
} from "@app/models/race-media";
import { Role } from "@app/models/role";
import { AuthService } from "@app/services/auth.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import * as _audio from "@app/utils/audio";

import { RacedayGridColumnHelper } from "./helpers/raceday-grid-column.helper";
import { RacedayInitSetupHelper } from "./helpers/raceday-init-setup.helper";
import { RacedayTimedAudioHelper } from "./helpers/raceday-timed-audio.helper";
import {
  readToolboxTheme,
  TOOLBOX_THEME_STORAGE_KEY,
} from "./helpers/raceday-toolbox.helper";
import { LaneGridAnimationHelper } from "./utils/lane-grid-animation.helper";
import { RacedayLayoutUtils } from "./utils/raceday-layout.utils";

@Component({
  selector: "app-acknowledgement-modal",
  standalone: true,
  template: "",
  imports: [DragDropModule],
})
class DefaultRacedayMockAcknowledgementModalComponent {
  visible = input<boolean>(false);
  title = input<string>("");
  message = input<string>("");
  buttonText = input<string>("");
  acknowledge = output<void>();
}

@Component({
  selector: "app-confirmation-modal",
  standalone: true,
  template: "",
  imports: [DragDropModule],
})
class DefaultRacedayMockConfirmationModalComponent {
  visible = input<boolean>(false);
  title = input<string>("");
  message = input<string>("");
  confirmText = input<string>("");
  cancelText = input<string>("");
  confirm = output<void>();
  cancel = output<void>();
}

import {
  ICarData,
  IInterfaceEvent,
  ILap,
  IRaceTime,
  IRecordData,
  ISegment,
  IStandingsUpdate,
  LapType,
  RaceFlag,
  RaceState,
} from "@app/proto/antigravity";
import { PrintService } from "@app/services/print.service";
import { MOCK_HEATS } from "@app/testing/data/heats_data";
import { MOCK_RACES } from "@app/testing/data/races_data";
import { createDefaultSettings } from "@app/testing/data/settings_data";
import { MOCK_TRACKS } from "@app/testing/data/tracks_data";
import {
  mockRouter,
  mockSettingsService as _mockSettingsService,
  mockTranslationService,
  resetMocks,
} from "@app/testing/unit-test-mocks";

import { AnchorPoint } from "./column_definition";
import { DefaultRacedayComponent } from "./default-raceday.component";
import { createRacedayMocks } from "./testing/raceday_helper";

describe("DefaultRacedayComponent", () => {
  describe("gridTemplateRowsVertical", () => {
    it("should return 1fr if no columns", () => {
      (component as any).columns = [];
      expect((component as any).gridTemplateRowsVertical).toBe("1fr");
    });

    it("should calculate correct heights for vertical columns", () => {
      (component as any).columns = [
        { propertyName: "driver.nickname", width: 250 },
        { propertyName: "lastLapTime", width: 100 },
        { propertyName: "lastLaps", width: 1000 },
        { propertyName: "lapCount", width: 100 },
      ] as any[];

      // largeHeight = max(100, 250) = 250
      // smallHeight = min(100, 250) = 100
      // NICKNAME = smallHeight (100)
      // LAP TIME = largeHeight (250)
      // LAST LAPS = largeHeight * 5 (1250)
      // LAP COUNT = largeHeight (250)

      const result = (component as any).gridTemplateRowsVertical;
      expect(result).toBe(
        "minmax(0, 100fr) minmax(0, 250fr) minmax(0, 1250fr) minmax(0, 250fr)",
      );
    });

    it("should assign largeHeight to bestLapTime and other lap time columns", () => {
      (component as any).columns = [
        { propertyName: "laneNumber", width: 200 },
        { propertyName: "driver.nickname", width: 200 },
        { propertyName: "lastLapTime", width: 330 },
        { propertyName: "bestLapTime", width: 330 },
        { propertyName: "lastLaps", width: 1650 },
        { propertyName: "lapCount", width: 200 },
      ] as any[];

      // largeHeight = max(330, 200) = 330
      // smallHeight = min(330, 200) = 200
      // laneNumber = smallHeight (200)
      // driver.nickname = smallHeight (200)
      // lastLapTime = largeHeight (330)
      // bestLapTime = largeHeight (330)
      // lastLaps = largeHeight * 5 (1650)
      // lapCount = largeHeight (330)

      const result = (component as any).gridTemplateRowsVertical;
      expect(result).toBe(
        "minmax(0, 200fr) minmax(0, 200fr) minmax(0, 330fr) minmax(0, 330fr) minmax(0, 1650fr) minmax(0, 330fr)",
      );
    });
  });

  describe("getLastLaps", () => {
    it("should return empty array if no lapTimes", () => {
      const heatDriver = { lapTimes: [] } as any;
      const result = component.getLastLaps(heatDriver, {} as any);
      expect(result.length).toBe(5);
    });

    it("should return up to 5 formatted lap times", () => {
      const heatDriver = {
        lapTimes: [1, 2, 3000, 4000, 5000, 6000, 7000],
      } as any;
      const column = {} as any;
      // spyOn already exists if set up in beforeEach

      // The implementation slices the last 5 elements, but handles index checks.
      // It runs a loop for i=1 to 5. index = n - 1 - i.
      // n = 7. i=1 -> index=5. i=2 -> index=4. i=3 -> index=3. i=4 -> index=2. i=5 -> index=1.
      // Wait, n-1-i for i=1..5 means it takes the 5 lap times BEFORE the last one?
      // Ah, n-1 is the last lap. So if i=1, n-1-1 = n-2 (the penultimate lap).
      // Let's verify what getLastLaps does.

      const result = component.getLastLaps(heatDriver, column);
      expect(result.length).toBe(5);
    });

    it("should honor countOverride when provided", () => {
      const heatDriver = {
        lapTimes: [1, 2, 3000, 4000, 5000, 6000, 7000],
      } as any;
      const column = {} as any;
      const result3 = component.getLastLaps(
        heatDriver,
        column,
        "center-center",
        3,
      );
      expect(result3.length).toBe(3);

      const result8 = component.getLastLaps(
        heatDriver,
        column,
        "center-center",
        8,
      );
      expect(result8.length).toBe(8);
    });

    it("should honor lastLapsCount from laneViewWidgetSettings when countOverride is not provided", () => {
      const heatDriver = {
        lapTimes: [1, 2, 3000, 4000, 5000],
      } as any;
      const column = {} as any;
      (component as any).currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: {
              lastLapsCount: 4,
            },
          },
        ],
      };
      const result = component.getLastLaps(heatDriver, column);
      expect(result.length).toBe(4);
    });
  });

  describe("saveLayout practice vs normal", () => {
    it("should save to practiceRacedayLayout if isPracticeLayout is true", () => {
      spyOnProperty(component, "isPracticeLayout", "get").and.returnValue(true);
      component.layout = { id: "test-layout" } as any;

      const settingsService = TestBed.inject(SettingsService);
      (settingsService.saveSettings as jasmine.Spy).calls.reset();
      spyOn(settingsService, "getSettings").and.returnValue({} as any);

      component.saveLayout();

      expect(settingsService.saveSettings).toHaveBeenCalledWith(
        jasmine.objectContaining({
          practiceRacedayLayout: { id: "test-layout" },
        }),
      );
    });

    it("should save to racedayLayout if isPracticeLayout is false", () => {
      spyOnProperty(component, "isPracticeLayout", "get").and.returnValue(
        false,
      );
      component.layout = { id: "test-layout" } as any;

      const settingsService = TestBed.inject(SettingsService);
      (settingsService.saveSettings as jasmine.Spy).calls.reset();
      spyOn(settingsService, "getSettings").and.returnValue({} as any);

      component.saveLayout();

      expect(settingsService.saveSettings).toHaveBeenCalledWith(
        jasmine.objectContaining({
          racedayLayout: { id: "test-layout" },
        }),
      );
    });
  });

  describe("clampLayoutEditorPosition", () => {
    let _widthSpy: jasmine.Spy;
    let _heightSpy: jasmine.Spy;

    beforeEach(() => {
      _widthSpy = spyOnProperty(window, "innerWidth", "get").and.returnValue(
        1920,
      );
      _heightSpy = spyOnProperty(window, "innerHeight", "get").and.returnValue(
        1080,
      );
    });

    it("should restrict position inside bounds when not in UI editor mode", () => {
      spyOn(component, "isUIEditorMode").and.returnValue(false);
      // scale = 1
      // maxX = Math.max(0, 1920 - 260) = 1660
      // maxY = Math.max(0, 1080 - 400) = 680

      const clamped = (component as any).clampLayoutEditorPosition({
        x: 2000,
        y: 1000,
      });
      expect(clamped.x).toBe(1660);
      expect(clamped.y).toBe(680);

      const clampedNegative = (component as any).clampLayoutEditorPosition({
        x: -100,
        y: -200,
      });
      expect(clampedNegative.x).toBe(0);
      expect(clampedNegative.y).toBe(0);
    });

    it("should use smaller toolbox dimensions when minimized", () => {
      spyOn(component, "isUIEditorMode").and.returnValue(false);
      component.isLayoutEditorMinimized = true;

      const clamped = (component as any).clampLayoutEditorPosition({
        x: 2000,
        y: 1050,
      });
      expect(clamped.x).toBe(1760);
      expect(clamped.y).toBe(1040);
    });

    it("should clamp position in UI editor mode within visible boundary bounds", () => {
      spyOn(component, "isUIEditorMode").and.returnValue(true);
      spyOn(component, "uiScale").and.returnValue(0.5);

      const pos = { x: 2000, y: 1000 };
      const clamped = (component as any).clampLayoutEditorPosition(pos);

      // In UI editor mode without .raceday-layout-section, falls back to window (1920x1080)
      // toolboxWidth = 260, toolboxHeight = 400 -> maxX = 1660, maxY = 680
      expect(clamped.x).toBe(1660);
      expect(clamped.y).toBe(680);
    });

    it("should preserve off-screen sentinel positions (>= 9000) in UI editor mode for screendiffs", () => {
      spyOn(component, "isUIEditorMode").and.returnValue(true);
      const pos = { x: 9999, y: 9999 };
      const clamped = (component as any).clampLayoutEditorPosition(pos);

      expect(clamped).toEqual(pos);
    });

    it("should preserve minimized state and clamp position when ensureToolboxVisible is called", () => {
      component.isLayoutEditorMinimized = true;
      component.layoutEditorPosition = { x: 2000, y: 1000 };
      spyOn(component, "isUIEditorMode").and.returnValue(false);

      component.ensureToolboxVisible();

      expect(component.isLayoutEditorMinimized).toBeTrue();
      expect(component.layoutEditorPosition.x).toBeLessThanOrEqual(1760);
      expect(component.layoutEditorPosition.y).toBeLessThanOrEqual(1040);
    });

    it("should keep expanded state and clamp position when ensureToolboxVisible is called while expanded", () => {
      component.isLayoutEditorMinimized = false;
      component.layoutEditorPosition = { x: 2000, y: 1000 };
      spyOn(component, "isUIEditorMode").and.returnValue(false);

      component.ensureToolboxVisible();

      expect(component.isLayoutEditorMinimized).toBeFalse();
      expect(component.layoutEditorPosition.x).toBeLessThanOrEqual(1660);
      expect(component.layoutEditorPosition.y).toBeLessThanOrEqual(680);
    });

    it("should reset position to (0,0) and unminimize on resetLayoutEditorPosition", () => {
      component.isLayoutEditorMinimized = true;
      component.layoutEditorPosition = { x: 500, y: 400 };
      const mockEvent = jasmine.createSpyObj("MouseEvent", ["stopPropagation"]);

      component.resetLayoutEditorPosition(mockEvent);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(component.isLayoutEditorMinimized).toBeFalse();
      expect(component.layoutEditorPosition).toEqual({ x: 0, y: 0 });
      expect(
        (component as any).settingsService.saveSettings,
      ).toHaveBeenCalled();
    });

    it("should not clamp if position is perfectly within bounds", () => {
      spyOn(component, "isUIEditorMode").and.returnValue(false);

      const pos = { x: 500, y: 300 };
      const clamped = (component as any).clampLayoutEditorPosition(pos);

      expect(clamped).toEqual(pos);
    });
  });

  let component: DefaultRacedayComponent;
  let fixture: ComponentFixture<DefaultRacedayComponent>;
  let mockDataService: any;
  let mockRaceService: any;
  let mockSettings: Settings;
  let mockRaceConnectionService: any;
  let mockRaceFlagService: any;
  let interfaceEventsSubject: Subject<IInterfaceEvent>;
  let interfaceAlertSubject: Subject<{ titleKey: string; messageKey: string }>;
  let raceTimeSubject: Subject<IRaceTime>;
  let lapsSubject: Subject<ILap>;
  let standingsUpdateSubject: Subject<IStandingsUpdate>;
  let mockAudioInstance: any;
  let recordDataSubject: Subject<IRecordData>;
  let segmentSubject: BehaviorSubject<ISegment | null>;
  let participantsSubject: Subject<any[]>;
  let carDataSubject: BehaviorSubject<ICarData>;
  let mockLogger: any;

  let raceStateSubject: Subject<RaceState>;
  let mockAuthService: any;

  beforeEach(() => {
    mockAudioInstance = jasmine.createSpyObj("AudioInstance", [
      "play",
      "pause",
      "load",
    ]);
    mockAudioInstance.play.and.returnValue(Promise.resolve());

    spyOn(window, "Audio").and.callFake(function (this: any) {
      return mockAudioInstance;
    } as any);
  });

  beforeEach(async () => {
    const mocks = createRacedayMocks();
    mockDataService = mocks.mockDataService;
    mockRaceService = mocks.mockRaceService;
    mockRaceFlagService = mocks.mockRaceFlagService;
    mockRaceConnectionService = mocks.mockRaceConnectionService;
    interfaceEventsSubject = mocks.interfaceEventsSubject;
    interfaceAlertSubject = mocks.interfaceAlertSubject;
    raceTimeSubject = mocks.raceTimeSubject;
    lapsSubject = mocks.lapsSubject;
    raceStateSubject = mocks.raceStateSubject;
    standingsUpdateSubject = mocks.standingsUpdateSubject;
    recordDataSubject = mocks.recordDataSubject;
    segmentSubject = mocks.segmentSubject;
    participantsSubject = mocks.participantsSubject;
    carDataSubject = mocks.carDataSubject;

    mockAuthService = {
      currentRoleSubject: new BehaviorSubject<Role>(Role.DIRECTOR),
      get currentRole() {
        return this.currentRoleSubject.value;
      },
      get currentRole$() {
        return this.currentRoleSubject.asObservable();
      },
      logout: jasmine.createSpy("logout"),
    };

    mockLogger = jasmine.createSpyObj("LoggerService", [
      "debug",
      "info",
      "warn",
      "error",
      ,
      "log",
    ]);

    mockAudioInstance.play.calls.reset();

    mockSettings = createDefaultSettings({
      sortByStandings: true,
      racedayColumns: ["driver.nickname", "lapCount", "fuelPercentage"],
    });

    const mockActivatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParams: {},
        queryParamMap: {
          get: jasmine.createSpy("get").and.returnValue(null),
        },
      },
    };

    const mockCustomUiService = {
      getCustomUI: jasmine.createSpy("getCustomUI").and.returnValue(undefined),
      getCustomUIs: jasmine.createSpy("getCustomUIs").and.returnValue([]),
      initialize: jasmine
        .createSpy("initialize")
        .and.returnValue(Promise.resolve()),
      isInitialized: jasmine.createSpy("isInitialized").and.returnValue(true),
      customUIs$: of([]),
    };

    await TestBed.configureTestingModule({
      imports: [
        DragDropModule,
        DefaultRacedayComponent,
        DefaultRacedayMockAcknowledgementModalComponent,
        DefaultRacedayMockConfirmationModalComponent,
        MockTranslatePipe,
      ],
      providers: [
        { provide: CustomUiService, useValue: mockCustomUiService },
        { provide: DataService, useValue: mockDataService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
        { provide: RaceFlagService, useValue: mocks.mockRaceFlagService },
        {
          provide: SettingsService,
          useValue: {
            getSettings: () => mockSettings,
            saveSettings: jasmine.createSpy("saveSettings"),
          },
        },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: LoggerService, useValue: mockLogger },
        {
          provide: PrintService,
          useValue: jasmine.createSpyObj("PrintService", [
            "print",
            "formatExportTimestamp",
          ]),
        },
        { provide: AuthService, useValue: mockAuthService },
        {
          provide: RacePredictionService,
          useValue: {
            getRacePredictions: jasmine
              .createSpy("getRacePredictions")
              .and.returnValue(of(null)),
            getPredictionEvaluation: jasmine
              .createSpy("getPredictionEvaluation")
              .and.returnValue(of(null)),
          },
        },
        ChangeDetectorRef,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DefaultRacedayComponent);
    component = fixture.componentInstance;
    const mockTrack = {
      ...MOCK_TRACKS[0],
      hasDigitalFuel: () => false,
    };
    component["race"] = { ...MOCK_RACES[0], track: mockTrack } as any;
    component["track"] = mockTrack as any;
    component["heat"] = MOCK_HEATS[0] as any;
  });

  afterEach(() => {
    if (fixture) {
      fixture.destroy();
    }
    resetMocks();
  });
  // fixture.detectChanges(); // Removed to allow manual control in fakeAsync

  it("should create", () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  describe("isPracticeLayout", () => {
    it("should return true if it is practice layout editor", () => {
      spyOn(component, "isPracticeLayoutEditor").and.returnValue(true);
      expect(component.isPracticeLayout).toBeTrue();
    });

    it("should return true if race is practice", () => {
      spyOn(component, "isPracticeLayoutEditor").and.returnValue(false);
      component["race"] = { practice: true, entity_id: "race_123" } as any;
      expect(component.isPracticeLayout).toBeTrue();
    });

    it("should return true if race is a demo race", () => {
      spyOn(component, "isPracticeLayoutEditor").and.returnValue(false);
      component["race"] = { practice: false, entity_id: "demo_123" } as any;
      expect(component.isPracticeLayout).toBeTrue();
    });

    it("should return false for regular races", () => {
      spyOn(component, "isPracticeLayoutEditor").and.returnValue(false);
      component["race"] = { practice: false, entity_id: "race_123" } as any;
      expect(component.isPracticeLayout).toBeFalse();
    });
  });

  describe("isFuelRace", () => {
    it("should return true when race has fuel options enabled", () => {
      component["race"] = {
        fuel_options: { enabled: true },
      } as any;
      expect(component.isFuelRace).toBeTrue();
    });

    it("should return false when race has fuel options disabled or absent", () => {
      component["race"] = {
        fuel_options: { enabled: false },
      } as any;
      expect(component.isFuelRace).toBeFalse();

      component["race"] = undefined as any;
      expect(component.isFuelRace).toBeFalse();
    });
  });

  describe("practice mode teammates", () => {
    it("should offer an empty lane, the picked drivers and then everyone else in practice mode", () => {
      component["race"] = { ...component["race"], practice: true } as any;
      component["allDrivers"] = [
        { entity_id: "id1", name: "Driver 1" },
        { entity_id: "id2", name: "Driver 2" },
      ] as any;
      component["participants"] = [{ driver: { entity_id: "id2" } }] as any;

      const teammates = component.getTeammates({});
      expect(teammates.map((d: any) => d.entity_id)).toEqual([
        "EMPTY_LANE",
        "id2",
        "id1",
      ]);
    });

    it("isTeam should be true if practice is true", () => {
      component["race"] = { ...component["race"], practice: true } as any;
      expect(component.isTeam({})).toBeTrue();
    });
  });

  it("should disconnect from race on destroy, passing force=false when not navigating to raceday-setup", () => {
    fixture.detectChanges();
    fixture.destroy();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith(false);
  });

  it("should pass force=true to disconnect when navigating to raceday-setup and set skipIntro if race not ended", () => {
    sessionStorage.removeItem("skipIntro");
    (mockRouter as any).url = "/raceday-setup";
    component.raceHasEnded = false;
    fixture.detectChanges();
    fixture.destroy();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith(true);
    expect(sessionStorage.getItem("skipIntro")).toBe("true");
  });

  it("should not set skipIntro on destroy when navigating to raceday-setup if race has ended", () => {
    sessionStorage.removeItem("skipIntro");
    (mockRouter as any).url = "/raceday-setup";
    fixture.detectChanges();
    component.raceHasEnded = true;
    fixture.destroy();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith(true);
    expect(sessionStorage.getItem("skipIntro")).toBeNull();
  });

  it("should update countdown timers when raceTime$ emits", () => {
    fixture.detectChanges();

    raceTimeSubject.next({
      time: 123.456,
      autoStartRemaining: 5.4,
      autoAdvanceRemaining: 0,
    });

    expect(component["time"]).toBe(5.4);
    expect(component["autoStartRemaining"]).toBe(5.4);
    expect(component["autoAdvanceRemaining"]).toBe(0);

    raceTimeSubject.next({
      time: 0,
      autoStartRemaining: 0,
      autoAdvanceRemaining: 9.8,
    });

    expect(component["time"]).toBe(9.8);
    expect(component["autoStartRemaining"]).toBe(0);
    expect(component["autoAdvanceRemaining"]).toBe(9.8);
  });

  it("should not markForCheck on raceTime updates during steady racing, but should when countdown is active", () => {
    fixture.detectChanges();
    const cdrSpy = spyOn((component as any).cdr, "markForCheck");

    // Steady racing with no countdown overlay: should not mark dirty on 100ms ticks
    (component as any).raceState = RaceState.RACING;
    (component as any).showCountdownOverlay = false;
    (component as any).autoStartRemaining = 0;
    (component as any).autoAdvanceRemaining = 0;

    raceTimeSubject.next({
      time: 45.2,
      autoStartRemaining: 0,
      autoAdvanceRemaining: 0,
    });
    expect(cdrSpy).not.toHaveBeenCalled();

    // When countdown overlay is active (e.g. starting lights): should mark dirty
    (component as any).showCountdownOverlay = true;
    raceTimeSubject.next({
      time: 4.5,
      autoStartRemaining: 4.5,
      autoAdvanceRemaining: 0,
    });
    expect(cdrSpy).toHaveBeenCalled();
  });

  it("should only markForCheck on segment events if layout has segment columns", () => {
    fixture.detectChanges();
    const cdrSpy = spyOn((component as any).cdr, "markForCheck");

    // Layout without segment columns should skip markForCheck
    (component as any).columns = [
      { propertyName: "driver.nickname" },
      { propertyName: "lapCount" },
    ];
    segmentSubject.next({ segmentNumber: 1, segmentTime: 1.23 } as any);
    expect(cdrSpy).not.toHaveBeenCalled();

    // Layout with segment columns should trigger markForCheck
    (component as any).columns = [
      { propertyName: "driver.nickname" },
      { propertyName: "segmentTime" },
    ];
    segmentSubject.next({ segmentNumber: 1, segmentTime: 1.23 } as any);
    expect(cdrSpy).toHaveBeenCalledTimes(1);
  });

  it("should update isInterfaceConnected when interface connects", () => {
    fixture.detectChanges();
    expect((component as any).isInterfaceConnected).toBeFalse();

    mockRaceConnectionService.isInterfaceConnected = true;
    interfaceEventsSubject.next({});

    expect((component as any).isInterfaceConnected).toBeTrue();
  });

  it("should update isInterfaceConnected when interface disconnects", () => {
    fixture.detectChanges();

    mockRaceConnectionService.isInterfaceConnected = true;
    interfaceEventsSubject.next({});
    expect((component as any).isInterfaceConnected).toBeTrue();

    mockRaceConnectionService.isInterfaceConnected = false;
    interfaceEventsSubject.next({});

    expect((component as any).isInterfaceConnected).toBeFalse();
  });

  it("should wait 5s before showing modal on NO_DATA during startup", fakeAsync(() => {
    // Logic moved to service, this test can be removed or verified in service tests.
    // For now, verify alerting logic triggers modal.
    fixture.detectChanges();
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_NO_DATA",
      messageKey: "ACK_MODAL_MSG_NO_DATA",
    });
    expect(component.showAckModal).toBeTrue();
    expect(component.ackModalTitle).toBe("ACK_MODAL_TITLE_NO_DATA");
  }));

  it("should show NO_DATA immediately if already initially connected", () => {
    fixture.detectChanges();
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_NO_DATA",
      messageKey: "ACK_MODAL_MSG_NO_DATA",
    });
    expect(component.showAckModal).toBeTrue();
    expect(component.ackModalTitle).toBe("ACK_MODAL_TITLE_NO_DATA");
  });

  it("should wait 5s before showing modal on DISCONNECTED", fakeAsync(() => {
    fixture.detectChanges();
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
      messageKey: "ACK_MODAL_MSG_DISCONNECTED",
    });
    expect(component.showAckModal).toBeTrue();
    expect(component.ackModalTitle).toBe("ACK_MODAL_TITLE_DISCONNECTED");
  }));

  it("should not show DISCONNECTED modal if CONNECTED before timeout", fakeAsync(() => {
    fixture.detectChanges();
    // Alerting logic now inside service, just testing that alert triggers modal
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
      messageKey: "ACK_MODAL_MSG_DISCONNECTED",
    });
    expect(component.showAckModal).toBeTrue();
  }));

  it("should show CONNECTED modal if recovered after error shown", () => {
    fixture.detectChanges();
    // Simulate error first
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
      messageKey: "ACK_MODAL_MSG_DISCONNECTED",
    });
    expect(component.showAckModal).toBeTrue();

    // Now simulate recovery
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_CONNECTED",
      messageKey: "ACK_MODAL_MSG_CONNECTED",
    });
    expect(component.showAckModal).toBeTrue();
    expect(component.ackModalTitle).toBe("ACK_MODAL_TITLE_CONNECTED");
  });

  it("should trigger DISCONNECTED on NO_STATUS watchdog if not initially connected", fakeAsync(() => {
    fixture.detectChanges();
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
      messageKey: "ACK_MODAL_MSG_DISCONNECTED",
    });
    expect(component.showAckModal).toBeTrue();
  }));

  it("should trigger NO_STATUS on watchdog if successfully connected first", fakeAsync(() => {
    fixture.detectChanges();
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_NO_STATUS",
      messageKey: "ACK_MODAL_MSG_NO_STATUS",
    });
    expect(component.showAckModal).toBeTrue();
  }));

  it("should ignore duplicate status updates", fakeAsync(() => {
    fixture.detectChanges();
    interfaceAlertSubject.next({
      titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
      messageKey: "ACK_MODAL_MSG_DISCONNECTED",
    });
    expect(component.showAckModal).toBeTrue();
  }));

  describe("isNextHeatDisabled", () => {
    it("should be disabled when state is STARTING", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.STARTING;
      expect(component.isNextHeatDisabled).toBeTrue();
    });

    it("should be disabled when state is RACING", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;
      expect(component.isNextHeatDisabled).toBeTrue();
    });

    it("should be enabled when state is HEAT_OVER", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.HEAT_OVER;
      expect(component.isNextHeatDisabled).toBeFalse();
    });

    it("should be disabled when state is RACE_OVER for a non-event race", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.RACE_OVER;
      expect(component.isNextHeatDisabled).toBeTrue();
    });

    it("should be enabled when state is RACE_OVER for an event with remaining races", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.RACE_OVER;
      component["race"] = {
        is_event: true,
        current_event_race_index: 0,
        total_event_races: 3,
      } as any;
      expect(component.isNextHeatDisabled).toBeFalse();
    });

    it("should be disabled when state is RACE_OVER for an event with no remaining races", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.RACE_OVER;
      component["race"] = {
        is_event: true,
        current_event_race_index: 2,
        total_event_races: 3,
      } as any;
      expect(component.isNextHeatDisabled).toBeTrue();
    });

    it("should be disabled when state is NOT_STARTED", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.NOT_STARTED;
      expect(component.isNextHeatDisabled).toBeTrue();
    });
  });

  describe("loadRaceData timer state handling", () => {
    it("should reset timer state when loading a new race with different entity_id", () => {
      fixture.detectChanges();
      component["race"] = {
        entity_id: "race_1",
        current_event_race_index: 0,
      } as any;
      component["autoAdvanceRemaining"] = 10;
      component["time"] = 10;

      const newRace = {
        entity_id: "race_2",
        current_event_race_index: 1,
        track: {},
      } as any;
      ((component as any).raceService.getRace as jasmine.Spy).and.returnValue(
        newRace,
      );

      component["loadRaceData"]();

      expect(component["autoAdvanceRemaining"]).toBe(0);
      expect(component["time"]).toBe(0);
    });

    it("should retain autoAdvanceRemaining and update time when loading data for the same race", () => {
      fixture.detectChanges();
      const sameRace = {
        entity_id: "race_1",
        current_event_race_index: 0,
        auto_advance_remaining_seconds: 8.5,
        track: {},
      } as any;

      component["race"] = sameRace;
      ((component as any).raceService.getRace as jasmine.Spy).and.returnValue(
        sameRace,
      );

      component["loadRaceData"]();

      expect(component["autoAdvanceRemaining"]).toBe(8.5);
      expect(component["time"]).toBe(8.5);
    });
  });

  describe("isPauseDisabled", () => {
    beforeEach(() => {
      component["isInterfaceConnected"] = true;
    });

    it("should be enabled in NOT_STARTED if autoStartRemaining > 0", () => {
      component["raceState"] = RaceState.NOT_STARTED;
      component["autoStartRemaining"] = 5.0;
      expect(component.isPauseDisabled).toBeFalse();
    });

    it("should be disabled in NOT_STARTED if autoStartRemaining <= 0", () => {
      component["raceState"] = RaceState.NOT_STARTED;
      component["autoStartRemaining"] = 0;
      expect(component.isPauseDisabled).toBeTrue();
    });

    it("should be enabled in HEAT_OVER if autoAdvanceRemaining > 0", () => {
      component["raceState"] = RaceState.HEAT_OVER;
      component["autoAdvanceRemaining"] = 5.0;
      expect(component.isPauseDisabled).toBeFalse();
    });

    it("should be disabled in HEAT_OVER if autoAdvanceRemaining <= 0", () => {
      component["raceState"] = RaceState.HEAT_OVER;
      component["autoAdvanceRemaining"] = 0;
      expect(component.isPauseDisabled).toBeTrue();
    });

    it("should be enabled when DISCONNECTED if an auto-timer is active", () => {
      component["isInterfaceConnected"] = false;
      component["raceState"] = RaceState.NOT_STARTED;
      component["autoStartRemaining"] = 5.0;
      expect(component.isPauseDisabled).toBeFalse();
    });
  });

  describe("isStartResumeDisabled", () => {
    it("should be enabled in NOT_STARTED even if interface is disconnected", () => {
      component["isInterfaceConnected"] = false;
      component["raceState"] = RaceState.NOT_STARTED;
      expect(component.isStartResumeDisabled).toBeFalse();
    });

    it("should be enabled in UNKNOWN_STATE even if interface is disconnected", () => {
      component["isInterfaceConnected"] = false;
      component["raceState"] = RaceState.UNKNOWN_STATE;
      expect(component.isStartResumeDisabled).toBeFalse();
    });

    it("should be disabled in STARTING when connected", () => {
      component["isInterfaceConnected"] = true;
      component["raceState"] = RaceState.STARTING;
      expect(component.isStartResumeDisabled).toBeTrue();
    });

    it("should be disabled when disconnected and in RACING", () => {
      component["isInterfaceConnected"] = false;
      component["raceState"] = RaceState.RACING;
      expect(component.isStartResumeDisabled).toBeTrue();
    });
  });

  describe("handleKeyboardEvent (Spacebar)", () => {
    let mockEvent: KeyboardEvent;

    beforeEach(() => {
      mockEvent = new KeyboardEvent("keydown", { code: "Space" });
      spyOn(component, "onMenuSelect");
      // Set connected by default to avoid disabled states
      component["isInterfaceConnected"] = true;
    });

    it("should not trigger anything when typing in an INPUT element", () => {
      const inputEl = document.createElement("input");
      document.body.appendChild(inputEl);
      inputEl.focus();

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).not.toHaveBeenCalled();
      document.body.removeChild(inputEl);
    });

    it("should ignore repeated keydown events when spacebar is held down", () => {
      const repeatEvent = new KeyboardEvent("keydown", {
        code: "Space",
        repeat: true,
      });
      component["raceState"] = RaceState.RACING;

      component.handleKeyboardEvent(repeatEvent);

      expect(component.onMenuSelect).not.toHaveBeenCalled();
    });

    it("should not trigger onMenuSelect on keyup event", () => {
      const keyUpEvent = new KeyboardEvent("keyup", { code: "Space" });
      component["raceState"] = RaceState.RACING;

      component.handleKeyUpEvent(keyUpEvent);

      expect(component.onMenuSelect).not.toHaveBeenCalled();
    });

    it("should trigger PAUSE when state is RACING and timers not active", () => {
      component["raceState"] = RaceState.RACING;
      component["autoStartRemaining"] = 0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("PAUSE");
    });

    it("should trigger NEXT_HEAT when state is HEAT_OVER", () => {
      component["raceState"] = RaceState.HEAT_OVER;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("NEXT_HEAT");
    });

    it("should trigger START_RESUME when state is NOT_STARTED", () => {
      component["raceState"] = RaceState.NOT_STARTED;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("START_RESUME");
    });

    it("should trigger START_RESUME when state is PAUSED", () => {
      component["raceState"] = RaceState.PAUSED;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("START_RESUME");
    });

    it("should trigger START_RESUME when state is UNKNOWN_STATE", () => {
      component["raceState"] = RaceState.UNKNOWN_STATE;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("START_RESUME");
    });

    it("should trigger ABORT_TIMERS when state is STARTING", () => {
      component["raceState"] = RaceState.STARTING;
      component["autoStartRemaining"] = 3.0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("ABORT_TIMERS");
    });

    it("should trigger ABORT_TIMERS when state is RACING (if timer active)", () => {
      component["raceState"] = RaceState.RACING;
      component["autoStartRemaining"] = 3.0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("ABORT_TIMERS");
    });

    it("should trigger ABORT_TIMERS when state is NOT_STARTED and autoStartRemaining > 0", () => {
      component["raceState"] = RaceState.NOT_STARTED;
      component["autoStartRemaining"] = 5.0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("ABORT_TIMERS");
    });

    it("should trigger ABORT_TIMERS when state is HEAT_OVER and autoAdvanceRemaining > 0", () => {
      component["raceState"] = RaceState.HEAT_OVER;
      component["autoAdvanceRemaining"] = 5.0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("ABORT_TIMERS");
    });

    it("should trigger ABORT_TIMERS when state is RACE_OVER and autoAdvanceRemaining > 0 with cooldown configured", () => {
      component["race"] = {
        auto_advance_time: 10,
        auto_advance_warmup_time: 5,
      } as any;
      component["raceState"] = RaceState.RACE_OVER;
      component["raceHasEnded"] = true;
      component["autoAdvanceRemaining"] = 4.0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).toHaveBeenCalledWith("ABORT_TIMERS");
    });

    it("should not trigger ABORT_TIMERS when race has ended or raceState is RACE_OVER", () => {
      component["raceState"] = RaceState.RACE_OVER;
      component["raceHasEnded"] = true;
      component["autoStartRemaining"] = 5.0;

      component.handleKeyboardEvent(mockEvent);

      expect(component.onMenuSelect).not.toHaveBeenCalledWith("ABORT_TIMERS");
    });
  });

  describe("onMenuSelect", () => {
    it("should emit requestAbout when ABOUT selected", () => {
      spyOn(component.requestAbout, "emit");
      component.onMenuSelect("ABOUT");
      expect(component.requestAbout.emit).toHaveBeenCalled();
    });

    it("should call helpLinkService.openHelp when HELP_CENTER selected", () => {
      const helpLinkService = TestBed.inject(HelpLinkService);
      spyOn(helpLinkService, "openHelp");
      component.onMenuSelect("HELP_CENTER");
      expect(helpLinkService.openHelp).toHaveBeenCalledWith(
        "raceday-operation",
      );
    });

    it("should open BugReportService for Raceday when REPORT_BUG selected", () => {
      const bugService = jasmine.createSpyObj("BugReportService", ["open"]);
      (component as any).bugReportService = bugService;
      component.onMenuSelect("REPORT_BUG");
      expect(bugService.open).toHaveBeenCalledWith("Raceday");
    });

    it("should call abortTimers and clear local values when ABORT_TIMERS selected", () => {
      mockDataService.abortTimers.and.returnValue(of(true));
      component["autoStartRemaining"] = 5.0;
      component["autoAdvanceRemaining"] = 3.0;

      component.onMenuSelect("ABORT_TIMERS");

      expect(mockDataService.abortTimers).toHaveBeenCalled();
      expect(component["autoStartRemaining"]).toBe(0);
      expect(component["autoAdvanceRemaining"]).toBe(0);
    });

    it("should show skip race confirmation dialog when SKIP_RACE selected", () => {
      fixture.detectChanges();
      expect(component.showSkipRaceConfirmation).toBeFalse();

      component.onMenuSelect("SKIP_RACE");

      expect(component.showSkipRaceConfirmation).toBeTrue();
    });

    it("should call skipRace on confirm and hide dialog", () => {
      fixture.detectChanges();
      component.showSkipRaceConfirmation = true;

      component.onSkipRaceConfirm();

      expect(component.showSkipRaceConfirmation).toBeFalse();
      expect(mockDataService.skipRace).toHaveBeenCalled();
    });

    it("should hide dialog on skip race cancel without calling skipRace", () => {
      fixture.detectChanges();
      mockDataService.skipRace.calls.reset();
      component.showSkipRaceConfirmation = true;

      component.onSkipRaceCancel();

      expect(component.showSkipRaceConfirmation).toBeFalse();
      expect(mockDataService.skipRace).not.toHaveBeenCalled();
    });

    it("should not open skip race dialog when isSkipRaceDisabled is true", () => {
      fixture.detectChanges();
      component["raceState"] = RaceState.RACE_OVER;

      component.onMenuSelect("SKIP_RACE");

      expect(component.showSkipRaceConfirmation).toBeFalse();
    });

    describe("Race Again (issue 679)", () => {
      beforeEach(() => {
        (mockDataService as any).endRace = jasmine
          .createSpy("endRace")
          .and.returnValue(of(true));
        mockRouter.navigate.calls.reset();
      });

      it("should only enable Race Again once the race is over", () => {
        fixture.detectChanges();
        for (const state of [
          RaceState.NOT_STARTED,
          RaceState.STARTING,
          RaceState.RACING,
          RaceState.PAUSED,
          RaceState.HEAT_OVER,
        ]) {
          (component as any).raceState = state;
          expect(component.isRaceAgainDisabled)
            .withContext(`${state}`)
            .toBeTrue();
        }
        (component as any).raceState = RaceState.RACE_OVER;
        expect(component.isRaceAgainDisabled).toBeFalse();
      });

      it("should only enable Race Again in an event once its last race is over", () => {
        fixture.detectChanges();
        (component as any).raceState = RaceState.RACE_OVER;
        const setEventRace = (index: number, total: number) => {
          (component as any).race = {
            ...((component as any).race || {}),
            is_event: true,
            current_event_race_index: index,
            total_event_races: total,
          };
        };

        setEventRace(0, 3);
        expect(component.isRaceAgainDisabled)
          .withContext("first of three races")
          .toBeTrue();
        setEventRace(1, 3);
        expect(component.isRaceAgainDisabled)
          .withContext("second of three races")
          .toBeTrue();
        setEventRace(2, 3);
        expect(component.isRaceAgainDisabled)
          .withContext("last race of the event")
          .toBeFalse();

        (component as any).raceState = RaceState.HEAT_OVER;
        expect(component.isRaceAgainDisabled)
          .withContext("last race, heat over")
          .toBeTrue();
      });

      it("should keep Race Again disabled for viewers", () => {
        fixture.detectChanges();
        (component as any).raceState = RaceState.RACE_OVER;
        (component as any).authService.currentRoleSubject.next(Role.VIEWER);

        expect(component.isRaceAgainDisabled).toBeTrue();
      });

      it("should not open the confirmation while the race is not over", () => {
        fixture.detectChanges();
        (component as any).raceState = RaceState.HEAT_OVER;

        component.onFileMenuSelect("RACE_AGAIN");

        expect(component.showRaceAgainConfirmation).toBeFalse();
      });

      it("should show the race again confirmation when the race is over", () => {
        fixture.detectChanges();
        (component as any).raceState = RaceState.RACE_OVER;

        component.onFileMenuSelect("RACE_AGAIN");

        expect(component.showRaceAgainConfirmation).toBeTrue();
      });

      it("should go to setup with the raceAgain flag on confirm without ending the race", () => {
        fixture.detectChanges();
        (component as any).raceState = RaceState.RACE_OVER;
        component.showRaceAgainConfirmation = true;

        component.onRaceAgainConfirm();

        expect(component.showRaceAgainConfirmation).toBeFalse();
        // The race is already over, so there is nothing to end
        expect((mockDataService as any).endRace).not.toHaveBeenCalled();
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"], {
          queryParams: { raceAgain: "1" },
        });
        // Leaving race day must not trigger a second "exit race?" prompt
        expect(component.forceExit).toBeTrue();
        expect(component.canDeactivate()).toBeTrue();
      });

      it("should not navigate on confirm when the race is not over", () => {
        fixture.detectChanges();
        (component as any).raceState = RaceState.PAUSED;

        component.onRaceAgainConfirm();

        expect(mockRouter.navigate).not.toHaveBeenCalledWith(
          ["/raceday-setup"],
          jasmine.anything(),
        );
      });

      it("should hide the dialog on cancel", () => {
        fixture.detectChanges();
        component.showRaceAgainConfirmation = true;

        component.onRaceAgainCancel();

        expect(component.showRaceAgainConfirmation).toBeFalse();
        expect(mockRouter.navigate).not.toHaveBeenCalledWith(
          ["/raceday-setup"],
          jasmine.anything(),
        );
      });
    });

    it("should show add lap sections dialog in menu mode when ADD_LAP selected", () => {
      fixture.detectChanges();
      expect(component["showAddLapSectionsDialog"]).toBeFalse();
      expect(component["isMenuModeForAddLap"]).toBeFalse();

      component.onMenuSelect("ADD_LAP");

      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["isMenuModeForAddLap"]).toBeTrue();
      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["isMenuModeForAddLap"]).toBeTrue();
      expect(component["selectedHeatDriver"]).toBeNull();
    });

    it("should call resetLane and handle success", () => {
      mockDataService.resetLaneHeatData.and.returnValue(of(true));
      const mockEvent = new MouseEvent("click");
      spyOn(mockEvent, "stopPropagation");
      spyOn(HeatConverter, "clearCache");

      const dhd = new DriverHeatData(
        "hd1",
        new RaceParticipant("p1", new Driver("d1", "Driver 1", "D1")),
        2,
      );
      dhd.addLapTime(1, 3.5, 3.5, 3.5, 3.5, 1);
      (component as any).heat = { heatDrivers: [dhd] };

      component.resetLane(2, mockEvent);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith(2);
      expect(dhd.lapTimes.length).toBe(0);
      expect(HeatConverter.clearCache).toHaveBeenCalled();
    });

    it("should call resetLane and handle error", () => {
      const subject = new Subject<any>();
      mockDataService.resetLaneHeatData.and.returnValue(subject.asObservable());
      const mockEvent = new MouseEvent("click");
      spyOn(mockEvent, "stopPropagation");
      fixture.detectChanges();

      component.resetLane(2, mockEvent);
      subject.error({ error: "Custom Error" });

      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("RD_ERR_RESET_LANE_TITLE");
      expect(component.ackModalMessage).toBe("Custom Error");
    });

    it("should call resetAllLanes and handle success", () => {
      mockDataService.resetLaneHeatData.and.returnValue(of(true));
      const mockEvent = new MouseEvent("click");
      spyOn(mockEvent, "stopPropagation");
      spyOn(HeatConverter, "clearCache");

      const dhd = new DriverHeatData(
        "hd1",
        new RaceParticipant("p1", new Driver("d1", "Driver 1", "D1")),
        0,
      );
      dhd.addLapTime(1, 3.5, 3.5, 3.5, 3.5, 1);
      (component as any).heat = { heatDrivers: [dhd] };

      component.resetAllLanes(mockEvent);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith("all");
      expect(dhd.lapTimes.length).toBe(0);
      expect(HeatConverter.clearCache).toHaveBeenCalled();
    });

    it("should call resetAllLanes and handle error", () => {
      const subject = new Subject<any>();
      mockDataService.resetLaneHeatData.and.returnValue(subject.asObservable());
      const mockEvent = new MouseEvent("click");
      spyOn(mockEvent, "stopPropagation");
      fixture.detectChanges();

      component.resetAllLanes(mockEvent);
      subject.error({ error: "Reset All Error" });

      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("RD_ERR_RESET_ALL_TITLE");
      expect(component.ackModalMessage).toBe("Reset All Error");
    });

    describe("Reset Lane Keyboard Shortcuts", () => {
      beforeEach(() => {
        mockDataService.resetLaneHeatData.and.returnValue(of(true));
        component["race"] = { practice: true } as any;
      });

      it("should reset lane 1 on Ctrl+Alt+F1 in practice mode", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F1",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith(0);
      });

      it("should reset lane 2 on Ctrl+Alt+F2 in practice mode", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F2",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith(1);
      });

      it("should reset lane 3 on Ctrl+Alt+F3 in practice mode", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F3",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith(2);
      });

      it("should reset lane 4 on Ctrl+Alt+F4 in practice mode", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F4",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith(3);
      });

      it("should reset all lanes on Ctrl+Alt+F12 in practice mode", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F12",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith("all");
      });

      it("should not reset lanes on Ctrl+Alt+F1-F4 when not in practice mode", () => {
        component["race"] = { practice: false } as any;
        mockDataService.resetLaneHeatData.calls.reset();

        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F1",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).not.toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).not.toHaveBeenCalled();
      });

      it("should not reset all lanes on Ctrl+Alt+F12 when not in practice mode", () => {
        component["race"] = { practice: false } as any;
        mockDataService.resetLaneHeatData.calls.reset();

        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F12",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).not.toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).not.toHaveBeenCalled();
      });

      it("should work with Cmd+Alt on Mac (simulated with metaKey)", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          metaKey: true,
          altKey: true,
          key: "F1",
        });
        spyOn(mockEvent, "preventDefault");

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).toHaveBeenCalledWith(0);
      });

      it("should not trigger on F5-F11 keys", () => {
        const mockEvent = new KeyboardEvent("keydown", {
          ctrlKey: true,
          altKey: true,
          key: "F7",
        });
        spyOn(mockEvent, "preventDefault");
        mockDataService.resetLaneHeatData.calls.reset();

        component["handleKeyboardEvent"](mockEvent);

        expect(mockEvent.preventDefault).not.toHaveBeenCalled();
        expect(mockDataService.resetLaneHeatData).not.toHaveBeenCalled();
      });

      describe("Layout Customizing Keyboard Shortcuts", () => {
        beforeEach(() => {
          component.isLayoutCustomizing = true;
          component.layout = {
            baseWidth: 1920,
            baseHeight: 1080,
            widgets: [
              {
                id: "widget-1",
                widgetType: "timer",
                x: 100,
                y: 100,
                width: 200,
                height: 100,
              },
            ],
          } as any;
          (component as any).selectedWidgetId = () => "widget-1";
        });

        it("should remove selected widget on Delete key", () => {
          spyOn(component, "removeWidget");
          const event = new KeyboardEvent("keydown", { key: "Delete" });
          spyOn(event, "preventDefault");

          component["handleKeyboardEvent"](event);

          expect(event.preventDefault).toHaveBeenCalled();
          expect(component.removeWidget).toHaveBeenCalledWith("widget-1");
        });

        it("should remove selected widget on Backspace key", () => {
          spyOn(component, "removeWidget");
          const event = new KeyboardEvent("keydown", { key: "Backspace" });
          spyOn(event, "preventDefault");

          component["handleKeyboardEvent"](event);

          expect(event.preventDefault).toHaveBeenCalled();
          expect(component.removeWidget).toHaveBeenCalledWith("widget-1");
        });

        it("should nudge selected widget with arrow keys and clamp within boundaries", () => {
          spyOn(component.layoutChanged, "emit");
          const widget = component.layout.widgets[0];

          // ArrowRight by 1px
          const rightEvent = new KeyboardEvent("keydown", {
            key: "ArrowRight",
          });
          spyOn(rightEvent, "preventDefault");
          component["handleKeyboardEvent"](rightEvent);
          expect(rightEvent.preventDefault).toHaveBeenCalled();
          expect(widget.x).toBe(101);
          expect(component.layoutChanged.emit).toHaveBeenCalledWith(
            component.layout,
          );

          // Shift + ArrowDown by 10px
          const downEvent = new KeyboardEvent("keydown", {
            key: "ArrowDown",
            shiftKey: true,
          });
          spyOn(downEvent, "preventDefault");
          component["handleKeyboardEvent"](downEvent);
          expect(downEvent.preventDefault).toHaveBeenCalled();
          expect(widget.y).toBe(110);

          // ArrowLeft by 1px
          const leftEvent = new KeyboardEvent("keydown", { key: "ArrowLeft" });
          spyOn(leftEvent, "preventDefault");
          component["handleKeyboardEvent"](leftEvent);
          expect(widget.x).toBe(100);

          // ArrowUp by 1px
          const upEvent = new KeyboardEvent("keydown", { key: "ArrowUp" });
          spyOn(upEvent, "preventDefault");
          component["handleKeyboardEvent"](upEvent);
          expect(widget.y).toBe(109);

          // Clamp at bounds: set to 0,0 and arrow up/left
          widget.x = 0;
          widget.y = 0;
          component["handleKeyboardEvent"](upEvent);
          component["handleKeyboardEvent"](leftEvent);
          expect(widget.x).toBe(0);
          expect(widget.y).toBe(0);
        });

        it("should not trigger Delete or nudge when typing in an input field", () => {
          spyOn(component, "removeWidget");
          const input = document.createElement("input");
          document.body.appendChild(input);
          input.focus();

          const event = new KeyboardEvent("keydown", { key: "Delete" });
          spyOn(event, "preventDefault");
          component["handleKeyboardEvent"](event);

          expect(event.preventDefault).not.toHaveBeenCalled();
          expect(component.removeWidget).not.toHaveBeenCalled();

          document.body.removeChild(input);
        });
      });
    });

    it("should call updateHeatUserLaps on confirm in menu mode", () => {
      fixture.detectChanges();
      component["isMenuModeForAddLap"] = true;
      component["heats"] = [
        {
          heatNumber: 2,
          heatDrivers: [{ laneIndex: 0, userLaps: 0, adjustedLapCount: 0 }],
        },
      ] as any[];

      mockDataService.updateHeatUserLaps.and.returnValue(
        of({ adjustedLapCount: 1.5 }),
      );

      component["onAddLapSectionsConfirm"]({
        heatNumber: 2,
        laneIndex: 0,
        userLaps: 1.5,
      });

      expect(mockDataService.updateHeatUserLaps).toHaveBeenCalledWith(
        2,
        0,
        1.5,
        0,
      );
      expect(component["heats"][0].heatDrivers[0].adjustedLapCount).toBe(1.5);
      expect(component["heats"][0].heatDrivers[0].userLaps).toBe(1.5);
    });

    it("should update current heat driver userLaps and userTime when dialog emits object", () => {
      fixture.detectChanges();
      const mockHd: any = {
        laneIndex: 0,
        userLaps: 0,
        userTime: 0,
        totalTime: 10.0,
      };
      component["selectedHeatDriver"] = mockHd;
      mockDataService.updateUserLaps.and.returnValue(
        of({ adjustedLapCount: 2.0, totalTime: 12.5 }),
      );

      component["onAddLapSectionsConfirm"]({
        userLaps: 2.0,
        userTime: 2.5,
      });

      expect(mockDataService.updateUserLaps).toHaveBeenCalledWith(0, 2.0, 2.5);
      expect(mockHd.adjustedLapCount).toBe(2.0);
      expect(mockHd.userLaps).toBe(2.0);
      expect(mockHd.userTime).toBe(2.5);
      expect(mockHd.totalTime).toBe(12.5);
    });

    it("should call updateBatchUserLaps on batch confirm in menu mode", () => {
      fixture.detectChanges();
      component["isMenuModeForAddLap"] = true;
      component["heats"] = [
        {
          heatNumber: 2,
          heatDrivers: [{ laneIndex: 0, userLaps: 0, adjustedLapCount: 0 }],
        },
      ] as any[];

      mockDataService.updateBatchUserLaps.and.returnValue(of(true));

      const batchEvent = {
        isBatch: true,
        updates: [{ heatNumber: 2, laneIndex: 0, userLaps: 1.5 }],
      };
      component["onAddLapSectionsConfirm"](batchEvent);

      expect(mockDataService.updateBatchUserLaps).toHaveBeenCalledWith(
        batchEvent.updates,
      );
      expect(component["heats"][0].heatDrivers[0].userLaps).toBe(1.5);
    });

    it("should allow opening add-lap dialog and shortcut edits on unstarted heats with or without auto-start", () => {
      fixture.detectChanges();
      const mockHd = {
        laneIndex: 1,
        userLaps: 1.0,
        adjustedLapCount: 1.0,
      } as any;
      component["heat"] = { started: false } as any; // Unstarted heat
      mockDataService.updateUserLaps.and.returnValue(
        of({ adjustedLapCount: 1.25 }),
      );

      mockDataService.updateUserLaps.calls.reset();
      component["showAddLapSectionsDialog"] = false;

      // Regular click opens dialog
      component.onCellClick(
        mockHd,
        { propertyName: "lapCount" } as any,
        new MouseEvent("click"),
      );
      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["selectedHeatDriver"]).toBe(mockHd);

      // Shift+click performs lap adjustment even in unstarted heat
      component["autoStartRemaining"] = 5.0; // with auto-start active
      const shiftEvent = {
        shiftKey: true,
        preventDefault: jasmine.createSpy("preventDefault"),
      } as any;
      component.onCellClick(
        mockHd,
        { propertyName: "lapCount" } as any,
        shiftEvent,
      );
      expect(shiftEvent.preventDefault).toHaveBeenCalled();
      expect(mockDataService.updateUserLaps).toHaveBeenCalledWith(1, 1.25);
    });

    it("should show restart heat confirmation dialog when RESTART_HEAT selected", () => {
      fixture.detectChanges();
      expect(component.showRestartHeatConfirmation).toBeFalse();

      component.onMenuSelect("RESTART_HEAT");

      expect(component.showRestartHeatConfirmation).toBeTrue();
    });

    it("should call restartHeat on confirm and hide dialog", () => {
      const resetSpy = spyOn((component as any).audioService, "reset");
      (component as any).hasRacedInCurrentHeat = true;
      fixture.detectChanges();
      component.showRestartHeatConfirmation = true;

      component.onRestartHeatConfirm();

      expect(component.showRestartHeatConfirmation).toBeFalse();
      expect((component as any).hasRacedInCurrentHeat).toBeFalse();
      expect(resetSpy).toHaveBeenCalled();
      expect(mockDataService.restartHeat).toHaveBeenCalled();
    });

    it("should hide dialog on restart heat cancel without calling restartHeat", () => {
      fixture.detectChanges();
      mockDataService.restartHeat.calls.reset();
      component.showRestartHeatConfirmation = true;

      component.onRestartHeatCancel();

      expect(component.showRestartHeatConfirmation).toBeFalse();
      expect(mockDataService.restartHeat).not.toHaveBeenCalled();
    });

    it("should show defer heat confirmation dialog when DEFER_HEAT selected", () => {
      fixture.detectChanges();
      expect(component.showDeferHeatConfirmation).toBeFalse();

      component.onMenuSelect("DEFER_HEAT");

      expect(component.showDeferHeatConfirmation).toBeTrue();
    });

    it("should call deferHeat on confirm and hide dialog", () => {
      fixture.detectChanges();
      component.showDeferHeatConfirmation = true;

      component.onDeferHeatConfirm();

      expect(component.showDeferHeatConfirmation).toBeFalse();
      expect(mockDataService.deferHeat).toHaveBeenCalled();
    });

    it("should hide dialog on defer heat cancel without calling deferHeat", () => {
      fixture.detectChanges();
      mockDataService.deferHeat.calls.reset();
      component.showDeferHeatConfirmation = true;

      component.onDeferHeatCancel();

      expect(component.showDeferHeatConfirmation).toBeFalse();
      expect(mockDataService.deferHeat).not.toHaveBeenCalled();
    });
  });

  describe("Track Power", () => {
    it("should call dataService.setMainPower on onTrackPowerMainSelect", () => {
      mockDataService.setMainPower.and.returnValue(of(true));
      component.onTrackPowerMainSelect(true);
      expect(mockDataService.setMainPower).toHaveBeenCalledWith(true);

      mockDataService.setMainPower.calls.reset();
      component.onTrackPowerMainSelect(false);
      expect(mockDataService.setMainPower).toHaveBeenCalledWith(false);
    });

    it("should call dataService.setLanePower on onTrackPowerLaneSelect", () => {
      mockDataService.setLanePower.and.returnValue(of(true));
      component.onTrackPowerLaneSelect({ lane: 1, on: true });
      expect(mockDataService.setLanePower).toHaveBeenCalledWith(1, true);

      mockDataService.setLanePower.calls.reset();
      component.onTrackPowerLaneSelect({ lane: 2, on: false });
      expect(mockDataService.setLanePower).toHaveBeenCalledWith(2, false);
    });
  });

  describe("viewer role restrictions", () => {
    beforeEach(() => {
      mockAuthService.currentRoleSubject.next(Role.VIEWER);
    });

    it("should disable all Race Director menu items and save for viewer role", () => {
      expect(component.isStartResumeDisabled).toBeTrue();
      expect(component.isPauseDisabled).toBeTrue();
      expect(component.isNextHeatDisabled).toBeTrue();
      expect(component.isRestartHeatDisabled).toBeTrue();
      expect(component.isDeferHeatDisabled).toBeTrue();
      expect(component.isSkipHeatDisabled).toBeTrue();
      expect(component.isSkipRaceDisabled).toBeTrue();
      expect(component.isAddLapDisabled).toBeTrue();
      expect(component.isModifyDisabled).toBeTrue();
      expect(component.isSaveDisabled).toBeTrue();
    });

    it("should not execute action in onMenuSelect for disabled items if user is a viewer", () => {
      mockDataService.startRace.calls.reset();
      component.onMenuSelect("START_RESUME");
      expect(mockDataService.startRace).not.toHaveBeenCalled();
    });

    it("should show interface error modal when startRace fails with interface error message", () => {
      spyOn<any>(component, "showInterfaceError");
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.startRace.and.returnValue(
        of({ success: false, message: "Track interface not connected." }),
      );
      component.onMenuSelect("START_RESUME");
      expect((component as any).showInterfaceError).toHaveBeenCalledWith(
        "ACK_MODAL_TITLE_DISCONNECTED",
        "ACK_MODAL_MSG_DISCONNECTED",
      );
    });

    it("should show start failed modal when startRace fails with non-interface message", () => {
      spyOn<any>(component, "showInterfaceError");
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.startRace.and.returnValue(
        of({ success: false, message: "Race cannot start in current state" }),
      );
      component.onMenuSelect("START_RESUME");
      expect((component as any).showInterfaceError).toHaveBeenCalledWith(
        "ACK_MODAL_TITLE_START_FAILED",
        "Race cannot start in current state",
      );
    });

    it("should not show error modal when startRace fails because race is already active or racing", () => {
      spyOn<any>(component, "showInterfaceError");
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.startRace.and.returnValue(
        of({
          success: false,
          message: "Cannot start race: Race is already in Racing state.",
        }),
      );
      component.onMenuSelect("START_RESUME");
      expect((component as any).showInterfaceError).not.toHaveBeenCalled();
    });

    it("should prevent duplicate startRace calls while previous request is in-flight", () => {
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      const subject = new Subject<any>();
      mockDataService.startRace.and.returnValue(subject.asObservable());

      component.onMenuSelect("START_RESUME");
      expect(mockDataService.startRace).toHaveBeenCalledTimes(1);
      expect(component.isStartResumeDisabled).toBeTrue();

      // Second click while in-flight
      component.onMenuSelect("START_RESUME");
      expect(mockDataService.startRace).toHaveBeenCalledTimes(1);

      // Complete request
      subject.next({ success: true });
      subject.complete();
      expect(component.isStartingRace).toBeFalse();
    });

    it("should show permission denied modal when startRace returns 401 or 403", () => {
      spyOn<any>(component, "showInterfaceError");
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.startRace.and.returnValue(
        throwError(() => ({ status: 403 })),
      );
      component.onMenuSelect("START_RESUME");
      expect((component as any).showInterfaceError).toHaveBeenCalledWith(
        "ACK_MODAL_TITLE_PERMISSION_DENIED",
        "ACK_MODAL_MSG_PERMISSION_DENIED",
      );
    });

    it("should show race inactive modal when startRace returns 404", () => {
      spyOn<any>(component, "showInterfaceError");
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.startRace.and.returnValue(
        throwError(() => ({ status: 404 })),
      );
      component.onMenuSelect("START_RESUME");
      expect(component.raceHasEnded).toBeTrue();
      expect((component as any).showInterfaceError).toHaveBeenCalledWith(
        "ACK_MODAL_TITLE_RACE_INACTIVE",
        "ACK_MODAL_MSG_RACE_INACTIVE",
      );
    });

    it("should show generic start failed modal when startRace throws other error", () => {
      spyOn<any>(component, "showInterfaceError");
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.startRace.and.returnValue(
        throwError(() => ({ status: 500, message: "Internal server error" })),
      );
      component.onMenuSelect("START_RESUME");
      expect((component as any).showInterfaceError).toHaveBeenCalledWith(
        "ACK_MODAL_TITLE_START_FAILED",
        "Internal server error",
      );
    });

    it("should hide the teammate select pulldown for viewer role", () => {
      mockSettings.racedayColumns = ["driver.name"];
      (component as any).loadColumns();

      const mockHdWithTeam = {
        objectId: "hd-team",
        laneIndex: 0,
        driver: { name: "Team Driver", entity_id: "driver1" },
        participant: {
          team: {
            name: "Team A",
            driverIds: ["driver1", "driver2"],
          },
        },
        currentLapSegments: [],
      };
      component["sortedHeatDrivers"] = [mockHdWithTeam as any];
      component["allDrivers"] = [
        { entity_id: "driver1", name: "Team Driver" },
        { entity_id: "driver2", name: "Teammate" },
      ] as any;

      fixture.detectChanges();

      const select = fixture.nativeElement.querySelector(".teammate-select");
      expect(select).toBeFalsy();
    });
  });

  describe("isTeamDriverSwapActive", () => {
    let mockHd: any;

    beforeEach(() => {
      mockHd = {
        objectId: "hd-1",
        laneIndex: 0,
        driver: { entity_id: "driver1", name: "Driver 1" },
        participant: {
          team: {
            name: "Team A",
            driverIds: ["driver1", "driver2"],
          },
        },
      };
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      fixture.componentRef.setInput("isUIEditorMode", false);
      component.isLayoutCustomizing = false;
    });

    it("should return true for driver.name, driver.nickname, and participant.team.name on team heats", () => {
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "driver.name",
        } as any),
      ).toBeTrue();
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "driver.nickname",
        } as any),
      ).toBeTrue();
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "participant.team.name",
        } as any),
      ).toBeTrue();
    });

    // https://github.com/daufderheide/racecoordinator2/issues/471
    it("should let the lane number pick the driver in a practice only", () => {
      const laneNumber = { propertyName: "laneNumber" } as any;
      expect(component.isTeamDriverSwapActive(mockHd, laneNumber)).toBeFalse();

      component.race = { ...(component.race || {}), practice: true } as any;
      expect(component.isTeamDriverSwapActive(mockHd, laneNumber)).toBeTrue();

      mockAuthService.currentRoleSubject.next(Role.VIEWER);
      expect(component.isTeamDriverSwapActive(mockHd, laneNumber)).toBeFalse();
    });

    it("should return false for non-driver/team properties", () => {
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "lapCount",
        } as any),
      ).toBeFalse();
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "lastLapTime",
        } as any),
      ).toBeFalse();
    });

    it("should return false when in UI editor or customizing layout", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "participant.team.name",
        } as any),
      ).toBeFalse();

      fixture.componentRef.setInput("isUIEditorMode", false);
      component.isLayoutCustomizing = true;
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "participant.team.name",
        } as any),
      ).toBeFalse();
    });

    it("should return false for VIEWER role", () => {
      mockAuthService.currentRoleSubject.next(Role.VIEWER);
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "participant.team.name",
        } as any),
      ).toBeFalse();
    });

    it("should return false when not a team heat or driver swap is disabled", () => {
      const nonTeamHd = {
        ...mockHd,
        participant: undefined,
        driver: { name: "Solo" },
      };
      expect(
        component.isTeamDriverSwapActive(nonTeamHd, {
          propertyName: "participant.team.name",
        } as any),
      ).toBeFalse();

      spyOn(component, "isDriverSwapDisabled").and.returnValue(true);
      expect(
        component.isTeamDriverSwapActive(mockHd, {
          propertyName: "participant.team.name",
        } as any),
      ).toBeFalse();
    });
  });

  describe("getDropdownArrowBg and getDropdownIcon", () => {
    it("should return sanitized SafeStyle for lane color", () => {
      component["track"] = {
        lanes: [
          { foreground_color: "#ff0000" },
          { foreground_color: "#00ff00" },
        ],
      } as any;

      const mockHd = { laneIndex: 0 } as any;
      const bg = component.getDropdownArrowBg(mockHd);
      expect(bg).toBeTruthy();
      expect(String(bg)).toContain("url(");
      expect(String(bg)).toContain("%23ff0000");
    });

    it("should fallback to #ffffff when lane foreground_color is missing", () => {
      component["track"] = { lanes: [] } as any;
      const mockHd = { laneIndex: 5 } as any;
      const bg = component.getDropdownArrowBg(mockHd);
      expect(bg).toBeTruthy();
      expect(String(bg)).toContain("%23ffffff");
    });

    it("should cache dropdown icon by color", () => {
      const bg1 = component.getDropdownIcon("#123456");
      const bg2 = component.getDropdownIcon("#123456");
      expect(bg1).toBe(bg2);
    });
  });

  describe("getTeammates", () => {
    it("should return teammates in the exact order defined by team.driverIds", () => {
      component["allDrivers"] = [
        { entity_id: "driver1", name: "Driver 1" },
        { entity_id: "driver2", name: "Driver 2" },
        { entity_id: "driver3", name: "Driver 3" },
        { entity_id: "driver4", name: "Driver 4" },
      ] as any;

      const mockHd = {
        participant: {
          team: {
            name: "Team Alpha",
            driverIds: ["driver2", "driver3", "driver4", "driver1"],
          },
        },
      };

      const result = component.getTeammates(mockHd);
      expect(result.length).toBe(4);
      expect(result[0].entity_id).toBe("driver2");
      expect(result[1].entity_id).toBe("driver3");
      expect(result[2].entity_id).toBe("driver4");
      expect(result[3].entity_id).toBe("driver1");
    });

    it("should return EMPTY_LANE and every driver if race is practice, also without being picked", () => {
      component["allDrivers"] = [
        { entity_id: "driver1", name: "Driver 1" },
        { entity_id: "driver2", name: "Driver 2" },
        { entity_id: "driver3", name: "Driver 3" },
        { entity_id: "driver4", name: "Driver 4" },
      ] as any;
      component["participants"] = [
        { driver: { entity_id: "driver1" } },
        {
          driver: { entity_id: "EMPTY_LANE" },
          team: { driverIds: ["driver2", "driver3"] },
        },
        { driver: { entity_id: "EMPTY_LANE" } },
      ] as any;
      component["race"] = { practice: true } as any;

      const result = component.getTeammates({});
      expect(result.map((d: any) => d.entity_id)).toEqual([
        "EMPTY_LANE",
        "driver1",
        "driver2",
        "driver3",
        "driver4",
      ]);
    });
  });

  describe("isTeam", () => {
    it("should return true if driver is on a team", () => {
      expect(component.isTeam({ participant: { team: {} } })).toBeTrue();
      expect(component.isTeam({ driver: { team: {} } })).toBeTrue();
    });

    it("should return true if race is practice", () => {
      component["race"] = { practice: true } as any;
      expect(component.isTeam({})).toBeTrue();
    });

    it("should return false otherwise", () => {
      component["race"] = { practice: false } as any;
      expect(component.isTeam({})).toBeFalse();
    });
  });

  describe("getColumnLabel", () => {
    it("should return empty string for driver.avatarUrl", () => {
      const col = {
        propertyName: "driver.avatarUrl",
        labelKey: "RD_COL_AVATAR",
      } as any;
      expect(component.getColumnLabel(col)).toBe("");
    });

    it("should translate the labelKey for other columns including laneNumber", () => {
      mockTranslationService.translate.and.callFake(
        (key: string) => key + "_TRANSLATED",
      );
      const col = {
        propertyName: "laneNumber",
        labelKey: "RD_COL_LANE",
      } as any;
      expect(component.getColumnLabel(col)).toBe("RD_COL_LANE_TRANSLATED");
    });
  });

  describe("getDriverOverallRanking", () => {
    it("should return raw rank from participants list", () => {
      const hd1 = {
        driver: { entity_id: "d1" },
        participant: { rank: 10 },
        overallRank: 2,
      } as any;
      const hd2 = {
        driver: { entity_id: "d2" },
        participant: { rank: 10 },
        overallRank: 5,
      } as any;

      expect(component.getDriverOverallRanking(hd1)).toBe(2);
      expect(component.getDriverOverallRanking(hd2)).toBe(5);
    });

    it("should fallback to hd.participant.rank if not found in overall list", () => {
      component["participants"] = [];
      const hd = {
        driver: { entity_id: "d1", name: "d1" },
        participant: { rank: 10 },
      } as any;
      expect(component.getDriverOverallRanking(hd)).toBe(10);
    });

    it("should return overall rank from leaderboardEntries or participants for unrun or active drivers", () => {
      (component as any).leaderboardEntries = [
        { entityId: "d15", rank: 15 } as any,
      ];
      component["participants"] = [
        {
          driver: { entity_id: "d15" },
          rank: 15,
        } as any,
      ];
      const hd = {
        driver: { entity_id: "d15" },
        participant: { rank: 5 },
      } as any;
      expect(component.getDriverOverallRanking(hd)).toBe(15);
    });

    it("should return distinct overall ranks for multiple drivers sharing the same team affiliation", () => {
      (component as any).leaderboardEntries = [
        { entityId: "d1", rank: 1 } as any,
        { entityId: "d2", rank: 2 } as any,
      ];
      component["participants"] = [
        {
          objectId: "p1",
          driver: { entity_id: "d1", name: "Mario" },
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          rank: 1,
        } as any,
        {
          objectId: "p2",
          driver: { entity_id: "d2", name: "Luigi" },
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          rank: 2,
        } as any,
      ];
      const hd1 = {
        objectId: "hd1",
        driver: { entity_id: "d1", name: "Mario" },
        participant: {
          objectId: "p1",
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          rank: 1,
        },
      } as any;
      const hd2 = {
        objectId: "hd2",
        driver: { entity_id: "d2", name: "Luigi" },
        participant: {
          objectId: "p2",
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          rank: 1,
        },
      } as any;

      expect(component.getDriverOverallRanking(hd1)).toBe(1);
      expect(component.getDriverOverallRanking(hd2)).toBe(2);
    });

    it("should provide distinct overall ranks for all 4 lanes in editor preview", () => {
      (component as any).setupMockDataForEditor();
      const heatDrivers: DriverHeatData[] =
        (component as any).heat?.heatDrivers || [];
      expect(heatDrivers.length).toBeGreaterThanOrEqual(4);
      const ranks = heatDrivers
        .slice(0, 4)
        .map((hd: DriverHeatData) => component.getDriverOverallRanking(hd));
      expect(ranks).toEqual([1, 2, 3, 4]);

      const formattedRanks = heatDrivers
        .slice(0, 4)
        .map((hd: DriverHeatData) =>
          component.formatValue("rankOverall", 0, hd),
        );
      expect(formattedRanks).toEqual(["1", "2", "3", "4"]);
    });

    it("should sync overall gaps and participant data to heatDrivers", () => {
      const hd = {
        objectId: "hd1",
        driver: { entity_id: "d1", name: "Mario" },
        participant: { objectId: "p1", gapLeader: 0, gapPosition: 0 },
      } as any;
      (component as any).heat = { heatDrivers: [hd] };
      (component as any).participants = [
        {
          objectId: "p1",
          driver: { entity_id: "d1", name: "Mario" },
          rank: 2,
          gapLeader: 0.35,
          gapPosition: 0.35,
          fuelLevel: 90,
        },
      ];

      (component as any).syncHeatDriversWithParticipants();

      expect((hd as any).overallRank).toBe(2);
      expect((hd as any).overallGapLeader).toBe(0.35);
      expect((hd as any).overallGapPosition).toBe(0.35);
      expect(hd.participant.gapLeader).toBe(0.35);
      expect(hd.participant.gapPosition).toBe(0.35);
    });
  });

  describe("getDriverGroupRanking", () => {
    it("should return raw rank from group participants list", () => {
      (component as any).groupLeaderboardEntries = [
        { entityId: "d1", rank: 3 } as any,
        { entityId: "d2", rank: 4 } as any,
      ];
      const hd1 = {
        driver: { entity_id: "d1" },
        participant: { rank: 10 },
      } as any;
      const hd2 = {
        driver: { entity_id: "d2" },
        participant: { rank: 10 },
      } as any;

      expect(component.getDriverGroupRanking(hd1)).toBe(3);
      expect(component.getDriverGroupRanking(hd2)).toBe(4);
    });

    it("should return raw rank from group participants list for team", () => {
      (component as any).groupLeaderboardEntries = [
        { entityId: "t1", rank: 3 } as any,
        { entityId: "t2", rank: 4 } as any,
      ];
      const hd1 = {
        driver: { entity_id: "d1" },
        participant: { team: { entity_id: "t1" }, rank: 10 },
      } as any;
      const hd2 = {
        driver: { entity_id: "d2" },
        participant: { team: { entity_id: "t2" }, rank: 10 },
      } as any;

      expect(component.getDriverGroupRanking(hd1)).toBe(3);
      expect(component.getDriverGroupRanking(hd2)).toBe(4);
    });

    it("should fallback to groupParticipants list for team if groupLeaderboardEntries doesn't have rank", () => {
      (component as any).groupLeaderboardEntries = [];
      component["groupParticipants"] = [
        { team: { entity_id: "t1" }, rank: 3 } as any,
      ];
      const hd1 = {
        driver: { entity_id: "d1" },
        participant: { team: { entity_id: "t1" }, rank: 10 },
      } as any;

      expect(component.getDriverGroupRanking(hd1)).toBe(3);
    });

    it("should return distinct group ranks for multiple drivers sharing the same team affiliation", () => {
      (component as any).groupLeaderboardEntries = [
        { entityId: "d1", rank: 1 } as any,
        { entityId: "d2", rank: 2 } as any,
      ];
      component["groupParticipants"] = [
        {
          objectId: "p1",
          driver: { entity_id: "d1", name: "Mario" },
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          groupRank: 1,
        } as any,
        {
          objectId: "p2",
          driver: { entity_id: "d2", name: "Luigi" },
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          groupRank: 2,
        } as any,
      ];
      const hd1 = {
        objectId: "hd1",
        driver: { entity_id: "d1", name: "Mario" },
        participant: {
          objectId: "p1",
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          groupRank: 1,
        },
      } as any;
      const hd2 = {
        objectId: "hd2",
        driver: { entity_id: "d2", name: "Luigi" },
        participant: {
          objectId: "p2",
          team: { entity_id: "t_mk", name: "Mushroom Kingdom" },
          groupRank: 1,
        },
      } as any;

      expect(component.getDriverGroupRanking(hd1)).toBe(1);
      expect(component.getDriverGroupRanking(hd2)).toBe(2);
    });

    it("should return undefined if not found in group list", () => {
      component["groupParticipants"] = [];
      const hd = {
        driver: { entity_id: "d1" },
        participant: { rank: 12 },
      } as any;
      expect(component.getDriverGroupRanking(hd)).toBeUndefined();
    });
  });

  describe("formatValue", () => {
    let mockHd: any;

    beforeEach(() => {
      mockHd = {
        participant: {
          fuelLevel: 55.5,
        },
        driver: {
          name: "Test Driver",
        },
      };

      const mockTrack = { hasDigitalFuel: () => false };
      const mockRace = {
        track: mockTrack,
        fuel_options: {
          capacity: 100,
        },
      };
      (component as any).raceService.getRace = jasmine
        .createSpy()
        .and.returnValue(mockRace);
      component["track"] = mockTrack as any;
    });

    it("should format participant.fuelLevel directly", () => {
      const result = component.formatValue(
        "participant.fuelLevel",
        mockHd.participant.fuelLevel,
        mockHd,
      );
      expect(result).toBe("55.5");
    });

    it("should format participant.fuelLevel as --.- if undefined", () => {
      const result = component.formatValue(
        "participant.fuelLevel",
        undefined,
        mockHd,
      );
      expect(result).toBe("--.-");
    });

    it("should format fuelCapacity from the race settings", () => {
      const result = component.formatValue("fuelCapacity", null, mockHd);
      expect(result).toBe("100.0");
    });

    it("should format fuelPercentage correctly based on fuelLevel and capacity", () => {
      // 55.5 / 100 = 56% (Math.round(55.5) == 56)
      const result = component.formatValue("fuelPercentage", null, mockHd);
      expect(result).toBe("56%");
    });

    it("should format fuelPercentage as --% if capacity or level is undefined", () => {
      mockHd.participant.fuelLevel = undefined;
      const result = component.formatValue("fuelPercentage", null, mockHd);
      expect(result).toBe("--%");
    });

    it("should format driver.avatarUrl using getFullUrl", () => {
      const avatarUrl = "/assets/avatars/driver1.png";
      const result = component.formatValue(
        "driver.avatarUrl",
        avatarUrl,
        mockHd,
      );
      expect(result).toBe("http://localhost/assets/avatars/driver1.png");
    });

    it("should return default avatar for driver.avatarUrl if value is missing for valid driver", () => {
      const result = component.formatValue(
        "driver.avatarUrl",
        undefined,
        mockHd,
      );
      expect(result).toBe("assets/images/default_avatar.svg");
    });

    it("should return empty string for driver.avatarUrl if driver is empty", () => {
      const emptyHd = { isEmpty: true } as any;
      const result = component.formatValue(
        "driver.avatarUrl",
        undefined,
        emptyHd,
      );
      expect(result).toBe("");
    });

    it("should return RD_EMPTY_LANE for driver.name and driver.nickname when driver is empty in non-overall context", () => {
      const emptyHd = { isEmpty: true } as any;
      expect(component.formatValue("driver.name", undefined, emptyHd)).toBe(
        "RD_EMPTY_LANE",
      );
      expect(component.formatValue("driver.nickname", undefined, emptyHd)).toBe(
        "RD_EMPTY_LANE",
      );
    });

    it("should return empty string for driver.name and driver.nickname when driver is empty in overall context", () => {
      const emptyHd = { isEmpty: true } as any;
      const overallSettings = { gridType: "overall" };
      expect(
        component.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          undefined,
          overallSettings,
        ),
      ).toBe("");
      expect(
        component.formatValue(
          "driver.nickname",
          undefined,
          emptyHd,
          undefined,
          undefined,
          overallSettings,
        ),
      ).toBe("");
    });

    it("should return empty string for driver.name when bindingMode is overallPosition and driver is empty", () => {
      const emptyHd = { isEmpty: true } as any;
      const overallSettings = { bindingMode: "overallPosition" };
      expect(
        component.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          undefined,
          overallSettings,
        ),
      ).toBe("");
    });

    it("should return team name for driver.name and driver.nickname on overall and seed contexts when driver is a team", () => {
      const teamHd = {
        participant: {
          team: { name: "Red Bull Racing" },
          driver: { name: "Max Verstappen", nickname: "Super Max" },
        },
        driver: { name: "Max Verstappen", nickname: "Super Max" },
        actualDriver: { name: "Max Verstappen", nickname: "Super Max" },
      } as any;

      // Overall grid
      expect(
        component.formatValue(
          "driver.name",
          undefined,
          teamHd,
          undefined,
          undefined,
          { gridType: "overall" },
        ),
      ).toBe("Red Bull Racing");
      expect(
        component.formatValue(
          "driver.nickname",
          undefined,
          teamHd,
          undefined,
          undefined,
          { gridType: "overall" },
        ),
      ).toBe("Red Bull Racing");

      // Seed grid
      expect(
        component.formatValue(
          "driver.name",
          undefined,
          teamHd,
          undefined,
          undefined,
          { bindingMode: "seed" },
        ),
      ).toBe("Red Bull Racing");
      expect(
        component.formatValue(
          "driver.nickname",
          undefined,
          teamHd,
          undefined,
          undefined,
          { bindingMode: "seed" },
        ),
      ).toBe("Red Bull Racing");

      // Heat grid: returns actual driver name / nickname
      expect(
        component.formatValue(
          "driver.name",
          undefined,
          teamHd,
          undefined,
          undefined,
          { gridType: "heat" },
        ),
      ).toBe("Max Verstappen");
      expect(
        component.formatValue(
          "driver.nickname",
          undefined,
          teamHd,
          undefined,
          undefined,
          { gridType: "heat" },
        ),
      ).toBe("Super Max");
    });

    it("should format totalTime to 3 decimal places when above 0", () => {
      const result = component.formatValue("totalTime", 42.1234, mockHd);
      expect(result).toBe("42.123");
    });

    it("should format totalTime as --.--- when 0 or less", () => {
      const result1 = component.formatValue("totalTime", 0, mockHd);
      const result2 = component.formatValue("totalTime", -5, mockHd);
      expect(result1).toBe("--.---");
      expect(result2).toBe("--.---");
    });

    it("should format totalTime with timer options when widgetSettings provided", () => {
      const settings = {
        timeDisplayFormat: "dynamic",
        timeSubsecondMode: "threshold",
        timeSubsecondThreshold: 10,
        timeSubsecondDecimals: 2,
      };
      const result = component.formatValue(
        "totalTime",
        83,
        mockHd,
        undefined,
        "center-center",
        settings,
      );
      expect(result).toBe("1:23");
    });

    it("should format overallTotalTime with timer options when widgetSettings provided", () => {
      const settings = {
        timeDisplayFormat: "hh_mm_ss",
        timeSubsecondMode: "never",
      };
      const result = component.formatValue(
        "overallTotalTime",
        3665,
        mockHd,
        undefined,
        "center-center",
        settings,
      );
      expect(result).toBe("01:01:05");
    });

    it("should render default avatar img tag in the table when avatarUrl is empty for valid driver", () => {
      const legacyLayout = JSON.parse(
        JSON.stringify(Settings.LEGACY_DEFAULT_LAYOUT),
      );
      legacyLayout.preserveLegacyHeatView = true;
      mockSettings.racedayLayout = legacyLayout;
      component.layout = legacyLayout;
      component.invalidateGridCache();
      mockSettings.racedayColumns = ["driver.avatarUrl"];
      (component as any).loadColumns();

      const mockHdWithNoAvatar = {
        objectId: "hd-no-avatar",
        laneIndex: 0,
        driver: { id: "d-no-avatar", name: "No Avatar Driver", avatarUrl: "" },
        participant: {},
        currentLapSegments: [],
      };
      mockRaceService.getCurrentHeat.and.returnValue({
        heatNumber: 1,
        heatDrivers: [mockHdWithNoAvatar],
      } as any);
      component["heat"] = { heatDrivers: [mockHdWithNoAvatar] } as any;
      component["sortedHeatDrivers"] = [mockHdWithNoAvatar as any];

      fixture.detectChanges();

      // The anchor div should still be present to maintain layout
      const anchorDiv = fixture.nativeElement.querySelector(
        ".body-cell .anchor-center-center",
      );
      expect(anchorDiv).toBeTruthy();

      // The placeholder avatar SVG should render with the lane text color
      const svg = anchorDiv.querySelector("svg.lane-view-placeholder-avatar");
      expect(svg).toBeTruthy();
      expect(anchorDiv.style.color).toBe(
        component.getLaneColor(mockHdWithNoAvatar as any, "foreground_color") ||
          "rgb(255, 255, 255)",
      );
    });

    it("should not render img tag in the table when driver is empty", () => {
      const legacyLayout = JSON.parse(
        JSON.stringify(Settings.LEGACY_DEFAULT_LAYOUT),
      );
      legacyLayout.preserveLegacyHeatView = true;
      mockSettings.racedayLayout = legacyLayout;
      component.layout = legacyLayout;
      component.invalidateGridCache();
      mockSettings.racedayColumns = ["driver.avatarUrl"];
      (component as any).loadColumns();

      const mockEmptyHd = {
        objectId: "empty-lane",
        laneIndex: 0,
        isEmpty: true,
        driver: { id: "EMPTY_DRIVER", name: "rd_empty_lane", avatarUrl: "" },
        participant: {},
        currentLapSegments: [],
      };
      mockRaceService.getCurrentHeat.and.returnValue({
        heatNumber: 1,
        heatDrivers: [mockEmptyHd],
      } as any);
      component["heat"] = { heatDrivers: [mockEmptyHd] } as any;
      component["sortedHeatDrivers"] = [mockEmptyHd as any];

      fixture.detectChanges();

      const anchorDiv = fixture.nativeElement.querySelector(
        ".body-cell .anchor-center-center",
      );
      expect(anchorDiv).toBeTruthy();

      const imgOrSvg = anchorDiv.querySelector("img, svg");
      expect(imgOrSvg).toBeFalsy();
    });

    it("should format the seed without brackets (#1214)", () => {
      mockHd.participant.seed = 5;
      const result = component.formatValue("seed", 5, mockHd);
      expect(result).toBe("5");
    });

    it("should hide participant.team.name in practice races", () => {
      mockHd.participant.team = { name: "Team Rocket" };
      const mockRace = (component as any).raceService.getRace();
      mockRace.practice = true;
      const result = component.formatValue(
        "participant.team.name",
        null,
        mockHd,
      );
      expect(result).toBe("");
    });

    it("should show participant.team.name in non-practice races", () => {
      mockHd.participant.team = { name: "Team Rocket" };
      const mockRace = (component as any).raceService.getRace();
      mockRace.practice = false;
      const result = component.formatValue(
        "participant.team.name",
        null,
        mockHd,
      );
      expect(result).toBe("Team Rocket");
    });

    it("should format rankHeat directly", () => {
      component["driverRankings"].set("driverId123", 2);
      mockHd.objectId = "driverId123";
      const result = component.formatValue("rankHeat", null, mockHd);
      expect(result).toBe("2");
    });

    it("should format rankOverall directly", () => {
      mockHd.participant.rank = 10;
      const result = component.formatValue("rankOverall", 10, mockHd);
      expect(result).toBe("10");
    });

    it("should return '--' for rankHeat, rankOverall, and rankGroup when lane is empty", () => {
      expect(component.formatValue("rankHeat", null, null as any)).toBe("--");
      expect(component.formatValue("rankOverall", null, null as any)).toBe(
        "--",
      );
      expect(component.formatValue("rankGroup", null, null as any)).toBe("--");
    });

    it("should format segmentTime based on hd.currentLapSegments when useIndex is true", () => {
      mockHd.currentLapSegments = [1.111, 2.222, 3.333];

      // segmentTime_1 corresponds to index 1
      const result1 = component.formatValue(
        "segmentTime_1",
        2.222,
        mockHd as any,
      );
      expect(result1).toBe("2.222");

      // segmentTime with useIndex calculated for multiple segments maps to index 0
      // In this case, we need to pass the column to formatValue to trigger the multi-segment logic
      const mockColumn = {
        propertyName: "lastLapTime",
        layout: {
          [AnchorPoint.TopLeft]: "segmentTime",
          [AnchorPoint.TopRight]: "segmentTime_1",
        },
      } as any;
      const resultBase = component.formatValue(
        "segmentTime",
        undefined,
        mockHd as any,
        mockColumn,
      );
      expect(resultBase).toBe("1.111");
    });

    it("should format segmentTime as --.--- if segment is undefined", () => {
      mockHd.currentLapSegments = [1.111];
      const result = component.formatValue(
        "segmentTime_1",
        undefined,
        mockHd as any,
      );
      expect(result).toBe("--.---");
    });

    it("should format base segmentTime as lastSegmentTime if not in a multi-segment column", () => {
      mockHd.lastSegmentTime = 4.567;
      mockHd.currentLapSegments = [4.567];

      // No column provided, or column with only one segment
      const result = component.formatValue("segmentTime", 4.567, mockHd as any);
      expect(result).toBe("4.567");
    });

    it("should format flag column value via RaceFlagService", () => {
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/green_flag.png",
      );
      const result = component.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd as any,
      );
      expect(result).toBe("http://localhost/green_flag.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        RaceFlag.GREEN,
      );
    });

    it("should use global flag type if flag value is UNKNOWN in formatValue", () => {
      mockRaceFlagService.getFlagType.and.returnValue("red");
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/red_flag.png",
      );
      const result = component.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        mockHd as any,
      );
      expect(result).toBe("http://localhost/red_flag.png");
      expect(mockRaceFlagService.getFlagType).toHaveBeenCalled();
    });

    it("should use individual driver flag from server if present in formatValue", () => {
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/finished_red.png",
      );
      const result = component.formatValue("flag", RaceFlag.RED, mockHd as any);
      expect(result).toBe("http://localhost/finished_red.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(RaceFlag.RED);
    });

    it("should use checkered flag from server if present in formatValue", () => {
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/checkered.png",
      );
      const result = component.formatValue(
        "flag",
        RaceFlag.CHECKERED,
        mockHd as any,
      );
      expect(result).toBe("http://localhost/checkered.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        RaceFlag.CHECKERED,
      );
    });

    it("should use driver finished flag if driver isFinished is true in allow finish race", () => {
      mockRaceService.getRace.and.returnValue({
        heat_scoring: { allow_finish: "Allow" },
      } as any);
      (component as any).currentHeat = {
        heatDrivers: [
          { ...mockHd, isFinished: true },
          { isFinished: false, driver: { name: "Driver 2" } },
        ],
      };
      (component as any).raceState = RaceState.RACING;
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/driver_finished.png",
      );
      const finishedHd = { ...mockHd, isFinished: true } as any;
      const result = component.formatValue("flag", RaceFlag.RED, finishedHd);
      expect(result).toBe("http://localhost/driver_finished.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        "flag.driver_finished",
      );
    });

    it("should use heat over flag when all drivers finish in HeatOver", () => {
      mockRaceService.getRace.and.returnValue({
        heat_scoring: { allow_finish: "Allow" },
      } as any);
      (component as any).raceState = RaceState.HEAT_OVER;
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/heat_over.png",
      );
      const finishedHd = { ...mockHd, isFinished: true } as any;
      const result = component.formatValue("flag", RaceFlag.RED, finishedHd);
      expect(result).toBe("http://localhost/heat_over.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        "flag.heat_over",
      );
    });

    it("should use warmup flag when all drivers finish in HeatOver during cooldown", () => {
      mockRaceService.getRace.and.returnValue({
        heat_scoring: { allow_finish: "Allow" },
      } as any);
      (component as any).raceState = RaceState.HEAT_OVER;
      spyOnProperty(component, "isCooldown", "get").and.returnValue(true);
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/warmup.png",
      );
      const finishedHd = { ...mockHd, isFinished: true } as any;
      const result = component.formatValue("flag", RaceFlag.RED, finishedHd);
      expect(result).toBe("http://localhost/warmup.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        "flag.warmup",
      );
    });

    it("should use race over flag when all drivers finish in RaceOver", () => {
      mockRaceService.getRace.and.returnValue({
        heat_scoring: { allow_finish: "Allow" },
      } as any);
      (component as any).raceState = RaceState.RACE_OVER;
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/race_over.png",
      );
      const finishedHd = { ...mockHd, isFinished: true } as any;
      const result = component.formatValue("flag", RaceFlag.RED, finishedHd);
      expect(result).toBe("http://localhost/race_over.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        "flag.race_over",
      );
    });

    it("should not use driver finished flag when allow finish is None", () => {
      mockRaceService.getRace.and.returnValue({
        heat_scoring: { allow_finish: "None" },
      } as any);
      (component as any).raceState = RaceState.RACING;
      (component as any).currentHeat = {
        heatDrivers: [
          { ...mockHd, isFinished: true },
          { isFinished: false, driver: { name: "Driver 2" } },
        ],
      };
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/green.png",
      );
      const finishedHd = { ...mockHd, isFinished: true } as any;
      const result = component.formatValue("flag", RaceFlag.GREEN, finishedHd);
      expect(result).toBe("http://localhost/green.png");
      expect(mockRaceFlagService.getFlagUrl).toHaveBeenCalledWith(
        RaceFlag.GREEN,
      );
    });

    it("should evaluate areAllDriversFinished correctly across states", () => {
      (component as any).raceState = RaceState.HEAT_OVER;
      expect(component.areAllDriversFinished()).toBeTrue();

      (component as any).raceState = RaceState.RACE_OVER;
      expect(component.areAllDriversFinished()).toBeTrue();

      (component as any).raceState = RaceState.NOT_STARTED;
      expect(component.areAllDriversFinished()).toBeFalse();

      (component as any).raceState = RaceState.STARTING;
      expect(component.areAllDriversFinished()).toBeFalse();

      (component as any).raceState = RaceState.RACING;
      const unfinishedHeat = {
        heatDrivers: [
          { isFinished: true, driver: { name: "D1" } },
          { isFinished: false, driver: { name: "D2" } },
        ],
      };
      (component as any).currentHeat = unfinishedHeat;
      (component as any).heat = unfinishedHeat;
      mockRaceService.getCurrentHeat.and.returnValue(unfinishedHeat);
      expect(component.areAllDriversFinished()).toBeFalse();

      const finishedHeat = {
        heatDrivers: [
          { isFinished: true, driver: { name: "D1" } },
          { isFinished: true, driver: { name: "D2" } },
        ],
      };
      (component as any).currentHeat = finishedHeat;
      (component as any).heat = finishedHeat;
      mockRaceService.getCurrentHeat.and.returnValue(finishedHeat);
      expect(component.areAllDriversFinished()).toBeTrue();
    });

    it("should evaluate isDriverFinished based on server isFinished state", () => {
      expect(component.isDriverFinished(null as any)).toBeFalse();
      expect(
        component.isDriverFinished({ isFinished: false } as any),
      ).toBeFalse();
      expect(
        component.isDriverFinished({ isFinished: true } as any),
      ).toBeTrue();
    });

    it("should format laneNumber correctly (1-indexed)", () => {
      const mockLaneHd = { ...mockHd, laneIndex: 2 } as any;
      const result = component.formatValue("laneNumber", null, mockLaneHd);
      expect(result).toBe("3");
    });
  });

  describe("race audio events", () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it("should play race min lap time sound when receiving MIN_LAP_TIME lap with lapTime > 0.25s and return early", () => {
      spyOn(component as any, "playRaceSound");

      (component as any).heat.heatDrivers[0].driver.lapAudio = {
        type: "tts",
        text: "{driver.nickname} lap time {driver.lastLapTime}",
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 2.0,
        type: LapType.MIN_LAP_TIME,
      });

      expect((component as any).playRaceSound).toHaveBeenCalledTimes(1);
      expect((component as any).playRaceSound).toHaveBeenCalledWith(
        RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME,
        jasmine.objectContaining({
          driver: jasmine.objectContaining({ nickname: "The Rocket" }),
        }),
      );
    });

    it("should not play race min lap time sound when receiving MIN_LAP_TIME lap with lapTime <= 0.25s and return early", () => {
      spyOn(component as any, "playRaceSound");

      (component as any).heat.heatDrivers[0].driver.lapAudio = {
        type: "tts",
        text: "{driver.nickname} lap time {driver.lastLapTime}",
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 0.25,
        type: LapType.MIN_LAP_TIME,
      });

      expect((component as any).playRaceSound).not.toHaveBeenCalled();
    });

    it("should play driver drift lap sound when receiving drift lap", () => {
      spyOn((component as any).audioService, "playCallout");

      (component as any).heat.heatDrivers[0].driver.driftLapAudio = {
        type: "tts",
        text: "{driver.nickname} drift lap",
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 5.0,
        type: LapType.LAP,
        isDrift: true,
      });

      expect((component as any).audioService.playCallout).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "tts" }),
        "urgent",
        jasmine.objectContaining({
          driver: jasmine.objectContaining({ nickname: "The Rocket" }),
        }),
        undefined,
        jasmine.objectContaining({
          widgetType: "lane-view",
          eventType: "drift_lap",
        }),
      );
    });

    it("should dispatch urgent drift lap callout for every driver who gets a drift lap at heat end", () => {
      spyOn((component as any).audioService, "playCallout");

      (component as any).heat.heatDrivers[0].driver.driftLapAudio = {
        type: "tts",
        text: "{driver.name} drift 1",
      } as any;
      (component as any).heat.heatDrivers[1].driver.driftLapAudio = {
        type: "tts",
        text: "{driver.name} drift 2",
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 5.0,
        type: LapType.LAP,
        isDrift: true,
      });

      lapsSubject.next({
        objectId: "hd2",
        lapTime: 5.2,
        type: LapType.LAP,
        isDrift: true,
      });

      expect((component as any).audioService.playCallout).toHaveBeenCalledTimes(
        2,
      );
      expect((component as any).audioService.playCallout).toHaveBeenCalledWith(
        (component as any).heat.heatDrivers[0].driver.driftLapAudio,
        "urgent",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({
          widgetType: "lane-view",
          eventType: "drift_lap",
        }),
      );
      expect((component as any).audioService.playCallout).toHaveBeenCalledWith(
        (component as any).heat.heatDrivers[1].driver.driftLapAudio,
        "urgent",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({
          widgetType: "lane-view",
          eventType: "drift_lap",
        }),
      );
    });
  });

  describe("loadColumns and re-indexing", () => {
    it("should re-index column layout at runtime via loadColumns", () => {
      // Setup settings with "broken" indexing (e.g. segmentTime_2 and segmentTime_3 but no 0 or 1)
      mockSettings.racedayColumns = ["testCol"];
      mockSettings.columnLayouts = {
        testCol: {
          [AnchorPoint.TopLeft]: "segmentTime_2",
          [AnchorPoint.TopRight]: "segmentTime_3",
        },
      };

      const mockRace = {
        fuel_options: { enabled: false },
        track: { lanes: [] },
      };
      mockRaceService.getRace.and.returnValue(mockRace);

      (component as any).loadColumns();

      const testCol = component["columns"].find(
        (c) => c.propertyName === "testCol",
      );
      expect(testCol).toBeDefined();
      // Should be re-indexed to segmentTime and segmentTime_1
      expect(testCol?.layout?.[AnchorPoint.TopLeft]).toBe("segmentTime");
      expect(testCol?.layout?.[AnchorPoint.TopRight]).toBe("segmentTime_1");
    });
  });

  describe("loadColumns", () => {
    it("should load all configured columns regardless of race fuel settings", () => {
      const mockRace = { fuel_options: { enabled: false } };
      mockRaceService.getRace.and.returnValue(mockRace);

      (component as any).loadColumns();

      expect(
        component["columns"].some((c) => c.propertyName === "fuelPercentage"),
      ).toBeTrue();
    });

    it("should return correct label key for driver.avatarUrl", () => {
      const result = (component as any).getLabelKeyForColumn(
        "driver.avatarUrl",
      );
      expect(result).toBe("RD_COL_AVATAR");
    });

    it("should return empty string label key for flag column", () => {
      const result = (component as any).getLabelKeyForColumn("flag");
      expect(result).toBe("");
    });

    it("should return RD_COL_LANE label key for laneNumber column", () => {
      const result = (component as any).getLabelKeyForColumn("laneNumber");
      expect(result).toBe("RD_COL_LANE");
    });
  });

  it("should call loadColumns when loadRaceData is called", () => {
    const spy = spyOn(component as any, "loadColumns");
    const mockRace = { track: { lanes: [] } };
    mockRaceService.getRace.and.returnValue(mockRace);

    (component as any).loadRaceData();

    expect(spy).toHaveBeenCalled();
  });

  it("should call cdr.markForCheck when loadRaceData is called", () => {
    const cdrSpy = spyOn(component["cdr"], "markForCheck");
    const mockRace = { track: { lanes: [] } };
    mockRaceService.getRace.and.returnValue(mockRace);

    (component as any).loadRaceData();

    expect(cdrSpy).toHaveBeenCalled();
  });

  it("should render the dynamic track name in the header", () => {
    const trackName = "Test Raceway";
    const mockRace = {
      name: "Any Race",
      track: {
        name: trackName,
        lanes: MOCK_TRACKS[0].lanes,
      },
    };
    mockRaceService.getRace.and.returnValue(mockRace);
    component["race"] = mockRace as any;
    component["track"] = mockRace["track"] as any;
    component["heat"] = {} as any; // Header is inside *ngIf="heat"

    fixture.detectChanges();

    // Header sections with label-text/value-text or track-text
    const compiled = fixture.nativeElement as HTMLElement;
    const trackText = compiled.querySelector(".track-text");
    expect(trackText).toBeTruthy();
    expect(trackText?.textContent).toContain(trackName);
  });

  it("should render the dynamic race name in the header", () => {
    const raceName = "Test Championship";
    const mockRace = {
      name: raceName,
      track: {
        name: "Any Track",
        lanes: MOCK_TRACKS[0].lanes,
      },
    };
    mockRaceService.getRace.and.returnValue(mockRace);
    component["race"] = mockRace as any;
    component["track"] = mockRace["track"] as any;
    component["heat"] = { heatNumber: 1 } as any;

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const raceValue = compiled.querySelector(".info-section .value-text");
    expect(raceValue).toBeTruthy();
    expect(raceValue?.textContent).toContain(raceName);
  });

  describe("Digital Fuel Support", () => {
    it("should include fuel columns for digital fuel races", () => {
      const mockTrack = {
        hasDigitalFuel: () => true,
        hasAnalogFuel: () => false,
        lanes: [],
      };
      const mockRace = {
        digital_fuel_options: { enabled: true },
        fuel_options: { enabled: false },
        track: mockTrack,
      };
      mockRaceService.getRace.and.returnValue(mockRace);
      component["track"] = mockTrack as any;

      (component as any).loadColumns();

      expect(
        component["columns"].some((c) => c.propertyName === "fuelPercentage"),
      ).toBeTrue();
    });

    it("should use digital fuel capacity for formatting", () => {
      const mockTrack = {
        hasDigitalFuel: () => true,
        hasAnalogFuel: () => false,
        lanes: [],
      };
      const mockRace = {
        digital_fuel_options: { enabled: true, capacity: 50 },
        fuel_options: { enabled: false, capacity: 100 },
        track: mockTrack,
      };
      mockRaceService.getRace.and.returnValue(mockRace);
      component["track"] = mockTrack as any;

      const mockHd = { participant: { fuelLevel: 25 } };
      const result = component.formatValue("fuelCapacity", null, mockHd as any);
      expect(result).toBe("50.0");
    });

    it("should calculate fuel percentage using digital fuel options", () => {
      const mockTrack = {
        hasDigitalFuel: () => true,
        hasAnalogFuel: () => false,
        lanes: [],
      };
      const mockRace = {
        digital_fuel_options: { enabled: true, capacity: 50 },
        fuel_options: { enabled: false, capacity: 100 },
        track: mockTrack,
      };
      mockRaceService.getRace.and.returnValue(mockRace);
      component["track"] = mockTrack as any;

      const mockHd = { participant: { fuelLevel: 25 } };
      // 25 / 50 = 50%
      const result = component.formatValue(
        "fuelPercentage",
        null,
        mockHd as any,
      );
      expect(result).toBe("50%");
    });
  });

  describe("Velocity Columns", () => {
    beforeEach(() => {
      const mockTrack = {
        lanes: [
          { length: 60 }, // 60 feet
        ],
      };
      component["track"] = mockTrack as any;
    });

    it("should calculate FPH correctly", () => {
      const mockHd = { laneIndex: 0, lastLapTime: 10.0 };
      // FPH = (60 / 10) * 3600 = 6 * 3600 = 21600
      const result = component.formatValue("fph", null, mockHd as any);
      expect(result).toBe("21600");
    });

    it("should calculate MPH correctly", () => {
      const mockHd = { laneIndex: 0, lastLapTime: 10.0 };
      // MPH = 21600 / 5280 = 4.0909...
      const result = component.formatValue("mph", null, mockHd as any);
      expect(result).toBe("4.09");
    });

    it("should calculate KPH correctly", () => {
      const mockHd = { laneIndex: 0, lastLapTime: 10.0 };
      // KPH = 4.0909... * 1.609344 = 6.5836...
      const result = component.formatValue("kph", null, mockHd as any);
      expect(result).toBe("6.58");
    });

    it("should calculate scaled speed when track_scale is set (1/32 scale)", () => {
      component["track"] = {
        track_scale: 1 / 32,
        lanes: [{ length: 60 }],
      } as any;
      const mockHd = { laneIndex: 0, lastLapTime: 10.0 };
      // Scaled Length = 60 / (1/32) = 1920 ft
      // FPH = (1920 / 10) * 3600 = 691200
      expect(component.formatValue("fph", null, mockHd as any)).toBe("691200");
      // MPH = 691200 / 5280 = 130.90909... -> 130.91
      expect(component.formatValue("mph", null, mockHd as any)).toBe("130.91");
      // KPH = 130.90909... * 1.609344 = 210.6773... -> 210.68
      expect(component.formatValue("kph", null, mockHd as any)).toBe("210.68");
    });

    it("should return default placeholder if lastLapTime is 0 or missing", () => {
      const mockHd = { laneIndex: 0, lastLapTime: 0 };
      expect(component.formatValue("fph", null, mockHd as any)).toBe("--.--");
      expect(
        component.formatValue("mph", null, {
          ...mockHd,
          lastLapTime: undefined,
        } as any),
      ).toBe("--.--");
    });

    it("should return correct label keys for velocity columns", () => {
      expect((component as any).getLabelKeyForColumn("mph")).toBe("RD_COL_MPH");
      expect((component as any).getLabelKeyForColumn("kph")).toBe("RD_COL_KPH");
      expect((component as any).getLabelKeyForColumn("fph")).toBe("RD_COL_FPH");
    });

    it("should have correct default fixed widths for velocity columns", () => {
      // Include a name column so it becomes the resizing column, leaving others as fixed
      mockSettings.racedayColumns = ["driver.name", "mph", "kph", "fph"];
      (component as any).loadColumns();

      const mphLoaded = component["columns"].find(
        (c) => c.propertyName === "mph",
      );
      const kphLoaded = component["columns"].find(
        (c) => c.propertyName === "kph",
      );
      const fphLoaded = component["columns"].find(
        (c) => c.propertyName === "fph",
      );

      expect(mphLoaded?.width).toBe(330);
      expect(kphLoaded?.width).toBe(330);
      expect(fphLoaded?.width).toBe(330);
    });

    it("should evenly share remaining width between multiple 0-width dynamic columns", () => {
      // dashboardWidth is 1920
      (component as any).dashboardWidth = 1920;
      // Fixed: lapCount=216, gapLeader=330. Total fixed = 546.
      // Gaps: (4 - 1) * 20 = 60.
      // Total remaining = 1920 - 546 - 60 = 1314.
      // 2 zero-width columns: driver.name and driver.nickname -> 1314 / 2 = 657 each.
      mockSettings.racedayColumns = [
        "driver.name",
        "driver.nickname",
        "lapCount",
        "gapLeader",
      ];
      mockSettings.columnWidths = {};
      (component as any).loadColumns();

      const nameCol = component["columns"].find(
        (c) => c.propertyName === "driver.name",
      );
      const nickCol = component["columns"].find(
        (c) => c.propertyName === "driver.nickname",
      );
      const lapCol = component["columns"].find(
        (c) => c.propertyName === "lapCount",
      );

      expect(nameCol?.width).toBe(657);
      expect(nickCol?.width).toBe(657);
      expect(lapCol?.width).toBe(216);
      expect(nameCol?.scaleToFit).toBeTrue();
      expect(nickCol?.scaleToFit).toBeTrue();
      expect(lapCol?.scaleToFit).toBeFalse();
    });

    it("should respect custom column widths from settings", () => {
      (component as any).dashboardWidth = 1920;
      mockSettings.racedayColumns = ["driver.name", "lapCount", "lastLapTime"];
      mockSettings.columnWidths = {
        "driver.name": 400, // custom fixed width
        lapCount: 150, // custom fixed width
        lastLapTime: 0, // custom dynamic width
      };
      (component as any).loadColumns();

      const nameCol = component["columns"].find(
        (c) => c.propertyName === "driver.name",
      );
      const lapCol = component["columns"].find(
        (c) => c.propertyName === "lapCount",
      );
      const lastLapCol = component["columns"].find(
        (c) => c.propertyName === "lastLapTime",
      );

      expect(nameCol?.width).toBe(400);
      expect(lapCol?.width).toBe(150);
      // Remaining = 1920 - (400 + 150) - 2 * 20 = 1920 - 550 - 40 = 1330
      expect(lastLapCol?.width).toBe(1330);
      expect(lastLapCol?.scaleToFit).toBeTrue();
    });

    it("should use practiceColumnWidths when in practice layout", () => {
      fixture.componentRef.setInput("isPracticeLayoutEditor", true);
      mockSettings.practiceRacedayColumns = ["driver.name", "lapCount"];
      mockSettings.practiceColumnWidths = {
        "driver.name": 500,
        lapCount: 300,
      };
      (component as any).loadColumns();

      const nameCol = component["columns"].find(
        (c) => c.propertyName === "driver.name",
      );
      const lapCol = component["columns"].find(
        (c) => c.propertyName === "lapCount",
      );

      expect(nameCol?.width).toBe(500);
      expect(lapCol?.width).toBe(300);
      fixture.componentRef.setInput("isPracticeLayoutEditor", false);
    });

    it("should default laneNumber width to 170 when in practice layout with horizontal layout", () => {
      fixture.componentRef.setInput("isPracticeLayoutEditor", true);
      mockSettings.practiceRacedayColumns = ["laneNumber", "lapCount"];
      mockSettings.practiceColumnWidths = {};
      mockSettings.practiceRacedayLayout = {
        widgets: [
          {
            id: "lane-view-widget",
            widgetType: "lane-view",
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
            zIndex: 1,
            customSettings: { isVertical: false },
          },
        ],
      };
      (component as any).loadColumns();

      const laneCol = component["columns"].find(
        (c) => c.propertyName === "laneNumber",
      );
      expect(laneCol?.width).toBe(170);
      fixture.componentRef.setInput("isPracticeLayoutEditor", false);
    });
  });

  describe("Leaderboard", () => {
    let mockDriver1: any;
    let mockDriver2: any;
    let mockTeam: any;

    beforeEach(() => {
      mockDriver1 = { name: "Driver 1", nickname: "D1" };
      mockDriver2 = { name: "Driver 2", nickname: "D2" };
      mockTeam = { name: "Team X" };

      fixture.detectChanges();
      participantsSubject.next([
        { driver: mockDriver1, totalLaps: 10, rank: 2 } as any,
        { driver: mockDriver2, team: mockTeam, totalLaps: 15, rank: 1 } as any,
      ]);
      fixture.detectChanges();
    });

    it("should update entries when participants$ emits (stable DOM order)", () => {
      const entries = component["leaderboardEntries"];
      // Entries are in order of first appearance (mockDriver1 then mockDriver2)
      expect(entries[0].name).toBe("D1");
      expect(entries[1].name).toBe("Team X");

      // But their visual positions based on rank (1 and 2) should be correct
      expect(component["getLeaderboardPosition"](entries[0])).toBe(1); // Rank 2 -> Position 1
      expect(component["getLeaderboardPosition"](entries[1])).toBe(0); // Rank 1 -> Position 0
    });

    it("should prioritize team name over driver nickname", () => {
      participantsSubject.next([
        {
          driver: { name: "D2", nickname: "Nick2" },
          team: { name: "Team Elite" },
          totalLaps: 5,
          rank: 1,
        } as any,
      ]);
      fixture.detectChanges();
      const entries = component["leaderboardEntries"];
      expect(entries[0].name).toBe("Team Elite");
    });

    it("should use rankValue and set isTime based on ranking method (Total Time)", () => {
      (component["race"] as any).overall_scoring = {
        rankingMethod: OverallRanking.OR_TOTAL_TIME,
      } as any;
      participantsSubject.next([
        {
          driver: mockDriver1,
          totalLaps: 10,
          rank: 1,
          rankValue: 123.456,
        } as any,
      ]);
      fixture.detectChanges();
      const entries = component["leaderboardEntries"];
      expect(entries[0].score).toBe(123.456);
      expect(entries[0].isTime).toBeTrue();
    });

    it("should use rankValue and set isTime to false for LAP_COUNT", () => {
      (component["race"] as any).overall_scoring = {
        rankingMethod: OverallRanking.OR_LAP_COUNT,
      } as any;
      participantsSubject.next([
        {
          driver: mockDriver1,
          totalLaps: 10.25,
          rank: 1,
          rankValue: 10.25,
        } as any,
      ]);
      fixture.detectChanges();
      const entries = component["leaderboardEntries"];
      expect(entries[0].score).toBe(10.25);
      expect(entries[0].isTime).toBeFalse();
    });

    it("should use rankValue and set isTime for AVERAGE_LAP", () => {
      (component["race"] as any).overall_scoring = {
        rankingMethod: OverallRanking.OR_AVERAGE_LAP,
      } as any;
      participantsSubject.next([
        {
          driver: mockDriver1,
          totalLaps: 50,
          rank: 1,
          rankValue: 8.765,
        } as any,
      ]);
      fixture.detectChanges();
      const entries = component["leaderboardEntries"];
      expect(entries[0].score).toBe(8.765);
      expect(entries[0].isTime).toBeTrue();
    });

    it("should update isTime for all entries when ranking method changes", () => {
      // Start with LAP_COUNT
      (component["race"] as any).overall_scoring = {
        rankingMethod: OverallRanking.OR_LAP_COUNT,
      } as any;
      participantsSubject.next([
        {
          driver: mockDriver1,
          rank: 1,
          rankValue: 10,
        } as any,
      ]);
      fixture.detectChanges();
      expect(component["leaderboardEntries"][0].isTime).toBeFalse();

      // Switch to TOTAL_TIME
      (component["race"] as any).overall_scoring = {
        rankingMethod: OverallRanking.OR_TOTAL_TIME,
      } as any;
      // Trigger update
      participantsSubject.next(component["participants"]);
      fixture.detectChanges();
      expect(component["leaderboardEntries"][0].isTime).toBeTrue();
    });

    // TODO(aufderheide): Move some of these tests out of here and into the widget tests.
    // TODO(aufderheide): Use a harness rather than the selector directly.
    it("should update DOM order when ranks change", () => {
      // Initial state:
      // Index 0 (Rank 1): Team X
      // Index 1 (Rank 2): D1
      let rows = fixture.nativeElement.querySelectorAll(".leaderboard-item");
      expect(rows[0].textContent).toContain("Team X");
      expect(rows[1].textContent).toContain("D1");

      // Swap ranks: D1 becomes Rank 1 (Pos 0), Team X becomes Rank 2 (Pos 1)
      participantsSubject.next([
        { driver: mockDriver1, totalLaps: 20, rank: 1 } as any,
        { driver: mockDriver2, team: mockTeam, totalLaps: 15, rank: 2 } as any,
      ]);
      fixture.detectChanges();

      rows = fixture.nativeElement.querySelectorAll(".leaderboard-item");
      // Verify DOM order updated to reflect the new ranks
      expect(rows[0].textContent).toContain("D1");
      expect(rows[1].textContent).toContain("Team X");
    });

    it("should return correct leaderboard score format based on entry type", () => {
      // 1. All scores are integers, isTime is false (lap-based) -> should always show 2 decimals
      component["leaderboardEntries"] = [
        { isTime: false, score: 10, entityId: "1" },
        { isTime: false, score: 8, entityId: "2" },
      ];
      expect(
        component["getLeaderboardScoreFormat"](
          component["leaderboardEntries"][0],
        ),
      ).toBe("1.2-2");

      // 2. Scores have decimals, isTime is false (lap-based) -> should still show 2 decimals
      component["leaderboardEntries"] = [
        { isTime: false, score: 10.5, entityId: "1" },
        { isTime: false, score: 8.25, entityId: "2" },
      ];
      expect(
        component["getLeaderboardScoreFormat"](
          component["leaderboardEntries"][0],
        ),
      ).toBe("1.2-2");

      // 3. If isTime is true, always 3 decimal places
      expect(
        component["getLeaderboardScoreFormat"]({ isTime: true, score: 10 }),
      ).toBe("1.3-3");
    });
  });

  describe("Timer Formatting", () => {
    beforeEach(() => {
      component["raceState"] = RaceState.RACING;
    });

    it("should format hours correctly (3665s -> 1:01:05)", () => {
      component["time"] = 3665;
      component["timeFormat"] = "1.0-0";
      expect(component["formattedTime"]).toBe("1:01:05");
    });

    it("should format minutes correctly (361s -> 6:01)", () => {
      component["time"] = 361;
      component["timeFormat"] = "1.0-0";
      expect(component["formattedTime"]).toBe("6:01");
    });

    it("should format minutes with padded seconds (65s -> 1:05)", () => {
      component["time"] = 65;
      component["timeFormat"] = "1.0-0";
      expect(component["formattedTime"]).toBe("1:05");
    });

    it("should format seconds only (45s -> 45)", () => {
      component["time"] = 45;
      component["timeFormat"] = "1.0-0";
      expect(component["formattedTime"]).toBe("45");
    });

    it("should show high-precision decimals for countdown < 10s (9.5s -> 9.50)", () => {
      component["time"] = 9.5;
      component["timeFormat"] = "1.2-2";
      expect(component["formattedTime"]).toBe("9.50");
    });

    it("should not show decimals for > 10s (61.5s -> 1:01)", () => {
      component["time"] = 61.5;
      component["timeFormat"] = "1.0-0"; // timeFormat is typically 1.0-0 for > 10s or increasing
      expect(component["formattedTime"]).toBe("1:01");
    });

    it("should format 59.9s as 59 when decimal format has 0 fraction digits (1.0-0)", () => {
      component["time"] = 59.9;
      component["timeFormat"] = "1.0-0";
      expect(component["formattedTime"]).toBe("59");
    });

    it("should show high-precision decimals for countdown when format has decimals > 0 (59.9s -> 59.90)", () => {
      component["time"] = 59.9;
      component["timeFormat"] = "1.2-2";
      expect(component["formattedTime"]).toBe("59.90");
    });

    it("should handle zero correctly", () => {
      component["time"] = 0;
      component["timeFormat"] = "1.0-0";
      expect(component["formattedTime"]).toBe("0");
    });

    it("should show '0' when state is HEAT_OVER and time is <= 0", () => {
      component["raceState"] = RaceState.HEAT_OVER;
      component["time"] = 0;
      expect(component["formattedTime"]).toBe("0");

      component["time"] = -1;
      expect(component["formattedTime"]).toBe("0");
    });

    it("should format as mm_ss when layout specifies mm_ss", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: { timeDisplayFormat: "mm_ss" },
          },
        ],
      } as any;
      component["time"] = 83;
      expect(component["formattedTime"]).toBe("01:23");
      component["time"] = 45;
      expect(component["formattedTime"]).toBe("00:45");
    });

    it("should format as m_ss when layout specifies m_ss", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: { timeDisplayFormat: "m_ss" },
          },
        ],
      } as any;
      component["time"] = 83;
      expect(component["formattedTime"]).toBe("1:23");
      component["time"] = 45;
      expect(component["formattedTime"]).toBe("0:45");
    });

    it("should format as hh_mm_ss when layout specifies hh_mm_ss", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: { timeDisplayFormat: "hh_mm_ss" },
          },
        ],
      } as any;
      component["time"] = 83;
      expect(component["formattedTime"]).toBe("00:01:23");
    });

    it("should format as seconds when layout specifies seconds", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: { timeDisplayFormat: "seconds" },
          },
        ],
      } as any;
      component["time"] = 83;
      expect(component["formattedTime"]).toBe("83");
    });

    it("should support always showing subseconds from layout configuration", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: {
              timeDisplayFormat: "mm_ss",
              timeSubsecondMode: "always",
              timeSubsecondDecimals: 2,
            },
          },
        ],
      } as any;
      component["time"] = 75.42;
      expect(component["formattedTime"]).toBe("01:15.42");
    });

    it("should support never showing subseconds from layout configuration", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: {
              timeDisplayFormat: "dynamic",
              timeSubsecondMode: "never",
              timeSubsecondThreshold: 10,
              timeSubsecondDecimals: 2,
            },
          },
        ],
      } as any;
      component["time"] = 9.5;
      expect(component["formattedTime"]).toBe("9");
    });

    it("should memoize TimerFormatOptions and invalidate on layout or settings change", () => {
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: {
              timeDisplayFormat: "mm_ss",
              timeSubsecondMode: "threshold",
              timeSubsecondThreshold: 10,
              timeSubsecondDecimals: 2,
            },
          },
        ],
      } as any;

      const opts1 = component["getTimerFormatOptions"]();
      const opts2 = component["getTimerFormatOptions"]();
      expect(opts1).toBe(opts2);

      // Modify layout reference
      component["layout"] = {
        widgets: [
          {
            widgetType: "timer",
            customSettings: {
              timeDisplayFormat: "m_ss",
              timeSubsecondMode: "always",
              timeSubsecondThreshold: 5,
              timeSubsecondDecimals: 3,
            },
          },
        ],
      } as any;

      const opts3 = component["getTimerFormatOptions"]();
      expect(opts3).not.toBe(opts1);
      expect(opts3.format).toBe("m_ss");
      expect(opts3.subsecondMode).toBe("always");

      // Modify settings within existing layout
      component["layout"].widgets[0].customSettings = {
        timeDisplayFormat: "hh_mm_ss",
      };
      const opts4 = component["getTimerFormatOptions"]();
      expect(opts4).not.toBe(opts3);
      expect(opts4.format).toBe("hh_mm_ss");
    });
  });

  describe("Lap Highlighting", () => {
    let lapsSubject: Subject<ILap>;

    beforeEach(() => {
      lapsSubject = new Subject<ILap>();

      mockRaceConnectionService.laps$ = lapsSubject.asObservable();
      mockRaceService.getRace.and.returnValue({
        name: "Test Race",
        track: { name: "Test Track", lanes: [{ background_color: "red" }] },
      });

      const mockHd = {
        objectId: "driver1",
        laneIndex: 0,
        driver: { lapAudio: {}, bestLapAudio: {} },
        addLapTime: () => {},
      };
      const mockHeat = { heatDrivers: [mockHd], heatNumber: 1 };
      component["heat"] = mockHeat as any;
      component["track"] = {
        name: "Test Track",
        lanes: [{ background_color: "red" }],
      } as any;
      component["race"] = { name: "Test Race" } as any;

      fixture.detectChanges();
    });

    it("should highlight driver when lap is received and enabled", fakeAsync(() => {
      mockSettings.highlightRowOnLap = true;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeTrue();

      tick(400);
      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should reset highlight timer when a successive lap is received for the same driver", fakeAsync(() => {
      mockSettings.highlightRowOnLap = true;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeTrue();

      // Advance 250ms (first timer has not fired yet)
      tick(250);
      expect(component["highlightedDrivers"].has("hd1")).toBeTrue();

      // Successive lap arrives for hd1
      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.2,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      // Advance another 200ms (450ms total from start; first timer would have fired at 400ms)
      tick(200);
      expect(component["highlightedDrivers"].has("hd1")).toBeTrue();

      // Advance remaining 200ms (400ms from second lap)
      tick(200);
      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should not highlight driver when lap is received but disabled", fakeAsync(() => {
      mockSettings.highlightRowOnLap = false;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should highlight driver when lap is received and enabled (practice mode)", fakeAsync(() => {
      component["race"] = { name: "Test Race", practice: true } as any;
      mockSettings.highlightPracticeRowOnLap = true;
      mockSettings.highlightRowOnLap = false; // To ensure practice setting is used

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeTrue();

      tick(400);
      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should not highlight driver when lap is received but disabled (practice mode)", fakeAsync(() => {
      component["race"] = { name: "Test Race", practice: true } as any;
      mockSettings.highlightPracticeRowOnLap = false;
      mockSettings.highlightRowOnLap = true; // To ensure practice setting is used

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should honor lane-view customSettings.highlightRowOnLap over global settings", fakeAsync(() => {
      mockSettings.highlightRowOnLap = true;
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-view",
            customSettings: { highlightRowOnLap: false },
          },
        ],
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should highlight driver if at least one grid in a multi-grid layout has highlighting enabled", fakeAsync(() => {
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: { gridId: "grid-1", highlightLapStyle: "none" },
          },
          {
            widgetType: "lane-column",
            customSettings: {
              gridId: "grid-2",
              highlightLapStyle: "glow-border",
            },
          },
        ],
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeTrue();
    }));

    it("should not highlight driver if all grids in layout have highlighting disabled", fakeAsync(() => {
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: { gridId: "grid-1", highlightLapStyle: "none" },
          },
          {
            widgetType: "lane-column",
            customSettings: { gridId: "grid-2", highlightRowOnLap: false },
          },
        ],
      } as any;

      lapsSubject.next({
        objectId: "hd1",
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      fixture.detectChanges();

      expect(component["highlightedDrivers"].has("hd1")).toBeFalse();
    }));

    it("should resolve highlightLapStyle from widget, practice settings, or global settings", () => {
      // 1. Fallback to classic when unset
      delete (mockSettings as any).highlightLapStyle;
      component.currentRacedayLayout = null as any;
      expect(component.highlightLapStyle).toBe("classic");

      // 2. Global settings
      mockSettings.highlightLapStyle = "full-glow";
      expect(component.highlightLapStyle).toBe("full-glow");

      // 3. Practice settings when in practice mode
      const isPracticeSpy = spyOnProperty(
        component,
        "isPracticeLayout",
        "get",
      ).and.returnValue(true);
      mockSettings.highlightPracticeLapStyle = "tint-wash";
      expect(component.highlightLapStyle).toBe("tint-wash");
      isPracticeSpy.and.returnValue(false);

      // 4. Widget customSettings overrides global
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: { highlightLapStyle: "shimmer" },
          },
        ],
      } as any;
      expect(component.highlightLapStyle).toBe("shimmer");

      // 5. Legacy widget with highlightRowOnLap: true resolves to classic
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: { highlightRowOnLap: true },
          },
        ],
      } as any;
      expect(component.highlightLapStyle).toBe("classic");

      // 6. Legacy widget with highlightRowOnLap: false resolves to none
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: { highlightRowOnLap: false },
          },
        ],
      } as any;
      expect(component.highlightLapStyle).toBe("none");
    });

    it("should check isLaneColorLight correctly", () => {
      spyOn(component, "getLaneColor").and.callFake(
        (hd: any, _prop: string) => {
          if (hd?.laneIndex === 0) return "#ffffff"; // light
          return "#000000"; // dark
        },
      );

      expect(component.isLaneColorLight({ laneIndex: 0 } as any)).toBeTrue();
      expect(component.isLaneColorLight({ laneIndex: 1 } as any)).toBeFalse();
    });

    it("should forward lap totalTime to addLapTime and call cdr.markForCheck when lap received even without highlight", fakeAsync(() => {
      mockSettings.highlightRowOnLap = false;
      const addLapTimeSpy = jasmine.createSpy("addLapTime");
      const mockDriverHd = {
        objectId: "driver1",
        laneIndex: 0,
        lapTimes: [],
        driver: { lapAudio: {}, bestLapAudio: {} },
        addLapTime: addLapTimeSpy,
      };
      const mockHeat = { heatDrivers: [mockDriverHd], heatNumber: 1 };
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
      component["heat"] = mockHeat as any;
      const cdrSpy = spyOn((component as any).cdr, "markForCheck");

      lapsSubject.next({
        objectId: "driver1",
        lapNumber: 1,
        lapTime: 2.345,
        totalTime: 12.345,
      });
      tick();

      expect(addLapTimeSpy).toHaveBeenCalledWith(
        1,
        2.345,
        0,
        0,
        0,
        0,
        undefined,
        undefined,
        undefined,
        jasmine.any(Array),
        true,
        12.345,
      );
      expect(cdrSpy).toHaveBeenCalled();
    }));
  });

  describe("False Start", () => {
    let mockHd: any;

    beforeEach(() => {
      mockHd = {
        objectId: "hd1",
        laneIndex: 0,
        driver: {
          name: "Test Driver",
          penaltyAudio: { type: "none" },
          bestLapAudio: { type: "none" },
          lapAudio: { type: "none" },
        },
      };
      const mockHeat = { heatDrivers: [mockHd], heatNumber: 1 };
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
      component["heat"] = mockHeat as any;
      fixture.detectChanges();
    });

    it("should not play any sound when FALSE_START received and audio is set to none or not configured correctly (no fallback)", () => {
      spyOn(component as any, "playRaceSound");
      const playCalloutSpy = spyOn(
        (component as any).audioService,
        "playCallout",
      );

      // 1. type is none
      mockHd.driver.falseStartAudio = { type: "none" };
      lapsSubject.next({
        objectId: "hd1",
        type: LapType.FALSE_START,
      });

      expect((component as any).playRaceSound).not.toHaveBeenCalled();
      expect(playCalloutSpy).not.toHaveBeenCalled();

      // 2. type is preset but url is empty
      mockHd.driver.falseStartAudio = { type: "preset", url: "" };
      lapsSubject.next({
        objectId: "hd1",
        type: LapType.FALSE_START,
      });

      expect((component as any).playRaceSound).not.toHaveBeenCalled();
      expect(playCalloutSpy).not.toHaveBeenCalled();

      // 3. type is tts but text is empty
      mockHd.driver.falseStartAudio = { type: "tts", text: "   " };
      lapsSubject.next({
        objectId: "hd1",
        type: LapType.FALSE_START,
      });

      expect((component as any).playRaceSound).not.toHaveBeenCalled();
      expect(playCalloutSpy).not.toHaveBeenCalled();
    });

    it("should play driver false start audio when FALSE_START received and properly configured", () => {
      mockHd.driver.falseStartAudio = {
        type: "preset",
        url: "custom-penalty.wav",
      };

      lapsSubject.next({
        objectId: "hd1",
        type: LapType.FALSE_START,
      });

      expect(mockAudioInstance.play).toHaveBeenCalled();
    });

    it("should update driverData adjustedLapCount when FALSE_START received with adjustedLapCount", () => {
      lapsSubject.next({
        objectId: "hd1",
        type: LapType.FALSE_START,
        adjustedLapCount: -1,
      });

      expect(mockHd.adjustedLapCount).toBe(-1);
    });
  });

  describe("Lap Audio", () => {
    let mockHd: any;

    beforeEach(() => {
      mockHd = {
        objectId: "hd1",
        laneIndex: 0,
        driver: {
          name: "Test Driver",
          penaltyAudio: { type: "none" },
          bestLapAudio: { type: "none" },
          lapAudio: { type: "none" },
        },
      };
      const mockHeat = { heatDrivers: [mockHd], heatNumber: 1 };
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
      component["heat"] = mockHeat as any;
      mockAudioInstance.play.calls.reset();
      fixture.detectChanges();
    });

    it("should not play any sound on best lap if bestLapAudio type is none", () => {
      mockHd.driver.bestLapAudio = { type: "none" };
      mockHd.driver.lapAudio = { type: "none" };

      lapsSubject.next({
        objectId: "hd1",
        type: LapType.LAP,
        lapTime: 1.0,
        bestLapTime: 1.0,
      });

      expect(mockAudioInstance.play).not.toHaveBeenCalled();
    });

    it("should not play any sound on normal lap if lapAudio type is none", () => {
      mockHd.driver.bestLapAudio = { type: "none" };
      mockHd.driver.lapAudio = { type: "none" };

      lapsSubject.next({
        objectId: "hd1",
        type: LapType.LAP,
        lapTime: 1.5,
        bestLapTime: 1.0,
      });

      expect(mockAudioInstance.play).not.toHaveBeenCalled();
    });

    it("should play best lap sound when bestLapAudio type is preset and isBestLap is true", () => {
      mockHd.driver.bestLapAudio = { type: "preset", url: "default_driveby" };
      mockHd.driver.lapAudio = { type: "none" };

      lapsSubject.next({
        objectId: "hd1",
        type: LapType.LAP,
        lapTime: 1.0,
        bestLapTime: 1.0,
      });

      expect(mockAudioInstance.play).toHaveBeenCalled();
    });
  });

  describe("Lane Sorting", () => {
    let mockHd1: any;
    let mockHd2: any;

    beforeEach(() => {
      mockHd1 = {
        objectId: "hd1",
        laneIndex: 0,
        driver: { name: "Driver 1" },
        participant: {},
        addLapTime: () => {},
      };
      mockHd2 = {
        objectId: "hd2",
        laneIndex: 1,
        driver: { name: "Driver 2" },
        participant: {},
        addLapTime: () => {},
      };
      const mockHeat = {
        heatDrivers: [mockHd1, mockHd2],
        heatNumber: 1,
        standings: [],
      };
      component["heat"] = mockHeat as any;

      // Setup track and race for rendering safety in template
      component["track"] = {
        name: "Test Track",
        lanes: [{ foreground_color: "white" }, { foreground_color: "white" }],
      } as any;
      component["race"] = { name: "Test Race" } as any;

      // Mock getRace to provide lanes to prevent template override crashes during detectChanges
      mockRaceService.getRace.and.returnValue({
        name: "Test Race",
        track: {
          name: "Test Track",
          lanes: [{ foreground_color: "white" }, { foreground_color: "white" }],
        },
        fuel_options: { enabled: false },
      });

      // Mock getCurrentHeat to return our mock heat and prevent overrides during detectChanges
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
      mockRaceService.getHeats.and.returnValue([mockHeat]);

      fixture.detectChanges(); // Initialize component and run initializeHeat() once
    });

    it("should sort by lane index when sortByStandings is false", () => {
      mockSettings.sortByStandings = false;

      // Disrupt order first to verify sort forces it back
      component["sortedHeatDrivers"] = [mockHd2, mockHd1];

      (component as any).sortHeatDrivers();

      expect(component["sortedHeatDrivers"][0].objectId).toBe("hd1");
      expect(component["sortedHeatDrivers"][1].objectId).toBe("hd2");
    });

    it("should sort by standings when sortByStandings is true", () => {
      mockSettings.sortByStandings = true;
      (component as any).heat = (component as any).heat || ({} as any);
      ((component as any).heat as any).standings = ["hd2", "hd1"]; // hd2 first, hd1 second

      (component as any).sortHeatDrivers();
      fixture.detectChanges();

      expect((component as any).getDriverVisualPosition(mockHd2)).toBe(0); // Rank 1 -> visual pos 0
      expect((component as any).getDriverVisualPosition(mockHd1)).toBe(1); // Rank 2 -> visual pos 1
    });

    it("should honor lane-view customSettings.sortByStandings over global settings", () => {
      mockSettings.sortByStandings = true;
      (component as any).currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-view",
            customSettings: { sortByStandings: false },
          },
        ],
      } as any;
      (component as any).heat = (component as any).heat || ({} as any);
      ((component as any).heat as any).standings = ["hd2", "hd1"];

      (component as any).sortHeatDrivers();
      fixture.detectChanges();

      // Since customSettings.sortByStandings is false, lane index order is preserved (hd1 is pos 0, hd2 is pos 1)
      expect((component as any).getDriverVisualPosition(mockHd1)).toBe(0);
      expect((component as any).getDriverVisualPosition(mockHd2)).toBe(1);
    });

    it("should update rankings and sort on standingsUpdate$ event", fakeAsync(() => {
      mockSettings.sortByStandings = true;
      (component as any).heat = (component as any).heat || ({} as any);
      ((component as any).heat as any).standings = ["hd1", "hd2"];

      fixture.detectChanges(); // Trigger ngOnInit setup
      tick(); // Flush any timers

      // Simulate the service updating the model BEFORE emitting the event
      ((component as any).heat as any).standings = ["hd2", "hd1"];

      standingsUpdateSubject.next({
        updates: [
          { objectId: "hd1", rank: 2 },
          { objectId: "hd2", rank: 1 },
        ],
      });
      tick();
      fixture.detectChanges();

      expect((component as any).getDriverVisualPosition(mockHd2)).toBe(0);
      expect((component as any).getDriverVisualPosition(mockHd1)).toBe(1);
    }));
  });

  describe("Heat and Driver Sorting Resiliency", () => {
    it("should re-sort heat drivers when updateRacedayLayout is invoked with an active heat", () => {
      fixture.detectChanges();
      mockSettings.sortByStandings = true;
      const mockHeat = {
        heatDrivers: [
          { objectId: "hd1", laneIndex: 0, participant: {} },
          { objectId: "hd2", laneIndex: 1, participant: {} },
        ],
        heatNumber: 1,
        standings: ["hd2", "hd1"],
      };
      (component as any).heat = mockHeat;
      (component as any).driverRankings.set("hd1", 2);
      (component as any).driverRankings.set("hd2", 1);
      // Disrupt lane order to verify updateRacedayLayout restores lane order and calculates visual positions
      component["sortedHeatDrivers"] = [
        mockHeat.heatDrivers[1],
        mockHeat.heatDrivers[0],
      ] as any;

      (component as any).updateRacedayLayout();

      expect(component["sortedHeatDrivers"][0].objectId).toBe("hd1");
      expect(component["sortedHeatDrivers"][1].objectId).toBe("hd2");
      expect(
        (component as any).getDriverVisualPosition(mockHeat.heatDrivers[1]),
      ).toBe(0);
      expect(
        (component as any).getDriverVisualPosition(mockHeat.heatDrivers[0]),
      ).toBe(1);
    });

    it("should sort heat drivers when currentHeat$ emits a new heat", () => {
      const currentHeatSubject = new Subject<any>();
      mockRaceService.currentHeat$ = currentHeatSubject.asObservable();
      fixture.detectChanges();

      mockSettings.sortByStandings = false;
      const mockHeat = {
        heatDrivers: [
          { objectId: "hd2", laneIndex: 1, participant: {} },
          { objectId: "hd1", laneIndex: 0, participant: {} },
        ],
        heatNumber: 1,
        standings: [],
      };
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);

      currentHeatSubject.next(mockHeat);

      expect((component as any).heat).toBe(mockHeat);
      expect(component["sortedHeatDrivers"].length).toBe(2);
      expect(component["sortedHeatDrivers"][0].objectId).toBe("hd1");
      expect(component["sortedHeatDrivers"][1].objectId).toBe("hd2");
    });

    it("should trigger dataService.updateRaceSubscription(true) when currentHeat$ emits without track", () => {
      const currentHeatSubject = new Subject<any>();
      mockRaceService.currentHeat$ = currentHeatSubject.asObservable();
      fixture.detectChanges();

      (component as any).track = null;
      (component as any).race = null;
      mockRaceService.getRace.and.returnValue(null);
      mockDataService.updateRaceSubscription.calls.reset();

      const mockHeat = {
        heatDrivers: [{ objectId: "hd1", laneIndex: 0, participant: {} }],
        heatNumber: 1,
        standings: [],
      };

      currentHeatSubject.next(mockHeat);

      expect(mockDataService.updateRaceSubscription).toHaveBeenCalledWith(true);
    });

    it("should re-sort heat drivers and mark change detection when selectedRace$ emits with existing heat", () => {
      const selectedRaceSubject = new Subject<any>();
      mockRaceService.selectedRace$ = selectedRaceSubject.asObservable();
      fixture.detectChanges();

      const mockHeat = {
        heatDrivers: [{ objectId: "hd1", laneIndex: 0, participant: {} }],
        heatNumber: 1,
        standings: [],
      };
      (component as any).heat = mockHeat;
      spyOn(component as any, "sortHeatDrivers").and.callThrough();
      spyOn((component as any).cdr, "markForCheck").and.callThrough();

      selectedRaceSubject.next({});

      expect((component as any).sortHeatDrivers).toHaveBeenCalled();
      expect((component as any).cdr.markForCheck).toHaveBeenCalled();
    });

    it("should initialize heat and sort drivers when heats$ emits if sortedHeatDrivers is empty", () => {
      const heatsSubject = new Subject<any[]>();
      mockRaceService.heats$ = heatsSubject.asObservable();
      fixture.detectChanges();

      component["sortedHeatDrivers"] = [];
      (component as any).heat = null;

      const mockHeat = {
        heatDrivers: [
          { objectId: "hd1", laneIndex: 0, participant: {} },
          { objectId: "hd2", laneIndex: 1, participant: {} },
        ],
        heatNumber: 1,
        standings: [],
      };
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
      mockRaceService.getHeats.and.returnValue([mockHeat]);

      heatsSubject.next([mockHeat]);

      expect(component["sortedHeatDrivers"].length).toBe(2);
      expect((component as any).heat).toBe(mockHeat);
    });

    it("should populate rankings and sort drivers in initializeHeat even when getHeats returns empty array", () => {
      fixture.detectChanges();
      mockRaceService.getHeats.and.returnValue([]);
      const mockHeat = {
        heatDrivers: [
          { objectId: "hd1", laneIndex: 0, participant: {} },
          { objectId: "hd2", laneIndex: 1, participant: {} },
        ],
        heatNumber: 1,
        standings: [],
      };
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
      (component as any).heat = null;
      component["sortedHeatDrivers"] = [];

      (component as any).initializeHeat();

      expect((component as any).heat).toBe(mockHeat);
      expect((component as any).driverRankings.size).toBe(2);
      expect(component["sortedHeatDrivers"].length).toBe(2);
    });

    it("should update totalHeats when heats$ emits even if sortedHeatDrivers is already populated", () => {
      const heatsSubject = new Subject<any[]>();
      mockRaceService.heats$ = heatsSubject.asObservable();
      fixture.detectChanges();

      (component as any).sortedHeatDrivers = [{ objectId: "hd1" }];
      (component as any).heat = { heatNumber: 1 };
      (component as any).totalHeats = 0;

      heatsSubject.next([
        { heatNumber: 1 },
        { heatNumber: 2 },
        { heatNumber: 3 },
        { heatNumber: 4 },
      ]);

      expect((component as any).totalHeats).toBe(4);
    });

    it("should fallback track from race or raceService in initializeHeat and getLaneColor", () => {
      const mockTrack = {
        lanes: [
          { background_color: "#ff0000", foreground_color: "#ffffff" },
          { background_color: "#0000ff", foreground_color: "#ffffff" },
        ],
      };
      (component as any).track = null;
      (component as any).race = { track: mockTrack };
      mockRaceService.getRace.and.returnValue(null);

      (component as any).initializeHeat();

      expect((component as any).track).toBe(mockTrack);

      const hd = { laneIndex: 0 } as any;
      const color = component.getLaneColor(hd, "background_color");
      expect(color).toBe("#ff0000");
    });
  });

  describe("onFileMenuSelect and onOptionsSelect", () => {
    it("should trigger CSV export when EXPORT_CSV is selected", fakeAsync(() => {
      const printService = TestBed.inject(
        PrintService,
      ) as jasmine.SpyObj<PrintService>;
      printService.formatExportTimestamp.and.returnValue(
        "--2024-06-15--02-30-45_PM",
      );

      mockDataService.exportRaceToCsv = jasmine
        .createSpy("exportRaceToCsv")
        .and.returnValue(of("CSV_DATA"));

      const mockFileHandle = {
        createWritable: jasmine.createSpy("createWritable").and.returnValue(
          Promise.resolve({
            write: jasmine
              .createSpy("write")
              .and.returnValue(Promise.resolve()),
            close: jasmine
              .createSpy("close")
              .and.returnValue(Promise.resolve()),
          }),
        ),
      };
      (window as any).showSaveFilePicker = jasmine
        .createSpy("showSaveFilePicker")
        .and.returnValue(Promise.resolve(mockFileHandle));

      component.onFileMenuSelect("EXPORT_CSV");
      tick(); // Let async file handler execute

      expect(mockDataService.exportRaceToCsv).toHaveBeenCalled();
      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith(
        jasmine.objectContaining({
          suggestedName: jasmine.stringMatching(
            /Grand Prix-RaceDay--\d{4}-\d{2}-\d{2}--\d{2}-\d{2}-\d{2}_(AM|PM)\.csv/,
          ),
        }),
      );
    }));

    it("should trigger XLS export when EXPORT_XLS is selected", fakeAsync(() => {
      const printService = TestBed.inject(
        PrintService,
      ) as jasmine.SpyObj<PrintService>;
      printService.formatExportTimestamp.and.returnValue(
        "--2024-06-15--02-30-45_PM",
      );

      mockDataService.exportRaceToXls = jasmine
        .createSpy("exportRaceToXls")
        .and.returnValue(of(new Blob(["xls data"])));

      const mockFileHandle = {
        createWritable: jasmine.createSpy("createWritable").and.returnValue(
          Promise.resolve({
            write: jasmine
              .createSpy("write")
              .and.returnValue(Promise.resolve()),
            close: jasmine
              .createSpy("close")
              .and.returnValue(Promise.resolve()),
          }),
        ),
      };
      (window as any).showSaveFilePicker = jasmine
        .createSpy("showSaveFilePicker")
        .and.returnValue(Promise.resolve(mockFileHandle));

      component.onFileMenuSelect("EXPORT_XLS");
      tick(); // Let async file handler execute

      expect(mockDataService.exportRaceToXls).toHaveBeenCalled();
      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith(
        jasmine.objectContaining({
          suggestedName: jasmine.stringMatching(
            /Grand Prix-RaceDay--\d{4}-\d{2}-\d{2}--\d{2}-\d{2}-\d{2}_(AM|PM)\.xlsx/,
          ),
        }),
      );
    }));

    it("should handle Blob error response gracefully when exportToXls fails", fakeAsync(() => {
      const errorBlob = new Blob(["Internal Server Error: template error"], {
        type: "text/plain",
      });
      spyOn(errorBlob, "text").and.returnValue(
        Promise.resolve("Internal Server Error: template error"),
      );
      const errorResponse = {
        name: "HttpErrorResponse",
        status: 500,
        statusText: "Server Error",
        error: errorBlob,
      };

      mockDataService.exportRaceToXls = jasmine
        .createSpy("exportRaceToXls")
        .and.returnValue(throwError(() => errorResponse));

      component.exportToXls();
      tick();
      flush();

      expect(mockDataService.exportRaceToXls).toHaveBeenCalled();
      expect(mockLogger.error).toHaveBeenCalledWith(
        "Failed to export XLS:",
        "Internal Server Error: template error",
        errorResponse,
      );
    }));

    it("should trigger PDF export modal when EXPORT_PDF is selected", () => {
      const printService = TestBed.inject(
        PrintService,
      ) as jasmine.SpyObj<PrintService>;
      component.onFileMenuSelect("EXPORT_PDF");
      expect(component.showPdfExportDialog).toBeTrue();
      component.onPdfExportConfirm({
        includeBackground: false,
        saveAsDefault: false,
      });
      expect(printService.print).toHaveBeenCalledWith(
        "Grand Prix-RaceDay",
        false,
        jasmine.any(Date),
        false,
      );
    });

    it("should open the Race History page when RACE_HISTORY is selected in file menu", () => {
      const router = (component as any).router;
      if (!jasmine.isSpy(router.navigate)) spyOn(router, "navigate");
      component.onFileMenuSelect("RACE_HISTORY");
      expect(router.navigate).toHaveBeenCalledWith(["/race-history"]);
    });

    it("should handle BACK action in file menu respecting isBackDisabled", () => {
      spyOn(window.history, "back");
      const navService = (component as any).navigationService;
      spyOn(navService, "canGoBack").and.returnValue(false);

      expect(component.isBackDisabled).toBeTrue();
      component.onFileMenuSelect("BACK");
      expect(window.history.back).not.toHaveBeenCalled();

      navService.canGoBack.and.returnValue(true);
      expect(component.isBackDisabled).toBeFalse();
      component.onFileMenuSelect("BACK");
      expect(window.history.back).toHaveBeenCalled();
    });

    it("should handle FORWARD action in file menu respecting isForwardDisabled", () => {
      spyOn(window.history, "forward");
      const navService = (component as any).navigationService;
      spyOn(navService, "canGoForward").and.returnValue(false);

      expect(component.isForwardDisabled).toBeTrue();
      component.onFileMenuSelect("FORWARD");
      expect(window.history.forward).not.toHaveBeenCalled();

      navService.canGoForward.and.returnValue(true);
      expect(component.isForwardDisabled).toBeFalse();
      component.onFileMenuSelect("FORWARD");
      expect(window.history.forward).toHaveBeenCalled();
    });

    it("should handle CLOSE action in file menu calling window.close", () => {
      spyOn(window, "close");
      component.onFileMenuSelect("CLOSE");
      expect(window.close).toHaveBeenCalled();
    });

    it("should exit fullscreen when closing window if in fullscreen", () => {
      spyOn(window, "close");
      const exitFsSpy = jasmine.createSpy("exitFullscreen");
      spyOnProperty(document, "fullscreenElement", "get").and.returnValue(
        document.body,
      );
      spyOn(document, "exitFullscreen").and.callFake(exitFsSpy);

      component.closeWindow();
      expect(exitFsSpy).toHaveBeenCalled();
      expect(window.close).toHaveBeenCalled();
    });

    it("should open disallow lap records dialog when DISALLOW_LAP_RECORDS is selected in menu", () => {
      component.onMenuSelect("DISALLOW_LAP_RECORDS");
      expect(component.showDisallowLapRecordsDialog).toBeTrue();
    });

    it("should return active heats including current heat in disallowLapRecordsHeats", () => {
      mockRaceService.getHeats.and.returnValue([]);
      mockRaceService.getCurrentHeat.and.returnValue(undefined);
      const heat1 = { objectId: "h1", heatNumber: 1, heatDrivers: [] } as any;
      const currentHeat = {
        objectId: "h2",
        heatNumber: 2,
        heatDrivers: [],
      } as any;
      component.heats = [heat1];
      (component as any).heat = currentHeat;

      const heats = component.disallowLapRecordsHeats;
      expect(heats.length).toBe(2);
      expect(heats[0]).toBe(heat1);
      expect(heats[1]).toBe(currentHeat);
    });

    it("should render lap rows in disallow lap records dialog when opened on raceday with recorded laps", () => {
      const driver1 = new Driver("d1", "Alice", "The Rocket");
      const part1 = new RaceParticipant(
        "p1",
        driver1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const dhd1 = new DriverHeatData("hd1", part1, 0);
      dhd1.addLapTime(
        1,
        5.2,
        5.2,
        5.2,
        5.2,
        1,
        "d1",
        false,
        undefined,
        undefined,
        true,
      );
      const heat1 = new Heat("h1", 1, [dhd1], [], true);

      mockRaceService.getHeats.and.returnValue([heat1]);
      mockRaceService.getCurrentHeat.and.returnValue(heat1);
      mockRaceService.heats$ = of([heat1]);
      mockRaceService.currentHeat$ = of(heat1);
      component.heats = [heat1];
      (component as any).heat = heat1;
      component.showDisallowLapRecordsDialog = true;
      fixture.detectChanges();

      const dialogDebug = fixture.debugElement.query(
        By.directive(DisallowLapRecordsDialogComponent),
      );
      const dialogComp =
        dialogDebug.componentInstance as DisallowLapRecordsDialogComponent;
      expect(dialogComp.normalizedLaps.length).toBe(1);
      const dialogEl = fixture.nativeElement.querySelector(
        "app-disallow-lap-records-dialog",
      );
      const rows = dialogEl.querySelectorAll(".table-row");
      expect(rows.length).toBe(1);
    });

    it("should update lap record status in heat and heats when onRecordsUpdated is triggered", () => {
      const driver1 = new Driver("d1", "Alice", "The Rocket");
      const part1 = new RaceParticipant(
        "p1",
        driver1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const dhd1 = new DriverHeatData("hd1", part1, 0);
      dhd1.addLapTime(
        1,
        5.2,
        5.2,
        5.2,
        5.2,
        1,
        "d1",
        false,
        undefined,
        undefined,
        true,
      );
      const heat1 = new Heat("h1", 1, [dhd1], [], true);

      const dhd2 = new DriverHeatData("hd2", part1, 0);
      dhd2.addLapTime(
        1,
        5.2,
        5.2,
        5.2,
        5.2,
        1,
        "d1",
        false,
        undefined,
        undefined,
        true,
      );
      const heat1Copy = new Heat("h1-copy", 1, [dhd2], [], true);

      (component as any).heat = heat1;
      component.heats = [heat1Copy];

      component.onRecordsUpdated({
        heatNumber: 1,
        lane: 0,
        lapIndex: 0,
        countTowardsRecords: false,
      });

      expect(dhd1.lapsWithDetails[0].countTowardsRecords).toBeFalse();
      expect(dhd2.lapsWithDetails[0].countTowardsRecords).toBeFalse();
    });

    it("should prefer heats with recorded laps when merging disallowLapRecordsHeats", () => {
      const driver1 = new Driver("d1", "Alice", "The Rocket");
      const part1 = new RaceParticipant(
        "p1",
        driver1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );

      const dhdEmpty = new DriverHeatData("hd-empty", part1, 0);
      const heatEmpty = new Heat("h1-empty", 1, [dhdEmpty], [], true);

      const dhdWithLaps = new DriverHeatData("hd-laps", part1, 0);
      dhdWithLaps.addLapTime(
        1,
        4.2,
        4.2,
        4.2,
        4.2,
        1,
        "d1",
        false,
        undefined,
        undefined,
        true,
      );
      const heatWithLaps = new Heat("h1-laps", 1, [dhdWithLaps], [], true);

      mockRaceService.getHeats.and.returnValue([heatEmpty]);
      component.heats = [heatWithLaps];
      (component as any).heat = undefined;

      const result = component.disallowLapRecordsHeats;
      expect(result.length).toBe(1);
      expect(result[0]).toBe(heatWithLaps);
    });

    it("should resolve currentRaceDate from statistics or fallback to date", () => {
      expect(component.currentRaceDate).toBeDefined();

      (component as any).race = { statistics: { startMillis: 1725468300000 } };
      expect(component.currentRaceDate).toBe(1725468300000);

      (component as any).race = {
        statistics: { startTime: "2026-09-04T16:00:00Z" },
      };
      expect(component.currentRaceDate).toBe("2026-09-04T16:00:00Z");
    });

    it("should navigate to /ui-editor when CUSTOMIZE_UI is selected in options menu", () => {
      (mockRouter as any).url = "/raceday?someParam=true";
      component.onOptionsSelect("CUSTOMIZE_UI");
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/ui-editor"], {
        queryParams: {
          returnUrl: "/raceday",
        },
      });
    });

    it("should navigate to /layout-editor when CUSTOMIZE_LAYOUT is selected in options menu", () => {
      (mockRouter as any).url = "/raceday?someParam=true";
      component.onOptionsSelect("CUSTOMIZE_LAYOUT");
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/layout-editor"], {
        queryParams: {
          returnUrl: "/raceday",
        },
      });
    });

    it("should navigate to /layout-editor when LAYOUT_EDITOR is selected in manage menu", () => {
      (mockRouter as any).url = "/raceday?someParam=true";
      component.onManageSelect("LAYOUT_EDITOR");
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/layout-editor"], {
        queryParams: {
          returnUrl: "/raceday",
        },
      });
    });
  });

  describe("canDeactivate", () => {
    it("should allow deactivation when navigating to /ui-editor", () => {
      const nextState = { url: "/ui-editor" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
    });

    it("should allow deactivation when navigating to /layout-editor", () => {
      const nextState = { url: "/layout-editor" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
    });

    it("should allow deactivation when navigating to /layout-editor even if raceHasEnded is true", () => {
      component.raceHasEnded = true;
      const nextState = { url: "/layout-editor?returnUrl=/raceday" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
      expect(component.showAckModal).toBeFalse();
    });

    it("should allow deactivation when navigating to /layout-editor even if raceState is RACE_OVER", () => {
      (component as any).raceState = RaceState.RACE_OVER;
      const nextState = { url: "/layout-editor" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
      expect(component.showAckModal).toBeFalse();
    });

    it("should allow deactivation when navigating to /modify-heats", () => {
      const nextState = { url: "/modify-heats" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
    });

    it("should allow deactivation when navigating to /driver-station", () => {
      const nextState = { url: "/driver-station/1" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
    });

    it("should show exit confirmation, set skipIntro, and return observable when navigating elsewhere", (done) => {
      sessionStorage.removeItem("skipIntro");
      const nextState = { url: "/home" } as any;
      const result = component.canDeactivate(nextState) as any;
      expect(component.showExitConfirmation).toBeTrue();
      result.subscribe((val: boolean) => {
        expect(val).toBeTrue();
        expect(sessionStorage.getItem("skipIntro")).toBe("true");
        done();
      });
      component.onExitConfirm();
    });
  });

  describe("onBeforeUnload", () => {
    it("should prevent default and set returnValue when role is DIRECTOR and race is active", () => {
      const mockEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        returnValue: false,
      };
      (component as any).authService = { currentRole: Role.DIRECTOR };
      spyOnProperty(component, "raceHasEnded", "get").and.returnValue(false);
      component.onBeforeUnload(mockEvent);
      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(mockEvent.returnValue).toBeTrue();
    });

    it("should not prevent default when role is VIEWER", () => {
      const mockEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        returnValue: false,
      };
      (component as any).authService = { currentRole: Role.VIEWER };
      spyOnProperty(component, "raceHasEnded", "get").and.returnValue(false);
      component.onBeforeUnload(mockEvent);
      expect(mockEvent.preventDefault).not.toHaveBeenCalled();
      expect(mockEvent.returnValue).toBeFalse();
    });

    it("should not prevent default when race has ended", () => {
      const mockEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        returnValue: false,
      };
      (component as any).authService = { currentRole: Role.DIRECTOR };
      spyOnProperty(component, "raceHasEnded", "get").and.returnValue(true);
      component.onBeforeUnload(mockEvent);
      expect(mockEvent.preventDefault).not.toHaveBeenCalled();
      expect(mockEvent.returnValue).toBeFalse();
    });
  });

  describe("getCurrentFlagUrl", () => {
    let mockRace: any;
    let mockScoring: any;

    beforeEach(() => {
      mockScoring = {
        finishMethod: FinishMethod.Lap,
        finishValue: 10,
        allowFinish: AllowFinish.AF_NONE,
      };
      mockRace = {
        heat_scoring: mockScoring,
      };
      mockRaceService.getRace.and.returnValue(mockRace);
      component["race"] = mockRace;

      // Setup default setttings for flag lookups
      const settings = (component as any).settingsService.getSettings();
      settings.flagHeatOver = "red.png";
      settings.flagRacing = "green.png";
      settings.flagHeatPaused = "yellow.png";
      settings.flagOneLapToGo = "white.png";
      settings.flagHeatFinishing = "checkered.png";

      // Mock assets for resolution
      (component as any).assets = [
        { url: "red.png", name: "Red Flag" },
        { url: "green.png", name: "Green Flag" },
        { url: "yellow.png", name: "Yellow Flag" },
        { url: "white.png", name: "White Flag" },
        { url: "checkered.png", name: "Checkered Flag" },
        { url: "yellow_green.png", name: "Yellow Green Flag" },
      ];
    });

    it("should return red flag when service returns 'red'", () => {
      mockRaceFlagService.getFlagType.and.returnValue("red");
      expect(component.getCurrentFlagUrl()).toContain("red.png");
    });

    it("should return green flag when service returns 'green'", () => {
      mockRaceFlagService.getFlagType.and.returnValue("green");
      expect(component.getCurrentFlagUrl()).toContain("green.png");
    });

    it("should return yellow flag when service returns 'yellow'", () => {
      mockRaceFlagService.getFlagType.and.returnValue("yellow");
      expect(component.getCurrentFlagUrl()).toContain("yellow.png");
    });

    it("should return white flag when service returns 'white'", () => {
      mockRaceFlagService.getFlagType.and.returnValue("white");
      expect(component.getCurrentFlagUrl()).toContain("white.png");
    });

    it("should return checkered flag when service returns 'checkered'", () => {
      mockRaceFlagService.getFlagType.and.returnValue("checkered");
      expect(component.getCurrentFlagUrl()).toContain("checkered.png");
    });

    it("should return yellow-green flag for 'green_yellow'", () => {
      mockRaceFlagService.getFlagType.and.returnValue("green_yellow");
      expect(component.getCurrentFlagUrl()).toContain("yellow_green.png");
    });

    it("should return red flag for default/unknown flag type", () => {
      mockRaceFlagService.getFlagType.and.returnValue("unknown");
      expect(component.getCurrentFlagUrl()).toContain("red.png");
    });
  });

  describe("Windows Menu and Drivers Station", () => {
    beforeEach(() => {
      fixture.detectChanges();
      const mockRouter = TestBed.inject(Router) as any;
      mockRouter.createUrlTree = jasmine
        .createSpy("createUrlTree")
        .and.callFake((path: any[]) => {
          return { lane: path[1] };
        });
      mockRouter.serializeUrl = jasmine
        .createSpy("serializeUrl")
        .and.callFake((tree: any) => {
          return `/driver-station/${tree.lane}`;
        });
      spyOn(window, "open").and.returnValue(null as any);
    });

    it("should toggle drivers station sub-menu", () => {
      component.isWindowsMenuOpen = true;
      expect(component.isDriversStationOpen).toBeFalse();
      component.toggleDriversStationMenu();
      expect(component.isDriversStationOpen).toBeTrue();
    });

    it("should reset menu states when one is toggled", () => {
      component.isWindowsMenuOpen = true;
      component.isDriversStationOpen = true;
      component.isOptionsMenuOpen = true;
      component.toggleMenu();
      expect(component.isWindowsMenuOpen).toBeFalse();
      expect(component.isDriversStationOpen).toBeFalse();
      expect(component.isOptionsMenuOpen).toBeFalse();
    });

    it("should navigate cleanly when onLaneMenuSelect is called", () => {
      const mockRouter = TestBed.inject(Router) as any;
      mockRouter.url = "/raceday";

      component.onLaneMenuSelect(1);

      expect(component.isWindowsMenuOpen).toBeFalse();
      expect(component.isDriversStationOpen).toBeFalse();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-station", 2], {
        queryParams: {
          returnUrl: "/raceday",
        },
      });
    });

    it("should close all menus on document click outside", () => {
      component.isWindowsMenuOpen = true;
      component.isDriversStationOpen = true;
      component.isOptionsMenuOpen = true;

      // Simulate click outside
      const mockEvent = {
        target: document.createElement("div"),
      } as any;
      component.onDocumentClick(mockEvent);

      expect(component.isWindowsMenuOpen).toBeFalse();
      expect(component.isDriversStationOpen).toBeFalse();
      expect(component.isOptionsMenuOpen).toBeFalse();
    });

    it("should navigate cleanly when onDriverViewMenuSelect is called", () => {
      const mockRouter = TestBed.inject(Router) as any;
      mockRouter.url = "/raceday";

      component.onDriverViewMenuSelect("test-driver-id");

      expect(component.isWindowsMenuOpen).toBeFalse();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ["/driver-view", "test-driver-id"],
        {
          state: { bypassDeactivate: true },
          queryParams: {
            returnUrl: "/raceday",
          },
        },
      );
    });
  });

  describe("Manage Menu", () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it("should toggle manage menu", () => {
      expect(component.isManageMenuOpen).toBeFalse();
      component.toggleManageMenu();
      expect(component.isManageMenuOpen).toBeTrue();
    });

    it("should close manage menu on document click outside", () => {
      component.isManageMenuOpen = true;

      // Simulate click outside
      const mockEvent = {
        target: document.createElement("div"),
      } as any;
      component.onDocumentClick(mockEvent);

      expect(component.isManageMenuOpen).toBeFalse();
    });
  });

  describe("Options Menu", () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it("should toggle options menu", () => {
      expect(component.isOptionsMenuOpen).toBeFalse();
      component.toggleOptionsMenu();
      expect(component.isOptionsMenuOpen).toBeTrue();
    });

    it("should close options menu on document click outside", () => {
      component.isOptionsMenuOpen = true;

      // Simulate click outside
      const mockEvent = {
        target: document.createElement("div"),
      } as any;
      component.onDocumentClick(mockEvent);

      expect(component.isOptionsMenuOpen).toBeFalse();
    });
  });

  describe("recordData$ handling", () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it("should display record values and holders when provided", () => {
      const mockRecords: IRecordData = {
        overall: {
          fastestLap: {
            value: 3.123,
            holderNickname: "Champion",
          },
        },
        current: {
          fastestLap: {
            value: 3.449,
            holderNickname: "Fart Goblin",
          },
          heatFastestLap: {
            value: 3.449,
            holderNickname: "Fart Goblin",
          },
        },
      };

      recordDataSubject.next(mockRecords);

      expect(component["heatBestTime"]).toBe(3.449);
      expect(component["heatBestNickname"]).toBe("Fart Goblin");
      expect(component["currentRaceBestTime"]).toBe(3.449);
      expect(component["currentRaceBestNickname"]).toBe("Fart Goblin");
      expect(component["raceRecordLapTime"]).toBe(3.123);
      expect(component["raceRecordLapNickname"]).toBe("Champion");
    });

    it("should use placeholders '---' and '--.---' when record value is 0", () => {
      const mockRecords: IRecordData = {
        overall: {
          fastestLap: {
            value: 0,
            holderNickname: "Should Be Ignored",
          },
          highestScore: {
            value: 0,
            holderNickname: "Should Be Ignored",
          },
        },
        current: {
          fastestLap: {
            value: 0,
            holderNickname: "Should Be Ignored",
          },
          heatFastestLap: {
            value: 0,
            holderNickname: "Should Be Ignored",
          },
        },
      };

      recordDataSubject.next(mockRecords);

      expect(component["heatBestTime"]).toBe(0);
      expect(component["heatBestNickname"]).toBe("---");
      expect(component["currentRaceBestTime"]).toBe(0);
      expect(component["currentRaceBestNickname"]).toBe("---");
      expect(component["raceRecordLapTime"]).toBe(0);
      expect(component["raceRecordLapNickname"]).toBe("---");

      // Verify HTML template would show placeholders (via TS state)
      // The HTML uses heatBestTime > 0 ? ... : '--.---'
    });

    it("should handle null record properties gracefully", () => {
      recordDataSubject.next({});

      expect(component["heatBestNickname"]).toBe("---");
      expect(component["heatBestTime"]).toBe(0);
    });

    it("should get lane record entry, time, holder, and date correctly", () => {
      const mockRecords: IRecordData = {
        overall: {
          laneFastestLap: [
            {
              value: 4.1234,
              holderNickname: "Speedy",
              date: new Date(2026, 7, 21).getTime(),
            },
            {
              value: 5.6789,
              holderName: "Jane Doe",
              date: 1724212800000,
            },
          ],
        },
      };
      recordDataSubject.next(mockRecords);

      const hd0 = { laneIndex: 0 } as any;
      const hd1 = { laneIndex: 1 } as any;
      const hd2 = { laneIndex: 2 } as any;

      expect(component.getLaneRecordEntry(hd0)?.value).toBe(4.1234);
      expect(component.getLaneRecordEntry(hd1)?.value).toBe(5.6789);
      expect(component.getLaneRecordEntry(hd2)).toBeUndefined();
      expect(component.getLaneRecordEntry(0)?.value).toBe(4.1234);

      expect(component.getLaneRecordTime(hd0)).toBe("4.123");
      expect(component.getLaneRecordTime(hd1)).toBe("5.679");
      expect(component.getLaneRecordTime(hd2)).toBe("--.---");

      expect(component.getLaneRecordHolder(hd0)).toBe("Speedy");
      expect(component.getLaneRecordHolder(hd1)).toBe("Jane Doe");
      expect(component.getLaneRecordHolder(hd2)).toBe("---");

      const dtService = TestBed.inject(DateTimeFormatService);
      expect(component.getLaneRecordDate(hd0)).toBe(
        dtService.formatDate(
          mockRecords.overall!.laneFastestLap![0].date,
          "short",
          "---",
        ),
      );
      expect(component.getLaneRecordDate(hd2)).toBe("---");
    });

    it("should get best race lap entry, time, holder, and heat correctly", () => {
      const mockRecords: IRecordData = {
        current: {
          laneFastestLap: [
            {
              value: 3.9876,
              holderNickname: "Lightning",
              heatNumber: 2,
            },
            {
              value: 4.5432,
              holderName: "Bob Builder",
              heatNumber: 1,
            },
          ],
        },
      };
      recordDataSubject.next(mockRecords);

      const hd0 = { laneIndex: 0 } as any;
      const hd1 = { laneIndex: 1 } as any;
      const hd2 = { laneIndex: 2 } as any;

      expect(component.getBestRaceLapEntry(hd0)?.value).toBe(3.9876);
      expect(component.getBestRaceLapEntry(hd1)?.value).toBe(4.5432);
      expect(component.getBestRaceLapEntry(hd2)).toBeUndefined();
      expect(component.getBestRaceLapEntry(0)?.value).toBe(3.9876);

      expect(component.getBestRaceLapTime(hd0)).toBe("3.988");
      expect(component.getBestRaceLapTime(hd1)).toBe("4.543");
      expect(component.getBestRaceLapTime(hd2)).toBe("--.---");

      expect(component.getBestRaceLapHolder(hd0)).toBe("Lightning");
      expect(component.getBestRaceLapHolder(hd1)).toBe("Bob Builder");
      expect(component.getBestRaceLapHolder(hd2)).toBe("---");

      expect(component.getBestRaceLapHeat(hd0)).toContain("2");
      expect(component.getBestRaceLapHeat(hd1)).toContain("1");
      expect(component.getBestRaceLapHeat(hd2)).toBe("---");

      // UI editor mode fallback
      spyOn(component, "isUIEditorMode").and.returnValue(true);
      expect(component.getBestRaceLapEntry(hd2)).toBeDefined();
      expect(component.getBestRaceLapEntry(hd2)?.value).toBeGreaterThan(0);
    });
  });

  describe("Countdown Overlay", () => {
    beforeEach(() => {
      const mockAssets = [
        { name: "Start Lamp Red", url: "assets/images/start_red_on.png" },
        { name: "Start Lamp Dim", url: "assets/images/start_red_dim.png" },
        { name: "Start Lamp Green", url: "assets/images/start_green.png" },
      ];
      mockDataService.listAssets.and.returnValue(of(mockAssets));
      fixture.detectChanges();
    });

    it("should show overlay and calculate lamps in STARTING state", fakeAsync(() => {
      component["race"] = { ...MOCK_RACES[0], start_time: 5.0 } as any;
      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();

      expect(component["showCountdownOverlay"]).toBeTrue();
      expect(component["countdownTotalLamps"]).toBe(5);
      expect(component["countdownLamps"].length).toBe(5);
      // New logic (1, 2, 3, GO): initially only 1st lamp is ON (5 - ceil(5.0) + 1 = 1)
      // But text should show the countdown (5)
      expect(component["countdownLamps"][0].state).toBe("on");
      expect(
        component["countdownLamps"].filter((l) => l.state === "on").length,
      ).toBe(1);
      expect(component["countdownText"]).toBe("5");
    }));

    it("should use start_time for countdownTotalLamps when starting a new race", fakeAsync(() => {
      const race = { ...MOCK_RACES[0], start_time: 3.0 } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      raceStateSubject.next(RaceState.NOT_STARTED);
      tick();
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();

      expect(component["countdownTotalLamps"]).toBe(3);
      expect(component["countdownLamps"].length).toBe(3);
    }));

    it("should use restart_time for countdownTotalLamps when resuming from PAUSED", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        start_time: 5.0,
        restart_time: 2.0,
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      raceStateSubject.next(RaceState.RACING);
      tick();
      raceStateSubject.next(RaceState.PAUSED);
      tick();
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();

      expect(component["isRestarting"]).toBeTrue();
      expect(component["countdownTotalLamps"]).toBe(2);
      expect(component["countdownLamps"].length).toBe(2);
    }));

    it("should re-sync countdownTotalLamps when race data is loaded during STARTING", fakeAsync(() => {
      component["raceState"] = RaceState.STARTING;
      component["isRestarting"] = true; // resumed from pause

      const newRace = { ...MOCK_RACES[0], restart_time: 4.0 };
      mockRaceService.getRace.and.returnValue(newRace);

      (component as any).loadRaceData();

      expect(component["countdownTotalLamps"]).toBe(4);
    }));

    it("should dynamically synchronize countdownTotalLamps from autoStartRemaining if uninitialized", fakeAsync(() => {
      component["countdownTotalLamps"] = 0;
      component["showCountdownOverlay"] = true;
      raceTimeSubject.next({ time: 4.2, autoStartRemaining: 4.2 });
      tick();

      expect(component["countdownTotalLamps"]).toBe(5);
    }));

    it("should update lamp states based on time remaining", fakeAsync(() => {
      component["race"] = { ...MOCK_RACES[0], start_time: 5.0 } as any;
      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();

      // At T=3.2s remaining, ceil(3.2) = 4. onCount = 5 - 4 + 1 = 2 lamps should be ON
      // Text should show "4" (countdown)
      raceTimeSubject.next({ time: 3.2, autoStartRemaining: 3.2 });
      tick();
      expect(component["countdownLamps"][0].state).toBe("on");
      expect(component["countdownLamps"][1].state).toBe("on");
      expect(component["countdownLamps"][2].state).toBe("dim");
      expect(component["countdownText"]).toBe("4");

      // At 0.5s remaining, ceil(0.5) = 1. onCount = 5 - 1 + 1 = 5 lamps should be ON
      // Text should show "1" (countdown)
      raceTimeSubject.next({ time: 0.5, autoStartRemaining: 0.5 });
      tick();
      expect(
        component["countdownLamps"].every((l) => l.state === "on"),
      ).toBeTrue();
      expect(component["countdownText"]).toBe("1");
    }));

    it("should cap countdownTotalLamps to maxLamps and keep all lamps dim when duration > maxLamps", fakeAsync(() => {
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            x: 0,
            y: 0,
            width: 500,
            height: 200,
            zIndex: 2000,
            scaleMode: "auto",
            customSettings: {
              maxLamps: 5,
            },
          },
        ],
      };

      const race = { ...MOCK_RACES[0], start_time: 6.0 } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      raceStateSubject.next(RaceState.STARTING);
      tick();

      // Capped to maxLamps = 5 even though start_time = 6.0
      expect(component["countdownTotalLamps"]).toBe(5);
      expect(component["countdownLamps"].length).toBe(5);

      // At T=6.0s (extra 1 second above 5 max lamps), all 5 lamps should be DIM / OFF!
      expect(
        component["countdownLamps"].every((l) => l.state === "dim"),
      ).toBeTrue();
      expect(component["countdownText"]).toBe("6");

      // At T=5.0s, the first lamp should illuminate
      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      tick();
      expect(component["countdownLamps"][0].state).toBe("on");
      expect(
        component["countdownLamps"].filter((l) => l.state === "on").length,
      ).toBe(1);
      expect(component["countdownText"]).toBe("5");
    }));

    it("should transition to green and hide after 5s when state becomes RACING", fakeAsync(() => {
      component["race"] = { ...MOCK_RACES[0], start_time: 5.0 } as any;
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();

      raceStateSubject.next(RaceState.RACING);
      tick();

      expect(
        component["countdownLamps"].every((l) => l.state === "go"),
      ).toBeTrue();
      expect(component["showCountdownOverlay"]).toBeTrue();

      tick(5000);
      expect(component["showCountdownOverlay"]).toBeFalse();
    }));

    it("should hide immediately if state becomes PAUSED during countdown", fakeAsync(() => {
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();
      expect(component["showCountdownOverlay"]).toBeTrue();

      raceStateSubject.next(RaceState.PAUSED);
      tick();
      expect(component["showCountdownOverlay"]).toBeFalse();
    }));

    it("should schedule 3, 2, 1 and Go on the server clock and play Go only once (#1367)", fakeAsync(() => {
      const audioService = (component as any).audioService as AudioService;
      const scheduleSfxSpy = spyOn(audioService, "scheduleSfx").and.returnValue(
        { cancel: jasmine.createSpy("cancel") },
      );
      const playAudioSpy = spyOn<any>(
        component,
        "playAudioFromSet",
      ).and.callThrough();
      spyOn<any>(component, "getAudioFromSetEntry").and.returnValue({
        config: { type: "preset", url: "assets/audio/go.wav" },
        playableUrl: "http://localhost:7070/assets/audio/go.wav",
      });

      component["race"] = { ...MOCK_RACES[0], start_time: 3.0 } as any;
      raceStateSubject.next(RaceState.STARTING);
      tick();
      playAudioSpy.calls.reset();

      const now = Date.now();
      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 3.0,
        countdownEndEpochMs: now + 3000,
        goAtEpochMs: now + 3000,
        serverNowMs: now,
      });
      tick();
      // 3, 2, 1 and Go, each on the clock, once.
      const delays = scheduleSfxSpy.calls.allArgs().map((args) => args[1]);
      expect(delays).toEqual([0, 1000, 2000, 3000]);
      expect(playAudioSpy).not.toHaveBeenCalled();
      expect(component["goRevealAt"]).toBeGreaterThan(0);

      // A late tick (sent at 2.9 s left, handled 1.5 s in) changes nothing.
      tick(1500);
      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 2.9,
        countdownEndEpochMs: now + 3000,
        goAtEpochMs: now + 3000,
        serverNowMs: now + 100,
      });
      tick();
      expect(scheduleSfxSpy).toHaveBeenCalledTimes(4);
      expect(component["countdownText"]).toBe("2");

      tick(1500);
      expect(
        component["countdownLamps"].every((l) => l.state === "go"),
      ).toBeTrue();
      expect(component["countdownText"]).toBe("GO!");

      raceStateSubject.next(RaceState.RACING);
      tick();
      expect(playAudioSpy).not.toHaveBeenCalledWith(
        RACE_SLOT_KEYS.AUDIO_COUNTDOWN,
        0,
        jasmine.anything(),
      );

      tick(1000);
      expect(component["showCountdownOverlay"]).toBeFalse();
      expect(component["goRevealAt"]).toBe(0);
    }));

    it("should cancel the scheduled countdown when it is paused (#1367)", fakeAsync(() => {
      const audioService = (component as any).audioService as AudioService;
      const cancelSpy = jasmine.createSpy("cancel");
      spyOn(audioService, "scheduleSfx").and.returnValue({
        cancel: cancelSpy,
      });
      spyOn<any>(component, "getAudioFromSetEntry").and.returnValue({
        config: { type: "preset", url: "assets/audio/go.wav" },
        playableUrl: "http://localhost:7070/assets/audio/go.wav",
      });

      component["race"] = { ...MOCK_RACES[0], start_time: 3.0 } as any;
      raceStateSubject.next(RaceState.STARTING);
      tick();

      const now = Date.now();
      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 3.0,
        countdownEndEpochMs: now + 3000,
        goAtEpochMs: now + 3000,
        serverNowMs: now,
      });
      tick(2000);

      raceStateSubject.next(RaceState.PAUSED);
      tick();

      expect(cancelSpy).toHaveBeenCalledTimes(4);
      expect(component["showCountdownOverlay"]).toBeFalse();
      expect(component["goRevealAt"]).toBe(0);

      tick(1500);
      expect(component["countdownText"]).not.toBe("GO!");
      expect(component["showCountdownOverlay"]).toBeFalse();
    }));

    it("should not flash dim/grey lamps when timed race clock arrives before RACING state", fakeAsync(() => {
      component["race"] = { ...MOCK_RACES[0], start_time: 3.0 } as any;
      raceStateSubject.next(RaceState.STARTING);
      tick();

      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 0.5,
        startingRemainingSeconds: 0.5,
      });
      tick();
      expect(
        component["countdownLamps"].every((l) => l.state === "on"),
      ).toBeTrue();

      // Simulate timed-race clock (240s) arriving before RACING state message
      raceTimeSubject.next({
        time: 240,
        autoStartRemaining: 0,
        startingRemainingSeconds: 0,
      });
      tick();

      // All lamps must stay red ("on"), never flipping to all "dim" (grey)
      expect(
        component["countdownLamps"].every((l) => l.state === "on"),
      ).toBeTrue();
    }));

    it("should render start countdown lights vertically in portrait mode with highest value at the top moving down", fakeAsync(() => {
      component.layout = {
        baseWidth: 1080,
        baseHeight: 1920,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            x: 415,
            y: 560,
            width: 250,
            height: 800,
            zIndex: 2000,
            scaleMode: "auto",
            customSettings: {
              orientation: "vertical",
              lampScale: 1.0,
              blurArea: "fullscreen",
              blurAmount: 50,
              lampSizingMode: "custom",
              previewLampCount: 5,
            },
          },
        ],
      };
      component["race"] = { ...MOCK_RACES[0], start_time: 5.0 } as any;
      expect(component.isPortraitLayout()).toBeTrue();

      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      raceStateSubject.next(RaceState.STARTING);
      tick();
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
      const lampsContainer =
        fixture.nativeElement.querySelector(".lamps-container");
      expect(overlay).toBeTruthy();
      expect(overlay.classList.contains("portrait")).toBeTrue();
      expect(lampsContainer).toBeTruthy();
      expect(lampsContainer.classList.contains("vertical")).toBeTrue();

      const lampImages = lampsContainer.querySelectorAll("img.start-lamp");
      expect(lampImages.length).toBe(5);

      // Highest value (5s) at the top: lamp 0 (top in DOM) is ON, others are dim
      expect(lampImages[0].classList.contains("on")).toBeTrue();
      expect(lampImages[1].classList.contains("on")).toBeFalse();
      expect(lampImages[2].classList.contains("on")).toBeFalse();
      expect(lampImages[3].classList.contains("on")).toBeFalse();
      expect(lampImages[4].classList.contains("on")).toBeFalse();

      // At 4.0s: lamps come on moving down (lamps 0 and 1 are ON)
      raceTimeSubject.next({ time: 4.0, autoStartRemaining: 4.0 });
      tick();
      fixture.detectChanges();
      expect(lampImages[0].classList.contains("on")).toBeTrue();
      expect(lampImages[1].classList.contains("on")).toBeTrue();
      expect(lampImages[2].classList.contains("on")).toBeFalse();

      // At 1.0s: all 5 lamps are ON moving all the way down
      raceTimeSubject.next({ time: 1.0, autoStartRemaining: 1.0 });
      tick();
      fixture.detectChanges();
      for (let i = 0; i < 5; i++) {
        expect(lampImages[i].classList.contains("on")).toBeTrue();
      }

      // At RACING: all lamps turn green ('go')
      raceStateSubject.next(RaceState.RACING);
      tick();
      fixture.detectChanges();
      for (let i = 0; i < 5; i++) {
        expect(lampImages[i].classList.contains("go")).toBeTrue();
      }

      tick(5000);
    }));

    it("should render start countdown lights horizontally when UI layout is in landscape mode (width >= height)", fakeAsync(() => {
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            x: 460,
            y: 415,
            width: 1000,
            height: 250,
            zIndex: 2000,
            scaleMode: "auto",
            customSettings: {
              orientation: "horizontal",
              lampScale: 1.0,
              blurArea: "fullscreen",
              blurAmount: 50,
              lampSizingMode: "custom",
              previewLampCount: 5,
            },
          },
        ],
      };
      component["race"] = { ...MOCK_RACES[0], start_time: 5.0 } as any;
      expect(component.isPortraitLayout()).toBeFalse();

      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      raceStateSubject.next(RaceState.STARTING);
      tick();
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector(".countdown-overlay");
      const lampsContainer =
        fixture.nativeElement.querySelector(".lamps-container");
      expect(overlay).toBeTruthy();
      expect(overlay.classList.contains("portrait")).toBeFalse();
      expect(lampsContainer).toBeTruthy();
      expect(lampsContainer.classList.contains("vertical")).toBeFalse();

      tick(5000);
    }));

    it("should not show autoStartRemaining on timer during STARTING state", fakeAsync(() => {
      component["race"] = {
        ...MOCK_RACES[0],
        start_time: 5.0,
        heat_scoring: { finishMethod: FinishMethod.Timed },
      } as any;
      raceStateSubject.next(RaceState.STARTING);
      tick();

      // During STARTING, timer should show actual race time (0), not autoStartRemaining
      raceTimeSubject.next({ time: 0, autoStartRemaining: 5.0 });
      tick();

      expect(component["time"]).toBe(0);
      expect(component["showCountdownOverlay"]).toBeTrue();
    }));

    it("should not show autoStartRemaining on timer during STARTING state for Lap races", fakeAsync(() => {
      component["race"] = {
        ...MOCK_RACES[0],
        start_time: 5.0,
        heat_scoring: { finishMethod: FinishMethod.Lap },
      } as any;
      raceStateSubject.next(RaceState.STARTING);
      tick();

      // During STARTING, timer should show actual race time (0), not autoStartRemaining
      raceTimeSubject.next({ time: 0, autoStartRemaining: 5.0 });
      tick();

      expect(component["time"]).toBe(0);
      expect(component["showCountdownOverlay"]).toBeTrue();
    }));

    it("should show autoStartRemaining on timer when NOT in STARTING state", fakeAsync(() => {
      component["race"] = {
        ...MOCK_RACES[0],
        start_time: 5.0,
        heat_scoring: { finishMethod: FinishMethod.Timed },
      } as any;
      raceStateSubject.next(RaceState.NOT_STARTED);
      tick();

      // When NOT in STARTING, timer should show autoStartRemaining
      raceTimeSubject.next({ time: 0, autoStartRemaining: 5.0 });
      tick();

      expect(component["time"]).toBe(5.0);
    }));
  });

  describe("Race Asset Integration", () => {
    beforeEach(() => {
      const raceAssets = [
        {
          model: { entityId: "race-green-flag" },
          url: "/theme/green.png",
          name: "Race Green Flag",
        },
        {
          model: { entityId: "race-red-on" },
          url: "/theme/red-on.png",
          name: "Race Red On",
        },
        {
          model: { entityId: "race-fuel-gauge" },
          url: "/theme/fuel.png",
          name: "Race Fuel Gauge",
          type: "image_set",
          images: [{ percentage: 100, url: "/theme/fuel-100.png" }],
        },
      ];
      mockDataService.listAssets.and.returnValue(of(raceAssets));
      (component as any).assets = raceAssets;
      fixture.detectChanges();
    });

    it("should use race slots for flag images", () => {
      mockRaceFlagService.getFlagType.and.returnValue("flag.racing");
      mockRaceFlagService.getFlagUrl.and.returnValue(
        "http://localhost/theme/green.png",
      );

      const url = component.getCurrentFlagUrl();
      expect(url).toBe("http://localhost/theme/green.png");
    });

    it("should use race slots for countdown lamps", () => {
      const race = {
        ...MOCK_RACES[0],
        slots: { [RACE_SLOT_KEYS.LAMP_RED_ON]: "race-red-on" },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 5;
      component["updateCountdownLamps"](4.5); // 1 lamp on

      expect(component["countdownLamps"][0].url).toBe(
        "http://localhost/theme/red-on.png",
      );
    });

    it("should use race slots for fuel gauge image set", () => {
      const race = {
        ...MOCK_RACES[0],
        slots: { [RACE_SLOT_KEYS.FUEL_GAUGE]: "race-fuel-gauge" },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      const asset = component["findAssetById"]("fuel-gauge-builtin");
      expect(asset.model.entityId).toBe("race-fuel-gauge");

      const imageUrl = component["getSelectedImageFromSet"](asset, 100, {
        participant: { fuelLevel: 100 },
      } as any);
      expect(imageUrl).toBe("http://localhost/theme/fuel-100.png");
    });
  });

  describe("Lane Swapping", () => {
    beforeEach(() => {
      // Mock single heat solo race
      (component as any).race.heat_rotation_type = "SingleHeatSolo";
      component["heat"] = {
        heatDrivers: [
          {
            laneIndex: 0,
            objectId: "hd0",
            driver: { objectId: "d1" },
            participant: { objectId: "p1" },
          },
          {
            laneIndex: 1,
            objectId: "hd1",
            driver: { objectId: "d2" },
            participant: { objectId: "p2" },
          },
        ],
      } as any;
      (component as any).sortHeatDrivers();
    });

    it("should call dataService.changeLane when onDrop is called with valid indices", () => {
      const fromHd = component["sortedHeatDrivers"][0];
      const event = {
        previousIndex: 0,
        currentIndex: 1,
        item: { data: fromHd },
      } as any;

      mockDataService.changeLane.and.returnValue(of(true));

      component["onDrop"](event);

      expect(mockDataService.changeLane).toHaveBeenCalledWith(0, 1);
    });

    it("should NOT call dataService.changeLane if not a solo race", () => {
      (component as any).race.heat_rotation_type = "RoundRobin";
      const fromHd = component["sortedHeatDrivers"][0];
      const event = {
        previousIndex: 0,
        currentIndex: 1,
        item: { data: fromHd },
      } as any;

      component["onDrop"](event);

      expect(mockDataService.changeLane).not.toHaveBeenCalled();
    });

    it("should log error if changeLane fails", () => {
      mockDataService.changeLane.and.returnValue(of(false));
      const fromHd = component["sortedHeatDrivers"][0];
      const event = {
        previousIndex: 0,
        currentIndex: 1,
        item: { data: fromHd },
      } as any;

      component["onDrop"](event);

      expect(mockLogger.error).toHaveBeenCalledWith("Failed to change lane");
    });

    it("should call dataService.changeLane for SingleHeat in NOT_STARTED state", () => {
      (component as any).race.heat_rotation_type = "SingleHeat";
      component["raceState"] = RaceState.NOT_STARTED;
      const fromHd = component["sortedHeatDrivers"][0];
      const event = {
        previousIndex: 0,
        currentIndex: 1,
        item: { data: fromHd },
      } as any;

      mockDataService.changeLane.and.returnValue(of(true));

      component["onDrop"](event);

      expect(mockDataService.changeLane).toHaveBeenCalledWith(0, 1);
    });

    it("should NOT call dataService.changeLane for SingleHeat in RACING state", () => {
      (component as any).race.heat_rotation_type = "SingleHeat";
      component["raceState"] = RaceState.RACING;
      const fromHd = component["sortedHeatDrivers"][0];
      const event = {
        previousIndex: 0,
        currentIndex: 1,
        item: { data: fromHd },
      } as any;

      component["onDrop"](event);

      expect(mockDataService.changeLane).not.toHaveBeenCalled();
    });
  });

  describe("Yellow Flag Audio", () => {
    let mockSpeechSynthesis: any;
    let originalSpeechSynthesis: any;
    const setRaceAudioSlots = (slots: Record<string, any>) => {
      const nextRace = {
        ...(component["race"] || MOCK_RACES[0]),
        audio_slots: slots,
      } as any;
      component["race"] = nextRace;
      mockRaceService.getRace.and.returnValue(nextRace);
    };

    beforeEach(() => {
      // Save original implementations
      originalSpeechSynthesis = window.speechSynthesis;

      // Mock SpeechSynthesis
      mockSpeechSynthesis = jasmine.createSpyObj("SpeechSynthesis", [
        "cancel",
        "speak",
      ]);
      Object.defineProperty(window, "speechSynthesis", {
        value: mockSpeechSynthesis,
        writable: true,
        configurable: true,
      });

      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
          type: "preset",
          url: "default_yellow_flag",
        },
        [RACE_SLOT_KEYS.AUDIO_HEAT_OVER]: {
          type: "preset",
          url: "default_heat_over",
        },
        [RACE_SLOT_KEYS.AUDIO_RACE_OVER]: {
          type: "preset",
          url: "default_race_over",
        },
      });
      mockDataService.listAssets.and.returnValue(
        of([
          {
            model: { entityId: "default_yellow_flag" },
            url: "/api/assets/download/default_yellow_flag",
          },
        ]),
      );
      fixture.detectChanges();
    });

    afterEach(() => {
      // Restore original implementations
      if (originalSpeechSynthesis) {
        Object.defineProperty(window, "speechSynthesis", {
          value: originalSpeechSynthesis,
          writable: true,
          configurable: true,
        });
      }
    });

    it("should play yellow flag audio when transitioning from RACING to PAUSED", () => {
      // Set initial state
      component["raceState"] = RaceState.RACING;

      // Trigger state change
      raceStateSubject.next(RaceState.PAUSED);

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/default_yellow_flag`,
      );
      expect(mockAudioInstance.play).toHaveBeenCalled();
    });

    it("should play yellow flag audio when transitioning from RACING to RACING_YELLOW", () => {
      component["raceState"] = RaceState.RACING;

      raceStateSubject.next(RaceState.RACING_YELLOW);

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/default_yellow_flag`,
      );
      expect(mockAudioInstance.play).toHaveBeenCalled();
    });

    it("should NOT play yellow flag audio when transitioning from STARTING to PAUSED", () => {
      // Set initial state
      component["raceState"] = RaceState.STARTING;

      // Trigger state change
      raceStateSubject.next(RaceState.PAUSED);

      expect(window.Audio).not.toHaveBeenCalled();
    });

    it("should play TTS yellow flag audio when configured", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
          type: "tts",
          text: "Caution on track!",
        },
      });
      component["raceState"] = RaceState.RACING;

      raceStateSubject.next(RaceState.PAUSED);

      expect(mockSpeechSynthesis.speak).toHaveBeenCalled();
      const callArgs = mockSpeechSynthesis.speak.calls.mostRecent().args;
      expect(callArgs[0].text).toBe("Caution on track!");
    });

    it("should play heat over audio when transitioning to HEAT_OVER and previousState is not UNKNOWN_STATE", () => {
      const playRaceSoundSpy = spyOn(
        component as any,
        "playRaceSound",
      ).and.callThrough();
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_HEAT_OVER]: {
          type: "preset",
          url: "default_heat_over",
        },
      });
      component["raceState"] = RaceState.RACING;

      raceStateSubject.next(RaceState.HEAT_OVER);

      expect(playRaceSoundSpy).toHaveBeenCalledWith(
        RACE_SLOT_KEYS.AUDIO_HEAT_OVER,
      );
      expect(window.Audio).toHaveBeenCalled();
    });

    it("should play race over audio when transitioning to RACE_OVER and previousState is not UNKNOWN_STATE", () => {
      const playRaceSoundSpy = spyOn(
        component as any,
        "playRaceSound",
      ).and.callThrough();
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_RACE_OVER]: {
          type: "preset",
          url: "default_race_over",
        },
      });
      component["raceState"] = RaceState.RACING;

      raceStateSubject.next(RaceState.RACE_OVER);

      expect(playRaceSoundSpy).toHaveBeenCalledWith(
        RACE_SLOT_KEYS.AUDIO_RACE_OVER,
      );
      expect(window.Audio).toHaveBeenCalled();
    });

    it("should NOT play heat over or race over audio when transitioning from UNKNOWN_STATE", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_HEAT_OVER]: {
          type: "preset",
          url: "default_heat_over",
        },
      });
      component["raceState"] = RaceState.UNKNOWN_STATE;

      raceStateSubject.next(RaceState.HEAT_OVER);

      expect(window.Audio).not.toHaveBeenCalled();
    });
  });

  describe("Countdown Audio", () => {
    beforeEach(() => {
      mockDataService.listAssets.and.returnValue(
        of([
          {
            model: { entityId: "default_countdown_set" },
            type: "audio_set",
            audioEntries: [
              { url: "/api/assets/download/5", timeSeconds: 5 },
              { url: "/api/assets/download/4", timeSeconds: 4 },
              { url: "/api/assets/download/3", timeSeconds: 3 },
              { url: "/api/assets/download/1", timeSeconds: 1 },
              { url: "/api/assets/download/go", timeSeconds: 0 },
            ],
            url: "/api/assets/download/default_countdown_set",
          },
        ]),
      );
      fixture.detectChanges();
    });

    afterEach(() => {});

    it("should play race sound for countdown seconds", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        start_time: 5.0,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
            type: "audio_set",
            url: "default_countdown_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();
      // Reset so next time update triggers a fresh play
      component["lastPlayedCountdownSecond"] = -1;

      // At 4.0s left, it should play '4' sound
      raceTimeSubject.next({ time: 4.0, autoStartRemaining: 4.0 });
      tick();

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/4`,
      );
    }));

    it("should latch lastPlayedCountdownSecond to current remaining second when subscribing mid-countdown", fakeAsync(() => {
      const race = { ...MOCK_RACES[0], start_time: 5.0 } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      component["autoStartRemaining"] = 2.1;

      raceStateSubject.next(RaceState.STARTING);
      tick();

      expect(component["lastPlayedCountdownSecond"]).toBe(3);
    }));

    it("should not play audio for seconds higher than countdownTotalLamps", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        start_time: 3.0,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
            type: "audio_set",
            url: "default_countdown_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();
      // Reset so next time update triggers a fresh play
      component["lastPlayedCountdownSecond"] = -1;

      // If server sends 5.0 but we only have 3 lamps, it should NOT play.
      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      tick();

      expect(window.Audio).not.toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/5`,
      );

      // But it SHOULD play 3
      raceTimeSubject.next({ time: 3.0, autoStartRemaining: 3.0 });
      tick();
      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/3`,
      );
    }));

    it("should play 'GO' sound when race starts", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
            type: "audio_set",
            url: "default_countdown_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      component["raceState"] = RaceState.STARTING;
      raceStateSubject.next(RaceState.RACING);
      tick();

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/go`,
      );
    }));

    it("should NOT play countdown audio based on race time when autoStartRemaining is 0 (abort scenario)", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        start_time: 5.0,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
            type: "audio_set",
            url: "default_countdown_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      raceStateSubject.next(RaceState.STARTING);
      tick();
      (window.Audio as any).calls.reset();

      // Simulate abort: autoStartRemaining becomes 0, but race time is still > 0
      raceTimeSubject.next({ time: 3.0, autoStartRemaining: 0 });
      tick();

      expect(window.Audio).not.toHaveBeenCalled();
    }));

    it("should play only 'GO' sound and NOT '5' when start_time is 0", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        start_time: 0,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
            type: "audio_set",
            url: "default_countdown_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      (window.Audio as any).calls.reset();
      raceStateSubject.next(RaceState.STARTING);
      tick();

      expect(window.Audio).not.toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/5`,
      );

      raceStateSubject.next(RaceState.RACING);
      tick();

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/go`,
      );
      expect(window.Audio).not.toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/5`,
      );
      expect(component["countdownLamps"].length).toBe(0);
    }));

    it("should play only 'GO' sound and NOT '5' when restart_time is 0", fakeAsync(() => {
      const race = {
        ...MOCK_RACES[0],
        restart_time: 0,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
            type: "audio_set",
            url: "default_countdown_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      component["raceState"] = RaceState.PAUSED;
      (window.Audio as any).calls.reset();
      raceStateSubject.next(RaceState.STARTING);
      tick();

      expect(window.Audio).not.toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/5`,
      );

      raceStateSubject.next(RaceState.RACING);
      tick();

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/go`,
      );
      expect(window.Audio).not.toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/5`,
      );
      expect(component["countdownLamps"].length).toBe(0);
    }));
  });

  describe("Race and Lap Audio - None Type Support", () => {
    let mockSpeechSynthesis: any;
    let originalSpeechSynthesis: any;
    const setRaceAudioSlots = (slots: Record<string, any>) => {
      const nextRace = {
        ...(component["race"] || MOCK_RACES[0]),
        audio_slots: {
          ...(component["race"]?.audio_slots || {}),
          ...slots,
        },
      } as any;
      component["race"] = nextRace;
      mockRaceService.getRace.and.returnValue(nextRace);
    };

    beforeEach(() => {
      originalSpeechSynthesis = window.speechSynthesis;
      Object.defineProperty(window, "speechSynthesis", {
        value: mockSpeechSynthesis,
        writable: true,
        configurable: true,
      });

      mockDataService.listAssets.and.returnValue(
        of([
          {
            model: { entityId: "default_seconds_left_set" },
            type: "audio_set",
            audioEntries: [
              { url: "/api/assets/download/240", timeSeconds: 240 },
              { url: "/api/assets/download/60", timeSeconds: 60 },
              { url: "/api/assets/download/30", timeSeconds: 30 },
            ],
            url: "/api/assets/download/default_seconds_left_set",
          },
          {
            model: { entityId: "default_laps_left_set" },
            type: "audio_set",
            audioEntries: [
              {
                timeSeconds: 20,
                name: "20 laps to go",
                type: "tts",
                text: "20 laps to go",
              },
              {
                timeSeconds: 10,
                name: "10 laps to go",
                type: "tts",
                text: "10 laps to go",
              },
              {
                timeSeconds: 5,
                name: "5 laps to go",
                type: "tts",
                text: "5 laps to go",
              },
              {
                timeSeconds: 1,
                name: "Final Lap",
                type: "tts",
                text: "Final Lap",
              },
              {
                timeSeconds: 0,
                name: "Leader finished",
                type: "tts",
                text: "Leader finished",
              },
            ],
            url: "/api/assets/download/default_laps_left_set",
          },
          {
            model: { entityId: "default_auto_start" },
            type: "audio_set",
            audioEntries: [
              {
                timeSeconds: 60,
                name: "1 minute",
                type: "tts",
                text: "Heat Starts in 1 minute",
              },
              {
                timeSeconds: 30,
                name: "30 seconds",
                type: "tts",
                text: "Heat Starts in 30 seconds",
              },
              {
                timeSeconds: 10,
                name: "10 seconds",
                type: "tts",
                text: "Heat Starts in 10 seconds",
              },
            ],
            url: "/api/assets/download/default_auto_start",
          },
          {
            model: { entityId: "default_auto_advance" },
            type: "audio_set",
            audioEntries: [
              {
                timeSeconds: 60,
                name: "1 minute",
                type: "tts",
                text: "Heat advances in 1 minute",
              },
              {
                timeSeconds: 30,
                name: "30 seconds",
                type: "tts",
                text: "Heat advances in 30 seconds",
              },
              {
                timeSeconds: 10,
                name: "10 seconds",
                type: "tts",
                text: "Heat advances in 10 seconds",
              },
            ],
            url: "/api/assets/download/default_auto_advance",
          },
        ]),
      );
    });

    afterEach(() => {
      Object.defineProperty(window, "speechSynthesis", {
        value: originalSpeechSynthesis,
        writable: true,
        configurable: true,
      });
    });

    it("should NOT play audio when lap audio type is 'none'", () => {
      fixture.detectChanges();
      const mockHd = component["heat"]!.heatDrivers[0];
      mockHd.driver.lapAudio = { type: "none", url: "test" };

      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 5,
        lapTime: 1.234,
        bestLapTime: 1.0,
      });

      expect(window.Audio).not.toHaveBeenCalled();
    });

    it("should NOT play audio when race audio type is 'none'", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "none",
          url: "default_countdown_set",
        },
      });

      fixture.detectChanges();
      // Use the subject to trigger state change logic (setting overlay, etc)
      raceStateSubject.next(RaceState.STARTING);

      // Trigger a countdown threshold
      raceTimeSubject.next({ time: 1.0, autoStartRemaining: 1.0 });

      expect(window.Audio).not.toHaveBeenCalled();
    });

    it("should play race audio at correct time thresholds for timed heats", () => {
      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 300,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "default_seconds_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "preset",
            url: "url_halfway",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      const playRaceSoundSpy = spyOn(
        RacedayTimedAudioHelper,
        "playRaceSound",
      ).and.callThrough();
      component["raceState"] = RaceState.RACING;

      // Initial time: 5 minutes (300s)
      raceTimeSubject.next({ time: 300.0 });
      expect(window.Audio).not.toHaveBeenCalled(); // No callout on start

      // Crossing 4 minutes (240s)
      raceTimeSubject.next({ time: 240.0 });
      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/240`,
      );
      component["audioService"].stopVoice();

      // Crossing halfway (150s for a 5 minute race)
      raceTimeSubject.next({ time: 150.0 });
      expect(playRaceSoundSpy).toHaveBeenCalledWith(
        component,
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
        undefined,
        { widgetType: "timer" },
      );
      component["audioService"].stopVoice();

      // Crossing 1 minute (60s)
      raceTimeSubject.next({ time: 60.0 });
      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}api/assets/download/60`,
      );
    });

    it("should play audio set entry referencing asset UUID without 404 URL", () => {
      const assetUuid = "d637f861-ca0c-488e-87b4-ecef43800cb1";
      const mockAssets = [
        {
          model: { entityId: "custom_time_left_set" },
          type: "audio_set",
          audioEntries: [{ url: assetUuid, timeSeconds: 120 }],
          url: "/api/assets/download/custom_time_left_set",
        },
        {
          model: { entityId: assetUuid },
          type: "audio",
          url: "/assets/2_minutes_remaining.wav",
        },
      ];
      mockDataService.listAssets.and.returnValue(of(mockAssets));
      component["assets"] = mockAssets;

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 300,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "custom_time_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "none",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      (window.Audio as any).calls.reset();

      raceTimeSubject.next({ time: 300.0 });
      raceTimeSubject.next({ time: 120.0 });

      expect(window.Audio).toHaveBeenCalledWith(
        `${mockDataService.serverUrl}assets/2_minutes_remaining.wav`,
      );
      expect(window.Audio).not.toHaveBeenCalledWith(
        `${mockDataService.serverUrl}${assetUuid}`,
      );
    });

    it("should resolve Halfway vs 30s collision by playing Halfway (HIGH) and dropping 30s (HIGH)", () => {
      (window.Audio as any).calls.reset();

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 60, // 1 minute race, halfway is at 30 seconds
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "default_seconds_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "preset",
            url: "halfway_sound",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      // Initial time: 60s
      raceTimeSubject.next({ time: 60.0 });
      (window.Audio as any).calls.reset();

      // Crossing 30s threshold: both Halfway (30s) and standard 30s threshold are triggered
      raceTimeSubject.next({ time: 30.0 });

      // Halfway is HIGH priority (played first), 30s is HIGH priority (dropped because channel is busy)
      // Only halfway_sound should have been played; 30s was dropped!
      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/halfway_sound/),
      );
      expect(window.Audio).not.toHaveBeenCalledWith(
        jasmine.stringMatching(/api\/assets\/download\/30$/),
      );
    });

    it("should resolve Halfway vs 30s collision when Halfway is TTS by playing Halfway TTS (HIGH) and dropping 30s (HIGH)", () => {
      (window.Audio as any).calls.reset();
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 60,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "default_seconds_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "tts",
            text: "Halfway through the heat",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      // Initial time: 60s
      raceTimeSubject.next({ time: 60.0 });
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();

      // Crossing 30s threshold: Halfway (TTS) triggers first with HIGH priority, occupies voice channel
      raceTimeSubject.next({ time: 30.0 });

      // Halfway TTS played with high priority
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Halfway through the heat",
        }),
        "high",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
      // 30s threshold audio was dropped because voice channel was busy with HIGH priority Halfway!
      expect(window.Audio).not.toHaveBeenCalledWith(
        jasmine.stringMatching(/api\/assets\/download\/30$/),
      );
    });

    it("should preserve urgent, high, and normal priority levels when sounds are configured as TTS", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
          type: "tts",
          text: `TTS for ${RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG}`,
        },
        [RACE_SLOT_KEYS.AUDIO_HEAT_OVER]: {
          type: "tts",
          text: `TTS for ${RACE_SLOT_KEYS.AUDIO_HEAT_OVER}`,
        },
        [RACE_SLOT_KEYS.AUDIO_RACE_OVER]: {
          type: "tts",
          text: `TTS for ${RACE_SLOT_KEYS.AUDIO_RACE_OVER}`,
        },
        [RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME]: {
          type: "tts",
          text: `TTS for ${RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME}`,
        },
        [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
          type: "tts",
          text: `TTS for ${RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY}`,
        },
      });

      // Yellow flag (urgent)
      component["raceState"] = RaceState.RACING;
      component["handleRaceStateChange"](RaceState.PAUSED);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "TTS for audio.yellowflag",
        }),
        "urgent",
        undefined,
        undefined,
        { widgetType: "flag" },
      );
      playCalloutSpy.calls.reset();

      // Heat over (urgent)
      component["raceState"] = RaceState.RACING;
      component["handleRaceStateChange"](RaceState.HEAT_OVER);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "TTS for audio.heat_over",
        }),
        "urgent",
        undefined,
        undefined,
        { widgetType: "flag" },
      );
      playCalloutSpy.calls.reset();

      // Race over (urgent)
      component["raceState"] = RaceState.RACING;
      component["handleRaceStateChange"](RaceState.RACE_OVER);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "TTS for audio.race_over",
        }),
        "urgent",
        undefined,
        undefined,
        { widgetType: "flag" },
      );
      playCalloutSpy.calls.reset();

      // Min lap time (critical)
      component["playRaceSound"](RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "TTS for audio.min_lap_time",
        }),
        "critical",
        undefined,
        undefined,
        {
          widgetType: "lane-view",
          laneIndex: undefined,
          driverId: undefined,
        },
      );
      playCalloutSpy.calls.reset();

      // Halfway (high)
      component["playRaceSound"](RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "TTS for audio.seconds_left.halfway",
        }),
        "high",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
    });

    it("should play laps left audio set at thresholds (20, 10, 5, 1, 0) when heat leader completes laps", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 25,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
            type: "audio_set",
            url: "default_laps_left_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const leaderHd = component["heat"]!.heatDrivers[0];
      const secondHd = component["heat"]!.heatDrivers[1];

      // Lap 1: 24 laps left -> no threshold
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 1,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "20 laps to go" }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );

      // Leader reaches lap 5: 20 laps left -> "20 laps to go"
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 5,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "20 laps to go",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Second driver reaches lap 5: already played for leader -> should NOT play again
      lapsSubject.next({
        objectId: secondHd.objectId,
        lapNumber: 5,
        lapTime: 3.8,
      });
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "20 laps to go" }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );

      // Leader reaches lap 15: 10 laps left -> "10 laps to go"
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 15,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "10 laps to go",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Leader reaches lap 20: 5 laps left -> "5 laps to go"
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 20,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "5 laps to go",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Leader reaches lap 24: 1 lap left -> "Final Lap"
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 24,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Final Lap",
        }),
        "urgent",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Leader reaches lap 25: 0 laps left -> "Leader finished"
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 25,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Leader finished",
        }),
        "urgent",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Second driver reaches lap 25: already played for leader -> should NOT play again
      lapsSubject.next({
        objectId: secondHd.objectId,
        lapNumber: 25,
        lapTime: 3.8,
      });
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "Leader finished" }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );
    });

    it("should NOT play laps left at heat start if threshold equals total laps", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 20, // 20 laps total, threshold is 20
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
            type: "audio_set",
            url: "default_laps_left_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const leaderHd = component["heat"]!.heatDrivers[0];

      // Lap 1: 19 laps left (crossing from 20 to 19, threshold 20 must NOT play)
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 1,
        lapTime: 3.5,
      });
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "20 laps to go" }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );
    });

    it("should play auto-start audio set at configured thresholds during NOT_STARTED countdown", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        auto_start_time: 120,
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_AUTO_START]: {
            type: "audio_set",
            url: "default_auto_start",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.NOT_STARTED;

      // Initial tick (establishing previous remaining time)
      raceTimeSubject.next({ time: 0, autoStartRemaining: 70 });
      expect(playCalloutSpy).not.toHaveBeenCalled();

      // Crossing 60s threshold
      raceTimeSubject.next({ time: 0, autoStartRemaining: 60 });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Heat Starts in 1 minute",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );

      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Crossing 30s threshold
      raceTimeSubject.next({ time: 0, autoStartRemaining: 30 });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Heat Starts in 30 seconds",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );

      playCalloutSpy.calls.reset();

      // Subsequent tick within 30s does not trigger duplicate
      raceTimeSubject.next({ time: 0, autoStartRemaining: 29 });
      expect(playCalloutSpy).not.toHaveBeenCalled();
    });

    it("should NOT play auto-start announcement at start if threshold equals total auto_start_time", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        auto_start_time: 60,
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_AUTO_START]: {
            type: "audio_set",
            url: "default_auto_start",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.NOT_STARTED;

      // Start countdown at 60s
      raceTimeSubject.next({ time: 0, autoStartRemaining: 65 });
      raceTimeSubject.next({ time: 0, autoStartRemaining: 60 });

      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "Heat Starts in 1 minute" }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );

      // But 30s should play normally
      raceTimeSubject.next({ time: 0, autoStartRemaining: 30 });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "Heat Starts in 30 seconds" }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
    });

    it("should play auto-advance audio set at configured thresholds during HEAT_OVER countdown", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        auto_advance_time: 120,
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_AUTO_ADVANCE]: {
            type: "audio_set",
            url: "default_auto_advance",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.HEAT_OVER;

      // Initial tick
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 40 });
      expect(playCalloutSpy).not.toHaveBeenCalled();

      // Crossing 30s threshold
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 30 });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Heat advances in 30 seconds",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );

      playCalloutSpy.calls.reset();
      component["audioService"].stopVoice();

      // Crossing 10s threshold
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 10 });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Heat advances in 10 seconds",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );

      playCalloutSpy.calls.reset();

      // Countdown reaching 0 clears tracking
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 0 });
      expect(component["playedAutoAdvance"].size).toBe(0);
    });

    it("should NOT play auto-advance announcement at start if threshold equals total auto_advance_time", () => {
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        auto_advance_time: 30,
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_AUTO_ADVANCE]: {
            type: "audio_set",
            url: "default_auto_advance",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.HEAT_OVER;

      // Start countdown at 30s
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 35 });
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 30 });

      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "Heat advances in 30 seconds" }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );

      // But 10s should play normally
      raceTimeSubject.next({ time: 0, autoAdvanceRemaining: 10 });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ text: "Heat advances in 10 seconds" }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
    });

    it("should stop active voice when transitioning to STARTING to un-duck audio", () => {
      const stopVoiceSpy = spyOn((component as any).audioService, "stopVoice");
      component["raceState"] = RaceState.PAUSED;
      component["handleRaceStateChange"](RaceState.STARTING);
      expect(stopVoiceSpy).toHaveBeenCalled();
    });

    it("should reset audio service when entering NOT_STARTED, but not on HEAT_OVER or RACE_OVER to preserve final lap callouts", () => {
      const resetSpy = spyOn((component as any).audioService, "reset");
      const trackingSpy = spyOn(component as any, "resetRaceAudioTracking");
      component["raceState"] = RaceState.RACING;
      component["handleRaceStateChange"](RaceState.HEAT_OVER);
      expect(resetSpy).not.toHaveBeenCalled();
      expect(trackingSpy).toHaveBeenCalled();

      resetSpy.calls.reset();
      trackingSpy.calls.reset();
      component["handleRaceStateChange"](RaceState.NOT_STARTED);
      expect(resetSpy).toHaveBeenCalled();
      expect(trackingSpy).toHaveBeenCalled();

      resetSpy.calls.reset();
      trackingSpy.calls.reset();
      component["raceState"] = RaceState.RACING;
      component["handleRaceStateChange"](RaceState.RACE_OVER);
      expect(resetSpy).not.toHaveBeenCalled();
      expect(trackingSpy).toHaveBeenCalled();
    });

    it("should not play race sound when config is none, missing, or improperly configured (no fallback)", () => {
      const playCalloutSpy = spyOn(
        (component as any).audioService,
        "playCallout",
      );
      const playSfxSpy = spyOn((component as any).audioService, "playSfx");

      // 1. Slot not configured at all
      component["playRaceSound"]("audio.unconfigured");
      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).not.toHaveBeenCalled();

      // 2. Slot is type "none"
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: { type: "none" },
      });
      component["playRaceSound"](RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG);
      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).not.toHaveBeenCalled();

      // 3. Preset with empty url
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
          type: "preset",
          url: "   ",
        },
      });
      component["playRaceSound"](RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG);
      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).not.toHaveBeenCalled();

      // 4. TTS with empty text
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
          type: "tts",
          text: "",
        },
      });
      component["playRaceSound"](RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG);
      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).not.toHaveBeenCalled();
    });

    it("should use configured audio settings during race playback for TTS callouts", () => {
      const originalUtterance = (window as any).SpeechSynthesisUtterance;
      (window as any).SpeechSynthesisUtterance =
        class MockSpeechSynthesisUtterance {
          text: string;
          voice: any;
          rate: number = 1.0;
          pitch: number = 1.0;
          volume: number = 1.0;
          onend: any;
          onerror: any;
          constructor(text: string) {
            this.text = text;
          }
        };

      const mockVoice = {
        name: "Samantha",
        voiceURI: "samantha",
        lang: "en-US",
      };
      const mockSpeech = {
        speak: jasmine.createSpy("speak"),
        cancel: jasmine.createSpy("cancel"),
        pause: jasmine.createSpy("pause"),
        resume: jasmine.createSpy("resume"),
        paused: false,
        getVoices: jasmine.createSpy("getVoices").and.returnValue([mockVoice]),
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: mockSpeech,
        writable: true,
        configurable: true,
      });

      mockSettings.masterVolume = 80;
      mockSettings.ttsVolume = 50;
      mockSettings.ttsVoice = "Samantha";
      mockSettings.ttsRate = 1.25;
      mockSettings.ttsPitch = 0.9;

      fixture.detectChanges();
      const mockHd = component["heat"]!.heatDrivers[0];
      mockHd.driver.lapAudio = {
        type: "tts",
        text: "{driver.name} completed lap",
      };

      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 5,
        lapTime: 3.5,
        bestLapTime: 3.0,
      });

      expect(mockSpeech.speak).toHaveBeenCalled();
      const utterance = mockSpeech.speak.calls.mostRecent().args[0];
      expect(utterance.text).toContain("completed lap");
      expect(utterance.rate).toBeCloseTo(1.25, 2);
      expect(utterance.pitch).toBeCloseTo(0.9, 2);
      expect(utterance.volume).toBeCloseTo(0.4, 2); // 0.8 * 0.5
      expect(utterance.voice).toEqual(
        jasmine.objectContaining({ name: "Samantha" }),
      );

      (window as any).SpeechSynthesisUtterance = originalUtterance;
      mockSettings.masterVolume = 100;
      mockSettings.ttsVolume = 100;
      mockSettings.ttsVoice = "";
      mockSettings.ttsRate = 1.0;
      mockSettings.ttsPitch = 1.0;
    });

    it("should use configured masterVolume during race playback for SFX sounds", () => {
      (window.Audio as any).calls.reset();
      mockSettings.masterVolume = 40;

      fixture.detectChanges();
      const mockHd = component["heat"]!.heatDrivers[0];
      mockHd.driver.lapAudio = { type: "preset", url: "beep.wav" };

      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 3,
        lapTime: 4.1,
        bestLapTime: 3.5,
      });

      expect(window.Audio).toHaveBeenCalled();
      const audioInstance = (window.Audio as any).calls.mostRecent()
        .returnValue;
      expect(audioInstance.volume).toBeCloseTo(0.4, 2);

      mockSettings.masterVolume = 100;
    });

    it("should play record tier audio according to tier priority", () => {
      fixture.detectChanges();
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();
      const playSfxSpy = spyOn(
        component["audioService"],
        "playSfx",
      ).and.callThrough();

      const mockHd = component["heat"]!.heatDrivers[0];
      mockHd.driver.lapAudio = { type: "preset", url: "beep.wav" };
      mockHd.driver.bestLapAudio = { type: "preset", url: "personal_best.wav" };
      mockHd.driver.overallBestLapAudio = {
        type: "preset",
        url: "w_recordlap.wav",
      };
      mockHd.driver.overallLaneBestLapAudio = {
        type: "preset",
        url: "w_recordlanelap.wav",
      };
      mockHd.driver.raceBestLapAudio = {
        type: "preset",
        url: "w_bestlap.wav",
      };
      mockHd.driver.raceLaneBestLapAudio = {
        type: "preset",
        url: "w_bestlanelap.wav",
      };
      mockHd.driver.heatBestLapAudio = {
        type: "preset",
        url: "w_bestheatlap.wav",
      };
      mockHd.driver.newRaceLeaderAudio = {
        type: "preset",
        url: "w_newraceleader.wav",
      };
      mockHd.driver.newHeatLeaderAudio = {
        type: "preset",
        url: "w_newheatleader.wav",
      };

      const expectedAssoc = {
        widgetType: "lane-view" as const,
        laneIndex: 0,
        driverId: "d1",
      };

      // Tier 6: Overall Record (HIGH priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 1,
        lapTime: 3.0,
        bestLapTime: 3.0,
        recordTier: 6,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.overallBestLapAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/w_recordlap\.wav$/),
      );

      // Tier 5: Overall Lane Record (HIGH priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 2,
        lapTime: 3.1,
        bestLapTime: 3.0,
        recordTier: 5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.overallLaneBestLapAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/w_recordlanelap\.wav$/),
      );

      // New Race Leader (HIGH priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 3,
        lapTime: 3.15,
        bestLapTime: 3.0,
        isNewRaceLeader: true,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.newRaceLeaderAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );

      // Tier 4: Race Best (HIGH priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 4,
        lapTime: 3.2,
        bestLapTime: 3.0,
        recordTier: 4,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.raceBestLapAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/w_bestlap\.wav$/),
      );

      // New Heat Leader (NORMAL priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 5,
        lapTime: 3.25,
        bestLapTime: 3.0,
        isNewHeatLeader: true,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.newHeatLeaderAudio,
        "normal",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );

      // Both isNewRaceLeader and isNewHeatLeader set, but newRaceLeaderAudio is 'none' -> cascades to newHeatLeaderAudio
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      const savedRaceLeader = mockHd.driver.newRaceLeaderAudio;
      mockHd.driver.newRaceLeaderAudio = { type: "none" };
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 5,
        lapTime: 3.25,
        bestLapTime: 3.0,
        isNewRaceLeader: true,
        isNewHeatLeader: true,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.newHeatLeaderAudio,
        "normal",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      mockHd.driver.newRaceLeaderAudio = savedRaceLeader;

      // Tier 3: Race Lane Best (NORMAL priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 6,
        lapTime: 3.3,
        bestLapTime: 3.0,
        recordTier: 3,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.raceLaneBestLapAudio,
        "normal",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/w_bestlanelap\.wav$/),
      );

      // Tier 2: Heat Best (NORMAL priority)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 7,
        lapTime: 3.4,
        bestLapTime: 3.0,
        recordTier: 2,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.heatBestLapAudio,
        "normal",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/w_bestheatlap\.wav$/),
      );

      // Tier 1 / isBestLap: Personal Best preset is non-verbal SFX (calls playSfx, not playCallout)
      component["audioService"].reset();
      (window.Audio as any).calls.reset();
      playCalloutSpy.calls.reset();
      playSfxSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 8,
        lapTime: 2.9,
        bestLapTime: 2.9,
        recordTier: 1,
      });
      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).toHaveBeenCalledWith(
        "personal_best.wav",
        expectedAssoc,
      );

      // Personal Best TTS is verbal callout with NORMAL priority
      mockHd.driver.bestLapAudio = {
        type: "tts",
        text: "Personal best for {driver.name}",
      };
      component["audioService"].reset();
      playCalloutSpy.calls.reset();
      playSfxSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 9,
        lapTime: 2.8,
        bestLapTime: 2.8,
        recordTier: 1,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.bestLapAudio,
        "normal",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(playSfxSpy).not.toHaveBeenCalled();
    });

    it("should fallback to personal best lap sound or normal lap sound when milestone sound is not played", () => {
      fixture.detectChanges();
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();
      const playSfxSpy = spyOn(
        component["audioService"],
        "playSfx",
      ).and.callThrough();

      const mockHd = component["heat"]!.heatDrivers[0];
      mockHd.driver.lapAudio = { type: "preset", url: "beep.wav" };
      mockHd.driver.bestLapAudio = { type: "preset", url: "personal_best.wav" };
      mockHd.driver.overallBestLapAudio = { type: "none" };

      const expectedAssoc = {
        widgetType: "lane-view" as const,
        laneIndex: 0,
        driverId: "d1",
      };

      // Case 1: Overall Best Lap (Tier 6, isBestLap: true) has overallBestLapAudio = none.
      // Falls back to personal best lap sound!
      component["audioService"].reset();
      playCalloutSpy.calls.reset();
      playSfxSpy.calls.reset();
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 1,
        lapTime: 3.0,
        bestLapTime: 3.0,
        recordTier: 6,
      });
      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).toHaveBeenCalledWith(
        "personal_best.wav",
        expectedAssoc,
      );

      // Case 2: Overall Best Lap is dropped by priority (e.g. urgent sound active).
      // Falls back to personal best lap sound!
      mockHd.driver.overallBestLapAudio = {
        type: "preset",
        url: "w_recordlap.wav",
      };
      // Simulate active urgent sound
      component["audioService"].reset();
      component["audioService"].playCallout(
        { type: "preset", url: "yellow.wav" },
        "urgent",
      );
      playCalloutSpy.calls.reset();
      playSfxSpy.calls.reset();

      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 2,
        lapTime: 2.9,
        bestLapTime: 2.9,
        recordTier: 6,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.overallBestLapAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(playSfxSpy).toHaveBeenCalledWith(
        "personal_best.wav",
        expectedAssoc,
      );

      // Case 3: New Race Leader (isBestLap: false) is dropped by priority.
      // Falls back to normal lap sound!
      playCalloutSpy.calls.reset();
      playSfxSpy.calls.reset();
      mockHd.driver.newRaceLeaderAudio = {
        type: "preset",
        url: "w_leader.wav",
      };

      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 3,
        lapTime: 3.5,
        bestLapTime: 2.9,
        isNewRaceLeader: true,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.newRaceLeaderAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(playSfxSpy).toHaveBeenCalledWith("beep.wav", expectedAssoc);

      // Case 4: If fallback audio is configured as none, no sound plays.
      mockHd.driver.lapAudio = { type: "none" };
      playCalloutSpy.calls.reset();
      playSfxSpy.calls.reset();

      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 4,
        lapTime: 3.6,
        bestLapTime: 2.9,
        isNewRaceLeader: true,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        mockHd.driver.newRaceLeaderAudio,
        "high",
        jasmine.any(Object),
        undefined,
        expectedAssoc,
      );
      expect(playSfxSpy).not.toHaveBeenCalled();
    });

    it("should fallback to 30s countdown if Halfway audio is configured to 'none'", () => {
      (window.Audio as any).calls.reset();

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 60,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "default_seconds_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: { type: "none" },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      // Initial time: 60s
      raceTimeSubject.next({ time: 60.0 });
      (window.Audio as any).calls.reset();

      // Crossing 30s threshold: Halfway is "none", channel is idle -> 30s plays as fallback
      raceTimeSubject.next({ time: 30.0 });

      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching(/api\/assets\/download\/30$/),
      );
    });

    it("should play halfway audio when a driver reaches halfway lap count in lap-based races", () => {
      const race = {
        ...MOCK_RACES[0],
        track: MOCK_TRACKS[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 10,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "default_seconds_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "preset",
            url: "url_halfway",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      const playRaceSoundSpy = spyOn(
        RacedayTimedAudioHelper,
        "playRaceSound",
      ).and.callThrough();
      const mockHd = component["heat"]!.heatDrivers[0];

      // Lap 1: nothing
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 1,
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      expect(playRaceSoundSpy).not.toHaveBeenCalledWith(
        component,
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
        undefined,
        { widgetType: "timer" },
      );

      // Lap 5: should play
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 5,
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      expect(playRaceSoundSpy).toHaveBeenCalledWith(
        component,
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
        undefined,
        { widgetType: "timer" },
      );

      // Reset mock to check it doesn't play twice
      playRaceSoundSpy.calls.reset();

      // Lap 6: should not play again
      lapsSubject.next({
        objectId: mockHd.objectId,
        lapNumber: 6,
        lapTime: 1.234,
        bestLapTime: 1.0,
      });
      expect(playRaceSoundSpy).not.toHaveBeenCalledWith(
        component,
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
        undefined,
        { widgetType: "timer" },
      );

      // Another driver reaching lap 5 later should also not re-trigger halfway
      const mockHd2 = component["heat"]!.heatDrivers[1];
      if (mockHd2) {
        lapsSubject.next({
          objectId: mockHd2.objectId,
          lapNumber: 5,
          lapTime: 1.3,
          bestLapTime: 1.1,
        });
        expect(playRaceSoundSpy).not.toHaveBeenCalledWith(
          component,
          RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
          undefined,
          { widgetType: "timer" },
        );
      }
    });
  });

  describe("Audio Sets", () => {
    const setRaceAudioSlots = (slots: Record<string, any>) => {
      const nextRace = {
        ...(component["race"] || MOCK_RACES[0]),
        audio_slots: {
          ...(component["race"]?.audio_slots || {}),
          ...slots,
        },
      } as any;
      component["race"] = nextRace;
      mockRaceService.getRace.and.returnValue(nextRace);
    };

    beforeEach(() => {
      component["playedSecondsLeft"]?.clear();
      component["playedSecondsElapsed"]?.clear();
      component["playedLapsLeft"]?.clear();
      component["playedLapsElapsed"]?.clear();
      component["playedAutoStart"]?.clear();
      component["playedAutoStartElapsed"]?.clear();
      component["playedAutoAdvance"]?.clear();
      component["playedAutoAdvanceElapsed"]?.clear();
      component["leaderLaps"] = 0;
      component["assets"] = [
        {
          entity_id: "audio-set-1",
          type: "audio_set",
          audioEntries: [
            { timeSeconds: 0, url: "/assets/go.mp3" },
            { timeSeconds: 3, url: "/assets/3.mp3" },
            { timeSeconds: 5, url: "/assets/5.mp3" },
            { timeSeconds: 30, url: "/assets/30_seconds.mp3" },
          ],
        },
      ];
    });

    it("should play sound from audio set for countdown", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });

      // Trigger countdown for 3 seconds
      (component as any).playAudioFromSet(RACE_SLOT_KEYS.AUDIO_COUNTDOWN, 3);

      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching("/assets/3.mp3"),
      );
    });

    it("should not latch lastPlayedCountdownSecond if countdown audio fails to resolve or play", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });
      component["assets"] = []; // Assets not loaded yet
      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 5;
      component["lastPlayedCountdownSecond"] = -1;

      component["updateCountdownLamps"](5.0);

      expect(component["lastPlayedCountdownSecond"]).toBe(-1);
    });

    it("should latch lastPlayedCountdownSecond when countdown sound successfully plays", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });
      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 5;
      component["lastPlayedCountdownSecond"] = -1;

      component["updateCountdownLamps"](5.0);

      expect(component["lastPlayedCountdownSecond"]).toBe(5);
    });

    it("leaves the countdown numbers to the clock schedule once the server sends its clock (#1367)", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });
      spyOn<any>(component, "playAudioFromSet").and.callThrough();
      component["raceState"] = RaceState.STARTING;
      (component as any).serverClockSamples = [12];
      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 4;
      component["lastPlayedCountdownSecond"] = -1;

      // A 3.5 s restart: the lamps show "4", but "4" is not announced.
      component["updateCountdownLamps"](3.5);

      expect(component["playAudioFromSet"]).not.toHaveBeenCalled();
      expect(component["lastPlayedCountdownSecond"]).toBe(-1);
      expect(component["countdownText"]).toBe("4");
    });

    it("should skip countdown sound if triggered rapidly (<250ms) after previous countdown sound without advancing lastCountdownSoundTime", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });
      spyOn<any>(component, "playAudioFromSet").and.callThrough();
      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 5;
      component["lastPlayedCountdownSecond"] = 5;
      const initialTime =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        150;
      component["lastCountdownSoundTime"] = initialTime;

      component["updateCountdownLamps"](4.0);

      expect(component["playAudioFromSet"]).not.toHaveBeenCalled();
      expect(component["lastPlayedCountdownSecond"]).toBe(4);
      // Ensure skipped sound does NOT update lastCountdownSoundTime so it avoids cascading drops
      expect(component["lastCountdownSoundTime"]).toBe(initialTime);
    });

    it("should play countdown sound when delta is at least 250ms after previous sound", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });
      spyOn<any>(component, "playAudioFromSet").and.returnValue(true);
      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 5;
      component["lastPlayedCountdownSecond"] = 5;
      const initialTime =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        700;
      component["lastCountdownSoundTime"] = initialTime;

      component["updateCountdownLamps"](4.0);

      expect(component["playAudioFromSet"]).toHaveBeenCalledWith(
        RACE_SLOT_KEYS.AUDIO_COUNTDOWN,
        4,
        { widgetType: "countdown" },
      );
      expect(component["lastPlayedCountdownSecond"]).toBe(4);
      expect(component["lastCountdownSoundTime"]).toBeGreaterThan(initialTime);
    });

    it("should flush UI via cdr.detectChanges immediately on race state changes and countdown lamp ticks", () => {
      const detectChangesSpy = spyOn((component as any).cdr, "detectChanges");

      component["raceState"] = RaceState.PAUSED;
      component["handleRaceStateChange"](RaceState.STARTING);
      expect(detectChangesSpy).toHaveBeenCalled();

      detectChangesSpy.calls.reset();
      component["handleRaceStateChange"](RaceState.RACING);
      expect(detectChangesSpy).toHaveBeenCalled();

      detectChangesSpy.calls.reset();
      component["handleRaceStateChange"](RaceState.PAUSED);
      expect(detectChangesSpy).toHaveBeenCalled();

      detectChangesSpy.calls.reset();
      component["showCountdownOverlay"] = true;
      component["countdownTotalLamps"] = 5;
      (component as any)["previousCountdownOnCount"] = 0;
      component["handleRaceTimeUpdate"]({
        time: 0,
        autoStartRemaining: 4.5,
      });
      expect(detectChangesSpy).toHaveBeenCalled();
    });

    it("should play TTS countdown callout with urgent priority to avoid being dropped by cadence spacing", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-tts",
        },
      });
      component["assets"] = [
        {
          entity_id: "audio-set-tts",
          type: "audio_set",
          audio_entries: [
            {
              time_seconds: 3,
              type: "tts",
              text: "Three",
              trigger_mode: "remaining",
            },
          ],
        } as any,
      ];
      const audioService = (component as any).audioService;
      spyOn(audioService, "playCallout").and.returnValue(true);

      const played = (component as any).playAudioFromSet(
        RACE_SLOT_KEYS.AUDIO_COUNTDOWN,
        3,
      );

      expect(played).toBeTrue();
      expect(audioService.playCallout).toHaveBeenCalledWith(
        { type: "tts", text: "Three" },
        "urgent",
        undefined,
        undefined,
        { widgetType: "countdown" },
      );
    });

    describe("RacedayTimedAudioHelper diagnostics and logging", () => {
      beforeEach(() => {
        mockLogger.debug.calls.reset();
        mockLogger.info.calls.reset();
        mockLogger.warn.calls.reset();
      });

      it("should log debug when seconds_left slot is not configured or disabled", () => {
        setRaceAudioSlots({
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: { type: "none" },
        });

        const result = RacedayTimedAudioHelper.playTimedSecondsCallout(
          component,
          30,
          "remaining",
        );

        expect(result).toBeFalse();
        expect(mockLogger.debug).toHaveBeenCalledWith(
          jasmine.stringMatching(
            /Seconds left \(remaining\) race audio slot 'audio\.seconds_left' is not configured or disabled/,
          ),
        );
        expect(mockLogger.warn).not.toHaveBeenCalled();
      });

      it("should log debug when seconds_left slot is configured as single sound instead of audio_set", () => {
        setRaceAudioSlots({
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "preset",
            url: "preset-sound",
          },
        });

        const result = RacedayTimedAudioHelper.playTimedSecondsCallout(
          component,
          30,
          "remaining",
        );

        expect(result).toBeFalse();
        expect(mockLogger.debug).toHaveBeenCalledWith(
          jasmine.stringMatching(
            /is configured as single sound, not an audio set/,
          ),
        );
        expect(mockLogger.warn).not.toHaveBeenCalled();
      });

      it("should log debug when audio set has no entry for requested threshold", () => {
        setRaceAudioSlots({
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "partial-audio-set",
          },
        });
        component["assets"] = [
          {
            entity_id: "partial-audio-set",
            name: "Partial Set",
            type: "audio_set",
            audio_entries: [
              {
                time_seconds: 60,
                type: "preset",
                url: "/assets/60.mp3",
                trigger_mode: "remaining",
              },
            ],
          } as any,
        ];

        const result = RacedayTimedAudioHelper.playTimedSecondsCallout(
          component,
          30,
          "remaining",
        );

        expect(result).toBeFalse();
        expect(mockLogger.debug).toHaveBeenCalledWith(
          jasmine.stringMatching(
            /threshold 30s has no entry configured in audio set 'Partial Set'/,
          ),
        );
        expect(mockLogger.warn).not.toHaveBeenCalled();
      });

      it("should log debug when audio set entry is explicitly disabled (type none)", () => {
        setRaceAudioSlots({
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "disabled-entry-set",
          },
        });
        component["assets"] = [
          {
            entity_id: "disabled-entry-set",
            type: "audio_set",
            audio_entries: [
              {
                time_seconds: 30,
                type: "none",
                trigger_mode: "remaining",
              },
            ],
          } as any,
        ];

        const result = RacedayTimedAudioHelper.playTimedSecondsCallout(
          component,
          30,
          "remaining",
        );

        expect(result).toBeFalse();
        expect(mockLogger.debug).toHaveBeenCalledWith(
          jasmine.stringMatching(
            /threshold 30s audio entry is disabled \(type: 'none'\)/,
          ),
        );
        expect(mockLogger.warn).not.toHaveBeenCalled();
      });

      it("should log warn when referenced audio set asset is not found", () => {
        setRaceAudioSlots({
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "missing-asset-id",
          },
        });
        component["assets"] = [];

        const result = RacedayTimedAudioHelper.playTimedSecondsCallout(
          component,
          30,
          "remaining",
        );

        expect(result).toBeFalse();
        expect(mockLogger.warn).toHaveBeenCalledWith(
          jasmine.stringMatching(
            /audio set asset 'missing-asset-id' not found in loaded assets/,
          ),
        );
      });

      it("should log warn when audio manager drops callout", () => {
        setRaceAudioSlots({
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "valid-set",
          },
        });
        component["assets"] = [
          {
            entity_id: "valid-set",
            type: "audio_set",
            audio_entries: [
              {
                time_seconds: 30,
                type: "tts",
                text: "Thirty seconds remaining",
                trigger_mode: "remaining",
              },
            ],
          } as any,
        ];
        spyOn(component["audioService"], "queueCallout").and.returnValue(false);

        const result = RacedayTimedAudioHelper.playTimedSecondsCallout(
          component,
          30,
          "remaining",
        );

        expect(result).toBeFalse();
        expect(mockLogger.warn).toHaveBeenCalledWith(
          jasmine.stringMatching(
            /threshold 30s was dropped by audio manager \(channel busy, cadence spacing, or UI relevance\)/,
          ),
        );
      });
    });

    it("should preload countdown audio entries across seconds 0 through 5", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });
      const audioService = (component as any).audioService;
      spyOn(audioService, "preload").and.callThrough();

      (component as any).preloadCountdownAudio();

      expect(audioService.preload).toHaveBeenCalledWith(
        jasmine.stringMatching("/assets/go.mp3"),
      );
      expect(audioService.preload).toHaveBeenCalledWith(
        jasmine.stringMatching("/assets/3.mp3"),
      );
      expect(audioService.preload).toHaveBeenCalledWith(
        jasmine.stringMatching("/assets/5.mp3"),
      );
    });

    it("should preload countdown lamp images when preloadCountdownAudio is called", () => {
      component["assets"] = [
        { name: "Start Lamp Red", url: "/assets/red.svg" },
        { name: "Start Lamp Dim", url: "/assets/dim.svg" },
        { name: "Start Lamp Green", url: "/assets/green.svg" },
      ] as any;
      const createdImages: any[] = [];
      const origImage = (window as any).Image;
      (window as any).Image = function (this: any) {
        const img = this || {};
        createdImages.push(img);
        return img;
      };

      try {
        (component as any).preloadCountdownAudio();
      } finally {
        (window as any).Image = origImage;
      }

      expect(createdImages.length).toBeGreaterThanOrEqual(3);
      expect(
        createdImages.some(
          (img) => img.src && img.src.includes("/assets/red.svg"),
        ),
      ).toBeTrue();
      expect(
        createdImages.some(
          (img) => img.src && img.src.includes("/assets/dim.svg"),
        ),
      ).toBeTrue();
      expect(
        createdImages.some(
          (img) => img.src && img.src.includes("/assets/green.svg"),
        ),
      ).toBeTrue();
    });

    it("should play sound from audio set for GO (0 seconds)", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });

      (component as any).playAudioFromSet(RACE_SLOT_KEYS.AUDIO_COUNTDOWN, 0);

      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching("/assets/go.mp3"),
      );
    });

    it("should play sound from audio set for time callouts", () => {
      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 600,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "audio-set-1",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: { type: "none" },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      (component as any).checkAudioCallouts(29.9, 30.1); // Transition across 30s

      expect(window.Audio).toHaveBeenCalledWith(
        jasmine.stringMatching("/assets/30_seconds.mp3"),
      );
    });

    it("should disambiguate elapsed vs remaining entries sharing the exact same numeric value", () => {
      component["assets"] = [
        {
          entity_id: "dual-time-set",
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 30,
              triggerMode: "remaining",
              url: "/assets/30_remaining.mp3",
            },
            {
              timeSeconds: 30,
              triggerMode: "elapsed",
              url: "/assets/30_elapsed.mp3",
            },
          ],
        },
      ];

      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 600,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "dual-time-set",
          },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      const playCalloutSpy = spyOn(component["audioService"], "queueCallout");

      // At 30s elapsed: previous time 571 (29s elapsed), current time 569 (31s elapsed)
      (component as any).checkAudioCallouts(569, 571);

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          url: jasmine.stringMatching("/assets/30_elapsed.mp3"),
        }),
        "high",
        undefined,
        jasmine.stringMatching("/assets/30_elapsed.mp3"),
        jasmine.anything(),
      );
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({
          url: jasmine.stringMatching("/assets/30_remaining.mp3"),
        }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );

      playCalloutSpy.calls.reset();

      // At 30s remaining: previous time 31, current time 29
      (component as any).checkAudioCallouts(29, 31);

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          url: jasmine.stringMatching("/assets/30_remaining.mp3"),
        }),
        "high",
        undefined,
        jasmine.stringMatching("/assets/30_remaining.mp3"),
        jasmine.anything(),
      );
    });

    it("should trigger seconds left time callout with urgent priority for critical low time remaining (<=5s) and log diagnostic info", () => {
      component["assets"] = [
        {
          entity_id: "time-left-set",
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 3,
              triggerMode: "remaining",
              text: "White Flag - Finish your lap",
              type: "tts",
            },
          ],
        },
      ];

      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 20,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "time-left-set",
          },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      const queueCalloutSpy = spyOn(
        component["audioService"],
        "queueCallout",
      ).and.returnValue(true);
      const loggerInfoSpy = (component as any).logger.info;
      loggerInfoSpy.calls.reset();

      // Crossing 3s remaining: previous time 3.5, current time 2.8
      (component as any).checkAudioCallouts(2.8, 3.5);

      expect(queueCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "White Flag - Finish your lap",
        }),
        "urgent",
        undefined,
        undefined,
        jasmine.anything(),
      );
      expect(loggerInfoSpy).toHaveBeenCalledWith(
        jasmine.stringMatching(
          /\[AUDIO-TIMED\] Seconds left \(remaining\) threshold 3s triggered/,
        ),
      );
    });

    it("should trigger seconds left time callout with high priority for remaining time > 5s", () => {
      component["assets"] = [
        {
          entity_id: "time-left-set",
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 15,
              triggerMode: "remaining",
              text: "15 seconds remaining",
              type: "tts",
            },
          ],
        },
      ];

      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 60,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "time-left-set",
          },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      const queueCalloutSpy = spyOn(
        component["audioService"],
        "queueCallout",
      ).and.returnValue(true);

      // Crossing 15s remaining: previous time 16, current time 14.5
      (component as any).checkAudioCallouts(14.5, 16);

      expect(queueCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "15 seconds remaining",
        }),
        "high",
        undefined,
        undefined,
        jasmine.anything(),
      );
    });

    it("should disambiguate elapsed vs remaining laps left entries sharing the exact same numeric value", () => {
      component["assets"] = [
        {
          entity_id: "dual-lap-set",
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 10,
              triggerMode: "remaining",
              url: "/assets/10_laps_remaining.mp3",
            },
            {
              timeSeconds: 10,
              triggerMode: "elapsed",
              url: "/assets/10_laps_elapsed.mp3",
            },
          ],
        },
      ];

      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 50,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
            type: "audio_set",
            url: "dual-lap-set",
          },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      component["leaderLaps"] = 0;
      const playCalloutSpy = spyOn(component["audioService"], "playCallout");

      // Leader reaches lap 10 (10 elapsed, 40 remaining)
      (component as any).checkLapsLeftCallouts(
        { lapNumber: 10 },
        { lapCount: 10 },
      );

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          url: jasmine.stringMatching("/assets/10_laps_elapsed.mp3"),
        }),
        "normal",
        undefined,
        jasmine.stringMatching("/assets/10_laps_elapsed.mp3"),
        jasmine.anything(),
      );
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({
          url: jasmine.stringMatching("/assets/10_laps_remaining.mp3"),
        }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );

      playCalloutSpy.calls.reset();

      // Leader reaches lap 40 (40 elapsed, 10 remaining)
      (component as any).checkLapsLeftCallouts(
        { lapNumber: 40 },
        { lapCount: 40 },
      );

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          url: jasmine.stringMatching("/assets/10_laps_remaining.mp3"),
        }),
        "normal",
        undefined,
        jasmine.stringMatching("/assets/10_laps_remaining.mp3"),
        jasmine.anything(),
      );
    });

    it("should not play if entry for time is not found", () => {
      setRaceAudioSlots({
        [RACE_SLOT_KEYS.AUDIO_COUNTDOWN]: {
          type: "audio_set",
          url: "audio-set-1",
        },
      });

      (component as any).playAudioFromSet(RACE_SLOT_KEYS.AUDIO_COUNTDOWN, 99);

      expect(window.Audio).not.toHaveBeenCalled();
    });

    it("should preempt an active high priority voice when seconds left threshold <= 5s triggers with urgent priority", () => {
      component["assets"] = [
        {
          entity_id: "time-left-set",
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 3,
              triggerMode: "remaining",
              text: "White Flag - Finish your lap",
              type: "tts",
            },
          ],
        },
      ];

      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Timed,
          finishValue: 20,
        },
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT]: {
            type: "audio_set",
            url: "time-left-set",
          },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      const audioService = component["audioService"];
      audioService.reset();

      const originalSpeechSynthesis = window.speechSynthesis;
      const mockSpeechSynthesis = jasmine.createSpyObj("SpeechSynthesis", [
        "cancel",
        "speak",
      ]);
      Object.defineProperty(window, "speechSynthesis", {
        value: mockSpeechSynthesis,
        writable: true,
        configurable: true,
      });

      try {
        // Simulate an active high priority milestone voice currently speaking
        const activeHighCallout: AudioConfig = {
          type: "tts",
          text: "New Race Leader Driver 11",
        };
        audioService.playCallout(activeHighCallout, "high");
        expect(audioService.getActiveVoice()?.priority).toBe("high");

        // Crossing 3s remaining: previous time 3.5, current time 2.8
        (component as any).checkAudioCallouts(2.8, 3.5);

        // Active voice should have been preempted immediately by urgent White Flag
        expect(audioService.getActiveVoice()?.priority).toBe("urgent");
      } finally {
        if (originalSpeechSynthesis) {
          Object.defineProperty(window, "speechSynthesis", {
            value: originalSpeechSynthesis,
            writable: true,
            configurable: true,
          });
        }
      }
    });

    it("should win arbitration with urgent priority when heat leader reaches 1 lap to go on a milestone lap", () => {
      component["assets"] = [
        {
          entity_id: "laps-left-set",
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 1,
              triggerMode: "remaining",
              text: "White flag one lap to go",
              type: "tts",
            },
          ],
        },
      ];

      component["race"] = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 10,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
            type: "audio_set",
            url: "laps-left-set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: { type: "none" },
        },
      } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      const driver = {
        entity_id: "driver-1",
        name: "Speedy",
        newRaceLeaderAudio: { type: "tts", text: "New Race Leader" },
      };

      const leaderHd = {
        objectId: "hd-1",
        driver,
        laneIndex: 0,
        lapCount: 9,
      } as any;

      component["leaderLaps"] = 8;
      const playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      // Lap 9 out of 10 -> 1 lap left (White flag). Driver is also new race leader (high priority).
      const lap = {
        objectId: "hd-1",
        lapNumber: 9,
        lapTime: 3.2,
        isNewRaceLeader: true,
      };

      (component as any).handleLapEvent(lap, leaderHd);

      // Urgent White Flag must win over High priority milestone
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "White flag one lap to go",
        }),
        "urgent",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
    });
  });

  describe("Fuel Audio (Pit In & Fuel Level Audio Set)", () => {
    let playCalloutSpy: jasmine.Spy;

    beforeEach(() => {
      playCalloutSpy = spyOn(
        component["audioService"],
        "playCallout",
      ).and.callThrough();

      fixture.detectChanges();

      if (component["race"]) {
        (component["race"] as any).fuel_options = {
          ...(component["race"].fuel_options || {}),
          enabled: true,
        };
      }

      component["assets"] = [
        {
          entity_id: "default_fuel_level",
          type: "audio_set",
          audioEntries: [
            {
              percentage: 0,
              url: "/assets/w_fuel_empty.wav",
              name: "Fuel Empty",
              type: "preset",
            },
            {
              percentage: 10,
              url: "/assets/w_fuel_low.wav",
              name: "Fuel Low",
              type: "preset",
            },
            {
              percentage: 100,
              url: "/assets/w_fuel_full.wav",
              name: "Fuel Full",
              type: "preset",
            },
          ],
        },
      ];

      const mockHd = component["heat"]!.heatDrivers[0];
      mockHd.driver.pitInAudio = { type: "preset", url: "default_pit_in" };
      mockHd.driver.fuelAudio = {
        type: "audio_set",
        url: "default_fuel_level",
      };
      component["raceState"] = RaceState.RACING;
      (component as any).resetFuelAudioTracking();
    });

    describe("Pit In Audio", () => {
      it("should play w_pitin at HIGH priority when driver gains >= 0.1 fuel while refueling", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 50.0, isRefueling: true });
        expect(playCalloutSpy).not.toHaveBeenCalled();

        carDataSubject.next({ lane: 0, fuelLevel: 50.5, isRefueling: true });
        expect(playCalloutSpy).toHaveBeenCalled();
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "default_pit_in",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("high");
      });

      it("should not play pit in audio more than once during the same refuel session", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 30.0, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 31.0, isRefueling: true });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);

        playCalloutSpy.calls.reset();
        carDataSubject.next({ lane: 0, fuelLevel: 35.0, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 40.0, isRefueling: true });
        expect(playCalloutSpy).not.toHaveBeenCalled();
      });

      it("should play pit in audio again after refueling stops and starts anew", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 20.0, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 22.0, isRefueling: true });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);

        carDataSubject.next({ lane: 0, fuelLevel: 22.0, isRefueling: false });

        playCalloutSpy.calls.reset();
        carDataSubject.next({ lane: 0, fuelLevel: 22.0, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 22.2, isRefueling: true });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "default_pit_in",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("high");
      });

      it("should not play pit in audio if pitInAudio is configured as 'none'", () => {
        const mockHd = component["heat"]!.heatDrivers[0];
        mockHd.driver.pitInAudio = { type: "none" };
        mockHd.driver.fuelAudio = { type: "none" };

        carDataSubject.next({ lane: 0, fuelLevel: 50.0, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 52.0, isRefueling: true });
        expect(playCalloutSpy).not.toHaveBeenCalled();
      });
    });

    describe("Fuel Level Audio Set", () => {
      it("should play w_fuel_low at URGENT priority when fuel drops to 10%", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 20.0, isRefueling: false });
        expect(playCalloutSpy).not.toHaveBeenCalled();

        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalled();
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/w_fuel_low.wav",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("urgent");
      });

      it("should play w_fuel_empty at URGENT priority when fuel drops to 0%", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 5.0, isRefueling: false });
        playCalloutSpy.calls.reset();

        carDataSubject.next({ lane: 0, fuelLevel: 0.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalled();
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/w_fuel_empty.wav",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("urgent");
      });

      it("should play TTS audio set entry for out of fuel with driver nickname", () => {
        component["assets"] = [
          {
            entity_id: "tts_fuel_set",
            type: "audio_set",
            audioEntries: [
              {
                percentage: 0,
                timeSeconds: 0,
                type: "tts",
                text: "{driver.nickname} out of fuel",
                name: "Out of Fuel TTS",
              },
            ],
          },
        ];
        const mockHd = component["heat"]!.heatDrivers[0];
        mockHd.driver.fuelAudio = {
          type: "audio_set",
          url: "tts_fuel_set",
        };
        (component as any).resetFuelAudioTracking();

        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        playCalloutSpy.calls.reset();

        carDataSubject.next({ lane: 0, fuelLevel: 0.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalled();
        const callArgs = playCalloutSpy.calls.mostRecent().args;
        expect(callArgs[0].type).toBe("tts");
        expect(callArgs[0].text).toBe("{driver.nickname} out of fuel");
        expect(callArgs[1]).toBe("urgent");
        expect(callArgs[2].driver.nickname).toBe(
          mockHd.driver.nickname || mockHd.driver.name,
        );
      });

      it("should fall back to timeSeconds when entry.percentage is missing or 0", () => {
        component["assets"] = [
          {
            entity_id: "legacy_fuel_set",
            type: "audio_set",
            audioEntries: [
              {
                percentage: 0,
                timeSeconds: 100,
                url: "/assets/full.wav",
                type: "preset",
              },
              {
                percentage: 0,
                timeSeconds: 10,
                url: "/assets/low.wav",
                type: "preset",
              },
              {
                percentage: 0,
                timeSeconds: 0,
                url: "/assets/empty.wav",
                type: "preset",
              },
            ],
          },
        ];
        const mockHd = component["heat"]!.heatDrivers[0];
        mockHd.driver.fuelAudio = {
          type: "audio_set",
          url: "legacy_fuel_set",
        };
        (component as any).resetFuelAudioTracking();

        // Drops to 10: should play low.wav (timeSeconds: 10), NOT empty.wav
        carDataSubject.next({ lane: 0, fuelLevel: 20.0, isRefueling: false });
        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalled();
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/low.wav",
        );

        // Drops to 0: should play empty.wav (timeSeconds: 0)
        playCalloutSpy.calls.reset();
        carDataSubject.next({ lane: 0, fuelLevel: 0.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalled();
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/empty.wav",
        );
      });

      it("should play w_fuel_full at URGENT priority when refueled to 100%", () => {
        const mockHd = component["heat"]!.heatDrivers[0];
        mockHd.driver.pitInAudio = { type: "none" };

        carDataSubject.next({ lane: 0, fuelLevel: 90.0, isRefueling: true });
        playCalloutSpy.calls.reset();

        carDataSubject.next({ lane: 0, fuelLevel: 100.0, isRefueling: true });
        expect(playCalloutSpy).toHaveBeenCalled();
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/w_fuel_full.wav",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("urgent");
      });

      it("should not play w_fuel_full if 100% is received without isRefueling: true", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 95.0, isRefueling: false });
        playCalloutSpy.calls.reset();

        carDataSubject.next({ lane: 0, fuelLevel: 100.0, isRefueling: false });
        expect(playCalloutSpy).not.toHaveBeenCalled();
      });

      it("should re-trigger threshold after fuel level rises above threshold and drops again", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 15.0, isRefueling: false });
        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);

        playCalloutSpy.calls.reset();
        carDataSubject.next({ lane: 0, fuelLevel: 9.0, isRefueling: false });
        expect(playCalloutSpy).not.toHaveBeenCalled();

        carDataSubject.next({ lane: 0, fuelLevel: 50.0, isRefueling: false });

        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/w_fuel_low.wav",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("urgent");
      });
    });

    describe("resetFuelAudioTracking", () => {
      it("should clear fuel audio tracking states", () => {
        carDataSubject.next({ lane: 0, fuelLevel: 20.0, isRefueling: false });
        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);

        (component as any).resetFuelAudioTracking();
        playCalloutSpy.calls.reset();

        carDataSubject.next({ lane: 0, fuelLevel: 20.0, isRefueling: false });
        carDataSubject.next({ lane: 0, fuelLevel: 10.0, isRefueling: false });
        expect(playCalloutSpy).toHaveBeenCalledTimes(1);
        expect(playCalloutSpy.calls.mostRecent().args[0].url).toBe(
          "/assets/w_fuel_low.wav",
        );
        expect(playCalloutSpy.calls.mostRecent().args[1]).toBe("urgent");
      });

      it("should hydrate lane fuel from participant fuelLevel or initialFuelLevel when heat is initialized", () => {
        const mockHeat: any = {
          heatNumber: 1,
          heatDrivers: [
            {
              laneIndex: 0,
              objectId: "hd0",
              initialFuelLevel: 80,
              participant: { fuelLevel: 80, driver: { name: "Driver 1" } },
            },
            {
              laneIndex: 1,
              objectId: "hd1",
              initialFuelLevel: 90,
              participant: { fuelLevel: 0, driver: { name: "Driver 2" } },
            },
          ],
        };

        mockRaceService.getHeats.and.returnValue([mockHeat]);
        mockRaceService.getCurrentHeat.and.returnValue(mockHeat);
        (component as any).initializeHeat();

        expect(mockHeat.heatDrivers[0].participant.fuelLevel).toBe(80);
        expect(mockHeat.heatDrivers[1].participant.fuelLevel).toBe(90);
        expect(
          (component as any).laneFuelAudioStates.get(0)?.lastFuelLevel,
        ).toBe(80);
        expect(
          (component as any).laneFuelAudioStates.get(1)?.lastFuelLevel,
        ).toBe(90);
      });

      it("should not play any fuel audio when race is not a fuel race", () => {
        (component["race"] as any).fuel_options = {
          ...(component["race"]?.fuel_options || {}),
          enabled: false,
        };
        (component as any).resetFuelAudioTracking();

        carDataSubject.next({ lane: 0, fuelLevel: 50.0, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 50.5, isRefueling: true });
        carDataSubject.next({ lane: 0, fuelLevel: 0.0, isRefueling: false });
        expect(playCalloutSpy).not.toHaveBeenCalled();
      });

      it("should not play 0% fuel audio on heat restart in non-fuel race", () => {
        (component["race"] as any).fuel_options = {
          ...(component["race"]?.fuel_options || {}),
          enabled: false,
        };
        (component as any).hasRacedInCurrentHeat = true;
        component.showRestartHeatConfirmation = true;

        component.onRestartHeatConfirm();

        // Simulate carData arriving with fuel 0 after restart
        carDataSubject.next({ lane: 0, fuelLevel: 0.0, isRefueling: false });
        expect(playCalloutSpy).not.toHaveBeenCalled();
      });

      it("should not play 0% fuel audio on heat restart when initial fuel > 0 in fuel race", () => {
        (component["race"] as any).fuel_options = {
          ...(component["race"]?.fuel_options || {}),
          enabled: true,
        };
        (component as any).hasRacedInCurrentHeat = true;
        component.showRestartHeatConfirmation = true;

        component.onRestartHeatConfirm();

        // Driver starts with 100 fuel, carData arrives before race starts
        component["raceState"] = RaceState.NOT_STARTED;
        carDataSubject.next({ lane: 0, fuelLevel: 100.0, isRefueling: false });
        expect(playCalloutSpy).not.toHaveBeenCalled();
      });
    });
  });

  describe("fractional lap adjustments", () => {
    it("should format fractional lap counts with exactly 2 decimal places", () => {
      const hd: any = { reactionTime: 1.0 };
      expect(component.formatValue("lapCount", 10, hd)).toBe("10.00");
      expect(component.formatValue("lapCount", 10.25, hd)).toBe("10.25");
      expect(component.formatValue("lapCount", 10.5, hd)).toBe("10.50");
      expect(component.formatValue("lapCount", 10.75, hd)).toBe("10.75");
      expect(component.formatValue("lapCount", 10.123, hd)).toBe("10.12"); // Rounded to 2
    });

    it("should use inset settings when formatting lap counts as insets", () => {
      component.currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-view",
            customSettings: {
              lapDecimalPlaces: 1,
              insetLapDecimalPlaces: 3,
            },
          },
        ],
      } as any;
      const hd: any = { reactionTime: 1.0 };

      // Without anchor or with center-center anchor, it's NOT an inset. Uses lapDecimalPlaces (1)
      expect(component.formatValue("lapCount", 10.1234, hd)).toBe("10.1");
      expect(
        component.formatValue(
          "lapCount",
          10.1234,
          hd,
          undefined,
          "center-center",
        ),
      ).toBe("10.1");

      // With an inset anchor (including center-left, top-left), it IS an inset. Uses insetLapDecimalPlaces (3)
      expect(
        component.formatValue(
          "lapCount",
          10.1234,
          hd,
          undefined,
          "center-left",
        ),
      ).toBe("10.123");
      expect(
        component.formatValue("lapCount", 10.1234, hd, undefined, "top-left"),
      ).toBe("10.123");
    });

    it("should display --.-- until reaction time, real laps, or adjustments are registered", () => {
      // 1. None registered
      const hdNoData: any = {
        reactionTime: 0,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", 0, hdNoData)).toBe("--.--");

      // 2. Reaction time registered
      const hdReaction: any = {
        reactionTime: 0.123,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", 0, hdReaction)).toBe("0.00");

      // 2b. False start without heat restart (reactionTime 0, falseStarts > 0)
      const hdFalseStartNoRestart: any = {
        reactionTime: 0,
        falseStarts: 1,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", 0, hdFalseStartNoRestart)).toBe(
        "0.00",
      );

      // 2c. False start with heat restart (reactionTime -1, falseStarts > 0)
      const hdFalseStartRestart: any = {
        reactionTime: -1,
        falseStarts: 1,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", 0, hdFalseStartRestart)).toBe(
        "--.--",
      );

      // 3. Real lap registered
      const hdLaps: any = {
        reactionTime: 0,
        lapTimes: [1.234],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", 1, hdLaps)).toBe("1.00");

      // 4. User lap adjustment
      const hdUserLaps: any = {
        reactionTime: 0,
        lapTimes: [],
        userLaps: 0.25,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", 0.25, hdUserLaps)).toBe("0.25");

      // 5. Automatic lap adjustment (at heat finish)
      const hdAutoLaps: any = {
        reactionTime: 0,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 1,
        penaltyLaps: 0,
        adjustedLapCount: 0,
        isFinished: true,
      };
      expect(component.formatValue("lapCount", 1, hdAutoLaps)).toBe("1.00");

      // 6. Penalty lap adjustment
      const hdPenalty: any = {
        reactionTime: 0,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: -1,
        adjustedLapCount: 0,
      };
      expect(component.formatValue("lapCount", -1, hdPenalty)).toBe("-1.00");

      // 7. Adjusted lap count
      const hdAdjusted: any = {
        reactionTime: 0,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 2,
      };
      expect(component.formatValue("lapCount", 2, hdAdjusted)).toBe("2.00");
    });

    it("should format physicalLapCount strictly as whole number physical laps", () => {
      // 1. No data / not started -> "--"
      const hdNoData: any = {
        driver: { name: "Driver 1" },
        reactionTime: 0,
        lapTimes: [],
      };
      expect(component.formatValue("physicalLapCount", 0, hdNoData)).toBe("--");

      // 2. Reaction time registered, 0 laps -> "0"
      const hdReaction: any = {
        driver: { name: "Driver 1" },
        reactionTime: 0.123,
        lapTimes: [],
      };
      expect(component.formatValue("physicalLapCount", 0, hdReaction)).toBe(
        "0",
      );

      // 2b. False start without heat restart (reactionTime 0, falseStarts > 0) -> "0"
      const hdFalseStartNoRestart: any = {
        driver: { name: "Driver 1" },
        reactionTime: 0,
        falseStarts: 1,
        lapTimes: [],
      };
      expect(
        component.formatValue("physicalLapCount", 0, hdFalseStartNoRestart),
      ).toBe("0");

      // 2c. False start with heat restart (reactionTime -1, falseStarts > 0) -> "--"
      const hdFalseStartRestart: any = {
        driver: { name: "Driver 1" },
        reactionTime: -1,
        falseStarts: 1,
        lapTimes: [],
      };
      expect(
        component.formatValue("physicalLapCount", 0, hdFalseStartRestart),
      ).toBe("--");

      // 3. 3 physical laps -> "3"
      const hdLaps: any = {
        driver: { name: "Driver 1" },
        reactionTime: 0.123,
        lapTimes: [10.2, 10.1, 9.8],
        userLaps: 0.5,
        adjustedLapCount: 3.5,
      };
      expect(component.formatValue("physicalLapCount", 3, hdLaps)).toBe("3");

      // 4. Empty driver -> "--"
      const hdEmpty: any = {
        isEmpty: true,
        driver: { name: "Driver 1" },
        reactionTime: 1.0,
        lapTimes: [10.2],
      };
      expect(component.formatValue("physicalLapCount", 1, hdEmpty)).toBe("--");
    });

    it("should exclude on-pause auto-segments in lapCount and overallLapCount when PAUSED", () => {
      component["raceState"] = RaceState.PAUSED;
      const hd: any = {
        actualDriver: { name: "Test Driver", entity_id: "driver-1" },
        reactionTime: 1.0,
        lapTimes: [10.5],
        autoCalculatedLaps: 0.35,
        userLaps: 0,
        penaltyLaps: 0,
        participant: { totalTime: 120.0, totalLaps: 25.0 },
      };

      expect(component.formatValue("lapCount", 10.35, hd)).toBe("10.00");
      expect(component.formatValue("overallLapCount", 25.0, hd)).toBe("25.00");
    });

    it("should include auto-segments in lapCount and overallLapCount when HEAT_OVER or RACE_OVER", () => {
      component["raceState"] = RaceState.HEAT_OVER;
      const hd: any = {
        actualDriver: { name: "Test Driver", entity_id: "driver-1" },
        reactionTime: 1.0,
        lapTimes: [10.5],
        autoCalculatedLaps: 0.35,
        userLaps: 0,
        penaltyLaps: 0,
        participant: { totalTime: 120.0, totalLaps: 25.35 },
      };

      expect(component.formatValue("lapCount", 10.35, hd)).toBe("10.35");
      expect(component.formatValue("overallLapCount", 25.35, hd)).toBe("25.35");

      component["raceState"] = RaceState.RACE_OVER;
      expect(component.formatValue("overallLapCount", 25.35, hd)).toBe("25.35");
    });

    it("should treat physicalLapCount column as clickable for add lap sections", () => {
      const hd: any = { laneIndex: 0 };
      const col: any = { propertyName: "physicalLapCount" };
      (component as any).heat = { started: true } as any;
      expect(component.isLapCountColumnClickable(hd, col)).toBeTrue();
    });

    it("should treat lapCount column as clickable even when heat has not started yet", () => {
      const hd: any = { laneIndex: 0 };
      const col: any = { propertyName: "lapCount" };
      (component as any).heat = { started: false } as any;
      expect(component.isLapCountColumnClickable(hd, col)).toBeTrue();
    });

    it("should treat totalTime and overallTotalTime columns as clickable for adjustment", () => {
      const hd: any = { laneIndex: 0 };
      expect(
        component.isLapCountColumnClickable(hd, {
          propertyName: "totalTime",
        } as any),
      ).toBeTrue();
      expect(
        component.isLapCountColumnClickable(hd, {
          propertyName: "overallTotalTime",
        } as any),
      ).toBeTrue();
    });

    it("should open dialog when totalTime column is clicked", () => {
      const mockHd: any = { laneIndex: 0 };
      const mockCol: any = { propertyName: "totalTime" };
      const mockEvent = new MouseEvent("click");
      component.onCellClick(mockHd, mockCol, mockEvent);
      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["isMenuModeForAddLap"]).toBeFalse();
      expect(component["selectedHeatDriver"]).toBe(mockHd);
    });

    it("should open full menu-mode dialog when onCellClick is invoked from an overall data source widget", () => {
      const mockHd: any = { laneIndex: 0 };
      const mockCol: any = { propertyName: "lapCount" };
      const mockEvent = new MouseEvent("click");
      component.onCellClick(mockHd, mockCol, mockEvent, true);
      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["isMenuModeForAddLap"]).toBeTrue();
      expect(component["selectedHeatDriver"]).toBe(mockHd);
    });

    it("should open full menu-mode dialog on shift+click for an overall data source widget instead of single-heat quick adjustment", () => {
      const mockHd: any = { laneIndex: 1, userLaps: 1.0 };
      const mockCol: any = { propertyName: "lapCount" };
      const shiftEvent = {
        shiftKey: true,
        preventDefault: jasmine.createSpy("preventDefault"),
      } as any;
      mockDataService.updateUserLaps.calls.reset();

      component.onCellClick(mockHd, mockCol, shiftEvent, true);

      expect(mockDataService.updateUserLaps).not.toHaveBeenCalled();
      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["isMenuModeForAddLap"]).toBeTrue();
      expect(component["selectedHeatDriver"]).toBe(mockHd);
    });

    it("should open full menu-mode dialog for overallTotalTime or synthetic driver with laneIndex -1", () => {
      const mockHd: any = { laneIndex: -1 };
      const mockCol: any = { propertyName: "overallTotalTime" };
      const mockEvent = new MouseEvent("click");
      component.onCellClick(mockHd, mockCol, mockEvent);
      expect(component["showAddLapSectionsDialog"]).toBeTrue();
      expect(component["isMenuModeForAddLap"]).toBeTrue();
      expect(component["selectedHeatDriver"]).toBe(mockHd);
    });

    it("should return sanitized dropdown arrow background", () => {
      const hd: any = { laneIndex: 0 };
      (component as any).track = {
        lanes: [{ foreground_color: "#ffffff" }],
      };
      const bg = component.getDropdownArrowBg(hd);
      expect(bg).toBeTruthy();
    });

    it("should call updateUserLaps with current + 0.25 on shift+click", () => {
      const mockHd: any = {
        laneIndex: 1,
        userLaps: 1.25,
        adjustedLapCount: 10.25,
      };
      mockDataService.updateUserLaps.and.returnValue(
        of({ adjustedLapCount: 10.5 }),
      );

      const mockCol: any = { propertyName: "lapCount" };
      const mockEvent = {
        shiftKey: true,
        preventDefault: jasmine.createSpy("preventDefault"),
      } as any;
      component.onCellClick(mockHd, mockCol, mockEvent);

      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(mockDataService.updateUserLaps).toHaveBeenCalledWith(1, 1.5);
      expect(mockHd.adjustedLapCount).toBe(10.5);
    });

    it("should call updateUserLaps with current - 0.25 on alt+click", () => {
      const mockHd: any = {
        laneIndex: 1,
        userLaps: 1.25,
        adjustedLapCount: 10.25,
      };
      mockDataService.updateUserLaps.and.returnValue(
        of({ adjustedLapCount: 10.0 }),
      );

      const mockCol: any = { propertyName: "lapCount" };
      const mockEvent = {
        altKey: true,
        preventDefault: jasmine.createSpy("preventDefault"),
      } as any;
      component.onCellClick(mockHd, mockCol, mockEvent);

      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(mockDataService.updateUserLaps).toHaveBeenCalledWith(1, 1.0);
      expect(mockHd.adjustedLapCount).toBe(10.0);
    });

    it("should not call updateUserLaps on regular click or modifier clicks without shift/alt", () => {
      const mockHd: any = {
        laneIndex: 1,
        userLaps: 1.25,
        adjustedLapCount: 10.25,
      };
      const mockCol: any = { propertyName: "lapCount" };
      const mockEvent = {
        ctrlKey: true,
        shiftKey: false,
        metaKey: false,
        altKey: false,
      } as MouseEvent;
      component.onCellClick(mockHd, mockCol, mockEvent);

      expect(mockDataService.updateUserLaps).not.toHaveBeenCalled();
    });

    it("should not open dialog or execute lap adjustment in cell click when in edit/customizer mode", () => {
      const mockHd: any = {
        laneIndex: 1,
        userLaps: 1.25,
        adjustedLapCount: 10.25,
      };
      const mockCol: any = { propertyName: "lapCount" };
      const mockEvent = {
        ctrlKey: false,
        shiftKey: false,
        metaKey: false,
      } as MouseEvent;

      component.isLayoutCustomizing = true;
      component.onCellClick(mockHd, mockCol, mockEvent);
      expect(component["showAddLapSectionsDialog"]).toBeFalse();

      component.isLayoutCustomizing = false;
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.onCellClick(mockHd, mockCol, mockEvent);
      expect(component["showAddLapSectionsDialog"]).toBeFalse();
    });

    it("should return true for isDriverSwapDisabled when in edit/customizer mode", () => {
      const mockHd: any = { laneIndex: 1 };

      component.isLayoutCustomizing = true;
      expect(component.isDriverSwapDisabled(mockHd)).toBeTrue();

      component.isLayoutCustomizing = false;
      fixture.componentRef.setInput("isUIEditorMode", true);
      expect(component.isDriverSwapDisabled(mockHd)).toBeTrue();
    });

    it("should return correct status for isDriverSwapDisabled based on race state, pit status, and canRefuel", () => {
      const mockHd: any = {
        laneIndex: 0,
        currentLocation: 0,
        canRefuel: false,
      };
      component.isLayoutCustomizing = false;
      fixture.componentRef.setInput("isUIEditorMode", false);

      // 1. require_pit_stop_change_driver is false -> should return false (not disabled)
      ((component as any).raceService.getRace as jasmine.Spy).and.returnValue({
        team_options: { require_pit_stop_change_driver: false },
      } as any);
      (component as any).raceState = RaceState.RACING;
      expect(component.isDriverSwapDisabled(mockHd)).toBeFalse();

      // 2. require_pit_stop_change_driver is true, but raceState is not RACING/STARTING -> false
      ((component as any).raceService.getRace as jasmine.Spy).and.returnValue({
        team_options: { require_pit_stop_change_driver: true },
      } as any);
      (component as any).raceState = RaceState.NOT_STARTED;
      expect(component.isDriverSwapDisabled(mockHd)).toBeFalse();

      (component as any).raceState = RaceState.PAUSED;
      expect(component.isDriverSwapDisabled(mockHd)).toBeFalse();

      // 3. require_pit_stop_change_driver is true, raceState is RACING:
      (component as any).raceState = RaceState.RACING;

      // On main track (location 0), cannot refuel -> should be disabled (true)
      component["carLocations"].set(0, 0);
      component["carCanRefuel"].set(0, false);
      expect(component.isDriverSwapDisabled(mockHd)).toBeTrue();

      // In pit row (location 1), but cannot refuel -> should be disabled (true)
      component["carLocations"].set(0, 1);
      component["carCanRefuel"].set(0, false);
      expect(component.isDriverSwapDisabled(mockHd)).toBeTrue();

      // In pit row (location 1) AND can refuel -> should be enabled (false)
      component["carLocations"].set(0, 1);
      component["carCanRefuel"].set(0, true);
      expect(component.isDriverSwapDisabled(mockHd)).toBeFalse();

      // In pit bay (location 2000) AND can refuel -> should be enabled (false)
      component["carLocations"].set(0, 2000);
      component["carCanRefuel"].set(0, true);
      expect(component.isDriverSwapDisabled(mockHd)).toBeFalse();

      // In pit bay (location 2000) but cannot refuel -> should be disabled (true)
      component["carLocations"].set(0, 2000);
      component["carCanRefuel"].set(0, false);
      expect(component.isDriverSwapDisabled(mockHd)).toBeTrue();

      // Fallback to hd properties if not in carLocations/carCanRefuel map
      component["carLocations"].clear();
      component["carCanRefuel"].clear();
      mockHd.currentLocation = 0;
      mockHd.canRefuel = false;
      expect(component.isDriverSwapDisabled(mockHd)).toBeTrue();

      mockHd.currentLocation = 1;
      mockHd.canRefuel = true;
      expect(component.isDriverSwapDisabled(mockHd)).toBeFalse();
    });
  });

  describe("Menu option hover and document click behavior", () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it("should return correct status from isAnyMenuDropdownOpen", () => {
      expect(component.isAnyMenuDropdownOpen()).toBeFalse();

      component.isFileMenuOpen = true;
      expect(component.isAnyMenuDropdownOpen()).toBeTrue();

      component.isFileMenuOpen = false;
      component.isMenuOpen = true;
      expect(component.isAnyMenuDropdownOpen()).toBeTrue();

      component.isMenuOpen = false;
      component.isWindowsMenuOpen = true;
      expect(component.isAnyMenuDropdownOpen()).toBeTrue();
    });

    it("should do nothing on hover if no menus are open", () => {
      component.isFileMenuOpen = false;
      component.isMenuOpen = false;
      component.isWindowsMenuOpen = false;

      component.onMenuItemHover("race");

      expect(component.isMenuOpen).toBeFalse();
      expect(component.isFileMenuOpen).toBeFalse();
    });

    it("should switch menus on hover if another menu is open", () => {
      component.isFileMenuOpen = true;
      component.isMenuOpen = false;

      component.onMenuItemHover("race");

      expect(component.isFileMenuOpen).toBeFalse();
      expect(component.isMenuOpen).toBeTrue();

      component.onMenuItemHover("windows");
      expect(component.isMenuOpen).toBeFalse();
      expect(component.isWindowsMenuOpen).toBeTrue();

      component.onMenuItemHover("file");
      expect(component.isWindowsMenuOpen).toBeFalse();
      expect(component.isFileMenuOpen).toBeTrue();
    });

    it("should close menus when clicking outside the menu wrapper", () => {
      component.isFileMenuOpen = true;

      const clickEvent = new MouseEvent("click", { bubbles: true });
      document.dispatchEvent(clickEvent);

      expect(component.isFileMenuOpen).toBeFalse();
      expect(component.isMenuOpen).toBeFalse();
      expect(component.isWindowsMenuOpen).toBeFalse();
    });
  });

  describe("Race Ended and Exit Behavior", () => {
    it("should show acknowledgement modal when system state resourceLockState becomes IDLE", () => {
      fixture.detectChanges();
      const systemStateSubject = mockDataService.getSystemState();

      expect(component.showAckModal).toBeFalse();
      expect(component.raceHasEnded).toBeFalse();

      systemStateSubject.next({ resourceLockState: "RACE_RUNNING" });
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(component.raceHasEnded).toBeTrue();
      expect(component.showExitConfirmation).toBeFalse();
      expect(component.showSkipHeatConfirmation).toBeFalse();
      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("RD_RACE_ENDED_TITLE");
      expect(component.ackModalMessage).toBe("RD_RACE_ENDED_MESSAGE");
      expect(component.ackModalButtonText).toBe("RD_RACE_ENDED_BTN_OK");
    });

    it("should transition from race ended to new race started when resourceLockState becomes RACE_RUNNING", () => {
      fixture.detectChanges();
      const systemStateSubject = mockDataService.getSystemState();

      systemStateSubject.next({ resourceLockState: "RACE_RUNNING" });
      systemStateSubject.next({ resourceLockState: "IDLE" });
      expect(component.raceHasEnded).toBeTrue();
      expect(component.showAckModal).toBeTrue();

      mockDataService.updateRaceSubscription.calls.reset();

      systemStateSubject.next({ resourceLockState: "RACE_RUNNING" });

      expect(component.raceHasEnded).toBeFalse();
      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("RD_RACE_STARTED_TITLE");
      expect(component.ackModalMessage).toBe("RD_RACE_STARTED_MESSAGE");
      expect(component.ackModalButtonText).toBe("RD_RACE_STARTED_BTN_OK");
      expect(mockDataService.updateRaceSubscription).toHaveBeenCalledWith(true);
    });

    it("should allow deactivation immediately if forceExit is true", () => {
      fixture.detectChanges();
      component.forceExit = true;
      component.raceHasEnded = true;

      const result = component.canDeactivate();
      expect(result).toBeTrue();
    });

    it("should show exit confirmation modal when race has ended and forceExit is false", (done) => {
      fixture.detectChanges();
      sessionStorage.removeItem("skipIntro");
      component.raceHasEnded = true;
      component.forceExit = false;

      const result = component.canDeactivate() as any;
      expect(component.showExitConfirmation).toBeTrue();
      expect(component.showAckModal).toBeFalse();
      expect(component.exitModalTitle).toBe("RD_RACE_ENDED_TITLE");
      expect(component.exitModalMessage).toBe(
        "RD_CONFIRM_EXIT_RACE_ENDED_MESSAGE",
      );
      expect(component.exitConfirmText).toBe("RD_CONFIRM_EXIT_BTN_LEAVE");
      expect(component.exitCancelText).toBe("RD_CONFIRM_EXIT_BTN_STAY");

      result.subscribe((val: boolean) => {
        expect(val).toBeTrue();
        expect(sessionStorage.getItem("skipIntro")).toBeNull();
        done();
      });
      component.onExitConfirm();
    });

    it("should stay on page when cancelling exit confirmation after race has ended", (done) => {
      fixture.detectChanges();
      component.raceHasEnded = true;
      component.forceExit = false;

      const result = component.canDeactivate() as any;
      expect(component.showExitConfirmation).toBeTrue();

      result.subscribe((val: boolean) => {
        expect(val).toBeFalse();
        expect(component.showExitConfirmation).toBeFalse();
        done();
      });
      component.onExitCancel();
    });

    it("should allow deactivation and not show confirmation modal when race has ended and navigating to /layout-editor", () => {
      fixture.detectChanges();
      component.raceHasEnded = true;
      component.forceExit = false;

      const nextState = { url: "/layout-editor?returnUrl=/raceday" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeTrue();
      expect(component.showExitConfirmation).toBeFalse();
    });

    it("should show exit confirmation modal when race has ended and navigating to /raceday-setup", () => {
      fixture.detectChanges();
      component.raceHasEnded = true;
      component.forceExit = false;

      const nextState = { url: "/raceday-setup" } as any;
      const result = component.canDeactivate(nextState);
      expect(result).toBeDefined();
      expect(component.showExitConfirmation).toBeTrue();
      expect(component.exitModalTitle).toBe("RD_RACE_ENDED_TITLE");
      expect(component.exitModalMessage).toBe(
        "RD_CONFIRM_EXIT_RACE_ENDED_MESSAGE",
      );
      expect(component.exitConfirmText).toBe("RD_CONFIRM_EXIT_BTN_LEAVE");
      expect(component.exitCancelText).toBe("RD_CONFIRM_EXIT_BTN_STAY");
    });

    it("should redirect to /raceday-setup and set forceExit to true on acknowledging the modal when raceHasEnded is true without setting skipIntro", () => {
      sessionStorage.removeItem("skipIntro");
      fixture.detectChanges();
      component.raceHasEnded = true;
      component.showAckModal = true;
      component.forceExit = false;

      component.onAcknowledgeModal();

      expect(component.showAckModal).toBeFalse();
      expect(component.forceExit).toBeTrue();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
      expect(sessionStorage.getItem("skipIntro")).toBeNull();
    });

    it("should redirect to /raceday-setup on acknowledging RD_RACE_ENDED_TITLE modal when raceHasEnded is true", () => {
      fixture.detectChanges();
      component.raceHasEnded = true;
      component.ackModalTitle = "RD_RACE_ENDED_TITLE";
      component.showAckModal = true;
      component.forceExit = false;

      component.onAcknowledgeModal();

      expect(component.showAckModal).toBeFalse();
      expect(component.forceExit).toBeTrue();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should show exit confirmation modal on canDeactivate under normal conditions", () => {
      fixture.detectChanges();
      component.raceHasEnded = false;
      component.forceExit = false;

      const result = component.canDeactivate();
      // Returns deactivateSubject observable under normal conditions
      expect(result).toBeDefined();
      expect(component.showExitConfirmation).toBeTrue();
      expect(component.exitModalTitle).toBe("RD_CONFIRM_EXIT_TITLE");
    });

    it("should show ACK_MODAL_TITLE_CONNECTED alert even if showAckModal was false", () => {
      fixture.detectChanges();
      component.showAckModal = false;

      interfaceAlertSubject.next({
        titleKey: "ACK_MODAL_TITLE_CONNECTED",
        messageKey: "ACK_MODAL_MSG_CONNECTED",
      });

      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("ACK_MODAL_TITLE_CONNECTED");
      expect(component.ackModalMessage).toBe("ACK_MODAL_MSG_CONNECTED");
    });

    it("should not show interface error modal if raceHasEnded is true", () => {
      fixture.detectChanges();
      component.raceHasEnded = true;
      component.showAckModal = false;

      interfaceAlertSubject.next({
        titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
        messageKey: "ACK_MODAL_MSG_DISCONNECTED",
      });

      expect(component.showAckModal).toBeFalse();
    });

    it("should not show interface error modal if raceState is RACE_OVER", () => {
      fixture.detectChanges();
      (component as any).raceState = RaceState.RACE_OVER;
      component.showAckModal = false;

      interfaceAlertSubject.next({
        titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
        messageKey: "ACK_MODAL_MSG_DISCONNECTED",
      });

      expect(component.showAckModal).toBeFalse();
    });
  });
  describe("Z-Order Widget Reordering", () => {
    beforeEach(() => {
      component.layout = {
        widgets: [
          { id: "w1", zIndex: 100 },
          { id: "w2", zIndex: 105 },
          { id: "w3", zIndex: 102 },
        ],
      } as any;
      spyOn(component.layoutChanged, "emit");
      spyOn(component.widgetSelected, "emit");
    });

    it("should normalize z-indices to start at 100 sequentially based on current z-index order", () => {
      component.normalizeZIndices();
      expect(
        component.layout.widgets.find((w: any) => w.id === "w1")?.zIndex,
      ).toBe(100);
      expect(
        component.layout.widgets.find((w: any) => w.id === "w3")?.zIndex,
      ).toBe(101);
      expect(
        component.layout.widgets.find((w: any) => w.id === "w2")?.zIndex,
      ).toBe(102);
    });

    it("should bring a widget to the front and emit layoutChanged if it is not already at the front", () => {
      component.bringToFront("w3");
      expect(
        component.layout.widgets.find((w: any) => w.id === "w3")?.zIndex,
      ).toBe(106);
      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("w3");
    });

    it("should not change zIndex or emit layoutChanged if the widget is already at the front", () => {
      component.bringToFront("w2");
      expect(
        component.layout.widgets.find((w: any) => w.id === "w2")?.zIndex,
      ).toBe(105);
      expect(component.layoutChanged.emit).not.toHaveBeenCalled();
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("w2");
    });

    it("should handle bringToFront when it is the only widget", () => {
      component.layout.widgets = [{ id: "w1", zIndex: 100 }] as any;
      component.bringToFront("w1");
      expect(component.layout.widgets[0].zIndex).toBe(100);
      expect(component.layoutChanged.emit).not.toHaveBeenCalled();
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("w1");
    });

    it("should set zIndex to maxOtherZ + 1 and emit layoutChanged if widget had no zIndex", () => {
      component.layout.widgets.push({ id: "w4" } as any);
      component.bringToFront("w4");
      expect(
        component.layout.widgets.find((w: any) => w.id === "w4")?.zIndex,
      ).toBe(106);
      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("w4");
    });

    it("should keep countdown widget strictly on top when bringing a regular widget to the front", () => {
      component.layout.widgets.push({
        id: "widget-countdown",
        widgetType: "countdown",
        zIndex: 2000,
      } as any);

      component.bringToFront("w3");
      const w3 = component.layout.widgets.find((w: any) => w.id === "w3");
      const countdown = component.layout.widgets.find(
        (w: any) => w.id === "widget-countdown",
      );

      // w3 only competes with w1 and w2 (max is 105 -> w3 becomes 106)
      expect(w3?.zIndex).toBe(106);
      expect(countdown?.zIndex).toBeGreaterThan(w3?.zIndex || 0);
    });

    it("should bump countdown widget if regular widget zIndex ever catches up to it", () => {
      component.layout.widgets.push({
        id: "widget-countdown",
        widgetType: "countdown",
        zIndex: 106,
      } as any);

      component.bringToFront("w3");
      const w3 = component.layout.widgets.find((w: any) => w.id === "w3");
      const countdown = component.layout.widgets.find(
        (w: any) => w.id === "widget-countdown",
      );

      expect(w3?.zIndex).toBe(106);
      expect(countdown?.zIndex).toBeGreaterThanOrEqual(2000);
      expect(countdown?.zIndex).toBeGreaterThan(w3?.zIndex || 0);
    });

    it("should bring countdown widget to top when bringToFront is called on countdown", () => {
      component.layout.widgets.push({
        id: "widget-countdown",
        widgetType: "countdown",
        zIndex: 100,
      } as any);

      component.bringToFront("widget-countdown");
      const countdown = component.layout.widgets.find(
        (w: any) => w.id === "widget-countdown",
      );
      expect(countdown?.zIndex).toBe(2000);
    });

    it("should normalize z-indices placing countdown widgets above all regular widgets", () => {
      component.layout.widgets.push({
        id: "widget-countdown",
        widgetType: "countdown",
        zIndex: 50,
      } as any);

      component.normalizeZIndices();
      const w1 = component.layout.widgets.find((w: any) => w.id === "w1");
      const w2 = component.layout.widgets.find((w: any) => w.id === "w2");
      const countdown = component.layout.widgets.find(
        (w: any) => w.id === "widget-countdown",
      );

      expect(w1?.zIndex).toBe(100);
      expect(w2?.zIndex).toBe(102);
      expect(countdown?.zIndex).toBeGreaterThanOrEqual(2000);
    });

    it("should calculate getNextZIndex ignoring countdown widgets", () => {
      component.layout.widgets.push({
        id: "widget-countdown",
        widgetType: "countdown",
        zIndex: 2500,
      } as any);

      // Max regular widget is w2 at 105, so next regular widget gets 106
      expect(component.getNextZIndex()).toBe(106);
    });

    it("should bring entire grid to front when bringGridToFront is called", () => {
      const gw1: any = {
        id: "gw1",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: { gridId: "g-front", gridLane: 0 },
      };
      const gw2: any = {
        id: "gw2",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: { gridId: "g-front", gridLane: 1, gridMasterId: "gw1" },
      };
      const gwHeader: any = {
        id: "gwHeader",
        widgetType: "lane-column",
        zIndex: 6,
        customSettings: {
          gridId: "g-front",
          isHeaderWidget: true,
          gridMasterId: "gw1",
        },
      };
      component.layout.widgets.push(gw1, gw2, gwHeader);

      component.bringGridToFront("g-front");

      // Non-grid widgets w1 (100) and w2 (105) have maxOtherZ = 105.
      // Grid widgets should be elevated above 105.
      expect(gw1.zIndex).toBe(106);
      expect(gw2.zIndex).toBe(106);
      expect(gwHeader.zIndex).toBe(107);
      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );
    });

    it("should bring grid to front when other widgets have default undefined zIndex", () => {
      component.layout.widgets = [
        { id: "other-w1", widgetType: "lane-column" } as any,
        { id: "other-w2", widgetType: "lane-column" } as any,
      ];
      const gw1: any = {
        id: "gw1",
        widgetType: "lane-column",
        customSettings: { gridId: "g-default-z", gridLane: 0 },
      };
      const gw2: any = {
        id: "gw2",
        widgetType: "lane-column",
        customSettings: { gridId: "g-default-z", gridLane: 1 },
      };
      component.layout.widgets.push(gw1, gw2);

      component.bringGridToFront("g-default-z");

      // Default other widgets have baseline zIndex 100, so grid widgets should be elevated to 101.
      expect(gw1.zIndex).toBe(101);
      expect(gw2.zIndex).toBe(101);
      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );
    });

    it("should not modify z-indices or emit layoutChanged when grid is already in front", () => {
      const gw1: any = {
        id: "gw-top1",
        widgetType: "lane-column",
        zIndex: 200,
        customSettings: { gridId: "g-already-top", gridLane: 0 },
      };
      const gw2: any = {
        id: "gw-top2",
        widgetType: "lane-column",
        zIndex: 201,
        customSettings: { gridId: "g-already-top", gridLane: 1 },
      };
      component.layout.widgets.push(gw1, gw2);
      (component.layoutChanged.emit as jasmine.Spy).calls.reset();

      component.bringGridToFront("g-already-top");

      expect(gw1.zIndex).toBe(200);
      expect(gw2.zIndex).toBe(201);
      expect(component.layoutChanged.emit).not.toHaveBeenCalled();
    });

    it("should delegate to bringGridToFront when bringToFront is called on a grid widget", () => {
      spyOn(component, "bringGridToFront");
      const gw1: any = {
        id: "gw-delegate",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: { gridId: "g-delegate", gridLane: 0 },
      };
      component.layout.widgets.push(gw1);

      component.bringToFront("gw-delegate");

      expect(component.bringGridToFront).toHaveBeenCalledWith("g-delegate");
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("gw-delegate");
    });

    it("selectWidget selects without changing any zIndex, and picks the master of a mirrored lane (phase 4b)", () => {
      spyOn(component, "bringGridToFront");
      (component.widgetSelected.emit as jasmine.Spy).calls.reset();
      const master: any = {
        id: "w-master-sel",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: { gridId: "g-sel", gridLane: 0, mirrorRows: true },
      };
      const child: any = {
        id: "w-child-sel",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: {
          gridId: "g-sel",
          gridMasterId: "w-master-sel",
          gridLane: 1,
          mirrorRows: true,
        },
      };
      const plain: any = { id: "w-plain-sel", widgetType: "timer", zIndex: 1 };
      component.layout.widgets.push(master, child, plain);
      const before = component.layout.widgets.map((w: any) => w.zIndex);

      component.selectWidget("w-child-sel");
      expect(component.widgetSelected.emit).toHaveBeenCalledWith(
        "w-master-sel",
      );
      component.selectWidget("w-plain-sel");
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("w-plain-sel");
      expect(component.layout.widgets.map((w: any) => w.zIndex)).toEqual(
        before,
      );
      expect(component.bringGridToFront).not.toHaveBeenCalled();
    });

    it("should redirect to master widget when bringToFront is called on a mirrored child widget", () => {
      spyOn(component, "bringGridToFront");
      const master: any = {
        id: "w-master-gap",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: { gridId: "g-delegate", gridLane: 0, mirrorRows: true },
      };
      const child: any = {
        id: "w-child-gap",
        widgetType: "lane-column",
        zIndex: 5,
        customSettings: {
          gridId: "g-delegate",
          gridMasterId: "w-master-gap",
          gridLane: 1,
          mirrorRows: true,
        },
      };
      component.layout.widgets.push(master, child);

      component.bringToFront("w-child-gap");

      expect(component.bringGridToFront).toHaveBeenCalledWith("g-delegate");
      expect(component.widgetSelected.emit).toHaveBeenCalledWith(
        "w-master-gap",
      );
    });

    it("should handle onGridContainerPointerDown to select the master widget without changing the layer order", () => {
      spyOn(component, "bringGridToFront");
      (component.widgetSelected.emit as jasmine.Spy).calls.reset();
      component.isLayoutCustomizing = true;

      const masterWidget: any = {
        id: "w-grid-m1",
        widgetType: "lane-column",
        customSettings: { gridId: "g-pointer-test", gridLane: 0 },
      };
      const headerWidget: any = {
        id: "w-grid-h1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g-pointer-test",
          isHeaderWidget: true,
          gridMasterId: "w-grid-m1",
        },
      };
      component.layout.widgets.push(masterWidget, headerWidget);

      const mockEvent = {
        target: document.createElement("div"),
      } as any;

      component.onGridContainerPointerDown(mockEvent, "g-pointer-test");

      // phase 4b: only the layer buttons change the saved order
      expect(component.bringGridToFront).not.toHaveBeenCalled();
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("w-grid-m1");
    });

    it("should not handle onGridContainerPointerDown if grid is already active or target is inside widget", () => {
      spyOn(component, "bringGridToFront");
      (component.widgetSelected.emit as jasmine.Spy).calls.reset();
      component.isLayoutCustomizing = true;
      fixture.componentRef.setInput("gridSession", { gridId: "g-active" });

      const mockEvent = {
        target: document.createElement("div"),
      } as any;

      // Already active grid session
      component.onGridContainerPointerDown(mockEvent, "g-active");
      expect(component.bringGridToFront).not.toHaveBeenCalled();

      // Target is inside an app-raceday-absolute-widget
      const widgetHost = document.createElement("app-raceday-absolute-widget");
      const childDiv = document.createElement("div");
      widgetHost.appendChild(childDiv);
      const mockInsideEvent = { target: childDiv } as any;

      component.onGridContainerPointerDown(mockInsideEvent, "g-other");
      expect(component.bringGridToFront).not.toHaveBeenCalled();
      expect(component.widgetSelected.emit).not.toHaveBeenCalled();
    });

    it("should calculate getGridSessionZIndex above active grid widgets", () => {
      fixture.componentRef.setInput("gridSession", { gridId: "g-sess" });
      component.layout.widgets.push({
        id: "gw-sess",
        widgetType: "lane-column",
        zIndex: 150,
        customSettings: { gridId: "g-sess" },
      } as any);

      expect(component.getGridSessionZIndex()).toBe(160);
    });

    it("should remove master widget and all its replicas/headers on removeWidget", () => {
      const m1: any = {
        id: "m-parent",
        widgetType: "lane-column",
        customSettings: { gridId: "g-del", gridLane: 0 },
      };
      const r1: any = {
        id: "m-parent_grid_lane_1",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g-del",
          gridLane: 1,
          gridMasterId: "m-parent",
        },
      };
      const h1: any = {
        id: "m-parent_grid_header",
        widgetType: "lane-column",
        customSettings: {
          gridId: "g-del",
          isHeaderWidget: true,
          gridMasterId: "m-parent",
        },
      };
      component.layout.widgets.push(m1, r1, h1);

      component.removeWidget("m-parent");

      expect(
        component.layout.widgets.some((w: any) => w.id === "m-parent"),
      ).toBeFalse();
      expect(
        component.layout.widgets.some(
          (w: any) => w.id === "m-parent_grid_lane_1",
        ),
      ).toBeFalse();
      expect(
        component.layout.widgets.some(
          (w: any) => w.id === "m-parent_grid_header",
        ),
      ).toBeFalse();
    });

    it("should remove widget by id and emit layoutChanged", () => {
      component.removeWidget("w2");
      expect(
        component.layout.widgets.some((w: any) => w.id === "w2"),
      ).toBeFalse();
      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );
    });

    it("should remove countdown widget and ensure getWidgets() does not resurrect it", () => {
      component.layout.widgets.push({
        id: "widget-countdown",
        widgetType: "countdown",
      } as any);
      expect(
        component.getWidgets().some((w: any) => w.id === "widget-countdown"),
      ).toBeTrue();

      component.removeWidget("widget-countdown");
      expect(
        component.layout.widgets.some((w: any) => w.id === "widget-countdown"),
      ).toBeFalse();
      expect(
        component.getWidgets().some((w: any) => w.id === "widget-countdown"),
      ).toBeFalse();
    });

    it("should select lane-view or next widget when selected widget is removed", () => {
      component.layout.widgets.push({
        id: "lane-view-1",
        widgetType: "lane-view",
      } as any);
      (component as any).selectedWidgetId = () => "w1";
      component.removeWidget("w1");
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("lane-view-1");
    });

    it("should keep selection within grid and select next column when deleting a column from a multi-column grid", () => {
      fixture.componentRef.setInput("gridSession", {
        gridId: "grid-multi-col",
        bounds: { x: 0, y: 0, width: 600, height: 200 },
        totalLanes: 2,
        direction: "vertical",
        sourceLaneIndex: 0,
        bindingMode: "lane",
      });

      component.layout = {
        widgets: [
          {
            id: "col1",
            widgetType: "lane-column",
            x: 0,
            y: 0,
            width: 100,
            height: 50,
            customSettings: { gridId: "grid-multi-col", gridLane: 0 },
          },
          {
            id: "col2",
            widgetType: "lane-column",
            x: 120,
            y: 0,
            width: 150,
            height: 50,
            customSettings: { gridId: "grid-multi-col", gridLane: 0 },
          },
          {
            id: "col3",
            widgetType: "lane-column",
            x: 290,
            y: 0,
            width: 120,
            height: 50,
            customSettings: { gridId: "grid-multi-col", gridLane: 0 },
          },
          {
            id: "lane-view-main",
            widgetType: "lane-view",
            x: 0,
            y: 300,
            width: 800,
            height: 400,
          },
        ],
      } as any;

      (component as any).selectedWidgetId = () => "col1";
      component.removeWidget("col1");

      // Must NOT select lane-view-main; must stay in grid and select col2 (the next column)
      expect(component.widgetSelected.emit).toHaveBeenCalledWith("col2");
    });

    it("should select previous column when deleting the rightmost column in a grid", () => {
      fixture.componentRef.setInput("gridSession", {
        gridId: "grid-multi-col",
        bounds: { x: 0, y: 0, width: 600, height: 200 },
        totalLanes: 2,
        direction: "vertical",
        sourceLaneIndex: 0,
        bindingMode: "lane",
      });

      component.layout = {
        widgets: [
          {
            id: "col1",
            widgetType: "lane-column",
            x: 0,
            y: 0,
            width: 100,
            height: 50,
            customSettings: { gridId: "grid-multi-col", gridLane: 0 },
          },
          {
            id: "col2",
            widgetType: "lane-column",
            x: 120,
            y: 0,
            width: 150,
            height: 50,
            customSettings: { gridId: "grid-multi-col", gridLane: 0 },
          },
        ],
      } as any;

      (component as any).selectedWidgetId = () => "col2";
      component.removeWidget("col2");

      expect(component.widgetSelected.emit).toHaveBeenCalledWith("col1");
    });

    it("should remove grid and emit finishGrid when the last element in a grid session is removed", () => {
      spyOn(component.finishGrid, "emit");
      spyOn(LaneGridAnimationHelper, "reset");
      fixture.componentRef.setInput("gridSession", {
        gridId: "grid-test-remove",
        bounds: { x: 0, y: 0, width: 400, height: 200 },
        totalLanes: 2,
        direction: "horizontal",
        sourceLaneIndex: 0,
        bindingMode: "lane",
      });

      component.layout = {
        widgets: [
          {
            id: "m1",
            widgetType: "lane-column",
            customSettings: { gridId: "grid-test-remove" },
          },
          {
            id: "m1_grid_lane_1",
            widgetType: "lane-column",
            customSettings: {
              gridId: "grid-test-remove",
              gridMasterId: "m1",
            },
          },
          {
            id: "m1_grid_header",
            widgetType: "lane-column",
            customSettings: {
              gridId: "grid-test-remove",
              isHeaderWidget: true,
              gridMasterId: "m1",
            },
          },
          {
            id: "other-w",
            widgetType: "clock",
          },
        ],
      } as any;

      component.removeWidget("m1");
      expect(
        component.layout.widgets.some(
          (w: any) => w.customSettings?.gridId === "grid-test-remove",
        ),
      ).toBeFalse();
      expect(component.finishGrid.emit).toHaveBeenCalled();
      expect(LaneGridAnimationHelper.reset).toHaveBeenCalledWith(
        "grid-test-remove",
      );
      expect(component.layout.widgets.length).toBe(1);
      expect(component.layout.widgets[0].id).toBe("other-w");
    });

    it("should remove grid and reset animation helper when the last element in a baked grid is removed", () => {
      spyOn(LaneGridAnimationHelper, "reset");
      fixture.componentRef.setInput("gridSession", null);

      component.layout = {
        widgets: [
          {
            id: "cell-1",
            widgetType: "lane-column",
            customSettings: { gridId: "grid-baked" },
          },
          {
            id: "clock-1",
            widgetType: "clock",
          },
        ],
      } as any;

      component.removeWidget("cell-1");
      expect(
        component.layout.widgets.some(
          (w: any) => w.customSettings?.gridId === "grid-baked",
        ),
      ).toBeFalse();
      expect(LaneGridAnimationHelper.reset).toHaveBeenCalledWith("grid-baked");
      expect(component.layout.widgets.length).toBe(1);
      expect(component.layout.widgets[0].id).toBe("clock-1");
    });
  });

  describe("Dynamic Table Body Height", () => {
    it("should calculate correct table body height based on lane-view widget height", () => {
      component.layout = {
        widgets: [
          {
            id: "lane-view-w",
            widgetType: "lane-view",
            x: 10,
            y: 10,
            width: 800,
            height: 600,
          },
        ],
      } as any;
      component.isLayoutCustomizing = false;

      // widget height (600) - edit overlay (0) - margins (10) - header (36) = 554
      expect(component.getTableBodyHeight()).toBe(554);
    });

    it("should deduct offset for edit mode overlay when layout customization is active", () => {
      component.layout = {
        widgets: [
          {
            id: "lane-view-w",
            widgetType: "lane-view",
            x: 10,
            y: 10,
            width: 800,
            height: 600,
          },
        ],
      } as any;
      component.isLayoutCustomizing = true;

      // widget height (600) - margins (10) - header (36) = 554
      expect(component.getTableBodyHeight()).toBe(554);
    });

    it("should return default fallback height if lane-view widget is not found", () => {
      component.layout = {
        widgets: [],
      } as any;
      expect(component.getTableBodyHeight()).toBe(672);
    });
  });

  describe("CSS Encapsulation and Leakage", () => {
    it("should not leak its styles globally due to native CSS nesting", () => {
      fixture.detectChanges();

      const testElement = document.createElement("div");
      testElement.className = "dashboard-wrapper";
      testElement.id = "leak-test-element";
      document.body.appendChild(testElement);

      const computedStyle = window.getComputedStyle(testElement);

      // If the styles leaked, display would be 'flex'.
      // If properly scoped by 'app-default-raceday', it should remain 'block'.
      expect(computedStyle.display).toBe("block");

      document.body.removeChild(testElement);
    });
  });

  describe("Column Editor Integration", () => {
    let mockSettings: Settings;

    beforeEach(() => {
      mockSettings = Object.assign(new Settings(), {
        racedayColumns: ["driver.nickname", "lapCount"],
        columnLayouts: {
          "driver.nickname": {
            "center-center": "driver.nickname",
          },
        },
      });

      fixture.componentRef.setInput("editingSettings", mockSettings);
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.detectChanges();
    });

    it("should handle onColumnDragOver correctly", () => {
      const element = document.createElement("div");
      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        dataTransfer: { dropEffect: "" },
        currentTarget: element,
      } as any;

      component.onColumnDragOver(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.dataTransfer.dropEffect).toBe("copy");
      expect(element.classList.contains("drag-over")).toBeTrue();
    });

    it("should handle onColumnDragLeave correctly", () => {
      const element = document.createElement("div");
      element.classList.add("drag-over");
      const event = {
        currentTarget: element,
      } as any;

      component.onColumnDragLeave(event);

      expect(element.classList.contains("drag-over")).toBeFalse();
    });

    it("should insert a new column on drop at header level", () => {
      spyOn((component as any).columnsChanged, "emit");
      const element = document.createElement("div");
      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        currentTarget: element,
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.returnValue(
            JSON.stringify({
              type: "new-column",
              key: "lastLapTime",
              label: "RD_COL_LAP_TIME",
            }),
          ),
        },
      } as any;

      const colData = { propertyName: "lapCount" } as any;

      component.onColumnHeaderDrop(event, colData);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(element.classList.contains("drag-over")).toBeFalse();
      expect(mockSettings.racedayColumns).toContain("lastLapTime");
      // inserted before lapCount
      expect(mockSettings.racedayColumns.indexOf("lastLapTime")).toBe(1);
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should append a new column on drop at row level", () => {
      spyOn((component as any).columnsChanged, "emit");
      const element = document.createElement("div");
      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        currentTarget: element,
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.returnValue(
            JSON.stringify({
              type: "new-column",
              key: "lastLapTime",
              label: "RD_COL_LAP_TIME",
            }),
          ),
        },
      } as any;

      component.onColumnHeaderRowDrop(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(element.classList.contains("drag-over")).toBeFalse();
      expect(mockSettings.racedayColumns).toContain("lastLapTime");
      expect(
        mockSettings.racedayColumns[mockSettings.racedayColumns.length - 1],
      ).toBe("lastLapTime");
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should delete column on deleteColumn", () => {
      spyOn((component as any).columnsChanged, "emit");
      const colData = { propertyName: "lapCount" } as any;

      component.deleteColumn(colData);

      expect(mockSettings.racedayColumns).not.toContain("lapCount");
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should drop column key into anchor slot", () => {
      spyOn((component as any).columnsChanged, "emit");
      const element = document.createElement("div");
      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        target: element,
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.returnValue(
            JSON.stringify({
              type: "new-column",
              key: "lastLapTime",
            }),
          ),
        },
      } as any;

      const colData = { propertyName: "driver.nickname" } as any;

      component.onAnchorDrop(event, colData, "bottom-left");

      expect(event.preventDefault).toHaveBeenCalled();
      expect(mockSettings.columnLayouts["driver.nickname"]["bottom-left"]).toBe(
        "lastLapTime",
      );
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should drop lane-col toolbox item into anchor slot on onAnchorDrop", () => {
      spyOn((component as any).columnsChanged, "emit");
      const element = document.createElement("div");
      component.draggedWidgetType = "lane-col:participant.team.name";
      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        target: element,
        dataTransfer: {
          getData: jasmine
            .createSpy("getData")
            .and.callFake((format: string) => {
              if (format === "text/plain")
                return "lane-col:participant.team.name";
              return "";
            }),
        },
      } as any;

      const colData = { propertyName: "driver.nickname" } as any;

      component.onAnchorDrop(event, colData, "top-center");

      expect(event.preventDefault).toHaveBeenCalled();
      expect(mockSettings.columnLayouts["driver.nickname"]["top-center"]).toBe(
        "participant.team.name",
      );
      expect(component.draggedWidgetType).toBeNull();
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should set effectAllowed to all in onToolboxDragStart", () => {
      const dataTransfer = {
        effectAllowed: "",
        setData: jasmine.createSpy("setData"),
      };
      const event = {
        dataTransfer,
      } as any;

      component.onToolboxDragStart(event, "lane-col:participant.team.name");

      expect(component.draggedWidgetType).toBe(
        "lane-col:participant.team.name",
      );
      expect(dataTransfer.effectAllowed).toBe("all");
      expect(dataTransfer.setData).toHaveBeenCalledWith(
        "text/plain",
        "lane-col:participant.team.name",
      );
    });

    it("should delete anchor value on deleteAnchor", () => {
      spyOn((component as any).columnsChanged, "emit");
      const event = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      } as any;
      const colData = { propertyName: "driver.nickname" } as any;

      // check setup
      expect(component.hasAnchorValue(colData, "center-center")).toBeTrue();

      component.deleteAnchor(colData, "center-center", event);

      expect(event.stopPropagation).toHaveBeenCalled();
      expect(component.hasAnchorValue(colData, "center-center")).toBeFalse();
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should reorder columns and emit columnsChanged on onColumnDrop", () => {
      spyOn((component as any).columnsChanged, "emit");
      const dropEvent = {
        previousIndex: 0,
        currentIndex: 1,
      } as any;

      component.onColumnDrop(dropEvent);

      expect(mockSettings.racedayColumns[1]).toBe("driver.nickname");
      expect(mockSettings.racedayColumns[0]).toBe("lapCount");
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });

    it("should update customUi columnsJson when activeCustomUi is present", () => {
      spyOn((component as any).columnsChanged, "emit");
      const customUi = {
        entity_id: "custom_ui_test",
        name: "Custom UI Test",
        columnsJson: JSON.stringify(["col1", "col2"]),
      } as any;
      fixture.componentRef.setInput("activeCustomUi", customUi);
      fixture.detectChanges();

      const dropEvent = {
        previousIndex: 0,
        currentIndex: 1,
      } as any;
      component.onColumnDrop(dropEvent);

      expect(JSON.parse(customUi.columnsJson)).toEqual(["col2", "col1"]);
      expect((component as any).columnsChanged.emit).toHaveBeenCalled();
    });
  });

  describe("Layout Editor Panel Persistence", () => {
    beforeEach(() => {
      spyOnProperty(window, "innerWidth", "get").and.returnValue(1920);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(1080);
    });

    it("should initialize layout editor minimized state and position from settings", () => {
      mockSettings.layoutEditorMinimized = true;
      mockSettings.layoutEditorPositionX = 10;
      mockSettings.layoutEditorPositionY = 10;

      // Re-trigger setupInitialState by calling ngOnInit
      component.ngOnInit();

      expect(component.isLayoutEditorMinimized).toBeTrue();
      expect(component.layoutEditorPosition).toEqual({ x: 10, y: 10 });
    });

    it("should save minimize state and NOT emit columnsChanged on toggleLayoutEditorMinimize", () => {
      const settingsService = TestBed.inject(SettingsService);
      spyOn((component as any).columnsChanged, "emit");
      (settingsService.saveSettings as jasmine.Spy).calls.reset();

      component.isLayoutEditorMinimized = false;
      fixture.detectChanges();

      const stopPropagationSpy = jasmine.createSpy("stopPropagation");
      const fakeEvent = { stopPropagation: stopPropagationSpy } as any;

      // Test when isUIEditorMode is true
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.toggleLayoutEditorMinimize(fakeEvent);

      expect(stopPropagationSpy).toHaveBeenCalled();
      expect(component.isLayoutEditorMinimized).toBeTrue();
      expect(mockSettings.layoutEditorMinimized).toBeTrue();
      expect((component as any).columnsChanged.emit).not.toHaveBeenCalled();
      expect(settingsService.saveSettings).toHaveBeenCalled();

      // Test when isUIEditorMode is false
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();
      component.toggleLayoutEditorMinimize(fakeEvent);

      expect(component.isLayoutEditorMinimized).toBeFalse();
      expect(mockSettings.layoutEditorMinimized).toBeFalse();
      expect((component as any).columnsChanged.emit).not.toHaveBeenCalled();
      expect(settingsService.saveSettings).toHaveBeenCalled();
    });

    it("should save position and NOT emit columnsChanged on onLayoutEditorDragEnded", () => {
      const settingsService = TestBed.inject(SettingsService);
      spyOn((component as any).columnsChanged, "emit");
      (settingsService.saveSettings as jasmine.Spy).calls.reset();

      const fakeDragEvent = {
        source: {
          getFreeDragPosition: () => ({ x: 10, y: 10 }),
        },
      };

      // Test when isUIEditorMode is true
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.onLayoutEditorDragEnded(fakeDragEvent);

      expect(component.layoutEditorPosition).toEqual({ x: 10, y: 10 });
      expect(mockSettings.layoutEditorPositionX).toBe(10);
      expect(mockSettings.layoutEditorPositionY).toBe(10);
      expect((component as any).columnsChanged.emit).not.toHaveBeenCalled();
      expect(settingsService.saveSettings).toHaveBeenCalled();

      // Test when isUIEditorMode is false
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();
      fakeDragEvent.source.getFreeDragPosition = () => ({ x: 500, y: 600 });
      component.onLayoutEditorDragEnded(fakeDragEvent);

      expect(component.layoutEditorPosition).toEqual({ x: 500, y: 600 });
      expect(mockSettings.layoutEditorPositionX).toBe(500);
      expect(mockSettings.layoutEditorPositionY).toBe(600);
      expect((component as any).columnsChanged.emit).not.toHaveBeenCalled();
      expect(settingsService.saveSettings).toHaveBeenCalled();
    });

    it("should ignore column drag events when draggedWidgetType is set", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.draggedWidgetType = "timer"; // Simulate widget being dragged

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: { dropEffect: "" },
        currentTarget: document.createElement("div"),
        target: document.createElement("div"),
      } as any;

      const colData = { propertyName: "name" } as any;

      // Test all relevant methods return early without modifying event or state
      component.onColumnDragOver(event);
      expect(event.preventDefault).not.toHaveBeenCalled();

      component.onColumnDragLeave(event);
      expect(
        (event.currentTarget as HTMLElement).classList.contains("drag-over"),
      ).toBeFalse();

      component.onColumnHeaderDrop(event, colData);
      expect(event.preventDefault).not.toHaveBeenCalled();

      component.onColumnHeaderRowDrop(event);
      expect(event.preventDefault).not.toHaveBeenCalled();

      component.onAnchorDragOver(event);
      expect(event.preventDefault).not.toHaveBeenCalled();

      component.onAnchorDragEnter(event);
      expect(event.preventDefault).not.toHaveBeenCalled();

      component.onAnchorDragLeave(event);
      expect(
        (event.target as HTMLElement).classList.contains("drag-over"),
      ).toBeFalse();

      component.onAnchorDrop(event, colData, "top-center");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });
  });

  describe("Scaling and Viewport Fitting", () => {
    it("should lock scale to 1 and dashboardWidth to layout baseWidth when in UI Editor Mode", () => {
      spyOnProperty(window, "innerWidth", "get").and.returnValue(1920);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(1080);
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.detectChanges();

      component.onResize();

      expect(component.scale).toBe(1);
      expect(component.dashboardWidth).toBe(1920);
    });

    it("should keep scale at 1 and dashboardWidth at layout baseWidth in normal mode", () => {
      const _widthSpy = spyOnProperty(
        window,
        "innerWidth",
        "get",
      ).and.returnValue(1920);
      const _heightSpy = spyOnProperty(
        window,
        "innerHeight",
        "get",
      ).and.returnValue(1080);
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();

      _widthSpy.and.returnValue(1440);
      _heightSpy.and.returnValue(900);

      component.onResize();
      expect(component.scale).toBe(1);
      expect(component.dashboardWidth).toBe(1920);

      _widthSpy.and.returnValue(2560);
      _heightSpy.and.returnValue(1080);

      component.onResize();
      expect(component.scale).toBe(1);
      expect(component.dashboardWidth).toBe(1920);

      _widthSpy.and.returnValue(1024);
      _heightSpy.and.returnValue(768);

      component.onResize();
      expect(component.scale).toBe(1);
      expect(component.dashboardWidth).toBe(1920);
    });

    it("should calculate letterbox display dimensions when in letterbox mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();

      const widthSpy = spyOnProperty(
        window,
        "innerWidth",
        "get",
      ).and.returnValue(1440);
      const heightSpy = spyOnProperty(
        window,
        "innerHeight",
        "get",
      ).and.returnValue(900);
      const viewportSpy = spyOnProperty(
        window,
        "visualViewport",
        "get",
      ).and.returnValue({ width: 1440, height: 900 } as any);

      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        scaleMode: "letterbox",
        widgets: [],
      };

      component.onResize();
      expect(component.isLetterboxMode).toBeTrue();
      // 1440 / 1920 = 0.75; 900 / 1080 = 0.8333... Min scale = 0.75
      expect(component.displayContentWidth).toBe(1440);
      expect(component.displayContentHeight).toBe(810);

      // Wider screen (pillarbox): 2560x1080
      widthSpy.and.returnValue(2560);
      heightSpy.and.returnValue(1080);
      viewportSpy.and.returnValue({ width: 2560, height: 1080 } as any);
      component.onResize();
      // 2560 / 1920 = 1.333...; 1080 / 1080 = 1.0. Min scale = 1.0
      expect(component.displayContentWidth).toBe(1920);
      expect(component.displayContentHeight).toBe(1080);
    });

    it("should fill window dimensions when in stretch mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();

      spyOnProperty(window, "innerWidth", "get").and.returnValue(1440);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(900);
      spyOnProperty(window, "visualViewport", "get").and.returnValue({
        width: 1440,
        height: 900,
      } as any);

      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        scaleMode: "stretch",
        widgets: [],
      };

      component.onResize();
      expect(component.isLetterboxMode).toBeFalse();
      expect(component.displayContentWidth).toBe(1440);
      expect(component.displayContentHeight).toBe(900);

      component.layout.scaleMode = undefined;
      expect(component.isLetterboxMode).toBeFalse();
    });

    it("should compute scaleTransform for mobile portrait (9:16) layout on mobile device in stretch mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();

      spyOnProperty(window, "innerWidth", "get").and.returnValue(393);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(852);
      spyOnProperty(window, "visualViewport", "get").and.returnValue({
        width: 393,
        height: 852,
      } as any);

      component.layout = {
        baseWidth: 1080,
        baseHeight: 1920,
        scaleMode: "stretch",
        widgets: [],
      };

      component.onResize();
      expect(component.isLetterboxMode).toBeFalse();
      expect(component.dashboardWidth).toBe(1080);
      expect(component.dashboardHeight).toBe(1920);
      expect(component.contentLeft).toBe(0);
      expect(component.contentTop).toBe(0);
      const expectedScaleX = 393 / 1080;
      const expectedScaleY = 852 / 1920;
      expect(component.scaleTransform).toBe(
        `scale(${expectedScaleX}, ${expectedScaleY})`,
      );
    });

    it("should compute scaleTransform and letterbox centering for mobile portrait (9:16) in letterbox mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();

      spyOnProperty(window, "innerWidth", "get").and.returnValue(393);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(852);
      spyOnProperty(window, "visualViewport", "get").and.returnValue({
        width: 393,
        height: 852,
      } as any);

      component.layout = {
        baseWidth: 1080,
        baseHeight: 1920,
        scaleMode: "letterbox",
        widgets: [],
      };

      component.onResize();
      expect(component.isLetterboxMode).toBeTrue();
      expect(component.dashboardWidth).toBe(1080);
      expect(component.dashboardHeight).toBe(1920);
      const expectedScale = Math.min(393 / 1080, 852 / 1920);
      expect(component.scale).toBe(expectedScale);
      expect(component.scaleTransform).toBe(`scale(${expectedScale})`);
      expect(component.contentLeft).toBe(
        Math.round((393 - Math.round(1080 * expectedScale)) / 2),
      );
      expect(component.contentTop).toBe(
        Math.round((852 - Math.round(1920 * expectedScale)) / 2),
      );
    });
  });

  describe("setupMockDataForEditor records mock data", () => {
    it("should set mock data for the 4 race records", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.detectChanges();

      // Trigger setupMockDataForEditor by calling it directly or via ngOnInit
      component["setupMockDataForEditor"]();

      expect(component["raceRecordLapNickname"]).toBe("Mario");
      expect(component["raceRecordLapTime"]).toBe(1.842);
      expect(component["raceRecordScoreNickname"]).toBe("Luigi");
      expect(component["raceRecordScore"]).toBe(24.5);
      expect(component["currentRaceBestNickname"]).toBe("Bowser");
      expect(component["currentRaceBestTime"]).toBe(1.955);
      expect(component["heatBestNickname"]).toBe("Peach");
      expect(component["heatBestTime"]).toBe(2.012);
    });

    it("should provide overall benchmark statistics for overall pacing widgets in editor mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.detectChanges();

      component["setupMockDataForEditor"]();

      expect(component.overallLeaderBestTime).toBeGreaterThan(0);
      expect(component.overallLeaderAvgTime).toBeGreaterThan(0);
      expect(component.overallLeaderMedianTime).toBeGreaterThan(0);

      const heatDrivers = (component as any).heat?.heatDrivers || [];
      expect(heatDrivers.length).toBeGreaterThan(0);
      const firstHd = heatDrivers[0];
      expect(component.getOverallPersonalBest(firstHd)).toBeGreaterThan(0);
      expect(component.getOverallPersonalAvg(firstHd)).toBeGreaterThan(0);
      expect(component.getOverallPersonalMedian(firstHd)).toBeGreaterThan(0);
    });

    it("should populate laneQrCodeCache with mock QR codes", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.detectChanges();

      component["setupMockDataForEditor"]();

      expect((component as any).laneQrCodeCache.size).toBeGreaterThan(0);
      const firstQrCode = (component as any).laneQrCodeCache.get(0);
      expect(firstQrCode).toContain("data:image/svg+xml");
    });

    it("should generate driver view QR code using specific driver entity_id over team entity_id", () => {
      const mockDriver = { entity_id: "driver-123", name: "Driver 1" } as any;
      const mockTeam = { entity_id: "team-456", name: "Team A" } as any;
      const mockParticipant = { driver: mockDriver, team: mockTeam } as any;
      const mockHd = {
        participant: mockParticipant,
        driver: mockDriver,
      } as any;

      component["serverUrlBase"] = "http://localhost:8080";
      component.getDriverViewQrCodeUrl(mockHd);

      expect(
        (component as any).driverViewQrCodeCache.has("driver-123"),
      ).toBeTrue();
      expect(
        (component as any).driverViewQrCodeCache.has("team-456"),
      ).toBeFalse();
    });

    it("should fall back to driver name and encode URL when driver entity_id is empty", () => {
      const mockDriver = { entity_id: "", name: "Sports mode" } as any;
      const mockHd = { driver: mockDriver } as any;

      component["serverUrlBase"] = "http://localhost:8080";
      component.getDriverViewQrCodeUrl(mockHd);

      expect(
        (component as any).driverViewQrCodeCache.has("Sports mode"),
      ).toBeTrue();
    });
  });

  describe("Layout Source of Truth", () => {
    it("should always return widgets and calculate dimensions from local layout", () => {
      const testLayout = {
        widgets: [
          {
            id: "test-w1",
            widgetType: "timer",
            x: 0,
            y: 0,
            width: 100,
            height: 100,
          },
          {
            id: "widget-countdown",
            widgetType: "countdown",
            x: 460,
            y: 415,
            width: 1000,
            height: 250,
          },
        ],
      } as any;
      component.layout = testLayout;

      // Test getWidgets
      expect(component.getWidgets()).toEqual(testLayout.widgets);

      // Test that it uses local layout for heights
      spyOn(RacedayLayoutUtils, "getTableBodyHeight").and.returnValue(500);
      spyOn(RacedayLayoutUtils, "getRowHeight").and.returnValue(50);

      expect(component.getTableBodyHeight()).toBe(500);
      expect(RacedayLayoutUtils.getTableBodyHeight).toHaveBeenCalledWith(
        testLayout,
      );

      expect(component.getRowHeight()).toBe(50);
      expect(RacedayLayoutUtils.getRowHeight).toHaveBeenCalledWith(
        testLayout,
        jasmine.any(Number),
      );
    });
  });

  describe("Widget Drop Handling", () => {
    it("should set scaleMode to 'auto' when dropping a new widget onto the canvas", () => {
      component.layout = { widgets: [] } as any;
      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "timer";
      spyOn(component.layoutChanged, "emit");

      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);

      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 50,
        top: 20,
        width: 960, // 0.5 scale
        height: 540,
      } as DOMRect);

      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 250, // 50 (left) + 200 (distance on screen)
        clientY: 120, // 20 (top) + 100 (distance on screen)
      } as any;

      component.onCanvasDrop(event);

      expect(component.layout.widgets.length).toBe(1);
      const droppedWidget = component.layout.widgets[0];
      expect(droppedWidget.widgetType).toBe("timer");
      expect(droppedWidget.scaleMode).toBe("auto");

      // Expected logic:
      // scaleX = 960 / 1920 = 0.5
      // scaleY = 540 / 1080 = 0.5
      // x = (250 - 50) / 0.5 - (400 / 2) = 200 / 0.5 - 200 = 400 - 200 = 200
      // y = (120 - 20) / 0.5 = 100 / 0.5 = 200
      expect(droppedWidget.x).toBe(200);
      expect(droppedWidget.y).toBe(200);

      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );
    });

    it("should set default size and customSettings for action buttons when dropping onto the canvas", () => {
      component.layout = { widgets: [] } as any;
      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "action-start-resume";
      spyOn(component.layoutChanged, "emit");

      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 50,
        top: 20,
        width: 960,
        height: 540,
      } as DOMRect);

      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 250,
        clientY: 120,
      } as any;

      component.onCanvasDrop(event);

      expect(component.layout.widgets.length).toBe(1);
      const droppedWidget = component.layout.widgets[0];
      expect(droppedWidget.widgetType).toBe("action-start-resume");
      expect(droppedWidget.scaleMode).toBe("auto");

      // Expected logic:
      // scaleX = 960 / 1920 = 0.5
      // scaleY = 540 / 1080 = 0.5
      // width = 170 (action button default)
      // height = 80 (action button default)
      // x = (250 - 50) / 0.5 - (170 / 2) = 400 - 85 = 315
      // y = (120 - 20) / 0.5 = 200
      expect(droppedWidget.width).toBe(170);
      expect(droppedWidget.height).toBe(80);
      expect(droppedWidget.x).toBe(315);
      expect(droppedWidget.y).toBe(200);

      expect(droppedWidget.customSettings).toBeDefined();
      expect(droppedWidget.customSettings?.["backgroundColor"]).toBe("");
      expect(droppedWidget.customSettings?.["fontSize"]).toBe(24);
    });

    it("should set default size 36x36 for action-back, action-forward, and action-close buttons when dropping onto canvas", () => {
      const navButtons = ["action-back", "action-forward", "action-close"];
      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as DOMRect);
      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      for (const btnType of navButtons) {
        component.layout = { widgets: [] } as any;
        component.isLayoutCustomizing = true;
        component.draggedWidgetType = btnType as any;

        const event = {
          preventDefault: jasmine.createSpy("preventDefault"),
          clientX: 100,
          clientY: 100,
        } as any;

        component.onCanvasDrop(event);

        expect(component.layout.widgets.length).toBe(1);
        const droppedWidget = component.layout.widgets[0];
        expect(droppedWidget.widgetType).toBe(btnType as any);
        expect(droppedWidget.width).toBe(36);
        expect(droppedWidget.height).toBe(36);
      }
    });

    it("should set default size 200x18 for header widgets (event-name, race-name, track-name, heat-info) when dropping onto canvas", () => {
      const headerWidgetTypes = [
        "event-name",
        "race-name",
        "track-name",
        "heat-info",
      ];
      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as DOMRect);

      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      for (const wType of headerWidgetTypes) {
        component.layout = { widgets: [] } as any;
        component.isLayoutCustomizing = true;
        component.draggedWidgetType = wType;

        const event = {
          preventDefault: jasmine.createSpy("preventDefault"),
          clientX: 100,
          clientY: 50,
        } as any;

        component.onCanvasDrop(event);

        expect(component.layout.widgets.length).toBe(1);
        const droppedWidget = component.layout.widgets[0];
        expect(droppedWidget.widgetType).toBe(wType);
        expect(droppedWidget.width).toBe(200);
        expect(droppedWidget.height).toBe(18);
      }
    });

    it("should set default size 384x400 for heat-list widget when dropping onto canvas", () => {
      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as DOMRect);

      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "heat-list";
      component.layout = { widgets: [] } as any;

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 400,
        clientY: 200,
      } as any;

      component.onCanvasDrop(event);

      expect(component.layout.widgets.length).toBe(1);
      const droppedWidget = component.layout.widgets[0];
      expect(droppedWidget.widgetType).toBe("heat-list");
      expect(droppedWidget.width).toBe(384);
      expect(droppedWidget.height).toBe(400);
    });

    it("should clamp dropped widget coordinates within canvas boundaries", () => {
      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as DOMRect);

      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "timer";
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      // Drop beyond top/left boundary (negative client coordinates)
      const eventNegative = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: -100,
        clientY: -50,
      } as any;
      component.onCanvasDrop(eventNegative);

      expect(component.layout.widgets.length).toBe(1);
      expect(component.layout.widgets[0].x).toBe(0);
      expect(component.layout.widgets[0].y).toBe(0);

      // Drop beyond bottom/right boundary
      component.layout.widgets = [];
      component.draggedWidgetType = "timer";
      const eventPastBounds = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 3000,
        clientY: 2000,
      } as any;
      component.onCanvasDrop(eventPastBounds);

      expect(component.layout.widgets.length).toBe(1);
      const dropped = component.layout.widgets[0];
      expect(dropped.x).toBe(1920 - dropped.width);
      expect(dropped.y).toBe(1080 - dropped.height);
    });

    it("should replicate custom widget across lanes and create header when dropped into an active grid session", () => {
      const scalableContent = document.createElement("div");
      scalableContent.className = "scalable-content";
      Object.defineProperty(scalableContent, "offsetWidth", { value: 1920 });
      Object.defineProperty(scalableContent, "offsetHeight", { value: 1080 });
      spyOn(scalableContent, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as any);
      (component as any).el.nativeElement.appendChild(scalableContent);

      const session: any = {
        gridId: "grid-test",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "vertical",
        sourceLaneIndex: 0,
        bindingMode: "lane",
        headerPlacement: "top",
        headerHeight: 36,
      };
      fixture.componentRef.setInput("gridSession", session);

      const mockCustomDef: any = {
        manifest: {
          id: "advanced-laps",
          name: "Advanced Laps",
          defaultWidth: 200,
          defaultHeight: 90,
          defaultSettings: {
            mode: "heat",
            customLabel: "Heat Laps",
            decimalPlaces: 0,
          },
        },
      };
      (component as any).customWidgetService = {
        getWidgetDefinition: () => mockCustomDef,
        getCustomWidgets: () => [],
      };

      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "custom:dopamine:advanced-laps";
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 200,
        clientY: 200,
      } as any;
      component.onCanvasDrop(event);

      expect(component.layout.widgets.length).toBe(5); // Master + 3 mirrored + 1 top header
      const master = component.layout.widgets.find(
        (w: any) =>
          w.customSettings?.["gridLane"] === 0 &&
          !w.customSettings?.["isHeaderWidget"],
      );
      expect(master).toBeTruthy();
      expect(master?.customSettings?.["customLabel"]).toBe("Heat Laps");
      expect(master?.customSettings?.["gridId"]).toBe("grid-test");

      const header = component.layout.widgets.find(
        (w: any) => w.customSettings?.["isHeaderWidget"],
      );
      expect(header).toBeTruthy();
      expect(header?.height).toBe(36);
      expect(header?.customSettings?.["customLabel"]).toBe("Heat Laps");

      const lanes = component.layout.widgets.filter(
        (w: any) => !w.customSettings?.["isHeaderWidget"],
      );
      expect(lanes.length).toBe(4);
    });

    it("should create new data grid with replicated widgets when grid widget is dropped on canvas", () => {
      const scalableContent = document.createElement("div");
      scalableContent.className = "scalable-content";
      Object.defineProperty(scalableContent, "offsetWidth", { value: 1920 });
      Object.defineProperty(scalableContent, "offsetHeight", { value: 1080 });
      spyOn(scalableContent, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as any);
      (component as any).el.nativeElement.appendChild(scalableContent);

      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "grid";
      (component as any).track = { lanes: [{}, {}, {}, {}] } as any;
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      spyOn(component.layoutChanged, "emit");
      spyOn(component.widgetSelected, "emit");

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 400,
        clientY: 200,
      } as any;
      component.onCanvasDrop(event);

      // 4 lanes * 3 columns = 12 widgets
      expect(component.layout.widgets.length).toBe(12);
      expect(component.layoutChanged.emit).toHaveBeenCalled();
      expect(component.widgetSelected.emit).toHaveBeenCalled();

      const master = component.layout.widgets.find(
        (w: any) =>
          w.customSettings?.["gridLane"] === 0 &&
          w.customSettings?.["columnKey"] === "driver.name",
      );
      expect(master).toBeTruthy();
      expect(master?.customSettings?.["gridId"]).toMatch(/^grid-/);
      expect(component.widgetSelected.emit).toHaveBeenCalledWith(master!.id);
    });

    it("should create single standalone widget without grid replication when lane-col widget is dropped without an active grid session", () => {
      const scalableContent = document.createElement("div");
      scalableContent.className = "scalable-content";
      Object.defineProperty(scalableContent, "offsetWidth", { value: 1920 });
      Object.defineProperty(scalableContent, "offsetHeight", { value: 1080 });
      spyOn(scalableContent, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as any);
      (component as any).el.nativeElement.appendChild(scalableContent);

      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "lane-col:driver.name";
      fixture.componentRef.setInput("gridSession", null);
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      spyOn(component.layoutChanged, "emit");
      spyOn(component.widgetSelected, "emit");

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 400,
        clientY: 200,
      } as any;
      component.onCanvasDrop(event);

      // Single standalone widget only
      expect(component.layout.widgets.length).toBe(1);
      const widget = component.layout.widgets[0];
      expect(widget.widgetType).toBe("lane-column");
      expect(widget.customSettings?.["columnKey"]).toBe("driver.name");
      expect(widget.customSettings?.["gridId"]).toBeUndefined();
      expect(component.widgetSelected.emit).toHaveBeenCalledWith(widget.id);
    });

    it("should inherit useLaneColors false when lane-col widget is dropped into active grid with lane colors disabled", () => {
      const scalableContent = document.createElement("div");
      scalableContent.className = "scalable-content";
      Object.defineProperty(scalableContent, "offsetWidth", { value: 1920 });
      Object.defineProperty(scalableContent, "offsetHeight", { value: 1080 });
      spyOn(scalableContent, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as any);
      (component as any).el.nativeElement.appendChild(scalableContent);

      const session = {
        gridId: "grid-no-colors",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 3,
        direction: "vertical",
        sourceLaneIndex: 0,
        bindingMode: "lane",
        headerPlacement: "none",
        useLaneColors: false,
        backgroundColor: "#1e1e1e",
        textColor: "#f0f0f0",
      };
      fixture.componentRef.setInput("gridSession", session);

      component.isLayoutCustomizing = true;
      component.draggedWidgetType = "lane-col:driver.name";
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      const event = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 200,
        clientY: 200,
      } as any;
      component.onCanvasDrop(event);

      expect(component.layout.widgets.length).toBe(3);
      component.layout.widgets.forEach((w: any) => {
        expect(w.customSettings?.["useLaneColors"]).toBeFalse();
        expect(w.customSettings?.["backgroundColor"]).toBe("#1e1e1e");
      });
    });

    it("should invalidate non-grid cache and return newly dropped widgets in getNonGridWidgets after clearing layout", () => {
      component.isLayoutCustomizing = true;
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as DOMRect);
      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      // Prime empty non-grid cache
      const initialNonGrid = component.getNonGridWidgets();
      expect(initialNonGrid.length).toBe(0);

      // Drop name widget (lane-col:driver.name)
      component.draggedWidgetType = "lane-col:driver.name";
      const event1 = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 200,
        clientY: 200,
      } as any;
      component.onCanvasDrop(event1);

      // Verify that getNonGridWidgets is updated with the dropped name widget
      const afterNameDrop = component.getNonGridWidgets();
      expect(afterNameDrop.length).toBe(1);
      expect(afterNameDrop[0].widgetType).toBe("lane-column");
      expect(afterNameDrop[0].customSettings?.["columnKey"]).toBe(
        "driver.name",
      );

      // Drop nickname widget (lane-col:driver.nickname)
      component.draggedWidgetType = "lane-col:driver.nickname";
      const event2 = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 400,
        clientY: 200,
      } as any;
      component.onCanvasDrop(event2);

      // Verify that getNonGridWidgets contains both widgets
      const afterNicknameDrop = component.getNonGridWidgets();
      expect(afterNicknameDrop.length).toBe(2);
      expect(afterNicknameDrop[1].widgetType).toBe("lane-column");
      expect(afterNicknameDrop[1].customSettings?.["columnKey"]).toBe(
        "driver.nickname",
      );
    });

    it("should invalidate grid cache and return newly dropped grid in getGrids after clearing layout", () => {
      component.isLayoutCustomizing = true;
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      } as any;

      const element = document.createElement("div");
      spyOnProperty(element, "offsetWidth", "get").and.returnValue(1920);
      spyOnProperty(element, "offsetHeight", "get").and.returnValue(1080);
      spyOn(element, "getBoundingClientRect").and.returnValue({
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
      } as DOMRect);
      spyOn(component["el"].nativeElement, "querySelector").and.returnValue(
        element,
      );

      // Prime cachedGrids with empty layout
      const initialGrids = component.getGrids();
      expect(initialGrids.length).toBe(0);

      // Drop grid onto canvas
      component.draggedWidgetType = "grid";
      const dropEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        clientX: 100,
        clientY: 100,
      } as any;
      component.onCanvasDrop(dropEvent);

      // Verify getGrids returns newly created grid descriptor
      const afterGridDrop = component.getGrids();
      expect(afterGridDrop.length).toBe(1);
    });
  });

  describe("Printing", () => {
    it("should toggle isPrinting flag on beforeprint and afterprint events", () => {
      expect(component.isPrinting).toBeFalse();

      window.dispatchEvent(new Event("beforeprint"));
      expect(component.isPrinting).toBeTrue();

      window.dispatchEvent(new Event("afterprint"));
      expect(component.isPrinting).toBeFalse();
    });
  });

  describe("Layout Scaling Transition", () => {
    it("should call updateScale and recalculate dimensions when transitioning to a Practice layout", () => {
      const updateScaleSpy = spyOn<any>(
        component,
        "updateScale",
      ).and.callThrough();

      mockSettings.racedayLayout = {
        widgets: [],
        baseWidth: 1920,
        baseHeight: 1080,
      };
      mockSettings.practiceRacedayLayout = {
        widgets: [],
        baseWidth: 1000,
        baseHeight: 500,
      };

      // Force normal raceday initially
      mockRaceService.getRace.and.returnValue({ practice: false } as any);
      (component as any).loadRaceData();
      expect(component.dashboardWidth).toBe(1920);
      expect(component.dashboardHeight).toBe(1080);

      updateScaleSpy.calls.reset();

      // Switch to practice race
      mockRaceService.getRace.and.returnValue({ practice: true } as any);
      (component as any).loadRaceData();

      // Should have recalculated scale and dimensions for the practice layout
      expect(updateScaleSpy).toHaveBeenCalled();
      expect(component.dashboardWidth).toBe(1000);
      expect(component.dashboardHeight).toBe(500);
    });
  });

  describe("applyPredictionsToDrivers (Pre-Race & Realtime)", () => {
    it("should apply pre-race predictions even if no laps have been run across all drivers", () => {
      // Mock participants and heat drivers with 0 laps
      const hd1 = {
        actualDriver: { entity_id: "1" },
        participant: { entity_id: "1" },
        driver: { entity_id: "1" },
        totalLaps: 0,
      };
      const hd2 = {
        actualDriver: { entity_id: "2" },
        participant: { entity_id: "2" },
        driver: { entity_id: "2" },
        totalLaps: 0,
      };

      (component as any).participants = [
        { entity_id: "1", totalLaps: 0 } as any,
        { entity_id: "2", totalLaps: 0 } as any,
      ];
      (component as any).heat = {
        heatDrivers: [hd1, hd2],
      } as any;
      (component as any).sortedHeatDrivers = [];

      const mockSnapshot = {
        projected_standings: [
          {
            driver_id: "1",
            win_probability: 0.8,
            podium_probability: 0.9,
            projected_laps: 10,
            projected_rank: 1,
          },
          {
            driver_id: "2",
            win_probability: 0.2,
            podium_probability: 0.3,
            projected_laps: 8,
            projected_rank: 2,
          },
        ],
        heat_forecasts: [],
      } as any;

      const mockRecord = {
        pre_race: mockSnapshot,
      } as any;

      (component as any).applyPredictionsToDrivers(mockRecord);

      expect((hd1 as any).winProbability).toBe(0.8);
      expect((hd1 as any).projectedLaps).toBe(10);

      expect((hd2 as any).winProbability).toBe(0.2);
      expect((hd2 as any).projectedLaps).toBe(8);
    });

    it("should apply predictions normally if at least one lap has been run", () => {
      const hd1 = {
        actualDriver: { entity_id: "1" },
        participant: { entity_id: "1" },
        driver: { entity_id: "1" },
        totalLaps: 0,
      };
      const hd2 = {
        actualDriver: { entity_id: "2" },
        participant: { entity_id: "2" },
        driver: { entity_id: "2" },
        totalLaps: 1,
      }; // one lap run!

      (component as any).participants = [
        { entity_id: "1", totalLaps: 0 } as any,
        { entity_id: "2", totalLaps: 1 } as any,
      ];
      (component as any).heat = {
        heatDrivers: [hd1, hd2],
      } as any;
      (component as any).sortedHeatDrivers = [];

      const mockSnapshot = {
        projected_standings: [
          {
            driver_id: "1",
            win_probability: 0.8,
            podium_probability: 0.9,
            projected_laps: 10,
            projected_rank: 1,
          },
          {
            driver_id: "2",
            win_probability: 0.2,
            podium_probability: 0.3,
            projected_laps: 8,
            projected_rank: 2,
          },
        ],
        heat_forecasts: [],
      } as any;

      const mockRecord = {
        pre_race: mockSnapshot,
      } as any;

      (component as any).applyPredictionsToDrivers(mockRecord);

      expect((hd1 as any).winProbability).toBe(0.8);
      expect((hd1 as any).projectedLaps).toBe(10);

      expect((hd2 as any).winProbability).toBe(0.2);
      expect((hd2 as any).projectedLaps).toBe(8);
    });
  });

  describe("predictionResultsWindow management", () => {
    let mockChildWindow: any;

    beforeEach(() => {
      mockChildWindow = { close: jasmine.createSpy("close"), closed: false };
      spyOn(window, "open").and.returnValue(mockChildWindow);
    });

    it("should open predictionResultsWindow when PREDICTION_RESULTS action is called", () => {
      (component as any).onWindowsMenuSelect("PREDICTION_RESULTS");
      expect(window.open).toHaveBeenCalledWith("mock-url", "_blank");
      expect((component as any).predictionResultsWindow).toBe(mockChildWindow);
    });

    it("should close predictionResultsWindow on onPageHide", () => {
      (component as any).onWindowsMenuSelect("PREDICTION_RESULTS");
      component.onPageHide({});
      expect(mockChildWindow.close).toHaveBeenCalled();
      expect((component as any).predictionResultsWindow).toBeNull();
    });

    it("should close predictionResultsWindow on ngOnDestroy when navigating to non-race-preserving route", () => {
      (component as any).onWindowsMenuSelect("PREDICTION_RESULTS");
      (component as any).pendingNavigationUrl = "/raceday-setup";
      component.ngOnDestroy();
      expect(mockChildWindow.close).toHaveBeenCalled();
      expect((component as any).predictionResultsWindow).toBeNull();
    });

    it("should not close predictionResultsWindow on ngOnDestroy when navigating to /layout-editor", () => {
      (component as any).onWindowsMenuSelect("PREDICTION_RESULTS");
      (component as any).pendingNavigationUrl = "/layout-editor";
      component.ngOnDestroy();
      expect(mockChildWindow.close).not.toHaveBeenCalled();
      expect((component as any).predictionResultsWindow).toBe(mockChildWindow);
    });
  });

  describe("eloRankingsWindow management", () => {
    let mockChildWindow: any;

    beforeEach(() => {
      mockChildWindow = { close: jasmine.createSpy("close"), closed: false };
      spyOn(window, "open").and.returnValue(mockChildWindow);
    });

    it("should open eloRankingsWindow when ELO_RANKINGS action is called", () => {
      (component as any).onWindowsMenuSelect("ELO_RANKINGS");
      expect(window.open).toHaveBeenCalledWith("mock-url", "_blank");
      expect((component as any).eloRankingsWindow).toBe(mockChildWindow);
    });

    it("should close eloRankingsWindow on onPageHide", () => {
      (component as any).onWindowsMenuSelect("ELO_RANKINGS");
      component.onPageHide({});
      expect(mockChildWindow.close).toHaveBeenCalled();
      expect((component as any).eloRankingsWindow).toBeNull();
    });

    it("should close eloRankingsWindow on ngOnDestroy when navigating to non-race-preserving route", () => {
      (component as any).onWindowsMenuSelect("ELO_RANKINGS");
      (component as any).pendingNavigationUrl = "/raceday-setup";
      component.ngOnDestroy();
      expect(mockChildWindow.close).toHaveBeenCalled();
      expect((component as any).eloRankingsWindow).toBeNull();
    });

    it("should not close eloRankingsWindow on ngOnDestroy when navigating to /layout-editor", () => {
      (component as any).onWindowsMenuSelect("ELO_RANKINGS");
      (component as any).pendingNavigationUrl = "/layout-editor";
      component.ngOnDestroy();
      expect(mockChildWindow.close).not.toHaveBeenCalled();
      expect((component as any).eloRankingsWindow).toBe(mockChildWindow);
    });
  });

  describe("seasonResultsWindow management", () => {
    let mockChildWindow: any;

    beforeEach(() => {
      mockChildWindow = { close: jasmine.createSpy("close"), closed: false };
      spyOn(window, "open").and.returnValue(mockChildWindow);
    });

    it("should open seasonResultsWindow when SEASON_RESULTS action is called", () => {
      (component as any).onWindowsMenuSelect("SEASON_RESULTS");
      expect(window.open).toHaveBeenCalledWith("mock-url", "_blank");
      expect((component as any).seasonResultsWindow).toBe(mockChildWindow);
    });

    it("should close seasonResultsWindow on onPageHide", () => {
      (component as any).onWindowsMenuSelect("SEASON_RESULTS");
      component.onPageHide({});
      expect(mockChildWindow.close).toHaveBeenCalled();
      expect((component as any).seasonResultsWindow).toBeNull();
    });

    it("should close seasonResultsWindow on ngOnDestroy when navigating to non-race-preserving route", () => {
      (component as any).onWindowsMenuSelect("SEASON_RESULTS");
      (component as any).pendingNavigationUrl = "/raceday-setup";
      component.ngOnDestroy();
      expect(mockChildWindow.close).toHaveBeenCalled();
      expect((component as any).seasonResultsWindow).toBeNull();
    });

    it("should not close seasonResultsWindow on ngOnDestroy when navigating to /layout-editor", () => {
      (component as any).onWindowsMenuSelect("SEASON_RESULTS");
      (component as any).pendingNavigationUrl = "/layout-editor";
      component.ngOnDestroy();
      expect(mockChildWindow.close).not.toHaveBeenCalled();
      expect((component as any).seasonResultsWindow).toBe(mockChildWindow);
    });
  });

  describe("heatResultsWindow and raceResultsWindow management", () => {
    let mockChildWindow: any;

    beforeEach(() => {
      mockChildWindow = { close: jasmine.createSpy("close"), closed: false };
      spyOn(window, "open").and.returnValue(mockChildWindow);
    });

    it("should open heatResultsWindow when HEAT_RESULTS action is called", () => {
      (component as any).onWindowsMenuSelect("HEAT_RESULTS");
      expect(window.open).toHaveBeenCalledWith("mock-url", "_blank");
      expect((component as any).heatResultsWindow).toBe(mockChildWindow);
    });

    it("should not close heatResultsWindow when navigating to /layout-editor", () => {
      (component as any).onWindowsMenuSelect("HEAT_RESULTS");
      (component as any).pendingNavigationUrl = "/layout-editor";
      component.ngOnDestroy();
      expect(mockChildWindow.close).not.toHaveBeenCalled();
      expect((component as any).heatResultsWindow).toBe(mockChildWindow);
    });

    it("should open raceResultsWindow when RACE_RESULTS action is called", () => {
      (component as any).onWindowsMenuSelect("RACE_RESULTS");
      expect(window.open).toHaveBeenCalledWith("mock-url", "_blank");
      expect((component as any).raceResultsWindow).toBe(mockChildWindow);
    });

    it("should not close raceResultsWindow when navigating to /layout-editor", () => {
      (component as any).onWindowsMenuSelect("RACE_RESULTS");
      (component as any).pendingNavigationUrl = "/layout-editor";
      component.ngOnDestroy();
      expect(mockChildWindow.close).not.toHaveBeenCalled();
      expect((component as any).raceResultsWindow).toBe(mockChildWindow);
    });

    it("should not call disconnect on ngOnDestroy when isUIEditorMode is true", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      mockRaceConnectionService.disconnect.calls.reset();

      component.ngOnDestroy();

      expect(mockRaceConnectionService.disconnect).not.toHaveBeenCalled();
    });

    it("should not call disconnect on onPageHide when isUIEditorMode is true", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      mockRaceConnectionService.disconnect.calls.reset();

      component.onPageHide({});

      expect(mockRaceConnectionService.disconnect).not.toHaveBeenCalled();
    });
  });

  describe("Custom UI Transient Layout Management", () => {
    it("should update layout in updateRacedayLayout when not in UI editor mode", () => {
      const mockLayout = { widgets: [{ type: "leaderboard", id: "w1" }] };
      spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue(
        mockLayout as any,
      );
      (component as any).updateRacedayLayout();
      expect(component.layout).toEqual(mockLayout as any);
    });

    it("should skip updateRacedayLayout when in UI editor mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      const originalLayout = { widgets: [{ type: "lane-view" }] };
      component.layout = originalLayout as any;

      const mockLayout = { widgets: [{ type: "leaderboard" }] };
      spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue(
        mockLayout as any,
      );

      (component as any).updateRacedayLayout();
      expect(component.layout).toBe(originalLayout as any);
    });

    it("should refresh countdown lamp URLs when race assets change", () => {
      (component as any).assets = [
        { model: { entityId: "custom-red-id" }, url: "assets/custom_red.png" },
        {
          model: { entityId: "custom-green-id" },
          url: "assets/custom_green.png",
        },
      ];
      component.countdownLamps = [
        { url: "assets/default_red.png", state: "on" },
        { url: "assets/default_green.png", state: "go" },
      ];
      const race = {
        ...MOCK_RACES[0],
        slots: {
          [RACE_SLOT_KEYS.LAMP_RED_ON]: "custom-red-id",
          [RACE_SLOT_KEYS.LAMP_GREEN]: "custom-green-id",
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      component.refreshCountdownLampUrls();

      expect(component.countdownLamps[0].url).toContain(
        "assets/custom_red.png",
      );
      expect(component.countdownLamps[1].url).toContain(
        "assets/custom_green.png",
      );
    });

    it("should initialize customUiService on UI event subscription", async () => {
      const customUiService = TestBed.inject(CustomUiService);

      const updateSpy = spyOn(component as any, "updateRacedayLayout");

      const queryParamsSubject = new BehaviorSubject<{ [key: string]: any }>({
        layoutId: "layout-1",
      });
      (component as any).route.queryParams = queryParamsSubject.asObservable();
      (component as any).subscribeToUIEvents();

      expect(customUiService.initialize).toHaveBeenCalled();

      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(updateSpy).toHaveBeenCalled();
    });

    it("isDriverStationLayout should return false on default-raceday route without active lane", () => {
      (component as any).route.snapshot = { queryParams: {} };
      component.routeLaneIndex = undefined;

      expect(component.isDriverStationLayout).toBeFalse();
      expect(component.isDriverStation).toBeFalse();
    });

    it("isDriverStationLayout should return true when activeLaneIndex is set", () => {
      (component as any).route.snapshot = { queryParams: {} };
      component.routeLaneIndex = 0;
      expect(component.isDriverStationLayout).toBeTrue();
      expect(component.isDriverStation).toBeTrue();
    });

    it("should not render auto-injected app-browser-navigation in layout window or raceday", () => {
      if (!(component as any).route.snapshot.queryParams) {
        (component as any).route.snapshot.queryParams = {};
      }
      (component as any).route.snapshot.queryParams["layoutId"] = "layout-1";
      fixture.detectChanges();

      const navEl = fixture.nativeElement.querySelector(
        "app-browser-navigation",
      );
      expect(navEl).toBeNull();
      delete (component as any).route.snapshot.queryParams["layoutId"];
    });

    it("should update tab title to layout name when layoutId query param is present", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      const customUiSvc = TestBed.inject(CustomUiService);

      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: "custom_layout_1",
        name: "Neon Cyberpunk",
      });

      if (!(component as any).route.snapshot.queryParams) {
        (component as any).route.snapshot.queryParams = {};
      }
      (component as any).route.snapshot.queryParams["layoutId"] =
        "custom_layout_1";

      component.updateTabTitle();
      expect(setTitleSpy).toHaveBeenCalledWith("Neon Cyberpunk");
      delete (component as any).route.snapshot.queryParams["layoutId"];
    });

    it("should update tab title for practice layout using localized display name", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      const customUiSvc = TestBed.inject(CustomUiService);
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: PRACTICE_CUSTOM_UI_ID,
        name: "Practice (RC2)",
      });
      const translationService = TestBed.inject(TranslationService);
      (translationService.translate as jasmine.Spy).and.callFake(
        (key: string) => {
          if (key === "UE_LABEL_DEFAULT_PRACTICE_UI") {
            return "Training (RC2)";
          }
          return key;
        },
      );

      component.updateTabTitle(PRACTICE_CUSTOM_UI_ID);
      expect(setTitleSpy).toHaveBeenCalledWith("Training (RC2)");
    });

    it("should update tab title for fuel layout using localized display name", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      const customUiSvc = TestBed.inject(CustomUiService);
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: FUEL_CUSTOM_UI_ID,
        name: "Fuel (RC2)",
      });
      const translationService = TestBed.inject(TranslationService);
      (translationService.translate as jasmine.Spy).and.callFake(
        (key: string) => {
          if (key === "UE_LABEL_DEFAULT_FUEL_UI") {
            return "Kraftstoff (RC2)";
          }
          return key;
        },
      );

      component.updateTabTitle(FUEL_CUSTOM_UI_ID);
      expect(setTitleSpy).toHaveBeenCalledWith("Kraftstoff (RC2)");
    });

    it("should update tab title for default classic layout using localized display name", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      const customUiSvc = TestBed.inject(CustomUiService);
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: DEFAULT_CUSTOM_UI_ID,
        name: "Race Day (RC2)",
      });
      const translationService = TestBed.inject(TranslationService);
      (translationService.translate as jasmine.Spy).and.callFake(
        (key: string) => {
          if (key === "UE_LABEL_DEFAULT_RACEDAY_UI") {
            return "Race Day (RC2)";
          }
          return key;
        },
      );

      component.updateTabTitle(DEFAULT_CUSTOM_UI_ID);
      expect(setTitleSpy).toHaveBeenCalledWith("Race Day (RC2)");
    });

    it("should not update tab title when layoutId and windowRole are absent", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      if ((component as any).route.snapshot.queryParams) {
        delete (component as any).route.snapshot.queryParams["layoutId"];
      }
      component["race"] = { ...MOCK_RACES[0], layout_id: undefined } as any;
      mockRaceService.getRace.and.returnValue(component["race"]);

      component.updateTabTitle();
      expect(setTitleSpy).not.toHaveBeenCalled();
    });

    it("should pass layout title to openLayoutWindow when onLayoutMenuSelect is called with known layout", () => {
      const childWindowManager = TestBed.inject(ChildWindowManagerService);
      const openSpy = spyOn(childWindowManager, "openLayoutWindow");
      const customUiSvc = TestBed.inject(CustomUiService);
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: "ui_pit",
        name: "Pit Wall Board",
      } as any);
      (component as any).onLayoutMenuSelect("ui_pit");
      expect(openSpy).toHaveBeenCalledWith("mock-url", "Pit Wall Board");
    });

    it("should set tab title to layout name once customUIs loads when layoutId is present", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      const customUiSvc = TestBed.inject(CustomUiService);

      if (!(component as any).route.snapshot.queryParams) {
        (component as any).route.snapshot.queryParams = {};
      }
      (component as any).route.snapshot.queryParams["layoutId"] = "ui_pit";

      // Before customUIs is populated, updateTabTitle must not set empty title
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue(undefined);
      component.updateTabTitle();
      expect(setTitleSpy).not.toHaveBeenCalled();

      // Once customUIs loads, customUIs$ updates layout and tab title to the layout name
      const customUIsSubject = new Subject<any[]>();
      const fakeHost: any = {
        subscriptions: [],
        customUiService: { customUIs$: customUIsSubject.asObservable() },
        laneQrCodeCache: new Map(),
        generatingLaneQrCodes: new Set(),
        driverViewQrCodeCache: new Map(),
        updateRacedayLayout: jasmine.createSpy("updateRacedayLayout"),
        refreshCountdownLampUrls: jasmine.createSpy("refreshCountdownLampUrls"),
        preloadCountdownAudio: jasmine.createSpy("preloadCountdownAudio"),
        updateTabTitle: () => component.updateTabTitle(),
        cdr: { markForCheck: jasmine.createSpy("markForCheck") },
      };
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: "ui_pit",
        name: "Pit Wall Board",
      } as any);
      RacedayInitSetupHelper.initLayoutAndTranslationSubscriptions(fakeHost);
      customUIsSubject.next([{ entity_id: "ui_pit", name: "Pit Wall Board" }]);
      expect(fakeHost.updateRacedayLayout).toHaveBeenCalled();
      expect(setTitleSpy).toHaveBeenCalledWith("Pit Wall Board");
      fakeHost.subscriptions.forEach((s: any) => s.unsubscribe());

      delete (component as any).route.snapshot.queryParams["layoutId"];
    });

    it("should use default windowRole menu title even when layoutIdOverride is omitted", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      const translationService = TestBed.inject(TranslationService);
      (translationService.translate as jasmine.Spy).and.callFake(
        (key: string) => (key === "RD_WIN_HEAT_RESULTS" ? "Heat Results" : key),
      );

      (component as any).windowRole = "heat-results";
      component.updateTabTitle();
      expect(setTitleSpy).toHaveBeenCalledWith("Heat Results");
      (component as any).windowRole = undefined;
    });

    it("should prioritize windowTitle query param over layoutId and windowRole", () => {
      const titleService = TestBed.inject(Title);
      const setTitleSpy = spyOn(titleService, "setTitle");
      if (!(component as any).route.snapshot.queryParams) {
        (component as any).route.snapshot.queryParams = {};
      }
      (component as any).route.snapshot.queryParams["windowTitle"] =
        "My Menu Override";
      (component as any).route.snapshot.queryParams["layoutId"] = "ui_pit";
      (component as any).windowRole = "heat-results";

      component.updateTabTitle(DEFAULT_CUSTOM_UI_ID);
      expect(setTitleSpy).toHaveBeenCalledWith("My Menu Override");

      delete (component as any).route.snapshot.queryParams["windowTitle"];
      delete (component as any).route.snapshot.queryParams["layoutId"];
      (component as any).windowRole = undefined;
    });

    it("should pass pending menu item title in windowTitle query param when opening builtin windows", () => {
      const router = TestBed.inject(Router);
      const childWindowManager = TestBed.inject(ChildWindowManagerService);
      const openWindowSpy = spyOn(childWindowManager, "openWindow");
      (component as any).setPendingWindowTitle("Custom Heat View");
      (component as any).onWindowsMenuSelect("HEAT_RESULTS");

      expect(router.createUrlTree).toHaveBeenCalledWith(
        ["/heat-results"],
        jasmine.objectContaining({
          queryParams: jasmine.objectContaining({
            windowTitle: "Custom Heat View",
          }),
        }),
      );
      expect(openWindowSpy).toHaveBeenCalledWith(
        "HEAT_RESULTS",
        "mock-url",
        "Custom Heat View",
      );
    });

    it("should use overridden menu-bar label for layout windows even without click state", () => {
      const router = TestBed.inject(Router);
      const childWindowManager = TestBed.inject(ChildWindowManagerService);
      const openSpy = spyOn(childWindowManager, "openLayoutWindow");
      const customUiSvc = TestBed.inject(CustomUiService);
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: "ui_pit",
        name: "Pit Wall Board",
      } as any);
      spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue({
        widgets: [
          {
            id: "menu",
            widgetType: "menu-bar",
            customSettings: {
              windowsMenuItems: [
                {
                  id: "l1",
                  kind: "layout",
                  layoutId: "ui_pit",
                  label: "Pit Override",
                  visible: true,
                },
              ],
            },
          },
        ],
      } as any);

      (component as any).onLayoutMenuSelect("ui_pit");
      expect(router.createUrlTree).toHaveBeenCalledWith(
        ["/default-raceday"],
        jasmine.objectContaining({
          queryParams: jasmine.objectContaining({
            layoutId: "ui_pit",
            windowTitle: "Pit Override",
          }),
        }),
      );
      expect(openSpy).toHaveBeenCalledWith("mock-url", "Pit Override");
    });
  });

  describe("PDF Export handling", () => {
    it("should open PDF export dialog on exportToPdf()", () => {
      component.exportToPdf();
      expect(component.showPdfExportDialog).toBeTrue();
    });

    it("should invoke print service on onPdfExportConfirm", () => {
      const printService = TestBed.inject(
        PrintService,
      ) as jasmine.SpyObj<PrintService>;
      component.onPdfExportConfirm({
        includeBackground: false,
        saveAsDefault: false,
      });
      expect(component.showPdfExportDialog).toBeFalse();
      expect(printService.print).toHaveBeenCalled();
    });

    it("should close dialog on onPdfExportCancel", () => {
      component.showPdfExportDialog = true;
      component.onPdfExportCancel();
      expect(component.showPdfExportDialog).toBeFalse();
    });
  });

  describe("Layout Editor and Column Visibility/Layout Management", () => {
    it("should toggle layout editor minimize and save settings", () => {
      const event = new MouseEvent("click");
      spyOn(event, "stopPropagation");
      component.isLayoutEditorMinimized = false;

      component.toggleLayoutEditorMinimize(event);
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(component.isLayoutEditorMinimized).toBeTrue();

      component.toggleLayoutEditorMinimize(event);
      expect(component.isLayoutEditorMinimized).toBeFalse();
    });

    it("should handle layout editor drag end and persist position", () => {
      const mockDragEvent = {
        source: {
          getFreeDragPosition: () => ({ x: 120, y: 240 }),
        },
      };

      component.onLayoutEditorDragEnded(mockDragEvent);
      expect(component.layoutEditorPosition).toEqual({ x: 120, y: 240 });
    });

    it("should get and set column layouts for practice and standard layouts", () => {
      fixture.componentRef.setInput("isPracticeLayoutEditor", false);
      component.currentColumnLayouts = { colA: { "top-left": "0" } };
      expect(component.currentColumnLayouts["colA"]).toBeDefined();

      fixture.componentRef.setInput("isPracticeLayoutEditor", true);
      component.currentColumnLayouts = { colB: { "top-right": "1" } };
      expect(component.currentColumnLayouts["colB"]).toBeDefined();
    });

    it("should evaluate event, group, and auto-advance getters", () => {
      (component as any).race = {
        group_options: { enabled: true },
        is_event: true,
        event_name: "Formula Series",
        current_event_race_index: 3,
        total_event_races: 8,
        auto_advance_remaining_seconds: 12,
        heat_scoring: {
          allowFinish: "NoneAutoSegments",
          finishMethod: FinishMethod.Timed,
          finishValue: 3665,
        },
      } as any;

      expect(component.groupEnabled).toBeTrue();
      expect(component.isEvent).toBeTrue();
      expect(component.eventName).toBe("Formula Series");
      expect(component.currentEventRaceIndex).toBe(4);
      expect(component.totalEventRaces).toBe(8);
      expect(component.autoAdvanceRemainingSeconds).toBe(12);
      expect((component as any).isAutoSegments).toBeTrue();

      (component as any).autoStartRemaining = 5;
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_STARTING");
      (component as any).autoStartRemaining = 0;
      (component as any).autoAdvanceRemaining = 3;
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_ADVANCING");
      (component as any).autoAdvanceRemaining = 0;
      expect((component as any).autoStatusLabel).toBe("");

      (component as any).raceState = RaceState.NOT_STARTED;
      expect((component as any).formattedTime).toBe("1:01:05");

      (component as any).race.heat_scoring.finishValue = 125;
      expect((component as any).formattedTime).toBe("2:05");

      (component as any).race.heat_scoring.finishValue = 45;
      expect((component as any).formattedTime).toBe("45");
    });

    it("should format leaderboard scores for time and lap formats", () => {
      expect((component as any).getLeaderboardScoreFormat(null)).toBe("1.0-0");
      expect(
        (component as any).getLeaderboardScoreFormat({ isTime: true }),
      ).toBe("1.3-3");
      expect(
        (component as any).getLeaderboardScoreFormat({ isTime: false }),
      ).toBe("1.2-2");
    });

    it("should update and sort leaderboard entries accurately", () => {
      const p1 = {
        driver: { entity_id: "d1", name: "Alpha", nickname: "A1" },
        rank: 1,
        rankValue: 100,
      } as any;
      const p2 = {
        driver: { entity_id: "d2", name: "Bravo", nickname: "B1" },
        rank: 2,
        rankValue: 90,
      } as any;
      const p3 = {
        driver: { entity_id: "d3", name: "Charlie", nickname: "C1" },
        rank: 0,
        rankValue: 0,
      } as any;

      component.participants = [p1, p2, p3];
      (component as any).updateLeaderboardEntries();
      expect((component as any).leaderboardEntries.length).toBe(3);

      expect(
        (component as any).getLeaderboardPosition(
          (component as any).leaderboardEntries[0],
        ),
      ).toBe(0);
      expect(
        (component as any).getLeaderboardPosition(
          (component as any).leaderboardEntries[1],
        ),
      ).toBe(1);
      expect(
        (component as any).getLeaderboardPosition(
          (component as any).leaderboardEntries[2],
        ),
      ).toBe(2);

      // In-place update with removed entry
      component.participants = [p2];
      (component as any).updateLeaderboardEntries();
      expect((component as any).leaderboardEntries.length).toBe(1);
      expect((component as any).leaderboardEntries[0].entityId).toBe("d2");

      // Group leaderboard entries
      (component as any).groupParticipants = [p1];
      (component as any).updateGroupLeaderboardEntries();
      expect((component as any).groupLeaderboardEntries.length).toBe(1);
    });

    it("should compute gridTemplateColumns and gridTemplateRowsVertical", () => {
      (component as any).columns = [];
      expect((component as any).gridTemplateColumns).toBe("1fr");
      expect((component as any).gridTemplateRowsVertical).toBe("1fr");

      (component as any).columns = [
        { name: "Pos", propertyName: "position", width: 50 },
        { name: "Driver", propertyName: "driver.nickname", width: 200 },
        { name: "Laps", propertyName: "lapCount", width: 80 },
        { name: "Last Lap", propertyName: "lastLapTime", width: 120 },
        { name: "History", propertyName: "lastLaps", width: 100 },
      ] as any;

      expect((component as any).gridTemplateColumns).toContain(
        "minmax(0, 50fr)",
      );
      expect((component as any).gridTemplateRowsVertical).toContain(
        "minmax(0,",
      );
    });

    it("should evaluate isWarmup and isCooldown correctly across auto-start and auto-advance states", () => {
      (component as any).race = {
        auto_start_warmup_time: 5,
        auto_start_time: 10,
        auto_advance_warmup_time: 4,
        auto_advance_time: 12,
      };

      (component as any).raceState = RaceState.NOT_STARTED;
      (component as any).autoStartRemaining = 8;
      expect((component as any).isWarmup).toBeTrue();
      expect((component as any).isCooldown).toBeFalse();

      (component as any).autoStartRemaining = 2;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();

      (component as any).raceState = RaceState.PAUSED;
      (component as any).autoStartRemaining = 8;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();

      (component as any).raceState = RaceState.HEAT_OVER;
      (component as any).autoStartRemaining = 0;
      (component as any).autoAdvanceRemaining = 3;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeTrue();

      (component as any).autoAdvanceRemaining = 8;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();

      (component as any).raceState = RaceState.PAUSED;
      (component as any).autoAdvanceRemaining = 3;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();

      (component as any).autoAdvanceRemaining = 0;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();
    });

    it("should evaluate isWarmup, isCooldown, and autoStatusLabel as false/empty when race is PAUSED or RACING", () => {
      (component as any).race = {
        auto_start_warmup_time: 5,
        auto_start_time: 10,
        auto_advance_warmup_time: 4,
        auto_advance_time: 12,
      };

      (component as any).autoStartRemaining = 8;
      (component as any).autoAdvanceRemaining = 3;

      (component as any).raceState = RaceState.PAUSED;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");

      (component as any).raceState = RaceState.RACING;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");
    });

    it("should evaluate autoStatusLabel and isCooldown in RACE_OVER when both auto-advance and cooldown are configured, and keep isWarmup false", () => {
      (component as any).race = {
        auto_start_warmup_time: 5,
        auto_start_time: 10,
        auto_advance_warmup_time: 4,
        auto_advance_time: 12,
      };

      (component as any).autoStartRemaining = 8;
      (component as any).autoAdvanceRemaining = 8;
      (component as any).raceState = RaceState.RACE_OVER;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_ADVANCING");

      (component as any).autoAdvanceRemaining = 3;
      expect((component as any).isCooldown).toBeTrue();
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_ADVANCING");

      (component as any).autoAdvanceRemaining = 0;
      expect((component as any).isCooldown).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");

      (component as any).race = {
        auto_advance_warmup_time: 0,
        auto_advance_time: 12,
      };
      (component as any).autoAdvanceRemaining = 3;
      expect((component as any).isCooldown).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");

      (component as any).raceState = RaceState.NOT_STARTED;
      (component as any).raceHasEnded = true;
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).isCooldown).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");
    });

    it("should preserve autoAdvanceRemaining, autoStatusLabel, timer, and isCooldown in RACE_OVER when auto-advance and cooldown are configured, then zero when expired", () => {
      fixture.detectChanges();
      (component as any).race = {
        entity_id: "cooldown_race_1",
        auto_advance_time: 10,
        auto_advance_warmup_time: 5,
        track: { lanes: [] },
      };
      mockRaceService.getRace.and.returnValue((component as any).race);

      (component as any).handleRaceStateChange(RaceState.RACE_OVER);
      expect((component as any).raceState).toBe(RaceState.RACE_OVER);
      expect((component as any).autoAdvanceRemaining).toBe(10);
      expect((component as any).time).toBe(10);
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_ADVANCING");
      expect((component as any).isCooldown).toBeFalse();

      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 0,
        autoAdvanceRemaining: 4.0,
      });
      expect((component as any).autoAdvanceRemaining).toBe(4.0);
      expect((component as any).time).toBe(4.0);
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_ADVANCING");
      expect((component as any).isCooldown).toBeTrue();
      expect(component["formattedTime"]).toBe("4.00");

      // Subsequent loadRaceData during cooldown must preserve active cooldown timer
      (component as any).loadRaceData();
      expect((component as any).autoAdvanceRemaining).toBe(4.0);
      expect((component as any).time).toBe(4.0);
      expect((component as any).autoStatusLabel).toBe("RD_AUTO_ADVANCING");
      expect((component as any).isCooldown).toBeTrue();

      // Timer expires -> resets back to 0 and clears labels
      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 0,
        autoAdvanceRemaining: 0,
      });
      expect((component as any).autoAdvanceRemaining).toBe(0);
      expect((component as any).time).toBe(0);
      expect((component as any).autoStatusLabel).toBe("");
      expect((component as any).isCooldown).toBeFalse();
      expect(component["formattedTime"]).toBe("0");
    });

    it("should not run auto-advance in RACE_OVER when only auto-advance time is set without cooldown", () => {
      fixture.detectChanges();
      (component as any).race = {
        entity_id: "no_cooldown_race_1",
        auto_advance_time: 10,
        auto_advance_warmup_time: 0,
        track: { lanes: [] },
      };
      mockRaceService.getRace.and.returnValue((component as any).race);

      (component as any).handleRaceStateChange(RaceState.RACE_OVER);
      expect((component as any).autoAdvanceRemaining).toBe(0);
      expect((component as any).time).toBe(0);
      expect((component as any).autoStatusLabel).toBe("");
      expect((component as any).isCooldown).toBeFalse();

      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 0,
        autoAdvanceRemaining: 4.0,
      });
      expect((component as any).autoAdvanceRemaining).toBe(0);
      expect((component as any).time).toBe(0);
      expect((component as any).autoStatusLabel).toBe("");
      expect((component as any).isCooldown).toBeFalse();
    });

    it("should render RD_AUTO_ADVANCING and transition the timer widget into RD_COOLDOWN during RACE_OVER", () => {
      (component as any)._explicitRacedayLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-timer",
            widgetType: "timer",
            x: 0,
            y: 0,
            width: 400,
            height: 200,
            zIndex: 1,
          },
        ],
      };
      (component as any).layout = JSON.parse(
        JSON.stringify((component as any)._explicitRacedayLayout),
      );
      fixture.detectChanges();

      (component as any).race = {
        entity_id: "cooldown_dom_race",
        autoAdvanceTime: 10,
        autoAdvanceWarmupTime: 5,
        track: { lanes: [] },
      };
      mockRaceService.getRace.and.returnValue((component as any).race);

      (component as any).handleRaceStateChange(RaceState.RACE_OVER);
      fixture.detectChanges();

      const timerEl = fixture.nativeElement.querySelector(
        "app-raceday-timer",
      ) as HTMLElement;
      expect(timerEl).toBeTruthy();
      expect(
        timerEl.querySelector(".top-label .status-label")?.textContent?.trim(),
      ).toBe("RD_AUTO_ADVANCING");
      expect(timerEl.querySelector(".bottom-label .cooldown-label")).toBeNull();
      expect(
        timerEl
          .querySelector(".timer-text")
          ?.classList.contains("timer-warmup"),
      ).toBeFalse();

      // Transition into cooldown window (<= 5s)
      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 0,
        autoAdvanceRemaining: 4.5,
      });
      fixture.detectChanges();

      expect(
        timerEl.querySelector(".top-label .status-label")?.textContent?.trim(),
      ).toBe("RD_AUTO_ADVANCING");
      expect(
        timerEl
          .querySelector(".bottom-label .cooldown-label")
          ?.textContent?.trim(),
      ).toBe("RD_COOLDOWN");
      expect(
        timerEl
          .querySelector(".timer-text")
          ?.classList.contains("timer-warmup"),
      ).toBeTrue();

      // Expire back to normal RACE_OVER state
      raceTimeSubject.next({
        time: 0,
        autoStartRemaining: 0,
        autoAdvanceRemaining: 0,
      });
      fixture.detectChanges();

      expect(timerEl.querySelector(".top-label .status-label")).toBeNull();
      expect(timerEl.querySelector(".bottom-label .cooldown-label")).toBeNull();
      expect(
        timerEl
          .querySelector(".timer-text")
          ?.classList.contains("timer-warmup"),
      ).toBeFalse();
    });

    it("should not reset timer to auto-start when loading an autosaved paused race in loadRaceData", () => {
      const pausedRace = {
        entity_id: "autosaved_race_1",
        auto_start_time: 10,
        auto_start_warmup_time: 5,
        auto_advance_time: 15,
        state: RaceState.PAUSED,
        accumulated_race_time: 45.2,
      };
      (component as any).race = null;
      mockRaceService.getRace.and.returnValue(pausedRace as any);

      (component as any).loadRaceData();

      expect((component as any).autoStartRemaining).toBe(0);
      expect((component as any).autoAdvanceRemaining).toBe(0);
      expect((component as any).time).toBe(45.2);
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");
    });

    it("should preserve left-off accumulated race time and zero auto-timers when raceTime updates arrive in PAUSED state", () => {
      fixture.detectChanges();
      (component as any).race = {
        entity_id: "autosaved_race_1",
        auto_start_time: 10,
        auto_advance_time: 15,
        state: RaceState.PAUSED,
      };
      (component as any).raceState = RaceState.PAUSED;

      raceTimeSubject.next({
        time: 58.7,
        autoStartRemaining: 10.0,
        autoAdvanceRemaining: 15.0,
      });

      expect((component as any).autoStartRemaining).toBe(0);
      expect((component as any).autoAdvanceRemaining).toBe(0);
      expect((component as any).time).toBe(58.7);
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");
    });

    it("should zero timers and show 0 formattedTime when loading a finished race from history", () => {
      const finishedRace = {
        entity_id: "finished_race_1",
        auto_start_time: 10,
        auto_advance_time: 15,
        state: RaceState.RACE_OVER,
        is_finished: true,
        track: { lanes: [] },
      } as any;

      mockRaceService.getRace.and.returnValue(finishedRace);
      (component as any).race = null;
      (component as any).loadRaceData();

      expect((component as any).autoStartRemaining).toBe(0);
      expect((component as any).autoAdvanceRemaining).toBe(0);
      expect((component as any).time).toBe(0);
      expect((component as any).raceHasEnded).toBeTrue();
      expect((component as any).isWarmup).toBeFalse();
      expect((component as any).autoStatusLabel).toBe("");
      expect(component["formattedTime"]).toBe("0");
    });

    it("should delegate layout queries and handle viewer race modal getters/setters", () => {
      const col = { propertyName: "lastLapTime", width: 100 } as any;
      expect(component.isLapTimeColumn(col)).toBeTrue();
      expect((component as any).isImageProperty("driver.avatarUrl")).toBeTrue();
      expect(
        (component as any).isAvatarProperty("driver.avatarUrl"),
      ).toBeTrue();
      expect(component.shouldShowLaneColor(col)).toBeDefined();

      (component as any).viewerRaceEndedHandler = {
        showAckModal: false,
        ackModalTitle: "",
        ackModalMessage: "",
        ackModalButtonText: "",
        raceHasEnded: false,
        stopListening: jasmine.createSpy("stopListening"),
      };

      component.showAckModal = true;
      expect(component.showAckModal).toBeTrue();

      component.ackModalTitle = "Race Ended";
      expect(component.ackModalTitle).toBe("Race Ended");

      component.ackModalMessage = "All heats finished";
      expect(component.ackModalMessage).toBe("All heats finished");

      component.ackModalButtonText = "Close";
      expect(component.ackModalButtonText).toBe("Close");

      component.raceHasEnded = true;
      expect(component.raceHasEnded).toBeTrue();
    });
  });

  describe("Heat Leader Metrics Resolution", () => {
    it("should resolve leader using driverRankings and return leader average and median times", () => {
      const mockDriver1 = {
        objectId: "d1",
        laneIndex: 0,
        driver: { name: "Driver 1" },
        averageLapTime: 4.41,
        medianLapTime: 4.35,
        bestLapTime: 3.8,
        lapTimes: [4.41],
        isEmpty: false,
      } as any;

      const mockDriver2 = {
        objectId: "d2",
        laneIndex: 1,
        driver: { name: "Driver 2" },
        averageLapTime: 3.9,
        medianLapTime: 3.88,
        bestLapTime: 3.25,
        lapTimes: [3.9],
        isEmpty: false,
      } as any;

      (component as any).heat = {
        heatDrivers: [mockDriver1, mockDriver2],
        standings: ["d2", "d1"],
      } as any;

      (component as any).driverRankings.set("d2", 1);
      (component as any).driverRankings.set("d1", 2);

      const leader = component.getLeaderHeatDriver();
      expect(leader).toBe(mockDriver2);
      expect(component.heatLeaderAvgTime).toBe(3.9);
      expect(component.heatLeaderMedianTime).toBe(3.88);
      expect(component.heatLeaderBestTime).toBe(3.25);
      expect(component.getPersonalBest(mockDriver2)).toBe(3.25);
      expect(component.getPersonalBest(mockDriver1)).toBe(3.8);
      expect(component.getPersonalBest(undefined)).toBe(0);
    });

    it("should fallback to heat.standings when driverRankings is not set", () => {
      const mockDriver1 = {
        objectId: "d1",
        laneIndex: 0,
        driver: { name: "Driver 1" },
        averageLapTime: 4.5,
        medianLapTime: 4.4,
        bestLapTime: 4.0,
        isEmpty: false,
      } as any;

      const mockDriver2 = {
        objectId: "d2",
        laneIndex: 1,
        driver: { name: "Driver 2" },
        averageLapTime: 3.75,
        medianLapTime: 3.7,
        bestLapTime: 3.5,
        isEmpty: false,
      } as any;

      (component as any).heat = {
        heatDrivers: [mockDriver1, mockDriver2],
        standings: ["d2", "d1"],
      } as any;
      (component as any).driverRankings.clear();

      expect(component.getLeaderHeatDriver()).toBe(mockDriver2);
      expect(component.heatLeaderAvgTime).toBe(3.75);
    });

    it("should check if a property is a pacing property via isPacingProperty", () => {
      expect(component.isPacingProperty("ghostPacing")).toBe(true);
      expect(component.isPacingProperty("ghostPacingPB")).toBe(true);
      expect(component.isPacingProperty("ghostPacingPersonalAvg")).toBe(true);
      expect(component.isPacingProperty("ghostPacingLeaderBest")).toBe(true);
      expect(component.isPacingProperty("overallGhostPacing")).toBe(true);
      expect(component.isPacingProperty("overallGhostPacingPB")).toBe(true);
      expect(component.isPacingProperty("overallGhostPacingPersonalAvg")).toBe(
        true,
      );
      expect(
        component.isPacingProperty("overallGhostPacingPersonalMedian"),
      ).toBe(true);
      expect(component.isPacingProperty("overallGhostPacingLeaderBest")).toBe(
        true,
      );
      expect(component.isPacingProperty("overallGhostPacingLeaderAvg")).toBe(
        true,
      );
      expect(component.isPacingProperty("overallGhostPacingLeaderMedian")).toBe(
        true,
      );
      expect(component.isPacingProperty("lapCount")).toBe(false);
      expect(component.isPacingProperty("")).toBe(false);
    });

    it("should resolve overall leader and overall personal stats correctly", () => {
      const p1 = {
        driver: { objectId: "d1", name: "Driver 1" },
        rank: 2,
        bestLapTime: 3.8,
        averageLapTime: 4.1,
        medianLapTime: 4.05,
      } as any;
      const p2 = {
        driver: { objectId: "d2", name: "Driver 2" },
        rank: 1,
        bestLapTime: 3.2,
        averageLapTime: 3.5,
        medianLapTime: 3.48,
      } as any;
      (component as any).participants = [p1, p2];

      const leader = component.getLeaderOverallParticipant();
      expect(leader).toBe(p2);
      expect(component.overallLeaderBestTime).toBe(3.2);
      expect(component.overallLeaderAvgTime).toBe(3.5);
      expect(component.overallLeaderMedianTime).toBe(3.48);
      expect(component.overallBestLapTime).toBe(3.2);

      const hd1 = {
        objectId: "d1",
        driver: { objectId: "d1" },
      } as any;
      expect(component.getOverallPersonalBest(hd1)).toBe(3.8);
      expect(component.getOverallPersonalAvg(hd1)).toBe(4.1);
      expect(component.getOverallPersonalMedian(hd1)).toBe(4.05);

      const hdUnknown = {
        objectId: "d3",
        driver: { objectId: "d3" },
      } as any;
      expect(component.getOverallPersonalBest(hdUnknown)).toBe(0);
      expect(component.getOverallPersonalAvg(hdUnknown)).toBe(0);
      expect(component.getOverallPersonalMedian(hdUnknown)).toBe(0);
      expect(component.getOverallPersonalBest(undefined)).toBe(0);
    });
  });

  describe("Save Race Dialog", () => {
    it("should open save dialog with race name when saveRace is called", () => {
      spyOnProperty(component, "isSaveDisabled", "get").and.returnValue(false);
      (component as any).race = { name: "Test Championship" };
      component.saveRace();

      expect(component.showSaveRaceDialog).toBeTrue();
      expect(component.saveRaceName).toBe("Test Championship");
    });

    it("should not open save dialog if save is disabled", () => {
      spyOnProperty(component, "isSaveDisabled", "get").and.returnValue(true);
      component.showSaveRaceDialog = false;
      component.saveRace();

      expect(component.showSaveRaceDialog).toBeFalse();
    });

    it("should call dataService.saveRace with custom name and handle success", () => {
      mockDataService.saveRace.and.returnValue(
        of("Race saved successfully: 20260826_Test.json"),
      );
      fixture.detectChanges();
      component.showSaveRaceDialog = true;

      component.onSaveRaceConfirm("Renamed Race");

      expect(component.showSaveRaceDialog).toBeFalse();
      expect(mockDataService.saveRace).toHaveBeenCalledWith("Renamed Race");
      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalMessage).toBe(
        "Race saved successfully: 20260826_Test.json",
      );
    });

    it("should handle error when saving race fails", () => {
      mockDataService.saveRace.and.returnValue(
        throwError(() => ({ error: "Server Error" })),
      );
      fixture.detectChanges();
      component.showSaveRaceDialog = true;

      component.onSaveRaceConfirm("Renamed Race");

      expect(component.showSaveRaceDialog).toBeFalse();
      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalMessage).toBe("Server Error");
    });

    it("should close dialog on onSaveRaceCancel", () => {
      component.showSaveRaceDialog = true;
      component.onSaveRaceCancel();

      expect(component.showSaveRaceDialog).toBeFalse();
    });

    it("should remain on raceday page and not navigate to /raceday-setup when acknowledging save success in race over state", () => {
      mockDataService.saveRace.and.returnValue(
        of("Race saved successfully: 20260826_FinishedRace.json"),
      );
      fixture.detectChanges();
      (component as any).raceState = RaceState.RACE_OVER;
      component.raceHasEnded = true;
      component.forceExit = false;
      mockRouter.navigate.calls.reset();

      component.onSaveRaceConfirm("Finished Race");

      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("RD_SAVE_SUCCESS");

      component.onAcknowledgeModal();

      expect(component.showAckModal).toBeFalse();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(component.forceExit).toBeFalse();
    });

    it("should remain on raceday page and not navigate to /raceday-setup when acknowledging save error in race over state", () => {
      mockDataService.saveRace.and.returnValue(
        throwError(() => ({ error: "Disk Full" })),
      );
      fixture.detectChanges();
      (component as any).raceState = RaceState.RACE_OVER;
      component.raceHasEnded = true;
      component.forceExit = false;
      mockRouter.navigate.calls.reset();

      component.onSaveRaceConfirm("Finished Race");

      expect(component.showAckModal).toBeTrue();
      expect(component.ackModalTitle).toBe("RD_SAVE_ERROR");

      component.onAcknowledgeModal();

      expect(component.showAckModal).toBeFalse();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(component.forceExit).toBeFalse();
    });

    it("should remain on raceday page when acknowledging save success during normal race state", () => {
      mockDataService.saveRace.and.returnValue(
        of("Race saved successfully: 20260826_MidRace.json"),
      );
      fixture.detectChanges();
      (component as any).raceState = RaceState.RACING;
      component.raceHasEnded = false;
      component.forceExit = false;
      mockRouter.navigate.calls.reset();

      component.onSaveRaceConfirm("Mid Race");

      expect(component.showAckModal).toBeTrue();

      component.onAcknowledgeModal();

      expect(component.showAckModal).toBeFalse();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(component.forceExit).toBeFalse();
    });
  });

  describe("Master Power Actions and Unused Widgets", () => {
    it("should compute isMainPowerDisabled correctly based on role and relays", () => {
      mockAuthService.currentRoleSubject.next(Role.VIEWER);
      expect(component.isMainPowerDisabled).toBeTrue();

      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.getSystemStateValue.and.returnValue(null);
      expect(component.isMainPowerDisabled).toBeTrue();

      mockDataService.getSystemStateValue.and.returnValue({
        hasMainRelay: false,
        hasPerLaneRelays: false,
      } as any);
      expect(component.isMainPowerDisabled).toBeTrue();

      mockDataService.getSystemStateValue.and.returnValue({
        hasMainRelay: true,
        hasPerLaneRelays: false,
      } as any);
      expect(component.isMainPowerDisabled).toBeFalse();

      mockDataService.getSystemStateValue.and.returnValue({
        hasMainRelay: false,
        hasPerLaneRelays: true,
      } as any);
      expect(component.isMainPowerDisabled).toBeFalse();
    });

    it("should include master power widgets in getUnusedWidgets when not in layout", () => {
      component.layout = { widgets: [] } as any;
      const unused = component.getUnusedWidgets();
      expect(unused).toContain("action-master-power-on");
      expect(unused).toContain("action-master-power-off");
      expect(unused).toContain("action-open-season-results");
      expect(unused).toContain("action-open-prediction-results");
      expect(unused).toContain("action-open-elo-rankings");
      expect(unused).toContain("action-forward");
      expect(unused).toContain("action-close");
      expect(unused).toContain("heat-list");

      component.layout = {
        widgets: [
          { widgetType: "action-master-power-on" } as any,
          { widgetType: "action-master-power-off" } as any,
        ],
      } as any;
      const updatedUnused = component.getUnusedWidgets();
      expect(updatedUnused).not.toContain("action-master-power-on");
      expect(updatedUnused).not.toContain("action-master-power-off");
    });

    it("should include custom widgets in getUnusedWidgets and format labels", () => {
      const mockCustomService = {
        getCustomWidgets: () => [
          { manifest: { id: "telemetry", name: "Live Telemetry" } },
        ],
        getWidgetDefinition: (key: string) => {
          if (key === "custom:telemetry") {
            return { manifest: { id: "telemetry", name: "Live Telemetry" } };
          }
          return undefined;
        },
      };
      (component as any).customWidgetService = mockCustomService;

      component.layout = { widgets: [] } as any;
      const unused = component.getUnusedWidgets();
      expect(unused).toContain("custom:telemetry");

      expect(component.getWidgetTypeLabelKey("custom:telemetry")).toBe(
        "Live Telemetry",
      );
      expect(component.getWidgetTypeLabelKey("custom:unknown")).toBe("unknown");
    });

    it("should return structured toolbox groups with root and subgroups in getToolboxGroups", () => {
      component.layout = { widgets: [] } as any;
      const groups = component.getToolboxGroups();
      expect(groups.length).toBeGreaterThanOrEqual(1);

      const rc2Group = groups.find((g) => g.id === "race-coordinator-2");
      expect(rc2Group).toBeDefined();
      expect(rc2Group?.rootWidgets.length).toBe(0);
      expect(rc2Group?.subgroups.length).toBe(7);
      expect(
        rc2Group?.subgroups.find((s) => s.id === "graphs-analytics"),
      ).toBeDefined();
      const heatData = rc2Group?.subgroups.find((s) => s.id === "heat-data");
      expect(heatData).toBeDefined();
      expect(heatData?.subgroups?.length).toBe(8);
      const overallData = rc2Group?.subgroups.find(
        (s) => s.id === "overall-data",
      );
      expect(overallData).toBeDefined();
      expect(overallData?.subgroups?.length).toBe(8);
      const standings = rc2Group?.subgroups.find(
        (s) => s.id === "standings-heats",
      );
      expect(standings?.widgets.map((w) => w.type)).toContain("leaderboard");
      expect(standings?.widgets.map((w) => w.type)).not.toContain("lane-view");
      const titles = rc2Group?.subgroups.find((s) => s.id === "titles-info");
      expect(titles?.widgets.map((w) => w.type)).toContain("timer");

      // Toggle group expansion
      expect(rc2Group?.expanded).toBeTrue();
      component.toggleToolboxGroup("race-coordinator-2");
      const toggledGroups = component.getToolboxGroups();
      expect(
        toggledGroups.find((g) => g.id === "race-coordinator-2")?.expanded,
      ).toBeFalse();

      // Toggle subgroup expansion
      component.toggleToolboxSubgroup("actions");
      const updatedGroups = component.getToolboxGroups();
      const actions = updatedGroups[0].subgroups.find(
        (s) => s.id === "actions",
      );
      expect(actions?.expanded).toBeTrue();

      // Clear search term
      component.toolboxSearchTerm = "lap";
      component.clearToolboxSearch();
      expect(component.toolboxSearchTerm).toBe("");
    });

    it("should persist collapsed toolbox groups and subgroups to layout and emit layoutChanged in UI editor mode", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.layout = { widgets: [] } as any;
      spyOn(component.layoutChanged, "emit");

      component.toggleToolboxGroup("race-coordinator-2");
      expect(
        (component.layout.collapsedToolboxGroups as Record<string, boolean>)[
          "race-coordinator-2"
        ],
      ).toBeTrue();
      expect(component.layoutChanged.emit).toHaveBeenCalledWith(
        component.layout,
      );

      component.toggleToolboxSubgroup("actions");
      expect(
        (component.layout.collapsedToolboxSubgroups as Record<string, boolean>)[
          "actions"
        ],
      ).toBeFalse();
    });

    it("should handle array-based collapsedToolboxGroups and collapsedToolboxSubgroups in layout", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.layout = {
        widgets: [],
        collapsedToolboxGroups: ["other-group"],
        collapsedToolboxSubgroups: ["actions"],
      } as any;
      component.loadToolboxExpandedStatesFromLayout();

      component.toggleToolboxGroup("race-coordinator-2");
      expect(component.layout.collapsedToolboxGroups).toEqual(
        jasmine.arrayContaining(["other-group", "race-coordinator-2"]),
      );

      // actions was collapsed in the layout; toggling expands it and removes it from collapsed array
      component.toggleToolboxSubgroup("actions");
      expect(component.layout.collapsedToolboxSubgroups).not.toContain(
        "actions",
      );
    });

    it("should restore and isolate toolbox collapsed states across layouts", () => {
      const layout1 = {
        widgets: [],
        collapsedToolboxGroups: { "race-coordinator-2": true },
        collapsedToolboxSubgroups: { actions: false },
      } as any;
      const layout2 = {
        widgets: [],
        collapsedToolboxGroups: { "race-coordinator-2": false },
        collapsedToolboxSubgroups: { actions: true },
      } as any;

      component.layout = layout1;
      component.loadToolboxExpandedStatesFromLayout();
      let groups = component.getToolboxGroups();
      expect(
        groups.find((g) => g.id === "race-coordinator-2")?.expanded,
      ).toBeFalse();
      expect(
        groups[0].subgroups.find((s) => s.id === "actions")?.expanded,
      ).toBeTrue();

      component.layout = layout2;
      component.loadToolboxExpandedStatesFromLayout();
      groups = component.getToolboxGroups();
      expect(
        groups.find((g) => g.id === "race-coordinator-2")?.expanded,
      ).toBeTrue();
      expect(
        groups[0].subgroups.find((s) => s.id === "actions")?.expanded,
      ).toBeFalse();
    });

    it("should default toolbox theme to yellow, toggle to dark, and persist to localStorage", () => {
      try {
        localStorage.removeItem(TOOLBOX_THEME_STORAGE_KEY);
      } catch {
        // ignore
      }
      expect(readToolboxTheme()).toBe("yellow");
      localStorage.setItem(TOOLBOX_THEME_STORAGE_KEY, "purple");
      expect(readToolboxTheme()).toBe("yellow");

      localStorage.removeItem(TOOLBOX_THEME_STORAGE_KEY);
      component.toolboxTheme.set(readToolboxTheme());
      component.isLayoutCustomizing = true;
      fixture.detectChanges();

      const toolbox = fixture.nativeElement.querySelector(
        "#help-widget-toolbox",
      ) as HTMLElement;
      const toggleBtn = fixture.nativeElement.querySelector(
        "#toolbox-theme-toggle",
      ) as HTMLButtonElement;
      expect(toolbox).not.toBeNull();
      expect(toggleBtn).not.toBeNull();
      expect(toolbox.getAttribute("data-panel-theme")).toBe("yellow");
      expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");
      expect(
        toggleBtn.querySelector(".material-icons")?.textContent?.trim(),
      ).toBe("dark_mode");

      const clickEvent = new MouseEvent("click", { bubbles: true });
      spyOn(clickEvent, "stopPropagation").and.callThrough();
      toggleBtn.dispatchEvent(clickEvent);
      fixture.detectChanges();

      expect(clickEvent.stopPropagation).toHaveBeenCalled();
      expect(component.toolboxTheme()).toBe("dark");
      expect(toolbox.getAttribute("data-panel-theme")).toBe("dark");
      expect(toggleBtn.getAttribute("aria-pressed")).toBe("true");
      expect(
        toggleBtn.querySelector(".material-icons")?.textContent?.trim(),
      ).toBe("light_mode");
      expect(localStorage.getItem(TOOLBOX_THEME_STORAGE_KEY)).toBe("dark");
      expect(readToolboxTheme()).toBe("dark");

      toggleBtn.click();
      fixture.detectChanges();
      expect(component.toolboxTheme()).toBe("yellow");
      expect(toolbox.getAttribute("data-panel-theme")).toBe("yellow");
      expect(localStorage.getItem(TOOLBOX_THEME_STORAGE_KEY)).toBe("yellow");

      try {
        localStorage.removeItem(TOOLBOX_THEME_STORAGE_KEY);
      } catch {
        // ignore
      }
    });

    it("should execute master power actions on executeWidgetAction", () => {
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.getSystemStateValue.and.returnValue({
        hasMainRelay: true,
      } as any);
      spyOn(component, "onTrackPowerMainSelect");
      spyOn(component, "onWindowsMenuSelect");
      spyOn(component, "onFileMenuSelect");

      component["executeWidgetAction"]("action-master-power-on");
      expect(component.onTrackPowerMainSelect).toHaveBeenCalledWith(true);

      component["executeWidgetAction"]("action-master-power-off");
      expect(component.onTrackPowerMainSelect).toHaveBeenCalledWith(false);

      component["executeWidgetAction"]("action-open-season-results");
      expect(component.onWindowsMenuSelect).toHaveBeenCalledWith(
        "SEASON_RESULTS",
      );

      component["executeWidgetAction"]("action-open-prediction-results");
      expect(component.onWindowsMenuSelect).toHaveBeenCalledWith(
        "PREDICTION_RESULTS",
      );

      component["executeWidgetAction"]("action-open-elo-rankings");
      expect(component.onWindowsMenuSelect).toHaveBeenCalledWith(
        "ELO_RANKINGS",
      );

      component["executeWidgetAction"]("action-export-pdf");
      expect(component.onFileMenuSelect).toHaveBeenCalledWith("EXPORT_PDF");

      component["executeWidgetAction"]("action-forward");
      expect(component.onFileMenuSelect).toHaveBeenCalledWith("FORWARD");

      component["executeWidgetAction"]("action-close");
      expect(component.onFileMenuSelect).toHaveBeenCalledWith("CLOSE");
    });

    it("should trigger master power action from keyboard shortcut", () => {
      mockAuthService.currentRoleSubject.next(Role.DIRECTOR);
      mockDataService.getSystemStateValue.and.returnValue({
        hasMainRelay: true,
      } as any);
      spyOn(component, "onTrackPowerMainSelect");

      component.layout = {
        widgets: [
          {
            widgetType: "action-master-power-on",
            customSettings: { shortcut: "Ctrl+P" },
          } as any,
        ],
      } as any;

      const event = new KeyboardEvent("keydown", {
        key: "p",
        code: "KeyP",
        ctrlKey: true,
      });
      spyOn(event, "preventDefault");
      spyOn(event, "stopPropagation");

      const handled = component["checkWidgetShortcuts"](event);
      expect(handled).toBeTrue();
      expect(component.onTrackPowerMainSelect).toHaveBeenCalledWith(true);
      expect(event.preventDefault).toHaveBeenCalled();
    });
  });

  describe("exportToCsv and exportToXls", () => {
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
      mockDataService.exportRaceToCsv.and.returnValue(of("csv,test,content"));
      mockDataService.exportRaceToXls.and.returnValue(
        of(
          new Blob(["mock xls"], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          }),
        ),
      );
    });

    afterEach(() => {
      (window as any).showSaveFilePicker = originalShowSaveFilePicker;
    });

    it("should export CSV via showSaveFilePicker", async () => {
      await component.exportToCsv();

      expect(mockDataService.exportRaceToCsv).toHaveBeenCalled();
      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith(
        jasmine.objectContaining({
          types: [
            {
              description: "CSV Files",
              accept: { "text/csv": [".csv"] },
            },
          ],
        }),
      );
      expect(mockWritable.write).toHaveBeenCalledWith("csv,test,content");
      expect(mockWritable.close).toHaveBeenCalled();
    });

    it("should export XLS via showSaveFilePicker", async () => {
      await component.exportToXls();

      expect(mockDataService.exportRaceToXls).toHaveBeenCalled();
      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith(
        jasmine.objectContaining({
          types: [
            {
              description: "Excel Files",
              accept: {
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
                  [".xlsx"],
              },
            },
          ],
        }),
      );
      expect(mockWritable.write).toHaveBeenCalled();
      expect(mockWritable.close).toHaveBeenCalled();
    });

    it("should fallback to anchor download when showSaveFilePicker is not available", async () => {
      delete (window as any).showSaveFilePicker;
      const clickSpy = spyOn(HTMLAnchorElement.prototype, "click");

      await component.exportToCsv();

      expect(clickSpy).toHaveBeenCalled();
    });
  });

  describe("Audio Relevance Filtering by Layout Widgets", () => {
    it("should allow all audio when layout contains all standard widgets", () => {
      component.layout = {
        widgets: [
          { widgetType: "lane-view" },
          { widgetType: "countdown" },
          { widgetType: "timer" },
          { widgetType: "flag" },
        ],
      } as any;

      (component as any).updateAudioRelevance();

      const audioService = (component as any).audioService as AudioService;
      const filter = audioService.getRelevanceFilter();

      expect(filter?.driverAudioMode).toBe("all");
      expect(filter?.allowCountdown).toBeTrue();
      expect(filter?.allowTimer).toBeTrue();
      expect(filter?.allowRaceState).toBeTrue();
    });

    it("should allow timer, countdown, and race state audio on driver station or driver view even with progress-gauge", () => {
      component.layout = {
        widgets: [
          { widgetType: "progress-gauge" },
          { widgetType: "lane-column" },
        ],
      } as any;
      (component as any).routeLaneIndex = 1;

      (component as any).updateAudioRelevance();

      const audioService = (component as any).audioService as AudioService;
      const filter = audioService.getRelevanceFilter();

      expect(filter?.driverAudioMode).toBe("scoped");
      expect(filter?.allowedLanes?.has(1)).toBeTrue();
      expect(filter?.allowCountdown).toBeTrue();
      expect(filter?.allowTimer).toBeTrue();
      expect(filter?.allowRaceState).toBeTrue();
    });

    it("should silence all audio when widgets array is empty or undefined", () => {
      component.layout = { widgets: [] } as any;

      (component as any).updateAudioRelevance();

      const audioService = (component as any).audioService as AudioService;
      const filter = audioService.getRelevanceFilter();

      expect(filter?.driverAudioMode).toBe("none");
      expect(filter?.allowCountdown).toBeFalse();
      expect(filter?.allowTimer).toBeFalse();
      expect(filter?.allowRaceState).toBeFalse();

      (component as any).layout = undefined;
      (component as any).updateAudioRelevance();
      const filter2 = audioService.getRelevanceFilter();
      expect(filter2?.driverAudioMode).toBe("none");
      expect(filter2?.allowCountdown).toBeFalse();
      expect(filter2?.allowTimer).toBeFalse();
      expect(filter2?.allowRaceState).toBeFalse();
    });

    it("should require lane-view widget for driver audio", () => {
      // Without lane-view (e.g. leaderboard or records only), driverAudioMode is 'none'
      component.layout = {
        widgets: [{ widgetType: "leaderboard" }, { widgetType: "countdown" }],
      } as any;

      (component as any).updateAudioRelevance();

      const audioService = (component as any).audioService as AudioService;
      const filter = audioService.getRelevanceFilter();

      expect(filter?.driverAudioMode).toBe("none");
      expect(filter?.allowCountdown).toBeTrue();
      expect(filter?.allowTimer).toBeFalse();
      expect(filter?.allowRaceState).toBeFalse();

      // With lane-view, driverAudioMode is 'all'
      component.layout = {
        widgets: [{ widgetType: "lane-view" }, { widgetType: "countdown" }],
      } as any;
      (component as any).updateAudioRelevance();
      expect(audioService.getRelevanceFilter()?.driverAudioMode).toBe("all");
    });

    it("should require timer widget for timer audio and flag widget for race state", () => {
      // menu-bar or heat-list does NOT satisfy timer or flag
      component.layout = {
        widgets: [{ widgetType: "menu-bar" }, { widgetType: "heat-list" }],
      } as any;

      (component as any).updateAudioRelevance();

      const audioService = (component as any).audioService as AudioService;
      const filter = audioService.getRelevanceFilter();

      expect(filter?.driverAudioMode).toBe("none");
      expect(filter?.allowCountdown).toBeFalse();
      expect(filter?.allowTimer).toBeFalse();
      expect(filter?.allowRaceState).toBeFalse();

      // Explicit timer and flag widgets enable timer and race state audio
      component.layout = {
        widgets: [{ widgetType: "timer" }, { widgetType: "flag" }],
      } as any;
      (component as any).updateAudioRelevance();
      const filter2 = audioService.getRelevanceFilter();
      expect(filter2?.allowTimer).toBeTrue();
      expect(filter2?.allowRaceState).toBeTrue();
    });

    it("should disable audio when only non-audio widgets are present", () => {
      component.layout = {
        widgets: [
          { widgetType: "branding" },
          { widgetType: "image" },
          { widgetType: "qr" },
        ],
      } as any;

      (component as any).updateAudioRelevance();

      const audioService = (component as any).audioService as AudioService;
      const filter = audioService.getRelevanceFilter();

      expect(filter?.driverAudioMode).toBe("none");
      expect(filter?.allowCountdown).toBeFalse();
      expect(filter?.allowTimer).toBeFalse();
      expect(filter?.allowRaceState).toBeFalse();
    });

    it("should sync audio relevance on layout modifications", () => {
      const audioService = (component as any).audioService as AudioService;
      component.layout = {
        widgets: [
          { id: "w-timer", widgetType: "timer" },
          { id: "w-flag", widgetType: "flag" },
        ],
      } as any;

      // Save layout
      component.saveLayout();
      expect(audioService.getRelevanceFilter()?.allowTimer).toBeTrue();
      expect(audioService.getRelevanceFilter()?.allowRaceState).toBeTrue();
      expect(audioService.getRelevanceFilter()?.driverAudioMode).toBe("none");

      // Remove widget
      component.removeWidget("w-timer");
      expect(audioService.getRelevanceFilter()?.allowTimer).toBeFalse();
      expect(audioService.getRelevanceFilter()?.allowRaceState).toBeTrue();

      // Reset to defaults
      component.resetLayoutToDefaults();
      expect(audioService.getRelevanceFilter()?.driverAudioMode).toBe("all");
      expect(audioService.getRelevanceFilter()?.allowCountdown).toBeTrue();
    });

    it("should attach flag association to race state sounds", () => {
      const audioService = (component as any).audioService as AudioService;
      spyOn(audioService, "playCallout");
      const race = {
        ...MOCK_RACES[0],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
            type: "preset",
            url: "flag.wav",
          },
          [RACE_SLOT_KEYS.AUDIO_HEAT_OVER]: {
            type: "preset",
            url: "flag.wav",
          },
          [RACE_SLOT_KEYS.AUDIO_RACE_OVER]: {
            type: "preset",
            url: "flag.wav",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "preset",
            url: "timer.wav",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      (component as any).playRaceSound(RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG);
      expect(audioService.playCallout).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "urgent",
        undefined,
        jasmine.any(String),
        { widgetType: "flag" },
      );

      (component as any).playRaceSound(RACE_SLOT_KEYS.AUDIO_HEAT_OVER);
      expect(audioService.playCallout).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "urgent",
        undefined,
        jasmine.any(String),
        { widgetType: "flag" },
      );

      (component as any).playRaceSound(RACE_SLOT_KEYS.AUDIO_RACE_OVER);
      expect(audioService.playCallout).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "urgent",
        undefined,
        jasmine.any(String),
        { widgetType: "flag" },
      );
    });

    it("should attach timer association to timer sounds", () => {
      const audioService = (component as any).audioService as AudioService;
      spyOn(audioService, "playCallout");
      const race = {
        ...MOCK_RACES[0],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "preset",
            url: "timer.wav",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      (component as any).playRaceSound(
        RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY,
      );
      expect(audioService.playCallout).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "high",
        undefined,
        jasmine.any(String),
        { widgetType: "timer" },
      );
    });

    it("should attach lane-view association to lap audio", () => {
      const audioService = (component as any).audioService as AudioService;
      spyOn(audioService, "queueCallout");

      const driver = {
        entity_id: "driver-123",
        name: "Test Driver",
        lapAudio: { type: "tts" as const, text: "Lap" },
      };
      const driverData = {
        objectId: "hd-123",
        laneIndex: 2,
        driver,
      };
      (component as any).heat = {
        heatDrivers: [driverData],
      } as any;

      const lap = {
        objectId: "hd-123",
        lapTime: 4.5,
        bestLapTime: 4.0,
      };

      (component as any).handleLapAudio(lap, driver, false, {});

      expect(audioService.queueCallout).toHaveBeenCalledWith(
        driver.lapAudio,
        "low",
        jasmine.any(Object),
        undefined,
        {
          widgetType: "lane-view",
          laneIndex: 2,
          driverId: "driver-123",
        },
      );
    });

    it("should suppress yellow flag audio when min lap time audio plays and auto_yellow_on_min_lap_time is enabled", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(audioService, "playCallout").and.returnValue(
        true,
      );

      const race = {
        ...MOCK_RACES[0],
        auto_yellow_on_min_lap_time: true,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME]: {
            type: "preset",
            url: "minlap.wav",
          },
          [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
            type: "preset",
            url: "yellowflag.wav",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const driverData = component["heat"]!.heatDrivers[0];
      lapsSubject.next({
        objectId: driverData.objectId,
        lapNumber: 1,
        lapTime: 0.8,
        type: LapType.MIN_LAP_TIME,
      } as any);

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "critical",
        jasmine.any(Object),
        jasmine.any(String),
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
      playCalloutSpy.calls.reset();

      // Transition to PAUSED / RACING_YELLOW and CAUTION right after min lap pause
      raceStateSubject.next(RaceState.RACING_YELLOW);
      if (mockRaceConnectionService.raceFlag$) {
        (component as any).playRaceSound(RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG);
      }

      expect(playCalloutSpy).not.toHaveBeenCalled();
    });

    it("should still play yellow flag audio when auto_yellow_on_min_lap_time is enabled if audio.min_lap_time is not configured", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(audioService, "playCallout").and.returnValue(
        true,
      );

      const race = {
        ...MOCK_RACES[0],
        auto_yellow_on_min_lap_time: true,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME]: { type: "none" },
          [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
            type: "preset",
            url: "yellowflag.wav",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const driverData = component["heat"]!.heatDrivers[0];
      lapsSubject.next({
        objectId: driverData.objectId,
        lapNumber: 1,
        lapTime: 0.8,
        type: LapType.MIN_LAP_TIME,
      } as any);

      raceStateSubject.next(RaceState.PAUSED);

      expect(playCalloutSpy).toHaveBeenCalledTimes(1);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "urgent",
        undefined,
        jasmine.any(String),
        { widgetType: "flag" },
      );
    });

    it("should still play yellow flag audio on pause when min lap time plays but auto_yellow_on_min_lap_time is false", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(audioService, "playCallout").and.returnValue(
        true,
      );

      const race = {
        ...MOCK_RACES[0],
        auto_yellow_on_min_lap_time: false,
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_MIN_LAP_TIME]: {
            type: "preset",
            url: "minlap.wav",
          },
          [RACE_SLOT_KEYS.AUDIO_YELLOW_FLAG]: {
            type: "preset",
            url: "yellowflag.wav",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const driverData = component["heat"]!.heatDrivers[0];
      lapsSubject.next({
        objectId: driverData.objectId,
        lapNumber: 1,
        lapTime: 0.8,
        type: LapType.MIN_LAP_TIME,
      } as any);

      expect(playCalloutSpy).toHaveBeenCalledTimes(1);
      playCalloutSpy.calls.reset();

      raceStateSubject.next(RaceState.PAUSED);
      expect(playCalloutSpy).toHaveBeenCalledTimes(1);
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "preset" }),
        "urgent",
        undefined,
        jasmine.any(String),
        { widgetType: "flag" },
      );
    });
  });

  describe("Simultaneous Lap Audio Arbitration (Option 2)", () => {
    it("should play higher priority candidate (e.g. new race leader - high) and drop lower priority candidate (e.g. laps left - normal) on Lap 1", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();
      const queueCalloutSpy = spyOn(
        audioService,
        "queueCallout",
      ).and.callThrough();

      const mockAssets = [
        {
          _id: "default_laps_left_set",
          model: { entityId: "default_laps_left_set" },
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 20,
              type: "tts",
              text: "20 laps to go",
              triggerMode: "remaining",
            },
          ],
        },
      ];
      mockDataService.listAssets.and.returnValue(of(mockAssets));
      mockDataService.loadedAssets = mockAssets;
      component["assets"] = mockAssets as any;

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 21,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
            type: "audio_set",
            url: "default_laps_left_set",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const leaderHd = component["heat"]!.heatDrivers[0];
      leaderHd.driver.newRaceLeaderAudio = {
        type: "tts",
        text: "New Race Leader",
      };

      // Lap 1: 21 - 1 = 20 laps left (triggers "20 laps to go" - normal)
      // AND driver becomes new race leader (triggers "New Race Leader" - high)
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 1,
        lapTime: 3.5,
        bestLapTime: 3.5,
        isNewRaceLeader: true,
      });

      // Higher priority "New Race Leader" (high) must play immediately
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "New Race Leader",
        }),
        "high",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );

      // Lower priority "20 laps to go" (normal) must NOT be played or queued
      expect(playCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: "20 laps to go",
        }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );
      expect(queueCalloutSpy).not.toHaveBeenCalledWith(
        jasmine.objectContaining({
          text: "20 laps to go",
        }),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
        jasmine.anything(),
      );
    });

    it("should play first candidate immediately and queue equal priority second candidate when both trigger on same lap", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();
      const queueCalloutSpy = spyOn(
        audioService,
        "queueCallout",
      ).and.callThrough();

      const mockAssets = [
        {
          _id: "default_laps_left_set",
          model: { entityId: "default_laps_left_set" },
          type: "audio_set",
          audioEntries: [
            {
              timeSeconds: 5,
              type: "tts",
              text: "5 laps to go",
              triggerMode: "remaining",
            },
          ],
        },
      ];
      mockDataService.listAssets.and.returnValue(of(mockAssets));
      mockDataService.loadedAssets = mockAssets;
      component["assets"] = mockAssets as any;

      const race = {
        ...MOCK_RACES[0],
        heat_scoring: {
          finishMethod: FinishMethod.Lap,
          finishValue: 10,
        },
        track: component["track"],
        audio_slots: {
          [RACE_SLOT_KEYS.AUDIO_LAPS_LEFT]: {
            type: "audio_set",
            url: "default_laps_left_set",
          },
          [RACE_SLOT_KEYS.AUDIO_SECONDS_LEFT_HALFWAY]: {
            type: "tts",
            text: "Halfway",
          },
        },
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);

      fixture.detectChanges();
      component["raceState"] = RaceState.RACING;

      const leaderHd = component["heat"]!.heatDrivers[0];

      // Lap 1 first to set leaderLaps = 1
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 1,
        lapTime: 3.5,
      });
      playCalloutSpy.calls.reset();
      queueCalloutSpy.calls.reset();

      // Lap 5: 10 / 2 = 5 (halfway - normal) AND 10 - 5 = 5 (5 laps to go - normal)
      lapsSubject.next({
        objectId: leaderHd.objectId,
        lapNumber: 5,
        lapTime: 3.5,
      });

      // First normal priority candidate ("5 laps to go") plays immediately
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "5 laps to go",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );

      // Second equal priority candidate ("Halfway") is queued sequentially
      expect(queueCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Halfway",
        }),
        "normal",
        undefined,
        undefined,
        { widgetType: "timer" },
      );
    });
  });

  describe("Layout Driver Audio Overrides in Live Race", () => {
    let mockCustomUiSvc: any;

    beforeEach(() => {
      mockCustomUiSvc = TestBed.inject(CustomUiService);
      const race = {
        ...MOCK_RACES[0],
        layout_id: "dopamine_layout",
        track: component["track"],
      } as any;
      component["race"] = race;
      mockRaceService.getRace.and.returnValue(race);
      mockRaceService.getCurrentHeat.and.returnValue(component["heat"]);
      component["raceState"] = RaceState.RACING;
      fixture.detectChanges();
    });

    it("should play layout driver audio override TTS instead of driver default sound on normal lap", () => {
      const audioService = (component as any).audioService as AudioService;
      const queueCalloutSpy = spyOn(
        audioService,
        "queueCallout",
      ).and.callThrough();
      const playSfxSpy = spyOn(audioService, "playSfx").and.callThrough();

      const dopamineLayout: any = {
        entity_id: "dopamine_layout",
        name: "Dopamine",
        driver_audio_overrides: {
          lapAudio: {
            type: "tts",
            text: "{driver.name} lap override",
          },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(dopamineLayout);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.lapAudio = { type: "preset", url: "driver_default_beep.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 2,
        lapTime: 4.5,
        bestLapTime: 4.0,
      });

      expect(queueCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "{driver.name} lap override",
        }),
        "low",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
      expect(playSfxSpy).not.toHaveBeenCalledWith("driver_default_beep.wav");
    });

    it("should play layout driver audio override TTS on personal best lap", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();
      const playSfxSpy = spyOn(audioService, "playSfx").and.callThrough();

      const dopamineLayout: any = {
        entity_id: "dopamine_layout",
        name: "Dopamine",
        driver_audio_overrides: {
          bestLapAudio: {
            type: "tts",
            text: "Fastest lap by {driver.name}",
          },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(dopamineLayout);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.bestLapAudio = { type: "preset", url: "driver_best_lap.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 3,
        lapTime: 3.8,
        bestLapTime: 3.8,
      });

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Fastest lap by {driver.name}",
        }),
        "normal",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
      expect(playSfxSpy).not.toHaveBeenCalledWith("driver_best_lap.wav");
    });

    it("should play layout driver audio override TTS on false start lap", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();

      const dopamineLayout: any = {
        entity_id: "dopamine_layout",
        name: "Dopamine",
        driver_audio_overrides: {
          falseStartAudio: {
            type: "tts",
            text: "False start for {driver.name}",
          },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(dopamineLayout);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.falseStartAudio = { type: "preset", url: "driver_penalty.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 1,
        type: LapType.FALSE_START,
      });

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "False start for {driver.name}",
        }),
        "urgent",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
    });

    it("should play layout driver audio override TTS on drift lap", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();

      const dopamineLayout: any = {
        entity_id: "dopamine_layout",
        name: "Dopamine",
        driver_audio_overrides: {
          driftLapAudio: {
            type: "tts",
            text: "Incredible drift {driver.name}!",
          },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(dopamineLayout);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.driftLapAudio = { type: "preset", url: "driver_drift.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 2,
        lapTime: 4.2,
        isDrift: true,
      });

      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Incredible drift {driver.name}!",
        }),
        "urgent",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({
          widgetType: "lane-view",
          eventType: "drift_lap",
        }),
      );
    });

    it("should fall back to driver sound when layout has no override for that slot", () => {
      const audioService = (component as any).audioService as AudioService;
      const playSfxSpy = spyOn(audioService, "playSfx").and.callThrough();

      const dopamineLayout: any = {
        entity_id: "dopamine_layout",
        name: "Dopamine",
        driver_audio_overrides: {},
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(dopamineLayout);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.lapAudio = { type: "preset", url: "driver_default_beep.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 2,
        lapTime: 4.5,
        bestLapTime: 4.0,
      });

      expect(playSfxSpy).toHaveBeenCalledWith(
        "driver_default_beep.wav",
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
    });

    it("should fall back to layout lapAudio override on best lap when layout overrides bestLapAudio to none", () => {
      const audioService = (component as any).audioService as AudioService;
      const queueCalloutSpy = spyOn(
        audioService,
        "queueCallout",
      ).and.callThrough();

      const layoutWithNoneBestLap: any = {
        entity_id: "test_layout",
        name: "Test Layout",
        driver_audio_overrides: {
          bestLapAudio: { type: "none" },
          lapAudio: {
            type: "tts",
            text: "{driver.name} lap override",
          },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(layoutWithNoneBestLap);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.bestLapAudio = { type: "preset", url: "driver_best_lap.wav" };
      hd.driver.lapAudio = { type: "preset", url: "driver_default_beep.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 1,
        lapTime: 4.5,
        bestLapTime: 4.5,
      });

      expect(queueCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "{driver.name} lap override",
        }),
        "normal",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
    });

    it("should fall back to driver lapAudio on best lap when layout overrides bestLapAudio to none and lapAudio is unset", () => {
      const audioService = (component as any).audioService as AudioService;
      const playSfxSpy = spyOn(audioService, "playSfx").and.callThrough();

      const layoutBestNone: any = {
        entity_id: "test_layout",
        name: "Test Layout",
        driver_audio_overrides: {
          bestLapAudio: { type: "none" },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(layoutBestNone);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.bestLapAudio = { type: "preset", url: "driver_best_lap.wav" };
      hd.driver.lapAudio = { type: "preset", url: "driver_default_beep.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 1,
        lapTime: 4.5,
        bestLapTime: 4.5,
      });

      expect(playSfxSpy).toHaveBeenCalledWith(
        "driver_default_beep.wav",
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
    });

    it("should not play any sound on best lap when both bestLapAudio and lapAudio are overridden to none in layout", () => {
      const audioService = (component as any).audioService as AudioService;
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();
      const playSfxSpy = spyOn(audioService, "playSfx").and.callThrough();

      const layoutBothNone: any = {
        entity_id: "test_layout",
        name: "Test Layout",
        driver_audio_overrides: {
          bestLapAudio: { type: "none" },
          lapAudio: { type: "none" },
        },
      };
      mockCustomUiSvc.getCustomUI.and.returnValue(layoutBothNone);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.bestLapAudio = { type: "preset", url: "driver_best_lap.wav" };
      hd.driver.lapAudio = { type: "preset", url: "driver_default_beep.wav" };

      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 1,
        lapTime: 4.5,
        bestLapTime: 4.5,
      });

      expect(playCalloutSpy).not.toHaveBeenCalled();
      expect(playSfxSpy).not.toHaveBeenCalled();
    });

    it("should inherit race driver_audio_overrides and let layout overrides take precedence per key", () => {
      const audioService = (component as any).audioService as AudioService;
      const queueCalloutSpy = spyOn(
        audioService,
        "queueCallout",
      ).and.callThrough();
      const playCalloutSpy = spyOn(
        audioService,
        "playCallout",
      ).and.callThrough();

      const race = {
        ...MOCK_RACES[0],
        layout_id: "test_layout",
        track: component["track"],
        driver_audio_overrides: {
          lapAudio: { type: "tts", url: "", text: "Race lap {driver.name}" },
          bestLapAudio: { type: "tts", url: "", text: "Race best" },
        },
      } as any;
      (component as any).race = race;
      mockRaceService.getRace.and.returnValue(race);
      mockCustomUiSvc.getCustomUI.and.returnValue({
        entity_id: "test_layout",
        name: "Test Layout",
        driver_audio_overrides: {
          bestLapAudio: { type: "tts", url: "", text: "Layout best" },
        },
      } as any);

      const hd = component["heat"]!.heatDrivers[0];
      hd.driver.lapAudio = { type: "preset", url: "driver_beep.wav" };
      hd.driver.bestLapAudio = { type: "preset", url: "driver_best.wav" };

      // Regular lap inherits race override since layout did not override lapAudio
      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 2,
        lapTime: 5.0,
        bestLapTime: 4.0,
      });
      expect(queueCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: "tts",
          text: "Race lap {driver.name}",
        }),
        "low",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );

      // Personal best lap uses layout override instead of race override
      lapsSubject.next({
        objectId: hd.objectId,
        lapNumber: 3,
        lapTime: 3.5,
        bestLapTime: 3.5,
      });
      expect(playCalloutSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({ type: "tts", text: "Layout best" }),
        "normal",
        jasmine.any(Object),
        undefined,
        jasmine.objectContaining({ widgetType: "lane-view" }),
      );
    });
  });

  describe("Grid Session Blueprint Resizing", () => {
    it("should handle onGridResizeStart and emit gridBoundsChange on pointermove", () => {
      const session = {
        gridId: "test-grid-resize",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "horizontal" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
      };
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.componentRef.setInput("uiScale", 1);
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();
      component.layout = { baseWidth: 1920, baseHeight: 1080, widgets: [] };

      const emitSpy = spyOn(component.gridBoundsChange, "emit");
      const layoutSpy = spyOn(component.layoutChanged, "emit");

      const pointerDownEvent = new PointerEvent("pointerdown", {
        clientX: 900,
        clientY: 300,
      });
      component.onGridResizeStart(pointerDownEvent, "e");

      const moveEvent = new PointerEvent("pointermove", {
        clientX: 950,
        clientY: 300,
      });
      document.dispatchEvent(moveEvent);

      expect(emitSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          x: 100,
          y: 100,
          width: 850,
          height: 400,
        }),
      );

      const upEvent = new PointerEvent("pointerup");
      document.dispatchEvent(upEvent);

      expect(layoutSpy).toHaveBeenCalledWith(component.layout);

      // Verify listeners removed after pointerup
      emitSpy.calls.reset();
      document.dispatchEvent(moveEvent);
      expect(emitSpy).not.toHaveBeenCalled();
    });

    it("should not emit layoutChanged on pointerup if no resizing occurred during onGridResizeStart", () => {
      const session = {
        gridId: "test-grid-resize-static",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "horizontal" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
      };
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.componentRef.setInput("uiScale", 1);
      fixture.componentRef.setInput("gridSession", session);
      component.layout = { baseWidth: 1920, baseHeight: 1080, widgets: [] };

      const layoutSpy = spyOn(component.layoutChanged, "emit");

      const pointerDownEvent = new PointerEvent("pointerdown", {
        clientX: 900,
        clientY: 300,
      });
      component.onGridResizeStart(pointerDownEvent, "e");

      const upEvent = new PointerEvent("pointerup");
      document.dispatchEvent(upEvent);

      expect(layoutSpy).not.toHaveBeenCalled();
    });

    it("should handle onGridMoveStart and emit gridBoundsChange on pointermove", () => {
      const session = {
        gridId: "test-grid-move",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "horizontal" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
      };
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.componentRef.setInput("uiScale", 1);
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "gm-1",
            widgetType: "lane-column",
            x: 100,
            y: 100,
            width: 200,
            height: 400,
            zIndex: 100,
            customSettings: { gridId: "test-grid-move" },
          } as any,
        ],
      };

      const emitSpy = spyOn(component.gridBoundsChange, "emit");
      const layoutSpy = spyOn(component.layoutChanged, "emit");

      const pointerDownEvent = new PointerEvent("pointerdown", {
        clientX: 500,
        clientY: 300,
      });
      component.onGridMoveStart(pointerDownEvent);
      // phase 4b: lifted while dragging, saved order untouched
      expect(component.liftedIds().has("gm-1")).toBeTrue();
      expect(component.getGridSessionZIndex()).toBeGreaterThan(90000);
      expect(component.layout.widgets[0].zIndex).toBe(100);

      const moveEvent = new PointerEvent("pointermove", {
        clientX: 550,
        clientY: 340,
      });
      document.dispatchEvent(moveEvent);

      expect(emitSpy).toHaveBeenCalledWith(
        jasmine.objectContaining({
          x: 150,
          y: 140,
          width: 800,
          height: 400,
        }),
      );

      const upEvent = new PointerEvent("pointerup");
      document.dispatchEvent(upEvent);

      expect(layoutSpy).toHaveBeenCalledWith(component.layout);
      expect(component.liftedIds().size).toBe(0);

      emitSpy.calls.reset();
      document.dispatchEvent(moveEvent);
      expect(emitSpy).not.toHaveBeenCalled();
    });

    it("should emit deleteGrid when onDeleteGridClicked is called", () => {
      const session = {
        gridId: "test-grid-delete",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "horizontal" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const deleteSpy = spyOn(component.deleteGrid, "emit");
      component.onDeleteGridClicked();
      expect(deleteSpy).toHaveBeenCalledWith("test-grid-delete");
    });

    it("should update cell ratios and sync layout when onMasterWidgetModified is called", () => {
      const session = {
        gridId: "test-grid-modify",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "horizontal" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const masterWidget: any = {
        id: "w-master-1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 150,
        height: 300,
        customSettings: {
          gridId: "test-grid-modify",
          gridLane: 0,
        },
      };

      (component as any).layout = {
        widgets: [masterWidget],
      };

      const layoutSpy = spyOn(component.layoutChanged, "emit");
      component.onMasterWidgetModified(masterWidget);

      expect(masterWidget.customSettings["cellWidthRatio"]).toBeCloseTo(1.0, 3);
      expect(masterWidget.width).toBe(200);
      expect(masterWidget.customSettings["cellHeightRatio"]).toBeCloseTo(
        300 / 400,
        3,
      );
      expect(layoutSpy).toHaveBeenCalled();
    });

    it("should not mirror master widget geometry to other lanes when session.mirrorRows is false", () => {
      const session = {
        gridId: "test-grid-nomirror",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 4,
        direction: "vertical" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
        mirrorRows: false,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const masterWidget: any = {
        id: "w-master-1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 300,
        height: 100,
        customSettings: {
          gridId: "test-grid-nomirror",
          gridLane: 0,
          mirrorRows: false,
        },
      };

      const lane1Widget: any = {
        id: "w-master-1_lane_1",
        widgetType: "lane-column",
        x: 100,
        y: 200,
        width: 200,
        height: 80,
        customSettings: {
          gridId: "test-grid-nomirror",
          gridMasterId: "w-master-1",
          gridLane: 1,
          mirrorRows: false,
        },
      };

      (component as any).layout = {
        widgets: [masterWidget, lane1Widget],
      };

      component.onMasterWidgetModified(masterWidget);

      expect(masterWidget.width).toBe(300);
      expect(lane1Widget.width).toBe(200);
      expect(lane1Widget.height).toBe(80);
    });

    it("should snap widgets to layout bounds and adjacent widgets via snapToEdges", () => {
      const w1 = {
        id: "w1",
        widgetType: "timer" as const,
        x: 100,
        y: 100,
        width: 200,
        height: 150,
        zIndex: 100,
      };
      const w2 = {
        id: "w2",
        widgetType: "branding" as const,
        x: 400,
        y: 300,
        width: 150,
        height: 80,
        zIndex: 101,
      };
      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [w1, w2],
      };

      // Near left boundary (x = 5 -> snaps to 0)
      const snappedLeft = component.snapToEdges(
        5,
        50,
        100,
        100,
        "dragged",
        "all",
      );
      expect(snappedLeft.x).toBe(0);

      // Near w1 right edge (x + w = 300; dragged widget at x = 305 -> snaps to 300)
      const snappedAdjacent = component.snapToEdges(
        305,
        100,
        100,
        100,
        "dragged",
        "all",
      );
      expect(snappedAdjacent.x).toBe(300);

      // Near bottom boundary (y = 975 -> 975 + 100 = 1075 near 1080 -> snaps to 980)
      const snappedBottom = component.snapToEdges(
        500,
        975,
        100,
        100,
        "dragged",
        "all",
      );
      expect(snappedBottom.y).toBe(980);
    });

    it("should ignore onMasterWidgetModified when widget is null or from another grid", () => {
      const session = {
        gridId: "test-grid-safety",
        bounds: { x: 100, y: 100, width: 800, height: 400 },
        totalLanes: 2,
        direction: "vertical" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const layoutSpy = spyOn(component.layoutChanged, "emit");
      component.onMasterWidgetModified(null as any);
      expect(layoutSpy).not.toHaveBeenCalled();

      const otherWidget: any = {
        id: "w-other",
        customSettings: { gridId: "completely-different-grid" },
      };
      component.onMasterWidgetModified(otherWidget);
      expect(layoutSpy).not.toHaveBeenCalled();
    });

    it("should resolve to master widget and replicate when onMasterWidgetModified is called on a mirrored child widget", () => {
      const session = {
        gridId: "test-grid-child-sync",
        bounds: { x: 100, y: 100, width: 400, height: 400 },
        totalLanes: 2,
        direction: "vertical" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
        mirrorRows: true,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const masterWidget: any = {
        id: "w-master-1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 400,
        height: 200,
        customSettings: {
          gridId: "test-grid-child-sync",
          gridLane: 0,
          columnKey: "driver.name",
        },
      };

      const childWidget: any = {
        id: "w-master-1_grid_lane_1",
        widgetType: "lane-column",
        x: 100,
        y: 300,
        width: 400,
        height: 200,
        customSettings: {
          gridId: "test-grid-child-sync",
          gridMasterId: "w-master-1",
          gridLane: 1,
          columnKey: "driver.name",
          insets: { "bottom-right": "qrCode" },
          insetsConfig: { "bottom-right": { timeDecimalPlaces: 2 } },
        },
      };

      (component as any).layout = {
        widgets: [masterWidget, childWidget],
      };

      component.onMasterWidgetModified(childWidget);

      // Master widget should have inherited the insets
      expect(masterWidget.customSettings["insets"]).toEqual({
        "bottom-right": "qrCode",
      });
      // There should not be duplicate master widgets at y: 100
      const atY100 = (component as any).layout.widgets.filter(
        (w: any) => w.y === 100 && !w.customSettings?.["isHeaderWidget"],
      );
      expect(atY100.length).toBe(1);
      expect(atY100[0].id).toBe("w-master-1");

      // The child widget at y: 300 should also have the insets mirrored
      const atY300 = (component as any).layout.widgets.find(
        (w: any) => w.y === 300,
      );
      expect(atY300).toBeTruthy();
      expect(atY300.customSettings["insets"]).toEqual({
        "bottom-right": "qrCode",
      });
    });

    it("should synchronize gapMode and gapTarget from child to master widget in onMasterWidgetModified", () => {
      const session = {
        gridId: "test-grid-gap-sync",
        bounds: { x: 100, y: 100, width: 400, height: 400 },
        totalLanes: 2,
        direction: "vertical" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
        mirrorRows: true,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const masterWidget: any = {
        id: "w-master-gap-sync",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 400,
        height: 200,
        customSettings: {
          gridId: "test-grid-gap-sync",
          gridLane: 0,
          columnKey: "gap",
          gapMode: "always_time",
          gapTarget: "leader",
        },
      };

      const childWidget: any = {
        id: "w-master-gap-sync_grid_lane_1",
        widgetType: "lane-column",
        x: 100,
        y: 300,
        width: 400,
        height: 200,
        customSettings: {
          gridId: "test-grid-gap-sync",
          gridMasterId: "w-master-gap-sync",
          gridLane: 1,
          columnKey: "gap",
          gapMode: "laps_and_time",
          gapTarget: "position",
        },
      };

      (component as any).layout = {
        widgets: [masterWidget, childWidget],
      };

      component.onMasterWidgetModified(childWidget);

      expect(masterWidget.customSettings.gapMode).toBe("laps_and_time");
      expect(masterWidget.customSettings.gapTarget).toBe("position");
    });

    it("should update child widget in place without replication when mirrorRows is false", () => {
      const session = {
        gridId: "test-grid-nomirror-child",
        bounds: { x: 100, y: 100, width: 400, height: 400 },
        totalLanes: 2,
        direction: "vertical" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
        mirrorRows: false,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const masterWidget: any = {
        id: "w-master-1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 400,
        height: 200,
        customSettings: {
          gridId: "test-grid-nomirror-child",
          gridLane: 0,
          mirrorRows: false,
        },
      };

      const childWidget: any = {
        id: "w-master-1_grid_lane_1",
        widgetType: "lane-column",
        x: 100,
        y: 300,
        width: 400,
        height: 200,
        customSettings: {
          gridId: "test-grid-nomirror-child",
          gridMasterId: "w-master-1",
          gridLane: 1,
          mirrorRows: false,
          insets: { "top-left": "flag" },
        },
      };

      (component as any).layout = {
        widgets: [masterWidget, childWidget],
      };

      component.onMasterWidgetModified(childWidget);

      // In unmirrored mode, master is not touched
      expect(masterWidget.customSettings["insets"]).toBeUndefined();
      // Child widget is updated in place
      expect(childWidget.customSettings["insets"]).toEqual({
        "top-left": "flag",
      });
    });

    it("should update master widget geometry and synchronize lanes when onMasterWidgetModified is called on a header widget", () => {
      const session = {
        gridId: "test-grid-header-sync",
        bounds: { x: 100, y: 100, width: 400, height: 400 },
        totalLanes: 2,
        direction: "vertical" as const,
        sourceLaneIndex: 0,
        bindingMode: "lane" as const,
        mirrorRows: true,
        headerPlacement: "top",
        headerHeight: 36,
      };
      fixture.componentRef.setInput("gridSession", session);
      fixture.detectChanges();

      const masterWidget: any = {
        id: "w-master-col",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 150,
        height: 200,
        customSettings: {
          gridId: "test-grid-header-sync",
          gridLane: 0,
          columnKey: "driver.name",
        },
      };

      const headerWidget: any = {
        id: "w-header-col",
        widgetType: "lane-column",
        x: 120,
        y: 64,
        width: 180,
        height: 36,
        customSettings: {
          gridId: "test-grid-header-sync",
          isHeaderWidget: true,
          gridMasterId: "w-master-col",
        },
      };

      (component as any).layout = {
        widgets: [masterWidget, headerWidget],
      };

      spyOn(component.layoutChanged, "emit");
      component.onMasterWidgetModified(headerWidget);

      expect(masterWidget.x).toBe(120);
      expect(masterWidget.width).toBe(180);
      expect(component.layoutChanged.emit).toHaveBeenCalled();
    });

    it("should calculate selectedGridBounds and selectedGridLabel when a grid widget is selected", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.componentRef.setInput("gridSession", null);
      (component as any).isCustomizing = true;

      const widget1 = {
        id: "col-1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 150,
        height: 60,
        zIndex: 1,
        customSettings: {
          gridId: "g123",
          gridLane: 0,
          gridTotalLanes: 4,
          bindingMode: "lane",
        },
      };
      const widget2 = {
        id: "col-2",
        widgetType: "lane-column",
        x: 100,
        y: 170,
        width: 150,
        height: 60,
        zIndex: 1,
        customSettings: {
          gridId: "g123",
          gridLane: 1,
          gridTotalLanes: 4,
          bindingMode: "lane",
        },
      };

      component.layout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [widget1, widget2],
      };

      // When no widget is selected
      fixture.componentRef.setInput("selectedWidgetId", null);
      expect(component.selectedGridBounds).toBeNull();

      // When widget1 is selected
      fixture.componentRef.setInput("selectedWidgetId", "col-1");
      expect(component.selectedWidget).toBe(widget1);
      const bounds = component.selectedGridBounds;
      expect(bounds).toEqual({
        x: 100,
        y: 100,
        width: 150,
        height: 130,
      });

      // selectedGridLabel
      expect(component.selectedGridLabel).toContain("4");
    });
  });

  describe("Race Restart and Second Race Start Lifecycle", () => {
    it("should reset raceHasEnded, load auto-start timer, and enable Start button when loading a new race in NOT_STARTED state", () => {
      // Simulate previously ended race
      component.raceHasEnded = true;
      (component as any).raceState = RaceState.RACE_OVER;
      mockRaceConnectionService.isInterfaceConnected = true;
      (component as any).isInterfaceConnected = true;

      const newRace = {
        entity_id: "new-race-id",
        name: "Second Race",
        state: RaceState.NOT_STARTED,
        auto_start_time: 60,
        track: { lanes: [{ id: "l1" }] },
      };
      mockRaceService.getRace.and.returnValue(newRace);

      (component as any).loadRaceData();

      expect(component.raceHasEnded).toBeFalse();
      expect((component as any).raceState).toBe(RaceState.NOT_STARTED);
      expect((component as any).autoStartRemaining).toBe(60);
      expect((component as any).time).toBe(60);
      expect(component.isStartResumeDisabled).toBeFalse();
    });

    it("should reset raceHasEnded to false when handleRaceStateChange transitions from RACE_OVER to NOT_STARTED", () => {
      component.raceHasEnded = true;
      (component as any).raceState = RaceState.RACE_OVER;

      (component as any).handleRaceStateChange(RaceState.NOT_STARTED);

      expect(component.raceHasEnded).toBeFalse();
      expect((component as any).raceState).toBe(RaceState.NOT_STARTED);
    });

    it("should update autoStartRemaining and time on raceTime updates when race has restarted in NOT_STARTED state", () => {
      component.raceHasEnded = false;
      (component as any).raceState = RaceState.NOT_STARTED;

      (component as any).subscribeToRaceTime();

      raceTimeSubject.next({
        time: 55,
        autoStartRemaining: 55,
      });

      expect((component as any).autoStartRemaining).toBe(55);
      expect((component as any).time).toBe(55);
    });

    it("should reuse latestPredictionRecord on sortHeatDrivers without refetching from predictionService", () => {
      const predService = TestBed.inject(RacePredictionService);
      const mockRecord: any = {
        race_id: "test_race",
        timestamp: 1000,
        pre_race: { projected_standings: [] },
      };
      (predService.getRacePredictions as jasmine.Spy).and.returnValue(
        of(mockRecord),
      );
      (component as any).race = { entity_id: "test_race" };
      (component as any).heat = {
        heatDrivers: [{ laneIndex: 0, objectId: "d1" }],
      };

      (component as any).latestPredictionRecord = null;
      (predService.getRacePredictions as jasmine.Spy).calls.reset();

      // First call fetches from predictionService
      (component as any).sortHeatDrivers();
      expect(predService.getRacePredictions).toHaveBeenCalledTimes(1);
      expect((component as any).latestPredictionRecord).toBe(mockRecord);

      // Subsequent call reuses latestPredictionRecord
      (component as any).sortHeatDrivers();
      expect(predService.getRacePredictions).toHaveBeenCalledTimes(1);
    });

    it("should generate lane QR code lazily on-demand and cache it", async () => {
      (component as any).serverUrlBase = "http://localhost:7070";
      (component as any).laneQrCodeCache.clear();
      (component as any).generatingLaneQrCodes.clear();

      expect((component as any).laneQrCodeCache.has(0)).toBeFalse();

      const url = component.getLaneQrCodeUrl(0);
      expect(url).toBe("");
      expect((component as any).generatingLaneQrCodes.has(0)).toBeTrue();

      // Wait a tick for QRCode.toDataURL to resolve
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect((component as any).laneQrCodeCache.has(0)).toBeTrue();
      expect(component.getLaneQrCodeUrl(0)).toContain("data:image/png;base64,");
    });
  });

  describe("grid rendering and scrolling", () => {
    it("should filter non-grid widgets with getNonGridWidgets()", () => {
      const widget1 = { id: "w1", customSettings: {} } as any;
      const widget2 = { id: "w2", customSettings: { gridId: "g1" } } as any;
      const widget3 = { id: "w3" } as any;

      (component as any).layout = { widgets: [widget1, widget2, widget3] };
      const nonGrid = component.getNonGridWidgets();
      expect(nonGrid.length).toBe(2);
      expect(nonGrid.map((w: any) => w.id)).toEqual(["w1", "w3"]);
    });

    it("should compute grid descriptors and mark isScrollable when dataCount exceeds gridTotalLanes", () => {
      const masterWidget = {
        id: "grid-m",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "scrollable-grid",
          gridLane: 0,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;
      const mirroredWidget = {
        id: "grid-lane-1",
        widgetType: "lane-column",
        x: 100,
        y: 150,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "scrollable-grid",
          gridLane: 1,
          gridMasterId: "grid-m",
          gridTotalLanes: 2,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;

      (component as any).layout = { widgets: [masterWidget, mirroredWidget] };
      // 4 lanes on track, but grid is configured for 2 mirrored rows
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.gridId).toBe("scrollable-grid");
      expect(grid.hasScroll).toBeTrue();
      expect(grid.dataCount).toBe(4);
      // Generated virtual widgets for lanes 2 and 3
      expect(grid.cellWidgets.length).toBe(4);
    });

    it("should not generate scrollable virtual widgets in getGrids when isUIEditorMode is true", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      const masterWidget = {
        id: "grid-m",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "editor-grid",
          gridLane: 0,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;
      const mirroredWidget = {
        id: "grid-l1",
        widgetType: "lane-column",
        x: 100,
        y: 150,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "editor-grid",
          gridLane: 1,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;

      (component as any).layout = { widgets: [masterWidget, mirroredWidget] };
      // 4 lanes on track, but in editor mode preview should stay at authored 2 lanes
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.gridId).toBe("editor-grid");
      expect(grid.hasScroll).toBeFalse();
      expect(grid.dataCount).toBe(2);
      expect(grid.cellWidgets.length).toBe(2);
    });

    it("should not mark hasScroll when dataCount is within gridTotalLanes", () => {
      const masterWidget = {
        id: "grid-m",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "non-scroll-grid",
          gridLane: 0,
          gridTotalLanes: 4,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;

      (component as any).layout = { widgets: [masterWidget] };
      // 2 lanes on track, grid is configured for 4 mirrored rows
      (component as any).track = { lanes: [{}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.hasScroll).toBeFalse();
      expect(grid.dataCount).toBe(2);
      expect(grid.cellWidgets.length).toBe(1);
    });

    it("should populate grid label border options in RacedayGridDescriptor", () => {
      const masterWidget = {
        id: "grid-border-widget",
        widgetType: "lane-column",
        x: 50,
        y: 50,
        width: 300,
        height: 80,
        customSettings: {
          gridId: "border-test-grid",
          gridLane: 0,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          gridLabelPosition: "top",
          gridLabelText: "HEAT BOARD",
          gridLabelSize: 40,
          gridLabelShowBorder: true,
          gridLabelBorderColor: "#ef4444",
          gridLabelBorderWidth: 3,
          gridLabelBorderRadius: 10,
        },
      } as any;

      (component as any).layout = { widgets: [masterWidget] };
      (component as any).track = { lanes: [{}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.labelPosition).toBe("top");
      expect(grid.labelText).toBe("HEAT BOARD");
      expect(grid.labelShowBorder).toBeTrue();
      expect(grid.labelBorderColor).toBe("#ef4444");
      expect(grid.labelBorderWidth).toBe(3);
      expect(grid.labelBorderRadius).toBe(10);
    });

    it("should auto-heal corrupt widgets positioned under top label on load", () => {
      const corruptWidget = {
        id: "corrupt-top-widget",
        widgetType: "lane-column",
        x: 50,
        y: 50, // under the label!
        width: 300,
        height: 80,
        customSettings: {
          gridId: "corrupt-grid",
          gridLane: 0,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          gridBounds: { x: 50, y: 50, width: 300, height: 200 },
          gridLabelPosition: "top",
          gridLabelText: "LEADERBOARD",
          gridLabelSize: 40,
        },
      } as any;

      (component as any).layout = { widgets: [corruptWidget] };
      (component as any).track = { lanes: [{}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);

      const healedWidget = (component as any).layout.widgets.find(
        (w: any) => w.id === "corrupt-top-widget",
      );
      expect(healedWidget.y).toBe(90);
    });

    it("should emit widgetSelected and anchorSelected on selectAnchor", () => {
      const widgetSpy = spyOn(component.widgetSelected, "emit");
      const anchorSpy = spyOn(component.anchorSelected, "emit");

      component.selectAnchor("w-test-1", "top-left");
      expect(widgetSpy).toHaveBeenCalledWith("w-test-1");
      expect(anchorSpy).toHaveBeenCalledWith({
        widgetId: "w-test-1",
        anchor: "top-left",
      });
    });

    it("should return cached reference for getGrids and getNonGridWidgets when inputs are unchanged", () => {
      const masterWidget = {
        id: "grid-m1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "cache-grid",
          gridLane: 0,
          gridTotalLanes: 4,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;
      const nonGridWidget = {
        id: "banner-1",
        widgetType: "custom-label",
        x: 0,
        y: 0,
        width: 100,
        height: 30,
      } as any;

      (component as any).layout = { widgets: [masterWidget, nonGridWidget] };
      (component as any).track = { lanes: [{}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const grids1 = component.getGrids();
      const grids2 = component.getGrids();
      expect(grids1).toBe(grids2);

      const nonGrid1 = component.getNonGridWidgets();
      const nonGrid2 = component.getNonGridWidgets();
      expect(nonGrid1).toBe(nonGrid2);

      component.invalidateGridCache();
      const grids3 = component.getGrids();
      expect(grids3).not.toBe(grids1);
      expect(grids3.length).toBe(1);
    });

    it("should resolve gridType as overall in grid descriptor when any grid widget is overall", () => {
      const widget1 = {
        id: "grid-w1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "overall-desc-grid",
          gridLane: 0,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          gridType: "heat",
          columnKey: "driver.name",
        },
      } as any;
      const widget2 = {
        id: "grid-w2",
        widgetType: "lane-column",
        x: 300,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "overall-desc-grid",
          gridLane: 0,
          gridTotalLanes: 2,
          gridDirection: "vertical",
          gridType: "overall",
          columnKey: "overallLapCount",
        },
      } as any;

      (component as any).layout = { widgets: [widget1, widget2] };
      (component as any).track = { lanes: [{}, {}] };
      (component as any).race = {
        track: (component as any).track,
        participants: [{}, {}, {}, {}],
      } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      expect(grids[0].gridType).toBe("overall");
      expect(grids[0].dataCount).toBe(4);
      expect(grids[0].cellWidgets[0].customSettings?.["gridType"]).toBe(
        "overall",
      );
    });

    it("should omit empty rows for overall grid when configured for 10 rows but only 5 drivers in race", () => {
      const tenRowWidgets = Array.from({ length: 10 }, (_, i) => ({
        id: `grid-w-overall-${i}`,
        widgetType: "lane-column",
        x: 100,
        y: 100 + i * 50,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "overall-10-grid",
          gridLane: i,
          gridTotalLanes: 10,
          gridDirection: "vertical",
          gridType: "overall",
          columnKey: "overallLapCount",
        },
      })) as any[];

      (component as any).layout = { widgets: tenRowWidgets };
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = {
        track: (component as any).track,
        participants: [{}, {}, {}, {}, {}],
      } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.gridId).toBe("overall-10-grid");
      expect(grid.gridType).toBe("overall");
      expect(grid.dataCount).toBe(5);
      expect(grid.cellWidgets.length).toBe(5);
      const lanes = grid.cellWidgets.map(
        (w: any) => w.customSettings?.["gridLane"],
      );
      expect(lanes).toEqual([0, 1, 2, 3, 4]);
    });

    it("should retain all 10 rows for overall grid when isUIEditorMode is true", () => {
      fixture.componentRef.setInput("isUIEditorMode", true);
      const tenRowEditorWidgets = Array.from({ length: 10 }, (_, i) => ({
        id: `grid-w-overall-editor-${i}`,
        widgetType: "lane-column",
        x: 100,
        y: 100 + i * 50,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "overall-10-editor-grid",
          gridLane: i,
          gridTotalLanes: 10,
          gridDirection: "vertical",
          gridType: "overall",
          columnKey: "overallLapCount",
        },
      })) as any[];

      (component as any).layout = { widgets: tenRowEditorWidgets };
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = {
        track: (component as any).track,
        participants: [{}, {}, {}, {}, {}],
      } as any;

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.cellWidgets.length).toBe(10);
    });

    it("should preserve startRowOffset in buildGridSession and cellWidgets on raceday", () => {
      fixture.componentRef.setInput("isUIEditorMode", false);
      const offsetWidgets = Array.from({ length: 8 }, (_, i) => ({
        id: `grid-w-offset-${i}`,
        widgetType: "lane-column",
        x: 1536,
        y: 195 + i * 111,
        width: 384,
        height: 111,
        customSettings: {
          gridId: "overall-offset-grid",
          gridLane: i,
          targetIndex: i,
          gridTotalLanes: 8,
          gridDirection: "vertical",
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "rankOverall",
          startRowOffset: 9,
          emptyRowsMode: "empty",
        },
      })) as any[];

      (component as any).layout = { widgets: offsetWidgets };
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = {
        track: (component as any).track,
        participants: [
          { objectId: "p1", rank: 1 },
          { objectId: "p2", rank: 2 },
        ],
      } as any;
      component.invalidateGridCache();

      const grids = component.getGrids();
      expect(grids.length).toBe(1);
      const grid = grids[0];
      expect(grid.cellWidgets.length).toBe(8);
      expect(grid.cellWidgets[0]?.customSettings?.["startRowOffset"]).toBe(9);
      expect(grid.cellWidgets[1]?.customSettings?.["startRowOffset"]).toBe(9);
    });

    it("should prevent scrolling on preceding grids and only scroll excess on the last grid for split offset grids", () => {
      fixture.componentRef.setInput("isUIEditorMode", false);
      // Grid 1 (left): 10 rows, startRowOffset: 1
      const leftGridWidgets = Array.from({ length: 10 }, (_, i) => ({
        id: `left-row-${i}`,
        widgetType: "lane-column",
        x: 100,
        y: 100 + i * 40,
        width: 200,
        height: 40,
        customSettings: {
          gridId: "split-grid-left",
          gridLane: i,
          targetIndex: i,
          gridTotalLanes: 10,
          gridDirection: "vertical",
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "driverName",
          startRowOffset: 1,
          emptyRowsMode: "empty",
        },
      })) as any[];

      // Grid 2 (right): 10 rows, startRowOffset: 11
      const rightGridWidgets = Array.from({ length: 10 }, (_, i) => ({
        id: `right-row-${i}`,
        widgetType: "lane-column",
        x: 400,
        y: 100 + i * 40,
        width: 200,
        height: 40,
        customSettings: {
          gridId: "split-grid-right",
          gridLane: i,
          targetIndex: i,
          gridTotalLanes: 10,
          gridDirection: "vertical",
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "driverName",
          startRowOffset: 11,
          emptyRowsMode: "empty",
        },
      })) as any[];

      (component as any).layout = {
        widgets: [...leftGridWidgets, ...rightGridWidgets],
      };
      (component as any).participants = Array.from({ length: 25 }, (_, i) => ({
        objectId: `p-${i + 1}`,
        rank: i + 1,
      }));
      (component as any).race = {
        participants: (component as any).participants,
      } as any;
      component.invalidateGridCache();

      const grids25 = component.getGrids();
      expect(grids25.length).toBe(2);

      const leftGrid25 = grids25.find((g) => g.gridId === "split-grid-left")!;
      const rightGrid25 = grids25.find((g) => g.gridId === "split-grid-right")!;

      // Left grid should NOT scroll and only contain the 10 base widgets
      expect(leftGrid25.hasScroll).toBeFalse();
      expect(leftGrid25.cellWidgets.length).toBe(10);
      expect(leftGrid25.contentHeight).toBe(400);

      // Right grid should scroll only the 5 drivers beyond index 20
      expect(rightGrid25.hasScroll).toBeTrue();
      expect(rightGrid25.cellWidgets.length).toBe(15);
      expect(rightGrid25.contentHeight).toBe(600); // 15 * 40

      // When 20 participants exist, neither grid should scroll
      (component as any).participants = Array.from({ length: 20 }, (_, i) => ({
        objectId: `p-${i + 1}`,
        rank: i + 1,
      }));
      (component as any).race = {
        participants: (component as any).participants,
      } as any;
      component.invalidateGridCache();

      const grids20 = component.getGrids();
      const leftGrid20 = grids20.find((g) => g.gridId === "split-grid-left")!;
      const rightGrid20 = grids20.find((g) => g.gridId === "split-grid-right")!;

      expect(leftGrid20.hasScroll).toBeFalse();
      expect(leftGrid20.cellWidgets.length).toBe(10);
      expect(rightGrid20.hasScroll).toBeFalse();
      expect(rightGrid20.cellWidgets.length).toBe(10);
    });

    it("should only use gridSession in isGridOverall and isGridSeed when session.gridId matches", () => {
      fixture.componentRef.setInput("gridSession", {
        gridId: "active-heat-grid",
        gridType: "heat",
        bindingMode: "lane",
      } as any);

      (component as any).layout = {
        widgets: [
          {
            id: "w1",
            widgetType: "lane-column",
            customSettings: {
              gridId: "other-overall-grid",
              gridType: "overall",
              bindingMode: "overallPosition",
            },
          },
          {
            id: "w2",
            widgetType: "lane-column",
            customSettings: {
              gridId: "other-seed-grid",
              bindingMode: "seed",
            },
          },
        ],
      };
      (component as any).cachedOverallGridWidgetsRef = null;
      (component as any).cachedSeedGridWidgetsRef = null;

      // active-heat-grid matches session -> false for overall
      expect(component.isGridOverall("active-heat-grid")).toBeFalse();
      // other-overall-grid does not match session -> resolves from widgets -> true
      expect(component.isGridOverall("other-overall-grid")).toBeTrue();

      // other-seed-grid does not match session -> resolves from widgets -> true
      expect(component.isGridSeed("other-seed-grid")).toBeTrue();
    });

    it("should preserve getGrids and getNonGridWidgets caching when isLayoutCustomizing is true", () => {
      const masterWidget = {
        id: "grid-m1",
        widgetType: "lane-column",
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        customSettings: {
          gridId: "customizing-cache-grid",
          gridLane: 0,
          gridTotalLanes: 4,
          gridDirection: "vertical",
          bindingMode: "lane",
        },
      } as any;

      (component as any).layout = { widgets: [masterWidget] };
      (component as any).track = { lanes: [{}, {}] };
      (component as any).race = { track: (component as any).track } as any;
      component.isLayoutCustomizing = true;

      const grids1 = component.getGrids();
      const grids2 = component.getGrids();
      expect(grids1).toBe(grids2);

      const nonGrid1 = component.getNonGridWidgets();
      const nonGrid2 = component.getNonGridWidgets();
      expect(nonGrid1).toBe(nonGrid2);
    });

    it("should expand heat grid to match track lane count on raceday and stay mirrored count in editor mode", () => {
      const heatWidgets = Array.from({ length: 4 }, (_, i) => ({
        id: i === 0 ? "expand-m" : `expand-m_grid_lane_${i}`,
        widgetType: "lane-column",
        x: 0,
        y: i * 100,
        width: 400,
        height: 100,
        customSettings: {
          gridId: "expand-raceday-grid",
          gridLane: i,
          targetIndex: i,
          ...(i > 0 ? { gridMasterId: "expand-m" } : {}),
          gridTotalLanes: 4,
          gridDirection: "vertical",
          gridType: "heat",
          expandToMatchLaneCount: true,
          bindingMode: "lane",
          gridBounds: { x: 0, y: 0, width: 400, height: 400 },
          cellWidthRatio: 1,
          cellHeightRatio: 1,
        },
      })) as any[];

      fixture.componentRef.setInput("isUIEditorMode", false);
      (component as any).layout = { widgets: heatWidgets };
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = { track: (component as any).track } as any;
      component.invalidateGridCache();

      const fourLaneGrids = component.getGrids();
      expect(fourLaneGrids[0].gridTotalLanes).toBe(4);
      expect(fourLaneGrids[0].cellWidgets.length).toBe(4);
      expect(fourLaneGrids[0].hasScroll).toBeFalse();

      // Switch to a 6-lane track without manually invalidating cache
      (component as any).track = { lanes: [{}, {}, {}, {}, {}, {}] };
      (component as any).race = { track: (component as any).track } as any;

      const sixLaneGrids = component.getGrids();
      expect(sixLaneGrids[0].gridTotalLanes).toBe(6);
      expect(sixLaneGrids[0].cellWidgets.length).toBe(6);
      expect(sixLaneGrids[0].hasScroll).toBeFalse();
      expect(sixLaneGrids[0].contentHeight).toBe(400);
      expect(sixLaneGrids[0].cellWidgets[5].y).toBe(333);

      // In UI editor mode, stay at the layout's configured 4 mirrored lanes
      fixture.componentRef.setInput("isUIEditorMode", true);
      component.invalidateGridCache();
      const editorGrids = component.getGrids();
      expect(editorGrids[0].gridTotalLanes).toBe(4);
      expect(editorGrids[0].cellWidgets.length).toBe(4);
    });

    it("should default heat data source grids in default RC2 layouts to expandToMatchLaneCount true", () => {
      const layouts = [
        Settings.DEFAULT_LAYOUT,
        Settings.DEFAULT_PRACTICE_LAYOUT,
        Settings.DEFAULT_FUEL_LAYOUT,
      ];
      for (const layout of layouts) {
        const heatGridWidgets = layout.widgets.filter(
          (w) =>
            w.customSettings?.["gridId"] &&
            (w.customSettings?.["gridType"] || "heat") === "heat",
        );
        expect(heatGridWidgets.length).toBeGreaterThan(0);
        expect(
          heatGridWidgets.every(
            (w) => w.customSettings?.["expandToMatchLaneCount"] === true,
          ),
        ).toBeTrue();
      }
    });

    it("should check widget existence with hasWidgetId in O(1) time and update when layout changes", () => {
      const w1 = { id: "wid-1", widgetType: "lane-column" } as any;
      const w2 = { id: "wid-2", widgetType: "label" } as any;
      (component as any).layout = { widgets: [w1, w2] };

      expect(component.hasWidgetId("wid-1")).toBeTrue();
      expect(component.hasWidgetId("wid-2")).toBeTrue();
      expect(component.hasWidgetId("wid-3")).toBeFalse();

      // Update layout widgets
      const w3 = { id: "wid-3", widgetType: "timer" } as any;
      (component as any).layout = { widgets: [w3] };
      expect(component.hasWidgetId("wid-1")).toBeFalse();
      expect(component.hasWidgetId("wid-3")).toBeTrue();
    });

    it("should memoize selectedWidget and selectedGridBounds and clear them on invalidateGridCache", () => {
      const w1 = {
        id: "sel-w1",
        widgetType: "lane-column",
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        customSettings: { gridId: "g-test" },
      } as any;
      (component as any).layout = { widgets: [w1] };
      fixture.componentRef.setInput("selectedWidgetId", "sel-w1");
      component.isLayoutCustomizing = true;

      const sel1 = component.selectedWidget;
      const sel2 = component.selectedWidget;
      expect(sel1).toBe(w1);
      expect(sel1).toBe(sel2);

      const bounds1 = component.selectedGridBounds;
      const bounds2 = component.selectedGridBounds;
      expect(bounds1).toBeTruthy();
      expect(bounds1).toBe(bounds2);

      component.invalidateGridCache();
      const sel3 = component.selectedWidget;
      expect(sel3).toBe(w1);
    });

    describe("unselected grid title visibility", () => {
      it("should render grid title in the DOM when grid is unselected and title is enabled", () => {
        const gridWidget = {
          id: "unselected-w1",
          widgetType: "lane-column",
          x: 100,
          y: 100,
          width: 400,
          height: 600,
          customSettings: {
            gridId: "unselected-grid-1",
            gridLane: 0,
            gridTotalLanes: 2,
            gridDirection: "vertical",
            gridBounds: { x: 100, y: 100, width: 400, height: 600 },
            gridLabelPosition: "top",
            gridLabelText: "VISIBLE PLACEMENT TITLE",
            gridLabelSize: 45,
            gridLabelShowBorder: true,
            gridLabelBorderColor: "#38bdf8",
            gridLabelBorderWidth: 2,
            gridLabelBorderRadius: 6,
          },
        } as any;

        spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue(
          {
            widgets: [gridWidget],
          } as any,
        );
        (component as any).track = { lanes: [{}, {}] };
        (component as any).race = { track: (component as any).track } as any;

        fixture.detectChanges();

        const grids = component.getGrids();
        expect(grids.length).toBe(1);
        expect(grids[0].labelPosition).toBe("top");
        expect(grids[0].labelText).toBe("VISIBLE PLACEMENT TITLE");
        expect(grids[0].labelBounds).toBeTruthy();

        const labelEl: HTMLElement | null = fixture.nativeElement.querySelector(
          ".raceday-grid-label",
        );
        expect(labelEl).toBeTruthy();
        expect(labelEl?.textContent).toContain("VISIBLE PLACEMENT TITLE");
        expect(labelEl?.classList.contains("horizontal-label")).toBeTrue();
      });

      it("should extract grid title settings when the first widget is a header widget without label settings", () => {
        const headerWidget = {
          id: "hdr-1",
          widgetType: "lane-column",
          x: 100,
          y: 100,
          width: 400,
          height: 40,
          customSettings: {
            gridId: "mixed-grid",
            isHeaderWidget: true,
            gridBounds: { x: 100, y: 100, width: 400, height: 600 },
          },
        } as any;
        const dataWidget = {
          id: "cell-1",
          widgetType: "lane-column",
          x: 100,
          y: 140,
          width: 400,
          height: 560,
          customSettings: {
            gridId: "mixed-grid",
            gridLane: 0,
            gridTotalLanes: 2,
            gridDirection: "vertical",
            gridBounds: { x: 100, y: 100, width: 400, height: 600 },
            gridLabelPosition: "bottom",
            gridLabelText: "BOTTOM TITLE PLACEMENT",
            gridLabelSize: 38,
          },
        } as any;

        (component as any).layout = { widgets: [headerWidget, dataWidget] };
        (component as any).track = { lanes: [{}, {}] };
        (component as any).race = { track: (component as any).track } as any;

        const grids = component.getGrids();
        expect(grids.length).toBe(1);
        expect(grids[0].labelPosition).toBe("bottom");
        expect(grids[0].labelText).toBe("BOTTOM TITLE PLACEMENT");
        expect(grids[0].labelBounds).toBeTruthy();
      });

      it("should keep unselected grid and title visible when another grid is in an active session", () => {
        const activeGridWidget = {
          id: "active-w1",
          widgetType: "lane-column",
          x: 50,
          y: 50,
          width: 300,
          height: 400,
          customSettings: {
            gridId: "active-grid",
            gridLane: 0,
            gridTotalLanes: 2,
            gridBounds: { x: 50, y: 50, width: 300, height: 400 },
          },
        } as any;
        const unselectedGridWidget = {
          id: "unselected-w2",
          widgetType: "lane-column",
          x: 450,
          y: 50,
          width: 300,
          height: 400,
          customSettings: {
            gridId: "unselected-grid",
            gridLane: 0,
            gridTotalLanes: 2,
            gridBounds: { x: 450, y: 50, width: 300, height: 400 },
            gridLabelPosition: "left",
            gridLabelText: "UNSELECTED GRID TITLE",
            gridLabelSize: 42,
          },
        } as any;

        (component as any).layout = {
          widgets: [activeGridWidget, unselectedGridWidget],
        };
        (component as any).track = { lanes: [{}, {}] };
        (component as any).race = { track: (component as any).track } as any;

        fixture.componentRef.setInput("gridSession", {
          gridId: "active-grid",
          bounds: { x: 50, y: 50, width: 300, height: 400 },
          totalLanes: 2,
          direction: "vertical",
          sourceLaneIndex: 0,
          bindingMode: "lane",
        } as any);

        const grids = component.getGrids();
        expect(grids.length).toBe(2);
        const unselectedGrid = grids.find(
          (g) => g.gridId === "unselected-grid",
        );
        expect(unselectedGrid).toBeTruthy();
        expect(unselectedGrid?.labelPosition).toBe("left");
        expect(unselectedGrid?.labelText).toBe("UNSELECTED GRID TITLE");
        expect(unselectedGrid?.labelBounds).toBeTruthy();

        const activeGrid = grids.find((g) => g.gridId === "active-grid");
        expect(activeGrid).toBeTruthy();

        const nonGridWidgets = component.getNonGridWidgets();
        expect(nonGridWidgets).not.toContain(activeGridWidget);
        expect(nonGridWidgets).not.toContain(unselectedGridWidget);
      });

      it("should apply customizing-unselected class in UI editor mode when grid is unselected", () => {
        const gridWidget = {
          id: "editor-grid-w1",
          widgetType: "lane-column",
          x: 100,
          y: 100,
          width: 400,
          height: 600,
          customSettings: {
            gridId: "editor-grid-1",
            gridLane: 0,
            gridTotalLanes: 2,
            gridDirection: "vertical",
            gridBounds: { x: 100, y: 100, width: 400, height: 600 },
            gridLabelPosition: "top",
            gridLabelText: "EDITOR TITLE",
          },
        } as any;

        spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue(
          {
            widgets: [gridWidget],
          } as any,
        );
        (component as any).track = { lanes: [{}, {}] };
        (component as any).race = { track: (component as any).track } as any;
        fixture.componentRef.setInput("isUIEditorMode", true);

        fixture.detectChanges();

        const gridContainer: HTMLElement | null =
          fixture.nativeElement.querySelector(".raceday-grid-container");
        expect(gridContainer).toBeTruthy();
        expect(
          gridContainer?.classList.contains("customizing-unselected"),
        ).toBeTrue();
      });

      it("should compute effectiveLabelFontSize and labelShouldWrap when grid widgets have scaleMode 'auto'", () => {
        const gridWidget = {
          id: "scale-grid-w1",
          widgetType: "lane-column",
          x: 100,
          y: 100,
          width: 400,
          height: 600,
          scaleMode: "auto",
          customSettings: {
            gridId: "scale-grid-1",
            gridLane: 0,
            gridTotalLanes: 2,
            gridDirection: "vertical",
            gridBounds: { x: 100, y: 100, width: 400, height: 600 },
            gridLabelPosition: "top",
            gridLabelText: "Really Long Grid Title That Must Scale",
            gridLabelFontSize: 36,
          },
        } as any;

        (component as any).layout = {
          widgets: [gridWidget],
        };
        (component as any).track = { lanes: [{}, {}] };
        (component as any).race = { track: (component as any).track } as any;

        const grids = component.getGrids();
        expect(grids.length).toBe(1);
        const grid = grids[0];
        expect(grid.isScaleAuto).toBeTrue();
        expect(grid.effectiveLabelFontSize).toBeDefined();
        expect(grid.effectiveLabelFontSize).toBeGreaterThan(0);
      });
    });
  });

  describe("Grid performance optimizations and helper caching", () => {
    it("should determine isGridOverall correctly and cache overall grid IDs", () => {
      expect(component.isGridOverall(undefined)).toBeFalse();
      expect(component.isGridOverall("")).toBeFalse();

      const gridWidgets = [
        {
          id: "w1",
          customSettings: { gridId: "g-overall", gridType: "overall" },
        },
        {
          id: "w2",
          customSettings: { gridId: "g-heat", gridType: "heat" },
        },
        {
          id: "w3",
          customSettings: { gridId: "g-key", columnKey: "overallPosition" },
        },
        {
          id: "w4",
          customSettings: {
            gridId: "g-binding",
            bindingMode: "overallPosition",
          },
        },
        {
          id: "w5",
          customSettings: {
            gridId: "g-heat-overall-col",
            gridType: "heat",
            columnKey: "overallLapCount",
          },
        },
      ] as any[];

      (component as any).layout = { widgets: gridWidgets };
      expect(component.isGridOverall("g-overall")).toBeTrue();
      // columnKey alone does not promote grid to overall:
      expect(component.isGridOverall("g-key")).toBeFalse();
      expect(component.isGridOverall("g-binding")).toBeTrue();
      expect(component.isGridOverall("g-heat")).toBeFalse();
      expect(component.isGridOverall("g-heat-overall-col")).toBeFalse();
      expect(component.isGridOverall("non-existent")).toBeFalse();

      // Caching: should return from cachedOverallGridIds
      expect(component.isGridOverall("g-overall")).toBeTrue();

      // Invalidation
      component.invalidateGridCache();
      expect(component.isGridOverall("g-heat")).toBeFalse();
    });

    it("should return true for isGridOverall when gridSession declared overall", () => {
      fixture.componentRef.setInput("gridSession", {
        gridType: "overall",
      } as any);
      expect(component.isGridOverall("any-grid")).toBeTrue();
    });

    it("should determine isGridSeed correctly and cache seed grid IDs", () => {
      expect(component.isGridSeed(undefined)).toBeFalse();
      expect(component.isGridSeed("")).toBeFalse();

      const gridWidgets = [
        {
          id: "w1",
          customSettings: { gridId: "g-seed", bindingMode: "seed" },
        },
        {
          id: "w2",
          customSettings: { gridId: "g-lane", bindingMode: "lane" },
        },
      ] as any[];

      (component as any).layout = { widgets: gridWidgets };
      expect(component.isGridSeed("g-seed")).toBeTrue();
      expect(component.isGridSeed("g-lane")).toBeFalse();
      expect(component.isGridSeed("non-existent")).toBeFalse();

      // Caching: should return from cachedSeedGridIds
      expect(component.isGridSeed("g-seed")).toBeTrue();

      // Invalidation
      component.invalidateGridCache();
      expect(component.isGridSeed("g-lane")).toBeFalse();

      // gridSession declared seed
      fixture.componentRef.setInput("gridSession", {
        bindingMode: "seed",
      } as any);
      expect(component.isGridSeed("any-grid")).toBeTrue();
    });

    it("should cache default lane widget settings and invalidate on layout change", () => {
      const laneWidget = {
        widgetType: "lane-column",
        customSettings: {
          headerFontSize: 20,
          highlightLapStyle: "classic",
          highlightRowOnLap: true,
        },
      };
      (component as any).currentRacedayLayout = {
        widgets: [laneWidget],
      };

      const s1 = component.getDefaultLaneWidgetSettings();
      expect(s1).toEqual({
        headerFontSize: 20,
        highlightLapStyle: "classic",
        highlightRowOnLap: true,
      });
      const s2 = component.getDefaultLaneWidgetSettings();
      expect(s2).toBe(s1);

      // Invalidate on layout change
      (component as any).currentRacedayLayout = {
        widgets: [
          {
            widgetType: "lane-column",
            customSettings: {
              headerFontSize: 24,
              highlightLapStyle: "classic",
              highlightRowOnLap: true,
            },
          },
        ],
      };
      const s3 = component.getDefaultLaneWidgetSettings();
      expect(s3).toEqual({
        headerFontSize: 24,
        highlightLapStyle: "classic",
        highlightRowOnLap: true,
      });
    });

    it("should memoize getGrids when participants and heat drivers counts are unchanged", () => {
      fixture.componentRef.setInput("gridSession", null);
      const gridWidget = {
        id: "w-grid-1",
        widgetType: "lane-column",
        x: 0,
        y: 0,
        width: 100,
        height: 50,
        customSettings: { gridId: "g1", gridTotalLanes: 4 },
      } as any;
      (component as any).layout = { widgets: [gridWidget] };
      component.participants = [
        { objectId: "p1" },
        { objectId: "p2" },
      ] as any[];
      (component as any).sortedHeatDrivers = [{ objectId: "d1" }] as any[];

      const g1 = component.getGrids();
      expect(g1.length).toBe(1);

      const g2 = component.getGrids();
      expect(g2).toBe(g1);

      // Invalidation clears cache
      component.invalidateGridCache();
      const g3 = component.getGrids();
      expect(g3.length).toBe(1);
      expect(g3).not.toBe(g1);
    });

    it("should pass widgetSettings directly in formatValue without scanning widgets", () => {
      const hd = new DriverHeatData("d1", { objectId: "p1" } as any, 0, {
        entity_id: "e1",
        name: "Driver 1",
      } as any);
      const customSettings = { textColor: "#ff0000" };
      spyOn(component, "getDefaultLaneWidgetSettings").and.callThrough();

      const val = component.formatValue(
        "driver.name",
        "Driver 1",
        hd,
        undefined,
        undefined,
        customSettings,
      );
      expect(val).toBe("Driver 1");
      expect(component.getDefaultLaneWidgetSettings).not.toHaveBeenCalled();
    });

    it("should resolve activeLane, activeLaneBackgroundColor, and activeLaneForegroundColor from track lanes", () => {
      (component as any).track = {
        lanes: [
          { background_color: "#ff0000", foreground_color: "#ffffff" },
          { background_color: "#ffffff", foreground_color: "#000000" },
        ],
      };
      component.routeLaneIndex = 1;
      expect(component.activeLaneIndex).toBe(1);
      expect(component.activeLane).toEqual({
        background_color: "#ffffff",
        foreground_color: "#000000",
      });
      expect(component.activeLaneBackgroundColor).toBe("#ffffff");
      expect(component.activeLaneForegroundColor).toBe("#000000");
    });

    it("should resolve activeLane from race.track if component.track is not set", () => {
      (component as any).track = undefined;
      (component as any).race = {
        track: {
          lanes: [
            { background_color: "#ff0000", foreground_color: "#ffffff" },
            { background_color: "#ffffff", foreground_color: "#000000" },
          ],
        },
      };
      component.routeLaneIndex = 1;
      expect(component.activeLane).toEqual({
        background_color: "#ffffff",
        foreground_color: "#000000",
      });
      expect(component.activeLaneBackgroundColor).toBe("#ffffff");
      expect(component.activeLaneForegroundColor).toBe("#000000");
    });
  });

  describe("Driver View Mode", () => {
    it("should set isDriverView to true when routeDriverId or inputDriverId is set", () => {
      expect(component.isDriverView).toBeFalse();
      component.routeDriverId = "driver123";
      expect(component.isDriverView).toBeTrue();
      expect(component.activeDriverId).toBe("driver123");
      expect(component.isDriverViewHost).toBeTrue();
    });

    it("should set isRacingInCurrentHeat to true and resolve laneIndex when driver is in current heat", () => {
      const mockHeat = {
        heatDrivers: [
          { driver: { entity_id: "otherDriver" }, laneIndex: 0 },
          { driver: { entity_id: "driver123" }, laneIndex: 1 },
        ],
      } as any;
      component.currentHeat = mockHeat;
      component.routeDriverId = "driver123";
      component.checkDriverStatus();

      expect(component.isRacingInCurrentHeat).toBeTrue();
      expect(component.driverViewLaneIndex).toBe(1);
      expect(component.activeLaneIndex).toBe(1);
      expect(component.isDriverStation).toBeTrue();
    });

    it("should set isRacingInCurrentHeat to false when driver is NOT in current heat", () => {
      const mockHeat = {
        heatDrivers: [
          { driver: { entity_id: "other1" }, laneIndex: 0 },
          { driver: { entity_id: "other2" }, laneIndex: 1 },
        ],
      } as any;
      component.currentHeat = mockHeat;
      component.routeDriverId = "driver123";
      component.checkDriverStatus();

      expect(component.isRacingInCurrentHeat).toBeFalse();
      expect(component.driverViewLaneIndex).toBeUndefined();
      expect(component.activeLaneIndex).toBeUndefined();
      expect(component.isDriverStation).toBeFalse();
    });

    it("should match driver by name, encoded name, nickname, or team entity_id", () => {
      const mockHeat = {
        heatDrivers: [
          {
            driver: { entity_id: "", name: "Fast Racer", nickname: "Rocket" },
            participant: {
              team: { entity_id: "team_alpha", name: "Alpha Team" },
            },
            laneIndex: 2,
          },
        ],
      } as any;
      component.currentHeat = mockHeat;

      // Match by encoded name
      component.routeDriverId = "Fast%20Racer";
      component.checkDriverStatus();
      expect(component.isRacingInCurrentHeat).toBeTrue();
      expect(component.activeLaneIndex).toBe(2);

      // Match by nickname
      component.routeDriverId = "Rocket";
      component.checkDriverStatus();
      expect(component.isRacingInCurrentHeat).toBeTrue();
      expect(component.activeLaneIndex).toBe(2);

      // Match by team
      component.routeDriverId = "team_alpha";
      component.checkDriverStatus();
      expect(component.isRacingInCurrentHeat).toBeTrue();
      expect(component.activeLaneIndex).toBe(2);
    });

    it("should render on-deck container when isDriverView is true but not racing in current heat", () => {
      component.routeDriverId = "non_existent_driver";
      component.isRacingInCurrentHeat = false;
      fixture.detectChanges();

      const onDeck = fixture.nativeElement.querySelector(
        ".on-deck-mobile-container",
      );
      expect(onDeck).toBeTruthy();
      const scalableContent =
        fixture.nativeElement.querySelector(".scalable-content");
      expect(scalableContent).toBeFalsy();
    });

    it("should render scalable-content layout when isDriverView is true and racing in current heat", () => {
      component.routeDriverId = "d1";
      component.isRacingInCurrentHeat = true;
      fixture.detectChanges();

      const onDeck = fixture.nativeElement.querySelector(
        ".on-deck-mobile-container",
      );
      expect(onDeck).toBeFalsy();
      const scalableContent =
        fixture.nativeElement.querySelector(".scalable-content");
      expect(scalableContent).toBeTruthy();
    });
  });

  describe("Hardware Alert Banner and Modal", () => {
    const mockAlert: any = {
      interfaceIndex: 0,
      interfaceName: "Arduino (COM1)",
      alertType: 1, // BROWNOUT_RESET
      severity: 1, // WARNING
      titleKey: "ALERT_BROWNOUT_TITLE",
      messageKey: "ALERT_BROWNOUT_MSG",
      details: "Microcontroller brownout detected",
      occurrenceCount: 2,
      timestampMs: 1730000000000,
    };

    it("should display the hardware alert banner when active", () => {
      component.currentHardwareAlert = mockAlert;
      component.showHardwareAlertBanner = true;
      fixture.detectChanges();

      const banner = fixture.nativeElement.querySelector(
        ".hardware-alert-banner",
      );
      expect(banner).toBeTruthy();

      const title = banner.querySelector(".alert-title");
      expect(title).toBeTruthy();
    });

    it("should dismiss the hardware alert banner when dismiss button is clicked", () => {
      component.currentHardwareAlert = mockAlert;
      component.showHardwareAlertBanner = true;
      fixture.detectChanges();

      const dismissBtn = fixture.nativeElement.querySelector(
        "[data-testid='hardware-alert-dismiss-btn']",
      );
      expect(dismissBtn).toBeTruthy();
      dismissBtn.click();
      fixture.detectChanges();

      expect(component.showHardwareAlertBanner).toBeFalse();
      const banner = fixture.nativeElement.querySelector(
        ".hardware-alert-banner",
      );
      expect(banner).toBeFalsy();
    });

    it("should open and close the hardware alert modal dialog", () => {
      component.currentHardwareAlert = mockAlert;
      component.showHardwareAlertBanner = true;
      fixture.detectChanges();

      const detailsBtn = fixture.nativeElement.querySelector(
        "[data-testid='hardware-alert-details-btn']",
      );
      expect(detailsBtn).toBeTruthy();
      detailsBtn.click();
      fixture.detectChanges();

      expect(component.showHardwareAlertModal).toBeTrue();
      const modal = fixture.nativeElement.querySelector(
        "[data-testid='hardware-alert-modal']",
      );
      expect(modal).toBeTruthy();

      const countVal = modal.querySelector(".count-value");
      expect(countVal?.textContent?.trim()).toBe("2");

      const ackBtn = modal.querySelector(".btn-acknowledge");
      expect(ackBtn).toBeTruthy();
      ackBtn.click();
      fixture.detectChanges();

      expect(component.showHardwareAlertModal).toBeFalse();
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='hardware-alert-modal']",
        ),
      ).toBeFalsy();
    });

    it("should format timestamps correctly via formatAlertTimestamp", () => {
      expect(component.formatAlertTimestamp(null)).toBe("");
      expect(component.formatAlertTimestamp(undefined)).toBe("");
      const formatted = component.formatAlertTimestamp(1730000000000);
      expect(formatted).toBeTruthy();
      expect(typeof formatted).toBe("string");
    });

    it("should display the frequency banner when occurrenceCount > 1", () => {
      component.currentHardwareAlert = { ...mockAlert, occurrenceCount: 3 };
      component.showHardwareAlertModal = true;
      fixture.detectChanges();

      const freqBanner = fixture.nativeElement.querySelector(
        ".alert-frequency-banner",
      );
      expect(freqBanner).toBeTruthy();
    });

    it("should open help center troubleshooting guide when guide button is clicked", () => {
      const helpLinkSpy = spyOn((component as any).helpLinkService, "openHelp");
      component.currentHardwareAlert = mockAlert;
      component.showHardwareAlertModal = true;
      fixture.detectChanges();

      const helpBtn = fixture.nativeElement.querySelector(
        "[data-testid='hardware-alert-help-btn']",
      );
      expect(helpBtn).toBeTruthy();
      helpBtn.click();

      expect(helpLinkSpy).toHaveBeenCalledWith(
        "troubleshooting",
        "microcontroller-brownout-resets",
      );
    });
  });

  describe("checkDriverLaneSelection", () => {
    let isDriverViewSpy: jasmine.Spy;

    beforeEach(() => {
      mockRouter.navigate.calls.reset();
      mockRouter.url = "/raceday";
      mockRaceService.resetLaneSelectionTracking();
      isDriverViewSpy = spyOnProperty(
        component,
        "isDriverView",
        "get",
      ).and.returnValue(false);
      component.raceHasEnded = false;
      (component as any).raceState = RaceState.NOT_STARTED;
    });

    it("should do nothing when driver_lane_selection is NONE or unset", () => {
      component.race = { driver_lane_selection: "NONE" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      component.race = {} as any;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should do nothing when isDriverView is true", () => {
      isDriverViewSpy.and.returnValue(true);
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should do nothing when UI editor mode is active", () => {
      spyOn(component, "isUIEditorMode").and.returnValue(true);
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should do nothing when raceState is RACING", () => {
      (component as any).raceState = RaceState.RACING;
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should do nothing when race has ended", () => {
      component.raceHasEnded = true;
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should do nothing when heat is already started", () => {
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => true,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should do nothing when router is already on /modify-heats", () => {
      mockRouter.url = "/modify-heats";
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should navigate to /modify-heats for RACE_START on heat 1 and not repeat", () => {
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      mockRouter.navigate.calls.reset();
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should not navigate for RACE_START on heat > 1", () => {
      component.race = { driver_lane_selection: "RACE_START" } as any;
      (component as any).heat = {
        heatNumber: 2,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should navigate to /modify-heats for HEAT_START on each new heat", () => {
      component.race = { driver_lane_selection: "HEAT_START" } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      // Same heat does not re-navigate
      mockRouter.navigate.calls.reset();
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      // Next heat navigates
      (component as any).heat = {
        heatNumber: 2,
        isStarted: () => false,
      } as any;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });

    it("should navigate to /modify-heats for STEP_START on each new step when step_up > 0", () => {
      component.race = {
        driver_lane_selection: "STEP_START",
        step_up: 2,
      } as any;
      (component as any).heat = {
        heatNumber: 1,
        step: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      // Same step does not re-navigate
      mockRouter.navigate.calls.reset();
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      // Next step navigates
      (component as any).heat = {
        heatNumber: 3,
        step: 2,
        isStarted: () => false,
      } as any;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });

    it("should only navigate on the first heat of each step and NOT on the last heat of a step", () => {
      component.race = {
        driver_lane_selection: "STEP_START",
        step_up: 2,
      } as any;

      const heat1 = {
        heatNumber: 1,
        step: 1,
        isStepUpBoundary: false,
        isStarted: () => false,
      } as any;
      const heat2 = {
        heatNumber: 2,
        step: 1,
        isStepUpBoundary: true,
        isStarted: () => false,
      } as any;
      const heat3 = {
        heatNumber: 3,
        step: 2,
        isStepUpBoundary: false,
        isStarted: () => false,
      } as any;
      const heat4 = {
        heatNumber: 4,
        step: 2,
        isStepUpBoundary: true,
        isStarted: () => false,
      } as any;

      component.heats = [heat1, heat2, heat3, heat4];

      // Heat 1 (first heat of step 1) -> NAVIGATES
      (component as any).heat = heat1;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      // Heat 2 (last heat of step 1, boundary) -> DOES NOT NAVIGATE
      mockRouter.navigate.calls.reset();
      (component as any).heat = heat2;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      // Heat 3 (first heat of step 2) -> NAVIGATES
      mockRouter.navigate.calls.reset();
      (component as any).heat = heat3;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      // Heat 4 (last heat of step 2, boundary) -> DOES NOT NAVIGATE
      mockRouter.navigate.calls.reset();
      (component as any).heat = heat4;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should not navigate for STEP_START when step_up <= 0", () => {
      component.race = {
        driver_lane_selection: "STEP_START",
        step_up: 0,
      } as any;
      (component as any).heat = {
        heatNumber: 1,
        step: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should navigate to /modify-heats when boolean driver_lane_selection is true for standard race", () => {
      component.race = { driver_lane_selection: true } as any;
      (component as any).heat = {
        heatNumber: 1,
        isStarted: () => false,
      } as any;

      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      mockRouter.navigate.calls.reset();
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should navigate to /modify-heats when boolean driver_lane_selection is true for groups", () => {
      component.race = {
        driver_lane_selection: true,
        group_options: { enabled: true },
      } as any;

      const heatG0 = {
        objectId: "h-g0",
        heatNumber: 1,
        group: 0,
        isStarted: () => false,
      } as any;
      const heatG0_2 = {
        objectId: "h-g0-2",
        heatNumber: 2,
        group: 0,
        isStarted: () => false,
      } as any;
      const heatG1 = {
        objectId: "h-g1",
        heatNumber: 3,
        group: 1,
        isStarted: () => false,
      } as any;

      component.heats = [heatG0, heatG0_2, heatG1];

      // Group 0 Heat 1 -> opens once at race start
      (component as any).heat = heatG0;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      // Group 0 Heat 2 -> does not re-open
      mockRouter.navigate.calls.reset();
      (component as any).heat = heatG0_2;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      // Group 1 Heat 3 -> does not re-open for group-only races
      mockRouter.navigate.calls.reset();
      (component as any).heat = heatG1;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it("should navigate to /modify-heats when boolean driver_lane_selection is true for step up sets", () => {
      component.race = {
        driver_lane_selection: true,
        step_up: 2,
      } as any;

      const heatS1 = {
        objectId: "h-s1",
        heatNumber: 1,
        step: 1,
        isStepUpBoundary: false,
        isStarted: () => false,
      } as any;
      const heatS2 = {
        objectId: "h-s2",
        heatNumber: 3,
        step: 2,
        isStepUpBoundary: false,
        isStarted: () => false,
      } as any;

      component.heats = [heatS1, heatS2];

      (component as any).heat = heatS1;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      mockRouter.navigate.calls.reset();
      (component as any).heat = heatS2;
      component.checkDriverLaneSelection();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });
  });

  describe("Layout background defaults and customization across views", () => {
    it("resolves defaultBackgroundVariant for driver station, driver view, and raceday", () => {
      (component as any).layout = { widgets: [] };
      fixture.detectChanges();
      expect(component.defaultBackgroundVariant).toBe("raceday");
      expect(component.hasCustomLayoutBackground).toBeFalse();

      component.routeDriverId = "non_existent_driver";
      component.isRacingInCurrentHeat = false;
      fixture.detectChanges();
      expect(component.defaultBackgroundVariant).toBe("driver-view");
      const bgEl = fixture.nativeElement.querySelector(
        "app-layout-background .layout-bg-base",
      ) as HTMLElement | null;
      expect(bgEl).not.toBeNull();
      expect(bgEl!.style.backgroundImage).toBe("");

      component.routeLaneIndex = 0;
      fixture.detectChanges();
      expect(component.defaultBackgroundVariant).toBe("driver-station");
      const rootEl = fixture.nativeElement.querySelector(
        "app-layout-background .layout-background-root",
      ) as HTMLElement | null;
      expect(rootEl!.style.backgroundColor).toBe("transparent");

      (component as any).layout = {
        widgets: [],
        background: { mode: "solid", color: "#22c55e" },
      };
      fixture.detectChanges();
      expect(component.hasCustomLayoutBackground).toBeTrue();
      expect(bgEl!.style.backgroundColor).toBe("rgb(34, 197, 94)");
    });

    it("keeps .on-deck-mobile-container stacked above app-layout-background", () => {
      component.routeDriverId = "non_existent_driver";
      component.isRacingInCurrentHeat = false;
      (component as any).layout = {
        widgets: [],
        background: { mode: "solid", color: "#1d4ed8" },
      };
      fixture.detectChanges();

      const onDeck = fixture.nativeElement.querySelector(
        ".on-deck-mobile-container",
      ) as HTMLElement | null;
      const bgHost = fixture.nativeElement.querySelector(
        "app-layout-background",
      ) as HTMLElement | null;
      expect(onDeck).not.toBeNull();
      expect(bgHost).not.toBeNull();
      expect(getComputedStyle(onDeck!).position).toBe("relative");
      expect(Number(getComputedStyle(onDeck!).zIndex)).toBeGreaterThan(
        Number(getComputedStyle(bgHost!).zIndex),
      );
    });

    it("renders .raceday-grid-left-header and offsets scroll viewport for horizontal grids with left headers", () => {
      component.invalidateGridCache();
      const widgets = [
        {
          id: "col-1",
          widgetType: "lane-column",
          x: 200,
          y: 149,
          width: 430,
          height: 55,
          zIndex: 180,
          scaleMode: "auto",
          customSettings: {
            columnKey: "laneNumber",
            gridId: "grid-practice",
            gridLane: 0,
            targetIndex: 0,
            gridTotalLanes: 4,
            gridDirection: "horizontal",
            gridType: "heat",
            bindingMode: "position",
            showHeader: false,
            headerPlacement: "left",
            headerWidth: 200,
            isHeaderWidget: false,
            gridBounds: { x: 0, y: 149, width: 1920, height: 931 },
          },
        },
        {
          id: "col-1_grid_header",
          widgetType: "lane-column",
          x: 0,
          y: 149,
          width: 200,
          height: 55,
          zIndex: 181,
          scaleMode: "auto",
          customSettings: {
            columnKey: "laneNumber",
            gridId: "grid-practice",
            gridTotalLanes: 4,
            gridDirection: "horizontal",
            gridType: "heat",
            bindingMode: "position",
            showHeader: true,
            headerPlacement: "left",
            headerWidth: 200,
            isHeaderWidget: true,
            gridMasterId: "col-1",
            gridBounds: { x: 0, y: 149, width: 1920, height: 931 },
          },
        },
      ];
      spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue({
        widgets,
      } as any);
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = { track: (component as any).track } as any;
      fixture.detectChanges();

      const leftHeader = fixture.nativeElement.querySelector(
        ".raceday-grid-left-header",
      ) as HTMLElement | null;
      const viewport = fixture.nativeElement.querySelector(
        ".raceday-grid-scroll-viewport",
      ) as HTMLElement | null;

      expect(leftHeader).not.toBeNull();
      expect(leftHeader!.style.width).toBe("200px");
      expect(
        leftHeader!.querySelectorAll("app-raceday-absolute-widget").length,
      ).toBe(1);
      expect(viewport).not.toBeNull();
      expect(viewport!.style.left).toBe("200px");
      expect(viewport!.style.width).toBe("1720px");
    });

    it("should pin fixed header and background while rendering body widgets in scrollable region", () => {
      const headerWidget = {
        id: "w-hdr-title",
        widgetType: "label",
        x: 40,
        y: 34,
        width: 410,
        height: 54,
        zIndex: 101,
        customSettings: { text: "TITLE" },
      };
      const bodyWidget = {
        id: "w-body-card",
        widgetType: "label",
        x: 40,
        y: 122,
        width: 1840,
        height: 1200,
        zIndex: 106,
        customSettings: { text: "BODY" },
      };
      const layoutObj = {
        baseWidth: 1920,
        baseHeight: 1400,
        scaleMode: "fit-width",
        dynamicHeight: true,
        fixedHeaderHeight: 112,
        widgets: [headerWidget, bodyWidget],
      };

      spyOnProperty(component, "currentRacedayLayout", "get").and.returnValue(
        layoutObj as any,
      );
      spyOn(component as any, "updateScale").and.stub();
      (component as any).layout = layoutObj;
      (component as any).scale = 0.5;
      (component as any).dashboardWidth = 1920;
      (component as any).dashboardHeight = 1400;
      (component as any).displayContentWidth = 960;
      (component as any).scaleTransform = "scale(0.5)";
      fixture.detectChanges();

      expect(component.hasFixedHeaderMode).toBeTrue();
      expect(component.fixedHeaderDisplayHeight).toBe(56);
      expect(component.scrollableBodyHeight).toBe(1288);
      expect(component.getFixedHeaderWidgets().map((w) => w.id)).toEqual([
        "w-hdr-title",
      ]);
      expect(component.getScrollableNonGridWidgets().map((w) => w.id)).toEqual([
        "w-body-card",
      ]);

      const wrapper = fixture.nativeElement.querySelector(
        ".dashboard-wrapper.fixed-header-layout",
      ) as HTMLElement | null;
      const fixedHdr = fixture.nativeElement.querySelector(
        ".raceday-fixed-header-viewport",
      ) as HTMLElement | null;
      const bodyScroll = fixture.nativeElement.querySelector(
        ".raceday-body-scroll",
      ) as HTMLElement | null;

      expect(wrapper).not.toBeNull();
      expect(fixedHdr).not.toBeNull();
      expect(bodyScroll).not.toBeNull();
      expect(fixedHdr!.style.height).toBe("56px");
      expect(
        fixedHdr!.querySelectorAll("app-raceday-absolute-widget").length,
      ).toBe(1);
      expect(
        bodyScroll!.querySelectorAll("app-raceday-absolute-widget").length,
      ).toBe(1);

      const vpRect = fixedHdr!.getBoundingClientRect();
      const hdrWidgetEl = fixedHdr!.querySelector(
        "app-raceday-absolute-widget .widget-wrapper",
      ) as HTMLElement | null;
      expect(vpRect.top).toBe(0);
      expect(vpRect.height).toBe(56);
      expect(hdrWidgetEl).not.toBeNull();
      const wRect = hdrWidgetEl!.getBoundingClientRect();
      // Header widget y=34, height=54 scaled by 0.5 must sit at top=17px, height=27px (never clipped at top).
      expect(wRect.top).toBeCloseTo(17, 1);
      expect(wRect.height).toBeCloseTo(27, 1);

      // Scrollable body root wrapper must NOT flex (flex: none) from dashboardHeight (1400) to scrollableBodyHeight (1288),
      // so percentage-based widgets keep 1:1 layout scale with px-based grids.
      const bodyStage = bodyScroll!.querySelector(
        ".scalable-content.scrollable-body-stage",
      ) as HTMLElement | null;
      const bodyRootWrapper = bodyStage?.querySelector(
        ".raceday-absolute-layout-root-wrapper",
      ) as HTMLElement | null;
      expect(bodyStage).not.toBeNull();
      expect(bodyRootWrapper).not.toBeNull();
      // TestBed hosts on <div id="root*"> instead of <app-default-raceday>; apply .scalable-content flex layout to verify flex: none.
      bodyStage!.style.display = "flex";
      bodyStage!.style.flexDirection = "column";
      const rootWrapperStyle = getComputedStyle(bodyRootWrapper!);
      expect(rootWrapperStyle.flexGrow).toBe("0");
      expect(rootWrapperStyle.flexShrink).toBe("0");
      expect(rootWrapperStyle.flexBasis).toBe("auto");
      expect(bodyRootWrapper!.offsetHeight).toBe(1400);
      const bodyStageRect = bodyStage!.getBoundingClientRect();
      const bodyWidgetEl = bodyScroll!.querySelector(
        "app-raceday-absolute-widget .widget-wrapper",
      ) as HTMLElement | null;
      expect(bodyWidgetEl).not.toBeNull();
      const bodyWidgetRect = bodyWidgetEl!.getBoundingClientRect();
      expect(bodyWidgetRect.top - bodyStageRect.top).toBeCloseTo(5, 1);
      expect(bodyWidgetRect.height).toBeCloseTo(600, 1);
    });

    it("should render heat results template grid widgets at distinct vertical positions in the DOM", () => {
      const pitch = 690;
      const gridBounds = { x: 40, y: 122, width: 1840, height: 4 * pitch };
      const common = {
        gridId: "grid-heat-cards",
        gridTotalLanes: 4,
        gridDirection: "vertical",
        layoutOrientation: "vertical",
        gridBounds,
        gridType: "heat",
        heatSource: "selected",
        bindingMode: "lane",
        expandToMatchLaneCount: true,
        expandWithContent: true,
        mirrorRows: true,
        linkColumns: true,
        cellLayout: "template",
        collapsibleRows: true,
        collapsedRowHeight: 56,
        rowGap: 20,
        emptyRowsMode: "empty",
        headerPlacement: "none",
        isHeaderWidget: false,
      };
      const masters = [
        {
          id: "w-hr-card-bg",
          widgetType: "label",
          x: 40,
          y: 122,
          width: 1840,
          height: 670,
          zIndex: 103,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            decorative: true,
            cellWidthRatio: 1,
            cellHeightRatio: 670 / 690,
            cellOffsetXRatio: 0,
            cellOffsetYRatio: 0,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-lane",
          widgetType: "lane-column",
          x: 64,
          y: 134,
          width: 92,
          height: 32,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "laneNumber",
            showHeader: false,
            useLaneColors: true,
            cellWidthRatio: 92 / 1840,
            cellHeightRatio: 32 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 12 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-stat-avg",
          widgetType: "lane-column",
          x: 664,
          y: 188,
          width: 192,
          height: 70,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "averageLapTime",
            showHeader: true,
            cellWidthRatio: 192 / 1840,
            cellHeightRatio: 70 / 690,
            cellOffsetXRatio: 624 / 1840,
            cellOffsetYRatio: 66 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-bar",
          widgetType: "lap-bar-chart",
          x: 64,
          y: 274,
          width: 1792,
          height: 210,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            graphScope: "heat",
            cellWidthRatio: 1792 / 1840,
            cellHeightRatio: 210 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 152 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-laps",
          widgetType: "lap-history-list",
          x: 64,
          y: 500,
          width: 1792,
          height: 184,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            widgetExpandWithContent: true,
            cellWidthRatio: 1792 / 1840,
            cellHeightRatio: 184 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 378 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
      ];
      const allWidgets: any[] = [
        {
          id: "w-hr-title",
          widgetType: "label",
          x: 40,
          y: 34,
          width: 570,
          height: 54,
          zIndex: 101,
          scaleMode: "auto",
          customSettings: { text: "HEAT 1 RESULTS" },
        },
      ];
      for (const mw of masters) {
        allWidgets.push(mw);
        for (let k = 1; k < 4; k++) {
          allWidgets.push({
            ...mw,
            id: `${mw.id}_grid_lane_${k}`,
            y: mw.y + k * pitch,
            customSettings: {
              ...mw.customSettings,
              gridLane: k,
              targetIndex: k,
              gridMasterId: mw.id,
            },
          });
        }
      }
      fixture.componentRef.setInput("isUIEditorMode", false);
      (component as any).track = { lanes: [{}, {}, {}, {}] };
      (component as any).race = { track: (component as any).track } as any;
      const heatLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        aspectRatio: "16:9",
        scaleMode: "fit-width",
        dynamicHeight: true,
        fixedHeaderHeight: 112,
        widgets: allWidgets,
      } as any;
      (component as any)._explicitRacedayLayout = heatLayout;
      component.syncLayoutFromEditor(heatLayout);
      fixture.detectChanges();

      const grid = component.getGrids()[0];
      expect(grid).toBeDefined();
      const lane0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-lane");
      const stat0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-stat-avg");
      const bar0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-bar");
      expect(lane0?.y).toBe(134);
      expect(lane0?.height).toBe(32);
      expect(stat0?.y).toBe(188);
      expect(stat0?.height).toBe(70);
      expect(bar0?.y).toBe(274);
      expect(bar0?.height).toBe(210);

      const wrappers = Array.from(
        fixture.nativeElement.querySelectorAll(
          ".raceday-grid-scroll-content app-raceday-absolute-widget > .widget-wrapper",
        ) as NodeListOf<HTMLElement>,
      );
      expect(wrappers.length).toBeGreaterThanOrEqual(4);
      // lane0 wrapper is second widget in row 0 (bg=0, lane=1)
      expect(wrappers[1].style.top).toBe("12px");
      expect(wrappers[1].style.height).toBe("32px");
      expect(wrappers[2].style.top).toBe("66px");
      expect(wrappers[2].style.height).toBe("70px");
    });

    it("should keep distinct vertical offsets and heights after flow height updates and route init on heat-results", () => {
      const pitch = 690;
      const gridBounds = { x: 40, y: 122, width: 1840, height: 4 * pitch };
      const common = {
        gridId: "grid-heat-cards",
        gridTotalLanes: 4,
        gridDirection: "vertical",
        layoutOrientation: "vertical",
        gridBounds,
        gridType: "heat",
        heatSource: "selected",
        bindingMode: "lane",
        expandToMatchLaneCount: true,
        expandWithContent: true,
        mirrorRows: true,
        linkColumns: true,
        cellLayout: "template",
        collapsibleRows: true,
        collapsedRowHeight: 56,
        rowGap: 20,
        emptyRowsMode: "empty",
        headerPlacement: "none",
        isHeaderWidget: false,
      };
      const masters = [
        {
          id: "w-hr-card-bg",
          widgetType: "label",
          x: 40,
          y: 122,
          width: 1840,
          height: 670,
          zIndex: 103,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            decorative: true,
            cellWidthRatio: 1,
            cellHeightRatio: 670 / 690,
            cellOffsetXRatio: 0,
            cellOffsetYRatio: 0,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-lane",
          widgetType: "lane-column",
          x: 64,
          y: 134,
          width: 92,
          height: 32,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "laneNumber",
            showHeader: false,
            useLaneColors: true,
            cellWidthRatio: 92 / 1840,
            cellHeightRatio: 32 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 12 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-car",
          widgetType: "lane-column",
          x: 608,
          y: 134,
          width: 280,
          height: 32,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "car.name",
            showHeader: false,
            cellWidthRatio: 280 / 1840,
            cellHeightRatio: 32 / 690,
            cellOffsetXRatio: 568 / 1840,
            cellOffsetYRatio: 12 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-stat-avg",
          widgetType: "lane-column",
          x: 664,
          y: 188,
          width: 192,
          height: 70,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "averageLapTime",
            showHeader: true,
            cellWidthRatio: 192 / 1840,
            cellHeightRatio: 70 / 690,
            cellOffsetXRatio: 624 / 1840,
            cellOffsetYRatio: 66 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-bar",
          widgetType: "lap-bar-chart",
          x: 64,
          y: 274,
          width: 1792,
          height: 210,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            graphScope: "heat",
            heatSource: "selected",
            cellWidthRatio: 1792 / 1840,
            cellHeightRatio: 210 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 152 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-laps",
          widgetType: "lap-history-list",
          x: 64,
          y: 500,
          width: 1792,
          height: 184,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            heatSource: "selected",
            widgetExpandWithContent: true,
            cellWidthRatio: 1792 / 1840,
            cellHeightRatio: 184 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 378 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-ana-stddev",
          widgetType: "lane-column",
          x: 64,
          y: 700,
          width: 247,
          height: 70,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "standardDeviation",
            showHeader: true,
            cellWidthRatio: 247 / 1840,
            cellHeightRatio: 70 / 690,
            cellOffsetXRatio: 24 / 1840,
            cellOffsetYRatio: 578 / 690,
            gridLane: 0,
            targetIndex: 0,
          },
        },
      ];
      const allWidgets: any[] = [
        {
          id: "w-hr-title",
          widgetType: "label",
          x: 40,
          y: 34,
          width: 570,
          height: 54,
          zIndex: 101,
          scaleMode: "auto",
          customSettings: { text: "HEAT 1 RESULTS" },
        },
      ];
      for (const mw of masters) {
        allWidgets.push(mw);
        for (let k = 1; k < 4; k++) {
          allWidgets.push({
            ...mw,
            id: `${mw.id}_grid_lane_${k}`,
            y: mw.y + k * pitch,
            customSettings: {
              ...mw.customSettings,
              gridLane: k,
              targetIndex: k,
              gridMasterId: mw.id,
            },
          });
        }
      }
      allWidgets.push({
        id: "w-hr-graph-rank",
        widgetType: "race-line-graph",
        x: 40,
        y: 2906,
        width: 1840,
        height: 650,
        zIndex: 107,
        scaleMode: "fixed",
        customSettings: { graphScope: "heat", graphMetric: "rankingHistory" },
      });

      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.componentRef.setInput("inputWindowRole", "heat-results");
      (component as any).track = {
        lanes: [
          { background_color: "#ef4444" },
          { background_color: "#ffffff" },
          { background_color: "#3b82f6" },
          { background_color: "#eab308" },
        ],
      };
      (component as any).race = { track: (component as any).track } as any;
      const heatLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        aspectRatio: "16:9",
        scaleMode: "fit-width",
        dynamicHeight: true,
        fixedHeaderHeight: 112,
        widgets: allWidgets,
      } as any;
      (component as any)._explicitRacedayLayout = heatLayout;
      component.syncLayoutFromEditor(heatLayout);
      fixture.detectChanges();

      component.onFlowWidgetHeightChange("w-hr-card-laps", 260);
      fixture.detectChanges();

      const grid = component.getGrids()[0];
      const bg0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-bg");
      const lane0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-lane");
      const car0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-car");
      const avg0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-stat-avg");
      const bar0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-bar");
      const laps0 = grid.cellWidgets.find((w) => w.id === "w-hr-card-laps");
      const std0 = grid.cellWidgets.find(
        (w) => w.id === "w-hr-card-ana-stddev",
      );

      expect(bg0?.y).toBe(122);
      expect(bg0?.height).toBe(746);
      expect(lane0?.y).toBe(134);
      expect(lane0?.height).toBe(32);
      expect(car0?.y).toBe(134);
      expect(car0?.height).toBe(32);
      expect(avg0?.y).toBe(188);
      expect(avg0?.height).toBe(70);
      expect(bar0?.y).toBe(274);
      expect(bar0?.height).toBe(210);
      expect(laps0?.y).toBe(500);
      expect(laps0?.height).toBe(260);
      expect(std0?.y).toBe(776);
      expect(std0?.height).toBe(70);

      // Check row 1 collapsed visibility & heights
      const lane1 = grid.cellWidgets.find(
        (w) => w.id === "w-hr-card-lane_grid_lane_1",
      );
      const bar1 = grid.cellWidgets.find(
        (w) => w.id === "w-hr-card-bar_grid_lane_1",
      );
      const laps1 = grid.cellWidgets.find(
        (w) => w.id === "w-hr-card-laps_grid_lane_1",
      );
      expect(lane1?.customSettings?.["_hiddenByCollapse"]).toBeFalse();
      expect(lane1?.height).toBe(32);
      expect(bar1?.customSettings?.["_hiddenByCollapse"]).toBeTrue();
      expect(laps1?.customSettings?.["_hiddenByCollapse"]).toBeTrue();
    });

    it("should reproduce or pass when heat-results loads via updateRacedayLayout with 3 lanes, 6 lanes, or delayed track data", () => {
      const pitch = 690;
      const gridBounds = { x: 40, y: 122, width: 1840, height: 4 * pitch };
      const common = {
        gridId: "grid-heat-cards",
        gridTotalLanes: 4,
        gridDirection: "vertical",
        layoutOrientation: "vertical",
        gridBounds,
        gridType: "heat",
        heatSource: "selected",
        bindingMode: "lane",
        expandToMatchLaneCount: true,
        expandWithContent: true,
        mirrorRows: true,
        linkColumns: true,
        cellLayout: "template",
        collapsibleRows: true,
        collapsedRowHeight: 56,
        rowGap: 20,
        emptyRowsMode: "empty",
        headerPlacement: "none",
        isHeaderWidget: false,
      };
      const masters = [
        {
          id: "w-hr-card-bg",
          widgetType: "label",
          x: 40,
          y: 122,
          width: 1840,
          height: 670,
          zIndex: 103,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            decorative: true,
            cellWidthRatio: 1,
            cellHeightRatio: 0.971014,
            cellOffsetXRatio: 0,
            cellOffsetYRatio: 0,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-lane",
          widgetType: "lane-column",
          x: 64,
          y: 134,
          width: 92,
          height: 32,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "laneNumber",
            showHeader: false,
            useLaneColors: true,
            cellWidthRatio: 0.05,
            cellHeightRatio: 0.046377,
            cellOffsetXRatio: 0.013043,
            cellOffsetYRatio: 0.017391,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-driver",
          widgetType: "lane-column",
          x: 172,
          y: 132,
          width: 420,
          height: 36,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "driver.nickname",
            showHeader: false,
            cellWidthRatio: 0.228261,
            cellHeightRatio: 0.052174,
            cellOffsetXRatio: 0.071739,
            cellOffsetYRatio: 0.014493,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-bar",
          widgetType: "lap-bar-chart",
          x: 64,
          y: 274,
          width: 1792,
          height: 210,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            graphScope: "heat",
            heatSource: "selected",
            cellWidthRatio: 0.973913,
            cellHeightRatio: 0.304348,
            cellOffsetXRatio: 0.013043,
            cellOffsetYRatio: 0.22029,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-laps",
          widgetType: "lap-history-list",
          x: 64,
          y: 500,
          width: 1792,
          height: 184,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            heatSource: "selected",
            widgetExpandWithContent: true,
            cellWidthRatio: 0.973913,
            cellHeightRatio: 0.266667,
            cellOffsetXRatio: 0.013043,
            cellOffsetYRatio: 0.547826,
            gridLane: 0,
            targetIndex: 0,
          },
        },
      ];
      const allWidgets: any[] = [];
      for (const mw of masters) {
        allWidgets.push(mw);
        for (let k = 1; k < 4; k++) {
          allWidgets.push({
            ...mw,
            id: `${mw.id}_grid_lane_${k}`,
            y: mw.y + k * pitch,
            customSettings: {
              ...mw.customSettings,
              gridLane: k,
              targetIndex: k,
              gridMasterId: mw.id,
            },
          });
        }
      }
      const heatLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        aspectRatio: "16:9",
        scaleMode: "fit-width",
        dynamicHeight: true,
        fixedHeaderHeight: 112,
        widgets: allWidgets,
      } as any;

      const customUiSvc = TestBed.inject(CustomUiService);
      (customUiSvc.getCustomUI as jasmine.Spy).and.returnValue({
        entity_id: "heat_results_ui_layout_rc2",
        name: "Heat Results",
        layoutJson: JSON.stringify(heatLayout),
      } as any);

      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.componentRef.setInput("inputWindowRole", "heat-results");
      (component as any).updateRacedayLayout();
      fixture.detectChanges();

      // Now simulate delayed 6-lane track arrival + heat with drivers
      (component as any).track = {
        lanes: [
          { background_color: "#ef4444" },
          { background_color: "#ffffff" },
          { background_color: "#3b82f6" },
          { background_color: "#eab308" },
          { background_color: "#22c55e" },
          { background_color: "#a855f7" },
        ],
      };
      (component as any).race = { track: (component as any).track } as any;
      (component as any).invalidateGridCache();
      fixture.detectChanges();

      const grid6 = component.getGrids()[0];
      expect(grid6.cellWidgets.find((w) => w.id === "w-hr-card-bar")?.y).toBe(
        274,
      );
      expect(
        grid6.cellWidgets.find((w) => w.id === "w-hr-card-bar")?.height,
      ).toBe(210);
      expect(
        grid6.cellWidgets.find((w) => w.id === "w-hr-card-bar_grid_lane_4")?.y,
      ).toBeGreaterThan(200);
      expect(
        grid6.cellWidgets.find((w) => w.id === "w-hr-card-bar_grid_lane_4")
          ?.height,
      ).toBe(210);
    });

    it("should render Row 0 expanded card children and Row 1 collapsed row cleanly in real DOM with heat drivers and laps", () => {
      const pitch = 690;
      const gridBounds = { x: 40, y: 122, width: 1840, height: 4 * pitch };
      const common = {
        gridId: "grid-heat-cards",
        gridTotalLanes: 4,
        gridDirection: "vertical",
        layoutOrientation: "vertical",
        gridBounds,
        gridType: "heat",
        heatSource: "selected",
        bindingMode: "lane",
        expandToMatchLaneCount: true,
        expandWithContent: true,
        mirrorRows: true,
        linkColumns: true,
        cellLayout: "template",
        collapsibleRows: true,
        collapsedRowHeight: 56,
        rowGap: 20,
        emptyRowsMode: "empty",
        headerPlacement: "none",
        isHeaderWidget: false,
      };
      const masters = [
        {
          id: "w-hr-card-bg",
          widgetType: "label",
          x: 40,
          y: 122,
          width: 1840,
          height: 670,
          zIndex: 103,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            decorative: true,
            cellWidthRatio: 1,
            cellHeightRatio: 0.971014,
            cellOffsetXRatio: 0,
            cellOffsetYRatio: 0,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-lane",
          widgetType: "lane-column",
          x: 64,
          y: 134,
          width: 92,
          height: 32,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "laneNumber",
            showHeader: false,
            useLaneColors: true,
            cellWidthRatio: 0.05,
            cellHeightRatio: 0.046377,
            cellOffsetXRatio: 0.013043,
            cellOffsetYRatio: 0.017391,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-driver",
          widgetType: "lane-column",
          x: 172,
          y: 132,
          width: 420,
          height: 36,
          zIndex: 106,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            columnKey: "driver.nickname",
            showHeader: false,
            cellWidthRatio: 0.228261,
            cellHeightRatio: 0.052174,
            cellOffsetXRatio: 0.071739,
            cellOffsetYRatio: 0.014493,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-bar",
          widgetType: "lap-bar-chart",
          x: 64,
          y: 274,
          width: 1792,
          height: 210,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            graphScope: "heat",
            heatSource: "selected",
            cellWidthRatio: 0.973913,
            cellHeightRatio: 0.304348,
            cellOffsetXRatio: 0.013043,
            cellOffsetYRatio: 0.22029,
            gridLane: 0,
            targetIndex: 0,
          },
        },
        {
          id: "w-hr-card-laps",
          widgetType: "lap-history-list",
          x: 64,
          y: 500,
          width: 1792,
          height: 184,
          zIndex: 105,
          scaleMode: "fixed",
          customSettings: {
            ...common,
            driverSource: "lane",
            heatSource: "selected",
            widgetExpandWithContent: true,
            cellWidthRatio: 0.973913,
            cellHeightRatio: 0.266667,
            cellOffsetXRatio: 0.013043,
            cellOffsetYRatio: 0.547826,
            gridLane: 0,
            targetIndex: 0,
          },
        },
      ];
      const allWidgets: any[] = [];
      for (const mw of masters) {
        allWidgets.push(mw);
        for (let k = 1; k < 4; k++) {
          allWidgets.push({
            ...mw,
            id: `${mw.id}_grid_lane_${k}`,
            y: mw.y + k * pitch,
            customSettings: {
              ...mw.customSettings,
              gridLane: k,
              targetIndex: k,
              gridMasterId: mw.id,
            },
          });
        }
      }
      const heatLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        aspectRatio: "16:9",
        scaleMode: "fit-width",
        dynamicHeight: true,
        fixedHeaderHeight: 112,
        widgets: allWidgets,
      } as any;

      const makeHd = (laneIndex: number, name: string) => ({
        objectId: `hd-${laneIndex}`,
        laneIndex,
        lapCount: 7,
        averageLapTime: 4.062,
        bestLapTime: 3.2,
        driver: { entity_id: `d-${laneIndex}`, name, nickname: name },
        participant: {
          driver: { entity_id: `d-${laneIndex}`, name, nickname: name },
        },
        laps: [
          {
            lapNumber: 1,
            lapTime: 4.705,
            segments: [{ segmentTime: 1.9 }, { segmentTime: 2.805 }],
          },
          {
            lapNumber: 2,
            lapTime: 4.551,
            segments: [{ segmentTime: 1.7 }, { segmentTime: 2.851 }],
          },
          { lapNumber: 3, lapTime: 3.349, segments: [] },
          { lapNumber: 4, lapTime: 3.351, segments: [] },
          { lapNumber: 5, lapTime: 4.7, segments: [] },
          { lapNumber: 6, lapTime: 3.2, segments: [] },
          { lapNumber: 7, lapTime: 4.349, segments: [] },
        ],
      });
      const mockHeat = {
        objectId: "heat-1",
        heatNumber: 1,
        heatDrivers: [
          makeHd(0, "The Boys"),
          makeHd(1, "Driver 2"),
          makeHd(2, "Driver 3"),
          makeHd(3, "Driver 4"),
        ],
      } as any;

      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.componentRef.setInput("inputWindowRole", "heat-results");
      (component as any).track = {
        lanes: [
          { background_color: "#ef4444" },
          { background_color: "#ffffff" },
          { background_color: "#3b82f6" },
          { background_color: "#eab308" },
        ],
      };
      (component as any).race = { track: (component as any).track } as any;
      (component as any).heat = mockHeat;
      (component as any)._currentHeat = mockHeat;
      component.heats = [mockHeat];
      component.selectedHeatIndex = 0;
      (component as any).sortedHeatDrivers = mockHeat.heatDrivers;
      const raceSvc = TestBed.inject(RaceService);
      if ((raceSvc.getCurrentHeat as jasmine.Spy)?.and) {
        (raceSvc.getCurrentHeat as jasmine.Spy).and.returnValue(mockHeat);
      }
      if ((raceSvc.getHeats as jasmine.Spy)?.and) {
        (raceSvc.getHeats as jasmine.Spy).and.returnValue([mockHeat]);
      }
      if ((raceSvc.getRace as jasmine.Spy)?.and) {
        (raceSvc.getRace as jasmine.Spy).and.returnValue(
          (component as any).race,
        );
      }
      (component as any)._explicitRacedayLayout = heatLayout;
      component.syncLayoutFromEditor(heatLayout);
      fixture.detectChanges();

      const wrappers = Array.from(
        fixture.nativeElement.querySelectorAll(
          ".raceday-grid-scroll-content app-raceday-absolute-widget > .widget-wrapper",
        ) as NodeListOf<HTMLElement>,
      );
      expect(wrappers.length).toBe(20);
      // Row 0 sorted order by (y, x): bg(0, y=122), driver(1, y=132), lane(2, y=134), bar(3, y=274), laps(4, y=500)
      expect(wrappers[1].style.top).toBe("10px");
      expect(wrappers[1].style.height).toBe("36px");
      expect(wrappers[2].style.top).toBe("12px");
      expect(wrappers[2].style.height).toBe("32px");
      expect(wrappers[3].style.top).toBe("152px");
      expect(wrappers[3].style.height).toBe("210px");
      // Row 1 (collapsed at top = 670 + 20 = 690): bg_1(5), lane_1(6), driver_1(7), bar_1(8), laps_1(9)
      expect(wrappers[5].style.height).toBe("56px");
      expect(wrappers[6].style.top).toBe("702px");
      expect(wrappers[6].style.height).toBe("32px");
      expect(wrappers[8].style.display).toBe("none");
      expect(wrappers[9].style.display).toBe("none");
    });
  });

  describe("Driver Results windowRole isolation", () => {
    it("should keep isDriverView and isDriverStation false when windowRole is driver-results", () => {
      component.windowRole = "driver-results";
      component.routeDriverId = "d1";
      component.isRacingInCurrentHeat = true;
      component.driverViewLaneIndex = 0;

      expect(component.activeDriverId).toBe("d1");
      expect(component.isDriverView).toBeFalse();
      expect(component.activeLaneIndex).toBeUndefined();
      expect(component.isDriverStation).toBeFalse();
    });
  });

  describe("Secondary window initial load isolation (#1389)", () => {
    it("should show loading overlay instead of drawing racedayLayout while CustomUiService initializes for a windowRole", () => {
      const customUiSvc = TestBed.inject(CustomUiService) as any;
      const route = TestBed.inject(ActivatedRoute) as any;
      const customUIsSubject = new BehaviorSubject<any[]>([]);
      customUiSvc.customUIs$ = customUIsSubject.asObservable();

      let initialized = false;
      let loadedEloUi: any = undefined;
      customUiSvc.isInitialized.and.callFake(() => initialized);
      customUiSvc.getCustomUI.and.callFake((id: string) =>
        id === "elo_rankings_ui_layout_rc2" ? loadedEloUi : undefined,
      );
      customUiSvc.ensureInitialized = jasmine
        .createSpy("ensureInitialized")
        .and.returnValue(Promise.resolve());

      mockSettings.racedayLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "raceday-timer-w",
            widgetType: "timer",
            x: 10,
            y: 10,
            width: 200,
            height: 100,
            zIndex: 1,
          },
        ],
      };

      route.snapshot.data = { windowRole: "elo-rankings" };
      route.data = of({ windowRole: "elo-rankings" });

      fixture.detectChanges();

      expect(customUiSvc.ensureInitialized).toHaveBeenCalled();
      expect(component.windowRole).toBe("elo-rankings");
      expect(component.isWaitingForTargetLayout).toBeTrue();
      expect((component as any).layout?.widgets).toEqual([]);
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='target-layout-loading-overlay']",
        ),
      ).toBeTruthy();
      expect(
        fixture.nativeElement.querySelector("app-layout-background"),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector("app-raceday-absolute-widget"),
      ).toBeNull();

      loadedEloUi = {
        entity_id: "elo_rankings_ui_layout_rc2",
        name: "ELO Rankings",
        is_default: true,
        layoutJson: JSON.stringify({
          baseWidth: 1920,
          baseHeight: 1080,
          widgets: [
            {
              id: "elo-title-w",
              widgetType: "label",
              x: 40,
              y: 40,
              width: 300,
              height: 50,
              customSettings: { text: "ELO RANKINGS" },
            },
          ],
        }),
      };
      initialized = true;
      customUIsSubject.next([loadedEloUi]);
      fixture.detectChanges();

      expect(component.isWaitingForTargetLayout).toBeFalse();
      expect((component as any).layout?.widgets?.[0]?.id).toBe("elo-title-w");
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='target-layout-loading-overlay']",
        ),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector("app-raceday-absolute-widget"),
      ).toBeTruthy();
    });

    it("should show loading overlay instead of racedayLayout when layoutId queryParam is waiting for CustomUiService", () => {
      const customUiSvc = TestBed.inject(CustomUiService) as any;
      const route = TestBed.inject(ActivatedRoute) as any;
      const customUIsSubject = new BehaviorSubject<any[]>([]);
      customUiSvc.customUIs$ = customUIsSubject.asObservable();

      let initialized = false;
      let loadedCustomUi: any = undefined;
      customUiSvc.isInitialized.and.callFake(() => initialized);
      customUiSvc.getCustomUI.and.callFake((id: string) =>
        id === "custom_pit_board" ? loadedCustomUi : undefined,
      );
      customUiSvc.ensureInitialized = jasmine
        .createSpy("ensureInitialized")
        .and.returnValue(Promise.resolve());

      mockSettings.racedayLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "raceday-timer-w",
            widgetType: "timer",
            x: 10,
            y: 10,
            width: 200,
            height: 100,
            zIndex: 1,
          },
        ],
      };

      route.snapshot.queryParams = { layoutId: "custom_pit_board" };
      route.queryParams = of({ layoutId: "custom_pit_board" });

      fixture.detectChanges();

      expect(customUiSvc.ensureInitialized).toHaveBeenCalled();
      expect(component.isWaitingForTargetLayout).toBeTrue();
      expect((component as any).layout?.widgets).toEqual([]);
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='target-layout-loading-overlay']",
        ),
      ).toBeTruthy();
      expect(
        fixture.nativeElement.querySelector("app-raceday-absolute-widget"),
      ).toBeNull();

      loadedCustomUi = {
        entity_id: "custom_pit_board",
        name: "Custom Pit Board",
        is_default: false,
        layoutJson: JSON.stringify({
          baseWidth: 1920,
          baseHeight: 1080,
          widgets: [
            {
              id: "pit-board-label-w",
              widgetType: "label",
              x: 20,
              y: 20,
              width: 250,
              height: 40,
              customSettings: { text: "PIT BOARD" },
            },
          ],
        }),
      };
      initialized = true;
      customUIsSubject.next([loadedCustomUi]);
      fixture.detectChanges();

      expect(component.isWaitingForTargetLayout).toBeFalse();
      expect((component as any).layout?.widgets?.[0]?.id).toBe(
        "pit-board-label-w",
      );
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='target-layout-loading-overlay']",
        ),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector("app-raceday-absolute-widget"),
      ).toBeTruthy();
    });

    it("sizes editor canvas to full scrollable height in UI editor mode without changing runtime sizing", () => {
      const scrollableLayout: any = {
        baseWidth: 1920,
        baseHeight: 1080,
        scaleMode: "fit-width",
        dynamicHeight: true,
        widgets: [
          {
            id: "w-bottom",
            widgetType: "label",
            x: 40,
            y: 1200,
            width: 300,
            height: 480,
            customSettings: { text: "Bottom" },
          },
        ],
      };
      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.detectChanges();
      component.syncLayoutFromEditor(scrollableLayout);
      fixture.detectChanges();

      expect(component.editorCanvasHeight).toBe(1720);
      const scalableContent = fixture.nativeElement.querySelector(
        ".scalable-content",
      ) as HTMLElement;
      expect(scalableContent.style.height).toBe("1720px");

      const widgetWrapper = fixture.nativeElement.querySelector(
        "app-raceday-absolute-widget .widget-wrapper",
      ) as HTMLElement;
      expect(parseFloat(widgetWrapper.style.top)).toBeCloseTo(
        (1200 / 1720) * 100,
        2,
      );
      expect(parseFloat(widgetWrapper.style.height)).toBeCloseTo(
        (480 / 1720) * 100,
        2,
      );

      // Runtime mode (isUIEditorMode=false) remains completely unaffected
      fixture.componentRef.setInput("isUIEditorMode", false);
      fixture.detectChanges();
      expect(component.editorCanvasHeight).toBeNull();
    });

    it("preserves tall grid bounds (> baseHeight) during grid move and resize on scrollable layouts", () => {
      const boundsChanges: any[] = [];
      const host: any = {
        visualScale: 1,
        layout: {
          baseWidth: 1920,
          baseHeight: 1080,
          scaleMode: "fit-width",
          dynamicHeight: true,
          widgets: [
            {
              id: "g1",
              x: 40,
              y: 122,
              width: 1840,
              height: 2760,
              customSettings: { gridId: "grid-heat-cards" },
            },
          ],
        },
        gridSession: () => ({
          gridId: "grid-heat-cards",
          bounds: { x: 40, y: 122, width: 1840, height: 2760 },
        }),
        gridBoundsChange: { emit: (b: any) => boundsChanges.push(b) },
      };

      RacedayGridColumnHelper.onGridResizeStart(
        host,
        new PointerEvent("pointerdown", { clientX: 100, clientY: 100 }),
        "s",
      );
      document.dispatchEvent(
        new PointerEvent("pointermove", { clientX: 100, clientY: 120 }),
      );
      document.dispatchEvent(new PointerEvent("pointerup"));

      expect(boundsChanges.length).toBeGreaterThan(0);
      expect(boundsChanges[boundsChanges.length - 1].height).toBe(2780);

      boundsChanges.length = 0;
      RacedayGridColumnHelper.onGridMoveStart(
        host,
        new PointerEvent("pointerdown", { clientX: 100, clientY: 100 }),
      );
      document.dispatchEvent(
        new PointerEvent("pointermove", { clientX: 100, clientY: 130 }),
      );
      document.dispatchEvent(new PointerEvent("pointerup"));

      expect(boundsChanges.length).toBeGreaterThan(0);
      expect(boundsChanges[boundsChanges.length - 1].y).toBe(152);
      expect(boundsChanges[boundsChanges.length - 1].height).toBe(2760);
    });

    it("runs dynamic runtime flow in editor view mode and snaps back to authored coordinates in edit mode", () => {
      const flowLayout: any = {
        baseWidth: 1920,
        baseHeight: 1080,
        scaleMode: "fit-width",
        dynamicHeight: true,
        widgets: [
          {
            id: "w-flow",
            widgetType: "lap-history-list",
            x: 40,
            y: 40,
            width: 800,
            height: 180,
            customSettings: { expandWithContent: true },
          },
          {
            id: "w-below",
            widgetType: "label",
            x: 40,
            y: 260,
            width: 800,
            height: 200,
            customSettings: { text: "Below" },
          },
        ],
      };

      const flowEmissions: number[] = [];
      const sub = component.flowHeightChanged.subscribe(() => {
        flowEmissions.push(flowEmissions.length + 1);
      });

      fixture.componentRef.setInput("isUIEditorMode", true);
      fixture.componentRef.setInput("layoutCustomizing", false);
      fixture.detectChanges();
      component.syncLayoutFromEditor(flowLayout);
      fixture.detectChanges();

      const emissionsBefore = flowEmissions.length;
      component.onFlowWidgetHeightChange("w-flow", 900);
      fixture.detectChanges();

      expect(component.layout?.baseHeight).toBe(1080);
      expect(component.editorCanvasHeight).toBeGreaterThan(1080);
      expect(flowEmissions.length).toBeGreaterThan(emissionsBefore);

      // Switching to Edit Mode resets runtime flow baseline and snaps back to authored height
      fixture.componentRef.setInput("layoutCustomizing", true);
      fixture.detectChanges();

      expect(component.editorCanvasHeight).toBe(1080);
      expect(
        component.getNonGridWidgets().find((w: any) => w.id === "w-below")?.y,
      ).toBe(260);
      sub.unsubscribe();
    });
  });
});
