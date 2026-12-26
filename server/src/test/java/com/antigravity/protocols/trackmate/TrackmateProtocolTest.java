package com.antigravity.protocols.trackmate;

import static org.junit.Assert.*;
import static org.mockito.Mockito.mock;

import com.antigravity.mocks.MockScheduler;
import com.antigravity.proto.InterfaceEvent;
import com.antigravity.proto.InterfaceStatus;
import com.antigravity.proto.PinBehavior;
import com.antigravity.protocols.CarData;
import com.antigravity.protocols.ProtocolListener;
import com.antigravity.protocols.arduino.ArduinoConfig;
import com.antigravity.protocols.interfaces.SerialConnection;
import com.fazecast.jSerialComm.SerialPort;
import com.fazecast.jSerialComm.SerialPortDataListener;
import com.fazecast.jSerialComm.SerialPortEvent;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ScheduledExecutorService;
import org.junit.Before;
import org.junit.Test;

public class TrackmateProtocolTest {

  private TestableTrackmateProtocol protocol;
  private MockScheduler scheduler;
  private TestListener listener;
  private MockSerialConnection serialConnection;
  private TrackmateConfig config;

  private static class MockSerialConnection extends SerialConnection {
    boolean open = false;
    SerialPortDataListener listener;
    SerialPort mockPort = mock(SerialPort.class);
    public byte[] lastWrittenData;
    public List<byte[]> allWrittenData = new ArrayList<>();

    @Override
    public void connect(String portName, int baudRate) throws IOException {
      open = true;
    }

    @Override
    public void connect(String portName, int baudRate, boolean setDtrRts) throws IOException {
      open = true;
    }

    @Override
    public void disconnect() {
      open = false;
    }

    @Override
    public boolean isOpen() {
      return open;
    }

    @Override
    public void addListener(SerialPortDataListener listener) {
      this.listener = listener;
    }

    @Override
    public void writeData(byte[] data) throws IOException {
      lastWrittenData = data;
      allWrittenData.add(data);
    }

    public void injectData(byte[] data) {
      if (listener != null) {
        SerialPortEvent event =
            new SerialPortEvent(mockPort, SerialPort.LISTENING_EVENT_DATA_RECEIVED, data);
        listener.serialEvent(event);
      }
    }
  }

  private static class TestListener implements ProtocolListener {
    int lapCount = 0;
    int lastLapLane = -1;
    int callButtonCount = 0;
    int digitalPinEventCount = 0;
    com.antigravity.proto.InterfaceDigitalPinEvent lastDigitalPinEvent;
    double lastLapTime = 0.0;

    @Override
    public void onLap(int lane, double lapTime, int interfaceId, int interfaceIndex) {
      lapCount++;
      lastLapLane = lane;
      lastLapTime = lapTime;
    }

    @Override
    public void onSegment(int lane, double segmentTime, int interfaceId, int interfaceIndex) {}

    @Override
    public void onCallbutton(int lane, int interfaceIndex) {
      callButtonCount++;
    }

    @Override
    public void onInterfaceStatus(InterfaceStatus status, int interfaceIndex) {}

    boolean[] laneInPits = new boolean[2];

    @Override
    public void onCarData(CarData carData) {
      if (carData != null && carData.getLane() < laneInPits.length) {
        laneInPits[carData.getLane()] =
            carData.getLocation() == com.antigravity.protocols.CarLocation.PitRow;
      }
    }

    @Override
    public void onInterfaceEvent(InterfaceEvent event) {
      if (event.hasDigitalPin()) {
        digitalPinEventCount++;
        lastDigitalPinEvent = event.getDigitalPin();
      }
    }
  }

  private static class TestableTrackmateProtocol extends TrackmateProtocol {
    private final MockScheduler mockScheduler;
    public long currentTime = 0;

    public TestableTrackmateProtocol(
        TrackmateConfig config,
        int numLanes,
        MockScheduler scheduler,
        MockSerialConnection serial) {
      super(config, numLanes, serial, scheduler);
      this.mockScheduler = scheduler;
    }

    @Override
    protected ScheduledExecutorService createScheduler() {
      return mockScheduler;
    }

    @Override
    protected long now() {
      return currentTime;
    }
  }

  @Before
  public void setUp() {
    scheduler = new MockScheduler();
    serialConnection = new MockSerialConnection();
    config = new TrackmateConfig();
    config.commPort = "COM1";
    config.numLanes = 2;
    config.debounce = 2;
    config.useIR = false;
    config.normallyClosedLaneSensors = false;
    config.normallyClosedRelays = false;
    config.lapPinPitBehavior = ArduinoConfig.LapPinPitBehavior.NONE;

    config.lapPinBehaviors = new ArrayList<>();
    config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_LAP_BASE_VALUE + 0);
    config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_LAP_BASE_VALUE + 1);

    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    listener = new TestListener();
    protocol.setListener(listener);
  }

  @Test
  public void testInitializationSequence() {
    protocol.open();

    // Verify init sequence
    // A2 (Lanes)
    assertArrayEquals(new byte[] {0x41, 0x32, 0x0A}, serialConnection.allWrittenData.get(0));
    // C0 (Sensor IR false)
    assertArrayEquals(new byte[] {0x43, 0x30, 0x0A}, serialConnection.allWrittenData.get(1));
    // D2 (Debounce 2)
    assertArrayEquals(new byte[] {0x44, 0x32, 0x0A}, serialConnection.allWrittenData.get(2));
    // I0
    assertArrayEquals(new byte[] {0x49, 0x30, 0x0A}, serialConnection.allWrittenData.get(3));
    // S
    assertArrayEquals(new byte[] {0x53, 0x0A}, serialConnection.allWrittenData.get(4));
  }

  @Test
  public void testLapTrigger() {
    protocol.open();
    // Simulate 'A' for Lane 0
    serialConnection.injectData(new byte[] {0x41});

    assertEquals(1, listener.lapCount);
    assertEquals(0, listener.lastLapLane);

    // Simulate 'B' for Lane 1
    serialConnection.injectData(new byte[] {0x42});

    assertEquals(2, listener.lapCount);
    assertEquals(1, listener.lastLapLane);
  }

  @Test
  public void testCallButton() {
    protocol.open();
    // Simulate 'W' for call button
    serialConnection.injectData(new byte[] {0x57});

    assertEquals(1, listener.callButtonCount);
  }

  @Test
  public void testSetMainPower_NormallyClosedFalse() {
    protocol.open();
    serialConnection.allWrittenData.clear();

    protocol.setMainPower(true); // Turn ON in NO mode sends 'E' (0x45)
    assertArrayEquals(new byte[] {0x45, 0x0A}, serialConnection.lastWrittenData);

    protocol.setMainPower(false); // Turn OFF in NO mode sends 'R' (0x52)
    assertArrayEquals(new byte[] {0x52, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetMainPower_NormallyClosedTrue() {
    config.normallyClosedRelays = true;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();
    serialConnection.allWrittenData.clear();

    protocol.setMainPower(true); // Turn ON in NC mode sends 'R' (0x52)
    assertArrayEquals(new byte[] {0x52, 0x0A}, serialConnection.lastWrittenData);

    protocol.setMainPower(false); // Turn OFF in NC mode sends 'E' (0x45)
    assertArrayEquals(new byte[] {0x45, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetLanePower_NormallyClosedFalse() {
    config.normallyClosedRelays = false;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();
    serialConnection.allWrittenData.clear();

    // Lane 0 ON -> inverted bitmask 254 ("254"), prefix 'n' (0x6E)
    protocol.setLanePower(true, 0);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x34, 0x0A}, serialConnection.lastWrittenData);

    // Lane 1 ON as well -> inverted bitmask 252 ("252")
    protocol.setLanePower(true, 1);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x32, 0x0A}, serialConnection.lastWrittenData);

    // Lane 0 OFF -> inverted bitmask 253 ("253")
    protocol.setLanePower(false, 0);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x33, 0x0A}, serialConnection.lastWrittenData);

    // Lane 1 OFF -> all OFF -> inverted bitmask 255 ("255")
    protocol.setLanePower(false, 1);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetLanePower_NormallyClosedTrue() {
    config.normallyClosedRelays = true;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();
    serialConnection.allWrittenData.clear();

    // Lane 0 ON -> inverted bitmask 254 ("254"), prefix 'f' (0x66)
    protocol.setLanePower(true, 0);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x34, 0x0A}, serialConnection.lastWrittenData);

    // Lane 1 ON as well -> inverted bitmask 252 ("252")
    protocol.setLanePower(true, 1);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x32, 0x0A}, serialConnection.lastWrittenData);

    // Lane 0 OFF -> inverted bitmask 253 ("253")
    protocol.setLanePower(false, 0);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x33, 0x0A}, serialConnection.lastWrittenData);

    // Lane 1 OFF -> all OFF -> inverted bitmask 255 ("255")
    protocol.setLanePower(false, 1);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetLanePower_EightLanes_AllOnAndAllOff_NeverSendsZero() {
    config.normallyClosedRelays = true;
    config.numLanes = 8;
    protocol = new TestableTrackmateProtocol(config, 8, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    // Turn ON all 8 lanes -> wireBitmask would be 0, so flips to 'n', '2', '5', '5', LF
    for (int i = 0; i < 8; i++) {
      protocol.setLanePower(true, i);
    }
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);

    // Turn OFF lane 0 while lanes 1-7 stay ON -> wireBitmask would be 1, so flips to 'n254'
    protocol.setLanePower(false, 0);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x34, 0x0A}, serialConnection.lastWrittenData);

    // Turn OFF lane 1 while lane 0 stays ON -> wireBitmask is 2 ('f2')
    protocol.setLanePower(true, 0);
    protocol.setLanePower(false, 1);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x0A}, serialConnection.lastWrittenData);

    // Turn OFF all 8 lanes -> wireBitmask is 255 with NC=true prefix 'f', '2', '5', '5', LF
    protocol.setLanePower(false, -1);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);

    // Single lane 4 (index 4, lane 5) ON -> bitmask 16, wireBitmask 239 -> 'f239'
    protocol.setLanePower(true, 4);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x33, 0x39, 0x0A}, serialConnection.lastWrittenData);

    // NO relays: all 8 ON -> 'f255', lane 0 OFF & 1-7 ON -> 'f254', all 8 OFF -> 'n255'
    config.normallyClosedRelays = false;
    protocol = new TestableTrackmateProtocol(config, 8, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    protocol.setLanePower(true, -1);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);

    protocol.setLanePower(false, 0);
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x34, 0x0A}, serialConnection.lastWrittenData);

    protocol.setLanePower(false, -1);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetLanePower_SixLanes_AllOnAndAllOff() {
    config.normallyClosedRelays = true;
    config.numLanes = 6;
    protocol = new TestableTrackmateProtocol(config, 6, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    // All 6 ON (bitmask 63 -> wireBitmask 192) -> 'f192'
    protocol.setLanePower(true, -1);
    assertEquals(1, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x66, 0x31, 0x39, 0x32, 0x0A}, serialConnection.lastWrittenData);

    // All 6 OFF (bitmask 0 -> wireBitmask 255) -> 'f255'
    serialConnection.allWrittenData.clear();
    protocol.setLanePower(false, -1);
    assertEquals(1, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x66, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetLanePower_FourLanes_Bitmask15() {
    config.normallyClosedRelays = false;
    config.numLanes = 4;
    protocol = new TestableTrackmateProtocol(config, 4, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    // Turn ON all 4 lanes -> bitmask 15, wireBitmask 240 with NC=false -> 'n', '2', '4', '0', LF
    for (int i = 0; i < 4; i++) {
      protocol.setLanePower(true, i);
    }
    // Logical bitmask 15 inverted is 240 ("240") with prefix 'n' (0x6E) for NC=false
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x34, 0x30, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testSetLanePower_SixLanes_AllOffSends255() {
    config.normallyClosedRelays = false;
    config.numLanes = 6;
    protocol = new TestableTrackmateProtocol(config, 6, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    for (int i = 0; i < 6; i++) {
      protocol.setLanePower(true, i);
    }
    // All 6 ON -> ~63 & 0xFF = 192 -> "n192\n"
    assertArrayEquals(new byte[] {0x6E, 0x31, 0x39, 0x32, 0x0A}, serialConnection.lastWrittenData);

    for (int i = 0; i < 6; i++) {
      protocol.setLanePower(false, i);
    }
    // All 6 OFF -> ~0 & 0xFF = 255 -> "n255\n"
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testForceMainPowerWritesToSerial() {
    config.normallyClosedRelays = false;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    protocol.forceMainPower(true);
    assertEquals(1, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x45, 0x0A}, serialConnection.lastWrittenData);

    protocol.forceMainPower(false);
    assertEquals(2, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x52, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testForceLanePowerWritesToSerial() {
    config.normallyClosedRelays = false;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    // Force single lane ON -> n254\n
    protocol.forceLanePower(true, 0);
    assertEquals(1, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x34, 0x0A}, serialConnection.lastWrittenData);

    // Force all lanes ON with lane=-1 -> writes one combined command n252\n
    serialConnection.allWrittenData.clear();
    protocol.forceLanePower(true, -1);
    assertEquals(1, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x32, 0x0A}, serialConnection.lastWrittenData);

    // Force all lanes OFF with lane=-1 -> writes one combined command n255\n
    serialConnection.allWrittenData.clear();
    protocol.forceLanePower(false, -1);
    assertEquals(1, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);
  }

  @Test
  public void testForceMainPowerAndForceLanePower_AlwaysWriteSerialCommands() {
    config.normallyClosedRelays = true;
    config.numLanes = 8;
    protocol = new TestableTrackmateProtocol(config, 8, scheduler, serialConnection);
    protocol.open();
    serialConnection.allWrittenData.clear();

    protocol.forceMainPower(true);
    assertArrayEquals(new byte[] {0x52, 0x0A}, serialConnection.lastWrittenData);

    protocol.forceLanePower(true, -1);
    assertArrayEquals(new byte[] {0x6E, 0x32, 0x35, 0x35, 0x0A}, serialConnection.lastWrittenData);

    serialConnection.allWrittenData.clear();
    protocol.forceMainPower(true);
    protocol.forceLanePower(false, -1);
    assertEquals(2, serialConnection.allWrittenData.size());
    assertArrayEquals(new byte[] {0x52, 0x0A}, serialConnection.allWrittenData.get(0));
    assertArrayEquals(
        new byte[] {0x66, 0x32, 0x35, 0x35, 0x0A}, serialConnection.allWrittenData.get(1));
  }

  @Test
  public void testStartTimer() {
    protocol.open();
    serialConnection.allWrittenData.clear();

    protocol.startTimer();
    // Ensure that no hardware commands are sent when startTimer is called,
    // as Trackmate hardware timer is initialized exactly once at startup.
    assertEquals(0, serialConnection.allWrittenData.size());
  }

  @Test
  public void testTimeDebouncePitting() {
    // Configure PIT_IN_OUT behavior
    config.lapPinPitBehavior =
        com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior.PIT_IN_OUT;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();

    // 1. Trigger sensor for Lane 0 ('A')
    protocol.currentTime = 1000;
    serialConnection.injectData(new byte[] {0x41});
    org.junit.Assert.assertTrue("Car should enter pits on sensor trigger", listener.laneInPits[0]);

    // 2. Advance time by 100ms - Car should still be in pits
    protocol.currentTime = 1100;
    serialConnection.injectData(new byte[] {0x0A});
    org.junit.Assert.assertTrue("Car should remain in pits after 100ms", listener.laneInPits[0]);

    // 3. Advance time by 600ms total - Car should leave pits
    protocol.currentTime = 1600;
    serialConnection.injectData(new byte[] {0x0A});
    org.junit.Assert.assertFalse(
        "Car should leave pits after 500ms without trigger", listener.laneInPits[0]);

    // 4. Trigger again - ensure it can re-enter pits
    protocol.currentTime = 1800;
    serialConnection.injectData(new byte[] {0x41});
    org.junit.Assert.assertTrue("Car should re-enter pits", listener.laneInPits[0]);

    // 5. Trigger once more before timeout - resets timeout
    protocol.currentTime = 2000;
    serialConnection.injectData(new byte[] {0x41});
    org.junit.Assert.assertTrue("Car still in pits", listener.laneInPits[0]);

    protocol.currentTime = 2100;
    serialConnection.injectData(new byte[] {0x0A}); // 100ms since last hit
    org.junit.Assert.assertTrue("Car still in pits", listener.laneInPits[0]);

    protocol.currentTime = 2600;
    serialConnection.injectData(new byte[] {0x0A}); // 600ms since last hit
    org.junit.Assert.assertFalse("Car leaves pits", listener.laneInPits[0]);
  }

  @Test
  public void testDigitalPinEvent() {
    protocol.open();
    // Simulate 'A' for pin 0
    serialConnection.injectData(new byte[] {0x41});
    assertEquals(1, listener.digitalPinEventCount);
    assertEquals(0, listener.lastDigitalPinEvent.getPin());
    assertEquals(0, listener.lastDigitalPinEvent.getState()); // NC=false, so active is 0

    // Simulate 'B' for pin 1
    serialConnection.injectData(new byte[] {0x42});
    assertEquals(2, listener.digitalPinEventCount);
    assertEquals(1, listener.lastDigitalPinEvent.getPin());
    assertEquals(0, listener.lastDigitalPinEvent.getState());

    // Wait > 500ms and send Line Feed (0x0A) - pins should revert to inactive and
    // emit event
    protocol.currentTime = 600;
    serialConnection.injectData(new byte[] {0x0A});
    assertEquals(4, listener.digitalPinEventCount); // both pins emit an event when turning off
    assertEquals(1, listener.lastDigitalPinEvent.getState()); // inactive state is 1
  }

  @Test
  public void testNullEntriesInLapPinBehaviorsDoesNotThrowNpe() {
    TrackmateConfig nullConfig = new TrackmateConfig();
    nullConfig.lapPinBehaviors = Arrays.asList(null, PinBehavior.BEHAVIOR_LAP_BASE_VALUE, null);

    TestableTrackmateProtocol nullProtocol =
        new TestableTrackmateProtocol(nullConfig, 2, scheduler, serialConnection);
    nullProtocol.open();
    serialConnection.injectData(new byte[] {0x41});
    serialConnection.injectData(new byte[] {0x0A});
  }

  @Test
  public void testPitInAndPitOutChannelBehaviors() {
    config.lapPinBehaviors = new ArrayList<>();
    config.lapPinBehaviors.add(
        PinBehavior.BEHAVIOR_PIT_IN_BASE_VALUE + 0); // Pin 0 -> Pit In lane 0
    config.lapPinBehaviors.add(
        PinBehavior.BEHAVIOR_PIT_OUT_BASE_VALUE + 0); // Pin 1 -> Pit Out lane 0

    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();

    // 1. Inject 'A' (Pin 0) -> Pit In
    serialConnection.injectData(new byte[] {0x41});
    org.junit.Assert.assertTrue("Car should enter pits on Pit In trigger", listener.laneInPits[0]);

    // 2. Inject 'B' (Pin 1) -> Pit Out
    serialConnection.injectData(new byte[] {0x42});
    org.junit.Assert.assertFalse(
        "Car should leave pits immediately on Pit Out trigger", listener.laneInPits[0]);
  }

  @Test
  public void testRaceFlagStateAndPowerControls() {
    protocol.open();
    protocol.setRaceState(
        com.antigravity.proto.RaceState.RACING, com.antigravity.proto.RaceFlag.GREEN, 0.0);
    protocol.setRaceState(
        com.antigravity.proto.RaceState.STARTING, com.antigravity.proto.RaceFlag.YELLOW, 3.0);
    protocol.setRaceState(
        com.antigravity.proto.RaceState.NOT_STARTED, com.antigravity.proto.RaceFlag.RED, 0.0);

    protocol.setMainPower(true);
    protocol.setMainPower(false);

    for (int lane = 0; lane < 2; lane++) {
      protocol.setLanePower(true, lane);
      protocol.setLanePower(false, lane);
    }

    protocol.close();
    org.junit.Assert.assertFalse(serialConnection.isOpen());
  }

  @Test
  public void testTimeAccumulationAndCommit() {
    protocol.open();

    // Inject ASCII digits '1', '2', '5' followed by '\r' (0x0D) -> 125 ms = 0.125 seconds
    serialConnection.injectData(new byte[] {0x31, 0x32, 0x35, 0x0D});

    // Trigger lap on Lane 0 ('A')
    serialConnection.injectData(new byte[] {0x41});

    assertEquals(1, listener.lapCount);
    assertEquals(0, listener.lastLapLane);
    assertEquals(0.125, listener.lastLapTime, 0.0001);

    // Inject additional 250 ms ('2', '5', '0', '\r') -> cumulative 375 ms
    serialConnection.injectData(new byte[] {0x32, 0x35, 0x30, 0x0D});

    // Trigger lap on Lane 1 ('B')
    serialConnection.injectData(new byte[] {0x42});

    assertEquals(2, listener.lapCount);
    assertEquals(1, listener.lastLapLane);
    assertEquals(0.375, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testTimeDigitOverflowProtection() {
    protocol.open();

    // 5 digits cannot be a clock step: the whole message is skipped
    serialConnection.injectData(new byte[] {0x31, 0x32, 0x33, 0x34, 0x35, 0x0A, 0x0D});

    serialConnection.injectData(new byte[] {0x41});

    assertEquals(1, listener.lapCount);
    assertEquals(0.0, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testFourDigitTimeStepIsCounted() {
    protocol.open();

    // "1234 LF CR" -> 1234 ms
    serialConnection.injectData(new byte[] {0x31, 0x32, 0x33, 0x34, 0x0A, 0x0D});
    serialConnection.injectData(new byte[] {0x41});

    assertEquals(1.234, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testTimeStepOverFiveSecondsIsSkipped() {
    protocol.open();

    serialConnection.injectData(new byte[] {0x32, 0x30, 0x30, 0x0A, 0x0D}); // 200 ms
    serialConnection.injectData(new byte[] {0x36, 0x30, 0x30, 0x30, 0x0A, 0x0D}); // 6000 ms
    serialConnection.injectData(new byte[] {0x41});

    assertEquals(0.200, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testTwoTimeStepsWithALostCrBothCount() {
    protocol.open();

    // "200 LF 200 LF CR": the CR of the first message got lost
    serialConnection.injectData(new byte[] {0x32, 0x30, 0x30, 0x0A, 0x32, 0x30, 0x30, 0x0A, 0x0D});
    serialConnection.injectData(new byte[] {0x41});

    assertEquals(0.400, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testTimeStepBeforeALetterCountsWhenItsCrIsLost() {
    protocol.open();

    // "150 LF" and then the sensor letter, without the CR in between
    serialConnection.injectData(new byte[] {0x31, 0x35, 0x30, 0x0A, 0x41});

    assertEquals(1, listener.lapCount);
    assertEquals(0.150, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testTimeStepIsNotCountedTwiceWhenItsCrComesAfterTheLetter() {
    protocol.open();

    serialConnection.injectData(new byte[] {0x31, 0x35, 0x30, 0x0A, 0x41, 0x0D});
    serialConnection.injectData(new byte[] {0x32, 0x30, 0x30, 0x0A, 0x0D});
    serialConnection.injectData(new byte[] {0x42});

    // Lane 2's clock: 150 + 200 ms, not 150 + 150 + 200
    assertEquals(0.350, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testReconnectClearsAHalfReadTimeMessage() {
    protocol.open();

    // "20" arrives, then the cable drops before the rest
    serialConnection.injectData(new byte[] {0x32, 0x30});
    protocol.onPortConnected();
    serialConnection.injectData(new byte[] {0x31, 0x30, 0x30, 0x0A, 0x0D}); // 100 ms
    serialConnection.injectData(new byte[] {0x41});

    assertEquals(0.100, listener.lastLapTime, 0.0001);
  }

  @Test
  public void testHardwareLanesCalculation_AllUnusedDefaultsToEight() {
    config.lapPinBehaviors = new ArrayList<>();
    for (int i = 0; i < 8; i++) {
      config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_UNUSED_VALUE);
    }
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.open();

    // Default to 8 hardware lanes -> A8\n
    assertArrayEquals(new byte[] {0x41, 0x38, 0x0A}, serialConnection.allWrittenData.get(0));
  }

  @Test
  public void testHardwareLanesCalculation_HighestConfiguredPin() {
    config.lapPinBehaviors = new ArrayList<>();
    config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_UNUSED_VALUE);
    config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_UNUSED_VALUE);
    config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_LAP_BASE_VALUE + 2); // Pin 2 (3rd channel)
    config.lapPinBehaviors.add(PinBehavior.BEHAVIOR_UNUSED_VALUE);

    protocol = new TestableTrackmateProtocol(config, 4, scheduler, serialConnection);
    protocol.open();

    // Highest configured pin is index 2 -> 3 hardware lanes -> A3\n
    assertArrayEquals(new byte[] {0x41, 0x33, 0x0A}, serialConnection.allWrittenData.get(0));
  }

  @Test
  public void testNormallyClosedSensorsInitialization() {
    config.normallyClosedLaneSensors = true;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.open();

    // C1\n for NC sensors
    assertArrayEquals(new byte[] {0x43, 0x31, 0x0A}, serialConnection.allWrittenData.get(1));
  }

  @Test
  public void testDebounceInitialization() {
    config.debounce = 4;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.open();

    // D4\n for debounce 4
    assertArrayEquals(new byte[] {0x44, 0x34, 0x0A}, serialConnection.allWrittenData.get(2));
  }

  @Test
  public void testUnhandledByteDoesNotCrash() {
    protocol.open();
    // Inject unknown / invalid bytes (0xFE, 'Z')
    serialConnection.injectData(new byte[] {(byte) 0xFE, 0x5A});

    // Should continue processing normal data afterwards
    serialConnection.injectData(new byte[] {0x41});
    assertEquals(1, listener.lapCount);
  }

  @Test
  public void testHeartbeatAndHealthStatus() {
    protocol.open();
    // Before heartbeat received, isHealthy is false
    org.junit.Assert.assertFalse(protocol.isHealthy());

    // Inject Line Feed '\n' (0x0A) as heartbeat
    protocol.currentTime = 1000;
    serialConnection.injectData(new byte[] {0x0A});

    org.junit.Assert.assertTrue(protocol.isHealthy());
    assertEquals(1000, protocol.getLastHeartbeatTimeMs());
  }

  @Test
  public void testStopTimerReturnsPartialTimes() {
    protocol.open();
    serialConnection.injectData(new byte[] {0x32, 0x30, 0x30, 0x0D}); // 200 ms

    List<com.antigravity.protocols.PartialTime> partialTimes = protocol.stopTimer();
    assertEquals(2, partialTimes.size());
    assertEquals(0, partialTimes.get(0).getLaneIndex());
    assertEquals(0.200, partialTimes.get(0).getLapTime(), 0.001);
    assertEquals(1, partialTimes.get(1).getLaneIndex());
    assertEquals(0.200, partialTimes.get(1).getLapTime(), 0.001);
  }

  @Test
  public void testDefaultConstructor() {
    TrackmateProtocol defaultProto = new TrackmateProtocol(config, 4);
    assertEquals(4, defaultProto.getNumLanes());
    org.junit.Assert.assertTrue(defaultProto.hasMainRelay());
    assertEquals(config.hasPerLaneRelays, defaultProto.hasPerLaneRelays());
    org.junit.Assert.assertFalse(defaultProto.hasDigitalFuel());
    assertEquals(0, defaultProto.getInterfaceIndex());
  }

  @Test
  public void testTrackmateWithPerLaneRelays() {
    TrackmateConfig laneRelayConfig = new TrackmateConfig();
    laneRelayConfig.commPort = "COM1";
    laneRelayConfig.hasPerLaneRelays = true;
    laneRelayConfig.normallyClosedRelays = false;
    TrackmateProtocol proto =
        new TestableTrackmateProtocol(laneRelayConfig, 4, scheduler, serialConnection);
    assertFalse(proto.hasMainRelay());
    assertTrue(proto.hasPerLaneRelays());

    proto.open();
    proto.initializeHardwareState();
    assertNotNull(serialConnection.lastWrittenData);
    assertEquals((byte) 'E', serialConnection.lastWrittenData[0]);
  }

  @Test
  public void testSendTimeReset_PreservesActiveSensorAndPitStateAcrossRepeatPulses() {
    config.lapPinPitBehavior =
        com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior.PIT_IN_OUT;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();

    // Activate Lane 0 sensor -> counts initial lap and enters pits
    protocol.currentTime = 1000;
    serialConnection.injectData(new byte[] {0x41});
    assertEquals(1, listener.lapCount);
    assertTrue("Car should enter pits on sensor trigger", listener.laneInPits[0]);

    // Timer reset (e.g. Starting -> Racing after yellow flag) while car stays parked on sensor
    protocol.currentTime = 1100;
    protocol.startTimer();
    assertTrue(
        "Car should remain in pits across timer reset while sensor is active",
        listener.laneInPits[0]);

    // Subsequent ~256ms hardware repeat pulses must NOT emit a phantom lap or re-trigger pit entry
    protocol.currentTime = 1200;
    serialConnection.injectData(new byte[] {0x35, 0x36, 0x0A, 0x0D, 0x41});
    assertEquals("Parked car repeat pulse must not count a phantom lap", 1, listener.lapCount);
    assertTrue("Car should remain in pits on repeat pulse", listener.laneInPits[0]);

    // Once the car leaves (>500ms without pulse), the LF heartbeat deactivates the sensor
    protocol.currentTime = 1800;
    serialConnection.injectData(new byte[] {0x0A});
    assertFalse("Car should leave pits 500ms after repeat pulses stop", listener.laneInPits[0]);
    assertEquals(1, listener.lastDigitalPinEvent.getState());

    // Next pass counts a real lap and re-enters pits
    protocol.currentTime = 2000;
    serialConnection.injectData(new byte[] {0x41});
    assertEquals(2, listener.lapCount);
    assertTrue("Car should re-enter pits on next pass", listener.laneInPits[0]);
  }

  @Test
  public void testInitializeHardwareState_ResyncsActivePitSensorWithoutPhantomLap() {
    config.lapPinPitBehavior =
        com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior.PIT_IN_OUT;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();

    // Car is parked on Lane 0 sensor
    protocol.currentTime = 1000;
    serialConnection.injectData(new byte[] {0x41});
    assertEquals(1, listener.lapCount);
    assertTrue(listener.laneInPits[0]);

    // NotStarted.enter() resets PitManager via initializeHardwareState(); active sensor stays
    // synced
    protocol.initializeHardwareState();
    assertTrue(
        "Active pit sensor should stay synced in PitManager after initializeHardwareState",
        listener.laneInPits[0]);

    // Repeat pulse from still-parked car must not count a phantom lap
    protocol.currentTime = 1200;
    serialConnection.injectData(new byte[] {0x41});
    assertEquals(1, listener.lapCount);
  }

  @Test
  public void testClose_DeactivatesActivePitSensor() {
    config.lapPinPitBehavior =
        com.antigravity.protocols.arduino.ArduinoConfig.LapPinPitBehavior.PIT_IN_OUT;
    protocol = new TestableTrackmateProtocol(config, 2, scheduler, serialConnection);
    protocol.setListener(listener);
    protocol.open();

    protocol.currentTime = 1000;
    serialConnection.injectData(new byte[] {0x41});
    assertTrue(listener.laneInPits[0]);

    protocol.close();
    assertFalse("Closing protocol should clear active pit state", listener.laneInPits[0]);
  }
}
