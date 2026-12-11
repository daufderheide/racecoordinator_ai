import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayEloMatchupsComponent } from "./raceday-elo-matchups.component";

describe("RacedayEloMatchupsComponent", () => {
  let component: RacedayEloMatchupsComponent;
  let fixture: ComponentFixture<RacedayEloMatchupsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayEloMatchupsComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayEloMatchupsComponent);
    component = fixture.componentInstance;
  });

  it("should load elo matchups for selected driver key", () => {
    const ensureEloDataLoaded = jasmine.createSpy("ensureEloDataLoaded");
    fixture.componentRef.setInput("parent", {
      ensureEloDataLoaded,
      eloScope: "driver",
      selectedEloDriverKey: "d2",
      eloRatingsData: {
        rankings: [
          { kind: "driver", id: "d1", name: "Alice", matchups: [] },
          {
            kind: "driver",
            id: "d2",
            name: "Bob",
            matchups: [
              {
                opponent_id: "d1",
                opponent_name: "Alice",
                win_probability: 0.4,
                live_delta: -5,
                opponent_rating: 1550,
                outcome: "BEHIND",
              },
            ],
          },
        ],
      },
    });
    fixture.detectChanges();

    expect(ensureEloDataLoaded).toHaveBeenCalled();
    expect(component.selectedDriver?.id).toBe("d2");
    expect(component.matchups.length).toBe(1);
    expect(component.matchups[0].opponent_name).toBe("Alice");
  });
});
