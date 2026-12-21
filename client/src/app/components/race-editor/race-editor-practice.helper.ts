import { TranslationService } from "@app/services/translation.service";

/**
 * How a practice runs, read from settings every race already has
 * (https://github.com/daufderheide/racecoordinator_ai/issues/471):
 * - endless: one timed heat without a time limit (0 seconds)
 * - sessions: timed heats with a length, one after the other
 * - laps: the heats end on laps, so it is neither of the two
 */
export type PracticeFormat = "endless" | "sessions" | "laps";

export const DEFAULT_SESSION_SECONDS = 600;
export const DEFAULT_SESSION_COUNT = 12;
const DEFAULT_AUTO_ADVANCE_SECONDS = 20;
const DEFAULT_AUTO_START_SECONDS = 10;

export class RaceEditorPracticeHelper {
  static format(race: any): PracticeFormat {
    const scoring = race?.heat_scoring;
    const method = scoring?.finish_method ?? scoring?.finishMethod;
    if (method !== "Timed") return "laps";
    return this.seconds(race) > 0 ? "sessions" : "endless";
  }

  /** A session's length, or 0 when it has no end. */
  static seconds(race: any): number {
    const scoring = race?.heat_scoring;
    return Math.max(
      0,
      Number(scoring?.finish_value ?? scoring?.finishValue) || 0,
    );
  }

  /** A practice without a set end: anyone can be put on a lane while it runs. */
  static isOpen(race: any): boolean {
    return (
      !!race?.practice &&
      (this.keepsGoing(race) || this.format(race) === "endless")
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

  static setEndless(race: any, rotationAssets: any[] = []): void {
    race.heat_scoring.finish_method = "Timed";
    race.heat_scoring.finish_value = 0;
    race.heat_times_through = 1;
    this.setChangesLanes(race, false, rotationAssets);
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
    if (!race?.practice) return "";
    const format = this.format(race);
    if (format === "endless") return t.translate("RE_PF_ENDLESS");
    if (format === "laps") return t.translate("RE_PF_SUM_LAPS");
    const time = this.clock(this.seconds(race));
    const count = race.heat_times_through;
    const key = this.keepsGoing(race)
      ? "RE_PF_SUM_KEEP_GOING"
      : this.changesLanes(race, rotationAssets)
        ? "RE_PF_SUM_ROUNDS"
        : "RE_PF_SUM_COUNT";
    return t.translate(key, { count, time });
  }
}
