package com.antigravity.models;

import com.antigravity.context.DatabaseContext;
import com.antigravity.proto.RaceFlag;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@JsonIgnoreProperties(ignoreUnknown = true)
public class Theme extends Model {

  public static final String DEFAULT_THEME_ID = "default_classic_rc_ai";
  public static final String PRACTICE_THEME_ID = "practice_theme_rc_ai";
  public static final String FUEL_THEME_ID = "default_fuel_theme_rc_ai";
  public static final String DRIVER_STATION_THEME_ID = "driver_station_theme_rc_ai";
  public static final String HEAT_RESULTS_THEME_ID = "heat_results_theme_rc_ai";
  public static final String RACE_RESULTS_THEME_ID = "race_results_theme_rc_ai";
  public static final String SEASON_RESULTS_THEME_ID = "season_results_theme_rc_ai";
  public static final String PREDICTION_RESULTS_THEME_ID = "prediction_results_theme_rc_ai";
  public static final String ELO_RANKINGS_THEME_ID = "elo_rankings_theme_rc_ai";
  public static final String DRIVER_RESULTS_THEME_ID = "driver_results_theme_rc_ai";

  public static final List<String> DEFAULT_FACTORY_THEME_IDS =
      Collections.unmodifiableList(
          Arrays.asList(
              DEFAULT_THEME_ID,
              PRACTICE_THEME_ID,
              FUEL_THEME_ID,
              DRIVER_STATION_THEME_ID,
              HEAT_RESULTS_THEME_ID,
              RACE_RESULTS_THEME_ID,
              SEASON_RESULTS_THEME_ID,
              PREDICTION_RESULTS_THEME_ID,
              ELO_RANKINGS_THEME_ID,
              DRIVER_RESULTS_THEME_ID));

  public static final String DEFAULT_THEME_NAME = "RC AI";
  public static final String PRACTICE_THEME_NAME = "RC AI (Practice)";
  public static final String FUEL_THEME_NAME = "RC AI (Fuel)";
  public static final String DRIVER_STATION_THEME_NAME = "RC AI (Driver Station)";
  public static final String HEAT_RESULTS_THEME_NAME = "RC AI (Heat Results)";
  public static final String RACE_RESULTS_THEME_NAME = "RC AI (Race Results)";
  public static final String SEASON_RESULTS_THEME_NAME = "RC AI (Season Results)";
  public static final String PREDICTION_RESULTS_THEME_NAME = "RC AI (Prediction Results)";
  public static final String ELO_RANKINGS_THEME_NAME = "RC AI (ELO Rankings)";
  public static final String DRIVER_RESULTS_THEME_NAME = "RC AI (Driver Results)";

  public static String getFactoryThemeName(String themeId) {
    if (DEFAULT_THEME_ID.equals(themeId)) return DEFAULT_THEME_NAME;
    if (PRACTICE_THEME_ID.equals(themeId)) return PRACTICE_THEME_NAME;
    if (FUEL_THEME_ID.equals(themeId)) return FUEL_THEME_NAME;
    if (DRIVER_STATION_THEME_ID.equals(themeId)) return DRIVER_STATION_THEME_NAME;
    if (HEAT_RESULTS_THEME_ID.equals(themeId)) return HEAT_RESULTS_THEME_NAME;
    if (RACE_RESULTS_THEME_ID.equals(themeId)) return RACE_RESULTS_THEME_NAME;
    if (SEASON_RESULTS_THEME_ID.equals(themeId)) return SEASON_RESULTS_THEME_NAME;
    if (PREDICTION_RESULTS_THEME_ID.equals(themeId)) return PREDICTION_RESULTS_THEME_NAME;
    if (ELO_RANKINGS_THEME_ID.equals(themeId)) return ELO_RANKINGS_THEME_NAME;
    if (DRIVER_RESULTS_THEME_ID.equals(themeId)) return DRIVER_RESULTS_THEME_NAME;
    return null;
  }

  public static String getFactoryUiIdForTheme(String themeId) {
    if (DEFAULT_THEME_ID.equals(themeId)) return CustomUI.DEFAULT_UI_ID;
    if (PRACTICE_THEME_ID.equals(themeId)) return CustomUI.PRACTICE_UI_ID;
    if (FUEL_THEME_ID.equals(themeId)) return CustomUI.FUEL_UI_ID;
    if (DRIVER_STATION_THEME_ID.equals(themeId)) return CustomUI.DRIVER_STATION_UI_ID;
    if (HEAT_RESULTS_THEME_ID.equals(themeId)) return CustomUI.HEAT_RESULTS_UI_ID;
    if (RACE_RESULTS_THEME_ID.equals(themeId)) return CustomUI.RACE_RESULTS_UI_ID;
    if (SEASON_RESULTS_THEME_ID.equals(themeId)) return CustomUI.SEASON_RESULTS_UI_ID;
    if (PREDICTION_RESULTS_THEME_ID.equals(themeId)) return CustomUI.PREDICTION_RESULTS_UI_ID;
    if (ELO_RANKINGS_THEME_ID.equals(themeId)) return CustomUI.ELO_RANKINGS_UI_ID;
    if (DRIVER_RESULTS_THEME_ID.equals(themeId)) return CustomUI.DRIVER_RESULTS_UI_ID;
    return null;
  }

  // TODO(aufderheide): Remove the legacy name checks after a few versions.
  public static boolean isLegacyDefaultName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "default".equals(n)
        || "classic".equals(n)
        || "classic theme".equals(n)
        || "default theme".equals(n)
        || "racecoordinator ai".equals(n)
        || "racecoordinator ai (default)".equals(n)
        || "rc ai".equals(n)
        || "rc ai (default)".equals(n);
  }

  // TODO(aufderheide): Remove the legacy name checks after a few versions.
  public static boolean isLegacyPracticeName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "practice".equals(n)
        || "practice theme".equals(n)
        || "racecoordinator ai (practice)".equals(n)
        || "rc ai (practice)".equals(n);
  }

  // TODO(aufderheide): Remove the legacy name checks after a few versions.
  public static boolean isLegacyFuelName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "fuel".equals(n)
        || "fuel theme".equals(n)
        || "racecoordinator ai (fuel)".equals(n)
        || "rc ai (fuel)".equals(n);
  }

  public static boolean isLegacyDriverStationName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "driver station".equals(n)
        || "driver station theme".equals(n)
        || "racecoordinator ai (driver station)".equals(n)
        || "rc ai (driver station)".equals(n);
  }

  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

  private final String name;
  private final boolean isDefault;
  private final Map<String, String> slots;
  private final Map<String, AudioConfig> audioSlots;
  private final Map<String, AudioConfig> driverAudioOverrides;
  private final String uiId;
  private final String driverStationThemeId;
  private final String driverViewThemeId;
  private final String heatResultsThemeId;
  private final String raceResultsThemeId;
  private final String seasonResultsThemeId;
  private final String predictionResultsThemeId;
  private final String eloRankingsThemeId;
  private final String driverResultsThemeId;
  private final List<String> companionThemeIds;
  private final Map<String, RaceFlag> resolvedFlagCache = new ConcurrentHashMap<>();

  @JsonCreator
  public Theme(
      @JsonProperty("name") String name,
      @JsonProperty("is_default") boolean isDefault,
      @JsonProperty("slots") Map<String, String> slots,
      @JsonProperty("audio_slots") Map<String, AudioConfig> audioSlots,
      @JsonProperty("driver_audio_overrides") @JsonAlias({"driverAudioOverrides"})
          Map<String, AudioConfig> driverAudioOverrides,
      @JsonProperty("uiId") @JsonAlias({"ui_id", "ui_layout_id", "custom_ui_id"}) String uiId,
      @JsonProperty("driver_station_theme_id") @JsonAlias({"driverStationThemeId"})
          String driverStationThemeId,
      @JsonProperty("driver_view_theme_id") @JsonAlias({"driverViewThemeId"})
          String driverViewThemeId,
      @JsonProperty("heat_results_theme_id") @JsonAlias({"heatResultsThemeId"})
          String heatResultsThemeId,
      @JsonProperty("race_results_theme_id") @JsonAlias({"raceResultsThemeId"})
          String raceResultsThemeId,
      @JsonProperty("season_results_theme_id") @JsonAlias({"seasonResultsThemeId"})
          String seasonResultsThemeId,
      @JsonProperty("prediction_results_theme_id") @JsonAlias({"predictionResultsThemeId"})
          String predictionResultsThemeId,
      @JsonProperty("elo_rankings_theme_id") @JsonAlias({"eloRankingsThemeId"})
          String eloRankingsThemeId,
      @JsonProperty("driver_results_theme_id") @JsonAlias({"driverResultsThemeId"})
          String driverResultsThemeId,
      @JsonProperty("companion_theme_ids")
          @JsonAlias({"companionThemeIds", "window_theme_ids", "windowThemeIds"})
          List<String> companionThemeIds,
      @JsonProperty("entity_id") String entityId,
      @JsonProperty("_id") String id) {
    super(id, entityId);
    this.name = name;
    this.isDefault = isDefault;
    this.slots = slots != null ? slots : new HashMap<>();
    this.audioSlots = audioSlots != null ? audioSlots : new HashMap<>();
    this.driverAudioOverrides =
        driverAudioOverrides != null ? new HashMap<>(driverAudioOverrides) : new HashMap<>();
    this.uiId = uiId;
    this.driverStationThemeId =
        (driverStationThemeId != null && !driverStationThemeId.trim().isEmpty())
            ? driverStationThemeId
            : DRIVER_STATION_THEME_ID;
    this.driverViewThemeId =
        (driverViewThemeId != null && !driverViewThemeId.trim().isEmpty())
            ? driverViewThemeId
            : DRIVER_STATION_THEME_ID;
    this.heatResultsThemeId = normalizeOptionalId(heatResultsThemeId);
    this.raceResultsThemeId = normalizeOptionalId(raceResultsThemeId);
    this.seasonResultsThemeId = normalizeOptionalId(seasonResultsThemeId);
    this.predictionResultsThemeId = normalizeOptionalId(predictionResultsThemeId);
    this.eloRankingsThemeId = normalizeOptionalId(eloRankingsThemeId);
    this.driverResultsThemeId = normalizeOptionalId(driverResultsThemeId);
    this.companionThemeIds =
        companionThemeIds != null ? new ArrayList<>(companionThemeIds) : new ArrayList<>();
  }

  private static String normalizeOptionalId(String id) {
    return (id != null && !id.trim().isEmpty()) ? id.trim() : null;
  }

  public Theme(
      String name,
      boolean isDefault,
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      Map<String, AudioConfig> driverAudioOverrides,
      String uiId,
      String driverStationThemeId,
      String driverViewThemeId,
      List<String> companionThemeIds,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        slots,
        audioSlots,
        driverAudioOverrides,
        uiId,
        driverStationThemeId,
        driverViewThemeId,
        null,
        null,
        null,
        null,
        null,
        null,
        companionThemeIds,
        entityId,
        id);
  }

  public Theme(
      String name,
      boolean isDefault,
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      Map<String, AudioConfig> driverAudioOverrides,
      String uiId,
      String driverStationThemeId,
      String driverViewThemeId,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        slots,
        audioSlots,
        driverAudioOverrides,
        uiId,
        driverStationThemeId,
        driverViewThemeId,
        new ArrayList<>(),
        entityId,
        id);
  }

  public Theme(
      String name,
      boolean isDefault,
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      String uiId,
      String driverStationThemeId,
      String driverViewThemeId,
      List<String> companionThemeIds,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        slots,
        audioSlots,
        new HashMap<>(),
        uiId,
        driverStationThemeId,
        driverViewThemeId,
        companionThemeIds,
        entityId,
        id);
  }

  public Theme(
      String name,
      boolean isDefault,
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      String uiId,
      String driverStationThemeId,
      String driverViewThemeId,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        slots,
        audioSlots,
        new HashMap<>(),
        uiId,
        driverStationThemeId,
        driverViewThemeId,
        new ArrayList<>(),
        entityId,
        id);
  }

  public Theme(
      String name,
      boolean isDefault,
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      String uiId,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        slots,
        audioSlots,
        uiId,
        DRIVER_STATION_THEME_ID,
        DRIVER_STATION_THEME_ID,
        entityId,
        id);
  }

  public Theme(
      String name,
      boolean isDefault,
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        slots,
        audioSlots,
        null,
        DRIVER_STATION_THEME_ID,
        DRIVER_STATION_THEME_ID,
        entityId,
        id);
  }

  public String getName() {
    return name;
  }

  @JsonProperty("is_default")
  public boolean isDefault() {
    return isDefault;
  }

  public Map<String, String> getSlots() {
    return slots;
  }

  @JsonProperty("audio_slots")
  public Map<String, AudioConfig> getAudioSlots() {
    return audioSlots;
  }

  @JsonProperty("uiId")
  @JsonAlias({"ui_id", "ui_layout_id", "custom_ui_id"})
  public String getUiId() {
    return uiId;
  }

  @JsonProperty("driver_station_theme_id")
  public String getDriverStationThemeId() {
    return driverStationThemeId;
  }

  @JsonProperty("driver_view_theme_id")
  public String getDriverViewThemeId() {
    return driverViewThemeId;
  }

  @JsonProperty("heat_results_theme_id")
  public String getHeatResultsThemeId() {
    return heatResultsThemeId;
  }

  @JsonProperty("race_results_theme_id")
  public String getRaceResultsThemeId() {
    return raceResultsThemeId;
  }

  @JsonProperty("season_results_theme_id")
  public String getSeasonResultsThemeId() {
    return seasonResultsThemeId;
  }

  @JsonProperty("prediction_results_theme_id")
  public String getPredictionResultsThemeId() {
    return predictionResultsThemeId;
  }

  @JsonProperty("elo_rankings_theme_id")
  public String getEloRankingsThemeId() {
    return eloRankingsThemeId;
  }

  @JsonProperty("driver_results_theme_id")
  public String getDriverResultsThemeId() {
    return driverResultsThemeId;
  }

  @JsonProperty("driver_audio_overrides")
  public Map<String, AudioConfig> getDriverAudioOverrides() {
    return driverAudioOverrides;
  }

  @JsonProperty("companion_theme_ids")
  @JsonAlias({"companionThemeIds", "window_theme_ids", "windowThemeIds"})
  public List<String> getCompanionThemeIds() {
    return companionThemeIds;
  }

  public static class Builder {
    private String id;
    private String entityId;
    private String name;
    private boolean isDefault;
    private Map<String, String> slots = new HashMap<>();
    private Map<String, AudioConfig> audioSlots = new HashMap<>();
    private Map<String, AudioConfig> driverAudioOverrides = new HashMap<>();
    private String uiId;
    private String driverStationThemeId = DRIVER_STATION_THEME_ID;
    private String driverViewThemeId = DRIVER_STATION_THEME_ID;
    private String heatResultsThemeId;
    private String raceResultsThemeId;
    private String seasonResultsThemeId;
    private String predictionResultsThemeId;
    private String eloRankingsThemeId;
    private String driverResultsThemeId;
    private List<String> companionThemeIds = new ArrayList<>();

    public static Builder from(Theme other) {
      Builder b = new Builder();
      if (other != null) {
        b.id = other.getId();
        b.entityId = other.getEntityId();
        b.name = other.getName();
        b.isDefault = other.isDefault();
        b.slots = other.getSlots() != null ? new HashMap<>(other.getSlots()) : new HashMap<>();
        b.audioSlots =
            other.getAudioSlots() != null ? new HashMap<>(other.getAudioSlots()) : new HashMap<>();
        b.driverAudioOverrides =
            other.getDriverAudioOverrides() != null
                ? new HashMap<>(other.getDriverAudioOverrides())
                : new HashMap<>();
        b.uiId = other.getUiId();
        b.driverStationThemeId = other.getDriverStationThemeId();
        b.driverViewThemeId = other.getDriverViewThemeId();
        b.heatResultsThemeId = other.getHeatResultsThemeId();
        b.raceResultsThemeId = other.getRaceResultsThemeId();
        b.seasonResultsThemeId = other.getSeasonResultsThemeId();
        b.predictionResultsThemeId = other.getPredictionResultsThemeId();
        b.eloRankingsThemeId = other.getEloRankingsThemeId();
        b.driverResultsThemeId = other.getDriverResultsThemeId();
        b.companionThemeIds =
            other.getCompanionThemeIds() != null
                ? new ArrayList<>(other.getCompanionThemeIds())
                : new ArrayList<>();
      }
      return b;
    }

    public Builder withId(String id) {
      this.id = id;
      return this;
    }

    public Builder withEntityId(String entityId) {
      this.entityId = entityId;
      return this;
    }

    public Builder withName(String name) {
      this.name = name;
      return this;
    }

    public Builder withDefault(boolean isDefault) {
      this.isDefault = isDefault;
      return this;
    }

    public Builder withSlots(Map<String, String> slots) {
      this.slots = slots;
      return this;
    }

    public Builder withAudioSlots(Map<String, AudioConfig> audioSlots) {
      this.audioSlots = audioSlots;
      return this;
    }

    public Builder withDriverAudioOverrides(Map<String, AudioConfig> driverAudioOverrides) {
      this.driverAudioOverrides = driverAudioOverrides;
      return this;
    }

    public Builder withUiId(String uiId) {
      this.uiId = uiId;
      return this;
    }

    public Builder withDriverStationThemeId(String driverStationThemeId) {
      this.driverStationThemeId = driverStationThemeId;
      return this;
    }

    public Builder withDriverViewThemeId(String driverViewThemeId) {
      this.driverViewThemeId = driverViewThemeId;
      return this;
    }

    public Builder withHeatResultsThemeId(String heatResultsThemeId) {
      this.heatResultsThemeId = heatResultsThemeId;
      return this;
    }

    public Builder withRaceResultsThemeId(String raceResultsThemeId) {
      this.raceResultsThemeId = raceResultsThemeId;
      return this;
    }

    public Builder withSeasonResultsThemeId(String seasonResultsThemeId) {
      this.seasonResultsThemeId = seasonResultsThemeId;
      return this;
    }

    public Builder withPredictionResultsThemeId(String predictionResultsThemeId) {
      this.predictionResultsThemeId = predictionResultsThemeId;
      return this;
    }

    public Builder withEloRankingsThemeId(String eloRankingsThemeId) {
      this.eloRankingsThemeId = eloRankingsThemeId;
      return this;
    }

    public Builder withDriverResultsThemeId(String driverResultsThemeId) {
      this.driverResultsThemeId = driverResultsThemeId;
      return this;
    }

    public Builder withCompanionThemeIds(List<String> companionThemeIds) {
      this.companionThemeIds =
          companionThemeIds != null ? new ArrayList<>(companionThemeIds) : new ArrayList<>();
      return this;
    }

    public Theme build() {
      return new Theme(
          name,
          isDefault,
          slots,
          audioSlots,
          driverAudioOverrides,
          uiId,
          driverStationThemeId,
          driverViewThemeId,
          heatResultsThemeId,
          raceResultsThemeId,
          seasonResultsThemeId,
          predictionResultsThemeId,
          eloRankingsThemeId,
          driverResultsThemeId,
          companionThemeIds,
          entityId,
          id);
    }
  }

  public RaceFlag resolveFlag(String slotKey, RaceFlag fallback) {
    return resolveFlag(slotKey, fallback, null);
  }

  public RaceFlag resolveFlag(String slotKey, RaceFlag fallback, DatabaseContext dbCtx) {
    if (slots == null || slotKey == null) {
      return fallback;
    }
    RaceFlag slotFlag = resolvedFlagCache.get(slotKey);
    if (slotFlag != null) {
      return slotFlag;
    }
    String cacheKey = slotKey + ":" + (fallback != null ? fallback.name() : "NONE");
    RaceFlag cached = resolvedFlagCache.get(cacheKey);
    if (cached != null) {
      return cached;
    }

    RaceFlag resolved = findSlotFlag(slotKey, dbCtx);
    if (resolved != null) {
      resolvedFlagCache.put(slotKey, resolved);
      resolvedFlagCache.put(cacheKey, resolved);
      return resolved;
    }

    resolvedFlagCache.put(cacheKey, fallback);
    return fallback;
  }

  public void prewarmFlagCache(DatabaseContext dbCtx) {
    if (slots == null || slots.isEmpty()) {
      return;
    }
    resolveFlag("flag.warmup", RaceFlag.GREEN_YELLOW, dbCtx);
    resolveFlag("flag.not_started", RaceFlag.RED, dbCtx);
    resolveFlag("flag.starting", RaceFlag.RED, dbCtx);
    resolveFlag("flag.restarting", RaceFlag.YELLOW, dbCtx);
    resolveFlag("flag.racing", RaceFlag.GREEN, dbCtx);
    resolveFlag("flag.heat_paused", RaceFlag.YELLOW, dbCtx);
    resolveFlag("flag.heat_finishing", RaceFlag.CHECKERED, dbCtx);
    resolveFlag("flag.heat_over", RaceFlag.RED, dbCtx);
    resolveFlag("flag.driver_finished", RaceFlag.RED, dbCtx);
    resolveFlag("flag.one_lap_to_go", RaceFlag.WHITE, dbCtx);
    resolveFlag("flag.race_over", RaceFlag.CHECKERED, dbCtx);
    resolveFlag("flag.penalty", RaceFlag.BLACK, dbCtx);
    resolveFlag("flag.disqualified", RaceFlag.BLACK, dbCtx);
  }

  private RaceFlag findSlotFlag(String slotKey, DatabaseContext dbCtx) {
    String assetId = slots.get(slotKey);
    if (assetId == null || assetId.isEmpty()) {
      return null;
    }
    RaceFlag matched = matchFlagString(assetId);
    if (matched != null) {
      return isFlagCollision(slotKey, matched) ? null : matched;
    }
    if (dbCtx != null) {
      RaceFlag fromDb = lookupFlagFromDatabase(dbCtx, assetId);
      if (fromDb != null) {
        return isFlagCollision(slotKey, fromDb) ? null : fromDb;
      }
    }
    return null;
  }

  private boolean isFlagCollision(String slotKey, RaceFlag flag) {
    if ("flag.driver_finished".equals(slotKey) && flag == RaceFlag.BLACK) {
      return true;
    }
    if ("flag.heat_finishing".equals(slotKey) && flag == RaceFlag.GREEN_YELLOW) {
      return true;
    }
    return false;
  }

  private RaceFlag lookupFlagFromDatabase(DatabaseContext dbCtx, String assetId) {
    try {
      dbCtx.ensureTable("assets");
      String sql = "SELECT json_data FROM assets WHERE entity_id = ?";
      try (PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, assetId);
        try (ResultSet rs = pstmt.executeQuery()) {
          if (rs.next()) {
            String json = rs.getString("json_data");
            if (json != null && !json.trim().isEmpty()) {
              JsonNode node = OBJECT_MAPPER.readTree(json);
              if (node.has("name")) {
                RaceFlag fromName = matchFlagString(node.get("name").asText());
                if (fromName != null) {
                  return fromName;
                }
              }
              if (node.has("url")) {
                RaceFlag fromUrl = matchFlagString(node.get("url").asText());
                if (fromUrl != null) {
                  return fromUrl;
                }
              }
            }
          }
        }
      }
    } catch (Exception e) {
      // Gracefully continue to fallback
    }
    return null;
  }

  private static RaceFlag matchFlagString(String str) {
    if (str == null) {
      return null;
    }
    String lower = str.toLowerCase();
    if (lower.contains("green_yellow")
        || lower.contains("yellowgreen")
        || lower.contains("yellow_green")
        || lower.contains("greenyellow")) {
      return RaceFlag.GREEN_YELLOW;
    }
    if (lower.contains("checkered") || lower.contains("checker")) {
      return RaceFlag.CHECKERED;
    }
    if (lower.contains("green")) {
      return RaceFlag.GREEN;
    }
    if (lower.contains("red")) {
      return RaceFlag.RED;
    }
    if (lower.contains("yellow")) {
      return RaceFlag.YELLOW;
    }
    if (lower.contains("white")) {
      return RaceFlag.WHITE;
    }
    if (lower.contains("black")) {
      return RaceFlag.BLACK;
    }
    return null;
  }
}
