package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.Driver;
import com.antigravity.models.TechFlagOptions;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.Racing;
import com.antigravity.race.states.RaceOver;
import com.antigravity.service.PaceHistory.Baseline;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.Test;

/** The tech-inspection rules (#1262), with the cases the clubs' races showed. */
public class TechInspectionTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();
  private static final double EPS = 1e-6;
  private static final String[] RULES = {
    "lap_ahead", "best_lap", "top_group", "big_gap", "pace_history"
  };

  /** A row with a 10 s average lap unless given otherwise. */
  private static TechInspection.Row row(String key, int rank, double laps, double totalTime) {
    return row(key, rank, laps, totalTime, 9.5, 10);
  }

  private static TechInspection.Row row(
      String key, int rank, double laps, double totalTime, double best) {
    return row(key, rank, laps, totalTime, best, 10);
  }

  private static TechInspection.Row row(
      String key, int rank, double laps, double totalTime, double best, double average) {
    return new TechInspection.Row(key, rank, laps, totalTime, average, best, 0);
  }

  private static TechInspection.Row row(
      String key,
      int rank,
      double laps,
      double totalTime,
      double best,
      double average,
      double median) {
    return new TechInspection.Row(key, rank, laps, totalTime, average, best, median);
  }

  /** The options with the race's flags on; the other settings as given, or their defaults. */
  private static TechFlagOptions on(Object... settings) {
    Map<String, Object> map = new HashMap<>();
    map.put("enabled", true);
    for (int i = 0; i < settings.length; i += 2) {
      map.put((String) settings[i], settings[i + 1]);
    }
    return MAPPER.convertValue(map, TechFlagOptions.class);
  }

  /** Only the given rule on. */
  private static TechFlagOptions only(String rule, Object... settings) {
    List<Object> all = new ArrayList<>();
    for (String r : RULES) {
      all.add(r + "_enabled");
      all.add(r.equals(rule));
    }
    all.addAll(Arrays.asList(settings));
    return on(all.toArray());
  }

  private static Map<String, List<TechFlag>> flags(
      TechFlagOptions options, TechInspection.Row... rows) {
    return TechInspection.compute(Arrays.asList(rows), options);
  }

  private static List<String> rules(List<TechFlag> flags) {
    return flags.stream().map(TechFlag::getRule).collect(Collectors.toList());
  }

  private static List<String> sortedKeys(Map<String, List<TechFlag>> flags) {
    return flags.keySet().stream().sorted().collect(Collectors.toList());
  }

  @Test
  public void gapInLapsCountsWholeLapsOrTurnsTimeIntoLaps() {
    assertEquals(
        2, TechInspection.gapInLaps(row("a", 1, 30, 300), row("b", 2, 28, 300), 10), EPS);
    assertEquals(
        1.5, TechInspection.gapInLaps(row("a", 1, 30, 300), row("b", 2, 30, 315), 10), EPS);
    assertEquals(0, TechInspection.gapInLaps(row("a", 1, 0, 0), row("b", 2, 30, 315), 10), EPS);
    assertEquals(
        0, TechInspection.gapInLaps(row("a", 1, 28, 300), row("b", 2, 30, 300), 10), EPS);
    assertEquals(
        0, TechInspection.gapInLaps(row("a", 1, 30, 310), row("b", 2, 30, 300), 10), EPS);
  }

  @Test
  public void flagsNothingWhenOffTheDefault() {
    TechInspection.Row a = row("a", 1, 40, 300);
    TechInspection.Row b = row("b", 2, 20, 300);
    assertTrue(flags(new TechFlagOptions(), a, b).isEmpty());
    assertTrue(TechInspection.compute(Arrays.asList(a, b), null).isEmpty());
    assertTrue(flags(on(), a).isEmpty());
  }

  @Test
  public void flagsNothingInNormalCloseRacing() {
    assertTrue(
        flags(on(), row("a", 1, 30, 300, 9.5), row("b", 2, 30, 302, 9.52), row("c", 3, 30, 305, 9.55))
            .isEmpty());
  }

  // In a 50-lap race with 10 s laps, one lap is 2% of the race.
  @Test
  public void rule1TheLeaderClearOfSecondAsAShareOfTheRace() {
    TechInspection.Row[] rows = {
      row("a", 1, 50, 500), row("b", 2, 50, 522), row("c", 3, 50, 524)
    };
    Map<String, List<TechFlag>> flags = flags(only("lap_ahead"), rows);
    assertEquals(1, flags.size());
    TechFlag flag = flags.get("a").get(0);
    assertEquals(TechFlag.LAP_AHEAD, flag.getRule());
    assertEquals(TechFlag.PERCENT, flag.getUnit());
    assertEquals(4.4, flag.getValue(), EPS);
    assertEquals(2.2, flag.getLaps(), EPS);
    assertEquals(2, flag.getOther());
    // A stricter threshold doesn't flag it.
    assertTrue(flags(only("lap_ahead", "lap_ahead_percent", 5.0), rows).isEmpty());
  }

  @Test
  public void rule1TheSameGapCountsMoreInAShorterRace() {
    // 2 whole laps: 4% of a 50-lap race, but only 2% of a 100-lap race.
    assertEquals(1, flags(only("lap_ahead"), row("a", 1, 50, 500), row("b", 2, 48, 500)).size());
    assertTrue(flags(only("lap_ahead"), row("a", 1, 100, 1000), row("b", 2, 98, 1000)).isEmpty());
  }

  @Test
  public void rule1OnlyTheLeaderAMidfieldGapIsLeftToRule4() {
    assertTrue(
        flags(
                only("lap_ahead"),
                row("a", 1, 30, 300),
                row("b", 2, 30, 302),
                row("c", 3, 30, 304),
                row("d", 4, 26, 300))
            .isEmpty());
  }

  @Test
  public void aReal48LapRaceFlagsTheTop2AndNotTheMidfield() {
    // Tamarac, fixed laps, lowest time wins; the club called the top 2 in.
    double[][] race = {
      {290.22, 6.046, 5.869},
      {296.261, 6.172, 5.924},
      {313.82, 6.538, 6.115},
      {314.703, 6.556, 6.204},
      {314.946, 6.561, 6.003},
      {314.984, 6.562, 6.055},
      {323.516, 6.74, 6.225},
      {326.657, 6.805, 6.053},
    };
    TechInspection.Row[] rows = new TechInspection.Row[race.length];
    for (int i = 0; i < race.length; i++) {
      rows[i] = row("p" + (i + 1), i + 1, 48, race[i][0], race[i][2], race[i][1]);
    }
    Map<String, List<TechFlag>> flags = flags(on(), rows);
    assertEquals(Arrays.asList("p1", "p2"), sortedKeys(flags));
    assertEquals(Arrays.asList(TechFlag.TOP_GROUP), rules(flags.get("p1")));
    // 2.69 laps clear of 3rd is 5.6% of the race.
    assertEquals(5.6, flags.get("p1").get(0).getValue(), 0.05);
    // Russ B's 5.869 is 0.93% under the next best: Hard flags it, Medium doesn't.
    Map<String, List<TechFlag>> hard = flags(on("best_lap_margin", 0.75), rows);
    assertTrue(rules(hard.get("p1")).contains(TechFlag.BEST_LAP));
  }

  @Test
  public void aSmallFieldKeepsTopGroupAndBigGapOffBelowTheMinimum() {
    // Stanwood NSR, 60 laps, 5 racers: the top 3 are 6.4% clear of 4th.
    double[][] race = {
      {0, 5.511, 5.292},
      {2.345, 5.55, 5.355},
      {3.468, 5.569, 5.346},
      {26.266, 5.949, 5.569},
      {31.801, 6.041, 5.593},
    };
    TechInspection.Row[] rows = new TechInspection.Row[race.length];
    for (int i = 0; i < race.length; i++) {
      rows[i] = row("p" + (i + 1), i + 1, 60, race[i][0], race[i][2], race[i][1]);
    }
    assertTrue(flags(on(), rows).isEmpty());
    assertEquals(
        Arrays.asList("p1", "p2", "p3"), sortedKeys(flags(on("min_field_size", 5), rows)));
  }

  @Test
  public void rule2ABestLapClearlyFasterInPercentOrSeconds() {
    TechInspection.Row[] rows = {
      row("a", 1, 30, 300, 9.7), row("b", 2, 30, 301, 9.5), row("c", 3, 30, 302, 9.75)
    };
    // 9.5 vs 9.7 is 2.06% and 0.2 s faster.
    TechFlag percent = flags(only("best_lap"), rows).get("b").get(0);
    assertEquals(TechFlag.PERCENT, percent.getUnit());
    assertEquals(2.06, percent.getValue(), 0.005);
    assertEquals(1, percent.getOther());
    assertEquals(9.5, percent.getLapTime(), EPS);
    assertTrue(flags(only("best_lap", "best_lap_margin", 2.5), rows).isEmpty());

    TechFlag seconds =
        flags(
                only("best_lap", "best_lap_margin_in_seconds", true, "best_lap_margin", 0.12),
                rows)
            .get("b")
            .get(0);
    assertEquals(TechFlag.SECONDS, seconds.getUnit());
    assertEquals(0.2, seconds.getValue(), EPS);
  }

  @Test
  public void rule2IgnoresABestLapThatCantBeReal() {
    // A missed detection: 2.6 s against a 6 s average (Stanwood GTMSP).
    assertTrue(
        flags(
                only("best_lap"),
                row("a", 1, 60, 0, 5.325, 5.487),
                row("b", 2, 60, 5, 5.382, 5.571),
                row("c", 3, 60, 31, 2.595, 6.017))
            .isEmpty());
    // 60% of the average is still taken as real.
    assertNotNull(
        flags(only("best_lap"), row("a", 1, 30, 300, 6.0), row("b", 2, 30, 301, 9.5)).get("a"));
  }

  @Test
  public void rule2JudgesAFalseLapByTheMedianSoUnevenLapsDontHideARealBest() {
    // Laps from 3 to 5 s: best laps at 73-77% of the median are real, and the fastest wins.
    Map<String, List<TechFlag>> flags =
        flags(
            only("best_lap"),
            row("a", 1, 79, 308.5, 3.06, 3.956, 3.951),
            row("b", 2, 77, 311.7, 2.9, 4.048, 3.955),
            row("c", 3, 76, 308.4, 3.041, 4.112, 4.15));
    assertEquals(Arrays.asList("b"), sortedKeys(flags));
    // Against a 6 s median, a 2.6 s lap is still a false one.
    assertTrue(
        flags(
                only("best_lap"),
                row("a", 1, 60, 0, 5.3, 5.5, 5.45),
                row("b", 2, 60, 5, 2.595, 6.017, 5.764))
            .isEmpty());
  }

  @Test
  public void rule3TheTopTwoClearOfTheFieldButCloseToEachOther() {
    Map<String, List<TechFlag>> flags =
        flags(
            only("top_group", "min_field_size", 2),
            row("a", 1, 50, 500),
            row("b", 2, 50, 503),
            row("c", 3, 50, 525),
            row("d", 4, 50, 526));
    assertEquals(Arrays.asList("a", "b"), sortedKeys(flags));
    TechFlag flag = flags.get("a").get(0);
    assertEquals(2, flag.getOther());
    assertEquals(4.4, flag.getValue(), EPS);
    assertEquals(2.2, flag.getLaps(), EPS);
  }

  @Test
  public void rule3TakesTheBiggestGroupUpToTheGroupSize() {
    TechInspection.Row[] rows = {
      row("a", 1, 50, 500), row("b", 2, 50, 525), row("c", 3, 50, 550), row("d", 4, 50, 575)
    };
    Map<String, List<TechFlag>> three = flags(only("top_group", "min_field_size", 2), rows);
    assertEquals(3, three.size());
    assertEquals(3, three.get("c").get(0).getOther());
    assertEquals(
        2, flags(only("top_group", "top_group_size", 2, "min_field_size", 2), rows).size());
  }

  @Test
  public void rule4ABigGapAmongTheTopPlacesInTheLocalAverageLap() {
    TechInspection.Row[] rows = {
      row("a", 1, 50, 500),
      row("b", 2, 50, 502),
      row("c", 3, 50, 535, 9.5, 8),
      row("d", 4, 50, 536, 9.5, 12),
      row("e", 5, 50, 700),
    };
    // b to c: 33 s over a local average lap of 9 s is 3.67 laps, 7.3% of the race.
    Map<String, List<TechFlag>> flags = flags(only("big_gap", "min_field_size", 2), rows);
    assertEquals(Arrays.asList("b"), sortedKeys(flags));
    assertEquals(7.33, flags.get("b").get(0).getValue(), 0.005);
    assertEquals(3, flags.get("b").get(0).getOther());
    // d is far ahead of e, but 4th isn't one of the top 3 places.
    assertNull(flags.get("d"));
    Map<String, List<TechFlag>> four =
        flags(only("big_gap", "min_field_size", 2, "top_group_size", 4), rows);
    assertEquals(5, four.get("d").get(0).getOther());
  }

  @Test
  public void listsTheRulesADriverTripsAndLeavesUnrankedRowsOut() {
    Map<String, List<TechFlag>> flags =
        flags(on(), row("a", 1, 33, 300, 9.0), row("b", 2, 30, 300, 9.5), row("x", 0, 0, 0, 0, 0));
    assertEquals(Arrays.asList(TechFlag.LAP_AHEAD, TechFlag.BEST_LAP), rules(flags.get("a")));
    assertFalse(flags.containsKey("x"));
  }

  @Test
  public void rule4DoesntRepeatAGapRule1AlreadyFlagged() {
    TechInspection.Row a = row("a", 1, 50, 500);
    TechInspection.Row b = row("b", 2, 50, 540);
    assertEquals(
        Arrays.asList(TechFlag.LAP_AHEAD), rules(flags(on("min_field_size", 2), a, b).get("a")));
    assertEquals(
        Arrays.asList(TechFlag.BIG_GAP),
        rules(flags(on("lap_ahead_enabled", false, "min_field_size", 2), a, b).get("a")));
  }

  private static RaceParticipant racer(String driverId, String objectId, int rank, double time) {
    RaceParticipant p =
        new RaceParticipant(new Driver(driverId, driverId, driverId, "1"), objectId);
    p.setRank(rank);
    p.setTotalLaps(50);
    p.setTotalTime(time);
    p.setAverageLapTime(10);
    p.setBestLapTime(9.5);
    return p;
  }

  @Test
  public void setsTheFlagsOnTheRacersAndOnTheirCopiesInTheHeats() {
    RaceParticipant alice = racer("d1", "p1", 1, 500);
    RaceParticipant bob = racer("d2", "p2", 2, 540);
    // A race loaded from history has its own copies of the racers in its heats.
    RaceParticipant aliceInHeat = racer("d1", "heat-copy", 1, 500);
    List<Heat> heats =
        Arrays.asList(
            new Heat(1, Arrays.asList(new DriverHeatData(aliceInHeat)), false));
    TechFlagOptions options = on("min_field_size", 2);

    TechInspection.calculate(
        Arrays.asList(alice, bob), heats, options, new RaceOver(), Collections.emptyMap());
    assertEquals(Arrays.asList(TechFlag.LAP_AHEAD), rules(alice.getTechFlags()));
    assertEquals(alice.getTechFlags(), aliceInHeat.getTechFlags());
    assertTrue(bob.getTechFlags().isEmpty());

    // The next heat starts: the flags are cleared until they may show again.
    TechInspection.calculate(
        Arrays.asList(alice, bob), heats, options, new Racing(), Collections.emptyMap());
    assertTrue(alice.getTechFlags().isEmpty());
    assertTrue(aliceInHeat.getTechFlags().isEmpty());
  }

  // Rule 5: faster than their own earlier races.

  /** A driver's row today: only the median lap matters here. */
  private static TechInspection.Row today(String driver, int rank, double median) {
    return new TechInspection.Row(driver, rank, 30, 300 + rank, 10, 9.5, median, driver);
  }

  private static Baseline base(String driver, double median) {
    return base(driver, median, 5);
  }

  private static Baseline base(String driver, double median, int races) {
    return new Baseline(driver, races, median, median - 0.2);
  }

  private static Map<String, Baseline> baselines(Baseline... list) {
    Map<String, Baseline> map = new HashMap<>();
    for (Baseline b : list) {
      map.put(b.getDriverId(), b);
    }
    return map;
  }

  private static Map<String, List<TechFlag>> pace(
      TechFlagOptions options, Map<String, Baseline> baselines, TechInspection.Row... rows) {
    return TechInspection.compute(Arrays.asList(rows), options, baselines);
  }

  @Test
  public void rule5FlagsADriverMuchFasterThanTheirUsualPace() {
    // Joe usually runs 6.8 s; today 6.2 s is 8.8% faster.
    Map<String, List<TechFlag>> flags =
        pace(
            only("pace_history"),
            baselines(base("joe", 6.8), base("ann", 6.45)),
            today("joe", 1, 6.2),
            today("ann", 2, 6.4));
    assertEquals(Arrays.asList("joe"), sortedKeys(flags));
    TechFlag flag = flags.get("joe").get(0);
    assertEquals(TechFlag.PACE_HISTORY, flag.getRule());
    assertEquals(8.82, flag.getValue(), 0.005);
    assertEquals(5, flag.getOther());
  }

  @Test
  public void rule5NeedsEnoughEarlierRacesAndTheRuleSwitchedOn() {
    TechInspection.Row joe = today("joe", 1, 6.2);
    TechInspection.Row ann = today("ann", 2, 6.4);
    assertTrue(pace(only("pace_history"), baselines(base("joe", 6.8, 2)), joe, ann).isEmpty());
    assertEquals(
        1,
        pace(
                only("pace_history", "pace_history_min_races", 2),
                baselines(base("joe", 6.8, 2)),
                joe,
                ann)
            .size());
    assertTrue(pace(only("big_gap"), baselines(base("joe", 6.8)), joe, ann).isEmpty());
    assertTrue(pace(only("pace_history"), null, joe, ann).isEmpty());
  }

  @Test
  public void rule5TakesOffTheFieldsUsualImprovement() {
    // Everyone is about 7% faster today (better grip); Joe 12%.
    Map<String, Baseline> usual =
        baselines(base("joe", 6.82), base("ann", 6.45), base("bob", 6.56), base("cat", 6.67));
    TechInspection.Row[] rows = {
      today("joe", 1, 6.0), today("ann", 2, 6.0), today("bob", 3, 6.1), today("cat", 4, 6.2)
    };
    // Joe: 12.0% minus the others' median 7.0% is 5.0%, under 8%.
    assertTrue(pace(only("pace_history"), usual, rows).isEmpty());
    Map<String, List<TechFlag>> strict =
        pace(only("pace_history", "pace_history_percent", 4.0), usual, rows);
    assertEquals(Arrays.asList("joe"), sortedKeys(strict));
    assertEquals(5.0, strict.get("joe").get(0).getValue(), 0.5);
  }

  @Test
  public void rule5LeavesTeamsAndDriversWithoutAMedianLapOut() {
    TechInspection.Row team = new TechInspection.Row("t1", 1, 30, 301, 10, 9.5, 5.0, null);
    assertTrue(
        pace(
                only("pace_history"),
                baselines(base("t1", 6.8), base("joe", 6.8)),
                team,
                today("joe", 2, 0))
            .isEmpty());
  }

  @Test
  public void flagsAreOnlySentOnceTheRaceIsOverOrAfterEachHeatIfAllowed() {
    TechFlagOptions options = on();
    assertTrue(TechInspection.isShown(options, new RaceOver()));
    assertFalse(TechInspection.isShown(options, new HeatOver()));
    assertFalse(TechInspection.isShown(options, new Racing()));
    TechFlagOptions afterEachHeat = on("show_after_each_heat", true);
    assertTrue(TechInspection.isShown(afterEachHeat, new HeatOver()));
    // During a heat the gaps jump around, so never while racing.
    assertFalse(TechInspection.isShown(afterEachHeat, new Racing()));
    assertFalse(TechInspection.isShown(new TechFlagOptions(), new RaceOver()));
    assertFalse(TechInspection.isShown(null, new RaceOver()));
  }
}
