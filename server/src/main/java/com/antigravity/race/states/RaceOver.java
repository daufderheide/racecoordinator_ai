package com.antigravity.race.states;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.models.RacePredictionRecord.DriverProjection;
import com.antigravity.models.SeasonRaceRecord.SeasonDriverResult;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.protocols.CarData;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.EventExecutionManager;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.prediction.PredictionEngine;
import com.antigravity.service.DatabaseService;
import com.antigravity.service.RacePredictionService;
import com.antigravity.util.SeasonPointsCalculator;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class RaceOver implements IRaceState {
  private static final Logger logger = LoggerFactory.getLogger(RaceOver.class);
  private ScheduledExecutorService scheduler;
  private ScheduledFuture<?> timerHandle;
  private volatile Thread tickerThread;
  private Race race;

  public boolean isWarmupActive(Race race) {
    Race targetRace = race != null ? race : this.race;
    if (EventExecutionManager.getInstance().isEventActive()
        && EventExecutionManager.getInstance().getAutoAdvanceRemainingSeconds() > 0) {
      return false;
    }
    return Common.isAutoAdvanceWarmupActive(targetRace);
  }

  @Override
  public RaceFlag getFlagType(Race race) {
    if (race == null) return RaceFlag.CHECKERED;
    if (isWarmupActive(race)) {
      return IRaceState.resolveRaceFlag(race, "flag.warmup", RaceFlag.GREEN_YELLOW);
    }
    return IRaceState.resolveRaceFlag(race, "flag.race_over", RaceFlag.CHECKERED);
  }

  @Override
  public void enter(Race race) {
    logger.info("RaceOver state entered.");
    this.race = race;

    HeatScoring scoring = race.getRaceModel() != null ? race.getRaceModel().getHeatScoring() : null;
    if (race.getHeatExecutionManager() != null) {
      race.getHeatExecutionManager().clearAllowFinishDnf();
    }
    if (scoring != null && scoring.getAllowFinish() == AllowFinish.NoneAutoSegments) {
      if (race.getHeatExecutionManager() != null) {
        race.getHeatExecutionManager().applyEndHeatAutoSegments();
      }
    }

    race.getStatistics().setEndTime(OffsetDateTime.now().toString());
    long raceStart = race.getStatistics().getStartMillis();
    if (raceStart > 0) {
      race.getStatistics().setDurationMillis(System.currentTimeMillis() - raceStart);
    }

    if (race.getCurrentHeat() != null
        && race.getCurrentHeat().getStatistics().getEndTime() == null) {
      race.getCurrentHeat().getStatistics().setEndTime(OffsetDateTime.now().toString());
      long heatStart = race.getCurrentHeat().getStatistics().getStartMillis();
      // Broadcast final standings one last time
      race.updateAndBroadcastOverallStandings();
      race.updateScoreRecords();
      if (heatStart > 0) {
        race.getCurrentHeat()
            .getStatistics()
            .setDurationMillis(System.currentTimeMillis() - heatStart);
      }
    }

    if (race.getHistoryRecordId() != null && !race.getHistoryRecordId().isEmpty()) {
      race.setAutoAdvanceRemaining(0);
      RaceFlag initialFlag = getFlagType(race);
      race.broadcastFlag(initialFlag);
      syncDriverFlags(race);
      race.broadcast(race.createSnapshot());
      return;
    }

    // Notify EventExecutionManager if running as part of an Event
    try {
      EventExecutionManager.getInstance().onRaceOver(race);
    } catch (Exception e) {
      logger.error("Error notifying EventExecutionManager on race over", e);
    }

    boolean eventAutoAdvanceActive =
        EventExecutionManager.getInstance().isEventActive()
            && EventExecutionManager.getInstance().getAutoAdvanceRemainingSeconds() > 0;
    double autoAdvanceTime =
        race.getRaceModel() != null ? race.getRaceModel().getAutoAdvanceTime() : 0;
    double cooldownTime =
        race.getRaceModel() != null ? race.getRaceModel().getAutoAdvanceWarmupTime() : 0;
    boolean hasActiveHeat = race.getCurrentHeat() == null || !race.getCurrentHeat().isEmpty();
    boolean hasCooldownAutoAdvance =
        !eventAutoAdvanceActive
            && hasActiveHeat
            && autoAdvanceTime > 0
            && cooldownTime > 0
            && !race.isAutoAdvanceFired();

    if (hasCooldownAutoAdvance) {
      race.setAutoAdvanceRemaining(autoAdvanceTime);
    } else {
      race.setAutoAdvanceRemaining(0);
    }

    RaceFlag initialFlag = getFlagType(race);
    race.broadcastFlag(initialFlag);
    syncDriverFlags(race);
    race.broadcast(race.createSnapshot());
    race.broadcastTime();

    if (hasCooldownAutoAdvance) {
      startAutoAdvanceTimer(race);
    }

    savePostRaceData(race);
  }

  private void savePostRaceData(Race race) {
    if (race.getHistoryRecordId() != null && !race.getHistoryRecordId().isEmpty()) {
      return;
    }
    // Save history and update stats (separately if in demo mode)
    try {
      DatabaseContext dbCtx = ClientSubscriptionManager.getInstance().getDatabaseContext();
      if (dbCtx != null) {
        DatabaseService dbService = DatabaseService.getInstance();
        if (dbService != null) {
          boolean wasInterrupted = Thread.interrupted();
          try {
            dbService.saveRaceHistory(dbCtx, race);
            dbService.updateGlobalStatistics(dbCtx, race);
            dbService.saveDriverStatistics(dbCtx, race);
            dbService.updateDriverTrackStats(dbCtx, race, race.isDemoMode());
            dbService.saveRaceRecords(dbCtx, race);

            if (race.getSeasonEntityId() != null
                && !race.getSeasonEntityId().isEmpty()
                && !EventExecutionManager.getInstance().isEventActive()) {
              String raceName =
                  race.getRaceModel() != null ? race.getRaceModel().getName() : "Race";
              long raceStart = race.getStatistics().getStartMillis();
              List<SeasonDriverResult> seasonResults =
                  SeasonPointsCalculator.calculateDriverResultsForRace(race);
              dbService.commitRaceToSeason(
                  dbCtx,
                  race.getSeasonEntityId(),
                  raceName,
                  raceStart,
                  race.isDemoMode(),
                  seasonResults,
                  race.getHistoryRecordId());
              race.setSeasonCommitted(true);
            }

            List<DriverProjection> actuals = new ArrayList<>();
            if (race.getDrivers() != null) {
              List<RaceParticipant> sorted = new ArrayList<>(race.getDrivers());
              sorted.sort(Comparator.comparingInt(RaceParticipant::getRank));
              for (int i = 0; i < sorted.size(); i++) {
                RaceParticipant rp = sorted.get(i);
                DriverProjection dp = new DriverProjection();
                dp.setDriverId(
                    PredictionEngine.getParticipantId(rp) != null
                        ? PredictionEngine.getParticipantId(rp)
                        : (rp.getDriver() != null
                            ? rp.getDriver().getEntityId()
                            : rp.getObjectId()));
                String displayName =
                    rp.getTeam() != null && rp.getTeam().getName() != null
                        ? rp.getTeam().getName()
                        : (rp.getDriver() != null && rp.getDriver().getDisplayName() != null
                            ? rp.getDriver().getDisplayName()
                            : "");
                dp.setDriverName(displayName);
                dp.setProjectedRank(rp.getRank() > 0 ? rp.getRank() : i + 1);
                dp.setProjectedLaps(rp.getTotalLaps());
                actuals.add(dp);
              }
            }
            HeatExecutionManager.flushPredictions();
            RacePredictionService.getInstance()
                .evaluateAndSavePostRacePrediction(
                    dbCtx,
                    race.getRaceModel() != null ? race.getRaceModel().getEntityId() : "current",
                    actuals,
                    race.isDemoMode());
          } finally {
            if (wasInterrupted) {
              Thread.currentThread().interrupt();
            }
          }
        }
      } else {
        logger.info("DatabaseContext is null; skipping race history and statistics persistence.");
      }
    } catch (Exception e) {
      logger.error("Failed to insert race history", e);
    }
  }

  @Override
  public void exit(Race race) {
    logger.info("RaceOver state exited.");
    stopTimer();
    race.setAutoAdvanceRemaining(0);
  }

  @Override
  public void nextHeat(Race race) {
    if (EventExecutionManager.getInstance().isEventActive()) {
      try {
        boolean advanced = EventExecutionManager.getInstance().advanceToNextRace();
        if (advanced) {
          return;
        }
      } catch (Exception e) {
        logger.error("Error advancing to next race in event via nextHeat", e);
        throw new IllegalStateException(
            "Failed to advance to next race in event: " + e.getMessage(), e);
      }
    }
    throw new IllegalStateException(
        "Cannot move to next heat from state: " + this.getClass().getSimpleName());
  }

  @Override
  public void start(Race race) {
    throw new IllegalStateException(
        "Cannot start race: Race is not in NotStarted or Paused state.");
  }

  @Override
  public void pause(Race race) {
    if (EventExecutionManager.getInstance().getAutoAdvanceRemainingSeconds() > 0) {
      EventExecutionManager.getInstance().cancelAutoAdvanceTimer();
      race.broadcast(race.createSnapshot());
      return;
    }
    if (race != null && (race.getAutoAdvanceRemaining() > 0 || timerHandle != null)) {
      logger.info("RaceOver.pause() called. Terminating auto-advance cooldown timer.");
      stopAutoAdvanceAndResetFlags(race);
      return;
    }
    throw new IllegalStateException("Cannot pause race: Race is not in Starting or Racing state.");
  }

  @Override
  public void restartHeat(Race race) {
    throw new IllegalStateException(
        "Cannot restart heat from state: " + this.getClass().getSimpleName());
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
    logger.debug("RaceOver: Ignoring lap on lane {} - race is over.", lane);
    return false;
  }

  @Override
  public void onSegment(int lane, double segmentTime, int interfaceId) {}

  @Override
  public void onCarData(CarData carData) {}

  @Override
  public void onCallbutton(Race race, int lane) {
    if (race != null && (race.getAutoAdvanceRemaining() > 0 || timerHandle != null)) {
      logger.info("RaceOver.onCallbutton() called. Aborting auto-advance timer.");
      pause(race);
    } else {
      logger.info("RaceOver: Ignored onCallbutton - Race is over");
    }
  }

  private void startAutoAdvanceTimer(final Race race) {
    stopTimer();
    scheduler =
        Executors.newSingleThreadScheduledExecutor(
            r -> {
              Thread t = new Thread(r, "RaceOverTicker");
              t.setDaemon(true);
              tickerThread = t;
              return t;
            });
    timerHandle = scheduler.scheduleAtFixedRate(createTicker(race), 0, 100, TimeUnit.MILLISECONDS);
  }

  Runnable createTicker(final Race race) {
    return Common.createAutoAdvanceTicker(
        race,
        this,
        RaceState.RACE_OVER,
        this::isWarmupActive,
        () -> stopAutoAdvanceAndResetFlags(race));
  }

  private void stopAutoAdvanceAndResetFlags(Race race) {
    stopTimer();
    race.setAutoAdvanceRemaining(0);
    race.setAutoAdvanceFired(true);
    race.clearAutoTimers();
    RaceFlag raceOverFlag = getFlagType(race);
    syncDriverFlags(race);
    race.broadcastFlag(raceOverFlag);
    race.setRaceState(RaceState.RACE_OVER, raceOverFlag, 0);
    race.broadcastTime();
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
}
