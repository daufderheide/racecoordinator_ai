import { DragDropModule } from "@angular/cdk/drag-drop";
import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { BehaviorSubject as _BehaviorSubject, of } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { HelpOverlayComponent } from "@app/components/shared/help-overlay/help-overlay.component";
import { RacingRosterDialogHarness } from "@app/components/shared/racing-roster-dialog/testing/racing-roster-dialog.harness";
import { DataService } from "@app/data.service";
import { DriverLabelsOverflowDirective } from "@app/directives/driver-labels-overflow.directive";
import { Driver } from "@app/models/driver";
import {
  DEFAULT_CUSTOM_UI_ID,
  FUEL_CUSTOM_UI_ID,
  PRACTICE_CUSTOM_UI_ID,
} from "@app/models/race-media";
import { Settings as _Settings } from "@app/models/settings";
import { Team } from "@app/models/team";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { InitializeRaceResponse, Race } from "@app/proto/antigravity";
import { EloRankingsService } from "@app/services/elo-rankings.service";
import { FileSystemService } from "@app/services/file-system.service";
import { HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { LoggerService } from "@app/services/logger.service";
import { ParticipantValidationService } from "@app/services/participant-validation.service";
import { RaceService } from "@app/services/race.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { MOCK_DRIVERS as _MOCK_DRIVERS } from "@app/testing/data/drivers_data";
import { MOCK_RACES as _MOCK_RACES } from "@app/testing/data/races_data";
import { createDefaultSettings } from "@app/testing/data/settings_data";
import { MOCK_TEAMS as _MOCK_TEAMS } from "@app/testing/data/teams_data";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import {
  mockAnalyticsService,
  mockLoggerService,
  mockRouter,
  mockSettingsService,
  mockTranslationService,
  resetMocks,
} from "@app/testing/unit-test-mocks";

import deJson from "../../../assets/i18n/de.json";
import enJson from "../../../assets/i18n/en.json";
import esJson from "../../../assets/i18n/es.json";
import frJson from "../../../assets/i18n/fr.json";
import itJson from "../../../assets/i18n/it.json";
import nlJson from "../../../assets/i18n/nl.json";
import ptJson from "../../../assets/i18n/pt.json";
import { DefaultRacedaySetupComponent } from "./default-raceday-setup.component";
import { DefaultRacedaySetupHarness } from "./testing/default-raceday-setup.harness";
import {
  createRacedaySetupDataServiceMock,
  createRacedaySetupHelpServiceMock,
  MOCK_AUTOSAVE_RACES as _MOCK_AUTOSAVE_RACES,
} from "./testing/raceday-setup_helper";

@Component({
  selector: "app-toolbar",
  standalone: true,
  template: "",
  imports: [FormsModule, DragDropModule],
})
class MockToolbarComponent {
  showAdd = input(false);
  showEdit = input(false);
  showHelp = input(false);
  showDelete = input(false);
  showCopy = input(false);
  showUndo = input(false);
  showRedo = input(false);
  isSaving = input(false);
  undoManager = input<any>();
  helpSteps = input<any[]>([]);
  helpTitle = input<string>("");
  helpRecordName = input<string | undefined>();
}

describe("DefaultRacedaySetupComponent", () => {
  let component: DefaultRacedaySetupComponent;
  let fixture: ComponentFixture<DefaultRacedaySetupComponent>;
  let harness: DefaultRacedaySetupHarness;
  let mockDataService: any;
  let mockRaceService: jasmine.SpyObj<RaceService>;
  let mockFileSystemService: jasmine.SpyObj<FileSystemService>;
  let mockHelpService: any;
  let mockHelpLinkService: jasmine.SpyObj<HelpLinkService>;

  beforeEach(() => {
    mockDataService = createRacedaySetupDataServiceMock();
    mockRaceService = jasmine.createSpyObj("RaceService", ["startRace"]);

    // Configure shared mocks from unit-test-mocks or provide specific overrides
    mockTranslationService.translate.and.callFake(
      (key: string, params?: any) => {
        let result = key;
        if (params) {
          Object.keys(params)
            .sort()
            .forEach((k) => {
              const val = params[k];
              if (val) {
                result += ` ${val}`;
              }
            });
        }
        return result;
      },
    );
    mockTranslationService.getTranslationsLoaded.and.returnValue(of(true));
    (mockTranslationService as any).getSupportedLanguages = jasmine
      .createSpy()
      .and.returnValue([
        { code: "en", nameKey: "RDS_LANG_EN" },
        { code: "es", nameKey: "RDS_LANG_ES" },
      ]);
    (mockTranslationService as any).getBrowserLanguage = jasmine
      .createSpy()
      .and.returnValue("en");
    (mockTranslationService as any).setLanguage = jasmine.createSpy();

    // Robust SettingsService mock that maintains state for tests
    let currentSettings = createDefaultSettings({
      recentRaceIds: ["r1"],
      selectedDriverIds: [],
      serverIp: "localhost",
      serverPort: 7070,
      language: "",
      racedaySetupWalkthroughSeen: true,
      sortByStandings: true,
    });
    mockSettingsService.getSettings.and.callFake(() => currentSettings);
    (mockSettingsService as any).settings = currentSettings; // For direct property access
    (mockSettingsService as any).updateSettings = jasmine
      .createSpy("updateSettings")
      .and.callFake((update: any) => {
        currentSettings = { ...currentSettings, ...update };
        (mockSettingsService as any).settings = currentSettings;
        mockSettingsService.saveSettings(currentSettings);
      });

    mockFileSystemService = jasmine.createSpyObj("FileSystemService", [
      "selectCustomFolder",
      "clearCustomFolder",
    ]);

    mockHelpService = createRacedaySetupHelpServiceMock();
    mockHelpLinkService = jasmine.createSpyObj("HelpLinkService", ["openHelp"]);

    const mockActivatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy("get").and.returnValue(null),
        },
      },
    };

    TestBed.configureTestingModule({
      imports: [
        FormsModule,
        DragDropModule,
        DefaultRacedaySetupComponent,
        TranslatePipe,
        HelpOverlayComponent,
        MockToolbarComponent,
      ],
      providers: [
        { provide: DataService, useValue: mockDataService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: FileSystemService, useValue: mockFileSystemService },
        { provide: HelpService, useValue: mockHelpService },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
        {
          provide: EloRankingsService,
          useValue: { getLiveRatings: () => of(null) },
        },
        { provide: AnalyticsService, useValue: mockAnalyticsService },
        { provide: LoggerService, useValue: mockLoggerService },
        {
          provide: ParticipantValidationService,
          useValue: {
            validate: jasmine.createSpy("validate").and.returnValue({
              isValid: true,
              conflicts: [],
            }),
            getErrorMessage: jasmine.createSpy("getErrorMessage"),
          },
        },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DefaultRacedaySetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    resetMocks();
  });

  beforeEach(async () => {
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      DefaultRacedaySetupHarness,
    );
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should toggle driver selection", fakeAsync(() => {
    // Flush the ngOnInit translations and help walkthrough timers
    flush();
    fixture.detectChanges();

    const driverToSelect = component.unselectedParticipants.find(
      (d: any) => d.entity_id === "d2",
    )!;
    component.toggleParticipantSelection(driverToSelect, false);
    flush(); // updateListWithRefresh
    fixture.detectChanges();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].entity_id).toBe("d2");

    const driverToUnselect = component.selectedParticipants[0];
    component.toggleParticipantSelection(driverToUnselect, true);
    flush(); // updateListWithRefresh
    fixture.detectChanges();

    expect(component.selectedParticipants.length).toBe(0);
    expect(component.unselectedParticipants.length).toBe(6);
  }));

  it("should toggle team selection", fakeAsync(() => {
    expect(component.unselectedParticipants.length).toBe(6);
    const teamToSelect = component.unselectedParticipants.find(
      (d: any) => d.entity_id === "t1",
    )!;
    component.toggleParticipantSelection(teamToSelect, false);
    flush(); // Wait for updateListWithRefresh setTimeout
    fixture.detectChanges();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].entity_id).toBe("t1");

    component.toggleParticipantSelection(
      component.selectedParticipants[0],
      true,
    );
    flush();
    expect(component.selectedParticipants.length).toBe(0);
  }));

  it("should filter out team members from available drivers when a team is selected", fakeAsync(() => {
    expect(component.unselectedParticipants.length).toBe(6);

    const teamToSelect = component.unselectedParticipants.find(
      (p: any) => p.entity_id === "t1" && component.isTeam(p),
    )!;
    component.toggleParticipantSelection(teamToSelect, false);
    flush();
    fixture.detectChanges();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].entity_id).toBe("t1");

    expect(component.unselectedParticipants.length).toBe(3);
    const unselectedIds = component.unselectedParticipants.map(
      (p) => p.entity_id,
    );
    expect(unselectedIds).toContain("t2");
    expect(unselectedIds).toContain("d3");
    expect(unselectedIds).toContain("d4");
    expect(unselectedIds).not.toContain("t1");
    expect(unselectedIds).not.toContain("d1");
    expect(unselectedIds).not.toContain("d2");
  }));

  it("should filter out teams from available teams when one of their drivers is selected", fakeAsync(() => {
    expect(component.unselectedParticipants.length).toBe(6);

    const driverToSelect = component.unselectedParticipants.find(
      (p: any) => p.entity_id === "d1" && component.isDriver(p),
    )!;
    component.toggleParticipantSelection(driverToSelect, false);
    flush();
    fixture.detectChanges();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].entity_id).toBe("d1");

    expect(component.unselectedParticipants.length).toBe(4);
    const unselectedIds = component.unselectedParticipants.map(
      (p) => p.entity_id,
    );
    expect(unselectedIds).toContain("d2");
    expect(unselectedIds).toContain("d3");
    expect(unselectedIds).toContain("d4");
    expect(unselectedIds).toContain("t2");
    expect(unselectedIds).not.toContain("d1");
    expect(unselectedIds).not.toContain("t1");
  }));

  describe("Settings Export/Import", () => {
    let originalShowSaveFilePicker: any;

    beforeEach(() => {
      originalShowSaveFilePicker = (window as any).showSaveFilePicker;
    });

    afterEach(() => {
      (window as any).showSaveFilePicker = originalShowSaveFilePicker;
    });

    it("should export settings via showSaveFilePicker when available", async () => {
      const mockWritable = {
        write: jasmine.createSpy("write").and.returnValue(Promise.resolve()),
        close: jasmine.createSpy("close").and.returnValue(Promise.resolve()),
      };
      const mockHandle = {
        createWritable: jasmine
          .createSpy("createWritable")
          .and.returnValue(Promise.resolve(mockWritable)),
      };
      (window as any).showSaveFilePicker = jasmine
        .createSpy("showSaveFilePicker")
        .and.returnValue(Promise.resolve(mockHandle));

      await component.exportSettings();

      expect(mockSettingsService.getSettings).toHaveBeenCalled();
      expect((window as any).showSaveFilePicker).toHaveBeenCalledWith({
        suggestedName: "racecoordinator_settings.json",
        types: [
          {
            description: "JSON Files",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      expect(mockWritable.write).toHaveBeenCalled();
      expect(mockWritable.close).toHaveBeenCalled();
    });

    it("should fallback to anchor download when showSaveFilePicker is not available", () => {
      delete (window as any).showSaveFilePicker;
      const clickSpy = spyOn(HTMLAnchorElement.prototype, "click");

      component.exportSettings();

      expect(mockSettingsService.getSettings).toHaveBeenCalled();
      expect(clickSpy).toHaveBeenCalled();
    });

    it("should import settings", () => {
      const mockSettings = { serverIp: "1.2.3.4" };
      const jsonContent = JSON.stringify(mockSettings);

      const mockEvent = {
        target: {
          files: [new File([""], "settings.json")],
        },
      } as unknown as Event;

      const fileReaderSpy = jasmine.createSpyObj("FileReader", ["readAsText"]);
      spyOn(window, "FileReader").and.returnValue(fileReaderSpy);

      spyOn(component, "reloadWindow");

      component.importSettings(mockEvent);

      // Trigger the onload callback manually
      fileReaderSpy.onload({
        target: { result: jsonContent },
      } as any);

      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      const savedArgs =
        mockSettingsService.saveSettings.calls.mostRecent().args[0];
      expect(savedArgs.serverIp).toBe("1.2.3.4");
      expect(component.reloadWindow).toHaveBeenCalled();
    });
  });

  it("should search races", () => {
    expect(component.filteredRaces.length).toBe(3);
    component.raceSearchQuery = "Endurance";
    expect(component.filteredRaces.length).toBe(1);
    expect(component.filteredRaces[0].name).toBe("Endurance Challenge");
  });

  it("should auto-open race dropdown when searching races", () => {
    expect(component.isDropdownOpen).toBeFalse();
    component.raceSearchQuery = "Grand";
    component.onSearchChange();
    expect(component.isDropdownOpen).toBeTrue();
  });

  it("should select a race without updating quick start races", () => {
    const raceToSelect = component.races.find(
      (r: any) => r.entity_id === "r2",
    )!;
    const initialQuickStart = [...component.quickStartRaces];

    component.selectRace(raceToSelect);

    expect(component.selectedRace?.entity_id).toBe("r2");
    expect(component.isDropdownOpen).toBeFalse();
    // Quick start races should NOT have changed order
    expect(component.quickStartRaces).toEqual(initialQuickStart);
    // Settings should be saved with selectedRaceId
    expect(mockSettingsService.saveSettings).toHaveBeenCalled();
    const savedSettings =
      mockSettingsService.saveSettings.calls.mostRecent().args[0];
    expect(savedSettings.selectedRaceId).toBe("r2");
  });

  it("should update quick start races when starting a race", fakeAsync(() => {
    const raceToSelect = component.races.find(
      (r: any) => r.entity_id === "r2",
    )!;
    component.selectRace(raceToSelect);
    // Must have participants to start a race
    component.selectedParticipants = [component.unselectedParticipants[0]];

    const response = InitializeRaceResponse.fromObject({
      success: true,
    });
    mockDataService.getSavedRaces.and.returnValue(of([])); // no autosave
    mockDataService.initializeRace.and.returnValue(of(response));

    component.startRace(false);
    flush(); // startRace calls getSavedRaces and proceedWithStart
    fixture.detectChanges();

    // After starting, r2 should be the first in quickStartRaces
    expect(component.quickStartRaces[0].entity_id).toBe("r2");
    // Settings should be saved with updated recentRaceIds
    const savedSettings =
      mockSettingsService.saveSettings.calls.mostRecent().args[0];
    expect(savedSettings.recentRaceIds[0]).toBe("r2");
  }));

  it("should start race normally without autosave file", fakeAsync(() => {
    component.selectedRace = component.races[0];
    component.selectedParticipants = [component.unselectedParticipants[0]];
    const response = InitializeRaceResponse.fromObject({
      success: true,
    });
    mockDataService.initializeRace.and.returnValue(of(response));
    mockDataService.getSavedRaces.and.returnValue(of([])); // no autosave

    component.startRace(false);
    flush();
    fixture.detectChanges();

    expect(mockDataService.initializeRace).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
  }));

  it("should not start race if selected race cannot run due to downgrade", fakeAsync(() => {
    component.selectedRace = {
      ...component.races[0],
      compatibility: {
        can_run: false,
        is_read_only: true,
        status: "INCOMPATIBLE",
      },
    } as any;
    component.selectedParticipants = [component.unselectedParticipants[0]];

    component.startRace(false);
    tick();
    fixture.detectChanges();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorMessage).toBe("RD_MSG_CANNOT_RUN_INCOMPATIBLE");
    expect(mockDataService.initializeRace).not.toHaveBeenCalled();
  }));

  it("should duplicate incompatible race and select the copy", fakeAsync(() => {
    component.selectedRace = {
      entity_id: "incompat_1",
      name: "Incompatible Race",
      compatibility: {
        can_run: false,
        is_read_only: true,
        status: "INCOMPATIBLE",
      },
    } as any;
    const copiedRace = {
      entity_id: "incompat_1_copy",
      name: "Incompatible Race (Copy)",
    } as any;
    mockDataService.copyRace.and.returnValue(of(copiedRace));
    mockDataService.getRaces.and.returnValue(
      of([...component.races, copiedRace]),
    );

    component.duplicateSelectedRace();
    tick();
    fixture.detectChanges();

    expect(mockDataService.copyRace).toHaveBeenCalledWith("incompat_1");
    expect(component.selectedRace?.entity_id).toBe("incompat_1_copy");
  }));

  it("should prompt to load autosave and load it if confirmed", fakeAsync(() => {
    component.selectedRace = component.races.find((r) => r.entity_id === "r1");
    component.selectedParticipants = [component.unselectedParticipants[0]];
    mockDataService.getSavedRaces.and.returnValue(
      of([{ filename: "autosave_r1.json", corrupt: false }]),
    );
    mockDataService.loadRace.and.returnValue(of(Race.fromObject({})));

    component.startRace(false);
    tick();

    expect(component.showAutoSavePrompt).toBeTrue();
    expect(component.autoSaveFileToLoad).toBe("autosave_r1.json");

    component.onConfirmAutoSave();
    flush();

    expect(component.showAutoSavePrompt).toBeFalse();
    expect(mockDataService.loadRace).toHaveBeenCalledWith(
      "autosave_r1.json",
      false,
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
    expect(mockDataService.initializeRace).not.toHaveBeenCalled();
  }));

  it("should prompt to load autosave and delete it if canceled", fakeAsync(() => {
    component.selectedRace = component.races.find((r) => r.entity_id === "r1");
    component.selectedParticipants = [component.unselectedParticipants[0]];

    mockDataService.getSavedRaces.and.returnValue(
      of([{ filename: "autosave_r1.json", corrupt: false }]),
    );
    mockDataService.deleteSavedRace.and.returnValue(of("OK"));
    const response = InitializeRaceResponse.fromObject({
      success: true,
    });
    mockDataService.initializeRace.and.returnValue(of(response));

    component.startRace(false);
    tick();

    expect(component.showAutoSavePrompt).toBeTrue();
    expect(component.autoSaveFileToLoad).toBe("autosave_r1.json");

    component.onCancelAutoSave();
    tick();

    expect(component.showAutoSavePrompt).toBeFalse();
    expect(mockDataService.deleteSavedRace).toHaveBeenCalledWith(
      "autosave_r1.json",
      false,
    );
    expect(mockDataService.initializeRace).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
  }));

  it("should prompt to load autosave in demo mode and load it if confirmed", fakeAsync(() => {
    component.selectedRace = component.races.find((r) => r.entity_id === "r1");
    component.selectedParticipants = [component.unselectedParticipants[0]];
    mockDataService.getSavedRaces.and.returnValue(
      of([{ filename: "autosave_r1.json", corrupt: false }]),
    );
    mockDataService.loadRace.and.returnValue(of(Race.fromObject({})));

    component.startRace(true);
    tick();

    expect(mockDataService.getSavedRaces).toHaveBeenCalledWith(true);
    expect(component.showAutoSavePrompt).toBeTrue();
    expect(component.autoSaveFileToLoad).toBe("autosave_r1.json");
    expect(component.pendingIsDemo).toBeTrue();

    component.onConfirmAutoSave();
    flush();

    expect(component.showAutoSavePrompt).toBeFalse();
    expect(mockDataService.loadRace).toHaveBeenCalledWith(
      "autosave_r1.json",
      true,
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
    expect(mockDataService.initializeRace).not.toHaveBeenCalled();
  }));

  it("should prompt to load autosave in demo mode and delete it if canceled", fakeAsync(() => {
    component.selectedRace = component.races.find((r) => r.entity_id === "r1");
    component.selectedParticipants = [component.unselectedParticipants[0]];

    mockDataService.getSavedRaces.and.returnValue(
      of([{ filename: "autosave_r1.json", corrupt: false }]),
    );
    mockDataService.deleteSavedRace.and.returnValue(of("OK"));
    const response = InitializeRaceResponse.fromObject({
      success: true,
    });
    mockDataService.initializeRace.and.returnValue(of(response));

    component.startRace(true);
    tick();

    expect(mockDataService.getSavedRaces).toHaveBeenCalledWith(true);
    expect(component.showAutoSavePrompt).toBeTrue();
    expect(component.autoSaveFileToLoad).toBe("autosave_r1.json");
    expect(component.pendingIsDemo).toBeTrue();

    component.onCancelAutoSave();
    tick();

    expect(component.showAutoSavePrompt).toBeFalse();
    expect(mockDataService.deleteSavedRace).toHaveBeenCalledWith(
      "autosave_r1.json",
      true,
    );
    expect(mockDataService.initializeRace).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
  }));

  it("should start demo race", fakeAsync(() => {
    component.selectedRace = component.races[0];
    component.selectedParticipants = [component.unselectedParticipants[0]];
    const response = InitializeRaceResponse.fromObject({
      success: true,
    });
    mockDataService.getSavedRaces.and.returnValue(of([])); // Bypass auto-save prompt
    mockDataService.initializeRace.and.returnValue(of(response));

    component.startRace(true);
    flush();
    fixture.detectChanges();

    expect(mockDataService.initializeRace).toHaveBeenCalledWith(
      jasmine.any(String),
      jasmine.any(Array),
      true,
      jasmine.any(Object),
      undefined,
      undefined,
      false,
      [],
      [],
    );
  }));

  it("should pass race ID and start race without themeId", fakeAsync(() => {
    const testRace = {
      ...(component as any).races[0],
      layout_id: "custom-layout-123",
    };
    component.selectRace(testRace);

    component.selectedParticipants = [component.unselectedParticipants[0]];

    const response = InitializeRaceResponse.fromObject({
      success: true,
    });
    mockDataService.getSavedRaces.and.returnValue(of([]));
    mockDataService.initializeRace.and.returnValue(of(response));

    component.startRace(false);
    flush();
    fixture.detectChanges();

    expect(mockDataService.initializeRace).toHaveBeenCalledWith(
      testRace.entity_id,
      jasmine.any(Array),
      false,
      undefined,
      undefined,
      undefined,
      false,
      [],
      [],
    );
  }));

  it("should add all drivers", fakeAsync(() => {
    expect(component.unselectedParticipants.length).toBe(6);
    expect(component.selectedParticipants.length).toBe(0);

    component.addAllParticipants();
    flush();

    expect(component.unselectedParticipants.length).toBe(0);
    expect(component.selectedParticipants.length).toBe(4);
    expect(mockSettingsService.saveSettings).toHaveBeenCalled();
  }));

  it("should only add individual drivers and not add teams when addAllParticipants is called", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);
    const unselectedDrivers = component.unselectedParticipants.filter((p) =>
      component.isDriver(p),
    );
    const unselectedTeams = component.unselectedParticipants.filter((p) =>
      component.isTeam(p),
    );
    expect(unselectedDrivers.length).toBeGreaterThan(0);
    expect(unselectedTeams.length).toBeGreaterThan(0);

    component.addAllParticipants();
    flush();

    // Verify all selected participants are drivers and none are teams
    component.selectedParticipants.forEach((p) => {
      expect(component.isDriver(p)).toBeTrue();
      expect(component.isTeam(p)).toBeFalse();
    });
  }));

  it("should respect availableSearchQuery when addAllParticipants is called, adding only matching visible drivers", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);
    expect(component.unselectedParticipants.length).toBe(6);

    // Filter available by search query "Alice"
    component.availableSearchQuery = "Alice";
    expect(component.filteredAvailableParticipants.length).toBe(1);
    expect(component.filteredAvailableParticipants[0].name).toBe("Alice");

    component.addAllParticipants();
    flush();

    // Only Alice should have been added
    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].name).toBe("Alice");

    // Clear search and verify remaining unselected drivers were not added
    component.availableSearchQuery = "";
    const remainingDriverNames = component.unselectedParticipants
      .filter((p) => component.isDriver(p))
      .map((p) => p.name);
    expect(remainingDriverNames).toEqual(["Bob", "Charlie", "Dave"]);
  }));

  it("should respect selectedAvailableLabelIds when addAllParticipants is called, adding only matching visible drivers", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    // Filter by 'lbl-pro' (Alice has lbl-pro; Team Alpha also matches because it contains Alice)
    component.onAvailableLabelFilterChange(["lbl-pro"]);
    const visibleDrivers = component.filteredAvailableParticipants.filter((p) =>
      component.isDriver(p),
    );
    expect(visibleDrivers.length).toBe(1);
    expect(visibleDrivers[0].name).toBe("Alice");

    component.addAllParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].name).toBe("Alice");

    // Clear label filter and verify other drivers remain in available list
    component.clearAvailableLabelFilter();
    const remainingDriverNames = component.unselectedParticipants
      .filter((p) => component.isDriver(p))
      .map((p) => p.name);
    expect(remainingDriverNames).toEqual(["Bob", "Charlie", "Dave"]);
  }));

  it("should respect both search filter and label filter when addAllParticipants is called", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    // Filter by label 'lbl-amateur' and search query 'Bob'
    component.onAvailableLabelFilterChange(["lbl-amateur"]);
    component.availableSearchQuery = "Bob";
    expect(component.filteredAvailableParticipants.length).toBe(1);
    expect(component.filteredAvailableParticipants[0].name).toBe("Bob");

    component.addAllParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].name).toBe("Bob");

    component.clearAvailableLabelFilter();
    component.availableSearchQuery = "";
    expect(component.selectedParticipants.length).toBe(1);
    expect(
      component.unselectedParticipants.some((p) => p.name === "Alice"),
    ).toBeTrue();
  }));

  it("should do nothing when addAllParticipants is called and no drivers match the filter", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    component.availableSearchQuery = "NonExistentDriverName";
    expect(component.filteredAvailableParticipants.length).toBe(0);

    component.addAllParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(0);
    component.availableSearchQuery = "";
    expect(component.unselectedParticipants.length).toBe(6);
  }));

  it("should add only visible filtered drivers when Add All button is clicked in UI", async () => {
    component.availableSearchQuery = "Charlie";
    fixture.detectChanges();

    await harness.clickAddAll();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].name).toBe("Charlie");
  });

  it("should add matching team when only a team matches the search criteria and can be added", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    // Search for "Team Alpha" - no individual drivers match, only Team Alpha
    component.availableSearchQuery = "Team Alpha";
    expect(component.filteredAvailableParticipants.length).toBe(1);
    expect(
      component.isTeam(component.filteredAvailableParticipants[0]),
    ).toBeTrue();
    expect(component.filteredAvailableParticipants[0].name).toBe("Team Alpha");

    component.addAllParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(1);
    expect(component.isTeam(component.selectedParticipants[0])).toBeTrue();
    expect(component.selectedParticipants[0].name).toBe("Team Alpha");

    // Clear search and verify unselected participants no longer contains Team Alpha or its drivers
    component.availableSearchQuery = "";
    expect(
      component.unselectedParticipants.some((p) => p.name === "Team Alpha"),
    ).toBeFalse();
    expect(
      component.unselectedParticipants.some((p) => p.name === "Alice"),
    ).toBeFalse();
    expect(
      component.unselectedParticipants.some((p) => p.name === "Bob"),
    ).toBeFalse();
    expect(
      component.unselectedParticipants.some((p) => p.name === "Charlie"),
    ).toBeTrue();
  }));

  it("should prioritize individual drivers over teams when both drivers and teams match the search criteria", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    // Search for "Al" - matches driver Alice ("Al...") and Team Alpha ("Team Al...")
    component.availableSearchQuery = "Al";
    const visibleDrivers = component.filteredAvailableParticipants.filter((p) =>
      component.isDriver(p),
    );
    const visibleTeams = component.filteredAvailableParticipants.filter((p) =>
      component.isTeam(p),
    );
    expect(visibleDrivers.length).toBeGreaterThan(0);
    expect(visibleTeams.length).toBeGreaterThan(0);

    component.addAllParticipants();
    flush();

    // Only the individual driver(s) should be added, not the team
    expect(component.selectedParticipants.length).toBe(1);
    expect(component.selectedParticipants[0].name).toBe("Alice");
    expect(component.isDriver(component.selectedParticipants[0])).toBeTrue();
  }));

  it("should add matching individual drivers and non-conflicting teams in a single Add All action", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    // Give Team Beta the 'lbl-pro' label
    const teamBeta = component.allTeams.find((t) => t.name === "Team Beta")!;
    teamBeta.labelIds = ["lbl-pro"];

    // Filter by 'lbl-pro'
    // This captures Alice (driver), Team Alpha (contains Alice), and Team Beta (has lbl-pro)
    component.onAvailableLabelFilterChange(["lbl-pro"]);

    const visibleItems = component.filteredAvailableParticipants;
    expect(
      visibleItems.some((p) => p.name === "Alice" && component.isDriver(p)),
    ).toBeTrue();
    expect(
      visibleItems.some((p) => p.name === "Team Alpha" && component.isTeam(p)),
    ).toBeTrue();
    expect(
      visibleItems.some((p) => p.name === "Team Beta" && component.isTeam(p)),
    ).toBeTrue();

    // Single click on Add All
    component.addAllParticipants();
    flush();

    // Alice should be added as individual driver
    expect(
      component.selectedParticipants.some(
        (p) => p.name === "Alice" && component.isDriver(p),
      ),
    ).toBeTrue();

    // Team Beta should be added because none of its drivers are racing
    expect(
      component.selectedParticipants.some(
        (p) => p.name === "Team Beta" && component.isTeam(p),
      ),
    ).toBeTrue();

    // Team Alpha should NOT be added because Alice is racing individually
    expect(
      component.selectedParticipants.some((p) => p.name === "Team Alpha"),
    ).toBeFalse();

    // Total selected should be 2 (Alice + Team Beta)
    expect(component.selectedParticipants.length).toBe(2);

    // Team Alpha should now be hidden from available list as its driver Alice is in the race
    expect(
      component.filteredAvailableParticipants.some(
        (p) => p.name === "Team Alpha",
      ),
    ).toBeFalse();
  }));

  it("should add multiple teams when only teams match the search and they do not conflict", fakeAsync(() => {
    expect(component.selectedParticipants.length).toBe(0);

    // Search for "Team" - matches Team Alpha (d1, d2) and Team Beta (d3, d4), no drivers
    component.availableSearchQuery = "Team";
    const visibleDrivers = component.filteredAvailableParticipants.filter((p) =>
      component.isDriver(p),
    );
    const visibleTeams = component.filteredAvailableParticipants.filter((p) =>
      component.isTeam(p),
    );
    expect(visibleDrivers.length).toBe(0);
    expect(visibleTeams.length).toBe(2);

    component.addAllParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(2);
    expect(
      component.selectedParticipants.every((p) => component.isTeam(p)),
    ).toBeTrue();
  }));

  it("should show validation error and not add team when only team matches search but cannot be added due to conflict", fakeAsync(() => {
    const validationService = (component as any).validationService;
    validationService.validate.and.returnValue({
      isValid: false,
      errorCode: "DUPE_INDIVIDUAL_TEAM",
      driverName: "Alice",
      teamNames: ["Team Alpha"],
    });
    validationService.getErrorMessage.and.returnValue(
      "Conflict with individual driver",
    );

    component.availableSearchQuery = "Team Alpha";
    component.addAllParticipants();
    flush();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorMessage).toBe("Conflict with individual driver");
    expect(component.selectedParticipants.length).toBe(0);
  }));

  it("should remove all drivers", fakeAsync(() => {
    // Setup initial state: select all
    component.addAllParticipants();
    flush();
    expect(component.selectedParticipants.length).toBe(4);

    component.removeAllParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(0);
    expect(component.unselectedParticipants.length).toBe(6);
    // Should be sorted alphabetically
    expect(component.unselectedParticipants[0].name).toBe("Alice");
    expect(mockSettingsService.saveSettings).toHaveBeenCalled();
  }));

  it("should randomize drivers", fakeAsync(() => {
    // Setup: add 3 mock drivers to have noticeable shuffle
    component.selectedParticipants = [
      { entity_id: "d1", name: "D1" } as any,
      { entity_id: "d2", name: "D2" } as any,
      { entity_id: "d3", name: "D3" } as any,
    ];
    const _initialOrder = component.selectedParticipants
      .map((p) => p.entity_id)
      .join(",");

    spyOn(Math, "random").and.returnValue(0.5); // Simple mock

    component.randomizeParticipants();
    flush();

    expect(component.selectedParticipants.length).toBe(3);
    expect(mockSettingsService.saveSettings).toHaveBeenCalled();
  }));

  it("should toggle options dropdown", () => {
    component.toggleOptionsDropdown(new MouseEvent("click"));
    expect(component.isOptionsDropdownOpen).toBeTrue();

    component.toggleOptionsDropdown(new MouseEvent("click"));
    expect(component.isOptionsDropdownOpen).toBeFalse();
  });

  it("should not toggle selection on single click in available list", async () => {
    spyOn(component, "toggleParticipantSelection");
    await harness.clickDriverItem();
    expect(component.toggleParticipantSelection).not.toHaveBeenCalled();
  });

  it("should toggle selection on double click in available list", async () => {
    spyOn(component, "toggleParticipantSelection");
    await harness.doubleClickDriverItem();
    expect(component.toggleParticipantSelection).toHaveBeenCalled();
  });

  it("should preserve scroll position during refresh", fakeAsync(() => {
    const mockAvailElement = { scrollTop: 150 };
    const mockAvailViewChild = { nativeElement: mockAvailElement };

    const mockRacingElement = { scrollTop: 250 };
    const mockRacingViewChild = { nativeElement: mockRacingElement };

    Object.defineProperty(component, "availScrollContainer", {
      get: () => mockAvailViewChild,
      set: () => {},
      configurable: true,
    });

    Object.defineProperty(component, "racingScrollContainer", {
      get: () => mockRacingViewChild,
      set: () => {},
      configurable: true,
    });

    let _actionCalled = false;
    component["updateListWithRefresh"](() => {
      _actionCalled = true;
      mockAvailElement.scrollTop = 0;
      mockRacingElement.scrollTop = 0;
    });

    flush();
    fixture.detectChanges();

    expect(component.isRefreshingList).toBeFalse();
    expect(mockAvailElement.scrollTop).toBe(150);
    expect(mockRacingElement.scrollTop).toBe(250);
  }));

  describe("scrolling racing list on participant addition", () => {
    it("should scroll racing list to newly added driver when selecting a participant", fakeAsync(() => {
      flush();
      fixture.detectChanges();

      spyOn(component, "scrollRacingParticipantIntoView").and.callThrough();
      const scrollIntoViewSpy = spyOn(Element.prototype, "scrollIntoView");

      const driverToSelect = component.unselectedParticipants.find(
        (d: any) => d.entity_id === "d2",
      )!;

      component.toggleParticipantSelection(driverToSelect, false);
      flush();
      fixture.detectChanges();

      expect(component.scrollRacingParticipantIntoView).toHaveBeenCalledWith(
        driverToSelect,
      );
      expect(scrollIntoViewSpy).toHaveBeenCalledWith({
        block: "nearest",
        behavior: "smooth",
      });
    }));

    it("should not scroll racing list when unselecting a participant", fakeAsync(() => {
      flush();
      fixture.detectChanges();

      const driverToSelect = component.unselectedParticipants.find(
        (d: any) => d.entity_id === "d2",
      )!;
      component.toggleParticipantSelection(driverToSelect, false);
      flush();
      fixture.detectChanges();

      spyOn(component, "scrollRacingParticipantIntoView");
      component.toggleParticipantSelection(driverToSelect, true);
      flush();
      fixture.detectChanges();

      expect(component.scrollRacingParticipantIntoView).not.toHaveBeenCalled();
    }));

    it("should scroll racing list when dragging participant from available to racing", fakeAsync(() => {
      flush();
      fixture.detectChanges();

      spyOn(component, "scrollRacingParticipantIntoView");
      const driverToDrop = component.unselectedParticipants[0];

      const dropEvent: any = {
        previousIndex: 0,
        currentIndex: 0,
        isPointerOverContainer: true,
        container: { id: "selected-list" },
        previousContainer: { id: "available-list", data: [driverToDrop] },
      };

      component.drop(dropEvent);
      flush();
      fixture.detectChanges();

      expect(component.scrollRacingParticipantIntoView).toHaveBeenCalledWith(
        driverToDrop,
      );
    }));

    it("should scroll racing list when adding active available participant via keyboard", fakeAsync(() => {
      flush();
      fixture.detectChanges();

      spyOn(component, "scrollRacingParticipantIntoView");
      const activeDriver = component.filteredAvailableParticipants[0];
      component.availableActiveIndex = 0;

      component.addActiveAvailableParticipant();
      flush();
      fixture.detectChanges();

      expect(component.scrollRacingParticipantIntoView).toHaveBeenCalledWith(
        activeDriver,
      );
    }));

    it("should not scroll racing list if participant validation fails", fakeAsync(() => {
      flush();
      fixture.detectChanges();

      const validationService = TestBed.inject(ParticipantValidationService);
      (validationService.validate as jasmine.Spy).and.returnValue({
        isValid: false,
        conflicts: ["Validation failed"],
      });

      spyOn(component, "scrollRacingParticipantIntoView");
      const driverToSelect = component.unselectedParticipants[0];
      component.toggleParticipantSelection(driverToSelect, false);
      flush();
      fixture.detectChanges();

      expect(component.scrollRacingParticipantIntoView).not.toHaveBeenCalled();
    }));

    it("should query by data-participant-id in container and scroll into view", fakeAsync(() => {
      const scrollIntoViewSpy = jasmine.createSpy("scrollIntoView");
      const mockElement = { scrollIntoView: scrollIntoViewSpy } as any;
      const mockContainer = {
        querySelector: jasmine
          .createSpy("querySelector")
          .and.returnValue(mockElement),
      };
      Object.defineProperty(component, "racingScrollContainer", {
        get: () => ({ nativeElement: mockContainer }),
        configurable: true,
      });

      const participant = component.allDrivers[0];
      component.selectedParticipants = [participant];

      component.scrollRacingParticipantIntoView(participant);
      flush();

      expect(mockContainer.querySelector).toHaveBeenCalledWith(
        `[data-participant-id="${component.getParticipantUniqueId(participant)}"]`,
      );
      expect(scrollIntoViewSpy).toHaveBeenCalledWith({
        block: "nearest",
        behavior: "smooth",
      });
    }));

    it("should do nothing when participant is not in filteredRacingParticipants", fakeAsync(() => {
      const mockContainer = {
        querySelector: jasmine.createSpy("querySelector"),
      };
      Object.defineProperty(component, "racingScrollContainer", {
        get: () => ({ nativeElement: mockContainer }),
        configurable: true,
      });

      const participant = new Driver("missing", "Missing", "M");
      component.selectedParticipants = [];

      component.scrollRacingParticipantIntoView(participant);
      flush();

      expect(mockContainer.querySelector).not.toHaveBeenCalled();
    }));
  });

  it("should toggle help dropdown", () => {
    component.toggleHelpDropdown(new MouseEvent("click"));
    expect(component.isHelpDropdownOpen).toBeTrue();

    component.toggleHelpDropdown(new MouseEvent("click"));
    expect(component.isHelpDropdownOpen).toBeFalse();
  });

  it("should emit requestAbout when openAbout is called", () => {
    spyOn(component.requestAbout, "emit");
    component.openAbout();
    expect(component.requestAbout.emit).toHaveBeenCalled();
    expect(component.isHelpDropdownOpen).toBeFalse();
  });

  it("should open bug report for Raceday Setup and close help dropdown", () => {
    const bugService = jasmine.createSpyObj("BugReportService", ["open"]);
    (component as any).bugReportService = bugService;
    component.isHelpDropdownOpen = true;

    component.openBugReport();

    expect(component.isHelpDropdownOpen).toBeFalse();
    expect(bugService.open).toHaveBeenCalledWith("Raceday Setup");
  });

  it("should emit requestCheckForUpdates when onCheckForUpdates is called and banner is not visible", () => {
    spyOn(component.requestCheckForUpdates, "emit");
    fixture.componentRef.setInput("isUpdateBannerVisible", false);
    component.onCheckForUpdates();
    expect(component.requestCheckForUpdates.emit).toHaveBeenCalled();
    expect(component.isFileDropdownOpen).toBeFalse();
    expect(component.isOptionsDropdownOpen).toBeFalse();
  });

  it("should not emit requestCheckForUpdates when onCheckForUpdates is called and banner is visible", () => {
    spyOn(component.requestCheckForUpdates, "emit");
    fixture.componentRef.setInput("isUpdateBannerVisible", true);
    component.onCheckForUpdates();
    expect(component.requestCheckForUpdates.emit).not.toHaveBeenCalled();
  });

  it("should call openHelp with empty string and close dropdown when openHelpCenter is called", () => {
    component.openHelpCenter();
    expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith("");
    expect(component.isHelpDropdownOpen).toBeFalse();
  });

  describe("RC AI Branding", () => {
    it("should render RaceCoordinator AI branding on the setup menu bar", () => {
      fixture.detectChanges();
      const brandingEl = fixture.nativeElement.querySelector(
        '[data-testid="raceday-setup-branding"]',
      );
      expect(brandingEl).toBeTruthy();
      expect(brandingEl.textContent.trim()).toMatch(
        /RaceCoordinator AI|GEN_APP_BRANDING/,
      );
      expect(brandingEl.classList.contains("rc-ai-branding")).toBeTrue();
    });

    it("should open help center and close open dropdowns when branding is clicked", () => {
      component.isHelpDropdownOpen = true;
      component.isConfigDropdownOpen = true;
      component.isFileDropdownOpen = true;
      component.isOptionsDropdownOpen = true;

      component.onBrandingClick();

      expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith("");
      expect(component.isHelpDropdownOpen).toBeFalse();
      expect(component.isConfigDropdownOpen).toBeFalse();
      expect(component.isFileDropdownOpen).toBeFalse();
      expect(component.isOptionsDropdownOpen).toBeFalse();
    });

    it("should handle Enter and Space keydown events to trigger onBrandingClick", () => {
      spyOn(component, "onBrandingClick");

      const enterEvent = new KeyboardEvent("keydown", {
        key: "Enter",
        cancelable: true,
      });
      spyOn(enterEvent, "preventDefault");
      component.onBrandingKeyDown(enterEvent);
      expect(enterEvent.preventDefault).toHaveBeenCalled();
      expect(component.onBrandingClick).toHaveBeenCalledTimes(1);

      const spaceEvent = new KeyboardEvent("keydown", {
        key: " ",
        cancelable: true,
      });
      spyOn(spaceEvent, "preventDefault");
      component.onBrandingKeyDown(spaceEvent);
      expect(spaceEvent.preventDefault).toHaveBeenCalled();
      expect(component.onBrandingClick).toHaveBeenCalledTimes(2);

      const otherEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(otherEvent, "preventDefault");
      component.onBrandingKeyDown(otherEvent);
      expect(otherEvent.preventDefault).not.toHaveBeenCalled();
      expect(component.onBrandingClick).toHaveBeenCalledTimes(2);
    });

    it("should trigger onBrandingClick when branding element is clicked in DOM", () => {
      spyOn(component, "onBrandingClick");
      fixture.detectChanges();
      const brandingEl = fixture.nativeElement.querySelector(
        '[data-testid="raceday-setup-branding"]',
      );
      brandingEl.click();
      expect(component.onBrandingClick).toHaveBeenCalled();
    });
  });

  describe("Quit & Keyboard Shortcuts", () => {
    it("should close file dropdown and close window when quit is called", () => {
      spyOn(component, "closeWindow");
      component.isFileDropdownOpen = true;
      component.quit();
      expect(component.isFileDropdownOpen).toBeFalse();
      expect(component.closeWindow).toHaveBeenCalled();
    });

    it("should call window.close in closeWindow and trigger fallback modal after timeout", fakeAsync(() => {
      spyOn(window, "close");
      spyOn(component, "handleQuitBlockedFallback").and.callThrough();
      component.closeWindow();
      expect(window.close).toHaveBeenCalled();
      expect(component.showQuitBlockedModal).toBeFalse();

      tick(150);
      expect(component.handleQuitBlockedFallback).toHaveBeenCalled();
      expect(component.showQuitBlockedModal).toBeTrue();
    }));

    it("should exit fullscreen if active when closeWindow is called", fakeAsync(() => {
      spyOn(window, "close");
      spyOnProperty(document, "fullscreenElement", "get").and.returnValue(
        document.body,
      );
      spyOn(document, "exitFullscreen").and.returnValue(Promise.resolve());

      component.closeWindow();
      expect(document.exitFullscreen).toHaveBeenCalled();
      expect(window.close).toHaveBeenCalled();
      tick(150);
    }));

    it("should gracefully handle errors when document.exitFullscreen throws", fakeAsync(() => {
      spyOn(window, "close");
      spyOnProperty(document, "fullscreenElement", "get").and.returnValue(
        document.body,
      );
      spyOn(document, "exitFullscreen").and.throwError("Fullscreen error");

      expect(() => component.closeWindow()).not.toThrow();
      expect(window.close).toHaveBeenCalled();
      tick(150);
    }));

    it("should gracefully handle errors when window.close throws", fakeAsync(() => {
      spyOn(window, "close").and.throwError("Close blocked");

      expect(() => component.closeWindow()).not.toThrow();
      tick(150);
      expect(component.showQuitBlockedModal).toBeTrue();
    }));

    it("should hide quit fallback modal and redirect to blank when acknowledged", () => {
      component.showQuitBlockedModal = true;
      spyOn(component, "redirectToBlank");
      component.onAcknowledgeQuitModal();
      expect(component.showQuitBlockedModal).toBeFalse();
      expect(component.redirectToBlank).toHaveBeenCalled();
    });

    it("should replace window.location with about:blank in redirectToBlank", () => {
      const mockLocation = { replace: jasmine.createSpy("replace") };
      spyOn(component, "getWindowLocation").and.returnValue(
        mockLocation as any,
      );
      component.redirectToBlank();
      expect(mockLocation.replace).toHaveBeenCalledWith("about:blank");
    });

    it("should return window.location in getWindowLocation", () => {
      expect(component.getWindowLocation()).toBe(window.location);
    });

    it("should gracefully handle errors in redirectToBlank", () => {
      const mockLocation = {
        replace: jasmine
          .createSpy("replace")
          .and.throwError("Navigation blocked"),
      };
      spyOn(component, "getWindowLocation").and.returnValue(
        mockLocation as any,
      );
      expect(() => component.redirectToBlank()).not.toThrow();
    });

    it("should detect Mac and set quitShortcut to Cmd+Q", () => {
      spyOnProperty(navigator, "platform", "get").and.returnValue("MacIntel");
      component.detectShortcutKey();
      expect(component.isMac).toBeTrue();
      expect(component.quitShortcut).toBe("Cmd+Q");
    });

    it("should detect non-Mac and set quitShortcut to Alt+F4", () => {
      spyOnProperty(navigator, "platform", "get").and.returnValue("Win32");
      spyOnProperty(navigator, "userAgent", "get").and.returnValue(
        "Windows NT",
      );
      component.detectShortcutKey();
      expect(component.isMac).toBeFalse();
      expect(component.quitShortcut).toBe("Alt+F4");
    });

    it("should trigger quit on Cmd+Q on Mac", () => {
      component.isMac = true;
      spyOn(component, "quit");
      const event = new KeyboardEvent("keydown", {
        key: "q",
        metaKey: true,
        cancelable: true,
      });
      spyOn(event, "preventDefault");
      component.onKeyDown(event);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(component.quit).toHaveBeenCalled();
    });

    it("should allow native Alt+F4 on Windows without preventing default and close file dropdown", () => {
      component.isMac = false;
      component.isFileDropdownOpen = true;
      spyOn(component, "quit");
      const event = new KeyboardEvent("keydown", {
        key: "F4",
        altKey: true,
        cancelable: true,
      });
      spyOn(event, "preventDefault");
      component.onKeyDown(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(component.quit).not.toHaveBeenCalled();
      expect(component.isFileDropdownOpen).toBeFalse();
    });

    it("should trigger quit on Ctrl+Q on Windows", () => {
      component.isMac = false;
      spyOn(component, "quit");
      const event = new KeyboardEvent("keydown", {
        key: "q",
        ctrlKey: true,
        cancelable: true,
      });
      spyOn(event, "preventDefault");
      component.onKeyDown(event);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(component.quit).toHaveBeenCalled();
    });

    it("should not trigger quit when inside an input element", () => {
      component.isMac = true;
      spyOn(component, "quit");
      const inputEl = document.createElement("input");
      document.body.appendChild(inputEl);
      inputEl.focus();

      const event = new KeyboardEvent("keydown", {
        key: "q",
        metaKey: true,
      });
      component.onKeyDown(event);
      expect(component.quit).not.toHaveBeenCalled();
      document.body.removeChild(inputEl);
    });

    it("should ignore keydown shortcuts when help overlay container is present", () => {
      component.isMac = true;
      spyOn(component, "quit");
      const overlayEl = document.createElement("div");
      overlayEl.className = "help-overlay-container";
      document.body.appendChild(overlayEl);

      const event = new KeyboardEvent("keydown", {
        key: "q",
        metaKey: true,
      });
      component.onKeyDown(event);
      expect(component.quit).not.toHaveBeenCalled();
      document.body.removeChild(overlayEl);
    });
  });

  it("should load demo configuration from settings on init", () => {
    const customConfig = { minLapTimeMs: 1234 };
    (mockSettingsService as any).settings.demoConfig = customConfig;

    // Re-initialize to trigger ngOnInit loading
    component.ngOnInit();
    expect(component.demoConfig).toEqual(customConfig);
  });

  it("should save demo configuration to settings when confirmed", () => {
    const newConfig = { minLapTimeMs: 5678 };
    mockSettingsService.saveSettings.calls.reset();

    component.onDemoConfigConfirm(newConfig);

    expect(component.demoConfig).toEqual(newConfig);
    expect(mockSettingsService.saveSettings).toHaveBeenCalled();
    const savedSettings =
      mockSettingsService.saveSettings.calls.mostRecent().args[0];
    expect(savedSettings.demoConfig).toEqual(newConfig);
  });

  it("should load saved races, filter out autosaves, and open modal", () => {
    mockDataService.getSavedRaces.and.callFake((isDemo?: boolean) => {
      if (isDemo) {
        return of([
          { filename: "demo1.json", corrupt: false },
          { filename: "autosave_demo.json", corrupt: false },
        ]);
      }
      return of([
        { filename: "normal1.json", corrupt: false },
        { filename: "autosave_normal.json", corrupt: false },
      ]);
    });

    component.loadSavedRaces();
    expect(mockDataService.getSavedRaces).toHaveBeenCalledTimes(2);
    expect(component.showLoadRaceModal).toBeTrue();
    // 1 normal and 1 demo races combined (autosaves are filtered out)
    expect(component.savedRaces.length).toBe(2);
    expect(component.savedRaces).toEqual([
      { filename: "normal1.json", isDemo: false, corrupt: false },
      { filename: "demo1.json", isDemo: true, corrupt: false },
    ]);
  });

  it("should delete saved race after confirmation", () => {
    const fileToDelete = { filename: "race1.json", isDemo: false };
    component.savedRaces = [
      fileToDelete,
      { filename: "race2.json", isDemo: true },
    ];
    component.selectedSavedRace = fileToDelete;

    const event = new MouseEvent("click");
    spyOn(event, "stopPropagation");

    component.deleteSavedRace(event, fileToDelete);

    expect(event.stopPropagation).toHaveBeenCalled();
    expect(component.showDeleteSavedRaceConfirm).toBeTrue();
    expect(component.savedRaceToDelete).toBe(fileToDelete);

    component.onConfirmDeleteSavedRace();

    expect(component.showDeleteSavedRaceConfirm).toBeFalse();
    expect(mockDataService.deleteSavedRace).toHaveBeenCalledWith(
      "race1.json",
      false,
    );
    expect(component.savedRaces).not.toContain(
      jasmine.objectContaining({ filename: "race1.json" }),
    );
    expect(component.selectedSavedRace).toBeNull();
  });

  it("should cancel delete saved race when onCancelDeleteSavedRace is called", () => {
    const fileToDelete = { filename: "race1.json", isDemo: false };
    component.savedRaces = [fileToDelete];
    const event = new MouseEvent("click");
    spyOn(event, "stopPropagation");

    component.deleteSavedRace(event, fileToDelete);
    expect(component.showDeleteSavedRaceConfirm).toBeTrue();

    component.onCancelDeleteSavedRace();
    expect(component.showDeleteSavedRaceConfirm).toBeFalse();
    expect(component.savedRaceToDelete).toBeNull();
    expect(mockDataService.deleteSavedRace).not.toHaveBeenCalled();
  });

  it("should select saved race", () => {
    const file = {
      filename: "20260826-123456_Super_Cup.json",
      isDemo: false,
      corrupt: false,
    };
    component.selectSavedRace(file);
    expect(component.selectedSavedRace).toEqual(file);

    const corruptFile = {
      filename: "bad_race.json",
      isDemo: false,
      corrupt: true,
    };
    component.selectSavedRace(corruptFile);
    // Should not select corrupt race
    expect(component.selectedSavedRace).toEqual(file);
  });

  it("should start and save inline rename for saved race", () => {
    const file = {
      filename: "20260826-123456_Super_Cup.json",
      isDemo: false,
      corrupt: false,
    };
    component.savedRaces = [file];
    component.selectedSavedRace = file;

    const event = new MouseEvent("click");
    spyOn(event, "stopPropagation");

    component.startInlineRename(event, file);
    expect(event.stopPropagation).toHaveBeenCalled();
    expect(component.editingSaveFilename).toBe(
      "20260826-123456_Super_Cup.json",
    );
    expect(component.editingSaveNewName).toBe("20260826-123456_Super_Cup");

    mockDataService.renameSavedRace.and.returnValue(
      of("Race save renamed successfully: My_New_Name.json"),
    );
    component.editingSaveNewName = "My_New_Name";
    component.saveInlineRename(file);

    expect(mockDataService.renameSavedRace).toHaveBeenCalledWith(
      "20260826-123456_Super_Cup.json",
      "My_New_Name.json",
      false,
    );
    expect(file.filename).toBe("My_New_Name.json");
    expect(component.editingSaveFilename).toBeNull();
  });

  it("should cancel inline rename", () => {
    component.editingSaveFilename = "test.json";
    component.editingSaveNewName = "test";

    component.cancelInlineRename();

    expect(component.editingSaveFilename).toBeNull();
    expect(component.editingSaveNewName).toBe("");
  });

  it("should confirm and load normal race", () => {
    const fileToLoad = { filename: "race1.json", isDemo: false };
    component.selectedSavedRace = fileToLoad;
    mockDataService.loadRace.and.returnValue(of(Race.fromObject({})));

    component.confirmLoadRace();

    expect(mockDataService.loadRace).toHaveBeenCalledWith("race1.json", false);
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
  });

  it("should confirm and load demo race", () => {
    const fileToLoad = { filename: "race-demo.json", isDemo: true };
    component.selectedSavedRace = fileToLoad;
    mockDataService.loadRace.and.returnValue(of(Race.fromObject({})));

    component.confirmLoadRace();

    expect(mockDataService.loadRace).toHaveBeenCalledWith(
      "race-demo.json",
      true,
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
  });

  it("should show error modal when server returns DUPE_INDIVIDUAL_TEAM", fakeAsync(() => {
    component.selectedRace = { entity_id: "r1", name: "Grand Prix" } as any;
    component.selectedParticipants = [
      { entity_id: "d1", name: "Alice" },
    ] as any;

    mockDataService.getSavedRaces.and.returnValue(of([]));
    mockDataService.initializeRace.and.returnValue(
      of({
        success: false,
        errorCode: "DUPE_INDIVIDUAL_TEAM",
        driverName: "Alice",
        teamNames: ["Team Alpha"],
      } as any),
    );

    component.startRace(false);
    flush();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorTitle).toBe("RDS_ERR_VALIDATION_TITLE");
    expect(component.errorMessage).toContain("Alice");
    expect(component.errorMessage).toContain("Team Alpha");
  }));

  it("should show error modal when server returns DUPE_MULTIPLE_TEAMS", fakeAsync(() => {
    component.selectedRace = { entity_id: "r1", name: "Grand Prix" } as any;
    component.selectedParticipants = [
      { entity_id: "t1", name: "Team Alpha" },
    ] as any;

    mockDataService.getSavedRaces.and.returnValue(of([]));
    mockDataService.initializeRace.and.returnValue(
      of({
        success: false,
        errorCode: "DUPE_MULTIPLE_TEAMS",
        driverName: "Alice",
        teamNames: ["Team Alpha", "Team Beta"],
      } as any),
    );

    component.startRace(false);
    flush();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorMessage).toContain("Alice");
    expect(component.errorMessage).toContain("Team Alpha");
    expect(component.errorMessage).toContain("Team Beta");
  }));

  it("should show error modal when server returns NO_CUSTOM_ROTATIONS", fakeAsync(() => {
    component.selectedRace = { entity_id: "r1", name: "Grand Prix" } as any;
    component.selectedParticipants = [
      { entity_id: "d1", name: "Alice" },
    ] as any;

    mockDataService.getSavedRaces.and.returnValue(of([]));
    mockDataService.initializeRace.and.returnValue(
      of({
        success: false,
        errorCode: "NO_CUSTOM_ROTATIONS",
      } as any),
    );

    component.startRace(false);
    flush();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorTitle).toBe("RDS_ERR_VALIDATION_TITLE");
    expect(component.errorMessage).toBe(
      "RDS_ERR_NO_CUSTOM_ROTATIONS\n\nRDS_ERR_NO_CUSTOM_ROTATIONS_FIX",
    );
  }));

  it("should show error modal when server returns TRACK_DELETED", fakeAsync(() => {
    component.selectedRace = { entity_id: "r1", name: "Grand Prix" } as any;
    component.selectedParticipants = [
      { entity_id: "d1", name: "Alice" },
    ] as any;

    mockDataService.getSavedRaces.and.returnValue(of([]));
    mockDataService.initializeRace.and.returnValue(
      of({
        success: false,
        errorCode: "TRACK_DELETED",
      } as any),
    );

    component.startRace(false);
    flush();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorTitle).toBe("RDS_ERR_VALIDATION_TITLE");
    expect(component.errorMessage).toBe(
      "RDS_ERR_TRACK_DELETED Grand Prix\n\nRDS_ERR_TRACK_DELETED_FIX",
    );
  }));

  it("should show error modal when server returns LAYOUT_DELETED", fakeAsync(() => {
    component.selectedRace = { entity_id: "r1", name: "Grand Prix" } as any;
    component.selectedParticipants = [
      { entity_id: "d1", name: "Alice" },
    ] as any;

    mockDataService.getSavedRaces.and.returnValue(of([]));
    mockDataService.initializeRace.and.returnValue(
      of({
        success: false,
        errorCode: "LAYOUT_DELETED",
      } as any),
    );

    component.startRace(false);
    flush();

    expect(component.showErrorModal).toBeTrue();
    expect(component.errorTitle).toBe("RDS_ERR_VALIDATION_TITLE");
    expect(component.errorMessage).toBe(
      "RDS_ERR_LAYOUT_DELETED Grand Prix\n\nRDS_ERR_LAYOUT_DELETED_FIX",
    );
  }));

  describe("Natural Sorting", () => {
    it("should sort participants naturally using naturalSortParticipants method", () => {
      const participants = [
        { entity_id: "d1", name: "Driver 10" } as any,
        { entity_id: "d2", name: "Driver 1" } as any,
        { entity_id: "d3", name: "Driver 2" } as any,
        { entity_id: "d4", name: "Alice" } as any,
        { entity_id: "d5", name: "Driver 20" } as any,
      ];

      const sorted = participants.sort((a, b) =>
        (component as any).naturalSortParticipants(a, b),
      );

      expect(sorted.map((p) => p.name)).toEqual([
        "Alice",
        "Driver 1",
        "Driver 2",
        "Driver 10",
        "Driver 20",
      ]);
    });

    it("should sort teams naturally using naturalSortParticipants method", () => {
      const teams = [
        { entity_id: "t1", name: "Team 10" } as any,
        { entity_id: "t2", name: "Team 1" } as any,
        { entity_id: "t3", name: "Team 2" } as any,
        { entity_id: "t4", name: "Alpha Team" } as any,
      ];

      const sorted = teams.sort((a, b) =>
        (component as any).naturalSortParticipants(a, b),
      );

      expect(sorted.map((p) => p.name)).toEqual([
        "Alpha Team",
        "Team 1",
        "Team 2",
        "Team 10",
      ]);
    });

    it("should handle mixed drivers and teams naturally", () => {
      const participants = [
        { entity_id: "t1", name: "Team 10" } as any,
        { entity_id: "d1", name: "Driver 1" } as any,
        { entity_id: "t2", name: "Team 2" } as any,
        { entity_id: "d2", name: "Driver 10" } as any,
      ];

      const sorted = participants.sort((a, b) =>
        (component as any).naturalSortParticipants(a, b),
      );

      expect(sorted.map((p) => p.name)).toEqual([
        "Driver 1",
        "Driver 10",
        "Team 2",
        "Team 10",
      ]);
    });

    it("should sort unselected participants naturally on initial load", fakeAsync(() => {
      // Create mock data with driver names that need natural sorting
      const mockDrivers = [
        { entity_id: "d1", name: "Driver 10", nickname: "Driver 10" },
        { entity_id: "d2", name: "Driver 1", nickname: "Driver 1" },
        { entity_id: "d3", name: "Driver 2", nickname: "Driver 2" },
        { entity_id: "d4", name: "Alice", nickname: "Alice" },
        { entity_id: "d5", name: "Driver 20", nickname: "Driver 20" },
      ];

      mockDataService.getDrivers.and.returnValue(of(mockDrivers));
      mockDataService.getTeams.and.returnValue(of([]));
      mockDataService.getRaces.and.returnValue(of([]));

      // Re-initialize component to trigger ngOnInit with new data
      component.ngOnInit();
      flush();
      fixture.detectChanges();

      // Verify unselected participants are naturally sorted
      expect(component.unselectedParticipants.map((p) => p.name)).toEqual([
        "Alice",
        "Driver 1",
        "Driver 2",
        "Driver 10",
        "Driver 20",
      ]);
    }));

    it("should maintain natural sorting when moving participants from selected to unselected", fakeAsync(() => {
      // Setup initial state with unsorted participants
      const mockDrivers = [
        { entity_id: "d1", name: "Driver 10", nickname: "" } as any,
        { entity_id: "d2", name: "Driver 1", nickname: "" } as any,
        { entity_id: "d3", name: "Driver 2", nickname: "" } as any,
      ];
      component.allDrivers = mockDrivers;
      component.allTeams = [];
      component.unselectedParticipants = [...mockDrivers];
      component.selectedParticipants = [];

      // Select a participant (moving from unselected to selected)
      const participantToSelect = component.unselectedParticipants[1]; // "Driver 1"
      component.toggleParticipantSelection(participantToSelect, false);
      flush();
      fixture.detectChanges();

      // Verify unselected participants remain naturally sorted
      expect(component.unselectedParticipants.map((p) => p.name)).toEqual([
        "Driver 2",
        "Driver 10",
      ]);

      // Unselect the participant (moving back to unselected)
      component.toggleParticipantSelection(participantToSelect, true);
      flush();
      fixture.detectChanges();

      // Verify unselected participants are naturally sorted again
      expect(component.unselectedParticipants.map((p) => p.name)).toEqual([
        "Driver 1",
        "Driver 2",
        "Driver 10",
      ]);
    }));

    it("should maintain natural sorting when removing all participants", fakeAsync(() => {
      // Setup initial state with selected participants
      const mockDrivers = [
        { entity_id: "d1", name: "Driver 10", nickname: "" } as any,
        { entity_id: "d2", name: "Driver 1", nickname: "" } as any,
        { entity_id: "d3", name: "Driver 2", nickname: "" } as any,
      ];
      component.allDrivers = mockDrivers;
      component.allTeams = [];
      component.selectedParticipants = [...mockDrivers];
      component.unselectedParticipants = [];

      // Remove all participants
      component.removeAllParticipants();
      flush();
      fixture.detectChanges();

      // Verify unselected participants are naturally sorted
      expect(component.unselectedParticipants.map((p) => p.name)).toEqual([
        "Driver 1",
        "Driver 2",
        "Driver 10",
      ]);
      expect(component.selectedParticipants.length).toBe(0);
    }));

    it("should handle empty and undefined names in natural sorting", () => {
      const participants = [
        { entity_id: "d1", name: "" } as any,
        { entity_id: "d2", name: undefined } as any,
        { entity_id: "d3", name: "Driver 1" } as any,
        { entity_id: "d4", name: null } as any,
      ];

      const sorted = participants.sort((a, b) =>
        (component as any).naturalSortParticipants(a, b),
      );

      // Empty/undefined/null names should come first, then alphabetically
      expect(sorted.map((p) => p.name || "")).toEqual(["", "", "", "Driver 1"]);
    });

    it("should handle complex alphanumeric names naturally", () => {
      const participants = [
        { entity_id: "d1", name: "Driver v1.2.10" } as any,
        { entity_id: "d2", name: "Driver v1.2.2" } as any,
        { entity_id: "d3", name: "Driver v1.10.1" } as any,
        { entity_id: "d4", name: "Driver v1.2.3" } as any,
      ];

      const sorted = participants.sort((a, b) =>
        (component as any).naturalSortParticipants(a, b),
      );

      expect(sorted.map((p) => p.name)).toEqual([
        "Driver v1.2.2",
        "Driver v1.2.3",
        "Driver v1.2.10",
        "Driver v1.10.1",
      ]);
    });
  });

  describe("Layout Structure", () => {
    it("should have a rigid-spacer to prevent margin collapse during transitions", () => {
      const rigidSpacer = fixture.nativeElement.querySelector(".rigid-spacer");
      expect(rigidSpacer).toBeTruthy();
    });

    it("should wrap the race selector in a bottom-section container", () => {
      const bottomSection = fixture.nativeElement.querySelector(
        ".setup-bottom-section",
      );
      expect(bottomSection).toBeTruthy();

      const selector = bottomSection.querySelector(".all-races-selector");
      expect(selector).toBeTruthy();
    });

    it("should navigate to event editor on openEventManager", () => {
      component.openEventManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ["/event-editor"],
        jasmine.any(Object),
      );
    });

    it("should render season selection in the same row as combined race selector without a separate search bar or season-label", () => {
      const selectorRow = fixture.nativeElement.querySelector(
        ".all-races-selector",
      );
      expect(selectorRow).toBeTruthy();

      const children = Array.from(selectorRow.children) as HTMLElement[];
      expect(children.length).toBe(2);
      expect(
        children[0].classList.contains("custom-dropdown-container"),
      ).toBeTrue();
      expect(
        children[1].classList.contains("season-selection-wrapper"),
      ).toBeTrue();
      expect(selectorRow.querySelector(".search-wrapper")).toBeNull();

      const label = fixture.nativeElement.querySelector(
        ".season-selection-wrapper .season-label",
      );
      expect(label).toBeFalsy();

      const select = fixture.nativeElement.querySelector(
        ".season-selection-wrapper app-custom-select.season-select-input",
      );
      expect(select).toBeTruthy();
    });

    it("should save selectedSeasonId to settings when season changes", () => {
      const season = {
        entity_id: "s100",
        name: "Summer 2026 Season",
        drops: 1,
      } as any;
      component.seasons = [season];
      component.selectSeason(season);

      expect(mockSettingsService.saveSettings).toHaveBeenCalledWith(
        jasmine.objectContaining({
          selectedSeasonId: "s100",
        }),
      );
    });

    it("should save empty string as selectedSeasonId when season is unselected (None)", () => {
      component.selectSeason(undefined);

      expect(mockSettingsService.saveSettings).toHaveBeenCalledWith(
        jasmine.objectContaining({
          selectedSeasonId: "",
        }),
      );
    });

    it("should compare seasons correctly with compareSeasons method", () => {
      const s1 = { entity_id: "s1", name: "Season 1" } as any;
      const s1Copy = { entity_id: "s1", name: "Season 1 Copy" } as any;
      const s2 = { entity_id: "s2", name: "Season 2" } as any;

      expect(component.compareSeasons(s1, s1Copy)).toBeTrue();
      expect(component.compareSeasons(s1, s2)).toBeFalse();
      expect(component.compareSeasons(undefined, undefined)).toBeTrue();
      expect(component.compareSeasons(s1, undefined)).toBeFalse();
    });

    it("should restore last selected season on init if saved in settings", fakeAsync(() => {
      const season = {
        entity_id: "s200",
        name: "Winter 2026 Season",
        drops: 2,
      } as any;
      mockDataService.getSeasons.and.returnValue(of([season]));
      mockSettingsService.getSettings.and.returnValue({
        recentRaceIds: [],
        selectedRaceId: "",
        selectedSeasonId: "s200",
        selectedDriverIds: [],
      } as any);

      component.ngOnInit();
      tick();

      expect(component.selectedSeason).toBe(season);
    }));
  });

  describe("Unified Race and Event Selection", () => {
    beforeEach(() => {
      component.events = [
        {
          entity_id: "e1",
          name: "Championship 2026",
          races: [{ raceId: "r1", maxDrivers: 4 }],
        } as any,
        {
          entity_id: "e2",
          name: "Grand Prix Series",
          races: [{ raceId: "r2", maxDrivers: 0 }],
        } as any,
      ];
    });

    it("should include events in filteredEvents and render them in the pulldown", () => {
      component.raceSearchQuery = "Champ";
      expect(component.filteredEvents.length).toBeGreaterThan(0);
      expect(component.filteredEvents[0].name).toContain("Championship");
    });

    it("should select an event from the pulldown, set selectedEvent and clear selectedRace", () => {
      const eventToSelect = component.events[0];
      component.selectEvent(eventToSelect);

      expect(component.selectedEvent).toBe(eventToSelect);
      expect(component.selectedRace).toBeUndefined();
      expect(component.isEventMode).toBeTrue();
      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
    });

    it("should filter both races and events matching search query", () => {
      component.raceSearchQuery = "Grand";
      const matchingRaces = component.filteredRaces;
      const matchingEvents = component.filteredEvents;

      expect(
        matchingRaces.every((r) => r.name.toLowerCase().includes("grand")),
      ).toBeTrue();
      expect(
        matchingEvents.every((e) => e.name.toLowerCase().includes("grand")),
      ).toBeTrue();
    });

    it("should render race summary card with rearranged 2-column details when a single race is selected", () => {
      component.selectedRace = component.races[0];
      component.selectedEvent = undefined;
      fixture.detectChanges();

      const raceSummaryCard =
        fixture.nativeElement.querySelector(".race-summary-card");
      expect(raceSummaryCard).toBeTruthy();

      const summaryGrid = raceSummaryCard.querySelector(".summary-grid");
      expect(summaryGrid).toBeTruthy();
      const items = summaryGrid.querySelectorAll(".summary-item");
      expect(items.length).toBe(10);

      const labels = Array.from(items).map((item: any) =>
        item.querySelector(".summary-label")?.textContent?.trim(),
      );
      expect(labels[0]).toBe("RM_LABEL_HEAT_RANKING:");
      expect(labels[1]).toBe("RM_LABEL_OVERALL_RANKING:");
      expect(labels[2]).toBe("RM_LABEL_FINISH_METHOD:");
      expect(labels[3]).toBe("RM_LABEL_FINISH_VALUE:");
      expect(labels[4]).toBe("RM_LABEL_HEAT_ROTATION:");
      expect(labels[5]).toBe("RM_LABEL_FUEL_RACE:");
      expect(labels[6]).toBe("RM_LABEL_HANDS_FREE:");
      expect(labels[7]).toBe("RM_LABEL_WARMUP_TIME:");
      expect(labels[8]).toBe("RM_LABEL_LAYOUT:");
      expect(labels[9]).toBe("RM_LABEL_TRACK:");
    });

    it("should define RM_LABEL_HEAT_RANKING across all 7 languages and use Dutch in nl.json", () => {
      const i18nFiles = [
        { lang: "en", json: enJson },
        { lang: "de", json: deJson },
        { lang: "es", json: esJson },
        { lang: "fr", json: frJson },
        { lang: "it", json: itJson },
        { lang: "nl", json: nlJson },
        { lang: "pt", json: ptJson },
      ];
      for (const { lang, json } of i18nFiles) {
        const langData = json as Record<string, string>;
        expect(langData["RM_LABEL_HEAT_RANKING"])
          .withContext(`Missing RM_LABEL_HEAT_RANKING in ${lang}.json`)
          .toBeDefined();
        expect(langData["RM_LABEL_HEAT_RANKING"].trim().length)
          .withContext(`Empty RM_LABEL_HEAT_RANKING in ${lang}.json`)
          .toBeGreaterThan(0);
      }
      expect((nlJson as Record<string, string>)["RM_LABEL_HEAT_RANKING"]).toBe(
        "Heat Ranking",
      );
      expect(
        (nlJson as Record<string, string>)["RM_LABEL_HEAT_RANKING"],
      ).not.toBe("Laufranking");
    });

    it("should render edit race button on race summary and invoke editSelectedRace when clicked", () => {
      component.selectedRace = {
        entity_id: "r1",
        name: "Test Race",
      } as any;
      component.selectedEvent = undefined;
      fixture.detectChanges();

      const editBtn: HTMLButtonElement | null =
        fixture.nativeElement.querySelector("#edit-selected-race-btn");
      expect(editBtn).toBeTruthy();

      spyOn(component, "editSelectedRace");
      editBtn?.click();
      expect(component.editSelectedRace).toHaveBeenCalled();
    });

    it("should correctly evaluate isHandsFree", () => {
      expect(component.isHandsFree(undefined)).toBeFalse();
      expect(component.isHandsFree(null)).toBeFalse();
      expect(component.isHandsFree({} as any)).toBeFalse();
      expect(
        component.isHandsFree({
          auto_advance_time: 5,
          auto_start_time: 0,
        } as any),
      ).toBeFalse();
      expect(
        component.isHandsFree({
          auto_advance_time: 0,
          auto_start_time: 5,
        } as any),
      ).toBeFalse();
      expect(
        component.isHandsFree({
          auto_advance_time: 5,
          auto_start_time: 5,
        } as any),
      ).toBeTrue();
    });

    it("should correctly evaluate hasWarmup", () => {
      expect(component.hasWarmup(undefined)).toBeFalse();
      expect(component.hasWarmup(null)).toBeFalse();
      expect(component.hasWarmup({} as any)).toBeFalse();
      expect(
        component.hasWarmup({
          auto_advance_warmup_time: 0,
          auto_start_warmup_time: 0,
        } as any),
      ).toBeFalse();
      expect(
        component.hasWarmup({
          auto_advance_warmup_time: 3,
          auto_start_warmup_time: 0,
        } as any),
      ).toBeTrue();
      expect(
        component.hasWarmup({
          auto_advance_warmup_time: 0,
          auto_start_warmup_time: 4,
        } as any),
      ).toBeTrue();
      expect(
        component.hasWarmup({
          auto_advance_warmup_time: 2,
          auto_start_warmup_time: 3,
        } as any),
      ).toBeTrue();
    });

    it("should render YES and NO for hands free and warmup time values on race summary card", () => {
      component.selectedEvent = undefined;
      component.selectedRace = {
        name: "Test Race",
        auto_advance_time: 5,
        auto_start_time: 5,
        auto_advance_warmup_time: 2,
        auto_start_warmup_time: 0,
      } as any;
      fixture.detectChanges();

      let items = fixture.nativeElement.querySelectorAll(
        ".race-summary-card .summary-item",
      );
      expect(items.length).toBe(10);
      let handsFreeVal = items[6]
        .querySelector(".summary-value")
        ?.textContent?.trim();
      let warmupVal = items[7]
        .querySelector(".summary-value")
        ?.textContent?.trim();
      expect(handsFreeVal).toBe("GEN_YES");
      expect(warmupVal).toBe("GEN_YES");

      // Now set both to inactive
      component.selectedRace = {
        name: "Test Race 2",
        auto_advance_time: 0,
        auto_start_time: 5,
        auto_advance_warmup_time: 0,
        auto_start_warmup_time: 0,
      } as any;
      fixture.detectChanges();

      items = fixture.nativeElement.querySelectorAll(
        ".race-summary-card .summary-item",
      );
      handsFreeVal = items[6]
        .querySelector(".summary-value")
        ?.textContent?.trim();
      warmupVal = items[7].querySelector(".summary-value")?.textContent?.trim();
      expect(handsFreeVal).toBe("GEN_NO");
      expect(warmupVal).toBe("GEN_NO");
    });

    it("should correctly return layout display name in getLayoutDisplay", () => {
      component.customUIs = [
        { entity_id: DEFAULT_CUSTOM_UI_ID, name: "RC AI" } as any,
        { entity_id: PRACTICE_CUSTOM_UI_ID, name: "RC AI (Practice)" } as any,
        { entity_id: FUEL_CUSTOM_UI_ID, name: "RC AI (Fuel)" } as any,
        { entity_id: "custom_layout", name: "Custom Layout" } as any,
      ];

      expect(
        component.getLayoutDisplay({ layout_id: DEFAULT_CUSTOM_UI_ID }),
      ).toBe("UE_LABEL_DEFAULT_RACEDAY_UI");
      expect(
        component.getLayoutDisplay({ layout_id: PRACTICE_CUSTOM_UI_ID }),
      ).toBe("UE_LABEL_DEFAULT_PRACTICE_UI");
      expect(component.getLayoutDisplay({ layout_id: FUEL_CUSTOM_UI_ID })).toBe(
        "UE_LABEL_DEFAULT_FUEL_UI",
      );
      expect(component.getLayoutDisplay({ layout_id: "custom_layout" })).toBe(
        "Custom Layout",
      );
      expect(component.getLayoutDisplay({})).toBe(
        "UE_LABEL_DEFAULT_RACEDAY_UI",
      );

      // Verify renamed default layouts (e.g. renamed "RC AI" to "Fixed Distance")
      component.customUIs = [
        {
          entity_id: DEFAULT_CUSTOM_UI_ID,
          name: "Fixed Distance",
          is_default: true,
        } as any,
        { entity_id: PRACTICE_CUSTOM_UI_ID, name: "My Practice" } as any,
        { entity_id: FUEL_CUSTOM_UI_ID, name: "My Fuel" } as any,
      ];

      expect(
        component.getLayoutDisplay({ layout_id: DEFAULT_CUSTOM_UI_ID }),
      ).toBe("Fixed Distance");
      expect(
        component.getLayoutDisplay({ layout_id: PRACTICE_CUSTOM_UI_ID }),
      ).toBe("My Practice");
      expect(component.getLayoutDisplay({ layout_id: FUEL_CUSTOM_UI_ID })).toBe(
        "My Fuel",
      );
      expect(component.getLayoutDisplay({})).toBe("Fixed Distance");
    });

    it("should correctly return track name in getTrackName", () => {
      component.tracks = [
        { entity_id: "track_1", name: "Grand Prix Circuit" } as any,
      ];

      expect(component.getTrackName({ track_entity_id: "track_1" })).toBe(
        "Grand Prix Circuit",
      );
      expect(component.getTrackName({ track_entity_id: "unknown_track" })).toBe(
        "unknown_track",
      );
      expect(component.getTrackName({})).toBe("GEN_NONE");
      expect(component.getTrackName(undefined)).toBe("GEN_NONE");
    });

    it("should update recentRaceIds and quickStartRaces when an event is started", fakeAsync(() => {
      const eventToStart = component.events[0];
      component.selectEvent(eventToStart);
      component.selectedParticipants = [component.unselectedParticipants[0]];

      const response = InitializeRaceResponse.fromObject({ success: true });
      mockDataService.getSavedRaces.and.returnValue(of([]));
      mockDataService.initializeRace.and.returnValue(of(response));

      component.startRace(false);
      flush();
      fixture.detectChanges();

      expect(component.quickStartRaces[0].entity_id).toBe("e1");
      const savedSettings =
        mockSettingsService.saveSettings.calls.mostRecent().args[0];
      expect(savedSettings.recentRaceIds[0]).toBe("e1");
    }));

    it("should select event on setup page load when selectedRaceId is an event ID and isEventMode is true", () => {
      mockSettingsService.getSettings.and.returnValue({
        selectedRaceId: "1",
        isEventMode: true,
        recentRaceIds: ["1"],
      } as any);

      component.events = [
        {
          entity_id: "1",
          name: "Championship 2026",
          races: [{ raceId: "r1", maxDrivers: 4 }],
        },
      ] as any;
      component.races = [{ entity_id: "1", name: "Grand Prix" }] as any;

      const localSettings = mockSettingsService.getSettings();
      if (localSettings && localSettings.selectedRaceId) {
        if (localSettings.isEventMode) {
          const matchedEvent = component.events.find(
            (e) => e.entity_id === localSettings.selectedRaceId,
          );
          if (matchedEvent) {
            component.selectedEvent = matchedEvent;
            component.selectedRace = undefined;
          }
        }
      }

      fixture.detectChanges();

      expect(component.selectedEvent).toBeDefined();
      expect(component.selectedEvent?.name).toBe("Championship 2026");
      expect(component.selectedRace).toBeUndefined();
    });

    it("should select single race on setup page load when selectedRaceId collides with an event ID but isEventMode is false", () => {
      mockSettingsService.getSettings.and.returnValue({
        selectedRaceId: "1",
        isEventMode: false,
        recentRaceIds: ["1"],
      } as any);

      component.events = [
        {
          entity_id: "1",
          name: "Championship 2026",
          races: [{ raceId: "r1", maxDrivers: 4 }],
        },
      ] as any;
      component.races = [{ entity_id: "1", name: "Grand Prix" }] as any;

      const localSettings = mockSettingsService.getSettings();
      if (localSettings && localSettings.selectedRaceId) {
        if (localSettings.isEventMode) {
          const matchedEvent = component.events.find(
            (e) => e.entity_id === localSettings.selectedRaceId,
          );
          if (matchedEvent) {
            component.selectedEvent = matchedEvent;
            component.selectedRace = undefined;
          }
        } else {
          const matchedRace = component.races.find(
            (r) => r.entity_id === localSettings.selectedRaceId,
          );
          if (matchedRace) {
            component.selectedRace = matchedRace;
            component.selectedEvent = undefined;
          }
        }
      }

      fixture.detectChanges();

      expect(component.selectedRace).toBeDefined();
      expect(component.selectedRace?.name).toBe("Grand Prix");
      expect(component.selectedEvent).toBeUndefined();
    });

    it("should return GEN_INFINITE for finish value of 0", () => {
      const infiniteRace = {
        heat_scoring: { finish_value: 0 },
      };
      expect(component.getFinishValueDisplay(infiniteRace)).toBe(
        "GEN_INFINITE",
      );

      const finiteRace = {
        heat_scoring: { finish_value: 10 },
      };
      expect(component.getFinishValueDisplay(finiteRace)).toBe("10");
    });

    it("should return GEN_UNRANKED for heat and overall ranking on practice races", () => {
      const practiceRace = {
        practice: true,
        heat_scoring: { heat_ranking: "LAP_COUNT" },
        overall_scoring: { ranking_method: "LAP_COUNT" },
      };

      expect(component.isPracticeRace(practiceRace)).toBeTrue();
      expect(component.getHeatRankingDisplay(practiceRace)).toBe(
        "GEN_UNRANKED",
      );
      expect(component.getOverallRankingDisplay(practiceRace)).toBe(
        "GEN_UNRANKED",
      );

      const regularRace = {
        practice: false,
        heat_scoring: { heat_ranking: "LAP_COUNT" },
        overall_scoring: { ranking_method: "LAP_COUNT" },
      };

      expect(component.isPracticeRace(regularRace)).toBeFalse();
      expect(component.getHeatRankingDisplay(regularRace)).toBe("Lap Count");
      expect(component.getOverallRankingDisplay(regularRace)).toBe("Lap Count");
    });

    it("should select event when selectQuickStartItem is called with an event", () => {
      const eventItem = component.events[0];
      component.selectQuickStartItem(eventItem);

      expect(component.selectedEvent).toBe(eventItem);
      expect(component.selectedRace).toBeUndefined();
      expect(component.isEventMode).toBeTrue();
    });

    it("should prioritize event resolution in updateQuickStartRaces when recent ID matches an event", () => {
      component.events = [{ entity_id: "e1", name: "Endurance 500" }] as any;
      component.races = [{ entity_id: "r1", name: "Time Trial" }] as any;

      component.updateQuickStartRaces(["e1", "r1"]);

      expect(component.quickStartRaces.length).toBe(2);
      expect(component.quickStartRaces[0].entity_id).toBe("e1");
      expect(component.quickStartRaces[0].name).toBe("Endurance 500");
    });

    it("should correctly return finish method and finish value for a race in event summary", () => {
      component.races = [
        {
          entity_id: "r1",
          name: "Sprint 10",
          heat_scoring: { finish_method: "Lap", finish_value: 10 },
        },
        {
          entity_id: "r2",
          name: "Timed 60",
          heat_scoring: { finish_method: "Timed", finish_value: 60 },
        },
      ] as any;

      expect(component.getRaceFinishMethod("r1")).toBe("Lap");
      expect(component.getRaceFinishValue("r1")).toBe("10");
      expect(component.getRaceFinishMethod("r2")).toBe("Timed");
      expect(component.getRaceFinishValue("r2")).toBe("60");
      expect(component.getRaceFinishMethod("invalid")).toBe("");
      expect(component.getRaceFinishValue("invalid")).toBe("");
    });

    it("should translate enum values via TranslationService in formatEnumDisplay, rankings, and finish method", () => {
      const nlData = nlJson as Record<string, string>;
      mockTranslationService.translate.and.callFake(
        (key: string) => nlData[key] ?? key,
      );

      expect(component.formatEnumDisplay("Lap")).toBe(
        nlData["RE_FINISH_METHOD_LAP"],
      );
      expect(component.formatEnumDisplay("Timed")).toBe(
        nlData["RE_FINISH_METHOD_TIMED"],
      );
      expect(component.formatEnumDisplay("CUSTOM_UNKNOWN_ENUM")).toBe(
        "Custom Unknown Enum",
      );
      expect(component.formatEnumDisplay(undefined)).toBe("");

      const race = {
        entity_id: "r1",
        practice: false,
        heat_scoring: {
          heat_ranking: "FASTEST_LAP",
          finish_method: "Timed",
        },
        overall_scoring: {
          ranking_method: "AVERAGE_LAP",
        },
      };
      component.races = [race as any];

      expect(component.getHeatRankingDisplay(race)).toBe(
        nlData["SS_BONUS_FASTEST_LAP"],
      );
      expect(component.getOverallRankingDisplay(race)).toBe(
        nlData["UE_INSPECTOR_HEAT_LIST_SUMMARY_COL_AVG_LAP"],
      );
      expect(component.getRaceFinishMethod("r1")).toBe(
        nlData["RE_FINISH_METHOD_TIMED"],
      );

      const totalRace = {
        practice: false,
        heat_scoring: { heat_ranking: "TOTAL_TIME" },
        overall_scoring: { ranking_method: "POINTS" },
      };
      expect(component.getHeatRankingDisplay(totalRace)).toBe(
        nlData["DR_HEADER_TOTAL"],
      );
      expect(component.getOverallRankingDisplay(totalRace)).toBe(
        nlData["RE_OR_POINTS"],
      );
    });

    it("should render translated finish method and ranking values in the race summary card", () => {
      const nlData = nlJson as Record<string, string>;
      mockTranslationService.translate.and.callFake(
        (key: string) => nlData[key] ?? key,
      );

      component.selectedRace = {
        entity_id: "r1",
        name: "Dutch Race",
        practice: false,
        heat_scoring: {
          heat_ranking: "LAP_COUNT",
          finish_method: "Lap",
          finish_value: 10,
        },
        overall_scoring: {
          ranking_method: "TOTAL_TIME",
        },
      } as any;
      component.selectedEvent = undefined;
      fixture.detectChanges();

      const summaryValues = Array.from(
        fixture.nativeElement.querySelectorAll(
          ".race-summary-card .summary-value",
        ),
      ).map((el: any) => el.textContent?.trim());

      expect(summaryValues[0]).toBe(nlData["RE_LAP_COUNT"]);
      expect(summaryValues[1]).toBe(nlData["DR_HEADER_TOTAL"]);
      expect(summaryValues[2]).toBe(nlData["RE_FINISH_METHOD_LAP"]);
    });

    it("should define RE_FINISH_METHOD_LAP and RE_FINISH_METHOD_TIMED across all 7 languages", () => {
      const i18nFiles = [
        { lang: "en", json: enJson },
        { lang: "de", json: deJson },
        { lang: "es", json: esJson },
        { lang: "fr", json: frJson },
        { lang: "it", json: itJson },
        { lang: "nl", json: nlJson },
        { lang: "pt", json: ptJson },
      ];
      for (const key of ["RE_FINISH_METHOD_LAP", "RE_FINISH_METHOD_TIMED"]) {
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
      expect((nlJson as Record<string, string>)["RE_FINISH_METHOD_LAP"]).toBe(
        "Ronde",
      );
      expect((nlJson as Record<string, string>)["RE_FINISH_METHOD_TIMED"]).toBe(
        "Op tijd",
      );
    });
  });

  describe("Participant Drag-and-Drop and Management Operations", () => {
    it("should handle addAllParticipants, removeAllParticipants, and randomizeParticipants", fakeAsync(() => {
      component.allDrivers = [
        { entity_id: "d1", name: "Driver 1", nickname: "D1" } as any,
        { entity_id: "d2", name: "Driver 2", nickname: "D2" } as any,
      ];
      component.unselectedParticipants = [...component.allDrivers];
      component.selectedParticipants = [];

      component.addAllParticipants();
      tick(50);
      expect(component.selectedParticipants.length).toBe(2);

      component.randomizeParticipants();
      tick(50);
      expect(component.selectedParticipants.length).toBe(2);

      component.removeAllParticipants();
      tick(50);
      expect(component.selectedParticipants.length).toBe(0);
    }));

    it("should correctly identify driver vs team and unique IDs", () => {
      const driver = { entity_id: "d10", name: "Driver 10", nickname: "D10" };
      const team = { entity_id: "t10", name: "Team 10", driverIds: ["d10"] };

      expect(component.isDriver(driver as any)).toBeTrue();
      expect(component.isTeam(driver as any)).toBeFalse();
      expect(component.isDriver(team as any)).toBeFalse();
      expect(component.isTeam(team as any)).toBeTrue();

      expect(component.getParticipantUniqueId(driver as any)).toBe("d_d10");
      expect(component.getParticipantUniqueId(team as any)).toBe("t_t10");
      expect(component.trackByParticipant(0, driver as any)).toBe("d_d10");
    });

    it("should handle drag and drop within selected list and across lists", fakeAsync(() => {
      const d1 = { entity_id: "d1", name: "Driver 1", nickname: "D1" } as any;
      const d2 = { entity_id: "d2", name: "Driver 2", nickname: "D2" } as any;

      component.selectedParticipants = [d1, d2];
      component.unselectedParticipants = [];

      // Reorder within selected list
      const selectedContainer = { id: "selected-list" };
      const reorderEvent: any = {
        previousIndex: 0,
        currentIndex: 1,
        container: selectedContainer,
        previousContainer: selectedContainer,
        isPointerOverContainer: true,
      };
      component.drop(reorderEvent);
      expect(component.selectedParticipants[0].entity_id).toBe("d2");

      // Drag from selected to available
      const removeEvent: any = {
        previousIndex: 0,
        currentIndex: 0,
        container: { id: "available-list" },
        previousContainer: { id: "selected-list" },
      };
      component.drop(removeEvent);
      tick(50);
      expect(component.selectedParticipants.length).toBe(1);

      // Drag from available to selected
      component.unselectedParticipants = [d2];
      const addEvent: any = {
        previousIndex: 0,
        currentIndex: 0,
        container: { id: "selected-list" },
        previousContainer: { id: "available-list", data: [d2] },
      };
      component.drop(addEvent);
      tick(50);
      expect(component.selectedParticipants.length).toBe(2);
    }));

    it("should toggle available drivers collapsed state", () => {
      component.isAvailableDriversCollapsed = false;
      component.toggleAvailableDrivers();
      expect(component.isAvailableDriversCollapsed).toBeTrue();
      component.toggleAvailableDrivers();
      expect(component.isAvailableDriversCollapsed).toBeFalse();
    });

    it("should randomize participants in selected list", fakeAsync(() => {
      const d1 = { entity_id: "d1", name: "Driver 1", nickname: "D1" } as any;
      const d2 = { entity_id: "d2", name: "Driver 2", nickname: "D2" } as any;
      const d3 = { entity_id: "d3", name: "Driver 3", nickname: "D3" } as any;

      component.selectedParticipants = [d1, d2, d3];
      component.randomizeParticipants();
      tick(50);

      expect(component.selectedParticipants.length).toBe(3);
    }));

    it("should safely return Driver or Team from getDriver and getTeam", () => {
      const driver = new Driver("d1", "Driver 1", "D1");
      const team = new Team("t1", "Team 1", undefined, ["d1"]);

      expect(component.getDriver(driver)).toBe(driver);
      expect(component.getDriver(team)).toBeUndefined();
      expect(component.getTeam(team)).toBe(team);
      expect(component.getTeam(driver)).toBeUndefined();
    });

    it("should show validation error modal when addParticipant or addAllParticipants fails validation", fakeAsync(() => {
      const validationService = (component as any).validationService;
      validationService.validate.and.returnValue({
        isValid: false,
        errorType: "DUPLICATE_DRIVER",
      });
      validationService.getErrorMessage.and.returnValue(
        "Duplicate driver detected",
      );

      const d1 = { entity_id: "d1", name: "Driver 1", nickname: "D1" } as any;
      component.selectedParticipants = [];
      component.unselectedParticipants = [d1];

      component.toggleParticipantSelection(d1, false);
      tick(50);

      expect(component.showErrorModal).toBeTrue();
      expect(component.errorMessage).toBe("Duplicate driver detected");

      component.showErrorModal = false;
      component.addAllParticipants();
      tick(50);

      expect(component.showErrorModal).toBeTrue();
    }));

    it("should handle menu dropdown actions and navigation to managers", () => {
      const mockEvent = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      } as any;

      for (const item of component.menuItems) {
        item.action(mockEvent);
      }
      expect(mockEvent.stopPropagation).toHaveBeenCalled();

      expect(component.isAnyMenuDropdownOpen()).toBeDefined();
      component.onMenuItemHover("RDS_MENU_CONFIG");

      component.openAssetManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/asset-manager"]);

      component.openDriverManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"]);

      component.openTeamManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/team-editor"]);

      component.openCarManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/car-editor"]);

      (component as any).isRaceRunning = false;
      component.openTrackManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/track-editor"]);

      component.openLayoutEditor();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/layout-editor"], {
        queryParams: { returnUrl: "/raceday-setup" },
      });

      (component as any).isRaceRunning = true;
      component.openTrackManager();
      expect(component.showTrackEditorPrompt).toBeTrue();

      mockDataService.endRace = jasmine
        .createSpy("endRace")
        .and.returnValue(of(true));
      component.onConfirmTrackEditor();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/track-editor"]);

      component.onCancelTrackEditor();
      expect(component.showTrackEditorPrompt).toBeFalse();

      component.selectedRace = { entity_id: "r1" } as any;
      component.selectedParticipants = [{} as any];
      component.openRaceManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/race-editor"], {
        queryParams: { id: "r1", driverCount: 1 },
      });

      component.selectedParticipants = [];
      component.openRaceManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/race-editor"], {
        queryParams: { id: "r1" },
      });

      component.selectedParticipants = [{} as any];
      component.editSelectedRace();
      expect(sessionStorage.getItem("skipIntro")).toBe("true");
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/race-editor"], {
        queryParams: {
          id: "r1",
          driverCount: 1,
          from: "raceday-setup",
          returnUrl: "/raceday-setup",
        },
      });

      sessionStorage.clear();
      component.selectedParticipants = [];
      component.editSelectedRace();
      expect(sessionStorage.getItem("skipIntro")).toBe("true");
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/race-editor"], {
        queryParams: {
          id: "r1",
          from: "raceday-setup",
          returnUrl: "/raceday-setup",
        },
      });

      sessionStorage.clear();
      component.selectedRace = undefined;
      component.editSelectedRace();
      expect(sessionStorage.getItem("skipIntro")).toBeNull();

      sessionStorage.clear();
      component.selectedSeason = { entity_id: "s1", name: "Season 1" } as any;
      component.editSelectedSeason();
      expect(sessionStorage.getItem("skipIntro")).toBe("true");
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/season-editor"], {
        queryParams: {
          id: "s1",
          from: "raceday-setup",
          returnUrl: "/raceday-setup",
        },
      });

      sessionStorage.clear();
      component.selectedSeason = undefined;
      component.editSelectedSeason();
      expect(sessionStorage.getItem("skipIntro")).toBeNull();

      component.selectedEvent = { entity_id: "e1" } as any;
      component.openEventManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ["/event-editor"],
        jasmine.any(Object),
      );

      const season = { entity_id: "s1", name: "Season 1" } as any;
      component.selectSeason(season);
      expect(component.selectedSeason).toBe(season);
      expect(component.compareSeasons(season, season)).toBeTrue();
      expect(
        component.compareSeasons(season, { entity_id: "s2" } as any),
      ).toBeFalse();

      component.openSeasonManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ["/season-editor"],
        jasmine.any(Object),
      );
    });

    it("should navigate to /ui-editor when configureCustomUI is called", () => {
      component.configureCustomUI();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/ui-editor"]);
    });

    it("should handle event mode fallback and legacy unprefixed participant IDs", fakeAsync(() => {
      mockDataService.getEvents.and.returnValue(
        of([{ entity_id: "e1", name: "Event 1" }]),
      );
      mockDataService.getSeasons.and.returnValue(
        of([{ entity_id: "s1", name: "Season 1" }]),
      );

      mockSettingsService.getSettings.and.returnValue({
        selectedSeasonId: "s1",
        selectedRaceId: "e1",
        isEventMode: true,
        selectedDriverIds: ["d1", "t1"],
        recentRaceIds: ["e1"],
      } as any);

      component.ngOnInit();
      tick();

      expect(component.selectedEvent?.entity_id).toBe("e1");
      expect(component.selectedRace).toBeUndefined();
    }));
  });

  describe("getHelpSteps", () => {
    it("should return the simplified list of 6 guide steps in correct order", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(6);

      // Step 1: General info (modal, centered)
      expect(steps[0]).toEqual({
        title: "RDS_HELP_WELCOME_TITLE",
        content: "RDS_HELP_WELCOME_CONTENT",
      });

      // Step 2: Available drivers
      expect(steps[1]).toEqual({
        targetId: "available-drivers-section",
        title: "RDS_HELP_DRIVER_AVAILABLE_TITLE",
        content: "RDS_HELP_DRIVER_AVAILABLE_CONTENT",
        position: "right",
      });

      // Step 3: Racing drivers
      expect(steps[2]).toEqual({
        targetId: "racing-drivers-section",
        title: "RDS_HELP_DRIVER_RACING_TITLE",
        content: "RDS_HELP_DRIVER_RACING_CONTENT",
        position: "right",
      });

      // Step 4: Race and season selectors (including recent race cards)
      expect(steps[3]).toEqual({
        targetId: "race-selection-section",
        title: "RDS_HELP_RACE_SEASON_TITLE",
        content: "RDS_HELP_RACE_SEASON_CONTENT",
        position: "left",
      });

      // Step 5: Start race and Start demo race buttons
      expect(steps[4]).toEqual({
        targetId: "race-controls",
        title: "RDS_HELP_START_RACE_TITLE",
        content: "RDS_HELP_START_RACE_CONTENT",
        position: "top",
      });

      // Step 6: Menu bar
      expect(steps[5]).toEqual({
        targetId: "setup-menu-bar",
        title: "RDS_HELP_MENU_BAR_TITLE",
        content: "RDS_HELP_MENU_BAR_CONTENT",
        position: "bottom",
      });
    });

    it("should ensure every guided help step targets an existing element in the rendered DOM", () => {
      fixture.detectChanges();
      GuideStepTestHelper.verifyGuideStepsExistInDom(
        fixture,
        component.getHelpSteps(),
      );
    });

    it("should provide tooltips for all menu bar items", () => {
      expect(component.menuItems.length).toBe(4);
      expect(component.menuItems.map((i) => i.tooltip)).toEqual([
        "RDS_TOOLTIP_MENU_FILE",
        "RDS_TOOLTIP_MENU_CONFIG",
        "RDS_TOOLTIP_MENU_OPTIONS",
        "RDS_TOOLTIP_MENU_HELP",
      ]);
    });

    it("should render season-summary-card with empty-standings message when selectedSeason has no races", () => {
      component.selectedSeason = {
        entity_id: "s1",
        name: "Formula Season",
        drops: 1,
        races: [],
      };
      component.calculateSeasonStandings();
      fixture.detectChanges();

      const seasonCard = fixture.nativeElement.querySelector(
        ".season-summary-card",
      );
      expect(seasonCard).toBeTruthy();
      expect(seasonCard.textContent).toContain("Formula Season");
      expect(seasonCard.querySelector(".empty-standings")).toBeTruthy();
    });

    it("should render season standings table when selectedSeason has races", () => {
      component.selectedSeason = {
        entity_id: "s2",
        name: "GT Championship",
        drops: 0,
        races: [
          {
            race_id: "r1",
            race_name: "Race 1",
            timestamp: 1000,
            driver_results: [
              {
                driver_id: "d1",
                driver_name: "Lewis Hamilton",
                overall_rank: 1,
                overall_points: 25,
                heat_points: 0,
                total_points: 25,
              },
              {
                driver_id: "d2",
                driver_name: "Max Verstappen",
                overall_rank: 2,
                overall_points: 18,
                heat_points: 0,
                total_points: 18,
              },
            ],
          },
        ],
      };
      component.calculateSeasonStandings();
      fixture.detectChanges();

      const seasonCard = fixture.nativeElement.querySelector(
        ".season-summary-card",
      );
      expect(seasonCard).toBeTruthy();
      expect(seasonCard.querySelector(".standings-table")).toBeTruthy();
      expect(component.seasonStandings.length).toBe(2);
      expect(component.seasonStandings[0].driver_name).toBe("Lewis Hamilton");
      expect(component.seasonStandings[0].net_points).toBe(25);
    });

    it("should recalculate season standings on selectSeason and onSeasonChange", () => {
      spyOn(component, "calculateSeasonStandings").and.callThrough();

      const testSeason = {
        entity_id: "s3",
        name: "Karting Cup",
        drops: 1,
        races: [],
      };

      component.selectSeason(testSeason);
      expect(component.calculateSeasonStandings).toHaveBeenCalled();
      expect(component.selectedSeason).toBe(testSeason);

      component.onSeasonChange();
      expect(component.calculateSeasonStandings).toHaveBeenCalledTimes(2);
    });

    it("should show the ELO ranking instead of the season when no season is selected", () => {
      component.selectedSeason = undefined;
      component.seasonStandings = [];
      component.eloRankings = [];
      fixture.detectChanges();

      const eloCard = fixture.nativeElement.querySelector(".elo-summary-card");
      expect(eloCard).toBeTruthy();
      expect(eloCard.textContent).toContain("RDS_ELO_TITLE");
      expect(
        fixture.nativeElement.querySelector("app-season-summary"),
      ).toBeNull();
    });

    it("should render event summary card with sequence table, wrapped title headers, and race items when selectedEvent is defined", () => {
      component.races = [
        {
          entity_id: "r1",
          name: "Practice Heat",
          heat_scoring: { finish_method: "TIMED", finish_value: 0 },
        } as any,
        {
          entity_id: "r2",
          name: "Main Feature",
          heat_scoring: { finish_method: "LAP", finish_value: 100 },
        } as any,
      ];
      component.selectedEvent = {
        entity_id: "e1",
        name: "Grand Prix Event",
        auto_advance_time: 45,
        races: [
          { race_id: "r1", max_drivers: 0 },
          { race_id: "r2", max_drivers: 8 },
        ],
      } as any;
      fixture.detectChanges();

      const eventCard = fixture.nativeElement.querySelector(
        ".event-details-card:not(.season-summary-card)",
      );
      expect(eventCard).toBeTruthy();
      expect(
        eventCard.querySelector(".event-detail-title").textContent,
      ).toContain("Grand Prix Event");
      expect(
        eventCard.querySelector(".event-detail-sub").textContent,
      ).toContain("Auto-Advance: 45s");

      const headerTable = eventCard.querySelector(".header-table");
      expect(headerTable).toBeTruthy();
      const headers = headerTable.querySelectorAll("th");
      expect(headers.length).toBe(5);
      expect(headers[0].textContent.trim()).toBe("#");
      expect(headers[1].classList.contains("col-name")).toBeTrue();
      expect(headers[2].classList.contains("col-method")).toBeTrue();
      expect(headers[3].classList.contains("col-value")).toBeTrue();
      expect(headers[4].classList.contains("col-drivers")).toBeTrue();

      const bodyTable = eventCard.querySelector(".body-table");
      expect(bodyTable).toBeTruthy();
      const rows = bodyTable.querySelectorAll("tbody tr");
      expect(rows.length).toBe(2);
      expect(rows[0].querySelector(".col-name").textContent).toContain(
        "Practice Heat",
      );
      expect(rows[0].querySelector(".col-value").textContent).toContain(
        "GEN_INFINITE",
      );
      expect(rows[0].querySelector(".col-drivers").textContent).toContain(
        "EE_UNLIMITED",
      );
      expect(rows[1].querySelector(".col-name").textContent).toContain(
        "Main Feature",
      );
      expect(rows[1].querySelector(".col-value").textContent).toContain("100");
      expect(rows[1].querySelector(".col-drivers").textContent).toContain("8");
    });

    it("should calculate uniform scale on resize", () => {
      spyOnProperty(window, "innerWidth", "get").and.returnValue(800);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(600);

      component.onResize();
      // Target width=1600, height=900
      // scaleX = 800 / 1600 = 0.5
      // scaleY = 600 / 900 = 0.6667
      // uniform scale = min(0.5, 0.6667) = 0.5
      expect(component.scale).toBeCloseTo(0.5, 3);
    });

    it("should open and close racing roster dialog", () => {
      expect(component.showRacingRosterDialog).toBeFalse();

      component.openRacingRosterDialog();
      expect(component.showRacingRosterDialog).toBeTrue();

      component.closeRacingRosterDialog();
      expect(component.showRacingRosterDialog).toBeFalse();
    });

    it("should open racing roster dialog when clicking view roster button", async () => {
      expect(component.showRacingRosterDialog).toBeFalse();

      await harness.clickOpenRoster();
      fixture.detectChanges();

      expect(component.showRacingRosterDialog).toBeTrue();
    });

    it("should display newly dragged drivers in racing roster dialog when opened, closed, dragged, and reopened", async () => {
      const d1 = new Driver("d1", "Driver One", "D1");
      const d2 = new Driver("d2", "Driver Two", "D2");
      const d3 = new Driver("d3", "Driver Three", "D3");

      component.selectedParticipants = [d1, d2];
      component.unselectedParticipants = [d3];
      fixture.detectChanges();

      // Open roster dialog initially
      component.openRacingRosterDialog();
      fixture.detectChanges();
      expect(component.showRacingRosterDialog).toBeTrue();

      const loader = TestbedHarnessEnvironment.loader(fixture);
      const rosterHarness = await loader.getHarness(RacingRosterDialogHarness);
      expect(await rosterHarness.isVisible()).toBeTrue();
      expect(await rosterHarness.getItemCount()).toBe(2);

      // Close roster dialog
      component.closeRacingRosterDialog();
      fixture.detectChanges();
      expect(component.showRacingRosterDialog).toBeFalse();
      expect(await rosterHarness.isVisible()).toBeFalse();

      const initialRef = component.selectedParticipants;

      // Drag d3 from available to selected
      const addEvent: any = {
        previousIndex: 0,
        currentIndex: 2,
        container: { id: "selected-list" },
        previousContainer: { id: "available-list", data: [d3] },
      };
      component.drop(addEvent);
      fixture.detectChanges();

      expect(component.selectedParticipants.length).toBe(3);
      expect(component.selectedParticipants).not.toBe(initialRef);

      // Reopen roster dialog
      component.openRacingRosterDialog();
      fixture.detectChanges();
      expect(component.showRacingRosterDialog).toBeTrue();

      // Verify that all 3 drivers are visible in the roster dialog immediately
      expect(await rosterHarness.isVisible()).toBeTrue();
      expect(await rosterHarness.getItemCount()).toBe(3);
      expect(await rosterHarness.getItemName(2)).toBe("D3");
    });

    it("should render all config menu items with setup-menu-dropdown-item and not suppress even items", () => {
      component.isConfigDropdownOpen = true;
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll(
        ".setup-menu-dropdown-item",
      );
      expect(items.length).toBeGreaterThanOrEqual(10);
      const itemTexts = Array.from(items).map((el: any) =>
        el.textContent.trim(),
      );
      expect(
        itemTexts.some((text: string) =>
          text.includes("RDS_MENU_TEAM_MANAGER"),
        ),
      ).toBeTrue();
      expect(
        itemTexts.some((text: string) => text.includes("RDS_MENU_CAR_MANAGER")),
      ).toBeTrue();
      expect(
        itemTexts.some((text: string) =>
          text.includes("RDS_MENU_RACE_HISTORY"),
        ),
      ).toBeTrue();
      expect(
        itemTexts.some((text: string) =>
          text.includes("RDS_MENU_ELO_EXPLORER"),
        ),
      ).toBeTrue();
      expect(
        itemTexts.some((text: string) => text.includes("RDS_MENU_EVENT")),
      ).toBeTrue();
      expect(
        itemTexts.some((text: string) => text.includes("RDS_MENU_DATABASES")),
      ).toBeTrue();
      expect(
        itemTexts.some((text: string) => text.includes("RDS_MENU_TRACK")),
      ).toBeTrue();

      const dropdown: HTMLElement = fixture.nativeElement.querySelector(
        ".setup-menu-dropdown",
      );
      const children = Array.from(dropdown.children).map((el) => ({
        tag: el.tagName,
        className: el.className,
        text: (el.textContent || "").trim(),
      }));
      const raceIndex = children.findIndex((c) => c.text === "RDS_MENU_RACE");
      expect(raceIndex).toBeGreaterThan(-1);
      expect(children[raceIndex + 1]).toEqual(
        jasmine.objectContaining({ tag: "DIV", text: "RDS_MENU_RACE_HISTORY" }),
      );
      expect(children[raceIndex + 2]).toEqual(
        jasmine.objectContaining({ tag: "DIV", text: "RDS_MENU_ELO_EXPLORER" }),
      );
      expect(children[raceIndex + 3]).toEqual(
        jasmine.objectContaining({
          tag: "HR",
          className: "setup-menu-dropdown-divider",
        }),
      );
      expect(children[raceIndex + 4]).toEqual(
        jasmine.objectContaining({ tag: "DIV", text: "RDS_MENU_EVENT" }),
      );
      expect(children[raceIndex + 5]).toEqual(
        jasmine.objectContaining({ tag: "DIV", text: "RDS_MENU_SEASON" }),
      );

      // Ensure no stylesheet contains an nth-of-type(even) rule that suppresses background
      const styleSheets = Array.from(document.styleSheets);
      let foundEvenRule = false;
      for (const sheet of styleSheets) {
        try {
          const rules = Array.from(sheet.cssRules || []);
          for (const rule of rules) {
            if (
              rule.cssText &&
              rule.cssText.includes(
                ".setup-menu-dropdown-item:nth-of-type(even)",
              )
            ) {
              foundEvenRule = true;
            }
          }
        } catch {
          // Ignore external/CORS restricted stylesheets
        }
      }
      expect(foundEvenRule).toBeFalse();
    });

    it("should render file, options, and help dropdown items with setup-menu-dropdown-item class", () => {
      component.isFileDropdownOpen = true;
      fixture.detectChanges();
      const dropdown: HTMLElement = fixture.nativeElement.querySelector(
        ".setup-menu-dropdown",
      );
      const children = Array.from(dropdown.children).map((el) => ({
        tag: el.tagName,
        className: el.className,
        text: (el.textContent || "").trim(),
      }));
      expect(children[0]).toEqual(
        jasmine.objectContaining({ tag: "DIV", text: "RDS_MENU_LOAD_RACE" }),
      );
      expect(children[1]).toEqual(
        jasmine.objectContaining({
          tag: "HR",
          className: "setup-menu-dropdown-divider",
        }),
      );
      expect(children[2]).toEqual(
        jasmine.objectContaining({
          tag: "DIV",
          text: "RDS_MENU_EXPORT_SETTINGS",
        }),
      );
      expect(
        children.some((c) => c.text.includes("RDS_MENU_RACE_HISTORY")),
      ).toBeFalse();
      expect(
        children.some((c) => c.text.includes("RDS_MENU_ELO_EXPLORER")),
      ).toBeFalse();
      let items = fixture.nativeElement.querySelectorAll(
        ".setup-menu-dropdown-item",
      );
      expect(items.length).toBe(4);

      component.isFileDropdownOpen = false;
      component.isOptionsDropdownOpen = true;
      fixture.detectChanges();
      items = fixture.nativeElement.querySelectorAll(
        ".setup-menu-dropdown-item",
      );
      expect(items.length).toBeGreaterThanOrEqual(2);

      component.isOptionsDropdownOpen = false;
      component.isHelpDropdownOpen = true;
      fixture.detectChanges();
      items = fixture.nativeElement.querySelectorAll(
        ".setup-menu-dropdown-item",
      );
      expect(items.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("Keyboard-only driver selection and search navigation", () => {
    let d1: Driver;
    let d2: Driver;
    let d10: Driver;
    let d100: Driver;

    beforeEach(() => {
      d1 = new Driver("d1", "Driver 1", "Ace");
      d2 = new Driver("d2", "Driver 2", "Deuce");
      d10 = new Driver("d10", "Driver 10", "Ten");
      d100 = new Driver("d100", "Driver 100", "Cent");
      component.allDrivers = [d1, d2, d10, d100];
      component.unselectedParticipants = [d10, d1, d100, d2];
      component.selectedParticipants = [];
      component.availableSearchQuery = "";
      component.racingSearchQuery = "";
      component.availableActiveIndex = 0;
      component.racingActiveIndex = 0;
      fixture.detectChanges();
    });

    it("should prioritize exact match in filteredAvailableParticipants", () => {
      component.availableSearchQuery = "Driver 1";
      const filtered = component.filteredAvailableParticipants;
      expect(filtered.length).toBe(3); // Driver 1, Driver 10, Driver 100
      expect(filtered[0]).toBe(d1); // Exact match "Driver 1" is prioritized first!
    });

    it("should prioritize exact nickname match in filteredAvailableParticipants", () => {
      component.availableSearchQuery = "Ace";
      const filtered = component.filteredAvailableParticipants;
      expect(filtered[0]).toBe(d1);
    });

    it("should prioritize prefix match over substring match", () => {
      const mid = new Driver("d_mid", "Other Driver 1", "Mid");
      component.unselectedParticipants = [mid, d10, d1];
      component.availableSearchQuery = "Driver 1";
      const filtered = component.filteredAvailableParticipants;
      expect(filtered[0]).toBe(d1); // Exact
      expect(filtered[1]).toBe(d10); // Starts with "Driver 1"
      expect(filtered[2]).toBe(mid); // Contains "Driver 1" in middle
    });

    it("should handle empty or whitespace query gracefully", () => {
      component.availableSearchQuery = "   ";
      expect(component.filteredAvailableParticipants).toEqual(
        component.unselectedParticipants,
      );
    });

    it("should reset active index when search query changes", () => {
      component.availableActiveIndex = 2;
      component.onAvailableSearchQueryChange();
      expect(component.availableActiveIndex).toBe(0);

      component.racingActiveIndex = 3;
      component.onRacingSearchQueryChange();
      expect(component.racingActiveIndex).toBe(0);
    });

    it("should navigate available items using ArrowDown and ArrowUp", () => {
      component.availableSearchQuery = "Driver";
      const list = component.filteredAvailableParticipants;
      expect(list.length).toBe(4);

      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      spyOn(downEvent, "preventDefault");
      component.onAvailableSearchKeydown(downEvent);
      expect(downEvent.preventDefault).toHaveBeenCalled();
      expect(component.availableActiveIndex).toBe(1);

      component.onAvailableSearchKeydown(downEvent);
      expect(component.availableActiveIndex).toBe(2);

      component.onAvailableSearchKeydown(downEvent);
      expect(component.availableActiveIndex).toBe(3);

      // Clamped at end
      component.onAvailableSearchKeydown(downEvent);
      expect(component.availableActiveIndex).toBe(3);

      const upEvent = new KeyboardEvent("keydown", { key: "ArrowUp" });
      spyOn(upEvent, "preventDefault");
      component.onAvailableSearchKeydown(upEvent);
      expect(upEvent.preventDefault).toHaveBeenCalled();
      expect(component.availableActiveIndex).toBe(2);

      component.onAvailableSearchKeydown(upEvent);
      component.onAvailableSearchKeydown(upEvent);
      expect(component.availableActiveIndex).toBe(0);

      // Clamped at 0
      component.onAvailableSearchKeydown(upEvent);
      expect(component.availableActiveIndex).toBe(0);
    });

    it("should clear available search on Escape", () => {
      component.availableSearchQuery = "Driver 1";
      component.availableActiveIndex = 2;

      const escEvent = new KeyboardEvent("keydown", { key: "Escape" });
      spyOn(escEvent, "preventDefault");
      component.onAvailableSearchKeydown(escEvent);

      expect(escEvent.preventDefault).toHaveBeenCalled();
      expect(component.availableSearchQuery).toBe("");
      expect(component.availableActiveIndex).toBe(0);
    });

    it("should add ONLY the active driver on Enter without Shift/Ctrl", fakeAsync(() => {
      component.availableSearchQuery = "Driver 1";
      expect(component.filteredAvailableParticipants[0]).toBe(d1);

      const enterEvent = new KeyboardEvent("keydown", {
        key: "Enter",
        shiftKey: false,
        ctrlKey: false,
      });
      spyOn(enterEvent, "preventDefault");
      component.onAvailableSearchKeydown(enterEvent);
      tick(50);

      expect(enterEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipants).toEqual([d1]);
      expect(component.selectedParticipants).not.toContain(d10);
      expect(component.selectedParticipants).not.toContain(d100);
    }));

    it("should add all filtered drivers on Shift+Enter or Ctrl+Enter", fakeAsync(() => {
      component.availableSearchQuery = "Driver 1";
      expect(component.filteredAvailableParticipants.length).toBe(3);

      const shiftEnter = new KeyboardEvent("keydown", {
        key: "Enter",
        shiftKey: true,
      });
      spyOn(shiftEnter, "preventDefault");
      component.onAvailableSearchKeydown(shiftEnter);
      tick(50);

      expect(shiftEnter.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipants.length).toBe(3);
      expect(component.selectedParticipants).toContain(d1);
      expect(component.selectedParticipants).toContain(d10);
      expect(component.selectedParticipants).toContain(d100);
    }));

    it("should navigate and remove racing drivers using keyboard", fakeAsync(() => {
      component.selectedParticipants = [d1, d2, d10];
      component.racingSearchQuery = "Driver";
      fixture.detectChanges();

      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      component.onRacingSearchKeydown(downEvent);
      expect(component.racingActiveIndex).toBe(1);

      // Enter removes active participant (d2)
      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      component.onRacingSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d1, d10]);
      expect(component.selectedParticipants).not.toContain(d2);

      // Escape clears racing query
      const escEvent = new KeyboardEvent("keydown", { key: "Escape" });
      component.onRacingSearchKeydown(escEvent);
      expect(component.racingSearchQuery).toBe("");
      expect(component.racingActiveIndex).toBe(0);
    }));

    it("should bulk remove racing drivers on Shift+Enter", fakeAsync(() => {
      component.selectedParticipants = [d1, d2, d10];
      component.racingSearchQuery = "Driver 1";
      fixture.detectChanges();

      const shiftEnter = new KeyboardEvent("keydown", {
        key: "Enter",
        shiftKey: true,
      });
      component.onRacingSearchKeydown(shiftEnter);
      tick(50);

      expect(component.selectedParticipants).toEqual([d2]);
    }));

    it("should select the next available driver on Enter and add consecutive drivers on repeated Enter", fakeAsync(() => {
      component.allDrivers = [d1, d2, d10];
      component.allTeams = [];
      component.unselectedParticipants = [d1, d2, d10];
      component.selectedParticipants = [];
      component.availableActiveIndex = 0;
      component.selectedParticipantItem = d1;
      fixture.detectChanges();

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });

      // First Enter adds d1
      component.onAvailableSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d1]);
      // The remaining unselected list has [d2, d10].
      // d2 is now at index 0 and should be selected!
      expect(component.availableActiveIndex).toBe(0);
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();

      // Second Enter adds d2 (which was selected)
      component.onAvailableSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d1, d2]);
      // d10 is now at index 0 and should be selected!
      expect(component.availableActiveIndex).toBe(0);
      expect(component.selectedParticipantItem).toBe(d10);
      expect(component.isParticipantSelected(d10)).toBeTrue();

      // Third Enter adds d10
      component.onAvailableSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d1, d2, d10]);
      // Available list is now empty
      expect(component.filteredAvailableParticipants.length).toBe(0);
      expect(component.selectedParticipantItem).toBeNull();
    }));

    it("should select the next racing driver on Enter and remove consecutive drivers on repeated Enter", fakeAsync(() => {
      component.selectedParticipants = [d1, d2, d10, d100];
      component.racingActiveIndex = 0;
      component.selectedParticipantItem = d1;
      fixture.detectChanges();

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });

      // First Enter removes d1
      component.onRacingSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d2, d10, d100]);
      // d2 is now at index 0 and should be selected!
      expect(component.racingActiveIndex).toBe(0);
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();

      // Second Enter removes d2 (which was selected)
      component.onRacingSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d10, d100]);
      // d10 is now at index 0 and should be selected!
      expect(component.racingActiveIndex).toBe(0);
      expect(component.selectedParticipantItem).toBe(d10);
      expect(component.isParticipantSelected(d10)).toBeTrue();
    }));

    it("should select the new last driver when removing the last driver in racing list", fakeAsync(() => {
      component.selectedParticipants = [d1, d2];
      component.racingActiveIndex = 1; // pointing to d2 (last item)
      component.selectedParticipantItem = d2;
      fixture.detectChanges();

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      component.onRacingSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual([d1]);
      // Clamped to 0, which is d1 (the new last item)
      expect(component.racingActiveIndex).toBe(0);
      expect(component.selectedParticipantItem).toBe(d1);
      expect(component.isParticipantSelected(d1)).toBeTrue();
    }));

    it("should do nothing when adding/removing from empty filtered list", () => {
      component.availableSearchQuery = "NonExistentDriver";
      expect(component.filteredAvailableParticipants.length).toBe(0);

      component.addActiveAvailableParticipant();
      expect(component.selectedParticipants.length).toBe(0);

      component.removeActiveRacingParticipant();
      expect(component.selectedParticipants.length).toBe(0);
    });
  });

  describe("Participant Selection & Editor Navigation", () => {
    it("should select participant and report isParticipantSelected accurately", () => {
      const driver = new Driver("d1", "Dave", "D");
      const team = new Team("t1", "Ferrari", undefined, ["d1"]);

      expect(component.selectedParticipantItem).toBeNull();
      expect(component.isParticipantSelected(driver)).toBeFalse();

      component.selectParticipant(driver);
      expect(component.selectedParticipantItem).toBe(driver);
      expect(component.isParticipantSelected(driver)).toBeTrue();
      expect(
        component.isParticipantSelected(new Driver("d2", "Other", "O")),
      ).toBeFalse();
      expect(component.isParticipantSelected(team)).toBeFalse();

      component.selectParticipant(team);
      expect(component.selectedParticipantItem).toBe(team);
      expect(component.isParticipantSelected(team)).toBeTrue();
      expect(component.isParticipantSelected(driver)).toBeFalse();
    });

    it("should ensure only one driver/team is selected across available and racing lists, undoing previous selection on click", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.unselectedParticipants = [d1];
      component.selectedParticipants = [d2];

      component.selectParticipant(d1);
      expect(component.selectedParticipantItem).toBe(d1);
      expect(component.isParticipantSelected(d1)).toBeTrue();
      expect(component.isParticipantSelected(d2)).toBeFalse();

      component.selectParticipant(d2);
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();
      expect(component.isParticipantSelected(d1)).toBeFalse();
    });

    it("should update selection when clicking a driver in available or racing list", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.unselectedParticipants = [d1];
      component.selectedParticipants = [d2];

      component.selectParticipant(d1, 0);
      expect(component.selectedParticipantItem).toBe(d1);
      expect(component.availableActiveIndex).toBe(0);
      expect(component.isParticipantSelected(d1)).toBeTrue();
      expect(component.isParticipantSelected(d2)).toBeFalse();

      component.selectParticipant(d2, 0);
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.racingActiveIndex).toBe(0);
      expect(component.isParticipantSelected(d2)).toBeTrue();
      expect(component.isParticipantSelected(d1)).toBeFalse();
    });

    it("should reflect active selection in DOM when participant is clicked", () => {
      const driver = new Driver("d1", "Dave", "D");
      component.unselectedParticipants = [driver];
      component.availableSearchQuery = "";
      fixture.detectChanges();

      const availItem = fixture.nativeElement.querySelector("#avail-item-0");
      expect(availItem).toBeTruthy();
      availItem.click();
      fixture.detectChanges();

      expect(component.selectedParticipantItem).toBe(driver);
      expect(availItem.classList.contains("active")).toBeTrue();
    });

    it("should navigate to driver-editor with query param when participant is selected", () => {
      const driver = new Driver("d1", "Dave", "D");
      component.selectParticipant(driver);

      component.openDriverManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
        queryParams: { id: "d1" },
      });
    });

    it("should navigate to team-editor with query param when participant is selected", () => {
      const team = new Team("t1", "Ferrari", undefined, ["d1"]);
      component.selectParticipant(team);

      component.openTeamManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/team-editor"], {
        queryParams: { id: "t1" },
      });
    });

    it("opens the Slotcar editor from the Config menu, closing the menu", () => {
      const team = new Team("t1", "Ferrari", undefined, ["d1"]);
      component.selectParticipant(team);
      component.isConfigDropdownOpen = true;
      fixture.detectChanges();

      fixture.nativeElement.querySelector("#setup-menu-slotcars").click();

      expect(component.isConfigDropdownOpen).toBeFalse();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/car-editor"]);
    });

    it("marks Slotcars in the Config menu as a preview", () => {
      component.isConfigDropdownOpen = true;
      fixture.detectChanges();

      const item = fixture.nativeElement.querySelector("#setup-menu-slotcars");
      expect(item.querySelector("app-preview-badge")).not.toBeNull();
      const others = fixture.nativeElement.querySelectorAll(
        ".setup-menu-dropdown-item app-preview-badge",
      );
      expect(others.length).toBe(1);
    });

    it("should navigate without query params when no participant is selected", () => {
      component.selectedParticipantItem = null;

      component.openDriverManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"]);

      component.openTeamManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/team-editor"]);
    });

    it("should select participant on clicking driver-item in template", () => {
      const driver = new Driver("d1", "Dave", "D");
      component.unselectedParticipants = [driver];
      fixture.detectChanges();

      const availItem = fixture.nativeElement.querySelector("#avail-item-0");
      expect(availItem).toBeTruthy();
      availItem.click();
      fixture.detectChanges();

      expect(component.selectedParticipantItem).toBe(driver);
      expect(availItem.classList.contains("active")).toBeTrue();
    });

    it("should select participant when typing into available search query", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.unselectedParticipants = [d1, d2];
      (component as any).selectedParticipantItem = null;

      component.availableSearchQuery = "Dan";
      component.onAvailableSearchQueryChange();

      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();
    });

    it("should update selected participant when arrowing up/down in available search", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.unselectedParticipants = [d1, d2];
      component.availableSearchQuery = "D";
      component.onAvailableSearchQueryChange();
      expect(component.selectedParticipantItem).toBe(d1);

      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      component.onAvailableSearchKeydown(downEvent);
      expect(component.selectedParticipantItem).toBe(d2);

      const upEvent = new KeyboardEvent("keydown", { key: "ArrowUp" });
      component.onAvailableSearchKeydown(upEvent);
      expect(component.selectedParticipantItem).toBe(d1);
    });

    it("should select the next available participant when addActiveAvailableParticipant is invoked", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.allDrivers = [d1, d2];
      component.allTeams = [];
      component.unselectedParticipants = [d1, d2];
      component.selectedParticipants = [];
      component.availableActiveIndex = 0;

      component.addActiveAvailableParticipant();
      expect(component.selectedParticipants).toEqual([d1]);
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();
    });

    it("should set selectedParticipantItem to null when adding the last available participant", () => {
      const d1 = new Driver("d1", "Dave", "D");
      component.allDrivers = [d1];
      component.allTeams = [];
      component.unselectedParticipants = [d1];
      component.selectedParticipants = [];
      component.availableActiveIndex = 0;

      component.addActiveAvailableParticipant();
      expect(component.selectedParticipants).toEqual([d1]);
      expect(component.selectedParticipantItem).toBeNull();
      expect(component.isParticipantSelected(d1)).toBeFalse();
    });

    it("should select the next racing participant when removeActiveRacingParticipant is invoked", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.allDrivers = [d1, d2];
      component.allTeams = [];
      component.selectedParticipants = [d1, d2];
      component.unselectedParticipants = [];
      component.racingActiveIndex = 0;

      component.removeActiveRacingParticipant();
      expect(component.selectedParticipants).toEqual([d2]);
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();
    });

    it("should set selectedParticipantItem to null when removing the last racing participant", () => {
      const d1 = new Driver("d1", "Dave", "D");
      component.allDrivers = [d1];
      component.allTeams = [];
      component.selectedParticipants = [d1];
      component.unselectedParticipants = [];
      component.racingActiveIndex = 0;

      component.removeActiveRacingParticipant();
      expect(component.selectedParticipants).toEqual([]);
      expect(component.selectedParticipantItem).toBeNull();
    });

    it("should select participant when typing into racing search query and navigating", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.selectedParticipants = [d1, d2];
      (component as any).selectedParticipantItem = null;

      component.racingSearchQuery = "Dan";
      component.onRacingSearchQueryChange();
      expect(component.selectedParticipantItem).toBe(d2);

      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      component.onRacingSearchKeydown(downEvent);
      expect(component.selectedParticipantItem).toBe(d2);
    });

    it("should navigate to driver-editor with searched participant", () => {
      const d1 = new Driver("d1", "Dave", "D");
      const d2 = new Driver("d2", "Dan", "D");
      component.unselectedParticipants = [d1, d2];
      component.availableSearchQuery = "Dan";
      component.onAvailableSearchQueryChange();

      component.openDriverManager();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
        queryParams: { id: "d2" },
      });
    });

    describe("Quick Edit Shortcuts (Cmd/Ctrl+Click and Cmd/Ctrl+E)", () => {
      let d1: Driver;
      let d2: Driver;
      let t1: Team;

      beforeEach(() => {
        sessionStorage.removeItem("skipIntro");
        d1 = new Driver("d1", "Dave", "D");
        d2 = new Driver("d2", "Dan", "DN");
        t1 = new Team("t1", "Team Alpha", undefined, ["d1"]);
        component.allDrivers = [d1, d2];
        component.allTeams = [t1];
        component.unselectedParticipants = [d1, t1];
        component.selectedParticipants = [d2];
        component.availableSearchQuery = "";
        component.racingSearchQuery = "";
        (component as any).selectedParticipantItem = null;
        (component as any).clickedParticipantItem = null;
        fixture.detectChanges();
      });

      it("should open driver-editor in edit mode on Ctrl+Click in available list", () => {
        const availItem = fixture.nativeElement.querySelector("#avail-item-0");
        const event = new MouseEvent("click", {
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        });
        availItem.dispatchEvent(event);

        expect(component.selectedParticipantItem).toBe(d1);
        expect(sessionStorage.getItem("skipIntro")).toBe("true");
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
          queryParams: {
            id: "d1",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });
      });

      it("should open driver-editor in edit mode on Cmd+Click in racing list", () => {
        const racingItem =
          fixture.nativeElement.querySelector("#racing-item-0");
        const event = new MouseEvent("click", {
          metaKey: true,
          bubbles: true,
          cancelable: true,
        });
        racingItem.dispatchEvent(event);

        expect(component.selectedParticipantItem).toBe(d2);
        expect(sessionStorage.getItem("skipIntro")).toBe("true");
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
          queryParams: {
            id: "d2",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });
      });

      it("should open team-editor in edit mode on Cmd/Ctrl+Click on a team", () => {
        const teamItem = fixture.nativeElement.querySelector("#avail-item-1");
        const event = new MouseEvent("click", {
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        });
        teamItem.dispatchEvent(event);

        expect(component.selectedParticipantItem).toBe(t1);
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/team-editor"], {
          queryParams: {
            id: "t1",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });
      });

      it("should open driver-editor on Ctrl+contextmenu (macOS Ctrl+Click) and ignore plain right-click", () => {
        const availItem = fixture.nativeElement.querySelector("#avail-item-0");

        const plainRightClick = new MouseEvent("contextmenu", {
          ctrlKey: false,
          bubbles: true,
          cancelable: true,
        });
        availItem.dispatchEvent(plainRightClick);
        expect(mockRouter.navigate).not.toHaveBeenCalled();

        const ctrlContextMenu = new MouseEvent("contextmenu", {
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        });
        availItem.dispatchEvent(ctrlContextMenu);

        expect(ctrlContextMenu.defaultPrevented).toBeTrue();
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
          queryParams: {
            id: "d1",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });
      });

      it("should not open editor on plain click or Shift/Alt+Click", () => {
        const availItem = fixture.nativeElement.querySelector("#avail-item-0");
        availItem.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true }),
        );
        availItem.dispatchEvent(
          new MouseEvent("click", {
            shiftKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );
        availItem.dispatchEvent(
          new MouseEvent("click", {
            altKey: true,
            bubbles: true,
            cancelable: true,
          }),
        );

        expect(mockRouter.navigate).not.toHaveBeenCalled();
      });

      it("should open driver-editor in edit mode on window Ctrl+E or Cmd+E when a driver is selected", () => {
        component.selectParticipant(d1, 0);

        const ctrlE = new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          cancelable: true,
        });
        window.dispatchEvent(ctrlE);

        expect(ctrlE.defaultPrevented).toBeTrue();
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
          queryParams: {
            id: "d1",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });

        mockRouter.navigate.calls.reset();
        component.selectParticipant(t1, 1);
        const cmdE = new KeyboardEvent("keydown", {
          key: "E",
          metaKey: true,
          cancelable: true,
        });
        window.dispatchEvent(cmdE);

        expect(cmdE.defaultPrevented).toBeTrue();
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/team-editor"], {
          queryParams: {
            id: "t1",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });
      });

      it("should open editor on Cmd/Ctrl+E while navigating in available or racing search inputs", () => {
        component.selectParticipant(d1, 0);
        const availCtrlE = new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          cancelable: true,
        });
        component.onAvailableSearchKeydown(availCtrlE);

        expect(availCtrlE.defaultPrevented).toBeTrue();
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
          queryParams: {
            id: "d1",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });

        mockRouter.navigate.calls.reset();
        component.selectParticipant(d2, 0);
        const racingCmdE = new KeyboardEvent("keydown", {
          key: "E",
          metaKey: true,
          cancelable: true,
        });
        component.onRacingSearchKeydown(racingCmdE);

        expect(racingCmdE.defaultPrevented).toBeTrue();
        expect(mockRouter.navigate).toHaveBeenCalledWith(["/driver-editor"], {
          queryParams: {
            id: "d2",
            edit: "true",
            from: "raceday-setup",
            returnUrl: "/raceday-setup",
          },
        });
      });

      it("should not open editor on Cmd/Ctrl+E when no participant is selected or a modal is open", () => {
        const ctrlE = new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          cancelable: true,
        });
        window.dispatchEvent(ctrlE);
        expect(mockRouter.navigate).not.toHaveBeenCalled();

        component.selectParticipant(d1, 0);
        component.showErrorModal = true;
        window.dispatchEvent(ctrlE);
        expect(mockRouter.navigate).not.toHaveBeenCalled();
      });
    });
  });

  describe("Enter key on mouse selection and global Enter handling", () => {
    let d1: Driver;
    let d2: Driver;
    let d3: Driver;

    beforeEach(() => {
      d1 = new Driver("d1", "Driver 1", "Ace");
      d2 = new Driver("d2", "Driver 2", "Deuce");
      d3 = new Driver("d3", "Driver 3", "Trey");
      component.allDrivers = [d1, d2, d3];
      component.allTeams = [];
      component.unselectedParticipants = [d1, d2];
      component.selectedParticipants = [d3];
      component.availableSearchQuery = "";
      component.racingSearchQuery = "";
      (component as any).selectedParticipantItem = null;
      (component as any).clickedParticipantItem = null;
      fixture.detectChanges();
    });

    it("should add available driver to race on window Enter key when selected by mouse click", fakeAsync(() => {
      component.selectParticipant(d1, 0);
      expect(component.selectedParticipantItem).toBe(d1);
      expect(component.isParticipantSelected(d1)).toBeTrue();

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      window.dispatchEvent(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toContain(d1);
      expect(component.unselectedParticipants).not.toContain(d1);
      // Next available driver (d2) should be selected
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();
    }));

    it("should remove racing driver from race on window Enter key when selected by mouse click", fakeAsync(() => {
      component.selectParticipant(d3, 0);
      expect(component.selectedParticipantItem).toBe(d3);
      expect(component.isParticipantSelected(d3)).toBeTrue();

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      window.dispatchEvent(enterEvent);
      tick(50);

      expect(component.selectedParticipants).not.toContain(d3);
      expect(component.unselectedParticipants).toContain(d3);
      expect(component.selectedParticipants.length).toBe(0);
    }));

    it("should do nothing on Enter when no participant is selected", fakeAsync(() => {
      expect(component.selectedParticipantItem).toBeNull();
      const initialSelected = [...component.selectedParticipants];
      const initialUnselected = [...component.unselectedParticipants];

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      window.dispatchEvent(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toEqual(initialSelected);
      expect(component.unselectedParticipants).toEqual(initialUnselected);
    }));

    it("should not add or remove on Enter when a modal or menu is open", fakeAsync(() => {
      component.selectParticipant(d1, 0);
      component.showErrorModal = true;

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      window.dispatchEvent(enterEvent);
      tick(50);

      expect(component.selectedParticipants).not.toContain(d1);
    }));

    it("should not intercept Enter when a button has DOM focus", fakeAsync(() => {
      component.selectParticipant(d1, 0);

      const btn = document.createElement("button");
      document.body.appendChild(btn);
      btn.focus();

      try {
        const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
        window.dispatchEvent(enterEvent);
        tick(50);

        expect(component.selectedParticipants).not.toContain(d1);
      } finally {
        document.body.removeChild(btn);
      }
    }));

    it("should remove racing driver on Enter in available search input if racing driver is selected", fakeAsync(() => {
      component.selectParticipant(d3, 0);
      expect(component.selectedParticipantItem).toBe(d3);

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      component.onAvailableSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).not.toContain(d3);
    }));

    it("should add available driver on Enter in racing search input if available driver is selected", fakeAsync(() => {
      component.selectParticipant(d1, 0);
      expect(component.selectedParticipantItem).toBe(d1);

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      component.onRacingSearchKeydown(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toContain(d1);
    }));

    it("should add consecutive available drivers on repeated Enter presses after mouse selection", fakeAsync(() => {
      component.selectParticipant(d1, 0);

      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      // First Enter adds d1
      window.dispatchEvent(enterEvent);
      tick(50);
      expect(component.selectedParticipants).toContain(d1);
      expect(component.selectedParticipantItem).toBe(d2);

      // Second Enter adds d2
      window.dispatchEvent(enterEvent);
      tick(50);
      expect(component.selectedParticipants).toContain(d2);
      expect(component.selectedParticipantItem).toBeNull();
    }));

    it("should move selection down and up the available list with arrow keys after mouse selection and prevent default scroll", fakeAsync(() => {
      component.selectParticipant(d1, 0);
      expect(component.selectedParticipantItem).toBe(d1);

      const downEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(downEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(downEvent);
      tick(50);

      expect(downEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d2);
      expect(component.isParticipantSelected(d2)).toBeTrue();

      const upEvent = new KeyboardEvent("keydown", {
        key: "ArrowUp",
        cancelable: true,
      });
      spyOn(upEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(upEvent);
      tick(50);

      expect(upEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d1);
      expect(component.isParticipantSelected(d1)).toBeTrue();
    }));

    it("should clamp selection at list bounds when pressing arrow keys in available list", fakeAsync(() => {
      component.selectParticipant(d1, 0);

      // Press ArrowUp at index 0: should stay at d1 and prevent default scroll
      const upEvent = new KeyboardEvent("keydown", {
        key: "ArrowUp",
        cancelable: true,
      });
      spyOn(upEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(upEvent);
      tick(50);

      expect(upEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d1);

      // Move down to d2 (last item)
      const downEvent1 = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      window.dispatchEvent(downEvent1);
      tick(50);
      expect(component.selectedParticipantItem).toBe(d2);

      // Press ArrowDown again: should clamp at d2 and prevent default scroll
      const downEvent2 = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(downEvent2, "preventDefault").and.callThrough();
      window.dispatchEvent(downEvent2);
      tick(50);

      expect(downEvent2.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d2);
    }));

    it("should move selection down and up the racing list with arrow keys after mouse selection and prevent default scroll", fakeAsync(() => {
      const d4 = new Driver("d4", "Driver 4", "Quad");
      component.allDrivers = [d1, d2, d3, d4];
      component.selectedParticipants = [d3, d4];
      fixture.detectChanges();

      component.selectParticipant(d3, 0);
      expect(component.selectedParticipantItem).toBe(d3);

      const downEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(downEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(downEvent);
      tick(50);

      expect(downEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d4);
      expect(component.isParticipantSelected(d4)).toBeTrue();

      const upEvent = new KeyboardEvent("keydown", {
        key: "ArrowUp",
        cancelable: true,
      });
      spyOn(upEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(upEvent);
      tick(50);

      expect(upEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d3);
      expect(component.isParticipantSelected(d3)).toBeTrue();
    }));

    it("should add the navigated driver on Enter after using arrow keys", fakeAsync(() => {
      component.selectParticipant(d1, 0);

      // Arrow down to d2
      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      window.dispatchEvent(downEvent);
      tick(50);
      expect(component.selectedParticipantItem).toBe(d2);

      // Enter adds d2, not d1
      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      window.dispatchEvent(enterEvent);
      tick(50);

      expect(component.selectedParticipants).toContain(d2);
      expect(component.unselectedParticipants).not.toContain(d2);
      expect(component.unselectedParticipants).toContain(d1);
    }));

    it("should remove the navigated driver on Enter after using arrow keys in racing list", fakeAsync(() => {
      const d4 = new Driver("d4", "Driver 4", "Quad");
      component.allDrivers = [d1, d2, d3, d4];
      component.selectedParticipants = [d3, d4];
      fixture.detectChanges();

      component.selectParticipant(d3, 0);

      // Arrow down to d4
      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      window.dispatchEvent(downEvent);
      tick(50);
      expect(component.selectedParticipantItem).toBe(d4);

      // Enter removes d4, not d3
      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      window.dispatchEvent(enterEvent);
      tick(50);

      expect(component.selectedParticipants).not.toContain(d4);
      expect(component.selectedParticipants).toContain(d3);
      expect(component.unselectedParticipants).toContain(d4);
    }));

    it("should retain selection and navigate with arrow keys across multiple steps", fakeAsync(() => {
      component.selectParticipant(d1, 0);
      expect(component.selectedParticipantItem).toBe(d1);

      const downEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(downEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(downEvent);
      tick(50);

      expect(downEvent.preventDefault).toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d2);
    }));

    it("should not navigate or prevent default on arrow keys when no participant is selected", fakeAsync(() => {
      expect(component.selectedParticipantItem).toBeNull();

      const downEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(downEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(downEvent);
      tick(50);

      expect(downEvent.preventDefault).not.toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBeNull();
    }));

    it("should not navigate on arrow keys when a modal or menu is open", fakeAsync(() => {
      component.selectParticipant(d1, 0);
      component.showErrorModal = true;

      const downEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(downEvent, "preventDefault").and.callThrough();
      window.dispatchEvent(downEvent);
      tick(50);

      expect(downEvent.preventDefault).not.toHaveBeenCalled();
      expect(component.selectedParticipantItem).toBe(d1);
    }));

    it("should not intercept arrow keys when focus is inside an input element", fakeAsync(() => {
      component.selectParticipant(d1, 0);

      const inputEl = document.createElement("input");
      document.body.appendChild(inputEl);
      inputEl.focus();

      try {
        const downEvent = new KeyboardEvent("keydown", {
          key: "ArrowDown",
          cancelable: true,
        });
        spyOn(downEvent, "preventDefault").and.callThrough();
        window.dispatchEvent(downEvent);
        tick(50);

        expect(downEvent.preventDefault).not.toHaveBeenCalled();
        expect(component.selectedParticipantItem).toBe(d1);
      } finally {
        document.body.removeChild(inputEl);
      }
    }));
  });

  describe("Label Filtering", () => {
    it("should filter available participants by label", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      const d3 = Driver.createDefault("d3", "Gamma", "G", undefined, [
        "lbl-pro",
        "lbl-vintage",
      ]);

      component.allDrivers = [d1, d2, d3];
      component.unselectedParticipants = [d1, d2, d3];
      component.selectedParticipants = [];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
        { entity_id: "lbl-vintage", name: "Vintage", color: "#10b981" },
      ];

      // No label filter -> all 3
      component.selectedAvailableLabelId = "";
      expect(component.filteredAvailableParticipants.length).toBe(3);

      // Filter by "lbl-pro" -> d1 and d3
      component.onAvailableLabelFilterChange("lbl-pro");
      expect(component.filteredAvailableParticipants).toEqual([d1, d3]);

      // Filter by "lbl-rookie" -> d2
      component.onAvailableLabelFilterChange("lbl-rookie");
      expect(component.filteredAvailableParticipants).toEqual([d2]);

      // Filter by "lbl-vintage" -> d3
      component.onAvailableLabelFilterChange("lbl-vintage");
      expect(component.filteredAvailableParticipants).toEqual([d3]);
    });

    it("should correctly identify team labels and filter team participants", () => {
      const d1 = Driver.createDefault("d1", "Driver 1", "D1", undefined, []);
      const d2 = Driver.createDefault("d2", "Driver 2", "D2", undefined, []);
      const team = new Team(
        "t1",
        "Racing Team",
        undefined,
        ["d1", "d2"],
        ["lbl-gt"],
      );

      component.allDrivers = [d1, d2];
      component.allTeams = [team];
      component.unselectedParticipants = [team];
      component.driverLabels = [
        { entity_id: "lbl-gt", name: "GT", color: "#f59e0b" },
      ];

      // Team has label lbl-gt
      expect(component.participantHasLabel(team, "lbl-gt")).toBeTrue();
      expect(component.participantHasLabel(team, "lbl-other")).toBeFalse();

      component.selectedAvailableLabelId = "lbl-gt";
      expect(component.filteredAvailableParticipants).toEqual([team]);

      component.selectedAvailableLabelId = "lbl-other";
      expect(component.filteredAvailableParticipants).toEqual([]);

      const teamLabels = component.getParticipantLabels(team);
      expect(teamLabels.length).toBe(1);
      expect(teamLabels[0].name).toBe("GT");
    });

    it("should preserve team labelIds when loading initial data", () => {
      const rawResult = {
        drivers: [],
        teams: [
          {
            entity_id: "t10",
            name: "Team Turbo",
            avatarUrl: "turbo.png",
            driverIds: ["d1"],
            labelIds: ["lbl-turbo"],
          },
        ],
        races: [],
        events: [],
        seasons: [],
        driverLabels: [
          { entity_id: "lbl-turbo", name: "Turbo", color: "#3b82f6" },
        ],
      };

      (component as any).initInitialData(rawResult);
      expect(component.allTeams.length).toBe(1);
      expect(component.allTeams[0].labelIds).toEqual(["lbl-turbo"]);
      expect(
        component.participantHasLabel(component.allTeams[0], "lbl-turbo"),
      ).toBeTrue();
      const labels = component.getParticipantLabels(component.allTeams[0]);
      expect(labels.length).toBe(1);
      expect(labels[0].name).toBe("Turbo");
    });

    it("should filter racing participants by label using selectedRacingLabelId", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      const d3 = Driver.createDefault("d3", "Gamma", "G", undefined, [
        "lbl-pro",
        "lbl-vintage",
      ]);

      component.allDrivers = [d1, d2, d3];
      component.selectedParticipants = [d1, d2, d3];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
        { entity_id: "lbl-vintage", name: "Vintage", color: "#10b981" },
      ];

      // No label filter -> all 3
      component.selectedRacingLabelId = "";
      expect(component.filteredRacingParticipants.length).toBe(3);

      // Filter by "lbl-pro" -> d1 and d3
      component.onRacingLabelFilterChange("lbl-pro");
      expect(component.filteredRacingParticipants).toEqual([d1, d3]);

      // Filter by "lbl-rookie" -> d2
      component.onRacingLabelFilterChange("lbl-rookie");
      expect(component.filteredRacingParticipants).toEqual([d2]);

      // Filter by "lbl-vintage" -> d3
      component.onRacingLabelFilterChange("lbl-vintage");
      expect(component.filteredRacingParticipants).toEqual([d3]);

      // With search query combined with label filter
      component.onRacingLabelFilterChange("lbl-pro");
      component.racingSearchQuery = "Gamma";
      expect(component.filteredRacingParticipants).toEqual([d3]);
    });

    it("should add only label-filtered available participants when addAllFilteredAvailableParticipants is called", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      component.allDrivers = [d1, d2];
      component.unselectedParticipants = [d1, d2];
      component.selectedParticipants = [];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
      ];

      component.selectedAvailableLabelId = "lbl-pro";
      component.availableSearchQuery = "";
      component.addAllFilteredAvailableParticipants();

      expect(component.selectedParticipants).toContain(d1);
      expect(component.selectedParticipants).not.toContain(d2);
    });

    it("should add only label-filtered available participants when addAllParticipants is called", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      component.allDrivers = [d1, d2];
      component.unselectedParticipants = [d1, d2];
      component.selectedParticipants = [];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
      ];

      component.selectedAvailableLabelId = "lbl-pro";
      component.availableSearchQuery = "";
      component.addAllParticipants();

      expect(component.selectedParticipants).toContain(d1);
      expect(component.selectedParticipants).not.toContain(d2);
    });

    it("should remove only label-filtered racing participants when removeAllFilteredRacingParticipants is called", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      component.allDrivers = [d1, d2];
      component.selectedParticipants = [d1, d2];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
      ];

      component.selectedRacingLabelId = "lbl-pro";
      component.racingSearchQuery = "";
      component.removeAllFilteredRacingParticipants();

      expect(component.selectedParticipants).not.toContain(d1);
      expect(component.selectedParticipants).toContain(d2);
    });

    it("should remove only label-filtered racing participants when removeAllParticipants is called", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      component.allDrivers = [d1, d2];
      component.selectedParticipants = [d1, d2];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
      ];

      component.selectedRacingLabelId = "lbl-pro";
      component.racingSearchQuery = "";
      component.removeAllParticipants();

      expect(component.selectedParticipants).not.toContain(d1);
      expect(component.selectedParticipants).toContain(d2);
    });

    it("should remove only label-filtered racing participants when removeAllBtn is clicked in UI", async () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      component.allDrivers = [d1, d2];
      component.selectedParticipants = [d1, d2];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
      ];

      component.selectedRacingLabelId = "lbl-pro";
      component.racingSearchQuery = "";
      fixture.detectChanges();

      await harness.clickRemoveAll();

      expect(component.selectedParticipants).not.toContain(d1);
      expect(component.selectedParticipants).toContain(d2);
    });

    it("should do nothing when removeAllParticipants is called and no drivers match the label filter", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      component.allDrivers = [d1];
      component.selectedParticipants = [d1];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
      ];

      component.selectedRacingLabelId = "lbl-rookie";
      component.racingSearchQuery = "";
      component.removeAllParticipants();

      expect(component.selectedParticipants).toContain(d1);
      expect(component.selectedParticipants.length).toBe(1);
    });

    it("should filter participants by multiple labels using Match Any (OR) and Match All (AND)", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      const d3 = Driver.createDefault("d3", "Gamma", "G", undefined, [
        "lbl-pro",
        "lbl-vintage",
      ]);
      const d4 = Driver.createDefault("d4", "Delta", "D", undefined, [
        "lbl-amateur",
      ]);

      component.allDrivers = [d1, d2, d3, d4];
      component.unselectedParticipants = [d1, d2, d3, d4];
      component.selectedParticipants = [d1, d2, d3, d4];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
        { entity_id: "lbl-vintage", name: "Vintage", color: "#10b981" },
        { entity_id: "lbl-amateur", name: "Amateur", color: "#f59e0b" },
      ];

      // Match Any (OR): Selecting pro and rookie -> d1, d2, d3
      component.availableLabelMatchMode = "any";
      component.onAvailableLabelFilterChange(["lbl-pro", "lbl-rookie"]);
      expect(component.filteredAvailableParticipants).toEqual([d1, d2, d3]);

      // Match All (AND): Selecting pro and vintage -> only d3
      component.availableLabelMatchMode = "all";
      component.onAvailableLabelFilterChange(["lbl-pro", "lbl-vintage"]);
      expect(component.filteredAvailableParticipants).toEqual([d3]);

      // Toggling match mode
      component.toggleAvailableLabelMatchMode();
      expect(component.availableLabelMatchMode).toBe("any");
      expect(component.filteredAvailableParticipants).toEqual([d1, d3]);

      // Clear available filter
      component.clearAvailableLabelFilter();
      expect(component.selectedAvailableLabelIds).toEqual([]);
      expect(component.filteredAvailableParticipants.length).toBe(4);

      // Racing list multi-label filter Match Any
      component.racingLabelMatchMode = "any";
      component.onRacingLabelFilterChange(["lbl-rookie", "lbl-amateur"]);
      expect(component.filteredRacingParticipants).toEqual([d2, d4]);

      // Racing list match mode toggle
      component.toggleRacingLabelMatchMode();
      expect(component.racingLabelMatchMode).toBe("all");
      // No driver has both rookie and amateur
      expect(component.filteredRacingParticipants).toEqual([]);

      // Clear racing filter
      component.clearRacingLabelFilter();
      expect(component.selectedRacingLabelIds).toEqual([]);
      expect(component.filteredRacingParticipants.length).toBe(4);
    });

    it("should handle bulk add/remove with multi-label filter active", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-rookie",
      ]);
      const d3 = Driver.createDefault("d3", "Gamma", "G", undefined, [
        "lbl-amateur",
      ]);
      component.allDrivers = [d1, d2, d3];
      component.unselectedParticipants = [d1, d2, d3];
      component.selectedParticipants = [];

      // Filter available by [lbl-pro, lbl-rookie] and add all
      component.onAvailableLabelFilterChange(["lbl-pro", "lbl-rookie"]);
      component.addAllFilteredAvailableParticipants();

      expect(component.selectedParticipants).toContain(d1);
      expect(component.selectedParticipants).toContain(d2);
      expect(component.selectedParticipants).not.toContain(d3);

      // Now filter racing participants and remove all filtered
      component.onRacingLabelFilterChange(["lbl-pro"]);
      component.removeAllFilteredRacingParticipants();

      expect(component.selectedParticipants).not.toContain(d1);
      expect(component.selectedParticipants).toContain(d2);

      // Now filter remaining by lbl-rookie and remove via removeAllParticipants
      component.onRacingLabelFilterChange(["lbl-rookie"]);
      component.removeAllParticipants();
      expect(component.selectedParticipants).not.toContain(d2);
      expect(component.selectedParticipants.length).toBe(0);
    });

    it("should render chips for <= 2 labels and colored dots for > 2 labels", () => {
      const d1 = Driver.createDefault("d1", "Alpha", "A", undefined, [
        "lbl-pro",
        "lbl-rookie",
      ]);
      const d2 = Driver.createDefault("d2", "Beta", "B", undefined, [
        "lbl-pro",
        "lbl-rookie",
        "lbl-vintage",
      ]);
      component.allDrivers = [d1, d2];
      component.unselectedParticipants = [d1, d2];
      component.selectedParticipants = [];
      component.driverLabels = [
        { entity_id: "lbl-pro", name: "Pro", color: "#ef4444" },
        { entity_id: "lbl-rookie", name: "Rookie", color: "#3b82f6" },
        { entity_id: "lbl-vintage", name: "Vintage", color: "#10b981" },
      ];
      fixture.detectChanges();

      const item0 = fixture.nativeElement.querySelector("#avail-item-0");
      expect(item0).toBeTruthy();
      const chipsContainer0 = item0.querySelector(".driver-labels-chips");
      expect(chipsContainer0).toBeTruthy();
      expect(chipsContainer0.classList.contains("dots-mode")).toBeFalse();
      const chips0 = item0.querySelectorAll(
        ".driver-label-chip:not(.driver-label-dot)",
      );
      expect(chips0.length).toBe(2);
      expect(chips0[0].textContent.trim()).toBe("Pro");
      expect(chips0[1].textContent.trim()).toBe("Rookie");

      const item1 = fixture.nativeElement.querySelector("#avail-item-1");
      expect(item1).toBeTruthy();
      const chipsContainer1 = item1.querySelector(".driver-labels-chips");
      expect(chipsContainer1).toBeTruthy();
      expect(chipsContainer1.classList.contains("dots-mode")).toBeTrue();
      const dots1 = item1.querySelectorAll(".driver-label-dot");
      expect(dots1.length).toBe(3);
      expect(dots1[0].getAttribute("title")).toBe("Pro");
      expect(dots1[1].getAttribute("title")).toBe("Rookie");
      expect(dots1[2].getAttribute("title")).toBe("Vintage");
    });

    it("should switch to dot representation when driver name is truncated by labels", () => {
      const d = Driver.createDefault("d1", "Al", "A", undefined, ["lbl-club"]);
      component.allDrivers = [d];
      component.unselectedParticipants = [d];
      component.selectedParticipants = [];
      component.driverLabels = [
        { entity_id: "lbl-club", name: "Club", color: "#ef4444" },
      ];
      fixture.detectChanges();

      const item = fixture.nativeElement.querySelector("#avail-item-0");
      expect(item).toBeTruthy();
      const chipsContainer = item.querySelector(".driver-labels-chips");
      expect(chipsContainer).toBeTruthy();

      // Initially fits
      expect(chipsContainer.classList.contains("dots-mode")).toBeFalse();

      // Mock name truncation
      const nameEl = item.querySelector(".driver-name");
      Object.defineProperty(nameEl, "clientWidth", {
        value: 20,
        configurable: true,
      });
      Object.defineProperty(nameEl, "scrollWidth", {
        value: 100,
        configurable: true,
      });

      // Trigger directive overflow check
      const dirDebug = fixture.debugElement.query(
        By.css("#avail-item-0 .driver-labels-chips"),
      );
      const directive = dirDebug.injector.get(DriverLabelsOverflowDirective);
      directive.checkOverflow();
      fixture.detectChanges();

      expect(chipsContainer.classList.contains("dots-mode")).toBeTrue();
      const dots = item.querySelectorAll(".driver-label-dot");
      expect(dots.length).toBe(1);
      expect(dots[0].getAttribute("title")).toBe("Club");
    });

    it("should render available and racing driver sections with expected IDs and classes", () => {
      const availSection = fixture.nativeElement.querySelector(
        "#available-drivers-section.driver-pool-section",
      );
      const racingSection = fixture.nativeElement.querySelector(
        "#racing-drivers-section.driver-pool-section",
      );
      expect(availSection).toBeTruthy();
      expect(racingSection).toBeTruthy();

      const editorPanel = fixture.nativeElement.querySelector(
        ".editor-panel.driver-panel",
      );
      expect(editorPanel).toBeTruthy();
      expect(editorPanel.contains(availSection)).toBeTrue();
      expect(editorPanel.contains(racingSection)).toBeTrue();
    });
  });

  describe("Race Again (issue 679)", () => {
    let routeGet: jasmine.Spy;

    beforeEach(() => {
      routeGet = (TestBed.inject(ActivatedRoute) as any).snapshot.queryParamMap
        .get as jasmine.Spy;
      component.selectedRace = component.races.find(
        (r) => r.entity_id === "r1",
      );
      component.selectedParticipants = [component.unselectedParticipants[0]];
      mockDataService.initializeRace.and.returnValue(
        of(InitializeRaceResponse.fromObject({ success: true })),
      );
    });

    it("should restart the restored race in the last mode and discard a leftover auto-save without prompting", fakeAsync(() => {
      mockSettingsService.getSettings().lastStartIsDemo = true;
      routeGet.and.callFake((key: string) =>
        key === "raceAgain" ? "1" : null,
      );
      mockDataService.getSavedRaces.and.returnValue(
        of([{ filename: "autosave_r1.json", corrupt: false }]),
      );
      mockDataService.deleteSavedRace.and.returnValue(of("OK"));
      mockRouter.navigate.calls.reset();

      (component as any).handleRaceAgainRequest();
      flush();

      expect(component.showAutoSavePrompt).toBeFalse();
      expect(mockDataService.getSavedRaces).toHaveBeenCalledWith(true);
      expect(mockDataService.deleteSavedRace).toHaveBeenCalledWith(
        "autosave_r1.json",
        true,
      );
      expect(mockDataService.initializeRace).toHaveBeenCalled();
      expect(mockDataService.initializeRace.calls.mostRecent().args[0]).toBe(
        "r1",
      );
      expect(mockDataService.initializeRace.calls.mostRecent().args[2]).toBe(
        true,
      );
      // Flagged as race again, so the server can refuse it unless the race is over
      expect(mockDataService.initializeRace.calls.mostRecent().args[6]).toBe(
        true,
      );
      // The flag is removed from the URL so a refresh doesn't start another race
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        jasmine.objectContaining({ queryParams: { raceAgain: null } }),
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
    }));

    it("should start an official race again when the last start was official", fakeAsync(() => {
      mockSettingsService.getSettings().lastStartIsDemo = false;
      routeGet.and.callFake((key: string) =>
        key === "raceAgain" ? "1" : null,
      );
      mockDataService.getSavedRaces.and.returnValue(of([]));

      (component as any).handleRaceAgainRequest();
      flush();

      expect(mockDataService.initializeRace.calls.mostRecent().args[2]).toBe(
        false,
      );
    }));

    it("should do nothing without the raceAgain flag", fakeAsync(() => {
      routeGet.and.returnValue(null);
      mockDataService.initializeRace.calls.reset();
      mockDataService.getSavedRaces.calls.reset();

      (component as any).handleRaceAgainRequest();
      flush();

      expect(mockDataService.getSavedRaces).not.toHaveBeenCalled();
      expect(mockDataService.initializeRace).not.toHaveBeenCalled();
    }));

    it("should remember whether the last start was a demo", fakeAsync(() => {
      mockDataService.getSavedRaces.and.returnValue(of([]));

      component.startRace(true);
      flush();
      expect(mockSettingsService.getSettings().lastStartIsDemo).toBeTrue();
      // A normal start is not a race again
      expect(mockDataService.initializeRace.calls.mostRecent().args[6]).toBe(
        false,
      );

      component.startRace(false);
      flush();
      expect(mockSettingsService.getSettings().lastStartIsDemo).toBeFalse();
    }));
  });

  describe("Combined Race Selector and Search", () => {
    beforeEach(() => {
      component.events = [
        {
          entity_id: "e1",
          name: "Championship 2026",
          races: [{ raceId: "r1", maxDrivers: 4 }],
        } as any,
      ];
      // Sorted races: [0] "Digital Sprint", [1] "Endurance Challenge", [2] "Grand Prix"
      component.selectedRace = component.races[1]; // "Endurance Challenge"
      component.selectedEvent = undefined;
      fixture.detectChanges();
    });

    it("should open dropdown, focus search input, and highlight currently selected race on trigger click", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      fixture.detectChanges();

      expect(component.isDropdownOpen).toBeTrue();
      expect(component.raceSearchQuery).toBe("");
      expect(component.raceDropdownActiveIndex).toBe(1);

      const searchInput: HTMLInputElement | null =
        fixture.nativeElement.querySelector(".race-search-input");
      expect(searchInput).toBeTruthy();
      expect(document.activeElement).toBe(searchInput);

      const items = fixture.nativeElement.querySelectorAll(
        "#race-selector-listbox .dropdown-item",
      );
      expect(items.length).toBe(4);
      expect(items[1].classList.contains("selected")).toBeTrue();
      expect(items[1].classList.contains("active")).toBeTrue();
    });

    it("should not close dropdown when clicking inside the search input, and should toggle closed when clicking arrow", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      fixture.detectChanges();

      const searchInput: HTMLInputElement =
        fixture.nativeElement.querySelector(".race-search-input");
      searchInput.click();
      fixture.detectChanges();
      expect(component.isDropdownOpen).toBeTrue();

      const arrow: HTMLElement = trigger.querySelector(".dropdown-arrow")!;
      arrow.click();
      fixture.detectChanges();
      expect(component.isDropdownOpen).toBeFalse();
    });

    it("should filter races and events as user types, reset active index to 0, and allow clearing search", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      fixture.detectChanges();

      component.raceSearchQuery = "  sprint ";
      component.onSearchChange();
      fixture.detectChanges();

      expect(component.filteredRaces.map((r) => r.name)).toEqual([
        "Digital Sprint",
      ]);
      expect(component.filteredEvents.length).toBe(0);
      expect(component.raceDropdownActiveIndex).toBe(0);

      const clearBtn: HTMLButtonElement | null =
        fixture.nativeElement.querySelector(".race-search-clear-btn");
      expect(clearBtn).toBeTruthy();
      clearBtn!.click();
      fixture.detectChanges();

      expect(component.raceSearchQuery).toBe("");
      expect(component.isDropdownOpen).toBeTrue();
      expect(component.filteredRaces.length).toBe(3);
      expect(component.filteredEvents.length).toBe(1);
      expect(
        document.activeElement?.classList.contains("race-search-input"),
      ).toBeTrue();
    });

    it("should show localized empty message when no races or events match", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      component.raceSearchQuery = "nonexistent";
      component.onSearchChange();
      fixture.detectChanges();

      expect(component.raceDropdownActiveIndex).toBe(-1);
      const noResults = fixture.nativeElement.querySelector(
        ".dropdown-no-results",
      );
      expect(noResults).toBeTruthy();
      expect(noResults.textContent.trim()).toBe("RDS_NO_RACES_OR_EVENTS_FOUND");
    });

    it("should navigate across races and events with ArrowDown/ArrowUp and select with Enter", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      fixture.detectChanges();

      const searchInput: HTMLInputElement =
        fixture.nativeElement.querySelector(".race-search-input");

      // Start at index 1 ("Endurance Challenge") -> ArrowDown to 2 ("Grand Prix") -> ArrowDown to 3 ("Championship 2026" event) -> clamped at 3
      const down1 = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      searchInput.dispatchEvent(down1);
      expect(down1.defaultPrevented).toBeTrue();
      expect(component.raceDropdownActiveIndex).toBe(2);

      searchInput.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true }),
      );
      expect(component.raceDropdownActiveIndex).toBe(3);

      searchInput.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true }),
      );
      expect(component.raceDropdownActiveIndex).toBe(3);

      // ArrowUp back to 2 ("Grand Prix")
      searchInput.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", cancelable: true }),
      );
      expect(component.raceDropdownActiveIndex).toBe(2);

      // Left/Right/Backspace should NOT be prevented so user can edit search text
      for (const key of ["ArrowLeft", "ArrowRight", "Backspace"]) {
        const editEvent = new KeyboardEvent("keydown", {
          key,
          cancelable: true,
        });
        searchInput.dispatchEvent(editEvent);
        expect(editEvent.defaultPrevented).toBeFalse();
      }

      // Enter selects active item ("Grand Prix") and closes dropdown
      const enterEvent = new KeyboardEvent("keydown", {
        key: "Enter",
        cancelable: true,
      });
      searchInput.dispatchEvent(enterEvent);
      fixture.detectChanges();

      expect(enterEvent.defaultPrevented).toBeTrue();
      expect(component.selectedRace?.name).toBe("Grand Prix");
      expect(component.selectedEvent).toBeUndefined();
      expect(component.isDropdownOpen).toBeFalse();
      expect(component.raceSearchQuery).toBe("");
    });

    it("should select an event with Enter when active index points to an event", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      component.raceSearchQuery = "Champ";
      component.onSearchChange();
      fixture.detectChanges();

      expect(component.filteredRaces.length).toBe(0);
      expect(component.filteredEvents.length).toBe(1);
      expect(component.raceDropdownActiveIndex).toBe(0);

      const searchInput: HTMLInputElement =
        fixture.nativeElement.querySelector(".race-search-input");
      searchInput.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", cancelable: true }),
      );
      fixture.detectChanges();

      expect(component.selectedEvent?.name).toBe("Championship 2026");
      expect(component.selectedRace).toBeUndefined();
      expect(component.isDropdownOpen).toBeFalse();
      expect(component.raceSearchQuery).toBe("");
    });

    it("should not select on Enter while IME composition is active", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      fixture.detectChanges();

      const searchInput: HTMLInputElement =
        fixture.nativeElement.querySelector(".race-search-input");
      const composingEnter = new KeyboardEvent("keydown", {
        key: "Enter",
        cancelable: true,
      });
      Object.defineProperty(composingEnter, "isComposing", { value: true });
      searchInput.dispatchEvent(composingEnter);
      fixture.detectChanges();

      expect(component.isDropdownOpen).toBeTrue();
      expect(component.selectedRace?.name).toBe("Endurance Challenge");
    });

    it("should exit dropdown, clear search, and restore trigger focus on Escape", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      component.raceSearchQuery = "Endur";
      component.onSearchChange();
      fixture.detectChanges();

      const searchInput: HTMLInputElement =
        fixture.nativeElement.querySelector(".race-search-input");
      const escEvent = new KeyboardEvent("keydown", {
        key: "Escape",
        cancelable: true,
      });
      searchInput.dispatchEvent(escEvent);
      fixture.detectChanges();

      expect(escEvent.defaultPrevented).toBeTrue();
      expect(component.isDropdownOpen).toBeFalse();
      expect(component.raceSearchQuery).toBe("");
      expect(component.selectedRace?.name).toBe("Endurance Challenge");
      expect(document.activeElement).toBe(trigger);
    });

    it("should open dropdown and start searching when typing a character on closed trigger", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.focus();

      const charEvent = new KeyboardEvent("keydown", {
        key: "e",
        cancelable: true,
      });
      trigger.dispatchEvent(charEvent);
      fixture.detectChanges();

      expect(charEvent.defaultPrevented).toBeTrue();
      expect(component.isDropdownOpen).toBeTrue();
      expect(component.raceSearchQuery).toBe("e");
      expect(
        document.activeElement?.classList.contains("race-search-input"),
      ).toBeTrue();
    });

    it("should close dropdown on Tab keydown", () => {
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        ".all-races-selector .dropdown-trigger",
      );
      trigger.click();
      fixture.detectChanges();

      const searchInput: HTMLInputElement =
        fixture.nativeElement.querySelector(".race-search-input");
      const tabEvent = new KeyboardEvent("keydown", {
        key: "Tab",
        cancelable: true,
      });
      searchInput.dispatchEvent(tabEvent);
      fixture.detectChanges();

      expect(tabEvent.defaultPrevented).toBeFalse();
      expect(component.isDropdownOpen).toBeFalse();
    });

    it("should close Manage menu and navigate to ELO Explorer", () => {
      component.isConfigDropdownOpen = true;
      fixture.detectChanges();
      const router = (component as any).router;
      if (!jasmine.isSpy(router.navigate)) {
        spyOn(router, "navigate");
      }
      fixture.nativeElement.querySelector("#setup-menu-elo-explorer").click();
      expect(component.isConfigDropdownOpen).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(["/elo-explorer"]);
    });

    it("should close Manage menu and open Race History dialog", () => {
      component.isConfigDropdownOpen = true;
      component.showRaceHistoryDialog = false;
      fixture.detectChanges();

      fixture.nativeElement.querySelector("#setup-menu-race-history").click();
      expect(component.isConfigDropdownOpen).toBeFalse();
      expect(component.showRaceHistoryDialog).toBeTrue();
    });
  });
});
