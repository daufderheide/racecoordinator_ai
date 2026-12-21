import { NO_ERRORS_SCHEMA } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { ActivatedRoute, NavigationStart, Router } from "@angular/router";
import { BehaviorSubject, of, Subject } from "rxjs";
import { DataService } from "@app/data.service";
import { Settings } from "@app/models/settings";
import { AudioService } from "@app/services/audio.service";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { FileSystemService } from "@app/services/file-system.service";
import { HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";

import deJson from "../../../assets/i18n/de.json";
import enJson from "../../../assets/i18n/en.json";
import esJson from "../../../assets/i18n/es.json";
import frJson from "../../../assets/i18n/fr.json";
import itJson from "../../../assets/i18n/it.json";
import nlJson from "../../../assets/i18n/nl.json";
import ptJson from "../../../assets/i18n/pt.json";
import { UIEditorComponent } from "./ui-editor.component";

describe("UIEditorComponent", () => {
  let component: UIEditorComponent;
  let fixture: ComponentFixture<UIEditorComponent>;
  let mockSettingsService: any;
  let mockFileSystem: any;
  let mockDataService: any;
  let mockRouter: any;
  let routerEventsSubject: Subject<any>;
  let mockTranslationService: any;
  let mockRaceConnectionService: any;
  let mockHelpService: any;
  let helpCurrentStepSubject: BehaviorSubject<any>;
  let mockChildWindowManagerService: any;
  let mockCustomWidgetService: any;
  let mockAudioService: any;

  beforeEach(async () => {
    localStorage.removeItem("ui_editor_expanders");

    const initialSettings = new Settings();
    initialSettings.uiEditorHelpShown = true;

    mockSettingsService = {
      getSettings: jasmine
        .createSpy("getSettings")
        .and.returnValue(initialSettings),
      saveSettings: jasmine.createSpy("saveSettings"),
    };

    mockFileSystem = jasmine.createSpyObj("FileSystemService", [
      "selectCustomFolder",
      "getCustomDirectoryHandle",
      "clearCustomFolder",
      "setCustomFolder",
      "selectCustomWidgetFolder",
      "getCustomWidgetDirectoryHandle",
      "clearCustomWidgetFolder",
      "setCustomWidgetFolder",
      "getServerCustomUiPath",
      "getServerCustomWidgetPath",
    ]);
    mockFileSystem.selectCustomFolder.and.resolveTo(true);
    mockFileSystem.getCustomDirectoryHandle.and.resolveTo(undefined);
    mockFileSystem.clearCustomFolder.and.resolveTo();
    mockFileSystem.setCustomFolder.and.resolveTo(true);
    mockFileSystem.selectCustomWidgetFolder.and.resolveTo(true);
    mockFileSystem.getCustomWidgetDirectoryHandle.and.resolveTo(undefined);
    mockFileSystem.clearCustomWidgetFolder.and.resolveTo();
    mockFileSystem.setCustomWidgetFolder.and.resolveTo(true);
    mockFileSystem.getServerCustomUiPath.and.returnValue(null);
    mockFileSystem.getServerCustomWidgetPath.and.returnValue(null);

    mockDataService = {
      downloadDefaultExportTemplate: jasmine
        .createSpy("downloadDefaultExportTemplate")
        .and.returnValue(of(new Blob(["test"]))),
      testExportXls: jasmine
        .createSpy("testExportXls")
        .and.returnValue(of(new Blob(["test-export"]))),
    };

    routerEventsSubject = new Subject<any>();
    mockRouter = {
      url: "/ui-editor",
      events: routerEventsSubject.asObservable(),
      navigate: jasmine.createSpy("navigate"),
      getCurrentNavigation: jasmine
        .createSpy("getCurrentNavigation")
        .and.returnValue(null),
    };

    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((k: string) => k),
      getTranslationsLoaded: jasmine
        .createSpy("getTranslationsLoaded")
        .and.returnValue(of(true)),
    };

    mockRaceConnectionService = {
      connect: jasmine.createSpy("connect"),
      disconnect: jasmine.createSpy("disconnect"),
    };

    helpCurrentStepSubject = new BehaviorSubject<any>(null);
    mockHelpService = {
      currentStep$: helpCurrentStepSubject.asObservable(),
      startGuide: jasmine.createSpy("startGuide"),
    };

    mockChildWindowManagerService = {
      isRacePreservingRoute: jasmine
        .createSpy("isRacePreservingRoute")
        .and.returnValue(false),
      closeAllWindows: jasmine.createSpy("closeAllWindows"),
    };

    mockCustomWidgetService = {
      getCustomWidgets: jasmine
        .createSpy("getCustomWidgets")
        .and.returnValue([{ id: "w1" }]),
      reloadCustomWidgets: jasmine
        .createSpy("reloadCustomWidgets")
        .and.resolveTo(),
      exportStarterWidgets: jasmine
        .createSpy("exportStarterWidgets")
        .and.resolveTo({
          success: true,
          count: 4,
          directory: "my_widgets",
        }),
    };

    mockAudioService = {
      getVoices: jasmine.createSpy("getVoices").and.returnValue([]),
      previewTTS: jasmine.createSpy("previewTTS"),
    };

    await TestBed.configureTestingModule({
      imports: [UIEditorComponent],
      providers: [
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: FileSystemService, useValue: mockFileSystem },
        { provide: DataService, useValue: mockDataService },
        { provide: Router, useValue: mockRouter },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: LoggerService,
          useValue: {
            info: jasmine.createSpy("info"),
            warn: jasmine.createSpy("warn"),
            error: jasmine.createSpy("error"),
            debug: jasmine.createSpy("debug"),
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({}),
            snapshot: { queryParamMap: new Map() },
          },
        },
        {
          provide: RaceConnectionService,
          useValue: mockRaceConnectionService,
        },
        { provide: HelpService, useValue: mockHelpService },
        {
          provide: ChildWindowManagerService,
          useValue: mockChildWindowManagerService,
        },
        { provide: CustomWidgetService, useValue: mockCustomWidgetService },
        { provide: AudioService, useValue: mockAudioService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(UIEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it("should create and load settings and directories", () => {
    expect(component).toBeTruthy();
    expect(component.isLoading).toBeFalse();
    expect(component.editingSettings).toBeDefined();
    expect(mockRaceConnectionService.connect).toHaveBeenCalled();
    expect(mockSettingsService.saveSettings).not.toHaveBeenCalled();
  });

  it("should render UI Layouts navigation card and navigate to /layout-editor", () => {
    const openBtn = fixture.nativeElement.querySelector(
      "#btn-open-layout-editor",
    ) as HTMLButtonElement;
    expect(openBtn).toBeTruthy();
    openBtn.click();
    expect(mockRouter.navigate).toHaveBeenCalledWith(["/layout-editor"], {
      queryParams: { returnUrl: "/ui-editor" },
    });
  });

  it("should render Custom UI Settings and Audio Settings sections", () => {
    expect(
      fixture.nativeElement.querySelector("#ui-config-section"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-custom-ui-dir"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-custom-widget-dir"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-export-template"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-page-transition"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#audio-settings-section"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-audio-master-volume"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-audio-urgent-ttl"),
    ).toBeTruthy();
    const urgentTtlLabel = fixture.nativeElement.querySelector(
      "#help-audio-urgent-ttl label",
    );
    expect(urgentTtlLabel?.textContent?.trim()).toBe(
      "UE_LABEL_URGENT_QUEUE_TIMEOUT",
    );
    expect(
      fixture.nativeElement.querySelector("#help-audio-callout-spacing"),
    ).toBeTruthy();
    expect(fixture.nativeElement.querySelector("#help-tts-voice")).toBeTruthy();
    expect(fixture.nativeElement.querySelector("#help-tts-rate")).toBeTruthy();
    expect(fixture.nativeElement.querySelector("#help-tts-pitch")).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-tts-volume"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector("#help-tts-preview"),
    ).toBeTruthy();
  });

  it("should define UE_LABEL_URGENT_QUEUE_TIMEOUT across all 7 languages", () => {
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
      expect(langData["UE_LABEL_URGENT_QUEUE_TIMEOUT"])
        .withContext(`Missing UE_LABEL_URGENT_QUEUE_TIMEOUT in ${lang}.json`)
        .toBeDefined();
      expect(langData["UE_LABEL_URGENT_QUEUE_TIMEOUT"].trim().length)
        .withContext(`Empty UE_LABEL_URGENT_QUEUE_TIMEOUT in ${lang}.json`)
        .toBeGreaterThan(0);
    }
  });

  describe("Directory management", () => {
    it("should handle directory selection and reset default", fakeAsync(() => {
      mockFileSystem.selectCustomFolder.and.resolveTo(true);
      mockFileSystem.getCustomDirectoryHandle.and.resolveTo({
        name: "my-custom-ui",
      });
      component.selectDirectory();
      tick();
      expect(component.customDirectoryName).toBe("my-custom-ui");

      mockFileSystem.clearCustomFolder.and.resolveTo();
      component.resetDefault();
      tick();
      expect(component.customDirectoryName).toBeNull();
    }));

    it("should handle custom widget directory selection, reset, and sample widget export", fakeAsync(() => {
      mockFileSystem.selectCustomWidgetFolder.and.resolveTo(true);
      mockFileSystem.getCustomWidgetDirectoryHandle.and.resolveTo({
        name: "my-widgets",
      });
      component.selectWidgetDirectory();
      tick();
      expect(component.customWidgetDirectoryName).toBe("my-widgets");
      expect(mockCustomWidgetService.reloadCustomWidgets).toHaveBeenCalled();

      component.updateSampleWidgets();
      tick();
      expect(mockCustomWidgetService.exportStarterWidgets).toHaveBeenCalled();
      expect(component.showSuccessModal).toBeTrue();
      expect(component.successModalTitle).toBe(
        "UE_UPDATE_SAMPLE_WIDGETS_SUCCESS_TITLE",
      );

      component.onSuccessModalAcknowledge();
      expect(component.showSuccessModal).toBeFalse();

      mockFileSystem.clearCustomWidgetFolder.and.resolveTo();
      component.resetWidgetDefault();
      tick();
      expect(component.customWidgetDirectoryName).toBeNull();
    }));

    it("should open, confirm, and cancel enter path modal", fakeAsync(() => {
      component.promptEnterPath("ui");
      expect(component.showEnterPathModal).toBeTrue();
      expect(component.enterPathType).toBe("ui");

      mockFileSystem.setCustomFolder.and.resolveTo(true);
      mockFileSystem.getCustomDirectoryHandle.and.resolveTo({
        name: "typed-ui",
      });
      component.confirmEnterPath("/path/to/ui");
      tick();
      expect(component.showEnterPathModal).toBeFalse();
      expect(component.customDirectoryName).toBe("typed-ui");

      component.promptEnterPath("widgets");
      component.cancelEnterPathModal();
      expect(component.showEnterPathModal).toBeFalse();
      expect(component.enterPathType).toBeNull();
    }));
  });

  describe("Excel export template and page transition", () => {
    it("should display custom template filename and allow clearing it", () => {
      component.editingSettings.customExportTemplateBase64 =
        "data:application/test;base64,ABC";
      component.editingSettings.customExportTemplateName = "my_template.xlsx";
      component.undoManager.initialize(component.editingSettings);
      mockSettingsService.saveSettings.calls.reset();
      fixture.detectChanges();

      const span = fixture.nativeElement.querySelector(
        "#help-export-template .directory-path",
      );
      expect(span.textContent.trim()).toBe("my_template.xlsx");

      component.clearCustomTemplate();
      expect(
        component.editingSettings.customExportTemplateBase64,
      ).toBeUndefined();
      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
    });

    it("should open template variables modal", () => {
      expect(component.showTemplateVariablesModal).toBeFalse();
      component.openTemplateVariablesModal();
      expect(component.showTemplateVariablesModal).toBeTrue();
    });

    it("should download default template when no custom template is set", () => {
      const origPicker = (window as any).showSaveFilePicker;
      (window as any).showSaveFilePicker = undefined;
      spyOn(HTMLAnchorElement.prototype, "click").and.stub();
      spyOn(window.URL, "createObjectURL").and.returnValue("blob:mock");
      spyOn(window.URL, "revokeObjectURL").and.stub();

      component.editingSettings.customExportTemplateBase64 = undefined;
      component.downloadTemplate();
      expect(mockDataService.downloadDefaultExportTemplate).toHaveBeenCalled();

      (window as any).showSaveFilePicker = origPicker;
    });

    it("should trigger test export with custom template", fakeAsync(() => {
      const origPicker = (window as any).showSaveFilePicker;
      (window as any).showSaveFilePicker = undefined;
      spyOn(HTMLAnchorElement.prototype, "click").and.stub();
      spyOn(window.URL, "createObjectURL").and.returnValue("blob:mock");
      spyOn(window.URL, "revokeObjectURL").and.stub();

      component.editingSettings.customExportTemplateBase64 = "custom-b64";
      component.testExport();
      tick();
      expect(mockDataService.testExportXls).toHaveBeenCalledWith("custom-b64");

      (window as any).showSaveFilePicker = origPicker;
    }));

    it("should update pageTransition and auto-save", () => {
      component.onPageTransitionChange("fade");
      expect(component.editingSettings.pageTransition).toBe("fade");
      expect(mockSettingsService.saveSettings).toHaveBeenCalledWith(
        jasmine.objectContaining({ pageTransition: "fade" }),
      );
    });
  });

  describe("Audio and TTS settings", () => {
    it("should update masterVolume, urgentQueueTtl, and calloutSpacing", () => {
      component.onMasterVolumeChange(75);
      component.onUrgentQueueTtlChange(3000);
      component.onCalloutSpacingChange(1000);

      expect(component.editingSettings.masterVolume).toBe(75);
      expect(component.editingSettings.urgentQueueTtl).toBe(3000);
      expect(component.editingSettings.calloutSpacing).toBe(1000);
      expect(mockSettingsService.saveSettings).toHaveBeenCalledTimes(3);
    });

    it("should update TTS settings and support undo/redo", () => {
      component.onTtsVoiceChange("Samantha");
      component.onTtsRateChange(1.5);
      component.onTtsPitchChange(1.2);
      component.onTtsVolumeChange(80);

      expect(component.editingSettings.ttsVoice).toBe("Samantha");
      expect(component.editingSettings.ttsRate).toBe(1.5);
      expect(component.editingSettings.ttsPitch).toBe(1.2);
      expect(component.editingSettings.ttsVolume).toBe(80);

      component.undo();
      expect(component.editingSettings.ttsVolume).toBe(100);
      component.redo();
      expect(component.editingSettings.ttsVolume).toBe(80);
    });

    it("should call audioService.previewTTS on testTtsVoice", () => {
      component.editingSettings.masterVolume = 85;
      component.editingSettings.ttsVoice = "Alex";
      component.editingSettings.ttsRate = 1.1;
      component.editingSettings.ttsPitch = 0.95;
      component.editingSettings.ttsVolume = 90;

      component.testTtsVoice();
      expect(mockAudioService.previewTTS).toHaveBeenCalledWith(
        "UE_TTS_SAMPLE_TEXT",
        "Alex",
        1.1,
        0.95,
        90,
        85,
      );
    });
  });

  describe("Expander persistence and Guided Help", () => {
    it("should toggle section and persist expander state to localStorage", () => {
      component.toggleSection("config");
      expect(component.sectionsExpanded["config"]).toBeFalse();
      const saved = JSON.parse(
        localStorage.getItem("ui_editor_expanders") || "{}",
      );
      expect(saved["config"]).toBeFalse();
    });

    it("should return all 4 help steps and expand sections on help step change", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(4);

      component.sectionsExpanded["config"] = false;
      component.sectionsExpanded["audioSettings"] = false;

      helpCurrentStepSubject.next(steps[2]);
      expect(component.sectionsExpanded["config"]).toBeTrue();

      helpCurrentStepSubject.next(steps[3]);
      expect(component.sectionsExpanded["audioSettings"]).toBeTrue();

      component.startHelp();
      expect(mockHelpService.startGuide).toHaveBeenCalled();
    });
  });

  describe("Navigation and lifecycle", () => {
    it("should navigate back using onBack", async () => {
      await component.onBack();
      expect(component.isNavigationApproved).toBeTrue();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"], {
        queryParams: {},
      });
    });

    it("should close child windows on destroy unless navigating to a race-preserving route", () => {
      routerEventsSubject.next(new NavigationStart(1, "/raceday-setup"));
      component.ngOnDestroy();
      expect(mockRaceConnectionService.disconnect).toHaveBeenCalled();
      expect(mockChildWindowManagerService.closeAllWindows).toHaveBeenCalled();
    });

    it("should not close child windows on destroy when navigating to a race-preserving route", () => {
      mockChildWindowManagerService.isRacePreservingRoute.and.returnValue(true);
      routerEventsSubject.next(new NavigationStart(1, "/default-raceday"));
      component.ngOnDestroy();
      expect(
        mockChildWindowManagerService.closeAllWindows,
      ).not.toHaveBeenCalled();
    });

    it("should handle discard confirmation when changes remain unsaved", async () => {
      spyOn(component, "hasChanges").and.returnValue(true);
      spyOn(component, "autoSaveState").and.rejectWith(new Error("fail"));

      const promise = component.confirmDiscard();
      await Promise.resolve();
      await Promise.resolve();
      expect(component.showDiscardConfirm).toBeTrue();

      component.onConfirmDiscard();
      const allowed = await promise;
      expect(allowed).toBeTrue();
    });
  });

  describe("Cards and the left menu", () => {
    it("shows the three groups in the left menu with their cards", () => {
      const groups = component.nav.groups.map(
        (g: any) => g.label ?? g.labelKey,
      );
      expect(groups.length).toBe(3);
      expect(component.nav.sectionIds()).toEqual([
        "ue-layouts-card",
        "ue-transition-card",
        "ue-folders-card",
        "ue-excel-card",
        "ue-sound-card",
        "ue-voice-card",
      ]);
      expect(fixture.nativeElement.querySelector("#ue-nav")).toBeTruthy();
    });

    it("opens a closed card picked in the menu and remembers it", () => {
      component.setSection("voice", false);
      expect(component.sectionsExpanded["voice"]).toBeFalse();
      spyOn(component.nav, "openSection");
      component.openCard("ue-voice-card");
      expect(component.sectionsExpanded["voice"]).toBeTrue();
      expect(component.nav.openSection).toHaveBeenCalledWith("ue-voice-card");
    });

    it("shows only the card and field the assistant wants to change", () => {
      component.setSection("voice", false);
      component.assistantHelper.context.startReview!([
        { path: "ttsRate", value: 0.9, reason: "Slower" },
      ]);
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      const shown = (sel: string) => {
        const e = fixture.nativeElement.querySelector(sel) as HTMLElement;
        return !!e && e.getClientRects().length > 0;
      };
      expect(shown("#help-tts-rate")).toBeTrue();
      expect(
        fixture.nativeElement.querySelector(
          "#help-tts-rate app-editor-diff-control",
        ),
      ).toBeTruthy();
      expect(shown("#help-tts-pitch")).toBeFalse();
      expect(shown("#ue-sound-card")).toBeFalse();
      expect(shown("#ui-config-section")).toBeFalse();
      expect(shown("#ue-menu-panel")).toBeFalse();
    });

    it("sums up each card in one line", () => {
      component.editingSettings.pageTransition = "fade";
      component.editingSettings.masterVolume = 80;
      component.editingSettings.ttsRate = 1.5;
      component.customDirectoryName = null;
      component.customWidgetDirectoryName = null;
      expect(component.transitionSummary).toBe("UE_TRANSITION_FADE");
      expect(component.foldersSummary).toBe("UE_FOLDERS_SUMMARY_NONE");
      expect(component.excelSummary).toBe("UE_TEMPLATE_DEFAULT");
      expect(component.soundSummary).toBe("UE_LABEL_MASTER_VOLUME 80%");
      expect(component.voiceSummary).toBe("UE_OPTION_TTS_VOICE_DEFAULT · 1.5x");

      component.customDirectoryName = "MyLook";
      component.customWidgetDirectoryName = "Widgets";
      expect(component.foldersSummary).toBe("MyLook · Widgets");
    });
  });
});
