import { Settings } from "@app/models/settings";
import { LoggerService } from "@app/services/logger.service";
import { deepCopy } from "@app/utils/clone.utils";

const EXPANDER_STORAGE_KEY = "ui_editor_expanders";

export function saveExpanderStateToStorage(
  sectionsExpanded: Record<string, boolean>,
  logger?: LoggerService,
): void {
  try {
    localStorage.setItem(
      EXPANDER_STORAGE_KEY,
      JSON.stringify(sectionsExpanded),
    );
  } catch (e) {
    logger?.error("Failed to save expander state to storage", e);
  }
}

export function loadExpanderStateFromStorage(
  currentExpanded: Record<string, boolean>,
): Record<string, boolean> {
  try {
    const saved = localStorage.getItem(EXPANDER_STORAGE_KEY);
    if (saved) {
      return {
        ...currentExpanded,
        ...JSON.parse(saved),
      };
    }
  } catch {
    // Ignore storage parse errors
  }
  return currentExpanded;
}

export function cloneUiEditorSettings(s: Settings): Settings {
  const clone = Object.assign(new Settings(), deepCopy(s));
  clone.pageTransition = s.pageTransition || "slide";
  clone.masterVolume = s.masterVolume ?? 100;
  clone.urgentQueueTtl = s.urgentQueueTtl ?? 5000;
  clone.calloutSpacing = s.calloutSpacing ?? 500;
  clone.ttsVoice = s.ttsVoice ?? "";
  clone.ttsRate = s.ttsRate ?? 1.0;
  clone.ttsPitch = s.ttsPitch ?? 1.0;
  clone.ttsVolume = s.ttsVolume ?? 100;
  clone.customExportTemplateBase64 = s.customExportTemplateBase64;
  clone.customExportTemplateName = s.customExportTemplateName;
  clone.customExportTemplatePath = s.customExportTemplatePath;
  return clone;
}

export function areUiEditorSettingsEqual(a: Settings, b: Settings): boolean {
  return (
    (a.pageTransition || "slide") === (b.pageTransition || "slide") &&
    (a.masterVolume ?? 100) === (b.masterVolume ?? 100) &&
    (a.urgentQueueTtl ?? 5000) === (b.urgentQueueTtl ?? 5000) &&
    (a.calloutSpacing ?? 500) === (b.calloutSpacing ?? 500) &&
    (a.ttsVoice ?? "") === (b.ttsVoice ?? "") &&
    (a.ttsRate ?? 1.0) === (b.ttsRate ?? 1.0) &&
    (a.ttsPitch ?? 1.0) === (b.ttsPitch ?? 1.0) &&
    (a.ttsVolume ?? 100) === (b.ttsVolume ?? 100) &&
    (a.customExportTemplateBase64 || "") ===
      (b.customExportTemplateBase64 || "") &&
    (a.customExportTemplateName || "") === (b.customExportTemplateName || "") &&
    (a.customExportTemplatePath || "") === (b.customExportTemplatePath || "")
  );
}

export function handleClearCustomTemplate(comp: any): void {
  if (comp.editingSettings) {
    delete comp.editingSettings.customExportTemplateBase64;
    delete comp.editingSettings.customExportTemplateName;
    delete comp.editingSettings.customExportTemplatePath;
    comp.captureState();
    comp.cdr.markForCheck();
  }
}

export function handlePageTransitionChange(
  comp: any,
  transition: string,
): void {
  if (comp.editingSettings) {
    comp.editingSettings.pageTransition = transition;
    comp.captureState();
  }
}

export function handleMasterVolumeChange(
  comp: any,
  volume: number | string,
): void {
  if (comp.editingSettings) {
    comp.editingSettings.masterVolume = Math.round(Number(volume));
    comp.captureState();
  }
}

export function handleUrgentQueueTtlChange(comp: any, ttl: number): void {
  if (comp.editingSettings) {
    comp.editingSettings.urgentQueueTtl = ttl;
    comp.captureState();
  }
}

export function handleCalloutSpacingChange(comp: any, spacing: number): void {
  if (comp.editingSettings) {
    comp.editingSettings.calloutSpacing = spacing;
    comp.captureState();
  }
}

export function handleTtsVoiceChange(comp: any, voice: string): void {
  if (comp.editingSettings) {
    comp.editingSettings.ttsVoice = voice;
    comp.captureState();
  }
}

export function handleTtsRateChange(comp: any, rate: number | string): void {
  if (comp.editingSettings) {
    comp.editingSettings.ttsRate = Math.round(Number(rate) * 100) / 100;
    comp.captureState();
  }
}

export function handleTtsPitchChange(comp: any, pitch: number | string): void {
  if (comp.editingSettings) {
    comp.editingSettings.ttsPitch = Math.round(Number(pitch) * 100) / 100;
    comp.captureState();
  }
}

export function handleTtsVolumeChange(
  comp: any,
  volume: number | string,
): void {
  if (comp.editingSettings) {
    comp.editingSettings.ttsVolume = Math.round(Number(volume));
    comp.captureState();
  }
}

export function initAvailableVoices(comp: any): () => void {
  if (
    typeof window !== "undefined" &&
    window.speechSynthesis &&
    typeof window.speechSynthesis.getVoices === "function"
  ) {
    const updateVoices = () => {
      try {
        const voices =
          comp.audioService?.getVoices() ||
          window.speechSynthesis.getVoices() ||
          [];
        comp.availableVoices = [...voices].sort((a, b) =>
          (a.name || "").localeCompare(b.name || ""),
        );
        if (!comp.isDestroyed) {
          comp.cdr.markForCheck();
        }
      } catch {
        // Ignored if getVoices fails
      }
    };
    updateVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
      return () => {
        window.speechSynthesis?.removeEventListener?.(
          "voiceschanged",
          updateVoices,
        );
      };
    }
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
      return () => {
        if (window.speechSynthesis) {
          window.speechSynthesis.onvoiceschanged = null;
        }
      };
    }
  }
  return () => {};
}

export function executeTestTtsVoice(comp: any): void {
  const text = comp.translationService.translate("UE_TTS_SAMPLE_TEXT");
  const voice = comp.editingSettings?.ttsVoice;
  const rate = comp.editingSettings?.ttsRate ?? 1.0;
  const pitch = comp.editingSettings?.ttsPitch ?? 1.0;
  const volume = comp.editingSettings?.ttsVolume ?? 100;
  const masterVolume = comp.editingSettings?.masterVolume ?? 100;

  if (comp.audioService) {
    comp.audioService.previewTTS(
      text,
      voice,
      rate,
      pitch,
      volume,
      masterVolume,
    );
  } else if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice && typeof window.speechSynthesis.getVoices === "function") {
      try {
        const voices = window.speechSynthesis.getVoices() || [];
        const trimmed = voice.trim().toLowerCase();
        const match = voices.find(
          (v: any) =>
            v.name === voice ||
            v.voiceURI === voice ||
            (v.name && v.name.trim().toLowerCase() === trimmed) ||
            (v.voiceURI && v.voiceURI.trim().toLowerCase() === trimmed),
        );
        if (match) {
          try {
            utterance.voice = match;
          } catch {
            // Ignored if voice conversion fails
          }
        }
      } catch {
        // Ignored
      }
    }
    utterance.rate = rate;
    utterance.pitch = pitch;
    const masterVol = Math.max(0, Math.min(1, masterVolume / 100));
    const ttsVol = Math.max(0, Math.min(1, volume / 100));
    utterance.volume = masterVol * ttsVol;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.speak(utterance);
  }
}
