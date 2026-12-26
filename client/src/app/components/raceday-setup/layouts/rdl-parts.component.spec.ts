import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { CustomSelectComponent } from "@app/components/shared/custom-select/custom-select.component";
import { TranslationService } from "@app/services/translation.service";

import { RacedayLayoutHost } from "./raceday-layout";
import {
  RdlLabelFilterComponent,
  RdlLineupToolsComponent,
  RdlRaceBoxComponent,
  RdlSeasonSelectComponent,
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
    startDemo: jasmine.createSpy("startDemo"),
    openDemoSettings: jasmine.createSpy("openDemoSettings"),
    joinRace: jasmine.createSpy("joinRace"),
    promptEndRace: jasmine.createSpy("promptEndRace"),
    editSelectedRace: jasmine.createSpy("editSelectedRace"),
    editSelectedEvent: jasmine.createSpy("editSelectedEvent"),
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
    getOverallRankingDisplay: () => "",
    getLayoutDisplay: () => "",
    formatEnumDisplay: () => "",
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
        RdlRaceBoxComponent,
        RdlSeasonSelectComponent,
        RdlStartComponent,
        RdlStandingsComponent,
        RdlLineupToolsComponent,
        RdlLabelFilterComponent,
      ],
      providers: [{ provide: TranslationService, useValue: translations }],
    });
  });

  describe("RdlRaceBoxComponent", () => {
    const pick = (f: ComponentFixture<unknown>) =>
      f.debugElement.query(
        By.css("app-custom-select[aria-labelledby='rdl-race-select-label']"),
      ).componentInstance as CustomSelectComponent;

    it("knows the dropdown value for a race, an event or nothing", () => {
      const value = (over: Record<string, unknown>) =>
        create(
          RdlRaceBoxComponent,
          makeHost(over),
        ).componentInstance.selectedId();
      expect(value({})).toBe("");
      expect(value({ selectedRace: race("r2") })).toBe("race:r2");
      expect(
        value({
          selectedRace: race("r1"),
          isEventMode: true,
          selectedEvent: { entity_id: "e1" },
        }),
      ).toBe("event:e1");
    });

    it("picks a race or an event from the dropdown", () => {
      const host = makeHost({ events: [{ entity_id: "e1", name: "Cup" }] });
      const select = pick(create(RdlRaceBoxComponent, host));
      select.change.emit("race:r3");
      expect(host.selectRace).toHaveBeenCalledWith(host.races[2]);
      select.change.emit("event:e1");
      expect(host.selectEvent).toHaveBeenCalledWith(host.events[0]);
    });

    it("ignores unknown dropdown values", () => {
      const host = makeHost({ events: undefined });
      const f = create(RdlRaceBoxComponent, host);
      for (const v of ["race:nope", "event:nope", ""]) {
        f.componentInstance.pick(v);
      }
      expect(host.selectRace).not.toHaveBeenCalled();
      expect(host.selectEvent).not.toHaveBeenCalled();
    });

    it("shows the race's settings below it, and opens it to edit", () => {
      const host = makeHost({
        selectedRace: race("r1", {
          heat_scoring: { finish_method: "Lap" },
          fuel_options: { enabled: true },
        }),
        getFinishValueDisplay: () => "10",
      });
      const f = create(RdlRaceBoxComponent, host);
      const rows = all(f, ".rdl-details > div").map((d) =>
        d.textContent!.trim(),
      );
      expect(rows).toContain("RM_LABEL_FINISH_METHODRDL_FINISH_LAPS value=10");
      expect(rows).toContain("RM_LABEL_FUEL_RACEGEN_YES");
      expect(
        f.nativeElement.querySelector("app-rdl-season-select"),
      ).not.toBeNull();
      f.nativeElement.querySelector("#rdl-edit-race").click();
      expect(host.editSelectedRace).toHaveBeenCalled();
    });

    it("lays out the race details in two fixed columns matching the paired order", () => {
      const host = makeHost({
        selectedRace: race("r1", {
          track_entity_id: "t1",
          heat_rotation_type: "RoundRobin",
          heat_scoring: { finish_method: "Timed", finish_value: 150 },
          fuel_options: { enabled: true },
        }),
        tracks: [{ entity_id: "t1", name: "Oval", lanes: [{}, {}] }],
        heatCount: 6,
        getLayoutDisplay: () => "Race Day (RC2)",
        getHeatRankingDisplay: () => "Lap Count",
        getOverallRankingDisplay: () => "Total Time",
        getHeatRotationTypeDisplay: () => "Round Robin",
        getFinishValueDisplay: () => "150",
      });
      const f = create(RdlRaceBoxComponent, host);
      (f.nativeElement as HTMLElement).style.width = "360px";
      f.detectChanges();
      const cells = all(f, ".rdl-details > div");
      const labels = cells.map((c) =>
        c.querySelector("dt")!.textContent!.trim(),
      );
      expect(labels).toEqual([
        "RM_LABEL_TRACK",
        "RM_LABEL_LAYOUT",
        "RM_LABEL_HEAT_RANKING",
        "RM_LABEL_OVERALL_RANKING",
        "RM_LABEL_HEAT_ROTATION",
        "RDL_LABEL_HEATS",
        "RM_LABEL_FINISH_METHOD",
        "RM_LABEL_FUEL_RACE",
        "RM_LABEL_HANDS_FREE",
        "RM_LABEL_WARMUP_TIME",
      ]);
      const rects = cells.map((c) => c.getBoundingClientRect());
      for (let row = 0; row < 5; row++) {
        const left = rects[row * 2];
        const right = rects[row * 2 + 1];
        expect(Math.round(left.top)).toBe(Math.round(right.top));
        expect(right.left).toBeGreaterThan(left.right);
      }
    });

    it("renders the season edit button beside the race edit button when both are selected", () => {
      const host = makeHost({
        selectedRace: race("r1"),
        selectedSeason: { entity_id: "s1", name: "Winter" },
      });
      const f = create(RdlRaceBoxComponent, host);
      f.nativeElement.querySelector("#rdl-edit-race").click();
      f.nativeElement.querySelector("#rdl-edit-season").click();
      expect(host.editSelectedRace).toHaveBeenCalled();
      expect(host.editSelectedSeason).toHaveBeenCalled();
    });

    it("lists an event's races instead and opens the event to edit", () => {
      const host = makeHost({
        isEventMode: true,
        selectedEvent: {
          entity_id: "e1",
          name: "Cup",
          races: [{ raceId: "r1" }],
        },
      });
      const f = create(RdlRaceBoxComponent, host);
      expect(all(f, ".rdl-details").length).toBe(0);
      expect(all(f, ".rdl-facts li")[0].textContent).toContain(
        "RDL_FACT_EVENT count=1 name=Cup",
      );
      const editBtn = f.nativeElement.querySelector(
        "#rdl-edit-race",
      ) as HTMLButtonElement;
      expect(editBtn).not.toBeNull();
      expect(editBtn.title).toBe("RDS_TOOLTIP_EDIT_EVENT");
      editBtn.click();
      expect(host.editSelectedEvent).toHaveBeenCalled();
      expect(host.editSelectedRace).not.toHaveBeenCalled();
    });

    it("asks to pick a race when there is none", () => {
      const f = create(RdlRaceBoxComponent, makeHost());
      expect(f.nativeElement.textContent).toContain("RDL_PICK_A_RACE");
    });
  });

  describe("RdlSeasonSelectComponent", () => {
    it("picks a season, or none", () => {
      const host = makeHost();
      const f = create(RdlSeasonSelectComponent, host);
      const select = f.debugElement.query(By.directive(CustomSelectComponent))
        .componentInstance as CustomSelectComponent;
      select.change.emit("s2");
      expect(host.selectSeason).toHaveBeenCalledWith(host.seasons[1]);
      select.change.emit("");
      expect(host.selectSeason).toHaveBeenCalledWith(undefined);
    });

    it("offers Edit only with a season", () => {
      const without = create(RdlSeasonSelectComponent, makeHost());
      expect(
        without.nativeElement.querySelector("#rdl-edit-season"),
      ).toBeNull();
      const host = makeHost({ selectedSeason: { entity_id: "s1" } });
      const f = create(RdlSeasonSelectComponent, host);
      f.nativeElement.querySelector("#rdl-edit-season").click();
      expect(host.editSelectedSeason).toHaveBeenCalled();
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
      const gear = f.nativeElement.querySelector(
        "#demo-settings-btn",
      ) as HTMLButtonElement;
      expect(gear.disabled).toBeFalse();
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
      expect(host.startDemo).toHaveBeenCalled();
      expect(host.startRace).not.toHaveBeenCalledWith(true);
      expect(host.openDemoSettings).not.toHaveBeenCalled();
    });

    it("opens the demo settings from the gear next to Demo Race", () => {
      const host = makeHost({
        selectedParticipants: [{ entity_id: "d1" }],
        selectedRace: race("r1"),
      });
      const f = create(RdlStartComponent, host);
      const gear = f.nativeElement.querySelector(
        "#demo-settings-btn",
      ) as HTMLButtonElement;
      expect(gear.getAttribute("aria-label")).toBe("RDS_DEMO_CONFIG_TITLE");
      gear.click();
      expect(host.openDemoSettings).toHaveBeenCalled();
      expect(host.startDemo).not.toHaveBeenCalled();
    });

    it("hides the demo gear while a race runs", () => {
      const f = create(RdlStartComponent, makeHost({ isRaceRunning: true }));
      expect(f.nativeElement.querySelector("#demo-settings-btn")).toBeNull();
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
    it("puts a wide Start first, then Demo with its gear", () => {
      const f = create(
        RdlStartComponent,
        makeHost({
          selectedParticipants: [{ entity_id: "d1" }],
          selectedRace: race("r1"),
        }),
      );
      f.nativeElement.style.width = "480px";
      const [start, demo, gear] = all(f, ".rdl-start-row button");
      expect(start.id).toBe("start-race-btn");
      expect(demo.id).toBe("demo-race-btn");
      expect(gear.id).toBe("demo-settings-btn");
      const s = start.getBoundingClientRect();
      const d = demo.getBoundingClientRect();
      const g = gear.getBoundingClientRect();
      expect(d.left).toBeGreaterThan(s.right);
      expect(s.width).toBeGreaterThan(d.width);
      // One split button: the gear sits right against Demo, at the same height.
      expect(Math.abs(g.left - d.right)).toBeLessThan(1);
      expect(Math.abs(g.height - d.height)).toBeLessThan(1);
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
    beforeEach(() => localStorage.removeItem("rc2.raceday.rankTab"));
    afterEach(() => localStorage.removeItem("rc2.raceday.rankTab"));

    it("switches between the season and ELO tabs and remembers it", () => {
      const host = makeHost({
        selectedSeason: { entity_id: "s1", name: "Winter", race_ids: [] },
      });
      const f = create(RdlStandingsComponent, host);
      expect(f.componentInstance.tab()).toBe("season");
      f.nativeElement.querySelector("#rdl-tab-elo").click();
      f.detectChanges();
      expect(f.nativeElement.querySelector("app-elo-summary")).not.toBeNull();
      expect(localStorage.getItem("rc2.raceday.rankTab")).toBe("elo");
      // A new page keeps the choice, even with a season picked.
      expect(create(RdlStandingsComponent, host).componentInstance.tab()).toBe(
        "elo",
      );
    });

    it("says to pick a season on the season tab when none is picked", () => {
      const f = create(RdlStandingsComponent, makeHost());
      f.nativeElement.querySelector("#rdl-tab-season").click();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain("RDL_NO_SEASON_NOTE");
    });

    it("shows the ELO list without a season, with Explore", () => {
      const host = makeHost();
      const f = create(RdlStandingsComponent, host);
      expect(f.nativeElement.querySelector("app-elo-summary")).not.toBeNull();
      expect(f.nativeElement.querySelector("app-season-summary")).toBeNull();
      f.nativeElement.querySelector("#elo-summary-explore-btn").click();
      expect(host.openEloExplorer).toHaveBeenCalled();
    });

    it("shows the season standings, without naming the season again", () => {
      const host = makeHost({
        selectedSeason: { entity_id: "s1", name: "Winter", race_ids: [] },
      });
      const f = create(RdlStandingsComponent, host);
      expect(f.nativeElement.querySelector("app-elo-summary")).toBeNull();
      expect(
        f.nativeElement.querySelector("#season-detail-drops"),
      ).not.toBeNull();
      expect(f.nativeElement.querySelector("#season-detail-name")).toBeNull();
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
      expect(localStorage.getItem("rc2.raceday.rankTab")).toBe("projections");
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

    it("keeps the standings/rankings/projections scrollbar in place without overriding app scrollbar styling", () => {
      const f = create(RdlStandingsComponent, makeHost());
      const body = f.nativeElement.querySelector(
        ".rdl-tab-body.rdl-scroll",
      ) as HTMLElement;
      const styles = getComputedStyle(body);
      expect(styles.marginRight).toBe("0px");
      expect(styles.paddingRight).toBe("0px");
      expect(styles.scrollbarWidth).not.toBe("thin");
    });
  });

  describe("Incompatible and degraded race controls", () => {
    it("marks incompatible and degraded races in the dropdown and header", () => {
      const incompat = race("r_incompat", {
        compatibility: {
          status: "INCOMPATIBLE",
          can_run: false,
          is_read_only: true,
        },
      });
      const degraded = race("r_degraded", {
        compatibility: {
          status: "DEGRADED",
          can_run: true,
          is_read_only: false,
        },
      });
      const host = makeHost({
        races: [incompat, degraded, race("r1")],
        selectedRace: incompat,
      });
      const f = create(RdlRaceBoxComponent, host);

      const headerBadge = f.nativeElement.querySelector(".rdl-compat-badge");
      expect(headerBadge).not.toBeNull();
      expect(headerBadge.classList.contains("badge-danger")).toBeTrue();
      expect(headerBadge.textContent).toContain("RD_BADGE_READ_ONLY");

      const select = f.debugElement.query(
        By.css("app-custom-select[aria-labelledby='rdl-race-select-label']"),
      ).componentInstance as CustomSelectComponent;
      select.toggleOpen();
      f.detectChanges();

      const badges = f.nativeElement.querySelectorAll(
        ".custom-select-option-badge",
      );
      expect(badges.length).toBe(2);
      expect(badges[0].classList.contains("badge-danger")).toBeTrue();
      expect(badges[0].textContent.trim()).toBe("lock");
      expect(badges[1].classList.contains("badge-warning")).toBeTrue();
      expect(badges[1].textContent.trim()).toBe("warning_amber");
    });

    it("shows Duplicate to Run button when selected race cannot run", () => {
      const duplicateSpy = jasmine.createSpy("duplicateSelectedRace");
      const incompat = race("r_incompat", {
        compatibility: {
          status: "INCOMPATIBLE",
          can_run: false,
          is_read_only: true,
        },
      });
      const host = makeHost({
        selectedParticipants: [{ entity_id: "d1", name: "Ann" }],
        selectedRace: incompat,
        duplicateSelectedRace: duplicateSpy,
      });
      const f = create(RdlStartComponent, host);

      const dupBtn = f.nativeElement.querySelector(
        "#duplicate-to-run-btn",
      ) as HTMLButtonElement;
      expect(dupBtn).not.toBeNull();
      expect(dupBtn.textContent).toContain("RD_BTN_DUPLICATE_TO_RUN");
      expect(
        (f.nativeElement.querySelector("#start-race-btn") as HTMLButtonElement)
          .disabled,
      ).toBeTrue();

      dupBtn.click();
      expect(duplicateSpy).toHaveBeenCalled();

      const normalHost = makeHost({
        selectedParticipants: [{ entity_id: "d1", name: "Ann" }],
        selectedRace: race("r1"),
      });
      const fNormal = create(RdlStartComponent, normalHost);
      expect(
        fNormal.nativeElement.querySelector("#duplicate-to-run-btn"),
      ).toBeNull();
    });
  });
});
