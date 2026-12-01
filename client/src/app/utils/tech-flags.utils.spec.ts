import { RaceParticipant } from "@app/models/race_participant";
import { TechFlagOptions } from "@app/models/tech_flag_options";

import {
  applyBestLapLevel,
  bestLapLevel,
  isTechFlaggedLap,
  TechFlag,
  techFlagLine,
  techFlagsOf,
  techFlagTooltip,
} from "./tech-flags.utils";

// The rules themselves run on the server (TechInspectionTest); the client only shows the flags.
describe("tech-flags.utils (#1262)", () => {
  describe("the flags the server sent", () => {
    const lapAhead: TechFlag = {
      rule: "lap_ahead",
      value: 10,
      unit: "percent",
      laps: 3,
      other: 2,
    };
    const bestLap: TechFlag = {
      rule: "best_lap",
      value: 2.1,
      unit: "percent",
      other: 2,
      lapTime: 9.0,
    };
    const teamFlag: TechFlag = {
      rule: "top_group",
      value: 5,
      unit: "percent",
      laps: 2,
      other: 2,
    };
    const participant = (
      objectId: string,
      driverId: string,
      techFlags: TechFlag[] = [],
      teamId?: string,
    ) =>
      ({
        objectId,
        driver: { entity_id: driverId },
        team: teamId ? { entity_id: teamId } : undefined,
        techFlags,
      }) as unknown as RaceParticipant;
    const standings = [
      participant("p1", "d1", [lapAhead, bestLap]),
      participant("p2", "d2"),
      participant("p3", "d3", [teamFlag], "t3"),
    ];
    const fromHeat = (objectId: string, driverId: string, teamId?: string) =>
      ({
        objectId,
        driver: { entity_id: driverId },
        team: teamId ? { entity_id: teamId } : undefined,
      }) as any;

    it("marks the flagged best lap", () => {
      expect(isTechFlaggedLap(standings[0].techFlags, 9.0002)).toBeTrue();
      expect(isTechFlaggedLap(standings[0].techFlags, 9.1)).toBeFalse();
      expect(isTechFlaggedLap([lapAhead], 9.0)).toBeFalse();
      expect(isTechFlaggedLap(undefined, 9.0)).toBeFalse();
    });

    it("finds a racer's flags, also for a racer from a heat by objectId, driver or team", () => {
      expect(techFlagsOf(standings, standings[0])).toEqual([lapAhead, bestLap]);
      expect(techFlagsOf(standings, fromHeat("p1", "x"))).toEqual([
        lapAhead,
        bestLap,
      ]);
      expect(techFlagsOf(standings, fromHeat("hd", "d1"))).toEqual([
        lapAhead,
        bestLap,
      ]);
      expect(techFlagsOf(standings, fromHeat("hd", "d9", "t3"))).toEqual([
        teamFlag,
      ]);
      // A solo driver doesn't pick up the flags of a team with the same driver.
      expect(techFlagsOf(standings, fromHeat("hd", "d3"))).toEqual([]);
      expect(techFlagsOf(standings, standings[1])).toEqual([]);
      expect(techFlagsOf(standings, undefined)).toEqual([]);
      expect(techFlagsOf(null, fromHeat("p1", "d1"))).toEqual([]);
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
      // Rule 5: the races it compared with go in as the other value.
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
});
