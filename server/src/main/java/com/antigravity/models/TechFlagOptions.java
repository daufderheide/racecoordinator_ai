package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Objects;

/**
 * Tech-inspection flags on the results (#1262): which rules are on and their thresholds. The flags
 * themselves are worked out on the results page; the race only keeps the settings. Off by default.
 *
 * <p>The gap thresholds are a percentage of the race, so a 40-lap and a 60-lap race use the same
 * settings: 3 laps clear in a 60-lap race is 5 %.
 */
public class TechFlagOptions {

  public static final double DEFAULT_LAP_AHEAD_PERCENT = 4.0;
  public static final double DEFAULT_TOP_GROUP_PERCENT = 4.0;
  public static final double DEFAULT_BIG_GAP_PERCENT = 6.0;
  public static final int DEFAULT_MIN_FIELD_SIZE = 6;
  public static final double DEFAULT_PACE_HISTORY_PERCENT = 8.0;
  public static final int DEFAULT_PACE_HISTORY_MIN_RACES = 3;

  @JsonProperty("enabled")
  private final boolean enabled;

  @JsonProperty("lap_ahead_enabled")
  @JsonAlias("lapAheadEnabled")
  private final boolean lapAheadEnabled;

  @JsonProperty("lap_ahead_percent")
  @JsonAlias("lapAheadPercent")
  private final double lapAheadPercent;

  @JsonProperty("best_lap_enabled")
  @JsonAlias("bestLapEnabled")
  private final boolean bestLapEnabled;

  @JsonProperty("best_lap_margin")
  @JsonAlias("bestLapMargin")
  private final double bestLapMargin;

  @JsonProperty("best_lap_margin_in_seconds")
  @JsonAlias("bestLapMarginInSeconds")
  private final boolean bestLapMarginInSeconds;

  @JsonProperty("top_group_enabled")
  @JsonAlias("topGroupEnabled")
  private final boolean topGroupEnabled;

  @JsonProperty("top_group_size")
  @JsonAlias("topGroupSize")
  private final int topGroupSize;

  @JsonProperty("top_group_percent")
  @JsonAlias("topGroupPercent")
  private final double topGroupPercent;

  @JsonProperty("big_gap_enabled")
  @JsonAlias("bigGapEnabled")
  private final boolean bigGapEnabled;

  @JsonProperty("big_gap_percent")
  @JsonAlias("bigGapPercent")
  private final double bigGapPercent;

  /** The top group and big gap rules only apply with at least this many racers. */
  @JsonProperty("min_field_size")
  @JsonAlias("minFieldSize")
  private final int minFieldSize;

  /** Rule 5: a driver this much faster than their own median lap in earlier runs of the race. */
  @JsonProperty("pace_history_enabled")
  @JsonAlias("paceHistoryEnabled")
  private final boolean paceHistoryEnabled;

  @JsonProperty("pace_history_percent")
  @JsonAlias("paceHistoryPercent")
  private final double paceHistoryPercent;

  /** Earlier runs a driver needs before rule 5 looks at them. */
  @JsonProperty("pace_history_min_races")
  @JsonAlias("paceHistoryMinRaces")
  private final int paceHistoryMinRaces;

  /** False: the flags only show once the race is over, so nobody can ease off to avoid one. */
  @JsonProperty("show_after_each_heat")
  @JsonAlias("showAfterEachHeat")
  private final boolean showAfterEachHeat;

  public TechFlagOptions() {
    this(
        null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
        null);
  }

  @JsonCreator
  public TechFlagOptions(
      @JsonProperty("enabled") Boolean enabled,
      @JsonProperty("lap_ahead_enabled") @JsonAlias("lapAheadEnabled") Boolean lapAheadEnabled,
      @JsonProperty("lap_ahead_percent") @JsonAlias("lapAheadPercent") Double lapAheadPercent,
      @JsonProperty("best_lap_enabled") @JsonAlias("bestLapEnabled") Boolean bestLapEnabled,
      @JsonProperty("best_lap_margin") @JsonAlias("bestLapMargin") Double bestLapMargin,
      @JsonProperty("best_lap_margin_in_seconds") @JsonAlias("bestLapMarginInSeconds")
          Boolean bestLapMarginInSeconds,
      @JsonProperty("top_group_enabled") @JsonAlias("topGroupEnabled") Boolean topGroupEnabled,
      @JsonProperty("top_group_size") @JsonAlias("topGroupSize") Integer topGroupSize,
      @JsonProperty("top_group_percent") @JsonAlias("topGroupPercent") Double topGroupPercent,
      @JsonProperty("big_gap_enabled") @JsonAlias("bigGapEnabled") Boolean bigGapEnabled,
      @JsonProperty("big_gap_percent") @JsonAlias("bigGapPercent") Double bigGapPercent,
      @JsonProperty("min_field_size") @JsonAlias("minFieldSize") Integer minFieldSize,
      @JsonProperty("pace_history_enabled") @JsonAlias("paceHistoryEnabled")
          Boolean paceHistoryEnabled,
      @JsonProperty("pace_history_percent") @JsonAlias("paceHistoryPercent")
          Double paceHistoryPercent,
      @JsonProperty("pace_history_min_races") @JsonAlias("paceHistoryMinRaces")
          Integer paceHistoryMinRaces,
      @JsonProperty("show_after_each_heat") @JsonAlias("showAfterEachHeat")
          Boolean showAfterEachHeat) {
    this.enabled = enabled != null ? enabled : false;
    this.lapAheadEnabled = lapAheadEnabled != null ? lapAheadEnabled : true;
    this.lapAheadPercent = lapAheadPercent != null ? lapAheadPercent : DEFAULT_LAP_AHEAD_PERCENT;
    this.bestLapEnabled = bestLapEnabled != null ? bestLapEnabled : true;
    this.bestLapMargin = bestLapMargin != null ? bestLapMargin : 1.5;
    this.bestLapMarginInSeconds = bestLapMarginInSeconds != null ? bestLapMarginInSeconds : false;
    this.topGroupEnabled = topGroupEnabled != null ? topGroupEnabled : true;
    this.topGroupSize = topGroupSize != null ? topGroupSize : 3;
    this.topGroupPercent = topGroupPercent != null ? topGroupPercent : DEFAULT_TOP_GROUP_PERCENT;
    this.bigGapEnabled = bigGapEnabled != null ? bigGapEnabled : true;
    this.bigGapPercent = bigGapPercent != null ? bigGapPercent : DEFAULT_BIG_GAP_PERCENT;
    this.minFieldSize = minFieldSize != null ? minFieldSize : DEFAULT_MIN_FIELD_SIZE;
    this.paceHistoryEnabled = paceHistoryEnabled != null ? paceHistoryEnabled : true;
    this.paceHistoryPercent =
        paceHistoryPercent != null ? paceHistoryPercent : DEFAULT_PACE_HISTORY_PERCENT;
    this.paceHistoryMinRaces =
        paceHistoryMinRaces != null ? paceHistoryMinRaces : DEFAULT_PACE_HISTORY_MIN_RACES;
    this.showAfterEachHeat = showAfterEachHeat != null ? showAfterEachHeat : false;
  }

  public boolean isEnabled() {
    return enabled;
  }

  public boolean isLapAheadEnabled() {
    return lapAheadEnabled;
  }

  public double getLapAheadPercent() {
    return lapAheadPercent;
  }

  public boolean isBestLapEnabled() {
    return bestLapEnabled;
  }

  public double getBestLapMargin() {
    return bestLapMargin;
  }

  public boolean isBestLapMarginInSeconds() {
    return bestLapMarginInSeconds;
  }

  public boolean isTopGroupEnabled() {
    return topGroupEnabled;
  }

  public int getTopGroupSize() {
    return topGroupSize;
  }

  public double getTopGroupPercent() {
    return topGroupPercent;
  }

  public boolean isBigGapEnabled() {
    return bigGapEnabled;
  }

  public double getBigGapPercent() {
    return bigGapPercent;
  }

  public int getMinFieldSize() {
    return minFieldSize;
  }

  public boolean isPaceHistoryEnabled() {
    return paceHistoryEnabled;
  }

  public double getPaceHistoryPercent() {
    return paceHistoryPercent;
  }

  public int getPaceHistoryMinRaces() {
    return paceHistoryMinRaces;
  }

  public boolean isShowAfterEachHeat() {
    return showAfterEachHeat;
  }

  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof TechFlagOptions)) return false;
    TechFlagOptions that = (TechFlagOptions) o;
    return enabled == that.enabled
        && lapAheadEnabled == that.lapAheadEnabled
        && Double.compare(lapAheadPercent, that.lapAheadPercent) == 0
        && bestLapEnabled == that.bestLapEnabled
        && Double.compare(bestLapMargin, that.bestLapMargin) == 0
        && bestLapMarginInSeconds == that.bestLapMarginInSeconds
        && topGroupEnabled == that.topGroupEnabled
        && topGroupSize == that.topGroupSize
        && Double.compare(topGroupPercent, that.topGroupPercent) == 0
        && bigGapEnabled == that.bigGapEnabled
        && Double.compare(bigGapPercent, that.bigGapPercent) == 0
        && minFieldSize == that.minFieldSize
        && paceHistoryEnabled == that.paceHistoryEnabled
        && Double.compare(paceHistoryPercent, that.paceHistoryPercent) == 0
        && paceHistoryMinRaces == that.paceHistoryMinRaces
        && showAfterEachHeat == that.showAfterEachHeat;
  }

  @Override
  public int hashCode() {
    return Objects.hash(
        enabled,
        lapAheadEnabled,
        lapAheadPercent,
        bestLapEnabled,
        bestLapMargin,
        bestLapMarginInSeconds,
        topGroupEnabled,
        topGroupSize,
        topGroupPercent,
        bigGapEnabled,
        bigGapPercent,
        minFieldSize,
        paceHistoryEnabled,
        paceHistoryPercent,
        paceHistoryMinRaces,
        showAfterEachHeat);
  }
}
