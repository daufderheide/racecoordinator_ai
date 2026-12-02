package com.antigravity.service;

import com.antigravity.models.Driver;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Team;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * Elo ratings for drivers and teams (#1252), worked out from the saved races when they are asked
 * for, so corrected, deleted and imported races are always taken into account.
 *
 * <p>Every pair of entries in a race is a mini match: the one with the better final place wins it.
 * RC AI always breaks ties, so a draw (the same place) only happens in odd old data; it then counts
 * as half a win. The K factor is split over the opponents (K / (entries - 1)), so a race weighs the
 * same however many entries it has. All entries of a race are rated from the ratings they had
 * before that race.
 */
public final class DriverRatings {

  /** Team races: the team gets the rating, not its drivers (Dave's choice on #1252). */
  public static final String TEAMS_TEAM = "team";

  /** Team races: every team driver gets the team's result. */
  public static final String TEAMS_SHARE = "share";

  /** Team races: team entries are left out; the other entries in the race still count. */
  public static final String TEAMS_SKIP = "skip";

  /** Races with groups: each group counts as its own race (Dave's choice on #1252). */
  public static final String GROUPS_SEPARATE = "group";

  /** Races with groups: the overall final standings count, across all groups. */
  public static final String GROUPS_OVERALL = "overall";

  public static final String KIND_DRIVER = "driver";
  public static final String KIND_TEAM = "team";

  /** The choices for a ranking. Each has the default agreed on #1252. */
  public static final class Options {
    private double startRating = 1500;
    private double kFactor = 32;
    private int provisionalRaces = 5;
    private double provisionalMultiplier = 2;
    private String teams = TEAMS_TEAM;
    private String groups = GROUPS_SEPARATE;
    private boolean demo;
    private String seasonId;
    private String raceId;
    private String kind;
    private Set<String> ids;
    private Map<String, Boolean> excludedNow = new HashMap<>();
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

    /** {@link #TEAMS_TEAM} (default), {@link #TEAMS_SHARE} or {@link #TEAMS_SKIP}. */
    public Options withTeams(String v) {
      teams = TEAMS_SHARE.equals(v) || TEAMS_SKIP.equals(v) ? v : TEAMS_TEAM;
      return this;
    }

    /** {@link #GROUPS_SEPARATE} (default) or {@link #GROUPS_OVERALL}. */
    public Options withGroups(String v) {
      groups = GROUPS_OVERALL.equals(v) ? GROUPS_OVERALL : GROUPS_SEPARATE;
      return this;
    }

    /**
     * The demo ranking set: only demo races count. Otherwise only real races count, so the two
     * never mix.
     */
    public Options withDemo(boolean v) {
      demo = v;
      return this;
    }

    /** Only the races of this season; null or empty means all races. */
    public Options withSeason(String v) {
      seasonId = blankToNull(v);
      return this;
    }

    /**
     * Only the races run with this race (its entity id). Still open on #1252 whether "per race"
     * means this.
     */
    public Options withRace(String v) {
      raceId = blankToNull(v);
      return this;
    }

    /** Only drivers ({@link #KIND_DRIVER}) or only teams ({@link #KIND_TEAM}); null shows both. */
    public Options withKind(String v) {
      kind = KIND_DRIVER.equals(v) || KIND_TEAM.equals(v) ? v : null;
      return this;
    }

    /**
     * Only these drivers or teams (entity ids), for example the racers of the current race. They
     * keep their position in the whole ranking.
     */
    public Options withIds(Collection<String> v) {
      Set<String> set = new HashSet<>();
      if (v != null) {
        for (String id : v) {
          if (id != null && !id.trim().isEmpty()) set.add(id.trim());
        }
      }
      ids = set.isEmpty() ? null : set;
      return this;
    }

    /**
     * Hides drivers whose last race was before this time (millis); 0 shows everyone. Hidden drivers
     * still count for everyone else's rating.
     */
    public Options withActiveSince(long v) {
      activeSince = v;
      return this;
    }

    /**
     * Whether each race (entity id) is left out of the rankings as it is set now: "Use for driver
     * rankings" off, which is the default for practice races. This wins over the copy saved with a
     * race, so changing the option later also changes the races already run. Races not listed use
     * their saved copy.
     */
    public Options withExcludedNow(Map<String, Boolean> v) {
      excludedNow = v != null ? new HashMap<>(v) : new HashMap<>();
      return this;
    }

    /** Adds each rating after every race, for graphs. */
    public Options withHistory(boolean v) {
      includeHistory = v;
      return this;
    }

    private static String blankToNull(String v) {
      return v == null || v.trim().isEmpty() ? null : v.trim();
    }

    double getStartRating() {
      return startRating;
    }

    double getKFactor() {
      return kFactor;
    }

    int getProvisionalRaces() {
      return provisionalRaces;
    }

    double getProvisionalMultiplier() {
      return provisionalMultiplier;
    }

    String getTeams() {
      return teams;
    }

    String getGroups() {
      return groups;
    }

    boolean isDemo() {
      return demo;
    }

    String getRaceId() {
      return raceId;
    }

    Map<String, Boolean> getExcludedNow() {
      return excludedNow;
    }
  }

  /** A rating after one race. */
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

  /** One row of a ranking: a driver or a team. */
  public static final class Rating {
    @JsonProperty("position")
    private int position;

    @JsonProperty("kind")
    private final String kind;

    @JsonProperty("id")
    private final String id;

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

    Rating(String kind, String id, String name, double rating) {
      this.kind = kind;
      this.id = id;
      this.name = name;
      this.rating = rating;
    }

    public int getPosition() {
      return position;
    }

    public String getKind() {
      return kind;
    }

    public String getId() {
      return id;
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

  /** Who an entry's result goes to: a driver or a team. */
  static final class Rated {
    final String kind;
    final String id;
    final String name;

    Rated(String kind, String id, String name) {
      this.kind = kind;
      this.id = id;
      this.name = name;
    }

    String key() {
      return kind + ":" + id;
    }
  }

  /** One entry of a race: its final place, its group and who gets its result. */
  static final class Entry {
    final int rank;
    final int group;
    final List<Rated> rated;

    Entry(int rank, int group, List<Rated> rated) {
      this.rank = rank;
      this.group = group;
      this.rated = rated;
    }
  }

  private DriverRatings() {}

  /**
   * The ranking, best rating first. Drivers and teams share one ranking, because a team can race
   * against solo drivers; with a kind filter the places count within that kind. Event summaries,
   * practice races, races left out of the rankings and repeated imports don't count, and real and
   * demo races never mix.
   */
  public static List<Rating> compute(List<RaceHistoryRecord> history, Options options) {
    Options o = options != null ? options : new Options();
    Map<String, Rating> ratings = computeRaw(history, o);

    List<Rating> out = new ArrayList<>();
    for (Rating r : ratings.values()) {
      r.rating = round1(r.rating);
      r.lastChange = round1(r.lastChange);
      r.history = o.includeHistory ? r.points : null;
      out.add(r);
    }
    out.sort(
        Comparator.comparingDouble((Rating r) -> -r.rating)
            .thenComparing(r -> r.name, String.CASE_INSENSITIVE_ORDER));
    if (o.kind != null) out.removeIf(r -> !o.kind.equals(r.kind));
    for (int i = 0; i < out.size(); i++) {
      Rating prev = i > 0 ? out.get(i - 1) : null;
      Rating cur = out.get(i);
      cur.position = prev != null && prev.rating == cur.rating ? prev.position : i + 1;
    }

    // Filters only hide rows: everyone still counts for everyone else's rating.
    List<Rating> shown = new ArrayList<>();
    for (Rating r : out) {
      if (o.ids != null && !o.ids.contains(r.id)) continue;
      if (o.activeSince > 0 && r.lastRaced < o.activeSince) continue;
      shown.add(r);
    }
    return shown;
  }

  /** Computes unrounded ratings from the counted races in history. */
  static Map<String, Rating> computeRaw(List<RaceHistoryRecord> history, Options o) {
    Map<String, Rating> ratings = new LinkedHashMap<>();
    for (RaceHistoryRecord record : countedRaces(history, o)) {
      List<Entry> entries = entriesOf(record, o);
      int bestRank = Integer.MAX_VALUE;
      for (Entry e : entries) bestRank = Math.min(bestRank, e.rank);
      for (List<Entry> part : split(entries, o)) {
        rateRace(record, part, bestRank, ratings, o);
      }
    }
    return ratings;
  }

  /** The races that count, oldest first; a race imported more than once counts once. */
  static List<RaceHistoryRecord> countedRaces(List<RaceHistoryRecord> history, Options o) {
    List<RaceHistoryRecord> races = new ArrayList<>();
    if (history == null) return races;
    for (RaceHistoryRecord r : history) {
      if (r == null || r.isEventSummary() || r.getDrivers() == null) continue;
      if (r.isDemo() != o.demo) continue;
      if (excluded(r, o)) continue;
      if (o.seasonId != null && !o.seasonId.equals(r.getSeasonEntityId())) continue;
      if (o.raceId != null && !o.raceId.equals(raceIdOf(r))) continue;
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

  /** Races with "Use for driver rankings" off don't count; practice races start with it off. */
  private static boolean excluded(RaceHistoryRecord r, Options o) {
    Race saved = r.getModel();
    String id = raceIdOf(r);
    Boolean now = id != null ? o.excludedNow.get(id) : null;
    if (now != null) return now;
    return saved != null && saved.isExcludeFromRankings();
  }

  /** The race a history record was run with: the saved race's entity id. */
  private static String raceIdOf(RaceHistoryRecord r) {
    if (r.getOriginalEntityId() != null) return r.getOriginalEntityId();
    return r.getModel() != null ? r.getModel().getEntityId() : null;
  }

  /** The ranked entries of a race, without empty lanes and step-up places. */
  private static List<Entry> entriesOf(RaceHistoryRecord record, Options o) {
    Map<String, Integer> groups = groupsOf(record.getHeats());
    List<Entry> entries = new ArrayList<>();
    for (RaceParticipant p : record.getDrivers()) {
      if (p == null || p.isStepUpParticipant() || p.isEmptyParticipant() || p.getRank() <= 0) {
        continue;
      }
      List<Rated> rated = ratedForParticipant(p, o);
      if (!rated.isEmpty()) {
        entries.add(new Entry(p.getRank(), groups.getOrDefault(p.getStableId(), 0), rated));
      }
    }
    return entries;
  }

  /** Resolves the rated driver(s) or team for a race participant under the configured team mode. */
  static List<Rated> ratedForParticipant(RaceParticipant p, Options o) {
    List<Rated> rated = new ArrayList<>();
    if (p == null || p.isStepUpParticipant() || p.isEmptyParticipant()) {
      return rated;
    }
    if (p.isTeamParticipant()) {
      if (TEAMS_SKIP.equals(o.teams)) return rated;
      if (TEAMS_TEAM.equals(o.teams)) {
        Team t = p.getTeam();
        if (t != null && t.getEntityId() != null) {
          rated.add(new Rated(KIND_TEAM, t.getEntityId(), nameOrId(t.getName(), t.getEntityId())));
        }
      } else if (p.getTeamDrivers() != null) {
        for (Driver d : p.getTeamDrivers()) {
          if (isRated(d)) rated.add(driver(d));
        }
      }
    } else if (isRated(p.getDriver())) {
      rated.add(driver(p.getDriver()));
    }
    return rated;
  }

  /**
   * Each entry's group, from the saved heats. Empty when the race has no groups. Groups only move
   * entries between groups in the final standings, so the order within a group stays fair.
   */
  static Map<String, Integer> groupsOf(List<Heat> heats) {
    Map<String, Integer> groups = new HashMap<>();
    if (heats == null) return groups;
    for (Heat heat : heats) {
      if (heat == null || heat.getDrivers() == null) continue;
      for (DriverHeatData dhd : heat.getDrivers()) {
        if (dhd != null && dhd.getDriver() != null) {
          groups.putIfAbsent(dhd.getDriver().getStableId(), heat.getGroup());
        }
      }
    }
    return groups;
  }

  /** The entries rated against each other: the whole race, or each group on its own. */
  static Collection<List<Entry>> split(List<Entry> entries, Options o) {
    Map<Integer, List<Entry>> parts = new TreeMap<>();
    for (Entry e : entries) {
      int key = GROUPS_SEPARATE.equals(o.groups) ? e.group : 0;
      parts.computeIfAbsent(key, k -> new ArrayList<>()).add(e);
    }
    return parts.values();
  }

  private static void rateRace(
      RaceHistoryRecord record,
      List<Entry> entries,
      int bestRank,
      Map<String, Rating> ratings,
      Options o) {
    if (entries.size() < 2) return;
    long when = timeOf(record);
    String raceId = record.getId() != null ? record.getId() : String.valueOf(when);

    // An entry's rating before the race: the average of who it stands for.
    double[] before = new double[entries.size()];
    for (int i = 0; i < entries.size(); i++) {
      double sum = 0;
      for (Rated x : entries.get(i).rated) sum += ratingOf(ratings, x, o).rating;
      before[i] = sum / entries.get(i).rated.size();
    }

    double k = o.kFactor / (entries.size() - 1);
    for (int i = 0; i < entries.size(); i++) {
      double change = 0;
      for (int j = 0; j < entries.size(); j++) {
        if (i == j) continue;
        double score = score(entries.get(i).rank, entries.get(j).rank);
        change += k * (score - expected(before[i], before[j]));
      }
      for (Rated x : entries.get(i).rated) {
        Rating r = ratingOf(ratings, x, o);
        double multiplier = r.races < o.provisionalRaces ? o.provisionalMultiplier : 1;
        r.lastChange = change * multiplier;
        r.rating += r.lastChange;
        r.races++;
        if (entries.get(i).rank == bestRank) r.wins++;
        if (when >= r.lastRaced) {
          r.lastRaced = when;
          r.name = x.name; // the newest name wins
        }
        r.points.add(new Point(when, raceId, round1(r.rating)));
      }
    }
  }

  /** The chance that a player rated {@code a} beats one rated {@code b}. */
  static double expected(double a, double b) {
    return 1.0 / (1.0 + Math.pow(10, (b - a) / 400.0));
  }

  static double score(int rank, int otherRank) {
    if (rank == otherRank) return 0.5;
    return rank < otherRank ? 1.0 : 0.0;
  }

  static Rating ratingOf(Map<String, Rating> ratings, Rated x, Options o) {
    return ratings.computeIfAbsent(x.key(), key -> new Rating(x.kind, x.id, x.name, o.startRating));
  }

  private static Rated driver(Driver d) {
    return new Rated(KIND_DRIVER, d.getEntityId(), nameOrId(d.getDisplayName(), d.getEntityId()));
  }

  private static boolean isRated(Driver d) {
    return d != null
        && !Driver.isEmpty(d)
        && d.getEntityId() != null
        && !d.getEntityId().startsWith(Driver.STEP_UP_DRIVER_ID_PREFIX);
  }

  private static String nameOrId(String name, String id) {
    return name != null && !name.trim().isEmpty() ? name : id;
  }

  private static long timeOf(RaceHistoryRecord r) {
    return r.getTimestamp() != null ? r.getTimestamp() : 0L;
  }

  static double round1(double v) {
    return Math.round(v * 10) / 10.0;
  }
}
