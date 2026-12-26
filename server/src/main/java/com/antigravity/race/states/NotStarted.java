package com.antigravity.race.states;

import com.antigravity.converters.HeatConverter;
import com.antigravity.models.HeatRotationType;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.CarData;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class NotStarted implements IRaceState {
  private static final Logger logger = LoggerFactory.getLogger(NotStarted.class);

  public boolean isWarmupActive(Race race) {
    Race targetRace = race != null ? race : this.race;
    if (targetRace == null || targetRace.getRaceModel() == null) {
      return false;
    }
    if (targetRace.isAutoStartFired()) {
      return false;
    }
    double remaining = targetRace.getAutoStartRemaining();
    if (remaining <= 0) {
      return false;
    }
    double autoStartTime = targetRace.getRaceModel().getAutoStartTime();
    double autoStartWarmupTime = targetRace.getRaceModel().getAutoStartWarmupTime();
    if (autoStartWarmupTime <= 0) {
      return false;
    }
    double elapsed = autoStartTime - remaining;
    return elapsed <= autoStartWarmupTime;
  }

  @Override
  public RaceFlag getFlagType(Race race) {
    if (race == null) return RaceFlag.RED;

    if (isWarmupActive(race)) {
      return IRaceState.resolveRaceFlag(race, "flag.warmup", RaceFlag.GREEN_YELLOW);
    }

    return IRaceState.resolveRaceFlag(race, "flag.not_started", RaceFlag.RED);
  }

  private ScheduledExecutorService scheduler;
  private ScheduledFuture<?> timerHandle;
  private volatile Thread tickerThread;
  private Race race;
  private HeatExecutionManager executionManager;

  @Override
  public void enter(Race race) {
    double autoStartTime = race.getRaceModel() != null ? race.getRaceModel().getAutoStartTime() : 0;
    double autoStartWarmupTime =
        race.getRaceModel() != null ? race.getRaceModel().getAutoStartWarmupTime() : 0;
    boolean isHot = race.getRaceModel() != null && race.getRaceModel().isHotStart();
    logger.info(
        "NotStarted state entered: autoStartTime={}, autoStartWarmupTime={}, isHotStart={}",
        autoStartTime,
        autoStartWarmupTime,
        isHot);
    this.race = race;
    if (race.getCurrentHeat() != null && race.getCurrentHeat().isEmpty()) {
      logger.info(
          "NotStarted.enter(): Current heat {} has no drivers. Automatically skipping.",
          race.getCurrentHeat().getHeatNumber());
      Common.advanceToNextHeat(race);
      return;
    }
    race.setHasRacedInCurrentHeat(false);
    race.prepareHeat();

    if (autoStartTime > 0 && !race.isAutoStartFired()) {
      race.setAutoStartRemaining(autoStartTime);
    }

    race.initializeHardwareState();
    this.executionManager = race.getHeatExecutionManager();

    RaceFlag initialFlag = getFlagType(race);
    race.broadcastFlag(initialFlag);
    syncDriverFlags(race);

    if (autoStartTime > 0 && !race.isAutoStartFired()) {
      broadcastTime(race);
      startAutoStartTimer(race);
    } else {
      race.setAutoStartRemaining(0);
      broadcastTime(race);
    }
  }

  @Override
  public void exit(Race race) {
    logger.info("NotStarted state exited.");
    stopTimer();
    race.setAutoStartRemaining(0);
  }

  @Override
  public void nextHeat(Race race) {
    throw new IllegalStateException(
        "Cannot move to next heat from state: " + this.getClass().getSimpleName());
  }

  @Override
  public void start(Race race) {
    logger.info("NotStarted.start() called. Starting new race.");
    boolean wasWarmup = isWarmupActive(race);
    stopTimer();

    if (wasWarmup) {
      logger.info("NotStarted.start(): Warmup was active, resetting heat.");
      race.resetCurrentHeat();
    }

    race.changeState(new Starting());
  }

  @Override
  public void pause(Race race) {
    logger.info("NotStarted.pause() called. Terminating auto-start.");

    boolean wasWarmup = isWarmupActive(race);
    if (wasWarmup) {
      logger.info("NotStarted.pause(): Warmup was active, resetting heat.");
      race.resetCurrentHeat();
    }

    stopTimer();
    race.setAutoStartFired(true);
    race.clearAutoTimers();
    RaceFlag flag = getFlagType(race);
    race.broadcastFlag(flag);
    syncDriverFlags(race);
    race.updatePower();
    race.setRaceState(RaceState.NOT_STARTED, flag, 0);
    race.resetRaceTime();
    broadcastTime(race);
  }

  @Override
  public void restartHeat(Race race) {
    logger.info("NotStarted.restartHeat() called. Resetting current heat.");
    stopTimer();
    Common.resetAndEnterNotStarted(race);
  }

  @Override
  public void skipHeat(Race race) {
    logger.info("NotStarted.skipHeat() called. Skipping current heat and auto-advancing.");
    Common.advanceToNextHeat(race);
  }

  @Override
  public void deferHeat(Race race) {
    logger.info("NotStarted.deferHeat() called.");
    List<Heat> heats = race.getHeats();
    if (heats == null || heats.size() <= 1) {
      logger.info("NotStarted.deferHeat(): Not enough heats to defer.");
      return;
    }

    Heat currentHeat = race.getCurrentHeat();
    int currentIndex = heats.indexOf(currentHeat);

    // Move current heat to the end
    heats.remove(currentIndex);
    heats.add(currentHeat);

    // Update current heat to the one that was immediately after
    // Since we removed it, the next one is now at currentIndex (if it wasn't
    // already at the end)
    // Actually, the prompt says "The current heat should be updated to the heat
    // that was immediately after the current heat"
    // If we move heat N to the end, heat N+1 becomes the new current heat.
    race.setCurrentHeat(heats.get(currentIndex));

    // Update heat numbers for all heats to reflect their new order
    for (int i = 0; i < heats.size(); i++) {
      heats.get(i).setHeatNumber(i + 1);
    }

    // Broadcast partial update
    Set<String> sentObjectIds = new HashSet<>();
    com.antigravity.proto.Race raceUpdate = // fqn-collision
        com.antigravity.proto.Race.newBuilder() // fqn-collision
            .addAllHeats(
                heats.stream()
                    .map(h -> HeatConverter.toProto(h, sentObjectIds))
                    .collect(Collectors.toList()))
            .setCurrentHeat(HeatConverter.toProto(race.getCurrentHeat(), sentObjectIds))
            .setTotalTrackCalls(race.getTotalTrackCalls())
            .build();

    RaceData raceDataMsg = RaceData.newBuilder().setRace(raceUpdate).build();

    race.broadcast(raceDataMsg);
  }

  private boolean isWarmupLapCountingAllowed(Race race) {
    Race targetRace = race != null ? race : this.race;
    return targetRace == null
        || targetRace.getRaceModel() == null
        || targetRace.getRaceModel().isAllowWarmupLapCounting();
  }

  @Override
  public boolean onLap(int lane, double lapTime, int interfaceId, boolean isDrift) {
    if (this.race == null) {
      return false;
    }

    if (isWarmupActive(race)) {
      if (!isWarmupLapCountingAllowed(race)) {
        logger.debug("NotStarted: Warmup lap ignored (allowWarmupLapCounting=false).");
        return false;
      }
      logger.debug("NotStarted: Warmup lap detected, delegating to executor.");
      return executionManager.onLap(
          lane,
          lapTime,
          interfaceId,
          true,
          false,
          false,
          true); // ignoreTeamLimits = true, checkFinish = false, isDrift = false, isWarmup = true
    }
    return false;
  }

  @Override
  public void onSegment(int lane, double segmentTime, int interfaceId) {
    if (this.race == null) {
      return;
    }

    if (isWarmupActive(race)) {
      if (!isWarmupLapCountingAllowed(race)) {
        logger.debug("NotStarted: Warmup segment ignored (allowWarmupLapCounting=false).");
        return;
      }
      logger.debug("NotStarted: Warmup segment detected, delegating to executor.");
      executionManager.onSegment(lane, segmentTime, interfaceId);
    }
  }

  @Override
  public void onCarData(CarData carData) {
    if (this.race == null) {
      return;
    }

    executionManager.handlePitDetection(carData);
    if (executionManager.isDigitalFuelEnabled()) {
      executionManager.handleDigitalFuelCarData(carData);
    }

    int lane = carData.getLane();
    // Broadcast the CarData to clients
    com.antigravity.proto.CarData.Builder dataBuilder = // fqn-collision
        com.antigravity.proto.CarData.newBuilder() // fqn-collision
            .setLane(carData.getLane())
            .setControllerThrottlePct(carData.getControllerThrottlePCT())
            .setCarThrottlePct(carData.getCarThrottlePCT())
            .setLocation(carData.getLocation().getValue())
            .setLocationId(carData.getLocationId())
            .setIsRefueling(executionManager.getIsRefueling()[lane])
            .setCanRefuel(carData.getCanRefuel());

    if (race.getCurrentHeat() != null && race.getCurrentHeat().getDrivers() != null) {
      if (lane >= 0 && lane < race.getCurrentHeat().getDrivers().size()) {
        DriverHeatData driverData = race.getCurrentHeat().getDrivers().get(lane);
        if (driverData != null) {
          driverData.setCurrentLocation(carData.getLocation());
          driverData.setCanRefuel(carData.getCanRefuel());
          if (driverData.getDriver() != null) {
            dataBuilder.setFuelLevel(driverData.getDriver().getFuelLevel());
          }
          RaceFlag laneFlag = getLaneFlagType(race, lane);
          driverData.setFlag(laneFlag);
          dataBuilder.setFlag(laneFlag);
        }
      }
    }

    com.antigravity.proto.CarData protoCarData = dataBuilder.build(); // fqn-collision
    RaceData raceDataMsg = RaceData.newBuilder().setCarData(protoCarData).build();

    race.broadcast(raceDataMsg);
  }

  private void startAutoStartTimer(final Race race) {
    stopTimer();
    scheduler =
        Executors.newSingleThreadScheduledExecutor(
            r -> {
              Thread t = new Thread(r, "AutoStartTicker");
              t.setDaemon(true);
              tickerThread = t;
              return t;
            });
    final Runnable ticker = createTicker(race);
    timerHandle = scheduler.scheduleAtFixedRate(ticker, 0, 100, TimeUnit.MILLISECONDS);
  }

  private boolean isHardwareHealthy(Race race) {
    return race.getHardwareManager() == null
        || race.getHardwareManager().getProtocols() == null
        || race.getHardwareManager().getProtocols().isHealthy();
  }

  Runnable createTicker(final Race race) {
    return new Runnable() {
      long lastTime = 0;
      RaceFlag lastFlag = getFlagType(race);
      boolean warmupEnded = false;
      boolean waitingForInitialHealth = race.isFirstHeat() && !isHardwareHealthy(race);
      boolean loggedWaiting = false;

      @Override
      public void run() {
        try {
          if (race == null || race.isStopped() || race.isStateTransitionInProgress()) {
            return;
          }
          long now = System.nanoTime();
          if (waitingForInitialHealth) {
            if (!isHardwareHealthy(race)) {
              if (!loggedWaiting) {
                loggedWaiting = true;
                logger.info(
                    "NotStarted: Waiting for hardware to become healthy before starting auto-start countdown.");
              }
              return;
            }
            waitingForInitialHealth = false;
            lastTime = now;
            logger.info("NotStarted: Hardware is healthy. Starting auto-start countdown.");
            race.updatePower();
            race.syncRaceState(
                RaceState.NOT_STARTED, getFlagType(race), race.getAutoStartRemaining());
            broadcastTime(race);
            return;
          }

          if (lastTime == 0) {
            lastTime = now;
            return;
          }

          double delta = (now - lastTime) / 1_000_000_000.0;
          lastTime = now;

          double remaining = race.getAutoStartRemaining() - delta;

          // Handle warmup time power logic and refueling
          double autoStartTime = race.getRaceModel().getAutoStartTime();
          double autoStartWarmupTime = race.getRaceModel().getAutoStartWarmupTime();
          double elapsed = autoStartTime - Math.max(0, remaining);

          if (autoStartWarmupTime > 0 && elapsed <= autoStartWarmupTime) {
            // During warmup, process refueling and fuel usage
            executionManager.processTicker((float) delta);
          }

          if (remaining <= 0) {
            stopTimer();
            race.setAutoStartRemaining(0);
            race.setAutoStartFired(true);
            if (autoStartWarmupTime > 0 && !warmupEnded) {
              warmupEnded = true;
              logger.info("NotStarted: Warmup ended at race start. Resetting heat.");
              race.resetCurrentHeat();
            }
            if (!race.isModifyHeatsOpen()) {
              race.startRace();
            } else {
              logger.info(
                  "NotStarted: Auto-start timer expired while modify heats is open; waiting for manual start.");
            }
          } else {
            race.setAutoStartRemaining(remaining);

            if (autoStartWarmupTime > 0 && elapsed > autoStartWarmupTime && !warmupEnded) {
              warmupEnded = true;
              logger.info("NotStarted: Warmup ended. Resetting heat.");
              race.resetCurrentHeat();
              RaceFlag flag = getFlagType(race);
              race.broadcastFlag(flag);
              race.updatePower();
              lastFlag = flag;
            }

            RaceFlag currentFlag = getFlagType(race);
            if (currentFlag != lastFlag) {
              logger.info("Auto-start flag changed to: {}", currentFlag);
              race.broadcastFlag(currentFlag);
              race.updatePower();
              lastFlag = currentFlag;
            }

            if (race.isStopped() || race.isStateTransitionInProgress()) {
              return;
            }
            race.syncRaceState(RaceState.NOT_STARTED, currentFlag, remaining);
            broadcastTime(race);
          }
        } catch (Exception e) {
          logger.error("Error in auto-start ticker", e);
        }
      }
    };
  }

  private void stopTimer() {
    ScheduledFuture<?> handle = timerHandle;
    ScheduledExecutorService exec = scheduler;
    Thread activeTicker = tickerThread;
    timerHandle = null;
    scheduler = null;
    tickerThread = null;
    Common.shutdownTimer(handle, exec, activeTicker);
  }

  private void broadcastTime(Race race) {
    race.broadcastTime();
  }

  @Override
  public void onCallbutton(Race race, int lane) {
    if (race.getAutoStartRemaining() > 0) {
      logger.info("NotStarted.onCallbutton() called. Aborting auto-start timer.");
      pause(race);
    } else {
      logger.info("NotStarted.onCallbutton() called. Starting race.");
      race.startRace();
    }
  }

  @Override
  public boolean canChangeLane(Race race) {
    if (race == null || race.getRaceModel() == null) return false;
    HeatRotationType type = race.getRaceModel().getHeatRotationType();
    return type == HeatRotationType.SingleHeat
        || type == HeatRotationType.SingleHeatSolo
        || type == HeatRotationType.SingleHeatSoloAllLanes
        || type == HeatRotationType.SingleHeatSoloAllLanesAccumulate;
  }
}
