package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Race;
import com.antigravity.models.RaceMediaDefaults;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.util.GlobalIds;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Migrates legacy Theme configurations into Race (layout_id, slots, audio_slots) and CustomUI
 * (driver_audio_overrides, windowsMenuItems) during database upgrade.
 */
public final class LegacyThemeMigrator {

  private static final Logger logger = LoggerFactory.getLogger(LegacyThemeMigrator.class);
  private static final ObjectMapper MAPPER =
      new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

  private static final class LegacyThemeData {
    String entityId;
    String name;
    boolean isDefault;
    String uiId;
    String driverStationThemeId;
    String driverViewThemeId;
    Map<String, String> slots = new HashMap<>();
    Map<String, AudioConfig> audioSlots = new HashMap<>();
    Map<String, AudioConfig> driverAudioOverrides = new HashMap<>();
  }

  private LegacyThemeMigrator() {}

  /**
   * Migrates any legacy themes table, race theme_id references, and menu-bar theme items into races
   * and custom_uis, returning any preserved audio.drift_lap config for driver backfill.
   */
  public static AudioConfig migrate(DatabaseContext context) {
    if (context == null || context.getConnection() == null) {
      return null;
    }

    boolean themesTableExists = tableExists(context, "themes");
    Map<String, LegacyThemeData> themesById =
        themesTableExists ? loadLegacyThemes(context) : new LinkedHashMap<>();
    AudioConfig preservedDriftAudio = extractDriftLapAudio(themesById);

    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);

    Map<String, Map<String, AudioConfig>> appliedOverridesByLayout = new HashMap<>();
    Map<String, String> clonedLayouts = new HashMap<>();

    seedExistingLayoutOverrides(uiRepo, appliedOverridesByLayout);
    migrateRaces(raceRepo, uiRepo, themesById, appliedOverridesByLayout, clonedLayouts);
    migrateDriverStationOverrides(uiRepo, themesById, appliedOverridesByLayout);
    migrateMenuBarThemeItems(uiRepo, themesById, appliedOverridesByLayout, clonedLayouts);

    if (themesTableExists) {
      dropThemesTable(context);
    }

    return preservedDriftAudio;
  }

  private static boolean tableExists(DatabaseContext context, String tableName) {
    String sql = "SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + tableName + "'";
    try (Statement stmt = context.getConnection().createStatement();
        ResultSet rs = stmt.executeQuery(sql)) {
      return rs.next();
    } catch (Exception e) {
      return false;
    }
  }

  private static Map<String, LegacyThemeData> loadLegacyThemes(DatabaseContext context) {
    Map<String, LegacyThemeData> map = new LinkedHashMap<>();
    try (Statement stmt = context.getConnection().createStatement();
        ResultSet rs = stmt.executeQuery("SELECT entity_id, json_data FROM themes")) {
      while (rs.next()) {
        String entityId = rs.getString("entity_id");
        String json = rs.getString("json_data");
        LegacyThemeData data = parseLegacyTheme(entityId, json);
        if (data != null) {
          map.put(data.entityId, data);
        }
      }
    } catch (Exception e) {
      logger.warn("Failed to read legacy themes table during migration", e);
    }
    return map;
  }

  private static LegacyThemeData parseLegacyTheme(String entityId, String json) {
    if (json == null || json.trim().isEmpty()) {
      return null;
    }
    try {
      JsonNode root = MAPPER.readTree(json);
      LegacyThemeData data = new LegacyThemeData();
      data.name = root.path("name").asText("");
      data.isDefault = root.path("is_default").asBoolean(false);
      data.entityId =
          ("2".equals(entityId) && (data.isDefault || "Fuel Theme".equalsIgnoreCase(data.name)))
              ? RaceMediaDefaults.LEGACY_FUEL_THEME_ID
              : (entityId != null ? entityId : root.path("entity_id").asText(""));

      data.uiId =
          firstNonEmpty(
              textOrNull(root, "uiId"),
              textOrNull(root, "ui_id"),
              textOrNull(root, "ui_layout_id"),
              textOrNull(root, "custom_ui_id"));
      if ((data.uiId == null || "2".equals(data.uiId))
          && RaceMediaDefaults.LEGACY_FUEL_THEME_ID.equals(data.entityId)) {
        data.uiId = CustomUI.FUEL_UI_ID;
      } else if (data.uiId == null) {
        data.uiId = RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(data.entityId);
      }

      data.driverStationThemeId =
          firstNonEmpty(
              textOrNull(root, "driver_station_theme_id"),
              textOrNull(root, "driverStationThemeId"));
      data.driverViewThemeId =
          firstNonEmpty(
              textOrNull(root, "driver_view_theme_id"), textOrNull(root, "driverViewThemeId"));

      if (root.has("slots") && root.get("slots").isObject()) {
        data.slots =
            MAPPER.convertValue(root.get("slots"), new TypeReference<Map<String, String>>() {});
      }
      if (root.has("audio_slots") && root.get("audio_slots").isObject()) {
        data.audioSlots =
            MAPPER.convertValue(
                root.get("audio_slots"), new TypeReference<Map<String, AudioConfig>>() {});
      }
      JsonNode overridesNode =
          root.has("driver_audio_overrides")
              ? root.get("driver_audio_overrides")
              : root.get("driverAudioOverrides");
      if (overridesNode != null && overridesNode.isObject()) {
        data.driverAudioOverrides =
            MAPPER.convertValue(overridesNode, new TypeReference<Map<String, AudioConfig>>() {});
      }

      RaceMediaDefaults.migrateLegacySlots(data.slots, data.isDefault);
      return data;
    } catch (Exception e) {
      logger.warn("Failed to parse legacy theme {}: {}", entityId, e.getMessage());
      return null;
    }
  }

  private static AudioConfig extractDriftLapAudio(Map<String, LegacyThemeData> themesById) {
    AudioConfig preserved = null;
    for (LegacyThemeData theme : themesById.values()) {
      if (theme.audioSlots != null && theme.audioSlots.containsKey("audio.drift_lap")) {
        AudioConfig ac = theme.audioSlots.remove("audio.drift_lap");
        if (ac != null && preserved == null) {
          preserved = ac;
        }
        if (ac != null
            && (!"Drift lap for {driver.nickname}".equals(ac.getText())
                || !"tts".equalsIgnoreCase(ac.getType()))) {
          preserved = ac;
        }
      }
    }
    return preserved;
  }

  private static void seedExistingLayoutOverrides(
      SqliteRepository<CustomUI> uiRepo,
      Map<String, Map<String, AudioConfig>> appliedOverridesByLayout) {
    for (CustomUI ui : uiRepo.findAll()) {
      if (ui.getDriverAudioOverrides() != null && !ui.getDriverAudioOverrides().isEmpty()) {
        appliedOverridesByLayout.put(ui.getEntityId(), new HashMap<>(ui.getDriverAudioOverrides()));
      }
    }
  }

  private static void migrateRaces(
      SqliteRepository<Race> raceRepo,
      SqliteRepository<CustomUI> uiRepo,
      Map<String, LegacyThemeData> themesById,
      Map<String, Map<String, AudioConfig>> appliedOverridesByLayout,
      Map<String, String> clonedLayouts) {
    Map<String, String> rawJsons = raceRepo.findAllRawJson();
    LegacyThemeData defaultTheme = findDefaultLegacyTheme(themesById);

    for (Race race : raceRepo.findAll()) {
      String rawJson = rawJsons.get(race.getEntityId());
      if (!needsRaceMigration(rawJson)) {
        continue;
      }

      JsonNode root = parseJsonOrNull(rawJson);
      String rawThemeId =
          root != null
              ? firstNonEmpty(textOrNull(root, "theme_id"), textOrNull(root, "themeId"))
              : null;
      LegacyThemeData theme = resolveThemeForRace(rawThemeId, race, themesById, defaultTheme);

      String targetLayoutId =
          root != null
              ? firstNonEmpty(textOrNull(root, "layout_id"), textOrNull(root, "layoutId"))
              : null;
      if (targetLayoutId == null && theme != null) {
        targetLayoutId = theme.uiId;
      }
      if (targetLayoutId == null) {
        targetLayoutId = inferFactoryLayoutId(rawThemeId, race);
      }

      Map<String, String> targetSlots =
          (root != null && root.has("slots") && root.get("slots").isObject())
              ? new HashMap<>(race.getSlots())
              : buildMigratedSlots(theme);
      Map<String, AudioConfig> targetAudioSlots =
          (root != null
                  && ((root.has("audio_slots") && root.get("audio_slots").isObject())
                      || (root.has("audioSlots") && root.get("audioSlots").isObject())))
              ? new HashMap<>(race.getAudioSlots())
              : buildMigratedAudioSlots(theme);

      if (theme != null
          && theme.driverAudioOverrides != null
          && !theme.driverAudioOverrides.isEmpty()) {
        targetLayoutId =
            applyOrCloneDriverOverrides(
                uiRepo,
                targetLayoutId,
                theme.entityId,
                theme.name,
                theme.driverAudioOverrides,
                appliedOverridesByLayout,
                clonedLayouts);
      }

      Race migrated =
          new Race.Builder()
              .from(race)
              .withLayoutId(targetLayoutId)
              .withSlots(targetSlots)
              .withAudioSlots(targetAudioSlots)
              .build();
      raceRepo.replace(race.getEntityId(), migrated);
      logger.info(
          "Migrated race '{}' ({}) to layout '{}' with embedded images/audio",
          migrated.getName(),
          migrated.getEntityId(),
          targetLayoutId);
    }
  }

  private static boolean needsRaceMigration(String rawJson) {
    if (rawJson == null || rawJson.trim().isEmpty()) {
      return false;
    }
    JsonNode root = parseJsonOrNull(rawJson);
    if (root == null || !root.isObject()) {
      return false;
    }
    boolean hasLayout = root.has("layout_id") || root.has("layoutId");
    boolean hasSlots = root.has("slots");
    boolean hasAudioSlots = root.has("audio_slots") || root.has("audioSlots");
    boolean hasLegacyTheme = root.has("theme_id") || root.has("themeId");
    return hasLegacyTheme || !hasLayout || !hasSlots || !hasAudioSlots;
  }

  private static LegacyThemeData findDefaultLegacyTheme(Map<String, LegacyThemeData> themesById) {
    LegacyThemeData byId = themesById.get(RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID);
    if (byId != null) {
      return byId;
    }
    for (LegacyThemeData t : themesById.values()) {
      if (t.isDefault) {
        return t;
      }
    }
    return null;
  }

  private static LegacyThemeData resolveThemeForRace(
      String rawThemeId,
      Race race,
      Map<String, LegacyThemeData> themesById,
      LegacyThemeData defaultTheme) {
    if (rawThemeId != null && themesById.containsKey(rawThemeId)) {
      return themesById.get(rawThemeId);
    }
    if (race.isPractice() || "Practice".equalsIgnoreCase(race.getName())) {
      LegacyThemeData p = themesById.get(RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID);
      if (p != null) {
        return p;
      }
    }
    if ((race.getFuelOptions() != null && race.getFuelOptions().isEnabled())
        || "Fuel Race".equalsIgnoreCase(race.getName())) {
      LegacyThemeData f = themesById.get(RaceMediaDefaults.LEGACY_FUEL_THEME_ID);
      if (f != null) {
        return f;
      }
    }
    return defaultTheme;
  }

  private static String inferFactoryLayoutId(String rawThemeId, Race race) {
    String fromThemeId = RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(rawThemeId);
    if (fromThemeId != null) {
      return fromThemeId;
    }
    if (race.isPractice() || "Practice".equalsIgnoreCase(race.getName())) {
      return CustomUI.PRACTICE_UI_ID;
    }
    if ((race.getFuelOptions() != null && race.getFuelOptions().isEnabled())
        || "Fuel Race".equalsIgnoreCase(race.getName())) {
      return CustomUI.FUEL_UI_ID;
    }
    return CustomUI.DEFAULT_UI_ID;
  }

  private static Map<String, String> buildMigratedSlots(LegacyThemeData theme) {
    Map<String, String> slots =
        theme != null && theme.slots != null && !theme.slots.isEmpty()
            ? new HashMap<>(theme.slots)
            : RaceMediaDefaults.createDefaultSlots();
    RaceMediaDefaults.populateMissingDefaultSlots(slots);
    return slots;
  }

  private static Map<String, AudioConfig> buildMigratedAudioSlots(LegacyThemeData theme) {
    Map<String, AudioConfig> audioSlots =
        theme != null && theme.audioSlots != null && !theme.audioSlots.isEmpty()
            ? new HashMap<>(theme.audioSlots)
            : RaceMediaDefaults.createDefaultAudioSlots();
    RaceMediaDefaults.populateMissingDefaultAudioSlots(audioSlots);
    return audioSlots;
  }

  private static String applyOrCloneDriverOverrides(
      SqliteRepository<CustomUI> uiRepo,
      String baseLayoutId,
      String sourceThemeId,
      String sourceThemeName,
      Map<String, AudioConfig> overrides,
      Map<String, Map<String, AudioConfig>> appliedOverridesByLayout,
      Map<String, String> clonedLayouts) {
    if (overrides == null || overrides.isEmpty()) {
      return baseLayoutId;
    }
    String cloneKey = sourceThemeId + "::" + baseLayoutId;
    if (clonedLayouts.containsKey(cloneKey)) {
      return clonedLayouts.get(cloneKey);
    }

    CustomUI baseUi = uiRepo.findByEntityId(baseLayoutId);
    if (baseUi == null) {
      return baseLayoutId;
    }

    Map<String, AudioConfig> existing = appliedOverridesByLayout.get(baseLayoutId);
    if (existing == null) {
      CustomUI updated = baseUi.withDriverAudioOverrides(new HashMap<>(overrides));
      uiRepo.replace(baseLayoutId, updated);
      appliedOverridesByLayout.put(baseLayoutId, new HashMap<>(overrides));
      return baseLayoutId;
    }
    if (overridesEqual(existing, overrides)) {
      return baseLayoutId;
    }

    String clonedId = GlobalIds.newUid();
    String cloneName = generateUniqueLayoutName(uiRepo, baseUi.getName(), sourceThemeName);
    CustomUI cloned =
        new CustomUI(
            cloneName,
            false,
            baseUi.getLayoutJson(),
            baseUi.getColumnsJson(),
            baseUi.getColumnLayoutsJson(),
            baseUi.getColumnVisibilityJson(),
            baseUi.getColumnWidthsJson(),
            baseUi.getColumnAnchorsJson(),
            new HashMap<>(overrides),
            clonedId,
            null);
    uiRepo.save(cloned);
    appliedOverridesByLayout.put(clonedId, new HashMap<>(overrides));
    clonedLayouts.put(cloneKey, clonedId);
    logger.info(
        "Cloned layout '{}' as '{}' ({}) to preserve distinct driver audio overrides from theme '{}'",
        baseUi.getName(),
        cloneName,
        clonedId,
        sourceThemeName);
    return clonedId;
  }

  private static void migrateDriverStationOverrides(
      SqliteRepository<CustomUI> uiRepo,
      Map<String, LegacyThemeData> themesById,
      Map<String, Map<String, AudioConfig>> appliedOverridesByLayout) {
    for (LegacyThemeData theme : themesById.values()) {
      String dsThemeId = theme.driverStationThemeId;
      if (dsThemeId == null || !themesById.containsKey(dsThemeId)) {
        continue;
      }
      LegacyThemeData dsTheme = themesById.get(dsThemeId);
      if (dsTheme.driverAudioOverrides == null || dsTheme.driverAudioOverrides.isEmpty()) {
        continue;
      }
      if (appliedOverridesByLayout.containsKey(CustomUI.DRIVER_STATION_UI_ID)) {
        continue;
      }
      CustomUI dsUi = uiRepo.findByEntityId(CustomUI.DRIVER_STATION_UI_ID);
      if (dsUi != null) {
        uiRepo.replace(
            CustomUI.DRIVER_STATION_UI_ID,
            dsUi.withDriverAudioOverrides(new HashMap<>(dsTheme.driverAudioOverrides)));
        appliedOverridesByLayout.put(
            CustomUI.DRIVER_STATION_UI_ID, new HashMap<>(dsTheme.driverAudioOverrides));
      }
    }
  }

  private static void migrateMenuBarThemeItems(
      SqliteRepository<CustomUI> uiRepo,
      Map<String, LegacyThemeData> themesById,
      Map<String, Map<String, AudioConfig>> appliedOverridesByLayout,
      Map<String, String> clonedLayouts) {
    for (CustomUI ui : uiRepo.findAll()) {
      String layoutJson = ui.getLayoutJson();
      if (layoutJson == null || !layoutJson.contains("\"themeId\"")) {
        continue;
      }
      try {
        JsonNode root = MAPPER.readTree(layoutJson);
        JsonNode widgets = root.get("widgets");
        if (!(widgets instanceof ArrayNode)) {
          continue;
        }
        boolean modified = false;
        for (JsonNode w : widgets) {
          if (!"menu-bar".equals(w.path("widgetType").asText(""))) {
            continue;
          }
          JsonNode items = w.path("customSettings").get("windowsMenuItems");
          if (!(items instanceof ArrayNode)) {
            continue;
          }
          for (JsonNode item : items) {
            if (!(item instanceof ObjectNode)) {
              continue;
            }
            ObjectNode obj = (ObjectNode) item;
            if (!"theme".equals(obj.path("kind").asText(""))) {
              continue;
            }
            String themeId = obj.path("themeId").asText("");
            LegacyThemeData theme = themesById.get(themeId);
            String targetLayoutId =
                theme != null && theme.uiId != null
                    ? theme.uiId
                    : RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(themeId);
            if (targetLayoutId == null) {
              targetLayoutId = CustomUI.DEFAULT_UI_ID;
            }
            if (theme != null
                && theme.driverAudioOverrides != null
                && !theme.driverAudioOverrides.isEmpty()) {
              targetLayoutId =
                  applyOrCloneDriverOverrides(
                      uiRepo,
                      targetLayoutId,
                      theme.entityId,
                      theme.name,
                      theme.driverAudioOverrides,
                      appliedOverridesByLayout,
                      clonedLayouts);
            }
            obj.put("kind", "layout");
            obj.put("layoutId", targetLayoutId);
            obj.remove("themeId");
            modified = true;
          }
        }
        if (modified) {
          uiRepo.replace(ui.getEntityId(), ui.withLayoutJson(MAPPER.writeValueAsString(root)));
        }
      } catch (Exception e) {
        logger.warn("Failed to migrate menu bar theme items for layout {}", ui.getEntityId(), e);
      }
    }
  }

  private static boolean overridesEqual(Map<String, AudioConfig> a, Map<String, AudioConfig> b) {
    if (a.size() != b.size()) {
      return false;
    }
    for (Map.Entry<String, AudioConfig> entry : a.entrySet()) {
      AudioConfig other = b.get(entry.getKey());
      AudioConfig val = entry.getValue();
      if (val == null && other == null) {
        continue;
      }
      if (val == null || other == null) {
        return false;
      }
      if (!Objects.equals(val.getType(), other.getType())
          || !Objects.equals(val.getUrl(), other.getUrl())
          || !Objects.equals(val.getText(), other.getText())) {
        return false;
      }
    }
    return true;
  }

  private static String generateUniqueLayoutName(
      SqliteRepository<CustomUI> uiRepo, String baseName, String themeName) {
    Set<String> names = new HashSet<>();
    for (CustomUI ui : uiRepo.findAll()) {
      if (ui.getName() != null) {
        names.add(ui.getName().trim().toLowerCase());
      }
    }
    String suffix = (themeName != null && !themeName.trim().isEmpty()) ? themeName.trim() : "Copy";
    String base = (baseName != null ? baseName : "Layout") + " (" + suffix + ")";
    String candidate = base;
    int i = 2;
    while (names.contains(candidate.toLowerCase())) {
      candidate = base + " " + i++;
    }
    return candidate;
  }

  private static void dropThemesTable(DatabaseContext context) {
    try (Statement stmt = context.getConnection().createStatement()) {
      stmt.execute("DROP TABLE IF EXISTS themes");
    } catch (Exception e) {
      logger.warn("Failed to drop legacy themes table after migration", e);
    }
  }

  private static JsonNode parseJsonOrNull(String json) {
    try {
      return MAPPER.readTree(json);
    } catch (Exception e) {
      return null;
    }
  }

  private static String textOrNull(JsonNode node, String field) {
    if (node == null || !node.has(field) || node.get(field).isNull()) {
      return null;
    }
    String val = node.get(field).asText(null);
    return (val != null && !val.trim().isEmpty()) ? val.trim() : null;
  }

  private static String firstNonEmpty(String... values) {
    for (String v : values) {
      if (v != null && !v.trim().isEmpty()) {
        return v.trim();
      }
    }
    return null;
  }
}
