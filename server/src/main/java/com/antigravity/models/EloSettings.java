package com.antigravity.models;

import com.antigravity.service.DriverRatings;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.HashMap;
import java.util.Map;

/**
 * Persistent ELO ranking configuration and non-destructive reset timestamps stored per database
 * (#1252).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class EloSettings extends Model {

  public static final String DEFAULT_ENTITY_ID = "default";

  @JsonProperty("overall_reset_at")
  @JsonAlias("overallResetAt")
  private final long overallResetAt;

  @JsonProperty("demo_reset_at")
  @JsonAlias("demoResetAt")
  private final long demoResetAt;

  @JsonProperty("race_reset_at")
  @JsonAlias("raceResetAt")
  private final Map<String, Long> raceResetAt;

  @JsonProperty("season_reset_at")
  @JsonAlias("seasonResetAt")
  private final Map<String, Long> seasonResetAt;

  @JsonProperty("k_factor")
  @JsonAlias("kFactor")
  private final double kFactor;

  @JsonProperty("start_rating")
  @JsonAlias("startRating")
  private final double startRating;

  @JsonProperty("provisional_races")
  @JsonAlias("provisionalRaces")
  private final int provisionalRaces;

  @JsonProperty("provisional_multiplier")
  @JsonAlias("provisionalMultiplier")
  private final double provisionalMultiplier;

  @JsonProperty("teams_mode")
  @JsonAlias("teamsMode")
  private final String teamsMode;

  @JsonProperty("groups_mode")
  @JsonAlias("groupsMode")
  private final String groupsMode;

  @JsonCreator
  public EloSettings(
      @JsonProperty("_id") String id,
      @JsonProperty("entity_id") String entityId,
      @JsonProperty("overall_reset_at") Long overallResetAt,
      @JsonProperty("demo_reset_at") Long demoResetAt,
      @JsonProperty("race_reset_at") Map<String, Long> raceResetAt,
      @JsonProperty("season_reset_at") Map<String, Long> seasonResetAt,
      @JsonProperty("k_factor") Double kFactor,
      @JsonProperty("start_rating") Double startRating,
      @JsonProperty("provisional_races") Integer provisionalRaces,
      @JsonProperty("provisional_multiplier") Double provisionalMultiplier,
      @JsonProperty("teams_mode") String teamsMode,
      @JsonProperty("groups_mode") String groupsMode) {
    super(id, entityId != null && !entityId.trim().isEmpty() ? entityId : DEFAULT_ENTITY_ID);
    this.overallResetAt = overallResetAt != null ? Math.max(0L, overallResetAt) : 0L;
    this.demoResetAt = demoResetAt != null ? Math.max(0L, demoResetAt) : 0L;
    this.raceResetAt = sanitizeResetMap(raceResetAt);
    this.seasonResetAt = sanitizeResetMap(seasonResetAt);
    this.kFactor = kFactor != null && kFactor > 0 ? kFactor : 32.0;
    this.startRating = startRating != null && startRating > 0 ? startRating : 1500.0;
    this.provisionalRaces = provisionalRaces != null ? Math.max(0, provisionalRaces) : 5;
    this.provisionalMultiplier =
        provisionalMultiplier != null && provisionalMultiplier >= 1.0 ? provisionalMultiplier : 2.0;
    this.teamsMode = sanitizeTeamsMode(teamsMode);
    this.groupsMode = sanitizeGroupsMode(groupsMode);
  }

  public static EloSettings defaults() {
    return new EloSettings(
        DEFAULT_ENTITY_ID,
        DEFAULT_ENTITY_ID,
        0L,
        0L,
        new HashMap<>(),
        new HashMap<>(),
        32.0,
        1500.0,
        5,
        2.0,
        DriverRatings.TEAMS_TEAM,
        DriverRatings.GROUPS_SEPARATE);
  }

  public EloSettings copy() {
    return new EloSettings(
        getId(),
        getEntityId(),
        overallResetAt,
        demoResetAt,
        new HashMap<>(raceResetAt),
        new HashMap<>(seasonResetAt),
        kFactor,
        startRating,
        provisionalRaces,
        provisionalMultiplier,
        teamsMode,
        groupsMode);
  }

  public EloSettings withRuleSettings(
      double newKFactor,
      double newStartRating,
      int newProvisionalRaces,
      double newProvisionalMultiplier,
      String newTeamsMode,
      String newGroupsMode) {
    return new EloSettings(
        getId(),
        getEntityId(),
        overallResetAt,
        demoResetAt,
        new HashMap<>(raceResetAt),
        new HashMap<>(seasonResetAt),
        newKFactor,
        newStartRating,
        newProvisionalRaces,
        newProvisionalMultiplier,
        newTeamsMode,
        newGroupsMode);
  }

  public EloSettings withResetTimestamps(
      long newOverallResetAt,
      long newDemoResetAt,
      Map<String, Long> newRaceResetAt,
      Map<String, Long> newSeasonResetAt) {
    return new EloSettings(
        getId(),
        getEntityId(),
        newOverallResetAt,
        newDemoResetAt,
        newRaceResetAt,
        newSeasonResetAt,
        kFactor,
        startRating,
        provisionalRaces,
        provisionalMultiplier,
        teamsMode,
        groupsMode);
  }

  public long getOverallResetAt() {
    return overallResetAt;
  }

  public long getDemoResetAt() {
    return demoResetAt;
  }

  public Map<String, Long> getRaceResetAt() {
    return new HashMap<>(raceResetAt);
  }

  public Map<String, Long> getSeasonResetAt() {
    return new HashMap<>(seasonResetAt);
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

  public String getTeamsMode() {
    return teamsMode;
  }

  public String getGroupsMode() {
    return groupsMode;
  }

  public DriverRatings.Options toOptions() {
    return new DriverRatings.Options()
        .withKFactor(kFactor)
        .withStartRating(startRating)
        .withProvisional(provisionalRaces, provisionalMultiplier)
        .withTeams(teamsMode)
        .withGroups(groupsMode);
  }

  public long effectiveRaceResetAt(String raceId, boolean demo) {
    if (raceId == null || raceId.trim().isEmpty()) {
      return 0L;
    }
    if (demo) {
      Long demoVal = raceResetAt.get("demo:" + raceId);
      if (demoVal != null && demoVal > 0L) {
        return demoVal;
      }
    }
    Long val = raceResetAt.get(raceId);
    return val != null && val > 0L ? val : 0L;
  }

  public long effectiveSeasonResetAt(String seasonId) {
    if (seasonId == null || seasonId.trim().isEmpty()) {
      return 0L;
    }
    Long val = seasonResetAt.get(seasonId);
    return val != null && val > 0L ? val : 0L;
  }

  public static String raceResetKey(String raceId, boolean demo) {
    return demo ? "demo:" + raceId : raceId;
  }

  private static Map<String, Long> sanitizeResetMap(Map<String, Long> input) {
    Map<String, Long> clean = new HashMap<>();
    if (input != null) {
      for (Map.Entry<String, Long> entry : input.entrySet()) {
        if (entry.getKey() != null
            && !entry.getKey().trim().isEmpty()
            && entry.getValue() != null
            && entry.getValue() > 0L) {
          clean.put(entry.getKey().trim(), entry.getValue());
        }
      }
    }
    return clean;
  }

  private static String sanitizeTeamsMode(String mode) {
    if (DriverRatings.TEAMS_SHARE.equals(mode) || DriverRatings.TEAMS_SKIP.equals(mode)) {
      return mode;
    }
    return DriverRatings.TEAMS_TEAM;
  }

  private static String sanitizeGroupsMode(String mode) {
    if (DriverRatings.GROUPS_OVERALL.equals(mode)) {
      return mode;
    }
    return DriverRatings.GROUPS_SEPARATE;
  }
}
