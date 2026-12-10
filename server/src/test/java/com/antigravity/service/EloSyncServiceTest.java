package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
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
import com.antigravity.models.EloSyncDecision;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Team;
import com.antigravity.models.Track;
import com.antigravity.race.RaceParticipant;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.EloSyncService.DriverConflict;
import com.antigravity.service.EloSyncService.HttpResponse;
import com.antigravity.service.EloSyncService.HttpTransport;
import com.antigravity.service.EloSyncService.SyncStatusView;
import com.antigravity.service.EloSyncService.SyncSummary;
import com.antigravity.util.GlobalIds;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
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
    String idAliceA = GlobalIds.newUid();
    String idBobA = GlobalIds.newUid();
    Driver aliceA = new Driver("Alice Sprint", "Ally", idAliceA, null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", idBobA, null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(aliceA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace(GlobalIds.newUid(), 1000L, "Friday GT3", aliceA, 1, bobA, 2));

    // Track B has Alice under a different local ID, and a local race on Saturday, without Bob yet
    String idAliceB = GlobalIds.newUid();
    String idCharlieB = GlobalIds.newUid();
    Driver aliceB = new Driver("Alice Sprint", "Ally", idAliceB, null);
    Driver charlieB = new Driver("Charlie Apex", "Chuck", idCharlieB, null);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(aliceB);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(charlieB);
    new SqliteRepository<>(dbB, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace(GlobalIds.newUid(), 2000L, "Saturday Sprint", charlieB, 1, aliceB, 2));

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
    // Both PCs have their own Alice Sprint (Ally): the same name and nickname, but two ids, so
    // Club Sync asks instead of joining them. Track B answers that she's one person (#1328).
    assertEquals(1, imported.getConflicts().size());
    DriverConflict alice = imported.getConflicts().get(0);
    assertEquals("EXACT_MATCH", alice.getConflictType());
    svc.answer(dbB, alice.getUidA(), alice.getUidB(), true);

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
        ratings.stream().filter(r -> idAliceB.equals(r.getId())).findFirst().orElse(null);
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

  // ---------------------------------------------------------- global ids in the sync (#1328)

  private static final ObjectMapper MAPPER = new ObjectMapper();
  private final EloSyncService idsSvc = new EloSyncService();

  /** Both PCs sync to the same club. */
  private void idsConfigure() {
    for (DatabaseContext db : Arrays.asList(dbA, dbB)) {
      idsSvc.saveSyncConfig(
          db,
          EloSyncConfig.defaults()
              .withSettings(
                  true, false, "", "Austin Club", "Austin Club", "trk-x", "Track", "", "", true));
    }
  }

  @After
  public void clearIdsAppDataDir() {
    System.clearProperty("app.data.dir");
  }

  private static String idsStored(DatabaseContext db, String table, String entityId)
      throws Exception {
    String json = new SqliteRepository<>(db, table, Driver.class).findRawJsonByEntityId(entityId);
    if (json == null) {
      return null;
    }
    String id = MAPPER.readTree(json).path("entity_id").asText(null);
    return GlobalIds.uidOfEntityId(db, table, id);
  }

  /** Track A: Alice and Bob raced the GT3 setup on the Oval, in a season and an event. */
  private RaceHistoryRecord idsRaceOnTrackA() throws Exception {
    Driver alice = new Driver("Alice Sprint", "Ally", "dA1", null);
    Driver bob = new Driver("Bob Turbo", "Bobby", "dA2", null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(alice);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bob);
    Race setup = new Race.Builder().withEntityId("race-gt3").withName("GT3").build();
    new SqliteRepository<>(dbA, "races", Race.class).save(setup);
    Track oval = new Track.Builder().name("Oval").entityId("t1").build();
    new SqliteRepository<>(dbA, "tracks", Track.class).save(oval);
    dbA.ensureTable("seasons");
    try (java.sql.PreparedStatement ps =
        dbA.getConnection()
            .prepareStatement(
                "INSERT INTO seasons (entity_id, sequence_id, json_data) VALUES ('s1', NULL, ?)")) {
      ps.setString(1, "{\"entity_id\":\"s1\",\"name\":\"Winter\"}");
      ps.executeUpdate();
    }
    GlobalIds.migrate(dbA);

    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId(GlobalIds.newUid());
    rec.setTimestamp(1000L);
    rec.setOriginalEntityId(GlobalIds.derivedUid(dbA, "races", "race-gt3"));
    rec.setModel(
        new Race.Builder()
            .withEntityId(GlobalIds.derivedUid(dbA, "races", "race-gt3"))
            .withName("Friday GT3")
            .build());
    rec.setTrack(
        new Track.Builder()
            .name("Oval")
            .entityId(GlobalIds.derivedUid(dbA, "tracks", "t1"))
            .build());
    rec.setSeasonEntityId(GlobalIds.derivedUid(dbA, "seasons", "s1"));
    rec.setEventId("e9");
    rec.setInstallationId("8c5ab0b4-7f3a-4b5e-9d7e-1f2a3b4c5d6e");
    RaceParticipant p1 =
        new RaceParticipant(
            new Driver("Alice Sprint", "Ally", GlobalIds.derivedUid(dbA, "drivers", "dA1"), null));
    p1.setRank(1);
    RaceParticipant p2 =
        new RaceParticipant(
            new Driver("Bob Turbo", "Bobby", GlobalIds.derivedUid(dbA, "drivers", "dA2"), null));
    p2.setRank(2);
    rec.setDrivers(new ArrayList<>(Arrays.asList(p1, p2)));
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class).save(rec);
    return rec;
  }

  @Test
  public void anExportedRaceCarriesEveryGlobalId() throws Exception {
    idsConfigure();
    RaceHistoryRecord rec = idsRaceOnTrackA();
    EloSyncBundle bundle = idsSvc.buildExportBundle(dbA, false, false);
    SyncedRace race = bundle.getRaces().get(0);

    assertEquals(rec.getId(), race.getUid());
    assertEquals("8c5ab0b4-7f3a-4b5e-9d7e-1f2a3b4c5d6e", race.getInstallationId());
    assertEquals(GlobalIds.derivedUid(dbA, "races", "race-gt3"), race.getRaceUid());
    assertEquals(GlobalIds.derivedUid(dbA, "tracks", "t1"), race.getTrackUid());
    assertEquals(GlobalIds.derivedUid(dbA, "seasons", "s1"), race.getSeasonUid());
    assertEquals(
        "an event that's no longer there gets its fixed id",
        GlobalIds.derivedUid(dbA, "events", "e9"),
        race.getEventUid());
  }

  @Test
  public void everyDriverInTheExportCarriesItsGlobalId() throws Exception {
    idsConfigure();
    idsRaceOnTrackA();
    EloSyncBundle bundle = idsSvc.buildExportBundle(dbA, false, false);

    for (SyncedEntry e : bundle.getRaces().get(0).getEntries()) {
      String id = "Alice Sprint".equals(e.getName()) ? "dA1" : "dA2";
      assertEquals(e.getName(), GlobalIds.derivedUid(dbA, "drivers", id), e.getUid());
    }
    for (SyncedPerson p : bundle.getDrivers()) {
      assertTrue(p.getName(), GlobalIds.isValid(p.getUid()));
    }
  }

  @Test
  public void aTeamEntryCarriesTheTeamAndMemberIds() throws Exception {
    idsConfigure();
    idsRaceOnTrackA();
    String teamUuid = GlobalIds.newUid();
    new SqliteRepository<>(dbA, "teams", Team.class)
        .save(new Team.Builder().withEntityId(teamUuid).withName("Red").build());
    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId(GlobalIds.newUid());
    rec.setTimestamp(2000L);
    rec.setOriginalEntityId(GlobalIds.derivedUid(dbA, "races", "race-gt3"));
    rec.setModel(
        new Race.Builder()
            .withEntityId(GlobalIds.derivedUid(dbA, "races", "race-gt3"))
            .withName("Team race")
            .build());
    RaceParticipant red =
        new RaceParticipant(new Team.Builder().withEntityId(teamUuid).withName("Red").build());
    red.setTeamDrivers(
        new ArrayList<>(
            Arrays.asList(
                new Driver(
                    "Alice Sprint", "Ally", GlobalIds.derivedUid(dbA, "drivers", "dA1"), null))));
    red.setRank(1);
    RaceParticipant bob =
        new RaceParticipant(
            new Driver("Bob Turbo", "Bobby", GlobalIds.derivedUid(dbA, "drivers", "dA2"), null));
    bob.setRank(2);
    rec.setDrivers(new ArrayList<>(Arrays.asList(red, bob)));
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class).save(rec);

    SyncedRace teamRace = null;
    for (SyncedRace r : idsSvc.buildExportBundle(dbA, false, false).getRaces()) {
      if (rec.getId().equals(r.getUid())) teamRace = r;
    }
    SyncedEntry team = teamRace.getEntries().get(0);
    assertEquals(teamUuid, team.getUid());
    assertEquals(
        GlobalIds.derivedUid(dbA, "drivers", "dA1"), team.getTeamMembers().get(0).getUid());
  }

  @Test
  public void theReceivingPcKeepsTheIds() throws Exception {
    idsConfigure();
    RaceHistoryRecord rec = idsRaceOnTrackA();
    EloSyncBundle bundle = idsSvc.buildExportBundle(dbA, false, false);

    idsSvc.importBundle(dbB, bundle);

    SyncedRace kept = idsSvc.getSyncedRaces(dbB).get(0);
    assertEquals(rec.getId(), kept.getUid());
    assertEquals(GlobalIds.derivedUid(dbA, "tracks", "t1"), kept.getTrackUid());
    assertEquals(GlobalIds.derivedUid(dbA, "drivers", "dA1"), kept.getEntries().get(0).getUid());
    for (SyncedPerson p : idsSvc.getSyncedDrivers(dbB)) {
      assertTrue(p.getName(), GlobalIds.isValid(p.getUid()));
    }
  }

  @Test
  public void aBundleSaysWhichPcSentIt() throws Exception {
    idsConfigure();
    assertNull(
        "no app config, no id", idsSvc.buildExportBundle(dbA, false, false).getInstallationId());

    Path appData = Files.createTempDirectory("elo_ids_app_");
    System.setProperty("app.data.dir", appData.toAbsolutePath().toString());
    ServerConfigService config = new ServerConfigService();
    DatabaseContext withConfig =
        new DatabaseContext("trackC", config, appData.toAbsolutePath() + File.separator);
    try {
      assertEquals(
          config.getInstallationId(),
          idsSvc.buildExportBundle(withConfig, false, false).getInstallationId());
    } finally {
      withConfig.getConnection().close();
    }
  }

  @Test
  public void aBundleFromAnOlderAppWithoutIdsStillImports() throws Exception {
    idsConfigure();
    idsRaceOnTrackA();
    JsonNode json = MAPPER.valueToTree(idsSvc.buildExportBundle(dbA, false, false));
    idsStripIds(json);
    assertFalse(json.toString().contains("\"uid\""));

    EloSyncBundle old = MAPPER.treeToValue(json, EloSyncBundle.class);
    assertEquals(1, idsSvc.importBundle(dbB, old).getAddedRaces());
    assertNull(idsSvc.getSyncedRaces(dbB).get(0).getUid());
  }

  @Test
  public void aRaceWithoutIdsLeavesTheFieldsOutOfTheJson() throws Exception {
    idsConfigure();
    JsonNode json = MAPPER.valueToTree(new SyncedRace());
    for (String field :
        Arrays.asList(
            "uid", "installation_id", "race_uid", "track_uid", "season_uid", "event_uid")) {
      assertTrue(field, json.path(field).isMissingNode());
    }
  }

  /** Removes every id field, so the bundle looks like one from an app before #1328. */
  private static void idsStripIds(JsonNode node) {
    if (node.isObject()) {
      com.fasterxml.jackson.databind.node.ObjectNode obj =
          (com.fasterxml.jackson.databind.node.ObjectNode) node;
      obj.remove(
          Arrays.asList(
              "uid", "installation_id", "race_uid", "track_uid", "season_uid", "event_uid"));
      obj.forEach(EloSyncServiceTest::idsStripIds);
    } else if (node.isArray()) {
      node.forEach(EloSyncServiceTest::idsStripIds);
    }
  }

  // ---------------------------------------------------------- matching by global id (#1328)

  @Test
  public void twoDavesAtTwoTracksStayTwoPeopleUntilSomeoneSaysTheyAreOne() throws Exception {
    idsConfigure();
    // Track A: Dave "Dave" raced Bob. Track B: its own Dave, nicknamed "Speedy", raced Charlie.
    String idDaveA = GlobalIds.newUid();
    String idDaveB = GlobalIds.newUid();
    Driver daveA = new Driver("Dave", "Dave", idDaveA, null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(daveA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday", daveA, 1, bobA, 2));
    Driver daveB = new Driver("Dave", "Speedy", idDaveB, null);
    Driver charlieB = new Driver("Charlie", "Chuck", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(daveB);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(charlieB);
    new SqliteRepository<>(dbB, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hB1", 2000L, "Saturday", daveB, 1, charlieB, 2));

    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));

    List<DriverConflict> questions = idsSvc.findDriverConflicts(dbB, idsSvc.getSyncedDrivers(dbB));
    assertEquals(1, questions.size());
    assertEquals(idDaveB, questions.get(0).getUidA());
    assertEquals(idDaveA, questions.get(0).getUidB());
    assertEquals(idDaveB, questions.get(0).getLocalId());
    assertEquals("Speedy", questions.get(0).getLocalNickname());
    assertEquals("Dave", questions.get(0).getRemoteNickname());
    assertNotEquals("two people for now", idDaveB, syncedDriverIdIn(dbB, "Friday", "Dave"));

    idsSvc.answer(dbB, idDaveB, idDaveA, true);

    assertEquals("one person now", idDaveB, syncedDriverIdIn(dbB, "Friday", "Dave"));
    assertTrue(idsSvc.findDriverConflicts(dbB, idsSvc.getSyncedDrivers(dbB)).isEmpty());

    idsSvc.answer(dbB, idDaveA, idDaveB, false);
    assertNotEquals("unlinked again", idDaveB, syncedDriverIdIn(dbB, "Friday", "Dave"));
    assertTrue(
        "answered, so no question",
        idsSvc.findDriverConflicts(dbB, idsSvc.getSyncedDrivers(dbB)).isEmpty());
  }

  @Test
  public void theSameNameOnBothPcsIsAskedAndLinkedByTheAnswer() throws Exception {
    idsConfigure();
    String idAllyB = GlobalIds.newUid();
    Driver allyA = new Driver("Alice Sprint", "Ally", GlobalIds.newUid(), null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(allyA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday", allyA, 1, bobA, 2));
    new SqliteRepository<>(dbB, "drivers", Driver.class)
        .save(new Driver("Alice Sprint", "Ally", idAllyB, null));

    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));

    // Two ids: never joined by the name alone, but asked about as an exact match.
    assertNotEquals(idAllyB, syncedDriverIdIn(dbB, "Friday", "Alice Sprint"));
    List<DriverConflict> asked = idsSvc.findDriverConflicts(dbB, idsSvc.getSyncedDrivers(dbB));
    assertEquals(1, asked.size());
    assertEquals("EXACT_MATCH", asked.get(0).getConflictType());

    idsSvc.answer(dbB, asked.get(0).getUidA(), asked.get(0).getUidB(), true);
    assertEquals(idAllyB, syncedDriverIdIn(dbB, "Friday", "Alice Sprint"));
    assertTrue(idsSvc.findDriverConflicts(dbB, idsSvc.getSyncedDrivers(dbB)).isEmpty());
  }

  @Test
  public void anAnswerNeedsTwoDifferentDriverIds() {
    idsConfigure();
    String uid = "11111111-1111-4111-8111-111111111111";
    try {
      idsSvc.answer(dbA, uid, uid, true);
      fail("the same id twice");
    } catch (IllegalArgumentException expected) {
    }
    try {
      idsSvc.answer(dbA, uid, "not-an-id", true);
      fail("not an id");
    } catch (IllegalArgumentException expected) {
    }
  }

  @Test
  public void anOlderAnswerDoesNotReplaceANewerOne() {
    idsConfigure();
    String a = "11111111-1111-4111-8111-111111111111";
    String b = "22222222-2222-4222-8222-222222222222";
    assertTrue(idsSvc.saveAnswer(dbA, new EloSyncDecision(a, b, "same", 200, null)));
    assertFalse(idsSvc.saveAnswer(dbA, new EloSyncDecision(b, a, "different", 100, null)));
    assertTrue(idsSvc.getAnswers(dbA).get(0).isSame());
    assertTrue(idsSvc.saveAnswer(dbA, new EloSyncDecision(b, a, "different", 300, null)));
    assertFalse(idsSvc.getAnswers(dbA).get(0).isSame());
  }

  /** The driver id a name races as in the synced race with this name, on this PC. */
  private String syncedDriverIdIn(DatabaseContext db, String raceName, String driverName) {
    for (RaceHistoryRecord r :
        idsSvc.mergeLocalAndSyncedHistory(
            db, DatabaseService.getInstance().getRaceHistory(db, false))) {
      if (r.getId() == null || !r.getId().startsWith("sync-")) continue;
      if (!raceName.equals(r.getModel().getName())) continue;
      for (RaceParticipant p : r.getDrivers()) {
        if (p.getDriver() != null && driverName.equals(p.getDriver().getName())) {
          return p.getDriver().getEntityId();
        }
      }
    }
    return null;
  }

  // ------------------------------------------------- sharing "Same person?" answers (#1328)

  /** Two Daves at two tracks: Track A has Dave "Dave", Track B its own Dave "Speedy". */
  private String[] twoDaves() throws Exception {
    idsConfigure();
    String idDaveA = GlobalIds.newUid();
    String idDaveB = GlobalIds.newUid();
    Driver daveA = new Driver("Dave", "Dave", idDaveA, null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(daveA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday", daveA, 1, bobA, 2));
    Driver daveB = new Driver("Dave", "Speedy", idDaveB, null);
    Driver charlieB = new Driver("Charlie", "Chuck", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(daveB);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(charlieB);
    new SqliteRepository<>(dbB, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hB1", 2000L, "Saturday", daveB, 1, charlieB, 2));
    return new String[] {idDaveA, idDaveB};
  }

  @Test
  public void anAnswerGivenOnOnePcReachesTheOtherByUsbFile() throws Exception {
    String[] uids = twoDaves();
    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));
    idsSvc.answer(dbB, uids[1], uids[0], true);

    EloSyncBundle fromB = idsSvc.buildExportBundle(dbB, false, false);
    assertEquals(1, fromB.getDecisions().size());
    idsSvc.importBundle(dbA, fromB);

    assertEquals(1, idsSvc.getAnswers(dbA).size());
    assertEquals(
        "Track A now knows B's Dave is its Dave",
        uids[0],
        syncedDriverIdIn(dbA, "Saturday", "Dave"));
    assertTrue(
        "and isn't asked again",
        idsSvc.findDriverConflicts(dbA, idsSvc.getSyncedDrivers(dbA)).isEmpty());
  }

  @Test
  public void anOlderAnswerFromAnotherPcDoesNotUndoANewerOneHere() throws Exception {
    String[] uids = twoDaves();
    idsSvc.importBundle(dbA, idsSvc.buildExportBundle(dbB, false, false));
    idsSvc.saveAnswer(dbA, new EloSyncDecision(uids[0], uids[1], "same", 500, null));

    EloSyncBundle stale = idsSvc.buildExportBundle(dbB, false, false);
    stale.setDecisions(
        Collections.singletonList(new EloSyncDecision(uids[0], uids[1], "different", 100, null)));
    idsSvc.importBundle(dbA, stale);

    assertTrue(idsSvc.getAnswers(dbA).get(0).isSame());
    assertEquals(uids[0], syncedDriverIdIn(dbA, "Saturday", "Dave"));
  }

  @Test
  public void anAnswerWithoutRealIdsIsIgnored() throws Exception {
    twoDaves();
    EloSyncBundle bad = new EloSyncBundle();
    bad.setDecisions(
        Arrays.asList(
            new EloSyncDecision(
                "not-an-id", "11111111-1111-4111-8111-111111111111", "same", 1, null),
            new EloSyncDecision(
                "11111111-1111-4111-8111-111111111111",
                "11111111-1111-4111-8111-111111111111",
                "same",
                1,
                null)));
    idsSvc.importBundle(dbA, bad);
    assertTrue(idsSvc.getAnswers(dbA).isEmpty());
  }

  @Test
  public void theCloudSyncSendsAnswersEvenWithoutNewRacesAndLearnsTheHubsAnswers()
      throws Exception {
    String[] uids = twoDaves();
    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));
    idsSvc.answer(dbB, uids[1], uids[0], true);
    String fromOtherPc =
        new ObjectMapper()
            .writeValueAsString(
                new EloSyncDecision(
                    "44444444-4444-4444-8444-444444444444",
                    "55555555-5555-4555-8555-555555555555",
                    "different",
                    700,
                    null));

    List<String> pushed = new ArrayList<>();
    HttpTransport hub =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String key, String trackId, String body) {
            pushed.add(url + " " + body);
            return new HttpResponse(200, "{\"ok\":true}");
          }

          @Override
          public HttpResponse getJson(String url, String key, String trackId) {
            return new HttpResponse(
                200, "{\"schema_version\":1,\"races\":[],\"decisions\":[" + fromOtherPc + "]}");
          }
        };
    EloSyncService cloud = new EloSyncService(hub);
    cloud.backgroundSyncs = false;
    cloud.saveSyncConfig(
        dbB,
        EloSyncConfig.defaults()
            .withSettings(
                true,
                true,
                "https://hub.example.test",
                "austin-club",
                "Austin Club",
                "trk-b",
                "Track B",
                "secret",
                "",
                true));
    cloud.buildExportBundle(dbB, true, true); // nothing new to send but the answer

    cloud.syncWithCloud(dbB, false);

    String sync = null;
    for (String p : pushed) {
      if (p.contains("/sync ")) sync = p;
    }
    assertNotNull("pushed although there were no new races", sync);
    assertTrue(sync, sync.contains("\"decisions\""));
    assertTrue(sync, sync.contains(uids[0]));
    assertEquals("learned the hub's answer too", 2, cloud.getAnswers(dbB).size());
  }

  @Test
  public void theStatusListsLinkedDriversForUnlinking() throws Exception {
    idsConfigure();
    String idAllyA = GlobalIds.newUid();
    String idAllyB = GlobalIds.newUid();
    Driver allyA = new Driver("Alice Sprint", "Ally", idAllyA, null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(allyA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday", allyA, 1, bobA, 2));
    new SqliteRepository<>(dbB, "drivers", Driver.class)
        .save(new Driver("Alice Sprint", "Ally", idAllyB, null));
    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));
    assertTrue(
        "nothing linked before an answer", idsSvc.getSyncStatus(dbB).getLinkedPeople().isEmpty());
    idsSvc.answer(dbB, idAllyB, idAllyA, true);

    List<EloSyncService.DriverLink> links = idsSvc.getSyncStatus(dbB).getLinkedPeople();
    assertEquals(1, links.size());
    assertEquals(idAllyB, links.get(0).getUidA());
    assertEquals(idAllyA, links.get(0).getUidB());
    assertTrue(links.get(0).isHereA());
    assertEquals("Alice Sprint", links.get(0).getNameB());

    idsSvc.answer(dbB, links.get(0).getUidA(), links.get(0).getUidB(), false);
    assertTrue("unlinked", idsSvc.getSyncStatus(dbB).getLinkedPeople().isEmpty());
  }

  @Test
  public void aNewAnswerAlwaysWinsOverTheStoredOneEvenInTheSameMillisecond() {
    idsConfigure();
    String a = "11111111-1111-4111-8111-111111111111";
    String b = "22222222-2222-4222-8222-222222222222";
    long future = System.currentTimeMillis() + 60_000;
    idsSvc.saveAnswer(dbA, new EloSyncDecision(a, b, "same", future, null));

    EloSyncDecision unlink = idsSvc.answer(dbA, b, a, false);

    assertTrue("later than the stored answer", unlink.getAt() > future);
    assertFalse(idsSvc.getAnswers(dbA).get(0).isSame());
    for (int i = 0; i < 20; i++) {
      idsSvc.answer(dbA, a, b, i % 2 == 0);
      assertEquals(i % 2 == 0, idsSvc.getAnswers(dbA).get(0).isSame());
    }
  }

  // ----------------------------------------------- linking by Club Sync id (#1328)

  /** Track A's Alice and Bob race; Track B has its own Alice; Track B imports A's race. */
  private String[] twoAlices() throws Exception {
    idsConfigure();
    String idAllyA = GlobalIds.newUid();
    String idAllyB = GlobalIds.newUid();
    String idCleoB = GlobalIds.newUid();
    Driver allyA = new Driver("Alice Sprint", "Ally", idAllyA, null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(allyA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday", allyA, 1, bobA, 2));
    new SqliteRepository<>(dbB, "drivers", Driver.class)
        .save(new Driver("Alice Sprint", "Ally", idAllyB, null));
    new SqliteRepository<>(dbB, "drivers", Driver.class)
        .save(new Driver("Cleo", "Cleo", idCleoB, null));
    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));
    return new String[] {idAllyA, idAllyB, idCleoB};
  }

  @Test
  public void aDriverShowsItsClubSyncId() throws Exception {
    String[] ids = twoAlices();
    EloSyncService.DriverClubId view = idsSvc.driverClubId(dbB, ids[1]);
    assertEquals(ids[1], view.getUid());
    assertTrue(view.isSyncEnabled());
    assertTrue("nothing linked yet", view.getLinks().isEmpty());
    assertNull(idsSvc.driverClubId(dbB, "no-such-driver"));
  }

  @Test
  public void aPastedIdIsLookedUpBeforeLinking() throws Exception {
    String[] ids = twoAlices();
    EloSyncService.ClubPerson alice = idsSvc.lookupPerson(dbB, ids[0]);
    assertEquals("Alice Sprint", alice.getName());
    assertEquals("Ally", alice.getNickname());
    assertFalse(alice.isHere());
    assertTrue(idsSvc.lookupPerson(dbB, ids[2]).isHere());
    assertNull(idsSvc.lookupPerson(dbB, "99999999-9999-4999-8999-999999999999"));
  }

  @Test
  public void pastingTheOtherPcsIdLinksTheDriverForTheWholeClub() throws Exception {
    String[] ids = twoAlices();
    String aliceOnA = ids[0];

    EloSyncService.DriverClubId view = idsSvc.linkDriver(dbB, ids[1], " " + aliceOnA + " ");

    assertEquals(1, view.getLinks().size());
    assertEquals(aliceOnA, view.getLinks().get(0).getUid());
    assertEquals(ids[1], syncedDriverIdIn(dbB, "Friday", "Alice Sprint"));
    assertTrue(
        "answered, so no question",
        idsSvc.findDriverConflicts(dbB, idsSvc.getSyncedDrivers(dbB)).isEmpty());
    // It's a "Same person" answer, so it goes to the club's other PCs like any answer.
    assertTrue(idsSvc.getAnswers(dbB).get(0).isSame());
    assertFalse(idsSvc.buildExportBundle(dbB, true, false).getDecisions().isEmpty());

    // Unlink is a "different" answer for that pair.
    idsSvc.answer(dbB, view.getUid(), aliceOnA, false);
    assertTrue(idsSvc.driverClubId(dbB, ids[1]).getLinks().isEmpty());
  }

  @Test
  public void aWrongIdNeverLinksAnything() throws Exception {
    String[] ids = twoAlices();
    String[][] wrong = {
      {"no-such-driver", ids[0]},
      {ids[1], "not-an-id"},
      {ids[1], ids[1]},
      {ids[1], "99999999-9999-4999-8999-999999999999"},
      {ids[1], ids[2]},
    };
    for (String[] w : wrong) {
      try {
        idsSvc.linkDriver(dbB, w[0], w[1]);
        fail("linked " + w[0] + " to " + w[1]);
      } catch (IllegalArgumentException expected) {
      }
    }
    assertTrue(idsSvc.getAnswers(dbB).isEmpty());
  }

  // ------------------------------------------------------- stable keys on the website (#1328)

  @Test
  public void bothPcsSendTheSameWebsiteKeyForTheSameDriver() throws Exception {
    idsConfigure();
    String idAllyA = GlobalIds.newUid();
    String idAllyB = GlobalIds.newUid();
    Driver allyA = new Driver("Alice Sprint", "Ally", idAllyA, null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(allyA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hA1", 1000L, "Friday", allyA, 1, bobA, 2));
    Driver allyB = new Driver("Alice Sprint", "Ally", idAllyB, null);
    Driver cleoB = new Driver("Cleo", "Cleo", GlobalIds.newUid(), null);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(allyB);
    new SqliteRepository<>(dbB, "drivers", Driver.class).save(cleoB);
    new SqliteRepository<>(dbB, "race_history", RaceHistoryRecord.class)
        .save(makeLocalRace("hB1", 2000L, "Saturday", allyB, 1, cleoB, 2));
    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, false, false));
    idsSvc.importBundle(dbA, idsSvc.buildExportBundle(dbB, false, false));
    // One PC answers that the two Allys are one person; the other gets the answer by USB file.
    idsSvc.answer(dbA, idAllyA, idAllyB, true);
    idsSvc.importBundle(dbB, idsSvc.buildExportBundle(dbA, true, false));

    String keyOnA = publishedKey(dbA, "trk-a", "Ally");
    String keyOnB = publishedKey(dbB, "trk-b", "Ally");

    assertNotNull(keyOnA);
    assertEquals("the same driver page on the website, whichever PC syncs", keyOnA, keyOnB);
    assertNotEquals(keyOnA, publishedKey(dbA, "trk-a", "Bobby"));

    // Both PCs list both Allys' global ids, so the website finds all of her laps.
    JsonNode uidsOnA = publishedDriver(dbA, "trk-a", "Ally").path("uids");
    assertEquals(2, uidsOnA.size());
    assertEquals(uidsOnA, publishedDriver(dbB, "trk-b", "Ally").path("uids"));
  }

  private String publishedKey(DatabaseContext db, String trackId, String display) throws Exception {
    JsonNode d = publishedDriver(db, trackId, display);
    return d != null ? d.path("key").asText() : null;
  }

  /** Runs a cloud sync against a stub hub and returns the driver the ratings snapshot names. */
  private JsonNode publishedDriver(DatabaseContext db, String trackId, String display)
      throws Exception {
    List<String> ratings = new ArrayList<>();
    HttpTransport hub =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String key, String track, String body) {
            if (url.endsWith("/ratings")) ratings.add(body);
            return new HttpResponse(200, "{\"ok\":true}");
          }

          @Override
          public HttpResponse getJson(String url, String key, String track) {
            return new HttpResponse(200, "{\"schema_version\":1,\"races\":[]}");
          }
        };
    EloSyncService cloud = new EloSyncService(hub);
    cloud.backgroundSyncs = false;
    cloud.saveSyncConfig(
        db,
        EloSyncConfig.defaults()
            .withSettings(
                true,
                true,
                "https://hub.example.test",
                "austin-club",
                "Austin Club",
                trackId,
                "Track",
                "secret",
                "",
                true));
    cloud.syncWithCloud(db, false);
    assertEquals(1, ratings.size());
    for (JsonNode d : new ObjectMapper().readTree(ratings.get(0)).path("drivers")) {
      if (display.equals(d.path("display").asText())) return d;
    }
    return null;
  }

  // ------------------------------------------------------- race data for the website (#1328)

  private void oneRaceOnA() {
    idsConfigure();
    Driver allyA = new Driver("Alice Sprint", "Ally", "dA1", null);
    Driver bobA = new Driver("Bob Turbo", "Bobby", "dA2", null);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(allyA);
    new SqliteRepository<>(dbA, "drivers", Driver.class).save(bobA);
    RaceHistoryRecord rec = makeLocalRace("hA1", 1000L, "Friday", allyA, 1, bobA, 2);
    com.antigravity.race.DriverHeatData lane0 =
        new com.antigravity.race.DriverHeatData(rec.getDrivers().get(0));
    lane0.addLap(5.0, false, true);
    lane0.addLap(4.9, false, true);
    rec.setHeats(
        new ArrayList<>(
            Arrays.asList(new com.antigravity.race.Heat(1, Arrays.asList(lane0), false))));
    new SqliteRepository<>(dbA, "race_history", RaceHistoryRecord.class).save(rec);
  }

  @Test
  public void anExportedRaceHasItsTotalsButNoLapTimesUnlessSwitchedOn() throws Exception {
    oneRaceOnA();
    assertFalse("off by default", idsSvc.isSendLapTimes(dbA));

    SyncedRace off = idsSvc.buildExportBundle(dbA, false, false).getRaces().get(0);
    assertEquals(1, off.getStatsVersion());
    assertNotNull(off.getFormat());
    assertNotNull(off.getEntries().get(0).getStats());
    assertTrue(off.getHeats().isEmpty());

    idsSvc.setSendLapTimes(dbA, true);
    SyncedRace on = idsSvc.buildExportBundle(dbA, false, false).getRaces().get(0);
    assertEquals(2, on.getStatsVersion());
    assertEquals(Arrays.asList(5000L, 4900L), on.getHeats().get(0).getLanes().get(0).getLapsMs());
  }

  @Test
  public void usbImportKeepsLapTimes() throws Exception {
    oneRaceOnA();
    idsSvc.setSendLapTimes(dbA, true);
    EloSyncBundle bundle = idsSvc.buildExportBundle(dbA, false, false);
    assertFalse(bundle.getRaces().get(0).getHeats().isEmpty());

    idsSvc.importBundle(dbB, bundle);

    SyncedRace kept = idsSvc.getSyncedRaces(dbB).get(0);
    assertEquals(Arrays.asList(5000L, 4900L), kept.getHeats().get(0).getLanes().get(0).getLapsMs());
    assertNotNull("the totals stay", kept.getEntries().get(0).getStats());
  }

  @Test
  public void allRacesAreSentOnceMoreWhenThereIsNewRaceData() throws Exception {
    oneRaceOnA();
    List<Integer> pushedRaces = new ArrayList<>();
    HttpTransport hub =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String key, String track, String body) {
            if (url.endsWith("/sync")) {
              try {
                pushedRaces.add(new ObjectMapper().readTree(body).path("races").size());
              } catch (Exception e) {
                throw new IllegalStateException(e);
              }
            }
            return new HttpResponse(200, "{\"ok\":true}");
          }

          @Override
          public HttpResponse getJson(String url, String key, String track) {
            return new HttpResponse(200, "{\"schema_version\":1,\"races\":[]}");
          }
        };
    EloSyncService cloud = new EloSyncService(hub);
    cloud.backgroundSyncs = false;
    cloud.saveSyncConfig(
        dbA,
        EloSyncConfig.defaults()
            .withSettings(
                true,
                true,
                "https://hub.example.test",
                "austin-club",
                "Austin Club",
                "trk-a",
                "Track A",
                "secret",
                "",
                true));
    cloud.buildExportBundle(dbA, false, true); // already uploaded before this version

    cloud.syncWithCloud(dbA, false);
    cloud.syncWithCloud(dbA, false);
    cloud.setSendLapTimes(dbA, true);
    cloud.syncWithCloud(dbA, false);

    assertEquals(
        "sent again once for the totals, then nothing, then once more for the lap times",
        Arrays.asList(1, 1),
        pushedRaces);
  }

  @Test
  public void theStatusSaysWhetherLapTimesAreShared() {
    idsConfigure();
    assertFalse(idsSvc.getSyncStatus(dbA).isSendLapTimes());
    idsSvc.setSendLapTimes(dbA, true);
    assertTrue(idsSvc.getSyncStatus(dbA).isSendLapTimes());
  }

  @Test
  public void uploadsToTheHubMayTakeLongerThanReads() {
    // The hub saves one GitHub commit per race, so a relay of 10 races ran past the read limit.
    assertEquals(EloSyncService.UPLOAD_READ_TIMEOUT_MS, EloSyncService.readTimeoutFor("POST"));
    assertEquals(EloSyncService.READ_TIMEOUT_MS, EloSyncService.readTimeoutFor("GET"));
    // Room for a big USB file: at about 1.5 s a race, a minute is about 40 races.
    assertTrue(EloSyncService.UPLOAD_READ_TIMEOUT_MS >= 60000);
  }
}
