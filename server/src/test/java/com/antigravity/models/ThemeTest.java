package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.proto.RaceFlag;
import java.util.HashMap;
import java.util.Map;
import org.junit.Test;

public class ThemeTest {

  @Test
  public void testResolveFlag_DefaultFlags() {
    Map<String, String> slots = new HashMap<>();
    slots.put("flag.racing", "default_flag_green");
    slots.put("flag.heat_paused", "default_flag_yellow");
    slots.put("flag.heat_over", "default_flag_red");
    slots.put("flag.race_over", "default_flag_checkered");
    slots.put("flag.one_lap_to_go", "default_flag_white");
    slots.put("flag.warmup", "default_flag_green_yellow");
    slots.put("flag.penalty", "default_flag_black");

    Theme theme = new Theme("Custom Theme", true, slots, null, "theme-1", "id-1");

    assertEquals(RaceFlag.GREEN, theme.resolveFlag("flag.racing", RaceFlag.RED));
    assertEquals(RaceFlag.YELLOW, theme.resolveFlag("flag.heat_paused", RaceFlag.RED));
    assertEquals(RaceFlag.RED, theme.resolveFlag("flag.heat_over", RaceFlag.GREEN));
    assertEquals(RaceFlag.CHECKERED, theme.resolveFlag("flag.race_over", RaceFlag.RED));
    assertEquals(RaceFlag.WHITE, theme.resolveFlag("flag.one_lap_to_go", RaceFlag.RED));
    assertEquals(RaceFlag.GREEN_YELLOW, theme.resolveFlag("flag.warmup", RaceFlag.RED));
    assertEquals(RaceFlag.BLACK, theme.resolveFlag("flag.penalty", RaceFlag.RED));
  }

  @Test
  public void testResolveFlag_SubstringVariations() {
    Map<String, String> slots = new HashMap<>();
    slots.put("slot.gy1", "flag_yellowgreen");
    slots.put("slot.gy2", "flag_yellow_green");
    slots.put("slot.gy3", "flag_greenyellow");
    slots.put("slot.chk", "my_custom_checker_flag");
    slots.put("slot.green", "vibrant_green_asset");
    slots.put("slot.red", "dark_red_banner");
    slots.put("slot.yellow", "caution_yellow_flag");
    slots.put("slot.white", "pure_white");
    slots.put("slot.black", "meatball_black_flag");

    Theme theme = new Theme("Variation Theme", false, slots, null, "theme-2", "id-2");

    assertEquals(RaceFlag.GREEN_YELLOW, theme.resolveFlag("slot.gy1", RaceFlag.RED));
    assertEquals(RaceFlag.GREEN_YELLOW, theme.resolveFlag("slot.gy2", RaceFlag.RED));
    assertEquals(RaceFlag.GREEN_YELLOW, theme.resolveFlag("slot.gy3", RaceFlag.RED));
    assertEquals(RaceFlag.CHECKERED, theme.resolveFlag("slot.chk", RaceFlag.RED));
    assertEquals(RaceFlag.GREEN, theme.resolveFlag("slot.green", RaceFlag.RED));
    assertEquals(RaceFlag.RED, theme.resolveFlag("slot.red", RaceFlag.GREEN));
    assertEquals(RaceFlag.YELLOW, theme.resolveFlag("slot.yellow", RaceFlag.RED));
    assertEquals(RaceFlag.WHITE, theme.resolveFlag("slot.white", RaceFlag.RED));
    assertEquals(RaceFlag.BLACK, theme.resolveFlag("slot.black", RaceFlag.RED));
  }

  @Test
  public void testResolveFlag_PreventsCollisionsForDriverFinishedAndHeatFinishing() {
    Map<String, String> slots = new HashMap<>();
    slots.put("flag.driver_finished", "default_flag_black");
    slots.put("flag.heat_finishing", "default_flag_green_yellow");

    Theme theme = new Theme("Collision Prevention Theme", false, slots, null, "theme-cp", "id-cp");

    // "flag.driver_finished" with black asset must return fallback (RED), not BLACK (penalty)
    assertEquals(RaceFlag.RED, theme.resolveFlag("flag.driver_finished", RaceFlag.RED));

    // "flag.heat_finishing" with green_yellow asset must return fallback (CHECKERED), not
    // GREEN_YELLOW (warmup)
    assertEquals(RaceFlag.CHECKERED, theme.resolveFlag("flag.heat_finishing", RaceFlag.CHECKERED));
  }

  @Test
  public void testResolveFlag_FallbacksAndNulls() {
    Theme emptyTheme = new Theme("Empty Theme", false, null, null, "theme-3", "id-3");
    assertEquals(RaceFlag.RED, emptyTheme.resolveFlag("any.slot", RaceFlag.RED));
    assertEquals(RaceFlag.GREEN, emptyTheme.resolveFlag(null, RaceFlag.GREEN));

    Map<String, String> slots = new HashMap<>();
    slots.put("slot.empty", "");
    slots.put("slot.unknown", "unknown_asset_without_color");
    Theme theme = new Theme("Fallback Theme", false, slots, null, "theme-4", "id-4");

    assertEquals(RaceFlag.YELLOW, theme.resolveFlag("slot.missing", RaceFlag.YELLOW));
    assertEquals(RaceFlag.WHITE, theme.resolveFlag("slot.empty", RaceFlag.WHITE));
    assertEquals(RaceFlag.CHECKERED, theme.resolveFlag("slot.unknown", RaceFlag.CHECKERED));
  }

  @Test
  public void testGetters() {
    Map<String, String> slots = new HashMap<>();
    slots.put("slot1", "asset1");
    Map<String, AudioConfig> audioSlots = new HashMap<>();
    audioSlots.put("audio1", new AudioConfig("sound", "sound.wav", null));

    Theme theme = new Theme("My Theme", true, slots, audioSlots, "entity-123", "id-123");

    assertEquals("My Theme", theme.getName());
    assertTrue(theme.isDefault());
    assertEquals(1, theme.getSlots().size());
    assertEquals(1, theme.getAudioSlots().size());
    assertEquals("entity-123", theme.getEntityId());
    assertEquals(Theme.DRIVER_STATION_THEME_ID, theme.getDriverStationThemeId());
    assertEquals(Theme.DRIVER_STATION_THEME_ID, theme.getDriverViewThemeId());

    Theme customTheme =
        new Theme(
            "Custom",
            false,
            slots,
            audioSlots,
            "custom-ui-1",
            "ds-theme-99",
            "dv-theme-88",
            "entity-custom",
            "id-custom");
    assertEquals("ds-theme-99", customTheme.getDriverStationThemeId());
    assertEquals("dv-theme-88", customTheme.getDriverViewThemeId());

    Theme built =
        Theme.Builder.from(customTheme)
            .withDriverStationThemeId("ds-override")
            .withDriverViewThemeId("dv-override")
            .withHeatResultsThemeId("hr-override")
            .withRaceResultsThemeId("rr-override")
            .withSeasonResultsThemeId("sr-override")
            .withPredictionResultsThemeId("pr-override")
            .withEloRankingsThemeId("er-override")
            .withDriverResultsThemeId("dr-override")
            .build();
    assertEquals("ds-override", built.getDriverStationThemeId());
    assertEquals("dv-override", built.getDriverViewThemeId());
    assertEquals("hr-override", built.getHeatResultsThemeId());
    assertEquals("rr-override", built.getRaceResultsThemeId());
    assertEquals("sr-override", built.getSeasonResultsThemeId());
    assertEquals("pr-override", built.getPredictionResultsThemeId());
    assertEquals("er-override", built.getEloRankingsThemeId());
    assertEquals("dr-override", built.getDriverResultsThemeId());
    assertEquals("Custom", built.getName());

    Theme copied = Theme.Builder.from(built).build();
    assertEquals("hr-override", copied.getHeatResultsThemeId());
    assertEquals("rr-override", copied.getRaceResultsThemeId());
    assertEquals("sr-override", copied.getSeasonResultsThemeId());
    assertEquals("pr-override", copied.getPredictionResultsThemeId());
    assertEquals("er-override", copied.getEloRankingsThemeId());
    assertEquals("dr-override", copied.getDriverResultsThemeId());

    Theme themeNoId = new Theme("Other", false, null, null, null, null);
    assertFalse(themeNoId.isDefault());
    assertNotNull(themeNoId.getSlots());
    assertNotNull(themeNoId.getAudioSlots());
    assertEquals(Theme.DRIVER_STATION_THEME_ID, themeNoId.getDriverStationThemeId());
    assertEquals(Theme.DRIVER_STATION_THEME_ID, themeNoId.getDriverViewThemeId());
  }

  @Test
  public void testResolveFlag_DatabaseLookup() throws Exception {
    java.io.File tempDir =
        new java.io.File(
            System.getProperty("java.io.tmpdir"), "theme_test_" + System.currentTimeMillis());
    tempDir.mkdirs();
    String rootDir = tempDir.getAbsolutePath() + java.io.File.separator;
    com.antigravity.context.DatabaseContext dbCtx =
        new com.antigravity.context.DatabaseContext("test_db", null, rootDir);

    try {
      dbCtx.ensureTable("assets");
      String insertSql = "INSERT INTO assets (entity_id, json_data) VALUES (?, ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(insertSql)) {
        pstmt.setString(1, "custom-asset-uuid-1");
        pstmt.setString(
            2, "{\"name\":\"custom_checker_pattern.png\",\"url\":\"/assets/custom_chk.png\"}");
        pstmt.executeUpdate();
      }

      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(insertSql)) {
        pstmt.setString(1, "custom-asset-uuid-2");
        pstmt.setString(2, "{\"name\":\"other.png\",\"url\":\"/assets/yellow_caution.png\"}");
        pstmt.executeUpdate();
      }

      Map<String, String> slots = new HashMap<>();
      slots.put("flag.heat_paused", "custom-asset-uuid-1");
      slots.put("flag.racing", "custom-asset-uuid-2");
      slots.put("flag.not_found", "non-existent-uuid");

      Theme theme = new Theme("Custom DB Theme", false, slots, null, "theme-db", "id-db");

      // Resolves to CHECKERED based on asset name in DB
      assertEquals(
          RaceFlag.CHECKERED, theme.resolveFlag("flag.heat_paused", RaceFlag.YELLOW, dbCtx));
      // Resolves to YELLOW based on asset url in DB
      assertEquals(RaceFlag.YELLOW, theme.resolveFlag("flag.racing", RaceFlag.GREEN, dbCtx));
      // Falls back if asset not in DB
      assertEquals(RaceFlag.RED, theme.resolveFlag("flag.not_found", RaceFlag.RED, dbCtx));

      // Test cached resolution: resolves even when dbCtx is null
      assertEquals(
          RaceFlag.CHECKERED, theme.resolveFlag("flag.heat_paused", RaceFlag.YELLOW, null));
      assertEquals(RaceFlag.YELLOW, theme.resolveFlag("flag.racing", RaceFlag.GREEN, null));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
      tempDir.delete();
    }
  }

  @Test
  public void testThemeConstants() {
    assertEquals("default_classic_rc_ai", Theme.DEFAULT_THEME_ID);
    assertEquals("practice_theme_rc_ai", Theme.PRACTICE_THEME_ID);
    assertEquals("default_fuel_theme_rc_ai", Theme.FUEL_THEME_ID);
    assertEquals("driver_station_theme_rc_ai", Theme.DRIVER_STATION_THEME_ID);
  }

  @Test
  public void testLegacyNames() {
    assertTrue(Theme.isLegacyDefaultName(null));
    assertTrue(Theme.isLegacyDefaultName(""));
    assertTrue(Theme.isLegacyDefaultName("default"));
    assertTrue(Theme.isLegacyDefaultName("classic"));
    assertTrue(Theme.isLegacyDefaultName("classic theme"));
    assertTrue(Theme.isLegacyDefaultName("default theme"));
    assertTrue(Theme.isLegacyDefaultName("RaceCoordinator AI"));
    assertTrue(Theme.isLegacyDefaultName("RaceCoordinator AI (Default)"));
    assertTrue(Theme.isLegacyDefaultName("RC AI"));
    assertTrue(Theme.isLegacyDefaultName("RC AI (Default)"));
    assertFalse(Theme.isLegacyDefaultName("Custom Leaderboard Theme"));

    assertTrue(Theme.isLegacyPracticeName(null));
    assertTrue(Theme.isLegacyPracticeName(""));
    assertTrue(Theme.isLegacyPracticeName("practice"));
    assertTrue(Theme.isLegacyPracticeName("practice theme"));
    assertTrue(Theme.isLegacyPracticeName("RaceCoordinator AI (Practice)"));
    assertTrue(Theme.isLegacyPracticeName("RC AI (Practice)"));
    assertFalse(Theme.isLegacyPracticeName("Custom Leaderboard Theme"));

    assertTrue(Theme.isLegacyFuelName(null));
    assertTrue(Theme.isLegacyFuelName(""));
    assertTrue(Theme.isLegacyFuelName("fuel"));
    assertTrue(Theme.isLegacyFuelName("fuel theme"));
    assertTrue(Theme.isLegacyFuelName("RaceCoordinator AI (Fuel)"));
    assertTrue(Theme.isLegacyFuelName("RC AI (Fuel)"));
    assertFalse(Theme.isLegacyFuelName("Custom Leaderboard Theme"));

    assertTrue(Theme.isLegacyDriverStationName(null));
    assertTrue(Theme.isLegacyDriverStationName(""));
    assertTrue(Theme.isLegacyDriverStationName("driver station"));
    assertTrue(Theme.isLegacyDriverStationName("driver station theme"));
    assertTrue(Theme.isLegacyDriverStationName("RaceCoordinator AI (Driver Station)"));
    assertTrue(Theme.isLegacyDriverStationName("RC AI (Driver Station)"));
    assertFalse(Theme.isLegacyDriverStationName("Custom Leaderboard Theme"));
  }

  @Test
  public void testJacksonAliases() throws Exception {
    com.fasterxml.jackson.databind.ObjectMapper mapper =
        new com.fasterxml.jackson.databind.ObjectMapper();
    String jsonWithSnakeCase =
        "{\"@id\":1,\"name\":\"Custom Leaderboard Theme\",\"is_default\":false,\"ui_id\":\"2\",\"entity_id\":\"3\"}";
    Theme theme = mapper.readValue(jsonWithSnakeCase, Theme.class);
    assertEquals("Custom Leaderboard Theme", theme.getName());
    assertEquals("2", theme.getUiId());
    assertEquals("3", theme.getEntityId());
  }

  @Test
  public void testPrewarmFlagCache() throws Exception {
    java.io.File tempDir = java.nio.file.Files.createTempDirectory("theme_test_prewarm").toFile();
    com.antigravity.context.DatabaseContext dbCtx =
        new com.antigravity.context.DatabaseContext(
            "test_db_prewarm", null, tempDir.getAbsolutePath());

    try {
      dbCtx.ensureTable("assets");
      String insertSql = "INSERT INTO assets (entity_id, json_data) VALUES (?, ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(insertSql)) {
        pstmt.setString(1, "custom-asset-uuid-racing");
        pstmt.setString(
            2, "{\"name\":\"super_green_flag.png\",\"url\":\"/assets/super_green.png\"}");
        pstmt.executeUpdate();
      }

      Map<String, String> slots = new HashMap<>();
      slots.put("flag.racing", "custom-asset-uuid-racing");
      slots.put("flag.heat_paused", "default_flag_yellow");
      slots.put("flag.heat_finishing", "default_flag_checkered");

      Theme theme = new Theme("Prewarmed Theme", false, slots, null, "theme-prewarm", "id-prewarm");
      theme.prewarmFlagCache(dbCtx);

      // Verify that all flags resolve even when dbCtx is null because cache was prewarmed
      assertEquals(RaceFlag.GREEN, theme.resolveFlag("flag.racing", RaceFlag.RED, null));
      assertEquals(RaceFlag.YELLOW, theme.resolveFlag("flag.heat_paused", RaceFlag.RED, null));
      assertEquals(
          RaceFlag.CHECKERED, theme.resolveFlag("flag.heat_finishing", RaceFlag.RED, null));
      assertEquals(RaceFlag.RED, theme.resolveFlag("flag.heat_over", RaceFlag.RED, null));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
      tempDir.delete();
    }
  }

  @Test
  public void testPrewarmFlagCacheWithNullOrEmptySlots() {
    Theme emptyTheme = new Theme("Empty Theme", false, null, null, "empty", "empty");
    emptyTheme.prewarmFlagCache(null);
    assertEquals(RaceFlag.GREEN, emptyTheme.resolveFlag("flag.racing", RaceFlag.GREEN, null));

    Theme emptySlotsTheme =
        new Theme("Empty Slots", false, new HashMap<>(), null, "empty", "empty");
    emptySlotsTheme.prewarmFlagCache(null);
    assertEquals(RaceFlag.RED, emptySlotsTheme.resolveFlag("flag.heat_over", RaceFlag.RED, null));
  }

  @Test
  public void testDriverAudioOverrides_GettersAndBuilder() {
    Map<String, AudioConfig> overrides = new HashMap<>();
    overrides.put("lapAudio", new AudioConfig("preset", "custom_beep.wav", null));
    overrides.put("penaltyAudio", new AudioConfig("none", null, null));
    overrides.put(
        "bestLapAudio", new AudioConfig("tts", null, "New best lap for {driver.nickname}"));

    Theme theme =
        new Theme.Builder().withName("Override Theme").withDriverAudioOverrides(overrides).build();

    assertNotNull(theme.getDriverAudioOverrides());
    assertEquals(3, theme.getDriverAudioOverrides().size());
    assertEquals("custom_beep.wav", theme.getDriverAudioOverrides().get("lapAudio").getUrl());
    assertEquals("none", theme.getDriverAudioOverrides().get("penaltyAudio").getType());
    assertEquals("tts", theme.getDriverAudioOverrides().get("bestLapAudio").getType());

    Theme copied = Theme.Builder.from(theme).build();
    assertNotNull(copied.getDriverAudioOverrides());
    assertEquals(3, copied.getDriverAudioOverrides().size());
    assertEquals("custom_beep.wav", copied.getDriverAudioOverrides().get("lapAudio").getUrl());

    // Modifying the map afterwards should not mutate the existing theme
    overrides.put("driftLapAudio", new AudioConfig("preset", "drift.wav", null));
    assertEquals(3, theme.getDriverAudioOverrides().size());
  }

  @Test
  public void testDriverAudioOverrides_JsonSerialization() throws Exception {
    com.fasterxml.jackson.databind.ObjectMapper mapper =
        new com.fasterxml.jackson.databind.ObjectMapper();

    Map<String, AudioConfig> overrides = new HashMap<>();
    overrides.put("lapAudio", new AudioConfig("preset", "beep.wav", null));
    overrides.put("driftLapAudio", new AudioConfig("tts", null, "Nice drift!"));

    Theme theme =
        new Theme.Builder()
            .withName("Serialized Theme")
            .withDriverAudioOverrides(overrides)
            .build();

    String json = mapper.writeValueAsString(theme);
    assertTrue(json.contains("driver_audio_overrides"));
    assertTrue(json.contains("beep.wav"));

    Theme deserialized = mapper.readValue(json, Theme.class);
    assertNotNull(deserialized.getDriverAudioOverrides());
    assertEquals(2, deserialized.getDriverAudioOverrides().size());
    assertEquals("preset", deserialized.getDriverAudioOverrides().get("lapAudio").getType());
    assertEquals("beep.wav", deserialized.getDriverAudioOverrides().get("lapAudio").getUrl());
    assertEquals("tts", deserialized.getDriverAudioOverrides().get("driftLapAudio").getType());
    assertEquals(
        "Nice drift!", deserialized.getDriverAudioOverrides().get("driftLapAudio").getText());
  }
}
