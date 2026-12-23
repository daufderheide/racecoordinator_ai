package com.antigravity.handlers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.BundledMediaHelper;
import com.antigravity.importer.BundledMediaHelper.UnpackedZip;
import com.antigravity.importer.CustomRotationExportImportHelper;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.Race;
import com.antigravity.proto.AssetMessage;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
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
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import org.mockito.ArgumentCaptor;

public class RaceConfigExportImportHandlerTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext mockDbCtx;
  private SqliteRepository<Race> mockRaceRepo;
  private Javalin mockJavalin;
  private RaceConfigExportImportHandler handler;
  private ObjectMapper objectMapper = new ObjectMapper();
  private DatabaseContext realDb;
  private AssetService realAssetService;

  @Before
  @SuppressWarnings("unchecked")
  public void setUp() {
    mockDbCtx = mock(DatabaseContext.class);
    mockRaceRepo = (SqliteRepository<Race>) mock(SqliteRepository.class);
    mockJavalin = mock(Javalin.class);
    handler = new RaceConfigExportImportHandler(mockDbCtx, mockRaceRepo, null, null, mockJavalin);
  }

  @After
  public void tearDown() {
    if (realDb != null && realDb.getConnection() != null) {
      try {
        realDb.getConnection().close();
      } catch (Exception ignored) {
      }
    }
  }

  private static byte[] readStream(InputStream is) throws IOException {
    ByteArrayOutputStream buf = new ByteArrayOutputStream();
    byte[] chunk = new byte[4096];
    int n;
    while ((n = is.read(chunk)) != -1) {
      buf.write(chunk, 0, n);
    }
    return buf.toByteArray();
  }

  @Test
  public void testRouteRegistration() {
    verify(mockJavalin).get(eq("/api/races/{id}/export-config"), any(), eq(Role.VIEWER));
    verify(mockJavalin).post(eq("/api/races/import-config"), any(), eq(Role.DIRECTOR));
  }

  @Test
  public void testExportConfig_NotFound_Returns404() {
    Context ctx = mock(Context.class);
    when(ctx.pathParam("id")).thenReturn("missing-id");
    when(ctx.status(404)).thenReturn(ctx);

    handler.exportConfig(ctx);

    verify(ctx).status(404);
  }

  @Test
  public void testExportConfig_Success() {
    Context ctx = mock(Context.class);
    Race race =
        new Race.Builder()
            .withEntityId("race-1")
            .withName("GT3 Sprint")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .build();
    when(mockRaceRepo.findByEntityId("race-1")).thenReturn(race);
    when(ctx.pathParam("id")).thenReturn("race-1");

    handler.exportConfig(ctx);

    verify(ctx)
        .header(eq("Content-Disposition"), eq("attachment; filename=\"GT3_Sprint.rccfg.zip\""));
    verify(ctx).contentType(eq("application/zip"));
  }

  @Test
  public void testImportConfig_EmptyContent_Returns400() {
    Context ctx = mock(Context.class);
    when(ctx.body()).thenReturn("");
    when(ctx.status(400)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(400);
  }

  @Test
  public void testImportConfig_NoConflict_SavesAndReturns201() throws Exception {
    Context ctx = mock(Context.class);
    Race race =
        new Race.Builder()
            .withName("New Championship")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .build();
    String json = objectMapper.writeValueAsString(race);
    when(ctx.body()).thenReturn(json);
    when(mockRaceRepo.findAll()).thenReturn(new ArrayList<>());
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertEquals("New Championship", captor.getValue().getName());
    assertNotNull(captor.getValue().getEntityId());
  }

  @Test
  public void testImportConfig_DuplicateName_CreatesNewRaceWithUniqueName() throws Exception {
    Context ctx = mock(Context.class);
    Race existing =
        new Race.Builder()
            .withEntityId("existing-1")
            .withName("GT3 Sprint")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .build();
    when(mockRaceRepo.findAll()).thenReturn(new ArrayList<>(Arrays.asList(existing)));

    Race incoming =
        new Race.Builder()
            .withName("GT3 Sprint")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .build();
    String json = objectMapper.writeValueAsString(incoming);
    when(ctx.body()).thenReturn(json);
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    verify(mockRaceRepo, never()).replace(any(), any());
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertEquals("GT3 Sprint (1)", captor.getValue().getName());
    assertNotEquals("existing-1", captor.getValue().getEntityId());
  }

  @Test
  public void testImportConfig_SameGlobalIdUnderAnotherName_CreatesNewRace() throws Exception {
    // Importing an existing race always creates a new race with a fresh entity ID (#1328).
    String uid = "2ed6657d-e927-568b-95e1-2665a8aea6a2";
    Context ctx = mock(Context.class);
    Race existing =
        new Race.Builder()
            .withEntityId(uid)
            .withName("GT3 Sprint 2026")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .build();
    when(mockRaceRepo.findAll()).thenReturn(new ArrayList<>(Arrays.asList(existing)));

    Race incoming =
        new Race.Builder()
            .withEntityId(uid)
            .withName("GT3 Sprint")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .build();
    when(ctx.body()).thenReturn(objectMapper.writeValueAsString(incoming));
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    verify(mockRaceRepo, never()).replace(any(), any());
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertEquals("GT3 Sprint", captor.getValue().getName());
    assertNotEquals(uid, captor.getValue().getEntityId());
  }

  @Test
  public void testImportConfig_OverwriteResolution_StillCreatesNewRace() throws Exception {
    Context ctx = mock(Context.class);
    Race existing =
        new Race.Builder()
            .withEntityId("existing-1")
            .withId("id-1")
            .withName("GT3 Sprint")
            .withMinLapTime(2.0)
            .build();
    when(mockRaceRepo.findAll()).thenReturn(new ArrayList<>(Arrays.asList(existing)));

    Race incoming = new Race.Builder().withName("GT3 Sprint").withMinLapTime(1.2).build();
    String json = objectMapper.writeValueAsString(incoming);
    when(ctx.body()).thenReturn(json);
    when(ctx.queryParam("resolution")).thenReturn("OVERWRITE");
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    verify(mockRaceRepo, never()).replace(any(), any());
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertNotEquals("existing-1", captor.getValue().getEntityId());
    assertEquals("GT3 Sprint (1)", captor.getValue().getName());
    assertEquals(1.2, captor.getValue().getMinLapTime(), 0.001);
  }

  @Test
  public void testImportConfig_ConflictWithAutoRename_SavesWithNewName() throws Exception {
    Context ctx = mock(Context.class);
    Race existing = new Race.Builder().withEntityId("existing-1").withName("GT3 Sprint").build();
    when(mockRaceRepo.findAll()).thenReturn(new ArrayList<>(Arrays.asList(existing)));

    Race incoming = new Race.Builder().withName("GT3 Sprint").build();
    String json = objectMapper.writeValueAsString(incoming);
    when(ctx.body()).thenReturn(json);
    when(ctx.queryParam("resolution")).thenReturn("AUTO_RENAME");
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertEquals("GT3 Sprint (1)", captor.getValue().getName());
  }

  @Test
  public void testExportConfig_WithCustomRotation_IncludesCustomRotation() throws Exception {
    Context ctx = mock(Context.class);
    com.antigravity.models.CustomHeat heat =
        new com.antigravity.models.CustomHeat(Arrays.asList(0, 1, 2, 3), 0, false, 0);
    com.antigravity.models.CustomRotation rot =
        new com.antigravity.models.CustomRotation(4, Collections.singletonList(heat));

    Race race =
        new Race.Builder()
            .withEntityId("race-rot")
            .withName("Custom Rotation Race")
            .withCustomRotations(Collections.singletonList(rot))
            .build();
    when(mockRaceRepo.findByEntityId("race-rot")).thenReturn(race);
    when(ctx.pathParam("id")).thenReturn("race-rot");

    ArgumentCaptor<InputStream> streamCaptor = ArgumentCaptor.forClass(InputStream.class);
    when(ctx.result(streamCaptor.capture())).thenReturn(ctx);

    handler.exportConfig(ctx);

    verify(ctx).contentType(eq("application/zip"));
    byte[] zipBytes = readStream(streamCaptor.getValue());
    UnpackedZip unpacked = BundledMediaHelper.unpackZip(zipBytes, "race_config.json");
    String outputJson = new String(unpacked.jsonBytes, StandardCharsets.UTF_8);
    assertTrue(outputJson.contains("custom_rotation"));
    assertTrue(outputJson.contains("Custom Rotation Race Rotation"));
  }

  @Test
  public void testImportConfig_LegacyJsonWithThemeId_MapsToFactoryLayoutId() throws Exception {
    Context ctx = mock(Context.class);
    String legacyJson =
        "{\"@id\":1,\"entity_id\":\"legacy-r1\",\"name\":\"Legacy Fuel\",\"theme_id\":\"default_fuel_theme_rc_ai\"}";
    when(ctx.body()).thenReturn(legacyJson);
    when(mockRaceRepo.findAll()).thenReturn(new ArrayList<>());
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertEquals(CustomUI.FUEL_UI_ID, captor.getValue().getLayoutId());
  }

  @Test
  public void testExportAndImportZip_RoundTripsBundledMediaAndCustomLayout() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    realDb = new DatabaseContext("test_db", null, rootDir);
    File assetsDir = new File(new File(rootDir, "test_db"), "assets");
    assetsDir.mkdirs();
    realAssetService = new AssetService(realDb, assetsDir.getAbsolutePath());

    SqliteRepository<Race> raceRepo = new SqliteRepository<>(realDb, "races", Race.class);
    SqliteRepository<CustomUI> uiRepo =
        new SqliteRepository<>(realDb, "custom_uis", CustomUI.class);
    RaceConfigExportImportHandler realHandler =
        new RaceConfigExportImportHandler(realDb, raceRepo, uiRepo, realAssetService, mockJavalin);

    // Save custom image and sound assets
    AssetMessage imgAsset =
        realAssetService.saveAsset("Custom Green", "image", new byte[] {1, 2, 3, 4});
    AssetMessage sndAsset =
        realAssetService.saveAsset("Custom Horn", "sound", new byte[] {5, 6, 7, 8});

    String imgId = imgAsset.getModel().getEntityId();
    String sndId = sndAsset.getModel().getEntityId();

    // Save custom layout referenced by the race
    CustomUI customUi =
        new CustomUI(
            "Club Custom Layout",
            false,
            "{\"widgets\":[]}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            Collections.singletonMap("lap", new AudioConfig("preset", sndId, null)),
            "custom-ui-id-1",
            null);
    uiRepo.save(customUi);

    Map<String, String> slots = new HashMap<>();
    slots.put("flag.green", imgId);
    Map<String, AudioConfig> audioSlots = new HashMap<>();
    audioSlots.put("audio.start_lamp_go", new AudioConfig("preset", sndId, null));
    Map<String, AudioConfig> driverOverrides = new HashMap<>();
    driverOverrides.put("lap", new AudioConfig("preset", sndId, ""));

    Race sourceRace =
        new Race.Builder()
            .withEntityId("race-export-1")
            .withName("Club Zip Race")
            .withLayoutId(customUi.getEntityId())
            .withSlots(slots)
            .withAudioSlots(audioSlots)
            .withDriverAudioOverrides(driverOverrides)
            .build();
    raceRepo.save(sourceRace);

    // Export to ZIP
    Context exportCtx = mock(Context.class);
    when(exportCtx.pathParam("id")).thenReturn("race-export-1");
    ArgumentCaptor<InputStream> streamCaptor = ArgumentCaptor.forClass(InputStream.class);
    when(exportCtx.result(streamCaptor.capture())).thenReturn(exportCtx);

    realHandler.exportConfig(exportCtx);
    byte[] zipBytes = readStream(streamCaptor.getValue());
    assertTrue(BundledMediaHelper.isZipBytes(zipBytes));

    // Delete original race, layout, and assets to simulate importing into another DB
    raceRepo.delete("race-export-1");
    uiRepo.delete("custom-ui-id-1");
    realAssetService.deleteAsset(imgId);
    realAssetService.deleteAsset(sndId);

    Context importCtx = mock(Context.class);
    UploadedFile uploadedZip = mock(UploadedFile.class);
    when(uploadedZip.getContent()).thenReturn(new ByteArrayInputStream(zipBytes));
    when(importCtx.uploadedFile("file")).thenReturn(uploadedZip);
    when(importCtx.status(201)).thenReturn(importCtx);

    realHandler.importConfig(importCtx);

    verify(importCtx).status(201);
    List<Race> importedRaces = raceRepo.findAll();
    assertEquals(1, importedRaces.size());
    Race imported = importedRaces.get(0);
    assertEquals("Club Zip Race", imported.getName());
    assertNotNull(imported.getSlots().get("flag.green"));
    assertNotNull(imported.getAudioSlots().get("audio.start_lamp_go"));
    assertNotNull(imported.getDriverAudioOverrides().get("lap"));
    assertEquals(
        imported.getAudioSlots().get("audio.start_lamp_go").getUrl(),
        imported.getDriverAudioOverrides().get("lap").getUrl());

    // Imported layout was recreated and linked
    CustomUI recreatedUi = uiRepo.findByEntityId(imported.getLayoutId());
    assertNotNull(recreatedUi);
    assertEquals("Club Custom Layout", recreatedUi.getName());

    // Bundled asset files were written back to disk
    assertNotNull(realAssetService.getAssetById(imported.getSlots().get("flag.green")));
    assertNotNull(
        realAssetService.getAssetById(
            imported.getAudioSlots().get("audio.start_lamp_go").getUrl()));
    assertTrue(Files.list(assetsDir.toPath()).count() >= 2);
  }

  @Test
  public void testImportConfig_WithCustomRotation_ReconcilesRotation() throws Exception {
    Context ctx = mock(Context.class);
    com.antigravity.models.CustomHeat heat =
        new com.antigravity.models.CustomHeat(Arrays.asList(0, 1, 2, 3), 0, false, 0);
    com.antigravity.models.CustomRotation rot =
        new com.antigravity.models.CustomRotation(4, Collections.singletonList(heat));
    CustomRotationExportImportHelper.CustomRotationPackage rotPkg =
        new CustomRotationExportImportHelper.CustomRotationPackage(
            "Imported Rotation", 4, Collections.singletonList(rot));

    Race race = new Race.Builder().withName("Imported Config Race").build();

    RaceConfigExportImportHandler.RaceConfigPackage pkg =
        new RaceConfigExportImportHandler.RaceConfigPackage(
            1, "RACE_CONFIG", "1.0.0", race, rotPkg);
    String json = objectMapper.writeValueAsString(pkg);

    when(ctx.body()).thenReturn(json);
    when(ctx.status(201)).thenReturn(ctx);

    handler.importConfig(ctx);

    verify(ctx).status(201);
    ArgumentCaptor<Race> captor = ArgumentCaptor.forClass(Race.class);
    verify(mockRaceRepo).save(captor.capture());
    assertEquals("Imported Config Race", captor.getValue().getName());
  }
}
