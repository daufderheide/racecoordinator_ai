import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayEloTableComponent } from "./raceday-elo-table.component";

describe("RacedayEloTableComponent", () => {
  let component: RacedayEloTableComponent;
  let fixture: ComponentFixture<RacedayEloTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RacedayEloTableComponent, TranslatePipe],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayEloTableComponent);
    component = fixture.componentInstance;
  });

  it("should filter ELO rows by viewFilter and select driver on click", () => {
    const parent = {
      ensureEloDataLoaded: jasmine.createSpy("ensureEloDataLoaded"),
      setSelectedEloDriverKey: jasmine.createSpy("setSelectedEloDriverKey"),
      eloScope: "driver",
      eloViewFilter: "race",
      eloRatingsData: {
        rankings: [
          {
            kind: "driver",
            id: "d1",
            name: "Alice",
            live_position: 2,
            in_current_race: true,
          },
          {
            kind: "driver",
            id: "d2",
            name: "Bob",
            live_position: 1,
            in_current_race: false,
          },
        ],
      },
    };
    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    expect(component.rows.length).toBe(1);
    expect(component.rows[0].id).toBe("d1");
    component.onSelectRow(component.rows[0]);
    expect(parent.setSelectedEloDriverKey).toHaveBeenCalledWith("d1");
  });
});
