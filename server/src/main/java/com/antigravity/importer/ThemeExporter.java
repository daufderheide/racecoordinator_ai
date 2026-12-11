package com.antigravity.importer;

import com.antigravity.App;
import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.ExportMediaCollector.MediaFile;
import com.antigravity.importer.model.ThemePackage;
import com.antigravity.importer.model.ThemePackage.AudioSetItem;
import com.antigravity.importer.model.ThemePackage.ImageSetItem;
import com.antigravity.importer.model.ThemePackage.ThemeAssetEntry;
import com.antigravity.models.AssetType;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Theme;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.AudioSetEntry;
import com.antigravity.proto.ImageSetEntry;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetDefaultsInitializer;
import com.antigravity.service.AssetDefaultsInitializer.DefaultAsset;
import com.antigravity.service.AssetDefaultsInitializer.FuelDefaultAsset;
import com.antigravity.service.AssetService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Exports a Theme along with all referenced visual, audio, image_set, and audio_set assets. */
public class ThemeExporter {

  private static final ObjectMapper objectMapper = new ObjectMapper();

  private final DatabaseContext databaseContext;
  private final AssetService assetService;
  private final SqliteRepository<Theme> themeRepository;
  private final SqliteRepository<CustomUI> customUIRepository;

  public ThemeExporter(DatabaseContext databaseContext, AssetService assetService) {
    this(
        databaseContext,
        assetService,
        new SqliteRepository<>(databaseContext, "themes", Theme.class),
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class));
  }

  public ThemeExporter(
      DatabaseContext databaseContext,
      AssetService assetService,
      SqliteRepository<Theme> themeRepository,
      SqliteRepository<CustomUI> customUIRepository) {
    this.databaseContext = databaseContext;
    this.assetService = assetService;
    this.themeRepository = themeRepository;
    this.customUIRepository = customUIRepository;
  }

  public byte[] exportThemeZip(Theme theme) throws IOException {
    if (theme == null) {
      throw new IllegalArgumentException("Theme cannot be null");
    }

    ExportMediaCollector media = new ExportMediaCollector(databaseContext, assetService);
    Map<String, ThemeAssetEntry> collectedAssets = new LinkedHashMap<>();

    if (theme.getSlots() != null) {
      for (Map.Entry<String, String> entry : theme.getSlots().entrySet()) {
        String expectedKind = "gauge.fuel".equals(entry.getKey()) ? "image_set" : "image";
        collectAssetRef(entry.getValue(), expectedKind, media, collectedAssets);
      }
    }

    collectAudioConfigMap(theme.getAudioSlots(), media, collectedAssets);
    collectAudioConfigMap(theme.getDriverAudioOverrides(), media, collectedAssets);

    String uiName = resolveCustomUiName(theme.getUiId());
    String dsThemeName = resolveThemeName(theme.getDriverStationThemeId());
    String dvThemeName = resolveThemeName(theme.getDriverViewThemeId());
    Map<String, String> companionNames = resolveCompanionNames(theme.getCompanionThemeIds());
    Map<String, String> windowThemeNames = resolveWindowThemeNames(theme);

    String appVersion = "";
    try {
      appVersion = App.SERVER_VERSION;
    } catch (Throwable ignored) {
    }

    ThemePackage pkg =
        new ThemePackage(
            1,
            "THEME",
            appVersion,
            theme,
            uiName,
            dsThemeName,
            dvThemeName,
            companionNames,
            windowThemeNames,
            new ArrayList<>(collectedAssets.values()));

    byte[] jsonBytes =
        objectMapper
            .writerWithDefaultPrettyPrinter()
            .writeValueAsString(pkg)
            .getBytes(StandardCharsets.UTF_8);

    return ExportMediaCollector.buildZip("theme.json", jsonBytes, media.getFiles());
  }

  private void collectAudioConfigMap(
      Map<String, AudioConfig> configs,
      ExportMediaCollector media,
      Map<String, ThemeAssetEntry> collectedAssets) {
    if (configs == null) {
      return;
    }
    for (AudioConfig cfg : configs.values()) {
      if (cfg == null) {
        continue;
      }
      String type = cfg.getType();
      if ("tts".equalsIgnoreCase(type) || "none".equalsIgnoreCase(type)) {
        continue;
      }
      String expectedKind = "audio_set".equalsIgnoreCase(type) ? "audio_set" : "audio";
      collectAssetRef(cfg.getUrl(), expectedKind, media, collectedAssets);
    }
  }

  private void collectAssetRef(
      String ref,
      String expectedKind,
      ExportMediaCollector media,
      Map<String, ThemeAssetEntry> collectedAssets) {
    if (ref == null || ref.trim().isEmpty()) {
      return;
    }
    String key = ref.trim();
    if (collectedAssets.containsKey(key)) {
      return;
    }

    AssetMessage asset = findAssetMessage(key);
    String actualKind =
        asset != null && asset.getType() != null && !asset.getType().isEmpty()
            ? AssetType.normalize(asset.getType())
            : expectedKind;

    if ("image_set".equalsIgnoreCase(actualKind)) {
      collectImageSet(key, asset, media, collectedAssets);
      return;
    }

    if ("audio_set".equalsIgnoreCase(actualKind)) {
      collectAudioSet(key, asset, media, collectedAssets);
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
      collectedAssets.put(
          key,
          new ThemeAssetEntry(
              key, name, AssetType.normalize(actualKind), isDefault, zipEntry, hash, null, null));
    }
  }

  private void collectImageSet(
      String key,
      AssetMessage asset,
      ExportMediaCollector media,
      Map<String, ThemeAssetEntry> collectedAssets) {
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
      collectedAssets.put(
          key, new ThemeAssetEntry(key, setName, "image_set", isDefault, null, null, items, null));
    }
  }

  private void collectAudioSet(
      String key,
      AssetMessage asset,
      ExportMediaCollector media,
      Map<String, ThemeAssetEntry> collectedAssets) {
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
    collectedAssets.put(
        key, new ThemeAssetEntry(key, setName, "audio_set", isDefault, null, null, null, items));
  }

  private AssetMessage findAssetMessage(String ref) {
    if (assetService == null || ref == null || ref.trim().isEmpty()) {
      return null;
    }
    String clean = ref.trim();
    if (clean.toLowerCase(Locale.ROOT).startsWith("preset:")) {
      clean = clean.substring(7).trim();
    }
    AssetMessage found = assetService.getAssetById(clean);
    if (found != null) {
      return found;
    }
    if (clean.startsWith("/assets/")) {
      String filename = clean.substring("/assets/".length());
      found = assetService.getAssetById(filename);
      if (found != null) {
        return found;
      }
      if (filename.contains("_") && !filename.startsWith("default_")) {
        String prefix = filename.substring(0, filename.indexOf('_'));
        found = assetService.getAssetById(prefix);
        if (found != null) {
          return found;
        }
      }
      for (AssetMessage candidate : assetService.getAllAssets()) {
        if (clean.equalsIgnoreCase(candidate.getUrl())) {
          return candidate;
        }
      }
    }
    return null;
  }

  private String lookupZipEntry(ExportMediaCollector media, String urlOrId) {
    if (urlOrId == null) {
      return null;
    }
    Map<String, String> map = media.getUrlToZipEntryMap();
    String entry = map.get(urlOrId);
    if (entry == null) {
      entry = map.get(urlOrId.trim());
    }
    return entry;
  }

  private String lookupHash(ExportMediaCollector media, String zipEntry) {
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

  private String resolveAssetDisplayName(String ref, AssetMessage asset, String zipEntry) {
    if (asset != null && asset.getName() != null && !asset.getName().trim().isEmpty()) {
      return asset.getName().trim();
    }
    for (DefaultAsset def : AssetDefaultsInitializer.getAllDefaultAssets()) {
      if (def.id.equalsIgnoreCase(ref)) {
        return def.displayName;
      }
    }
    if (zipEntry != null) {
      int slash = zipEntry.lastIndexOf('/');
      return slash >= 0 ? zipEntry.substring(slash + 1) : zipEntry;
    }
    return ref;
  }

  private String resolveCustomUiName(String uiId) {
    if (uiId == null || uiId.trim().isEmpty() || customUIRepository == null) {
      return null;
    }
    CustomUI ui = customUIRepository.findByEntityId(uiId);
    return ui != null ? ui.getName() : null;
  }

  private String resolveThemeName(String themeId) {
    if (themeId == null || themeId.trim().isEmpty() || themeRepository == null) {
      return null;
    }
    Theme t = themeRepository.findByEntityId(themeId);
    return t != null ? t.getName() : null;
  }

  private Map<String, String> resolveCompanionNames(List<String> companionIds) {
    Map<String, String> names = new LinkedHashMap<>();
    if (companionIds == null || themeRepository == null) {
      return names;
    }
    Map<String, Theme> byId = new HashMap<>();
    for (Theme t : themeRepository.findAll()) {
      if (t != null && t.getEntityId() != null) {
        byId.put(t.getEntityId(), t);
      }
    }
    for (String cid : companionIds) {
      if (cid != null && byId.containsKey(cid)) {
        names.put(cid, byId.get(cid).getName());
      }
    }
    return names;
  }

  private Map<String, String> resolveWindowThemeNames(Theme theme) {
    Map<String, String> names = new LinkedHashMap<>();
    putResolvedWindowThemeName(names, "heat_results_theme_id", theme.getHeatResultsThemeId());
    putResolvedWindowThemeName(names, "race_results_theme_id", theme.getRaceResultsThemeId());
    putResolvedWindowThemeName(names, "season_results_theme_id", theme.getSeasonResultsThemeId());
    putResolvedWindowThemeName(
        names, "prediction_results_theme_id", theme.getPredictionResultsThemeId());
    putResolvedWindowThemeName(names, "elo_rankings_theme_id", theme.getEloRankingsThemeId());
    putResolvedWindowThemeName(names, "driver_results_theme_id", theme.getDriverResultsThemeId());
    return names;
  }

  private void putResolvedWindowThemeName(Map<String, String> names, String key, String themeId) {
    String resolved = resolveThemeName(themeId);
    if (resolved != null) {
      names.put(key, resolved);
    }
  }
}
