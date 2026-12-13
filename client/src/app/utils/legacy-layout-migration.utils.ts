import { AbsoluteWidgetNode, LayoutConfig } from "@app/models/settings";

function expandMigratedGrid(
  src: AbsoluteWidgetNode,
  gridType: "heat" | "overall",
  heatSource: "current" | "selected",
  colKeys: string[],
): AbsoluteWidgetNode[] {
  const baseId = src.id || "migrated-grid";
  const gridId = `grid-${baseId}`;
  const gx = src.x ?? 20;
  const gy = src.y ?? 220;
  const gw = Math.max(400, src.width || 1200);
  const gh = Math.max(240, src.height || 480);
  const z = src.zIndex ?? 100;
  const headerH = 40;
  const lanes = 4;
  const rowH = Math.max(40, Math.floor((gh - headerH) / lanes));
  const colW = Math.max(80, Math.floor(gw / Math.max(1, colKeys.length)));
  const nodes: AbsoluteWidgetNode[] = [];

  colKeys.forEach((colKey, i) => {
    const cx = gx + i * colW;
    const masterId = `${gridId}-c${i}`;
    const common = {
      columnKey: colKey,
      gridId,
      gridType,
      heatSource,
      rowClickAction: "driver-results" as const,
      bindingMode:
        gridType === "overall"
          ? ("overallPosition" as const)
          : ("position" as const),
      gridTotalLanes: lanes,
      gridDirection: "vertical" as const,
      layoutOrientation: "vertical" as const,
      headerPlacement: "top" as const,
      headerHeight: headerH,
      sortByStandings: true,
      sortByBindingMode: true,
      linkColumns: true,
      expandToMatchLaneCount: true,
      emptyRowsMode: "hide" as const,
      cellWidthRatio: 1 / Math.max(1, colKeys.length),
      cellOffsetXRatio: i / Math.max(1, colKeys.length),
      cellHeightRatio: 1,
      cellOffsetYRatio: 0,
      gridBounds: { x: gx, y: gy, width: gw, height: gh },
    };

    nodes.push({
      id: `${masterId}_grid_header`,
      widgetType: "lane-column",
      x: cx,
      y: gy,
      width: colW,
      height: headerH,
      zIndex: z + 1,
      scaleMode: "auto",
      customSettings: {
        ...common,
        showHeader: true,
        isHeaderWidget: true,
        gridMasterId: masterId,
      },
    });

    for (let lane = 0; lane < lanes; lane++) {
      nodes.push({
        id: lane === 0 ? masterId : `${masterId}_grid_lane_${lane}`,
        widgetType: "lane-column",
        x: cx,
        y: gy + headerH + lane * rowH,
        width: colW,
        height: rowH,
        zIndex: z,
        scaleMode: "auto",
        customSettings: {
          ...common,
          showHeader: false,
          isHeaderWidget: false,
          gridLane: lane,
          targetIndex: lane,
          ...(lane > 0 ? { gridMasterId: masterId } : {}),
        },
      });
    }
  });

  return nodes;
}

export function migrateLegacyResultsLayout<T extends LayoutConfig | any>(
  layout: T,
): T {
  if (!layout || typeof layout !== "object") {
    return layout;
  }

  let modified = false;
  const copy: any = { ...layout };
  if ("purpose" in copy) {
    delete copy.purpose;
    if (!copy.scaleMode || copy.scaleMode === "auto") {
      copy.scaleMode = "fit-width";
    }
    modified = true;
  }

  if (Array.isArray(copy.widgets)) {
    const nextWidgets: AbsoluteWidgetNode[] = [];
    for (const w of copy.widgets) {
      const wt = String(w?.widgetType || "");
      if (wt === "heat-results-selector") {
        nextWidgets.push({ ...w, widgetType: "heat-selector" });
        modified = true;
      } else if (wt === "driver-results-stats") {
        nextWidgets.push({
          ...w,
          widgetType: "lap-bar-chart",
          customSettings: {
            ...(w.customSettings || {}),
            driverSource: "selectedDriver",
            graphScope: "race",
          },
        });
        modified = true;
      } else if (wt === "driver-results-heats") {
        nextWidgets.push({
          ...w,
          widgetType: "race-line-graph",
          customSettings: {
            ...(w.customSettings || {}),
            graphScope: "race",
            graphMetric: "lapTimes",
          },
        });
        modified = true;
      } else if (wt === "heat-results-standings") {
        const cs = w.customSettings || {};
        const cols: string[] = [];
        if (cs.showLane !== false) cols.push("laneNumber");
        if (cs.showPosition !== false) cols.push("rankHeat");
        cols.push("driver.nickname");
        if (cs.showLaps !== false) cols.push("lapCount");
        if (cs.showBestLap !== false) cols.push("bestLapTime");
        if (cs.showAverageLap !== false) cols.push("averageLapTime");
        if (cs.showGap !== false) cols.push("gap");
        nextWidgets.push(...expandMigratedGrid(w, "heat", "selected", cols));
        modified = true;
      } else if (
        wt === "race-results-standings" ||
        wt === "driver-results-standing"
      ) {
        nextWidgets.push(
          ...expandMigratedGrid(w, "overall", "current", [
            "rankOverall",
            "driver.nickname",
            "overallLapCount",
            "overallBestLapTime",
            "overallAverageLapTime",
            "overallGap",
          ]),
        );
        modified = true;
      } else {
        nextWidgets.push(w);
      }
    }
    if (modified) {
      copy.widgets = nextWidgets;
    }
  }

  return modified ? copy : layout;
}
