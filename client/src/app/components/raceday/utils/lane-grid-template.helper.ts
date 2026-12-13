import { AbsoluteWidgetNode } from "@app/models/settings";

import type {
  LaneGridBounds,
  LaneGridSession,
} from "./lane-grid-replication.helper";

const LANE_BOUND_ELIGIBLE_WIDGET_TYPES = new Set<string>([
  "lap-bar-chart",
  "lap-history-list",
  "race-line-graph",
]);

/**
 * Helper for template-row grid layouts (`cellLayout === "template"`), where
 * any elemental widgets placed inside Lane 1's card are adopted and mirrored
 * across all lanes while preserving relative 2D card geometry.
 */
export class LaneGridTemplateHelper {
  public static isTemplateSession(
    session?: Partial<LaneGridSession> | null,
  ): boolean {
    return session?.cellLayout === "template";
  }

  public static isTemplateGridWidgets(
    widgets: AbsoluteWidgetNode[] | undefined,
  ): boolean {
    if (!widgets || widgets.length === 0) return false;
    return widgets.some(
      (w) =>
        w.customSettings?.["cellLayout"] === "template" ||
        w.customSettings?.["collapsibleRows"] === true,
    );
  }

  public static isMasterAdoptableWidget(
    widget: AbsoluteWidgetNode,
    session: LaneGridSession,
  ): boolean {
    if (!widget || widget.customSettings?.["isHeaderWidget"]) return false;
    if (this.isTemplateSession(session)) {
      return true;
    }
    return (
      widget.widgetType === "lane-column" ||
      widget.widgetType.startsWith("custom:")
    );
  }

  /**
   * True when a widget inside a template grid row should auto-measure its DOM
   * height and push sibling widgets below it within the same lane card.
   */
  public static isTemplateChildExpandWithContent(
    widget: AbsoluteWidgetNode | null | undefined,
  ): boolean {
    if (!widget || widget.customSettings?.["isHeaderWidget"]) return false;
    const s = widget.customSettings;
    if (!s || s["cellLayout"] !== "template") return false;
    if (s["widgetExpandWithContent"] === true) return true;
    if (
      widget.widgetType === "lap-history-list" &&
      s["widgetExpandWithContent"] !== false &&
      s["expandWithContent"] !== false
    ) {
      return true;
    }
    return false;
  }

  public static applyTemplateCloneMetadata(
    widget: AbsoluteWidgetNode,
    laneIndex: number,
    session: LaneGridSession,
    masterId?: string,
  ): void {
    if (!widget.customSettings) {
      widget.customSettings = {};
    }
    const s = widget.customSettings;
    s["cellLayout"] = session.cellLayout || "template";
    if (session.collapsibleRows !== undefined) {
      s["collapsibleRows"] = Boolean(session.collapsibleRows);
    }
    if (session.collapsedRowHeight != null) {
      s["collapsedRowHeight"] = Number(session.collapsedRowHeight);
    }
    if (session.rowGap != null) {
      s["rowGap"] = Number(session.rowGap);
    }
    if (session.heatSource) {
      s["heatSource"] = session.heatSource;
    }
    if (session.rowClickAction) {
      s["rowClickAction"] = session.rowClickAction;
    }
    s["targetIndex"] = laneIndex;
    s["gridLane"] = laneIndex;
    if (masterId) {
      s["gridMasterId"] = masterId;
    }

    if (
      LANE_BOUND_ELIGIBLE_WIDGET_TYPES.has(widget.widgetType) &&
      s["driverSource"] !== "leader"
    ) {
      s["driverSource"] = "lane";
    }
  }

  public static buildSessionOptionFields(
    session: LaneGridSession,
    existingSettings?: Record<string, any>,
  ): Record<string, any> {
    const out: Record<string, any> = {};
    const expandLane =
      session.expandToMatchLaneCount ??
      existingSettings?.["expandToMatchLaneCount"];
    if (expandLane !== undefined) {
      out["expandToMatchLaneCount"] = Boolean(expandLane);
    }
    const expandContent =
      session.expandWithContent ?? existingSettings?.["expandWithContent"];
    if (expandContent !== undefined) {
      out["expandWithContent"] = Boolean(expandContent);
    }
    const cellLayout = session.cellLayout ?? existingSettings?.["cellLayout"];
    if (cellLayout === "template") {
      out["cellLayout"] = "template";
    }
    const collapsible =
      session.collapsibleRows ?? existingSettings?.["collapsibleRows"];
    if (collapsible !== undefined) {
      out["collapsibleRows"] = Boolean(collapsible);
    }
    const collapsedH =
      session.collapsedRowHeight ?? existingSettings?.["collapsedRowHeight"];
    if (collapsedH != null) {
      out["collapsedRowHeight"] = Number(collapsedH);
    }
    const rowGap = session.rowGap ?? existingSettings?.["rowGap"];
    if (rowGap != null) {
      out["rowGap"] = Number(rowGap);
    }
    const heatSource = session.heatSource ?? existingSettings?.["heatSource"];
    if (heatSource) {
      out["heatSource"] = heatSource;
    }
    const rowClick =
      session.rowClickAction ?? existingSettings?.["rowClickAction"];
    if (rowClick) {
      out["rowClickAction"] = rowClick;
    }
    return out;
  }

  public static updateTemplateWidgetRatios(
    widget: AbsoluteWidgetNode,
    masterCell: LaneGridBounds,
  ): void {
    if (!widget.customSettings) {
      widget.customSettings = {};
    }
    const cellW = masterCell.width > 0 ? masterCell.width : 1;
    const cellH = masterCell.height > 0 ? masterCell.height : 1;
    widget.customSettings["cellWidthRatio"] = widget.width / cellW;
    widget.customSettings["cellOffsetXRatio"] =
      (widget.x - masterCell.x) / cellW;
    widget.customSettings["cellHeightRatio"] = widget.height / cellH;
    widget.customSettings["cellOffsetYRatio"] =
      (widget.y - masterCell.y) / cellH;
  }

  public static finalizeTemplateRatios(
    masterWidget: AbsoluteWidgetNode,
    masterCell: LaneGridBounds,
    ratios: {
      cellWidthRatio?: number;
      cellHeightRatio?: number;
      cellOffsetXRatio?: number;
      cellOffsetYRatio?: number;
    },
  ): {
    cellWidthRatio: number;
    cellHeightRatio: number;
    cellOffsetXRatio: number;
    cellOffsetYRatio: number;
  } {
    const cellW = masterCell.width > 0 ? masterCell.width : 1;
    const cellH = masterCell.height > 0 ? masterCell.height : 1;
    const offsetX =
      ratios.cellOffsetXRatio == null ||
      isNaN(ratios.cellOffsetXRatio) ||
      ratios.cellOffsetXRatio < 0
        ? Math.max(0, (masterWidget.x - masterCell.x) / cellW)
        : ratios.cellOffsetXRatio;
    const offsetY =
      ratios.cellOffsetYRatio == null ||
      isNaN(ratios.cellOffsetYRatio) ||
      ratios.cellOffsetYRatio < 0
        ? Math.max(0, (masterWidget.y - masterCell.y) / cellH)
        : ratios.cellOffsetYRatio;

    return {
      cellWidthRatio: Math.max(
        0.001,
        ratios.cellWidthRatio ?? masterWidget.width / cellW,
      ),
      cellHeightRatio: Math.max(
        0.001,
        ratios.cellHeightRatio ?? masterWidget.height / cellH,
      ),
      cellOffsetXRatio: Math.max(0, offsetX),
      cellOffsetYRatio: Math.max(0, offsetY),
    };
  }

  public static computeTemplateMasterGeometry(
    masterCell: LaneGridBounds,
    ratios: {
      cellWidthRatio: number;
      cellHeightRatio: number;
      cellOffsetXRatio: number;
      cellOffsetYRatio: number;
    },
  ): {
    targetBounds: LaneGridBounds;
    offsetInCellX: number;
    offsetInCellY: number;
  } {
    const cellW = masterCell.width > 0 ? masterCell.width : 1;
    const cellH = masterCell.height > 0 ? masterCell.height : 1;
    const targetWidth = Math.max(10, Math.round(cellW * ratios.cellWidthRatio));
    const targetHeight = Math.max(
      4,
      Math.round(cellH * ratios.cellHeightRatio),
    );
    const targetX = Math.max(
      masterCell.x,
      Math.round(masterCell.x + cellW * ratios.cellOffsetXRatio),
    );
    const targetY = Math.max(
      masterCell.y,
      Math.round(masterCell.y + cellH * ratios.cellOffsetYRatio),
    );

    return {
      targetBounds: {
        x: targetX,
        y: targetY,
        width: targetWidth,
        height: targetHeight,
      },
      offsetInCellX: Math.max(0, targetX - masterCell.x),
      offsetInCellY: Math.max(0, targetY - masterCell.y),
    };
  }

  public static extractTemplateSessionOptions(
    gridWidgets: AbsoluteWidgetNode[],
  ): Partial<LaneGridSession> {
    if (!gridWidgets || gridWidgets.length === 0) return {};
    const first = gridWidgets[0];
    const s = first?.customSettings || {};
    const isTemplate = this.isTemplateGridWidgets(gridWidgets);
    return {
      cellLayout: isTemplate ? "template" : "columns",
      collapsibleRows: gridWidgets.some(
        (w) => w.customSettings?.["collapsibleRows"] === true,
      ),
      collapsedRowHeight:
        s["collapsedRowHeight"] != null
          ? Number(s["collapsedRowHeight"])
          : undefined,
      rowGap: s["rowGap"] != null ? Number(s["rowGap"]) : undefined,
      heatSource:
        s["heatSource"] === "selected"
          ? "selected"
          : s["heatSource"] === "current"
            ? "current"
            : undefined,
      rowClickAction:
        s["rowClickAction"] === "driver-results" ? "driver-results" : undefined,
    };
  }
}
