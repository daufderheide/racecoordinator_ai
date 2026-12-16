package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.handlers.dto.RaceGraphData;
import com.antigravity.handlers.dto.RaceGraphData.DriverSeries;
import com.antigravity.models.Driver;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.HeatRanking;
import com.antigravity.models.HeatScoring.HeatRankingTiebreaker;
import com.antigravity.models.Lane;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.Track;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

public class RaceGraphCalculatorTest {

  private Race buildRaceFixture(HeatScoring.HeatRanking heatRanking) {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(
                Arrays.asList(
                    new Lane("#ef4444", "#ffffff", 100), new Lane("#3b82f6", "#ffffff", 100)))
            .build();
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withName("Test GP")
            .withTrackEntityId("t1")
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Lap,
                    10L,
                    heatRanking,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .withOverallScoring(new OverallScoring())
            .build();

    Driver d1 = new Driver("Alice", "Al", "d1", null);
    Driver d2 = new Driver("Bob", "Bob", "d2", null);
    RaceParticipant rp1 = new RaceParticipant(d1);
    rp1.setObjectId("rp1");
    rp1.setSeed(1);
    RaceParticipant rp2 = new RaceParticipant(d2);
    rp2.setObjectId("rp2");
    rp2.setSeed(2);

    DriverHeatData hd1 = new DriverHeatData(rp1);
    hd1.setObjectId("hd1");
    hd1.setLane(0);
    hd1.addLap(5.0, false, true);
    hd1.addLap(4.0, false, true);

    DriverHeatData hd2 = new DriverHeatData(rp2);
    hd2.setObjectId("hd2");
    hd2.setLane(1);
    hd2.setSegments(Arrays.asList(2.2, 3.8));
    hd2.addLap(6.0, false, true);
    hd2.setSegments(Arrays.asList(1.0, 1.5));
    hd2.addLap(2.5, false, true);

    Heat heat1 =
        new Heat(
            1, Arrays.asList(hd1, hd2), model.getHeatScoring(), model.getOverallScoring(), false);

    Race race =
        new Race.Builder()
            .model(model)
            .track(track)
            .drivers(Arrays.asList(rp1, rp2))
            .heats(Collections.singletonList(heat1))
            .isDemoMode(true)
            .build();
    return race;
  }

  @Test
  public void testCalculateHeatGraphComputesLapTimesBarsAndPositionSwap() {
    Race race = buildRaceFixture(HeatRanking.LAP_COUNT);
    RaceGraphData data = RaceGraphCalculator.calculateHeatGraph(race, 0);

    assertNotNull(data);
    assertEquals(0, data.getHeatIndex());
    assertEquals(1, data.getHeatCount());
    assertEquals(2, data.getSeries().size());
    assertEquals(2, data.getMaxRank());
    assertEquals(2.0, data.getMaxX(), 0.001);
    assertEquals(6.0, data.getMaxLapTime(), 0.001);

    DriverSeries alice = data.getSeries().get(0);
    DriverSeries bob = data.getSeries().get(1);
    assertEquals("#ef4444", alice.getColor());
    assertEquals("#3b82f6", bob.getColor());
    assertEquals(2, alice.getLapTimePoints().size());
    assertEquals(1.0, alice.getLapTimePoints().get(0).getX(), 0.001);
    assertEquals(5.0, alice.getLapTimePoints().get(0).getY(), 0.001);

    // At t=5.0 Alice completes lap 1 (rank 1); at t=8.5 Bob completes lap 2 (total 8.5s) ahead of
    // Alice's 9.0s, so final ranking has Bob=1 and Alice=2.
    assertEquals(1.0, bob.getRankingPoints().get(bob.getRankingPoints().size() - 1).getY(), 0.001);
    assertEquals(
        2.0, alice.getRankingPoints().get(alice.getRankingPoints().size() - 1).getY(), 0.001);

    assertEquals(2, bob.getLapBars().size());
    assertFalse(bob.getLapBars().get(0).isBest());
    assertTrue(bob.getLapBars().get(1).isBest());
    assertEquals(4.25, bob.getLapBars().get(1).getAverageLapTime(), 0.001);
    assertEquals(Arrays.asList(2.2, 3.8), bob.getLapBars().get(0).getSegments());
    assertEquals(Arrays.asList(1.0, 1.5), bob.getLapBars().get(1).getSegments());
    assertEquals("d2", bob.getLapBars().get(0).getDriverId());
  }

  @Test
  public void testCalculateHeatGraphHonorsFastestLapScoring() {
    Race race = buildRaceFixture(HeatRanking.FASTEST_LAP);
    RaceGraphData data = RaceGraphCalculator.calculateHeatGraph(race, 0);

    DriverSeries alice = data.getSeries().get(0);
    DriverSeries bob = data.getSeries().get(1);
    assertEquals(1.0, bob.getRankingPoints().get(bob.getRankingPoints().size() - 1).getY(), 0.001);
    assertEquals(
        2.0, alice.getRankingPoints().get(alice.getRankingPoints().size() - 1).getY(), 0.001);
  }

  @Test
  public void testCalculateRaceGraphAggregatesRaceTimeline() {
    Race race = buildRaceFixture(HeatRanking.LAP_COUNT);
    RaceGraphData data = RaceGraphCalculator.calculateRaceGraph(race);

    assertEquals(-1, data.getHeatIndex());
    assertEquals(2, data.getSeries().size());
    assertEquals(9.0, data.getMaxX(), 0.001);
    assertEquals(2, data.getSeries().get(0).getLapTimePoints().size());
    assertEquals(2, data.getSeries().get(1).getLapTimePoints().size());
  }

  @Test
  public void testCalculateRaceGraphProducesFlatInitialLinesBeforeFirstLap() {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(
                Arrays.asList(
                    new Lane("#ef4444", "#ffffff", 100), new Lane("#3b82f6", "#ffffff", 100)))
            .build();
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withName("Empty GP")
            .withTrackEntityId("t1")
            .withHeatScoring(new HeatScoring())
            .withOverallScoring(new OverallScoring())
            .build();
    Driver d1 = new Driver("Alice", "Al", "d1", null);
    Driver d2 = new Driver("Bob", "Bob", "d2", null);
    RaceParticipant rp1 = new RaceParticipant(d1);
    rp1.setObjectId("rp1");
    rp1.setSeed(1);
    RaceParticipant rp2 = new RaceParticipant(d2);
    rp2.setObjectId("rp2");
    rp2.setSeed(2);
    DriverHeatData hd1 = new DriverHeatData(rp1);
    hd1.setObjectId("hd1");
    hd1.setLane(0);
    DriverHeatData hd2 = new DriverHeatData(rp2);
    hd2.setObjectId("hd2");
    hd2.setLane(1);
    Heat heat1 =
        new Heat(
            1, Arrays.asList(hd1, hd2), model.getHeatScoring(), model.getOverallScoring(), false);
    Race emptyRace =
        new Race.Builder()
            .model(model)
            .track(track)
            .drivers(Arrays.asList(rp1, rp2))
            .heats(Collections.singletonList(heat1))
            .isDemoMode(true)
            .build();

    RaceGraphData data = RaceGraphCalculator.calculateRaceGraph(emptyRace);
    assertEquals(1.0, data.getMaxRankX(), 0.001);
    assertEquals(2, data.getSeries().get(0).getRankingPoints().size());
    assertEquals(1.0, data.getSeries().get(0).getRankingPoints().get(0).getY(), 0.001);
    assertEquals(1.0, data.getSeries().get(0).getRankingPoints().get(1).getY(), 0.001);
    assertEquals(2.0, data.getSeries().get(1).getRankingPoints().get(0).getY(), 0.001);
    assertEquals(2.0, data.getSeries().get(1).getRankingPoints().get(1).getY(), 0.001);
  }

  @Test
  public void testCalculateRaceGraphIncludesHeatDriversWithNullActualDriver() {
    Race race = buildRaceFixture(HeatRanking.LAP_COUNT);
    for (Heat heat : race.getHeats()) {
      for (DriverHeatData dhd : heat.getDrivers()) {
        dhd.setActualDriver(null);
      }
    }

    RaceGraphData data = RaceGraphCalculator.calculateRaceGraph(race);
    assertEquals(2, data.getSeries().size());
    assertEquals(2, data.getSeries().get(0).getLapTimePoints().size());
    assertEquals(2, data.getSeries().get(1).getLapTimePoints().size());
    assertEquals(9.0, data.getMaxX(), 0.001);
  }

  @Test
  public void testCalculateRaceGraphPlotsDriversInParallelAcrossSitOutHeats() {
    Track track =
        new Track.Builder()
            .name("Single Lane Track")
            .lanes(Collections.singletonList(new Lane("#ef4444", "#ffffff", 100)))
            .build();
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withName("Rotation GP")
            .withTrackEntityId("t1")
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    10L,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .withOverallScoring(new OverallScoring())
            .build();

    Driver d1 = new Driver("Alice", "Al", "d1", null);
    Driver d2 = new Driver("Bob", "Bob", "d2", null);
    RaceParticipant rp1 = new RaceParticipant(d1);
    rp1.setObjectId("rp1");
    rp1.setSeed(1);
    rp1.setRank(2); // Final rank after race finished should not override t=0 seed rank
    RaceParticipant rp2 = new RaceParticipant(d2);
    rp2.setObjectId("rp2");
    rp2.setSeed(2);
    rp2.setRank(1);

    DriverHeatData h1Alice = new DriverHeatData(rp1);
    h1Alice.setObjectId("hd1");
    h1Alice.setLane(0);
    h1Alice.addLap(5.0, false, true);
    h1Alice.addLap(5.0, false, true);

    DriverHeatData h2Bob = new DriverHeatData(rp2);
    h2Bob.setObjectId("hd2");
    h2Bob.setLane(0);
    h2Bob.addLap(4.0, false, true);
    h2Bob.addLap(4.0, false, true);

    DriverHeatData h3Alice = new DriverHeatData(rp1);
    h3Alice.setObjectId("hd3");
    h3Alice.setLane(0);
    h3Alice.addLap(5.0, false, true);
    h3Alice.addLap(5.0, false, true);

    DriverHeatData h4Bob = new DriverHeatData(rp2);
    h4Bob.setObjectId("hd4");
    h4Bob.setLane(0);
    h4Bob.addLap(4.0, false, true);
    h4Bob.addLap(4.0, false, true);

    Heat heat1 =
        new Heat(
            1,
            Collections.singletonList(h1Alice),
            model.getHeatScoring(),
            model.getOverallScoring(),
            false);
    Heat heat2 =
        new Heat(
            2,
            Collections.singletonList(h2Bob),
            model.getHeatScoring(),
            model.getOverallScoring(),
            false);
    Heat heat3 =
        new Heat(
            3,
            Collections.singletonList(h3Alice),
            model.getHeatScoring(),
            model.getOverallScoring(),
            false);
    Heat heat4 =
        new Heat(
            4,
            Collections.singletonList(h4Bob),
            model.getHeatScoring(),
            model.getOverallScoring(),
            false);

    Race race =
        new Race.Builder()
            .model(model)
            .track(track)
            .drivers(Arrays.asList(rp1, rp2))
            .heats(Arrays.asList(heat1, heat2, heat3, heat4))
            .isDemoMode(true)
            .build();

    RaceGraphData data = RaceGraphCalculator.calculateRaceGraph(race);
    assertEquals(20.0, data.getMaxX(), 0.001);
    assertEquals(20.0, data.getMaxRankX(), 0.001);

    DriverSeries alice = data.getSeries().get(0);
    DriverSeries bob = data.getSeries().get(1);

    // Alice's 4 laps span 0..20s continuously (no 8s sit-out gaps from Bob's heats)
    assertEquals(4, alice.getLapTimePoints().size());
    assertEquals(5.0, alice.getLapTimePoints().get(0).getX(), 0.001);
    assertEquals(10.0, alice.getLapTimePoints().get(1).getX(), 0.001);
    assertEquals(15.0, alice.getLapTimePoints().get(2).getX(), 0.001);
    assertEquals(20.0, alice.getLapTimePoints().get(3).getX(), 0.001);

    // Bob's 4 laps span 0..16s in parallel with Alice starting at t=0
    assertEquals(4, bob.getLapTimePoints().size());
    assertEquals(4.0, bob.getLapTimePoints().get(0).getX(), 0.001);
    assertEquals(8.0, bob.getLapTimePoints().get(1).getX(), 0.001);
    assertEquals(12.0, bob.getLapTimePoints().get(2).getX(), 0.001);
    assertEquals(16.0, bob.getLapTimePoints().get(3).getX(), 0.001);

    // Initial ranks at t=0 follow seed (Alice=1, Bob=2), then Bob takes rank 1 at t=4.0
    assertEquals(1.0, alice.getRankingPoints().get(0).getY(), 0.001);
    assertEquals(2.0, bob.getRankingPoints().get(0).getY(), 0.001);
    assertEquals(4.0, bob.getRankingPoints().get(1).getX(), 0.001);
    assertEquals(1.0, bob.getRankingPoints().get(1).getY(), 0.001);
    assertEquals(20.0, bob.getRankingPoints().get(bob.getRankingPoints().size() - 1).getX(), 0.001);
    assertEquals(1.0, bob.getRankingPoints().get(bob.getRankingPoints().size() - 1).getY(), 0.001);
  }

  @Test
  public void testCalculateRaceGraphPreservesFlatRankingStepsBeforeOvertake() {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(
                Arrays.asList(
                    new Lane("#ef4444", "#ffffff", 100), new Lane("#3b82f6", "#ffffff", 100)))
            .build();
    com.antigravity.models.Race model =
        new com.antigravity.models.Race.Builder()
            .withName("Step GP")
            .withTrackEntityId("t1")
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Lap,
                    10L,
                    HeatRanking.LAP_COUNT,
                    HeatRankingTiebreaker.FASTEST_LAP_TIME,
                    HeatScoring.AllowFinish.None))
            .withOverallScoring(new OverallScoring())
            .build();

    Driver d1 = new Driver("Alice", "Al", "d1", null);
    Driver d2 = new Driver("Bob", "Bob", "d2", null);
    RaceParticipant rp1 = new RaceParticipant(d1);
    rp1.setObjectId("rp1");
    rp1.setSeed(1);
    RaceParticipant rp2 = new RaceParticipant(d2);
    rp2.setObjectId("rp2");
    rp2.setSeed(2);

    DriverHeatData hd1 = new DriverHeatData(rp1);
    hd1.setObjectId("hd1");
    hd1.setLane(0);
    hd1.addLap(5.0, false, true); // t=5.0
    hd1.addLap(5.0, false, true); // t=10.0
    hd1.addLap(7.0, false, true); // t=17.0

    DriverHeatData hd2 = new DriverHeatData(rp2);
    hd2.setObjectId("hd2");
    hd2.setLane(1);
    hd2.addLap(5.5, false, true); // t=5.5
    hd2.addLap(5.5, false, true); // t=11.0
    hd2.addLap(4.0, false, true); // t=15.0 (overtakes Alice at t=15.0)

    Heat heat1 =
        new Heat(
            1, Arrays.asList(hd1, hd2), model.getHeatScoring(), model.getOverallScoring(), false);
    Race race =
        new Race.Builder()
            .model(model)
            .track(track)
            .drivers(Arrays.asList(rp1, rp2))
            .heats(Collections.singletonList(heat1))
            .isDemoMode(true)
            .build();

    RaceGraphData data = RaceGraphCalculator.calculateRaceGraph(race);
    DriverSeries alice = data.getSeries().get(0);
    DriverSeries bob = data.getSeries().get(1);

    // Bob stays flat at #2 from t=0 until t=11.0 (the event right before his t=15.0 overtake),
    // instead of drawing a diagonal line from t=0 to t=15.0.
    assertEquals(4, bob.getRankingPoints().size());
    assertEquals(0.0, bob.getRankingPoints().get(0).getX(), 0.001);
    assertEquals(2.0, bob.getRankingPoints().get(0).getY(), 0.001);
    assertEquals(11.0, bob.getRankingPoints().get(1).getX(), 0.001);
    assertEquals(2.0, bob.getRankingPoints().get(1).getY(), 0.001);
    assertEquals(15.0, bob.getRankingPoints().get(2).getX(), 0.001);
    assertEquals(1.0, bob.getRankingPoints().get(2).getY(), 0.001);
    assertEquals(17.0, bob.getRankingPoints().get(3).getX(), 0.001);
    assertEquals(1.0, bob.getRankingPoints().get(3).getY(), 0.001);

    assertEquals(4, alice.getRankingPoints().size());
    assertEquals(0.0, alice.getRankingPoints().get(0).getX(), 0.001);
    assertEquals(1.0, alice.getRankingPoints().get(0).getY(), 0.001);
    assertEquals(11.0, alice.getRankingPoints().get(1).getX(), 0.001);
    assertEquals(1.0, alice.getRankingPoints().get(1).getY(), 0.001);
    assertEquals(15.0, alice.getRankingPoints().get(2).getX(), 0.001);
    assertEquals(2.0, alice.getRankingPoints().get(2).getY(), 0.001);
    assertEquals(17.0, alice.getRankingPoints().get(3).getX(), 0.001);
    assertEquals(2.0, alice.getRankingPoints().get(3).getY(), 0.001);
  }
}
