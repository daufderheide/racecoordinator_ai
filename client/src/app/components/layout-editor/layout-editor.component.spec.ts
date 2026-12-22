import {
  Component,
  input,
  output,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { of, Subject } from "rxjs";
import { DefaultRacedayComponent } from "@app/components/raceday/default-raceday.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { CustomUI } from "@app/models/custom-ui";
import { Settings } from "@app/models/settings";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { CustomUiService } from "@app/services/custom-ui.service";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";

import { LayoutEditorComponent } from "./layout-editor.component";
import {
  clearAllLastEditedWidgets,
  getLastEditedWidgetForLayout,
  setLastEditedWidgetForLayout,
} from "./layout-editor.helper";

@Component({
  selector: "app-default-raceday",
  template:
    '<ng-template #toolboxTemplate><div class="layout-customizer-toolbox-wrapper"></div></ng-template>',
  standalone: true,
})
class MockDefaultRacedayComponent {
  @ViewChild("toolboxTemplate", { static: true })
  toolboxTemplate?: TemplateRef<any>;
  isLayoutEditorMinimized = false;
  layoutEditorPosition = { x: 0, y: 0 };
  ensureToolboxVisible = jasmine.createSpy("ensureToolboxVisible");
  resetLayoutEditorPosition = jasmine.createSpy("resetLayoutEditorPosition");
  isUIEditorMode = input<boolean>(false);
  layoutCustomizing = input<boolean>(false);
  isPracticeLayoutEditor = input<boolean>(false);
  editingSettings = input<any>();
  activeCustomUi = input<any>();
  uiScale = input<number>(1);
  selectedWidgetId = input<string>("");
  selectedWidgetIds = input<string[]>([]);
  selectedAnchor = input<any>();
  isCountdownPreviewActive = input<boolean>(false);
  gridSession = input<any>();
  editorCanvasHeight: number | null = null;
  widgetSelected = output<any>();
  anchorSelected = output<any>();
  layoutChanged = output<any>();
  columnsChanged = output<any>();
  finishGrid = output<any>();
  deleteGrid = output<any>();
  gridBoundsChange = output<any>();
  selectionToggled = output<string>();
  boxSelected = output<any>();
  soleSelected = output<string>();
  flowHeightChanged = output<void>();
  syncLayoutFromEditor(_layout: any): void {}
}

describe("LayoutEditorComponent", () => {
  let component: LayoutEditorComponent;
  let fixture: ComponentFixture<LayoutEditorComponent>;
  let mockDataService: any;
  let mockSettingsService: any;
  let mockTranslationService: any;
  let mockLogger: any;
  let mockRouter: any;
  let mockActivatedRoute: any;
  let mockNavigationService: any;
  let mockRaceConnectionService: any;
  let mockChildWindowManagerService: any;
  let mockCustomUiService: any;
  let mockCustomWidgetService: jasmine.SpyObj<CustomWidgetService>;
  let mockHelpService: any;

  let testCustomUIs: CustomUI[];
  let testSettings: Settings;

  beforeEach(async () => {
    mockCustomWidgetService = jasmine.createSpyObj("CustomWidgetService", [
      "getWidgetDefinition",
    ]);
    testCustomUIs = [
      {
        entity_id: "default_ui_layout_rc_ai",
        name: "default",
        is_default: true,
        layoutJson: JSON.stringify({
          widgets: [
            {
              id: "w1",
              widgetType: "leaderboard",
              x: 10,
              y: 10,
              width: 200,
              height: 100,
            },
          ],
        }),
      },
      {
        entity_id: "practice_ui_layout_rc_ai",
        name: "practice",
        is_default: true,
        layoutJson: JSON.stringify({
          widgets: [
            {
              id: "w2",
              widgetType: "lane-column",
              x: 20,
              y: 20,
              width: 300,
              height: 150,
            },
          ],
        }),
      },
      {
        entity_id: "custom_ui_1",
        name: "Custom Grand Prix",
        is_default: false,
        layoutJson: JSON.stringify({
          widgets: [
            {
              id: "w3",
              widgetType: "clock",
              x: 30,
              y: 30,
              width: 100,
              height: 50,
            },
          ],
        }),
      },
    ];

    testSettings = new Settings();

    mockDataService = {
      getCustomUIs: jasmine
        .createSpy("getCustomUIs")
        .and.returnValue(of(testCustomUIs)),
      createCustomUI: jasmine.createSpy("createCustomUI").and.callFake((ui) =>
        of({
          ...ui,
          entity_id: "created_id_" + Math.random().toString(36).substring(7),
        }),
      ),
      updateCustomUI: jasmine
        .createSpy("updateCustomUI")
        .and.callFake((id, ui) => of(ui)),
      deleteCustomUI: jasmine
        .createSpy("deleteCustomUI")
        .and.returnValue(of(true)),
      updateRaceSubscription: jasmine.createSpy("updateRaceSubscription"),
    };

    mockSettingsService = {
      getSettings: jasmine
        .createSpy("getSettings")
        .and.returnValue(testSettings),
      saveSettings: jasmine.createSpy("saveSettings"),
    };

    mockTranslationService = {
      translate: jasmine
        .createSpy("translate")
        .and.callFake((key: string, params?: any) => {
          if (key === "UE_LABEL_DEFAULT_RACEDAY_UI")
            return "Default Raceday UI";
          if (key === "UE_LABEL_DEFAULT_PRACTICE_UI")
            return "Default Practice UI";
          if (key === "LE_TITLE") return "Layout Editor";
          if (key === "LE_ERROR_NAME_INVALID") return "Name invalid";
          if (key === "UE_DEFAULT_CUSTOM_UI_NAME") return "New UI Layout";
          if (key === "UE_ERROR_IMPORT_REASON" && params?.reason) {
            return `Reason: ${params.reason}`;
          }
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
      getCurrentNavigation: jasmine
        .createSpy("getCurrentNavigation")
        .and.returnValue(null),
      events: of(),
      url: "/layout-editor",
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
            url.startsWith("/layout-editor")
          );
        }),
      closeAllWindows: jasmine.createSpy("closeAllWindows"),
    };

    mockCustomUiService = {
      initialize: jasmine
        .createSpy("initialize")
        .and.returnValue(Promise.resolve()),
    };

    mockActivatedRoute = {
      queryParams: of({ id: "default_ui_layout_rc_ai" }),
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
      clearLastEditedId: jasmine.createSpy("clearLastEditedId"),
    };

    mockHelpService = {
      startGuide: jasmine.createSpy("startGuide"),
      currentStep$: of(null),
    };

    TestBed.overrideComponent(LayoutEditorComponent, {
      remove: { imports: [DefaultRacedayComponent] },
      add: { imports: [MockDefaultRacedayComponent] },
    });

    await TestBed.configureTestingModule({
      imports: [FormsModule, LayoutEditorComponent],
      providers: [
        { provide: DataService, useValue: mockDataService },
        { provide: SettingsService, useValue: mockSettingsService },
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
        { provide: CustomUiService, useValue: mockCustomUiService },
        { provide: CustomWidgetService, useValue: mockCustomWidgetService },
        { provide: HelpService, useValue: mockHelpService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LayoutEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.removeItem("rc.last_edited_layout_id");
    localStorage.removeItem("rc.last_edited_layout_widgets");
  });

  it("should initialize and load default layout", () => {
    expect(component).toBeTruthy();
    expect(component.allLayouts.length).toBe(3);
    expect(component.selectedLayoutId).toBe("default_ui_layout_rc_ai");
    expect(component.editingLayout).toBeTruthy();
    expect(component.isEditMode).toBeFalse();
    expect(component.isDefaultLayout).toBeTrue();
    const defaultSettings = new Settings();
    expect(component.editingLayout?.columnLayoutsJson).toBe(
      JSON.stringify(defaultSettings.columnLayouts),
    );
    const practiceLayout = component.allLayouts.find(
      (u) => u.entity_id === "practice_ui_layout_rc_ai",
    );
    expect(practiceLayout?.columnLayoutsJson).toBe(
      JSON.stringify(defaultSettings.practiceColumnLayouts),
    );
  });

  it("should show manifest names for third-party widgets in the list and inspector", () => {
    mockCustomWidgetService.getWidgetDefinition.and.returnValue({
      folderName: "club",
      manifest: { id: "club", name: "Club Split Times" },
    });

    expect(component.getWidgetDisplayName({ widgetType: "custom:club" })).toBe(
      "Club Split Times",
    );
    expect(component.getWidgetTypeDisplayName("custom:club")).toBe(
      "Club Split Times",
    );
    expect(mockTranslationService.translate).not.toHaveBeenCalledWith(
      "UE_WIDGET_TYPE_CUSTOM:CLUB",
    );
  });

  it("should build select items sorted naturally with localized default names", () => {
    const items = component.layoutSelectItems;
    expect(items.length).toBe(3);
    expect(items.some((i) => i.name === "Default Raceday UI")).toBeTrue();
  });

  describe("Selection and Navigation", () => {
    it("should select another layout when not dirty", () => {
      component.onSelectLayoutById("custom_ui_1");
      expect(component.selectedLayoutId).toBe("custom_ui_1");
      expect(component.editingLayout?.entity_id).toBe("custom_ui_1");
      expect(component.isDefaultLayout).toBeFalse();
    });

    it("should not switch layout if target ID matches current ID", () => {
      spyOn(component, "selectLayoutById");
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      expect(component.selectLayoutById).not.toHaveBeenCalled();
    });

    it("should prompt discard confirmation when dirty and switching layouts", fakeAsync(() => {
      component.onToggleEditMode(); // enter edit mode
      component.editingLayout!.name = "Modified Name";
      component.captureState();

      expect(component.isDirtyState()).toBeTrue();

      spyOn(component.lifecycle, "confirmDiscard").and.returnValue(
        Promise.resolve(true),
      );
      component.onSelectLayoutById("custom_ui_1");
      tick();

      expect(component.lifecycle.confirmDiscard).toHaveBeenCalled();
      expect(component.selectedLayoutId).toBe("custom_ui_1");
    }));

    it("should update URL with replaceUrl: true when selecting another layout", () => {
      component.selectLayoutById("custom_ui_1", true);
      expect(mockRouter.navigate).toHaveBeenCalledWith([], {
        relativeTo: mockActivatedRoute,
        queryParams: { id: "custom_ui_1" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    });

    it("should navigate to returnUrl when onBack is called and returnUrl is present", () => {
      mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
        (key: string) => {
          if (key === "returnUrl") return "/default-raceday";
          return null;
        },
      );
      component.onBack();
      expect(mockRouter.navigateByUrl).toHaveBeenCalledWith("/default-raceday");
    });

    it("should use navigationService.goBack when onBack is called without returnUrl and canGoBack is true", () => {
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);
      mockNavigationService.canGoBack.and.returnValue(true);
      component.onBack();
      expect(mockNavigationService.goBack).toHaveBeenCalled();
    });

    it("should navigate to /raceday-setup when onBack is called without returnUrl and cannot go back", () => {
      mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);
      mockNavigationService.canGoBack.and.returnValue(false);
      component.onBack();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    });
  });

  describe("Edit mode and Read-only mode", () => {
    it("should toggle into edit mode via onToggleEditMode", () => {
      expect(component.isEditMode).toBeFalse();
      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();
    });

    it("should exit edit mode without saving when not dirty", () => {
      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();
      component.onToggleEditMode();
      expect(component.isEditMode).toBeFalse();
      expect(mockDataService.updateCustomUI).not.toHaveBeenCalled();
    });

    it("should save changes and exit edit mode when dirty and valid", fakeAsync(() => {
      component.onSelectLayoutById("custom_ui_1");
      component.onToggleEditMode();

      component.editingLayout!.name = "Custom Grand Prix Updated";
      component.captureState();
      expect(component.isDirtyState()).toBeTrue();

      component.onToggleEditMode();
      tick();

      expect(mockDataService.updateCustomUI).toHaveBeenCalledWith(
        "custom_ui_1",
        jasmine.objectContaining({ name: "Custom Grand Prix Updated" }),
      );
      expect(component.isEditMode).toBeFalse();
    }));

    it("should alert and remain in edit mode if layout name is empty or duplicate", () => {
      spyOn(window, "alert");
      component.onSelectLayoutById("custom_ui_1");
      component.onToggleEditMode();

      component.editingLayout!.name = "";
      component.captureState();

      component.onToggleEditMode();
      expect(window.alert).toHaveBeenCalledWith("Name invalid");
      expect(component.isEditMode).toBeTrue();
      expect(mockDataService.updateCustomUI).not.toHaveBeenCalled();
    });
  });

  describe("Add, Copy, Delete", () => {
    it("should open new layout template modal on onAddNewLayout", () => {
      component.onAddNewLayout();
      expect(component.showNewLayoutModal).toBeTrue();
      expect(component.selectedNewLayoutTemplateId).toBe(
        "default_ui_layout_rc_ai",
      );
    });

    it("should create new layout when template modal confirms", fakeAsync(() => {
      component.openNewLayoutModal();
      expect(component.showNewLayoutModal).toBeTrue();

      component.onConfirmCreateLayout("default_ui_layout_rc_ai");
      tick();

      expect(component.showNewLayoutModal).toBeFalse();
      expect(mockDataService.createCustomUI).toHaveBeenCalled();
      expect(component.isEditMode).toBeTrue();
    }));

    it("should create empty layout when empty template is selected", fakeAsync(() => {
      component.onConfirmCreateLayout("empty");
      tick();

      expect(mockDataService.createCustomUI).toHaveBeenCalled();
      const createdArg = mockDataService.createCustomUI.calls.mostRecent()
        .args[0] as CustomUI;
      const layout = JSON.parse(createdArg.layoutJson || "{}");
      expect(layout.widgets).toEqual([]);
      expect(component.isEditMode).toBeTrue();
    }));

    it("should create practice layout when practice template is selected", fakeAsync(() => {
      component.onConfirmCreateLayout("practice_ui_layout_rc_ai");
      tick();

      expect(mockDataService.createCustomUI).toHaveBeenCalled();
      const createdArg = mockDataService.createCustomUI.calls.mostRecent()
        .args[0] as CustomUI;
      expect(createdArg.layoutJson).toContain("widget");
      expect(component.isEditMode).toBeTrue();
    }));

    it("should use factory default layout when default layout in allLayouts was modified by user", fakeAsync(() => {
      const defaultLayout = component.allLayouts.find(
        (u) => u.entity_id === "default_ui_layout_rc_ai",
      );
      if (defaultLayout) {
        defaultLayout.layoutJson = JSON.stringify({
          widgets: [{ id: "user-modified-widget" }],
        });
      }

      component.onConfirmCreateLayout("default_ui_layout_rc_ai");
      tick();

      expect(mockDataService.createCustomUI).toHaveBeenCalled();
      const createdArg = mockDataService.createCustomUI.calls.mostRecent()
        .args[0] as CustomUI;
      expect(createdArg.layoutJson).not.toContain("user-modified-widget");
      expect(createdArg.layoutJson).toContain("widget-menu-bar");
      expect(component.isEditMode).toBeTrue();
    }));

    it("should use factory default layout when practice layout was modified by user", fakeAsync(() => {
      const practiceLayout = component.allLayouts.find(
        (u) => u.entity_id === "practice_ui_layout_rc_ai",
      );
      if (practiceLayout) {
        practiceLayout.layoutJson = JSON.stringify({
          widgets: [{ id: "user-modified-practice-widget" }],
        });
      }

      component.onConfirmCreateLayout("practice_ui_layout_rc_ai");
      tick();

      expect(mockDataService.createCustomUI).toHaveBeenCalled();
      const createdArg = mockDataService.createCustomUI.calls.mostRecent()
        .args[0] as CustomUI;
      expect(createdArg.layoutJson).not.toContain(
        "user-modified-practice-widget",
      );
      expect(createdArg.layoutJson).toContain("widget-menu-bar");
      expect(component.isEditMode).toBeTrue();
    }));

    it("should close template modal without creating on cancel", () => {
      mockDataService.createCustomUI.calls.reset();
      component.openNewLayoutModal();
      expect(component.showNewLayoutModal).toBeTrue();

      component.onCancelCreateLayout();
      expect(component.showNewLayoutModal).toBeFalse();
      expect(mockDataService.createCustomUI).not.toHaveBeenCalled();
    });

    it("should prompt discard when dirty before opening new layout modal", fakeAsync(() => {
      component.isEditMode = true;
      spyOn(component, "isDirtyState").and.returnValue(true);
      spyOn(component["lifecycle"], "confirmDiscard").and.returnValue(
        Promise.resolve(true),
      );

      component.onAddNewLayout();
      tick();

      expect(component["lifecycle"].confirmDiscard).toHaveBeenCalled();
      expect(component.showNewLayoutModal).toBeTrue();
    }));

    it("should duplicate current layout on onCopyLayout", fakeAsync(() => {
      component.onCopyLayout();
      tick();

      expect(mockDataService.createCustomUI).toHaveBeenCalled();
      expect(component.isEditMode).toBeTrue();
    }));

    it("should allow deleting default system layouts and have delete button enabled", fakeAsync(() => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      fixture.detectChanges();
      const editorTitle = fixture.debugElement.query(
        By.directive(EditorTitleComponent),
      )?.componentInstance as EditorTitleComponent;
      expect(editorTitle.disabledDelete()).toBeFalse();

      component.onDeleteLayout();
      expect(component.showDeleteConfirm).toBeTrue();

      component.onConfirmDeleteLayout();
      tick();

      expect(mockDataService.deleteCustomUI).toHaveBeenCalledWith(
        "default_ui_layout_rc_ai",
      );
      expect(
        component.allLayouts.some(
          (u) => u.entity_id === "default_ui_layout_rc_ai",
        ),
      ).toBeFalse();
    }));

    it("should show confirmation and delete custom layout on onConfirmDeleteLayout", fakeAsync(() => {
      component.onSelectLayoutById("custom_ui_1");
      component.onDeleteLayout();
      expect(component.showDeleteConfirm).toBeTrue();

      component.onConfirmDeleteLayout();
      tick();

      expect(mockDataService.deleteCustomUI).toHaveBeenCalledWith(
        "custom_ui_1",
      );
      expect(
        component.allLayouts.some((u) => u.entity_id === "custom_ui_1"),
      ).toBeFalse();
    }));

    it("should cancel delete layout", () => {
      component.showDeleteConfirm = true;
      component.onCancelDeleteLayout();
      expect(component.showDeleteConfirm).toBeFalse();
    });
  });

  describe("Dirty Checking & Deactivation", () => {
    it("canDeactivate should return true when clean", () => {
      expect(component.canDeactivate()).toBeTrue();
    });

    it("canDeactivate should prompt lifecycle confirmDiscard when dirty", () => {
      component.onToggleEditMode();
      component.editingLayout!.name = "Dirty Name";
      component.captureState();

      spyOn(component.lifecycle, "confirmDiscard").and.returnValue(
        Promise.resolve(false),
      );
      component.canDeactivate();
      expect(component.lifecycle.confirmDiscard).toHaveBeenCalled();
    });

    it("confirmDiscard should delegate to lifecycle.confirmDiscard", () => {
      spyOn(component.lifecycle, "confirmDiscard").and.returnValue(
        Promise.resolve(true),
      );
      component.confirmDiscard();
      expect(component.lifecycle.confirmDiscard).toHaveBeenCalled();
    });

    it("autoSaveLayout should save layout in background without exiting edit mode", async () => {
      component.onSelectLayoutById("custom_ui_1");
      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();

      mockDataService.updateCustomUI.calls.reset();
      component.editingLayout!.name = "Auto Saved Name";
      component.captureState();

      await (component as any).lifecycle.activeSavePromise;

      expect(mockDataService.updateCustomUI).toHaveBeenCalledWith(
        "custom_ui_1",
        jasmine.objectContaining({ name: "Auto Saved Name" }),
      );
      expect(component.isEditMode).toBeTrue();
      expect(component.isDirtyState()).toBeFalse();
    });

    it("canDeactivate should auto-save dirty layout before navigation", async () => {
      component.onSelectLayoutById("custom_ui_1");
      component.onToggleEditMode();

      component.editingLayout!.name = "Nav Save Name";

      mockDataService.updateCustomUI.calls.reset();
      const allowed = await component.canDeactivate();

      expect(allowed).toBeTrue();
      expect(mockDataService.updateCustomUI).toHaveBeenCalledWith(
        "custom_ui_1",
        jasmine.objectContaining({ name: "Nav Save Name" }),
      );
      expect(component.isDirtyState()).toBeFalse();
    });

    it("onBeforeUnload should prevent default when dirty", () => {
      const event: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
      };
      component.onBeforeUnload(event);
      expect(event.preventDefault).not.toHaveBeenCalled();

      component.onToggleEditMode();
      component.editingLayout!.name = "Dirty";
      component.captureState();

      component.onBeforeUnload(event);
      expect(event.preventDefault).toHaveBeenCalled();
    });
  });

  describe("Layout Actions and Controls", () => {
    it("should adjust zoom levels correctly", () => {
      expect(component.getLayoutZoom()).toBe(100);
      component.stepZoom(10);
      expect(component.getLayoutZoom()).toBe(110);
      component.stepZoom(-20);
      expect(component.getLayoutZoom()).toBe(90);
      component.resetLayoutZoom();
      expect(component.getLayoutZoom()).toBe(100);
    });

    it("should allow zooming out far enough that entire canvas fits on screen, including 9:16 layouts", () => {
      // Standard 16:9 layout
      const min16x9 = component.getMinLayoutZoom();
      expect(min16x9).toBeLessThanOrEqual(25);

      // Test 9:16 portrait layout (e.g. Driver Station)
      const layout9x16: any = {
        entity_id: "driver_station_9_16",
        name: "Driver Station 9:16",
        layoutJson: JSON.stringify({
          baseWidth: 1080,
          baseHeight: 1920,
          aspectRatio: "9:16",
          widgets: [],
        }),
      };
      component.editingLayout = layout9x16;
      const min9x16 = component.getMinLayoutZoom();
      const fit9x16 = component.getFitZoom();

      expect(min9x16).toBeLessThanOrEqual(25);
      expect(fit9x16).toBeLessThan(100);
      expect(min9x16).toBeLessThanOrEqual(fit9x16);

      // Verify zoom can be set down to minZoom (far below previous 75% limit)
      component.onZoomInput({ target: { value: min9x16.toString() } } as any);
      expect(component.getLayoutZoom()).toBe(min9x16);

      // When zoomed to fit, container height must fit within available viewport height
      component.onZoomInput({ target: { value: fit9x16.toString() } } as any);
      const containerH = component.getPreviewContainerHeight();
      const maxH = component.getCanvasViewportMaxHeight();
      expect(containerH).toBeLessThanOrEqual(maxH + 20);
    });

    it("should allow canvas viewport and widget inspector to fill full height without inline constraints", () => {
      const maxH = component.getCanvasViewportMaxHeight();
      const inspectorH = component.getInspectorHeight();
      expect(maxH).toBeGreaterThanOrEqual(500);
      expect(inspectorH).toBe(maxH);

      component.onToggleEditMode();
      const widgets = component.getLayoutWidgets();
      if (widgets.length > 0) {
        component.onWidgetSelected(widgets[0]);
      }
      fixture.detectChanges();

      const canvasEl: HTMLElement = fixture.nativeElement.querySelector(
        ".raceday-canvas-viewport",
      );
      expect(canvasEl).toBeTruthy();
      expect(canvasEl.style.maxHeight).toBe("");

      if (component.currentSelectedWidget) {
        const inspectorEl: HTMLElement = fixture.nativeElement.querySelector(
          ".widget-inspector-panel",
        );
        expect(inspectorEl).toBeTruthy();
        expect(inspectorEl.style.height).toBe("");
      }
    });

    it("should change aspect ratio and scale mode", () => {
      component.onToggleEditMode();
      component.setLayoutAspectRatio("16:10");
      expect(component.getLayoutAspectRatio()).toBe("16:10");

      component.setLayoutScaleMode("stretch");
      expect(component.getLayoutScaleMode()).toBe("stretch");
    });

    it("should toggle countdown preview state", () => {
      expect(component.isCountdownPreviewActive()).toBeFalse();
      component.toggleCountdownPreview();
      expect(component.isCountdownPreviewActive()).toBeTrue();
      component.toggleCountdownPreview();
      expect(component.isCountdownPreviewActive()).toBeFalse();
    });

    it("should reset and clear layout in edit mode", () => {
      component.racedayComp = jasmine.createSpyObj("DefaultRacedayComponent", [
        "syncLayoutFromEditor",
        "ensureToolboxVisible",
      ]);
      component.onToggleEditMode();

      // Reset layout cancel
      component.onResetLayout();
      expect(component.showResetConfirm).toBeTrue();
      component.onCancelResetLayout();
      expect(component.showResetConfirm).toBeFalse();

      // Reset layout confirm
      component.onResetLayout();
      expect(component.showResetConfirm).toBeTrue();
      component.onConfirmResetLayout();
      expect(component.showResetConfirm).toBeFalse();
      expect(component.racedayComp?.syncLayoutFromEditor).toHaveBeenCalled();

      // Clear layout cancel
      component.onClearLayout();
      expect(component.showClearConfirm).toBeTrue();
      component.onCancelClearLayout();
      expect(component.showClearConfirm).toBeFalse();

      // Clear layout confirm
      component.onClearLayout();
      expect(component.showClearConfirm).toBeTrue();
      component.onConfirmClearLayout();
      expect(component.showClearConfirm).toBeFalse();
      expect(component.getLayoutWidgets().length).toBe(0);
      expect(component.getSelectedWidgetId()).toBe("");
    });

    it("should not open reset or clear confirm when not in edit mode", () => {
      component.isEditMode = false;
      component.onResetLayout();
      expect(component.showResetConfirm).toBeFalse();

      component.onClearLayout();
      expect(component.showClearConfirm).toBeFalse();
    });

    it("should render reset and clear confirmation modals in template", () => {
      component.showResetConfirm = true;
      fixture.detectChanges();
      let modals = fixture.debugElement.queryAll(
        By.css("app-confirmation-modal"),
      );
      const resetModal = modals.find(
        (m) => m.componentInstance.title() === "LE_CONFIRM_RESET_TITLE",
      );
      expect(resetModal).toBeTruthy();
      expect(resetModal?.componentInstance.visible()).toBeTrue();

      component.showResetConfirm = false;
      component.showClearConfirm = true;
      fixture.detectChanges();
      modals = fixture.debugElement.queryAll(By.css("app-confirmation-modal"));
      const clearModal = modals.find(
        (m) => m.componentInstance.title() === "LE_CONFIRM_CLEAR_TITLE",
      );
      expect(clearModal).toBeTruthy();
      expect(clearModal?.componentInstance.visible()).toBeTrue();
    });

    it("should select widget from dropdown or canvas", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onWidgetDropdownSelect("w1");
      expect(component.currentSelectedWidget?.id).toBe("w1");
      expect(component.getSelectedWidgetId()).toBe("w1");

      component.onWidgetDropdownSelect("");
      expect(component.currentSelectedWidget).toBeNull();
    });

    it("should modify widget dimensions in inspector", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onToggleEditMode();
      component.onWidgetDropdownSelect("w1");

      component.onWidgetXChange(50);
      component.onWidgetYChange(60);
      component.onWidgetWidthChange(350);
      component.onWidgetHeightChange(180);

      expect(component.currentSelectedWidget.x).toBe(50);
      expect(component.currentSelectedWidget.y).toBe(60);
      expect(component.currentSelectedWidget.width).toBe(350);
      expect(component.currentSelectedWidget.height).toBe(180);
    });

    it("should handle widget dimension changes with Event objects on commit and clamp properly", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onToggleEditMode();
      component.onWidgetDropdownSelect("w1");

      // Valid value 205 (such as typing 2 -> 20 -> 205 and blurring)
      const wEvent = { target: { value: "205" } };
      component.onWidgetWidthChange(wEvent as any);
      expect(component.currentSelectedWidget.width).toBe(205);
      expect(wEvent.target.value).toBe("205");

      // Below min width (50), should clamp on commit and update input value
      const wClampEvent = { target: { value: "20" } };
      component.onWidgetWidthChange(wClampEvent as any);
      expect(component.currentSelectedWidget.width).toBe(50);
      expect(wClampEvent.target.value).toBe("50");

      // Empty value on blur should restore current valid width
      const wEmptyEvent = { target: { value: "" } };
      component.onWidgetWidthChange(wEmptyEvent as any);
      expect(component.currentSelectedWidget.width).toBe(50);
      expect(wEmptyEvent.target.value).toBe("50");

      // Valid height
      const hEvent = { target: { value: "300" } };
      component.onWidgetHeightChange(hEvent as any);
      expect(component.currentSelectedWidget.height).toBe(300);
      expect(hEvent.target.value).toBe("300");

      // Below min height (20)
      const hClampEvent = { target: { value: "15" } };
      component.onWidgetHeightChange(hClampEvent as any);
      expect(component.currentSelectedWidget.height).toBe(20);
      expect(hClampEvent.target.value).toBe("20");

      // Empty height on blur
      const hEmptyEvent = { target: { value: "" } };
      component.onWidgetHeightChange(hEmptyEvent as any);
      expect(component.currentSelectedWidget.height).toBe(20);
      expect(hEmptyEvent.target.value).toBe("20");

      // X coordinate with Event
      const xEvent = { target: { value: "120" } };
      component.onWidgetXChange(xEvent as any);
      expect(component.currentSelectedWidget.x).toBe(120);

      // X below 0 clamp
      const xClampEvent = { target: { value: "-50" } };
      component.onWidgetXChange(xClampEvent as any);
      expect(component.currentSelectedWidget.x).toBe(0);

      // Y coordinate with Event
      const yEvent = { target: { value: "85" } };
      component.onWidgetYChange(yEvent as any);
      expect(component.currentSelectedWidget.y).toBe(85);

      // Y below 0 clamp
      const yClampEvent = { target: { value: "-10" } };
      component.onWidgetYChange(yClampEvent as any);
      expect(component.currentSelectedWidget.y).toBe(0);
    });

    it("should update widget position and dimensions when change events are dispatched on inspector DOM inputs", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onToggleEditMode();
      component.onWidgetDropdownSelect("w1");
      fixture.detectChanges();

      // A leaderboard uses the redesigned panel: X/Y/W/H are in its Layout
      // folder (the panel remembers open folders per widget type)
      const layoutFolder =
        fixture.nativeElement.querySelector("#kit-folder-layout");
      if (layoutFolder.getAttribute("aria-expanded") !== "true") {
        layoutFolder.click();
        fixture.detectChanges();
      }

      const wInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#kit-size-0");
      const hInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#kit-size-1");
      const xInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#kit-position-0");
      const yInput: HTMLInputElement =
        fixture.nativeElement.querySelector("#kit-position-1");

      expect(wInput).toBeTruthy();
      expect(hInput).toBeTruthy();
      expect(xInput).toBeTruthy();
      expect(yInput).toBeTruthy();

      // Typing (input event) does NOT commit or change the widget width
      const initialWidth = component.currentSelectedWidget.width;
      wInput.value = "20";
      wInput.dispatchEvent(new Event("input"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.width).toBe(initialWidth);
      expect(wInput.value).toBe("20");

      // Change event commits the new value 205
      wInput.value = "205";
      wInput.dispatchEvent(new Event("change"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.width).toBe(205);

      // Committing value below min (20) clamps to 50 on change
      wInput.value = "20";
      wInput.dispatchEvent(new Event("change"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.width).toBe(50);
      expect(wInput.value).toBe("50");

      // Height change event
      hInput.value = "250";
      hInput.dispatchEvent(new Event("change"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.height).toBe(250);

      // Height below min (20)
      hInput.value = "10";
      hInput.dispatchEvent(new Event("change"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.height).toBe(20);
      expect(hInput.value).toBe("20");

      // Pos X change event
      xInput.value = "75";
      xInput.dispatchEvent(new Event("change"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.x).toBe(75);

      // Pos Y change event
      yInput.value = "90";
      yInput.dispatchEvent(new Event("change"));
      fixture.detectChanges();
      expect(component.currentSelectedWidget.y).toBe(90);
    });

    it("should update widget scaleMode and populate default settings when switching to custom in inspector", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onToggleEditMode();
      component.onWidgetDropdownSelect("w1");

      expect(component.currentSelectedWidget.scaleMode).toBeUndefined();

      component.onWidgetScaleModeChange("auto");
      expect(component.currentSelectedWidget.scaleMode).toBe("auto");

      component.onWidgetScaleModeChange("");
      expect(component.currentSelectedWidget.scaleMode).toBe("");
    });

    it("should populate default font sizes when switching header widgets (race-name, heat-info, track-name, event-name, season-name) to custom scaleMode", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onToggleEditMode();

      const headerTypes = [
        "race-name",
        "heat-info",
        "track-name",
        "event-name",
        "season-name",
      ];
      for (const type of headerTypes) {
        const id = `test-header-${type}`;
        const layout = component.getLayout(component.editingLayout);
        layout!.widgets.push({
          id,
          widgetType: type as any,
          x: 0,
          y: 0,
          width: 200,
          height: 18,
          zIndex: 100,
          scaleMode: "auto",
        });
        component.editingLayout!.layoutJson = JSON.stringify(layout);

        component.onWidgetDropdownSelect(id);
        expect(component.currentSelectedWidget.id).toBe(id);
        expect(component.currentSelectedWidget.scaleMode).toBe("auto");

        component.onWidgetScaleModeChange("");
        expect(component.currentSelectedWidget.scaleMode).toBe("");
        expect(
          component.currentSelectedWidget.customSettings?.labelFontSize,
        ).toBe(13);
        expect(
          component.currentSelectedWidget.customSettings?.valueFontSize,
        ).toBe(18);
      }
    });

    it("should update heat-info font sizes when inspector settings change", () => {
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onToggleEditMode();

      const layout = component.getLayout(component.editingLayout);
      let heatWidget = layout!.widgets.find(
        (w) => w.widgetType === "heat-info",
      );
      if (!heatWidget) {
        heatWidget = {
          id: "heat-info-test",
          widgetType: "heat-info",
          x: 0,
          y: 0,
          width: 200,
          height: 18,
          zIndex: 100,
          scaleMode: "auto",
          customSettings: {},
        };
        layout!.widgets.push(heatWidget);
        component.editingLayout!.layoutJson = JSON.stringify(layout);
      }
      expect(heatWidget).toBeTruthy();

      component.onWidgetDropdownSelect(heatWidget.id);
      expect(component.currentSelectedWidget.id).toBe(heatWidget.id);

      const updatedWidget = {
        ...component.currentSelectedWidget,
        customSettings: {
          ...component.currentSelectedWidget.customSettings,
          labelFontSize: 24,
          valueFontSize: 32,
        },
      };

      component.onWidgetInspectorChange(updatedWidget);

      const savedWidget = component
        .getLayout(component.editingLayout)!
        .widgets.find((w) => w.id === heatWidget.id);
      expect(savedWidget?.customSettings?.["labelFontSize"]).toBe(24);
      expect(savedWidget?.customSettings?.["valueFontSize"]).toBe(32);
    });

    it("should handle grid and columns events", () => {
      const prevToken = component.selectionToken;
      component.onAnchorSelected("Center");
      expect(component.selectedAnchor).toBe("Center");
      expect(component.selectionToken).toBeGreaterThan(prevToken);

      component.onAnchorSelected({ widgetId: "w1", anchor: "Bottom" });
      expect(component.selectedAnchor).toBe("Bottom");
      expect(component.getSelectedWidgetId()).toBe("w1");

      component.onSelectedAnchorChange("Top");
      expect(component.selectedAnchor).toBe("Top");

      component.finishGridSession();
      expect(component.activeGridSession).toBeNull();
    });

    it("should handle onReplicateLanes", () => {
      component.editingLayout = {
        entity_id: "layout-1",
        name: "Test Layout",
        layoutJson: JSON.stringify({
          baseWidth: 1920,
          baseHeight: 1080,
          widgets: [
            {
              id: "w1",
              type: "leaderboard",
              x: 10,
              y: 10,
              width: 100,
              height: 100,
              customSettings: { lane: 1 },
            },
          ],
        }),
      } as any;
      component.onReplicateLanes({
        sourceBindingMode: "lane",
        sourceIndex: 1,
        targetCount: 2,
        direction: "vertical",
        distributionMode: "auto-fit",
        headerPlacement: "none",
        headerHeight: 0,
        linkColumns: true,
        sortByBindingMode: false,
        replaceExisting: false,
      });
      expect(component.editingLayout?.layoutJson).toContain("leaderboard");
    });

    it("should export layout file in both view and edit modes", () => {
      spyOn(window.URL, "createObjectURL").and.returnValue("blob:mock");
      spyOn(window.URL, "revokeObjectURL");
      component.isEditMode = false;
      fixture.detectChanges();
      const exportBtn = fixture.nativeElement.querySelector(
        "#export-btn",
      ) as HTMLButtonElement;
      expect(exportBtn.disabled).toBeFalse();
      component.exportLayout();

      component.isEditMode = true;
      fixture.detectChanges();
      expect(exportBtn.disabled).toBeFalse();
      component.exportLayout();
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    describe("Selecting several widgets (phase 4c-1)", () => {
      beforeEach(() => {
        component.onSelectLayoutById("custom_ui_1");
        component.isEditMode = true;
        component.editingLayout!.layoutJson = JSON.stringify({
          widgets: [
            {
              id: "a",
              widgetType: "timer",
              x: 0,
              y: 0,
              width: 100,
              height: 50,
            },
            {
              id: "b",
              widgetType: "label",
              x: 200,
              y: 0,
              width: 100,
              height: 50,
            },
            {
              id: "c",
              widgetType: "image",
              x: 400,
              y: 0,
              width: 100,
              height: 50,
            },
            {
              id: "g",
              widgetType: "lane-column",
              x: 0,
              y: 300,
              width: 100,
              height: 50,
              customSettings: { gridId: "grid-1" },
            },
          ],
        });
        component.parsedLayouts.clear();
        component.onWidgetSelected("a");
      });

      it("Shift-click adds and removes, the last added is the main one", () => {
        component.onSelectionToggled("b");
        expect(component.selectedWidgetId).toBe("b");
        expect(component.selectedWidgetIds).toEqual(["b", "a"]);
        component.onSelectionToggled("c");
        expect(component.selectedWidgetIds).toEqual(["c", "a", "b"]);
        component.onSelectionToggled("a");
        expect(component.selectedWidgetIds).toEqual(["c", "b"]);
      });

      it("grid columns can't join; the canvas says why", () => {
        const note = jasmine.createSpy("showCanvasNote");
        (component as any).racedayComp = { showCanvasNote: note };
        component.onSelectionToggled("g");
        expect(component.selectedWidgetIds).toEqual(["a"]);
        expect(note).toHaveBeenCalledWith("UE_MULTI_GRID_NOTE");
      });

      it("a box replaces the selection or adds with Shift", () => {
        component.onBoxSelected({ ids: ["b", "c"], additive: false });
        expect(component.selectedWidgetIds).toEqual(["b", "c"]);
        component.onBoxSelected({ ids: ["a"], additive: true });
        expect(component.selectedWidgetIds).toEqual(["b", "c", "a"]);
      });

      it("panel rows: make main, remove, keep only the main", () => {
        component.onBoxSelected({ ids: ["a", "b", "c"], additive: false });
        expect(component.multiSelectItems().map((i) => i.id)).toEqual([
          "a",
          "b",
          "c",
        ]);
        component.makeMainSelected("c");
        expect(component.selectedWidgetId).toBe("c");
        expect(component.selectedWidgetIds.length).toBe(3);
        component.removeFromSelection("b");
        expect(component.selectedWidgetIds).toEqual(["c", "a"]);
        component.keepOnlyMainSelected();
        expect(component.selectedWidgetIds).toEqual(["c"]);
      });

      it("Escape and a plain selection drop the extras", () => {
        component.onSelectionToggled("b");
        component.handleKeyboardEvent(
          new KeyboardEvent("keydown", { key: "Escape" }),
        );
        expect(component.selectedWidgetIds).toEqual(["b"]);
        component.onSelectionToggled("c");
        component.onWidgetSelected("a");
        expect(component.selectedWidgetIds).toEqual(["a"]);
      });

      it("Delete asks first for several, then removes them all (phase 4c-2)", () => {
        component["initUndoManager"]();
        component.onBoxSelected({ ids: ["a", "b"], additive: false });
        component.handleKeyboardEvent(
          new KeyboardEvent("keydown", { key: "Delete" }),
        );
        expect(component.showDeleteSelectionConfirm).toBeTrue();
        expect(component.getLayoutWidgets().length).toBe(4);
        component.onConfirmDeleteSelection();
        expect(component.showDeleteSelectionConfirm).toBeFalse();
        expect(component.getLayoutWidgets().map((w: any) => w.id)).toEqual([
          "c",
          "g",
        ]);
        expect(component.selectedWidgetIds).toEqual([]);
      });

      it("Delete with one widget selected works as before", () => {
        spyOn(component, "removeSelectedWidget");
        component.deleteSelection();
        expect(component.showDeleteSelectionConfirm).toBeFalse();
        expect(component.removeSelectedWidget).toHaveBeenCalled();
      });

      it("a click on one of several selects only that one", () => {
        component.onBoxSelected({ ids: ["a", "b", "c"], additive: false });
        component.onSoleSelected("b");
        expect(component.selectedWidgetIds).toEqual(["b"]);
        component.onBoxSelected({ ids: ["a", "b"], additive: false });
        component.onSoleSelected("a");
        expect(component.selectedWidgetIds).toEqual(["a"]);
      });

      it("aligns from the panel tools (phase 4c-3)", () => {
        component["initUndoManager"]();
        component.onBoxSelected({ ids: ["a", "b", "c"], additive: false });
        component.onArrange("distributeX");
        component.onArrange("top");
        const ws = component.getLayoutWidgets();
        expect(ws.slice(0, 3).map((w: any) => [w.x, w.y])).toEqual([
          [0, 0],
          [200, 0],
          [400, 0],
        ]);
        component.onArrange("right");
        expect(
          component
            .getLayoutWidgets()
            .slice(0, 3)
            .map((w: any) => w.x),
        ).toEqual([400, 400, 400]);
      });

      describe("copy / paste style (phase 5a)", () => {
        const layoutWidget = (id: string) =>
          component.getLayoutWidgets().find((w: any) => w.id === id);
        beforeEach(() => {
          sessionStorage.removeItem("rcai.layoutEditor.styleClipboard");
          component["initUndoManager"]();
          component.editingLayout!.layoutJson = JSON.stringify({
            widgets: [
              {
                id: "a",
                widgetType: "records",
                x: 0,
                y: 0,
                width: 100,
                height: 50,
                customSettings: {
                  headerFontFamily: "Orbitron",
                  borderRadius: 9,
                },
              },
              {
                id: "b",
                widgetType: "records",
                x: 200,
                y: 0,
                width: 100,
                height: 50,
                customSettings: {},
              },
              {
                id: "c",
                widgetType: "timer",
                x: 400,
                y: 0,
                width: 100,
                height: 50,
                customSettings: {},
              },
            ],
          });
          component.parsedLayouts.clear();
          component.onWidgetSelected("a");
        });
        afterEach(() =>
          sessionStorage.removeItem("rcai.layoutEditor.styleClipboard"),
        );

        it("copies and pastes on one widget, as one undo step", () => {
          expect(component.hasCopiedStyle).toBeFalse();
          component.copyStyle();
          expect(component.hasCopiedStyle).toBeTrue();
          component.onWidgetSelected("b");
          const capture = spyOn(component, "captureState").and.callThrough();
          component.pasteStyle();
          expect(capture).toHaveBeenCalledTimes(1);
          expect(layoutWidget("b").customSettings.headerFontFamily).toBe(
            "Orbitron",
          );
          expect(layoutWidget("b").customSettings.borderRadius).toBe(9);
        });

        it("pastes on all selected with Ctrl+Alt+V, as one undo step", () => {
          component.handleKeyboardEvent(
            new KeyboardEvent("keydown", {
              code: "KeyC",
              ctrlKey: true,
              altKey: true,
            }),
          );
          component.onBoxSelected({ ids: ["b", "c"], additive: false });
          const capture = spyOn(component, "captureState").and.callThrough();
          component.handleKeyboardEvent(
            new KeyboardEvent("keydown", {
              code: "KeyV",
              ctrlKey: true,
              altKey: true,
            }),
          );
          expect(layoutWidget("b").customSettings.borderRadius).toBe(9);
          expect(layoutWidget("c").customSettings.borderRadius).toBe(9);
          expect(capture).toHaveBeenCalledTimes(1);
        });

        it("ignores AltGr (Ctrl+Alt on some keyboards) and typing in a field", () => {
          const altGr = new KeyboardEvent("keydown", {
            code: "KeyC",
            ctrlKey: true,
            altKey: true,
          });
          spyOn(altGr, "getModifierState").and.callFake(
            (k: string) => k === "AltGraph",
          );
          component.handleKeyboardEvent(altGr);
          expect(component.hasCopiedStyle).toBeFalse();
          const input = document.createElement("input");
          document.body.appendChild(input);
          const typed = new KeyboardEvent("keydown", {
            code: "KeyC",
            ctrlKey: true,
            altKey: true,
            bubbles: true,
          });
          Object.defineProperty(typed, "target", { value: input });
          component.handleKeyboardEvent(typed);
          input.remove();
          expect(component.hasCopiedStyle).toBeFalse();
        });

        it("says so when pasting with nothing copied", () => {
          const note = jasmine.createSpy("showCanvasNote");
          (component as any).racedayComp = { showCanvasNote: note };
          component.pasteStyle();
          expect(note).toHaveBeenCalledWith("UE_STYLE_NOTHING");
        });
      });

      describe("duplicate (phase 5c)", () => {
        beforeEach(() => component["initUndoManager"]());

        it("Ctrl+D duplicates the selected widget and selects the copy", () => {
          const capture = spyOn(component, "captureState").and.callThrough();
          component.handleKeyboardEvent(
            new KeyboardEvent("keydown", { code: "KeyD", ctrlKey: true }),
          );
          const ws = component.getLayoutWidgets();
          expect(ws.length).toBe(5);
          const copy = ws[4];
          expect(copy.widgetType).toBe("timer");
          expect([copy.x, copy.y]).toEqual([20, 20]);
          expect(component.selectedWidgetIds).toEqual([copy.id]);
          expect(capture).toHaveBeenCalledTimes(1);
        });

        it("duplicates several at once; the main widget's copy is main", () => {
          component.onBoxSelected({ ids: ["a", "b"], additive: false });
          component.makeMainSelected("b");
          component.duplicateSelection();
          const ws = component.getLayoutWidgets();
          expect(ws.length).toBe(6);
          // copy of b sits at b + 20 px; it is the main one
          const copies = ws.slice(4);
          const copyB = copies.find((w: any) => w.x === 220)!;
          const copyA = copies.find((w: any) => w.x === 20)!;
          expect(component.selectedWidgetId).toBe(copyB.id);
          expect([...component.selectedWidgetIds].sort()).toEqual(
            [copyA.id, copyB.id].sort(),
          );
        });

        it("says so for a grid column and changes nothing", () => {
          component.onWidgetSelected("g");
          const note = jasmine.createSpy("showCanvasNote");
          (component as any).racedayComp = { showCanvasNote: note };
          expect(component.canDuplicateSelection).toBeFalse();
          // (selecting a grid column lets the editor fill in its lanes)
          const before = component.getLayoutWidgets().length;
          component.duplicateSelection();
          expect(note).toHaveBeenCalledWith("UE_DUPLICATE_NOT_POSSIBLE");
          expect(component.getLayoutWidgets().length).toBe(before);
        });
      });

      it("shows the several-widgets panel instead of the widget panel", () => {
        component.isWidgetConfigVisible = true;
        component.onSelectionToggled("b");
        fixture.detectChanges();
        const el: HTMLElement = fixture.nativeElement;
        expect(el.querySelector("app-inspector-multi")).not.toBeNull();
        expect(el.querySelector("app-inspector-shell")).toBeNull();
        component.keepOnlyMainSelected();
        fixture.detectChanges();
        expect(el.querySelector("app-inspector-multi")).toBeNull();
      });
    });

    describe("Keyboard Shortcuts and Nudge", () => {
      beforeEach(() => {
        component.onSelectLayoutById("custom_ui_1");
        component.isEditMode = true;
        component["initUndoManager"]();
      });

      it("should ignore keyboard shortcuts when isEditMode is false", () => {
        component.isEditMode = false;
        component.selectedWidgetId = "w3";
        const layout = component.getLayout(component.editingLayout);
        const widget = layout?.widgets.find((w: any) => w.id === "w3");
        const initialX = widget?.x;

        const event = new KeyboardEvent("keydown", { key: "ArrowRight" });
        component.handleKeyboardEvent(event);

        const afterLayout = component.getLayout(component.editingLayout);
        const afterWidget = afterLayout?.widgets.find(
          (w: any) => w.id === "w3",
        );
        expect(afterWidget?.x).toBe(initialX);
      });

      it("should nudge selected widget with arrow keys by 1px", () => {
        component.selectedWidgetId = "w3";
        const layout = component.getLayout(component.editingLayout);
        const widget = layout?.widgets.find((w: any) => w.id === "w3");
        const initialX = widget!.x;
        const initialY = widget!.y;

        // ArrowRight
        const rightEvent = new KeyboardEvent("keydown", { key: "ArrowRight" });
        component.handleKeyboardEvent(rightEvent);
        let current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.x).toBe(initialX + 1);

        // ArrowDown
        const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
        component.handleKeyboardEvent(downEvent);
        current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.y).toBe(initialY + 1);

        // ArrowLeft
        const leftEvent = new KeyboardEvent("keydown", { key: "ArrowLeft" });
        component.handleKeyboardEvent(leftEvent);
        current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.x).toBe(initialX);

        // ArrowUp
        const upEvent = new KeyboardEvent("keydown", { key: "ArrowUp" });
        component.handleKeyboardEvent(upEvent);
        current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.y).toBe(initialY);
      });

      it("should nudge selected widget with Shift + arrow keys by 10px", () => {
        component.selectedWidgetId = "w3";
        const layout = component.getLayout(component.editingLayout);
        const widget = layout?.widgets.find((w: any) => w.id === "w3");
        const initialX = widget!.x;
        const initialY = widget!.y;

        const rightEvent = new KeyboardEvent("keydown", {
          key: "ArrowRight",
          shiftKey: true,
        });
        component.handleKeyboardEvent(rightEvent);
        let current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.x).toBe(initialX + 10);

        const downEvent = new KeyboardEvent("keydown", {
          key: "ArrowDown",
          shiftKey: true,
        });
        component.handleKeyboardEvent(downEvent);
        current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.y).toBe(initialY + 10);
      });

      it("should clamp nudging within canvas boundaries", () => {
        component.selectedWidgetId = "w3";
        const layout = component.getLayout(component.editingLayout)!;
        const widget = layout.widgets.find((w: any) => w.id === "w3")!;
        widget.x = 0;
        widget.y = 0;
        component.editingLayout!.layoutJson = JSON.stringify(layout);

        const leftEvent = new KeyboardEvent("keydown", { key: "ArrowLeft" });
        component.handleKeyboardEvent(leftEvent);
        const upEvent = new KeyboardEvent("keydown", { key: "ArrowUp" });
        component.handleKeyboardEvent(upEvent);

        const current = component
          .getLayout(component.editingLayout)!
          .widgets.find((w: any) => w.id === "w3");
        expect(current!.x).toBe(0);
        expect(current!.y).toBe(0);
      });

      it("should delete selected widget on Delete or Backspace key", () => {
        spyOn(component, "removeSelectedWidget");
        component.selectedWidgetId = "w3";

        const deleteEvent = new KeyboardEvent("keydown", { key: "Delete" });
        component.handleKeyboardEvent(deleteEvent);
        expect(component.removeSelectedWidget).toHaveBeenCalledTimes(1);

        const backspaceEvent = new KeyboardEvent("keydown", {
          key: "Backspace",
        });
        component.handleKeyboardEvent(backspaceEvent);
        expect(component.removeSelectedWidget).toHaveBeenCalledTimes(2);
      });

      it("should not trigger delete or nudge when typing in an input field", () => {
        spyOn(component, "removeSelectedWidget");
        component.selectedWidgetId = "w3";

        const input = document.createElement("input");
        document.body.appendChild(input);
        input.focus();

        const deleteEvent = new KeyboardEvent("keydown", { key: "Delete" });
        Object.defineProperty(deleteEvent, "target", { value: input });
        component.handleKeyboardEvent(deleteEvent);

        expect(component.removeSelectedWidget).not.toHaveBeenCalled();
        document.body.removeChild(input);
      });

      it("should trigger undo on Ctrl+Z and redo on Ctrl+Y / Shift+Ctrl+Z", () => {
        spyOn(component.undoManager, "undo");
        spyOn(component.undoManager, "redo");

        const undoEvent = new KeyboardEvent("keydown", {
          key: "z",
          ctrlKey: true,
        });
        component.handleKeyboardEvent(undoEvent);
        expect(component.undoManager.undo).toHaveBeenCalledTimes(1);

        const redoEvent = new KeyboardEvent("keydown", {
          key: "y",
          ctrlKey: true,
        });
        component.handleKeyboardEvent(redoEvent);
        expect(component.undoManager.redo).toHaveBeenCalledTimes(1);

        const redoShiftEvent = new KeyboardEvent("keydown", {
          key: "z",
          ctrlKey: true,
          shiftKey: true,
        });
        component.handleKeyboardEvent(redoShiftEvent);
        expect(component.undoManager.redo).toHaveBeenCalledTimes(2);
      });
    });

    describe("onImportLayout", () => {
      it("should create and select a new CustomUI layout in view mode without modifying existing layouts", async () => {
        component.isEditMode = false;
        fixture.detectChanges();
        const importBtn = fixture.nativeElement.querySelector(
          "#import-btn",
        ) as HTMLButtonElement;
        expect(importBtn.disabled).toBeFalse();

        const initialCount = component.allLayouts.length;
        const previousLayoutId = component.selectedLayoutId;

        const customUiLayout = JSON.stringify({
          name: "Modern RC AI — Four Rows",
          entity_id: "rcai-modern-four-rows-layout",
          is_default: false,
          layoutJson: JSON.stringify({
            baseWidth: 1920,
            baseHeight: 1080,
            scaleMode: "letterbox",
            widgets: [
              {
                id: "rcai-modern-four-rows-6",
                widgetType: "lane-column",
                x: 24,
                y: 180,
                width: 446,
                height: 160,
                zIndex: 10,
                customSettings: {
                  columnKey: "driver.nickname",
                  targetIndex: 0,
                },
              },
            ],
          }),
          columnsJson: "[]",
          columnLayoutsJson: "{}",
          columnVisibilityJson: "{}",
          columnWidthsJson: "{}",
          columnAnchorsJson: "{}",
        });

        const dummyFileReader = {
          result: customUiLayout,
          readAsText: jasmine.createSpy("readAsText").and.callFake(function (
            this: any,
          ) {
            this.onload?.();
          }),
        };
        spyOn(window as any, "FileReader").and.returnValue(
          dummyFileReader as any,
        );

        const file = new File([customUiLayout], "four-rows-layout.json", {
          type: "application/json",
        });
        const input = {
          files: [file],
          value: "four-rows-layout.json",
        } as unknown as HTMLInputElement;
        const event = { target: input } as unknown as Event;

        await component.onImportLayout(event);

        expect(mockDataService.createCustomUI).toHaveBeenCalled();
        const createdArg = mockDataService.createCustomUI.calls.mostRecent()
          .args[0] as CustomUI;
        expect(createdArg.name).toBe("Modern RC AI — Four Rows");
        expect(createdArg.layoutJson).toContain("rcai-modern-four-rows-6");
        expect(component.allLayouts.length).toBe(initialCount + 1);
        expect(component.selectedLayoutId).not.toBe(previousLayoutId);
        expect(component.isEditMode).toBeFalse();
        expect(component.editingLayout?.layoutJson).toContain(
          "rcai-modern-four-rows-6",
        );
        expect(input.value).toBe("");
      });

      it("should not import when isEditMode is true and should disable import button in toolbar", async () => {
        component.isEditMode = true;
        fixture.detectChanges();
        const importBtn = fixture.nativeElement.querySelector(
          "#import-btn",
        ) as HTMLButtonElement;
        expect(importBtn.disabled).toBeTrue();

        mockDataService.createCustomUI.calls.reset();

        const file = new File(["{}"], "layout.json", {
          type: "application/json",
        });
        const input = {
          files: [file],
          value: "layout.json",
        } as unknown as HTMLInputElement;
        const event = { target: input } as unknown as Event;

        await component.onImportLayout(event);

        expect(mockDataService.createCustomUI).not.toHaveBeenCalled();
      });

      it("should alert user with translated error when file contains invalid JSON", async () => {
        component.isEditMode = false;
        spyOn(window, "alert");

        const dummyFileReader = {
          result: "not valid json {",
          readAsText: jasmine.createSpy("readAsText").and.callFake(function (
            this: any,
          ) {
            this.onload?.();
          }),
        };
        spyOn(window as any, "FileReader").and.returnValue(
          dummyFileReader as any,
        );

        const file = new File(["not valid json {"], "bad.json", {
          type: "application/json",
        });
        const input = {
          files: [file],
          value: "bad.json",
        } as unknown as HTMLInputElement;
        const event = { target: input } as unknown as Event;

        await component.onImportLayout(event);

        expect(component.showImportErrorModal).toBeTrue();
        expect(component.importErrorTitle).toBe("UE_ERROR_IMPORT_TITLE");
        expect(component.importErrorMessage).toContain(
          mockTranslationService.translate("UE_ERROR_IMPORT_INVALID_JSON"),
        );
        expect(component.importErrorMessage).toContain("Reason:");
        expect(input.value).toBe("");

        component.onDismissImportError();
        expect(component.showImportErrorModal).toBeFalse();
      });

      it("should show confirmation modal with translated error and reason when file has no layout configuration", async () => {
        component.isEditMode = false;

        const emptyJson = JSON.stringify({ hello: "world" });
        const dummyFileReader = {
          result: emptyJson,
          readAsText: jasmine.createSpy("readAsText").and.callFake(function (
            this: any,
          ) {
            this.onload?.();
          }),
        };
        spyOn(window as any, "FileReader").and.returnValue(
          dummyFileReader as any,
        );

        const file = new File([emptyJson], "no-layout.json", {
          type: "application/json",
        });
        const input = {
          files: [file],
          value: "no-layout.json",
        } as unknown as HTMLInputElement;
        const event = { target: input } as unknown as Event;

        await component.onImportLayout(event);

        expect(component.showImportErrorModal).toBeTrue();
        expect(component.importErrorTitle).toBe("UE_ERROR_IMPORT_TITLE");
        expect(component.importErrorMessage).toContain(
          mockTranslationService.translate("UE_ERROR_IMPORT_NO_LAYOUT"),
        );
        expect(component.importErrorMessage).toContain(
          mockTranslationService.translate(
            "UE_ERROR_IMPORT_REASON_MISSING_LAYOUT",
          ),
        );
        expect(input.value).toBe("");

        component.onDismissImportError();
        expect(component.showImportErrorModal).toBeFalse();
      });

      it("should show confirmation modal with translated error when file read fails", async () => {
        component.isEditMode = false;

        const dummyFileReader = {
          error: new Error("File unreadable"),
          readAsText: jasmine.createSpy("readAsText").and.callFake(function (
            this: any,
          ) {
            this.onerror?.();
          }),
        };
        spyOn(window as any, "FileReader").and.returnValue(
          dummyFileReader as any,
        );

        const file = new File(["dummy"], "unreadable.json", {
          type: "application/json",
        });
        const input = {
          files: [file],
          value: "unreadable.json",
        } as unknown as HTMLInputElement;
        const event = { target: input } as unknown as Event;

        await component.onImportLayout(event);

        expect(component.showImportErrorModal).toBeTrue();
        expect(component.importErrorTitle).toBe("UE_ERROR_IMPORT_TITLE");
        expect(component.importErrorMessage).toContain(
          mockTranslationService.translate("UE_ERROR_IMPORT_READ_FAILED"),
        );
        expect(mockLogger.error).toHaveBeenCalled();
        expect(input.value).toBe("");

        component.onDismissImportError();
        expect(component.showImportErrorModal).toBeFalse();
      });

      it("should successfully import a layout wrapped in layoutExport property as a new layout", async () => {
        component.isEditMode = false;
        const initialCount = component.allLayouts.length;

        const wrappedExport = JSON.stringify({
          layoutExport: {
            layout: {
              baseWidth: 1920,
              baseHeight: 1080,
              widgets: [
                {
                  id: "w-menu",
                  widgetType: "menu-bar",
                  x: 0,
                  y: 0,
                  width: 1920,
                  height: 50,
                },
              ],
            },
            columns: ["driver.nickname", "lapCount"],
            columnLayouts: {},
            columnVisibility: {},
            columnAnchors: {},
            columnWidths: {},
          },
          fileName: "Fixed_Distance_layout.json",
        });

        const dummyFileReader = {
          result: wrappedExport,
          readAsText: jasmine.createSpy("readAsText").and.callFake(function (
            this: any,
          ) {
            this.onload?.();
          }),
        };
        spyOn(window as any, "FileReader").and.returnValue(
          dummyFileReader as any,
        );

        const file = new File([wrappedExport], "Fixed_Distance_layout.json", {
          type: "application/json",
        });
        const input = {
          files: [file],
          value: "Fixed_Distance_layout.json",
        } as unknown as HTMLInputElement;
        const event = { target: input } as unknown as Event;

        await component.onImportLayout(event);

        expect(component.showImportErrorModal).toBeFalse();
        expect(mockDataService.createCustomUI).toHaveBeenCalled();
        const createdArg = mockDataService.createCustomUI.calls.mostRecent()
          .args[0] as CustomUI;
        expect(createdArg.name).toBe("Fixed Distance");
        expect(component.allLayouts.length).toBe(initialCount + 1);
        expect(component.editingLayout?.layoutJson).toContain("w-menu");
        expect(input.value).toBe("");
      });
    });

    describe("guided help", () => {
      it("should start guide via HelpService when startHelp is called", () => {
        component.startHelp();
        expect(mockHelpService.startGuide).toHaveBeenCalledWith(
          component.getHelpSteps(),
        );
      });

      it("should provide all 8 guide steps in correct order with matching target IDs and selectors", () => {
        const steps = component.getHelpSteps();
        expect(steps.length).toBe(8);

        const targetIds = steps.map((s) => s.targetId);
        expect(targetIds).toEqual([
          undefined,
          "editor-object-nav",
          "edit-track-btn",
          "layout-controls-toolbar",
          "layout-panel-toggles",
          "help-raceday-canvas",
          "btn-canvas-background",
          "btn-driver-audio-overrides",
        ]);

        const selectors = steps.map((s) => s.selector);
        expect(selectors).toEqual([
          undefined,
          "#editor-object-nav",
          "#edit-track-btn",
          "#layout-controls-toolbar",
          "#layout-panel-toggles",
          "#help-raceday-canvas",
          "#btn-canvas-background",
          "#btn-driver-audio-overrides",
        ]);

        expect(steps[2].highlightTargetId).toBe("toolbar-container");
        expect(steps[2].highlightSelector).toBe(".toolbar-container");
      });

      it("should verify that all guide step DOM targets exist in the component DOM", () => {
        component.isLoading = false;
        fixture.detectChanges();

        const steps = component.getHelpSteps();
        GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
      });
    });

    it("should handle toggleWidgetConfig in edit mode and preserve selected item when hidden", () => {
      // When not in edit mode, toggleWidgetConfig does nothing
      component.isEditMode = false;
      component.isWidgetConfigVisible = true;
      component.toggleWidgetConfig();
      expect(component.isWidgetConfigVisible).toBeTrue();

      // In edit mode: toggles between visible and hidden; does NOT deselect widgets when hiding
      component.isEditMode = true;
      component.selectedWidgetId = "w1";
      component.selectedAnchor = "anchor-1";
      component.toggleWidgetConfig();
      expect(component.isWidgetConfigVisible).toBeFalse();
      expect(component.selectedWidgetId).toBe("w1");
      expect(component.selectedAnchor).toBe("anchor-1");

      // Selecting another widget does NOT unhide widget configuration when hidden
      component.onWidgetSelected({ id: "w2" });
      expect(component.isWidgetConfigVisible).toBeFalse();
      expect(component.selectedWidgetId).toBe("w2");

      // Selecting via dropdown also does NOT unhide widget configuration when hidden
      component.onWidgetDropdownSelect("w1");
      expect(component.isWidgetConfigVisible).toBeFalse();
      expect(component.selectedWidgetId).toBe("w1");

      // Toggling back to visible unhides and retains the selected widget
      component.toggleWidgetConfig();
      expect(component.isWidgetConfigVisible).toBeTrue();
      expect(component.selectedWidgetId).toBe("w1");
    });

    it("should render widget configuration toggle button, reflect edit mode, and expand canvas width when hidden without deselecting", () => {
      fixture.detectChanges();
      const configBtn = fixture.nativeElement.querySelector(
        "#toggle-widget-config-btn",
      );
      expect(configBtn).toBeTruthy();
      expect(configBtn.disabled).toBeTrue();

      component.onToggleEditMode();
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onWidgetDropdownSelect("w1");
      fixture.detectChanges();

      expect(configBtn.disabled).toBeFalse();
      expect(configBtn.classList.contains("active")).toBeTrue();

      // With inspector visible, inspector panel is rendered
      let inspector = fixture.nativeElement.querySelector(
        "#help-widget-inspector",
      );
      expect(inspector).toBeTruthy();

      const widthWithInspector = component.getPreviewContainerWidth();

      // Click to hide widget configuration panel
      spyOn(component, "toggleWidgetConfig").and.callThrough();
      configBtn.click();
      fixture.detectChanges();

      expect(component.toggleWidgetConfig).toHaveBeenCalled();
      expect(component.isWidgetConfigVisible).toBeFalse();
      // The selected item is NOT deselected
      expect(component.selectedWidgetId).toBe("w1");
      expect(configBtn.classList.contains("active")).toBeFalse();

      // Inspector panel is hidden
      inspector = fixture.nativeElement.querySelector("#help-widget-inspector");
      expect(inspector).toBeNull();

      // Canvas width extends to available page width (matching read-only available width)
      const widthWithoutInspector = component.getPreviewContainerWidth();
      expect(widthWithoutInspector).toBeGreaterThan(widthWithInspector);

      // Selecting a different widget on canvas does NOT unhide the panel
      component.onWidgetSelected({ id: "w1" });
      fixture.detectChanges();

      expect(component.isWidgetConfigVisible).toBeFalse();
      expect(
        fixture.nativeElement.querySelector("#help-widget-inspector"),
      ).toBeNull();

      // Toggling back via button restores the inspector panel and original width
      configBtn.click();
      fixture.detectChanges();

      expect(component.isWidgetConfigVisible).toBeTrue();
      expect(configBtn.classList.contains("active")).toBeTrue();
      inspector = fixture.nativeElement.querySelector("#help-widget-inspector");
      expect(inspector).toBeTruthy();
      expect(component.getPreviewContainerWidth()).toBe(widthWithInspector);
    });

    it("should handle toggleWidgetLibrary across visibility and minimized states", () => {
      const mockRaceday = {
        ensureToolboxVisible: jasmine.createSpy("ensureToolboxVisible"),
        resetLayoutEditorPosition: jasmine.createSpy(
          "resetLayoutEditorPosition",
        ),
        isLayoutEditorMinimized: false,
        layoutEditorPosition: { x: 50, y: 50 },
      };
      component.racedayComp = mockRaceday as any;

      // When not in edit mode, toggleWidgetLibrary does nothing
      component.isEditMode = false;
      component.isWidgetLibraryVisible = false;
      component.toggleWidgetLibrary();
      expect(component.isWidgetLibraryVisible).toBeFalse();
      expect(mockRaceday.ensureToolboxVisible).not.toHaveBeenCalled();

      // In edit mode: if hidden, make visible and call ensureToolboxVisible
      component.isEditMode = true;
      component.isWidgetLibraryVisible = false;
      component.toggleWidgetLibrary();
      expect(component.isWidgetLibraryVisible).toBeTrue();
      expect(mockRaceday.ensureToolboxVisible).toHaveBeenCalled();

      // If visible, toggles to hidden even if minimized
      mockRaceday.ensureToolboxVisible.calls.reset();
      mockRaceday.isLayoutEditorMinimized = true;
      component.toggleWidgetLibrary();
      expect(component.isWidgetLibraryVisible).toBeFalse();

      // If hidden and minimized, toggling on makes it visible and calls ensureToolboxVisible
      component.toggleWidgetLibrary();
      expect(component.isWidgetLibraryVisible).toBeTrue();
      expect(mockRaceday.ensureToolboxVisible).toHaveBeenCalled();

      // If visible and not minimized but positioned off-screen (>= 9000), reset position
      mockRaceday.isLayoutEditorMinimized = false;
      mockRaceday.layoutEditorPosition = { x: 9999, y: 9999 };
      component.toggleWidgetLibrary();
      expect(component.isWidgetLibraryVisible).toBeTrue();
      expect(mockRaceday.resetLayoutEditorPosition).toHaveBeenCalled();

      // If visible, not minimized, and valid position, toggles to hidden
      mockRaceday.layoutEditorPosition = { x: 50, y: 50 };
      component.toggleWidgetLibrary();
      expect(component.isWidgetLibraryVisible).toBeFalse();
    });

    it("should preserve widget library collapsed state when toggling edit mode", () => {
      const mockRaceday = {
        ensureToolboxVisible: jasmine.createSpy("ensureToolboxVisible"),
        isLayoutEditorMinimized: true,
        layoutEditorPosition: { x: 100, y: 150 },
      };
      component.racedayComp = mockRaceday as any;
      component.isEditMode = false;

      component.onToggleEditMode();

      expect(component.isEditMode).toBeTrue();
      expect(component.isWidgetLibraryVisible).toBeTrue();
      expect(mockRaceday.ensureToolboxVisible).toHaveBeenCalled();
      expect(mockRaceday.isLayoutEditorMinimized).toBeTrue();
    });

    it("should render widget library toggle button and reflect edit mode and click interactions", () => {
      fixture.detectChanges();
      const btn = fixture.nativeElement.querySelector(
        "#toggle-widget-library-btn",
      );
      expect(btn).toBeTruthy();
      expect(btn.disabled).toBeTrue();

      component.onToggleEditMode();
      fixture.detectChanges();

      expect(btn.disabled).toBeFalse();
      expect(btn.classList.contains("active")).toBeTrue();

      spyOn(component, "toggleWidgetLibrary").and.callThrough();
      btn.click();
      expect(component.toggleWidgetLibrary).toHaveBeenCalled();
    });

    it("should place widget library and config buttons in the main toolbar title-actions to the left of the countdown preview button", () => {
      fixture.detectChanges();
      const titleActions = fixture.nativeElement.querySelector(
        ".layout-title-actions",
      );
      expect(titleActions).toBeTruthy();

      const libraryBtn = titleActions.querySelector(
        "#toggle-widget-library-btn",
      );
      const configBtn = titleActions.querySelector("#toggle-widget-config-btn");
      const eyeBtn = titleActions.querySelector(
        "#help-raceday-countdown-preview",
      );

      expect(libraryBtn).toBeTruthy();
      expect(configBtn).toBeTruthy();
      expect(eyeBtn).toBeTruthy();

      expect(
        libraryBtn.querySelector(".material-icons")?.textContent?.trim(),
      ).toBe("widgets");
      expect(
        configBtn.querySelector(".material-icons")?.textContent?.trim(),
      ).toBe("tune");

      // Verify that library and config buttons precede the countdown preview eye button in DOM order
      expect(
        libraryBtn.compareDocumentPosition(configBtn) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        configBtn.compareDocumentPosition(eyeBtn) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();

      // Verify controls toolbar does not contain the panel toggle buttons
      const controlsBar = fixture.nativeElement.querySelector(
        "#layout-controls-toolbar",
      );
      if (controlsBar) {
        expect(
          controlsBar.querySelector("#toggle-widget-library-btn"),
        ).toBeNull();
        expect(
          controlsBar.querySelector("#toggle-widget-config-btn"),
        ).toBeNull();
      }
    });

    it("should render inspector panel and geometry inputs with autocomplete off in edit mode", () => {
      component.onToggleEditMode();
      component.onSelectLayoutById("default_ui_layout_rc_ai");
      component.onWidgetDropdownSelect("w1");
      fixture.detectChanges();

      // A leaderboard uses the redesigned panel: X/Y/W/H are in its Layout
      // folder (the panel remembers open folders per widget type)
      const layoutFolder =
        fixture.nativeElement.querySelector("#kit-folder-layout");
      if (layoutFolder.getAttribute("aria-expanded") !== "true") {
        layoutFolder.click();
        fixture.detectChanges();
      }

      const inspector = fixture.nativeElement.querySelector(
        "#help-widget-inspector",
      );
      expect(inspector).toBeTruthy();

      const xInput = fixture.nativeElement.querySelector("#kit-position-0");
      const yInput = fixture.nativeElement.querySelector("#kit-position-1");
      const wInput = fixture.nativeElement.querySelector("#kit-size-0");
      const hInput = fixture.nativeElement.querySelector("#kit-size-1");

      expect(xInput).toBeTruthy();
      expect(yInput).toBeTruthy();
      expect(wInput).toBeTruthy();
      expect(hInput).toBeTruthy();

      expect(xInput.getAttribute("autocomplete")).toBe("off");
      expect(yInput.getAttribute("autocomplete")).toBe("off");
      expect(wInput.getAttribute("autocomplete")).toBe("off");
      expect(hInput.getAttribute("autocomplete")).toBe("off");

      const deleteBtn = fixture.nativeElement.querySelector(
        ".inspector-delete-btn",
      );
      expect(deleteBtn).toBeTruthy();
      spyOn(component, "removeSelectedWidget");
      deleteBtn.click();
      expect(component.removeSelectedWidget).toHaveBeenCalled();
    });

    it("should correctly report hasChanges and getUnsavedReasons", () => {
      expect(component.hasChanges()).toBeFalse();
      expect(component.getUnsavedReasons().length).toBe(0);

      component.onToggleEditMode();
      component.editingLayout!.name = "Modified Name";
      component.captureState();

      expect(component.hasChanges()).toBeTrue();
      expect(component.getUnsavedReasons().length).toBeGreaterThan(0);
    });

    it("should handle stacked columns checks and migration helpers", () => {
      expect(component.hasStackedColumns()).toBeFalse();
      expect(typeof component.getStackedColumnsBannerDesc()).toBe("string");
      expect(component.isMigratedLayout()).toBeFalse();

      component.restorePreMigrationBackup();
      component.openReviewStackedColumnsModal();
      expect(component.showReviewStackedColumnsModal).toBeTrue();

      component.quickFixStackedColumns();
      expect(component.editingLayout).toBeTruthy();
    });

    it("should calculate preview scale and dimensions to use available editor width", () => {
      const width = component.getPreviewContainerWidth();
      const height = component.getPreviewContainerHeight();
      const scaleStr = component.getPreviewScale();
      const scaleNum = component.getPreviewScaleNumber();

      expect(width).toBeGreaterThan(0);
      expect(height).toBeGreaterThan(0);
      expect(scaleNum).toBeGreaterThan(0);
      expect(scaleStr).toContain("scale(");

      spyOn(component.cdr, "markForCheck");
      component.onResize();
      expect(component.cdr.markForCheck).toHaveBeenCalled();
    });

    it("should sync live raceday preview when syncRacedayPreview is called", () => {
      component.racedayComp = jasmine.createSpyObj("DefaultRacedayComponent", [
        "syncLayoutFromEditor",
      ]);
      const layout = { baseWidth: 1920, baseHeight: 1080, widgets: [] };
      component.syncRacedayPreview(layout as any);
      expect(component.racedayComp?.syncLayoutFromEditor).toHaveBeenCalledWith(
        layout,
      );
    });

    it("should sync preview when removeSelectedWidget is executed", () => {
      spyOn(component, "syncRacedayPreview");
      component.onToggleEditMode();
      const mockWidget = {
        id: "w-delete-test",
        widgetType: "timer",
        x: 10,
        y: 10,
        width: 100,
        height: 50,
      };
      component.editingLayout!.layoutJson = JSON.stringify({
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [mockWidget],
      });
      component.selectedWidgetId = "w-delete-test";
      component.removeSelectedWidget();
      expect(component.syncRacedayPreview).toHaveBeenCalled();
    });

    it("should maintain canvas aspect ratio and fill width regardless of scaleMode setting", () => {
      const baseW = component.getLayoutBaseWidth();
      const baseH = component.getLayoutBaseHeight();
      const expectedAspect = baseW / baseH;

      const w1 = component.getPreviewContainerWidth();
      const h1 = component.getPreviewContainerHeight();
      expect(w1 / h1).toBeCloseTo(expectedAspect, 2);
      expect(component.getPreviewScale()).toBe(
        `scale(${component.getPreviewScaleNumber()})`,
      );

      // In read mode, scaleMode cannot be changed
      expect(component.isEditMode).toBeFalse();
      component.setLayoutScaleMode("stretch");
      expect(component.isDirtyState()).toBeFalse();

      component.onToggleEditMode();
      expect(component.isEditMode).toBeTrue();

      component.setLayoutScaleMode("stretch");
      expect(component.getLayoutScaleMode()).toBe("stretch");

      // In edit mode with inspector open, canvas adjusts to available width while strictly preserving aspect ratio
      const w2 = component.getPreviewContainerWidth();
      const h2 = component.getPreviewContainerHeight();
      expect(component.getPreviewScale()).toBe(
        `scale(${component.getPreviewScaleNumber()})`,
      );
      expect(w2 / h2).toBeCloseTo(expectedAspect, 2);

      // Changing scaleMode must not alter display dimensions
      component.setLayoutScaleMode("fit-width");
      expect(component.getLayoutScaleMode()).toBe("fit-width");
      const parsed = JSON.parse(component.editingLayout?.layoutJson || "{}");
      expect(parsed.scaleMode).toBe("fit-width");

      const w3 = component.getPreviewContainerWidth();
      const h3 = component.getPreviewContainerHeight();
      expect(w3).toBe(w2);
      expect(h3).toBe(h2);
      expect(w3 / h3).toBeCloseTo(expectedAspect, 2);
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
      mockRouter.getCurrentNavigation.and.returnValue({
        extractedUrl: { toString: () => "/raceday-setup" },
      });
      fixture.destroy();
      expect(mockChildWindowManagerService.closeAllWindows).toHaveBeenCalled();
    });

    it("should preserve child windows on destroy when navigating to a race preserving route", () => {
      mockRouter.url = "/default-raceday";
      mockRouter.getCurrentNavigation.and.returnValue({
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

  describe("Last Edited Layout Selection", () => {
    it("should set lastEditedId in NavigationService when layout is initialized from query params", () => {
      expect(mockNavigationService.setLastEditedId).toHaveBeenCalledWith(
        "layout",
        "default_ui_layout_rc_ai",
      );
    });

    it("should update lastEditedId in NavigationService when selecting another layout", () => {
      component.selectLayoutById("practice_ui_layout_rc_ai");
      expect(mockNavigationService.setLastEditedId).toHaveBeenCalledWith(
        "layout",
        "practice_ui_layout_rc_ai",
      );
    });

    it("should select last edited layout from NavigationService when navigating without id query param", async () => {
      mockNavigationService.getLastEditedId.and.callFake((type: string) =>
        type === "layout" ? "custom_ui_1" : null,
      );
      component.route.queryParams = of({});
      await component.loadData();
      expect(component.selectedLayoutId).toBe("custom_ui_1");
    });

    it("should fallback to localStorage when NavigationService returns null and query param is omitted", async () => {
      mockNavigationService.getLastEditedId.and.returnValue(null);
      localStorage.setItem(
        "rc.last_edited_layout_id",
        "practice_ui_layout_rc_ai",
      );
      component.route.queryParams = of({});
      await component.loadData();
      expect(component.selectedLayoutId).toBe("practice_ui_layout_rc_ai");
    });

    it("should fallback to first layout when no query param and no last edited layout exists", async () => {
      mockNavigationService.getLastEditedId.and.returnValue(null);
      localStorage.removeItem("rc.last_edited_layout_id");
      component.route.queryParams = of({});
      await component.loadData();
      expect(component.selectedLayoutId).toBe("default_ui_layout_rc_ai");
    });

    it("should fallback to last edited layout when query param id does not exist", async () => {
      mockNavigationService.getLastEditedId.and.callFake((type: string) =>
        type === "layout" ? "custom_ui_1" : null,
      );
      component.route.queryParams = of({ id: "non_existent_layout" });
      await component.loadData();
      expect(component.selectedLayoutId).toBe("custom_ui_1");
    });

    it("should update lastEditedId when saving layout", async () => {
      component.selectLayoutById("custom_ui_1");
      mockNavigationService.setLastEditedId.calls.reset();
      component.isEditMode = true;
      await component.saveCurrentLayout();
      expect(mockNavigationService.setLastEditedId).toHaveBeenCalledWith(
        "layout",
        "custom_ui_1",
      );
    });

    it("should clear lastEditedId when the last remaining layout is deleted", async () => {
      const soleLayout = component.allLayouts[0];
      component.selectLayoutById(soleLayout.entity_id);
      component.allLayouts = [soleLayout];
      mockDataService.deleteCustomUI.and.returnValue(of(true));
      await component.onConfirmDeleteLayout();
      expect(mockNavigationService.clearLastEditedId).toHaveBeenCalledWith(
        "layout",
      );
    });

    it("should re-initialize CustomUiService when saving layout", async () => {
      component.selectLayoutById("custom_ui_1");
      mockCustomUiService.initialize.calls.reset();
      component.isEditMode = true;
      await component.saveCurrentLayout();
      expect(mockCustomUiService.initialize).toHaveBeenCalled();
    });

    it("saves a record formatting edit made while the binding is being saved", fakeAsync(() => {
      component.selectLayoutById("custom_ui_1");
      component.isEditMode = true;
      const pending = new Subject<boolean>();
      mockDataService.updateCustomUI.and.returnValues(pending, of(true));
      const recordLayout = (recordDecimals: number) =>
        JSON.stringify({
          widgets: [
            {
              id: "record",
              widgetType: "label",
              customSettings: { recordField: "heatBestTime", recordDecimals },
            },
          ],
        });

      component.editingLayout!.layoutJson = recordLayout(3);
      component.captureState();
      expect(mockDataService.updateCustomUI).toHaveBeenCalledTimes(1);
      const initialRequest: CustomUI =
        mockDataService.updateCustomUI.calls.mostRecent().args[1];

      component.editingLayout!.layoutJson = recordLayout(2);
      component.captureState();
      expect(mockDataService.updateCustomUI).toHaveBeenCalledTimes(1);
      expect(initialRequest.layoutJson).toBe(recordLayout(3));

      pending.next(true);
      tick();
      expect(mockDataService.updateCustomUI).toHaveBeenCalledTimes(2);
      expect(
        mockDataService.updateCustomUI.calls.mostRecent().args[1].layoutJson,
      ).toBe(recordLayout(2));
      expect(component.originalLayout?.layoutJson).toBe(recordLayout(2));
      expect(component.isDirtyState()).toBeFalse();
    }));

    it("should re-initialize CustomUiService when starting a new layout", async () => {
      mockCustomUiService.initialize.calls.reset();
      await component.startNewLayout();
      expect(mockCustomUiService.initialize).toHaveBeenCalled();
    });

    it("should re-initialize CustomUiService when duplicating current layout", async () => {
      component.selectLayoutById("custom_ui_1");
      mockCustomUiService.initialize.calls.reset();
      await component.duplicateCurrentLayout();
      expect(mockCustomUiService.initialize).toHaveBeenCalled();
    });

    it("should re-initialize CustomUiService when deleting layout", async () => {
      component.selectLayoutById("custom_ui_1");
      mockCustomUiService.initialize.calls.reset();
      mockDataService.deleteCustomUI.and.returnValue(of(true));
      await component.onConfirmDeleteLayout();
      expect(mockCustomUiService.initialize).toHaveBeenCalled();
    });

    it("should update editingSettings.racedayLayout and save to settingsService when saving default layout", async () => {
      component.selectLayoutById("default_ui_layout_rc_ai");
      mockSettingsService.saveSettings.calls.reset();
      component.isEditMode = true;
      component.editingLayout!.layoutJson = JSON.stringify({
        widgets: [
          {
            id: "last-laps-col",
            widgetType: "lane-column",
            customSettings: {
              columnKey: "lastLaps",
              lastLapsCount: 8,
              lastLapsShowBorder: true,
            },
          },
        ],
      });
      await component.saveCurrentLayout();

      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      expect(
        component.editingSettings.racedayLayout?.widgets?.[0]?.customSettings?.[
          "lastLapsCount"
        ],
      ).toBe(8);
      expect(
        component.editingSettings.racedayLayout?.widgets?.[0]?.customSettings?.[
          "lastLapsShowBorder"
        ],
      ).toBe(true);
    });

    it("should update editingSettings.practiceRacedayLayout and save to settingsService when saving practice layout", async () => {
      component.selectLayoutById("practice_ui_layout_rc_ai");
      mockSettingsService.saveSettings.calls.reset();
      component.isEditMode = true;
      component.editingLayout!.layoutJson = JSON.stringify({
        widgets: [
          {
            id: "practice-last-laps",
            widgetType: "lane-column",
            customSettings: {
              columnKey: "lastLaps",
              lastLapsCount: 12,
            },
          },
        ],
      });
      await component.saveCurrentLayout();

      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      expect(
        component.editingSettings.practiceRacedayLayout?.widgets?.[0]
          ?.customSettings?.["lastLapsCount"],
      ).toBe(12);
    });

    it("should sync and persist layoutEditorMinimized and positioning from racedayComp when saving layout", async () => {
      component.selectLayoutById("custom_test_ui");
      mockSettingsService.saveSettings.calls.reset();
      component.isEditMode = true;
      component.racedayComp = {
        isLayoutEditorMinimized: true,
        layoutEditorPosition: { x: 250, y: 350 },
      } as any;

      await component.saveCurrentLayout();

      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      expect(component.editingSettings.layoutEditorMinimized).toBeTrue();
      expect(component.editingSettings.layoutEditorPositionX).toBe(250);
      expect(component.editingSettings.layoutEditorPositionY).toBe(350);
    });

    it("should sync editingSettings from loaded default and practice UIs during loadData", async () => {
      mockSettingsService.saveSettings.calls.reset();
      await component.loadData();

      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      expect(component.editingSettings.racedayLayout?.widgets?.[0]?.id).toBe(
        "w1",
      );
      expect(
        component.editingSettings.practiceRacedayLayout?.widgets?.[0]?.id,
      ).toBe("w2");
    });

    describe("Legacy Lane View Migration & Undo/Redo", () => {
      it("should migrate legacy lane-view on loadData, show migration notice, allow restore and re-upgrade", async () => {
        const legacyUi = {
          entity_id: "legacy_custom_ui",
          name: "Legacy Heat View",
          is_default: false,
          layoutJson: JSON.stringify({
            widgets: [
              {
                id: "old-lane-view",
                widgetType: "lane-view",
                x: 0,
                y: 0,
                width: 800,
                height: 400,
              },
            ],
          }),
        };
        mockDataService.getCustomUIs.and.returnValue(of([legacyUi]));
        await component.loadData();

        component.selectLayoutById("legacy_custom_ui");
        expect(component.isMigratedLayout()).toBeTrue();
        expect(component.canUpgradeLegacyHeatView()).toBeFalse();

        // Check that layout was converted to data grid
        const parsed = JSON.parse(component.editingLayout!.layoutJson!);
        expect(
          parsed.widgets.some((w: any) => w.widgetType === "lane-view"),
        ).toBeFalse();
        expect(
          parsed.widgets.some((w: any) => w.widgetType === "lane-column"),
        ).toBeTrue();

        // Undo: restore pre-migration backup
        component.restorePreMigrationBackup();
        expect(component.isMigratedLayout()).toBeFalse();
        expect(component.canUpgradeLegacyHeatView()).toBeTrue();

        const reverted = JSON.parse(component.editingLayout!.layoutJson!);
        expect(
          reverted.widgets.some((w: any) => w.widgetType === "lane-view"),
        ).toBeTrue();
        expect(reverted.preserveLegacyHeatView).toBeTrue();

        // Redo: upgrade legacy heat view back to grid
        component.upgradeLegacyHeatView();
        expect(component.isMigratedLayout()).toBeTrue();
        expect(component.canUpgradeLegacyHeatView()).toBeFalse();

        const reUpgraded = JSON.parse(component.editingLayout!.layoutJson!);
        expect(
          reUpgraded.widgets.some((w: any) => w.widgetType === "lane-view"),
        ).toBeFalse();
        expect(
          reUpgraded.widgets.some((w: any) => w.widgetType === "lane-column"),
        ).toBeTrue();
      });
    });

    describe("Last edited widget and tab per layout", () => {
      beforeEach(() => {
        clearAllLastEditedWidgets();
        mockNavigationService.getLastEditedId.and.returnValue(null);
      });

      it("should restore saved widget and tab when selecting a layout with a grid element", () => {
        const practiceLayout = component.allLayouts.find(
          (u) => u.entity_id === "practice_ui_layout_rc_ai",
        )!;
        const parsed = JSON.parse(practiceLayout.layoutJson!);
        parsed.widgets[0].customSettings = { gridId: "grid-test-1" };
        practiceLayout.layoutJson = JSON.stringify(parsed);

        setLastEditedWidgetForLayout("practice_ui_layout_rc_ai", {
          widgetId: "w2",
          tab: "grid",
        });

        component.selectLayoutById("practice_ui_layout_rc_ai");
        expect(component.selectedWidgetId).toBe("w2");
        expect(component.selectedWidgetTab).toBe("grid");
      });

      it("should restore saved widget without tab when selecting a layout with a non-grid widget", () => {
        setLastEditedWidgetForLayout("default_ui_layout_rc_ai", {
          widgetId: "w1",
        });

        component.selectLayoutById("default_ui_layout_rc_ai");
        expect(component.selectedWidgetId).toBe("w1");
        expect(component.selectedWidgetTab).toBeNull();
      });

      it("should maintain independent last edited widgets across different layouts", () => {
        const practiceLayout = component.allLayouts.find(
          (u) => u.entity_id === "practice_ui_layout_rc_ai",
        )!;
        const parsed = JSON.parse(practiceLayout.layoutJson!);
        parsed.widgets[0].customSettings = { gridId: "grid-test-1" };
        practiceLayout.layoutJson = JSON.stringify(parsed);

        setLastEditedWidgetForLayout("default_ui_layout_rc_ai", {
          widgetId: "w1",
        });
        setLastEditedWidgetForLayout("practice_ui_layout_rc_ai", {
          widgetId: "w2",
          tab: "column",
        });

        component.selectLayoutById("default_ui_layout_rc_ai");
        expect(component.selectedWidgetId).toBe("w1");
        expect(component.selectedWidgetTab).toBeNull();

        component.selectLayoutById("practice_ui_layout_rc_ai");
        expect(component.selectedWidgetId).toBe("w2");
        expect(component.selectedWidgetTab).toBe("column");

        component.selectLayoutById("default_ui_layout_rc_ai");
        expect(component.selectedWidgetId).toBe("w1");
        expect(component.selectedWidgetTab).toBeNull();
      });

      it("should fallback to default widget if saved widget no longer exists in the layout", () => {
        setLastEditedWidgetForLayout("default_ui_layout_rc_ai", {
          widgetId: "non-existent-widget-id",
          tab: "grid",
        });

        component.selectLayoutById("default_ui_layout_rc_ai");
        expect(component.selectedWidgetId).toBe("w1");
        expect(component.selectedWidgetTab).toBeNull();
      });

      it("should restore saved widget and tab when onToggleEditMode is called", () => {
        const practiceLayout = component.allLayouts.find(
          (u) => u.entity_id === "practice_ui_layout_rc_ai",
        )!;
        const parsed = JSON.parse(practiceLayout.layoutJson!);
        parsed.widgets[0].customSettings = { gridId: "grid-test-1" };
        practiceLayout.layoutJson = JSON.stringify(parsed);

        component.selectLayoutById("practice_ui_layout_rc_ai");
        component.isEditMode = false;
        (component as any).selectedWidgetId = null;
        (component as any).selectedWidgetTab = null;

        setLastEditedWidgetForLayout("practice_ui_layout_rc_ai", {
          widgetId: "w2",
          tab: "grid",
        });

        component.onToggleEditMode();
        expect(component.isEditMode).toBeTrue();
        expect(component.selectedWidgetId as string | null).toBe("w2");
        expect(component.selectedWidgetTab as string | null).toBe("grid");
      });

      it("should save widget and tab when onWidgetTabChange is called", () => {
        const practiceLayout = component.allLayouts.find(
          (u) => u.entity_id === "practice_ui_layout_rc_ai",
        )!;
        const parsed = JSON.parse(practiceLayout.layoutJson!);
        parsed.widgets[0].customSettings = { gridId: "grid-test-1" };
        practiceLayout.layoutJson = JSON.stringify(parsed);

        component.selectLayoutById("practice_ui_layout_rc_ai");
        component.isEditMode = true;
        component.selectedWidgetId = "w2";

        component.onWidgetTabChange("column");
        expect(component.selectedWidgetTab).toBe("column");

        const saved = getLastEditedWidgetForLayout("practice_ui_layout_rc_ai");
        expect(saved).toEqual({ widgetId: "w2", tab: "column" });
      });

      it("should save last edited widget when widget property changes", () => {
        component.selectLayoutById("default_ui_layout_rc_ai");
        component.isEditMode = true;
        component.selectedWidgetId = "w1";

        component.onWidgetXChange(50);

        const saved = getLastEditedWidgetForLayout("default_ui_layout_rc_ai");
        expect(saved?.widgetId).toBe("w1");
      });

      it("should clear last edited widget when layout is deleted", async () => {
        setLastEditedWidgetForLayout("custom_ui_1", { widgetId: "w3" });
        component.selectLayoutById("custom_ui_1");

        await component.onConfirmDeleteLayout();

        expect(getLastEditedWidgetForLayout("custom_ui_1")).toBeNull();
      });
    });

    describe("Layout Canvas Background Inspector (#1285)", () => {
      it("renders background inspector when no widget is selected in edit mode and persists background changes with undo", () => {
        component.selectLayoutById("custom_ui_1");
        component.isEditMode = true;
        component.isWidgetConfigVisible = true;
        component.selectedWidgetId = null;
        component.undoManager.initialize(component.editingLayout!);
        fixture.detectChanges();

        const bgBtn = fixture.nativeElement.querySelector(
          "#btn-canvas-background",
        ) as HTMLButtonElement;
        expect(bgBtn).not.toBeNull();

        const shell = fixture.nativeElement.querySelector(
          "app-inspector-shell",
        ) as HTMLElement;
        expect(shell).not.toBeNull();
        expect(shell.textContent).toContain("LE_CANVAS_BACKGROUND_SUBTITLE");

        const target = component.getBackgroundInspectorWidget();
        target.customSettings["mode"] = "gradient";
        target.customSettings["gradientStartColor"] = "#112233";
        target.customSettings["effectPattern"] = "carbon";
        component.onLayoutBackgroundInspectorChange(target);

        const saved = JSON.parse(component.editingLayout!.layoutJson!);
        expect(saved.background?.mode).toBe("gradient");
        expect(saved.background?.gradientStartColor).toBe("#112233");
        expect(saved.background?.effects?.pattern).toBe("carbon");

        component.undoManager.undo();
        const reverted = JSON.parse(component.editingLayout!.layoutJson!);
        expect(reverted.background).toBeUndefined();
      });

      it("opens canvas background inspector and clears widget selection when clicking btn-canvas-background", () => {
        component.selectLayoutById("custom_ui_1");
        component.isEditMode = true;
        component.selectedWidgetId = "w3";
        component.isWidgetConfigVisible = false;

        component.openCanvasBackgroundInspector();
        expect(component.selectedWidgetId).toBeNull();
        expect(component.isWidgetConfigVisible).toBeTrue();
      });
    });

    describe("Live text input auto-save", () => {
      it("auto-saves live text changes after debounce without requiring blur", fakeAsync(() => {
        component.onSelectLayoutById("custom_ui_1");
        component.onToggleEditMode();
        component.onWidgetDropdownSelect("w3");
        mockDataService.updateCustomUI.calls.reset();

        const widget = component.currentSelectedWidget!;
        widget.customSettings = {
          ...widget.customSettings,
          customLabel: "Stage",
        };

        component.onInputFocus();
        component.onWidgetInspectorLiveChange(widget);

        const immediate = JSON.parse(component.editingLayout!.layoutJson!);
        expect(immediate.widgets[0].customSettings.customLabel).toBe("Stage");
        expect(mockDataService.updateCustomUI).not.toHaveBeenCalled();

        tick(100);
        tick();

        expect(mockDataService.updateCustomUI).toHaveBeenCalledWith(
          "custom_ui_1",
          jasmine.objectContaining({
            layoutJson: jasmine.stringContaining('"customLabel":"Stage"'),
          }),
        );
      }));

      it("flushes live text auto-save immediately on blur before debounce elapses", fakeAsync(() => {
        component.onSelectLayoutById("custom_ui_1");
        component.onToggleEditMode();
        component.onWidgetDropdownSelect("w3");
        mockDataService.updateCustomUI.calls.reset();

        const widget = component.currentSelectedWidget!;
        widget.customSettings = {
          ...widget.customSettings,
          customTitle: "On Deck",
        };

        component.onInputFocus();
        component.onWidgetInspectorLiveChange(widget);
        expect(mockDataService.updateCustomUI).not.toHaveBeenCalled();

        component.onInputBlur();
        tick();

        expect(mockDataService.updateCustomUI).toHaveBeenCalledWith(
          "custom_ui_1",
          jasmine.objectContaining({
            layoutJson: jasmine.stringContaining('"customTitle":"On Deck"'),
          }),
        );
      }));

      it("flushes pending live text changes when clicking Done Editing", fakeAsync(() => {
        component.onSelectLayoutById("custom_ui_1");
        component.onToggleEditMode();
        component.onWidgetDropdownSelect("w3");
        mockDataService.updateCustomUI.calls.reset();

        const widget = component.currentSelectedWidget!;
        widget.customSettings = {
          ...widget.customSettings,
          customLabel: "Heat Label",
        };

        component.onInputFocus();
        component.onWidgetInspectorLiveChange(widget);
        expect(mockDataService.updateCustomUI).not.toHaveBeenCalled();

        component.onToggleEditMode();
        tick();

        expect(mockDataService.updateCustomUI).toHaveBeenCalledWith(
          "custom_ui_1",
          jasmine.objectContaining({
            layoutJson: jasmine.stringContaining('"customLabel":"Heat Label"'),
          }),
        );
        expect(component.isEditMode).toBeFalse();
      }));
    });

    describe("Toolbar toggle state persistence (#1361)", () => {
      it("saves widget library, widget config, and countdown preview states when toggled", () => {
        component.selectLayoutById("default_ui_layout_rc_ai");
        component.onToggleEditMode();
        mockSettingsService.saveSettings.calls.reset();

        component.toggleWidgetLibrary();
        expect(component.isWidgetLibraryVisible).toBeFalse();
        expect(testSettings.layoutEditorWidgetLibraryVisible).toBeFalse();
        expect(mockSettingsService.saveSettings).toHaveBeenCalledTimes(1);

        component.toggleWidgetConfig();
        expect(component.isWidgetConfigVisible).toBeFalse();
        expect(testSettings.layoutEditorWidgetConfigVisible).toBeFalse();
        expect(mockSettingsService.saveSettings).toHaveBeenCalledTimes(2);

        component.toggleCountdownPreview();
        expect(component.isCountdownPreviewActive()).toBeTrue();
        expect(
          testSettings.layoutEditorCountdownPreview["default_ui_layout_rc_ai"],
        ).toBeTrue();
        expect(mockSettingsService.saveSettings).toHaveBeenCalledTimes(3);
      });

      it("restores saved toggle states on loadData and keeps them across edit mode transitions", async () => {
        testSettings.layoutEditorWidgetLibraryVisible = false;
        testSettings.layoutEditorWidgetConfigVisible = false;
        testSettings.layoutEditorCountdownPreview = {
          default_ui_layout_rc_ai: true,
        };

        await component.loadData();
        component.selectLayoutById("default_ui_layout_rc_ai");

        expect(component.isWidgetLibraryVisible).toBeFalse();
        expect(component.isWidgetConfigVisible).toBeFalse();
        expect(component.isCountdownPreviewActive()).toBeTrue();

        // Entering edit mode preserves the restored hidden panel states
        await component.onToggleEditMode();
        expect(component.isEditMode).toBeTrue();
        expect(component.isWidgetLibraryVisible).toBeFalse();
        expect(component.isWidgetConfigVisible).toBeFalse();
        expect(component.isCountdownPreviewActive()).toBeTrue();

        // Exiting edit mode without changes preserves hidden config state
        await component.onToggleEditMode();
        expect(component.isEditMode).toBeFalse();
        expect(component.isWidgetLibraryVisible).toBeFalse();
        expect(component.isWidgetConfigVisible).toBeFalse();

        // Saving changes and exiting edit mode preserves hidden panel states
        await component.onToggleEditMode();
        component.editingLayout!.name = "Updated Name";
        await component.saveCurrentLayout();
        expect(component.isEditMode).toBeFalse();
        expect(component.isWidgetLibraryVisible).toBeFalse();
        expect(component.isWidgetConfigVisible).toBeFalse();
        expect(testSettings.layoutEditorWidgetLibraryVisible).toBeFalse();
        expect(testSettings.layoutEditorWidgetConfigVisible).toBeFalse();
        expect(
          testSettings.layoutEditorCountdownPreview["default_ui_layout_rc_ai"],
        ).toBeTrue();
      });

      it("persists widget config visibility when opening canvas background inspector", () => {
        component.selectLayoutById("custom_ui_1");
        component.isEditMode = true;
        component.isWidgetConfigVisible = false;
        mockSettingsService.saveSettings.calls.reset();

        component.openCanvasBackgroundInspector();

        expect(component.isWidgetConfigVisible).toBeTrue();
        expect(testSettings.layoutEditorWidgetConfigVisible).toBeTrue();
        expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      });

      it("removes countdown preview state for a deleted layout", async () => {
        component.selectLayoutById("custom_ui_1");
        component.toggleCountdownPreview();
        expect(component.countdownPreviewState["custom_ui_1"]).toBeTrue();
        mockSettingsService.saveSettings.calls.reset();

        await component.onConfirmDeleteLayout();

        expect(component.countdownPreviewState["custom_ui_1"]).toBeUndefined();
        expect(
          testSettings.layoutEditorCountdownPreview["custom_ui_1"],
        ).toBeUndefined();
        expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      });
    });

    describe("Menu bar selection without mutation or undo entry", () => {
      it("should preserve auto-scale fontSize, clean state, and undo stack when clicking widget-menu-bar", () => {
        const fuelUi = {
          _id: "fuel_ui_layout_rc_ai",
          entity_id: "fuel_ui_layout_rc_ai",
          name: "RC AI (Fuel)",
          is_default: true,
          layoutJson: JSON.stringify({
            widgets: [
              {
                id: "widget-menu-bar",
                widgetType: "menu-bar",
                x: 0,
                y: 0,
                width: 1920,
                height: 54,
                zIndex: 100,
                scaleMode: "auto",
              },
            ],
            baseWidth: 1920,
            baseHeight: 1080,
          }),
        };
        component.allLayouts.push(fuelUi as any);
        component.onSelectLayoutById("fuel_ui_layout_rc_ai");
        component.onToggleEditMode();
        expect(component.undoManager.canUndo()).toBeFalse();
        expect(component.isDirtyState()).toBeFalse();

        component.onWidgetSelected("widget-menu-bar");
        component.onLayoutChanged(
          component.getLayout(component.editingLayout)!,
        );

        const parsed = JSON.parse(component.editingLayout!.layoutJson!);
        expect(parsed.widgets[0].fontSize).toBeUndefined();
        expect(component.undoManager.canUndo()).toBeFalse();
        expect(component.undoManager.hasChanges()).toBeFalse();
        expect(component.isDirtyState()).toBeFalse();
      });
    });

    describe("driver audio overrides", () => {
      it("should update and clear driver_audio_overrides and mark dirty", () => {
        component.isEditMode = true;
        component.editingLayout = {
          entity_id: "layout-1",
          name: "Test Layout",
          layoutJson: "{}",
          driver_audio_overrides: {},
        } as any;

        component.onDriverAudioOverrideChange({
          key: "lap",
          config: { type: "tts", text: "{driverName} {lapTime}" },
        });
        expect(component.editingLayout!.driver_audio_overrides!["lap"]).toEqual(
          {
            type: "tts",
            text: "{driverName} {lapTime}",
          },
        );

        component.onDriverAudioOverrideChange({
          key: "lap",
          config: null,
        });
        expect(
          component.editingLayout!.driver_audio_overrides!["lap"],
        ).toBeUndefined();

        component.onDriverAudioOverrideChange({
          key: "bestLap",
          config: { type: "preset", url: "best.wav" },
        });
        component.onResetDriverAudioOverrides();
        expect(component.editingLayout!.driver_audio_overrides).toEqual({});
      });

      it("should mute all driver audio overrides in one undoable edit via the modal button", () => {
        component.editingLayout = {
          entity_id: "layout-1",
          name: "Test Layout",
          layoutJson: "{}",
          driver_audio_overrides: {
            lapAudio: { type: "preset", url: "custom_lap.wav", text: "" },
          },
        } as any;
        component.originalLayout = {
          entity_id: "layout-1",
          name: "Test Layout",
          layoutJson: "{}",
          driver_audio_overrides: {
            lapAudio: { type: "preset", url: "custom_lap.wav", text: "" },
          },
        } as any;
        component.undoManager.initialize(component.editingLayout!);
        component.isEditMode = true;
        component.showDriverAudioModal = true;
        fixture.detectChanges();

        const btn = fixture.nativeElement.querySelector(
          "#driver-audio-set-all-none",
        ) as HTMLButtonElement;
        expect(btn).not.toBeNull();
        expect(btn.disabled).toBeFalse();

        const initialUndoCount = component.undoManager.undoStackCount;
        btn.click();
        fixture.detectChanges();

        const overrides = component.editingLayout!.driver_audio_overrides!;
        expect(Object.keys(overrides).length).toBe(13);
        for (const [key, cfg] of Object.entries(overrides)) {
          expect(cfg.type).withContext(key).toBe("none");
        }
        expect(overrides["lapAudio"].url).toBe("custom_lap.wav");
        expect(component.undoManager.undoStackCount).toBe(initialUndoCount + 1);
        expect(component.isDirtyState()).toBeTrue();
        expect(btn.disabled).toBeTrue();

        component.undoManager.undo();
        fixture.detectChanges();
        expect(component.editingLayout!.driver_audio_overrides).toEqual({
          lapAudio: { type: "preset", url: "custom_lap.wav", text: "" },
        });
        expect(component.isDirtyState()).toBeFalse();
        expect(btn.disabled).toBeFalse();

        component.undoManager.redo();
        fixture.detectChanges();
        expect(
          Object.values(component.editingLayout!.driver_audio_overrides!).every(
            (c) => c.type === "none",
          ),
        ).toBeTrue();
      });

      it("should keep constant modal width and avoid squeezing or overlapping override headers", () => {
        const translations: Record<string, string> = {
          DAC_OVERRIDE_ENABLED: "Layout Override",
          DE_LABEL_LAP_SOUND: "Lap Sound",
          DE_LABEL_PERSONAL_BEST_LAP_SOUND: "Personal Best Lap Sound",
          DE_LABEL_OVERALL_LANE_BEST_LAP_SOUND: "Overall Lane Best Lap Sound",
          AS_OPTION_PRESET: "Preset Sound",
          AS_OPTION_AUDIO_SET: "Audio Set",
          AS_OPTION_TTS: "Text to Speech",
          AS_OPTION_NONE: "None",
        };
        mockTranslationService.translate.and.callFake(
          (key: string) => translations[key] || key,
        );

        component.editingLayout = {
          entity_id: "layout-1",
          name: "Test Layout",
          layoutJson: "{}",
          driver_audio_overrides: {},
        } as any;
        component.originalLayout = {
          entity_id: "layout-1",
          name: "Test Layout",
          layoutJson: "{}",
          driver_audio_overrides: {},
        } as any;
        component.undoManager.initialize(component.editingLayout!);
        component.isEditMode = true;
        component.showDriverAudioModal = true;
        fixture.detectChanges();

        const modal = fixture.nativeElement.querySelector(
          "#driver-audio-overrides-modal",
        ) as HTMLElement;
        expect(modal).not.toBeNull();
        expect(modal.querySelector(".driver-audio-overrides-hint")).toBeNull();
        const infoText = modal.querySelector(
          ".driver-audio-toolbar .info-text",
        ) as HTMLElement;
        expect(infoText?.textContent?.trim()).toBe(
          "LE_DRIVER_AUDIO_OVERRIDES_HINT",
        );
        expect(getComputedStyle(modal).width).toBeTruthy();

        modal.style.width = "1320px";
        const widthBeforeOverrides = modal.getBoundingClientRect().width;

        const setAllBtn = fixture.nativeElement.querySelector(
          "#driver-audio-set-all-none",
        ) as HTMLButtonElement;
        setAllBtn.click();
        fixture.detectChanges();

        const widthAfterOverrides = modal.getBoundingClientRect().width;
        expect(widthAfterOverrides).toBe(widthBeforeOverrides);

        const headers = Array.from(
          modal.querySelectorAll("app-audio-selector .audio-header"),
        ) as HTMLElement[];
        expect(headers.length).toBe(13);

        for (const header of headers) {
          const labelWrapper = header.querySelector(
            ".audio-label-wrapper",
          ) as HTMLElement;
          const toggleGroup = header.querySelector(
            ".toggle-group",
          ) as HTMLElement;
          expect(labelWrapper).not.toBeNull();
          expect(toggleGroup).not.toBeNull();

          const labelRect = labelWrapper.getBoundingClientRect();
          const toggleRect = toggleGroup.getBoundingClientRect();
          const sameRow =
            labelRect.right <= toggleRect.left + 1 &&
            Math.abs(labelRect.top - toggleRect.top) < 20;
          const wrappedCleanly = labelRect.bottom <= toggleRect.top + 1;

          expect(sameRow || wrappedCleanly)
            .withContext(labelWrapper.textContent || "")
            .toBeTrue();
          expect(toggleGroup.scrollWidth).toBeLessThanOrEqual(
            toggleGroup.clientWidth + 1,
          );
        }
      });
    });

    describe("controls bar single-line layout", () => {
      it("should fit all controls on one row at desktop widths", () => {
        const translations: Record<string, string> = {
          LE_LAYOUT_NAME: "Layout Name",
          UE_LABEL_ZOOM: "Zoom",
          UI_EDITOR_LAYOUT_ASPECT_RATIO: "Aspect Ratio:",
          UI_EDITOR_LAYOUT_SCALE_MODE: "Screen Scaling:",
          UE_LABEL_SELECT_WIDGET: "Select Widget",
          UE_SELECT_WIDGET_PLACEHOLDER: "Select Widget...",
          UI_EDITOR_SCALE_MODE_STRETCH: "Stretch to Fill",
        };
        mockTranslationService.translate.and.callFake(
          (key: string) => translations[key] || key,
        );

        component.isLoading = false;
        component.editingLayout = {
          entity_id: "layout-1",
          name: "RC AI",
          layoutJson: "{}",
        } as any;
        fixture.detectChanges();

        const controlsBar = fixture.nativeElement.querySelector(
          "#layout-controls-toolbar",
        ) as HTMLElement;
        expect(controlsBar).toBeTruthy();
        controlsBar.style.width = "1232px";

        const groups = Array.from(
          controlsBar.querySelectorAll(".layout-control-group"),
        ) as HTMLElement[];
        expect(groups.length).toBe(5);
        const metrics = groups.map((g) => {
          const rect = g.getBoundingClientRect();
          return {
            centerY: Math.round(rect.top + rect.height / 2),
            top: Math.round(rect.top),
            width: Math.round(rect.width),
          };
        });
        const centers = metrics.map((m) => m.centerY);
        expect(Math.max(...centers) - Math.min(...centers))
          .withContext(
            `barWidth=${Math.round(controlsBar.getBoundingClientRect().width)}, groups=${JSON.stringify(metrics)}`,
          )
          .toBeLessThanOrEqual(4);

        const aspectCompactWidth = (
          controlsBar.querySelector(
            ".control-select-aspect-ratio",
          ) as HTMLElement
        ).getBoundingClientRect().width;
        const scaleCompactWidth = (
          controlsBar.querySelector(".control-select-scale-mode") as HTMLElement
        ).getBoundingClientRect().width;
        const widgetCompactWidth = (
          controlsBar.querySelector(".control-select-widget") as HTMLElement
        ).getBoundingClientRect().width;

        controlsBar.style.width = "1600px";

        expect(
          (
            controlsBar.querySelector(
              ".control-select-aspect-ratio",
            ) as HTMLElement
          ).getBoundingClientRect().width,
        ).toBeGreaterThan(aspectCompactWidth);
        expect(
          (
            controlsBar.querySelector(
              ".control-select-scale-mode",
            ) as HTMLElement
          ).getBoundingClientRect().width,
        ).toBeGreaterThan(scaleCompactWidth);
        expect(
          (
            controlsBar.querySelector(".control-select-widget") as HTMLElement
          ).getBoundingClientRect().width,
        ).toBeGreaterThan(widgetCompactWidth);
      });
    });

    it("sizes scaler to full scrollable height and allows editing widgets below baseHeight without clamping", () => {
      const scrollableLayout = {
        baseWidth: 1920,
        baseHeight: 1080,
        scaleMode: "fit-width",
        dynamicHeight: true,
        widgets: [
          {
            id: "w-top",
            widgetType: "label",
            x: 40,
            y: 40,
            width: 300,
            height: 60,
          },
          {
            id: "w-bottom",
            widgetType: "elo-history-graph",
            x: 40,
            y: 1200,
            width: 1840,
            height: 480,
          },
        ],
      };
      component.editingLayout!.layoutJson = JSON.stringify(scrollableLayout);
      component.syncRacedayPreview(scrollableLayout as any);
      fixture.detectChanges();

      // Effective height is 1200 + 480 + 40 = 1720 while baseHeight stays 1080
      expect(component.getLayoutBaseHeight()).toBe(1080);
      expect(component.getPreviewCanvasHeight()).toBe(1720);
      expect(component.getLayoutEditableHeight()).toBe(2120);
      expect(component.getPreviewContainerHeight()).toBeCloseTo(
        1720 * component.getPreviewScaleNumber(),
        1,
      );

      const scaler = fixture.nativeElement.querySelector(
        ".raceday-preview-scaler",
      ) as HTMLElement;
      expect(scaler.style.height).toBe("1720px");

      // Enter edit mode and verify widget below y=1080 can be moved, resized, and nudged without clamping to 1080
      component.onToggleEditMode();
      component.onWidgetSelected("w-bottom");
      fixture.detectChanges();

      component.onWidgetYChange(1300);
      expect(component.currentSelectedWidget.y).toBe(1300);

      component.onWidgetHeightChange(520);
      expect(component.currentSelectedWidget.height).toBe(520);

      component.nudgeSelectedWidget(0, 25);
      expect(component.currentSelectedWidget.y).toBe(1325);
    });

    it("tracks runtime flow editorCanvasHeight in view mode and reverts to authored height in edit mode", () => {
      const flowLayout = {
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
          },
        ],
      };
      component.editingLayout!.layoutJson = JSON.stringify(flowLayout);
      component.syncRacedayPreview(flowLayout as any);
      fixture.detectChanges();

      const racedayComp = component.racedayComp as any;
      expect(racedayComp).toBeTruthy();

      racedayComp.editorCanvasHeight = 1850;
      racedayComp.flowHeightChanged.emit();
      fixture.detectChanges();

      expect(component.getLayoutBaseHeight()).toBe(1080);
      expect(component.getPreviewCanvasHeight()).toBe(1850);
      expect(component.getPreviewContainerHeight()).toBeCloseTo(
        1850 * component.getPreviewScaleNumber(),
        1,
      );

      component.onToggleEditMode();
      racedayComp.editorCanvasHeight = 1080;
      fixture.detectChanges();

      expect(component.isEditMode).toBeTrue();
      expect(component.getPreviewCanvasHeight()).toBe(1080);
    });
  });
});
