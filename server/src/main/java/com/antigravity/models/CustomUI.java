package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class CustomUI extends Model {

  public static final String DEFAULT_UI_ID = "default_ui_layout_rc2";
  public static final String PRACTICE_UI_ID = "practice_ui_layout_rc2";
  public static final String FUEL_UI_ID = "default_fuel_ui_layout_rc2";
  public static final String DRIVER_STATION_UI_ID = "driver_station_ui_layout_rc2";
  public static final String HEAT_RESULTS_UI_ID = "heat_results_ui_layout_rc2";
  public static final String RACE_RESULTS_UI_ID = "race_results_ui_layout_rc2";
  public static final String SEASON_RESULTS_UI_ID = "season_results_ui_layout_rc2";
  public static final String PREDICTION_RESULTS_UI_ID = "prediction_results_ui_layout_rc2";
  public static final String ELO_RANKINGS_UI_ID = "elo_rankings_ui_layout_rc2";
  public static final String DRIVER_RESULTS_UI_ID = "driver_results_ui_layout_rc2";

  public static final List<String> DEFAULT_FACTORY_UI_IDS =
      Collections.unmodifiableList(
          Arrays.asList(
              DEFAULT_UI_ID,
              PRACTICE_UI_ID,
              FUEL_UI_ID,
              DRIVER_STATION_UI_ID,
              HEAT_RESULTS_UI_ID,
              RACE_RESULTS_UI_ID,
              SEASON_RESULTS_UI_ID,
              PREDICTION_RESULTS_UI_ID,
              ELO_RANKINGS_UI_ID,
              DRIVER_RESULTS_UI_ID));

  public static final String DEFAULT_UI_NAME = "Race Day (RC2)";
  public static final String PRACTICE_UI_NAME = "Practice (RC2)";
  public static final String FUEL_UI_NAME = "Fuel (RC2)";
  public static final String DRIVER_STATION_UI_NAME = "Driver Station (RC2)";
  public static final String HEAT_RESULTS_UI_NAME = "Heat Results (RC2)";
  public static final String RACE_RESULTS_UI_NAME = "Race Results (RC2)";
  public static final String SEASON_RESULTS_UI_NAME = "Season Results (RC2)";
  public static final String PREDICTION_RESULTS_UI_NAME = "Prediction Results (RC2)";
  public static final String ELO_RANKINGS_UI_NAME = "ELO Rankings (RC2)";
  public static final String DRIVER_RESULTS_UI_NAME = "Driver Results (RC2)";

  public static boolean isLegacyDefaultName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "default".equals(n)
        || "default ui".equals(n)
        || "default ui layout".equals(n)
        || "raceday ui layout".equals(n)
        || "racecoordinator ai".equals(n)
        || "racecoordinator ai (default)".equals(n)
        || "race coordinator 2".equals(n)
        || "race coordinator 2 (default)".equals(n)
        || "rc ai".equals(n)
        || "rc ai (default)".equals(n)
        || "rc2".equals(n)
        || "rc2 (default)".equals(n)
        || "race day (rc2)".equals(n);
  }

  public static boolean isLegacyPracticeName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "practice".equals(n)
        || "practice ui".equals(n)
        || "practice ui layout".equals(n)
        || "default practice ui layout".equals(n)
        || "racecoordinator ai (practice)".equals(n)
        || "race coordinator 2 (practice)".equals(n)
        || "rc ai (practice)".equals(n)
        || "rc2 (practice)".equals(n)
        || "practice (rc2)".equals(n);
  }

  public static boolean isLegacyFuelName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "fuel".equals(n)
        || "fuel ui".equals(n)
        || "fuel ui layout".equals(n)
        || "default fuel ui layout".equals(n)
        || "racecoordinator ai (fuel)".equals(n)
        || "race coordinator 2 (fuel)".equals(n)
        || "rc ai (fuel)".equals(n)
        || "rc2 (fuel)".equals(n)
        || "fuel (rc2)".equals(n);
  }

  public static boolean isLegacyDriverStationName(String name) {
    if (name == null || name.trim().isEmpty()) {
      return true;
    }
    String n = name.trim().toLowerCase();
    return "driver station".equals(n)
        || "driver station ui".equals(n)
        || "driver station layout".equals(n)
        || "driver station ui layout".equals(n)
        || "default driver station ui layout".equals(n)
        || "racecoordinator ai (driver station)".equals(n)
        || "race coordinator 2 (driver station)".equals(n)
        || "rc ai (driver station)".equals(n)
        || "rc2 (driver station)".equals(n)
        || "driver station (rc2)".equals(n);
  }

  public static final String PRE_MIGRATION_BACKUP_SUFFIX = " (Pre-Migration Backup)";

  public static boolean hasLaneView(String layoutJson) {
    if (layoutJson == null || layoutJson.isEmpty()) {
      return false;
    }
    if (layoutJson.contains("\"preserveLegacyHeatView\":true")
        || layoutJson.contains("\"preserveLegacyHeatView\": true")) {
      return false;
    }
    return layoutJson.contains("\"widgetType\":\"lane-view\"")
        || layoutJson.contains("\"widgetType\": \"lane-view\"");
  }

  private final String name;
  private final boolean isDefault;
  private final String layoutJson;
  private final String columnsJson;
  private final String columnLayoutsJson;
  private final String columnVisibilityJson;
  private final String columnWidthsJson;
  private final String columnAnchorsJson;
  private final Map<String, AudioConfig> driverAudioOverrides;

  @JsonCreator
  public CustomUI(
      @JsonProperty("name") String name,
      @JsonProperty("is_default") boolean isDefault,
      @JsonProperty("layoutJson") String layoutJson,
      @JsonProperty("columnsJson") String columnsJson,
      @JsonProperty("columnLayoutsJson") String columnLayoutsJson,
      @JsonProperty("columnVisibilityJson") String columnVisibilityJson,
      @JsonProperty("columnWidthsJson") String columnWidthsJson,
      @JsonProperty("columnAnchorsJson") String columnAnchorsJson,
      @JsonProperty("driver_audio_overrides") @JsonAlias({"driverAudioOverrides"})
          Map<String, AudioConfig> driverAudioOverrides,
      @JsonProperty("entity_id") String entityId,
      @JsonProperty("_id") String id) {
    super(id, entityId);
    this.name = name;
    this.isDefault = isDefault;
    this.layoutJson = layoutJson;
    this.columnsJson = columnsJson;
    this.columnLayoutsJson = columnLayoutsJson;
    this.columnVisibilityJson = columnVisibilityJson;
    this.columnWidthsJson = columnWidthsJson;
    this.columnAnchorsJson = columnAnchorsJson;
    this.driverAudioOverrides =
        driverAudioOverrides != null ? new HashMap<>(driverAudioOverrides) : new HashMap<>();
  }

  public CustomUI(
      String name,
      boolean isDefault,
      String layoutJson,
      String columnsJson,
      String columnLayoutsJson,
      String columnVisibilityJson,
      String columnWidthsJson,
      String columnAnchorsJson,
      String entityId,
      String id) {
    this(
        name,
        isDefault,
        layoutJson,
        columnsJson,
        columnLayoutsJson,
        columnVisibilityJson,
        columnWidthsJson,
        columnAnchorsJson,
        null,
        entityId,
        id);
  }

  @JsonProperty("name")
  public String getName() {
    return name;
  }

  @JsonProperty("is_default")
  public boolean isDefault() {
    return isDefault;
  }

  @JsonProperty("layoutJson")
  public String getLayoutJson() {
    return layoutJson;
  }

  @JsonProperty("columnsJson")
  public String getColumnsJson() {
    return columnsJson;
  }

  @JsonProperty("columnLayoutsJson")
  public String getColumnLayoutsJson() {
    return columnLayoutsJson;
  }

  @JsonProperty("columnVisibilityJson")
  public String getColumnVisibilityJson() {
    return columnVisibilityJson;
  }

  @JsonProperty("columnWidthsJson")
  public String getColumnWidthsJson() {
    return columnWidthsJson;
  }

  @JsonProperty("columnAnchorsJson")
  public String getColumnAnchorsJson() {
    return columnAnchorsJson;
  }

  @JsonProperty("driver_audio_overrides")
  public Map<String, AudioConfig> getDriverAudioOverrides() {
    return driverAudioOverrides;
  }

  public static String loadResourceLayout(String resourcePath) {
    try (InputStream is = CustomUI.class.getResourceAsStream(resourcePath)) {
      if (is != null) {
        java.io.ByteArrayOutputStream buffer = new java.io.ByteArrayOutputStream();
        int nRead;
        byte[] data = new byte[8192];
        while ((nRead = is.read(data, 0, data.length)) != -1) {
          buffer.write(data, 0, nRead);
        }
        buffer.flush();
        return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
      }
    } catch (Exception e) {
      // ignore
    }
    return "{\"widgets\":[],\"baseWidth\":1920,\"baseHeight\":1080,\"aspectRatio\":\"16:9\",\"scaleMode\":\"stretch\"}";
  }

  public static CustomUI createDefault() {
    String layoutJson = loadResourceLayout("/defaults/default_ui_layout.json");
    String columnsJson =
        "[\"driver.nickname\",\"lapCount\",\"lastLapTime\",\"averageLapTime\",\"gap\","
            + "\"ghostPacingLeaderAvg\"]";
    String columnLayoutsJson =
        "{\"laneNumber\":{\"center-center\":\"laneNumber\"},\"driver.nickname\":{"
            + "\"center-center\":\"driver.nickname\",\"bottom-right\":\"participant.team.name\","
            + "\"bottom-left\":\"driverViewQrCode\"},\"imageset_fuel-gauge-builtin\":{"
            + "\"center-center\":\"imageset_fuel-gauge-builtin\"},\"lapCount\":{"
            + "\"center-center\":\"lapCount\",\"bottom-left\":\"flag\"},\"lastLapTime\":{"
            + "\"center-center\":\"lastLapTime\",\"bottom-center\":\"driftIndicator\",\"bottom-right\":\"bestLapTime\"},"
            + "\"gap\":{\"center-center\":\"gap\",\"bottom-right\":\"gapPosition\"}}";
    String columnVisibilityJson = "{\"imageset_fuel-gauge-builtin\":\"FuelRaceOnly\"}";
    String columnWidthsJson = "{\"ghostPacingLeaderAvg\":200,\"averageLapTime\":310}";
    return new CustomUI(
        DEFAULT_UI_NAME,
        true,
        layoutJson,
        columnsJson,
        columnLayoutsJson,
        columnVisibilityJson,
        columnWidthsJson,
        "{}",
        DEFAULT_UI_ID,
        null);
  }

  public static CustomUI createPractice() {
    String layoutJson = loadResourceLayout("/defaults/practice_ui_layout.json");
    String columnsJson =
        "[\"laneNumber\",\"lastLapTime\",\"bestLapTime\",\"lastLaps\",\"lapCount\"]";
    String columnLayoutsJson =
        "{\"laneNumber\":{\"center-center\":\"laneNumber\"},\"driver.nickname\":{\"center-center\":\"driver.nickname\"},\"lastLapTime\":{\"center-center\":\"lastLapTime\",\"bottom-center\":\"driftIndicator\"},\"lastLaps\":{\"center-center\":\"lastLaps\"},\"bestLapTime\":{\"center-center\":\"bestLapTime\"},\"lapCount\":{\"center-center\":\"lapCount\"}}";
    String columnVisibilityJson =
        "{\"imageset_fuel-gauge-builtin\":\"FuelRaceOnly\",\"laneNumber\":\"Always\",\"lastLaps\":\"Always\"}";
    return new CustomUI(
        PRACTICE_UI_NAME,
        true,
        layoutJson,
        columnsJson,
        columnLayoutsJson,
        columnVisibilityJson,
        "{}",
        "{}",
        PRACTICE_UI_ID,
        null);
  }

  public static CustomUI createFuel() {
    String layoutJson = loadResourceLayout("/defaults/fuel_ui_layout.json");
    String columnsJson =
        "[\"driver.nickname\",\"imageset_fuel-gauge-builtin\",\"lapCount\",\"lastLapTime\","
            + "\"gap\"]";
    String columnLayoutsJson =
        "{\"laneNumber\":{\"center-center\":\"laneNumber\"},\"driver.nickname\":{"
            + "\"center-center\":\"driver.nickname\",\"bottom-right\":\"participant.team.name\","
            + "\"bottom-left\":\"driverViewQrCode\"},\"imageset_fuel-gauge-builtin\":{"
            + "\"center-center\":\"imageset_fuel-gauge-builtin\"},\"lapCount\":{"
            + "\"center-center\":\"lapCount\",\"bottom-left\":\"flag\"},\"lastLapTime\":{"
            + "\"center-center\":\"lastLapTime\",\"top-right\":\"bestLapTime\","
            + "\"bottom-center\":\"driftIndicator\",\"bottom-right\":\"averageLapTime\"},\"gap\":{\"center-center\":\"gap\","
            + "\"bottom-right\":\"gapPosition\"}}";
    String columnVisibilityJson = "{\"imageset_fuel-gauge-builtin\":\"FuelRaceOnly\"}";
    String columnWidthsJson =
        "{\"lapCount\":210,\"imageset_fuel-gauge-builtin\":210,\"lastLapTime\":310,"
            + "\"gap\":310}";
    return new CustomUI(
        FUEL_UI_NAME,
        true,
        layoutJson,
        columnsJson,
        columnLayoutsJson,
        columnVisibilityJson,
        columnWidthsJson,
        "{}",
        FUEL_UI_ID,
        null);
  }

  public static CustomUI createDriverStation() {
    String layoutJson =
        "{\"widgets\":["
            + "{\"id\":\"widget-ds-progress\",\"widgetType\":\"progress-gauge\",\"scaleMode\":\"auto\",\"x\":20,\"y\":20,\"width\":80,\"height\":1880,\"zIndex\":100,\"customSettings\":{\"gaugeType\":\"heat-progress\",\"gaugeStyle\":\"thermometer\",\"orientation\":\"vertical\",\"bindingMode\":\"hostLane\",\"borderColor\":\"#ffffff\",\"textColor\":\"#ffffff\",\"fillColor\":\"#d3d3d3\",\"timeDisplayFormat\":\"dynamic\",\"timeSubsecondMode\":\"threshold\",\"timeSubsecondThreshold\":10,\"timeSubsecondDecimals\":2,\"lapDecimalPlaces\":0,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-nickname\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":120,\"y\":20,\"width\":640,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"driver.nickname\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-lane-number\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":780,\"y\":20,\"width\":180,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"laneNumber\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-rank-heat\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":120,\"y\":330,\"width\":410,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"rankHeat\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-rank-overall\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":550,\"y\":330,\"width\":410,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"rankOverall\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-lap-count\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":120,\"y\":640,\"width\":410,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"lapCount\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"lapDecimalPlaces\":0,\"decimalPlaces\":0,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-last-lap-time\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":550,\"y\":640,\"width\":410,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"lastLapTime\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\",\"insets\":{\"bottom-center\":\"driftIndicator\"}}},"
            + "{\"id\":\"widget-ds-gap-leader\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":120,\"y\":950,\"width\":840,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"gapLeader\",\"customLabel\":\"GAP LEADER\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-best-lap-time\",\"widgetType\":\"lane-column\",\"scaleMode\":\"auto\",\"x\":120,\"y\":1260,\"width\":840,\"height\":290,\"zIndex\":100,\"customSettings\":{\"columnKey\":\"bestLapTime\",\"bindingMode\":\"hostLane\",\"showHeader\":true,\"showBorder\":true,\"borderWidth\":2,\"borderRadius\":10,\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\",\"useLaneColors\":true,\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-flag\",\"widgetType\":\"flag\",\"scaleMode\":\"auto\",\"x\":120,\"y\":1570,\"width\":840,\"height\":330,\"zIndex\":100,\"customSettings\":{\"displayMode\":\"color-bar\",\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}},"
            + "{\"id\":\"widget-ds-fuel\",\"widgetType\":\"progress-gauge\",\"scaleMode\":\"auto\",\"x\":980,\"y\":20,\"width\":80,\"height\":1880,\"zIndex\":100,\"customSettings\":{\"gaugeType\":\"fuel\",\"gaugeStyle\":\"thermometer\",\"orientation\":\"vertical\",\"bindingMode\":\"hostLane\",\"borderColor\":\"#ffffff\",\"textColor\":\"#ffffff\",\"fillColor\":\"#d3d3d3\",\"highlightRowOnLap\":true,\"highlightLapStyle\":\"full-glow\"}}"
            + "],\"baseWidth\":1080,\"baseHeight\":1920,\"aspectRatio\":\"9:16\",\"scaleMode\":\"stretch\"}";
    layoutJson = DriverStationTheme.apply(layoutJson);
    return new CustomUI(
        DRIVER_STATION_UI_NAME,
        true,
        layoutJson,
        "[]",
        "{}",
        "{}",
        "{}",
        "{}",
        DRIVER_STATION_UI_ID,
        null);
  }

  private static CustomUI createResourceUi(String name, String entityId, String resourcePath) {
    String layoutJson = loadResourceLayout(resourcePath);
    return new CustomUI(name, true, layoutJson, "[]", "{}", "{}", "{}", "{}", entityId, null);
  }

  public static CustomUI createHeatResults() {
    return createResourceUi(
        HEAT_RESULTS_UI_NAME, HEAT_RESULTS_UI_ID, "/defaults/heat_results_ui_layout.json");
  }

  public static CustomUI createRaceResults() {
    return createResourceUi(
        RACE_RESULTS_UI_NAME, RACE_RESULTS_UI_ID, "/defaults/race_results_ui_layout.json");
  }

  public static CustomUI createSeasonResults() {
    return createResourceUi(
        SEASON_RESULTS_UI_NAME, SEASON_RESULTS_UI_ID, "/defaults/season_results_ui_layout.json");
  }

  public static CustomUI createPredictionResults() {
    return createResourceUi(
        PREDICTION_RESULTS_UI_NAME,
        PREDICTION_RESULTS_UI_ID,
        "/defaults/prediction_results_ui_layout.json");
  }

  public static CustomUI createEloRankings() {
    return createResourceUi(
        ELO_RANKINGS_UI_NAME, ELO_RANKINGS_UI_ID, "/defaults/elo_rankings_ui_layout.json");
  }

  public static CustomUI createDriverResults() {
    return createResourceUi(
        DRIVER_RESULTS_UI_NAME, DRIVER_RESULTS_UI_ID, "/defaults/driver_results_ui_layout.json");
  }

  public static CustomUI createFactoryUi(String entityId) {
    if (DEFAULT_UI_ID.equals(entityId)) return createDefault();
    if (PRACTICE_UI_ID.equals(entityId)) return createPractice();
    if (FUEL_UI_ID.equals(entityId)) return createFuel();
    if (DRIVER_STATION_UI_ID.equals(entityId)) return createDriverStation();
    if (HEAT_RESULTS_UI_ID.equals(entityId)) return createHeatResults();
    if (RACE_RESULTS_UI_ID.equals(entityId)) return createRaceResults();
    if (SEASON_RESULTS_UI_ID.equals(entityId)) return createSeasonResults();
    if (PREDICTION_RESULTS_UI_ID.equals(entityId)) return createPredictionResults();
    if (ELO_RANKINGS_UI_ID.equals(entityId)) return createEloRankings();
    if (DRIVER_RESULTS_UI_ID.equals(entityId)) return createDriverResults();
    return null;
  }

  public CustomUI withLayoutJson(String newLayoutJson) {
    return new CustomUI(
        this.name,
        this.isDefault,
        newLayoutJson,
        this.columnsJson,
        this.columnLayoutsJson,
        this.columnVisibilityJson,
        this.columnWidthsJson,
        this.columnAnchorsJson,
        this.driverAudioOverrides,
        this.getEntityId(),
        this.getId());
  }

  public CustomUI withDriverAudioOverrides(Map<String, AudioConfig> newOverrides) {
    return new CustomUI(
        this.name,
        this.isDefault,
        this.layoutJson,
        this.columnsJson,
        this.columnLayoutsJson,
        this.columnVisibilityJson,
        this.columnWidthsJson,
        this.columnAnchorsJson,
        newOverrides,
        this.getEntityId(),
        this.getId());
  }

  public static String ensureAspectRatioAndDimensions(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      boolean modified = false;

      if (!rootObj.has("aspectRatio")
          || rootObj.get("aspectRatio").isNull()
          || "current".equalsIgnoreCase(rootObj.get("aspectRatio").asText())) {
        rootObj.put("aspectRatio", "16:9");
        modified = true;
      }

      int baseWidth = rootObj.has("baseWidth") ? rootObj.get("baseWidth").asInt(0) : 0;
      int baseHeight = rootObj.has("baseHeight") ? rootObj.get("baseHeight").asInt(0) : 0;

      if (baseWidth == 1728 && (baseHeight == 899 || baseHeight == 906)) {
        scaleLayoutWidgets(rootObj, 1920.0 / baseWidth, 1080.0 / baseHeight);
        rootObj.put("baseWidth", 1920);
        rootObj.put("baseHeight", 1080);
        rootObj.put("aspectRatio", "16:9");
        rootObj.put("scaleMode", "stretch");
        modified = true;
      } else {
        if (baseWidth <= 0) {
          rootObj.put("baseWidth", 1920);
          modified = true;
        }
        if (baseHeight <= 0) {
          rootObj.put("baseHeight", 1080);
          modified = true;
        }
      }

      if (!rootObj.has("scaleMode") || rootObj.get("scaleMode").asText().isEmpty()) {
        rootObj.put("scaleMode", "stretch");
        modified = true;
      }

      return modified ? mapper.writeValueAsString(rootObj) : layoutJson;
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  private static void scaleLayoutWidgets(
      com.fasterxml.jackson.databind.node.ObjectNode rootObj, double scaleX, double scaleY) {
    if (rootObj.has("widgets") && rootObj.get("widgets").isArray()) {
      com.fasterxml.jackson.databind.node.ArrayNode widgets =
          (com.fasterxml.jackson.databind.node.ArrayNode) rootObj.get("widgets");
      for (com.fasterxml.jackson.databind.JsonNode w : widgets) {
        if (w.isObject()) {
          com.fasterxml.jackson.databind.node.ObjectNode wo =
              (com.fasterxml.jackson.databind.node.ObjectNode) w;
          if (wo.has("x")) {
            wo.put("x", (int) Math.round(wo.get("x").asDouble() * scaleX));
          }
          if (wo.has("y")) {
            wo.put("y", (int) Math.round(wo.get("y").asDouble() * scaleY));
          }
          if (wo.has("width")) {
            wo.put("width", (int) Math.round(wo.get("width").asDouble() * scaleX));
          }
          if (wo.has("height")) {
            wo.put("height", (int) Math.round(wo.get("height").asDouble() * scaleY));
          }
        }
      }
    }
  }

  public static String ensureCountdownWidget(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      com.fasterxml.jackson.databind.JsonNode widgetsNode = rootObj.get("widgets");
      if (widgetsNode != null && widgetsNode.isArray()) {
        com.fasterxml.jackson.databind.node.ArrayNode widgetsArray =
            (com.fasterxml.jackson.databind.node.ArrayNode) widgetsNode;
        for (com.fasterxml.jackson.databind.JsonNode widgetNode : widgetsArray) {
          if (widgetNode.has("widgetType")
              && "countdown".equals(widgetNode.get("widgetType").asText())) {
            boolean modified = false;
            if (widgetNode.isObject()) {
              modified =
                  backfillCountdownSettings(
                      mapper, (com.fasterxml.jackson.databind.node.ObjectNode) widgetNode);
            }
            return modified ? mapper.writeValueAsString(rootObj) : layoutJson;
          }
        }
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  private static boolean backfillCountdownSettings(
      com.fasterxml.jackson.databind.ObjectMapper mapper,
      com.fasterxml.jackson.databind.node.ObjectNode wObj) {
    boolean modified = false;
    com.fasterxml.jackson.databind.node.ObjectNode cs;
    if (wObj.has("customSettings") && wObj.get("customSettings").isObject()) {
      cs = (com.fasterxml.jackson.databind.node.ObjectNode) wObj.get("customSettings");
    } else {
      cs = mapper.createObjectNode();
      wObj.set("customSettings", cs);
      modified = true;
    }
    if (!cs.has("lampSizingMode")) {
      cs.put("lampSizingMode", "custom");
      modified = true;
    }
    if (!cs.has("previewLampCount") && !cs.has("maxLamps")) {
      cs.put("previewLampCount", 5);
      cs.put("maxLamps", 5);
      modified = true;
    } else if (!cs.has("maxLamps")) {
      cs.put("maxLamps", cs.get("previewLampCount").asInt(5));
      modified = true;
    } else if (!cs.has("previewLampCount")) {
      cs.put("previewLampCount", cs.get("maxLamps").asInt(5));
      modified = true;
    }
    if (!cs.has("fadeIn")) {
      cs.put("fadeIn", true);
      modified = true;
    }
    if (!cs.has("glowEffect")) {
      cs.put("glowEffect", true);
      modified = true;
    }
    if (!cs.has("glowOverlap") || cs.get("glowOverlap").asInt() == 100) {
      cs.put("glowOverlap", 30);
      modified = true;
    }
    if (!cs.has("glowRedOverlap") || cs.get("glowRedOverlap").asInt() == 100) {
      cs.put("glowRedOverlap", 30);
      modified = true;
    }
    if (!cs.has("glowGreenOverlap") || cs.get("glowGreenOverlap").asInt() == 100) {
      cs.put("glowGreenOverlap", 25);
      modified = true;
    }
    return modified;
  }

  public static String ensurePracticeTopRowCoordinates(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      com.fasterxml.jackson.databind.JsonNode widgetsNode = rootObj.get("widgets");
      if (widgetsNode != null && widgetsNode.isArray()) {
        boolean modified = false;
        com.fasterxml.jackson.databind.node.ArrayNode widgetsArray =
            (com.fasterxml.jackson.databind.node.ArrayNode) widgetsNode;
        for (com.fasterxml.jackson.databind.JsonNode widgetNode : widgetsArray) {
          if (widgetNode.isObject()) {
            com.fasterxml.jackson.databind.node.ObjectNode wObj =
                (com.fasterxml.jackson.databind.node.ObjectNode) widgetNode;
            int y = wObj.has("y") ? wObj.get("y").asInt() : -1;
            int h = wObj.has("height") ? wObj.get("height").asInt() : -1;
            String type = wObj.has("widgetType") ? wObj.get("widgetType").asText() : "";
            if ("menu-bar".equals(type) && h == 55) {
              wObj.put("height", 38);
              modified = true;
            } else if ((y == 49 || y == 50) && (h == 112 || h == 111)) {
              wObj.put("y", 38);
              wObj.put("height", 111);
              modified = true;
            }
          }
        }
        return modified ? mapper.writeValueAsString(rootObj) : layoutJson;
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureDriverStationLapHighlight(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      com.fasterxml.jackson.databind.JsonNode widgetsNode = rootObj.get("widgets");
      if (widgetsNode != null && widgetsNode.isArray()) {
        boolean modified = false;
        com.fasterxml.jackson.databind.node.ArrayNode widgetsArray =
            (com.fasterxml.jackson.databind.node.ArrayNode) widgetsNode;
        for (com.fasterxml.jackson.databind.JsonNode widgetNode : widgetsArray) {
          if (widgetNode.isObject()) {
            com.fasterxml.jackson.databind.node.ObjectNode wObj =
                (com.fasterxml.jackson.databind.node.ObjectNode) widgetNode;
            com.fasterxml.jackson.databind.node.ObjectNode cs;
            if (wObj.has("customSettings") && wObj.get("customSettings").isObject()) {
              cs = (com.fasterxml.jackson.databind.node.ObjectNode) wObj.get("customSettings");
            } else {
              cs = mapper.createObjectNode();
              wObj.set("customSettings", cs);
              modified = true;
            }
            if (!cs.has("highlightRowOnLap") || !cs.get("highlightRowOnLap").asBoolean()) {
              cs.put("highlightRowOnLap", true);
              modified = true;
            }
            String currentStyle =
                cs.has("highlightLapStyle") ? cs.get("highlightLapStyle").asText() : "";
            if (currentStyle.isEmpty() || "classic".equalsIgnoreCase(currentStyle)) {
              cs.put("highlightLapStyle", "full-glow");
              modified = true;
            }
          }
        }
        return modified ? mapper.writeValueAsString(rootObj) : layoutJson;
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureDriverStationProgressGaugeDefaults(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      com.fasterxml.jackson.databind.JsonNode widgetsNode = rootObj.get("widgets");
      if (widgetsNode != null && widgetsNode.isArray()) {
        boolean modified = false;
        com.fasterxml.jackson.databind.node.ArrayNode widgetsArray =
            (com.fasterxml.jackson.databind.node.ArrayNode) widgetsNode;
        for (com.fasterxml.jackson.databind.JsonNode widgetNode : widgetsArray) {
          if (widgetNode.isObject()) {
            com.fasterxml.jackson.databind.node.ObjectNode wObj =
                (com.fasterxml.jackson.databind.node.ObjectNode) widgetNode;
            String widgetType = wObj.has("widgetType") ? wObj.get("widgetType").asText() : "";
            if ("progress-gauge".equals(widgetType)) {
              com.fasterxml.jackson.databind.node.ObjectNode cs;
              if (wObj.has("customSettings") && wObj.get("customSettings").isObject()) {
                cs = (com.fasterxml.jackson.databind.node.ObjectNode) wObj.get("customSettings");
              } else {
                cs = mapper.createObjectNode();
                wObj.set("customSettings", cs);
                modified = true;
              }
              if (!cs.has("borderColor") || cs.get("borderColor").asText().trim().isEmpty()) {
                cs.put("borderColor", "#ffffff");
                modified = true;
              }
              if (!cs.has("textColor") || cs.get("textColor").asText().trim().isEmpty()) {
                cs.put("textColor", "#ffffff");
                modified = true;
              }
              if (!cs.has("fillColor") || cs.get("fillColor").asText().trim().isEmpty()) {
                cs.put("fillColor", "#d3d3d3");
                modified = true;
              }
            }
          }
        }
        return modified ? mapper.writeValueAsString(rootObj) : layoutJson;
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureDriftIndicatorInsets(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      com.fasterxml.jackson.databind.JsonNode widgetsNode = rootObj.get("widgets");
      if (widgetsNode != null && widgetsNode.isArray()) {
        boolean modified = false;
        com.fasterxml.jackson.databind.node.ArrayNode widgetsArray =
            (com.fasterxml.jackson.databind.node.ArrayNode) widgetsNode;
        for (com.fasterxml.jackson.databind.JsonNode widgetNode : widgetsArray) {
          if (widgetNode.isObject()) {
            com.fasterxml.jackson.databind.node.ObjectNode wObj =
                (com.fasterxml.jackson.databind.node.ObjectNode) widgetNode;
            if (wObj.has("customSettings") && wObj.get("customSettings").isObject()) {
              com.fasterxml.jackson.databind.node.ObjectNode cs =
                  (com.fasterxml.jackson.databind.node.ObjectNode) wObj.get("customSettings");
              String colKey = cs.has("columnKey") ? cs.get("columnKey").asText() : "";
              if ("lastLapTime".equals(colKey) || "lapTime".equals(colKey)) {
                com.fasterxml.jackson.databind.node.ObjectNode insets;
                if (cs.has("insets") && cs.get("insets").isObject()) {
                  insets = (com.fasterxml.jackson.databind.node.ObjectNode) cs.get("insets");
                } else {
                  insets = mapper.createObjectNode();
                  cs.set("insets", insets);
                  modified = true;
                }
                if (!insets.has("bottom-center")) {
                  insets.put("bottom-center", "driftIndicator");
                  modified = true;
                }
              }
            }
          }
        }
        return modified ? mapper.writeValueAsString(rootObj) : layoutJson;
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureDriftIndicatorColumnLayouts(String columnLayoutsJson) {
    if (columnLayoutsJson == null || columnLayoutsJson.trim().isEmpty()) {
      return columnLayoutsJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(columnLayoutsJson);
      if (!root.isObject()) {
        return columnLayoutsJson;
      }
      com.fasterxml.jackson.databind.node.ObjectNode rootObj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      boolean modified = false;
      for (String colName : new String[] {"lastLapTime", "lapTime"}) {
        if (rootObj.has(colName) && rootObj.get(colName).isObject()) {
          com.fasterxml.jackson.databind.node.ObjectNode colObj =
              (com.fasterxml.jackson.databind.node.ObjectNode) rootObj.get(colName);
          if (!colObj.has("bottom-center")) {
            colObj.put("bottom-center", "driftIndicator");
            modified = true;
          }
        }
      }
      return modified ? mapper.writeValueAsString(rootObj) : columnLayoutsJson;
    } catch (Exception e) {
      // Return original on error
    }
    return columnLayoutsJson;
  }

  public static String ensureHeatGridExpandToLaneCount(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean modified = false;
      for (com.fasterxml.jackson.databind.JsonNode widgetNode : root.get("widgets")) {
        if (!widgetNode.isObject() || !widgetNode.has("customSettings")) {
          continue;
        }
        com.fasterxml.jackson.databind.JsonNode csNode = widgetNode.get("customSettings");
        if (!csNode.isObject()) {
          continue;
        }
        com.fasterxml.jackson.databind.node.ObjectNode cs =
            (com.fasterxml.jackson.databind.node.ObjectNode) csNode;
        String gridId = cs.has("gridId") ? cs.get("gridId").asText("").trim() : "";
        if (gridId.isEmpty() || cs.has("expandToMatchLaneCount")) {
          continue;
        }
        String bindingMode = cs.has("bindingMode") ? cs.get("bindingMode").asText("") : "";
        boolean isHeatGrid =
            cs.has("gridType")
                ? "heat".equals(cs.get("gridType").asText(""))
                : (!"overallPosition".equals(bindingMode) && !"seed".equals(bindingMode));
        if (isHeatGrid) {
          cs.put("expandToMatchLaneCount", true);
          modified = true;
        }
      }
      return modified ? mapper.writeValueAsString(root) : layoutJson;
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensurePracticeLayoutUpdated(String layoutJson) {
    return PracticeLayoutUpgrader.ensurePracticeLayoutUpdated(layoutJson, null);
  }

  public static String ensurePracticeLayoutUpdated(String layoutJson, String columnsJson) {
    return PracticeLayoutUpgrader.ensurePracticeLayoutUpdated(layoutJson, columnsJson);
  }

  public static String ensureRaceResultsLayoutUpdated(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean hasClose = false;
      boolean hasSideBySideGraph = false;
      int narrowLineGraphs = 0;
      boolean hasLegacyRaceResultsWidget = false;
      boolean hasTrackRecords = false;
      boolean hasCompactStackedGraphs = false;
      boolean hasCompactTrackRecords = false;
      for (com.fasterxml.jackson.databind.JsonNode w : root.get("widgets")) {
        if (!w.isObject()) {
          continue;
        }
        String id = w.has("id") ? w.get("id").asText("") : "";
        String type = w.has("widgetType") ? w.get("widgetType").asText("") : "";
        if ("action-close".equals(type) || "w-rr-close".equals(id)) {
          hasClose = true;
        }
        if ("race-line-graph".equals(type)) {
          int width = w.path("width").asInt(0);
          if (width > 0 && width <= 1000) {
            narrowLineGraphs++;
          }
        }
        if ("records".equals(type)
            || "action-export-xls".equals(type)
            || "lap-bar-chart".equals(type)) {
          hasLegacyRaceResultsWidget = true;
        }
        if ("w-rr-graph".equals(id) && w.has("width") && w.get("width").asInt() == 908) {
          hasSideBySideGraph = true;
        } else if ("w-rr-graph".equals(id)
            && w.path("width").asInt() == 1840
            && w.path("height").asInt() == 440) {
          hasCompactStackedGraphs = true;
        } else if ("track-records".equals(type)) {
          hasTrackRecords = true;
          if ("w-rr-track-records".equals(id) && w.path("y").asInt() == 1454) {
            hasCompactTrackRecords = true;
          }
        }
      }
      boolean isLegacySideBySide =
          !hasTrackRecords
              && ((hasClose
                      && (hasSideBySideGraph
                          || narrowLineGraphs >= 2
                          || hasLegacyRaceResultsWidget))
                  || (narrowLineGraphs >= 2 && hasLegacyRaceResultsWidget));
      boolean isCompactStackedDefault =
          !hasClose
              && root.path("baseHeight").asInt() == 1880
              && hasCompactStackedGraphs
              && hasCompactTrackRecords;
      if (isLegacySideBySide || isCompactStackedDefault) {
        return loadResourceLayout("/defaults/race_results_ui_layout.json");
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureHeatResultsLayoutUpdated(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean hasClose = false;
      boolean hasSideBySideGraph = false;
      boolean hasLegacyGridOrBar = false;
      boolean hasDefaultExpandersWidget = false;
      boolean hasCardCar = false;
      boolean hasCardTrajectory = false;
      for (com.fasterxml.jackson.databind.JsonNode w : root.get("widgets")) {
        if (!w.isObject()) {
          continue;
        }
        String id = w.path("id").asText("");
        String type = w.path("widgetType").asText("");
        if ("action-close".equals(type)) {
          hasClose = true;
        } else if ("w-hr-graph-rank".equals(id) && w.path("width").asInt() == 908) {
          hasSideBySideGraph = true;
        } else if ("w-hr-bar".equals(id) || "grid-heat-results-c0".equals(id)) {
          hasLegacyGridOrBar = true;
        } else if ("w-hr-expanders".equals(id) && "heat-expanders".equals(type)) {
          hasDefaultExpandersWidget = true;
        } else if ("w-hr-card-car".equals(id)) {
          hasCardCar = true;
        } else if ("w-hr-card-trajectory".equals(id)) {
          hasCardTrajectory = true;
        }
      }
      boolean isLegacyDefault =
          hasClose && (hasSideBySideGraph || hasLegacyGridOrBar) && !hasDefaultExpandersWidget;
      boolean isInitialCardLayout = hasCardCar && !hasCardTrajectory;
      if (isLegacyDefault || hasDefaultExpandersWidget || isInitialCardLayout) {
        return loadResourceLayout("/defaults/heat_results_ui_layout.json");
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureDriverResultsLayoutUpdated(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean hasClose = false;
      boolean hasLegacyWidget = false;
      boolean hasParticipations = false;
      for (com.fasterxml.jackson.databind.JsonNode w : root.get("widgets")) {
        if (!w.isObject()) {
          continue;
        }
        String id = w.path("id").asText("");
        String type = w.path("widgetType").asText("");
        if ("action-close".equals(type)) {
          hasClose = true;
        } else if ("grid-driver-overall-c0".equals(id)
            || "grid-driver-heat-c0".equals(id)
            || "w-dr-graph-lap".equals(id)) {
          hasLegacyWidget = true;
        } else if ("driver-heat-participations".equals(type)) {
          hasParticipations = true;
        }
      }
      boolean hasDynamic = root.path("dynamicHeight").asBoolean(false);
      if ((hasClose && hasLegacyWidget && !hasParticipations)
          || (hasParticipations && !hasDynamic)) {
        return loadResourceLayout("/defaults/driver_results_ui_layout.json");
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensurePredictionResultsLayoutUpdated(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean needsUpgrade = !root.path("dynamicHeight").asBoolean(false);
      boolean hasTable = false;
      for (com.fasterxml.jackson.databind.JsonNode w : root.get("widgets")) {
        if (!w.isObject()) {
          continue;
        }
        String id = w.path("id").asText("");
        String type = w.path("widgetType").asText("");
        if ("w-pr-close".equals(id)
            || "action-close".equals(type)
            || "w-pr-glass".equals(id)
            || "w-pr-conf".equals(id)
            || "w-pr-model".equals(id)) {
          needsUpgrade = true;
        } else if ("prediction-table".equals(type)) {
          hasTable = true;
        }
      }
      if (needsUpgrade || !hasTable) {
        return loadResourceLayout("/defaults/prediction_results_ui_layout.json");
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureEloRankingsLayoutUpdated(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean needsUpgrade = !root.path("dynamicHeight").asBoolean(false);
      boolean hasTable = false;
      boolean hasHistory = false;
      for (com.fasterxml.jackson.databind.JsonNode w : root.get("widgets")) {
        if (!w.isObject()) {
          continue;
        }
        String id = w.path("id").asText("");
        String type = w.path("widgetType").asText("");
        if ("w-elo-close".equals(id)
            || "action-close".equals(type)
            || "w-elo-glass".equals(id)
            || "w-elo-top".equals(id)
            || "w-elo-club".equals(id)
            || "w-elo-gainer".equals(id)
            || "w-elo-comm".equals(id)
            || "w-elo-filter".equals(id)
            || "w-elo-matchups".equals(id)) {
          needsUpgrade = true;
        } else if ("elo-table".equals(type)) {
          hasTable = true;
        } else if ("elo-history-graph".equals(type)) {
          hasHistory = true;
        }
      }
      if (needsUpgrade || !hasTable || !hasHistory) {
        return loadResourceLayout("/defaults/elo_rankings_ui_layout.json");
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureSeasonResultsLayoutUpdated(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean needsUpgrade = !root.path("dynamicHeight").asBoolean(false);
      boolean hasSummaryHeader = false;
      for (com.fasterxml.jackson.databind.JsonNode w : root.get("widgets")) {
        if (!w.isObject()) {
          continue;
        }
        String id = w.path("id").asText("");
        String type = w.path("widgetType").asText("");
        if ("w-sr-close".equals(id)
            || "action-close".equals(type)
            || "w-sr-card-name".equals(id)
            || "w-sr-drops".equals(id)
            || "w-sr-races".equals(id)) {
          needsUpgrade = true;
        } else if ("season-summary-header".equals(type)) {
          hasSummaryHeader = true;
        }
      }
      if (needsUpgrade || !hasSummaryHeader) {
        return loadResourceLayout("/defaults/season_results_ui_layout.json");
      }
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static boolean isDefaultResultsUiId(String entityId) {
    return RACE_RESULTS_UI_ID.equals(entityId)
        || HEAT_RESULTS_UI_ID.equals(entityId)
        || DRIVER_RESULTS_UI_ID.equals(entityId)
        || SEASON_RESULTS_UI_ID.equals(entityId)
        || ELO_RANKINGS_UI_ID.equals(entityId)
        || PREDICTION_RESULTS_UI_ID.equals(entityId);
  }

  public static String ensureResultsExpandWithContent(String layoutJson, String entityId) {
    if (!isDefaultResultsUiId(entityId) || layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject() || !root.has("widgets") || !root.get("widgets").isArray()) {
        return layoutJson;
      }
      boolean modified = false;
      for (com.fasterxml.jackson.databind.JsonNode widgetNode : root.get("widgets")) {
        if (applyExpandWithContentToResultsWidget(widgetNode)) {
          modified = true;
        }
      }
      return modified ? mapper.writeValueAsString(root) : layoutJson;
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  public static String ensureResultsFixedHeader(String layoutJson, String entityId) {
    if (!isDefaultResultsUiId(entityId) || layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      com.fasterxml.jackson.databind.ObjectMapper mapper =
          new com.fasterxml.jackson.databind.ObjectMapper();
      com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(layoutJson);
      if (!root.isObject()) {
        return layoutJson;
      }
      boolean modified = false;
      com.fasterxml.jackson.databind.node.ObjectNode obj =
          (com.fasterxml.jackson.databind.node.ObjectNode) root;
      String scaleMode = root.path("scaleMode").asText("");
      String aspectRatio = root.path("aspectRatio").asText("");
      int baseWidth = root.path("baseWidth").asInt(1920);
      if ("fit-width".equals(scaleMode) && baseWidth == 1920) {
        if ("dynamic".equals(aspectRatio) || "custom".equals(aspectRatio)) {
          obj.put("aspectRatio", "16:9");
          obj.put("baseHeight", 1080);
          modified = true;
        } else if ("16:9".equals(aspectRatio) && root.path("baseHeight").asInt(1080) != 1080) {
          obj.put("baseHeight", 1080);
          modified = true;
        }
      }
      if (root.path("fixedHeaderHeight").asInt(0) <= 0 && "fit-width".equals(scaleMode)) {
        int headerHeight = DRIVER_RESULTS_UI_ID.equals(entityId) ? 136 : 112;
        obj.put("fixedHeaderHeight", headerHeight);
        modified = true;
      }
      return modified ? mapper.writeValueAsString(root) : layoutJson;
    } catch (Exception e) {
      // Return original on error
    }
    return layoutJson;
  }

  private static boolean applyExpandWithContentToResultsWidget(
      com.fasterxml.jackson.databind.JsonNode widgetNode) {
    if (!widgetNode.isObject()) {
      return false;
    }
    String id = widgetNode.path("id").asText("");
    com.fasterxml.jackson.databind.JsonNode csNode = widgetNode.get("customSettings");
    if (csNode == null || !csNode.isObject()) {
      return false;
    }
    com.fasterxml.jackson.databind.node.ObjectNode cs =
        (com.fasterxml.jackson.databind.node.ObjectNode) csNode;
    if (cs.has("expandWithContent")) {
      return false;
    }
    String gridId = cs.path("gridId").asText("");
    boolean isTargetGrid =
        "grid-race-results".equals(gridId)
            || "grid-heat-results".equals(gridId)
            || "grid-driver-overall".equals(gridId)
            || "grid-driver-heat".equals(gridId);
    boolean isTargetWidget =
        "w-sr-standings".equals(id)
            || "w-sr-race-standings".equals(id)
            || "w-sr-breakdown".equals(id)
            || "w-elo-table".equals(id)
            || "w-elo-matchups".equals(id)
            || "w-pr-table".equals(id);
    if (isTargetGrid || isTargetWidget) {
      cs.put("expandWithContent", true);
      return true;
    }
    return false;
  }
}
