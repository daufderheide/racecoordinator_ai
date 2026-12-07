package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.EloCommunityConfig;
import com.antigravity.models.EloCommunitySnapshot;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.EloSyncService.HttpResponse;
import com.antigravity.service.EloSyncService.HttpTransport;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Shares this club's ELO ratings with the Race Coordinator AI community rankings website (#1252).
 *
 * <p>Switching it on registers the club with the community hub, which gives back a club id and key.
 * From then on the app sends a snapshot of its ratings, exactly as the ELO Explorer shows them,
 * when it starts and after each saved race. The website never recalculates them.
 */
public class EloCommunityService {
  private static final Logger logger = LoggerFactory.getLogger(EloCommunityService.class);
  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
  private static final String TABLE_CONFIG = "elo_community_config";

  /**
   * The official community hub (a Cloudflare Worker, see cloud/elo-sync-hub). The system property
   * {@code rcai.eloCommunityHub} or the environment variable {@code RCAI_ELO_COMMUNITY_HUB}
   * override it, for testing against a local Worker.
   */
  public static final String DEFAULT_HUB_URL = "https://rcai-elo-sync-hub.daufderh.workers.dev";

  /** How long after start-up the first snapshot goes out, so start-up itself isn't slowed. */
  static final long STARTUP_DELAY_MS = 15_000L;

  private static EloCommunityService instance = new EloCommunityService();

  private final HttpTransport transport;
  private final ExecutorService executor;
  private final AtomicBoolean sendQueued = new AtomicBoolean(false);

  /** Tests switch this off, so no send runs after they close their database. */
  boolean backgroundSends = true;

  /** The hub used without an override. Tests set it to "" to check the app without a hub. */
  String defaultHubUrl = DEFAULT_HUB_URL;

  public EloCommunityService() {
    this(new EloSyncService.DefaultHttpTransport());
  }

  public EloCommunityService(HttpTransport transport) {
    this.transport = transport;
    this.executor =
        Executors.newSingleThreadExecutor(
            r -> {
              Thread t = new Thread(r, "Elo-Community-Share");
              t.setDaemon(true);
              return t;
            });
  }

  public static EloCommunityService getInstance() {
    return instance;
  }

  static void setInstanceForTest(EloCommunityService service) {
    instance = service;
  }

  /** The hub address: the override, or the official one. Empty means the hub isn't available. */
  public String hubUrl() {
    String prop = System.getProperty("rcai.eloCommunityHub");
    if (prop == null || prop.trim().isEmpty()) prop = System.getenv("RCAI_ELO_COMMUNITY_HUB");
    String url = prop != null && !prop.trim().isEmpty() ? prop.trim() : defaultHubUrl;
    while (url.endsWith("/")) url = url.substring(0, url.length() - 1);
    return url;
  }

  // ---------- settings ----------

  public EloCommunityConfig getConfig(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) return EloCommunityConfig.defaults();
    try {
      SqliteRepository<EloCommunityConfig> repo =
          new SqliteRepository<>(ctx, TABLE_CONFIG, EloCommunityConfig.class);
      EloCommunityConfig existing = repo.findByEntityId(EloCommunityConfig.DEFAULT_ENTITY_ID);
      return existing != null ? existing : EloCommunityConfig.defaults();
    } catch (Exception e) {
      logger.error("Error loading the ELO community settings", e);
      return EloCommunityConfig.defaults();
    }
  }

  public EloCommunityConfig saveConfig(DatabaseContext ctx, EloCommunityConfig config) {
    if (ctx != null && ctx.getConnection() != null) {
      try {
        new SqliteRepository<>(ctx, TABLE_CONFIG, EloCommunityConfig.class).save(config);
      } catch (Exception e) {
        logger.error("Error saving the ELO community settings", e);
      }
    }
    return config;
  }

  public StatusView getStatus(DatabaseContext ctx) {
    return new StatusView(getConfig(ctx), !hubUrl().isEmpty());
  }

  /**
   * Switches sharing on or off and saves the club's name and location. Switching on registers the
   * club the first time, then sends the ratings in the background.
   */
  public StatusView update(DatabaseContext ctx, boolean enabled, String name, String location)
      throws IOException {
    EloCommunityConfig cfg = getConfig(ctx).withSettings(enabled, name, location);
    if (enabled) {
      if (cfg.getClubName().isEmpty()) {
        throw new IllegalArgumentException("A club name is required");
      }
      if (hubUrl().isEmpty()) {
        throw new IllegalStateException("The community rankings aren't available yet");
      }
      if (!cfg.isRegistered()) {
        cfg = register(cfg);
      }
    }
    saveConfig(ctx, cfg);
    if (cfg.isEnabled()) queueSend(ctx, 0L);
    return getStatus(ctx);
  }

  EloCommunityConfig register(EloCommunityConfig cfg) throws IOException {
    Map<String, String> body = new LinkedHashMap<>();
    body.put("name", cfg.getClubName());
    body.put("location", cfg.getClubLocation());
    HttpResponse resp =
        transport.postJson(
            hubUrl() + "/api/register", "", "", OBJECT_MAPPER.writeValueAsString(body));
    if (resp.getStatus() < 200 || resp.getStatus() >= 300) {
      throw new IOException(
          "Registering returned HTTP " + resp.getStatus() + ": " + resp.getBody());
    }
    JsonNode json = OBJECT_MAPPER.readTree(resp.getBody());
    String id = json.path("club_id").asText("");
    String key = json.path("key").asText("");
    if (id.isEmpty() || key.isEmpty()) {
      throw new IOException("The hub didn't return a club id and key");
    }
    return cfg.withRegistration(id, key, json.path("website_url").asText(""));
  }

  // ---------- sending ----------

  /** Builds and sends the snapshot now. */
  public StatusView sendNow(DatabaseContext ctx) {
    EloCommunityConfig cfg = getConfig(ctx);
    if (!cfg.isEnabled() || !cfg.isRegistered() || hubUrl().isEmpty()) {
      return getStatus(ctx);
    }
    try {
      EloCommunitySnapshot snapshot =
          EloCommunityRatings.toSnapshot(
              EloCommunityRatings.computeOverall(ctx),
              new EloCommunitySnapshot.Club(cfg.getClubName(), cfg.getClubLocation(), ""),
              cfg.getClubId(),
              System.currentTimeMillis());
      HttpResponse resp =
          transport.postJson(
              hubUrl() + "/api/clubs/" + cfg.getClubId() + "/ratings",
              cfg.getClubKey(),
              "",
              OBJECT_MAPPER.writeValueAsString(snapshot));
      if (resp.getStatus() < 200 || resp.getStatus() >= 300) {
        throw new IOException("The hub returned HTTP " + resp.getStatus() + ": " + resp.getBody());
      }
      saveConfig(
          ctx, cfg.withOutcome(System.currentTimeMillis(), EloCommunityConfig.STATUS_SENT, ""));
    } catch (Exception e) {
      logger.warn("Couldn't send the ELO ratings to the community hub: {}", e.getMessage());
      saveConfig(
          ctx,
          cfg.withOutcome(
              System.currentTimeMillis(), EloCommunityConfig.STATUS_ERROR, e.getMessage()));
    }
    return getStatus(ctx);
  }

  /** Sends in the background; a send that is already waiting covers this one too. */
  void queueSend(DatabaseContext ctx, long delayMs) {
    if (!backgroundSends || !sendQueued.compareAndSet(false, true)) return;
    executor.submit(
        () -> {
          try {
            if (delayMs > 0) Thread.sleep(delayMs);
          } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
          }
          sendQueued.set(false);
          sendNow(ctx);
        });
  }

  /** At start-up: send the current ratings, so the website is up to date. */
  public void onStartup(DatabaseContext ctx) {
    EloCommunityConfig cfg = getConfig(ctx);
    if (cfg.isEnabled() && cfg.isRegistered() && !hubUrl().isEmpty()) {
      queueSend(ctx, STARTUP_DELAY_MS);
    }
  }

  /** After a race is saved: send the new ratings. */
  public void onLocalRaceSaved(DatabaseContext ctx, RaceHistoryRecord record) {
    if (ctx == null || record == null || record.isDemo()) return;
    EloCommunityConfig cfg = getConfig(ctx);
    if (cfg.isEnabled() && cfg.isRegistered() && !hubUrl().isEmpty()) {
      queueSend(ctx, 0L);
    }
  }

  /** What the client sees: never the club key. */
  public static final class StatusView {
    @JsonProperty("available")
    private final boolean available;

    @JsonProperty("enabled")
    private final boolean enabled;

    @JsonProperty("registered")
    private final boolean registered;

    @JsonProperty("club_id")
    private final String clubId;

    @JsonProperty("club_name")
    private final String clubName;

    @JsonProperty("club_location")
    private final String clubLocation;

    @JsonProperty("website_url")
    private final String websiteUrl;

    @JsonProperty("last_sent_at")
    private final long lastSentAt;

    @JsonProperty("last_status")
    private final String lastStatus;

    @JsonProperty("last_error")
    private final String lastError;

    StatusView(EloCommunityConfig cfg, boolean available) {
      this.available = available;
      this.enabled = cfg.isEnabled();
      this.registered = cfg.isRegistered();
      this.clubId = cfg.getClubId();
      this.clubName = cfg.getClubName();
      this.clubLocation = cfg.getClubLocation();
      this.websiteUrl = cfg.getWebsiteUrl();
      this.lastSentAt = cfg.getLastSentAt();
      this.lastStatus = cfg.getLastStatus();
      this.lastError = cfg.getLastError();
    }

    public boolean isAvailable() {
      return available;
    }

    public boolean isEnabled() {
      return enabled;
    }

    public boolean isRegistered() {
      return registered;
    }

    public String getClubId() {
      return clubId;
    }

    public String getClubName() {
      return clubName;
    }

    public String getClubLocation() {
      return clubLocation;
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
  }
}
