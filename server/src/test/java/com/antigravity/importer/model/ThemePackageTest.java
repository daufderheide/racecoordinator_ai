package com.antigravity.importer.model;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.importer.model.ThemePackage.AudioSetItem;
import com.antigravity.importer.model.ThemePackage.ImageSetItem;
import com.antigravity.importer.model.ThemePackage.ThemeAssetEntry;
import com.antigravity.models.Theme;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.junit.Test;

public class ThemePackageTest {

  private final ObjectMapper objectMapper = new ObjectMapper();

  @Test
  public void testDefaultsAndConstructors() {
    ThemePackage emptyPkg = new ThemePackage();
    assertEquals(1, emptyPkg.getFormatVersion());
    assertEquals("THEME", emptyPkg.getPackageType());
    assertEquals("", emptyPkg.getCreatedByAppVersion());
    assertNotNull(emptyPkg.getCompanionThemeNames());
    assertTrue(emptyPkg.getCompanionThemeNames().isEmpty());
    assertNotNull(emptyPkg.getAssets());
    assertTrue(emptyPkg.getAssets().isEmpty());

    Theme theme = new Theme("Pro", false, new HashMap<>(), new HashMap<>(), "t1", null);
    emptyPkg.setTheme(theme);
    assertEquals(theme, emptyPkg.getTheme());

    ImageSetItem imgItem = new ImageSetItem("full.png", 100, "images/full.png", "hash_img");
    AudioSetItem audioItem =
        new AudioSetItem("One", 1.5f, "preset", "Go", 50, "remaining", "audio/one.wav", "hash_aud");
    ThemeAssetEntry assetEntry =
        new ThemeAssetEntry(
            "a1",
            "Green Flag",
            "image",
            true,
            "images/flag.png",
            "hash_flag",
            Collections.singletonList(imgItem),
            Collections.singletonList(audioItem));

    Map<String, String> companions = Collections.singletonMap("c1", "Companion");
    ThemePackage pkg =
        new ThemePackage(
            2,
            "THEME",
            "1.2.3",
            theme,
            "Club UI",
            "DS Theme",
            "DV Theme",
            companions,
            Collections.singletonList(assetEntry));

    assertEquals(2, pkg.getFormatVersion());
    assertEquals("THEME", pkg.getPackageType());
    assertEquals("1.2.3", pkg.getCreatedByAppVersion());
    assertEquals("Club UI", pkg.getUiName());
    assertEquals("DS Theme", pkg.getDriverStationThemeName());
    assertEquals("DV Theme", pkg.getDriverViewThemeName());
    assertEquals("Companion", pkg.getCompanionThemeNames().get("c1"));
    assertEquals(1, pkg.getAssets().size());

    ThemeAssetEntry entry = pkg.getAssets().get(0);
    assertEquals("a1", entry.getOriginalId());
    assertEquals("Green Flag", entry.getName());
    assertEquals("image", entry.getType());
    assertTrue(entry.isDefault());
    assertEquals("images/flag.png", entry.getZipEntry());
    assertEquals("hash_flag", entry.getHash());
    assertEquals(1, entry.getImages().size());
    assertEquals("full.png", entry.getImages().get(0).getName());
    assertEquals(100, entry.getImages().get(0).getPercentage());
    assertEquals("images/full.png", entry.getImages().get(0).getZipEntry());
    assertEquals("hash_img", entry.getImages().get(0).getHash());
    assertEquals(1, entry.getAudioEntries().size());
    assertEquals("One", entry.getAudioEntries().get(0).getName());
    assertEquals(1.5f, entry.getAudioEntries().get(0).getTimeSeconds(), 0.001f);
    assertEquals("preset", entry.getAudioEntries().get(0).getType());
    assertEquals("Go", entry.getAudioEntries().get(0).getText());
    assertEquals(50, entry.getAudioEntries().get(0).getPercentage());
    assertEquals("remaining", entry.getAudioEntries().get(0).getTriggerMode());
    assertEquals("audio/one.wav", entry.getAudioEntries().get(0).getZipEntry());
    assertEquals("hash_aud", entry.getAudioEntries().get(0).getHash());
  }

  @Test
  public void testJsonSerializationRoundTrip() throws Exception {
    Theme theme = new Theme("RoundTrip", false, new HashMap<>(), new HashMap<>(), "t_rt", null);
    ThemeAssetEntry assetEntry =
        new ThemeAssetEntry(
            "a2", "Beep", "audio", false, "audio/beep.wav", "h2", null, Collections.emptyList());
    ThemePackage pkg =
        new ThemePackage(
            1,
            "THEME",
            "1.0.0",
            theme,
            "Default",
            null,
            null,
            null,
            Collections.singletonList(assetEntry));

    String json = objectMapper.writeValueAsString(pkg);
    ThemePackage deserialized = objectMapper.readValue(json, ThemePackage.class);

    assertEquals(1, deserialized.getFormatVersion());
    assertEquals("THEME", deserialized.getPackageType());
    assertEquals("1.0.0", deserialized.getCreatedByAppVersion());
    assertEquals("Default", deserialized.getUiName());
    assertEquals("RoundTrip", deserialized.getTheme().getName());
    assertEquals(1, deserialized.getAssets().size());
    assertFalse(deserialized.getAssets().get(0).isDefault());
  }
}
