import { handleEditGridTemplate } from "../../ui-editor/ui-editor-grid.helper";
import { RacedayGridDescriptorHelper } from "../helpers/raceday-grid-descriptor.helper";
import { LaneGridLabelHelper } from "./lane-grid-label.helper";
import { LaneGridSession } from "./lane-grid-replication.helper";
import { LaneGridScrollHelper } from "./lane-grid-scroll.helper";
import { RacedayGridTemplateFlowHelper } from "./raceday-grid-template-flow.helper";

describe("RacedayGridTemplateFlowHelper", () => {
  const session: LaneGridSession = {
    gridId: "hr-cards",
    bounds: { x: 40, y: 120, width: 1840, height: 1000 },
    totalLanes: 2,
    direction: "vertical",
    sourceLaneIndex: 0,
    bindingMode: "lane",
    gridType: "heat",
    cellLayout: "template",
    collapsibleRows: true,
    collapsedRowHeight: 56,
    rowGap: 16,
    headerPlacement: "none",
  };

  function buildCardWidgets(laneIdx: number, baseY: number): any[] {
    return [
      {
        id: `bg-${laneIdx}`,
        widgetType: "label",
        x: 40,
        y: baseY,
        width: 1840,
        height: 400,
        customSettings: {
          gridId: "hr-cards",
          gridLane: laneIdx,
          targetIndex: laneIdx,
          cellLayout: "template",
          collapsibleRows: true,
          collapsedRowHeight: 56,
          rowGap: 16,
          decorative: true,
        },
      },
      {
        id: `badge-${laneIdx}`,
        widgetType: "lane-column",
        x: 64,
        y: baseY + 12,
        width: 140,
        height: 32,
        customSettings: {
          gridId: "hr-cards",
          gridLane: laneIdx,
          targetIndex: laneIdx,
          cellLayout: "template",
        },
      },
      {
        id: `laps-${laneIdx}`,
        widgetType: "lap-history-list",
        x: 64,
        y: baseY + 180,
        width: 1792,
        height: 180,
        customSettings: {
          gridId: "hr-cards",
          gridLane: laneIdx,
          targetIndex: laneIdx,
          cellLayout: "template",
          widgetExpandWithContent: true,
        },
      },
      {
        id: `footer-${laneIdx}`,
        widgetType: "lane-column",
        x: 64,
        y: baseY + 370,
        width: 1792,
        height: 24,
        customSettings: {
          gridId: "hr-cards",
          gridLane: laneIdx,
          targetIndex: laneIdx,
          cellLayout: "template",
        },
      },
    ];
  }

  it("should expand row 0 by default, collapse row 1, and reflow internal heights", () => {
    const host: any = {
      _flowMeasuredHeights: new Map<string, number>([["laps-0", 300]]),
    };
    const widgets = [...buildCardWidgets(0, 120), ...buildCardWidgets(1, 520)];

    const out = RacedayGridTemplateFlowHelper.applyTemplateRowFlow(
      host,
      widgets,
      session,
      { x: 40, y: 120, width: 1840, height: 1000 },
      1000,
    );

    expect(out.rowToggles.length).toBe(2);
    expect(out.rowToggles[0].isCollapsed).toBeFalse();
    expect(out.rowToggles[1].isCollapsed).toBeTrue();

    // Row 0 grew by 120px (laps-0: 180 -> 300), pushing footer-0 down by 120px and stretching bg-0 to 520px
    const bg0 = out.cellWidgets.find((w) => w.id === "bg-0");
    const footer0 = out.cellWidgets.find((w) => w.id === "footer-0");
    expect(bg0?.height).toBe(520);
    expect(footer0?.y).toBe(120 + 370 + 120);

    // Row 1 starts after Row 0 (120 + 520 + 16 = 656) and collapses to 56px
    const bg1 = out.cellWidgets.find((w) => w.id === "bg-1");
    const badge1 = out.cellWidgets.find((w) => w.id === "badge-1");
    const laps1 = out.cellWidgets.find((w) => w.id === "laps-1");
    expect(bg1?.y).toBe(656);
    expect(bg1?.height).toBe(56);
    expect(badge1?.customSettings?.["_hiddenByCollapse"]).toBeFalse();
    expect(laps1?.customSettings?.["_hiddenByCollapse"]).toBeTrue();

    // Total contentHeight: Row 0 (520) + gap (16) + Row 1 (56) = 592
    expect(out.contentHeight).toBe(592);
  });

  it("should toggle row collapse state and recalculate heights", () => {
    const host: any = {};
    const widgets = [...buildCardWidgets(0, 120), ...buildCardWidgets(1, 520)];

    RacedayGridTemplateFlowHelper.toggleGridRow(host, "hr-cards", 1, true);
    const out = RacedayGridTemplateFlowHelper.applyTemplateRowFlow(
      host,
      widgets,
      session,
      { x: 40, y: 120, width: 1840, height: 1000 },
      1000,
    );

    expect(out.rowToggles[1].isCollapsed).toBeFalse();
    const laps1 = out.cellWidgets.find((w) => w.id === "laps-1");
    expect(laps1?.customSettings?.["_hiddenByCollapse"]).toBeFalse();
    // Both rows 400px + 16px gap = 816px
    expect(out.contentHeight).toBe(816);
  });

  it("should preserve template card widget y and height through RacedayGridDescriptorHelper.getGrids", () => {
    const pitch = 690;
    const gridBounds = { x: 40, y: 122, width: 1840, height: 4 * pitch };
    const common = {
      gridId: "grid-heat-cards",
      gridTotalLanes: 4,
      gridDirection: "vertical",
      layoutOrientation: "vertical",
      gridBounds,
      gridType: "heat",
      heatSource: "selected",
      bindingMode: "lane",
      expandToMatchLaneCount: true,
      expandWithContent: true,
      mirrorRows: true,
      linkColumns: true,
      cellLayout: "template",
      collapsibleRows: true,
      collapsedRowHeight: 56,
      rowGap: 20,
      emptyRowsMode: "empty",
      headerPlacement: "none",
      isHeaderWidget: false,
    };
    const masterWidgets = [
      {
        id: "w-hr-card-bg",
        widgetType: "label",
        x: 40,
        y: 122,
        width: 1840,
        height: 670,
        customSettings: {
          ...common,
          decorative: true,
          cellWidthRatio: 1,
          cellHeightRatio: 670 / 690,
          cellOffsetXRatio: 0,
          cellOffsetYRatio: 0,
          gridLane: 0,
          targetIndex: 0,
        },
      },
      {
        id: "w-hr-card-lane",
        widgetType: "lane-column",
        x: 64,
        y: 134,
        width: 92,
        height: 32,
        customSettings: {
          ...common,
          columnKey: "laneNumber",
          cellWidthRatio: 92 / 1840,
          cellHeightRatio: 32 / 690,
          cellOffsetXRatio: 24 / 1840,
          cellOffsetYRatio: 12 / 690,
          gridLane: 0,
          targetIndex: 0,
        },
      },
      {
        id: "w-hr-card-bar",
        widgetType: "lap-bar-chart",
        x: 64,
        y: 274,
        width: 1792,
        height: 210,
        customSettings: {
          ...common,
          driverSource: "lane",
          graphScope: "heat",
          cellWidthRatio: 1792 / 1840,
          cellHeightRatio: 210 / 690,
          cellOffsetXRatio: 24 / 1840,
          cellOffsetYRatio: 152 / 690,
          gridLane: 0,
          targetIndex: 0,
        },
      },
      {
        id: "w-hr-card-laps",
        widgetType: "lap-history-list",
        x: 64,
        y: 500,
        width: 1792,
        height: 184,
        customSettings: {
          ...common,
          driverSource: "lane",
          widgetExpandWithContent: true,
          cellWidthRatio: 1792 / 1840,
          cellHeightRatio: 184 / 690,
          cellOffsetXRatio: 24 / 1840,
          cellOffsetYRatio: 378 / 690,
          gridLane: 0,
          targetIndex: 0,
        },
      },
    ];
    const allWidgets: any[] = [];
    for (const mw of masterWidgets) {
      allWidgets.push(mw);
      for (let k = 1; k < 4; k++) {
        allWidgets.push({
          ...mw,
          id: `${mw.id}_grid_lane_${k}`,
          y: mw.y + k * pitch,
          customSettings: {
            ...mw.customSettings,
            gridLane: k,
            targetIndex: k,
            gridMasterId: mw.id,
          },
        });
      }
    }
    const host: any = {
      layout: {
        baseWidth: 1920,
        baseHeight: 1080,
        dynamicHeight: true,
        widgets: allWidgets,
      },
      track: { lanes: [{}, {}, {}, {}] },
      gridSession: () => null,
      isUIEditorMode: () => false,
      getWidgets: () => host.layout.widgets,
      getGridEmptyRowsMode: (id: string) =>
        RacedayGridDescriptorHelper.getGridEmptyRowsMode(host, id),
      getGridLabelPosition: () => "none",
      getGridCustomTitle: () => "",
      getGridLabelSize: () => 40,
      hasGridLabel: () => false,
      extractGridLabelSettings: (lw: any, s: any) =>
        RacedayGridDescriptorHelper.extractGridLabelSettings(lw, s),
      invalidateGridCache: () =>
        RacedayGridDescriptorHelper.invalidateGridCache(host),
      buildGridSession: (id: string, gw: any[], b: any) =>
        RacedayGridDescriptorHelper.buildGridSession(host, id, gw, b),
      partitionGridWidgets: (s: any, a: any[], p: string, v: boolean) =>
        RacedayGridDescriptorHelper.partitionGridWidgets(s, a, p, v),
      syncWidgetsUnderLabel: (s: any, w: any[], gw: any[], db: any) =>
        RacedayGridDescriptorHelper.syncWidgetsUnderLabel(host, s, w, gw, db),
      computeGridDimensions: (s: any, db: any, dc: number, a: any[]) =>
        RacedayGridDescriptorHelper.computeGridDimensions(s, db, dc, a),
      buildGridDescriptor: (id: string, w: any[]) =>
        RacedayGridDescriptorHelper.buildGridDescriptor(host, id, w),
      resolveGridLabelDescriptorData: (s: any, lw: any, gw: any[], lb: any) =>
        RacedayGridDescriptorHelper.resolveGridLabelDescriptorData(
          s,
          lw,
          gw,
          lb,
        ),
    };

    const grids = RacedayGridDescriptorHelper.getGrids(host);
    expect(grids.length).toBe(1);
    const lane0 = grids[0].cellWidgets.find((w) => w.id === "w-hr-card-lane");
    const bar0 = grids[0].cellWidgets.find((w) => w.id === "w-hr-card-bar");
    const laps0 = grids[0].cellWidgets.find((w) => w.id === "w-hr-card-laps");
    expect(lane0?.y).toBe(134);
    expect(lane0?.height).toBe(32);
    expect(bar0?.y).toBe(274);
    expect(bar0?.height).toBe(210);
    expect(laps0?.y).toBe(500);
    expect(laps0?.height).toBe(184);
    const bar1 = grids[0].cellWidgets.find(
      (w) => w.id === "w-hr-card-bar_grid_lane_1",
    );
    expect(bar1?.customSettings?.["_hiddenByCollapse"]).toBeTrue();
  });

  it("should preserve template 2D geometry when generating virtual rows for 6+ lanes and editing grid session", () => {
    const pitch = 690;
    const gridBounds = { x: 40, y: 122, width: 1840, height: 4 * pitch };
    const common = {
      gridId: "grid-heat-cards",
      gridTotalLanes: 4,
      gridDirection: "vertical",
      layoutOrientation: "vertical",
      gridBounds,
      gridType: "heat",
      heatSource: "selected",
      bindingMode: "lane",
      expandToMatchLaneCount: true,
      expandWithContent: true,
      mirrorRows: true,
      linkColumns: true,
      cellLayout: "template",
      collapsibleRows: true,
      collapsedRowHeight: 56,
      rowGap: 20,
      emptyRowsMode: "empty",
      headerPlacement: "none",
      isHeaderWidget: false,
    };
    const masters = [
      {
        id: "w-hr-card-bg",
        widgetType: "label",
        x: 40,
        y: 122,
        width: 1840,
        height: 670,
        customSettings: {
          ...common,
          decorative: true,
          cellWidthRatio: 1,
          cellHeightRatio: 670 / 690,
          cellOffsetXRatio: 0,
          cellOffsetYRatio: 0,
          gridLane: 0,
          targetIndex: 0,
        },
      },
      {
        id: "w-hr-card-bar",
        widgetType: "lap-bar-chart",
        x: 64,
        y: 274,
        width: 1792,
        height: 210,
        customSettings: {
          ...common,
          driverSource: "lane",
          graphScope: "heat",
          cellWidthRatio: 1792 / 1840,
          cellHeightRatio: 210 / 690,
          cellOffsetXRatio: 24 / 1840,
          cellOffsetYRatio: 152 / 690,
          gridLane: 0,
          targetIndex: 0,
        },
      },
    ];
    const widgets: any[] = [];
    for (const mw of masters) {
      widgets.push(mw);
      for (let k = 1; k < 4; k++) {
        widgets.push({
          ...mw,
          id: `${mw.id}_grid_lane_${k}`,
          y: mw.y + k * pitch,
          customSettings: {
            ...mw.customSettings,
            gridLane: k,
            targetIndex: k,
            gridMasterId: mw.id,
          },
        });
      }
    }

    const scrollable = LaneGridScrollHelper.generateScrollableGridWidgets(
      widgets,
      "grid-heat-cards",
      6,
    );
    const bar4 = scrollable.find((w) => w.id === "w-hr-card-bar_grid_lane_4");
    expect(bar4?.x).toBe(64);
    expect(bar4?.width).toBe(1792);
    expect(bar4?.height).toBe(210);
    expect(bar4?.y).toBe(122 + 4 * pitch + 152);

    const labelSession = LaneGridLabelHelper.buildGridLabelSession(
      widgets,
      "grid-heat-cards",
      {},
    );
    expect(labelSession?.cellLayout).toBe("template");
    expect(labelSession?.collapsibleRows).toBeTrue();

    const layout: any = { widgets: JSON.parse(JSON.stringify(widgets)) };
    const comp: any = {
      activeCustomUi: { entity_id: "heat_results_ui_layout_rc_ai" },
      maxTrackLanes: 4,
      parsedLayouts: new Map(),
      editingSettings: {},
      cdr: { markForCheck: () => {} },
      getLayout: () => layout,
      isCustomUiPractice: () => false,
    };
    handleEditGridTemplate(comp, "grid-heat-cards");
    expect(comp.activeGridSession?.cellLayout).toBe("template");
    const editedBar1 = layout.widgets.find(
      (w: any) => w.id === "w-hr-card-bar_grid_lane_1",
    );
    expect(editedBar1?.y).toBe(274 + pitch);
    expect(editedBar1?.height).toBe(210);
  });
});
