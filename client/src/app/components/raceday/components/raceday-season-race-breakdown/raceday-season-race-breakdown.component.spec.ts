import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedaySeasonRaceBreakdownComponent } from "./raceday-season-race-breakdown.component";

describe("RacedaySeasonRaceBreakdownComponent", () => {
  let component: RacedaySeasonRaceBreakdownComponent;
  let fixture: ComponentFixture<RacedaySeasonRaceBreakdownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedaySeasonRaceBreakdownComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedaySeasonRaceBreakdownComponent);
    component = fixture.componentInstance;
  });

  it("should request season data on init and toggle race breakdown expansion", () => {
    const ensureSeasonDataLoaded = jasmine.createSpy("ensureSeasonDataLoaded");
    const races = [
      {
        race_id: "r1",
        race_name: "Race 1",
        timestamp: 1000,
        driver_results: [
          { driver_id: "d1", driver_name: "Alice", total_points: 25 },
        ],
      },
    ];
    fixture.componentRef.setInput("parent", {
      ensureSeasonDataLoaded,
      seasonData: { races },
    });
    fixture.detectChanges();

    expect(ensureSeasonDataLoaded).toHaveBeenCalled();
    expect(component.races.length).toBe(1);
    expect(component.isExpanded(races[0] as any, 0)).toBeFalse();

    component.toggleExpand(races[0] as any, 0);
    expect(component.isExpanded(races[0] as any, 0)).toBeTrue();
  });
});
