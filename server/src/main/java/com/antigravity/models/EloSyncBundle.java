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

    public String getEventUid() {
      return eventUid;
    }

    public void setEventUid(String eventUid) {
      this.eventUid = eventUid;
    }
  }
}
