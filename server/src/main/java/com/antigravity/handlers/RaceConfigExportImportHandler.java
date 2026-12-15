package com.antigravity.handlers;

import com.antigravity.App;
import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.BundledMediaHelper;
import com.antigravity.importer.BundledMediaHelper.UnpackedZip;
import com.antigravity.importer.CustomRotationExportImportHelper;
import com.antigravity.importer.DriverImporter;
import com.antigravity.importer.ExportMediaCollector;
import com.antigravity.importer.model.BundledAssetEntry;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Race;
import com.antigravity.models.RaceMediaDefaults;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
import com.antigravity.util.GlobalIds;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.UploadedFile;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class RaceConfigExportImportHandler {

  private static final Logger logger = LoggerFactory.getLogger(RaceConfigExportImportHandler.class);
  private static final ObjectMapper objectMapper =
      new ObjectMapper()
          .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
          .configure(DeserializationFeature.READ_UNKNOWN_ENUM_VALUES_AS_NULL, true);

  private final DatabaseContext databaseContext;
  private final SqliteRepository<Race> raceRepository;
  private final SqliteRepository<CustomUI> customUIRepository;
  private final AssetService assetService;

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class RaceConfigPackage {
    @JsonProperty("format_version")
    private int formatVersion = 2;

    @JsonProperty("package_type")
    private String packageType = "RACE_CONFIG";

    @JsonProperty("created_by_app_version")
    private String createdByAppVersion;

    @JsonProperty("race")
    private Race race;

    @JsonProperty("custom_rotation")
    private CustomRotationExportImportHelper.CustomRotationPackage customRotation;

    @JsonProperty("layout_name")
    private String layoutName;

    @JsonProperty("layout")
    private CustomUI layout;

    @JsonProperty("assets")
    private List<BundledAssetEntry> assets = new ArrayList<>();

    public RaceConfigPackage() {}

    @JsonCreator
    public RaceConfigPackage(
        @JsonProperty("format_version") Integer formatVersion,
        @JsonProperty("package_type") String packageType,
        @JsonProperty("created_by_app_version") String createdByAppVersion,
        @JsonProperty("race") Race race,
        @JsonProperty("custom_rotation")
            CustomRotationExportImportHelper.CustomRotationPackage customRotation,
        @JsonProperty("layout_name") String layoutName,
        @JsonProperty("layout") CustomUI layout,
        @JsonProperty("assets") List<BundledAssetEntry> assets) {
      this.formatVersion = formatVersion != null ? formatVersion : 2;
      this.packageType = packageType != null ? packageType : "RACE_CONFIG";
      this.createdByAppVersion = createdByAppVersion != null ? createdByAppVersion : "";
      this.race = race;
      this.customRotation = customRotation;
      this.layoutName = layoutName;
      this.layout = layout;
      this.assets = assets != null ? new ArrayList<>(assets) : new ArrayList<>();
    }

    public RaceConfigPackage(
        Integer formatVersion,
        String packageType,
        String createdByAppVersion,
        Race race,
        CustomRotationExportImportHelper.CustomRotationPackage customRotation) {
      this(formatVersion, packageType, createdByAppVersion, race, customRotation, null, null, null);
    }

    public RaceConfigPackage(
        Integer formatVersion, String packageType, String createdByAppVersion, Race race) {
      this(formatVersion, packageType, createdByAppVersion, race, null, null, null, null);
    }

    public int getFormatVersion() {
      return formatVersion;
    }

    public String getPackageType() {
      return packageType;
    }

    public String getCreatedByAppVersion() {
      return createdByAppVersion;
    }

    public Race getRace() {
      return race;
    }

    public void setRace(Race race) {
      this.race = race;
    }

    public CustomRotationExportImportHelper.CustomRotationPackage getCustomRotation() {
      return customRotation;
    }

    public void setCustomRotation(
        CustomRotationExportImportHelper.CustomRotationPackage customRotation) {
      this.customRotation = customRotation;
    }

    public String getLayoutName() {
      return layoutName;
    }

    public CustomUI getLayout() {
      return layout;
    }

    public List<BundledAssetEntry> getAssets() {
      return assets;
    }
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class ConflictResponse {
    @JsonProperty("conflict")
    private boolean conflict;

    @JsonProperty("existing_name")
    private String existingName;

    @JsonProperty("suggested_name")
    private String suggestedName;

    public ConflictResponse() {}

    public ConflictResponse(boolean conflict, String existingName, String suggestedName) {
      this.conflict = conflict;
      this.existingName = existingName;
      this.suggestedName = suggestedName;
    }

    public boolean isConflict() {
      return conflict;
    }

    public String getExistingName() {
      return existingName;
    }

    public String getSuggestedName() {
      return suggestedName;
    }
  }

  public RaceConfigExportImportHandler(
      DatabaseContext databaseContext, SqliteRepository<Race> raceRepository, Javalin app) {
    this(
        databaseContext,
        raceRepository,
        databaseContext != null
            ? new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class)
            : null,
        resolveAssetService(databaseContext),
        app);
  }

  public RaceConfigExportImportHandler(
      DatabaseContext databaseContext,
      SqliteRepository<Race> raceRepository,
      AssetService assetService,
      Javalin app) {
    this(
        databaseContext,
        raceRepository,
        databaseContext != null
            ? new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class)
            : null,
        assetService,
        app);
  }

  public RaceConfigExportImportHandler(
      DatabaseContext databaseContext,
      SqliteRepository<Race> raceRepository,
      SqliteRepository<CustomUI> customUIRepository,
      AssetService assetService,
      Javalin app) {
    this.databaseContext = databaseContext;
    this.raceRepository = raceRepository;
    this.customUIRepository = customUIRepository;
    this.assetService = assetService != null ? assetService : resolveAssetService(databaseContext);

    app.get("/api/races/{id}/export-config", this::exportConfig, Role.VIEWER);
    app.post("/api/races/import-config", this::importConfig, Role.DIRECTOR);
  }

  private static AssetService resolveAssetService(DatabaseContext databaseContext) {
    if (databaseContext == null) {
      return null;
    }
    String currentDbName = databaseContext.getCurrentDatabaseName();
    if (currentDbName == null || currentDbName.trim().isEmpty()) {
      currentDbName = "RaceCoordinator_AI_DB";
    }
    File assetsDir = new File(new File(databaseContext.getDataRoot(), currentDbName), "assets");
    return new AssetService(databaseContext, assetsDir.getAbsolutePath());
  }

  public void exportConfig(Context ctx) {
    String id = ctx.pathParam("id");
    Race race = raceRepository.findByEntityId(id);
    if (race == null) {
      ctx.status(404).result("Race configuration not found: " + id);
      return;
    }

    try {
      String appVersion = "1.2.0";
      try {
        appVersion = App.SERVER_VERSION;
      } catch (Throwable t) {
        // Fallback
      }

      CustomRotationExportImportHelper.CustomRotationPackage rotationPkg =
          CustomRotationExportImportHelper.resolveCustomRotationPackage(race, assetService);

      CustomUI referencedLayout = null;
      String layoutName = null;
      if (customUIRepository != null
          && race.getLayoutId() != null
          && !race.getLayoutId().isEmpty()) {
        referencedLayout = customUIRepository.findByEntityId(race.getLayoutId());
        if (referencedLayout != null) {
          layoutName = referencedLayout.getName();
        }
      }

      ExportMediaCollector media = new ExportMediaCollector(databaseContext, assetService);
      List<BundledAssetEntry> bundledAssets =
          BundledMediaHelper.collectRaceMedia(
              race.getSlots(), race.getAudioSlots(), media, assetService);

      RaceConfigPackage pkg =
          new RaceConfigPackage(
              2,
              "RACE_CONFIG",
              appVersion,
              race,
              rotationPkg,
              layoutName,
              referencedLayout,
              bundledAssets);
      byte[] jsonBytes =
          objectMapper
              .writerWithDefaultPrettyPrinter()
              .writeValueAsString(pkg)
              .getBytes(StandardCharsets.UTF_8);
      byte[] zipBytes =
          ExportMediaCollector.buildZip("race_config.json", jsonBytes, media.getFiles());

      String rawName = race.getName() != null ? race.getName().trim() : "Race";
      String sanitized = rawName.replaceAll("[^a-zA-Z0-9_-]", "_");
      String filename = sanitized + ".rccfg.zip";

      ctx.header("Content-Disposition", "attachment; filename=\"" + filename + "\"");
      ctx.contentType("application/zip");
      ctx.result(new ByteArrayInputStream(zipBytes));
    } catch (Exception e) {
      logger.error("Error exporting race config", e);
      ctx.status(500).result("Error exporting race config: " + e.getMessage());
    }
  }

  public void importConfig(Context ctx) {
    try {
      byte[] rawBytes = extractUploadBytes(ctx);
      if (rawBytes == null || rawBytes.length == 0) {
        ctx.status(400).result("No configuration content provided");
        return;
      }

      String rawJson;
      Map<String, byte[]> mediaFiles = null;
      if (BundledMediaHelper.isZipBytes(rawBytes)) {
        UnpackedZip unpacked = BundledMediaHelper.unpackZip(rawBytes, "race_config.json");
        if (unpacked.jsonBytes == null || unpacked.jsonBytes.length == 0) {
          ctx.status(400)
              .result("Race configuration ZIP archive does not contain race_config.json");
          return;
        }
        rawJson = new String(unpacked.jsonBytes, StandardCharsets.UTF_8);
        mediaFiles = unpacked.mediaFiles;
      } else {
        rawJson = new String(rawBytes, StandardCharsets.UTF_8);
      }

      if (rawJson.trim().isEmpty()) {
        ctx.status(400).result("No configuration content provided");
        return;
      }

      JsonNode rootNode = objectMapper.readTree(rawJson);
      RaceConfigPackage pkg =
          rootNode.has("race") && rootNode.get("race").isObject()
              ? objectMapper.treeToValue(rootNode, RaceConfigPackage.class)
              : null;
      Race incomingRace =
          pkg != null && pkg.getRace() != null
              ? pkg.getRace()
              : objectMapper.treeToValue(rootNode, Race.class);

      if (incomingRace == null
          || incomingRace.getName() == null
          || incomingRace.getName().trim().isEmpty()) {
        ctx.status(400).result("Invalid race configuration: missing name");
        return;
      }

      incomingRace = reconcileMediaAndExtras(incomingRace, rootNode, pkg, mediaFiles);

      String resolution = getParam(ctx, "resolution");
      String customName = getParam(ctx, "custom_name");

      List<Race> existingRaces = raceRepository.findAll();
      Set<String> existingNames = new HashSet<>();
      Race matchedExisting = null;

      String candName = incomingRace.getName().trim();
      for (Race r : existingRaces) {
        if (r.getName() != null) {
          existingNames.add(r.getName().trim());
          if (r.getName().trim().equalsIgnoreCase(candName)) {
            matchedExisting = r;
          }
        }
      }
      // The same global id is the same race setup (#1328), even after a rename.
      String incomingId = extractIncomingRaceId(rootNode, incomingRace);
      Race sameId =
          GlobalIds.isValid(incomingId)
              ? GlobalIds.findByEntityId(existingRaces, incomingId)
              : null;
      if (sameId != null) {
        matchedExisting = sameId;
      }

      if (matchedExisting != null
          && !"OVERWRITE".equalsIgnoreCase(resolution)
          && !"AUTO_RENAME".equalsIgnoreCase(resolution)
          && (customName == null || customName.trim().isEmpty())) {
        String suggested = DriverImporter.generateUniqueName(candName, existingNames);
        ctx.status(409).json(new ConflictResponse(true, matchedExisting.getName(), suggested));
        return;
      }

      Race savedRace =
          processSave(
              incomingRace, incomingId, matchedExisting, resolution, customName, existingNames);
      ctx.status(201).json(savedRace);
    } catch (IllegalArgumentException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error importing race config", e);
      ctx.status(500).result("Error importing race config: " + e.getMessage());
    }
  }

  private static String getParam(Context ctx, String name) {
    String val = ctx.queryParam(name);
    if (val == null || val.trim().isEmpty()) {
      val = ctx.formParam(name);
    }
    return val;
  }

  private Race reconcileMediaAndExtras(
      Race incomingRace, JsonNode rootNode, RaceConfigPackage pkg, Map<String, byte[]> mediaFiles)
      throws IOException {
    if (pkg != null && mediaFiles != null && assetService != null && !pkg.getAssets().isEmpty()) {
      Map<String, String> assetIdMap =
          BundledMediaHelper.ingestBundledAssets(pkg.getAssets(), mediaFiles, assetService);
      if (!assetIdMap.isEmpty()) {
        Map<String, String> rewrittenSlots =
            BundledMediaHelper.rewriteSlots(incomingRace.getSlots(), assetIdMap);
        Map<String, AudioConfig> rewrittenAudio =
            BundledMediaHelper.rewriteAudioConfigs(incomingRace.getAudioSlots(), assetIdMap);
        incomingRace =
            new Race.Builder()
                .from(incomingRace)
                .withSlots(rewrittenSlots)
                .withAudioSlots(rewrittenAudio)
                .build();
      }
    }

    incomingRace = reconcileLayout(incomingRace, rootNode, pkg);

    CustomRotationExportImportHelper.CustomRotationPackage rotationPkg =
        parseIncomingRotation(rootNode);
    if (rotationPkg != null && assetService != null) {
      incomingRace =
          CustomRotationExportImportHelper.reconcileCustomRotation(
              incomingRace, rotationPkg, assetService);
    }
    return incomingRace;
  }

  private Race reconcileLayout(Race incoming, JsonNode rootNode, RaceConfigPackage pkg) {
    JsonNode raceNode =
        (rootNode != null && rootNode.has("race") && rootNode.get("race").isObject())
            ? rootNode.get("race")
            : rootNode;
    String rawLayoutId = incoming.getLayoutId();
    if (raceNode != null
        && !raceNode.has("layout_id")
        && !raceNode.has("layoutId")
        && (raceNode.has("theme_id") || raceNode.has("themeId"))) {
      String legacyThemeId =
          raceNode.has("theme_id")
              ? raceNode.get("theme_id").asText("")
              : raceNode.get("themeId").asText("");
      String mapped = RaceMediaDefaults.getFactoryLayoutIdForLegacyThemeId(legacyThemeId);
      if (mapped != null) {
        rawLayoutId = mapped;
      }
    }
    if (customUIRepository == null) {
      return rawLayoutId != null && !rawLayoutId.equals(incoming.getLayoutId())
          ? new Race.Builder().from(incoming).withLayoutId(rawLayoutId).build()
          : incoming;
    }

    List<CustomUI> existingUIs = customUIRepository.findAll();
    if (rawLayoutId != null && !rawLayoutId.trim().isEmpty()) {
      for (CustomUI ui : existingUIs) {
        if (rawLayoutId.equalsIgnoreCase(ui.getEntityId())) {
          return new Race.Builder().from(incoming).withLayoutId(ui.getEntityId()).build();
        }
      }
    }
    String layoutName = pkg != null ? pkg.getLayoutName() : null;
    if (layoutName != null && !layoutName.trim().isEmpty()) {
      for (CustomUI ui : existingUIs) {
        if (ui.getName() != null && ui.getName().trim().equalsIgnoreCase(layoutName.trim())) {
          return new Race.Builder().from(incoming).withLayoutId(ui.getEntityId()).build();
        }
      }
    }
    if (pkg != null
        && pkg.getLayout() != null
        && !CustomUI.DEFAULT_FACTORY_UI_IDS.contains(rawLayoutId)) {
      CustomUI bundled = pkg.getLayout();
      String newUiId =
          GlobalIds.isValid(bundled.getEntityId()) ? bundled.getEntityId() : GlobalIds.newUid();
      String candidateName =
          bundled.getName() != null && !bundled.getName().trim().isEmpty()
              ? bundled.getName().trim()
              : "Imported Layout";
      Set<String> uiNames = new HashSet<>();
      for (CustomUI ui : existingUIs) {
        if (ui.getName() != null) {
          uiNames.add(ui.getName().trim());
        }
      }
      if (DriverImporter.containsCaseInsensitive(uiNames, candidateName)) {
        candidateName = DriverImporter.generateUniqueName(candidateName, uiNames);
      }
      CustomUI toSave =
          new CustomUI(
              candidateName,
              false,
              bundled.getLayoutJson(),
              bundled.getColumnsJson(),
              bundled.getColumnLayoutsJson(),
              bundled.getColumnVisibilityJson(),
              bundled.getColumnWidthsJson(),
              bundled.getColumnAnchorsJson(),
              bundled.getDriverAudioOverrides(),
              newUiId,
              null);
      customUIRepository.save(toSave);
      return new Race.Builder().from(incoming).withLayoutId(newUiId).build();
    }

    String fallbackId = CustomUI.DEFAULT_UI_ID;
    if (incoming.isPractice()) {
      fallbackId = CustomUI.PRACTICE_UI_ID;
    } else if (incoming.getFuelOptions() != null && incoming.getFuelOptions().isEnabled()) {
      fallbackId = CustomUI.FUEL_UI_ID;
    }
    return new Race.Builder().from(incoming).withLayoutId(fallbackId).build();
  }

  private byte[] extractUploadBytes(Context ctx) throws IOException {
    UploadedFile file = ctx.uploadedFile("file");
    if (file != null) {
      try (InputStream is = file.getContent()) {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        int nRead;
        while ((nRead = is.read(chunk, 0, chunk.length)) != -1) {
          buffer.write(chunk, 0, nRead);
        }
        return buffer.toByteArray();
      }
    }
    String body = ctx.body();
    return body != null ? body.getBytes(StandardCharsets.UTF_8) : null;
  }

  private CustomRotationExportImportHelper.CustomRotationPackage parseIncomingRotation(
      JsonNode node) throws IOException {
    if (node != null && node.has("custom_rotation") && node.get("custom_rotation").isObject()) {
      return objectMapper.treeToValue(
          node.get("custom_rotation"),
          CustomRotationExportImportHelper.CustomRotationPackage.class);
    }
    return null;
  }

  private String extractIncomingRaceId(JsonNode node, Race incomingRace) {
    if (incomingRace != null && GlobalIds.isValid(incomingRace.getEntityId())) {
      return incomingRace.getEntityId().trim().toLowerCase(Locale.ROOT);
    }
    if (node != null) {
      JsonNode raceNode =
          (node.has("race") && node.get("race").isObject()) ? node.get("race") : node;
      String legacyUid = raceNode.path("uid").asText(null);
      if (GlobalIds.isValid(legacyUid)) {
        return legacyUid.trim().toLowerCase(Locale.ROOT);
      }
    }
    return null;
  }

  private Race processSave(
      Race incoming,
      String incomingGlobalId,
      Race existing,
      String resolution,
      String customName,
      Set<String> existingNames) {
    if (existing != null && "OVERWRITE".equalsIgnoreCase(resolution)) {
      Race updated =
          new Race.Builder()
              .from(incoming)
              .withEntityId(existing.getEntityId())
              .withId(existing.getId())
              .withName(existing.getName())
              .build();
      raceRepository.replace(existing.getEntityId(), updated);
      return updated;
    }

    String finalName = incoming.getName().trim();
    if (customName != null && !customName.trim().isEmpty()) {
      finalName = customName.trim();
    } else if (existing != null
        || DriverImporter.containsCaseInsensitive(existingNames, finalName)) {
      finalName = DriverImporter.generateUniqueName(finalName, existingNames);
    }

    String newEntityId =
        existing == null && GlobalIds.isValid(incomingGlobalId)
            ? incomingGlobalId
            : UUID.randomUUID().toString();
    Race newRace =
        new Race.Builder()
            .from(incoming)
            .withEntityId(newEntityId)
            .withId(null)
            .withName(finalName)
            .build();
    raceRepository.save(newRace);
    return newRace;
  }
}
