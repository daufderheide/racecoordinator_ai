package com.antigravity.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.ServerConfigService;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.util.Arrays;
import java.util.UUID;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class GlobalIdsTest {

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
  public void aNewDriverWithoutEntityIdGetsAUuid() throws Exception {
    Driver driver = new Driver.Builder().withName("Dave").withNickname("Dave").build();
    drivers.save(driver);
    assertTrue("a UUID, got " + driver.getEntityId(), GlobalIds.isValid(driver.getEntityId()));
    assertEquals(driver.getEntityId(), drivers.findByEntityId(driver.getEntityId()).getEntityId());
  }

  @Test
  public void switchingToADatabaseMigratesLegacyIds() throws Exception {
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    db.switchDatabase("club");
    String expected = GlobalIds.derivedUid(db, "drivers", "1");
    assertEquals(expected, drivers.findByEntityId(expected).getEntityId());
  }

  @Test
  public void uidOfFindsUuidOrDerivedIdAndSkipsSyntheticIds() throws Exception {
    String uuid = GlobalIds.newUid();
    Driver saved = new Driver("Dave", "Dave", uuid, null);
    drivers.save(saved);
    assertEquals(uuid, GlobalIds.uidOf(db, "drivers", saved));

    Driver deleted = new Driver("Gone", "Gone", "9", null);
    assertEquals(
        "a deleted legacy driver still gets the same fixed id every time",
        GlobalIds.derivedUid(db, "drivers", "9"),
        GlobalIds.uidOf(db, "drivers", deleted));
    assertNull(
        GlobalIds.uidOf(db, "drivers", new Driver("Empty", "Empty", Driver.EMPTY_DRIVER_ID, null)));
    assertNull(GlobalIds.uidOf(db, "drivers", null));
  }

  @Test
  public void findByEntityIdMatchesUuidsCaseInsensitively() {
    String uuid = GlobalIds.newUid();
    Driver d = new Driver("Dave", "Dave", uuid.toLowerCase(), null);
    assertEquals(d, GlobalIds.findByEntityId(Arrays.asList(d), uuid.toUpperCase()));
    assertNull(GlobalIds.findByEntityId(Arrays.asList(d), null));
  }

  @Test
  public void theDatabaseIdStaysTheSame() {
    String first = GlobalIds.databaseUid(db);
    assertTrue(GlobalIds.isValid(first));
    assertEquals(first, GlobalIds.databaseUid(db));
  }

  @Test
  public void aBackupAndRestoreKeepsTheIds() throws Exception {
    String d1 = GlobalIds.newUid();
    drivers.save(new Driver("Dave", "Dave", d1, null));
    String dbUid = GlobalIds.databaseUid(db);

    ByteArrayOutputStream backup = new ByteArrayOutputStream();
    db.exportDatabase("club", backup);
    db.importDatabase("restored", new ByteArrayInputStream(backup.toByteArray()));

    assertEquals("restored", db.getCurrentDatabaseName());
    assertEquals(d1, drivers.findByEntityId(d1).getEntityId());
    assertEquals(dbUid, GlobalIds.databaseUid(db));
    assertFalse(drivers.findRawJsonByEntityId(d1).contains("\"uid\""));
  }

  @Test
  public void nameBasedIdsFollowTheStandard() {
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
