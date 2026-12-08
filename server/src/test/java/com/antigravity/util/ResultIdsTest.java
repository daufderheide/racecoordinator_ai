package com.antigravity.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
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
import java.util.List;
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
    new SqliteRepository<>(db, "drivers", Driver.class).save(new Driver("Dave", "Dave", "1", null));
    new SqliteRepository<>(db, "drivers", Driver.class).save(new Driver("Ally", "Ally", "2", null));
    putRawRow("races", "3", "{\"entity_id\":\"3\",\"name\":\"Club Night\"}");
    putRawRow("tracks", "1", "{\"entity_id\":\"1\",\"name\":\"Oval\"}");
    putRawRow("teams", "4", "{\"entity_id\":\"4\",\"name\":\"Red\"}");
    putRawRow("cars", "7", "{\"entity_id\":\"7\",\"name\":\"GT\"}");
    GlobalIds.backfill(db);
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

  private String stored(String table, String entityId) throws Exception {
    String json = new SqliteRepository<>(db, table, Driver.class).findRawJsonByEntityId(entityId);
    return MAPPER.readTree(json).path("uid").asText(null);
  }

  private JsonNode savedResult(String id) throws Exception {
    return MAPPER.readTree(results.findRawJsonByEntityId(id));
  }

  /** A result as the race leaves it: copies of the setup, track, drivers, team and car. */
  private RaceHistoryRecord result(String id) throws Exception {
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
  public void aResultGetsItsOwnIdAsGlobalId() throws Exception {
    String id = UUID.randomUUID().toString();
    results.save(result(id));
    assertEquals(id, savedResult(id).path("uid").asText());
    assertEquals(id, results.findByEntityId(id).getUid());
  }

  @Test
  public void theCopiesInsideAResultGetTheIdsOfTheirRows() throws Exception {
    String id = UUID.randomUUID().toString();
    results.save(result(id));
    JsonNode saved = savedResult(id);

    assertEquals(stored("races", "3"), saved.path("model").path("uid").asText());
    assertEquals(stored("tracks", "1"), saved.path("track").path("uid").asText());
    assertEquals(stored("drivers", "1"), participant(saved, 0).path("driver").path("uid").asText());
    assertEquals(stored("cars", "7"), participant(saved, 0).path("car").path("uid").asText());
    assertEquals(stored("teams", "4"), participant(saved, 3).path("team").path("uid").asText());
    assertEquals(
        stored("drivers", "2"),
        participant(saved, 3).path("teamDrivers").get(0).path("uid").asText());
  }

  @Test
  public void aDriverWhoIsNoLongerThereGetsTheFixedIdAndAnEmptyLaneNone() throws Exception {
    String id = UUID.randomUUID().toString();
    results.save(result(id));
    JsonNode saved = savedResult(id);
    assertEquals(
        GlobalIds.derivedUid(db, "drivers", "9"),
        participant(saved, 1).path("driver").path("uid").asText());
    assertTrue(participant(saved, 2).path("driver").path("uid").isMissingNode());
  }

  @Test
  public void savingAResultAgainKeepsAllIds() throws Exception {
    String id = UUID.randomUUID().toString();
    results.save(result(id));
    JsonNode first = savedResult(id);
    results.save(result(id));
    assertEquals(first.path("uid"), savedResult(id).path("uid"));
    assertEquals(
        participant(first, 0).path("driver").path("uid"),
        participant(savedResult(id), 0).path("driver").path("uid"));
  }

  @Test
  public void anImportedResultKeepsTheIdItBrings() throws Exception {
    String fromOtherPc = UUID.randomUUID().toString();
    RaceHistoryRecord imported = result(UUID.randomUUID().toString());
    imported.setUid(fromOtherPc);
    imported.setInstallationId("8c5ab0b4-7f3a-4b5e-9d7e-1f2a3b4c5d6e");
    results.save(imported);
    RaceHistoryRecord back = results.findByEntityId(imported.getId());
    assertEquals(fromOtherPc, back.getUid());
    assertEquals("8c5ab0b4-7f3a-4b5e-9d7e-1f2a3b4c5d6e", back.getInstallationId());

    RaceHistoryRecord twice = result(UUID.randomUUID().toString());
    twice.setUid(fromOtherPc);
    results.save(twice);
    assertNotEquals(
        "two results never share an id",
        fromOtherPc,
        results.findByEntityId(twice.getId()).getUid());
  }

  @Test
  public void aResultWithAnOldStyleIdGetsANewGlobalId() throws Exception {
    results.save(result("race-17"));
    assertTrue(GlobalIds.isValid(savedResult("race-17").path("uid").asText()));
  }

  @Test
  public void oldResultsAreStampedOnceWhenTheDatabaseOpens() throws Exception {
    String oldJson = MAPPER.writeValueAsString(result("old-1"));
    putRawRow("race_history", "old-1", oldJson);
    String oldUuid = UUID.randomUUID().toString();
    putRawRow("race_history", oldUuid, MAPPER.writeValueAsString(result(oldUuid)));

    db.switchDatabase("club");

    JsonNode old = savedResult("old-1");
    assertEquals(GlobalIds.derivedUid(db, "race_history", "old-1"), old.path("uid").asText());
    assertEquals(stored("drivers", "1"), participant(old, 0).path("driver").path("uid").asText());
    assertEquals(oldUuid, savedResult(oldUuid).path("uid").asText());
    assertEquals("nothing left to do", 0, ResultIds.backfill(db));
  }

  @Test
  public void demoResultsGetIdsToo() throws Exception {
    SqliteRepository<RaceHistoryRecord> demo =
        new SqliteRepository<>(db, "demo_race_history", RaceHistoryRecord.class);
    String id = UUID.randomUUID().toString();
    demo.save(result(id));
    assertEquals(id, demo.findByEntityId(id).getUid());
  }

  @Test
  public void otherTablesAreLeftAlone() {
    assertTrue(ResultIds.isResultTable("race_history"));
    assertTrue(ResultIds.isResultTable("demo_race_history"));
    assertTrue(!ResultIds.isResultTable("saved_races"));
    assertTrue(!ResultIds.isResultTable("drivers"));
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

  @Test
  public void resultsWithoutCopiesStillGetAnId() throws Exception {
    RaceHistoryRecord bare = new RaceHistoryRecord();
    String id = UUID.randomUUID().toString();
    bare.setId(id);
    List<RaceParticipant> none = new ArrayList<>();
    bare.setDrivers(none);
    results.save(bare);
    assertEquals(id, savedResult(id).path("uid").asText());
  }
}
