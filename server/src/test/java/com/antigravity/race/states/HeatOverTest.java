package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.HeatScoring;
import com.antigravity.proto.RaceFlag;
import com.antigravity.race.Race;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class HeatOverTest {

  private Race race;
  private com.antigravity.models.Race raceModel;
  private HeatOver heatOver;

  @Before
  public void setUp() {
    race = mock(Race.class);
    raceModel =
        new com.antigravity.models.Race.Builder()
            .withAutoAdvanceWarmupTime(3.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));
    heatOver = new HeatOver();
  }

  @After
  public void tearDown() {
    if (heatOver != null && race != null) {
      heatOver.exit(race);
    }
    com.antigravity.race.ClientSubscriptionManager.setInstance(null);
  }

  @Test
  public void testGetFlagType_NullRace() {
    assertEquals(RaceFlag.RED, heatOver.getFlagType(null));
  }

  @Test
  public void testGetFlagType_RedFlagWhenNotWarmup() {
    when(race.getAutoAdvanceRemaining()).thenReturn(0.0);
    assertEquals(RaceFlag.RED, heatOver.getFlagType(race));
  }

  @Test
  public void testGetFlagType_GreenYellowDuringWarmup() {
    when(race.getAutoAdvanceRemaining()).thenReturn(2.0); // 2.0 <= 3.0 warmupTime
    assertEquals(RaceFlag.GREEN_YELLOW, heatOver.getFlagType(race));
  }

  @Test
  public void testGetFlagType_ThemedFlagResolution() {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.heat_over", "default_flag_checkered");
    slots.put("flag.warmup", "default_flag_yellow");
    when(race.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                com.antigravity.models.RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));

    // Warmup -> resolved to yellow
    when(race.getAutoAdvanceRemaining()).thenReturn(2.0);
    assertEquals(RaceFlag.YELLOW, heatOver.getFlagType(race));

    // Not warmup -> resolved to checkered
    when(race.getAutoAdvanceRemaining()).thenReturn(0.0);
    assertEquals(RaceFlag.CHECKERED, heatOver.getFlagType(race));
  }

  @Test(expected = IllegalStateException.class)
  public void testStart_ThrowsWhenHeatOver() {
    heatOver.start(race);
  }

  @Test(expected = IllegalStateException.class)
  public void testSkipHeat_ThrowsWhenHeatOver() {
    heatOver.skipHeat(race);
  }

  @Test
  public void testPause_StopsAutoAdvance() {
    heatOver.pause(race);
    verify(race).setAutoAdvanceFired(true);
    verify(race).clearAutoTimers();
  }

  @Test
  public void testRestartHeat() {
    heatOver.restartHeat(race);
    verify(race).resetCurrentHeat();
    verify(race).changeState(org.mockito.ArgumentMatchers.any(NotStarted.class));
  }

  @Test(expected = IllegalStateException.class)
  public void testDeferHeat_ThrowsWhenHeatOver() {
    heatOver.deferHeat(race);
  }

  @Test
  public void testOnLap_DuringDriftWindow_CountsDriftLap() {
    com.antigravity.race.HeatExecutionManager hem =
        mock(com.antigravity.race.HeatExecutionManager.class);
    when(race.getHeatExecutionManager()).thenReturn(hem);
    when(hem.onLap(0, 5.0, 1, false, true, true)).thenReturn(true);
    when(race.createSnapshot()).thenReturn(com.antigravity.proto.RaceData.getDefaultInstance());

    heatOver.enter(race);
    boolean result = heatOver.onLap(0, 5.0, 1, false);

    org.junit.Assert.assertTrue(result);
    verify(hem).onLap(0, 5.0, 1, false, true, true);
    verify(race).updateAndBroadcastOverallStandings();
    verify(race).updateScoreRecords();
    verify(race, org.mockito.Mockito.atLeastOnce())
        .broadcast(org.mockito.ArgumentMatchers.any(com.antigravity.proto.RaceData.class));
  }

  @Test
  public void testOnLap_DriftTimeZero_ReturnsFalse() {
    com.antigravity.models.Race zeroDriftRaceModel =
        new com.antigravity.models.Race.Builder()
            .withDriftTime(0.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(zeroDriftRaceModel);

    heatOver.enter(race);
    boolean result = heatOver.onLap(0, 5.0, 1, false);

    org.junit.Assert.assertFalse(result);
  }

  @Test
  public void testOnLap_DriftTimeExpired_ReturnsFalse() throws Exception {
    com.antigravity.models.Race shortDriftRaceModel =
        new com.antigravity.models.Race.Builder()
            .withDriftTime(0.01)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(shortDriftRaceModel);

    heatOver.enter(race);
    Thread.sleep(30);
    boolean result = heatOver.onLap(0, 5.0, 1, false);

    org.junit.Assert.assertFalse(result);
  }

  @Test
  public void testEnter_SyncsDriverFlags() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new com.antigravity.race.RaceHeatStatistics());
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getRaceModel())
        .thenReturn(
            new com.antigravity.models.Race.Builder()
                .withAutoAdvanceTime(5.0)
                .withHeatScoring(new HeatScoring())
                .build());

    heatOver.enter(race);

    assertEquals(RaceFlag.RED, dhd.getFlag());
  }

  @Test
  public void testEnter_SyncsDriverFlags_WarmupWhenCooldown() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new com.antigravity.race.RaceHeatStatistics());
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getAutoAdvanceRemaining()).thenReturn(2.0);
    when(race.getRaceModel())
        .thenReturn(
            new com.antigravity.models.Race.Builder()
                .withAutoAdvanceTime(2.0)
                .withAutoAdvanceWarmupTime(3.0)
                .withHeatScoring(new HeatScoring())
                .build());

    heatOver.enter(race);

    assertEquals(RaceFlag.GREEN_YELLOW, dhd.getFlag());
  }

  @Test
  public void testPause_SyncsDriverFlags() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.getAutoAdvanceRemaining()).thenReturn(0.0);

    heatOver.pause(race);

    assertEquals(RaceFlag.RED, dhd.getFlag());
  }

  @Test
  public void testPause_CallsAutoSave() {
    com.antigravity.context.DatabaseContext dc =
        mock(com.antigravity.context.DatabaseContext.class);
    com.antigravity.race.ClientSubscriptionManager.getInstance().setDatabaseContext(dc);

    heatOver.pause(race);

    verify(race).setAutoAdvanceFired(true);
    verify(race).clearAutoTimers();
  }

  @Test
  public void testEnter_AppliesEndHeatAutoSegments_WhenNoneAutoSegments() {
    com.antigravity.race.HeatExecutionManager em =
        mock(com.antigravity.race.HeatExecutionManager.class);
    when(race.getHeatExecutionManager()).thenReturn(em);
    when(race.getRaceModel())
        .thenReturn(
            new com.antigravity.models.Race.Builder()
                .withHeatScoring(
                    new HeatScoring(
                        HeatScoring.FinishMethod.Timed,
                        60L,
                        HeatScoring.HeatRanking.LAP_COUNT,
                        HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                        HeatScoring.AllowFinish.NoneAutoSegments))
                .build());

    heatOver.enter(race);

    verify(em).applyEndHeatAutoSegments();
  }

  @Test
  public void testEnter_DoesNotAdvanceStepUpDrivers() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new com.antigravity.race.RaceHeatStatistics());
    when(currentHeat.isStepUpBoundary()).thenReturn(true);
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    com.antigravity.race.RaceHeatManager rhm = mock(com.antigravity.race.RaceHeatManager.class);
    when(race.getHeatManager()).thenReturn(rhm);

    heatOver.enter(race);

    verify(rhm, org.mockito.Mockito.never())
        .handleStepUpAdvancement(org.mockito.ArgumentMatchers.any());
  }

  @Test
  public void testEnter_SetsAutoAdvanceRemainingBeforeBroadcastingSnapshot() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new com.antigravity.race.RaceHeatStatistics());
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getRaceModel())
        .thenReturn(new com.antigravity.models.Race.Builder().withAutoAdvanceTime(15.0).build());
    com.antigravity.proto.RaceData snapshot = com.antigravity.proto.RaceData.getDefaultInstance();
    when(race.createSnapshot()).thenReturn(snapshot);

    heatOver.enter(race);

    org.mockito.InOrder inOrder = org.mockito.Mockito.inOrder(race);
    inOrder.verify(race).setAutoAdvanceRemaining(15.0);
    inOrder.verify(race).createSnapshot();
    inOrder.verify(race).broadcast(snapshot);
    heatOver.exit(race);
  }

  @Test
  public void testIsWarmupActive() {
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getAutoAdvanceRemaining()).thenReturn(2.0);
    org.junit.Assert.assertTrue(heatOver.isWarmupActive(race));

    when(race.getAutoAdvanceRemaining()).thenReturn(5.0);
    org.junit.Assert.assertFalse(heatOver.isWarmupActive(race));

    when(race.getAutoAdvanceRemaining()).thenReturn(0.0);
    org.junit.Assert.assertFalse(heatOver.isWarmupActive(race));

    when(race.getAutoAdvanceRemaining()).thenReturn(2.0);
    when(race.isAutoAdvanceFired()).thenReturn(true);
    org.junit.Assert.assertFalse(heatOver.isWarmupActive(race));
  }

  @Test
  public void testCreateTicker_EntersWarmup_UpdatesPowerEvenWhenThemeFlagsMatch() throws Exception {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.heat_over", "default_flag_yellow");
    slots.put("flag.warmup", "default_flag_yellow");
    when(race.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                com.antigravity.models.RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getAutoAdvanceRemaining()).thenReturn(5.0);
    when(race.createSnapshot()).thenReturn(com.antigravity.proto.RaceData.getDefaultInstance());

    Runnable ticker = heatOver.createTicker(race);
    ticker.run();

    // Remaining drops into warmup window (<= 3.0s) while theme flag stays YELLOW
    when(race.getAutoAdvanceRemaining()).thenReturn(2.0);
    Thread.sleep(10);
    ticker.run();

    verify(race).broadcastFlag(RaceFlag.YELLOW);
    verify(race).updatePower();
  }

  @Test
  public void testCreateTicker_SkipsWhenStoppedOrTransitionInProgress() throws Exception {
    when(race.getAutoAdvanceRemaining()).thenReturn(5.0);
    Runnable ticker = heatOver.createTicker(race);

    when(race.isStopped()).thenReturn(true);
    ticker.run();
    verify(race, org.mockito.Mockito.never()).broadcastTime();

    when(race.isStopped()).thenReturn(false);
    when(race.isStateTransitionInProgress()).thenReturn(true);
    ticker.run();
    verify(race, org.mockito.Mockito.never()).broadcastTime();

    when(race.isStateTransitionInProgress()).thenReturn(false);
    ticker.run();
    Thread.sleep(10);
    ticker.run();
    verify(race).broadcastTime();
  }
}
