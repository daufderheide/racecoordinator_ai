package com.antigravity.race.states;

import com.antigravity.converters.HeatConverter;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.CarData;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Common {
  private static final Logger logger = LoggerFactory.getLogger(Common.class);

  /**
   * Synchronizes pit detection and broadcasts telemetry while the race is in a non-racing state
   * (such as Paused or Starting) so pit exits or entries occurring during a track call or restart
   * countdown are never dropped.
   */
  public static void handleStoppedStateCarData(Race race, IRaceState state, CarData carData) {
    if (race == null || carData == null) {
      return;
    }

    HeatExecutionManager executionManager = race.getHeatExecutionManager();
    if (executionManager != null) {
      executionManager.handlePitDetection(carData);
    }

    int lane = carData.getLane();
    com.antigravity.proto.CarData.Builder dataBuilder = // fqn-collision
        com.antigravity.proto.CarData.newBuilder() // fqn-collision
            .setLane(lane)
            .setControllerThrottlePct(carData.getControllerThrottlePCT())
            .setCarThrottlePct(carData.getCarThrottlePCT())
            .setLocation(carData.getLocation().getValue())
            .setLocationId(carData.getLocationId())
            .setCanRefuel(carData.getCanRefuel());

    boolean[] refueling = executionManager != null ? executionManager.getIsRefueling() : null;
    if (refueling != null && lane >= 0 && lane < refueling.length) {
      dataBuilder.setIsRefueling(refueling[lane]);
    }

    if (race.getCurrentHeat() != null && race.getCurrentHeat().getDrivers() != null) {
      if (lane >= 0 && lane < race.getCurrentHeat().getDrivers().size()) {
        DriverHeatData driverData = race.getCurrentHeat().getDrivers().get(lane);
        if (driverData != null) {
          driverData.setCurrentLocation(carData.getLocation());
          driverData.setCanRefuel(carData.getCanRefuel());
          if (driverData.getDriver() != null) {
            dataBuilder.setFuelLevel(driverData.getDriver().getFuelLevel());
          }
          if (state != null) {
            RaceFlag laneFlag = state.getLaneFlagType(race, lane);
            driverData.setFlag(laneFlag);
            dataBuilder.setFlag(laneFlag);
          }
        }
      }
    }

    com.antigravity.proto.CarData protoCarData = dataBuilder.build(); // fqn-collision
    RaceData raceDataMsg = RaceData.newBuilder().setCarData(protoCarData).build();
    race.broadcast(raceDataMsg);
  }

  public static boolean handleDriftLap(
      Race race,
      long stateStartTimeMillis,
      String stateName,
      int lane,
      double lapTime,
      int interfaceId,
      Runnable onLapCounted) {
    if (race != null && race.getRaceModel() != null) {
      double driftTime = race.getRaceModel().getDriftTime();
      if (driftTime > 0) {
        long elapsedMillis = System.currentTimeMillis() - stateStartTimeMillis;
        if (elapsedMillis <= driftTime * 1000) {
          logger.info(
              "{}: Counting lap during drift time. Elapsed: {}ms, Drift: {}ms",
              stateName,
              elapsedMillis,
              (driftTime * 1000));
          if (race.getHeatExecutionManager() != null) {
            boolean counted =
                race.getHeatExecutionManager().onLap(lane, lapTime, interfaceId, false, true, true);
            if (counted && onLapCounted != null) {
              onLapCounted.run();
            }
            return counted;
          }
        } else {
          logger.info(
              "{}: Drift time expired. Lap ignored. Elapsed: {}ms, Drift: {}ms",
              stateName,
              elapsedMillis,
              (driftTime * 1000));
        }
      }
    }
    return false;
  }

  private static int findNextActiveHeat(List<Heat> heats, int currentIndex) {
    if (heats != null) {
      for (int i = currentIndex + 1; i < heats.size(); i++) {
        if (heats.get(i).getActiveDriverCount() > 0) {
          return i;
        }
      }
    }
    return -1;
  }

  public static boolean isAutoAdvanceWarmupActive(Race race) {
    if (race == null || race.getRaceModel() == null) {
      return false;
    }
    if (race.isAutoAdvanceFired()) {
      return false;
    }
    double warmupTime = race.getRaceModel().getAutoAdvanceWarmupTime();
    if (warmupTime <= 0) {
      return false;
    }
    double remaining = race.getAutoAdvanceRemaining();
    return remaining > 0 && remaining <= warmupTime;
  }

  public static Runnable createAutoAdvanceTicker(
      final Race race,
      final IRaceState state,
      final RaceState protoState,
      final java.util.function.Predicate<Race> warmupCheck,
      final Runnable onExpire) {
    return new Runnable() {
      long lastTime = 0;
      RaceFlag lastFlag = state.getFlagType(race);
      boolean lastWarmup = warmupCheck.test(race);

      @Override
      public void run() {
        try {
          if (race == null || race.isStopped() || race.isStateTransitionInProgress()) {
            return;
          }
          long now = System.nanoTime();
          if (lastTime == 0) {
            lastTime = now;
            return;
          }

          double delta = (now - lastTime) / 1_000_000_000.0;
          lastTime = now;

          double remaining = race.getAutoAdvanceRemaining() - delta;
          if (remaining <= 0) {
            onExpire.run();
          } else {
            race.setAutoAdvanceRemaining(remaining);

            boolean currentWarmup = warmupCheck.test(race);
            RaceFlag currentFlag = state.getFlagType(race);
            if (currentWarmup != lastWarmup || currentFlag != lastFlag) {
              if (currentWarmup != lastWarmup) {
                logger.info("Auto-advance warmup/cooldown changed to: {}", currentWarmup);
              }
              if (currentFlag != lastFlag) {
                logger.info("Auto-advance flag changed to: {}", currentFlag);
              }
              lastWarmup = currentWarmup;
              lastFlag = currentFlag;
              state.syncDriverFlags(race);
              race.broadcastFlag(currentFlag);
              race.updatePower();
              race.broadcast(race.createSnapshot());
            }

            if (race.isStopped() || race.isStateTransitionInProgress()) {
              return;
            }
            race.syncRaceState(protoState, currentFlag, remaining);
            race.broadcastTime();
          }
        } catch (Exception e) {
          logger.error("Error in auto-advance ticker", e);
        }
      }
    };
  }

  public static void resetAndEnterNotStarted(Race race) {
    // Reset heat data and auto-timer flags before re-entering NotStarted so
    // NotStarted.enter() initializes hardware and arms auto-start from clean state.
    race.resetCurrentHeat();
    race.setAutoStartFired(false);
    race.setAutoAdvanceFired(false);
    race.changeState(new NotStarted());
  }

  public static void advanceToNextHeat(Race race) {
    List<Heat> heats = race.getHeats();
    Heat currentHeat = race.getCurrentHeat();
    int currentIndex = heats != null ? heats.indexOf(currentHeat) : -1;

    if (currentHeat != null) {
      currentHeat.setStarted(true);
    }

    if (currentHeat != null && currentHeat.isStepUpBoundary() && race.getHeatManager() != null) {
      race.getHeatManager().handleStepUpAdvancement(currentHeat);
    }

    int nextIndex = findNextActiveHeat(heats, currentIndex);
    if (nextIndex == -1 && race.isUnlimitedHeats() && race.appendUnlimitedPass() > 0) {
      // Unlimited heats: the rotation ran out, so start the next pass.
      heats = race.getHeats();
      nextIndex = findNextActiveHeat(heats, currentIndex);
    }

    if (nextIndex != -1) {
      race.setCurrentHeat(heats.get(nextIndex));
      race.resetRaceTime();
      race.prepareHeat();
      race.setAutoStartFired(false);
      race.setAutoAdvanceFired(false);
      race.changeState(new NotStarted());
      race.updateAndBroadcastOverallStandings();

      // Optimized update: send currentHeat and all heats
      Set<String> sentObjectIds = new HashSet<>();
      if (race.getDrivers() != null) {
        for (RaceParticipant p : race.getDrivers()) {
          sentObjectIds.add(HeatConverter.PARTICIPANT_PREFIX + p.getObjectId());
        }
      }

      com.antigravity.proto.Race raceProto = // fqn-collision
          com.antigravity.proto.Race.newBuilder() // fqn-collision
              .setCurrentHeat(HeatConverter.toProto(race.getCurrentHeat(), sentObjectIds))
              .setTotalTrackCalls(race.getTotalTrackCalls())
              .addAllHeats(
                  heats.stream()
                      .map(h -> HeatConverter.toProto(h, sentObjectIds))
                      .collect(Collectors.toList()))
              .build();

      race.broadcast(RaceData.newBuilder().setRace(raceProto).build());
      ClientSubscriptionManager.getInstance().autoSave(race);
    } else {
      race.changeState(new RaceOver());
    }
  }

  /**
   * Cancels a state ticker handle and shuts down its executor, awaiting termination when called
   * from outside the ticker thread so no in-flight tick can outlive a state exit or race stop.
   */
  public static void shutdownTimer(
      ScheduledFuture<?> timerHandle, ScheduledExecutorService exec, Thread activeTicker) {
    if (timerHandle != null) {
      timerHandle.cancel(false);
    }
    if (exec != null) {
      exec.shutdown();
      if (Thread.currentThread() != activeTicker) {
        try {
          if (!exec.awaitTermination(500, TimeUnit.MILLISECONDS)) {
            exec.shutdownNow();
          }
        } catch (InterruptedException e) {
          Thread.currentThread().interrupt();
        }
      }
    }
  }
}
