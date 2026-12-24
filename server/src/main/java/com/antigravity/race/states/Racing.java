package com.antigravity.race.states;

import com.antigravity.models.FuelOptions;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.models.HeatScoring.FinishMethod;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceFlag;
import com.antigravity.protocols.CarData;
import com.antigravity.protocols.PartialTime;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Racing implements IRaceState {

  private static final Logger logger = LoggerFactory.getLogger(Racing.class);

  private ScheduledExecutorService scheduler;
  private ScheduledFuture<?> timerHandle;
  private volatile Thread tickerThread;

  private Race race;
  private HeatExecutionManager executionManager;
  private boolean[] previousRefuelingState;
  private int[] previousFuelLevels;
  private double previousHeatProgress = -1.0;
  private RaceFlag previousFlag = RaceFlag.UNKNOWN_FLAG;
  private volatile boolean racingYellow;
  private volatile double restartCountdownRemaining;

  /** True while the heat runs under a caution (the RACING_YELLOW race state, #1260). */
  public boolean isRacingYellow() {
    return racingYellow;
  }

  /** True during the caution's countdown back to green (RACING_YELLOW_RESTART, #1260). */
  public boolean isRacingYellowRestart() {
    return racingYellow && restartCountdownRemaining > 0;
  }

  /** Seconds left until green, or 0 outside the countdown. */
  public double getRestartCountdownRemaining() {
    return isRacingYellowRestart() ? restartCountdownRemaining : 0.0;
  }

  @Override
  public RaceFlag getFlagType(Race race) {
    if (isRacingYellow()) return RaceFlag.CAUTION;
    if (race == null || race.getRaceModel() == null) return RaceFlag.GREEN;

    HeatScoring scoring = race.getRaceModel().getHeatScoring();
    if (scoring == null) return RaceFlag.GREEN;

    if (race.getCurrentHeat() == null) return RaceFlag.GREEN;
    List<DriverHeatData> heatDrivers = race.getCurrentHeat().getDrivers();
    if (heatDrivers == null) return RaceFlag.GREEN;

    // Checkered flag if any driver has finished (and race allows finishing)
    if (scoring.getAllowFinish() != null
        && scoring.getAllowFinish() != AllowFinish.None
        && scoring.getAllowFinish() != AllowFinish.NoneAutoSegments) {
      // For timed races, show checkered flag immediately when counter reaches 0
      if (scoring.getFinishMethod() == FinishMethod.Timed
          && scoring.getFinishValue() > 0
          && race.getRaceTime() <= 0) {
        return IRaceState.resolveRaceFlag(race, "flag.heat_finishing", RaceFlag.CHECKERED);
      }
      // For lap-based races, show checkered when any driver finishes
      for (int i = 0; i < heatDrivers.size(); i++) {
        DriverHeatData hd = heatDrivers.get(i);
        if (isDriverFinished(race, i, hd)) {
          return IRaceState.resolveRaceFlag(race, "flag.heat_finishing", RaceFlag.CHECKERED);
        }
      }
    }

    // White flag (1 lap to go) - only for Lap based races
    if (scoring.getFinishMethod() == FinishMethod.Lap) {
      long lapsToFinish = scoring.getFinishValue();
      boolean anyDriverOneLapToGo = false;
      for (DriverHeatData hd : heatDrivers) {
        if (hd != null
            && !hd.isEmptyParticipant()
            && !hd.isDisqualified()
            && DriverHeatData.isOneLapToGo(hd, lapsToFinish)) {
          anyDriverOneLapToGo = true;
          break;
        }
      }
      if (anyDriverOneLapToGo) {
        return IRaceState.resolveRaceFlag(race, "flag.one_lap_to_go", RaceFlag.WHITE);
      }
    }

    return IRaceState.resolveRaceFlag(race, "flag.racing", RaceFlag.GREEN);
  }

  @Override
  public void enter(Race race) {
    this.race = race;
    this.previousHeatProgress = -1.0;
    this.executionManager = race.getHeatExecutionManager();

    initializeTimedRaceTime(race);

    RaceFlag initialFlag = getFlagType(race);
    race.broadcastFlag(initialFlag);
    syncDriverFlags(race);
    this.previousFlag = initialFlag;

    initializeHeatStartTimeAndBroadcast(race);

    race.setHasRacedInCurrentHeat(true);
    race.clearAutoTimers();

    initializeFuelTracking(race);

    logger.info("Racing: Digital fuel enabled: {}", executionManager.isDigitalFuelEnabled());
    logger.info("Racing: Analog fuel enabled: {}", executionManager.isAnalogFuelEnabled());

    race.startProtocols();
    initializeFalseStartTimePenalties();
    startScheduler();
  }

  private void initializeTimedRaceTime(Race race) {
    HeatScoring scoring = race.getRaceModel().getHeatScoring();
    if (scoring != null && scoring.getFinishMethod() == FinishMethod.Timed) {
      if (!race.hasRacedInCurrentHeat() && race.getRaceTime() == 0) {
        race.addRaceTime((float) scoring.getFinishValue());
      }
    }
  }

  private void initializeHeatStartTimeAndBroadcast(Race race) {
    if (race.getStatistics().getStartTime() == null) {
      race.getStatistics().setStartTime(OffsetDateTime.now().toString());
      race.getStatistics().setStartMillis(System.currentTimeMillis());
    }
    if (race.getCurrentHeat() != null) {
      if (race.getCurrentHeat().getStatistics().getStartTime() == null) {
        race.getCurrentHeat().getStatistics().setStartTime(OffsetDateTime.now().toString());
        race.getCurrentHeat().getStatistics().setStartMillis(System.currentTimeMillis());
      }
      race.getCurrentHeat().setStarted(true);
      race.broadcastFuelLevels();
    }
  }

  private void initializeFuelTracking(Race race) {
    if (race.getTrack() != null && race.getTrack().getLanes() != null) {
      int laneCount = race.getTrack().getLanes().size();
      previousRefuelingState = new boolean[laneCount];
      previousFuelLevels = new int[laneCount];
      for (int i = 0; i < laneCount; i++) {
        previousFuelLevels[i] = -1;
      }
    }
  }

  private void startScheduler() {
    stopTimer();
    scheduler =
        Executors.newSingleThreadScheduledExecutor(
            r -> {
              Thread t = new Thread(r, "RacingTicker");
              t.setDaemon(true);
              tickerThread = t;
              return t;
            });
    timerHandle = scheduler.scheduleAtFixedRate(createTicker(), 0, 100, TimeUnit.MILLISECONDS);
  }

  private void stopTimer() {
    if (timerHandle != null) {
      timerHandle.cancel(false);
      timerHandle = null;
    }
    ScheduledExecutorService exec = scheduler;
    Thread activeTicker = tickerThread;
    scheduler = null;
    tickerThread = null;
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

  private Runnable createTicker() {
    return new Runnable() {
      long lastTime = 0;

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

          long intervalNs = now - lastTime;
          if (intervalNs > 200_000_000L) {
            logger.warn(
                "[PERF] Racing ticker delayed by {} ms", (intervalNs - 100_000_000L) / 1_000_000L);
          }

          float delta = (now - lastTime) / 1_000_000_000.0f;
          lastTime = now;

          executeTick(now, delta);
        } catch (Exception e) {
          logger.error("Error in Racing timer", e);
        }
      }
    };
  }

  private void executeTick(long now, float delta) {
    HeatScoring scoring = race.getRaceModel().getHeatScoring();
    long limit = scoring != null ? scoring.getFinishValue() : 0;
    boolean isTimed = scoring != null && scoring.getFinishMethod() == FinishMethod.Timed;
    boolean isInfiniteTimed = isTimed && limit <= 0;
    boolean dnfWasActive = executionManager != null && executionManager.isAllowFinishDnfActive();

    updateRaceTime(delta, isTimed, isInfiniteTimed);
    processRestartCountdown(delta);
    processFalseStartTimePenalties(delta);
    executionManager.processTicker(delta);
    syncRefuelingState();
    syncFuelLevels();

    boolean autoCrashDetected = !isRacingYellow() && executionManager.checkAutomatedCrashes(delta);
    if (autoCrashDetected
        && race.isCnlEnabled()
        && race.getCrashAndLearnOptions().isPauseHeatOnCrash()) {
      pause(race);
      return;
    }

    AllowFinish allowFinish = scoring != null ? scoring.getAllowFinish() : AllowFinish.None;
    boolean allFinished =
        checkFinishConditions(scoring, isTimed, isInfiniteTimed, allowFinish, limit);

    if (!allFinished && executionManager != null) {
      if (dnfWasActive) {
        if (executionManager.tickAllowFinishDnf(delta)) {
          allFinished = true;
        }
      } else if (isAllowFinishPhaseActive(scoring, isTimed, isInfiniteTimed, allowFinish)) {
        executionManager.startAllowFinishDnfTimerIfNeeded();
      }
    }

    updateHeatProgress(scoring, isInfiniteTimed);
    if (!allFinished) {
      updateFlagAndBroadcast();
    }

    long tickDurationNs = System.nanoTime() - now;
    if (tickDurationNs > 50_000_000L && !allFinished) {
      logger.warn("[PERF] Racing ticker execution took {} ms", tickDurationNs / 1_000_000L);
    }

    if (allFinished) {
      handleHeatFinish(allowFinish);
    }
  }

  private boolean isAllowFinishPhaseActive(
      HeatScoring scoring, boolean isTimed, boolean isInfiniteTimed, AllowFinish allowFinish) {
    if (scoring == null
        || allowFinish == null
        || allowFinish == AllowFinish.None
        || allowFinish == AllowFinish.NoneAutoSegments) {
      return false;
    }
    if (isTimed) {
      return !isInfiniteTimed && race.getRaceTime() <= 0;
    }
    return executionManager != null && executionManager.hasAnyNonDqFinishedDriver();
  }

  private void updateRaceTime(float delta, boolean isTimed, boolean isInfiniteTimed) {
    if (isTimed && !isInfiniteTimed) {
      race.addRaceTime(-delta);
    } else {
      race.addRaceTime(delta);
    }
  }

  private void syncRefuelingState() {
    boolean[] currentRefuelingState = executionManager.getIsRefueling();
    if (currentRefuelingState != null && previousRefuelingState != null) {
      for (int i = 0;
          i < Math.min(currentRefuelingState.length, previousRefuelingState.length);
          i++) {
        if (currentRefuelingState[i] != previousRefuelingState[i]) {
          race.setRefueling(i, currentRefuelingState[i]);
          previousRefuelingState[i] = currentRefuelingState[i];
        }
      }
    }
  }

  private boolean checkFinishConditions(
      HeatScoring scoring,
      boolean isTimed,
      boolean isInfiniteTimed,
      AllowFinish allowFinish,
      long limit) {
    if (scoring == null) {
      return false;
    }
    Set<Integer> finishedLanes = executionManager.getFinishedLanes();
    if (isTimed) {
      if (!isInfiniteTimed && race.getRaceTime() <= 0) {
        if (allowFinish == AllowFinish.SingleLapAutoSegments) {
          executionManager.capturePartialLapTimes();
        }
        race.resetRaceTime();
        if (allowFinish == AllowFinish.None || allowFinish == AllowFinish.NoneAutoSegments) {
          return true;
        }
        return finishedLanes.size() >= race.getCurrentHeat().getActiveDriverCount();
      }
      return false;
    }

    if (allowFinish == AllowFinish.None || allowFinish == AllowFinish.NoneAutoSegments) {
      if (race.getCurrentHeat().getDrivers() != null) {
        boolean allDq = true;
        int activeCount = 0;
        for (DriverHeatData driver : race.getCurrentHeat().getDrivers()) {
          if (driver != null && !driver.isEmptyParticipant()) {
            activeCount++;
            if (!driver.isDisqualified()) {
              allDq = false;
            }
            if (DriverHeatData.hasReachedLapTarget(driver, limit)) {
              return true;
            }
          }
        }
        if (activeCount > 0 && allDq) {
          return true;
        }
      }
      return false;
    }
    if (!isTimed && limit > 0 && race.getCurrentHeat().getDrivers() != null) {
      List<DriverHeatData> heatDrivers = race.getCurrentHeat().getDrivers();
      for (int i = 0; i < heatDrivers.size(); i++) {
        DriverHeatData driver = heatDrivers.get(i);
        if (driver != null
            && !driver.isEmptyParticipant()
            && !driver.isDisqualified()
            && !finishedLanes.contains(i)
            && DriverHeatData.hasReachedLapTarget(driver, limit)) {
          executionManager.checkAndMarkDriverFinished(driver, i);
        }
      }
    }
    return finishedLanes.size() >= race.getCurrentHeat().getActiveDriverCount();
  }

  private void updateHeatProgress(HeatScoring scoring, boolean isInfiniteTimed) {
    if (scoring == null) {
      return;
    }
    double currentProgress = 0;
    long limitValue = scoring.getFinishValue();
    if (limitValue > 0) {
      if (scoring.getFinishMethod() == FinishMethod.Timed) {
        currentProgress = Math.min(1.0, (limitValue - race.getRaceTime()) / (double) limitValue);
      } else {
        double maxLaps = 0.0;
        if (race.getCurrentHeat().getDrivers() != null) {
          for (DriverHeatData driver : race.getCurrentHeat().getDrivers()) {
            if (driver != null && !driver.isEmptyParticipant() && !driver.isDisqualified()) {
              maxLaps = Math.max(maxLaps, driver.getScoredLapCount());
            }
          }
        }
        currentProgress = Math.max(0.0, Math.min(1.0, maxLaps / limitValue));
      }
    } else if (isInfiniteTimed) {
      currentProgress = 0.0;
    }

    if (Math.abs(currentProgress - previousHeatProgress) >= 0.01
        || (currentProgress >= 1.0 && previousHeatProgress < 1.0)) {
      race.setHeatProgress(currentProgress);
      previousHeatProgress = currentProgress;
    }
  }

  private void updateFlagAndBroadcast() {
    if (race == null || race.isStopped() || race.isStateTransitionInProgress()) {
      return;
    }
    RaceFlag currentFlag = getFlagType(race);
    if (currentFlag != previousFlag) {
      race.broadcastFlag(currentFlag);
      previousFlag = currentFlag;
    }
    race.broadcastTime();
  }

  private void handleHeatFinish(AllowFinish allowFinish) {
    if (executionManager != null) {
      executionManager.clearAllowFinishDnf();
    }
    if (allowFinish == AllowFinish.NoneAutoSegments && executionManager != null) {
      executionManager.applyEndHeatAutoSegments();
    }
    if (race.isLastHeat()) {
      race.changeState(new RaceOver());
    } else {
      race.changeState(new HeatOver());
    }
  }

  @Override
  public void exit(Race race) {
    // A pause or the end of the heat ends the caution; the next state sets the power.
    racingYellow = false;
    restartCountdownRemaining = 0;
    stopTimer();

    if (race.getRaceModel().isStartAtCurrent() && race.getCurrentHeat() != null) {
      List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
      HeatExecutionManager em = race.getHeatExecutionManager();
      if (drivers != null && em != null && em.getTimeSinceLastLap() != null) {
        for (int i = 0; i < drivers.size(); i++) {
          DriverHeatData dhd = drivers.get(i);
          if (dhd != null
              && !em.getFinishedLanes().contains(i)
              && i < em.getTimeSinceLastLap().length) {
            dhd.setCarryOverTime(em.getTimeSinceLastLap()[i]);
          }
        }
      }
    }

    HeatExecutionManager emBeforeExit = race.getHeatExecutionManager();
    if (emBeforeExit != null) {
      emBeforeExit.clearRefuelingState();
    }

    List<PartialTime> partialTimes = race.stopProtocols();
    if (partialTimes != null && race.getCurrentHeat() != null) {
      List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
      HeatExecutionManager em = race.getHeatExecutionManager();
      Set<Integer> finished = em != null ? em.getFinishedLanes() : Collections.emptySet();
      for (PartialTime pt : partialTimes) {
        int lane = pt.getLaneIndex();
        if (drivers != null && lane >= 0 && lane < drivers.size()) {
          DriverHeatData dhd = drivers.get(lane);
          if (dhd != null && !finished.contains(lane) && pt.getLapTime() > 0) {
            dhd.addPendingLapTime(pt.getLapTime());
            dhd.markDriftTime();
            logger.info("Added partial lap time of {}s to lane {}", pt.getLapTime(), lane);
          }
        }
      }
    }

    logger.info("Racing state exited.");
  }

  @Override
  public void nextHeat(Race race) {
    throw new IllegalStateException(
        "Cannot move to next heat from state: " + this.getClass().getSimpleName());
  }

  @Override
  public void start(Race race) {
    throw new IllegalStateException("Cannot start race: Race is already in Racing state.");
  }

  @Override
  public void pause(Race race) {
    logger.info("Racing.pause() called. Pausing race.");
    race.getStatistics().incrementYellowFlagCount();
    race.changeState(new Paused());
  }

  @Override
  public void restartHeat(Race race) {
    logger.info("Racing.restartHeat() called. Resetting current heat.");
    // Exit Racing first so Racing.exit() partial lap side effects are cleared by
    // resetCurrentHeat().
    race.setAutoStartFired(false);
    race.setAutoAdvanceFired(false);
    race.changeState(new NotStarted());
    race.resetCurrentHeat();
  }

  @Override
  public void skipHeat(Race race) {
    throw new IllegalStateException(
        "Cannot skip heat from state: " + this.getClass().getSimpleName());
  }

  @Override
  public void deferHeat(Race race) {
    throw new IllegalStateException(
        "Cannot defer heat from state: " + this.getClass().getSimpleName());
  }

  @Override
  public boolean onLap(int lane, double lapTime, int interfaceId, boolean isDrift) {
    return handleLap(race, lane, lapTime, interfaceId, false);
  }

  @Override
  public void onSegment(int lane, double segmentTime, int interfaceId) {
    executionManager.onSegment(lane, segmentTime, interfaceId);
  }

  @Override
  public void onCarData(CarData carData) {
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

    syncFuelLevels();
  }

  private void syncFuelLevels() {
    if (previousFuelLevels == null) {
      return;
    }
    FuelOptions fuelOptions = null;
    if (executionManager.isAnalogFuelEnabled()) {
      fuelOptions = race.getRaceModel().getFuelOptions();
    } else if (executionManager.isDigitalFuelEnabled()) {
      fuelOptions = race.getRaceModel().getDigitalFuelOptions();
    }

    if (fuelOptions != null && fuelOptions.isEnabled()) {
      double capacity = fuelOptions.getCapacity();
      if (capacity > 0) {
        List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
        if (drivers != null) {
          for (int i = 0; i < Math.min(drivers.size(), previousFuelLevels.length); i++) {
            DriverHeatData driverData = drivers.get(i);
            int lane = driverData.getLane() >= 0 ? driverData.getLane() : i;
            if (lane < 0 || lane >= previousFuelLevels.length) continue;
            double currentFuel = driverData.getDriver().getFuelLevel();
            int currentPct = (int) ((currentFuel / capacity) * 100.0);
            if (currentPct != previousFuelLevels[lane]) {
              race.setFuelLevel(lane, currentFuel, capacity);
              previousFuelLevels[lane] = currentPct;
            }
          }
        }
      }
    }
  }

  @Override
  public void onCallbutton(Race race, int lane) {
    if (isRacingYellow() && lane < 0) {
      endOrAbortCaution(race);
      return;
    }

    race.recordTrackCall(lane);
    if (race.isCnlEnabled() && lane >= 0) {
      race.recordCrash(lane);
    }
    if (isRacingYellow()) {
      // A second driver calling for help must not release the caution, and it stops a countdown.
      if (isRacingYellowRestart()) {
        abortRestartCountdown(race);
      } else {
        race.broadcastCurrentState();
      }
      return;
    }

    if (race.getRaceModel() != null && race.getRaceModel().isRacingYellowEnabled()) {
      race.getStatistics().incrementYellowFlagCount();
      setRacingYellow(race, true);
      return;
    }
    pause(race);
  }

  /**
   * Starts or ends the caution. The heat keeps running in this state object, so the clock, lap
   * scoring and track power carry on; clients and hardware see the RACING_YELLOW race state.
   */
  private void setRacingYellow(Race race, boolean on) {
    racingYellow = on;
    restartCountdownRemaining = 0;
    previousFlag = getFlagType(race);
    race.broadcastCurrentState();
  }

  /**
   * The main Track Call during the caution starts the countdown back to green, or goes straight to
   * green when the race has no countdown. During the countdown it aborts it.
   */
  private void endOrAbortCaution(Race race) {
    if (isRacingYellowRestart()) {
      abortRestartCountdown(race);
      return;
    }
    double countdown =
        race.getRaceModel() != null ? race.getRaceModel().getRacingYellowRestartTime() : 0;
    if (countdown <= 0) {
      setRacingYellow(race, false);
      return;
    }
    logger.info("Racing Yellow: {}s countdown to green.", countdown);
    restartCountdownRemaining = countdown;
    race.broadcastCurrentState();
  }

  private void abortRestartCountdown(Race race) {
    logger.info("Racing Yellow: countdown to green aborted.");
    restartCountdownRemaining = 0;
    race.broadcastCurrentState();
  }

  private void processRestartCountdown(float delta) {
    if (!isRacingYellowRestart()) return;
    // Track Calls change the countdown while holding the race lock (Race.onCallbutton).
    synchronized (race) {
      if (!isRacingYellowRestart()) return;
      double remaining = restartCountdownRemaining - delta;
      if (remaining > 0) {
        restartCountdownRemaining = remaining;
        return;
      }
      logger.info("Racing Yellow: countdown finished, back to green.");
      setRacingYellow(race, false);
    }
  }

  void calculateAutoSegments() {
    HeatExecutionManager.calculateAutoSegments(race, executionManager);
  }

  private void initializeFalseStartTimePenalties() {
    if (race == null || race.getCurrentHeat() == null) return;

    List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
    if (drivers == null) return;
    for (int i = 0; i < drivers.size(); i++) {
      DriverHeatData dhd = drivers.get(i);
      if (dhd.getRemainingFalseStartTimePenalty() > 0) {
        logger.info(
            "Racing: Lane {} has a false start penalty of {}s remaining. Turning power OFF.",
            i,
            dhd.getRemainingFalseStartTimePenalty());
        race.setLanePower(false, i);
      }
    }
  }

  private void processFalseStartTimePenalties(float delta) {
    if (race == null || race.getCurrentHeat() == null) return;

    List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
    if (drivers == null) return;
    for (int i = 0; i < drivers.size(); i++) {
      DriverHeatData dhd = drivers.get(i);
      double remaining = dhd.getRemainingFalseStartTimePenalty();
      if (remaining > 0) {
        double newRemaining = Math.max(0, remaining - delta);
        dhd.setRemainingFalseStartTimePenalty(newRemaining);
        if (newRemaining <= 0) {
          logger.info("Racing: False start penalty for lane {} expired. Turning power ON.", i);
          race.setLanePower(true, i);
        }
      }
    }
  }
}
