package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.proto.AssetMessage;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.ImageIO;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class AssetDefaultsInitializerTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext databaseContext;
  private AssetService assetService;
  private AssetDefaultsInitializer initializer;
  private String assetsDir;

  @Before
  public void setup() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    databaseContext = new DatabaseContext("test_db", null, rootDir);
    assetsDir = tempFolder.newFolder("assets").getAbsolutePath();

    assetService = new AssetService(databaseContext, assetsDir);
    initializer = new AssetDefaultsInitializer(assetService);
  }

  @After
  public void teardown() throws IOException {
    if (databaseContext != null && databaseContext.getConnection() != null) {
      try {
        databaseContext.getConnection().close();
      } catch (Exception ignored) {
      }
    }
  }

  @Test
  public void testBackfillDefaults_AddsRcAiFlagsAndFuelGauges() {
    initializer.backfillDefaults();

    for (String style : new String[] {"neon", "crossed", "panel"}) {
      for (String colour :
          new String[] {"green", "yellow", "red", "white", "checkered", "black", "green_yellow"}) {
        AssetMessage flag = assetService.getAssetById("default_flag_" + style + "_" + colour);
        assertNotNull("Flag " + style + " " + colour + " should be backfilled", flag);
        assertEquals("image", flag.getType());
      }
    }
    for (String style : new String[] {"dial", "tank", "ring"}) {
      AssetMessage set = assetService.getAssetById("default_fuel_gauge_" + style);
      assertNotNull("Fuel gauge " + style + " should be backfilled", set);
      assertEquals("image_set", set.getType());
      assertEquals(11, set.getImagesCount());
    }
    // The original gauge is still there and still the default.
    assertNotNull(assetService.getAssetById("default_fuel_gauge"));
  }

  @Test
  public void testBackfillDefaults() {
    initializer.backfillDefaults();

    AssetMessage countdown = assetService.getAssetById("default_countdown");
    assertNotNull("Default countdown audio set should be backfilled", countdown);

    AssetMessage secondsLeft = assetService.getAssetById("default_seconds_left");
    assertNotNull("Default seconds left audio set should be backfilled", secondsLeft);

    AssetMessage fuelGauge = assetService.getAssetById("default_fuel_gauge");
    assertNotNull("Default fuel gauge image set should be backfilled", fuelGauge);

    AssetMessage pitIn = assetService.getAssetById("default_pit_in");
    assertNotNull("Default pit in audio asset should be backfilled", pitIn);

    AssetMessage fuelLevel = assetService.getAssetById("default_fuel_level");
    assertNotNull("Default fuel level audio set should be backfilled", fuelLevel);
    assertEquals("audio_set", fuelLevel.getType());
    assertEquals(3, fuelLevel.getAudioEntriesCount());

    AssetMessage lapsLeft = assetService.getAssetById("default_laps_left");
    assertNotNull("Default laps left audio set should be backfilled", lapsLeft);
    assertEquals("audio_set", lapsLeft.getType());
    assertEquals(4, lapsLeft.getAudioEntriesCount());
    assertEquals("20 laps to go", lapsLeft.getAudioEntries(0).getName());
    assertEquals("tts", lapsLeft.getAudioEntries(0).getType());
    assertEquals("Final Lap", lapsLeft.getAudioEntries(3).getName());
    assertEquals("tts", lapsLeft.getAudioEntries(3).getType());

    AssetMessage autoStart = assetService.getAssetById("default_auto_start");
    assertNotNull("Default auto start audio set should be backfilled", autoStart);
    assertEquals("audio_set", autoStart.getType());
    assertEquals(6, autoStart.getAudioEntriesCount());
    assertEquals("Heat starts in 10 minutes", autoStart.getAudioEntries(0).getName());
    assertEquals("tts", autoStart.getAudioEntries(0).getType());
    assertEquals("Heat Starts in 10 seconds", autoStart.getAudioEntries(5).getName());
    assertEquals("tts", autoStart.getAudioEntries(5).getType());

    AssetMessage autoAdvance = assetService.getAssetById("default_auto_advance");
    assertNotNull("Default auto advance audio set should be backfilled", autoAdvance);
    assertEquals("audio_set", autoAdvance.getType());
    assertEquals(6, autoAdvance.getAudioEntriesCount());
    assertEquals("Heat advances in 10 minutes", autoAdvance.getAudioEntries(0).getName());
    assertEquals("tts", autoAdvance.getAudioEntries(0).getType());
    assertEquals("Heat advances in 10 seconds", autoAdvance.getAudioEntries(5).getName());
    assertEquals("tts", autoAdvance.getAudioEntries(5).getType());
  }

  @Test
  public void testBackfillDefaultsIdempotent() {
    initializer.backfillDefaults();
    initializer.backfillDefaults();

    AssetMessage countdown = assetService.getAssetById("default_countdown");
    assertNotNull("Default countdown audio set should still exist", countdown);
  }

  @Test
  public void testBackfillDefaults_RecreatesMissingPhysicalFiles() {
    initializer.backfillDefaults();

    File helmetFile = new File(assetsDir, "default_black-blue_Helmet_Black-Blue");
    assertTrue("Default helmet file should exist on disk", helmetFile.exists());

    // Simulate accidental deletion / missing physical file on disk
    assertTrue("Should successfully delete physical file", helmetFile.delete());
    assertTrue("Physical file should now be deleted", !helmetFile.exists());

    // Running backfillDefaults again should self-heal and restore the physical file
    initializer.backfillDefaults();
    assertTrue("Physical file should be recreated by backfillDefaults", helmetFile.exists());
    assertTrue("Recreated file should have non-zero size", helmetFile.length() > 0);
  }

  @Test
  public void testBackfillDefaults_UpdatesOutdatedPhysicalFiles() throws Exception {
    initializer.backfillDefaults();

    File lampFile = new File(assetsDir, "default_start_red_dim_Start_Lamp_Dim");
    assertTrue("Start lamp file should exist on disk", lampFile.exists());
    long originalLength = lampFile.length();

    // Simulate an outdated/stale file from an older database version
    java.nio.file.Files.write(lampFile.toPath(), new byte[] {1, 2, 3, 4, 5});
    assertEquals(5, lampFile.length());

    // Running backfillDefaults should detect the mismatch and update to the current bundled default
    // asset
    initializer.backfillDefaults();
    assertEquals(
        "Outdated default asset file should be restored to correct size",
        originalLength,
        lampFile.length());
  }

  @Test
  public void testDefaultResourcePathHelper() {
    String path1 = AssetDefaultsInitializer.getDefaultResourcePath("default_black-blue");
    assertNotNull("Should find resource for default_black-blue", path1);

    String path2 =
        AssetDefaultsInitializer.getDefaultResourcePath("default_black-blue_Helmet_Black-Blue");
    assertNotNull("Should find resource for default_black-blue_Helmet_Black-Blue", path2);

    String path3 = AssetDefaultsInitializer.getDefaultResourcePath("beep.wav");
    assertNotNull("Should find direct resource beep.wav", path3);
  }

  @Test
  public void testDefaultStartLampsAlignmentAndPixelParity() throws Exception {
    BufferedImage redDim;
    BufferedImage redOn;
    BufferedImage green;
    try (InputStream is1 = getClass().getResourceAsStream("/defaults/start_red_dim.png");
        InputStream is2 = getClass().getResourceAsStream("/defaults/start_red_on.png");
        InputStream is3 = getClass().getResourceAsStream("/defaults/start_green.png")) {
      assertNotNull("start_red_dim.png resource should exist", is1);
      assertNotNull("start_red_on.png resource should exist", is2);
      assertNotNull("start_green.png resource should exist", is3);
      redDim = ImageIO.read(is1);
      redOn = ImageIO.read(is2);
      green = ImageIO.read(is3);
    }

    assertNotNull(redDim);
    assertNotNull(redOn);
    assertNotNull(green);
    assertEquals(152, redDim.getWidth());
    assertEquals(152, redDim.getHeight());
    assertEquals(redDim.getWidth(), redOn.getWidth());
    assertEquals(redDim.getHeight(), redOn.getHeight());
    assertEquals(redDim.getWidth(), green.getWidth());
    assertEquals(redDim.getHeight(), green.getHeight());

    int minX = 152;
    int maxX = 0;
    int minY = 152;
    int maxY = 0;

    for (int y = 0; y < 152; y++) {
      for (int x = 0; x < 152; x++) {
        int aDim = (redDim.getRGB(x, y) >> 24) & 0xFF;
        int aOn = (redOn.getRGB(x, y) >> 24) & 0xFF;
        int aGreen = (green.getRGB(x, y) >> 24) & 0xFF;

        assertEquals(
            "Alpha channel transparency mismatch at (" + x + "," + y + ")", (aDim > 0), (aOn > 0));
        assertEquals(
            "Alpha channel transparency mismatch at (" + x + "," + y + ")",
            (aDim > 0),
            (aGreen > 0));

        if (aDim > 0) {
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }

        double dist = Math.hypot(x - 75.5, y - 76.0);
        if (dist >= 64.0) {
          assertEquals(
              "Outer bezel mismatch between red_dim and green at (" + x + "," + y + ")",
              green.getRGB(x, y),
              redDim.getRGB(x, y));
          assertEquals(
              "Outer bezel mismatch between red_on and green at (" + x + "," + y + ")",
              green.getRGB(x, y),
              redOn.getRGB(x, y));
        }
      }
    }

    assertEquals(2, minX);
    assertEquals(149, maxX);
    assertEquals(2, minY);
    assertEquals(150, maxY);
  }
}
