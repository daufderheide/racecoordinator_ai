package com.antigravity.race.prediction;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.antigravity.models.Driver;
import com.antigravity.models.DriverTrackStats;
import com.antigravity.models.PredictionEvaluationRecord;
import com.antigravity.models.RacePredictionRecord.DriverProjection;
import com.antigravity.models.RacePredictionRecord.PredictionSnapshot;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.Before;
import org.junit.Test;

public class PredictionEngineTest {

  private PredictionEngine engine;
  private List<RaceParticipant> participants;
  private List<Heat> heats;
  private Map<String, DriverTrackStats> statsMap;

  @Before
  public void setUp() {
    engine = new PredictionEngine(12345L);

    participants = new ArrayList<>();
    heats = new ArrayList<>();
    statsMap = new HashMap<>();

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

    DriverTrackStats stats1 = new DriverTrackStats();
    stats1.setDriverId("d1");
    stats1.setTrackId("t1");
    stats1.setOverallMedianLapTime(4.0);

    DriverTrackStats stats2 = new DriverTrackStats();
    stats2.setDriverId("d2");
    stats2.setTrackId("t1");
    stats2.setOverallMedianLapTime(4.5);

    statsMap.put("d1", stats1);
    statsMap.put("d2", stats2);
  }

  @Test
  public void testPreRacePredictionProbabilitiesSumToOne() {
    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(null, participants, heats, statsMap);

    assertNotNull(snapshot);
    assertEquals(2, snapshot.getProjectedStandings().size());

    double sumWin = 0.0;
    for (double winProb : snapshot.getWinProbabilities().values()) {
      sumWin += winProb;
    }
    assertEquals(1.0, sumWin, 0.05);

    assertTrue(snapshot.getWinProbabilities().get("d1") > snapshot.getWinProbabilities().get("d2"));
  }

  @Test
  public void testRealtimePredictionUpdate() {
    Map<String, com.antigravity.race.prediction.PredictionEngine.DriverHeatState> actualLapsSoFar =
        new HashMap<>();
    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d1State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    d1State.totalLapsCompleted = 20.0;
    actualLapsSoFar.put("d1", d1State);

    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d2State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    d2State.totalLapsCompleted = 15.0;
    actualLapsSoFar.put("d2", d2State);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(null, participants, heats, statsMap, 0, actualLapsSoFar);

    assertNotNull(snapshot);
    assertTrue(snapshot.getWinProbabilities().get("d1") > snapshot.getWinProbabilities().get("d2"));
  }

  @Test
  public void testEvaluatePredictionAccuracy() {
    PredictionSnapshot preRaceSnapshot =
        engine.generatePreRacePrediction(null, participants, heats, statsMap);

    List<DriverProjection> actualStandings = new ArrayList<>();
    actualStandings.add(new DriverProjection("d1", "Alice", 1, 45.0, 180.0, 1.0, 1.0));
    actualStandings.add(new DriverProjection("d2", "Bob", 2, 40.0, 180.0, 0.0, 1.0));

    PredictionEvaluationRecord eval =
        engine.evaluatePredictionAccuracy("race_101", preRaceSnapshot, actualStandings);

    assertNotNull(eval);
    assertEquals("race_101", eval.getRaceId());
    assertTrue(eval.getBrierScore() >= 0.0);
    assertEquals(0.0, eval.getRankMae(), 0.001);
  }

  @Test
  public void testEvaluatePredictionAccuracy_CanonicalDriverIdMatching() {
    PredictionSnapshot preRaceSnapshot =
        engine.generatePreRacePrediction(null, participants, heats, statsMap);

    // actualStandings uses canonical driver entity IDs ("d1", "d2") matching preRaceSnapshot
    List<DriverProjection> actualStandings = new ArrayList<>();
    actualStandings.add(new DriverProjection("d1", "Alice", 1, 45.0, 180.0, 1.0, 1.0));
    actualStandings.add(new DriverProjection("d2", "Bob", 2, 40.0, 180.0, 0.0, 1.0));

    PredictionEvaluationRecord eval =
        engine.evaluatePredictionAccuracy("race_canonical_102", preRaceSnapshot, actualStandings);

    assertNotNull(eval);
    assertNotNull(eval.getDriverEvaluations());
    assertFalse(
        "Driver evaluations must not be empty when matching canonical driver IDs",
        eval.getDriverEvaluations().isEmpty());
    assertEquals(2, eval.getDriverEvaluations().size());
  }

  @Test
  public void testPreRacePredictionDeterministicSeeding() {
    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    when(raceModel.getEntityId()).thenReturn("race_seed_deterministic_123");

    PredictionSnapshot snapshot1 =
        engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);
    PredictionSnapshot snapshot2 =
        engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);
    PredictionSnapshot snapshot3 =
        engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);

    assertNotNull(snapshot1);
    assertNotNull(snapshot2);
    assertNotNull(snapshot3);

    assertEquals(snapshot1.getWinProbabilities(), snapshot2.getWinProbabilities());
    assertEquals(snapshot2.getWinProbabilities(), snapshot3.getWinProbabilities());

    assertEquals(
        snapshot1.getProjectedStandings().get(0).getProjectedLaps(),
        snapshot2.getProjectedStandings().get(0).getProjectedLaps(),
        0.001);
  }

  @Test
  public void testUniqueProjectedRanksDense() {
    Driver d3 = new Driver("Charlie", "Charlie", "d3", null);
    Driver d4 = new Driver("Dave", "Dave", "d4", null);
    RaceParticipant rp3 = new RaceParticipant(d3);
    RaceParticipant rp4 = new RaceParticipant(d4);

    participants.add(rp3);
    participants.add(rp4);

    DriverHeatData dhd3 = new DriverHeatData(rp3);
    dhd3.setLane(2);
    DriverHeatData dhd4 = new DriverHeatData(rp4);
    dhd4.setLane(3);

    heats.get(0).getDrivers().add(dhd3);
    heats.get(0).getDrivers().add(dhd4);

    DriverTrackStats stats3 = new DriverTrackStats();
    stats3.setDriverId("d3");
    stats3.setTrackId("t1");
    stats3.setOverallMedianLapTime(4.2);
    statsMap.put("d3", stats3);

    DriverTrackStats stats4 = new DriverTrackStats();
    stats4.setDriverId("d4");
    stats4.setTrackId("t1");
    stats4.setOverallMedianLapTime(4.8);
    statsMap.put("d4", stats4);

    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    when(raceModel.getEntityId()).thenReturn("race_dense_ranks");

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);
    assertNotNull(snapshot);
    assertEquals(4, snapshot.getProjectedStandings().size());

    List<Integer> ranks = new ArrayList<>();
    for (DriverProjection dp : snapshot.getProjectedStandings()) {
      ranks.add(dp.getProjectedRank());
    }

    assertEquals(4, ranks.size());
    assertTrue(ranks.contains(1));
    assertTrue(ranks.contains(2));
    assertTrue(ranks.contains(3));
    assertTrue(ranks.contains(4));
  }

  @Test
  public void testEmptyLaneExclusionAndWinProbSum() {
    RaceParticipant emptyParticipant = new RaceParticipant(Driver.EMPTY_DRIVER);
    participants.add(emptyParticipant);

    DriverHeatData dhdEmpty = new DriverHeatData(emptyParticipant);
    dhdEmpty.setLane(2);
    heats.get(0).getDrivers().add(dhdEmpty);

    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    when(raceModel.getEntityId()).thenReturn("race_empty_lane");

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);
    assertNotNull(snapshot);

    assertEquals(2, snapshot.getProjectedStandings().size());

    double sumWin = 0.0;
    for (double winProb : snapshot.getWinProbabilities().values()) {
      sumWin += winProb;
    }
    assertEquals(1.0, sumWin, 0.05);
  }

  @Test
  public void testTeamParticipantPrediction() {
    com.antigravity.models.Team team =
        new com.antigravity.models.Team("The Racers", null, new ArrayList<>(), "team_1", null);
    RaceParticipant teamParticipant = new RaceParticipant(team);

    List<RaceParticipant> teamParticipants = new ArrayList<>();
    teamParticipants.add(teamParticipant);

    DriverHeatData dhdTeam = new DriverHeatData(teamParticipant);
    dhdTeam.setLane(0);
    Driver dActual = new Driver("Actual Driver", "Actual", "d1", null);
    dhdTeam.setActualDriver(dActual);

    List<DriverHeatData> teamHeatDrivers = new ArrayList<>();
    teamHeatDrivers.add(dhdTeam);

    List<Heat> teamHeats = new ArrayList<>();
    teamHeats.add(new Heat(1, teamHeatDrivers, false));

    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    when(raceModel.getEntityId()).thenReturn("race_team_test");

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(raceModel, teamParticipants, teamHeats, statsMap);
    assertNotNull(snapshot);
    assertEquals(1, snapshot.getProjectedStandings().size());
    assertEquals("team_1", snapshot.getProjectedStandings().get(0).getDriverId());
    assertEquals("The Racers", snapshot.getProjectedStandings().get(0).getDriverName());
  }

  @Test
  public void testEmpiricalPaceBlending_WithHistory() {
    Map<String, com.antigravity.race.prediction.PredictionEngine.DriverHeatState> actualLapsSoFar =
        new HashMap<>();

    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d1State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    d1State.totalLapsCompleted = 5.0;
    d1State.currentHeatElapsedSec = 20.0;
    d1State.currentHeatLapTimes = java.util.Arrays.asList(4.1, 4.2, 4.0, 4.15, 4.05);
    actualLapsSoFar.put("d1", d1State);

    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d2State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    actualLapsSoFar.put("d2", d2State);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(null, participants, heats, statsMap, 0, actualLapsSoFar);

    assertNotNull(snapshot);
    assertTrue(snapshot.getProjectedStandings().size() > 0);
  }

  @Test
  public void testEmpiricalPaceBlending_NoHistory() {
    Map<String, com.antigravity.race.prediction.PredictionEngine.DriverHeatState> actualLapsSoFar =
        new HashMap<>();

    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d3State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    d3State.totalLapsCompleted = 3.0;
    d3State.currentHeatElapsedSec = 15.0;
    d3State.currentHeatLapTimes = java.util.Arrays.asList(3.9, 3.8, 3.95);
    actualLapsSoFar.put("d3", d3State);

    Driver d3 = new Driver("Eve", "Eve", "d3", null);
    RaceParticipant rp3 = new RaceParticipant(d3);
    List<RaceParticipant> newParticipants = new ArrayList<>(participants);
    newParticipants.add(rp3);

    DriverHeatData dhd3 = new DriverHeatData(rp3);
    dhd3.setLane(2);
    List<DriverHeatData> newHeatDrivers = new ArrayList<>(heats.get(0).getDrivers());
    newHeatDrivers.add(dhd3);
    List<Heat> newHeats = new ArrayList<>();
    newHeats.add(new Heat(1, newHeatDrivers, false));

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(
            null, newParticipants, newHeats, statsMap, 0, actualLapsSoFar);

    assertNotNull(snapshot);
    boolean d3Found = false;
    for (DriverProjection dp : snapshot.getProjectedStandings()) {
      if ("d3".equals(dp.getDriverId())) {
        d3Found = true;
        break;
      }
    }
    assertTrue(d3Found);
  }

  @Test
  public void testCurrentHeatElapsedSec() {
    Map<String, com.antigravity.race.prediction.PredictionEngine.DriverHeatState> actualLapsSoFar =
        new HashMap<>();

    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d1State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    d1State.totalLapsCompleted = 40.0;
    d1State.currentHeatElapsedSec = 179.0;
    actualLapsSoFar.put("d1", d1State);

    com.antigravity.race.prediction.PredictionEngine.DriverHeatState d2State =
        new com.antigravity.race.prediction.PredictionEngine.DriverHeatState();
    d2State.totalLapsCompleted = 30.0;
    d2State.currentHeatElapsedSec = 179.0;
    actualLapsSoFar.put("d2", d2State);

    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    com.antigravity.models.HeatScoring scoring = mock(com.antigravity.models.HeatScoring.class);
    when(raceModel.getHeatScoring()).thenReturn(scoring);
    when(scoring.getFinishMethod())
        .thenReturn(com.antigravity.models.HeatScoring.FinishMethod.Timed);
    when(scoring.getFinishValue()).thenReturn(180L);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(
            raceModel, participants, heats, statsMap, 0, actualLapsSoFar);

    assertNotNull(snapshot);

    double d1ProjLaps = 0;
    for (DriverProjection dp : snapshot.getProjectedStandings()) {
      if ("d1".equals(dp.getDriverId())) {
        d1ProjLaps = dp.getProjectedLaps();
      }
    }

    assertTrue(d1ProjLaps >= 40.0 && d1ProjLaps < 42.0);
  }

  @Test
  public void testFallbackLapTimeAveraging() {
    // Driver 1 has data
    DriverTrackStats d1Stats = new DriverTrackStats();
    d1Stats.setDriverId("d1");
    d1Stats.setOverallMedianLapTime(4.0); // 4.0s median
    statsMap.put("d1", d1Stats);

    // Driver 2 has no data
    // Driver 2 is already in participants since setup adds d1 and d2

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(null, participants, heats, statsMap);

    assertNotNull(snapshot);
    // 3 minute heat / 4.0s = 45 laps per heat. 4 heats = 180 laps.
    // Driver 1 should get ~180 laps
    // Driver 2 should use fallback, which is average of all drivers with data = 4.0s
    // So Driver 2 should ALSO get ~180 laps!

    DriverProjection d1Proj =
        snapshot.getProjectedStandings().stream()
            .filter(p -> p.getDriverId().equals("d1"))
            .findFirst()
            .orElse(null);
    DriverProjection d2Proj =
        snapshot.getProjectedStandings().stream()
            .filter(p -> p.getDriverId().equals("d2"))
            .findFirst()
            .orElse(null);

    assertNotNull(d1Proj);
    assertNotNull(d2Proj);
    assertTrue(
        "d1 projected laps: " + d1Proj.getProjectedLaps(),
        Math.abs(d1Proj.getProjectedLaps() - 15.0) < 0.1);
    assertTrue(
        "d2 projected laps: " + d2Proj.getProjectedLaps(),
        Math.abs(d2Proj.getProjectedLaps() - 15.0) < 0.1);
  }

  @Test
  public void testColdStartNoData() {
    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(null, participants, heats, new HashMap<>());

    assertNotNull(snapshot);

    for (DriverProjection dp : snapshot.getProjectedStandings()) {
      assertEquals(-1.0, dp.getWinProbability(), 0.001);
      assertEquals(-1.0, dp.getProjectedLaps(), 0.001);
      assertEquals(-1, dp.getProjectedRank());
    }
  }

  @Test
  public void testColdStartWithOneLap() {
    Map<String, PredictionEngine.DriverHeatState> driverHeatStates = new HashMap<>();

    PredictionEngine.DriverHeatState state = new PredictionEngine.DriverHeatState();
    state.totalLapsCompleted = 0;
    state.currentHeatLapTimes = new ArrayList<>();
    state.currentHeatLapTimes.add(5.5); // One lap!
    state.currentHeatElapsedSec = 5.5;

    driverHeatStates.put("d1", state);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(
            null, participants, heats, new HashMap<>(), 0, driverHeatStates);

    assertNotNull(snapshot);

    for (DriverProjection dp : snapshot.getProjectedStandings()) {
      System.out.println(
          "Driver "
              + dp.getDriverId()
              + " winProb: "
              + dp.getWinProbability()
              + " laps: "
              + dp.getProjectedLaps());
    }
  }

  @Test
  public void testWinProbabilityCappedAt99() {
    Map<String, PredictionEngine.DriverHeatState> actualLapsSoFar = new HashMap<>();

    // Driver 1 is massively ahead, should win 100% of simulations
    PredictionEngine.DriverHeatState d1State = new PredictionEngine.DriverHeatState();
    d1State.totalLapsCompleted = 100.0;
    actualLapsSoFar.put("d1", d1State);

    PredictionEngine.DriverHeatState d2State = new PredictionEngine.DriverHeatState();
    d2State.totalLapsCompleted = 0.0;
    actualLapsSoFar.put("d2", d2State);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(null, participants, heats, statsMap, 0, actualLapsSoFar);

    assertNotNull(snapshot);
    // Because there is more than 1 participant, max win prob is capped at 0.99
    assertEquals(0.99, snapshot.getWinProbabilities().get("d1"), 0.001);
  }

  @Test
  public void testPendingLapTimeCreditedInTimedRace() {
    Map<String, PredictionEngine.DriverHeatState> actualLapsSoFar = new HashMap<>();

    // Both drivers have completed 10 laps in 100 seconds
    PredictionEngine.DriverHeatState d1State = new PredictionEngine.DriverHeatState();
    d1State.totalLapsCompleted = 10.0;
    d1State.currentHeatLapsCompleted = 10.0;
    d1State.currentHeatElapsedSec = 100.0;
    // But d1 has spent 4s on the current lap
    d1State.currentHeatPendingLapTime = 4.0;
    actualLapsSoFar.put("d1", d1State);

    PredictionEngine.DriverHeatState d2State = new PredictionEngine.DriverHeatState();
    d2State.totalLapsCompleted = 10.0;
    d2State.currentHeatLapsCompleted = 10.0;
    d2State.currentHeatElapsedSec = 100.0;
    // d2 has only spent 1s on the current lap
    d2State.currentHeatPendingLapTime = 1.0;
    actualLapsSoFar.put("d2", d2State);

    // Give them identical stats
    statsMap.get("d1").setOverallMedianLapTime(5.0);
    statsMap.get("d2").setOverallMedianLapTime(5.0);

    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    com.antigravity.models.HeatScoring scoring = mock(com.antigravity.models.HeatScoring.class);
    when(raceModel.getHeatScoring()).thenReturn(scoring);
    when(scoring.getFinishMethod())
        .thenReturn(com.antigravity.models.HeatScoring.FinishMethod.Timed);
    when(scoring.getFinishValue()).thenReturn(180L);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(
            raceModel, participants, heats, statsMap, 0, actualLapsSoFar);

    // Driver 1 should get more simulated laps because they have a larger pending lap time credit
    double d1Laps =
        snapshot.getProjectedStandings().stream()
            .filter(p -> p.getDriverId().equals("d1"))
            .findFirst()
            .get()
            .getProjectedLaps();
    double d2Laps =
        snapshot.getProjectedStandings().stream()
            .filter(p -> p.getDriverId().equals("d2"))
            .findFirst()
            .get()
            .getProjectedLaps();

    assertTrue("Driver 1 should project more laps due to pending time", d1Laps > d2Laps);
    assertTrue(
        "Driver 1 should have a higher win probability",
        snapshot.getWinProbabilities().get("d1") > snapshot.getWinProbabilities().get("d2"));
  }

  @Test
  public void testPendingLapTimeCreditedInLapRace() {
    Map<String, PredictionEngine.DriverHeatState> actualLapsSoFar = new HashMap<>();

    PredictionEngine.DriverHeatState d1State = new PredictionEngine.DriverHeatState();
    d1State.totalLapsCompleted = 10.0;
    d1State.currentHeatLapsCompleted = 10.0;
    d1State.currentHeatElapsedSec = 100.0;
    d1State.currentHeatPendingLapTime = 4.0;
    actualLapsSoFar.put("d1", d1State);

    PredictionEngine.DriverHeatState d2State = new PredictionEngine.DriverHeatState();
    d2State.totalLapsCompleted = 10.0;
    d2State.currentHeatLapsCompleted = 10.0;
    d2State.currentHeatElapsedSec = 100.0;
    d2State.currentHeatPendingLapTime = 1.0;
    actualLapsSoFar.put("d2", d2State);

    statsMap.get("d1").setOverallMedianLapTime(5.0);
    statsMap.get("d2").setOverallMedianLapTime(5.0);

    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    com.antigravity.models.HeatScoring scoring = mock(com.antigravity.models.HeatScoring.class);
    when(raceModel.getHeatScoring()).thenReturn(scoring);
    when(scoring.getFinishMethod()).thenReturn(com.antigravity.models.HeatScoring.FinishMethod.Lap);
    when(scoring.getFinishValue()).thenReturn(20L); // Race to 20 laps

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(
            raceModel, participants, heats, statsMap, 0, actualLapsSoFar);

    // In a Lap race, both drivers finish with exactly 20 laps
    double d1Laps =
        snapshot.getProjectedStandings().stream()
            .filter(p -> p.getDriverId().equals("d1"))
            .findFirst()
            .get()
            .getProjectedLaps();
    double d2Laps =
        snapshot.getProjectedStandings().stream()
            .filter(p -> p.getDriverId().equals("d2"))
            .findFirst()
            .get()
            .getProjectedLaps();

    assertEquals(20.0, d1Laps, 0.001);
    assertEquals(20.0, d2Laps, 0.001);

    // But Driver 1 finishes in less time, so they win
    assertTrue(
        "Driver 1 should win the lap race",
        snapshot.getWinProbabilities().get("d1") > snapshot.getWinProbabilities().get("d2"));
  }

  @Test
  public void testPredictionIncludesNewDriversNotYetRunInHeats() {
    List<RaceParticipant> updatedParticipants = new ArrayList<>(participants);
    for (int i = 3; i <= 22; i++) {
      Driver d = new Driver("Driver " + i, "D" + i, "d" + i, null);
      updatedParticipants.add(new RaceParticipant(d));
    }

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(null, updatedParticipants, heats, statsMap);

    assertNotNull(snapshot);
    assertEquals(22, snapshot.getProjectedStandings().size());

    for (int i = 1; i <= 22; i++) {
      String id = "d" + i;
      assertTrue(
          "Win probabilities should include " + id, snapshot.getWinProbabilities().containsKey(id));
    }
  }

  @Test
  public void testDeterministicDriverHeatStateSeeding() {
    Map<String, PredictionEngine.DriverHeatState> stateMap1 = new HashMap<>();
    PredictionEngine.DriverHeatState s1 = new PredictionEngine.DriverHeatState();
    s1.totalLapsCompleted = 5;
    s1.allRaceLapTimes.add(5.2);
    s1.allRaceLapTimes.add(5.1);
    stateMap1.put("d1", s1);

    Map<String, PredictionEngine.DriverHeatState> stateMap2 = new HashMap<>();
    PredictionEngine.DriverHeatState s2 = new PredictionEngine.DriverHeatState();
    s2.totalLapsCompleted = 5;
    s2.allRaceLapTimes.add(5.2);
    s2.allRaceLapTimes.add(5.1);
    stateMap2.put("d1", s2);

    PredictionSnapshot snap1 =
        engine.generateRealtimePrediction(null, participants, heats, statsMap, 0, stateMap1);
    PredictionSnapshot snap2 =
        engine.generateRealtimePrediction(null, participants, heats, statsMap, 0, stateMap2);

    assertEquals(
        snap1.getWinProbabilities().get("d1"), snap2.getWinProbabilities().get("d1"), 0.0001);
    assertEquals(
        snap1.getProjectedStandings().get(0).getProjectedLaps(),
        snap2.getProjectedStandings().get(0).getProjectedLaps(),
        0.0001);
  }

  @Test
  public void testRealtimePredictionHasAnyDataWithAllRaceLapTimesOnly() {
    Map<String, PredictionEngine.DriverHeatState> stateMap = new HashMap<>();
    PredictionEngine.DriverHeatState s1 = new PredictionEngine.DriverHeatState();
    s1.totalLapsCompleted = 10;
    s1.allRaceLapTimes.add(5.2);
    s1.allRaceLapTimes.add(5.1);
    // currentHeatLapTimes is left EMPTY (simulating start of Heat 2)
    stateMap.put("d1", s1);

    // statsMap is EMPTY (simulating new drivers with no historical stats)
    Map<String, DriverTrackStats> emptyStatsMap = new HashMap<>();

    PredictionSnapshot snap =
        engine.generateRealtimePrediction(null, participants, heats, emptyStatsMap, 1, stateMap);

    assertNotNull(snap);
    assertNotNull(snap.getProjectedStandings());
    assertTrue(!snap.getProjectedStandings().isEmpty());
    DriverProjection dp = snap.getProjectedStandings().get(0);
    assertTrue(
        "Projected rank should be valid when allRaceLapTimes exists", dp.getProjectedRank() > 0);
    assertTrue(
        "Projected laps should be valid when allRaceLapTimes exists", dp.getProjectedLaps() > 0);
  }

  @Test
  public void testDriverHeatStateEqualsAndHashCode() {
    PredictionEngine.DriverHeatState s1 = new PredictionEngine.DriverHeatState();
    s1.totalLapsCompleted = 5.0;
    s1.totalElapsedSec = 25.0;
    s1.currentHeatLapsCompleted = 2.0;
    s1.currentHeatElapsedSec = 10.0;
    s1.currentHeatPendingLapTime = 3.5;
    s1.currentHeatLapTimes.add(5.0);
    s1.allRaceLapTimes.add(5.0);

    PredictionEngine.DriverHeatState s2 = new PredictionEngine.DriverHeatState();
    s2.totalLapsCompleted = 5.0;
    s2.totalElapsedSec = 25.0;
    s2.currentHeatLapsCompleted = 2.0;
    s2.currentHeatElapsedSec = 10.0;
    s2.currentHeatPendingLapTime = 3.5;
    s2.currentHeatLapTimes.add(5.0);
    s2.allRaceLapTimes.add(5.0);

    assertTrue(s1.equals(s1));
    assertTrue(s1.equals(s2));
    assertEquals(s1.hashCode(), s2.hashCode());

    assertFalse(s1.equals(null));
    assertFalse(s1.equals("NotAState"));

    PredictionEngine.DriverHeatState s3 = new PredictionEngine.DriverHeatState();
    s3.totalLapsCompleted = 6.0;
    assertFalse(s1.equals(s3));
  }

  @Test
  public void testEvaluatePredictionAccuracy_NullAndEmpty() {
    PredictionEvaluationRecord rec1 = engine.evaluatePredictionAccuracy("r1", null, null);
    assertNotNull(rec1);
    assertEquals(0.0, rec1.getBrierScore(), 0.001);

    PredictionSnapshot snap = new PredictionSnapshot();
    PredictionEvaluationRecord rec2 =
        engine.evaluatePredictionAccuracy("r1", snap, Collections.emptyList());
    assertNotNull(rec2);
    assertEquals(0.0, rec2.getBrierScore(), 0.001);
  }

  @Test
  public void testEvaluatePredictionAccuracy_ValidEvaluations() {
    PredictionSnapshot snap = new PredictionSnapshot();
    DriverProjection proj1 = new DriverProjection("d1", "Alice", 1, 50.0, 0.8, 0.95, 3.5);
    DriverProjection proj2 = new DriverProjection("d2", "Bob", 2, 48.0, 0.2, 0.50, 3.8);
    snap.setProjectedStandings(Arrays.asList(proj1, proj2));

    Map<String, Double> winProb = new HashMap<>();
    winProb.put("d1", 0.80);
    winProb.put("d2", 0.20);
    snap.setWinProbabilities(winProb);

    DriverProjection actual1 = new DriverProjection("d1", "Alice", 1, 51.0, 1.0, 1.0, 3.4);
    DriverProjection actual2 = new DriverProjection("d2", "Bob", 2, 47.0, 0.0, 0.0, 3.9);
    List<DriverProjection> actualStandings = Arrays.asList(actual1, actual2);

    PredictionEvaluationRecord eval =
        engine.evaluatePredictionAccuracy("race_test_eval", snap, actualStandings);

    assertNotNull(eval);
    assertEquals("race_test_eval", eval.getRaceId());
    assertEquals(2, eval.getDriverEvaluations().size());
    assertTrue(eval.getBrierScore() >= 0.0);
    assertTrue(eval.getRankMae() >= 0.0);
    assertTrue(eval.getLapProjectionMae() >= 0.0);
  }

  @Test
  public void testEvaluatePredictionAccuracy_BaselineNoData() {
    PredictionSnapshot snap = new PredictionSnapshot();
    DriverProjection baselineProj = new DriverProjection("d1", "Alice", -1, -1.0, 0.0, 0.0, 0.0);
    snap.setProjectedStandings(Collections.singletonList(baselineProj));

    DriverProjection actual1 = new DriverProjection("d1", "Alice", 1, 50.0, 1.0, 1.0, 3.5);
    PredictionEvaluationRecord eval =
        engine.evaluatePredictionAccuracy(
            "race_baseline", snap, Collections.singletonList(actual1));

    org.junit.Assert.assertNull(eval);
  }

  @Test
  public void testTeamParticipantPrediction_FallsBackToTeamStatsWhenActualDriverStatsMissing() {
    com.antigravity.models.Team team =
        new com.antigravity.models.Team(
            "The Boys", null, Arrays.asList("m1", "m2"), "team_boys", null);
    RaceParticipant teamParticipant = new RaceParticipant(team);
    Driver member1 = new Driver("Austin", "Austin", "m1", null);
    Driver member2 = new Driver("Dave", "Dave", "m2", null);
    teamParticipant.setTeamDrivers(Arrays.asList(member1, member2));

    DriverHeatData dhdTeam = new DriverHeatData(teamParticipant);
    dhdTeam.setLane(0);
    dhdTeam.setActualDriver(member1);

    List<Heat> teamHeats =
        Collections.singletonList(new Heat(1, Collections.singletonList(dhdTeam), false));

    DriverTrackStats teamStats = new DriverTrackStats();
    teamStats.setDriverId("team_boys");
    teamStats.setOverallMedianLapTime(4.0);
    teamStats.setTotalLaps(25);
    Map<String, DriverTrackStats> teamStatsMap = new HashMap<>();
    teamStatsMap.put("team_boys", teamStats);

    com.antigravity.models.Race mockTeamRace = mock(com.antigravity.models.Race.class);
    when(mockTeamRace.getEntityId()).thenReturn("race_team_stats_fallback");
    com.antigravity.models.HeatScoring mockScoring = mock(com.antigravity.models.HeatScoring.class);
    when(mockScoring.getFinishMethod())
        .thenReturn(com.antigravity.models.HeatScoring.FinishMethod.Lap);
    when(mockScoring.getFinishValue()).thenReturn(10L);
    when(mockTeamRace.getHeatScoring()).thenReturn(mockScoring);

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(
            mockTeamRace, Collections.singletonList(teamParticipant), teamHeats, teamStatsMap);

    assertNotNull(snapshot);
    assertEquals(1, snapshot.getProjectedStandings().size());
    DriverProjection dp = snapshot.getProjectedStandings().get(0);
    assertEquals("team_boys", dp.getDriverId());
    assertEquals("The Boys", dp.getDriverName());
    assertEquals(10.0, dp.getProjectedLaps(), 0.01);
    assertEquals(40.0, dp.getProjectedTimeSeconds(), 5.0);
    assertEquals(1000, dp.getTotalSimulations());
  }

  @Test
  public void testPredictionUsesDriverNicknameWhenAvailable() {
    Driver withNick = new Driver("David Smith", "Speedy", "d_nick", null);
    Driver withoutNick = new Driver("Sarah Jones", "", "d_nonick", null);
    RaceParticipant rp1 = new RaceParticipant(withNick);
    RaceParticipant rp2 = new RaceParticipant(withoutNick);

    DriverHeatData dhd1 = new DriverHeatData(rp1);
    dhd1.setLane(0);
    DriverHeatData dhd2 = new DriverHeatData(rp2);
    dhd2.setLane(1);
    List<Heat> nickHeats = Collections.singletonList(new Heat(1, Arrays.asList(dhd1, dhd2), false));

    PredictionSnapshot snapshot =
        engine.generatePreRacePrediction(
            null, Arrays.asList(rp1, rp2), nickHeats, Collections.emptyMap());

    assertNotNull(snapshot);
    Map<String, String> namesById = new HashMap<>();
    for (DriverProjection dp : snapshot.getProjectedStandings()) {
      namesById.put(dp.getDriverId(), dp.getDriverName());
    }
    assertEquals("Speedy", namesById.get("d_nick"));
    assertEquals("Sarah Jones", namesById.get("d_nonick"));
  }
}
