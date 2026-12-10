package com.antigravity.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Car;
import com.antigravity.models.Driver;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Team;
import com.antigravity.models.Track;
import com.antigravity.race.RaceParticipant;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.ServerConfigService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.UUID;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class ResultIdsTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private Path tempDir;
  private DatabaseContext db;
  private SqliteRepository<RaceHistoryRecord> results;

  @Before
  public void setUp() throws Exception {
    tempDir = Files.createTempDirectory("result_ids_");
    db = new DatabaseContext("club", null, tempDir.toAbsolutePath() + File.separator);
    results = new SqliteRepository<>(db, "race_history", RaceHistoryRecord.class);
    putRawRow("drivers", "1", "{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Dave\"}");
    putRawRow("drivers", "2", "{\"@id\":1,\"entity_id\":\"2\",\"name\":\"Ally\"}");
    putRawRow("races", "3", "{\"entity_id\":\"3\",\"name\":\"Club Night\"}");
    putRawRow("tracks", "1", "{\"entity_id\":\"1\",\"name\":\"Oval\"}");
    putRawRow("teams", "4", "{\"entity_id\":\"4\",\"name\":\"Red\"}");
    putRawRow("cars", "7", "{\"entity_id\":\"7\",\"name\":\"GT\"}");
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

  private JsonNode savedResult(String id) throws Exception {
    return MAPPER.readTree(results.findRawJsonByEntityId(id));
  }

  private RaceHistoryRecord legacyResult(String id) throws Exception {
    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId(id);
    rec.setModel(new Race.Builder().withEntityId("3").withName("Club Night").build());
    rec.setTrack(
        MAPPER.readValue("{\"@id\":1,\"entity_id\":\"1\",\"name\":\"Oval\"}", Track.class));

    RaceParticipant dave = new RaceParticipant(new Driver("Dave", "Dave", "1", null));
    dave.setCar(MAPPER.readValue("{\"@id\":1,\"entity_id\":\"7\",\"name\":\"GT\"}", Car.class));
    RaceParticipant gone = new RaceParticipant(new Driver("Gone", "Gone", "9", null));
    RaceParticipant empty = new RaceParticipant(new Driver("", "", Driver.EMPTY_DRIVER_ID, null));
    RaceParticipant red =
        new RaceParticipant(new Team("Red", null, new ArrayList<>(Arrays.asList("2")), "4", null));
    red.setTeamDrivers(new ArrayList<>(Arrays.asList(new Driver("Ally", "Ally", "2", null))));
    rec.setDrivers(new ArrayList<>(Arrays.asList(dave, gone, empty, red)));
    return rec;
  }

  private static JsonNode participant(JsonNode result, int i) {
    return result.path("drivers").get(i);
  }

  @Test
  public void oldResultsAndCopiesAreMigratedOnceWhenTheDatabaseOpens() throws Exception {
    String oldJson = MAPPER.writeValueAsString(legacyResult("old-1"));
    putRawRow("race_history", "old-1", oldJson);
    String existingUuid = UUID.randomUUID().toString();
    putRawRow("race_history", existingUuid, MAPPER.writeValueAsString(legacyResult(existingUuid)));

    db.switchDatabase("club");

    String migratedOldId = GlobalIds.derivedUid(db, "race_history", "old-1");
    JsonNode old = savedResult(migratedOldId);
    assertEquals(migratedOldId, old.path("_id").asText());
    assertTrue(old.path("uid").isMissingNode());

    assertEquals(
        GlobalIds.derivedUid(db, "races", "3"), old.path("model").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "tracks", "1"), old.path("track").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "drivers", "1"),
        participant(old, 0).path("driver").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "cars", "7"),
        participant(old, 0).path("car").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "drivers", "9"),
        participant(old, 1).path("driver").path("entity_id").asText());
    assertEquals(
        Driver.EMPTY_DRIVER_ID, participant(old, 2).path("driver").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "teams", "4"),
        participant(old, 3).path("team").path("entity_id").asText());
    assertEquals(
        "t_" + GlobalIds.derivedUid(db, "teams", "4"),
        participant(old, 3).path("driver").path("entity_id").asText());
    assertEquals(
        GlobalIds.derivedUid(db, "drivers", "2"),
        participant(old, 3).path("teamDrivers").get(0).path("entity_id").asText());

    assertEquals(existingUuid, savedResult(existingUuid).path("_id").asText());
    assertEquals("nothing left to do", 0, GlobalIds.migrate(db));
  }

  @Test
  public void demoResultsAreMigratedToo() throws Exception {
    SqliteRepository<RaceHistoryRecord> demo =
        new SqliteRepository<>(db, "demo_race_history", RaceHistoryRecord.class);
    putRawRow("demo_race_history", "demo-1", MAPPER.writeValueAsString(legacyResult("demo-1")));

    db.switchDatabase("club");

    String migratedId = GlobalIds.derivedUid(db, "demo_race_history", "demo-1");
    assertEquals(migratedId, demo.findByEntityId(migratedId).getId());
  }

  @Test
  public void otherTablesAreLeftAlone() {
    assertTrue(ResultIds.isResultTable("race_history"));
    assertTrue(ResultIds.isResultTable("demo_race_history"));
    assertFalse(ResultIds.isResultTable("saved_races"));
    assertFalse(ResultIds.isResultTable("drivers"));
  }

  @Test
  public void isRealEntitySkipsPlaceholdersAndClubEntries() {
    assertTrue(ResultIds.isRealEntity(UUID.randomUUID().toString()));
    assertTrue(ResultIds.isRealEntity("12"));
    assertFalse(ResultIds.isRealEntity(null));
    assertFalse(ResultIds.isRealEntity("  "));
    assertFalse(ResultIds.isRealEntity(Driver.EMPTY_DRIVER_ID));
    assertFalse(ResultIds.isRealEntity(Driver.STEP_UP_DRIVER_ID_PREFIX + "0"));
    assertFalse(ResultIds.isRealEntity("club-abc"));
    assertFalse(ResultIds.isRealEntity("sync:1:2"));
  }

  @Test
  public void theResultSaysWhichPcRanIt() throws Exception {
    assertNull("no app config, no id", ResultIds.installationIdOf(db));
    System.setProperty("app.data.dir", tempDir.toAbsolutePath().toString());
    ServerConfigService config = new ServerConfigService();
    DatabaseContext withConfig =
        new DatabaseContext("club2", config, tempDir.toAbsolutePath() + File.separator);
    try {
      assertEquals(config.getInstallationId(), ResultIds.installationIdOf(withConfig));
    } finally {
      withConfig.getConnection().close();
    }
  }
}
