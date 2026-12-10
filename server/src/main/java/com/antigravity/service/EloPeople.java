package com.antigravity.service;

import com.antigravity.models.Driver;
import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedPerson;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.antigravity.models.EloSyncDecision;
import com.antigravity.util.GlobalIds;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/**
 * Who is who in a club's synced races (#1328). Drivers are matched by their global id, not by name:
 *
 * <ol>
 *   <li>The same id is the same driver (a driver that came back, or one imported by file).
 *   <li>A user's answer wins: "same" joins two drivers, "different" keeps them apart.
 *   <li>Different ids are never joined without an answer, not even with the same name and nickname:
 *       each PC gives its own drivers their own ids, so only a user can tell whether two of them
 *       are one person. A match of the name, the nickname or both makes a question; a director can
 *       also link a driver by pasting the other PC's id in the Driver Editor. Two drivers of one PC
 *       are never asked about: that PC has them apart on purpose.
 *   <li>Entries from older apps (no id) are matched by name and nickname, as before.
 * </ol>
 *
 * <p>A person is a group of driver ids. A person with a driver of this PC races as that driver;
 * otherwise as a club driver whose id comes from the person's smallest driver id, with the newest
 * name seen.
 */
public final class EloPeople {

  /** Where the races of this PC come from, when the app config isn't loaded (tests). */
  static final String THIS_PC = "this-pc";

  /** A driver id as the club knows it: its newest name and the PC it comes from. */
  static final class Known {
    final String uid;
    String name;
    String nickname;
    String origin;
    String homeTrack;
    long seen;
    Driver local;

    Known(String uid) {
      this.uid = uid;
    }

    String pairKey() {
      return SyncedPerson.canonicalKey(name, nickname);
    }
  }

  /** A "Same person?" question: two people whose name or nickname, but not both, match. */
  public static final class Question {
    private final Known a;
    private final Known b;
    private final String type;

    Question(Known a, Known b, String type) {
      this.a = a;
      this.b = b;
      this.type = type;
    }

    public String getUidA() {
      return a.uid;
    }

    public String getUidB() {
      return b.uid;
    }

    public String getType() {
      return type;
    }

    Known first() {
      return a;
    }

    Known second() {
      return b;
    }
  }

  /** Two drivers this club treats as one person, because someone answered that they are. */
  public static final class Link {
    private final Known a;
    private final Known b;

    Link(Known a, Known b) {
      this.a = EloPeople.first(a, b);
      this.b = EloPeople.second(a, b);
    }

    public String getUidA() {
      return a.uid;
    }

    public String getUidB() {
      return b.uid;
    }

    Known first() {
      return a;
    }

    Known second() {
      return b;
    }
  }

  private final String thisPc;
  private final List<Link> links = new ArrayList<>();
  private final Map<String, Known> byUid = new LinkedHashMap<>();
  private final Map<String, String> parent = new HashMap<>();
  private final Map<String, EloSyncDecision> decisions = new HashMap<>();
  private final Map<String, Driver> localByPair = new HashMap<>();

  private EloPeople(String thisPc) {
    this.thisPc = thisPc != null && !thisPc.isEmpty() ? thisPc : THIS_PC;
  }

  /**
   * @param localDrivers the drivers of this PC
   * @param races the club's races that came from other PCs
   * @param answers the users' answers; for a pair, the newest one counts
   * @param thisPc this PC's installation id, or null
   */
  public static EloPeople build(
      List<Driver> localDrivers,
      List<SyncedRace> races,
      List<EloSyncDecision> answers,
      String thisPc) {
    EloPeople people = new EloPeople(thisPc);
    people.addLocal(localDrivers);
    people.addRaces(races);
    people.addAnswers(answers);
    people.group();
    return people;
  }

  private void addLocal(List<Driver> localDrivers) {
    if (localDrivers == null) return;
    for (Driver d : localDrivers) {
      if (d == null || Driver.isEmpty(d)) continue;
      localByPair.putIfAbsent(
          SyncedPerson.canonicalKey(d.getName(), nick(d.getName(), d.getNickname())), d);
      if (!GlobalIds.isValid(d.getEntityId())) continue;
      Known k = known(d.getEntityId());
      k.local = d;
      k.name = safe(d.getName());
      k.nickname = nick(d.getName(), d.getNickname());
      k.origin = thisPc;
      k.seen = Long.MAX_VALUE;
    }
  }

  private void addRaces(List<SyncedRace> races) {
    if (races == null) return;
    for (SyncedRace race : races) {
      if (race == null || race.getEntries() == null) continue;
      String origin =
          GlobalIds.isValid(race.getInstallationId())
              ? norm(race.getInstallationId())
              : "track:" + safe(race.getSourceTrackId());
      for (SyncedEntry e : race.getEntries()) {
        if (e == null) continue;
        if ("team".equals(e.getKind())) {
          for (SyncedPerson m : e.getTeamMembers()) {
            if (m != null) see(m.getUid(), m.getName(), m.getNickname(), origin, race);
          }
        } else {
          see(e.getUid(), e.getName(), e.getNickname(), origin, race);
        }
      }
    }
  }

  private void see(String uid, String name, String nickname, String origin, SyncedRace race) {
    if (!GlobalIds.isValid(uid) || safe(name).isEmpty()) return;
    Known k = known(uid);
    if (k.local != null) return;
    if (k.origin == null || race.getTimestamp() >= k.seen) {
      k.name = safe(name);
      k.nickname = nick(name, nickname);
      k.seen = race.getTimestamp();
      k.homeTrack = safe(race.getSourceTrackName());
    }
    if (k.origin == null) k.origin = origin;
  }

  private void addAnswers(List<EloSyncDecision> answers) {
    if (answers == null) return;
    for (EloSyncDecision d : answers) {
      if (d == null) continue;
      String key = d.getEntityId();
      if (d.isNewerThan(decisions.get(key))) decisions.put(key, d);
    }
  }

  /** Joins drivers by the answers only: different ids are one person only when a user says so. */
  private void group() {
    for (EloSyncDecision d : decisions.values()) {
      if (d.isSame()
          && byUid.containsKey(d.getA())
          && byUid.containsKey(d.getB())
          && union(d.getA(), d.getB())) {
        links.add(new Link(byUid.get(d.getA()), byUid.get(d.getB())));
      }
    }
  }

  /**
   * Joins two groups, unless a member of one was said to be a different person from the other.
   * Returns true when it joined two groups that were apart.
   */
  private boolean union(String x, String y) {
    String rx = find(x);
    String ry = find(y);
    if (rx.equals(ry)) return false;
    List<String> gx = members(rx);
    List<String> gy = members(ry);
    for (String u : gx) {
      for (String v : gy) {
        EloSyncDecision d = decisions.get(EloSyncDecision.pairKey(u, v));
        if (d != null && !d.isSame()) return false;
      }
    }
    parent.put(rx.compareTo(ry) < 0 ? ry : rx, rx.compareTo(ry) < 0 ? rx : ry);
    return true;
  }

  private String find(String uid) {
    String p = parent.getOrDefault(uid, uid);
    if (p.equals(uid)) return uid;
    String root = find(p);
    parent.put(uid, root);
    return root;
  }

  private List<String> members(String root) {
    List<String> out = new ArrayList<>();
    for (String uid : byUid.keySet()) {
      if (find(uid).equals(root)) out.add(uid);
    }
    return out;
  }

  private boolean answered(String x, String y) {
    return decisions.containsKey(EloSyncDecision.pairKey(x, y));
  }

  // ------------------------------------------------------------------ resolving race entries

  /**
   * The driver a synced race entry races as: a driver of this PC when the person has one, else a
   * club driver for the person. An entry without an id is matched by name and nickname.
   */
  public Driver resolve(String uid, String name, String nickname) {
    String effectiveNick = nick(name, nickname);
    if (GlobalIds.isValid(uid) && byUid.containsKey(norm(uid))) {
      return driverOf(find(norm(uid)));
    }
    String pair = SyncedPerson.canonicalKey(name, effectiveNick);
    Driver local = localByPair.get(pair);
    if (local != null) return local;
    String only = onlyPersonWithPair(pair);
    if (only != null) return driverOf(only);
    return new Driver(safe(name), effectiveNick, "club-" + shortHash("driver|" + pair), null);
  }

  /** The one person with a driver of this name and nickname, or null when there's none or more. */
  private String onlyPersonWithPair(String pair) {
    Set<String> roots = new HashSet<>();
    for (Known k : byUid.values()) {
      if (k.name != null && k.pairKey().equals(pair)) roots.add(find(k.uid));
    }
    return roots.size() == 1 ? roots.iterator().next() : null;
  }

  private Driver driverOf(String root) {
    List<String> group = members(root);
    Driver local = null;
    Known newest = null;
    for (String uid : group) {
      Known k = byUid.get(uid);
      if (k.local != null
          && (local == null || k.local.getEntityId().compareTo(local.getEntityId()) < 0)) {
        local = k.local;
      }
      if (k.name != null && (newest == null || k.seen > newest.seen)) newest = k;
    }
    if (local != null) return local;
    String smallest = new TreeSet<>(group).first();
    String name = newest != null ? newest.name : "";
    String nickname = newest != null ? newest.nickname : "";
    Driver d = new Driver(name, nickname, "club-" + shortHash("person|" + smallest), null);
    return d;
  }

  /**
   * The person of a driver as it races here (#1328): a driver of this PC by its entity id, or a
   * club driver by the {@code club-} id {@link #resolve} gave it. The person is the smallest driver
   * id in the group, the same on every PC of the club, so it makes a stable key for the website.
   * Null for a driver without a global id (from an older app).
   */
  public String personOfDriverId(String driverEntityId) {
    List<String> uids = uidsOfDriverId(driverEntityId);
    return uids.isEmpty() ? null : uids.get(0);
  }

  /**
   * Every driver id of that driver's person, smallest first (#1328): the website finds a driver's
   * laps in the synced race files by these ids. Empty for a driver without a global id.
   */
  public List<String> uidsOfDriverId(String driverEntityId) {
    if (driverEntityId == null) return Collections.emptyList();
    Set<String> roots = new HashSet<>();
    for (String uid : byUid.keySet()) roots.add(find(uid));
    for (String root : roots) {
      List<String> group = new ArrayList<>(new TreeSet<>(members(root)));
      String smallest = group.get(0);
      if (driverEntityId.equals("club-" + shortHash("person|" + smallest))) return group;
      for (String uid : group) {
        Known k = byUid.get(uid);
        if (k.local != null && driverEntityId.equals(k.local.getEntityId())) return group;
      }
    }
    return Collections.emptyList();
  }

  /** The person id of a driver id: the smallest driver id in its group. Null for an unknown id. */
  public String personOf(String uid) {
    if (!GlobalIds.isValid(uid) || !byUid.containsKey(norm(uid))) return null;
    return new TreeSet<>(members(find(norm(uid)))).first();
  }

  // ---------------------------------------------------------------------------- questions

  /**
   * The open "Same person?" questions: two people with the same name, the same nickname or both,
   * who haven't been answered about. An exact match comes first, as {@code EXACT_MATCH}. Pairs
   * where both are drivers of the same PC aren't asked: that PC has them apart on purpose.
   */
  public List<Question> questions() {
    Map<String, List<Known>> groups = new LinkedHashMap<>();
    for (Known k : byUid.values()) {
      if (k.name != null) groups.computeIfAbsent(find(k.uid), x -> new ArrayList<>()).add(k);
    }
    List<List<Known>> people = new ArrayList<>(groups.values());
    List<Question> out = new ArrayList<>();
    for (int i = 0; i < people.size(); i++) {
      for (int j = i + 1; j < people.size(); j++) {
        Question q = ask(people.get(i), people.get(j));
        if (q != null) out.add(q);
      }
    }
    return out;
  }

  private Question ask(List<Known> p, List<Known> q) {
    if (sameSingleOrigin(p, q)) return null;
    for (Known x : p) {
      for (Known y : q) {
        if (answered(x.uid, y.uid)) return null;
      }
    }
    for (Known x : p) {
      for (Known y : q) {
        if (x.pairKey().equals(y.pairKey())) {
          return new Question(first(x, y), second(x, y), "EXACT_MATCH");
        }
      }
    }
    for (Known x : p) {
      for (Known y : q) {
        if (!x.name.isEmpty() && x.name.equalsIgnoreCase(y.name)) {
          return new Question(first(x, y), second(x, y), "NAME_COLLISION");
        }
        if (!x.nickname.isEmpty() && x.nickname.equalsIgnoreCase(y.nickname)) {
          return new Question(first(x, y), second(x, y), "NICKNAME_COLLISION");
        }
      }
    }
    return null;
  }

  /** A driver of this PC comes first, so the question reads "yours" against "theirs". */
  private static Known first(Known x, Known y) {
    return y.local != null && x.local == null ? y : x;
  }

  private static Known second(Known x, Known y) {
    return first(x, y) == x ? y : x;
  }

  private static boolean sameSingleOrigin(List<Known> p, List<Known> q) {
    Set<String> origins = new HashSet<>();
    for (Known k : p) origins.add(k.origin);
    for (Known k : q) origins.add(k.origin);
    return origins.size() == 1;
  }

  /**
   * Every link between two drivers of different people that made them one person, by an answer.
   * Unlinking one is a "different" answer.
   */
  public List<Link> links() {
    return Collections.unmodifiableList(links);
  }

  /** The links of the person a driver id belongs to, for that driver's page (#1328). */
  public List<Link> linksOf(String uid) {
    if (!GlobalIds.isValid(uid) || !byUid.containsKey(norm(uid))) return Collections.emptyList();
    String root = find(norm(uid));
    List<Link> out = new ArrayList<>();
    for (Link l : links) {
      if (find(l.a.uid).equals(root)) out.add(l);
    }
    return out;
  }

  /** What the club knows about a driver id (its newest name and PC), or null for an unknown id. */
  Known lookup(String uid) {
    if (!GlobalIds.isValid(uid)) return null;
    Known k = byUid.get(norm(uid));
    return k != null && k.name != null ? k : null;
  }

  /** The newest answer for every pair, for sharing with other PCs. */
  public List<EloSyncDecision> answers() {
    return Collections.unmodifiableList(new ArrayList<>(decisions.values()));
  }

  // ------------------------------------------------------------------------------ helpers

  private Known known(String uid) {
    return byUid.computeIfAbsent(norm(uid), Known::new);
  }

  private static String norm(String uid) {
    return safe(uid).toLowerCase(Locale.ROOT);
  }

  private static String nick(String name, String nickname) {
    String n = safe(nickname);
    return n.isEmpty() ? safe(name) : n;
  }

  private static String safe(String s) {
    return s == null ? "" : s.trim();
  }

  static String shortHash(String input) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
      StringBuilder hex = new StringBuilder();
      for (int i = 0; i < 12 && i < digest.length; i++) {
        hex.append(String.format("%02x", digest[i]));
      }
      return hex.toString();
    } catch (Exception e) {
      return Integer.toHexString(input.hashCode());
    }
  }
}
