package com.antigravity.util;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomUI;
import com.antigravity.models.RaceMediaDefaults;
import com.antigravity.service.ServerConfigService;
import java.io.IOException;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * One-way upgrade helper from Race Coordinator AI (v1.x) data directories, default database name,
 * and built-in entity IDs to Race Coordinator 2 (RC2).
 */
public final class LegacyRc2Migrator {

  private static final Logger logger = LoggerFactory.getLogger(LegacyRc2Migrator.class);

  public static final String LEGACY_DATA_DIR_NAME = "Race Coordinator AI";
  public static final String LEGACY_HOME_DIR_NAME = ".racecoordinator";
  public static final String LEGACY_DB_NAME = "RaceCoordinator_AI_DB";
  public static final String MIGRATED_KEY = "rc2_ids_migrated";

  private static final Map<String, String> LEGACY_ID_MAP = buildLegacyIdMap();

  private LegacyRc2Migrator() {}

  private static Map<String, String> buildLegacyIdMap() {
    Map<String, String> m = new LinkedHashMap<>();
    // Custom UIs
    m.put("default_ui_layout_rc_ai", CustomUI.DEFAULT_UI_ID);
    m.put("practice_ui_layout_rc_ai", CustomUI.PRACTICE_UI_ID);
    m.put("default_fuel_ui_layout_rc_ai", CustomUI.FUEL_UI_ID);
    m.put("driver_station_ui_layout_rc_ai", CustomUI.DRIVER_STATION_UI_ID);
    m.put("heat_results_ui_layout_rc_ai", CustomUI.HEAT_RESULTS_UI_ID);
    m.put("race_results_ui_layout_rc_ai", CustomUI.RACE_RESULTS_UI_ID);
    m.put("season_results_ui_layout_rc_ai", CustomUI.SEASON_RESULTS_UI_ID);
    m.put("prediction_results_ui_layout_rc_ai", CustomUI.PREDICTION_RESULTS_UI_ID);
    m.put("elo_rankings_ui_layout_rc_ai", CustomUI.ELO_RANKINGS_UI_ID);
    m.put("driver_results_ui_layout_rc_ai", CustomUI.DRIVER_RESULTS_UI_ID);
    // Legacy Themes
    m.put("default_classic_rc_ai", RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID);
    m.put("practice_theme_rc_ai", RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID);
    m.put("default_fuel_theme_rc_ai", RaceMediaDefaults.LEGACY_FUEL_THEME_ID);
    m.put("driver_station_theme_rc_ai", RaceMediaDefaults.LEGACY_DRIVER_STATION_THEME_ID);
    m.put("heat_results_theme_rc_ai", "heat_results_theme_rc2");
    m.put("race_results_theme_rc_ai", "race_results_theme_rc2");
    m.put("season_results_theme_rc_ai", "season_results_theme_rc2");
    m.put("prediction_results_theme_rc_ai", "prediction_results_theme_rc2");
    m.put("elo_rankings_theme_rc_ai", "elo_rankings_theme_rc2");
    m.put("driver_results_theme_rc_ai", "driver_results_theme_rc2");
    return Collections.unmodifiableMap(m);
  }

  /** Remaps a legacy built-in UI/theme ID to its RC2 equivalent, or returns the original ID. */
  public static String remapBuiltInId(String id) {
    if (id == null) {
      return null;
    }
    String trimmed = id.trim();
    return LEGACY_ID_MAP.getOrDefault(trimmed, id);
  }

  /** Replaces legacy built-in UI/theme ID tokens inside serialized JSON text. */
  public static String remapJsonBuiltInIds(String json) {
    if (json == null || json.isEmpty() || !json.contains("_rc_ai")) {
      return json;
    }
    String updated = json;
    for (Map.Entry<String, String> entry : LEGACY_ID_MAP.entrySet()) {
      if (updated.contains(entry.getKey())) {
        updated = updated.replace(entry.getKey(), entry.getValue());
      }
    }
    return updated;
  }

  /**
   * Moves contents from a legacy v1 data directory into the RC2 data directory when the target
   * directory does not yet contain config or database files.
   */
  public static boolean migrateDataDirectoryIfNeeded(Path legacyDir, Path targetDir) {
    if (legacyDir == null
        || targetDir == null
        || legacyDir.equals(targetDir)
        || !Files.isDirectory(legacyDir)
        || hasExistingData(targetDir)) {
      return false;
    }
    try {
      Files.createDirectories(targetDir);
      boolean movedAny = false;
      try (DirectoryStream<Path> stream = Files.newDirectoryStream(legacyDir)) {
        for (Path entry : stream) {
          Path dest = targetDir.resolve(entry.getFileName());
          if (!Files.exists(dest)) {
            moveOrCopy(entry, dest);
            movedAny = true;
          }
        }
      }
      if (movedAny) {
        logger.info("Migrated legacy data directory from {} to {}", legacyDir, targetDir);
      }
      return movedAny;
    } catch (IOException e) {
      logger.warn("Failed to migrate legacy data directory from {} to {}", legacyDir, targetDir, e);
      return false;
    }
  }

  private static boolean hasExistingData(Path dir) {
    if (!Files.isDirectory(dir)) {
      return false;
    }
    if (Files.exists(dir.resolve("server_config.json"))) {
      return true;
    }
    return !DatabaseContext.listDatabases(dir.toString()).isEmpty();
  }

  private static void moveOrCopy(Path src, Path dest) throws IOException {
    try {
      Files.move(src, dest, StandardCopyOption.REPLACE_EXISTING);
    } catch (IOException moveErr) {
      copyRecursive(src, dest);
    }
  }

  private static void copyRecursive(Path src, Path dest) throws IOException {
    if (Files.isDirectory(src)) {
      Files.createDirectories(dest);
      try (DirectoryStream<Path> stream = Files.newDirectoryStream(src)) {
        for (Path child : stream) {
          copyRecursive(child, dest.resolve(child.getFileName()));
        }
      }
    } else {
      Files.copy(src, dest, StandardCopyOption.REPLACE_EXISTING);
    }
  }

  /**
   * Renames the legacy default database directory ({@code RaceCoordinator_AI_DB}) to {@code
   * RaceCoordinator_2_DB} if the RC2 default database does not yet exist.
   */
  public static boolean migrateDatabaseNameIfNeeded(
      String appDataDir, ServerConfigService configService) {
    if (appDataDir == null || appDataDir.trim().isEmpty()) {
      return false;
    }
    List<String> existing = DatabaseContext.listDatabases(appDataDir);
    if (existing.contains(DatabaseContext.DEFAULT_DB_NAME) || !existing.contains(LEGACY_DB_NAME)) {
      return false;
    }
    Path legacyDbDir = Paths.get(appDataDir, LEGACY_DB_NAME);
    Path targetDbDir = Paths.get(appDataDir, DatabaseContext.DEFAULT_DB_NAME);
    try {
      moveOrCopy(legacyDbDir, targetDbDir);
      if (configService != null && LEGACY_DB_NAME.equals(configService.getLastActiveDatabase())) {
        configService.setLastActiveDatabase(DatabaseContext.DEFAULT_DB_NAME);
      }
      logger.info(
          "Migrated legacy database '{}' to '{}'", LEGACY_DB_NAME, DatabaseContext.DEFAULT_DB_NAME);
      return true;
    } catch (IOException e) {
      logger.warn(
          "Failed to migrate legacy database '{}' to '{}'",
          LEGACY_DB_NAME,
          DatabaseContext.DEFAULT_DB_NAME,
          e);
      return false;
    }
  }

  /** Migrates legacy {@code *_rc_ai} built-in UI/theme IDs inside an open SQLite database. */
  public static int migrateBuiltInIds(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return 0;
    }
    if ("1".equals(ctx.getSystemInfo(MIGRATED_KEY))) {
      return 0;
    }
    Connection conn = ctx.getConnection();
    int total = 0;
    try {
      total += migrateEntityTable(conn, "custom_uis");
      total += migrateEntityTable(conn, "themes");
      total += migrateEntityTable(conn, "races");
      total += migrateDeletedDefaultKeys(conn);
      ctx.setSystemInfo(MIGRATED_KEY, "1");
      if (total > 0) {
        logger.info("Migrated {} legacy built-in RC2 IDs", total);
      }
    } catch (SQLException e) {
      logger.warn("Failed migrating legacy built-in RC2 IDs", e);
    }
    return total;
  }

  private static int migrateEntityTable(Connection conn, String table) throws SQLException {
    if (!GlobalIds.tableExists(conn, table)) {
      return 0;
    }
    int changed = 0;
    Map<String, String[]> updates = new LinkedHashMap<>();
    String selectSql = "SELECT entity_id, json_data FROM " + table;
    try (Statement stmt = conn.createStatement();
        ResultSet rs = stmt.executeQuery(selectSql)) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String oldJson = rs.getString("json_data");
        String newId = remapBuiltInId(oldId);
        String newJson = remapJsonBuiltInIds(oldJson);
        if (!oldId.equals(newId) || (oldJson != null && !oldJson.equals(newJson))) {
          updates.put(oldId, new String[] {newId, newJson});
        }
      }
    }
    if (updates.isEmpty()) {
      return 0;
    }
    for (Map.Entry<String, String[]> entry : updates.entrySet()) {
      String oldId = entry.getKey();
      String newId = entry.getValue()[0];
      String newJson = entry.getValue()[1];
      if (!oldId.equals(newId)) {
        try (PreparedStatement del =
            conn.prepareStatement("DELETE FROM " + table + " WHERE entity_id = ?")) {
          del.setString(1, oldId);
          del.executeUpdate();
        }
        try (PreparedStatement ins =
            conn.prepareStatement(
                "INSERT OR IGNORE INTO " + table + " (entity_id, json_data) VALUES (?, ?)")) {
          ins.setString(1, newId);
          ins.setString(2, newJson);
          ins.executeUpdate();
        }
      } else {
        try (PreparedStatement upd =
            conn.prepareStatement("UPDATE " + table + " SET json_data = ? WHERE entity_id = ?")) {
          upd.setString(1, newJson);
          upd.setString(2, oldId);
          upd.executeUpdate();
        }
      }
      changed++;
    }
    return changed;
  }

  private static int migrateDeletedDefaultKeys(Connection conn) throws SQLException {
    if (!GlobalIds.tableExists(conn, "system_info")) {
      return 0;
    }
    Map<String, String[]> updates = new LinkedHashMap<>();
    try (Statement stmt = conn.createStatement();
        ResultSet rs =
            stmt.executeQuery(
                "SELECT entity_id, json_data FROM system_info WHERE entity_id LIKE 'deleted_default:%_rc_ai'")) {
      while (rs.next()) {
        String oldKey = rs.getString("entity_id");
        String val = rs.getString("json_data");
        String newKey = remapJsonBuiltInIds(oldKey);
        if (!oldKey.equals(newKey)) {
          updates.put(oldKey, new String[] {newKey, val});
        }
      }
    }
    int changed = 0;
    for (Map.Entry<String, String[]> entry : updates.entrySet()) {
      try (PreparedStatement del =
          conn.prepareStatement("DELETE FROM system_info WHERE entity_id = ?")) {
        del.setString(1, entry.getKey());
        del.executeUpdate();
      }
      try (PreparedStatement ins =
          conn.prepareStatement(
              "INSERT OR REPLACE INTO system_info (entity_id, sequence_id, json_data) VALUES (?, NULL, ?)")) {
        ins.setString(1, entry.getValue()[0]);
        ins.setString(2, entry.getValue()[1]);
        ins.executeUpdate();
      }
      changed++;
    }
    return changed;
  }
}
