import { AbsoluteWidgetNode } from "@app/models/settings";
import { deepCopy } from "@app/utils/clone.utils";

import { LaneGridGeometryHelper } from "./lane-grid-geometry.helper";
import { LaneGridHeaderHelper } from "./lane-grid-header.helper";
import { LaneGridLabelHelper } from "./lane-grid-label.helper";
import type { LaneGridSession } from "./lane-grid-replication.helper";
import { LaneGridStyleHelper } from "./lane-grid-style.helper";
import { LaneGridTemplateHelper } from "./lane-grid-template.helper";

/**
 * Generates a non-mutating runtime representation of a heat-data grid whose
 * row/column count adapts to match the active track/heat lane count while
 * remaining inside the grid's configured bounds.
 */
export class LaneGridExpandHelper {
  public static expandGridWidgets(
    gridWidgets: AbsoluteWidgetNode[],
    gridId: string,
    savedTotalLanes: number,
    expandedLaneCount: number,
  ): AbsoluteWidgetNode[] {
    if (!gridWidgets || gridWidgets.length === 0 || expandedLaneCount <= 0) {
      return gridWidgets || [];
    }

    const clonedWidgets = deepCopy(gridWidgets);
    const bounds = LaneGridGeometryHelper.calculateGridBounds(
      clonedWidgets,
      gridId,
    );
    if (!bounds) return gridWidgets;

    const session = LaneGridStyleHelper.buildSessionFromGridWidgets(
      gridId,
      clonedWidgets,
      expandedLaneCount,
      bounds,
    );
    if (!session) return gridWidgets;

    session.gridType = "heat";
    session.expandToMatchLaneCount = true;
    session.sourceLaneIndex = 0;

    const isHorizontal =
      session.direction === "horizontal" ||
      session.layoutOrientation === "horizontal";
    const isLanesMirrored = isHorizontal
      ? session.linkColumns !== false
      : session.mirrorRows !== false;

    const masterWidgets = clonedWidgets.filter((w) => {
      if (w.customSettings?.["isHeaderWidget"]) return false;
      const lane = Number(
        w.customSettings?.["gridLane"] ??
          w.customSettings?.["targetIndex"] ??
          0,
      );
      return lane === 0;
    });

    if (isLanesMirrored && masterWidgets.length > 0) {
      return this.expandMirroredGrid(clonedWidgets, masterWidgets, session);
    }

    return this.expandUnmirroredGrid(
      clonedWidgets,
      session,
      savedTotalLanes,
      expandedLaneCount,
      isHorizontal,
    );
  }

  private static expandMirroredMaster(
    master: AbsoluteWidgetNode,
    session: LaneGridSession,
    masterCell: any,
    headerHeight: number,
    showHeader: boolean,
    result: AbsoluteWidgetNode[],
  ): void {
    const ratios = LaneGridGeometryHelper.resolveCellRatios(
      master,
      session,
      masterCell,
      headerHeight,
    );
    const { targetBounds, offsetInCellX, offsetInCellY } =
      LaneGridGeometryHelper.computeMasterGeometry(session, masterCell, ratios);

    const updatedMaster: AbsoluteWidgetNode = {
      ...master,
      x: targetBounds.x,
      y: targetBounds.y,
      width: targetBounds.width,
      height: targetBounds.height,
      customSettings: {
        ...(master.customSettings || {}),
        gridId: session.gridId,
        gridLane: 0,
        targetIndex: 0,
        gridTotalLanes: session.totalLanes,
        gridDirection: session.direction,
        gridType: "heat",
        expandToMatchLaneCount: true,
        showHeader,
        headerPlacement: session.headerPlacement ?? "individual",
        headerHeight,
        isHeaderWidget: false,
      },
    };
    if (LaneGridTemplateHelper.isTemplateSession(session)) {
      LaneGridTemplateHelper.applyTemplateCloneMetadata(
        updatedMaster,
        0,
        session,
      );
    }
    result.push(updatedMaster);

    for (let k = 1; k < session.totalLanes; k++) {
      const targetCell = LaneGridGeometryHelper.computeLaneCellBounds(
        session,
        k,
      );
      const clonedSettings = deepCopy(updatedMaster.customSettings || {});
      clonedSettings["targetIndex"] = k;
      clonedSettings["gridLane"] = k;
      clonedSettings["gridMasterId"] = master.id;
      clonedSettings["showHeader"] = showHeader;
      clonedSettings["isHeaderWidget"] = false;

      const clonedWidget: AbsoluteWidgetNode = {
        ...deepCopy(updatedMaster),
        id: `${master.id}_grid_lane_${k}`,
        x: Math.round(targetCell.x + offsetInCellX),
        y: Math.round(targetCell.y + offsetInCellY),
        width: updatedMaster.width,
        height: updatedMaster.height,
        customSettings: clonedSettings,
      };
      if (LaneGridTemplateHelper.isTemplateSession(session)) {
        LaneGridTemplateHelper.applyTemplateCloneMetadata(
          clonedWidget,
          k,
          session,
          master.id,
        );
      }
      result.push(clonedWidget);
    }

    if (
      session.headerPlacement === "top" ||
      session.headerPlacement === "left"
    ) {
      LaneGridHeaderHelper.syncPlacementHeaderWidget(
        master,
        updatedMaster,
        session,
        headerHeight,
        result,
      );
    }
  }

  private static expandMirroredGrid(
    clonedWidgets: AbsoluteWidgetNode[],
    masterWidgets: AbsoluteWidgetNode[],
    session: LaneGridSession,
  ): AbsoluteWidgetNode[] {
    const headerHeight =
      session.headerHeight != null ? Math.max(20, session.headerHeight) : 36;
    const showHeader = session.headerPlacement === "individual";
    const masterCell = LaneGridGeometryHelper.computeLaneCellBounds(session, 0);
    const result: AbsoluteWidgetNode[] =
      session.headerPlacement === "top" || session.headerPlacement === "left"
        ? clonedWidgets.filter((w) =>
            Boolean(w.customSettings?.["isHeaderWidget"]),
          )
        : [];

    for (const master of masterWidgets) {
      this.expandMirroredMaster(
        master,
        session,
        masterCell,
        headerHeight,
        showHeader,
        result,
      );
    }

    return result;
  }

  private static expandUnmirroredGrid(
    clonedWidgets: AbsoluteWidgetNode[],
    session: LaneGridSession,
    savedTotalLanes: number,
    expandedLaneCount: number,
    isHorizontal: boolean,
  ): AbsoluteWidgetNode[] {
    const dataBounds = LaneGridLabelHelper.computeGridDataBounds(session);
    const headerH =
      session.headerPlacement === "top"
        ? Math.max(20, session.headerHeight ?? 36)
        : 0;
    const headerW =
      session.headerPlacement === "left" && isHorizontal
        ? Math.max(40, session.headerWidth ?? 200)
        : 0;
    const dataStart = isHorizontal
      ? dataBounds.x + headerW
      : dataBounds.y + headerH;
    const scaleRatio =
      savedTotalLanes > 0 ? savedTotalLanes / expandedLaneCount : 1;

    const kept: AbsoluteWidgetNode[] = [];
    const byLane = new Map<number, AbsoluteWidgetNode[]>();

    for (const w of clonedWidgets) {
      if (w.customSettings?.["isHeaderWidget"]) {
        if (w.customSettings) {
          w.customSettings["gridTotalLanes"] = expandedLaneCount;
          w.customSettings["expandToMatchLaneCount"] = true;
        }
        kept.push(w);
        continue;
      }

      const lane = Number(
        w.customSettings?.["gridLane"] ??
          w.customSettings?.["targetIndex"] ??
          0,
      );
      if (lane >= expandedLaneCount) continue;

      if (isHorizontal) {
        w.x = Math.round(dataStart + (w.x - dataStart) * scaleRatio);
        w.width = Math.max(10, Math.round(w.width * scaleRatio));
      } else {
        w.y = Math.round(dataStart + (w.y - dataStart) * scaleRatio);
        w.height = Math.max(10, Math.round(w.height * scaleRatio));
      }
      if (w.customSettings) {
        w.customSettings["gridTotalLanes"] = expandedLaneCount;
        w.customSettings["expandToMatchLaneCount"] = true;
      }
      kept.push(w);

      const list = byLane.get(lane) || [];
      list.push(w);
      byLane.set(lane, list);
    }

    const templateLane = byLane.has(0)
      ? 0
      : Math.min(...Array.from(byLane.keys()));
    const templates = byLane.get(templateLane) || [];
    if (templates.length === 0) {
      return kept;
    }

    const templateCell = LaneGridGeometryHelper.computeLaneCellBounds(
      session,
      templateLane,
    );
    for (let k = 0; k < expandedLaneCount; k++) {
      if (byLane.has(k)) continue;
      const targetCell = LaneGridGeometryHelper.computeLaneCellBounds(
        session,
        k,
      );
      const dx = targetCell.x - templateCell.x;
      const dy = targetCell.y - templateCell.y;

      for (const tpl of templates) {
        const masterId = tpl.customSettings?.["gridMasterId"] || tpl.id;
        const clonedSettings = deepCopy(tpl.customSettings || {});
        clonedSettings["gridLane"] = k;
        clonedSettings["targetIndex"] = k;
        clonedSettings["gridMasterId"] = masterId;
        clonedSettings["gridTotalLanes"] = expandedLaneCount;
        clonedSettings["expandToMatchLaneCount"] = true;
        clonedSettings["isHeaderWidget"] = false;

        kept.push({
          ...deepCopy(tpl),
          id: `${masterId}_grid_lane_${k}`,
          x: Math.round(tpl.x + dx),
          y: Math.round(tpl.y + dy),
          customSettings: clonedSettings,
        });
      }
    }

    return kept;
  }
}
