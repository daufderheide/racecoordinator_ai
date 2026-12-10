package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.models.EloCommunityConfig;
import com.antigravity.models.EloCommunitySnapshot;
import com.antigravity.models.EloSyncBundle;
import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedPerson;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.antigravity.models.EloSyncConfig;
import com.antigravity.models.EloSyncDecision;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Team;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.util.GlobalIds;
import com.antigravity.util.ResultIds;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Coordinates opt-in Club ELO Synchronization across multiple tracks via offline USB Sync Bundles
 * (.rcelo.json), the default RC AI Cloud Hub, or a custom Cloud Hub relay (Cloudflare Worker +
 * GitHub repository).
 */
public class EloSyncService {

  private static final Logger logger = LoggerFactory.getLogger(EloSyncService.class);
  private static final String TABLE_CONFIG = "elo_sync_config";
  private static final String TABLE_COMMUNITY_CONFIG = "elo_community_config";
  private static final String TABLE_SYNCED_RACES = "synced_elo_races";
  private static final String TABLE_SYNCED_DRIVERS = "synced_elo_drivers";
  private static final String TABLE_DECISIONS = "elo_sync_decisions";
  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

  /**
   * The official default Cloud Hub (a Cloudflare Worker, see cloud/elo-sync-hub). Override via
   * {@code -Drcai.eloCommunityHub=} or {@code RCAI_ELO_COMMUNITY_HUB} for local testing.
   */
  public static final String DEFAULT_HUB_URL = "https://rcai-elo-sync-hub.daufderh.workers.dev";

  static final long STARTUP_DELAY_MS = 15_000L;

  private static EloSyncService instance = new EloSyncService();

  /** Tests switch this off so background sync threads don't run after a temp DB closes. */
  boolean backgroundSyncs = true;

  /** Default hub used when no custom Hub URL or system/env override is set. */
  String defaultHubUrl = DEFAULT_HUB_URL;

  private final AtomicBoolean startupQueued = new AtomicBoolean(false);

  /** Minimal HTTP client abstraction so cloud hub sync is 100% unit-testable offline. */
  public interface HttpTransport {
    HttpResponse postJson(String url, String trackKey, String trackId, String jsonBody)
        throws IOException;

    HttpResponse getJson(String url, String trackKey, String trackId) throws IOException;
  }

  /** Immutable HTTP response holder. */
  public static final class HttpResponse {
    private final int status;
    private final String body;

    public HttpResponse(int status, String body) {
      this.status = status;
      this.body = body != null ? body : "";
    }

    public int getStatus() {
      return status;
    }

    public String getBody() {
      return body;
    }
  }

  /** Partial `(name, nickname)` collision detected between local and club drivers. */
  public static final class DriverConflict {
    @JsonProperty("local_id")
    private final String localId;

    @JsonProperty("local_name")
    private final String localName;

    @JsonProperty("local_nickname")
    private final String localNickname;

    @JsonProperty("remote_name")
    private final String remoteName;

    @JsonProperty("remote_nickname")
    private final String remoteNickname;

    @JsonProperty("home_track")
    private final String homeTrack;

    @JsonProperty("conflict_type")
    private final String conflictType;

    /** The global ids of the two drivers (#1328), for answering; null for older apps' drivers. */
    @JsonProperty("uid_a")
    private String uidA;

    @JsonProperty("uid_b")
    private String uidB;

    static DriverConflict of(EloPeople.Question q) {
      EloPeople.Known a = q.first();
      EloPeople.Known b = q.second();
      DriverConflict c =
          new DriverConflict(
              a.local != null ? a.local.getEntityId() : a.uid,
              a.name,
              a.nickname,
              b.name,
              b.nickname,
              b.homeTrack != null ? b.homeTrack : "",
              q.getType());
      c.uidA = a.uid;
      c.uidB = b.uid;
      return c;
    }

    public DriverConflict(
        String localId,
        String localName,
        String localNickname,
        String remoteName,
        String remoteNickname,
        String homeTrack,
        String conflictType) {
      this.localId = localId;
      this.localName = localName;
      this.localNickname = localNickname;
      this.remoteName = remoteName;
      this.remoteNickname = remoteNickname;
      this.homeTrack = homeTrack;
      this.conflictType = conflictType;
    }

    public String getLocalId() {
      return localId;
    }

    public String getLocalName() {
      return localName;
    }

    public String getLocalNickname() {
      return localNickname;
    }

    public String getRemoteName() {
      return remoteName;
    }

    public String getRemoteNickname() {
      return remoteNickname;
    }

    public String getHomeTrack() {
      return homeTrack;
    }

    public String getConflictType() {
      return conflictType;
    }

    public String getUidA() {
      return uidA;
    }

    public String getUidB() {
      return uidB;
    }
  }

  /** Two drivers the club treats as one person (#1328), for the "Linked drivers" list. */
  public static final class DriverLink {
    @JsonProperty("uid_a")
    private final String uidA;

    @JsonProperty("uid_b")
    private final String uidB;

    @JsonProperty("name_a")
    private final String nameA;

    @JsonProperty("nickname_a")
    private final String nicknameA;

    @JsonProperty("here_a")
    private final boolean hereA;

    @JsonProperty("name_b")
    private final String nameB;

    @JsonProperty("nickname_b")
    private final String nicknameB;

    @JsonProperty("home_track_b")
    private final String homeTrackB;

    DriverLink(EloPeople.Link link) {
      EloPeople.Known a = link.first();
      EloPeople.Known b = link.second();
      this.uidA = a.uid;
      this.uidB = b.uid;
      this.nameA = a.name;
      this.nicknameA = a.nickname;
      this.hereA = a.local != null;
      this.nameB = b.name;
      this.nicknameB = b.nickname;
      this.homeTrackB = b.homeTrack != null ? b.homeTrack : "";
    }

    public String getUidA() {
      return uidA;
    }

    public String getUidB() {
      return uidB;
    }

    public String getNameA() {
      return nameA;
    }

    public String getNameB() {
      return nameB;
    }

    public boolean isHereA() {
      return hereA;
    }
  }

  /** A driver id as the club knows it, for the Driver Editor's link preview (#1328). */
  public static final class ClubPerson {
    @JsonProperty("uid")
    private final String uid;

    @JsonProperty("name")
    private final String name;

    @JsonProperty("nickname")
    private final String nickname;

    @JsonProperty("home_track")
    private final String homeTrack;

    @JsonProperty("here")
    private final boolean here;

    ClubPerson(EloPeople.Known k) {
      this.uid = k.uid;
      this.name = k.name;
      this.nickname = k.nickname;
      this.homeTrack = k.homeTrack != null ? k.homeTrack : "";
      this.here = k.local != null;
    }

    public String getUid() {
      return uid;
    }

    public String getName() {
      return name;
    }

    public String getNickname() {
      return nickname;
    }

    public String getHomeTrack() {
      return homeTrack;
    }

    public boolean isHere() {
      return here;
    }
  }

  /**
   * A driver's Club Sync id and the drivers of other PCs it's linked to, for the Driver Editor
   * (#1328). Each link names the other driver, so it can be unlinked from here.
   */
  public static final class DriverClubId {
    @JsonProperty("driver_id")
    private final String driverId;

    @JsonProperty("uid")
    private final String uid;

    @JsonProperty("sync_enabled")
    private final boolean syncEnabled;

    @JsonProperty("links")
    private final List<ClubPerson> links = new ArrayList<>();

    DriverClubId(String driverId, String uid, boolean syncEnabled) {
      this.driverId = driverId;
      this.uid = uid;
      this.syncEnabled = syncEnabled;
    }

    public String getDriverId() {
      return driverId;
    }

    public String getUid() {
      return uid;
    }

    public boolean isSyncEnabled() {
      return syncEnabled;
    }

    public List<ClubPerson> getLinks() {
      return links;
    }
  }

  /** Summary returned to UI/API after importing a bundle or running cloud sync. */
  public static final class SyncSummary {
    @JsonProperty("added_races")
    private final int addedRaces;

    @JsonProperty("skipped_duplicates")
    private final int skippedDuplicates;

    @JsonProperty("pushed_races")
    private final int pushedRaces;

    @JsonProperty("drivers_added")
    private final int driversAdded;

    @JsonProperty("conflicts")
    private final List<DriverConflict> conflicts;

    @JsonProperty("bundle")
    private final EloSyncBundle bundle;

    public SyncSummary(
        int addedRaces,
        int skippedDuplicates,
        int pushedRaces,
        int driversAdded,
        List<DriverConflict> conflicts,
        EloSyncBundle bundle) {
      this.addedRaces = addedRaces;
      this.skippedDuplicates = skippedDuplicates;
      this.pushedRaces = pushedRaces;
      this.driversAdded = driversAdded;
      this.conflicts = conflicts != null ? conflicts : new ArrayList<>();
      this.bundle = bundle;
    }

    public int getAddedRaces() {
      return addedRaces;
    }

    public int getSkippedDuplicates() {
      return skippedDuplicates;
    }

    public int getPushedRaces() {
      return pushedRaces;
    }

    public int getDriversAdded() {
      return driversAdded;
    }

    public List<DriverConflict> getConflicts() {
      return conflicts;
    }

    public EloSyncBundle getBundle() {
      return bundle;
    }
  }

  /** Sanitized sync status payload (never leaks raw trackKey back to clients). */
  public static final class SyncStatusView {
    @JsonProperty("enabled")
    private final boolean enabled;

    @JsonProperty("cloud_enabled")
    private final boolean cloudEnabled;

    @JsonProperty("hub_url")
    private final String hubUrl;

    @JsonProperty("default_hub_available")
    private final boolean defaultHubAvailable;

    @JsonProperty("using_default_hub")
    private final boolean usingDefaultHub;

    @JsonProperty("club_id")
    private final String clubId;

    @JsonProperty("club_name")
    private final String clubName;

    @JsonProperty("track_id")
    private final String trackId;

    @JsonProperty("location")
    private final String location;

    @JsonProperty("has_track_key")
    private final boolean hasTrackKey;

    @JsonProperty("track_key_hint")
    private final String trackKeyHint;

    @JsonProperty("website_url")
    private final String websiteUrl;

    @JsonProperty("auto_sync")
    private final boolean autoSync;

    /** Whether every lap time is shared with the hub (#1328); off by default. */
    @JsonProperty("send_lap_times")
    private boolean sendLapTimes;

    @JsonProperty("last_sync_at")
    private final long lastSyncAt;

    @JsonProperty("last_sync_status")
    private final String lastSyncStatus;

    @JsonProperty("last_sync_error")
    private final String lastSyncError;

    @JsonProperty("pending_count")
    private final int pendingCount;

    @JsonProperty("synced_races_count")
    private final int syncedRacesCount;

    @JsonProperty("synced_drivers_count")
    private final int syncedDriversCount;

    @JsonProperty("conflicts")
    private final List<DriverConflict> conflicts;

    @JsonProperty("linked_people")
    private List<DriverLink> linkedPeople = new ArrayList<>();

    SyncStatusView(
        EloSyncConfig config,
        boolean defaultHubAvailable,
        int pendingCount,
        int syncedRacesCount,
        int syncedDriversCount,
        List<DriverConflict> conflicts) {
      this.enabled = config.isEnabled();
      this.cloudEnabled = config.isCloudEnabled();
      this.hubUrl = config.getHubUrl();
      this.defaultHubAvailable = defaultHubAvailable;
      this.usingDefaultHub = config.getHubUrl().isEmpty() && defaultHubAvailable;
      this.clubId = config.getClubId();
      this.clubName = config.getClubName();
      this.trackId = config.getTrackId();
      this.location = config.getLocation();
      this.hasTrackKey = config.hasTrackKey();
      this.trackKeyHint = config.getMaskedTrackKeyHint();
      this.websiteUrl = config.getWebsiteUrl();
      this.autoSync = config.isAutoSync();
      this.lastSyncAt = config.getLastSyncAt();
      this.lastSyncStatus = config.getLastSyncStatus();
      this.lastSyncError = config.getLastSyncError();
      this.pendingCount = pendingCount;
      this.syncedRacesCount = syncedRacesCount;
      this.syncedDriversCount = syncedDriversCount;
      this.conflicts = conflicts;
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

    public boolean isDefaultHubAvailable() {
      return defaultHubAvailable;
    }

    public boolean isUsingDefaultHub() {
      return usingDefaultHub;
    }

    public String getClubId() {
      return clubId;
    }

    public String getClubName() {
      return clubName;
    }

    public String getTrackId() {
      return trackId;
    }

    public String getLocation() {
      return location;
    }

    public boolean isHasTrackKey() {
      return hasTrackKey;
    }

    public String getWebsiteUrl() {
      return websiteUrl;
    }

    public int getPendingCount() {
      return pendingCount;
    }

    public int getSyncedRacesCount() {
      return syncedRacesCount;
    }

    public int getSyncedDriversCount() {
      return syncedDriversCount;
    }

    public String getLastSyncStatus() {
      return lastSyncStatus;
    }

    public String getLastSyncError() {
      return lastSyncError;
    }

    public List<DriverConflict> getConflicts() {
      return conflicts;
    }

    public List<DriverLink> getLinkedPeople() {
      return linkedPeople;
    }

    public boolean isSendLapTimes() {
      return sendLapTimes;
    }
  }

  private final HttpTransport transport;
  private final ExecutorService backgroundExecutor;

  public EloSyncService() {
    this(new DefaultHttpTransport());
  }

  public EloSyncService(HttpTransport transport) {
    this.transport = transport;
    this.backgroundExecutor =
        Executors.newSingleThreadExecutor(
            r -> {
              Thread t = new Thread(r, "Elo-Cloud-Sync");
              t.setDaemon(true);
              return t;
            });
  }

  public static EloSyncService getInstance() {
    return instance;
  }

  /** Returns the configured default RC AI Cloud Hub URL, or empty if unavailable. */
  public String defaultHubUrl() {
    String prop = System.getProperty("rcai.eloCommunityHub");
    if (prop == null || prop.trim().isEmpty()) {
      prop = System.getenv("RCAI_ELO_COMMUNITY_HUB");
    }
    if (prop == null || prop.trim().isEmpty()) {
      prop = System.getProperty("rcai.eloSyncHub");
    }
    if (prop == null || prop.trim().isEmpty()) {
      prop = System.getenv("RCAI_ELO_SYNC_HUB");
    }
    String url = prop != null && !prop.trim().isEmpty() ? prop.trim() : defaultHubUrl;
    while (url != null && url.endsWith("/")) {
      url = url.substring(0, url.length() - 1);
    }
    return url != null ? url : "";
  }

  /** Resolves the hub URL for this config: custom URL if set, otherwise the default RC AI hub. */
  public String effectiveHubUrl(EloSyncConfig cfg) {
    if (cfg != null && !cfg.getHubUrl().isEmpty()) {
      return cfg.getHubUrl();
    }
    return defaultHubUrl();
  }

  public EloSyncConfig getSyncConfig(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return EloSyncConfig.defaults();
    }
    try {
      SqliteRepository<EloSyncConfig> repo =
          new SqliteRepository<>(ctx, TABLE_CONFIG, EloSyncConfig.class);
      EloSyncConfig existing = repo.findByEntityId(EloSyncConfig.DEFAULT_ENTITY_ID);
      if (existing != null) {
        if (!existing.isEnabled() && existing.getClubName().isEmpty() && !existing.hasTrackKey()) {
          EloSyncConfig migrated = tryMigrateLegacyCommunityConfig(ctx, existing);
          if (migrated != null) {
            repo.save(migrated);
            return migrated;
          }
        }
        return existing;
      }
      EloSyncConfig defaults = EloSyncConfig.defaults();
      EloSyncConfig migrated = tryMigrateLegacyCommunityConfig(ctx, defaults);
      EloSyncConfig toSave = migrated != null ? migrated : defaults;
      repo.save(toSave);
      return toSave;
    } catch (Exception e) {
      logger.error("Error loading ELO sync config", e);
      return EloSyncConfig.defaults();
    }
  }

  private EloSyncConfig tryMigrateLegacyCommunityConfig(DatabaseContext ctx, EloSyncConfig base) {
    try {
      SqliteRepository<EloCommunityConfig> legacyRepo =
          new SqliteRepository<>(ctx, TABLE_COMMUNITY_CONFIG, EloCommunityConfig.class);
      EloCommunityConfig comm = legacyRepo.findByEntityId(EloCommunityConfig.DEFAULT_ENTITY_ID);
      if (comm == null
          || (!comm.isEnabled() && !comm.isRegistered() && comm.getClubName().isEmpty())) {
        return null;
      }
      return base.withSettings(
          comm.isEnabled(),
          comm.isEnabled(),
          "",
          comm.getClubId(),
          comm.getClubName(),
          base.getTrackId(),
          comm.getClubLocation(),
          comm.getClubKey(),
          comm.getWebsiteUrl(),
          true);
    } catch (Exception e) {
      return null;
    }
  }

  public EloSyncConfig saveSyncConfig(DatabaseContext ctx, EloSyncConfig config) {
    EloSyncConfig sanitized = config != null ? config.copy() : EloSyncConfig.defaults();
    if (ctx != null && ctx.getConnection() != null) {
      try {
        new SqliteRepository<>(ctx, TABLE_CONFIG, EloSyncConfig.class).save(sanitized);
      } catch (Exception e) {
        logger.error("Error saving ELO sync config", e);
      }
    }
    return sanitized;
  }

  /**
   * Validates and updates sync configuration, auto-registering with the default hub or resolving an
   * existing club from an entered access key when Cloud Hub is enabled.
   */
  public SyncStatusView updateConfig(
      DatabaseContext ctx,
      boolean enabled,
      boolean cloudEnabled,
      String hubUrl,
      String clubId,
      String clubName,
      String trackId,
      String location,
      String trackKey,
      boolean autoSync)
      throws IOException {
    EloSyncConfig current = getSyncConfig(ctx);
    String cleanName = safeTrim(clubName);
    String cleanLocation = safeTrim(location);
    String cleanHubUrl = normalizeUrl(hubUrl);
    String cleanClubId = safeTrim(clubId);
    boolean newKeyProvided = trackKey != null && !trackKey.trim().isEmpty();

    if (enabled && cleanName.isEmpty()) {
      throw new IllegalArgumentException("Club name is required");
    }

    boolean hubChanged = !cleanHubUrl.equals(current.getHubUrl());
    String effectiveKey =
        newKeyProvided ? trackKey.trim() : (hubChanged ? "" : current.getTrackKey());
    String effectiveWebsite = hubChanged ? "" : current.getWebsiteUrl();
    String effectiveClubId = resolveBaseClubId(current, cleanClubId, cleanName, hubChanged);

    if (enabled && cloudEnabled) {
      String targetHub = !cleanHubUrl.isEmpty() ? cleanHubUrl : defaultHubUrl();
      if (targetHub.isEmpty()) {
        throw new IllegalStateException("Cloud Hub URL is required");
      }
      if (cleanHubUrl.isEmpty() && effectiveKey.isEmpty()) {
        RegistrationResult reg = registerWithHub(targetHub, cleanName, cleanLocation);
        effectiveClubId = reg.clubId;
        effectiveKey = reg.key;
        effectiveWebsite = reg.websiteUrl;
      } else if (newKeyProvided) {
        LookupResult looked =
            lookupClubByKey(targetHub, effectiveKey, cleanName, !cleanHubUrl.isEmpty());
        if (looked != null) {
          effectiveClubId = looked.clubId;
          if (!looked.websiteUrl.isEmpty()) {
            effectiveWebsite = looked.websiteUrl;
          }
        }
      }
    }

    EloSyncConfig updated =
        current.withSettings(
            enabled,
            cloudEnabled,
            cleanHubUrl,
            effectiveClubId,
            cleanName,
            trackId,
            cleanLocation,
            effectiveKey,
            effectiveWebsite,
            autoSync);
    saveSyncConfig(ctx, updated);
    return getSyncStatus(ctx);
  }

  private static String resolveBaseClubId(
      EloSyncConfig current, String requestedClubId, String clubName, boolean hubChanged) {
    if (!requestedClubId.isEmpty() && !"default-club".equals(requestedClubId) && !hubChanged) {
      return EloSyncConfig.sanitizeSlug(requestedClubId);
    }
    if (!hubChanged && current.hasTrackKey() && !"default-club".equals(current.getClubId())) {
      return current.getClubId();
    }
    if (!requestedClubId.isEmpty() && !"default-club".equals(requestedClubId)) {
      return EloSyncConfig.sanitizeSlug(requestedClubId);
    }
    return EloSyncConfig.sanitizeSlug(clubName);
  }

  private RegistrationResult registerWithHub(String hubBase, String name, String location)
      throws IOException {
    Map<String, String> body = new LinkedHashMap<>();
    body.put("name", name);
    body.put("location", location);
    HttpResponse resp =
        transport.postJson(
            hubBase + "/api/register", "", "", OBJECT_MAPPER.writeValueAsString(body));
    if (resp.getStatus() < 200 || resp.getStatus() >= 300) {
      throw new IOException(
          "Registering club returned HTTP " + resp.getStatus() + ": " + resp.getBody());
    }
    JsonNode json = OBJECT_MAPPER.readTree(resp.getBody());
    String id = json.path("club_id").asText("");
    String key = json.path("key").asText("");
    if (id.isEmpty() || key.isEmpty()) {
      throw new IOException("The Cloud Hub did not return a club id and access key");
    }
    return new RegistrationResult(id, key, json.path("website_url").asText(""));
  }

  private LookupResult lookupClubByKey(
      String hubBase, String accessKey, String clubName, boolean allowFallbackOnNetworkError)
      throws IOException {
    String encodedClub = URLEncoder.encode(clubName, StandardCharsets.UTF_8.name());
    HttpResponse resp;
    try {
      resp = transport.getJson(hubBase + "/api/lookup?club=" + encodedClub, accessKey, "");
    } catch (IOException ex) {
      if (allowFallbackOnNetworkError) {
        return null;
      }
      throw ex;
    }
    if (resp.getStatus() == 401 || resp.getStatus() == 403) {
      throw new IllegalArgumentException("Invalid access key for Cloud Hub");
    }
    if (resp.getStatus() == 404 || resp.getStatus() == 405) {
      return null;
    }
    if (resp.getStatus() < 200 || resp.getStatus() >= 300) {
      throw new IOException(
          "Verifying access key returned HTTP " + resp.getStatus() + ": " + resp.getBody());
    }
    JsonNode json = OBJECT_MAPPER.readTree(resp.getBody());
    String id = json.path("club_id").asText("");
    if (id.isEmpty()) {
      return null;
    }
    return new LookupResult(id, json.path("website_url").asText(""));
  }

  private static final class RegistrationResult {
    final String clubId;
    final String key;
    final String websiteUrl;

    RegistrationResult(String clubId, String key, String websiteUrl) {
      this.clubId = clubId;
      this.key = key;
      this.websiteUrl = websiteUrl;
    }
  }

  private static final class LookupResult {
    final String clubId;
    final String websiteUrl;

    LookupResult(String clubId, String websiteUrl) {
      this.clubId = clubId;
      this.websiteUrl = websiteUrl;
    }
  }

  public SyncStatusView getSyncStatus(DatabaseContext ctx) {
    EloSyncConfig cfg = getSyncConfig(ctx);
    List<SyncedRace> syncedRaces = getSyncedRaces(ctx);
    List<SyncedPerson> syncedDrivers = getSyncedDrivers(ctx);
    List<RaceHistoryRecord> localRaces =
        ctx != null && ctx.getConnection() != null
            ? DatabaseService.getInstance().getRaceHistory(ctx, false)
            : Collections.emptyList();
    int pending = collectUnsyncedLocalRaces(ctx, localRaces, cfg, false).size();
    List<DriverConflict> conflicts = findDriverConflicts(ctx, syncedDrivers);
    SyncStatusView view =
        new SyncStatusView(
            cfg,
            !defaultHubUrl().isEmpty(),
            pending,
            syncedRaces.size(),
            syncedDrivers.size(),
            conflicts);
    if (ctx != null && ctx.getConnection() != null) {
      for (EloPeople.Link link : buildPeople(ctx, syncedRaces).links()) {
        view.linkedPeople.add(new DriverLink(link));
      }
    }
    view.sendLapTimes = isSendLapTimes(ctx);
    return view;
  }

  public List<SyncedRace> getSyncedRaces(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return Collections.emptyList();
    }
    return new SqliteRepository<>(ctx, TABLE_SYNCED_RACES, SyncedRace.class).findAll();
  }

  public List<SyncedPerson> getSyncedDrivers(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return Collections.emptyList();
    }
    return new SqliteRepository<>(ctx, TABLE_SYNCED_DRIVERS, SyncedPerson.class).findAll();
  }

  /** Builds a portable `.rcelo.json` outbox bundle of local counted real races. */
  public EloSyncBundle buildExportBundle(
      DatabaseContext ctx, boolean exportAll, boolean markAsUploaded) {
    EloSyncConfig cfg = getSyncConfig(ctx);
    List<RaceHistoryRecord> localRaces =
        ctx != null && ctx.getConnection() != null
            ? DatabaseService.getInstance().getRaceHistory(ctx, false)
            : Collections.emptyList();
    List<RaceHistoryRecord> eligible = collectUnsyncedLocalRaces(ctx, localRaces, cfg, exportAll);

    Map<String, SyncedPerson> driverMap = new LinkedHashMap<>();
    List<SyncedRace> races = new ArrayList<>();
    Set<String> exportedFingerprints = new HashSet<>();

    String effectiveSourceName =
        !cfg.getLocation().isEmpty() ? cfg.getLocation() : cfg.getEffectiveClubName();
    for (RaceHistoryRecord rec : eligible) {
      SyncedRace sr = toSyncedRace(ctx, rec, cfg, effectiveSourceName);
      if (sr != null && sr.getEntries().size() >= 2) {
        races.add(sr);
        exportedFingerprints.add(sr.getFingerprint());
        collectDriversFromRace(sr, driverMap, effectiveSourceName);
      }
    }

    if (markAsUploaded && !exportedFingerprints.isEmpty()) {
      EloSyncConfig updated =
          cfg.withSyncOutcome(
              System.currentTimeMillis(),
              cfg.getLastSyncStatus(),
              cfg.getLastSyncError(),
              exportedFingerprints);
      saveSyncConfig(ctx, updated);
    }

    EloSyncBundle bundle = new EloSyncBundle();
    bundle.setSchemaVersion(EloSyncBundle.CURRENT_SCHEMA_VERSION);
    bundle.setExportedAt(System.currentTimeMillis());
    bundle.setClubId(cfg.getClubId());
    bundle.setSourceTrackId(cfg.getTrackId());
    bundle.setSourceTrackName(effectiveSourceName);
    bundle.setInstallationId(ResultIds.installationIdOf(ctx));
    bundle.setDecisions(new ArrayList<>(getAnswers(ctx)));
    bundle.setDrivers(new ArrayList<>(driverMap.values()));
    bundle.setRaces(races);
    return bundle;
  }

  /** Imports a USB/Cloud ELO bundle idempotently, preserving `(name, nickname)` deduplication. */
  public SyncSummary importBundle(DatabaseContext ctx, EloSyncBundle bundle) {
    if (bundle == null || ctx == null || ctx.getConnection() == null) {
      return new SyncSummary(0, 0, 0, 0, Collections.emptyList(), null);
    }
    EloSyncConfig cfg = getSyncConfig(ctx);
    Set<String> localFingerprints = collectLocalFingerprints(ctx);

    SqliteRepository<SyncedRace> raceRepo =
        new SqliteRepository<>(ctx, TABLE_SYNCED_RACES, SyncedRace.class);
    Map<String, SyncedRace> existingRemote = new HashMap<>();
    for (SyncedRace r : raceRepo.findAll()) {
      if (r != null && r.getFingerprint() != null) {
        existingRemote.put(r.getFingerprint(), r);
      }
    }

    int added = 0;
    int skipped = 0;
    List<SyncedPerson> candidateDrivers = new ArrayList<>(bundle.getDrivers());
    for (SyncedRace incoming : bundle.getRaces()) {
      if (incoming == null || incoming.getEntries() == null || incoming.getEntries().size() < 2) {
        skipped++;
        continue;
      }
      String fp = incoming.getFingerprint();
      if (fp == null || fp.trim().isEmpty()) {
        fp = computeSyncedRaceFingerprint(incoming);
        incoming.setFingerprint(fp);
      }
      if (localFingerprints.contains(fp) || existingRemote.containsKey(fp)) {
        skipped++;
        continue;
      }
      if (incoming.getTimestamp() <= 0) {
        skipped++;
        continue;
      }
      if (incoming.getClubId() == null || incoming.getClubId().trim().isEmpty()) {
        incoming.setClubId(bundle.getClubId() != null ? bundle.getClubId() : cfg.getClubId());
      }
      // A USB file keeps its lap times (#1328). The hub's /snapshot never has them, so a cloud sync
      // still brings only the totals.
      raceRepo.save(incoming);
      existingRemote.put(fp, incoming);
      collectDriversFromRace(incoming, new LinkedHashMap<>(), incoming.getSourceTrackName())
          .forEach(candidateDrivers::add);
      added++;
    }

    int driversAdded = upsertSyncedDrivers(ctx, candidateDrivers);
    // The club's "Same person?" answers (#1328): an answer only replaces an older one.
    for (EloSyncDecision decision : bundle.getDecisions()) {
      if (decision != null
          && GlobalIds.isValid(decision.getA())
          && GlobalIds.isValid(decision.getB())
          && !decision.getA().equals(decision.getB())) {
        saveAnswer(ctx, decision);
      }
    }
    List<DriverConflict> conflicts = findDriverConflicts(ctx, getSyncedDrivers(ctx));
    saveSyncConfig(
        ctx,
        cfg.withSyncOutcome(
            System.currentTimeMillis(), EloSyncConfig.STATUS_SYNCED, "", Collections.emptySet()));
    return new SyncSummary(added, skipped, 0, driversAdded, conflicts, null);
  }

  /** Pushes queued outbox races to the Cloud Hub relay, pulls snapshot, and publishes ratings. */
  public SyncSummary syncWithCloud(DatabaseContext ctx, boolean pushAllLocal) {
    EloSyncConfig cfg = getSyncConfig(ctx);
    if (!cfg.isEnabled() || !cfg.isCloudEnabled()) {
      throw new IllegalStateException("Cloud ELO sync is not enabled");
    }
    String targetHub = effectiveHubUrl(cfg);
    if (targetHub.isEmpty()) {
      throw new IllegalStateException("Cloud Hub URL is required");
    }

    // When this PC now sends more race data than before (#1328: a new app, or lap times switched
    // on), every local race is sent once more, so the hub gets the new data for older races too.
    int dataVersion = EloRaceData.versionFor(isSendLapTimes(ctx));
    boolean resendAll = statsVersionSent(ctx) < dataVersion;
    EloSyncBundle outbox = buildExportBundle(ctx, pushAllLocal || resendAll, false);
    int pushed = 0;
    try {
      String clubPath = targetHub + "/api/clubs/" + cfg.getClubId();
      // Answers travel too, so a push also happens with only answers to share (#1328).
      if (!outbox.getRaces().isEmpty() || !outbox.getDecisions().isEmpty()) {
        HttpResponse pushResp =
            transport.postJson(
                clubPath + "/sync",
                cfg.getTrackKey(),
                cfg.getTrackId(),
                OBJECT_MAPPER.writeValueAsString(outbox));
        if (pushResp.getStatus() < 200 || pushResp.getStatus() >= 300) {
          throw new IOException(
              "Hub push returned HTTP " + pushResp.getStatus() + ": " + pushResp.getBody());
        }
        pushed = outbox.getRaces().size();
        Set<String> uploaded = new HashSet<>();
        for (SyncedRace r : outbox.getRaces()) {
          if (r.getFingerprint() != null) uploaded.add(r.getFingerprint());
        }
        cfg =
            cfg.withSyncOutcome(
                System.currentTimeMillis(), EloSyncConfig.STATUS_SYNCED, "", uploaded);
        saveSyncConfig(ctx, cfg);
      }
      if (resendAll) {
        setStatsVersionSent(ctx, dataVersion);
      }

      HttpResponse pullResp =
          transport.getJson(clubPath + "/snapshot", cfg.getTrackKey(), cfg.getTrackId());
      if (pullResp.getStatus() < 200 || pullResp.getStatus() >= 300) {
        throw new IOException(
            "Hub pull returned HTTP " + pullResp.getStatus() + ": " + pullResp.getBody());
      }
      EloSyncBundle remote = OBJECT_MAPPER.readValue(pullResp.getBody(), EloSyncBundle.class);
      SyncSummary importSummary = importBundle(ctx, remote);
      publishRatingsSnapshot(ctx, getSyncConfig(ctx), clubPath);
      return new SyncSummary(
          importSummary.getAddedRaces(),
          importSummary.getSkippedDuplicates(),
          pushed,
          importSummary.getDriversAdded(),
          importSummary.getConflicts(),
          remote);
    } catch (Exception e) {
      String msg = e.getMessage() != null ? e.getMessage() : "Sync error";
      String status =
          !outbox.getRaces().isEmpty()
              ? EloSyncConfig.STATUS_OFFLINE_QUEUED
              : EloSyncConfig.STATUS_ERROR;
      saveSyncConfig(ctx, cfg.withSyncOutcome(0L, status, msg, Collections.emptySet()));
      throw new IllegalStateException(msg, e);
    }
  }

  /**
   * Relays an offline USB `.rcelo.json` bundle from an air-gapped Track PC through this connected
   * computer to the Cloud Hub, then returns the refreshed snapshot bundle for writing back to USB.
   */
  public SyncSummary relayOfflineBundleToCloud(DatabaseContext ctx, EloSyncBundle usbBundle) {
    EloSyncConfig cfg = getSyncConfig(ctx);
    String targetHub = effectiveHubUrl(cfg);
    if (!cfg.isEnabled() || !cfg.isCloudEnabled() || targetHub.isEmpty()) {
      throw new IllegalStateException("Configure and enable Cloud Hub before relaying a USB file");
    }
    if (usbBundle == null) {
      throw new IllegalArgumentException("Bundle payload is required");
    }
    try {
      String clubId =
          usbBundle.getClubId() != null && !usbBundle.getClubId().trim().isEmpty()
              ? EloSyncConfig.sanitizeSlug(usbBundle.getClubId())
              : cfg.getClubId();
      String clubPath = targetHub + "/api/clubs/" + clubId;
      HttpResponse pushResp =
          transport.postJson(
              clubPath + "/sync",
              cfg.getTrackKey(),
              cfg.getTrackId(),
              OBJECT_MAPPER.writeValueAsString(usbBundle));
      if (pushResp.getStatus() < 200 || pushResp.getStatus() >= 300) {
        throw new IOException(
            "Hub relay returned HTTP " + pushResp.getStatus() + ": " + pushResp.getBody());
      }
      HttpResponse pullResp =
          transport.getJson(clubPath + "/snapshot", cfg.getTrackKey(), cfg.getTrackId());
      if (pullResp.getStatus() < 200 || pullResp.getStatus() >= 300) {
        throw new IOException(
            "Hub pull returned HTTP " + pullResp.getStatus() + ": " + pullResp.getBody());
      }
      EloSyncBundle remote = OBJECT_MAPPER.readValue(pullResp.getBody(), EloSyncBundle.class);
      SyncSummary imported = importBundle(ctx, remote);
      publishRatingsSnapshot(ctx, getSyncConfig(ctx), clubPath);
      return new SyncSummary(
          imported.getAddedRaces(),
          imported.getSkippedDuplicates(),
          usbBundle.getRaces().size(),
          imported.getDriversAdded(),
          imported.getConflicts(),
          remote);
    } catch (Exception e) {
      throw new IllegalStateException(e.getMessage() != null ? e.getMessage() : "Relay failed", e);
    }
  }

  private void publishRatingsSnapshot(DatabaseContext ctx, EloSyncConfig cfg, String clubPath)
      throws IOException {
    // Drivers are keyed by person (#1328), so every PC of the club sends the same website key, and
    // each driver lists their global ids so the website can find their laps in the race files.
    EloPeople people = buildPeople(ctx, getSyncedRaces(ctx));
    EloCommunitySnapshot snapshot =
        EloCommunityRatings.toSnapshot(
            EloCommunityRatings.computeOverall(ctx),
            new EloCommunitySnapshot.Club(cfg.getEffectiveClubName(), cfg.getLocation(), ""),
            cfg.getClubId(),
            System.currentTimeMillis(),
            people::personOfDriverId,
            people::uidsOfDriverId);
    HttpResponse resp =
        transport.postJson(
            clubPath + "/ratings",
            cfg.getTrackKey(),
            cfg.getTrackId(),
            OBJECT_MAPPER.writeValueAsString(snapshot));
    int code = resp.getStatus();
    if (code == 404 || code == 405 || code == 501 || code == 503) {
      logger.debug("Ratings endpoint unavailable on hub ({}), skipping ratings publish", code);
      return;
    }
    if (code < 200 || code >= 300) {
      throw new IOException("Ratings upload returned HTTP " + code + ": " + resp.getBody());
    }
    String websiteUrl = OBJECT_MAPPER.readTree(resp.getBody()).path("website_url").asText("");
    if (!websiteUrl.isEmpty() && !websiteUrl.equals(cfg.getWebsiteUrl())) {
      saveSyncConfig(ctx, cfg.withWebsiteUrl(websiteUrl));
    }
  }

  /** At startup: run a delayed background sync so start-up itself isn't slowed. */
  public void onStartup(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null || !backgroundSyncs) {
      return;
    }
    EloSyncConfig cfg = getSyncConfig(ctx);
    if (!cfg.isEnabled()
        || !cfg.isCloudEnabled()
        || !cfg.isAutoSync()
        || effectiveHubUrl(cfg).isEmpty()
        || !cfg.hasTrackKey()) {
      return;
    }
    if (!startupQueued.compareAndSet(false, true)) {
      return;
    }
    backgroundExecutor.submit(
        () -> {
          try {
            Thread.sleep(STARTUP_DELAY_MS);
          } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
          }
          startupQueued.set(false);
          try {
            syncWithCloud(ctx, false);
          } catch (Exception ex) {
            logger.warn("Startup ELO cloud sync queued offline: {}", ex.getMessage());
          }
        });
  }

  /** Fires non-blocking background auto-sync after a completed real race is saved locally. */
  public void onLocalRaceSaved(DatabaseContext ctx, RaceHistoryRecord savedRecord) {
    if (ctx == null || savedRecord == null || savedRecord.isDemo() || !backgroundSyncs) {
      return;
    }
    EloSyncConfig cfg = getSyncConfig(ctx);
    if (!cfg.isEnabled()
        || !cfg.isCloudEnabled()
        || !cfg.isAutoSync()
        || effectiveHubUrl(cfg).isEmpty()) {
      return;
    }
    backgroundExecutor.submit(
        () -> {
          try {
            syncWithCloud(ctx, false);
          } catch (Exception ex) {
            logger.warn("Background ELO cloud sync queued offline: {}", ex.getMessage());
          }
        });
  }

  /**
   * Merges local real race history with synced club races, automatically linking entrants by exact
   * normalized `(name, nickname)` pairs to local `Driver` entity IDs or deterministic `club:*` IDs.
   */
  public List<RaceHistoryRecord> mergeLocalAndSyncedHistory(
      DatabaseContext ctx, List<RaceHistoryRecord> localRealHistory) {
    List<RaceHistoryRecord> merged = new ArrayList<>();
    Set<String> seenFingerprints = new HashSet<>();
    if (localRealHistory != null) {
      for (RaceHistoryRecord r : localRealHistory) {
        if (r == null) continue;
        merged.add(r);
        String fp = computeLocalFingerprint(r);
        if (fp != null && !fp.isEmpty()) {
          seenFingerprints.add(fp);
        }
      }
    }
    if (ctx == null || ctx.getConnection() == null) {
      return merged;
    }
    EloSyncConfig cfg = getSyncConfig(ctx);
    List<SyncedRace> synced = getSyncedRaces(ctx);
    if (!cfg.isEnabled() && synced.isEmpty()) {
      return merged;
    }
    EloPeople people = buildPeople(ctx, synced);
    List<Team> localTeams = new SqliteRepository<>(ctx, "teams", Team.class).findAll();
    Map<String, Team> localTeamsByName = buildLocalTeamMap(localTeams);
    for (SyncedRace sr : synced) {
      if (sr == null || sr.getFingerprint() == null) continue;
      if (seenFingerprints.contains(sr.getFingerprint())) continue;
      seenFingerprints.add(sr.getFingerprint());
      merged.add(toSyntheticHistoryRecord(sr, people, localTeams, localTeamsByName));
    }
    return merged;
  }

  private List<RaceHistoryRecord> collectUnsyncedLocalRaces(
      DatabaseContext ctx,
      List<RaceHistoryRecord> localRaces,
      EloSyncConfig cfg,
      boolean includeAlreadyUploaded) {
    if (localRaces == null || localRaces.isEmpty()) {
      return Collections.emptyList();
    }
    Set<String> uploaded = cfg.getUploadedFingerprints();
    Map<String, Boolean> excludedCache = new HashMap<>();
    List<RaceHistoryRecord> out = new ArrayList<>();
    for (RaceHistoryRecord rec : localRaces) {
      if (rec == null || rec.isDemo() || rec.isEventSummary() || rec.getDrivers() == null) {
        continue;
      }
      if (isRaceExcluded(ctx, rec, excludedCache)) {
        continue;
      }
      String fp = computeLocalFingerprint(rec);
      if (!includeAlreadyUploaded && uploaded.contains(fp)) {
        continue;
      }
      out.add(rec);
    }
    out.sort(Comparator.comparingLong(DriverRatings::timeOf));
    return out;
  }

  private boolean isRaceExcluded(
      DatabaseContext ctx, RaceHistoryRecord rec, Map<String, Boolean> cache) {
    String raceId =
        rec.getOriginalEntityId() != null
            ? rec.getOriginalEntityId()
            : rec.getModel() != null ? rec.getModel().getEntityId() : null;
    if (raceId != null && ctx != null && ctx.getConnection() != null) {
      Boolean current =
          cache.computeIfAbsent(
              raceId,
              id -> {
                Race saved = DatabaseService.getInstance().getRace(ctx, id);
                return saved != null && saved.isExcludeFromRankings();
              });
      if (Boolean.TRUE.equals(current)) {
        return true;
      }
    }
    return rec.getModel() != null && rec.getModel().isExcludeFromRankings();
  }

  private SyncedRace toSyncedRace(
      DatabaseContext ctx, RaceHistoryRecord rec, EloSyncConfig cfg, String effectiveSourceName) {
    List<DriverRatings.Entry> entries =
        DriverRatings.entriesOf(
            rec, new DriverRatings.Options().withTeams(DriverRatings.TEAMS_TEAM));
    if (entries.size() < 2) {
      return null;
    }
    Map<String, Driver> byId = buildLocalDriverIdMap(rec);
    Map<String, Team> teamById = buildLocalTeamIdMap(rec);

    SyncedRace sr = new SyncedRace();
    sr.setFingerprint(computeLocalFingerprint(rec));
    sr.setClubId(cfg.getClubId());
    sr.setSourceTrackId(cfg.getTrackId());
    sr.setSourceTrackName(effectiveSourceName);
    sr.setTimestamp(DriverRatings.timeOf(rec));
    sr.setRaceId(
        rec.getOriginalEntityId() != null
            ? rec.getOriginalEntityId()
            : rec.getModel() != null ? rec.getModel().getEntityId() : "");
    sr.setRaceName(DriverRatings.raceNameOf(rec, sr.getFingerprint()));
    sr.setSeasonId(rec.getSeasonEntityId());
    sr.setEventId(rec.getEventId());
    sr.setEventName(rec.getEventName());
    sr.setExcluded(rec.getModel() != null && rec.getModel().isExcludeFromRankings());
    // The global ids (#1328), so other PCs know exactly which result, setup, track, season and
    // event this is. Only additive: the fingerprint stays the key.
    sr.setUid(GlobalIds.uidOfEntityId(ctx, "race_history", rec.getId()));
    sr.setInstallationId(
        GlobalIds.isValid(rec.getInstallationId()) ? rec.getInstallationId() : null);
    sr.setRaceUid(GlobalIds.uidOf(ctx, "races", rec.getModel()));
    sr.setTrackUid(GlobalIds.uidOf(ctx, "tracks", rec.getTrack()));
    sr.setSeasonUid(GlobalIds.uidOfEntityId(ctx, "seasons", rec.getSeasonEntityId()));
    sr.setEventUid(GlobalIds.uidOfEntityId(ctx, "events", rec.getEventId()));

    List<SyncedEntry> syncedEntries = new ArrayList<>();
    Map<RaceParticipant, SyncedEntry> entryOf = new java.util.IdentityHashMap<>();
    Map<String, Integer> groupMap = DriverRatings.groupsOf(rec.getHeats());
    for (RaceParticipant p : rec.getDrivers()) {
      if (p == null || p.isStepUpParticipant() || p.isEmptyParticipant() || p.getRank() <= 0) {
        continue;
      }
      SyncedEntry se =
          toSyncedEntry(ctx, p, groupMap.getOrDefault(p.getStableId(), 0), byId, teamById);
      if (se != null) {
        syncedEntries.add(se);
        entryOf.put(p, se);
      }
    }
    sr.setEntries(syncedEntries);
    // The race data for the website (#1328): totals, format, track and cars, and lap times when
    // the club switched them on.
    EloRaceData.fill(ctx, rec, sr, entryOf, isSendLapTimes(ctx));
    return sr;
  }

  private SyncedEntry toSyncedEntry(
      DatabaseContext ctx,
      RaceParticipant p,
      int group,
      Map<String, Driver> driverById,
      Map<String, Team> teamById) {
    SyncedEntry se = new SyncedEntry();
    se.setRank(p.getRank());
    se.setGroup(group);
    if (p.isTeamParticipant()) {
      Team t = p.getTeam();
      if (t == null) return null;
      Team resolvedTeam = t.getEntityId() != null ? teamById.getOrDefault(t.getEntityId(), t) : t;
      se.setKind(DriverRatings.KIND_TEAM);
      se.setName(safeTrim(resolvedTeam.getName()));
      se.setNickname(safeTrim(resolvedTeam.getName()));
      se.setUid(GlobalIds.uidOf(ctx, "teams", resolvedTeam));
      List<SyncedPerson> members = new ArrayList<>();
      if (p.getTeamDrivers() != null) {
        for (Driver td : p.getTeamDrivers()) {
          if (td != null && !Driver.isEmpty(td)) {
            Driver resolved =
                td.getEntityId() != null ? driverById.getOrDefault(td.getEntityId(), td) : td;
            SyncedPerson member =
                new SyncedPerson(
                    safeTrim(resolved.getName()),
                    fallbackNickname(resolved.getName(), resolved.getNickname()),
                    "");
            member.setUid(GlobalIds.uidOf(ctx, "drivers", resolved));
            members.add(member);
          }
        }
      }
      se.setTeamMembers(members);
      return se;
    }
    Driver d = p.getDriver();
    if (d == null || Driver.isEmpty(d) || d.getEntityId() == null) {
      return null;
    }
    if (d.getEntityId().startsWith(Driver.STEP_UP_DRIVER_ID_PREFIX)) {
      return null;
    }
    Driver resolved = driverById.getOrDefault(d.getEntityId(), d);
    se.setKind(DriverRatings.KIND_DRIVER);
    se.setName(safeTrim(resolved.getName()));
    se.setNickname(fallbackNickname(resolved.getName(), resolved.getNickname()));
    se.setUid(GlobalIds.uidOf(ctx, "drivers", resolved));
    return se;
  }

  private RaceHistoryRecord toSyntheticHistoryRecord(
      SyncedRace sr, EloPeople people, List<Team> localTeams, Map<String, Team> localTeamsByName) {
    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId("sync-" + sr.getFingerprint());
    rec.setPackageFingerprint(sr.getFingerprint());
    rec.setTimestamp(sr.getTimestamp());
    rec.setDemo(false);
    rec.setSeasonEntityId(sr.getSeasonId());
    rec.setEventId(sr.getEventId());
    rec.setEventName(sr.getEventName());
    rec.setSourceTrackName(sr.getSourceTrackName());
    String scopedRaceId =
        sr.getSourceTrackId() != null && !sr.getSourceTrackId().isEmpty()
            ? "sync:" + sr.getSourceTrackId() + ":" + sr.getRaceId()
            : "sync:" + sr.getRaceId();
    rec.setOriginalEntityId(scopedRaceId);
    rec.setModel(
        new Race.Builder()
            .withEntityId(scopedRaceId)
            .withName(sr.getRaceName())
            .withExcludeFromRankings(sr.isExcluded())
            .build());

    List<RaceParticipant> participants = new ArrayList<>();
    Map<Integer, List<RaceParticipant>> byGroup = new LinkedHashMap<>();
    for (SyncedEntry se : sr.getEntries()) {
      RaceParticipant rp = toRaceParticipant(se, people, localTeams, localTeamsByName);
      if (rp != null) {
        participants.add(rp);
        byGroup.computeIfAbsent(se.getGroup(), g -> new ArrayList<>()).add(rp);
      }
    }
    rec.setDrivers(participants);
    if (byGroup.size() > 1 || (byGroup.size() == 1 && !byGroup.containsKey(0))) {
      List<Heat> heats = new ArrayList<>();
      for (Map.Entry<Integer, List<RaceParticipant>> entry : byGroup.entrySet()) {
        List<DriverHeatData> dhds = new ArrayList<>();
        for (RaceParticipant rp : entry.getValue()) {
          dhds.add(new DriverHeatData(rp));
        }
        Heat heat = new Heat(1, dhds, false);
        heat.setGroup(entry.getKey());
        heats.add(heat);
      }
      rec.setHeats(heats);
    }
    return rec;
  }

  private RaceParticipant toRaceParticipant(
      SyncedEntry se, EloPeople people, List<Team> localTeams, Map<String, Team> localTeamsByName) {
    if (se == null || se.getRank() <= 0) {
      return null;
    }
    if (DriverRatings.KIND_TEAM.equals(se.getKind())) {
      // A team is matched by its global id first (#1328), then by name as before.
      String teamKey = safeTrim(se.getName()).toLowerCase(Locale.ROOT);
      Team localTeam = GlobalIds.findByEntityId(localTeams, se.getUid());
      if (localTeam == null) {
        localTeam = localTeamsByName.get(teamKey);
      }
      String teamId =
          localTeam != null ? localTeam.getEntityId() : "club-t-" + shortHash("team|" + teamKey);
      Team team = new Team(se.getName(), null, new ArrayList<>(), teamId, null);
      RaceParticipant rp = new RaceParticipant(team);
      rp.setRank(se.getRank());
      List<Driver> members = new ArrayList<>();
      for (SyncedPerson sp : se.getTeamMembers()) {
        members.add(people.resolve(sp.getUid(), sp.getName(), sp.getNickname()));
      }
      rp.setTeamDrivers(members);
      return rp;
    }
    Driver resolved = people.resolve(se.getUid(), se.getName(), se.getNickname());
    RaceParticipant rp = new RaceParticipant(resolved);
    rp.setRank(se.getRank());
    return rp;
  }

  private static final String SEND_LAP_TIMES_KEY = "elo_sync_send_lap_times";
  private static final String STATS_VERSION_SENT_KEY = "elo_sync_stats_version_sent";

  /** Whether this club shares every lap time with the hub (#1328); off unless switched on. */
  public boolean isSendLapTimes(DatabaseContext ctx) {
    return ctx != null
        && ctx.getConnection() != null
        && "true".equals(ctx.getSystemInfo(SEND_LAP_TIMES_KEY));
  }

  public void setSendLapTimes(DatabaseContext ctx, boolean send) {
    if (ctx != null && ctx.getConnection() != null) {
      ctx.setSystemInfo(SEND_LAP_TIMES_KEY, send ? "true" : "false");
    }
  }

  /** The race data version this PC last sent all its races with (#1328); 0 before. */
  int statsVersionSent(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) return 0;
    try {
      String v = ctx.getSystemInfo(STATS_VERSION_SENT_KEY);
      return v != null ? Integer.parseInt(v.trim()) : 0;
    } catch (NumberFormatException e) {
      return 0;
    }
  }

  private void setStatsVersionSent(DatabaseContext ctx, int version) {
    ctx.setSystemInfo(STATS_VERSION_SENT_KEY, String.valueOf(version));
  }

  /** Who is who in this club's synced races, with the users' answers (#1328). */
  EloPeople buildPeople(DatabaseContext ctx, List<SyncedRace> synced) {
    return EloPeople.build(
        new SqliteRepository<>(ctx, "drivers", Driver.class).findAll(),
        synced,
        getAnswers(ctx),
        ResultIds.installationIdOf(ctx));
  }

  /** The users' "Same person?" answers on this PC (#1328). */
  public List<EloSyncDecision> getAnswers(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return Collections.emptyList();
    }
    return new SqliteRepository<>(ctx, TABLE_DECISIONS, EloSyncDecision.class).findAll();
  }

  /**
   * Answers "Same person?" for two drivers by their global ids (#1328). The newest answer for a
   * pair wins, so "different" after "same" undoes a link.
   */
  public EloSyncDecision answer(DatabaseContext ctx, String uidA, String uidB, boolean same) {
    if (!GlobalIds.isValid(uidA) || !GlobalIds.isValid(uidB) || uidA.equalsIgnoreCase(uidB)) {
      throw new IllegalArgumentException("Two different driver ids are needed");
    }
    // The user's answer is always the newest one here, even right after an earlier answer for the
    // same pair (e.g. Same, then Unlink within the same millisecond, or a clock that went back).
    EloSyncDecision stored =
        new SqliteRepository<>(ctx, TABLE_DECISIONS, EloSyncDecision.class)
            .findByEntityId(EloSyncDecision.pairKey(uidA, uidB));
    long at = System.currentTimeMillis();
    if (stored != null && at <= stored.getAt()) {
      at = stored.getAt() + 1;
    }
    EloSyncDecision decision =
        new EloSyncDecision(
            uidA,
            uidB,
            same ? EloSyncDecision.SAME : EloSyncDecision.DIFFERENT,
            at,
            ResultIds.installationIdOf(ctx));
    saveAnswer(ctx, decision);
    return decision;
  }

  /**
   * A driver's Club Sync id and its links, for the Driver Editor (#1328). Null for an unknown
   * driver. Every link names the other driver of the pair, so the editor can unlink it.
   */
  public DriverClubId driverClubId(DatabaseContext ctx, String driverEntityId) {
    Driver driver = localDriver(ctx, driverEntityId);
    if (driver == null) return null;
    DriverClubId view =
        new DriverClubId(
            driver.getEntityId(),
            driver.getEntityId().toLowerCase(java.util.Locale.ROOT),
            getSyncConfig(ctx).isEnabled());
    String own = driver.getEntityId().toLowerCase(java.util.Locale.ROOT);
    for (EloPeople.Link link : buildPeople(ctx, getSyncedRaces(ctx)).linksOf(own)) {
      EloPeople.Known other = own.equals(link.first().uid) ? link.second() : link.first();
      if (!own.equals(other.uid)) view.links.add(new ClubPerson(other));
    }
    return view;
  }

  /** What the club knows about a pasted driver id (#1328), or null when it isn't known here. */
  public ClubPerson lookupPerson(DatabaseContext ctx, String uid) {
    EloPeople.Known k = buildPeople(ctx, getSyncedRaces(ctx)).lookup(uid);
    return k != null ? new ClubPerson(k) : null;
  }

  /**
   * Links a driver of this PC to a driver id from another PC (#1328): a "Same person" answer, which
   * the club's other PCs get with the next sync. The id must be one the club knows, so a typo never
   * links anything, and it can't be a driver of this PC.
   */
  public DriverClubId linkDriver(DatabaseContext ctx, String driverEntityId, String uid) {
    Driver driver = localDriver(ctx, driverEntityId);
    if (driver == null) {
      throw new IllegalArgumentException("Unknown driver");
    }
    String other = uid != null ? uid.trim() : "";
    if (!GlobalIds.isValid(other)) {
      throw new IllegalArgumentException("That isn't a Club Sync id");
    }
    if (other.equalsIgnoreCase(driver.getEntityId())) {
      throw new IllegalArgumentException("That's this driver's own id");
    }
    ClubPerson person = lookupPerson(ctx, other);
    if (person == null) {
      throw new IllegalArgumentException("No driver with that id in this club's races yet");
    }
    if (person.isHere()) {
      throw new IllegalArgumentException("That id belongs to another driver of this PC");
    }
    answer(ctx, driver.getEntityId(), person.getUid(), true);
    return driverClubId(ctx, driverEntityId);
  }

  private static Driver localDriver(DatabaseContext ctx, String driverEntityId) {
    if (ctx == null || ctx.getConnection() == null || driverEntityId == null) return null;
    Driver d = new SqliteRepository<>(ctx, "drivers", Driver.class).findByEntityId(driverEntityId);
    return d != null && GlobalIds.isValid(d.getEntityId()) ? d : null;
  }

  /** Keeps an answer unless the stored one for the same pair is newer. Returns true when kept. */
  boolean saveAnswer(DatabaseContext ctx, EloSyncDecision decision) {
    SqliteRepository<EloSyncDecision> repo =
        new SqliteRepository<>(ctx, TABLE_DECISIONS, EloSyncDecision.class);
    EloSyncDecision stored = repo.findByEntityId(decision.getEntityId());
    if (stored != null && !decision.isNewerThan(stored)) {
      return false;
    }
    repo.save(decision);
    return true;
  }

  /**
   * The open "Same person?" questions (#1328): people whose name or nickname, but not both, match
   * and that nobody has answered about yet. Drivers from older apps (no id) are compared by name
   * with this PC's drivers, as before.
   */
  public List<DriverConflict> findDriverConflicts(
      DatabaseContext ctx, List<SyncedPerson> syncedDrivers) {
    if (ctx == null || ctx.getConnection() == null) {
      return Collections.emptyList();
    }
    List<DriverConflict> conflicts = new ArrayList<>();
    for (EloPeople.Question q : buildPeople(ctx, getSyncedRaces(ctx)).questions()) {
      conflicts.add(DriverConflict.of(q));
    }
    if (syncedDrivers == null || syncedDrivers.isEmpty()) {
      return conflicts;
    }
    List<Driver> localDrivers = new SqliteRepository<>(ctx, "drivers", Driver.class).findAll();
    for (Driver local : localDrivers) {
      if (local == null || Driver.isEmpty(local)) continue;
      String lName = safeTrim(local.getName());
      String lNick = fallbackNickname(local.getName(), local.getNickname());
      String lKey = SyncedPerson.canonicalKey(lName, lNick);
      for (SyncedPerson remote : syncedDrivers) {
        if (remote == null || GlobalIds.isValid(remote.getUid())) continue;
        String rName = safeTrim(remote.getName());
        String rNick = fallbackNickname(remote.getName(), remote.getNickname());
        String rKey = SyncedPerson.canonicalKey(rName, rNick);
        if (lKey.equals(rKey)) {
          continue;
        }
        if (!lName.isEmpty() && lName.equalsIgnoreCase(rName)) {
          conflicts.add(
              new DriverConflict(
                  local.getEntityId(),
                  lName,
                  lNick,
                  rName,
                  rNick,
                  remote.getHomeTrack(),
                  "NAME_COLLISION"));
        } else if (!lNick.isEmpty() && lNick.equalsIgnoreCase(rNick)) {
          conflicts.add(
              new DriverConflict(
                  local.getEntityId(),
                  lName,
                  lNick,
                  rName,
                  rNick,
                  remote.getHomeTrack(),
                  "NICKNAME_COLLISION"));
        }
      }
    }
    return conflicts;
  }

  private int upsertSyncedDrivers(DatabaseContext ctx, List<SyncedPerson> people) {
    if (people == null || people.isEmpty()) return 0;
    SqliteRepository<SyncedPerson> repo =
        new SqliteRepository<>(ctx, TABLE_SYNCED_DRIVERS, SyncedPerson.class);
    Set<String> existing = new HashSet<>();
    for (SyncedPerson p : repo.findAll()) {
      if (p != null) existing.add(p.getEntityId());
    }
    int added = 0;
    for (SyncedPerson p : people) {
      if (p == null || safeTrim(p.getName()).isEmpty()) continue;
      SyncedPerson normalized =
          new SyncedPerson(
              safeTrim(p.getName()),
              fallbackNickname(p.getName(), p.getNickname()),
              safeTrim(p.getHomeTrack()));
      normalized.setUid(GlobalIds.isValid(p.getUid()) ? p.getUid() : null);
      if (!existing.contains(normalized.getEntityId())) {
        added++;
      }
      repo.save(normalized);
      existing.add(normalized.getEntityId());
    }
    return added;
  }

  private Set<String> collectLocalFingerprints(DatabaseContext ctx) {
    Set<String> out = new HashSet<>();
    for (RaceHistoryRecord r : DatabaseService.getInstance().getRaceHistory(ctx, false)) {
      if (r != null) {
        out.add(computeLocalFingerprint(r));
      }
    }
    return out;
  }

  public String computeLocalFingerprint(RaceHistoryRecord rec) {
    if (rec == null) return "";
    if (rec.getPackageFingerprint() != null && !rec.getPackageFingerprint().trim().isEmpty()) {
      return rec.getPackageFingerprint().trim();
    }
    StringBuilder sb = new StringBuilder();
    sb.append(safeTrim(rec.getOriginalEntityId()))
        .append('|')
        .append(DriverRatings.timeOf(rec))
        .append('|')
        .append(DriverRatings.raceNameOf(rec, ""));
    if (rec.getDrivers() != null) {
      for (RaceParticipant p : rec.getDrivers()) {
        if (p == null || p.isEmptyParticipant() || p.isStepUpParticipant()) continue;
        sb.append('|').append(p.getRank()).append(':');
        if (p.isTeamParticipant() && p.getTeam() != null) {
          sb.append("team:").append(safeTrim(p.getTeam().getName()));
        } else if (p.getDriver() != null) {
          sb.append("drv:")
              .append(safeTrim(p.getDriver().getName()))
              .append(':')
              .append(fallbackNickname(p.getDriver().getName(), p.getDriver().getNickname()));
        }
      }
    }
    return shortHash(sb.toString());
  }

  private static String computeSyncedRaceFingerprint(SyncedRace sr) {
    StringBuilder sb = new StringBuilder();
    sb.append(safeTrim(sr.getClubId()))
        .append('|')
        .append(sr.getTimestamp())
        .append('|')
        .append(safeTrim(sr.getRaceName()));
    for (SyncedEntry e : sr.getEntries()) {
      sb.append('|')
          .append(e.getRank())
          .append(':')
          .append(e.getGroup())
          .append(':')
          .append(safeTrim(e.getKind()))
          .append(':')
          .append(safeTrim(e.getName()))
          .append(':')
          .append(safeTrim(e.getNickname()));
    }
    return shortHash(sb.toString());
  }

  private List<SyncedPerson> collectDriversFromRace(
      SyncedRace sr, Map<String, SyncedPerson> target, String homeTrack) {
    List<SyncedPerson> list = new ArrayList<>();
    for (SyncedEntry se : sr.getEntries()) {
      if (DriverRatings.KIND_TEAM.equals(se.getKind())) {
        for (SyncedPerson m : se.getTeamMembers()) {
          SyncedPerson sp =
              new SyncedPerson(
                  m.getName(), fallbackNickname(m.getName(), m.getNickname()), homeTrack);
          sp.setUid(m.getUid());
          target.putIfAbsent(sp.getEntityId(), sp);
          list.add(sp);
        }
      } else {
        SyncedPerson sp =
            new SyncedPerson(
                se.getName(), fallbackNickname(se.getName(), se.getNickname()), homeTrack);
        sp.setUid(se.getUid());
        target.putIfAbsent(sp.getEntityId(), sp);
        list.add(sp);
      }
    }
    return list;
  }

  private static Map<String, Team> buildLocalTeamMap(List<Team> teams) {
    Map<String, Team> out = new HashMap<>();
    for (Team t : teams) {
      if (t != null && t.getName() != null) {
        out.putIfAbsent(safeTrim(t.getName()).toLowerCase(Locale.ROOT), t);
      }
    }
    return out;
  }

  private static Map<String, Driver> buildLocalDriverIdMap(RaceHistoryRecord rec) {
    Map<String, Driver> out = new HashMap<>();
    if (rec.getDrivers() == null) return out;
    for (RaceParticipant p : rec.getDrivers()) {
      if (p == null) continue;
      if (p.getDriver() != null && p.getDriver().getEntityId() != null) {
        out.put(p.getDriver().getEntityId(), p.getDriver());
      }
      if (p.getTeamDrivers() != null) {
        for (Driver td : p.getTeamDrivers()) {
          if (td != null && td.getEntityId() != null) {
            out.put(td.getEntityId(), td);
          }
        }
      }
    }
    return out;
  }

  private static Map<String, Team> buildLocalTeamIdMap(RaceHistoryRecord rec) {
    Map<String, Team> out = new HashMap<>();
    if (rec.getDrivers() == null) return out;
    for (RaceParticipant p : rec.getDrivers()) {
      if (p != null && p.getTeam() != null && p.getTeam().getEntityId() != null) {
        out.put(p.getTeam().getEntityId(), p.getTeam());
      }
    }
    return out;
  }

  private static String safeTrim(String s) {
    return s != null ? s.trim() : "";
  }

  private static String normalizeUrl(String url) {
    String trimmed = safeTrim(url);
    while (trimmed.endsWith("/")) {
      trimmed = trimmed.substring(0, trimmed.length() - 1);
    }
    return trimmed;
  }

  private static String fallbackNickname(String name, String nickname) {
    String n = safeTrim(nickname);
    return n.isEmpty() ? safeTrim(name) : n;
  }

  private static String shortHash(String input) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
      StringBuilder hex = new StringBuilder();
      for (int i = 0; i < 12 && i < digest.length; i++) {
        hex.append(String.format("%02x", digest[i]));
      }
      return hex.toString();
    } catch (Exception e) {
      return Integer.toHexString(input.hashCode());
    }
  }

  /** How long a hub call may take to connect. */
  static final int CONNECT_TIMEOUT_MS = 8000;

  /** How long a read from the hub may take: a snapshot or a lookup. */
  static final int READ_TIMEOUT_MS = 12000;

  /**
   * How long an upload to the hub may take. The hub saves every race as its own GitHub commit,
   * about 1.5 s each, so a USB file or a first sync with many races takes much longer than a read.
   * With the read limit, the app gave up after about 8 races while the hub kept going.
   */
  static final int UPLOAD_READ_TIMEOUT_MS = 120000;

  static int readTimeoutFor(String method) {
    return "POST".equals(method) ? UPLOAD_READ_TIMEOUT_MS : READ_TIMEOUT_MS;
  }

  static final class DefaultHttpTransport implements HttpTransport {
    @Override
    public HttpResponse postJson(String url, String trackKey, String trackId, String jsonBody)
        throws IOException {
      return execute("POST", url, trackKey, trackId, jsonBody);
    }

    @Override
    public HttpResponse getJson(String url, String trackKey, String trackId) throws IOException {
      return execute("GET", url, trackKey, trackId, null);
    }

    private HttpResponse execute(
        String method, String urlStr, String trackKey, String trackId, String jsonBody)
        throws IOException {
      HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
      conn.setRequestMethod(method);
      conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
      conn.setReadTimeout(readTimeoutFor(method));
      conn.setRequestProperty("Accept", "application/json");
      if (trackKey != null && !trackKey.isEmpty()) {
        conn.setRequestProperty("Authorization", "Bearer " + trackKey);
      }
      if (trackId != null && !trackId.isEmpty()) {
        conn.setRequestProperty("X-Track-Id", trackId);
      }
      if (jsonBody != null) {
        conn.setDoOutput(true);
        conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        byte[] payload = jsonBody.getBytes(StandardCharsets.UTF_8);
        try (OutputStream os = conn.getOutputStream()) {
          os.write(payload);
        }
      }
      int status = conn.getResponseCode();
      InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
      String body = readStream(stream);
      return new HttpResponse(status, body);
    }

    private static String readStream(InputStream is) throws IOException {
      if (is == null) return "";
      StringBuilder sb = new StringBuilder();
      try (BufferedReader br =
          new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
        String line;
        while ((line = br.readLine()) != null) {
          sb.append(line);
        }
      }
      return sb.toString();
    }
  }
}
