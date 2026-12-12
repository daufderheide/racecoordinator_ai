import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayEloHistoryGraphWidgetComponent } from "./raceday-elo-history-graph.component";

describe("RacedayEloHistoryGraphWidgetComponent", () => {
  let component: RacedayEloHistoryGraphWidgetComponent;
  let fixture: ComponentFixture<RacedayEloHistoryGraphWidgetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayEloHistoryGraphWidgetComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayEloHistoryGraphWidgetComponent);
    component = fixture.componentInstance;
  });

  it("should request elo data on init and filter by scope", () => {
    const ensureEloDataLoaded = jasmine.createSpy("ensureEloDataLoaded");
    fixture.componentRef.setInput("parent", {
      ensureEloDataLoaded,
      eloScope: "team",
      eloViewFilter: "race",
      selectedEloDriverKey: "t1",
      eloRatingsData: {
        start_rating: 1600,
        rankings: [
          { kind: "driver", id: "d1", name: "Alice" },
          { kind: "team", id: "t1", name: "Team A" },
        ],
      },
    });
    fixture.detectChanges();

    expect(ensureEloDataLoaded).toHaveBeenCalled();
    expect(component.rows.length).toBe(1);
    expect(component.rows[0].id).toBe("t1");
    expect(component.focusedKeys).toEqual(["team:t1"]);
    expect(component.startRating).toBe(1600);
  });

  it("should include both driver and team entries when eloScope is driver and forward scope and raceName", () => {
    fixture.componentRef.setInput("parent", {
      ensureEloDataLoaded: jasmine.createSpy("ensureEloDataLoaded"),
      eloScope: "driver",
      eloRatingScope: "race",
      eloViewFilter: "all",
      selectedEloDriverKey: "",
      eloRatingsData: {
        race_name: "Heat Finale",
        start_rating: 1500,
        rankings: [
          { kind: "driver", id: "d1", name: "Alice" },
          { kind: "team", id: "t1", name: "Team A" },
        ],
      },
    });
    fixture.detectChanges();

    expect(component.rows.length).toBe(2);
    expect(component.ratingScope).toBe("race");
    expect(component.raceName).toBe("Heat Finale");
    expect(component.focusedKeys).toBeNull();
  });
});
