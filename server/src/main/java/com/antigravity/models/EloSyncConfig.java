package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Per-database configuration and outbox state for opt-in Club ELO Synchronization (supporting
 * offline USB bundles, the default RC AI Cloud Hub, and custom Cloud/GitHub Hubs).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class EloSyncConfig extends Model {

  public static final String DEFAULT_ENTITY_ID = "default";
  public static final String STATUS_DISABLED = "DISABLED";
  public static final String STATUS_IDLE = "IDLE";
  public static final String STATUS_SYNCED = "SYNCED";
  public static final String STATUS_OFFLINE_QUEUED = "OFFLINE_QUEUED";
  public static final String STATUS_ERROR = "ERROR";
  static final int MAX_NAME = 60;
  static final int MAX_LOCATION = 60;

  @JsonProperty("enabled")
  private final boolean enabled;

  @JsonProperty("cloud_enabled")
  @JsonAlias("cloudEnabled")
  private final boolean cloudEnabled;

  @JsonProperty("hub_url")
  @JsonAlias("hubUrl")
  private final String hubUrl;

  @JsonProperty("club_id")
  @JsonAlias("clubId")
  private final String clubId;

  @JsonProperty("club_name")
  @JsonAlias("clubName")
  private final String clubName;

  @JsonProperty("track_id")
  @JsonAlias("trackId")
  private final String trackId;

  @JsonProperty("location")
  @JsonAlias({"club_location", "clubLocation", "track_name", "trackName"})
  private final String location;

  @JsonProperty("track_key")
  @JsonAlias("trackKey")
  private final String trackKey;

  @JsonProperty("website_url")
  @JsonAlias("websiteUrl")
  private final String websiteUrl;

  @JsonProperty("auto_sync")
  @JsonAlias("autoSync")
  private final boolean autoSync;

  @JsonProperty("last_sync_at")
  @JsonAlias("lastSyncAt")
  private final long lastSyncAt;

  @JsonProperty("last_sync_status")
  @JsonAlias("lastSyncStatus")
  private final String lastSyncStatus;

  @JsonProperty("last_sync_error")
  @JsonAlias("lastSyncError")
  private final String lastSyncError;

  @JsonProperty("uploaded_fingerprints")
  @JsonAlias("uploadedFingerprints")
  private final Set<String> uploadedFingerprints;

  @JsonCreator
  public EloSyncConfig(
      @JsonProperty("_id") String id,
      @JsonProperty("entity_id") String entityId,
      @JsonProperty("enabled") Boolean enabled,
      @JsonProperty("cloud_enabled") @JsonAlias("cloudEnabled") Boolean cloudEnabled,
      @JsonProperty("hub_url") @JsonAlias("hubUrl") String hubUrl,
      @JsonProperty("club_id") @JsonAlias("clubId") String clubId,
      @JsonProperty("club_name") @JsonAlias("clubName") String clubName,
      @JsonProperty("track_id") @JsonAlias("trackId") String trackId,
      @JsonProperty("location")
          @JsonAlias({"club_location", "clubLocation", "track_name", "trackName"})
          String location,
      @JsonProperty("track_key") @JsonAlias("trackKey") String trackKey,
      @JsonProperty("website_url") @JsonAlias("websiteUrl") String websiteUrl,
      @JsonProperty("auto_sync") @JsonAlias("autoSync") Boolean autoSync,
      @JsonProperty("last_sync_at") @JsonAlias("lastSyncAt") Long lastSyncAt,
      @JsonProperty("last_sync_status") @JsonAlias("lastSyncStatus") String lastSyncStatus,
      @JsonProperty("last_sync_error") @JsonAlias("lastSyncError") String lastSyncError,
      @JsonProperty("uploaded_fingerprints") @JsonAlias("uploadedFingerprints")
          Set<String> uploadedFingerprints) {
    super(id, entityId != null && !entityId.trim().isEmpty() ? entityId : DEFAULT_ENTITY_ID);
    this.enabled = Boolean.TRUE.equals(enabled);
    this.cloudEnabled = Boolean.TRUE.equals(cloudEnabled);
    this.hubUrl = normalizeHubUrl(hubUrl);
    this.clubId = sanitizeSlug(clubId);
    String clippedName = clip(clubName, MAX_NAME);
    if (clippedName.isEmpty() && this.enabled && !"default-club".equals(this.clubId)) {
      clippedName = clip(this.clubId, MAX_NAME);
    }
    this.clubName = clippedName;
    this.trackId =
        trackId != null && !trackId.trim().isEmpty()
            ? trackId.trim()
            : "trk-" + UUID.randomUUID().toString().substring(0, 8);
    this.location = clip(location, MAX_LOCATION);
    this.trackKey = trackKey != null ? trackKey.trim() : "";
    this.websiteUrl = websiteUrl != null ? websiteUrl.trim() : "";
    this.autoSync = autoSync == null || autoSync;
    this.lastSyncAt = lastSyncAt != null && lastSyncAt > 0 ? lastSyncAt : 0L;
    this.lastSyncStatus = sanitizeStatus(lastSyncStatus, this.enabled);
    this.lastSyncError = lastSyncError != null ? lastSyncError.trim() : "";
    this.uploadedFingerprints = sanitizeSet(uploadedFingerprints);
  }

  public static EloSyncConfig defaults() {
    return new EloSyncConfig(
        DEFAULT_ENTITY_ID,
        DEFAULT_ENTITY_ID,
        false,
        false,
        "",
        "default-club",
        "",
        "trk-" + UUID.randomUUID().toString().substring(0, 8),
        "",
        "",
        "",
        true,
        0L,
        STATUS_DISABLED,
        "",
        new HashSet<>());
  }

  public EloSyncConfig copy() {
    return new EloSyncConfig(
        getId(),
        getEntityId(),
        enabled,
        cloudEnabled,
        hubUrl,
        clubId,
        clubName,
        trackId,
        location,
        trackKey,
        websiteUrl,
        autoSync,
        lastSyncAt,
        lastSyncStatus,
        lastSyncError,
        new HashSet<>(uploadedFingerprints));
  }

  public EloSyncConfig withSettings(
      boolean newEnabled,
      boolean newCloudEnabled,
      String newHubUrl,
      String newClubId,
      String newClubName,
      String newTrackId,
      String newLocation,
      String newTrackKey,
      String newWebsiteUrl,
      boolean newAutoSync) {
    String effectiveStatus = !newEnabled ? STATUS_DISABLED : STATUS_IDLE;
    if (newEnabled && STATUS_SYNCED.equals(lastSyncStatus)) {
      effectiveStatus = STATUS_SYNCED;
    }
    return new EloSyncConfig(
        getId(),
        getEntityId(),
        newEnabled,
        newCloudEnabled,
        newHubUrl,
        newClubId,
        newClubName,
        newTrackId,
        newLocation,
        newTrackKey != null ? newTrackKey : trackKey,
        newWebsiteUrl != null ? newWebsiteUrl : websiteUrl,
        newAutoSync,
        lastSyncAt,
        effectiveStatus,
        newEnabled ? lastSyncError : "",
        new HashSet<>(uploadedFingerprints));
  }

  public EloSyncConfig withWebsiteUrl(String newWebsiteUrl) {
    return new EloSyncConfig(
        getId(),
        getEntityId(),
        enabled,
        cloudEnabled,
        hubUrl,
        clubId,
        clubName,
        trackId,
        location,
        trackKey,
        newWebsiteUrl != null && !newWebsiteUrl.trim().isEmpty()
            ? newWebsiteUrl.trim()
            : websiteUrl,
        autoSync,
        lastSyncAt,
        lastSyncStatus,
        lastSyncError,
        new HashSet<>(uploadedFingerprints));
  }

  public EloSyncConfig withSyncOutcome(
      long newLastSyncAt, String newStatus, String newError, Set<String> newUploaded) {
    Set<String> merged = new HashSet<>(uploadedFingerprints);
    if (newUploaded != null) {
      merged.addAll(sanitizeSet(newUploaded));
    }
    return new EloSyncConfig(
        getId(),
        getEntityId(),
        enabled,
        cloudEnabled,
        hubUrl,
        clubId,
        clubName,
        trackId,
        location,
        trackKey,
        websiteUrl,
        autoSync,
        newLastSyncAt > 0 ? newLastSyncAt : lastSyncAt,
        newStatus,
        newError,
        merged);
  }

  public boolean isEnabled() {
    return enabled;
  }

  public boolean isCloudEnabled() {
    return cloudEnabled;
  }

  public String getHubUrl() {
    return hubUrl;
  }

  public String getClubId() {
    return clubId;
  }

  public String getClubName() {
    return clubName;
  }

  @JsonIgnore
  public String getEffectiveClubName() {
    return !clubName.isEmpty() ? clubName : clubId;
  }

  public String getTrackId() {
    return trackId;
  }

  public String getLocation() {
    return location;
  }

  @JsonProperty("track_key")
  public String getTrackKey() {
    return trackKey;
  }

  public String getWebsiteUrl() {
    return websiteUrl;
  }

  public boolean isAutoSync() {
    return autoSync;
  }

  public long getLastSyncAt() {
    return lastSyncAt;
  }

  public String getLastSyncStatus() {
    return lastSyncStatus;
  }

  public String getLastSyncError() {
    return lastSyncError;
  }

  public Set<String> getUploadedFingerprints() {
    return new HashSet<>(uploadedFingerprints);
  }

  @JsonIgnore
  public boolean hasTrackKey() {
    return trackKey != null && !trackKey.isEmpty();
  }

  @JsonIgnore
  public String getMaskedTrackKeyHint() {
    if (trackKey == null || trackKey.isEmpty()) {
      return "";
    }
    int visible = Math.min(4, trackKey.length());
    return "••••" + trackKey.substring(trackKey.length() - visible);
  }

  private static String clip(String s, int max) {
    if (s == null) return "";
    String t = s.trim();
    return t.length() > max ? t.substring(0, max) : t;
  }

  private static String normalizeHubUrl(String url) {
    if (url == null) {
      return "";
    }
    String trimmed = url.trim();
    while (trimmed.endsWith("/")) {
      trimmed = trimmed.substring(0, trimmed.length() - 1);
    }
    return trimmed;
  }

  public static String sanitizeSlug(String value) {
    if (value == null || value.trim().isEmpty()) {
      return "default-club";
    }
    String slug =
        value
            .trim()
            .toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9_-]+", "-")
            .replaceAll("^-+|-+$", "");
    return slug.isEmpty() ? "default-club" : slug;
  }

  private static String sanitizeStatus(String status, boolean enabled) {
    if (!enabled) {
      return STATUS_DISABLED;
    }
    if (STATUS_SYNCED.equals(status)
        || STATUS_OFFLINE_QUEUED.equals(status)
        || STATUS_ERROR.equals(status)
        || STATUS_IDLE.equals(status)) {
      return status;
    }
    return STATUS_IDLE;
  }

  private static Set<String> sanitizeSet(Set<String> input) {
    Set<String> out = new HashSet<>();
    if (input != null) {
      for (String s : input) {
        if (s != null && !s.trim().isEmpty()) {
          out.add(s.trim());
        }
      }
    }
    return out;
  }
}
