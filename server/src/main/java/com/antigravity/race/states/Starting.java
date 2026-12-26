package com.antigravity.race.states;

import com.antigravity.context.DatabaseContext;
import com.antigravity.converters.HeatConverter;
import com.antigravity.proto.Lap;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.StandingsUpdate;
import com.antigravity.protocols.CarData;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Race;
import com.antigravity.service.DatabaseService;
import java.util.HashSet;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * State representing the countdown/pre-start period of a race. Handles the countdown ticker and
 * transitions to Racing state.
 */
public class Starting implements IRaceState {

  private static final Logger logger = LoggerFactory.getLogger(Starting.class);

  private ScheduledExecutorService scheduler;
  private ScheduledFuture<?> timerHandle;
  private volatile Thread tickerThread;
  private Race race;
  private volatile boolean active = false;
  private final java.util.Set<Integer> falseStartedLanes = new HashSet<>();

  public Starting() {}

  @Override
  public void enter(Race race) {
    this.race = race;
    this.falseStartedLanes.clear();
    boolean isHot = race.getRaceModel() != null && race.getRaceModel().isHotStart();
    logger.info(
        "Starting state entered. Countdown initiating. isHotStart={}, hasRacedInCurrentHeat={}",
        isHot,
        race.hasRacedInCurrentHeat());
    race.broadcastFlag(getFlagType(race));
    syncDriverFlags(race);

    // Set auto-start fired to prevent re-triggering from NotStarted
    race.setAutoStartFired(true);

    deletePredictionEvaluationAsync(race);

    double startTimeVal =
        race.hasRacedInCurrentHeat()
            ? race.getRaceModel().getRestartTime()
            : race.getRaceModel().getStartTime();

    double delayLimitVal =
        race.hasRacedInCurrentHeat()
            ? race.getRaceModel().getRestartRandomizer()
            : race.getRaceModel().getStartRandomizer();

    final int randomTicks =
        delayLimitVal > 0 ? new java.util.Random().nextInt((int) (delayLimitVal * 10)) + 1 : 0;
    final double randomDelaySeconds = randomTicks / 10.0;
    final double totalDurationSeconds = startTimeVal + randomDelaySeconds;

    logger.info(
        "Starting countdown: {}s + {}s random delay (total {}s)",
        startTimeVal,
        randomDelaySeconds,
        totalDurationSeconds);

    race.setAutoStartRemaining((float) startTimeVal);
    race.setStartingRemainingSeconds(totalDurationSeconds);
    this.active = true;

    stopTimer();
    scheduler =
        Executors.newSingleThreadScheduledExecutor(
            r -> {
              Thread t = new Thread(r, "StartingTicker");
              t.setDaemon(true);
              tickerThread = t;
              return t;
            });

    final long startNanoTime = System.nanoTime();
    // The same moment on the wall clock, so clients can schedule on it (#1367).
    final long startEpochMs = System.currentTimeMillis();
    race.setStartingClock(
        startEpochMs + Math.round(startTimeVal * 1000.0),
        startEpochMs + Math.round(totalDurationSeconds * 1000.0));
    final Runnable ticker = createTicker(race, startNanoTime, startTimeVal, totalDurationSeconds);

    timerHandle = scheduler.scheduleAtFixedRate(ticker, 0, 100, TimeUnit.MILLISECONDS);
  }

  Runnable createTicker(
      final Race race,
      final long startNanoTime,
      final double startTimeVal,
      final double totalDurationSeconds) {
    return new Runnable() {
      private long lastTickNano = 0;

      @Override
      public void run() {
        try {
          if (!active || race == null || race.isStopped()) {
            return;
          }
          long tickStartNano = System.nanoTime();
          if (lastTickNano == 0) {
            lastTickNano = tickStartNano;
          } else {
            long intervalNs = tickStartNano - lastTickNano;
            if (intervalNs > 200_000_000L) {
              logger.warn(
                  "[PERF] Starting ticker delayed by {} ms",
                  (intervalNs - 100_000_000L) / 1_000_000L);
            }
            lastTickNano = tickStartNano;
          }

          double elapsed = (tickStartNano - startNanoTime) / 1_000_000_000.0;
          float displayTime = (float) Math.max(0.0, startTimeVal - elapsed);
          double startingRemaining = Math.max(0.0, totalDurationSeconds - elapsed);

          if (elapsed >= totalDurationSeconds) {
            if (!active || race.isStopped()) {
              return;
            }
            active = false;
            stopTimer();
            race.setAutoStartRemaining(0.0f);
            race.setStartingRemainingSeconds(0.0);
            race.setStartingClock(0, 0);
            logger.info("Starting ticker: Transitioning to Racing.");
            race.changeState(new Racing());
          } else {
            synchronized (race) {
              if (!active || (race.getState() != null && race.getState() != Starting.this)) {
                return;
              }
              race.setAutoStartRemaining(displayTime);
              race.setStartingRemainingSeconds(startingRemaining);
              race.syncRaceState();
              race.broadcastTime();
            }

            long tickExecNs = System.nanoTime() - tickStartNano;
            if (tickExecNs > 50_000_000L) {
              logger.warn("[PERF] Starting ticker execution took {} ms", tickExecNs / 1_000_000L);
            }
          }
        } catch (Throwable t) {
          logger.error("Error in Starting timer", t);
        }
      }
    };
  }

  private void deletePredictionEvaluationAsync(Race race) {
    if (!race.hasRacedInCurrentHeat()
        && race.getRaceModel() != null
        && race.getRaceModel().getEntityId() != null) {
      ClientSubscriptionManager csm = ClientSubscriptionManager.getInstance();
      DatabaseContext dbCtx = csm != null ? csm.getDatabaseContext() : null;
      if (dbCtx != null && DatabaseService.getInstance() != null) {
        final String entityId = race.getRaceModel().getEntityId();
        final boolean isDemo = race.isDemoMode();
        java.util.concurrent.CompletableFuture.runAsync(
            () -> {
              try {
                DatabaseService.getInstance()
                    .deletePredictionEvaluationRecord(dbCtx, entityId, isDemo);
              } catch (Exception e) {
                logger.warn("Failed to delete prediction evaluation record asynchronously", e);
              }
            });
      }
    }
  }

  @Override
  public void exit(Race race) {
    logger.info("Starting state exited.");
    this.active = false;
    stopTimer();
    race.setAutoStartRemaining(0);
    race.setStartingRemainingSeconds(0.0);
    race.setStartingClock(0, 0);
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

  @Override
  public void nextHeat(Race race) {
    throw new IllegalStateException("Cannot move to next heat while starting");
  }

  @Override
  public void restartHeat(Race race) {
    logger.info("Starting.restartHeat() called. Resetting current heat.");
    this.active = false;
    stopTimer();
    Common.resetAndEnterNotStarted(race);
  }

  @Override
  public void skipHeat(Race race) {
    throw new IllegalStateException("Cannot skip heat while starting");
  }

  @Override
  public void deferHeat(Race race) {
    throw new IllegalStateException("Cannot defer heat while starting");
  }

  @Override
  public void start(Race race) {
    logger.info("Start called while already starting. Ignoring.");
  }

  @Override
  public void pause(Race race) {
    logger.info("Starting.pause() called. Transitioning to NotStarted or Paused.");
    this.active = false;
    stopTimer();
    if (race.hasRacedInCurrentHeat()) {
      race.changeState(new Paused());
    } else {
      race.changeState(new NotStarted());
    }
  }

  @Override
  public boolean onLap(int lane, double lapTime, int interfaceId, boolean isDrift) {
    logger.info("Lap detected in lane {} during starting. Processing false start.", lane);
    if (race == null || race.getCurrentHeat() == null) {
      return false;
    }
    List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
    if (lane < 0 || lane >= drivers.size()) {
      return false;
    }

    DriverHeatData dhd = drivers.get(lane);
    if (dhd == null) {
      return false;
    }

    if (!falseStartedLanes.add(lane)) {
      logger.info("Ignoring duplicate false start on lane {} during starting.", lane);
      return false;
    }

    dhd.incrementFalseStarts();
    dhd.setFalseStart(true);
    if (!race.getRaceModel().isRestartOnFalseStart()) {
      dhd.setReactionTime(0.0);
    }

    double lapPenalty = race.getRaceModel().getFalseStartLapPenalty();
    if (lapPenalty > 0) {
      dhd.setPenaltyLaps(dhd.getPenaltyLaps() + lapPenalty);
    }

    double timePenalty = race.getRaceModel().getFalseStartTimePenalty();
    if (timePenalty > 0) {
      dhd.setRemainingFalseStartTimePenalty(timePenalty);
    }

    race.setLanePower(false, lane);

    Lap falseStartMsg =
        Lap.newBuilder()
            .setObjectId(dhd.getObjectId())
            .setLapTime(0.0)
            .setInterfaceId(interfaceId)
            .setType(Lap.LapType.FALSE_START)
            .setFlag(getLaneFlagType(race, lane))
            .setFuelLevel(dhd.getDriver().getFuelLevel())
            .setAdjustedLapCount(dhd.getAdjustedLapCount())
            .setTotalTime(dhd.getTotalTime())
            .build();
    dhd.setFlag(falseStartMsg.getFlag());

    RaceData.Builder falseStartDataBuilder =
        RaceData.newBuilder()
            .setLap(falseStartMsg)
            .setHeat(HeatConverter.toProto(race.getCurrentHeat(), new HashSet<>()))
            .setRace(
                com.antigravity.proto.Race.newBuilder() // fqn-collision
                    .setCurrentHeat(HeatConverter.toProto(race.getCurrentHeat(), new HashSet<>()))
                    .setTotalTrackCalls(race.getTotalTrackCalls())
                    .build());

    if (race.getCurrentHeat().getHeatStandings() != null) {
      StandingsUpdate standingsUpdate = race.getCurrentHeat().getHeatStandings().updateStandings();
      if (standingsUpdate != null) {
        falseStartDataBuilder.setStandingsUpdate(standingsUpdate);
      }
    }

    race.broadcast(falseStartDataBuilder.build());

    if (race.getRaceModel().isRestartOnFalseStart()) {
      logger.info("Restarting heat due to false start on lane {}", lane);
      stopTimer();
      race.restartHeatForFalseStart();
    }

    return true;
  }

  @Override
  public void onSegment(int lane, double segmentTime, int interfaceId) {}

  @Override
  public void onCarData(CarData carData) {
    Common.handleStoppedStateCarData(this.race, this, carData);
  }

  @Override
  public void onCallbutton(Race race, int lane) {
    logger.info("Callbutton pressed during starting. Pausing race.");
    if (race.hasRacedInCurrentHeat()) {
      race.recordTrackCall(lane);
    }
    pause(race);
  }

  @Override
  public RaceFlag getFlagType(Race race) {
    if (race != null && race.hasRacedInCurrentHeat()) {
      return IRaceState.resolveRaceFlag(race, "flag.restarting", RaceFlag.YELLOW);
    }
    return IRaceState.resolveRaceFlag(race, "flag.starting", RaceFlag.RED);
  }

  @Override
  public RaceFlag getLaneFlagType(Race race, int lane) {
    if (race != null
        && race.getCurrentHeat() != null
        && lane < race.getCurrentHeat().getDrivers().size()) {
      DriverHeatData dhd = race.getCurrentHeat().getDrivers().get(lane);
      if (dhd.isDisqualified()) {
        return IRaceState.resolveRaceFlag(race, "flag.disqualified", RaceFlag.BLACK);
      }
      if (dhd.getRemainingFalseStartTimePenalty() > 0) {
        return IRaceState.resolveRaceFlag(race, "flag.penalty", RaceFlag.BLACK);
      }
      if (isAllowFinish(race)
          && isDriverFinished(race, lane, dhd)
          && !areAllDriversFinished(race)) {
        return IRaceState.resolveRaceFlag(race, "flag.driver_finished", RaceFlag.RED);
      }
    }
    return getFlagType(race);
  }
}
