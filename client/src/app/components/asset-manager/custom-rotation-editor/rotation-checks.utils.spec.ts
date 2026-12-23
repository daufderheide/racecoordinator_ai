import { ICustomRotation, ITrackModel } from "@app/proto/antigravity";

import {
  computeRotationChecks,
  driverHeatCounts,
  FALLBACK_LANE_COLOR,
  fieldSizeRows,
  laneBalance,
  restStrips,
  ROTATION_GROUP_COLORS,
  RotationChecksCache,
  rotationGroupColor,
  selectRotationDriverCount,
  trackLaneColors,
} from "./rotation-checks.utils";

function rotation(numDrivers: number, ...rows: number[][]): ICustomRotation {
  return {
    numDrivers,
    heats: rows.map((driverIndices) => ({ driverIndices })),
  };
}

const ROUND_ROBIN_4 = rotation(
  4,
  [1, 2, 3, 4],
  [2, 3, 4, 1],
  [3, 4, 1, 2],
  [4, 1, 2, 3],
);

describe("rotation-checks.utils", () => {
  describe("laneBalance", () => {
    it("is even when every driver runs each lane once", () => {
      const result = laneBalance(ROUND_ROBIN_4, 4);
      expect(result.uneven).toBe(0);
      expect(result.rows.length).toBe(4);
      result.rows.forEach((r) => {
        expect(r.counts).toEqual([1, 1, 1, 1]);
        expect(r.levels).toEqual(["ok", "ok", "ok", "ok"]);
        expect(r.even).toBeTrue();
      });
    });

    it("marks missing lanes low and repeated lanes high", () => {
      const rot = rotation(2, [1, 2], [1, 2]);
      const result = laneBalance(rot, 2);
      expect(result.uneven).toBe(2);
      expect(result.rows[0].counts).toEqual([2, 0]);
      expect(result.rows[0].levels).toEqual(["high", "low"]);
      expect(result.rows[1].counts).toEqual([0, 2]);
      expect(result.rows[1].levels).toEqual(["low", "high"]);
    });

    it("counts only drivers 1..numDrivers and ignores step-ups and empty lanes", () => {
      const rot = rotation(2, [1, -1, 0], [2, 1, 7]);
      const result = laneBalance(rot, 3);
      expect(result.rows.map((r) => r.driver)).toEqual([1, 2]);
      expect(result.rows[0].counts).toEqual([1, 1, 0]);
      expect(result.rows[1].counts).toEqual([1, 0, 0]);
    });

    it("treats a driver who never races as uneven", () => {
      const result = laneBalance(rotation(3, [1, 2], [2, 1]), 2);
      expect(result.rows[2].even).toBeFalse();
      expect(result.rows[2].levels).toEqual(["low", "low"]);
      expect(result.uneven).toBe(1);
    });

    it("is even when every driver runs each lane twice", () => {
      const rot = rotation(2, [1, 2], [2, 1], [1, 2], [2, 1]);
      const result = laneBalance(rot, 2);
      expect(result.uneven).toBe(0);
      expect(result.rows[0].levels).toEqual(["ok", "ok"]);
    });
  });

  describe("restStrips", () => {
    it("shows the heats raced and the longest rest between races", () => {
      const rot = rotation(3, [1, 2], [3, 1], [2, 3], [1, 2], [0, 0], [0, 3]);
      const [d1, d2, d3] = restStrips(rot);
      expect(d1.runs).toEqual([true, true, false, true, false, false]);
      expect(d1.longestWait).toBe(1);
      expect(d2.runs).toEqual([true, false, true, true, false, false]);
      expect(d2.longestWait).toBe(1);
      expect(d3.longestWait).toBe(2);
    });

    it("has no wait for a driver who races once or never", () => {
      const strips = restStrips(rotation(2, [1, 0], [0, 0]));
      expect(strips[0].longestWait).toBe(0);
      expect(strips[1].runs).toEqual([false, false]);
      expect(strips[1].longestWait).toBe(0);
    });
  });

  describe("driverHeatCounts", () => {
    it("counts the heats each driver races", () => {
      expect(driverHeatCounts(rotation(3, [1, 2], [1, 3], [1, -1]))).toEqual([
        3, 1, 1,
      ]);
      expect(driverHeatCounts({ numDrivers: 2 })).toEqual([0, 0]);
    });
  });

  describe("selectRotationDriverCount (help: Rotation Selection Algorithm)", () => {
    const counts = [4, 6, 8];

    it("tier 1: picks the exact match", () => {
      expect(selectRotationDriverCount(counts, 4)).toBe(4);
      expect(selectRotationDriverCount(counts, 6)).toBe(6);
    });

    it("tier 2: picks the smallest rotation above", () => {
      expect(selectRotationDriverCount(counts, 2)).toBe(4);
      expect(selectRotationDriverCount(counts, 5)).toBe(6);
      expect(selectRotationDriverCount(counts, 7)).toBe(8);
    });

    it("tier 3: picks the largest rotation below when none is above", () => {
      expect(selectRotationDriverCount(counts, 9)).toBe(8);
      expect(selectRotationDriverCount(counts, 12)).toBe(8);
    });

    it("returns null for an empty set", () => {
      expect(selectRotationDriverCount([], 4)).toBeNull();
      expect(selectRotationDriverCount([0], 4)).toBeNull();
    });
  });

  describe("fieldSizeRows", () => {
    it("lists 2 to the largest rotation + 2 with the kind of fit", () => {
      const rows = fieldSizeRows([8, 4, 6]);
      expect(rows.map((r) => r.drivers)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(rows[0]).toEqual({
        drivers: 2,
        rotation: 4,
        kind: "above",
        diff: 2,
      });
      expect(rows[2]).toEqual({
        drivers: 4,
        rotation: 4,
        kind: "exact",
        diff: 0,
      });
      expect(rows[3]).toEqual({
        drivers: 5,
        rotation: 6,
        kind: "above",
        diff: 1,
      });
      expect(rows[7]).toEqual({
        drivers: 9,
        rotation: 8,
        kind: "below",
        diff: 1,
      });
      expect(rows[8]).toEqual({
        drivers: 10,
        rotation: 8,
        kind: "below",
        diff: 2,
      });
    });

    it("is empty without rotations", () => {
      expect(fieldSizeRows([])).toEqual([]);
    });
  });

  describe("colours", () => {
    it("takes lane colours from the track and falls back to neutral", () => {
      const track = {
        lanes: [
          { backgroundColor: "#ef4444", foregroundColor: "#fff" },
          { background_color: "#e5e7eb" },
        ],
      } as unknown as ITrackModel;
      expect(trackLaneColors(track, 3)).toEqual([
        { bg: "#ef4444", fg: "#fff" },
        { bg: "#e5e7eb", fg: "#0b1222" },
        FALLBACK_LANE_COLOR,
      ]);
      expect(trackLaneColors(undefined, 1)).toEqual([FALLBACK_LANE_COLOR]);
    });

    it("cycles the group colours", () => {
      expect(rotationGroupColor(0)).toBe(ROTATION_GROUP_COLORS[0]);
      expect(rotationGroupColor(null)).toBe(ROTATION_GROUP_COLORS[0]);
      expect(rotationGroupColor(ROTATION_GROUP_COLORS.length + 1)).toBe(
        ROTATION_GROUP_COLORS[1],
      );
    });
  });

  describe("RotationChecksCache", () => {
    it("recomputes only when the rotation changes", () => {
      const cache = new RotationChecksCache();
      const rot = rotation(2, [1, 2], [2, 1]);
      const first = cache.checksFor(rot, 2);
      expect(cache.checksFor(rot, 2)).toBe(first);
      expect(first).toEqual(computeRotationChecks(rot, 2));
      rot.heats![0].driverIndices = [1, 0];
      const second = cache.checksFor(rot, 2);
      expect(second).not.toBe(first);
      expect(second.heatCounts).toEqual([2, 1]);
    });

    it("recomputes field sizes only when the driver counts change", () => {
      const cache = new RotationChecksCache();
      const rots = [{ numDrivers: 4 }, { numDrivers: 6 }];
      const first = cache.fieldSizes(rots);
      expect(cache.fieldSizes(rots)).toBe(first);
      rots[1].numDrivers = 5;
      expect(cache.fieldSizes(rots)).not.toBe(first);
    });
  });
});
