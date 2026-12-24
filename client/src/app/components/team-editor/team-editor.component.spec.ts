import { DragDropModule } from "@angular/cdk/drag-drop";
import { Location } from "@angular/common";
import { Component, input, output, Pipe, PipeTransform } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, convertToParamMap, Router } from "@angular/router";
import { BehaviorSubject, of, Subject } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { Driver } from "@app/models/driver";
import { Team } from "@app/models/team";
import { ConnectionMonitorService } from "@app/services/connection-monitor.service";
import { HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import {
  MOCK_DRIVER_INSTANCES,
  MOCK_DRIVERS as _MOCK_DRIVERS,
} from "@app/testing/data/drivers_data";
import {
  MOCK_TEAM_INSTANCES,
  MOCK_TEAMS as _MOCK_TEAMS,
} from "@app/testing/data/teams_data";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import {
  mockAnalyticsService,
  mockLoggerService,
  mockRouter,
  mockSettingsService,
  mockTranslationService,
  resetMocks,
} from "@app/testing/unit-test-mocks";
import { deepCopy } from "@app/utils/clone.utils";

import { TeamEditorComponent } from "./team-editor.component";
import { createTeamEditorDataServiceMock } from "./testing/team-editor_helper";

@Component({
  selector: "app-image-selector",
  standalone: true,
  template: "",
  imports: [FormsModule, DragDropModule],
})
class MockImageSelectorComponent {
  label = input<string | undefined>();
  imageUrl = input<string | undefined>();
  assets = input<any[]>([]);
  size = input<string | undefined>();
  disabled = input<boolean>(false);
  imageUrlChange = output<string>();
  uploadStarted = output<void>();
  uploadFinished = output<void>();
}

@Component({
  selector: "app-editor-title",
  standalone: true,
  template: `
    <div id="editor-object-nav">
      <div id="editor-object-selector"></div>
    </div>
    <div id="toolbar-container" class="toolbar-container">
      <button type="button" id="edit-track-btn" aria-label="Edit">Edit</button>
    </div>
  `,
  imports: [FormsModule, DragDropModule],
})
class MockEditorTitleComponent {
  showItemNav = input(true);
  showExpandCollapse = input(false);
  allExpanded = input(false);
  expandCollapse = output<void>();
  titleKey = input<string>("");
  selectorTooltipKey = input<string>("");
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

@Component({
  selector: "app-help-overlay",
  standalone: true,
  template: "",
  imports: [FormsModule, DragDropModule],
})
class MockHelpOverlayComponent {}

@Pipe({ name: "translate" })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

@Pipe({ name: "avatarUrl" })
class MockAvatarUrlPipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe("TeamEditorComponent", () => {
  let component: TeamEditorComponent;
  let fixture: ComponentFixture<TeamEditorComponent>;
  let dataService: any;
  let router: any;
  let mockConnectionMonitor: any;
  let mockRaceConnectionService: any;
  let mockActivatedRoute: any;
  let _activatedRoute: any;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake((key: string) => key);

    mockConnectionMonitor = {
      connectionState$: new BehaviorSubject("CONNECTED"),
      startMonitoring: jasmine.createSpy("startMonitoring"),
      stopMonitoring: jasmine.createSpy("stopMonitoring"),
    };

    mockRouter.serializeUrl.and.returnValue("mock-url");
    mockRouter.createUrlTree.and.returnValue({});

    mockActivatedRoute = {
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy("get").and.returnValue("new"),
        },
      },
      queryParams: of({ help: "false" }),
      queryParamMap: of(convertToParamMap({ id: "t1" })),
    };

    mockRaceConnectionService = jasmine.createSpyObj("RaceConnectionService", [
      "connect",
      "disconnect",
    ]);
    Object.defineProperty(mockRaceConnectionService, "laps$", {
      get: () => new Subject().asObservable(),
    });
    Object.defineProperty(mockRaceConnectionService, "raceFlag$", {
      get: () => new Subject().asObservable(),
    });
    Object.defineProperty(mockRaceConnectionService, "raceState$", {
      get: () => new Subject().asObservable(),
    });
    Object.defineProperty(mockRaceConnectionService, "raceTime$", {
      get: () => new Subject().asObservable(),
    });
    Object.defineProperty(mockRaceConnectionService, "interfaceAlert$", {
      get: () => new Subject().asObservable(),
    });

    await TestBed.configureTestingModule({
      imports: [
        FormsModule,
        DragDropModule,
        TeamEditorComponent,
        MockImageSelectorComponent,
        MockEditorTitleComponent,
        MockHelpOverlayComponent,
        MockTranslatePipe,
        MockAvatarUrlPipe,
      ],
      providers: [
        { provide: DataService, useValue: createTeamEditorDataServiceMock() },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: ConnectionMonitorService, useValue: mockConnectionMonitor },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        {
          provide: Location,
          useValue: jasmine.createSpyObj("Location", ["replaceState"]),
        },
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
        { provide: LoggerService, useValue: mockLoggerService },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TeamEditorComponent);
    component = fixture.componentInstance;
    dataService = TestBed.inject(DataService);
    router = TestBed.inject(Router);
    _activatedRoute = TestBed.inject(ActivatedRoute);

    component.editingTeam = deepCopy(MOCK_TEAM_INSTANCES[0]);
    Object.setPrototypeOf(component.editingTeam, Team.prototype);
    component.allDrivers = JSON.parse(
      JSON.stringify(MOCK_DRIVER_INSTANCES),
    ).map((d: any) => {
      Object.setPrototypeOf(d, Driver.prototype);
      return d;
    });
    component.allTeams = deepCopy(MOCK_TEAM_INSTANCES).map((t: any) => {
      Object.setPrototypeOf(t, Team.prototype);
      return t;
    });

    fixture.detectChanges();
    component.isDirty = false;
    component.originalTeam = deepCopy(component.editingTeam);
    component.undoManager.initialize(component.editingTeam!);
  });

  afterEach(() => {
    fixture.destroy();
    resetMocks();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should configure editor title with team selector and items", () => {
    component.selectedTeamId = "t1";
    component.updateTeamSelectItems();
    fixture.detectChanges();

    const editorTitle = fixture.debugElement.query(
      By.directive(EditorTitleComponent),
    );
    expect(editorTitle).toBeTruthy();
    expect(editorTitle.componentInstance.titleKey()).toBe("TEM_TITLE");
    expect(editorTitle.componentInstance.selectedId()).toBe("t1");
    expect(component.teamSelectItems.length).toBeGreaterThan(0);
  });

  it("names the team in the title without an overview page", () => {
    fixture.detectChanges();
    const title = fixture.debugElement.query(By.directive(EditorTitleComponent))
      .componentInstance as EditorTitleComponent;
    expect(title.itemName()).toBe(component.editingTeam?.name);
    expect(
      fixture.nativeElement.querySelector("#overview-back-btn"),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector("app-entity-overview"),
    ).toBeNull();
  });

  it("has no saved teams list on the left any more", () => {
    expect(fixture.nativeElement.querySelector("#team-saved-list")).toBeNull();
    expect(
      fixture.nativeElement.querySelector("app-editor-saved-list"),
    ).toBeNull();
  });

  it("should have password manager ignore attributes on team name input field", () => {
    const inputEl = fixture.nativeElement.querySelector("#team-name-input");
    expect(inputEl).toBeTruthy();
    expect(inputEl.getAttribute("data-dashlane-ignore")).toBe("true");
    expect(inputEl.getAttribute("data-1p-ignore")).toBe("true");
    expect(inputEl.getAttribute("data-lpignore")).toBe("true");
    expect(inputEl.getAttribute("data-bwignore")).toBe("true");
    expect(inputEl.getAttribute("data-form-type")).toBe("other");
    expect(inputEl.getAttribute("autocomplete")).toBe("off");
  });

  it('should initialize with new team when "new" ID provided', () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("new");
    component.loadData();
    component.isDirty = false;
    component.undoManager.initialize(component.editingTeam!);
    expect(component.editingTeam?.entity_id).toBe("t-new-id");
    expect(component.isEditMode).toBeTrue();
    expect(component.isDirtyState()).toBeFalse();
  });

  it("should load team when valid ID is provided and remain in read-only mode", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();
    expect(component.editingTeam?.entity_id).toBe("t1");
    expect(component.editingTeam?.name).toBe("Team Alpha");
    expect(component.isEditMode).toBeFalse();
    expect(component.isDirtyState()).toBeFalse();
  });

  it("should toggle driver membership", fakeAsync(() => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();
    component.isDirty = false;
    component.undoManager.initialize(component.editingTeam!);

    const driver3 = MOCK_DRIVER_INSTANCES[2]; // Charlie (not in Team Alpha)
    expect(component.isDriverInTeam(driver3)).toBeFalse();

    component.addDriver(driver3);
    flush(); // Handle auto-save trigger
    expect(component.isDriverInTeam(driver3)).toBeTrue();
    expect(component.isDirtyState()).toBeFalse(); // Instant auto-save with synchronous mocks

    component.removeDriver(driver3);
    flush(); // Handle auto-save trigger
    expect(component.isDriverInTeam(driver3)).toBeFalse();
  }));

  it("should insert a dragged available driver at the dropped position and support reordering", fakeAsync(() => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();
    component.isEditMode = true;
    component.isDirty = false;
    component.undoManager.initialize(component.editingTeam!);

    const driver3 = MOCK_DRIVER_INSTANCES[2]; // Charlie (not in Team Alpha)
    const assignedContainer = { data: component.assignedDrivers } as any;
    const availableContainer = { data: component.availableDrivers } as any;

    // Drop Charlie at index 0 (before Alice and Bob)
    component.onDriverDrop({
      previousContainer: availableContainer,
      container: assignedContainer,
      previousIndex: 0,
      currentIndex: 0,
      item: { data: driver3 },
    } as any);
    flush();
    expect(component.editingTeam!.driverIds).toEqual(["d3", "d1", "d2"]);

    // Drop Charlie again (duplicate) should be ignored
    component.onDriverDrop({
      previousContainer: availableContainer,
      container: assignedContainer,
      previousIndex: 0,
      currentIndex: 1,
      item: { data: driver3 },
    } as any);
    expect(component.editingTeam!.driverIds).toEqual(["d3", "d1", "d2"]);

    // Reorder within assigned list (move index 0 to index 2)
    component.onDriverDrop({
      previousContainer: assignedContainer,
      container: assignedContainer,
      previousIndex: 0,
      currentIndex: 2,
    } as any);
    flush();
    expect(component.editingTeam!.driverIds).toEqual(["d1", "d2", "d3"]);
  }));

  it("should wire available drivers drop list to assigned drivers list and reject drops onto available list", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();
    component.isEditMode = true;
    fixture.detectChanges();

    const availList = fixture.nativeElement.querySelector(
      "#available-drivers-list",
    );
    const assignedList = fixture.nativeElement.querySelector(
      "#assigned-drivers-list",
    );
    expect(availList).toBeTruthy();
    expect(assignedList).toBeTruthy();
    expect(component.rejectAvailableDrop()).toBeFalse();
    expect(availList.querySelectorAll(".driver-item.cdk-drag").length).toBe(
      component.availableDrivers.length,
    );
  });

  it("should save existing team", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();

    component.editingTeam!.name = "Updated Name";
    dataService.updateTeam.and.returnValue(of({ entity_id: "t1" }));
    dataService.getTeams.and.returnValue(
      of([new Team("t1", "Updated Name", "", [])]),
    );

    component.updateTeam();

    expect(dataService.updateTeam).toHaveBeenCalledWith(
      "t1",
      jasmine.any(Object),
    );
  });

  it("should save as new team", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();

    component.editingTeam!.name = "Team Gamma";
    dataService.createTeam.and.returnValue(of({ entity_id: "t3" }));

    component.saveAsNew();

    expect(dataService.createTeam).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(["/team-editor"], {
      queryParams: { id: "t3", from: "t1", returnUrl: "t1" },
      replaceUrl: true,
    });
  });

  it("should support undo/redo for name changes", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();
    component.isEditMode = true;

    component.onInputFocus();
    component.editingTeam!.name = "Changed";
    component.onInputBlur();

    expect(component.editingTeam!.name).toBe("Changed");
    component.undo();
    expect(component.editingTeam!.name).toBe("Team Alpha");
    component.redo();
    expect(component.editingTeam!.name).toBe("Changed");
  });

  it("should disable undo/redo and keyboard shortcuts in read-only mode, and enable in edit mode", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();
    component.isEditMode = true;

    component.onInputFocus();
    component.editingTeam!.name = "Changed";
    component.onInputBlur();

    // Read-only mode
    component.isEditMode = false;

    // Undo and redo do nothing
    component.undo();
    expect(component.editingTeam!.name).toBe("Changed");
    component.redo();
    expect(component.editingTeam!.name).toBe("Changed");

    // Keydown shortcut does nothing
    const zEvent = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
    component.handleKeyboardEvent(zEvent);
    expect(component.editingTeam!.name).toBe("Changed");

    // Re-enter edit mode: undo is restored
    component.isEditMode = true;
    component.undo();
    expect(component.editingTeam!.name).toBe("Team Alpha");
    component.redo();
    expect(component.editingTeam!.name).toBe("Changed");
  });

  it("should identify name as invalid if it already exists", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t1");
    component.loadData();

    component.allTeams = [
      ...MOCK_TEAM_INSTANCES,
      new Team("t2", "Team Beta", "", []),
    ];

    component.editingTeam!.name = "Team Beta"; // Duplicate
    expect(component.isNameInvalid).toBeTrue();
  });

  it("should navigate back directly to raceday-setup on back fallback if name IS invalid", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
      (key: string) => {
        if (key === "id") return "t1";
        return null;
      },
    );
    component.loadData();

    component.allTeams = [
      ...MOCK_TEAM_INSTANCES,
      new Team("t2", "Same Name", "", []),
    ];
    component.editingTeam!.name = "Same Name";
    dataService.updateTeam.calls.reset();
    component.onBackClicked();

    expect(dataService.updateTeam).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
  });

  it("should save and navigate back onBackClicked if name IS valid", fakeAsync(() => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
      (key: string) => {
        if (key === "id") return "t1";
        return null;
      },
    );
    component.loadData();
    flush();

    component.onInputFocus();
    component.editingTeam!.name = "Unique Cool Name";
    component.onInputBlur();
    flush();

    component.onBackClicked();
    flush();

    expect(dataService.updateTeam).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
  }));

  it("should set lastEditedId in NavigationService when loading team id", () => {
    const navService = TestBed.inject(NavigationService);
    spyOn(navService, "setLastEditedId");

    mockActivatedRoute.queryParamMap = of(convertToParamMap({ id: "t2" }));
    component.ngOnInit();

    expect(navService.setLastEditedId).toHaveBeenCalledWith("team", "t2");
  });

  it("should propagate 'from' and 'returnUrl' when navigating back", fakeAsync(() => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
      (key: string) => {
        if (key === "from") return "modify-heats";
        if (key === "returnUrl") return "/default-raceday";
        if (key === "id") return "t1";
        return null;
      },
    );

    component.loadData();
    flush();

    component.onBackClicked();
    flush();

    expect(router.navigateByUrl).toHaveBeenCalledWith("/default-raceday");
  }));

  it("should navigate to /default-raceday with modifyHeats query param when from is modify-heats and no returnUrl", () => {
    mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
      (key: string) => {
        if (key === "from") return "modify-heats";
        return null;
      },
    );

    component.onBack();

    expect(router.navigate).toHaveBeenCalledWith(["/default-raceday"], {
      queryParams: { modifyHeats: "true" },
    });
  });

  it("should identify reasons why team changes could not be saved", () => {
    component.editingTeam = new Team("t1", "Team 1");
    component.allTeams = [
      new Team("t1", "Team 1"),
      new Team("t2", "Existing Team"),
    ];

    // Empty name
    component.editingTeam.name = "";
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_TEAM_NAME_EMPTY",
    );

    // Duplicate name
    component.editingTeam.name = "Existing Team";
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_TEAM_NAME_DUPLICATE",
    );

    // Saving
    component.editingTeam.name = "Unique Team";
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

  describe("default name auto-select and focus", () => {
    it("should set defaultTeamName and focus name input when isNew is true", fakeAsync(() => {
      const team = new Team("t1", "Team Red");
      component.allTeams = [team];
      mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
        (key: string) => {
          if (key === "id") return "t1";
          if (key === "isNew") return "true";
          return null;
        },
      );
      spyOn(component, "focusNameInput").and.callThrough();

      (component as any).loadDataInternal([]);
      tick(200);

      expect(component.defaultTeamName).toBe("Team Red");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should enter edit mode and focus name input when edit query param is true", fakeAsync(() => {
      const team = new Team("t1", "Team Red");
      component.allTeams = [team];
      mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
        (key: string) => {
          if (key === "id") return "t1";
          if (key === "edit") return "true";
          return null;
        },
      );
      spyOn(component, "focusNameInput").and.callThrough();

      (component as any).loadDataInternal([]);
      tick(200);

      expect(component.isEditMode).toBeTrue();
      expect(component.selectedTeamId).toBe("t1");
      expect(component.defaultTeamName).toBe("");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should update defaultTeamName and focus name input on saveAsNew", fakeAsync(() => {
      const team = new Team("t1", "Team Red");
      component.editingTeam = team;
      component.allTeams = [team];
      spyOn(component, "focusNameInput").and.callThrough();
      spyOn(component, "updateTeam").and.stub();

      component.saveAsNew();
      tick(200);

      expect(component.isEditMode).toBeTrue();
      expect(component.defaultTeamName).toBe("Team Red_1");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));
  });

  describe("Unified Edit Mode & Auto-Save Lifecycle", () => {
    it("should toggle edit mode on onToggleEditMode", () => {
      component.isEditMode = false;
      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();

      // Calling toggle again when clean should return to read-only mode
      component.isDirty = false;
      component.undoManager.initialize(component.editingTeam!);
      component.onToggleEditMode();
      expect(component.isEditMode).toBeFalse();
    });

    it("should remain in edit mode after successful autoSaveTeam", fakeAsync(() => {
      component.isEditMode = true;
      const team = new Team("t1", "Team Alpha", "", []);
      component.editingTeam = team;
      component.originalTeam = deepCopy(team);
      component.undoManager.initialize(team);
      component.editingTeam.name = "Team Alpha Modified";
      component.isDirty = true;

      const saveSubject = new Subject<any>();
      dataService.updateTeam.and.returnValue(saveSubject.asObservable());

      // Trigger autoSaveTeam directly
      (component as any).autoSaveTeam();
      expect(component.isSaving).toBeTrue();
      expect(component.isAutoSaving).toBeTrue();
      expect(component.isEditMode).toBeTrue();

      // Resolve HTTP request
      saveSubject.next({ entity_id: "t1" });
      saveSubject.complete();
      flush();

      // Verify user is still in edit mode!
      expect(component.isSaving).toBeFalse();
      expect(component.isAutoSaving).toBeFalse();
      expect(component.isEditMode).toBeTrue();
    }));

    it("should transition to read-only mode after in-flight save completes if done was clicked during save", fakeAsync(() => {
      component.isEditMode = true;
      const team = new Team("t1", "Team Alpha", "", []);
      component.editingTeam = team;
      component.originalTeam = deepCopy(team);
      component.undoManager.initialize(team);
      component.editingTeam.name = "Team Alpha In Flight";
      component.isDirty = true;

      const saveSubject = new Subject<any>();
      dataService.updateTeam.and.returnValue(saveSubject.asObservable());

      // Trigger auto-save
      (component as any).autoSaveTeam();
      expect(component.isSaving).toBeTrue();

      // User clicks Done Editing while save is in flight
      component.onToggleEditMode();
      expect(component.transitionToReadOnlyOnSave).toBeTrue();

      // In-flight save finishes
      saveSubject.next({ entity_id: "t1" });
      saveSubject.complete();
      flush();

      expect(component.isEditMode).toBeFalse();
      expect(component.transitionToReadOnlyOnSave).toBeFalse();
    }));

    it("should select team by ID when in read-only mode", () => {
      component.isEditMode = false;
      component.selectedTeamId = "t1";
      component.allTeams = [
        new Team("t1", "Team Alpha"),
        new Team("t2", "Team Beta"),
      ];

      component.onSelectTeamById("t2");

      expect(component.selectedTeamId).toBe("t2");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: mockActivatedRoute,
        queryParams: { id: "t2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    });

    it("should ignore onSelectTeamById when in edit mode", () => {
      router.navigate.calls.reset();
      component.isEditMode = true;
      component.selectedTeamId = "t1";
      component.allTeams = [
        new Team("t1", "Team Alpha"),
        new Team("t2", "Team Beta"),
      ];

      component.onSelectTeamById("t2");

      expect(component.selectedTeamId).toBe("t1");
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it("should start a new team on onAddNewTeam and enter edit mode", () => {
      mockTranslationService.translate.and.callFake((key: string) => {
        if (key === "TMM_DEFAULT_TEAM_NAME") return "New Team";
        return key;
      });
      dataService.createTeam.and.returnValue(
        of(new Team("new-team-id", "New Team", undefined, [])),
      );
      component.isEditMode = false;
      component.onAddNewTeam();

      expect(dataService.createTeam).toHaveBeenCalled();
      expect(component.isEditMode).toBeTrue();
      expect(component.editingTeam?.entity_id).toBe("new-team-id");
      expect(component.editingTeam?.name).toBe("New Team");
      expect(component.defaultTeamName).toBe("New Team");
      expect(component.selectedTeamId).toBe("new-team-id");
    });

    it("should delete team and select remaining team", fakeAsync(() => {
      component.editingTeam = new Team("t1", "Team Alpha");
      component.allTeams = [
        new Team("t1", "Team Alpha"),
        new Team("t2", "Team Beta"),
      ];
      dataService.deleteTeam.and.returnValue(of({ success: true }));

      component.onDeleteTeam();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      flush();

      expect(dataService.deleteTeam).toHaveBeenCalledWith("t1");
      expect(component.allTeams.length).toBe(1);
      expect(component.selectedTeamId).toBe("t2");
      expect(component.isEditMode).toBeFalse();
    }));

    it("should auto-select next team in alphabetical order, or previous if last was deleted", fakeAsync(() => {
      const teamA = new Team("t1", "Team A");
      const teamB = new Team("t2", "Team B");
      const teamC = new Team("t3", "Team C");

      component.allTeams = [teamA, teamB, teamC];
      component.selectTeam(teamB);
      dataService.deleteTeam.and.returnValue(of({ success: true }));

      // Delete B -> C is selected
      component.onDeleteTeam();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      flush();
      expect(dataService.deleteTeam).toHaveBeenCalledWith("t2");
      expect(component.selectedTeamId).toBe("t3");
      expect(component.editingTeam?.name).toBe("Team C");

      // Delete C -> A is selected
      component.onDeleteTeam();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      flush();
      expect(dataService.deleteTeam).toHaveBeenCalledWith("t3");
      expect(component.selectedTeamId).toBe("t1");
      expect(component.editingTeam?.name).toBe("Team A");
    }));

    it("should cancel delete when onCancelDelete is called", () => {
      component.editingTeam = new Team("t1", "Team Alpha");
      component.onDeleteTeam();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onCancelDelete();
      expect(component.showDeleteConfirm).toBeFalse();
      expect(dataService.deleteTeam).not.toHaveBeenCalled();
    });

    it("should revert changes on onConfirmDiscard and exit edit mode", () => {
      component.isEditMode = true;
      const original = new Team("t1", "Original Name");
      component.originalTeam = deepCopy(original);
      component.editingTeam = new Team("t1", "Unsaved Name");

      component.onConfirmDiscard();

      expect(component.editingTeam.name).toBe("Original Name");
      expect(component.isEditMode).toBeFalse();
      expect(component.showDiscardConfirm).toBeFalse();
    });

    it("should close discard modal on onCancelDiscard", () => {
      component.showDiscardConfirm = true;
      component.onCancelDiscard();
      expect(component.showDiscardConfirm).toBeFalse();
    });
  });

  describe("Default Team Selection Hierarchy", () => {
    const t1 = new Team("t1", "Team Alpha");
    const t2 = new Team("t2", "Team Beta");
    let navService: NavigationService;

    beforeEach(() => {
      navService = TestBed.inject(NavigationService);
      navService.clearLastEditedId("team");
      component.allTeams = [t1, t2];
    });

    it("should select team specified by id when found in allTeams", () => {
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue("t2");
      (component as any).loadDataInternal([]);

      expect(component.selectedTeamId).toBe("t2");
      expect(component.editingTeam?.name).toBe("Team Beta");
      expect(navService.getLastEditedId("team")).toBe("t2");
    });

    it("should fallback to last edited team when id cannot be selected (wrong editor or non-existent)", () => {
      navService.setLastEditedId("team", "t2");
      (component as any).initialLastEditedId = "t2";
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(
        "driver-99",
      );
      (component as any).loadDataInternal([]);

      expect(component.selectedTeamId).toBe("t2");
      expect(component.editingTeam?.name).toBe("Team Beta");
      expect(navService.getLastEditedId("team")).toBe("t2");
    });

    it("should fallback to first team when id cannot be selected and there is no last edited team", () => {
      navService.clearLastEditedId("team");
      (component as any).initialLastEditedId = null;
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(
        "driver-99",
      );
      (component as any).loadDataInternal([]);

      expect(component.selectedTeamId).toBe("t1");
      expect(component.editingTeam?.name).toBe("Team Alpha");
      expect(navService.getLastEditedId("team")).toBe("t1");
    });

    it("should select last edited team when no id is provided in queryParamMap", () => {
      navService.setLastEditedId("team", "t2");
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);
      (component as any).loadDataInternal([]);

      expect(component.selectedTeamId).toBe("t2");
      expect(component.editingTeam?.name).toBe("Team Beta");
    });

    it("should select first team when no id is provided and there is no last edited team", () => {
      navService.clearLastEditedId("team");
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);
      (component as any).loadDataInternal([]);

      expect(component.selectedTeamId).toBe("t1");
      expect(component.editingTeam?.name).toBe("Team Alpha");
    });

    it("should switch team without re-fetching data when selected via onSelectTeamById", () => {
      component.allTeams = [t1, t2];
      component.isEditMode = false;
      spyOn(component, "loadData").and.callThrough();

      component.onSelectTeamById("t2");

      expect(component.selectedTeamId).toBe("t2");
      expect(component.editingTeam?.name).toBe("Team Beta");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: _activatedRoute,
        queryParams: { id: "t2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
      expect(component.loadData).not.toHaveBeenCalled();
    });
  });

  describe("Team and Driver Labels", () => {
    const mockLabels = [
      { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
      { entity_id: "lbl-am", name: "Amateur", color: "#10b981" },
    ];

    beforeEach(() => {
      component.allLabels = [...mockLabels];
    });

    it("should open and close the label manager modal", () => {
      expect(component.isLabelManagerOpen).toBeFalse();
      component.openLabelManager();
      expect(component.isLabelManagerOpen).toBeTrue();
      component.closeLabelManager();
      expect(component.isLabelManagerOpen).toBeFalse();
    });

    it("should update allLabels on onLabelsUpdated", () => {
      const updated = [{ entity_id: "lbl-3", name: "GT3", color: "#3b82f6" }];
      component.onLabelsUpdated(updated);
      expect(component.allLabels).toEqual(updated);
    });

    it("should assign and unassign labels for editingTeam", () => {
      component.editingTeam = new Team(
        "t1",
        "Team 1",
        undefined,
        [],
        ["lbl-pro"],
      );
      component.isEditMode = true;

      component.onAssignedLabelsChange(["lbl-pro", "lbl-am"]);
      expect(component.editingTeam.labelIds).toEqual(["lbl-pro", "lbl-am"]);

      const assigned = component.getAssignedLabels();
      expect(assigned.length).toBe(2);
      expect(assigned[0].name).toBe("Pro");
      expect(assigned[1].name).toBe("Amateur");

      component.unassignLabel("lbl-pro");
      expect(component.editingTeam.labelIds).toEqual(["lbl-am"]);
      expect(component.getAssignedLabels().length).toBe(1);
    });

    it("should not unassign labels when not in edit mode", () => {
      component.editingTeam = new Team(
        "t1",
        "Team 1",
        undefined,
        [],
        ["lbl-pro"],
      );
      component.isEditMode = false;

      component.unassignLabel("lbl-pro");
      expect(component.editingTeam.labelIds).toEqual(["lbl-pro"]);
    });

    it("should return empty assigned labels when team has no labels", () => {
      component.editingTeam = new Team("t1", "Team 1", undefined, [], []);
      expect(component.getAssignedLabels()).toEqual([]);
    });

    it("should get driver labels for assigned and available drivers", () => {
      const driver = Driver.createDefault("d1", "Driver One", "D1", undefined, [
        "lbl-pro",
      ]);
      const labels = component.getDriverLabels(driver);
      expect(labels.length).toBe(1);
      expect(labels[0].name).toBe("Pro");

      const driverNoLabels = Driver.createDefault(
        "d2",
        "Driver Two",
        "D2",
        undefined,
        [],
      );
      expect(component.getDriverLabels(driverNoLabels)).toEqual([]);
    });

    it("should correctly compare teams with different labels in areTeamsEqual", () => {
      const teamA = new Team("t1", "Team", undefined, ["d1"], ["lbl-pro"]);
      const teamB = new Team("t1", "Team", undefined, ["d1"], ["lbl-am"]);
      const teamC = new Team("t1", "Team", undefined, ["d1"], ["lbl-pro"]);

      expect((component as any).areTeamsEqual(teamA, teamB)).toBeFalse();
      expect((component as any).areTeamsEqual(teamA, teamC)).toBeTrue();
    });

    it("should copy labels when cloning team", () => {
      const original = new Team("t1", "Team", undefined, ["d1"], ["lbl-pro"]);
      const clone = (component as any).cloneTeam(original);
      expect(clone.labelIds).toEqual(["lbl-pro"]);
      expect(clone.labelIds).not.toBe(original.labelIds);
    });

    it("should render chips for <= 2 driver labels and dots for > 2 driver labels", () => {
      const d1 = Driver.createDefault("d1", "Driver One", "D1", undefined, [
        "lbl-pro",
        "lbl-rookie",
      ]);
      const d2 = Driver.createDefault("d2", "Driver Two", "D2", undefined, [
        "lbl-pro",
        "lbl-rookie",
        "lbl-vintage",
      ]);
      component.allLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
        { entity_id: "lbl-vintage", name: "Vintage", color: "#10b981" },
      ];
      component.allDrivers = [d1, d2];
      component.editingTeam = new Team(
        "t1",
        "Team 1",
        undefined,
        ["d1", "d2"],
        [],
      );
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll(
        "#assigned-drivers-list .driver-item",
      );
      expect(items.length).toBe(2);

      const chips0 = items[0].querySelectorAll(
        ".driver-label-chip:not(.driver-label-dot)",
      );
      expect(chips0.length).toBe(2);
      expect(chips0[0].textContent.trim()).toBe("Pro");
      expect(chips0[1].textContent.trim()).toBe("Rookie");

      const dots1 = items[1].querySelectorAll(".driver-label-dot");
      expect(dots1.length).toBe(3);
      expect(dots1[0].getAttribute("title")).toBe("Pro");
      expect(dots1[1].getAttribute("title")).toBe("Rookie");
      expect(dots1[2].getAttribute("title")).toBe("Vintage");
    });
  });

  describe("profile and labels expanders", () => {
    it("should render only the large avatar selector inside the profile expander and separate labels into their own expander", () => {
      component.isEditMode = true;
      fixture.detectChanges();

      const profileCard = fixture.nativeElement.querySelector(
        "#team-profile-panel",
      ) as HTMLElement;
      expect(profileCard).not.toBeNull();
      expect(profileCard.querySelector("#avatar-selector")).not.toBeNull();
      expect(
        profileCard.querySelector("#avatar-selector .image-preview.large"),
      ).not.toBeNull();
      expect(profileCard.querySelector("#team-labels-section")).toBeNull();
      expect(profileCard.querySelector("#team-manage-labels-btn")).toBeNull();

      const labelsCard = fixture.nativeElement.querySelector(
        "#team-labels-card",
      ) as HTMLElement;
      expect(labelsCard).not.toBeNull();
      expect(labelsCard.querySelector("#team-labels-section")).not.toBeNull();
      expect(
        labelsCard.querySelector("#team-assigned-labels-list"),
      ).not.toBeNull();
      expect(
        labelsCard.querySelector("#team-manage-labels-btn"),
      ).not.toBeNull();
    });
  });

  describe("guided help", () => {
    it("should provide all 8 guide steps in correct order", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(8);

      const targetIds = steps.map((s) => s.targetId);
      expect(targetIds).toEqual([
        undefined,
        "editor-object-nav",
        "edit-track-btn",
        "team-config-panel",
        "team-profile-panel",
        "team-labels-card",
        "assigned-drivers-section",
        "available-drivers-section",
      ]);

      const selectors = steps.map((s) => s.selector);
      expect(selectors).toEqual([
        undefined,
        "#editor-object-nav",
        "#edit-track-btn",
        "#team-config-panel",
        "#team-profile-panel",
        "#team-labels-card",
        "#assigned-drivers-section",
        "#available-drivers-section",
      ]);

      expect(steps[2].highlightTargetId).toBe("toolbar-container");
      expect(steps[2].highlightSelector).toBe(".toolbar-container");
    });

    it("should verify that all guide step DOM targets exist in the component DOM", () => {
      fixture.detectChanges();
      const steps = component.getHelpSteps();
      GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
    });
  });
});
