package com.antigravity.race;

import java.util.Objects;

/** Why a racer may need a tech inspection (#1262). Worked out by {@link TechInspection}. */
public final class TechFlag {

  public static final String LAP_AHEAD = "lap_ahead";
  public static final String BEST_LAP = "best_lap";
  public static final String TOP_GROUP = "top_group";
  public static final String BIG_GAP = "big_gap";
  public static final String PACE_HISTORY = "pace_history";

  public static final String PERCENT = "percent";
  public static final String SECONDS = "seconds";

  private final String rule;
  private final double value;
  private final String unit;
  private final double laps;
  private final int other;
  private final double lapTime;

  /**
   * @param rule one of the rule names above
   * @param value percent of the race for the gap rules; percent or seconds for the best lap
   * @param unit {@link #PERCENT} or {@link #SECONDS}
   * @param laps for the gap rules, the same gap in laps; 0 otherwise
   * @param other the place the racer is compared with; for a top group, the group's size
   * @param lapTime for the best lap, that lap's time, so the lap itself can be marked; 0 otherwise
   */
  public TechFlag(String rule, double value, String unit, double laps, int other, double lapTime) {
    this.rule = rule;
    this.value = value;
    this.unit = unit;
    this.laps = laps;
    this.other = other;
    this.lapTime = lapTime;
  }

  public String getRule() {
    return rule;
  }

  public double getValue() {
    return value;
  }

  public String getUnit() {
    return unit;
  }

  public double getLaps() {
    return laps;
  }

  public int getOther() {
    return other;
  }

  public double getLapTime() {
    return lapTime;
  }

  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof TechFlag)) return false;
    TechFlag that = (TechFlag) o;
    return Objects.equals(rule, that.rule)
        && Double.compare(value, that.value) == 0
        && Objects.equals(unit, that.unit)
        && Double.compare(laps, that.laps) == 0
        && other == that.other
        && Double.compare(lapTime, that.lapTime) == 0;
  }

  @Override
  public int hashCode() {
    return Objects.hash(rule, value, unit, laps, other, lapTime);
  }

  @Override
  public String toString() {
    return rule + "(" + value + " " + unit + ", laps=" + laps + ", other=" + other + ")";
  }
}
