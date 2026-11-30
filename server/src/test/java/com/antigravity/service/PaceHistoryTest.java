package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Team;
import com.antigravity.race.RaceParticipant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.Test;

public class PaceHistoryTest {

  private static final Driver ANN = new Driver("Ann", "", "d1", null);
  private static final Driver BOB = new Driver("Bob", "", "d2", null);

  private static RaceParticipant solo(Driver d, double median, double best) {
    RaceParticipant p = new RaceParticipant(d);
    p.setRank(1);
    p.setMedianLapTime(median);
    p.setBestLapTime(best);
    return p;
  }

  private static RaceHistoryRecord run(
      String id, String raceId, long when, RaceParticipant... entries) {
    RaceHistoryRecord r = new RaceHistoryRecord();
    r.setId(id);
    r.setOriginalEntityId(raceId);
    r.setTimestamp(when);
    r.setDrivers(new ArrayList<>(Arrays.asList(entries)));
    return r;
  }

  private static PaceHistory.Baseline of(List<PaceHistory.Baseline> list, String driverId) {
    for (PaceHistory.Baseline b : list) {
      if (b.getDriverId().equals(driverId)) return b;
    }
    return null;
  }

  @Test
  public void testMedianOfTheEarlierRunsOfTheSameRace() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            run("a", "gt", 100, solo(ANN, 6.0, 5.8), solo(BOB, 6.4, 6.1)),
            run("b", "gt", 200, solo(ANN, 6.2, 5.9)),
            run("c", "gt", 300, solo(ANN, 6.1, 5.7)),
            run("other", "f1", 250, solo(ANN, 4.0, 3.9)));
    List<PaceHistory.Baseline> out = PaceHistory.compute(history, "gt", null, 0);
    PaceHistory.Baseline ann = of(out, "d1");
    assertEquals(3, ann.getRaces());
    assertEquals(6.1, ann.getMedianLapTime(), 1e-9);
    assertEquals(5.8, ann.getBestLapTime(), 1e-9);
    assertEquals(1, of(out, "d2").getRaces());
    assertEquals(6.4, of(out, "d2").getMedianLapTime(), 1e-9);
  }

  @Test
  public void testLeavesOutTheJudgedRaceAndLaterOnes() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            run("a", "gt", 100, solo(ANN, 6.0, 5.8)),
            run("today", "gt", 500, solo(ANN, 5.0, 4.8)),
            run("later", "gt", 900, solo(ANN, 4.0, 3.8)));
    PaceHistory.Baseline ann = of(PaceHistory.compute(history, "gt", "today", 500), "d1");
    assertEquals(1, ann.getRaces());
    assertEquals(6.0, ann.getMedianLapTime(), 1e-9);
  }

  @Test
  public void testUsesOnlyTheMostRecentRaces() {
    List<RaceHistoryRecord> history = new ArrayList<>();
    // Old slow races, then 10 recent ones at 6.0 s.
    for (int i = 0; i < 5; i++) history.add(run("old" + i, "gt", i, solo(ANN, 9.0, 8.5)));
    for (int i = 0; i < 10; i++) {
      history.add(run("new" + i, "gt", 100 + i, solo(ANN, 6.0, 5.8)));
    }
    PaceHistory.Baseline ann = of(PaceHistory.compute(history, "gt", null, 0), "d1");
    assertEquals(PaceHistory.MAX_RACES, ann.getRaces());
    assertEquals(6.0, ann.getMedianLapTime(), 1e-9);
  }

  @Test
  public void testSkipsTeamsUnfinishedEntriesAndRepeatedImports() {
    RaceParticipant team =
        new RaceParticipant(new Team("Team T", null, new ArrayList<>(), "t1", null));
    team.setRank(1);
    team.setMedianLapTime(5.0);
    RaceParticipant dnf = solo(BOB, 7.0, 6.5);
    dnf.setRank(0);
    RaceParticipant noLaps = solo(ANN, 0, 0);
    RaceHistoryRecord first = run("a", "gt", 100, team, dnf, solo(ANN, 6.0, 5.8));
    first.setPackageFingerprint("pkg");
    RaceHistoryRecord again = run("b", "gt", 200, solo(ANN, 6.0, 5.8));
    again.setPackageFingerprint("pkg");
    RaceHistoryRecord empty = run("c", "gt", 300, noLaps);
    List<PaceHistory.Baseline> out =
        PaceHistory.compute(Arrays.asList(first, again, empty, null), "gt", null, 0);
    assertEquals(1, out.size());
    assertEquals(1, of(out, "d1").getRaces());
    assertNull(of(out, "t_t1"));
    assertNull(of(out, "d2"));
  }

  @Test
  public void testNothingWithoutHistoryOrRace() {
    assertTrue(PaceHistory.compute(null, "gt", null, 0).isEmpty());
    assertTrue(PaceHistory.compute(Collections.emptyList(), "gt", null, 0).isEmpty());
    assertTrue(
        PaceHistory.compute(Arrays.asList(run("a", "gt", 1, solo(ANN, 6, 5))), null, null, 0)
            .isEmpty());
  }

  @Test
  public void testMedian() {
    assertEquals(0, PaceHistory.median(new ArrayList<>()), 0);
    assertEquals(2, PaceHistory.median(Arrays.asList(3.0, 1.0, 2.0)), 0);
    assertEquals(2.5, PaceHistory.median(Arrays.asList(4.0, 1.0, 2.0, 3.0)), 0);
  }
}
