package com.antigravity.service;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.handlers.AssetTaskHandler;
import com.antigravity.proto.AssetMessage;
import com.antigravity.service.AssetDefaultsInitializer.DefaultAsset;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.HashSet;
import java.util.Set;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class RaceImageDefaultsTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  @Test
  public void hasSevenFlagsPerStyleAndThreeLampsPerSet() {
    Set<String> ids = new HashSet<>();
    int flags = 0;
    int lamps = 0;
    for (DefaultAsset asset : RaceImageDefaults.ASSETS) {
      assertTrue("Duplicate id " + asset.id, ids.add(asset.id));
      if (asset.id.startsWith("default_flag_")) {
        flags++;
      } else if (asset.id.startsWith("default_start_")) {
        lamps++;
      }
    }
    assertEquals(4 * 7, flags);
    assertEquals(3 * 3, lamps);
    assertEquals(flags + lamps, RaceImageDefaults.ASSETS.size());
  }

  @Test
  public void flagFilesAreAnimated() throws Exception {
    for (DefaultAsset asset : RaceImageDefaults.ASSETS) {
      byte[] data = readBundled(asset);
      if (asset.id.startsWith("default_flag_")) {
        String start = new String(data, 0, 64, StandardCharsets.ISO_8859_1);
        assertTrue(asset.filename + " should be an animated WebP", start.contains("ANIM"));
      }
    }
  }

  @Test
  public void backfillInstallsThemAndKeepsTheStandardImages() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    String assetsDir = tempFolder.newFolder("assets").getAbsolutePath();
    DatabaseContext databaseContext = new DatabaseContext("test_db", null, rootDir);
    try {
      AssetService assetService = new AssetService(databaseContext, assetsDir);
      new AssetDefaultsInitializer(assetService).backfillDefaults();

      for (DefaultAsset asset : RaceImageDefaults.ASSETS) {
        AssetMessage saved = assetService.getAssetById(asset.id);
        assertNotNull(asset.id + " should be installed", saved);
        assertEquals("image", saved.getType());
        assertEquals(asset.displayName, saved.getName());

        // Saved without a file extension, so the type has to come from the contents.
        String filename = saved.getUrl().substring("/assets/".length());
        byte[] data = Files.readAllBytes(new File(assetsDir, filename).toPath());
        assertArrayEquals(readBundled(asset), data);
        String expected = asset.filename.endsWith(".webp") ? "image/webp" : "image/png";
        assertEquals(expected, AssetTaskHandler.detectContentType(filename, data));
      }
      assertNotNull(assetService.getAssetById("default_flag_green"));
      assertNotNull(assetService.getAssetById("default_start_red_on"));
    } finally {
      databaseContext.getConnection().close();
    }
  }

  private static byte[] readBundled(DefaultAsset asset) throws IOException {
    try (InputStream in =
        RaceImageDefaultsTest.class.getResourceAsStream("/defaults/" + asset.filename)) {
      assertNotNull(asset.filename + " should be bundled", in);
      ByteArrayOutputStream out = new ByteArrayOutputStream();
      byte[] buffer = new byte[8192];
      int read;
      while ((read = in.read(buffer)) != -1) {
        out.write(buffer, 0, read);
      }
      return out.toByteArray();
    }
  }
}
