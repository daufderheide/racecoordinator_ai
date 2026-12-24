import { ICustomRotation, ITrackModel } from "@app/proto/antigravity";

import { getRotationSignature } from "./rotation-export.utils";

/** How a driver's count in one lane compares with what an even spread needs. */
export type LaneBalanceLevel = "low" | "ok" | "high";

export interface LaneBalanceRow {
  driver: number;
  counts: number[];
  levels: LaneBalanceLevel[];
  even: boolean;
}

export interface LaneBalance {
  rows: LaneBalanceRow[];
  /** Drivers whose lane counts are not all the same (or who never race). */
  uneven: number;
}

export interface RestStrip {
  driver: number;
  /** One entry per heat: true when the driver races in it. */
  runs: boolean[];
  /** Most heats in a row sat out between two of the driver's races. */
  longestWait: number;
}

export type FieldSizeKind = "exact" | "above" | "below";

export interface FieldSizeRow {
  drivers: number;
  rotation: number;
  kind: FieldSizeKind;
  /** Empty lanes ("above") or drivers sitting out ("below"); 0 for exact. */
  diff: number;
}

export interface LaneColor {
  bg: string;
  fg: string;
}

export interface RotationChecks {
  balance: LaneBalance;
  rest: RestStrip[];
  /** Index d-1: the number of heats driver d races. */
  heatCounts: number[];
}

/** Neutral lane colours for a lane the track does not colour. */
export const FALLBACK_LANE_COLOR: LaneColor = { bg: "#334155", fg: "#e2e8f0" };

/** Colour bar of each heat group (group 0 is the first). */
export const ROTATION_GROUP_COLORS: readonly string[] = [
  "#38bdf8",
  "#f472b6",
  "#a3e635",
  "#f59e0b",
  "#a855f7",
  "#22d3ee",
  "#fb7185",
  "#facc15",
];

export function rotationGroupColor(group: number | null | undefined): string {
  const g = Math.max(0, group || 0);
  return ROTATION_GROUP_COLORS[g % ROTATION_GROUP_COLORS.length];
}

/** The track's lane colours, one per lane; missing lanes get a neutral colour. */
export function trackLaneColors(
  track: ITrackModel | undefined,
  numLanes: number,
): LaneColor[] {
  return Array.from({ length: Math.max(0, numLanes) }, (_, i) => {
    const lane: any = track?.lanes?.[i];
    const bg = lane?.background_color || lane?.backgroundColor;
    const fg = lane?.foreground_color || lane?.foregroundColor;
    return bg ? { bg, fg: fg || "#0b1222" } : { ...FALLBACK_LANE_COLOR };
  });
}

/** Driver x lane race counts of a rotation's drivers 1..numDrivers. */
export function laneBalance(
  rotation: ICustomRotation,
  numLanes: number,
): LaneBalance {
  const n = rotation.numDrivers || 0;
  const rows: LaneBalanceRow[] = [];
  for (let d = 1; d <= n; d++) {
    const counts = new Array(Math.max(0, numLanes)).fill(0);
    (rotation.heats || []).forEach((h) =>
      (h.driverIndices || []).forEach((v, li) => {
        if (v === d && li < numLanes) counts[li]++;
      }),
    );
    const total = counts.reduce((a, b) => a + b, 0);
    const expected = Math.max(1, Math.round(total / Math.max(1, numLanes)));
    const even =
      counts.length > 0 &&
      counts[0] > 0 &&
      counts.every((c) => c === counts[0]);
    const levels = counts.map(
      (c): LaneBalanceLevel =>
        c < expected ? "low" : c > expected ? "high" : "ok",
    );
    rows.push({ driver: d, counts, levels, even });
  }
  return { rows, uneven: rows.filter((r) => !r.even).length };
}

/** For each driver 1..numDrivers, the heats raced and the longest rest between races. */
export function restStrips(rotation: ICustomRotation): RestStrip[] {
  const n = rotation.numDrivers || 0;
  const heats = rotation.heats || [];
  const strips: RestStrip[] = [];
  for (let d = 1; d <= n; d++) {
    const runs = heats.map((h) => (h.driverIndices || []).includes(d));
    let longestWait = 0;
    let last = -1;
    runs.forEach((raced, i) => {
      if (!raced) return;
      if (last >= 0) longestWait = Math.max(longestWait, i - last - 1);
      last = i;
    });
    strips.push({ driver: d, runs, longestWait });
  }
  return strips;
}

/** Index d-1: how many heats driver d races in. */
export function driverHeatCounts(rotation: ICustomRotation): number[] {
  const n = rotation.numDrivers || 0;
  const counts = new Array(n).fill(0);
  (rotation.heats || []).forEach((h) => {
    new Set(h.driverIndices || []).forEach((v) => {
      if (v > 0 && v <= n) counts[v - 1]++;
    });
  });
  return counts;
}

/**
 * The rotation a race picks for `driverCount` drivers (help: "Rotation Selection
 * Algorithm"): an exact match, else the closest larger rotation, else the closest
 * smaller one. Returns null when the set has no rotations.
 */
export function selectRotationDriverCount(
  rotationDriverCounts: number[],
  driverCount: number,
): number | null {
  const counts = rotationDriverCounts.filter((c) => c > 0);
  if (counts.includes(driverCount)) return driverCount;
  const above = counts.filter((c) => c > driverCount);
  if (above.length) return Math.min(...above);
  const below = counts.filter((c) => c < driverCount);
  return below.length ? Math.max(...below) : null;
}

/** Which rotation each field size from 2 to the largest rotation + 2 uses. */
export function fieldSizeRows(rotationDriverCounts: number[]): FieldSizeRow[] {
  const counts = rotationDriverCounts.filter((c) => c > 0);
  if (!counts.length) return [];
  const max = Math.max(...counts);
  const rows: FieldSizeRow[] = [];
  for (let k = 2; k <= max + 2; k++) {
    const rotation = selectRotationDriverCount(counts, k)!;
    const kind: FieldSizeKind =
      rotation === k ? "exact" : rotation > k ? "above" : "below";
    rows.push({ drivers: k, rotation, kind, diff: Math.abs(rotation - k) });
  }
  return rows;
}

/** Lane balance, rest and heat counts of a rotation. */
export function computeRotationChecks(
  rotation: ICustomRotation,
  numLanes: number,
): RotationChecks {
  return {
    balance: laneBalance(rotation, numLanes),
    rest: restStrips(rotation),
    heatCounts: driverHeatCounts(rotation),
  };
}

/** Recomputes the checks only when the rotation or the set's driver counts change. */
export class RotationChecksCache {
  private checksKey = "";
  private checks: RotationChecks | null = null;
  private sizesKey = "";
  private sizes: FieldSizeRow[] = [];

  checksFor(rotation: ICustomRotation, numLanes: number): RotationChecks {
    const key = getRotationSignature(rotation, numLanes);
    if (!this.checks || key !== this.checksKey) {
      this.checksKey = key;
      this.checks = computeRotationChecks(rotation, numLanes);
    }
    return this.checks;
  }

  fieldSizes(rotations: ICustomRotation[]): FieldSizeRow[] {
    const counts = rotations.map((r) => r.numDrivers || 0);
    const key = counts.join(",");
    if (key !== this.sizesKey) {
      this.sizesKey = key;
      this.sizes = fieldSizeRows(counts);
    }
    return this.sizes;
  }
}
