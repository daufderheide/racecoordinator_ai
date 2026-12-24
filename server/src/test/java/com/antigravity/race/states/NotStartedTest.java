package com.antigravity.race.states;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.ProtocolDelegate;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import com.antigravity.race.RaceHardwareManager;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class NotStartedTest {

  private Race race;
  private com.antigravity.models.Race raceModel;
  private HeatExecutionManager executionManager;
  private NotStarted notStarted;

  @Before
  public void setUp() {
    race = mock(Race.class);
    executionManager = mock(HeatExecutionManager.class);
    raceModel =
        new com.antigravity.models.Race.Builder()
            .withAutoStartTime(10.0)
            .withAutoStartWarmupTime(3.0)
            .withHeatScoring(new HeatScoring())
            .withHeatRotationType(HeatRotationType.SingleHeat)
            .build();
    when(race.getRaceModel()).thenReturn(raceModel);
    when(race.getHeatExecutionManager()).thenReturn(executionManager);
    when(race.resolveFlag(anyString(), any())).thenAnswer(inv -> inv.getArgument(1));
    notStarted = new NotStarted();
  }

  @After
  public void tearDown() {
    if (notStarted != null && race != null) {
      notStarted.exit(race);
    }
  }

  @Test
  public void testGetFlagType_NullRace() {
    assertEquals(RaceFlag.RED, notStarted.getFlagType(null));
  }

  @Test
  public void testGetFlagType_RedFlagWhenNotWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(0.0);
    assertEquals(RaceFlag.RED, notStarted.getFlagType(race));
  }

  @Test
  public void testGetFlagType_GreenYellowDuringWarmup() {
    // autoStartTime = 10, warmup = 3. elapsed = 10 - 8 = 2s <= 3s -> warmup
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    assertEquals(RaceFlag.GREEN_YELLOW, notStarted.getFlagType(race));
  }

  @Test
  public void testGetFlagType_ThemedFlagResolution() {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.not_started", "default_flag_yellow");
    slots.put("flag.warmup", "default_flag_green");
    when(race.resolveFlag(anyString(), any()))
        .thenAnswer(
            inv ->
                com.antigravity.models.RaceMediaDefaults.resolveFlag(
                    slots, inv.getArgument(0), inv.getArgument(1), null, null));

    // Warmup -> green
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    assertEquals(RaceFlag.GREEN, notStarted.getFlagType(race));

    // Not warmup -> yellow
    when(race.getAutoStartRemaining()).thenReturn(0.0);
    assertEquals(RaceFlag.YELLOW, notStarted.getFlagType(race));
  }

  @Test
  public void testEnterAndExit_AutoStartFiredTrue() {
    when(race.isAutoStartFired()).thenReturn(true);
    notStarted.enter(race);
    verify(race).prepareHeat();
    verify(race).initializeHardwareState();
    verify(race).setAutoStartRemaining(0);
    verify(race).broadcastTime();

    notStarted.exit(race);
    verify(race, org.mockito.Mockito.times(2)).setAutoStartRemaining(0);
  }

  @Test
  public void testEnter_EmptyHeat_SkipsAutomatically() {
    Heat emptyHeat = mock(Heat.class);
    when(emptyHeat.isEmpty()).thenReturn(true);
    when(emptyHeat.getActiveDriverCount()).thenReturn(0);
    when(emptyHeat.getHeatNumber()).thenReturn(1);
    when(race.getCurrentHeat()).thenReturn(emptyHeat);

    List<Heat> heats = new ArrayList<>(Collections.singletonList(emptyHeat));
    when(race.getHeats()).thenReturn(heats);

    notStarted.enter(race);

    // Common.advanceToNextHeat should have transitioned the race
    verify(race, never()).prepareHeat();
    verify(race).changeState(any(RaceOver.class));
  }

  @Test
  public void testEnter_AutoStartFiredFalse_ArmTimer() {
    when(race.isAutoStartFired()).thenReturn(false);
    notStarted.enter(race);
    verify(race).prepareHeat();
    verify(race).setAutoStartRemaining(10.0);
    verify(race).initializeHardwareState();

    notStarted.exit(race);
  }

  @Test
  public void testPause_DuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    notStarted.pause(race);
    verify(race).resetCurrentHeat();
    verify(race).setAutoStartFired(true);
    verify(race).clearAutoTimers();
    verify(race).updatePower();
    verify(race).setRaceState(eq(RaceState.NOT_STARTED), any(RaceFlag.class), eq(0.0));
  }

  @Test
  public void testPause_NotDuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(0.0);
    notStarted.pause(race);
    verify(race, never()).resetCurrentHeat();
    verify(race).setAutoStartFired(true);
    verify(race).clearAutoTimers();
    verify(race).updatePower();
  }

  @Test
  public void testStart_DuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    notStarted.start(race);
    verify(race).resetCurrentHeat();
    verify(race).changeState(any(Starting.class));
  }

  @Test
  public void testStart_NotDuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(0.0);
    notStarted.start(race);
    verify(race, never()).resetCurrentHeat();
    verify(race).changeState(any(Starting.class));
  }

  @Test
  public void testRestartHeat_ResetsAutoStartFired() {
    notStarted.restartHeat(race);
    org.mockito.InOrder inOrder = org.mockito.Mockito.inOrder(race);
    inOrder.verify(race).resetCurrentHeat();
    inOrder.verify(race).setAutoStartFired(false);
    inOrder.verify(race).setAutoAdvanceFired(false);
    inOrder.verify(race).changeState(any(NotStarted.class));
  }

  @Test
  public void testOnLap_DuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(8.0); // warmup active
    notStarted.enter(race);
    notStarted.onLap(0, 5.2, 0, false);
    verify(executionManager).onLap(0, 5.2, 0, true, false, false, true);
  }

  @Test
  public void testOnLap_DuringWarmup_WhenDisabled_Ignored() {
    com.antigravity.models.Race disabledModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withAllowWarmupLapCounting(false)
            .build();
    when(race.getRaceModel()).thenReturn(disabledModel);
    when(race.getAutoStartRemaining()).thenReturn(8.0); // warmup active
    notStarted.enter(race);

    boolean counted = notStarted.onLap(0, 5.2, 0, false);

    assertFalse(counted);
    verify(executionManager, never())
        .onLap(
            anyInt(),
            anyDouble(),
            anyInt(),
            anyBoolean(),
            anyBoolean(),
            anyBoolean(),
            anyBoolean());
    verify(executionManager, never())
        .onLap(anyInt(), anyDouble(), anyInt(), anyBoolean(), anyBoolean(), anyBoolean());
  }

  @Test
  public void testOnSegment_DuringWarmup_WhenDisabled_Ignored() {
    com.antigravity.models.Race disabledModel =
        new com.antigravity.models.Race.Builder()
            .from(raceModel)
            .withAllowWarmupLapCounting(false)
            .build();
    when(race.getRaceModel()).thenReturn(disabledModel);
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    notStarted.enter(race);

    notStarted.onSegment(0, 1.2, 0);

    verify(executionManager, never()).onSegment(anyInt(), anyDouble(), anyInt());
  }

  @Test
  public void testOnLap_NotDuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(0.0); // warmup not active
    notStarted.enter(race);
    boolean counted = notStarted.onLap(0, 5.2, 0, false);
    assertFalse(counted);
    verify(executionManager, never())
        .onLap(anyInt(), anyDouble(), anyInt(), anyBoolean(), anyBoolean(), anyBoolean());
  }

  @Test
  public void testOnSegment_DuringWarmup() {
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    notStarted.enter(race);
    notStarted.onSegment(0, 1.2, 0);
    verify(executionManager).onSegment(0, 1.2, 0);
  }

  @Test
  public void testOnCallbutton_StartsRace() {
    when(race.getAutoStartRemaining()).thenReturn(0.0);
    notStarted.onCallbutton(race, 0);
    verify(race).startRace();
  }

  @Test
  public void testOnCallbutton_WhenAutoStartActive_AbortsAutoStart() {
    when(race.getAutoStartRemaining()).thenReturn(5.0);
    notStarted.onCallbutton(race, 0);
    verify(race, never()).startRace();
    verify(race).setAutoStartFired(true);
    verify(race).clearAutoTimers();
  }

  @Test
  public void testCanChangeLane() {
    assertTrue(notStarted.canChangeLane(race));
  }

  @Test(expected = IllegalStateException.class)
  public void testNextHeat_Throws() {
    notStarted.nextHeat(race);
  }

  @Test
  public void testEnter_SyncsDriverFlags() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(Collections.singletonList(dhd));
    when(currentHeat.getActiveDriverCount()).thenReturn(1);
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.isAutoStartFired()).thenReturn(true);

    notStarted.enter(race);

    assertEquals(RaceFlag.RED, dhd.getFlag());
  }

  @Test
  public void testPause_SyncsDriverFlags() {
    com.antigravity.race.Heat currentHeat = mock(com.antigravity.race.Heat.class);
    com.antigravity.race.DriverHeatData dhd =
        new com.antigravity.race.DriverHeatData(
            new com.antigravity.race.RaceParticipant(
                new com.antigravity.models.Driver("d1", "Driver 1", "id1", "1"), "id1"));
    when(currentHeat.getDrivers()).thenReturn(Collections.singletonList(dhd));
    when(race.getCurrentHeat()).thenReturn(currentHeat);
    when(race.getAutoStartRemaining()).thenReturn(0.0);

    notStarted.pause(race);

    assertEquals(RaceFlag.RED, dhd.getFlag());
  }

  @Test
  public void testWarmupEqualsAutoStartTime_WhenRemainingZero_NotWarmup() {
    com.antigravity.models.Race raceEqualTimes =
        new com.antigravity.models.Race.Builder()
            .withAutoStartTime(70.0)
            .withAutoStartWarmupTime(70.0)
            .build();
    when(race.getRaceModel()).thenReturn(raceEqualTimes);
    when(race.getAutoStartRemaining()).thenReturn(0.0);
    when(race.isAutoStartFired()).thenReturn(false);

    assertFalse(notStarted.isWarmupActive(race));
    assertEquals(RaceFlag.RED, notStarted.getFlagType(race));

    notStarted.enter(race);
    boolean lapProcessed = notStarted.onLap(0, 5.0, 0, false);
    assertFalse(lapProcessed);
    verify(executionManager, never())
        .onLap(anyInt(), anyDouble(), anyInt(), anyBoolean(), anyBoolean(), anyBoolean());

    notStarted.onSegment(0, 2.0, 0);
    verify(executionManager, never()).onSegment(anyInt(), anyDouble(), anyInt());

    notStarted.pause(race);
    verify(race, never()).resetCurrentHeat();

    notStarted.start(race);
    verify(race, never()).resetCurrentHeat();
  }

  @Test
  public void testWarmupActive_WhenAutoStartFired_ReturnsFalse() {
    com.antigravity.models.Race raceEqualTimes =
        new com.antigravity.models.Race.Builder()
            .withAutoStartTime(70.0)
            .withAutoStartWarmupTime(70.0)
            .build();
    when(race.getRaceModel()).thenReturn(raceEqualTimes);
    when(race.getAutoStartRemaining()).thenReturn(50.0);
    when(race.isAutoStartFired()).thenReturn(true);

    assertFalse(notStarted.isWarmupActive(race));
    assertEquals(RaceFlag.RED, notStarted.getFlagType(race));

    notStarted.enter(race);
    boolean lapProcessed = notStarted.onLap(0, 5.0, 0, false);
    assertFalse(lapProcessed);
    verify(executionManager, never())
        .onLap(anyInt(), anyDouble(), anyInt(), anyBoolean(), anyBoolean(), anyBoolean());
  }

  @Test
  public void testTickerExpires_WhenModifyHeatsClosed_CallsStartRace() {
    when(race.getAutoStartRemaining()).thenReturn(-1.0);
    when(race.isModifyHeatsOpen()).thenReturn(false);

    Runnable ticker = notStarted.createTicker(race);
    // First run sets lastTime
    ticker.run();
    // Second run computes delta > 0, remaining <= 0
    ticker.run();

    verify(race).setAutoStartRemaining(0.0);
    verify(race).setAutoStartFired(true);
    verify(race).startRace();
  }

  @Test
  public void testTickerExpires_WhenModifyHeatsOpen_DoesNotCallStartRace() {
    when(race.getAutoStartRemaining()).thenReturn(-1.0);
    when(race.isModifyHeatsOpen()).thenReturn(true);

    Runnable ticker = notStarted.createTicker(race);
    // First run sets lastTime
    ticker.run();
    // Second run computes delta > 0, remaining <= 0
    ticker.run();

    verify(race).setAutoStartRemaining(0.0);
    verify(race).setAutoStartFired(true);
    verify(race, never()).startRace();
  }

  @Test
  public void testTickerWarmupEnding_BroadcastsRedFlagBeforePowerEvaluation() throws Exception {
    when(race.getAutoStartRemaining()).thenReturn(8.0);
    Runnable ticker = notStarted.createTicker(race);

    // First run sets lastTime
    ticker.run();

    // Advance time such that warmup expires: remaining = 5.0 (elapsed = 5.0 > 3.0)
    when(race.getAutoStartRemaining()).thenReturn(5.0);
    Thread.sleep(10);
    ticker.run();

    // Verify resetCurrentHeat was called
    verify(race).resetCurrentHeat();
    // Verify broadcastFlag(RED) was called
    verify(race).broadcastFlag(RaceFlag.RED);
    // Verify updatePower() was called
    verify(race).updatePower();
  }

  @Test
  public void testTicker_FirstHeat_WaitsForHardwareHealthyBeforeCountdown() throws Exception {
    RaceHardwareManager hwManager = mock(RaceHardwareManager.class);
    ProtocolDelegate protocols = mock(ProtocolDelegate.class);
    when(race.getHardwareManager()).thenReturn(hwManager);
    when(hwManager.getProtocols()).thenReturn(protocols);
    when(race.isFirstHeat()).thenReturn(true);
    when(protocols.isHealthy()).thenReturn(false);

    final double[] remaining = {1.0};
    when(race.getAutoStartRemaining()).thenAnswer(inv -> remaining[0]);
    org.mockito.Mockito.doAnswer(
            inv -> {
              remaining[0] = inv.getArgument(0);
              return null;
            })
        .when(race)
        .setAutoStartRemaining(anyDouble());

    Runnable ticker = notStarted.createTicker(race);

    // While hardware is unhealthy on first heat, countdown must not start
    ticker.run();
    Thread.sleep(20);
    ticker.run();
    assertEquals(1.0, remaining[0], 0.001);
    verify(race, never()).startRace();
    verify(race, never()).setAutoStartFired(true);

    // Once hardware becomes healthy, countdown starts cleanly without losing elapsed wait time
    when(protocols.isHealthy()).thenReturn(true);
    ticker.run();
    assertEquals(1.0, remaining[0], 0.001);
    verify(race).updatePower();

    // Advance countdown past 1.0s? Simulate remaining dropping below 0
    Thread.sleep(20);
    remaining[0] = 0.005;
    Thread.sleep(20);
    ticker.run();
    verify(race).setAutoStartFired(true);
    verify(race).startRace();
  }

  @Test
  public void testTicker_FirstHeat_HardwareGoesUnhealthyAfterCountdownStarts_UsualBehavior()
      throws Exception {
    RaceHardwareManager hwManager = mock(RaceHardwareManager.class);
    ProtocolDelegate protocols = mock(ProtocolDelegate.class);
    when(race.getHardwareManager()).thenReturn(hwManager);
    when(hwManager.getProtocols()).thenReturn(protocols);
    when(race.isFirstHeat()).thenReturn(true);
    when(protocols.isHealthy()).thenReturn(true);

    final double[] remaining = {0.02};
    when(race.getAutoStartRemaining()).thenAnswer(inv -> remaining[0]);
    org.mockito.Mockito.doAnswer(
            inv -> {
              remaining[0] = inv.getArgument(0);
              return null;
            })
        .when(race)
        .setAutoStartRemaining(anyDouble());

    Runnable ticker = notStarted.createTicker(race);
    ticker.run();

    // Hardware goes unhealthy AFTER countdown has already started
    when(protocols.isHealthy()).thenReturn(false);
    Thread.sleep(30);
    ticker.run();

    // Usual behavior: countdown finishes and calls startRace(), which enforces health check
    verify(race).setAutoStartFired(true);
    verify(race).startRace();
  }

  @Test
  public void testTicker_SecondHeat_DoesNotWaitForHardwareHealthy() throws Exception {
    RaceHardwareManager hwManager = mock(RaceHardwareManager.class);
    ProtocolDelegate protocols = mock(ProtocolDelegate.class);
    when(race.getHardwareManager()).thenReturn(hwManager);
    when(hwManager.getProtocols()).thenReturn(protocols);
    when(race.isFirstHeat()).thenReturn(false);
    when(protocols.isHealthy()).thenReturn(false);

    when(race.getAutoStartRemaining()).thenReturn(-1.0);
    Runnable ticker = notStarted.createTicker(race);
    ticker.run();
    Thread.sleep(10);
    ticker.run();

    verify(race).setAutoStartFired(true);
    verify(race).startRace();
  }

  @Test
  public void testTicker_SkipsWhenStoppedOrTransitionInProgress() throws Exception {
    when(race.getAutoStartRemaining()).thenReturn(5.0);
    Runnable ticker = notStarted.createTicker(race);

    when(race.isStopped()).thenReturn(true);
    ticker.run();
    verify(race, never()).broadcastTime();

    when(race.isStopped()).thenReturn(false);
    when(race.isStateTransitionInProgress()).thenReturn(true);
    ticker.run();
    verify(race, never()).broadcastTime();

    when(race.isStateTransitionInProgress()).thenReturn(false);
    ticker.run();
    Thread.sleep(10);
    ticker.run();
    verify(race).broadcastTime();
  }
}
