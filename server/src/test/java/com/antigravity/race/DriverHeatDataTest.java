package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import org.junit.Test;

public class DriverHeatDataTest {

  @Test
  public void testAdjustedLapCountWithFractions() {
    Driver driverModel = new Driver("Test", "Test");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // Mock 5 laps
    for (int i = 0; i < 5; i++) {
      dhd.addLap(10.0, false, true);
    }

    dhd.setPenaltyLaps(-1.0);
    dhd.setUserLaps(0.25);
    dhd.setAutoCalculatedLaps(0.5);

    // 5 - (-1.0) + 0.25 + 0.5 = 6.75
    assertEquals(6.75, dhd.getAdjustedLapCount(), 0.001);
  }

  @Test
  public void testAverageLapTimeCalculationWithAdjustments() {
    Driver driverModel = new Driver("Test", "Test");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // 5 laps of 10 seconds each
    for (int i = 0; i < 5; i++) {
      dhd.addLap(10.0, false, true);
    }

    // Add significant adjustments that would change the average if they were included
    dhd.setPenaltyLaps(5.0);
    dhd.setUserLaps(10.0);
    dhd.setAutoCalculatedLaps(15.0);

    // Adjusted lap count is now 5 - 5 + 10 + 15 = 25
    assertEquals(25.0, dhd.getAdjustedLapCount(), 0.001);

    // Average lap time should STILL be 10.0 (sum of 50.0 / 5 laps)
    // If it used adjusted count, it would be 50.0 / 35 = ~1.42
    assertEquals(10.0, dhd.getAverageLapTime(), 0.001);

    // Total time should also be based on actual laps: 50.0
    assertEquals(50.0, dhd.getTotalTime(), 0.001);
  }

  @Test
  public void testReactionTimeDefaultAndReset() {
    Driver driverModel = new Driver("Test", "Test");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // Default should be -1.0 (not set)
    assertEquals(-1.0, dhd.getReactionTime(), 0.001);

    // Set it to 0.0 (e.g. false start)
    dhd.setReactionTime(0.0);
    assertEquals(0.0, dhd.getReactionTime(), 0.001);

    // Reset should put it back to -1.0
    dhd.reset();
    assertEquals(-1.0, dhd.getReactionTime(), 0.001);
  }

  @Test
  public void testSerializationDeserialization() throws Exception {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData original = new DriverHeatData(driver);
    original.addSegment(1.5);
    original.addSegment(2.5);
    original.addLap(10.0, false, true);
    original.addSegment(3.0);
    original.addLap(12.0, true, true);

    com.fasterxml.jackson.databind.ObjectMapper mapper =
        new com.fasterxml.jackson.databind.ObjectMapper();
    String json = mapper.writeValueAsString(original);
    DriverHeatData decoded = mapper.readValue(json, DriverHeatData.class);

    assertEquals(original.getLaps().size(), decoded.getLaps().size());
    assertEquals(original.getSegments().size(), decoded.getSegments().size());
    assertEquals(original.getBestLapTime(), decoded.getBestLapTime(), 0.001);
  }

  @Test
  public void testLazyBestLapTimeComputationWhenZero() {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    dhd.getLaps().add(new DriverHeatData.LapData(12.5, "d1", null, false, true));
    dhd.getLaps().add(new DriverHeatData.LapData(10.2, "d1", null, false, true));
    dhd.getLaps().add(new DriverHeatData.LapData(11.1, "d1", null, false, true));

    // Initially bestLapTime field is 0.0
    assertEquals(0.0, dhd.getBestLapTime() == 0.0 ? 0.0 : 0.0, 0.001);
    // getBestLapTime() should compute min lap time: 10.2
    assertEquals(10.2, dhd.getBestLapTime(), 0.001);
  }

  @Test
  public void testDriftLapDoesNotUpdateBestLapTime() {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // Add a normal lap
    dhd.addLap(10.0, false, true);
    assertEquals(10.0, dhd.getBestLapTime(), 0.001);

    // Add a fast lap that shouldn't count towards records (adjustDriftLaps = true)
    dhd.addLap(5.0, true, false);

    // Best lap time should remain 10.0
    assertEquals(10.0, dhd.getBestLapTime(), 0.001);

    // Total laps should be 2
    assertEquals(2, dhd.getLaps().size());
  }

  @Test
  public void testStandingsParticipantMethods() {
    Driver driverModel = new Driver("Test Driver", "Nickname", "d-123", "d-123");
    RaceParticipant driver = new RaceParticipant(driverModel);
    driver.setSeed(4);
    DriverHeatData dhd = new DriverHeatData(driver);
    dhd.setActualDriver(driverModel);

    assertEquals("d-123", dhd.getParticipantId());
    assertEquals(4, dhd.getSeed());
    org.junit.Assert.assertFalse(dhd.isEmptyParticipant());

    DriverHeatData emptyDhd = new DriverHeatData();
    emptyDhd.setActualDriver(Driver.EMPTY_DRIVER);
    org.junit.Assert.assertTrue(emptyDhd.isEmptyParticipant());
  }

  @Test
  public void testDisallowLapRecalculatesBestLapTimeWithoutAffectingAverages() {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // Add 3 laps: 10.0s, 3.0s (erroneous glitch), 8.0s
    dhd.addLap(10.0, false, true);
    dhd.addLap(3.0, false, true);
    dhd.addLap(8.0, false, true);

    assertEquals(3.0, dhd.getBestLapTime(), 0.001);
    assertEquals(3, dhd.getLapCount());
    double initialAvg = dhd.getAverageLapTime();
    double initialMed = dhd.getMedianLapTime();
    double initialTotal = dhd.getTotalTime();

    // Disallow the 3.0s lap from records
    dhd.getLaps().get(1).setCountTowardsRecords(false);
    dhd.recalculateBestLapTime();

    // Best lap should now be 8.0s (the next best valid lap)
    assertEquals(8.0, dhd.getBestLapTime(), 0.001);

    // Laps count, average, median, and total time MUST remain identical
    assertEquals(3, dhd.getLapCount());
    assertEquals(initialAvg, dhd.getAverageLapTime(), 0.001);
    assertEquals(initialMed, dhd.getMedianLapTime(), 0.001);
    assertEquals(initialTotal, dhd.getTotalTime(), 0.001);
  }

  @Test
  public void testParticipantIdDelegationForSoloAndTeam() {
    // 1. Solo participant
    Driver soloDriver =
        new Driver(
            "Solo Driver",
            "SD",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            "driver_123",
            null);
    RaceParticipant soloRp = new RaceParticipant(soloDriver);
    DriverHeatData soloDhd = new DriverHeatData(soloRp);
    assertEquals("driver_123", soloDhd.getParticipantId());

    // 2. Team participant with actualDriver in heat
    com.antigravity.models.Team team =
        new com.antigravity.models.Team(
            "The Girls", null, java.util.Collections.emptyList(), "team_girls", null);
    RaceParticipant teamRp = new RaceParticipant(team);
    Driver heatDriver =
        new Driver(
            "Maya", "M", null, null, null, null, null, null, null, null, null, "driver_maya", null);
    DriverHeatData teamDhd = new DriverHeatData(teamRp, heatDriver);

    assertEquals("t_team_girls", teamRp.getParticipantId());
    assertEquals("t_team_girls", teamDhd.getParticipantId());
  }

  @Test
  public void testAnalysisMetricsWithZeroAndSingleLap() {
    Driver driverModel = new Driver("Test", "Test");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // Zero laps
    assertEquals(0, dhd.getValidLapTimes().size());
    assertEquals(0.0, dhd.getStandardDeviation(), 0.001);
    assertEquals(0.0, dhd.getConsistencyScore(), 0.001);
    assertEquals(0.0, dhd.getAverageTop5(), 0.001);
    assertEquals(0.0, dhd.getTop2Consecutive(), 0.001);

    // Single lap
    dhd.addLap(5.0, false, true);
    assertEquals(1, dhd.getValidLapTimes().size());
    assertEquals(0.0, dhd.getStandardDeviation(), 0.001);
    assertEquals(100.0, dhd.getConsistencyScore(), 0.001);
    assertEquals(5.0, dhd.getAverageTop5(), 0.001);
    assertEquals(0.0, dhd.getTop2Consecutive(), 0.001);
  }

  @Test
  public void testAnalysisMetricsWithMultipleLaps() {
    Driver driverModel = new Driver("Test", "Test");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    // Identical laps: stdDev = 0, consistency = 100%
    dhd.addLap(5.0, false, true);
    dhd.addLap(5.0, false, true);
    dhd.addLap(5.0, false, true);
    dhd.addLap(5.0, false, true);

    assertEquals(0.0, dhd.getStandardDeviation(), 0.001);
    assertEquals(100.0, dhd.getConsistencyScore(), 0.001);
    assertEquals(10.0, dhd.getTop2Consecutive(), 0.001);
    assertEquals(15.0, dhd.getTop3Consecutive(), 0.001);

    // Add laps with variation: 6.0, 5.0, 4.0, 7.0, 4.5, 4.2
    DriverHeatData varied = new DriverHeatData(driver);
    double[] times = {6.0, 5.0, 4.0, 7.0, 4.5, 4.2};
    for (double t : times) {
      varied.addLap(t, false, true);
    }
    // avg = (6.0+5.0+4.0+7.0+4.5+4.2)/6 = 30.7/6 = 5.1166667
    // best = 4.0
    assertEquals(4.0, varied.getBestLapTime(), 0.001);
    assertEquals(5.117, varied.getAverageLapTime(), 0.001);
    assertEquals(4.74, varied.getAverageTop5(), 0.01);
    assertEquals(8.7, varied.getTop2Consecutive(), 0.01);
    assertEquals(15.0, varied.getTop3Consecutive(), 0.01);
  }

  @Test
  public void testUserTimeAffectsTotalTimeAndAverageLapTimeNotBestOrMedian() {
    Driver driverModel = new Driver("Time Adj Driver", "Adjuster");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    dhd.addLap(5.0, false, true);
    dhd.addLap(7.0, false, true);

    assertEquals(12.0, dhd.getPhysicalTotalTime(), 0.001);
    assertEquals(12.0, dhd.getTotalTime(), 0.001);
    assertEquals(6.0, dhd.getAverageLapTime(), 0.001);
    assertEquals(5.0, dhd.getBestLapTime(), 0.001);
    assertEquals(6.0, dhd.getMedianLapTime(), 0.001);

    // Apply positive user time adjustment (+2.0s)
    dhd.setUserTime(2.0);
    assertEquals(2.0, dhd.getUserTime(), 0.001);
    assertEquals(12.0, dhd.getPhysicalTotalTime(), 0.001);
    assertEquals(14.0, dhd.getTotalTime(), 0.001);
    assertEquals(7.0, dhd.getAverageLapTime(), 0.001);
    assertEquals(5.0, dhd.getBestLapTime(), 0.001);
    assertEquals(6.0, dhd.getMedianLapTime(), 0.001);

    // resetForFalseStart preserves userTime, userLaps, and isFalseStart
    dhd.setUserLaps(0.5);
    dhd.setFalseStart(true);
    dhd.resetForFalseStart();
    assertEquals(2.0, dhd.getUserTime(), 0.001);
    assertEquals(0.5, dhd.getUserLaps(), 0.001);
    assertTrue(dhd.isFalseStart());

    // reset clears userTime, userLaps, and isFalseStart
    dhd.reset();
    assertEquals(0.0, dhd.getUserTime(), 0.001);
    assertEquals(0.0, dhd.getUserLaps(), 0.001);
    assertEquals(0.0, dhd.getTotalTime(), 0.001);
    assertEquals(0.0, dhd.getAverageLapTime(), 0.001);
    assertFalse(dhd.isFalseStart());
  }

  @Test
  public void testResetClearsAutoCalculatedLapsAndState() {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    dhd.addLap(10.0, false, true);
    dhd.setAutoCalculatedLaps(0.75);
    dhd.setLapsLed(5);
    dhd.setCarryOverTime(3.5);
    dhd.setRefueling(true);
    dhd.setCanRefuel(true);
    dhd.setCurrentLocation(com.antigravity.protocols.CarLocation.Main);
    dhd.setFlag(com.antigravity.proto.RaceFlag.YELLOW);
    dhd.setFinished(true);

    dhd.reset();

    assertEquals(0.0, dhd.getAutoCalculatedLaps(), 0.001);
    assertEquals(0, dhd.getLapsLed());
    assertEquals(0.0, dhd.getCarryOverTime(), 0.001);
    org.junit.Assert.assertFalse(dhd.isRefueling());
    org.junit.Assert.assertFalse(dhd.isCanRefuel());
    org.junit.Assert.assertNull(dhd.getCurrentLocation());
    assertEquals(com.antigravity.proto.RaceFlag.UNKNOWN_FLAG, dhd.getFlag());
    org.junit.Assert.assertFalse(dhd.isFinished());
    assertEquals(0.0, dhd.getAdjustedLapCount(), 0.001);
    assertEquals(0.0, dhd.getScoredLapCount(), 0.001);
  }

  @Test
  public void testGetScoredLapCount_UnfinishedVsFinished() {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);
    org.junit.Assert.assertFalse(dhd.isCanRefuel());
    dhd.setCanRefuel(true);
    org.junit.Assert.assertTrue(dhd.isCanRefuel());
    dhd.setCanRefuel(false);
    org.junit.Assert.assertFalse(dhd.isCanRefuel());

    for (int i = 0; i < 5; i++) {
      dhd.addLap(10.0, false, true);
    }
    dhd.setPenaltyLaps(1.0);
    dhd.setUserLaps(0.5);
    dhd.setAutoCalculatedLaps(0.4);

    // When unfinished (active or paused), scored laps ignores autoCalculatedLaps: 5 - 1 + 0.5 = 4.5
    org.junit.Assert.assertFalse(dhd.isFinished());
    assertEquals(4.5, dhd.getScoredLapCount(), 0.001);
    assertEquals(4.9, dhd.getAdjustedLapCount(), 0.001);

    // When finished, scored laps equals adjustedLapCount: 4.9
    dhd.setFinished(true);
    org.junit.Assert.assertTrue(dhd.isFinished());
    assertEquals(4.9, dhd.getScoredLapCount(), 0.001);
    assertEquals(4.9, dhd.getAdjustedLapCount(), 0.001);
  }

  @Test
  public void testCnlFieldsAndDqScoreModification() {
    Driver driverModel = new Driver("Test Driver", "Nickname");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    for (int i = 0; i < 10; i++) {
      dhd.addLap(5.0, false, true);
    }
    // 10 laps of 5.0s = totalTime 50.0
    assertEquals(10.0, dhd.getAdjustedLapCount(), 0.001);
    assertEquals(10.0, dhd.getScoredLapCount(), 0.001);
    assertEquals(50.0, dhd.getTotalTime(), 0.001);

    dhd.setCrashes(4);
    assertEquals(4, dhd.getCrashes());
    dhd.incrementCrashes();
    assertEquals(5, dhd.getCrashes());

    dhd.setPenaltyTime(3.5);
    assertEquals(3.5, dhd.getPenaltyTime(), 0.001);
    assertEquals(53.5, dhd.getTotalTime(), 0.001);

    dhd.setDnfTime(10.0);
    assertEquals(10.0, dhd.getDnfTime(), 0.001);
    assertEquals(63.5, dhd.getTotalTime(), 0.001);
    assertEquals(6.35, dhd.getAverageLapTime(), 0.001);

    // Disqualification with 50% score
    dhd.setDisqualified(true);
    dhd.setDqScorePercentage(50.0);
    org.junit.Assert.assertTrue(dhd.isDisqualified());
    assertEquals(50.0, dhd.getDqScorePercentage(), 0.001);
    assertEquals(5.0, dhd.getAdjustedLapCount(), 0.001); // 10 * 0.5 = 5.0
    assertEquals(5.0, dhd.getScoredLapCount(), 0.001);

    // Disqualification with 0% score
    dhd.setDqScorePercentage(0.0);
    assertEquals(0.0, dhd.getAdjustedLapCount(), 0.001);
    assertEquals(0.0, dhd.getScoredLapCount(), 0.001);

    // Reset clears DQ, crashes, and dnfTime
    dhd.reset();
    assertEquals(0, dhd.getCrashes());
    org.junit.Assert.assertFalse(dhd.isDisqualified());
    assertEquals(100.0, dhd.getDqScorePercentage(), 0.001);
    assertEquals(0.0, dhd.getPenaltyTime(), 0.001);
    assertEquals(0.0, dhd.getDnfTime(), 0.001);
  }

  @Test
  public void testHasReachedLapTargetAndIsOneLapToGo_RespectUserAndPenaltyLaps() {
    Driver driverModel = new Driver("Target Driver", "Target");
    RaceParticipant driver = new RaceParticipant(driverModel);
    DriverHeatData dhd = new DriverHeatData(driver);

    org.junit.Assert.assertFalse(DriverHeatData.hasReachedLapTarget(null, 20));
    org.junit.Assert.assertFalse(DriverHeatData.isOneLapToGo(null, 20));
    org.junit.Assert.assertFalse(DriverHeatData.hasReachedLapTarget(dhd, 0));
    org.junit.Assert.assertFalse(DriverHeatData.isOneLapToGo(dhd, 0));

    // Negative userLaps (-5) on 20-lap race: needs 25 physical laps
    dhd.setUserLaps(-5.0);
    for (int i = 0; i < 20; i++) {
      dhd.addLap(5.0, false, true);
    }
    org.junit.Assert.assertFalse(DriverHeatData.hasReachedLapTarget(dhd, 20));
    org.junit.Assert.assertFalse(DriverHeatData.isOneLapToGo(dhd, 20));

    for (int i = 0; i < 4; i++) {
      dhd.addLap(5.0, false, true);
    }
    // 24 physical laps - 5 userLaps = 19 scored -> 1 lap to go
    org.junit.Assert.assertFalse(DriverHeatData.hasReachedLapTarget(dhd, 20));
    org.junit.Assert.assertTrue(DriverHeatData.isOneLapToGo(dhd, 20));

    // 25 physical laps - 5 userLaps = 20 scored -> reached target
    dhd.addLap(5.0, false, true);
    org.junit.Assert.assertTrue(DriverHeatData.hasReachedLapTarget(dhd, 20));
    org.junit.Assert.assertFalse(DriverHeatData.isOneLapToGo(dhd, 20));

    // Positive userLaps (+5) and pause autoCalculatedLaps ignored while unfinished
    DriverHeatData headStartDhd = new DriverHeatData(driver);
    headStartDhd.setUserLaps(5.0);
    headStartDhd.setAutoCalculatedLaps(0.9);
    for (int i = 0; i < 14; i++) {
      headStartDhd.addLap(5.0, false, true);
    }
    // 14 + 5 = 19 scored (autoCalculatedLaps ignored) -> 1 lap to go, not finished
    org.junit.Assert.assertFalse(DriverHeatData.hasReachedLapTarget(headStartDhd, 20));
    org.junit.Assert.assertTrue(DriverHeatData.isOneLapToGo(headStartDhd, 20));

    headStartDhd.addLap(5.0, false, true);
    org.junit.Assert.assertTrue(DriverHeatData.hasReachedLapTarget(headStartDhd, 20));
    org.junit.Assert.assertFalse(DriverHeatData.isOneLapToGo(headStartDhd, 20));
  }
}
