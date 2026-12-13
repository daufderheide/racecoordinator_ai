import { AbsoluteWidgetNode } from "@app/models/settings";
import { deepCopy } from "@app/utils/clone.utils";

import { LaneGridExpandHelper } from "./lane-grid-expand.helper";
import { LaneGridGeometryHelper } from "./lane-grid-geometry.helper";
import { LaneGridLabelHelper } from "./lane-grid-label.helper";
import { LaneGridSession } from "./lane-grid-replication.helper";
import { LaneGridTemplateHelper } from "./lane-grid-template.helper";

export class LaneGridScrollHelper {
  private static extractGridMetadata(
    widgets: AbsoluteWidgetNode[],
    gridId: string,
  ): {
    hasGridWidget: boolean;
    finalTotalLanes: number;
    explicitGridType?: string;
    mode: string;
    startRowOffset: number;
  } {
    let hasGridWidget = false;
    let gridTotalLanes: number | null = null;
    let explicitGridType: string | undefined;
    let mode = "lane";
    let hasOverallSignals = false;
    let startRowOffset = 1;

    for (let i = 0; i < widgets.length; i++) {
      const s = widgets[i]?.customSettings;
      if (s?.["gridId"] === gridId) {
        if (!hasGridWidget) {
          hasGridWidget = true;
          mode = s["bindingMode"] || "lane";
        }
        if (gridTotalLanes == null && s["gridTotalLanes"] != null) {
          gridTotalLanes = Number(s["gridTotalLanes"]);
        }
        if (startRowOffset === 1 && s["startRowOffset"] != null) {
          startRowOffset = Math.max(1, Number(s["startRowOffset"]) || 1);
        }
        if (s["gridType"] === "overall") {
          explicitGridType = "overall";
        } else if (s["gridType"] === "heat") {
          if (explicitGridType !== "overall") {
            explicitGridType = "heat";
          }
        } else if (s["bindingMode"] === "overallPosition") {
          hasOverallSignals = true;
        }
      }
    }
    if (!explicitGridType && hasOverallSignals) {
      explicitGridType = "overall";
    }
    return {
      hasGridWidget,
      finalTotalLanes: gridTotalLanes || 4,
      explicitGridType,
      mode,
      startRowOffset,
    };
  }

  public static getGridDataSourceKey(
    explicitGridType: string | undefined,
    mode: string,
  ): string {
    const isOverallOrSeed =
      explicitGridType === "overall" ||
      mode === "overallPosition" ||
      mode === "seed";
    if (isOverallOrSeed) {
      return mode === "seed" ? "overall:seed" : "overall:standings";
    }
    return `heat:${mode || "lane"}`;
  }

  public static hasHigherOffsetGrid(
    allWidgets: AbsoluteWidgetNode[],
    gridId: string,
  ): boolean {
    if (!allWidgets || allWidgets.length === 0 || !gridId) return false;

    const currentMeta = this.extractGridMetadata(allWidgets, gridId);
    if (!currentMeta.hasGridWidget) return false;

    const currentKey = this.getGridDataSourceKey(
      currentMeta.explicitGridType,
      currentMeta.mode,
    );

    const otherGridIds = new Set<string>();
    for (let i = 0; i < allWidgets.length; i++) {
      const gId = allWidgets[i]?.customSettings?.["gridId"];
      if (gId && gId !== gridId) {
        otherGridIds.add(gId);
      }
    }

    for (const otherId of otherGridIds) {
      const otherMeta = this.extractGridMetadata(allWidgets, otherId);
      if (!otherMeta.hasGridWidget) continue;
      const otherKey = this.getGridDataSourceKey(
        otherMeta.explicitGridType,
        otherMeta.mode,
      );
      if (
        otherKey === currentKey &&
        otherMeta.startRowOffset > currentMeta.startRowOffset
      ) {
        return true;
      }
    }

    return false;
  }

  public static computeGridDimensions(
    sessionLike: LaneGridSession,
    dataBounds: any,
    dataCount: number,
    allWidgets?: AbsoluteWidgetNode[],
  ): {
    isVertical: boolean;
    pitch: number;
    hasScroll: boolean;
    contentWidth: number;
    contentHeight: number;
  } {
    const isVertical = sessionLike.direction === "vertical";
    const availHeight =
      sessionLike.headerPlacement === "top"
        ? Math.max(0, dataBounds.height - (sessionLike.headerHeight || 36))
        : dataBounds.height;
    const availWidth =
      sessionLike.headerPlacement === "left" && !isVertical
        ? Math.max(0, dataBounds.width - (sessionLike.headerWidth ?? 200))
        : dataBounds.width;

    const offset = Math.max(0, (sessionLike.startRowOffset || 1) - 1);
    const hasHigher = allWidgets
      ? this.hasHigherOffsetGrid(allWidgets, sessionLike.gridId)
      : false;
    const canScroll = !hasHigher;
    const remainingDataCount = Math.max(0, dataCount - offset);
    const isExpandWithContent =
      sessionLike.expandWithContent === true && isVertical && canScroll;
    const effectiveTotalLanes =
      !isExpandWithContent &&
      sessionLike.expandToMatchLaneCount &&
      sessionLike.gridType === "heat" &&
      canScroll &&
      remainingDataCount > 0
        ? remainingDataCount
        : sessionLike.totalLanes;

    const pitch = isVertical
      ? availHeight / effectiveTotalLanes
      : availWidth / effectiveTotalLanes;

    const hasScroll =
      !isExpandWithContent &&
      canScroll &&
      remainingDataCount > effectiveTotalLanes;
    const isRemoveEmptyRows =
      sessionLike.emptyRowsMode === "remove" ||
      (sessionLike.emptyRowsMode as string) === "hide";

    let effectiveDisplayCount: number;
    if (isExpandWithContent) {
      const shouldShrinkEmpty =
        isRemoveEmptyRows ||
        sessionLike.gridType === "overall" ||
        sessionLike.bindingMode === "overallPosition" ||
        sessionLike.bindingMode === "seed";
      if (shouldShrinkEmpty || remainingDataCount > effectiveTotalLanes) {
        effectiveDisplayCount = Math.max(1, remainingDataCount);
      } else {
        effectiveDisplayCount = effectiveTotalLanes;
      }
    } else if (isRemoveEmptyRows && remainingDataCount < effectiveTotalLanes) {
      effectiveDisplayCount = remainingDataCount;
    } else if (canScroll) {
      effectiveDisplayCount = Math.max(remainingDataCount, effectiveTotalLanes);
    } else {
      effectiveDisplayCount = effectiveTotalLanes;
    }

    const contentWidth = isVertical
      ? dataBounds.width
      : Math.round(effectiveDisplayCount * pitch);
    const contentHeight = isVertical
      ? Math.round(effectiveDisplayCount * pitch)
      : dataBounds.height;

    return { isVertical, pitch, hasScroll, contentWidth, contentHeight };
  }

  private static resolveDataCount(
    explicitGridType: string | undefined,
    mode: string,
    parent: any,
  ): number {
    if (explicitGridType === "overall") {
      return (
        parent?.race?.standings?.length ||
        parent?.raceStandings?.length ||
        parent?.participants?.length ||
        parent?.race?.participants?.length ||
        parent?.raceParticipants?.length ||
        0
      );
    }
    if (explicitGridType === "heat") {
      const heatCount =
        parent?.heat?.heatDrivers?.length ||
        parent?.heatDrivers?.length ||
        parent?.sortedHeatDrivers?.length ||
        parent?.heat?.standings?.length ||
        parent?.heatStandings?.length ||
        0;
      const trackCount =
        parent?.track?.lanes?.length ||
        parent?.currentTrack?.lanes?.length ||
        parent?.race?.track?.lanes?.length ||
        parent?.maxTrackLanes ||
        0;
      return Math.max(heatCount, trackCount);
    }
    if (mode === "lane") {
      return (
        parent?.track?.lanes?.length ||
        parent?.currentTrack?.lanes?.length ||
        parent?.race?.track?.lanes?.length ||
        parent?.maxTrackLanes ||
        0
      );
    }
    if (mode === "position") {
      return (
        parent?.heat?.standings?.length ||
        parent?.heatStandings?.length ||
        parent?.heat?.heatDrivers?.length ||
        parent?.heatDrivers?.length ||
        parent?.track?.lanes?.length ||
        parent?.currentTrack?.lanes?.length ||
        parent?.race?.track?.lanes?.length ||
        parent?.maxTrackLanes ||
        0
      );
    }
    if (mode === "overallPosition") {
      return (
        parent?.race?.standings?.length ||
        parent?.raceStandings?.length ||
        parent?.participants?.length ||
        parent?.race?.participants?.length ||
        parent?.raceParticipants?.length ||
        0
      );
    }
    if (mode === "seed") {
      return (
        parent?.race?.participants?.length ||
        parent?.participants?.length ||
        parent?.raceParticipants?.length ||
        0
      );
    }
    return 0;
  }

  public static getGridDataCount(
    widgets: AbsoluteWidgetNode[],
    gridId: string,
    parent: any,
  ): number {
    if (!widgets || widgets.length === 0 || !gridId) return 0;

    const { hasGridWidget, finalTotalLanes, explicitGridType, mode } =
      this.extractGridMetadata(widgets, gridId);

    if (!hasGridWidget) return 0;

    const isEditor = Boolean(
      (typeof parent?.isUIEditorMode === "function"
        ? parent.isUIEditorMode()
        : parent?.isUIEditorMode) || parent?.isLayoutCustomizing,
    );
    if (isEditor) {
      return finalTotalLanes;
    }

    const count = this.resolveDataCount(explicitGridType, mode, parent);
    const isOverallOrSeed =
      explicitGridType === "overall" ||
      mode === "overallPosition" ||
      mode === "seed";
    if (isOverallOrSeed) {
      return count;
    }
    return count > 0 ? count : finalTotalLanes;
  }

  private static resolveExplicitGridType(
    gridWidgets: AbsoluteWidgetNode[],
  ): string | undefined {
    const hasExplicitOverall = gridWidgets.some(
      (w) => w.customSettings?.["gridType"] === "overall",
    );
    if (hasExplicitOverall) {
      return "overall";
    }
    const hasExplicitHeat = gridWidgets.some(
      (w) => w.customSettings?.["gridType"] === "heat",
    );
    if (hasExplicitHeat) {
      return "heat";
    }
    const hasOverallSignals = gridWidgets.some(
      (w) =>
        !w.customSettings?.["gridType"] &&
        w.customSettings?.["bindingMode"] === "overallPosition",
    );
    return hasOverallSignals
      ? "overall"
      : gridWidgets[0]?.customSettings?.["gridType"] || "heat";
  }

  private static filterOverallGridRows(
    gridWidgets: AbsoluteWidgetNode[],
    dataCount: number,
  ): AbsoluteWidgetNode[] {
    return gridWidgets.filter((w) => {
      if (w.customSettings?.["isHeaderWidget"]) return true;
      const lane = Number(
        w.customSettings?.["gridLane"] ??
          w.customSettings?.["targetIndex"] ??
          0,
      );
      const startRowOffset = Math.max(
        1,
        Number(w.customSettings?.["startRowOffset"]) || 1,
      );
      const effectiveIndex = lane + (startRowOffset - 1);
      return effectiveIndex < dataCount;
    });
  }

  private static generateVirtualGridWidgets(
    allWidgets: AbsoluteWidgetNode[],
    gridWidgets: AbsoluteWidgetNode[],
    gridId: string,
    gridTotalLanes: number,
    dataCount: number,
    explicitGridType?: any,
  ): AbsoluteWidgetNode[] {
    const bounds = LaneGridGeometryHelper.calculateGridBounds(
      allWidgets,
      gridId,
    );
    if (!bounds) return gridWidgets;

    const first = gridWidgets[0];
    const direction = first.customSettings?.["gridDirection"] || "vertical";
    const headerPlacement =
      first.customSettings?.["headerPlacement"] || "individual";
    const headerHeight = Number(first.customSettings?.["headerHeight"]) || 36;
    const headerWidth =
      first.customSettings?.["headerWidth"] != null
        ? Math.max(40, Number(first.customSettings["headerWidth"]))
        : 200;
    const bindingMode = first.customSettings?.["bindingMode"] || "lane";
    const isSeed = gridWidgets.some(
      (w) => w.customSettings?.["bindingMode"] === "seed",
    );
    const isOverallOrSeed = explicitGridType === "overall" || isSeed;
    const defaultMode = isOverallOrSeed ? "remove" : "empty";
    const emptyRowsMode =
      first.customSettings?.["emptyRowsMode"] || defaultMode;

    const masterWidgets = gridWidgets.filter((w) => {
      if (w.customSettings?.["isHeaderWidget"]) return false;
      const lane = Number(
        w.customSettings?.["gridLane"] ??
          w.customSettings?.["targetIndex"] ??
          0,
      );
      return lane === 0;
    });

    const sessionLike: LaneGridSession = {
      gridId,
      bounds,
      totalLanes: gridTotalLanes,
      direction,
      sourceLaneIndex: 0,
      bindingMode,
      gridType: explicitGridType,
      emptyRowsMode,
      headerPlacement,
      headerHeight,
      headerWidth,
      gridLabelPosition: first.customSettings?.["gridLabelPosition"] || "none",
      gridLabelSize: Number(first.customSettings?.["gridLabelSize"]) || 40,
      startRowOffset: Math.max(
        1,
        Number(first.customSettings?.["startRowOffset"]) || 1,
      ),
    };
    const dataBounds = LaneGridLabelHelper.computeGridDataBounds(sessionLike);

    const availHeight =
      headerPlacement === "top"
        ? Math.max(0, dataBounds.height - headerHeight)
        : dataBounds.height;
    const availWidth =
      headerPlacement === "left" && direction === "horizontal"
        ? Math.max(0, dataBounds.width - headerWidth)
        : dataBounds.width;
    const pitch =
      direction === "horizontal"
        ? availWidth / gridTotalLanes
        : availHeight / gridTotalLanes;

    const startRowOffset = sessionLike.startRowOffset || 1;
    const offset = startRowOffset - 1;
    const maxK = Math.max(gridTotalLanes, dataCount - offset);

    const result = [...gridWidgets];
    for (let k = gridTotalLanes; k < maxK; k++) {
      for (const master of masterWidgets) {
        result.push(
          this.createScrollableCellWidget(
            master,
            k,
            pitch,
            dataBounds,
            direction,
            headerPlacement,
            headerHeight,
            headerWidth,
            bindingMode,
            gridTotalLanes,
            explicitGridType,
          ),
        );
      }
    }

    return result;
  }

  public static resolveExpandedLaneCount(
    allWidgets: AbsoluteWidgetNode[],
    gridId: string,
    dataCount: number,
  ): number | null {
    const gridWidgets = (allWidgets || []).filter(
      (w) => w.customSettings?.["gridId"] === gridId,
    );
    if (gridWidgets.length === 0) return null;

    const expandToMatchLaneCount = gridWidgets.some(
      (w) => w.customSettings?.["expandToMatchLaneCount"] === true,
    );
    if (!expandToMatchLaneCount) return null;

    const first = gridWidgets[0];
    const isHorizontal =
      first?.customSettings?.["gridDirection"] === "horizontal" ||
      first?.customSettings?.["layoutOrientation"] === "horizontal";
    const expandWithContent =
      !isHorizontal &&
      gridWidgets.some((w) => w.customSettings?.["expandWithContent"] === true);
    if (expandWithContent) return null;

    const explicitGridType = this.resolveExplicitGridType(gridWidgets);
    const hasExplicitHeat = gridWidgets.some(
      (w) => w.customSettings?.["gridType"] === "heat",
    );
    const isSeed = gridWidgets.some(
      (w) => w.customSettings?.["bindingMode"] === "seed",
    );
    if (explicitGridType !== "heat" || (!hasExplicitHeat && isSeed)) {
      return null;
    }

    if (this.hasHigherOffsetGrid(allWidgets, gridId)) {
      return null;
    }

    if (dataCount <= 0) return null;

    const firstWidget = gridWidgets[0];
    const startRowOffset = Math.max(
      1,
      Number(firstWidget.customSettings?.["startRowOffset"]) || 1,
    );
    const remaining = dataCount - (startRowOffset - 1);
    return remaining > 0 ? remaining : null;
  }

  public static generateScrollableGridWidgets(
    allWidgets: AbsoluteWidgetNode[],
    gridId: string,
    dataCount: number,
  ): AbsoluteWidgetNode[] {
    const gridWidgets = (allWidgets || []).filter(
      (w) => w.customSettings?.["gridId"] === gridId,
    );
    if (gridWidgets.length === 0) return [];
    const first = gridWidgets[0];
    const gridTotalLanes =
      Number(first.customSettings?.["gridTotalLanes"]) || 4;

    const expandedLaneCount = this.resolveExpandedLaneCount(
      allWidgets,
      gridId,
      dataCount,
    );
    if (expandedLaneCount != null) {
      if (expandedLaneCount === gridTotalLanes) {
        return gridWidgets;
      }
      return LaneGridExpandHelper.expandGridWidgets(
        gridWidgets,
        gridId,
        gridTotalLanes,
        expandedLaneCount,
      );
    }

    const explicitGridType = this.resolveExplicitGridType(gridWidgets);
    const isSeed = gridWidgets.some(
      (w) => w.customSettings?.["bindingMode"] === "seed",
    );
    const isOverallOrSeed = explicitGridType === "overall" || isSeed;
    const defaultMode = isOverallOrSeed ? "remove" : "empty";
    const emptyRowsMode =
      (gridWidgets.find((w) => w.customSettings?.["emptyRowsMode"])
        ?.customSettings?.["emptyRowsMode"] as
        | "remove"
        | "empty"
        | "blank"
        | "hide") || defaultMode;
    const expandWithContent =
      first.customSettings?.["gridDirection"] !== "horizontal" &&
      first.customSettings?.["layoutOrientation"] !== "horizontal" &&
      gridWidgets.some((w) => w.customSettings?.["expandWithContent"] === true);

    const startRowOffset = Math.max(
      1,
      Number(first.customSettings?.["startRowOffset"]) || 1,
    );
    const offset = startRowOffset - 1;

    if (
      (emptyRowsMode === "remove" ||
        emptyRowsMode === "hide" ||
        expandWithContent) &&
      dataCount < offset + gridTotalLanes
    ) {
      return this.filterOverallGridRows(gridWidgets, dataCount);
    }

    if (this.hasHigherOffsetGrid(allWidgets, gridId)) {
      return gridWidgets;
    }

    if (dataCount <= offset + gridTotalLanes) {
      return gridWidgets;
    }

    return this.generateVirtualGridWidgets(
      allWidgets,
      gridWidgets,
      gridId,
      gridTotalLanes,
      dataCount,
      explicitGridType,
    );
  }

  private static computeScrollableCellBounds(
    master: AbsoluteWidgetNode,
    k: number,
    pitch: number,
    dataBounds: { x: number; y: number; width: number; height: number },
    direction: "horizontal" | "vertical",
    headerPlacement: string,
    headerHeight: number,
    headerWidth: number,
  ): { x: number; y: number; width: number; height: number } {
    const isTemplate = master.customSettings?.["cellLayout"] === "template";
    const isVert = direction === "vertical";
    const slot0 = isVert
      ? dataBounds.y + (headerPlacement === "top" ? headerHeight : 0)
      : dataBounds.x + (headerPlacement === "left" ? headerWidth : 0);
    const offsetRatioKey = isVert ? "cellOffsetYRatio" : "cellOffsetXRatio";
    const sizeRatioKey = isVert ? "cellHeightRatio" : "cellWidthRatio";
    const explicitOffsetRatio = !isTemplate
      ? Number(master.customSettings?.[offsetRatioKey])
      : NaN;
    const masterOffset = (isVert ? master.y : master.x) - slot0;
    const offset =
      Number.isFinite(explicitOffsetRatio) && explicitOffsetRatio > 0
        ? explicitOffsetRatio * pitch
        : !isTemplate && masterOffset > 0 && masterOffset < pitch
          ? masterOffset
          : 0;
    const sizeRatio = !isTemplate
      ? Number(master.customSettings?.[sizeRatioKey])
      : NaN;
    const pos = Math.round(slot0 + k * pitch + offset);
    const span =
      Number.isFinite(sizeRatio) && sizeRatio > 0
        ? Math.round(pitch * sizeRatio)
        : Math.round(pitch);

    return isVert
      ? { x: master.x, y: pos, width: master.width, height: span }
      : { x: pos, y: master.y, width: span, height: master.height };
  }

  private static createScrollableCellWidget(
    master: AbsoluteWidgetNode,
    k: number,
    pitch: number,
    dataBounds: { x: number; y: number; width: number; height: number },
    direction: "horizontal" | "vertical",
    headerPlacement: string,
    headerHeight: number,
    headerWidth: number,
    bindingMode: string,
    gridTotalLanes: number,
    explicitGridType?: "heat" | "overall",
  ): AbsoluteWidgetNode {
    const {
      x: cellX,
      y: cellY,
      width: cellW,
      height: cellH,
    } = this.computeScrollableCellBounds(
      master,
      k,
      pitch,
      dataBounds,
      direction,
      headerPlacement,
      headerHeight,
      headerWidth,
    );

    const clonedSettings = deepCopy(master.customSettings || {});
    clonedSettings["targetIndex"] = k;
    clonedSettings["gridLane"] = k;
    clonedSettings["gridMasterId"] = master.id;
    clonedSettings["bindingMode"] = bindingMode;
    if (explicitGridType) {
      clonedSettings["gridType"] = explicitGridType;
    }
    clonedSettings["showHeader"] =
      headerPlacement !== "top" &&
      headerPlacement !== "left" &&
      master.customSettings?.["showHeader"] !== false;
    clonedSettings["isHeaderWidget"] = false;
    clonedSettings["gridTotalLanes"] = gridTotalLanes;
    clonedSettings["startRowOffset"] = Math.max(
      1,
      Number(master.customSettings?.["startRowOffset"]) || 1,
    );

    const cellWidget: AbsoluteWidgetNode = {
      ...deepCopy(master),
      id: `${master.id}_grid_lane_${k}`,
      x: cellX,
      y: cellY,
      width: cellW,
      height: cellH,
      zIndex: master.zIndex,
      customSettings: clonedSettings,
    };
    if (clonedSettings["cellLayout"] === "template") {
      this.applyScrollableTemplateCellGeometry(
        cellWidget,
        master,
        clonedSettings,
        k,
        direction,
        dataBounds,
        cellX,
        cellY,
        cellW,
        cellH,
      );
    }
    return cellWidget;
  }

  private static applyScrollableTemplateCellGeometry(
    cellWidget: AbsoluteWidgetNode,
    master: AbsoluteWidgetNode,
    clonedSettings: Record<string, any>,
    laneIndex: number,
    direction: "horizontal" | "vertical",
    dataBounds: { x: number; y: number; width: number; height: number },
    cellX: number,
    cellY: number,
    cellW: number,
    cellH: number,
  ): void {
    const targetCell =
      direction === "vertical"
        ? {
            x: dataBounds.x,
            y: cellY,
            width: dataBounds.width,
            height: cellH,
          }
        : {
            x: cellX,
            y: dataBounds.y,
            width: cellW,
            height: dataBounds.height,
          };
    const ratios = LaneGridTemplateHelper.finalizeTemplateRatios(
      master,
      targetCell,
      {
        cellWidthRatio:
          typeof clonedSettings["cellWidthRatio"] === "number"
            ? clonedSettings["cellWidthRatio"]
            : master.width / (targetCell.width || 1),
        cellHeightRatio:
          typeof clonedSettings["cellHeightRatio"] === "number"
            ? clonedSettings["cellHeightRatio"]
            : master.height / (targetCell.height || 1),
        cellOffsetXRatio:
          typeof clonedSettings["cellOffsetXRatio"] === "number"
            ? clonedSettings["cellOffsetXRatio"]
            : Math.max(0, (master.x - targetCell.x) / (targetCell.width || 1)),
        cellOffsetYRatio:
          typeof clonedSettings["cellOffsetYRatio"] === "number"
            ? clonedSettings["cellOffsetYRatio"]
            : 0,
      },
    );
    const { targetBounds } =
      LaneGridTemplateHelper.computeTemplateMasterGeometry(targetCell, ratios);
    cellWidget.x = targetBounds.x;
    cellWidget.y = targetBounds.y;
    cellWidget.width = targetBounds.width;
    cellWidget.height = targetBounds.height;
    LaneGridTemplateHelper.applyTemplateCloneMetadata(
      cellWidget,
      laneIndex,
      { cellLayout: "template" } as LaneGridSession,
      master.id,
    );
  }
}
