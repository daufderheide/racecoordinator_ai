import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap } from "@angular/router";
import { of } from "rxjs";
import { DataService } from "@app/data.service";
import { EloRankingsService } from "@app/services/elo-rankings.service";

import {
  carOverview,
  driverOverview,
  EntityOverviewComponent,
  eventOverview,
  raceOverview,
  seasonOverview,
  teamOverview,
  trackOverview,
} from "./editor-overviews";
import { CAR_SORTS, DRIVER_SORTS, TEAM_SORTS } from "./overview-cards.helper";
import {
  EVENT_SORTS,
  RACE_SORTS,
  SEASON_SORTS,
  TRACK_SORTS,
} from "./setup-overview-cards.helper";

describe("editor-overviews", () => {
  let elo: { getLiveRatings: jasmine.Spy };
  let data: { getCarStatistics: jasmine.Spy };

  const labels = [{ entity_id: "l1", name: "Kids", color: "#f00" }];
  const drivers = [
    { entity_id: "d1", name: "Ann", labelIds: ["l1"] },
    { entity_id: "d2", name: "Bob" },
  ];

  beforeEach(() => {
    elo = {
      getLiveRatings: jasmine.createSpy().and.returnValue(
        of({
          rankings: [
            { kind: "driver", id: "d1", live_rating: 1600, races: 2, wins: 1 },
            { kind: "team", id: "t1", live_rating: 1500, races: 4 },
          ],
        }),
      ),
    };
    data = {
      getCarStatistics: jasmine
        .createSpy()
        .and.returnValue(of([{ key: "c1", races: 5, best_lap_time: 4.2 }])),
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
        { provide: EloRankingsService, useValue: elo },
        { provide: DataService, useValue: data },
      ],
    });
  });

  const run = <T>(fn: () => T): T => TestBed.runInInjectionContext(fn);

  it("re-exports the overview component", () => {
    expect(EntityOverviewComponent).toBeDefined();
  });

  describe("driverOverview", () => {
    let host: any;

    beforeEach(() => {
      host = {
        allDrivers: drivers,
        allLabels: labels,
        dataService: { serverUrl: "http://s" },
        cdr: { markForCheck: jasmine.createSpy("markForCheck") },
        onSelectDriverById: jasmine.createSpy("select"),
        onAddNewDriver: jasmine.createSpy("add"),
      };
    });

    it("builds driver cards with ratings, label filters and sorts", () => {
      const o = run(() => driverOverview(host));
      expect(elo.getLiveRatings).toHaveBeenCalled();
      expect(host.cdr.markForCheck).toHaveBeenCalled();
      const cards = o.cards();
      expect(cards.map((c) => c.id)).toEqual(["d1", "d2"]);
      expect(cards[0].stats[0].value).toBe("1600");
      expect(o.filters()).toEqual([{ id: "l1", label: "Kids", color: "#f00" }]);
      expect(o.sorts).toBe(DRIVER_SORTS);
    });

    it("open and create call the editor", () => {
      const o = run(() => driverOverview(host));
      o.open("d2");
      expect(host.onSelectDriverById).toHaveBeenCalledWith("d2");
      o.create();
      expect(host.onAddNewDriver).toHaveBeenCalled();
    });

    it("rebuilds cards when the driver list changes", () => {
      const o = run(() => driverOverview(host));
      expect(o.cards().length).toBe(2);
      host.allDrivers = [...drivers, { entity_id: "d3", name: "Cy" }];
      expect(o.cards().length).toBe(3);
    });

    it("copes with a host that has no lists yet", () => {
      const o = run(() => driverOverview({}));
      expect(o.cards()).toEqual([]);
      expect(o.filters()).toEqual([]);
    });
  });

  describe("teamOverview", () => {
    it("builds team cards and calls the team editor", () => {
      const host: any = {
        allTeams: [{ entity_id: "t1", name: "Red", driverIds: ["d1", "d2"] }],
        allDrivers: drivers,
        allLabels: labels,
        onSelectTeamById: jasmine.createSpy("select"),
        onAddNewTeam: jasmine.createSpy("add"),
      };
      const o = run(() => teamOverview(host));
      const [card] = o.cards();
      expect(card.sub).toBe("Ann, Bob");
      expect(card.stats[0].value).toBe("1500");
      expect(o.sorts).toBe(TEAM_SORTS);
      expect(o.filters().length).toBe(1);
      o.open("t1");
      expect(host.onSelectTeamById).toHaveBeenCalledWith("t1");
      o.create();
      expect(host.onAddNewTeam).toHaveBeenCalled();
    });

    it("rebuilds team cards when the drivers load", () => {
      const host: any = {
        allTeams: [{ entity_id: "t1", name: "Red", driverIds: ["d1"] }],
        allDrivers: [],
      };
      const o = run(() => teamOverview(host));
      expect(o.cards()[0].sub).toBe("");
      host.allDrivers = drivers;
      expect(o.cards()[0].sub).toBe("Ann");
    });
  });

  describe("carOverview", () => {
    it("builds car cards with stats and class filters", () => {
      const host: any = {
        allCars: [
          { entity_id: "c1", name: "Porsche", carClass: "GT" },
          { entity_id: "c2", name: "Mini", carClass: "F1" },
        ],
        onSelectCarById: jasmine.createSpy("select"),
        onAddNewCar: jasmine.createSpy("add"),
      };
      const o = run(() => carOverview(host));
      expect(data.getCarStatistics).toHaveBeenCalled();
      expect(elo.getLiveRatings).not.toHaveBeenCalled();
      const cards = o.cards();
      expect(cards[0].stats[0].value).toBe("5");
      expect(o.filters().map((f) => f.id)).toEqual(["F1", "GT"]);
      expect(o.sorts).toBe(CAR_SORTS);
      o.open("c2");
      expect(host.onSelectCarById).toHaveBeenCalledWith("c2");
      o.create();
      expect(host.onAddNewCar).toHaveBeenCalled();
    });
  });

  describe("trackOverview", () => {
    it("builds track cards, hardware filters and calls the track editor", () => {
      const host: any = {
        allTracks: [
          {
            entity_id: "t1",
            name: "Home",
            lanes: [{ background_color: "#f00" }],
            arduino_configs: [{}],
          },
        ],
        translationService: {
          translate: (k: string) => (k === "TE_HW_ARDUINO" ? "Arduino" : k),
        },
        onSelectTrackById: jasmine.createSpy("select"),
        onAddNewTrack: jasmine.createSpy("add"),
      };
      const o = run(() => trackOverview(host));
      expect(o.show).toBeTrue();
      const [card] = o.cards();
      expect(card.chips[0].text).toBe("Arduino");
      expect(card.dots?.length).toBe(1);
      expect(o.filters()).toEqual([{ id: "arduino", label: "Arduino" }]);
      expect(o.sorts).toBe(TRACK_SORTS);
      o.open("t1");
      expect(host.onSelectTrackById).toHaveBeenCalledWith("t1");
      expect(o.show).toBeFalse();
      o.create();
      expect(host.onAddNewTrack).toHaveBeenCalled();
    });

    it("rebuilds the cards when a track changes or the words arrive", () => {
      let words = "OV_NO_RACES_YET";
      const host: any = {
        allTracks: [{ entity_id: "t1", name: "Home", lanes: [] }],
        translationService: {
          translate: (k: string) => (k === "OV_NO_RACES_YET" ? words : k),
        },
      };
      const o = run(() => trackOverview(host));
      const first = o.cards();
      expect(o.cards()).toBe(first);
      words = "No races yet";
      expect(o.cards()).not.toBe(first);
      host.allTracks = [{ entity_id: "t1", name: "Renamed", lanes: [] }];
      expect(o.cards()[0].name).toBe("Renamed");
    });

    it("copes with a host that has no lists or translations yet", () => {
      const o = run(() => trackOverview({}));
      expect(o.cards()).toEqual([]);
      expect(o.filters()).toEqual([]);
    });
  });

  describe("raceOverview", () => {
    it("builds race format cards and track filters", () => {
      const host: any = {
        allRaces: [
          { entity_id: "r1", name: "Club Night", track_entity_id: "t1" },
        ],
        tracks: [{ entity_id: "t1", name: "Home" }],
        onSelectRaceById: jasmine.createSpy("select"),
        onAddNewRace: jasmine.createSpy("add"),
      };
      const o = run(() => raceOverview(host));
      expect(o.cards()[0].stats[0].value).toBe("Home");
      expect(o.filters()).toEqual([{ id: "t1", label: "Home" }]);
      expect(o.sorts).toBe(RACE_SORTS);
      o.open("r1");
      expect(host.onSelectRaceById).toHaveBeenCalledWith("r1");
      o.create();
      expect(host.onAddNewRace).toHaveBeenCalled();
    });

    it("copes with an empty host", () => {
      const o = run(() => raceOverview({}));
      expect(o.cards()).toEqual([]);
      expect(o.filters()).toEqual([]);
    });
  });

  describe("eventOverview", () => {
    it("builds event cards with the race names", () => {
      const host: any = {
        existingEvents: [
          { entity_id: "e1", name: "GP", races: [{ raceId: "r1" }] },
        ],
        availableRaces: [{ entity_id: "r1", name: "Heat A" }],
        onSelectEventById: jasmine.createSpy("select"),
        onAddNewEvent: jasmine.createSpy("add"),
      };
      const o = run(() => eventOverview(host));
      expect(o.cards()[0].sub).toBe("Heat A");
      expect(o.filters()).toEqual([]);
      expect(o.sorts).toBe(EVENT_SORTS);
      o.open("e1");
      expect(host.onSelectEventById).toHaveBeenCalledWith("e1");
      o.create();
      expect(host.onAddNewEvent).toHaveBeenCalled();
    });

    it("copes with an empty host", () => {
      expect(run(() => eventOverview({})).cards()).toEqual([]);
    });
  });

  describe("seasonOverview", () => {
    it("builds season cards", () => {
      const host: any = {
        existingSeasons: [{ entity_id: "s1", name: "Winter", drops: 2 }],
        onSelectSeasonById: jasmine.createSpy("select"),
        onAddNewSeason: jasmine.createSpy("add"),
      };
      const o = run(() => seasonOverview(host));
      expect(o.cards()[0].stats[1].value).toBe("2");
      expect(o.sorts).toBe(SEASON_SORTS);
      o.open("s1");
      expect(host.onSelectSeasonById).toHaveBeenCalledWith("s1");
      o.create();
      expect(host.onAddNewSeason).toHaveBeenCalled();
    });

    it("copes with an empty host", () => {
      expect(run(() => seasonOverview({})).cards()).toEqual([]);
    });
  });
});
