import { TranslationService } from "@app/services/translation.service";

/**
 * How a practice runs, read from settings every race already has
 * (https://github.com/daufderheide/racecoordinator_ai/issues/471):
 * - open: one heat without an end (0 seconds). Anyone can drive.
 * - turns: timed heats, in which every picked driver gets a turn
 * - laps: the heats end on laps, so it is neither of the two
 */
export type PracticeFormat = "open" | "turns" | "laps";

/** Each driver drives one lane, every lane, or what the race's own rotation says. */
export type PracticeLanes = "one" | "every" | "own";

/** The settings the Practice Format card sets, which Heats and Scoring then show greyed out. */
export interface PracticeSets {
  /** Rotation, Heat Times Through and the time. */
  heats: boolean;
  /** Auto-Start and Auto-Advance: the pause between heats. */
  pause: boolean;
}

export const DEFAULT_HEAT_SECONDS = 300;
export const DEFAULT_PAUSE_SECONDS = 30;
/** Of the pause, how long the results of the last heat stay up before the next line-up shows. */
const RESULTS_SECONDS = 5;

const EVERY_LANE = ["RoundRobin", "FriendlyRoundRobin", "EuropeanRoundRobin"];

export class RaceEditorPracticeHelper {
  /** What onPracticeOn replaced, for when Practice is switched off again. */
  private static readonly beforePractice = new WeakMap<
    object,
    { race: object; scoring: object }
  >();

  static format(race: any): PracticeFormat {
    const scoring = race?.heat_scoring;
    const method = scoring?.finish_method ?? scoring?.finishMethod;
    if (method !== "Timed") return "laps";
    return this.seconds(race) === 0 ? "open" : "turns";
  }

  /** What the card sets for this race; a practice that ends on laps leaves it all to Heats. */
  static sets(race: any): PracticeSets {
    const format = race?.practice ? this.format(race) : "laps";
    return { heats: format !== "laps", pause: format === "turns" };
  }

  /** A heat's length, or 0 when it has no end. */
  static seconds(race: any): number {
    const scoring = race?.heat_scoring;
    return Math.max(
      0,
      Number(scoring?.finish_value ?? scoring?.finishValue) || 0,
    );
  }

  /** The turns start again until the director stops the practice. */
  static repeats(race: any): boolean {
    return race?.heat_times_through === 0;
  }

  static lanes(race: any): PracticeLanes {
    const type = race?.heat_rotation_type;
    if (type === "SingleHeat") return "one";
    return EVERY_LANE.includes(type) ? "every" : "own";
  }

  static setLanes(race: any, lanes: "one" | "every"): void {
    if (lanes === this.lanes(race)) return;
    race.heat_rotation_type =
      lanes === "every" ? "FriendlyRoundRobin" : "SingleHeat";
  }

  /** One heat that runs until it is stopped. */
  static setOpen(race: any): void {
    race.heat_scoring.finish_method = "Timed";
    race.heat_scoring.finish_value = 0;
    race.heat_times_through = 1;
    this.setLanes(race, "one");
    this.setPause(race, 0);
  }

  /** Timed heats: everyone gets one turn. */
  static setTurns(
    race: any,
    seconds = DEFAULT_HEAT_SECONDS,
    pause = DEFAULT_PAUSE_SECONDS,
  ): void {
    race.heat_scoring.finish_method = "Timed";
    race.heat_scoring.finish_value =
      seconds > 0 ? seconds : DEFAULT_HEAT_SECONDS;
    race.heat_times_through = 1;
    this.setPause(race, pause);
  }

  /** Seconds until the next heat starts by itself; 0 when it waits for a click. */
  static pause(race: any): number {
    const advance = Number(race?.auto_advance_time) || 0;
    const start = Number(race?.auto_start_time) || 0;
    return advance > 0 && start > 0 ? advance + start : 0;
  }

  /** Splits the pause: a short look at the results, then the line-up of the next heat. */
  static setPause(race: any, seconds: number): void {
    const total = Math.max(0, Math.round(Number(seconds) || 0));
    // Both parts need at least a second, or the next heat waits for a click.
    const pause = total === 1 ? 2 : total;
    const advance = Math.min(RESULTS_SECONDS, Math.floor(pause / 2));
    race.auto_advance_time = advance;
    race.auto_start_time = pause - advance;
    race.auto_advance_warmup_time = Math.min(
      Number(race.auto_advance_warmup_time) || 0,
      race.auto_advance_time,
    );
    race.auto_start_warmup_time = Math.min(
      Number(race.auto_start_warmup_time) || 0,
      race.auto_start_time,
    );
  }

  /** How many heats one time through takes, like the server builds them. */
  static heatsPerTime(race: any, drivers: number, lanes: number): number {
    return this.lanes(race) === "every"
      ? Math.max(drivers, lanes)
      : Math.ceil(drivers / lanes);
  }

  /** What the settings come down to, for a number of drivers and lanes. */
  static example(
    race: any,
    drivers: number,
    lanes: number,
    t: TranslationService,
  ): string {
    if (this.lanes(race) === "own" || !(drivers > 1) || !(lanes > 1)) return "";
    const repeats = this.repeats(race);
    const heats =
      this.heatsPerTime(race, drivers, lanes) *
      (repeats ? 1 : race.heat_times_through);
    const seconds = this.seconds(race);
    const first = t.translate(
      heats === 1 ? "RE_PF_EXAMPLE_ONE" : "RE_PF_EXAMPLE",
      { drivers, lanes, heats, time: this.clock(seconds) },
    );
    if (repeats) return `${first} ${t.translate("RE_PF_EXAMPLE_REPEAT")}`;
    const total = heats * seconds + (heats - 1) * this.pause(race);
    return `${first} ${t.translate("RE_PF_EXAMPLE_TOTAL", {
      minutes: Math.max(1, Math.round(total / 60)),
    })}`;
  }

  /** A race that ends on laps starts as open practice; a timed one takes turns. */
  static onPracticeOn(race: any): void {
    if (!race.heat_scoring || this.format(race) !== "laps") return;
    const { finish_method, finish_value } = race.heat_scoring;
    this.beforePractice.set(race, {
      scoring: { finish_method, finish_value },
      race: {
        heat_rotation_type: race.heat_rotation_type,
        heat_times_through: race.heat_times_through,
        auto_advance_time: race.auto_advance_time,
        auto_start_time: race.auto_start_time,
        auto_advance_warmup_time: race.auto_advance_warmup_time,
        auto_start_warmup_time: race.auto_start_warmup_time,
      },
    });
    this.setOpen(race);
  }

  /** Back to the race it was, or at least to one that ends. */
  static onPracticeOff(race: any): void {
    const before = this.beforePractice.get(race);
    if (before) {
      Object.assign(race, before.race);
      Object.assign(race.heat_scoring, before.scoring);
      this.beforePractice.delete(race);
    }
    if (this.repeats(race)) race.heat_times_through = 1;
  }

  /** "10:00": a heat's length. */
  static clock(seconds: number): string {
    const s = Math.max(0, Math.round(Number(seconds) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  /** One line for the card: what the practice will do. */
  static summary(race: any, t: TranslationService): string {
    if (!race) return "";
    if (!race.practice) {
      return `${t.translate("RE_SUM_OFF")} · ${t.translate("RE_PF_SUM_OFF")}`;
    }
    const format = this.format(race);
    if (format === "laps") return t.translate("RE_PF_SUM_LAPS");
    if (format === "open") return t.translate("RE_PF_SUM_OPEN");
    return t.translate("RE_PF_SUM_TURNS", {
      time: this.clock(this.seconds(race)),
    });
  }
}
