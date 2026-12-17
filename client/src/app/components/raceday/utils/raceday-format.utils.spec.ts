import { AllowFinish } from "@app/models/heat_scoring";
import { OverallRanking } from "@app/models/overall_scoring";
import { RaceFlag, RaceState } from "@app/proto/antigravity";

import { DriverHeatData } from "../../../race/driver_heat_data";
import { FormatContext, RacedayFormatUtils } from "./raceday-format.utils";

describe("RacedayFormatUtils", () => {
  let ctx: FormatContext;
  let hd: DriverHeatData;

  beforeEach(() => {
    ctx = {
      translate: (key: string) => {
        if (key === "RD_LAP_DOWN") return "+{{count}} Lap";
        if (key === "RD_LAPS_DOWN") return "+{{count}} Laps";
        return key;
      },
      laneViewWidgetSettings: {
        timeDecimalPlaces: 3,
        insetTimeDecimalPlaces: 3,
        lapDecimalPlaces: 2,
        insetLapDecimalPlaces: 2,
      } as any,
    } as any;

    hd = {
      lapsDownLeader: 0,
      lapsDownPosition: 0,
      actualDriver: { name: "Test" },
    } as DriverHeatData;
  });

  describe("formatValue - F1 Gaps", () => {
    it("should format gapLeaderF1 as time when lapsDownLeader is 0", () => {
      hd.lapsDownLeader = 0;
      const result = RacedayFormatUtils.formatValue(
        "gapLeaderF1",
        1.25,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+1.250");
    });

    it("should format gapLeaderF1 with RD_LAP_DOWN when lapsDownLeader is 1", () => {
      hd.lapsDownLeader = 1;
      const result = RacedayFormatUtils.formatValue(
        "gapLeaderF1",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+1 Lap");
    });

    it("should format gapLeaderF1 with RD_LAPS_DOWN when lapsDownLeader is > 1", () => {
      hd.lapsDownLeader = 2;
      const result = RacedayFormatUtils.formatValue(
        "gapLeaderF1",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+2 Laps");
    });

    it("should format gapPositionF1 as time when lapsDownPosition is 0", () => {
      hd.lapsDownPosition = 0;
      const result = RacedayFormatUtils.formatValue(
        "gapPositionF1",
        0.5,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.500");
    });

    it("should format gapPositionF1 with RD_LAP_DOWN when lapsDownPosition is 1", () => {
      hd.lapsDownPosition = 1;
      const result = RacedayFormatUtils.formatValue(
        "gapPositionF1",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+1 Lap");
    });

    it("should format gapPositionF1 with RD_LAPS_DOWN when lapsDownPosition is > 1", () => {
      hd.lapsDownPosition = 3;
      const result = RacedayFormatUtils.formatValue(
        "gapPositionF1",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+3 Laps");
    });

    it("should format gapLeaderF1 as placeholder when value is 0 and lapsDownLeader is 0", () => {
      hd.lapsDownLeader = 0;
      // When the gap is exactly 0 and lapsDown is 0, it means they are the leader (or tied for leader).
      // Based on the logic, `value === 0` returns `timePlaceholder` ("-").
      // Wait, let's look at the implementation:
      // if (value === 0) return timePlaceholder;
      // timePlaceholder is "-" when there's no format placeholder passed in.
      const result = RacedayFormatUtils.formatValue(
        "gapLeaderF1",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.---");
    });

    it("should format gapLeaderF1 as +0.000 when value is 0, lapsDownLeader is 0, and driver has heat data", () => {
      hd.lapsDownLeader = 0;
      (hd as any).physicalLapCount = 2;
      const result = RacedayFormatUtils.formatValue(
        "gapLeaderF1",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.000");
    });

    it("should format gapLeaderF1 as +0.000 when value is tiny (< decimals) and driver has heat data", () => {
      hd.lapsDownLeader = 0;
      (hd as any).physicalLapCount = 2;
      const result = RacedayFormatUtils.formatValue(
        "gapLeaderF1",
        0.0001,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.000");
    });
  });

  describe("formatValue - Gaps (gapLeader, gapPosition)", () => {
    it("should format gapLeader as placeholder when value is 0 and driver has no data", () => {
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.---");
    });

    it("should format gapLeader as +0.000 when value is 0 and driver has heat data", () => {
      (hd as any).physicalLapCount = 5;
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.000");
    });

    it("should format gapPosition as +0.000 when value is 0 and driver has heat data", () => {
      (hd as any).lapTimes = [5.2];
      const result = RacedayFormatUtils.formatValue(
        "gapPosition",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.000");
    });

    it("should format tiny gap as +0.000 when value is less than decimal places allow and driver has data", () => {
      (hd as any).physicalLapCount = 1;
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        0.0002,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.000");
    });

    it("should format negative tiny gap as +0.000 rather than -0.000", () => {
      (hd as any).physicalLapCount = 1;
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        -0.0001,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.000");
    });

    it("should format negative non-zero gap with minus sign", () => {
      (hd as any).physicalLapCount = 1;
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        -0.25,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("-0.250");
    });

    it("should format gapLeader as placeholder when heatRanking is FASTEST_LAP and driver has no bestLapTime", () => {
      (ctx as any).getRace = () =>
        ({
          heat_scoring: { heatRanking: 2 }, // HeatRanking.HR_FASTEST_LAP
        }) as any;
      (hd as any).bestLapTime = 0;
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.---");
    });

    it("should format gapLeader as 0.000 when heatRanking is FASTEST_LAP and driver has bestLapTime with 0 gap", () => {
      (ctx as any).getRace = () =>
        ({
          heat_scoring: { heatRanking: 2 }, // HeatRanking.HR_FASTEST_LAP
        }) as any;
      (hd as any).bestLapTime = 4.123;
      (hd as any).physicalLapCount = 1;
      (hd as any).rank = 2;
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("0.000");
    });

    it("should format overall gap as placeholder when overallRanking is FASTEST_LAP and driver has no bestLapTime", () => {
      (ctx as any).getRace = () =>
        ({
          overall_scoring: { rankingMethod: 2 }, // OverallRanking.OR_FASTEST_LAP
        }) as any;
      (hd as any).bestLapTime = 0;
      (hd as any).rank = 2;
      const result = RacedayFormatUtils.formatValue(
        "overallGapLeader",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.---");
    });

    it("should format overall gap as 0.000 when overallRanking is FASTEST_LAP and driver has bestLapTime with 0 gap", () => {
      (ctx as any).getRace = () =>
        ({
          overall_scoring: { rankingMethod: 2 }, // OverallRanking.OR_FASTEST_LAP
        }) as any;
      (hd as any).bestLapTime = 5.678;
      (hd as any).physicalLapCount = 1;
      (hd as any).rank = 2;
      const result = RacedayFormatUtils.formatValue(
        "overallGapLeader",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("0.000");
    });

    it("should format gapLeader with configured time decimals", () => {
      (hd as any).physicalLapCount = 1;
      const customCtx = {
        ...ctx,
        laneViewWidgetSettings: {
          ...ctx.laneViewWidgetSettings,
          timeDecimalPlaces: 2,
        },
      };
      const result = RacedayFormatUtils.formatValue(
        "gapLeader",
        0,
        hd,
        undefined,
        customCtx,
      );
      expect(result).toBe("+0.00");
    });

    it("should return placeholder when gap value is null or undefined", () => {
      (hd as any).physicalLapCount = 1;
      expect(
        RacedayFormatUtils.formatValue("gapLeader", null, hd, undefined, ctx),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "gapLeader",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
    });
  });

  describe("formatValue - Configurable Gap Widgets (gap & overallGap)", () => {
    it("should format heat gap with always_laps and leader target", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_laps",
      } as any;
      (hd as any).physicalLapCount = 5;
      hd.gapLeaderLaps = 1.45;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+1.45");
    });

    it("should safely use gapLeaderLaps instead of time value when always_laps is set even if time value passed", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_laps",
      } as any;
      (hd as any).physicalLapCount = 8;
      hd.gapLeader = 2.461;
      hd.gapLeaderLaps = 0.0;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        2.461,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.00");
    });

    it("should format heat gap with always_laps and position target", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "position",
        gapMode: "always_laps",
      } as any;
      (hd as any).physicalLapCount = 5;
      hd.gapPositionLaps = 0.32;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.32");
    });

    it("should format gap with always_laps and leader target using hd.gapLeaderLaps even if time passed", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_laps",
      } as any;
      (hd as any).physicalLapCount = 1;
      hd.gapLeader = 0.1;
      hd.gapLeaderLaps = 0.04;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        0.1,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.04");
    });

    it("should format gap with always_laps and position target using hd.gapPositionLaps even if time passed", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "position",
        gapMode: "always_laps",
      } as any;
      (hd as any).physicalLapCount = 1;
      hd.gapPosition = 0.298;
      hd.gapPositionLaps = 0.09;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        0.298,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.09");
    });

    it("should return lap placeholder when always_laps is 0 and driver has no data", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_laps",
      } as any;
      hd.gapLeaderLaps = 0;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.--");
    });

    it("should format heat gap with always_time", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_time",
      } as any;
      (hd as any).physicalLapCount = 3;
      hd.gapLeader = 2.123;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+2.123");
    });

    it("should format heat gap with laps_and_time when lapped", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "laps_and_time",
      } as any;
      hd.lapsDownLeader = 1;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        0,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+1 Lap");
    });

    it("should format heat gap based on inset config overrides", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_time",
        insetsConfig: {
          "top-right": {
            columnKey: "gap",
            gapTarget: "position",
            gapMode: "always_laps",
          },
        },
      } as any;
      (hd as any).physicalLapCount = 4;
      hd.gapPositionLaps = 0.78;

      const result = RacedayFormatUtils.formatValue(
        "gap",
        undefined,
        hd,
        undefined,
        ctx,
        "top-right",
      );
      expect(result).toBe("+0.78");
    });

    it("should format overall gap with always_laps and leader target", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_laps",
      } as any;
      const participant: any = {
        gapLeaderLaps: 2.5,
        totalLaps: 10,
        physicalLapCount: 10,
      };
      (hd as any).participant = participant;

      const result = RacedayFormatUtils.formatValue(
        "overallGap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+2.50");
    });

    it("should format overall gap with always_time", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "always_time",
      } as any;
      const participant: any = {
        gapLeader: 3.456,
        totalLaps: 10,
        physicalLapCount: 10,
      };
      (hd as any).participant = participant;

      const result = RacedayFormatUtils.formatValue(
        "overallGap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+3.456");
    });

    it("should format overall gap with laps_and_time when lapped", () => {
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapTarget: "leader",
        gapMode: "laps_and_time",
      } as any;
      const participant: any = {
        gapLeader: 0,
        lapsDownLeader: 2,
        totalLaps: 10,
        physicalLapCount: 10,
      };
      (hd as any).participant = participant;

      const result = RacedayFormatUtils.formatValue(
        "overallGap",
        undefined,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("+2 Laps");
    });

    it("should format heat gap as placeholder when driver is in 1st place in heat", () => {
      hd.rank = 1;
      (hd as any).physicalLapCount = 5;
      hd.gapLeader = 0;
      expect(
        RacedayFormatUtils.formatValue("gap", undefined, hd, undefined, ctx),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue("gapLeader", 0, hd, undefined, ctx),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue("gapPosition", 0, hd, undefined, ctx),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue("gapLeaderF1", 0, hd, undefined, ctx),
      ).toBe("--.---");
    });

    it("should format heat gap as placeholder when driver ranking map has rank 1", () => {
      (hd as any).physicalLapCount = 5;
      hd.gapLeader = 0;
      const rankCtx = {
        ...ctx,
        getDriverRanking: (id: string) => (id === hd.objectId ? 1 : 2),
      };
      expect(
        RacedayFormatUtils.formatValue(
          "gap",
          undefined,
          hd,
          undefined,
          rankCtx,
        ),
      ).toBe("--.---");
    });

    it("should format heat gap with always_laps as lap placeholder when driver is in 1st place", () => {
      hd.rank = 1;
      (hd as any).physicalLapCount = 5;
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapMode: "always_laps",
      } as any;
      expect(
        RacedayFormatUtils.formatValue("gap", undefined, hd, undefined, ctx),
      ).toBe("--.--");
    });

    it("should format overall gap as placeholder when driver is 1st place overall", () => {
      (hd as any).participant = {
        rank: 1,
        totalLaps: 10,
        gapLeader: 0,
        physicalLapCount: 10,
      };
      expect(
        RacedayFormatUtils.formatValue(
          "overallGap",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapPosition",
          0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
    });

    it("should format overall gap as placeholder when getDriverOverallRanking returns 1", () => {
      (hd as any).participant = {
        totalLaps: 10,
        physicalLapCount: 10,
      };
      const overallRankCtx = {
        ...ctx,
        getDriverOverallRanking: () => 1,
      };
      expect(
        RacedayFormatUtils.formatValue(
          "overallGap",
          undefined,
          hd,
          undefined,
          overallRankCtx,
        ),
      ).toBe("--.---");
    });

    it("should format overall gap with always_laps as lap placeholder when in 1st place overall", () => {
      (hd as any).participant = {
        rank: 1,
        totalLaps: 10,
        physicalLapCount: 10,
      };
      ctx.laneViewWidgetSettings = {
        ...ctx.laneViewWidgetSettings,
        gapMode: "always_laps",
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "overallGap",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.--");
    });

    it("should format gap as +0.000 when driver is in 2nd place and gap is 0", () => {
      hd.rank = 2;
      (hd as any).physicalLapCount = 5;
      hd.gapLeader = 0;
      expect(RacedayFormatUtils.formatValue("gap", 0, hd, undefined, ctx)).toBe(
        "+0.000",
      );
    });

    it("should format overall gap as +0.000 when driver is in 2nd place overall and gap is 0", () => {
      (hd as any).participant = {
        rank: 2,
        totalLaps: 10,
        physicalLapCount: 10,
        gapLeader: 0,
      };
      expect(
        RacedayFormatUtils.formatValue("overallGap", 0, hd, undefined, ctx),
      ).toBe("+0.000");
    });

    it("should format overall gap as fastest lap delta when hd has overallGapLeader or participant has gapLeader", () => {
      (hd as any).participant = {
        rank: 2,
        totalLaps: 10,
        physicalLapCount: 10,
        gapLeader: 0.2,
        gapPosition: 0.2,
      };
      (hd as any).overallGapLeader = 0.2;
      (hd as any).overallGapPosition = 0.2;

      expect(
        RacedayFormatUtils.formatValue(
          "overallGap",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("+0.200");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("+0.200");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapPosition",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("+0.200");
    });
  });

  describe("formatValue - Predictions", () => {
    it("should return -- without % sign for empty lane", () => {
      const mockHd = { actualDriver: null } as any;
      const result = RacedayFormatUtils.formatValue(
        "winProbability",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--");
    });

    it("should return --% if prob is less than 0 for valid driver", () => {
      const mockHd = {
        actualDriver: { name: "Driver 1" },
        winProbability: -1,
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "winProbability",
        -1,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--%");
    });

    it("should return the formatted percentage if prob is valid", () => {
      const mockHd = { winProbability: 0.85 } as any;
      const result = RacedayFormatUtils.formatValue(
        "winProbability",
        0.85,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("85%");
    });

    it("should return projected laps if type is laps", () => {
      const mockHd = { projectedLaps: 12.5 } as any;
      const result = RacedayFormatUtils.formatValue(
        "projectedLaps",
        12.5,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("12.5");
    });

    it("should return -- if projected laps is less than 0", () => {
      const mockHd = { projectedLaps: -1.0 } as any;
      const result = RacedayFormatUtils.formatValue(
        "projectedLaps",
        -1.0,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--");
    });

    it("should return -- if projected rank is less than 0", () => {
      const mockHd = { projectedRank: -1 } as any;
      const result = RacedayFormatUtils.formatValue(
        "projectedRank",
        -1,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--");
    });
  });

  describe("formatValue - lapsLed", () => {
    it("should format lapsLed properly for valid driver", () => {
      const mockHd = {
        lapsLed: 8,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "lapsLed",
        8,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("8");
    });

    it("should read lapsLed from DriverHeatData if value is null", () => {
      const mockHd = {
        lapsLed: 5,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "lapsLed",
        null,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("5");
    });

    it("should return 0 for a valid driver with 0 laps led", () => {
      const mockHd = {
        lapsLed: 0,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "lapsLed",
        0,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("0");
    });

    it("should return -- for empty driver with EMPTY_LANE id", () => {
      const mockHd = {
        lapsLed: 0,
        actualDriver: { entity_id: "EMPTY_LANE", name: "Empty" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "lapsLed",
        0,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--");
    });

    it("should return -- for empty lane without driver or with isEmpty flag", () => {
      const mockHd1 = {
        lapsLed: 0,
      } as any;
      expect(
        RacedayFormatUtils.formatValue("lapsLed", 0, mockHd1, undefined, ctx),
      ).toBe("--");

      const mockHd2 = {
        lapsLed: 0,
        isEmpty: true,
      } as any;
      expect(
        RacedayFormatUtils.formatValue("lapsLed", 0, mockHd2, undefined, ctx),
      ).toBe("--");

      const mockHd3 = {
        lapsLed: 0,
        participant: { driver: { name: "Empty", entity_id: "EMPTY_LANE" } },
      } as any;
      expect(
        RacedayFormatUtils.formatValue("lapsLed", 0, mockHd3, undefined, ctx),
      ).toBe("--");
    });
  });

  describe("formatValue - trackCalls", () => {
    it("should format trackCalls properly for valid driver", () => {
      const mockHd = {
        trackCalls: 3,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "trackCalls",
        3,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("3");
    });

    it("should read trackCalls from DriverHeatData if value is null", () => {
      const mockHd = {
        trackCalls: 2,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "trackCalls",
        null,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("2");
    });

    it("should return 0 for a valid driver with 0 track calls", () => {
      const mockHd = {
        trackCalls: 0,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "trackCalls",
        0,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("0");
    });

    it("should return -- for empty driver with EMPTY_LANE id", () => {
      const mockHd = {
        trackCalls: 0,
        actualDriver: { entity_id: "EMPTY_LANE", name: "Empty" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "trackCalls",
        0,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--");
    });

    it("should return -- for empty lane without driver or with isEmpty flag", () => {
      const mockHd1 = {
        trackCalls: 0,
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "trackCalls",
          0,
          mockHd1,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const mockHd2 = {
        trackCalls: 0,
        isEmpty: true,
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "trackCalls",
          0,
          mockHd2,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const mockHd3 = {
        trackCalls: 0,
        participant: { driver: { name: "Empty", entity_id: "EMPTY_LANE" } },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "trackCalls",
          0,
          mockHd3,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue - Ghost Pacing", () => {
    it("should format delta correctly when driver is faster than ghost", () => {
      const mockHd = {
        actualDriver: { name: "Driver A" },
        ghostLapTime: 5.0,
        lastLapTime: 4.8,
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "ghostPacing",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("+0.200s");
    });

    it("should format delta correctly when driver is slower than ghost", () => {
      const mockHd = {
        actualDriver: { name: "Driver A" },
        ghostLapTime: 5.0,
        lastLapTime: 5.3,
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "ghostPacing",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("-0.300s");
    });

    it("should return -- for empty driver or missing ghost lap", () => {
      const mockHd = {
        isEmpty: true,
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "ghostPacing",
          undefined,
          mockHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "ghostPacingPB",
          undefined,
          mockHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "ghostPacingLeaderAvg",
          undefined,
          mockHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });

    it("should respect columnDecimals override for ghost pacing columns", () => {
      const mockHd = {
        actualDriver: { name: "Driver A" },
        ghostLapTime: 5.234,
        lastLapTime: 5.0,
      } as any;
      const ctxWithOverride = {
        ...ctx,
        laneViewWidgetSettings: {
          columnDecimals: { ghostPacing: 1 },
        },
      };

      const result = RacedayFormatUtils.formatValue(
        "ghostPacing",
        undefined,
        mockHd,
        undefined,
        ctxWithOverride,
      );
      expect(result).toBe("+0.2s");
    });

    it("should normalize negative zero when rounding delta to zero", () => {
      const mockHd = {
        actualDriver: { name: "Driver A" },
        ghostLapTime: 5.0,
        lastLapTime: 5.001,
      } as any;
      const ctxWithZeroDecimals = {
        ...ctx,
        laneViewWidgetSettings: {
          columnDecimals: { ghostPacing: 1 },
        },
      };

      const result = RacedayFormatUtils.formatValue(
        "ghostPacing",
        undefined,
        mockHd,
        undefined,
        ctxWithZeroDecimals,
      );
      expect(result).toBe("0.0s");
    });
  });

  describe("formatValue - recordLapTime", () => {
    it("should format recordLapTime with time, nickname, and date", () => {
      ctx.getLaneRecordEntry = (laneIndex: number) => {
        if (laneIndex === 0) {
          return {
            value: 5.1234,
            holderNickname: "Speedy",
            date: new Date(2026, 7, 21).getTime(),
          };
        }
        return undefined;
      };

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Speedy" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "recordLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("5.123 (Speedy, 8/21/26)");
    });

    it("should use ctx.formatDate when provided on ctx", () => {
      ctx.getLaneRecordEntry = () => ({
        value: 5.123,
        holderNickname: "Speedy",
        date: new Date(2026, 7, 21).getTime(),
      });
      ctx.formatDate = (_ms: any) => "21/08/2026";

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Speedy" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "recordLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("5.123 (Speedy, 21/08/2026)");
    });

    it("should fallback to holderName if nickname is not provided", () => {
      ctx.getLaneRecordEntry = () => ({
        value: 4.56,
        holderName: "Alice Smith",
        date: new Date(2025, 0, 15).getTime(),
      });

      const mockHd = {
        laneIndex: 1,
        actualDriver: { name: "Alice" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "recordLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("4.560 (Alice Smith, 1/15/25)");
    });

    it("should handle date as object with toNumber", () => {
      ctx.getLaneRecordEntry = () => ({
        value: 4.56,
        holderNickname: "Racer",
        date: { toNumber: () => new Date(2025, 5, 10).getTime() },
      });

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Racer" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "recordLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("4.560 (Racer, 6/10/25)");
    });

    it("should return placeholder format when no record exists", () => {
      ctx.getLaneRecordEntry = () => undefined;

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "recordLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.--- (---, ---)");
    });

    it("should return -- for empty driver or empty lane", () => {
      const mockHd1 = { laneIndex: 0, isEmpty: true } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "recordLapTime",
          undefined,
          mockHd1,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const mockHd2 = {
        laneIndex: 0,
        actualDriver: { entity_id: "EMPTY_LANE", name: "Empty" },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "recordLapTime",
          undefined,
          mockHd2,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const mockHd3 = { laneIndex: 0 } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "recordLapTime",
          undefined,
          mockHd3,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue - bestRaceLapTime", () => {
    beforeEach(() => {
      ctx.translate = (key: string) => (key === "RD_HEAT" ? "Heat" : key);
    });

    it("should format bestRaceLapTime with time, nickname, and heat", () => {
      ctx.getBestRaceLapEntry = (laneIndex: number) => {
        if (laneIndex === 0) {
          return {
            value: 4.8765,
            holderNickname: "Speedy",
            heatNumber: 3,
          };
        }
        return undefined;
      };

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Speedy" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "bestRaceLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("4.877 (Speedy, Heat 3)");
    });

    it("should fallback to holderName if nickname is not provided", () => {
      ctx.getBestRaceLapEntry = () => ({
        value: 4.56,
        holderName: "Alice Smith",
        heatNumber: 1,
      });

      const mockHd = {
        laneIndex: 1,
        actualDriver: { name: "Alice" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "bestRaceLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("4.560 (Alice Smith, Heat 1)");
    });

    it("should return --- for heat if heatNumber is not provided or <= 0", () => {
      ctx.getBestRaceLapEntry = () => ({
        value: 4.56,
        holderNickname: "Racer",
        heatNumber: 0,
      });

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Racer" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "bestRaceLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("4.560 (Racer, ---)");
    });

    it("should return placeholder format when no record exists", () => {
      ctx.getBestRaceLapEntry = () => undefined;

      const mockHd = {
        laneIndex: 0,
        actualDriver: { name: "Driver 1" },
      } as any;
      const result = RacedayFormatUtils.formatValue(
        "bestRaceLapTime",
        undefined,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("--.--- (---, ---)");
    });

    it("should return -- for empty driver or empty lane", () => {
      const mockHd1 = { laneIndex: 0, isEmpty: true } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "bestRaceLapTime",
          undefined,
          mockHd1,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const mockHd2 = {
        laneIndex: 0,
        actualDriver: { entity_id: "EMPTY_LANE", name: "Empty" },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "bestRaceLapTime",
          undefined,
          mockHd2,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const mockHd3 = { laneIndex: 0 } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "bestRaceLapTime",
          undefined,
          mockHd3,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue - flag", () => {
    beforeEach(() => {
      ctx.getFlagUrl = (flag: any) => `url-for-${flag}`;
      ctx.getFlagType = () => RaceFlag.GREEN;
    });

    it("should return penalty flag when driver has false start penalty", () => {
      const mockHd = { remainingFalseStartTimePenalty: 2.5 } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.penalty");
    });

    it("should return penalty flag when driver fuel level is 0 or less and fuel is enabled", () => {
      ctx.getRace = () => ({ fuel_options: { enabled: true } }) as any;
      const mockHd = { driver: { fuelLevel: 0 } } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.penalty");
    });

    it("should return penalty flag when participant fuel level is 0 or less and fuel is enabled", () => {
      ctx.getRace = () => ({ fuel_options: { enabled: true } }) as any;
      const mockHd = { participant: { fuelLevel: 0 } } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.penalty");
    });

    it("should not return penalty flag when fuel is disabled even if fuelLevel is 0", () => {
      ctx.getRace = () => ({ fuel_options: { enabled: false } }) as any;
      const mockHd = { participant: { fuelLevel: 0 } } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-2");
    });

    it("should return penalty flag when hd.flag is RaceFlag.BLACK", () => {
      const mockHd = { flag: RaceFlag.BLACK } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.penalty");
    });

    it("should return penalty flag when value is RaceFlag.BLACK", () => {
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.BLACK,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.penalty");
    });

    it("should return one_lap_to_go flag when value is RaceFlag.WHITE", () => {
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.WHITE,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.one_lap_to_go");
    });

    it("should return one_lap_to_go flag when hd.flag is RaceFlag.WHITE", () => {
      const mockHd = { flag: RaceFlag.WHITE } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.one_lap_to_go");
    });

    it("should return warmup flag when value is RaceFlag.GREEN_YELLOW", () => {
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN_YELLOW,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.warmup");
    });

    it("should return warmup flag when hd.flag is RaceFlag.GREEN_YELLOW", () => {
      const mockHd = { flag: RaceFlag.GREEN_YELLOW } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.warmup");
    });

    it("should return driver_finished flag when hd.isFinished is true and allow finish is enabled and not all finished", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => false;
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.driver_finished");
    });

    it("should return driver_finished flag when ctx.isDriverFinished returns true and allow finish enabled", () => {
      ctx.isDriverFinished = () => true;
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => false;
      const mockHd = { isFinished: false } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.driver_finished");
    });

    it("should not return driver_finished flag when allow finish is None", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "None" } }) as any;
      ctx.areAllDriversFinished = () => false;
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe(`url-for-${RaceFlag.GREEN}`);
    });

    it("should return heat_over flag when all drivers finished and not race over", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => true;
      ctx.isRaceOver = () => false;
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.heat_over");
    });

    it("should return race_over flag when all drivers finished and race over", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => true;
      ctx.isRaceOver = () => true;
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.race_over");
    });

    it("should return warmup flag when all drivers finished and cooldown is active", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => true;
      ctx.isRaceOver = () => false;
      ctx.isCooldown = () => true;
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.warmup");
    });

    it("should return warmup flag when all drivers finished and warmup flag is active via getFlagType", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => true;
      ctx.isRaceOver = () => false;
      ctx.getFlagType = () => "flag.warmup";
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.warmup");
    });

    it("should return warmup flag when all drivers finished and hd.flag is GREEN_YELLOW", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => true;
      ctx.isRaceOver = () => false;
      const mockHd = { isFinished: true, flag: RaceFlag.GREEN_YELLOW } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.warmup");
    });

    it("should return warmup flag when driver is finished in allow-finish during cooldown", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => false;
      ctx.isCooldown = () => true;
      const mockHd = { isFinished: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.warmup");
    });

    it("should return driver_finished even if hd.flag is RaceFlag.BLACK when finished in allow finish", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => false;
      const mockHd = { isFinished: true, flag: RaceFlag.BLACK } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.BLACK,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.driver_finished");
    });

    it("should return racing flag for unfinished driver during allow finish heat_finishing period", () => {
      ctx.getRace = () => ({ heat_scoring: { allow_finish: "Allow" } }) as any;
      ctx.areAllDriversFinished = () => false;
      ctx.getFlagType = () => "flag.heat_finishing";
      const mockHd = { isFinished: false, flag: RaceFlag.GREEN } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.racing");
    });

    it("should return one_lap_to_go for unfinished driver on their last lap during allow finish", () => {
      ctx.getRace = () =>
        ({
          heat_scoring: {
            allow_finish: "Allow",
            finish_method: "Lap",
            finish_value: 10,
          },
        }) as any;
      ctx.areAllDriversFinished = () => false;
      ctx.getFlagType = () => "flag.heat_finishing";
      const mockHd = { isFinished: false, lapCount: 9 } as any;
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        mockHd,
        undefined,
        ctx,
      );
      expect(result).toBe("url-for-flag.one_lap_to_go");
    });

    it("should correctly evaluate isAllowFinish", () => {
      expect(RacedayFormatUtils.isAllowFinish(undefined)).toBeFalse();
      expect(RacedayFormatUtils.isAllowFinish({} as any)).toBeFalse();
      expect(
        RacedayFormatUtils.isAllowFinish({
          heat_scoring: { allow_finish: "None" },
        } as any),
      ).toBeFalse();
      expect(
        RacedayFormatUtils.isAllowFinish({
          heat_scoring: { allow_finish: "Allow" },
        } as any),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.isAllowFinish({
          heat_scoring: { allowFinish: AllowFinish.AF_SINGLE_LAP },
        } as any),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.isAllowFinish({
          heat_scoring: {
            allowFinish: AllowFinish.AF_SINGLE_LAP_AUTO_SEGMENTS,
          },
        } as any),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.isAllowFinish({
          heat_scoring: { allow_finish: "SingleLapAutoSegments" },
        } as any),
      ).toBeTrue();
    });

    it("should return flag URL based on value when flag is valid", () => {
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.YELLOW,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe(`url-for-${RaceFlag.YELLOW}`);
    });

    it("should fallback to ctx.getFlagType() when value is UNKNOWN_FLAG or 0", () => {
      const result = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.UNKNOWN_FLAG,
        hd,
        undefined,
        ctx,
      );
      expect(result).toBe(`url-for-${RaceFlag.GREEN}`);
    });
  });

  describe("formatValue - Analysis Metrics", () => {
    it("should return placeholders for empty driver", () => {
      const emptyHd = { isEmpty: true } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "standardDeviation",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "consistencyScore",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.-%");
      expect(
        RacedayFormatUtils.formatValue(
          "averageTop5",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "averageTop10",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "averageTop15",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "top2Consecutive",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "top3Consecutive",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
    });

    it("should format standardDeviation correctly for valid driver", () => {
      expect(
        RacedayFormatUtils.formatValue(
          "standardDeviation",
          0.1234,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("0.123");
      expect(
        RacedayFormatUtils.formatValue(
          "standardDeviation",
          0.0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("0.000");
      expect(
        RacedayFormatUtils.formatValue(
          "standardDeviation",
          null,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "standardDeviation",
          -1,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
    });

    it("should format consistencyScore correctly for valid driver", () => {
      expect(
        RacedayFormatUtils.formatValue(
          "consistencyScore",
          98.54,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("98.5%");
      expect(
        RacedayFormatUtils.formatValue(
          "consistencyScore",
          100.0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("100.0%");
      expect(
        RacedayFormatUtils.formatValue(
          "consistencyScore",
          null,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.-%");
    });

    it("should format average top N metrics correctly for valid driver", () => {
      expect(
        RacedayFormatUtils.formatValue(
          "averageTop5",
          5.4321,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("5.432");
      expect(
        RacedayFormatUtils.formatValue("averageTop5", null, hd, undefined, ctx),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "averageTop10",
          6.1234,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("6.123");
      expect(
        RacedayFormatUtils.formatValue(
          "averageTop15",
          7.9876,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("7.988");
    });

    it("should format top consecutive metrics correctly for valid driver", () => {
      expect(
        RacedayFormatUtils.formatValue(
          "top2Consecutive",
          10.5,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("10.500");
      expect(
        RacedayFormatUtils.formatValue(
          "top2Consecutive",
          null,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "top3Consecutive",
          15.75,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("15.750");
      expect(
        RacedayFormatUtils.formatValue(
          "top3Consecutive",
          null,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
    });
  });

  describe("formatValue & getPropertyValue - Overall Columns", () => {
    let participantHd: any;

    beforeEach(() => {
      participantHd = {
        objectId: "p-1",
        laneIndex: 0,
        actualDriver: { name: "Driver One" },
        participant: {
          objectId: "p-1",
          rank: 2,
          seed: 1,
          totalLaps: 50.25,
          physicalLapCount: 50,
          totalTime: 320.456,
          bestLapTime: 5.123,
          averageLapTime: 6.409,
          medianLapTime: 6.35,
          consistencyScore: 92.5,
          standardDeviation: 0.145,
          gapLeader: 1.234,
          gapPosition: 0.567,
          gapLeaderF1: 1.234,
          gapPositionF1: 0.567,
          lapsDownLeader: 0,
          lapsDownPosition: 1,
          lapsLed: 15,
          trackCalls: 2,
          totalPoints: 100,
          averageTop5: 5.5,
          averageTop10: 5.8,
          averageTop15: 6.0,
          top2Consecutive: 10.4,
          top3Consecutive: 15.8,
        },
      };
    });

    it("should resolve overall properties via getPropertyValue", () => {
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallLapCount"),
      ).toBe(50.25);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "totalLaps"),
      ).toBe(50.25);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "raceTotalLaps"),
      ).toBe(50.25);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallTotalLaps"),
      ).toBe(50.25);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "heatTotalLaps"),
      ).toBe(participantHd.lapCount);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallPhysicalLapCount",
        ),
      ).toBe(50);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallTotalTime"),
      ).toBe(320.456);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallBestLapTime",
        ),
      ).toBe(5.123);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallAverageLapTime",
        ),
      ).toBe(6.409);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallMedianLapTime",
        ),
      ).toBe(6.35);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallConsistencyScore",
        ),
      ).toBe(92.5);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallStandardDeviation",
        ),
      ).toBe(0.145);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallAverageTop5",
        ),
      ).toBe(5.5);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallAverageTop10",
        ),
      ).toBe(5.8);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallAverageTop15",
        ),
      ).toBe(6.0);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallTop2Consecutive",
        ),
      ).toBe(10.4);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallTop3Consecutive",
        ),
      ).toBe(15.8);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallGapLeader"),
      ).toBe(1.234);
      expect(
        RacedayFormatUtils.getPropertyValue(
          participantHd,
          "overallGapPosition",
        ),
      ).toBe(0.567);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallLapsLed"),
      ).toBe(15);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallTrackCalls"),
      ).toBe(2);
      expect(
        RacedayFormatUtils.getPropertyValue(participantHd, "overallPoints"),
      ).toBe(100);
    });

    it("should format overall values correctly", () => {
      expect(
        RacedayFormatUtils.formatValue(
          "overallLapCount",
          50.25,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("50.25");
      expect(
        RacedayFormatUtils.formatValue(
          "overallPhysicalLapCount",
          50,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("50");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalTime",
          320.456,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("320.456");
      expect(
        RacedayFormatUtils.formatValue(
          "overallBestLapTime",
          5.123,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("5.123");
      expect(
        RacedayFormatUtils.formatValue(
          "overallAverageLapTime",
          6.409,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("6.409");
      expect(
        RacedayFormatUtils.formatValue(
          "overallMedianLapTime",
          6.35,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("6.350");
      expect(
        RacedayFormatUtils.formatValue(
          "overallConsistencyScore",
          92.5,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("92.5%");
      expect(
        RacedayFormatUtils.formatValue(
          "overallStandardDeviation",
          0.145,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("0.145");
      expect(
        RacedayFormatUtils.formatValue(
          "overallAverageTop5",
          5.5,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("5.500");
      expect(
        RacedayFormatUtils.formatValue(
          "overallAverageTop10",
          5.8,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("5.800");
      expect(
        RacedayFormatUtils.formatValue(
          "overallAverageTop15",
          6.0,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("6.000");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTop2Consecutive",
          10.4,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("10.400");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTop3Consecutive",
          15.8,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("15.800");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          1.234,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+1.234");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          0,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+0.000");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          0.0001,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+0.000");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapPosition",
          0.567,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+0.567");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapPosition",
          0,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+0.000");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeaderF1",
          1.234,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+1.234");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapPositionF1",
          0,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("+1 Lap");
      expect(
        RacedayFormatUtils.formatValue(
          "overallLapsLed",
          15,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("15");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTrackCalls",
          2,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("2");
      expect(
        RacedayFormatUtils.formatValue(
          "overallPoints",
          100,
          participantHd,
          undefined,
          ctx,
        ),
      ).toBe("100");
    });

    it("should format empty driver for overall columns", () => {
      const emptyHd: any = { isEmptyLane: true };
      expect(
        RacedayFormatUtils.formatValue(
          "overallLapCount",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.--");
      expect(
        RacedayFormatUtils.formatValue(
          "overallPhysicalLapCount",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalTime",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "overallBestLapTime",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "overallConsistencyScore",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.-%");
      expect(
        RacedayFormatUtils.formatValue(
          "overallStandardDeviation",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      const unstartedHd: any = {
        actualDriver: { name: "Driver" },
        participant: {
          totalLaps: 0,
          physicalLapCount: 0,
          totalTime: 0,
        },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "overallGapLeader",
          0,
          unstartedHd,
          undefined,
          ctx,
        ),
      ).toBe("--.---");
      expect(
        RacedayFormatUtils.formatValue(
          "overallLapsLed",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTrackCalls",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "overallPoints",
          0,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue & getPropertyValue - Points and Heat Points", () => {
    let mockDriverHd: any;
    let emptyHd: any;

    beforeEach(() => {
      mockDriverHd = {
        objectId: "hd-points-1",
        laneIndex: 0,
        actualDriver: { name: "Points Driver" },
        points: 25,
        participant: {
          objectId: "p-points-1",
          totalPoints: 100,
        },
      };
      emptyHd = { isEmptyLane: true };
    });

    it("should resolve heat points via getPropertyValue", () => {
      expect(RacedayFormatUtils.getPropertyValue(mockDriverHd, "points")).toBe(
        25,
      );
      expect(
        RacedayFormatUtils.getPropertyValue(mockDriverHd, "heatPoints"),
      ).toBe(25);
    });

    it("should format heat points as -- for empty driver", () => {
      expect(
        RacedayFormatUtils.formatValue("points", 25, emptyHd, undefined, ctx),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "heatPoints",
          25,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });

    it("should format heat points and overall points as -- in a non-points race", () => {
      const nonPointsCtx = {
        ...ctx,
        getRace: () =>
          ({
            overall_scoring: { rankingMethod: OverallRanking.OR_LAP_COUNT },
          }) as any,
      };

      expect(
        RacedayFormatUtils.formatValue(
          "points",
          25,
          mockDriverHd,
          undefined,
          nonPointsCtx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "heatPoints",
          25,
          mockDriverHd,
          undefined,
          nonPointsCtx,
        ),
      ).toBe("--");
      expect(
        RacedayFormatUtils.formatValue(
          "overallPoints",
          100,
          mockDriverHd,
          undefined,
          nonPointsCtx,
        ),
      ).toBe("--");
    });

    it("should format heat points and overall points correctly in a points race", () => {
      const pointsCtx = {
        ...ctx,
        getRace: () =>
          ({
            overall_scoring: { rankingMethod: OverallRanking.OR_POINTS },
          }) as any,
      };

      expect(
        RacedayFormatUtils.formatValue(
          "points",
          25,
          mockDriverHd,
          undefined,
          pointsCtx,
        ),
      ).toBe("25");
      expect(
        RacedayFormatUtils.formatValue(
          "heatPoints",
          25,
          mockDriverHd,
          undefined,
          pointsCtx,
        ),
      ).toBe("25");
      expect(
        RacedayFormatUtils.formatValue(
          "overallPoints",
          100,
          mockDriverHd,
          undefined,
          pointsCtx,
        ),
      ).toBe("100");
    });

    it("should handle decimal points in a points race", () => {
      mockDriverHd.points = 12.5;
      const pointsCtx = {
        ...ctx,
        getRace: () =>
          ({
            overall_scoring: { rankingMethod: "POINTS" },
          }) as any,
      };

      expect(
        RacedayFormatUtils.formatValue(
          "points",
          12.5,
          mockDriverHd,
          undefined,
          pointsCtx,
        ),
      ).toBe("12.5");
    });

    it("should correctly identify points race via isPointsRace", () => {
      expect(RacedayFormatUtils.isPointsRace(undefined)).toBeFalse();
      expect(
        RacedayFormatUtils.isPointsRace({
          overall_scoring: { rankingMethod: OverallRanking.OR_LAP_COUNT },
        }),
      ).toBeFalse();
      expect(
        RacedayFormatUtils.isPointsRace({
          overall_scoring: { rankingMethod: OverallRanking.OR_POINTS },
        }),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.isPointsRace({
          overall_scoring: { ranking_method: "POINTS" },
        }),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.isPointsRace({
          overallScoring: { rankingMethod: 4 },
        }),
      ).toBeTrue();
    });
  });

  describe("formatValue - Column Specific Decimals", () => {
    it("should allow two different time columns to have different decimal places", () => {
      ctx.laneViewWidgetSettings = {
        timeDecimalPlaces: 3,
        lapDecimalPlaces: 2,
        columnDecimals: {
          lastLapTime: 1,
          bestLapTime: 4,
        },
      } as any;

      const lastLapCol = { propertyName: "lastLapTime" } as any;
      const bestLapCol = { propertyName: "bestLapTime" } as any;

      const lastLapFormatted = RacedayFormatUtils.formatValue(
        "lastLapTime",
        5.1234,
        hd,
        lastLapCol,
        ctx,
      );
      const bestLapFormatted = RacedayFormatUtils.formatValue(
        "bestLapTime",
        5.1234,
        hd,
        bestLapCol,
        ctx,
      );

      expect(lastLapFormatted).toBe("5.1");
      expect(bestLapFormatted).toBe("5.1234");
    });

    it("should allow column-specific lap decimal places", () => {
      ctx.laneViewWidgetSettings = {
        timeDecimalPlaces: 3,
        lapDecimalPlaces: 2,
        columnDecimals: {
          lapCount: 1,
        },
      } as any;

      hd.reactionTime = 1;
      const lapCol = { propertyName: "lapCount" } as any;
      const result = RacedayFormatUtils.formatValue(
        "lapCount",
        10.456,
        hd,
        lapCol,
        ctx,
      );
      expect(result).toBe("10.5");
    });

    it("should fall back to widget timeDecimalPlaces and lapDecimalPlaces when columnDecimals is not set", () => {
      ctx.laneViewWidgetSettings = {
        timeDecimalPlaces: 3,
        lapDecimalPlaces: 2,
      } as any;

      hd.reactionTime = 1;
      const lastLapCol = { propertyName: "lastLapTime" } as any;
      const lapCol = { propertyName: "lapCount" } as any;

      const lastLapFormatted = RacedayFormatUtils.formatValue(
        "lastLapTime",
        5.1234,
        hd,
        lastLapCol,
        ctx,
      );
      const lapFormatted = RacedayFormatUtils.formatValue(
        "lapCount",
        10.456,
        hd,
        lapCol,
        ctx,
      );

      expect(lastLapFormatted).toBe("5.123");
      expect(lapFormatted).toBe("10.46");
    });

    it("should use inset decimal places when column is an inset anchor even if columnDecimals exists", () => {
      ctx.laneViewWidgetSettings = {
        timeDecimalPlaces: 3,
        lapDecimalPlaces: 2,
        insetTimeDecimalPlaces: 1,
        columnDecimals: {
          lastLapTime: 4,
        },
      } as any;

      const result = RacedayFormatUtils.formatValue(
        "lastLapTime",
        5.1234,
        hd,
        undefined,
        ctx,
        "top-right",
      );
      expect(result).toBe("5.1");
    });
  });

  describe("Timer formatting for totalTime and overallTotalTime", () => {
    it("should resolve timer format options from lane-column settings", () => {
      const settings = {
        timeDisplayFormat: "mm_ss",
        timeSubsecondMode: "always",
        timeSubsecondThreshold: 5,
        timeSubsecondDecimals: 3,
      };
      const opts = RacedayFormatUtils.resolveTimerFormatOptions(
        "totalTime",
        settings,
      );
      expect(opts).toEqual({
        format: "mm_ss",
        subsecondMode: "always",
        subsecondThreshold: 5,
        subsecondDecimals: 3,
      });
    });

    it("should default subsecondMode to never when omitted from settings", () => {
      const opts = RacedayFormatUtils.resolveTimerFormatOptions("totalTime", {
        timeDisplayFormat: "hh_mm_ss",
      });
      expect(opts).toEqual({
        format: "hh_mm_ss",
        subsecondMode: "never",
        subsecondThreshold: 10,
        subsecondDecimals: 2,
      });

      const colOpts = RacedayFormatUtils.resolveTimerFormatOptions(
        "overallTotalTime",
        {
          columnTimeDisplayFormat: { overallTotalTime: "dynamic" },
        },
      );
      expect(colOpts).toEqual({
        format: "dynamic",
        subsecondMode: "never",
        subsecondThreshold: 10,
        subsecondDecimals: 2,
      });
    });

    it("should resolve timer format options from lane-view per-column maps", () => {
      const settings = {
        columnTimeDisplayFormat: { overallTotalTime: "hh_mm_ss" },
        columnTimeSubsecondMode: { overallTotalTime: "never" },
        columnTimeSubsecondThreshold: { overallTotalTime: 15 },
        columnTimeSubsecondDecimals: { overallTotalTime: 1 },
      };
      const opts = RacedayFormatUtils.resolveTimerFormatOptions(
        "overallTotalTime",
        settings,
      );
      expect(opts).toEqual({
        format: "hh_mm_ss",
        subsecondMode: "never",
        subsecondThreshold: 15,
        subsecondDecimals: 1,
      });
    });

    it("should return undefined for non-total-time columns or empty settings", () => {
      expect(
        RacedayFormatUtils.resolveTimerFormatOptions("lastLapTime", {
          timeDisplayFormat: "dynamic",
        }),
      ).toBeUndefined();
      expect(
        RacedayFormatUtils.resolveTimerFormatOptions("totalTime", undefined),
      ).toBeUndefined();
      expect(
        RacedayFormatUtils.resolveTimerFormatOptions("totalTime", {}),
      ).toBeUndefined();
    });

    it("should format totalTime using timer options when configured on lane-column", () => {
      ctx.laneViewWidgetSettings = {
        timeDisplayFormat: "dynamic",
        timeSubsecondMode: "threshold",
        timeSubsecondThreshold: 10,
        timeSubsecondDecimals: 2,
      };
      expect(
        RacedayFormatUtils.formatValue("totalTime", 3665, hd, undefined, ctx),
      ).toBe("1:01:05");
      expect(
        RacedayFormatUtils.formatValue("totalTime", 83, hd, undefined, ctx),
      ).toBe("1:23");
      expect(
        RacedayFormatUtils.formatValue("totalTime", 45, hd, undefined, ctx),
      ).toBe("45");
      expect(
        RacedayFormatUtils.formatValue("totalTime", 8.45, hd, undefined, ctx),
      ).toBe("8.45");
    });

    it("should format totalTime with mm_ss and hh_mm_ss formats", () => {
      ctx.laneViewWidgetSettings = {
        timeDisplayFormat: "mm_ss",
        timeSubsecondMode: "never",
      };
      expect(
        RacedayFormatUtils.formatValue("totalTime", 83, hd, undefined, ctx),
      ).toBe("01:23");
      expect(
        RacedayFormatUtils.formatValue("totalTime", 45, hd, undefined, ctx),
      ).toBe("00:45");

      ctx.laneViewWidgetSettings = {
        timeDisplayFormat: "hh_mm_ss",
        timeSubsecondMode: "never",
      };
      expect(
        RacedayFormatUtils.formatValue("totalTime", 83, hd, undefined, ctx),
      ).toBe("00:01:23");
    });

    it("should format overallTotalTime using lane-view per-column timer settings", () => {
      ctx.laneViewWidgetSettings = {
        columnTimeDisplayFormat: { overallTotalTime: "seconds" },
        columnTimeSubsecondMode: { overallTotalTime: "always" },
        columnTimeSubsecondDecimals: { overallTotalTime: 2 },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalTime",
          83.42,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("83.42");
    });

    it("should format inset totalTime and overallTotalTime using insetTimeDecimalPlaces even when column decimal places is 1", () => {
      ctx.laneViewWidgetSettings = {
        timeDecimalPlaces: 3,
        insetTimeDecimalPlaces: 3,
        columnTimeDisplayFormat: { totalTime: "dynamic" },
        columnTimeSubsecondMode: { totalTime: "always" },
        columnTimeSubsecondDecimals: { totalTime: 1 },
      };
      const colDef = { propertyName: "totalTime" } as any;

      // Main column value (center anchor): uses column decimal places (1) -> "21.0"
      expect(
        RacedayFormatUtils.formatValue(
          "totalTime",
          21.0,
          hd,
          colDef,
          ctx,
          "center-center",
        ),
      ).toBe("21.0");

      // Inset overallTotalTime in totalTime column: uses insetTimeDecimalPlaces (3) -> "37.200"
      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalTime",
          37.2,
          hd,
          colDef,
          ctx,
          "bottom-right",
        ),
      ).toBe("37.200");

      // Inset totalTime in totalTime column: uses insetTimeDecimalPlaces (3) -> "21.000"
      expect(
        RacedayFormatUtils.formatValue(
          "totalTime",
          21.0,
          hd,
          colDef,
          ctx,
          "bottom-right",
        ),
      ).toBe("21.000");

      // Empty driver placeholder: main cell has 1 dash "--.-", inset has 3 dashes "--.---"
      const emptyHd = { isEmpty: true } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "totalTime",
          0,
          emptyHd,
          colDef,
          ctx,
          "center-center",
        ),
      ).toBe("--.-");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalTime",
          0,
          emptyHd,
          colDef,
          ctx,
          "bottom-right",
        ),
      ).toBe("--.---");
    });

    it("should recognize center-left and center-right anchors as insets", () => {
      ctx.laneViewWidgetSettings = {
        timeDecimalPlaces: 1,
        insetTimeDecimalPlaces: 3,
        lapDecimalPlaces: 0,
        insetLapDecimalPlaces: 2,
      };
      const colDef = { propertyName: "lastLapTime" } as any;

      // Center-center is main value -> 1 decimal
      expect(
        RacedayFormatUtils.formatValue(
          "lastLapTime",
          8.123,
          hd,
          colDef,
          ctx,
          "center-center",
        ),
      ).toBe("8.1");

      // Center-left is an inset -> 3 decimals
      expect(
        RacedayFormatUtils.formatValue(
          "lastLapTime",
          8.123,
          hd,
          colDef,
          ctx,
          "center-left",
        ),
      ).toBe("8.123");

      // Center-right is an inset -> 3 decimals
      expect(
        RacedayFormatUtils.formatValue(
          "lastLapTime",
          8.123,
          hd,
          colDef,
          ctx,
          "center-right",
        ),
      ).toBe("8.123");
    });

    it("should resolve timer format options from direct settings when configured for insets", () => {
      const insetSettings = {
        timeDisplayFormat: "seconds",
        timeSubsecondMode: "always" as const,
        timeSubsecondThreshold: 10,
        timeSubsecondDecimals: 3,
      };
      const opts = RacedayFormatUtils.resolveTimerFormatOptions(
        "totalTime",
        insetSettings,
      );
      expect(opts).toEqual({
        format: "seconds",
        subsecondMode: "always",
        subsecondThreshold: 10,
        subsecondDecimals: 3,
      });
    });

    it("should resolve default timer options when isInset is true even without explicit timer settings", () => {
      const opts = RacedayFormatUtils.resolveTimerFormatOptions(
        "totalTime",
        {},
        true,
        3,
      );
      expect(opts).toEqual({
        format: "dynamic",
        subsecondMode: "always",
        subsecondThreshold: 10,
        subsecondDecimals: 3,
      });
    });

    it("should maintain backward compatibility when no timer options are set", () => {
      ctx.laneViewWidgetSettings = undefined;
      expect(
        RacedayFormatUtils.formatValue(
          "totalTime",
          42.1234,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("42.123");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalTime",
          320.456,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("320.456");
    });
  });

  describe("RC AI lap widgets auto-segments on pause", () => {
    it("should exclude on-pause auto-segments in heat lap widgets when race state is PAUSED", () => {
      ctx.raceState = RaceState.PAUSED;
      hd.reactionTime = 1.0;
      hd.autoCalculatedLaps = 0.35;
      hd.adjustedLapCount = 10.35;

      expect(
        RacedayFormatUtils.formatValue("lapCount", 10.35, hd, undefined, ctx),
      ).toBe("10.00");

      expect(
        RacedayFormatUtils.formatValue(
          "heatTotalLaps",
          10.35,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("10.00");
    });

    it("should include auto-segments in heat lap widgets when race state is HEAT_OVER", () => {
      ctx.raceState = RaceState.HEAT_OVER;
      hd.reactionTime = 1.0;
      hd.autoCalculatedLaps = 0.35;
      hd.adjustedLapCount = 10.35;

      expect(
        RacedayFormatUtils.formatValue("lapCount", 10.35, hd, undefined, ctx),
      ).toBe("10.35");

      expect(
        RacedayFormatUtils.formatValue(
          "heatTotalLaps",
          10.35,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("10.35");
    });

    it("should include auto-segments in heat lap widgets when race state is RACE_OVER", () => {
      ctx.raceState = RaceState.RACE_OVER;
      hd.reactionTime = 1.0;
      hd.autoCalculatedLaps = 0.42;

      expect(
        RacedayFormatUtils.formatValue("lapCount", 25.42, hd, undefined, ctx),
      ).toBe("25.42");
    });

    it("should include auto-segments when driver isFinished is true even if state is RACING", () => {
      ctx.raceState = RaceState.RACING;
      hd.reactionTime = 1.0;
      hd.isFinished = true;
      hd.autoCalculatedLaps = 0.5;

      expect(
        RacedayFormatUtils.formatValue("lapCount", 15.5, hd, undefined, ctx),
      ).toBe("15.50");
    });

    it("should show adjusted lap values with userLaps and penaltyLaps without pause segments when PAUSED", () => {
      ctx.raceState = RaceState.PAUSED;
      hd.reactionTime = 1.0;
      hd.userLaps = 1.0;
      hd.penaltyLaps = 0.5;
      hd.autoCalculatedLaps = 0.25;

      // 10 physical - 0.5 penalty + 1.0 user + 0.25 auto = 10.75 raw value
      // Without pause auto-segment: 10.75 - 0.25 = 10.50 adjust lap value
      expect(
        RacedayFormatUtils.formatValue("lapCount", 10.75, hd, undefined, ctx),
      ).toBe("10.50");
    });

    it("should display clean scored laps without subtracting pause auto-segments in race lap widgets when PAUSED", () => {
      ctx.raceState = RaceState.PAUSED;
      hd.autoCalculatedLaps = 0.35;
      const participant = { totalTime: 120.5, totalLaps: 50.0 } as any;
      (hd as any).participant = participant;

      // Server participant.totalLaps is clean scored laps (50.00); should not subtract autoCalculatedLaps
      expect(
        RacedayFormatUtils.formatValue(
          "overallLapCount",
          50.0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("50.00");

      expect(
        RacedayFormatUtils.formatValue("totalLaps", 50.0, hd, undefined, ctx),
      ).toBe("50.00");

      expect(
        RacedayFormatUtils.formatValue(
          "raceTotalLaps",
          50.0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("50.00");

      expect(
        RacedayFormatUtils.formatValue(
          "overallTotalLaps",
          50.0,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("50.00");
    });

    it("should strip auto-segments on fallback to hd.lapCount in extractOverallPropertyValue when PAUSED", () => {
      const fallbackHd: any = {
        lapCount: 10.35,
        autoCalculatedLaps: 0.35,
        isFinished: false,
      };

      const extractedLaps = (
        RacedayFormatUtils as any
      ).extractOverallPropertyValue(undefined, fallbackHd, "overallLapCount");
      expect(extractedLaps).toBe(10.0);

      const extractedTotalLaps = (
        RacedayFormatUtils as any
      ).extractOverallPropertyValue(undefined, fallbackHd, "totalLaps");
      expect(extractedTotalLaps).toBe(10.0);

      fallbackHd.isFinished = true;
      const finishedLaps = (
        RacedayFormatUtils as any
      ).extractOverallPropertyValue(undefined, fallbackHd, "overallLapCount");
      expect(finishedLaps).toBe(10.35);
    });

    it("should include auto-segments in race lap widgets when heat is HEAT_OVER or RACE_OVER", () => {
      ctx.raceState = RaceState.HEAT_OVER;
      hd.autoCalculatedLaps = 0.35;
      (hd as any).participant = { totalTime: 120.5 } as any;

      expect(
        RacedayFormatUtils.formatValue(
          "overallLapCount",
          50.35,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("50.35");

      ctx.raceState = RaceState.RACE_OVER;
      expect(
        RacedayFormatUtils.formatValue(
          "overallLapCount",
          50.35,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("50.35");
    });

    it("should correctly handle one lap to go without pause auto-segments", () => {
      ctx.raceState = RaceState.PAUSED;
      ctx.getFlagUrl = (k: string) => "url-for-" + k;
      ctx.getRace = () =>
        ({
          heatScoring: { finishMethod: "Lap", finishValue: 10 },
        }) as any;
      (hd as any).lapCount = 9.35;
      hd.adjustedLapCount = 9.35;
      hd.autoCalculatedLaps = 0.35;

      const flag = RacedayFormatUtils.formatValue(
        "flag",
        RaceFlag.GREEN,
        hd,
        undefined,
        ctx,
      );
      expect(flag).toBe(ctx.getFlagUrl("flag.one_lap_to_go"));
    });
  });

  describe("formatValue & formatOverallValue - Heats Raced & Remaining", () => {
    it("should format heatsRaced in raced mode (default) and remaining mode via formatValue", () => {
      const mockParticipant: any = {
        objectId: "p1",
        driver: { name: "Driver 1" },
        heatsRaced: 4,
        heatsRemaining: 2,
        totalHeats: 6,
      };
      (hd as any).participant = mockParticipant;

      // Default / raced mode
      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("4");

      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          hd,
          { heatsDisplayMode: "raced" } as any,
          ctx,
        ),
      ).toBe("4");

      // Remaining mode
      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          hd,
          { heatsDisplayMode: "remaining" } as any,
          ctx,
        ),
      ).toBe("2");
    });

    it("should compute remaining heats from totalHeats - heatsRaced when heatsRemaining is 0", () => {
      const mockParticipant: any = {
        objectId: "p1",
        driver: { name: "Driver 1" },
        heatsRaced: 3,
        heatsRemaining: 0,
        totalHeats: 7,
      };
      (hd as any).participant = mockParticipant;

      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          hd,
          { heatsDisplayMode: "remaining" } as any,
          ctx,
        ),
      ).toBe("4");
    });

    it("should format heatsRaced and heatsRemaining via formatValue with participant on hd", () => {
      const mockParticipant: any = {
        objectId: "p1",
        driver: { name: "Driver 1" },
        heatsRaced: 5,
        heatsRemaining: 1,
        totalHeats: 6,
      };
      (hd as any).participant = mockParticipant;

      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("5");

      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          hd,
          { heatsDisplayMode: "remaining" } as any,
          ctx,
        ),
      ).toBe("1");

      expect(
        RacedayFormatUtils.formatValue(
          "heatsRemaining",
          undefined,
          hd,
          undefined,
          ctx,
        ),
      ).toBe("1");
    });

    it("should extract overall property value correctly for heatsRaced", () => {
      const mockParticipant: any = {
        objectId: "p1",
        driver: { name: "Driver 1" },
        heatsRaced: 3,
      };

      expect(
        (RacedayFormatUtils as any).extractOverallPropertyValue(
          mockParticipant,
          undefined,
          "heatsRaced",
        ),
      ).toBe(3);
    });

    it("should return -- for null or empty driver", () => {
      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          null as any,
          undefined,
          ctx,
        ),
      ).toBe("--");

      const emptyHd: any = { isEmptyLane: true };
      expect(
        RacedayFormatUtils.formatValue(
          "heatsRaced",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue - driver.avatarUrl", () => {
    it("should resolve custom avatar URL via ctx.getFullUrl", () => {
      const customCtx = {
        ...ctx,
        getFullUrl: (url: string) => `http://mock-server/${url}`,
      };
      const result = RacedayFormatUtils.formatValue(
        "driver.avatarUrl",
        "custom/avatar.png",
        hd,
        undefined,
        customCtx as any,
      );
      expect(result).toBe("http://mock-server/custom/avatar.png");
    });

    it("should fallback to default avatar for valid driver when avatar URL is missing or whitespace", () => {
      const customCtx = {
        ...ctx,
        getFullUrl: (url: string) => `http://mock-server/${url}`,
      };
      const result1 = RacedayFormatUtils.formatValue(
        "driver.avatarUrl",
        undefined,
        hd,
        undefined,
        customCtx as any,
      );
      expect(result1).toBe(
        "http://mock-server/assets/images/default_avatar.svg",
      );

      const result2 = RacedayFormatUtils.formatValue(
        "driver.avatarUrl",
        "   ",
        hd,
        undefined,
        customCtx as any,
      );
      expect(result2).toBe(
        "http://mock-server/assets/images/default_avatar.svg",
      );
    });

    it("should return empty string when driver is empty", () => {
      const customCtx = {
        ...ctx,
        getFullUrl: (url: string) => `http://mock-server/${url}`,
      };
      const emptyHd = { isEmpty: true } as any;
      const result = RacedayFormatUtils.formatValue(
        "driver.avatarUrl",
        undefined,
        emptyHd,
        undefined,
        customCtx as any,
      );
      expect(result).toBe("");
    });
  });

  describe("formatValue - driver.name and driver.nickname for teams vs actual drivers", () => {
    const teamHd: any = {
      participant: {
        team: { name: "McLaren F1 Team" },
        driver: { name: "Lando Norris", nickname: "Lando" },
      },
      driver: { name: "Lando Norris", nickname: "Lando" },
      actualDriver: { name: "Oscar Piastri", nickname: "Pastry" },
    };

    const individualHd: any = {
      participant: {
        driver: { name: "Max Verstappen", nickname: "Mad Max" },
      },
      driver: { name: "Max Verstappen", nickname: "Mad Max" },
      actualDriver: { name: "Max Verstappen", nickname: "Mad Max" },
    };

    const emptyHd: any = {
      isEmpty: true,
    };

    it("should format driver.name and driver.nickname using actual driver on heat grids for teams", () => {
      const heatCtx = {
        ...ctx,
        laneViewWidgetSettings: { gridType: "heat" },
      } as any;

      const nameResult = RacedayFormatUtils.formatValue(
        "driver.name",
        undefined,
        teamHd,
        undefined,
        heatCtx,
      );
      expect(nameResult).toBe("Oscar Piastri");

      const nickResult = RacedayFormatUtils.formatValue(
        "driver.nickname",
        undefined,
        teamHd,
        undefined,
        heatCtx,
      );
      expect(nickResult).toBe("Pastry");

      const heatSortedByOverallCtx = {
        ...ctx,
        laneViewWidgetSettings: {
          gridType: "heat",
          bindingMode: "overallPosition",
        },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          teamHd,
          undefined,
          heatSortedByOverallCtx,
        ),
      ).toBe("Oscar Piastri");
      expect(
        RacedayFormatUtils.formatValue(
          "driver.nickname",
          undefined,
          teamHd,
          undefined,
          heatSortedByOverallCtx,
        ),
      ).toBe("Pastry");
    });

    it("should format driver.name and driver.nickname using team name on overall standings grids", () => {
      const overallCtx = {
        ...ctx,
        laneViewWidgetSettings: { gridType: "overall" },
      } as any;

      const nameResult = RacedayFormatUtils.formatValue(
        "driver.name",
        undefined,
        teamHd,
        undefined,
        overallCtx,
      );
      expect(nameResult).toBe("McLaren F1 Team");

      const nickResult = RacedayFormatUtils.formatValue(
        "driver.nickname",
        undefined,
        teamHd,
        undefined,
        overallCtx,
      );
      expect(nickResult).toBe("McLaren F1 Team");
    });

    it("should format driver.name and driver.nickname using team name on seed grids", () => {
      const seedCtx = {
        ...ctx,
        laneViewWidgetSettings: { bindingMode: "seed" },
      } as any;

      const nameResult = RacedayFormatUtils.formatValue(
        "driver.name",
        undefined,
        teamHd,
        undefined,
        seedCtx,
      );
      expect(nameResult).toBe("McLaren F1 Team");

      const nickResult = RacedayFormatUtils.formatValue(
        "driver.nickname",
        undefined,
        teamHd,
        undefined,
        seedCtx,
      );
      expect(nickResult).toBe("McLaren F1 Team");
    });

    it("should format driver.name and driver.nickname using driver name/nickname when not a team", () => {
      const overallCtx = {
        ...ctx,
        laneViewWidgetSettings: { gridType: "overall" },
      } as any;

      const nameResult = RacedayFormatUtils.formatValue(
        "driver.name",
        undefined,
        individualHd,
        undefined,
        overallCtx,
      );
      expect(nameResult).toBe("Max Verstappen");

      const nickResult = RacedayFormatUtils.formatValue(
        "driver.nickname",
        undefined,
        individualHd,
        undefined,
        overallCtx,
      );
      expect(nickResult).toBe("Mad Max");
    });

    it("should format empty driver as empty string on overall and seed grids and RD_EMPTY_LANE on heat grids", () => {
      const overallCtx = {
        ...ctx,
        laneViewWidgetSettings: { gridType: "overall" },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          overallCtx,
        ),
      ).toBe("");

      const seedCtx = {
        ...ctx,
        laneViewWidgetSettings: { bindingMode: "seed" },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          seedCtx,
        ),
      ).toBe("");

      const heatCtx = {
        ...ctx,
        laneViewWidgetSettings: { gridType: "heat" },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          heatCtx,
        ),
      ).toBe("RD_EMPTY_LANE");

      const overallEmptyCtx = {
        ...ctx,
        laneViewWidgetSettings: {
          gridType: "overall",
          emptyRowsMode: "empty",
        },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          overallEmptyCtx,
        ),
      ).toBe("--");

      const overallBlankCtx = {
        ...ctx,
        laneViewWidgetSettings: {
          gridType: "overall",
          emptyRowsMode: "blank",
        },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          overallBlankCtx,
        ),
      ).toBe("");

      const heatBlankCtx = {
        ...ctx,
        laneViewWidgetSettings: {
          gridType: "heat",
          emptyRowsMode: "blank",
        },
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          emptyHd,
          undefined,
          heatBlankCtx,
        ),
      ).toBe("");
    });

    it("should return false for isEmptyDriver when participant is a team", () => {
      const teamHd: any = {
        participant: {
          team: { entity_id: "team_1", name: "Red Bull Racing" },
          driver: { entity_id: "", name: "" },
        },
      };
      expect(RacedayFormatUtils.isEmptyDriver(teamHd)).toBeFalse();
    });

    it("should return false for isEmptyDriver when driver.team is present", () => {
      const teamHd: any = {
        driver: {
          team: { entity_id: "team_2", name: "Ferrari" },
          driver: { entity_id: "", name: "" },
        },
      };
      expect(RacedayFormatUtils.isEmptyDriver(teamHd)).toBeFalse();
    });

    it("should fallback to team name for driver.nickname and driver.name when driver is unassigned", () => {
      const teamHd: any = {
        participant: {
          team: { entity_id: "team_1", name: "Red Bull Racing" },
          driver: { entity_id: "", name: "" },
        },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "driver.nickname",
          undefined,
          teamHd,
          undefined,
          ctx,
        ),
      ).toBe("Red Bull Racing");
      expect(
        RacedayFormatUtils.formatValue(
          "driver.name",
          undefined,
          teamHd,
          undefined,
          ctx,
        ),
      ).toBe("Red Bull Racing");
    });

    it("should retrieve and format averageScore correctly", () => {
      const driver = {
        driver: { entity_id: "driver-1" },
        actualDriver: { entity_id: "driver-1", name: "Alice" },
      } as any;

      const heats = [
        {
          heatNumber: 1,
          isCompleted: true,
          heatDrivers: [{ driver: { entity_id: "driver-1" }, lapCount: 10 }],
        },
        {
          heatNumber: 2,
          isCompleted: true,
          heatDrivers: [{ driver: { entity_id: "driver-1" }, lapCount: 12 }],
        },
      ];
      ctx.getHeats = () => heats;

      const val = RacedayFormatUtils.getPropertyValue(
        driver,
        "averageScore",
        {},
        "center-center",
        ctx,
      );
      expect(val).toBeCloseTo(11.0, 4);

      const formatted = RacedayFormatUtils.formatValue(
        "averageScore",
        val,
        driver,
        undefined,
        ctx,
      );
      expect(formatted).toBe("11.00");

      const emptyFormatted = RacedayFormatUtils.formatValue(
        "averageScore",
        undefined,
        { isEmpty: true } as any,
        undefined,
        ctx,
      );
      expect(emptyFormatted).toBe("--");
    });

    it("should format crashes and crashPenalty columns correctly", () => {
      const driver = {
        driver: { name: "Test Driver" },
        isEmpty: false,
        crashes: 3,
        penaltyLaps: 0,
        penaltyTime: 0,
      } as any;

      expect(
        RacedayFormatUtils.formatValue(
          "crashes",
          undefined,
          driver,
          undefined,
          ctx,
        ),
      ).toBe("3");

      // Empty driver
      expect(
        RacedayFormatUtils.formatValue(
          "crashes",
          undefined,
          { isEmpty: true } as any,
          undefined,
          ctx,
        ),
      ).toBe("--");

      // No penalties configured
      expect(
        RacedayFormatUtils.formatValue(
          "crashPenalty",
          undefined,
          driver,
          undefined,
          ctx,
        ),
      ).toBe("0");

      // Lap penalty only
      const driverLap = {
        driver: { name: "Test Driver" },
        isEmpty: false,
        crashes: 3,
        penaltyLaps: 4,
        penaltyTime: 0,
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "crashPenalty",
          undefined,
          driverLap,
          undefined,
          ctx,
        ),
      ).toBe("-4L");

      // Time penalty only
      const driverTime = {
        driver: { name: "Test Driver" },
        isEmpty: false,
        crashes: 3,
        penaltyLaps: 0,
        penaltyTime: 6.0,
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "crashPenalty",
          undefined,
          driverTime,
          undefined,
          ctx,
        ),
      ).toBe("-6.0s");

      // Both lap and time penalty
      const driverBoth = {
        driver: { name: "Test Driver" },
        isEmpty: false,
        crashes: 3,
        penaltyLaps: 3,
        penaltyTime: 7.5,
      } as any;
      expect(
        RacedayFormatUtils.formatValue(
          "crashPenalty",
          undefined,
          driverBoth,
          undefined,
          ctx,
        ),
      ).toBe("-3L / -7.5s");

      // Empty driver for crashPenalty
      expect(
        RacedayFormatUtils.formatValue(
          "crashPenalty",
          undefined,
          { isEmpty: true } as any,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue - seed (#1214)", () => {
    it("shows the seed without brackets", () => {
      const seededHd: any = {
        participant: { seed: 18, driver: { name: "Josh" } },
        driver: { name: "Josh" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "seed",
          undefined,
          seededHd,
          undefined,
          ctx,
        ),
      ).toBe("18");
    });

    it("still shows -- without a seed", () => {
      const noSeed: any = { participant: { driver: { name: "Ann" } } };
      expect(
        RacedayFormatUtils.formatValue(
          "seed",
          undefined,
          noSeed,
          undefined,
          ctx,
        ),
      ).toBe("--");
    });
  });

  describe("formatValue - stepUpStatus", () => {
    it("formats Active, Stepping up, Eliminated, and Pending using translation", () => {
      const mockCtx: any = {
        translate: (key: string) => {
          if (key === "RD_STEP_UP_STATUS_ACTIVE") return "Active";
          if (key === "RD_STEP_UP_STATUS_STEPPING_UP") return "Stepping up";
          if (key === "RD_STEP_UP_STATUS_ELIMINATED") return "Eliminated";
          if (key === "RD_STEP_UP_STATUS_PENDING") return "Pending";
          return key;
        },
      };

      const hdActive: any = {
        participant: { stepUpStatus: "Active", driver: { name: "Josh" } },
        driver: { name: "Josh" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "stepUpStatus",
          undefined,
          hdActive,
          undefined,
          mockCtx,
        ),
      ).toBe("Active");

      const hdSteppingUp: any = {
        participant: {
          stepUpStatus: "Stepping up",
          driver: { name: "Josh" },
        },
        driver: { name: "Josh" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "stepUpStatus",
          undefined,
          hdSteppingUp,
          undefined,
          mockCtx,
        ),
      ).toBe("Stepping up");

      const hdEliminated: any = {
        participant: {
          stepUpStatus: "Eliminated",
          driver: { name: "Josh" },
        },
        driver: { name: "Josh" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "stepUpStatus",
          undefined,
          hdEliminated,
          undefined,
          mockCtx,
        ),
      ).toBe("Eliminated");

      const hdPending: any = {
        participant: {
          stepUpStatus: "Pending",
          driver: { name: "Josh" },
        },
        driver: { name: "Josh" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "stepUpStatus",
          undefined,
          hdPending,
          undefined,
          mockCtx,
        ),
      ).toBe("Pending");
    });

    it("returns empty string for empty driver", () => {
      const emptyHd: any = {
        isEmptyLane: true,
        participant: { stepUpStatus: "Active" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "stepUpStatus",
          undefined,
          emptyHd,
          undefined,
          ctx,
        ),
      ).toBe("");
    });
  });

  describe("trackCalls and overallTrackCalls standalone vs per-driver scope", () => {
    it("extracts and formats heat and overall totals for standalone non-driver widgets even without a driver", () => {
      const standaloneHeatCtx: any = {
        ...ctx,
        getCurrentHeat: () => ({ trackCalls: 3 }),
        getRace: () => ({ total_track_calls: 7 }),
        laneViewWidgetSettings: { columnKey: "trackCalls" },
      };
      const standaloneOverallCtx: any = {
        ...ctx,
        getCurrentHeat: () => ({ trackCalls: 3 }),
        getRace: () => ({ total_track_calls: 7 }),
        laneViewWidgetSettings: { columnKey: "overallTrackCalls" },
      };

      expect(
        RacedayFormatUtils.getPropertyValue(
          undefined as any,
          "trackCalls",
          { columnKey: "trackCalls" },
          undefined,
          standaloneHeatCtx,
        ),
      ).toBe(3);
      expect(
        RacedayFormatUtils.getPropertyValue(
          undefined as any,
          "overallTrackCalls",
          { columnKey: "overallTrackCalls" },
          undefined,
          standaloneOverallCtx,
        ),
      ).toBe(7);

      expect(
        RacedayFormatUtils.formatValue(
          "trackCalls",
          3,
          undefined as any,
          undefined,
          standaloneHeatCtx,
        ),
      ).toBe("3");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTrackCalls",
          7,
          { isEmptyLane: true } as any,
          undefined,
          standaloneOverallCtx,
        ),
      ).toBe("7");
    });

    it("keeps per-driver behavior inside grids or when trackCallScope is driver", () => {
      const driverHd: any = {
        trackCalls: 2,
        participant: { trackCalls: 4 },
        driver: { name: "Mario" },
      };
      const gridCtx: any = {
        ...ctx,
        getCurrentHeat: () => ({ trackCalls: 9 }),
        getRace: () => ({ total_track_calls: 15 }),
        laneViewWidgetSettings: { gridId: "g1", columnKey: "trackCalls" },
      };
      const driverScopeCtx: any = {
        ...gridCtx,
        laneViewWidgetSettings: {
          columnKey: "overallTrackCalls",
          trackCallScope: "driver",
        },
      };

      expect(
        RacedayFormatUtils.formatValue(
          "trackCalls",
          undefined,
          driverHd,
          undefined,
          gridCtx,
        ),
      ).toBe("2");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTrackCalls",
          4,
          driverHd,
          undefined,
          driverScopeCtx,
        ),
      ).toBe("4");
    });

    it("defaults standalone trackCalls and overallTrackCalls to 0 when race/heat counts are missing", () => {
      const emptyHeatCtx: any = {
        ...ctx,
        getCurrentHeat: () => undefined,
        getRace: () => undefined,
        laneViewWidgetSettings: { columnKey: "trackCalls" },
      };
      const emptyOverallCtx: any = {
        ...emptyHeatCtx,
        laneViewWidgetSettings: { columnKey: "overallTrackCalls" },
      };
      expect(
        RacedayFormatUtils.formatValue(
          "trackCalls",
          undefined,
          undefined as any,
          undefined,
          emptyHeatCtx,
        ),
      ).toBe("0");
      expect(
        RacedayFormatUtils.formatValue(
          "overallTrackCalls",
          undefined,
          undefined as any,
          undefined,
          emptyOverallCtx,
        ),
      ).toBe("0");
    });

    it("formats minLapTimeIndicator using isMinLapTime and minLapTimeText", () => {
      const minLapHd: any = {
        isMinLapTime: true,
      };
      const minLapCtx: any = {
        ...ctx,
        laneViewWidgetSettings: {
          minLapTimeText: "TOO FAST",
        },
      };
      expect(
        RacedayFormatUtils.getPropertyValue(
          minLapHd,
          "minLapTimeIndicator",
          minLapCtx.laneViewWidgetSettings,
        ),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.formatValue(
          "minLapTimeIndicator",
          true,
          minLapHd,
          undefined,
          minLapCtx,
        ),
      ).toBe("TOO FAST");
      expect(
        RacedayFormatUtils.formatValue(
          "minLapTimeIndicator",
          false,
          { isMinLapTime: false } as any,
          undefined,
          minLapCtx,
        ),
      ).toBe("");
    });

    it("formats falseStartIndicator using isFalseStart and falseStartText", () => {
      const falseStartHd: any = {
        isFalseStart: true,
      };
      const falseStartCtx: any = {
        ...ctx,
        laneViewWidgetSettings: {
          falseStartText: "JUMPED START",
        },
      };
      expect(
        RacedayFormatUtils.getPropertyValue(
          falseStartHd,
          "falseStartIndicator",
          falseStartCtx.laneViewWidgetSettings,
        ),
      ).toBeTrue();
      expect(
        RacedayFormatUtils.formatValue(
          "falseStartIndicator",
          true,
          falseStartHd,
          undefined,
          falseStartCtx,
        ),
      ).toBe("JUMPED START");
      expect(
        RacedayFormatUtils.formatValue(
          "falseStartIndicator",
          false,
          { isFalseStart: false } as any,
          undefined,
          falseStartCtx,
        ),
      ).toBe("");
    });

    it("displays 0 instead of -- for lapCount and physicalLapCount after a false start without heat restart", () => {
      const hdFalseStartNoRestart: any = {
        actualDriver: { name: "Test Driver", entity_id: "driver-1" },
        reactionTime: 0,
        falseStarts: 1,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(
        RacedayFormatUtils.formatValue(
          "lapCount",
          0,
          hdFalseStartNoRestart,
          undefined,
          ctx,
        ),
      ).toBe("0.00");
      expect(
        RacedayFormatUtils.formatValue(
          "physicalLapCount",
          0,
          hdFalseStartNoRestart,
          undefined,
          ctx,
        ),
      ).toBe("0");
      expect(RacedayFormatUtils.hasHeatData(hdFalseStartNoRestart)).toBeTrue();
    });

    it("keeps -- for lapCount and physicalLapCount after a false start when heat restarts (reactionTime is -1)", () => {
      const hdFalseStartRestart: any = {
        actualDriver: { name: "Test Driver", entity_id: "driver-1" },
        reactionTime: -1,
        falseStarts: 1,
        lapTimes: [],
        userLaps: 0,
        autoCalculatedLaps: 0,
        penaltyLaps: 0,
        adjustedLapCount: 0,
      };
      expect(
        RacedayFormatUtils.formatValue(
          "lapCount",
          0,
          hdFalseStartRestart,
          undefined,
          ctx,
        ),
      ).toBe("--.--");
      expect(
        RacedayFormatUtils.formatValue(
          "physicalLapCount",
          0,
          hdFalseStartRestart,
          undefined,
          ctx,
        ),
      ).toBe("--");
      expect(RacedayFormatUtils.hasHeatData(hdFalseStartRestart)).toBeFalse();
    });
  });
});
