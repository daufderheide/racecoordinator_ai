package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Whether this club shares its ELO ratings with the Race Coordinator AI community rankings website
 * (#1252), and the club id and key the hub gave it when it registered. The key stays on the server:
 * the client only sees the service's status view, without it.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class EloCommunityConfig extends Model {
  public static final String DEFAULT_ENTITY_ID = "default";
  public static final String STATUS_IDLE = "IDLE";
  public static final String STATUS_SENT = "SENT";
  public static final String STATUS_ERROR = "ERROR";
  static final int MAX_NAME = 60;
  static final int MAX_LOCATION = 60;

  @JsonProperty("enabled")
  private final boolean enabled;

  @JsonProperty("club_name")
  private final String clubName;

  @JsonProperty("club_location")
  private final String clubLocation;

  @JsonProperty("club_id")
  private final String clubId;

  @JsonProperty("club_key")
  private final String clubKey;

  @JsonProperty("website_url")
  private final String websiteUrl;

  @JsonProperty("last_sent_at")
  private final long lastSentAt;

  @JsonProperty("last_status")
  private final String lastStatus;

  @JsonProperty("last_error")
  private final String lastError;

  @JsonCreator
  public EloCommunityConfig(
      @JsonProperty("_id") String id,
      @JsonProperty("entity_id") String entityId,
      @JsonProperty("enabled") Boolean enabled,
      @JsonProperty("club_name") String clubName,
      @JsonProperty("club_location") String clubLocation,
      @JsonProperty("club_id") String clubId,
      @JsonProperty("club_key") String clubKey,
      @JsonProperty("website_url") String websiteUrl,
      @JsonProperty("last_sent_at") Long lastSentAt,
      @JsonProperty("last_status") String lastStatus,
      @JsonProperty("last_error") String lastError) {
    super(id, entityId != null && !entityId.trim().isEmpty() ? entityId : DEFAULT_ENTITY_ID);
    this.enabled = Boolean.TRUE.equals(enabled);
    this.clubName = clip(clubName, MAX_NAME);
    this.clubLocation = clip(clubLocation, MAX_LOCATION);
    this.clubId = clubId != null ? clubId.trim() : "";
    this.clubKey = clubKey != null ? clubKey.trim() : "";
    this.websiteUrl = websiteUrl != null ? websiteUrl.trim() : "";
    this.lastSentAt = lastSentAt != null && lastSentAt > 0 ? lastSentAt : 0L;
    this.lastStatus = lastStatus != null && !lastStatus.isEmpty() ? lastStatus : STATUS_IDLE;
    this.lastError = lastError != null ? lastError.trim() : "";
  }

  public static EloCommunityConfig defaults() {
    return new EloCommunityConfig(
        DEFAULT_ENTITY_ID, DEFAULT_ENTITY_ID, false, "", "", "", "", "", 0L, STATUS_IDLE, "");
  }

  private static String clip(String s, int max) {
    if (s == null) return "";
    String t = s.trim();
    return t.length() > max ? t.substring(0, max) : t;
  }

  public boolean isEnabled() {
    return enabled;
  }

  public String getClubName() {
    return clubName;
  }

  public String getClubLocation() {
    return clubLocation;
  }

  public String getClubId() {
    return clubId;
  }

  public String getClubKey() {
    return clubKey;
  }

  public String getWebsiteUrl() {
    return websiteUrl;
  }

  public long getLastSentAt() {
    return lastSentAt;
  }

  public String getLastStatus() {
    return lastStatus;
  }

  public String getLastError() {
    return lastError;
  }

  /** Registered with the hub: it has a club id and key. */
  public boolean isRegistered() {
    return !clubId.isEmpty() && !clubKey.isEmpty();
  }

  public EloCommunityConfig withSettings(boolean on, String name, String location) {
    return new EloCommunityConfig(
        getId(),
        getEntityId(),
        on,
        name,
        location,
        clubId,
        clubKey,
        websiteUrl,
        lastSentAt,
        lastStatus,
        lastError);
  }

  public EloCommunityConfig withRegistration(String id, String key, String website) {
    return new EloCommunityConfig(
        getId(),
        getEntityId(),
        enabled,
        clubName,
        clubLocation,
        id,
        key,
        website != null && !website.isEmpty() ? website : websiteUrl,
        lastSentAt,
        lastStatus,
        lastError);
  }

  public EloCommunityConfig withOutcome(long at, String status, String error) {
    return new EloCommunityConfig(
        getId(),
        getEntityId(),
        enabled,
        clubName,
        clubLocation,
        clubId,
        clubKey,
        websiteUrl,
        STATUS_SENT.equals(status) ? at : lastSentAt,
        status,
        error);
  }
}
