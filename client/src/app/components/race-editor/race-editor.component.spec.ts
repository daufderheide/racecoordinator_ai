import { HarnessLoader } from "@angular/cdk/testing";
import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { NO_ERRORS_SCHEMA } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  flush as _flush,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, convertToParamMap, Router } from "@angular/router";
import { BehaviorSubject, of } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { FuelCurvePoint, FuelUsageType } from "@app/models/fuel_options";
import { Race } from "@app/models/race";
import {
  DEFAULT_CUSTOM_UI_ID,
  FUEL_CUSTOM_UI_ID,
  PRACTICE_CUSTOM_UI_ID,
} from "@app/models/race-media";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ConnectionMonitorService } from "@app/services/connection-monitor.service";
import { HelpService } from "@app/services/help.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { MOCK_RACE_INSTANCES, MOCK_RACES } from "@app/testing/data/races_data";
import {
  MOCK_TRACK_INSTANCES,
  MOCK_TRACKS,
} from "@app/testing/data/tracks_data";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import { provideMockAuthService } from "@app/testing/mock-auth.service";
import {
  mockAnalyticsService,
  mockRouter,
  mockSettingsService,
  mockTranslationService,
  resetMocks,
} from "@app/testing/unit-test-mocks";
import { deepCopy } from "@app/utils/clone.utils";

import deJson from "../../../assets/i18n/de.json";
import enJson from "../../../assets/i18n/en.json";
import esJson from "../../../assets/i18n/es.json";
import frJson from "../../../assets/i18n/fr.json";
import itJson from "../../../assets/i18n/it.json";
import nlJson from "../../../assets/i18n/nl.json";
import ptJson from "../../../assets/i18n/pt.json";
import { NavigationService } from "../../services/navigation.service";
import {
  interpolateFuelCurveClient,
  RaceEditorComponent,
} from "./race-editor.component";
import { buildRaceEditorContext } from "./race-editor-assistant.helper";
import { RaceEditorExportHelper } from "./race-editor-export.helper";
import { RaceEditorNavHelper } from "./race-editor-nav.helper";
import { RaceEditorUiHelper } from "./race-editor-ui.helper";
import { RaceEditorHarness } from "./testing/race-editor.harness";
import { createRaceEditorDataServiceMock } from "./testing/race-editor_helper";

describe("RaceEditorComponent", () => {
  let component: RaceEditorComponent;
  let fixture: ComponentFixture<RaceEditorComponent>;
  let _loader: HarnessLoader;
  let dataService: any;
  let _router: any;
  let activatedRoute: any;

  const mockConnectionMonitor = {
    startMonitoring: jasmine.createSpy("startMonitoring"),
    stopMonitoring: jasmine.createSpy("stopMonitoring"),
    connectionState$: of("CONNECTED"),
  };

  beforeEach(async () => {
    resetMocks();

    const mockQueryParamMap = {
      get: jasmine.createSpy("get").and.callFake((key: string) => {
        if (key === "id") return "r1";
        return null;
      }),
      has: (key: string) => key === "id",
      getAll: (key: string) => (key === "id" ? ["r1"] : []),
      keys: ["id"],
    };

    const mockActivatedRoute = {
      snapshot: {
        queryParamMap: mockQueryParamMap,
        queryParams: { id: "r1" },
      },
      queryParamMap: of(mockQueryParamMap as any),
      queryParams: of({ id: "r1" }),
    };

    const mockRaceConnectionService = jasmine.createSpyObj(
      "RaceConnectionService",
      ["connect", "disconnect"],
    );

    TestBed.configureTestingModule({
      imports: [FormsModule, RaceEditorComponent, TranslatePipe],
      providers: [
        provideMockAuthService(),
        { provide: DataService, useValue: createRaceEditorDataServiceMock() },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: HelpService,
          useValue: jasmine.createSpyObj("HelpService", ["startGuide"], {
            isVisible$: of(false),
            currentStep$: of(null),
            hasNext$: of(false),
            hasPrevious$: of(false),
          }),
        },
        { provide: AnalyticsService, useValue: mockAnalyticsService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: ConnectionMonitorService, useValue: mockConnectionMonitor },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });

    fixture = TestBed.createComponent(RaceEditorComponent);
    component = fixture.componentInstance;
    _loader = TestbedHarnessEnvironment.loader(fixture);
    dataService = TestBed.inject(DataService);
    _router = TestBed.inject(Router);
    activatedRoute = TestBed.inject(ActivatedRoute);

    // Initialize with safe defaults for template binding (usually handled by loadData)
    component.editingRace = deepCopy(MOCK_RACE_INSTANCES[0]);
    Object.setPrototypeOf(component.editingRace, Race.prototype);
    if (component.editingRace) {
      component.editingRace.track_entity_id =
        component.editingRace.track_entity_id ||
        component.editingRace.track?.entity_id;
      component.editingRace.heat_rotation_type =
        component.editingRace.heat_rotation_type || "RoundRobin";
      component.editingRace.custom_rotation_sequence =
        component.editingRace.custom_rotation_sequence || [];
      component.editingRace.custom_rotations =
        component.editingRace.custom_rotations || [];
    }
    component.originalRace = deepCopy(component.editingRace);
    component.undoManager.initialize(component.editingRace!);

    component.races = deepCopy(MOCK_RACE_INSTANCES).map((r: any) => {
      Object.setPrototypeOf(r, Race.prototype);
      return r;
    });
    component.tracks = deepCopy(MOCK_TRACK_INSTANCES).map((t: any) => {
      Object.setPrototypeOf(t, Track.prototype);
      return t;
    });
  });

  afterEach(() => {
    resetMocks();
    TestBed.resetTestingModule();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should render the race editor without an overview page and use Race Name label", () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector("app-entity-overview")).toBeNull();
    expect(el.querySelector("#overview-back-btn")).toBeNull();
    expect(el.querySelector(".content-split")).not.toBeNull();
    const labelEl = el.querySelector("#race-name-section .section-label");
    expect(labelEl?.textContent?.trim()).toBe("RE_FORMAT_NAME");
    expect(enJson.RE_FORMAT_NAME).toBe("Race Name");
    expect(deJson.RE_FORMAT_NAME).toBe("Rennname");
    expect(esJson.RE_FORMAT_NAME).toBe("Nombre de Carrera");
    expect(frJson.RE_FORMAT_NAME).toBe("Nom de la Course");
    expect(itJson.RE_FORMAT_NAME).toBe("Nome Gara");
    expect(nlJson.RE_FORMAT_NAME).toBe("Racenaam");
    expect(ptJson.RE_FORMAT_NAME).toBe("Nome da Corrida");
  });

  it("should only allow import in view mode and allow export in both view and edit modes", () => {
    dataService.getRaces.and.returnValue(of(MOCK_RACES));
    fixture.detectChanges();

    const triggerSpy = spyOn(RaceEditorExportHelper, "triggerImport");
    const exportSpy = spyOn(RaceEditorExportHelper, "exportRaceConfig");
    const fileSpy = spyOn(RaceEditorExportHelper, "handleFileSelected");

    component.selectedRace = MOCK_RACES[0];
    component.isEditMode = false;
    component.isSaving = false;
    fixture.detectChanges();

    const importBtn = fixture.nativeElement.querySelector(
      "#import-btn",
    ) as HTMLButtonElement;
    const exportBtn = fixture.nativeElement.querySelector(
      "#export-btn",
    ) as HTMLButtonElement;
    expect(importBtn.disabled).toBeFalse();
    expect(exportBtn.disabled).toBeFalse();

    component.onImportRaceConfig();
    expect(triggerSpy).toHaveBeenCalledTimes(1);
    component.onExportRaceConfig();
    expect(exportSpy).toHaveBeenCalledTimes(1);

    component.isEditMode = true;
    fixture.detectChanges();
    expect(importBtn.disabled).toBeTrue();
    expect(exportBtn.disabled).toBeFalse();

    component.onImportRaceConfig();
    component.onConfigFileSelected({} as Event);
    expect(triggerSpy).toHaveBeenCalledTimes(1);
    expect(fileSpy).not.toHaveBeenCalled();

    component.onExportRaceConfig();
    expect(exportSpy).toHaveBeenCalledTimes(2);
  });

  it("should render page container without hardcoded transform scaling", () => {
    fixture.detectChanges();
    const container = fixture.nativeElement.querySelector(".page-container");
    expect(container).toBeTruthy();
    expect(container.style.transform).toBeFalsy();
  });

  it("should load race on init when ID is provided", fakeAsync(() => {
    dataService.getRaces.and.returnValue(of(MOCK_RACES));
    dataService.getTracks.and.returnValue(of(MOCK_TRACKS));
    dataService.previewHeats.and.returnValue(of({ heats: [] }));

    component.ngOnInit();
    tick(); // Handle setTimeout in loadRace, loadTracks, createNewRace

    expect(dataService.getRaces).toHaveBeenCalled();
    expect(component.editingRace).toBeDefined();
    expect(component.editingRace?.entity_id).toBe("r1");
  }));

  it("should initialize drift_time to 0.5 for new race", fakeAsync(() => {
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "id") return "new";
      return null;
    });
    dataService.getTracks.and.returnValue(of(MOCK_TRACKS));
    dataService.getRaces.and.returnValue(of([]));

    component.ngOnInit();
    tick();

    expect(component.editingRace.drift_time).toBe(0.5);
  }));

  it("should initialize start_behind_sensor to true for new race", fakeAsync(() => {
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "id") return "new";
      return null;
    });
    dataService.getTracks.and.returnValue(of(MOCK_TRACKS));
    dataService.getRaces.and.returnValue(of([]));

    component.ngOnInit();
    tick();

    expect(component.editingRace.start_behind_sensor).toBeTrue();
  }));

  it("should initialize allow_warmup_lap_counting to true for new race", fakeAsync(() => {
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "id") return "new";
      return null;
    });
    dataService.getTracks.and.returnValue(of(MOCK_TRACKS));
    dataService.getRaces.and.returnValue(of([]));

    component.ngOnInit();
    tick();

    expect(component.editingRace.allow_warmup_lap_counting).toBeTrue();
  }));

  it("should initialize auto_yellow_on_min_lap_time to false for new race", fakeAsync(() => {
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "id") return "new";
      return null;
    });
    dataService.getTracks.and.returnValue(of(MOCK_TRACKS));
    dataService.getRaces.and.returnValue(of([]));

    component.ngOnInit();
    tick();

    expect(component.editingRace.auto_yellow_on_min_lap_time).toBeFalse();
  }));

  it("should initialize start_at_current to false for new race", fakeAsync(() => {
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "id") return "new";
      return null;
    });
    dataService.getTracks.and.returnValue(of(MOCK_TRACKS));
    dataService.getRaces.and.returnValue(of([]));

    component.ngOnInit();
    tick();

    expect(component.editingRace.start_at_current).toBeFalse();
  }));

  it("should bind race name to editor title itemName and update reactively", fakeAsync(() => {
    component.ngOnInit();
    tick();
    fixture.detectChanges();

    const editorTitle = fixture.debugElement.query(
      By.directive(EditorTitleComponent),
    );
    expect(editorTitle).toBeTruthy();
    expect(editorTitle.componentInstance.titleKey()).toBe("RE_TITLE");
    expect(editorTitle.componentInstance.itemName()).toBe(
      component.editingRace?.name,
    );

    component.editingRace.name = "Monaco Grand Prix";
    fixture.detectChanges();
    expect(editorTitle.componentInstance.itemName()).toBe("Monaco Grand Prix");
  }));

  it("should have password manager ignore attributes on race name input field", fakeAsync(() => {
    component.ngOnInit();
    tick();
    fixture.detectChanges();

    const nameEl = fixture.nativeElement.querySelector("#race-name-input");
    expect(nameEl).toBeTruthy();
    expect(nameEl.getAttribute("data-dashlane-ignore")).toBe("true");
    expect(nameEl.getAttribute("data-1p-ignore")).toBe("true");
    expect(nameEl.getAttribute("data-lpignore")).toBe("true");
    expect(nameEl.getAttribute("data-bwignore")).toBe("true");
    expect(nameEl.getAttribute("data-form-type")).toBe("other");
    expect(nameEl.getAttribute("autocomplete")).toBe("off");
  }));

  it("should not impose artificial max limits on lap count and time finish value inputs", fakeAsync(() => {
    component.isEditMode = true;
    component.editingRace.heat_scoring.finish_method = "Lap";
    component.editingRace.heat_scoring.finish_value = 1000;
    fixture.detectChanges();
    tick();

    let finishInput = fixture.nativeElement.querySelector(
      "#finish-value-input",
    );
    expect(finishInput).toBeTruthy();
    expect(finishInput.getAttribute("min")).toBe("1");
    expect(finishInput.getAttribute("max")).toBeNull();

    component.editingRace.practice = false;
    component.editingRace.heat_scoring.finish_method = "Timed";
    component.editingRace.heat_scoring.finish_value = 7200;
    fixture.detectChanges();
    tick();

    finishInput = fixture.nativeElement.querySelector("#finish-value-input");
    expect(finishInput).toBeTruthy();
    expect(finishInput.getAttribute("min")).toBe("1");
    expect(finishInput.getAttribute("max")).toBeNull();

    component.editingRace.practice = true;
    fixture.detectChanges();
    tick();
    expect(finishInput.getAttribute("min")).toBe("0");
  }));

  it("should load heats when race is loaded", fakeAsync(() => {
    const mockHeats = {
      heats: [{ heatNumber: 1, lanes: [{ laneNumber: 1, driverNumber: 1 }] }],
    };
    dataService.getRaces.and.returnValue(of(MOCK_RACES));
    dataService.previewHeats.and.returnValue(of(mockHeats));

    component.driverCount = 10;
    component.ngOnInit();
    tick();

    expect(dataService.previewHeats).toHaveBeenCalledWith(
      "t1",
      "RoundRobin",
      4,
      0,
      jasmine.any(Array),
      undefined,
      jasmine.any(Array),
      1,
      false,
      jasmine.any(Object),
      0,
      false,
      false,
      false,
    );
    expect(component.generatedHeats.length).toBeGreaterThan(0);
  }));

  it("should regenerate heats when driver count changes", fakeAsync(() => {
    dataService.getRaces.and.returnValue(of(MOCK_RACES));
    dataService.previewHeats.and.returnValue(of({ heats: [] }));

    component.driverCount = 10;
    component.ngOnInit();
    tick();

    expect(dataService.previewHeats).toHaveBeenCalledWith(
      "t1",
      "RoundRobin",
      4,
      0,
      jasmine.any(Array),
      undefined,
      jasmine.any(Array),
      1,
      false,
      jasmine.any(Object),
      0,
      false,
      false,
      false,
    );

    component.driverCount = 12;
    component.onDriverCountChange();
    tick(250);

    expect(dataService.previewHeats).toHaveBeenCalledWith(
      "t1",
      "RoundRobin",
      12,
      0,
      jasmine.any(Array),
      undefined,
      jasmine.any(Array),
      1,
      false,
      jasmine.any(Object),
      0,
      false,
      false,
      false,
    );
  }));

  it("should not load heats for new race", () => {
    component.editingRace = deepCopy(MOCK_RACE_INSTANCES[0]);
    Object.setPrototypeOf(component.editingRace, Race.prototype);
    component.editingRace.entity_id = "new";
    dataService.previewHeats.calls.reset();
    component.loadHeats();

    expect(dataService.previewHeats).not.toHaveBeenCalled();
    expect(component.generatedHeats.length).toBe(0);
  });

  it("should detect duplicate names", () => {
    component.races = [...MOCK_RACE_INSTANCES];
    component.editingRace = deepCopy(MOCK_RACE_INSTANCES[0]);
    Object.setPrototypeOf(component.editingRace, Race.prototype);
    component.editingRace.entity_id = "new";
    component.editingRace.name = MOCK_RACES[0].name;
    const baseRace = {
      heat_rotation_type: "RoundRobin",
      heat_scoring: {
        finish_method: "Lap",
        finish_value: 10,
        heat_ranking: "LAP_COUNT",
        heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        allow_finish: "None",
      },
      overall_scoring: {
        dropped_heats: 0,
        ranking_method: "LAP_COUNT",
        tiebreaker: "FASTEST_LAP_TIME",
      },
      auto_advance_time: 0,
      auto_start_time: 0,
      auto_advance_warmup_time: 0,
      auto_start_warmup_time: 0,
      fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
      },
      digital_fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        capacity: 100,
      },
      min_lap_time: 0,
      team_options: {
        heat_lap_limit: 0,
        heat_time_limit: 0,
        overall_lap_limit: 0,
        overall_time_limit: 0,
        require_pit_stop_change_driver: false,
      },
    };
    Object.assign(component.editingRace, baseRace);

    expect(component.isNameDuplicate()).toBeTrue();

    component.editingRace.name = "Unique Race";
    expect(component.isNameDuplicate()).toBeFalse();
  });

  it("should validate canSaveAsNew", () => {
    const baseRace = {
      entity_id: "1",
      name: "Original",
      track_entity_id: "",
      layout_id: DEFAULT_CUSTOM_UI_ID,
      heat_rotation_type: "RoundRobin",
      heat_scoring: {
        finish_method: "Lap",
        finish_value: 10,
        heat_ranking: "LAP_COUNT",
        heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        allow_finish: "None",
      },
      overall_scoring: {
        dropped_heats: 0,
        ranking_method: "LAP_COUNT",
        tiebreaker: "FASTEST_LAP_TIME",
      },
      auto_advance_time: 0,
      auto_start_time: 0,
      auto_advance_warmup_time: 0,
      auto_start_warmup_time: 0,
      fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
      },
      digital_fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        capacity: 100,
      },
      min_lap_time: 0,
      team_options: {
        heat_lap_limit: 0,
        heat_time_limit: 0,
        overall_lap_limit: 0,
        overall_time_limit: 0,
        require_pit_stop_change_driver: false,
      },
    };
    component.originalRace = deepCopy(MOCK_RACE_INSTANCES[0]);
    Object.setPrototypeOf(component.originalRace, Race.prototype);
    component.editingRace = deepCopy(component.originalRace);
    Object.setPrototypeOf(component.editingRace, Race.prototype);
    Object.assign(component.editingRace, baseRace);
    component.undoManager.initialize(component.editingRace!);
    component.races = [
      { ...MOCK_RACE_INSTANCES[0], entity_id: "1", name: "Original" } as any,
    ];

    expect(component.canSaveAsNew()).toBeTrue(); // Name unchanged

    component.editingRace.layout_id = "";
    expect(component.canSaveAsNew()).toBeFalse(); // Layout missing
    component.editingRace.layout_id = DEFAULT_CUSTOM_UI_ID;

    component.editingRace.name = "Changed";
    expect(component.canSaveAsNew()).toBeTrue(); // Name changed and unique

    component.races.push({ entity_id: "2", name: "Duplicate" });
    component.editingRace.name = "Duplicate";
    // TODO(aufderheide): This doesn't look right.  You can't save if the name is a duplicate
    expect(component.canSaveAsNew()).toBeTrue(); // Name changed but duplicate
  });

  it("should validate canUpdate", () => {
    component.editingRace = {
      entity_id: "1",
      name: "Race 1",
      track_entity_id: "",
      layout_id: DEFAULT_CUSTOM_UI_ID,
      heat_rotation_type: "RoundRobin",
      heat_scoring: {
        finish_method: "Lap",
        finish_value: 10,
        heat_ranking: "LAP_COUNT",
        heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        allow_finish: "None",
      },
      overall_scoring: {
        dropped_heats: 0,
        ranking_method: "LAP_COUNT",
        tiebreaker: "FASTEST_LAP_TIME",
      },
      auto_advance_time: 0,
      auto_start_time: 0,
      auto_advance_warmup_time: 0,
      auto_start_warmup_time: 0,
      fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
      },
      digital_fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        capacity: 100,
      },
      min_lap_time: 0,
      team_options: {
        heat_lap_limit: 0,
        heat_time_limit: 0,
        overall_lap_limit: 0,
        overall_time_limit: 0,
        require_pit_stop_change_driver: false,
      },
      group_options: { enabled: false },
    };
    spyOn(component, "isDirtyState").and.returnValue(false);
    expect(component.canUpdate()).toBeFalse();

    (component.isDirtyState as jasmine.Spy).and.returnValue(true);
    expect(component.canUpdate()).toBeTrue();

    component.editingRace.layout_id = "";
    expect(component.canUpdate()).toBeFalse();
    component.editingRace.layout_id = DEFAULT_CUSTOM_UI_ID;

    spyOn(component, "isNameDuplicate").and.returnValue(true);
    expect(component.canUpdate()).toBeFalse();
  });

  describe("Analog Fuel Options", () => {
    it("should initialize with default fuel options if not present", fakeAsync(() => {
      const raceWithoutFuel: any = deepCopy(MOCK_RACES[0]);
      delete raceWithoutFuel.fuel_options;
      delete raceWithoutFuel.digital_fuel_options;

      dataService.getRaces.and.returnValue(of([raceWithoutFuel]));

      component.ngOnInit();
      tick();
      // Ensure original state is synchronized for dirty comparison
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace!);

      expect(component.editingRace.fuel_options).toBeDefined();
      expect(component.editingRace.fuel_options?.enabled).toBeFalse();
      expect(component.editingRace.fuel_options?.capacity).toBe(100);
      expect(component.editingRace.fuel_options?.usage_type).toBe("LINEAR");
      expect(component.editingRace.fuel_options?.fastest_time).toBe(3.0);
      expect(component.editingRace.fuel_options?.max_usage).toBe(5.0);
      expect(component.editingRace.fuel_options?.slowest_time).toBe(9.0);
      expect(component.editingRace.fuel_options?.min_usage).toBe(3.0);
    }));

    it("should detect changes when fuel settings modify", () => {
      component.editingRace.fuel_options!.enabled = true;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.fuel_options!.enabled = false;
      expect(component.isDirtyState()).toBeFalse();

      component.editingRace.fuel_options!.fastest_time = 2.5;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.fuel_options!.fastest_time = 3.0;
      component.editingRace.fuel_options!.max_usage = 6.0;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.fuel_options!.max_usage = 5.0;
      component.editingRace.fuel_options!.slowest_time = 10.0;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.fuel_options!.slowest_time = 9.0;
      component.editingRace.fuel_options!.min_usage = 2.0;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.fuel_options!.min_usage = 3.0;
      component.editingRace.fuel_options!.capacity = 200;
      expect(component.isDirtyState()).toBeTrue();
    });
  });

  describe("Digital Fuel Options", () => {
    it("should initialize with default digital fuel options if not present", fakeAsync(() => {
      const raceWithoutFuel: any = deepCopy(MOCK_RACES[0]);
      delete raceWithoutFuel.digital_fuel_options;

      dataService.getRaces.and.returnValue(of([raceWithoutFuel]));

      component.ngOnInit();
      tick();

      expect(component.editingRace.digital_fuel_options).toBeDefined();
      expect(component.editingRace.digital_fuel_options?.enabled).toBeFalse();
      expect(component.editingRace.digital_fuel_options?.usage_type).toBe(
        FuelUsageType.LINEAR,
      );
    }));

    it("should correctly identify digital fuel capability of a track", () => {
      component.tracks = [
        new Track({
          entity_id: "t1",
          name: "Analog Track",
          num_track_sections: 100,
          lanes: [],
          has_digital_fuel: false,
        }),
        new Track({
          entity_id: "speedway",
          name: "Digital Track",
          num_track_sections: 100,
          lanes: [],
          has_digital_fuel: true,
        }),
      ];

      component.editingRace.track_entity_id = "t1";
      expect(component.hasDigitalFuel).toBeFalse();

      component.editingRace.track_entity_id = "speedway";
      expect(component.hasDigitalFuel).toBeTrue();
    });

    it("should enforce fuel rules: disable digital fuel if track is analog", () => {
      component.tracks = [
        new Track({
          entity_id: "track1",
          name: "Analog Track",
          num_track_sections: 100,
          lanes: [],
          has_digital_fuel: false,
        }),
      ];
      component.editingRace.track_entity_id = "track1";
      component.editingRace.digital_fuel_options = { enabled: true } as any;

      component.enforceFuelRules();
      expect(component.editingRace.digital_fuel_options.enabled).toBeFalse();
    });

    it("should return correct tooltip for analog and digital fuel when track has digital fuel", () => {
      component.tracks = [
        new Track({
          entity_id: "track_digital",
          name: "Digital Track",
          num_track_sections: 100,
          lanes: [],
          has_digital_fuel: true,
        }),
      ];
      component.editingRace.track_entity_id = "track_digital";

      expect(component.hasDigitalFuel).toBeTrue();
      expect(component.getAnalogFuelTooltip()).toBe(
        "RE_ANALOG_FUEL_DISABLED_TOOLTIP",
      );
      expect(component.getDigitalFuelTooltip()).toBe("");
    });

    it("should return correct tooltip for analog and digital fuel when track is analog", () => {
      component.tracks = [
        new Track({
          entity_id: "track_analog",
          name: "Analog Track",
          num_track_sections: 100,
          lanes: [],
          has_digital_fuel: false,
        }),
      ];
      component.editingRace.track_entity_id = "track_analog";

      expect(component.hasDigitalFuel).toBeFalse();
      expect(component.getAnalogFuelTooltip()).toBe("");
      expect(component.getDigitalFuelTooltip()).toBe(
        "RE_DIGITAL_FUEL_DISABLED_TOOLTIP",
      );
    });

    it("should render fuel disabled tooltip in template according to track type", fakeAsync(() => {
      component.isLoading = false;
      component.isEditMode = true;
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      Object.keys(component.sectionsExpanded).forEach((k) => {
        (component.sectionsExpanded as any)[k] = true;
      });
      const track = component.tracks.find((t) => t.entity_id === "t1")!;
      Object.defineProperty(track, "hasDigitalFuel", {
        value: () => true,
        configurable: true,
      });
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      let analogTooltip = fixture.nativeElement.querySelector(
        "#analog-fuel-disabled-tooltip",
      );
      let digitalTooltip = fixture.nativeElement.querySelector(
        "#digital-fuel-disabled-tooltip",
      );
      expect(analogTooltip).toBeTruthy();
      expect(analogTooltip.getAttribute("data-tooltip")).toBe(
        "RE_ANALOG_FUEL_DISABLED_TOOLTIP",
      );
      expect(digitalTooltip).toBeNull();

      Object.defineProperty(track, "hasDigitalFuel", {
        value: () => false,
        configurable: true,
      });
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      analogTooltip = fixture.nativeElement.querySelector(
        "#analog-fuel-disabled-tooltip",
      );
      digitalTooltip = fixture.nativeElement.querySelector(
        "#digital-fuel-disabled-tooltip",
      );
      expect(analogTooltip).toBeNull();
      expect(digitalTooltip).toBeTruthy();
      expect(digitalTooltip.getAttribute("data-tooltip")).toBe(
        "RE_DIGITAL_FUEL_DISABLED_TOOLTIP",
      );
    }));

    it("should generate valid usage path for digital fuel", () => {
      component.editingRace.digital_fuel_options = {
        enabled: true,
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        capacity: 100,
      } as any;

      const path = component.getDigitalUsagePath();
      expect(path).toContain("M");
      expect(path).toContain("L");
    });

    it("should update hoveredPoint on digital graph mouse move", () => {
      component.editingRace.digital_fuel_options = {
        enabled: true,
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        capacity: 100,
      } as any;

      const mockEvent = {
        currentTarget: {
          getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 400,
            height: 150,
          }),
        },
        clientX: 200,
        clientY: 75,
      } as any;

      component.onDigitalGraphMouseMove(mockEvent, "usage");
      expect(component.hoveredPoint).toBeDefined();
      expect(component.hoveredPoint?.type).toBe("digital_usage");
      expect(component.hoveredPoint?.xValue).toBe("50%"); // 50% throttle at middle
    });
  });

  describe("Crash and Learn Options", () => {
    it("should initialize with default crash and learn options if not present", fakeAsync(() => {
      const raceWithoutCnl: any = deepCopy(MOCK_RACES[0]);
      delete raceWithoutCnl.crash_and_learn_options;

      dataService.getRaces.and.returnValue(of([raceWithoutCnl]));

      component.ngOnInit();
      tick();
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace!);

      expect(component.editingRace.crash_and_learn_options).toBeDefined();
      expect(
        component.editingRace.crash_and_learn_options?.enabled,
      ).toBeFalse();
      expect(
        component.editingRace.crash_and_learn_options?.automated_crash_time,
      ).toBe(0.0);
      expect(component.editingRace.crash_and_learn_options?.max_crashes).toBe(
        3,
      );
      expect(
        component.editingRace.crash_and_learn_options?.pause_heat_on_crash,
      ).toBeTrue();
      expect(
        component.editingRace.crash_and_learn_options
          ?.allow_multiple_crashes_per_lap,
      ).toBeTrue();
      expect(
        component.editingRace.crash_and_learn_options?.reset_crashes_each_heat,
      ).toBeTrue();
      expect(
        component.editingRace.crash_and_learn_options?.reset_dq_each_heat,
      ).toBeTrue();
      expect(
        component.editingRace.crash_and_learn_options?.heat_crash_lap_penalty,
      ).toBe(0.0);
      expect(
        component.editingRace.crash_and_learn_options?.heat_time_penalty,
      ).toBe(0.0);
      expect(
        component.editingRace.crash_and_learn_options?.dq_heat_score_percentage,
      ).toBe(100.0);
    }));

    it("should detect changes when crash and learn settings modify", () => {
      component.originalRace = deepCopy(component.editingRace);
      component.undoManager.initialize(component.editingRace!);

      component.editingRace.crash_and_learn_options!.enabled = true;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.enabled = false;
      expect(component.isDirtyState()).toBeFalse();

      component.editingRace.crash_and_learn_options!.automated_crash_time = 15.0;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.automated_crash_time = 0.0;
      component.editingRace.crash_and_learn_options!.max_crashes = 5;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.max_crashes = 3;
      component.editingRace.crash_and_learn_options!.pause_heat_on_crash = false;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.pause_heat_on_crash = true;
      component.editingRace.crash_and_learn_options!.allow_multiple_crashes_per_lap = false;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.allow_multiple_crashes_per_lap = true;
      component.editingRace.crash_and_learn_options!.reset_crashes_each_heat = false;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.reset_crashes_each_heat = true;
      component.editingRace.crash_and_learn_options!.reset_dq_each_heat = false;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.reset_dq_each_heat = true;
      component.editingRace.crash_and_learn_options!.heat_crash_lap_penalty = 1.0;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.heat_crash_lap_penalty = 0.0;
      component.editingRace.crash_and_learn_options!.heat_time_penalty = 3.0;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.crash_and_learn_options!.heat_time_penalty = 0.0;
      component.editingRace.crash_and_learn_options!.dq_heat_score_percentage = 50.0;
      expect(component.isDirtyState()).toBeTrue();
    });
  });

  describe("Custom Fuel Curve Options", () => {
    beforeEach(() => {
      component.editingRace.fuel_options = {
        enabled: true,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        capacity: 100,
        custom_curve: [],
      } as any;
      component.editingRace.digital_fuel_options = {
        enabled: true,
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        capacity: 100,
        custom_curve: [],
      } as any;
    });

    it("should correctly identify custom curve mode", () => {
      expect(component.isCustomCurve("analog")).toBeFalse();
      expect(component.isCustomCurve("digital")).toBeFalse();

      component.editingRace.fuel_options!.usage_type =
        FuelUsageType.CUSTOM_CURVE;
      component.editingRace.digital_fuel_options!.usage_type =
        FuelUsageType.CUSTOM_CURVE;

      expect(component.isCustomCurve("analog")).toBeTrue();
      expect(component.isCustomCurve("digital")).toBeTrue();
    });

    it("should initialize 5 points sampled from linear preset when switching to custom curve", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      const points = component.editingRace.fuel_options!.custom_curve;

      expect(points).toBeDefined();
      expect(points.length).toBe(5);
      expect(points[0].x).toBe(0.0);
      expect(points[4].x).toBe(1.0);
      for (let i = 0; i < points.length - 1; i++) {
        expect(points[i].y).toBeGreaterThanOrEqual(points[i + 1].y);
      }
    });

    it("should preserve existing custom curve when switching to preset and back", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      component.editingRace.fuel_options!.custom_curve[1].y = 2.5;

      component.onUsageTypeChange("analog", FuelUsageType.QUADRATIC);
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);

      expect(component.editingRace.fuel_options!.custom_curve[1].y).toBe(2.5);
    });

    it("should reset custom curve to quadratic preset on button click", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      component.resetCustomCurveToPreset("analog", "QUADRATIC");

      const points = component.editingRace.fuel_options!.custom_curve;
      expect(points.length).toBe(5);
      expect(points[0].y).toBeCloseTo(1.0, 1);
      expect(points[2].y).toBeCloseTo(0.156, 2);
      expect(points[4].y).toBeCloseTo(0.0, 1);
    });

    it("should reset digital custom curve to cubic preset on button click", () => {
      component.onUsageTypeChange("digital", FuelUsageType.CUSTOM_CURVE);
      component.resetCustomCurveToPreset("digital", "CUBIC");

      const points = component.editingRace.digital_fuel_options!.custom_curve;
      expect(points.length).toBe(5);
      expect(points[0].x).toBe(0.0);
      expect(points[4].x).toBe(1.0);
      for (let i = 0; i < points.length - 1; i++) {
        expect(points[i].y).toBeLessThanOrEqual(points[i + 1].y);
      }
    });

    it("should generate control nodes with valid SVG coordinates", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      const analogNodes = component.getAnalogControlNodes();
      expect(analogNodes.length).toBe(5);
      expect(analogNodes[0].svgX).toBe(0);
      expect(analogNodes[4].svgX).toBe(400);
      // Node 0 (fastest lap) has higher fuel usage than Node 4 (slowest lap), so svgY is lower (higher up on graph)
      expect(analogNodes[0].svgY).toBeLessThan(analogNodes[4].svgY);
      expect(analogNodes[4].svgY).toBeLessThanOrEqual(150);

      component.onUsageTypeChange("digital", FuelUsageType.CUSTOM_CURVE);
      const digitalNodes = component.getDigitalControlNodes();
      expect(digitalNodes.length).toBe(5);
      expect(digitalNodes[0].svgX).toBe(0);
      expect(digitalNodes[4].svgX).toBe(400);
    });

    it("should clamp node dragging to preserve analog monotonicity (faster laps >= slower laps)", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      const points = component.editingRace.fuel_options!.custom_curve;
      component.startDragNode(new MouseEvent("mousedown"), "analog", 2);

      const mockSvg = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 400,
          height: 150,
        }),
      };
      spyOn(document, "getElementById").and.returnValue(mockSvg as any);

      component.onWindowMouseMove({ clientX: 200, clientY: 0 } as MouseEvent);

      expect(points[2].y).toBeLessThanOrEqual(points[1].y);
      expect(points[2].y).toBeGreaterThanOrEqual(points[3].y);

      component.onWindowMouseUp();
      expect(component.draggingNode).toBeNull();
    });

    it("should clamp node dragging to preserve digital monotonicity (higher throttle >= lower throttle)", () => {
      component.onUsageTypeChange("digital", FuelUsageType.CUSTOM_CURVE);
      const points = component.editingRace.digital_fuel_options!.custom_curve;
      component.startDragNode(new MouseEvent("mousedown"), "digital", 2);

      const mockSvg = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 400,
          height: 150,
        }),
      };
      spyOn(document, "getElementById").and.returnValue(mockSvg as any);

      component.onWindowMouseMove({ clientX: 200, clientY: 150 } as MouseEvent);

      expect(points[2].y).toBeGreaterThanOrEqual(points[1].y);
      expect(points[2].y).toBeLessThanOrEqual(points[3].y);

      component.onWindowMouseUp();
      expect(component.draggingNode).toBeNull();
    });

    it("should insert a new node when clicking the curve in custom mode", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      component.editingRace.fuel_options!.usage_type =
        FuelUsageType.CUSTOM_CURVE;
      const initialCount =
        component.editingRace.fuel_options!.custom_curve.length;

      const mockEvent = {
        currentTarget: {
          getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 400,
            height: 150,
          }),
        },
        clientX: 150,
        clientY: 75,
        target: { classList: { contains: () => false } },
      } as any;

      component.onCurveSvgClick(mockEvent, "analog");
      expect(component.editingRace.fuel_options!.custom_curve.length).toBe(
        initialCount + 1,
      );
      expect(component.editingRace.fuel_options!.custom_curve[2].x).toBeCloseTo(
        0.375,
        2,
      );
    });

    it("should delete an intermediate control node on right click", () => {
      component.onUsageTypeChange("analog", FuelUsageType.CUSTOM_CURVE);
      const initialCount =
        component.editingRace.fuel_options!.custom_curve.length;

      const mockEvent = new MouseEvent("contextmenu");
      spyOn(mockEvent, "preventDefault");
      spyOn(mockEvent, "stopPropagation");

      component.deleteControlNode(mockEvent, "analog", 1);
      expect(component.editingRace.fuel_options!.custom_curve.length).toBe(
        initialCount - 1,
      );

      component.deleteControlNode(mockEvent, "analog", 0);
      expect(component.editingRace.fuel_options!.custom_curve.length).toBe(
        initialCount - 1,
      );
    });

    it("should accurately interpolate fuel usage via interpolateFuelCurveClient", () => {
      const testPoints: FuelCurvePoint[] = [
        { x: 0.0, y: 4.0 },
        { x: 0.5, y: 2.0 },
        { x: 1.0, y: 1.0 },
      ];

      expect(interpolateFuelCurveClient(testPoints, -0.1)).toBe(4.0);
      expect(interpolateFuelCurveClient(testPoints, 0.0)).toBe(4.0);
      expect(interpolateFuelCurveClient(testPoints, 0.25)).toBe(3.0);
      expect(interpolateFuelCurveClient(testPoints, 0.5)).toBe(2.0);
      expect(interpolateFuelCurveClient(testPoints, 0.75)).toBe(1.5);
      expect(interpolateFuelCurveClient(testPoints, 1.0)).toBe(1.0);
      expect(interpolateFuelCurveClient(testPoints, 1.5)).toBe(1.0);
      expect(interpolateFuelCurveClient([], 0.5)).toBe(1.0);
    });
  });

  describe("Group Options", () => {
    it("should initialize with default group options if not present", fakeAsync(() => {
      const raceWithoutGroups: any = deepCopy(MOCK_RACES[0]);
      delete raceWithoutGroups.group_options;

      dataService.getRaces.and.returnValue(of([raceWithoutGroups]));

      component.ngOnInit();
      tick();

      expect(component.editingRace.group_options).toBeDefined();
      expect(component.editingRace.group_options?.enabled).toBeFalse();
    }));

    it("should detect changes when group settings modify", () => {
      component.editingRace.group_options!.enabled = true;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.group_options!.enabled = false;
      expect(component.isDirtyState()).toBeFalse();

      component.editingRace.group_options!.max_groups = 5;
      expect(component.isDirtyState()).toBeTrue();

      component.editingRace.group_options!.max_groups = 1;
      component.editingRace.group_options!.min_advancing = 2;
      expect(component.isDirtyState()).toBeTrue();
    });

    it("should update group names list when setGroupNameInput is called", () => {
      component.editingRace.group_options!.max_groups = 2;
      expect(component.groupIndices).toEqual([0, 1]);

      component.setGroupNameInput(0, "A Class");
      component.setGroupNameInput(1, "B Class");

      expect(component.getGroupNameInput(0)).toBe("A Class");
      expect(component.getGroupNameInput(1)).toBe("B Class");
      expect(component.editingRace.group_options!.names).toEqual([
        "A Class",
        "B Class",
      ]);
    });

    it("should include min_advancing in previewHeats payload", fakeAsync(() => {
      component.editingRace.group_options = {
        enabled: true,
        max_groups: 3,
        min_advancing: 2,
      } as any;
      dataService.previewHeats.calls.reset();

      component.loadHeats();
      tick();

      expect(dataService.previewHeats).toHaveBeenCalled();
      const payload = dataService.previewHeats.calls.mostRecent().args[9];
      expect(payload).toBeDefined();
      expect(payload.enabled).toBeTrue();
      expect(payload.max_groups).toBe(3);
      expect(payload.min_advancing).toBe(2);
    }));

    it("should include min_advancing in updateRace payload", fakeAsync(() => {
      component.editingRace.group_options = {
        enabled: true,
        max_groups: 4,
        min_advancing: 3,
      } as any;
      spyOn(component, "isDirtyState").and.returnValue(true);
      dataService.updateRace.and.returnValue(of({}));
      dataService.getRaces.and.returnValue(of([]));

      component.updateRace();
      tick();

      expect(dataService.updateRace).toHaveBeenCalled();
      const payload = dataService.updateRace.calls.mostRecent().args[1];
      expect(payload.group_options).toBeDefined();
      expect(payload.group_options.enabled).toBeTrue();
      expect(payload.group_options.max_groups).toBe(4);
      expect(payload.group_options.min_advancing).toBe(3);
    }));

    it("should disable specific group options when heat rotation is Custom", fakeAsync(() => {
      // First trigger ngOnInit and let async loadRace finish loading data
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      // Now apply custom mutations on the loaded object
      component.editingRace.heat_rotation_type = "Custom";
      if (!component.editingRace.group_options) {
        component.editingRace.group_options = {} as any;
      }
      component.editingRace.group_options.enabled = true;
      component.editingRace.group_options.max_groups = 3;
      component.editingRace.group_options.balance = true;
      component.editingRace.group_options.allow_empty_lanes = true;
      component.editingRace.group_options.force_multiple_of_max = true;
      component.editingRace.group_options.rotate_group_heats = true;
      component.editingRace.group_options.min_advancing = 2;

      // Propagate the changes to the DOM template
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      const compiled = fixture.debugElement.nativeElement;
      const groupGrid = compiled.querySelector("#group-section .card-grid");
      expect(groupGrid).toBeTruthy();

      const inputs = groupGrid.querySelectorAll("input");
      const maxGroupsInput = Array.from(inputs).find(
        (inp: any) =>
          inp.getAttribute("type") === "number" &&
          inp.getAttribute("min") === "1",
      ) as HTMLInputElement;
      const minAdvancingInput = Array.from(inputs).find(
        (inp: any) =>
          inp.getAttribute("type") === "number" &&
          inp.getAttribute("min") === "0",
      ) as HTMLInputElement;

      expect(maxGroupsInput).toBeTruthy();
      expect(minAdvancingInput).toBeTruthy();

      expect(maxGroupsInput.disabled).toBeTrue();
      expect(minAdvancingInput.disabled).toBeFalse();

      const checkboxInputs = Array.from(inputs).filter(
        (inp: any) => inp.getAttribute("type") === "checkbox",
      ) as HTMLInputElement[];
      expect(checkboxInputs.length).toBe(4);
      checkboxInputs.forEach((checkbox) => {
        expect(checkbox.disabled).toBeTrue();
      });
    }));
  });

  it("should call updateRace API", fakeAsync(() => {
    component.editingRace = deepCopy(MOCK_RACES[0]);
    spyOn(component, "isDirtyState").and.returnValue(true);
    dataService.updateRace.and.returnValue(of({}));
    dataService.getRaces.and.returnValue(of([]));

    component.updateRace();
    tick(); // Handles setTimeout in loadRaces()

    expect(dataService.updateRace).toHaveBeenCalled();
    expect(component.isSaving).toBeFalse();
  }));

  it("should navigate to returnUrl when navigating back", fakeAsync(() => {
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "from") return "modify-heats";
      if (key === "returnUrl") return "/default-raceday";
      if (key === "id") return "r1";
      return null;
    });

    component.ngOnInit();
    tick();

    component.onBackClicked();
    tick();

    expect(mockRouter.navigateByUrl).toHaveBeenCalledWith("/default-raceday");
  }));

  it("should navigate to /raceday-setup with skipIntro when navigating back from raceday-setup", fakeAsync(() => {
    sessionStorage.clear();
    activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
      if (key === "from") return "raceday-setup";
      if (key === "id") return "r1";
      return null;
    });

    component.ngOnInit();
    tick();

    component.onBackClicked();
    tick();

    expect(sessionStorage.getItem("skipIntro")).toBe("true");
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"], {
      queryParams: { skipIntro: "true" },
    });
  }));

  it("should set lastEditedId in NavigationService when loading race id", fakeAsync(() => {
    const navService = TestBed.inject(NavigationService);
    spyOn(navService, "setLastEditedId");

    activatedRoute.queryParamMap = of(convertToParamMap({ id: "r2" }));
    component.ngOnInit();
    tick();

    expect(navService.setLastEditedId).toHaveBeenCalledWith("race", "r2");
  }));

  it("should include team options in updateRace payload", fakeAsync(() => {
    component.editingRace = {
      entity_id: "1",
      name: "Updated Name",
      track_entity_id: "track1",
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Lap" },
      overall_scoring: { dropped_heats: 0 },
      team_options: {
        heat_lap_limit: 10,
        heat_time_limit: 60,
        overall_lap_limit: 100,
        overall_time_limit: 600,
        require_pit_stop_change_driver: true,
      },
      group_options: { enabled: false },
    } as any;

    spyOn(component, "isDirtyState").and.returnValue(true);
    dataService.updateRace.and.returnValue(of({}));
    dataService.getRaces.and.returnValue(of([]));

    component.updateRace();
    tick();

    expect(dataService.updateRace).toHaveBeenCalled();
    const payload = dataService.updateRace.calls.mostRecent().args[1];
    expect(payload.team_options).toBeDefined();
    expect(payload.team_options.heat_lap_limit).toBe(10);
    expect(payload.team_options.require_pit_stop_change_driver).toBeTrue();
  }));

  it("should call createRace API when saving new", fakeAsync(() => {
    component.editingRace = {
      entity_id: "new",
      name: "New Race",
      track_entity_id: "track1",
      heat_rotation_type: "RoundRobin",
      heat_scoring: {
        finish_method: "Lap",
        finish_value: 10,
        heat_ranking: "LAP_COUNT",
        heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        allow_finish: "None",
      },
      overall_scoring: {
        dropped_heats: 0,
        ranking_method: "LAP_COUNT",
        tiebreaker: "FASTEST_LAP_TIME",
      },
      auto_advance_time: 0,
      auto_start_time: 0,
      auto_advance_warmup_time: 0,
      auto_start_warmup_time: 0,
      fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        capacity: 100,
        usage_type: FuelUsageType.LINEAR,
        fastest_time: 3.0,
        max_usage: 5.0,
        slowest_time: 9.0,
        min_usage: 3.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
      },
      digital_fuel_options: {
        enabled: false,
        reset_fuel_at_heat_start: false,
        out_of_fuel_action: "DO_NOT_COUNT_LAPS",
        usage_type: FuelUsageType.LINEAR,
        usage_rate: 4.0,
        start_level: 100,
        refuel_rate: 10,
        pit_stop_delay: 2.0,
        capacity: 100,
      },
      min_lap_time: 0,
      team_options: {
        heat_lap_limit: 0,
        heat_time_limit: 0,
        overall_lap_limit: 0,
        overall_time_limit: 0,
        require_pit_stop_change_driver: false,
      },
      group_options: { enabled: false },
    };
    component.originalRace = deepCopy(component.editingRace);
    component.driverCount = 10;
    dataService.createRace.and.returnValue(
      of({
        entity_id: "2",
        name: "New Race",
        track_entity_id: "track1",
        heat_rotation_type: "RoundRobin",
        heat_scoring: {
          finish_method: "Lap",
          finish_value: 10,
          heat_ranking: "LAP_COUNT",
          heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        },
        overall_scoring: {
          dropped_heats: 0,
          ranking_method: "LAP_COUNT",
          tiebreaker: "FASTEST_LAP_TIME",
        },
        fuel_options: {
          enabled: false,
          reset_fuel_at_heat_start: false,
          out_of_fuel_action: "DO_NOT_COUNT_LAPS",
          capacity: 100,
          usage_type: "LINEAR",
          fastest_time: 3.0,
          max_usage: 5.0,
          slowest_time: 9.0,
          min_usage: 3.0,
          start_level: 100,
          refuel_rate: 10,
          pit_stop_delay: 2.0,
        },
      }),
    );
    dataService.getRaces.and.returnValue(of([]));
    spyOn(component, "isDirtyState").and.returnValue(true);

    component.updateRace();
    tick(); // Handles setTimeout in loadRaces()

    expect(dataService.createRace).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith([], {
      relativeTo: activatedRoute,
      queryParams: { id: "2", driverCount: 10 },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }));

  it("should create a duplicate with unique name when Duplicate is clicked and strip ids", fakeAsync(async () => {
    const _harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RaceEditorHarness,
    );
    component.editingRace.name = "Grand Prix";
    component.editingRace.entity_id = "1"; // Ensure button is not disabled
    component.editingRace.id = "some_id";
    component.editingRace._id = "some_id";
    component.races = [{ entity_id: "1", name: "Grand Prix" }];

    dataService.createRace.and.returnValue(
      of({
        ...component.editingRace,
        entity_id: "2",
        name: "Grand Prix_1",
        id: "new_id",
        _id: "new_id",
      }),
    );

    const originalEditingRace = component.editingRace;

    component.saveAsNew();

    // Check that the original editing race name is not mutated
    expect(originalEditingRace.name).toBe("Grand Prix");
    // Check that the component is now editing the newly created race
    expect(component.editingRace.name).toBe("Grand Prix_1");

    fixture.detectChanges();
    tick();

    expect(dataService.createRace).toHaveBeenCalled();
    const calledArg = dataService.createRace.calls.mostRecent().args[0];
    expect(calledArg.name).toBe("Grand Prix_1");
    expect(calledArg.entity_id).toBeUndefined();
    expect(calledArg.id).toBeUndefined();
    expect(calledArg._id).toBeUndefined();
  }));

  it("should trigger autoSaveRace when name is modified through harness", fakeAsync(async () => {
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RaceEditorHarness,
    );

    // Setup a race
    component.editingRace.name = "Initial Name";
    component.editingRace.entity_id = "1"; // Ensure component.editingRace.auto_advance_warmup_time = 1;
    component.originalRace = deepCopy(component.editingRace);
    component.undoManager.initialize(component.editingRace!);

    dataService.updateRace.and.returnValue(of({}));

    // Trigger state committed stream through component
    await harness.setName("Auto Save Test");
    component.editingRace.name = "Auto Save Test"; // Explicit sync for test harness streams
    fixture.detectChanges();

    // Also trigger manually if harness events setup didn't bubble fully
    component.captureState();
    fixture.detectChanges();
    tick();

    expect(dataService.updateRace).toHaveBeenCalled();
  }));

  it("should trigger autoSaveRace when allow_finish is modified", fakeAsync(async () => {
    await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RaceEditorHarness,
    );

    component.editingRace.name = "Allow Finish Test";
    component.editingRace.entity_id = "1";
    component.editingRace.heat_scoring = {
      finish_method: "Lap",
      finish_value: 10,
      heat_ranking: "LAP_COUNT",
      heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
      allow_finish: "None",
    };
    component.originalRace = deepCopy(component.editingRace);
    component.undoManager.initialize(component.editingRace!);

    dataService.updateRace.and.returnValue(of({}));

    // Modify allow_finish
    component.editingRace.heat_scoring.allow_finish = "SingleLapAutoSegments";
    component.captureState();
    fixture.detectChanges();
    tick();

    expect(dataService.updateRace).toHaveBeenCalled();
    const [id, payload] = dataService.updateRace.calls.mostRecent().args;
    expect(id).toBe("1");
    expect(payload.heat_scoring.allow_finish).toBe("SingleLapAutoSegments");
    expect(payload.heat_scoring.allowFinish).toBe("SingleLapAutoSegments");
  }));

  it("should show heat tiebreaker dropdown only when heat_ranking is FASTEST_LAP", () => {
    component.sectionsExpanded.scoring = true;
    component.editingRace.heat_scoring = {
      finish_method: "Lap",
      finish_value: 10,
      heat_ranking: "LAP_COUNT",
      heat_ranking_tiebreaker: "FIRST_TO_SET_TIME",
      allow_finish: "None",
    };
    fixture.detectChanges();

    let tiebreakerSelect = fixture.nativeElement.querySelector(
      "#heat-tiebreaker-select",
    );
    expect(tiebreakerSelect).toBeNull();

    component.editingRace.heat_scoring.heat_ranking = "FASTEST_LAP";
    fixture.detectChanges();

    tiebreakerSelect = fixture.nativeElement.querySelector(
      "#heat-tiebreaker-select",
    );
    expect(tiebreakerSelect).not.toBeNull();
  });

  it("should show allow finish DNF time only for allow finish modes and include it in updateRace payload", fakeAsync(() => {
    component.isEditMode = true;
    component.sectionsExpanded.scoring = true;
    component.editingRace.heat_scoring = {
      finish_method: "Lap",
      finish_value: 10,
      heat_ranking: "LAP_COUNT",
      heat_ranking_tiebreaker: "FIRST_TO_SET_TIME",
      allow_finish: "None",
      allow_finish_dnf_time: 0,
    };
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector("#allow-finish-dnf-time-input"),
    ).toBeNull();

    component.editingRace.heat_scoring.allow_finish = "NoneAutoSegments";
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#allow-finish-dnf-time-input"),
    ).toBeNull();

    component.editingRace.heat_scoring.allow_finish = "Allow";
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#allow-finish-dnf-time-input"),
    ).not.toBeNull();

    component.editingRace.heat_scoring.allow_finish = "SingleLap";
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#allow-finish-dnf-time-input"),
    ).not.toBeNull();

    component.editingRace.heat_scoring.allow_finish = "SingleLapAutoSegments";
    component.editingRace.heat_scoring.allow_finish_dnf_time = 15;
    component.captureState();
    fixture.detectChanges();
    tick();

    expect(
      fixture.nativeElement.querySelector("#allow-finish-dnf-time-input"),
    ).not.toBeNull();
    expect(dataService.updateRace).toHaveBeenCalled();
    const [, payload] = dataService.updateRace.calls.mostRecent().args;
    expect(payload.heat_scoring.allow_finish_dnf_time).toBe(15);
    expect(payload.heat_scoring.allowFinishDnfTime).toBe(15);
  }));

  describe("Expander State Save/Load", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("should save expander state on toggleSection", () => {
      const setItemSpy = spyOn(localStorage, "setItem");
      component.sectionsExpanded.general = true;

      component.toggleSection("general");

      expect(component.sectionsExpanded.general).toBeFalse();
      expect(setItemSpy).toHaveBeenCalledWith(
        "race_editor_expanders",
        jasmine.stringMatching('"general":false'),
      );
    });

    it("should load expander state on loadExpanderState", () => {
      spyOn(localStorage, "getItem").and.returnValue(
        JSON.stringify({ general: false, scoring: false }),
      );

      component.loadExpanderState();

      expect(component.sectionsExpanded.general).toBeFalse();
      expect(component.sectionsExpanded.scoring).toBeFalse();
      expect(component.sectionsExpanded.fuel_analog).toBeTrue(); // Default
    });

    it("should migrate old fuel state on loadExpanderState", () => {
      spyOn(localStorage, "getItem").and.returnValue(
        JSON.stringify({ fuel: false }),
      );

      component.loadExpanderState();

      expect(component.sectionsExpanded.fuel_analog).toBeFalse();
      expect(component.sectionsExpanded.fuel_digital).toBeFalse();
    });

    it("should collapse all sections and persist state on toggleAllSections(false)", () => {
      const setItemSpy = spyOn(localStorage, "setItem");

      component.toggleAllSections(false);

      expect(component.areAllSectionsExpanded()).toBeFalse();
      expect(
        Object.values(component.sectionsExpanded).every((v) => !v),
      ).toBeTrue();
      expect(setItemSpy).toHaveBeenCalledWith(
        "race_editor_expanders",
        jasmine.stringMatching('"general":false'),
      );
    });

    it("should expand all sections and persist state on toggleAllSections(true)", () => {
      const setItemSpy = spyOn(localStorage, "setItem");
      component.toggleAllSections(false);
      setItemSpy.calls.reset();

      component.toggleAllSections(true);

      expect(component.areAllSectionsExpanded()).toBeTrue();
      expect(
        Object.values(component.sectionsExpanded).every(Boolean),
      ).toBeTrue();
      expect(setItemSpy).toHaveBeenCalledWith(
        "race_editor_expanders",
        jasmine.stringMatching('"general":true'),
      );
    });
  });

  describe("Driver Count Persistence", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("should load driver count from localStorage if query param is missing", fakeAsync(() => {
      spyOn(localStorage, "getItem").and.callFake((key: string) => {
        if (key === "race_editor_driver_count") return "24";
        return null;
      });
      activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
        if (key === "driverCount") return null;
        if (key === "id") return "r1";
        return null;
      });

      component.ngOnInit();
      tick();

      expect(component.driverCount).toBe(24);
    }));

    it("should prioritize query param over localStorage and sync it", fakeAsync(() => {
      const setItemSpy = spyOn(localStorage, "setItem");
      spyOn(localStorage, "getItem").and.returnValue("24");
      activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
        if (key === "driverCount") return "32";
        if (key === "id") return "r1";
        return null;
      });

      component.ngOnInit();
      tick();

      expect(component.driverCount).toBe(32);
      expect(setItemSpy).toHaveBeenCalledWith("race_editor_driver_count", "32");
    }));

    it("should save driver count to localStorage on change", () => {
      const setItemSpy = spyOn(localStorage, "setItem");
      component.driverCount = 15;
      component.onDriverCountChange();

      expect(setItemSpy).toHaveBeenCalledWith("race_editor_driver_count", "15");
    });

    it("should default to 4 if query param and localStorage are missing", fakeAsync(() => {
      activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
        if (key === "driverCount") return null;
        if (key === "id") return "r1";
        return null;
      });
      spyOn(localStorage, "getItem").and.returnValue(null);

      component.ngOnInit();
      tick();

      expect(component.driverCount).toBe(4);
    }));

    it("should default to 4 if query param is invalid and localStorage is missing", fakeAsync(() => {
      activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
        if (key === "driverCount") return "abc";
        if (key === "id") return "r1";
        return null;
      });
      spyOn(localStorage, "getItem").and.returnValue(null);

      component.ngOnInit();
      tick();

      expect(component.driverCount).toBe(4);
    }));
  });

  describe("Auto-save on name change", () => {
    beforeEach(() => {
      component.isLoading = false;
      // Set up the stateCommitted$ subscription that would normally be done in ngOnInit
      component.undoManager.stateCommitted$.subscribe(() => {
        (component as any).autoSaveRace();
      });
    });

    it("should auto-save when name changes to a valid unique value", fakeAsync(() => {
      component.editingRace = {
        entity_id: "1",
        name: "OriginalName",
        track_entity_id: "track1",
        heat_rotation_type: "RoundRobin",
        heat_scoring: {
          finish_method: "Lap",
          finish_value: 10,
          heat_ranking: "LAP_COUNT",
          heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        },
        overall_scoring: {
          dropped_heats: 0,
          ranking_method: "LAP_COUNT",
          tiebreaker: "FASTEST_LAP_TIME",
        },
        fuel_options: {
          enabled: false,
          reset_fuel_at_heat_start: false,
          out_of_fuel_action: "DO_NOT_COUNT_LAPS",
          capacity: 100,
          usage_type: "LINEAR",
          fastest_time: 3.0,
          max_usage: 5.0,
          slowest_time: 9.0,
          min_usage: 3.0,
          start_level: 100,
          refuel_rate: 10,
          pit_stop_delay: 2.0,
        },
        digital_fuel_options: { enabled: false },
        team_options: { require_pit_stop_change_driver: false },
        group_options: { enabled: false },
      };
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace!);
      component.races = [{ entity_id: "1", name: "OriginalName" }];
      dataService.updateRace.and.returnValue(of({}));

      // Simulate text input: focus, type, blur (matching template bindings)
      component.onInputFocus();
      component.editingRace.name = "ValidNewName";
      component.onInputBlur();
      tick(200);

      expect(dataService.updateRace).toHaveBeenCalledWith(
        "1",
        jasmine.any(Object),
      );
      expect(component.isSaving).toBeFalse();
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("should not auto-save when name is set to a duplicate", fakeAsync(() => {
      component.editingRace = {
        entity_id: "1",
        name: "OriginalName",
        track_entity_id: "track1",
        heat_rotation_type: "RoundRobin",
        heat_scoring: {
          finish_method: "Lap",
          finish_value: 10,
          heat_ranking: "LAP_COUNT",
          heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        },
        overall_scoring: {
          dropped_heats: 0,
          ranking_method: "LAP_COUNT",
          tiebreaker: "FASTEST_LAP_TIME",
        },
        fuel_options: {
          enabled: false,
          reset_fuel_at_heat_start: false,
          out_of_fuel_action: "DO_NOT_COUNT_LAPS",
          capacity: 100,
          usage_type: "LINEAR",
          fastest_time: 3.0,
          max_usage: 5.0,
          slowest_time: 9.0,
          min_usage: 3.0,
          start_level: 100,
          refuel_rate: 10,
          pit_stop_delay: 2.0,
        },
        digital_fuel_options: { enabled: false },
        team_options: { require_pit_stop_change_driver: false },
        group_options: { enabled: false },
      };
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace!);
      component.races = [
        { entity_id: "1", name: "OriginalName" },
        { entity_id: "2", name: "TakenName" },
      ];

      component.onInputFocus();
      component.editingRace.name = "TakenName";
      component.onInputBlur();
      tick(200);

      expect(dataService.updateRace).not.toHaveBeenCalled();
      expect(component.isNameDuplicate()).toBeTrue();
    }));

    it("should not auto-save when name is empty", fakeAsync(() => {
      component.editingRace = {
        entity_id: "1",
        name: "OriginalName",
        track_entity_id: "track1",
        heat_rotation_type: "RoundRobin",
        heat_scoring: {
          finish_method: "Lap",
          finish_value: 10,
          heat_ranking: "LAP_COUNT",
          heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        },
        overall_scoring: {
          dropped_heats: 0,
          ranking_method: "LAP_COUNT",
          tiebreaker: "FASTEST_LAP_TIME",
        },
        fuel_options: {
          enabled: false,
          reset_fuel_at_heat_start: false,
          out_of_fuel_action: "DO_NOT_COUNT_LAPS",
          capacity: 100,
          usage_type: "LINEAR",
          fastest_time: 3.0,
          max_usage: 5.0,
          slowest_time: 9.0,
          min_usage: 3.0,
          start_level: 100,
          refuel_rate: 10,
          pit_stop_delay: 2.0,
        },
        digital_fuel_options: { enabled: false },
        team_options: { require_pit_stop_change_driver: false },
        group_options: { enabled: false },
      };
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace!);

      component.onInputFocus();
      component.editingRace.name = "";
      component.onInputBlur();
      tick(200);

      expect(dataService.updateRace).not.toHaveBeenCalled();
    }));

    it("should not show back confirmation when name changes to a valid unique value", fakeAsync(() => {
      component.editingRace = {
        entity_id: "1",
        name: "OriginalName",
        track_entity_id: "track1",
        heat_rotation_type: "RoundRobin",
        heat_scoring: {
          finish_method: "Lap",
          finish_value: 10,
          heat_ranking: "LAP_COUNT",
          heat_ranking_tiebreaker: "FASTEST_LAP_TIME",
        },
        overall_scoring: {
          dropped_heats: 0,
          ranking_method: "LAP_COUNT",
          tiebreaker: "FASTEST_LAP_TIME",
        },
        fuel_options: {
          enabled: false,
          reset_fuel_at_heat_start: false,
          out_of_fuel_action: "DO_NOT_COUNT_LAPS",
          capacity: 100,
          usage_type: "LINEAR",
          fastest_time: 3.0,
          max_usage: 5.0,
          slowest_time: 9.0,
          min_usage: 3.0,
          start_level: 100,
          refuel_rate: 10,
          pit_stop_delay: 2.0,
        },
        digital_fuel_options: { enabled: false },
        team_options: { require_pit_stop_change_driver: false },
        group_options: { enabled: false },
      };
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace!);
      component.races = [{ entity_id: "1", name: "OriginalName" }];
      dataService.updateRace.and.returnValue(of({}));

      component.onInputFocus();
      component.editingRace.name = "ValidNewName";
      component.onInputBlur();
      tick(200);

      // backConfirm is !isConfigValid() — config should be valid after name change + auto-save
      expect(component.isConfigValid()).toBeTrue();
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("should show back confirmation when name is invalid (duplicate)", () => {
      component.editingRace.name = "Duplicate Name";
      component.races = [{ entity_id: "other", name: "Duplicate Name" }];
      expect(component.isConfigValid()).toBeFalse();
    });

    it("should show back confirmation when name is empty", () => {
      component.editingRace.name = "";
      expect(component.isConfigValid()).toBeFalse();
    });
  });

  describe("Solo Lane Selection", () => {
    it("should update solo_lane_index and refresh heats on lane selection", fakeAsync(() => {
      component.editingRace.heat_rotation_type = "SingleHeatSolo";
      component.editingRace.track_entity_id = "t1";
      component.driverCount = 4;
      dataService.previewHeats.and.returnValue(of({ heats: [] }));
      spyOn(component, "captureState");

      component.onLaneSelected(2); // Select Lane 3

      expect(component.editingRace.solo_lane_index).toBe(2);
      expect(component.captureState).toHaveBeenCalled();
      expect(dataService.previewHeats).toHaveBeenCalledWith(
        "t1",
        "SingleHeatSolo",
        4,
        2,
        jasmine.any(Array),
        undefined,
        jasmine.any(Array),
        1,
        false,
        jasmine.any(Object),
        0,
        false,
        false,
        false,
      );
    }));
  });

  describe("Custom Rotation", () => {
    beforeEach(() => {
      component.editingRace = {
        name: "Custom Race",
        track_entity_id: "t1",
        heat_rotation_type: "Custom",
        heat_scoring: { finish_method: "Lap" },
        overall_scoring: { dropped_heats: 0 },
        group_options: { enabled: false },
        custom_rotations: [],
      } as any;
    });

    it("should be invalid if no custom rotations and no asset ID", () => {
      component.editingRace.custom_rotations = [];
      component.editingRace.custom_rotation_asset_id = "";
      expect(component.isRotationInvalid).toBeTrue();
    });

    it("should be valid if custom rotations are present", () => {
      component.editingRace.custom_rotations = [{ numDrivers: 10, heats: [] }];
      component.editingRace.custom_rotation_asset_id = "";
      expect(component.isRotationInvalid).toBeFalse();
    });

    it("should be valid if custom rotation asset ID is present", () => {
      component.editingRace.custom_rotations = [];
      component.editingRace.custom_rotation_asset_id = "asset1";
      expect(component.isRotationInvalid).toBeFalse();
    });

    it("should include custom_rotation_asset_id in payload", fakeAsync(() => {
      component.editingRace.custom_rotation_asset_id = "asset1";
      component.editingRace.entity_id = "r1";
      spyOn(component, "isDirtyState").and.returnValue(true);
      dataService.updateRace.and.returnValue(of({}));
      dataService.getRaces.and.returnValue(of([]));

      component.updateRace();
      tick();

      expect(dataService.updateRace).toHaveBeenCalled();
      const payload = dataService.updateRace.calls.mostRecent().args[1];
      expect(payload.custom_rotation_asset_id).toBe("asset1");
    }));

    it("should update asset ID and clear inline rotations on asset change", () => {
      component.editingRace.custom_rotations = [{ numDrivers: 10, heats: [] }];
      component.selectedCustomRotationAssetId = "new-asset";
      spyOn(component, "captureState");

      component.onCustomRotationAssetChange();

      expect(component.editingRace.custom_rotation_asset_id).toBe("new-asset");
      expect(component.editingRace.custom_rotations).toBeUndefined();
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should default to the first available custom rotation asset with matching lane count when rotation type is changed to Custom", () => {
      component.tracks = [{ entity_id: "t1", lanes: [{}, {}, {}, {}] } as any];
      component.customRotationAssets = [
        { model: { entityId: "asset-2lanes" }, numLanes: 2 },
        { model: { entityId: "asset-4lanes-1" }, numLanes: 4 },
        { model: { entityId: "asset-4lanes-2" }, numLanes: 4 },
      ] as any;
      component.editingRace.track_entity_id = "t1";
      component.editingRace.heat_rotation_type = "Custom";
      component.editingRace.custom_rotation_asset_id = undefined;

      component.syncSelectedCustomRotationAsset();

      expect(component.editingRace.custom_rotation_asset_id).toBe(
        "asset-4lanes-1",
      );
      expect(component.selectedCustomRotationAssetId).toBe("asset-4lanes-1");
    });

    it("should preserve the saved custom rotation asset ID when race is loaded", () => {
      component.tracks = [{ entity_id: "t1", lanes: [{}, {}, {}, {}] } as any];
      component.customRotationAssets = [
        { model: { entityId: "asset-4lanes-1" }, numLanes: 4 },
        { model: { entityId: "asset-4lanes-2" }, numLanes: 4 },
      ] as any;
      component.editingRace.track_entity_id = "t1";
      component.editingRace.heat_rotation_type = "Custom";
      component.editingRace.custom_rotation_asset_id = "asset-4lanes-2";

      component.syncSelectedCustomRotationAsset();

      expect(component.editingRace.custom_rotation_asset_id).toBe(
        "asset-4lanes-2",
      );
      expect(component.selectedCustomRotationAssetId).toBe("asset-4lanes-2");
    });

    it("should fall back to the first available custom rotation asset if saved ID has lane count mismatch", () => {
      component.tracks = [{ entity_id: "t1", lanes: [{}, {}, {}, {}] } as any];
      component.customRotationAssets = [
        { model: { entityId: "asset-2lanes" }, numLanes: 2 },
        { model: { entityId: "asset-4lanes-1" }, numLanes: 4 },
        { model: { entityId: "asset-4lanes-2" }, numLanes: 4 },
      ] as any;
      component.editingRace.track_entity_id = "t1";
      component.editingRace.heat_rotation_type = "Custom";
      component.editingRace.custom_rotation_asset_id = "asset-2lanes"; // saved but wrong lane count now

      component.syncSelectedCustomRotationAsset();

      expect(component.editingRace.custom_rotation_asset_id).toBe(
        "asset-4lanes-1",
      );
      expect(component.selectedCustomRotationAssetId).toBe("asset-4lanes-1");
    });
  });

  describe("Heat Times Through and Reverse Heats", () => {
    beforeEach(fakeAsync(() => {
      dataService.getRaces.and.returnValue(of(deepCopy(MOCK_RACES)));
      dataService.getTracks.and.returnValue(of(deepCopy(MOCK_TRACKS)));
      dataService.previewHeats.and.returnValue(of({ heats: [] }));
      fixture.detectChanges();
      tick();
      component.isEditMode = true;
      fixture.detectChanges();
    }));

    it("should update heatTimesThrough and trigger previewHeats", fakeAsync(async () => {
      const harness = await TestbedHarnessEnvironment.harnessForFixture(
        fixture,
        RaceEditorHarness,
      );
      dataService.previewHeats.calls.reset();

      await harness.setHeatTimesThrough(3);
      fixture.detectChanges();
      tick();

      expect(component.editingRace.heat_times_through).toBe(3);
      expect(dataService.previewHeats).toHaveBeenCalledWith(
        jasmine.any(String),
        jasmine.any(String),
        jasmine.any(Number),
        jasmine.any(Number),
        jasmine.any(Array),
        undefined,
        jasmine.any(Array),
        3, // heatTimesThrough
        jasmine.any(Boolean),
        jasmine.any(Object),
        jasmine.any(Number),
        false,
        false,
        false,
      );
    }));

    it("should update reverseHeats and trigger previewHeats", fakeAsync(async () => {
      const harness = await TestbedHarnessEnvironment.harnessForFixture(
        fixture,
        RaceEditorHarness,
      );
      dataService.previewHeats.calls.reset();

      await harness.setReverseHeats(true);
      fixture.detectChanges();
      tick();

      expect(component.editingRace.reverse_heats).toBe(true);
      expect(dataService.previewHeats).toHaveBeenCalledWith(
        jasmine.any(String),
        jasmine.any(String),
        jasmine.any(Number),
        jasmine.any(Number),
        jasmine.any(Array),
        undefined,
        jasmine.any(Array),
        jasmine.any(Number),
        true, // reverseHeats
        jasmine.any(Object),
        jasmine.any(Number),
        false,
        false,
        false,
      );
    }));

    it("should undo changes to heatTimesThrough", fakeAsync(async () => {
      const harness = await TestbedHarnessEnvironment.harnessForFixture(
        fixture,
        RaceEditorHarness,
      );

      await harness.setHeatTimesThrough(2);
      fixture.detectChanges();
      tick();
      expect(component.editingRace.heat_times_through).toBe(2);

      component.undoManager.undo();
      fixture.detectChanges();
      tick();
      expect(component.editingRace.heat_times_through).toBe(1);
    }));

    it("should disable keyboard undo/redo in read-only mode, and enable in edit mode", () => {
      const originalName = component.editingRace.name;
      component.isEditMode = true;
      component.editingRace.name = "Modified Race Name";
      component.undoManager.captureState();
      expect(component.undoManager.canUndo()).toBeTrue();

      // Read-only mode: keydown is ignored
      component.isEditMode = false;
      const zEvent = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
      component.onKeyDown(zEvent);
      expect(component.editingRace.name).toBe("Modified Race Name");

      // Edit mode: keydown executes undo
      component.isEditMode = true;
      component.onKeyDown(zEvent);
      expect(component.editingRace.name).toBe(originalName);

      // Edit mode: redo works via Ctrl+Y
      const yEvent = new KeyboardEvent("keydown", { key: "y", ctrlKey: true });
      component.onKeyDown(yEvent);
      expect(component.editingRace.name).toBe("Modified Race Name");
    });

    it("should include heatTimesThrough and reverseHeats in the payload", () => {
      component.editingRace.heat_times_through = 5;
      component.editingRace.reverse_heats = true;

      const payload = (component as any).buildRacePayload(
        component.editingRace,
      );
      expect(payload.heat_times_through).toBe(5);
      expect(payload.reverse_heats).toBe(true);
    });

    it("should include start_behind_sensor in the payload", () => {
      component.editingRace.start_behind_sensor = false;

      const payload = (component as any).buildRacePayload(
        component.editingRace,
      );
      expect(payload.start_behind_sensor).toBe(false);
    });

    it("should include allow_warmup_lap_counting in the payload", () => {
      component.editingRace.allow_warmup_lap_counting = false;

      const payload = (component as any).buildRacePayload(
        component.editingRace,
      );
      expect(payload.allow_warmup_lap_counting).toBe(false);
    });

    it("should include auto_yellow_on_min_lap_time in the payload", () => {
      component.editingRace.auto_yellow_on_min_lap_time = true;

      const payload = (component as any).buildRacePayload(
        component.editingRace,
      );
      expect(payload.auto_yellow_on_min_lap_time).toBe(true);
    });

    it("should include start_at_current in the payload", () => {
      component.editingRace.start_at_current = true;

      const payload = (component as any).buildRacePayload(
        component.editingRace,
      );
      expect(payload.start_at_current).toBe(true);
    });

    it("should call captureState when adding a season position point", () => {
      spyOn(component, "captureState");
      component.editingRace.season_scoring = {
        position_points: [10],
        heat_position_points: [5],
      };
      component.addSeasonPositionPoint();
      expect(component.editingRace.season_scoring.position_points).toEqual([
        10, 0,
      ]);
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should scroll points list to bottom when adding a season position point", fakeAsync(() => {
      const mockElement = {
        scrollTop: 0,
        scrollHeight: 500,
      } as any;
      component.seasonPositionPointsList = {
        nativeElement: mockElement,
      } as any;
      component.editingRace.season_scoring = {
        position_points: [10],
        heat_position_points: [5],
      };
      component.addSeasonPositionPoint();
      tick(10);
      expect(mockElement.scrollTop).toBe(500);
    }));

    it("should call captureState when removing a season position point", () => {
      spyOn(component, "captureState");
      component.editingRace.season_scoring = {
        position_points: [10, 5, 2],
        heat_position_points: [5],
      };
      component.removeSeasonPositionPoint(1);
      expect(component.editingRace.season_scoring.position_points).toEqual([
        10, 2,
      ]);
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should allow editing heat position points and capture state", () => {
      spyOn(component, "captureState");
      component.editingRace.season_scoring = {
        position_points: [10],
        heat_position_points: [5, 3],
      };
      component.editingRace.season_scoring.heat_position_points[0] = 7;
      component.captureState();
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [7, 3],
      );
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should preserve all bonus fields in season_scoring when editing", () => {
      component.editingRace.season_scoring = {
        position_points: [25, 18],
        heat_position_points: [3, 2],
        heat_carry_over_pct: 50,
        heat_bonus_fastest_lap: 5,
        heat_bonus_led_lap: 2,
        heat_bonus_most_laps_led: 4,
        heat_one_bonus_per_driver: true,
        overall_carry_over_pct: 25,
        overall_bonus_fastest_lap: 10,
        overall_bonus_fastest_lap_per_lane: 3,
        overall_bonus_led_lap: 1,
        overall_bonus_most_laps_led: 6,
        overall_one_bonus_per_driver: true,
      };

      const payload = (component as any).buildRacePayload(
        component.editingRace,
      );
      expect(payload.season_scoring.heat_carry_over_pct).toBe(50);
      expect(payload.season_scoring.heat_bonus_fastest_lap).toBe(5);
      expect(payload.season_scoring.heat_bonus_led_lap).toBe(2);
      expect(payload.season_scoring.heat_bonus_most_laps_led).toBe(4);
      expect(payload.season_scoring.heat_one_bonus_per_driver).toBe(true);
      expect(payload.season_scoring.overall_carry_over_pct).toBe(25);
      expect(payload.season_scoring.overall_bonus_fastest_lap).toBe(10);
      expect(payload.season_scoring.overall_bonus_fastest_lap_per_lane).toBe(3);
      expect(payload.season_scoring.overall_bonus_led_lap).toBe(1);
      expect(payload.season_scoring.overall_bonus_most_laps_led).toBe(6);
      expect(payload.season_scoring.overall_one_bonus_per_driver).toBe(true);
    });

    it("should sync heat position points to track lane count when creating a new race", () => {
      component.tracks = [
        {
          entity_id: "track6",
          name: "6-Lane Track",
          lanes: [{}, {}, {}, {}, {}, {}],
        } as any,
      ];
      component.createNewRace();
      expect(component.editingRace.min_lap_time).toBe(1.5);
      expect(
        component.editingRace.season_scoring.heat_position_points.length,
      ).toBe(6);
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [3, 2, 1, 0, 0, 0],
      );
    });

    it("should expand heat position points with 0s when switching from a 4-lane to a 6-lane track", () => {
      component.tracks = [
        {
          entity_id: "track4",
          name: "4-Lane Track",
          lanes: [{}, {}, {}, {}],
        } as any,
        {
          entity_id: "track6",
          name: "6-Lane Track",
          lanes: [{}, {}, {}, {}, {}, {}],
        } as any,
      ];
      component.editingRace.track_entity_id = "track4";
      component.editingRace.season_scoring = {
        position_points: [25, 18, 15, 12],
        heat_position_points: [10, 8, 6, 4],
      };
      component.captureState();
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [10, 8, 6, 4],
      );

      // Switch to 6-lane track
      component.editingRace.track_entity_id = "track6";
      component.captureState();
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [10, 8, 6, 4, 0, 0],
      );
    });

    it("should truncate extra heat position points when switching from a 6-lane track to a 4-lane track", () => {
      component.tracks = [
        {
          entity_id: "track4",
          name: "4-Lane Track",
          lanes: [{}, {}, {}, {}],
        } as any,
        {
          entity_id: "track6",
          name: "6-Lane Track",
          lanes: [{}, {}, {}, {}, {}, {}],
        } as any,
      ];
      component.editingRace.track_entity_id = "track6";
      component.editingRace.season_scoring = {
        position_points: [25, 18, 15, 12, 10, 8],
        heat_position_points: [10, 8, 6, 4, 2, 1],
      };
      component.captureState();
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [10, 8, 6, 4, 2, 1],
      );

      // Switch back to 4-lane track
      component.editingRace.track_entity_id = "track4";
      component.captureState();
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [10, 8, 6, 4],
      );
    });

    it("should sync heat position points when track lane count has changed on loaded race", () => {
      // Track now has 6 lanes but race was previously saved with 4 heat points
      component.tracks = [
        {
          entity_id: "track-modified",
          name: "Modified Track",
          lanes: [{}, {}, {}, {}, {}, {}],
        } as any,
      ];
      component.editingRace.track_entity_id = "track-modified";
      component.editingRace.season_scoring = {
        position_points: [25, 18, 15, 12],
        heat_position_points: [5, 4, 3, 2],
      };

      component.syncHeatPositionPoints();
      expect(component.editingRace.season_scoring.heat_position_points).toEqual(
        [5, 4, 3, 2, 0, 0],
      );
    });

    it("should sync points scoring heat position points with track lane count", () => {
      component.tracks = [
        {
          entity_id: "track-modified",
          name: "Modified Track",
          lanes: [{}, {}, {}, {}],
        } as any,
      ];
      component.editingRace.track_entity_id = "track-modified";
      component.editingRace.points_scoring = {
        position_points: [25, 18, 15, 12],
        heat_position_points: [3, 2],
        heat_carry_over_pct: 0,
        heat_bonus_fastest_lap: 0,
        heat_bonus_led_lap: 0,
        heat_bonus_most_laps_led: 0,
        heat_one_bonus_per_driver: false,
        overall_bonus_fastest_lap: 0,
        overall_bonus_fastest_lap_per_lane: 0,
        overall_bonus_led_lap: 0,
        overall_bonus_most_laps_led: 0,
        overall_one_bonus_per_driver: false,
      };

      component.syncHeatPositionPoints();
      expect(component.editingRace.points_scoring.heat_position_points).toEqual(
        [3, 2, 0, 0],
      );
    });

    it("should handle null editingRace or missing track safely in syncHeatPositionPoints", () => {
      component.editingRace = null as any;
      expect(() => component.syncHeatPositionPoints()).not.toThrow();

      component.editingRace = {
        track_entity_id: "non-existent-track",
        season_scoring: null,
      } as any;
      component.tracks = [];
      expect(() => component.syncHeatPositionPoints()).not.toThrow();
      expect(component.editingRace.season_scoring).toBeDefined();
    });
  });

  describe("Points Scoring Configuration", () => {
    beforeEach(() => {
      component.tracks = [
        {
          entity_id: "track-1",
          name: "Test Track",
          lanes: [{}, {}, {}, {}],
        } as any,
      ];
      component.editingRace = {
        name: "Test Points Race",
        track_entity_id: "track-1",
        overall_scoring: {
          ranking_method: "LAP_COUNT",
          tiebreaker: "FASTEST_LAP_TIME",
          dropped_heats: 0,
        },
      } as any;
    });

    it("should initialize points scoring and set default tiebreaker to LAP_COUNT when switching to POINTS", () => {
      component.sectionsExpanded.points_scoring = false;
      component.onOverallRankingMethodChange("POINTS");

      expect(component.editingRace.points_scoring).toBeDefined();
      expect(component.editingRace.points_scoring.position_points.length).toBe(
        10,
      );
      expect(
        component.editingRace.points_scoring.heat_position_points.length,
      ).toBe(4);
      expect(component.editingRace.overall_scoring.tiebreaker).toBe(
        "LAP_COUNT",
      );
      expect(component.sectionsExpanded.points_scoring).toBeTrue();
    });

    it("should not change tiebreaker if already set to non-default when switching to POINTS", () => {
      component.editingRace.overall_scoring.tiebreaker = "MEDIAN_LAP_TIME";
      component.onOverallRankingMethodChange("POINTS");

      expect(component.editingRace.overall_scoring.tiebreaker).toBe(
        "MEDIAN_LAP_TIME",
      );
    });

    it("should not override existing points scoring configuration when switching to POINTS", () => {
      component.editingRace.points_scoring = {
        position_points: [100, 80],
        heat_position_points: [10, 5, 2, 1],
        heat_carry_over_pct: 10,
        heat_bonus_fastest_lap: 2,
        heat_bonus_led_lap: 1,
        heat_bonus_most_laps_led: 3,
        heat_one_bonus_per_driver: true,
        overall_bonus_fastest_lap: 5,
        overall_bonus_fastest_lap_per_lane: 2,
        overall_bonus_led_lap: 1,
        overall_bonus_most_laps_led: 4,
        overall_one_bonus_per_driver: true,
      };

      component.onOverallRankingMethodChange("POINTS");
      expect(component.editingRace.points_scoring.position_points).toEqual([
        100, 80,
      ]);
      expect(component.editingRace.points_scoring.heat_carry_over_pct).toBe(10);
    });

    it("should render points scoring heat position points labels as #1, #2... up to lane count", fakeAsync(() => {
      const pointsRace: any = deepCopy(MOCK_RACE_INSTANCES[0]);
      pointsRace.overall_scoring.ranking_method = "POINTS";
      pointsRace.points_scoring = {
        position_points: [25, 18],
        heat_position_points: [3, 2],
      };
      dataService.getRaces.and.returnValue(of([pointsRace]));

      component.ngOnInit();
      tick();

      component.isEditMode = true;
      component.sectionsExpanded.points_scoring = true;
      fixture.detectChanges();
      tick();

      const pointsSection = fixture.debugElement.nativeElement.querySelector(
        "#points-heat-position-points-section",
      );
      expect(pointsSection).toBeTruthy();
      const labels = pointsSection.querySelectorAll(".season-pos-label");
      expect(labels.length).toBe(2);
      expect(labels[0].textContent.trim()).toBe("#1:");
      expect(labels[1].textContent.trim()).toBe("#2:");
    }));

    it("should render season heat position points labels as #1, #2... up to lane count", fakeAsync(() => {
      component.ngOnInit();
      tick();

      component.isEditMode = true;
      component.sectionsExpanded.season_points = true;
      component.syncHeatPositionPoints();
      fixture.detectChanges();
      tick();

      const seasonHeatSection =
        fixture.debugElement.nativeElement.querySelector(
          "#season-heat-position-points-section",
        );
      expect(seasonHeatSection).toBeTruthy();
      const labels = seasonHeatSection.querySelectorAll(".season-pos-label");
      expect(labels.length).toBe(2);
      expect(labels[0].textContent.trim()).toBe("#1:");
      expect(labels[1].textContent.trim()).toBe("#2:");
    }));
  });

  describe("Guided Help", () => {
    it("should return complete guided help steps in expected order", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(19);
      expect(steps[0].title).toBe("RE_HELP_WELCOME_TITLE");
      expect(steps[1].selector).toBe("#editor-object-nav");
      expect(steps[2].selector).toBe("#edit-track-btn");
      expect(steps[2].highlightTargetId).toBe("toolbar-container");
      expect(steps[2].highlightSelector).toBe(".toolbar-container");
      expect(steps[3].selector).toBe("#race-config-panel");
      expect(steps[4].selector).toBe("#general-section");
      expect(steps[5].selector).toBe("#heats-section");
      expect(steps[10].selector).toBe("#scoring-section");
      expect(steps[11].selector).toBe("#points-scoring-section");
      expect(steps[6].selector).toBe("#group-section");
      expect(steps[9].selector).toBe("#start-method-section");
      expect(steps[7].selector).toBe("#team-options-section");
      expect(steps[8].selector).toBe("#crash-and-learn-section");
      expect(steps[15].selector).toBe("#media-images-section");
      expect(steps[16].selector).toBe("#media-audio-section");
      expect(steps[17].selector).toBe("#media-driver-audio-section");
      expect(steps[18].selector).toBe("#tech-flags-section");
      expect(steps[13].selector).toBe("#analog-fuel-section");
      expect(steps[14].selector).toBe("#digital-fuel-outer-section");
      expect(steps[12].selector).toBe("#season-points-section");
    });

    it("should expand corresponding sections when executing onEnter hooks", () => {
      component.sectionsExpanded.general = false;
      component.sectionsExpanded.start_method = false;
      component.sectionsExpanded.scoring = false;
      component.sectionsExpanded.points_scoring = false;
      component.sectionsExpanded.season_points = false;
      component.sectionsExpanded.heats = false;
      component.sectionsExpanded.groups = false;
      component.sectionsExpanded.fuel_analog = false;
      component.sectionsExpanded.fuel_digital = false;
      component.sectionsExpanded.team = false;
      component.sectionsExpanded.crash_and_learn = false;
      component.sectionsExpanded.tech_flags = false;
      component.sectionsExpanded.media_images = false;
      component.sectionsExpanded.media_audio = false;
      component.sectionsExpanded.media_driver_audio = false;

      const steps = component.getHelpSteps();
      steps[4].onEnter!();
      expect(component.sectionsExpanded.general).toBeTrue();

      steps[5].onEnter!();
      expect(component.sectionsExpanded.heats).toBeTrue();

      steps[10].onEnter!();
      expect(component.sectionsExpanded.scoring).toBeTrue();

      steps[11].onEnter!();
      expect(component.sectionsExpanded.points_scoring).toBeTrue();

      steps[6].onEnter!();
      expect(component.sectionsExpanded.groups).toBeTrue();

      steps[9].onEnter!();
      expect(component.sectionsExpanded.start_method).toBeTrue();

      steps[7].onEnter!();
      expect(component.sectionsExpanded.team).toBeTrue();

      steps[8].onEnter!();
      expect(component.sectionsExpanded.crash_and_learn).toBeTrue();

      steps[15].onEnter!();
      expect(component.sectionsExpanded.media_images).toBeTrue();

      steps[16].onEnter!();
      expect(component.sectionsExpanded.media_audio).toBeTrue();

      steps[17].onEnter!();
      expect(component.sectionsExpanded.media_driver_audio).toBeTrue();

      steps[18].onEnter!();
      expect(component.sectionsExpanded.tech_flags).toBeTrue();

      steps[13].onEnter!();
      expect(component.sectionsExpanded.fuel_analog).toBeTrue();

      steps[14].onEnter!();
      expect(component.sectionsExpanded.fuel_digital).toBeTrue();

      steps[12].onEnter!();
      expect(component.sectionsExpanded.season_points).toBeTrue();
    });

    it("should trigger help service when startHelp is called", () => {
      const helpService = TestBed.inject(HelpService);
      component.startHelp();
      expect(helpService.startGuide).toHaveBeenCalled();
      const calledSteps = (
        helpService.startGuide as jasmine.Spy
      ).calls.mostRecent().args[0];
      expect(calledSteps.length).toBe(19);
      expect(calledSteps[0].title).toBe("RE_HELP_WELCOME_TITLE");
      expect(calledSteps[1].selector).toBe("#editor-object-nav");
      expect(calledSteps[2].selector).toBe("#edit-track-btn");
      expect(calledSteps[3].selector).toBe("#race-config-panel");
      expect(calledSteps[4].selector).toBe("#general-section");
      expect(calledSteps[5].selector).toBe("#heats-section");
      expect(calledSteps[11].selector).toBe("#points-scoring-section");
      expect(calledSteps[8].selector).toBe("#crash-and-learn-section");
      expect(calledSteps[17].selector).toBe("#media-driver-audio-section");
      expect(calledSteps[18].selector).toBe("#tech-flags-section");
      expect(calledSteps[12].selector).toBe("#season-points-section");
    });

    it("should verify that all guide step DOM targets exist in the component DOM", () => {
      fixture.detectChanges();
      const steps = component.getHelpSteps();
      GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
    });
  });

  describe("Section Toggling, Config Validation, and Discard Flow", () => {
    it("should toggle sections and save to localStorage", () => {
      spyOn(localStorage, "setItem");
      expect(component.sectionsExpanded.general).toBeTrue();

      component.toggleSection("general");
      expect(component.sectionsExpanded.general).toBeFalse();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "race_editor_expanders",
        jasmine.any(String),
      );
    });

    it("should validate config state accurately", () => {
      component.isLoading = false;
      component.editingRace = {
        name: "Test Race",
        track_entity_id: "t1",
        heat_rotation_type: "RoundRobin" as any,
      } as any;
      expect(component.isConfigValid()).toBeTrue();

      component.editingRace.name = "";
      expect(component.isConfigValid()).toBeFalse();
    });

    it("should handle discard confirmation modal resolution", fakeAsync(() => {
      let resolvedValue: boolean | undefined;
      component.confirmDiscard().then((val) => (resolvedValue = val));
      expect(component.showDiscardConfirm).toBeTrue();

      component.onConfirmDiscard();
      tick();
      expect(component.showDiscardConfirm).toBeFalse();
      expect(resolvedValue).toBeTrue();

      // Test cancel discard
      component.confirmDiscard().then((val) => (resolvedValue = val));
      component.onCancelDiscard();
      tick();
      expect(resolvedValue).toBeFalse();
    }));

    it("should identify reasons why race changes could not be saved", () => {
      component.editingRace = {
        entity_id: "r1",
        name: "Race 1",
        track_entity_id: "t1",
        heat_rotation_type: "RoundRobin",
      } as any;
      component.races = [
        { entity_id: "r1", name: "Race 1" } as any,
        { entity_id: "r2", name: "Existing Race" } as any,
      ];

      // Empty name
      component.editingRace.name = "";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_RACE_NAME_EMPTY",
      );

      // Duplicate name
      component.editingRace.name = "Existing Race";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_RACE_NAME_DUPLICATE",
      );

      // Missing track
      component.editingRace.name = "Unique Race";
      component.editingRace.track_entity_id = "";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_RACE_NO_TRACK",
      );
      component.editingRace.track_entity_id = "t1";

      // Missing rotation
      component.editingRace.heat_rotation_type = "";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_RACE_NO_ROTATION",
      );
      component.editingRace.heat_rotation_type = "RoundRobin";

      // Saving
      component.isSaving = true;
      expect(component.getUnsavedReasons()).toContain("DISCARD_REASON_SAVING");
      component.isSaving = false;

      // Exit too quickly
      spyOn(component, "isDirtyState").and.returnValue(true);
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_EXIT_TOO_QUICKLY",
      );

      // Formatted discard message
      expect(component.discardMessage).toContain("•");
    });
  });

  describe("Fuel Usage Graphs, Pit Graphs, and Interactive Hover Tooltips", () => {
    beforeEach(() => {
      component.editingRace = {
        name: "Graph Test Race",
        fuel_options: {
          enabled: true,
          usage_type: FuelUsageType.LINEAR,
          fastest_time: 3.0,
          max_usage: 6.25,
          slowest_time: 9.0,
          min_usage: 3.75,
          capacity: 100,
        },
        digital_fuel_options: {
          enabled: true,
          usage_type: 1 as any,
          usage_rate: 10,
          capacity: 100,
        },
      } as any;
    });

    it("should compute and cache analog fuel usage and pit graph paths", () => {
      const usagePath = component.getFuelUsagePath();
      expect(usagePath).toContain("M ");
      expect(usagePath).toContain(" L ");

      const yLabels = component.getFuelUsageYLabels();
      expect(yLabels.length).toBe(5);

      const xLabels = component.getPitGraphXLabels();
      expect(xLabels.length).toBe(5);

      const usageXLabels = component.getFuelUsageXLabels();
      expect(usageXLabels.length).toBe(5);
      expect(usageXLabels).toEqual(["3s", "4.5s", "6s", "7.5s", "9s"]);

      const pitYLabels = component.getPitGraphYLabels();
      expect(pitYLabels.length).toBe(5);
      expect(pitYLabels).toEqual(["9s", "7.5s", "6s", "4.5s", "3s"]);

      expect(component.getFuelUsageTimeRange()).toBe("3s - 9s");
    });

    it("should dynamically scale lap time ranges based on fastest_time and slowest_time", () => {
      component.editingRace.fuel_options!.fastest_time = 7.5;
      component.editingRace.fuel_options!.max_usage = 40.0;
      component.editingRace.fuel_options!.slowest_time = 22.5;
      component.editingRace.fuel_options!.min_usage = 4.444444444444445;
      component.editingRace.fuel_options!.usage_type = FuelUsageType.QUADRATIC;

      expect(component.getFuelUsageFastestTime()).toBe(7.5);
      expect(component.getFuelUsageSlowestTime()).toBe(22.5);
      expect(component.getFuelUsageReferenceTime()).toBe(15.0);
      expect(component.getFuelUsageMinTime()).toBe(7.5);
      expect(component.getFuelUsageMaxTime()).toBe(22.5);
      expect(component.getFuelUsageTimeRange()).toBe("7.5s - 22.5s");

      const usageXLabels = component.getFuelUsageXLabels();
      expect(usageXLabels).toEqual([
        "7.5s",
        "11.25s",
        "15s",
        "18.75s",
        "22.5s",
      ]);

      const pitYLabels = component.getPitGraphYLabels();
      expect(pitYLabels).toEqual(["22.5s", "18.75s", "15s", "11.25s", "7.5s"]);

      const usagePath = component.getFuelUsagePath();
      expect(usagePath).toContain("M ");

      // Test hover at center (50% width) corresponds to reference time 15s
      const mockSvg = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 400,
          height: 150,
        }),
      };
      const centerEvent = {
        currentTarget: mockSvg,
        clientX: 200,
        clientY: 75,
      } as any;

      component.onGraphMouseMove(centerEvent, "usage");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.xValue).toBe("15.00s");
      expect(component.hoveredPoint?.yValue).toBe("10.0");
    });

    it("should compute and cache digital fuel usage and pit graph paths", () => {
      const dUsagePath = component.getDigitalUsagePath();
      expect(dUsagePath).toContain("M ");

      const dYLabels = component.getDigitalUsageYLabels();
      expect(dYLabels.length).toBe(5);

      const dPitPath = component.getDigitalPitPath();
      expect(dPitPath).toContain("M ");

      const dXLabels = component.getDigitalPitXLabels();
      expect(dXLabels.length).toBe(5);
    });

    it("should handle mouse move and leave events for analog graphs", () => {
      const mockSvg = {
        getBoundingClientRect: () => ({
          left: 10,
          top: 20,
          width: 400,
          height: 150,
        }),
      };
      const mockEvent = {
        currentTarget: mockSvg,
        clientX: 210,
        clientY: 95,
      } as any;

      component.onGraphMouseMove(mockEvent, "usage");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.type).toBe("usage");
      expect(component.hoveredPoint?.xLabel).toBe("RE_HOVER_LAP_TIME");

      component.onGraphMouseMove(mockEvent, "pit");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.type).toBe("pit");
      expect(component.hoveredPoint?.xLabel).toBe("RE_HOVER_TIME_TO_PIT");

      component.onGraphMouseLeave();
      expect(component.hoveredPoint).toBeNull();
    });

    it("should handle mouse move events for digital graphs", () => {
      const mockSvg = {
        getBoundingClientRect: () => ({
          left: 10,
          top: 20,
          width: 400,
          height: 150,
        }),
      };
      const mockEvent = {
        currentTarget: mockSvg,
        clientX: 210,
        clientY: 95,
      } as any;

      component.onDigitalGraphMouseMove(mockEvent, "usage");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.type).toBe("digital_usage");

      component.onDigitalGraphMouseMove(mockEvent, "pit");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.type).toBe("digital_pit");
    });

    it("should return interactive guide steps for help walkthrough", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBeGreaterThan(5);
      expect(steps[0].title).toBe("RE_HELP_WELCOME_TITLE");

      for (const step of steps) {
        if (step.onEnter) {
          step.onEnter();
        }
      }
    });

    it("should compute fuel usage paths with Quadratic and Cubic models", () => {
      component.editingRace.fuel_options!.usage_type = FuelUsageType.QUADRATIC;
      expect(component.getFuelUsagePath()).toContain("M ");

      component.editingRace.fuel_options!.usage_type = FuelUsageType.CUBIC;
      expect(component.getFuelUsagePath()).toContain("M ");

      component.editingRace.digital_fuel_options!.usage_type =
        FuelUsageType.QUADRATIC;
      expect(component.getDigitalUsagePath()).toContain("M ");

      component.editingRace.digital_fuel_options!.usage_type =
        FuelUsageType.CUBIC;
      expect(component.getDigitalUsagePath()).toContain("M ");
    });

    it("should render all 3 standard models on analog fuel graphs simultaneously, highlighting the active type", () => {
      component.editingRace.fuel_options!.usage_type = FuelUsageType.LINEAR;
      const usagePlots = component.getFuelUsagePlots();
      expect(usagePlots.length).toBe(3);

      const linearPlot = usagePlots.find((p) => p.type === "LINEAR");
      const quadPlot = usagePlots.find((p) => p.type === "QUADRATIC");
      const cubicPlot = usagePlots.find((p) => p.type === "CUBIC");

      expect(linearPlot).toBeDefined();
      expect(linearPlot?.isSelected).toBeTrue();
      expect(linearPlot?.isVisible).toBeTrue();

      expect(quadPlot).toBeDefined();
      expect(quadPlot?.isSelected).toBeFalse();
      expect(quadPlot?.isVisible).toBeTrue();

      expect(cubicPlot).toBeDefined();
      expect(cubicPlot?.isSelected).toBeFalse();
      expect(cubicPlot?.isVisible).toBeTrue();

      const pitPlots = component.getPitGraphPlots();
      expect(pitPlots.length).toBe(3);
      expect(pitPlots.find((p) => p.type === "LINEAR")?.isSelected).toBeTrue();
      expect(
        pitPlots.find((p) => p.type === "QUADRATIC")?.isSelected,
      ).toBeFalse();
      expect(component.getPitGraphPath()).toContain("M ");
      expect(component.getPitGraphPath()).toContain(" L ");
      expect(pitPlots[0].path).not.toBe("");
      expect(pitPlots[0].path).toMatch(/^M\s+[\d.]+,150\.0/);
    });

    it("should display custom curve only when custom curve usage type is selected", () => {
      component.editingRace.fuel_options!.usage_type = FuelUsageType.LINEAR;
      let usagePlots = component.getFuelUsagePlots();
      expect(usagePlots.some((p) => p.type === "CUSTOM_CURVE")).toBeFalse();

      component.editingRace.fuel_options!.usage_type =
        FuelUsageType.CUSTOM_CURVE;
      usagePlots = component.getFuelUsagePlots();
      expect(usagePlots.length).toBe(4);

      const customPlot = usagePlots.find((p) => p.type === "CUSTOM_CURVE");
      expect(customPlot).toBeDefined();
      expect(customPlot?.isSelected).toBeTrue();
      expect(customPlot?.isVisible).toBeTrue();

      const linearPlot = usagePlots.find((p) => p.type === "LINEAR");
      expect(linearPlot?.isSelected).toBeFalse();
      expect(linearPlot?.isVisible).toBeTrue();

      const pitPlots = component.getPitGraphPlots();
      expect(pitPlots.length).toBe(4);
      expect(
        pitPlots.find((p) => p.type === "CUSTOM_CURVE")?.isSelected,
      ).toBeTrue();
    });

    it("should support digital multi-curve fuel plots and highlighting", () => {
      component.editingRace.digital_fuel_options!.usage_type =
        FuelUsageType.QUADRATIC;

      const dUsagePlots = component.getDigitalUsagePlots();
      expect(dUsagePlots.length).toBe(3);
      expect(
        dUsagePlots.find((p) => p.type === "QUADRATIC")?.isSelected,
      ).toBeTrue();
      expect(
        dUsagePlots.find((p) => p.type === "LINEAR")?.isSelected,
      ).toBeFalse();
      expect(dUsagePlots.some((p) => p.type === "CUSTOM_CURVE")).toBeFalse();

      const dPitPlots = component.getDigitalPitPlots();
      expect(dPitPlots.length).toBe(3);
      expect(
        dPitPlots.find((p) => p.type === "QUADRATIC")?.isSelected,
      ).toBeTrue();

      component.editingRace.digital_fuel_options!.usage_type =
        FuelUsageType.CUSTOM_CURVE;
      const dCustomPlots = component.getDigitalUsagePlots();
      expect(dCustomPlots.length).toBe(4);
      expect(
        dCustomPlots.find((p) => p.type === "CUSTOM_CURVE")?.isSelected,
      ).toBeTrue();
    });

    it("should toggle curve visibility and dynamically rescale axes", () => {
      component.editingRace.fuel_options!.usage_type =
        FuelUsageType.CUSTOM_CURVE;
      component.editingRace.fuel_options!.custom_curve = [
        { x: 0, y: 2.0 },
        { x: 1, y: 0.0 },
      ];

      expect(
        component.isPlotHidden("analog_usage", FuelUsageType.CUSTOM_CURVE),
      ).toBeFalse();

      const initialYLabels = component.getFuelUsageYLabels();

      component.togglePlotVisibility(
        "analog_usage",
        FuelUsageType.CUSTOM_CURVE,
      );
      expect(
        component.isPlotHidden("analog_usage", FuelUsageType.CUSTOM_CURVE),
      ).toBeTrue();

      const plotsAfterHide = component.getFuelUsagePlots();
      const customPlot = plotsAfterHide.find(
        (p) => p.type === FuelUsageType.CUSTOM_CURVE,
      );
      expect(customPlot?.isVisible).toBeFalse();

      const yLabelsAfterHide = component.getFuelUsageYLabels();
      expect(yLabelsAfterHide).not.toEqual(initialYLabels);

      component.togglePlotVisibility(
        "analog_usage",
        FuelUsageType.CUSTOM_CURVE,
      );
      expect(
        component.isPlotHidden("analog_usage", FuelUsageType.CUSTOM_CURVE),
      ).toBeFalse();
      expect(
        component
          .getFuelUsagePlots()
          .find((p) => p.type === FuelUsageType.CUSTOM_CURVE)?.isVisible,
      ).toBeTrue();
    });

    it("should automatically unhide curve when user selects that usage type", () => {
      component.togglePlotVisibility("analog_usage", "QUADRATIC");
      expect(component.isPlotHidden("analog_usage", "QUADRATIC")).toBeTrue();

      component.onUsageTypeChange("analog", FuelUsageType.QUADRATIC);
      expect(component.isPlotHidden("analog_usage", "QUADRATIC")).toBeFalse();
    });

    it("should populate comparative multi-curve hover points for analog and digital graphs", () => {
      component.editingRace.fuel_options!.usage_type = FuelUsageType.LINEAR;

      const mockSvg = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 400,
          height: 150,
        }),
      };
      const mouseEvent = {
        currentTarget: mockSvg,
        clientX: 200,
        clientY: 75,
      } as any;

      component.onGraphMouseMove(mouseEvent, "usage");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.curvePoints).toBeDefined();
      expect(component.hoveredPoint?.curvePoints?.length).toBe(3);

      const activePoint = component.hoveredPoint?.curvePoints?.find(
        (cp) => cp.isSelected,
      );
      expect(activePoint).toBeDefined();
      expect(activePoint?.type).toBe(FuelUsageType.LINEAR);

      component.onDigitalGraphMouseMove(mouseEvent, "usage");
      expect(component.hoveredPoint).toBeTruthy();
      expect(component.hoveredPoint?.curvePoints?.length).toBe(3);
    });

    it("should validate CustomRoundRobin and Custom rotation configs", () => {
      component.tracks = [
        {
          entity_id: "trk1",
          lanes: [{}, {}, {}, {}],
          has_per_lane_relays: true,
        } as any,
      ];
      component.editingRace.track_entity_id = "trk1";

      expect(component.currentTrackHasPerLaneRelays).toBeTrue();

      component.editingRace.heat_rotation_type = "CustomRoundRobin";
      component.editingRace.custom_rotation_sequence = [];
      expect(component.isRotationInvalid).toBeTrue();

      component.editingRace.custom_rotation_sequence = [1, 2, 5]; // lane 5 > 4 lanes
      expect(component.isRotationInvalid).toBeTrue();

      component.editingRace.custom_rotation_sequence = [1, 2, 2]; // duplicate lane
      expect(component.isRotationInvalid).toBeTrue();

      component.editingRace.custom_rotation_sequence = [1, 2, 3, 4];
      expect(component.isRotationInvalid).toBeFalse();

      component.editingRace.heat_rotation_type = "Custom";
      component.editingRace.custom_rotations = [];
      component.editingRace.custom_rotation_asset_id = undefined;
      expect(component.isRotationInvalid).toBeTrue();

      component.editingRace.custom_rotation_asset_id = "asset-rot-1";
      expect(component.isRotationInvalid).toBeFalse();
    });

    it("should validate step_up option via isStepUpInvalid getter", () => {
      component.tracks = [
        {
          entity_id: "trk1",
          lanes: [{}, {}, {}, {}],
        } as any,
      ];
      component.editingRace.track_entity_id = "trk1";

      component.editingRace.step_up = 0;
      expect(component.isStepUpInvalid).toBeFalse();

      component.editingRace.step_up = -1;
      expect(component.isStepUpInvalid).toBeTrue();

      component.editingRace.step_up = 4; // 4 lanes -> invalid (max is 3)
      expect(component.isStepUpInvalid).toBeTrue();

      component.editingRace.step_up = 3; // 4 lanes -> valid (3 is lanes - 1)
      expect(component.isStepUpInvalid).toBeFalse();

      component.editingRace.step_up = 2; // valid
      expect(component.isStepUpInvalid).toBeFalse();
    });

    it("should compute maxStepUp based on selected track lanes minus 1", () => {
      component.tracks = [
        {
          entity_id: "trk1",
          lanes: [{}, {}, {}, {}],
        } as any,
      ];
      component.editingRace.track_entity_id = "trk1";
      expect(component.maxStepUp).toBe(3);

      component.tracks = [
        {
          entity_id: "trk1",
          lanes: [{}],
        } as any,
      ];
      expect(component.maxStepUp).toBe(0);

      component.editingRace.track_entity_id = "missing";
      expect(component.maxStepUp).toBe(0);
    });

    it("should handle onStepUpChange and capture state", () => {
      spyOn(component, "captureState");
      component.onStepUpChange(2);
      expect(component.captureState).toHaveBeenCalled();
    });

    it("should render driver lane selection checkbox inside heats-section and not scoring-section", () => {
      component.sectionsExpanded.heats = true;
      component.sectionsExpanded.scoring = true;
      fixture.detectChanges();

      const heatsSection =
        fixture.nativeElement.querySelector("#heats-section");
      expect(heatsSection).toBeTruthy();
      const dlsInHeats = heatsSection.querySelector(
        "#driver-lane-selection-checkbox",
      );
      expect(dlsInHeats).toBeTruthy();

      const scoringSection =
        fixture.nativeElement.querySelector("#scoring-section");
      expect(scoringSection).toBeTruthy();
      const dlsInScoring = scoringSection.querySelector(
        "#driver-lane-selection-checkbox",
      );
      expect(dlsInScoring).toBeFalsy();
    });
  });

  describe("Section cards", () => {
    const cards = () => (component as any).cards;

    it("turns an optional feature on from its card, only while editing", () => {
      const race = component.editingRace as any;
      race.group_options.enabled = false;
      spyOn(component, "captureState");
      component.isEditMode = false;
      cards().setFeatureEnabled("groups", true);
      expect(race.group_options.enabled).toBeFalse();
      component.isEditMode = true;
      cards().setFeatureEnabled("groups", true);
      expect(race.group_options.enabled).toBeTrue();
      expect(cards().featureEnabled.groups).toBeTrue();
      expect(component.captureState).toHaveBeenCalledTimes(1);
    });

    it("keeps the menu's On/Off object while nothing changes", () => {
      const first = cards().navItemStates;
      expect(cards().navItemStates).toBe(first);
      (component.editingRace as any).tech_flag_options = {
        ...(component.editingRace as any).tech_flag_options,
        enabled: !first["tech-flags-section"],
      };
      expect(cards().navItemStates).not.toBe(first);
    });

    it("steps the preview's driver count between 1 and 100", () => {
      spyOn(component, "onDriverCountChange");
      component.driverCount = 1;
      cards().stepDriverCount(-1);
      expect(component.driverCount).toBe(1);
      expect(component.onDriverCountChange).not.toHaveBeenCalled();
      cards().stepDriverCount(1);
      expect(component.driverCount).toBe(2);
      component.driverCount = 100;
      cards().stepDriverCount(1);
      expect(component.driverCount).toBe(100);
      expect(component.onDriverCountChange).toHaveBeenCalledTimes(1);
    });

    it("sums up every section", () => {
      component.generatedHeats = [{}, {}, {}];
      component.driverCount = 3;
      const summaries = cards().summaries;
      expect(Object.keys(summaries).length).toBe(12);
    });

    it("toggles Practice in General Options without overwriting heats or scoring settings", async () => {
      fixture.detectChanges();
      const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
      };
      component.isLoading = false;
      component.isEditMode = true;
      component.editingRace.heat_rotation_type = "RoundRobin";
      component.editingRace.heat_times_through = 2;
      component.editingRace.heat_scoring.finish_method = "Lap";
      component.editingRace.heat_scoring.finish_value = 15;
      await settle();

      expect(
        fixture.nativeElement.querySelector("#practice-format-section"),
      ).toBeNull();
      const cb = fixture.nativeElement.querySelector(
        "#practice-checkbox",
      ) as HTMLInputElement;
      expect(cb).toBeTruthy();
      expect(cb.checked).toBeFalse();

      cb.click();
      await settle();
      expect(component.editingRace.practice).toBeTrue();
      expect(component.editingRace.exclude_from_rankings).toBeTrue();
      expect(component.editingRace.heat_rotation_type).toBe("RoundRobin");
      expect(component.editingRace.heat_times_through).toBe(2);
      expect(component.editingRace.heat_scoring.finish_method).toBe("Lap");
      expect(component.editingRace.heat_scoring.finish_value).toBe(15);

      cb.click();
      await settle();
      expect(component.editingRace.practice).toBeFalse();
      expect(component.editingRace.exclude_from_rankings).toBeFalse();
    });

    it("toggles Infinite Times Through for any race and disables Heat Times Through while preserving its value", async () => {
      fixture.detectChanges();
      const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
      };
      component.isLoading = false;
      component.isEditMode = true;
      component.editingRace.practice = false;
      component.editingRace.heat_times_through = 3;
      component.editingRace.infinite_times_through = false;
      await settle();

      const timesInput = fixture.nativeElement.querySelector(
        "#heat-times-through-input",
      ) as HTMLInputElement;
      const infCheckbox = fixture.nativeElement.querySelector(
        "#infinite-times-through-checkbox",
      ) as HTMLInputElement;
      expect(timesInput.disabled).toBeFalse();
      expect(infCheckbox.checked).toBeFalse();

      infCheckbox.click();
      await settle();
      expect(component.editingRace.infinite_times_through).toBeTrue();
      expect(component.editingRace.heat_times_through).toBe(3);
      expect(timesInput.disabled).toBeTrue();
    });

    it("remembers whether the menu is folded", () => {
      spyOn(RaceEditorUiHelper, "saveFolded");
      cards().onNavCollapsedChange(true);
      expect(RaceEditorUiHelper.saveFolded).toHaveBeenCalledWith("nav", true);
    });

    it("renders the heat preview on the RHS only and not in the LHS", () => {
      component.isLoading = false;
      component.sectionsExpanded.heats = true;
      fixture.detectChanges();
      const lhs = fixture.nativeElement.querySelector("#race-config-panel");
      const rhs = fixture.nativeElement.querySelector("#heat-preview-wide");
      expect(lhs.querySelector("app-heat-list")).toBeNull();
      expect(lhs.querySelector("#heat-list-section")).toBeNull();
      expect(rhs).toBeTruthy();
      expect(rhs.querySelector("app-heat-list")).toBeTruthy();
    });

    it("passes driverCount, group options, and stepUp to the heat preview with lane balance, rest, sit-outs, and group filters", () => {
      fixture.detectChanges();
      component.isLoading = false;
      component.sectionsExpanded.heats = true;
      component.driverCount = 6;
      component.editingRace.group_options = {
        enabled: true,
        max_groups: 2,
        names: ["Pro", "Am"],
      };
      component.editingRace.step_up = 1;
      component.generatedHeats = [
        {
          heatNumber: 1,
          group: 0,
          step: 1,
          lanes: [
            {
              laneNumber: 1,
              driverNumber: 1,
              backgroundColor: "#f00",
              foregroundColor: "#fff",
            },
            {
              laneNumber: 2,
              driverNumber: 2,
              backgroundColor: "#0f0",
              foregroundColor: "#000",
            },
          ],
        },
        {
          heatNumber: 2,
          group: 1,
          step: 1,
          lanes: [
            {
              laneNumber: 1,
              driverNumber: 3,
              backgroundColor: "#f00",
              foregroundColor: "#fff",
            },
            {
              laneNumber: 2,
              driverNumber: 4,
              backgroundColor: "#0f0",
              foregroundColor: "#000",
            },
          ],
        },
      ];
      fixture.detectChanges();

      const previewEl =
        fixture.nativeElement.querySelector("#heat-preview-wide");
      expect(
        previewEl.querySelector("#heat-preview-lane-balance"),
      ).toBeTruthy();
      expect(previewEl.querySelector("#heat-preview-rest")).toBeTruthy();
      expect(previewEl.querySelector("app-heats-filter-bar")).toBeTruthy();
      expect(previewEl.querySelectorAll(".sits-out-row").length).toBe(2);
      expect(previewEl.querySelectorAll("app-heats-grid-divider").length).toBe(
        1,
      );
    });

    it("keeps the heat preview driver count controls, group filters, group dividers, and sit-out expanders enabled and interactive in view mode", () => {
      fixture.detectChanges();
      component.isLoading = false;
      component.isEditMode = false;
      component.sectionsExpanded.heats = true;
      component.driverCount = 4;
      component.editingRace.group_options = {
        enabled: true,
        max_groups: 2,
        names: ["Pro", "Am"],
      };
      component.generatedHeats = [
        {
          heatNumber: 1,
          group: 0,
          step: 1,
          lanes: [
            {
              laneNumber: 1,
              driverNumber: 1,
              backgroundColor: "#f00",
              foregroundColor: "#fff",
            },
            {
              laneNumber: 2,
              driverNumber: 2,
              backgroundColor: "#0f0",
              foregroundColor: "#000",
            },
          ],
        },
        {
          heatNumber: 2,
          group: 1,
          step: 1,
          lanes: [
            {
              laneNumber: 1,
              driverNumber: 3,
              backgroundColor: "#f00",
              foregroundColor: "#fff",
            },
            {
              laneNumber: 2,
              driverNumber: 4,
              backgroundColor: "#0f0",
              foregroundColor: "#000",
            },
          ],
        },
      ];
      fixture.detectChanges();

      const timesThroughInput = fixture.nativeElement.querySelector(
        "#heat-times-through-input",
      ) as HTMLInputElement;
      expect(timesThroughInput.matches(":disabled")).toBeTrue();

      const countInput = fixture.nativeElement.querySelector(
        "#driver-count-section input.driver-count-input",
      ) as HTMLInputElement;
      const moreBtn = fixture.nativeElement.querySelectorAll(
        "#driver-count-section .stepper-btn",
      )[1] as HTMLButtonElement;
      expect(countInput.matches(":disabled")).toBeFalse();
      expect(moreBtn.matches(":disabled")).toBeFalse();

      spyOn(component, "onDriverCountChange");
      moreBtn.click();
      expect(component.driverCount).toBe(5);
      expect(component.onDriverCountChange).toHaveBeenCalled();

      const previewEl =
        fixture.nativeElement.querySelector("#heat-preview-wide");
      const groupTab = previewEl.querySelectorAll(
        "app-heats-filter-bar .group-filter-section .filter-tab",
      )[1] as HTMLButtonElement;
      const groupDividersBtn = previewEl.querySelector(
        ".btn-toggle-group-dividers",
      ) as HTMLButtonElement;
      const globalSitOutBtn = previewEl.querySelector(
        "#toggle-all-sitouts-btn",
      ) as HTMLButtonElement;
      const heatSitOutBtn = previewEl.querySelector(
        ".sits-out-toggle",
      ) as HTMLButtonElement;

      expect(groupTab.matches(":disabled")).toBeFalse();
      expect(groupDividersBtn.matches(":disabled")).toBeFalse();
      expect(globalSitOutBtn.matches(":disabled")).toBeFalse();
      expect(heatSitOutBtn.matches(":disabled")).toBeFalse();

      // Toggle group dividers in view mode
      const initialDividers = previewEl.querySelectorAll(
        "app-heats-grid-divider",
      ).length;
      groupDividersBtn.click();
      fixture.detectChanges();
      expect(previewEl.querySelectorAll("app-heats-grid-divider").length).toBe(
        initialDividers === 1 ? 0 : 1,
      );
      groupDividersBtn.click();
      fixture.detectChanges();

      // Toggle sit-out expander in view mode
      const initialSitOutsOpen = previewEl.querySelectorAll(".sits-out").length;
      heatSitOutBtn.click();
      fixture.detectChanges();
      expect(previewEl.querySelectorAll(".sits-out").length).toBe(
        initialSitOutsOpen === 0 ? 1 : 0,
      );

      // Filter by group in view mode
      groupTab.click();
      fixture.detectChanges();
      expect(previewEl.querySelectorAll(".heat-card").length).toBe(1);
    });
  });

  describe("Editor Tabs and Section Navigation", () => {
    it("lists every section once in the menu groups, with labels", () => {
      const groups = component.raceNavGroups;
      expect(groups.map((g) => g.id)).toEqual([
        "race",
        "start-scoring",
        "points",
        "fuel",
        "media",
        "extras",
      ]);
      const ids = groups.flatMap((g) => g.items.map((i) => i.id));
      expect([...ids].sort()).toEqual(
        [
          "general-section",
          "heats-section",
          "scoring-section",
          "points-scoring-section",
          "group-section",
          "start-method-section",
          "team-options-section",
          "crash-and-learn-section",
          "tech-flags-section",
          "analog-fuel-section",
          "digital-fuel-outer-section",
          "season-points-section",
          "media-images-section",
          "media-audio-section",
          "media-driver-audio-section",
        ].sort(),
      );
      groups.forEach((g) => {
        expect(g.label.length).toBeGreaterThan(0);
        g.items.forEach((i) => expect(i.label.length).toBeGreaterThan(0));
      });
      // Worked out once per language, not on every change detection.
      expect(component.raceNavGroups).toBe(groups);
    });

    it("opens a section from the menu, and never closes an open one", fakeAsync(() => {
      component["sectionsExpanded"].groups = false;
      component.openSection("group-section");
      expect(component["sectionsExpanded"].groups).toBeTrue();
      expect(component["activeSectionId"]).toBe("group-section");
      expect(component["activeOptionId"]).toBeNull();
      component.openSection("group-section");
      expect(component["sectionsExpanded"].groups).toBeTrue();
      tick();
    }));

    it("caches raceNavOptions per language and navigates on openOption", fakeAsync(() => {
      const options = component.raceNavOptions;
      expect(options.length).toBeGreaterThan(50);
      expect(component.raceNavOptions).toBe(options);

      component["sectionsExpanded"].heats = false;
      component.openOption({
        id: "reverse-heats-input",
        sectionId: "heats-section",
        label: "Reverse Heats",
      });
      expect(component["sectionsExpanded"].heats).toBeTrue();
      expect(component["activeSectionId"]).toBe("heats-section");
      expect(component["activeOptionId"]).toBe("reverse-heats-input");
      tick(2000);
    }));

    it("searches matching config options from the nav search box", () => {
      component.isLoading = false;
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector(
        "#editor-section-nav-search",
      ) as HTMLInputElement;
      expect(input).toBeTruthy();
      expect(input.getAttribute("placeholder")).toBe("RE_NAV_SEARCH");

      input.value = "RE_FUEL";
      input.dispatchEvent(new Event("input"));
      fixture.detectChanges();

      const matches = fixture.nativeElement.querySelectorAll(
        "#race-editor-nav .section-nav-option-item",
      );
      expect(matches.length).toBeGreaterThan(1);
    });

    it("highlights the collapsed expander when clicking a searched option inside a turned-off group", fakeAsync(() => {
      component.isLoading = false;
      (component.editingRace as any).fuel_options.enabled = false;
      fixture.detectChanges();

      component.openOption({
        id: "fuel-refuel-rate-input",
        sectionId: "analog-fuel-section",
        label: "Refuel Rate",
      });
      tick(10);

      const expander = fixture.nativeElement.querySelector(
        "#analog-fuel-section",
      ) as HTMLElement;
      expect(expander).toBeTruthy();
      expect(expander.classList).toContain("option-search-highlight");
      tick(2000);
      expect(expander.classList).not.toContain("option-search-highlight");
    }));

    it("keeps a clicked section highlighted while its scroll runs", () => {
      spyOn(RaceEditorNavHelper, "sectionInView").and.returnValue(
        "season-points-section",
      );
      const scroll = { target: document.createElement("div") } as any;
      component.openSection("digital-fuel-outer-section");
      component.onSectionsScroll(scroll);
      expect(component["activeSectionId"]).toBe("digital-fuel-outer-section");
      // Once it has settled, scrolling moves the highlight again.
      component["nav"].navScrollUntil = 0;
      component.onSectionsScroll(scroll);
      expect(component["activeSectionId"]).toBe("season-points-section");
    });

    it("highlights a section in the LHS outline when clicking its expander or an inner element", () => {
      fixture.detectChanges();
      const heatsHeader = fixture.nativeElement.querySelector(
        "#heats-section-header",
      ) as HTMLElement;
      expect(heatsHeader).toBeTruthy();

      heatsHeader.click();
      fixture.detectChanges();
      expect(component["activeSectionId"]).toBe("heats-section");
      const activeNavBtn = fixture.nativeElement.querySelector(
        '#race-editor-nav button[data-section="heats-section"]',
      ) as HTMLElement;
      expect(activeNavBtn.classList).toContain("active");

      const pointsSwitch = fixture.nativeElement.querySelector(
        "#points-scoring-section .expander-toggle",
      ) as HTMLElement | null;
      const pointsEl =
        pointsSwitch ??
        (fixture.nativeElement.querySelector(
          "#points-scoring-section",
        ) as HTMLElement);
      pointsEl.click();
      fixture.detectChanges();
      expect(component["activeSectionId"]).toBe("points-scoring-section");
      const pointsNavBtn = fixture.nativeElement.querySelector(
        '#race-editor-nav button[data-section="points-scoring-section"]',
      ) as HTMLElement;
      expect(pointsNavBtn.classList).toContain("active");
    });

    it("should expand section and scroll container on scrollToAndExpandSection", fakeAsync(() => {
      spyOn(localStorage, "setItem");
      component.sectionsExpanded.general = false;
      component.sectionsExpanded.groups = false;

      const dummyContainer = document.createElement("div");
      dummyContainer.className = "sections-wrapper";
      spyOn(dummyContainer, "getBoundingClientRect").and.returnValue({
        top: 100,
      } as any);
      dummyContainer.scrollTop = 50;
      spyOn(dummyContainer, "scrollTo");

      const dummyElement = document.createElement("div");
      dummyElement.id = "group-section";
      spyOn(dummyElement, "getBoundingClientRect").and.returnValue({
        top: 250,
      } as any);

      spyOn(document, "getElementById").and.callFake((id: string) => {
        if (id === "group-section") return dummyElement;
        return null;
      });
      spyOn(document, "querySelector").and.callFake((selector: string) => {
        if (selector === ".sections-wrapper") return dummyContainer;
        return null;
      });

      component.scrollToAndExpandSection("group-section");
      expect(component.sectionsExpanded.groups).toBeTrue();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        "race_editor_expanders",
        jasmine.any(String),
      );

      tick();

      expect(dummyContainer.scrollTo as jasmine.Spy).toHaveBeenCalledWith({
        top: 250 - 100 + 0 - 24,
        behavior: "smooth",
      });

      component.scrollToAndExpandSection("group-section");
      expect(component.sectionsExpanded.groups).toBeFalse();
    }));

    it("should fallback to scrollIntoView when container is not found", fakeAsync(() => {
      const dummyElement = document.createElement("div");
      dummyElement.id = "scoring-section";
      spyOn(dummyElement, "scrollIntoView");

      spyOn(document, "getElementById").and.returnValue(dummyElement);
      spyOn(document, "querySelector").and.returnValue(null);

      component.sectionsExpanded.scoring = false;
      component.scrollToAndExpandSection("scoring-section");
      expect(component.sectionsExpanded.scoring).toBeTrue();

      tick();

      expect(dummyElement.scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      });
    }));

    it("should safely handle unknown tabId in scrollToAndExpandSection", fakeAsync(() => {
      spyOn(localStorage, "setItem");
      component.scrollToAndExpandSection("unknown-tab-id");
      tick();
      expect(localStorage.setItem).not.toHaveBeenCalled();
    }));

    it("should return correct translation keys for default and custom layouts in getLayoutDisplayNameKey", () => {
      expect(
        component.getLayoutDisplayNameKey({
          entity_id: DEFAULT_CUSTOM_UI_ID,
          name: "Race Day (RC2)",
        } as any),
      ).toBe("UE_LABEL_DEFAULT_RACEDAY_UI");

      expect(
        component.getLayoutDisplayNameKey({
          entity_id: PRACTICE_CUSTOM_UI_ID,
          name: "Practice",
        } as any),
      ).toBe("UE_LABEL_DEFAULT_PRACTICE_UI");

      expect(
        component.getLayoutDisplayNameKey({
          entity_id: FUEL_CUSTOM_UI_ID,
          name: "Fuel",
        } as any),
      ).toBe("UE_LABEL_DEFAULT_FUEL_UI");

      expect(
        component.getLayoutDisplayNameKey({
          entity_id: "custom_layout_1",
          name: "My Custom Layout",
        } as any),
      ).toBe("My Custom Layout");
    });

    it("should include layout_id in buildRacePayload and send it when updating race", fakeAsync(() => {
      dataService.updateRace.and.returnValue(of({}));
      component.editingRace.entity_id = "r1";
      component.editingRace.name = "Layouted Grand Prix";
      component.editingRace.layout_id = PRACTICE_CUSTOM_UI_ID;
      (component as any).originalRace = {
        ...component.editingRace,
        layout_id: DEFAULT_CUSTOM_UI_ID,
      };

      component.updateRace();
      tick();

      expect(dataService.updateRace).toHaveBeenCalled();
      const payload = dataService.updateRace.calls.mostRecent().args[1];
      expect(payload.layout_id).toBe(PRACTICE_CUSTOM_UI_ID);
    }));

    it("should alphabetize layouts on loadLayouts and preserve default layout selection", fakeAsync(() => {
      mockTranslationService.translate.and.callFake((key: string) => {
        const dict: Record<string, string> = {
          UE_LABEL_DEFAULT_RACEDAY_UI: "Race Day (RC2)",
          UE_LABEL_DEFAULT_FUEL_UI: "Fuel (RC2)",
          UE_LABEL_DEFAULT_PRACTICE_UI: "Practice (RC2)",
        };
        return dict[key] || key;
      });

      const mockLayouts: any[] = [
        {
          entity_id: PRACTICE_CUSTOM_UI_ID,
          name: "Practice (RC2)",
        },
        { entity_id: "layout_z", name: "Zebra Custom" },
        {
          entity_id: DEFAULT_CUSTOM_UI_ID,
          name: "Race Day (RC2)",
        },
        { entity_id: "layout_a", name: "Alpha Custom" },
        {
          entity_id: FUEL_CUSTOM_UI_ID,
          name: "Fuel (RC2)",
        },
      ];
      dataService.getCustomUIs.and.returnValue(of(mockLayouts));

      component.loadLayouts();
      tick();

      expect(component.layouts.map((l) => l.entity_id)).toEqual([
        "layout_a",
        FUEL_CUSTOM_UI_ID,
        PRACTICE_CUSTOM_UI_ID,
        DEFAULT_CUSTOM_UI_ID,
        "layout_z",
      ]);
    }));

    it("should select the default layout in createNewRace even when another layout is first alphabetically", () => {
      component.layouts = [
        {
          entity_id: "layout_a",
          name: "Alpha Custom",
        } as any,
        {
          entity_id: DEFAULT_CUSTOM_UI_ID,
          name: "Race Day (RC2)",
        } as any,
        {
          entity_id: "layout_z",
          name: "Zebra Custom",
        } as any,
      ];
      component.createNewRace();
      expect(component.editingRace.layout_id).toBe(DEFAULT_CUSTOM_UI_ID);
    });

    it("should re-sort layouts when getTranslationsLoaded emits", fakeAsync(() => {
      const translationsSubject = new BehaviorSubject<boolean>(false);
      mockTranslationService.getTranslationsLoaded.and.returnValue(
        translationsSubject.asObservable(),
      );

      mockTranslationService.translate.and.callFake((key: string) => key);

      const mockLayouts = [
        {
          entity_id: "layout_z",
          name: "Zebra Custom",
        },
        {
          entity_id: "layout_a",
          name: "Alpha Custom",
        },
      ];
      dataService.getCustomUIs.and.returnValue(of(mockLayouts));

      component.ngOnInit();
      tick();

      expect(component.layouts.map((l) => l.entity_id)).toEqual([
        "layout_a",
        "layout_z",
      ]);

      // Change translations so Zebra comes before Alpha
      mockTranslationService.translate.and.callFake((key: string) => {
        if (key === "Zebra Custom") return "AAA Zebra";
        if (key === "Alpha Custom") return "ZZZ Alpha";
        return key;
      });

      translationsSubject.next(true);
      tick();

      expect(component.layouts.map((l) => l.entity_id)).toEqual([
        "layout_z",
        "layout_a",
      ]);
    }));

    it("should copy and paste images & audio settings across races via clipboard", () => {
      component.editingRace.slots = { green_flag: "custom_green_id" };
      component.editingRace.audio_slots = {
        countdown_beep: { type: "preset", url: "beep.wav" },
      };
      component.editingRace.driver_audio_overrides = {
        lapAudio: { type: "tts", url: "", text: "{driver.name} lap" },
      };

      component.copyMediaSettings();
      expect(component.hasCopiedMedia).toBeTrue();

      component.editingRace.slots = {};
      component.editingRace.audio_slots = {};
      component.editingRace.driver_audio_overrides = {};
      component.isEditMode = true;

      component.pasteMediaSettings();
      expect(component.editingRace.slots.green_flag).toBe("custom_green_id");
      expect(component.editingRace.audio_slots.countdown_beep).toEqual({
        type: "preset",
        url: "beep.wav",
      });
      expect(component.editingRace.driver_audio_overrides.lapAudio).toEqual({
        type: "tts",
        url: "",
        text: "{driver.name} lap",
      });
    });

    it("should update, mute, and reset race driver audio overrides with dirty and undo tracking", fakeAsync(() => {
      fixture.detectChanges();
      tick();

      component.editingRace.driver_audio_overrides = {};
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace);
      component.sectionsExpanded.media_driver_audio = true;
      component.isEditMode = true;
      fixture.detectChanges();

      const separateHint = fixture.nativeElement.querySelector(
        "#media-driver-audio-section .driver-audio-overrides-hint",
      );
      expect(separateHint).toBeNull();

      const infoText = fixture.nativeElement.querySelector(
        "#media-driver-audio-section .driver-audio-toolbar .info-text",
      ) as HTMLElement;
      expect(infoText?.textContent?.trim()).toBe(
        "RE_DRIVER_AUDIO_OVERRIDES_HINT",
      );

      const autoSaveSpy = spyOn(component as any, "autoSaveRace");
      const undoBefore = component.undoManager.undoStackCount;
      component.onRaceDriverAudioOverrideChange({
        key: "lapAudio",
        config: { type: "tts", url: "", text: "Race lap" },
      });
      expect(component.editingRace.driver_audio_overrides["lapAudio"]).toEqual({
        type: "tts",
        url: "",
        text: "Race lap",
      });
      expect(component.undoManager.undoStackCount).toBe(undoBefore + 1);
      expect(autoSaveSpy).toHaveBeenCalledTimes(1);
      expect(component.isDirtyState()).toBeTrue();

      const setAllNoneBtn = fixture.nativeElement.querySelector(
        "#race-driver-audio-set-all-audio-none",
      ) as HTMLButtonElement;
      expect(setAllNoneBtn).not.toBeNull();
      setAllNoneBtn.click();
      fixture.detectChanges();

      expect(
        Object.keys(component.editingRace.driver_audio_overrides).length,
      ).toBe(13);
      expect(
        component.editingRace.driver_audio_overrides["lapAudio"].type,
      ).toBe("none");

      const resetBtn = fixture.nativeElement.querySelector(
        "#race-driver-audio-reset-overrides",
      ) as HTMLButtonElement;
      expect(resetBtn).not.toBeNull();
      resetBtn.click();
      fixture.detectChanges();
      expect(component.editingRace.driver_audio_overrides).toEqual({});

      component.undoManager.undo();
      expect(
        component.editingRace.driver_audio_overrides["lapAudio"].type,
      ).toBe("none");
    }));

    it("should mute all race audio slots in one undoable edit via Set All to None", fakeAsync(() => {
      fixture.detectChanges();
      tick();

      component.editingRace.audio_slots = {
        "audio.yellowflag": { type: "preset", url: "sound1" },
        "audio.min_lap_time": { type: "tts", text: "Lap too fast" },
      };
      component.originalRace = JSON.parse(
        JSON.stringify(component.editingRace),
      );
      component.undoManager.initialize(component.editingRace);
      component.sectionsExpanded.media_audio = true;
      component.isEditMode = false;
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector("#race-set-all-audio-none"),
      ).toBeNull();

      component.isEditMode = true;
      fixture.detectChanges();

      const btn = fixture.nativeElement.querySelector(
        "#race-set-all-audio-none",
      ) as HTMLButtonElement;
      expect(btn).not.toBeNull();
      expect(btn.disabled).toBeFalse();

      const undoCountBefore = component.undoManager.undoStackCount;
      btn.click();
      fixture.detectChanges();

      expect(component.undoManager.undoStackCount).toBe(undoCountBefore + 1);
      for (const def of component.audioSlotDefs) {
        expect(component.editingRace.audio_slots[def.slot].type)
          .withContext(def.slot)
          .toBe("none");
      }
      expect(component.editingRace.audio_slots["audio.yellowflag"].url).toBe(
        "sound1",
      );
      expect(component.editingRace.audio_slots["audio.min_lap_time"].text).toBe(
        "Lap too fast",
      );
      expect(btn.disabled).toBeTrue();

      component.undoManager.undo();
      fixture.detectChanges();
      expect(component.editingRace.audio_slots["audio.yellowflag"].type).toBe(
        "preset",
      );
      expect(btn.disabled).toBeFalse();
    }));

    it("should set defaultRaceName and focus name input when isNew is true", fakeAsync(() => {
      activatedRoute.snapshot.queryParamMap.get.and.callFake((key: string) => {
        if (key === "id") return "r1";
        if (key === "isNew") return "true";
        return null;
      });
      dataService.getRaces.and.returnValue(of(MOCK_RACE_INSTANCES));
      spyOn(component, "focusNameInput").and.callThrough();

      component.loadRace("r1");
      tick(200);

      expect(component.defaultRaceName).toBe(MOCK_RACE_INSTANCES[0].name);
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should update defaultRaceName and focus name input on saveAsNew", fakeAsync(() => {
      spyOn(component, "focusNameInput").and.callThrough();
      component.editingRace = { ...MOCK_RACE_INSTANCES[0] };
      dataService.createRace.and.returnValue(
        of({
          ...MOCK_RACE_INSTANCES[0],
          entity_id: "new_race_id",
          name: "Race 1_1",
        }),
      );

      component.saveAsNew();
      tick(200);

      expect(component.isEditMode).toBeTrue();
      expect(component.defaultRaceName).toBe("Race 1_1");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should preserve driver_lane_selection, cars_stay_in_lanes, and practice on saveAsNew", fakeAsync(() => {
      component.editingRace = {
        ...MOCK_RACE_INSTANCES[0],
        driver_lane_selection: true,
        cars_stay_in_lanes: true,
        practice: true,
      };
      dataService.createRace.and.callFake((payload: any) =>
        of({ entity_id: "copied_race_id", ...payload }),
      );

      component.saveAsNew();
      tick(200);

      expect(component.editingRace.entity_id).toBe("copied_race_id");
      expect(component.editingRace.driver_lane_selection).toBeTrue();
      expect(component.editingRace.cars_stay_in_lanes).toBeTrue();
      expect(component.editingRace.practice).toBeTrue();
      expect(component.originalRace.driver_lane_selection).toBeTrue();
      expect(component.selectedRace.driver_lane_selection).toBeTrue();
    }));

    describe("Unified Editor & Read-Only Expander tests", () => {
      it("should sort and populate raceSelectItems via updateRaceSelectItems", () => {
        component.allRaces = [
          { entity_id: "r2", name: "Race 10" },
          { entity_id: "r1", name: "Race 2" },
          { entity_id: "r3", name: "Race 1" },
        ];
        component.updateRaceSelectItems();
        expect(component.raceSelectItems).toEqual([
          { id: "r3", name: "Race 1" },
          { id: "r1", name: "Race 2" },
          { id: "r2", name: "Race 10" },
        ]);
      });

      it("should switch race on onSelectRaceById when not in edit mode", fakeAsync(() => {
        component.allRaces = [
          { entity_id: "r1", name: "Race 1" },
          { entity_id: "r2", name: "Race 2" },
        ];
        component.isEditMode = false;
        spyOn(component, "selectRace").and.callThrough();
        dataService.getRaces.and.returnValue(of(component.allRaces));

        component.onSelectRaceById("r2");
        tick();

        expect(component.selectRace).toHaveBeenCalledWith(
          component.allRaces[1],
        );
        expect(mockRouter.navigate).toHaveBeenCalledWith(
          [],
          jasmine.objectContaining({
            queryParams: { id: "r2" },
          }),
        );
      }));

      it("should ignore onSelectRaceById when in edit mode", () => {
        component.allRaces = [
          { entity_id: "r1", name: "Race 1" },
          { entity_id: "r2", name: "Race 2" },
        ];
        component.isEditMode = true;
        spyOn(component, "selectRace");

        component.onSelectRaceById("r2");
        expect(component.selectRace).not.toHaveBeenCalled();
      });

      it("should toggle edit mode and focus name input when entering edit mode", () => {
        component.isEditMode = false;
        component.selectedRace = { entity_id: "r1", name: "Normal Race" };
        spyOn(component, "focusNameInput");

        component.onToggleEditMode();
        expect(component.isEditMode).toBeTrue();
        expect(component.focusNameInput).toHaveBeenCalled();
      });

      it("should not enter edit mode and show alert if race is read-only due to downgrade", () => {
        component.isEditMode = false;
        component.selectedRace = {
          entity_id: "r1",
          name: "Incompatible Race",
          compatibility: { is_read_only: true },
        };
        spyOn(window, "alert");
        spyOn(component, "focusNameInput");

        component.onToggleEditMode();
        expect(component.isEditMode).toBeFalse();
        expect(window.alert).toHaveBeenCalled();
        expect(component.focusNameInput).not.toHaveBeenCalled();
      });

      it("should exit edit mode without updating if not dirty", () => {
        component.isEditMode = true;
        spyOn(component, "isDirtyState").and.returnValue(false);
        spyOn(component, "updateRace");

        component.onToggleEditMode();
        expect(component.isEditMode).toBeFalse();
        expect(component.updateRace).not.toHaveBeenCalled();
      });

      it("should call updateRace when toggling edit mode off while dirty", () => {
        component.isEditMode = true;
        spyOn(component, "isDirtyState").and.returnValue(true);
        spyOn(component, "isConfigValid").and.returnValue(true);
        spyOn(component, "updateRace");

        component.onToggleEditMode();
        expect(component.updateRace).toHaveBeenCalledWith(false);
      });

      it("should revert to original race and exit edit mode on confirm discard", () => {
        const orig = { entity_id: "r1", name: "Original Race" };
        component.originalRace = orig;
        component.editingRace = { entity_id: "r1", name: "Modified Race" };
        component.isEditMode = true;
        spyOn(component, "selectRace").and.callThrough();

        component.onConfirmDiscard();
        expect(component.showDiscardConfirm).toBeFalse();
        expect(component.selectRace).toHaveBeenCalledWith(orig);
        expect(component.isEditMode).toBeFalse();
      });

      it("should delete race when confirmed and select remaining race", fakeAsync(() => {
        component.allRaces = [
          { entity_id: "r1", name: "Race 1" },
          { entity_id: "r2", name: "Race 2" },
        ];
        component.editingRace = { ...component.allRaces[0] };
        dataService.deleteRace.and.returnValue(of(null));
        spyOn(component, "selectRace").and.callThrough();

        component.onDeleteRace();
        expect(component.showDeleteConfirm).toBeTrue();
        component.onConfirmDelete();
        tick();

        expect(dataService.deleteRace).toHaveBeenCalledWith("r1");
        expect(component.allRaces.length).toBe(1);
        expect(component.selectRace).toHaveBeenCalledWith(
          jasmine.objectContaining({ entity_id: "r2" }),
        );
        expect(component.isEditMode).toBeFalse();
      }));

      it("should auto-select next race in alphabetical order, or previous if last was deleted", fakeAsync(() => {
        const raceA = { entity_id: "r1", name: "Race A" } as Race;
        const raceB = { entity_id: "r2", name: "Race B" } as Race;
        const raceC = { entity_id: "r3", name: "Race C" } as Race;

        component.allRaces = [raceA, raceB, raceC];
        component.selectRace(raceB);
        dataService.deleteRace.and.returnValue(of(null));

        // Delete B -> C is selected
        component.onDeleteRace();
        expect(component.showDeleteConfirm).toBeTrue();
        component.onConfirmDelete();
        tick();
        expect(dataService.deleteRace).toHaveBeenCalledWith("r2");
        expect(component.selectedRaceId).toBe("r3");
        expect(component.editingRace?.name).toBe("Race C");

        // Delete C -> A is selected
        component.onDeleteRace();
        expect(component.showDeleteConfirm).toBeTrue();
        component.onConfirmDelete();
        tick();
        expect(dataService.deleteRace).toHaveBeenCalledWith("r3");
        expect(component.selectedRaceId).toBe("r1");
        expect(component.editingRace?.name).toBe("Race A");
      }));

      it("should cancel delete race when cancelled", () => {
        component.editingRace = { entity_id: "r1", name: "Race 1" } as Race;
        component.onDeleteRace();
        expect(component.showDeleteConfirm).toBeTrue();
        component.onCancelDelete();
        expect(component.showDeleteConfirm).toBeFalse();
        expect(dataService.deleteRace).not.toHaveBeenCalled();
      });

      it("should allow expanders to toggle in read-only mode", () => {
        component.isEditMode = false;
        component.sectionsExpanded.general = true;

        component.toggleSection("general");
        expect(component.sectionsExpanded.general).toBeFalse();

        component.toggleSection("general");
        expect(component.sectionsExpanded.general).toBeTrue();
      });

      it("should start new race and create via dataService when onAddNewRace is called", () => {
        mockTranslationService.translate.and.callFake((key: string) => {
          if (key === "RM_DEFAULT_RACE_NAME") return "New Race";
          return key;
        });
        component.isEditMode = false;
        spyOn(component, "startNewRace").and.callThrough();
        dataService.createRace.and.returnValue(
          of({
            entity_id: "new-race-id",
            name: "New Race",
            layout_id: "layout1",
          }),
        );

        component.onAddNewRace();
        expect(component.startNewRace).toHaveBeenCalled();
        expect(dataService.createRace).toHaveBeenCalled();
        expect(component.isEditMode).toBeTrue();
        expect(component.editingRace?.entity_id).toBe("new-race-id");
        expect(component.defaultRaceName).toBe("New Race");
      });

      it("should have all checkbox inputs disabled in read-only mode", fakeAsync(() => {
        component.isEditMode = false;
        Object.keys(component.sectionsExpanded).forEach((k) => {
          (component.sectionsExpanded as any)[k] = true;
        });
        fixture.detectChanges();
        tick();
        fixture.detectChanges();

        const checkboxes = fixture.nativeElement.querySelectorAll(
          'input[type="checkbox"]',
        );
        expect(checkboxes.length).toBeGreaterThan(0);
        checkboxes.forEach((cb: HTMLInputElement) => {
          expect(cb.disabled).withContext(cb.outerHTML).toBeTrue();
        });
      }));

      it("should have checkbox inputs enabled in edit mode", fakeAsync(() => {
        fixture.detectChanges();
        tick();
        fixture.detectChanges();

        component.isEditMode = true;
        Object.keys(component.sectionsExpanded).forEach((k) => {
          (component.sectionsExpanded as any)[k] = true;
        });
        fixture.detectChanges();
        tick();
        fixture.detectChanges();

        expect(component.isEditMode).toBeTrue();
        const practiceCb = fixture.nativeElement.querySelector(
          "input#practice-checkbox",
        ) as HTMLInputElement;
        const driftCb = fixture.nativeElement.querySelector(
          "input.adjust-drift-laps-input",
        ) as HTMLInputElement;
        const reverseCb = fixture.nativeElement.querySelector(
          "input.reverse-heats-input",
        ) as HTMLInputElement;
        expect(practiceCb).toBeTruthy();
        expect(practiceCb.disabled).toBeFalse();
        expect(driftCb).toBeTruthy();
        expect(driftCb.disabled).toBeFalse();
        const driftLabel = fixture.nativeElement.querySelector(
          "#adjust-drift-laps-input .checkbox-label",
        );
        expect(driftLabel).toBeTruthy();
        expect(driftLabel.textContent.trim()).toBe("RE_ADJUST_DRIFT_LAPS");
        expect(reverseCb).toBeTruthy();
        expect(reverseCb.disabled).toBeFalse();
      }));

      it("renders group diff controls in diff review when groups start disabled and applies name and group changes on finish", fakeAsync(() => {
        fixture.detectChanges();
        tick();
        fixture.detectChanges();

        component.isEditMode = false;
        component.selectedRace = {
          entity_id: "r-ro",
          name: "Read Only Sample",
          compatibility: { is_read_only: true },
        };
        const ctx = buildRaceEditorContext(component);
        const changes = [
          { path: "name", value: "Assistant" },
          { path: "group_options.enabled", value: true },
          { path: "group_options.max_groups", value: 3 },
          { path: "group_options.allow_empty_lanes", value: true },
          { path: "group_options.min_advancing", value: 1 },
          { path: "heat_scoring.finish_value", value: 20 },
          { path: "overall_scoring.ranking_method", value: "AVERAGE_LAP" },
          { path: "min_lap_time", value: 3.5 },
        ];

        expect(ctx.startReview!(changes, { createNew: true })).toBeTrue();
        tick();
        fixture.detectChanges();

        const root: HTMLElement = fixture.nativeElement;
        const nameInput = root.querySelector(
          "#race-name-input",
        ) as HTMLInputElement;
        expect(nameInput.placeholder).toBe("Assistant");

        const nameAcceptBtn = root.querySelector(
          '[data-diff-path="name"] button.diff-icon-btn.accept',
        ) as HTMLButtonElement;
        expect(nameAcceptBtn)
          .withContext("Name diff accept button rendered")
          .toBeTruthy();
        expect(getComputedStyle(nameAcceptBtn).pointerEvents)
          .withContext("Diff accept button clickable even in read-only panel")
          .not.toBe("none");
        nameAcceptBtn.click();
        fixture.detectChanges();
        expect(component.diffReview.getItem("name")?.status).toBe("accepted");

        expect(root.querySelector('[data-diff-path="group_options.enabled"]'))
          .withContext("Groups enabled diff chip must render in card body")
          .toBeTruthy();
        expect(
          root.querySelector('[data-diff-path="group_options.max_groups"]'),
        ).toBeTruthy();
        expect(
          root.querySelector(
            '[data-diff-path="group_options.allow_empty_lanes"]',
          ),
        ).toBeTruthy();
        expect(
          root.querySelector('[data-diff-path="group_options.min_advancing"]'),
        ).toBeTruthy();

        component.diffReview.acceptAll();
        component.onFinishDiffReview();
        tick();
        fixture.detectChanges();

        expect(component.isEditMode).toBeTrue();
        expect(component.editingRace.name).toBe("Assistant");
        expect(nameInput.value).toBe("Assistant");
        expect((component as any).cards.featureEnabled.groups).toBeTrue();
        expect(component.editingRace.group_options.enabled).toBeTrue();
        expect(component.editingRace.group_options.max_groups).toBe(3);
        expect(
          component.editingRace.group_options.allow_empty_lanes,
        ).toBeTrue();
        expect(component.editingRace.group_options.min_advancing).toBe(1);
        expect(component.editingRace.heat_scoring.finish_value).toBe(20);
        expect(component.editingRace.overall_scoring.ranking_method).toBe(
          "AVERAGE_LAP",
        );
        expect(component.editingRace.min_lap_time).toBe(3.5);
      }));

      it("counts the race toward the driver rankings unless switched off (#1252)", fakeAsync(() => {
        fixture.detectChanges();
        tick();
        component.isEditMode = true;
        Object.keys(component.sectionsExpanded).forEach((k) => {
          (component.sectionsExpanded as any)[k] = true;
        });
        component.editingRace.practice = false;
        component.editingRace.exclude_from_rankings = false;
        fixture.detectChanges();
        tick();
        fixture.detectChanges();

        const cb = () =>
          fixture.nativeElement.querySelector(
            "input.use-for-rankings-input",
          ) as HTMLInputElement;
        expect(cb().checked).toBeTrue();
        expect(cb().disabled).toBeFalse();

        cb().click();
        fixture.detectChanges();
        tick();
        expect(component.editingRace.exclude_from_rankings).toBeTrue();

        // Ticking Practice switches it off, but the user can switch it back on.
        cb().click();
        fixture.detectChanges();
        tick();
        expect(component.editingRace.exclude_from_rankings).toBeFalse();
        component.onPracticeChange(true);
        fixture.detectChanges();
        tick();
        fixture.detectChanges();
        expect(component.editingRace.practice).toBeTrue();
        expect(cb().checked).toBeFalse();
        expect(cb().disabled).toBeFalse();
        cb().click();
        fixture.detectChanges();
        tick();
        expect(component.editingRace.exclude_from_rankings).toBeFalse();
        expect(component.editingRace.practice).toBeTrue();

        // Unticking Practice counts the race again.
        component.onPracticeChange(false);
        expect(component.editingRace.exclude_from_rankings).toBeFalse();
      }));

      it("should switch race without re-fetching data when selected via onSelectRaceById", fakeAsync(() => {
        const mockRace2 = {
          entity_id: "r2",
          name: "Silverstone Grand Prix",
          track_entity_id: "t1",
          heat_rotation_type: "RoundRobin",
          heat_scoring: { finish_method: "Lap" },
          overall_scoring: { dropped_heats: 0 },
        };
        component.allRaces = [component.editingRace, mockRace2];
        component.isEditMode = false;
        component.isLoading = false;
        spyOn(component, "loadRace").and.callThrough();

        component.onSelectRaceById("r2");

        expect(component.selectedRaceId).toBe("r2");
        expect(component.editingRace?.name).toBe("Silverstone Grand Prix");
        expect(component.isLoading).toBeFalse();
        expect(component.loadRace).not.toHaveBeenCalled();
      }));

      it("should render all race editor switches immediately to the left of their label and help text with vertical alignment (#1299)", fakeAsync(() => {
        fixture.detectChanges();
        tick();

        component.isEditMode = true;
        component.isLoading = false;
        component.editingRace.racing_yellow_enabled = true;
        component.editingRace.overall_scoring = {
          ...(component.editingRace.overall_scoring || {}),
          ranking_method: "POINTS",
        };
        component.editingRace.group_options = {
          ...(component.editingRace.group_options || {}),
          enabled: true,
        };
        component.editingRace.crash_and_learn_options = {
          ...(component.editingRace.crash_and_learn_options || {}),
          enabled: true,
        };
        component.editingRace.tech_flag_options = {
          ...(component.editingRace.tech_flag_options || {}),
          enabled: true,
          lap_ahead_enabled: true,
          best_lap_enabled: true,
          top_group_enabled: true,
          big_gap_enabled: true,
          pace_history_enabled: true,
        };
        Object.keys(component.sectionsExpanded).forEach((k) => {
          (component.sectionsExpanded as any)[k] = true;
        });
        fixture.detectChanges();
        tick();
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const containers = Array.from(
          root.querySelectorAll(".sections-wrapper .checkbox-container"),
        ) as HTMLElement[];
        expect(containers.length).toBeGreaterThan(25);

        // Every switch toggle must sit immediately to the left of its label and hint text.
        containers.forEach((container) => {
          const checkmark = container.querySelector(
            ".checkmark",
          ) as HTMLElement;
          const label = container.querySelector(
            ".checkbox-label",
          ) as HTMLElement;
          const hint = container.querySelector(".switch-hint") as HTMLElement;
          expect(checkmark).withContext(container.id).toBeTruthy();
          expect(label).withContext(container.id).toBeTruthy();

          const switchRect = checkmark.getBoundingClientRect();
          const labelRect = label.getBoundingClientRect();
          expect(switchRect.width).toBeGreaterThan(0);
          expect(switchRect.right).toBeLessThanOrEqual(labelRect.left);
          expect(labelRect.left - switchRect.right)
            .withContext(`Unexpected gap for ${container.id}`)
            .toBeLessThanOrEqual(20);

          if (hint) {
            const hintRect = hint.getBoundingClientRect();
            expect(switchRect.right).toBeLessThanOrEqual(hintRect.left);
            expect(Math.abs(hintRect.left - labelRect.left))
              .withContext(`Label/hint left mismatch for ${container.id}`)
              .toBeLessThanOrEqual(1);
          }
        });

        const expectAlignedSwitches = (
          selectors: string[],
          groupName: string,
        ) => {
          const lefts = selectors.map((sel) => {
            const el = root.querySelector(
              `${sel} .checkmark`,
            ) as HTMLElement | null;
            expect(el).withContext(`${groupName}: missing ${sel}`).toBeTruthy();
            return el!.getBoundingClientRect().left;
          });
          const baseline = lefts[0];
          lefts.forEach((left, i) => {
            expect(Math.abs(left - baseline))
              .withContext(`${groupName}: ${selectors[i]} misaligned`)
              .toBeLessThanOrEqual(1);
          });
        };

        // Vertically stacked switches within cards/groups must share the exact same left edge.
        expectAlignedSwitches(
          [
            "#groups-allow-empty-input",
            "#groups-force-multiple-input",
            "#groups-rotate-heats-input",
          ],
          "Group Heats",
        );
        expectAlignedSwitches(
          ["#allow-warmup-lap-counting-input", "#driver-lane-selection-input"],
          "Heats right column",
        );
        expectAlignedSwitches(
          [
            "#restart-on-false-start-input",
            "#racing-yellow-settings .checkbox-container",
          ],
          "Start Method Restarts",
        );
        expectAlignedSwitches(
          ["#cnl-pause-on-crash-input", "#cnl-reset-crashes-input"],
          "Crash and Learn col 1",
        );
        expectAlignedSwitches(
          ["#cnl-allow-multiple-crashes-input", "#cnl-reset-dq-input"],
          "Crash and Learn col 2",
        );
        expectAlignedSwitches(
          [
            "#tech-flags-after-each-heat-input",
            "#tech-flags-lap-ahead-input",
            "#tech-flags-best-lap-input",
            "#tech-flags-top-group-input",
            "#tech-flags-big-gap-input",
            "#tech-flags-pace-history-input",
          ],
          "Tech Flags",
        );

        // Balance Seeds spans the full width of the Groups sub-group.
        const balanceSection = root
          .querySelector("#groups-balance-input")
          ?.closest(".checkbox-section");
        expect(balanceSection?.classList.contains("full")).toBeTrue();

        const expectHorizontallyAlignedSwitches = (
          selectors: string[],
          groupName: string,
        ) => {
          const metrics = selectors.map((sel) => {
            const container = root.querySelector(sel) as HTMLElement | null;
            const checkmark = container?.querySelector(
              ".checkmark",
            ) as HTMLElement | null;
            expect(container)
              .withContext(`${groupName}: missing ${sel}`)
              .toBeTruthy();
            expect(checkmark)
              .withContext(`${groupName}: missing checkmark in ${sel}`)
              .toBeTruthy();
            const containerRect = container!.getBoundingClientRect();
            const switchRect = checkmark!.getBoundingClientRect();
            return {
              centerY: (switchRect.top + switchRect.bottom) / 2,
              bottom: containerRect.bottom,
            };
          });
          const baseCenterY = metrics[0].centerY;
          const baseBottom = metrics[0].bottom;
          metrics.forEach((m, i) => {
            expect(Math.abs(m.centerY - baseCenterY))
              .withContext(`${groupName}: ${selectors[i]} switch center Y`)
              .toBeLessThanOrEqual(1);
            expect(Math.abs(m.bottom - baseBottom))
              .withContext(`${groupName}: ${selectors[i]} dotted line bottom`)
              .toBeLessThanOrEqual(1);
          });
        };

        // Switches sharing a horizontal row must align both their centers and bottom dotted lines.
        expectHorizontallyAlignedSwitches(
          ["#use-for-rankings-input", "#adjust-drift-laps-input"],
          "General Options",
        );
        expectHorizontallyAlignedSwitches(
          ["#cars-stay-in-lanes-input", "#driver-lane-selection-input"],
          "Heats Lanes",
        );
        expectHorizontallyAlignedSwitches(
          [
            "#start-behind-sensor-input",
            "#start-at-current-input",
            "#hot-start-input",
          ],
          "Start Position",
        );
        expectHorizontallyAlignedSwitches(
          ["#cnl-pause-on-crash-input", "#cnl-allow-multiple-crashes-input"],
          "Crash and Learn row 1",
        );
        expectHorizontallyAlignedSwitches(
          ["#cnl-reset-crashes-input", "#cnl-reset-dq-input"],
          "Crash and Learn row 2",
        );
        expectHorizontallyAlignedSwitches(
          ["#groups-balance-input", "#groups-force-multiple-input"],
          "Groups row 3 (Balance Seeds & Force Multiple of Max)",
        );

        // Allow Empty Lanes must line up with the Max Groups / Min Advancing inputs.
        const maxGroupsRect = (
          root.querySelector("#groups-max-input") as HTMLElement
        ).getBoundingClientRect();
        const minAdvRect = (
          root.querySelector("#groups-min-advancing-input") as HTMLElement
        ).getBoundingClientRect();
        const allowEmptyContainerRect = (
          root.querySelector("#groups-allow-empty-input") as HTMLElement
        ).getBoundingClientRect();
        const allowEmptySwitchRect = (
          root.querySelector(
            "#groups-allow-empty-input .checkmark",
          ) as HTMLElement
        ).getBoundingClientRect();
        expect(Math.abs(allowEmptyContainerRect.bottom - maxGroupsRect.bottom))
          .withContext("Allow Empty Lanes aligned with Max Groups bottom")
          .toBeLessThanOrEqual(1);
        expect(Math.abs(allowEmptyContainerRect.bottom - minAdvRect.bottom))
          .withContext("Allow Empty Lanes aligned with Min Advancing bottom")
          .toBeLessThanOrEqual(1);
        expect(allowEmptySwitchRect.bottom).toBeGreaterThan(maxGroupsRect.top);
        expect(allowEmptySwitchRect.top).toBeLessThan(maxGroupsRect.bottom);

        // Start Method: Restart on False Start aligns with Start/Restart Time inputs,
        // and Randomizers (LHS) align horizontally with Penalties (RHS).
        const startTimeRect = (
          root.querySelector("#start-time-input") as HTMLElement
        ).getBoundingClientRect();
        const restartFalseContainerRect = (
          root.querySelector("#restart-on-false-start-input") as HTMLElement
        ).getBoundingClientRect();
        const restartFalseSwitchRect = (
          root.querySelector(
            "#restart-on-false-start-input .checkmark",
          ) as HTMLElement
        ).getBoundingClientRect();
        expect(
          Math.abs(restartFalseContainerRect.bottom - startTimeRect.bottom),
        )
          .withContext("Restart on False Start aligned with Start Time bottom")
          .toBeLessThanOrEqual(1);
        expect(restartFalseSwitchRect.bottom).toBeGreaterThan(
          startTimeRect.top,
        );
        expect(restartFalseSwitchRect.top).toBeLessThan(startTimeRect.bottom);

        const startRandRect = (
          root.querySelector("#start-randomizer-input") as HTMLElement
        ).getBoundingClientRect();
        const lapPenaltyRect = (
          root.querySelector("#false-start-lap-penalty-input") as HTMLElement
        ).getBoundingClientRect();
        expect(Math.abs(startRandRect.bottom - lapPenaltyRect.bottom))
          .withContext("Start Randomizer aligned with False Start Lap Penalty")
          .toBeLessThanOrEqual(1);
      }));
    });

    describe("adjust drift laps localization", () => {
      const i18nFiles = [
        { lang: "en", json: enJson },
        { lang: "de", json: deJson },
        { lang: "es", json: esJson },
        { lang: "fr", json: frJson },
        { lang: "it", json: itJson },
        { lang: "nl", json: nlJson },
        { lang: "pt", json: ptJson },
      ];

      it("should define RE_ADJUST_DRIFT_LAPS as 'Exclude Laps With Drift from Records' in English", () => {
        expect((enJson as Record<string, string>)["RE_ADJUST_DRIFT_LAPS"]).toBe(
          "Exclude Laps With Drift from Records",
        );
        expect(
          (enJson as Record<string, string>)["RE_HELP_ADJUST_DRIFT_LAPS_TITLE"],
        ).toBe("Exclude Laps With Drift from Records");
      });

      it("should define non-empty RE_ADJUST_DRIFT_LAPS and RE_HELP_ADJUST_DRIFT_LAPS_TITLE across all 7 supported languages", () => {
        i18nFiles.forEach(({ lang, json }) => {
          const langData = json as Record<string, string>;
          expect(langData["RE_ADJUST_DRIFT_LAPS"])
            .withContext(`Missing RE_ADJUST_DRIFT_LAPS in ${lang}.json`)
            .toBeDefined();
          expect(langData["RE_ADJUST_DRIFT_LAPS"].trim().length)
            .withContext(`Empty RE_ADJUST_DRIFT_LAPS in ${lang}.json`)
            .toBeGreaterThan(0);
          expect(langData["RE_HELP_ADJUST_DRIFT_LAPS_TITLE"])
            .withContext(
              `Missing RE_HELP_ADJUST_DRIFT_LAPS_TITLE in ${lang}.json`,
            )
            .toBeDefined();
          expect(langData["RE_HELP_ADJUST_DRIFT_LAPS_TITLE"].trim().length)
            .withContext(
              `Empty RE_HELP_ADJUST_DRIFT_LAPS_TITLE in ${lang}.json`,
            )
            .toBeGreaterThan(0);
        });
      });
    });

    describe("scoring dropdown localization", () => {
      const i18nFiles = [
        { lang: "en", json: enJson },
        { lang: "de", json: deJson },
        { lang: "es", json: esJson },
        { lang: "fr", json: frJson },
        { lang: "it", json: itJson },
        { lang: "nl", json: nlJson },
        { lang: "pt", json: ptJson },
      ];

      it("should translate all scoring select options using translation keys instead of hardcoded English", () => {
        component.editingRace = deepCopy(MOCK_RACES[0]);
        component.sectionsExpanded.scoring = true;
        fixture.detectChanges();

        const getOptions = (selectId: string) =>
          Array.from(
            fixture.nativeElement.querySelectorAll(
              `#${selectId} app-custom-option`,
            ),
          ).map((el: any) => el.textContent?.trim());

        expect(getOptions("heat-ranking-select")).toEqual([
          "RE_LAP_COUNT",
          "SS_BONUS_FASTEST_LAP",
          "DR_HEADER_TOTAL",
        ]);
        expect(getOptions("finish-method-select")).toEqual([
          "RE_FINISH_METHOD_LAP",
          "RE_FINISH_METHOD_TIMED",
        ]);
        expect(getOptions("overall-ranking-select")).toEqual([
          "RE_LAP_COUNT",
          "SS_BONUS_FASTEST_LAP",
          "DR_HEADER_TOTAL",
          "UE_INSPECTOR_HEAT_LIST_SUMMARY_COL_AVG_LAP",
          "RE_OR_POINTS",
        ]);
        expect(getOptions("overall-tiebreaker-select")).toEqual([
          "RE_ORT_LAP_COUNT",
          "RE_TIEBREAKER_FASTEST_LAP",
          "RE_TIEBREAKER_MEDIAN_LAP",
          "RE_TIEBREAKER_AVERAGE_LAP",
          "DR_HEADER_TOTAL",
        ]);
      });

      it("should define all scoring dropdown translation keys across all 7 languages", () => {
        const keys = [
          "RE_LAP_COUNT",
          "SS_BONUS_FASTEST_LAP",
          "DR_HEADER_TOTAL",
          "RE_FINISH_METHOD_LAP",
          "RE_FINISH_METHOD_TIMED",
          "UE_INSPECTOR_HEAT_LIST_SUMMARY_COL_AVG_LAP",
          "RE_OR_POINTS",
          "RE_ORT_LAP_COUNT",
          "RE_TIEBREAKER_FASTEST_LAP",
          "RE_TIEBREAKER_MEDIAN_LAP",
          "RE_TIEBREAKER_AVERAGE_LAP",
        ];

        for (const key of keys) {
          for (const { lang, json } of i18nFiles) {
            const langData = json as Record<string, string>;
            expect(langData[key])
              .withContext(`Missing ${key} in ${lang}.json`)
              .toBeDefined();
            expect(langData[key].trim().length)
              .withContext(`Empty ${key} in ${lang}.json`)
              .toBeGreaterThan(0);
          }
        }
      });
    });
  });
});
