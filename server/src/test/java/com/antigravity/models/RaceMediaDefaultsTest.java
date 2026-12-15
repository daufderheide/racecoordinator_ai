package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.proto.RaceFlag;
import java.util.HashMap;
import java.util.Map;
import org.junit.Test;

public class RaceMediaDefaultsTest {

  @Test
  public void testFactoryLayoutMappingForLegacyThemes() {
    assertEquals(
        CustomUI.DEFAULT_UI_ID,
        RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(
            RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID));
    assertEquals(
        CustomUI.PRACTICE_UI_ID,
        RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(
            RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID));
    assertEquals(
        CustomUI.FUEL_UI_ID,
        RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(
            RaceMediaDefaults.LEGACY_FUEL_THEME_ID));
    assertNull(RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId("unknown_theme"));
  }

  @Test
  public void testDefaultsAndResolveFlag() {
    Map<String, String> slots = RaceMediaDefaults.createDefaultSlots();
    assertEquals("default_flag_green", slots.get("flag.racing"));
    assertEquals("default_fuel_gauge", slots.get("gauge.fuel"));

    Map<String, AudioConfig> audioSlots = RaceMediaDefaults.createDefaultAudioSlots();
    assertEquals("default_countdown", audioSlots.get("audio.countdown").getUrl());
    assertEquals("default_laps_left", audioSlots.get("audio.laps_left").getUrl());

    assertEquals(
        RaceFlag.GREEN,
        RaceMediaDefaults.resolveFlag(slots, "flag.racing", RaceFlag.RED, null, null));
    assertEquals(
        RaceFlag.CHECKERED,
        RaceMediaDefaults.resolveFlag(new HashMap<>(), "missing", RaceFlag.CHECKERED, null, null));
  }

  @Test
  public void testMigrateLegacySlotsAndBackfill() {
    Map<String, String> legacy = new HashMap<>();
    legacy.put("flag.green", "my_green");
    legacy.put("flag.yellow", "my_yellow");
    legacy.put("flag.red", "my_red");
    legacy.put("flag.white", "my_white");
    legacy.put("flag.yellowgreen", "my_gy");
    legacy.put("flag.checkered", "my_chk");
    legacy.put("flag.black", "my_blk");

    assertTrue(RaceMediaDefaults.migrateLegacySlots(legacy, false));
    assertEquals("my_green", legacy.get("flag.racing"));
    assertEquals("my_yellow", legacy.get("flag.heat_paused"));
    assertEquals("my_red", legacy.get("flag.heat_over"));
    assertEquals("my_white", legacy.get("flag.one_lap_to_go"));
    assertEquals("my_gy", legacy.get("flag.warmup"));
    assertEquals("my_chk", legacy.get("flag.race_over"));
    assertEquals("my_blk", legacy.get("flag.penalty"));
    assertFalse(RaceMediaDefaults.migrateLegacySlots(legacy, false));

    Map<String, AudioConfig> partialAudio = new HashMap<>();
    assertTrue(RaceMediaDefaults.populateMissingDefaultAudioSlots(partialAudio));
    assertNotNull(partialAudio.get("audio.countdown"));
    assertFalse(RaceMediaDefaults.populateMissingDefaultAudioSlots(partialAudio));
  }
}
