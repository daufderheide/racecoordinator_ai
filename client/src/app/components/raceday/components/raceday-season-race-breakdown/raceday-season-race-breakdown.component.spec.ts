import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import {
  mockSettingsService,
  mockTranslationService,
} from "@app/testing/unit-test-mocks";

import { RacedaySeasonRaceBreakdownComponent } from "./raceday-season-race-breakdown.component";

describe("RacedaySeasonRaceBreakdownComponent", () => {
  let component: RacedaySeasonRaceBreakdownComponent;
  let fixture: ComponentFixture<RacedaySeasonRaceBreakdownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedaySeasonRaceBreakdownComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: SettingsService, useValue: mockSettingsService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedaySeasonRaceBreakdownComponent);
    component = fixture.componentInstance;
  });

  it("should request season data on init, sort races chronologically, and toggle race and driver bonus expansion", () => {
    const ensureSeasonDataLoaded = jasmine.createSpy("ensureSeasonDataLoaded");
    const races = [
      {
        race_id: "live_race",
        race_name: "Race 2",
        timestamp: 2000,
        is_demo: true,
        driver_results: [
          {
            driver_id: "d1",
            driver_name: "Alice",
            overall_rank: 1,
            overall_points: 25,
            overall_bonus_points: 2,
            overall_bonus_breakdown: {
              fastest_lap: 1,
              fastest_lap_lane_2: 1,
            },
            heat_points: 10,
            heat_bonus_points: 3,
            heat_bonus_breakdown: {
              led_lap_heat_1: 1,
              most_laps_led_heat_2: 2,
            },
            total_points: 40,
          },
        ],
      },
      {
        race_id: "r1",
        race_name: "Race 1",
        timestamp: 1000,
        is_demo: false,
        driver_results: [
          {
            driver_id: "d2",
            driver_name: "Bob",
            overall_rank: 1,
            overall_points: 25,
            heat_points: 8,
            total_points: 33,
          },
        ],
      },
    ];
    fixture.componentRef.setInput("parent", {
      ensureSeasonDataLoaded,
      seasonData: { races },
    });
    fixture.detectChanges();

    expect(ensureSeasonDataLoaded).toHaveBeenCalled();
    expect(component.races.map((r) => r.race_id)).toEqual(["r1", "live_race"]);
    expect(component.isExpanded(component.races[1] as any, 1)).toBeFalse();

    component.toggleExpand(component.races[1] as any, 1);
    expect(component.isExpanded(component.races[1] as any, 1)).toBeTrue();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain("ELO_STATE_LIVE");
    expect(text).toContain("SE_BADGE_DEMO");
    expect(text).toContain("Alice");

    expect(
      component.isDriverExpanded(component.races[1] as any, 1, "d1"),
    ).toBeFalse();
    component.toggleDriverExpand(component.races[1] as any, 1, "d1");
    expect(
      component.isDriverExpanded(component.races[1] as any, 1, "d1"),
    ).toBeTrue();
    fixture.detectChanges();

    const overallEntries = component.getOverallBonusEntries(
      component.races[1].driver_results[0] as any,
    );
    expect(overallEntries.map((e) => e.labelKey)).toEqual([
      "SS_BONUS_FASTEST_LAP",
      "SS_BONUS_FASTEST_LAP_LANE_NUM",
    ]);
    expect(overallEntries[1].params).toEqual({ lane: "2" });

    const heatEntries = component.getHeatBonusEntries(
      component.races[1].driver_results[0] as any,
    );
    expect(heatEntries.map((e) => e.labelKey)).toEqual([
      "SS_BONUS_LED_LAP_HEAT_NUM",
      "SS_BONUS_MOST_LAPS_LED_HEAT_NUM",
    ]);
    expect(heatEntries.map((e) => e.params)).toEqual([
      { heat: "1" },
      { heat: "2" },
    ]);
  });
});
