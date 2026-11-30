package com.antigravity.race;

import com.antigravity.models.TechFlagOptions;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.IRaceState;
import com.antigravity.race.states.RaceOver;
import com.antigravity.service.PaceHistory;
import com.antigravity.service.PaceHistory.Baseline;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tech-inspection flags (#1262): racers whose results stand out enough that the club may want to
 * look at their car. Worked out on the server with the overall standings and sent with each
 * participant; the clients only show them.
 *
 * <p>Gaps are measured as a percentage of the race (the leader's laps), so a 40-lap and a 60-lap
 * race use the same settings.
 */
public final class TechInspection {

  /**
   * A best lap below this share of the racer's own median lap can't be real: a missed or double
   * detection cut the lap short (Jeremy's Stanwood races had a 2.6 s lap against a 5.8 s median).
   * The median, because crash laps pull the average up; real best laps stay well above 60%.
   */
  public static final double PLAUSIBLE_BEST_LAP_SHARE = 0.6;

  private TechInspection() {
    // Utility class
  }

  /** The numbers of one result row that the rules look at. */
  public static final class Row {
    final String key;
    final int rank;
    final double laps;
    final double totalTime;
    final double averageLapTime;
    final double bestLapTime;
    final double medianLapTime;
    /** A solo driver's id, to compare with their own earlier races; null for teams. */
    final String driverId;

    public Row(
        String key,
        int rank,
        double laps,
        double totalTime,
        double averageLapTime,
        double bestLapTime,
        double medianLapTime) {
      this(key, rank, laps, totalTime, averageLapTime, bestLapTime, medianLapTime, null);
    }

    public Row(
        String key,
        int rank,
        double laps,
        double totalTime,
        double averageLapTime,
        double bestLapTime,
        double medianLapTime,
        String driverId) {
      this.driverId = driverId;
      this.key = key;
      this.rank = rank;
      this.laps = laps;
      this.totalTime = totalTime;
      this.averageLapTime = averageLapTime;
      this.bestLapTime = bestLapTime;
      this.medianLapTime = medianLapTime;
    }
  }

  /**
   * Sets each participant's flags from the current standings. They're only sent once the race is
   * over, so nobody can ease off in the last heat to stay under a flag; if the race allows it, also
   * once a heat is over, until the next heat starts. During a heat the gaps jump around while
   * racers cross the line, so the flags always wait for a heat's final standings.
   */
  public static void calculate(Race race) {
    if (race == null) {
      return;
    }
    TechFlagOptions options =
        race.getRaceModel() != null ? race.getRaceModel().getTechFlagOptions() : null;
    boolean shown = isShown(options, race.getState());
    // Rule 5 needs the saved races; they're only read once the flags may show.
    Map<String, Baseline> baselines =
        shown && options.isPaceHistoryEnabled()
            ? PaceHistory.forRace(race)
            : Collections.emptyMap();
    calculate(race.getDrivers(), race.getHeats(), options, race.getState(), baselines);
  }

  static void calculate(
      List<RaceParticipant> drivers,
      List<Heat> heats,
      TechFlagOptions options,
      IRaceState state,
      Map<String, Baseline> baselines) {
    if (drivers == null) {
      return;
    }
    Map<String, List<TechFlag>> flags =
        isShown(options, state)
            ? compute(rowsOf(drivers), options, baselines)
            : Collections.emptyMap();
    for (RaceParticipant p : drivers) {
      apply(p, flags);
    }
    // A heat's racers can be copies of the standings' ones (a race loaded from history), so they
    // get the same flags; otherwise a heat sent later would clear them on the client.
    if (heats != null) {
      for (Heat heat : heats) {
        if (heat != null && heat.getDrivers() != null) {
          for (DriverHeatData dhd : heat.getDrivers()) {
            if (dhd != null) {
              apply(dhd.getDriver(), flags);
            }
          }
        }
      }
    }
  }

  private static void apply(RaceParticipant p, Map<String, List<TechFlag>> flags) {
    if (p == null) {
      return;
    }
    List<TechFlag> own = p.getStableId() != null ? flags.get(p.getStableId()) : null;
    p.setTechFlags(own != null ? own : Collections.emptyList());
  }

  /** Whether the flags may be sent in this race state. */
  public static boolean isShown(TechFlagOptions options, IRaceState state) {
    if (options == null || !options.isEnabled()) {
      return false;
    }
    return state instanceof RaceOver
        || (state instanceof HeatOver && options.isShowAfterEachHeat());
  }

  private static List<Row> rowsOf(List<RaceParticipant> drivers) {
    List<Row> rows = new ArrayList<>();
    for (RaceParticipant p : drivers) {
      if (p == null || p.getStableId() == null || p.isStepUp() || p.isEmptyParticipant()) {
        continue;
      }
      rows.add(
          new Row(
              p.getStableId(),
              p.getRank(),
              p.getTotalLaps(),
              p.getTotalTime(),
              p.getAverageLapTime(),
              p.getBestLapTime(),
              p.getMedianLapTime(),
              p.isTeamParticipant() || p.getDriver() == null
                  ? null
                  : p.getDriver().getEntityId()));
    }
    return rows;
  }

  /**
   * The flags of each row that trips at least one rule that's on, by row key, in rule order. The
   * rows don't need to be sorted; unranked rows are left out.
   */
  public static Map<String, List<TechFlag>> compute(List<Row> rows, TechFlagOptions options) {
    return compute(rows, options, Collections.emptyMap());
  }

  /** As above, with each solo driver's usual pace in earlier runs of the race for rule 5. */
  public static Map<String, List<TechFlag>> compute(
      List<Row> rows, TechFlagOptions options, Map<String, Baseline> baselines) {
    Map<String, List<TechFlag>> flags = new LinkedHashMap<>();
    if (options == null || !options.isEnabled() || rows == null) {
      return flags;
    }
    List<Row> sorted = new ArrayList<>();
    for (Row r : rows) {
      if (r != null && r.rank > 0) {
        sorted.add(r);
      }
    }
    if (sorted.size() < 2) {
      return flags;
    }
    sorted.sort(Comparator.comparingInt(r -> r.rank));
    double raceLaps = sorted.get(0).laps;
    double[] gaps = new double[sorted.size() - 1];
    for (int i = 0; i + 1 < sorted.size(); i++) {
      gaps[i] = gapInLaps(sorted.get(i), sorted.get(i + 1), sorted.get(i + 1).averageLapTime);
    }

    lapAhead(flags, sorted, gaps, raceLaps, options);
    bestLap(flags, sorted, options);
    // Rules 3 and 4 compare racers with the field; in a small field that's mostly driver skill.
    if (sorted.size() >= options.getMinFieldSize()) {
      int topPlaces = Math.min(options.getTopGroupSize(), sorted.size() - 1);
      topGroup(flags, sorted, gaps, raceLaps, topPlaces, options);
      bigGap(flags, sorted, raceLaps, topPlaces, options);
    }
    paceHistory(flags, sorted, options, baselines);
    return flags;
  }

  /**
   * Rule 5: a driver much faster than in their own earlier runs of the race, which can mean a new
   * car or motor. Their median lap is compared, so a crash lap doesn't count. When the whole field
   * is faster (a cleaned track, better grip), the others' usual improvement comes off first.
   */
  private static void paceHistory(
      Map<String, List<TechFlag>> flags,
      List<Row> sorted,
      TechFlagOptions options,
      Map<String, Baseline> baselines) {
    if (!options.isPaceHistoryEnabled() || baselines == null || baselines.isEmpty()) {
      return;
    }
    int minRaces = Math.max(1, options.getPaceHistoryMinRaces());
    List<Row> judged = new ArrayList<>();
    List<Double> gains = new ArrayList<>();
    List<Integer> races = new ArrayList<>();
    for (Row row : sorted) {
      Baseline base = row.driverId != null ? baselines.get(row.driverId) : null;
      if (base == null || base.getRaces() < minRaces || base.getMedianLapTime() <= 0) {
        continue;
      }
      if (row.medianLapTime <= 0) {
        continue;
      }
      judged.add(row);
      gains.add((base.getMedianLapTime() - row.medianLapTime) / base.getMedianLapTime() * 100);
      races.add(base.getRaces());
    }
    for (int i = 0; i < judged.size(); i++) {
      List<Double> others = new ArrayList<>(gains);
      others.remove(i);
      // With too few others to judge the field, nothing comes off.
      double field = others.size() >= 2 ? Math.max(0, median(others)) : 0;
      double value = gains.get(i) - field;
      if (value >= options.getPaceHistoryPercent()) {
        add(
            flags,
            judged.get(i).key,
            new TechFlag(TechFlag.PACE_HISTORY, value, TechFlag.PERCENT, 0, races.get(i), 0));
      }
    }
  }

  private static double median(List<Double> values) {
    List<Double> sorted = new ArrayList<>(values);
    Collections.sort(sorted);
    int n = sorted.size();
    return n % 2 == 1 ? sorted.get(n / 2) : (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2;
  }

  /**
   * Rule 1: the leader is clear of 2nd. Gaps further down the field are left to rule 4, so a
   * midfield gap doesn't flag on the lower lap-ahead threshold.
   */
  private static void lapAhead(
      Map<String, List<TechFlag>> flags,
      List<Row> sorted,
      double[] gaps,
      double raceLaps,
      TechFlagOptions options) {
    if (!options.isLapAheadEnabled() || options.getLapAheadPercent() <= 0) {
      return;
    }
    double pct = percentOfRace(gaps[0], raceLaps);
    if (pct >= options.getLapAheadPercent()) {
      add(
          flags,
          sorted.get(0).key,
          new TechFlag(
              TechFlag.LAP_AHEAD, pct, TechFlag.PERCENT, gaps[0], sorted.get(1).rank, 0));
    }
  }

  /** Rule 2: the best lap is clearly faster than anyone else's. */
  private static void bestLap(
      Map<String, List<TechFlag>> flags, List<Row> sorted, TechFlagOptions options) {
    if (!options.isBestLapEnabled() || options.getBestLapMargin() <= 0) {
      return;
    }
    // A best lap that can't be real (far under the racer's own median) is left out.
    List<Row> byBest = new ArrayList<>();
    for (Row r : sorted) {
      if (hasPlausibleBestLap(r)) {
        byBest.add(r);
      }
    }
    if (byBest.size() < 2) {
      return;
    }
    byBest.sort(Comparator.comparingDouble(r -> r.bestLapTime));
    double best = byBest.get(0).bestLapTime;
    double next = byBest.get(1).bestLapTime;
    boolean seconds = options.isBestLapMarginInSeconds();
    double value = seconds ? next - best : (next - best) / next * 100;
    if (value >= options.getBestLapMargin()) {
      add(
          flags,
          byBest.get(0).key,
          new TechFlag(
              TechFlag.BEST_LAP,
              value,
              seconds ? TechFlag.SECONDS : TechFlag.PERCENT,
              0,
              byBest.get(1).rank,
              best));
    }
  }

  /** Rule 3: the top 2 (up to the group size) are clear of the rest; the biggest such group. */
  private static void topGroup(
      Map<String, List<TechFlag>> flags,
      List<Row> sorted,
      double[] gaps,
      double raceLaps,
      int topPlaces,
      TechFlagOptions options) {
    if (!options.isTopGroupEnabled() || options.getTopGroupPercent() <= 0) {
      return;
    }
    for (int size = topPlaces; size >= 2; size--) {
      double gap = gaps[size - 1];
      double pct = percentOfRace(gap, raceLaps);
      if (pct >= options.getTopGroupPercent()) {
        for (int i = 0; i < size; i++) {
          add(
              flags,
              sorted.get(i).key,
              new TechFlag(TechFlag.TOP_GROUP, pct, TechFlag.PERCENT, gap, size, 0));
        }
        return;
      }
    }
  }

  /**
   * Rule 4: a big gap within the top places, measured in the average lap of the two drivers around
   * it. Further down, a fast car ahead of a slow one is no reason to inspect it. A gap rule 1
   * already flagged isn't listed twice.
   */
  private static void bigGap(
      Map<String, List<TechFlag>> flags,
      List<Row> sorted,
      double raceLaps,
      int topPlaces,
      TechFlagOptions options) {
    if (!options.isBigGapEnabled() || options.getBigGapPercent() <= 0) {
      return;
    }
    for (int i = 0; i < topPlaces; i++) {
      Row a = sorted.get(i);
      Row b = sorted.get(i + 1);
      if (hasRule(flags, a.key, TechFlag.LAP_AHEAD)) {
        continue;
      }
      double gap = gapInLaps(a, b, (a.averageLapTime + b.averageLapTime) / 2);
      double pct = percentOfRace(gap, raceLaps);
      if (pct >= options.getBigGapPercent()) {
        add(flags, a.key, new TechFlag(TechFlag.BIG_GAP, pct, TechFlag.PERCENT, gap, b.rank, 0));
      }
    }
  }

  /**
   * The gap between two drivers in laps of the driver behind. With fewer laps the lap difference
   * counts; on the same lap the time difference, divided by the given lap time.
   */
  static double gapInLaps(Row ahead, Row behind, double lapTime) {
    if (!isTimed(ahead) || !isTimed(behind) || lapTime <= 0) {
      return 0;
    }
    double lapDiff = ahead.laps - behind.laps;
    if (lapDiff > 0) {
      return lapDiff;
    }
    if (lapDiff < 0) {
      return 0;
    }
    return Math.max(0, (behind.totalTime - ahead.totalTime) / lapTime);
  }

  private static boolean isTimed(Row row) {
    return row.laps > 0 && row.averageLapTime > 0;
  }

  private static boolean hasPlausibleBestLap(Row row) {
    double typical = row.medianLapTime > 0 ? row.medianLapTime : row.averageLapTime;
    return row.bestLapTime > 0
        && (typical <= 0 || row.bestLapTime >= typical * PLAUSIBLE_BEST_LAP_SHARE);
  }

  /** A gap in laps as a percentage of the race, the leader's lap count. */
  private static double percentOfRace(double gapLaps, double raceLaps) {
    return raceLaps > 0 ? gapLaps / raceLaps * 100 : 0;
  }

  private static boolean hasRule(Map<String, List<TechFlag>> flags, String key, String rule) {
    List<TechFlag> list = flags.get(key);
    return list != null && list.stream().anyMatch(f -> rule.equals(f.getRule()));
  }

  private static void add(Map<String, List<TechFlag>> flags, String key, TechFlag flag) {
    flags.computeIfAbsent(key, k -> new ArrayList<>()).add(flag);
  }
}
