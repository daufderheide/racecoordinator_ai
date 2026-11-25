package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Team;
import com.antigravity.race.RaceParticipant;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.junit.Test;

public class DriverRatingsTest {

  private static final Driver ANN = new Driver("Ann", "", "d1", null);
  private static final Driver BOB = new Driver("Bob", "", "d2", null);
  private static final Driver CAT = new Driver("Cat", "", "d3", null);
  private static final Driver DAN = new Driver("Dan", "", "d4", null);

  /** No provisional races, so the plain Elo numbers can be checked. */
  private static DriverRatings.Options plain() {
    return new DriverRatings.Options().withProvisional(0, 1);
  }

  private static RaceParticipant solo(Driver d, int rank) {
    RaceParticipant p = new RaceParticipant(d);
    p.setRank(rank);
    return p;
  }

  private static RaceParticipant team(String id, int rank, Driver... drivers) {
    RaceParticipant p =
        new RaceParticipant(new Team("Team " + id, null, new ArrayList<>(), id, null));
    p.setTeamDrivers(new ArrayList<>(Arrays.asList(drivers)));
    p.setRank(rank);
    return p;
  }

  private static RaceHistoryRecord race(String id, long when, RaceParticipant... entries) {
    RaceHistoryRecord r = new RaceHistoryRecord();
    r.setId(id);
    r.setTimestamp(when);
    r.setDrivers(new ArrayList<>(Arrays.asList(entries)));
    return r;
  }

  private static DriverRatings.Rating of(List<DriverRatings.Rating> list, String driverId) {
    for (DriverRatings.Rating r : list) {
      if (r.getDriverId().equals(driverId)) return r;
    }
    return null;
  }

  @Test
  public void testFourNewDriversGiveThePublishedExample() {
    // The example in the #1252 proposal: +16, +5.3, -5.3, -16.
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(race("r1", 1, solo(ANN, 1), solo(BOB, 2), solo(CAT, 3), solo(DAN, 4))),
            plain());
    assertEquals(1516.0, of(out, "d1").getRating(), 0.001);
    assertEquals(1505.3, of(out, "d2").getRating(), 0.001);
    assertEquals(1494.7, of(out, "d3").getRating(), 0.001);
    assertEquals(1484.0, of(out, "d4").getRating(), 0.001);
    assertEquals(16.0, of(out, "d1").getLastChange(), 0.001);
    assertEquals("Ann", out.get(0).getName());
    assertEquals(1, out.get(0).getPosition());
    assertEquals(1, of(out, "d1").getWins());
    assertEquals(0, of(out, "d2").getWins());
  }

  @Test
  public void testTwoDriversIsNormalEloAndUpsetsGainMore() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            race("r1", 1, solo(ANN, 1), solo(BOB, 2)),
            race("r2", 2, solo(ANN, 1), solo(BOB, 2)),
            race("r3", 3, solo(BOB, 1), solo(ANN, 2)));
    List<DriverRatings.Rating> out = DriverRatings.compute(history, plain());
    // After two wins Ann is rated higher, so Bob's win in r3 gains more than 16.
    assertTrue(of(out, "d2").getLastChange() > 16);
    assertEquals(3, of(out, "d1").getRaces());
    assertEquals(3000.0, of(out, "d1").getRating() + of(out, "d2").getRating(), 0.2); // zero sum
  }

  @Test
  public void testSamePlaceIsADraw() {
    List<DriverRatings.Rating> out =
        DriverRatings.compute(Arrays.asList(race("r1", 1, solo(ANN, 1), solo(BOB, 1))), plain());
    assertEquals(1500.0, of(out, "d1").getRating(), 0.001);
    assertEquals(1500.0, of(out, "d2").getRating(), 0.001);
    assertEquals(1, of(out, "d1").getPosition());
    assertEquals(1, of(out, "d2").getPosition());
  }

  @Test
  public void testProvisionalRacesCountDouble() {
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(race("r1", 1, solo(ANN, 1), solo(BOB, 2))), new DriverRatings.Options());
    assertEquals(1532.0, of(out, "d1").getRating(), 0.001);
  }

  @Test
  public void testDemoSummariesSeasonsAndRepeatedImportsAreLeftOut() {
    RaceHistoryRecord demo = race("demo", 1, solo(ANN, 1), solo(BOB, 2));
    demo.setDemo(true);
    RaceHistoryRecord summary = race("sum", 2, solo(ANN, 1), solo(BOB, 2));
    summary.setEventSummary(true);
    RaceHistoryRecord imported = race("imp1", 3, solo(ANN, 1), solo(BOB, 2));
    imported.setPackageFingerprint("fp");
    RaceHistoryRecord again = race("imp2", 4, solo(ANN, 1), solo(BOB, 2));
    again.setPackageFingerprint("fp");
    RaceHistoryRecord season = race("s", 5, solo(BOB, 1), solo(ANN, 2));
    season.setSeasonEntityId("season1");

    List<RaceHistoryRecord> history = Arrays.asList(demo, summary, imported, again, season);
    List<DriverRatings.Rating> all = DriverRatings.compute(history, plain());
    assertEquals(2, of(all, "d1").getRaces()); // imp1 and the season race

    List<DriverRatings.Rating> inSeason =
        DriverRatings.compute(history, plain().withSeason("season1"));
    assertEquals(1, of(inSeason, "d1").getRaces());
    assertEquals(1516.0, of(inSeason, "d2").getRating(), 0.001);
  }

  @Test
  public void testRacesCountInTheOrderTheyWereRun() {
    // An imported old race fits in at its own date, wherever it is in the list.
    List<RaceHistoryRecord> history =
        Arrays.asList(
            race("new", 20, solo(BOB, 1), solo(ANN, 2)),
            race("old", 10, solo(ANN, 1), solo(BOB, 2)));
    List<DriverRatings.Rating> out = DriverRatings.compute(history, plain().withHistory(true));
    List<DriverRatings.Point> points = of(out, "d1").getHistory();
    assertEquals(2, points.size());
    assertEquals("old", points.get(0).getRaceId());
    assertEquals(1516.0, points.get(0).getRating(), 0.001);
    assertEquals(20L, of(out, "d1").getLastRaced());
    assertNull(DriverRatings.compute(history, plain()).get(0).getHistory());
  }

  @Test
  public void testEmptyLanesStepUpsAndUnrankedEntriesDontCount() {
    RaceParticipant stepUp = RaceParticipant.createStepUpParticipant(0);
    stepUp.setRank(1);
    RaceParticipant empty = solo(new Driver("Empty Lane", "", "EMPTY_LANE", null), 1);
    RaceParticipant unranked = solo(CAT, 0);
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(
                race("r1", 1, stepUp, empty, unranked, solo(ANN, 2), solo(BOB, 3)),
                race("r2", 2, solo(DAN, 1))), // one entry: nothing to compare
            plain());
    assertEquals(2, out.size());
    assertEquals(1516.0, of(out, "d1").getRating(), 0.001);
  }

  @Test
  public void testTeamDriversShareTheTeamResultOrTeamsAreSkipped() {
    RaceHistoryRecord r = race("r1", 1, team("t1", 1, ANN, BOB), solo(CAT, 2));
    List<DriverRatings.Rating> shared = DriverRatings.compute(Arrays.asList(r), plain());
    assertEquals(1516.0, of(shared, "d1").getRating(), 0.001);
    assertEquals(1516.0, of(shared, "d2").getRating(), 0.001);
    assertEquals(1484.0, of(shared, "d3").getRating(), 0.001);

    List<DriverRatings.Rating> skipped =
        DriverRatings.compute(
            Arrays.asList(r), plain().withTeams(DriverRatings.TEAMS_SKIP)); // only Cat left
    assertTrue(skipped.isEmpty());
  }

  @Test
  public void testInactiveDriversCanBeHidden() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            race("r1", 100, solo(ANN, 1), solo(BOB, 2)),
            race("r2", 500, solo(ANN, 1), solo(CAT, 2)));
    List<DriverRatings.Rating> out = DriverRatings.compute(history, plain().withActiveSince(200));
    assertEquals(2, out.size());
    assertNull(of(out, "d2"));
  }

  @Test
  public void testStartRatingKFactorAndNullInput() {
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(race("r1", 1, solo(ANN, 1), solo(BOB, 2))),
            plain().withStartRating(1000).withKFactor(20));
    assertEquals(1010.0, of(out, "d1").getRating(), 0.001);
    assertTrue(DriverRatings.compute(null, null).isEmpty());
    assertEquals(0.5, DriverRatings.expected(1500, 1500), 1e-9);
  }

  @Test
  public void testASavedRaceKeepsRanksAndTeamDrivers() throws Exception {
    // The history is stored as JSON, so rate a race that went there and back.
    RaceParticipant stepUp = RaceParticipant.createStepUpParticipant(0);
    stepUp.setRank(1);
    RaceHistoryRecord r = race("r1", 1, stepUp, team("t1", 2, ANN, BOB), solo(CAT, 3));
    ObjectMapper mapper =
        new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    RaceHistoryRecord back =
        mapper.readValue(mapper.writeValueAsString(r), RaceHistoryRecord.class);

    List<DriverRatings.Rating> out = DriverRatings.compute(Arrays.asList(back), plain());
    assertEquals(3, out.size());
    assertEquals(1516.0, of(out, "d2").getRating(), 0.001);
    assertEquals(1484.0, of(out, "d3").getRating(), 0.001);
  }
}
