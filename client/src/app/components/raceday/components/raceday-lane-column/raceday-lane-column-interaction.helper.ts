import { ColumnDefinition } from "@app/components/raceday/column_definition";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import { Role } from "@app/models/role";
import {
  AbsoluteWidgetNode,
  LaneColumnWidgetSettings,
} from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { TranslationService } from "@app/services/translation.service";

import {
  buildSyntheticInsetWidgetInputs,
  buildSyntheticMainWidgetInputs,
  extractDroppedColumnKey,
  formatAdjustedLapValue,
  isLaneColumnImageProperty,
  isOverallOrSeedDataSource,
  resolveEffectiveHeaderFontSize,
} from "./raceday-lane-column.utils";

export { applyLaneColumnLastLapsFit } from "./raceday-lane-column-last-laps.helper";

export function isLaneColumnLapCountClickable(
  parent: any,
  hd: DriverHeatData | undefined,
  columnKey: string,
  isUIEditorMode: boolean,
): boolean {
  if (!parent || !hd || isUIEditorMode) return false;
  if (parent.isLapCountColumnClickable) {
    return parent.isLapCountColumnClickable(hd, {
      propertyName: columnKey,
    } as ColumnDefinition);
  }
  return (
    columnKey === "lapCount" ||
    columnKey === "physicalLapCount" ||
    columnKey === "totalTime" ||
    columnKey === "overallTotalTime" ||
    columnKey === "crashes" ||
    columnKey === "crashPenalty"
  );
}

export function isLaneColumnTeamDriverSwapActive(
  parent: any,
  hd: DriverHeatData | undefined,
  columnKey: string,
  isUIEditorMode: boolean,
  insets?: Record<string, string>,
): boolean {
  if (!parent || !hd || isUIEditorMode) return false;

  if (parent.isTeamDriverSwapActive) {
    return parent.isTeamDriverSwapActive(hd, {
      propertyName: columnKey,
      insets,
    } as unknown as ColumnDefinition);
  }

  if (!parent.isTeam?.(hd) || parent.isDriverSwapDisabled?.(hd)) return false;
  if (parent.authService?.currentRole === Role.VIEWER) return false;

  let isTeamOrName =
    (parent.isNameProperty ? parent.isNameProperty(columnKey) : false) ||
    isNameOrNicknameProperty(columnKey) ||
    isTeamProperty(columnKey);

  if (!isTeamOrName && insets) {
    isTeamOrName = Object.values(insets).some(
      (k) =>
        (parent.isNameProperty ? parent.isNameProperty(k) : false) ||
        isNameOrNicknameProperty(k) ||
        isTeamProperty(k),
    );
  }

  return isTeamOrName;
}

export function isLaneColumnPracticeLaneResetActive(
  parent: any,
  columnKey: string,
  isUIEditorMode: boolean,
): boolean {
  if (!parent || isUIEditorMode) return false;
  if (!parent.race?.practice) return false;
  if (parent.authService?.currentRole === Role.VIEWER) return false;
  const isName = parent.isNameProperty
    ? parent.isNameProperty(columnKey)
    : columnKey === "driver.name" || columnKey === "driver.nickname";
  return Boolean(isName || columnKey === "laneNumber");
}

export function resolveLaneColumnCardTooltip(
  translationService: TranslationService,
  isLapCountClickable: boolean,
  isTeamDriverSwapActive: boolean,
  parent: any,
  isUIEditorMode: boolean,
): string | null {
  if (isUIEditorMode) return null;
  if (isLapCountClickable) {
    return translationService.translate("RD_LAP_COLUMN_TOOLTIP");
  }
  if (isTeamDriverSwapActive) {
    return translationService.translate(
      parent?.race?.practice
        ? "RD_PRACTICE_DRIVER_TOOLTIP"
        : "RD_TEAM_DRIVER_TOOLTIP",
    );
  }
  return null;
}

export function isLaneColumnInsetLapCount(
  key: string | undefined,
  isUIEditorMode: boolean,
): boolean {
  if (isUIEditorMode || !key) return false;
  return (
    key === "lapCount" ||
    key === "physicalLapCount" ||
    key === "totalTime" ||
    key === "overallTotalTime" ||
    key === "crashes" ||
    key === "crashPenalty"
  );
}

export function isNameOrNicknameProperty(property?: string): boolean {
  if (!property) return false;
  const baseKey = property.split("_")[0];
  return (
    baseKey === "driver.name" ||
    baseKey === "driver.nickname" ||
    baseKey === "name" ||
    baseKey === "nickname"
  );
}

export function isTeamProperty(property?: string): boolean {
  if (!property) return false;
  const baseKey = property.split("_")[0];
  return (
    baseKey === "participant.team.name" ||
    baseKey === "team.name" ||
    baseKey === "team"
  );
}

export function buildLaneColumnInsetSettings(
  settings: LaneColumnWidgetSettings,
  anchor: string,
  key: string,
): any {
  const anchorCfg = settings.insetsConfig?.[anchor];
  const insetTimeDec =
    anchorCfg?.timeDecimalPlaces !== undefined
      ? anchorCfg.timeDecimalPlaces
      : 3;
  const insetLapDec =
    anchorCfg?.lapDecimalPlaces !== undefined ? anchorCfg.lapDecimalPlaces : 2;
  const insetDec =
    anchorCfg?.decimalPlaces !== undefined
      ? anchorCfg.decimalPlaces
      : undefined;

  return {
    gapTarget: anchorCfg?.gapTarget,
    gapMode: anchorCfg?.gapMode,
    showPartialHeats: anchorCfg?.showPartialHeats ?? settings.showPartialHeats,
    insetsConfig: settings.insetsConfig,
    insetTimeDecimalPlaces: insetTimeDec,
    insetLapDecimalPlaces: insetLapDec,
    timeDecimalPlaces: insetTimeDec,
    lapDecimalPlaces: insetLapDec,
    columnDecimals: insetDec !== undefined ? { [key]: insetDec } : {},
    timeDisplayFormat: anchorCfg?.timeDisplayFormat || "dynamic",
    timeSubsecondMode: anchorCfg?.timeSubsecondMode || "never",
    timeSubsecondThreshold: anchorCfg?.timeSubsecondThreshold ?? 10,
    timeSubsecondDecimals: anchorCfg?.timeSubsecondDecimals ?? 2,
    heatsDisplayMode: anchorCfg?.heatsDisplayMode || "raced",
    gridType: settings.gridType,
    bindingMode: settings.bindingMode,
    gridId: settings.gridId,
    emptyRowsMode: settings.emptyRowsMode,
    columnKey: key,
    trackCallScope: RacedayLayoutUtils.isNonDriverColumnWidget(settings)
      ? settings.trackCallScope || "total"
      : "driver",
  };
}

function formatNonDriverColumnValue(
  hd: DriverHeatData | undefined,
  key: string,
  settings: LaneColumnWidgetSettings,
  anchor: string,
  parent: any,
  colDef?: ColumnDefinition,
): string {
  const val = RacedayFormatUtils.getPropertyValue(
    hd as any,
    key,
    settings,
    anchor,
    undefined,
    parent,
  );
  if (parent?.formatValue) {
    const effectiveColDef =
      colDef || parent.columns?.find((c: any) => c.propertyName === key);
    return parent.formatValue(
      key,
      val,
      hd as any,
      effectiveColDef,
      anchor,
      settings,
    );
  }
  return String(val ?? 0);
}

function resolveMissingDriverValue(
  key: string,
  parent: any,
  settings: LaneColumnWidgetSettings,
  bindingMode: string,
  allowLaneNumber: boolean,
): string {
  if (settings.emptyRowsMode === "blank") return "";
  if (
    !isOverallOrSeedDataSource(settings, parent, bindingMode) &&
    isNameOrNicknameProperty(key)
  ) {
    return (
      parent?.translationService?.translate?.("RD_EMPTY_LANE") ||
      "RD_EMPTY_LANE"
    );
  }
  if (allowLaneNumber && key === "laneNumber") {
    const effLane =
      bindingMode === "hostLane"
        ? (parent?.activeLaneIndex ??
          parent?.laneIndex ??
          settings?.targetIndex ??
          0)
        : (settings?.targetIndex ?? 0);
    return String(effLane + 1);
  }
  return "--";
}

export function resolveExtraGridRowFallback(
  key: string,
  emptyRowsMode: string,
  settings: LaneColumnWidgetSettings,
  parent: any,
  bindingMode: string,
  translationService: TranslationService,
  allowNonDriver: boolean,
): string | null {
  if (emptyRowsMode === "blank") return "";
  if (allowNonDriver) return null;
  if (
    !isOverallOrSeedDataSource(settings, parent, bindingMode) &&
    isNameOrNicknameProperty(key)
  ) {
    return translationService.translate("RD_EMPTY_LANE");
  }
  return "--";
}

export function formatLaneColumnInsetValue(
  hd: DriverHeatData | undefined,
  anchor: string,
  key: string | undefined,
  settings: LaneColumnWidgetSettings,
  parent: any,
): string {
  if (!key) return "";
  if (isLaneColumnImageProperty(key)) return "";
  const insetSettings = buildLaneColumnInsetSettings(settings, anchor, key);
  if (RacedayLayoutUtils.isNonDriverColumnWidget(insetSettings)) {
    if (!hd && settings.emptyRowsMode === "blank") return "";
    return formatNonDriverColumnValue(hd, key, insetSettings, anchor, parent);
  }
  if (!hd) {
    return resolveMissingDriverValue(
      key,
      parent,
      settings,
      settings.bindingMode,
      false,
    );
  }

  const anchorCfg = settings.insetsConfig?.[anchor];

  if (parent?.formatValue) {
    const colDef = parent.columns?.find((c: any) => c.propertyName === key);
    return parent.formatValue(
      key,
      RacedayFormatUtils.getPropertyValue(
        hd,
        key,
        insetSettings,
        anchor,
        undefined,
        parent,
      ),
      hd,
      colDef,
      anchor,
      insetSettings,
    );
  }

  if (
    (key === "driver.name" || key === "driver.nickname") &&
    isOverallOrSeedDataSource(settings, parent)
  ) {
    const teamObj =
      hd.participant?.team ||
      (hd.driver as any)?.team ||
      (hd as any)?.team ||
      (hd.actualDriver as any)?.team;
    const teamName = typeof teamObj === "string" ? teamObj : teamObj?.name;
    if (teamName) return teamName;
  }

  const raw = RacedayFormatUtils.getPropertyValue(
    hd,
    key,
    insetSettings,
    anchor,
    undefined,
    parent,
  );
  if (key.split("_")[0] === "techFlag") return "";
  const badgeVal = resolveBadgeIndicatorValue(
    key,
    hd,
    parent,
    settings,
    anchorCfg,
  );
  if (badgeVal !== null) return badgeVal;
  if (key === "averageScore" || key.startsWith("averageScore")) {
    if (raw === null || raw === undefined) return "--";
    const insetLapDec =
      anchorCfg?.lapDecimalPlaces !== undefined
        ? anchorCfg.lapDecimalPlaces
        : 2;
    return Number(raw).toFixed(insetLapDec);
  }
  return formatAdjustedLapValue(raw, hd, key);
}

export function resolveLaneColumnInsetDisplayValue(
  hd: DriverHeatData | undefined,
  anchor: string,
  insetKey: string | undefined,
  isImageProp: boolean,
  isExtraGridRow: boolean,
  emptyRowsMode: "remove" | "empty" | "blank",
  settings: LaneColumnWidgetSettings,
  parent: any,
  bindingMode: string,
  translationService: any,
): string {
  if (!insetKey || isImageProp) return "";
  if (isExtraGridRow) {
    const allowNonDriver = RacedayLayoutUtils.isNonDriverColumnWidget({
      ...settings,
      columnKey: insetKey,
      trackCallScope: RacedayLayoutUtils.isNonDriverColumnWidget(settings)
        ? settings.trackCallScope || "total"
        : "driver",
    });
    const fallback = resolveExtraGridRowFallback(
      insetKey,
      emptyRowsMode,
      settings,
      parent,
      bindingMode,
      translationService,
      allowNonDriver,
    );
    if (fallback !== null) return fallback;
  }
  return formatLaneColumnInsetValue(hd, anchor, insetKey, settings, parent);
}

export { fitLaneColumnHeaderText } from "./raceday-lane-column-header-fit.helper";

export { resolveEffectiveHeaderFontSize };

export function resolveEffectiveInsetFontSize(
  settings: LaneColumnWidgetSettings,
  widget: AbsoluteWidgetNode | null,
  cardEl?: HTMLElement | null,
  cachedHeight?: number,
): number {
  const custom = settings.insetFontSize;
  if (widget?.scaleMode === "auto") {
    const cardH =
      cachedHeight && cachedHeight > 0
        ? cachedHeight
        : cardEl?.clientHeight ||
          (widget?.height && widget.height > 0 ? widget.height : 0);
    if (cardH > 0) {
      const autoSize = Math.round(cardH * 0.28);
      return Math.max(14, Math.min(24, autoSize));
    }
  }
  return custom && custom > 0 ? custom : 18;
}

export function setLaneColumnInset(
  widget: AbsoluteWidgetNode | null,
  anchor: string,
  key: string,
): void {
  if (!widget) return;
  if (!widget.customSettings) {
    widget.customSettings = {} as LaneColumnWidgetSettings;
  }
  const s = widget.customSettings as LaneColumnWidgetSettings;
  if (anchor === "center-center") {
    s.columnKey = key;
  } else {
    if (!s.insets) {
      s.insets = {};
    }
    s.insets[anchor] = key;
  }
}

export function deleteLaneColumnAnchor(
  widget: AbsoluteWidgetNode | null,
  anchor: string,
  parent: any,
  selectedAnchor: string | null,
  anchorSelectedEmitter: {
    emit: (val: { widgetId: string; anchor: string | null }) => void;
  },
): void {
  if (!widget || !widget.customSettings || anchor === "center-center") return;
  const s = widget.customSettings as LaneColumnWidgetSettings;
  if (s.insets && s.insets[anchor]) {
    delete s.insets[anchor];
  }
  if (s.insetsConfig && s.insetsConfig[anchor]) {
    delete s.insetsConfig[anchor];
  }
  if (parent?.selectedAnchor?.() === anchor || selectedAnchor === anchor) {
    if (parent?.selectAnchor) {
      parent.selectAnchor(widget.id, null);
    }
    anchorSelectedEmitter.emit({ widgetId: widget.id, anchor: null });
  }
}

export function notifyLaneColumnParentChange(
  parent: any,
  widget: AbsoluteWidgetNode | null,
): void {
  if (!parent) return;
  if (widget && parent.gridSession?.() && parent.onMasterWidgetModified) {
    const session = parent.gridSession();
    const sessionGridId =
      session && typeof session === "object" ? session.gridId : null;
    const widgetGridId = widget.customSettings?.["gridId"];
    if (!sessionGridId || !widgetGridId || widgetGridId === sessionGridId) {
      let targetWidget = widget;
      const isMirroredChild = Boolean(
        (widget.customSettings?.["gridMasterId"] &&
          widget.customSettings["gridMasterId"] !== widget.id) ||
        widget.id.includes("_grid_lane_") ||
        (session &&
          typeof session === "object" &&
          session.sourceLaneIndex != null &&
          widget.customSettings?.["gridLane"] != null &&
          Number(widget.customSettings["gridLane"]) !==
            session.sourceLaneIndex),
      );

      if (
        isMirroredChild &&
        session?.mirrorRows !== false &&
        parent.layout?.widgets
      ) {
        const masterId =
          widget.customSettings?.["gridMasterId"] ||
          widget.id.replace(/_grid_lane_\d+.*$/, "");
        const master = parent.layout.widgets.find(
          (w: any) => w.id === masterId,
        );
        if (master) {
          master.customSettings = master.customSettings || {};
          if (widget.customSettings?.["insets"]) {
            master.customSettings["insets"] = {
              ...widget.customSettings["insets"],
            };
          } else {
            delete master.customSettings["insets"];
          }
          if (widget.customSettings?.["insetsConfig"]) {
            master.customSettings["insetsConfig"] = {
              ...widget.customSettings["insetsConfig"],
            };
          } else {
            delete master.customSettings["insetsConfig"];
          }
          if (widget.customSettings?.["columnKey"]) {
            master.customSettings["columnKey"] =
              widget.customSettings["columnKey"];
          }
          if (widget.customSettings?.["gapMode"] !== undefined) {
            master.customSettings["gapMode"] = widget.customSettings["gapMode"];
          } else {
            delete master.customSettings["gapMode"];
          }
          if (widget.customSettings?.["gapTarget"] !== undefined) {
            master.customSettings["gapTarget"] =
              widget.customSettings["gapTarget"];
          } else {
            delete master.customSettings["gapTarget"];
          }
          targetWidget = master;
        }
      }

      parent.onMasterWidgetModified(targetWidget);
    }
  }
  if (parent.layoutChanged?.emit && parent.layout) {
    parent.layoutChanged.emit(parent.layout);
  }
  if (parent.markLayoutDirty) {
    parent.markLayoutDirty();
  }
  if (parent.columnsChanged?.emit) {
    parent.columnsChanged.emit();
  }
  if (parent.onWidgetSettingsChanged) {
    parent.onWidgetSettingsChanged(widget);
  }
  if (parent.cdr?.markForCheck) {
    parent.cdr.markForCheck();
  }
}

export {
  resolveHeatEmptyLaneIndex,
  resolveLaneColumnBackgroundColor,
  resolveLaneColumnEffectiveHeaderBackgroundColor,
  resolveLaneColumnEffectiveHeaderTextColor,
  resolveLaneColumnEffectiveInsetTextColor,
  resolveLaneColumnEffectiveValueTextColor,
  resolveLaneColumnForegroundColor,
} from "./raceday-lane-column-color.helper";

export function handleLaneColumnAnchorDragOver(
  event: DragEvent,
  isUIEditorMode: boolean,
  isGridCellUnselected: boolean,
): void {
  if (!isUIEditorMode || isGridCellUnselected) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) {
    const allowed = event.dataTransfer.effectAllowed;
    event.dataTransfer.dropEffect = allowed === "move" ? "move" : "copy";
  }
}

export function handleLaneColumnAnchorDragEnter(
  event: DragEvent,
  isUIEditorMode: boolean,
  isGridCellUnselected: boolean,
): void {
  if (!isUIEditorMode || isGridCellUnselected) return;
  event.preventDefault();
  event.stopPropagation();
  ((event.currentTarget || event.target) as HTMLElement)?.classList.add(
    "drag-over",
  );
}

export function handleLaneColumnAnchorDragLeave(
  event: DragEvent,
  isUIEditorMode: boolean,
): void {
  if (!isUIEditorMode) return;
  event.preventDefault();
  event.stopPropagation();
  ((event.currentTarget || event.target) as HTMLElement)?.classList.remove(
    "drag-over",
  );
}

export function handleLaneColumnAnchorDrop(
  event: DragEvent,
  anchor: string,
  isUIEditorMode: boolean,
  isGridCellUnselected: boolean,
  parent: any,
): string | undefined {
  if (!isUIEditorMode || isGridCellUnselected) return undefined;
  event.preventDefault();
  event.stopPropagation();
  ((event.currentTarget || event.target) as HTMLElement)?.classList.remove(
    "drag-over",
  );
  const droppedKey = extractDroppedColumnKey(event, parent);
  if (droppedKey && parent) {
    parent.draggedWidgetType = null;
  }
  return droppedKey;
}

export function resolveLaneColumnTargetWidgetId(
  parent: any,
  widgetId: string | undefined,
): string | undefined {
  if (!widgetId) return undefined;
  const layout = parent?.layout || parent?.editingLayout;
  const widgets: any[] = layout?.widgets || [];
  const widget = widgets.find((w: any) => w.id === widgetId);
  const masterId = widget?.customSettings?.["gridMasterId"];
  if (masterId) {
    const isMirrored =
      widget?.customSettings?.["mirrorRows"] !== false &&
      parent?.gridSession?.()?.mirrorRows !== false;
    if (isMirrored) {
      const masterExists = widgets.some((w: any) => w.id === masterId);
      if (masterExists) return masterId;
    }
  }
  return widgetId;
}

export function resolveLaneColumnAnchorHasWidget(
  parent: any,
  widgetId: string | undefined,
  insets: Record<string, string> | undefined,
  anchor: string,
): boolean {
  if (insets?.[anchor]) return true;
  if (!parent || !widgetId) return false;
  const layout = parent?.layout || parent?.editingLayout;
  const widgets: any[] = layout?.widgets || [];
  const widget = widgets.find((w: any) => w.id === widgetId);
  const masterId = widget?.customSettings?.["gridMasterId"];
  if (masterId) {
    const master = widgets.find((w: any) => w.id === masterId);
    if (master?.customSettings?.insets?.[anchor]) return true;
  }
  return false;
}

export function extractAnchorFromElement(el: Element | null): string | null {
  if (!el) return null;
  const attr = el.getAttribute("data-anchor");
  if (attr) return attr;
  const cl = el.classList;
  if (cl.contains("tl")) return "top-left";
  if (cl.contains("tc")) return "top-center";
  if (cl.contains("tr")) return "top-right";
  if (cl.contains("cl")) return "center-left";
  if (cl.contains("cr")) return "center-right";
  if (cl.contains("bl")) return "bottom-left";
  if (cl.contains("bc")) return "bottom-center";
  if (cl.contains("br")) return "bottom-right";
  return null;
}

export function dispatchLaneColumnAnchorSelection(
  parent: any,
  widgetId: string | undefined,
  anchor: string | null,
  outputEmitter?: any,
): void {
  if (!widgetId) return;
  const targetId =
    resolveLaneColumnTargetWidgetId(parent, widgetId) || widgetId;
  if (parent?.selectAnchor) {
    parent.selectAnchor(targetId, anchor);
  } else {
    if (parent?.widgetSelected?.emit) {
      parent.widgetSelected.emit(targetId);
    }
    if (parent?.anchorSelected?.emit) {
      parent.anchorSelected.emit({ widgetId: targetId, anchor });
    }
  }
  outputEmitter?.emit?.({ widgetId: targetId, anchor });
}

export class LaneColumnAvatarHelper {
  readonly imageErrors = new Set<string>();
  mainImageError = false;
  private lastDriverId?: string;

  checkDriverChange(currentDriver?: DriverHeatData): void {
    const currentId =
      currentDriver?.objectId ||
      currentDriver?.driver?.entity_id ||
      (currentDriver?.driver as any)?.id;
    if (this.lastDriverId !== currentId) {
      this.lastDriverId = currentId;
      this.imageErrors.clear();
      this.mainImageError = false;
    }
  }

  isPlaceholderAvatar(
    currentDriver?: DriverHeatData,
    url?: string,
    anchor?: string,
  ): boolean {
    this.checkDriverChange(currentDriver);
    if (anchor && this.imageErrors.has(anchor)) return true;
    if (!anchor && this.mainImageError) return true;
    if (!url) return false;
    return url.includes("default_avatar.svg");
  }

  onImageError(event: Event, anchor?: string): void {
    if (anchor) {
      this.imageErrors.add(anchor);
    } else {
      this.mainImageError = true;
    }
    const target = event?.target as HTMLImageElement;
    if (target && !target.src?.includes("default_avatar.svg")) {
      target.src = "assets/images/default_avatar.svg";
    }
  }
}

export function resolveCachedSyntheticInsetInputs(
  cache: Map<string, any>,
  anchor: string,
  key: string | undefined,
  w: AbsoluteWidgetNode | null,
  bindingMode: string,
  targetIndex: number,
  fontSize: number,
  parent: any,
  isCustomizing: boolean,
  targetDriver?: DriverHeatData,
  laneFg?: string,
  laneBg?: string,
) {
  const existing = cache.get(anchor);
  if (
    existing &&
    existing.parent === parent &&
    existing.isCustomizing === isCustomizing &&
    existing.widget?.widgetType === key &&
    existing.widget?.customSettings?.["valueFontSize"] === fontSize &&
    existing.widget?.customSettings?.["gridLane"] === targetIndex &&
    existing.widget?.customSettings?.["targetDriver"] === targetDriver &&
    existing.widget?.customSettings?.["laneForegroundColor"] === laneFg &&
    existing.widget?.customSettings?.["laneBackgroundColor"] === laneBg
  ) {
    return existing;
  }
  const inputs = buildSyntheticInsetWidgetInputs(
    anchor,
    key,
    w,
    bindingMode,
    targetIndex,
    fontSize,
    parent,
    isCustomizing,
    targetDriver,
    laneFg,
    laneBg,
  );
  cache.set(anchor, inputs);
  return inputs;
}

export function resolveCachedSyntheticMainInputs(
  cachedRef: { current?: any },
  key: string,
  w: AbsoluteWidgetNode | null,
  bindingMode: string,
  targetIndex: number,
  parent: any,
  isCustomizing: boolean,
  targetDriver?: DriverHeatData,
  laneFg?: string,
  laneBg?: string,
) {
  const existing = cachedRef.current;
  if (
    existing &&
    existing.parent === parent &&
    existing.isCustomizing === isCustomizing &&
    existing.widget?.widgetType === key &&
    existing.widget?.customSettings?.["gridLane"] === targetIndex &&
    existing.widget?.customSettings?.["targetDriver"] === targetDriver &&
    existing.widget?.customSettings?.["laneForegroundColor"] === laneFg &&
    existing.widget?.customSettings?.["laneBackgroundColor"] === laneBg
  ) {
    return existing;
  }
  cachedRef.current = buildSyntheticMainWidgetInputs(
    key,
    w,
    bindingMode,
    targetIndex,
    parent,
    isCustomizing,
    targetDriver,
    laneFg,
    laneBg,
  );
  return cachedRef.current;
}

export function handleLaneColumnCardClick(
  event: MouseEvent,
  parent: any,
  hd: DriverHeatData | undefined,
  columnKey: string,
  isUIEditorMode: boolean,
  isLapCountClickable: boolean,
  isTeamDriverSwapActive: boolean,
  teammateSelect?: { toggleOpen: () => void } | null,
  widgetId?: string,
  anchorSelectedEmitter?: any,
  insets?: Record<string, string>,
): void {
  if (isUIEditorMode) {
    if (widgetId) {
      const target = event.target as HTMLElement | null;
      let anchorToSelect: string | null = null;
      const insetEl = target?.closest?.(
        "[data-anchor], .inset-cell, .drop-zone",
      );
      if (insetEl && !target?.closest?.(".delete-anchor-btn")) {
        const anchor = extractAnchorFromElement(insetEl);
        if (
          anchor &&
          resolveLaneColumnAnchorHasWidget(parent, widgetId, insets, anchor)
        ) {
          anchorToSelect = anchor;
        }
      }
      dispatchLaneColumnAnchorSelection(
        parent,
        widgetId,
        anchorToSelect,
        anchorSelectedEmitter,
      );
    }
    return;
  }
  if (!parent || !hd) return;

  if (isLapCountClickable && parent.onCellClick) {
    parent.onCellClick(
      hd,
      { propertyName: columnKey } as ColumnDefinition,
      event,
    );
  } else if (isTeamDriverSwapActive) {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      typeof target.closest === "function" &&
      target.closest("app-custom-select")
    ) {
      return;
    }
    event.stopPropagation?.();
    teammateSelect?.toggleOpen();
  }
}

export function handleLaneColumnInsetClick(
  event: MouseEvent,
  anchor: string,
  insets: Record<string, string> | undefined,
  parent: any,
  hd: DriverHeatData | undefined,
  isUIEditorMode: boolean,
  isTeamDriverSwapActive?: boolean,
  teammateSelect?: { toggleOpen: () => void } | null,
  widgetId?: string,
  anchorSelectedEmitter?: any,
): void {
  if (isUIEditorMode) {
    event.stopPropagation?.();
    const hasWidget = resolveLaneColumnAnchorHasWidget(
      parent,
      widgetId,
      insets,
      anchor,
    );
    dispatchLaneColumnAnchorSelection(
      parent,
      widgetId,
      hasWidget ? anchor : null,
      anchorSelectedEmitter,
    );
    return;
  }
  const key = insets?.[anchor];
  if (isLaneColumnInsetLapCount(key, false)) {
    event.stopPropagation();
    if (parent?.onCellClick && hd) {
      parent.onCellClick(hd, { propertyName: key } as ColumnDefinition, event);
    }
  } else if (isTeamProperty(key) && isTeamDriverSwapActive) {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      typeof target.closest === "function" &&
      target.closest("app-custom-select")
    ) {
      return;
    }
    event.stopPropagation();
    teammateSelect?.toggleOpen();
  }
}

function resolveBadgeIndicatorValue(
  columnKey: string,
  hd: DriverHeatData,
  parent: any,
  settings: LaneColumnWidgetSettings,
  anchorCfg?: any,
): string | null {
  const isMinLap =
    columnKey === "minLapTimeIndicator" ||
    columnKey.startsWith("minLapTimeIndicator");
  const isDrift =
    !isMinLap &&
    (columnKey === "driftIndicator" || columnKey.startsWith("driftIndicator"));
  if (!isMinLap && !isDrift) return null;

  const isActive = isMinLap ? hd?.isMinLapTime : hd?.isLastLapDrift;
  if (!parent?.isUIEditorMode?.() && !isActive) return "";
  const customText = isMinLap
    ? anchorCfg?.minLapTimeText || settings.minLapTimeText
    : anchorCfg?.driftText || settings.driftText;
  const i18nKey = isMinLap ? "RD_MIN_LAP_TIME" : "RD_DRIFT_LAP";
  const fallback = isMinLap ? "MIN LAP" : "DRIFT";
  return (
    customText || parent?.translationService?.translate?.(i18nKey) || fallback
  );
}

export function resolveLaneColumnFormattedValue(
  hd: DriverHeatData | undefined,
  columnKey: string,
  parent: any,
  settings: LaneColumnWidgetSettings,
  bindingMode: string,
  colDef?: ColumnDefinition,
): string {
  const effectiveSettings =
    settings?.columnKey === columnKey
      ? settings
      : { ...(settings || {}), columnKey };
  if (RacedayLayoutUtils.isNonDriverColumnWidget(effectiveSettings)) {
    if (!hd && settings.emptyRowsMode === "blank") return "";
    return formatNonDriverColumnValue(
      hd,
      columnKey,
      effectiveSettings,
      "center-center",
      parent,
      colDef,
    );
  }
  if (!hd) {
    return resolveMissingDriverValue(
      columnKey,
      parent,
      settings,
      bindingMode,
      true,
    );
  }

  if (parent?.formatValue) {
    const effectiveColDef =
      colDef || parent.columns?.find((c: any) => c.propertyName === columnKey);
    return parent.formatValue(
      columnKey,
      RacedayFormatUtils.getPropertyValue(
        hd,
        columnKey,
        settings,
        "center-center",
        undefined,
        parent,
      ),
      hd,
      effectiveColDef,
      "center-center",
      settings,
    );
  }

  if (
    (columnKey === "driver.name" || columnKey === "driver.nickname") &&
    isOverallOrSeedDataSource(settings, parent, bindingMode)
  ) {
    const teamObj =
      hd.participant?.team ||
      (hd.driver as any)?.team ||
      (hd as any)?.team ||
      (hd.actualDriver as any)?.team;
    const teamName = typeof teamObj === "string" ? teamObj : teamObj?.name;
    if (teamName) return teamName;
  }

  const raw = RacedayFormatUtils.getPropertyValue(
    hd,
    columnKey,
    settings,
    "center-center",
    undefined,
    parent,
  );
  if (columnKey.split("_")[0] === "techFlag") return "";
  const badgeVal = resolveBadgeIndicatorValue(columnKey, hd, parent, settings);
  if (badgeVal !== null) return badgeVal;
  if (columnKey === "averageScore" || columnKey.startsWith("averageScore")) {
    if (raw === null || raw === undefined) return "--";
    return Number(raw).toFixed(settings.lapDecimalPlaces ?? 2);
  }
  return formatAdjustedLapValue(raw, hd, columnKey);
}
