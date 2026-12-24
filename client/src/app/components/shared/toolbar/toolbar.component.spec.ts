import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { ActivatedRoute } from "@angular/router";
import { BehaviorSubject, of } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { Settings } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";
import { AuthService } from "@app/services/auth.service";
import { BugReportService } from "@app/services/bug-report.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import { createTestSettings } from "@app/testing/unit-test-mocks";

import { ToolbarHarness } from "./testing/toolbar.harness";
import { ToolbarComponent } from "./toolbar.component";

@Component({
  selector: "app-help-overlay",
  template: "",
})
class MockHelpOverlayComponent {}

describe("ToolbarComponent", () => {
  let component: ToolbarComponent;
  let fixture: ComponentFixture<ToolbarComponent>;
  let harness: ToolbarHarness;
  let translationServiceSpy: jasmine.SpyObj<TranslationService>;
  let analyticsServiceSpy: jasmine.SpyObj<AnalyticsService>;
  let helpServiceSpy: jasmine.SpyObj<HelpService>;
  let settingsServiceSpy: jasmine.SpyObj<SettingsService>;
  let bugReportServiceSpy: jasmine.SpyObj<BugReportService>;
  let mockAuthService: any;
  let mockActivatedRoute: any;
  let queryParamsSubject: BehaviorSubject<any>;

  beforeEach(async () => {
    translationServiceSpy = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    translationServiceSpy.translate.and.callFake((key: string) => key);

    analyticsServiceSpy = jasmine.createSpyObj("AnalyticsService", [
      "trackEvent",
      "isEnabled",
      "toggleAnalytics",
      "trackClick",
    ]);
    analyticsServiceSpy.isEnabled.and.returnValue(true);
    analyticsServiceSpy.toggleAnalytics.and.returnValue(of({ success: true }));

    helpServiceSpy = jasmine.createSpyObj("HelpService", ["startGuide"]);
    helpServiceSpy.isVisible$ = of(false);
    helpServiceSpy.currentStep$ = of(null);
    helpServiceSpy.hasNext$ = of(false);
    helpServiceSpy.hasPrevious$ = of(false);

    settingsServiceSpy = jasmine.createSpyObj("SettingsService", [
      "getSettings",
      "saveSettings",
    ]);
    settingsServiceSpy.getSettings.and.returnValue(createTestSettings());

    bugReportServiceSpy = jasmine.createSpyObj("BugReportService", ["open"]);

    mockAuthService = {
      currentRole: 1, // Role.VIEWER
      currentRole$: of(1),
    };

    queryParamsSubject = new BehaviorSubject({});
    mockActivatedRoute = {
      queryParams: queryParamsSubject.asObservable(),
    };

    await TestBed.configureTestingModule({
      imports: [
        ToolbarComponent,
        TranslatePipe,
        AcknowledgementModalComponent,
        MockHelpOverlayComponent,
      ],
      providers: [
        { provide: TranslationService, useValue: translationServiceSpy },
        { provide: AnalyticsService, useValue: analyticsServiceSpy },
        { provide: HelpService, useValue: helpServiceSpy },
        { provide: SettingsService, useValue: settingsServiceSpy },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: AuthService, useValue: mockAuthService },
        { provide: BugReportService, useValue: bugReportServiceSpy },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ToolbarComponent);
    component = fixture.componentInstance;
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      ToolbarHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should show edit button when showEdit is true", async () => {
    fixture.componentRef.setInput("showEdit", true);
    fixture.detectChanges();
    expect(await harness.isEditVisible()).toBeTrue();
  });

  it("should emit edit event when edit button is clicked", async () => {
    spyOn(component.edit, "emit");
    fixture.componentRef.setInput("showEdit", true);
    fixture.detectChanges();
    await harness.clickEdit();
    expect(component.edit.emit).toHaveBeenCalled();
  });

  it("should update edit button tooltip, aria-label, icon, and classes based on isEditMode", async () => {
    fixture.componentRef.setInput("showEdit", true);
    fixture.componentRef.setInput("isEditMode", false);
    fixture.detectChanges();

    const editBtn = fixture.debugElement.query(
      By.css("#edit-track-btn"),
    ).nativeElement;
    const iconSpan = editBtn.querySelector(".material-icons");
    expect(editBtn.getAttribute("title")).toBe("EDITOR_TOOLTIP_EDIT");
    expect(editBtn.getAttribute("aria-label")).toBe("EDITOR_TOOLTIP_EDIT");
    expect(iconSpan.textContent.trim()).toBe("edit");
    expect(editBtn.classList.contains("edit")).toBeTrue();
    expect(editBtn.classList.contains("in-edit-mode")).toBeFalse();

    fixture.componentRef.setInput("isEditMode", true);
    fixture.detectChanges();

    expect(editBtn.getAttribute("title")).toBe("EDITOR_TOOLTIP_READ_ONLY");
    expect(editBtn.getAttribute("aria-label")).toBe("EDITOR_TOOLTIP_READ_ONLY");
    expect(iconSpan.textContent.trim()).toBe("check");
    expect(editBtn.classList.contains("edit")).toBeTrue();
    expect(editBtn.classList.contains("in-edit-mode")).toBeTrue();
  });

  it("should show help button when showHelp is true", async () => {
    fixture.componentRef.setInput("showHelp", true);
    fixture.detectChanges();
    expect(await harness.isHelpVisible()).toBeTrue();
  });

  it("should emit help event when help button is clicked", async () => {
    spyOn(component.help, "emit");
    fixture.componentRef.setInput("showHelp", true);
    fixture.detectChanges();
    await harness.clickHelp();
    expect(component.help.emit).toHaveBeenCalled();
  });

  it("should show delete button when showDelete is true", async () => {
    fixture.componentRef.setInput("showDelete", true);
    fixture.detectChanges();
    expect(await harness.isDeleteVisible()).toBeTrue();
  });

  it("should emit delete event when delete button is clicked", async () => {
    spyOn(component.delete, "emit");
    fixture.componentRef.setInput("showDelete", true);
    fixture.detectChanges();
    await harness.clickDelete();
    expect(component.delete.emit).toHaveBeenCalled();
  });

  it("should render material-icons delete in delete button", () => {
    fixture.componentRef.setInput("showDelete", true);
    fixture.detectChanges();
    const deleteBtn = fixture.nativeElement.querySelector("#delete-track-btn");
    const icon = deleteBtn.querySelector(".material-icons");
    expect(icon).toBeTruthy();
    expect(icon.textContent.trim()).toBe("delete");
  });

  it("should show undo/redo when showUndo/showRedo are true", async () => {
    fixture.componentRef.setInput("showUndo", true);
    fixture.componentRef.setInput("showRedo", true);
    fixture.detectChanges();
    expect(await harness.isUndoVisible()).toBeTrue();
    expect(await harness.isRedoVisible()).toBeTrue();
  });

  it("should call undoManager.undo() when undo button is clicked", async () => {
    const config = {
      clonner: (item: any) => ({ ...item }),
      equalizer: (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b),
      applier: () => {},
    };
    let state = { foo: "bar" };
    const manager = new UndoManager<any>(config, () => state);
    spyOn(manager, "undo");

    fixture.componentRef.setInput("showUndo", true);
    fixture.componentRef.setInput("undoManager", manager);
    fixture.detectChanges();

    // First commit captures initial snapshot
    manager.commitState();

    // Second commit after change pushes to undo stack
    state = { foo: "baz" };
    manager.commitState();

    expect(await harness.isUndoDisabled()).toBeFalse();
    await harness.clickUndo();
    expect(manager.undo).toHaveBeenCalled();
  });

  it("should call undoManager.redo() when redo button is clicked", async () => {
    const config = {
      clonner: (item: any) => ({ ...item }),
      equalizer: (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b),
      applier: () => {},
    };
    let state = { foo: "bar" };
    const manager = new UndoManager<any>(config, () => state);
    spyOn(manager, "redo");

    fixture.componentRef.setInput("showRedo", true);
    fixture.componentRef.setInput("undoManager", manager);
    fixture.detectChanges();

    manager.commitState();
    state = { foo: "baz" };
    manager.commitState();
    manager.undo(); // Now redoStackCount is 1

    expect(await harness.isRedoDisabled()).toBeFalse();
    await harness.clickRedo();
    expect(manager.redo).toHaveBeenCalled();
  });

  it("should disable undo and redo in read-only mode even when stacks have items", async () => {
    const config = {
      clonner: (item: any) => ({ ...item }),
      equalizer: (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b),
      applier: () => {},
    };
    let state = { foo: "bar" };
    const manager = new UndoManager<any>(config, () => state);
    spyOn(manager, "undo").and.callThrough();
    spyOn(manager, "redo").and.callThrough();

    fixture.componentRef.setInput("showUndo", true);
    fixture.componentRef.setInput("showRedo", true);
    fixture.componentRef.setInput("showEdit", true);
    fixture.componentRef.setInput("isEditMode", false);
    fixture.componentRef.setInput("undoManager", manager);
    fixture.detectChanges();

    manager.commitState();
    state = { foo: "baz" };
    manager.commitState();
    state = { foo: "qux" };
    manager.commitState();
    manager.undo(); // now undoStackCount > 0 and redoStackCount > 0

    expect(manager.undoStackCount).toBeGreaterThan(0);
    expect(manager.redoStackCount).toBeGreaterThan(0);

    // In read-only mode, both buttons should be disabled
    expect(component.canUndo).toBeFalse();
    expect(component.canRedo).toBeFalse();
    expect(await harness.isUndoDisabled()).toBeTrue();
    expect(await harness.isRedoDisabled()).toBeTrue();

    // Invocations while disabled do nothing
    component.undo();
    component.redo();
    expect(manager.undo).toHaveBeenCalledTimes(1); // from manual setup only
    expect(manager.redo).not.toHaveBeenCalled();

    // When entering edit mode, buttons become enabled and functional
    fixture.componentRef.setInput("isEditMode", true);
    fixture.detectChanges();

    expect(component.canUndo).toBeTrue();
    expect(component.canRedo).toBeTrue();
    expect(await harness.isUndoDisabled()).toBeFalse();
    expect(await harness.isRedoDisabled()).toBeFalse();

    await harness.clickUndo();
    expect(manager.undo).toHaveBeenCalledTimes(2);
    await harness.clickRedo();
    expect(manager.redo).toHaveBeenCalledTimes(1);
  });

  it("should disable buttons when isSaving is true", async () => {
    fixture.componentRef.setInput("showEdit", true);
    fixture.componentRef.setInput("showDelete", true);
    fixture.componentRef.setInput("isSaving", true);
    fixture.detectChanges();

    expect(await harness.isEditDisabled()).toBeTrue();
    expect(await harness.isDeleteDisabled()).toBeTrue();
  });

  describe("Analytics", () => {
    it("should show analytics icon", async () => {
      expect(await harness.isAnalyticsVisible()).toBeTrue();
    });

    it("should NOT show modal on successful toggle (localhost or remote)", async () => {
      analyticsServiceSpy.toggleAnalytics.and.returnValue(
        of({ success: true }),
      );

      await harness.clickAnalytics();
      fixture.detectChanges();

      expect(analyticsServiceSpy.toggleAnalytics).toHaveBeenCalled();
      expect(component.showAnalyticsModal).toBeFalse();
    });

    it("should show error modal on synchronization failure (localhost)", async () => {
      const errorResult = {
        success: false,
        titleKey: "RDS_ANALYTICS_ENABLED_TITLE",
        messageKey: "RDS_ANALYTICS_SYNC_ERROR",
      };
      analyticsServiceSpy.toggleAnalytics.and.returnValue(of(errorResult));

      await harness.clickAnalytics();
      fixture.detectChanges();

      expect(analyticsServiceSpy.toggleAnalytics).toHaveBeenCalled();
      expect(component.showAnalyticsModal).toBeTrue();
      expect(component.analyticsModalTitle).toBe("RDS_ANALYTICS_ENABLED_TITLE");
      expect(component.analyticsModalMessage).toBe("RDS_ANALYTICS_SYNC_ERROR");
    });

    it("should close analytics modal on acknowledge", async () => {
      component.showAnalyticsModal = true;
      fixture.detectChanges();

      component.onAnalyticsModalAcknowledge();
      fixture.detectChanges();

      expect(component.showAnalyticsModal).toBeFalse();
    });
  });

  describe("Automatic Guided Help", () => {
    it("should trigger help automatically when helpRecordName is provided and help has not been shown", fakeAsync(() => {
      spyOn(component, "onHelp").and.callThrough();
      const settings = new Settings();
      settings.trackManagerHelpShown = false;
      settingsServiceSpy.getSettings.and.returnValue(settings);

      fixture.componentRef.setInput("helpRecordName", "trackManagerHelpShown");
      component.ngOnInit();
      tick(600); // Wait for the 500ms delay in ngOnInit

      expect(component.onHelp).toHaveBeenCalled();
      expect(helpServiceSpy.startGuide).toHaveBeenCalled();
      expect(settingsServiceSpy.saveSettings).toHaveBeenCalled();
      expect(settings.trackManagerHelpShown).toBeTrue();
    }));

    it("should NOT trigger help automatically if it has already been shown", fakeAsync(() => {
      spyOn(component, "onHelp").and.callThrough();
      const settings = new Settings();
      settings.trackManagerHelpShown = true;
      settingsServiceSpy.getSettings.and.returnValue(settings);

      fixture.componentRef.setInput("helpRecordName", "trackManagerHelpShown");
      component.ngOnInit();
      tick(600);

      expect(component.onHelp).not.toHaveBeenCalled();
    }));

    it("should trigger help regardless of setting if help=true query param is present", fakeAsync(() => {
      spyOn(component, "onHelp").and.callThrough();
      const settings = new Settings();
      settings.trackManagerHelpShown = true;
      settingsServiceSpy.getSettings.and.returnValue(settings);
      queryParamsSubject.next({ help: "true" });

      fixture.componentRef.setInput("helpRecordName", "trackManagerHelpShown");
      component.ngOnInit();
      tick(600);

      expect(component.onHelp).toHaveBeenCalled();
      // Should NOT save settings as marked shown because it was already shown
      expect(settingsServiceSpy.saveSettings).not.toHaveBeenCalled();
    }));
  });

  describe("Lane Check Button State", () => {
    it("should display unequal style on lane check button when isHeatsEqual is false", () => {
      fixture.componentRef.setInput("showLaneCheck", true);
      fixture.componentRef.setInput("isHeatsEqual", false);
      fixture.detectChanges();
      const laneCheckBtn =
        fixture.nativeElement.querySelector("#lane-check-btn");
      expect(laneCheckBtn).toBeTruthy();
      expect(laneCheckBtn.classList.contains("unequal")).toBeTrue();
    });

    it("should NOT display unequal style on lane check button when isHeatsEqual is true", () => {
      fixture.componentRef.setInput("showLaneCheck", true);
      fixture.componentRef.setInput("isHeatsEqual", true);
      fixture.detectChanges();
      const laneCheckBtn =
        fixture.nativeElement.querySelector("#lane-check-btn");
      expect(laneCheckBtn).toBeTruthy();
      expect(laneCheckBtn.classList.contains("unequal")).toBeFalse();
    });

    it("should NOT display unequal style on lane check button when isHeatsEqual is undefined", () => {
      fixture.componentRef.setInput("showLaneCheck", true);
      fixture.componentRef.setInput("isHeatsEqual", undefined);
      fixture.detectChanges();
      const laneCheckBtn =
        fixture.nativeElement.querySelector("#lane-check-btn");
      expect(laneCheckBtn).toBeTruthy();
      expect(laneCheckBtn.classList.contains("unequal")).toBeFalse();
    });
  });

  describe("Reset Button State and Tooltip", () => {
    it("should render reset button with default title when enabled", () => {
      fixture.componentRef.setInput("showReset", true);
      fixture.componentRef.setInput("disabledReset", false);
      fixture.componentRef.setInput("resetTitleKey", "RM_BTN_RESET_RECORDS");
      fixture.detectChanges();

      const resetBtn = fixture.nativeElement.querySelector("#reset-btn");
      expect(resetBtn).toBeTruthy();
      expect(resetBtn.disabled).toBeFalse();
      expect(resetBtn.getAttribute("title")).toBe("RM_BTN_RESET_RECORDS");
    });

    it("should render reset button with disabled tooltip when disabled and tooltip key provided", () => {
      fixture.componentRef.setInput("showReset", true);
      fixture.componentRef.setInput("disabledReset", true);
      fixture.componentRef.setInput("resetTitleKey", "RM_BTN_RESET_RECORDS");
      fixture.componentRef.setInput(
        "resetDisabledTooltipKey",
        "RM_RESET_ADMIN_ONLY_TOOLTIP",
      );
      fixture.detectChanges();

      const resetBtn = fixture.nativeElement.querySelector("#reset-btn");
      expect(resetBtn).toBeTruthy();
      expect(resetBtn.disabled).toBeTrue();
      expect(resetBtn.getAttribute("title")).toBe(
        "RM_RESET_ADMIN_ONLY_TOOLTIP",
      );
    });

    it("should emit reset event when clicked", () => {
      fixture.componentRef.setInput("showReset", true);
      fixture.detectChanges();

      spyOn(component.reset, "emit");
      const resetBtn = fixture.nativeElement.querySelector("#reset-btn");
      resetBtn.click();
      expect(component.reset.emit).toHaveBeenCalled();
    });
  });

  describe("Clear Button State and Tooltip", () => {
    it("should render clear button with default title when enabled and emit clear when clicked", () => {
      fixture.componentRef.setInput("showClear", true);
      fixture.componentRef.setInput("disabledClear", false);
      fixture.componentRef.setInput("clearTitleKey", "UI_EDITOR_CLEAR_LAYOUT");
      fixture.detectChanges();

      const clearBtn = fixture.nativeElement.querySelector("#clear-btn");
      expect(clearBtn).toBeTruthy();
      expect(clearBtn.disabled).toBeFalse();
      expect(clearBtn.getAttribute("title")).toBe("UI_EDITOR_CLEAR_LAYOUT");

      spyOn(component.clear, "emit");
      clearBtn.click();
      expect(component.clear.emit).toHaveBeenCalled();
    });

    it("should render clear button with disabled tooltip when disabled and tooltip key provided", () => {
      fixture.componentRef.setInput("showClear", true);
      fixture.componentRef.setInput("disabledClear", true);
      fixture.componentRef.setInput("clearTitleKey", "UI_EDITOR_CLEAR_LAYOUT");
      fixture.componentRef.setInput(
        "clearDisabledTooltipKey",
        "CLEAR_DISABLED_TOOLTIP",
      );
      fixture.detectChanges();

      const clearBtn = fixture.nativeElement.querySelector("#clear-btn");
      expect(clearBtn).toBeTruthy();
      expect(clearBtn.disabled).toBeTrue();
      expect(clearBtn.getAttribute("title")).toBe("CLEAR_DISABLED_TOOLTIP");
    });
  });

  describe("Zooming", () => {
    it("should zoom in up to 150%", () => {
      fixture.componentRef.setInput("showZoom", true);
      fixture.componentRef.setInput("zoomLevel", 100);
      spyOn(component.zoomLevelChange, "emit");

      component.onZoomIn();
      expect(component.zoomLevelChange.emit).toHaveBeenCalledWith(110);

      fixture.componentRef.setInput("zoomLevel", 150);
      component.onZoomIn();
      expect(component.zoomLevelChange.emit).not.toHaveBeenCalledWith(160);
    });

    it("should zoom out down to 50%", () => {
      fixture.componentRef.setInput("showZoom", true);
      fixture.componentRef.setInput("zoomLevel", 100);
      spyOn(component.zoomLevelChange, "emit");

      component.onZoomOut();
      expect(component.zoomLevelChange.emit).toHaveBeenCalledWith(90);

      fixture.componentRef.setInput("zoomLevel", 50);
      component.onZoomOut();
      expect(component.zoomLevelChange.emit).not.toHaveBeenCalledWith(40);
    });
  });

  describe("Expand / Collapse All", () => {
    it("should render expand-collapse button when showExpandCollapse is true", () => {
      fixture.componentRef.setInput("showExpandCollapse", true);
      fixture.componentRef.setInput("allExpanded", false);
      fixture.detectChanges();

      const btn = fixture.nativeElement.querySelector(
        "#expand-collapse-all-btn",
      );
      expect(btn).toBeTruthy();
      expect(btn.textContent).toContain("unfold_more");
    });

    it("should display unfold_less icon when allExpanded is true", () => {
      fixture.componentRef.setInput("showExpandCollapse", true);
      fixture.componentRef.setInput("allExpanded", true);
      fixture.detectChanges();

      const btn = fixture.nativeElement.querySelector(
        "#expand-collapse-all-btn",
      );
      expect(btn).toBeTruthy();
      expect(btn.textContent).toContain("unfold_less");
    });

    it("should emit expandCollapse on button click", () => {
      fixture.componentRef.setInput("showExpandCollapse", true);
      fixture.detectChanges();

      spyOn(component.expandCollapse, "emit");
      const btn = fixture.nativeElement.querySelector(
        "#expand-collapse-all-btn",
      );
      btn.click();

      expect(component.expandCollapse.emit).toHaveBeenCalled();
    });
  });

  describe("getToolbarHelpSteps", () => {
    it("should return a single high-level toolbar guide step", () => {
      const steps = component.getToolbarHelpSteps();
      expect(steps.length).toBe(1);
      expect(steps[0].targetId).toBe("toolbar-container");
      expect(steps[0].selector).toBe(".toolbar-container");
      expect(steps[0].highlightTargetId).toBe("toolbar-container");
      expect(steps[0].highlightSelector).toBe(".toolbar-container");
      expect(steps[0].title).toBe("TOOLBAR_HELP_TITLE");
      expect(steps[0].content).toBe("TOOLBAR_HELP_CONTENT");
      expect(steps[0].position).toBe("bottom");
    });

    it("should target edit-track-btn and highlight toolbar-container when showEdit is true", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.detectChanges();

      const steps = component.getToolbarHelpSteps();
      expect(steps[0].targetId).toBe("edit-track-btn");
      expect(steps[0].selector).toBe("#edit-track-btn");
      expect(steps[0].highlightTargetId).toBe("toolbar-container");
      expect(steps[0].highlightSelector).toBe(".toolbar-container");
    });

    it("should ensure the toolbar guide step targets an existing element in the rendered DOM", () => {
      fixture.componentRef.setInput("showEdit", true);
      fixture.detectChanges();
      GuideStepTestHelper.verifyGuideStepsExistInDom(
        fixture,
        component.getToolbarHelpSteps(),
      );
    });

    it("should start the guide with helpSteps followed by the toolbar step on onHelp()", () => {
      const customSteps: GuideStep[] = [
        { title: "Custom Step", content: "Custom Content" },
      ];
      fixture.componentRef.setInput("helpSteps", customSteps);
      fixture.detectChanges();

      component.onHelp();

      expect(helpServiceSpy.startGuide).toHaveBeenCalledWith([
        customSteps[0],
        {
          targetId: "toolbar-container",
          selector: ".toolbar-container",
          highlightTargetId: "toolbar-container",
          highlightSelector: ".toolbar-container",
          title: "TOOLBAR_HELP_TITLE",
          content: "TOOLBAR_HELP_CONTENT",
          position: "bottom",
        },
      ]);
    });

    it("should not append duplicate toolbar step if helpSteps already contains a toolbar step", () => {
      const toolbarStep: GuideStep = {
        targetId: "edit-track-btn",
        highlightTargetId: "toolbar-container",
        title: "TOOLBAR_HELP_TITLE",
        content: "TOOLBAR_HELP_CONTENT",
      };
      fixture.componentRef.setInput("helpSteps", [toolbarStep]);
      fixture.detectChanges();

      component.onHelp();

      expect(helpServiceSpy.startGuide).toHaveBeenCalledWith([toolbarStep]);
    });

    it("should use utility-toolbar-container for utility section so editor tools keep #toolbar-container", () => {
      fixture.componentRef.setInput("section", "utility");
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector("#utility-toolbar-container"),
      ).toBeTruthy();
      expect(
        fixture.nativeElement.querySelector(".utility-toolbar-container"),
      ).toBeTruthy();
      expect(
        fixture.nativeElement.querySelector("#toolbar-container"),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(".toolbar-container"),
      ).toBeNull();

      fixture.componentRef.setInput("section", "tools");
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector("#toolbar-container"),
      ).toBeTruthy();
      expect(
        fixture.nativeElement.querySelector(".toolbar-container"),
      ).toBeTruthy();
    });
  });

  describe("Button DOM order", () => {
    it("should place export button immediately to the right of import button", () => {
      fixture.componentRef.setInput("showCopy", true);
      fixture.componentRef.setInput("showAdd", true);
      fixture.componentRef.setInput("showImport", true);
      fixture.componentRef.setInput("showExport", true);
      fixture.componentRef.setInput("showDelete", true);
      fixture.detectChanges();

      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll("button"),
      ) as HTMLButtonElement[];
      const buttonIds = buttons.map((b) => b.id).filter(Boolean);

      const importIndex = buttonIds.indexOf("import-btn");
      const exportIndex = buttonIds.indexOf("export-btn");
      const deleteIndex = buttonIds.indexOf("delete-track-btn");

      expect(importIndex).toBeGreaterThanOrEqual(0);
      expect(exportIndex).toBe(importIndex + 1);
      expect(deleteIndex).toBe(exportIndex + 1);
    });

    it("should place reset and clear directly to the left of delete and to the right of export when enabled", () => {
      fixture.componentRef.setInput("showCopy", true);
      fixture.componentRef.setInput("showAdd", true);
      fixture.componentRef.setInput("showImport", true);
      fixture.componentRef.setInput("showExport", true);
      fixture.componentRef.setInput("showReset", true);
      fixture.componentRef.setInput("showClear", true);
      fixture.componentRef.setInput("showDelete", true);
      fixture.detectChanges();

      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll("button"),
      ) as HTMLButtonElement[];
      const buttonIds = buttons.map((b) => b.id).filter(Boolean);

      const importIndex = buttonIds.indexOf("import-btn");
      const exportIndex = buttonIds.indexOf("export-btn");
      const resetIndex = buttonIds.indexOf("reset-btn");
      const clearIndex = buttonIds.indexOf("clear-btn");
      const deleteIndex = buttonIds.indexOf("delete-track-btn");

      expect(importIndex).toBeGreaterThanOrEqual(0);
      expect(exportIndex).toBe(importIndex + 1);
      expect(resetIndex).toBe(exportIndex + 1);
      expect(clearIndex).toBe(resetIndex + 1);
      expect(deleteIndex).toBe(clearIndex + 1);
    });

    it("should end guided help on ngOnDestroy if help is visible", () => {
      helpServiceSpy.endGuide = jasmine.createSpy("endGuide");
      Object.defineProperty(helpServiceSpy, "isVisible", {
        value: true,
        configurable: true,
      });

      component.ngOnDestroy();
      expect(helpServiceSpy.endGuide).toHaveBeenCalled();
    });

    it("should show report bug button to the left of help icons and open BugReportService on click", async () => {
      fixture.componentRef.setInput("showHelp", true);
      fixture.componentRef.setInput("showHelpCenter", true);
      fixture.detectChanges();

      expect(await harness.isReportBugVisible()).toBeTrue();

      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll("button"),
      ) as HTMLButtonElement[];
      const buttonIds = buttons.map((b) => b.id).filter(Boolean);
      const analyticsIndex = buttonIds.indexOf("analytics-btn");
      const bugIndex = buttonIds.indexOf("report-bug-btn");
      const helpIndex = buttonIds.indexOf("help-track-btn");
      const helpCenterIndex = buttonIds.indexOf("help-center-btn");

      expect(bugIndex).toBe(analyticsIndex + 1);
      expect(helpIndex).toBe(bugIndex + 1);
      expect(helpCenterIndex).toBe(helpIndex + 1);

      spyOn(component.reportBug, "emit");
      await harness.clickReportBug();
      expect(bugReportServiceSpy.open).toHaveBeenCalled();
      expect(component.reportBug.emit).toHaveBeenCalled();
    });

    it("shows assistant button by default, hides it when showAssistant is false, and toggles assistant on click", () => {
      const assistantService = TestBed.inject(AssistantService);
      const toggleSpy = spyOn(assistantService, "toggle");

      fixture.detectChanges();
      const btn = fixture.nativeElement.querySelector(
        "#assistant-btn",
      ) as HTMLButtonElement | null;
      expect(btn).toBeTruthy();

      btn!.click();
      expect(toggleSpy).toHaveBeenCalledWith("toolbar");

      fixture.componentRef.setInput("showAssistant", false);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector("#assistant-btn")).toBeNull();
    });

    it("registers non-empty helpSteps with AssistantService on init and unregisters on destroy", () => {
      const assistantService = TestBed.inject(AssistantService);
      const registerSpy = spyOn(
        assistantService,
        "registerToolbarHelp",
      ).and.callThrough();
      const unregisterSpy = spyOn(
        assistantService,
        "unregisterToolbarHelp",
      ).and.callThrough();

      const steps: GuideStep[] = [
        { selector: "#driver-profile-panel", title: "Profile", content: "Bio" },
      ];
      fixture.componentRef.setInput("helpSteps", steps);
      component.ngOnInit();
      expect(registerSpy).toHaveBeenCalled();

      component.ngOnDestroy();
      expect(unregisterSpy).toHaveBeenCalledWith(component);
    });
  });
});
