import { Season } from "@app/models/season";

import {
  EVENT_SORTS,
  eventCards,
  eventSignature,
  hardwareFilters,
  RACE_SORTS,
  raceCards,
  raceFinishRule,
  raceSignature,
  raceTrackFilters,
  SEASON_SORTS,
  seasonCards,
  seasonSignature,
  TRACK_SORTS,
  trackCards,
  trackHardware,
  trackScaleLabel,
  trackSignature,
} from "./setup-overview-cards.helper";

/** Shows the key and its params, so the tests see what was asked for. */
const t = (key: string, params?: Record<string, unknown>) =>
  params ? `${key}${JSON.stringify(params)}` : key;

describe("raceFinishRule without a limit", () => {
  const t = (key: string, p?: Record<string, unknown>) =>
    p ? `${key}:${JSON.stringify(p)}` : key;
  it("says a heat with no limit runs until stopped", () => {
    expect(
      raceFinishRule(
        {
          practice: true,
          heat_scoring: { finish_method: "Timed", finish_value: 0 },
        },
        t,
      ),
    ).toBe("OV_FINISH_UNTIL_STOPPED");
    expect(
      raceFinishRule(
        { heat_scoring: { finish_method: "Lap", finish_value: 0 } },
        t,
      ),
    ).toBe("OV_FINISH_UNTIL_STOPPED");
  });
});

describe("setup-overview-cards.helper", () => {
  describe("tracks", () => {
    const tracks: any[] = [
      {
        entity_id: "t1",
        name: "Home Track",
        track_scale: 1 / 32,
        lanes: [
          { background_color: "#f00", foreground_color: "#fff" },
          { background_color: "#00f", foreground_color: "#000" },
        ],
        arduino_configs: [{}, {}],
        ds_configs: [{}],
      },
      { entity_id: "t2", name: "Club", lanes: [], bart_configs: [{}] },
      { entity_id: "t3", name: "Bare" },
    ];

    it("labels the track scale", () => {
      expect(trackScaleLabel(1 / 32)).toBe("1/32");
      expect(trackScaleLabel(1 / 87)).toBe("1/87");
      expect(trackScaleLabel(1)).toBe("1/1");
      expect(trackScaleLabel(undefined)).toBe("");
      expect(trackScaleLabel(0)).toBe("");
      expect(trackScaleLabel(3)).toBe("");
    });

    it("lists the hardware a track has", () => {
      expect(trackHardware(tracks[0])).toEqual(["arduino", "ds"]);
      expect(trackHardware(tracks[2])).toEqual([]);
    });

    it("builds a card with lanes, hardware and scale", () => {
      const [card] = trackCards(tracks, t);
      expect(card.id).toBe("t1");
      expect(card.name).toBe("Home Track");
      expect(card.sub).toBe("1/32");
      expect(card.icon).toBe("route");
      expect(card.dots).toEqual([
        { color: "#f00", textColor: "#fff", text: "1" },
        { color: "#00f", textColor: "#000", text: "2" },
      ]);
      expect(card.chips.map((c) => c.text)).toEqual([
        "2× TE_HW_ARDUINO",
        "TE_HW_DS",
      ]);
      expect(card.stats).toEqual([{ labelKey: "OV_STAT_LANES", value: "2" }]);
      expect(card.filterKeys).toEqual(["arduino", "ds"]);
      expect(card.sortValues).toEqual({ name: "Home Track", lanes: 2 });
    });

    it("says when a track has no hardware, and copes with missing lanes", () => {
      const cards = trackCards(tracks, t);
      expect(cards[1].chips.map((c) => c.text)).toEqual(["BART"]);
      expect(cards[2].chips.map((c) => c.text)).toEqual(["OV_NO_HARDWARE"]);
      expect(cards[2].dots).toEqual([]);
      expect(cards[2].sub).toBe("");
    });

    it("gives a grey dot for a lane without a colour", () => {
      const [card] = trackCards(
        [{ entity_id: "x", name: "X", lanes: [{}] }],
        t,
      );
      expect(card.dots![0].color).toBe("#64748b");
      expect(card.dots![0].textColor).toBeUndefined();
    });

    it("offers a filter per hardware in use, in the editor's order", () => {
      expect(hardwareFilters(tracks, t)).toEqual([
        { id: "arduino", label: "TE_HW_ARDUINO" },
        { id: "ds", label: "TE_HW_DS" },
        { id: "bart", label: "BART" },
      ]);
    });

    it("sorts by name and lanes", () => {
      expect(TRACK_SORTS.map((s) => s.id)).toEqual(["name", "lanes"]);
    });

    it("changes the signature when lanes or hardware change", () => {
      const before = trackSignature(tracks);
      expect(trackSignature(tracks)).toBe(before);
      const changed = [
        { ...tracks[0], ds_configs: [{}, {}] },
        ...tracks.slice(1),
      ];
      expect(trackSignature(changed)).not.toBe(before);
      const recoloured = [
        { ...tracks[0], lanes: [{ background_color: "#0f0" }] },
        ...tracks.slice(1),
      ];
      expect(trackSignature(recoloured)).not.toBe(before);
    });
  });

  describe("race formats", () => {
    const trackList = [
      { entity_id: "t1", name: "Home Track" },
      { entity_id: "t2", name: "Club" },
    ];
    const races: any[] = [
      {
        entity_id: "r1",
        name: "Club Night",
        track_entity_id: "t1",
        heat_rotation_type: "RoundRobin",
        heat_scoring: { finish_method: "Lap", finish_value: 25 },
        practice: true,
        fuel_options: { enabled: true },
        team_options: { heat_lap_limit: 10 },
        group_options: { enabled: true },
      },
      {
        entity_id: "r2",
        name: "Endurance",
        track: { entity_id: "t9", name: "Old Track" },
        heat_scoring: { finish_method: "Timed", finish_value: 300 },
        team_options: { heat_lap_limit: 0 },
      },
      { entity_id: "r3", name: "Bare" },
    ];

    it("words the finish rule", () => {
      expect(raceFinishRule(races[0], t)).toBe(
        'RE_SUM_FINISH_LAPS{"value":25}',
      );
      expect(raceFinishRule(races[1], t)).toBe('OV_FINISH_MINUTES{"value":5}');
      expect(
        raceFinishRule(
          { heat_scoring: { finish_method: "Timed", finish_value: 90 } },
          t,
        ),
      ).toBe('RE_SUM_FINISH_TIMED{"value":90}');
      expect(raceFinishRule(races[2], t)).toBe("");
    });

    it("builds a card with finish, rotation, badges and track", () => {
      const [card] = raceCards(races, trackList, t);
      expect(card.icon).toBe("sports_score");
      expect(card.sub).toBe(
        'RE_SUM_FINISH_LAPS{"value":25} · RE_ROTATION_ROUND_ROBIN',
      );
      expect(card.chips.map((c) => c.text)).toEqual([
        "RE_PRACTICE",
        "OV_BADGE_FUEL",
        "OV_BADGE_GROUPS",
      ]);
      expect(card.stats).toEqual([
        { labelKey: "OV_STAT_TRACK", value: "Home Track" },
      ]);
      expect(card.filterKeys).toEqual(["t1"]);
    });

    it("uses the race's own track when the list doesn't have it", () => {
      const card = raceCards(races, trackList, t)[1];
      expect(card.chips).toEqual([]);
      expect(card.stats[0].value).toBe("Old Track");
      expect(card.filterKeys).toEqual(["t9"]);
    });

    it("leaves out what a bare race format doesn't have", () => {
      const card = raceCards(races, trackList, t)[2];
      expect(card.sub).toBe("");
      expect(card.stats).toEqual([]);
      expect(card.filterKeys).toEqual([]);
    });

    it("counts digital fuel as on, but not team limits (every race has them)", () => {
      const [card] = raceCards(
        [
          {
            entity_id: "r",
            name: "R",
            digital_fuel_options: { enabled: true },
            team_options: { require_pit_stop_change_driver: true },
          },
        ],
        [],
        t,
      );
      expect(card.chips.map((c) => c.text)).toEqual(["OV_BADGE_FUEL"]);
    });

    it("offers a filter per track in use", () => {
      expect(raceTrackFilters(races, trackList)).toEqual([
        { id: "t1", label: "Home Track" },
      ]);
    });

    it("sorts by name", () => {
      expect(RACE_SORTS.map((s) => s.id)).toEqual(["name"]);
    });

    it("changes the signature when a card value or a track name changes", () => {
      const before = raceSignature(races, trackList);
      const renamed = [{ entity_id: "t1", name: "New Name" }, trackList[1]];
      expect(raceSignature(races, renamed)).not.toBe(before);
      const longer = [
        {
          ...races[0],
          heat_scoring: { finish_method: "Lap", finish_value: 50 },
        },
        ...races.slice(1),
      ];
      expect(raceSignature(longer, trackList)).not.toBe(before);
    });
  });

  describe("events", () => {
    const raceList = [
      { entity_id: "r1", name: "Heat A" },
      { entity_id: "r2", name: "Heat B" },
      { entity_id: "r3", name: "Heat C" },
      { entity_id: "r4", name: "Final" },
    ];

    it("lists the first three races and the auto-advance", () => {
      const [card] = eventCards(
        [
          {
            entity_id: "e1",
            name: "Grand Prix",
            auto_advance_time: 30,
            races: [
              { raceId: "r1" },
              { race_id: "r2" },
              "r3",
              { raceId: "r4" },
            ],
          },
        ],
        raceList,
        t,
      );
      expect(card.icon).toBe("event");
      expect(card.sub).toBe("Heat A, Heat B, Heat C, …");
      expect(card.chips[0].text).toBe('OV_AUTO_ADVANCE{"seconds":30}');
      expect(card.stats).toEqual([{ labelKey: "OV_STAT_RACES", value: "4" }]);
      expect(card.sortValues).toEqual({ name: "Grand Prix", races: 4 });
    });

    it("says when there are no races and the next race starts by hand", () => {
      const [card] = eventCards([{ name: "Empty", races: [] }], raceList, t);
      expect(card.id).toBe("");
      expect(card.sub).toBe("OV_NO_RACES_YET");
      expect(card.chips[0].text).toBe("OV_MANUAL_ADVANCE");
    });

    it("shows the id of a race that is gone, and no dots for few races", () => {
      const [card] = eventCards(
        [{ entity_id: "e", name: "E", races: [{ raceId: "gone" }] }],
        raceList,
        t,
      );
      expect(card.sub).toBe("gone");
    });

    it("sorts by name and number of races", () => {
      expect(EVENT_SORTS.map((s) => s.id)).toEqual(["name", "races"]);
    });

    it("changes the signature when races or race names change", () => {
      const events = [{ entity_id: "e", name: "E", races: [{ raceId: "r1" }] }];
      const before = eventSignature(events, raceList);
      expect(
        eventSignature(events, [{ entity_id: "r1", name: "Renamed" }]),
      ).not.toBe(before);
      expect(
        eventSignature([{ ...events[0], auto_advance_time: 5 }], raceList),
      ).not.toBe(before);
    });
  });

  describe("seasons", () => {
    const result = (id: string, name: string, points: number) => ({
      driver_id: id,
      driver_name: name,
      overall_rank: 1,
      overall_points: points,
      heat_points: 0,
      total_points: points,
    });
    const seasons: Season[] = [
      {
        entity_id: "s1",
        name: "Winter",
        drops: 1,
        races: [
          {
            race_id: "r2",
            race_name: "Two",
            timestamp: 200,
            driver_results: [result("d1", "Ann", 10), result("d2", "Bob", 4)],
          },
          {
            race_id: "r1",
            race_name: "One",
            timestamp: 100,
            driver_results: [result("d1", "Ann", 6), result("d2", "Bob", 12)],
          },
        ],
      },
      { entity_id: "s2", name: "Summer", drops: 0 },
    ];

    it("shows races, drops and the leader", () => {
      const [card] = seasonCards(seasons, t);
      expect(card.icon).toBe("emoji_events");
      expect(card.stats).toEqual([
        { labelKey: "OV_STAT_RACES", value: "2" },
        { labelKey: "OV_STAT_DROPS", value: "1" },
      ]);
      expect(card.sub).toContain("OV_LEADER");
      expect(card.sortValues).toEqual({ name: "Winter", races: 2, last: 200 });
    });

    it("leaves the season's race order alone", () => {
      seasonCards(seasons, t);
      expect(seasons[0].races!.map((r) => r.race_id)).toEqual(["r2", "r1"]);
    });

    it("says when a season has no races yet", () => {
      const card = seasonCards(seasons, t)[1];
      expect(card.sub).toBe("OV_NO_RACES_YET");
      expect(card.stats[0].value).toBe("0");
      expect(card.sortValues["last"]).toBe(0);
    });

    it("shows no leader for races without results", () => {
      const [card] = seasonCards(
        [
          {
            entity_id: "s",
            name: "S",
            drops: 0,
            races: [
              {
                race_id: "r",
                race_name: "R",
                timestamp: 1,
                driver_results: [],
              },
            ],
          },
        ],
        t,
      );
      expect(card.sub).toBe("");
    });

    it("sorts by name, races and last raced", () => {
      expect(SEASON_SORTS.map((s) => s.id)).toEqual(["name", "races", "last"]);
    });

    it("changes the signature when a race is added or drops change", () => {
      const before = seasonSignature(seasons);
      expect(seasonSignature([{ ...seasons[0], drops: 2 }])).not.toBe(before);
      expect(seasonSignature(seasons.slice(0, 1))).not.toBe(before);
    });
  });
});
