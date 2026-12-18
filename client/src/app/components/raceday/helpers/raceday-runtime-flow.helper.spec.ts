import { RacedayWidgetFlowObserver } from "@app/components/raceday/components/raceday-absolute-widget/raceday-widget-flow-observer";
import { RacedayGridDescriptorHelper } from "@app/components/raceday/helpers/raceday-grid-descriptor.helper";
import { RacedayRuntimeFlowHelper } from "@app/components/raceday/helpers/raceday-runtime-flow.helper";
import { AbsoluteWidgetNode } from "@app/models/settings";

function buildRaceResultsHost(driverCount: number, isEditor = false): any {
  const baseWidgets: AbsoluteWidgetNode[] = [
    {
      id: "w-rr-glass",
      widgetType: "label",
      x: 40,
      y: 122,
      width: 1840,
      height: 392,
      zIndex: 105,
      customSettings: { decorative: true },
    },
    {
      id: "grid-rr-h",
      widgetType: "lane-column",
      x: 56,
      y: 136,
      width: 1808,
      height: 48,
      zIndex: 112,
      customSettings: {
        gridId: "grid-race-results",
        gridDirection: "vertical",
        gridType: "overall",
        gridTotalLanes: 4,
        headerPlacement: "top",
        headerHeight: 48,
        gridBounds: { x: 56, y: 136, width: 1808, height: 360 },
        emptyRowsMode: "hide",
        expandWithContent: true,
        isHeaderWidget: true,
      },
    },
    ...Array.from({ length: 4 }, (_, i) => ({
      id: i === 0 ? "grid-rr-c0" : `grid-rr-c0_grid_lane_${i}`,
      widgetType: "lane-column" as const,
      x: 56,
      y: 184 + i * 78,
      width: 1808,
      height: 78,
      zIndex: 111,
      customSettings: {
        columnKey: "driver.nickname",
        gridId: "grid-race-results",
        gridLane: i,
        targetIndex: i,
        gridDirection: "vertical",
        gridType: "overall",
        bindingMode: "overallPosition",
        gridTotalLanes: 4,
        headerPlacement: "top",
        headerHeight: 48,
        gridBounds: { x: 56, y: 136, width: 1808, height: 360 },
        emptyRowsMode: "hide",
        expandWithContent: true,
        isHeaderWidget: false,
      },
    })),
    {
      id: "w-rr-graph",
      widgetType: "race-line-graph",
      x: 40,
      y: 534,
      width: 1840,
      height: 650,
      zIndex: 106,
    },
    {
      id: "w-rr-track-records",
      widgetType: "track-records",
      x: 40,
      y: 1874,
      width: 1840,
      height: 390,
      zIndex: 106,
    },
  ];

  const standings = Array.from({ length: driverCount }, (_, i) => ({
    entityId: `d-${i}`,
  }));
  const host: any = {
    currentRacedayLayout: {
      baseWidth: 1920,
      baseHeight: 2300,
      scaleMode: "fit-width",
      widgets: baseWidgets,
    },
    layout: JSON.parse(
      JSON.stringify({
        baseWidth: 1920,
        baseHeight: 2300,
        scaleMode: "fit-width",
        widgets: baseWidgets,
      }),
    ),
    dashboardHeight: 2300,
    race: { standings },
    participants: standings,
    isUIEditorMode: () => isEditor,
    isLayoutCustomizing: false,
    updateScale: jasmine.createSpy("updateScale").and.callFake(() => {
      host.dashboardHeight = host.layout.baseHeight;
    }),
    cdr: { markForCheck: jasmine.createSpy("markForCheck") },
    buildGridSession: (gridId: string, gridWidgets: any[], bounds: any) =>
      RacedayGridDescriptorHelper.buildGridSession(
        host,
        gridId,
        gridWidgets,
        bounds,
      ),
    getWidgets: () => host.layout.widgets,
    getGridLabelPosition: () => "none",
    getGridCustomTitle: () => "",
    getGridEmptyRowsMode: () => "remove",
    invalidateGridCache: () =>
      RacedayGridDescriptorHelper.invalidateGridCache(host),
    buildGridDescriptor: (gridId: string, w: any[]) =>
      RacedayGridDescriptorHelper.buildGridDescriptor(host, gridId, w),
    partitionGridWidgets: (s: any, all: any, p: any, v: boolean) =>
      RacedayGridDescriptorHelper.partitionGridWidgets(s, all, p, v),
    syncWidgetsUnderLabel: (s: any, w: any, gw: any, db: any) =>
      RacedayGridDescriptorHelper.syncWidgetsUnderLabel(host, s, w, gw, db),
    computeGridDimensions: (s: any, db: any, dc: number, all: any) =>
      RacedayGridDescriptorHelper.computeGridDimensions(s, db, dc, all),
    resolveGridLabelDescriptorData: (s: any, lw: any, gw: any, lb: any) =>
      RacedayGridDescriptorHelper.resolveGridLabelDescriptorData(s, lw, gw, lb),
    extractGridLabelSettings: (lw: any, s: any) =>
      RacedayGridDescriptorHelper.extractGridLabelSettings(lw, s),
    getGridLabelSize: () => 40,
    hasGridLabel: () => false,
  };
  return host;
}

describe("RacedayRuntimeFlowHelper", () => {
  it("should expand overall grid at fixed pitch, stretch enclosing glass card, push widgets down, and grow page height", () => {
    const host = buildRaceResultsHost(10);
    const result = RacedayRuntimeFlowHelper.syncRuntimeFlow(host, false);

    expect(result.hasFlow).toBeTrue();
    // 10 rows instead of 4 -> +6 * 78 = +468px
    const expectedDelta = 6 * 78;
    expect(result.effectiveBaseHeight).toBe(2300 + expectedDelta);
    expect(host.layout.baseHeight).toBe(2300 + expectedDelta);
    expect(host.updateScale).toHaveBeenCalled();

    const glass = result.nonGridWidgets.find((w) => w.id === "w-rr-glass")!;
    expect(glass.y).toBe(122);
    expect(glass.height).toBe(392 + expectedDelta);

    const graph = result.nonGridWidgets.find((w) => w.id === "w-rr-graph")!;
    expect(graph.y).toBe(534 + expectedDelta);

    const records = result.nonGridWidgets.find(
      (w) => w.id === "w-rr-track-records",
    )!;
    expect(records.y).toBe(1874 + expectedDelta);

    const grids = RacedayGridDescriptorHelper.getGrids(host);
    expect(grids.length).toBe(1);
    expect(grids[0].hasScroll).toBeFalse();
    expect(grids[0].bounds.height).toBe(360 + expectedDelta);
  });

  it("should pull grid, enclosing card, and downstream widgets up when fewer than designed rows exist", () => {
    const host = buildRaceResultsHost(2);
    const result = RacedayRuntimeFlowHelper.syncRuntimeFlow(host, false);

    // 2 rows instead of 4 -> -2 * 78 = -156px
    const expectedDelta = -2 * 78;
    expect(result.effectiveBaseHeight).toBe(2300 + expectedDelta);

    const glass = result.nonGridWidgets.find((w) => w.id === "w-rr-glass")!;
    expect(glass.height).toBe(392 + expectedDelta);

    const graph = result.nonGridWidgets.find((w) => w.id === "w-rr-graph")!;
    expect(graph.y).toBe(534 + expectedDelta);

    const grids = RacedayGridDescriptorHelper.getGrids(host);
    expect(grids[0].hasScroll).toBeFalse();
    expect(grids[0].bounds.height).toBe(360 + expectedDelta);
  });

  it("should keep at least 1 row height when 0 drivers exist, allow view-mode flow without mutating baseHeight, and ignore flow when customizing", () => {
    const emptyHost = buildRaceResultsHost(0);
    const emptyResult = RacedayRuntimeFlowHelper.syncRuntimeFlow(
      emptyHost,
      false,
    );
    // Clamped to 1 row: 1 - 4 = -3 * 78 = -234px
    expect(emptyResult.effectiveBaseHeight).toBe(2300 - 3 * 78);

    const viewEditorHost = buildRaceResultsHost(12, true);
    viewEditorHost.flowHeightChanged = { emit: jasmine.createSpy("emit") };
    const viewResult = RacedayRuntimeFlowHelper.syncRuntimeFlow(
      viewEditorHost,
      false,
    );
    expect(viewResult.hasFlow).toBeTrue();
    expect(viewEditorHost.layout.baseHeight).toBe(2300);
    expect(viewEditorHost.updateScale).not.toHaveBeenCalled();
    expect(viewEditorHost.flowHeightChanged.emit).toHaveBeenCalled();

    const customizingHost = buildRaceResultsHost(12, true);
    customizingHost.isLayoutCustomizing = true;
    const editorResult = RacedayRuntimeFlowHelper.syncRuntimeFlow(
      customizingHost,
      false,
    );
    expect(editorResult.hasFlow).toBeFalse();
    expect(editorResult.effectiveBaseHeight).toBe(2300);
  });

  it("should align side-by-side expanding table widgets, stretch enclosing glass panel, and push downstream widgets", () => {
    const seasonWidgets: AbsoluteWidgetNode[] = [
      {
        id: "w-sr-glass",
        widgetType: "label",
        x: 40,
        y: 122,
        width: 1840,
        height: 1030,
        zIndex: 104,
      },
      {
        id: "w-sr-standings",
        widgetType: "season-leaderboard",
        x: 64,
        y: 206,
        width: 1120,
        height: 440,
        zIndex: 107,
        customSettings: { expandWithContent: true },
      },
      {
        id: "w-sr-race-standings",
        widgetType: "season-race-leaderboard",
        x: 1204,
        y: 206,
        width: 652,
        height: 440,
        zIndex: 107,
        customSettings: { expandWithContent: true },
      },
      {
        id: "w-sr-breakdown",
        widgetType: "season-race-breakdown",
        x: 64,
        y: 666,
        width: 1792,
        height: 462,
        zIndex: 107,
        customSettings: { expandWithContent: true },
      },
    ];

    const host: any = {
      currentRacedayLayout: {
        baseWidth: 1920,
        baseHeight: 1180,
        widgets: seasonWidgets,
      },
      layout: { baseWidth: 1920, baseHeight: 1180, widgets: seasonWidgets },
      dashboardHeight: 1180,
      isUIEditorMode: () => false,
      isLayoutCustomizing: false,
      updateScale: jasmine.createSpy("updateScale"),
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
    };

    RacedayRuntimeFlowHelper.setMeasuredWidgetHeight(
      host,
      "w-sr-standings",
      740,
    );
    RacedayRuntimeFlowHelper.setMeasuredWidgetHeight(
      host,
      "w-sr-race-standings",
      500,
    );
    RacedayRuntimeFlowHelper.setMeasuredWidgetHeight(
      host,
      "w-sr-breakdown",
      262,
    );

    const res = RacedayRuntimeFlowHelper.syncRuntimeFlow(host, false);
    // Band 1 delta = 740 - 440 = +300; Band 2 delta = 262 - 462 = -200 -> net +100
    expect(res.effectiveBaseHeight).toBe(1280);
    const standings = res.nonGridWidgets.find(
      (w) => w.id === "w-sr-standings",
    )!;
    const raceStandings = res.nonGridWidgets.find(
      (w) => w.id === "w-sr-race-standings",
    )!;
    const breakdown = res.nonGridWidgets.find(
      (w) => w.id === "w-sr-breakdown",
    )!;
    const glass = res.nonGridWidgets.find((w) => w.id === "w-sr-glass")!;

    expect(standings.customSettings?.["_flowBandMinHeight"]).toBe(740);
    expect(raceStandings.customSettings?.["_flowBandMinHeight"]).toBe(740);
    expect(breakdown.y).toBe(666 + 300);
    expect(breakdown.height).toBe(262);
    expect(glass.height).toBe(1030 + 100);
  });

  it("should shift bottom label bounds on grid transforms accurately", () => {
    const desc = {
      bounds: { x: 0, y: 100, width: 500, height: 300 },
      dataBounds: { x: 0, y: 100, width: 500, height: 260 },
      labelPosition: "bottom",
      labelBounds: { x: 0, y: 360, width: 500, height: 40 },
      headerOffset: { x: 0, y: 100 },
      contentOffset: { x: 0, y: 136 },
    };
    const transformed = RacedayRuntimeFlowHelper.applyTransformToGridDescriptor(
      desc,
      { yShift: 50, heightDelta: 120 },
    );
    expect(transformed.bounds.y).toBe(150);
    expect(transformed.bounds.height).toBe(420);
    expect(transformed.labelBounds.y).toBe(530);
    expect(transformed.contentOffset.y).toBe(186);
  });

  it("should grow effectiveBaseHeight to fit all widgets when dynamicHeight is enabled", () => {
    const host: any = {
      layout: {
        baseWidth: 1920,
        baseHeight: 1520,
        aspectRatio: "dynamic",
        dynamicHeight: true,
        widgets: [
          {
            id: "w-dr-stats-card",
            widgetType: "driver-stats",
            x: 40,
            y: 144,
            width: 1840,
            height: 340,
            zIndex: 105,
            customSettings: { expandWithContent: true },
          },
          {
            id: "w-dr-heat-participations",
            widgetType: "driver-heat-participations",
            x: 40,
            y: 744,
            width: 1840,
            height: 740,
            zIndex: 106,
            customSettings: { expandWithContent: true },
          },
        ],
      },
      isUIEditorMode: () => false,
      updateScale: jasmine.createSpy("updateScale"),
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
    };

    RacedayRuntimeFlowHelper.setMeasuredWidgetHeight(
      host,
      "w-dr-heat-participations",
      1800,
    );
    const res = RacedayRuntimeFlowHelper.syncRuntimeFlow(host, false);
    expect(res.hasFlow).toBeTrue();
    // 744 + 1800 + 40 bottom padding = 2584 (> baseHeight 1520 + 1060 = 2580)
    expect(res.effectiveBaseHeight).toBe(2584);
    expect(host.layout.baseHeight).toBe(2584);
    expect(host.updateScale).toHaveBeenCalled();
  });

  it("re-reports measured height when resetBaseline clears _flowMeasuredHeights", async () => {
    const contentEl = document.createElement("div");
    const childEl = document.createElement("div");
    Object.defineProperty(contentEl, "offsetHeight", {
      value: 1900,
      configurable: true,
    });
    Object.defineProperty(childEl, "offsetHeight", {
      value: 1900,
      configurable: true,
    });
    contentEl.appendChild(childEl);

    const host: any = {
      layout: { baseWidth: 1920, baseHeight: 1520, dynamicHeight: true },
    };
    const onHeightChange = (id: string, h: number) => {
      RacedayRuntimeFlowHelper.setMeasuredWidgetHeight(host, id, h);
    };

    const observer = new RacedayWidgetFlowObserver();
    observer.sync(
      true,
      contentEl,
      "w-dr-heat-participations",
      onHeightChange,
      undefined,
      RacedayRuntimeFlowHelper.getMeasuredWidgetHeight(
        host,
        "w-dr-heat-participations",
      ) ?? null,
    );
    await Promise.resolve();
    expect(
      RacedayRuntimeFlowHelper.getMeasuredWidgetHeight(
        host,
        "w-dr-heat-participations",
      ),
    ).toBe(1900);

    // Simulate updateRacedayLayout() wiping _flowMeasuredHeights while the widget is reused
    RacedayRuntimeFlowHelper.resetBaseline(host);
    expect(
      RacedayRuntimeFlowHelper.getMeasuredWidgetHeight(
        host,
        "w-dr-heat-participations",
      ),
    ).toBeUndefined();

    observer.sync(
      true,
      contentEl,
      "w-dr-heat-participations",
      onHeightChange,
      undefined,
      RacedayRuntimeFlowHelper.getMeasuredWidgetHeight(
        host,
        "w-dr-heat-participations",
      ) ?? null,
    );
    await Promise.resolve();
    expect(
      RacedayRuntimeFlowHelper.getMeasuredWidgetHeight(
        host,
        "w-dr-heat-participations",
      ),
    ).toBe(1900);
    observer.teardown();
  });
});
