package com.antigravity.importer;

import com.antigravity.importer.ExportMediaCollector.MediaFile;
import com.antigravity.importer.model.BundledAssetEntry;
import com.antigravity.importer.model.BundledAssetEntry.AudioSetItem;
import com.antigravity.importer.model.BundledAssetEntry.ImageSetItem;
import com.antigravity.models.AssetType;
import com.antigravity.models.AudioConfig;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.AudioSetEntry;
import com.antigravity.proto.ImageSetEntry;
import com.antigravity.proto.SaveAudioSetEntry;
import com.antigravity.proto.SaveImageSetEntry;
import com.antigravity.service.AssetDefaultsInitializer;
import com.antigravity.service.AssetDefaultsInitializer.DefaultAsset;
import com.antigravity.service.AssetDefaultsInitializer.FuelDefaultAsset;
import com.antigravity.service.AssetService;
import com.google.protobuf.ByteString;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Shared helper for collecting and ingesting bundled image, audio, image_set, and audio_set assets
 * in exported race configuration ZIP archives.
 */
public final class BundledMediaHelper {

  public static final class UnpackedZip {
    public final byte[] jsonBytes;
    public final Map<String, byte[]> mediaFiles;

    public UnpackedZip(byte[] jsonBytes, Map<String, byte[]> mediaFiles) {
      this.jsonBytes = jsonBytes;
      this.mediaFiles = mediaFiles;
    }
  }

  private BundledMediaHelper() {}

  public static boolean isZipBytes(byte[] bytes) {
    return bytes != null && bytes.length >= 2 && bytes[0] == 'P' && bytes[1] == 'K';
  }

  public static UnpackedZip unpackZip(byte[] zipBytes, String preferredJsonEntry)
      throws IOException {
    byte[] jsonBytes = null;
    Map<String, byte[]> mediaFiles = new LinkedHashMap<>();
    try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
      ZipEntry entry;
      while ((entry = zis.getNextEntry()) != null) {
        if (entry.isDirectory()) {
          continue;
        }
        String name = normalizeEntryName(entry.getName());
        if (name == null || name.isEmpty()) {
          continue;
        }
        byte[] bytes = readAllBytes(zis);
        if (preferredJsonEntry != null && preferredJsonEntry.equalsIgnoreCase(name)) {
          jsonBytes = bytes;
        } else if (jsonBytes == null
            && name.toLowerCase(Locale.ROOT).endsWith(".json")
            && !name.contains("/")) {
          jsonBytes = bytes;
        } else {
          mediaFiles.put(name, bytes);
          mediaFiles.put(name.toLowerCase(Locale.ROOT), bytes);
        }
      }
    }
    return new UnpackedZip(jsonBytes, mediaFiles);
  }

  public static List<BundledAssetEntry> collectRaceMedia(
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      ExportMediaCollector media,
      AssetService assetService) {
    return collectRaceMedia(slots, audioSlots, null, media, assetService);
  }

  public static List<BundledAssetEntry> collectRaceMedia(
      Map<String, String> slots,
      Map<String, AudioConfig> audioSlots,
      Map<String, AudioConfig> driverAudioOverrides,
      ExportMediaCollector media,
      AssetService assetService) {
    Map<String, BundledAssetEntry> collected = new LinkedHashMap<>();
    if (slots != null) {
      for (Map.Entry<String, String> entry : slots.entrySet()) {
        String expectedKind = "gauge.fuel".equals(entry.getKey()) ? "image_set" : "image";
        collectAssetRef(entry.getValue(), expectedKind, media, assetService, collected);
      }
    }
    collectAudioConfigMap(audioSlots, media, assetService, collected);
    collectAudioConfigMap(driverAudioOverrides, media, assetService, collected);
    return new ArrayList<>(collected.values());
  }

  private static void collectAudioConfigMap(
      Map<String, AudioConfig> audioMap,
      ExportMediaCollector media,
      AssetService assetService,
      Map<String, BundledAssetEntry> collected) {
    if (audioMap == null) {
      return;
    }
    for (AudioConfig cfg : audioMap.values()) {
      if (cfg == null) {
        continue;
      }
      String type = cfg.getType();
      if ("tts".equalsIgnoreCase(type) || "none".equalsIgnoreCase(type)) {
        continue;
      }
      String expectedKind = "audio_set".equalsIgnoreCase(type) ? "audio_set" : "audio";
      collectAssetRef(cfg.getUrl(), expectedKind, media, assetService, collected);
    }
  }

  private static void collectAssetRef(
      String ref,
      String expectedKind,
      ExportMediaCollector media,
      AssetService assetService,
      Map<String, BundledAssetEntry> collected) {
    if (ref == null || ref.trim().isEmpty()) {
      return;
    }
    String key = ref.trim();
    if (collected.containsKey(key)) {
      return;
    }

    AssetMessage asset = findAssetMessage(assetService, key);
    String actualKind =
        asset != null && asset.getType() != null && !asset.getType().isEmpty()
            ? AssetType.normalize(asset.getType())
            : expectedKind;

    if ("image_set".equalsIgnoreCase(actualKind)) {
      collectImageSet(key, asset, media, collected);
      return;
    }
    if ("audio_set".equalsIgnoreCase(actualKind)) {
      collectAudioSet(key, asset, media, collected);
      return;
    }

    String mediaType =
        "audio".equalsIgnoreCase(actualKind)
            ? ExportMediaCollector.SOUND
            : ExportMediaCollector.IMAGE;
    media.add(key, mediaType);
    String zipEntry = lookupZipEntry(media, key);
    if (zipEntry == null && asset != null && asset.getUrl() != null && !asset.getUrl().isEmpty()) {
      media.add(asset.getUrl(), mediaType);
      zipEntry = lookupZipEntry(media, asset.getUrl());
    }
    if (zipEntry != null) {
      String hash = lookupHash(media, zipEntry);
      String name = resolveAssetDisplayName(key, asset, zipEntry);
      boolean isDefault =
          key.startsWith("default_")
              || (asset != null
                  && asset.hasModel()
                  && asset.getModel().getEntityId().startsWith("default_"));
      collected.put(
          key,
          new BundledAssetEntry(
              key, name, AssetType.normalize(actualKind), isDefault, zipEntry, hash, null, null));
    }
  }

  private static void collectImageSet(
      String key,
      AssetMessage asset,
      ExportMediaCollector media,
      Map<String, BundledAssetEntry> collected) {
    List<ImageSetItem> items = new ArrayList<>();
    String setName = asset != null && !asset.getName().isEmpty() ? asset.getName() : key;
    boolean isDefault =
        key.startsWith("default_")
            || (asset != null
                && asset.hasModel()
                && asset.getModel().getEntityId().startsWith("default_"));

    if (asset != null && asset.getImagesCount() > 0) {
      for (ImageSetEntry img : asset.getImagesList()) {
        String imgUrl = img.getUrl();
        media.add(imgUrl, ExportMediaCollector.IMAGE);
        String zipEntry = lookupZipEntry(media, imgUrl);
        String hash = lookupHash(media, zipEntry);
        items.add(new ImageSetItem(img.getName(), img.getPercentage(), zipEntry, hash));
      }
    } else if ("default_fuel_gauge".equals(key)) {
      setName = "Default Fuel Gauge";
      isDefault = true;
      for (FuelDefaultAsset fda : AssetDefaultsInitializer.getDefaultFuelImageAssets()) {
        media.add(fda.id, ExportMediaCollector.IMAGE);
        String zipEntry = lookupZipEntry(media, fda.id);
        String hash = lookupHash(media, zipEntry);
        items.add(new ImageSetItem(fda.displayName, fda.percentage, zipEntry, hash));
      }
    }

    if (!items.isEmpty()) {
      collected.put(
          key,
          new BundledAssetEntry(key, setName, "image_set", isDefault, null, null, items, null));
    }
  }

  private static void collectAudioSet(
      String key,
      AssetMessage asset,
      ExportMediaCollector media,
      Map<String, BundledAssetEntry> collected) {
    if (asset == null || asset.getAudioEntriesCount() == 0) {
      return;
    }
    List<AudioSetItem> items = new ArrayList<>();
    for (AudioSetEntry entry : asset.getAudioEntriesList()) {
      String entryType = entry.getType();
      String zipEntry = null;
      String hash = null;
      if (!"tts".equalsIgnoreCase(entryType)
          && !"none".equalsIgnoreCase(entryType)
          && entry.getUrl() != null
          && !entry.getUrl().trim().isEmpty()) {
        media.add(entry.getUrl(), ExportMediaCollector.SOUND);
        zipEntry = lookupZipEntry(media, entry.getUrl());
        hash = lookupHash(media, zipEntry);
      }
      items.add(
          new AudioSetItem(
              entry.getName(),
              entry.getTimeSeconds(),
              entryType,
              entry.getText(),
              entry.getPercentage(),
              entry.getTriggerMode(),
              zipEntry,
              hash));
    }
    boolean isDefault =
        key.startsWith("default_")
            || (asset.hasModel() && asset.getModel().getEntityId().startsWith("default_"));
    String setName = !asset.getName().isEmpty() ? asset.getName() : key;
    collected.put(
        key, new BundledAssetEntry(key, setName, "audio_set", isDefault, null, null, null, items));
  }

  public static Map<String, String> ingestBundledAssets(
      List<BundledAssetEntry> entries, Map<String, byte[]> mediaFiles, AssetService assetService)
      throws IOException {
    Map<String, String> assetIdMap = new HashMap<>();
    if (entries == null || entries.isEmpty() || assetService == null) {
      return assetIdMap;
    }

    List<AssetMessage> existingAssets = assetService.getAllAssets();
    Map<String, Set<String>> existingNamesByType = new HashMap<>();
    for (AssetMessage existing : existingAssets) {
      String type = AssetType.normalize(existing.getType());
      existingNamesByType
          .computeIfAbsent(type, k -> new HashSet<>())
          .add(existing.getName() != null ? existing.getName().trim() : "");
    }

    for (BundledAssetEntry entry : entries) {
      if (entry == null || entry.getOriginalId() == null) {
        continue;
      }
      String normalizedType = AssetType.normalize(entry.getType());
      String importedId;
      if ("image_set".equalsIgnoreCase(normalizedType)) {
        importedId =
            ingestImageSet(entry, mediaFiles, assetService, existingAssets, existingNamesByType);
      } else if ("audio_set".equalsIgnoreCase(normalizedType)) {
        importedId =
            ingestAudioSet(entry, mediaFiles, assetService, existingAssets, existingNamesByType);
      } else {
        importedId =
            ingestSingleAsset(
                entry,
                normalizedType,
                mediaFiles,
                assetService,
                existingAssets,
                existingNamesByType);
      }
      if (importedId != null && !importedId.isEmpty()) {
        assetIdMap.put(entry.getOriginalId(), importedId);
      }
    }
    return assetIdMap;
  }

  public static Map<String, String> rewriteSlots(
      Map<String, String> slots, Map<String, String> assetIdMap) {
    Map<String, String> out = new HashMap<>();
    if (slots == null) {
      return out;
    }
    for (Map.Entry<String, String> e : slots.entrySet()) {
      String val = e.getValue();
      out.put(e.getKey(), (val != null && assetIdMap.containsKey(val)) ? assetIdMap.get(val) : val);
    }
    return out;
  }

  public static Map<String, AudioConfig> rewriteAudioConfigs(
      Map<String, AudioConfig> configs, Map<String, String> assetIdMap) {
    Map<String, AudioConfig> out = new HashMap<>();
    if (configs == null) {
      return out;
    }
    for (Map.Entry<String, AudioConfig> e : configs.entrySet()) {
      AudioConfig cfg = e.getValue();
      if (cfg == null) {
        continue;
      }
      String url = cfg.getUrl();
      if (url != null && assetIdMap.containsKey(url)) {
        out.put(e.getKey(), new AudioConfig(cfg.getType(), assetIdMap.get(url), cfg.getText()));
      } else {
        out.put(e.getKey(), cfg);
      }
    }
    return out;
  }

  private static String ingestSingleAsset(
      BundledAssetEntry entry,
      String normalizedType,
      Map<String, byte[]> mediaFiles,
      AssetService assetService,
      List<AssetMessage> existingAssets,
      Map<String, Set<String>> existingNamesByType)
      throws IOException {
    byte[] bytes = findMediaBytes(mediaFiles, entry.getZipEntry());
    if (bytes == null || bytes.length == 0) {
      return null;
    }
    String hash = AssetService.calculateSha256(bytes);
    AssetMessage existing = assetService.findAssetByHashAndType(hash, normalizedType);
    if (existing != null) {
      return existing.getModel().getEntityId();
    }

    String baseName = resolveEntryName(entry.getName(), entry.getZipEntry(), normalizedType);
    Set<String> namesForType =
        existingNamesByType.computeIfAbsent(normalizedType, k -> new HashSet<>());
    String uniqueName =
        DriverImporter.containsCaseInsensitive(namesForType, baseName)
            ? DriverImporter.generateUniqueName(baseName, namesForType)
            : baseName;

    AssetMessage saved = assetService.saveAsset(null, uniqueName, normalizedType, bytes);
    if (saved != null) {
      namesForType.add(saved.getName());
      existingAssets.add(saved);
      return saved.getModel().getEntityId();
    }
    return null;
  }

  private static String ingestImageSet(
      BundledAssetEntry entry,
      Map<String, byte[]> mediaFiles,
      AssetService assetService,
      List<AssetMessage> existingAssets,
      Map<String, Set<String>> existingNamesByType)
      throws IOException {
    List<ImageSetItem> items = entry.getImages();
    if (items == null || items.isEmpty()) {
      return null;
    }

    List<byte[]> resolvedItemBytes = new ArrayList<>(items.size());
    List<String> resolvedItemHashes = new ArrayList<>(items.size());
    for (ImageSetItem item : items) {
      byte[] bytes = findMediaBytes(mediaFiles, item.getZipEntry());
      resolvedItemBytes.add(bytes);
      resolvedItemHashes.add(bytes != null ? AssetService.calculateSha256(bytes) : "");
    }

    for (AssetMessage existing : existingAssets) {
      if ("image_set".equalsIgnoreCase(existing.getType())
          && matchesExistingImageSet(existing, items, resolvedItemHashes, assetService)) {
        return existing.getModel().getEntityId();
      }
    }

    List<SaveImageSetEntry> saveEntries = new ArrayList<>();
    for (int i = 0; i < items.size(); i++) {
      ImageSetItem item = items.get(i);
      byte[] bytes = resolvedItemBytes.get(i);
      SaveImageSetEntry.Builder b =
          SaveImageSetEntry.newBuilder()
              .setName(
                  item.getName() != null && !item.getName().isEmpty()
                      ? item.getName()
                      : "image_" + i + ".png")
              .setPercentage(item.getPercentage());
      if (bytes != null && bytes.length > 0) {
        b.setData(ByteString.copyFrom(bytes));
      }
      saveEntries.add(b.build());
    }

    String baseName =
        entry.getName() != null && !entry.getName().trim().isEmpty()
            ? entry.getName().trim()
            : "Imported Image Set";
    Set<String> namesForType =
        existingNamesByType.computeIfAbsent("image_set", k -> new HashSet<>());
    String uniqueName =
        DriverImporter.containsCaseInsensitive(namesForType, baseName)
            ? DriverImporter.generateUniqueName(baseName, namesForType)
            : baseName;

    AssetMessage saved = assetService.saveImageSet(null, uniqueName, saveEntries);
    if (saved != null) {
      namesForType.add(saved.getName());
      existingAssets.add(saved);
      return saved.getModel().getEntityId();
    }
    return null;
  }

  private static String ingestAudioSet(
      BundledAssetEntry entry,
      Map<String, byte[]> mediaFiles,
      AssetService assetService,
      List<AssetMessage> existingAssets,
      Map<String, Set<String>> existingNamesByType)
      throws IOException {
    List<AudioSetItem> items = entry.getAudioEntries();
    if (items == null || items.isEmpty()) {
      return null;
    }

    List<byte[]> resolvedItemBytes = new ArrayList<>(items.size());
    List<String> resolvedItemHashes = new ArrayList<>(items.size());
    for (AudioSetItem item : items) {
      byte[] bytes = findMediaBytes(mediaFiles, item.getZipEntry());
      resolvedItemBytes.add(bytes);
      resolvedItemHashes.add(bytes != null ? AssetService.calculateSha256(bytes) : "");
    }

    for (AssetMessage existing : existingAssets) {
      if ("audio_set".equalsIgnoreCase(existing.getType())
          && matchesExistingAudioSet(existing, items, resolvedItemHashes, assetService)) {
        return existing.getModel().getEntityId();
      }
    }

    List<SaveAudioSetEntry> saveEntries = new ArrayList<>();
    for (int i = 0; i < items.size(); i++) {
      AudioSetItem item = items.get(i);
      byte[] bytes = resolvedItemBytes.get(i);
      SaveAudioSetEntry.Builder b =
          SaveAudioSetEntry.newBuilder()
              .setName(
                  item.getName() != null && !item.getName().isEmpty()
                      ? item.getName()
                      : "audio_" + i + ".wav")
              .setTimeSeconds(item.getTimeSeconds())
              .setType(item.getType() != null ? item.getType() : "preset")
              .setText(item.getText() != null ? item.getText() : "")
              .setPercentage(item.getPercentage())
              .setTriggerMode(
                  item.getTriggerMode() != null && !item.getTriggerMode().isEmpty()
                      ? item.getTriggerMode()
                      : "remaining");
      if (bytes != null && bytes.length > 0) {
        b.setData(ByteString.copyFrom(bytes));
      }
      saveEntries.add(b.build());
    }

    String baseName =
        entry.getName() != null && !entry.getName().trim().isEmpty()
            ? entry.getName().trim()
            : "Imported Audio Set";
    Set<String> namesForType =
        existingNamesByType.computeIfAbsent("audio_set", k -> new HashSet<>());
    String uniqueName =
        DriverImporter.containsCaseInsensitive(namesForType, baseName)
            ? DriverImporter.generateUniqueName(baseName, namesForType)
            : baseName;

    AssetMessage saved = assetService.saveAudioSet(null, uniqueName, saveEntries);
    if (saved != null) {
      namesForType.add(saved.getName());
      existingAssets.add(saved);
      return saved.getModel().getEntityId();
    }
    return null;
  }

  private static boolean matchesExistingImageSet(
      AssetMessage existing,
      List<ImageSetItem> incomingItems,
      List<String> incomingHashes,
      AssetService assetService) {
    if (existing.getImagesCount() != incomingItems.size()) {
      return false;
    }
    for (int i = 0; i < incomingItems.size(); i++) {
      ImageSetEntry exEntry = existing.getImages(i);
      ImageSetItem inItem = incomingItems.get(i);
      if (exEntry.getPercentage() != inItem.getPercentage()) {
        return false;
      }
      String inHash = incomingHashes.get(i);
      if (!inHash.isEmpty()) {
        String exHash = readAssetFileSha256(exEntry.getUrl(), assetService);
        if (!inHash.equalsIgnoreCase(exHash)) {
          return false;
        }
      }
    }
    return true;
  }

  private static boolean matchesExistingAudioSet(
      AssetMessage existing,
      List<AudioSetItem> incomingItems,
      List<String> incomingHashes,
      AssetService assetService) {
    if (existing.getAudioEntriesCount() != incomingItems.size()) {
      return false;
    }
    for (int i = 0; i < incomingItems.size(); i++) {
      AudioSetEntry exEntry = existing.getAudioEntries(i);
      AudioSetItem inItem = incomingItems.get(i);
      if (Float.compare(exEntry.getTimeSeconds(), inItem.getTimeSeconds()) != 0
          || exEntry.getPercentage() != inItem.getPercentage()) {
        return false;
      }
      String exType = exEntry.getType() != null ? exEntry.getType() : "";
      String inType = inItem.getType() != null ? inItem.getType() : "";
      if (!exType.equalsIgnoreCase(inType)) {
        return false;
      }
      if ("tts".equalsIgnoreCase(inType)) {
        if (!Objects.equals(exEntry.getText(), inItem.getText() != null ? inItem.getText() : "")) {
          return false;
        }
      } else if (!"none".equalsIgnoreCase(inType)) {
        String inHash = incomingHashes.get(i);
        if (!inHash.isEmpty()) {
          String exHash = readAssetFileSha256(exEntry.getUrl(), assetService);
          if (!inHash.equalsIgnoreCase(exHash)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  private static String readAssetFileSha256(String url, AssetService assetService) {
    if (url == null || url.trim().isEmpty() || assetService == null) {
      return "";
    }
    String clean = url.trim();
    String filename = clean.startsWith("/assets/") ? clean.substring("/assets/".length()) : clean;
    File file = new File(assetService.getAssetDir(), filename);
    if (file.exists() && file.isFile()) {
      try {
        return AssetService.calculateSha256(Files.readAllBytes(file.toPath()));
      } catch (IOException ignored) {
      }
    }
    String defaultRes = AssetDefaultsInitializer.getDefaultResourcePath(filename);
    if (defaultRes != null) {
      try (InputStream is = AssetDefaultsInitializer.class.getResourceAsStream(defaultRes)) {
        if (is != null) {
          return AssetService.calculateSha256(readAllBytes(is));
        }
      } catch (IOException ignored) {
      }
    }
    return "";
  }

  private static AssetMessage findAssetMessage(AssetService assetService, String idOrUrl) {
    if (assetService == null || idOrUrl == null || idOrUrl.trim().isEmpty()) {
      return null;
    }
    String key = idOrUrl.trim();
    AssetMessage byId = assetService.getAssetById(key);
    if (byId != null) {
      return byId;
    }
    String stripped = key.startsWith("/assets/") ? key.substring("/assets/".length()) : key;
    for (AssetMessage a : assetService.getAllAssets()) {
      if (key.equals(a.getUrl())
          || stripped.equals(a.getUrl())
          || (a.getModel() != null && key.equals(a.getModel().getEntityId()))) {
        return a;
      }
    }
    return null;
  }

  private static String lookupZipEntry(ExportMediaCollector media, String key) {
    Map<String, String> map = media.getUrlToZipEntryMap();
    String entry = map.get(key);
    if (entry != null) {
      return entry;
    }
    if (!key.startsWith("/assets/")) {
      entry = map.get("/assets/" + key);
      if (entry != null) {
        return entry;
      }
    }
    return map.get("preset:" + key);
  }

  private static String lookupHash(ExportMediaCollector media, String zipEntry) {
    if (zipEntry == null) {
      return null;
    }
    for (MediaFile mf : media.getFiles()) {
      if (zipEntry.equals(mf.getZipEntryName())) {
        return mf.getHash();
      }
    }
    return null;
  }

  private static String resolveAssetDisplayName(String key, AssetMessage asset, String zipEntry) {
    if (asset != null && !asset.getName().isEmpty()) {
      return asset.getName();
    }
    DefaultAsset def = AssetDefaultsInitializer.getDefaultAssetById(key);
    if (def != null) {
      return def.displayName;
    }
    if (zipEntry != null) {
      int slash = zipEntry.lastIndexOf('/');
      return slash >= 0 ? zipEntry.substring(slash + 1) : zipEntry;
    }
    return key;
  }

  private static byte[] findMediaBytes(Map<String, byte[]> mediaFiles, String zipEntry) {
    if (mediaFiles == null || zipEntry == null || zipEntry.trim().isEmpty()) {
      return null;
    }
    String norm = normalizeEntryName(zipEntry);
    if (norm == null) {
      return null;
    }
    byte[] exact = mediaFiles.get(norm);
    return exact != null ? exact : mediaFiles.get(norm.toLowerCase(Locale.ROOT));
  }

  private static String resolveEntryName(String rawName, String zipEntry, String normalizedType) {
    if (rawName != null && !rawName.trim().isEmpty()) {
      return rawName.trim();
    }
    if (zipEntry != null && !zipEntry.trim().isEmpty()) {
      int slash = Math.max(zipEntry.lastIndexOf('/'), zipEntry.lastIndexOf('\\'));
      return slash >= 0 ? zipEntry.substring(slash + 1) : zipEntry;
    }
    return "audio".equals(normalizedType) ? "Imported Sound" : "Imported Image";
  }

  private static String normalizeEntryName(String name) {
    if (name == null) {
      return null;
    }
    String clean = name.replace('\\', '/').trim();
    while (clean.startsWith("./")) {
      clean = clean.substring(2);
    }
    while (clean.startsWith("/")) {
      clean = clean.substring(1);
    }
    return clean;
  }

  private static byte[] readAllBytes(InputStream is) throws IOException {
    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
    byte[] data = new byte[8192];
    int nRead;
    while ((nRead = is.read(data, 0, data.length)) != -1) {
      buffer.write(data, 0, nRead);
    }
    return buffer.toByteArray();
  }
}
