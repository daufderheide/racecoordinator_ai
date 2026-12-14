package com.antigravity.race;

import com.antigravity.models.Car;
import com.antigravity.models.Driver;
import com.antigravity.models.Team;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class RaceParticipant extends ServerToClientObject
    implements GapParticipant, StandingsParticipant {

  private Driver driver;
  private Team team;
  private List<Driver> teamDrivers;
  private boolean isTeamParticipant;

  private int rank;
  private double totalLaps;
  private double totalTime;
  private double bestLapTime;
  private double lastLapTime;
  private double previousLapTime;
  private double previousBestLapTime;
  private double averageLapTime;
  private double medianLapTime;
  private double rankValue;
  private int seed;
  private double fuelLevel = 100.0;
  private double gapLeader;
  private double gapPosition;
  private double gapLeaderF1;
  private double gapPositionF1;
  private double gapLeaderLaps;
  private double gapPositionLaps;
  private double effectiveTotalLaps;
  private int lapsDownLeader;
  private int lapsDownPosition;
  private List<Double> allScoringLaps;
  private boolean hasSegments;
  private int heatsRaced;
  private int heatsRemaining;
  private int totalHeats;
  private boolean isStepUp = false;
  private int stepUpIndex = 0;
  private int crashes = 0;
  private boolean isDisqualified = false;
  private String stepUpStatus = "";
  // Tech-inspection flags (#1262), worked out with the standings; not saved.
  private List<TechFlag> techFlags = new ArrayList<>();
  // Slotcar for this race (#1210): a solo driver's car or a team's shared car.
  private Car car;
  // A team with a car per driver uses driverCars instead of car.
  private boolean carPerDriver = false;
  private List<ParticipantDriverCar> driverCars = new ArrayList<>();

  public RaceParticipant(Driver driver) {
    super();
    this.driver = driver;
    this.team = null;
    this.isTeamParticipant = false;
  }

  public RaceParticipant(Driver driver, Team team) {
    super();
    this.driver = driver;
    this.team = team;
    this.isTeamParticipant = false;
  }

  public RaceParticipant(Team team) {
    super();
    this.team = team;
    this.isTeamParticipant = true;
    // Create synthetic driver for the team
    // Prefix ID with t_ to avoid clashing with real driver IDs in the client cache
    this.driver =
        new Driver.Builder()
            .withName(team.getName())
            .withAvatarUrl(team.getAvatarUrl())
            .withEntityId("t_" + team.getEntityId())
            .withLabelIds(team.getLabelIds())
            .build();
  }

  public RaceParticipant(Driver driver, String objectId) {
    super(objectId);
    this.driver = driver;
    this.team = null;
  }

  public RaceParticipant(Team team, String objectId) {
    super(objectId);
    this.driver = null;
    this.team = team;
  }

  public RaceParticipant() {
    super();
  }

  @com.fasterxml.jackson.annotation.JsonIgnore
  @Override
  public boolean isEmptyParticipant() {
    if (isStepUp) return false;
    if (driver != null) {
      if (driver.isEmpty()) return true;
      if ("EMPTY_LANE".equalsIgnoreCase(driver.getEntityId())) return true;
      if ("Empty Lane".equalsIgnoreCase(driver.getName())) return true;
      if ("Empty".equalsIgnoreCase(driver.getName())) return true;
    }
    if (team != null) {
      if ("EMPTY_LANE".equalsIgnoreCase(team.getEntityId())) return true;
      if ("Empty Lane".equalsIgnoreCase(team.getName())) return true;
      if ("Empty".equalsIgnoreCase(team.getName())) return true;
    }
    if (driver == null && team == null) return true;
    return false;
  }

  public boolean isStepUpParticipant() {
    return isStepUp;
  }

  public boolean isStepUp() {
    return isStepUp;
  }

  public void setStepUpParticipant(boolean isStepUp) {
    this.isStepUp = isStepUp;
  }

  public int getStepUpIndex() {
    return stepUpIndex;
  }

  public void setStepUpIndex(int stepUpIndex) {
    this.stepUpIndex = stepUpIndex;
  }

  public String getStepUpStatus() {
    return stepUpStatus != null ? stepUpStatus : "";
  }

  public void setStepUpStatus(String stepUpStatus) {
    this.stepUpStatus = stepUpStatus != null ? stepUpStatus : "";
  }

  @com.fasterxml.jackson.annotation.JsonIgnore
  public List<TechFlag> getTechFlags() {
    return techFlags;
  }

  @com.fasterxml.jackson.annotation.JsonIgnore
  public void setTechFlags(List<TechFlag> techFlags) {
    this.techFlags = techFlags != null ? new ArrayList<>(techFlags) : new ArrayList<>();
  }

  public static RaceParticipant createStepUpParticipant(int index) {
    Driver d =
        new Driver.Builder()
            .withName("Step-Up " + (index + 1))
            .withEntityId(Driver.STEP_UP_DRIVER_ID_PREFIX + index)
            .build();
    RaceParticipant p = new RaceParticipant(d);
    p.setStepUpParticipant(true);
    p.setStepUpIndex(index + 1);
    return p;
  }

  public Driver getDriver() {
    return driver;
  }

  public void setDriver(Driver driver) {
    this.driver = driver;
  }

  public Team getTeam() {
    return team;
  }

  public void setTeam(Team team) {
    this.team = team;
  }

  public void setTeamDrivers(List<Driver> teamDrivers) {
    this.teamDrivers = teamDrivers;
  }

  public List<Driver> getTeamDrivers() {
    return teamDrivers;
  }

  public boolean isTeamParticipant() {
    return isTeamParticipant;
  }

  public void setTeamParticipant(boolean teamParticipant) {
    isTeamParticipant = teamParticipant;
  }

  public int getRank() {
    return rank;
  }

  public void setRank(int rank) {
    this.rank = rank;
  }

  public double getTotalLaps() {
    return totalLaps;
  }

  public void setTotalLaps(double totalLaps) {
    this.totalLaps = totalLaps;
  }

  public double getTotalTime() {
    return totalTime;
  }

  public void setTotalTime(double totalTime) {
    this.totalTime = totalTime;
  }

  public double getBestLapTime() {
    return bestLapTime;
  }

  public void setBestLapTime(double bestLapTime) {
    this.bestLapTime = bestLapTime;
  }

  public double getLastLapTime() {
    return lastLapTime;
  }

  public void setLastLapTime(double lastLapTime) {
    this.lastLapTime = lastLapTime;
  }

  public double getPreviousLapTime() {
    return previousLapTime;
  }

  public void setPreviousLapTime(double previousLapTime) {
    this.previousLapTime = previousLapTime;
  }

  public double getPreviousBestLapTime() {
    return previousBestLapTime;
  }

  public void setPreviousBestLapTime(double previousBestLapTime) {
    this.previousBestLapTime = previousBestLapTime;
  }

  public double getAverageLapTime() {
    return averageLapTime;
  }

  public void setAverageLapTime(double averageLapTime) {
    this.averageLapTime = averageLapTime;
  }

  public double getMedianLapTime() {
    return medianLapTime;
  }

  public void setMedianLapTime(double medianLapTime) {
    this.medianLapTime = medianLapTime;
  }

  public double getRankValue() {
    return rankValue;
  }

  public void setRankValue(double rankValue) {
    this.rankValue = rankValue;
  }

  public int getSeed() {
    return seed;
  }

  public void setSeed(int seed) {
    this.seed = seed;
  }

  public Car getCar() {
    return car;
  }

  public void setCar(Car car) {
    this.car = car;
  }

  public boolean isCarPerDriver() {
    return carPerDriver;
  }

  public void setCarPerDriver(boolean carPerDriver) {
    this.carPerDriver = carPerDriver;
  }

  public List<ParticipantDriverCar> getDriverCars() {
    return driverCars;
  }

  public void setDriverCars(List<ParticipantDriverCar> driverCars) {
    this.driverCars = driverCars != null ? driverCars : new ArrayList<>();
  }

  /**
   * The car on the track for this entry: the team driver's own car when the team races with a car
   * per driver, otherwise the entry's car. Null when no car was picked.
   */
  public Car carFor(Driver actualDriver) {
    if (carPerDriver) {
      String id = actualDriver != null ? actualDriver.getEntityId() : null;
      if (id == null) return null;
      for (ParticipantDriverCar dc : driverCars) {
        if (id.equals(dc.getDriverId())) return dc.getCar();
      }
      return null;
    }
    return car;
  }

  /** Sets the car of one team driver (car per driver), replacing an earlier one. */
  public void setDriverCar(String driverId, Car car) {
    driverCars.removeIf(dc -> driverId.equals(dc.getDriverId()));
    if (car != null) driverCars.add(new ParticipantDriverCar(driverId, car));
  }

  public double getFuelLevel() {
    return fuelLevel;
  }

  public void setFuelLevel(double fuelLevel) {
    this.fuelLevel = fuelLevel;
  }

  public String getStableId() {
    if (isTeamParticipant && team != null) {
      return "t:" + team.getEntityId();
    }
    if (driver != null) {
      return "d:" + driver.getEntityId();
    }
    // TODO(aufderheide): Is this an error case? What happens if we fallback here?
    return getObjectId(); // Fallback to objectId if both are missing
  }

  @Override
  public double getAdjustedLapCount() {
    return getTotalLaps();
  }

  public void setAllScoringLaps(List<Double> laps) {
    this.allScoringLaps = laps;
  }

  public List<Double> getAllScoringLaps() {
    return allScoringLaps;
  }

  @Override
  public List<Double> getSortedValidLapTimes() {
    if (allScoringLaps == null || allScoringLaps.isEmpty()) {
      return Collections.emptyList();
    }
    List<Double> valid = new ArrayList<>();
    for (Double t : allScoringLaps) {
      if (t != null && t > 0.0) {
        valid.add(t);
      }
    }
    Collections.sort(valid);
    return valid;
  }

  @Override
  public double getBestLapRecordedTime() {
    double best = getBestLapTime();
    if (best <= 0.0 || allScoringLaps == null || allScoringLaps.isEmpty()) {
      return Double.MAX_VALUE;
    }
    for (int i = 0; i < allScoringLaps.size(); i++) {
      Double lap = allScoringLaps.get(i);
      if (lap != null && Math.abs(lap - best) < 0.000001) {
        return getTimeAtLap(i + 1);
      }
    }
    return Double.MAX_VALUE;
  }

  public double getConsistencyScore() {
    if (allScoringLaps == null || allScoringLaps.isEmpty()) {
      return 0.0;
    }
    if (allScoringLaps.size() == 1) {
      return 100.0;
    }
    double avg = getAverageLapTime();
    if (avg <= 0.0) {
      return 0.0;
    }
    double std = RaceStatisticsUtils.calculateStdDev(allScoringLaps, avg);
    return Math.max(0.0, 1.0 - (std / avg)) * 100.0;
  }

  public double getStandardDeviation() {
    if (allScoringLaps == null || allScoringLaps.isEmpty()) {
      return 0.0;
    }
    double avg = getAverageLapTime();
    return RaceStatisticsUtils.calculateStdDev(allScoringLaps, avg);
  }

  private double averageTop5;
  private double averageTop10;
  private double averageTop15;
  private double top2Consecutive;
  private double top3Consecutive;

  public double getAverageTop5() {
    return averageTop5;
  }

  public void setAverageTop5(double averageTop5) {
    this.averageTop5 = averageTop5;
  }

  public double getAverageTop10() {
    return averageTop10;
  }

  public void setAverageTop10(double averageTop10) {
    this.averageTop10 = averageTop10;
  }

  public double getAverageTop15() {
    return averageTop15;
  }

  public void setAverageTop15(double averageTop15) {
    this.averageTop15 = averageTop15;
  }

  public double getTop2Consecutive() {
    return top2Consecutive;
  }

  public void setTop2Consecutive(double top2Consecutive) {
    this.top2Consecutive = top2Consecutive;
  }

  public double getTop3Consecutive() {
    return top3Consecutive;
  }

  public void setTop3Consecutive(double top3Consecutive) {
    this.top3Consecutive = top3Consecutive;
  }

  private int lapsLed;
  private int trackCalls;

  public int getLapsLed() {
    return lapsLed;
  }

  public void setLapsLed(int lapsLed) {
    this.lapsLed = lapsLed;
  }

  public int getTrackCalls() {
    return trackCalls;
  }

  public void setTrackCalls(int trackCalls) {
    this.trackCalls = trackCalls;
  }

  @Override
  public int getPhysicalLapCount() {
    if (allScoringLaps == null) {
      return 0;
    }
    return allScoringLaps.size();
  }

  @Override
  public double getTimeAtLap(int lapIndex) {
    if (allScoringLaps == null || lapIndex <= 0) {
      return 0.0;
    }
    if (lapIndex > allScoringLaps.size()) {
      lapIndex = allScoringLaps.size();
    }
    double sum = 0.0;
    for (int i = 0; i < lapIndex; i++) {
      sum += allScoringLaps.get(i);
    }
    return sum;
  }

  @Override
  public boolean hasNoFullLaps() {
    return getTotalTime() == 0.0;
  }

  @Override
  public void setGapLeader(double gapLeader) {
    this.gapLeader = gapLeader;
  }

  public double getGapLeader() {
    return gapLeader;
  }

  @Override
  public void setGapPosition(double gapPosition) {
    this.gapPosition = gapPosition;
  }

  public double getGapPosition() {
    return gapPosition;
  }

  @Override
  public void setGapLeaderF1(double gapLeaderF1) {
    this.gapLeaderF1 = gapLeaderF1;
  }

  public double getGapLeaderF1() {
    return gapLeaderF1;
  }

  @Override
  public void setGapPositionF1(double gapPositionF1) {
    this.gapPositionF1 = gapPositionF1;
  }

  public double getGapPositionF1() {
    return gapPositionF1;
  }

  @Override
  public void setLapsDownLeader(int lapsDown) {
    this.lapsDownLeader = lapsDown;
  }

  public int getLapsDownLeader() {
    return lapsDownLeader;
  }

  @Override
  public void setLapsDownPosition(int lapsDown) {
    this.lapsDownPosition = lapsDown;
  }

  public int getLapsDownPosition() {
    return lapsDownPosition;
  }

  public double getEffectiveTotalLaps() {
    return effectiveTotalLaps;
  }

  public void setEffectiveTotalLaps(double effectiveTotalLaps) {
    this.effectiveTotalLaps = effectiveTotalLaps;
  }

  @Override
  public double getEffectiveLapCount() {
    return effectiveTotalLaps > 0 ? effectiveTotalLaps : getTotalLaps();
  }

  @Override
  public double getGapLeaderLaps() {
    return gapLeaderLaps;
  }

  @Override
  public void setGapLeaderLaps(double gapLeaderLaps) {
    this.gapLeaderLaps = gapLeaderLaps;
  }

  @Override
  public double getGapPositionLaps() {
    return gapPositionLaps;
  }

  @Override
  public void setGapPositionLaps(double gapPositionLaps) {
    this.gapPositionLaps = gapPositionLaps;
  }

  private List<Double> laneLaps = new ArrayList<>();

  public List<Double> getLaneLaps() {
    return laneLaps;
  }

  public void setLaneLaps(List<Double> laneLaps) {
    this.laneLaps = laneLaps != null ? laneLaps : new ArrayList<>();
  }

  private List<Double> laneFastestLaps = new ArrayList<>();

  public List<Double> getLaneFastestLaps() {
    return laneFastestLaps;
  }

  public void setLaneFastestLaps(List<Double> laneFastestLaps) {
    this.laneFastestLaps = laneFastestLaps != null ? laneFastestLaps : new ArrayList<>();
  }

  public Double getLaneFastestLap(int laneIndex) {
    if (laneIndex >= 0 && laneIndex < laneFastestLaps.size()) {
      return laneFastestLaps.get(laneIndex);
    }
    return null;
  }

  private double positionPoints;
  private double overallBonusPoints;
  private double heatPositionPoints;
  private double heatBonusPoints;
  private double bonusPoints;
  private double totalPoints;
  private java.util.Map<String, Double> overallBonusBreakdown = new java.util.HashMap<>();
  private java.util.Map<String, Double> heatBonusBreakdown = new java.util.HashMap<>();

  private static double round2(double val) {
    return Math.round(val * 100.0) / 100.0;
  }

  public double getPositionPoints() {
    return round2(positionPoints);
  }

  public void setPositionPoints(double positionPoints) {
    this.positionPoints = positionPoints;
  }

  public double getOverallBonusPoints() {
    return round2(overallBonusPoints);
  }

  public void setOverallBonusPoints(double overallBonusPoints) {
    this.overallBonusPoints = overallBonusPoints;
  }

  public double getHeatPositionPoints() {
    return round2(heatPositionPoints);
  }

  public void setHeatPositionPoints(double heatPositionPoints) {
    this.heatPositionPoints = heatPositionPoints;
  }

  public double getHeatBonusPoints() {
    return round2(heatBonusPoints);
  }

  public void setHeatBonusPoints(double heatBonusPoints) {
    this.heatBonusPoints = heatBonusPoints;
  }

  public double getBonusPoints() {
    return round2(bonusPoints);
  }

  public double getTotalBonusPoints() {
    return round2(bonusPoints);
  }

  public void setBonusPoints(double bonusPoints) {
    this.bonusPoints = bonusPoints;
  }

  public double getTotalPoints() {
    return round2(totalPoints);
  }

  public void setTotalPoints(double totalPoints) {
    this.totalPoints = totalPoints;
  }

  public java.util.Map<String, Double> getOverallBonusBreakdown() {
    return overallBonusBreakdown;
  }

  public void setOverallBonusBreakdown(java.util.Map<String, Double> overallBonusBreakdown) {
    this.overallBonusBreakdown =
        overallBonusBreakdown != null ? overallBonusBreakdown : new java.util.HashMap<>();
  }

  public java.util.Map<String, Double> getHeatBonusBreakdown() {
    return heatBonusBreakdown;
  }

  public void setHeatBonusBreakdown(java.util.Map<String, Double> heatBonusBreakdown) {
    this.heatBonusBreakdown =
        heatBonusBreakdown != null ? heatBonusBreakdown : new java.util.HashMap<>();
  }

  public boolean hasSegments() {
    return hasSegments;
  }

  public boolean isHasSegments() {
    return hasSegments;
  }

  public void setHasSegments(boolean hasSegments) {
    this.hasSegments = hasSegments;
  }

  @Override
  @com.fasterxml.jackson.annotation.JsonIgnore
  public String getParticipantId() {
    if (driver != null && driver.getEntityId() != null && !driver.getEntityId().isEmpty()) {
      return driver.getEntityId();
    }
    if (team != null && team.getEntityId() != null && !team.getEntityId().isEmpty()) {
      return "t_" + team.getEntityId();
    }
    if (team != null && team.getName() != null && !team.getName().isEmpty()) {
      return "t_" + team.getName();
    }
    if (getObjectId() != null) {
      return getObjectId();
    }
    return "";
  }

  public int getHeatsRaced() {
    return heatsRaced;
  }

  public void setHeatsRaced(int heatsRaced) {
    this.heatsRaced = heatsRaced;
  }

  public int getHeatsRemaining() {
    return heatsRemaining;
  }

  public void setHeatsRemaining(int heatsRemaining) {
    this.heatsRemaining = heatsRemaining;
  }

  public int getTotalHeats() {
    return totalHeats;
  }

  public void setTotalHeats(int totalHeats) {
    this.totalHeats = totalHeats;
  }

  public int getCrashes() {
    return crashes;
  }

  public void setCrashes(int crashes) {
    this.crashes = Math.max(0, crashes);
  }

  public void incrementCrashes() {
    this.crashes++;
  }

  public boolean isDisqualified() {
    return isDisqualified;
  }

  public void setDisqualified(boolean disqualified) {
    this.isDisqualified = disqualified;
  }
}
