import { HeatRanking } from "@app/models/heat_scoring";

import {
  resolveLaneColumnOverallLaneScores,
  resolveLaneColumnRankNumber,
} from "./raceday-lane-column-format.helper";

describe("RacedayLaneColumnFormatHelper", () => {
  it("resolves driver rank number from participant, heat data, or overall fallback", () => {
    expect(
      resolveLaneColumnRankNumber({ participant: { rank: 2 } }, 0, true),
    ).toBe(2);
    expect(resolveLaneColumnRankNumber({ rank: 3 }, 0, false)).toBe(3);
    expect(resolveLaneColumnRankNumber({}, 1, true)).toBe(2);
    expect(resolveLaneColumnRankNumber({}, 1, false)).toBe(0);
    // rankHeat ignores participant overall rank and resolves heat rank / formattedValue
    expect(
      resolveLaneColumnRankNumber(
        { objectId: "hd1", participant: { rank: 1 } },
        0,
        false,
        "rankHeat",
        { driverRankings: new Map([["hd1", 3]]) },
        "3",
      ),
    ).toBe(3);
    expect(
      resolveLaneColumnRankNumber(
        { objectId: "hd2", participant: { rank: 1 } },
        0,
        false,
        "rankHeat",
        {},
        "4",
      ),
    ).toBe(4);
  });

  it("computes per-lane overall score pills dynamically across all heats for a track", () => {
    const aliceDriver = { entity_id: "d1", nickname: "Alice" };
    const parent: any = {
      track: {
        lanes: [
          { background_color: "#ef4444", foreground_color: "#ffffff" },
          { background_color: "#3b82f6", foreground_color: "#ffffff" },
          { background_color: "#10b981", foreground_color: "#ffffff" },
        ],
      },
      race: {
        heat_scoring: { heatRanking: HeatRanking.HR_LAP_COUNT },
      },
      heats: [
        {
          objectId: "h1",
          heatDrivers: [
            {
              laneIndex: 0,
              lapCount: 3,
              bestLapTime: 4.5,
              totalTime: 14.0,
              participant: { driver: aliceDriver },
            },
          ],
        },
        {
          objectId: "h2",
          heatDrivers: [
            {
              laneIndex: 2,
              lapCount: 4,
              bestLapTime: 4.1,
              totalTime: 17.2,
              participant: { driver: aliceDriver },
            },
          ],
        },
      ],
    };

    const items = resolveLaneColumnOverallLaneScores(
      { participant: { driver: aliceDriver } },
      parent,
      0,
    );

    expect(items.length).toBe(3);
    expect(items[0].laneNumber).toBe(1);
    expect(items[0].bgColor).toBe("#ef4444");
    expect(items[0].scoreText).toBe("3.00");
    expect(items[1].scoreText).toBe("--.--");
    expect(items[2].scoreText).toBe("4.00");
  });
});
