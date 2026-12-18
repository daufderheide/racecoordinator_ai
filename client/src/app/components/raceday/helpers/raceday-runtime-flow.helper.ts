import { LaneGridLabelHelper } from "@app/components/raceday/utils/lane-grid-label.helper";
import {
  LaneGridBounds,
  LaneGridReplicationHelper,
} from "@app/components/raceday/utils/lane-grid-replication.helper";
import { RacedayGridTemplateFlowHelper } from "@app/components/raceday/utils/raceday-grid-template-flow.helper";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { deepCopy } from "@app/utils/clone.utils";

export interface RuntimeGridTransform {
  yShift: number;
  heightDelta: number;
}

interface ExpandingItem {
  kind: "grid" | "widget";
  id: string;
  origX: number;
  origY: number;
  origWidth: number;
  origHeight: number;
  origBottom: number;
  targetHeight: number;
}

interface ExpandingBand {
  origTop: number;
  origBottom: number;
  minX: number;
  maxX: number;
  targetBottom: number;
  delta: number;
  items: ExpandingItem[];
}

export interface RuntimeFlowResult {
  nonGridWidgets: AbsoluteWidgetNode[];
  gridTransforms: Map<string, RuntimeGridTransform>;
  effectiveBaseHeight: number;
  hasFlow: boolean;
}

export class RacedayRuntimeFlowHelper {
  public static resetBaseline(host: any): void {
    host._flowBaseWidgets = null;
    host._flowBaseHeight = null;
    host._flowBaseDynamicHeight = false;
    host._flowMeasuredHeights = new Map<string, number>();
    host._flowLastResult = null;
  }

  public static ensureBaseline(host: any): {
    widgets: AbsoluteWidgetNode[];
    baseHeight: number;
    dynamicHeight: boolean;
  } {
    const isUiEditor = Boolean(
      typeof host?.isUIEditorMode === "function"
        ? host.isUIEditorMode()
        : host?.isUIEditorMode,
    );
    const source = isUiEditor
      ? host.layout || host.currentRacedayLayout
      : host.currentRacedayLayout || host.layout;
    if (!host._flowBaseWidgets && source?.widgets) {
      host._flowBaseWidgets = deepCopy(source.widgets);
      host._flowBaseHeight = Number(source.baseHeight) || 1080;
      host._flowBaseDynamicHeight = Boolean(
        source.dynamicHeight || source.aspectRatio === "dynamic",
      );
    }
    if (!host._flowMeasuredHeights) {
      host._flowMeasuredHeights = new Map<string, number>();
    }
    return {
      widgets: host._flowBaseWidgets || [],
      baseHeight: host._flowBaseHeight || 1080,
      dynamicHeight: Boolean(host._flowBaseDynamicHeight),
    };
  }

  public static getMeasuredWidgetHeight(
    host: any,
    widgetId: string,
  ): number | undefined {
    const map: Map<string, number> | undefined = host?._flowMeasuredHeights;
    return map?.get(widgetId);
  }

  public static setMeasuredWidgetHeight(
    host: any,
    widgetId: string,
    heightPx: number,
  ): boolean {
    if (!widgetId || !Number.isFinite(heightPx) || heightPx <= 0) {
      return false;
    }
    if (!host._flowMeasuredHeights) {
      host._flowMeasuredHeights = new Map<string, number>();
    }
    const rounded = Math.ceil(heightPx);
    const prev = host._flowMeasuredHeights.get(widgetId);
    if (prev === rounded) {
      return false;
    }
    host._flowMeasuredHeights.set(widgetId, rounded);
    return true;
  }

  public static hasAnyExpandWithContent(
    widgets: AbsoluteWidgetNode[],
  ): boolean {
    if (!widgets || widgets.length === 0) return false;
    return widgets.some(
      (w) => w?.customSettings?.["expandWithContent"] === true,
    );
  }

  public static computeFlowResult(
    host: any,
    baseWidgets: AbsoluteWidgetNode[],
    baseHeight: number,
    dynamicHeight: boolean = false,
  ): RuntimeFlowResult {
    const emptyNonGrid = baseWidgets.filter(
      (w) => !w.customSettings?.["gridId"],
    );
    const hasExpanding = this.hasAnyExpandWithContent(baseWidgets);
    if (!hasExpanding && !dynamicHeight) {
      return {
        nonGridWidgets: emptyNonGrid,
        gridTransforms: new Map(),
        effectiveBaseHeight: baseHeight,
        hasFlow: false,
      };
    }

    const { items, seenGrids } = this.collectExpandingItems(host, baseWidgets);
    if (items.length === 0 && !dynamicHeight) {
      return {
        nonGridWidgets: emptyNonGrid,
        gridTransforms: new Map(),
        effectiveBaseHeight: baseHeight,
        hasFlow: false,
      };
    }

    const bands = this.groupItemsIntoBands(items);
    const gridTransforms = this.buildGridTransforms(
      bands,
      seenGrids,
      baseWidgets,
    );
    const nonGridWidgets = this.buildFlowedNonGridWidgets(
      host,
      bands,
      baseWidgets,
    );
    const totalDelta = bands.reduce((acc, b) => acc + b.delta, 0);
    const actualMaxBottom = this.computeMaxBottom(
      nonGridWidgets,
      gridTransforms,
      seenGrids,
      baseWidgets,
    );
    const effectiveBaseHeight = dynamicHeight
      ? Math.max(400, actualMaxBottom + 40, baseHeight + totalDelta)
      : Math.max(200, baseHeight + totalDelta, actualMaxBottom);

    return {
      nonGridWidgets,
      gridTransforms,
      effectiveBaseHeight,
      hasFlow: true,
    };
  }

  private static computeMaxBottom(
    nonGridWidgets: AbsoluteWidgetNode[],
    gridTransforms: Map<string, RuntimeGridTransform>,
    seenGrids: Set<string>,
    baseWidgets: AbsoluteWidgetNode[],
  ): number {
    let maxBottom = 0;
    for (const w of nonGridWidgets) {
      if (w.widgetType === "countdown") continue;
      const bottom = (Number(w.y) || 0) + (Number(w.height) || 0);
      if (bottom > maxBottom) maxBottom = bottom;
    }
    for (const gridId of seenGrids) {
      const bounds = LaneGridReplicationHelper.calculateGridBounds(
        baseWidgets,
        gridId,
      );
      if (!bounds) continue;
      const tr = gridTransforms.get(gridId);
      const bottom =
        bounds.y +
        (tr?.yShift || 0) +
        Math.max(1, bounds.height + (tr?.heightDelta || 0));
      if (bottom > maxBottom) maxBottom = bottom;
    }
    return maxBottom;
  }

  private static collectExpandingItems(
    host: any,
    baseWidgets: AbsoluteWidgetNode[],
  ): { items: ExpandingItem[]; seenGrids: Set<string> } {
    const items: ExpandingItem[] = [];
    const seenGrids = new Set<string>();
    const measuredHeights: Map<string, number> =
      host._flowMeasuredHeights || new Map<string, number>();

    for (const w of baseWidgets) {
      const s = w.customSettings;
      const gridId = s?.["gridId"];
      if (gridId) {
        if (seenGrids.has(gridId)) continue;
        seenGrids.add(gridId);
        const gridItem = this.buildExpandingGridItem(host, baseWidgets, gridId);
        if (gridItem) items.push(gridItem);
      } else if (s?.["expandWithContent"] === true) {
        const measured = measuredHeights.get(w.id);
        const targetHeight = Math.max(
          24,
          Math.round(measured != null ? measured : w.height),
        );
        items.push({
          kind: "widget",
          id: w.id,
          origX: w.x,
          origY: w.y,
          origWidth: w.width,
          origHeight: w.height,
          origBottom: w.y + w.height,
          targetHeight,
        });
      }
    }
    return { items, seenGrids };
  }

  private static buildGridTransforms(
    bands: ExpandingBand[],
    seenGrids: Set<string>,
    baseWidgets: AbsoluteWidgetNode[],
  ): Map<string, RuntimeGridTransform> {
    const gridTransforms = new Map<string, RuntimeGridTransform>();
    for (const b of bands) {
      for (const item of b.items) {
        if (item.kind !== "grid") continue;
        let yShift = 0;
        for (const other of bands) {
          if (other.origBottom <= item.origY) yShift += other.delta;
        }
        gridTransforms.set(item.id, {
          yShift,
          heightDelta: item.targetHeight - item.origHeight,
        });
      }
    }

    for (const gridId of seenGrids) {
      if (gridTransforms.has(gridId)) continue;
      const bounds = LaneGridReplicationHelper.calculateGridBounds(
        baseWidgets,
        gridId,
      );
      if (!bounds) continue;
      let yShift = 0;
      for (const b of bands) {
        if (bounds.y >= b.origBottom) yShift += b.delta;
      }
      if (yShift !== 0) {
        gridTransforms.set(gridId, { yShift, heightDelta: 0 });
      }
    }
    return gridTransforms;
  }

  private static buildFlowedNonGridWidgets(
    host: any,
    bands: ExpandingBand[],
    baseWidgets: AbsoluteWidgetNode[],
  ): AbsoluteWidgetNode[] {
    const measuredHeights: Map<string, number> =
      host._flowMeasuredHeights || new Map<string, number>();
    const bandByWidgetId = new Map<string, ExpandingBand>();
    const expandingWidgetIds = new Set<string>();
    for (const b of bands) {
      for (const item of b.items) {
        if (item.kind === "widget") {
          bandByWidgetId.set(item.id, b);
          expandingWidgetIds.add(item.id);
        }
      }
    }

    const nonGridWidgets: AbsoluteWidgetNode[] = [];
    for (const w of baseWidgets) {
      if (w.customSettings?.["gridId"]) continue;
      const cloned: AbsoluteWidgetNode = deepCopy(w);
      let yShift = 0;
      let heightDelta = 0;
      const ownBand = bandByWidgetId.get(w.id);

      for (const b of bands) {
        if (ownBand === b) continue;
        const encloses =
          !expandingWidgetIds.has(w.id) &&
          w.x < b.maxX &&
          w.x + w.width > b.minX &&
          w.y <= b.origTop &&
          w.y + w.height >= b.origBottom;
        if (encloses) heightDelta += b.delta;
        else if (w.y >= b.origBottom) yShift += b.delta;
      }

      cloned.y = w.y + yShift;
      if (ownBand && ownBand.items.length > 1) {
        const alignedHeight = Math.max(24, ownBand.targetBottom - w.y);
        cloned.height = alignedHeight;
        cloned.customSettings = {
          ...(cloned.customSettings || {}),
          _flowBandMinHeight: alignedHeight,
        };
      } else if (ownBand) {
        const measured = measuredHeights.get(w.id);
        cloned.height = Math.max(
          24,
          Math.round(measured != null ? measured : w.height),
        );
      } else if (heightDelta !== 0) {
        cloned.height = Math.max(24, w.height + heightDelta);
      }
      nonGridWidgets.push(cloned);
    }
    return nonGridWidgets;
  }

  private static buildExpandingGridItem(
    host: any,
    baseWidgets: AbsoluteWidgetNode[],
    gridId: string,
  ): ExpandingItem | null {
    const gridWidgets = baseWidgets.filter(
      (w) => w.customSettings?.["gridId"] === gridId,
    );
    if (gridWidgets.length === 0) return null;
    const isHorizontal = gridWidgets.some(
      (w) =>
        w.customSettings?.["gridDirection"] === "horizontal" ||
        w.customSettings?.["layoutOrientation"] === "horizontal",
    );
    const isExpandWithContent =
      !isHorizontal &&
      gridWidgets.some((w) => w.customSettings?.["expandWithContent"] === true);
    if (!isExpandWithContent) return null;

    const bounds: LaneGridBounds | null =
      LaneGridReplicationHelper.calculateGridBounds(baseWidgets, gridId);
    if (!bounds) return null;

    const { session } = host.buildGridSession(gridId, gridWidgets, bounds);
    session.expandWithContent = true;
    const dataBounds = LaneGridLabelHelper.computeGridDataBounds(session);
    const availHeight =
      session.headerPlacement === "top"
        ? Math.max(0, dataBounds.height - (session.headerHeight || 36))
        : dataBounds.height;
    const dataCount = LaneGridReplicationHelper.getGridDataCount(
      baseWidgets,
      gridId,
      host,
    );
    const dims = LaneGridReplicationHelper.computeGridDimensions(
      session,
      dataBounds,
      dataCount,
      baseWidgets,
    );
    let effectiveContentH = dims.contentHeight;
    if (
      RacedayGridTemplateFlowHelper.isTemplateFlowActive(gridWidgets, session)
    ) {
      const expandedWidgets =
        LaneGridReplicationHelper.generateScrollableGridWidgets(
          baseWidgets,
          gridId,
          dataCount,
        );
      effectiveContentH = RacedayGridTemplateFlowHelper.applyTemplateRowFlow(
        host,
        expandedWidgets.filter((w) => !w.customSettings?.["isHeaderWidget"]),
        session,
        dataBounds,
        dims.contentHeight,
      ).contentHeight;
    }
    const headerOverhead = bounds.height - availHeight;
    const targetHeight = Math.max(
      headerOverhead + 1,
      headerOverhead + effectiveContentH,
    );

    return {
      kind: "grid",
      id: gridId,
      origX: bounds.x,
      origY: bounds.y,
      origWidth: bounds.width,
      origHeight: bounds.height,
      origBottom: bounds.y + bounds.height,
      targetHeight,
    };
  }

  private static groupItemsIntoBands(items: ExpandingItem[]): ExpandingBand[] {
    const sorted = [...items].sort((a, b) => a.origY - b.origY);
    const bands: ExpandingBand[] = [];
    for (const item of sorted) {
      const last = bands[bands.length - 1];
      if (
        last &&
        item.origY < last.origBottom &&
        item.origBottom > last.origTop
      ) {
        last.items.push(item);
        last.origTop = Math.min(last.origTop, item.origY);
        last.origBottom = Math.max(last.origBottom, item.origBottom);
        last.minX = Math.min(last.minX, item.origX);
        last.maxX = Math.max(last.maxX, item.origX + item.origWidth);
        last.targetBottom = Math.max(
          last.targetBottom,
          item.origY + item.targetHeight,
        );
        last.delta = last.targetBottom - last.origBottom;
      } else {
        bands.push({
          origTop: item.origY,
          origBottom: item.origBottom,
          minX: item.origX,
          maxX: item.origX + item.origWidth,
          targetBottom: item.origY + item.targetHeight,
          delta: item.origY + item.targetHeight - item.origBottom,
          items: [item],
        });
      }
    }
    return bands;
  }

  public static getMeasuredHeightsKey(host: any): string {
    const map: Map<string, number> | undefined = host._flowMeasuredHeights;
    if (!map || map.size === 0) return "";
    return Array.from(map.entries())
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${k}:${v}`)
      .join(",");
  }

  public static syncRuntimeFlow(
    host: any,
    deferScaleUpdate = false,
  ): RuntimeFlowResult {
    const {
      widgets: baseWidgets,
      baseHeight,
      dynamicHeight,
    } = this.ensureBaseline(host);
    const isCustomizing = Boolean(host.isLayoutCustomizing);
    const isUiEditor = Boolean(
      typeof host.isUIEditorMode === "function"
        ? host.isUIEditorMode()
        : host.isUIEditorMode,
    );
    if (isCustomizing) {
      const noFlow: RuntimeFlowResult = {
        nonGridWidgets: baseWidgets.filter(
          (w) => !w.customSettings?.["gridId"],
        ),
        gridTransforms: new Map(),
        effectiveBaseHeight: baseHeight,
        hasFlow: false,
      };
      host._flowLastResult = noFlow;
      return noFlow;
    }

    const result = this.computeFlowResult(
      host,
      baseWidgets,
      baseHeight,
      dynamicHeight,
    );
    if (!result.hasFlow) {
      host._flowLastResult = result;
      return result;
    }

    const needsScaleSync = isUiEditor
      ? host._flowLastResult?.effectiveBaseHeight !== result.effectiveBaseHeight
      : (host.layout &&
          host.layout.baseHeight !== result.effectiveBaseHeight) ||
        host.dashboardHeight !== result.effectiveBaseHeight;

    if (needsScaleSync && deferScaleUpdate) {
      if (!host._flowLastResult) {
        host._flowLastResult = result;
      }
      if (!host._flowPendingScaleSync) {
        host._flowPendingScaleSync = true;
        Promise.resolve().then(() => {
          host._flowPendingScaleSync = false;
          if (host.isDestroyed) {
            return;
          }
          host.invalidateGridCache?.();
          this.syncRuntimeFlow(host, false);
          if (host.cdr?.detectChanges) {
            host.cdr.detectChanges();
          } else {
            host.cdr?.markForCheck?.();
          }
        });
      }
      return host._flowLastResult;
    }

    host._flowLastResult = result;
    if (!isUiEditor) {
      if (
        host.layout &&
        host.layout.baseHeight !== result.effectiveBaseHeight
      ) {
        host.layout.baseHeight = result.effectiveBaseHeight;
      }
      if (needsScaleSync) {
        host.updateScale?.();
        host.cdr?.markForCheck?.();
      }
    } else if (needsScaleSync) {
      host.flowHeightChanged?.emit?.();
      host.cdr?.markForCheck?.();
    }
    return result;
  }

  public static applyTransformToGridDescriptor(
    descriptor: any,
    transform?: RuntimeGridTransform,
  ): any {
    if (!descriptor || !transform) return descriptor;
    const { yShift, heightDelta } = transform;
    if (yShift === 0 && heightDelta === 0) return descriptor;

    return {
      ...descriptor,
      bounds: {
        ...descriptor.bounds,
        y: descriptor.bounds.y + yShift,
        height: Math.max(1, descriptor.bounds.height + heightDelta),
      },
      dataBounds: {
        ...descriptor.dataBounds,
        y: descriptor.dataBounds.y + yShift,
        height: Math.max(1, descriptor.dataBounds.height + heightDelta),
      },
      labelBounds: descriptor.labelBounds
        ? {
            ...descriptor.labelBounds,
            y:
              descriptor.labelBounds.y +
              yShift +
              (descriptor.labelPosition === "bottom" ? heightDelta : 0),
          }
        : null,
      headerOffset: descriptor.headerOffset
        ? {
            ...descriptor.headerOffset,
            y: descriptor.headerOffset.y + yShift,
          }
        : descriptor.headerOffset,
      contentOffset: descriptor.contentOffset
        ? {
            ...descriptor.contentOffset,
            y: descriptor.contentOffset.y + yShift,
          }
        : descriptor.contentOffset,
    };
  }
}
