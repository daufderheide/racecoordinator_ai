package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.EloSettings;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Season;
import com.antigravity.models.SeasonRaceRecord;
import com.antigravity.models.SeasonRaceRecord.SeasonDriverResult;
import com.antigravity.race.RaceParticipant;
import com.antigravity.service.DriverRatings.Options;
import com.antigravity.service.DriverRatings.Rating;
import com.antigravity.service.DriverRatingsAudit.DriverAuditRow;
import com.antigravity.service.DriverRatingsAudit.ExplorerResponse;
import com.antigravity.service.DriverRatingsAudit.MatchupDetail;
import com.antigravity.service.DriverRatingsAudit.PreviewEntrantRequest;
import com.antigravity.service.DriverRatingsAudit.PreviewResponse;
import com.antigravity.service.DriverRatingsAudit.RaceLedger;
import com.antigravity.service.DriverRatingsAudit.RaceLedgerEntry;
import com.antigravity.service.DriverRatingsAudit.RaceScopeSummary;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import org.junit.Test;

public class DriverRatingsAuditTest {

  private static final Driver ANN = new Driver("Ann", "", "d1", null);
  private static final Driver BOB = new Driver("Bob", "", "d2", null);
  private static final Driver CAT = new Driver("Cat", "", "d3", null);
  private static final Driver DAN = new Driver("Dan", "", "d4", null);

  private static RaceParticipant solo(Driver d, int rank) {
    RaceParticipant p = new RaceParticipant(d);
    p.setRank(rank);
    return p;
  }

  private static RaceHistoryRecord race(
      String id, String raceId, String raceName, long when, RaceParticipant... entries) {
    RaceHistoryRecord r = new RaceHistoryRecord();
    r.setId(id);
    r.setOriginalEntityId(raceId);
    r.setModel(new Race.Builder().withEntityId(raceId).withName(raceName).build());
    r.setTimestamp(when);
    r.setDrivers(new ArrayList<>(Arrays.asList(entries)));
    return r;
  }

  private static DriverAuditRow rowOf(List<DriverAuditRow> rows, String id) {
    for (DriverAuditRow r : rows) {
      if (id.equals(r.getId())) {
        return r;
      }
    }
    return null;
  }

  @Test
  public void testExplorerMatchesDriverRatingsExactlyAndBuildsLedgers() {
    List<RaceHistoryRecord> history =
        Arrays.asList(
            race("h1", "race-a", "Sprint", 1000L, solo(ANN, 1), solo(BOB, 2), solo(CAT, 3)),
            race("h2", "race-b", "Enduro", 2000L, solo(CAT, 1), solo(ANN, 2), solo(BOB, 3)),
            race(
                "h3",
                "race-a",
                "Sprint",
                3000L,
                solo(ANN, 1),
                solo(CAT, 2),
                solo(BOB, 3),
                solo(DAN, 4)));

    Options opts = new Options().withKFactor(32).withStartRating(1500).withProvisional(5, 2.0);
    List<Rating> expected = DriverRatings.compute(history, opts);

    ExplorerResponse res =
        DriverRatingsAudit.computeExplorer(
            "overall",
            history,
            opts,
            EloSettings.defaults(),
            new HashSet<>(Arrays.asList("race-a")),
            Collections.emptyList(),
            Collections.emptyList());

    assertEquals("overall", res.getScope());
    assertEquals(3, res.getCountedRacesCount());
    assertEquals(3, res.getTotalRacesCount());
    assertEquals(expected.size(), res.getRankings().size());

    for (Rating exp : expected) {
      DriverAuditRow row = rowOf(res.getRankings(), exp.getId());
      assertNotNull(row);
      assertEquals(exp.getRating(), row.getRating(), 0.01);
      assertEquals(exp.getRaces(), row.getRaces());
      assertEquals(exp.getWins(), row.getWins());
      assertEquals(exp.getLastChange(), row.getLastChange(), 0.01);
      assertEquals(exp.getRaces(), row.getHistory().size());
      assertTrue(row.getPeakRating() >= row.getRating());
      assertTrue(row.getLowestRating() <= row.getPeakRating());
    }

    assertEquals(3, res.getRaceLedgers().size());
    RaceLedger ledger2 = res.getRaceLedgers().get(1);
    assertEquals("h2", ledger2.getHistoryId());
    assertEquals(DriverRatingsAudit.STATUS_COUNTED, ledger2.getStatus());
    assertFalse(ledger2.isCanToggleExclusion());
    RaceLedgerEntry catEntry = ledger2.getEntries().get(0);
    assertEquals("d3", catEntry.getId());
    assertEquals(2, catEntry.getMatchups().size());
    assertTrue("Upset victory by Cat should yield positive delta", catEntry.getDelta() > 0);
    assertEquals(catEntry.getPreRating() + catEntry.getDelta(), catEntry.getPostRating(), 0.25);

    DriverAuditRow cat = rowOf(res.getRankings(), "d3");
    assertNotNull(cat);
    assertEquals("Enduro", cat.getBiggestUpsetRaceName());
    assertTrue(cat.getBiggestUpsetProb() < 0.5);
    assertFalse(cat.getH2hRecords().isEmpty());
  }

  @Test
  public void testLedgerClassificationStatusesForResetPracticeExcludedAndTooFewEntries() {
    RaceHistoryRecord duplicateA =
        race("h1", "race-a", "Sprint", 1000L, solo(ANN, 1), solo(BOB, 2));
    duplicateA.setPackageFingerprint("fp-1");
    RaceHistoryRecord duplicateB =
        race("h1b", "race-a", "Sprint", 1100L, solo(ANN, 1), solo(BOB, 2));
    duplicateB.setPackageFingerprint("fp-1");

    RaceHistoryRecord practice =
        race("h2", "race-p", "Practice", 1500L, solo(ANN, 1), solo(BOB, 2));
    practice.setModel(
        new Race.Builder().withEntityId("race-p").withName("Practice").withPractice(true).build());

    RaceHistoryRecord beforeReset =
        race("h3", "race-a", "Old Sprint", 2000L, solo(ANN, 1), solo(BOB, 2));

    RaceHistoryRecord tooFew = race("h4", "race-a", "Solo Run", 3500L, solo(ANN, 1));

    RaceHistoryRecord counted = race("h5", "race-a", "Counted", 4000L, solo(BOB, 1), solo(ANN, 2));

    Options opts = new Options().withAfterTimestamp(3000L).withProvisional(5, 2.0);
    ExplorerResponse res =
        DriverRatingsAudit.computeExplorer(
            "overall",
            Arrays.asList(duplicateA, duplicateB, practice, beforeReset, tooFew, counted),
            opts,
            EloSettings.defaults(),
            new HashSet<>(Arrays.asList("race-a")),
            Collections.emptyList(),
            Collections.emptyList());

    assertEquals(6, res.getTotalRacesCount());
    assertEquals(1, res.getCountedRacesCount());
    assertEquals(DriverRatingsAudit.STATUS_BEFORE_RESET, res.getRaceLedgers().get(0).getStatus());
    assertEquals(DriverRatingsAudit.STATUS_DUPLICATE, res.getRaceLedgers().get(1).getStatus());
    assertEquals(
        DriverRatingsAudit.STATUS_PRACTICE_EXCLUDED, res.getRaceLedgers().get(2).getStatus());
    assertEquals(DriverRatingsAudit.STATUS_BEFORE_RESET, res.getRaceLedgers().get(3).getStatus());
    assertEquals(
        DriverRatingsAudit.STATUS_TOO_FEW_ENTRIES, res.getRaceLedgers().get(4).getStatus());
    assertEquals(DriverRatingsAudit.STATUS_COUNTED, res.getRaceLedgers().get(5).getStatus());
    assertEquals(1, rowOf(res.getRankings(), "d2").getRaces());
  }

  @Test
  public void testComputeSeasonExplorerSupportsSyntheticAndHistoryRecords() {
    SeasonRaceRecord s1 =
        new SeasonRaceRecord(
            "race-a",
            "Round 1",
            1000L,
            false,
            Arrays.asList(
                new SeasonDriverResult("d1", "Ann", 1, 10.0, 20.0, 0.0),
                new SeasonDriverResult("d2", "Bob", 2, 8.0, 18.0, 0.0)),
            "h1");
    Season season = new Season("Championship", 0, Collections.singletonList(s1), "s1", null);
    RaceHistoryRecord hist = race("h1", "race-a", "Round 1", 1000L, solo(ANN, 1), solo(BOB, 2));

    ExplorerResponse res =
        DriverRatingsAudit.computeSeasonExplorer(
            season,
            Collections.singletonList(hist),
            Collections.emptyList(),
            new Options().withProvisional(5, 2.0),
            EloSettings.defaults(),
            Collections.emptySet(),
            Collections.emptyList(),
            Collections.emptyList());

    assertEquals("season", res.getScope());
    assertEquals("s1", res.getSeasonId());
    assertEquals(1, res.getCountedRacesCount());
    assertEquals(1532.0, rowOf(res.getRankings(), "d1").getRating(), 0.01);
    assertEquals(1468.0, rowOf(res.getRankings(), "d2").getRating(), 0.01);
  }

  @Test
  public void testPreviewMatchupsComputesWinLossStakesAndProbabilities() {
    List<RaceHistoryRecord> history =
        Collections.singletonList(
            race("h1", "race-a", "Warmup", 1000L, solo(ANN, 1), solo(BOB, 2)));
    Options opts = new Options().withKFactor(32).withStartRating(1500).withProvisional(5, 2.0);
    List<Rating> current = DriverRatings.compute(history, opts);

    PreviewResponse preview =
        DriverRatingsAudit.previewMatchups(
            Arrays.asList(
                new PreviewEntrantRequest("driver", "d1", null, null, null),
                new PreviewEntrantRequest("driver", "d2", null, null, null)),
            current,
            opts);

    assertEquals(32.0, preview.getKFactor(), 0.001);
    assertEquals(2, preview.getEntrants().size());
    assertEquals("Ann", preview.getEntrants().get(0).getName());
    assertEquals("Bob", preview.getEntrants().get(1).getName());
    assertTrue(preview.getEntrants().get(0).getAvgExpectedWinRate() > 0.5);
    assertTrue(preview.getEntrants().get(0).getWinAllDelta() > 0);
    assertTrue(preview.getEntrants().get(0).getLoseAllDelta() < 0);
    assertEquals(
        1.0,
        preview.getEntrants().get(0).getAvgExpectedWinRate()
            + preview.getEntrants().get(1).getAvgExpectedWinRate(),
        0.0001);
    MatchupDetail detail = preview.getEntrants().get(0).getMatchups().get(0);
    assertTrue(detail.getWinDelta() > 0 && detail.getLossDelta() < 0);
  }

  @Test
  public void testSummarizeRaceScopesTracksRealDemoAndExclusion() {
    RaceHistoryRecord r1 = race("h1", "race-a", "GT3", 1000L, solo(ANN, 1), solo(BOB, 2));
    RaceHistoryRecord r2 = race("h2", "race-a", "GT3", 2000L, solo(ANN, 1), solo(BOB, 2));
    r2.setDemo(true);
    Map<String, Boolean> excludedNow = new HashMap<>();
    excludedNow.put("race-a", true);
    EloSettings settings =
        EloSettings.defaults()
            .withResetTimestamps(
                0L, 0L, Collections.singletonMap("race-a", 1500L), Collections.emptyMap());

    List<RaceScopeSummary> summaries =
        DriverRatingsAudit.summarizeRaceScopes(
            Collections.singletonList(r1),
            Collections.singletonList(r2),
            excludedNow,
            settings,
            false);
    assertEquals(1, summaries.size());
    RaceScopeSummary s = summaries.get(0);
    assertEquals("race-a", s.getRaceId());
    assertEquals(1, s.getRealCount());
    assertEquals(1, s.getDemoCount());
    assertTrue(s.isExcluded());
    assertTrue(s.isCanToggleExclusion());
    assertEquals(1500L, s.getResetAt());
  }

  @Test
  public void testSummarizeRaceScopesSortsByActiveModeLastRaced() {
    RaceHistoryRecord realOlder = race("h1", "race-a", "Alpha", 1000L, solo(ANN, 1), solo(BOB, 2));
    RaceHistoryRecord realNewer = race("h2", "race-b", "Beta", 3000L, solo(ANN, 1), solo(BOB, 2));
    RaceHistoryRecord demoNewest = race("h3", "race-a", "Alpha", 5000L, solo(ANN, 1), solo(BOB, 2));
    demoNewest.setDemo(true);

    List<RaceScopeSummary> realSummaries =
        DriverRatingsAudit.summarizeRaceScopes(
            Arrays.asList(realOlder, realNewer),
            Collections.singletonList(demoNewest),
            Collections.emptyMap(),
            EloSettings.defaults(),
            false);
    assertEquals("race-b", realSummaries.get(0).getRaceId());
    assertEquals("race-a", realSummaries.get(1).getRaceId());

    List<RaceScopeSummary> demoSummaries =
        DriverRatingsAudit.summarizeRaceScopes(
            Arrays.asList(realOlder, realNewer),
            Collections.singletonList(demoNewest),
            Collections.emptyMap(),
            EloSettings.defaults(),
            true);
    assertEquals("race-a", demoSummaries.get(0).getRaceId());
    assertEquals("race-b", demoSummaries.get(1).getRaceId());
  }

  @Test
  public void testSummarizeAndFindTargetSeasonDefaultsToLastRunSeason() {
    Season emptySeason = new Season("Future Season", 0, Collections.emptyList(), "s-empty", null);
    Season olderSeason =
        new Season(
            "2025 Fall",
            0,
            Collections.singletonList(
                new SeasonRaceRecord("1", "Round 1", 1000L, false, Collections.emptyList(), "")),
            "s-old",
            null);
    Season newestSeason =
        new Season(
            "2026 Winter",
            1,
            Collections.singletonList(
                new SeasonRaceRecord("1", "Round 1", 4000L, false, Collections.emptyList(), "")),
            "s-new",
            null);
    List<Season> seasons = Arrays.asList(emptySeason, olderSeason, newestSeason);

    List<DriverRatingsAudit.SeasonScopeSummary> summaries =
        DriverRatingsAudit.summarizeSeasonScopes(
            seasons, EloSettings.defaults(), Collections.emptyList(), Collections.emptyList());
    assertEquals(3, summaries.size());
    assertEquals("s-new", summaries.get(0).getSeasonId());
    assertEquals(4000L, summaries.get(0).getLastRaced());
    assertEquals("s-old", summaries.get(1).getSeasonId());
    assertEquals("s-empty", summaries.get(2).getSeasonId());

    assertEquals(
        "s-new",
        DriverRatingsAudit.findTargetSeason(
                seasons, null, Collections.emptyList(), Collections.emptyList())
            .getEntityId());
    assertEquals(
        "s-new",
        DriverRatingsAudit.findTargetSeason(
                seasons, "", Collections.emptyList(), Collections.emptyList())
            .getEntityId());
    assertEquals(
        "s-new",
        DriverRatingsAudit.findTargetSeason(
                seasons, "s-deleted", Collections.emptyList(), Collections.emptyList())
            .getEntityId());
    assertEquals(
        "s-old",
        DriverRatingsAudit.findTargetSeason(
                seasons, "s-old", Collections.emptyList(), Collections.emptyList())
            .getEntityId());
  }
}
