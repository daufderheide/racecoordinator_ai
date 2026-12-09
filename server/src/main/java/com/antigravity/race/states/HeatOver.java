package com.antigravity.race.states;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.CarData;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.Race;
import com.antigravity.race.prediction.PredictionEngine.DriverHeatState;
import com.antigravity.service.RacePredictionService;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class HeatOver implements IRaceState {
  private static final Logger logger = LoggerFactory.getLogger(HeatOver.class);

  public boolean isWarmupActive(Race race) {
    Race targetRace = race != null ? race : this.race;
    if (targetRace == null || targetRace.getRaceModel() == null) {
      return false;
    }
    if (targetRace.isAutoAdvanceFired()) {
      return false;
    }
    double warmupTime = targetRace.getRaceModel().getAutoAdvanceWarmupTime();
    if (warmupTime <= 0) {
      return false;
    }
    double remaining = targetRace.getAutoAdvanceRemaining();
    return remaining > 0 && remaining <= warmupTime;
  }

  @Override
  public RaceFlag getFlagType(Race race) {
    if (race == null) return RaceFlag.RED;

    if (isWarmupActive(race)) {
      return race.getTheme() != null
          ? race.getTheme()
              .resolveFlag("flag.warmup", RaceFlag.GREEN_YELLOW, race.getDatabaseContext())
          : RaceFlag.GREEN_YELLOW;
    }

    return race.getTheme() != null
        ? race.getTheme().resolveFlag("flag.heat_over", RaceFlag.RED, race.getDatabaseContext())
        : RaceFlag.RED;
  }

  private ScheduledExecutorService scheduler;
  private ScheduledFuture<?> timerHandle;
  private Race race;
  private long heatOverStartTimeMillis;

  @Override
  public void enter(Race race) {
    logger.info("HeatOver state entered.");
    this.race = race;
    this.heatOverStartTimeMillis = System.currentTimeMillis();

    HeatScoring scoring = race.getRaceModel() != null ? race.getRaceModel().getHeatScoring() : null;
    if (scoring != null && scoring.getAllowFinish() == AllowFinish.NoneAutoSegments) {
      if (race.getHeatExecutionManager() != null) {
        race.getHeatExecutionManager().applyEndHeatAutoSegments();
      }
    }

    if (race.getCurrentHeat() != null) {
      race.getCurrentHeat().getStatistics().setEndTime(OffsetDateTime.now().toString());
      long start = race.getCurrentHeat().getStatistics().getStartMillis();
      if (start > 0) {
        race.getCurrentHeat().getStatistics().setDurationMillis(System.currentTimeMillis() - start);
      }
      race.broadcast(race.createSnapshot());
    }

    try {
      DatabaseContext dbCtx = ClientSubscriptionManager.getInstance().getDatabaseContext();
      if (dbCtx != null && race != null) {
        String raceId = race.getRaceModel() != null ? race.getRaceModel().getEntityId() : "current";
        int heatIdx =
            race.getHeats() != null && race.getCurrentHeat() != null
                ? race.getHeats().indexOf(race.getCurrentHeat())
                : 0;
        Map<String, DriverHeatState> actualLaps =
            com.antigravity.race.HeatExecutionManager.buildDriverHeatStates(race); // fqn-collision
        RacePredictionService.getInstance()
            .updateRealtimePrediction(
                dbCtx,
                raceId == null || raceId.isEmpty() ? "current" : raceId,
                race.getRaceModel(),
                race.getDrivers(),
                race.getHeats(),
                heatIdx,
                actualLaps,
                race.isDemoMode());
      }
    } catch (Exception e) {
      logger.error("Error updating realtime prediction snapshot", e);
    }

    double autoAdvanceTime = race.getRaceModel().getAutoAdvanceTime();
    if (autoAdvanceTime > 0 && !race.isAutoAdvanceFired()) {
      race.setAutoAdvanceRemaining(autoAdvanceTime);

      RaceFlag initialFlag = getFlagType(race);
      race.broadcastFlag(initialFlag);
      syncDriverFlags(race);

      startAutoAdvanceTimer(race);
    } else {
      race.setAutoAdvanceRemaining(0);
      broadcastTime(race);
    }
  }

  @Override
  public void exit(Race race) {
    logger.info("HeatOver state exited.");
    stopTimer();
    race.setAutoAdvanceRemaining(0);
  }

  @Override
  public void nextHeat(Race race) {
    stopTimer();
    Common.advanceToNextHeat(race);
  }

  @Override
  public void skipHeat(Race race) {
    throw new IllegalStateException("Cannot skip heat: Race is not in NotStarted or Paused state.");
  }

  @Override
  public void start(Race race) {
    throw new IllegalStateException(
        "Cannot start race: Race is not in NotStarted or Paused state.");
  }

  @Override
  public void pause(Race race) {
    logger.info("HeatOver.pause() called. Terminating auto-advance.");
    stopTimer();
    race.setAutoAdvanceFired(true);
    race.clearAutoTimers();
    RaceFlag flag = getFlagType(race);
    race.broadcastFlag(flag);
    syncDriverFlags(race);
    race.setRaceState(RaceState.HEAT_OVER, flag, 0);
    race.resetRaceTime();
    broadcastTime(race);
    ClientSubscriptionManager.getInstance().autoSave(race);
  }

  @Override
  public void restartHeat(Race race) {
    logger.info("HeatOver.restartHeat() called. Resetting current heat.");
    race.changeState(new NotStarted());
    race.resetCurrentHeat();
    race.setAutoStartFired(false);
    race.setAutoAdvanceFired(false);
  }

  @Override
  public void deferHeat(Race race) {
    throw new IllegalStateException(
        "Cannot defer heat: Race is not in NotStarted or Paused state.");
  }

  @Override
  public boolean onLap(int lane, double lapTime, int interfaceId, boolean isDrift) {
    return Common.handleDriftLap(
        race,
        heatOverStartTimeMillis,
        "HeatOver",
        lane,
        lapTime,
        interfaceId,
        () -> {
          race.updateAndBroadcastOverallStandings();
          race.updateScoreRecords();
          race.broadcast(race.createSnapshot());
        });
  }

  @Override
  public void onSegment(int lane, double segmentTime, int interfaceId) {}

  @Override
  public void onCarData(CarData carData) {}

  private void startAutoAdvanceTimer(final Race race) {
    scheduler =
        Executors.newSingleThreadScheduledExecutor(
            r -> {
              Thread t = new Thread(r, "HeatOverTicker");
              t.setDaemon(true);
              return t;
            });
    final Runnable ticker = createTicker(race);
    timerHandle = scheduler.scheduleAtFixedRate(ticker, 0, 100, TimeUnit.MILLISECONDS);
  }

  Runnable createTicker(final Race race) {
    return new Runnable() {
      long lastTime = 0;
      RaceFlag lastFlag = getFlagType(race);
      boolean lastWarmup = isWarmupActive(race);

      @Override
      public void run() {
        try {
          long now = System.nanoTime();
          if (lastTime == 0) {
            lastTime = now;
            return;
          }

          double delta = (now - lastTime) / 1_000_000_000.0;
          lastTime = now;

          double remaining = race.getAutoAdvanceRemaining() - delta;
          if (remaining <= 0) {
            race.setAutoAdvanceRemaining(0);
            broadcastTime(race);
            stopTimer();
            race.setAutoAdvanceFired(true);
            race.moveToNextHeat();
          } else {
            race.setAutoAdvanceRemaining(remaining);

            boolean currentWarmup = isWarmupActive(race);
            RaceFlag currentFlag = getFlagType(race);
            if (currentWarmup != lastWarmup || currentFlag != lastFlag) {
              if (currentWarmup != lastWarmup) {
                logger.info("Auto-advance warmup changed to: {}", currentWarmup);
              }
              if (currentFlag != lastFlag) {
                logger.info("Auto-advance flag changed to: {}", currentFlag);
              }
              lastWarmup = currentWarmup;
              lastFlag = currentFlag;
              race.broadcastFlag(currentFlag);
              race.updatePower();
              syncDriverFlags(race);
              race.broadcast(race.createSnapshot());
            }

            race.syncRaceState(RaceState.HEAT_OVER, currentFlag, remaining);
            broadcastTime(race);
          }
        } catch (Exception e) {
          logger.error("Error in auto-advance ticker", e);
        }
      }
    };
  }

  private void stopTimer() {
    if (timerHandle != null) {
      timerHandle.cancel(false);
    }
    if (scheduler != null) {
      scheduler.shutdown();
    }
  }

  private void broadcastTime(Race race) {
    race.broadcastTime();
  }

  @Override
  public void onCallbutton(Race race, int lane) {
    if (race.getAutoAdvanceRemaining() > 0) {
      logger.info("HeatOver.onCallbutton() called. Aborting auto-advance timer.");
      pause(race);
    } else {
      logger.info("HeatOver.onCallbutton() called. Moving to next heat.");
      nextHeat(race);
    }
  }
}
