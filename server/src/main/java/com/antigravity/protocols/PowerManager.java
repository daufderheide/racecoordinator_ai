package com.antigravity.protocols;

import java.util.Arrays;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class PowerManager {

  private static final Logger logger = LoggerFactory.getLogger(PowerManager.class);

  private static final class ProtocolState {

    boolean requestedMainPower = false;
    boolean currentMainPower = false;
    boolean firstMainPower = true;

    // Per lane
    final boolean[] requestedLanePower;
    final boolean[] currentLanePower;
    final boolean[] firstLanePower;

    public ProtocolState(int numLanes) {
      this.requestedLanePower = new boolean[numLanes];
      Arrays.fill(this.requestedLanePower, false);
      this.currentLanePower = new boolean[numLanes];
      Arrays.fill(this.currentLanePower, false);
      this.firstLanePower = new boolean[numLanes];
      Arrays.fill(this.firstLanePower, true);
    }
  }

  private final ProtocolDelegate delegate;
  private final int numLanes;

  // State of each protocols main and per lane relays.
  private final ProtocolState[] protocolStates;

  public PowerManager(ProtocolDelegate delegate) {
    this.delegate = delegate;
    this.numLanes = delegate.getNumLanes();

    this.protocolStates = new ProtocolState[delegate.getProtocols().size()];
    for (int i = 0; i < this.protocolStates.length; i++) {
      this.protocolStates[i] = new ProtocolState(numLanes);
    }
  }

  private boolean isWarmup = false;

  public void setWarmup(boolean warmup) {
    if (this.isWarmup != warmup) {
      logger.info("PowerManager.setWarmup: warmup changed from {} to {}", this.isWarmup, warmup);
      this.isWarmup = warmup;
      syncPower();
    }
  }

  public void reset() {
    this.isWarmup = false;
    for (ProtocolState state : protocolStates) {
      state.requestedMainPower = false;
      state.currentMainPower = false;
      state.firstMainPower = true;
      Arrays.fill(state.requestedLanePower, false);
      Arrays.fill(state.currentLanePower, false);
      Arrays.fill(state.firstLanePower, true);
    }
  }

  private void syncPower() {
    List<IProtocol> protocols = this.delegate.getProtocols();
    for (int i = 0; i < protocols.size(); i++) {
      IProtocol protocol = protocols.get(i);
      ProtocolState state = this.protocolStates[i];
      if (protocol.hasMainRelay()) {
        boolean targetMainPower = isWarmup || state.requestedMainPower;
        if (state.firstMainPower || state.currentMainPower != targetMainPower) {
          protocol.setMainPower(targetMainPower);
          state.firstMainPower = false;
          state.currentMainPower = targetMainPower;
          logger.info(
              "Main Power set to {} for protocol {} (targetMainPower={}, isWarmup={}, requestedOn={})",
              targetMainPower ? "ON" : "OFF",
              i,
              targetMainPower,
              isWarmup,
              state.requestedMainPower);
        }
      } else {
        state.currentMainPower = isWarmup || state.requestedMainPower;
      }

      if (protocol.hasPerLaneRelays()) {
        for (int lane = 0; lane < numLanes; lane++) {
          boolean effectivePower = isWarmup || state.requestedLanePower[lane];
          if (state.firstLanePower[lane] || effectivePower != state.currentLanePower[lane]) {
            protocol.setLanePower(effectivePower, lane);
            state.firstLanePower[lane] = false;
            state.currentLanePower[lane] = effectivePower;
            logger.debug(
                "Lane Power set to {} for lane {} (protocol {})",
                effectivePower ? "ON" : "OFF",
                lane + 1,
                i);
          }
        }
      }
    }
  }

  public void setMainPower(boolean on) {
    List<IProtocol> protocols = this.delegate.getProtocols();
    for (int i = 0; i < protocols.size(); i++) {
      IProtocol protocol = protocols.get(i);
      ProtocolState state = this.protocolStates[i];
      state.requestedMainPower = on;
      if (protocol.hasMainRelay()) {
        boolean targetMainPower = isWarmup || on;
        if (state.firstMainPower || state.currentMainPower != targetMainPower) {
          protocol.setMainPower(targetMainPower);
          state.firstMainPower = false;
          state.currentMainPower = targetMainPower;
          logger.info(
              "Main Power set to {} for protocol {} (targetMainPower={}, isWarmup={}, requestedOn={})",
              targetMainPower ? "ON" : "OFF",
              i,
              targetMainPower,
              isWarmup,
              on);
        }
      } else {
        state.currentMainPower = isWarmup || on;
      }
    }
  }

  public void forceMainPower(boolean on) {
    List<IProtocol> protocols = this.delegate.getProtocols();
    for (int i = 0; i < protocols.size(); i++) {
      IProtocol protocol = protocols.get(i);
      ProtocolState state = this.protocolStates[i];
      state.requestedMainPower = on;
      if (protocol.hasMainRelay()) {
        boolean targetMainPower = on;
        protocol.forceMainPower(targetMainPower);
        state.firstMainPower = false;
        state.currentMainPower = targetMainPower;
        logger.info(
            "Force Main Power set to {} for protocol {} (targetMainPower={}, requestedOn={})",
            targetMainPower ? "ON" : "OFF",
            i,
            targetMainPower,
            on);
      } else {
        state.currentMainPower = on;
      }
    }
  }

  public void setLanePower(boolean on, int lane) {
    if (lane < 0) {
      for (int i = 0; i < numLanes; i++) {
        setLanePower(on, i);
      }
      return;
    }
    if (lane >= numLanes) {
      return;
    }

    List<IProtocol> protocols = this.delegate.getProtocols();
    for (int i = 0; i < protocols.size(); i++) {
      IProtocol protocol = protocols.get(i);
      ProtocolState state = this.protocolStates[i];
      state.requestedLanePower[lane] = on;
      if (protocol.hasPerLaneRelays()) {
        boolean effectivePower = isWarmup || on;
        if (state.firstLanePower[lane] || effectivePower != state.currentLanePower[lane]) {
          protocol.setLanePower(effectivePower, lane);
          state.firstLanePower[lane] = false;
          state.currentLanePower[lane] = effectivePower;
          logger.debug(
              "Lane Power set to {} for lane {} (protocol {})",
              effectivePower ? "ON" : "OFF",
              lane + 1,
              i);
        }
      }
    }
  }

  public void forceLanePower(boolean on, int lane) {
    if (lane < 0) {
      for (int i = 0; i < numLanes; i++) {
        forceLanePower(on, i);
      }
      return;
    }
    if (lane >= numLanes) {
      return;
    }

    List<IProtocol> protocols = this.delegate.getProtocols();
    for (int i = 0; i < protocols.size(); i++) {
      IProtocol protocol = protocols.get(i);
      ProtocolState state = this.protocolStates[i];
      state.requestedLanePower[lane] = on;
      if (protocol.hasPerLaneRelays()) {
        boolean effectivePower = on;
        protocol.forceLanePower(effectivePower, lane);
        state.firstLanePower[lane] = false;
        state.currentLanePower[lane] = effectivePower;
        logger.info(
            "Force Lane Power set to {} for lane {} (protocol {})",
            effectivePower ? "ON" : "OFF",
            lane + 1,
            i);
      }
    }
  }
}
