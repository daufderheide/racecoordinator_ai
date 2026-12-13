import { ComponentFixture, TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayLapBarChartComponent } from "./raceday-lap-bar-chart.component";

describe("RacedayLapBarChartComponent", () => {
  let component: RacedayLapBarChartComponent;
  let fixture: ComponentFixture<RacedayLapBarChartComponent>;
  let mockDataService: any;

  beforeEach(async () => {
    mockDataService = {
      getRaceGraphData: jasmine.createSpy("getRaceGraphData").and.returnValue(
        of({
          heat_index: -1,
          heat_count: 1,
          scoring_method: "LAP_COUNT",
          max_x: 10,
          max_lap_time: 5,
          max_rank_x: 10,
          max_rank: 1,
          series: [
            {
              id: "s1",
              driver_id: "d2",
              name: "Bob",
              color: "#3b82f6",
              lane: 1,
              visible: true,
              lap_time_points: [],
              ranking_points: [],
              lap_bars: [
                {
                  lap_number: 1,
                  lap_time: 5.0,
                  average_lap_time: 5.0,
                  is_best: false,
                  segments: [1.8, 3.2],
                },
                {
                  lap_number: 2,
                  lap_time: 4.0,
                  average_lap_time: 4.5,
                  is_best: true,
                  segments: [1.5, 2.5],
                },
              ],
            },
          ],
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [RacedayLapBarChartComponent, TranslatePipe],
      providers: [
        { provide: DataService, useValue: mockDataService },
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayLapBarChartComponent);
    component = fixture.componentInstance;
  });

  it("should render slim segmented bars, dashed average line, and hover card", () => {
    fixture.componentRef.setInput("parent", {
      activeDriverId: "d2",
      participants: [
        {
          team: { name: "The Boys" },
          driver: { entity_id: "d2", nickname: "Bank Farter", name: "Alex" },
        },
      ],
    });
    mockDataService.getRaceGraphData.and.returnValue(
      of({
        heat_index: 0,
        heat_count: 1,
        scoring_method: "LAP_COUNT",
        max_x: 2,
        max_lap_time: 5,
        max_rank_x: 10,
        max_rank: 1,
        series: [
          {
            id: "s1",
            driver_id: "d2",
            name: "The Boys",
            color: "#3b82f6",
            lane: 1,
            visible: true,
            lap_time_points: [],
            ranking_points: [],
            lap_bars: [
              {
                lap_number: 1,
                lap_time: 5.0,
                average_lap_time: 5.0,
                is_best: false,
                segments: [1.8, 3.2],
                driver_id: "d2",
              },
              {
                lap_number: 2,
                lap_time: 4.0,
                average_lap_time: 4.5,
                is_best: true,
                segments: [1.5, 2.5],
                driver_id: "d2",
              },
            ],
          },
        ],
      }),
    );
    fixture.componentRef.setInput("widget", {
      id: "b1",
      widgetType: "lap-bar-chart",
      customSettings: { driverSource: "hostDriver", graphScope: "race" },
    });
    fixture.detectChanges();

    expect(component.bars.length).toBe(2);
    expect(component.bars[1].color).toBe("#10b981");
    expect(component.bars[0].segments.length).toBe(2);
    expect(component.bars[0].segments[0].color).toBe("#00e5ff");
    expect(component.bars[0].segments[1].color).toBe("#d500f9");
    expect(component.averageLinePercent).toBeCloseTo(90, 2);
    expect(component.averageTimeValue).toBe(4.5);

    const segEls = fixture.nativeElement.querySelectorAll(".lap-bar-segment");
    expect(segEls.length).toBe(4);
    expect(
      fixture.nativeElement.querySelector(".lap-chart-avg-line"),
    ).toBeTruthy();

    const firstBar = fixture.nativeElement.querySelector(
      ".lap-bar",
    ) as HTMLElement;
    firstBar.dispatchEvent(new MouseEvent("mouseenter"));
    fixture.detectChanges();

    const tooltip = fixture.nativeElement.querySelector(".lap-bar-tooltip");
    expect(tooltip).toBeTruthy();
    expect(tooltip.textContent).toContain("Bank Farter");
    expect(tooltip.textContent).toContain("5.000");
    expect(tooltip.textContent).toContain("1.800");
    expect(tooltip.textContent).toContain("3.200");

    firstBar.dispatchEvent(new MouseEvent("mouseleave"));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector(".lap-bar-tooltip")).toBeNull();
  });

  it("should resolve lane driverSource strictly by targetIndex and respect heatSource current", () => {
    fixture.componentRef.setInput("parent", {
      heats: [{ objectId: "h0" }, { objectId: "h1" }],
      currentHeat: { objectId: "h1" },
    });
    fixture.componentRef.setInput("selectedHeatIndex", 0);
    fixture.componentRef.setInput("widget", {
      id: "b2",
      widgetType: "lap-bar-chart",
      customSettings: {
        driverSource: "lane",
        targetIndex: 1,
        graphScope: "heat",
        heatSource: "current",
      },
    });
    fixture.detectChanges();

    expect(mockDataService.getRaceGraphData).toHaveBeenCalledWith(1);
    // Series has lane 1 only, so targetIndex 1 (lane 2) should return empty instead of falling back to lane 1
    expect(component.activeSeries).toBeNull();
    expect(component.bars.length).toBe(0);
  });
});
