package com.antigravity.service;

import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.Paused;
import com.antigravity.race.states.RaceOver;
import com.antigravity.race.states.Racing;
import com.antigravity.service.DriverRatings.Options;
import com.antigravity.service.DriverRatings.Point;
import com.antigravity.service.DriverRatings.Rated;
import com.antigravity.service.DriverRatings.Rating;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Live Elo rankings (#1252) combining historical ratings with the active race's current standings,
 * stakes (max gain / max loss), and per-opponent head-to-head matchup breakdowns.
 */
public final class DriverRatingsLive {

  public static final String STATUS_NOT_IN_RACE = "NOT_IN_RACE";
  public static final String STATUS_PRE_RACE = "PRE_RACE";
  public static final String STATUS_RACING = "RACING";
  public static final String STATUS_FINISHED = "FINISHED";

  public static final String OUTCOME_PENDING = "PENDING";
  public static final String OUTCOME_AHEAD = "AHEAD";
  public static final String OUTCOME_BEHIND = "BEHIND";
  public static final String OUTCOME_TIED = "TIED";
  public static final String OUTCOME_WON = "WON";
  public static final String OUTCOME_LOST = "LOST";
  public static final String OUTCOME_DRAW = "DRAW";

  /** Full response payload for the live ELO rankings window. */
  public static final class LiveRatingsResponse {
    @JsonProperty("active_race")
    private boolean activeRace;

    @JsonProperty("race_id")
    private String raceId;

    @JsonProperty("scope_race_id")
    private String scopeRaceId;

    @JsonProperty("race_name")
    private String raceName;

    @JsonProperty("race_state")
    private String raceState;

    @JsonProperty("is_demo")
    private boolean demo;

    @JsonProperty("counts_for_rankings")
    private boolean countsForRankings;

    @JsonProperty("has_started")
    private boolean hasStarted;

    @JsonProperty("k_factor")
    private double kFactor;

    @JsonProperty("start_rating")
    private double startRating;

    @JsonProperty("provisional_races")
    private int provisionalRaces;

    @JsonProperty("provisional_multiplier")
    private double provisionalMultiplier;

    @JsonProperty("rankings")
    private List<LiveDriverRating> rankings = new ArrayList<>();

    public boolean isActiveRace() {
      return activeRace;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getScopeRaceId() {
      return scopeRaceId;
    }

    public String getRaceName() {
      return raceName;
    }

    public String getRaceState() {
      return raceState;
    }

    public boolean isDemo() {
      return demo;
    }

    public boolean isCountsForRankings() {
      return countsForRankings;
    }

    public boolean isHasStarted() {
      return hasStarted;
    }

    public double getKFactor() {
      return kFactor;
    }

    public double getStartRating() {
      return startRating;
    }

    public int getProvisionalRaces() {
      return provisionalRaces;
    }

    public double getProvisionalMultiplier() {
      return provisionalMultiplier;
    }

    public List<LiveDriverRating> getRankings() {
      return rankings;
    }
  }

  /** One row of the live ELO leaderboard (either in the current race or historical). */
  public static final class LiveDriverRating {
    @JsonProperty("kind")
    private String kind;

    @JsonProperty("id")
    private String id;

    @JsonProperty("name")
    private String name;

    @JsonProperty("pre_race_position")
    private int preRacePosition;

    @JsonProperty("live_position")
    private int livePosition;

    @JsonProperty("pre_race_rating")
    private double preRaceRating;

    @JsonProperty("live_rating")
    private double liveRating;

    @JsonProperty("live_delta")
    private double liveDelta;

    @JsonProperty("races")
    private int races;

    @JsonProperty("wins")
    private int wins;

    @JsonProperty("last_change")
    private double lastChange;

    @JsonProperty("last_raced")
    private long lastRaced;

    @JsonProperty("provisional")
    private boolean provisional;

    @JsonProperty("in_current_race")
    private boolean inCurrentRace;

    @JsonProperty("group")
    private int group;

    @JsonProperty("race_rank")
    private int raceRank;

    @JsonProperty("race_status")
    private String raceStatus = STATUS_NOT_IN_RACE;

    @JsonProperty("heats_raced")
    private int heatsRaced;

    @JsonProperty("total_heats")
    private int totalHeats;

    @JsonProperty("max_gain")
    private double maxGain;

    @JsonProperty("max_loss")
    private double maxLoss;

    @JsonProperty("expected_rank")
    private double expectedRank;

    @JsonProperty("matchups")
    private List<HeadToHeadMatchup> matchups = new ArrayList<>();

    @JsonProperty("history")
    private List<RatingHistoryPoint> history = new ArrayList<>();

    private transient double rawPreRaceRating;
    private transient double rawLiveDelta;

    public String getKind() {
      return kind;
    }

    public String getId() {
      return id;
    }

    public String getName() {
      return name;
    }

    public int getPreRacePosition() {
      return preRacePosition;
    }

    public int getLivePosition() {
      return livePosition;
    }

    public double getPreRaceRating() {
      return preRaceRating;
    }

    public double getLiveRating() {
      return liveRating;
    }

    public double getLiveDelta() {
      return liveDelta;
    }

    public int getRaces() {
      return races;
    }

    public int getWins() {
      return wins;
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

    public boolean isInCurrentRace() {
      return inCurrentRace;
    }

    public int getGroup() {
      return group;
    }

    public int getRaceRank() {
      return raceRank;
    }

    public String getRaceStatus() {
      return raceStatus;
    }

    public int getHeatsRaced() {
      return heatsRaced;
    }

    public int getTotalHeats() {
      return totalHeats;
    }

    public double getMaxGain() {
      return maxGain;
    }

    public double getMaxLoss() {
      return maxLoss;
    }

    public double getExpectedRank() {
      return expectedRank;
    }

    public List<HeadToHeadMatchup> getMatchups() {
      return matchups;
    }

    public List<RatingHistoryPoint> getHistory() {
      return history;
    }
  }

  /** One historical or live rating point for ELO-over-time visualization. */
  public static final class RatingHistoryPoint {
    @JsonProperty("timestamp")
    private long timestamp;

    @JsonProperty("race_id")
    private String raceId;

    @JsonProperty("race_name")
    private String raceName;

    @JsonProperty("rating")
    private double rating;

    @JsonProperty("is_live")
    private boolean live;

    public long getTimestamp() {
      return timestamp;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getRaceName() {
      return raceName;
    }

    public double getRating() {
      return rating;
    }

    public boolean isLive() {
      return live;
    }
  }

  /** Head-to-head matchup details against one opponent in the active race. */
  public static final class HeadToHeadMatchup {
    @JsonProperty("opponent_id")
    private String opponentId;

    @JsonProperty("opponent_name")
    private String opponentName;

    @JsonProperty("opponent_kind")
    private String opponentKind;

    @JsonProperty("opponent_rating")
    private double opponentRating;

    @JsonProperty("opponent_race_rank")
    private int opponentRaceRank;

    @JsonProperty("opponent_status")
    private String opponentStatus;

    @JsonProperty("win_probability")
    private double winProbability;

    @JsonProperty("gain_on_win")
    private double gainOnWin;

    @JsonProperty("loss_on_loss")
    private double lossOnLoss;

    @JsonProperty("draw_delta")
    private double drawDelta;

    @JsonProperty("live_delta")
    private double liveDelta;

    @JsonProperty("outcome")
    private String outcome;

    public String getOpponentId() {
      return opponentId;
    }

    public String getOpponentName() {
      return opponentName;
    }

    public String getOpponentKind() {
      return opponentKind;
    }

    public double getOpponentRating() {
      return opponentRating;
    }

    public int getOpponentRaceRank() {
      return opponentRaceRank;
    }

    public String getOpponentStatus() {
      return opponentStatus;
    }

    public double getWinProbability() {
      return winProbability;
    }

    public double getGainOnWin() {
      return gainOnWin;
    }

    public double getLossOnLoss() {
      return lossOnLoss;
    }

    public double getDrawDelta() {
      return drawDelta;
    }

    public double getLiveDelta() {
      return liveDelta;
    }

    public String getOutcome() {
      return outcome;
    }
  }

  private static final class ActiveEntry {
    final int rank;
    final int group;
    final List<Rated> rated;
    final String status;
    final int heatsRaced;
    final int totalHeats;
    double preRaceAvg;

    ActiveEntry(
        int rank, int group, List<Rated> rated, String status, int heatsRaced, int totalHeats) {
      this.rank = rank;
      this.group = group;
      this.rated = rated;
      this.status = status;
      this.heatsRaced = heatsRaced;
      this.totalHeats = totalHeats;
    }
  }

  private DriverRatingsLive() {}

  /**
   * Computes the full live ELO rankings table, combining historical ratings with the active race's
   * live standings, stakes, and head-to-head matchups.
   */
  public static LiveRatingsResponse compute(
      List<RaceHistoryRecord> history, Race activeRace, Options options) {
    Options o = options != null ? options : new Options();
    LiveRatingsResponse response = initResponse(activeRace, o);

    List<RaceHistoryRecord> baselineHistory = filterOutActiveRaceHistory(history, activeRace);
    Map<String, Rating> rawRatings = DriverRatings.computeRaw(baselineHistory, o);

    Map<String, LiveDriverRating> rowsByKey = new LinkedHashMap<>();
    for (Map.Entry<String, Rating> e : rawRatings.entrySet()) {
      rowsByKey.put(e.getKey(), toLiveRow(e.getValue(), o));
    }

    if (activeRace != null && activeRace.getDrivers() != null) {
      boolean activeMatchesScope = o.getRaceId() == null || o.getRaceId().equals(response.raceId);
      if (activeMatchesScope) {
        applyActiveRace(activeRace, o, response, rawRatings, rowsByKey);
      }
    }

    List<LiveDriverRating> rows = new ArrayList<>(rowsByKey.values());
    assignGlobalPositions(rows);
    response.rankings = rows;
    return response;
  }

  private static LiveRatingsResponse initResponse(Race activeRace, Options o) {
    LiveRatingsResponse response = new LiveRatingsResponse();
    response.activeRace = activeRace != null;
    response.scopeRaceId = o.getRaceId();
    // Which ranking is shown: demo races only move the demo ranking, real races the real one.
    response.demo = o.isDemo();
    response.kFactor = o.getKFactor();
    response.startRating = o.getStartRating();
    response.provisionalRaces = o.getProvisionalRaces();
    response.provisionalMultiplier = o.getProvisionalMultiplier();

    if (activeRace != null) {
      com.antigravity.models.Race model = activeRace.getRaceModel(); // fqn-collision
      if (model != null) {
        response.raceId = model.getEntityId();
        response.raceName = model.getName();
        Boolean excludedOverride =
            response.raceId != null ? o.getExcludedNow().get(response.raceId) : null;
        boolean excluded =
            excludedOverride != null ? excludedOverride : model.isExcludeFromRankings();
        // A demo race only moves the demo ranking and a real race only the real one (#1252).
        response.countsForRankings = !excluded && activeRace.isDemoMode() == o.isDemo();
      }
      if (activeRace.getState() != null) {
        response.raceState = Race.getProtoState(activeRace.getState()).name();
      }
      response.hasStarted = hasRaceActivity(activeRace);
    }
    return response;
  }

  private static List<RaceHistoryRecord> filterOutActiveRaceHistory(
      List<RaceHistoryRecord> history, Race activeRace) {
    if (history == null || history.isEmpty() || activeRace == null) {
      return history != null ? history : Collections.emptyList();
    }
    String savedHistoryId = activeRace.getHistoryRecordId();
    long activeStartMillis =
        activeRace.getStatistics() != null ? activeRace.getStatistics().getStartMillis() : 0L;
    String activeRaceId =
        activeRace.getRaceModel() != null ? activeRace.getRaceModel().getEntityId() : null;

    List<RaceHistoryRecord> filtered = new ArrayList<>(history.size());
    for (RaceHistoryRecord rec : history) {
      if (rec == null) continue;
      if (savedHistoryId != null
          && !savedHistoryId.isEmpty()
          && savedHistoryId.equals(rec.getId())) {
        continue;
      }
      if (activeStartMillis > 0
          && activeRaceId != null
          && activeRaceId.equals(rec.getOriginalEntityId())) {
        long recTs =
            (rec.getStatistics() != null && rec.getStatistics().getStartMillis() > 0)
                ? rec.getStatistics().getStartMillis()
                : (rec.getTimestamp() != null ? rec.getTimestamp() : 0L);
        if (Math.abs(recTs - activeStartMillis) < 1000L) {
          continue;
        }
      }
      filtered.add(rec);
    }
    return filtered;
  }

  private static LiveDriverRating toLiveRow(Rating r, Options o) {
    LiveDriverRating row = new LiveDriverRating();
    row.kind = r.getKind();
    row.id = r.getId();
    row.name = r.getName();
    row.rawPreRaceRating = r.getRating();
    row.preRaceRating = DriverRatings.round1(r.getRating());
    row.liveRating = row.preRaceRating;
    row.liveDelta = 0.0;
    row.races = r.getRaces();
    row.wins = r.getWins();
    row.lastChange = DriverRatings.round1(r.getLastChange());
    row.lastRaced = r.getLastRaced();
    row.provisional = r.getRaces() < o.getProvisionalRaces();
    for (Point p : r.getPoints()) {
      RatingHistoryPoint pt = new RatingHistoryPoint();
      pt.timestamp = p.getTimestamp();
      pt.raceId = p.getRaceId();
      pt.raceName = p.getRaceName();
      pt.rating = p.getRating();
      pt.live = false;
      row.history.add(pt);
    }
    return row;
  }

  private static void applyActiveRace(
      Race activeRace,
      Options o,
      LiveRatingsResponse response,
      Map<String, Rating> rawRatings,
      Map<String, LiveDriverRating> rowsByKey) {
    List<Heat> heats =
        activeRace.getHeats() != null
            ? new ArrayList<>(activeRace.getHeats())
            : Collections.emptyList();
    Map<String, Integer> groups = DriverRatings.groupsOf(heats);
    List<RaceParticipant> participants = new ArrayList<>(activeRace.getDrivers());

    List<ActiveEntry> activeEntries = new ArrayList<>();
    for (RaceParticipant p : participants) {
      List<Rated> rated = DriverRatings.ratedForParticipant(p, o);
      if (rated.isEmpty()) continue;

      String status = resolveParticipantStatus(activeRace, heats, p, response.hasStarted);
      int group = groups.getOrDefault(p.getStableId(), 0);
      ActiveEntry entry =
          new ActiveEntry(p.getRank(), group, rated, status, p.getHeatsRaced(), p.getTotalHeats());
      double sumPre = 0.0;
      for (Rated x : rated) {
        Rating r = DriverRatings.ratingOf(rawRatings, x, o);
        LiveDriverRating row = rowsByKey.computeIfAbsent(x.key(), k -> toLiveRow(r, o));
        row.name = x.name;
        row.inCurrentRace = true;
        row.group = group;
        row.raceRank = p.getRank();
        row.raceStatus = status;
        row.heatsRaced = p.getHeatsRaced();
        row.totalHeats = p.getTotalHeats();
        sumPre += row.rawPreRaceRating;
      }
      entry.preRaceAvg = sumPre / rated.size();
      activeEntries.add(entry);
    }

    for (List<ActiveEntry> part : splitActive(activeEntries, o)) {
      applyGroupMatchups(part, response, rowsByKey, o);
    }

    long activeTimestamp =
        (activeRace.getStatistics() != null && activeRace.getStatistics().getStartMillis() > 0)
            ? activeRace.getStatistics().getStartMillis()
            : System.currentTimeMillis();
    boolean appendLivePoint = response.hasStarted && response.countsForRankings;

    for (LiveDriverRating row : rowsByKey.values()) {
      row.liveDelta = DriverRatings.round1(row.rawLiveDelta);
      row.liveRating = DriverRatings.round1(row.rawPreRaceRating + row.rawLiveDelta);
      if (appendLivePoint && row.inCurrentRace) {
        RatingHistoryPoint livePt = new RatingHistoryPoint();
        livePt.timestamp = activeTimestamp;
        livePt.raceId = "__live__";
        livePt.raceName = response.raceName;
        livePt.rating = row.liveRating;
        livePt.live = true;
        row.history.add(livePt);
      }
    }
  }

  private static Collection<List<ActiveEntry>> splitActive(List<ActiveEntry> entries, Options o) {
    Map<Integer, List<ActiveEntry>> parts = new LinkedHashMap<>();
    for (ActiveEntry e : entries) {
      int key = DriverRatings.GROUPS_SEPARATE.equals(o.getGroups()) ? e.group : 0;
      parts.computeIfAbsent(key, k -> new ArrayList<>()).add(e);
    }
    return parts.values();
  }

  private static void applyGroupMatchups(
      List<ActiveEntry> groupEntries,
      LiveRatingsResponse response,
      Map<String, LiveDriverRating> rowsByKey,
      Options o) {
    if (groupEntries.size() < 2) {
      return;
    }
    double k = o.getKFactor() / (groupEntries.size() - 1);
    boolean applyLiveDelta = response.countsForRankings && response.hasStarted;

    for (int i = 0; i < groupEntries.size(); i++) {
      ActiveEntry entry = groupEntries.get(i);
      for (Rated x : entry.rated) {
        LiveDriverRating row = rowsByKey.get(x.key());
        if (row == null) continue;
        double multiplier =
            row.races < o.getProvisionalRaces() ? o.getProvisionalMultiplier() : 1.0;

        double maxGain = 0.0;
        double maxLoss = 0.0;
        double expectedScoreSum = 0.0;

        for (int j = 0; j < groupEntries.size(); j++) {
          if (i == j) continue;
          ActiveEntry oppEntry = groupEntries.get(j);
          double exp = DriverRatings.expected(entry.preRaceAvg, oppEntry.preRaceAvg);
          expectedScoreSum += exp;
          double winDelta = k * multiplier * (1.0 - exp);
          double lossDelta = k * multiplier * (0.0 - exp);
          double drawDelta = k * multiplier * (0.5 - exp);
          maxGain += winDelta;
          maxLoss += lossDelta;

          double pairLiveDelta = 0.0;
          String outcome = OUTCOME_PENDING;
          if (applyLiveDelta && entry.rank > 0 && oppEntry.rank > 0) {
            double score = DriverRatings.score(entry.rank, oppEntry.rank);
            pairLiveDelta = k * multiplier * (score - exp);
            row.rawLiveDelta += pairLiveDelta;
            outcome = resolveOutcome(entry, oppEntry);
          }

          addMatchupRows(
              row, oppEntry, exp, winDelta, lossDelta, drawDelta, pairLiveDelta, outcome);
        }

        row.maxGain = DriverRatings.round1(row.maxGain + maxGain);
        row.maxLoss = DriverRatings.round1(row.maxLoss + maxLoss);
        row.expectedRank = DriverRatings.round1(1.0 + (groupEntries.size() - 1 - expectedScoreSum));
        row.matchups.sort(
            Comparator.comparingInt(
                    (HeadToHeadMatchup m) ->
                        m.opponentRaceRank > 0 ? m.opponentRaceRank : Integer.MAX_VALUE)
                .thenComparingDouble(m -> -m.opponentRating)
                .thenComparing(m -> m.opponentName, String.CASE_INSENSITIVE_ORDER));
      }
    }
  }

  private static void addMatchupRows(
      LiveDriverRating row,
      ActiveEntry oppEntry,
      double exp,
      double winDelta,
      double lossDelta,
      double drawDelta,
      double pairLiveDelta,
      String outcome) {
    for (Rated opp : oppEntry.rated) {
      if ((row.kind + ":" + row.id).equals(opp.key())) {
        continue;
      }
      HeadToHeadMatchup matchup = new HeadToHeadMatchup();
      matchup.opponentId = opp.id;
      matchup.opponentName = opp.name;
      matchup.opponentKind = opp.kind;
      matchup.opponentRating = DriverRatings.round1(oppEntry.preRaceAvg);
      matchup.opponentRaceRank = oppEntry.rank;
      matchup.opponentStatus = oppEntry.status;
      matchup.winProbability = Math.round(exp * 1000.0) / 1000.0;
      matchup.gainOnWin = DriverRatings.round1(winDelta);
      matchup.lossOnLoss = DriverRatings.round1(lossDelta);
      matchup.drawDelta = DriverRatings.round1(drawDelta);
      matchup.liveDelta = DriverRatings.round1(pairLiveDelta);
      matchup.outcome = outcome;
      row.matchups.add(matchup);
    }
  }

  private static String resolveOutcome(ActiveEntry self, ActiveEntry opp) {
    boolean bothFinished =
        STATUS_FINISHED.equals(self.status) && STATUS_FINISHED.equals(opp.status);
    if (self.rank < opp.rank) {
      return bothFinished ? OUTCOME_WON : OUTCOME_AHEAD;
    }
    if (self.rank > opp.rank) {
      return bothFinished ? OUTCOME_LOST : OUTCOME_BEHIND;
    }
    return bothFinished ? OUTCOME_DRAW : OUTCOME_TIED;
  }

  private static boolean hasRaceActivity(Race activeRace) {
    if (activeRace == null) return false;
    if (activeRace.getState() instanceof RaceOver
        || activeRace.getState() instanceof HeatOver
        || activeRace.getState() instanceof Racing
        || activeRace.getState() instanceof Paused) {
      return true;
    }
    if (activeRace.getHeats() != null) {
      for (Heat h : activeRace.getHeats()) {
        if (h == null) continue;
        if (h.isStarted()) return true;
        if (h.getDrivers() != null) {
          for (DriverHeatData dhd : h.getDrivers()) {
            if (dhd != null
                && (dhd.isFinished() || dhd.isDisqualified() || dhd.getLapCount() > 0)) {
              return true;
            }
          }
        }
      }
    }
    if (activeRace.getDrivers() != null) {
      for (RaceParticipant p : activeRace.getDrivers()) {
        if (p != null && (p.getTotalLaps() > 0 || p.getTotalTime() > 0 || p.isDisqualified())) {
          return true;
        }
      }
    }
    return false;
  }

  private static String resolveParticipantStatus(
      Race activeRace, List<Heat> heats, RaceParticipant participant, boolean raceStarted) {
    if (!raceStarted) {
      return STATUS_PRE_RACE;
    }
    if (activeRace.getState() instanceof RaceOver) {
      return STATUS_FINISHED;
    }
    String stableId = participant.getStableId();
    if (stableId == null || heats == null || heats.isEmpty()) {
      return STATUS_RACING;
    }

    Heat currentHeat = activeRace.getCurrentHeat();
    int currentIdx = currentHeat != null ? heats.indexOf(currentHeat) : -1;
    boolean isHeatOver = activeRace.getState() instanceof HeatOver;
    boolean hasStepUp =
        activeRace.getRaceModel() != null && activeRace.getRaceModel().getStepUp() > 0;
    int maxStep = 0;
    boolean appeared = false;

    for (int hi = 0; hi < heats.size(); hi++) {
      Heat h = heats.get(hi);
      if (h == null || h.getDrivers() == null) continue;
      if (hasStepUp) {
        maxStep = Math.max(maxStep, h.getStep());
      }
      for (DriverHeatData dhd : h.getDrivers()) {
        if (dhd == null || dhd.getDriver() == null) continue;
        if (!stableId.equals(dhd.getDriver().getStableId())) continue;
        appeared = true;
        if (currentIdx < 0 || hi > currentIdx) {
          return STATUS_RACING;
        }
        if (hi == currentIdx && !isHeatOver && !dhd.isFinished() && !dhd.isDisqualified()) {
          return STATUS_RACING;
        }
      }
    }

    if (hasStepUp && currentHeat != null && currentHeat.getStep() < maxStep) {
      return STATUS_RACING;
    }
    return appeared ? STATUS_FINISHED : STATUS_RACING;
  }

  private static void assignGlobalPositions(List<LiveDriverRating> rows) {
    List<LiveDriverRating> preOrder = new ArrayList<>(rows);
    preOrder.sort(
        Comparator.comparingDouble((LiveDriverRating r) -> -r.preRaceRating)
            .thenComparing(r -> r.name, String.CASE_INSENSITIVE_ORDER));
    for (int i = 0; i < preOrder.size(); i++) {
      LiveDriverRating prev = i > 0 ? preOrder.get(i - 1) : null;
      LiveDriverRating cur = preOrder.get(i);
      cur.preRacePosition =
          prev != null && prev.preRaceRating == cur.preRaceRating ? prev.preRacePosition : i + 1;
    }

    rows.sort(
        Comparator.comparingDouble((LiveDriverRating r) -> -r.liveRating)
            .thenComparing(r -> r.name, String.CASE_INSENSITIVE_ORDER));
    for (int i = 0; i < rows.size(); i++) {
      LiveDriverRating prev = i > 0 ? rows.get(i - 1) : null;
      LiveDriverRating cur = rows.get(i);
      cur.livePosition =
          prev != null && prev.liveRating == cur.liveRating ? prev.livePosition : i + 1;
    }
  }
}
