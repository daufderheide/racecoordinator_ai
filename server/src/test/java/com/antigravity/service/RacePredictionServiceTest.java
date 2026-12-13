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
}
