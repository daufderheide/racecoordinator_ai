package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.List;

/**
 * Lightweight portable ELO ledger schema shared identically by USB Offline Bundles (.rcelo.json)
 * and Cloud Hub sync payloads (~1-3 KB per race).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class EloSyncBundle {

  public static final int CURRENT_SCHEMA_VERSION = 1;

  @JsonProperty("schema_version")
  @JsonAlias("schemaVersion")
  private int schemaVersion = CURRENT_SCHEMA_VERSION;

  @JsonProperty("exported_at")
  @JsonAlias("exportedAt")
  private long exportedAt;

  @JsonProperty("club_id")
  @JsonAlias("clubId")
  private String clubId;

  @JsonProperty("source_track_id")
  @JsonAlias("sourceTrackId")
  private String sourceTrackId;

  @JsonProperty("source_track_name")
  @JsonAlias("sourceTrackName")
  private String sourceTrackName;

  /** The id of the PC that sent this bundle (#1328). */
  @JsonProperty("installation_id")
  @JsonAlias("installationId")
  @JsonInclude(JsonInclude.Include.NON_NULL)
  private String installationId;

  @JsonProperty("drivers")
  private List<SyncedPerson> drivers = new ArrayList<>();

  @JsonProperty("races")
  private List<SyncedRace> races = new ArrayList<>();

  /**
   * The "Same person?" answers (#1328), so every PC of the club learns them. Merged newest-wins per
   * pair; left out of the JSON when there are none.
   */
  @JsonProperty("decisions")
  @JsonInclude(JsonInclude.Include.NON_EMPTY)
  private List<EloSyncDecision> decisions = new ArrayList<>();

  public EloSyncBundle() {}

  public int getSchemaVersion() {
    return schemaVersion;
  }

  public void setSchemaVersion(int schemaVersion) {
    this.schemaVersion = schemaVersion > 0 ? schemaVersion : CURRENT_SCHEMA_VERSION;
  }

  public long getExportedAt() {
    return exportedAt;
  }

  public void setExportedAt(long exportedAt) {
    this.exportedAt = exportedAt;
  }

  public String getClubId() {
    return clubId;
  }

  public void setClubId(String clubId) {
    this.clubId = clubId;
  }

  public String getSourceTrackId() {
    return sourceTrackId;
  }

  public void setSourceTrackId(String sourceTrackId) {
    this.sourceTrackId = sourceTrackId;
  }

  public String getSourceTrackName() {
    return sourceTrackName;
  }

  public void setSourceTrackName(String sourceTrackName) {
    this.sourceTrackName = sourceTrackName;
  }

  public String getInstallationId() {
    return installationId;
  }

  public void setInstallationId(String installationId) {
    this.installationId = installationId;
  }

  public List<SyncedPerson> getDrivers() {
    return drivers;
  }

  public void setDrivers(List<SyncedPerson> drivers) {
    this.drivers = drivers != null ? drivers : new ArrayList<>();
  }

  public List<SyncedRace> getRaces() {
    return races;
  }

  public void setRaces(List<SyncedRace> races) {
    this.races = races != null ? races : new ArrayList<>();
  }

  public List<EloSyncDecision> getDecisions() {
    return decisions;
  }

  public void setDecisions(List<EloSyncDecision> decisions) {
    this.decisions = decisions != null ? decisions : new ArrayList<>();
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class SyncedPerson {
    @JsonProperty("name")
    private String name;

    @JsonProperty("nickname")
    private String nickname;

    @JsonProperty("home_track")
    @JsonAlias("homeTrack")
    private String homeTrack;

    /** The driver's global id (#1328), the same on every PC; null from older apps. */
    @JsonProperty("uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String uid;

    public SyncedPerson() {}

    @JsonCreator
    public SyncedPerson(
        @JsonProperty("name") String name,
        @JsonProperty("nickname") String nickname,
        @JsonProperty("home_track") @JsonAlias("homeTrack") String homeTrack) {
      this.name = name != null ? name.trim() : "";
      this.nickname = nickname != null ? nickname.trim() : "";
      this.homeTrack = homeTrack != null ? homeTrack.trim() : "";
    }

    public String getName() {
      return name;
    }

    public void setName(String name) {
      this.name = name != null ? name.trim() : "";
    }

    public String getNickname() {
      return nickname;
    }

    public void setNickname(String nickname) {
      this.nickname = nickname != null ? nickname.trim() : "";
    }

    public String getHomeTrack() {
      return homeTrack;
    }

    public void setHomeTrack(String homeTrack) {
      this.homeTrack = homeTrack != null ? homeTrack.trim() : "";
    }

    public String getUid() {
      return uid;
    }

    public void setUid(String uid) {
      this.uid = uid;
    }

    @JsonIgnore
    public String getEntityId() {
      return canonicalKey(name, nickname);
    }

    public static String canonicalKey(String name, String nickname) {
      String n = name != null ? name.trim().toLowerCase(java.util.Locale.ROOT) : "";
      String k = nickname != null ? nickname.trim().toLowerCase(java.util.Locale.ROOT) : "";
      return n + "|" + k;
    }
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class SyncedEntry {
    @JsonProperty("rank")
    private int rank;

    @JsonProperty("group")
    private int group;

    @JsonProperty("kind")
    private String kind;

    @JsonProperty("name")
    private String name;

    @JsonProperty("nickname")
    private String nickname;

    @JsonProperty("team_members")
    @JsonAlias("teamMembers")
    private List<SyncedPerson> teamMembers = new ArrayList<>();

    /**
     * The global id (#1328) of the driver, or of the team for a team entry; null from older apps.
     */
    @JsonProperty("uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String uid;

    /** The entry's race totals (#1328); null from older apps. */
    @JsonProperty("stats")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private EntryStats stats;

    /** The car the entry raced with (#1328); null when none was chosen. */
    @JsonProperty("car")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private SyncedCar car;

    public SyncedEntry() {}

    public int getRank() {
      return rank;
    }

    public void setRank(int rank) {
      this.rank = rank;
    }

    public int getGroup() {
      return group;
    }

    public void setGroup(int group) {
      this.group = group;
    }

    public String getKind() {
      return kind;
    }

    public void setKind(String kind) {
      this.kind = kind;
    }

    public String getName() {
      return name;
    }

    public void setName(String name) {
      this.name = name;
    }

    public String getNickname() {
      return nickname;
    }

    public void setNickname(String nickname) {
      this.nickname = nickname;
    }

    public List<SyncedPerson> getTeamMembers() {
      return teamMembers;
    }

    public void setTeamMembers(List<SyncedPerson> teamMembers) {
      this.teamMembers = teamMembers != null ? teamMembers : new ArrayList<>();
    }

    public EntryStats getStats() {
      return stats;
    }

    public void setStats(EntryStats stats) {
      this.stats = stats;
    }

    public SyncedCar getCar() {
      return car;
    }

    public void setCar(SyncedCar car) {
      this.car = car;
    }

    public String getUid() {
      return uid;
    }

    public void setUid(String uid) {
      this.uid = uid;
    }
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class SyncedRace {
    @JsonProperty("fingerprint")
    private String fingerprint;

    @JsonProperty("club_id")
    @JsonAlias("clubId")
    private String clubId;

    @JsonProperty("source_track_id")
    @JsonAlias("sourceTrackId")
    private String sourceTrackId;

    @JsonProperty("source_track_name")
    @JsonAlias("sourceTrackName")
    private String sourceTrackName;

    @JsonProperty("timestamp")
    private long timestamp;

    @JsonProperty("race_id")
    @JsonAlias("raceId")
    private String raceId;

    @JsonProperty("race_name")
    @JsonAlias("raceName")
    private String raceName;

    @JsonProperty("season_id")
    @JsonAlias("seasonId")
    private String seasonId;

    @JsonProperty("event_id")
    @JsonAlias("eventId")
    private String eventId;

    @JsonProperty("event_name")
    @JsonAlias("eventName")
    private String eventName;

    @JsonProperty("excluded")
    private boolean excluded;

    @JsonProperty("entries")
    private List<SyncedEntry> entries = new ArrayList<>();

    /**
     * The race result's global id (#1328). The fingerprint stays the key, so nothing is sent twice.
     */
    @JsonProperty("uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String uid;

    /** The id of the PC that ran the race, when the result knows it. */
    @JsonProperty("installation_id")
    @JsonAlias("installationId")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String installationId;

    /** The global ids of the race setup, track, season and event the race was run with. */
    @JsonProperty("race_uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String raceUid;

    @JsonProperty("track_uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String trackUid;

    @JsonProperty("season_uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String seasonUid;

    @JsonProperty("event_uid")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String eventUid;

    /**
     * What extra race data this race carries (#1328): 0 none, 1 totals, format, track and cars, 2
     * also every lap time. The hub replaces a stored race only with a higher version.
     */
    @JsonProperty("stats_version")
    @JsonInclude(JsonInclude.Include.NON_DEFAULT)
    private int statsVersion;

    @JsonProperty("format")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private RaceFormat format;

    @JsonProperty("track")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private SyncedTrack track;

    @JsonProperty("duration_ms")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Long durationMs;

    @JsonProperty("yellow_flags")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Integer yellowFlags;

    @JsonProperty("restarts")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Integer restarts;

    /** Every heat with every lap time; only sent to the hub, never kept on another PC. */
    @JsonProperty("heats")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<SyncedHeat> heats = new ArrayList<>();

    public SyncedRace() {}

    @JsonIgnore
    public String getEntityId() {
      return fingerprint;
    }

    public String getFingerprint() {
      return fingerprint;
    }

    public void setFingerprint(String fingerprint) {
      this.fingerprint = fingerprint;
    }

    public String getClubId() {
      return clubId;
    }

    public void setClubId(String clubId) {
      this.clubId = clubId;
    }

    public String getSourceTrackId() {
      return sourceTrackId;
    }

    public void setSourceTrackId(String sourceTrackId) {
      this.sourceTrackId = sourceTrackId;
    }

    public String getSourceTrackName() {
      return sourceTrackName;
    }

    public void setSourceTrackName(String sourceTrackName) {
      this.sourceTrackName = sourceTrackName;
    }

    public long getTimestamp() {
      return timestamp;
    }

    public void setTimestamp(long timestamp) {
      this.timestamp = timestamp;
    }

    public String getRaceId() {
      return raceId;
    }

    public void setRaceId(String raceId) {
      this.raceId = raceId;
    }

    public String getRaceName() {
      return raceName;
    }

    public void setRaceName(String raceName) {
      this.raceName = raceName;
    }

    public String getSeasonId() {
      return seasonId;
    }

    public void setSeasonId(String seasonId) {
      this.seasonId = seasonId;
    }

    public String getEventId() {
      return eventId;
    }

    public void setEventId(String eventId) {
      this.eventId = eventId;
    }

    public String getEventName() {
      return eventName;
    }

    public void setEventName(String eventName) {
      this.eventName = eventName;
    }

    public boolean isExcluded() {
      return excluded;
    }

    public void setExcluded(boolean excluded) {
      this.excluded = excluded;
    }

    public List<SyncedEntry> getEntries() {
      return entries;
    }

    public void setEntries(List<SyncedEntry> entries) {
      this.entries = entries != null ? entries : new ArrayList<>();
    }

    public String getUid() {
      return uid;
    }

    public void setUid(String uid) {
      this.uid = uid;
    }

    public String getInstallationId() {
      return installationId;
    }

    public void setInstallationId(String installationId) {
      this.installationId = installationId;
    }

    public String getRaceUid() {
      return raceUid;
    }

    public void setRaceUid(String raceUid) {
      this.raceUid = raceUid;
    }

    public String getTrackUid() {
      return trackUid;
    }

    public void setTrackUid(String trackUid) {
      this.trackUid = trackUid;
    }

    public String getSeasonUid() {
      return seasonUid;
    }

    public void setSeasonUid(String seasonUid) {
      this.seasonUid = seasonUid;
    }

    public int getStatsVersion() {
      return statsVersion;
    }

    public void setStatsVersion(int statsVersion) {
      this.statsVersion = statsVersion;
    }

    public RaceFormat getFormat() {
      return format;
    }

    public void setFormat(RaceFormat format) {
      this.format = format;
    }

    public SyncedTrack getTrack() {
      return track;
    }

    public void setTrack(SyncedTrack track) {
      this.track = track;
    }

    public Long getDurationMs() {
      return durationMs;
    }

    public void setDurationMs(Long durationMs) {
      this.durationMs = durationMs;
    }

    public Integer getYellowFlags() {
      return yellowFlags;
    }

    public void setYellowFlags(Integer yellowFlags) {
      this.yellowFlags = yellowFlags;
    }

    public Integer getRestarts() {
      return restarts;
    }

    public void setRestarts(Integer restarts) {
      this.restarts = restarts;
    }

    public List<SyncedHeat> getHeats() {
      return heats;
    }

    public void setHeats(List<SyncedHeat> heats) {
      this.heats = heats != null ? heats : new ArrayList<>();
    }

    public String getEventUid() {
      return eventUid;
    }

    public void setEventUid(String eventUid) {
      this.eventUid = eventUid;
    }
  }

  /** How a race was run (#1328): from its race setup. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public static class RaceFormat {
    @JsonProperty("finish")
    private String finish;

    @JsonProperty("finish_value")
    private Long finishValue;

    @JsonProperty("ranking")
    private String ranking;

    @JsonProperty("rotation")
    private String rotation;

    @JsonProperty("heats")
    private Integer heats;

    @JsonProperty("team")
    private Boolean team;

    @JsonProperty("fuel")
    private Boolean fuel;

    @JsonProperty("step_up")
    private Boolean stepUp;

    @JsonProperty("practice")
    private Boolean practice;

    public RaceFormat() {}

    public String getFinish() {
      return finish;
    }

    public void setFinish(String finish) {
      this.finish = finish;
    }

    public Long getFinishValue() {
      return finishValue;
    }

    public void setFinishValue(Long finishValue) {
      this.finishValue = finishValue;
    }

    public String getRanking() {
      return ranking;
    }

    public void setRanking(String ranking) {
      this.ranking = ranking;
    }

    public String getRotation() {
      return rotation;
    }

    public void setRotation(String rotation) {
      this.rotation = rotation;
    }

    public Integer getHeats() {
      return heats;
    }

    public void setHeats(Integer heats) {
      this.heats = heats;
    }

    public Boolean getTeam() {
      return team;
    }

    public void setTeam(Boolean team) {
      this.team = team;
    }

    public Boolean getFuel() {
      return fuel;
    }

    public void setFuel(Boolean fuel) {
      this.fuel = fuel;
    }

    public Boolean getStepUp() {
      return stepUp;
    }

    public void setStepUp(Boolean stepUp) {
      this.stepUp = stepUp;
    }

    public Boolean getPractice() {
      return practice;
    }

    public void setPractice(Boolean practice) {
      this.practice = practice;
    }
  }

  /** The track a race was run on (#1328): no hardware settings. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public static class SyncedTrack {
    @JsonProperty("uid")
    private String uid;

    @JsonProperty("name")
    private String name;

    @JsonProperty("scale")
    private Double scale;

    @JsonProperty("lane_lengths_ft")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<Double> laneLengthsFt = new ArrayList<>();

    public SyncedTrack() {}

    public String getUid() {
      return uid;
    }

    public void setUid(String uid) {
      this.uid = uid;
    }

    public String getName() {
      return name;
    }

    public void setName(String name) {
      this.name = name;
    }

    public Double getScale() {
      return scale;
    }

    public void setScale(Double scale) {
      this.scale = scale;
    }

    public List<Double> getLaneLengthsFt() {
      return laneLengthsFt;
    }

    public void setLaneLengthsFt(List<Double> laneLengthsFt) {
      this.laneLengthsFt = laneLengthsFt != null ? laneLengthsFt : new ArrayList<>();
    }
  }

  /** A car as the website may show it (#1328): no picture, notes or own fields. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public static class SyncedCar {
    @JsonProperty("uid")
    private String uid;

    @JsonProperty("name")
    private String name;

    @JsonProperty("brand")
    private String brand;

    @JsonProperty("class")
    private String carClass;

    @JsonProperty("scale")
    private String scale;

    @JsonProperty("motor")
    private String motor;

    public SyncedCar() {}

    public String getUid() {
      return uid;
    }

    public void setUid(String uid) {
      this.uid = uid;
    }

    public String getName() {
      return name;
    }

    public void setName(String name) {
      this.name = name;
    }

    public String getBrand() {
      return brand;
    }

    public void setBrand(String brand) {
      this.brand = brand;
    }

    public String getCarClass() {
      return carClass;
    }

    public void setCarClass(String carClass) {
      this.carClass = carClass;
    }

    public String getScale() {
      return scale;
    }

    public void setScale(String scale) {
      this.scale = scale;
    }

    public String getMotor() {
      return motor;
    }

    public void setMotor(String motor) {
      this.motor = motor;
    }
  }

  /** An entry's race totals (#1328). Times are whole milliseconds. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public static class EntryStats {
    @JsonProperty("laps")
    private Double laps;

    @JsonProperty("time_ms")
    private Long timeMs;

    @JsonProperty("best_ms")
    private Long bestMs;

    @JsonProperty("avg_ms")
    private Long avgMs;

    @JsonProperty("median_ms")
    private Long medianMs;

    @JsonProperty("consistency")
    private Double consistency;

    @JsonProperty("best5_ms")
    private Long best5Ms;

    @JsonProperty("best3_in_row_ms")
    private Long best3InRowMs;

    @JsonProperty("gap_leader")
    private Double gapLeader;

    @JsonProperty("laps_down")
    private Integer lapsDown;

    @JsonProperty("laps_led")
    private Integer lapsLed;

    @JsonProperty("lane_laps")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<Double> laneLaps = new ArrayList<>();

    @JsonProperty("lane_best_ms")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<Long> laneBestMs = new ArrayList<>();

    @JsonProperty("points")
    private Double points;

    @JsonProperty("false_starts")
    private Integer falseStarts;

    @JsonProperty("reaction_ms")
    private Long reactionMs;

    public EntryStats() {}

    public Double getLaps() {
      return laps;
    }

    public void setLaps(Double laps) {
      this.laps = laps;
    }

    public Long getTimeMs() {
      return timeMs;
    }

    public void setTimeMs(Long timeMs) {
      this.timeMs = timeMs;
    }

    public Long getBestMs() {
      return bestMs;
    }

    public void setBestMs(Long bestMs) {
      this.bestMs = bestMs;
    }

    public Long getAvgMs() {
      return avgMs;
    }

    public void setAvgMs(Long avgMs) {
      this.avgMs = avgMs;
    }

    public Long getMedianMs() {
      return medianMs;
    }

    public void setMedianMs(Long medianMs) {
      this.medianMs = medianMs;
    }

    public Double getConsistency() {
      return consistency;
    }

    public void setConsistency(Double consistency) {
      this.consistency = consistency;
    }

    public Long getBest5Ms() {
      return best5Ms;
    }

    public void setBest5Ms(Long best5Ms) {
      this.best5Ms = best5Ms;
    }

    public Long getBest3InRowMs() {
      return best3InRowMs;
    }

    public void setBest3InRowMs(Long best3InRowMs) {
      this.best3InRowMs = best3InRowMs;
    }

    public Double getGapLeader() {
      return gapLeader;
    }

    public void setGapLeader(Double gapLeader) {
      this.gapLeader = gapLeader;
    }

    public Integer getLapsDown() {
      return lapsDown;
    }

    public void setLapsDown(Integer lapsDown) {
      this.lapsDown = lapsDown;
    }

    public Integer getLapsLed() {
      return lapsLed;
    }

    public void setLapsLed(Integer lapsLed) {
      this.lapsLed = lapsLed;
    }

    public List<Double> getLaneLaps() {
      return laneLaps;
    }

    public void setLaneLaps(List<Double> laneLaps) {
      this.laneLaps = laneLaps != null ? laneLaps : new ArrayList<>();
    }

    public List<Long> getLaneBestMs() {
      return laneBestMs;
    }

    public void setLaneBestMs(List<Long> laneBestMs) {
      this.laneBestMs = laneBestMs != null ? laneBestMs : new ArrayList<>();
    }

    public Double getPoints() {
      return points;
    }

    public void setPoints(Double points) {
      this.points = points;
    }

    public Integer getFalseStarts() {
      return falseStarts;
    }

    public void setFalseStarts(Integer falseStarts) {
      this.falseStarts = falseStarts;
    }

    public Long getReactionMs() {
      return reactionMs;
    }

    public void setReactionMs(Long reactionMs) {
      this.reactionMs = reactionMs;
    }
  }

  /** One entry in one heat (#1328): every lap time in whole milliseconds. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public static class SyncedHeatLane {
    @JsonProperty("lane")
    private Integer lane;

    @JsonProperty("uid")
    private String uid;

    @JsonProperty("laps_ms")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<Long> lapsMs = new ArrayList<>();

    @JsonProperty("reaction_ms")
    private Long reactionMs;

    @JsonProperty("false_starts")
    private Integer falseStarts;

    @JsonProperty("drift")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<Integer> drift = new ArrayList<>();

    @JsonProperty("no_record")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<Integer> noRecord = new ArrayList<>();

    @JsonProperty("drivers")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<String> drivers = new ArrayList<>();

    @JsonProperty("car")
    private SyncedCar car;

    public SyncedHeatLane() {}

    public Integer getLane() {
      return lane;
    }

    public void setLane(Integer lane) {
      this.lane = lane;
    }

    public String getUid() {
      return uid;
    }

    public void setUid(String uid) {
      this.uid = uid;
    }

    public List<Long> getLapsMs() {
      return lapsMs;
    }

    public void setLapsMs(List<Long> lapsMs) {
      this.lapsMs = lapsMs != null ? lapsMs : new ArrayList<>();
    }

    public Long getReactionMs() {
      return reactionMs;
    }

    public void setReactionMs(Long reactionMs) {
      this.reactionMs = reactionMs;
    }

    public Integer getFalseStarts() {
      return falseStarts;
    }

    public void setFalseStarts(Integer falseStarts) {
      this.falseStarts = falseStarts;
    }

    public List<Integer> getDrift() {
      return drift;
    }

    public void setDrift(List<Integer> drift) {
      this.drift = drift != null ? drift : new ArrayList<>();
    }

    public List<Integer> getNoRecord() {
      return noRecord;
    }

    public void setNoRecord(List<Integer> noRecord) {
      this.noRecord = noRecord != null ? noRecord : new ArrayList<>();
    }

    public List<String> getDrivers() {
      return drivers;
    }

    public void setDrivers(List<String> drivers) {
      this.drivers = drivers != null ? drivers : new ArrayList<>();
    }

    public SyncedCar getCar() {
      return car;
    }

    public void setCar(SyncedCar car) {
      this.car = car;
    }
  }

  /** One heat of a race (#1328), with its lanes. */
  @JsonIgnoreProperties(ignoreUnknown = true)
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public static class SyncedHeat {
    @JsonProperty("heat")
    private Integer heat;

    @JsonProperty("group")
    private Integer group;

    @JsonProperty("lanes")
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<SyncedHeatLane> lanes = new ArrayList<>();

    public SyncedHeat() {}

    public Integer getHeat() {
      return heat;
    }

    public void setHeat(Integer heat) {
      this.heat = heat;
    }

    public Integer getGroup() {
      return group;
    }

    public void setGroup(Integer group) {
      this.group = group;
    }

    public List<SyncedHeatLane> getLanes() {
      return lanes;
    }

    public void setLanes(List<SyncedHeatLane> lanes) {
      this.lanes = lanes != null ? lanes : new ArrayList<>();
    }
  }
}
