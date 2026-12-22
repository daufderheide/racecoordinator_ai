package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.HeatScoring;
import com.antigravity.models.RaceMediaDefaults;
import com.antigravity.proto.RaceFlag;
import com.antigravity.race.Race;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class StartingTest {

  private Race race;
  private com.antigravity.models.Race raceModel;
  private Starting starting;

  @Before
  public void setUp() {
    race = mock(Race.class);
    raceModel =
        new com.antigravity.models.Race.Builder()
            .withStartTime(5.0)
            .withRestartTime(3.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));
    starting = new Starting();
  }

  @After
  public void tearDown() {
    if (starting != null && race != null) {
      starting.exit(race);
    }
  }

  @Test
  public void testGetFlagType() {
    when(race.hasRacedInCurrentHeat()).thenReturn(false);
    assertEquals(RaceFlag.RED, starting.getFlagType(race));

    when(race.hasRacedInCurrentHeat()).thenReturn(true);
    assertEquals(RaceFlag.YELLOW, starting.getFlagType(race));
  }

  @Test
  public void testGetFlagType_ThemedFlagResolution() {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.starting", "default_flag_yellow");
    slots.put("flag.restarting", "default_flag_green");
    when(race.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));

    when(race.hasRacedInCurrentHeat()).thenReturn(false);
    assertEquals(RaceFlag.YELLOW, starting.getFlagType(race));

    when(race.hasRacedInCurrentHeat()).thenReturn(true);
    assertEquals(RaceFlag.GREEN, starting.getFlagType(race));
  }

  @Test(expected = IllegalStateException.class)
  public void testNextHeat_ThrowsWhileStarting() {
    starting.nextHeat(race);
  }

  @Test
  public void testRestartHeat() {
    starting.restartHeat(race);
    verify(race).resetCurrentHeat();
    verify(race).changeState(org.mockito.ArgumentMatchers.any(NotStarted.class));
  }

  @Test
  public void testEnter_SyncsDriverFlags() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.hasRacedInCurrentHeat()).thenReturn(false);

    starting.enter(race);

    assertEquals(RaceFlag.RED, dhd.getFlag());
  }

  @Test
  public void testEnterAndExit_StopsTicker() {
    starting.enter(race);
    verify(race).broadcastFlag(RaceFlag.RED);
    verify(race).setAutoStartFired(true);

    starting.exit(race);
    verify(race).setAutoStartRemaining(0);
    verify(race).setStartingRemainingSeconds(0.0);
    verify(race).setStartingClock(0, 0);
  }

  @Test
  public void testEnter_SetsStartingClockOnTheWallClock() {
    com.antigravity.models.Race modelWithDelay =
        new com.antigravity.models.Race.Builder()
            .withStartTime(2.0)
            .withStartRandomizer(0.5)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(modelWithDelay);
    when(race.hasRacedInCurrentHeat()).thenReturn(false);

    long before = System.currentTimeMillis();
    starting.enter(race);
    long after = System.currentTimeMillis();
    try {
      org.mockito.ArgumentCaptor<Double> end = org.mockito.ArgumentCaptor.forClass(Double.class);
      org.mockito.ArgumentCaptor<Double> go = org.mockito.ArgumentCaptor.forClass(Double.class);
      verify(race, org.mockito.Mockito.atLeastOnce()).setStartingClock(end.capture(), go.capture());
      double countdownEnd = end.getAllValues().get(0);
      double goAt = go.getAllValues().get(0);
      org.junit.Assert.assertTrue(
          "countdown ends 2 s after enter",
          countdownEnd >= before + 2000 && countdownEnd <= after + 2000);
      org.junit.Assert.assertTrue(
          "Go comes 0.1-0.5 s (random delay) after the countdown",
          goAt - countdownEnd >= 100 && goAt - countdownEnd <= 500);
    } finally {
      starting.exit(race);
    }
  }

  @Test
  public void testEnter_SetsStartingRemainingSecondsIncludingRandomDelay() {
    com.antigravity.models.Race modelWithDelay =
        new com.antigravity.models.Race.Builder()
            .withStartTime(2.0)
            .withStartRandomizer(0.5)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(modelWithDelay);
    when(race.hasRacedInCurrentHeat()).thenReturn(false);

    starting.enter(race);
    try {
      org.mockito.ArgumentCaptor<Double> startingRemCaptor =
          org.mockito.ArgumentCaptor.forClass(Double.class);
      verify(race, org.mockito.Mockito.atLeastOnce())
          .setStartingRemainingSeconds(startingRemCaptor.capture());
      double initialRemaining = startingRemCaptor.getAllValues().get(0);
      org.junit.Assert.assertTrue(
          "startingRemainingSeconds should include startTime + random delay",
          initialRemaining >= 2.1 && initialRemaining <= 2.5);
    } finally {
      starting.exit(race);
    }
  }

  @Test
  public void testGetLaneFlagType_AllowFinish_FinishedDriverShowsDriverFinishedFlag() {
    HeatScoring allowFinishScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            60,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.SingleLapAutoSegments);
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder().withHeatScoring(allowFinishScoring).build();
    when(race.getRaceModel()).thenReturn(model);
    when(race.hasRacedInCurrentHeat()).thenReturn(true);

    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd0 =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    com.antigravity.race.DriverHeatData dhd1 =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d2", "Driver 2", "id2", "2"), "id2"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Arrays.asList(dhd0, dhd1));
    when(race.getCurrentHeat()).thenReturn(currentHeat);

    com.antigravity.race.HeatExecutionManager em =
        mock(com.antigravity.race.HeatExecutionManager.class);
    when(em.getFinishedLanes())
        .thenReturn(new java.util.HashSet<>(java.util.Collections.singletonList(0)));
    when(race.getHeatExecutionManager()).thenReturn(em);

    assertEquals(RaceFlag.RED, starting.getLaneFlagType(race, 0));
    assertEquals(RaceFlag.YELLOW, starting.getLaneFlagType(race, 1));
  }

  @Test
  public void testOnLap_DeduplicatesRepeatedFalseStartsPerLaneInCountdown() {
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withStartTime(5.0)
            .withRestartTime(3.0)
            .withRestartOnFalseStart(false)
            .withFalseStartLapPenalty(2.0)
            .withFalseStartTimePenalty(3.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(model);

    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd0 =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    com.antigravity.race.DriverHeatData dhd1 =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d2", "Driver 2", "id2", "2"), "id2"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Arrays.asList(dhd0, dhd1));
    when(race.getCurrentHeat()).thenReturn(currentHeat);

    starting.enter(race);
    try {
      // First false start on lane 0 is processed
      org.junit.Assert.assertTrue(starting.onLap(0, 0.1, 7, false));
      assertEquals(1, dhd0.getFalseStarts());
      org.junit.Assert.assertTrue(dhd0.isFalseStart());
      assertEquals(2.0, dhd0.getPenaltyLaps(), 0.001);
      assertEquals(3.0, dhd0.getRemainingFalseStartTimePenalty(), 0.001);
      assertEquals(0.0, dhd0.getReactionTime(), 0.001);
      verify(race, org.mockito.Mockito.times(1)).setLanePower(false, 0);
      verify(race, org.mockito.Mockito.times(1))
          .broadcast(org.mockito.ArgumentMatchers.any(com.antigravity.proto.RaceData.class));

      // Duplicate bounces on lane 0 during the same countdown are ignored
      org.junit.Assert.assertFalse(starting.onLap(0, 0.008, 7, false));
      org.junit.Assert.assertFalse(starting.onLap(0, 0.003, 7, false));
      assertEquals(1, dhd0.getFalseStarts());
      assertEquals(2.0, dhd0.getPenaltyLaps(), 0.001);
      verify(race, org.mockito.Mockito.times(1)).setLanePower(false, 0);
      verify(race, org.mockito.Mockito.times(1))
          .broadcast(org.mockito.ArgumentMatchers.any(com.antigravity.proto.RaceData.class));

      // A different lane (lane 1) false-starting in the same countdown is still processed
      org.junit.Assert.assertTrue(starting.onLap(1, 0.2, 6, false));
      assertEquals(1, dhd1.getFalseStarts());
      verify(race, org.mockito.Mockito.times(1)).setLanePower(false, 1);
      verify(race, org.mockito.Mockito.times(2))
          .broadcast(org.mockito.ArgumentMatchers.any(com.antigravity.proto.RaceData.class));

      // Re-entering Starting resets deduplication for a new countdown
      starting.enter(race);
      org.junit.Assert.assertTrue(starting.onLap(0, 0.1, 7, false));
      assertEquals(2, dhd0.getFalseStarts());
    } finally {
      starting.exit(race);
    }
  }

  @Test
  public void
      testOnLap_HotStartFalseStartWithoutRestartZeroLapPenaltyBroadcastsFalseStartsAndZeroReaction() {
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withStartTime(5.0)
            .withRestartTime(3.0)
            .withHotStart(true)
            .withRestartOnFalseStart(false)
            .withFalseStartLapPenalty(0.0)
            .withFalseStartTimePenalty(2.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(model);

    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd0 =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd0));
    when(race.getCurrentHeat()).thenReturn(currentHeat);

    org.mockito.ArgumentCaptor<com.antigravity.proto.RaceData> captor =
        org.mockito.ArgumentCaptor.forClass(com.antigravity.proto.RaceData.class);

    starting.enter(race);
    try {
      org.junit.Assert.assertTrue(starting.onLap(0, 0.1, 7, false));
      assertEquals(1, dhd0.getFalseStarts());
      org.junit.Assert.assertTrue(dhd0.isFalseStart());
      assertEquals(0.0, dhd0.getReactionTime(), 0.001);
      assertEquals(0.0, dhd0.getAdjustedLapCount(), 0.001);

      verify(race).broadcast(captor.capture());
      com.antigravity.proto.DriverHeatData protoDhd = captor.getValue().getHeat().getHeatDrivers(0);
      assertEquals(1, protoDhd.getFalseStarts());
      assertEquals(0.0, protoDhd.getReactionTime(), 0.001);
      assertEquals(0.0, protoDhd.getAdjustedLapCount(), 0.001);
    } finally {
      starting.exit(race);
    }
  }

  @Test
  public void testCreateTicker_SkipsWhenStopped() {
    when(race.isStopped()).thenReturn(true);
    Runnable ticker = starting.createTicker(race, System.nanoTime(), 5.0, 5.0);
    ticker.run();
    verify(race, org.mockito.Mockito.never()).broadcastTime();
    verify(race, org.mockito.Mockito.never()).changeState(any());
  }

  @Test
  public void testOnCarData_ForwardsPitDetectionAndBroadcasts() {
    com.antigravity.race.HeatExecutionManager heatMgr =
        mock(com.antigravity.race.HeatExecutionManager.class);
    when(race.getHeatExecutionManager()).thenReturn(heatMgr);

    com.antigravity.race.Heat heat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(heat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(heat);

    starting.enter(race);
    try {
      org.mockito.Mockito.clearInvocations(race);

      com.antigravity.protocols.CarData outPits =
          new com.antigravity.protocols.CarData(
              0,
              0.0,
              0.0,
              0.0,
              false,
              com.antigravity.protocols.CarLocation.Main,
              com.antigravity.protocols.CarLocation.PitRow,
              -1);
      starting.onCarData(outPits);

      verify(heatMgr).handlePitDetection(outPits);
      org.mockito.ArgumentCaptor<com.antigravity.proto.RaceData> captor =
          org.mockito.ArgumentCaptor.forClass(com.antigravity.proto.RaceData.class);
      verify(race).broadcast(captor.capture());
      org.junit.Assert.assertTrue(captor.getValue().hasCarData());
      org.junit.Assert.assertFalse(captor.getValue().getCarData().getCanRefuel());
    } finally {
      starting.exit(race);
    }
  }
}
