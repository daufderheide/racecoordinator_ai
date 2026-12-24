package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.Driver;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.models.HeatScoring.FinishMethod;
import com.antigravity.models.HeatScoring.HeatRanking;
import com.antigravity.models.HeatScoring.HeatRankingTiebreaker;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.PartialTime;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.HeatStandings;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class RacingTest {

  private Race race;
  private Heat heat;
  private HeatExecutionManager executionManager;
  private Racing racing;
  private List<DriverHeatData> drivers;

  @Before
  public void setUp() {
    race = mock(Race.class);
    heat = mock(Heat.class);
    executionManager = mock(HeatExecutionManager.class);
    racing = new Racing();

    when(race.getStatistics()).thenReturn(new com.antigravity.race.RaceStatistics());
    com.antigravity.race.RaceHeatStatistics heatStats =
        new com.antigravity.race.RaceHeatStatistics();
    when(heat.getStatistics()).thenReturn(heatStats);

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Timed,
                    60,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.NoneAutoSegments))
            .build();

    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));
    when(race.getCurrentHeat()).thenReturn(heat);
    when(race.getHeatExecutionManager()).thenReturn(executionManager);

    drivers = new ArrayList<>();
    drivers.add(createDriverData("d1", "Driver 1"));
    drivers.add(createDriverData("d2", "Driver 2"));

    when(heat.getDrivers()).thenReturn(drivers);

    // Set up standings mock
    HeatStandings standings = new HeatStandings(drivers, raceModel.getHeatScoring(), false);
    when(heat.getHeatStandings()).thenReturn(standings);

    // Initialize racing state with race
    racing.enter(race);
  }

  @After
  public void tearDown() {
    if (racing != null) {
      racing.exit(race);
    }
  }

  private DriverHeatData createDriverData(String id, String name) {
    Driver d = new Driver(name, name, id, "1");
    RaceParticipant p = new RaceParticipant(d, id);
    return new DriverHeatData(p);
  }

  private void configureRacingYellow(boolean enabled) {
    configureRacingYellow(enabled, 0.0);
  }

  private void configureRacingYellow(boolean enabled, double restartCountdown) {
    racing.exit(race);
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .from(race.getRaceModel())
            .withRacingYellowEnabled(enabled)
            .withRacingYellowRestartTime(restartCountdown)
            .build();
    when(race.getRaceModel()).thenReturn(model);
    when(race.getState()).thenReturn(racing);
    when(race.getRaceTime()).thenReturn(30f);
    when(race.isMainPower()).thenReturn(true);
    clearInvocations(race);
  }

  private void tickAt(long now) throws Exception {
    Method tick = Racing.class.getDeclaredMethod("executeTick", long.class, float.class);
    tick.setAccessible(true);
    tick.invoke(racing, now, 0.1f);
  }

  @Test
  public void testLaneCallKeepsClockAndScoringRunningUntilMainCallReturnsToGreen()
      throws Exception {
    configureRacingYellow(true);
    racing.onCallbutton(race, 0);
    assertTrue(racing.isRacingYellow());
    assertEquals(RaceFlag.CAUTION, racing.getFlagType(race));
    assertEquals(RaceState.RACING_YELLOW, Race.getProtoState(racing));
    verify(race).recordTrackCall(0);
    verify(race).broadcastCurrentState();
    when(executionManager.onLap(0, 12.5, 0, false, true, false)).thenReturn(true);
    assertTrue(racing.onLap(0, 12.5, 0, false));
    tickAt(System.nanoTime() + 60_000_000_000L);
    verify(race).addRaceTime(-0.1f);
    verify(race, never()).changeState(any(Paused.class));

    // A second driver calling for help must not end the caution, and broadcasts updated stats.
    racing.onCallbutton(race, 1);
    assertTrue(racing.isRacingYellow());
    verify(race).recordTrackCall(1);

    racing.onCallbutton(race, -1);
    assertFalse(racing.isRacingYellow());
    assertEquals(RaceState.RACING, Race.getProtoState(racing));
    verify(race, times(3)).broadcastCurrentState();
    verify(race, never()).changeState(any(Paused.class));
  }

  @Test
  public void testLanesShowTheCautionFlagDuringRacingYellow() {
    configureRacingYellow(true);
    assertEquals(RaceFlag.GREEN, racing.getLaneFlagType(race, 0));
    racing.onCallbutton(race, -1);
    assertEquals(RaceFlag.CAUTION, racing.getLaneFlagType(race, 0));
    assertEquals(RaceFlag.CAUTION, racing.getLaneFlagType(race, 1));
    racing.onCallbutton(race, -1);
    assertEquals(RaceFlag.GREEN, racing.getLaneFlagType(race, 0));
  }

  @Test
  public void testPauseDuringRacingYellowEndsTheCaution() {
    configureRacingYellow(true);
    racing.onCallbutton(race, -1);
    assertTrue(racing.isRacingYellow());
    racing.pause(race);
    verify(race).changeState(any(Paused.class));
    racing.exit(race);
    assertFalse(racing.isRacingYellow());
  }

  @Test
  public void testMainCallCountsDownToGreenWhileTheHeatKeepsRunning() throws Exception {
    configureRacingYellow(true, 1.0);
    racing.onCallbutton(race, -1);
    racing.onCallbutton(race, -1);
    assertTrue(racing.isRacingYellowRestart());
    assertEquals(RaceState.RACING_YELLOW_RESTART, Race.getProtoState(racing));
    assertEquals(RaceFlag.CAUTION, racing.getFlagType(race));
    assertEquals(RaceFlag.CAUTION, racing.getLaneFlagType(race, 1));
    assertEquals(1.0, racing.getRestartCountdownRemaining(), 0.001);

    // Laps still count during the countdown: no false starts.
    when(executionManager.onLap(0, 12.5, 0, false, true, false)).thenReturn(true);
    assertTrue(racing.onLap(0, 12.5, 0, false));

    long now = System.nanoTime();
    for (int i = 1; i <= 5; i++) tickAt(now + i * 100_000_000L);
    assertTrue(racing.isRacingYellowRestart());
    assertEquals(0.5, racing.getRestartCountdownRemaining(), 0.01);

    for (int i = 6; i <= 11; i++) tickAt(now + i * 100_000_000L);
    assertFalse(racing.isRacingYellow());
    assertEquals(RaceState.RACING, Race.getProtoState(racing));
    assertEquals(0.0, racing.getRestartCountdownRemaining(), 0.0);
    verify(race, times(3)).broadcastCurrentState();
    verify(race, never()).changeState(any(Paused.class));
  }

  @Test
  public void testMainCallDuringTheCountdownAbortsItBackToTheCaution() {
    configureRacingYellow(true, 3.0);
    racing.onCallbutton(race, -1);
    racing.onCallbutton(race, -1);
    assertTrue(racing.isRacingYellowRestart());

    racing.onCallbutton(race, -1);
    assertTrue(racing.isRacingYellow());
    assertFalse(racing.isRacingYellowRestart());
    assertEquals(RaceState.RACING_YELLOW, Race.getProtoState(racing));

    // The next main call starts a fresh countdown.
    racing.onCallbutton(race, -1);
    assertEquals(3.0, racing.getRestartCountdownRemaining(), 0.001);
  }

  @Test
  public void testLaneCallDuringTheCountdownKeepsTheCaution() {
    configureRacingYellow(true, 3.0);
    racing.onCallbutton(race, -1);
    racing.onCallbutton(race, -1);
    racing.onCallbutton(race, 1);
    verify(race).recordTrackCall(1);
    assertTrue(racing.isRacingYellow());
    assertFalse(racing.isRacingYellowRestart());
    assertEquals(RaceState.RACING_YELLOW, Race.getProtoState(racing));
  }

  @Test
  public void testPauseDuringTheCountdownEndsIt() {
    configureRacingYellow(true, 3.0);
    racing.onCallbutton(race, -1);
    racing.onCallbutton(race, -1);
    racing.pause(race);
    verify(race).changeState(any(Paused.class));
    racing.exit(race);
    assertFalse(racing.isRacingYellowRestart());
    assertEquals(0.0, racing.getRestartCountdownRemaining(), 0.0);
  }

  @Test
  public void testTrackCallPausesWhenRacingYellowIsOff() {
    configureRacingYellow(false);
    racing.onCallbutton(race, -1);
    assertFalse(racing.isRacingYellow());
    verify(race).changeState(any(Paused.class));
    verify(race, never()).broadcastCurrentState();
  }

  @Test
  public void testCalculateAutoSegments_Basic() {
    racing.exit(race);
    DriverHeatData d1 = drivers.get(0);
    // 2 laps of 10s. Median = 10s.
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);

    // 5s since last lap. Expect 5/10 = 0.5 segments.
    double[] times = new double[] {5.0, 0.0};
    when(executionManager.getTimeSinceLastLap()).thenReturn(times);

    org.mockito.Mockito.clearInvocations(race);
    racing.calculateAutoSegments();

    assertEquals(0.5, d1.getAutoCalculatedLaps(), 0.001);
    assertEquals(2.5, d1.getAdjustedLapCount(), 0.001);
    verify(race, never()).broadcast(any());
  }

  @Test
  public void testCalculateAutoSegments_CapAt99() {
    racing.exit(race);
    DriverHeatData d1 = drivers.get(0);
    // 2 laps of 10s. Median = 10s.
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);

    // 11s since last lap (more than median). Expect cap at 0.99.
    double[] times = new double[] {11.0, 0.0};
    when(executionManager.getTimeSinceLastLap()).thenReturn(times);

    racing.calculateAutoSegments();

    assertEquals(0.99, d1.getAutoCalculatedLaps(), 0.001);
    assertEquals(2.99, d1.getAdjustedLapCount(), 0.001);
  }

  @Test
  public void testCalculateAutoSegments_NoLaps() {
    racing.exit(race);
    DriverHeatData d1 = drivers.get(0);
    // No laps yet. Median = 0.

    double[] times = new double[] {5.0, 0.0};
    when(executionManager.getTimeSinceLastLap()).thenReturn(times);

    racing.calculateAutoSegments();

    assertEquals(0.0, d1.getAutoCalculatedLaps(), 0.001);
    assertEquals(0.0, d1.getAdjustedLapCount(), 0.001);
  }

  @Test
  public void testCalculateAutoSegments_LapBased_FinishingDriver() {
    racing.exit(race);
    // Change scoring to Lap based
    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Lap,
                    5,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.NoneAutoSegments))
            .build();
    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));

    DriverHeatData d1 = drivers.get(0);
    // d1 reached 5 laps. Should get 0 auto segments.
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);

    DriverHeatData d2 = drivers.get(1);
    // d2 reached 3 laps. Median = 10s.
    d2.addLap(10.0, false, true);
    d2.addLap(10.0, false, true);
    d2.addLap(10.0, false, true);

    // 4s since last lap for d1, 6s for d2.
    double[] times = new double[] {4.0, 6.0};
    when(executionManager.getTimeSinceLastLap()).thenReturn(times);

    racing.calculateAutoSegments();

    assertEquals(0.0, d1.getAutoCalculatedLaps(), 0.001);
    assertEquals(5.0, d1.getAdjustedLapCount(), 0.001);

    assertEquals(0.6, d2.getAutoCalculatedLaps(), 0.001);
    assertEquals(3.6, d2.getAdjustedLapCount(), 0.001);
  }

  @Test
  public void testGetFlagType_ThemedFlagResolution() {
    racing.exit(race);
    Race flagRace = mock(Race.class);
    Heat flagHeat = mock(Heat.class);
    List<DriverHeatData> flagDrivers = new ArrayList<>();
    flagDrivers.add(createDriverData("d1", "Driver 1"));
    when(flagHeat.getDrivers()).thenReturn(flagDrivers);
    when(flagRace.getCurrentHeat()).thenReturn(flagHeat);
    com.antigravity.models.Race timedRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Timed,
                    60,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.NoneAutoSegments))
            .build();
    when(flagRace.getRaceModel()).thenReturn(timedRace);

    Racing flagRacing = new Racing();
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.racing", "default_flag_yellow");
    slots.put("flag.one_lap_to_go", "default_flag_black");
    slots.put("flag.heat_finishing", "default_flag_red");
    when(flagRace.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                com.antigravity.models.RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));

    // Active racing -> resolves to yellow
    assertEquals(RaceFlag.YELLOW, flagRacing.getFlagType(flagRace));

    // Lap based with 1 lap to go
    com.antigravity.models.Race lapRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Lap,
                    5,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.None))
            .build();
    when(flagRace.getRaceModel()).thenReturn(lapRace);

    DriverHeatData d1 = flagDrivers.get(0);
    // 4 laps out of 5 -> 1 lap to go -> black
    for (int i = 0; i < 4; i++) {
      d1.addLap(10.0, false, true);
    }
    assertEquals(RaceFlag.BLACK, flagRacing.getFlagType(flagRace));

    // Finish allowed and d1 finishes -> heat_finishing -> red
    com.antigravity.models.Race allowFinishRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Lap,
                    5,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.Allow))
            .build();
    when(flagRace.getRaceModel()).thenReturn(allowFinishRace);

    d1.addLap(10.0, false, true); // 5 laps
    assertEquals(RaceFlag.RED, flagRacing.getFlagType(flagRace));
  }

  @Test
  public void testEnter_SyncsDriverFlags() {
    racing.exit(race);
    when(race.getRaceTime()).thenReturn(60.0f);
    Racing newRacing = new Racing();
    newRacing.enter(race);
    try {
      assertEquals(RaceFlag.GREEN, drivers.get(0).getFlag());
      assertEquals(RaceFlag.GREEN, drivers.get(1).getFlag());
    } finally {
      newRacing.exit(race);
    }
  }

  @Test
  public void testEnter_TimedScoring_AddsRaceTimeWhenZero() {
    racing.exit(race);
    org.mockito.Mockito.clearInvocations(race);
    when(race.hasRacedInCurrentHeat()).thenReturn(false);
    when(race.getRaceTime()).thenReturn(0.0f, 60.0f);
    Racing newRacing = new Racing();
    newRacing.enter(race);
    try {
      verify(race).addRaceTime(60.0f);
      verify(race).broadcastFlag(RaceFlag.GREEN);
      verify(race, never()).broadcastTime();
      assertEquals(RaceFlag.GREEN, drivers.get(0).getFlag());
    } finally {
      newRacing.exit(race);
    }
  }

  @Test
  public void testEnter_TimedScoring_DoesNotAddRaceTimeWhenHasRacedInCurrentHeat() {
    racing.exit(race);
    org.mockito.Mockito.clearInvocations(race);
    when(race.hasRacedInCurrentHeat()).thenReturn(true);
    when(race.getRaceTime()).thenReturn(0.0f);
    Racing newRacing = new Racing();
    newRacing.enter(race);
    try {
      verify(race, never()).addRaceTime(any(Float.class));
    } finally {
      newRacing.exit(race);
    }
  }

  @Test
  public void testExit_CapturesPartialLapTimesForUnfinishedDrivers() {
    racing.exit(race);
    List<PartialTime> partials =
        Arrays.asList(new PartialTime(0, 4.5, 0.0), new PartialTime(1, 3.2, 0.0));
    when(race.stopProtocols()).thenReturn(partials);

    // Lane 0 unfinished, Lane 1 finished
    Set<Integer> finishedLanes = new HashSet<>(Collections.singletonList(1));
    when(executionManager.getFinishedLanes()).thenReturn(finishedLanes);

    racing.enter(race);
    racing.exit(race);

    assertEquals(4.5, drivers.get(0).getPendingLapTime(), 0.001);
    assertEquals(0.0, drivers.get(1).getPendingLapTime(), 0.001);
  }

  @Test
  public void testExit_IgnoresZeroOrNegativePartialTimes() {
    racing.exit(race);
    List<PartialTime> partials =
        Arrays.asList(new PartialTime(0, 0.0, 0.0), new PartialTime(1, -1.0, 0.0));
    when(race.stopProtocols()).thenReturn(partials);
    when(executionManager.getFinishedLanes()).thenReturn(Collections.emptySet());

    racing.enter(race);
    racing.exit(race);

    assertEquals(0.0, drivers.get(0).getPendingLapTime(), 0.001);
    assertEquals(0.0, drivers.get(1).getPendingLapTime(), 0.001);
  }

  @Test
  public void testExit_ClearsRefuelingState() {
    racing.exit(race);

    verify(executionManager).clearRefuelingState();
  }

  @Test
  public void testPause_TransitionsToPausedState() {
    racing.pause(race);

    assertEquals(1, race.getStatistics().getYellowFlagCount());
    org.mockito.ArgumentCaptor<IRaceState> stateCaptor =
        org.mockito.ArgumentCaptor.forClass(IRaceState.class);
    verify(race).changeState(stateCaptor.capture());
    org.junit.Assert.assertTrue(stateCaptor.getValue() instanceof Paused);
  }

  @Test
  public void testTickerSkipsBroadcastTimeWhileStateTransitionInProgressOrStopped()
      throws Exception {
    racing.exit(race);
    clearInvocations(race);
    when(race.getRaceTime()).thenReturn(30.0f);
    when(race.isStateTransitionInProgress()).thenReturn(true);
    tickAt(System.nanoTime());
    verify(race, never()).broadcastTime();

    when(race.isStateTransitionInProgress()).thenReturn(false);
    when(race.isStopped()).thenReturn(true);
    tickAt(System.nanoTime());
    verify(race, never()).broadcastTime();

    when(race.isStopped()).thenReturn(false);
    tickAt(System.nanoTime());
    verify(race, times(1)).broadcastTime();
  }

  @Test
  public void testGetFlagType_InfiniteTimedRaceAtZeroTimeIsGreen() {
    racing.exit(race);
    com.antigravity.models.Race infiniteTimedRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Timed,
                    0,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.Allow))
            .build();
    org.mockito.Mockito.doReturn(infiniteTimedRace).when(race).getRaceModel();
    org.mockito.Mockito.doReturn(0.0f).when(race).getRaceTime();

    assertEquals(RaceFlag.GREEN, racing.getFlagType(race));
  }

  @Test
  public void testCheckFinishConditions_LapBased_None_RespectsUserLaps() throws Exception {
    racing.exit(race);
    com.antigravity.models.Race lapRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Lap,
                    20,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.None))
            .build();
    when(race.getRaceModel()).thenReturn(lapRace);
    when(race.isLastHeat()).thenReturn(false);

    DriverHeatData ben = drivers.get(0);
    ben.setUserLaps(-5.0);
    for (int i = 0; i < 20; i++) {
      ben.addLap(5.0, false, true);
    }

    DriverHeatData chris = drivers.get(1);
    chris.setUserLaps(5.0);
    for (int i = 0; i < 14; i++) {
      chris.addLap(5.0, false, true);
    }

    // Ben has 15 scored, Chris has 19 scored -> white flag, heat continues
    assertEquals(RaceFlag.WHITE, racing.getFlagType(race));
    clearInvocations(race);
    tickAt(System.nanoTime());
    verify(race, never()).changeState(any(HeatOver.class));
    verify(race, atLeastOnce()).setHeatProgress(0.95);

    // Chris reaches 15 physical + 5 user = 20 scored -> heat finishes
    chris.addLap(5.0, false, true);
    tickAt(System.nanoTime());
    verify(race).changeState(any(HeatOver.class));
  }

  @Test
  public void testCheckFinishConditions_LapBased_AllowFinish_MarksUserLapsTargetFinished()
      throws Exception {
    racing.exit(race);
    com.antigravity.models.Race lapRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Lap,
                    20,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    AllowFinish.Allow))
            .build();
    when(race.getRaceModel()).thenReturn(lapRace);
    when(heat.getActiveDriverCount()).thenReturn(2);

    Set<Integer> finished = new HashSet<>();
    when(executionManager.getFinishedLanes()).thenReturn(finished);

    DriverHeatData d0 = drivers.get(0);
    d0.setUserLaps(20.0); // Reached 20 laps before crossing sensor

    tickAt(System.nanoTime());
    verify(executionManager).checkAndMarkDriverFinished(d0, 0);
  }

  @Test
  public void testAllowFinishDnf_TimedRace_StartsAndExpires() throws Exception {
    racing.exit(race);
    com.antigravity.models.Race timedRace =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    FinishMethod.Timed,
                    1,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME,
                    AllowFinish.Allow,
                    0.5))
            .build();
    when(race.getRaceModel()).thenReturn(timedRace);
    when(heat.getActiveDriverCount()).thenReturn(2);

    HeatExecutionManager realEm = new HeatExecutionManager(race);
    realEm.initialize(2);
    when(race.getHeatExecutionManager()).thenReturn(realEm);
    racing.enter(race);
    // Stop the background RacingTicker thread so it doesn't race with Mockito stubbing or manual
    // ticks
    racing.exit(race);

    // Driver 0 completed 1 lap before time ran out; driver 1 has been stuck for 1.0s
    drivers.get(0).addLap(5.0, false, true);
    drivers.get(1).addLap(5.0, false, true);
    realEm.processTicker(1.0f);

    // Race time reaches 0 -> starts DNF countdown
    when(race.getRaceTime()).thenReturn(0.0f);
    long now = System.nanoTime();
    tickAt(now);
    assertTrue(realEm.isAllowFinishDnfActive());
    assertEquals(0.5, realEm.getAllowFinishDnfRemaining(), 0.001);
    verify(race, never()).changeState(any(HeatOver.class));

    // Tick 0.5s -> DNF countdown expires -> heat ends and drivers get dnfTime
    for (int i = 1; i <= 5; i++) {
      tickAt(now + i * 100_000_000L);
    }
    assertFalse(realEm.isAllowFinishDnfActive());
    verify(race).changeState(any(HeatOver.class));
    assertTrue(drivers.get(0).isFinished());
    assertTrue(drivers.get(1).isFinished());
    assertEquals(0.0, drivers.get(0).getAutoCalculatedLaps(), 0.001);
    assertEquals(0.0, drivers.get(1).getAutoCalculatedLaps(), 0.001);
    // 1.0s before + 0.6s across the 6 ticks (tickAt + 5 loop ticks) = 1.6s
    assertEquals(1.6, drivers.get(0).getDnfTime(), 0.01);
    assertEquals(1.6, drivers.get(1).getDnfTime(), 0.01);
    assertEquals(6.6, drivers.get(0).getTotalTime(), 0.01);
    assertEquals(6.6, drivers.get(1).getTotalTime(), 0.01);
  }
}
