/**
 * Tech-inspection flags on the results (#1262): which rules are on and their thresholds.
 * Off by default, because on a home track one driver is often a lap ahead.
 */
export class TechFlagOptions {
  enabled: boolean = false;
  /** Rule 1: a driver is this many laps (or more) ahead of the next one. */
  lap_ahead_enabled: boolean = true;
  lap_ahead_laps: number = 1.0;
  /** Rule 2: the best lap is this much faster than the next-best lap. */
  best_lap_enabled: boolean = true;
  best_lap_margin: number = 1.5;
  /** False: the margin is a percentage. True: it's in seconds (still open on #1262). */
  best_lap_margin_in_seconds: boolean = false;
  /** Rule 3: the top 2 up to this many drivers are this many laps clear of the rest. */
  top_group_enabled: boolean = true;
  top_group_size: number = 3;
  top_group_laps: number = 1.0;
  /** Rule 4: any gap between two drivers is this many laps or more. */
  big_gap_enabled: boolean = true;
  big_gap_laps: number = 1.5;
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
