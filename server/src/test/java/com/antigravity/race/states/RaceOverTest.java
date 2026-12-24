package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.HeatScoring;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.EventExecutionManager;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import com.antigravity.race.RaceHeatStatistics;
import com.antigravity.race.RaceParticipant;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class RaceOverTest {

  private Race race;
  private com.antigravity.models.Race raceModel;
  private RaceOver raceOver;

  @Before
  public void setUp() {
    EventExecutionManager.getInstance().cancelEvent();
    race = mock(Race.class);
    raceModel =
        new com.antigravity.models.Race.Builder()
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    60,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .build();
    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.getStatistics()).thenReturn(new com.antigravity.race.RaceStatistics());
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));
    when(race.createSnapshot()).thenReturn(RaceData.getDefaultInstance());
    raceOver = new RaceOver();
  }

  @After
  public void tearDown() {
    if (raceOver != null && race != null) {
      raceOver.exit(race);
    }
    EventExecutionManager.getInstance().cancelEvent();
  }

  @Test
  public void testGetFlagType_ReturnsCheckeredRaceOverFlag() {
    assertEquals(RaceFlag.CHECKERED, raceOver.getFlagType(race));
  }

  @Test
  public void testGetFlagType_ThemedFlagResolution() {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.race_over", "default_flag_yellow");
    slots.put("flag.heat_over", "default_flag_green");
    when(race.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                com.antigravity.models.RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));

    assertEquals(RaceFlag.YELLOW, raceOver.getFlagType(race));
  }

  @Test(expected = IllegalStateException.class)
  public void testPause_ThrowsWhenRaceOver() {
    raceOver.pause(race);
  }

  @Test(expected = IllegalStateException.class)
  public void testStart_ThrowsWhenRaceOver() {
    raceOver.start(race);
  }

  @Test(expected = IllegalStateException.class)
  public void testRestartHeat_ThrowsWhenRaceOver() {
    raceOver.restartHeat(race);
  }

  @Test
  public void testOnLap_NeverCountsLapsRegardlessOfDriftOrWarmupSettings() {
    HeatExecutionManager hem = mock(HeatExecutionManager.class);
    when(race.getHeatExecutionManager()).thenReturn(hem);
    com.antigravity.models.Race permissiveModel =
        new com.antigravity.models.Race.Builder()
            .withDriftTime(10.0)
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(10.0)
            .withAllowWarmupLapCounting(true)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(permissiveModel);
    when(race.getAutoAdvanceRemaining()).thenReturn(5.0);
    when(race.isAutoAdvanceFired()).thenReturn(false);

    raceOver.enter(race);
    boolean result = raceOver.onLap(0, 5.0, 1, false);

    assertFalse(result);
    verify(hem, never())
        .onLap(
            anyInt(),
            anyDouble(),
            anyInt(),
            org.mockito.ArgumentMatchers.anyBoolean(),
            org.mockito.ArgumentMatchers.anyBoolean(),
            org.mockito.ArgumentMatchers.anyBoolean());
  }

  @Test
  public void testGetFlagType_GreenYellowDuringCooldown_AndCheckeredAfterFired() {
    com.antigravity.models.Race cooldownModel =
        new com.antigravity.models.Race.Builder()
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(4.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(cooldownModel);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getAutoAdvanceRemaining()).thenReturn(3.0);

    assertTrue(raceOver.isWarmupActive(race));
    assertEquals(RaceFlag.GREEN_YELLOW, raceOver.getFlagType(race));

    when(race.isAutoAdvanceFired()).thenReturn(true);
    assertFalse(raceOver.isWarmupActive(race));
    assertEquals(RaceFlag.CHECKERED, raceOver.getFlagType(race));
  }

  @Test
  public void testEnter_StartsAutoAdvanceAndCooldown_WhenBothConfigured() {
    Heat currentHeat = mock(Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new RaceHeatStatistics());
    when(currentHeat.isEmpty()).thenReturn(false);
    DriverHeatData dhd =
        new DriverHeatData(
            new RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getAutoAdvanceRemaining()).thenReturn(5.0);
    when(race.getRaceModel())
        .thenReturn(
            new com.antigravity.models.Race.Builder()
                .withAutoAdvanceTime(5.0)
                .withAutoAdvanceWarmupTime(5.0)
                .withHeatScoring(new HeatScoring())
                .build());

    raceOver.enter(race);

    verify(race).setAutoAdvanceRemaining(5.0);
    verify(race).broadcastFlag(RaceFlag.GREEN_YELLOW);
    assertEquals(RaceFlag.GREEN_YELLOW, dhd.getFlag());
  }

  @Test
  public void testEnter_DoesNotStartAutoAdvance_WhenCooldownTimeIsZero() {
    Heat currentHeat = mock(Heat.class);
    when(currentHeat.getStatistics()).thenReturn(new RaceHeatStatistics());
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getRaceModel())
        .thenReturn(
            new com.antigravity.models.Race.Builder()
                .withAutoAdvanceTime(10.0)
                .withAutoAdvanceWarmupTime(0.0)
                .withHeatScoring(new HeatScoring())
                .build());

    raceOver.enter(race);

    verify(race).setAutoAdvanceRemaining(0);
    verify(race, never()).setAutoAdvanceRemaining(10.0);
    verify(race).broadcastFlag(RaceFlag.CHECKERED);
  }

  @Test
  public void testCreateTicker_EntersCooldownAndExpiresWithoutAdvancing_ReturningToRaceOverFlag()
      throws Exception {
    com.antigravity.models.Race cooldownModel =
        new com.antigravity.models.Race.Builder()
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(3.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(cooldownModel);
    Heat currentHeat = mock(Heat.class);
    DriverHeatData dhd =
        new DriverHeatData(
            new RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoAdvanceFired()).thenReturn(false);
    when(race.getAutoAdvanceRemaining()).thenReturn(5.0);

    Runnable ticker = raceOver.createTicker(race);
    ticker.run();

    // Enter cooldown window (<= 3.0s)
    when(race.getAutoAdvanceRemaining()).thenReturn(2.0);
    Thread.sleep(10);
    ticker.run();

    verify(race).broadcastFlag(RaceFlag.GREEN_YELLOW);
    verify(race).updatePower();
    assertEquals(RaceFlag.GREEN_YELLOW, dhd.getFlag());

    // Timer expires -> stops without advancing, returns flag back to RACE_OVER flag
    when(race.getAutoAdvanceRemaining()).thenReturn(0.0);
    when(race.isAutoAdvanceFired()).thenReturn(true);
    Thread.sleep(10);
    ticker.run();

    verify(race, never()).moveToNextHeat();
    verify(race).setAutoAdvanceFired(true);
    verify(race).setAutoAdvanceRemaining(0);
    verify(race).broadcastFlag(RaceFlag.CHECKERED);
    verify(race).setRaceState(RaceState.RACE_OVER, RaceFlag.CHECKERED, 0);
    assertEquals(RaceFlag.CHECKERED, dhd.getFlag());
  }

  @Test
  public void testPause_StopsCooldownAndRestoresRaceOverFlag() {
    com.antigravity.models.Race cooldownModel =
        new com.antigravity.models.Race.Builder()
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(5.0)
            .withHeatScoring(new HeatScoring())
            .build();
    when(race.getRaceModel()).thenReturn(cooldownModel);
    Heat currentHeat = mock(Heat.class);
    DriverHeatData dhd =
        new DriverHeatData(
            new RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(java.util.Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);

    // Simulate active cooldown, then pause turns off fired/remaining
    when(race.getAutoAdvanceRemaining()).thenReturn(3.0, 0.0);
    when(race.isAutoAdvanceFired()).thenReturn(true);

    raceOver.pause(race);

    verify(race).setAutoAdvanceFired(true);
    verify(race).clearAutoTimers();
    verify(race).broadcastFlag(RaceFlag.CHECKERED);
    verify(race).setRaceState(RaceState.RACE_OVER, RaceFlag.CHECKERED, 0);
    verify(race, atLeastOnce()).broadcastTime();
    assertEquals(RaceFlag.CHECKERED, dhd.getFlag());
  }

  @Test
  public void testOnCallbutton_AbortsCooldownWhenActive() {
    when(race.getAutoAdvanceRemaining()).thenReturn(3.0, 3.0, 0.0);
    when(race.isAutoAdvanceFired()).thenReturn(true);

    raceOver.onCallbutton(race, 0);

    verify(race).setAutoAdvanceFired(true);
    verify(race).clearAutoTimers();
    verify(race).setRaceState(RaceState.RACE_OVER, RaceFlag.CHECKERED, 0);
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
    when(race.isLastHeat()).thenReturn(true);

    raceOver.enter(race);
    assertEquals(RaceFlag.CHECKERED, dhd.getFlag());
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

    raceOver.enter(race);

    verify(em).applyEndHeatAutoSegments();
  }
}
