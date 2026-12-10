package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Car;
import com.antigravity.models.Driver;
import com.antigravity.models.EloSyncBundle.EntryStats;
import com.antigravity.models.EloSyncBundle.SyncedEntry;
import com.antigravity.models.EloSyncBundle.SyncedHeatLane;
import com.antigravity.models.EloSyncBundle.SyncedRace;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.Lane;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.Track;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.RaceStatistics;
import com.antigravity.repository.SqliteRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.IdentityHashMap;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

/** The race data Club Sync sends for the website (#1328). */
public class EloRaceDataTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private DatabaseContext db;
  private RaceParticipant ally;
  private RaceParticipant bob;
  private Car porsche;

  @Before
  public void setUp() throws Exception {
    Path dir = Files.createTempDirectory("elo_race_data_");
    db = new DatabaseContext("club", null, dir.toAbsolutePath() + File.separator);
    porsche =
        new Car.Builder()
            .withEntityId("c1")
            .withName("Porsche 911 RSR")
            .withBrand("Carrera")
            .withCarClass("GT3")
            .withScale("1/32")
            .withMotor("")
            .build();
    new SqliteRepository<>(db, "cars", Car.class).save(porsche);
    new SqliteRepository<>(db, "drivers", Driver.class)
        .save(new Driver("Ally", "Ally", "d1", null));
  }

  @After
  public void tearDown() throws Exception {
    if (db != null && db.getConnection() != null) db.getConnection().close();
  }

  private static String stored(DatabaseContext db, String table, String id) throws Exception {
    String json = new SqliteRepository<>(db, table, Driver.class).findRawJsonByEntityId(id);
    String entityId = MAPPER.readTree(json).path("entity_id").asText(null);
    return com.antigravity.util.GlobalIds.uidOfEntityId(db, table, entityId);
  }

  /** A timed race on a 2-lane oval: Ally (with the Porsche) beat Bob, one heat. */
  private RaceHistoryRecord race() {
    ally = new RaceParticipant(new Driver("Ally", "Ally", "d1", null));
    ally.setRank(1);
    ally.setTotalLaps(3.5);
    ally.setTotalTime(15.2345);
    ally.setBestLapTime(4.8124);
    ally.setAverageLapTime(5.0);
    ally.setMedianLapTime(4.98);
    ally.setLapsLed(3);
    ally.setCar(porsche);
    bob = new RaceParticipant(new Driver("Bob", "Bob", "d2", null));
    bob.setRank(2);
    bob.setBestLapTime(0.0);

    DriverHeatData a = new DriverHeatData(ally, new Driver("Ally", "Ally", "d1", null));
    a.setLane(0);
    a.addLap(5.12, false, true);
    a.addLap(4.8124, false, true);
    a.addLap(9.5, true, false);
    a.setReactionTime(0.312);
    a.setFalseStarts(1);
    DriverHeatData b = new DriverHeatData(bob);
    b.setLane(1);
    b.addLap(6.0, false, true);
    b.setReactionTime(-1);

    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId("r1");
    rec.setModel(
        new Race.Builder()
            .withEntityId("race-1")
            .withName("Timed GT3")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    180,
                    HeatScoring.HeatRanking.LAP_COUNT,
                    HeatScoring.HeatRankingTiebreaker.FIRST_TO_SET_TIME))
            .withStepUp(0)
            .build());
    rec.setTrack(
        new Track.Builder()
            .name("Oval")
            .entityId("t1")
            .lanes(
                Arrays.asList(
                    new Lane("#ff0000", "#ffffff", 62.4, "l1", null),
                    new Lane("#00ff00", "#000000", 63.1, "l2", null)))
            .build());
    RaceStatistics stats = new RaceStatistics();
    stats.setDurationMillis(180_000);
    stats.setYellowFlagCount(2);
    stats.setRestartCount(1);
    rec.setStatistics(stats);
    rec.setDrivers(new ArrayList<>(Arrays.asList(ally, bob)));
    rec.setHeats(new ArrayList<>(Arrays.asList(new Heat(1, Arrays.asList(a, b), false))));
    return rec;
  }

  private Map<RaceParticipant, SyncedEntry> entries() {
    Map<RaceParticipant, SyncedEntry> m = new IdentityHashMap<>();
    SyncedEntry ea = new SyncedEntry();
    ea.setUid("uid-ally");
    SyncedEntry eb = new SyncedEntry();
    eb.setUid("uid-bob");
    m.put(ally, ea);
    m.put(bob, eb);
    return m;
  }

  @Test
  public void aRaceCarriesItsFormatTrackAndTotals() throws Exception {
    RaceHistoryRecord rec = race();
    Map<RaceParticipant, SyncedEntry> entries = entries();
    SyncedRace sr = new SyncedRace();

    EloRaceData.fill(db, rec, sr, entries, false);

    assertEquals(EloRaceData.VERSION_TOTALS, sr.getStatsVersion());
    assertEquals("timed", sr.getFormat().getFinish());
    assertEquals(Long.valueOf(180), sr.getFormat().getFinishValue());
    assertEquals("RoundRobin", sr.getFormat().getRotation());
    assertEquals(Integer.valueOf(1), sr.getFormat().getHeats());
    assertFalse(sr.getFormat().getTeam());
    assertFalse(sr.getFormat().getStepUp());
    assertEquals("Oval", sr.getTrack().getName());
    assertEquals(Arrays.asList(62.4, 63.1), sr.getTrack().getLaneLengthsFt());
    assertEquals(Long.valueOf(180_000), sr.getDurationMs());
    assertEquals(Integer.valueOf(2), sr.getYellowFlags());
    assertEquals(Integer.valueOf(1), sr.getRestarts());
    assertTrue("no lap times unless switched on", sr.getHeats().isEmpty());

    EntryStats s = entries.get(ally).getStats();
    assertEquals(Double.valueOf(3.5), s.getLaps());
    assertEquals(Long.valueOf(15235), s.getTimeMs());
    assertEquals("seconds become whole milliseconds", Long.valueOf(4812), s.getBestMs());
    assertEquals(Long.valueOf(5000), s.getAvgMs());
    assertEquals(Integer.valueOf(3), s.getLapsLed());
    assertEquals(Integer.valueOf(1), s.getFalseStarts());
    assertEquals(Long.valueOf(312), s.getReactionMs());
    assertNull("no best lap yet is no number", entries.get(bob).getStats().getBestMs());
    assertNull("-1 means no reaction time", entries.get(bob).getStats().getReactionMs());
  }

  @Test
  public void aCarIsSentWithItsGlobalIdButNoPictureOrNotes() throws Exception {
    RaceHistoryRecord rec = race();
    Map<RaceParticipant, SyncedEntry> entries = entries();
    EloRaceData.fill(db, rec, new SyncedRace(), entries, false);

    assertEquals("Porsche 911 RSR", entries.get(ally).getCar().getName());
    assertEquals("GT3", entries.get(ally).getCar().getCarClass());
    assertEquals(stored(db, "cars", "c1"), entries.get(ally).getCar().getUid());
    assertNull("an empty motor is left out", entries.get(ally).getCar().getMotor());
    assertNull(entries.get(bob).getCar());
    JsonNode json = MAPPER.valueToTree(entries.get(ally).getCar());
    assertTrue(json.path("avatarUrl").isMissingNode());
    assertTrue(json.path("notes").isMissingNode());
  }

  @Test
  public void everyLapTimeIsSentWhenSwitchedOn() throws Exception {
    RaceHistoryRecord rec = race();
    Map<RaceParticipant, SyncedEntry> entries = entries();
    SyncedRace sr = new SyncedRace();

    EloRaceData.fill(db, rec, sr, entries, true);

    assertEquals(EloRaceData.VERSION_LAPS, sr.getStatsVersion());
    assertEquals(1, sr.getHeats().size());
    SyncedHeatLane lane = sr.getHeats().get(0).getLanes().get(0);
    assertEquals("uid-ally", lane.getUid());
    assertEquals(Integer.valueOf(0), lane.getLane());
    assertEquals(Arrays.asList(5120L, 4812L, 9500L), lane.getLapsMs());
    assertEquals("drift laps by index", Arrays.asList(2), lane.getDrift());
    assertEquals(Arrays.asList(2), lane.getNoRecord());
    assertEquals(Long.valueOf(312), lane.getReactionMs());
    assertTrue("no per-lap drivers outside team races", lane.getDrivers().isEmpty());
    assertNull("the entry's own car isn't repeated per heat", lane.getCar());
    assertEquals("uid-bob", sr.getHeats().get(0).getLanes().get(1).getUid());
  }

  @Test
  public void theJsonUsesSnakeCaseAndLeavesOutWhatIsUnknown() throws Exception {
    RaceHistoryRecord rec = race();
    Map<RaceParticipant, SyncedEntry> entries = entries();
    SyncedRace sr = new SyncedRace();
    EloRaceData.fill(db, rec, sr, entries, true);

    JsonNode race = MAPPER.valueToTree(sr);
    assertEquals(2, race.path("stats_version").asInt());
    assertEquals(180000, race.path("duration_ms").asLong());
    assertTrue(race.path("track").path("lane_lengths_ft").isArray());
    assertTrue(race.path("heats").get(0).path("lanes").get(0).path("laps_ms").isArray());
    JsonNode bobStats = MAPPER.valueToTree(entries.get(bob).getStats());
    assertTrue(bobStats.path("best_ms").isMissingNode());
    assertTrue(MAPPER.valueToTree(new SyncedRace()).path("stats_version").isMissingNode());
  }

  @Test
  public void secondsBecomeMillisecondsAndNoneStaysNone() {
    assertEquals(Long.valueOf(4812), EloRaceData.ms(4.8124));
    assertNull(EloRaceData.ms(0));
    assertNull(EloRaceData.ms(-1));
    assertNull(EloRaceData.ms(Double.NaN));
    assertNull(EloRaceData.ms(Double.MAX_VALUE));
    assertEquals(1, EloRaceData.versionFor(false));
    assertEquals(2, EloRaceData.versionFor(true));
  }

  @Test
  public void aRaceWithoutSetupOrTrackStillGetsItsTotals() {
    RaceHistoryRecord rec = race();
    rec.setModel(null);
    rec.setTrack(null);
    rec.setStatistics(null);
    Map<RaceParticipant, SyncedEntry> entries = entries();
    SyncedRace sr = new SyncedRace();
    EloRaceData.fill(db, rec, sr, entries, false);
    assertNull(sr.getFormat());
    assertNull(sr.getTrack());
    assertNull(sr.getDurationMs());
    assertEquals(Long.valueOf(4812), entries.get(ally).getStats().getBestMs());
  }

  @Test
  public void inATeamRaceEveryLapSaysWhoDroveIt() throws Exception {
    RaceParticipant red =
        new RaceParticipant(
            new com.antigravity.models.Team(
                "Red", null, new ArrayList<>(Arrays.asList("d1")), "tm1", null));
    red.setRank(1);
    DriverHeatData d = new DriverHeatData(red, new Driver("Ally", "Ally", "d1", null));
    d.setLane(0);
    d.addLap(5.0, false, true);
    d.addLap(5.1, false, true);
    RaceHistoryRecord rec = new RaceHistoryRecord();
    rec.setId("team-1");
    rec.setDrivers(new ArrayList<>(Arrays.asList(red)));
    rec.setHeats(new ArrayList<>(Arrays.asList(new Heat(1, Arrays.asList(d), false))));
    SyncedEntry entry = new SyncedEntry();
    entry.setUid("uid-red");
    Map<RaceParticipant, SyncedEntry> entries = new IdentityHashMap<>();
    entries.put(red, entry);
    SyncedRace sr = new SyncedRace();

    EloRaceData.fill(db, rec, sr, entries, true);

    String ally = stored(db, "drivers", "d1");
    assertEquals(Arrays.asList(ally, ally), sr.getHeats().get(0).getLanes().get(0).getDrivers());
    assertTrue(sr.getFormat() == null || Boolean.TRUE.equals(sr.getFormat().getTeam()));
  }
}
