package com.antigravity.race;

import com.antigravity.converters.HeatConverter;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.StandingsUpdate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Tracks the Allow Finish DNF countdown during the allow-finish phase and applies DNF penalties if
 * the timer expires before all active drivers finish.
 */
public class AllowFinishDnfTracker {

  private static final Logger logger = LoggerFactory.getLogger(AllowFinishDnfTracker.class);

  private boolean active = false;
  private double remaining = 0.0;

  public boolean isActive() {
    return active;
  }

  public double getRemaining() {
    return remaining;
  }

  public void clear() {
    this.active = false;
    this.remaining = 0.0;
  }

  public static boolean isAllowFinishEnabled(Race race) {
    if (race == null
        || race.getRaceModel() == null
        || race.getRaceModel().getHeatScoring() == null) {
      return false;
    }
    AllowFinish allowFinish = race.getRaceModel().getHeatScoring().getAllowFinish();
    return allowFinish == AllowFinish.Allow
        || allowFinish == AllowFinish.SingleLap
        || allowFinish == AllowFinish.SingleLapAutoSegments;
  }

  public static boolean isDnfEnabled(Race race) {
    return isAllowFinishEnabled(race)
        && race.getRaceModel().getHeatScoring().getAllowFinishDnfTime() > 0.0;
  }

  public static boolean hasAnyNonDqFinishedDriver(Race race, Set<Integer> finishedLanes) {
    if (race == null
        || race.getCurrentHeat() == null
        || race.getCurrentHeat().getDrivers() == null
        || finishedLanes == null) {
      return false;
    }
    List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
    for (int i = 0; i < drivers.size(); i++) {
      DriverHeatData dhd = drivers.get(i);
      if (dhd != null
          && !dhd.isEmptyParticipant()
          && !dhd.isDisqualified()
          && finishedLanes.contains(i)) {
        return true;
      }
    }
    return false;
  }

  public static boolean hasUnfinishedActiveDrivers(Race race, Set<Integer> finishedLanes) {
    if (race == null
        || race.getCurrentHeat() == null
        || race.getCurrentHeat().getDrivers() == null
        || finishedLanes == null) {
      return false;
    }
    List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
    for (int i = 0; i < drivers.size(); i++) {
      DriverHeatData dhd = drivers.get(i);
      if (dhd != null
          && !dhd.isEmptyParticipant()
          && !dhd.isDisqualified()
          && !finishedLanes.contains(i)) {
        return true;
      }
    }
    return false;
  }

  public void startIfNeeded(Race race, Set<Integer> finishedLanes) {
    if (!active && isDnfEnabled(race) && hasUnfinishedActiveDrivers(race, finishedLanes)) {
      HeatScoring scoring = race.getRaceModel().getHeatScoring();
      this.active = true;
      this.remaining = scoring.getAllowFinishDnfTime();
      logger.info("Allow Finish DNF timer started: {}s remaining", this.remaining);
    }
  }

  /**
   * Advances the Allow Finish DNF countdown by {@code delta} seconds.
   *
   * @return {@code true} if the countdown expired (or no unfinished active drivers remain) and the
   *     heat should end; {@code false} if the countdown is still running.
   */
  public boolean tick(
      Race race, float delta, Set<Integer> finishedLanes, double[] timeSinceLastLap) {
    if (!active) {
      return false;
    }
    if (!hasUnfinishedActiveDrivers(race, finishedLanes)) {
      clear();
      return true;
    }
    remaining -= delta;
    if (remaining <= 0.0) {
      clear();
      expire(race, finishedLanes, timeSinceLastLap);
      return true;
    }
    return false;
  }

  public void expire(Race race, Set<Integer> finishedLanes, double[] timeSinceLastLap) {
    if (race == null || race.getCurrentHeat() == null) {
      return;
    }
    List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
    if (drivers == null) {
      return;
    }
    int heatNum = race.getCurrentHeat().getHeatNumber();
    for (int i = 0; i < drivers.size(); i++) {
      DriverHeatData dhd = drivers.get(i);
      if (dhd == null
          || dhd.isEmptyParticipant()
          || dhd.isDisqualified()
          || finishedLanes.contains(i)) {
        continue;
      }
      dhd.setAutoCalculatedLaps(0.0);
      double elapsedSinceLastLap =
          (timeSinceLastLap != null && i < timeSinceLastLap.length)
              ? Math.max(0.0, timeSinceLastLap[i])
              : 0.0;
      dhd.setDnfTime(elapsedSinceLastLap);
      finishedLanes.add(i);
      dhd.setFinished(true);
      race.setLanePower(false, i);
      String driverName =
          (dhd.getDriver() != null && dhd.getDriver().getDriver() != null)
              ? dhd.getDriver().getDriver().getName()
              : "Lane " + (i + 1);
      logger.info(
          "Allow Finish DNF expired for Heat {} Lane {} ({}): added {}s dnfTime, autoCalculatedLaps=0.0",
          heatNum,
          i,
          driverName,
          elapsedSinceLastLap);
    }

    race.recalculateOverallStandings();
    StandingsUpdate update = null;
    if (race.getCurrentHeat().getHeatStandings() != null) {
      update = race.getCurrentHeat().getHeatStandings().updateStandings();
    }
    RaceData.Builder finishBuilder = RaceData.newBuilder();
    if (update != null) {
      finishBuilder.setStandingsUpdate(update);
    }
    race.populateOverallStandings(finishBuilder);
    finishBuilder.setHeat(HeatConverter.toProto(race.getCurrentHeat(), new HashSet<>()));
    race.broadcast(finishBuilder.build());
  }
}
