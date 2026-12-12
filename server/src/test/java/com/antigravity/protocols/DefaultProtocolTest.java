package com.antigravity.protocols;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.mocks.MockScheduler;
import com.antigravity.proto.InterfaceEvent;
import com.antigravity.proto.InterfaceStatus;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import java.util.concurrent.ScheduledExecutorService;
import org.junit.Before;
import org.junit.Test;

public class DefaultProtocolTest {

  private TestDefaultProtocol protocol;
  private MockScheduler scheduler;
  private TestListener listener;

  private static class TestDefaultProtocol extends DefaultProtocol {
    boolean connected = false;
    long mockedTime = 10000;
    MockScheduler mockScheduler;

    public TestDefaultProtocol(MockScheduler scheduler) {
      super(2);
      this.mockScheduler = scheduler;
      this.openTimeMs = mockedTime;
    }

    @Override
    protected boolean isConnected() {
      return connected;
    }

    @Override
    public boolean open() {
      this.openTimeMs = now();
      startStatusScheduler();
      return true;
    }

    @Override
    public void close() {
      super.close();
    }

    @Override
    protected ScheduledExecutorService createScheduler() {
      if (mockScheduler.isShutdown()) {
        mockScheduler.reset();
      }
      return mockScheduler;
    }

    @Override
    protected long now() {
      return mockedTime;
    }

    public void advanceTime(long millis) {
      mockedTime += millis;
    }

    public void simulateHeartbeat() {
      lastHeartbeatTimeMs = now();
    }

    public boolean customRequiresHeartbeat = true;

    @Override
    protected boolean requiresHeartbeat() {
      return customRequiresHeartbeat;
    }

    @Override
    protected double getHardwareDebounceUs() {
      return 0;
    }

    @Override
    public boolean hasPitInConfigured(int laneIndex) {
      return false;
    }

    @Override
    protected boolean isNormallyClosedLaneSensors() {
      return false;
    }

    @Override
    protected boolean isNormallyClosedRelays() {
      return false;
    }

    @Override
    protected com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior
        getLapPinPitBehavior() {
      return com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior.NONE;
    }

    @Override
    protected boolean useLapsForSegments() {
      return false;
    }

    @Override
    public boolean hasDigitalFuel() {
      return false;
    }

    @Override
    public boolean hasMainRelay() {
      return false;
    }

    @Override
    public void setMainPower(boolean isOn) {}

    @Override
    public void setLanePower(boolean isOn, int laneIndex) {}

    @Override
    public boolean hasPerLaneRelays() {
      return false;
    }
  }

  private static class TestListener implements ProtocolListener {
    InterfaceStatus lastStatus = InterfaceStatus.DISCONNECTED;
    int lastInterfaceIndex = -1;
    InterfaceEvent lastInterfaceEvent;

    int lapCount = 0;
    int lastLapLane = -1;
    double lastLapTime = -1;
    int segmentCount = 0;
    int lastSegmentLane = -1;
    double lastSegmentTime = -1;

    @Override
    public void onLap(int lane, double lapTime, int interfaceId, int interfaceIndex) {
      lapCount++;
      lastLapLane = lane;
      lastLapTime = lapTime;
    }

    @Override
    public void onSegment(int lane, double segmentTime, int interfaceId, int interfaceIndex) {
      segmentCount++;
      lastSegmentLane = lane;
      lastSegmentTime = segmentTime;
    }

    int callButtonCount = 0;
    int lastCallButtonLane = -99;
    int lastCallButtonInterfaceIndex = -1;

    @Override
    public void onCallbutton(int lane, int interfaceIndex) {
      callButtonCount++;
      lastCallButtonLane = lane;
      lastCallButtonInterfaceIndex = interfaceIndex;
    }

    @Override
    public void onInterfaceStatus(InterfaceStatus status, int interfaceIndex) {
      lastStatus = status;
      lastInterfaceIndex = interfaceIndex;
    }

    @Override
    public void onCarData(CarData carData) {}

    @Override
    public void onInterfaceEvent(InterfaceEvent event) {
      lastInterfaceEvent = event;
    }
  }

  @Before
  public void setUp() {
    scheduler = new MockScheduler();
    protocol = new TestDefaultProtocol(scheduler);
    listener = new TestListener();
    protocol.setListener(listener);
    protocol.setInterfaceIndex(5);
  }

  @Test
  public void testStatusDisconnected_NotConnected() {
    protocol.connected = false;
    protocol.open();
    scheduler.tick();
    assertEquals(InterfaceStatus.DISCONNECTED, listener.lastStatus);
    assertEquals(5, listener.lastInterfaceIndex);
  }

  @Test
  public void testStatusNoData_ConnectedButNoHeartbeat() {
    protocol.connected = true;
    protocol.open();
    scheduler.tick();
    assertEquals(InterfaceStatus.NO_DATA, listener.lastStatus);
  }

  @Test
  public void testStatusConnected_AfterHeartbeat() {
    protocol.connected = true;
    protocol.open();
    scheduler.tick();
    assertEquals(InterfaceStatus.NO_DATA, listener.lastStatus);

    protocol.simulateHeartbeat();
    scheduler.tick();
    assertEquals(InterfaceStatus.CONNECTED, listener.lastStatus);
  }

  @Test
  public void testStatusDisconnected_Timeout() {
    protocol.connected = true;
    protocol.open();
    protocol.simulateHeartbeat();
    scheduler.tick();
    assertEquals(InterfaceStatus.CONNECTED, listener.lastStatus);

    protocol.advanceTime(2500); // Under 5000ms limit, still connected
    scheduler.tick();
    assertEquals(InterfaceStatus.CONNECTED, listener.lastStatus);

    protocol.advanceTime(3000); // Total 5500ms: exceeds 5000ms heartbeat limit
    scheduler.tick();
    assertEquals(InterfaceStatus.DISCONNECTED, listener.lastStatus);
  }

  @Test
  public void testIsHealthy() {
    protocol.connected = true;
    assertFalse("Initially unhealthy", protocol.isHealthy());
    protocol.simulateHeartbeat();
    assertTrue("Healthy after heartbeat", protocol.isHealthy());
    protocol.advanceTime(2500);
    assertTrue("Still healthy at 2500ms with 5000ms timeout", protocol.isHealthy());
    protocol.advanceTime(3000); // Total 5500ms
    assertFalse("Unhealthy after timeout", protocol.isHealthy());

    protocol.simulateHeartbeat();
    assertTrue("Healthy again after heartbeat", protocol.isHealthy());
    protocol.connected = false;
    assertFalse("Unhealthy if disconnected despite recent heartbeat", protocol.isHealthy());
  }

  @Test
  public void testIsHealthyWhenHeartbeatNotRequired() {
    protocol.customRequiresHeartbeat = false;
    protocol.connected = true;
    assertTrue("Healthy when connected and heartbeat not required", protocol.isHealthy());
    protocol.advanceTime(10000);
    assertTrue("Still healthy after timeout when heartbeat not required", protocol.isHealthy());
    protocol.connected = false;
    assertFalse("Unhealthy when disconnected even if heartbeat not required", protocol.isHealthy());
  }

  @Test
  public void testPinStateCache() {
    protocol.pinStateCache.put(10, true);
    assertEquals(1, protocol.pinStateCache.size());
    protocol.pinStateCache.clear();
    assertEquals(0, protocol.pinStateCache.size());
  }

  @Test
  public void testInterfaceIndexReporting() {
    protocol.setInterfaceIndex(7);
    assertEquals("Internal index should be 7", 7, protocol.getInterfaceIndex());

    protocol.connected = true;
    protocol.open();
    protocol.simulateHeartbeat();

    scheduler.tick();
    assertEquals("Status should have correct index", 7, listener.lastInterfaceIndex);
  }

  @Test
  public void testHandleHeartbeat_ResetMismatchHandling() {
    // 1. Initial State: PC expects reset (hwReset = 1)
    protocol.startTimer();
    assertEquals(1, protocol.hwReset);

    // 2. Receive heartbeat with isReset = 0 (in-flight before reset confirmation)
    // It should discard the time, but KEEP hwReset = 1
    protocol.handleHeartbeat(1000000, (byte) 0);
    assertEquals(1, protocol.hwReset);
    assertEquals(0.0, protocol.hwLapTime[0].time(), 0.001);

    // 3. Receive heartbeat with isReset = 1 (reset confirmation)
    // It should match, set hwReset = 0, and accumulate the time (1.5s)
    protocol.handleHeartbeat(1500000, (byte) 1);
    assertEquals(0, protocol.hwReset);
    assertEquals(1.5, protocol.hwLapTime[0].time(), 0.001);

    // 4. Receive regular heartbeat with isReset = 0
    // It should match (both false), set hwReset = 0, and accumulate time (2.0s)
    protocol.handleHeartbeat(2000000, (byte) 0);
    assertEquals(0, protocol.hwReset);
    assertEquals(2.0, protocol.hwLapTime[0].time(), 0.001);
  }

  @Test
  public void testAddHardwareTimeDeltaNanos() {
    protocol.startTimer();
    long startNanos = protocol.lastLapTimeNanos[0];
    assertTrue("Start nanos should be > 0", startNanos > 0);
    assertEquals(0.0, protocol.hwLapTime[0].time(), 0.001);

    // Simulate 1 second passing (1,000,000,000 nanos)
    long oneSecondNanos = 1_000_000_000L;
    protocol.addHardwareTimeDeltaNanos(0, startNanos + oneSecondNanos);

    // Time is stored internally in microseconds, so 1 second = 1,000,000 us.
    // The time() method returns seconds, so we expect 1.0
    assertEquals(1.0, protocol.hwLapTime[0].time(), 0.001);
    assertEquals(1.0, protocol.hwSegmentTime[0].time(), 0.001);
    assertEquals(startNanos + oneSecondNanos, protocol.lastLapTimeNanos[0]);
    assertEquals(startNanos + oneSecondNanos, protocol.lastSegmentTimeNanos[0]);

    // Simulate another 0.5 seconds passing (500,000,000 nanos)
    long halfSecondNanos = 500_000_000L;
    protocol.addHardwareTimeDeltaNanos(0, startNanos + oneSecondNanos + halfSecondNanos);

    // Because we consumed the 1.0 second earlier, the hwLapTime only contains the new 0.5 seconds
    assertEquals(0.5, protocol.hwLapTime[0].time(), 0.001);
    assertEquals(0.5, protocol.hwSegmentTime[0].time(), 0.001);
  }

  @Test
  public void testStatusSchedulerIncludesDetectedChannels() {
    protocol.connected = true;
    protocol.simulateHeartbeat();
    protocol.detectedChannels = 4;
    protocol.open();

    scheduler.tick();

    assertEquals(InterfaceStatus.CONNECTED, listener.lastStatus);
    assertTrue(
        "InterfaceEvent with status should have been broadcast",
        listener.lastInterfaceEvent != null && listener.lastInterfaceEvent.hasStatus());
    assertEquals(4, listener.lastInterfaceEvent.getStatus().getDetectedChannels());
  }

  @Test
  public void testDefaultCreateSchedulerDaemonThread() throws Exception {
    DefaultProtocol realProtocol =
        new DefaultProtocol(2) {
          @Override
          protected boolean isNormallyClosedRelays() {
            return false;
          }

          @Override
          protected com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior
              getLapPinPitBehavior() {
            return com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior.NONE;
          }

          @Override
          protected boolean useLapsForSegments() {
            return false;
          }

          @Override
          protected double getHardwareDebounceUs() {
            return 0;
          }

          @Override
          public boolean hasPitInConfigured(int laneIndex) {
            return false;
          }

          @Override
          protected boolean isNormallyClosedLaneSensors() {
            return false;
          }

          @Override
          protected boolean isConnected() {
            return false;
          }

          @Override
          public boolean open() {
            return true;
          }

          @Override
          public void close() {}
        };

    ScheduledExecutorService ses = realProtocol.createScheduler();
    try {
      java.util.concurrent.atomic.AtomicBoolean isDaemon =
          new java.util.concurrent.atomic.AtomicBoolean(false);
      ses.submit(() -> isDaemon.set(Thread.currentThread().isDaemon())).get();
      assertTrue("DefaultProtocol scheduler thread must be daemon", isDaemon.get());
    } finally {
      ses.shutdownNow();
    }
  }

  @Test
  public void testHandleCallButton_InitialPress_TriggersListener() {
    protocol.handleCallButton(-1, 1, 12);
    assertEquals(0, listener.callButtonCount);

    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);
    assertEquals(-1, listener.lastCallButtonLane);
    assertEquals(5, listener.lastCallButtonInterfaceIndex);
  }

  @Test
  public void testHandleCallButton_RapidBounce_IsDebounced() {
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // Bounce open 18ms later
    protocol.advanceTime(18);
    protocol.handleCallButton(-1, 1, 12);
    assertEquals(1, listener.callButtonCount);

    // Bounce closed 1ms later (within 1000ms debounce window)
    protocol.advanceTime(1);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // User releases switch 500ms later
    protocol.advanceTime(500);
    protocol.handleCallButton(-1, 1, 12);
    assertEquals(1, listener.callButtonCount);

    // Release bounce back to 0 within 1000ms debounce window is ignored
    protocol.advanceTime(5);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // Second rapid press 400ms later (total 924ms < 1000ms) is also debounced
    protocol.advanceTime(400);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);
  }

  @Test
  public void testHandleCallButton_PressAfterDebounceWindow_TriggersListener() {
    assertEquals(1000, protocol.getCallButtonDebounceMs());
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // At 999ms (just inside 1000ms window), transition is still debounced
    protocol.advanceTime(999);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // 1ms later (total 1000ms since initial trigger), transition triggers
    protocol.advanceTime(1);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(2, listener.callButtonCount);
  }

  @Test
  public void testHandleCallButton_IndependentInterfacesDebouncedSeparately() {
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(1, 1, 13);

    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // Different interface ID triggers immediately
    protocol.handleCallButton(1, 0, 13);
    assertEquals(2, listener.callButtonCount);
    assertEquals(1, listener.lastCallButtonLane);

    // Interface 12 bouncing 15ms later is debounced
    protocol.advanceTime(15);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(2, listener.callButtonCount);
  }

  @Test
  public void testHandleCallButton_CustomDebounceInterval() {
    protocol.setCallButtonDebounceMs(500);
    assertEquals(500, protocol.getCallButtonDebounceMs());

    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // 300ms later is now within the 500ms window
    protocol.advanceTime(300);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // Release switch
    protocol.handleCallButton(-1, 1, 12);
    // 250ms later (total 550ms since initial trigger) exceeds 500ms debounce
    protocol.advanceTime(250);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(2, listener.callButtonCount);
  }

  @Test
  public void testHandleCallButton_ZeroDebounceAllowsImmediateTriggers() {
    protocol.setCallButtonDebounceMs(0);
    assertEquals(0, protocol.getCallButtonDebounceMs());

    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(2, listener.callButtonCount);
  }

  @Test
  public void testInitializeHardwareState_PreservesCallButtonDebounceTimestamps() {
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    protocol.initializeHardwareState();

    // Release bounce within debounce window after initializeHardwareState() must still be ignored
    protocol.advanceTime(50);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    // Once the full 1000ms debounce window elapses, a new press triggers normally
    protocol.advanceTime(950);
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(2, listener.callButtonCount);
  }

  @Test
  public void testClose_ClearsCallButtonDebounceTimestamps() {
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(1, listener.callButtonCount);

    protocol.close();

    // After closing the protocol, a new press triggers without waiting for old debounce window
    protocol.handleCallButton(-1, 1, 12);
    protocol.handleCallButton(-1, 0, 12);
    assertEquals(2, listener.callButtonCount);
  }

  @Test
  public void testEvaluateAnalogLeds_StartingState_YellowFlagOff() {
    protocol.setRaceState(RaceState.STARTING, RaceFlag.RED, 5.0);
    assertFalse(protocol.isGreenFlagOn);
    assertFalse(protocol.isYellowFlagOn);
    assertTrue(protocol.isCountdownOn[4]);
  }

  @Test
  public void testEvaluateAnalogLeds_RestartCountdown_YellowFlagOff() {
    // When restarting from a pause, flag is YELLOW and state is STARTING countdown
    protocol.setRaceState(RaceState.STARTING, RaceFlag.YELLOW, 3.0);
    assertFalse(protocol.isGreenFlagOn);
    assertFalse(protocol.isYellowFlagOn);
  }

  @Test
  public void testEvaluateAnalogLeds_PausedState_YellowFlagOn() {
    protocol.setRaceState(RaceState.PAUSED, RaceFlag.YELLOW, 0.0);
    assertFalse(protocol.isGreenFlagOn);
    assertTrue(protocol.isYellowFlagOn);
    assertFalse(protocol.isCountdownOn[0]);
  }

  @Test
  public void testEvaluateAnalogLeds_PausedState_RedFlag_YellowFlagOff() {
    protocol.setRaceState(RaceState.PAUSED, RaceFlag.RED, 0.0);
    assertFalse(protocol.isGreenFlagOn);
    assertFalse(protocol.isYellowFlagOn);
    assertTrue(protocol.isCountdownOn[0]);
  }

  @Test
  public void testEvaluateAnalogLeds_RacingGreenFlag() {
    protocol.setRaceState(RaceState.RACING, RaceFlag.GREEN, 0.0);
    assertTrue(protocol.isGreenFlagOn);
    assertFalse(protocol.isYellowFlagOn);
  }

  @Test
  public void testEvaluateAnalogLeds_OtherStates_YellowFlagOff() {
    protocol.setRaceState(RaceState.HEAT_OVER, RaceFlag.RED, 0.0);
    assertFalse(protocol.isGreenFlagOn);
    assertFalse(protocol.isYellowFlagOn);

    protocol.setRaceState(RaceState.NOT_STARTED, RaceFlag.RED, 0.0);
    assertFalse(protocol.isGreenFlagOn);
    assertFalse(protocol.isYellowFlagOn);
  }

  @Test
  public void testHandleLapCounter_RapidBounce_LockedOutWithoutResettingHwTime() {
    protocol.startTimer();
    protocol.handleHeartbeat(0, (byte) 1);

    // First lap at 2.0s
    protocol.handleHeartbeat(2_000_000, (byte) 0);
    protocol.handleLapCounter(0, 0, 7);
    assertEquals(1, listener.lapCount);
    assertEquals(2.0, listener.lastLapTime, 0.0001);

    // Sensor bounces at +10ms and +60ms (within 250ms lockout)
    protocol.advanceTime(10);
    protocol.handleHeartbeat(10_000, (byte) 0);
    protocol.handleLapCounter(0, 0, 7);
    assertEquals(1, listener.lapCount);

    protocol.advanceTime(50);
    protocol.handleHeartbeat(50_000, (byte) 0);
    protocol.handleLapCounter(0, 0, 7);
    assertEquals(1, listener.lapCount);

    // Next real lap 2.0s later (total 2.06s since accepted first lap): hwTime was NOT reset by
    // bounces
    protocol.advanceTime(2000);
    protocol.handleHeartbeat(2_000_000, (byte) 0);
    protocol.handleLapCounter(0, 0, 7);
    assertEquals(2, listener.lapCount);
    assertEquals(2.06, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testHandleLapCounter_IndependentLanesNotLockedOut() {
    protocol.handleLapCounter(0, 0, 7);
    protocol.handleLapCounter(1, 0, 6);
    assertEquals(2, listener.lapCount);
  }

  @Test
  public void testHandleSegmentCounter_RapidBounce_LockedOutWithoutResettingHwTime() {
    protocol.startTimer();
    protocol.handleHeartbeat(0, (byte) 1);

    protocol.handleHeartbeat(1_500_000, (byte) 0);
    protocol.handleSegmentCounter(0, 0, 8);
    assertEquals(1, listener.segmentCount);
    assertEquals(1.5, listener.lastSegmentTime, 0.0001);

    // Bounce 20ms later is ignored and preserves hwSegmentTime
    protocol.advanceTime(20);
    protocol.handleHeartbeat(20_000, (byte) 0);
    protocol.handleSegmentCounter(0, 0, 8);
    assertEquals(1, listener.segmentCount);

    // Next real segment after lockout includes the 20ms bounce interval
    protocol.advanceTime(1000);
    protocol.handleHeartbeat(1_000_000, (byte) 0);
    protocol.handleSegmentCounter(0, 0, 8);
    assertEquals(2, listener.segmentCount);
    assertEquals(1.02, listener.lastSegmentTime, 0.0001);
  }

  @Test
  public void testHandleLapCounter_CloseClearsLockoutTimestamps() {
    protocol.handleLapCounter(0, 0, 7);
    assertEquals(1, listener.lapCount);

    protocol.close();
    protocol.handleLapCounter(0, 0, 7);
    assertEquals(2, listener.lapCount);
  }
}
