package com.antigravity.service;

import com.antigravity.models.Driver;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Each driver's usual pace in earlier runs of a race (#1262): the tech flags compare it with today
 * to spot a sudden big improvement, which can mean a new car or motor worth a look.
 *
 * <p>Only solo drivers count; a team's pace depends on who drove. The median lap is used, because
 * crash laps pull the average up.
 */
public final class PaceHistory {

  /** The most recent earlier races per driver that make up the baseline. */
  public static final int MAX_RACES = 10;

  /** A driver's baseline: the median of their median and best laps over the earlier races. */
  public static final class Baseline {
    @JsonProperty("driver_id")
    private final String driverId;

    @JsonProperty("races")
    private final int races;

    @JsonProperty("median_lap_time")
    private final double medianLapTime;

    @JsonProperty("best_lap_time")
    private final double bestLapTime;

    public Baseline(String driverId, int races, double medianLapTime, double bestLapTime) {
      this.driverId = driverId;
      this.races = races;
      this.medianLapTime = medianLapTime;
      this.bestLapTime = bestLapTime;
    }

    public String getDriverId() {
      return driverId;
    }

    public int getRaces() {
      return races;
    }

    public double getMedianLapTime() {
      return medianLapTime;
    }

    public double getBestLapTime() {
      return bestLapTime;
    }
  }

  private static final Logger logger = LoggerFactory.getLogger(PaceHistory.class);

  /** The last race run's baselines: the saved races don't change during a run. */
  private static String cachedKey;

  private static Map<String, Baseline> cached = Collections.emptyMap();

  private PaceHistory() {}

  /**
   * The baselines of a race run's drivers by driver id, from the saved races. The run's own saved
   * record (when it's reviewed from history) and races after its start don't count. Worked out once
   * per run.
   */
  public static synchronized Map<String, Baseline> forRace(Race race) {
    if (race == null || race.getRaceModel() == null || race.getDatabaseContext() == null) {
      return Collections.emptyMap();
    }
    long started = race.getStatistics() != null ? race.getStatistics().getStartMillis() : 0;
    String raceId = race.getRaceModel().getEntityId();
    String key =
        raceId + ":" + race.getHistoryRecordId() + ":" + started + ":" + race.isDemoMode();
    if (key.equals(cachedKey)) {
      return cached;
    }
    Map<String, Baseline> byDriver = new LinkedHashMap<>();
    try {
      List<RaceHistoryRecord> history =
          DatabaseService.getInstance()
              .getRaceHistory(race.getDatabaseContext(), race.isDemoMode());
      long before = started > 0 ? started : System.currentTimeMillis();
      for (Baseline b : compute(history, raceId, race.getHistoryRecordId(), before)) {
        byDriver.put(b.getDriverId(), b);
      }
    } catch (Exception e) {
      logger.error("Failed to work out pace baselines", e);
      return Collections.emptyMap();
    }
    cachedKey = key;
    cached = byDriver;
    return byDriver;
  }

  /**
   * The baselines for every driver with earlier runs of a race.
   *
   * @param history the saved races (one demo or real set)
   * @param raceId the race configuration the runs must share
   * @param excludeRecordId the saved record of the race being judged, left out; may be null
   * @param before only races that started before this time count (0 for no limit)
   */
  public static List<Baseline> compute(
      List<RaceHistoryRecord> history, String raceId, String excludeRecordId, long before) {
    List<RaceHistoryRecord> races = earlierRuns(history, raceId, excludeRecordId, before);
    Map<String, List<double[]>> byDriver = new LinkedHashMap<>();
    for (RaceHistoryRecord r : races) {
      for (RaceParticipant p : r.getDrivers()) {
        String id = soloDriverId(p);
        if (id == null || p.getMedianLapTime() <= 0) continue;
        List<double[]> laps = byDriver.computeIfAbsent(id, k -> new ArrayList<>());
        if (laps.size() < MAX_RACES) {
          laps.add(new double[] {p.getMedianLapTime(), p.getBestLapTime()});
        }
      }
    }
    List<Baseline> out = new ArrayList<>();
    for (Map.Entry<String, List<double[]>> e : byDriver.entrySet()) {
      List<Double> medians = new ArrayList<>();
      List<Double> bests = new ArrayList<>();
      for (double[] l : e.getValue()) {
        medians.add(l[0]);
        if (l[1] > 0) bests.add(l[1]);
      }
      out.add(new Baseline(e.getKey(), medians.size(), median(medians), median(bests)));
    }
    return out;
  }

  /** Earlier runs of the race, newest first, with repeated imports counted once. */
  static List<RaceHistoryRecord> earlierRuns(
      List<RaceHistoryRecord> history, String raceId, String excludeRecordId, long before) {
    List<RaceHistoryRecord> races = new ArrayList<>();
    if (history == null || raceId == null) return races;
    for (RaceHistoryRecord r : history) {
      if (r == null || r.isEventSummary() || r.getDrivers() == null) continue;
      if (!raceId.equals(raceIdOf(r))) continue;
      if (excludeRecordId != null && excludeRecordId.equals(r.getId())) continue;
      long time = r.getTimestamp() != null ? r.getTimestamp() : 0;
      if (before > 0 && time >= before) continue;
      races.add(r);
    }
    races.sort(
        Comparator.comparingLong(
                (RaceHistoryRecord r) -> r.getTimestamp() != null ? r.getTimestamp() : 0)
            .reversed());
    Set<String> seen = new HashSet<>();
    List<RaceHistoryRecord> unique = new ArrayList<>();
    for (RaceHistoryRecord r : races) {
      String fingerprint = r.getPackageFingerprint();
      if (fingerprint != null && !fingerprint.isEmpty() && !seen.add(fingerprint)) continue;
      unique.add(r);
    }
    return unique;
  }

  private static String raceIdOf(RaceHistoryRecord r) {
    if (r.getOriginalEntityId() != null) return r.getOriginalEntityId();
    return r.getModel() != null ? r.getModel().getEntityId() : null;
  }

  /** The driver's id for a solo entry that finished; null for teams, step-up and empty slots. */
  private static String soloDriverId(RaceParticipant p) {
    if (p == null || p.isTeamParticipant() || p.isEmptyParticipant() || p.getRank() <= 0) {
      return null;
    }
    Driver d = p.getDriver();
    if (d == null || d.getEntityId() == null) return null;
    if (d.getEntityId().startsWith(Driver.STEP_UP_DRIVER_ID_PREFIX)) return null;
    return d.getEntityId();
  }

  static double median(List<Double> values) {
    if (values.isEmpty()) return 0;
    List<Double> sorted = new ArrayList<>(values);
    Collections.sort(sorted);
    int n = sorted.size();
    return n % 2 == 1 ? sorted.get(n / 2) : (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2;
  }
}
