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
  /** Used to spot a false best lap; the average lap when it's missing. */
  medianLapTime?: number;
  /** A solo driver's id, to compare with their own earlier races; unset for teams. */
  driverId?: string;
}

/** A driver's usual pace in earlier runs of the race (#1262), from the server. */
export interface PaceBaseline {
  driver_id: string;
  races: number;
  median_lap_time: number;
  best_lap_time: number;
}

export type TechFlagRule =
  | "lap_ahead"
  | "best_lap"
  | "top_group"
  | "big_gap"
  | "pace_history";

/** Why a row is flagged. */
export interface TechFlag {
  rule: TechFlagRule;
  /** Percent of the race for the gap rules; percent or seconds for the best lap. */
  value: number;
  unit: "percent" | "seconds";
  /** For the gap rules: the same gap in laps, for the tooltip. */
  laps?: number;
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

/**
 * A best lap below this share of the racer's own median lap can't be real: a missed or double
 * detection cut the lap short (Jeremy's Stanwood races had a 2.6 s lap against a 5.8 s median).
 * The median, because crash laps pull the average up; real best laps stay well above 60%.
 */
export const PLAUSIBLE_BEST_LAP_SHARE = 0.6;

function hasPlausibleBestLap(row: TechFlagRow): boolean {
  const typical =
    row.medianLapTime && row.medianLapTime > 0
      ? row.medianLapTime
      : row.averageLapTime;
  return (
    row.bestLapTime > 0 &&
    (typical <= 0 || row.bestLapTime >= typical * PLAUSIBLE_BEST_LAP_SHARE)
  );
}

/** A gap in laps as a percentage of the race, the leader's lap count. */
function percentOfRace(gapLaps: number, raceLaps: number): number {
  return raceLaps > 0 ? (gapLaps / raceLaps) * 100 : 0;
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
  baselines?: Map<string, PaceBaseline> | null,
): Map<string, TechFlag[]> {
  const flags = new Map<string, TechFlag[]>();
  if (!options?.enabled || !rows || rows.length < 2) return flags;

  const sorted = rows
    .filter((r) => r && r.rank > 0)
    .sort((a, b) => a.rank - b.rank);
  if (sorted.length < 2) return flags;
  // Gaps are measured as a share of the race, so long and short races use the same settings.
  const raceLaps = sorted[0].laps;
  const gaps: number[] = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    gaps.push(gapInLaps(sorted[i], sorted[i + 1]));
  }
  const pct = (laps: number) => percentOfRace(laps, raceLaps);

  // Rule 1: the leader is clear of 2nd. Gaps further down the field are left to rule 4, so a
  // midfield gap doesn't flag on the lower lap-ahead threshold.
  if (options.lap_ahead_enabled && options.lap_ahead_percent > 0) {
    if (pct(gaps[0]) >= options.lap_ahead_percent) {
      add(flags, sorted[0].key, {
        rule: "lap_ahead",
        value: pct(gaps[0]),
        unit: "percent",
        laps: gaps[0],
        other: sorted[1].rank,
      });
    }
  }

  // Rule 2: the best lap is clearly faster than anyone else's.
  if (options.best_lap_enabled && options.best_lap_margin > 0) {
    // A best lap that can't be real (far under the racer's own average) is left out.
    const byBest = sorted
      .filter(hasPlausibleBestLap)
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

  // Rules 3 and 4 compare racers with the field; in a small field that's mostly driver skill.
  const fieldRules = sorted.length >= (options.min_field_size ?? 0);
  const topPlaces = Math.min(options.top_group_size, sorted.length - 1);

  // Rule 3: the top 2 (up to the group size) are clear of the rest; the biggest such group.
  if (
    fieldRules &&
    options.top_group_enabled &&
    options.top_group_percent > 0
  ) {
    for (let size = topPlaces; size >= 2; size--) {
      const gap = gaps[size - 1];
      if (pct(gap) >= options.top_group_percent) {
        for (let i = 0; i < size; i++) {
          add(flags, sorted[i].key, {
            rule: "top_group",
            value: pct(gap),
            unit: "percent",
            laps: gap,
            other: size,
          });
        }
        break;
      }
    }
  }

  // Rule 4: a big gap within the top places, measured in the average lap of the two drivers
  // around it. Further down, a fast car ahead of a slow one is no reason to inspect it.
  // A gap rule 1 already flagged isn't listed twice.
  if (fieldRules && options.big_gap_enabled && options.big_gap_percent > 0) {
    for (let i = 0; i < topPlaces; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const lapAhead = flags.get(a.key)?.some((f) => f.rule === "lap_ahead");
      if (lapAhead) continue;
      const gap = gapInLaps(a, b, (a.averageLapTime + b.averageLapTime) / 2);
      if (pct(gap) >= options.big_gap_percent) {
        add(flags, a.key, {
          rule: "big_gap",
          value: pct(gap),
          unit: "percent",
          laps: gap,
          other: b.rank,
        });
      }
    }
  }

  addPaceHistoryFlags(flags, sorted, options, baselines);
  return flags;
}

/**
 * Rule 5 (#1262): a driver much faster than in their own earlier runs of the race, which can mean
 * a new car or motor. Their median lap is compared, so a crash lap doesn't count. When the whole
 * field is faster (a cleaned track, better grip), the others' usual improvement comes off first.
 */
function addPaceHistoryFlags(
  flags: Map<string, TechFlag[]>,
  rows: TechFlagRow[],
  options: TechFlagOptions,
  baselines: Map<string, PaceBaseline> | null | undefined,
): void {
  if (!options.pace_history_enabled || !baselines || baselines.size === 0) {
    return;
  }
  const minRaces = Math.max(1, options.pace_history_min_races ?? 3);
  const gains: { row: TechFlagRow; gain: number; races: number }[] = [];
  for (const row of rows) {
    const base = row.driverId ? baselines.get(row.driverId) : undefined;
    const today = row.medianLapTime ?? 0;
    if (!base || base.races < minRaces || base.median_lap_time <= 0) continue;
    if (today <= 0) continue;
    const gain = ((base.median_lap_time - today) / base.median_lap_time) * 100;
    gains.push({ row, gain, races: base.races });
  }
  for (const g of gains) {
    const others = gains.filter((o) => o !== g).map((o) => o.gain);
    // With too few others to judge the field, nothing comes off.
    const field = others.length >= 2 ? Math.max(0, median(others)) : 0;
    const value = g.gain - field;
    if (value >= options.pace_history_percent) {
      add(flags, g.row.key, {
        rule: "pace_history",
        value,
        unit: "percent",
        other: g.races,
      });
    }
  }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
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
  baselines?: Map<string, PaceBaseline> | null,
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
      medianLapTime: p.medianLapTime,
      driverId: p.team ? undefined : p.driver?.entity_id,
    }));
  return computeTechFlags(rows, options, baselines);
}

/**
 * Works the flags out again only when the standings or the race's settings change, so pages can
 * ask for them from their templates.
 */
export class TechFlagMemo {
  private participants?: RaceParticipant[] | null;
  private options?: TechFlagOptions | null;
  private baselines?: Map<string, PaceBaseline> | null;
  private flags = new Map<string, TechFlag[]>();

  get(
    participants: RaceParticipant[] | null | undefined,
    options: TechFlagOptions | null | undefined,
    baselines?: Map<string, PaceBaseline> | null,
  ): Map<string, TechFlag[]> {
    if (
      participants !== this.participants ||
      options !== this.options ||
      baselines !== this.baselines
    ) {
      this.participants = participants;
      this.options = options;
      this.baselines = baselines;
      this.flags = participantTechFlags(participants, options, baselines);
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
  params: { value: string; other: number; laps?: string };
} {
  const value =
    flag.unit === "seconds" ? flag.value.toFixed(3) : flag.value.toFixed(1);
  const key =
    flag.rule === "best_lap"
      ? flag.unit === "seconds"
        ? "RR_TECH_FLAG_BEST_LAP_SECONDS"
        : "RR_TECH_FLAG_BEST_LAP_PERCENT"
      : "RR_TECH_FLAG_" + flag.rule.toUpperCase();
  const params: { value: string; other: number; laps?: string } = {
    value,
    other: flag.other,
  };
  if (flag.laps !== undefined) params.laps = flag.laps.toFixed(2);
  return { key, params };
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
