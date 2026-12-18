import { Settings } from "@app/models/settings";

import {
  areUiEditorSettingsEqual,
  cloneUiEditorSettings,
  executeTestTtsVoice,
  handleCalloutSpacingChange,
  handleClearCustomTemplate,
  handleMasterVolumeChange,
  handlePageTransitionChange,
  handleTtsPitchChange,
  handleTtsRateChange,
  handleTtsVoiceChange,
  handleTtsVolumeChange,
  handleUrgentQueueTtlChange,
  initAvailableVoices,
  loadExpanderStateFromStorage,
  saveExpanderStateToStorage,
} from "./ui-editor-settings.helper";

describe("ui-editor-settings.helper", () => {
  beforeEach(() => {
    localStorage.removeItem("ui_editor_expanders");
  });

  it("should save and load expander state from localStorage", () => {
    const state = { customUIs: false, config: true, audioSettings: false };
    saveExpanderStateToStorage(state);

    const loaded = loadExpanderStateFromStorage({
      customUIs: true,
      config: true,
      audioSettings: true,
    });
    expect(loaded).toEqual(state);
  });

  it("should clone and compare settings including custom export template and audio fields", () => {
    const s1 = new Settings();
    s1.customExportTemplateBase64 = "data:application/test;base64,ABC";
    s1.customExportTemplateName = "custom.xlsx";
    s1.customExportTemplatePath = "/tmp/custom.xlsx";
    s1.pageTransition = "fade";
    s1.masterVolume = 80;
    s1.urgentQueueTtl = 3000;
    s1.calloutSpacing = 1000;
    s1.ttsVoice = "Alex";
    s1.ttsRate = 1.25;
    s1.ttsPitch = 0.9;
    s1.ttsVolume = 75;

    const cloned = cloneUiEditorSettings(s1);
    expect(cloned).not.toBe(s1);
    expect(areUiEditorSettingsEqual(s1, cloned)).toBeTrue();

    cloned.masterVolume = 50;
    expect(areUiEditorSettingsEqual(s1, cloned)).toBeFalse();
  });

  it("should consider undefined and empty string customExportTemplate fields equal", () => {
    const s1 = new Settings();
    s1.customExportTemplateBase64 = undefined;
    s1.customExportTemplateName = undefined;
    s1.customExportTemplatePath = undefined;

    const s2 = new Settings();
    s2.customExportTemplateBase64 = "";
    s2.customExportTemplateName = "";
    s2.customExportTemplatePath = "";

    expect(areUiEditorSettingsEqual(s1, s2)).toBeTrue();
  });

  it("should clear custom template fields and capture state", () => {
    const comp = {
      editingSettings: {
        customExportTemplateBase64: "abc",
        customExportTemplateName: "t.xlsx",
        customExportTemplatePath: "/t.xlsx",
      } as any,
      captureState: jasmine.createSpy("captureState"),
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
    };
    handleClearCustomTemplate(comp);
    expect(comp.editingSettings.customExportTemplateBase64).toBeUndefined();
    expect(comp.editingSettings.customExportTemplateName).toBeUndefined();
    expect(comp.editingSettings.customExportTemplatePath).toBeUndefined();
    expect(comp.captureState).toHaveBeenCalled();
    expect(comp.cdr.markForCheck).toHaveBeenCalled();
  });

  it("should update pageTransition and capture state", () => {
    const comp = {
      editingSettings: { pageTransition: "slide" } as any,
      captureState: jasmine.createSpy("captureState"),
    };
    handlePageTransitionChange(comp, "zoom");
    expect(comp.editingSettings.pageTransition).toBe("zoom");
    expect(comp.captureState).toHaveBeenCalled();
  });

  it("should update urgentQueueTtl and calloutSpacing and capture state", () => {
    const comp = {
      editingSettings: { urgentQueueTtl: 5000, calloutSpacing: 500 } as any,
      captureState: jasmine.createSpy("captureState"),
    };
    handleUrgentQueueTtlChange(comp, 3000);
    expect(comp.editingSettings.urgentQueueTtl).toBe(3000);
    handleCalloutSpacingChange(comp, 1000);
    expect(comp.editingSettings.calloutSpacing).toBe(1000);
    expect(comp.captureState).toHaveBeenCalledTimes(2);
  });

  it("should update masterVolume and TTS settings and capture state", () => {
    const comp = {
      editingSettings: {
        masterVolume: 100,
        ttsVoice: "",
        ttsRate: 1.0,
        ttsPitch: 1.0,
        ttsVolume: 100,
      } as any,
      captureState: jasmine.createSpy("captureState"),
    };
    handleMasterVolumeChange(comp, "65");
    expect(comp.editingSettings.masterVolume).toBe(65);
    handleTtsVoiceChange(comp, "Alex");
    expect(comp.editingSettings.ttsVoice).toBe("Alex");
    handleTtsRateChange(comp, "1.45");
    expect(comp.editingSettings.ttsRate).toBe(1.45);
    handleTtsPitchChange(comp, "1.15");
    expect(comp.editingSettings.ttsPitch).toBe(1.15);
    handleTtsVolumeChange(comp, "60");
    expect(comp.editingSettings.ttsVolume).toBe(60);
    expect(comp.captureState).toHaveBeenCalledTimes(5);
  });

  it("should initialize available voices and return cleanup handler", () => {
    const mockVoices = [
      { name: "Samantha", voiceURI: "Samantha", lang: "en-US" },
      { name: "Alex", voiceURI: "Alex", lang: "en-US" },
    ];
    const origSynth = window.speechSynthesis;
    const mockSynth = {
      getVoices: jasmine.createSpy("getVoices").and.returnValue(mockVoices),
      addEventListener: jasmine.createSpy("addEventListener"),
      removeEventListener: jasmine.createSpy("removeEventListener"),
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: mockSynth,
      configurable: true,
      writable: true,
    });

    const comp = {
      availableVoices: [] as any[],
      isDestroyed: false,
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
    };

    const cleanup = initAvailableVoices(comp);
    expect(comp.availableVoices.length).toBe(2);
    expect(comp.availableVoices[0].name).toBe("Alex");
    expect(comp.availableVoices[1].name).toBe("Samantha");
    expect(comp.cdr.markForCheck).toHaveBeenCalled();

    cleanup();
    expect(mockSynth.removeEventListener).toHaveBeenCalled();

    Object.defineProperty(window, "speechSynthesis", {
      value: origSynth,
      configurable: true,
      writable: true,
    });
  });

  it("should execute test TTS voice via audioService when available", () => {
    const comp = {
      translationService: {
        translate: jasmine
          .createSpy("translate")
          .and.returnValue("Sample text"),
      },
      editingSettings: {
        masterVolume: 80,
        ttsVoice: "Alex",
        ttsRate: 1.2,
        ttsPitch: 0.9,
        ttsVolume: 90,
      },
      audioService: {
        previewTTS: jasmine.createSpy("previewTTS"),
      },
    };

    executeTestTtsVoice(comp);
    expect(comp.audioService.previewTTS).toHaveBeenCalledWith(
      "Sample text",
      "Alex",
      1.2,
      0.9,
      90,
      80,
    );
  });
});
