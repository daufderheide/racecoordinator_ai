import { TechFlagOptions } from "@app/models/tech_flag_options";

import { computeTechFlags, gapInLaps, TechFlagRow } from "./tech-flags.utils";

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
});
