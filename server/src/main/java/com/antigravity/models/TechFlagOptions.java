package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Objects;

/**
 * Tech-inspection flags on the results (#1262): which rules are on and their thresholds. The flags
 * themselves are worked out on the results page; the race only keeps the settings. Off by default.
 */
public class TechFlagOptions {

  @JsonProperty("enabled")
  private final boolean enabled;

  @JsonProperty("lap_ahead_enabled")
  @JsonAlias("lapAheadEnabled")
  private final boolean lapAheadEnabled;

  @JsonProperty("lap_ahead_laps")
  @JsonAlias("lapAheadLaps")
  private final double lapAheadLaps;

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

  @JsonProperty("top_group_laps")
  @JsonAlias("topGroupLaps")
  private final double topGroupLaps;

  @JsonProperty("big_gap_enabled")
  @JsonAlias("bigGapEnabled")
  private final boolean bigGapEnabled;

  @JsonProperty("big_gap_laps")
  @JsonAlias("bigGapLaps")
  private final double bigGapLaps;

  /** False: the flags only show once the race is over, so nobody can ease off to avoid one. */
  @JsonProperty("show_after_each_heat")
  @JsonAlias("showAfterEachHeat")
  private final boolean showAfterEachHeat;

  public TechFlagOptions() {
    this(null, null, null, null, null, null, null, null, null, null, null, null);
  }

  @JsonCreator
  public TechFlagOptions(
      @JsonProperty("enabled") Boolean enabled,
      @JsonProperty("lap_ahead_enabled") @JsonAlias("lapAheadEnabled") Boolean lapAheadEnabled,
      @JsonProperty("lap_ahead_laps") @JsonAlias("lapAheadLaps") Double lapAheadLaps,
      @JsonProperty("best_lap_enabled") @JsonAlias("bestLapEnabled") Boolean bestLapEnabled,
      @JsonProperty("best_lap_margin") @JsonAlias("bestLapMargin") Double bestLapMargin,
      @JsonProperty("best_lap_margin_in_seconds") @JsonAlias("bestLapMarginInSeconds")
          Boolean bestLapMarginInSeconds,
      @JsonProperty("top_group_enabled") @JsonAlias("topGroupEnabled") Boolean topGroupEnabled,
      @JsonProperty("top_group_size") @JsonAlias("topGroupSize") Integer topGroupSize,
      @JsonProperty("top_group_laps") @JsonAlias("topGroupLaps") Double topGroupLaps,
      @JsonProperty("big_gap_enabled") @JsonAlias("bigGapEnabled") Boolean bigGapEnabled,
      @JsonProperty("big_gap_laps") @JsonAlias("bigGapLaps") Double bigGapLaps,
      @JsonProperty("show_after_each_heat") @JsonAlias("showAfterEachHeat")
          Boolean showAfterEachHeat) {
    this.enabled = enabled != null ? enabled : false;
    this.lapAheadEnabled = lapAheadEnabled != null ? lapAheadEnabled : true;
    this.lapAheadLaps = lapAheadLaps != null ? lapAheadLaps : 1.0;
    this.bestLapEnabled = bestLapEnabled != null ? bestLapEnabled : true;
    this.bestLapMargin = bestLapMargin != null ? bestLapMargin : 1.5;
    this.bestLapMarginInSeconds = bestLapMarginInSeconds != null ? bestLapMarginInSeconds : false;
    this.topGroupEnabled = topGroupEnabled != null ? topGroupEnabled : true;
    this.topGroupSize = topGroupSize != null ? topGroupSize : 3;
    this.topGroupLaps = topGroupLaps != null ? topGroupLaps : 1.0;
    this.bigGapEnabled = bigGapEnabled != null ? bigGapEnabled : true;
    this.bigGapLaps = bigGapLaps != null ? bigGapLaps : 1.5;
    this.showAfterEachHeat = showAfterEachHeat != null ? showAfterEachHeat : false;
  }

  public boolean isEnabled() {
    return enabled;
  }

  public boolean isLapAheadEnabled() {
    return lapAheadEnabled;
  }

  public double getLapAheadLaps() {
    return lapAheadLaps;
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

  public double getTopGroupLaps() {
    return topGroupLaps;
  }

  public boolean isBigGapEnabled() {
    return bigGapEnabled;
  }

  public double getBigGapLaps() {
    return bigGapLaps;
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
        && Double.compare(lapAheadLaps, that.lapAheadLaps) == 0
        && bestLapEnabled == that.bestLapEnabled
        && Double.compare(bestLapMargin, that.bestLapMargin) == 0
        && bestLapMarginInSeconds == that.bestLapMarginInSeconds
        && topGroupEnabled == that.topGroupEnabled
        && topGroupSize == that.topGroupSize
        && Double.compare(topGroupLaps, that.topGroupLaps) == 0
        && bigGapEnabled == that.bigGapEnabled
        && Double.compare(bigGapLaps, that.bigGapLaps) == 0
        && showAfterEachHeat == that.showAfterEachHeat;
  }

  @Override
  public int hashCode() {
    return Objects.hash(
        enabled,
        lapAheadEnabled,
        lapAheadLaps,
        bestLapEnabled,
        bestLapMargin,
        bestLapMarginInSeconds,
        topGroupEnabled,
        topGroupSize,
        topGroupLaps,
        bigGapEnabled,
        bigGapLaps,
        showAfterEachHeat);
  }
}
