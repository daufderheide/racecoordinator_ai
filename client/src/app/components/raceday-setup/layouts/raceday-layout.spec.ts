import { TranslationService } from "@app/services/translation.service";

import {
  activeRace,
  avatarOf,
  eloOf,
  FALLBACK_AVATAR,
  idOf,
  laneColor,
  laneCount,
  matchesSearch,
  onAvatarError,
  poolOf,
  raceChoices,
  RacedayLayoutHost,
  raceFacts,
  raceKind,
  raceKindImage,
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
    joinRace: jasmine.createSpy("joinRace"),
    promptEndRace: jasmine.createSpy("promptEndRace"),
    editSelectedRace: jasmine.createSpy("editSelectedRace"),
    editSelectedSeason: jasmine.createSpy("editSelectedSeason"),
    openEloExplorer: jasmine.createSpy("openEloExplorer"),
    getTrackName: () => "Oval",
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

  describe("raceKind", () => {
    it("tells practice, fuel, timed and lap races apart", () => {
      expect(
        raceKind({ practice: true, fuel_options: { enabled: true } }),
      ).toBe("practice");
      expect(raceKind({ fuel_options: { enabled: true } })).toBe("fuel");
      expect(raceKind({ digital_fuel_options: { enabled: true } })).toBe(
        "fuel",
      );
      expect(raceKind({ heat_scoring: { finish_method: "Timed" } })).toBe(
        "time",
      );
      expect(raceKind({ heat_scoring: { finish_method: "Lap" } })).toBe("laps");
      expect(raceKind(undefined)).toBe("laps");
    });

    it("gives each kind its own picture", () => {
      expect(raceKindImage({ practice: true })).toBe(
        "assets/images/race-kinds/race-practice.svg",
      );
      expect(raceKindImage({})).toBe("assets/images/race-kinds/race-laps.svg");
    });
  });

  describe("raceChoices", () => {
    const r = (id: string) => ({ entity_id: id, name: id }) as any;

    it("lists recent races first, without duplicates or id-less races", () => {
      const host = makeHost({
        quickStartRaces: [r("b"), r("a")],
        races: [r("a"), r("b"), r("c"), { name: "no id" } as any],
      });
      expect(raceChoices(host).map((x) => x.entity_id)).toEqual([
        "b",
        "a",
        "c",
      ]);
    });

    it("limits the number of choices", () => {
      const host = makeHost({ races: [r("a"), r("b"), r("c")] });
      expect(raceChoices(host, 2).length).toBe(2);
    });

    it("copes with missing lists", () => {
      const host = makeHost({
        races: undefined as any,
        quickStartRaces: undefined as any,
      });
      expect(raceChoices(host)).toEqual([]);
    });
  });

  describe("raceFacts", () => {
    it("says nothing when no race is picked", () => {
      expect(raceFacts(makeHost(), t)).toEqual([]);
    });

    it("omits track info and describes finish, fuel, hands free, and warmup indicators", () => {
      const host = makeHost({
        selectedRace: { heat_scoring: { finish_method: "LAP_COUNT" } } as any,
        getFinishValueDisplay: () => "20 laps",
      });
      const facts = raceFacts(host, t);
      expect(facts.some((f) => f.icon === "route")).toBeFalse();
      expect(facts).toEqual([
        { icon: "flag", text: "RDL_FACT_FINISH_LAPS value=20 laps" },
        { icon: "local_gas_station", text: "RDL_FACT_FUEL_OFF" },
        { icon: "back_hand", text: "RDL_FACT_HANDS_FREE_OFF" },
        { icon: "schedule", text: "RDL_FACT_WARMUP_OFF" },
        { icon: "emoji_events", text: "RDL_FACT_SEASON_OFF" },
      ]);
    });

    it("orders drivers, heats rotation, timed finish, ranking, fuel, hands free, warmup, and season", () => {
      const host = makeHost({
        selectedParticipants: [{}, {}, {}] as any,
        heatCount: 4,
        selectedRace: {
          heat_scoring: { finish_method: "TIMED" },
          digital_fuel_options: { enabled: true },
          auto_start_warmup_time: 5,
        } as any,
        selectedSeason: {
          entity_id: "s1",
          name: "Club Cup",
          drops: 2,
          races: [{}, {}, {}],
        } as any,
        getFinishValueDisplay: () => "5:00",
        getHeatRotationTypeDisplay: () => "Round robin",
        getHeatRankingDisplay: () => "Most laps",
      });
      expect(raceFacts(host, t)).toEqual([
        {
          icon: "groups",
          text: "RDL_FACT_MORE_DRIVERS drivers=3 heats=4 lanes=4",
        },
        { icon: "sync", text: "RDL_FACT_ROTATION rotation=Round robin" },
        { icon: "timer", text: "RDL_FACT_FINISH_TIME value=5:00" },
        { icon: "leaderboard", text: "RDL_FACT_RANKING ranking=Most laps" },
        { icon: "local_gas_station", text: "RDL_FACT_FUEL" },
        { icon: "back_hand", text: "RDL_FACT_HANDS_FREE_OFF" },
        { icon: "schedule", text: "RDL_FACT_WARMUP_ON" },
        {
          icon: "emoji_events",
          text: "RDL_FACT_SEASON_WITH_DROPS drops=2 name=Club Cup races=3",
        },
      ]);
    });

    it("shows warmup indicator on when warmup or cooldown time is configured", () => {
      const factFor = (race: Record<string, unknown>) =>
        raceFacts(makeHost({ selectedRace: race as any }), t).find(
          (f) => f.icon === "schedule",
        );

      expect(factFor({ auto_start_warmup_time: 5 })).toEqual({
        icon: "schedule",
        text: "RDL_FACT_WARMUP_ON",
      });
      expect(factFor({ auto_advance_warmup_time: 4 })).toEqual({
        icon: "schedule",
        text: "RDL_FACT_WARMUP_ON",
      });
      expect(factFor({})).toEqual({
        icon: "schedule",
        text: "RDL_FACT_WARMUP_OFF",
      });
    });

    it("shows hands free only when both auto start and auto advance are on", () => {
      const factFor = (race: Record<string, unknown>) =>
        raceFacts(makeHost({ selectedRace: race as any }), t).find(
          (f) => f.icon === "back_hand",
        );

      expect(factFor({ auto_start_time: 5, auto_advance_time: 5 })).toEqual({
        icon: "back_hand",
        text: "RDL_FACT_HANDS_FREE_ON",
      });
      expect(factFor({ auto_start_time: 5, auto_advance_time: 0 })).toEqual({
        icon: "back_hand",
        text: "RDL_FACT_HANDS_FREE_OFF",
      });
      expect(factFor({ auto_start_time: 0, auto_advance_time: 5 })).toEqual({
        icon: "back_hand",
        text: "RDL_FACT_HANDS_FREE_OFF",
      });
      expect(factFor({})).toEqual({
        icon: "back_hand",
        text: "RDL_FACT_HANDS_FREE_OFF",
      });
    });

    it("says practice instead of the ranking for a practice race", () => {
      const host = makeHost({
        selectedRace: {} as any,
        isPracticeRace: () => true,
        getHeatRankingDisplay: () => "Most laps",
      });
      const facts = raceFacts(host, t);
      expect(facts.map((f) => f.text)).toContain("RDL_FACT_PRACTICE");
      expect(facts.some((f) => f.icon === "leaderboard")).toBeFalse();
    });

    it("shows drivers on lanes in heats first when drivers and heats are known", () => {
      const host = makeHost({
        selectedRace: {} as any,
        selectedParticipants: [{}, {}, {}, {}, {}] as any,
        heatCount: 5,
      });
      const first = raceFacts(host, t)[0];
      expect(first).toEqual({
        icon: "groups",
        text: "RDL_FACT_MORE_DRIVERS drivers=5 heats=5 lanes=4",
      });
    });

    it("places heats rotation second right below driver info", () => {
      const host = makeHost({
        selectedRace: {} as any,
        selectedParticipants: [{}, {}, {}] as any,
        heatCount: 4,
        getHeatRotationTypeDisplay: () => "Round robin",
      });
      const facts = raceFacts(host, t);
      expect(facts[0]).toEqual({
        icon: "groups",
        text: "RDL_FACT_MORE_DRIVERS drivers=3 heats=4 lanes=4",
      });
      expect(facts[1]).toEqual({
        icon: "sync",
        text: "RDL_FACT_ROTATION rotation=Round robin",
      });
    });

    it("falls back to drivers on lanes while heatCount is unavailable", () => {
      const host = makeHost({
        selectedRace: {} as any,
        selectedParticipants: [{}, {}] as any,
      });
      expect(raceFacts(host, t)[0]).toEqual({
        icon: "groups",
        text: "RDL_FACT_DRIVERS drivers=2 lanes=4",
      });
    });

    it("omits driver count when no drivers are selected", () => {
      const host = makeHost({
        selectedRace: {} as any,
        selectedParticipants: [],
      });
      expect(raceFacts(host, t).some((f) => f.icon === "groups")).toBeFalse();
    });

    it("shows season without drops when drops is 0", () => {
      const host = makeHost({
        selectedRace: {} as any,
        selectedSeason: {
          entity_id: "s1",
          name: "Winter",
          drops: 0,
          races: [{}],
        } as any,
      });
      expect(raceFacts(host, t).find((f) => f.icon === "emoji_events")).toEqual(
        {
          icon: "emoji_events",
          text: "RDL_FACT_SEASON name=Winter races=1",
        },
      );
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

    it("lists the event's races in order, auto-advance and the track", () => {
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
      expect(raceFacts(host, t).map((f) => f.text)).toEqual([
        "RDL_FACT_EVENT count=2 name=Club",
        "RDL_FACT_EVENT_RACE n=1 name=Heat race",
        "RDL_FACT_EVENT_RACE n=2 name=Final",
        "RDL_FACT_AUTO_ADVANCE seconds=30",
        "RDL_FACT_TRACK lanes=6 track=Oval",
        "RDL_FACT_SEASON_OFF",
      ]);
    });

    it("leaves out auto-advance when it is off and uses ids without names", () => {
      const host = makeHost({
        races,
        isEventMode: true,
        selectedEvent: { name: "Club", races: [{ raceId: "rX" }] } as any,
        selectedSeason: { name: "Spring", drops: 0, races: [] } as any,
      });
      expect(raceFacts(host, t).map((f) => f.text)).toEqual([
        "RDL_FACT_EVENT count=1 name=Club",
        "RDL_FACT_EVENT_RACE n=1 name=rX",
        "RDL_FACT_SEASON name=Spring races=0",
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
