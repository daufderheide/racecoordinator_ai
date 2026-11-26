import { TechFlagOptions } from "@app/models/tech_flag_options";
import { RaceState } from "@app/proto/antigravity";

import {
  isTechFlagProperty,
  laneTechFlagTitle,
  resolveLaneTechFlags,
} from "./raceday-lane-column-tech-flag.helper";

describe("raceday-lane-column-tech-flag.helper (#1262)", () => {
  const participant = (objectId: string, rank: number, laps: number) =>
    ({
      objectId,
      rank,
      totalLaps: laps,
      totalTime: 300,
      averageLapTime: 300 / laps,
      bestLapTime: 9.5,
      driver: { entity_id: "d-" + objectId },
    }) as any;
  const participants = [participant("a", 1, 33), participant("b", 2, 30)];
  const parent = (raceState: RaceState, enabled = true) => ({
    raceState,
    participants,
    race: { tech_flag_options: new TechFlagOptions({ enabled }) },
  });
  const driver = { participant: participants[0] } as any;

  it("knows the property, also with a suffix", () => {
    expect(isTechFlagProperty("techFlag")).toBeTrue();
    expect(isTechFlagProperty("techFlag_2")).toBeTrue();
    expect(isTechFlagProperty("flag")).toBeFalse();
    expect(isTechFlagProperty(undefined)).toBeFalse();
  });

  it("shows the flags only once the heat or race is over", () => {
    expect(resolveLaneTechFlags(parent(RaceState.RACING), driver)).toEqual([]);
    expect(resolveLaneTechFlags(parent(RaceState.NOT_STARTED), driver)).toEqual(
      [],
    );
    const over = resolveLaneTechFlags(parent(RaceState.HEAT_OVER), driver);
    expect(over.map((f) => f.rule)).toContain("lap_ahead");
    expect(
      resolveLaneTechFlags(parent(RaceState.RACE_OVER), driver).length,
    ).toBeGreaterThan(0);
  });

  it("shows nothing when the flags are off, or without a racer", () => {
    expect(
      resolveLaneTechFlags(parent(RaceState.HEAT_OVER, false), driver),
    ).toEqual([]);
    expect(resolveLaneTechFlags(parent(RaceState.HEAT_OVER), null)).toEqual([]);
    expect(
      resolveLaneTechFlags(parent(RaceState.HEAT_OVER), {
        participant: participants[1],
      } as any),
    ).toEqual([]);
  });

  it("builds the tooltip, or a label for the editor preview", () => {
    const t = (k: string) => k;
    expect(laneTechFlagTitle([], t)).toBe("RR_TECH_FLAG_BADGE");
    const flags = resolveLaneTechFlags(parent(RaceState.HEAT_OVER), driver);
    expect(laneTechFlagTitle(flags, t)).toContain("RR_TECH_FLAG_TITLE");
  });
});
