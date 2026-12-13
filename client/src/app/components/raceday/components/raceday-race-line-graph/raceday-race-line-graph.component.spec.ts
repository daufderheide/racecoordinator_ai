import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { of } from "rxjs";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayRaceLineGraphComponent } from "./raceday-race-line-graph.component";

describe("RacedayRaceLineGraphComponent", () => {
  let component: RacedayRaceLineGraphComponent;
  let fixture: ComponentFixture<RacedayRaceLineGraphComponent>;
  let mockDataService: any;

  beforeEach(async () => {
    mockDataService = {
      getRaceGraphData: jasmine.createSpy("getRaceGraphData").and.returnValue(
        of({
          heat_index: 0,
          heat_count: 2,
          scoring_method: "LAP_COUNT",
          max_x: 2,
          max_lap_time: 5.0,
          max_rank_x: 9.0,
          max_rank: 2,
          series: [
            {
              id: "s1",
              driver_id: "d1",
              name: "Alice",
              color: "#ef4444",
              lane: 1,
              visible: true,
              lap_time_points: [
                { x: 1, y: 5.0, lap_number: 1 },
                { x: 2, y: 4.0, lap_number: 2 },
              ],
              ranking_points: [
                { x: 0, y: 1, lap_number: 0 },
                { x: 9.0, y: 2, lap_number: 2 },
              ],
              lap_bars: [],
            },
          ],
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [RacedayRaceLineGraphComponent, TranslatePipe],
      providers: [
        { provide: DataService, useValue: mockDataService },
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayRaceLineGraphComponent);
    component = fixture.componentInstance;
  });

  it("should fetch server graph data for selected heat and toggle series visibility", () => {
    fixture.componentRef.setInput("widget", {
      id: "g1",
      widgetType: "race-line-graph",
      customSettings: { graphScope: "heat", graphMetric: "lapTimes" },
    });
    fixture.componentRef.setInput("selectedHeatIndex", 1);
    fixture.detectChanges();

    expect(mockDataService.getRaceGraphData).toHaveBeenCalledWith(1);
    expect(component.renderedSeries.length).toBe(1);
    expect(component.renderedSeries[0].path).toContain("M");

    const canvasWrap =
      fixture.nativeElement.querySelector(".graph-canvas-wrap");
    const legend = fixture.nativeElement.querySelector(".graph-legend");
    expect(canvasWrap).toBeTruthy();
    expect(legend).toBeTruthy();
    expect(
      canvasWrap.compareDocumentPosition(legend) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    component.toggleSeries("s1");
    expect(component.renderedSeries[0].hidden).toBeTrue();
    expect(component.renderedSeries[0].path).toBe("");
  });

  it("should render mock preview series in UI editor mode without calling server", () => {
    fixture.componentRef.setInput("parent", { isUIEditorMode: () => true });
    fixture.componentRef.setInput("widget", {
      id: "g2",
      widgetType: "race-line-graph",
      customSettings: { graphScope: "race", graphMetric: "rankingHistory" },
    });
    fixture.detectChanges();

    expect(mockDataService.getRaceGraphData).not.toHaveBeenCalled();
    expect(component.renderedSeries.length).toBe(2);
    expect(component.yBounds.invert).toBeTrue();
  });

  it("should render centered title, y-axis label, dashed gridlines, glowing strokes, and horizontal single-point baseline", () => {
    mockDataService.getRaceGraphData.and.returnValue(
      of({
        heat_index: -1,
        heat_count: 1,
        scoring_method: "LAP_COUNT",
        max_x: 0,
        max_lap_time: 0,
        max_rank_x: 1,
        max_rank: 2,
        series: [
          {
            id: "s1",
            driver_id: "d1",
            name: "Alice",
            color: "#00e5ff",
            lane: 0,
            visible: true,
            lap_time_points: [],
            ranking_points: [{ x: 0, y: 1, lap_number: 0 }],
            lap_bars: [],
          },
        ],
      }),
    );

    fixture.componentRef.setInput("widget", {
      id: "g3",
      widgetType: "race-line-graph",
      width: 1840,
      height: 512,
      customSettings: {
        graphScope: "race",
        graphMetric: "rankingHistory",
        showLegend: false,
        showPoints: false,
        titleAlign: "center",
        titleColor: "#00e5ff",
        yAxisLabelKey: "HR_HEAT_POSITION",
        dashedGridLines: true,
        glowSeries: true,
        strokeWidth: 4,
      },
    });
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector(".graph-header");
    expect(header.classList.contains("is-centered")).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".y-axis-title")?.textContent?.trim(),
    ).toBe("HR_HEAT_POSITION");
    expect(
      fixture.nativeElement.querySelectorAll(".grid-line.is-dashed").length,
    ).toBeGreaterThan(0);
    const pathEl = fixture.nativeElement.querySelector(
      ".series-path",
    ) as SVGPathElement;
    expect(pathEl.classList.contains("has-glow")).toBeTrue();
    expect(pathEl.getAttribute("d")).toContain("L");
    expect(fixture.nativeElement.querySelectorAll(".series-point").length).toBe(
      0,
    );
  });

  it("should refetch when lapToken increments, render x-axis ticks/label, support soloSeries, and forward reviewRaceId", fakeAsync(() => {
    fixture.componentRef.setInput("parent", {
      reviewRaceId: "hist-42",
      race: { is_demo: true },
    });
    fixture.componentRef.setInput("widget", {
      id: "g4",
      widgetType: "race-line-graph",
      width: 908,
      height: 512,
      customSettings: {
        graphScope: "race",
        graphMetric: "lapTimes",
        showLegend: true,
        showPoints: true,
        glowSeries: true,
        xAxisLabelKey: "OR_X_AXIS",
      },
    });
    fixture.componentRef.setInput("lapToken", 0);
    fixture.detectChanges();

    expect(mockDataService.getRaceGraphData).toHaveBeenCalledTimes(1);
    expect(mockDataService.getRaceGraphData).toHaveBeenCalledWith(
      undefined,
      "hist-42",
      true,
    );
    expect(
      fixture.nativeElement.querySelector(".x-axis-title")?.textContent?.trim(),
    ).toBe("OR_X_AXIS");
    expect(fixture.nativeElement.querySelectorAll(".x-axis-label").length).toBe(
      6,
    );

    fixture.componentRef.setInput("lapToken", 1);
    fixture.detectChanges();
    tick(200);
    expect(mockDataService.getRaceGraphData).toHaveBeenCalledTimes(2);

    component.soloSeries("s1");
    expect(component.renderedSeries[0].hidden).toBeFalse();
  }));

  it("should filter series to targetIndex lane when driverSource is lane", () => {
    mockDataService.getRaceGraphData.and.returnValue(
      of({
        heat_index: 0,
        heat_count: 1,
        scoring_method: "LAP_COUNT",
        max_x: 2,
        max_lap_time: 5.0,
        max_rank_x: 9.0,
        max_rank: 2,
        series: [
          {
            id: "s1",
            driver_id: "d1",
            name: "Alice",
            color: "#ef4444",
            lane: 1,
            visible: true,
            lap_time_points: [{ x: 1, y: 5.0, lap_number: 1 }],
            ranking_points: [{ x: 1, y: 1, lap_number: 1 }],
            lap_bars: [],
          },
          {
            id: "s2",
            driver_id: "d2",
            name: "Bob",
            color: "#3b82f6",
            lane: 2,
            visible: true,
            lap_time_points: [{ x: 1, y: 4.5, lap_number: 1 }],
            ranking_points: [{ x: 1, y: 2, lap_number: 1 }],
            lap_bars: [],
          },
        ],
      }),
    );

    fixture.componentRef.setInput("widget", {
      id: "g-lane",
      widgetType: "race-line-graph",
      customSettings: {
        driverSource: "lane",
        targetIndex: 1,
        graphScope: "heat",
        graphMetric: "lapTimes",
      },
    });
    fixture.detectChanges();

    expect(component.activeData.series.length).toBe(1);
    expect(component.activeData.series[0].id).toBe("s2");
  });
});
