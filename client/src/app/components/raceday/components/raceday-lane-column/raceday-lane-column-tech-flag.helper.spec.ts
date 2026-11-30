import { TechFlag } from "@app/utils/tech-flags.utils";

import {
  isTechFlagProperty,
  laneTechFlagTitle,
  resolveLaneTechFlags,
} from "./raceday-lane-column-tech-flag.helper";

describe("raceday-lane-column-tech-flag.helper (#1262)", () => {
  const lapAhead: TechFlag = {
    rule: "lap_ahead",
    value: 10,
    unit: "percent",
    laps: 3,
    other: 2,
  };
  const participant = (objectId: string, techFlags: TechFlag[] = []) =>
    ({
      objectId,
      driver: { entity_id: "d-" + objectId },
      techFlags,
    }) as any;
  // The server sends the flags with the standings, only once they may show.
  const participants = [participant("a", [lapAhead]), participant("b")];
  const parent = { participants };

  it("knows the property, also with a suffix", () => {
    expect(isTechFlagProperty("techFlag")).toBeTrue();
    expect(isTechFlagProperty("techFlag_2")).toBeTrue();
    expect(isTechFlagProperty("flag")).toBeFalse();
    expect(isTechFlagProperty(undefined)).toBeFalse();
  });

  it("shows the flags the server sent for the lane's racer", () => {
    expect(
      resolveLaneTechFlags(parent, { participant: participants[0] } as any),
    ).toEqual([lapAhead]);
    expect(
      resolveLaneTechFlags(parent, { participant: participants[1] } as any),
    ).toEqual([]);
  });

  it("finds them in the standings for a racer from a heat", () => {
    // A heat's racer by driver id, without the standings' flags on it.
    const fromHeat = { driver: { entity_id: "d-a" } };
    expect(
      resolveLaneTechFlags(parent, { participant: fromHeat } as any),
    ).toEqual([lapAhead]);
  });

  it("shows nothing without a racer or a race screen", () => {
    expect(resolveLaneTechFlags(parent, null)).toEqual([]);
    expect(
      resolveLaneTechFlags(null, { participant: participants[0] } as any),
    ).toEqual([]);
  });

  it("builds the tooltip, or a label for the editor preview", () => {
    const t = (k: string) => k;
    expect(laneTechFlagTitle([], t)).toBe("RR_TECH_FLAG_BADGE");
    expect(laneTechFlagTitle([lapAhead], t)).toContain("RR_TECH_FLAG_TITLE");
  });
});
