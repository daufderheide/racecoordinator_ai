import { TranslationService } from "@app/services/translation.service";

import {
  activeRace,
  avatarOf,
  eloOf,
  eventFacts,
  FALLBACK_AVATAR,
  idOf,
  laneColor,
  laneCount,
  matchesSearch,
  onAvatarError,
  poolOf,
  RacedayLayoutHost,
  raceDetails,
  startBlocker,
  trackOf,
} from "./raceday-layout";

/** Translation stub: the key, then "name=value" for each param. */
function fakeTranslations(): TranslationService {
  return {
    translate: (key: string, params?: Record<string, unknown>) =>
      params
        ? `${key} ${Object.keys(params)
            .sort()
            .map((k) => `${k}=${params[k]}`)
            .join(" ")}`
        : key,
  } as unknown as TranslationService;
}

function makeHost(over: Partial<RacedayLayoutHost> = {}): RacedayLayoutHost {
  return {
    selectedParticipants: [],
    unselectedParticipants: [],
    races: [],
    quickStartRaces: [],
    selectedRace: undefined,
    seasons: [],
    selectedSeason: undefined,
    seasonStandings: [],
    eloRankings: null,
    tracks: [],
    isRaceRunning: false,
    isEventMode: false,
    toggleParticipantSelection: jasmine.createSpy("toggle"),
    getParticipantAvatarUrl: () => "",
    getLocalizedName: (p: any) => p.name ?? "",
    getLocalizedNickname: (p: any) => p.nickname ?? "",
    carSummary: () => "",
    openCarPick: jasmine.createSpy("openCarPick"),
    selectRace: jasmine.createSpy("selectRace"),
    selectSeason: jasmine.createSpy("selectSeason"),
    startRace: jasmine.createSpy("startRace"),
    startDemo: jasmine.createSpy("startDemo"),
    openDemoSettings: jasmine.createSpy("openDemoSettings"),
    joinRace: jasmine.createSpy("joinRace"),
    promptEndRace: jasmine.createSpy("promptEndRace"),
    editSelectedRace: jasmine.createSpy("editSelectedRace"),
    editSelectedSeason: jasmine.createSpy("editSelectedSeason"),
    openEloExplorer: jasmine.createSpy("openEloExplorer"),
    getTrackName: () => "Oval",
    getHeatRotationTypeDisplay: () => "",
    getHeatRankingDisplay: () => "",
    getFinishValueDisplay: () => "",
    getOverallRankingDisplay: () => "",
    getLayoutDisplay: () => "",
    formatEnumDisplay: (v?: string) => (v ? `enum:${v}` : ""),
    saveSettings: jasmine.createSpy("saveSettings"),
    showCarPick: () => false,
    moveParticipant: jasmine.createSpy("moveParticipant"),
    swapParticipants: jasmine.createSpy("swapParticipants"),
    ...over,
  };
}

const track = (id: string, colors: string[]) =>
  ({
    entity_id: id,
    name: "Track " + id,
    lanes: colors.map((c) => ({ background_color: c })),
  }) as any;

describe("raceday-layout helpers", () => {
  const t = fakeTranslations();

  describe("matchesSearch", () => {
    const host = makeHost();
    const p = { name: "Alice Smith", nickname: "Flash" } as any;

    it("matches everyone on an empty or blank search", () => {
      expect(matchesSearch(host, p, "")).toBeTrue();
      expect(matchesSearch(host, p, "   ")).toBeTrue();
    });

    it("matches name or nickname, ignoring case and outer spaces", () => {
      expect(matchesSearch(host, p, "  alice ")).toBeTrue();
      expect(matchesSearch(host, p, "FLASH")).toBeTrue();
      expect(matchesSearch(host, p, "bob")).toBeFalse();
    });
  });

  describe("idOf", () => {
    it("uses entity_id, then objectId, else empty", () => {
      expect(idOf({ entity_id: "d1", objectId: "o1" } as any)).toBe("d1");
      expect(idOf({ objectId: "o1" } as any)).toBe("o1");
      expect(idOf({} as any)).toBe("");
      expect(idOf(undefined as any)).toBe("");
    });
  });

  describe("track and lanes", () => {
    const tracks = [track("t1", ["#111111", "#222222"]), track("t2", [])];

    it("finds the selected race's track", () => {
      const host = makeHost({
        tracks,
        selectedRace: { track_entity_id: "t1" } as any,
      });
      expect(trackOf(host)?.entity_id).toBe("t1");
      expect(laneCount(host)).toBe(2);
    });

    it("has no track and 4 lanes when no race is picked", () => {
      const host = makeHost({ tracks });
      expect(trackOf(host)).toBeUndefined();
      expect(laneCount(host)).toBe(4);
    });

    it("falls back to 4 lanes when the track has no lanes", () => {
      const host = makeHost({
        tracks,
        selectedRace: { track_entity_id: "t2" } as any,
      });
      expect(laneCount(host)).toBe(4);
    });

    it("uses the track's own lane colour", () => {
      const host = makeHost({
        tracks,
        selectedRace: { track_entity_id: "t1" } as any,
      });
      expect(laneColor(host, 1)).toBe("#222222");
    });

    it("uses a neon colour for black, transparent or missing lanes", () => {
      const host = makeHost({
        tracks: [track("t3", ["#000000", "TRANSPARENT", ""])],
        selectedRace: { track_entity_id: "t3" } as any,
      });
      const fallback0 = laneColor(makeHost(), 0);
      expect(laneColor(host, 0)).toBe(fallback0);
      expect(laneColor(host, 1)).toBe(laneColor(makeHost(), 1));
      expect(laneColor(host, 2)).toBe(laneColor(makeHost(), 2));
      expect(fallback0).toMatch(/^#[0-9a-f]{6}$/);
    });

    it("cycles the neon colours after eight lanes", () => {
      const host = makeHost();
      expect(laneColor(host, 8)).toBe(laneColor(host, 0));
      expect(laneColor(host, 1)).not.toBe(laneColor(host, 0));
    });
  });

  describe("raceDetails", () => {
    const race = (over: Record<string, unknown> = {}) =>
      ({
        entity_id: "r1",
        track_entity_id: "a",
        heat_scoring: { finish_method: "Lap", finish_value: 25 },
        ...over,
      }) as any;
    const detailsOf = (over: Partial<RacedayLayoutHost>) =>
      Object.fromEntries(
        raceDetails(makeHost(over), t).map((d) => [d.labelKey, d.value]),
      );

    it("says nothing when no race is picked", () => {
      expect(raceDetails(makeHost(), t)).toEqual([]);
    });

    it("lists the race's settings in 2-column grid order as label and value", () => {
      const opts = {
        selectedRace: race({ fuel_options: { enabled: true } }),
        tracks: [track("a", ["#f00", "#0f0"])],
        heatCount: 15,
        getFinishValueDisplay: () => "25",
        getHeatRankingDisplay: () => "Lap Count",
        getOverallRankingDisplay: () => "Total Time",
        getHeatRotationTypeDisplay: () => "Round Robin",
        getLayoutDisplay: () => "Race Day (RC2)",
      };
      expect(
        raceDetails(makeHost(opts), t).map((entry) => entry.labelKey),
      ).toEqual([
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
      expect(detailsOf(opts)).toEqual({
        RM_LABEL_TRACK: "RDL_FACT_TRACK lanes=2 track=Track a",
        RM_LABEL_LAYOUT: "Race Day (RC2)",
        RM_LABEL_HEAT_RANKING: "Lap Count",
        RM_LABEL_OVERALL_RANKING: "Total Time",
        RM_LABEL_HEAT_ROTATION: "Round Robin",
        RDL_LABEL_HEATS: "15",
        RM_LABEL_FINISH_METHOD: "RDL_FINISH_LAPS value=25",
        RM_LABEL_FUEL_RACE: "GEN_YES",
        RM_LABEL_HANDS_FREE: "GEN_NO",
        RM_LABEL_WARMUP_TIME: "GEN_NO",
      });
    });

    it("words lap and timed finishes cleanly (seconds, minutes, and fractional minutes)", () => {
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Lap", finish_value: 1 },
          }),
          getFinishValueDisplay: () => "1",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("RDL_FINISH_LAP_ONE value=1");
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Lap", finish_value: 0 },
          }),
          getFinishValueDisplay: () => "GEN_INFINITE",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("GEN_INFINITE");
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Timed", finish_value: 45 },
          }),
          getFinishValueDisplay: () => "45",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("RDL_FINISH_SECONDS value=45");
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Timed", finish_value: 60 },
          }),
          getFinishValueDisplay: () => "60",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("RDL_FINISH_MINUTE_ONE value=1");
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Timed", finish_value: 120 },
          }),
          getFinishValueDisplay: () => "120",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("RDL_FINISH_MINUTES value=2");
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Timed", finish_value: 150 },
          }),
          getFinishValueDisplay: () => "150",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe(
        "RDL_FINISH_MINUTES_AND_SECONDS minutes=RDL_FINISH_MINUTES value=2 seconds=RDL_FINISH_SECONDS value=30",
      );
      expect(
        detailsOf({
          selectedRace: race({
            heat_scoring: { finish_method: "Timed", finish_value: 61 },
          }),
          getFinishValueDisplay: () => "61",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe(
        "RDL_FINISH_MINUTES_AND_SECONDS minutes=RDL_FINISH_MINUTE_ONE value=1 seconds=RDL_FINISH_SECOND_ONE value=1",
      );
      expect(
        detailsOf({
          selectedRace: race({ heat_scoring: { finish_method: "Timed" } }),
          getFinishValueDisplay: () => "5:00",
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("RDL_FINISH_MINUTES value=5");
      expect(
        detailsOf({
          selectedRace: race({ heat_scoring: { finish_method: "Odd" } }),
        })["RM_LABEL_FINISH_METHOD"],
      ).toBe("enum:Odd");
    });

    it("counts digital fuel, hands free and warmup as on", () => {
      const d = detailsOf({
        selectedRace: race({
          digital_fuel_options: { enabled: true },
          auto_start_time: 5,
          auto_advance_time: 5,
          auto_start_warmup_time: 10,
        }),
      });
      expect(d["RM_LABEL_FUEL_RACE"]).toBe("GEN_YES");
      expect(d["RM_LABEL_HANDS_FREE"]).toBe("GEN_YES");
      expect(d["RM_LABEL_WARMUP_TIME"]).toBe("GEN_YES");
    });

    it("leaves out what is not known and keeps heats aligned with a placeholder", () => {
      const d = detailsOf({ selectedRace: race() });
      expect(d["RDL_LABEL_HEATS"]).toBe("—");
      expect(d["RM_LABEL_TRACK"]).toBeUndefined();
    });
  });

  describe("startBlocker", () => {
    it("asks for drivers first", () => {
      const host = makeHost({
        selectedRace: { compatibility: { can_run: false } } as any,
      });
      expect(startBlocker(host, t)).toBe("RDL_WHY_NO_DRIVERS");
    });

    it("blocks a race the track can't run", () => {
      const host = makeHost({
        selectedParticipants: [{}] as any,
        selectedRace: { compatibility: { can_run: false } } as any,
      });
      expect(startBlocker(host, t)).toBe("RD_MSG_CANNOT_RUN_INCOMPATIBLE");
    });

    it("ignores race compatibility in event mode", () => {
      const host = makeHost({
        selectedParticipants: [{}] as any,
        selectedRace: { compatibility: { can_run: false } } as any,
        isEventMode: true,
        selectedEvent: { name: "E", races: [{ raceId: "r1" }] } as any,
      });
      expect(startBlocker(host, t)).toBe("");
    });

    it("asks for a race when none is picked", () => {
      const host = makeHost({ selectedParticipants: [{}] as any });
      expect(startBlocker(host, t)).toBe("RDL_PICK_A_RACE");
    });

    it("blocks an event without races", () => {
      const host = makeHost({
        selectedParticipants: [{}] as any,
        isEventMode: true,
        selectedEvent: { name: "E", races: [] } as any,
      });
      expect(startBlocker(host, t)).toBe("RDL_EVENT_NO_RACES");
    });

    it("is empty when the race can start", () => {
      const host = makeHost({
        selectedParticipants: [{}] as any,
        selectedRace: { entity_id: "r1" } as any,
      });
      expect(startBlocker(host, t)).toBe("");
    });
  });

  describe("poolOf", () => {
    const ann = { entity_id: "a", name: "Ann", labelIds: ["fast"] } as any;
    const bob = { entity_id: "b", name: "Bob", labelIds: [] } as any;

    it("filters the drivers to add by search", () => {
      const host = makeHost({ unselectedParticipants: [ann, bob] });
      expect(poolOf(host, "bo", t)).toEqual([bob]);
      expect(poolOf(host, "", t)).toEqual([ann, bob]);
    });

    it("ignores the label filter without labels picked or driver data", () => {
      const host = makeHost({
        unselectedParticipants: [ann, bob],
        selectedAvailableLabelIds: ["fast"],
      });
      expect(poolOf(host, "", t).length).toBe(2);
    });

    it("applies Classic's label filter", () => {
      const drivers = [
        { entity_id: "a", name: "Ann", labelIds: ["fast"] },
        { entity_id: "b", name: "Bob", labelIds: [] },
      ] as any;
      const host = makeHost({
        unselectedParticipants: [ann, bob],
        allDrivers: drivers,
        selectedAvailableLabelIds: ["fast"],
        availableLabelMatchMode: "any",
      });
      expect(poolOf(host, "", t).map((p: any) => p.entity_id)).toEqual(["a"]);
    });
  });

  describe("events", () => {
    const races = [
      { entity_id: "r1", name: "Heat race", track_entity_id: "t1" },
      { entity_id: "r2", name: "Final", track_entity_id: "t2" },
    ] as any;
    const tracks = [
      { entity_id: "t1", name: "Oval", lanes: [{}, {}, {}, {}, {}, {}] },
    ] as any;

    it("takes the track from the event's first race (server or editor shape)", () => {
      for (const item of [{ raceId: "r1" }, { race_id: "r1" }]) {
        const host = makeHost({
          races,
          tracks,
          isEventMode: true,
          selectedEvent: { name: "Club", races: [item] } as any,
        });
        expect(activeRace(host)?.entity_id).toBe("r1");
        expect(trackOf(host)?.name).toBe("Oval");
        expect(laneCount(host)).toBe(6);
      }
    });

    it("prefers a selected race, and has none for an empty event", () => {
      expect(
        activeRace(makeHost({ races, selectedRace: races[1] }))?.entity_id,
      ).toBe("r2");
      expect(
        activeRace(
          makeHost({ races, selectedEvent: { name: "E", races: [] } as any }),
        ),
      ).toBeUndefined();
    });

    it("lists the event's races in order and auto-advance without track info", () => {
      const host = makeHost({
        races,
        tracks,
        isEventMode: true,
        selectedEvent: {
          name: "Club",
          auto_advance_time: 30,
          races: [{ raceId: "r1" }, { race_id: "r2" }],
        } as any,
        getRaceName: (id: string) =>
          races.find((r: any) => r.entity_id === id)?.name ?? "",
      });
      expect(eventFacts(host, t).map((f) => f.text)).toEqual([
        "RDL_FACT_EVENT count=2 name=Club",
        "RDL_FACT_EVENT_RACE n=1 name=Heat race",
        "RDL_FACT_EVENT_RACE n=2 name=Final",
        "RDL_FACT_AUTO_ADVANCE seconds=30",
      ]);
    });

    it("leaves out auto-advance when it is off and uses ids without names", () => {
      const host = makeHost({
        races,
        isEventMode: true,
        selectedEvent: { name: "Club", races: [{ raceId: "rX" }] } as any,
      });
      expect(eventFacts(host, t).map((f) => f.text)).toEqual([
        "RDL_FACT_EVENT count=1 name=Club",
        "RDL_FACT_EVENT_RACE n=1 name=rX",
      ]);
    });
  });

  describe("eloOf", () => {
    it("gives the rounded live rating and place", () => {
      const host = makeHost({
        eloRankings: [
          { id: "d1", live_rating: 1512.6, live_position: 3 } as any,
        ],
      });
      expect(eloOf(host, { entity_id: "d1" } as any)).toEqual({
        rating: 1513,
        position: 3,
      });
    });

    it("is null for unranked drivers or while loading", () => {
      expect(eloOf(makeHost(), { entity_id: "d1" } as any)).toBeNull();
      const host = makeHost({ eloRankings: [] });
      expect(eloOf(host, { entity_id: "d1" } as any)).toBeNull();
    });
  });
});

describe("avatar fallback", () => {
  it("uses the person icon when there is no picture", () => {
    const host = { getParticipantAvatarUrl: () => "" } as any;
    expect(avatarOf(host, {} as any)).toBe(FALLBACK_AVATAR);
  });

  it("keeps a real picture", () => {
    const host = { getParticipantAvatarUrl: () => "/a.png" } as any;
    expect(avatarOf(host, {} as any)).toBe("/a.png");
  });

  it("swaps a picture that fails to load for the person icon", () => {
    const img = document.createElement("img");
    img.src = "http://localhost/missing.png";
    onAvatarError({ target: img } as unknown as Event);
    expect(img.src).toBe(FALLBACK_AVATAR);
  });
});
