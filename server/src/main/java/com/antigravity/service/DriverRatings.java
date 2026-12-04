package com.antigravity.service;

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
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.IdentityHashMap;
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
    private long afterTimestamp;
    private boolean includeHistory;
    private boolean anyDemoScope;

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

    /** Includes both real and demo races when rating an explicit set of season races. */
    public Options withAnyDemoScope(boolean v) {
      anyDemoScope = v;
      return this;
    }

    /** Excludes races whose timestamp is strictly before this epoch millis (ELO reset cutoff). */
    public Options withAfterTimestamp(long v) {
      afterTimestamp = Math.max(0L, v);
      return this;
    }

    public long getAfterTimestamp() {
      return afterTimestamp;
    }

    Options copy() {
      Options copy = new Options();
      copy.startRating = startRating;
      copy.kFactor = kFactor;
      copy.provisionalRaces = provisionalRaces;
      copy.provisionalMultiplier = provisionalMultiplier;
      copy.teams = teams;
      copy.groups = groups;
      copy.demo = demo;
      copy.seasonId = seasonId;
      copy.raceId = raceId;
      copy.kind = kind;
      copy.ids = ids != null ? new HashSet<>(ids) : null;
      copy.excludedNow = new HashMap<>(excludedNow);
      copy.activeSince = activeSince;
      copy.afterTimestamp = afterTimestamp;
      copy.includeHistory = includeHistory;
      copy.anyDemoScope = anyDemoScope;
      return copy;
    }

    private static String blankToNull(String v) {
      return v == null || v.trim().isEmpty() ? null : v.trim();
    }

    public double getStartRating() {
      return startRating;
    }

    public double getKFactor() {
      return kFactor;
    }

    public int getProvisionalRaces() {
      return provisionalRaces;
    }

    public double getProvisionalMultiplier() {
      return provisionalMultiplier;
    }

    public String getTeams() {
      return teams;
    }

    public String getGroups() {
      return groups;
    }

    public boolean isDemo() {
      return demo;
    }

    public String getRaceId() {
      return raceId;
    }

    public Map<String, Boolean> getExcludedNow() {
      return excludedNow;
    }

    public String getSeasonId() {
      return seasonId;
    }

    public String getKind() {
      return kind;
    }

    public Set<String> getIds() {
      return ids;
    }

    public long getActiveSince() {
      return activeSince;
    }

    public boolean isAnyDemoScope() {
      return anyDemoScope;
    }
  }

  /** A rating after one race. */
  public static final class Point {
    @JsonProperty("timestamp")
    private final long timestamp;

    @JsonProperty("race_id")
    private final String raceId;

    @JsonProperty("race_name")
    private final String raceName;

    @JsonProperty("rating")
    private final double rating;

    Point(long timestamp, String raceId, double rating) {
      this(timestamp, raceId, null, rating);
    }

    Point(long timestamp, String raceId, String raceName, double rating) {
      this.timestamp = timestamp;
      this.raceId = raceId;
      this.raceName = raceName;
      this.rating = rating;
    }

    public long getTimestamp() {
      return timestamp;
    }

    public String getRaceId() {
      return raceId;
    }

    public String getRaceName() {
      return raceName;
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

    List<Point> getPoints() {
      return points;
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

  /**
   * Computes Elo ratings using only the races present in {@code season}, matching each entry to its
   * full history record when available (so heat groups, team members, and ranking exclusions apply)
   * and falling back to the season race summary results when no history record is stored.
   */
  public static List<Rating> computeForSeason(
      Season season,
      List<RaceHistoryRecord> realHistory,
      List<RaceHistoryRecord> demoHistory,
      Options options) {
    if (season == null || season.getRaces() == null || season.getRaces().isEmpty()) {
      return Collections.emptyList();
    }
    List<RaceHistoryRecord> seasonRaces = resolveSeasonHistory(season, realHistory, demoHistory);
    if (seasonRaces.isEmpty()) {
      return Collections.emptyList();
    }
    Options eff = options != null ? options.copy() : new Options();
    eff.withAnyDemoScope(true).withSeason(null);
    return compute(seasonRaces, eff);
  }

  static List<RaceHistoryRecord> resolveSeasonHistory(
      Season season, List<RaceHistoryRecord> realHistory, List<RaceHistoryRecord> demoHistory) {
    List<RaceHistoryRecord> resolved = new ArrayList<>();
    Set<RaceHistoryRecord> seenRefs = Collections.newSetFromMap(new IdentityHashMap<>());
    for (SeasonRaceRecord sr : season.getRaces()) {
      if (sr == null) continue;
      List<RaceHistoryRecord> primary = sr.isDemo() ? demoHistory : realHistory;
      List<RaceHistoryRecord> secondary = sr.isDemo() ? realHistory : demoHistory;

      HistoryMatch match = findMatchingHistoryRecord(sr, primary, secondary);
      if (match != null) {
        if (match.record.isEventSummary()
            && match.record.getEventId() != null
            && !match.record.getEventId().isEmpty()) {
          List<RaceHistoryRecord> eventRaces =
              findEventRaces(match.record.getEventId(), match.sourceList);
          if (!eventRaces.isEmpty()) {
            for (RaceHistoryRecord er : eventRaces) {
              if (seenRefs.add(er)) resolved.add(er);
            }
          } else {
            RaceHistoryRecord synthetic = synthesizeRaceHistoryRecord(sr);
            if (synthetic != null) resolved.add(synthetic);
          }
        } else if (seenRefs.add(match.record)) {
          resolved.add(match.record);
        }
      } else {
        RaceHistoryRecord synthetic = synthesizeRaceHistoryRecord(sr);
        if (synthetic != null) resolved.add(synthetic);
      }
    }
    return resolved;
  }

  private static final class HistoryMatch {
    final RaceHistoryRecord record;
    final List<RaceHistoryRecord> sourceList;

    HistoryMatch(RaceHistoryRecord record, List<RaceHistoryRecord> sourceList) {
      this.record = record;
      this.sourceList = sourceList;
    }
  }

  private static HistoryMatch findMatchingHistoryRecord(
      SeasonRaceRecord sr, List<RaceHistoryRecord> primary, List<RaceHistoryRecord> secondary) {
    HistoryMatch m = searchHistoryList(sr, primary);
    return m != null ? m : searchHistoryList(sr, secondary);
  }

  private static HistoryMatch searchHistoryList(
      SeasonRaceRecord sr, List<RaceHistoryRecord> history) {
    if (history == null || history.isEmpty()) return null;
    String histId = sr.getHistoryRecordId();
    if (histId != null && !histId.isEmpty()) {
      for (RaceHistoryRecord rec : history) {
        if (rec != null && histId.equals(rec.getId())) {
          return new HistoryMatch(rec, history);
        }
      }
    }

    long targetTs = sr.getTimestamp();
    if (targetTs <= 0) return null;
    String srName = sr.getRaceName() != null ? sr.getRaceName().trim() : "";

    RaceHistoryRecord exactNameMatch = null;
    long exactNameDiff = Long.MAX_VALUE;
    RaceHistoryRecord bestNonSummary = null;
    long bestNonSummaryDiff = Long.MAX_VALUE;
    RaceHistoryRecord bestSummary = null;
    long bestSummaryDiff = Long.MAX_VALUE;

    for (RaceHistoryRecord rec : history) {
      if (rec == null) continue;
      long recTs = recordTimestamp(rec);
      if (recTs <= 0) continue;
      long diff = Math.abs(recTs - targetTs);
      if (diff >= 2000) continue;

      if (rec.isEventSummary()) {
        String evName = rec.getEventName() != null ? rec.getEventName().trim() : "";
        String mName =
            rec.getModel() != null && rec.getModel().getName() != null
                ? rec.getModel().getName().trim()
                : "";
        boolean nameMatches =
            !srName.isEmpty()
                && (srName.equalsIgnoreCase(evName) || srName.equalsIgnoreCase(mName));
        if (nameMatches && (exactNameMatch == null || diff < exactNameDiff)) {
          exactNameMatch = rec;
          exactNameDiff = diff;
        }
        if (bestSummary == null || diff < bestSummaryDiff) {
          bestSummary = rec;
          bestSummaryDiff = diff;
        }
      } else {
        String modelName =
            rec.getModel() != null && rec.getModel().getName() != null
                ? rec.getModel().getName().trim()
                : "";
        boolean nameMatches = !srName.isEmpty() && srName.equalsIgnoreCase(modelName);
        if (nameMatches && (exactNameMatch == null || diff < exactNameDiff)) {
          exactNameMatch = rec;
          exactNameDiff = diff;
        }
        if (bestNonSummary == null || diff < bestNonSummaryDiff) {
          bestNonSummary = rec;
          bestNonSummaryDiff = diff;
        }
      }
    }

    if (exactNameMatch != null) return new HistoryMatch(exactNameMatch, history);
    if (bestNonSummary != null) return new HistoryMatch(bestNonSummary, history);
    if (bestSummary != null) return new HistoryMatch(bestSummary, history);
    return null;
  }

  private static List<RaceHistoryRecord> findEventRaces(
      String eventId, List<RaceHistoryRecord> history) {
    List<RaceHistoryRecord> out = new ArrayList<>();
    if (history == null || eventId == null || eventId.isEmpty()) return out;
    for (RaceHistoryRecord rec : history) {
      if (rec != null && !rec.isEventSummary() && eventId.equals(rec.getEventId())) {
        out.add(rec);
      }
    }
    return out;
  }

  private static RaceHistoryRecord synthesizeRaceHistoryRecord(SeasonRaceRecord sr) {
    if (sr == null || sr.getDriverResults() == null || sr.getDriverResults().isEmpty()) {
      return null;
    }
    RaceHistoryRecord record = new RaceHistoryRecord();
    String id =
        sr.getHistoryRecordId() != null && !sr.getHistoryRecordId().isEmpty()
            ? sr.getHistoryRecordId()
            : sr.getRaceId();
    record.setId(id);
    record.setTimestamp(sr.getTimestamp());
    record.setDemo(sr.isDemo());
    List<RaceParticipant> participants = new ArrayList<>();
    for (SeasonDriverResult res : sr.getDriverResults()) {
      if (res == null
          || res.getDriverId() == null
          || res.getDriverId().isEmpty()
          || res.getOverallRank() <= 0) {
        continue;
      }
      String dId = res.getDriverId();
      if (dId.startsWith("t_")) {
        String teamId = dId.substring(2);
        if (teamId.isEmpty()) continue;
        Team team = new Team(res.getDriverName(), null, new ArrayList<>(), teamId, null);
        RaceParticipant p = new RaceParticipant(team);
        p.setRank(res.getOverallRank());
        participants.add(p);
      } else {
        Driver driver = new Driver(res.getDriverName(), "", dId, null);
        RaceParticipant p = new RaceParticipant(driver);
        p.setRank(res.getOverallRank());
        participants.add(p);
      }
    }
    if (participants.isEmpty()) {
      return null;
    }
    record.setDrivers(participants);
    return record;
  }

  private static long recordTimestamp(RaceHistoryRecord r) {
    if (r.getTimestamp() != null && r.getTimestamp() > 0) {
      return r.getTimestamp();
    }
    if (r.getStatistics() != null && r.getStatistics().getStartMillis() > 0) {
      return r.getStatistics().getStartMillis();
    }
    return 0L;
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
      if (!o.anyDemoScope && r.isDemo() != o.demo) continue;
      if (excluded(r, o)) continue;
      if (o.afterTimestamp > 0 && timeOf(r) < o.afterTimestamp) continue;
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
  static boolean excluded(RaceHistoryRecord r, Options o) {
    Race saved = r.getModel();
    String id = raceIdOf(r);
    Boolean now = id != null ? o.excludedNow.get(id) : null;
    if (now != null) return now;
    return saved != null && saved.isExcludeFromRankings();
  }

  /** The race a history record was run with: the saved race's entity id. */
  static String raceIdOf(RaceHistoryRecord r) {
    if (r.getOriginalEntityId() != null) return r.getOriginalEntityId();
    return r.getModel() != null ? r.getModel().getEntityId() : null;
  }

  /** The ranked entries of a race, without empty lanes and step-up places. */
  static List<Entry> entriesOf(RaceHistoryRecord record, Options o) {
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
    String raceName = raceNameOf(record, raceId);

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
        r.points.add(new Point(when, raceId, raceName, round1(r.rating)));
      }
    }
  }

  static String raceNameOf(RaceHistoryRecord record, String fallbackId) {
    if (record.getModel() != null
        && record.getModel().getName() != null
        && !record.getModel().getName().trim().isEmpty()) {
      return record.getModel().getName().trim();
    }
    if (record.getEventName() != null && !record.getEventName().trim().isEmpty()) {
      return record.getEventName().trim();
    }
    return fallbackId;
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

  static long timeOf(RaceHistoryRecord r) {
    return recordTimestamp(r);
  }

  static double round1(double v) {
    return Math.round(v * 10) / 10.0;
  }
}
