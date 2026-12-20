import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { CustomSelectComponent } from "@app/components/shared/custom-select/custom-select.component";
import { TranslationService } from "@app/services/translation.service";

import { RacedayLayoutHost } from "./raceday-layout";
import {
  RdlLabelFilterComponent,
  RdlLineupToolsComponent,
  RdlRaceFactsComponent,
  RdlRacePickerComponent,
  RdlStandingsComponent,
  RdlStartComponent,
} from "./rdl-parts.component";

const translations = {
  translate: (key: string, params?: Record<string, unknown>) =>
    params
      ? `${key} ${Object.keys(params)
          .sort()
          .map((k) => `${k}=${params[k]}`)
          .join(" ")}`
      : key,
};

const race = (id: string, extra: Record<string, unknown> = {}) =>
  ({ entity_id: id, name: "Race " + id, ...extra }) as any;

function makeHost(over: Record<string, unknown> = {}): any {
  return {
    selectedParticipants: [],
    unselectedParticipants: [],
    races: [race("r1"), race("r2"), race("r3")],
    quickStartRaces: [],
    selectedRace: undefined,
    seasons: [
      { entity_id: "s1", name: "Winter" },
      { entity_id: "s2", name: "Summer" },
    ],
    selectedSeason: undefined,
    seasonStandings: [],
    eloRankings: [],
    tracks: [],
    isRaceRunning: false,
    isEventMode: false,
    events: [],
    toggleParticipantSelection: jasmine.createSpy("toggle"),
    getParticipantAvatarUrl: () => "",
    getLocalizedName: () => "",
    getLocalizedNickname: () => "",
    carSummary: () => "",
    openCarPick: jasmine.createSpy("openCarPick"),
    selectRace: jasmine.createSpy("selectRace"),
    selectEvent: jasmine.createSpy("selectEvent"),
    selectSeason: jasmine.createSpy("selectSeason"),
    startRace: jasmine.createSpy("startRace"),
    joinRace: jasmine.createSpy("joinRace"),
    promptEndRace: jasmine.createSpy("promptEndRace"),
    editSelectedRace: jasmine.createSpy("editSelectedRace"),
    editSelectedSeason: jasmine.createSpy("editSelectedSeason"),
    openEloExplorer: jasmine.createSpy("openEloExplorer"),
    setPreRaceProjectionsActive: jasmine.createSpy(
      "setPreRaceProjectionsActive",
    ),
    refreshPreRaceProjections: jasmine.createSpy("refreshPreRaceProjections"),
    preRacePrediction: null,
    preRacePredictionLoading: false,
    getTrackName: (r: any) => "Track of " + r.entity_id,
    getHeatRotationTypeDisplay: () => "",
    getHeatRankingDisplay: () => "",
    getFinishValueDisplay: () => "",
    isPracticeRace: () => false,
    saveSettings: jasmine.createSpy("saveSettings"),
    showCarPick: () => false,
    moveParticipant: jasmine.createSpy("moveParticipant"),
    swapParticipants: jasmine.createSpy("swapParticipants"),
    ...over,
  };
}

function create<T>(type: new (...args: any[]) => T, host: any) {
  const fixture = TestBed.createComponent(type);
  fixture.componentRef.setInput("host", host as RacedayLayoutHost);
  fixture.detectChanges();
  return fixture;
}

const all = (f: ComponentFixture<unknown>, css: string): HTMLElement[] =>
  Array.from(f.nativeElement.querySelectorAll(css));

describe("Race Day layout parts", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        RdlRacePickerComponent,
        RdlRaceFactsComponent,
        RdlStartComponent,
        RdlStandingsComponent,
        RdlLineupToolsComponent,
        RdlLabelFilterComponent,
      ],
      providers: [{ provide: TranslationService, useValue: translations }],
    });
  });

  describe("RdlRacePickerComponent", () => {
    it("shows up to `count` race picture cards, recent races first", () => {
      const host = makeHost({ quickStartRaces: [race("r3")] });
      const f = TestBed.createComponent(RdlRacePickerComponent);
      f.componentRef.setInput("host", host);
      f.componentRef.setInput("count", 2);
      f.detectChanges();
      const cards = all(f, ".rdl-fmt");
      expect(cards.length).toBe(2);
      expect(cards[0].textContent).toContain("Race r3");
      expect(cards[0].textContent).toContain("Track of r3");
      expect(cards[1].textContent).toContain("Race r1");
    });

    it("lays the cards out `perRow` per row", () => {
      const f = TestBed.createComponent(RdlRacePickerComponent);
      f.componentRef.setInput("host", makeHost());
      f.componentRef.setInput("perRow", 3);
      f.detectChanges();
      expect(f.componentInstance.columns()).toBe("repeat(3, minmax(0, 1fr))");
    });

    it("marks the selected race and selects a tapped card", () => {
      const host = makeHost({ selectedRace: race("r2") });
      const f = create(RdlRacePickerComponent, host);
      const cards = all(f, ".rdl-fmt");
      expect(cards[1].classList).toContain("active");
      expect(cards[1].getAttribute("aria-pressed")).toBe("true");
      expect(cards[1].querySelector(".rdl-fmt-check")).not.toBeNull();
      expect(cards[0].classList).not.toContain("active");

      cards[2].click();
      expect(host.selectRace).toHaveBeenCalledWith(host.races[2]);
    });

    it("marks no card while an event is chosen", () => {
      const host = makeHost({
        selectedRace: race("r1"),
        isEventMode: true,
        selectedEvent: { entity_id: "e1" },
      });
      const f = create(RdlRacePickerComponent, host);
      expect(all(f, ".rdl-fmt.active").length).toBe(0);
      expect(f.componentInstance.selectedId()).toBe("event:e1");
    });

    it("knows the dropdown value for a race or nothing", () => {
      const f = create(RdlRacePickerComponent, makeHost());
      expect(f.componentInstance.selectedId()).toBe("");
      const f2 = create(
        RdlRacePickerComponent,
        makeHost({ selectedRace: race("r2") }),
      );
      expect(f2.componentInstance.selectedId()).toBe("race:r2");
    });

    it("picks a race or an event from the dropdown", () => {
      const host = makeHost({ events: [{ entity_id: "e1", name: "Cup" }] });
      const f = create(RdlRacePickerComponent, host);
      const select = f.debugElement.queryAll(
        By.directive(CustomSelectComponent),
      )[0].componentInstance as CustomSelectComponent;
      select.change.emit("race:r3");
      expect(host.selectRace).toHaveBeenCalledWith(host.races[2]);
      select.change.emit("event:e1");
      expect(host.selectEvent).toHaveBeenCalledWith(host.events[0]);
    });

    it("ignores unknown dropdown values", () => {
      const host = makeHost();
      const f = create(RdlRacePickerComponent, host);
      f.componentInstance.pick("race:nope");
      f.componentInstance.pick("event:nope");
      f.componentInstance.pick("");
      expect(host.selectRace).not.toHaveBeenCalled();
      expect(host.selectEvent).not.toHaveBeenCalled();
    });

    it("lists no events when the host has none", () => {
      const f = create(RdlRacePickerComponent, makeHost({ events: undefined }));
      expect(f.componentInstance.events()).toEqual([]);
    });

    it("picks a season, or none", () => {
      const host = makeHost();
      const f = create(RdlRacePickerComponent, host);
      const season = f.debugElement.queryAll(
        By.directive(CustomSelectComponent),
      )[1].componentInstance as CustomSelectComponent;
      season.change.emit("s2");
      expect(host.selectSeason).toHaveBeenCalledWith(host.seasons[1]);
      season.change.emit("");
      expect(host.selectSeason).toHaveBeenCalledWith(undefined);
    });

    it("labels both the race/event and season selectors side by side", () => {
      const f = create(RdlRacePickerComponent, makeHost());
      const cols = all(f, ".rdl-select-row .rdl-select-col");
      const labels = all(f, ".rdl-label");
      const selects = all(f, "app-custom-select.rdl-select");

      expect(cols.length).toBe(2);
      expect(cols[0].contains(labels[0])).toBeTrue();
      expect(cols[0].contains(selects[0])).toBeTrue();
      expect(cols[1].contains(labels[1])).toBeTrue();
      expect(cols[1].contains(selects[1])).toBeTrue();

      expect(labels.length).toBe(2);
      expect(labels[0].textContent?.trim()).toBe("RDL_RACE_OR_EVENT");
      expect(labels[0].id).toBe("rdl-race-select-label");
      expect(labels[1].textContent?.trim()).toBe("RDL_SEASON");
      expect(labels[1].id).toBe("rdl-season-select-label");

      expect(selects.length).toBe(2);
      expect(selects[0].getAttribute("aria-labelledby")).toBe(
        "rdl-race-select-label",
      );
      expect(selects[1].getAttribute("aria-labelledby")).toBe(
        "rdl-season-select-label",
      );
    });
  });

  describe("RdlRaceFactsComponent", () => {
    it("asks to pick a race when none is selected", () => {
      const f = create(RdlRaceFactsComponent, makeHost());
      const items = all(f, ".rdl-facts li");
      expect(items.length).toBe(1);
      expect(items[0].textContent).toContain("RDL_PICK_A_RACE");
    });

    it("lists the selected race's facts", () => {
      const host = makeHost({
        selectedRace: race("r1", {
          heat_scoring: { finish_method: "LAPS" },
          fuel_options: { enabled: true },
          auto_start_time: 5,
          auto_advance_time: 5,
        }),
        getFinishValueDisplay: () => "10",
      });
      const f = create(RdlRaceFactsComponent, host);
      const text = all(f, ".rdl-facts li").map((li) => li.textContent);
      expect(text.length).toBe(5);
      expect(text[0]).toContain("RDL_FACT_FINISH_LAPS value=10");
      expect(text[1]).toContain("RDL_FACT_FUEL");
      expect(text[2]).toContain("RDL_FACT_HANDS_FREE_ON");
      expect(text[3]).toContain("RDL_FACT_WARMUP_OFF");
      expect(text[4]).toContain("RDL_FACT_SEASON_OFF");
    });

    it("includes selected season details in the facts list", () => {
      const host = makeHost({
        selectedRace: race("r1", { heat_scoring: { finish_method: "LAPS" } }),
        selectedSeason: {
          entity_id: "s1",
          name: "Summer",
          drops: 1,
          races: [{}, {}],
        },
        getFinishValueDisplay: () => "10",
      });
      const f = create(RdlRaceFactsComponent, host);
      const text = all(f, ".rdl-facts li").map((li) => li.textContent);
      expect(text[text.length - 1]).toContain(
        "RDL_FACT_SEASON_WITH_DROPS drops=1 name=Summer races=2",
      );
    });
  });

  describe("RdlStartComponent", () => {
    it("disables Start and Demo and says why with no drivers", () => {
      const host = makeHost();
      const f = create(RdlStartComponent, host);
      const start = f.nativeElement.querySelector(
        "#start-race-btn",
      ) as HTMLButtonElement;
      const demo = f.nativeElement.querySelector(
        "#demo-race-btn",
      ) as HTMLButtonElement;
      expect(start.disabled).toBeTrue();
      expect(demo.disabled).toBeTrue();
      expect(start.title).toBe("RDL_WHY_NO_DRIVERS");
      expect(f.nativeElement.querySelector(".rdl-why").textContent.trim()).toBe(
        "RDL_WHY_NO_DRIVERS",
      );
    });

    it("starts a real or demo race when ready", () => {
      const host = makeHost({
        selectedParticipants: [{ entity_id: "d1" }],
        selectedRace: race("r1"),
      });
      const f = create(RdlStartComponent, host);
      const start = f.nativeElement.querySelector(
        "#start-race-btn",
      ) as HTMLButtonElement;
      expect(start.disabled).toBeFalse();
      expect(start.title).toBe("RDS_TOOLTIP_START_RACE");
      expect(f.nativeElement.querySelector(".rdl-why").textContent.trim()).toBe(
        "",
      );
      start.click();
      expect(host.startRace).toHaveBeenCalledWith(false);
      f.nativeElement.querySelector("#demo-race-btn").click();
      expect(host.startRace).toHaveBeenCalledWith(true);
    });

    it("offers Join and End while a race runs", () => {
      const host = makeHost({ isRaceRunning: true });
      const f = create(RdlStartComponent, host);
      expect(f.nativeElement.querySelector("#start-race-btn")).toBeNull();
      const [join, end] = all(f, "button");
      expect(join.textContent).toContain("RDS_BTN_JOIN_RACE");
      expect(end.textContent).toContain("RDS_BTN_END_RACE");
      join.click();
      end.click();
      expect(host.joinRace).toHaveBeenCalled();
      expect(host.promptEndRace).toHaveBeenCalled();
    });
  });

  describe("RdlStartComponent layout", () => {
    it("puts a wide Start first and a smaller Demo beside it", () => {
      const f = create(
        RdlStartComponent,
        makeHost({
          selectedParticipants: [{ entity_id: "d1" }],
          selectedRace: race("r1"),
        }),
      );
      f.nativeElement.style.width = "480px";
      const [start, demo] = all(f, ".rdl-start-row button");
      expect(start.id).toBe("start-race-btn");
      expect(demo.id).toBe("demo-race-btn");
      const s = start.getBoundingClientRect();
      const d = demo.getBoundingClientRect();
      expect(d.left).toBeGreaterThan(s.right);
      expect(s.width).toBeGreaterThan(d.width * 1.5);
    });

    it("gives no reason while a race runs", () => {
      const f = create(RdlStartComponent, makeHost({ isRaceRunning: true }));
      expect(f.nativeElement.querySelector(".rdl-why").textContent).toBe("");
    });
  });

  describe("RdlLineupToolsComponent", () => {
    it("shows nothing without drivers", () => {
      const f = create(RdlLineupToolsComponent, {
        ...makeHost(),
        randomizeParticipants: jasmine.createSpy("shuffle"),
        removeAllParticipants: jasmine.createSpy("clear"),
      });
      expect(all(f, ".rdl-tool").length).toBe(0);
    });

    it("offers Remove all for one driver, Shuffle too for more", () => {
      const host = {
        ...makeHost({ selectedParticipants: [{ entity_id: "d1" }] }),
        randomizeParticipants: jasmine.createSpy("shuffle"),
        removeAllParticipants: jasmine.createSpy("clear"),
      };
      const f = create(RdlLineupToolsComponent, host);
      expect(f.nativeElement.querySelector("#rdl-shuffle")).toBeNull();
      f.nativeElement.querySelector("#rdl-remove-all").click();
      expect(host.removeAllParticipants).toHaveBeenCalled();

      host.selectedParticipants = [{ entity_id: "d1" }, { entity_id: "d2" }];
      f.componentRef.setInput("host", { ...host });
      f.detectChanges();
      f.nativeElement.querySelector("#rdl-shuffle").click();
      expect(host.randomizeParticipants).toHaveBeenCalled();
    });
  });

  describe("more line-up buttons", () => {
    it("adds all, sorts by ELO and opens the roster", () => {
      const host = {
        ...makeHost({
          selectedParticipants: [{ entity_id: "d1" }, { entity_id: "d2" }],
          unselectedParticipants: [{ entity_id: "d3" }],
          eloRankings: [{ id: "d1" }],
        }),
        addAllParticipants: jasmine.createSpy("addAll"),
        sortByRanking: jasmine.createSpy("sort"),
        openRacingRosterDialog: jasmine.createSpy("roster"),
      };
      const f = create(RdlLineupToolsComponent, host);
      f.nativeElement.querySelector("#rdl-add-all").click();
      f.nativeElement.querySelector("#rdl-sort-elo").click();
      f.nativeElement.querySelector("#rdl-roster").click();
      expect(host.addAllParticipants).toHaveBeenCalled();
      expect(host.sortByRanking).toHaveBeenCalled();
      expect(host.openRacingRosterDialog).toHaveBeenCalled();
    });

    it("hides Sort by ELO without rankings and Add all with nobody left", () => {
      const host = {
        ...makeHost({
          selectedParticipants: [{ entity_id: "d1" }, { entity_id: "d2" }],
          eloRankings: [],
        }),
        addAllParticipants: jasmine.createSpy("addAll"),
        sortByRanking: jasmine.createSpy("sort"),
      };
      const f = create(RdlLineupToolsComponent, host);
      expect(f.nativeElement.querySelector("#rdl-sort-elo")).toBeNull();
      expect(f.nativeElement.querySelector("#rdl-add-all")).toBeNull();
    });
  });

  describe("RdlLabelFilterComponent", () => {
    it("shows nothing without driver labels", () => {
      const f = create(RdlLabelFilterComponent, makeHost());
      expect(f.nativeElement.querySelector("#rdl-label-filter")).toBeNull();
      expect(f.nativeElement.style.display).toBe("none");
    });

    it("filters by label and toggles Any/All with two or more", () => {
      const host = makeHost({
        driverLabels: [
          { entity_id: "l1", name: "Fast", color: "#f00" },
          { entity_id: "l2", name: "Kids", color: "#0f0" },
        ],
        selectedAvailableLabelIds: ["l1", "l2"],
        availableLabelMatchMode: "all",
        onAvailableLabelFilterChange: jasmine.createSpy("labels"),
        toggleAvailableLabelMatchMode: jasmine.createSpy("mode"),
      });
      const f = create(RdlLabelFilterComponent, host);
      expect(f.nativeElement.style.display).toBe("");
      const select = f.debugElement.query(By.directive(CustomSelectComponent))
        .componentInstance as CustomSelectComponent;
      expect(select).toBeTruthy();
      const mode = f.nativeElement.querySelector("#rdl-label-match-mode");
      expect(mode.textContent).toContain("RDS_MATCH_ALL");
      mode.click();
      expect(host.toggleAvailableLabelMatchMode).toHaveBeenCalled();
    });
  });

  describe("RdlStandingsComponent", () => {
    beforeEach(() => localStorage.removeItem("rcai.raceday.rankTab"));
    afterEach(() => localStorage.removeItem("rcai.raceday.rankTab"));

    it("switches between the season and ELO tabs and remembers it", () => {
      const host = makeHost({
        selectedSeason: { entity_id: "s1", name: "Winter", race_ids: [] },
      });
      const f = create(RdlStandingsComponent, host);
      expect(f.componentInstance.tab()).toBe("season");
      f.nativeElement.querySelector("#rdl-tab-elo").click();
      f.detectChanges();
      expect(f.nativeElement.querySelector("app-elo-summary")).not.toBeNull();
      expect(localStorage.getItem("rcai.raceday.rankTab")).toBe("elo");
      // A new page keeps the choice, even with a season picked.
      expect(create(RdlStandingsComponent, host).componentInstance.tab()).toBe(
        "elo",
      );
    });

    it("offers a season picker on the season tab when none is picked", () => {
      const host = makeHost();
      const f = create(RdlStandingsComponent, host);
      f.nativeElement.querySelector("#rdl-tab-season").click();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain("RDL_NO_SEASON_NOTE");
      const select = f.debugElement.query(By.directive(CustomSelectComponent))
        .componentInstance as CustomSelectComponent;
      select.change.emit("s2");
      expect(host.selectSeason).toHaveBeenCalledWith(host.seasons[1]);
    });

    it("shows the ELO list without a season, with Explore", () => {
      const host = makeHost();
      const f = create(RdlStandingsComponent, host);
      expect(f.nativeElement.querySelector("app-elo-summary")).not.toBeNull();
      expect(f.nativeElement.querySelector("app-season-summary")).toBeNull();
      f.nativeElement.querySelector("#elo-summary-explore-btn").click();
      expect(host.openEloExplorer).toHaveBeenCalled();
    });

    it("shows the season standings with Edit when a season is picked", () => {
      const host = makeHost({
        selectedSeason: { entity_id: "s1", name: "Winter", race_ids: [] },
      });
      const f = create(RdlStandingsComponent, host);
      expect(f.nativeElement.querySelector("app-elo-summary")).toBeNull();
      expect(
        f.nativeElement.querySelector("#season-detail-name").textContent,
      ).toContain("Winter");
      f.nativeElement.querySelector("#edit-selected-season-btn").click();
      expect(host.editSelectedSeason).toHaveBeenCalled();
    });

    it("switches to the projections tab, remembers it, and activates pre-race predictions", () => {
      const host = makeHost({
        selectedRace: race("r1", {
          heat_scoring: { finish_method: "Timed" },
        }),
        selectedParticipants: [{ entity_id: "d1", name: "Ann" }],
        getLocalizedName: (p: any) => p.name,
        preRacePrediction: {
          heat_index: 0,
          completed_laps: 0,
          win_probabilities: { d1: 1.0 },
          podium_probabilities: { d1: 1.0 },
          projected_standings: [
            {
              driver_id: "d1",
              driver_name: "Ann",
              projected_rank: 1,
              projected_laps: 32.5,
              projected_time_seconds: 120.0,
              win_probability: 1.0,
              podium_probability: 1.0,
              historical_laps: 40,
              total_simulations: 1000,
            },
          ],
          heat_forecasts: [],
        },
      });
      const f = create(RdlStandingsComponent, host);
      expect(host.setPreRaceProjectionsActive).toHaveBeenCalledWith(false);

      f.nativeElement.querySelector("#rdl-tab-projections").click();
      f.detectChanges();

      expect(f.componentInstance.tab()).toBe("projections");
      expect(localStorage.getItem("rcai.raceday.rankTab")).toBe("projections");
      expect(host.setPreRaceProjectionsActive).toHaveBeenCalledWith(true);
      const summary = f.nativeElement.querySelector("app-projection-summary");
      expect(summary).not.toBeNull();
      expect(summary.textContent).toContain("Ann");
      expect(summary.textContent).toContain("100%");
      expect(summary.textContent).toContain("32.5");

      expect(
        f.nativeElement.querySelector(".rdl-tabs #rdl-projections-help"),
      ).toBeNull();
      expect(
        summary.querySelector("#projection-summary-refresh-btn"),
      ).toBeNull();
      const helpBtn = summary.querySelector("#rdl-projections-help");
      expect(helpBtn).not.toBeNull();
      spyOn(f.componentInstance, "showProjectionsHelp");
      helpBtn.click();
      expect(f.componentInstance.showProjectionsHelp).toHaveBeenCalled();

      // Restoring from localStorage keeps projections active on mount.
      const host2 = makeHost();
      const f2 = create(RdlStandingsComponent, host2);
      expect(f2.componentInstance.tab()).toBe("projections");
      expect(host2.setPreRaceProjectionsActive).toHaveBeenCalledWith(true);
    });
  });
});
