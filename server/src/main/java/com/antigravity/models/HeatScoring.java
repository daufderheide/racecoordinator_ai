package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

public class HeatScoring {

  public enum FinishMethod {
    Lap,
    Timed
  }

  public enum HeatRanking {
    LAP_COUNT,
    FASTEST_LAP,
    TOTAL_TIME
  }

  public enum HeatRankingTiebreaker {
    FIRST_TO_SET_TIME,
    SECOND_BEST_LAP_TIME,
    AVERAGE_LAP_TIME,
    MEDIAN_LAP_TIME,
    FASTEST_LAP_TIME
  }

  public enum AllowFinish {
    None,
    Allow,
    SingleLap,
    NoneAutoSegments,
    SingleLapAutoSegments
  }

  @JsonProperty("finish_method")
  @JsonAlias("finishMethod")
  private final FinishMethod finishMethod;

  @JsonProperty("finish_value")
  @JsonAlias("finishValue")
  private final long finishValue;

  @JsonProperty("heat_ranking")
  @JsonAlias("heatRanking")
  private final HeatRanking heatRanking;

  @JsonProperty("heat_ranking_tiebreaker")
  @JsonAlias("heatRankingTiebreaker")
  private final HeatRankingTiebreaker heatRankingTiebreaker;

  @JsonProperty("allow_finish")
  @JsonAlias("allowFinish")
  private final AllowFinish allowFinish;

  @JsonProperty("allow_finish_dnf_time")
  @JsonAlias("allowFinishDnfTime")
  private final double allowFinishDnfTime;

  public HeatScoring() {
    this.finishMethod = FinishMethod.Lap;
    this.finishValue = 15;
    this.heatRanking = HeatRanking.LAP_COUNT;
    this.heatRankingTiebreaker = HeatRankingTiebreaker.AVERAGE_LAP_TIME;
    this.allowFinish = AllowFinish.None;
    this.allowFinishDnfTime = 0.0;
  }

  public HeatScoring(
      @JsonProperty("finish_method") @JsonAlias("finishMethod") FinishMethod finishMethod,
      @JsonProperty("finish_value") @JsonAlias("finishValue") long finishValue,
      @JsonProperty("heat_ranking") @JsonAlias("heatRanking") HeatRanking heatRanking,
      @JsonProperty("heat_ranking_tiebreaker") @JsonAlias("heatRankingTiebreaker")
          HeatRankingTiebreaker heatRankingTiebreaker) {
    this(finishMethod, finishValue, heatRanking, heatRankingTiebreaker, AllowFinish.None, 0.0);
  }

  public HeatScoring(
      @JsonProperty("finish_method") @JsonAlias("finishMethod") FinishMethod finishMethod,
      @JsonProperty("finish_value") @JsonAlias("finishValue") long finishValue,
      @JsonProperty("heat_ranking") @JsonAlias("heatRanking") HeatRanking heatRanking,
      @JsonProperty("heat_ranking_tiebreaker") @JsonAlias("heatRankingTiebreaker")
          HeatRankingTiebreaker heatRankingTiebreaker,
      @JsonProperty("allow_finish") @JsonAlias("allowFinish") AllowFinish allowFinish) {
    this(finishMethod, finishValue, heatRanking, heatRankingTiebreaker, allowFinish, 0.0);
  }

  @JsonCreator
  public HeatScoring(
      @JsonProperty("finish_method") @JsonAlias("finishMethod") FinishMethod finishMethod,
      @JsonProperty("finish_value") @JsonAlias("finishValue") long finishValue,
      @JsonProperty("heat_ranking") @JsonAlias("heatRanking") HeatRanking heatRanking,
      @JsonProperty("heat_ranking_tiebreaker") @JsonAlias("heatRankingTiebreaker")
          HeatRankingTiebreaker heatRankingTiebreaker,
      @JsonProperty("allow_finish") @JsonAlias("allowFinish") AllowFinish allowFinish,
      @JsonProperty("allow_finish_dnf_time") @JsonAlias("allowFinishDnfTime")
          Double allowFinishDnfTime) {
    this.finishMethod = finishMethod != null ? finishMethod : FinishMethod.Lap;
    this.finishValue = finishValue;
    this.heatRanking = heatRanking;
    this.heatRankingTiebreaker = heatRankingTiebreaker;
    this.allowFinish = allowFinish != null ? allowFinish : AllowFinish.None;
    this.allowFinishDnfTime = allowFinishDnfTime != null ? Math.max(0.0, allowFinishDnfTime) : 0.0;
  }

  public FinishMethod getFinishMethod() {
    return finishMethod;
  }

  public long getFinishValue() {
    return finishValue;
  }

  public HeatRanking getHeatRanking() {
    return heatRanking;
  }

  public HeatRankingTiebreaker getHeatRankingTiebreaker() {
    return heatRankingTiebreaker;
  }

  public AllowFinish getAllowFinish() {
    return allowFinish;
  }

  public double getAllowFinishDnfTime() {
    return allowFinishDnfTime;
  }

  public RankingMethod toRankingMethod() {
    if (heatRanking == null) {
      return RankingMethod.LAP_COUNT;
    }
    switch (heatRanking) {
      case LAP_COUNT:
        return RankingMethod.LAP_COUNT;
      case FASTEST_LAP:
        return RankingMethod.FASTEST_LAP;
      case TOTAL_TIME:
        return RankingMethod.TOTAL_TIME;
      default:
        return RankingMethod.LAP_COUNT;
    }
  }

  public TiebreakerMethod toTiebreakerMethod() {
    if (heatRankingTiebreaker == null) {
      return TiebreakerMethod.FIRST_TO_SET_TIME;
    }
    switch (heatRankingTiebreaker) {
      case FIRST_TO_SET_TIME:
        return TiebreakerMethod.FIRST_TO_SET_TIME;
      case SECOND_BEST_LAP_TIME:
        return TiebreakerMethod.SECOND_BEST_LAP_TIME;
      case AVERAGE_LAP_TIME:
        return TiebreakerMethod.AVERAGE_LAP_TIME;
      case MEDIAN_LAP_TIME:
        return TiebreakerMethod.MEDIAN_LAP_TIME;
      case FASTEST_LAP_TIME:
        return TiebreakerMethod.FASTEST_LAP_TIME;
      default:
        return TiebreakerMethod.FIRST_TO_SET_TIME;
    }
  }
}
