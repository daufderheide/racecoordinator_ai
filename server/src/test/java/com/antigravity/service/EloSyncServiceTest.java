package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.models.EloCommunityConfig;
import com.antigravity.models.EloSyncBundle;
import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedPerson;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.antigravity.models.EloSyncConfig;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.race.RaceParticipant;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.EloSyncService.DriverConflict;
import com.antigravity.service.EloSyncService.HttpResponse;
import com.antigravity.service.EloSyncService.HttpTransport;
import com.antigravity.service.EloSyncService.SyncStatusView;
import com.antigravity.service.EloSyncService.SyncSummary;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class EloSyncServiceTest {

  private Path tempDirA;
  private Path tempDirB;
  private DatabaseContext dbA;
  private DatabaseContext dbB;

  @Before
  public void setUp() throws Exception {
    tempDirA = Files.createTempDirectory("elo_sync_a_");
    tempDirB = Files.createTempDirectory("elo_sync_b_");
    dbA =
        new DatabaseContext(
            "trackA", null, tempDirA.toAbsolutePath().toString() + java.io.File.separator);
    dbB =
        new DatabaseContext(
            "trackB", null, tempDirB.toAbsolutePath().toString() + java.io.File.separator);
  }

  @After
  public void tearDown() throws Exception {
    System.clearProperty("rcai.eloCommunityHub");
    System.clearProperty("rcai.eloSyncHub");
    if (dbA != null && dbA.getConnection() != null) dbA.getConnection().close();
    if (dbB != null && dbB.getConnection() != null) dbB.getConnection().close();
  }

  private RaceHistoryRecord makeLocalRace(
      String id, long ts, String raceName, Driver d1, int r1, Driver d2, int r2) {
    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId(id);
    rec.setTimestamp(ts);
    rec.setOriginalEntityId("race-gt3");
    rec.setModel(new Race.Builder().withEntityId("race-gt3").withName(raceName).build());
    RaceParticipant p1 = new RaceParticipant(d1);
    p1.setRank(r1);
    RaceParticipant p2 = new RaceParticipant(d2);
    p2.setRank(r2);
    rec.setDrivers(Arrays.asList(p1, p2));
    return rec;
  }

  @Test
  public void testUsbExportImportAutoLinkingAndOutboxDeduplication() {
    Driver aliceA = new Driver("Alice Sprint", "Ally", "dA1", null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", "dA2", null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(aliceA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday GT3", aliceA, 1, bobA, 2));

    // Track B has Alice under a different local ID, and a local race on Saturday, without Bob yet
    Driver aliceB = new Driver("Alice Sprint", "Ally", "local-alice-b", null);
    Driver charlieB = new Driver("Charlie Apex", "Chuck", "local-charlie-b", null);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(aliceB);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(charlieB);
    new SqliteRepository<>(dbB, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hB1", 2000L, "Saturday Sprint", charlieB, 1, aliceB, 2));

    EloSyncService svc = new EloSyncService();
    svc.saveSyncConfig(
        dbA,
        EloSyncConfig.defaults()
            .withSettings(
                true, false, "", "Austin Club", "Austin Club", "trk-a", "Track A", "", "", true));
    svc.saveSyncConfig(
        dbB,
        EloSyncConfig.defaults()
            .withSettings(
                true, false, "", "Austin Club", "Austin Club", "trk-b", "Track B", "", "", true));

    // Export from Track A (marks hA1 as exported)
    EloSyncBundle outbox = svc.buildExportBundle(dbA, false, true);
    assertEquals(1, outbox.getRaces().size());
    assertEquals("austin-club", outbox.getClubId());
    assertEquals(2, outbox.getDrivers().size());
    // Subsequent incremental export sees 0 unexported races
    assertEquals(0, svc.buildExportBundle(dbA, false, false).getRaces().size());

    // Import onto Track B
    SyncSummary imported = svc.importBundle(dbB, outbox);
    assertEquals(1, imported.getAddedRaces());
    assertEquals(0, imported.getSkippedDuplicates());
    assertTrue(imported.getConflicts().isEmpty());

    // Re-importing the exact same USB bundle is idempotent
    SyncSummary reimport = svc.importBundle(dbB, outbox);
    assertEquals(0, reimport.getAddedRaces());
    assertEquals(1, reimport.getSkippedDuplicates());

    // Merged history on Track B computes chronological ratings combining Track A + Track B
    List<RaceHistoryRecord> localB = DatabaseService.getInstance().getRaceHistory(dbB, false);
    List<RaceHistoryRecord> mergedB = svc.mergeLocalAndSyncedHistory(dbB, localB);
    assertEquals(2, mergedB.size());

    List<DriverRatings.Rating> ratings =
        DriverRatings.compute(mergedB, new DriverRatings.Options());
    // Alice raced twice (won vs Bob at 1000L, lost vs Charlie at 2000L) under her local ID
    DriverRatings.Rating aliceRating =
        ratings.stream().filter(r -> "local-alice-b".equals(r.getId())).findFirst().orElse(null);
    assertTrue(aliceRating != null);
    assertEquals(2, aliceRating.getRaces());
    assertEquals(1, aliceRating.getWins());
    // Bob (only on Track A) still appears cleanly via deterministic synthetic ID
    assertTrue(ratings.stream().anyMatch(r -> r.getName() != null && r.getName().contains("Bob")));
  }

  @Test
  public void testPartialDriverNameAndNicknameCollisionDetection() {
    Driver localDave = new Driver("Dave Smith", "DaveOH", "local-1", null);
    Driver localSam = new Driver("Sam Jones", "Flash", "local-2", null);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(localDave);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(localSam);

    EloSyncBundle incoming = new EloSyncBundle();
    incoming.setClubId("austin");
    incoming.setDrivers(
        Arrays.asList(
            new SyncedPerson("Dave Smith", "Rocket", "Track A"),
            new SyncedPerson("Samuel Jones", "Flash", "Track A"),
            new SyncedPerson("Unique Driver", "Uniq", "Track A")));

    EloSyncService svc = new EloSyncService();
    SyncSummary summary = svc.importBundle(dbB, incoming);
    assertEquals(3, summary.getDriversAdded());
    List<DriverConflict> conflicts = summary.getConflicts();
    assertEquals(2, conflicts.size());
    assertTrue(conflicts.stream().anyMatch(c -> "NAME_COLLISION".equals(c.getConflictType())));
    assertTrue(conflicts.stream().anyMatch(c -> "NICKNAME_COLLISION".equals(c.getConflictType())));
  }

  @Test
  public void testCloudPushPullRelayAndOfflineOutboxResilience() throws Exception {
    Driver d1 = new Driver("Alice", "Ally", "d1", null);
    Driver d2 = new Driver("Bob", "Bobby", "d2", null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(d1);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(d2);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("h1", 1000L, "Cloud Race", d1, 1, d2, 2));

    SyncedRace remoteRace = new SyncedRace();
    remoteRace.setFingerprint("fp-remote-99");
    remoteRace.setClubId("my-club");
    remoteRace.setSourceTrackId("trk-remote");
    remoteRace.setSourceTrackName("Track Z");
    remoteRace.setTimestamp(3000L);
    remoteRace.setRaceId("r99");
    remoteRace.setRaceName("Delayed Friday Race");
    SyncedEntry e1 = new SyncedEntry();
    e1.setRank(1);
    e1.setKind("driver");
    e1.setName("Bob");
    e1.setNickname("Bobby");
    SyncedEntry e2 = new SyncedEntry();
    e2.setRank(2);
    e2.setKind("driver");
    e2.setName("Alice");
    e2.setNickname("Ally");
    remoteRace.setEntries(Arrays.asList(e1, e2));

    EloSyncBundle remoteSnapshot = new EloSyncBundle();
    remoteSnapshot.setClubId("my-club");
    remoteSnapshot.setRaces(Collections.singletonList(remoteRace));
    String snapshotJson = new ObjectMapper().writeValueAsString(remoteSnapshot);

    final boolean[] failNetwork = new boolean[] {true};
    HttpTransport stubTransport =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String key, String trackId, String body)
              throws IOException {
            if (failNetwork[0]) {
              throw new IOException("No internet at track");
            }
            assertEquals("my-secret", key);
            return new HttpResponse(200, "{\"ok\":true}");
          }

          @Override
          public HttpResponse getJson(String url, String key, String trackId) throws IOException {
            if (failNetwork[0]) {
              throw new IOException("No internet at track");
            }
            return new HttpResponse(200, snapshotJson);
          }
        };

    EloSyncService svc = new EloSyncService(stubTransport);
    svc.backgroundSyncs = false;
    svc.saveSyncConfig(
        dbA,
        EloSyncConfig.defaults()
            .withSettings(
                true,
                true,
                "https://worker.example.dev",
                "my-club",
                "My Club",
                "trk-a",
                "Track A",
                "my-secret",
                "",
                true));

    // When offline, sync throws cleanly while preserving OFFLINE_QUEUED status and outbox count
    try {
      svc.syncWithCloud(dbA, false);
      fail("Expected IO failure while offline");
    } catch (IllegalStateException expected) {
      assertFalse(expected.getMessage().isEmpty());
    }
    assertEquals(EloSyncConfig.STATUS_OFFLINE_QUEUED, svc.getSyncConfig(dbA).getLastSyncStatus());
    assertEquals(1, svc.getSyncStatus(dbA).getPendingCount());

    // Once back online, sync pushes queued race and pulls remote snapshot
    failNetwork[0] = false;
    SyncSummary onlineResult = svc.syncWithCloud(dbA, false);
    assertEquals(1, onlineResult.getPushedRaces());
    assertEquals(1, onlineResult.getAddedRaces());
    assertEquals(0, svc.getSyncStatus(dbA).getPendingCount());
    assertEquals(1, svc.getSyncedRaces(dbA).size());

    // Relay USB bundle from an offline PC through connected Track A
    EloSyncBundle usbBundle = new EloSyncBundle();
    usbBundle.setClubId("my-club");
    usbBundle.setRaces(Collections.singletonList(remoteRace));
    SyncSummary relay = svc.relayOfflineBundleToCloud(dbA, usbBundle);
    assertEquals(1, relay.getPushedRaces());
    assertTrue(relay.getBundle() != null);
  }

  @Test
  public void testDefaultHubAutoRegistrationLookupAndRatingsPublish() throws Exception {
    Driver alice = new Driver("Alice", "Ally", "d1", null);
    Driver bob = new Driver("Bob", "Bobby", "d2", null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(alice);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bob);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("h1", 1000L, "Club Night", alice, 1, bob, 2));

    List<String> postedUrls = new ArrayList<>();
    List<String> postedBodies = new ArrayList<>();
    EloSyncBundle emptySnapshot = new EloSyncBundle();
    emptySnapshot.setClubId("basement-raceway-ab12");
    emptySnapshot.setRaces(Collections.emptyList());
    String emptySnapshotJson = new ObjectMapper().writeValueAsString(emptySnapshot);

    HttpTransport hub =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String key, String trackId, String body) {
            postedUrls.add(url);
            postedBodies.add(body);
            if (url.endsWith("/api/register")) {
              return new HttpResponse(
                  201,
                  "{\"club_id\":\"basement-raceway-ab12\",\"key\":\"reg-secret-99\","
                      + "\"website_url\":\"https://site.test/#/club/basement-raceway-ab12\"}");
            }
            if (url.endsWith("/ratings")) {
              assertEquals("reg-secret-99", key);
              return new HttpResponse(
                  200,
                  "{\"ok\":true,\"website_url\":\"https://site.test/#/club/basement-raceway-ab12\"}");
            }
            assertEquals("reg-secret-99", key);
            return new HttpResponse(200, "{\"ok\":true}");
          }

          @Override
          public HttpResponse getJson(String url, String key, String trackId) {
            if (url.startsWith("https://custom-hub.example.test")) {
              assertEquals("custom-token", key);
              return new HttpResponse(404, "{\"error\":\"Not found\"}");
            }
            if (url.contains("/api/lookup")) {
              assertEquals("reg-secret-99", key);
              return new HttpResponse(
                  200,
                  "{\"club_id\":\"basement-raceway-ab12\","
                      + "\"website_url\":\"https://site.test/#/club/basement-raceway-ab12\"}");
            }
            return new HttpResponse(200, emptySnapshotJson);
          }
        };

    System.setProperty("rcai.eloCommunityHub", "https://default-hub.example.test/");
    EloSyncService svc = new EloSyncService(hub);
    svc.backgroundSyncs = false;
    assertEquals("https://default-hub.example.test", svc.defaultHubUrl());

    // Blank club name is rejected when enabled
    try {
      svc.updateConfig(dbA, true, true, "", "", "   ", "", "", "", true);
      fail("Expected missing club name to fail");
    } catch (IllegalArgumentException expected) {
      assertTrue(expected.getMessage().contains("Club name"));
    }

    // Blank hub URL + blank key auto-registers on default hub; key stays hidden from status view
    SyncStatusView status =
        svc.updateConfig(dbA, true, true, "", "", "Basement Raceway", "", "Ohio, USA", "", true);
    assertEquals("basement-raceway-ab12", status.getClubId());
    assertEquals("Basement Raceway", status.getClubName());
    assertEquals("Ohio, USA", status.getLocation());
    assertTrue(status.isUsingDefaultHub());
    assertTrue(status.isHasTrackKey());
    assertEquals("https://site.test/#/club/basement-raceway-ab12", status.getWebsiteUrl());
    String statusJson = new ObjectMapper().writeValueAsString(status);
    assertFalse("Status view must never expose secret key", statusJson.contains("reg-secret-99"));

    // Syncing with blank hub URL uses default hub for /sync, /snapshot, and /ratings
    SyncSummary summary = svc.syncWithCloud(dbA, false);
    assertEquals(1, summary.getPushedRaces());
    assertTrue(
        postedUrls.contains(
            "https://default-hub.example.test/api/clubs/basement-raceway-ab12/sync"));
    assertTrue(
        postedUrls.contains(
            "https://default-hub.example.test/api/clubs/basement-raceway-ab12/ratings"));
    String ratingsBody = postedBodies.get(postedBodies.size() - 1);
    assertTrue(ratingsBody.contains("\"schema_version\":1"));
    assertTrue(ratingsBody.contains("\"Basement Raceway\""));

    // Second PC joins same club with only the separate access key via /api/lookup
    SyncStatusView pc2 =
        svc.updateConfig(
            dbB, true, true, "", "", "Basement Raceway", "", "Garage", "reg-secret-99", true);
    assertEquals("basement-raceway-ab12", pc2.getClubId());
    assertEquals("reg-secret-99", svc.getSyncConfig(dbB).getTrackKey());

    // Switching to a custom hub URL overrides default hub and does not reuse old hub credentials
    SyncStatusView custom =
        svc.updateConfig(
            dbA,
            true,
            true,
            "https://custom-hub.example.test/",
            "",
            "RC AI Test 1",
            "",
            "Track 1",
            "custom-token",
            true);
    assertEquals("https://custom-hub.example.test", custom.getHubUrl());
    assertFalse(custom.isUsingDefaultHub());
    assertEquals("rc-ai-test-1", custom.getClubId());
  }

  @Test
  public void testMigratesLegacyCommunityConfigWhenSyncUnconfigured() {
    EloCommunityConfig legacy =
        EloCommunityConfig.defaults()
            .withSettings(true, "Legacy Club", "Michigan")
            .withRegistration(
                "legacy-club-1234", "legacy-secret", "https://site.test/#/club/legacy-club-1234");
    new SqliteRepository<>(dbA, "elo_community_config", EloCommunityConfig.class).save(legacy);

    EloSyncService svc = new EloSyncService();
    EloSyncConfig migrated = svc.getSyncConfig(dbA);
    assertTrue(migrated.isEnabled());
    assertTrue(migrated.isCloudEnabled());
    assertEquals("", migrated.getHubUrl());
    assertEquals("legacy-club-1234", migrated.getClubId());
    assertEquals("Legacy Club", migrated.getClubName());
    assertEquals("Michigan", migrated.getLocation());
    assertEquals("legacy-secret", migrated.getTrackKey());
    assertEquals("https://site.test/#/club/legacy-club-1234", migrated.getWebsiteUrl());
  }
}
