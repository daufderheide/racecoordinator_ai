package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Per-database configuration and outbox state for opt-in Club ELO Synchronization (supporting both
 * offline USB bundles and Cloud/GitHub Hub sync).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class EloSyncConfig extends Model {

  public static final String DEFAULT_ENTITY_ID = "default";
  public static final String STATUS_DISABLED = "DISABLED";
  public static final String STATUS_IDLE = "IDLE";
  public static final String STATUS_SYNCED = "SYNCED";
  public static final String STATUS_OFFLINE_QUEUED = "OFFLINE_QUEUED";
  public static final String STATUS_ERROR = "ERROR";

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

  @JsonProperty("track_id")
  @JsonAlias("trackId")
  private final String trackId;

  @JsonProperty("track_name")
  @JsonAlias("trackName")
  private final String trackName;

  @JsonProperty("track_key")
  @JsonAlias("trackKey")
  private final String trackKey;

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
      @JsonProperty("track_id") @JsonAlias("trackId") String trackId,
      @JsonProperty("track_name") @JsonAlias("trackName") String trackName,
      @JsonProperty("track_key") @JsonAlias("trackKey") String trackKey,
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
    this.trackId =
        trackId != null && !trackId.trim().isEmpty()
            ? trackId.trim()
            : "trk-" + UUID.randomUUID().toString().substring(0, 8);
    this.trackName = trackName != null ? trackName.trim() : "";
    this.trackKey = trackKey != null ? trackKey.trim() : "";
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
        "trk-" + UUID.randomUUID().toString().substring(0, 8),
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
        trackId,
        trackName,
        trackKey,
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
      String newTrackId,
      String newTrackName,
      String newTrackKey,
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
        newTrackId,
        newTrackName,
        newTrackKey != null ? newTrackKey : trackKey,
        newAutoSync,
        lastSyncAt,
        effectiveStatus,
        newEnabled ? lastSyncError : "",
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
        trackId,
        trackName,
        trackKey,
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

  public String getTrackId() {
    return trackId;
  }

  public String getTrackName() {
    return trackName;
  }

  @JsonProperty("track_key")
  public String getTrackKey() {
    return trackKey;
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
            .toLowerCase(java.util.Locale.ROOT)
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
