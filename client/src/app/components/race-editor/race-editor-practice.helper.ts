import { TranslationService } from "@app/services/translation.service";

/**
 * How a practice runs, read from settings every race already has
 * (https://github.com/daufderheide/racecoordinator_ai/issues/471):
 * - free: one session, without an end (0 seconds) or with a length. No drivers needed.
 * - sessions: timed heats, one after the other, in which the picked drivers take turns
 * - laps: the heats end on laps, so it is neither of the two
 */
export type PracticeFormat = "free" | "sessions" | "laps";

/** The settings the Practice Format card sets, which Heats and Scoring then show greyed out. */
export interface PracticeSets {
  /** Rotation, Heat Times Through and the time: a free practice or driver sessions. */
  heats: boolean;
  /** Auto-Start and Auto-Advance, the pause between driver sessions. */
  breaks: boolean;
}

export const DEFAULT_SESSION_SECONDS = 600;
export const DEFAULT_SESSION_COUNT = 12;
/** One session on fixed lanes is free practice, so driver sessions start at two. */
export const MIN_STAY_SESSIONS = 2;
const DEFAULT_AUTO_ADVANCE_SECONDS = 20;
const DEFAULT_AUTO_START_SECONDS = 10;

export class RaceEditorPracticeHelper {
  static format(race: any, rotationAssets: any[] = []): PracticeFormat {
    const scoring = race?.heat_scoring;
    const method = scoring?.finish_method ?? scoring?.finishMethod;
    if (method !== "Timed") return "laps";
    if (this.seconds(race) === 0) return "free";
    return race.heat_times_through === 1 &&
      !this.changesLanes(race, rotationAssets)
      ? "free"
      : "sessions";
  }

  /** What the card sets for this race; a practice that ends on laps leaves it all to Heats. */
  static sets(race: any, rotationAssets: any[] = []): PracticeSets {
    const format = race?.practice ? this.format(race, rotationAssets) : "laps";
    return { heats: format !== "laps", breaks: format === "sessions" };
  }

  /** A session's length, or 0 when it has no end. */
  static seconds(race: any): number {
    const scoring = race?.heat_scoring;
    return Math.max(
      0,
      Number(scoring?.finish_value ?? scoring?.finishValue) || 0,
    );
  }

  /** The sessions go on until the director ends the practice. */
  static keepsGoing(race: any): boolean {
    return race?.heat_times_through === 0;
  }

  /**
   * Drivers change lanes from session to session, instead of staying on theirs. A custom rotation
   * set, like the one of the built-in Practice race, does so when it has more than one heat.
   */
  static changesLanes(race: any, rotationAssets: any[] = []): boolean {
    const type = race?.heat_rotation_type;
    if (type !== "Custom") return type !== "SingleHeat";
    const ref = race.custom_rotation_asset_id;
    const asset = rotationAssets.find(
      (a) => ref && (a.model?.entityId === ref || a.name === ref),
    );
    return (asset?.customRotations ?? []).some(
      (r: any) => (r.heats?.length ?? 0) > 1,
    );
  }

  /** One session: 0 seconds keeps it going until it is stopped. */
  static setFree(race: any, rotationAssets: any[] = [], seconds = 0): void {
    race.heat_scoring.finish_method = "Timed";
    race.heat_scoring.finish_value = Math.max(0, seconds);
    this.setChangesLanes(race, false, rotationAssets);
    race.heat_times_through = 1;
  }

  /** Timed sessions; breaks that would need a click get a sensible length. */
  static setSessions(race: any, seconds = DEFAULT_SESSION_SECONDS): void {
    race.heat_scoring.finish_method = "Timed";
    race.heat_scoring.finish_value =
      seconds > 0 ? seconds : DEFAULT_SESSION_SECONDS;
    race.heat_times_through = 0;
    if (!race.auto_advance_time && !race.auto_start_time) {
      race.auto_advance_time = DEFAULT_AUTO_ADVANCE_SECONDS;
      race.auto_start_time = DEFAULT_AUTO_START_SECONDS;
    }
  }

  static setChangesLanes(
    race: any,
    on: boolean,
    rotationAssets: any[] = [],
  ): void {
    if (on === this.changesLanes(race, rotationAssets)) return;
    race.heat_rotation_type = on ? "FriendlyRoundRobin" : "SingleHeat";
    // Once through while staying on a lane is a single session: that is free practice.
    if (!on && race.heat_times_through === 1 && this.seconds(race) > 0) {
      race.heat_times_through = MIN_STAY_SESSIONS;
    }
  }

  /**
   * Practice was switched off: "until I stop it" only exists for a practice, so a race goes back
   * to once through.
   */
  static onPracticeOff(race: any): void {
    if (this.keepsGoing(race)) race.heat_times_through = 1;
  }

  /** "10:00": a session's length. */
  static clock(seconds: number): string {
    const s = Math.max(0, Math.round(Number(seconds) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  /** One line for the card: what the practice will do. */
  static summary(
    race: any,
    t: TranslationService,
    rotationAssets: any[] = [],
  ): string {
    if (!race) return "";
    if (!race.practice) {
      return `${t.translate("RE_SUM_OFF")} · ${t.translate("RE_PF_SUM_OFF")}`;
    }
    const format = this.format(race, rotationAssets);
    if (format === "laps") return t.translate("RE_PF_SUM_LAPS");
    const time = this.clock(this.seconds(race));
    if (format === "free") {
      return this.seconds(race) > 0
        ? t.translate("RE_PF_SUM_FREE_TIME", { time })
        : t.translate("RE_PF_SUM_FREE");
    }
    const count = race.heat_times_through;
    const key = this.keepsGoing(race)
      ? "RE_PF_SUM_KEEP_GOING"
      : this.changesLanes(race, rotationAssets)
        ? "RE_PF_SUM_ROUNDS"
        : "RE_PF_SUM_COUNT";
    return t.translate(key, { count, time });
  }
}
