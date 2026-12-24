package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.AnalogFuelOptions;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Driver;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.Race;
import com.antigravity.models.Team;
import com.antigravity.models.Track;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.CustomHeat;
import com.antigravity.proto.CustomRotation;
import com.antigravity.repository.SqliteRepository;
import java.io.File;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class DatabaseInitializerTest {
  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext context;
  private DatabaseInitializer initializer;

  @Before
  public void setUp() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    context = new DatabaseContext("test_db", null, rootDir);
    initializer = new DatabaseInitializer();
  }

  @Test
  public void testResetToFactory() {
    initializer.resetToFactory(context);

    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    List<Driver> drivers = driverRepo.findAll();
    assertTrue("Should initialize drivers", drivers.size() > 0);

    SqliteRepository<Track> trackRepo = new SqliteRepository<>(context, "tracks", Track.class);
    List<Track> tracks = trackRepo.findAll();
    assertEquals(1, tracks.size());
    assertEquals("The Heights", tracks.get(0).getName());

    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);
    List<Race> races = raceRepo.findAll();
    assertEquals("Should initialize 4 default races", 4, races.size());
    assertTrue(races.stream().anyMatch(r -> "Time Based".equals(r.getName())));
    assertTrue(races.stream().anyMatch(r -> "Lap Based".equals(r.getName())));
    assertTrue(races.stream().anyMatch(r -> "Fuel Race".equals(r.getName())));
    assertTrue(races.stream().anyMatch(r -> "Practice".equals(r.getName())));

    SqliteRepository<Team> teamRepo = new SqliteRepository<>(context, "teams", Team.class);
    List<Team> teams = teamRepo.findAll();
    assertEquals(2, teams.size());

    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    List<CustomUI> uis = uiRepo.findAll();
    assertEquals(CustomUI.DEFAULT_FACTORY_UI_IDS.size(), uis.size());
    for (CustomUI ui : uis) {
      String entityId = ui.getEntityId();
      if (CustomUI.DEFAULT_UI_ID.equals(entityId)
          || CustomUI.PRACTICE_UI_ID.equals(entityId)
          || CustomUI.FUEL_UI_ID.equals(entityId)) {
        assertTrue(ui.getLayoutJson().contains("widget-countdown"));
        assertTrue(ui.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
      } else if (CustomUI.DRIVER_STATION_UI_ID.equals(entityId)) {
        assertTrue(ui.getLayoutJson().contains("widget-ds-flag"));
        assertTrue(ui.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
      } else {
        assertTrue(ui.getLayoutJson().contains("\"scaleMode\":\"fit-width\""));
      }
      assertFalse(CustomUI.hasLaneView(ui.getLayoutJson()));
      assertFalse(ui.getLayoutJson().contains("\"widgetType\":\"lane-view\""));
    }

    AssetService assetService =
        new AssetService(context, Paths.get(context.getDataRoot(), "test_db", "assets").toString());
    assertNotNull(assetService.getAssetById("default_pit_in"));
    assertNotNull(assetService.getAssetById("default_fuel_empty"));
    assertNotNull(assetService.getAssetById("default_fuel_low"));
    assertNotNull(assetService.getAssetById("default_fuel_full"));
    assertNotNull(assetService.getAssetById("default_fuel_level"));
    assertNotNull(assetService.getAssetById("default_laps_left"));
    assertNotNull(assetService.getAssetById("default_auto_start"));
    assertNotNull(assetService.getAssetById("default_auto_advance"));

    SqliteRepository<Race> initRaceRepo = new SqliteRepository<>(context, "races", Race.class);
    List<Race> initRaces = initRaceRepo.findAll();
    for (Race r : initRaces) {
      assertNotNull("Race should have audio.laps_left", r.getAudioSlots().get("audio.laps_left"));
      assertEquals("default_laps_left", r.getAudioSlots().get("audio.laps_left").getUrl());
      assertEquals("audio_set", r.getAudioSlots().get("audio.laps_left").getType());

      assertNotNull("Race should have audio.auto_start", r.getAudioSlots().get("audio.auto_start"));
      assertEquals("default_auto_start", r.getAudioSlots().get("audio.auto_start").getUrl());
      assertEquals("audio_set", r.getAudioSlots().get("audio.auto_start").getType());

      assertNotNull(
          "Race should have audio.auto_advance", r.getAudioSlots().get("audio.auto_advance"));
      assertEquals("default_auto_advance", r.getAudioSlots().get("audio.auto_advance").getUrl());
      assertEquals("audio_set", r.getAudioSlots().get("audio.auto_advance").getType());
    }

    for (Driver d : drivers) {
      assertNotNull("Driver should have lapAudio", d.getLapAudio());
      assertTrue("Lap audio should be beep sound", d.getLapAudio().getUrl().contains("beep"));
      assertNotNull("Driver should have bestLapAudio", d.getBestLapAudio());
      assertTrue(
          "Best lap audio should be driveby sound",
          d.getBestLapAudio().getUrl().contains("driveby"));
      assertNotNull("Driver should have penaltyAudio", d.getPenaltyAudio());
      assertTrue(
          "Penalty audio should be penalty sound",
          d.getPenaltyAudio().getUrl().contains("penalty"));
      assertNotNull("Driver should have overallBestLapAudio", d.getOverallBestLapAudio());
      assertEquals("default_record_lap", d.getOverallBestLapAudio().getUrl());
      assertNotNull("Driver should have newRaceLeaderAudio", d.getNewRaceLeaderAudio());
      assertEquals("default_new_race_leader", d.getNewRaceLeaderAudio().getUrl());
      assertNotNull("Driver should have newHeatLeaderAudio", d.getNewHeatLeaderAudio());
      assertEquals("default_new_heat_leader", d.getNewHeatLeaderAudio().getUrl());
      assertNotNull("Driver should have pitInAudio", d.getPitInAudio());
      assertEquals("default_pit_in", d.getPitInAudio().getUrl());
      assertEquals("preset", d.getPitInAudio().getType());
      assertNotNull("Driver should have fuelAudio", d.getFuelAudio());
      assertEquals("default_fuel_level", d.getFuelAudio().getUrl());
      assertEquals("audio_set", d.getFuelAudio().getType());
    }
  }

  @Test
  public void testResetDriversDirectlySetsCanonicalPresetIds() {
    initializer.resetDrivers(context);
    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    List<Driver> drivers = driverRepo.findAll();
    assertTrue("Should initialize drivers", drivers.size() > 0);
    for (Driver d : drivers) {
      assertEquals("default_beep", d.getLapAudio().getUrl());
      assertEquals("default_driveby", d.getBestLapAudio().getUrl());
      assertEquals("default_penalty", d.getPenaltyAudio().getUrl());
      assertEquals("default_record_lap", d.getOverallBestLapAudio().getUrl());
      assertEquals("default_new_race_leader", d.getNewRaceLeaderAudio().getUrl());
      assertEquals("default_new_heat_leader", d.getNewHeatLeaderAudio().getUrl());
      assertEquals("default_pit_in", d.getPitInAudio().getUrl());
      assertEquals("default_fuel_level", d.getFuelAudio().getUrl());
    }
  }

  @Test
  public void testResetCustomUIsDirectly() {
    initializer.resetCustomUIs(context);
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    List<CustomUI> uis = uiRepo.findAll();
    assertEquals(CustomUI.DEFAULT_FACTORY_UI_IDS.size(), uis.size());
    for (CustomUI ui : uis) {
      String entityId = ui.getEntityId();
      if (CustomUI.DEFAULT_UI_ID.equals(entityId)
          || CustomUI.PRACTICE_UI_ID.equals(entityId)
          || CustomUI.FUEL_UI_ID.equals(entityId)) {
        assertTrue(ui.getLayoutJson().contains("widget-countdown"));
        assertTrue(ui.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
      } else if (CustomUI.DRIVER_STATION_UI_ID.equals(entityId)) {
        assertTrue(ui.getLayoutJson().contains("widget-ds-flag"));
        assertTrue(ui.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
      } else {
        assertTrue(ui.getLayoutJson().contains("\"scaleMode\":\"fit-width\""));
      }
      assertFalse(CustomUI.hasLaneView(ui.getLayoutJson()));
      assertFalse(ui.getLayoutJson().contains("\"widgetType\":\"lane-view\""));
    }
  }

  @Test
  public void testGetFactoryTrack() {
    Track factoryTrack = initializer.getFactoryTrack();
    assertNotNull(factoryTrack);
    assertEquals("New Track", factoryTrack.getName());
    assertEquals(4, factoryTrack.getLanes().size());
  }

  @Test
  public void testBackfillRaces() {
    Track track = initializer.resetTracks(context);
    initializer.resetRaces(context, track);

    // Should already have practice and fuel race
    initializer.backfillRaces(context);
    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);
    List<Race> races = raceRepo.findAll();
    long practiceCount = races.stream().filter(r -> "Practice".equals(r.getName())).count();
    assertEquals(1, practiceCount);
    long fuelCount = races.stream().filter(r -> "Fuel Race".equals(r.getName())).count();
    assertEquals(1, fuelCount);

    // Test backfill when missing
    raceRepo.drop();
    initializer.backfillRaces(context);
    races = raceRepo.findAll();
    assertEquals(2, races.size());
    assertTrue(
        races.stream()
            .anyMatch(
                r ->
                    "Fuel Race".equals(r.getName())
                        && CustomUI.FUEL_UI_ID.equals(r.getLayoutId())));
    assertTrue(
        races.stream()
            .anyMatch(
                r ->
                    "Practice".equals(r.getName())
                        && CustomUI.PRACTICE_UI_ID.equals(r.getLayoutId())
                        && r.getHeatRotationType() == HeatRotationType.SingleHeat
                        && r.getCustomRotationAssetId() == null));

    // Test backfilling existing custom race missing layoutId, slots, and audioSlots
    Race legacyRace =
        new Race.Builder()
            .withName("Custom Legacy Race")
            .withEntityId("legacy_r1")
            .withLayoutId(null)
            .withSlots(null)
            .withAudioSlots(null)
            .build();
    raceRepo.save(legacyRace);

    initializer.backfillRaces(context);
    Race backfilledLegacy = raceRepo.findByEntityId("legacy_r1");
    assertNotNull(backfilledLegacy);
    assertEquals(CustomUI.DEFAULT_UI_ID, backfilledLegacy.getLayoutId());
    assertNotNull(backfilledLegacy.getSlots().get("flag.racing"));
    assertNotNull(backfilledLegacy.getAudioSlots().get("audio.countdown"));

    // Test backfilling existing custom race with legacy fuel options
    AnalogFuelOptions legacyFuel =
        new AnalogFuelOptions(
            true,
            false,
            false,
            com.antigravity.models.FuelOptions.OutOfFuelAction.DO_NOT_COUNT_LAPS,
            100.0,
            AnalogFuelOptions.FuelUsageType.LINEAR,
            4.0,
            100.0,
            10.0,
            2.0,
            6.0);
    Race legacyFuelRace =
        new Race.Builder()
            .withName("Custom Legacy Fuel Race")
            .withEntityId("legacy_fuel_r1")
            .withFuelOptions(legacyFuel)
            .build();
    raceRepo.save(legacyFuelRace);

    initializer.backfillRaces(context);
    Race backfilledFuelRace = raceRepo.findByEntityId("legacy_fuel_r1");
    assertNotNull(backfilledFuelRace);
    assertNotNull(backfilledFuelRace.getFuelOptions());
    assertEquals(3.0, backfilledFuelRace.getFuelOptions().getFastestTime(), 0.001);
    assertEquals(5.0, backfilledFuelRace.getFuelOptions().getMaxUsage(), 0.001);
    assertEquals(9.0, backfilledFuelRace.getFuelOptions().getSlowestTime(), 0.001);
    assertEquals(3.0, backfilledFuelRace.getFuelOptions().getMinUsage(), 0.001);
  }

  @Test
  public void testBackfillRaces_MigratesLegacyPracticeRotationToSingleHeat() {
    Track track = initializer.resetTracks(context);
    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);

    AssetService assetService =
        new AssetService(context, Paths.get(context.getDataRoot(), "test_db", "assets").toString());
    CustomHeat legacyHeat =
        CustomHeat.newBuilder().addAllDriverIndices(Arrays.asList(1, 2, 3, 4)).build();
    CustomRotation legacyRotation =
        CustomRotation.newBuilder().setNumDrivers(4).addHeats(legacyHeat).build();
    AssetMessage legacyPracticeAsset =
        assetService.saveCustomRotation(
            null, "Practice Rotation", 4, Collections.singletonList(legacyRotation));
    AssetMessage userCustomAsset =
        assetService.saveCustomRotation(
            null, "Club Custom Rotation", 4, Collections.singletonList(legacyRotation));

    Race legacyPracticeRace =
        new Race.Builder()
            .withName("Practice")
            .withTrackEntityId(track.getEntityId())
            .withEntityId("practice_r_legacy")
            .withPractice(true)
            .withHeatRotationType(HeatRotationType.Custom)
            .withCustomRotationAssetId(legacyPracticeAsset.getModel().getEntityId())
            .withCustomRotationAssetName("Practice Rotation")
            .build();
    Race customUserRace =
        new Race.Builder()
            .withName("Club Race")
            .withTrackEntityId(track.getEntityId())
            .withEntityId("club_r1")
            .withPractice(false)
            .withHeatRotationType(HeatRotationType.Custom)
            .withCustomRotationAssetId(userCustomAsset.getModel().getEntityId())
            .withCustomRotationAssetName("Club Custom Rotation")
            .build();
    raceRepo.save(legacyPracticeRace);
    raceRepo.save(customUserRace);

    initializer.backfillRaces(context);

    Race migratedPractice = raceRepo.findByEntityId("practice_r_legacy");
    assertNotNull(migratedPractice);
    assertEquals(HeatRotationType.SingleHeat, migratedPractice.getHeatRotationType());
    assertNull(migratedPractice.getCustomRotationAssetId());
    assertNull(migratedPractice.getCustomRotationAssetName());

    Race preservedUserRace = raceRepo.findByEntityId("club_r1");
    assertNotNull(preservedUserRace);
    assertEquals(HeatRotationType.Custom, preservedUserRace.getHeatRotationType());
    assertEquals(
        userCustomAsset.getModel().getEntityId(), preservedUserRace.getCustomRotationAssetId());

    List<AssetMessage> remainingAssets = assetService.getAllAssets();
    assertFalse(
        remainingAssets.stream()
            .anyMatch(
                a ->
                    a.hasModel()
                        && legacyPracticeAsset
                            .getModel()
                            .getEntityId()
                            .equals(a.getModel().getEntityId())));
    assertTrue(
        remainingAssets.stream()
            .anyMatch(
                a ->
                    a.hasModel()
                        && userCustomAsset
                            .getModel()
                            .getEntityId()
                            .equals(a.getModel().getEntityId())));
  }

  @Test
  public void testResetDriversAndTeamsDirectly() {
    initializer.resetDrivers(context);
    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    List<Driver> drivers = driverRepo.findAll();
    assertTrue(drivers.size() > 0);

    initializer.resetTeams(context);
    SqliteRepository<Team> teamRepo = new SqliteRepository<>(context, "teams", Team.class);
    List<Team> teams = teamRepo.findAll();
    assertEquals(2, teams.size());
  }

  @Test
  public void testResetTracksAndRacesDirectly() {
    Track track = initializer.resetTracks(context);
    assertNotNull(track);
    assertEquals("The Heights", track.getName());

    initializer.resetRaces(context, track);
    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);
    List<Race> races = raceRepo.findAll();
    assertEquals(4, races.size());
    assertTrue(races.stream().anyMatch(r -> "Fuel Race".equals(r.getName())));
  }

  @Test
  public void testBackfillCustomUIs() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    CustomUI legacyUi =
        new CustomUI(
            "Legacy UI",
            false,
            "{\"widgets\":[{\"id\":\"w1\",\"widgetType\":\"timer\"}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            "legacy_ui_id",
            null);
    uiRepo.save(legacyUi);

    initializer.backfillCustomUIs(context);

    CustomUI updated = uiRepo.findByEntityId("legacy_ui_id");
    assertNotNull(updated);
    assertFalse(updated.getLayoutJson().contains("widget-countdown"));
    assertFalse(updated.getLayoutJson().contains("\"widgetType\":\"countdown\""));
  }

  @Test
  public void testBackfillCustomUIs_BackfillsExistingCountdownWidgetSettings() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    CustomUI uiWithOldCountdown =
        new CustomUI(
            "Legacy Countdown UI",
            false,
            "{\"widgets\":[{\"id\":\"widget-countdown\",\"widgetType\":\"countdown\",\"customSettings\":{\"lampScale\":1.0,\"previewLampCount\":5}}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            "legacy_countdown_id",
            null);
    uiRepo.save(uiWithOldCountdown);

    initializer.backfillCustomUIs(context);

    CustomUI updated = uiRepo.findByEntityId("legacy_countdown_id");
    assertNotNull(updated);
    assertTrue(updated.getLayoutJson().contains("widget-countdown"));
    assertTrue(updated.getLayoutJson().contains("\"widgetType\":\"countdown\""));
    assertTrue(updated.getLayoutJson().contains("\"lampSizingMode\":\"custom\""));
    assertTrue(updated.getLayoutJson().contains("\"maxLamps\":5"));
  }

  @Test
  public void testBackfillCustomUIs_RenamesLegacyDefaultNames() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    uiRepo.save(
        new CustomUI(
            "Default UI Layout",
            true,
            "{\"widgets\":[]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DEFAULT_UI_ID,
            null));
    uiRepo.save(
        new CustomUI(
            "Default Practice UI Layout",
            true,
            "{\"widgets\":[]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PRACTICE_UI_ID,
            null));
    uiRepo.save(
        new CustomUI(
            "Default Fuel UI Layout",
            true,
            "{\"widgets\":[]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.FUEL_UI_ID,
            null));
    uiRepo.save(
        new CustomUI(
            "My Custom Layout",
            false,
            "{\"widgets\":[]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            "custom_ui_1",
            null));

    initializer.backfillCustomUIs(context);

    CustomUI defaultUi = uiRepo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertNotNull(defaultUi);
    assertEquals(CustomUI.DEFAULT_UI_NAME, defaultUi.getName());

    CustomUI practiceUi = uiRepo.findByEntityId(CustomUI.PRACTICE_UI_ID);
    assertNotNull(practiceUi);
    assertEquals(CustomUI.PRACTICE_UI_NAME, practiceUi.getName());

    CustomUI fuelUi = uiRepo.findByEntityId(CustomUI.FUEL_UI_ID);
    assertNotNull(fuelUi);
    assertEquals(CustomUI.FUEL_UI_NAME, fuelUi.getName());

    CustomUI customUi = uiRepo.findByEntityId("custom_ui_1");
    assertNotNull(customUi);
    assertEquals("My Custom Layout", customUi.getName());
  }

  @Test
  public void testBackfillCustomUIs_MigratesLegacyFuelId2() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    uiRepo.save(
        new CustomUI(
            "Fuel UI Layout", true, "{\"widgets\":[]}", "[]", "{}", "{}", "{}", "{}", "2", null));

    initializer.backfillCustomUIs(context);

    assertNull(uiRepo.findByEntityId("2"));
    CustomUI fuelUi = uiRepo.findByEntityId(CustomUI.FUEL_UI_ID);
    assertNotNull(fuelUi);
    assertEquals(CustomUI.FUEL_UI_NAME, fuelUi.getName());
  }

  @Test
  public void testBackfillCustomUIs_CreatesMissingDefaultUIs() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    initializer.backfillCustomUIs(context);

    List<CustomUI> uis = uiRepo.findAll();
    assertEquals(CustomUI.DEFAULT_FACTORY_UI_IDS.size(), uis.size());
    for (String factoryId : CustomUI.DEFAULT_FACTORY_UI_IDS) {
      assertNotNull(uiRepo.findByEntityId(factoryId));
    }
  }

  @Test
  public void testBackfillCustomUIs_KeepsDriverStationLaneColourChoice() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    uiRepo.save(
        new CustomUI(
            CustomUI.DRIVER_STATION_UI_NAME,
            true,
            "{\"widgets\":[{\"customSettings\":{\"useLaneColors\":false}}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DRIVER_STATION_UI_ID,
            null));

    initializer.backfillCustomUIs(context);

    CustomUI driverStationUi = uiRepo.findByEntityId(CustomUI.DRIVER_STATION_UI_ID);
    assertNotNull(driverStationUi);
    assertTrue(driverStationUi.getLayoutJson().contains("\"useLaneColors\":false"));
    assertFalse(driverStationUi.getLayoutJson().contains("\"useLaneColors\":true"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"highlightLapStyle\":\"full-glow\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"highlightRowOnLap\":true"));
  }

  @Test
  public void testBackfillCustomUIs_MigratesDriverStationProgressGaugeDefaults() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    uiRepo.save(
        new CustomUI(
            CustomUI.DRIVER_STATION_UI_NAME,
            true,
            "{\"widgets\":[{\"id\":\"widget-ds-progress\",\"widgetType\":\"progress-gauge\",\"customSettings\":{\"gaugeType\":\"heat-progress\"}}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DRIVER_STATION_UI_ID,
            null));

    initializer.backfillCustomUIs(context);

    CustomUI driverStationUi = uiRepo.findByEntityId(CustomUI.DRIVER_STATION_UI_ID);
    assertNotNull(driverStationUi);
    assertTrue(driverStationUi.getLayoutJson().contains("\"borderColor\":\"#24406e\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"textColor\":\"#cbd5e1\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"fillColor\":\"#38bdf8\""));
  }

  @Test
  public void testResetDrivers_InitializesPitInAndFuelAudio() {
    initializer.resetDrivers(context);
    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    List<Driver> drivers = driverRepo.findAll();
    assertTrue("Should have initial drivers", drivers.size() > 0);
    for (Driver driver : drivers) {
      assertNotNull("Driver should have pit in audio", driver.getPitInAudio());
      assertEquals("default_pit_in", driver.getPitInAudio().getUrl());
      assertNotNull("Driver should have fuel audio", driver.getFuelAudio());
      assertEquals("default_fuel_level", driver.getFuelAudio().getUrl());
      assertEquals("audio_set", driver.getFuelAudio().getType());
    }
  }

  @Test
  public void testBackfillDrivers_PopulatesMissingPitInAndFuelAudio() {
    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    driverRepo.drop();

    Driver legacyDriver =
        new Driver.Builder()
            .withName("OldDriver")
            .withNickname("OldNick")
            .withEntityId("d_old_1")
            .withPitInAudio(null)
            .withFuelAudio(null)
            .build();
    driverRepo.save(legacyDriver);

    initializer.backfillDrivers(context);

    Driver updated = driverRepo.findByEntityId("d_old_1");
    assertNotNull(updated);
    assertNotNull(updated.getPitInAudio());
    assertEquals("default_pit_in", updated.getPitInAudio().getUrl());
    assertNotNull(updated.getFuelAudio());
    assertEquals("default_fuel_level", updated.getFuelAudio().getUrl());
    assertEquals("audio_set", updated.getFuelAudio().getType());
  }

  @Test
  public void testBackfillDrivers_UpdatesRawLegacyJsonInSqlite() throws Exception {
    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    driverRepo.drop();

    String legacyJson =
        "{\"@id\":1,\"entity_id\":\"d_legacy\",\"name\":\"Legacy\",\"nickname\":\"Leg\"}";
    try (java.sql.PreparedStatement stmt =
        context
            .getConnection()
            .prepareStatement("INSERT INTO drivers (entity_id, json_data) VALUES (?, ?)")) {
      stmt.setString(1, "d_legacy");
      stmt.setString(2, legacyJson);
      stmt.executeUpdate();
    }

    initializer.backfillDrivers(context);

    try (java.sql.Statement stmt = context.getConnection().createStatement();
        java.sql.ResultSet rs =
            stmt.executeQuery("SELECT json_data FROM drivers WHERE entity_id = 'd_legacy'")) {
      assertTrue(rs.next());
      String updatedJson = rs.getString("json_data");
      assertTrue(updatedJson.contains("pitInAudio"));
      assertTrue(updatedJson.contains("fuelAudio"));
      assertTrue(updatedJson.contains("default_pit_in"));
      assertTrue(updatedJson.contains("default_fuel_level"));
    }
  }

  @Test
  public void testBackfillDrivers_UpdatesFuelAudioPresetToAudioSetInSqlite() throws Exception {
    SqliteRepository<Driver> driverRepo = new SqliteRepository<>(context, "drivers", Driver.class);
    driverRepo.drop();

    String corruptedJson =
        "{\"@id\":1,\"entity_id\":\"d_corrupted\",\"name\":\"Corrupted\",\"nickname\":\"Corr\","
            + "\"pitInAudio\":{\"type\":\"preset\",\"url\":\"default_pit_in\",\"text\":\"\"},"
            + "\"overallBestLapAudio\":{\"type\":\"preset\",\"url\":\"default_record_lap\",\"text\":\"\"},"
            + "\"fuelAudio\":{\"type\":\"preset\",\"url\":\"default_fuel_level\",\"text\":\"\"}}";
    try (java.sql.PreparedStatement stmt =
        context
            .getConnection()
            .prepareStatement("INSERT INTO drivers (entity_id, json_data) VALUES (?, ?)")) {
      stmt.setString(1, "d_corrupted");
      stmt.setString(2, corruptedJson);
      stmt.executeUpdate();
    }

    initializer.backfillDrivers(context);

    try (java.sql.Statement stmt = context.getConnection().createStatement();
        java.sql.ResultSet rs =
            stmt.executeQuery("SELECT json_data FROM drivers WHERE entity_id = 'd_corrupted'")) {
      assertTrue(rs.next());
      String updatedJson = rs.getString("json_data");
      assertTrue(updatedJson.contains("\"fuelAudio\":{\"type\":\"audio_set\""));
    }
  }

  @Test
  public void testBackfillCustomUIs_DoesNotRewriteWhenAlreadyCanonical() {
    initializer.resetCustomUIs(context);
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    CustomUI defaultUiBefore = uiRepo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertNotNull(defaultUiBefore);
    assertEquals(CustomUI.DEFAULT_UI_NAME, defaultUiBefore.getName());

    initializer.backfillCustomUIs(context);

    CustomUI defaultUiAfter = uiRepo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertNotNull(defaultUiAfter);
    assertEquals(CustomUI.DEFAULT_UI_NAME, defaultUiAfter.getName());
  }

  @Test
  public void testBackfillRaces_SkipsDeletedDefaults() {
    Track track = initializer.resetTracks(context);
    initializer.resetRaces(context, track);
    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);
    List<Race> races = raceRepo.findAll();
    assertEquals(4, races.size());

    Race practice =
        races.stream().filter(r -> "Practice".equals(r.getName())).findFirst().orElse(null);
    Race fuel =
        races.stream().filter(r -> "Fuel Race".equals(r.getName())).findFirst().orElse(null);
    assertNotNull(practice);
    assertNotNull(fuel);
    raceRepo.delete(practice.getEntityId());
    raceRepo.delete(fuel.getEntityId());
    context.markDefaultArtifactDeleted("race", "Practice");
    context.markDefaultArtifactDeleted("race", "Fuel Race");

    initializer.backfillRaces(context);

    List<Race> remaining = raceRepo.findAll();
    assertEquals(2, remaining.size());
    assertTrue(remaining.stream().noneMatch(r -> "Practice".equals(r.getName())));
    assertTrue(remaining.stream().noneMatch(r -> "Fuel Race".equals(r.getName())));
  }

  @Test
  public void testBackfillCustomUIs_SkipsDeletedDefaults() {
    initializer.resetCustomUIs(context);
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    assertEquals(CustomUI.DEFAULT_FACTORY_UI_IDS.size(), uiRepo.findAll().size());

    for (String factoryId : CustomUI.DEFAULT_FACTORY_UI_IDS) {
      if (!CustomUI.DEFAULT_UI_ID.equals(factoryId)) {
        uiRepo.delete(factoryId);
        context.markDefaultArtifactDeleted("custom_ui", factoryId);
      }
    }

    initializer.backfillCustomUIs(context);

    List<CustomUI> remaining = uiRepo.findAll();
    assertEquals(1, remaining.size());
    assertEquals(CustomUI.DEFAULT_UI_ID, remaining.get(0).getEntityId());
  }

  @Test
  public void testBackfillCustomUIs_EnablesExpandToMatchLaneCountOnDefaultHeatGrids() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    String legacyDefaultJson =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"aspectRatio\":\"16:9\",\"widgets\":["
            + "{\"id\":\"w1\",\"widgetType\":\"lane-column\",\"customSettings\":{\"gridId\":\"g1\",\"gridType\":\"heat\"}},"
            + "{\"id\":\"w-cd\",\"widgetType\":\"countdown\",\"customSettings\":{}}"
            + "]}";
    uiRepo.save(
        new CustomUI(
            CustomUI.DEFAULT_UI_NAME,
            true,
            legacyDefaultJson,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DEFAULT_UI_ID,
            null));

    initializer.backfillCustomUIs(context);

    CustomUI backfilled = uiRepo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertNotNull(backfilled);
    assertTrue(backfilled.getLayoutJson().contains("\"expandToMatchLaneCount\":true"));
  }

  @Test
  public void testResetToFactory_ClearsDeletedDefaultArtifacts() {
    context.markDefaultArtifactDeleted("race", "Practice");
    context.markDefaultArtifactDeleted("race", "Fuel Race");
    context.markDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_ID);
    context.markDefaultArtifactDeleted("custom_ui", CustomUI.DRIVER_STATION_UI_ID);

    initializer.resetToFactory(context);

    assertFalse(context.isDefaultArtifactDeleted("race", "Practice"));
    assertFalse(context.isDefaultArtifactDeleted("race", "Fuel Race"));
    assertFalse(context.isDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_ID));
    assertFalse(context.isDefaultArtifactDeleted("custom_ui", CustomUI.DRIVER_STATION_UI_ID));

    SqliteRepository<Race> raceRepo = new SqliteRepository<>(context, "races", Race.class);
    List<Race> factoryRaces = raceRepo.findAll();
    assertEquals(4, factoryRaces.size());
    Race factoryPractice =
        factoryRaces.stream().filter(r -> "Practice".equals(r.getName())).findFirst().orElse(null);
    assertNotNull(factoryPractice);
    assertTrue(factoryPractice.isPractice());
    assertTrue(factoryPractice.isInfiniteTimesThrough());
    assertEquals(HeatRotationType.SingleHeat, factoryPractice.getHeatRotationType());
    assertNull(factoryPractice.getCustomRotationAssetId());
    for (Race other : factoryRaces) {
      if (!"Practice".equals(other.getName())) {
        assertFalse(other.isInfiniteTimesThrough());
      }
    }

    AssetService assetService =
        new AssetService(context, Paths.get(context.getDataRoot(), "test_db", "assets").toString());
    assertTrue(
        assetService.getAllAssets().stream()
            .noneMatch(a -> "custom_rotation".equalsIgnoreCase(a.getType())));
  }

  @Test
  public void testEnsurePreMigrationBackups() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    CustomUI customUi =
        new CustomUI(
            "My Club Layout",
            false,
            "{\"widgets\":[{\"widgetType\":\"lane-view\"}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            "custom_1",
            null);
    uiRepo.save(customUi);

    initializer.ensurePreMigrationBackups(context, uiRepo);

    List<CustomUI> uis = uiRepo.findAll();
    assertEquals(2, uis.size());
    CustomUI backup =
        uis.stream()
            .filter(u -> "My Club Layout (Pre-Migration Backup)".equals(u.getName()))
            .findFirst()
            .orElse(null);
    assertNotNull(backup);
    assertEquals(
        "{\"preserveLegacyHeatView\":true,\"widgets\":[{\"widgetType\":\"lane-view\"}]}",
        backup.getLayoutJson());

    // Verify default UI does NOT get backed up (defaults are restored via built-in definitions)
    CustomUI defaultUi =
        new CustomUI(
            CustomUI.DEFAULT_UI_NAME,
            true,
            "{\"widgets\":[{\"widgetType\":\"lane-view\"}]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DEFAULT_UI_ID,
            null);
    uiRepo.save(defaultUi);

    initializer.ensurePreMigrationBackups(context, uiRepo);

    List<CustomUI> uisAfter = uiRepo.findAll();
    // Size should still be 3 (custom_1, backup, defaultUi)
    assertEquals(3, uisAfter.size());
    boolean hasDefaultBackup =
        uisAfter.stream()
            .anyMatch(
                u ->
                    (CustomUI.DEFAULT_UI_NAME + CustomUI.PRE_MIGRATION_BACKUP_SUFFIX)
                        .equals(u.getName()));
    assertFalse(hasDefaultBackup);

    // Running again does not duplicate user backups
    initializer.ensurePreMigrationBackups(context, uiRepo);
    assertEquals(3, uiRepo.findAll().size());
  }

  @Test
  public void testBackfillDatabase_VersionGating() {
    assertNull(context.getSystemInfo("backfill_version"));

    initializer.backfillDatabase(context);

    assertEquals(
        DatabaseInitializer.CURRENT_BACKFILL_VERSION, context.getSystemInfo("backfill_version"));

    // Second call should fast-exit due to version match
    initializer.backfillDatabase(context);
    assertEquals(
        DatabaseInitializer.CURRENT_BACKFILL_VERSION, context.getSystemInfo("backfill_version"));
  }

  @Test
  public void testBackfillDatabase_NewerVersionDowngradeGating() {
    // Database was previously initialized/backfilled by a newer release
    context.setSystemInfo("backfill_version", "9.9.9");

    // Calling backfill on an older version should fast-exit and not overwrite or re-backfill
    initializer.backfillDatabase(context);
    assertEquals("9.9.9", context.getSystemInfo("backfill_version"));
  }

  @Test
  public void testBackfillDatabase_NullContextSafe() {
    initializer.backfillDatabase(null);
  }

  @Test
  public void testBackfillCustomUIs_UpgradesUncustomizedPracticeAndPreservesCustom() {
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(context, "custom_uis", CustomUI.class);
    uiRepo.drop();

    String oldGrid = CustomUI.loadResourceLayout("/defaults/legacy_grid_practice_ui_layout.json");
    uiRepo.save(
        new CustomUI(
            CustomUI.PRACTICE_UI_NAME,
            true,
            oldGrid,
            "[\"laneNumber\",\"lastLapTime\",\"bestLapTime\",\"lastLaps\",\"lapCount\"]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PRACTICE_UI_ID,
            null));

    initializer.backfillCustomUIs(context);
    CustomUI upgraded = uiRepo.findByEntityId(CustomUI.PRACTICE_UI_ID);
    assertNotNull(upgraded);
    assertEquals(CustomUI.createPractice().getLayoutJson(), upgraded.getLayoutJson());
    assertEquals(CustomUI.createPractice().getColumnLayoutsJson(), upgraded.getColumnLayoutsJson());

    // Now test that a customized RC AI (Practice) layout is NOT overwritten
    uiRepo.drop();
    String customGrid = oldGrid.replace("\"timeFontSize\":90", "\"timeFontSize\":72");
    uiRepo.save(
        new CustomUI(
            CustomUI.PRACTICE_UI_NAME,
            true,
            customGrid,
            "[\"laneNumber\",\"lastLapTime\",\"bestLapTime\",\"lastLaps\",\"lapCount\"]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PRACTICE_UI_ID,
            null));

    initializer.backfillCustomUIs(context);
    CustomUI preserved = uiRepo.findByEntityId(CustomUI.PRACTICE_UI_ID);
    assertNotNull(preserved);
    assertTrue(preserved.getLayoutJson().contains("\"timeFontSize\":72"));
    assertFalse(preserved.getLayoutJson().contains("\"widgetType\":\"clock\""));
  }
}
