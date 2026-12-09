package com.antigravity.importer;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.ThemeImporter.ParsedThemePackage;
import com.antigravity.importer.model.ThemePackage;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Theme;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.SaveAudioSetEntry;
import com.antigravity.proto.SaveImageSetEntry;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
import com.google.protobuf.ByteString;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ThemeExportImportTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext sourceDb;
  private AssetService sourceAssets;
  private SqliteRepository<Theme> sourceThemeRepo;
  private SqliteRepository<CustomUI> sourceUiRepo;

  private DatabaseContext targetDb;
  private AssetService targetAssets;
  private SqliteRepository<Theme> targetThemeRepo;
  private SqliteRepository<CustomUI> targetUiRepo;

  @Before
  public void setUp() throws Exception {
    String srcRoot = tempFolder.newFolder("src_root").getAbsolutePath() + File.separator;
    sourceDb = new DatabaseContext("src_db", null, srcRoot);
    String srcAssetsDir = new File(new File(srcRoot, "src_db"), "assets").getAbsolutePath();
    sourceAssets = new AssetService(sourceDb, srcAssetsDir);
    sourceThemeRepo = new SqliteRepository<>(sourceDb, "themes", Theme.class);
    sourceUiRepo = new SqliteRepository<>(sourceDb, "custom_uis", CustomUI.class);

    String dstRoot = tempFolder.newFolder("dst_root").getAbsolutePath() + File.separator;
    targetDb = new DatabaseContext("dst_db", null, dstRoot);
    String dstAssetsDir = new File(new File(dstRoot, "dst_db"), "assets").getAbsolutePath();
    targetAssets = new AssetService(targetDb, dstAssetsDir);
    targetThemeRepo = new SqliteRepository<>(targetDb, "themes", Theme.class);
    targetUiRepo = new SqliteRepository<>(targetDb, "custom_uis", CustomUI.class);
  }

  @After
  public void tearDown() {
    closeDb(sourceDb);
    closeDb(targetDb);
  }

  private void closeDb(DatabaseContext db) {
    if (db != null && db.getConnection() != null) {
      try {
        db.getConnection().close();
      } catch (Exception ignored) {
      }
    }
  }

  @Test
  public void testExportAndImportThemeWithCustomAndDefaultAssets() throws Exception {
    // Prepare custom UI in both DBs (matched by name when ID differs)
    CustomUI srcUi =
        new CustomUI("Club Layout", false, "{}", "[]", "{}", "{}", "{}", "{}", "ui_src_1", null);
    sourceUiRepo.save(srcUi);
    CustomUI dstUi =
        new CustomUI("Club Layout", false, "{}", "[]", "{}", "{}", "{}", "{}", "ui_dst_9", null);
    targetUiRepo.save(dstUi);

    // Custom single image, custom image_set, custom sound, custom audio_set
    byte[] flagBytes = "PNG_CUSTOM_FLAG".getBytes(StandardCharsets.UTF_8);
    AssetMessage customFlag = sourceAssets.saveAsset("Custom Green Flag", "image", flagBytes);

    byte[] gauge100 = "FUEL_100".getBytes(StandardCharsets.UTF_8);
    byte[] gauge0 = "FUEL_0".getBytes(StandardCharsets.UTF_8);
    AssetMessage customFuelSet =
        sourceAssets.saveImageSet(
            null,
            "Custom Fuel Gauge",
            Arrays.asList(
                SaveImageSetEntry.newBuilder()
                    .setName("full.png")
                    .setPercentage(100)
                    .setData(ByteString.copyFrom(gauge100))
                    .build(),
                SaveImageSetEntry.newBuilder()
                    .setName("empty.png")
                    .setPercentage(0)
                    .setData(ByteString.copyFrom(gauge0))
                    .build()));

    byte[] customBeepBytes = "WAV_CUSTOM_BEEP".getBytes(StandardCharsets.UTF_8);
    AssetMessage customSound = sourceAssets.saveAsset("Custom Horn", "audio", customBeepBytes);

    byte[] countdown1Bytes = "WAV_CD_1".getBytes(StandardCharsets.UTF_8);
    AssetMessage customAudioSet =
        sourceAssets.saveAudioSet(
            null,
            "Custom Countdown",
            Arrays.asList(
                SaveAudioSetEntry.newBuilder()
                    .setName("One")
                    .setTimeSeconds(1.0f)
                    .setType("preset")
                    .setData(ByteString.copyFrom(countdown1Bytes))
                    .setTriggerMode("remaining")
                    .build(),
                SaveAudioSetEntry.newBuilder()
                    .setName("Go TTS")
                    .setTimeSeconds(0.0f)
                    .setType("tts")
                    .setText("Go!")
                    .setTriggerMode("remaining")
                    .build()));

    Map<String, String> slots = new HashMap<>();
    slots.put("flag.racing", customFlag.getModel().getEntityId());
    slots.put("flag.heat_paused", "default_flag_yellow"); // default image asset
    slots.put("gauge.fuel", customFuelSet.getModel().getEntityId());

    Map<String, AudioConfig> audioSlots = new HashMap<>();
    audioSlots.put(
        "audio.yellowflag", new AudioConfig("preset", customSound.getModel().getEntityId(), null));
    audioSlots.put(
        "audio.countdown",
        new AudioConfig("audio_set", customAudioSet.getModel().getEntityId(), null));
    audioSlots.put("audio.min_lap_time", new AudioConfig("tts", null, "Too fast {driver}"));

    Map<String, AudioConfig> driverOverrides = new HashMap<>();
    driverOverrides.put(
        "lapAudio", new AudioConfig("preset", customSound.getModel().getEntityId(), null));
    driverOverrides.put("bestLapAudio", new AudioConfig("none", null, null));

    Theme sourceTheme =
        new Theme(
            "Pro Championship",
            false,
            slots,
            audioSlots,
            driverOverrides,
            "ui_src_1",
            Theme.DRIVER_STATION_THEME_ID,
            Theme.DRIVER_STATION_THEME_ID,
            Collections.singletonList("theme_src_1"),
            "theme_src_1",
            null);
    sourceThemeRepo.save(sourceTheme);

    ThemeExporter exporter =
        new ThemeExporter(sourceDb, sourceAssets, sourceThemeRepo, sourceUiRepo);
    byte[] zipBytes = exporter.exportThemeZip(sourceTheme);
    assertNotNull(zipBytes);
    assertTrue(zipBytes.length > 0);

    // Verify ZIP entries contain theme.json and media files
    boolean hasThemeJson = false;
    int mediaEntries = 0;
    try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
      ZipEntry ze;
      while ((ze = zis.getNextEntry()) != null) {
        if ("theme.json".equals(ze.getName())) {
          hasThemeJson = true;
        } else if (ze.getName().startsWith("images/") || ze.getName().startsWith("audio/")) {
          mediaEntries++;
        }
        zis.closeEntry();
      }
    }
    assertTrue(hasThemeJson);
    assertTrue(mediaEntries >= 5);

    // Import into clean target DB (does NOT even have default assets backfilled yet)
    ThemeImporter importer =
        new ThemeImporter(targetDb, targetAssets, targetThemeRepo, targetUiRepo);
    ParsedThemePackage parsed =
        importer.parsePackage(new ByteArrayInputStream(zipBytes), "pro.zip");
    Theme imported = importer.importTheme(parsed, null, null);

    assertNotNull(imported);
    assertEquals("Pro Championship", imported.getName());
    assertFalse(imported.isDefault());
    assertEquals("ui_dst_9", imported.getUiId());

    // Verify all assets were added to target AssetService (Asset Manager) and slots remapped
    String newFlagId = imported.getSlots().get("flag.racing");
    assertNotNull(newFlagId);
    assertNotEquals(customFlag.getModel().getEntityId(), newFlagId);
    AssetMessage importedFlag = targetAssets.getAssetById(newFlagId);
    assertNotNull(importedFlag);
    assertEquals("Custom Green Flag", importedFlag.getName());
    assertEquals("image", importedFlag.getType());

    String newYellowId = imported.getSlots().get("flag.heat_paused");
    assertNotNull(newYellowId);
    AssetMessage importedYellow = targetAssets.getAssetById(newYellowId);
    assertNotNull(importedYellow);
    assertEquals("Yellow Flag", importedYellow.getName());

    String newFuelId = imported.getSlots().get("gauge.fuel");
    assertNotNull(newFuelId);
    AssetMessage importedFuelSet = targetAssets.getAssetById(newFuelId);
    assertNotNull(importedFuelSet);
    assertEquals("image_set", importedFuelSet.getType());
    assertEquals(2, importedFuelSet.getImagesCount());
    assertEquals(100, importedFuelSet.getImages(0).getPercentage());

    String newSoundId = imported.getAudioSlots().get("audio.yellowflag").getUrl();
    assertNotNull(newSoundId);
    AssetMessage importedSound = targetAssets.getAssetById(newSoundId);
    assertNotNull(importedSound);
    assertEquals("Custom Horn", importedSound.getName());
    assertEquals("audio", importedSound.getType());

    // Driver override pointing to the same sound should reuse the deduplicated asset ID
    assertEquals(newSoundId, imported.getDriverAudioOverrides().get("lapAudio").getUrl());
    assertEquals("none", imported.getDriverAudioOverrides().get("bestLapAudio").getType());
    assertEquals("Too fast {driver}", imported.getAudioSlots().get("audio.min_lap_time").getText());

    String newAudioSetId = imported.getAudioSlots().get("audio.countdown").getUrl();
    assertNotNull(newAudioSetId);
    AssetMessage importedAudioSet = targetAssets.getAssetById(newAudioSetId);
    assertNotNull(importedAudioSet);
    assertEquals("audio_set", importedAudioSet.getType());
    assertEquals(2, importedAudioSet.getAudioEntriesCount());
    assertEquals("tts", importedAudioSet.getAudioEntries(1).getType());
    assertEquals("Go!", importedAudioSet.getAudioEntries(1).getText());

    // Re-importing with AUTO_RENAME should deduplicate existing assets without creating duplicates
    int assetCountBefore = targetAssets.getAllAssets().size();
    ParsedThemePackage parsed2 =
        importer.parsePackage(new ByteArrayInputStream(zipBytes), "pro.zip");
    Theme importedCopy = importer.importTheme(parsed2, "AUTO_RENAME", null);
    assertEquals("Pro Championship (1)", importedCopy.getName());
    assertEquals(assetCountBefore, targetAssets.getAllAssets().size());
    assertEquals(newFlagId, importedCopy.getSlots().get("flag.racing"));
    assertEquals(newFuelId, importedCopy.getSlots().get("gauge.fuel"));
    assertEquals(newAudioSetId, importedCopy.getAudioSlots().get("audio.countdown").getUrl());
  }

  @Test
  public void testExportDefaultThemeIncludesDefaultAssetsAndFuelGauge() throws Exception {
    sourceAssets.backfillDefaults();
    Theme defaultTheme =
        new Theme(
            Theme.DEFAULT_THEME_NAME,
            true,
            new HashMap<String, String>() {
              {
                put("flag.racing", "default_flag_green");
                put("lamp.green", "default_start_green");
                put("gauge.fuel", "default_fuel_gauge");
              }
            },
            new HashMap<String, AudioConfig>() {
              {
                put("audio.countdown", new AudioConfig("audio_set", "default_countdown", null));
                put("audio.yellowflag", new AudioConfig("preset", "default_yellow_flag", null));
              }
            },
            Theme.DEFAULT_THEME_ID,
            null);

    ThemeExporter exporter =
        new ThemeExporter(sourceDb, sourceAssets, sourceThemeRepo, sourceUiRepo);
    byte[] zipBytes = exporter.exportThemeZip(defaultTheme);

    ThemeImporter importer =
        new ThemeImporter(targetDb, targetAssets, targetThemeRepo, targetUiRepo);
    ParsedThemePackage parsed =
        importer.parsePackage(new ByteArrayInputStream(zipBytes), "default_theme.zip");
    ThemePackage pkg = parsed.getThemePackage();
    assertEquals("THEME", pkg.getPackageType());
    assertTrue(pkg.getAssets().size() >= 5);

    // Import into target DB which ALREADY has defaults backfilled -> reuses default IDs
    // and auto-renames because backfillDefaults() also seeded "RC AI"!
    targetAssets.backfillDefaults();
    int beforeCount = targetAssets.getAllAssets().size();
    Theme imported = importer.importTheme(parsed, null, null);
    assertEquals("RC AI (1)", imported.getName());
    assertFalse(imported.isDefault());
    assertEquals("default_flag_green", imported.getSlots().get("flag.racing"));
    assertEquals("default_fuel_gauge", imported.getSlots().get("gauge.fuel"));
    assertEquals("default_countdown", imported.getAudioSlots().get("audio.countdown").getUrl());
    assertEquals("default_yellow_flag", imported.getAudioSlots().get("audio.yellowflag").getUrl());
    assertEquals(beforeCount, targetAssets.getAllAssets().size());
  }

  @Test
  public void testImportOverwritePreservesIdAndDefaultFlag() throws Exception {
    Theme existing =
        new Theme(
            "My Theme",
            false,
            Collections.singletonMap("flag.racing", "old_flag"),
            new HashMap<>(),
            "seq_42",
            null);
    targetThemeRepo.save(existing);

    byte[] flagBytes = "NEW_FLAG".getBytes(StandardCharsets.UTF_8);
    AssetMessage customFlag = sourceAssets.saveAsset("New Flag", "image", flagBytes);
    Theme incoming =
        new Theme(
            "My Theme",
            true,
            Collections.singletonMap("flag.racing", customFlag.getModel().getEntityId()),
            new HashMap<>(),
            "remote_1",
            null);

    ThemeExporter exporter =
        new ThemeExporter(sourceDb, sourceAssets, sourceThemeRepo, sourceUiRepo);
    byte[] zipBytes = exporter.exportThemeZip(incoming);

    ThemeImporter importer =
        new ThemeImporter(targetDb, targetAssets, targetThemeRepo, targetUiRepo);
    ParsedThemePackage parsed =
        importer.parsePackage(new ByteArrayInputStream(zipBytes), "my_theme.zip");
    Theme overwritten = importer.importTheme(parsed, "OVERWRITE", null);

    assertEquals("seq_42", overwritten.getEntityId());
    assertEquals("My Theme", overwritten.getName());
    assertFalse(overwritten.isDefault());
    assertNotEquals("old_flag", overwritten.getSlots().get("flag.racing"));
    List<Theme> all = targetThemeRepo.findAll();
    assertEquals(1, all.size());
  }
}
