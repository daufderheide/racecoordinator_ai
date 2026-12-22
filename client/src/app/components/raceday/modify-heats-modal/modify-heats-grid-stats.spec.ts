import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";

import {
  HeatGridState,
  HeatGridStats,
  heatParticipants,
  laneBalance,
  participantKey,
  restPattern,
  sitsOut,
} from "./modify-heats-grid-stats";

function racer(id: string, name = id): RaceParticipant {
  return new RaceParticipant(
    id,
    new Driver("d_" + id, name, name),
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  );
}

function emptySeat(id: string): RaceParticipant {
  return new RaceParticipant(
    id,
    new Driver("EMPTY_" + id, "", ""),
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  );
}

function stepUp(id: string): RaceParticipant {
  const p = racer("STEP_UP_" + id);
  p.isStepUp = true;
  return p;
}

/** A heat with the given participants in lanes 0, 1, 2... (null = no seat). */
function heat(n: number, seats: (RaceParticipant | null)[]): Heat {
  const drivers = seats
    .map((p, lane) => (p ? new DriverHeatData(`h${n}l${lane}`, p, lane) : null))
    .filter((d): d is DriverHeatData => !!d);
  return new Heat("h" + n, n, drivers, [], false);
}

describe("modify-heats-grid-stats", () => {
  const a = racer("a");
  const b = racer("b");
  const c = racer("c");

  describe("participantKey", () => {
    it("uses the object id, then the team, then the driver", () => {
      expect(participantKey(a)).toBe("a");
      expect(
        participantKey({ team: { entity_id: "t1" }, driver: {} } as any),
      ).toBe("t1");
      expect(participantKey({ driver: { entity_id: "d1" } } as any)).toBe("d1");
    });

    it("is empty for nothing", () => {
      expect(participantKey(null)).toBe("");
      expect(participantKey(undefined)).toBe("");
      expect(participantKey({} as any)).toBe("");
    });
  });

  describe("heatParticipants", () => {
    it("leaves out empty seats and step-up placeholders", () => {
      const h = heat(1, [a, emptySeat("e"), stepUp("1"), b]);
      expect(heatParticipants(h)).toEqual([a, b]);
    });

    it("copes with a heat without drivers", () => {
      const h = heat(1, []);
      (h as any).heatDrivers = undefined;
      expect(heatParticipants(h)).toEqual([]);
    });
  });

  describe("sitsOut", () => {
    it("lists the racers that are not in the heat", () => {
      expect(sitsOut(heat(1, [a, null, c]), [a, b, c])).toEqual([b]);
    });

    it("counts a racer in an empty heat as sitting out", () => {
      expect(sitsOut(heat(1, []), [a, b])).toEqual([a, b]);
    });
  });

  describe("laneBalance", () => {
    it("counts each racer's heats per lane and computes levels and uneven count", () => {
      const heats = [heat(1, [a, b]), heat(2, [b, a]), heat(3, [a, null])];
      const { rows, even, uneven } = laneBalance(heats, [a, b], 2);
      expect(rows.map((r) => r.participant)).toEqual([a, b]);
      expect(rows[0].counts).toEqual([2, 1]);
      expect(rows[0].levels).toEqual(["ok", "low"]);
      expect(rows[0].even).toBeFalse();
      expect(rows[1].counts).toEqual([1, 1]);
      expect(rows[1].levels).toEqual(["ok", "ok"]);
      expect(rows[1].even).toBeTrue();
      expect(even).toBeFalse();
      expect(uneven).toBe(1);
    });

    it("marks counts above expected as high and below expected as low", () => {
      const heats = [
        heat(1, [a, null]),
        heat(2, [a, null]),
        heat(3, [a, null]),
        heat(4, [null, a]),
      ];
      const { rows, even, uneven } = laneBalance(heats, [a], 2);
      expect(rows[0].counts).toEqual([3, 1]);
      expect(rows[0].levels).toEqual(["high", "low"]);
      expect(rows[0].even).toBeFalse();
      expect(even).toBeFalse();
      expect(uneven).toBe(1);
    });

    it("is even when every racer runs every lane equally", () => {
      const heats = [heat(1, [a, b]), heat(2, [b, a])];
      const { rows, even, uneven } = laneBalance(heats, [a, b], 2);
      expect(rows.map((r) => r.counts)).toEqual([
        [1, 1],
        [1, 1],
      ]);
      expect(rows.map((r) => r.levels)).toEqual([
        ["ok", "ok"],
        ["ok", "ok"],
      ]);
      expect(even).toBeTrue();
      expect(uneven).toBe(0);
    });

    it("ignores lanes outside the track", () => {
      const h = new Heat("h1", 1, [
        new DriverHeatData("in", a, 0),
        new DriverHeatData("far", b, 5),
        new DriverHeatData("neg", c, -1),
      ]);
      const { rows } = laneBalance([h], [a, b, c], 2);
      expect(rows.map((r) => r.counts)).toEqual([
        [1, 0],
        [0, 0],
        [0, 0],
      ]);
    });

    it("is not even when there is nothing to count", () => {
      expect(laneBalance([], [], 2)).toEqual({
        rows: [],
        even: false,
        uneven: 0,
      });
      expect(laneBalance([heat(1, [a])], [a], 0).even).toBeFalse();
    });
  });

  describe("restPattern", () => {
    it("marks for each racer the heats they race and computes longestWait", () => {
      const heats = [
        heat(1, [a, b]),
        heat(2, [b, c]),
        heat(3, [c, b]),
        heat(4, [c, a]),
      ];
      expect(restPattern(heats, [a, b, c])).toEqual([
        { participant: a, races: [true, false, false, true], longestWait: 2 },
        { participant: b, races: [true, true, true, false], longestWait: 0 },
        { participant: c, races: [false, true, true, true], longestWait: 0 },
      ]);
    });

    it("does not count a step-up placeholder as racing", () => {
      const s = stepUp("1");
      expect(restPattern([heat(1, [s, a])], [s, a])).toEqual([
        { participant: s, races: [false], longestWait: 0 },
        { participant: a, races: [true], longestWait: 0 },
      ]);
    });
  });

  describe("HeatGridStats", () => {
    let state: HeatGridState;
    let stats: HeatGridStats;

    beforeEach(() => {
      state = {
        heats: [heat(1, [a, b]), heat(2, [c, a])],
        participants: [a, emptySeat("e"), b, stepUp("1"), c],
        lanes: 2,
      };
      stats = new HeatGridStats(() => state);
    });

    it("leaves empty seats and step-ups out of the racers", () => {
      expect(stats.racers()).toEqual([a, b, c]);
    });

    it("lists who sits out a heat", () => {
      expect(stats.sitsOut(state.heats[0])).toEqual([c]);
      expect(stats.sitsOut(state.heats[1])).toEqual([b]);
    });

    it("works out the lane balance of the racers", () => {
      const { rows, even } = stats.balance();
      expect(rows.map((r) => r.counts)).toEqual([
        [1, 1],
        [0, 1],
        [1, 0],
      ]);
      expect(even).toBeFalse();
    });

    it("works out the rest pattern of the racers", () => {
      expect(stats.rest().map((r) => r.races)).toEqual([
        [true, true],
        [true, false],
        [false, true],
      ]);
    });

    it("reads the state again each time", () => {
      state = { heats: [heat(1, [b, a])], participants: [a, b], lanes: 2 };
      expect(stats.racers()).toEqual([a, b]);
      expect(stats.balance().rows.map((r) => r.counts)).toEqual([
        [0, 1],
        [1, 0],
      ]);
    });
  });
});
