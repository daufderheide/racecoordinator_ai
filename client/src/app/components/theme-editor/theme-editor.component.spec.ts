import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { BehaviorSubject, of, Subject } from "rxjs";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { CustomUI } from "@app/models/custom-ui";
import { Settings } from "@app/models/settings";
import { Theme } from "@app/models/theme";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";

import { ThemeEditorComponent } from "./theme-editor.component";

describe("ThemeEditorComponent", () => {
  let component: ThemeEditorComponent;
  let fixture: ComponentFixture<ThemeEditorComponent>;
  let mockDataService: any;
  let mockSettingsService: any;
  let mockThemeService: any;
  let mockTranslationService: any;
  let mockLogger: any;
  let mockRouter: any;
  let mockActivatedRoute: any;
  let mockNavigationService: any;
  let mockRaceConnectionService: any;
  let mockChildWindowManagerService: any;
  let mockHelpService: any;

  let testThemes: Theme[];
  let testCustomUIs: CustomUI[];
  let testAssets: any[];
  let queryParamsSubject: BehaviorSubject<any>;

  beforeEach(async () => {
    testThemes = [
      {
        entity_id: "default_classic_rc_ai",
        name: "Classic",
        is_default: true,
        uiId: "ui1",
        slots: { "flag.racing": "a1", "gauge.fuel": "fuel_asset" },
        audio_slots: {
          yellowflag: { type: "preset" },
          countdown: { type: "tts", text: "Countdown" },
        },
        driver_audio_overrides: {},
      },
      {
        entity_id: "custom_theme_1",
        name: "Custom Theme",
        is_default: false,
        uiId: "ui1",
        slots: { "flag.racing": "a2" },
        audio_slots: {},
        driver_audio_overrides: {},
      },
    ];

    testCustomUIs = [
      {
        entity_id: "ui1",
        name: "Default UI",
        is_default: true,
      },
    ];

    testAssets = [
      {
        id: "a1",
        entity_id: "a1",
        type: "image",
        name: "Flag 1",
        url: "/assets/flag1.png",
      },
      {
        id: "a2",
        entity_id: "a2",
        type: "image",
        name: "Flag 2",
        url: "/assets/flag2.png",
      },
      {
        id: "fuel_asset",
        entity_id: "fuel_asset",
        type: "image_set",
        name: "Fuel Gauge",
        images: ["/assets/fuel1.png"],
      },
      {
        id: "sound1",
        entity_id: "sound1",
        type: "sound",
        name: "Beep",
        url: "/assets/beep.wav",
      },
    ];

    queryParamsSubject = new BehaviorSubject<any>({
      id: "default_classic_rc_ai",
    });

    mockDataService = {
      getThemes: jasmine.createSpy("getThemes").and.returnValue(of(testThemes)),
      getCustomUIs: jasmine
        .createSpy("getCustomUIs")
        .and.returnValue(of(testCustomUIs)),
      listAssets: jasmine
        .createSpy("listAssets")
        .and.returnValue(of(testAssets)),
      createTheme: jasmine.createSpy("createTheme").and.callFake((t) =>
        of({
          ...t,
          entity_id: "created_theme_" + Math.random().toString(36).substring(7),
        }),
      ),
      updateTheme: jasmine
        .createSpy("updateTheme")
        .and.callFake((_id, t) => of(t)),
      deleteTheme: jasmine.createSpy("deleteTheme").and.returnValue(of(true)),
      exportThemeBlob: jasmine
        .createSpy("exportThemeBlob")
        .and.returnValue(of(new Blob(["ZIP"], { type: "application/zip" }))),
      importTheme: jasmine
        .createSpy("importTheme")
        .and.returnValue(
          of({ entity_id: "imported_theme_1", name: "Imported Theme" }),
        ),
      getAssetUrl: jasmine
        .createSpy("getAssetUrl")
        .and.returnValue("/assets/fuel1.png"),
    };

    mockSettingsService = {
      getSettings: jasmine
        .createSpy("getSettings")
        .and.returnValue(new Settings()),
      saveSettings: jasmine.createSpy("saveSettings"),
    };

    mockThemeService = {
      initialize: jasmine
        .createSpy("initialize")
        .and.returnValue(Promise.resolve()),
      setActiveTheme: jasmine.createSpy("setActiveTheme"),
      resolveAssetId: jasmine.createSpy("resolveAssetId").and.returnValue(null),
    };

    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((key: string) => {
        if (key === "THM_TITLE") return "Themes";
        if (key === "THM_THEME_NAME") return "Theme Name";
        if (key === "THM_UI_LAYOUT") return "UI Layout";
        if (key === "THM_ERROR_NAME_INVALID") return "Theme name is invalid";
        if (key === "UE_DEFAULT_THEME_NAME") return "New Theme";
        if (key === "UE_LABEL_DEFAULT_THEME") return "Classic";
        return key;
      }),
    };

    mockLogger = {
      info: jasmine.createSpy("info"),
      warn: jasmine.createSpy("warn"),
      error: jasmine.createSpy("error"),
      debug: jasmine.createSpy("debug"),
    };

    mockRouter = {
      navigate: jasmine.createSpy("navigate"),
      navigateByUrl: jasmine.createSpy("navigateByUrl"),
      url: "/theme-editor",
    };

    mockActivatedRoute = {
      queryParams: queryParamsSubject.asObservable(),
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy("get").and.returnValue(null),
        },
      },
    };

    mockNavigationService = {
      canGoBack: jasmine.createSpy("canGoBack").and.returnValue(false),
      goBack: jasmine.createSpy("goBack"),
      setLastEditedId: jasmine.createSpy("setLastEditedId"),
      getLastEditedId: jasmine
        .createSpy("getLastEditedId")
        .and.returnValue(null),
    };

    mockRaceConnectionService = {
      connect: jasmine.createSpy("connect"),
      disconnect: jasmine.createSpy("disconnect"),
    };

    mockChildWindowManagerService = {
      isRacePreservingRoute: jasmine
        .createSpy("isRacePreservingRoute")
        .and.callFake((url: string) => {
          if (!url) return false;
          if (url.includes("raceday-setup")) return false;
          return (
            url.startsWith("/default-raceday") ||
            url === "/raceday" ||
            url.startsWith("/theme-editor")
          );
        }),
      closeAllWindows: jasmine.createSpy("closeAllWindows"),
    };

    mockHelpService = {
      startGuide: jasmine.createSpy("startGuide"),
    };

    await TestBed.configureTestingModule({
      imports: [FormsModule, ThemeEditorComponent],
      providers: [
        { provide: DataService, useValue: mockDataService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: LoggerService, useValue: mockLogger },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: NavigationService, useValue: mockNavigationService },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
        {
          provide: ChildWindowManagerService,
          useValue: mockChildWindowManagerService,
        },
        { provide: HelpService, useValue: mockHelpService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ThemeEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  describe("Initialization & Data Loading", () => {
    it("should load themes, UIs, and assets on init", () => {
      expect(mockDataService.getThemes).toHaveBeenCalled();
      expect(mockDataService.getCustomUIs).toHaveBeenCalled();
      expect(mockDataService.listAssets).toHaveBeenCalled();
      expect(component.allThemes.length).toBe(2);
      expect(component.displayCustomUIs.length).toBe(1);
      expect(component.assets.length).toBe(4);
      expect(component.soundAssets.length).toBe(1);
      expect(component.selectedThemeId).toBe("default_classic_rc_ai");
      expect(component.editingTheme?.name).toBe("Classic");
      expect(component.isLoading).toBeFalse();

      fixture.detectChanges();
      const uiLabel = fixture.nativeElement.querySelector(
        "#theme-ui-selector .theme-control-label",
      );
      expect(uiLabel).toBeTruthy();
      expect(uiLabel.textContent.trim()).toBe("UI Layout");
    });

    it("should respect edit query parameter", () => {
      queryParamsSubject.next({
        id: "custom_theme_1",
        edit: "true",
      });
      expect(component.selectedThemeId).toBe("custom_theme_1");
      expect(component.isEditMode).toBeTrue();
    });

    it("should provide select items for dropdown", () => {
      const items = component.themeSelectItems;
      expect(items.length).toBe(2);
      expect(items[0].id).toBe("default_classic_rc_ai");
    });
  });

  describe("Theme Selection & Navigation", () => {
    it("selectThemeById should update selectedThemeId, clone themes, and push URL", () => {
      component.selectThemeById("custom_theme_1", true);
      expect(component.selectedThemeId).toBe("custom_theme_1");
      expect(component.editingTheme?.entity_id).toBe("custom_theme_1");
      expect(mockNavigationService.setLastEditedId).toHaveBeenCalledWith(
        "theme",
        "custom_theme_1",
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith([], {
        relativeTo: mockActivatedRoute,
        queryParams: { id: "custom_theme_1" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    });

    it("onSelectThemeById should prompt discard when dirty", fakeAsync(() => {
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.name = "Modified Classic";
      }
      expect(component.isDirtyState()).toBeTrue();

      spyOn(component.lifecycle, "confirmDiscard").and.returnValue(
        Promise.resolve(false),
      );

      component.onSelectThemeById("custom_theme_1");
      tick();

      expect(component.lifecycle.confirmDiscard).toHaveBeenCalled();
      expect(component.selectedThemeId).toBe("default_classic_rc_ai");
    }));

    it("onSelectThemeById should switch theme when clean", () => {
      component.onSelectThemeById("custom_theme_1");
      expect(component.selectedThemeId).toBe("custom_theme_1");
      expect(component.isEditMode).toBeFalse();
    });

    it("onBack should navigate to returnUrl if present", () => {
      (
        mockActivatedRoute.snapshot.queryParamMap.get as jasmine.Spy
      ).and.returnValue("/ui-editor");
      component.onBack();
      expect(mockRouter.navigateByUrl).toHaveBeenCalledWith("/ui-editor");
    });

    it("onBack should fallback to navigationService.goBack or raceday-setup", () => {
      (
        mockActivatedRoute.snapshot.queryParamMap.get as jasmine.Spy
      ).and.returnValue(null);
      mockNavigationService.canGoBack.and.returnValue(true);
      component.onBack();
      expect(mockNavigationService.goBack).toHaveBeenCalled();

      mockNavigationService.canGoBack.and.returnValue(false);
      component.onBack();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    });
  });

  describe("Edit Mode & Auto-Save", () => {
    it("onToggleEditMode should enter edit mode when off", () => {
      component.isEditMode = false;
      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();
    });

    it("onToggleEditMode should exit edit mode if clean", () => {
      component.isEditMode = true;
      component.onToggleEditMode();
      expect(component.isEditMode).toBeFalse();
    });

    it("onToggleEditMode should alert if dirty but name is invalid", () => {
      spyOn(window, "alert");
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.name = "   ";
      }
      component.onToggleEditMode();
      expect(window.alert).toHaveBeenCalledWith("Theme name is invalid");
      expect(component.isEditMode).toBeTrue();
    });

    it("saveCurrentTheme should update theme and exit edit mode", async () => {
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.name = "Renamed Classic";
      }
      await component.saveCurrentTheme();

      expect(mockDataService.updateTheme).toHaveBeenCalledWith(
        "default_classic_rc_ai",
        jasmine.objectContaining({ name: "Renamed Classic" }),
      );
      expect(component.isEditMode).toBeFalse();
      expect(component.originalTheme?.name).toBe("Renamed Classic");
    });

    it("hasChanges and isDirtyState should correctly report changes", () => {
      expect(component.hasChanges()).toBeFalse();
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.name = "Dirty Theme";
      }
      expect(component.hasChanges()).toBeTrue();
      expect(component.isDirtyState()).toBeTrue();
    });

    it("isConfigValid should validate name non-empty and unique", () => {
      if (component.editingTheme) {
        component.editingTheme.name = "Valid Unique";
      }
      expect(component.isConfigValid()).toBeTrue();

      if (component.editingTheme) {
        component.editingTheme.name = "   ";
      }
      expect(component.isConfigValid()).toBeFalse();

      if (component.editingTheme) {
        component.editingTheme.name = "Custom Theme"; // Duplicate of second theme
      }
      expect(component.isConfigValid()).toBeFalse();
    });

    it("should update companion_theme_ids and mark dirty and save in payload", async () => {
      expect(component.hasChanges()).toBeFalse();
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.companion_theme_ids = ["custom_theme_1"];
      }
      component.captureState();
      expect(component.hasChanges()).toBeTrue();
      expect(component.isDirtyState()).toBeTrue();

      await component.saveCurrentTheme();
      expect(mockDataService.updateTheme).toHaveBeenCalledWith(
        "default_classic_rc_ai",
        jasmine.objectContaining({ companion_theme_ids: ["custom_theme_1"] }),
      );
      expect(component.originalTheme?.companion_theme_ids).toEqual([
        "custom_theme_1",
      ]);
    });

    it("should default companion_theme_ids to all themes when selecting a theme without companion_theme_ids", () => {
      component.selectThemeById("custom_theme_1");
      expect(component.editingTheme?.companion_theme_ids).toEqual([
        "default_classic_rc_ai",
        "custom_theme_1",
      ]);
      expect(component.areAllCompanionThemesSelected).toBeTrue();
    });

    it("should correctly report areAllCompanionThemesSelected", () => {
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.companion_theme_ids = [
          "default_classic_rc_ai",
          "custom_theme_1",
        ];
      }
      expect(component.areAllCompanionThemesSelected).toBeTrue();

      if (component.editingTheme) {
        component.editingTheme.companion_theme_ids = ["default_classic_rc_ai"];
      }
      expect(component.areAllCompanionThemesSelected).toBeFalse();

      if (component.editingTheme) {
        component.editingTheme.companion_theme_ids = [];
      }
      expect(component.areAllCompanionThemesSelected).toBeFalse();

      component.editingTheme = null as any;
      expect(component.areAllCompanionThemesSelected).toBeFalse();
    });

    it("should toggle select all and deselect all companion themes", () => {
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.companion_theme_ids = ["default_classic_rc_ai"];
      }
      expect(component.areAllCompanionThemesSelected).toBeFalse();

      // When not all are selected, toggle should select all
      component.toggleSelectAllCompanionThemes();
      expect(component.editingTheme?.companion_theme_ids).toEqual([
        "default_classic_rc_ai",
        "custom_theme_1",
      ]);
      expect(component.areAllCompanionThemesSelected).toBeTrue();

      // When all are selected, toggle should deselect all
      component.toggleSelectAllCompanionThemes();
      expect(component.editingTheme?.companion_theme_ids).toEqual([]);
      expect(component.areAllCompanionThemesSelected).toBeFalse();
      expect(component.isDirtyState()).toBeTrue();

      // When not in edit mode, toggle does nothing
      component.isEditMode = false;
      component.toggleSelectAllCompanionThemes();
      expect(component.editingTheme?.companion_theme_ids).toEqual([]);
    });

    it("should render select-all button in DOM only when in edit mode and handle click", () => {
      component.isEditMode = false;
      fixture.detectChanges();

      let btn = fixture.nativeElement.querySelector(
        "#theme-select-all-companions-btn",
      );
      expect(btn).toBeNull();

      component.isEditMode = true;
      fixture.detectChanges();

      btn = fixture.nativeElement.querySelector(
        "#theme-select-all-companions-btn",
      );
      expect(btn).not.toBeNull();

      spyOn(component, "toggleSelectAllCompanionThemes").and.callThrough();
      btn.click();
      expect(component.toggleSelectAllCompanionThemes).toHaveBeenCalled();
    });
  });

  describe("CRUD Actions", () => {
    it("onAddNewTheme should create a new theme, switch to edit mode, and add new ID to existing themes with all selected", async () => {
      component.allThemes[0].companion_theme_ids = [
        "default_classic_rc_ai",
        "custom_theme_1",
      ];
      component.allThemes[1].companion_theme_ids = ["default_classic_rc_ai"]; // subset

      await component.onAddNewTheme();
      expect(mockDataService.createTheme).toHaveBeenCalled();
      expect(component.allThemes.length).toBe(3);
      expect(component.isEditMode).toBeTrue();

      const createdId = component.allThemes[2].entity_id;
      expect(component.allThemes[0].companion_theme_ids).toContain(createdId);
      expect(component.allThemes[1].companion_theme_ids).not.toContain(
        createdId,
      );
    });

    it("onCopyTheme should duplicate selected theme, switch to edit mode, and add new ID to themes with all selected", async () => {
      component.allThemes[0].companion_theme_ids = [
        "default_classic_rc_ai",
        "custom_theme_1",
      ];
      component.allThemes[1].companion_theme_ids = ["default_classic_rc_ai"]; // subset

      await component.onCopyTheme();
      expect(mockDataService.createTheme).toHaveBeenCalledWith(
        jasmine.objectContaining({
          name: "Classic (Copy)",
          is_default: false,
        }),
      );
      expect(component.allThemes.length).toBe(3);
      expect(component.isEditMode).toBeTrue();

      const copyId = component.allThemes[2].entity_id;
      expect(component.allThemes[0].companion_theme_ids).toContain(copyId);
      expect(component.allThemes[1].companion_theme_ids).not.toContain(copyId);
    });

    it("should allow deleting default themes and have delete button enabled", async () => {
      component.selectThemeById("default_classic_rc_ai");
      component.isEditMode = true;
      fixture.detectChanges();

      const editorTitle = fixture.debugElement.query(
        By.directive(EditorTitleComponent),
      )?.componentInstance as EditorTitleComponent;
      expect(editorTitle.disabledDelete()).toBeFalse();

      component.onDeleteTheme();
      expect(component.showDeleteConfirm).toBeTrue();

      await component.onConfirmDeleteTheme();
      expect(mockDataService.deleteTheme).toHaveBeenCalledWith(
        "default_classic_rc_ai",
      );
      expect(component.allThemes.length).toBe(1);
      expect(component.selectedThemeId).toBe("custom_theme_1");
      expect(component.isEditMode).toBeFalse();
    });

    it("should disable delete button when saving or when no theme is selected", () => {
      component.isSaving = true;
      fixture.detectChanges();
      const editorTitle = fixture.debugElement.query(
        By.directive(EditorTitleComponent),
      )?.componentInstance as EditorTitleComponent;
      expect(editorTitle.disabledDelete()).toBeTrue();

      component.isSaving = false;
      component.editingTheme = null;
      fixture.detectChanges();
      expect(editorTitle.disabledDelete()).toBeTrue();
    });

    it("onDeleteTheme should open delete confirmation for non-default theme", () => {
      component.selectThemeById("custom_theme_1");
      component.onDeleteTheme();
      expect(component.showDeleteConfirm).toBeTrue();

      component.onCancelDeleteTheme();
      expect(component.showDeleteConfirm).toBeFalse();
    });

    it("onConfirmDeleteTheme should delete theme and select next remaining theme", async () => {
      component.selectThemeById("custom_theme_1");
      await component.onConfirmDeleteTheme();

      expect(mockDataService.deleteTheme).toHaveBeenCalledWith(
        "custom_theme_1",
      );
      expect(component.allThemes.length).toBe(1);
      expect(component.selectedThemeId).toBe("default_classic_rc_ai");
    });

    it("onConfirmDeleteTheme should clear selection and last edited ID when deleting last theme", async () => {
      component.selectThemeById("custom_theme_1");
      await component.onConfirmDeleteTheme();
      mockNavigationService.setLastEditedId.calls.reset();

      await component.onConfirmDeleteTheme();
      expect(mockDataService.deleteTheme).toHaveBeenCalledWith(
        "default_classic_rc_ai",
      );
      expect(component.allThemes.length).toBe(0);
      expect(component.selectedThemeId).toBeNull();
      expect(component.editingTheme).toBeNull();
      expect(component.originalTheme).toBeNull();
      expect(mockNavigationService.setLastEditedId).toHaveBeenCalledWith(
        "theme",
        "",
      );
    });
  });

  describe("Slot & Audio Modifications", () => {
    it("onThemeSlotChanged should update slot and capture state", () => {
      component.isEditMode = true;
      component.onThemeSlotChanged("flag.racing", { entity_id: "a2" });
      expect(component.editingTheme?.slots["flag.racing"]).toBe("a2");
      expect(component.isDirtyState()).toBeTrue();
    });

    it("onThemeAudioChanged and onAudioAssetSelected should update audio configuration", () => {
      component.isEditMode = true;
      component.onThemeAudioChanged("yellowflag", "type", "tts");
      component.onAudioAssetSelected("yellowflag", { entity_id: "sound1" });

      expect(component.editingTheme?.audio_slots["yellowflag"]?.type).toBe(
        "tts",
      );
      expect(component.editingTheme?.audio_slots["yellowflag"]?.url).toBe(
        "sound1",
      );
      expect(component.isDirtyState()).toBeTrue();
    });

    it("should mute every main audio slot in one undoable edit", fakeAsync(() => {
      const customTheme = component.allThemes[1];
      customTheme.slots["audio.countdown"] = "legacy_countdown";
      customTheme.audio_slots = {
        "audio.yellowflag": { type: "preset", url: "sound1" },
        "audio.min_lap_time": { type: "tts", text: "Lap too fast" },
        "audio.race_over": { type: "none" },
      };
      customTheme.driver_audio_overrides = {
        d1: { type: "tts", text: "Driver One" },
      };
      component.selectThemeById(customTheme.entity_id);
      component.sectionsExpanded.audio = true;
      fixture.detectChanges();

      const selectButton = (): HTMLButtonElement | null =>
        fixture.nativeElement.querySelector("#theme-set-all-audio-none");
      expect(selectButton()).toBeNull();
      component.onSetAllAudioToNone();
      expect(mockDataService.updateTheme).not.toHaveBeenCalled();

      component.isEditMode = true;
      fixture.detectChanges();
      const undoCount = component.undoManager.undoStackCount;
      expect(selectButton()?.disabled).toBeFalse();
      selectButton()!.click();
      tick();
      fixture.detectChanges();

      expect(selectButton()?.disabled).toBeTrue();
      const activeAudioOptions = fixture.nativeElement.querySelectorAll(
        "#theme-audio-section .toggle-group .active",
      ) as NodeListOf<HTMLElement>;
      expect(
        Array.from(activeAudioOptions, (option) => option.textContent?.trim()),
      ).toEqual(component.mainAudioSlots.map(() => "AS_OPTION_NONE"));
      expect(component.undoManager.undoStackCount).toBe(undoCount + 1);
      expect(mockDataService.updateTheme).toHaveBeenCalledTimes(1);
      const muted = mockDataService.updateTheme.calls.mostRecent()
        .args[1] as Theme;
      for (const { key } of component.mainAudioSlots) {
        expect(muted.audio_slots[key]?.type).withContext(key).toBe("none");
      }
      expect(muted.audio_slots["audio.countdown"].url).toBe("legacy_countdown");
      expect(muted.audio_slots["audio.yellowflag"].url).toBe("sound1");
      expect(muted.audio_slots["audio.min_lap_time"].text).toBe("Lap too fast");
      expect(muted.slots).toEqual(customTheme.slots);
      expect(muted.driver_audio_overrides).toEqual(
        customTheme.driver_audio_overrides,
      );
      expect(component.allThemes[0].audio_slots).toEqual(
        testThemes[0].audio_slots,
      );

      component.onSetAllAudioToNone();
      expect(mockDataService.updateTheme).toHaveBeenCalledTimes(1);

      component.undoManager.undo();
      tick();
      expect(component.editingTheme?.audio_slots).toEqual(
        customTheme.audio_slots,
      );
      fixture.detectChanges();
      expect(selectButton()?.disabled).toBeFalse();

      component.undoManager.redo();
      tick();
      expect(component.editingTheme?.audio_slots).toEqual(muted.audio_slots);
    }));

    it("should save the previous audio configuration when undo runs during auto-save", fakeAsync(() => {
      const pendingSave = new Subject<Theme>();
      const customTheme = component.allThemes[1];
      customTheme.audio_slots = {
        "audio.yellowflag": { type: "preset", url: "sound1" },
      };
      component.selectThemeById(customTheme.entity_id);
      component.isEditMode = true;
      mockDataService.updateTheme.and.callFake((_id: string, theme: Theme) =>
        mockDataService.updateTheme.calls.count() === 1
          ? pendingSave
          : of(theme),
      );

      component.onSetAllAudioToNone();
      const firstSave = mockDataService.updateTheme.calls.mostRecent()
        .args[1] as Theme;
      expect(component.isAutoSaving).toBeTrue();
      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();
      expect(mockDataService.updateTheme).toHaveBeenCalledTimes(1);

      component.undoManager.undo();
      expect(mockDataService.updateTheme).toHaveBeenCalledTimes(1);
      expect(firstSave.audio_slots["audio.yellowflag"].type).toBe("none");

      pendingSave.next(firstSave);
      tick();

      expect(mockDataService.updateTheme).toHaveBeenCalledTimes(2);
      const restored = mockDataService.updateTheme.calls.mostRecent()
        .args[1] as Theme;
      expect(restored.audio_slots).toEqual(customTheme.audio_slots);
      expect(component.originalTheme?.audio_slots).toEqual(
        restored.audio_slots,
      );
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("onDriverAudioOverrideChange should set and remove driver overrides", () => {
      component.isEditMode = true;
      component.onDriverAudioOverrideChange({
        key: "driver_1",
        config: { type: "tts", text: "Driver One" },
      });
      expect(
        component.editingTheme?.driver_audio_overrides?.["driver_1"]?.text,
      ).toBe("Driver One");

      component.onDriverAudioOverrideChange({
        key: "driver_1",
        config: null,
      });
      expect(
        component.editingTheme?.driver_audio_overrides?.["driver_1"],
      ).toBeUndefined();
    });

    it("onResetDriverAudioOverrides should clear all driver audio overrides", () => {
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.driver_audio_overrides = {
          d1: { type: "preset" },
        };
      }
      component.onResetDriverAudioOverrides();
      expect(component.editingTheme?.driver_audio_overrides).toEqual({});
    });

    it("asset and audio resolvers should resolve URLs and configs", () => {
      expect(component.getFlagUrl("flag.racing")).toBeDefined();
      expect(component.getFuelGaugeUrl()).toBeDefined();
      expect(component.getAudioConfigForSlot("yellowflag")).toEqual({
        type: "preset",
      });
      expect(component.getAssetForSlot("flag.racing")).toBeDefined();
      expect(component.flagSlots.length).toBe(14);
      expect(component.lampSlots.length).toBe(3);
      expect(component.flagSlots.map((f) => f.slot)).toContain("flag.racing");
      expect(component.flagSlots.map((f) => f.slot)).toContain(
        "flag.disqualified",
      );
      expect(component.lampSlots.map((l) => l.slot)).toContain("lamp.green");
    });

    it("flag and countdown image pickers should open full-viewport dialog without CSS containment", () => {
      component.isEditMode = true;
      component.sectionsExpanded.flags = true;
      component.sectionsExpanded.countdown = true;
      component.sectionsExpanded.fuelGauge = true;
      fixture.detectChanges();

      const flagsGrid = fixture.nativeElement.querySelector(
        "#theme-flags-section .flags-grid",
      ) as HTMLElement;
      const countdownGrid = fixture.nativeElement.querySelector(
        "#theme-countdown-section .countdown-grid",
      ) as HTMLElement;
      expect(flagsGrid).toBeTruthy();
      expect(countdownGrid).toBeTruthy();
      expect(getComputedStyle(flagsGrid).contain).toBe("none");
      expect(getComputedStyle(countdownGrid).contain).toBe("none");

      const assertUnconstrainedSelectorDialog = (sectionSelector: string) => {
        const preview = fixture.nativeElement.querySelector(
          `${sectionSelector} app-image-selector .image-preview`,
        ) as HTMLElement;
        expect(preview).toBeTruthy();
        preview.click();
        fixture.detectChanges();

        const backdrop = fixture.nativeElement.querySelector(
          `${sectionSelector} app-item-selector .modal-backdrop`,
        ) as HTMLElement;
        const modalContent = fixture.nativeElement.querySelector(
          `${sectionSelector} app-item-selector .modal-content`,
        ) as HTMLElement;
        expect(backdrop).toBeTruthy();
        expect(modalContent).toBeTruthy();
        expect(getComputedStyle(backdrop).position).toBe("fixed");

        const backdropRect = backdrop.getBoundingClientRect();
        expect(backdropRect.top).toBe(0);
        expect(backdropRect.left).toBe(0);
        expect(backdropRect.width).toBe(window.innerWidth);
        expect(backdropRect.height).toBe(window.innerHeight);

        expect(modalContent.querySelector(".search-input")).toBeTruthy();
        expect(modalContent.querySelector(".btn-browse")).toBeTruthy();
        expect(modalContent.querySelector(".upload-card")).toBeTruthy();
        expect(
          modalContent.querySelector("app-asset-layout-switcher"),
        ).toBeTruthy();

        backdrop.click();
        fixture.detectChanges();
        expect(
          fixture.nativeElement.querySelector(
            `${sectionSelector} app-item-selector .modal-backdrop`,
          ),
        ).toBeNull();
      };

      assertUnconstrainedSelectorDialog("#theme-flags-section");
      assertUnconstrainedSelectorDialog("#theme-countdown-section");
    });

    it("should uniformly scale large images inside expander previews without clipping", async () => {
      const makeSvgUrl = (w: number, h: number) =>
        `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="red"/></svg>`,
        )}`;

      component.assets = [
        ...component.assets,
        {
          id: "large_square",
          entity_id: "large_square",
          type: "image",
          name: "Large Square",
          url: makeSvgUrl(500, 500),
        },
        {
          id: "large_tall",
          entity_id: "large_tall",
          type: "image",
          name: "Large Tall",
          url: makeSvgUrl(200, 800),
        },
        {
          id: "large_wide",
          entity_id: "large_wide",
          type: "image",
          name: "Large Wide",
          url: makeSvgUrl(1000, 200),
        },
      ];

      if (component.editingTheme) {
        component.editingTheme.slots["flag.racing"] = "large_wide";
        component.editingTheme.slots["lamp.red.dim"] = "large_square";
        component.editingTheme.slots["lamp.red.on"] = "large_tall";
      }
      component.sectionsExpanded.flags = true;
      component.sectionsExpanded.countdown = true;
      fixture.detectChanges();

      const waitForImg = async (img: HTMLImageElement) => {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
          });
        }
        if (img.decode) {
          await img.decode().catch(() => undefined);
        }
      };

      const flagPreview = fixture.nativeElement.querySelector(
        "#theme-flags-section app-image-selector .image-preview",
      ) as HTMLElement;
      const countdownPreviews = fixture.nativeElement.querySelectorAll(
        "#theme-countdown-section app-image-selector .image-preview",
      ) as NodeListOf<HTMLElement>;

      const squareImg = countdownPreviews[0].querySelector(
        "img.preview-img",
      ) as HTMLImageElement;
      const tallImg = countdownPreviews[1].querySelector(
        "img.preview-img",
      ) as HTMLImageElement;
      const wideImg = flagPreview.querySelector(
        "img.preview-img",
      ) as HTMLImageElement;

      expect(squareImg).toBeTruthy();
      expect(tallImg).toBeTruthy();
      expect(wideImg).toBeTruthy();

      await Promise.all([
        waitForImg(squareImg),
        waitForImg(tallImg),
        waitForImg(wideImg),
      ]);

      const assertUniformFit = (
        preview: HTMLElement,
        img: HTMLImageElement,
        expectedRatio: number,
      ) => {
        const previewRect = preview.getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();
        expect(imgRect.height).toBeGreaterThan(0);
        expect(imgRect.width).toBeGreaterThan(0);
        expect(imgRect.height).toBeLessThanOrEqual(120 + 0.5);
        expect(imgRect.height).toBeLessThanOrEqual(previewRect.height + 0.5);
        expect(imgRect.width).toBeLessThanOrEqual(previewRect.width + 0.5);
        expect(imgRect.width / imgRect.height).toBeCloseTo(expectedRatio, 1);
      };

      assertUniformFit(countdownPreviews[0], squareImg, 1);
      assertUniformFit(countdownPreviews[1], tallImg, 200 / 800);
      assertUniformFit(flagPreview, wideImg, 1000 / 200);
    });
  });

  describe("Expanders & Guided Tour", () => {
    it("toggleSection should toggle sections", () => {
      expect(component.sectionsExpanded.flags).toBeTrue();
      component.toggleSection("flags");
      expect(component.sectionsExpanded.flags).toBeFalse();
    });

    it("toggleAllSections should toggle all sections together", () => {
      component.toggleAllSections();
      expect(component.areAllSectionsExpanded()).toBeTrue();
      component.toggleAllSections();
      expect(component.areAllSectionsExpanded()).toBeFalse();
    });

    it("startHelp should trigger helpService.startGuide with theme-editor steps", () => {
      mockHelpService.startGuide.calls.reset();
      component.startHelp();
      expect(mockHelpService.startGuide).toHaveBeenCalledWith(
        jasmine.any(Array),
      );
    });

    it("getHelpSteps should return 10 guide steps in expected order and expand target sections", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(10);

      const targetIds = steps.map((s) => s.targetId);
      expect(targetIds).toEqual([
        undefined,
        "editor-object-nav",
        "edit-track-btn",
        "theme-controls-bar",
        "theme-flags-section",
        "theme-countdown-section",
        "theme-fuel-section",
        "theme-audio-section",
        "theme-driver-audio-section",
        "theme-window-themes-section",
      ]);

      expect(steps[2].highlightTargetId).toBe("toolbar-container");
      expect(steps[2].highlightSelector).toBe(".toolbar-container");

      component.sectionsExpanded.flags = false;
      component.sectionsExpanded.countdown = false;
      component.sectionsExpanded.fuelGauge = false;
      component.sectionsExpanded.audio = false;
      component.sectionsExpanded.driverAudioOverrides = false;
      component.sectionsExpanded.windowThemes = false;

      steps[4].onEnter?.();
      expect(component.sectionsExpanded.flags).toBeTrue();

      steps[5].onEnter?.();
      expect(component.sectionsExpanded.countdown).toBeTrue();

      steps[6].onEnter?.();
      expect(component.sectionsExpanded.fuelGauge).toBeTrue();

      steps[7].onEnter?.();
      expect(component.sectionsExpanded.audio).toBeTrue();

      steps[8].onEnter?.();
      expect(component.sectionsExpanded.driverAudioOverrides).toBeTrue();

      steps[9].onEnter?.();
      expect(component.sectionsExpanded.windowThemes).toBeTrue();
    });

    it("should verify that all guide step DOM targets exist in the component DOM", () => {
      component.isLoading = false;
      component.sectionsExpanded.flags = true;
      component.sectionsExpanded.countdown = true;
      component.sectionsExpanded.fuelGauge = true;
      component.sectionsExpanded.audio = true;
      component.sectionsExpanded.driverAudioOverrides = true;
      component.sectionsExpanded.windowThemes = true;
      fixture.detectChanges();

      const steps = component.getHelpSteps();
      GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
    });

    it("canDeactivate should prompt discard when dirty", () => {
      expect(component.canDeactivate()).toBeTrue();
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.name = "Dirty Theme";
      }
      spyOn(component.lifecycle, "confirmDiscard").and.returnValue(
        Promise.resolve(false),
      );
      component.canDeactivate();
      expect(component.lifecycle.confirmDiscard).toHaveBeenCalled();
    });
  });

  describe("Race Persistence and Lifecycle", () => {
    it("should connect RaceConnectionService on initialization", () => {
      expect(mockRaceConnectionService.connect).toHaveBeenCalled();
    });

    it("should disconnect RaceConnectionService on destroy", () => {
      fixture.destroy();
      expect(mockRaceConnectionService.disconnect).toHaveBeenCalled();
    });

    it("should close all child windows on destroy when navigating away from race preserving routes", () => {
      mockRouter.url = "/raceday-setup";
      mockRouter.getCurrentNavigation = jasmine
        .createSpy("getCurrentNavigation")
        .and.returnValue({
          extractedUrl: { toString: () => "/raceday-setup" },
        });
      fixture.destroy();
      expect(mockChildWindowManagerService.closeAllWindows).toHaveBeenCalled();
    });

    it("should preserve child windows on destroy when navigating to a race preserving route", () => {
      mockRouter.url = "/default-raceday";
      mockRouter.getCurrentNavigation = jasmine
        .createSpy("getCurrentNavigation")
        .and.returnValue({
          extractedUrl: { toString: () => "/default-raceday" },
        });
      fixture.destroy();
      expect(
        mockChildWindowManagerService.closeAllWindows,
      ).not.toHaveBeenCalled();
    });

    it("should disconnect and close windows on pagehide", () => {
      component.onPageHide();
      expect(mockRaceConnectionService.disconnect).toHaveBeenCalled();
      expect(mockChildWindowManagerService.closeAllWindows).toHaveBeenCalled();
    });
  });

  describe("Theme Export & Import", () => {
    it("should expose import and export buttons on EditorTitleComponent", () => {
      const titleDe = fixture.debugElement.query(
        By.directive(EditorTitleComponent),
      );
      const titleComp = titleDe.componentInstance as EditorTitleComponent;
      expect(titleComp.showImport()).toBeTrue();
      expect(titleComp.showExport()).toBeTrue();
      expect(titleComp.importTitleKey()).toBe("THM_BTN_IMPORT");
      expect(titleComp.exportTitleKey()).toBe("THM_BTN_EXPORT");
    });

    it("should export currently selected theme via DataService", async () => {
      await component.onExportTheme();
      expect(mockDataService.exportThemeBlob).toHaveBeenCalledWith(
        "default_classic_rc_ai",
      );
    });

    it("should trigger file input when importing without unsaved changes", () => {
      const inputEl = component.themeFileInput?.nativeElement;
      expect(inputEl).toBeTruthy();
      const clickSpy = spyOn(inputEl!, "click");
      component.onImportThemeClick();
      expect(clickSpy).toHaveBeenCalled();
    });

    it("should prompt discard before importing when dirty in edit mode", async () => {
      component.isEditMode = true;
      if (component.editingTheme) {
        component.editingTheme.name = "Unsaved Theme";
      }
      spyOn(component.lifecycle, "confirmDiscard").and.returnValue(
        Promise.resolve(true),
      );
      const clickSpy = spyOn(component.themeFileInput!.nativeElement, "click");

      component.onImportThemeClick();
      await Promise.resolve();

      expect(component.lifecycle.confirmDiscard).toHaveBeenCalled();
      expect(clickSpy).toHaveBeenCalled();
    });

    it("should import theme, refresh assets, and open success modal", async () => {
      const importedTheme = {
        entity_id: "imported_theme_1",
        name: "Imported Theme",
        is_default: false,
        slots: {},
        audio_slots: {},
      };
      mockDataService.getThemes.and.returnValue(
        of([...testThemes, importedTheme]),
      );
      const file = new File(["zip"], "imported_theme.zip", {
        type: "application/zip",
      });

      await component.onThemeFileSelected({
        target: { files: [file], value: "imported_theme.zip" },
      } as any);

      expect(mockDataService.importTheme).toHaveBeenCalledWith(file);
      expect(mockDataService.listAssets).toHaveBeenCalledTimes(2);
      expect(component.selectedThemeId).toBe("imported_theme_1");
      expect(component.showImportModal).toBeTrue();
      expect(component.importModalTitle).toBe("THM_IMPORT_SUCCESS_TITLE");

      component.closeImportModal();
      expect(component.showImportModal).toBeFalse();
    });

    it("should resolve conflict through FormatConflictModal choice", async () => {
      const file = new File(["zip"], "conflict.zip", {
        type: "application/zip",
      });
      component.pendingImportFile = file;
      component.showImportConflictModal = true;

      await component.onThemeConflictChoice("SAVE_COPY");

      expect(component.showImportConflictModal).toBeFalse();
      expect(mockDataService.importTheme).toHaveBeenCalledWith(
        file,
        "AUTO_RENAME",
      );
    });
  });

  describe("Window Role Theme Assignments", () => {
    it("should initialize windowThemes section collapsed and update dirty tracking when modified", async () => {
      expect(component.sectionsExpanded.windowThemes).toBeFalse();
      component.isEditMode = true;
      component.sectionsExpanded.windowThemes = true;
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector("#theme-window-themes-section"),
      ).toBeTruthy();

      component.editingTheme!.heat_results_theme_id = "custom_theme_1";
      component.editingTheme!.race_results_theme_id = "custom_theme_1";
      component.captureState();

      expect(component.isDirtyState()).toBeTrue();
      await component.saveCurrentTheme();
      expect(mockDataService.updateTheme).toHaveBeenCalledWith(
        "default_classic_rc_ai",
        jasmine.objectContaining({
          heat_results_theme_id: "custom_theme_1",
          race_results_theme_id: "custom_theme_1",
        }),
      );
    });
  });
});
