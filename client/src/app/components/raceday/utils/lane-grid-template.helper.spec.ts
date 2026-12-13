import {
  LaneGridReplicationHelper,
  LaneGridSession,
} from "./lane-grid-replication.helper";
import { LaneGridTemplateHelper } from "./lane-grid-template.helper";

describe("LaneGridTemplateHelper", () => {
  function createSession(
    overrides: Partial<LaneGridSession> = {},
  ): LaneGridSession {
    return {
      gridId: "heat-cards-grid",
      bounds: { x: 40, y: 120, width: 1840, height: 1120 },
      totalLanes: 2,
      direction: "vertical",
      sourceLaneIndex: 0,
      bindingMode: "lane",
      gridType: "heat",
      mirrorRows: true,
      cellLayout: "template",
      collapsibleRows: true,
      collapsedRowHeight: 56,
      rowGap: 16,
      heatSource: "selected",
      rowClickAction: "driver-results",
      ...overrides,
    };
  }

  it("should adopt non-lane-column elemental widgets inside template master bounds", () => {
    const session = createSession();
    const allWidgets: any[] = [
      {
        id: "card-bg",
        widgetType: "label",
        x: 40,
        y: 120,
        width: 1840,
        height: 540,
        customSettings: { decorative: true },
      },
      {
        id: "bar-0",
        widgetType: "lap-bar-chart",
        x: 64,
        y: 260,
        width: 1792,
        height: 200,
        customSettings: { driverSource: "hostDriver", graphScope: "heat" },
      },
      {
        id: "laps-0",
        widgetType: "lap-history-list",
        x: 64,
        y: 470,
        width: 1792,
        height: 170,
        customSettings: { widgetExpandWithContent: true },
      },
    ];

    const synced = LaneGridReplicationHelper.syncAllMasterWidgetsToLanes(
      session,
      allWidgets,
    );

    const clonedBar = synced.find((w) => w.id === "bar-0_grid_lane_1");
    expect(clonedBar).toBeDefined();
    expect(clonedBar?.y).toBe(120 + 560 + (260 - 120));
    expect(clonedBar?.height).toBe(200);
    expect(clonedBar?.customSettings?.["targetIndex"]).toBe(1);
    expect(clonedBar?.customSettings?.["driverSource"]).toBe("lane");
    expect(clonedBar?.customSettings?.["heatSource"]).toBe("selected");
    expect(clonedBar?.customSettings?.["collapsibleRows"]).toBeTrue();

    const clonedLaps = synced.find((w) => w.id === "laps-0_grid_lane_1");
    expect(clonedLaps).toBeDefined();
    expect(clonedLaps?.customSettings?.["driverSource"]).toBe("lane");
    expect(clonedLaps?.customSettings?.["targetIndex"]).toBe(1);
    expect(clonedLaps?.customSettings?.["widgetExpandWithContent"]).toBeTrue();
  });

  it("should preserve standard lane-column-only adoption when cellLayout is columns", () => {
    const session = createSession({
      cellLayout: "columns",
      collapsibleRows: false,
    });
    const standaloneGraph: any = {
      id: "graph-outside",
      widgetType: "lap-bar-chart",
      x: 60,
      y: 140,
      width: 400,
      height: 180,
      customSettings: {},
    };
    expect(
      LaneGridTemplateHelper.isMasterAdoptableWidget(standaloneGraph, session),
    ).toBeFalse();
  });
});
