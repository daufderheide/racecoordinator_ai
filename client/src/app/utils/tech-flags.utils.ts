import { RaceParticipant } from "@app/models/race_participant";
import { TechFlagOptions } from "@app/models/tech_flag_options";

export type TechFlagRule =
  | "lap_ahead"
  | "best_lap"
  | "top_group"
  | "big_gap"
  | "pace_history";

/** Why a racer may need a tech inspection (#1262). The server works the flags out. */
export interface TechFlag {
  rule: TechFlagRule;
  /** Percent of the race for the gap rules; percent or seconds for the best lap. */
  value: number;
  unit: "percent" | "seconds";
  /** For the gap rules: the same gap in laps, for the tooltip. */
  laps?: number;
  /** The place the racer is compared with; for a top group, the group's size. */
  other: number;
  /** For the best lap: that lap's time, so the lap itself can be marked. */
  lapTime?: number;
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
 * A racer's flags, as the server sent them with the standings (#1262). A participant from a heat
 * is looked up in the standings by objectId, or by driver or team id.
 */
export function techFlagsOf(
  participants: RaceParticipant[] | null | undefined,
  participant:
    | Pick<RaceParticipant, "objectId" | "driver" | "team" | "techFlags">
    | null
    | undefined,
): TechFlag[] {
  if (!participant) return [];
  if (participant.techFlags?.length) return participant.techFlags;
  const id = participant.team?.entity_id ?? participant.driver?.entity_id;
  const match = (participants ?? []).find((p) =>
    participant.objectId && p.objectId === participant.objectId
      ? true
      : participant.team
        ? p.team?.entity_id === id
        : !p.team && p.driver?.entity_id === id,
  );
  return match?.techFlags ?? [];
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
