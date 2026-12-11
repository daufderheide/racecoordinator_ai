import { migrateLegacyResultsLayout } from "./legacy-layout-migration.utils";

describe("migrateLegacyResultsLayout", () => {
  it("converts heat-results legacy layout and strips purpose", () => {
    const legacy: any = {
      purpose: "heat-results",
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [
        {
          id: "s1",
          widgetType: "heat-results-selector",
          x: 10,
          y: 10,
          width: 300,
          height: 50,
          zIndex: 100,
        },
        {
          id: "t1",
          widgetType: "heat-results-standings",
          x: 10,
          y: 80,
          width: 1000,
          height: 400,
          zIndex: 100,
          customSettings: { showGap: false },
        },
      ],
    };

    const migrated = migrateLegacyResultsLayout(legacy);
    expect(migrated.purpose).toBeUndefined();
    expect(migrated.scaleMode).toBe("fit-width");
    expect(migrated.widgets[0].widgetType).toBe("heat-selector");
    const gridCells = migrated.widgets.filter(
      (w: any) => w.widgetType === "lane-column",
    );
    expect(gridCells.length).toBeGreaterThan(0);
    expect(gridCells[0].customSettings.heatSource).toBe("selected");
    expect(
      gridCells.some((w: any) => w.customSettings.columnKey === "gap"),
    ).toBeFalse();
  });

  it("converts driver-results widgets to graphs and overall grid", () => {
    const legacy: any = {
      purpose: "driver-results",
      widgets: [
        {
          id: "d1",
          widgetType: "driver-results-stats",
          x: 0,
          y: 0,
          width: 400,
          height: 200,
          zIndex: 100,
        },
        {
          id: "d2",
          widgetType: "driver-results-standing",
          x: 0,
          y: 220,
          width: 600,
          height: 200,
          zIndex: 100,
        },
        {
          id: "d3",
          widgetType: "driver-results-heats",
          x: 0,
          y: 440,
          width: 600,
          height: 200,
          zIndex: 100,
        },
      ],
    };

    const migrated = migrateLegacyResultsLayout(legacy);
    expect(migrated.purpose).toBeUndefined();
    expect(
      migrated.widgets.some((w: any) => w.widgetType === "lap-bar-chart"),
    ).toBeTrue();
    expect(
      migrated.widgets.some((w: any) => w.widgetType === "race-line-graph"),
    ).toBeTrue();
    expect(
      migrated.widgets.some(
        (w: any) => w.customSettings?.gridType === "overall",
      ),
    ).toBeTrue();
  });

  it("returns standard layouts unchanged by reference", () => {
    const normal = {
      baseWidth: 1920,
      baseHeight: 1080,
      scaleMode: "stretch",
      widgets: [
        {
          id: "w1",
          widgetType: "timer",
          x: 0,
          y: 0,
          width: 200,
          height: 100,
          zIndex: 100,
        },
      ],
    };
    expect(migrateLegacyResultsLayout(normal)).toBe(normal);
  });
});
