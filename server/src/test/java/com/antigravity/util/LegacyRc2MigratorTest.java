package com.antigravity.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomUI;
import com.antigravity.models.RaceMediaDefaults;
import com.antigravity.service.ServerConfigService;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class LegacyRc2MigratorTest {

  private Path tempDir;
  private String originalAppDataDir;
  private DatabaseContext db;

  @Before
  public void setUp() throws Exception {
    tempDir = Files.createTempDirectory("legacy_rc2_migrator_");
    originalAppDataDir = System.getProperty("app.data.dir");
  }

  @After
  public void tearDown() throws Exception {
    if (db != null && db.getConnection() != null) {
      db.getConnection().close();
    }
    if (originalAppDataDir != null) {
      System.setProperty("app.data.dir", originalAppDataDir);
    } else {
      System.clearProperty("app.data.dir");
    }
  }

  private void putRawRow(Connection conn, String table, String entityId, String json)
      throws Exception {
    try (Statement st = conn.createStatement()) {
      st.execute(
          "CREATE TABLE IF NOT EXISTS "
              + table
              + " (entity_id TEXT PRIMARY KEY, sequence_id TEXT, json_data TEXT NOT NULL)");
    }
    try (PreparedStatement ps =
        conn.prepareStatement(
            "INSERT INTO " + table + " (entity_id, sequence_id, json_data) VALUES (?, NULL, ?)")) {
      ps.setString(1, entityId);
      ps.setString(2, json);
      ps.executeUpdate();
    }
  }

  private String getRawRowJson(DatabaseContext targetDb, String table, String entityId)
      throws Exception {
    try (PreparedStatement ps =
        targetDb
            .getConnection()
            .prepareStatement("SELECT json_data FROM " + table + " WHERE entity_id = ?")) {
      ps.setString(1, entityId);
      try (ResultSet rs = ps.executeQuery()) {
        return rs.next() ? rs.getString("json_data") : null;
      }
    }
  }

  @Test
  public void testRemapBuiltInIdAndJson() {
    assertNull(LegacyRc2Migrator.remapBuiltInId(null));
    assertEquals(
        CustomUI.DEFAULT_UI_ID, LegacyRc2Migrator.remapBuiltInId("default_ui_layout_rc_ai"));
    assertEquals(
        CustomUI.PRACTICE_UI_ID, LegacyRc2Migrator.remapBuiltInId(" practice_ui_layout_rc_ai "));
    assertEquals(
        RaceMediaDefaults.LEGACY_FUEL_THEME_ID,
        LegacyRc2Migrator.remapBuiltInId("default_fuel_theme_rc_ai"));
    assertEquals("custom-layout-uuid", LegacyRc2Migrator.remapBuiltInId("custom-layout-uuid"));

    String json =
        "{\"entity_id\":\"race-1\",\"layout_id\":\"default_ui_layout_rc_ai\","
            + "\"theme_id\":\"default_classic_rc_ai\"}";
    String remapped = LegacyRc2Migrator.remapJsonBuiltInIds(json);
    assertTrue(remapped.contains(CustomUI.DEFAULT_UI_ID));
    assertTrue(remapped.contains(RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID));
    assertFalse(remapped.contains("_rc_ai"));

    assertNull(LegacyRc2Migrator.remapJsonBuiltInIds(null));
    assertEquals("", LegacyRc2Migrator.remapJsonBuiltInIds(""));
    assertEquals(
        "{\"name\":\"custom\"}", LegacyRc2Migrator.remapJsonBuiltInIds("{\"name\":\"custom\"}"));
  }

  @Test
  public void testMigrateDataDirectoryIfNeeded_MovesLegacyContentsWhenTargetEmpty()
      throws Exception {
    Path legacyDir = tempDir.resolve("Race Coordinator AI");
    Path targetDir = tempDir.resolve("Race Coordinator 2");
    Files.createDirectories(legacyDir.resolve("RaceCoordinator_AI_DB"));
    Files.write(
        legacyDir.resolve("server_config.json"),
        "{\"lastActiveDatabase\":\"RaceCoordinator_AI_DB\"}".getBytes(StandardCharsets.UTF_8));
    Files.write(
        legacyDir.resolve("RaceCoordinator_AI_DB").resolve("database.db"),
        "sqlite-bytes".getBytes(StandardCharsets.UTF_8));

    assertTrue(LegacyRc2Migrator.migrateDataDirectoryIfNeeded(legacyDir, targetDir));
    assertTrue(Files.exists(targetDir.resolve("server_config.json")));
    assertTrue(Files.exists(targetDir.resolve("RaceCoordinator_AI_DB").resolve("database.db")));

    // Second run is a no-op because target already has data
    assertFalse(LegacyRc2Migrator.migrateDataDirectoryIfNeeded(legacyDir, targetDir));
  }

  @Test
  public void testMigrateDataDirectoryIfNeeded_SkipsWhenTargetAlreadyHasDatabase()
      throws Exception {
    Path legacyDir = tempDir.resolve("Race Coordinator AI");
    Path targetDir = tempDir.resolve("Race Coordinator 2");
    Files.createDirectories(legacyDir.resolve("RaceCoordinator_AI_DB"));
    Files.createDirectories(targetDir.resolve("CustomClub"));
    Files.write(
        targetDir.resolve("CustomClub").resolve("database.db"),
        "existing".getBytes(StandardCharsets.UTF_8));

    assertFalse(LegacyRc2Migrator.migrateDataDirectoryIfNeeded(legacyDir, targetDir));
    assertTrue(Files.exists(legacyDir.resolve("RaceCoordinator_AI_DB")));
  }

  @Test
  public void testMigrateDatabaseNameIfNeeded_RenamesDefaultDbAndUpdatesConfig() throws Exception {
    Path appData = tempDir.resolve("app_data");
    Path legacyDb = appData.resolve("RaceCoordinator_AI_DB");
    Files.createDirectories(legacyDb);
    Files.write(legacyDb.resolve("database.db"), "db-content".getBytes(StandardCharsets.UTF_8));

    System.setProperty("app.data.dir", appData.toString());
    ServerConfigService configService = new ServerConfigService();
    configService.setLastActiveDatabase("RaceCoordinator_AI_DB");

    assertTrue(LegacyRc2Migrator.migrateDatabaseNameIfNeeded(appData.toString(), configService));
    assertTrue(
        Files.exists(appData.resolve(DatabaseContext.DEFAULT_DB_NAME).resolve("database.db")));
    assertFalse(Files.exists(legacyDb));
    assertEquals(DatabaseContext.DEFAULT_DB_NAME, configService.getLastActiveDatabase());

    // Already migrated -> returns false
    assertFalse(LegacyRc2Migrator.migrateDatabaseNameIfNeeded(appData.toString(), configService));
  }

  @Test
  public void testMigrateBuiltInIds_RemapsTablesAndDeletedDefaultsOnce() throws Exception {
    Path dbDir = tempDir.resolve("club");
    Files.createDirectories(dbDir);
    String url = "jdbc:sqlite:" + dbDir.resolve("database.db").toAbsolutePath();
    try (Connection conn = DriverManager.getConnection(url)) {
      putRawRow(
          conn,
          "custom_uis",
          "default_ui_layout_rc_ai",
          "{\"entity_id\":\"default_ui_layout_rc_ai\",\"is_default\":true,\"name\":\"RC AI\"}");
      putRawRow(
          conn,
          "themes",
          "practice_theme_rc_ai",
          "{\"entity_id\":\"practice_theme_rc_ai\",\"is_default\":true}");
      String raceUuid = "11111111-1111-4111-8111-111111111111";
      putRawRow(
          conn,
          "races",
          raceUuid,
          "{\"entity_id\":\""
              + raceUuid
              + "\",\"layout_id\":\"default_ui_layout_rc_ai\",\"theme_id\":\"practice_theme_rc_ai\"}");
      putRawRow(conn, "system_info", "deleted_default:custom_ui:default_fuel_ui_layout_rc_ai", "1");
    }

    // Opening DatabaseContext runs GlobalIds.migrate -> LegacyRc2Migrator.migrateBuiltInIds
    db = new DatabaseContext("club", null, tempDir.toAbsolutePath() + File.separator);
    assertEquals("1", db.getSystemInfo(LegacyRc2Migrator.MIGRATED_KEY));

    assertNull(getRawRowJson(db, "custom_uis", "default_ui_layout_rc_ai"));
    String newUiJson = getRawRowJson(db, "custom_uis", CustomUI.DEFAULT_UI_ID);
    assertTrue(newUiJson.contains(CustomUI.DEFAULT_UI_ID));
    assertFalse(newUiJson.contains("_rc_ai"));

    assertNull(getRawRowJson(db, "themes", "practice_theme_rc_ai"));
    String newThemeJson = getRawRowJson(db, "themes", RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID);
    assertTrue(newThemeJson.contains(RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID));

    String raceJson = getRawRowJson(db, "races", "11111111-1111-4111-8111-111111111111");
    assertTrue(raceJson.contains("\"layout_id\":\"" + CustomUI.DEFAULT_UI_ID + "\""));
    assertTrue(
        raceJson.contains("\"theme_id\":\"" + RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID + "\""));

    assertFalse(db.isDefaultArtifactDeleted("custom_ui", "default_fuel_ui_layout_rc_ai"));
    assertTrue(db.isDefaultArtifactDeleted("custom_ui", CustomUI.FUEL_UI_ID));

    // Second pass is idempotent and returns 0
    assertEquals(0, LegacyRc2Migrator.migrateBuiltInIds(db));

    // Clearing the marker and re-inserting legacy rows exercises direct return count
    try (PreparedStatement del =
        db.getConnection().prepareStatement("DELETE FROM system_info WHERE entity_id = ?")) {
      del.setString(1, LegacyRc2Migrator.MIGRATED_KEY);
      del.executeUpdate();
    }
    putRawRow(
        db.getConnection(),
        "custom_uis",
        "fuel_legacy_row",
        "{\"entity_id\":\"fuel_legacy_row\",\"layout_id\":\"default_fuel_ui_layout_rc_ai\"}");
    assertEquals(1, LegacyRc2Migrator.migrateBuiltInIds(db));
    assertTrue(getRawRowJson(db, "custom_uis", "fuel_legacy_row").contains(CustomUI.FUEL_UI_ID));
  }
}
