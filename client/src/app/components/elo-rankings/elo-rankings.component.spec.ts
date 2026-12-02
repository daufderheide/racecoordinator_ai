import { HttpClientTestingModule } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { of } from "rxjs";
import { EloRankingsService } from "@app/services/elo-rankings.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";

import { DefaultEloRankingsComponent } from "./default-elo-rankings.component";
import { EloRankingsComponent } from "./elo-rankings.component";

describe("EloRankingsComponent", () => {
  let component: EloRankingsComponent;
  let fixture: ComponentFixture<EloRankingsComponent>;

  const mockRaceConnectionService = {
    raceState$: of(0),
    overallStandingsUpdate$: of(null),
    connect: jasmine.createSpy("connect"),
    disconnect: jasmine.createSpy("disconnect"),
  };

  const mockRaceService = {
    getRace: () => ({ entity_id: "race_1", name: "Test Race" }),
    currentHeat$: of(null),
    selectedRace$: of(null),
  };

  const mockTranslationService = {
    translate: (key: string) => key,
  };

  const mockEloRankingsService = {
    getLiveRatings: () =>
      of({
        active_race: true,
        race_id: "race_1",
        race_name: "Test Race",
        race_state: "NOT_STARTED",
        is_demo: false,
        counts_for_rankings: true,
        has_started: false,
        k_factor: 32,
        start_rating: 1500,
        provisional_races: 5,
        provisional_multiplier: 2,
        rankings: [],
      }),
  };

  const mockHelpLinkService = {
    openHelp: jasmine.createSpy("openHelp"),
  };

  beforeEach(async () => {
    mockRaceConnectionService.disconnect.calls.reset();
    mockRaceConnectionService.connect.calls.reset();

    TestBed.overrideComponent(DefaultEloRankingsComponent, {
      set: {
        providers: [
          { provide: EloRankingsService, useValue: mockEloRankingsService },
          {
            provide: RaceConnectionService,
            useValue: mockRaceConnectionService,
          },
          { provide: RaceService, useValue: mockRaceService },
          { provide: TranslationService, useValue: mockTranslationService },
          { provide: HelpLinkService, useValue: mockHelpLinkService },
        ],
      },
    });

    await TestBed.configureTestingModule({
      imports: [EloRankingsComponent, HttpClientTestingModule],
      providers: [
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: EloRankingsService, useValue: mockEloRankingsService },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EloRankingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create component", () => {
    expect(component).toBeTruthy();
  });

  it("should disconnect on ngOnDestroy and onPageHide", () => {
    const defaultDebugEl = fixture.debugElement.query(
      By.directive(DefaultEloRankingsComponent),
    );
    const defaultComponent =
      defaultDebugEl.componentInstance as DefaultEloRankingsComponent;
    defaultComponent.ngOnDestroy();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith();

    mockRaceConnectionService.disconnect.calls.reset();
    defaultComponent.onPageHide();
    expect(mockRaceConnectionService.disconnect).toHaveBeenCalledWith();
  });
});
