import { firstValueFrom } from "rxjs";
import { AudioConfig } from "@app/models/driver";

import {
  areLayoutsEqual,
  cloneLayout,
  setLastEditedLayoutId,
} from "./layout-editor.helper";
import {
  parseLayoutConfig,
  syncPanelVisibilityToSettings,
} from "./layout-editor-actions.helper";

/**
 * Persists changes to the currently edited layout, updates cached settings/lists,
 * and transitions undo tracking and edit mode on manual saves.
 */
export async function handleSaveCurrentLayout(
  comp: any,
  isAutoSave = false,
): Promise<any> {
  if (!comp.editingLayout || comp.isSaving || comp.isAutoSaving) return;
  const sentLayout = cloneLayout(comp.editingLayout);
  if (isAutoSave) {
    comp.isAutoSaving = true;
  } else {
    comp.isSaving = true;
  }
  try {
    if (comp.racedayComp) {
      comp.editingSettings.layoutEditorMinimized =
        comp.racedayComp.isLayoutEditorMinimized ?? false;
      comp.editingSettings.layoutEditorPositionX =
        comp.racedayComp.layoutEditorPosition?.x ?? 0;
      comp.editingSettings.layoutEditorPositionY =
        comp.racedayComp.layoutEditorPosition?.y ?? 0;
    }
    syncPanelVisibilityToSettings(comp, comp.editingSettings);
    const saved = await firstValueFrom(
      comp.dataService.updateCustomUI(sentLayout.entity_id, sentLayout),
    );
    if (saved) {
      if (sentLayout.entity_id === "default_ui_layout_rc_ai") {
        comp.editingSettings.racedayLayout = parseLayoutConfig(sentLayout);
      } else if (sentLayout.entity_id === "practice_ui_layout_rc_ai") {
        comp.editingSettings.practiceRacedayLayout =
          parseLayoutConfig(sentLayout);
      }
      comp.settingsService.saveSettings(comp.editingSettings);
      comp.customUiService?.initialize();
      const index = comp.allLayouts.findIndex(
        (u: any) => u.entity_id === sentLayout.entity_id,
      );
      if (index >= 0) {
        comp.allLayouts[index] = cloneLayout(sentLayout);
      }
      if (comp.editingLayout?.entity_id === sentLayout.entity_id) {
        setLastEditedLayoutId(sentLayout.entity_id, comp.navigationService);
        comp.originalLayout = cloneLayout(sentLayout);
        if (areLayoutsEqual(comp.editingLayout, sentLayout)) {
          if (isAutoSave) {
            comp.undoManager.resetTracking(sentLayout);
          } else {
            comp.undoManager.initialize(sentLayout);
            comp.isEditMode = false;
          }
        }
      }
    }
    return saved;
  } catch (err) {
    comp.logger.error("Failed to save layout", err);
    if (!isAutoSave) {
      alert(comp.translationService.translate("UE_ERROR_SAVE_FAILED"));
    }
    throw err;
  } finally {
    if (isAutoSave) {
      comp.isAutoSaving = false;
    } else {
      comp.isSaving = false;
    }
    comp.cdr.markForCheck();
  }
}

/** Applies or removes a layout-level driver audio override and captures undo state. */
export function handleDriverAudioOverrideChange(
  comp: any,
  event: { key: string; config: AudioConfig | null },
): void {
  if (!comp.isEditMode || !comp.editingLayout) return;
  const nextOverrides: Record<string, AudioConfig> = {
    ...(comp.editingLayout.driver_audio_overrides || {}),
  };
  if (event.config) {
    nextOverrides[event.key] = event.config;
  } else {
    delete nextOverrides[event.key];
  }
  comp.editingLayout.driver_audio_overrides = nextOverrides;
  comp.captureState();
  comp.cdr.markForCheck();
}

/** Clears all layout-level driver audio overrides and captures undo state. */
export function handleResetDriverAudioOverrides(comp: any): void {
  if (!comp.isEditMode || !comp.editingLayout) return;
  comp.editingLayout.driver_audio_overrides = {};
  comp.captureState();
  comp.cdr.markForCheck();
}

/** Sets all layout-level driver audio overrides to "none" and captures undo state. */
export function handleSetAllDriverAudioOverridesToNone(
  comp: any,
  overrides: Record<string, AudioConfig>,
): void {
  if (!comp.isEditMode || !comp.editingLayout) return;
  comp.editingLayout.driver_audio_overrides = { ...overrides };
  comp.captureState();
  comp.cdr.markForCheck();
}
