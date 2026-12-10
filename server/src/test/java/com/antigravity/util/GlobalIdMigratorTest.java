package com.antigravity.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Driver;
import com.antigravity.models.Race;
import com.antigravity.models.Team;
import com.antigravity.models.Theme;
import com.antigravity.models.Track;
import com.antigravity.repository.SqliteRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.Arrays;
import java.util.Collections;
import java.util.UUID;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class GlobalIdMigratorTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private Path tempDir;
  private DatabaseContext db;
  private SqliteRepository<Driver> drivers;

  @Before
  public void setUp() throws Exception {
    tempDir = Files.createTempDirectory("global_id_migrator_");
    db = new DatabaseContext("club", null, tempDir.toAbsolutePath() + File.separator);
    drivers = new SqliteRepository<>(db, "drivers", Driver.class);
  }

  @After
  public void tearDown() throws Exception {
    if (db != null && db.getConnection() != null) {
      db.getConnection().close();
    }
  }

  private void putRawRow(String table, String entityId, String json) throws Exception {
    db.ensureTable(table);
    try (PreparedStatement ps =
        db.getConnection()
            .prepareStatement(
                "INSERT INTO "
                    + table
                    + " (entity_id, sequence_id, json_data) VALUES (?, NULL, ?)")) {
      ps.setString(1, entityId);
      ps.setString(2, json);
      ps.executeUpdate();
    }
  }

  @Test
  public void builtInDefaultsKeepTheirIdsWhileAllUserObjectsMigrateToUuids() throws Exception {
    // User-created objects across the remaining collections
    putRawRow(
        "themes",
        Theme.DEFAULT_THEME_ID,
        "{\"entity_id\":\""
            + Theme.DEFAULT_THEME_ID
            + "\",\"is_default\":true,\"name\":\"RC AI\",\"uiId\":\""
            + CustomUI.DEFAULT_UI_ID
            + "\",\"slots\":{\"gauge.fuel\":\"default_fuel_gauge\"},\"audio_slots\":{\"audio.countdown\":{\"type\":\"audio_set\",\"url\":\"default_countdown\"}}}");
    putRawRow(
        "themes",
        "2",
        "{\"entity_id\":\"2\",\"is_default\":true,\"name\":\"Fuel Theme\",\"uiId\":\"2\"}");
    putRawRow(
        "themes",
        "custom-theme-1",
        "{\"entity_id\":\"custom-theme-1\",\"is_default\":false,\"name\":\"Dark\",\"uiId\":\"ui-1\",\"driver_station_theme_id\":\"custom-theme-1\",\"driver_view_theme_id\":\""
            + Theme.DRIVER_STATION_THEME_ID
            + "\",\"companion_theme_ids\":[\"custom-theme-1\",\""
            + Theme.DEFAULT_THEME_ID
            + "\"],\"slots\":{\"flag.green\":\"asset-1\"},\"audio_slots\":{\"audio.beep\":{\"type\":\"preset\",\"url\":\"asset-1\"}}}");
    putRawRow(
        "custom_uis",
        CustomUI.DEFAULT_UI_ID,
        "{\"entity_id\":\""
            + CustomUI.DEFAULT_UI_ID
            + "\",\"is_default\":true,\"name\":\"RC AI\"}");
    putRawRow("custom_uis", "2", "{\"entity_id\":\"2\",\"is_default\":true,\"name\":\"Fuel UI\"}");
    putRawRow(
        "custom_uis", "ui-1", "{\"entity_id\":\"ui-1\",\"is_default\":false,\"name\":\"My UI\"}");
    putRawRow("driver_labels", "lbl-1", "{\"entity_id\":\"lbl-1\",\"name\":\"Pro\"}");
    putRawRow("car_fields", "cf-1", "{\"entity_id\":\"cf-1\",\"name\":\"Scale\"}");
    putRawRow(
        "assets",
        "default_countdown",
        "{\"entity_id\":\"default_countdown\",\"_id\":\"default_countdown\",\"name\":\"Countdown\",\"is_default\":true}");
    putRawRow(
        "assets",
        "asset-1",
        "{\"entity_id\":\"asset-1\",\"_id\":\"asset-1\",\"name\":\"Custom Sound\",\"url\":\"/assets/asset-1_s.wav\"}");
    putRawRow(
        "tracks",
        "tr-1",
        "{\"@id\":1,\"entity_id\":\"tr-1\",\"name\":\"Oval\",\"lanes\":[{\"@id\":2,\"entity_id\":\"1\",\"background_color\":\"#fff\",\"foreground_color\":\"#000\",\"length\":100}]}");
    putRawRow(
        "drivers", "d-1", "{\"entity_id\":\"d-1\",\"name\":\"Dave\",\"labelIds\":[\"lbl-1\"]}");
    putRawRow(
        "cars",
        "c-1",
        "{\"entity_id\":\"c-1\",\"name\":\"Porsche\",\"customValues\":[{\"fieldId\":\"cf-1\",\"value\":\"1/32\"}]}");
    putRawRow(
        "races",
        "r-1",
        "{\"entity_id\":\"r-1\",\"name\":\"Club Night\",\"track_entity_id\":\"tr-1\",\"theme_id\":\"custom-theme-1\",\"custom_rotation_asset_id\":\"asset-1\"}");
    putRawRow(
        "races",
        "r-2",
        "{\"entity_id\":\"r-2\",\"name\":\"Default Night\",\"track_entity_id\":\"tr-1\",\"theme_id\":\""
            + Theme.DEFAULT_THEME_ID
            + "\"}");
    putRawRow("seasons", "s-1", "{\"entity_id\":\"s-1\",\"name\":\"Summer Series\",\"races\":[]}");
    putRawRow(
        "elo_settings",
        "default",
        "{\"_id\":\"default\",\"entity_id\":\"default\",\"race_reset_at\":{\"r-1\":1000,\"demo:r-1\":2000},\"season_reset_at\":{\"s-1\":3000}}");

    int changed = GlobalIdMigrator.migrate(db);
    assertTrue(changed >= 10);
    assertEquals(0, GlobalIdMigrator.migrate(db));

    SqliteRepository<Theme> themes = new SqliteRepository<>(db, "themes", Theme.class);
    SqliteRepository<CustomUI> uis = new SqliteRepository<>(db, "custom_uis", CustomUI.class);
    String expectedThemeUuid = GlobalIds.derivedUid(db, "themes", "custom-theme-1");
    String expectedUiUuid = GlobalIds.derivedUid(db, "custom_uis", "ui-1");
    String expectedLabelUuid = GlobalIds.derivedUid(db, "driver_labels", "lbl-1");
    String expectedFieldUuid = GlobalIds.derivedUid(db, "car_fields", "cf-1");
    String expectedAssetUuid = GlobalIds.derivedUid(db, "assets", "asset-1");
    String expectedTrackUuid = GlobalIds.derivedUid(db, "tracks", "tr-1");
    String expectedRace1Uuid = GlobalIds.derivedUid(db, "races", "r-1");
    String expectedRace2Uuid = GlobalIds.derivedUid(db, "races", "r-2");

    // Built-in defaults and legacy Fuel upgrades keep/get their canonical IDs
    assertNotNull(themes.findByEntityId(Theme.DEFAULT_THEME_ID));
    assertNotNull(themes.findByEntityId(Theme.FUEL_THEME_ID));
    assertNotNull(uis.findByEntityId(CustomUI.DEFAULT_UI_ID));
    assertNotNull(uis.findByEntityId(CustomUI.FUEL_UI_ID));
    assertNotNull(
        new SqliteRepository<>(db, "assets", Object.class).findByEntityId("default_countdown"));

    // User-created theme, UI, label, car field, asset, and lane IDs are now UUIDs
    Theme dark = themes.findByEntityId(expectedThemeUuid);
    assertNotNull(dark);
    assertEquals(expectedUiUuid, dark.getUiId());
    assertEquals(expectedThemeUuid, dark.getDriverStationThemeId());
    assertEquals(Theme.DRIVER_STATION_THEME_ID, dark.getDriverViewThemeId());
    assertEquals(
        Arrays.asList(expectedThemeUuid, Theme.DEFAULT_THEME_ID), dark.getCompanionThemeIds());
    assertEquals(expectedAssetUuid, dark.getSlots().get("flag.green"));
    assertEquals(expectedAssetUuid, dark.getAudioSlots().get("audio.beep").getUrl());

    assertNotNull(uis.findByEntityId(expectedUiUuid));
    assertNotNull(
        new SqliteRepository<>(db, "driver_labels", Object.class)
            .findByEntityId(expectedLabelUuid));
    assertNotNull(
        new SqliteRepository<>(db, "car_fields", Object.class).findByEntityId(expectedFieldUuid));
    JsonNode assetNode =
        MAPPER.readTree(
            new SqliteRepository<>(db, "assets", Object.class)
                .findRawJsonByEntityId(expectedAssetUuid));
    assertEquals(expectedAssetUuid, assetNode.path("entity_id").asText());
    assertEquals("/assets/asset-1_s.wav", assetNode.path("url").asText());

    Track track =
        new SqliteRepository<>(db, "tracks", Track.class).findByEntityId(expectedTrackUuid);
    assertEquals(1, track.getLanes().size());
    assertTrue(GlobalIds.isValid(track.getLanes().get(0).getEntityId()));

    Driver driver = drivers.findByEntityId(GlobalIds.derivedUid(db, "drivers", "d-1"));
    assertEquals(Collections.singletonList(expectedLabelUuid), driver.getLabelIds());

    JsonNode carNode =
        MAPPER.readTree(
            new SqliteRepository<>(db, "cars", Object.class)
                .findRawJsonByEntityId(GlobalIds.derivedUid(db, "cars", "c-1")));
    assertEquals(expectedFieldUuid, carNode.path("customValues").get(0).path("fieldId").asText());

    SqliteRepository<Race> raceRepo = new SqliteRepository<>(db, "races", Race.class);
    assertEquals(expectedThemeUuid, raceRepo.findByEntityId(expectedRace1Uuid).getThemeId());
    assertEquals(
        expectedAssetUuid, raceRepo.findByEntityId(expectedRace1Uuid).getCustomRotationAssetId());
    assertEquals(Theme.DEFAULT_THEME_ID, raceRepo.findByEntityId(expectedRace2Uuid).getThemeId());

    String expectedSeasonUuid = GlobalIds.derivedUid(db, "seasons", "s-1");
    JsonNode eloSettingsNode =
        MAPPER.readTree(
            new SqliteRepository<>(db, "elo_settings", Object.class)
                .findRawJsonByEntityId("default"));
    assertEquals(1000L, eloSettingsNode.path("race_reset_at").path(expectedRace1Uuid).asLong());
    assertEquals(
        2000L, eloSettingsNode.path("race_reset_at").path("demo:" + expectedRace1Uuid).asLong());
    assertEquals(3000L, eloSettingsNode.path("season_reset_at").path(expectedSeasonUuid).asLong());

    // Renew gives user objects fresh UUIDs while preserving built-in IDs
    GlobalIdMigrator.renew(db);
    assertNotNull(themes.findByEntityId(Theme.DEFAULT_THEME_ID));
    assertNotNull(uis.findByEntityId(CustomUI.DEFAULT_UI_ID));
    assertNull(themes.findByEntityId(expectedThemeUuid));
    assertNull(uis.findByEntityId(expectedUiUuid));
  }

  @Test
  public void migrateGivesOldRowsTheirFixedUuidEntityIdAndRewritesReferences() throws Exception {
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    putRawRow("tracks", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Oval\"}");
    putRawRow(
        "teams", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Red\",\"driverIds\":[\"1\"]}");
    putRawRow(
        "races",
        "1",
        "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Club Night\",\"track_entity_id\":\"1\"}");
    putRawRow(
        "events",
        "1",
        "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Series\",\"races\":[{\"race_id\":\"1\",\"max_drivers\":8}]}");
    putRawRow(
        "seasons",
        "1",
        "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Winter\",\"races\":[{\"race_id\":\"1\",\"history_record_id\":\"old-rh-1\",\"driver_results\":[{\"driver_id\":\"1\"}]}]}");
    putRawRow(
        "race_history",
        "old-rh-1",
        "{\"_id\":\"old-rh-1\",\"original_entity_id\":\"1\",\"season_entity_id\":\"1\",\"event_id\":\"1\",\"model\":{\"entity_id\":\"1\",\"track_entity_id\":\"1\"},\"track\":{\"entity_id\":\"1\"},\"drivers\":[{\"driver\":{\"entity_id\":\"1\"}},{\"driver\":{\"entity_id\":\"9\"}},{\"driver\":{\"entity_id\":\"EMPTY_LANE\"}}],\"heats\":[{\"drivers\":[{\"laps\":[{\"driverId\":\"1\"}]}]}]}");
    putRawRow(
        "global_statistics", "1", "{\"_id\":\"1\",\"race_entity_id\":\"1\",\"total_races\":1}");
    putRawRow(
        "driver_statistics", "1_1", "{\"_id\":\"1_1\",\"driver_id\":\"1\",\"race_id\":\"1\"}");
    putRawRow(
        "driver_track_stats", "1_1", "{\"_id\":\"1_1\",\"driver_id\":\"1\",\"track_id\":\"1\"}");
    db.ensureRaceRecordsTable("race_records");
    try (PreparedStatement ps =
        db.getConnection()
            .prepareStatement("INSERT INTO race_records (race_id, records_blob) VALUES ('1', ?)")) {
      ps.setBytes(1, new byte[] {1, 2, 3});
      ps.executeUpdate();
    }
    putRawRow("cars", "1", "{broken json");

    int changed = GlobalIdMigrator.migrate(db);
    assertEquals(7, changed);
    assertEquals(0, GlobalIdMigrator.migrate(db));

    String driverUuid = GlobalIds.derivedUid(db, "drivers", "1");
    String trackUuid = GlobalIds.derivedUid(db, "tracks", "1");
    String teamUuid = GlobalIds.derivedUid(db, "teams", "1");
    String raceUuid = GlobalIds.derivedUid(db, "races", "1");
    String eventUuid = GlobalIds.derivedUid(db, "events", "1");
    String seasonUuid = GlobalIds.derivedUid(db, "seasons", "1");
    String rhUuid = GlobalIds.derivedUid(db, "race_history", "old-rh-1");

    assertNotEquals(driverUuid, trackUuid);
    assertNull(drivers.findByEntityId("1"));
    assertEquals(driverUuid, drivers.findByEntityId(driverUuid).getEntityId());
    assertTrue(
        MAPPER.readTree(drivers.findRawJsonByEntityId(driverUuid)).path("uid").isMissingNode());

    Team team = new SqliteRepository<>(db, "teams", Team.class).findByEntityId(teamUuid);
    assertEquals(Collections.singletonList(driverUuid), team.getDriverIds());

    Race race = new SqliteRepository<>(db, "races", Race.class).findByEntityId(raceUuid);
    assertEquals(trackUuid, race.getTrackEntityId());

    JsonNode eventNode =
        MAPPER.readTree(
            new SqliteRepository<>(db, "events", Object.class).findRawJsonByEntityId(eventUuid));
    assertEquals(raceUuid, eventNode.path("races").get(0).path("race_id").asText());

    JsonNode seasonNode =
        MAPPER.readTree(
            new SqliteRepository<>(db, "seasons", Object.class).findRawJsonByEntityId(seasonUuid));
    assertEquals(rhUuid, seasonNode.path("races").get(0).path("history_record_id").asText());
    assertEquals(
        driverUuid,
        seasonNode.path("races").get(0).path("driver_results").get(0).path("driver_id").asText());

    JsonNode rh =
        MAPPER.readTree(
            new SqliteRepository<>(db, "race_history", Object.class).findRawJsonByEntityId(rhUuid));
    assertEquals(raceUuid, rh.path("original_entity_id").asText());
    assertEquals(seasonUuid, rh.path("season_entity_id").asText());
    assertEquals(eventUuid, rh.path("event_id").asText());
    assertEquals(raceUuid, rh.path("model").path("entity_id").asText());
    assertEquals(trackUuid, rh.path("model").path("track_entity_id").asText());
    assertEquals(trackUuid, rh.path("track").path("entity_id").asText());
    assertEquals(driverUuid, rh.path("drivers").get(0).path("driver").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "drivers", "9"),
        rh.path("drivers").get(1).path("driver").path("entity_id").asText());
    assertEquals("EMPTY_LANE", rh.path("drivers").get(2).path("driver").path("entity_id").asText());
    assertEquals(
        driverUuid,
        rh.path("heats")
            .get(0)
            .path("drivers")
            .get(0)
            .path("laps")
            .get(0)
            .path("driverId")
            .asText());

    JsonNode gs =
        MAPPER.readTree(
            new SqliteRepository<>(db, "global_statistics", Object.class)
                .findRawJsonByEntityId(raceUuid));
    assertEquals(raceUuid, gs.path("race_entity_id").asText());

    JsonNode ds =
        MAPPER.readTree(
            new SqliteRepository<>(db, "driver_statistics", Object.class)
                .findRawJsonByEntityId(driverUuid + "_" + raceUuid));
    assertEquals(driverUuid, ds.path("driver_id").asText());
    assertEquals(raceUuid, ds.path("race_id").asText());

    JsonNode dts =
        MAPPER.readTree(
            new SqliteRepository<>(db, "driver_track_stats", Object.class)
                .findRawJsonByEntityId(driverUuid + "_" + trackUuid));
    assertEquals(driverUuid, dts.path("driver_id").asText());
    assertEquals(trackUuid, dts.path("track_id").asText());

    try (PreparedStatement ps =
            db.getConnection().prepareStatement("SELECT race_id FROM race_records");
        ResultSet rs = ps.executeQuery()) {
      assertTrue(rs.next());
      assertEquals(raceUuid, rs.getString("race_id"));
    }
  }

  @Test
  public void migratePromotesExistingUidFieldToEntityId() throws Exception {
    String existingUid = UUID.randomUUID().toString();
    putRawRow(
        "drivers",
        "1",
        "{\"@id\":1,\"_id\":\"1\",\"entity_id\":\"1\",\"uid\":\""
            + existingUid.toUpperCase()
            + "\",\"name\":\"Dave\"}");

    GlobalIdMigrator.migrate(db);

    assertNull(drivers.findByEntityId("1"));
    Driver migrated = drivers.findByEntityId(existingUid);
    assertEquals(existingUid, migrated.getEntityId());
    assertEquals("Dave", migrated.getName());
    assertTrue(
        MAPPER.readTree(drivers.findRawJsonByEntityId(existingUid)).path("uid").isMissingNode());
  }

  @Test
  public void renewGivesEveryRowANewIdAndUpdatesReferences() throws Exception {
    String d1 = GlobalIds.newUid();
    String t1 = GlobalIds.newUid();
    String tr1 = GlobalIds.newUid();
    String r1 = GlobalIds.newUid();
    drivers.save(new Driver("Dave", "Dave", d1, null));
    new SqliteRepository<>(db, "teams", Team.class)
        .save(new Team("Red", null, Collections.singletonList(d1), t1, null));
    new SqliteRepository<>(db, "tracks", Track.class)
        .save(new Track.Builder().name("Oval").entityId(tr1).build());
    new SqliteRepository<>(db, "races", Race.class)
        .save(new Race.Builder().withEntityId(r1).withName("Race").withTrackEntityId(tr1).build());
    String dbBefore = GlobalIds.databaseUid(db);

    assertEquals(4, GlobalIdMigrator.renew(db));

    assertNotEquals(dbBefore, GlobalIds.databaseUid(db));
    assertNull(drivers.findByEntityId(d1));
    String newDriverId = drivers.findAll().get(0).getEntityId();
    String newTrackId =
        new SqliteRepository<>(db, "tracks", Track.class).findAll().get(0).getEntityId();
    Team renewedTeam = new SqliteRepository<>(db, "teams", Team.class).findAll().get(0);
    Race renewedRace = new SqliteRepository<>(db, "races", Race.class).findAll().get(0);
    assertTrue(GlobalIds.isValid(newDriverId));
    assertNotEquals(d1, newDriverId);
    assertEquals(Collections.singletonList(newDriverId), renewedTeam.getDriverIds());
    assertEquals(newTrackId, renewedRace.getTrackEntityId());
  }

  @Test
  public void migrateCreatesPreMigrationBackupOnlyWhenChangesNeededAndPreservesOriginal()
      throws Exception {
    Path backupPath = tempDir.resolve("club").resolve("database.db.pre_global_id.bak");
    assertFalse("empty database should not create a backup", Files.exists(backupPath));

    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    assertTrue(GlobalIdMigrator.migrate(db) > 0);
    assertTrue("backup file should be created before migration", Files.exists(backupPath));

    try (Connection bakConn =
            DriverManager.getConnection("jdbc:sqlite:" + backupPath.toAbsolutePath());
        PreparedStatement ps =
            bakConn.prepareStatement("SELECT entity_id FROM drivers WHERE entity_id = '1'");
        ResultSet rs = ps.executeQuery()) {
      assertTrue("backup should contain original pre-migration row", rs.next());
    }

    long originalSize = Files.size(backupPath);
    putRawRow("drivers", "2", "{\"@id\":2,\"entity_id\":\"2\",\"name\":\"Second\"}");
    assertTrue(GlobalIdMigrator.migrate(db) > 0);
    assertEquals(
        "existing pre-migration backup must not be overwritten",
        originalSize,
        Files.size(backupPath));
  }

  @Test
  public void failedMigrationRollsBackAndDoesNotMarkMigrated() throws Exception {
    db.setSystemInfo(GlobalIds.MIGRATED_KEY, "0");
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    putRawRow(
        "elo_settings",
        "default",
        "{\"_id\":\"default\",\"entity_id\":\"default\",\"race_reset_at\":{\"1\":1000}}");
    try (Statement stmt = db.getConnection().createStatement()) {
      stmt.execute(
          "CREATE TRIGGER fail_elo_insert BEFORE INSERT ON elo_settings "
              + "BEGIN SELECT RAISE(ABORT, 'simulated mid-transaction failure'); END");
    }

    assertEquals(0, GlobalIdMigrator.migrate(db));
    assertNotEquals("1", db.getSystemInfo(GlobalIds.MIGRATED_KEY));
    assertNotNull("primary table update must have rolled back", drivers.findByEntityId("1"));
    assertNull(
        "rolled-back uuid must not exist",
        drivers.findByEntityId(GlobalIds.derivedUid(db, "drivers", "1")));

    try (Statement stmt = db.getConnection().createStatement()) {
      stmt.execute("DROP TRIGGER fail_elo_insert");
    }
    assertEquals(1, GlobalIdMigrator.migrate(db));
    assertEquals("1", db.getSystemInfo(GlobalIds.MIGRATED_KEY));
    assertNull(drivers.findByEntityId("1"));
    assertNotNull(drivers.findByEntityId(GlobalIds.derivedUid(db, "drivers", "1")));
  }

  @Test
  public void roundTripToLegacyVersionMigratesBothLiveAndDeletedLegacyObjects() throws Exception {
    String existingDriverUuid = GlobalIds.newUid();
    String existingRaceUuid = GlobalIds.newUid();
    drivers.save(new Driver("Existing", "Existing", existingDriverUuid, null));
    new SqliteRepository<>(db, "races", Race.class)
        .save(new Race.Builder().withEntityId(existingRaceUuid).withName("Old Race").build());
    assertEquals(0, GlobalIdMigrator.migrate(db));
    assertEquals("1", db.getSystemInfo(GlobalIds.MIGRATED_KEY));

    // Simulate downgrading to 1.1.0: create sequential driver "7" and race "7", run a race,
    // and then delete race "7" before returning to 1.2.0.
    putRawRow("drivers", "7", "{\"entity_id\":\"7\",\"name\":\"Legacy New\"}");
    String rhUuid = GlobalIds.newUid();
    putRawRow(
        "race_history",
        rhUuid,
        "{\"_id\":\""
            + rhUuid
            + "\",\"original_entity_id\":\"7\",\"model\":{\"entity_id\":\"7\"},"
            + "\"driver_results\":[{\"driver_id\":\"7\"},{\"driver_id\":\""
            + existingDriverUuid
            + "\"}]}");
    putRawRow(
        "global_statistics", "7", "{\"_id\":\"7\",\"race_entity_id\":\"7\",\"total_races\":1}");
    putRawRow(
        "driver_statistics", "7_7", "{\"_id\":\"7_7\",\"driver_id\":\"7\",\"race_id\":\"7\"}");
    db.ensureRaceRecordsTable("race_records");
    try (PreparedStatement ps =
        db.getConnection()
            .prepareStatement("INSERT INTO race_records (race_id, records_blob) VALUES ('7', ?)")) {
      ps.setBytes(1, new byte[] {9, 8});
      ps.executeUpdate();
    }

    // Returning to 1.2.0 migrates live "7" AND deleted race "7" references while keeping old UUIDs.
    assertEquals(2, GlobalIdMigrator.migrate(db));
    String expectedDriver7Uuid = GlobalIds.derivedUid(db, "drivers", "7");
    String expectedRace7Uuid = GlobalIds.derivedUid(db, "races", "7");

    assertNotNull(drivers.findByEntityId(existingDriverUuid));
    assertNotNull(drivers.findByEntityId(expectedDriver7Uuid));
    assertNull(drivers.findByEntityId("7"));

    JsonNode rh =
        MAPPER.readTree(
            new SqliteRepository<>(db, "race_history", Object.class).findRawJsonByEntityId(rhUuid));
    assertEquals(expectedRace7Uuid, rh.path("original_entity_id").asText());
    assertEquals(expectedRace7Uuid, rh.path("model").path("entity_id").asText());
    assertEquals(expectedDriver7Uuid, rh.path("driver_results").get(0).path("driver_id").asText());
    assertEquals(existingDriverUuid, rh.path("driver_results").get(1).path("driver_id").asText());
    assertNotNull(
        new SqliteRepository<>(db, "global_statistics", Object.class)
            .findRawJsonByEntityId(expectedRace7Uuid));
    assertNotNull(
        new SqliteRepository<>(db, "driver_statistics", Object.class)
            .findRawJsonByEntityId(expectedDriver7Uuid + "_" + expectedRace7Uuid));

    // Also verify secondary-only check triggers even when all primary tables already have UUIDs.
    putRawRow(
        "global_statistics", "8", "{\"_id\":\"8\",\"race_entity_id\":\"8\",\"total_races\":1}");
    GlobalIdMigrator.migrate(db);
    String expectedRace8Uuid = GlobalIds.derivedUid(db, "races", "8");
    assertNull(
        new SqliteRepository<>(db, "global_statistics", Object.class).findRawJsonByEntityId("8"));
    assertNotNull(
        new SqliteRepository<>(db, "global_statistics", Object.class)
            .findRawJsonByEntityId(expectedRace8Uuid));

    // Compound key check in driver_statistics (including t_ team prefix) triggers even with UUID
    // primary keys.
    putRawRow(
        "driver_statistics",
        "t_9_9",
        "{\"_id\":\"t_9_9\",\"driver_id\":\"t_9\",\"race_id\":\"9\"}");
    GlobalIdMigrator.migrate(db);
    String expectedTeam9Uuid = GlobalIds.derivedUid(db, "teams", "9");
    String expectedRace9Uuid = GlobalIds.derivedUid(db, "races", "9");
    assertNotNull(
        new SqliteRepository<>(db, "driver_statistics", Object.class)
            .findRawJsonByEntityId("t_" + expectedTeam9Uuid + "_" + expectedRace9Uuid));

    // Counters change (as when 1.1.0 creates and later deletes a race) triggers race_history scan.
    String legacySeqRace = db.getNextSequence("races");
    String rhDeletedLegacyUuid = GlobalIds.newUid();
    putRawRow(
        "race_history",
        rhDeletedLegacyUuid,
        "{\"_id\":\""
            + rhDeletedLegacyUuid
            + "\",\"original_entity_id\":\""
            + legacySeqRace
            + "\",\"model\":{\"entity_id\":\""
            + legacySeqRace
            + "\"}}");
    GlobalIdMigrator.migrate(db);
    String expectedSeqRaceUuid = GlobalIds.derivedUid(db, "races", legacySeqRace);
    JsonNode rhDeleted =
        MAPPER.readTree(
            new SqliteRepository<>(db, "race_history", Object.class)
                .findRawJsonByEntityId(rhDeletedLegacyUuid));
    assertEquals(expectedSeqRaceUuid, rhDeleted.path("original_entity_id").asText());
    assertEquals(expectedSeqRaceUuid, rhDeleted.path("model").path("entity_id").asText());
  }

  @Test
  public void steadyStateFastPathSkipsUnnecessaryHistoryJsonScan() throws Exception {
    String rhUuid = GlobalIds.newUid();
    putRawRow(
        "race_history",
        rhUuid,
        "{\"_id\":\"" + rhUuid + "\",\"original_entity_id\":\"legacy-should-be-skipped\"}");
    // Ensure migrated flag and counters snapshot are already current.
    assertEquals(0, GlobalIdMigrator.migrate(db));

    JsonNode unchanged =
        MAPPER.readTree(
            new SqliteRepository<>(db, "race_history", Object.class).findRawJsonByEntityId(rhUuid));
    assertEquals("legacy-should-be-skipped", unchanged.path("original_entity_id").asText());
  }

  @Test
  public void deletedEmbeddedDriverWithLegacyUidMatchesResultDriverIds() throws Exception {
    db.setSystemInfo(GlobalIds.MIGRATED_KEY, "0");
    String staleUid = GlobalIds.newUid();
    String rhUuid = GlobalIds.newUid();
    putRawRow(
        "race_history",
        rhUuid,
        "{\"_id\":\""
            + rhUuid
            + "\",\"drivers\":[{\"driver\":{\"entity_id\":\"9\",\"uid\":\""
            + staleUid
            + "\"}}],\"heats\":[{\"drivers\":[{\"actualDriver\":{\"entity_id\":\"9\",\"uid\":\""
            + staleUid
            + "\"},\"laps\":[{\"driverId\":\"9\"}]}]}],\"driver_results\":[{\"driver_id\":\"9\"}]}");

    GlobalIdMigrator.migrate(db);

    String expectedDerived = GlobalIds.derivedUid(db, "drivers", "9");
    JsonNode rh =
        MAPPER.readTree(
            new SqliteRepository<>(db, "race_history", Object.class).findRawJsonByEntityId(rhUuid));
    assertEquals(
        expectedDerived, rh.path("drivers").get(0).path("driver").path("entity_id").asText());
    assertEquals(
        expectedDerived,
        rh.path("heats")
            .get(0)
            .path("drivers")
            .get(0)
            .path("actualDriver")
            .path("entity_id")
            .asText());
    assertEquals(
        expectedDerived,
        rh.path("heats")
            .get(0)
            .path("drivers")
            .get(0)
            .path("laps")
            .get(0)
            .path("driverId")
            .asText());
    assertEquals(expectedDerived, rh.path("driver_results").get(0).path("driver_id").asText());
  }

  @Test
  public void customUiImageSetAssetReferencesAreRemapped() throws Exception {
    putRawRow(
        "assets",
        "imgset-1",
        "{\"entity_id\":\"imgset-1\",\"_id\":\"imgset-1\",\"name\":\"Gauge\",\"type\":\"image_set\"}");
    String layoutJson =
        "{\"widgets\":[{\"id\":\"w1\",\"customSettings\":{\"columnKey\":\"imageset_imgset-1\","
            + "\"insets\":{\"top-left\":\"imageset_imgset-1\",\"bottom-center\":\"imageset_fuel-gauge-builtin\"}}}]}";
    String columnsJson =
        "[\"driver.nickname\",\"imageset_imgset-1\",\"imageset_fuel-gauge-builtin\"]";
    String columnLayoutsJson = "{\"imageset_imgset-1\":{\"center-center\":\"imageset_imgset-1\"}}";
    putRawRow(
        "custom_uis",
        "ui-img",
        MAPPER.writeValueAsString(
            new CustomUI(
                "With ImageSet",
                false,
                layoutJson,
                columnsJson,
                columnLayoutsJson,
                "{}",
                "{\"imageset_imgset-1\":120}",
                "{}",
                "ui-img",
                null)));

    GlobalIdMigrator.migrate(db);

    String expectedAssetUuid = GlobalIds.derivedUid(db, "assets", "imgset-1");
    String expectedUiUuid = GlobalIds.derivedUid(db, "custom_uis", "ui-img");
    CustomUI ui =
        new SqliteRepository<>(db, "custom_uis", CustomUI.class).findByEntityId(expectedUiUuid);
    assertNotNull(ui);
    assertTrue(ui.getColumnsJson().contains("imageset_" + expectedAssetUuid));
    assertTrue(ui.getColumnsJson().contains("imageset_fuel-gauge-builtin"));
    assertFalse(ui.getColumnsJson().contains("imageset_imgset-1"));
    assertTrue(ui.getLayoutJson().contains("imageset_" + expectedAssetUuid));
    assertTrue(ui.getColumnLayoutsJson().contains("imageset_" + expectedAssetUuid));
    assertTrue(ui.getColumnWidthsJson().contains("imageset_" + expectedAssetUuid));
  }
}
