package com.antigravity.importer;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.BundledMediaHelper.UnpackedZip;
import com.antigravity.importer.model.BundledAssetEntry;
import com.antigravity.importer.model.BundledAssetEntry.AudioSetItem;
import com.antigravity.importer.model.BundledAssetEntry.ImageSetItem;
import com.antigravity.models.AudioConfig;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.SaveAudioSetEntry;
import com.antigravity.proto.SaveImageSetEntry;
import com.antigravity.service.AssetService;
import com.google.protobuf.ByteString;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class BundledMediaHelperTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext databaseContext;
  private AssetService assetService;

  @Before
  public void setup() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    databaseContext = new DatabaseContext("test_db", null, rootDir);
    File assetsDirFile = new File(new File(rootDir, "test_db"), "assets");
    assetsDirFile.mkdirs();
    assetService = new AssetService(databaseContext, assetsDirFile.getAbsolutePath());
  }

  @After
  public void teardown() {
    if (databaseContext != null && databaseContext.getConnection() != null) {
      try {
        databaseContext.getConnection().close();
      } catch (Exception ignored) {
      }
    }
  }

  @Test
  public void testIsZipBytesAndUnpackZip() throws Exception {
    assertFalse(BundledMediaHelper.isZipBytes(null));
    assertFalse(BundledMediaHelper.isZipBytes(new byte[] {'P'}));
    assertFalse(BundledMediaHelper.isZipBytes(new byte[] {'{', '}'}));
    assertTrue(BundledMediaHelper.isZipBytes(new byte[] {'P', 'K', 3, 4}));

    ByteArrayOutputStream baos = new ByteArrayOutputStream();
    try (ZipOutputStream zos = new ZipOutputStream(baos)) {
      zos.putNextEntry(new ZipEntry("media/"));
      zos.closeEntry();

      zos.putNextEntry(new ZipEntry("./race.json"));
      zos.write("{\"race\":\"ok\"}".getBytes(StandardCharsets.UTF_8));
      zos.closeEntry();

      zos.putNextEntry(new ZipEntry("media\\Flag.PNG"));
      zos.write(new byte[] {1, 2, 3});
      zos.closeEntry();
    }

    UnpackedZip unpacked = BundledMediaHelper.unpackZip(baos.toByteArray(), "race.json");
    assertNotNull(unpacked.jsonBytes);
    assertEquals("{\"race\":\"ok\"}", new String(unpacked.jsonBytes, StandardCharsets.UTF_8));
    assertArrayEquals(new byte[] {1, 2, 3}, unpacked.mediaFiles.get("media/Flag.PNG"));
    assertArrayEquals(new byte[] {1, 2, 3}, unpacked.mediaFiles.get("media/flag.png"));
  }

  @Test
  public void testRewriteSlotsAndAudioConfigs() {
    Map<String, String> idMap = new HashMap<>();
    idMap.put("old-img", "new-img");
    idMap.put("old-snd", "new-snd");

    assertTrue(BundledMediaHelper.rewriteSlots(null, idMap).isEmpty());
    Map<String, String> slots = new HashMap<>();
    slots.put("flag.racing", "old-img");
    slots.put("flag.keep", "keep-img");
    slots.put("flag.null", null);
    Map<String, String> rewrittenSlots = BundledMediaHelper.rewriteSlots(slots, idMap);
    assertEquals("new-img", rewrittenSlots.get("flag.racing"));
    assertEquals("keep-img", rewrittenSlots.get("flag.keep"));
    assertNull(rewrittenSlots.get("flag.null"));

    assertTrue(BundledMediaHelper.rewriteAudioConfigs(null, idMap).isEmpty());
    Map<String, AudioConfig> audioMap = new HashMap<>();
    audioMap.put("audio.lap", new AudioConfig("preset", "old-snd", ""));
    audioMap.put("audio.tts", new AudioConfig("tts", "", "Go {driver.name}"));
    audioMap.put("audio.null", null);
    Map<String, AudioConfig> rewrittenAudio =
        BundledMediaHelper.rewriteAudioConfigs(audioMap, idMap);
    assertEquals("new-snd", rewrittenAudio.get("audio.lap").getUrl());
    assertEquals("Go {driver.name}", rewrittenAudio.get("audio.tts").getText());
    assertNull(rewrittenAudio.get("audio.null"));
  }

  @Test
  public void testCollectAndIngestRaceMediaRoundTrip() throws Exception {
    byte[] imgBytes = "img-bytes-1".getBytes(StandardCharsets.UTF_8);
    byte[] sndBytes = "snd-bytes-1".getBytes(StandardCharsets.UTF_8);
    AssetMessage savedImg = assetService.saveAsset(null, "Green Flag", "image", imgBytes);
    AssetMessage savedSnd = assetService.saveAsset(null, "Beep", "sound", sndBytes);
    AssetMessage savedImgSet =
        assetService.saveImageSet(
            null,
            "Custom Fuel",
            Collections.singletonList(
                SaveImageSetEntry.newBuilder()
                    .setName("half.png")
                    .setPercentage(50)
                    .setData(ByteString.copyFrom("half-img".getBytes(StandardCharsets.UTF_8)))
                    .build()));
    AssetMessage savedAudioSet =
        assetService.saveAudioSet(
            null,
            "My Countdown",
            Arrays.asList(
                SaveAudioSetEntry.newBuilder()
                    .setName("beep.wav")
                    .setTimeSeconds(5.0f)
                    .setType("preset")
                    .setData(ByteString.copyFrom("cd-snd".getBytes(StandardCharsets.UTF_8)))
                    .build(),
                SaveAudioSetEntry.newBuilder()
                    .setName("go")
                    .setTimeSeconds(0.0f)
                    .setType("tts")
                    .setText("Go!")
                    .build()));

    Map<String, String> slots = new HashMap<>();
    slots.put("flag.racing", savedImg.getModel().getEntityId());
    slots.put("gauge.fuel", savedImgSet.getModel().getEntityId());
    slots.put("empty", "   ");

    Map<String, AudioConfig> audioSlots = new HashMap<>();
    audioSlots.put(
        "audio.yellow", new AudioConfig("preset", savedSnd.getModel().getEntityId(), ""));
    audioSlots.put(
        "audio.cd", new AudioConfig("audio_set", savedAudioSet.getModel().getEntityId(), ""));
    audioSlots.put("audio.tts", new AudioConfig("tts", "", "Speak"));
    audioSlots.put("audio.none", new AudioConfig("none", "", ""));

    Map<String, AudioConfig> driverOverrides = new HashMap<>();
    driverOverrides.put("lap", new AudioConfig("preset", savedSnd.getModel().getEntityId(), ""));

    ExportMediaCollector collector = new ExportMediaCollector(databaseContext, assetService);
    List<BundledAssetEntry> entries =
        BundledMediaHelper.collectRaceMedia(
            slots, audioSlots, driverOverrides, collector, assetService);
    assertEquals(4, entries.size());

    // Override-only assets are also collected even when audioSlots is empty
    List<BundledAssetEntry> overrideOnlyEntries =
        BundledMediaHelper.collectRaceMedia(
            Collections.emptyMap(),
            Collections.emptyMap(),
            driverOverrides,
            new ExportMediaCollector(databaseContext, assetService),
            assetService);
    assertEquals(1, overrideOnlyEntries.size());

    // Build media map from collector
    Map<String, byte[]> mediaFiles = new HashMap<>();
    for (ExportMediaCollector.MediaFile mf : collector.getFiles()) {
      byte[] bytes = mf.getData();
      mediaFiles.put(mf.getZipEntryName(), bytes);
      mediaFiles.put(mf.getZipEntryName().toLowerCase(), bytes);
    }

    // Re-ingesting matching assets should deduplicate back to existing entity IDs
    Map<String, String> dedupMap =
        BundledMediaHelper.ingestBundledAssets(entries, mediaFiles, assetService);
    assertEquals(
        savedImg.getModel().getEntityId(), dedupMap.get(savedImg.getModel().getEntityId()));
    assertEquals(
        savedSnd.getModel().getEntityId(), dedupMap.get(savedSnd.getModel().getEntityId()));
    assertEquals(
        savedImgSet.getModel().getEntityId(), dedupMap.get(savedImgSet.getModel().getEntityId()));
    assertEquals(
        savedAudioSet.getModel().getEntityId(),
        dedupMap.get(savedAudioSet.getModel().getEntityId()));

    // Ingesting brand-new entries with unique content creates new assets and handles name
    // collisions
    byte[] newImgBytes = "brand-new-img".getBytes(StandardCharsets.UTF_8);
    byte[] newSetImgBytes = "brand-new-gauge-img".getBytes(StandardCharsets.UTF_8);
    byte[] newSetSndBytes = "brand-new-cd-snd".getBytes(StandardCharsets.UTF_8);
    mediaFiles.put("media/new.png", newImgBytes);
    mediaFiles.put("media/gauge_100.png", newSetImgBytes);
    mediaFiles.put("media/cd_3.wav", newSetSndBytes);

    BundledAssetEntry newImg =
        new BundledAssetEntry(
            "orig-1", "Green Flag", "image", false, "media/new.png", "", null, null);
    BundledAssetEntry newImgSet =
        new BundledAssetEntry(
            "orig-set-1",
            "Custom Fuel",
            "image_set",
            false,
            null,
            null,
            Collections.singletonList(new ImageSetItem("full.png", 100, "media/gauge_100.png", "")),
            null);
    BundledAssetEntry newAudioSet =
        new BundledAssetEntry(
            "orig-aset-1",
            "My Countdown",
            "audio_set",
            false,
            null,
            null,
            null,
            Collections.singletonList(
                new AudioSetItem(
                    "3.wav", 3.0f, "preset", "", 0, "remaining", "media/cd_3.wav", "")));

    Map<String, String> createdMap =
        BundledMediaHelper.ingestBundledAssets(
            Arrays.asList(newImg, newImgSet, newAudioSet), mediaFiles, assetService);
    assertEquals(3, createdMap.size());
    assertTrue(
        assetService.getAssetById(createdMap.get("orig-1")).getName().startsWith("Green Flag"));
    assertNotNull(assetService.getAssetById(createdMap.get("orig-set-1")));
    assertNotNull(assetService.getAssetById(createdMap.get("orig-aset-1")));
  }
}
