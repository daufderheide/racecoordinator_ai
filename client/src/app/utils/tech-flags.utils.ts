import { TechFlagOptions } from "@app/models/tech_flag_options";

/** The numbers of one result row that the flags look at. */
export interface TechFlagRow {
  key: string;
  rank: number;
  laps: number;
  totalTime: number;
  averageLapTime: number;
  bestLapTime: number;
}

export type TechFlagRule = "lap_ahead" | "best_lap" | "top_group" | "big_gap";

/** Why a row is flagged. */
export interface TechFlag {
  rule: TechFlagRule;
  /** Laps for the gap rules; percent or seconds for the best lap. */
  value: number;
  unit: "laps" | "percent" | "seconds";
  /** The rank the row is compared with; for a top group, the group's size. */
  other: number;
}

/**
 * The gap between two drivers in laps of the driver behind. With fewer laps the lap difference
 * counts; on the same lap the time difference, divided by that driver's average lap.
 */
export function gapInLaps(
  ahead: TechFlagRow,
  behind: TechFlagRow,
  lapTime: number = behind.averageLapTime,
): number {
  if (!isTimed(ahead) || !isTimed(behind) || lapTime <= 0) return 0;
  const lapDiff = ahead.laps - behind.laps;
  if (lapDiff > 0) return lapDiff;
  if (lapDiff < 0) return 0;
  return Math.max(0, (behind.totalTime - ahead.totalTime) / lapTime);
}

function isTimed(row: TechFlagRow): boolean {
  return row.laps > 0 && row.averageLapTime > 0;
}

function add(
  flags: Map<string, TechFlag[]>,
  key: string,
  flag: TechFlag,
): void {
  const list = flags.get(key) ?? [];
  list.push(flag);
  flags.set(key, list);
}

/**
 * Tech-inspection flags for the results (#1262). Only rows that trip at least one rule that's
 * on are in the map. The rows don't need to be sorted.
 */
export function computeTechFlags(
  rows: TechFlagRow[],
  options: TechFlagOptions | null | undefined,
): Map<string, TechFlag[]> {
  const flags = new Map<string, TechFlag[]>();
  if (!options?.enabled || !rows || rows.length < 2) return flags;

  const sorted = rows
    .filter((r) => r && r.rank > 0)
    .sort((a, b) => a.rank - b.rank);
  const gaps: number[] = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    gaps.push(gapInLaps(sorted[i], sorted[i + 1]));
  }

  // Rule 1: a lap or more ahead of the next driver.
  if (options.lap_ahead_enabled && options.lap_ahead_laps > 0) {
    gaps.forEach((gap, i) => {
      if (gap >= options.lap_ahead_laps) {
        add(flags, sorted[i].key, {
          rule: "lap_ahead",
          value: gap,
          unit: "laps",
          other: sorted[i + 1].rank,
        });
      }
    });
  }

  // Rule 2: the best lap is clearly faster than anyone else's.
  if (options.best_lap_enabled && options.best_lap_margin > 0) {
    const byBest = sorted
      .filter((r) => r.bestLapTime > 0)
      .sort((a, b) => a.bestLapTime - b.bestLapTime);
    if (byBest.length >= 2) {
      const best = byBest[0].bestLapTime;
      const next = byBest[1].bestLapTime;
      const value = options.best_lap_margin_in_seconds
        ? next - best
        : ((next - best) / next) * 100;
      if (value >= options.best_lap_margin) {
        add(flags, byBest[0].key, {
          rule: "best_lap",
          value,
          unit: options.best_lap_margin_in_seconds ? "seconds" : "percent",
          other: byBest[1].rank,
        });
      }
    }
  }

  // Rule 3: the top 2 (up to the group size) are clear of the rest; the biggest such group.
  if (options.top_group_enabled && options.top_group_laps > 0) {
    const maxSize = Math.min(options.top_group_size, sorted.length - 1);
    for (let size = maxSize; size >= 2; size--) {
      const gap = gaps[size - 1];
      if (gap >= options.top_group_laps) {
        for (let i = 0; i < size; i++) {
          add(flags, sorted[i].key, {
            rule: "top_group",
            value: gap,
            unit: "laps",
            other: size,
          });
        }
        break;
      }
    }
  }

  // Rule 4: a big gap, measured in the average lap of the two drivers around it.
  // A gap rule 1 already flagged isn't listed twice.
  if (options.big_gap_enabled && options.big_gap_laps > 0) {
    for (let i = 0; i + 1 < sorted.length; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const lapAhead = flags.get(a.key)?.some((f) => f.rule === "lap_ahead");
      if (lapAhead) continue;
      const gap = gapInLaps(a, b, (a.averageLapTime + b.averageLapTime) / 2);
      if (gap >= options.big_gap_laps) {
        add(flags, a.key, {
          rule: "big_gap",
          value: gap,
          unit: "laps",
          other: b.rank,
        });
      }
    }
  }

  return flags;
}
