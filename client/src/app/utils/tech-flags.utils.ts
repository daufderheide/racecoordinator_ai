import { RaceParticipant } from "@app/models/race_participant";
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
  /** For the best lap: that lap's time, so the lap itself can be marked. */
  lapTime?: number;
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

  // Rule 1: the leader is a lap or more ahead of 2nd. Gaps further down the field are left to
  // rule 4, so a midfield gap doesn't flag on the lower lap-ahead threshold.
  if (options.lap_ahead_enabled && options.lap_ahead_laps > 0) {
    if (gaps[0] >= options.lap_ahead_laps) {
      add(flags, sorted[0].key, {
        rule: "lap_ahead",
        value: gaps[0],
        unit: "laps",
        other: sorted[1].rank,
      });
    }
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
          lapTime: best,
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

/**
 * Whether the flags may show yet (#1262). By default only once the race is over, so nobody can
 * ease off in the last heat to stay under a flag; the race can allow them after each heat too.
 */
export function techFlagsShown(
  options: TechFlagOptions | null | undefined,
  raceOver: boolean,
): boolean {
  return (
    Boolean(options?.enabled) &&
    (raceOver || Boolean(options?.show_after_each_heat))
  );
}

/** The flags of the race standings, by participant objectId (#1262). */
export function participantTechFlags(
  participants: RaceParticipant[] | null | undefined,
  options: TechFlagOptions | null | undefined,
): Map<string, TechFlag[]> {
  const rows: TechFlagRow[] = (participants ?? [])
    .filter((p) => p && p.objectId)
    .map((p) => ({
      key: p.objectId,
      rank: p.rank,
      laps: p.totalLaps,
      totalTime: p.totalTime,
      averageLapTime: p.averageLapTime,
      bestLapTime: p.bestLapTime,
    }));
  return computeTechFlags(rows, options);
}

/**
 * Works the flags out again only when the standings or the race's settings change, so pages can
 * ask for them from their templates.
 */
export class TechFlagMemo {
  private participants?: RaceParticipant[] | null;
  private options?: TechFlagOptions | null;
  private flags = new Map<string, TechFlag[]>();

  get(
    participants: RaceParticipant[] | null | undefined,
    options: TechFlagOptions | null | undefined,
  ): Map<string, TechFlag[]> {
    if (participants !== this.participants || options !== this.options) {
      this.participants = participants;
      this.options = options;
      this.flags = participantTechFlags(participants, options);
    }
    return this.flags;
  }
}

/** True for the lap the best-lap rule flagged. */
export function isTechFlaggedLap(
  flags: TechFlag[] | null | undefined,
  lapTime: number,
): boolean {
  const flag = flags?.find((f) => f.rule === "best_lap");
  return (
    !!flag &&
    flag.lapTime !== undefined &&
    Math.abs(lapTime - flag.lapTime) < 0.0005
  );
}

/** The translation key and values of one flag's tooltip line. */
export function techFlagLine(flag: TechFlag): {
  key: string;
  params: { value: string; other: number };
} {
  const value =
    flag.unit === "seconds"
      ? flag.value.toFixed(3)
      : flag.value.toFixed(flag.unit === "percent" ? 1 : 2);
  const key =
    flag.rule === "best_lap"
      ? flag.unit === "seconds"
        ? "RR_TECH_FLAG_BEST_LAP_SECONDS"
        : "RR_TECH_FLAG_BEST_LAP_PERCENT"
      : "RR_TECH_FLAG_" + flag.rule.toUpperCase();
  return { key, params: { value, other: flag.other } };
}

/** The whole tooltip: a title line, then one line per flag. */
export function techFlagTooltip(
  flags: TechFlag[],
  translate: (key: string, params?: { [key: string]: any }) => string,
): string {
  return [
    translate("RR_TECH_FLAG_TITLE"),
    ...flags.map((f) => {
      const line = techFlagLine(f);
      return translate(line.key, line.params);
    }),
  ].join("\n");
}

/**
 * A racer's flags, looked up in the standings by objectId, or by driver or team id when the
 * participant comes from a heat.
 */
export function techFlagsOf(
  flags: Map<string, TechFlag[]>,
  participants: RaceParticipant[] | null | undefined,
  participant:
    | Pick<RaceParticipant, "objectId" | "driver" | "team">
    | null
    | undefined,
): TechFlag[] {
  if (!participant || flags.size === 0) return [];
  const direct = participant.objectId
    ? flags.get(participant.objectId)
    : undefined;
  if (direct) return direct;
  const id = participant.team?.entity_id ?? participant.driver?.entity_id;
  const match = (participants ?? []).find((p) =>
    participant.team
      ? p.team?.entity_id === id
      : !p.team && p.driver?.entity_id === id,
  );
  return (match && flags.get(match.objectId)) || [];
}

/** The best-lap levels (#1262): presets in percent, or a custom percent or seconds value. */
export type BestLapLevel = "soft" | "medium" | "hard" | "percent" | "seconds";

/** Percent faster than the next-best lap; a lower margin is stricter. */
export const BEST_LAP_PRESETS: Record<"soft" | "medium" | "hard", number> = {
  soft: 2.0,
  medium: 1.5,
  hard: 0.75,
};

/** The level the options show; `custom` keeps a custom percent that equals a preset. */
export function bestLapLevel(
  options: Pick<
    TechFlagOptions,
    "best_lap_margin" | "best_lap_margin_in_seconds"
  >,
  custom = false,
): BestLapLevel {
  if (options.best_lap_margin_in_seconds) return "seconds";
  if (!custom) {
    for (const [level, margin] of Object.entries(BEST_LAP_PRESETS)) {
      if (Math.abs(options.best_lap_margin - margin) < 1e-9)
        return level as BestLapLevel;
    }
  }
  return "percent";
}

/** Sets the margin and unit for a level; a custom level keeps the current margin. */
export function applyBestLapLevel(
  options: Pick<
    TechFlagOptions,
    "best_lap_margin" | "best_lap_margin_in_seconds"
  >,
  level: BestLapLevel,
): void {
  const wasSeconds = options.best_lap_margin_in_seconds;
  options.best_lap_margin_in_seconds = level === "seconds";
  if (level === "soft" || level === "medium" || level === "hard") {
    options.best_lap_margin = BEST_LAP_PRESETS[level];
  } else if (wasSeconds !== options.best_lap_margin_in_seconds) {
    // Switching unit: start from a sensible value instead of 1.5 s or 0.1 %.
    options.best_lap_margin =
      level === "seconds" ? 0.1 : BEST_LAP_PRESETS.medium;
  }
}
