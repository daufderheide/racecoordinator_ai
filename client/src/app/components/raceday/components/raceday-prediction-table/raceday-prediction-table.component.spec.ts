import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayPredictionTableComponent } from "./raceday-prediction-table.component";

describe("RacedayPredictionTableComponent", () => {
  let component: RacedayPredictionTableComponent;
  let fixture: ComponentFixture<RacedayPredictionTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayPredictionTableComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayPredictionTableComponent);
    component = fixture.componentInstance;
  });

  it("should render sorted latest projections and drill into driver results on click", () => {
    const parent = {
      ensurePredictionDataLoaded: jasmine.createSpy(
        "ensurePredictionDataLoaded",
      ),
      openDriverResults: jasmine.createSpy("openDriverResults"),
      predictionRecord: {
        pre_race: { projected_standings: [] },
        realtime_snapshots: [
          {
            projected_standings: [
              {
                driver_id: "d2",
                driver_name: "Bob",
                projected_rank: 2,
                projected_laps: 40,
                projected_time_seconds: 120,
                win_probability: 0.3,
                podium_probability: 0.7,
              },
              {
                driver_id: "d1",
                driver_name: "Alice",
                projected_rank: 1,
                projected_laps: 44,
                projected_time_seconds: 118,
                win_probability: 0.7,
                podium_probability: 0.9,
              },
            ],
          },
        ],
      },
      evaluationRecord: {
        driver_evaluations: [{ driver_id: "d1", actual_rank: 1 }],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    expect(parent.ensurePredictionDataLoaded).toHaveBeenCalled();
    expect(component.projections[0].driver_id).toBe("d1");
    expect(component.getActualRank("d1")).toBe(1);

    component.onSelectDriver(component.projections[0]);
    expect(parent.openDriverResults).toHaveBeenCalledWith("d1");
    expect(
      fixture.nativeElement.querySelectorAll(".prob-bar-fill.win-fill").length,
    ).toBe(2);
    expect(
      fixture.nativeElement.querySelectorAll(".prob-bar-fill.podium-fill")
        .length,
    ).toBe(2);
  });
});
