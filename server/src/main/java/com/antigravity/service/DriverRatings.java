package com.antigravity.service;

import com.antigravity.models.Driver;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.race.RaceParticipant;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Elo driver ratings (#1252), worked out from the saved races when they are asked for, so
 * corrected, deleted and imported races are always taken into account.
 *
 * <p>Every pair of entries in a race is a mini match: the one with the better final place wins it,
 * the same place is a draw. The K factor is split over the opponents (K / (entries - 1)), so a race
 * weighs the same however many entries it has. All entries of a race are rated from the ratings
 * they had before that race.
 */
public final class DriverRatings {

  /** Team races: every team driver gets the team's result. */
  public static final String TEAMS_SHARE = "share";

  /** Team races: team entries are left out; the other entries in the race still count. */
  public static final String TEAMS_SKIP = "skip";

  /** The choices that are open (#1252). Each has the default from the proposal. */
  public static final class Options {
    private double startRating = 1500;
    private double kFactor = 32;
    private int provisionalRaces = 5;
    private double provisionalMultiplier = 2;
    private String teams = TEAMS_SHARE;
    private String seasonId;
    private long activeSince;
    private boolean includeHistory;

    public Options withStartRating(double v) {
      startRating = v;
      return this;
    }

    public Options withKFactor(double v) {
      kFactor = v;
      return this;
    }

    /**
     * A driver's first {@code races} races count {@code multiplier} times. 0 races turns it off.
     */
    public Options withProvisional(int races, double multiplier) {
      provisionalRaces = Math.max(0, races);
      provisionalMultiplier = multiplier;
      return this;
    }

    public Options withTeams(String v) {
      teams = TEAMS_SKIP.equals(v) ? TEAMS_SKIP : TEAMS_SHARE;
      return this;
    }

    /** Only the races of this season; null or empty means all races. */
    public Options withSeason(String v) {
      seasonId = v == null || v.trim().isEmpty() ? null : v.trim();
      return this;
    }

    /** Leaves out drivers whose last race was before this time (millis); 0 shows everyone. */
    public Options withActiveSince(long v) {
      activeSince = v;
      return this;
    }

    /** Adds each driver's rating after every race, for graphs. */
    public Options withHistory(boolean v) {
      includeHistory = v;
      return this;
    }
  }

  /** A driver's rating after one race. */
  public static final class Point {
    @JsonProperty("timestamp")
    private final long timestamp;

    @JsonProperty("race_id")
    private final String raceId;

    @JsonProperty("rating")
    private final double rating;

    Point(long timestamp, String raceId, double rating) {
      this.timestamp = timestamp;
      this.raceId = raceId;
      this.rating = rating;
    }

    public long getTimestamp() {
      return timestamp;
    }

    public String getRaceId() {
      return raceId;
    }

    public double getRating() {
      return rating;
    }
  }

  /** One row of the ranking. */
  public static final class Rating {
    @JsonProperty("position")
    private int position;

    @JsonProperty("driver_id")
    private final String driverId;

    @JsonProperty("name")
    private String name;

    @JsonProperty("rating")
    private double rating;

    @JsonProperty("races")
    private int races;

    @JsonProperty("wins")
    private int wins;

    @JsonProperty("last_change")
    private double lastChange;

    @JsonProperty("last_raced")
    private long lastRaced;

    @JsonProperty("history")
    private List<Point> history;

    private final transient List<Point> points = new ArrayList<>();

    Rating(String driverId, String name, double rating) {
      this.driverId = driverId;
      this.name = name;
      this.rating = rating;
    }

    public int getPosition() {
      return position;
    }

    public String getDriverId() {
      return driverId;
    }

    public String getName() {
      return name;
    }

    public double getRating() {
      return rating;
    }

    public int getRaces() {
      return races;
    }

    public int getWins() {
      return wins;
    }

    public double getLastChange() {
      return lastChange;
    }

    public long getLastRaced() {
      return lastRaced;
    }

    public List<Point> getHistory() {
      return history;
    }
  }

  /** One entry of a race: its final place and the drivers it stands for. */
  private static final class Entry {
    private final int rank;
    private final List<Driver> drivers;

    Entry(int rank, List<Driver> drivers) {
      this.rank = rank;
      this.drivers = drivers;
    }
  }

  private DriverRatings() {}

  /**
   * The ranking, best rating first. Demo races, event summaries and repeated imports don't count.
   */
  public static List<Rating> compute(List<RaceHistoryRecord> history, Options options) {
    Options o = options != null ? options : new Options();
    Map<String, Rating> ratings = new LinkedHashMap<>();
    for (RaceHistoryRecord record : countedRaces(history, o)) {
      rateRace(record, entriesOf(record, o), ratings, o);
    }

    List<Rating> out = new ArrayList<>();
    for (Rating r : ratings.values()) {
      if (o.activeSince > 0 && r.lastRaced < o.activeSince) continue;
      r.rating = round1(r.rating);
      r.lastChange = round1(r.lastChange);
      r.history = o.includeHistory ? r.points : null;
      out.add(r);
    }
    out.sort(
        Comparator.comparingDouble((Rating r) -> -r.rating)
            .thenComparing(r -> r.name, String.CASE_INSENSITIVE_ORDER));
    for (int i = 0; i < out.size(); i++) {
      boolean tie = i > 0 && out.get(i - 1).rating == out.get(i).rating;
      out.get(i).position = tie ? out.get(i - 1).position : i + 1;
    }
    return out;
  }

  /** The races that count, oldest first; a race imported more than once counts once. */
  static List<RaceHistoryRecord> countedRaces(List<RaceHistoryRecord> history, Options o) {
    List<RaceHistoryRecord> races = new ArrayList<>();
    if (history == null) return races;
    for (RaceHistoryRecord r : history) {
      if (r == null || r.isDemo() || r.isEventSummary() || r.getDrivers() == null) continue;
      if (o.seasonId != null && !o.seasonId.equals(r.getSeasonEntityId())) continue;
      races.add(r);
    }
    races.sort(Comparator.comparingLong(DriverRatings::timeOf));
    Set<String> seen = new HashSet<>();
    List<RaceHistoryRecord> unique = new ArrayList<>();
    for (RaceHistoryRecord r : races) {
      String fingerprint = r.getPackageFingerprint();
      if (fingerprint != null && !fingerprint.isEmpty() && !seen.add(fingerprint)) continue;
      unique.add(r);
    }
    return unique;
  }

  /** The ranked entries of a race, without empty lanes and step-up places. */
  private static List<Entry> entriesOf(RaceHistoryRecord record, Options o) {
    List<Entry> entries = new ArrayList<>();
    for (RaceParticipant p : record.getDrivers()) {
      if (p == null || p.isStepUpParticipant() || p.isEmptyParticipant() || p.getRank() <= 0) {
        continue;
      }
      List<Driver> drivers = new ArrayList<>();
      if (p.isTeamParticipant()) {
        if (TEAMS_SKIP.equals(o.teams) || p.getTeamDrivers() == null) continue;
        for (Driver d : p.getTeamDrivers()) {
          if (isRated(d)) drivers.add(d);
        }
      } else if (isRated(p.getDriver())) {
        drivers.add(p.getDriver());
      }
      if (!drivers.isEmpty()) entries.add(new Entry(p.getRank(), drivers));
    }
    return entries;
  }

  private static void rateRace(
      RaceHistoryRecord record, List<Entry> entries, Map<String, Rating> ratings, Options o) {
    if (entries.size() < 2) return;
    long when = timeOf(record);
    String raceId = record.getId() != null ? record.getId() : String.valueOf(when);

    // An entry's rating before the race: the average of its drivers.
    double[] before = new double[entries.size()];
    for (int i = 0; i < entries.size(); i++) {
      double sum = 0;
      for (Driver d : entries.get(i).drivers) sum += ratingOf(ratings, d, o).rating;
      before[i] = sum / entries.get(i).drivers.size();
    }

    double k = o.kFactor / (entries.size() - 1);
    int bestRank = Integer.MAX_VALUE;
    for (Entry e : entries) bestRank = Math.min(bestRank, e.rank);

    for (int i = 0; i < entries.size(); i++) {
      double change = 0;
      for (int j = 0; j < entries.size(); j++) {
        if (i == j) continue;
        double score = score(entries.get(i).rank, entries.get(j).rank);
        change += k * (score - expected(before[i], before[j]));
      }
      for (Driver d : entries.get(i).drivers) {
        Rating r = ratingOf(ratings, d, o);
        double multiplier = r.races < o.provisionalRaces ? o.provisionalMultiplier : 1;
        r.lastChange = change * multiplier;
        r.rating += r.lastChange;
        r.races++;
        if (entries.get(i).rank == bestRank) r.wins++;
        if (when >= r.lastRaced) {
          r.lastRaced = when;
          r.name = nameOf(d, r.name); // the newest name wins
        }
        r.points.add(new Point(when, raceId, round1(r.rating)));
      }
    }
  }

  /** The chance that a player rated {@code a} beats one rated {@code b}. */
  static double expected(double a, double b) {
    return 1.0 / (1.0 + Math.pow(10, (b - a) / 400.0));
  }

  private static double score(int rank, int otherRank) {
    if (rank == otherRank) return 0.5;
    return rank < otherRank ? 1.0 : 0.0;
  }

  private static Rating ratingOf(Map<String, Rating> ratings, Driver d, Options o) {
    return ratings.computeIfAbsent(
        d.getEntityId(), id -> new Rating(id, nameOf(d, id), o.startRating));
  }

  private static boolean isRated(Driver d) {
    return d != null
        && !Driver.isEmpty(d)
        && d.getEntityId() != null
        && !d.getEntityId().startsWith(Driver.STEP_UP_DRIVER_ID_PREFIX);
  }

  private static String nameOf(Driver d, String fallback) {
    String name = d.getDisplayName();
    return name != null && !name.trim().isEmpty() ? name : fallback;
  }

  private static long timeOf(RaceHistoryRecord r) {
    return r.getTimestamp() != null ? r.getTimestamp() : 0L;
  }

  private static double round1(double v) {
    return Math.round(v * 10) / 10.0;
  }
}
