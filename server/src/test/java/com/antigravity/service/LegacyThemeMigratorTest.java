package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Race;
import com.antigravity.models.RaceMediaDefaults;
import com.antigravity.repository.SqliteRepository;
import java.io.File;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class LegacyThemeMigratorTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext db;

  @Before
  public void setUp() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    db = new DatabaseContext("test_db", null, rootDir);
  }

  @After
  public void tearDown() throws Exception {
    if (db != null && db.getConnection() != null) {
      db.getConnection().close();
    }
  }

  private void insertRaw(String table, String entityId, String json) throws Exception {
    db.ensureTable(table);
    try (PreparedStatement ps =
        db.getConnection()
            .prepareStatement(
                "INSERT INTO " + table + " (entity_id, sequence_id, json_data) VALUES (?, 1, ?)")) {
      ps.setString(1, entityId);
      ps.setString(2, json);
      ps.executeUpdate();
    }
  }

  private boolean tableExists(String table) throws Exception {
    try (Statement st = db.getConnection().createStatement();
        ResultSet rs =
            st.executeQuery(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + table + "'")) {
      return rs.next();
    }
  }

  @Test
  public void testMigrate_MovesSlotsAudioAndOverrides_ClonesOnConflict_AndDropsThemesTable()
      throws Exception {
    SqliteRepository<CustomUI> uiRepo = new SqliteRepository<>(db, "custom_uis", CustomUI.class);
    uiRepo.save(
        new CustomUI(
            CustomUI.DEFAULT_UI_NAME,
            true,
            "{\"widgets\":[{\"widgetType\":\"menu-bar\",\"customSettings\":{\"windowsMenuItems\":[{\"id\":\"win-1\",\"label\":\"Extra\",\"kind\":\"theme\",\"themeId\":\"t-menu\",\"targetType\":\"tab\"}]}}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DEFAULT_UI_ID,
            null));
    uiRepo.save(
        new CustomUI(
            CustomUI.DRIVER_STATION_UI_NAME,
            true,
            "{}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DRIVER_STATION_UI_ID,
            null));

    insertRaw(
        "themes",
        RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID,
        "{\"entity_id\":\""
            + RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID
            + "\",\"is_default\":true,\"name\":\"Classic\",\"uiId\":\""
            + CustomUI.DEFAULT_UI_ID
            + "\",\"driver_station_theme_id\":\"t-ds\",\"slots\":{\"flag.racing\":\"custom_green_flag\"},\"audio_slots\":{\"audio.countdown\":{\"type\":\"preset\",\"url\":\"custom_cd\"},\"audio.drift_lap\":{\"type\":\"tts\",\"text\":\"drift\"}},\"driver_audio_overrides\":{\"lap\":{\"type\":\"preset\",\"url\":\"beep_override\"}}}");

    insertRaw(
        "themes",
        "t-alt",
        "{\"entity_id\":\"t-alt\",\"is_default\":false,\"name\":\"TTS Lap Theme\",\"uiId\":\""
            + CustomUI.DEFAULT_UI_ID
            + "\",\"slots\":{\"flag.racing\":\"alt_flag\"},\"audio_slots\":{},\"driver_audio_overrides\":{\"lap\":{\"type\":\"tts\",\"text\":\"{driver} {lap_time}\"}}}");

    insertRaw(
        "themes",
        "t-ds",
        "{\"entity_id\":\"t-ds\",\"is_default\":false,\"name\":\"DS Theme\",\"uiId\":\""
            + CustomUI.DRIVER_STATION_UI_ID
            + "\",\"driver_audio_overrides\":{\"best_lap\":{\"type\":\"tts\",\"text\":\"Best lap!\"}}}");

    insertRaw(
        "themes",
        "t-menu",
        "{\"entity_id\":\"t-menu\",\"is_default\":false,\"name\":\"Menu Theme\",\"uiId\":\""
            + CustomUI.DEFAULT_UI_ID
            + "\",\"driver_audio_overrides\":{\"penalty\":{\"type\":\"preset\",\"url\":\"pen_snd\"}}}");

    insertRaw(
        "races",
        "r-classic",
        "{\"entity_id\":\"r-classic\",\"name\":\"Classic Race\",\"theme_id\":\""
            + RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID
            + "\"}");
    insertRaw(
        "races", "r-alt", "{\"entity_id\":\"r-alt\",\"name\":\"Alt Race\",\"theme_id\":\"t-alt\"}");

    AudioConfig drift = LegacyThemeMigrator.migrate(db);

    assertNotNull(drift);
    assertEquals("drift", drift.getText());
    assertFalse("themes table should be dropped", tableExists("themes"));

    SqliteRepository<Race> raceRepo = new SqliteRepository<>(db, "races", Race.class);
    Race classicRace = raceRepo.findByEntityId("r-classic");
    assertEquals(CustomUI.DEFAULT_UI_ID, classicRace.getLayoutId());
    assertEquals("custom_green_flag", classicRace.getSlots().get("flag.racing"));
    assertEquals("custom_cd", classicRace.getAudioSlots().get("audio.countdown").getUrl());

    // First layout kept DEFAULT_UI_ID and got t-classic's driver audio override
    CustomUI defaultUi = uiRepo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertEquals("beep_override", defaultUi.getDriverAudioOverrides().get("lap").getUrl());
    // Menu bar theme item migrated to layout item pointing to cloned/reconciled layout
    assertTrue(defaultUi.getLayoutJson().contains("\"kind\":\"layout\""));
    assertFalse(defaultUi.getLayoutJson().contains("\"themeId\":\"t-menu\""));

    // Conflicting driver audio override from t-alt cloned DEFAULT_UI_ID for r-alt
    Race altRace = raceRepo.findByEntityId("r-alt");
    assertNotEquals(CustomUI.DEFAULT_UI_ID, altRace.getLayoutId());
    assertEquals("alt_flag", altRace.getSlots().get("flag.racing"));
    CustomUI clonedAltUi = uiRepo.findByEntityId(altRace.getLayoutId());
    assertNotNull(clonedAltUi);
    assertEquals("{driver} {lap_time}", clonedAltUi.getDriverAudioOverrides().get("lap").getText());

    // Driver station theme overrides migrated onto driver_station_ui_layout_rc_ai
    CustomUI dsUi = uiRepo.findByEntityId(CustomUI.DRIVER_STATION_UI_ID);
    assertNotNull(dsUi);
    assertEquals("Best lap!", dsUi.getDriverAudioOverrides().get("best_lap").getText());
    assertNull(dsUi.getDriverAudioOverrides().get("lap"));

    // Idempotent second pass
    List<CustomUI> beforeSecondPass = uiRepo.findAll();
    AudioConfig secondDrift = LegacyThemeMigrator.migrate(db);
    assertNull(secondDrift);
    assertEquals(beforeSecondPass.size(), uiRepo.findAll().size());
  }
}
