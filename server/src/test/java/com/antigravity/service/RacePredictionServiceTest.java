package com.antigravity.service;

import static org.junit.Assert.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.models.Race;
import com.antigravity.models.RacePredictionRecord;
import com.antigravity.models.RacePredictionRecord.PredictionSnapshot;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import org.junit.Before;
import org.junit.Test;

public class RacePredictionServiceTest {

  private RacePredictionService service;
  private DatabaseContext mockDb;
  private Race mockRace;
  private List<RaceParticipant> participants;
  private List<Heat> heats;

  @Before
  public void setUp() {
    service = RacePredictionService.getInstance();
    mockDb = mock(DatabaseContext.class);
    mockRace = mock(Race.class);
    when(mockRace.getTrackEntityId()).thenReturn("track_1");

    participants = new ArrayList<>();
    heats = new ArrayList<>();

    Driver d1 = new Driver("Alice", "Alice", "d1", null);
    Driver d2 = new Driver("Bob", "Bob", "d2", null);

    RaceParticipant rp1 = new RaceParticipant(d1);
    RaceParticipant rp2 = new RaceParticipant(d2);

    participants.add(rp1);
    participants.add(rp2);

    DriverHeatData dhd1 = new DriverHeatData(rp1);
    dhd1.setLane(0);

    DriverHeatData dhd2 = new DriverHeatData(rp2);
    dhd2.setLane(1);

    List<DriverHeatData> heatDrivers = new ArrayList<>();
    heatDrivers.add(dhd1);
    heatDrivers.add(dhd2);

    heats.add(new Heat(1, heatDrivers, false));
  }

  @Test
  public void testGenerateAndSavePreRacePrediction() {
    RacePredictionRecord record =
        service.generateAndSavePreRacePrediction(
            mockDb, "race_1", mockRace, participants, heats, true);

    assertNotNull(record);
    assertNotNull(record.getPreRace());
  }

  @Test
  public void testUpdateRealtimePrediction() {
    PredictionSnapshot snapshot =
        service.updateRealtimePrediction(
            mockDb, "race_1", mockRace, participants, heats, 0, new HashMap<>(), true);

    assertNotNull(snapshot);
  }

  @Test
  public void testPreRacePredictionRecordImmutability() {
    RacePredictionRecord existingRecord = new RacePredictionRecord();
    existingRecord.setRaceId("race_cached");
    PredictionSnapshot existingSnapshot = new PredictionSnapshot();
    existingRecord.setPreRace(existingSnapshot);

    RacePredictionRecord record =
        service.generateAndSavePreRacePrediction(
            null, "race_cached", mockRace, participants, heats, true);

    assertNotNull(record);
    assertNotNull(record.getPreRace());
  }

  @Test
  public void testGeneratePreRacePrediction_RegeneratesWhenParticipantsChange() {
    RacePredictionRecord initialRecord =
        service.generateAndSavePreRacePrediction(
            null, "race_test_participants", mockRace, participants, heats, true);

    assertNotNull(initialRecord);
    org.junit.Assert.assertEquals(2, initialRecord.getPreRace().getProjectedStandings().size());

    // Add new driver
    Driver d3 = new Driver("Charlie", "Charlie", "d3", null);
    RaceParticipant rp3 = new RaceParticipant(d3);
    List<RaceParticipant> updatedParticipants = new ArrayList<>(participants);
    updatedParticipants.add(rp3);

    DriverHeatData dhd3 = new DriverHeatData(rp3);
    dhd3.setLane(2);
    List<DriverHeatData> updatedHeatDrivers = new ArrayList<>(heats.get(0).getDrivers());
    updatedHeatDrivers.add(dhd3);
    List<Heat> updatedHeats = new ArrayList<>();
    updatedHeats.add(new Heat(1, updatedHeatDrivers, false));

    // Calling generateAndSavePreRacePrediction with updated participants should return a snapshot
    // with 3 drivers
    RacePredictionRecord updatedRecord =
        service.generateAndSavePreRacePrediction(
            null,
            "race_test_participants",
            mockRace,
            updatedParticipants,
            updatedHeats,
            true,
            false);

    assertNotNull(updatedRecord);
    org.junit.Assert.assertEquals(3, updatedRecord.getPreRace().getProjectedStandings().size());
  }

  @Test
  public void testDriverProjectionSerialization() throws Exception {
    com.fasterxml.jackson.databind.ObjectMapper mapper =
        new com.fasterxml.jackson.databind.ObjectMapper();

    java.util.Map<String, Double> laneMap = new HashMap<>();
    laneMap.put("Lane 1", 3.25);

    RacePredictionRecord.DriverProjection dp =
        new RacePredictionRecord.DriverProjection(
            "d1", "Alice", 1, 45.0, 180.0, 0.99, 1.0, 3.25, 0.25, 38, laneMap, 10, 3.20, 992, 1000);

    String json = mapper.writeValueAsString(dp);
    RacePredictionRecord.DriverProjection deserialized =
        mapper.readValue(json, RacePredictionRecord.DriverProjection.class);

    org.junit.Assert.assertEquals(992, deserialized.getSimulatedWins());
    org.junit.Assert.assertEquals(1000, deserialized.getTotalSimulations());
    org.junit.Assert.assertEquals(3.25, deserialized.getPriorMedianLapTime(), 0.001);
    org.junit.Assert.assertEquals(0.25, deserialized.getPriorStdDev(), 0.001);
    org.junit.Assert.assertEquals(38, deserialized.getHistoricalLaps());
    org.junit.Assert.assertEquals(1, deserialized.getPerLaneMedians().size());
  }

  @Test
  public void testTeamPrediction_ShowsOnlyTeamAndResetsStaleMemberDriverCache() throws Exception {
    java.io.File tempDir =
        java.nio.file.Files.createTempDirectory("race_pred_svc_team_test").toFile();
    DatabaseContext dbCtx =
        new DatabaseContext("testdb", null, tempDir.getAbsolutePath() + java.io.File.separator);
    try {
      String raceId = "race_team_only";
      Driver m1 = new Driver("Austin", "Austin", "m1", null);
      Driver m2 = new Driver("Dave", "Dave", "m2", null);
      com.antigravity.models.Team team =
          new com.antigravity.models.Team(
              "The Boys", null, java.util.Arrays.asList("m1", "m2"), "team_boys", null);

      RaceParticipant teamRp = new RaceParticipant(team);
      teamRp.setTeamDrivers(java.util.Arrays.asList(m1, m2));
      DriverHeatData dhd = new DriverHeatData(teamRp);
      dhd.setLane(0);
      dhd.setActualDriver(m1);
      List<Heat> teamHeats =
          java.util.Collections.singletonList(
              new Heat(1, java.util.Collections.singletonList(dhd), false));

      // Seed prior run containing individual member drivers
      RacePredictionRecord stale = new RacePredictionRecord();
      stale.setRaceId(raceId);
      stale.setTimestamp(500L);
      PredictionSnapshot oldSnap = new PredictionSnapshot();
      oldSnap.setProjectedStandings(
          java.util.Arrays.asList(
              new RacePredictionRecord.DriverProjection("m1", "Austin", 1, 20.0, 80.0, 0.5, 1.0),
              new RacePredictionRecord.DriverProjection("m2", "Dave", 2, 19.0, 82.0, 0.5, 1.0)));
      stale.setPreRace(oldSnap);
      stale.setRealtimeSnapshots(java.util.Collections.singletonList(oldSnap));
      DatabaseService.getInstance().saveRacePredictionRecord(dbCtx, stale, false);

      // Update realtime prediction when team replaces individual drivers
      PredictionSnapshot updatedSnap =
          service.updateRealtimePrediction(
              dbCtx,
              raceId,
              mockRace,
              java.util.Collections.singletonList(teamRp),
              teamHeats,
              0,
              new HashMap<>(),
              false);

      org.junit.Assert.assertEquals(1, updatedSnap.getProjectedStandings().size());
      org.junit.Assert.assertEquals(
          "team_boys", updatedSnap.getProjectedStandings().get(0).getDriverId());
      org.junit.Assert.assertEquals(
          "The Boys", updatedSnap.getProjectedStandings().get(0).getDriverName());

      RacePredictionRecord reloaded =
          DatabaseService.getInstance().getRacePredictionRecord(dbCtx, raceId, false);
      org.junit.Assert.assertNotNull(reloaded);
      org.junit.Assert.assertEquals(1, reloaded.getPreRace().getProjectedStandings().size());
      org.junit.Assert.assertEquals(
          "team_boys", reloaded.getPreRace().getProjectedStandings().get(0).getDriverId());
      org.junit.Assert.assertEquals(1, reloaded.getRealtimeSnapshots().size());

      // prepareForNewRace clears record if roster differs
      service.prepareForNewRace(dbCtx, raceId, participants, false);
      org.junit.Assert.assertNull(
          DatabaseService.getInstance().getRacePredictionRecord(dbCtx, raceId, false));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testUpdateRealtimePrediction_CreatesCleanPreRaceWithoutEmpiricalBlending()
      throws Exception {
    java.io.File tempDir =
        java.nio.file.Files.createTempDirectory("race_pred_clean_prerace").toFile();
    DatabaseContext dbCtx =
        new DatabaseContext("testdb", null, tempDir.getAbsolutePath() + java.io.File.separator);
    try {
      String raceId = "race_clean_prerace";
      com.antigravity.race.prediction.PredictionEngine.DriverHeatState state1 =
          new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
      state1.totalLapsCompleted = 3.0;
      state1.currentHeatLapsCompleted = 3.0;
      state1.currentHeatLapTimes.addAll(java.util.Arrays.asList(3.5, 3.6, 3.55));
      state1.allRaceLapTimes.addAll(java.util.Arrays.asList(3.5, 3.6, 3.55));
      java.util.Map<String, com.antigravity.race.prediction.PredictionEngine.DriverHeatState>
          heatStates = new HashMap<>();
      heatStates.put("d1", state1);

      PredictionSnapshot liveSnap =
          service.updateRealtimePrediction(
              dbCtx, raceId, mockRace, participants, heats, 0, heatStates, false);
      assertNotNull(liveSnap);

      RacePredictionRecord saved =
          DatabaseService.getInstance().getRacePredictionRecord(dbCtx, raceId, false);
      assertNotNull(saved);
      assertNotNull(saved.getPreRace());
      org.junit.Assert.assertEquals(1, saved.getRealtimeSnapshots().size());
      for (RacePredictionRecord.DriverProjection dp : saved.getPreRace().getProjectedStandings()) {
        org.junit.Assert.assertEquals(0, dp.getEmpiricalLaps());
      }
      org.junit.Assert.assertEquals(
          3,
          saved.getRealtimeSnapshots().get(0).getProjectedStandings().stream()
              .filter(dp -> "d1".equals(dp.getDriverId()))
              .findFirst()
              .get()
              .getEmpiricalLaps());

      // prepareForNewRace clears stale prior run records that already had realtime snapshots
      service.prepareForNewRace(dbCtx, raceId, participants, false);
      org.junit.Assert.assertNull(
          DatabaseService.getInstance().getRacePredictionRecord(dbCtx, raceId, false));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testPreviewPreRacePrediction_DoesNotPersistRecord() throws Exception {
    java.io.File tempDir =
        java.nio.file.Files.createTempDirectory("race_pred_preview_test").toFile();
    DatabaseContext dbCtx =
        new DatabaseContext("testdb", null, tempDir.getAbsolutePath() + java.io.File.separator);
    try {
      String raceId = "race_preview_no_persist";
      when(mockRace.getEntityId()).thenReturn(raceId);
      PredictionSnapshot snap =
          service.previewPreRacePrediction(dbCtx, mockRace, participants, heats, false);

      assertNotNull(snap);
      org.junit.Assert.assertEquals(2, snap.getProjectedStandings().size());
      org.junit.Assert.assertNull(
          DatabaseService.getInstance().getRacePredictionRecord(dbCtx, raceId, false));
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testPreviewForLineup_SynthesizesStatsFromRaceHistoryWhenStatsMissing()
      throws Exception {
    java.io.File tempDir =
        java.nio.file.Files.createTempDirectory("race_pred_history_synth").toFile();
    DatabaseContext dbCtx =
        new DatabaseContext("testdb", null, tempDir.getAbsolutePath() + java.io.File.separator);
    try {
      String trackId = "track_synth";
      com.antigravity.models.Lane lane1 =
          new com.antigravity.models.Lane("#ff0000", "#ffffff", 1, "l1", null);
      com.antigravity.models.Lane lane2 =
          new com.antigravity.models.Lane("#0000ff", "#ffffff", 2, "l2", null);
      com.antigravity.models.Track track =
          new com.antigravity.models.Track(
              "Synth Track",
              100,
              java.util.Arrays.asList(lane1, lane2),
              null,
              null,
              null,
              null,
              trackId,
              null);
      com.antigravity.models.Race raceModel =
          new com.antigravity.models.Race.Builder()
              .withEntityId("race_synth")
              .withName("Synth Race")
              .withTrackEntityId(trackId)
              .withMinLapTime(1.0)
              .withHeatScoring(
                  new com.antigravity.models.HeatScoring(
                      com.antigravity.models.HeatScoring.FinishMethod.Lap,
                      10,
                      com.antigravity.models.HeatScoring.HeatRanking.LAP_COUNT,
                      com.antigravity.models.HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                      com.antigravity.models.HeatScoring.AllowFinish.None))
              .build();

      Driver d1 = new Driver("Alice", "Alice", "d1", null);
      Driver d2 = new Driver("Bob", "Bob", "d2", null);
      new com.antigravity.repository.SqliteRepository<>(dbCtx, "drivers", Driver.class).insert(d1);
      new com.antigravity.repository.SqliteRepository<>(dbCtx, "drivers", Driver.class).insert(d2);

      RaceParticipant rp1 = new RaceParticipant(d1);
      RaceParticipant rp2 = new RaceParticipant(d2);
      DriverHeatData dhd1 = new DriverHeatData(rp1);
      dhd1.setLane(0);
      dhd1.addLap(0.5, false, false); // below minLapTime, ignored
      dhd1.addLap(3.2, false, true);
      dhd1.addLap(3.3, false, true);
      dhd1.addLap(3.25, false, true);

      DriverHeatData dhd2 = new DriverHeatData(rp2);
      dhd2.setLane(1);
      dhd2.addLap(4.4, false, true);
      dhd2.addLap(4.5, false, true);
      dhd2.addLap(4.45, false, true);

      Heat histHeat = new Heat(1, java.util.Arrays.asList(dhd1, dhd2), false);
      com.antigravity.models.RaceHistoryRecord hist =
          new com.antigravity.models.RaceHistoryRecord();
      hist.setId("hist_synth_1");
      hist.setModel(raceModel);
      hist.setTrack(track);
      hist.setHeats(java.util.Collections.singletonList(histHeat));
      hist.setDemo(false);
      new com.antigravity.repository.SqliteRepository<>(
              dbCtx, "race_history", com.antigravity.models.RaceHistoryRecord.class)
          .insert(hist);

      PredictionSnapshot snap =
          service.previewForLineup(
              dbCtx, raceModel, track, java.util.Arrays.asList("d_d1", "d_d2"), false);
      assertNotNull(snap);
      org.junit.Assert.assertEquals(2, snap.getProjectedStandings().size());
      org.junit.Assert.assertEquals("d1", snap.getProjectedStandings().get(0).getDriverId());
      org.junit.Assert.assertTrue(snap.getProjectedStandings().get(0).getTotalSimulations() > 0);
      org.junit.Assert.assertTrue(snap.getProjectedStandings().get(0).getWinProbability() > 0.5);
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }

  @Test
  public void testPreviewForLineupWithScope_AutoDemoFallbackAndExplicitModes() throws Exception {
    java.io.File tempDir = java.nio.file.Files.createTempDirectory("race_pred_scope_test").toFile();
    DatabaseContext dbCtx =
        new DatabaseContext("testdb", null, tempDir.getAbsolutePath() + java.io.File.separator);
    try {
      String trackId = "track_scope";
      com.antigravity.models.Lane lane1 =
          new com.antigravity.models.Lane("#ff0000", "#ffffff", 1, "l1", null);
      com.antigravity.models.Lane lane2 =
          new com.antigravity.models.Lane("#0000ff", "#ffffff", 2, "l2", null);
      com.antigravity.models.Track track =
          new com.antigravity.models.Track(
              "Scope Track",
              100,
              java.util.Arrays.asList(lane1, lane2),
              null,
              null,
              null,
              null,
              trackId,
              null);
      com.antigravity.models.Race raceModel =
          new com.antigravity.models.Race.Builder()
              .withEntityId("race_scope")
              .withName("Single Heat")
              .withTrackEntityId(trackId)
              .build();

      Driver d1 = new Driver("Alice", "Alice", "d1", null);
      Driver d2 = new Driver("Bob", "Bob", "d2", null);
      new com.antigravity.repository.SqliteRepository<>(dbCtx, "drivers", Driver.class).insert(d1);
      new com.antigravity.repository.SqliteRepository<>(dbCtx, "drivers", Driver.class).insert(d2);

      // Save ONLY demo track stats first
      com.antigravity.models.DriverTrackStats demo1 = new com.antigravity.models.DriverTrackStats();
      demo1.setId("d1_" + trackId);
      demo1.setDriverId("d1");
      demo1.setTrackId(trackId);
      demo1.setOverallMedianLapTime(3.5);
      demo1.setTotalLaps(30);
      DatabaseService.getInstance().saveDriverTrackStats(dbCtx, demo1, true);

      com.antigravity.models.DriverTrackStats demo2 = new com.antigravity.models.DriverTrackStats();
      demo2.setId("d2_" + trackId);
      demo2.setDriverId("d2");
      demo2.setTrackId(trackId);
      demo2.setOverallMedianLapTime(4.2);
      demo2.setTotalLaps(30);
      DatabaseService.getInstance().saveDriverTrackStats(dbCtx, demo2, true);

      List<String> driverIds = java.util.Arrays.asList("d_d1", "d_d2");

      // auto mode falls back to demo when no real data exists
      RacePredictionService.PreviewPredictionResult autoDemo =
          service.previewForLineupWithScope(dbCtx, raceModel, track, driverIds, "auto");
      org.junit.Assert.assertTrue(autoDemo.isDemo());
      org.junit.Assert.assertFalse(autoDemo.isHasRealData());
      org.junit.Assert.assertTrue(autoDemo.isHasDemoData());
      org.junit.Assert.assertTrue(
          autoDemo.getSnapshot().getProjectedStandings().get(0).getTotalSimulations() > 0);

      // explicit real mode stays empty without real stats
      RacePredictionService.PreviewPredictionResult realOnly =
          service.previewForLineupWithScope(dbCtx, raceModel, track, driverIds, "real");
      org.junit.Assert.assertFalse(realOnly.isDemo());
      org.junit.Assert.assertEquals(
          0, realOnly.getSnapshot().getProjectedStandings().get(0).getTotalSimulations());

      // Now add real stats: auto mode prefers real data while reporting hasDemoData=true
      com.antigravity.models.DriverTrackStats real1 = new com.antigravity.models.DriverTrackStats();
      real1.setId("d1_" + trackId);
      real1.setDriverId("d1");
      real1.setTrackId(trackId);
      real1.setOverallMedianLapTime(4.8);
      real1.setTotalLaps(20);
      DatabaseService.getInstance().saveDriverTrackStats(dbCtx, real1, false);

      com.antigravity.models.DriverTrackStats real2 = new com.antigravity.models.DriverTrackStats();
      real2.setId("d2_" + trackId);
      real2.setDriverId("d2");
      real2.setTrackId(trackId);
      real2.setOverallMedianLapTime(3.9);
      real2.setTotalLaps(20);
      DatabaseService.getInstance().saveDriverTrackStats(dbCtx, real2, false);

      RacePredictionService.PreviewPredictionResult autoReal =
          service.previewForLineupWithScope(dbCtx, raceModel, track, driverIds, "auto");
      org.junit.Assert.assertFalse(autoReal.isDemo());
      org.junit.Assert.assertTrue(autoReal.isHasRealData());
      org.junit.Assert.assertTrue(autoReal.isHasDemoData());
      // In real stats d2 (3.9s) beats d1 (4.8s)
      org.junit.Assert.assertEquals(
          "d2", autoReal.getSnapshot().getProjectedStandings().get(0).getDriverId());

      // explicit demo mode still switches back to demo (d1 beats d2)
      RacePredictionService.PreviewPredictionResult forcedDemo =
          service.previewForLineupWithScope(dbCtx, raceModel, track, driverIds, "demo");
      org.junit.Assert.assertTrue(forcedDemo.isDemo());
      org.junit.Assert.assertEquals(
          "d1", forcedDemo.getSnapshot().getProjectedStandings().get(0).getDriverId());
    } finally {
      if (dbCtx.getConnection() != null) {
        dbCtx.getConnection().close();
      }
    }
  }
}
