package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.Lane;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Track;
import com.antigravity.protocols.arduino.ArduinoConfig;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.NotStarted;
import com.antigravity.race.states.RaceOver;
import com.antigravity.race.states.Racing;
import com.antigravity.service.DriverRatingsLive.HeadToHeadMatchup;
import com.antigravity.service.DriverRatingsLive.LiveDriverRating;
import com.antigravity.service.DriverRatingsLive.LiveRatingsResponse;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.After;
import org.junit.Test;

public class DriverRatingsLiveTest {

  private final List<Race> createdRaces = new ArrayList<>();

  @After
  public void tearDown() {
    for (Race r : createdRaces) {
      try {
        r.stop();
      } catch (Exception ignored) {
      }
    }
    createdRaces.clear();
  }

  private static final Driver ANN = new Driver("Ann", "", "d1", null);
  private static final Driver BOB = new Driver("Bob", "", "d2", null);
  private static final Driver CAT = new Driver("Cat", "", "d3", null);
  private static final Driver DAN = new Driver("Dan", "", "d4", null);

  private static DriverRatings.Options plain() {
    return new DriverRatings.Options().withProvisional(0, 1);
  }

  private static RaceParticipant solo(Driver d, int rank) {
    RaceParticipant p = new RaceParticipant(d);
    p.setRank(rank);
    return p;
  }

  private static RaceHistoryRecord historyRace(String id, long when, RaceParticipant... entries) {
    RaceHistoryRecord r = new RaceHistoryRecord();
    r.setId(id);
    r.setTimestamp(when);
    r.setDrivers(new ArrayList<>(Arrays.asList(entries)));
    return r;
  }

  private static Track makeTestTrack() {
    List<Lane> lanes = Arrays.asList(new Lane("red", "L1", 1), new Lane("blue", "L2", 2));
    return new Track(
        "Test Track",
        10,
        lanes,
        Collections.singletonList(new ArduinoConfig()),
        Collections.emptyList(),
        Collections.emptyList(),
        Collections.emptyList(),
        "t1",
        "t1");
  }

  private Race buildActiveRace(
      String id, boolean excluded, boolean demo, RaceParticipant... entries) {
    com.antigravity.models.Race model = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .withEntityId(id)
            .withName("Live Race")
            .withExcludeFromRankings(excluded)
            .build();
    Track track = makeTestTrack();
    List<DriverHeatData> dhdList = new ArrayList<>();
    for (RaceParticipant p : entries) {
      dhdList.add(new DriverHeatData(p));
    }
    Heat heat1 = new Heat(1, dhdList, null, null, false);
    Race race =
        new Race.Builder()
            .model(model)
            .track(track)
            .drivers(new ArrayList<>(Arrays.asList(entries)))
            .heats(new ArrayList<>(Collections.singletonList(heat1)))
            .isDemoMode(demo)
            .build();
    race.setCurrentHeat(heat1);
    createdRaces.add(race);
    return race;
  }

  private static LiveDriverRating findRow(LiveRatingsResponse resp, String id) {
    for (LiveDriverRating r : resp.getRankings()) {
      if (id.equals(r.getId())) return r;
    }
    return null;
  }

  private static HeadToHeadMatchup findMatchup(LiveDriverRating row, String oppId) {
    for (HeadToHeadMatchup m : row.getMatchups()) {
      if (oppId.equals(m.getOpponentId())) return m;
    }
    return null;
  }

  @Test
  public void testPreRaceShowsHistoricalRankingsStakesAndPendingMatchups() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            historyRace("h1", 100L, solo(ANN, 1), solo(BOB, 2)),
            historyRace("h2", 200L, solo(CAT, 1), solo(DAN, 2)));

    // Ann (1516) vs Bob (1484) vs Dan (1484). Cat (1516) is not in the current race.
    Race active = buildActiveRace("r_live", false, false, solo(ANN, 1), solo(BOB, 2), solo(DAN, 3));
    active.changeState(new NotStarted());

    LiveRatingsResponse resp = DriverRatingsLive.compute(history, active, plain());
    assertTrue(resp.isActiveRace());
    assertTrue(resp.isCountsForRankings());
    assertFalse(resp.isHasStarted());
    assertEquals(4, resp.getRankings().size());

    LiveDriverRating ann = findRow(resp, "d1");
    assertNotNull(ann);
    assertTrue(ann.isInCurrentRace());
    assertEquals(DriverRatingsLive.STATUS_PRE_RACE, ann.getRaceStatus());
    assertEquals(1516.0, ann.getPreRaceRating(), 0.001);
    assertEquals(1516.0, ann.getLiveRating(), 0.001);
    assertEquals(0.0, ann.getLiveDelta(), 0.001);
    assertTrue(ann.getMaxGain() > 0);
    assertTrue(ann.getMaxLoss() < 0);
    assertEquals(2, ann.getMatchups().size());

    HeadToHeadMatchup annVsBob = findMatchup(ann, "d2");
    assertNotNull(annVsBob);
    assertEquals(DriverRatingsLive.OUTCOME_PENDING, annVsBob.getOutcome());
    assertTrue(annVsBob.getWinProbability() > 0.5);
    assertTrue(annVsBob.getGainOnWin() > 0);
    assertTrue(annVsBob.getLossOnLoss() < 0);

    LiveDriverRating cat = findRow(resp, "d3");
    assertNotNull(cat);
    assertFalse(cat.isInCurrentRace());
    assertEquals(DriverRatingsLive.STATUS_NOT_IN_RACE, cat.getRaceStatus());
    assertTrue(cat.getMatchups().isEmpty());
  }

  @Test
  public void testLiveRaceUpdatesAsDriversFinishHeat() {
    RaceParticipant ann = solo(ANN, 2);
    RaceParticipant bob = solo(BOB, 1);
    Race active = buildActiveRace("r_live", false, false, ann, bob);
    active.changeState(new Racing());

    // Bob has completed a lap (ahead of Ann) and finishes the final heat first
    active.getCurrentHeat().getDrivers().get(1).addLap(4.2, false, true);
    active.getCurrentHeat().getDrivers().get(1).setFinished(true);
    active.recalculateOverallStandings();

    LiveRatingsResponse resp = DriverRatingsLive.compute(Collections.emptyList(), active, plain());
    assertTrue(resp.isHasStarted());

    LiveDriverRating bobRow = findRow(resp, "d2");
    LiveDriverRating annRow = findRow(resp, "d1");
    assertNotNull(bobRow);
    assertNotNull(annRow);

    assertEquals(DriverRatingsLive.STATUS_FINISHED, bobRow.getRaceStatus());
    assertEquals(DriverRatingsLive.STATUS_RACING, annRow.getRaceStatus());
    assertEquals(16.0, bobRow.getLiveDelta(), 0.001);
    assertEquals(1516.0, bobRow.getLiveRating(), 0.001);
    assertEquals(1, bobRow.getLivePosition());

    assertEquals(-16.0, annRow.getLiveDelta(), 0.001);
    assertEquals(1484.0, annRow.getLiveRating(), 0.001);
    assertEquals(2, annRow.getLivePosition());

    // Matchup is still AHEAD/BEHIND until both finish
    assertEquals(DriverRatingsLive.OUTCOME_AHEAD, findMatchup(bobRow, "d1").getOutcome());
    assertEquals(DriverRatingsLive.OUTCOME_BEHIND, findMatchup(annRow, "d2").getOutcome());

    // Now Ann also finishes and race enters RaceOver
    active.getCurrentHeat().getDrivers().get(0).setFinished(true);
    active.changeState(new RaceOver());
    LiveRatingsResponse finalResp =
        DriverRatingsLive.compute(Collections.emptyList(), active, plain());
    LiveDriverRating bobFinal = findRow(finalResp, "d2");
    assertEquals(DriverRatingsLive.STATUS_FINISHED, bobFinal.getRaceStatus());
    assertEquals(DriverRatingsLive.OUTCOME_WON, findMatchup(bobFinal, "d1").getOutcome());
    assertEquals(
        DriverRatingsLive.OUTCOME_LOST, findMatchup(findRow(finalResp, "d1"), "d2").getOutcome());
  }

  @Test
  public void testRaceOverDoesNotDoubleCountSavedHistoryRecord() {
    RaceParticipant ann = solo(ANN, 1);
    RaceParticipant bob = solo(BOB, 2);
    Race active = buildActiveRace("r_live", false, false, ann, bob);
    active.setHistoryRecordId("saved_1");
    active.changeState(new RaceOver());

    // History already contains the saved record from RaceOver.savePostRaceData
    active.getCurrentHeat().getDrivers().get(0).addLap(4.0, false, true);
    active.recalculateOverallStandings();
    RaceHistoryRecord saved = historyRace("saved_1", 999L, solo(ANN, 1), solo(BOB, 2));
    LiveRatingsResponse resp =
        DriverRatingsLive.compute(Collections.singletonList(saved), active, plain());

    LiveDriverRating annRow = findRow(resp, "d1");
    assertEquals(1500.0, annRow.getPreRaceRating(), 0.001);
    assertEquals(16.0, annRow.getLiveDelta(), 0.001);
    assertEquals(1516.0, annRow.getLiveRating(), 0.001);
    assertEquals(0, annRow.getRaces());
  }

  @Test
  public void testMultiHeatDriverFinishedEarlierIsMarkedFinished() {
    RaceParticipant ann = solo(ANN, 1);
    RaceParticipant bob = solo(BOB, 2);
    RaceParticipant cat = solo(CAT, 3);
    com.antigravity.models.Race model = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .withEntityId("r_multi")
            .withName("Multi Heat")
            .build();
    Heat h1 =
        new Heat(
            1, Arrays.asList(new DriverHeatData(ann), new DriverHeatData(bob)), null, null, false);
    h1.setStarted(true);
    Heat h2 =
        new Heat(
            2, Arrays.asList(new DriverHeatData(bob), new DriverHeatData(cat)), null, null, false);
    Race active =
        new Race.Builder()
            .model(model)
            .track(makeTestTrack())
            .drivers(Arrays.asList(ann, bob, cat))
            .heats(Arrays.asList(h1, h2))
            .build();
    createdRaces.add(active);
    active.setCurrentHeat(h2);
    active.changeState(new HeatOver());

    // Ann only raced in heat 1, which is before currentHeat (heat 2) -> finished
    // Bob and Cat finished heat 2 (HeatOver) -> also finished
    LiveRatingsResponse resp = DriverRatingsLive.compute(Collections.emptyList(), active, plain());
    assertEquals(DriverRatingsLive.STATUS_FINISHED, findRow(resp, "d1").getRaceStatus());
    assertEquals(DriverRatingsLive.STATUS_FINISHED, findRow(resp, "d2").getRaceStatus());
    assertEquals(DriverRatingsLive.STATUS_FINISHED, findRow(resp, "d3").getRaceStatus());
  }

  @Test
  public void testExcludedPracticeRaceLeavesLiveDeltaZero() {
    Race active = buildActiveRace("r_prac", true, false, solo(ANN, 1), solo(BOB, 2));
    active.changeState(new Racing());

    LiveRatingsResponse resp = DriverRatingsLive.compute(Collections.emptyList(), active, plain());
    assertFalse(resp.isCountsForRankings());
    LiveDriverRating annRow = findRow(resp, "d1");
    assertEquals(0.0, annRow.getLiveDelta(), 0.001);
    assertEquals(1500.0, annRow.getLiveRating(), 0.001);
    assertEquals(DriverRatingsLive.OUTCOME_PENDING, findMatchup(annRow, "d2").getOutcome());
    // Potential stakes are still populated as a preview
    assertTrue(annRow.getMaxGain() > 0);
  }

  @Test
  public void aDemoRaceNeverMovesTheRealRanking() {
    RaceHistoryRecord real = historyRace("h_real", 100L, solo(ANN, 1), solo(BOB, 2));
    Race demo = buildActiveRace("r_demo", false, true, solo(BOB, 1), solo(ANN, 2));
    demo.changeState(new Racing());

    LiveRatingsResponse resp =
        DriverRatingsLive.compute(Collections.singletonList(real), demo, plain());
    assertFalse(resp.isDemo());
    assertFalse(resp.isCountsForRankings());
    LiveDriverRating ann = findRow(resp, "d1");
    // Ann keeps her real rating from the real race; the demo race changes nothing (#1252).
    assertEquals(1516.0, ann.getPreRaceRating(), 0.001);
    assertEquals(0.0, ann.getLiveDelta(), 0.001);
    assertEquals(1516.0, ann.getLiveRating(), 0.001);
  }

  @Test
  public void aDemoRaceMovesTheDemoRanking() {
    Race demo = buildActiveRace("r_demo", false, true, solo(BOB, 1), solo(ANN, 2));
    demo.changeState(new Racing());

    LiveRatingsResponse resp =
        DriverRatingsLive.compute(Collections.emptyList(), demo, plain().withDemo(true));
    assertTrue(resp.isDemo());
    assertTrue(resp.isCountsForRankings());
    // Bob leads the demo race, so the demo ranking moves him up (#1252).
    assertTrue(findRow(resp, "d2").getLiveDelta() > 0);
  }

  @Test
  public void testRaceScopedLiveRankingsIsolatesHistoryToMatchingRace() {
    RaceHistoryRecord sprint1 = historyRace("h_s1", 100L, solo(ANN, 1), solo(BOB, 2));
    sprint1.setOriginalEntityId("r_sprint");
    RaceHistoryRecord endurance1 = historyRace("h_e1", 200L, solo(CAT, 1), solo(ANN, 2));
    endurance1.setOriginalEntityId("r_endurance");
    List<RaceHistoryRecord> history = Arrays.asList(sprint1, endurance1);

    // Active race is r_sprint with Ann and Cat (Cat has never raced r_sprint before -> 1500).
    Race activeSprint = buildActiveRace("r_sprint", false, false, solo(ANN, 1), solo(CAT, 2));
    activeSprint.changeState(new Racing());

    LiveRatingsResponse resp =
        DriverRatingsLive.compute(history, activeSprint, plain().withRace("r_sprint"));
    assertEquals("r_sprint", resp.getScopeRaceId());
    // Only sprint participants (Ann, Bob, Cat) appear; Bob is not in active race.
    assertEquals(3, resp.getRankings().size());

    LiveDriverRating ann = findRow(resp, "d1");
    assertNotNull(ann);
    // Ann's pre-race rating in r_sprint only includes sprint1 (1516), not endurance1.
    assertEquals(1516.0, ann.getPreRaceRating(), 0.001);
    assertEquals(1, ann.getRaces());

    LiveDriverRating cat = findRow(resp, "d3");
    assertNotNull(cat);
    // Cat has 0 prior sprint races, so starts sprint at 1500 instead of endurance rating.
    assertEquals(1500.0, cat.getPreRaceRating(), 0.001);
    assertEquals(0, cat.getRaces());

    // Querying a different race scope does not apply the active r_sprint race to r_endurance.
    LiveRatingsResponse enduranceResp =
        DriverRatingsLive.compute(history, activeSprint, plain().withRace("r_endurance"));
    assertEquals("r_endurance", enduranceResp.getScopeRaceId());
    assertEquals(2, enduranceResp.getRankings().size());
    assertFalse(findRow(enduranceResp, "d3").isInCurrentRace());
  }

  @Test
  public void testLiveHistoryIncludesHistoricalRaceNamesAndActiveLivePoint() {
    com.antigravity.models.Race histModel = // fqn-collision
        new com.antigravity.models.Race.Builder() // fqn-collision
            .withEntityId("r_live")
            .withName("Tuesday GT3")
            .build();
    RaceHistoryRecord past = historyRace("h_past", 1_700_000_000_000L, solo(ANN, 1), solo(BOB, 2));
    past.setOriginalEntityId("r_live");
    past.setModel(histModel);

    Race active = buildActiveRace("r_live", false, false, solo(ANN, 2), solo(BOB, 1));
    active.changeState(new Racing());
    active.getCurrentHeat().getDrivers().get(1).addLap(3.9, false, true);
    active.getCurrentHeat().getDrivers().get(1).setFinished(true);
    active.recalculateOverallStandings();

    LiveRatingsResponse resp =
        DriverRatingsLive.compute(Collections.singletonList(past), active, plain());
    LiveDriverRating ann = findRow(resp, "d1");
    assertNotNull(ann);
    assertEquals(2, ann.getHistory().size());
    assertEquals("h_past", ann.getHistory().get(0).getRaceId());
    assertEquals("Tuesday GT3", ann.getHistory().get(0).getRaceName());
    assertEquals(1516.0, ann.getHistory().get(0).getRating(), 0.001);
    assertFalse(ann.getHistory().get(0).isLive());

    assertEquals("__live__", ann.getHistory().get(1).getRaceId());
    assertEquals("Live Race", ann.getHistory().get(1).getRaceName());
    assertTrue(ann.getHistory().get(1).isLive());
    assertEquals(ann.getLiveRating(), ann.getHistory().get(1).getRating(), 0.001);
  }
}
