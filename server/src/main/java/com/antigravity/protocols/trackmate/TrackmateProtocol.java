package com.antigravity.protocols.trackmate;

import com.antigravity.proto.InterfaceDigitalPinEvent;
import com.antigravity.proto.InterfaceEvent;
import com.antigravity.proto.PinBehavior;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.AbstractSerialProtocol;
import com.antigravity.protocols.arduino.ArduinoConfig;
import com.antigravity.protocols.interfaces.ISerialConnection;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ScheduledExecutorService;

public class TrackmateProtocol extends AbstractSerialProtocol {

  private final TrackmateConfig config;
  // A clock message is "digits LF CR": the milliseconds since the previous one, by the
  // Trackmate's own clock. When a CR gets lost, two of them arrive as one ("200 LF 200 LF CR"),
  // so every "digits LF" part is a clock step of its own.
  private static final int MAX_TIME_DIGITS = 4;
  private static final long MAX_TIME_STEP_MS = 5000;
  private final List<Long> pendingTimeSteps = new ArrayList<>();
  private long timeDigits = 0;
  private int timeLength = 0;
  private boolean timeInvalid = false;

  private final long[] lastHitTimeMs = new long[8];
  private final boolean[] isSensorActive = new boolean[8];

  private static final byte START_COMMAND = 0x53; // 'S'

  private static final byte MAIN_POWER_ON_COMMAND = 0x52; // 'R'
  private static final byte MAIN_POWER_OFF_COMMAND = 0x45; // 'E'
  private static final byte TERMINATOR_LF = 0x0A;
  private static final byte TERMINATOR_CR = 0x0D;

  public TrackmateProtocol(TrackmateConfig config, int numLanes) {
    this(config, numLanes, null, null);
  }

  protected TrackmateProtocol(
      TrackmateConfig config,
      int numLanes,
      ISerialConnection serialConnection,
      ScheduledExecutorService statusScheduler) {
    super(numLanes, serialConnection, statusScheduler);
    this.config = config;
    logger.info("TrackmateProtocol initialized with {} lanes", numLanes);
  }

  @Override
  protected String getCommPort() {
    return config.commPort;
  }

  @Override
  protected int getBaudRate() {
    return 9600;
  }

  @Override
  protected void onPortConnected() {
    logger.info("Connected to {}. Initializing hardware.", config.commPort);
    // A message cut off by the disconnect must not spoil the first clock step after it.
    resetTimeMessage();
    clearSensorStates();
    initializeHardware();
  }

  @Override
  protected void startStatusScheduler() {
    super.startStatusScheduler();
  }

  @Override
  public void close() {
    clearSensorStates();
    super.close();
  }

  private void initializeHardware() {
    logger.info("Initializing trackmate hardware");

    // Number of lanes sent to hardware is based on the max pin mapped to a behavior
    int hwNumLanes = 0;
    if (config.lapPinBehaviors != null) {
      for (int i = 0; i < config.lapPinBehaviors.size(); i++) {
        Integer behavior = config.lapPinBehaviors.get(i);
        if (behavior != null && behavior != PinBehavior.BEHAVIOR_UNUSED_VALUE) {
          hwNumLanes = i + 1;
        }
      }
    }
    if (hwNumLanes == 0) {
      // Set to max lanes
      hwNumLanes = 8;
    }

    byte lanesByte = (byte) (0x30 + hwNumLanes);
    logger.info("Setting hardware lanes to {}", hwNumLanes);
    writeData(new byte[] {0x41, lanesByte, TERMINATOR_LF}); // An

    // Sensor type - now driven by normallyClosedLaneSensors
    byte sensorByte = config.normallyClosedLaneSensors ? (byte) 0x31 : (byte) 0x30;
    logger.info("Setting sensor type normally closed to {}", config.normallyClosedLaneSensors);
    writeData(new byte[] {0x43, sensorByte, TERMINATOR_LF}); // Cn

    // Debounce
    byte debounceByte = (byte) (0x30 + config.debounce);
    logger.info("Setting debounce to {}", config.debounce);
    writeData(new byte[] {0x44, debounceByte, TERMINATOR_LF}); // Dn

    logger.info("Setting relay forced for software no relay support");
    writeData(new byte[] {0x49, 0x30, TERMINATOR_LF}); // I0 / I1

    // Start sending data
    logger.info("Sending START_COMMAND");
    writeData(new byte[] {START_COMMAND, TERMINATOR_LF});
  }

  private void triggerPinBehavior(int behavior, int state, int pinIndex) {
    if (behavior >= PinBehavior.BEHAVIOR_LAP_BASE_VALUE
        && behavior < PinBehavior.BEHAVIOR_SEGMENT_BASE_VALUE) {
      int lane = behavior - PinBehavior.BEHAVIOR_LAP_BASE_VALUE;
      handleLapCounter(lane, state, pinIndex);
    } else if (behavior >= PinBehavior.BEHAVIOR_PIT_IN_BASE_VALUE
        && behavior < PinBehavior.BEHAVIOR_PIT_OUT_BASE_VALUE) {
      int lane = behavior - PinBehavior.BEHAVIOR_PIT_IN_BASE_VALUE;
      handlePitIn(lane, state);
    } else if (behavior >= PinBehavior.BEHAVIOR_PIT_OUT_BASE_VALUE
        && behavior < PinBehavior.BEHAVIOR_VOLTAGE_LEVEL_BASE_VALUE) {
      int lane = behavior - PinBehavior.BEHAVIOR_PIT_OUT_BASE_VALUE;
      handlePitOutPulse(lane);
    } else if (behavior >= PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE
        && behavior < PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE + 1000) {
      int lane = behavior - PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE;
      handlePitInOut(lane, state);
    }
  }

  @Override
  protected void processData() {
    while (rxBuffer.size() > 0) {
      byte data = rxBuffer.get();
      lastHeartbeatTimeMs = now();

      if (data == TERMINATOR_CR) {
        commitTime();
      } else if (data == TERMINATOR_LF) {
        endTimePart();
        // Line feed acts as a heartbeat, use it for debounce/pit checking
        long currentTime = now();
        for (int i = 0; i < 8; i++) {
          if (isSensorActive[i] && (currentTime - lastHitTimeMs[i] > 500)) {
            deactivateSensorPin(i);
          }
        }
      } else if (data >= 0x41 && data <= 0x48) { // 'A' through 'H'
        // The Trackmate sends the time up to this moment just before the letter. If the CR of
        // that message got lost, its finished "digits LF" parts still belong before this lap.
        commitFinishedTimeParts();
        int pinIndex = data - 0x41;
        lastHitTimeMs[pinIndex] = now();
        int activeState = isNormallyClosedLaneSensors() ? 1 : 0;

        if (!isSensorActive[pinIndex]) {
          isSensorActive[pinIndex] = true;
          if (listener != null) {
            listener.onInterfaceEvent(
                InterfaceEvent.newBuilder()
                    .setDigitalPin(
                        InterfaceDigitalPinEvent.newBuilder()
                            .setInterfaceIndex(getInterfaceIndex())
                            .setPin(pinIndex)
                            .setIsDigital(true)
                            .setState(activeState))
                    .build());
          }
          if (config.lapPinBehaviors != null && pinIndex < config.lapPinBehaviors.size()) {
            Integer behavior = config.lapPinBehaviors.get(pinIndex);
            if (behavior != null) {
              triggerPinBehavior(behavior, activeState, pinIndex);
            }
          }
        }
      } else if (data == 0x57) { // 'W' Call button
        logger.info("Trackmate hardware sent call button signal (0x57 / 'W')");
        handleCallButton(-1, 1, 0); // Reset to unpressed state
        handleCallButton(-1, 0, 0); // Fire a state 0 (pressed) transition
      } else if (data >= 0x30 && data <= 0x39) { // '0' through '9'
        handleTimeDigit(data);
      } else {
        logger.error(
            "Trackmate Protocol received unhandled byte: 0x{} ('{}')",
            String.format("%02X", data),
            (char) data);
      }
    }
  }

  private void handleTimeDigit(byte data) {
    if (timeLength >= MAX_TIME_DIGITS) {
      timeInvalid = true;
      return;
    }
    timeDigits = timeDigits * 10 + (data - 0x30);
    timeLength++;
  }

  /** A LF ends one clock step ("digits LF"); the CR after it ends the whole message. */
  private void endTimePart() {
    if (timeLength == 0) {
      return;
    }
    if (timeInvalid || timeDigits > MAX_TIME_STEP_MS) {
      timeInvalid = true;
    } else {
      pendingTimeSteps.add(timeDigits);
    }
    timeDigits = 0;
    timeLength = 0;
  }

  private void commitTime() {
    endTimePart();
    if (timeInvalid) {
      // More than 4 digits or over 5 s cannot be a clock step: counting it would jump every
      // lane's clock, so the whole message is skipped.
      logger.error("Trackmate clock message is not a valid time step; skipped");
      resetTimeMessage();
      return;
    }
    commitFinishedTimeParts();
  }

  private void commitFinishedTimeParts() {
    if (timeInvalid) {
      return;
    }
    for (long ms : pendingTimeSteps) {
      // Trackmate time is in ms. hwLapTime uses microseconds.
      long timeUs = ms * 1000;
      logger.trace("Processed time message: {} ms", ms);
      for (int i = 0; i < getNumLanes(); i++) {
        hwLapTime[i].add(timeUs);
        hwSegmentTime[i].add(timeUs);
      }
    }
    pendingTimeSteps.clear();
  }

  private void resetTimeMessage() {
    pendingTimeSteps.clear();
    timeDigits = 0;
    timeLength = 0;
    timeInvalid = false;
  }

  private void deactivateSensorPin(int pinIndex) {
    isSensorActive[pinIndex] = false;
    int inactiveState = isNormallyClosedLaneSensors() ? 0 : 1;
    if (listener != null) {
      listener.onInterfaceEvent(
          InterfaceEvent.newBuilder()
              .setDigitalPin(
                  InterfaceDigitalPinEvent.newBuilder()
                      .setInterfaceIndex(getInterfaceIndex())
                      .setPin(pinIndex)
                      .setIsDigital(true)
                      .setState(inactiveState))
              .build());
    }
    if (config.lapPinBehaviors != null && pinIndex < config.lapPinBehaviors.size()) {
      Integer behavior = config.lapPinBehaviors.get(pinIndex);
      if (behavior != null) {
        triggerPinBehavior(behavior, inactiveState, pinIndex);
      }
    }
  }

  private void clearSensorStates() {
    for (int i = 0; i < 8; i++) {
      if (isSensorActive[i]) {
        deactivateSensorPin(i);
      }
      lastHitTimeMs[i] = 0;
    }
  }

  @Override
  protected void sendTimeReset() {
    // For Trackmate, we reset local timer variables when starting.
    // Preserve isSensorActive/lastHitTimeMs across timer resets (such as yellow-flag
    // restarts): a parked car keeps emitting its lane byte every ~256ms, so clearing
    // isSensorActive here causes a false OUT_PITS and a phantom lap on the next repeat.
    for (int i = 0; i < getNumLanes(); i++) {
      hwLapTime[i].reset();
      hwSegmentTime[i].reset();
    }
  }

  @Override
  public void startTimer() {
    super.startTimer();
    logger.info("Starting timer (software timer only, hardware timer started at initialization)");
    // Do not send START_COMMAND here, as it's already sent during initialization
    // and sending it again can cause Trackmate to drop sensor readings.
  }

  @Override
  public void setMainPower(boolean on) {
    super.setMainPower(on);
    byte command;
    if (config.normallyClosedRelays) {
      command =
          on ? MAIN_POWER_ON_COMMAND : MAIN_POWER_OFF_COMMAND; // 'R' for ON, 'E' for OFF in NO mode
    } else {
      command =
          on ? MAIN_POWER_OFF_COMMAND : MAIN_POWER_ON_COMMAND; // 'E' for ON, 'R' for OFF in NC mode
    }
    logger.info(
        "Setting main power. Requested ON: {}, NC: {}, Command: {} (0x{})",
        on,
        config.normallyClosedRelays,
        (char) command,
        String.format("%02X", command));
    writeData(new byte[] {command, TERMINATOR_LF});
  }

  @Override
  public void forceMainPower(boolean on) {
    setMainPower(on);
  }

  @Override
  public void setLanePower(boolean on, int lane) {
    if (lane < 0) {
      for (int i = 0; i < getNumLanes(); i++) {
        super.setLanePower(on, i);
      }
    } else {
      super.setLanePower(on, lane);
    }
    int bitmask = 0;
    for (int i = 0; i < getNumLanes(); i++) {
      Boolean lanePower = lastLanePower.get(i);
      boolean lanePowerOn = lanePower != null && lanePower;
      if (lanePowerOn) {
        bitmask |= (1 << i);
      }
    }
    boolean normallyClosed = config.normallyClosedRelays;
    // Use the complementary command ('n' for NO, 'f' for NC) with bitwise-inverted
    // 8-bit mask so all-off (bitmask 0) transmits 255 instead of 0. When all 8 lanes are ON
    // (wireBitmask == 0) or only lane 0 is OFF (wireBitmask == 1), flip back to the normal command
    // with the uninverted mask (255 or 254) because Trackmate hardware ignores lanes 1-7 when
    // sent 'f0', 'f1', or 'n0'.
    byte commandPrefix = normallyClosed ? (byte) 0x66 : (byte) 0x6E; // 'f' or 'n'
    int wireBitmask = (~bitmask) & 0xFF;
    if (wireBitmask <= 1) {
      commandPrefix = normallyClosed ? (byte) 0x6E : (byte) 0x66;
      wireBitmask = bitmask & 0xFF;
    }

    String bitmaskStr = Integer.toString(wireBitmask);
    byte[] bitmaskBytes = bitmaskStr.getBytes(StandardCharsets.US_ASCII);
    String bitmaskBin = String.format("%8s", Integer.toBinaryString(wireBitmask)).replace(' ', '0');
    logger.info(
        "Setting lane power. Requested ON: {}, 0-based LaneIndex: {}, NC: {}, Command: {}, Bitmask: {} (0x{}, bin: {})",
        on,
        lane,
        normallyClosed,
        (char) commandPrefix,
        bitmaskStr,
        String.format("%02X", wireBitmask),
        bitmaskBin);

    byte[] message = new byte[1 + bitmaskBytes.length + 1];
    message[0] = commandPrefix;
    System.arraycopy(bitmaskBytes, 0, message, 1, bitmaskBytes.length);
    message[message.length - 1] = TERMINATOR_LF;

    writeData(message);
  }

  @Override
  public void forceLanePower(boolean on, int lane) {
    setLanePower(on, lane);
  }

  @Override
  public void setRaceState(RaceState state, RaceFlag flag, double countdown) {
    // Optional: map to some trackmate functionality if supported
  }

  @Override
  protected boolean isNormallyClosedLaneSensors() {
    return config.normallyClosedLaneSensors;
  }

  @Override
  protected boolean isNormallyClosedRelays() {
    return config.normallyClosedRelays;
  }

  @Override
  protected ArduinoConfig.LapPinPitBehavior getLapPinPitBehavior() {
    return config.lapPinPitBehavior != null
        ? config.lapPinPitBehavior
        : ArduinoConfig.LapPinPitBehavior.NONE;
  }

  @Override
  protected boolean useLapsForSegments() {
    return false;
  }

  @Override
  protected double getHardwareDebounceUs() {
    return 0; // Trackmate does debounce in hardware
  }

  @Override
  public boolean hasPitInConfigured(int laneIndex) {
    if (config == null || config.lapPinBehaviors == null) {
      return false;
    }
    int pitIn = PinBehavior.BEHAVIOR_PIT_IN_BASE_VALUE + laneIndex;
    int pitInOut = PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE + laneIndex;
    return config.lapPinBehaviors.contains(pitIn) || config.lapPinBehaviors.contains(pitInOut);
  }

  private void syncActivePinsToPitManager() {
    if (config == null || config.lapPinBehaviors == null || pitManager == null) {
      return;
    }
    ArduinoConfig.LapPinPitBehavior pitBehavior = getLapPinPitBehavior();
    for (int i = 0; i < Math.min(8, config.lapPinBehaviors.size()); i++) {
      if (!isSensorActive[i]) {
        continue;
      }
      Integer behavior = config.lapPinBehaviors.get(i);
      if (behavior == null) {
        continue;
      }
      if (behavior >= PinBehavior.BEHAVIOR_LAP_BASE_VALUE
          && behavior < PinBehavior.BEHAVIOR_SEGMENT_BASE_VALUE) {
        if (pitBehavior != null && pitBehavior != ArduinoConfig.LapPinPitBehavior.NONE) {
          int lane = behavior - PinBehavior.BEHAVIOR_LAP_BASE_VALUE;
          pitManager.handleLapPinPit(lane, pitBehavior, true);
        }
      } else if (behavior >= PinBehavior.BEHAVIOR_PIT_IN_BASE_VALUE
          && behavior < PinBehavior.BEHAVIOR_PIT_OUT_BASE_VALUE) {
        int lane = behavior - PinBehavior.BEHAVIOR_PIT_IN_BASE_VALUE;
        pitManager.handlePitIn(lane, true);
      } else if (behavior >= PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE
          && behavior < PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE + 1000) {
        int lane = behavior - PinBehavior.BEHAVIOR_PIT_IN_OUT_BASE_VALUE;
        pitManager.handlePitInOut(lane, true);
      }
    }
  }

  @Override
  public void initializeHardwareState() {
    super.initializeHardwareState();
    syncActivePinsToPitManager();
    if (config != null && config.hasPerLaneRelays) {
      byte command = config.normallyClosedRelays ? MAIN_POWER_ON_COMMAND : MAIN_POWER_OFF_COMMAND;
      writeData(new byte[] {command, TERMINATOR_LF});
    }
  }

  @Override
  public boolean hasPerLaneRelays() {
    return config != null && config.hasPerLaneRelays;
  }

  @Override
  public boolean hasMainRelay() {
    return config != null && !config.hasPerLaneRelays;
  }

  @Override
  protected boolean requiresDtrRts() {
    return false;
  }

  @Override
  protected boolean requiresHeartbeat() {
    return true;
  }
}
