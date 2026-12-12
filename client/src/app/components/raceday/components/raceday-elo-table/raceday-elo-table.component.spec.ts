import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { LiveRatingsResponse } from "@app/services/elo-rankings.service";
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

  it("should render banners, summary cards, team badges, filter tabs, and inline matchup drawers", () => {
    const mockData: LiveRatingsResponse = {
      active_race: true,
      race_id: "r1",
      race_name: "Lap Based",
      race_state: "PRE_RACE",
      is_demo: false,
      counts_for_rankings: false,
      has_started: true,
      k_factor: 32,
      start_rating: 1500,
      provisional_races: 5,
      provisional_multiplier: 2,
      rankings: [
        {
          kind: "driver",
          id: "d1",
          name: "D1",
          pre_race_position: 2,
          live_position: 1,
          pre_race_rating: 1500,
          live_rating: 1533.3,
          live_delta: 33.3,
          races: 1,
          wins: 1,
          last_change: 33.3,
          last_raced: 1,
          provisional: true,
          in_current_race: true,
          group: 0,
          race_rank: 1,
          race_status: "RACING",
          heats_raced: 1,
          total_heats: 4,
          max_gain: 28.6,
          max_loss: -35.4,
          expected_rank: 5.0,
          matchups: [
            {
              opponent_id: "t1",
              opponent_name: "The Boys",
              opponent_kind: "team",
              opponent_rating: 1500,
              opponent_race_rank: 2,
              opponent_status: "PRE_RACE",
              win_probability: 0.55,
              gain_on_win: 3.2,
              loss_on_loss: -3.9,
              draw_delta: -0.4,
              live_delta: 0,
              outcome: "PENDING",
            },
          ],
        },
        {
          kind: "team",
          id: "t1",
          name: "The Boys",
          pre_race_position: 4,
          live_position: 4,
          pre_race_rating: 1500,
          live_rating: 1500,
          live_delta: 0,
          races: 0,
          wins: 0,
          last_change: 0,
          last_raced: 0,
          provisional: true,
          in_current_race: true,
          group: 0,
          race_rank: 2,
          race_status: "PRE_RACE",
          heats_raced: 0,
          total_heats: 4,
          max_gain: 32,
          max_loss: -32,
          expected_rank: 5.5,
          matchups: [],
        },
      ],
    };

    const parent = {
      ensureEloDataLoaded: jasmine.createSpy("ensureEloDataLoaded"),
      setEloViewFilter: jasmine.createSpy("setEloViewFilter"),
      setEloRatingScope: jasmine.createSpy("setEloRatingScope"),
      eloScope: "driver",
      eloRatingScope: "overall",
      eloViewFilter: "all",
      cachedOverallAllCount: 11,
      eloRatingsData: mockData,
    };

    fixture.componentRef.setInput("parent", parent);
    fixture.detectChanges();

    const hostEl: HTMLElement = fixture.nativeElement;
    expect(hostEl.querySelector(".unranked-banner")).toBeTruthy();
    expect(hostEl.querySelectorAll(".record-card").length).toBe(4);
    expect(hostEl.querySelectorAll(".filter-pill").length).toBe(4);
    expect(component.displayedRows.length).toBe(2);
    expect(hostEl.querySelector(".badge-team")).toBeTruthy();

    // Expand D1 inline matchup drawer
    const expandAllBtn = hostEl.querySelector(
      ".expand-all-btn",
    ) as HTMLButtonElement;
    expect(expandAllBtn).toBeTruthy();
    expandAllBtn.click();
    fixture.detectChanges();

    const drawer = hostEl.querySelector(".matchups-drawer-row");
    expect(drawer).toBeTruthy();
    expect(drawer?.textContent).toContain("The Boys");
    expect(drawer?.textContent).toContain("55%");

    // Collapse via toggleExpandAll
    expandAllBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector(".matchups-drawer-row")).toBeNull();

    // Switch scope/filter tab
    component.setActiveTab("race", "race");
    expect(parent.setEloViewFilter).toHaveBeenCalledWith("race");
    expect(parent.setEloRatingScope).toHaveBeenCalledWith("race");

    // Sort by name
    component.sortBy("name", "ELO_COL_DRIVER");
    expect(component.sortColumn).toBe("name");
    expect(component.displayedRows[0].name).toBe("D1");
  });
});
