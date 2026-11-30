/**
 * Tech-inspection flags on the results (#1262): which rules are on and their thresholds.
 * Off by default, because on a home track one driver is often a lap ahead.
 *
 * The gap thresholds are a percentage of the race, so a 40-lap and a 60-lap race use the same
 * settings: 3 laps clear in a 60-lap race is 5 %.
 */
export class TechFlagOptions {
  enabled: boolean = false;
  /** Rule 1: the leader is this much of the race (or more) ahead of 2nd. */
  lap_ahead_enabled: boolean = true;
  lap_ahead_percent: number = 4.0;
  /** Rule 2: the best lap is this much faster than the next-best lap. */
  best_lap_enabled: boolean = true;
  best_lap_margin: number = 1.5;
  /** False: the margin is a percentage. True: it's in seconds (still open on #1262). */
  best_lap_margin_in_seconds: boolean = false;
  /** Rule 3: the top 2 up to this many drivers are this much of the race clear of the rest. */
  top_group_enabled: boolean = true;
  top_group_size: number = 3;
  top_group_percent: number = 4.0;
  /** Rule 4: a gap within the top places (top group size) is this much of the race or more. */
  big_gap_enabled: boolean = true;
  big_gap_percent: number = 6.0;
  /** Rules 3 and 4 only apply with at least this many racers; in a small field it's mostly skill. */
  min_field_size: number = 6;
  /**
   * Rule 5: a driver this much faster (percent) than their own median lap in earlier runs of the
   * race, once they have at least this many earlier runs.
   */
  pace_history_enabled: boolean = true;
  pace_history_percent: number = 8;
  pace_history_min_races: number = 3;
  /**
   * False: the flags only show once the race is over, so a racer can't see one coming and ease
   * off in the last heat. True: also after each heat, from the standings so far.
   */
  show_after_each_heat: boolean = false;

  constructor(init?: Partial<TechFlagOptions>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
