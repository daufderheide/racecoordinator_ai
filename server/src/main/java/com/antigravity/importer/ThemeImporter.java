package com.antigravity.importer;

import com.antigravity.context.DatabaseContext;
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
import com.antigravity.proto.SaveAudioSetEntry;
import com.antigravity.proto.SaveImageSetEntry;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.Race;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetDefaultsInitializer;
import com.antigravity.service.AssetService;
import com.antigravity.util.GlobalIds;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.protobuf.ByteString;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** Parses and imports Theme ZIP (or JSON) packages, adding bundled assets into AssetService. */
public class ThemeImporter {

  private static final ObjectMapper objectMapper =
      new ObjectMapper()
          .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
          .configure(DeserializationFeature.READ_UNKNOWN_ENUM_VALUES_AS_NULL, true);

  public static class ParsedThemePackage {
    private final ThemePackage themePackage;
    private final Map<String, byte[]> mediaFiles;

    public ParsedThemePackage(ThemePackage themePackage, Map<String, byte[]> mediaFiles) {
      this.themePackage = themePackage;
      this.mediaFiles = mediaFiles != null ? mediaFiles : new HashMap<>();
    }

    public ThemePackage getThemePackage() {
      return themePackage;
    }

    public Map<String, byte[]> getMediaFiles() {
      return mediaFiles;
    }
  }

  private final AssetService assetService;
  private final SqliteRepository<Theme> themeRepository;
  private final SqliteRepository<CustomUI> customUIRepository;

  public ThemeImporter(DatabaseContext databaseContext, AssetService assetService) {
    this(
        assetService,
        new SqliteRepository<>(databaseContext, "themes", Theme.class),
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class));
  }

  public ThemeImporter(
      AssetService assetService,
      SqliteRepository<Theme> themeRepository,
      SqliteRepository<CustomUI> customUIRepository) {
    this.assetService = assetService;
    this.themeRepository = themeRepository;
    this.customUIRepository = customUIRepository;
  }

  public ParsedThemePackage parsePackage(InputStream inputStream, String fileName)
      throws IOException {
    if (inputStream == null) {
      throw new IllegalArgumentException("No theme package content provided");
    }
    byte[] rawBytes = readAllBytes(inputStream);
    if (rawBytes.length == 0) {
      throw new IllegalArgumentException("Uploaded theme file is empty");
    }

    boolean isZip =
        (fileName != null && fileName.toLowerCase(Locale.ROOT).endsWith(".zip"))
            || (rawBytes.length >= 2 && rawBytes[0] == 0x50 && rawBytes[1] == 0x4B);

    String jsonContent = null;
    Map<String, byte[]> mediaFiles = new LinkedHashMap<>();

    if (isZip) {
      String fallbackJson = null;
      try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(rawBytes))) {
        ZipEntry entry;
        while ((entry = zis.getNextEntry()) != null) {
          if (entry.isDirectory()) {
            zis.closeEntry();
            continue;
          }
          String entryName = normalizeEntryName(entry.getName());
          if (entryName == null || entryName.contains("..")) {
            zis.closeEntry();
            continue;
          }
          byte[] entryBytes = readAllBytes(zis);
          if ("theme.json".equalsIgnoreCase(entryName)) {
            jsonContent = new String(entryBytes, StandardCharsets.UTF_8);
          } else if (fallbackJson == null
              && entryName.toLowerCase(Locale.ROOT).endsWith(".json")
              && !entryName.contains("/")) {
            fallbackJson = new String(entryBytes, StandardCharsets.UTF_8);
          } else {
            mediaFiles.put(entryName, entryBytes);
            mediaFiles.putIfAbsent(entryName.toLowerCase(Locale.ROOT), entryBytes);
          }
          zis.closeEntry();
        }
      }
      if (jsonContent == null) {
        jsonContent = fallbackJson;
      }
      if (jsonContent == null || jsonContent.trim().isEmpty()) {
        throw new IllegalArgumentException("Theme ZIP archive does not contain theme.json");
      }
    } else {
      jsonContent = new String(rawBytes, StandardCharsets.UTF_8);
    }

    ThemePackage pkg = parseThemePackageJson(jsonContent);
    if (pkg.getTheme() == null
        || pkg.getTheme().getName() == null
        || pkg.getTheme().getName().trim().isEmpty()) {
      throw new IllegalArgumentException("Invalid theme package: missing theme name");
    }

    return new ParsedThemePackage(pkg, mediaFiles);
  }

  private ThemePackage parseThemePackageJson(String jsonContent) throws IOException {
    String clean = jsonContent.trim();
    if (clean.startsWith("\uFEFF")) {
      clean = clean.substring(1);
    }
    JsonNode root = objectMapper.readTree(clean);
    if (root == null || !root.isObject()) {
      throw new IllegalArgumentException("Invalid theme JSON format");
    }
    if (root.has("theme") && root.get("theme").isObject()) {
      return objectMapper.treeToValue(root, ThemePackage.class);
    }
    Theme directTheme = objectMapper.treeToValue(root, Theme.class);
    return new ThemePackage(1, "THEME", "", directTheme, null, null, null, null, null);
  }

  public Theme findConflict(ThemePackage pkg) {
    if (pkg == null || pkg.getTheme() == null || pkg.getTheme().getName() == null) {
      return null;
    }
    String candName = pkg.getTheme().getName().trim();
    for (Theme existing : themeRepository.findAll()) {
      if (existing != null
          && existing.getName() != null
          && existing.getName().trim().equalsIgnoreCase(candName)) {
        return existing;
      }
    }
    return null;
  }

  public Set<String> getExistingThemeNames() {
    Set<String> names = new HashSet<>();
    for (Theme t : themeRepository.findAll()) {
      if (t != null && t.getName() != null) {
        names.add(t.getName().trim());
      }
    }
    return names;
  }

  private static class ImportTarget {
    final String entityId;
    final String id;
    final String name;
    final boolean isDefault;
    final boolean isOverwrite;

    ImportTarget(String entityId, String id, String name, boolean isDefault, boolean isOverwrite) {
      this.entityId = entityId;
      this.id = id;
      this.name = name;
      this.isDefault = isDefault;
      this.isOverwrite = isOverwrite;
    }
  }

  public Theme importTheme(ParsedThemePackage parsed, String resolution, String customName)
      throws IOException {
    if (parsed == null
        || parsed.getThemePackage() == null
        || parsed.getThemePackage().getTheme() == null) {
      throw new IllegalArgumentException("Theme package is empty");
    }

    ThemePackage pkg = parsed.getThemePackage();
    Theme incoming = pkg.getTheme();
    List<Theme> existingThemes = themeRepository.findAll();

    // 1. Ingest and deduplicate all bundled assets into AssetManager (AssetService)
    Map<String, String> assetIdMap = ingestThemeAssets(pkg.getAssets(), parsed.getMediaFiles());

    // 2. Determine target ID, name, and default flag
    ImportTarget target = resolveImportTarget(incoming, existingThemes, resolution, customName);

    // 3. Rewrite asset references in slots, audio_slots, and driver_audio_overrides
    Map<String, String> rewrittenSlots = rewriteSlots(incoming.getSlots(), assetIdMap);
    Map<String, AudioConfig> rewrittenAudioSlots =
        rewriteAudioSlots(incoming.getAudioSlots(), assetIdMap);
    Map<String, AudioConfig> rewrittenDriverAudio =
        rewriteAudioSlots(incoming.getDriverAudioOverrides(), assetIdMap);

    // 4. Reconcile UI layout and companion/driver station/view themes
    Theme savedTheme =
        buildReconciledTheme(
            pkg,
            incoming,
            target,
            rewrittenSlots,
            rewrittenAudioSlots,
            rewrittenDriverAudio,
            existingThemes);

    themeRepository.save(savedTheme);
    syncAfterSave(savedTheme, target, existingThemes);
    return savedTheme;
  }

  private ImportTarget resolveImportTarget(
      Theme incoming, List<Theme> existingThemes, String resolution, String customName) {
    Set<String> existingNames = new HashSet<>();
    Theme matchedExisting = null;
    String candName = incoming.getName().trim();
    for (Theme t : existingThemes) {
      if (t != null && t.getName() != null) {
        existingNames.add(t.getName().trim());
        if (t.getName().trim().equalsIgnoreCase(candName)) {
          matchedExisting = t;
        }
      }
    }

    if (matchedExisting != null && "OVERWRITE".equalsIgnoreCase(resolution)) {
      return new ImportTarget(
          matchedExisting.getEntityId(),
          matchedExisting.getId(),
          matchedExisting.getName(),
          matchedExisting.isDefault(),
          true);
    }

    String finalName;
    if (customName != null && !customName.trim().isEmpty()) {
      finalName = customName.trim();
    } else if (matchedExisting != null
        || DriverImporter.containsCaseInsensitive(existingNames, candName)) {
      finalName = DriverImporter.generateUniqueName(candName, existingNames);
    } else {
      finalName = candName;
    }
    return new ImportTarget(GlobalIds.newUid(), null, finalName, false, false);
  }

  private Theme buildReconciledTheme(
      ThemePackage pkg,
      Theme incoming,
      ImportTarget target,
      Map<String, String> rewrittenSlots,
      Map<String, AudioConfig> rewrittenAudioSlots,
      Map<String, AudioConfig> rewrittenDriverAudio,
      List<Theme> existingThemes) {
    String resolvedUiId = resolveUiId(incoming.getUiId(), pkg.getUiName());
    String resolvedDsThemeId =
        resolveThemeRef(
            incoming.getDriverStationThemeId(),
            pkg.getDriverStationThemeName(),
            incoming.getEntityId(),
            target.entityId,
            existingThemes,
            Theme.DRIVER_STATION_THEME_ID);
    String resolvedDvThemeId =
        resolveThemeRef(
            incoming.getDriverViewThemeId(),
            pkg.getDriverViewThemeName(),
            incoming.getEntityId(),
            target.entityId,
            existingThemes,
            Theme.DRIVER_STATION_THEME_ID);
    List<String> resolvedCompanionIds =
        resolveCompanionThemeIds(
            incoming.getCompanionThemeIds(),
            pkg.getCompanionThemeNames(),
            incoming.getEntityId(),
            target.entityId,
            existingThemes);

    Map<String, String> windowThemeNames = pkg.getWindowThemeNames();
    String resolvedHeatResultsThemeId =
        resolveOptionalThemeRef(
            incoming.getHeatResultsThemeId(),
            windowThemeNames != null ? windowThemeNames.get("heat_results_theme_id") : null,
            incoming.getEntityId(),
            target.entityId,
            existingThemes);
    String resolvedRaceResultsThemeId =
        resolveOptionalThemeRef(
            incoming.getRaceResultsThemeId(),
            windowThemeNames != null ? windowThemeNames.get("race_results_theme_id") : null,
            incoming.getEntityId(),
            target.entityId,
            existingThemes);
    String resolvedSeasonResultsThemeId =
        resolveOptionalThemeRef(
            incoming.getSeasonResultsThemeId(),
            windowThemeNames != null ? windowThemeNames.get("season_results_theme_id") : null,
            incoming.getEntityId(),
            target.entityId,
            existingThemes);
    String resolvedPredictionResultsThemeId =
        resolveOptionalThemeRef(
            incoming.getPredictionResultsThemeId(),
            windowThemeNames != null ? windowThemeNames.get("prediction_results_theme_id") : null,
            incoming.getEntityId(),
            target.entityId,
            existingThemes);
    String resolvedEloRankingsThemeId =
        resolveOptionalThemeRef(
            incoming.getEloRankingsThemeId(),
            windowThemeNames != null ? windowThemeNames.get("elo_rankings_theme_id") : null,
            incoming.getEntityId(),
            target.entityId,
            existingThemes);
    String resolvedDriverResultsThemeId =
        resolveOptionalThemeRef(
            incoming.getDriverResultsThemeId(),
            windowThemeNames != null ? windowThemeNames.get("driver_results_theme_id") : null,
            incoming.getEntityId(),
            target.entityId,
            existingThemes);

    return new Theme(
        target.name,
        target.isDefault,
        rewrittenSlots,
        rewrittenAudioSlots,
        rewrittenDriverAudio,
        resolvedUiId,
        resolvedDsThemeId,
        resolvedDvThemeId,
        resolvedHeatResultsThemeId,
        resolvedRaceResultsThemeId,
        resolvedSeasonResultsThemeId,
        resolvedPredictionResultsThemeId,
        resolvedEloRankingsThemeId,
        resolvedDriverResultsThemeId,
        resolvedCompanionIds,
        target.entityId,
        target.id);
  }

  private String resolveOptionalThemeRef(
      String refId,
      String refName,
      String incomingSelfId,
      String targetSelfId,
      List<Theme> existingThemes) {
    if ((refId == null || refId.trim().isEmpty())
        && (refName == null || refName.trim().isEmpty())) {
      return null;
    }
    return resolveThemeRef(refId, refName, incomingSelfId, targetSelfId, existingThemes, null);
  }

  private void syncAfterSave(Theme savedTheme, ImportTarget target, List<Theme> existingThemes) {
    if (!target.isOverwrite) {
      List<String> existingThemeIds =
          existingThemes.stream()
              .map(Theme::getEntityId)
              .filter(id -> id != null && !id.trim().isEmpty())
              .collect(Collectors.toList());
      addThemeToThemesWithAllSelected(target.entityId, existingThemes, existingThemeIds);
    } else {
      Race activeRace = ClientSubscriptionManager.getInstance().getRace();
      if (activeRace != null
          && activeRace.getTheme() != null
          && target.entityId.equals(activeRace.getTheme().getEntityId())) {
        activeRace.setTheme(savedTheme);
      }
    }
  }

  private Map<String, String> ingestThemeAssets(
      List<ThemeAssetEntry> entries, Map<String, byte[]> mediaFiles) throws IOException {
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

    for (ThemeAssetEntry entry : entries) {
      if (entry == null || entry.getOriginalId() == null) {
        continue;
      }
      String normalizedType = AssetType.normalize(entry.getType());
      String importedId = null;

      if ("image_set".equalsIgnoreCase(normalizedType)) {
        importedId = ingestImageSet(entry, mediaFiles, existingAssets, existingNamesByType);
      } else if ("audio_set".equalsIgnoreCase(normalizedType)) {
        importedId = ingestAudioSet(entry, mediaFiles, existingAssets, existingNamesByType);
      } else {
        importedId =
            ingestSingleAsset(
                entry, normalizedType, mediaFiles, existingAssets, existingNamesByType);
      }

      if (importedId != null && !importedId.isEmpty()) {
        assetIdMap.put(entry.getOriginalId(), importedId);
      }
    }

    return assetIdMap;
  }

  private String ingestSingleAsset(
      ThemeAssetEntry entry,
      String normalizedType,
      Map<String, byte[]> mediaFiles,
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

  private String ingestImageSet(
      ThemeAssetEntry entry,
      Map<String, byte[]> mediaFiles,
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
          && matchesExistingImageSet(existing, items, resolvedItemHashes)) {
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

  private String ingestAudioSet(
      ThemeAssetEntry entry,
      Map<String, byte[]> mediaFiles,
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
          && matchesExistingAudioSet(existing, items, resolvedItemHashes)) {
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

  private boolean matchesExistingImageSet(
      AssetMessage existing, List<ImageSetItem> incomingItems, List<String> incomingHashes) {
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
        String exHash = readAssetFileSha256(exEntry.getUrl());
        if (!inHash.equalsIgnoreCase(exHash)) {
          return false;
        }
      }
    }
    return true;
  }

  private boolean matchesExistingAudioSet(
      AssetMessage existing, List<AudioSetItem> incomingItems, List<String> incomingHashes) {
    if (existing.getAudioEntriesCount() != incomingItems.size()) {
      return false;
    }
    for (int i = 0; i < incomingItems.size(); i++) {
      AudioSetEntry exEntry = existing.getAudioEntries(i);
      AudioSetItem inItem = incomingItems.get(i);
      if (Float.compare(exEntry.getTimeSeconds(), inItem.getTimeSeconds()) != 0) {
        return false;
      }
      if (exEntry.getPercentage() != inItem.getPercentage()) {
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
          String exHash = readAssetFileSha256(exEntry.getUrl());
          if (!inHash.equalsIgnoreCase(exHash)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  private String readAssetFileSha256(String url) {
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

  private byte[] findMediaBytes(Map<String, byte[]> mediaFiles, String zipEntry) {
    if (mediaFiles == null || zipEntry == null || zipEntry.trim().isEmpty()) {
      return null;
    }
    String norm = normalizeEntryName(zipEntry);
    if (norm == null) {
      return null;
    }
    byte[] exact = mediaFiles.get(norm);
    if (exact != null) {
      return exact;
    }
    return mediaFiles.get(norm.toLowerCase(Locale.ROOT));
  }

  private String resolveEntryName(String rawName, String zipEntry, String normalizedType) {
    if (rawName != null && !rawName.trim().isEmpty()) {
      return rawName.trim();
    }
    if (zipEntry != null && !zipEntry.trim().isEmpty()) {
      int slash = Math.max(zipEntry.lastIndexOf('/'), zipEntry.lastIndexOf('\\'));
      return slash >= 0 ? zipEntry.substring(slash + 1) : zipEntry;
    }
    return "audio".equals(normalizedType) ? "Imported Sound" : "Imported Image";
  }

  private Map<String, String> rewriteSlots(
      Map<String, String> slots, Map<String, String> assetIdMap) {
    Map<String, String> out = new HashMap<>();
    if (slots == null) {
      return out;
    }
    for (Map.Entry<String, String> e : slots.entrySet()) {
      String val = e.getValue();
      if (val != null && assetIdMap.containsKey(val)) {
        out.put(e.getKey(), assetIdMap.get(val));
      } else {
        out.put(e.getKey(), val);
      }
    }
    return out;
  }

  private Map<String, AudioConfig> rewriteAudioSlots(
      Map<String, AudioConfig> slots, Map<String, String> assetIdMap) {
    Map<String, AudioConfig> out = new HashMap<>();
    if (slots == null) {
      return out;
    }
    for (Map.Entry<String, AudioConfig> e : slots.entrySet()) {
      AudioConfig cfg = e.getValue();
      if (cfg == null) {
        continue;
      }
      String url = cfg.getUrl();
      if (url != null
          && !"tts".equalsIgnoreCase(cfg.getType())
          && !"none".equalsIgnoreCase(cfg.getType())
          && assetIdMap.containsKey(url)) {
        out.put(e.getKey(), new AudioConfig(cfg.getType(), assetIdMap.get(url), cfg.getText()));
      } else {
        out.put(e.getKey(), cfg);
      }
    }
    return out;
  }

  private String resolveUiId(String incomingUiId, String incomingUiName) {
    if (customUIRepository == null) {
      return incomingUiId != null && !incomingUiId.trim().isEmpty()
          ? incomingUiId
          : CustomUI.DEFAULT_UI_ID;
    }
    List<CustomUI> existingUis = customUIRepository.findAll();
    if (incomingUiId != null && !incomingUiId.trim().isEmpty()) {
      for (CustomUI ui : existingUis) {
        if (incomingUiId.equals(ui.getEntityId())) {
          return ui.getEntityId();
        }
      }
    }
    if (incomingUiName != null && !incomingUiName.trim().isEmpty()) {
      for (CustomUI ui : existingUis) {
        if (ui.getName() != null && incomingUiName.trim().equalsIgnoreCase(ui.getName().trim())) {
          return ui.getEntityId();
        }
      }
    }
    for (CustomUI ui : existingUis) {
      if (CustomUI.DEFAULT_UI_ID.equals(ui.getEntityId())) {
        return CustomUI.DEFAULT_UI_ID;
      }
    }
    return existingUis.isEmpty() ? CustomUI.DEFAULT_UI_ID : existingUis.get(0).getEntityId();
  }

  private String resolveThemeRef(
      String refId,
      String refName,
      String incomingSelfId,
      String targetSelfId,
      List<Theme> existingThemes,
      String fallbackId) {
    if (refId != null && refId.equals(incomingSelfId)) {
      return targetSelfId;
    }
    if (refId != null && !refId.trim().isEmpty()) {
      for (Theme t : existingThemes) {
        if (refId.equals(t.getEntityId())) {
          return t.getEntityId();
        }
      }
    }
    if (refName != null && !refName.trim().isEmpty()) {
      for (Theme t : existingThemes) {
        if (t.getName() != null && refName.trim().equalsIgnoreCase(t.getName().trim())) {
          return t.getEntityId();
        }
      }
    }
    for (Theme t : existingThemes) {
      if (fallbackId.equals(t.getEntityId())) {
        return fallbackId;
      }
    }
    return targetSelfId;
  }

  private List<String> resolveCompanionThemeIds(
      List<String> incomingIds,
      Map<String, String> incomingNames,
      String incomingSelfId,
      String targetSelfId,
      List<Theme> existingThemes) {
    Set<String> resolved = new LinkedHashSet<>();
    if (incomingIds != null) {
      for (String cid : incomingIds) {
        if (cid == null || cid.trim().isEmpty()) {
          continue;
        }
        if (cid.equals(incomingSelfId)) {
          resolved.add(targetSelfId);
          continue;
        }
        String matched = null;
        for (Theme t : existingThemes) {
          if (cid.equals(t.getEntityId())) {
            matched = t.getEntityId();
            break;
          }
        }
        if (matched == null && incomingNames != null && incomingNames.containsKey(cid)) {
          String targetName = incomingNames.get(cid);
          if (targetName != null) {
            for (Theme t : existingThemes) {
              if (t.getName() != null && targetName.trim().equalsIgnoreCase(t.getName().trim())) {
                matched = t.getEntityId();
                break;
              }
            }
          }
        }
        if (matched != null) {
          resolved.add(matched);
        }
      }
    }
    resolved.add(targetSelfId);
    return new ArrayList<>(resolved);
  }

  private void addThemeToThemesWithAllSelected(
      String newThemeId, List<Theme> existingThemes, List<String> existingThemeIds) {
    if (newThemeId == null
        || newThemeId.trim().isEmpty()
        || existingThemes == null
        || existingThemes.isEmpty()
        || existingThemeIds == null
        || existingThemeIds.isEmpty()) {
      return;
    }
    for (Theme existing : existingThemes) {
      if (existing == null || newThemeId.equals(existing.getEntityId())) {
        continue;
      }
      List<String> companionIds = existing.getCompanionThemeIds();
      boolean hasAllSelected = companionIds == null || companionIds.containsAll(existingThemeIds);
      if (hasAllSelected) {
        Set<String> updatedCompanionIds =
            new LinkedHashSet<>(companionIds != null ? companionIds : existingThemeIds);
        if (updatedCompanionIds.add(newThemeId)) {
          Theme updatedTheme =
              Theme.Builder.from(existing)
                  .withCompanionThemeIds(new ArrayList<>(updatedCompanionIds))
                  .build();
          themeRepository.save(updatedTheme);

          Race activeRace = ClientSubscriptionManager.getInstance().getRace();
          if (activeRace != null
              && activeRace.getTheme() != null
              && existing.getEntityId().equals(activeRace.getTheme().getEntityId())) {
            activeRace.setTheme(updatedTheme);
          }
        }
      }
    }
  }

  private static String normalizeEntryName(String raw) {
    if (raw == null) {
      return null;
    }
    String norm = raw.replace('\\', '/').trim();
    while (norm.startsWith("/")) {
      norm = norm.substring(1);
    }
    return norm.isEmpty() ? null : norm;
  }

  private static byte[] readAllBytes(InputStream is) throws IOException {
    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
    byte[] buf = new byte[8192];
    int nRead;
    while ((nRead = is.read(buf, 0, buf.length)) != -1) {
      buffer.write(buf, 0, nRead);
    }
    return buffer.toByteArray();
  }
}
