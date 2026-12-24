package com.antigravity.handlers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.Race;
import com.antigravity.util.GlobalIds;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.Before;
import org.junit.Test;

public class RaceHeatTaskHandlerTest {

  private DatabaseContext mockDbCtx;
  private Javalin mockJavalin;
  private RaceHeatTaskHandler handler;

  @Before
  public void setUp() {
    mockDbCtx = mock(DatabaseContext.class);
    mockJavalin = mock(Javalin.class);
    handler = new RaceHeatTaskHandler(mockDbCtx, mockJavalin);
  }

  @Test
  public void testRouteRegistration() {
    verify(mockJavalin).get(eq("/api/races"), any(), eq(Role.VIEWER));
    verify(mockJavalin).post(eq("/api/races"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/races/{id}/copy"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).put(eq("/api/races/{id}"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).delete(eq("/api/races/{id}"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/races/{id}/reset-records"), any(), eq(Role.ADMIN));
    verify(mockJavalin).post(eq("/api/races/{id}/generate-heats"), any(), eq(Role.DIRECTOR));
    verify(mockJavalin).post(eq("/api/heats/preview"), any(), eq(Role.DIRECTOR));
  }

  @Test
  public void testHandleResetRace_RaceNotFound_Returns404() {
    Context mockCtx = mock(Context.class);
    when(mockCtx.pathParam("id")).thenReturn("nonexistent");
    when(mockCtx.status(404)).thenReturn(mockCtx);

    handler.handleResetRace(mockCtx);

    verify(mockCtx).status(404);
  }

  @Test(expected = IllegalArgumentException.class)
  public void testValidateRace_CustomRoundRobinWithoutSequence_ThrowsException() {
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withHeatRotationType(HeatRotationType.CustomRoundRobin)
            .build();
    handler.validateRace(race);
  }

  @Test
  public void testValidateRace_StandardRotation_Success() {
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withHeatRotationType(HeatRotationType.EuropeanRoundRobin)
            .build();
    handler.validateRace(race);
  }

  @Test(expected = IllegalArgumentException.class)
  public void testValidateRace_StepUpNegative_ThrowsException() {
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withHeatRotationType(HeatRotationType.EuropeanRoundRobin)
            .withStepUp(-1)
            .build();
    handler.validateRace(race);
  }

  @Test(expected = IllegalArgumentException.class)
  public void testValidateRace_StepUpExceedsLanesMinusOne_ThrowsException() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_stepup_val").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "black", 100));
    lanes.add(new com.antigravity.models.Lane("blue", "white", 101));
    lanes.add(new com.antigravity.models.Lane("green", "yellow", 102));
    lanes.add(new com.antigravity.models.Lane("orange", "purple", 103));
    com.antigravity.models.Track track =
        new com.antigravity.models.Track.Builder()
            .name("4-Lane Track")
            .lanes(lanes)
            .entityId("track_4lanes")
            .build();
    new com.antigravity.repository.SqliteRepository<>(
            dbCtx, "tracks", com.antigravity.models.Track.class)
        .insert(track);

    Race race =
        new Race.Builder()
            .withName("Test Step Up Race")
            .withTrackEntityId("track_4lanes")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withStepUp(4) // 4 lanes -> max step-up is 3. 4 is invalid!
            .build();
    realHandler.validateRace(race);
  }

  @Test
  public void testValidateRace_StepUpValid_Success() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_stepup_val_ok").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "black", 100));
    lanes.add(new com.antigravity.models.Lane("blue", "white", 101));
    lanes.add(new com.antigravity.models.Lane("green", "yellow", 102));
    lanes.add(new com.antigravity.models.Lane("orange", "purple", 103));
    com.antigravity.models.Track track =
        new com.antigravity.models.Track.Builder()
            .name("4-Lane Track")
            .lanes(lanes)
            .entityId("track_4lanes")
            .build();
    new com.antigravity.repository.SqliteRepository<>(
            dbCtx, "tracks", com.antigravity.models.Track.class)
        .insert(track);

    Race race =
        new Race.Builder()
            .withName("Test Step Up Race")
            .withTrackEntityId("track_4lanes")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withStepUp(3) // 4 lanes -> max step-up is 3. 3 is valid!
            .build();
    realHandler.validateRace(race);
  }

  @Test
  public void testPreviewHeats_StepUpExceedsLanesMinusOne_Returns400() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_stepup_preview").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "black", 100));
    lanes.add(new com.antigravity.models.Lane("blue", "white", 101));
    com.antigravity.models.Track track =
        new com.antigravity.models.Track.Builder()
            .name("2-Lane Track")
            .lanes(lanes)
            .entityId("track_2lanes")
            .build();
    new com.antigravity.repository.SqliteRepository<>(
            dbCtx, "tracks", com.antigravity.models.Track.class)
        .insert(track);

    Context mockCtx = mock(Context.class);
    Map<String, Object> body = new HashMap<>();
    body.put("driverCount", 4);
    body.put("trackId", "track_2lanes");
    body.put("heatRotationType", "RoundRobin");
    body.put("stepUp", 2); // 2 lanes -> max step-up is 1. 2 exceeds max!
    when(mockCtx.bodyAsClass(Map.class)).thenReturn(body);
    when(mockCtx.status(400)).thenReturn(mockCtx);

    realHandler.previewHeats(mockCtx);

    verify(mockCtx).status(400);
  }

  @Test
  public void testPreviewHeats_InvalidDriverCount_Returns400() {
    Context mockCtx = mock(Context.class);
    Map<String, Object> body = new HashMap<>();
    body.put("driverCount", 0);
    when(mockCtx.bodyAsClass(Map.class)).thenReturn(body);
    when(mockCtx.status(400)).thenReturn(mockCtx);

    handler.previewHeats(mockCtx);

    verify(mockCtx).status(400);
  }

  @Test
  public void testParseCustomRotations_ValidRawList() {
    List<Map<String, Object>> rawList = new ArrayList<>();
    Map<String, Object> rot1 = new HashMap<>();
    rot1.put("numDrivers", 4);
    rot1.put("description", "4-Driver Test");
    rawList.add(rot1);

    List<com.antigravity.models.CustomRotation> result = handler.parseCustomRotations(rawList);
    assertNotNull(result);
    assertEquals(1, result.size());
    assertEquals("4-Driver Test", result.get(0).getDescription());
  }

  @org.junit.Rule
  public org.junit.rules.TemporaryFolder tempFolder = new org.junit.rules.TemporaryFolder();

  @Test
  public void testRaceCrudWithRealDatabase() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_race").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      // 1. Create Track for Race
      com.antigravity.repository.SqliteRepository<com.antigravity.models.Track> trackRepo =
          new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class);
      com.antigravity.models.Track track =
          new com.antigravity.models.Track.Builder()
              .name("Main Track")
              .entityId("t1")
              .lanes(
                  java.util.Arrays.asList(
                      new com.antigravity.models.Lane("#FFFFFF", "#FF0000", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#00FF00", 50)))
              .build();
      trackRepo.insert(track);

      // 2. Create Race
      Context ctxCreate = mock(Context.class);
      when(ctxCreate.body())
          .thenReturn(
              "{\"name\":\"Formula 1\",\"track_entity_id\":\"t1\",\"heat_rotation_type\":\"RoundRobin\",\"layout_id\":\"practice_ui_layout_rc2\",\"entity_id\":\"new\"}");
      when(ctxCreate.status(org.mockito.ArgumentMatchers.anyInt())).thenReturn(ctxCreate);
      realHandler.handleCreateRace(ctxCreate);
      verify(ctxCreate).status(201);
      com.antigravity.repository.SqliteRepository<Race> raceRepo =
          new com.antigravity.repository.SqliteRepository<>(dbCtx, "races", Race.class);
      Race createdRace =
          raceRepo.findAll().stream()
              .filter(r -> "Formula 1".equals(r.getName()))
              .findFirst()
              .orElse(null);
      assertNotNull(createdRace);
      String raceId = createdRace.getEntityId();
      assertTrue(GlobalIds.isValid(raceId));
      org.junit.Assert.assertEquals(
          "practice_ui_layout_rc2", raceRepo.findByEntityId(raceId).getLayoutId());

      // 3. Get Races
      Context ctxGet = mock(Context.class);
      realHandler.getRaces(ctxGet);
      verify(ctxGet).json(org.mockito.ArgumentMatchers.any());

      // 4. Update Race
      Context ctxUpdate = mock(Context.class);
      when(ctxUpdate.pathParam("id")).thenReturn(raceId);
      when(ctxUpdate.body())
          .thenReturn(
              "{\"name\":\"Formula 1 World Championship\",\"track_entity_id\":\"t1\",\"heat_rotation_type\":\"RoundRobin\",\"layout_id\":\"default_ui_layout_rc2\",\"entity_id\":\""
                  + raceId
                  + "\"}");
      realHandler.handleUpdateRace(ctxUpdate);
      verify(ctxUpdate).json(org.mockito.ArgumentMatchers.any());
      org.junit.Assert.assertEquals(
          "default_ui_layout_rc2", raceRepo.findByEntityId(raceId).getLayoutId());

      // 5. Generate Heats
      Context ctxGen = mock(Context.class);
      when(ctxGen.pathParam("id")).thenReturn(raceId);
      Map<String, Number> genBody = new HashMap<>();
      genBody.put("driverCount", 4);
      when(ctxGen.bodyAsClass(Map.class)).thenReturn(genBody);
      realHandler.generateHeats(ctxGen);
      verify(ctxGen).json(org.mockito.ArgumentMatchers.any());

      // 6. Reset Race
      Context ctxReset = mock(Context.class);
      when(ctxReset.pathParam("id")).thenReturn(raceId);
      when(ctxReset.status(org.mockito.ArgumentMatchers.anyInt())).thenReturn(ctxReset);
      realHandler.handleResetRace(ctxReset);
      verify(ctxReset).status(204);

      // 7. Preview Heats
      Context ctxPreview = mock(Context.class);
      Map<String, Object> prevBody = new HashMap<>();
      prevBody.put("driverCount", 4);
      prevBody.put("trackId", "t1");
      prevBody.put("rotationType", "RoundRobin");
      when(ctxPreview.bodyAsClass(Map.class)).thenReturn(prevBody);
      realHandler.previewHeats(ctxPreview);
      verify(ctxPreview).json(org.mockito.ArgumentMatchers.any());

      // 8. Delete Race
      Context ctxDelete = mock(Context.class);
      when(ctxDelete.pathParam("id")).thenReturn(raceId);
      when(ctxDelete.status(org.mockito.ArgumentMatchers.anyInt())).thenReturn(ctxDelete);
      realHandler.handleDeleteRace(ctxDelete);
      verify(ctxDelete).status(204);
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @SuppressWarnings("unchecked")
  @Test
  public void testPreviewHeats_PracticeShowsTheHeatsItWillRun() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_practice").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_practice_db", null, rootDir);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, mock(Javalin.class));

    try {
      List<com.antigravity.models.Lane> lanes = new ArrayList<>();
      for (int i = 1; i <= 4; i++) {
        lanes.add(new com.antigravity.models.Lane("#FFFFFF", "#000000", i));
      }
      new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class)
          .insert(
              new com.antigravity.models.Track.Builder()
                  .name("4-Lane Track")
                  .entityId("t4")
                  .lanes(lanes)
                  .build());

      // Take turns, one lane: everyone drives one heat.
      assertEquals(5, previewPractice(realHandler, 20, "SingleHeat", false).size());
      // Take turns, every lane.
      assertEquals(20, previewPractice(realHandler, 20, "FriendlyRoundRobin", false).size());
      // A lane without a driver is empty in the preview.
      List<Map<String, Object>> three =
          (List<Map<String, Object>>)
              previewPractice(realHandler, 3, "SingleHeat", false).get(0).get("lanes");
      assertEquals(3, three.get(2).get("driverNumber"));
      assertEquals(0, three.get(3).get("driverNumber"));
      // Open practice: one heat, without the drivers.
      List<Map<String, Object>> open = previewPractice(realHandler, 20, "SingleHeat", true);
      assertEquals(1, open.size());
      assertEquals(
          0, ((List<Map<String, Object>>) open.get(0).get("lanes")).get(0).get("driverNumber"));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @SuppressWarnings("unchecked")
  private List<Map<String, Object>> previewPractice(
      RaceHeatTaskHandler realHandler, int drivers, String rotation, boolean open) {
    Context ctx = mock(Context.class);
    Map<String, Object> body = new HashMap<>();
    body.put("driverCount", drivers);
    body.put("trackId", "t4");
    body.put("rotationType", rotation);
    body.put("practice", true);
    body.put("openPractice", open);
    when(ctx.bodyAsClass(Map.class)).thenReturn(body);
    org.mockito.ArgumentCaptor<Map> captor = org.mockito.ArgumentCaptor.forClass(Map.class);
    realHandler.previewHeats(ctx);
    verify(ctx).json(captor.capture());
    return (List<Map<String, Object>>) captor.getValue().get("heats");
  }

  @SuppressWarnings("unchecked")
  @Test
  public void testPreviewHeats_CustomRoundRobin_FewerDriversThanTrackLanes() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_preview").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_preview_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      com.antigravity.repository.SqliteRepository<com.antigravity.models.Track> trackRepo =
          new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class);
      List<com.antigravity.models.Lane> sixLanes = new ArrayList<>();
      for (int i = 1; i <= 6; i++) {
        sixLanes.add(new com.antigravity.models.Lane("#FFFFFF", "#000000", i));
      }
      com.antigravity.models.Track track =
          new com.antigravity.models.Track.Builder()
              .name("6-Lane Track")
              .entityId("t6")
              .lanes(sixLanes)
              .build();
      trackRepo.insert(track);

      Context ctxPreview = mock(Context.class);
      Map<String, Object> prevBody = new HashMap<>();
      prevBody.put("driverCount", 4);
      prevBody.put("trackId", "t6");
      prevBody.put("rotationType", "CustomRoundRobin");
      prevBody.put("customRotationSequence", java.util.Arrays.asList(2, 3, 4, 5));
      when(ctxPreview.bodyAsClass(Map.class)).thenReturn(prevBody);

      org.mockito.ArgumentCaptor<Map> captor = org.mockito.ArgumentCaptor.forClass(Map.class);
      realHandler.previewHeats(ctxPreview);
      verify(ctxPreview).json(captor.capture());

      Map response = captor.getValue();
      assertNotNull(response);
      List<Map<String, Object>> heats = (List<Map<String, Object>>) response.get("heats");
      org.junit.Assert.assertEquals(4, heats.size());

      // Heat 1: L1=0, L2=1, L3=2, L4=3, L5=4, L6=0
      List<Map<String, Object>> h1Lanes = (List<Map<String, Object>>) heats.get(0).get("lanes");
      org.junit.Assert.assertEquals(0, h1Lanes.get(0).get("driverNumber"));
      org.junit.Assert.assertEquals(1, h1Lanes.get(1).get("driverNumber"));
      org.junit.Assert.assertEquals(2, h1Lanes.get(2).get("driverNumber"));
      org.junit.Assert.assertEquals(3, h1Lanes.get(3).get("driverNumber"));
      org.junit.Assert.assertEquals(4, h1Lanes.get(4).get("driverNumber"));
      org.junit.Assert.assertEquals(0, h1Lanes.get(5).get("driverNumber"));

      // Heat 2: L1=0, L2=4, L3=1, L4=2, L5=3, L6=0
      List<Map<String, Object>> h2Lanes = (List<Map<String, Object>>) heats.get(1).get("lanes");
      org.junit.Assert.assertEquals(0, h2Lanes.get(0).get("driverNumber"));
      org.junit.Assert.assertEquals(4, h2Lanes.get(1).get("driverNumber"));
      org.junit.Assert.assertEquals(1, h2Lanes.get(2).get("driverNumber"));
      org.junit.Assert.assertEquals(2, h2Lanes.get(3).get("driverNumber"));
      org.junit.Assert.assertEquals(3, h2Lanes.get(4).get("driverNumber"));
      org.junit.Assert.assertEquals(0, h2Lanes.get(5).get("driverNumber"));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testPreviewHeats_StepUp_ValidatesAndGenerates() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_stepup_prev").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_stepup_prev_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      com.antigravity.repository.SqliteRepository<com.antigravity.models.Track> trackRepo =
          new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class);
      List<com.antigravity.models.Lane> fourLanes = new ArrayList<>();
      for (int i = 1; i <= 4; i++) {
        fourLanes.add(new com.antigravity.models.Lane("#FFFFFF", "#000000", i));
      }
      com.antigravity.models.Track track =
          new com.antigravity.models.Track.Builder()
              .name("4-Lane Track")
              .entityId("t4")
              .lanes(fourLanes)
              .build();
      trackRepo.insert(track);

      Context ctxPreview = mock(Context.class);
      Map<String, Object> prevBody = new HashMap<>();
      prevBody.put("driverCount", 5);
      prevBody.put("trackId", "t4");
      prevBody.put("rotationType", "RoundRobin");
      prevBody.put("stepUp", 1);
      when(ctxPreview.bodyAsClass(Map.class)).thenReturn(prevBody);

      org.mockito.ArgumentCaptor<Map> captor = org.mockito.ArgumentCaptor.forClass(Map.class);
      realHandler.previewHeats(ctxPreview);
      verify(ctxPreview).json(captor.capture());

      Map response = captor.getValue();
      assertNotNull(response);
      List<Map<String, Object>> heats = (List<Map<String, Object>>) response.get("heats");
      assertNotNull(heats);
      org.junit.Assert.assertFalse(heats.isEmpty());

      boolean hasStep1 = false;
      boolean hasStep2 = false;
      for (Map<String, Object> h : heats) {
        Number step = (Number) h.get("step");
        if (step != null && step.intValue() == 1) hasStep1 = true;
        if (step != null && step.intValue() == 2) hasStep2 = true;
      }
      org.junit.Assert.assertTrue(hasStep1);
      org.junit.Assert.assertTrue(hasStep2);
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testDeleteDefaultRace_TracksDeletionAndClearsOnCreate() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_del_race").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_del_race_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      com.antigravity.repository.SqliteRepository<Race> raceRepo =
          new com.antigravity.repository.SqliteRepository<>(dbCtx, "races", Race.class);
      Race practiceRace = new Race.Builder().withName("Practice").withEntityId("race_prac").build();
      Race fuelRace = new Race.Builder().withName("Fuel Race").withEntityId("race_fuel").build();
      raceRepo.insert(practiceRace);
      raceRepo.insert(fuelRace);

      // Delete Practice race
      Context ctxDeletePractice = mock(Context.class);
      when(ctxDeletePractice.pathParam("id")).thenReturn("race_prac");
      when(ctxDeletePractice.status(org.mockito.ArgumentMatchers.anyInt()))
          .thenReturn(ctxDeletePractice);
      realHandler.handleDeleteRace(ctxDeletePractice);
      verify(ctxDeletePractice).status(204);

      org.junit.Assert.assertTrue(dbCtx.isDefaultArtifactDeleted("race", "Practice"));
      org.junit.Assert.assertFalse(dbCtx.isDefaultArtifactDeleted("race", "Fuel Race"));

      // Delete Fuel race
      Context ctxDeleteFuel = mock(Context.class);
      when(ctxDeleteFuel.pathParam("id")).thenReturn("race_fuel");
      when(ctxDeleteFuel.status(org.mockito.ArgumentMatchers.anyInt())).thenReturn(ctxDeleteFuel);
      realHandler.handleDeleteRace(ctxDeleteFuel);
      verify(ctxDeleteFuel).status(204);

      org.junit.Assert.assertTrue(dbCtx.isDefaultArtifactDeleted("race", "Fuel Race"));

      // Recreate practice race -> clears deletion marker
      Race newPractice =
          new Race.Builder().withName("Practice").withEntityId("race_prac_new").build();
      realHandler.createRace(newPractice);
      org.junit.Assert.assertFalse(dbCtx.isDefaultArtifactDeleted("race", "Practice"));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testValidateRace_WithCustomRotationResolvedByName() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_custom_rot").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      // 1. Create a 4-lane track
      com.antigravity.repository.SqliteRepository<com.antigravity.models.Track> trackRepo =
          new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class);
      com.antigravity.models.Track track =
          new com.antigravity.models.Track.Builder()
              .name("4 Lane Track")
              .entityId("track_4_lane")
              .lanes(
                  java.util.Arrays.asList(
                      new com.antigravity.models.Lane("#FFFFFF", "#FF0000", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#00FF00", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#0000FF", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#FFFF00", 50)))
              .build();
      trackRepo.insert(track);

      // 2. Save Custom Rotation asset with name "Llany Rotations"
      com.antigravity.service.AssetService assetService =
          new com.antigravity.service.AssetService(
              dbCtx,
              java.nio.file.Paths.get(dbCtx.getDataRoot(), dbCtx.getCurrentDatabaseName(), "assets")
                  .toString());

      com.antigravity.proto.CustomHeat heat1 =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(1, 2, 3, 4))
              .setGroup(0)
              .build();
      com.antigravity.proto.CustomRotation rot1 =
          com.antigravity.proto.CustomRotation.newBuilder()
              .setNumDrivers(4)
              .addHeats(heat1)
              .build();

      assetService.saveCustomRotation(
          "llany-rot-uuid", "Llany Rotations", 4, java.util.Collections.singletonList(rot1));

      // 3. Test resolveCustomRotations with "Llany Rotations" directly
      List<com.antigravity.models.CustomRotation> resolved =
          realHandler.resolveCustomRotations("Llany Rotations");
      org.junit.Assert.assertNotNull(resolved);
      org.junit.Assert.assertEquals(1, resolved.size());
      org.junit.Assert.assertEquals(4, resolved.get(0).getNumDrivers());

      // 4. Validate Race referencing custom rotation by name in customRotationAssetId
      Race raceByName =
          new Race.Builder()
              .withName("Custom Rotation Race")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("Llany Rotations")
              .build();

      realHandler.validateRace(raceByName);

      // 5. Validate Race referencing custom rotation in customRotationAssetName
      Race raceByNameField =
          new Race.Builder()
              .withName("Custom Rotation Race 2")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetName("Llany Rotations")
              .build();

      realHandler.validateRace(raceByNameField);

      // 6. Validate Race with completely orphaned asset ID, falling back to track lanes
      Race raceOrphaned =
          new Race.Builder()
              .withName("Custom Rotation Orphaned")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("orphaned-uuid-missing")
              .build();

      realHandler.validateRace(raceOrphaned);
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testValidateRace_WithCustomRotationStepUp() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_stepup_custom_rot").getAbsolutePath()
            + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      com.antigravity.repository.SqliteRepository<com.antigravity.models.Track> trackRepo =
          new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class);
      com.antigravity.models.Track track =
          new com.antigravity.models.Track.Builder()
              .name("4 Lane Track")
              .entityId("track_4_lane")
              .lanes(
                  java.util.Arrays.asList(
                      new com.antigravity.models.Lane("#FFFFFF", "#FF0000", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#00FF00", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#0000FF", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#FFFF00", 50)))
              .build();
      trackRepo.insert(track);

      com.antigravity.service.AssetService assetService =
          new com.antigravity.service.AssetService(
              dbCtx,
              java.nio.file.Paths.get(dbCtx.getDataRoot(), dbCtx.getCurrentDatabaseName(), "assets")
                  .toString());

      // 1. Valid step-up rotation: Step 1 regular drivers with boundary, Step 2 step-ups
      com.antigravity.proto.CustomHeat validHeat1 =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(1, 2, 3, 4))
              .setGroup(0)
              .setIsStepUpBoundary(true)
              .setStep(1)
              .build();
      com.antigravity.proto.CustomHeat validHeat2 =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(-1, -2, 1, 2))
              .setGroup(0)
              .setIsStepUpBoundary(false)
              .setStep(2)
              .build();
      com.antigravity.proto.CustomRotation validRot =
          com.antigravity.proto.CustomRotation.newBuilder()
              .setNumDrivers(4)
              .addHeats(validHeat1)
              .addHeats(validHeat2)
              .build();
      assetService.saveCustomRotation(
          "valid-stepup-uuid", "Step Up Valid", 4, java.util.Collections.singletonList(validRot));

      Race validRace =
          new Race.Builder()
              .withName("Valid Step Up Race")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("valid-stepup-uuid")
              .build();
      realHandler.validateRace(validRace);

      // 2. Invalid step-up rotation: Step-up in Step 1
      com.antigravity.proto.CustomHeat invalidHeat1 =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(-1, 2, 3, 4))
              .setGroup(0)
              .setStep(1)
              .build();
      com.antigravity.proto.CustomRotation invalidRot1 =
          com.antigravity.proto.CustomRotation.newBuilder()
              .setNumDrivers(4)
              .addHeats(invalidHeat1)
              .build();
      assetService.saveCustomRotation(
          "invalid-step1-uuid",
          "Step 1 Step-Up",
          4,
          java.util.Collections.singletonList(invalidRot1));

      Race invalidRace1 =
          new Race.Builder()
              .withName("Invalid Step 1 Race")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("invalid-step1-uuid")
              .build();
      try {
        realHandler.validateRace(invalidRace1);
        org.junit.Assert.fail("Expected IllegalArgumentException for step-up in step 1");
      } catch (IllegalArgumentException e) {
        org.junit.Assert.assertEquals("Step-up drivers are not allowed in step 1", e.getMessage());
      }

      // 3. Invalid out-of-range driver index (< -numLanes)
      com.antigravity.proto.CustomHeat invalidHeat2 =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(-5, 1, 2, 3))
              .setGroup(0)
              .setStep(2)
              .build();
      com.antigravity.proto.CustomRotation invalidRot2 =
          com.antigravity.proto.CustomRotation.newBuilder()
              .setNumDrivers(4)
              .addHeats(validHeat1)
              .addHeats(invalidHeat2)
              .build();
      assetService.saveCustomRotation(
          "invalid-range-uuid",
          "Out of Range Step-Up",
          4,
          java.util.Collections.singletonList(invalidRot2));

      Race invalidRace2 =
          new Race.Builder()
              .withName("Invalid Range Race")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("invalid-range-uuid")
              .build();
      try {
        realHandler.validateRace(invalidRace2);
        org.junit.Assert.fail("Expected IllegalArgumentException for driver index out of range");
      } catch (IllegalArgumentException e) {
        org.junit.Assert.assertTrue(e.getMessage().contains("Invalid driver index -5"));
      }

      // 4. Custom rotation with driver index greater than rot.getNumDrivers() (e.g. driver 10 with
      // numDrivers 4) is valid
      com.antigravity.proto.CustomHeat validHighDriverHeat =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(10, 9, 8, 0))
              .setGroup(1)
              .setStep(1)
              .setIsStepUpBoundary(true)
              .build();
      com.antigravity.proto.CustomRotation validHighDriverRot =
          com.antigravity.proto.CustomRotation.newBuilder()
              .setNumDrivers(4)
              .addHeats(validHighDriverHeat)
              .build();
      assetService.saveCustomRotation(
          "valid-high-driver-uuid",
          "High Driver Custom Rotation",
          4,
          java.util.Collections.singletonList(validHighDriverRot));

      Race validHighDriverRace =
          new Race.Builder()
              .withName("High Driver Race")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("valid-high-driver-uuid")
              .build();
      realHandler.validateRace(validHighDriverRace);

      // 5. Driver index exceeding max limit (e.g. 101) throws exception
      com.antigravity.proto.CustomHeat invalidLimitHeat =
          com.antigravity.proto.CustomHeat.newBuilder()
              .addAllDriverIndices(java.util.Arrays.asList(101, 2, 3, 4))
              .setGroup(1)
              .setStep(2)
              .build();
      com.antigravity.proto.CustomRotation invalidLimitRot =
          com.antigravity.proto.CustomRotation.newBuilder()
              .setNumDrivers(4)
              .addHeats(invalidLimitHeat)
              .build();
      assetService.saveCustomRotation(
          "invalid-limit-uuid",
          "Exceed Limit Rotation",
          4,
          java.util.Collections.singletonList(invalidLimitRot));

      Race invalidLimitRace =
          new Race.Builder()
              .withName("Invalid Limit Race")
              .withTrackEntityId("track_4_lane")
              .withHeatRotationType(HeatRotationType.Custom)
              .withCustomRotationAssetId("invalid-limit-uuid")
              .build();
      try {
        realHandler.validateRace(invalidLimitRace);
        org.junit.Assert.fail("Expected IllegalArgumentException for driver index exceeding limit");
      } catch (IllegalArgumentException e) {
        org.junit.Assert.assertTrue(e.getMessage().contains("Invalid driver index 101"));
      }
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testGetRaces_IncludesCompatibilityStatus() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_compat").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_compat_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      com.antigravity.repository.SqliteRepository<Race> raceRepo =
          new com.antigravity.repository.SqliteRepository<>(dbCtx, "races", Race.class);

      // Normal race
      Race normalRace = new Race.Builder().withName("Normal GP").withEntityId("race_1").build();
      raceRepo.save(normalRace);

      // Degraded race (contains future advisory feature in raw json)
      String futureJson =
          "{\"entity_id\":\"race_2\",\"name\":\"Future GP\",\"future_feature\":\"enabled\"}";
      String sql = "INSERT INTO races (entity_id, json_data) VALUES ('race_2', ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, futureJson);
        pstmt.executeUpdate();
      }

      Context ctx = mock(Context.class);
      org.mockito.ArgumentCaptor<List> captor = org.mockito.ArgumentCaptor.forClass(List.class);
      realHandler.getRaces(ctx);
      verify(ctx).json(captor.capture());

      List<DatabaseTaskHandler.RaceResponse> list = captor.getValue();
      assertEquals(2, list.size());

      DatabaseTaskHandler.RaceResponse resp1 =
          list.stream().filter(r -> "race_1".equals(r.race.getEntityId())).findFirst().orElse(null);
      assertNotNull(resp1);
      assertEquals(
          com.antigravity.models.RaceCompatibility.Status.COMPATIBLE,
          resp1.compatibility.getStatus());
      assertTrue(resp1.compatibility.isCanRun());
      assertFalse(resp1.compatibility.isReadOnly());

      DatabaseTaskHandler.RaceResponse resp2 =
          list.stream().filter(r -> "race_2".equals(r.race.getEntityId())).findFirst().orElse(null);
      assertNotNull(resp2);
      assertEquals(
          com.antigravity.models.RaceCompatibility.Status.DEGRADED,
          resp2.compatibility.getStatus());
      assertTrue(resp2.compatibility.isCanRun());
      assertFalse(resp2.compatibility.isReadOnly());
      assertTrue(resp2.compatibility.getIgnoredFeatures().contains("future_feature"));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testHandleUpdateRace_IncompatibleRace_Returns400ReadOnly() throws Exception {
    String rootDir = tempFolder.newFolder("db_root_ro").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_ro_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      // Incompatible race with future unmapped scoring feature
      String incompatibleJson =
          "{\"entity_id\":\"race_incompat\",\"name\":\"Points Race\",\"future_scoring\":{\"enabled\":true}}";
      String sql = "INSERT INTO races (entity_id, json_data) VALUES ('race_incompat', ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, incompatibleJson);
        pstmt.executeUpdate();
      }

      Context ctx = mock(Context.class);
      when(ctx.pathParam("id")).thenReturn("race_incompat");
      when(ctx.status(400)).thenReturn(ctx);

      realHandler.handleUpdateRace(ctx);
      verify(ctx).status(400);
      verify(ctx).result(org.mockito.ArgumentMatchers.contains("read-only"));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testHandleCopyRace_IncompatibleRaceWithFallbacks_CreatesRunnableCopy()
      throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_copy").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_copy_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      String rawJson =
          "{\"entity_id\":\"race_orig\",\"name\":\"Championship\","
              + "\"points_scoring\":{\"enabled\":true},"
              + "\"overall_scoring\":{\"ranking_method\":\"POINTS\"},"
              + "\"_compat_meta\":{\"features\":["
              + "{\"id\":\"points_overall\",\"criticality\":\"REQUIRED\",\"fallback\":{\"target_path\":\"overall_scoring.ranking_method\",\"value\":\"LAP_COUNT\"}}"
              + "]}}";

      String sql = "INSERT INTO races (entity_id, json_data) VALUES ('race_orig', ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, rawJson);
        pstmt.executeUpdate();
      }

      Context ctx = mock(Context.class);
      when(ctx.pathParam("id")).thenReturn("race_orig");
      when(ctx.status(201)).thenReturn(ctx);

      org.mockito.ArgumentCaptor<DatabaseTaskHandler.RaceResponse> captor =
          org.mockito.ArgumentCaptor.forClass(DatabaseTaskHandler.RaceResponse.class);

      realHandler.handleCopyRace(ctx);
      verify(ctx).status(201);
      verify(ctx).json(captor.capture());

      DatabaseTaskHandler.RaceResponse response = captor.getValue();
      assertNotNull(response);
      assertEquals("Championship (Copy)", response.race.getName());
      assertEquals(
          com.antigravity.models.RaceCompatibility.Status.COMPATIBLE,
          response.compatibility.getStatus());
      assertTrue(response.compatibility.isCanRun());
      assertFalse(response.compatibility.isReadOnly());
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void
      testHandleCopyRace_IncompatibleRaceWithInvalidTiebreakerAndExtraFields_CreatesRunnableCopy()
          throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_copy2").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_copy_db2", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      String rawJson =
          "{\"entity_id\":\"race_2\",\"name\":\"Fixed Distance\",\"track_entity_id\":\"1\","
              + "\"overall_scoring\":{\"dropped_heats\":0,\"ranking_method\":\"AVERAGE_LAP\",\"tiebreaker\":\"FUTURE_TIEBREAKER\"},"
              + "\"crash_and_learn_options\":{\"enabled\":false,\"max_crashes\":3},"
              + "\"step_up\":0,"
              + "\"points_scoring\":{\"enabled\":false}}";

      String sql = "INSERT INTO races (entity_id, json_data) VALUES ('race_2', ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, rawJson);
        pstmt.executeUpdate();
      }

      Context ctx = mock(Context.class);
      when(ctx.pathParam("id")).thenReturn("race_2");
      when(ctx.status(201)).thenReturn(ctx);

      org.mockito.ArgumentCaptor<DatabaseTaskHandler.RaceResponse> captor =
          org.mockito.ArgumentCaptor.forClass(DatabaseTaskHandler.RaceResponse.class);

      realHandler.handleCopyRace(ctx);
      verify(ctx).status(201);
      verify(ctx).json(captor.capture());

      DatabaseTaskHandler.RaceResponse response = captor.getValue();
      assertNotNull(response);
      assertEquals("Fixed Distance (Copy)", response.race.getName());
      assertEquals(
          com.antigravity.models.OverallScoring.OverallRankingTiebreaker.AVERAGE_LAP_TIME,
          response.race.getOverallScoring().getTiebreaker());
      assertEquals(
          com.antigravity.models.RaceCompatibility.Status.COMPATIBLE,
          response.compatibility.getStatus());
      assertTrue(response.compatibility.isCanRun());
      assertFalse(response.compatibility.isReadOnly());
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testHandleCopyRace_PreservesDriverLaneSelectionAndAllFields() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_copy_dls").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_copy_db_dls", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    try {
      String rawJson =
          "{\"entity_id\":\"race_dls\",\"name\":\"DLS Race\",\"track_entity_id\":\"1\","
              + "\"driver_lane_selection\":true,"
              + "\"cars_stay_in_lanes\":true,"
              + "\"practice\":true,"
              + "\"step_up\":2,"
              + "\"overall_scoring\":{\"dropped_heats\":0,\"ranking_method\":\"LAP_COUNT\",\"tiebreaker\":\"FASTEST_LAP_TIME\"}}";

      String sql = "INSERT INTO races (entity_id, json_data) VALUES ('race_dls', ?)";
      try (java.sql.PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, rawJson);
        pstmt.executeUpdate();
      }

      Context ctx = mock(Context.class);
      when(ctx.pathParam("id")).thenReturn("race_dls");
      when(ctx.status(201)).thenReturn(ctx);

      org.mockito.ArgumentCaptor<DatabaseTaskHandler.RaceResponse> captor =
          org.mockito.ArgumentCaptor.forClass(DatabaseTaskHandler.RaceResponse.class);

      realHandler.handleCopyRace(ctx);
      verify(ctx).status(201);
      verify(ctx).json(captor.capture());

      DatabaseTaskHandler.RaceResponse response = captor.getValue();
      assertNotNull(response);
      assertEquals("DLS Race (Copy)", response.race.getName());
      assertTrue(
          "driver_lane_selection should be preserved on copy",
          response.race.isDriverLaneSelection());
      assertTrue(
          "cars_stay_in_lanes should be preserved on copy", response.race.isCarsStayInLanes());
      assertTrue("practice should be preserved on copy", response.race.isPractice());
      assertEquals(2, response.race.getStepUp());

      com.antigravity.repository.SqliteRepository<Race> repo =
          new com.antigravity.repository.SqliteRepository<>(dbCtx, "races", Race.class);
      Race fromDb = repo.findByEntityId(response.race.getEntityId());
      assertNotNull(fromDb);
      assertTrue(
          "driver_lane_selection should be persisted in database", fromDb.isDriverLaneSelection());
      assertTrue("cars_stay_in_lanes should be persisted in database", fromDb.isCarsStayInLanes());
      assertTrue("practice should be persisted in database", fromDb.isPractice());
      assertEquals(2, fromDb.getStepUp());
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testPreviewAndGenerateHeats_DoNotAcquireSleepLockOrBroadcast() throws Exception {
    String rootDir =
        tempFolder.newFolder("db_root_ephemeral").getAbsolutePath() + java.io.File.separator;
    DatabaseContext dbCtx = new DatabaseContext("test_ephemeral_db", null, rootDir);
    Javalin app = mock(Javalin.class);
    RaceHeatTaskHandler realHandler = new RaceHeatTaskHandler(dbCtx, app);

    final Thread testThread = Thread.currentThread();
    final List<String> spawnedOnTestThread = new java.util.concurrent.CopyOnWriteArrayList<>();
    final List<Object> broadcastsOnTestThread = new java.util.concurrent.CopyOnWriteArrayList<>();

    com.antigravity.service.SleepPreventionService sleepService =
        com.antigravity.service.SleepPreventionService.getInstance();
    com.antigravity.service.SleepPreventionService.ProcessSpawner mockSpawner =
        mock(com.antigravity.service.SleepPreventionService.ProcessSpawner.class);
    org.mockito.Mockito.doAnswer(
            inv -> {
              if (Thread.currentThread() == testThread) {
                spawnedOnTestThread.add(java.util.Arrays.toString((String[]) inv.getArgument(0)));
              }
              return mock(Process.class);
            })
        .when(mockSpawner)
        .spawn(any());
    sleepService.setProcessSpawner(mockSpawner);

    com.antigravity.race.ClientSubscriptionManager originalMgr =
        com.antigravity.race.ClientSubscriptionManager.getInstance();
    com.antigravity.race.ClientSubscriptionManager mockMgr =
        mock(com.antigravity.race.ClientSubscriptionManager.class);
    org.mockito.Mockito.doAnswer(
            inv -> {
              if (Thread.currentThread() == testThread) {
                broadcastsOnTestThread.add(inv.getArgument(0));
              }
              return null;
            })
        .when(mockMgr)
        .broadcast(any());
    org.mockito.Mockito.doAnswer(
            inv -> {
              if (Thread.currentThread() == testThread) {
                broadcastsOnTestThread.add(inv.getArgument(0));
              }
              return java.util.concurrent.CompletableFuture.completedFuture(null);
            })
        .when(mockMgr)
        .broadcastAsync(any());
    com.antigravity.race.ClientSubscriptionManager.setInstance(mockMgr);

    try {
      com.antigravity.repository.SqliteRepository<com.antigravity.models.Track> trackRepo =
          new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "tracks", com.antigravity.models.Track.class);
      com.antigravity.models.Track track =
          new com.antigravity.models.Track.Builder()
              .name("Preview Track")
              .entityId("t_prev")
              .lanes(
                  java.util.Arrays.asList(
                      new com.antigravity.models.Lane("#FFFFFF", "#FF0000", 50),
                      new com.antigravity.models.Lane("#FFFFFF", "#00FF00", 50)))
              .build();
      trackRepo.insert(track);

      com.antigravity.repository.SqliteRepository<Race> raceRepo =
          new com.antigravity.repository.SqliteRepository<>(dbCtx, "races", Race.class);
      Race race =
          new Race.Builder()
              .withName("Preview Race")
              .withEntityId("r_prev")
              .withTrackEntityId("t_prev")
              .withHeatRotationType(HeatRotationType.RoundRobin)
              .build();
      raceRepo.insert(race);

      // 1. previewHeats
      Context ctxPreview = mock(Context.class);
      Map<String, Object> prevBody = new HashMap<>();
      prevBody.put("driverCount", 4);
      prevBody.put("trackId", "t_prev");
      prevBody.put("rotationType", "RoundRobin");
      when(ctxPreview.bodyAsClass(Map.class)).thenReturn(prevBody);
      realHandler.previewHeats(ctxPreview);
      verify(ctxPreview).json(any());

      // 2. generateHeats
      Context ctxGen = mock(Context.class);
      when(ctxGen.pathParam("id")).thenReturn("r_prev");
      Map<String, Number> genBody = new HashMap<>();
      genBody.put("driverCount", 4);
      when(ctxGen.bodyAsClass(Map.class)).thenReturn(genBody);
      realHandler.generateHeats(ctxGen);
      verify(ctxGen).json(any());

      assertTrue(
          "previewHeats/generateHeats must not acquire sleep lock: " + spawnedOnTestThread,
          spawnedOnTestThread.isEmpty());
      assertTrue(
          "previewHeats/generateHeats must not broadcast on test thread: " + broadcastsOnTestThread,
          broadcastsOnTestThread.isEmpty());

      // Verify infiniteTimesThrough persists through create, update, and Builder.from
      Race infiniteRace =
          new Race.Builder()
              .withName("Infinite Enduro")
              .withTrackEntityId("t_prev")
              .withHeatRotationType(HeatRotationType.RoundRobin)
              .withHeatTimesThrough(3)
              .withInfiniteTimesThrough(true)
              .build();
      Race createdInfinite = realHandler.createRace(infiniteRace);
      assertTrue(createdInfinite.isInfiniteTimesThrough());
      assertEquals(3, createdInfinite.getHeatTimesThrough());
      Race copied = new Race.Builder().from(createdInfinite).build();
      assertTrue(copied.isInfiniteTimesThrough());
      assertEquals(3, copied.getHeatTimesThrough());

      // Verify allowFinishDnfTime persists through create, SQLite round-trip, update, and
      // Builder.from
      Race dnfRace =
          new Race.Builder()
              .withName("DNF Timer Race")
              .withTrackEntityId("t_prev")
              .withHeatRotationType(HeatRotationType.RoundRobin)
              .withHeatScoring(
                  new com.antigravity.models.HeatScoring(
                      com.antigravity.models.HeatScoring.FinishMethod.Lap,
                      10,
                      com.antigravity.models.HeatScoring.HeatRanking.LAP_COUNT,
                      com.antigravity.models.HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME,
                      com.antigravity.models.HeatScoring.AllowFinish.SingleLap,
                      15.5))
              .build();
      Race createdDnf = realHandler.createRace(dnfRace);
      assertEquals(15.5, createdDnf.getHeatScoring().getAllowFinishDnfTime(), 0.001);
      Race reloadedDnf = raceRepo.findByEntityId(createdDnf.getEntityId());
      assertNotNull(reloadedDnf);
      assertEquals(15.5, reloadedDnf.getHeatScoring().getAllowFinishDnfTime(), 0.001);

      Race updatedPayload =
          new Race.Builder()
              .from(reloadedDnf)
              .withHeatScoring(
                  new com.antigravity.models.HeatScoring(
                      com.antigravity.models.HeatScoring.FinishMethod.Timed,
                      120,
                      com.antigravity.models.HeatScoring.HeatRanking.LAP_COUNT,
                      com.antigravity.models.HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME,
                      com.antigravity.models.HeatScoring.AllowFinish.Allow,
                      22.0))
              .build();
      Race updatedDnf = realHandler.updateRace(createdDnf.getEntityId(), updatedPayload);
      assertEquals(22.0, updatedDnf.getHeatScoring().getAllowFinishDnfTime(), 0.001);
      Race reloadedUpdated = raceRepo.findByEntityId(createdDnf.getEntityId());
      assertEquals(22.0, reloadedUpdated.getHeatScoring().getAllowFinishDnfTime(), 0.001);
    } finally {
      com.antigravity.race.ClientSubscriptionManager.setInstance(originalMgr);
      sleepService.releaseSleepLock();
      sleepService.setProcessSpawner(null);
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }
}
