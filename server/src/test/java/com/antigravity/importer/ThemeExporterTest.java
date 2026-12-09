package com.antigravity.importer;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.model.ThemePackage;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Theme;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.SaveAudioSetEntry;
import com.antigravity.proto.SaveImageSetEntry;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.protobuf.ByteString;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ThemeExporterTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext sourceDb;
  private AssetService sourceAssets;
  private SqliteRepository<Theme> sourceThemeRepo;
  private SqliteRepository<CustomUI> sourceUiRepo;
  private ThemeExporter exporter;

  @Before
  public void setUp() throws Exception {
    String srcRoot = tempFolder.newFolder("src_root").getAbsolutePath() + File.separator;
    sourceDb = new DatabaseContext("src_db", null, srcRoot);
    String srcAssetsDir = new File(new File(srcRoot, "src_db"), "assets").getAbsolutePath();
    sourceAssets = new AssetService(sourceDb, srcAssetsDir);
    sourceThemeRepo = new SqliteRepository<>(sourceDb, "themes", Theme.class);
    sourceUiRepo = new SqliteRepository<>(sourceDb, "custom_uis", CustomUI.class);
    exporter = new ThemeExporter(sourceDb, sourceAssets, sourceThemeRepo, sourceUiRepo);
  }

  @After
  public void tearDown() {
    if (sourceDb != null && sourceDb.getConnection() != null) {
      try {
        sourceDb.getConnection().close();
      } catch (Exception ignored) {
      }
    }
  }

  @Test(expected = IllegalArgumentException.class)
  public void testExportNullThemeThrows() throws Exception {
    exporter.exportThemeZip(null);
  }

  @Test
  public void testExportThemeZipContainsThemeJsonAndBundledMedia() throws Exception {
    CustomUI srcUi =
        new CustomUI("Club Layout", false, "{}", "[]", "{}", "{}", "{}", "{}", "ui_src_1", null);
    sourceUiRepo.save(srcUi);

    AssetMessage customFlag =
        sourceAssets.saveAsset(
            "Custom Green Flag", "image", "PNG_CUSTOM_FLAG".getBytes(StandardCharsets.UTF_8));
    AssetMessage customFuelSet =
        sourceAssets.saveImageSet(
            null,
            "Custom Fuel Gauge",
            Arrays.asList(
                SaveImageSetEntry.newBuilder()
                    .setName("full.png")
                    .setPercentage(100)
                    .setData(ByteString.copyFrom("FUEL_100".getBytes(StandardCharsets.UTF_8)))
                    .build(),
                SaveImageSetEntry.newBuilder()
                    .setName("empty.png")
                    .setPercentage(0)
                    .setData(ByteString.copyFrom("FUEL_0".getBytes(StandardCharsets.UTF_8)))
                    .build()));
    AssetMessage customSound =
        sourceAssets.saveAsset(
            "Custom Horn", "audio", "WAV_CUSTOM_BEEP".getBytes(StandardCharsets.UTF_8));
    AssetMessage customAudioSet =
        sourceAssets.saveAudioSet(
            null,
            "Custom Countdown",
            Arrays.asList(
                SaveAudioSetEntry.newBuilder()
                    .setName("One")
                    .setTimeSeconds(1.0f)
                    .setType("preset")
                    .setData(ByteString.copyFrom("WAV_CD_1".getBytes(StandardCharsets.UTF_8)))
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
    slots.put("flag.heat_paused", "default_flag_yellow");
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

    byte[] zipBytes = exporter.exportThemeZip(sourceTheme);
    assertNotNull(zipBytes);
    assertTrue(zipBytes.length > 0);

    byte[] themeJsonBytes = null;
    int mediaEntries = 0;
    try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
      ZipEntry ze;
      while ((ze = zis.getNextEntry()) != null) {
        if ("theme.json".equals(ze.getName())) {
          ByteArrayOutputStream out = new ByteArrayOutputStream();
          byte[] buf = new byte[1024];
          int len;
          while ((len = zis.read(buf)) > 0) {
            out.write(buf, 0, len);
          }
          themeJsonBytes = out.toByteArray();
        } else if (ze.getName().startsWith("images/") || ze.getName().startsWith("audio/")) {
          mediaEntries++;
        }
        zis.closeEntry();
      }
    }

    assertNotNull(themeJsonBytes);
    assertTrue(mediaEntries >= 5);

    ThemePackage pkg = new ObjectMapper().readValue(themeJsonBytes, ThemePackage.class);
    assertEquals("THEME", pkg.getPackageType());
    assertEquals("Club Layout", pkg.getUiName());
    assertEquals("Pro Championship", pkg.getTheme().getName());
    assertTrue(pkg.getAssets().size() >= 5);
  }
}
