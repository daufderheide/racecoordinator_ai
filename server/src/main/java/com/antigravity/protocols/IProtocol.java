package com.antigravity.protocols;

import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import java.util.List;
import java.util.concurrent.ScheduledExecutorService;

public interface IProtocol {

  void setRaceState(RaceState state, RaceFlag flag, double countdown);

  boolean open();

  void close();

  void clearLeds();

  boolean hasPerLaneRelays();

  boolean hasDigitalFuel();

  boolean hasMainRelay();

  void setListener(ProtocolListener listener);

  void startTimer();

  List<PartialTime> stopTimer();

  void setMainPower(boolean on);

  default void forceMainPower(boolean on) {
    setMainPower(on);
  }

  void setLanePower(boolean on, int lane);

  default void forceLanePower(boolean on, int lane) {
    setLanePower(on, lane);
  }

  // TODO(aufderheide): Think about getting rid of this and
  // getting it from somewhere else as needed.
  int getNumLanes();

  // RGB Led and external protocol support.
  void setHeatStandings(List<Integer> laneIndices);

  void setRefueling(int laneIndex, boolean isRefueling);

  void setFuelLevel(int laneIndex, double fuelLevel, double capacity);

  void setHeatProgress(double percentage);

  default void triggerLap(int laneIndex) {}

  default void setLapSensor(int laneIndex, boolean active) {}

  void setInterfaceIndex(int index);

  int getInterfaceIndex();

  boolean isHealthy();

  void initializeHardwareState();

  boolean hasPitInConfigured(int laneIndex);

  boolean isLaneInPits(int laneIndex);

  void setPitManager(PitManager pitManager);

  default ScheduledExecutorService getScheduler() {
    return null;
  }

  default boolean canManualStart() {
    return true;
  }

  default boolean canManualPause() {
    return true;
  }

  default boolean canManualRestart() {
    return true;
  }
}
