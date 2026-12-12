import { AbsoluteWidgetNode } from "@app/models/settings";

import {
  LaneGridBounds,
  LaneGridSession,
} from "./lane-grid-replication.helper";
import { LaneGridTemplateHelper } from "./lane-grid-template.helper";

export interface TemplateGridRowToggle {
  gridId: string;
  rowKey: number;
  rowIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  isCollapsed: boolean;
}

export interface TemplateGridFlowOutput {
  cellWidgets: AbsoluteWidgetNode[];
  contentHeight: number;
  rowToggles: TemplateGridRowToggle[];
}

interface RowGroup {
  rowKey: number;
  widgets: AbsoluteWidgetNode[];
  baseY: number;
  origHeight: number;
  minX: number;
  maxWidth: number;
}

/**
 * Runtime layout and accordion collapse engine for vertical multi-widget
 * template grids (`cellLayout === "template"` or `collapsibleRows === true`).
 */
export class RacedayGridTemplateFlowHelper {
  public static isTemplateFlowActive(
    widgets: AbsoluteWidgetNode[],
    session: LaneGridSession,
  ): boolean {
    if (session.direction !== "vertical") return false;
    return (
      session.cellLayout === "template" ||
      session.collapsibleRows === true ||
      LaneGridTemplateHelper.isTemplateGridWidgets(widgets)
    );
  }

  public static isRowCollapsed(
    host: any,
    gridId: string,
    rowKey: number,
    rowIndex: number,
  ): boolean {
    const state: Map<number, boolean> | undefined =
      host?._collapsedGridRows?.get?.(gridId);
    if (state && state.has(rowKey)) {
      return Boolean(state.get(rowKey));
    }
    return rowIndex > 0;
  }

  public static toggleGridRow(
    host: any,
    gridId: string,
    rowKey: number,
    defaultCollapsed: boolean,
  ): boolean {
    if (!host) return false;
    if (!host._collapsedGridRows) {
      host._collapsedGridRows = new Map<string, Map<number, boolean>>();
    }
    let gridMap: Map<number, boolean> | undefined =
      host._collapsedGridRows.get(gridId);
    if (!gridMap) {
      gridMap = new Map<number, boolean>();
      host._collapsedGridRows.set(gridId, gridMap);
    }
    const curr = gridMap.has(rowKey) ? gridMap.get(rowKey)! : defaultCollapsed;
    const next = !curr;
    gridMap.set(rowKey, next);
    return next;
  }

  public static computeMeasuredWidgetHeight(
    host: any,
    widgetId: string,
  ): number | undefined {
    const val = host?._flowMeasuredHeights?.get?.(widgetId);
    return typeof val === "number" && val > 0 ? val : undefined;
  }

  public static applyTemplateRowFlow(
    host: any,
    cellWidgets: AbsoluteWidgetNode[],
    session: LaneGridSession,
    dataBounds: LaneGridBounds,
    fallbackContentHeight: number,
  ): TemplateGridFlowOutput {
    if (!cellWidgets || cellWidgets.length === 0) {
      return {
        cellWidgets: cellWidgets || [],
        contentHeight: fallbackContentHeight,
        rowToggles: [],
      };
    }

    const groups = this.groupRowsByLane(cellWidgets);
    if (groups.length === 0) {
      return {
        cellWidgets,
        contentHeight: fallbackContentHeight,
        rowToggles: [],
      };
    }

    const headerOffsetY =
      session.headerPlacement === "top" ? session.headerHeight || 36 : 0;
    const viewportTopY = dataBounds.y + headerOffsetY;
    const isCollapsible = Boolean(
      session.collapsibleRows ??
      cellWidgets.some((w) => w.customSettings?.["collapsibleRows"] === true),
    );
    const collapsedH = Math.max(
      36,
      Number(
        session.collapsedRowHeight ??
          cellWidgets[0]?.customSettings?.["collapsedRowHeight"] ??
          56,
      ),
    );
    const rowGap = Math.max(
      0,
      Number(session.rowGap ?? cellWidgets[0]?.customSettings?.["rowGap"] ?? 0),
    );

    const outWidgets: AbsoluteWidgetNode[] = [];
    const rowToggles: TemplateGridRowToggle[] = [];
    let cursorY = groups[0].baseY;

    for (let idx = 0; idx < groups.length; idx++) {
      const grp = groups[idx];
      const collapsed =
        isCollapsible &&
        this.isRowCollapsed(host, session.gridId, grp.rowKey, idx);
      const laidOut = collapsed
        ? this.layoutCollapsedRow(grp, cursorY, collapsedH)
        : this.layoutExpandedRow(host, grp, cursorY, collapsedH, isCollapsible);

      outWidgets.push(...laidOut.widgets);
      if (isCollapsible) {
        rowToggles.push({
          gridId: session.gridId,
          rowKey: grp.rowKey,
          rowIndex: idx,
          x: grp.minX - dataBounds.x,
          y: cursorY - viewportTopY,
          width: grp.maxWidth,
          height: collapsedH,
          isCollapsed: collapsed,
        });
      }
      cursorY += laidOut.rowHeight + rowGap;
    }

    const totalUsed =
      Math.max(0, cursorY - rowGap - viewportTopY) +
      Math.max(0, groups[0].baseY - viewportTopY > 0 ? 0 : 0);

    return {
      cellWidgets: outWidgets,
      contentHeight: Math.max(1, Math.round(totalUsed)),
      rowToggles,
    };
  }

  public static resolveDescriptorFlow(
    host: any,
    allGridWidgets: AbsoluteWidgetNode[],
    rawCellWidgets: AbsoluteWidgetNode[],
    session: LaneGridSession,
    dataBounds: LaneGridBounds,
    contentHeight: number,
  ): TemplateGridFlowOutput {
    const isEditor = Boolean(
      (typeof host?.isUIEditorMode === "function"
        ? host.isUIEditorMode()
        : host?.isUIEditorMode) || host?.isLayoutCustomizing,
    );
    if (isEditor || !this.isTemplateFlowActive(allGridWidgets, session)) {
      return {
        cellWidgets: rawCellWidgets,
        contentHeight,
        rowToggles: [],
      };
    }
    return this.applyTemplateRowFlow(
      host,
      rawCellWidgets,
      session,
      dataBounds,
      contentHeight,
    );
  }

  public static computeTemplateGridHeight(
    host: any,
    gridWidgets: AbsoluteWidgetNode[],
    session: LaneGridSession,
    dataBounds: LaneGridBounds,
    fallbackContentHeight: number,
  ): number {
    const cellWidgets = gridWidgets.filter(
      (w) => !w.customSettings?.["isHeaderWidget"],
    );
    const res = this.applyTemplateRowFlow(
      host,
      cellWidgets,
      session,
      dataBounds,
      fallbackContentHeight,
    );
    const labelExtra =
      session.gridLabelPosition === "top" ||
      session.gridLabelPosition === "bottom"
        ? Number(session.gridLabelSize) || 40
        : 0;
    const headerExtra =
      session.headerPlacement === "top" ? session.headerHeight || 36 : 0;
    return res.contentHeight + labelExtra + headerExtra;
  }

  private static groupRowsByLane(
    cellWidgets: AbsoluteWidgetNode[],
  ): RowGroup[] {
    const map = new Map<number, AbsoluteWidgetNode[]>();
    for (const w of cellWidgets) {
      const rowKey = Number(
        w.customSettings?.["gridLane"] ??
          w.customSettings?.["targetIndex"] ??
          0,
      );
      const list = map.get(rowKey) || [];
      list.push(w);
      map.set(rowKey, list);
    }

    const groups: RowGroup[] = [];
    for (const [rowKey, widgets] of map.entries()) {
      const baseY = Math.min(...widgets.map((w) => w.y));
      const maxBottom = Math.max(...widgets.map((w) => w.y + w.height));
      const minX = Math.min(...widgets.map((w) => w.x));
      const maxRight = Math.max(...widgets.map((w) => w.x + w.width));
      groups.push({
        rowKey,
        widgets,
        baseY,
        origHeight: Math.max(1, maxBottom - baseY),
        minX,
        maxWidth: Math.max(40, maxRight - minX),
      });
    }

    return groups.sort((a, b) => a.baseY - b.baseY || a.rowKey - b.rowKey);
  }

  private static isRowBackgroundWidget(
    w: AbsoluteWidgetNode,
    group: RowGroup,
  ): boolean {
    return Boolean(
      w.customSettings?.["decorative"] &&
      w.height >= group.origHeight - 12 &&
      w.width >= group.maxWidth * 0.7,
    );
  }

  private static layoutCollapsedRow(
    group: RowGroup,
    targetY: number,
    collapsedH: number,
  ): { widgets: AbsoluteWidgetNode[]; rowHeight: number } {
    const dy = targetY - group.baseY;
    const out: AbsoluteWidgetNode[] = [];

    for (const w of group.widgets) {
      const relY = w.y - group.baseY;
      const isBg = this.isRowBackgroundWidget(w, group);
      const hideWidget = !isBg && relY >= collapsedH;
      out.push({
        ...w,
        y: w.y + dy,
        height: isBg ? collapsedH : w.height,
        customSettings: {
          ...(w.customSettings || {}),
          _hiddenByCollapse: hideWidget,
        },
      });
    }

    return { widgets: out, rowHeight: collapsedH };
  }

  private static layoutExpandedRow(
    host: any,
    group: RowGroup,
    targetY: number,
    collapsedH: number,
    isCollapsible: boolean,
  ): { widgets: AbsoluteWidgetNode[]; rowHeight: number } {
    const dy = targetY - group.baseY;
    const bgWidgets: AbsoluteWidgetNode[] = [];
    const contentWidgets: AbsoluteWidgetNode[] = [];
    for (const w of group.widgets) {
      if (this.isRowBackgroundWidget(w, group)) {
        bgWidgets.push(w);
      } else {
        contentWidgets.push(w);
      }
    }

    contentWidgets.sort((a, b) => a.y - b.y || a.x - b.x);
    const expandedRects: {
      origTop: number;
      origBottom: number;
      origX: number;
      origRight: number;
      delta: number;
    }[] = [];

    let maxRelBottom = 0;
    let origMaxRelBottom = 0;
    const positionedContent: AbsoluteWidgetNode[] = [];

    for (const w of contentWidgets) {
      const relTop = w.y - group.baseY;
      const relBottom = relTop + w.height;
      origMaxRelBottom = Math.max(origMaxRelBottom, relBottom);

      let shift = 0;
      for (const prev of expandedRects) {
        const horizOverlap = !(
          w.x + w.width <= prev.origX + 2 || w.x >= prev.origRight - 2
        );
        if (relTop >= prev.origBottom - 4 && horizOverlap) {
          shift += prev.delta;
        }
      }

      const measuredH = LaneGridTemplateHelper.isTemplateChildExpandWithContent(
        w,
      )
        ? this.computeMeasuredWidgetHeight(host, w.id)
        : undefined;
      const finalH =
        measuredH != null ? Math.max(24, Math.ceil(measuredH)) : w.height;
      const delta = finalH - w.height;
      if (delta !== 0) {
        expandedRects.push({
          origTop: relTop,
          origBottom: relBottom,
          origX: w.x,
          origRight: w.x + w.width,
          delta,
        });
      }

      const newRelTop = relTop + shift;
      maxRelBottom = Math.max(maxRelBottom, newRelTop + finalH);
      positionedContent.push({
        ...w,
        y: group.baseY + newRelTop + dy,
        height: finalH,
        customSettings: {
          ...(w.customSettings || {}),
          _hiddenByCollapse: false,
        },
      });
    }

    const bottomPad = Math.max(0, group.origHeight - origMaxRelBottom);
    const minRowH = isCollapsible ? collapsedH : 40;
    const rowHeight = Math.max(minRowH, Math.round(maxRelBottom + bottomPad));

    const positionedBg = bgWidgets.map((bg) => ({
      ...bg,
      y: bg.y + dy,
      height: rowHeight,
      customSettings: {
        ...(bg.customSettings || {}),
        _hiddenByCollapse: false,
      },
    }));

    return {
      widgets: [...positionedBg, ...positionedContent],
      rowHeight,
    };
  }
}
