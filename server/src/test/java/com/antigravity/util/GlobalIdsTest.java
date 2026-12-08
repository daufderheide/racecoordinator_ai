package com.antigravity.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.models.Theme;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.ServerConfigService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.util.UUID;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class GlobalIdsTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private Path tempDir;
  private DatabaseContext db;
  private SqliteRepository<Driver> drivers;

  @Before
  public void setUp() throws Exception {
    tempDir = Files.createTempDirectory("global_ids_");
    db = new DatabaseContext("club", null, tempDir.toAbsolutePath() + File.separator);
    drivers = new SqliteRepository<>(db, "drivers", Driver.class);
  }

  @After
  public void tearDown() throws Exception {
    System.clearProperty("app.data.dir");
    if (db != null && db.getConnection() != null) {
      db.getConnection().close();
    }
  }

  private String storedUid(String table, String entityId) throws Exception {
    String json = new SqliteRepository<>(db, table, Driver.class).findRawJsonByEntityId(entityId);
    return MAPPER.readTree(json).path("uid").asText(null);
  }

  private void putRawRow(String table, String entityId, String json) throws Exception {
    db.ensureTable(table);
    try (PreparedStatement ps =
        db.getConnection()
            .prepareStatement(
                "INSERT INTO "
                    + table
                    + " (entity_id, sequence_id, json_data) VALUES (?, NULL, ?)")) {
      ps.setString(1, entityId);
      ps.setString(2, json);
      ps.executeUpdate();
    }
  }

  @Test
  public void aNewDriverGetsAGlobalId() throws Exception {
    drivers.save(new Driver("Dave", "Dave", "1", null));
    String uid = storedUid("drivers", "1");
    assertTrue("a UUID, got " + uid, GlobalIds.isValid(uid));
    assertEquals(uid, drivers.findByEntityId("1").getUid());
  }

  @Test
  public void anEditKeepsTheGlobalIdEvenWhenTheModelDoesNotCarryIt() throws Exception {
    drivers.save(new Driver("Dav", "Dav", "1", null));
    String uid = storedUid("drivers", "1");

    Driver renamed = Driver.Builder.from(drivers.findByEntityId("1")).withName("Dave").build();
    drivers.save(renamed);
    drivers.save(new Driver("Dave", "Speedy", "1", null));

    assertEquals(uid, storedUid("drivers", "1"));
    assertEquals("Dave", drivers.findByEntityId("1").getName());
  }

  @Test
  public void theStoredGlobalIdWinsOverADifferentOneInAnEdit() throws Exception {
    drivers.save(new Driver("Dave", "Dave", "1", null));
    String uid = storedUid("drivers", "1");
    Driver other =
        MAPPER.readValue(
            "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\",\"uid\":\""
                + UUID.randomUUID()
                + "\"}",
            Driver.class);
    drivers.save(other);
    assertEquals(uid, storedUid("drivers", "1"));
  }

  @Test
  public void aCopyWithSomeoneElsesGlobalIdGetsItsOwn() throws Exception {
    drivers.save(new Driver("Dave", "Dave", "1", null));
    String uid = storedUid("drivers", "1");
    Driver copy =
        MAPPER.readValue(
            "{\"@id\":1,\"entity_id\":\"2\",\"name\":\"Dave (copy)\",\"uid\":\"" + uid + "\"}",
            Driver.class);
    drivers.save(copy);
    String copyUid = storedUid("drivers", "2");
    assertTrue(GlobalIds.isValid(copyUid));
    assertNotEquals(uid, copyUid);
  }

  @Test
  public void aNewRowKeepsAnUnusedGlobalIdItBrings() throws Exception {
    String imported = UUID.randomUUID().toString();
    Driver fromOtherPc =
        MAPPER.readValue(
            "{\"@id\":1,\"entity_id\":\"5\",\"name\":\"Ally\",\"uid\":\""
                + imported.toUpperCase()
                + "\"}",
            Driver.class);
    drivers.save(fromOtherPc);
    assertEquals(imported, storedUid("drivers", "5"));
  }

  @Test
  public void aBrokenGlobalIdIsReplaced() throws Exception {
    Driver broken =
        MAPPER.readValue(
            "{\"@id\":1,\"entity_id\":\"5\",\"name\":\"Ally\",\"uid\":\"not-a-uuid\"}",
            Driver.class);
    drivers.save(broken);
    String uid = storedUid("drivers", "5");
    assertTrue(GlobalIds.isValid(uid));
  }

  @Test
  public void tablesWithoutRaceDataGetNoGlobalId() throws Exception {
    SqliteRepository<Theme> themes = new SqliteRepository<>(db, "themes", Theme.class);
    putRawRow("themes", "t1", "{\"entity_id\":\"t1\",\"name\":\"Dark\"}");
    themes.save(themes.findByEntityId("t1"));
    String json = themes.findRawJsonByEntityId("t1");
    assertTrue("no uid in " + json, MAPPER.readTree(json).path("uid").isMissingNode());
    assertEquals(0, GlobalIds.backfill(db));
  }

  @Test
  public void backfillGivesOldRowsTheirFixedIdOnce() throws Exception {
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    putRawRow("tracks", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Oval\"}");
    putRawRow("cars", "1", "{broken json");

    assertEquals(2, GlobalIds.backfill(db));
    assertEquals(0, GlobalIds.backfill(db));

    String driverUid = storedUid("drivers", "1");
    assertEquals(GlobalIds.derivedUid(db, "drivers", "1"), driverUid);
    assertNotEquals(
        "the same entity id in another table is another thing",
        driverUid,
        storedUid("tracks", "1"));
  }

  @Test
  public void anOldRowThatIsEditedBeforeTheBackfillGetsTheSameFixedId() throws Exception {
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    drivers.save(new Driver("Dave", "Speedy", "1", null));
    assertEquals(GlobalIds.derivedUid(db, "drivers", "1"), storedUid("drivers", "1"));
  }

  @Test
  public void switchingToADatabaseFillsInMissingIds() throws Exception {
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    db.switchDatabase("club");
    assertEquals(GlobalIds.derivedUid(db, "drivers", "1"), storedUid("drivers", "1"));
  }

  @Test
  public void uidOfFindsTheIdOfACopyInsideOldHistory() throws Exception {
    drivers.save(new Driver("Dave", "Dave", "1", null));
    String uid = storedUid("drivers", "1");
    Driver copyWithoutUid = new Driver("Dave", "Dave", "1", null);
    assertNull(copyWithoutUid.getUid());
    assertEquals(
        "found through the stored row", uid, GlobalIds.uidOf(db, "drivers", copyWithoutUid));

    Driver deleted = new Driver("Gone", "Gone", "9", null);
    assertEquals(
        "a deleted driver still gets the same fixed id every time",
        GlobalIds.derivedUid(db, "drivers", "9"),
        GlobalIds.uidOf(db, "drivers", deleted));
    assertNull(GlobalIds.uidOf(db, "drivers", null));
  }

  @Test
  public void theDatabaseIdStaysTheSame() {
    String first = GlobalIds.databaseUid(db);
    assertTrue(GlobalIds.isValid(first));
    assertEquals(first, GlobalIds.databaseUid(db));
  }

  @Test
  public void renewGivesEveryRowANewId() throws Exception {
    drivers.save(new Driver("Dave", "Dave", "1", null));
    String before = storedUid("drivers", "1");
    String dbBefore = GlobalIds.databaseUid(db);

    assertEquals(1, GlobalIds.renew(db));

    assertNotEquals(dbBefore, GlobalIds.databaseUid(db));
    assertNotEquals(before, storedUid("drivers", "1"));
    assertEquals(GlobalIds.derivedUid(db, "drivers", "1"), storedUid("drivers", "1"));
  }

  @Test
  public void aBackupAndRestoreKeepsTheIds() throws Exception {
    drivers.save(new Driver("Dave", "Dave", "1", null));
    String uid = storedUid("drivers", "1");
    String dbUid = GlobalIds.databaseUid(db);

    ByteArrayOutputStream backup = new ByteArrayOutputStream();
    db.exportDatabase("club", backup);
    db.importDatabase("restored", new ByteArrayInputStream(backup.toByteArray()));

    assertEquals("restored", db.getCurrentDatabaseName());
    assertEquals(uid, storedUid("drivers", "1"));
    assertEquals(dbUid, GlobalIds.databaseUid(db));
  }

  @Test
  public void nameBasedIdsFollowTheStandard() {
    // RFC 4122 / RFC 9562 example: version 5 of "www.example.com" in the DNS namespace.
    UUID dns = UUID.fromString("6ba7b810-9dad-11d1-80b4-00c04fd430c8");
    assertEquals(
        "2ed6657d-e927-568b-95e1-2665a8aea6a2",
        GlobalIds.nameUuidV5(dns, "www.example.com").toString());
  }

  @Test
  public void thisPcKeepsItsInstallationId() throws Exception {
    System.setProperty("app.data.dir", tempDir.toAbsolutePath().toString());
    String first = new ServerConfigService().getInstallationId();
    assertTrue(GlobalIds.isValid(first));
    assertEquals(first, new ServerConfigService().getInstallationId());
    assertEquals(
        first,
        new String(Files.readAllBytes(tempDir.resolve("installation_id.txt")), "UTF-8").trim());
  }
}
