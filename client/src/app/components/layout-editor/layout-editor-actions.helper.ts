import { firstValueFrom } from "rxjs";
import { LaneGridAnimationHelper } from "@app/components/raceday/utils/lane-grid-animation.helper";
import { LaneGridRepairHelper } from "@app/components/raceday/utils/lane-grid-repair.helper";
import { LaneReplicationOptions } from "@app/components/raceday/utils/lane-replication.helper";
import { LaneViewMigrationHelper } from "@app/components/raceday/utils/lane-view-migration.helper";
import {
  handleBringGridToFront,
  handleDeleteGrid,
  handleDetachGrid,
  handleEditGridTemplate,
  handleReMirrorGrid,
  handleUpdateGridBounds,
} from "@app/components/ui-editor/ui-editor-grid.helper";
import {
  buildLayoutExport,
  downloadJsonFile,
  exportMigrationDiagnostics,
  formatImportErrorMessage,
  parseLayoutImportDetailed,
  preMigrationLayoutCache,
  restorePreMigrationLayout,
  upgradePreservedHeatViewLayout,
} from "@app/components/ui-editor/ui-editor-io.helper";
import {
  applyClearLayout,
  applyResetLayout,
} from "@app/components/ui-editor/ui-editor-layout-actions.helper";
import {
  applyLayoutAspectRatioChange,
  applyLayoutScaleModeChange,
  AspectRatioOption,
  getDefaultAspectRatioOptions,
  getEditableCanvasHeight,
  getEffectiveCanvasHeight,
  getLayoutAspectRatio as getResolutionLayoutAspectRatio,
  getLayoutAspectRatioOptions as getResolutionLayoutAspectRatioOptions,
  getLayoutScaleMode as getResolutionLayoutScaleMode,
  getLayoutZoomHelper,
  loadLayoutZoomFromStorage,
  saveLayoutZoomToStorage,
  setLayoutZoomHelper,
} from "@app/components/ui-editor/ui-editor-resolution.helper";
import {
  applyWidgetDefaultSettings,
  computeWidgetDisplayName,
  findDefaultWidgetId,
  handleNudgeSelectedWidget,
  handleRemoveSelectedWidget,
  handleReplicateLanes,
  handleWidgetInspectorChange as helperHandleWidgetInspectorChange,
  handleWidgetSelection,
  handleWidgetXChange,
  handleWidgetYChange,
  isWidgetHeightAutoCalculated as helperIsWidgetHeightAutoCalculated,
  isWidgetWidthAutoCalculated as helperIsWidgetWidthAutoCalculated,
} from "@app/components/ui-editor/ui-editor-widget.helper";
import { CustomUI } from "@app/models/custom-ui";
import { LayoutConfig, LayoutScaleMode, Settings } from "@app/models/settings";
import { TranslationService } from "@app/services/translation.service";
import { deepCopy } from "@app/utils/clone.utils";
import { getNextSelectionAfterDelete } from "@app/utils/editor-utils";
import { migrateLegacyResultsLayout } from "@app/utils/legacy-layout-migration.utils";

import {
  buildDuplicateLayoutTemplate,
  buildImportedLayoutTemplate,
  buildNewLayoutTemplate,
  clearLastEditedLayoutId,
  clearLastEditedWidgetForLayout,
  getLastEditedWidgetForLayout,
  isGridElement,
  resolveTemplateSource,
} from "./layout-editor.helper";

export function parseLayoutConfig(
  ui: CustomUI | null | undefined,
): LayoutConfig {
  if (!ui || !ui.layoutJson) {
    return deepCopy(Settings.DEFAULT_LAYOUT);
  }
  try {
    return migrateLegacyResultsLayout(JSON.parse(ui.layoutJson));
  } catch {
    return deepCopy(Settings.DEFAULT_LAYOUT);
  }
}

export function saveLayoutConfig(ui: CustomUI, layout: LayoutConfig): void {
  ui.layoutJson = JSON.stringify(layout);
}

export function readJsonFile(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function getLayoutZoom(
  ui: CustomUI,
  zoomMap: Map<string, number>,
): number {
  return getLayoutZoomHelper(zoomMap, ui.entity_id);
}

export function getFitZoom(ui?: CustomUI, comp?: any): number {
  if (!ui) return 100;
  const baseW = getLayoutBaseWidth(ui);
  const baseH = getLayoutBaseHeight(ui);
  const availW = getAvailableWidth(comp);
  const availH = getAvailableHeight();
  const scaleX = availW / baseW;
  const scaleY = availH / baseH;
  const fitZoom = (scaleY / scaleX) * 100;
  return Math.max(10, Math.min(100, Math.round(fitZoom)));
}

export function getMinLayoutZoom(ui?: CustomUI, comp?: any): number {
  if (!ui) return 10;
  const fitZoom = getFitZoom(ui, comp);
  const minStep = Math.floor((fitZoom - 2) / 5) * 5;
  return Math.max(10, Math.min(25, minStep));
}

export function setZoomInput(
  event: Event,
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp: any,
): void {
  const target = event.target as HTMLInputElement;
  const val = parseInt(target.value, 10);
  const minZoom = getMinLayoutZoom(ui, comp);
  if (!isNaN(val)) {
    const clamped = Math.min(500, Math.max(minZoom, val));
    setLayoutZoomHelper(zoomMap, ui.entity_id, clamped, comp.logger, minZoom);
    comp.cdr?.markForCheck();
  }
}

export function stepZoom(
  delta: number,
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp: any,
): void {
  const current = getLayoutZoom(ui, zoomMap);
  const minZoom = getMinLayoutZoom(ui, comp);
  const next = Math.min(500, Math.max(minZoom, current + delta));
  setLayoutZoomHelper(zoomMap, ui.entity_id, next, comp.logger, minZoom);
  comp.cdr?.markForCheck();
}

export function resetLayoutZoom(
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp: any,
): void {
  const current = getLayoutZoom(ui, zoomMap);
  const fit = getFitZoom(ui, comp);
  const minZoom = getMinLayoutZoom(ui, comp);
  const target = current === 100 ? fit : 100;
  setLayoutZoomHelper(zoomMap, ui.entity_id, target, comp.logger, minZoom);
  comp.cdr?.markForCheck();
}

export function getLayoutAspectRatio(ui: CustomUI): string {
  const layout = parseLayoutConfig(ui);
  return getResolutionLayoutAspectRatio(layout);
}

export function setLayoutAspectRatio(
  ratio: string,
  ui: CustomUI,
  comp: any,
): void {
  const layout = parseLayoutConfig(ui);
  applyLayoutAspectRatioChange(
    ratio,
    getLayoutAspectRatioOptions(ui),
    layout,
    ui,
    comp.editingSettings,
  );
  saveLayoutConfig(ui, layout);
  comp.captureState?.();
  comp.cdr?.markForCheck();
}

export function getLayoutAspectRatioOptions(ui: CustomUI): AspectRatioOption[] {
  const layout = parseLayoutConfig(ui);
  return getResolutionLayoutAspectRatioOptions(
    getDefaultAspectRatioOptions(),
    layout,
  );
}

export function getLayoutScaleMode(ui: CustomUI): LayoutScaleMode {
  const layout = parseLayoutConfig(ui);
  return getResolutionLayoutScaleMode(layout);
}

export function setLayoutScaleMode(
  mode: LayoutScaleMode,
  ui: CustomUI,
  comp: any,
): void {
  const layout = parseLayoutConfig(ui);
  applyLayoutScaleModeChange(mode, layout, ui, comp.editingSettings);
  saveLayoutConfig(ui, layout);
  comp.captureState?.();
  comp.cdr?.markForCheck();
}

export function getLayoutBaseWidth(ui: CustomUI): number {
  return parseLayoutConfig(ui)?.baseWidth || 1920;
}

export function getLayoutBaseHeight(ui: CustomUI): number {
  return parseLayoutConfig(ui)?.baseHeight || 1080;
}

export function getPreviewCanvasHeight(ui: CustomUI): number {
  const layout = parseLayoutConfig(ui);
  return layout ? getEffectiveCanvasHeight(layout) : getLayoutBaseHeight(ui);
}

export function getLayoutEditableHeight(
  ui: CustomUI,
  minRequiredHeight = 0,
): number {
  const layout = parseLayoutConfig(ui);
  return layout
    ? getEditableCanvasHeight(layout, minRequiredHeight)
    : getLayoutBaseHeight(ui);
}

export function getAvailableWidth(comp?: any): number {
  const winW = typeof window !== "undefined" ? window.innerWidth : 1920;
  const hasInspector = !!(
    comp?.isEditMode &&
    comp?.isWidgetConfigVisible !== false &&
    (comp?.editingLayout || comp?.currentSelectedWidget)
  );
  const inspectorWidth = hasInspector ? 370 : 0;
  return Math.max(winW - 48 - inspectorWidth - 28, 400);
}

export function getAvailableHeight(): number {
  const viewportMaxH = getCanvasViewportMaxHeight();
  return Math.max(viewportMaxH - 24, 300);
}

export function getPreviewContainerWidth(
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp?: any,
): number {
  const baseW = getLayoutBaseWidth(ui);
  const scale = getPreviewScaleNumber(ui, zoomMap, comp);
  return baseW * scale;
}

export function getPreviewContainerHeight(
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp?: any,
): number {
  const layout = parseLayoutConfig(ui);
  const contentH = layout
    ? getEffectiveCanvasHeight(layout)
    : getLayoutBaseHeight(ui);
  const scale = getPreviewScaleNumber(ui, zoomMap, comp);
  return contentH * scale;
}

export function getPreviewScale(
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp?: any,
): string {
  const num = getPreviewScaleNumber(ui, zoomMap, comp);
  return `scale(${num})`;
}

export function getPreviewScaleNumber(
  ui: CustomUI,
  zoomMap: Map<string, number>,
  comp?: any,
): number {
  const baseW = getLayoutBaseWidth(ui);
  const availableWidth = getAvailableWidth(comp);
  const baseScale = availableWidth / baseW;
  const zoom = getLayoutZoom(ui, zoomMap);
  return baseScale * (zoom / 100);
}

export function getCanvasViewportMaxHeight(): number {
  const windowH = typeof window !== "undefined" ? window.innerHeight : 900;
  return Math.max(windowH - 140, 500);
}

export function getInspectorHeight(
  _ui?: CustomUI,
  _zoomMap?: Map<string, number>,
  _comp?: any,
): number {
  return getCanvasViewportMaxHeight();
}

export function isCountdownPreviewActive(
  ui: CustomUI,
  map: { [id: string]: boolean },
): boolean {
  return !!map[ui.entity_id];
}

export function toggleCountdownPreview(
  ui: CustomUI,
  map: { [id: string]: boolean },
  comp: any,
): void {
  map[ui.entity_id] = !map[ui.entity_id];
  comp.cdr?.markForCheck();
}

export function restorePanelVisibilitySettings(comp: any): void {
  const settings = comp.editingSettings || new Settings();
  comp.isWidgetLibraryVisible =
    settings.layoutEditorWidgetLibraryVisible ?? true;
  comp.isWidgetConfigVisible = settings.layoutEditorWidgetConfigVisible ?? true;
  comp.countdownPreviewState = {
    ...(settings.layoutEditorCountdownPreview || {}),
  };
}

export function syncPanelVisibilityToSettings(
  comp: any,
  target: Settings,
): void {
  target.layoutEditorWidgetLibraryVisible = comp.isWidgetLibraryVisible;
  target.layoutEditorWidgetConfigVisible = comp.isWidgetConfigVisible;
  target.layoutEditorCountdownPreview = {
    ...(comp.countdownPreviewState || {}),
  };
}

export function savePanelVisibilitySettings(comp: any): void {
  if (comp.editingSettings) {
    syncPanelVisibilityToSettings(comp, comp.editingSettings);
  }
  const settings = comp.settingsService?.getSettings?.() || new Settings();
  syncPanelVisibilityToSettings(comp, settings);
  comp.settingsService?.saveSettings?.(settings);
}

export function restoreLastOrDefaultWidgetSelection(comp: any): void {
  if (!comp.editingLayout) return;
  const parsed = parseLayoutConfig(comp.editingLayout);
  const savedState = getLastEditedWidgetForLayout(
    comp.editingLayout.entity_id,
    comp.navigationService,
  );
  const savedWidget = savedState?.widgetId
    ? parsed?.widgets?.find((w: any) => w.id === savedState.widgetId)
    : null;

  if (savedWidget) {
    comp.selectedWidgetId = savedWidget.id;
    comp.selectedWidgetTab = isGridElement(savedWidget)
      ? savedState?.tab || "widget"
      : null;
  } else if (!comp.selectedWidgetId) {
    comp.selectedWidgetId =
      findDefaultWidgetId(parsed) || parsed?.widgets?.[0]?.id || null;
    const defaultWidget = parsed?.widgets?.find(
      (w: any) => w.id === comp.selectedWidgetId,
    );
    comp.selectedWidgetTab = isGridElement(defaultWidget) ? "widget" : null;
  }
}

export function getLayoutWidgets(ui: CustomUI): any[] {
  const layout = parseLayoutConfig(ui);
  return layout.widgets || [];
}

export function getSelectedWidgetId(
  ui: CustomUI,
  currentSelectedWidget: any,
): string {
  if (currentSelectedWidget?.id) return currentSelectedWidget.id;
  const widgets = getLayoutWidgets(ui);
  return widgets.length > 0 ? widgets[0].id : "";
}

export function onWidgetDropdownSelect(
  widgetId: string,
  ui: CustomUI,
  comp: any,
): void {
  comp.selectedWidgetId = widgetId || null;
  comp.selectionToken = (comp.selectionToken || 0) + 1;
  comp.cdr?.markForCheck();
}

export function onWidgetSelected(widget: any, comp: any): void {
  handleWidgetSelection(comp, widget);
}

export function removeSelectedWidget(ui: CustomUI, comp: any): void {
  handleRemoveSelectedWidget(comp, ui);
  const layout = parseLayoutConfig(ui);
  comp.syncRacedayPreview?.(layout);
}

export function onWidgetXChange(
  newX: any,
  widget: any,
  ui: CustomUI,
  comp: any,
): void {
  handleWidgetXChange(comp, newX, widget, ui);
}

export function onWidgetYChange(
  newY: any,
  widget: any,
  ui: CustomUI,
  comp: any,
): void {
  handleWidgetYChange(comp, newY, widget, ui);
}

export function onWidgetWidthChange(
  newW: any,
  widget: any,
  ui: CustomUI,
  comp: any,
): void {
  const layout = parseLayoutConfig(ui);
  const target = (layout.widgets || []).find((w: any) => w.id === widget.id);
  if (target) {
    const rawVal =
      newW && typeof newW === "object" && "target" in newW
        ? newW.target.value
        : newW;
    const baseWidth = comp.getLayoutBaseWidth?.(ui) || layout.baseWidth || 1920;
    const num = Number(rawVal);
    const val =
      rawVal === "" || rawVal === null || rawVal === undefined
        ? target.width || 50
        : Math.max(
            50,
            Math.min(
              baseWidth,
              isNaN(num) ? target.width || 50 : Math.round(num),
            ),
          );
    if (newW && typeof newW === "object" && "target" in newW && newW.target) {
      newW.target.value = String(val);
    }
    const hasChanged = target.width !== val;
    target.width = val;
    if (widget) widget.width = val;
    if (hasChanged) {
      saveLayoutConfig(ui, layout);
      comp.syncRacedayPreview?.(layout);
      comp.captureState?.();
    }
    comp.cdr?.markForCheck();
  }
}

export function onWidgetHeightChange(
  newH: any,
  widget: any,
  ui: CustomUI,
  comp: any,
): void {
  const layout = parseLayoutConfig(ui);
  const target = (layout.widgets || []).find((w: any) => w.id === widget.id);
  if (target) {
    const rawVal =
      newH && typeof newH === "object" && "target" in newH
        ? newH.target.value
        : newH;
    const baseHeight =
      comp.getLayoutEditableHeight?.(
        ui,
        (target.y || 0) + (target.height || 0),
      ) ??
      getEditableCanvasHeight(layout, (target.y || 0) + (target.height || 0));
    const num = Number(rawVal);
    const val =
      rawVal === "" || rawVal === null || rawVal === undefined
        ? target.height || 20
        : Math.max(
            20,
            Math.min(
              baseHeight,
              isNaN(num) ? target.height || 20 : Math.round(num),
            ),
          );
    if (newH && typeof newH === "object" && "target" in newH && newH.target) {
      newH.target.value = String(val);
    }
    const hasChanged = target.height !== val;
    target.height = val;
    if (widget) widget.height = val;
    if (hasChanged) {
      saveLayoutConfig(ui, layout);
      comp.syncRacedayPreview?.(layout);
      comp.captureState?.();
    }
    comp.cdr?.markForCheck();
  }
}

export function onWidgetScaleModeChange(
  newMode: "auto" | "fixed" | "",
  widget: any,
  ui: CustomUI,
  comp: any,
): void {
  if (!widget) return;
  const targetWidget = { ...widget, scaleMode: newMode };
  if (newMode !== "auto") {
    applyWidgetDefaultSettings(targetWidget);
  }
  helperHandleWidgetInspectorChange(comp, targetWidget, ui);
}

export function onWidgetInspectorChange(
  widget: any,
  ui: CustomUI,
  comp: any,
  debounceCapture = false,
): void {
  helperHandleWidgetInspectorChange(comp, widget, ui, debounceCapture);
}

export function nudgeSelectedWidget(
  dx: number,
  dy: number,
  ui: CustomUI,
  comp: any,
): void {
  handleNudgeSelectedWidget(comp, dx, dy, ui);
}

export function onReplicateLanes(
  options:
    | Omit<LaneReplicationOptions, "baseWidth" | "baseHeight">
    | LaneReplicationOptions,
  ui: CustomUI,
  comp: any,
): void {
  handleReplicateLanes(comp, options, ui);
}

export function isWidgetWidthAutoCalculated(widget: any): boolean {
  return helperIsWidgetWidthAutoCalculated(widget);
}

export function isWidgetHeightAutoCalculated(widget: any): boolean {
  return helperIsWidgetHeightAutoCalculated(widget);
}

export function isCustomWidget(widgetType: string | undefined): boolean {
  return widgetType?.startsWith("custom:") ?? false;
}

export function getWidgetDisplayName(
  widget: any,
  translationService: any,
  availableColumns?: { key: string; label: string }[],
): string {
  return computeWidgetDisplayName(widget, translationService, availableColumns);
}

export function getWidgetTypeLabelKey(widgetType: string): string {
  if (!widgetType) return "";
  return "UE_WIDGET_TYPE_" + widgetType.toUpperCase().replace(/-/g, "_");
}

export function onAnchorSelected(
  event: { widgetId: string; anchor: string | null } | string,
  comp: any,
): void {
  if (typeof event === "string") {
    comp.selectedAnchor = event;
  } else if (event) {
    if (comp.selectedWidgetId !== event.widgetId) {
      comp.onWidgetSelected?.(event.widgetId);
    }
    comp.selectedAnchor = event.anchor;
  }
  comp.cdr?.markForCheck();
}

export function onLayoutChanged(
  updatedLayout: LayoutConfig,
  ui: CustomUI,
  comp: any,
): void {
  saveLayoutConfig(ui, updatedLayout);
  comp.captureState?.();
  comp.cdr?.markForCheck();
}

export function resetLayout(
  ui: CustomUI,
  editingSettings: Settings,
  comp: any,
): void {
  const layout = applyResetLayout(ui, editingSettings)?.defaultLayout;
  if (layout) {
    saveLayoutConfig(ui, layout);
    comp.syncRacedayPreview?.(layout);
  }
  comp.selectedWidgetId = null;
  comp.activeGridSession = null;
  LaneGridAnimationHelper.reset();
  comp.selectedAnchor = null;
  comp.currentSelectedWidget = null;
  comp.captureState?.();
  comp.cdr?.markForCheck();
}

export function clearLayout(
  ui: CustomUI,
  editingSettings: Settings,
  comp: any,
): void {
  const layout = applyClearLayout(ui, editingSettings);
  saveLayoutConfig(ui, layout);
  comp.selectedWidgetId = null;
  comp.activeGridSession = null;
  comp.selectedAnchor = null;
  comp.currentSelectedWidget = null;
  comp.syncRacedayPreview?.(layout);
  comp.captureState?.();
  comp.cdr?.markForCheck();
}

function showImportError(
  comp: any,
  errorKey: string,
  reasonKey?: string,
  errorDetail?: string,
): void {
  const msg = formatImportErrorMessage(
    comp?.translationService,
    errorKey,
    reasonKey,
    errorDetail,
  );
  if (comp && "showImportErrorModal" in comp) {
    comp.importErrorTitle = "UE_ERROR_IMPORT_TITLE";
    comp.importErrorMessage = msg;
    comp.importErrorParams = {};
    comp.showImportErrorModal = true;
    comp.cdr?.markForCheck?.();
  } else {
    alert(msg);
  }
}

export async function onImportLayout(
  event: Event,
  _ui: CustomUI | null,
  _editingSettings: Settings,
  comp: any,
): Promise<void> {
  if (comp?.isEditMode || comp?.isSaving) return;
  const input = event.target as HTMLInputElement;
  if (!input.files || input.files.length === 0) return;
  const file = input.files[0];
  try {
    let rawJson: string;
    try {
      rawJson = await readJsonFile(file);
    } catch (readErr: any) {
      comp.logger?.error("Failed to read layout file", readErr);
      showImportError(
        comp,
        "UE_ERROR_IMPORT_READ_FAILED",
        undefined,
        readErr?.message,
      );
      return;
    }

    const result = parseLayoutImportDetailed(rawJson, false);
    if (!result.success || !result.data) {
      showImportError(
        comp,
        result.errorKey || "UE_ERROR_IMPORT_FAILED",
        result.reasonKey,
        result.errorDetail,
      );
      return;
    }

    const rawObj = JSON.parse(rawJson.trim().replace(/^\uFEFF/, ""));
    const fallbackName =
      comp.translationService?.translate?.("UE_DEFAULT_CUSTOM_UI_NAME") ||
      "New UI Layout";
    const template = buildImportedLayoutTemplate(
      rawObj,
      result.data,
      file.name,
      comp.allLayouts || [],
      fallbackName,
    );

    comp.isSaving = true;
    const created: CustomUI = await firstValueFrom(
      comp.dataService.createCustomUI(template),
    );
    if (created) {
      comp.customUiService?.initialize();
      comp.allLayouts = [...(comp.allLayouts || []), created];
      comp.isEditMode = false;
      comp.selectLayoutById(created.entity_id);
    }
  } catch (err: any) {
    comp.logger?.error("Failed to import layout", err);
    showImportError(comp, "UE_ERROR_IMPORT_FAILED", undefined, err?.message);
  } finally {
    comp.isSaving = false;
    input.value = "";
    comp.cdr?.markForCheck();
  }
}

export function exportLayout(ui: CustomUI): void {
  const { layoutExport, fileName: defaultFileName } = buildLayoutExport(ui);
  const fileName = `${(ui.name || "layout").replace(/[^a-z0-9_-]/gi, "_")}_layout.json`;
  downloadJsonFile(layoutExport, fileName || defaultFileName);
}

export function hasStackedColumns(
  ui: CustomUI,
  availableColumns: any[],
): boolean {
  if (!ui) return false;
  const layout = parseLayoutConfig(ui);
  return LaneGridRepairHelper.detectStackedColumns(layout, availableColumns)
    .hasIssues;
}

export function getStackedColumnsBannerDesc(
  ui: CustomUI,
  translationService: TranslationService,
  availableColumns: any[],
): string {
  const layout = parseLayoutConfig(ui);
  const result = LaneGridRepairHelper.detectStackedColumns(
    layout,
    availableColumns,
  );
  if (result.totalDuplicatesCount === 1) {
    return (
      translationService?.translate("UE_STACKED_COLUMNS_BANNER_DESC_ONE") ||
      "This layout contains 1 duplicate or overlapping column."
    );
  }
  return (
    translationService?.translate("UE_STACKED_COLUMNS_BANNER_DESC") ||
    "This layout contains duplicate or overlapping columns."
  );
}

export function quickFixStackedColumns(ui: CustomUI, comp: any): void {
  const layout = parseLayoutConfig(ui);
  const repaired = LaneGridRepairHelper.repairStackedColumns(
    layout,
    comp.availableColumns,
  );
  saveLayoutConfig(ui, repaired.layout);
  comp.captureState?.();
  comp.cdr?.markForCheck();
}

export function isMigratedLayout(ui: CustomUI): boolean {
  if (!ui?.entity_id) return false;
  return preMigrationLayoutCache.has(ui.entity_id);
}

export function canUpgradeLegacyHeatView(ui: CustomUI): boolean {
  if (!ui?.entity_id) return false;
  const layout = parseLayoutConfig(ui);
  return LaneViewMigrationHelper.canUpgradeLegacyHeatView(layout, ui?.name);
}

export async function handleStartNewLayout(
  comp: any,
  templateId?: string,
): Promise<void> {
  comp.isSaving = true;
  try {
    const templateSource = resolveTemplateSource(templateId, comp.allLayouts);
    const labelKey = "UE_DEFAULT_CUSTOM_UI_NAME";
    const template = buildNewLayoutTemplate(
      comp.translationService.translate(labelKey) || "New UI Layout",
      comp.allLayouts,
      templateSource,
    );
    const created: CustomUI = await firstValueFrom(
      comp.dataService.createCustomUI(template),
    );
    if (created) {
      comp.customUiService?.initialize();
      comp.allLayouts.push(created);
      comp.selectLayoutById(created.entity_id);
      comp.isEditMode = true;
    }
  } catch (err) {
    comp.logger.error("Failed to create layout", err);
  } finally {
    comp.isSaving = false;
    comp.cdr?.markForCheck();
  }
}

export async function handleDuplicateCurrentLayout(comp: any): Promise<void> {
  if (!comp.editingLayout) return;
  comp.isSaving = true;
  try {
    const template = buildDuplicateLayoutTemplate(
      comp.editingLayout,
      comp.allLayouts,
    );
    const created: CustomUI = await firstValueFrom(
      comp.dataService.createCustomUI(template),
    );
    if (created) {
      comp.customUiService?.initialize();
      comp.allLayouts.push(created);
      comp.selectLayoutById(created.entity_id);
      comp.isEditMode = true;
    }
  } catch (err) {
    comp.logger.error("Failed to duplicate layout", err);
  } finally {
    comp.isSaving = false;
    comp.cdr.markForCheck();
  }
}

export async function handleDeleteCurrentLayout(comp: any): Promise<void> {
  if (!comp.editingLayout) return;
  const idToDelete = comp.editingLayout.entity_id;
  comp.showDeleteConfirm = false;
  comp.isSaving = true;
  clearLastEditedWidgetForLayout(idToDelete, comp.navigationService);
  try {
    await firstValueFrom(comp.dataService.deleteCustomUI(idToDelete));
    if (
      comp.countdownPreviewState &&
      idToDelete in comp.countdownPreviewState
    ) {
      delete comp.countdownPreviewState[idToDelete];
      comp.savePanelVisibilitySettings?.();
    }
    comp.customUiService?.initialize();
    const next = getNextSelectionAfterDelete(comp.allLayouts, idToDelete);
    comp.allLayouts = comp.allLayouts.filter(
      (u: any) => u.entity_id !== idToDelete,
    );
    comp.isEditMode = false;
    if (next) {
      comp.selectLayoutById(next.entity_id);
    } else {
      clearLastEditedLayoutId(comp.navigationService);
    }
  } catch (err) {
    comp.logger.error("Failed to delete layout", err);
  } finally {
    comp.isSaving = false;
    comp.cdr.markForCheck();
  }
}

export function handleOpenReviewStackedColumnsModal(comp: any): void {
  if (comp.editingLayout) {
    const layout = parseLayoutConfig(comp.editingLayout);
    const res = LaneGridRepairHelper.detectStackedColumns(
      layout,
      comp.availableColumns,
    );
    comp.detectedStackedIssues = res.issues || [];
  }
  comp.showReviewStackedColumnsModal = true;
}

export function handleRestorePreMigrationBackup(comp: any): void {
  if (comp.editingLayout) {
    const res = restorePreMigrationLayout(comp.editingLayout, comp.allLayouts);
    if (res.restored) {
      const parsed = parseLayoutConfig(comp.editingLayout);
      comp.syncRacedayPreview?.(parsed);
      comp.captureState?.();
      comp.cdr?.markForCheck();
    }
  }
}

export function handleUpgradeLegacyHeatView(comp: any): void {
  if (comp.editingLayout) {
    const isPractice =
      comp.editingLayout.entity_id === "practice_ui_layout_rc_ai" ||
      comp.editingLayout.name?.toLowerCase().includes("practice");
    const res = upgradePreservedHeatViewLayout(comp.editingLayout, isPractice);
    if (res.upgraded && res.layout) {
      const parsed = parseLayoutConfig(comp.editingLayout);
      comp.syncRacedayPreview?.(parsed);
      comp.captureState?.();
      comp.cdr?.markForCheck();
    }
  }
}

export {
  exportMigrationDiagnostics,
  handleBringGridToFront,
  handleBringGridToFront as handleGridBringToFront,
  handleDeleteGrid,
  handleDeleteGrid as handleGridDelete,
  handleDetachGrid,
  handleDetachGrid as handleGridDetach,
  handleEditGridTemplate,
  handleEditGridTemplate as handleGridTemplateEdit,
  handleReMirrorGrid,
  handleReMirrorGrid as handleGridReMirror,
  handleUpdateGridBounds,
  handleUpdateGridBounds as updateGridSessionBounds,
  loadLayoutZoomFromStorage,
  restorePreMigrationLayout,
  saveLayoutZoomToStorage,
  upgradePreservedHeatViewLayout,
};
