package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.models.Driver;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.Lane;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.Race;
import com.antigravity.models.Track;
import com.antigravity.proto.DemoConfig;
import com.antigravity.proto.InterfaceStatus;
import com.antigravity.proto.RaceFlag;
import com.antigravity.protocols.IProtocol;
import com.antigravity.protocols.ProtocolDelegate;
import com.antigravity.protocols.arduino.ArduinoConfig;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.NotStarted;
import com.antigravity.race.states.Paused;
import com.antigravity.race.states.RaceOver;
import com.antigravity.race.states.Racing;
import com.antigravity.race.states.Starting;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class RaceHardwareManagerTest {

  private com.antigravity.race.Race race;
  private ProtocolDelegate mockProtocols;
  private RaceHardwareManager hardwareManager;
  private final List<com.antigravity.race.Race> createdRaces = new ArrayList<>();

  @Before
  public void setUp() throws Exception {
    ArduinoConfig arduinoConfig = new ArduinoConfig();
    arduinoConfig.commPort = "DEMO";
    List<ArduinoConfig> configs = Collections.singletonList(arduinoConfig);

    List<Lane> lanes = new ArrayList<>();
    lanes.add(new Lane("red", "black", 100));

    Track realTrack =
        new Track.Builder()
            .name("Test Track")
            .lanes(lanes)
            .arduinoConfigs(configs)
            .entityId("track1")
            .id("track1_id")
            .build();

    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockHeatScoring.getHeatRankingTiebreaker())
        .thenReturn(HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME);
    when(mockHeatScoring.getFinishMethod()).thenReturn(HeatScoring.FinishMethod.Timed);
    when(mockHeatScoring.getFinishValue()).thenReturn(100L);

    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockOverallScoring.getTiebreaker())
        .thenReturn(OverallScoring.OverallRankingTiebreaker.FASTEST_LAP_TIME);

    Race realRaceModel =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track1")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(mockHeatScoring)
            .withOverallScoring(mockOverallScoring)
            .withAutoStartTime(10.0)
            .withAutoAdvanceTime(10.0)
            .withEntityId("race1")
            .withId("race1_id")
            .build();

    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(
        new RaceParticipant(
            new Driver("Test Driver", "D1", "driver1", "driver1_id"), "participant1"));

    race =
        new com.antigravity.race.Race.Builder()
            .model(realRaceModel)
            .drivers(drivers)
            .track(realTrack)
            .isDemoMode(false)
            .build();
    createdRaces.add(race);

    mockProtocols = mock(ProtocolDelegate.class);
    when(mockProtocols.isHealthy()).thenReturn(true);
    race.injectProtocols(mockProtocols);
    race.init();

    hardwareManager = race.getHardwareManager();
  }

  @After
  public void tearDown() {
    for (com.antigravity.race.Race r : createdRaces) {
      try {
        r.stop();
      } catch (Exception ignored) {
      }
    }
    createdRaces.clear();
    ClientSubscriptionManager.setInstance(null);
  }

  @Test
  public void testDisconnectDuringRacingPausesRaceAndCutsPower() {
    race.changeState(new Racing());
    assertTrue("Race should be in Racing state", race.getState() instanceof Racing);

    // Simulate hardware disconnect
    race.onInterfaceStatus(InterfaceStatus.DISCONNECTED, 0);

    assertTrue(
        "Race should transition to Paused state on disconnect", race.getState() instanceof Paused);
    assertFalse("Main track power should be OFF when paused due to disconnect", race.isMainPower());
  }

  @Test
  public void testDisconnectDuringStartingAbortsCountdown() {
    race.changeState(new Starting());
    assertTrue("Race should be in Starting state", race.getState() instanceof Starting);

    // Simulate hardware disconnect
    race.onInterfaceStatus(InterfaceStatus.DISCONNECTED, 0);

    assertFalse(
        "Race should no longer be in Starting countdown state",
        race.getState() instanceof Starting);
    assertTrue(
        "Race should transition to NotStarted or Paused",
        race.getState() instanceof NotStarted || race.getState() instanceof Paused);
    assertEquals("Auto start remaining should be 0", 0.0, race.getAutoStartRemaining(), 0.001);
  }

  @Test
  public void testDisconnectDuringNotStartedStopsAutoStart() {
    race.changeState(new NotStarted());
    assertTrue("Race should be in NotStarted state", race.getState() instanceof NotStarted);
    race.setAutoStartRemaining(10.0);

    // Simulate hardware disconnect
    race.onInterfaceStatus(InterfaceStatus.DISCONNECTED, 0);

    assertTrue("Race should remain in NotStarted state", race.getState() instanceof NotStarted);
    assertTrue("Auto start should be marked as fired/cancelled", race.isAutoStartFired());
    assertEquals(
        "Auto start remaining should be reset to 0", 0.0, race.getAutoStartRemaining(), 0.001);
  }

  @Test
  public void testDisconnectDuringHeatOverStopsAutoAdvance() {
    race.changeState(new HeatOver());
    assertTrue("Race should be in HeatOver state", race.getState() instanceof HeatOver);
    race.setAutoAdvanceRemaining(10.0);

    // Simulate hardware disconnect
    race.onInterfaceStatus(InterfaceStatus.DISCONNECTED, 0);

    assertTrue("Race should remain in HeatOver state", race.getState() instanceof HeatOver);
    assertTrue("Auto advance should be marked as fired/cancelled", race.isAutoAdvanceFired());
    assertEquals(
        "Auto advance remaining should be reset to 0", 0.0, race.getAutoAdvanceRemaining(), 0.001);
  }

  @Test
  public void testCreateProtocolsInDemoMode() {
    RaceHardwareManager manager = new RaceHardwareManager(race);
    manager.createProtocols(true, DemoConfig.getDefaultInstance());
    assertNotNull("Protocols should be created in demo mode", manager.getProtocols());
  }

  @Test
  public void testUpdatePowerForRaceStates() {
    // NotStarted without warmup -> OFF
    race.setAutoStartRemaining(0.0);
    hardwareManager.updatePower();
    assertFalse("Main power should be OFF in NotStarted without warmup", race.isMainPower());
    verify(mockProtocols, atLeastOnce()).setWarmup(false);

    // NotStarted during warmup -> ON
    Race warmupModel =
        new Race.Builder()
            .from(race.getRaceModel())
            .withAutoStartTime(10.0)
            .withAutoStartWarmupTime(5.0)
            .build();
    race.setRaceModel(warmupModel);
    race.setAutoStartRemaining(8.0);
    hardwareManager.updatePower();
    assertTrue("Main power should be ON during NotStarted warmup", race.isMainPower());
    verify(mockProtocols, atLeastOnce()).setWarmup(true);

    // Starting without hot start -> OFF
    race.changeState(new Starting());
    hardwareManager.updatePower();
    assertFalse("Main power should be OFF during Starting without hot start", race.isMainPower());

    // Racing -> ON
    race.changeState(new Racing());
    hardwareManager.updatePower();
    assertTrue("Main power should be ON during Racing", race.isMainPower());

    // Paused -> OFF
    race.changeState(new Paused());
    hardwareManager.updatePower();
    assertFalse("Main power should be OFF during Paused", race.isMainPower());

    // HeatOver without warmup -> OFF
    race.changeState(new HeatOver());
    race.setAutoAdvanceRemaining(0.0);
    hardwareManager.updatePower();
    assertFalse("Main power should be OFF during HeatOver without warmup", race.isMainPower());

    // HeatOver during warmup -> ON
    Race advanceWarmupModel =
        new Race.Builder()
            .from(race.getRaceModel())
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(5.0)
            .build();
    race.setRaceModel(advanceWarmupModel);
    race.setAutoAdvanceFired(false);
    race.setAutoAdvanceRemaining(4.0);
    hardwareManager.updatePower();
    assertTrue("Main power should be ON during HeatOver warmup", race.isMainPower());

    // RaceOver -> OFF
    race.changeState(new RaceOver());
    hardwareManager.updatePower();
    assertFalse("Main power should be OFF during RaceOver", race.isMainPower());
  }

  @Test
  public void testUpdatePowerIgnoresCustomThemeFlagColors() {
    // Configure misleading race flag slots (e.g. warmup=yellow, paused=green_yellow, racing=red)
    Map<String, String> slots = new HashMap<>();
    slots.put("flag.warmup", "default_flag_yellow");
    slots.put("flag.not_started", "default_flag_green");
    slots.put("flag.starting", "default_flag_green");
    slots.put("flag.racing", "default_flag_red");
    slots.put("flag.heat_paused", "default_flag_green_yellow");
    slots.put("flag.heat_over", "default_flag_green");
    slots.put("flag.race_over", "default_flag_green");

    // NotStarted without warmup -> OFF even though flag.not_started is GREEN
    Race model =
        new Race.Builder()
            .from(race.getRaceModel())
            .withSlots(slots)
            .withAutoStartTime(10.0)
            .withAutoStartWarmupTime(5.0)
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(5.0)
            .build();
    race.setRaceModel(model);
    race.setAutoStartRemaining(0.0);
    hardwareManager.updatePower();
    assertEquals(RaceFlag.GREEN, race.getState().getFlagType(race));
    assertFalse("Power must stay OFF in NotStarted even if flag is GREEN", race.isMainPower());

    // NotStarted with warmup -> ON even though flag.warmup is YELLOW
    race.setAutoStartRemaining(8.0);
    hardwareManager.updatePower();
    assertEquals(RaceFlag.YELLOW, race.getState().getFlagType(race));
    assertTrue(
        "Power must be ON during NotStarted warmup even if flag is YELLOW", race.isMainPower());
    verify(mockProtocols, atLeastOnce()).setWarmup(true);

    // Starting (no hot start) -> OFF even though flag.starting is GREEN
    race.changeState(new Starting());
    hardwareManager.updatePower();
    assertEquals(RaceFlag.GREEN, race.getState().getFlagType(race));
    assertFalse("Power must be OFF during Starting even if flag is GREEN", race.isMainPower());

    // Racing -> ON even though flag.racing is RED
    race.changeState(new Racing());
    hardwareManager.updatePower();
    assertEquals(RaceFlag.RED, race.getState().getFlagType(race));
    assertTrue("Power must be ON during Racing even if flag is RED", race.isMainPower());

    // Paused -> OFF even though flag.heat_paused is GREEN_YELLOW
    race.changeState(new Paused());
    hardwareManager.updatePower();
    assertEquals(RaceFlag.GREEN_YELLOW, race.getState().getFlagType(race));
    assertFalse("Power must be OFF when Paused even if flag is GREEN_YELLOW", race.isMainPower());

    // HeatOver with finished lane -> warmup ON turns finished lanes ON even if flag.warmup is
    // YELLOW
    race.getHeatExecutionManager().getFinishedLanes().add(0);
    race.changeState(new HeatOver());
    race.setAutoAdvanceFired(false);
    race.setAutoAdvanceRemaining(4.0);
    hardwareManager.updatePower();
    assertEquals(RaceFlag.YELLOW, race.getState().getFlagType(race));
    assertTrue(
        "Power must be ON during HeatOver warmup even if flag is YELLOW", race.isMainPower());
    assertTrue(
        "Lane 0 must be ON during HeatOver warmup even if previously finished and flag is YELLOW",
        race.isLanePower(0));
  }

  @Test
  public void testUpdatePowerDuringRacingState_AllowFinishModes() {
    race.changeState(new Racing());
    race.addRaceTime(100.0f);

    // During Racing before anyone finishes -> ON
    when(race.getRaceModel().getHeatScoring().getAllowFinish())
        .thenReturn(HeatScoring.AllowFinish.None);
    hardwareManager.updatePower();
    assertTrue("Main power should be ON during Racing before finish", race.isMainPower());

    // When timed race reaches 0 with AllowFinish.SingleLap -> ON
    race.resetRaceTime();
    when(race.getRaceModel().getHeatScoring().getAllowFinish())
        .thenReturn(HeatScoring.AllowFinish.SingleLap);
    hardwareManager.updatePower();
    assertTrue(
        "Main power should stay ON when time expires in Racing with SingleLap", race.isMainPower());

    // When timed race reaches 0 with AllowFinish.None -> OFF
    when(race.getRaceModel().getHeatScoring().getAllowFinish())
        .thenReturn(HeatScoring.AllowFinish.None);
    hardwareManager.updatePower();
    assertFalse(
        "Main power should turn OFF when time expires in Racing with AllowFinish.None",
        race.isMainPower());
  }

  private com.antigravity.race.Race createHotStartRace(ProtocolDelegate protocols) {
    Race hotRaceModel =
        new Race.Builder()
            .withName("Hot Start Race")
            .withTrackEntityId("track1")
            .withHotStart(true)
            .withStartAtCurrent(true)
            .withEntityId("race_hot")
            .withId("race_hot_id")
            .build();

    com.antigravity.race.Race hotRace =
        new com.antigravity.race.Race.Builder()
            .model(hotRaceModel)
            .drivers(race.getDrivers())
            .track(race.getTrack())
            .isDemoMode(false)
            .build();

    when(protocols.isHealthy()).thenReturn(true);
    when(protocols.open()).thenReturn(true);
    hotRace.injectProtocols(protocols);
    hotRace.init();

    Heat heat1 = hotRace.getHeats().get(0);
    heat1.setStarted(true);

    List<DriverHeatData> heat2Drivers = new ArrayList<>();
    heat2Drivers.add(new DriverHeatData(race.getDrivers().get(0)));
    Heat heat2 = new Heat(2, heat2Drivers, hotRace.getRaceModel().getHeatScoring(), false);
    hotRace.getHeats().add(heat2);
    hotRace.setCurrentHeat(heat2);

    Starting testStarting =
        new Starting() {
          @Override
          public void enter(com.antigravity.race.Race race) {}

          @Override
          public void exit(com.antigravity.race.Race race) {}
        };
    hotRace.changeState(testStarting);
    createdRaces.add(hotRace);
    return hotRace;
  }

  @Test
  public void testHotStartPowerControlsWithoutPerLaneRelays() {
    ProtocolDelegate hotProtocols = mock(ProtocolDelegate.class);
    when(hotProtocols.hasPerLaneRelays()).thenReturn(false);

    com.antigravity.race.Race hotRace = createHotStartRace(hotProtocols);
    RaceHardwareManager hotManager = hotRace.getHardwareManager();

    hotManager.updatePower();
    assertFalse(
        "Main power should be OFF if cold lanes exist and no per-lane relays",
        hotRace.isMainPower());
  }

  @Test
  public void testHotStartPowerControlsWithPerLaneRelays() {
    ProtocolDelegate hotProtocols = mock(ProtocolDelegate.class);
    when(hotProtocols.hasPerLaneRelays()).thenReturn(true);

    com.antigravity.race.Race hotRace = createHotStartRace(hotProtocols);
    RaceHardwareManager hotManager = hotRace.getHardwareManager();

    hotManager.updatePower();
    assertTrue("Main power should be ON when per-lane relays are available", hotRace.isMainPower());
    assertFalse("Cold lane power should be OFF", hotRace.isLanePower(0));
  }

  @Test
  public void testHotStartPowerControlsWhenNotStarting() {
    ProtocolDelegate hotProtocols = mock(ProtocolDelegate.class);
    when(hotProtocols.hasPerLaneRelays()).thenReturn(true);

    com.antigravity.race.Race hotRace = createHotStartRace(hotProtocols);
    hotRace.changeState(new com.antigravity.race.states.NotStarted());
    RaceHardwareManager hotManager = hotRace.getHardwareManager();

    hotManager.updatePower();
    assertFalse(
        "Main power should be OFF during NotStarted even with hot start enabled",
        hotRace.isMainPower());
  }

  @Test
  public void testHotStartPowerControlsWhenAlreadyRaced() {
    ProtocolDelegate hotProtocols = mock(ProtocolDelegate.class);
    when(hotProtocols.hasPerLaneRelays()).thenReturn(true);

    com.antigravity.race.Race hotRace = createHotStartRace(hotProtocols);
    hotRace.setHasRacedInCurrentHeat(true);
    RaceHardwareManager hotManager = hotRace.getHardwareManager();

    hotManager.updatePower();
    assertFalse(
        "Main power should be OFF if hasRacedInCurrentHeat is true (restart)",
        hotRace.isMainPower());
  }

  @Test
  public void testInitializeHardwareState() {
    hardwareManager.initializeHardwareState();
    verify(mockProtocols).initializeHardwareState();
    verify(mockProtocols, org.mockito.Mockito.never())
        .setFuelLevel(
            org.mockito.ArgumentMatchers.anyInt(),
            org.mockito.ArgumentMatchers.anyDouble(),
            org.mockito.ArgumentMatchers.anyDouble());
  }

  @Test
  public void testInitializeHardwareState_FuelOnlySentForHeatLanesWhenEnabled() {
    com.antigravity.models.AnalogFuelOptions fuelOpts =
        new com.antigravity.models.AnalogFuelOptions(
            true,
            false,
            null,
            com.antigravity.models.FuelOptions.OutOfFuelAction.DO_NOT_COUNT_LAPS,
            100.0,
            com.antigravity.models.FuelOptions.FuelUsageType.LINEAR,
            100.0,
            10.0,
            2.0,
            3.0,
            5.0,
            9.0,
            3.0,
            1.0,
            1.0,
            java.util.Collections.emptyList());

    List<Lane> twoLanes = new ArrayList<>();
    twoLanes.add(new Lane("red", "black", 100));
    twoLanes.add(new Lane("blue", "white", 101));
    Track twoLaneTrack =
        new Track.Builder()
            .name("2-Lane Track")
            .lanes(twoLanes)
            .entityId("track_2")
            .id("track_2_id")
            .build();

    Race fuelModel =
        new Race.Builder()
            .from(race.getRaceModel())
            .withTrackEntityId("track_2")
            .withFuelOptions(fuelOpts)
            .build();

    List<RaceParticipant> fourDrivers = new ArrayList<>();
    for (int i = 0; i < 4; i++) {
      RaceParticipant rp =
          new RaceParticipant(
              new Driver("Driver " + i, "D" + i, "d_" + i, "d_" + i + "_id"), "p_" + i);
      rp.setFuelLevel(50.0 + i * 10.0);
      fourDrivers.add(rp);
    }

    com.antigravity.race.Race fuelRace =
        new com.antigravity.race.Race.Builder()
            .model(fuelModel)
            .drivers(fourDrivers)
            .track(twoLaneTrack)
            .skipHardwareInterface(true)
            .build();
    createdRaces.add(fuelRace);

    ProtocolDelegate fuelProtocols = mock(ProtocolDelegate.class);
    fuelRace.injectProtocols(fuelProtocols);
    fuelRace.getHardwareManager().initializeHardwareState();

    verify(fuelProtocols, org.mockito.Mockito.times(1))
        .setFuelLevel(
            org.mockito.ArgumentMatchers.eq(0),
            org.mockito.ArgumentMatchers.anyDouble(),
            org.mockito.ArgumentMatchers.eq(100.0));
    verify(fuelProtocols, org.mockito.Mockito.times(1))
        .setFuelLevel(
            org.mockito.ArgumentMatchers.eq(1),
            org.mockito.ArgumentMatchers.anyDouble(),
            org.mockito.ArgumentMatchers.eq(100.0));
    verify(fuelProtocols, org.mockito.Mockito.never())
        .setFuelLevel(
            org.mockito.ArgumentMatchers.eq(2),
            org.mockito.ArgumentMatchers.anyDouble(),
            org.mockito.ArgumentMatchers.anyDouble());
    verify(fuelProtocols, org.mockito.Mockito.never())
        .setFuelLevel(
            org.mockito.ArgumentMatchers.eq(3),
            org.mockito.ArgumentMatchers.anyDouble(),
            org.mockito.ArgumentMatchers.anyDouble());
  }

  @Test(expected = IllegalArgumentException.class)
  public void testCreateProtocolsRealModeWithoutConfigsThrowsException() {
    Track emptyTrack =
        new Track.Builder()
            .name("Empty Track")
            .lanes(Collections.emptyList())
            .arduinoConfigs(Collections.emptyList())
            .phidgetConfigs(Collections.emptyList())
            .trackmateConfigs(Collections.emptyList())
            .bartConfigs(Collections.emptyList())
            .entityId("empty_track")
            .id("empty_track_id")
            .build();

    com.antigravity.race.Race emptyRace =
        new com.antigravity.race.Race.Builder()
            .model(race.getRaceModel())
            .drivers(race.getDrivers())
            .track(emptyTrack)
            .isDemoMode(false)
            .build();

    RaceHardwareManager manager = new RaceHardwareManager(emptyRace);
    manager.createProtocols(false, DemoConfig.getDefaultInstance());
  }

  @Test
  public void testDelegationMethods() {
    when(mockProtocols.open()).thenReturn(true);
    when(mockProtocols.hasMainRelay()).thenReturn(true);
    when(mockProtocols.hasPerLaneRelays()).thenReturn(false);

    assertTrue(hardwareManager.open());
    assertTrue(hardwareManager.hasMainRelay());
    assertFalse(hardwareManager.hasPerLaneRelays());

    hardwareManager.forceMainPowerSync();
    verify(mockProtocols).setMainPower(race.isMainPower());

    hardwareManager.close();
    verify(mockProtocols).close();
  }

  @Test
  public void testManualControlsDelegation() {
    when(mockProtocols.canManualStart()).thenReturn(true);
    when(mockProtocols.canManualPause()).thenReturn(false);
    when(mockProtocols.canManualRestart()).thenReturn(true);

    assertTrue(hardwareManager.canManualStart());
    assertFalse(hardwareManager.canManualPause());
    assertTrue(hardwareManager.canManualRestart());

    when(mockProtocols.canManualStart()).thenReturn(false);
    assertFalse(hardwareManager.canManualStart());
  }

  private com.antigravity.race.Race createRaceWithRealPowerManager(
      IProtocol mockProtocol,
      boolean hasMainRelay,
      boolean hasPerLaneRelays,
      boolean isHotStart,
      double autoStartWarmupTime,
      double autoAdvanceWarmupTime) {
    when(mockProtocol.getNumLanes()).thenReturn(2);
    when(mockProtocol.hasMainRelay()).thenReturn(hasMainRelay);
    when(mockProtocol.hasPerLaneRelays()).thenReturn(hasPerLaneRelays);
    when(mockProtocol.open()).thenReturn(true);
    when(mockProtocol.isHealthy()).thenReturn(true);

    List<Lane> twoLanes = new ArrayList<>();
    twoLanes.add(new Lane("red", "black", 100));
    twoLanes.add(new Lane("blue", "white", 101));
    Track twoLaneTrack =
        new Track.Builder()
            .name("2-Lane Track")
            .lanes(twoLanes)
            .entityId("track_pw")
            .id("track_pw_id")
            .build();

    Race model =
        new Race.Builder()
            .from(race.getRaceModel())
            .withTrackEntityId("track_pw")
            .withHotStart(isHotStart)
            .withAutoStartTime(10.0)
            .withAutoStartWarmupTime(autoStartWarmupTime)
            .withAutoAdvanceTime(10.0)
            .withAutoAdvanceWarmupTime(autoAdvanceWarmupTime)
            .build();

    List<RaceParticipant> twoDrivers = new ArrayList<>();
    twoDrivers.add(new RaceParticipant(new Driver("Driver 1", "D1", "d_1", "d_1_id"), "p_1"));
    twoDrivers.add(new RaceParticipant(new Driver("Driver 2", "D2", "d_2", "d_2_id"), "p_2"));

    com.antigravity.race.Race testRace =
        new com.antigravity.race.Race.Builder()
            .model(model)
            .drivers(twoDrivers)
            .track(twoLaneTrack)
            .skipHardwareInterface(true)
            .build();

    ProtocolDelegate realDelegate = new ProtocolDelegate(Collections.singletonList(mockProtocol));
    testRace.injectProtocols(realDelegate);
    testRace.init();
    createdRaces.add(testRace);
    return testRace;
  }

  @Test
  public void testHotStart_AfterInitializeHardwareState_KeepsPerLanePowerOnInStartingAndRacing() {
    IProtocol mockProtocol = mock(IProtocol.class);
    com.antigravity.race.Race testRace =
        createRaceWithRealPowerManager(mockProtocol, false, true, true, 10.0, 10.0);

    // Warmup in NotStarted should have enabled both lane relays
    assertTrue("Main power should be ON during warmup", testRace.isMainPower());
    assertTrue("Lane 0 power should be ON during warmup", testRace.isLanePower(0));
    assertTrue("Lane 1 power should be ON during warmup", testRace.isLanePower(1));
    verify(mockProtocol, atLeastOnce()).setLanePower(true, 0);
    verify(mockProtocol, atLeastOnce()).setLanePower(true, 1);

    reset(mockProtocol);
    when(mockProtocol.getNumLanes()).thenReturn(2);
    when(mockProtocol.hasMainRelay()).thenReturn(false);
    when(mockProtocol.hasPerLaneRelays()).thenReturn(true);

    // Transition NotStarted -> Starting (hot start, warmup ends)
    testRace.changeState(
        new Starting() {
          @Override
          public void enter(com.antigravity.race.Race r) {
            r.broadcastFlag(getFlagType(r));
          }

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });

    assertTrue("Main power must stay ON during hot start Starting", testRace.isMainPower());
    assertTrue("Lane 0 power must stay ON during hot start Starting", testRace.isLanePower(0));
    assertTrue("Lane 1 power must stay ON during hot start Starting", testRace.isLanePower(1));
    verify(mockProtocol, never()).setLanePower(false, 0);
    verify(mockProtocol, never()).setLanePower(false, 1);

    // Transition Starting -> Racing (green flag)
    testRace.changeState(
        new Racing() {
          @Override
          public void enter(com.antigravity.race.Race r) {
            r.addRaceTime(100.0f);
            r.broadcastFlag(getFlagType(r));
          }

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });

    assertTrue("Main power must stay ON during Racing", testRace.isMainPower());
    assertTrue("Lane 0 power must stay ON during Racing", testRace.isLanePower(0));
    assertTrue("Lane 1 power must stay ON during Racing", testRace.isLanePower(1));
    verify(mockProtocol, never()).setLanePower(false, 0);
    verify(mockProtocol, never()).setLanePower(false, 1);
  }

  @Test
  public void testHotStart_InterHeatTransitionAfterHeatOverWarmup_KeepsMainAndLanePowerOn() {
    IProtocol mockProtocol = mock(IProtocol.class);
    com.antigravity.race.Race testRace =
        createRaceWithRealPowerManager(mockProtocol, true, true, true, 10.0, 10.0);

    // Simulate HeatOver with active warmup (power ON before advancing to next heat)
    testRace.changeState(
        new HeatOver() {
          @Override
          public void enter(com.antigravity.race.Race r) {}

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });
    testRace.setAutoAdvanceFired(false);
    testRace.setAutoAdvanceRemaining(5.0);
    testRace.updatePower();
    assertTrue("HeatOver warmup should have main power ON", testRace.isMainPower());

    // Advance to next heat (NotStarted.enter calls initializeHardwareState)
    testRace.setAutoStartFired(false);
    testRace.changeState(
        new NotStarted() {
          @Override
          public void enter(com.antigravity.race.Race r) {
            r.setHasRacedInCurrentHeat(false);
            r.prepareHeat();
            r.setAutoStartRemaining(10.0);
            r.initializeHardwareState();
            r.broadcastFlag(getFlagType(r));
          }

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });

    reset(mockProtocol);
    when(mockProtocol.getNumLanes()).thenReturn(2);
    when(mockProtocol.hasMainRelay()).thenReturn(true);
    when(mockProtocol.hasPerLaneRelays()).thenReturn(true);

    // Transition NotStarted -> Starting (hot start)
    testRace.changeState(
        new Starting() {
          @Override
          public void enter(com.antigravity.race.Race r) {
            r.broadcastFlag(getFlagType(r));
          }

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });

    assertTrue("Main power must stay ON in Starting", testRace.isMainPower());
    verify(mockProtocol, never()).setMainPower(false);
    verify(mockProtocol, never()).setLanePower(eq(false), anyInt());

    // Transition Starting -> Racing
    testRace.changeState(
        new Racing() {
          @Override
          public void enter(com.antigravity.race.Race r) {
            r.addRaceTime(100.0f);
            r.broadcastFlag(getFlagType(r));
          }

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });

    assertTrue("Main power must stay ON in Racing", testRace.isMainPower());
    verify(mockProtocol, never()).setMainPower(false);
    verify(mockProtocol, never()).setLanePower(eq(false), anyInt());
  }

  @Test
  public void testInitializeHardwareState_WithoutWarmupAfterWarmup_TurnsRelaysOff() {
    IProtocol mockProtocol = mock(IProtocol.class);
    com.antigravity.race.Race testRace =
        createRaceWithRealPowerManager(mockProtocol, true, true, true, 0.0, 10.0);

    // Simulate HeatOver warmup leaving Race.mainPower=true
    testRace.changeState(
        new HeatOver() {
          @Override
          public void enter(com.antigravity.race.Race r) {}

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });
    testRace.setAutoAdvanceFired(false);
    testRace.setAutoAdvanceRemaining(5.0);
    testRace.updatePower();
    assertTrue(testRace.isMainPower());

    reset(mockProtocol);
    when(mockProtocol.getNumLanes()).thenReturn(2);
    when(mockProtocol.hasMainRelay()).thenReturn(true);
    when(mockProtocol.hasPerLaneRelays()).thenReturn(true);

    // Next heat NotStarted with autoStartWarmupTime=0.0 -> initializeHardwareState must turn OFF
    testRace.changeState(
        new NotStarted() {
          @Override
          public void enter(com.antigravity.race.Race r) {
            r.setHasRacedInCurrentHeat(false);
            r.prepareHeat();
            r.setAutoStartRemaining(0.0);
            r.initializeHardwareState();
          }

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });

    assertFalse("Main power should be OFF when NotStarted has no warmup", testRace.isMainPower());
    assertFalse(
        "Lane 0 power should be OFF when NotStarted has no warmup", testRace.isLanePower(0));
    assertFalse(
        "Lane 1 power should be OFF when NotStarted has no warmup", testRace.isLanePower(1));
    verify(mockProtocol, atLeastOnce()).setMainPower(false);
    verify(mockProtocol, atLeastOnce()).setLanePower(false, 0);
    verify(mockProtocol, atLeastOnce()).setLanePower(false, 1);
    verify(mockProtocol, never()).setMainPower(true);
    verify(mockProtocol, never()).setLanePower(eq(true), anyInt());
  }

  @Test
  public void testUpdatePower_InfiniteTimedRaceAtZeroTimeStaysOn() {
    Race infiniteTimedModel =
        new Race.Builder()
            .from(race.getRaceModel())
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    0,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .build();
    race.setRaceModel(infiniteTimedModel);

    // At initial start of an infinite timed race, raceTime is 0.0; power must turn ON.
    race.changeState(new Racing());
    assertEquals(0.0f, race.getRaceTime(), 0.001f);
    assertTrue("Main power must be ON at start of infinite timed race", race.isMainPower());
    assertTrue("Lane 0 power must be ON at start of infinite timed race", race.isLanePower(0));
  }

  @Test
  public void testTrackmatePracticeRace_PowerTransitionsAndSubsequentRaceInit() {
    com.antigravity.protocols.trackmate.TrackmateConfig tmConfig =
        new com.antigravity.protocols.trackmate.TrackmateConfig();
    tmConfig.commPort = "COM1";
    tmConfig.numLanes = 2;
    tmConfig.hasPerLaneRelays = false;
    tmConfig.normallyClosedRelays = true;

    class RecordingSerial implements com.antigravity.protocols.interfaces.ISerialConnection {
      boolean open = false;
      final List<String> written = new ArrayList<>();

      @Override
      public void connect(String target) {}

      @Override
      public void connect(String portName, int baudRate) {
        open = true;
      }

      @Override
      public void connect(String portName, int baudRate, boolean setDtrRts) {
        open = true;
      }

      @Override
      public void disconnect() {
        open = false;
      }

      @Override
      public void writeData(byte[] data) {
        written.add(new String(data, java.nio.charset.StandardCharsets.US_ASCII));
      }

      @Override
      public void writeData(String data) {
        written.add(data);
      }

      @Override
      public void addListener(com.fazecast.jSerialComm.SerialPortDataListener listener) {}

      @Override
      public void addDataListener(
          com.antigravity.protocols.interfaces.ConnectionDataListener listener) {}

      @Override
      public boolean isOpen() {
        return open;
      }
    }

    RecordingSerial serial1 = new RecordingSerial();
    com.antigravity.mocks.MockScheduler scheduler1 = new com.antigravity.mocks.MockScheduler();
    com.antigravity.protocols.trackmate.TrackmateProtocol tm1 =
        new com.antigravity.protocols.trackmate.TrackmateProtocol(
            tmConfig, 2, serial1, scheduler1) {};

    List<Lane> twoLanes = new ArrayList<>();
    twoLanes.add(new Lane("red", "black", 100));
    twoLanes.add(new Lane("blue", "white", 101));
    Track tmTrack =
        new Track.Builder()
            .name("TM Track")
            .lanes(twoLanes)
            .trackmateConfigs(Collections.singletonList(tmConfig))
            .entityId("track_tm")
            .id("track_tm_id")
            .build();

    Race practiceModel =
        new Race.Builder()
            .withName("Practice")
            .withTrackEntityId("track_tm")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    0,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .withOverallScoring(new OverallScoring())
            .withPractice(true)
            .withEntityId("practice_1")
            .withId("practice_1_id")
            .build();

    List<RaceParticipant> twoDrivers = new ArrayList<>();
    twoDrivers.add(new RaceParticipant(new Driver("Driver 1", "D1", "d_1", "d_1_id"), "p_1"));
    twoDrivers.add(new RaceParticipant(new Driver("Driver 2", "D2", "d_2", "d_2_id"), "p_2"));

    com.antigravity.race.Race practiceRace =
        new com.antigravity.race.Race.Builder()
            .model(practiceModel)
            .drivers(twoDrivers)
            .track(tmTrack)
            .skipHardwareInterface(true)
            .build();
    practiceRace.injectProtocols(new ProtocolDelegate(Collections.singletonList(tm1)));
    createdRaces.add(practiceRace);

    // 1. Practice init -> NotStarted must send OFF ('E\n') to Trackmate relay
    practiceRace.init();
    assertFalse("Main power must be OFF before practice starts", practiceRace.isMainPower());
    assertTrue("Expected OFF command 'E\\n' on init", serial1.written.contains("E\n"));

    // 2. Practice enters Racing -> must send ON ('R\n') to Trackmate relay
    serial1.written.clear();
    practiceRace.changeState(new Racing());
    assertTrue("Main power must be ON when practice starts", practiceRace.isMainPower());
    assertEquals(Collections.singletonList("R\n"), serial1.written);

    // 3. Pause practice -> must cut relay power ('E\n'), then cancel out -> restoreTrackPower
    // ('R\n')
    serial1.written.clear();
    practiceRace.pauseRace();
    assertFalse("Main power must be OFF when practice is paused", practiceRace.isMainPower());
    assertEquals(Collections.singletonList("E\n"), serial1.written);

    serial1.written.clear();
    practiceRace.restoreTrackPower();
    practiceRace.stop();
    assertEquals(Collections.singletonList("R\n"), serial1.written);
    assertFalse(serial1.isOpen());

    // 4. Starting a subsequent race must still turn relay OFF ('E\n') before race starts
    RecordingSerial serial2 = new RecordingSerial();
    com.antigravity.mocks.MockScheduler scheduler2 = new com.antigravity.mocks.MockScheduler();
    com.antigravity.protocols.trackmate.TrackmateProtocol tm2 =
        new com.antigravity.protocols.trackmate.TrackmateProtocol(
            tmConfig, 2, serial2, scheduler2) {};
    Race standardModel =
        new Race.Builder()
            .from(practiceModel)
            .withName("Standard Race")
            .withPractice(false)
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Lap,
                    10,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .withEntityId("race_2")
            .withId("race_2_id")
            .build();
    com.antigravity.race.Race nextRace =
        new com.antigravity.race.Race.Builder()
            .model(standardModel)
            .drivers(twoDrivers)
            .track(tmTrack)
            .skipHardwareInterface(true)
            .build();
    nextRace.injectProtocols(new ProtocolDelegate(Collections.singletonList(tm2)));
    createdRaces.add(nextRace);

    nextRace.init();
    assertFalse("Main power must be OFF before subsequent race starts", nextRace.isMainPower());
    assertTrue(
        "Expected OFF command 'E\\n' on subsequent race init", serial2.written.contains("E\n"));
  }

  @Test
  public void testRaceOverCooldown_KeepsMainAndLanePowerOnThenTurnsOffWhenExpired() {
    IProtocol mockProtocol = mock(IProtocol.class);
    com.antigravity.race.Race testRace =
        createRaceWithRealPowerManager(mockProtocol, true, true, false, 0.0, 5.0);

    testRace.changeState(
        new RaceOver() {
          @Override
          public void enter(com.antigravity.race.Race r) {}

          @Override
          public void exit(com.antigravity.race.Race r) {}
        });
    testRace.setAutoAdvanceFired(false);
    testRace.setAutoAdvanceRemaining(4.0);
    testRace.updatePower();

    assertTrue("RaceOver cooldown should be active", testRace.isPowerWarmupActive());
    assertTrue("RaceOver cooldown should keep main power ON", testRace.isMainPower());
    assertTrue("RaceOver cooldown should keep lane 0 power ON", testRace.isLanePower(0));
    assertTrue("RaceOver cooldown should keep lane 1 power ON", testRace.isLanePower(1));

    testRace.setAutoAdvanceRemaining(0.0);
    testRace.setAutoAdvanceFired(true);
    testRace.updatePower();

    assertFalse(
        "RaceOver cooldown should be inactive after expiry", testRace.isPowerWarmupActive());
    assertFalse("Main power must turn OFF after cooldown expires", testRace.isMainPower());
    assertFalse("Lane 0 power must turn OFF after cooldown expires", testRace.isLanePower(0));
    assertFalse("Lane 1 power must turn OFF after cooldown expires", testRace.isLanePower(1));
  }
}
