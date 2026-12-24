package com.antigravity.race;

import com.antigravity.models.Car;
import com.antigravity.models.Driver;
import com.antigravity.proto.RaceFlag;
import com.antigravity.protocols.CarLocation;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class DriverHeatData extends ServerToClientObject
    implements GapParticipant, StandingsParticipant {

  private RaceParticipant driver;
  private Driver actualDriver;
  private int stepUpLaneIndex = 0;

  public int getStepUpLaneIndex() {
    return stepUpLaneIndex;
  }

  public void setStepUpLaneIndex(int stepUpLaneIndex) {
    this.stepUpLaneIndex = stepUpLaneIndex;
  }

  public boolean isStepUpLane() {
    return stepUpLaneIndex > 0;
  }

  public static class LapData {

    private double lapTime;
    private String driverId;
    private List<Double> segments = new ArrayList<>();
    private boolean isDrift;
    private boolean countTowardsRecords = true;

    public LapData(double lapTime, String driverId, List<Double> segments, boolean isDrift) {
      this(lapTime, driverId, segments, isDrift, true);
    }

    public LapData(
        double lapTime,
        String driverId,
        List<Double> segments,
        boolean isDrift,
        boolean countTowardsRecords) {
      this.lapTime = lapTime;
      this.driverId = driverId;
      if (segments != null) {
        this.segments = new ArrayList<>(segments);
      }
      this.isDrift = isDrift;
      this.countTowardsRecords = countTowardsRecords;
    }

    public LapData() {}

    public double getLapTime() {
      return lapTime;
    }

    public void setLapTime(double lapTime) {
      this.lapTime = lapTime;
    }

    public String getDriverId() {
      return driverId;
    }

    public void setDriverId(String driverId) {
      this.driverId = driverId;
    }

    public List<Double> getSegments() {
      return segments;
    }

    public void setSegments(List<Double> segments) {
      this.segments = segments != null ? new ArrayList<>(segments) : new ArrayList<>();
    }

    public boolean isDrift() {
      return isDrift;
    }

    public void setDrift(boolean drift) {
      isDrift = drift;
    }

    public boolean isCountTowardsRecords() {
      return countTowardsRecords;
    }

    public void setCountTowardsRecords(boolean countTowardsRecords) {
      this.countTowardsRecords = countTowardsRecords;
    }
  }

  private ArrayList<LapData> laps = new ArrayList<>();
  private double bestLapTime = 0.0f;
  private double reactionTime = -1.0;
  private double pendingLapTime = 0.0f;
  private double initialFuelLevel = 100.0;
  // The car on the track in this heat (#1210): a copy taken before the heat ran.
  private Car car;
  private double gapLeader = 0.0;
  private double gapPosition = 0.0;
  private double gapLeaderF1 = 0.0;
  private double gapPositionF1 = 0.0;
  private double gapLeaderLaps = 0.0;
  private double gapPositionLaps = 0.0;
  private double timeSinceLastLap = 0.0;
  private int lapsDownLeader = 0;
  private int lapsDownPosition = 0;
  private ArrayList<Double> segments = new ArrayList<>();
  private CarLocation currentLocation;
  private double penaltyLaps = 0;
  private double penaltyTime = 0.0;
  private int crashes = 0;
  private boolean disqualified = false;
  private double dqScorePercentage = 100.0;
  private double userLaps = 0;
  private double userTime = 0.0;
  private double dnfTime = 0.0;
  private double autoCalculatedLaps = 0;
  private int falseStarts = 0;
  private boolean isRefueling = false;
  private boolean canRefuel = false;
  private double remainingFalseStartTimePenalty = 0.0;
  private RaceFlag flag = RaceFlag.UNKNOWN_FLAG;
  private boolean isFinished = false;
  private double carryOverTime = 0.0;
  private boolean hasDriftTime = false;
  private int lane = 0;
  private int lapsLed = 0;
  private int trackCalls = 0;
  private double points = 0.0;
  private boolean isMinLapTime = false;
  private boolean isFalseStart = false;

  @JsonProperty("points")
  @JsonAlias({"heat_points", "heatPoints"})
  public double getPoints() {
    return points;
  }

  @JsonProperty("points")
  @JsonAlias({"heat_points", "heatPoints"})
  public void setPoints(double points) {
    this.points = points;
  }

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

  public void incrementTrackCalls() {
    this.trackCalls++;
  }

  public int getLane() {
    return lane;
  }

  public void setLane(int lane) {
    this.lane = lane;
  }

  public DriverHeatData(RaceParticipant driver, Driver actualDriver) {
    super();
    this.driver = driver;
    if (actualDriver != null) {
      this.actualDriver = actualDriver;
    } else if (driver != null) {
      this.actualDriver = driver.getDriver();
    }
  }

  public DriverHeatData(RaceParticipant driver) {
    this(driver, null);
  }

  public DriverHeatData() {
    super();
  }

  public void setLaps(List<LapData> laps) {
    this.laps.clear();
    if (laps != null) {
      this.laps.addAll(laps);
    }
  }

  public void setSegments(List<Double> segments) {
    this.segments.clear();
    if (segments != null) {
      this.segments.addAll(segments);
    }
  }

  public RaceParticipant getDriver() {
    return driver;
  }

  public void setDriver(RaceParticipant driver) {
    this.driver = driver;
  }

  public Driver getActualDriver() {
    return actualDriver;
  }

  public void setActualDriver(Driver actualDriver) {
    this.actualDriver = actualDriver;
  }

  public void addLap(double lapTime, boolean isDrift, boolean countTowardsRecords) {
    laps.add(
        new LapData(
            lapTime,
            actualDriver != null ? actualDriver.getEntityId() : "",
            new ArrayList<>(segments),
            isDrift,
            countTowardsRecords));
    if (countTowardsRecords) {
      if (bestLapTime == 0.0f || lapTime < bestLapTime) {
        bestLapTime = lapTime;
      }
    }
    segments.clear();
  }

  public double getCarryOverTime() {
    return carryOverTime;
  }

  public void setCarryOverTime(double carryOverTime) {
    this.carryOverTime = carryOverTime;
  }

  public void addSegment(double segmentTime) {
    segments.add(segmentTime);
  }

  public List<Double> getSegments() {
    return segments;
  }

  public int getLapCount() {
    return laps.size();
  }

  @Override
  public int getPhysicalLapCount() {
    return laps.size();
  }

  @Override
  public double getTimeAtLap(int lapIndex) {
    if (lapIndex <= 0) {
      return 0.0;
    }
    if (lapIndex > laps.size()) {
      lapIndex = laps.size();
    }
    double sum = 0.0;
    for (int i = 0; i < lapIndex; i++) {
      sum += laps.get(i).getLapTime();
    }
    return sum;
  }

  public double getAdjustedLapCount() {
    double base = (double) getLapCount() - penaltyLaps + userLaps + autoCalculatedLaps;
    if (isDisqualified()) {
      return base * (dqScorePercentage / 100.0);
    }
    return base;
  }

  public static final double LAP_COMPARISON_EPSILON = 1e-9;

  public static boolean hasReachedLapTarget(DriverHeatData dhd, long targetLaps) {
    return dhd != null
        && targetLaps > 0
        && dhd.getScoredLapCount() + LAP_COMPARISON_EPSILON >= targetLaps;
  }

  public static boolean isOneLapToGo(DriverHeatData dhd, long targetLaps) {
    if (dhd == null || targetLaps <= 0) {
      return false;
    }
    double scoredLaps = dhd.getScoredLapCount();
    return scoredLaps + LAP_COMPARISON_EPSILON >= targetLaps - 1
        && scoredLaps + LAP_COMPARISON_EPSILON < targetLaps;
  }

  public double getScoredLapCount() {
    if (isFinished) {
      return getAdjustedLapCount();
    }
    double base = (double) getLapCount() - penaltyLaps + userLaps;
    if (isDisqualified()) {
      return base * (dqScorePercentage / 100.0);
    }
    return base;
  }

  public List<LapData> getLaps() {
    return laps;
  }

  public double getLastLapTime() {
    if (laps.isEmpty()) {
      return 0.0f;
    }
    return laps.get(laps.size() - 1).getLapTime();
  }

  public double getAverageLapTime() {
    if (laps.isEmpty()) {
      return 0.0;
    }
    return getTotalTime() / laps.size();
  }

  public double getMedianLapTime() {
    // TODO(aufderheide): Extract the calculation into a utility class
    if (laps.isEmpty()) {
      return 0.0f;
    }
    ArrayList<Double> sortedLaps = new ArrayList<>();
    for (LapData lap : laps) {
      sortedLaps.add(lap.getLapTime());
    }
    Collections.sort(sortedLaps);
    int middle = sortedLaps.size() / 2;
    if (sortedLaps.size() % 2 == 1) {
      return sortedLaps.get(middle);
    } else {
      return (sortedLaps.get(middle - 1) + sortedLaps.get(middle)) / 2.0f;
    }
  }

  public double getBestLapTime() {
    if (bestLapTime == 0.0 && laps != null && !laps.isEmpty()) {
      double best = 0.0;
      for (LapData lap : laps) {
        if (lap != null && lap.isCountTowardsRecords() && lap.getLapTime() > 0) {
          if (best == 0.0 || lap.getLapTime() < best) {
            best = lap.getLapTime();
          }
        }
      }
      bestLapTime = best;
    }
    return bestLapTime;
  }

  public void setBestLapTime(double bestLapTime) {
    this.bestLapTime = bestLapTime;
  }

  public void recalculateBestLapTime() {
    this.bestLapTime = 0.0;
    getBestLapTime();
  }

  public double getReactionTime() {
    return reactionTime;
  }

  public void setReactionTime(double reactionTime) {
    this.reactionTime = reactionTime;
  }

  public double getPhysicalTotalTime() {
    double sum = 0.0f;
    for (LapData lap : laps) {
      sum += lap.getLapTime();
    }
    return sum;
  }

  public double getTotalTime() {
    return getPhysicalTotalTime() + userTime + penaltyTime + dnfTime;
  }

  public List<Double> getValidLapTimes() {
    List<Double> valid = new ArrayList<>();
    if (laps != null) {
      for (LapData lap : laps) {
        if (lap != null && lap.getLapTime() > 0) {
          valid.add(lap.getLapTime());
        }
      }
    }
    return valid;
  }

  @Override
  public List<Double> getSortedValidLapTimes() {
    List<Double> valid = getValidLapTimes();
    Collections.sort(valid);
    return valid;
  }

  @Override
  public double getBestLapRecordedTime() {
    double best = getBestLapTime();
    if (best <= 0.0 || laps == null || laps.isEmpty()) {
      return Double.MAX_VALUE;
    }
    for (int i = 0; i < laps.size(); i++) {
      LapData lap = laps.get(i);
      if (lap != null
          && lap.isCountTowardsRecords()
          && Math.abs(lap.getLapTime() - best) < 0.000001) {
        return getTimeAtLap(i + 1);
      }
    }
    return Double.MAX_VALUE;
  }

  public double getStandardDeviation() {
    List<Double> valid = getValidLapTimes();
    if (valid.size() <= 1) {
      return 0.0;
    }
    return RaceStatisticsUtils.calculateStdDev(valid, getAverageLapTime());
  }

  public double getConsistencyScore() {
    List<Double> valid = getValidLapTimes();
    if (valid.isEmpty()) {
      return 0.0;
    }
    if (valid.size() == 1) {
      return 100.0;
    }
    double avg = getAverageLapTime();
    if (avg <= 0.0) {
      return 0.0;
    }
    double std = getStandardDeviation();
    double cons = Math.max(0.0, 1.0 - (std / avg));
    return cons * 100.0;
  }

  public double getAverageTop5() {
    return RaceStatisticsUtils.calculateAverageTopN(getValidLapTimes(), 5);
  }

  public double getAverageTop10() {
    return RaceStatisticsUtils.calculateAverageTopN(getValidLapTimes(), 10);
  }

  public double getAverageTop15() {
    return RaceStatisticsUtils.calculateAverageTopN(getValidLapTimes(), 15);
  }

  public double getTop2Consecutive() {
    return RaceStatisticsUtils.calculateTopKConsecutive(getValidLapTimes(), 2);
  }

  public double getTop3Consecutive() {
    return RaceStatisticsUtils.calculateTopKConsecutive(getValidLapTimes(), 3);
  }

  public void reset() {
    laps.clear();
    segments.clear();
    bestLapTime = 0.0f;
    reactionTime = -1.0;
    pendingLapTime = 0.0f;
    gapLeader = 0.0;
    gapPosition = 0.0;
    gapLeaderF1 = 0.0;
    gapPositionF1 = 0.0;
    gapLeaderLaps = 0.0;
    gapPositionLaps = 0.0;
    timeSinceLastLap = 0.0;
    lapsDownLeader = 0;
    lapsDownPosition = 0;
    falseStarts = 0;
    remainingFalseStartTimePenalty = 0.0;
    penaltyLaps = 0.0;
    penaltyTime = 0.0;
    crashes = 0;
    disqualified = false;
    dqScorePercentage = 100.0;
    userLaps = 0.0;
    userTime = 0.0;
    dnfTime = 0.0;
    hasDriftTime = false;
    isFinished = false;
    trackCalls = 0;
    points = 0.0;
    autoCalculatedLaps = 0.0;
    lapsLed = 0;
    carryOverTime = 0.0;
    isRefueling = false;
    canRefuel = false;
    currentLocation = null;
    flag = RaceFlag.UNKNOWN_FLAG;
    isMinLapTime = false;
    isFalseStart = false;
  }

  public void resetForFalseStart() {
    int savedFalseStarts = falseStarts;
    boolean savedIsFalseStart = isFalseStart;
    double savedRemainingPenalty = remainingFalseStartTimePenalty;
    double savedPenaltyLaps = penaltyLaps;
    double savedPenaltyTime = penaltyTime;
    int savedCrashes = crashes;
    boolean savedDisqualified = disqualified;
    double savedDqScorePercentage = dqScorePercentage;
    double savedUserLaps = userLaps;
    double savedUserTime = userTime;
    reset();
    falseStarts = savedFalseStarts;
    isFalseStart = savedIsFalseStart;
    remainingFalseStartTimePenalty = savedRemainingPenalty;
    penaltyLaps = savedPenaltyLaps;
    penaltyTime = savedPenaltyTime;
    crashes = savedCrashes;
    disqualified = savedDisqualified;
    dqScorePercentage = savedDqScorePercentage;
    userLaps = savedUserLaps;
    userTime = savedUserTime;
  }

  @Override
  public boolean hasNoFullLaps() {
    return getLapCount() == 0;
  }

  public double getPendingLapTime() {
    return pendingLapTime;
  }

  public void setPendingLapTime(double pendingLapTime) {
    this.pendingLapTime = pendingLapTime;
  }

  public double getInitialFuelLevel() {
    return initialFuelLevel;
  }

  public void setInitialFuelLevel(double initialFuelLevel) {
    this.initialFuelLevel = initialFuelLevel;
  }

  public Car getCar() {
    return car;
  }

  public void setCar(Car car) {
    this.car = car;
  }

  public void addPendingLapTime(double lapTime) {
    this.pendingLapTime += lapTime;
  }

  public double getGapLeader() {
    if (isEmptyParticipant()) return 0.0;
    return gapLeader;
  }

  public void setGapLeader(double gapLeader) {
    this.gapLeader = gapLeader;
  }

  public double getGapPosition() {
    if (isEmptyParticipant()) return 0.0;
    return gapPosition;
  }

  public void setGapPosition(double gapPosition) {
    this.gapPosition = gapPosition;
  }

  public double getGapLeaderF1() {
    if (isEmptyParticipant()) return 0.0;
    return gapLeaderF1;
  }

  @Override
  public void setGapLeaderF1(double gapLeaderF1) {
    this.gapLeaderF1 = gapLeaderF1;
  }

  public double getGapPositionF1() {
    if (isEmptyParticipant()) return 0.0;
    return gapPositionF1;
  }

  @Override
  public void setGapPositionF1(double gapPositionF1) {
    this.gapPositionF1 = gapPositionF1;
  }

  public int getLapsDownLeader() {
    return lapsDownLeader;
  }

  @Override
  public void setLapsDownLeader(int lapsDownLeader) {
    this.lapsDownLeader = lapsDownLeader;
  }

  public int getLapsDownPosition() {
    return lapsDownPosition;
  }

  @Override
  public void setLapsDownPosition(int lapsDownPosition) {
    this.lapsDownPosition = lapsDownPosition;
  }

  public double getTimeSinceLastLap() {
    return timeSinceLastLap;
  }

  public void setTimeSinceLastLap(double timeSinceLastLap) {
    this.timeSinceLastLap = timeSinceLastLap;
  }

  @Override
  public double getEffectiveLapCount() {
    double base = getAdjustedLapCount();
    if (isFinished || autoCalculatedLaps > 0 || isDisqualified()) {
      return base;
    }
    double median = getMedianLapTime();
    if (median <= 0 || timeSinceLastLap <= 0) {
      return base;
    }
    double partial = timeSinceLastLap / median;
    if (partial >= 1.0) {
      partial = 0.99;
    } else if (partial < 0.0) {
      partial = 0.0;
    }
    return base + partial;
  }

  @Override
  public double getGapLeaderLaps() {
    if (isEmptyParticipant()) return 0.0;
    return gapLeaderLaps;
  }

  @Override
  public void setGapLeaderLaps(double gapLeaderLaps) {
    this.gapLeaderLaps = gapLeaderLaps;
  }

  @Override
  public double getGapPositionLaps() {
    if (isEmptyParticipant()) return 0.0;
    return gapPositionLaps;
  }

  @Override
  public void setGapPositionLaps(double gapPositionLaps) {
    this.gapPositionLaps = gapPositionLaps;
  }

  public CarLocation getCurrentLocation() {
    return currentLocation;
  }

  public void setCurrentLocation(CarLocation currentLocation) {
    this.currentLocation = currentLocation;
  }

  public double getPenaltyLaps() {
    return penaltyLaps;
  }

  public void setPenaltyLaps(double penaltyLaps) {
    this.penaltyLaps = penaltyLaps;
  }

  public double getUserLaps() {
    return userLaps;
  }

  public void setUserLaps(double userLaps) {
    this.userLaps = userLaps;
  }

  public double getUserTime() {
    return userTime;
  }

  public void setUserTime(double userTime) {
    this.userTime = userTime;
  }

  public double getAutoCalculatedLaps() {
    return autoCalculatedLaps;
  }

  public boolean isRefueling() {
    return isRefueling;
  }

  public void setRefueling(boolean refueling) {
    isRefueling = refueling;
  }

  public boolean isCanRefuel() {
    return canRefuel;
  }

  public void setCanRefuel(boolean canRefuel) {
    this.canRefuel = canRefuel;
  }

  public void setAutoCalculatedLaps(double autoCalculatedLaps) {
    this.autoCalculatedLaps = autoCalculatedLaps;
  }

  public int getFalseStarts() {
    return falseStarts;
  }

  public void setFalseStarts(int falseStarts) {
    this.falseStarts = falseStarts;
  }

  public void incrementFalseStarts() {
    this.falseStarts++;
  }

  public double getRemainingFalseStartTimePenalty() {
    return remainingFalseStartTimePenalty;
  }

  public void setRemainingFalseStartTimePenalty(double remainingFalseStartTimePenalty) {
    this.remainingFalseStartTimePenalty = remainingFalseStartTimePenalty;
  }

  public RaceFlag getFlag() {
    return flag;
  }

  public void setFlag(RaceFlag flag) {
    this.flag = flag;
  }

  public boolean isFinished() {
    return isFinished;
  }

  @Override
  public double getTotalPoints() {
    return 0.0;
  }

  public void setFinished(boolean isFinished) {
    this.isFinished = isFinished;
  }

  public void markDriftTime() {
    this.hasDriftTime = true;
  }

  public boolean consumeDriftTime() {
    boolean result = hasDriftTime;
    hasDriftTime = false;
    return result;
  }

  public boolean isHasDriftTime() {
    return hasDriftTime;
  }

  public void setHasDriftTime(boolean hasDriftTime) {
    this.hasDriftTime = hasDriftTime;
  }

  @Override
  @com.fasterxml.jackson.annotation.JsonIgnore
  public boolean isEmptyParticipant() {
    return actualDriver == null || actualDriver.isEmpty();
  }

  @Override
  @com.fasterxml.jackson.annotation.JsonIgnore
  public String getParticipantId() {
    if (driver != null) {
      return driver.getParticipantId();
    }
    if (actualDriver != null
        && actualDriver.getEntityId() != null
        && !actualDriver.getEntityId().isEmpty()) {
      return actualDriver.getEntityId();
    }
    if (getObjectId() != null) {
      return getObjectId();
    }
    return "";
  }

  @Override
  @com.fasterxml.jackson.annotation.JsonIgnore
  public int getSeed() {
    return driver != null ? driver.getSeed() : 0;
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

  @Override
  public boolean isDisqualified() {
    return disqualified;
  }

  public void setDisqualified(boolean disqualified) {
    this.disqualified = disqualified;
  }

  public double getPenaltyTime() {
    return penaltyTime;
  }

  public void setPenaltyTime(double penaltyTime) {
    this.penaltyTime = Math.max(0.0, penaltyTime);
  }

  public double getDnfTime() {
    return dnfTime;
  }

  public void setDnfTime(double dnfTime) {
    this.dnfTime = Math.max(0.0, dnfTime);
  }

  public double getDqScorePercentage() {
    return dqScorePercentage;
  }

  public void setDqScorePercentage(double dqScorePercentage) {
    this.dqScorePercentage = dqScorePercentage;
  }

  @JsonProperty("is_min_lap_time")
  @JsonAlias("isMinLapTime")
  public boolean isMinLapTime() {
    return isMinLapTime;
  }

  @JsonProperty("is_min_lap_time")
  @JsonAlias("isMinLapTime")
  public void setMinLapTime(boolean isMinLapTime) {
    this.isMinLapTime = isMinLapTime;
  }

  @JsonProperty("is_false_start")
  @JsonAlias("isFalseStart")
  public boolean isFalseStart() {
    return isFalseStart;
  }

  @JsonProperty("is_false_start")
  @JsonAlias("isFalseStart")
  public void setFalseStart(boolean isFalseStart) {
    this.isFalseStart = isFalseStart;
  }
}
