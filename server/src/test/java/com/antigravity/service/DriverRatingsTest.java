package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Season;
import com.antigravity.models.SeasonRaceRecord;
import com.antigravity.models.SeasonRaceRecord.SeasonDriverResult;
import com.antigravity.models.Team;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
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

  private static List<DriverHeatData> heatDrivers(RaceParticipant... entries) {
    List<DriverHeatData> list = new ArrayList<>();
    for (RaceParticipant p : entries) list.add(new DriverHeatData(p));
    return list;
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
      if (r.getId().equals(driverId)) return r;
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
  public void testTeamsGetTheirOwnRatingByDefault() {
    RaceHistoryRecord r1 = race("r1", 1, team("t1", 1, ANN, BOB), team("t2", 2, CAT, DAN));
    RaceHistoryRecord r2 = race("r2", 2, solo(ANN, 1), solo(CAT, 2));
    List<DriverRatings.Rating> out = DriverRatings.compute(Arrays.asList(r1, r2), plain());
    DriverRatings.Rating t1 = of(out, "t1");
    assertEquals(DriverRatings.KIND_TEAM, t1.getKind());
    assertEquals("Team t1", t1.getName());
    assertEquals(1516.0, t1.getRating(), 0.001);
    assertEquals(1, t1.getPosition());
    // The team race doesn't touch the drivers: only r2 counts for Ann.
    assertEquals(1, of(out, "d1").getRaces());
    assertEquals(1516.0, of(out, "d1").getRating(), 0.001);
    // Drivers and teams share one ranking: Ann and Team t1 tie for 1st, Cat and Team t2 for 3rd.
    assertEquals(1, of(out, "d1").getPosition());
    assertEquals(3, of(out, "t2").getPosition());
    assertEquals(3, of(out, "d3").getPosition());

    // With a kind filter the places count within that kind.
    List<DriverRatings.Rating> teams =
        DriverRatings.compute(Arrays.asList(r1, r2), plain().withKind(DriverRatings.KIND_TEAM));
    assertEquals(2, teams.size());
    assertNull(of(teams, "d1"));
    assertEquals(2, of(teams, "t2").getPosition());
  }

  @Test
  public void testATeamRacesAgainstSoloDrivers() {
    // Dave on #1252: a team in a race with solo drivers is ranked against them.
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(race("r1", 1, team("t1", 1, ANN, BOB), solo(CAT, 2))), plain());
    assertEquals(1516.0, of(out, "t1").getRating(), 0.001);
    assertEquals(1484.0, of(out, "d3").getRating(), 0.001);
    assertEquals("Team t1", out.get(0).getName());
    assertEquals(2, of(out, "d3").getPosition());
  }

  private static Race model(String id, boolean practice, boolean excluded) {
    return new Race.Builder()
        .withName(id)
        .withEntityId(id)
        .withPractice(practice)
        .withExcludeFromRankings(excluded)
        .build();
  }

  private static RaceHistoryRecord runOf(Race model, String id, long when) {
    RaceHistoryRecord r = race(id, when, solo(ANN, 1), solo(BOB, 2));
    r.setModel(model);
    return r;
  }

  @Test
  public void testPracticeRacesDontCountUnlessSwitchedOn() {
    // Practice starts with "Use for driver rankings" off ...
    Race practice = new Race.Builder().withName("p").withEntityId("p").withPractice(true).build();
    assertTrue(DriverRatings.compute(Arrays.asList(runOf(practice, "r1", 1)), plain()).isEmpty());

    // ... but the user can switch it on, and then it counts like any race (#1252).
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(runOf(model("practice", true, false), "r1", 1)), plain());
    assertEquals(1516.0, of(out, "d1").getRating(), 0.001);
  }

  @Test
  public void testARaceLeftOutOfTheRankingsDoesntCount() {
    List<DriverRatings.Rating> out =
        DriverRatings.compute(
            Arrays.asList(runOf(model("qualifying", false, true), "r1", 1)), plain());
    assertTrue(out.isEmpty());
  }

  @Test
  public void testTheRaceAsItIsSetNowWinsOverTheSavedCopy() {
    // Saved as counted, but the option was switched off later: the old run drops out.
    RaceHistoryRecord counted = runOf(model("q", false, false), "r1", 1);
    Map<String, Boolean> now = new HashMap<>();
    now.put("q", true);
    assertTrue(
        DriverRatings.compute(Arrays.asList(counted), plain().withExcludedNow(now)).isEmpty());

    // Saved as left out, but switched back on: the old run counts again.
    RaceHistoryRecord left = runOf(model("q", false, true), "r1", 1);
    now.put("q", false);
    assertEquals(
        1516.0,
        of(DriverRatings.compute(Arrays.asList(left), plain().withExcludedNow(now)), "d1")
            .getRating(),
        0.001);
  }

  @Test
  public void testTeamDriversCanShareTheTeamResultOrTeamsAreSkipped() {
    RaceHistoryRecord r = race("r1", 1, team("t1", 1, ANN, BOB), solo(CAT, 2));
    List<DriverRatings.Rating> shared =
        DriverRatings.compute(Arrays.asList(r), plain().withTeams(DriverRatings.TEAMS_SHARE));
    assertEquals(1516.0, of(shared, "d1").getRating(), 0.001);
    assertEquals(1516.0, of(shared, "d2").getRating(), 0.001);
    assertEquals(1484.0, of(shared, "d3").getRating(), 0.001);
    assertNull(of(shared, "t1"));

    List<DriverRatings.Rating> skipped =
        DriverRatings.compute(
            Arrays.asList(r), plain().withTeams(DriverRatings.TEAMS_SKIP)); // only Cat left
    assertTrue(skipped.isEmpty());
  }

  @Test
  public void testEachGroupCountsAsItsOwnRace() {
    // Group 0: Ann 1st, Bob 3rd. Group 1: Cat 2nd, Dan 4th.
    RaceParticipant ann = solo(ANN, 1);
    RaceParticipant bob = solo(BOB, 3);
    RaceParticipant cat = solo(CAT, 2);
    RaceParticipant dan = solo(DAN, 4);
    RaceHistoryRecord r = race("r1", 1, ann, cat, bob, dan);
    r.setHeats(
        new ArrayList<>(
            Arrays.asList(
                new Heat(1, heatDrivers(ann, bob), 0, null, false),
                new Heat(2, heatDrivers(cat, dan), 1, null, false))));

    List<DriverRatings.Rating> byGroup = DriverRatings.compute(Arrays.asList(r), plain());
    assertEquals(1516.0, of(byGroup, "d1").getRating(), 0.001);
    assertEquals(1484.0, of(byGroup, "d2").getRating(), 0.001);
    assertEquals(1516.0, of(byGroup, "d3").getRating(), 0.001);
    assertEquals(1484.0, of(byGroup, "d4").getRating(), 0.001);
    assertEquals(1, of(byGroup, "d1").getWins()); // only the overall winner wins
    assertEquals(0, of(byGroup, "d3").getWins());

    List<DriverRatings.Rating> overall =
        DriverRatings.compute(Arrays.asList(r), plain().withGroups(DriverRatings.GROUPS_OVERALL));
    assertEquals(1505.3, of(overall, "d3").getRating(), 0.001);
    assertEquals(1494.7, of(overall, "d2").getRating(), 0.001);
  }

  @Test
  public void testASavedRaceKeepsItsGroups() throws Exception {
    RaceParticipant ann = solo(ANN, 1);
    RaceParticipant bob = solo(BOB, 3);
    RaceParticipant cat = solo(CAT, 2);
    RaceParticipant dan = solo(DAN, 4);
    RaceHistoryRecord r = race("r1", 1, ann, cat, bob, dan);
    r.setHeats(
        new ArrayList<>(
            Arrays.asList(
                new Heat(1, heatDrivers(ann, bob), 0, null, false),
                new Heat(2, heatDrivers(cat, dan), 1, null, false))));
    ObjectMapper mapper =
        new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
    RaceHistoryRecord back =
        mapper.readValue(mapper.writeValueAsString(r), RaceHistoryRecord.class);

    List<DriverRatings.Rating> out = DriverRatings.compute(Arrays.asList(back), plain());
    assertEquals(1516.0, of(out, "d3").getRating(), 0.001);
  }

  @Test
  public void testDemoRacesAreTheirOwnRankingSet() {
    RaceHistoryRecord real = race("real", 1, solo(ANN, 1), solo(BOB, 2));
    RaceHistoryRecord demo = race("demo", 2, solo(BOB, 1), solo(ANN, 2));
    demo.setDemo(true);
    List<RaceHistoryRecord> history = Arrays.asList(real, demo);

    assertEquals(1516.0, of(DriverRatings.compute(history, plain()), "d1").getRating(), 0.001);
    List<DriverRatings.Rating> demoSet = DriverRatings.compute(history, plain().withDemo(true));
    assertEquals(1, of(demoSet, "d1").getRaces());
    assertEquals(1516.0, of(demoSet, "d2").getRating(), 0.001);
  }

  @Test
  public void testOneRaceAndTheCurrentRacersCanBeShown() {
    RaceHistoryRecord a = race("a", 1, solo(ANN, 1), solo(BOB, 2));
    a.setOriginalEntityId("sprint");
    RaceHistoryRecord b = race("b", 2, solo(CAT, 1), solo(ANN, 2));
    b.setOriginalEntityId("endurance");
    List<RaceHistoryRecord> history = Arrays.asList(a, b);

    List<DriverRatings.Rating> sprint = DriverRatings.compute(history, plain().withRace("sprint"));
    assertEquals(2, sprint.size());
    assertEquals(1516.0, of(sprint, "d1").getRating(), 0.001);

    // Showing only some racers keeps their place in the whole ranking.
    List<DriverRatings.Rating> racers =
        DriverRatings.compute(history, plain().withIds(Arrays.asList(" d2 ", "", "d3")));
    assertEquals(2, racers.size());
    assertEquals(1, of(racers, "d3").getPosition());
    assertEquals(3, of(racers, "d2").getPosition());
    assertEquals(
        3, DriverRatings.compute(history, plain().withIds(Collections.emptyList())).size());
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

    List<DriverRatings.Rating> out =
        DriverRatings.compute(Arrays.asList(back), plain().withTeams(DriverRatings.TEAMS_SHARE));
    assertEquals(3, out.size());
    assertEquals(1516.0, of(out, "d2").getRating(), 0.001);
    assertEquals(1484.0, of(out, "d3").getRating(), 0.001);
  }

  @Test
  public void testComputeForSeasonOnlyCountsSeasonRaces() {
    RaceHistoryRecord outsideRace = race("outside", 100L, solo(ANN, 1), solo(BOB, 2));
    RaceHistoryRecord seasonRace = race("in_season", 200L, solo(BOB, 1), solo(ANN, 2));
    RaceHistoryRecord demoSeasonRace = race("demo_season", 300L, solo(BOB, 1), solo(ANN, 2));
    demoSeasonRace.setDemo(true);

    SeasonRaceRecord s1 =
        new SeasonRaceRecord(
            "r1", "Season Race 1", 200L, false, Collections.emptyList(), "in_season");
    SeasonRaceRecord s2 =
        new SeasonRaceRecord(
            "r2", "Season Demo 2", 300L, true, Collections.emptyList(), "demo_season");
    Season season = new Season("Season 2026", 0, Arrays.asList(s1, s2), "s1", null);

    // Overall real history has Ann beating Bob in outsideRace, then Bob beating Ann in seasonRace.
    // Season-only ELO ignores outsideRace and counts seasonRace + demoSeasonRace (2 wins for Bob).
    List<DriverRatings.Rating> out =
        DriverRatings.computeForSeason(
            season,
            Arrays.asList(outsideRace, seasonRace),
            Collections.singletonList(demoSeasonRace),
            plain());
    assertEquals(2, out.size());
    assertEquals("d2", out.get(0).getId());
    assertEquals(1, out.get(0).getPosition());
    assertEquals(2, out.get(0).getRaces());
    assertTrue(out.get(0).getRating() > 1516.0);
    assertEquals(2, of(out, "d1").getPosition());
    assertTrue(of(out, "d1").getRating() < 1484.0);

    assertTrue(DriverRatings.computeForSeason(null, null, null, plain()).isEmpty());
    assertTrue(
        DriverRatings.computeForSeason(
                new Season("Empty", 0, Collections.emptyList()), null, null, plain())
            .isEmpty());
  }

  @Test
  public void testComputeForSeasonRespectsExclusionsAndSynthesizesMissingHistory() {
    RaceHistoryRecord excludedRun = runOf(model("practice", true, true), "ex1", 100_000L);
    Map<String, Boolean> excludedNow = new HashMap<>();
    excludedNow.put("practice", true);

    SeasonRaceRecord excludedSr =
        new SeasonRaceRecord("r1", "Practice", 100_000L, false, Collections.emptyList(), "ex1");
    SeasonRaceRecord syntheticSr =
        new SeasonRaceRecord(
            "r2",
            "Imported No History",
            200_000L,
            false,
            Arrays.asList(
                new SeasonDriverResult("t_team1", "Team Alpha", 1, 25.0, 0.0, 25.0),
                new SeasonDriverResult("d3", "Cat", 2, 18.0, 0.0, 18.0)));
    Season season =
        new Season("Synth Season", 0, Arrays.asList(excludedSr, syntheticSr), "s2", null);

    List<DriverRatings.Rating> out =
        DriverRatings.computeForSeason(
            season,
            Collections.singletonList(excludedRun),
            Collections.emptyList(),
            plain().withExcludedNow(excludedNow));
    assertEquals(2, out.size());
    DriverRatings.Rating teamRating = of(out, "team1");
    assertEquals(DriverRatings.KIND_TEAM, teamRating.getKind());
    assertEquals(1, teamRating.getPosition());
    assertEquals(1516.0, teamRating.getRating(), 0.001);
    assertEquals(2, of(out, "d3").getPosition());
    assertEquals(1484.0, of(out, "d3").getRating(), 0.001);
    assertNull(of(out, "d1"));
  }

  @Test
  public void testComputeForSeasonExpandsEventSummaryToIndividualRaces() {
    RaceHistoryRecord sub1 = race("sub1", 100L, solo(ANN, 1), solo(BOB, 2));
    sub1.setEventId("ev1");
    RaceHistoryRecord sub2 = race("sub2", 200L, solo(ANN, 1), solo(BOB, 2));
    sub2.setEventId("ev1");
    RaceHistoryRecord summary = race("sum1", 200L, solo(ANN, 1), solo(BOB, 2));
    summary.setEventId("ev1");
    summary.setEventName("Weekend Event");
    summary.setEventSummary(true);

    SeasonRaceRecord eventSr =
        new SeasonRaceRecord("1", "Weekend Event", 200L, false, Collections.emptyList(), "");
    Season season = new Season("Event Season", 0, Collections.singletonList(eventSr), "s3", null);

    List<DriverRatings.Rating> out =
        DriverRatings.computeForSeason(
            season, Arrays.asList(sub1, sub2, summary), Collections.emptyList(), plain());
    assertEquals(2, out.size());
    assertEquals(2, of(out, "d1").getRaces());
    assertEquals(2, of(out, "d2").getRaces());
    assertEquals(1, of(out, "d1").getPosition());
    assertTrue(of(out, "d1").getRating() > 1516.0);
  }

  @Test
  public void testAfterTimestampExcludesEarlierRacesWithoutDeletingHistory() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            race("r1", 1000L, solo(ANN, 1), solo(BOB, 2)),
            race("r2", 2000L, solo(ANN, 1), solo(BOB, 2)),
            race("r3", 3000L, solo(BOB, 1), solo(ANN, 2)));
    List<DriverRatings.Rating> afterReset =
        DriverRatings.compute(history, plain().withAfterTimestamp(2500L));
    assertEquals(2, afterReset.size());
    assertEquals(1, of(afterReset, "d2").getRaces());
    assertEquals(1, of(afterReset, "d1").getRaces());
    assertEquals(1516.0, of(afterReset, "d2").getRating(), 0.001);
    assertEquals(1484.0, of(afterReset, "d1").getRating(), 0.001);
  }
}
