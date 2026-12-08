package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.EloCommunitySnapshot;
import com.antigravity.models.EloSettings;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.service.DriverRatingsAudit.AuditPoint;
import com.antigravity.service.DriverRatingsAudit.DriverAuditRow;
import com.antigravity.service.DriverRatingsAudit.ExplorerResponse;
import com.antigravity.service.DriverRatingsAudit.RaceLedger;
import com.antigravity.service.DriverRatingsAudit.RaceLedgerEntry;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * The overall ELO ranking exactly as the ELO Explorer shows it (#1252), turned into the snapshot
 * the community rankings website displays. Drivers are sent by their display name (nickname) under
 * a key that doesn't reveal the local driver id.
 */
public final class EloCommunityRatings {
  /** How many of the latest counted races the website lists. */
  static final int RECENT_RACES = 12;

  private EloCommunityRatings() {}

  /** The ELO Explorer's overall ranking of the real (non-demo) races, with the saved settings. */
  public static ExplorerResponse computeOverall(DatabaseContext ctx) {
    EloSettings saved = DatabaseService.getInstance().getEloSettings(ctx);
    DriverRatings.Options options =
        (saved != null ? saved.toOptions() : new DriverRatings.Options()).withDemo(false);
    List<RaceHistoryRecord> history = DatabaseService.getInstance().getRaceHistory(ctx, false);
    if (history == null) {
      history = new ArrayList<>();
    }
    for (RaceHistoryRecord rec : history) {
      if (rec != null) rec.setDemo(false);
    }
    history = EloSyncService.getInstance().mergeLocalAndSyncedHistory(ctx, history);
    Map<String, Boolean> excluded = excludedNow(ctx, history);
    options.withExcludedNow(excluded);
    options.withAfterTimestamp(saved != null ? saved.getOverallResetAt() : 0L);
    EloSettings effective =
        (saved != null ? saved : EloSettings.defaults())
            .withRuleSettings(
                options.getKFactor(),
                options.getStartRating(),
                options.getProvisionalRaces(),
                options.getProvisionalMultiplier(),
                options.getTeams(),
                options.getGroups());
    return DriverRatingsAudit.computeExplorer(
        "overall",
        history,
        options,
        effective,
        excluded.keySet(),
        DriverRatingsAudit.summarizeRaceScopes(
            history, Collections.emptyList(), excluded, saved, false),
        Collections.emptyList());
  }

  /** Whether each race is left out of the rankings as it is set now, as the ELO Explorer does. */
  static Map<String, Boolean> excludedNow(DatabaseContext ctx, List<RaceHistoryRecord> history) {
    Map<String, Boolean> out = new HashMap<>();
    for (RaceHistoryRecord rec : history) {
      if (rec == null) continue;
      String id =
          rec.getOriginalEntityId() != null
              ? rec.getOriginalEntityId()
              : rec.getModel() != null ? rec.getModel().getEntityId() : null;
      if (id == null || out.containsKey(id)) continue;
      Race race = DatabaseService.getInstance().getRace(ctx, id);
      if (race != null) out.put(id, race.isExcludeFromRankings());
    }
    return out;
  }

  /** The snapshot of an explorer ranking: drivers only, by nickname, and the latest races. */
  public static EloCommunitySnapshot toSnapshot(
      ExplorerResponse explorer, EloCommunitySnapshot.Club club, String keySalt, long now) {
    return toSnapshot(explorer, club, keySalt, now, id -> null);
  }

  /**
   * The snapshot, with each driver's key made from their person when {@code personOf} knows it
   * (#1328). Every PC of a club then sends the same key for the same driver, so the website's links
   * to a driver page don't change with the PC that synced last. A driver without a person (from an
   * older app) keeps the key of its row id.
   */
  public static EloCommunitySnapshot toSnapshot(
      ExplorerResponse explorer,
      EloCommunitySnapshot.Club club,
      String keySalt,
      long now,
      java.util.function.Function<String, String> personOf) {
    return toSnapshot(explorer, club, keySalt, now, personOf, id -> null);
  }

  /**
   * The snapshot, with each driver's global ids from {@code uidsOf} too (#1328): the website finds
   * a driver's laps in the synced race files by them.
   */
  public static EloCommunitySnapshot toSnapshot(
      ExplorerResponse explorer,
      EloCommunitySnapshot.Club club,
      String keySalt,
      long now,
      java.util.function.Function<String, String> personOf,
      java.util.function.Function<String, List<String>> uidsOf) {
    List<EloCommunitySnapshot.Driver> drivers = new ArrayList<>();
    List<EloCommunitySnapshot.RecentRace> races = new ArrayList<>();
    if (explorer == null) {
      return new EloCommunitySnapshot(now, club, 0, drivers, races);
    }
    int position = 0;
    List<DriverAuditRow> rows =
        explorer.getRankings() != null
            ? explorer.getRankings()
            : Collections.<DriverAuditRow>emptyList();
    for (DriverAuditRow row : rows) {
      if (row == null || !DriverRatings.KIND_DRIVER.equals(row.getKind())) continue;
      position++;
      drivers.add(
          new EloCommunitySnapshot.Driver(
              driverKey(keySalt, row.getId(), personOf),
              row.getName(),
              position,
              round1(row.getRating()),
              round1(row.getLastChange()),
              row.getRaces(),
              row.getWins(),
              row.getPodiums(),
              row.isProvisional(),
              row.getLastRaced(),
              historyOf(row.getHistory()),
              uidsOf != null ? uidsOf.apply(row.getId()) : null));
    }
    List<RaceLedger> ledgers =
        explorer.getRaceLedgers() != null
            ? new ArrayList<>(explorer.getRaceLedgers())
            : new ArrayList<RaceLedger>();
    ledgers.sort(Comparator.comparingLong(RaceLedger::getTimestamp).reversed());
    for (RaceLedger ledger : ledgers) {
      if (races.size() >= RECENT_RACES) break;
      if (!DriverRatingsAudit.STATUS_COUNTED.equals(ledger.getStatus())) continue;
      races.add(recentRaceOf(ledger));
    }
    return new EloCommunitySnapshot(now, club, explorer.getCountedRacesCount(), drivers, races);
  }

  private static EloCommunitySnapshot.RecentRace recentRaceOf(RaceLedger ledger) {
    List<RaceLedgerEntry> entries =
        ledger.getEntries() != null ? new ArrayList<>(ledger.getEntries()) : new ArrayList<>();
    entries.removeIf(e -> e == null || !DriverRatings.KIND_DRIVER.equals(e.getKind()));
    entries.sort(Comparator.comparingInt(RaceLedgerEntry::getRank));
    List<String> podium = new ArrayList<>();
    for (RaceLedgerEntry e : entries) {
      if (podium.size() >= 3) break;
      if (e.getRank() > 0) podium.add(e.getName());
    }
    return new EloCommunitySnapshot.RecentRace(
        ledger.getRaceName(),
        ledger.getSourceTrackName(),
        ledger.getTimestamp(),
        entries.size(),
        podium);
  }

  private static List<double[]> historyOf(List<AuditPoint> points) {
    List<double[]> out = new ArrayList<>();
    if (points == null) return out;
    for (AuditPoint p : points) {
      if (p != null) out.add(new double[] {p.getTimestamp(), round1(p.getRating())});
    }
    return out;
  }

  private static String driverKey(
      String salt, String rowId, java.util.function.Function<String, String> personOf) {
    String person = personOf != null ? personOf.apply(rowId) : null;
    return person != null ? keyFor(salt, "person:" + person) : keyFor(salt, rowId);
  }

  /** A stable key per driver that doesn't show the local driver id. */
  static String keyFor(String salt, String id) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] hash =
          md.digest(((salt != null ? salt : "") + ":" + id).getBytes(StandardCharsets.UTF_8));
      StringBuilder sb = new StringBuilder();
      for (int i = 0; i < 8; i++) sb.append(String.format("%02x", hash[i]));
      return sb.toString();
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 is not available", e);
    }
  }

  static double round1(double v) {
    return Math.round(v * 10.0) / 10.0;
  }
}
