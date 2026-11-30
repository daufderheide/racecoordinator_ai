import { RaceParticipant } from "@app/models/race_participant";
import { TechFlagOptions } from "@app/models/tech_flag_options";

import {
  applyBestLapLevel,
  bestLapLevel,
  computeTechFlags,
  gapInLaps,
  isTechFlaggedLap,
  participantTechFlags,
  techFlagLine,
  TechFlagMemo,
  TechFlagRow,
  techFlagsOf,
  techFlagsShown,
  techFlagTooltip,
} from "./tech-flags.utils";

describe("tech-flags.utils (#1262)", () => {
  /** A row with a 10 s average lap unless given otherwise. */
  const row = (
    key: string,
    rank: number,
    laps: number,
    totalTime: number,
    bestLapTime: number = 9.5,
    averageLapTime: number = 10,
  ): TechFlagRow => ({
    key,
    rank,
    laps,
    totalTime,
    averageLapTime,
    bestLapTime,
  });

  const on = (init?: Partial<TechFlagOptions>) =>
    new TechFlagOptions({ enabled: true, ...init });
  const only = (rule: string, init?: Partial<TechFlagOptions>) =>
    on({
      lap_ahead_enabled: rule === "lap_ahead",
      best_lap_enabled: rule === "best_lap",
      top_group_enabled: rule === "top_group",
      big_gap_enabled: rule === "big_gap",
      pace_history_enabled: rule === "pace",
      ...init,
    });

  describe("gapInLaps", () => {
    it("counts whole laps when the driver behind has fewer", () => {
      expect(gapInLaps(row("a", 1, 30, 300), row("b", 2, 28, 300))).toBe(2);
    });

    it("turns the time into laps on the same lap", () => {
      expect(gapInLaps(row("a", 1, 30, 300), row("b", 2, 30, 315))).toBe(1.5);
    });

    it("is 0 without laps or for a driver who isn't behind", () => {
      expect(gapInLaps(row("a", 1, 0, 0), row("b", 2, 30, 315))).toBe(0);
      expect(gapInLaps(row("a", 1, 28, 300), row("b", 2, 30, 300))).toBe(0);
      expect(gapInLaps(row("a", 1, 30, 310), row("b", 2, 30, 300))).toBe(0);
    });
  });

  it("flags nothing when it's off, the default", () => {
    const rows = [row("a", 1, 40, 300), row("b", 2, 20, 300)];
    expect(computeTechFlags(rows, new TechFlagOptions()).size).toBe(0);
    expect(computeTechFlags(rows, null).size).toBe(0);
    expect(computeTechFlags([rows[0]], on()).size).toBe(0);
  });

  it("flags nothing in normal close racing", () => {
    const rows = [
      row("a", 1, 30, 300, 9.5),
      row("b", 2, 30, 302, 9.52),
      row("c", 3, 30, 305, 9.55),
    ];
    expect(computeTechFlags(rows, on()).size).toBe(0);
  });

  // In a 50-lap race with 10 s laps, one lap is 2% of the race.
  it("rule 1: the leader clear of 2nd, as a share of the race", () => {
    const rows = [
      row("a", 1, 50, 500),
      row("b", 2, 50, 522),
      row("c", 3, 50, 524),
    ];
    const flags = computeTechFlags(rows, only("lap_ahead"));
    expect(flags.size).toBe(1);
    const flag = flags.get("a")![0];
    expect(flag.rule).toBe("lap_ahead");
    expect(flag.unit).toBe("percent");
    expect(flag.value).toBeCloseTo(4.4, 5);
    expect(flag.laps).toBeCloseTo(2.2, 5);
    expect(flag.other).toBe(2);
    // A stricter threshold doesn't flag it.
    expect(
      computeTechFlags(rows, only("lap_ahead", { lap_ahead_percent: 5 })).size,
    ).toBe(0);
  });

  it("rule 1: the same gap counts more in a shorter race", () => {
    // 2 whole laps: 4% of a 50-lap race, but only 2% of a 100-lap race.
    const short = [row("a", 1, 50, 500), row("b", 2, 48, 500)];
    const long = [row("a", 1, 100, 1000), row("b", 2, 98, 1000)];
    expect(computeTechFlags(short, only("lap_ahead")).size).toBe(1);
    expect(computeTechFlags(long, only("lap_ahead")).size).toBe(0);
  });

  it("rule 1: only the leader, a midfield gap is left to rule 4", () => {
    const rows = [
      row("a", 1, 30, 300),
      row("b", 2, 30, 302),
      row("c", 3, 30, 304),
      row("d", 4, 26, 300),
    ];
    expect(computeTechFlags(rows, only("lap_ahead")).size).toBe(0);
  });

  it("a real 48-lap race: the top 2 are flagged, the midfield isn't", () => {
    // Tamarac, fixed laps, lowest time wins; the club called the top 2 in (#1262).
    const race: [number, number, number][] = [
      [290.22, 6.046, 5.869],
      [296.261, 6.172, 5.924],
      [313.82, 6.538, 6.115],
      [314.703, 6.556, 6.204],
      [314.946, 6.561, 6.003],
      [314.984, 6.562, 6.055],
      [323.516, 6.74, 6.225],
      [326.657, 6.805, 6.053],
    ];
    const rows = race.map(([total, avg, best], i) =>
      row(`p${i + 1}`, i + 1, 48, total, best, avg),
    );
    const flags = computeTechFlags(rows, on());
    expect([...flags.keys()].sort()).toEqual(["p1", "p2"]);
    expect(flags.get("p1")!.map((f) => f.rule)).toEqual(["top_group"]);
    // 2.69 laps clear of 3rd is 5.6% of the race.
    expect(flags.get("p1")![0].value).toBeCloseTo(5.6, 1);
    // Russ B's 5.869 is 0.93% under the next best: Hard flags it, Medium doesn't.
    const hard = computeTechFlags(rows, on({ best_lap_margin: 0.75 }));
    expect(hard.get("p1")!.map((f) => f.rule)).toContain("best_lap");
  });

  it("a small field: top group and big gap stay off below the minimum", () => {
    // Stanwood NSR, 60 laps, 5 racers: the top 3 are 6.4% clear of 4th.
    const race: [number, number, number][] = [
      [0, 5.511, 5.292],
      [2.345, 5.55, 5.355],
      [3.468, 5.569, 5.346],
      [26.266, 5.949, 5.569],
      [31.801, 6.041, 5.593],
    ];
    const rows = race.map(([total, avg, best], i) =>
      row(`p${i + 1}`, i + 1, 60, total, best, avg),
    );
    expect(computeTechFlags(rows, on()).size).toBe(0);
    const five = computeTechFlags(rows, on({ min_field_size: 5 }));
    expect([...five.keys()].sort()).toEqual(["p1", "p2", "p3"]);
  });

  it("rule 2: a best lap clearly faster than anyone else's, in percent or seconds", () => {
    const rows = [
      row("a", 1, 30, 300, 9.7),
      row("b", 2, 30, 301, 9.5),
      row("c", 3, 30, 302, 9.75),
    ];
    // 9.5 vs 9.7 is 2.06% and 0.2 s faster.
    const percent = computeTechFlags(rows, only("best_lap"));
    expect(percent.get("b")![0].unit).toBe("percent");
    expect(percent.get("b")![0].value).toBeCloseTo(2.06, 2);
    expect(percent.get("b")![0].other).toBe(1);
    expect(
      computeTechFlags(rows, only("best_lap", { best_lap_margin: 2.5 })).size,
    ).toBe(0);

    const seconds = computeTechFlags(
      rows,
      only("best_lap", {
        best_lap_margin_in_seconds: true,
        best_lap_margin: 0.12,
      }),
    );
    expect(seconds.get("b")![0].unit).toBe("seconds");
    expect(seconds.get("b")![0].value).toBeCloseTo(0.2, 5);
  });

  it("rule 2: ignores a best lap that can't be real", () => {
    // A missed detection: 2.6 s against a 6 s average (Stanwood GTMSP).
    const rows = [
      row("a", 1, 60, 0, 5.325, 5.487),
      row("b", 2, 60, 5, 5.382, 5.571),
      row("c", 3, 60, 31, 2.595, 6.017),
    ];
    const flags = computeTechFlags(rows, only("best_lap"));
    expect(flags.get("c")).toBeUndefined();
    expect(flags.size).toBe(0);
    // 60% of the average is still taken as real.
    const edge = [row("a", 1, 30, 300, 6.0), row("b", 2, 30, 301, 9.5)];
    expect(computeTechFlags(edge, only("best_lap")).get("a")).toBeDefined();
  });

  it("rule 2: judges a false lap by the median lap, so uneven laps don't hide a real best", () => {
    // Laps from 3 to 5 s: best laps at 73-77% of the median are real, and the fastest wins.
    const withMedian = (r: TechFlagRow, median: number) => ({
      ...r,
      medianLapTime: median,
    });
    const rows = [
      withMedian(row("a", 1, 79, 308.5, 3.06, 3.956), 3.951),
      withMedian(row("b", 2, 77, 311.7, 2.9, 4.048), 3.955),
      withMedian(row("c", 3, 76, 308.4, 3.041, 4.112), 4.15),
    ];
    const flags = computeTechFlags(rows, only("best_lap"));
    expect([...flags.keys()]).toEqual(["b"]);
    // Against a 6 s median, a 2.6 s lap is still a false one.
    const falseLap = [
      withMedian(row("a", 1, 60, 0, 5.3, 5.5), 5.45),
      withMedian(row("b", 2, 60, 5, 2.595, 6.017), 5.764),
    ];
    expect(computeTechFlags(falseLap, only("best_lap")).size).toBe(0);
  });

  it("rule 3: the top two clear of the field but close to each other", () => {
    const rows = [
      row("a", 1, 50, 500),
      row("b", 2, 50, 503),
      row("c", 3, 50, 525),
      row("d", 4, 50, 526),
    ];
    const flags = computeTechFlags(
      rows,
      only("top_group", { min_field_size: 2 }),
    );
    expect([...flags.keys()].sort()).toEqual(["a", "b"]);
    expect(flags.get("a")![0].other).toBe(2);
    expect(flags.get("a")![0].value).toBeCloseTo(4.4, 5);
    expect(flags.get("a")![0].laps).toBeCloseTo(2.2, 5);
  });

  it("rule 3: takes the biggest group up to the group size", () => {
    const rows = [
      row("a", 1, 50, 500),
      row("b", 2, 50, 525),
      row("c", 3, 50, 550),
      row("d", 4, 50, 575),
    ];
    const three = computeTechFlags(
      rows,
      only("top_group", { min_field_size: 2 }),
    );
    expect(three.size).toBe(3);
    expect(three.get("c")![0].other).toBe(3);
    const two = computeTechFlags(
      rows,
      only("top_group", { top_group_size: 2, min_field_size: 2 }),
    );
    expect(two.size).toBe(2);
  });

  it("rule 4: a big gap among the top places, in the local average lap", () => {
    const rows = [
      row("a", 1, 50, 500),
      row("b", 2, 50, 502),
      row("c", 3, 50, 535, 9.5, 8),
      row("d", 4, 50, 536, 9.5, 12),
      row("e", 5, 50, 700),
    ];
    // b to c: 33 s over a local average lap of 9 s is 3.67 laps, 7.3% of the race.
    const flags = computeTechFlags(
      rows,
      only("big_gap", { min_field_size: 2 }),
    );
    expect([...flags.keys()]).toEqual(["b"]);
    expect(flags.get("b")![0].value).toBeCloseTo(7.33, 2);
    expect(flags.get("b")![0].other).toBe(3);
    // d is far ahead of e, but 4th isn't one of the top 3 places.
    expect(flags.get("d")).toBeUndefined();
    const four = computeTechFlags(
      rows,
      only("big_gap", { min_field_size: 2, top_group_size: 4 }),
    );
    expect(four.get("d")![0].other).toBe(5);
  });

  it("lists the rules a driver trips, and leaves unranked rows out", () => {
    const rows = [
      row("a", 1, 33, 300, 9.0),
      row("b", 2, 30, 300, 9.5),
      row("x", 0, 0, 0, 0, 0),
    ];
    const rules = computeTechFlags(rows, on())
      .get("a")!
      .map((f) => f.rule);
    expect(rules).toEqual(["lap_ahead", "best_lap"]);
  });

  it("rule 4 doesn't repeat a gap rule 1 already flagged", () => {
    const rows = [row("a", 1, 50, 500), row("b", 2, 50, 540)];
    const both = computeTechFlags(rows, on({ min_field_size: 2 }))
      .get("a")!
      .map((f) => f.rule);
    expect(both).toEqual(["lap_ahead"]);
    const onlyGap = computeTechFlags(
      rows,
      on({ lap_ahead_enabled: false, min_field_size: 2 }),
    )
      .get("a")!
      .map((f) => f.rule);
    expect(onlyGap).toEqual(["big_gap"]);
  });

  describe("rule 5: faster than their own earlier races", () => {
    /** A driver's row today: median lap only matters here. */
    const today = (key: string, rank: number, median: number) => ({
      ...row(key, rank, 30, 300 + rank),
      medianLapTime: median,
      driverId: key,
    });
    const base = (driver_id: string, median: number, races = 5) => ({
      driver_id,
      races,
      median_lap_time: median,
      best_lap_time: median - 0.2,
    });
    const baselines = (...list: ReturnType<typeof base>[]) =>
      new Map(list.map((b) => [b.driver_id, b]));
    const pace = (init?: Partial<TechFlagOptions>) => only("pace", init);

    it("flags a driver much faster than their usual pace", () => {
      // Joe usually runs 6.8 s; today 6.2 s is 8.8% faster.
      const rows = [today("joe", 1, 6.2), today("ann", 2, 6.4)];
      const flags = computeTechFlags(
        rows,
        pace(),
        baselines(base("joe", 6.8), base("ann", 6.45)),
      );
      expect([...flags.keys()]).toEqual(["joe"]);
      const flag = flags.get("joe")![0];
      expect(flag.rule).toBe("pace_history");
      expect(flag.value).toBeCloseTo(8.82, 2);
      expect(flag.other).toBe(5);
    });

    it("needs enough earlier races, and the rule switched on", () => {
      const rows = [today("joe", 1, 6.2), today("ann", 2, 6.4)];
      expect(
        computeTechFlags(rows, pace(), baselines(base("joe", 6.8, 2))).size,
      ).toBe(0);
      expect(
        computeTechFlags(
          rows,
          pace({ pace_history_min_races: 2 }),
          baselines(base("joe", 6.8, 2)),
        ).size,
      ).toBe(1);
      expect(
        computeTechFlags(
          rows,
          pace({ pace_history_enabled: false }),
          baselines(base("joe", 6.8)),
        ).size,
      ).toBe(0);
      expect(computeTechFlags(rows, pace(), null).size).toBe(0);
    });

    it("takes off the field's usual improvement, when the whole field is faster", () => {
      // Everyone is about 7% faster today (better grip); Joe 12%.
      const rows = [
        today("joe", 1, 6.0),
        today("ann", 2, 6.0),
        today("bob", 3, 6.1),
        today("cat", 4, 6.2),
      ];
      const flags = computeTechFlags(
        rows,
        pace(),
        baselines(
          base("joe", 6.82),
          base("ann", 6.45),
          base("bob", 6.56),
          base("cat", 6.67),
        ),
      );
      // Joe: 12.0% minus the others' median 7.0% is 5.0%, under 8%.
      expect(flags.size).toBe(0);
      const strict = computeTechFlags(
        rows,
        pace({ pace_history_percent: 4 }),
        baselines(
          base("joe", 6.82),
          base("ann", 6.45),
          base("bob", 6.56),
          base("cat", 6.67),
        ),
      );
      expect([...strict.keys()]).toEqual(["joe"]);
      expect(strict.get("joe")![0].value).toBeCloseTo(5.0, 0);
    });

    it("leaves teams and drivers without a median lap out", () => {
      const team = { ...today("t1", 1, 5.0), driverId: undefined };
      const noLaps = today("joe", 2, 0);
      const flags = computeTechFlags(
        [team, noLaps],
        pace(),
        baselines(base("t1", 6.8), base("joe", 6.8)),
      );
      expect(flags.size).toBe(0);
    });

    it("has a tooltip line", () => {
      expect(
        techFlagLine({
          rule: "pace_history",
          value: 8.82,
          unit: "percent",
          other: 5,
        }),
      ).toEqual({
        key: "RR_TECH_FLAG_PACE_HISTORY",
        params: { value: "8.8", other: 5 },
      });
    });
  });

  describe("from the race standings", () => {
    const participant = (
      objectId: string,
      rank: number,
      laps: number,
      bestLapTime: number,
      driverId: string,
      teamId?: string,
    ) =>
      ({
        objectId,
        rank,
        totalLaps: laps,
        totalTime: 300,
        averageLapTime: 10,
        bestLapTime,
        driver: { entity_id: driverId },
        team: teamId ? { entity_id: teamId } : undefined,
      }) as unknown as RaceParticipant;
    const standings = [
      participant("p1", 1, 33, 9.0, "d1"),
      participant("p2", 2, 30, 9.6, "d2"),
      participant("p3", 3, 29, 9.7, "d3", "t3"),
    ];

    it("flags the racers by participant and keeps the flagged lap's time", () => {
      const flags = participantTechFlags(standings, on());
      const best = flags.get("p1")!.find((f) => f.rule === "best_lap")!;
      expect(best.lapTime).toBe(9.0);
      expect(isTechFlaggedLap(flags.get("p1"), 9.0002)).toBeTrue();
      expect(isTechFlaggedLap(flags.get("p1"), 9.1)).toBeFalse();
      expect(isTechFlaggedLap(undefined, 9.0)).toBeFalse();
      expect(participantTechFlags(null, on()).size).toBe(0);
    });

    it("finds a racer from a heat by objectId, driver or team", () => {
      const flags = participantTechFlags(standings, on());
      const fromHeat = (objectId: string, driverId: string, teamId?: string) =>
        ({
          objectId,
          driver: { entity_id: driverId },
          team: teamId ? { entity_id: teamId } : undefined,
        }) as any;
      expect(techFlagsOf(flags, standings, fromHeat("p1", "x"))).toBe(
        flags.get("p1")!,
      );
      expect(techFlagsOf(flags, standings, fromHeat("hd", "d1"))).toBe(
        flags.get("p1")!,
      );
      const teamFlag = [
        {
          rule: "lap_ahead" as const,
          value: 1,
          unit: "percent" as const,
          other: 4,
        },
      ];
      const teamFlags = new Map([["p3", teamFlag]]);
      expect(
        techFlagsOf(teamFlags, standings, fromHeat("hd", "d9", "t3")),
      ).toBe(teamFlag);
      // A solo driver doesn't pick up the flags of a team with the same driver.
      expect(techFlagsOf(teamFlags, standings, fromHeat("hd", "d3"))).toEqual(
        [],
      );
      expect(techFlagsOf(flags, standings, undefined)).toEqual([]);
      expect(techFlagsOf(new Map(), standings, fromHeat("p1", "d1"))).toEqual(
        [],
      );
    });

    it("works the flags out again only when something changed", () => {
      const memo = new TechFlagMemo();
      const options = on();
      const first = memo.get(standings, options);
      expect(memo.get(standings, options)).toBe(first);
      expect(memo.get([...standings], options)).not.toBe(first);
    });
  });

  describe("tooltip", () => {
    const translate = (key: string, params?: any) =>
      params
        ? `${key}(${params.value},${params.other}${params.laps ? "," + params.laps : ""})`
        : key;

    it("has a title line and one line per flag, with rounded values", () => {
      const text = techFlagTooltip(
        [
          {
            rule: "lap_ahead",
            value: 4.3,
            unit: "percent",
            laps: 2.58,
            other: 2,
          },
          { rule: "best_lap", value: 1.234, unit: "percent", other: 3 },
          { rule: "best_lap", value: 0.12, unit: "seconds", other: 3 },
          {
            rule: "top_group",
            value: 5.6,
            unit: "percent",
            laps: 2.686,
            other: 2,
          },
          {
            rule: "big_gap",
            value: 7.333,
            unit: "percent",
            laps: 3.667,
            other: 4,
          },
        ],
        translate,
      );
      expect(text.split("\n")).toEqual([
        "RR_TECH_FLAG_TITLE",
        "RR_TECH_FLAG_LAP_AHEAD(4.3,2,2.58)",
        "RR_TECH_FLAG_BEST_LAP_PERCENT(1.2,3)",
        "RR_TECH_FLAG_BEST_LAP_SECONDS(0.120,3)",
        "RR_TECH_FLAG_TOP_GROUP(5.6,2,2.69)",
        "RR_TECH_FLAG_BIG_GAP(7.3,4,3.67)",
      ]);
      expect(
        techFlagLine({ rule: "big_gap", value: 7, unit: "percent", other: 4 })
          .key,
      ).toBe("RR_TECH_FLAG_BIG_GAP");
    });
  });

  describe("best-lap level", () => {
    it("reads a preset from the margin, or custom", () => {
      expect(bestLapLevel(new TechFlagOptions())).toBe("medium");
      expect(bestLapLevel(new TechFlagOptions({ best_lap_margin: 2 }))).toBe(
        "soft",
      );
      expect(bestLapLevel(new TechFlagOptions({ best_lap_margin: 0.75 }))).toBe(
        "hard",
      );
      expect(bestLapLevel(new TechFlagOptions({ best_lap_margin: 1.2 }))).toBe(
        "percent",
      );
      expect(bestLapLevel(new TechFlagOptions(), true)).toBe("percent");
      expect(
        bestLapLevel(
          new TechFlagOptions({
            best_lap_margin: 0.1,
            best_lap_margin_in_seconds: true,
          }),
        ),
      ).toBe("seconds");
    });

    it("sets the margin and unit for a level", () => {
      const o = new TechFlagOptions();
      applyBestLapLevel(o, "hard");
      expect(o.best_lap_margin).toBe(0.75);
      applyBestLapLevel(o, "percent");
      expect(o.best_lap_margin).toBe(0.75);
      applyBestLapLevel(o, "seconds");
      expect(o.best_lap_margin_in_seconds).toBeTrue();
      expect(o.best_lap_margin).toBe(0.1);
      applyBestLapLevel(o, "percent");
      expect(o.best_lap_margin_in_seconds).toBeFalse();
      expect(o.best_lap_margin).toBe(1.5);
      applyBestLapLevel(o, "soft");
      expect(o.best_lap_margin).toBe(2);
    });
  });

  it("shows the flags at race end, or after each heat when allowed", () => {
    expect(techFlagsShown(on(), true)).toBeTrue();
    expect(techFlagsShown(on(), false)).toBeFalse();
    expect(
      techFlagsShown(on({ show_after_each_heat: true }), false),
    ).toBeTrue();
    expect(techFlagsShown(new TechFlagOptions(), true)).toBeFalse();
    expect(techFlagsShown(null, true)).toBeFalse();
  });
});
