import { Driver } from "@app/models/driver";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { RaceParticipant } from "@app/race/race_participant";

import {
  getDefaultLastLapComparison,
  isHeatLastLapTimeIndicatorProperty,
  isLastLapTimeIndicatorProperty,
  isOverallLastLapTimeIndicatorProperty,
  resolveLastLapIndicatorConfig,
  resolveLastLapIndicatorResult,
} from "./raceday-last-lap-indicator.helper";

function createTestDriverHeatData(
  laps: number[],
  opts: {
    avg?: number;
    median?: number;
    best?: number;
    laneIndex?: number;
    participantLastLap?: number;
    participantPrevLap?: number;
    participantPrevBest?: number;
    participantAvg?: number;
    participantMedian?: number;
    participantBest?: number;
  } = {},
): DriverHeatData {
  const driver = new Driver("Alice", "Al", "d1", "d1");
  const participant = new RaceParticipant(
    "p1",
    driver,
    1,
    laps.length,
    laps.reduce((a, b) => a + b, 0),
    opts.participantBest ?? (laps.length > 0 ? Math.min(...laps) : 0),
    opts.participantAvg ?? 0,
    opts.participantMedian ?? 0,
    0,
    1,
    100,
    0,
    0,
    undefined,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    laps.length,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    false,
    undefined,
    1,
    0,
    1,
    false,
    0,
    "",
    opts.participantLastLap ?? (laps.length > 0 ? laps[laps.length - 1] : 0),
    opts.participantPrevLap ?? (laps.length >= 2 ? laps[laps.length - 2] : 0),
    opts.participantPrevBest ?? 0,
  );
  const hd = new DriverHeatData(
    "hd1",
    participant as any,
    opts.laneIndex ?? 0,
    driver,
  );
  const avg =
    opts.avg ??
    (laps.length > 0 ? laps.reduce((a, b) => a + b, 0) / laps.length : 0);
  const median = opts.median ?? avg;
  const best = opts.best ?? (laps.length > 0 ? Math.min(...laps) : 0);
  laps.forEach((lapTime, i) => {
    hd.addLapTime(i + 1, lapTime, avg, median, best, i + 1);
  });
  return hd;
}

describe("raceday-last-lap-indicator.helper", () => {
  it("identifies heat and overall last lap indicator properties", () => {
    expect(isHeatLastLapTimeIndicatorProperty("lastLapTimeIndicator")).toBe(
      true,
    );
    expect(isHeatLastLapTimeIndicatorProperty("last-lap-time-indicator")).toBe(
      true,
    );
    expect(
      isHeatLastLapTimeIndicatorProperty("overallLastLapTimeIndicator"),
    ).toBe(false);

    expect(
      isOverallLastLapTimeIndicatorProperty("overallLastLapTimeIndicator"),
    ).toBe(true);
    expect(
      isOverallLastLapTimeIndicatorProperty("overall-last-lap-time-indicator"),
    ).toBe(true);
    expect(isOverallLastLapTimeIndicatorProperty("lastLapTimeIndicator")).toBe(
      false,
    );

    expect(isLastLapTimeIndicatorProperty("lastLapTimeIndicator_1")).toBe(true);
    expect(
      isLastLapTimeIndicatorProperty("overallLastLapTimeIndicator_2"),
    ).toBe(true);
    expect(isLastLapTimeIndicatorProperty("lastLapTime")).toBe(false);
    expect(isLastLapTimeIndicatorProperty(undefined)).toBe(false);
  });

  it("picks sensible defaults for heat vs overall", () => {
    expect(getDefaultLastLapComparison("lastLapTimeIndicator")).toBe(
      "personal_avg",
    );
    expect(getDefaultLastLapComparison("overallLastLapTimeIndicator")).toBe(
      "overall_personal_avg",
    );
    expect(getDefaultLastLapComparison("lastLapTimeIndicator", true)).toBe(
      "overall_personal_avg",
    );
  });

  it("compares last lap against heat personal avg, median, and previous lap", () => {
    const hdFaster = createTestDriverHeatData([5.4, 5.2, 4.9], {
      avg: 5.167,
      median: 5.2,
      best: 4.9,
    });

    const avgBetter = resolveLastLapIndicatorResult(
      "lastLapTimeIndicator",
      hdFaster,
      {},
      { lastLapComparison: "personal_avg" },
    );
    expect(avgBetter.state).toBe("better");

    const medianBetter = resolveLastLapIndicatorResult(
      "lastLapTimeIndicator",
      hdFaster,
      {},
      { lastLapComparison: "personal_median" },
    );
    expect(medianBetter.state).toBe("better");

    const prevBetter = resolveLastLapIndicatorResult(
      "lastLapTimeIndicator",
      hdFaster,
      {},
      { lastLapComparison: "previous_lap" },
    );
    expect(prevBetter.state).toBe("better");

    const hdSlower = createTestDriverHeatData([5.0, 5.1, 5.4], {
      avg: 5.167,
      median: 5.1,
      best: 5.0,
    });

    const avgWorse = resolveLastLapIndicatorResult(
      "lastLapTimeIndicator",
      hdSlower,
      {},
      { lastLapComparison: "personal_avg" },
    );
    expect(avgWorse.state).toBe("worse");

    const prevWorse = resolveLastLapIndicatorResult(
      "lastLapTimeIndicator",
      hdSlower,
      {},
      { lastLapComparison: "previous_lap" },
    );
    expect(prevWorse.state).toBe("worse");
  });

  it("handles personal_best cleanly when last lap sets a new best or is slower", () => {
    const hdNewBest = createTestDriverHeatData([5.4, 5.2, 4.9], {
      best: 4.9,
    });
    expect(
      resolveLastLapIndicatorResult(
        "lastLapTimeIndicator",
        hdNewBest,
        {},
        { lastLapComparison: "personal_best" },
      ).state,
    ).toBe("better");

    const hdSlowerThanBest = createTestDriverHeatData([4.9, 5.2, 5.3], {
      best: 4.9,
    });
    expect(
      resolveLastLapIndicatorResult(
        "lastLapTimeIndicator",
        hdSlowerThanBest,
        {},
        { lastLapComparison: "personal_best" },
      ).state,
    ).toBe("worse");

    const hdSingleLap = createTestDriverHeatData([5.2], { best: 5.2 });
    expect(
      resolveLastLapIndicatorResult(
        "lastLapTimeIndicator",
        hdSingleLap,
        {},
        { lastLapComparison: "personal_best" },
      ).state,
    ).toBe("none");
  });

  it("handles leader, record, and custom benchmarks", () => {
    const hd = createTestDriverHeatData([5.1, 5.0], {
      avg: 5.05,
      median: 5.05,
      best: 5.0,
      laneIndex: 1,
    });
    const parent = {
      heatLeaderLastTime: 4.8,
      heatLeaderAvgTime: 4.9,
      heatLeaderMedianTime: 4.92,
      heatLeaderBestTime: 4.75,
      overallLeaderLastTime: 4.85,
      overallLeaderAvgTime: 5.1,
      overallLeaderMedianTime: 5.08,
      overallLeaderBestTime: 4.7,
      raceRecordLapTime: 4.6,
      getLaneRecordEntry: () => ({ value: 4.65 }),
      getBestRaceLapEntry: () => ({ value: 4.72 }),
    };

    expect(
      resolveLastLapIndicatorResult("lastLapTimeIndicator", hd, parent, {
        lastLapComparison: "heat_leader_last",
      }).state,
    ).toBe("worse");
    expect(
      resolveLastLapIndicatorResult("lastLapTimeIndicator", hd, parent, {
        lastLapComparison: "overall_leader_avg",
      }).state,
    ).toBe("better");
    expect(
      resolveLastLapIndicatorResult("lastLapTimeIndicator", hd, parent, {
        lastLapComparison: "lane_record",
      }).state,
    ).toBe("worse");
    expect(
      resolveLastLapIndicatorResult("lastLapTimeIndicator", hd, parent, {
        lastLapComparison: "custom",
        lastLapCustomTime: 5.2,
      }).state,
    ).toBe("better");
    expect(
      resolveLastLapIndicatorResult("lastLapTimeIndicator", hd, parent, {
        lastLapComparison: "custom",
        lastLapCustomTime: 4.9,
      }).state,
    ).toBe("worse");
  });

  it("supports overallLastLapTimeIndicator for drivers not in the active heat", () => {
    const hdSynthetic = createTestDriverHeatData([], {
      laneIndex: -1,
      participantLastLap: 4.9,
      participantPrevLap: 5.2,
      participantPrevBest: 5.1,
      participantAvg: 5.15,
      participantMedian: 5.1,
      participantBest: 4.9,
    });

    expect(
      resolveLastLapIndicatorResult(
        "overallLastLapTimeIndicator",
        hdSynthetic,
        {},
        { lastLapComparison: "overall_personal_avg" },
      ).state,
    ).toBe("better");

    expect(
      resolveLastLapIndicatorResult(
        "overallLastLapTimeIndicator",
        hdSynthetic,
        {},
        { lastLapComparison: "previous_lap" },
      ).state,
    ).toBe("better");

    expect(
      resolveLastLapIndicatorResult(
        "overallLastLapTimeIndicator",
        hdSynthetic,
        {},
        { lastLapComparison: "overall_personal_best" },
      ).state,
    ).toBe("better");
  });

  it("resolves inset config and lane-view per-column config independently", () => {
    const settings = {
      lastLapComparison: "personal_avg",
      insetsConfig: {
        "top-right": {
          lastLapComparison: "custom",
          lastLapCustomTime: 4.5,
          lastLapArrowDirection: "down_better",
        },
      },
      columnLastLapComparison: {
        lastLapTimeIndicator: "heat_leader_best",
      },
    };

    const insetCfg = resolveLastLapIndicatorConfig(
      "lastLapTimeIndicator",
      settings,
      {},
      "top-right",
    );
    expect(insetCfg.comparison).toBe("custom");
    expect(insetCfg.customTime).toBe(4.5);
    expect(insetCfg.arrowDirection).toBe("down_better");

    const lvCfg = resolveLastLapIndicatorConfig(
      "lastLapTimeIndicator",
      { columnLastLapComparison: { lastLapTimeIndicator: "heat_leader_best" } },
      {},
    );
    expect(lvCfg.comparison).toBe("heat_leader_best");
  });

  it("returns none when no data in live mode, and alternates in UI editor mode", () => {
    expect(
      resolveLastLapIndicatorResult(
        "lastLapTimeIndicator",
        null,
        {},
        {},
        undefined,
        false,
        0,
      ).state,
    ).toBe("none");
    expect(
      resolveLastLapIndicatorResult(
        "lastLapTimeIndicator",
        null,
        {},
        {},
        undefined,
        true,
        0,
      ).state,
    ).toBe("better");
    expect(
      resolveLastLapIndicatorResult(
        "lastLapTimeIndicator",
        null,
        {},
        {},
        undefined,
        true,
        1,
      ).state,
    ).toBe("worse");
  });
});
