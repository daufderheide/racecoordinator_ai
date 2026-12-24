package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.GroupOptions;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.FinishMethod;
import com.antigravity.models.HeatScoring.HeatRanking;
import com.antigravity.models.HeatScoring.HeatRankingTiebreaker;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.OverallScoring.OverallRanking;
import com.antigravity.models.OverallScoring.OverallRankingTiebreaker;
import com.antigravity.models.PointsScoring;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

public class OverallStandingsTest {

  private RaceParticipant createDriver(String name, String id) {
    // Driver(name, nickname, entityId, objectId)
    Driver d = new Driver(name, "nick", id, null);
    // RaceParticipant(driver, objectId)
    return new RaceParticipant(d, id);
  }

  private Heat createHeat(
      int number,
      RaceParticipant p1,
      double laps1,
      double time1,
      RaceParticipant p2,
      double laps2,
      double time2) {
    List<DriverHeatData> dhdList = new ArrayList<>();

    DriverHeatData d1 = new DriverHeatData(p1);
    // Add laps to simulate average time
    for (int i = 0; i < laps1; i++) {
      d1.addLap(time1 / laps1, false, true);
    }

    DriverHeatData d2 = new DriverHeatData(p2);
    for (int i = 0; i < laps2; i++) {
      d2.addLap(time2 / laps2, false, true);
    }

    dhdList.add(d1);
    dhdList.add(d2);

    HeatScoring scoring =
        new HeatScoring(
            FinishMethod.Lap, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);

    return new Heat(number, dhdList, scoring, false);
  }

  @Test
  public void testSimpleRanking() {
    // Use FASTEST_LAP_TIME as tiebreaker
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    // Heat 1: P1 wins (10 laps, 100s), P2 (9 laps, 100s)
    heats.add(createHeat(1, p1, 10, 100.0, p2, 9, 100.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(10.0, p1.getTotalLaps(), 0.001);
    assertEquals(9.0, p2.getTotalLaps(), 0.001);
  }

  @Test
  public void testDroppedHeats() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.MEDIAN_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(1, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.MEDIAN_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    List<Heat> heats = new ArrayList<>();
    RaceParticipant dummy = createDriver("Dummy", "dummy");

    // Heat 1: 10 laps (Good)
    heats.add(createHeat(1, p1, 10, 100.0, dummy, 0, 0));
    // Heat 2: 5 laps (Bad heat - should be dropped)
    heats.add(createHeat(2, p1, 5, 200.0, dummy, 0, 0));
    // Heat 3: 12 laps (Best heat)
    heats.add(createHeat(3, p1, 12, 120.0, dummy, 0, 0));

    // Should drop Heat 2 (5 laps). Total = 10 + 12 = 22. Total time = 100 + 120 =
    // 220.
    os.recalculate(drivers, heats);

    assertEquals(22.0, p1.getTotalLaps(), 0.001);
    assertEquals(220.0, p1.getTotalTime(), 0.001);
  }

  @Test
  public void testTiebreakers() {
    // Main criteria: LAP_COUNT, Tiebreaker: AVERAGE_LAP_TIME
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    // Both P1 and P2 have 10 laps, but P1 is faster (100s vs 110s)
    heats.add(createHeat(1, p1, 10, 100.0, p2, 10, 110.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(10.0, p1.getAverageLapTime(), 0.001);
    assertEquals(11.0, p2.getAverageLapTime(), 0.001);

    // Switch to MEDIAN_LAP_TIME
    heatScoring =
        new HeatScoring(
            FinishMethod.Lap, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.MEDIAN_LAP_TIME);
    overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.MEDIAN_LAP_TIME);
    os = new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    p1 = createDriver("D1", "id1");
    p2 = createDriver("D2", "id2");
    drivers.clear();
    drivers.add(p1);
    drivers.add(p2);
    heats.clear();

    // P1: 10, 10, 10 (Median 10)
    // P2: 5, 15, 15 (Median 15)
    // Both have 30s total, 3 laps.

    DriverHeatData d1 = new DriverHeatData(p1);
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);
    d1.addLap(10.0, false, true);

    DriverHeatData d2 = new DriverHeatData(p2);
    d2.addLap(5.0, false, true);
    d2.addLap(15.0, false, true);
    d2.addLap(15.0, false, true);

    List<DriverHeatData> dhdList = new ArrayList<>();
    dhdList.add(d1);
    dhdList.add(d2);
    heats.add(new Heat(1, dhdList, heatScoring, false));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(10.0, p1.getMedianLapTime(), 0.001);
    assertEquals(15.0, p2.getMedianLapTime(), 0.001);
  }

  @Test
  public void testSeedOrderTieBreaker() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    p1.setSeed(1);
    p2.setSeed(2);

    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    heats.add(createHeat(1, p1, 10, 100.0, p2, 10, 100.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(p1, drivers.get(0));
    assertEquals(p2, drivers.get(1));
  }

  @Test
  public void testOverallRankingSeedOrderTieBreaker() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.TOTAL_TIME, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    p1.setSeed(1);
    p2.setSeed(2);

    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    heats.add(createHeat(1, p1, 10, 100.0, p2, 10, 100.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(p1, drivers.get(0));
    assertEquals(p2, drivers.get(1));
  }

  @Test
  public void testAverageLapRanking() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.AVERAGE_LAP, OverallRankingTiebreaker.TOTAL_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    // P1: 10 laps, 100s (Average 10s)
    // P2: 10 laps, 90s (Average 9s) - P2 should be #1
    heats.add(createHeat(1, p1, 10, 100.0, p2, 10, 90.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
    assertEquals(9.0, p2.getAverageLapTime(), 0.001);
    assertEquals(10.0, p1.getAverageLapTime(), 0.001);
  }

  @Test
  public void testEmptyLaneOverallRanking() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = new RaceParticipant(Driver.EMPTY_DRIVER, "empty");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p2); // Empty lane first
    drivers.add(p1);

    List<Heat> heats = new ArrayList<>();
    // Heat 1: P1 has 10 laps, P2 (empty) has 0
    heats.add(createHeat(1, p1, 10, 100.0, p2, 0, 0));

    os.recalculate(drivers, heats);

    // D1 (real) should be rank 1, Empty should be rank 99
    assertEquals(1, p1.getRank());
    assertEquals(99, p2.getRank());

    // Verify sorting order in the list (Empty should be at the bottom)
    assertEquals(p1, drivers.get(0));
    assertEquals(p2, drivers.get(1));
  }

  @Test
  public void testFractionalOverallStandings() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    List<Heat> heats = new ArrayList<>();
    RaceParticipant dummy = createDriver("Dummy", "dummy");

    // Heat 1: 10.25 laps
    Heat h1 = createHeat(1, p1, 10, 100.0, dummy, 0, 0);
    h1.getDrivers().get(0).setUserLaps(0.25);
    heats.add(h1);

    // Heat 2: 5.5 laps
    Heat h2 = createHeat(2, p1, 5, 50.0, dummy, 0, 0);
    h2.getDrivers().get(0).setUserLaps(0.5);
    heats.add(h2);

    // Total should be 10.25 + 5.5 = 15.75
    os.recalculate(drivers, heats);

    assertEquals(15.75, p1.getTotalLaps(), 0.001);
  }

  @Test
  public void testZeroTimeRanking() {
    // Main criteria: TOTAL_TIME
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.TOTAL_TIME, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.TOTAL_TIME, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    // P1: 0 laps, 0s
    // P2: 1 lap, 10s
    // P2 should be #1 because 10s is an actual time, while 0s means no progress.
    heats.add(createHeat(1, p1, 0, 0.0, p2, 1, 10.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
  }

  @Test
  public void testMinAdvancingSimple() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    // Enable min advancing 1
    GroupOptions groupOptions = new GroupOptions(true, 1, false, true, false, true, 1);
    OverallStandings os = new OverallStandings(heatScoring, overallScoring, groupOptions, false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(p2);

    List<Heat> heats = new ArrayList<>();
    // P1: 10 laps, P2: 12 laps. Normally P2 is #1.
    heats.add(createHeat(1, p1, 10, 100.0, p2, 12, 120.0));

    os.recalculate(drivers, heats);

    // With minAdvancing 1, D1 and D2 are in group 0 (default).
    // Top 1 advances. Since D2 is better, D2 is forced top.
    // Result should be D2, D1.
    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
  }

  @Test
  public void testMinAdvancingMultipleGroups() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    // Enable min advancing 1
    GroupOptions groupOptions = new GroupOptions(true, 2, false, true, false, true, 1);
    OverallStandings os = new OverallStandings(heatScoring, overallScoring, groupOptions, false);

    RaceParticipant g1_p1 = createDriver("G1P1", "g1p1");
    RaceParticipant g1_p2 = createDriver("G1P2", "g1p2");
    RaceParticipant g2_p1 = createDriver("G2P1", "g2p1");
    RaceParticipant g2_p2 = createDriver("G2P2", "g2p2");

    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(g1_p1);
    drivers.add(g1_p2);
    drivers.add(g2_p1);
    drivers.add(g2_p2);

    List<Heat> heats = new ArrayList<>();
    // Group 1: P2 wins (20 laps), P1 second (10 laps) -> P2 advances
    Heat h1 = createHeat(1, g1_p1, 10, 100.0, g1_p2, 20, 200.0);
    h1.setGroup(1);
    heats.add(h1);

    // Group 2: P1 wins (15 laps), P2 second (5 laps) -> P1 advances
    Heat h2 = createHeat(2, g2_p1, 15, 150.0, g2_p2, 5, 50.0);
    h2.setGroup(2);
    heats.add(h2);

    os.recalculate(drivers, heats);

    // Forced Top: g1_p2 (20 laps) and g2_p1 (15 laps).
    // Sorted: g1_p2 (Rank 1), g2_p1 (Rank 2)
    // The Rest: g1_p1 (10 laps) and g2_p2 (5 laps)
    // Sorted: g1_p1 (Rank 3), g2_p2 (Rank 4)

    assertEquals(1, g1_p2.getRank());
    assertEquals(2, g2_p1.getRank());
    assertEquals(3, g1_p1.getRank());
    assertEquals(4, g2_p2.getRank());
  }

  @Test
  public void testMinAdvancingNotEnoughDrivers() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    // min advancing 2, but group only has 1
    GroupOptions groupOptions = new GroupOptions(true, 1, false, true, false, true, 2);
    OverallStandings os = new OverallStandings(heatScoring, overallScoring, groupOptions, false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    List<Heat> heats = new ArrayList<>();
    heats.add(createHeat(1, p1, 10, 100.0, createDriver("Dummy", "dummy"), 0, 0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(10.0, p1.getTotalLaps(), 0.001);
  }

  @Test
  public void testMinAdvancingWithEmptyDrivers() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    GroupOptions groupOptions = new GroupOptions(true, 1, false, true, false, true, 1);
    OverallStandings os = new OverallStandings(heatScoring, overallScoring, groupOptions, false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant empty = new RaceParticipant(Driver.EMPTY_DRIVER, "empty");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);
    drivers.add(empty);

    List<Heat> heats = new ArrayList<>();
    heats.add(createHeat(1, p1, 10, 100.0, empty, 0, 0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(99, empty.getRank());
    assertEquals(p1, drivers.get(0));
    assertEquals(empty, drivers.get(1));
  }

  @Test
  public void testMinAdvancingWithCustomRotation() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);

    // Groups enabled with minAdvancing = 1
    GroupOptions groupOptions = new GroupOptions(true, 2, false, true, false, true, 1);
    OverallStandings os = new OverallStandings(heatScoring, overallScoring, groupOptions, false);

    RaceParticipant g1_p1 = createDriver("G1P1", "g1p1");
    RaceParticipant g1_p2 = createDriver("G1P2", "g1p2");
    RaceParticipant g2_p1 = createDriver("G2P1", "g2p1");
    RaceParticipant g2_p2 = createDriver("G2P2", "g2p2");

    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(g1_p1);
    drivers.add(g1_p2);
    drivers.add(g2_p1);
    drivers.add(g2_p2);

    List<Heat> heats = new ArrayList<>();
    // Custom heats preserve their custom groups (Group 5 and Group 6)
    Heat h1 = createHeat(1, g1_p1, 10, 100.0, g1_p2, 20, 200.0);
    h1.setGroup(5);
    heats.add(h1);

    Heat h2 = createHeat(2, g2_p1, 15, 150.0, g2_p2, 5, 50.0);
    h2.setGroup(6);
    heats.add(h2);

    os.recalculate(drivers, heats);

    // Group 5: g1_p2 (20 laps) advances over g1_p1 (10 laps)
    // Group 6: g2_p1 (15 laps) advances over g2_p2 (5 laps)
    // Forced Top (minAdvancing = 1 per group): g1_p2, g2_p1. Sorted: g1_p2 (Rank 1), g2_p1 (Rank
    // 2).
    // The Rest: g1_p1, g2_p2. Sorted: g1_p1 (Rank 3), g2_p2 (Rank 4).
    assertEquals(1, g1_p2.getRank());
    assertEquals(2, g2_p1.getRank());
    assertEquals(3, g1_p1.getRank());
    assertEquals(4, g2_p2.getRank());
  }

  @Test
  public void testMultiLaneAccumulateScoring() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap,
            10,
            HeatRanking.LAP_COUNT,
            HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.None);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    List<DriverHeatData> dhdList = new ArrayList<>();
    DriverHeatData dhdLane1 = new DriverHeatData(p1);
    for (int i = 0; i < 5; i++) dhdLane1.addLap(10.0, false, true); // 5 laps

    DriverHeatData dhdLane2 = new DriverHeatData(p1);
    for (int i = 0; i < 10; i++) dhdLane2.addLap(10.0, false, true); // 10 laps

    dhdList.add(dhdLane1);
    dhdList.add(dhdLane2);

    Heat heat = new Heat(1, dhdList, heatScoring, false);
    List<Heat> heats = new ArrayList<>();
    heats.add(heat);

    os.recalculate(
        drivers, heats, com.antigravity.models.HeatRotationType.SingleHeatSoloAllLanesAccumulate);

    // SingleHeatSoloAllLanesAccumulate: 5 laps + 10 laps = 15 total laps
    assertEquals(15.0, p1.getTotalLaps(), 0.001);
  }

  @Test
  public void testMultiLaneBestLaneScoring() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap,
            10,
            HeatRanking.LAP_COUNT,
            HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.None);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    List<DriverHeatData> dhdList = new ArrayList<>();
    DriverHeatData dhdLane1 = new DriverHeatData(p1);
    for (int i = 0; i < 5; i++) dhdLane1.addLap(10.0, false, true); // 5 laps

    DriverHeatData dhdLane2 = new DriverHeatData(p1);
    for (int i = 0; i < 10; i++) dhdLane2.addLap(10.0, false, true); // 10 laps

    dhdList.add(dhdLane1);
    dhdList.add(dhdLane2);

    Heat heat = new Heat(1, dhdList, heatScoring, false);
    List<Heat> heats = new ArrayList<>();
    heats.add(heat);

    os.recalculate(drivers, heats, com.antigravity.models.HeatRotationType.SingleHeatSoloAllLanes);

    // SingleHeatSoloAllLanes: max(5, 10) = 10 laps
    assertEquals(10.0, p1.getTotalLaps(), 0.001);
  }

  @Test
  public void testExtendedAnalysisMetricsCalculation() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap,
            10,
            HeatRanking.LAP_COUNT,
            HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.None);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    DriverHeatData dhd1 = new DriverHeatData(p1);
    dhd1.addLap(10.0, false, true);
    dhd1.addLap(8.0, false, true);
    dhd1.addLap(9.0, false, true);
    dhd1.addLap(11.0, false, true);
    dhd1.addLap(7.0, false, true);

    DriverHeatData dhd2 = new DriverHeatData(p1);
    dhd2.addLap(6.0, false, true);
    dhd2.addLap(5.0, false, true);
    dhd2.addLap(7.0, false, true);
    dhd2.addLap(8.0, false, true);
    dhd2.addLap(9.0, false, true);

    List<Heat> heats = new ArrayList<>();
    heats.add(new Heat(1, java.util.Collections.singletonList(dhd1), heatScoring, false));
    heats.add(new Heat(2, java.util.Collections.singletonList(dhd2), heatScoring, false));

    os.recalculate(drivers, heats);

    assertEquals(6.6, p1.getAverageTop5(), 0.001);
    assertEquals(8.0, p1.getAverageTop10(), 0.001);
    assertEquals(8.0, p1.getAverageTop15(), 0.001);
    assertEquals(11.0, p1.getTop2Consecutive(), 0.001);
    assertEquals(18.0, p1.getTop3Consecutive(), 0.001);
  }

  @Test
  public void testOverallStandings_HasSegments() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    List<RaceParticipant> drivers = new ArrayList<>();
    drivers.add(p1);

    DriverHeatData dhd1 = new DriverHeatData(p1);
    dhd1.addLap(10.0, false, true);
    dhd1.addLap(8.0, false, true);

    DriverHeatData dhd2 = new DriverHeatData(p1);
    dhd2.addLap(6.0, false, true);
    dhd2.addLap(5.0, false, true);

    List<Heat> heats = new ArrayList<>();
    heats.add(new Heat(1, java.util.Collections.singletonList(dhd1), heatScoring, false));
    heats.add(new Heat(2, java.util.Collections.singletonList(dhd2), heatScoring, false));

    // Case 1: No segments added in either heat
    os.recalculate(drivers, heats);
    assertFalse("Expected hasSegments to be false when no segments are added", p1.hasSegments());
    assertEquals(4.0, p1.getTotalLaps(), 0.001);

    // Case 2: User laps added in one heat (e.g. 0.5)
    dhd1.setUserLaps(0.5);
    os.recalculate(drivers, heats);
    assertTrue("Expected hasSegments to be true when user segments added", p1.hasSegments());
    assertEquals(4.5, p1.getTotalLaps(), 0.001);

    // Case 3: User laps added in both heats that sum to an exact integer (0.5 + 0.5 = 1.0)
    dhd2.setUserLaps(0.5);
    os.recalculate(drivers, heats);
    assertTrue(
        "Expected hasSegments to be true even when segment summation results in a whole number",
        p1.hasSegments());
    assertEquals(5.0, p1.getTotalLaps(), 0.001);

    // Case 4: Temporary pause auto-calculated laps during active heat should NOT affect overall
    // standings
    dhd1.setUserLaps(0.0);
    dhd2.setUserLaps(0.0);
    dhd1.setAutoCalculatedLaps(0.35);
    os.recalculate(drivers, heats);
    assertFalse(
        "Expected hasSegments to be false during pause when heat is not finished",
        p1.hasSegments());
    assertEquals(4.0, p1.getTotalLaps(), 0.001);

    // Case 5: When heat finishes with auto-calculated laps (e.g. NoneAutoSegments), it counts
    // towards overall standings
    dhd1.setFinished(true);
    os.recalculate(drivers, heats);
    assertTrue(
        "Expected hasSegments to be true when finished heat has auto-calculated laps",
        p1.hasSegments());
    assertEquals(4.35, p1.getTotalLaps(), 0.001);

    // Case 6: Auto-calculated laps removed or 0
    dhd1.setAutoCalculatedLaps(0.0);
    os.recalculate(drivers, heats);
    assertFalse(
        "Expected hasSegments to be false when auto-calculated laps are removed", p1.hasSegments());
    assertEquals(4.0, p1.getTotalLaps(), 0.001);
  }

  @Test
  public void testUserTimeImpactsOverallTotalTimeAverageLapTimeAndTiebreaker() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.TOTAL_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = java.util.Arrays.asList(p1, p2);

    Heat h1 = createHeat(1, p1, 5, 50.0, p2, 5, 52.0);
    List<Heat> heats = java.util.Arrays.asList(h1);

    os.recalculate(drivers, heats);
    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(50.0, p1.getTotalTime(), 0.001);
    assertEquals(10.0, p1.getAverageLapTime(), 0.001);

    // Apply +5.0s user time adjustment to P1 (total becomes 55.0s, average becomes 11.0s)
    h1.getDrivers().get(0).setUserTime(5.0);
    os.recalculate(drivers, heats);

    assertEquals(55.0, p1.getTotalTime(), 0.001);
    assertEquals(11.0, p1.getAverageLapTime(), 0.001);
    assertEquals(2, p1.getRank());
    assertEquals(1, p2.getRank());
  }

  @Test
  public void testHeatsRacedAndRemainingCalculation() {
    OverallStandings os =
        new OverallStandings(new HeatScoring(), new OverallScoring(), new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    RaceParticipant p3 = createDriver("D3", "id3");
    RaceParticipant pEmpty = new RaceParticipant(Driver.EMPTY_DRIVER);

    List<RaceParticipant> drivers = java.util.Arrays.asList(p1, p2, p3, pEmpty);

    // Heat 1: P1 and P2
    DriverHeatData dhd1_1 = new DriverHeatData(p1);
    DriverHeatData dhd1_2 = new DriverHeatData(p2);
    Heat h1 = new Heat(1, java.util.Arrays.asList(dhd1_1, dhd1_2), false);

    // Heat 2: P2 and P3
    DriverHeatData dhd2_2 = new DriverHeatData(p2);
    DriverHeatData dhd2_3 = new DriverHeatData(p3);
    Heat h2 = new Heat(2, java.util.Arrays.asList(dhd2_2, dhd2_3), false);

    // Heat 3: P1 and P3
    DriverHeatData dhd3_1 = new DriverHeatData(p1);
    DriverHeatData dhd3_3 = new DriverHeatData(p3);
    Heat h3 = new Heat(3, java.util.Arrays.asList(dhd3_1, dhd3_3), false);

    List<Heat> heats = java.util.Arrays.asList(h1, h2, h3);

    // Initial state: no heats started, no laps
    os.recalculate(drivers, heats);

    assertEquals(2, p1.getTotalHeats());
    assertEquals(0, p1.getHeatsRaced());
    assertEquals(2, p1.getHeatsRemaining());

    assertEquals(2, p2.getTotalHeats());
    assertEquals(0, p2.getHeatsRaced());
    assertEquals(2, p2.getHeatsRemaining());

    assertEquals(2, p3.getTotalHeats());
    assertEquals(0, p3.getHeatsRaced());
    assertEquals(2, p3.getHeatsRemaining());

    assertEquals(0, pEmpty.getTotalHeats());
    assertEquals(0, pEmpty.getHeatsRaced());
    assertEquals(0, pEmpty.getHeatsRemaining());

    // Heat 1 is started
    h1.setStarted(true);
    os.recalculate(drivers, heats);

    assertEquals(1, p1.getHeatsRaced());
    assertEquals(1, p1.getHeatsRemaining());

    assertEquals(1, p2.getHeatsRaced());
    assertEquals(1, p2.getHeatsRemaining());

    assertEquals(0, p3.getHeatsRaced());
    assertEquals(2, p3.getHeatsRemaining());

    // Heat 2 has laps recorded (even if setStarted is false)
    dhd2_2.addLap(10.0, false, true);
    dhd2_3.addLap(11.0, false, true);
    os.recalculate(drivers, heats);

    assertEquals(1, p1.getHeatsRaced());
    assertEquals(1, p1.getHeatsRemaining());

    assertEquals(2, p2.getHeatsRaced());
    assertEquals(0, p2.getHeatsRemaining());

    assertEquals(1, p3.getHeatsRaced());
    assertEquals(1, p3.getHeatsRemaining());

    // Heat 3 finishes
    dhd3_1.setFinished(true);
    dhd3_3.setFinished(true);
    os.recalculate(drivers, heats);

    assertEquals(2, p1.getHeatsRaced());
    assertEquals(0, p1.getHeatsRemaining());

    assertEquals(2, p2.getHeatsRaced());
    assertEquals(0, p2.getHeatsRemaining());

    assertEquals(2, p3.getHeatsRaced());
    assertEquals(0, p3.getHeatsRemaining());
  }

  @Test
  public void testFastestLapOverallRankingGaps() {
    OverallScoring scoring =
        new OverallScoring(
            0, OverallRanking.FASTEST_LAP, OverallRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallStandings os =
        new OverallStandings(new HeatScoring(), scoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    RaceParticipant p3 = createDriver("D3", "id3");
    List<RaceParticipant> drivers = java.util.Arrays.asList(p1, p2, p3);

    DriverHeatData d1_1 = new DriverHeatData(p1);
    d1_1.addLap(4.200, false, true);
    d1_1.addLap(5.000, false, true);
    d1_1.addLap(5.000, false, true);
    d1_1.addLap(5.000, false, true);
    d1_1.addLap(5.000, false, true);

    DriverHeatData d2_1 = new DriverHeatData(p2);
    d2_1.addLap(4.000, false, true);
    d2_1.addLap(4.500, false, true);

    Heat h1 = new Heat(1, java.util.Arrays.asList(d1_1, d2_1), false);

    DriverHeatData d2_2 = new DriverHeatData(p2);
    d2_2.addLap(4.100, false, true);

    DriverHeatData d3_2 = new DriverHeatData(p3);
    d3_2.addLap(4.500, false, true);
    d3_2.addLap(4.600, false, true);
    d3_2.addLap(4.700, false, true);
    d3_2.addLap(4.800, false, true);

    Heat h2 = new Heat(2, java.util.Arrays.asList(d2_2, d3_2), false);

    List<Heat> heats = java.util.Arrays.asList(h1, h2);
    os.recalculate(drivers, heats);

    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
    assertEquals(3, p3.getRank());

    assertEquals(0.0, p2.getGapLeader(), 0.001);
    assertEquals(0.0, p2.getGapPosition(), 0.001);
    assertEquals(0.0, p2.getGapLeaderF1(), 0.001);
    assertEquals(0.0, p2.getGapPositionF1(), 0.001);
    assertEquals(0, p2.getLapsDownLeader());
    assertEquals(0, p2.getLapsDownPosition());
    assertEquals(0.0, p2.getGapLeaderLaps(), 0.001);
    assertEquals(0.0, p2.getGapPositionLaps(), 0.001);

    assertEquals(0.200, p1.getGapLeader(), 0.001);
    assertEquals(0.200, p1.getGapPosition(), 0.001);
    assertEquals(0.200, p1.getGapLeaderF1(), 0.001);
    assertEquals(0.200, p1.getGapPositionF1(), 0.001);
    assertEquals(0, p1.getLapsDownLeader());
    assertEquals(0, p1.getLapsDownPosition());
    assertEquals(0.0, p1.getGapLeaderLaps(), 0.001);
    assertEquals(0.0, p1.getGapPositionLaps(), 0.001);

    assertEquals(0.500, p3.getGapLeader(), 0.001);
    assertEquals(0.300, p3.getGapPosition(), 0.001);
    assertEquals(0.500, p3.getGapLeaderF1(), 0.001);
    assertEquals(0.300, p3.getGapPositionF1(), 0.001);
    assertEquals(0, p3.getLapsDownLeader());
    assertEquals(0, p3.getLapsDownPosition());
    assertEquals(0.0, p3.getGapLeaderLaps(), 0.001);
    assertEquals(0.0, p3.getGapPositionLaps(), 0.001);
  }

  @Test
  public void testOverallStandingsInheritsFastestLapFromHeatScoring() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap, 0, HeatRanking.FASTEST_LAP, HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallScoring scoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallStandings os = new OverallStandings(heatScoring, scoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    RaceParticipant p3 = createDriver("D3", "id3");
    List<RaceParticipant> drivers = java.util.Arrays.asList(p1, p2, p3);

    DriverHeatData d1_1 = new DriverHeatData(p1);
    d1_1.addLap(4.200, false, true); // best lap 4.200, 5 laps
    d1_1.addLap(5.000, false, true);
    d1_1.addLap(5.000, false, true);
    d1_1.addLap(5.000, false, true);
    d1_1.addLap(5.000, false, true);

    DriverHeatData d2_1 = new DriverHeatData(p2);
    d2_1.addLap(4.000, false, true); // best lap 4.000, 2 laps
    d2_1.addLap(4.500, false, true);

    Heat h1 = new Heat(1, java.util.Arrays.asList(d1_1, d2_1), false);

    DriverHeatData d2_2 = new DriverHeatData(p2);
    d2_2.addLap(4.100, false, true);

    DriverHeatData d3_2 = new DriverHeatData(p3);
    d3_2.addLap(4.500, false, true); // best lap 4.500, 4 laps
    d3_2.addLap(4.600, false, true);
    d3_2.addLap(4.700, false, true);
    d3_2.addLap(4.800, false, true);

    Heat h2 = new Heat(2, java.util.Arrays.asList(d2_2, d3_2), false);

    List<Heat> heats = java.util.Arrays.asList(h1, h2);
    os.recalculate(drivers, heats);

    // Because heatScoring is FASTEST_LAP, overall standings ranks by best lap:
    // p2 best lap 4.000 (P1)
    // p1 best lap 4.200 (P2)
    // p3 best lap 4.500 (P3)
    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
    assertEquals(3, p3.getRank());

    assertEquals(0.0, p2.getGapLeader(), 0.001);
    assertEquals(0.0, p2.getGapPosition(), 0.001);
    assertEquals(0.0, p2.getGapLeaderF1(), 0.001);
    assertEquals(0.0, p2.getGapPositionF1(), 0.001);

    assertEquals(0.200, p1.getGapLeader(), 0.001);
    assertEquals(0.200, p1.getGapPosition(), 0.001); // gapLeader == gapPosition for P2!
    assertEquals(0.200, p1.getGapLeaderF1(), 0.001);
    assertEquals(0.200, p1.getGapPositionF1(), 0.001);

    assertEquals(0.500, p3.getGapLeader(), 0.001);
    assertEquals(0.300, p3.getGapPosition(), 0.001);
    assertEquals(0.500, p3.getGapLeaderF1(), 0.001);
    assertEquals(0.300, p3.getGapPositionF1(), 0.001);
  }

  @Test
  public void testOtherScoringMethods_NotAffectedByHeatScoring() {
    // heatScoring is AVERAGE_LAP, overallScoring is LAP_COUNT
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap, 10, HeatRanking.TOTAL_TIME, HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1"); // 10 laps in 60s (avg 6.0s)
    RaceParticipant p2 = createDriver("D2", "id2"); // 8 laps in 40s (avg 5.0s)
    List<RaceParticipant> drivers = java.util.Arrays.asList(p1, p2);

    DriverHeatData d1 = new DriverHeatData(p1);
    for (int i = 0; i < 10; i++) {
      d1.addLap(6.0, false, true);
    }
    DriverHeatData d2 = new DriverHeatData(p2);
    for (int i = 0; i < 8; i++) {
      d2.addLap(5.0, false, true);
    }

    Heat h1 = new Heat(1, java.util.Arrays.asList(d1, d2), false);
    os.recalculate(drivers, java.util.Collections.singletonList(h1));

    // Overall scoring is LAP_COUNT: p1 must be P1 because p1 has 10 laps > 8 laps,
    // even though p2 has a faster average lap time (5.0s < 6.0s).
    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(10.0, p1.getRankValue(), 0.001); // rankValue is total laps
    assertEquals(8.0, p2.getRankValue(), 0.001);

    // Verify reverse: overallScoring is AVERAGE_LAP, heatScoring is LAP_COUNT
    HeatScoring heatScoring2 =
        new HeatScoring(
            FinishMethod.Lap, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.AVERAGE_LAP_TIME);
    OverallScoring overallScoring2 =
        new OverallScoring(0, OverallRanking.AVERAGE_LAP, OverallRankingTiebreaker.TOTAL_TIME);
    OverallStandings os2 =
        new OverallStandings(heatScoring2, overallScoring2, new GroupOptions(), false);

    os2.recalculate(drivers, java.util.Collections.singletonList(h1));
    // Overall scoring is AVERAGE_LAP: p2 (avg 5.0s) must be P1 over p1 (avg 6.0s)
    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
    assertEquals(5.0, p2.getRankValue(), 0.001); // rankValue is average lap
    assertEquals(6.0, p1.getRankValue(), 0.001);
  }

  @Test
  public void testConcurrentRecalculateThreadSafety() throws Exception {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.TOTAL_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    RaceParticipant p3 = createDriver("D3", "id3");
    List<RaceParticipant> drivers = new ArrayList<>(java.util.Arrays.asList(p1, p2, p3));

    List<Heat> heats = new ArrayList<>();
    heats.add(createHeat(1, p1, 10, 100.0, p2, 8, 110.0));

    int numThreads = 8;
    int iterationsPerThread = 50;
    java.util.concurrent.ExecutorService executor =
        java.util.concurrent.Executors.newFixedThreadPool(numThreads);
    java.util.concurrent.atomic.AtomicReference<Throwable> error =
        new java.util.concurrent.atomic.AtomicReference<>();
    java.util.concurrent.CountDownLatch latch = new java.util.concurrent.CountDownLatch(numThreads);

    for (int t = 0; t < numThreads; t++) {
      executor.submit(
          () -> {
            try {
              for (int i = 0; i < iterationsPerThread; i++) {
                os.recalculate(drivers, heats);
              }
            } catch (Throwable th) {
              error.compareAndSet(null, th);
            } finally {
              latch.countDown();
            }
          });
    }

    latch.await(5, java.util.concurrent.TimeUnit.SECONDS);
    executor.shutdown();
    org.junit.Assert.assertNull(
        "Concurrent recalculate should not throw ConcurrentModificationException: " + error.get(),
        error.get());
    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
  }

  @Test
  public void testRecalculateWithConcurrentHeatsModification() throws Exception {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.TOTAL_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>(java.util.Arrays.asList(p1, p2));

    List<Heat> heats = new ArrayList<>();
    heats.add(createHeat(1, p1, 10, 100.0, p2, 8, 110.0));

    java.util.concurrent.atomic.AtomicBoolean running =
        new java.util.concurrent.atomic.AtomicBoolean(true);
    java.util.concurrent.atomic.AtomicReference<Throwable> error =
        new java.util.concurrent.atomic.AtomicReference<>();

    Thread modifierThread =
        new Thread(
            () -> {
              int count = 2;
              while (running.get()) {
                Heat extraHeat = createHeat(count++, p1, 5, 50.0, p2, 4, 55.0);
                synchronized (heats) {
                  heats.add(extraHeat);
                }
                try {
                  Thread.sleep(1);
                } catch (InterruptedException ignored) {
                }
                synchronized (heats) {
                  if (heats.size() > 5) {
                    heats.remove(heats.size() - 1);
                  }
                }
              }
            });

    Thread readerThread =
        new Thread(
            () -> {
              try {
                for (int i = 0; i < 50; i++) {
                  os.recalculate(drivers, heats);
                  Thread.sleep(1);
                }
              } catch (Throwable th) {
                error.compareAndSet(null, th);
              }
            });

    modifierThread.start();
    readerThread.start();

    readerThread.join(5000);
    running.set(false);
    modifierThread.join(2000);

    org.junit.Assert.assertNull(
        "Recalculate during concurrent heat modifications should not throw exception: "
            + error.get(),
        error.get());
  }

  private Heat createStepHeat(
      int heatNum,
      int step,
      boolean isBoundary,
      RaceParticipant p1,
      int laps1,
      double time1,
      RaceParticipant p2,
      int laps2,
      double time2,
      HeatScoring scoring) {
    List<DriverHeatData> dhdList = new ArrayList<>();
    if (p1 != null) {
      DriverHeatData d1 = new DriverHeatData(p1);
      for (int i = 0; i < laps1; i++) {
        d1.addLap(time1 / laps1, false, true);
      }
      dhdList.add(d1);
    }
    if (p2 != null) {
      DriverHeatData d2 = new DriverHeatData(p2);
      for (int i = 0; i < laps2; i++) {
        d2.addLap(time2 / laps2, false, true);
      }
      dhdList.add(d2);
    }
    Heat heat = new Heat(heatNum, dhdList, scoring, false);
    heat.setStep(step);
    heat.setStepUpBoundary(isBoundary);
    heat.setStarted(true);
    return heat;
  }

  @Test
  public void testStepScoreIsolation_AndTieredRanking() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false, 1);

    RaceParticipant driverA = new RaceParticipant(new Driver("d1", "Driver A"));
    driverA.setSeed(3);

    RaceParticipant driverB = new RaceParticipant(new Driver("d2", "Driver B"));
    driverB.setSeed(2);

    RaceParticipant driverC = new RaceParticipant(new Driver("d3", "Driver C"));
    driverC.setSeed(1);

    List<RaceParticipant> participants = new ArrayList<>(Arrays.asList(driverA, driverB, driverC));
    List<Heat> heats = new ArrayList<>();

    heats.add(createStepHeat(1, 1, true, driverA, 50, 100.0, driverB, 40, 100.0, heatScoring));
    heats.add(createStepHeat(2, 2, false, driverB, 10, 50.0, driverC, 15, 50.0, heatScoring));

    os.recalculate(participants, heats);

    assertEquals(10.0, driverB.getTotalLaps(), 0.001);
    assertEquals(15.0, driverC.getTotalLaps(), 0.001);
    assertEquals(50.0, driverA.getTotalLaps(), 0.001);

    assertEquals(1, driverC.getRank());
    assertEquals(2, driverB.getRank());
    assertEquals(3, driverA.getRank());
  }

  @Test
  public void testFinalStepWinnerIsOverallWinner() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false, 1);

    RaceParticipant driverA = new RaceParticipant(new Driver("d1", "Driver A"));
    driverA.setSeed(3);

    RaceParticipant driverB = new RaceParticipant(new Driver("d2", "Driver B"));
    driverB.setSeed(2);

    RaceParticipant driverC = new RaceParticipant(new Driver("d3", "Driver C"));
    driverC.setSeed(1);

    List<RaceParticipant> participants = new ArrayList<>(Arrays.asList(driverA, driverB, driverC));
    List<Heat> heats = new ArrayList<>();

    heats.add(createStepHeat(1, 1, true, driverA, 100, 200.0, null, 0, 0, heatScoring));
    heats.add(createStepHeat(2, 2, false, driverC, 5, 20.0, null, 0, 0, heatScoring));

    os.recalculate(participants, heats);

    assertEquals(1, driverC.getRank());
    assertTrue(driverC.getRank() < driverA.getRank());
  }

  @Test
  public void testPointsScoringOverallStandings() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.POINTS, OverallRankingTiebreaker.LAP_COUNT);
    PointsScoring pointsScoring =
        new PointsScoring(Arrays.asList(10.0, 8.0), Arrays.asList(5.0, 3.0));

    OverallStandings os =
        new OverallStandings(
            heatScoring, overallScoring, pointsScoring, new GroupOptions(), false, 0);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>(Arrays.asList(p1, p2));

    List<Heat> heats = new ArrayList<>();
    // Heat 1: P1 10 laps, P2 8 laps -> P1 1st (5 pts), P2 2nd (3 pts)
    heats.add(createHeat(1, p1, 10, 100.0, p2, 8, 100.0));
    // Heat 2: P1 10 laps, P2 8 laps -> P1 1st (5 pts), P2 2nd (3 pts)
    heats.add(createHeat(2, p1, 10, 100.0, p2, 8, 100.0));

    os.recalculate(drivers, heats);

    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
    assertEquals(10.0, p1.getTotalPoints(), 0.001);
    assertEquals(6.0, p2.getTotalPoints(), 0.001);
    assertEquals(10.0, p1.getRankValue(), 0.001);
    assertEquals(6.0, p2.getRankValue(), 0.001);
  }

  @Test
  public void testPointsScoringTiebreakerLapCount() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.POINTS, OverallRankingTiebreaker.LAP_COUNT);
    PointsScoring pointsScoring =
        new PointsScoring(Arrays.asList(10.0, 8.0), Arrays.asList(5.0, 3.0));

    OverallStandings os =
        new OverallStandings(
            heatScoring, overallScoring, pointsScoring, new GroupOptions(), false, 0);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>(Arrays.asList(p1, p2));

    List<Heat> heats = new ArrayList<>();
    // Heat 1: P1 wins with 12 laps (5 pts), P2 gets 8 laps (3 pts)
    heats.add(createHeat(1, p1, 12, 100.0, p2, 8, 100.0));
    // Heat 2: P2 wins with 9 laps (5 pts), P1 gets 8 laps (3 pts)
    heats.add(createHeat(2, p1, 8, 100.0, p2, 9, 100.0));

    // Both have 8.0 total points (5 + 3), but P1 has 20 laps total vs P2 with 17 laps total.
    os.recalculate(drivers, heats);

    assertEquals(8.0, p1.getTotalPoints(), 0.001);
    assertEquals(8.0, p2.getTotalPoints(), 0.001);
    assertEquals(1, p1.getRank());
    assertEquals(2, p2.getRank());
  }

  @Test
  public void testChronologicalLastAndPreviousLapTimes() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Timed, 10, HeatRanking.LAP_COUNT, HeatRankingTiebreaker.FASTEST_LAP_TIME);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.LAP_COUNT, OverallRankingTiebreaker.FASTEST_LAP_TIME);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("D1", "id1");
    RaceParticipant p2 = createDriver("D2", "id2");
    List<RaceParticipant> drivers = new ArrayList<>(Arrays.asList(p1, p2));

    DriverHeatData h1d1 = new DriverHeatData(p1);
    h1d1.addLap(5.5, false, true);
    h1d1.addLap(5.1, false, true);
    DriverHeatData h1d2 = new DriverHeatData(p2);
    h1d2.addLap(6.0, false, true);
    Heat heat1 = new Heat(1, Arrays.asList(h1d1, h1d2), heatScoring, false);

    DriverHeatData h2d1 = new DriverHeatData(p1);
    h2d1.addLap(4.9, false, true);
    DriverHeatData h2d2 = new DriverHeatData(p2);
    Heat heat2 = new Heat(2, Arrays.asList(h2d1, h2d2), heatScoring, false);

    os.recalculate(drivers, Arrays.asList(heat1, heat2));

    assertEquals(4.9, p1.getLastLapTime(), 1e-6);
    assertEquals(5.1, p1.getPreviousLapTime(), 1e-6);
    assertEquals(5.1, p1.getPreviousBestLapTime(), 1e-6);

    assertEquals(6.0, p2.getLastLapTime(), 1e-6);
    assertEquals(0.0, p2.getPreviousLapTime(), 1e-6);
    assertEquals(0.0, p2.getPreviousBestLapTime(), 1e-6);
  }

  @Test
  public void testAverageLapRanking_IncludesDnfTime() {
    HeatScoring heatScoring =
        new HeatScoring(
            FinishMethod.Lap,
            5,
            HeatRanking.LAP_COUNT,
            HeatRankingTiebreaker.AVERAGE_LAP_TIME,
            HeatScoring.AllowFinish.Allow,
            10.0);
    OverallScoring overallScoring =
        new OverallScoring(0, OverallRanking.AVERAGE_LAP, OverallRankingTiebreaker.LAP_COUNT);
    OverallStandings os =
        new OverallStandings(heatScoring, overallScoring, new GroupOptions(), false);

    RaceParticipant p1 = createDriver("DNF Driver", "id1");
    RaceParticipant p2 = createDriver("Finisher", "id2");
    List<RaceParticipant> drivers = new ArrayList<>(Arrays.asList(p1, p2));

    // P1 ran 4 fast laps (4.0s each = 16.0s), then DNF'd after 12.0s -> total 28.0s, avg 7.0s
    DriverHeatData h1d1 = new DriverHeatData(p1);
    for (int i = 0; i < 4; i++) {
      h1d1.addLap(4.0, false, true);
    }
    h1d1.setDnfTime(12.0);
    h1d1.setFinished(true);

    // P2 ran 5 slower laps (5.0s each = 25.0s) and finished -> avg 5.0s
    DriverHeatData h1d2 = new DriverHeatData(p2);
    for (int i = 0; i < 5; i++) {
      h1d2.addLap(5.0, false, true);
    }
    h1d2.setFinished(true);

    Heat heat1 = new Heat(1, Arrays.asList(h1d1, h1d2), heatScoring, false);
    os.recalculate(drivers, java.util.Collections.singletonList(heat1));

    assertEquals(p2.getParticipantId(), drivers.get(0).getParticipantId());
    assertEquals(1, p2.getRank());
    assertEquals(2, p1.getRank());
    assertEquals(28.0, p1.getTotalTime(), 0.001);
    assertEquals(7.0, p1.getAverageLapTime(), 0.001);
    assertEquals(25.0, p2.getTotalTime(), 0.001);
    assertEquals(5.0, p2.getAverageLapTime(), 0.001);
  }
}
