package com.antigravity.service;

import com.antigravity.models.EloSettings;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Season;
import com.antigravity.models.SeasonRaceRecord;
import com.antigravity.service.DriverRatings.Entry;
import com.antigravity.service.DriverRatings.Options;
import com.antigravity.service.DriverRatings.Rated;
import com.antigravity.service.DriverRatings.Rating;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Full ELO audit ledger, career highlights, head-to-head breakdown, and hypothetical matchup
 * preview built directly on {@link DriverRatings} arithmetic (#1252).
 */
public final class DriverRatingsAudit {

  public static final String STATUS_COUNTED = "COUNTED";
  public static final String STATUS_EXCLUDED_SETTING = "EXCLUDED_BY_SETTING";
  public static final String STATUS_PRACTICE_EXCLUDED = "PRACTICE_EXCLUDED";
  public static final String STATUS_BEFORE_RESET = "BEFORE_RESET";
  public static final String STATUS_TOO_FEW_ENTRIES = "TOO_FEW_ENTRIES";
  public static final String STATUS_DUPLICATE = "DUPLICATE_FINGERPRINT";

  private DriverRatingsAudit() {}

  public static final class MatchupDetail {
    @JsonProperty("opponent_kind")
    private final String opponentKind;

    @JsonProperty("opponent_id")
    private final String opponentId;

    @JsonProperty("opponent_name")
    private final String opponentName;

    @JsonProperty("opponent_rank")
    private final int opponentRank;

    @JsonProperty("opponent_pre_rating")
    private final double opponentPreRating;

    @JsonProperty("expected_score")
    private final double expectedScore;

    @JsonProperty("actual_score")
    private final double actualScore;

    @JsonProperty("delta")
    private final double delta;

    @JsonProperty("win_delta")
    private final double winDelta;

    @JsonProperty("loss_delta")
    private final double lossDelta;

    MatchupDetail(
        String opponentKind,
        String opponentId,
        String opponentName,
        int opponentRank,
        double opponentPreRating,
        double expectedScore,
        double actualScore,
        double delta,
        double winDelta,
        double lossDelta) {
      this.opponentKind = opponentKind;
      this.opponentId = opponentId;
      this.opponentName = opponentName;
      this.opponentRank = opponentRank;
      this.opponentPreRating = opponentPreRating;
      this.expectedScore = expectedScore;
      this.actualScore = actualScore;
      this.delta = delta;
      this.winDelta = winDelta;
      this.lossDelta = lossDelta;
    }

    public String getOpponentKind() {
      return opponentKind;
    }

    public String getOpponentId() {
      return opponentId;
    }

    public String getOpponentName() {
      return opponentName;
    }

    public int getOpponentRank() {
      return opponentRank;
    }

    public double getOpponentPreRating() {
      return opponentPreRating;
    }

    public double getExpectedScore() {
      return expectedScore;
    }

    public double getActualScore() {
      return actualScore;
    }

    public double getDelta() {
      return delta;
    }

    public double getWinDelta() {
      return winDelta;
    }

    public double getLossDelta() {
      return lossDelta;
    }
  }

  public static final class RaceLedgerEntry {
    @JsonProperty("rank")
    private final int rank;

    @JsonProperty("group")
    private final int group;

    @JsonProperty("kind")
    private final String kind;

    @JsonProperty("id")
    private final String id;

    @JsonProperty("name")
    private final String name;

    @JsonProperty("pre_rating")
    private final double preRating;

    @JsonProperty("delta")
    private final double delta;

    @JsonProperty("post_rating")
    private final double postRating;

    @JsonProperty("provisional")
    private final boolean provisional;

    @JsonProperty("multiplier")
    private final double multiplier;

    @JsonProperty("expected_rank")
    private final double expectedRank;

    @JsonProperty("matchups")
    private final List<MatchupDetail> matchups;

    RaceLedgerEntry(
        int rank,
        int group,
        String kind,
        String id,
        String name,
        double preRating,
        double delta,
        double postRating,
        boolean provisional,
        double multiplier,
        double expectedRank,
        List<MatchupDetail> matchups) {
      this.rank = rank;
      this.group = group;
      this.kind = kind;
      this.id = id;
      this.name = name;
      this.preRating = preRating;
      this.delta = delta;
      this.postRating = postRating;
      this.provisional = provisional;
      this.multiplier = multiplier;
      this.expectedRank = expectedRank;
      this.matchups = matchups;
    }

    public int getRank() {
      return rank;
    }

    public int getGroup() {
      return group;
    }

    public String getKind() {
      return kind;
    }

    public String getId() {
      return id;
    }

    public String getName() {
      return name;
    }

    public double getPreRating() {
      return preRating;
    }

    public double getDelta() {
      return delta;
    }

    public double getPostRating() {
      return postRating;
    }

    public boolean isProvisional() {
      return provisional;
    }

    public double getMultiplier() {
      return multiplier;
    }

    public double getExpectedRank() {
      return expectedRank;
    }

    public List<MatchupDetail> getMatchups() {
      return matchups;
    }
  }

  public static final class RaceLedger {
    @JsonProperty("history_id")
    private final String historyId;

    @JsonProperty("race_id")
    private final String raceId;

    @JsonProperty("race_name")
    private final String raceName;

    @JsonProperty("timestamp")
    private final long timestamp;

    @JsonProperty("demo")
    private final boolean demo;

    @JsonProperty("status")
    private final String status;

    @JsonProperty("excluded_by_setting")
    private final boolean excludedBySetting;

    @JsonProperty("can_toggle_exclusion")
    private final boolean canToggleExclusion;

    @JsonProperty("group_count")
    private final int groupCount;

    @JsonProperty("entry_count")
    private final int entryCount;

    @JsonProperty("base_k_factor")
    private final double baseKFactor;

    @JsonProperty("source_track_name")
    private final String sourceTrackName;

    @JsonProperty("entries")
    private final List<RaceLedgerEntry> entries;

    RaceLedger(
        String historyId,
        String raceId,
        String raceName,
        long timestamp,
        boolean demo,
        String status,
        boolean excludedBySetting,
        boolean canToggleExclusion,
        int groupCount,
        int entryCount,
        double baseKFactor,
        String sourceTrackName,
        List<RaceLedgerEntry> entries) {
      this.historyId = historyId;
      this.raceId = raceId;
      this.raceName = raceName;
      this.timestamp = timestamp;
      this.demo = demo;
      this.status = status;
      this.excludedBySetting = excludedBySetting;
      this.canToggleExclusion = canToggleExclusion;
      this.groupCount = groupCount;
      this.entryCount = entryCount;
      this.baseKFactor = baseKFactor;
      this.sourceTrackName = sourceTrackName;
      this.entries = entries;
    }

    public String getHistoryId() {
      return historyId;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getRaceName() {
      return raceName;
    }

    public long getTimestamp() {
      return timestamp;
    }

    public boolean isDemo() {
      return demo;
    }

    public String getStatus() {
      return status;
    }

    public boolean isExcludedBySetting() {
      return excludedBySetting;
    }

    public boolean isCanToggleExclusion() {
      return canToggleExclusion;
    }

    public int getGroupCount() {
      return groupCount;
    }

    public int getEntryCount() {
      return entryCount;
    }

    public double getBaseKFactor() {
      return baseKFactor;
    }

    public String getSourceTrackName() {
      return sourceTrackName;
    }

    public List<RaceLedgerEntry> getEntries() {
      return entries;
    }
  }

  public static final class AuditPoint {
    @JsonProperty("timestamp")
    private final long timestamp;

    @JsonProperty("race_history_id")
    private final String raceHistoryId;

    @JsonProperty("race_id")
    private final String raceId;

    @JsonProperty("race_name")
    private final String raceName;

    @JsonProperty("rank")
    private final int rank;

    @JsonProperty("field_size")
    private final int fieldSize;

    @JsonProperty("pre_rating")
    private final double preRating;

    @JsonProperty("delta")
    private final double delta;

    @JsonProperty("rating")
    private final double rating;

    @JsonProperty("provisional")
    private final boolean provisional;

    @JsonProperty("multiplier")
    private final double multiplier;

    AuditPoint(
        long timestamp,
        String raceHistoryId,
        String raceId,
        String raceName,
        int rank,
        int fieldSize,
        double preRating,
        double delta,
        double rating,
        boolean provisional,
        double multiplier) {
      this.timestamp = timestamp;
      this.raceHistoryId = raceHistoryId;
      this.raceId = raceId;
      this.raceName = raceName;
      this.rank = rank;
      this.fieldSize = fieldSize;
      this.preRating = preRating;
      this.delta = delta;
      this.rating = rating;
      this.provisional = provisional;
      this.multiplier = multiplier;
    }

    public long getTimestamp() {
      return timestamp;
    }

    public String getRaceHistoryId() {
      return raceHistoryId;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getRaceName() {
      return raceName;
    }

    public int getRank() {
      return rank;
    }

    public int getFieldSize() {
      return fieldSize;
    }

    public double getPreRating() {
      return preRating;
    }

    public double getDelta() {
      return delta;
    }

    public double getRating() {
      return rating;
    }

    public boolean isProvisional() {
      return provisional;
    }

    public double getMultiplier() {
      return multiplier;
    }
  }

  public static final class HeadToHeadRecord {
    @JsonProperty("opponent_kind")
    private final String opponentKind;

    @JsonProperty("opponent_id")
    private final String opponentId;

    @JsonProperty("opponent_name")
    private String opponentName;

    @JsonProperty("races")
    private int races;

    @JsonProperty("wins")
    private int wins;

    @JsonProperty("losses")
    private int losses;

    @JsonProperty("draws")
    private int draws;

    @JsonProperty("net_elo_delta")
    private double netEloDelta;

    HeadToHeadRecord(String opponentKind, String opponentId, String opponentName) {
      this.opponentKind = opponentKind;
      this.opponentId = opponentId;
      this.opponentName = opponentName;
    }

    public String getOpponentKind() {
      return opponentKind;
    }

    public String getOpponentId() {
      return opponentId;
    }

    public String getOpponentName() {
      return opponentName;
    }

    public int getRaces() {
      return races;
    }

    public int getWins() {
      return wins;
    }

    public int getLosses() {
      return losses;
    }

    public int getDraws() {
      return draws;
    }

    public double getNetEloDelta() {
      return DriverRatings.round1(netEloDelta);
    }
  }

  public static final class DriverAuditRow {
    @JsonProperty("position")
    private int position;

    @JsonProperty("kind")
    private final String kind;

    @JsonProperty("id")
    private final String id;

    @JsonProperty("name")
    private String name;

    @JsonProperty("rating")
    private double rating;

    @JsonProperty("starting_rating")
    private final double startingRating;

    @JsonProperty("races")
    private int races;

    @JsonProperty("wins")
    private int wins;

    @JsonProperty("podiums")
    private int podiums;

    @JsonProperty("last_change")
    private double lastChange;

    @JsonProperty("last_raced")
    private long lastRaced;

    @JsonProperty("provisional")
    private boolean provisional;

    @JsonProperty("peak_rating")
    private double peakRating;

    @JsonProperty("peak_race_id")
    private String peakRaceId;

    @JsonProperty("peak_race_name")
    private String peakRaceName;

    @JsonProperty("peak_timestamp")
    private long peakTimestamp;

    @JsonProperty("lowest_rating")
    private double lowestRating;

    @JsonProperty("lowest_race_id")
    private String lowestRaceId;

    @JsonProperty("lowest_race_name")
    private String lowestRaceName;

    @JsonProperty("lowest_timestamp")
    private long lowestTimestamp;

    @JsonProperty("best_gain")
    private double bestGain;

    @JsonProperty("best_gain_race_name")
    private String bestGainRaceName;

    @JsonProperty("best_gain_timestamp")
    private long bestGainTimestamp;

    @JsonProperty("worst_loss")
    private double worstLoss;

    @JsonProperty("worst_loss_race_name")
    private String worstLossRaceName;

    @JsonProperty("worst_loss_timestamp")
    private long worstLossTimestamp;

    @JsonProperty("biggest_upset_prob")
    private double biggestUpsetProb = 1.0;

    @JsonProperty("biggest_upset_race_name")
    private String biggestUpsetRaceName;

    @JsonProperty("actual_matchup_wins")
    private double actualMatchupWins;

    @JsonProperty("expected_matchup_wins")
    private double expectedMatchupWins;

    @JsonProperty("matchup_count")
    private int matchupCount;

    @JsonProperty("history")
    private final List<AuditPoint> history = new ArrayList<>();

    private final transient Map<String, HeadToHeadRecord> h2hMap = new HashMap<>();

    @JsonProperty("h2h_records")
    private List<HeadToHeadRecord> h2hRecords = new ArrayList<>();

    DriverAuditRow(String kind, String id, String name, double startRating) {
      this.kind = kind;
      this.id = id;
      this.name = name;
      this.rating = startRating;
      this.startingRating = startRating;
      this.peakRating = startRating;
      this.lowestRating = startRating;
    }

    public int getPosition() {
      return position;
    }

    public String getKind() {
      return kind;
    }

    public String getId() {
      return id;
    }

    public String getName() {
      return name;
    }

    public double getRating() {
      return rating;
    }

    public double getStartingRating() {
      return startingRating;
    }

    @JsonProperty("net_change")
    public double getNetChange() {
      return DriverRatings.round1(rating - startingRating);
    }

    public int getRaces() {
      return races;
    }

    public int getWins() {
      return wins;
    }

    public int getPodiums() {
      return podiums;
    }

    public double getLastChange() {
      return lastChange;
    }

    public long getLastRaced() {
      return lastRaced;
    }

    public boolean isProvisional() {
      return provisional;
    }

    public double getPeakRating() {
      return DriverRatings.round1(peakRating);
    }

    public String getPeakRaceId() {
      return peakRaceId;
    }

    public String getPeakRaceName() {
      return peakRaceName;
    }

    public long getPeakTimestamp() {
      return peakTimestamp;
    }

    public double getLowestRating() {
      return DriverRatings.round1(lowestRating);
    }

    public String getLowestRaceId() {
      return lowestRaceId;
    }

    public String getLowestRaceName() {
      return lowestRaceName;
    }

    public long getLowestTimestamp() {
      return lowestTimestamp;
    }

    public double getBestGain() {
      return DriverRatings.round1(bestGain);
    }

    public String getBestGainRaceName() {
      return bestGainRaceName;
    }

    public long getBestGainTimestamp() {
      return bestGainTimestamp;
    }

    public double getWorstLoss() {
      return DriverRatings.round1(worstLoss);
    }

    public String getWorstLossRaceName() {
      return worstLossRaceName;
    }

    public long getWorstLossTimestamp() {
      return worstLossTimestamp;
    }

    public double getBiggestUpsetProb() {
      return biggestUpsetProb < 1.0 ? biggestUpsetProb : 1.0;
    }

    public String getBiggestUpsetRaceName() {
      return biggestUpsetRaceName;
    }

    public double getActualMatchupWins() {
      return DriverRatings.round1(actualMatchupWins);
    }

    public double getExpectedMatchupWins() {
      return DriverRatings.round1(expectedMatchupWins);
    }

    public int getMatchupCount() {
      return matchupCount;
    }

    public List<AuditPoint> getHistory() {
      return history;
    }

    public List<HeadToHeadRecord> getH2hRecords() {
      return h2hRecords;
    }
  }

  public static final class RaceScopeSummary {
    @JsonProperty("race_id")
    private final String raceId;

    @JsonProperty("race_name")
    private final String raceName;

    @JsonProperty("real_count")
    private int realCount;

    @JsonProperty("demo_count")
    private int demoCount;

    @JsonProperty("excluded")
    private final boolean excluded;

    @JsonProperty("can_toggle_exclusion")
    private final boolean canToggleExclusion;

    @JsonProperty("last_raced")
    private long lastRaced;

    private long lastRealRaced;
    private long lastDemoRaced;

    @JsonProperty("reset_at")
    private final long resetAt;

    RaceScopeSummary(
        String raceId,
        String raceName,
        boolean excluded,
        boolean canToggleExclusion,
        long resetAt) {
      this.raceId = raceId;
      this.raceName = raceName;
      this.excluded = excluded;
      this.canToggleExclusion = canToggleExclusion;
      this.resetAt = resetAt;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getRaceName() {
      return raceName;
    }

    public int getRealCount() {
      return realCount;
    }

    public int getDemoCount() {
      return demoCount;
    }

    public boolean isExcluded() {
      return excluded;
    }

    public boolean isCanToggleExclusion() {
      return canToggleExclusion;
    }

    public long getLastRaced() {
      return lastRaced;
    }

    long lastRacedFor(boolean demo) {
      return demo ? lastDemoRaced : lastRealRaced;
    }

    public long getResetAt() {
      return resetAt;
    }
  }

  public static final class SeasonScopeSummary {
    @JsonProperty("season_id")
    private final String seasonId;

    @JsonProperty("season_name")
    private final String seasonName;

    @JsonProperty("drops")
    private final int drops;

    @JsonProperty("race_count")
    private final int raceCount;

    @JsonProperty("reset_at")
    private final long resetAt;

    @JsonProperty("last_raced")
    private final long lastRaced;

    public SeasonScopeSummary(
        String seasonId, String seasonName, int drops, int raceCount, long resetAt) {
      this(seasonId, seasonName, drops, raceCount, resetAt, 0L);
    }

    public SeasonScopeSummary(
        String seasonId,
        String seasonName,
        int drops,
        int raceCount,
        long resetAt,
        long lastRaced) {
      this.seasonId = seasonId;
      this.seasonName = seasonName;
      this.drops = drops;
      this.raceCount = raceCount;
      this.resetAt = resetAt;
      this.lastRaced = lastRaced;
    }

    public String getSeasonId() {
      return seasonId;
    }

    public String getSeasonName() {
      return seasonName;
    }

    public int getDrops() {
      return drops;
    }

    public int getRaceCount() {
      return raceCount;
    }

    public long getResetAt() {
      return resetAt;
    }

    public long getLastRaced() {
      return lastRaced;
    }
  }

  public static final class ExplorerResponse {
    @JsonProperty("scope")
    private final String scope;

    @JsonProperty("demo")
    private final boolean demo;

    @JsonProperty("race_id")
    private final String raceId;

    @JsonProperty("season_id")
    private final String seasonId;

    @JsonProperty("reset_at")
    private final long resetAt;

    @JsonProperty("counted_races_count")
    private final int countedRacesCount;

    @JsonProperty("total_races_count")
    private final int totalRacesCount;

    @JsonProperty("settings")
    private final EloSettings settings;

    @JsonProperty("races")
    private final List<RaceScopeSummary> races;

    @JsonProperty("seasons")
    private final List<SeasonScopeSummary> seasons;

    @JsonProperty("rankings")
    private final List<DriverAuditRow> rankings;

    @JsonProperty("race_ledgers")
    private final List<RaceLedger> raceLedgers;

    ExplorerResponse(
        String scope,
        boolean demo,
        String raceId,
        String seasonId,
        long resetAt,
        int countedRacesCount,
        int totalRacesCount,
        EloSettings settings,
        List<RaceScopeSummary> races,
        List<SeasonScopeSummary> seasons,
        List<DriverAuditRow> rankings,
        List<RaceLedger> raceLedgers) {
      this.scope = scope;
      this.demo = demo;
      this.raceId = raceId;
      this.seasonId = seasonId;
      this.resetAt = resetAt;
      this.countedRacesCount = countedRacesCount;
      this.totalRacesCount = totalRacesCount;
      this.settings = settings;
      this.races = races;
      this.seasons = seasons;
      this.rankings = rankings;
      this.raceLedgers = raceLedgers;
    }

    public String getScope() {
      return scope;
    }

    public boolean isDemo() {
      return demo;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getSeasonId() {
      return seasonId;
    }

    public long getResetAt() {
      return resetAt;
    }

    public int getCountedRacesCount() {
      return countedRacesCount;
    }

    public int getTotalRacesCount() {
      return totalRacesCount;
    }

    public EloSettings getSettings() {
      return settings;
    }

    public List<RaceScopeSummary> getRaces() {
      return races;
    }

    public List<SeasonScopeSummary> getSeasons() {
      return seasons;
    }

    public List<DriverAuditRow> getRankings() {
      return rankings;
    }

    public List<RaceLedger> getRaceLedgers() {
      return raceLedgers;
    }
  }

  public static final class PreviewEntrantRequest {
    @JsonProperty("kind")
    private String kind = DriverRatings.KIND_DRIVER;

    @JsonProperty("id")
    private String id;

    @JsonProperty("name")
    private String name;

    @JsonProperty("rating")
    private Double rating;

    @JsonProperty("provisional")
    private Boolean provisional;

    public PreviewEntrantRequest() {}

    public PreviewEntrantRequest(
        String kind, String id, String name, Double rating, Boolean provisional) {
      this.kind = kind != null ? kind : DriverRatings.KIND_DRIVER;
      this.id = id;
      this.name = name;
      this.rating = rating;
      this.provisional = provisional;
    }

    public String getKind() {
      return kind;
    }

    public String getId() {
      return id;
    }

    public String getName() {
      return name;
    }

    public Double getRating() {
      return rating;
    }

    public Boolean getProvisional() {
      return provisional;
    }
  }

  public static final class PreviewEntrantResult {
    @JsonProperty("kind")
    private final String kind;

    @JsonProperty("id")
    private final String id;

    @JsonProperty("name")
    private final String name;

    @JsonProperty("rating")
    private final double rating;

    @JsonProperty("provisional")
    private final boolean provisional;

    @JsonProperty("multiplier")
    private final double multiplier;

    @JsonProperty("win_all_delta")
    private final double winAllDelta;

    @JsonProperty("lose_all_delta")
    private final double loseAllDelta;

    @JsonProperty("expected_rank")
    private final double expectedRank;

    @JsonProperty("avg_expected_win_rate")
    private final double avgExpectedWinRate;

    @JsonProperty("matchups")
    private final List<MatchupDetail> matchups;

    PreviewEntrantResult(
        String kind,
        String id,
        String name,
        double rating,
        boolean provisional,
        double multiplier,
        double winAllDelta,
        double loseAllDelta,
        double expectedRank,
        double avgExpectedWinRate,
        List<MatchupDetail> matchups) {
      this.kind = kind;
      this.id = id;
      this.name = name;
      this.rating = rating;
      this.provisional = provisional;
      this.multiplier = multiplier;
      this.winAllDelta = winAllDelta;
      this.loseAllDelta = loseAllDelta;
      this.expectedRank = expectedRank;
      this.avgExpectedWinRate = avgExpectedWinRate;
      this.matchups = matchups;
    }

    public String getKind() {
      return kind;
    }

    public String getId() {
      return id;
    }

    public String getName() {
      return name;
    }

    public double getRating() {
      return rating;
    }

    public boolean isProvisional() {
      return provisional;
    }

    public double getMultiplier() {
      return multiplier;
    }

    public double getWinAllDelta() {
      return winAllDelta;
    }

    public double getLoseAllDelta() {
      return loseAllDelta;
    }

    public double getExpectedRank() {
      return expectedRank;
    }

    public double getAvgExpectedWinRate() {
      return avgExpectedWinRate;
    }

    public List<MatchupDetail> getMatchups() {
      return matchups;
    }
  }

  public static final class PreviewResponse {
    @JsonProperty("k_factor")
    @JsonAlias("kFactor")
    private final double kFactor;

    @JsonProperty("entrants")
    private final List<PreviewEntrantResult> entrants;

    PreviewResponse(double kFactor, List<PreviewEntrantResult> entrants) {
      this.kFactor = kFactor;
      this.entrants = entrants;
    }

    public double getKFactor() {
      return kFactor;
    }

    public List<PreviewEntrantResult> getEntrants() {
      return entrants;
    }
  }

  /** Computes complete explorer rankings, career analytics, and chronological race ledgers. */
  public static ExplorerResponse computeExplorer(
      String scope,
      List<RaceHistoryRecord> candidates,
      Options options,
      EloSettings settings,
      Set<String> existingRaceIds,
      List<RaceScopeSummary> availableRaces,
      List<SeasonScopeSummary> availableSeasons) {
    return computeExplorer(
        scope,
        candidates,
        options,
        settings,
        existingRaceIds,
        availableRaces,
        availableSeasons,
        options != null ? options.getSeasonId() : null);
  }

  private static ExplorerResponse computeExplorer(
      String scope,
      List<RaceHistoryRecord> candidates,
      Options options,
      EloSettings settings,
      Set<String> existingRaceIds,
      List<RaceScopeSummary> availableRaces,
      List<SeasonScopeSummary> availableSeasons,
      String responseSeasonId) {
    Options o = options != null ? options.copy() : new Options();
    EloSettings effectiveSettings = settings != null ? settings : EloSettings.defaults();
    String normScope = scope != null ? scope : "overall";

    List<RaceHistoryRecord> sorted = sortCandidates(candidates, o);
    Map<String, DriverAuditRow> rows = new LinkedHashMap<>();
    List<RaceLedger> ledgers = new ArrayList<>();
    Set<String> seenFingerprints = new HashSet<>();
    int counted = 0;

    for (RaceHistoryRecord r : sorted) {
      String status = classifyRecord(r, o, seenFingerprints);
      List<Entry> entries = DriverRatings.entriesOf(r, o);
      if (STATUS_COUNTED.equals(status) && !hasValidGroupSize(entries, o)) {
        status = STATUS_TOO_FEW_ENTRIES;
      }
      if (STATUS_COUNTED.equals(status)) {
        counted++;
      }
      RaceLedger ledger = buildAndApplyLedger(r, entries, status, rows, o, existingRaceIds);
      ledgers.add(ledger);
    }

    List<DriverAuditRow> out = finalizeRows(rows, o);
    return new ExplorerResponse(
        normScope,
        o.isDemo(),
        o.getRaceId(),
        responseSeasonId,
        o.getAfterTimestamp(),
        counted,
        sorted.size(),
        effectiveSettings,
        availableRaces != null ? availableRaces : new ArrayList<>(),
        availableSeasons != null ? availableSeasons : new ArrayList<>(),
        out,
        ledgers);
  }

  /** Computes explorer response for a saved or posted {@link Season}. */
  public static ExplorerResponse computeSeasonExplorer(
      Season season,
      List<RaceHistoryRecord> realHistory,
      List<RaceHistoryRecord> demoHistory,
      Options options,
      EloSettings settings,
      Set<String> existingRaceIds,
      List<RaceScopeSummary> availableRaces,
      List<SeasonScopeSummary> availableSeasons) {
    Options eff = options != null ? options.copy() : new Options();
    eff.withAnyDemoScope(true).withSeason(null).withRace(null);
    List<RaceHistoryRecord> candidates =
        season != null && season.getRaces() != null && !season.getRaces().isEmpty()
            ? DriverRatings.resolveSeasonHistory(season, realHistory, demoHistory)
            : new ArrayList<>();
    String seasonId = season != null ? season.getEntityId() : null;
    return computeExplorer(
        "season",
        candidates,
        eff,
        settings,
        existingRaceIds,
        availableRaces,
        availableSeasons,
        seasonId);
  }

  /**
   * Collects unique race scopes present across real and demo histories + active race exclusions.
   */
  public static List<RaceScopeSummary> summarizeRaceScopes(
      List<RaceHistoryRecord> realHistory,
      List<RaceHistoryRecord> demoHistory,
      Map<String, Boolean> excludedNow,
      EloSettings settings,
      boolean demoScope) {
    Map<String, RaceScopeSummary> byId = new LinkedHashMap<>();
    collectRaceScopes(byId, realHistory, false, excludedNow, settings, demoScope);
    collectRaceScopes(byId, demoHistory, true, excludedNow, settings, demoScope);
    List<RaceScopeSummary> list = new ArrayList<>(byId.values());
    list.sort(
        Comparator.comparingLong((RaceScopeSummary r) -> r.lastRacedFor(demoScope))
            .reversed()
            .thenComparing(Comparator.comparingLong(RaceScopeSummary::getLastRaced).reversed())
            .thenComparing(RaceScopeSummary::getRaceName, String.CASE_INSENSITIVE_ORDER));
    return list;
  }

  /** Computes the most recent race timestamp recorded in {@code season}. */
  public static long seasonLastRaced(
      Season season, List<RaceHistoryRecord> realHistory, List<RaceHistoryRecord> demoHistory) {
    if (season == null || season.getRaces() == null || season.getRaces().isEmpty()) {
      return 0L;
    }
    long maxTs = 0L;
    for (SeasonRaceRecord sr : season.getRaces()) {
      if (sr != null && sr.getTimestamp() > maxTs) {
        maxTs = sr.getTimestamp();
      }
    }
    List<RaceHistoryRecord> resolved =
        DriverRatings.resolveSeasonHistory(season, realHistory, demoHistory);
    for (RaceHistoryRecord rec : resolved) {
      if (rec != null) {
        long ts = DriverRatings.timeOf(rec);
        if (ts > maxTs) {
          maxTs = ts;
        }
      }
    }
    return maxTs;
  }

  /** Summarizes saved seasons sorted by most recently run first. */
  public static List<SeasonScopeSummary> summarizeSeasonScopes(
      List<Season> seasons,
      EloSettings settings,
      List<RaceHistoryRecord> realHistory,
      List<RaceHistoryRecord> demoHistory) {
    List<SeasonScopeSummary> out = new ArrayList<>();
    if (seasons == null) return out;
    for (Season s : seasons) {
      if (s == null) continue;
      int count = s.getRaces() != null ? s.getRaces().size() : 0;
      long lastRaced = seasonLastRaced(s, realHistory, demoHistory);
      out.add(
          new SeasonScopeSummary(
              s.getEntityId(),
              s.getName(),
              s.getDrops(),
              count,
              settings != null ? settings.effectiveSeasonResetAt(s.getEntityId()) : 0L,
              lastRaced));
    }
    out.sort(
        Comparator.comparingLong(SeasonScopeSummary::getLastRaced)
            .reversed()
            .thenComparing(
                (SeasonScopeSummary a, SeasonScopeSummary b) ->
                    Boolean.compare(b.getRaceCount() > 0, a.getRaceCount() > 0))
            .thenComparing(SeasonScopeSummary::getSeasonName, String.CASE_INSENSITIVE_ORDER));
    return out;
  }

  /**
   * Resolves the requested {@code seasonId}, or defaults to the most recently run season when no
   * valid season has been viewed.
   */
  public static Season findTargetSeason(
      List<Season> seasons,
      String seasonId,
      List<RaceHistoryRecord> realHistory,
      List<RaceHistoryRecord> demoHistory) {
    if (seasons == null || seasons.isEmpty()) return null;
    if (seasonId != null && !seasonId.trim().isEmpty()) {
      String trimmed = seasonId.trim();
      for (Season s : seasons) {
        if (s != null && trimmed.equals(s.getEntityId())) {
          return s;
        }
      }
    }
    Season best = null;
    long bestTs = -1L;
    boolean bestHasRaces = false;
    for (Season s : seasons) {
      if (s == null) continue;
      boolean hasRaces = s.getRaces() != null && !s.getRaces().isEmpty();
      long ts = seasonLastRaced(s, realHistory, demoHistory);
      if (best == null
          || ts > bestTs
          || (ts == bestTs && hasRaces && !bestHasRaces)
          || (ts == bestTs
              && hasRaces == bestHasRaces
              && s.getName().compareToIgnoreCase(best.getName()) < 0)) {
        best = s;
        bestTs = ts;
        bestHasRaces = hasRaces;
      }
    }
    return best;
  }

  /** Simulates expected scores and hypothetical win/loss ELO stakes for any lineup. */
  public static PreviewResponse previewMatchups(
      List<PreviewEntrantRequest> requests, List<Rating> currentRatings, Options options) {
    Options o = options != null ? options : new Options();
    Map<String, Rating> byKey = new HashMap<>();
    if (currentRatings != null) {
      for (Rating r : currentRatings) {
        byKey.put(r.getKind() + ":" + r.getId(), r);
      }
    }

    List<PreviewEntrantResult> results = new ArrayList<>();
    if (requests == null || requests.size() < 2) {
      return new PreviewResponse(o.getKFactor(), results);
    }

    int n = requests.size();
    double[] ratings = new double[n];
    boolean[] prov = new boolean[n];
    double[] mult = new double[n];
    String[] names = new String[n];
    String[] kinds = new String[n];
    String[] ids = new String[n];

    for (int i = 0; i < n; i++) {
      PreviewEntrantRequest req = requests.get(i);
      kinds[i] = req.getKind() != null ? req.getKind() : DriverRatings.KIND_DRIVER;
      ids[i] = req.getId() != null ? req.getId() : ("custom-" + i);
      Rating existing = byKey.get(kinds[i] + ":" + ids[i]);
      names[i] =
          req.getName() != null && !req.getName().trim().isEmpty()
              ? req.getName().trim()
              : (existing != null ? existing.getName() : ids[i]);
      ratings[i] =
          req.getRating() != null
              ? req.getRating()
              : (existing != null ? existing.getRating() : o.getStartRating());
      boolean isProv =
          req.getProvisional() != null
              ? req.getProvisional()
              : (existing != null
                  ? existing.getRaces() < o.getProvisionalRaces()
                  : o.getProvisionalRaces() > 0);
      prov[i] = isProv;
      mult[i] = isProv ? o.getProvisionalMultiplier() : 1.0;
    }

    double kPerOpp = o.getKFactor() / (n - 1);
    for (int i = 0; i < n; i++) {
      double winAll = 0;
      double loseAll = 0;
      double expSum = 0;
      double expRank = 1.0;
      List<MatchupDetail> details = new ArrayList<>();
      for (int j = 0; j < n; j++) {
        if (i == j) continue;
        double exp = DriverRatings.expected(ratings[i], ratings[j]);
        expSum += exp;
        expRank += (1.0 - exp);
        double wDelta = kPerOpp * (1.0 - exp) * mult[i];
        double lDelta = kPerOpp * (0.0 - exp) * mult[i];
        winAll += wDelta;
        loseAll += lDelta;
        details.add(
            new MatchupDetail(
                kinds[j],
                ids[j],
                names[j],
                0,
                DriverRatings.round1(ratings[j]),
                exp,
                0.0,
                0.0,
                DriverRatings.round1(wDelta),
                DriverRatings.round1(lDelta)));
      }
      results.add(
          new PreviewEntrantResult(
              kinds[i],
              ids[i],
              names[i],
              DriverRatings.round1(ratings[i]),
              prov[i],
              mult[i],
              DriverRatings.round1(winAll),
              DriverRatings.round1(loseAll),
              Math.round(expRank * 10.0) / 10.0,
              expSum / (n - 1),
              details));
    }

    return new PreviewResponse(o.getKFactor(), results);
  }

  private static List<RaceHistoryRecord> sortCandidates(
      List<RaceHistoryRecord> candidates, Options o) {
    List<RaceHistoryRecord> filtered = new ArrayList<>();
    if (candidates == null) {
      return filtered;
    }
    for (RaceHistoryRecord r : candidates) {
      if (r == null || r.isEventSummary() || r.getDrivers() == null) continue;
      if (!o.isAnyDemoScope() && r.isDemo() != o.isDemo()) continue;
      if (o.getSeasonId() != null && !o.getSeasonId().equals(r.getSeasonEntityId())) continue;
      if (o.getRaceId() != null && !o.getRaceId().equals(DriverRatings.raceIdOf(r))) continue;
      filtered.add(r);
    }
    filtered.sort(Comparator.comparingLong(DriverRatings::timeOf));
    return filtered;
  }

  private static String classifyRecord(
      RaceHistoryRecord r, Options o, Set<String> seenFingerprints) {
    String fingerprint = r.getPackageFingerprint();
    if (fingerprint != null && !fingerprint.isEmpty() && !seenFingerprints.add(fingerprint)) {
      return STATUS_DUPLICATE;
    }
    if (DriverRatings.excluded(r, o)) {
      String id = DriverRatings.raceIdOf(r);
      Boolean now = id != null ? o.getExcludedNow().get(id) : null;
      Race saved = r.getModel();
      if (now == null && saved != null && saved.isPractice()) {
        return STATUS_PRACTICE_EXCLUDED;
      }
      return STATUS_EXCLUDED_SETTING;
    }
    if (o.getAfterTimestamp() > 0 && DriverRatings.timeOf(r) < o.getAfterTimestamp()) {
      return STATUS_BEFORE_RESET;
    }
    return STATUS_COUNTED;
  }

  private static boolean hasValidGroupSize(List<Entry> entries, Options o) {
    for (List<Entry> part : DriverRatings.split(entries, o)) {
      if (part.size() >= 2) {
        return true;
      }
    }
    return false;
  }

  private static RaceLedger buildAndApplyLedger(
      RaceHistoryRecord record,
      List<Entry> entries,
      String status,
      Map<String, DriverAuditRow> rows,
      Options o,
      Set<String> existingRaceIds) {
    long when = DriverRatings.timeOf(record);
    String histId = record.getId() != null ? record.getId() : String.valueOf(when);
    String raceId = DriverRatings.raceIdOf(record);
    String raceName = DriverRatings.raceNameOf(record, histId);
    boolean canToggle =
        existingRaceIds != null && raceId != null && existingRaceIds.contains(raceId);
    boolean excludedNow = DriverRatings.excluded(record, o);

    Collection<List<Entry>> parts = DriverRatings.split(entries, o);
    List<RaceLedgerEntry> ledgerEntries = new ArrayList<>();

    if (!STATUS_COUNTED.equals(status)) {
      appendUnratedEntries(entries, rows, o, ledgerEntries);
    } else {
      int bestRank = Integer.MAX_VALUE;
      for (Entry e : entries) {
        bestRank = Math.min(bestRank, e.rank);
      }
      for (List<Entry> part : parts) {
        if (part.size() < 2) {
          appendUnratedEntries(part, rows, o, ledgerEntries);
          continue;
        }
        applyGroupAndRecord(histId, raceId, raceName, when, part, bestRank, rows, o, ledgerEntries);
      }
    }

    ledgerEntries.sort(Comparator.comparingInt(RaceLedgerEntry::getRank));
    return new RaceLedger(
        histId,
        raceId,
        raceName,
        when,
        record.isDemo(),
        status,
        excludedNow,
        canToggle,
        parts.size(),
        entries.size(),
        o.getKFactor(),
        record.getSourceTrackName(),
        ledgerEntries);
  }

  private static void appendUnratedEntries(
      List<Entry> entries, Map<String, DriverAuditRow> rows, Options o, List<RaceLedgerEntry> out) {
    for (Entry e : entries) {
      for (Rated x : e.rated) {
        DriverAuditRow existing = rows.get(x.key());
        double pre = existing != null ? existing.rating : o.getStartRating();
        out.add(
            new RaceLedgerEntry(
                e.rank,
                e.group,
                x.kind,
                x.id,
                x.name,
                DriverRatings.round1(pre),
                0.0,
                DriverRatings.round1(pre),
                false,
                1.0,
                0.0,
                new ArrayList<>()));
      }
    }
  }

  private static void applyGroupAndRecord(
      String histId,
      String raceId,
      String raceName,
      long when,
      List<Entry> part,
      int bestRank,
      Map<String, DriverAuditRow> rows,
      Options o,
      List<RaceLedgerEntry> ledgerEntries) {
    int n = part.size();
    double[] before = new double[n];
    for (int i = 0; i < n; i++) {
      double sum = 0;
      for (Rated x : part.get(i).rated) {
        sum += rowOf(rows, x, o).rating;
      }
      before[i] = sum / part.get(i).rated.size();
    }

    double kPerOpp = o.getKFactor() / (n - 1);
    for (int i = 0; i < n; i++) {
      Entry ei = part.get(i);
      double baseChange = 0;
      double expectedRank = 1.0;
      for (int j = 0; j < n; j++) {
        if (i == j) continue;
        double exp = DriverRatings.expected(before[i], before[j]);
        double act = DriverRatings.score(ei.rank, part.get(j).rank);
        baseChange += kPerOpp * (act - exp);
        expectedRank += (1.0 - exp);
      }

      for (Rated x : ei.rated) {
        DriverAuditRow row = rowOf(rows, x, o);
        boolean prov = row.races < o.getProvisionalRaces();
        double multiplier = prov ? o.getProvisionalMultiplier() : 1.0;
        double pre = row.rating;
        double delta = baseChange * multiplier;
        row.lastChange = delta;
        row.rating += delta;
        row.races++;
        if (ei.rank == bestRank) row.wins++;
        if (ei.rank <= bestRank + 2) row.podiums++;
        if (when >= row.lastRaced) {
          row.lastRaced = when;
          row.name = x.name;
        }
        updateExtremes(row, raceId, raceName, when, delta);

        List<MatchupDetail> matchups =
            recordMatchupsForRated(row, ei, i, part, before, kPerOpp, multiplier, raceName);
        row.history.add(
            new AuditPoint(
                when,
                histId,
                raceId,
                raceName,
                ei.rank,
                n,
                DriverRatings.round1(pre),
                DriverRatings.round1(delta),
                DriverRatings.round1(row.rating),
                prov,
                multiplier));
        ledgerEntries.add(
            new RaceLedgerEntry(
                ei.rank,
                ei.group,
                x.kind,
                x.id,
                x.name,
                DriverRatings.round1(pre),
                DriverRatings.round1(delta),
                DriverRatings.round1(row.rating),
                prov,
                multiplier,
                Math.round(expectedRank * 10.0) / 10.0,
                matchups));
      }
    }
  }

  private static void updateExtremes(
      DriverAuditRow row, String raceId, String raceName, long when, double delta) {
    if (row.races == 1 || row.rating > row.peakRating) {
      row.peakRating = row.rating;
      row.peakRaceId = raceId;
      row.peakRaceName = raceName;
      row.peakTimestamp = when;
    }
    if (row.races == 1 || row.rating < row.lowestRating) {
      row.lowestRating = row.rating;
      row.lowestRaceId = raceId;
      row.lowestRaceName = raceName;
      row.lowestTimestamp = when;
    }
    if (row.races == 1 || delta > row.bestGain) {
      row.bestGain = delta;
      row.bestGainRaceName = raceName;
      row.bestGainTimestamp = when;
    }
    if (row.races == 1 || delta < row.worstLoss) {
      row.worstLoss = delta;
      row.worstLossRaceName = raceName;
      row.worstLossTimestamp = when;
    }
  }

  private static List<MatchupDetail> recordMatchupsForRated(
      DriverAuditRow row,
      Entry ei,
      int i,
      List<Entry> part,
      double[] before,
      double kPerOpp,
      double multiplier,
      String raceName) {
    List<MatchupDetail> details = new ArrayList<>();
    for (int j = 0; j < part.size(); j++) {
      if (i == j) continue;
      Entry ej = part.get(j);
      double exp = DriverRatings.expected(before[i], before[j]);
      double act = DriverRatings.score(ei.rank, ej.rank);
      double mDelta = kPerOpp * (act - exp) * multiplier;
      row.actualMatchupWins += act;
      row.expectedMatchupWins += exp;
      row.matchupCount++;
      if (act == 1.0 && exp < row.biggestUpsetProb) {
        row.biggestUpsetProb = exp;
        row.biggestUpsetRaceName = raceName;
      }

      String oppKind = ej.rated.size() == 1 ? ej.rated.get(0).kind : DriverRatings.KIND_TEAM;
      String oppId = ej.rated.size() == 1 ? ej.rated.get(0).id : ("entry-" + j);
      String oppName = joinNames(ej.rated);
      details.add(
          new MatchupDetail(
              oppKind,
              oppId,
              oppName,
              ej.rank,
              DriverRatings.round1(before[j]),
              exp,
              act,
              DriverRatings.round1(mDelta),
              DriverRatings.round1(kPerOpp * (1.0 - exp) * multiplier),
              DriverRatings.round1(kPerOpp * (0.0 - exp) * multiplier)));

      if (ej.rated.size() == 1) {
        Rated opp = ej.rated.get(0);
        HeadToHeadRecord h2h =
            row.h2hMap.computeIfAbsent(
                opp.key(), k -> new HeadToHeadRecord(opp.kind, opp.id, opp.name));
        h2h.opponentName = opp.name;
        h2h.races++;
        if (act == 1.0) h2h.wins++;
        else if (act == 0.0) h2h.losses++;
        else h2h.draws++;
        h2h.netEloDelta += mDelta;
      }
    }
    return details;
  }

  private static String joinNames(List<Rated> rated) {
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < rated.size(); i++) {
      if (i > 0) sb.append(" + ");
      sb.append(rated.get(i).name);
    }
    return sb.toString();
  }

  private static List<DriverAuditRow> finalizeRows(Map<String, DriverAuditRow> rows, Options o) {
    List<DriverAuditRow> out = new ArrayList<>();
    for (DriverAuditRow r : rows.values()) {
      r.provisional = r.races < o.getProvisionalRaces();
      r.rating = DriverRatings.round1(r.rating);
      r.lastChange = DriverRatings.round1(r.lastChange);
      r.h2hRecords = new ArrayList<>(r.h2hMap.values());
      r.h2hRecords.sort(
          Comparator.comparingInt(HeadToHeadRecord::getRaces)
              .reversed()
              .thenComparing(HeadToHeadRecord::getOpponentName, String.CASE_INSENSITIVE_ORDER));
      out.add(r);
    }
    out.sort(
        Comparator.comparingDouble((DriverAuditRow r) -> -r.rating)
            .thenComparing(r -> r.name, String.CASE_INSENSITIVE_ORDER));
    if (o.getKind() != null) {
      out.removeIf(r -> !o.getKind().equals(r.kind));
    }
    for (int i = 0; i < out.size(); i++) {
      DriverAuditRow prev = i > 0 ? out.get(i - 1) : null;
      DriverAuditRow cur = out.get(i);
      cur.position = prev != null && prev.rating == cur.rating ? prev.position : i + 1;
    }

    List<DriverAuditRow> shown = new ArrayList<>();
    for (DriverAuditRow r : out) {
      if (o.getIds() != null && !o.getIds().contains(r.id)) continue;
      if (o.getActiveSince() > 0 && r.lastRaced < o.getActiveSince()) continue;
      shown.add(r);
    }
    return shown;
  }

  private static DriverAuditRow rowOf(Map<String, DriverAuditRow> rows, Rated x, Options o) {
    return rows.computeIfAbsent(
        x.key(), key -> new DriverAuditRow(x.kind, x.id, x.name, o.getStartRating()));
  }

  private static void collectRaceScopes(
      Map<String, RaceScopeSummary> byId,
      List<RaceHistoryRecord> history,
      boolean demo,
      Map<String, Boolean> excludedNow,
      EloSettings settings,
      boolean demoScope) {
    if (history == null) return;
    for (RaceHistoryRecord r : history) {
      if (r == null || r.isEventSummary()) continue;
      String raceId = DriverRatings.raceIdOf(r);
      if (raceId == null || raceId.trim().isEmpty()) continue;
      long ts = DriverRatings.timeOf(r);
      String name = DriverRatings.raceNameOf(r, raceId);
      RaceScopeSummary summary = byId.get(raceId);
      if (summary == null) {
        Boolean now = excludedNow != null ? excludedNow.get(raceId) : null;
        boolean excluded =
            now != null ? now : (r.getModel() != null && r.getModel().isExcludeFromRankings());
        boolean canToggle = now != null;
        long resetAt = settings != null ? settings.effectiveRaceResetAt(raceId, demoScope) : 0L;
        summary = new RaceScopeSummary(raceId, name, excluded, canToggle, resetAt);
        byId.put(raceId, summary);
      }
      if (demo) {
        summary.demoCount++;
        if (ts > summary.lastDemoRaced) {
          summary.lastDemoRaced = ts;
        }
      } else {
        summary.realCount++;
        if (ts > summary.lastRealRaced) {
          summary.lastRealRaced = ts;
        }
      }
      if (ts > summary.lastRaced) {
        summary.lastRaced = ts;
      }
    }
  }
}
