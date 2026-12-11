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
                },
                {
                  lap_number: 2,
                  lap_time: 4.0,
                  average_lap_time: 4.5,
                  is_best: true,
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

  it("should render bars and average reference line for matched hostDriver", () => {
    fixture.componentRef.setInput("parent", { activeDriverId: "d2" });
    fixture.componentRef.setInput("widget", {
      id: "b1",
      widgetType: "lap-bar-chart",
      customSettings: { driverSource: "hostDriver", graphScope: "race" },
    });
    fixture.detectChanges();

    expect(component.bars.length).toBe(2);
    expect(component.bars[1].color).toBe("#10b981");
    expect(component.averageLineY).not.toBeNull();
    expect(component.averageTimeValue).toBe(4.5);
  });
});
