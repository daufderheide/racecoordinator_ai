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

  it("rule 1: one car a lap ahead of 2nd", () => {
    const rows = [
      row("a", 1, 31, 300),
      row("b", 2, 30, 308),
      row("c", 3, 30, 310),
    ];
    const flags = computeTechFlags(rows, only("lap_ahead"));
    expect(flags.size).toBe(1);
    const flag = flags.get("a")![0];
    expect(flag.rule).toBe("lap_ahead");
    expect(flag.value).toBe(1);
    expect(flag.other).toBe(2);
    // A stricter threshold doesn't flag it.
    expect(
      computeTechFlags(rows, only("lap_ahead", { lap_ahead_laps: 1.5 })).size,
    ).toBe(0);
  });

  it("rule 1: only the leader, a midfield gap is left to rule 4", () => {
    const rows = [
      row("a", 1, 30, 300),
      row("b", 2, 30, 302),
      row("c", 3, 30, 304),
      row("d", 4, 29, 300),
    ];
    expect(computeTechFlags(rows, only("lap_ahead")).size).toBe(0);
  });

  it("a real 48-lap race: the top 2 are flagged, the midfield isn't", () => {
    // Fixed laps, lowest time wins; the club called the top 2 in (#1262).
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
    // Russ B's 5.869 is 0.93% under the next best: Hard flags it, Medium doesn't.
    const hard = computeTechFlags(rows, on({ best_lap_margin: 0.75 }));
    expect(hard.get("p1")!.map((f) => f.rule)).toContain("best_lap");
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

  it("rule 3: the top two clear of the field but close to each other", () => {
    const rows = [
      row("a", 1, 32, 300),
      row("b", 2, 32, 303),
      row("c", 3, 30, 300),
      row("d", 4, 30, 301),
    ];
    const flags = computeTechFlags(rows, only("top_group"));
    expect([...flags.keys()].sort()).toEqual(["a", "b"]);
    expect(flags.get("a")![0].other).toBe(2);
    expect(flags.get("a")![0].value).toBe(2);
  });

  it("rule 3: takes the biggest group up to the group size", () => {
    const rows = [
      row("a", 1, 36, 300),
      row("b", 2, 34, 300),
      row("c", 3, 32, 300),
      row("d", 4, 30, 300),
    ];
    const three = computeTechFlags(rows, only("top_group"));
    expect(three.size).toBe(3);
    expect(three.get("c")![0].other).toBe(3);
    const two = computeTechFlags(
      rows,
      only("top_group", { top_group_size: 2 }),
    );
    expect(two.size).toBe(2);
  });

  it("rule 4: a big gap anywhere in the field, in the local average lap", () => {
    const rows = [
      row("a", 1, 30, 300),
      row("b", 2, 30, 302),
      row("c", 3, 30, 300, 9.5, 8),
      row("d", 4, 30, 316, 9.5, 12),
    ];
    // c to d: 16 s over a local average lap of 10 s is 1.6 laps.
    const flags = computeTechFlags(rows, only("big_gap"));
    expect(flags.size).toBe(1);
    expect(flags.get("c")![0].value).toBeCloseTo(1.6, 5);
    expect(flags.get("c")![0].other).toBe(4);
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
    const rows = [row("a", 1, 33, 300), row("b", 2, 30, 300)];
    const both = computeTechFlags(rows, on())
      .get("a")!
      .map((f) => f.rule);
    expect(both).toEqual(["lap_ahead"]);
    const onlyGap = computeTechFlags(rows, on({ lap_ahead_enabled: false }))
      .get("a")!
      .map((f) => f.rule);
    expect(onlyGap).toEqual(["big_gap"]);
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
      expect(techFlagsOf(flags, standings, fromHeat("hd", "d2"))).toBe(
        flags.get("p2")!,
      );
      const teamFlag = [
        {
          rule: "lap_ahead" as const,
          value: 1,
          unit: "laps" as const,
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
      params ? `${key}(${params.value},${params.other})` : key;

    it("has a title line and one line per flag, with rounded values", () => {
      const text = techFlagTooltip(
        [
          { rule: "lap_ahead", value: 1.8, unit: "laps", other: 2 },
          { rule: "best_lap", value: 1.234, unit: "percent", other: 3 },
          { rule: "best_lap", value: 0.12, unit: "seconds", other: 3 },
          { rule: "top_group", value: 1.25, unit: "laps", other: 2 },
          { rule: "big_gap", value: 2, unit: "laps", other: 4 },
        ],
        translate,
      );
      expect(text.split("\n")).toEqual([
        "RR_TECH_FLAG_TITLE",
        "RR_TECH_FLAG_LAP_AHEAD(1.80,2)",
        "RR_TECH_FLAG_BEST_LAP_PERCENT(1.2,3)",
        "RR_TECH_FLAG_BEST_LAP_SECONDS(0.120,3)",
        "RR_TECH_FLAG_TOP_GROUP(1.25,2)",
        "RR_TECH_FLAG_BIG_GAP(2.00,4)",
      ]);
      expect(
        techFlagLine({ rule: "big_gap", value: 2, unit: "laps", other: 4 }).key,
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
