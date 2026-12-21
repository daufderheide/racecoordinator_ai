import { TranslationService } from "@app/services/translation.service";

import { RaceEditorPracticeHelper } from "./race-editor-practice.helper";

/** One line under each section card's title, with the values that matter most. */
export interface RaceEditorSummaries {
  general: string;
  practiceFormat: string;
  heats: string;
  groups: string;
  teams: string;
  crashAndLearn: string;
  startMethod: string;
  scoring: string;
  pointsScoring: string;
  seasonPoints: string;
  analogFuel: string;
  digitalFuel: string;
  techFlags: string;
}

/** What the summaries are built from, besides the race itself. */
export interface RaceEditorSummaryContext {
  trackName?: string;
  layoutName?: string;
  heatCount: number;
  hasDigitalFuel: boolean;
  rotationAssets?: any[];
}

const SEP = " · ";

/** The translation key of each heat rotation (also used on the overview cards). */
export const ROTATION_KEYS: Record<string, string> = {
  RoundRobin: "RE_ROTATION_ROUND_ROBIN",
  FriendlyRoundRobin: "RE_ROTATION_FRIENDLY_ROUND_ROBIN",
  EuropeanRoundRobin: "RE_ROTATION_EUROPEAN_ROUND_ROBIN",
  SingleHeat: "RE_ROTATION_SINGLE_HEAT",
  SingleHeatSolo: "RE_ROTATION_SINGLE_HEAT_SOLO",
  SingleHeatSoloAllLanes: "RE_ROTATION_SINGLE_HEAT_SOLO_ALL_LANES",
  SingleHeatSoloAllLanesAccumulate:
    "RE_ROTATION_SINGLE_HEAT_SOLO_ALL_LANES_ACCUMULATE",
  CustomRoundRobin: "RE_ROTATION_CUSTOM_ROUND_ROBIN",
  Custom: "RE_ROTATION_CUSTOM",
};

const RANKING_KEYS: Record<string, string> = {
  LAP_COUNT: "RE_LAP_COUNT",
  FASTEST_LAP: "SS_BONUS_FASTEST_LAP",
  TOTAL_TIME: "DR_HEADER_TOTAL",
  AVERAGE_LAP: "UE_INSPECTOR_HEAT_LIST_SUMMARY_COL_AVG_LAP",
  POINTS: "RE_OR_POINTS",
};

const FUEL_USAGE_KEYS: Record<string, string> = {
  LINEAR: "RE_FUEL_USAGE_LINEAR",
  QUADRATIC: "RE_FUEL_USAGE_QUADRATIC",
  CUBIC: "RE_FUEL_USAGE_CUBIC",
  CUSTOM_CURVE: "RE_FUEL_USAGE_CUSTOM",
};

type Part = string | false | null | undefined;

/** The small tools every summary line is made with. */
class Lines {
  constructor(private readonly ts: TranslationService) {}

  t(key: string, params?: Record<string, unknown>): string {
    return this.ts.translate(key, params);
  }

  label(map: Record<string, string>, value: string | undefined): string {
    return value && map[value] ? this.t(map[value]) : (value ?? "");
  }

  join(...parts: Part[]): string {
    return parts.filter((p) => !!p).join(SEP);
  }

  off(reason: string): string {
    return this.join(this.t("RE_SUM_OFF"), this.t(reason));
  }

  n(v: unknown): number {
    return typeof v === "number" ? v : Number(v) || 0;
  }

  /** "25-18-15-12-10…": the first places of a points list. */
  points(points: unknown): string {
    return Array.isArray(points) && points.length
      ? points.slice(0, 5).join("-") + (points.length > 5 ? "…" : "")
      : "";
  }
}

const EMPTY: RaceEditorSummaries = {
  general: "",
  practiceFormat: "",
  heats: "",
  groups: "",
  teams: "",
  crashAndLearn: "",
  startMethod: "",
  scoring: "",
  pointsScoring: "",
  seasonPoints: "",
  analogFuel: "",
  digitalFuel: "",
  techFlags: "",
};

export class RaceEditorSummaryHelper {
  static build(
    race: any,
    ctx: RaceEditorSummaryContext,
    ts: TranslationService,
  ): RaceEditorSummaries {
    if (!race) return { ...EMPTY };
    const l = new Lines(ts);
    const summaries: RaceEditorSummaries = {
      ...this.race(race, ctx, l),
      practiceFormat: RaceEditorPracticeHelper.summary(
        race,
        ts,
        ctx.rotationAssets,
      ),
      ...this.startAndScoring(race, l),
      ...this.points(race, l),
      ...this.fuel(race, ctx, l),
      techFlags: this.techFlags(race, l),
    };
    // Each line starts with a capital, whichever part comes first.
    for (const key of Object.keys(summaries) as (keyof RaceEditorSummaries)[]) {
      const line = summaries[key];
      summaries[key] = line.charAt(0).toUpperCase() + line.slice(1);
    }
    return summaries;
  }

  private static race(race: any, ctx: RaceEditorSummaryContext, l: Lines) {
    const groups = race.group_options;
    const cnl = race.crash_and_learn_options;
    const team = race.team_options;
    const teamLimits = l.join(
      l.n(team?.heat_lap_limit) > 0 &&
        l.t("RE_SUM_HEAT_LIMIT", { value: team.heat_lap_limit }),
      l.n(team?.overall_lap_limit) > 0 &&
        l.t("RE_SUM_OVERALL_LIMIT", { value: team.overall_lap_limit }),
    );
    return {
      general: l.join(
        ctx.trackName,
        ctx.layoutName,
        l.t("RE_SUM_MIN_LAP", { value: l.n(race.min_lap_time) }),
        l.t("RE_SUM_DRIFT", { value: l.n(race.drift_time) }),
      ),
      heats: l.join(
        l.label(ROTATION_KEYS, race.heat_rotation_type),
        ctx.heatCount > 0 && l.t("RE_SUM_HEATS", { count: ctx.heatCount }),
        l.n(race.auto_start_time) > 0 &&
          l.t("RE_SUM_AUTO_START", { value: race.auto_start_time }),
        l.n(race.auto_advance_time) > 0 &&
          l.t("RE_SUM_AUTO_ADVANCE", { value: race.auto_advance_time }),
      ),
      groups: groups?.enabled
        ? l.t("RE_SUM_GROUPS", { count: l.n(groups.max_groups) })
        : l.off("RE_SUM_GROUPS_OFF"),
      teams: teamLimits || l.t("RE_SUM_NO_LIMITS"),
      crashAndLearn: cnl?.enabled
        ? l.t("RE_SUM_MAX_CRASHES", { count: l.n(cnl.max_crashes) })
        : l.off("RE_SUM_CNL_OFF"),
    };
  }

  private static startAndScoring(race: any, l: Lines) {
    const heat = race.heat_scoring;
    const overall = race.overall_scoring;
    const finishKey =
      heat?.finish_method === "Timed"
        ? "RE_SUM_FINISH_TIMED"
        : heat?.finish_method === "Lap"
          ? "RE_SUM_FINISH_LAPS"
          : null;
    const finish = finishKey
      ? l.t(finishKey, { value: l.n(heat?.finish_value) })
      : "";
    return {
      startMethod: l.join(
        l.t("RE_SUM_START", { value: l.n(race.start_time) }),
        l.t("RE_SUM_RESTART", { value: l.n(race.restart_time) }),
      ),
      scoring: l.join(
        l.t("RE_SUM_HEAT", {
          value: l.join(l.label(RANKING_KEYS, heat?.heat_ranking), finish),
        }),
        l.t("RE_SUM_OVERALL", {
          value: l.label(RANKING_KEYS, overall?.ranking_method),
        }),
      ),
    };
  }

  private static pointsLine(scoring: any, l: Lines): string {
    const overall = l.points(scoring?.position_points);
    const heat = l.points(scoring?.heat_position_points);
    return l.join(
      overall && l.t("RE_SUM_OVERALL_POINTS", { list: overall }),
      heat && l.t("RE_SUM_HEAT_POINTS", { list: heat }),
    );
  }

  private static points(race: any, l: Lines) {
    const isPointsRace = race.overall_scoring?.ranking_method === "POINTS";
    return {
      pointsScoring: isPointsRace
        ? this.pointsLine(race.points_scoring, l)
        : l.t("RE_SUM_POINTS_OFF"),
      seasonPoints: this.pointsLine(race.season_scoring, l),
    };
  }

  private static fuel(race: any, ctx: RaceEditorSummaryContext, l: Lines) {
    const line = (options: any) =>
      l.join(
        l.label(FUEL_USAGE_KEYS, options.usage_type),
        l.t("RE_SUM_TANK", { value: l.n(options.capacity) }),
      );
    const fuel = race.fuel_options;
    const digital = race.digital_fuel_options;
    return {
      analogFuel:
        fuel?.enabled && !ctx.hasDigitalFuel
          ? line(fuel)
          : l.off(
              ctx.hasDigitalFuel
                ? "RE_SUM_FUEL_DIGITAL_TRACK"
                : "RE_SUM_FUEL_OFF",
            ),
      digitalFuel:
        digital?.enabled && ctx.hasDigitalFuel
          ? line(digital)
          : l.off(
              ctx.hasDigitalFuel
                ? "RE_SUM_FUEL_OFF"
                : "RE_SUM_FUEL_ANALOG_TRACK",
            ),
    };
  }

  private static techFlags(race: any, l: Lines): string {
    const flags = race.tech_flag_options;
    if (!flags?.enabled) return l.off("RE_SUM_FLAGS_OFF");
    const on = [
      flags.lap_ahead_enabled,
      flags.best_lap_enabled,
      flags.top_group_enabled,
      flags.big_gap_enabled,
      flags.pace_history_enabled,
    ].filter(Boolean).length;
    return l.t("RE_SUM_FLAGS_ON", { count: on });
  }
}
