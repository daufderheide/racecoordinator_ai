import { DragDropModule } from "@angular/cdk/drag-drop";
import { Component, input, NO_ERRORS_SCHEMA, output } from "@angular/core";
import {
  ComponentFixture,
  discardPeriodicTasks,
  fakeAsync,
  flush,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, convertToParamMap, Router } from "@angular/router";
import { BehaviorSubject, of, throwError } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { Lane } from "@app/models/lane";
import { Settings } from "@app/models/settings";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ConnectionMonitorService } from "@app/services/connection-monitor.service";
import { HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import {
  MOCK_TRACK_INSTANCES,
  MOCK_TRACKS as _MOCK_TRACKS,
} from "@app/testing/data/tracks_data";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import {
  mockAnalyticsService,
  mockLoggerService,
  mockRouter,
  mockSettingsService,
  mockTranslationService,
  resetMocks,
} from "@app/testing/unit-test-mocks";

import { createTrackEditorDataServiceMock } from "./testing/track-editor_helper";

@Component({
  selector: "app-editor-title",
  standalone: true,
  template: "",
  imports: [FormsModule, DragDropModule],
})
class MockEditorTitleComponent {
  showItemNav = input(true);
  showExpandCollapse = input(false);
  allExpanded = input(false);
  expandCollapse = output<void>();
  titleKey = input<string>("");
  itemName = input<string | undefined>(undefined);
  items = input<{ id: string; name: string }[]>([]);
  selectedId = input<string | undefined>(undefined);
  isEditMode = input<boolean>(false);
  showEdit = input<boolean>(false);
  disabledEdit = input<boolean>(false);
  backRoute = input<string>("");
  backConfirm = input<boolean>(false);
  backQueryParams = input<any>({});
  backConfirmTitle = input<string>("");
  backConfirmMessage = input<string>("");
  undoManager = input<any>();
  showUndo = input<boolean>(true);
  showRedo = input<boolean>(true);
  showHelp = input<boolean>(true);
  showCopy = input<boolean>(false);
  disabledCopy = input<boolean>(false);
  copyDisabledTooltipKey = input<string>("");
  showAdd = input<boolean>(false);
  showDelete = input<boolean>(false);
  disabledDelete = input<boolean>(false);
  isSaving = input<boolean>(false);
  helpSteps = input<any[]>([]);
  helpTitle = input<string>("");
  helpRecordName = input<string | undefined>();
  help = output<void>();
  back = output<void>();
  copy = output<void>();
  add = output<void>();
  delete = output<void>();
  selectedIdChange = output<string>();
  edit = output<void>();
}

import { deepCopy } from "@app/utils/clone.utils";

import { NavigationService } from "../../services/navigation.service";
import { ArduinoEditorComponent } from "./arduino-editor/arduino-editor.component";
import { TrackEditorComponent } from "./track-editor.component";

describe("TrackEditorComponent", () => {
  let component: TrackEditorComponent;
  let fixture: ComponentFixture<TrackEditorComponent>;
  let dataService: any;
  let router: any;
  let _activatedRoute: any;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake((key: string) => key);

    const mockActivatedRoute = {
      queryParamMapSubject: new BehaviorSubject(
        convertToParamMap({ id: "t1" }),
      ),
      queryParamsSubject: new BehaviorSubject({ help: "false" }),

      snapshot: {
        get queryParamMap() {
          return (this as any)._parent.queryParamMapSubject.value;
        },
        get queryParams() {
          return (this as any)._parent.queryParamsSubject.value;
        },
        _parent: null as any,
      },

      queryParamMap: null as any,
      queryParams: null as any,

      setQueryParams(params: any) {
        const map = convertToParamMap(params);
        (this as any).queryParamMapSubject.next(map);
        (this as any).queryParamsSubject.next(params);
      },
    };

    const mockConnectionMonitor = jasmine.createSpyObj(
      "ConnectionMonitorService",
      ["startMonitoring", "stopMonitoring"],
      { connectionState$: of() },
    );

    const mockRaceConnectionService = jasmine.createSpyObj(
      "RaceConnectionService",
      ["connect", "disconnect"],
    );
    (mockActivatedRoute.snapshot as any)._parent = mockActivatedRoute;
    mockActivatedRoute.queryParamMap =
      mockActivatedRoute.queryParamMapSubject.asObservable();
    mockActivatedRoute.queryParams =
      mockActivatedRoute.queryParamsSubject.asObservable();

    await TestBed.configureTestingModule({
      imports: [
        FormsModule,
        DragDropModule,
        TrackEditorComponent,
        TranslatePipe,
        MockEditorTitleComponent,
      ],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: DataService, useValue: createTrackEditorDataServiceMock() },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        {
          provide: HelpService,
          useFactory: () => {
            const isVisible$ = new BehaviorSubject<boolean>(false);
            return {
              isVisible$,
              currentStep$: of(null),
              hasNext$: of(false),
              hasPrevious$: of(false),
              startGuide: jasmine
                .createSpy("startGuide")
                .and.callFake(() => isVisible$.next(true)),
            };
          },
        },
        { provide: AnalyticsService, useValue: mockAnalyticsService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: LoggerService, useValue: mockLoggerService },
        { provide: ConnectionMonitorService, useValue: mockConnectionMonitor },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TrackEditorComponent);
    component = fixture.componentInstance;
    dataService = TestBed.inject(DataService);
    router = TestBed.inject(Router);
    _activatedRoute = TestBed.inject(ActivatedRoute);

    component.editingTrack = JSON.parse(
      JSON.stringify(MOCK_TRACK_INSTANCES[0]),
    );
    Object.setPrototypeOf(component.editingTrack, Track.prototype);
    component.allTracks = deepCopy(MOCK_TRACK_INSTANCES).map((t: any) => {
      Object.setPrototypeOf(t, Track.prototype);
      return t;
    });
    fixture.detectChanges();
    component.isDirty = false;
    component.originalTrack = deepCopy((component as any).createSnapshot());
    component.undoManager.initialize((component as any).createSnapshot());
  });

  afterEach(() => {
    resetMocks();
    fixture.destroy();
    try {
      discardPeriodicTasks();
    } catch (e) {
      // Not in fakeAsync zone
    }
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should configure editor title with track selector and items", () => {
    component.selectedTrackId = "t1";
    component.updateTrackSelectItems();
    fixture.detectChanges();

    const editorTitle = fixture.debugElement.query(
      By.directive(EditorTitleComponent),
    );
    expect(editorTitle).toBeTruthy();
    expect(editorTitle.componentInstance.titleKey()).toBe("TE_TITLE");
    expect(editorTitle.componentInstance.selectedId()).toBe("t1");
    expect(component.trackSelectItems.length).toBeGreaterThan(0);
  });

  it("names the track in the title; the left side is the section menu only", () => {
    fixture.detectChanges();
    const title = fixture.debugElement.query(By.directive(EditorTitleComponent))
      .componentInstance as EditorTitleComponent;
    expect(title.itemName()).toBe(component.editingTrack?.name);
    expect(
      fixture.nativeElement.querySelector("#overview-back-btn"),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector("app-entity-overview"),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector("#track-saved-list")).toBeNull();
    expect(
      fixture.nativeElement.querySelector("app-editor-saved-list"),
    ).toBeNull();
  });

  it("should have password manager ignore attributes on track name input field", () => {
    const nameEl = fixture.nativeElement.querySelector("#track-name-input");
    expect(nameEl).toBeTruthy();
    expect(nameEl.getAttribute("data-dashlane-ignore")).toBe("true");
    expect(nameEl.getAttribute("data-dashlane-disabled-on-field")).toBe("true");
    expect(nameEl.getAttribute("data-1p-ignore")).toBe("true");
    expect(nameEl.getAttribute("data-lpignore")).toBe("true");
    expect(nameEl.getAttribute("data-bwignore")).toBe("true");
    expect(nameEl.getAttribute("data-form-type")).toBe("other");
    expect(nameEl.getAttribute("data-field-type")).toBe("other");
    expect(nameEl.getAttribute("autocomplete")).toBe("off");
  });

  it("should load track data for editing", () => {
    expect(component.trackName).toBe("Classic Circuit");
    expect(component.lanes.length).toBe(2);
    expect(component.editingTrack?.entity_id).toBe("t1");
  });

  it("should preserve trackmate_configs when cloning track for editing", () => {
    const track = MOCK_TRACK_INSTANCES[0]; // Assuming this has trackmate_configs or we can mock it
    const cloned = (component as any).cloneTrack({
      ...track,
      trackmate_configs: [{ commPort: "COM1", lapPinPitBehavior: 1 }],
    });
    expect(cloned.trackmate_configs).toEqual([
      { commPort: "COM1", lapPinPitBehavior: 1 },
    ]);
  });

  it("should load factory settings for a new track", fakeAsync(() => {
    // Setup for 'new' ID
    const route = TestBed.inject(ActivatedRoute) as any;
    route.setQueryParams({ id: "new" });

    // Re-run ngOnInit logic
    component.ngOnInit();
    tick();
    fixture.detectChanges();

    expect(dataService.getTrackFactorySettings).toHaveBeenCalled();
    expect(dataService.createTrack).toHaveBeenCalled();
    expect(component.trackName).toBe("TM_DEFAULT_TRACK_NAME");
    expect(component.lanes.length).toBe(4);
    expect(component.editingTrack?.entity_id).toBe("t-new-id");
  }));

  it("should handle lane management", () => {
    component.addLane();
    expect(component.lanes.length).toBe(3);
    expect(component.lanes[2].entity_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    component.removeLane(0);
    expect(component.lanes.length).toBe(2);
  });

  it("should update lane properties", () => {
    component.updateLaneBackgroundColor(0, "#00ff00");
    expect(component.lanes[0].background_color).toBe("#00ff00");

    component.updateLaneLength(0, 15);
    expect(component.lanes[0].length).toBe(15);
  });

  it("should update existing track", () => {
    component.trackName = "Updated Track";

    component.updateTrack();

    expect(dataService.updateTrack).toHaveBeenCalledWith(
      "t1",
      jasmine.any(Object),
    );
    expect(component.isSaving).toBeFalse();
  });

  it("should retain trackmate_configs after a successful track update", fakeAsync(() => {
    const mockTrackmateConfig = [
      { name: "TM1", commPort: "COM2", lapPinPitBehavior: 2 },
    ];
    dataService.updateTrack.and.returnValue(
      of({
        entity_id: "t1",
        name: "Updated Track",
        lanes: component.lanes,
        arduino_configs: component.arduinoConfigs,
        has_per_lane_relays: true,
        has_main_relay: false,
        trackmate_configs: mockTrackmateConfig,
      }),
    );

    component.trackmateConfigs = mockTrackmateConfig as any;
    component.trackName = "Updated Track";

    component.updateTrack();

    flush();
    fixture.detectChanges();

    expect(component.trackmateConfigs).toEqual(mockTrackmateConfig as any);
    expect(component.editingTrack?.trackmate_configs).toEqual(
      mockTrackmateConfig as any,
    );
    expect(component.editingTrack?.has_per_lane_relays).toBeTrue();
  }));

  it("should preserve bart_configs when cloning track for editing", () => {
    const track = MOCK_TRACK_INSTANCES[0];
    const mockBartConfig = [
      {
        name: "BART 1",
        deviceName: "BART_0001",
        numLanes: 4,
        minLapMs: 1000,
        lapPinPitBehavior: 0,
        lapPinBehaviors: [0, 1],
      },
    ];
    const cloned = (component as any).cloneTrack({
      ...track,
      bart_configs: mockBartConfig,
    });
    expect(cloned.bart_configs).toEqual(mockBartConfig as any);
  });

  it("should call initializeInterfaces when onBartConfigChange is called", () => {
    dataService.initializeInterface.calls.reset();
    component.onBartConfigChange();
    expect(dataService.initializeInterface).toHaveBeenCalled();
  });

  it("should retain bart_configs after a successful track update", fakeAsync(() => {
    const mockBartConfig = [
      {
        name: "BART 1",
        deviceName: "BART_0001",
        numLanes: 4,
        minLapMs: 1000,
        lapPinPitBehavior: 0,
        lapPinBehaviors: [0, 1],
      },
    ];
    dataService.updateTrack.and.returnValue(
      of({
        entity_id: "t1",
        name: "Updated Track",
        lanes: component.lanes,
        arduino_configs: component.arduinoConfigs,
        has_per_lane_relays: true,
        has_main_relay: false,
        bart_configs: mockBartConfig,
      }),
    );

    component.bartConfigs = mockBartConfig as any;
    component.trackName = "Updated Track";

    component.updateTrack();

    flush();
    fixture.detectChanges();

    expect(component.bartConfigs).toEqual(mockBartConfig as any);
    expect(component.editingTrack?.bart_configs).toEqual(mockBartConfig as any);
  }));

  it("should save as new track", () => {
    component.saveAsNew();

    expect(dataService.createTrack).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(["/track-editor"], {
      queryParams: { id: "t-new-id", from: null, returnUrl: null },
      replaceUrl: true,
    });
  });

  it("should navigate back to raceday-setup when onBack is called with no returnUrl", () => {
    component.onBack();
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
  });

  it("should set lastEditedId in NavigationService when loading track id", () => {
    const navService = TestBed.inject(NavigationService);
    spyOn(navService, "setLastEditedId");

    const route = TestBed.inject(ActivatedRoute) as any;
    route.setQueryParams({ id: "t2" });

    expect(navService.setLastEditedId).toHaveBeenCalledWith("track", "t2");
  });

  it("should propagate 'from' and 'returnUrl' when navigating back", () => {
    const route = TestBed.inject(ActivatedRoute) as any;
    spyOn(route.snapshot.queryParamMap, "get").and.callFake((key: string) => {
      if (key === "from") return "modify-heats";
      if (key === "returnUrl") return "/default-raceday";
      if (key === "id") return "t1";
      return null;
    });

    component.onBack();
    expect(router.navigateByUrl).toHaveBeenCalledWith("/default-raceday");
  });

  it("should stay on page and keep original ID when save as new fails", () => {
    dataService.createTrack.and.returnValue(
      throwError(() => ({ status: 409, error: "Conflict" })),
    );
    spyOn(window, "alert");

    const originalTrackId = component.editingTrack?.entity_id;
    component.saveAsNew();

    expect(dataService.createTrack).toHaveBeenCalled();
    expect(component.editingTrack?.entity_id).toBe(originalTrackId);
    expect(component.isSaving).toBeFalse();
    expect(window.alert).toHaveBeenCalled();
    expect(mockLoggerService.error).toHaveBeenCalled();
  });

  it("should handle save error", () => {
    spyOn(window, "alert");
    dataService.updateTrack.and.returnValue(
      throwError(() => ({ status: 500 })),
    );

    component.isDirty = true;
    component.updateTrack();

    expect(window.alert).toHaveBeenCalledWith("TE_ERROR_SAVE_FAILED");
    expect(component.isSaving).toBeFalse();
    expect(mockLoggerService.error).toHaveBeenCalled();
  });

  it("should check for unsaved changes (dirty state)", fakeAsync(() => {
    // Advance beyond any initialization and debounce timers
    tick(1000);
    fixture.detectChanges();

    // Ensure the state is clean after full initialization
    expect(component.isDirtyState()).toBeFalse();
    component.trackName = "Changed";
    component.onInputChange();
    expect(component.isDirtyState()).toBeTrue();
  }));

  it("should shift Arduino pin assignments when a lane is deleted", () => {
    // 1. Setup track with 4 lanes
    component.lanes = [
      new Lane("l1", "#ff0000", "black", 100),
      new Lane("l2", "#00ff00", "black", 100),
      new Lane("l3", "#0000ff", "black", 100),
      new Lane("l4", "#ffffff", "black", 100),
    ];

    // 2. Add Arduino config with lane-specific behaviors
    component.addArduinoConfig();
    const config = component.arduinoConfigs[0];
    // Lane 1 (index 0) behaviors
    config.digitalIds[2] = 1000; // Lap Lane 1
    // Lane 2 (index 1) behaviors
    config.digitalIds[3] = 1001; // Lap Lane 2
    config.digitalIds[4] = 3001; // Call Lane 2
    // Lane 3 (index 2) behaviors
    config.digitalIds[5] = 1002; // Lap Lane 3
    config.digitalIds[6] = 4002; // Relay Lane 3
    // Lane 4 (index 3) behaviors
    config.digitalIds[7] = 1003; // Lap Lane 4

    // Analog behaviors
    config.analogIds[0] = 7001; // Voltage Lane 2
    config.analogIds[1] = 7002; // Voltage Lane 3

    // voltageConfigs
    config.voltageConfigs = {
      1: 500, // Lane 2
      2: 600, // Lane 3
    };

    // 3. Remove Lane 2 (index 1)
    component.removeLane(1);

    // 4. Verify results
    expect(component.lanes.length).toBe(3);
    expect(component.lanes[1].entity_id).toBe("l3"); // Lane 3 is now index 1

    const updatedConfig = component.arduinoConfigs[0];
    expect(updatedConfig.digitalIds[2]).toBe(1000); // Lane 1 unchanged
    expect(updatedConfig.digitalIds[3]).toBe(0); // Lane 2 (deleted) becomes UNUSED
    expect(updatedConfig.digitalIds[4]).toBe(0); // Lane 2 (deleted) becomes UNUSED

    expect(updatedConfig.digitalIds[5]).toBe(1001); // Lane 3 (index 2) shifted to index 1
    expect(updatedConfig.digitalIds[6]).toBe(4001); // Lane 3 (index 2) shifted to index 1

    expect(updatedConfig.digitalIds[7]).toBe(1002); // Lane 4 (index 3) shifted to index 2

    expect(updatedConfig.analogIds[0]).toBe(0); // Lane 2 (deleted) becomes UNUSED
    expect(updatedConfig.analogIds[1]).toBe(7001); // Lane 3 (index 2) shifted to index 1

    expect(updatedConfig.voltageConfigs?.[1]).toBe(600); // Old Lane 3 (2) value shifted to index 1
    expect(updatedConfig.voltageConfigs?.[0]).toBeUndefined(); // Old Lane 2 (1) removed
    expect(updatedConfig.voltageConfigs?.[2]).toBeUndefined(); // Shifted
  });

  it("should reorder lanes and update Arduino configs on drop", () => {
    // 1. Setup track with 2 lanes
    component.lanes = [
      new Lane("l1", "white", "black", 100),
      new Lane("l2", "white", "black", 100),
    ];

    // 2. Add Arduino config with lane-specific behaviors
    component.addArduinoConfig();
    const config = component.arduinoConfigs[0];
    config.digitalIds[2] = 1000; // Lap Lane 1 (index 0)
    config.digitalIds[3] = 1001; // Lap Lane 2 (index 1)

    // 3. Simulate drop: move Lane 1 (index 0) to index 1
    const event = {
      previousIndex: 0,
      currentIndex: 1,
      container: { data: component.lanes },
      item: { data: component.lanes[0] },
    } as any;

    spyOn(component, "captureState").and.callThrough();
    component.onLaneDropped(event);

    // 4. Verify results
    expect(component.lanes.length).toBe(2);
    expect(component.lanes[0].entity_id).toBe("l2");
    expect(component.lanes[1].entity_id).toBe("l1");

    // Pin assignments SHOULD follow the lanes
    const updatedConfig = component.arduinoConfigs[0];
    // Lane 1 was at index 0 (1000), moved to index 1.
    // Pin 2 was 1000, should now be 1001 (Lane 1 index 1).
    expect(updatedConfig.digitalIds[2]).toBe(1001);
    // Lane 2 was at index 1 (1001), moved to index 0.
    // Pin 3 was 1001, should now be 1000 (Lane 2 index 0).
    expect(updatedConfig.digitalIds[3]).toBe(1000);

    expect(component.captureState).toHaveBeenCalled();
  });

  it("should reorder lanes and update Phidget configs on drop", () => {
    component.lanes = [
      new Lane("l1", "white", "black", 100),
      new Lane("l2", "white", "black", 100),
    ];

    component.addPhidgetConfig();
    const config = component.phidgetConfigs[0];
    config.digitalInIds = [1000, 1001]; // Lap Lane 1 (index 0), Lap Lane 2 (index 1)

    const event = {
      previousIndex: 0,
      currentIndex: 1,
      container: { data: component.lanes },
      item: { data: component.lanes[0] },
    } as any;

    component.onLaneDropped(event);

    const updatedConfig = component.phidgetConfigs[0];
    expect(updatedConfig.digitalInIds[0]).toBe(1001);
    expect(updatedConfig.digitalInIds[1]).toBe(1000);
  });

  it("should update Phidget configs on lane deletion", () => {
    component.lanes = [
      new Lane("l1", "white", "black", 100),
      new Lane("l2", "white", "black", 100),
      new Lane("l3", "white", "black", 100),
    ];

    component.addPhidgetConfig();
    const config = component.phidgetConfigs[0];
    config.digitalInIds = [1000, 1001, 1002]; // Lap Lane 1, Lane 2, Lane 3
    config.voltageConfigs = { 1: 500, 2: 600 };

    component.removeLane(1); // Delete Lane 2 (index 1)

    const updatedConfig = component.phidgetConfigs[0];
    expect(updatedConfig.digitalInIds[0]).toBe(1000);
    expect(updatedConfig.digitalInIds[1]).toBe(0); // Deleted lane becomes UNUSED
    expect(updatedConfig.digitalInIds[2]).toBe(1001); // Lane 3 shifted to index 1
    expect(updatedConfig.voltageConfigs?.[1]).toBe(600); // Shifted
  });

  it("should update heat leader analog LEDs on lane reordering and deletion", () => {
    component.lanes = [
      new Lane("l1", "white", "black", 100),
      new Lane("l2", "white", "black", 100),
      new Lane("l3", "white", "black", 100),
    ];

    component.addArduinoConfig();
    const config = component.arduinoConfigs[0];
    config.digitalIds = [9000, 9001, 9002]; // Heat Leader Lane 1, Lane 2, Lane 3

    // Move Lane 1 (index 0) to Lane 2 (index 1)
    const event = {
      previousIndex: 0,
      currentIndex: 1,
      container: { data: component.lanes },
      item: { data: component.lanes[0] },
    } as any;

    component.onLaneDropped(event);
    expect(config.digitalIds[0]).toBe(9001);
    expect(config.digitalIds[1]).toBe(9000);
    expect(config.digitalIds[2]).toBe(9002);

    // Delete Lane 2 (index 1)
    component.removeLane(1);
    expect(config.digitalIds[0]).toBe(0); // Pin assigned to deleted Lane 2 (9001) becomes UNUSED (0)
    expect(config.digitalIds[1]).toBe(9000); // Pin assigned to Lane 1 (9000) unchanged
    expect(config.digitalIds[2]).toBe(9001); // Pin assigned to Lane 3 (9002) shifted down to 9001
  });

  it("should re-initialize interfaces when onTrackmateConfigChange is called", () => {
    component.addTrackmateConfig();
    (dataService.initializeInterface as jasmine.Spy).calls.reset();

    component.onTrackmateConfigChange();

    expect(dataService.initializeInterface).toHaveBeenCalledWith(
      component.arduinoConfigs,
      component.trackmateConfigs,
      component.phidgetConfigs,
      component.lanes.length,
      component.bartConfigs,
      component.dsConfigs,
    );
  });

  describe("Auto-save and Duplicate", () => {
    it("should auto-save on valid name change after debounce", fakeAsync(() => {
      component.trackName = "Valid New Name";
      component.onInputChange(); // Triggers debounce in UndoManager

      tick(600); // Wait for debounce (500ms) + small buffer
      flush(); // Ensure any internal observables/promises resolve
      fixture.detectChanges();

      expect(dataService.updateTrack).toHaveBeenCalled();
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("should NOT auto-save if the name is a duplicate", fakeAsync(() => {
      // 'Speedway' already exists in MOCK_TRACK_INSTANCES (t2)
      component.trackName = "Speedway";
      component.onInputChange();

      tick(600);
      fixture.detectChanges();

      expect(dataService.updateTrack).not.toHaveBeenCalled();
      expect(component.isNameInvalid).toBeTrue();
    }));

    it("should remain dirty after an auto-save fails due to duplicate name (server error 409)", fakeAsync(() => {
      dataService.updateTrack.and.returnValue(
        throwError(() => ({ status: 409 })),
      );
      component.trackName = "Conflict Name";
      component.onInputChange();

      tick(600);
      flush();
      fixture.detectChanges();

      expect(dataService.updateTrack).toHaveBeenCalled();
      expect(component.isDirtyState()).toBeTrue();
      expect(mockLoggerService.error).toHaveBeenCalled();
    }));

    it("should preserve trackName with trailing space during auto-save", fakeAsync(() => {
      component.trackName = "Custom Track ";
      component.onInputChange();

      tick(600);
      flush();
      fixture.detectChanges();

      expect(dataService.updateTrack).toHaveBeenCalledWith(
        jasmine.any(String),
        jasmine.objectContaining({ name: "Custom Track " }),
      );
      expect(component.trackName).toBe("Custom Track ");
    }));

    it("should preserve undo/redo history and rebase it after Duplicate", () => {
      // 1. Make some changes to build history
      component.trackName = "Initial Name";
      component.onInputChange();
      // Manually call commitState to simulate a commit immediately for testing
      component.undoManager.commitState();

      const firstStackCount = component.undoManager.undoStackCount;
      expect(firstStackCount).toBeGreaterThan(0);

      // 2. Perform Duplicate
      dataService.createTrack.and.returnValue(
        of({
          entity_id: "new-id-123",
          name: "Initial Name_1",
          lanes: component.lanes,
          arduino_configs: component.arduinoConfigs,
        }),
      );

      component.saveAsNew();

      // 3. Verify history preserved and rebased
      expect(component.undoManager.undoStackCount).toBe(firstStackCount);
      const lastUndoItem = component.undoManager.undoStackItems[
        component.undoManager.undoStackCount - 1
      ] as any;
      expect(lastUndoItem.entity_id).toBe("new-id-123");
      expect(lastUndoItem.name).toBe("Initial Name_1");
    });

    it("should highlight the name field in red when invalid", () => {
      component.isLoading = false; // Ensure validation is active
      component.trackName = ""; // Invalid: empty
      expect(component.isNameInvalid).toBeTrue();

      component.trackName = "Speedway"; // Invalid: duplicate
      expect(component.isNameInvalid).toBeTrue();

      component.trackName = "Unique Name";
      expect(component.isNameInvalid).toBeFalse();
    });

    it("should auto-save on lane length change after debounce", fakeAsync(() => {
      component.updateLaneLength(0, 150);

      tick(600); // Wait for debounce (500ms) + small buffer
      flush();
      fixture.detectChanges();

      expect(dataService.updateTrack).toHaveBeenCalled();
      expect(component.isDirtyState()).toBeFalse();
      expect(component.lanes[0].length).toBe(150);
    }));

    it("should not be dirty when loaded without user edits", () => {
      expect(component.isDirtyState()).toBeFalse();
      expect(component.hasChanges()).toBeFalse();
    });

    it("should navigate back immediately when going back with no unsaved changes", () => {
      expect(component.isDirtyState()).toBeFalse();
      component.onBackClicked();

      expect(dataService.updateTrack).not.toHaveBeenCalled();
      expect(component.showDiscardConfirm).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should debounce lane background color changes and auto-save the final color", fakeAsync(() => {
      dataService.updateTrack.calls.reset();
      dataService.updateTrack.and.callFake((id: string, payload: any) =>
        of({ ...payload, entity_id: id }),
      );

      component.onInputFocus();
      component.updateLaneBackgroundColor(0, "#00aa00");
      expect(component.isDirtyState()).toBeTrue();
      expect(dataService.updateTrack).not.toHaveBeenCalled();

      tick(200);
      component.updateLaneBackgroundColor(0, "#00ff00");
      expect(dataService.updateTrack).not.toHaveBeenCalled();

      tick(400);
      flush();
      fixture.detectChanges();

      expect(dataService.updateTrack).toHaveBeenCalledTimes(1);
      const savedPayload = dataService.updateTrack.calls.mostRecent().args[1];
      expect(savedPayload.lanes[0].background_color).toBe("#00ff00");
      expect(component.lanes[0].background_color).toBe("#00ff00");
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("should save both new lanes' background colors after copying a track and editing them sequentially", fakeAsync(() => {
      dataService.createTrack.and.callFake((payload: any) =>
        of({ ...payload, entity_id: "copied-track-id" }),
      );
      dataService.updateTrack.and.callFake((id: string, payload: any) =>
        of({ ...payload, entity_id: id }),
      );

      component.saveAsNew();
      tick();
      dataService.updateTrack.calls.reset();

      component.addLane();
      component.addLane();
      tick();
      flush();
      dataService.updateTrack.calls.reset();

      const laneIdx1 = component.lanes.length - 2;
      const laneIdx2 = component.lanes.length - 1;

      // Change first new lane color, then immediately focus & change second new lane color within 400ms
      component.onInputFocus();
      component.updateLaneBackgroundColor(laneIdx1, "#112233");
      tick(100);
      component.onInputFocus();
      component.updateLaneBackgroundColor(laneIdx2, "#445566");

      tick(400);
      flush();
      fixture.detectChanges();

      expect(dataService.updateTrack).toHaveBeenCalled();
      const lastCall = dataService.updateTrack.calls.mostRecent();
      expect(lastCall.args[0]).toBe("copied-track-id");
      expect(lastCall.args[1].lanes[laneIdx1].background_color).toBe("#112233");
      expect(lastCall.args[1].lanes[laneIdx2].background_color).toBe("#445566");
      expect(component.lanes[laneIdx1].background_color).toBe("#112233");
      expect(component.lanes[laneIdx2].background_color).toBe("#445566");
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("should flush pending lane color changes and auto-save on confirmDiscard when valid", fakeAsync(() => {
      dataService.updateTrack.calls.reset();
      dataService.updateTrack.and.callFake((id: string, payload: any) =>
        of({ ...payload, entity_id: id }),
      );

      component.updateLaneBackgroundColor(0, "#abcdef");
      expect(component.hasChanges()).toBeTrue();
      expect(dataService.updateTrack).not.toHaveBeenCalled();

      let canDeactivate: boolean | undefined;
      component.confirmDiscard().then((res) => (canDeactivate = res));
      tick();
      flush();

      expect(dataService.updateTrack).toHaveBeenCalledTimes(1);
      expect(
        dataService.updateTrack.calls.mostRecent().args[1].lanes[0]
          .background_color,
      ).toBe("#abcdef");
      expect(component.hasChanges()).toBeFalse();
      expect(component.showDiscardConfirm).toBeFalse();
      expect(canDeactivate).toBeTrue();
    }));

    it("should prompt discard modal on confirmDiscard when track name is invalid", fakeAsync(() => {
      component.isLoading = false;
      component.trackName = "";
      component.updateLaneBackgroundColor(0, "#abcdef");

      let canDeactivate: boolean | undefined;
      component.confirmDiscard().then((res) => (canDeactivate = res));
      tick();

      expect(component.showDiscardConfirm).toBeTrue();
      component.onCancelDiscard();
      tick();
      expect(canDeactivate).toBeFalse();
    }));

    it("should debounce lane foreground color changes and auto-save on blur", fakeAsync(() => {
      dataService.updateTrack.calls.reset();
      dataService.updateTrack.and.callFake((id: string, payload: any) =>
        of({ ...payload, entity_id: id }),
      );

      component.onInputFocus();
      component.updateLaneForegroundColor(0, "#123456");
      expect(dataService.updateTrack).not.toHaveBeenCalled();

      component.onInputBlur();
      tick();
      flush();

      expect(dataService.updateTrack).toHaveBeenCalledTimes(1);
      expect(
        dataService.updateTrack.calls.mostRecent().args[1].lanes[0]
          .foreground_color,
      ).toBe("#123456");
      expect(component.isDirtyState()).toBeFalse();
    }));
  });

  describe("Guided Help", () => {
    let helpService: HelpService;
    let settingsService: SettingsService;
    let mockSettingsServiceLocal: any;

    beforeEach(() => {
      helpService = TestBed.inject(HelpService);
      settingsService = TestBed.inject(SettingsService);
      mockSettingsServiceLocal = settingsService as any;
      mockSettingsServiceLocal.settings = new Settings();
    });

    it("should trigger help when startHelp is called manually including toolbar step", () => {
      component.startHelp();
      expect(helpService.startGuide).toHaveBeenCalled();
      const calledSteps = (
        helpService.startGuide as jasmine.Spy
      ).calls.mostRecent().args[0];
      const targetIds = calledSteps.map((s: any) => s.targetId).filter(Boolean);
      expect(targetIds).toContain("edit-track-btn");
    });

    it("should expand lanes and interfaces sections via onEnter hooks during help", () => {
      component.sectionsExpanded.lanes = false;
      component.sectionsExpanded.interfaces = false;
      const steps = component.getHelpSteps();

      const laneStep = steps.find((s) => s.targetId === "lane-editor-section");
      expect(laneStep).toBeDefined();
      laneStep?.onEnter?.();
      expect(component.sectionsExpanded.lanes).toBeTrue();

      const interfaceStep = steps.find(
        (s) => s.targetId === "interface-list-section",
      );
      expect(interfaceStep).toBeDefined();
      interfaceStep?.onEnter?.();
      expect(component.sectionsExpanded.interfaces).toBeTrue();
    });

    it("should only include guided help for the first instance of each configured interface type", () => {
      component.arduinoConfigs = [
        { name: "A1", digitalIds: [], analogIds: [], ledStrings: [] } as any,
        { name: "A2", digitalIds: [], analogIds: [], ledStrings: [] } as any,
      ];
      component.bartConfigs = [
        { deviceName: "B1", lapPinBehaviors: [] } as any,
        { deviceName: "B2", lapPinBehaviors: [] } as any,
      ];
      component.dsConfigs = [
        { name: "DS1", commPort: "COM1", type: 1 } as any,
        { name: "DS2", commPort: "COM2", type: 2 } as any,
      ];
      component.phidgetConfigs = [
        {
          name: "P1",
          digitalInIds: [],
          digitalOutIds: [],
          analogIds: [],
        } as any,
      ];
      component.trackmateConfigs = [
        { name: "T1", lapPinBehaviors: [] } as any,
        { name: "T2", lapPinBehaviors: [] } as any,
      ];

      const helpSteps = component.getHelpSteps();
      const selectors = helpSteps.map((s) => s.selector).filter(Boolean);

      expect(selectors).toContain("#interface-arduino-0");
      expect(selectors).not.toContain("#interface-arduino-1");
      expect(selectors).toContain("#interface-trackmate-0");
      expect(selectors).not.toContain("#interface-trackmate-1");
      expect(selectors).toContain("#interface-phidget-0");
      expect(selectors).toContain("#interface-bart-0");
      expect(selectors).not.toContain("#interface-bart-1");
      expect(selectors).toContain("#interface-ds-0");
      expect(selectors).not.toContain("#interface-ds-1");
    });

    it("should provide base guide steps in correct order", () => {
      component.arduinoConfigs = [];
      component.trackmateConfigs = [];
      component.phidgetConfigs = [];
      component.bartConfigs = [];
      component.dsConfigs = [];
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(7);

      // Step 0: Welcome Step
      expect(steps[0].title).toBe("TE_HELP_WELCOME_TITLE");
      expect(steps[0].content).toBe("TE_HELP_WELCOME_CONTENT");
      expect(steps[0].position).toBe("center");
      expect(steps[0].targetId).toBeUndefined();
      expect(steps[0].selector).toBeUndefined();

      // Step 1: Select Track
      expect(steps[1].targetId).toBe("editor-object-nav");
      expect(steps[1].selector).toBe("#editor-object-nav");
      expect(steps[1].title).toBe("TE_HELP_SELECTOR_TITLE");
      expect(steps[1].position).toBe("bottom");

      // Step 2: Toolbar Actions
      expect(steps[2].targetId).toBe("edit-track-btn");
      expect(steps[2].highlightTargetId).toBe("toolbar-container");
      expect(steps[2].selector).toBe("#edit-track-btn");
      expect(steps[2].highlightSelector).toBe(".toolbar-container");
      expect(steps[2].title).toBe("TOOLBAR_HELP_TITLE");
      expect(steps[2].position).toBe("bottom");

      // Step 3: LHS Panel (Name & Navigation)
      expect(steps[3].targetId).toBe("track-config-panel");
      expect(steps[3].selector).toBe("#track-config-panel");
      expect(steps[3].title).toBe("TE_HELP_NAV_TITLE");
      expect(steps[3].position).toBe("right");

      // Step 4: RHS Panel (Track Settings)
      expect(steps[4].targetId).toBe("track-general-settings");
      expect(steps[4].selector).toBe("#track-general-settings");
      expect(steps[4].title).toBe("TE_HELP_LHS_TITLE");
      expect(steps[4].position).toBe("left");

      // Step 5: Lanes Section
      expect(steps[5].targetId).toBe("lane-editor-section");
      expect(steps[5].selector).toBe("#lane-editor-section");
      expect(steps[5].title).toBe("TE_HELP_LANES_TITLE");
      expect(steps[5].position).toBe("left");

      // Step 6: Interface List Section
      expect(steps[6].targetId).toBe("interface-list-section");
      expect(steps[6].selector).toBe("#interface-list-section");
      expect(steps[6].title).toBe("TE_HELP_INTERFACE_LIST_TITLE");
      expect(steps[6].position).toBe("left");
    });

    it("should provide all guide steps in correct order when interfaces are configured", () => {
      component.arduinoConfigs = [
        { name: "A1", digitalIds: [], analogIds: [], ledStrings: [] } as any,
      ];
      component.trackmateConfigs = [{ name: "T1", lapPinBehaviors: [] } as any];
      component.phidgetConfigs = [
        {
          name: "P1",
          digitalInIds: [],
          digitalOutIds: [],
          analogIds: [],
        } as any,
      ];
      component.bartConfigs = [
        { deviceName: "B1", lapPinBehaviors: [] } as any,
      ];
      component.dsConfigs = [{ name: "DS1", commPort: "COM1", type: 1 } as any];

      const steps = component.getHelpSteps();
      expect(steps.length).toBe(12);

      const targetIds = steps.map((s) => s.targetId);
      expect(targetIds).toEqual([
        undefined,
        "editor-object-nav",
        "edit-track-btn",
        "track-config-panel",
        "track-general-settings",
        "lane-editor-section",
        "interface-list-section",
        "interface-arduino-0",
        "interface-trackmate-0",
        "interface-phidget-0",
        "interface-bart-0",
        "interface-ds-0",
      ]);

      const selectors = steps.map((s) => s.selector);
      expect(selectors).toEqual([
        undefined,
        "#editor-object-nav",
        "#edit-track-btn",
        "#track-config-panel",
        "#track-general-settings",
        "#lane-editor-section",
        "#interface-list-section",
        "#interface-arduino-0",
        "#interface-trackmate-0",
        "#interface-phidget-0",
        "#interface-bart-0",
        "#interface-ds-0",
      ]);
    });

    it("should verify that all guide step DOM targets exist in the component DOM", () => {
      component.arduinoConfigs = [
        { name: "A1", digitalIds: [], analogIds: [], ledStrings: [] } as any,
      ];
      component.trackmateConfigs = [{ name: "T1", lapPinBehaviors: [] } as any];
      component.phidgetConfigs = [
        {
          name: "P1",
          digitalInIds: [],
          digitalOutIds: [],
          analogIds: [],
        } as any,
      ];
      component.bartConfigs = [
        { deviceName: "B1", lapPinBehaviors: [] } as any,
      ];
      component.dsConfigs = [{ name: "DS1", commPort: "COM1", type: 1 } as any];
      component.sectionsExpanded.lanes = true;
      component.sectionsExpanded.interfaces = true;
      fixture.detectChanges();

      const steps = component.getHelpSteps();
      GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
    });

    it("highlights Arduino (not Trackmate) on LHS nav during the Arduino help step even when scroll hits bottom", () => {
      component.arduinoConfigs = [
        { name: "A1", digitalIds: [], analogIds: [], ledStrings: [] } as any,
      ];
      component.trackmateConfigs = [{ name: "T1", lapPinBehaviors: [] } as any];
      component.nav.setOpen("interface-arduino-0", false);
      fixture.detectChanges();

      const steps = component.getHelpSteps();
      const arduinoStep = steps.find(
        (s) => s.selector === "#interface-arduino-0",
      );
      arduinoStep?.onEnter?.();
      fixture.detectChanges();

      expect(component.nav.isOpen("interface-arduino-0")).toBeTrue();
      expect(component.nav.activeSectionId).toBe("interface-arduino-0");

      // Simulate scroll handler seeing Trackmate at the bottom right after step scroll
      const wrapper = fixture.nativeElement.querySelector(
        ".track-sections-wrapper",
      ) as HTMLElement;
      component.nav.onScroll({ target: wrapper } as unknown as Event);
      expect(component.nav.activeSectionId).toBe("interface-arduino-0");
    });

    it("highlights the interface card and nested child section when clicking inside an interface expander", () => {
      fixture.detectChanges();
      const wiringSection = fixture.nativeElement.querySelector(
        "#arduino-wiring-section-0",
      ) as HTMLElement;
      expect(wiringSection).toBeTruthy();

      wiringSection.click();
      fixture.detectChanges();
      expect(component.nav.activeSectionId).toBe("interface-arduino-0");
      expect(component.nav.activeOptionId).toBe("arduino-wiring-section-0");

      const parentBtn = fixture.nativeElement.querySelector(
        '#track-editor-nav button[data-section="interface-arduino-0"]:not(.section-nav-child)',
      ) as HTMLElement;
      const childBtn = fixture.nativeElement.querySelector(
        '#track-editor-nav button[data-child="arduino-wiring-section-0"]',
      ) as HTMLElement;
      expect(parentBtn.classList).toContain("active");
      expect(childBtn.classList).toContain("active");

      const cardHeader = fixture.nativeElement.querySelector(
        "#interface-arduino-0-header",
      ) as HTMLElement;
      cardHeader.click();
      fixture.detectChanges();
      expect(component.nav.activeSectionId).toBe("interface-arduino-0");
      expect(component.nav.activeOptionId).toBeNull();
      expect(parentBtn.classList).toContain("active");
      expect(childBtn.classList).not.toContain("active");
    });
  });

  describe("Interface List Ordering & Badges", () => {
    it("shows a tile for each kind of hardware, with how many are added", fakeAsync(() => {
      component.isEditMode = true;
      component.nav.setOpen("interface-list-section", true);
      fixture.detectChanges();
      tick();

      const tiles = (): HTMLElement[] =>
        Array.from(
          fixture.nativeElement.querySelectorAll(".hw-tiles .hw-tile"),
        );
      expect(tiles().map((t) => t.id)).toEqual([
        "add-interface-btn",
        "add-trakmate-btn",
        "add-phidget-btn",
        "add-ds-btn",
      ]);
      const before = component.hardwareCount("trackmate");

      tiles()[1].click();
      fixture.detectChanges();
      tick();
      expect(component.hardwareCount("trackmate")).toBe(before + 1);
      expect(tiles()[1].querySelector(".hw-tile-count")).toBeTruthy();
    }));
  });

  describe("Lifecycle & Cleanup", () => {
    it("should call closeInterface on ngOnDestroy", () => {
      dataService.closeInterface.calls.reset();
      component.ngOnDestroy();
      expect(dataService.closeInterface).toHaveBeenCalled();
      expect((component as any).subscriptions.length).toBe(0);
    });
  });

  describe("Undo/Redo, Lane Reordering, Config Equality, and Discard Flow", () => {
    it("should undo and redo track state changes via undoManager", () => {
      const track1 = new Track({
        entity_id: "t1",
        name: "Original Track",
        lanes: [],
      });
      const track2 = new Track({
        entity_id: "t1",
        name: "Renamed Track",
        lanes: [],
      });
      component.editingTrack = track1;
      component.trackName = "Original Track";
      component.undoManager.initialize(track1);
      component.isEditMode = true;

      component.editingTrack = track2;
      component.trackName = "Renamed Track";
      (component.undoManager as any).commitChange();
      expect(component.undoManager.canUndo()).toBeTrue();

      component.undo();
      expect(component.trackName).toBe("Original Track");
      expect(component.undoManager.canRedo()).toBeTrue();

      component.redo();
      expect(component.trackName).toBe("Renamed Track");
    });

    it("should disable undo/redo and keyboard shortcuts in read-only mode, but preserve history for edit mode", () => {
      const track1 = new Track({
        entity_id: "t1",
        name: "Original Track",
        lanes: [],
      });
      const track2 = new Track({
        entity_id: "t1",
        name: "Renamed Track",
        lanes: [],
      });
      component.editingTrack = track1;
      component.trackName = "Original Track";
      component.undoManager.initialize(track1);
      component.isEditMode = true;

      component.editingTrack = track2;
      component.trackName = "Renamed Track";
      (component.undoManager as any).commitChange();
      expect(component.undoManager.canUndo()).toBeTrue();

      // Enter read-only mode
      component.isEditMode = false;

      // In read-only mode, undo and redo are disabled
      component.undo();
      expect(component.trackName).toBe("Renamed Track");

      component.redo();
      expect(component.trackName).toBe("Renamed Track");

      // Keydown shortcut in read-only mode is ignored
      const zEvent = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
      component.handleKeyboardEvent(zEvent);
      expect(component.trackName).toBe("Renamed Track");

      // Re-entering edit mode enables undo with preserved history
      component.isEditMode = true;
      component.undo();
      expect(component.trackName).toBe("Original Track");
    });

    it("should handle lane drop reordering and update Arduino pin configurations", () => {
      component.lanes = [
        new Lane("0", "#FF0000", "#FFFFFF", 50),
        new Lane("1", "#00FF00", "#FFFFFF", 50),
        new Lane("2", "#0000FF", "#FFFFFF", 50),
      ];
      component.arduinoConfigs = [
        {
          name: "Test Arduino",
          commPort: "/dev/ttyUSB0",
          baudRate: 115200,
          debounceUs: 100,
          hardwareType: 0,
          normallyClosedLaneSensors: false,
          normallyClosedRelays: false,
          activeLowAnalogLeds: false,
          usePitsAsLaps: false,
          useLapsForSegments: false,
          lapPinPitBehavior: 0,
          digitalIds: [1000, 1001, 1002], // lap pins for lanes 0, 1, 2
          analogIds: [7000, 7001, 7002],
          ledStrings: [],
          voltageConfigs: { 0: 12, 1: 14, 2: 16 },
        },
      ];

      const dropEvent = {
        previousIndex: 0,
        currentIndex: 2,
      } as any;

      component.onLaneDropped(dropEvent);

      expect(component.lanes.length).toBe(3);
      expect(component.arduinoConfigs[0].digitalIds[0]).toBe(1002);
      expect(component.arduinoConfigs[0].voltageConfigs?.[2]).toBe(12);
    });

    it("should evaluate config equality for Arduino, Trackmate, and Phidget", () => {
      const ac1 = { name: "A1", digitalIds: [1, 2] } as any;
      const ac2 = { name: "A1", digitalIds: [1, 2] } as any;
      const ac3 = { name: "A2", digitalIds: [1, 2] } as any;
      expect(
        (component as any).areArduinoConfigsEqual([ac1], [ac2]),
      ).toBeTrue();
      expect(
        (component as any).areArduinoConfigsEqual([ac1], [ac3]),
      ).toBeFalse();

      const tc1 = { name: "T1", digitalIds: [1] } as any;
      const tc2 = { name: "T1", digitalIds: [1] } as any;
      expect(
        (component as any).areTrackmateConfigsEqual([tc1], [tc2]),
      ).toBeTrue();

      const pc1 = { name: "P1", serialNumber: 123 } as any;
      const pc2 = { name: "P1", serialNumber: 123 } as any;
      expect(
        (component as any).arePhidgetConfigsEqual([pc1], [pc2]),
      ).toBeTrue();
    });

    it("should handle discard confirmation modal resolution", fakeAsync(() => {
      let resolvedValue: boolean | undefined;
      component.confirmDiscard().then((val) => (resolvedValue = val));
      expect(component.showDiscardConfirm).toBeTrue();

      component.onConfirmDiscard();
      tick();
      expect(component.showDiscardConfirm).toBeFalse();
      expect(resolvedValue).toBeTrue();

      component.confirmDiscard().then((val) => (resolvedValue = val));
      component.onCancelDiscard();
      tick();
      expect(resolvedValue).toBeFalse();
    }));

    it("should identify reasons why track changes could not be saved", () => {
      component.editingTrack = { entity_id: "t1", name: "Track 1" } as any;
      component.allTracks = [
        { entity_id: "t1", name: "Track 1" } as any,
        { entity_id: "t2", name: "Existing Track" } as any,
      ];

      // Empty name
      component.trackName = "";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_TRACK_NAME_EMPTY",
      );

      // Duplicate name
      component.trackName = "Existing Track";
      expect(component.getUnsavedReasons()).toContain(
        "DISCARD_REASON_TRACK_NAME_DUPLICATE",
      );

      // Saving
      component.trackName = "Unique Track";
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

    it("should generate help guide steps and expand required sections", () => {
      component.sectionsExpanded.lanes = false;
      component.sectionsExpanded.interfaces = false;
      component.updateHelpSteps();
      expect(component.helpSteps.length).toBeGreaterThan(5);

      (component as any).ensureSectionsExpandedForHelp();
      expect(component.sectionsExpanded.interfaces).toBeTrue();
    });

    it("should handle updateTrack with navigation back and config synchronization", fakeAsync(() => {
      const mockSavedTrack = {
        entity_id: "new_t1",
        name: "Saved Track",
        lanes: [
          { background_color: "#ff0000", line_color: "#000000", length: 50 },
        ],
        arduino_configs: [
          { name: "A1", digitalIds: [1], analogIds: [], ledStrings: [] },
        ],
        trackmate_configs: [{ name: "TM1", digitalIds: [2] }],
        phidget_configs: [{ name: "PH1", serialNumber: 999 }],
        bart_configs: [{ name: "B1", comPort: "COM1" }],
        ds_configs: [
          { name: "DS1", commPort: "COM5", type: 3, baudRate: 57600 },
        ],
      };
      dataService.createTrack.and.returnValue(of(mockSavedTrack as any));
      dataService.getTracks.and.returnValue(of([mockSavedTrack as any]));
      spyOn(component, "onBack");

      component.navigateBackOnSave = true;
      component.editingTrack = {
        entity_id: "new",
        name: "New Track",
        lanes: [
          { background_color: "#ff0000", line_color: "#000000", length: 50 },
        ],
      } as any;

      component.updateTrack();
      tick();

      expect(component.onBack).toHaveBeenCalled();
      expect(component.arduinoConfigs.length).toBe(1);
      expect(component.trackmateConfigs.length).toBe(1);
      expect(component.phidgetConfigs.length).toBe(1);
      expect(component.bartConfigs.length).toBe(1);
      expect(component.dsConfigs.length).toBe(1);
    }));

    it("should toggle sections correctly", () => {
      component.sectionsExpanded["lanes"] = true;
      component.toggleSection("lanes");
      expect(component.sectionsExpanded["lanes"]).toBeFalse();

      component.toggleSection("lanes", false);
      expect(component.sectionsExpanded["lanes"]).toBeFalse();

      component.toggleSection("lanes", true);
      expect(component.sectionsExpanded["lanes"]).toBeTrue();
    });

    it("shows the lanes inside the Track & lanes card", () => {
      component.nav.setOpen("track-general-settings", true);
      fixture.detectChanges();
      const card = fixture.nativeElement.querySelector(
        "#track-general-settings",
      );
      expect(card).toBeTruthy();
      const lanes = card.querySelector("#lane-editor-section");
      expect(lanes).toBeTruthy();
      expect(lanes.querySelectorAll(".lane-item").length).toBe(
        component.lanes.length,
      );
      expect(card.querySelector(".card-add-btn")).toBeTruthy();
    });

    it("searches the track's settings, the interfaces' ones included", () => {
      component.arduinoConfigs = [{} as any];
      component.ngDoCheck();
      const ids = component.nav.options.map((o) => o.id);
      expect(ids).toContain("track-scale-select");
      expect(ids).toContain("arduino-wiring-reserved-0");
      expect(
        component.nav.options.find((o) => o.id === "arduino-com-port-0")
          ?.sectionId,
      ).toBe("interface-arduino-0");
    });

    it("opens a found setting's card and the part of the editor holding it", () => {
      jasmine.clock().install();
      const arduino = jasmine.createSpyObj("arduino", [
        "ensureSectionsExpanded",
        "revealOption",
      ]);
      (component as any).arduinoEditors = { get: () => arduino };
      component.nav.openOption({
        id: "arduino-wiring-pit-0",
        sectionId: "interface-arduino-0",
        label: "Pits",
      });
      expect(arduino.revealOption).toHaveBeenCalledWith("arduino-wiring-pit-0");
      expect(component.nav.isOpen("interface-arduino-0")).toBeTrue();
      expect(component.nav.activeOptionId).toBe("arduino-wiring-pit-0");
      component.nav.openSection("interface-arduino-0");
      expect(arduino.ensureSectionsExpanded).toHaveBeenCalled();
      jasmine.clock().tick(1);
      jasmine.clock().uninstall();
    });

    it("should allow toggling sections when in read-only mode", () => {
      component.isEditMode = false;
      component.sectionsExpanded["lanes"] = true;
      component.toggleSection("lanes");
      expect(component.sectionsExpanded["lanes"]).toBeFalse();
      component.toggleSection("lanes");
      expect(component.sectionsExpanded["lanes"]).toBeTrue();
    });

    it("should toggle all sections and persist to localStorage", () => {
      const setItemSpy = spyOn(localStorage, "setItem");

      component.toggleAllSections(false);
      expect(component.areAllSectionsExpanded()).toBeFalse();
      expect(component.sectionsExpanded.lanes).toBeFalse();
      expect(component.sectionsExpanded.interfaces).toBeFalse();

      component.toggleAllSections(true);
      expect(component.areAllSectionsExpanded()).toBeTrue();
      expect(component.sectionsExpanded.lanes).toBeTrue();
      expect(component.sectionsExpanded.interfaces).toBeTrue();
      expect(setItemSpy).toHaveBeenCalled();
    });

    it("should allow toggling arduino led string expander when in read-only mode", () => {
      component.isEditMode = false;
      const ls: any = {
        pin: 2,
        leds: [0, 0, 0],
        numUsedLeds: 0,
        addressableLeds: 3,
        brightness: 32,
        ledType: 1,
        colorOrder: 0,
        flagFlashRate: 2,
        ledLaneColorOverrides: ["#ffffff"],
      };
      component.arduinoConfigs = [
        {
          name: "A1",
          commPort: "COM1",
          baudRate: 115200,
          debounceUs: 1000,
          hardwareType: 0,
          digitalIds: new Array(14).fill(0),
          analogIds: new Array(6).fill(0),
          normallyClosedLaneSensors: false,
          normallyClosedRelays: true,
          activeLowAnalogLeds: false,
          usePitsAsLaps: false,
          useLapsForSegments: true,
          ledStrings: [ls],
          voltageConfigs: {},
          lapPinPitBehavior: 3,
        } as any,
      ];
      fixture.detectChanges();

      const arduinoEditor =
        fixture.debugElement.nativeElement.querySelector("app-arduino-editor");
      expect(arduinoEditor).toBeTruthy();

      const arduinoComponent = fixture.debugElement.query(
        By.directive(ArduinoEditorComponent),
      ).componentInstance;
      arduinoComponent.sectionsExpanded.arduino = true;
      arduinoComponent.sectionsExpanded.leds = true;
      arduinoComponent.ledStringExpanded = [false];
      fixture.detectChanges();

      const header: HTMLElement = arduinoEditor.querySelector(
        "#arduino-led-string-header-0-0",
      );
      expect(header).toBeTruthy();

      // Click to expand
      header.click();
      fixture.detectChanges();

      expect(arduinoComponent.ledStringExpanded[0]).toBeTrue();
      const details = arduinoEditor.querySelector(".led-string-details");
      expect(details).toBeTruthy();

      // Click again to collapse
      header.click();
      fixture.detectChanges();
      expect(arduinoComponent.ledStringExpanded[0]).toBeFalse();
    });

    it("should add and remove hardware configurations and lanes", () => {
      component.lanes = [];
      component.arduinoConfigs = [];
      component.trackmateConfigs = [];
      component.bartConfigs = [];
      component.phidgetConfigs = [];

      component.addLane();
      expect(component.lanes.length).toBe(1);

      component.addArduinoConfig();
      expect(component.arduinoConfigs.length).toBe(1);
      component.removeArduinoConfig(0);
      expect(component.arduinoConfigs.length).toBe(0);

      component.addTrackmateConfig();
      expect(component.trackmateConfigs.length).toBe(1);
      component.removeTrackmateConfig(0);
      expect(component.trackmateConfigs.length).toBe(0);

      component.addBartConfig();
      expect(component.bartConfigs.length).toBe(1);
      component.removeBartConfig(0);
      expect(component.bartConfigs.length).toBe(0);

      component.addPhidgetConfig();
      expect(component.phidgetConfigs.length).toBe(1);
      component.removePhidgetConfig(0);
      expect(component.phidgetConfigs.length).toBe(0);

      component.addDsConfig();
      expect(component.dsConfigs.length).toBe(1);
      component.onDsConfigChange();
      component.removeDsConfig(0);
      expect(component.dsConfigs.length).toBe(0);
    });

    it("should handle onPhidgetConfigChange without calling initializeInterfaces", () => {
      const initSpy = spyOn<any>(component, "initializeInterfaces");
      spyOn<any>(component, "captureState");

      component.addPhidgetConfig();
      expect(initSpy).toHaveBeenCalledTimes(1);

      initSpy.calls.reset();
      component.onPhidgetConfigChange();

      expect((component as any).captureState).toHaveBeenCalled();
      expect(initSpy).not.toHaveBeenCalled();
    });

    it("removes an interface when clicking the header trashcan in edit mode and keeps expander state when read-only", () => {
      component.isLoading = false;
      component.isEditMode = false;
      component.addPhidgetConfig();
      fixture.detectChanges();

      const btn = fixture.nativeElement.querySelector(
        "#interface-phidget-remove-0",
      ) as HTMLButtonElement;
      const icon = btn.querySelector(".material-icons") as HTMLElement;
      expect(btn.disabled).toBeTrue();
      expect(getComputedStyle(btn).color).toBe("rgb(100, 116, 139)");

      const wasOpen = component.nav.isOpen("interface-phidget-0");
      btn.click();
      icon.click();
      fixture.detectChanges();
      expect(component.phidgetConfigs.length).toBe(1);
      expect(component.nav.isOpen("interface-phidget-0")).toBe(wasOpen);

      component.isEditMode = true;
      fixture.detectChanges();
      expect(btn.disabled).toBeFalse();
      btn.click();
      fixture.detectChanges();
      expect(component.phidgetConfigs.length).toBe(0);
    });

    describe("Track Scale and Decimal Lane Length", () => {
      it("should update track scale and mark change on onTrackScaleChange", () => {
        spyOn(component, "onInputChange");
        component.onTrackScaleChange(1 / 32);
        expect(component.trackScale).toBeCloseTo(0.03125, 5);
        expect(component.onInputChange).toHaveBeenCalled();
      });

      it("should normalize track scale properly", () => {
        expect((component as any).normalizeTrackScale(undefined)).toBe(1.0);
        expect((component as any).normalizeTrackScale(-1)).toBe(1.0);
        expect((component as any).normalizeTrackScale(2.5)).toBe(1.0);
        expect((component as any).normalizeTrackScale(0.03125)).toBe(1 / 32);
        expect((component as any).normalizeTrackScale(0.015625)).toBe(1 / 64);
      });

      it("should allow decimal lane lengths in updateLaneLength", () => {
        component.lanes = [new Lane("l1", "#ff0000", "#000000", 50)];
        spyOn(component, "onInputChange");

        component.updateLaneLength(0, "52.75");
        expect(component.lanes[0].length).toBe(52.75);
        expect(component.onInputChange).toHaveBeenCalled();

        component.updateLaneLength(0, 60.5);
        expect(component.lanes[0].length).toBe(60.5);

        component.updateLaneLength(0, "invalid");
        expect(component.lanes[0].length).toBe(0);
      });

      it("should include track scale in snapshot and track comparison", () => {
        component.editingTrack = new Track({
          entity_id: "t1",
          name: "Test Track",
          track_scale: 1 / 32,
          lanes: [new Lane("l1", "#ff0000", "#000000", 50.5)],
        });
        component.trackName = "Test Track";
        component.trackScale = 1 / 32;
        component.lanes = [new Lane("l1", "#ff0000", "#000000", 50.5)];

        const snapshot = (component as any).createSnapshot();
        expect(snapshot.track_scale).toBeCloseTo(0.03125, 5);
        expect(snapshot.lanes[0].length).toBe(50.5);

        const clone = (component as any).cloneTrack(snapshot);
        expect(clone.track_scale).toBeCloseTo(0.03125, 5);
        expect((component as any).areTracksEqual(snapshot, clone)).toBeTrue();

        const modified = (component as any).cloneTrack(snapshot);
        (modified as any).track_scale = 1.0;
        expect(
          (component as any).areTracksEqual(snapshot, modified),
        ).toBeFalse();
      });

      it("should include track general settings help step in getBaseHelpSteps", () => {
        const steps = (component as any).getBaseHelpSteps();
        const generalStep = steps.find(
          (s: any) => s.selector === "#track-general-settings",
        );
        expect(generalStep).toBeTruthy();
        expect(generalStep.title).toBe("TE_HELP_LHS_TITLE");
        expect(generalStep.content).toBe("TE_HELP_LHS_CONTENT");
      });
    });

    describe("default name auto-select and focus", () => {
      it("should set defaultTrackName and focus name input when isNew is true", fakeAsync(() => {
        const route = TestBed.inject(ActivatedRoute) as any;
        route.setQueryParams({ id: "t1", isNew: "true" });
        spyOn(component, "focusNameInput").and.callThrough();

        component.loadData();
        tick();

        expect(component.defaultTrackName).toBe("Classic Circuit");
        expect(component.focusNameInput).toHaveBeenCalled();
      }));

      it("should update defaultTrackName and focus name input on saveAsNew", fakeAsync(() => {
        spyOn(component, "focusNameInput").and.callThrough();
        spyOn(component, "updateTrack").and.stub();
        component.trackName = "Classic Circuit";

        component.saveAsNew();
        tick(200);

        expect(component.isEditMode).toBeTrue();
        expect(component.defaultTrackName).toBe("Classic Circuit_1");
        expect(component.focusNameInput).toHaveBeenCalled();
      }));
    });
  });

  describe("Unified Editor & Selector Functionality", () => {
    it("should populate and naturally sort trackSelectItems", () => {
      component.allTracks = [
        new Track({ entity_id: "t10", name: "Track 10", lanes: [] }),
        new Track({ entity_id: "t2", name: "Track 2", lanes: [] }),
        new Track({ entity_id: "t1", name: "Track 1", lanes: [] }),
      ];
      component.updateTrackSelectItems();

      expect(component.trackSelectItems).toEqual([
        { id: "t1", name: "Track 1" },
        { id: "t2", name: "Track 2" },
        { id: "t10", name: "Track 10" },
      ]);
    });

    it("should switch selected track via onSelectTrackById when not in edit mode", () => {
      const track1 = new Track({ entity_id: "t1", name: "Track 1", lanes: [] });
      const track2 = new Track({ entity_id: "t2", name: "Track 2", lanes: [] });
      component.allTracks = [track1, track2];
      component.isEditMode = false;
      component.selectedTrackId = "t1";

      component.onSelectTrackById("t2");

      expect(component.selectedTrackId).toBe("t2");
      expect(component.editingTrack?.entity_id).toBe("t2");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: jasmine.any(Object),
        queryParams: { id: "t2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    });

    it("should ignore onSelectTrackById when in edit mode", () => {
      const track1 = new Track({ entity_id: "t1", name: "Track 1", lanes: [] });
      const track2 = new Track({ entity_id: "t2", name: "Track 2", lanes: [] });
      component.allTracks = [track1, track2];
      component.isEditMode = true;
      component.selectedTrackId = "t1";

      component.onSelectTrackById("t2");

      expect(component.selectedTrackId).toBe("t1");
      expect(component.editingTrack?.entity_id).toBe("t1");
    });

    it("should toggle edit mode via onToggleEditMode", () => {
      component.isEditMode = false;
      spyOn(component, "focusNameInput");

      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();

      spyOn(component, "isDirtyState").and.returnValue(false);
      component.onToggleEditMode();
      expect(component.isEditMode).toBeFalse();
    });

    it("should save changes when toggling off edit mode while dirty", () => {
      component.isEditMode = true;
      spyOn(component, "isDirtyState").and.returnValue(true);
      spyOn(component, "isConfigValid").and.returnValue(true);
      spyOn(component, "updateTrack");

      component.onToggleEditMode();
      expect(component.updateTrack).toHaveBeenCalledWith(false, false);
    });

    it("should start new track and set edit mode on onAddNewTrack", () => {
      spyOn(component, "startNewTrack").and.callThrough();
      component.isEditMode = false;

      component.onAddNewTrack();
      expect(component.startNewTrack).toHaveBeenCalled();
      expect(dataService.createTrack).toHaveBeenCalled();
      expect(component.isEditMode).toBeTrue();
      expect(component.editingTrack?.entity_id).toBe("t-new-id");
      expect(component.defaultTrackName).toBe("TM_DEFAULT_TRACK_NAME");
    });

    it("should delete track and select next available track", () => {
      const track1 = new Track({ entity_id: "t1", name: "Track 1", lanes: [] });
      const track2 = new Track({ entity_id: "t2", name: "Track 2", lanes: [] });
      component.allTracks = [track1, track2];
      component.editingTrack = track1;
      dataService.deleteTrack.and.returnValue(of(true));

      component.deleteTrack();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();

      expect(dataService.deleteTrack).toHaveBeenCalledWith("t1");
      expect(component.allTracks.length).toBe(1);
      expect(component.selectedTrackId).toBe("t2");
      expect(component.isEditMode).toBeFalse();
    });

    it("should auto-select next track in alphabetical order, or previous if last was deleted", () => {
      const trackA = new Track({ entity_id: "t1", name: "Track A", lanes: [] });
      const trackB = new Track({ entity_id: "t2", name: "Track B", lanes: [] });
      const trackC = new Track({ entity_id: "t3", name: "Track C", lanes: [] });

      component.allTracks = [trackA, trackB, trackC];
      component.selectTrack(trackB);
      dataService.deleteTrack.and.returnValue(of(true));

      // Delete B -> C is selected
      component.deleteTrack();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      expect(dataService.deleteTrack).toHaveBeenCalledWith("t2");
      expect(component.selectedTrackId).toBe("t3");
      expect(component.editingTrack?.name).toBe("Track C");

      // Delete C -> A is selected
      component.deleteTrack();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      expect(dataService.deleteTrack).toHaveBeenCalledWith("t3");
      expect(component.selectedTrackId).toBe("t1");
      expect(component.editingTrack?.name).toBe("Track A");
    });

    it("should cancel delete track when onCancelDelete is called", () => {
      component.editingTrack = new Track({
        entity_id: "t1",
        name: "Track 1",
        lanes: [],
      });
      component.deleteTrack();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onCancelDelete();
      expect(component.showDeleteConfirm).toBeFalse();
      expect(dataService.deleteTrack).not.toHaveBeenCalled();
    });

    it("should stay in edit mode during continuous auto-save", fakeAsync(() => {
      component.isEditMode = true;
      component.trackName = "Auto Saved Track";
      component.isDirty = true;
      dataService.updateTrack.and.returnValue(
        of(new Track({ entity_id: "t1", name: "Auto Saved Track", lanes: [] })),
      );

      component.updateTrack(false, true);
      tick();

      expect(component.isSaving).toBeFalse();
      expect(component.isAutoSaving).toBeFalse();
      expect(component.isEditMode).toBeTrue();
    }));

    it("should revert changes on confirm discard", () => {
      const originalTrack = new Track({
        entity_id: "t1",
        name: "Original Track",
        lanes: [],
      });
      component.originalTrack = originalTrack;
      component.editingTrack = new Track({
        entity_id: "t1",
        name: "Modified Track",
        lanes: [],
      });
      component.trackName = "Modified Track";
      component.isEditMode = true;

      component.onConfirmDiscard();

      expect(component.isEditMode).toBeFalse();
      expect(component.showDiscardConfirm).toBeFalse();
      expect(component.editingTrack.name).toBe("Original Track");
    });

    it("should disable track name, sections, scale, and lane inputs in read-only mode", () => {
      const track1 = new Track({
        entity_id: "t1",
        name: "Track 1",
        lanes: [
          {
            background_color: "#ff0000",
            foreground_color: "#ffffff",
            length: 50,
          } as any,
        ],
      });
      component.allTracks = [track1];
      component.editingTrack = track1;
      component.isEditMode = false;
      component.sectionsExpanded.lanes = true;
      fixture.detectChanges();

      const nameInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#track-name-input");
      const sectionsInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#num-track-sections-input");
      const addLaneBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
        "#lane-editor-section .card-add-btn",
      );
      const laneLengthInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#lane-length-0");
      const laneBgInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#lane-bg-0");
      const laneFgInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#lane-fg-0");

      expect(nameInput?.disabled).toBeTrue();
      expect(sectionsInput?.disabled).toBeTrue();
      expect(addLaneBtn?.disabled).toBeTrue();
      expect(laneLengthInput?.disabled).toBeTrue();
      expect(laneBgInput?.disabled).toBeTrue();
      expect(laneFgInput?.disabled).toBeTrue();
    });

    it("should switch track without re-fetching data when selected via onSelectTrackById", () => {
      const track2 = new Track({
        entity_id: "t2",
        name: "Monza",
        lanes: [],
      });
      component.allTracks = [component.editingTrack!, track2];
      component.isEditMode = false;
      spyOn(component, "loadData").and.callThrough();

      component.onSelectTrackById("t2");

      expect(component.selectedTrackId).toBe("t2");
      expect(component.editingTrack?.name).toBe("Monza");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: _activatedRoute,
        queryParams: { id: "t2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });

      // Simulate queryParamMap emitting the updated ID
      _activatedRoute.setQueryParams({ id: "t2" });
      expect(component.loadData).not.toHaveBeenCalled();
    });
  });
});
