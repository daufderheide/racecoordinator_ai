package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.models.EloCommunitySnapshot;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.race.RaceParticipant;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.DriverRatingsAudit.DriverAuditRow;
import com.antigravity.service.DriverRatingsAudit.ExplorerResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class EloCommunityRatingsTest {
  private Path tempDir;
  private DatabaseContext db;
  private final Driver alice = new Driver("Alice Sprint", "Ally", "d1", null);
  private final Driver bob = new Driver("Bob Turbo", "Bobby", "d2", null);
  private final Driver cleo = new Driver("Cleo Fast", "", "d3", null);

  @Before
  public void setUp() throws Exception {
    tempDir = Files.createTempDirectory("elo_community_");
    db =
        new DatabaseContext(
            "club", null, tempDir.toAbsolutePath().toString() + java.io.File.separator);
    SqliteRepository<Driver> drivers = new SqliteRepository<>(db, "drivers", Driver.class);
    drivers.save(alice);
    drivers.save(bob);
    drivers.save(cleo);
    SqliteRepository<RaceHistoryRecord> history =
        new SqliteRepository<>(db, "race_history", RaceHistoryRecord.class);
    // Alice wins three races, Bob wins one; Cleo is always last.
    history.save(race("h1", 1_000L, alice, bob, cleo));
    history.save(race("h2", 2_000L, alice, bob, cleo));
    history.save(race("h3", 3_000L, bob, alice, cleo));
    history.save(race("h4", 4_000L, alice, bob, cleo));
  }

  @After
  public void tearDown() throws Exception {
    if (db != null && db.getConnection() != null) db.getConnection().close();
  }

  private static RaceHistoryRecord race(String id, long ts, Driver... order) {
    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId(id);
    rec.setTimestamp(ts);
    rec.setOriginalEntityId("club-night");
    rec.setModel(new Race.Builder().withEntityId("club-night").withName("Club Night").build());
    List<RaceParticipant> ps = new ArrayList<>();
    for (int i = 0; i < order.length; i++) {
      RaceParticipant p = new RaceParticipant(order[i]);
      p.setRank(i + 1);
      ps.add(p);
    }
    rec.setDrivers(ps);
    return rec;
  }

  @Test
  public void snapshotHasTheExplorersRatingsByNickname() {
    ExplorerResponse explorer = EloCommunityRatings.computeOverall(db);
    EloCommunitySnapshot snap =
        EloCommunityRatings.toSnapshot(
            explorer, new EloCommunitySnapshot.Club("Basement", "Ohio", ""), "club-1", 99L);

    assertEquals(3, snap.getDrivers().size());
    EloCommunitySnapshot.Driver first = snap.getDrivers().get(0);
    assertEquals("Ally", first.getDisplay());
    assertEquals(1, first.getPosition());
    assertEquals(4, first.getRaces());
    assertEquals(3, first.getWins());
    assertEquals(4, first.getHistory().size());
    // Cleo has no nickname, so her name is shown.
    assertEquals("Cleo Fast", snap.getDrivers().get(2).getDisplay());

    // The numbers are the ELO Explorer's, not recalculated.
    for (DriverAuditRow row : explorer.getRankings()) {
      if (!"driver".equals(row.getKind())) continue;
      EloCommunitySnapshot.Driver sent =
          snap.getDrivers().stream()
              .filter(d -> d.getDisplay().equals(row.getName()))
              .findFirst()
              .orElseThrow(AssertionError::new);
      assertEquals(EloCommunityRatings.round1(row.getRating()), sent.getRating(), 0.0001);
    }
    assertEquals(99L, snap.getGeneratedAt());
    assertEquals(4, snap.getRaceCount());
    assertEquals("Basement", snap.getClub().getName());
  }

  @Test
  public void snapshotListsTheLatestRacesWithTheirPodium() {
    EloCommunitySnapshot snap =
        EloCommunityRatings.toSnapshot(
            EloCommunityRatings.computeOverall(db),
            new EloCommunitySnapshot.Club("Basement", "", ""),
            "club-1",
            1L);
    assertEquals(4, snap.getRecentRaces().size());
    EloCommunitySnapshot.RecentRace latest = snap.getRecentRaces().get(0);
    assertEquals(4_000L, latest.getDate());
    assertEquals("Club Night", latest.getName());
    assertEquals(3, latest.getDrivers());
    assertEquals(java.util.Arrays.asList("Ally", "Bobby", "Cleo Fast"), latest.getPodium());
  }

  @Test
  public void driverKeysDontShowTheLocalId() {
    String key = EloCommunityRatings.keyFor("club-1", "d1");
    assertEquals(16, key.length());
    assertFalse(key.contains("d1"));
    assertEquals(key, EloCommunityRatings.keyFor("club-1", "d1"));
    assertNotEquals(key, EloCommunityRatings.keyFor("club-2", "d1"));
  }

  @Test
  public void emptySnapshotWithoutRatings() {
    EloCommunitySnapshot snap =
        EloCommunityRatings.toSnapshot(null, new EloCommunitySnapshot.Club("", "", ""), "x", 5L);
    assertTrue(snap.getDrivers().isEmpty());
    assertTrue(snap.getRecentRaces().isEmpty());
  }

  @Test
  public void aDriverWithAPersonIsKeyedByThatPerson() {
    ExplorerResponse explorer = EloCommunityRatings.computeOverall(db);
    EloCommunitySnapshot plain =
        EloCommunityRatings.toSnapshot(
            explorer, new EloCommunitySnapshot.Club("B", "", ""), "club-1", 1L);
    EloCommunitySnapshot byPerson =
        EloCommunityRatings.toSnapshot(
            explorer,
            new EloCommunitySnapshot.Club("B", "", ""),
            "club-1",
            1L,
            id -> "Ally".equals(nameOf(explorer, id)) ? "person-ally" : null);

    for (int i = 0; i < plain.getDrivers().size(); i++) {
      EloCommunitySnapshot.Driver p = plain.getDrivers().get(i);
      EloCommunitySnapshot.Driver q = byPerson.getDrivers().get(i);
      if ("Ally".equals(q.getDisplay())) {
        assertEquals(EloCommunityRatings.keyFor("club-1", "person:person-ally"), q.getKey());
        assertNotEquals(p.getKey(), q.getKey());
      } else {
        assertEquals("no person, the old key", p.getKey(), q.getKey());
      }
    }
  }

  @Test
  public void aDriverListsTheGlobalIdsOfTheirPerson() {
    ExplorerResponse explorer = EloCommunityRatings.computeOverall(db);
    EloCommunitySnapshot snap =
        EloCommunityRatings.toSnapshot(
            explorer,
            new EloCommunitySnapshot.Club("B", "", ""),
            "club-1",
            1L,
            id -> null,
            id ->
                "Ally".equals(nameOf(explorer, id))
                    ? java.util.Arrays.asList("u-ally-1", "u-ally-2")
                    : null);
    for (EloCommunitySnapshot.Driver d : snap.getDrivers()) {
      if ("Ally".equals(d.getDisplay())) {
        assertEquals(java.util.Arrays.asList("u-ally-1", "u-ally-2"), d.getUids());
      } else {
        assertTrue("no global ids", d.getUids().isEmpty());
      }
    }
  }

  private static String nameOf(ExplorerResponse explorer, String rowId) {
    for (DriverAuditRow row : explorer.getRankings()) {
      if (rowId.equals(row.getId())) return row.getName();
    }
    return null;
  }
}
