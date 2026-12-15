package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.context.RaceScope;
import com.antigravity.models.Car;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Driver;
import com.antigravity.models.DriverStatistics;
import com.antigravity.models.DriverTrackStats;
import com.antigravity.models.EloSettings;
import com.antigravity.models.Event;
import com.antigravity.models.GlobalStatistics;
import com.antigravity.models.PredictionEvaluationRecord;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.RacePredictionRecord;
import com.antigravity.models.Season;
import com.antigravity.models.SeasonRaceRecord;
import com.antigravity.models.SeasonRaceRecord.SeasonDriverResult;
import com.antigravity.models.Team;
import com.antigravity.models.Track;
import com.antigravity.proto.RecordData;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.EventExecutionManager;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceSaveData;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.util.GlobalIds;
import com.antigravity.util.ResultIds;
import com.antigravity.util.SeasonPointsCalculator;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class DatabaseService {
  private static final Logger logger = LoggerFactory.getLogger(DatabaseService.class);
  private static final ObjectMapper objectMapper =
      new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
  private static DatabaseService instance = new DatabaseService();
  private boolean replayMode = false;

  private final DatabaseInitializer databaseInitializer = new DatabaseInitializer();
  private final DatabaseStatisticsService databaseStatisticsService =
      new DatabaseStatisticsService();

  public void setReplayMode(boolean replayMode) {
    this.replayMode = replayMode;
  }

  public boolean isReplayMode() {
    return replayMode;
  }

  public static DatabaseService getInstance() {
    if (instance == null) {
      instance = new DatabaseService();
    }
    return instance;
  }

  public static void setInstance(DatabaseService service) {
    instance = service;
  }

  public DatabaseService() {}

  public void resetToFactory(DatabaseContext context) {
    databaseInitializer.resetToFactory(context);
  }

  public void backfillDatabase(DatabaseContext context) {
    databaseInitializer.backfillDatabase(context);
  }

  public void backfillRaces(DatabaseContext context) {
    databaseInitializer.backfillRaces(context);
  }

  public void backfillCustomUIs(DatabaseContext context) {
    databaseInitializer.backfillCustomUIs(context);
  }

  public void backfillDrivers(DatabaseContext context) {
    databaseInitializer.backfillDrivers(context);
  }

  public void markDefaultArtifactDeleted(DatabaseContext context, String type, String id) {
    context.markDefaultArtifactDeleted(type, id);
  }

  public boolean isDefaultArtifactDeleted(DatabaseContext context, String type, String id) {
    return context.isDefaultArtifactDeleted(type, id);
  }

  public void clearDefaultArtifactDeleted(DatabaseContext context, String type, String id) {
    context.clearDefaultArtifactDeleted(type, id);
  }

  public Track getFactoryTrack() {
    return databaseInitializer.getFactoryTrack();
  }

  public Race getRace(DatabaseContext context, String entityId) {
    return new SqliteRepository<>(context, "races", Race.class).findByEntityId(entityId);
  }

  public void saveRace(DatabaseContext context, Race race) {
    if (context == null || race == null || context.getConnection() == null) {
      return;
    }
    new SqliteRepository<>(context, "races", Race.class).save(race);
  }

  public List<Season> getSeasons(DatabaseContext context) {
    if (context == null || context.getConnection() == null) {
      return new ArrayList<>();
    }
    return new SqliteRepository<>(context, "seasons", Season.class).findAll();
  }

  public Event getEvent(DatabaseContext context, String entityId) {
    return new SqliteRepository<>(context, "events", Event.class).findByEntityId(entityId);
  }

  public List<Event> getEvents(DatabaseContext context) {
    return new SqliteRepository<>(context, "events", Event.class).findAll();
  }

  public Track getTrack(DatabaseContext context, String entityId) {
    return new SqliteRepository<>(context, "tracks", Track.class).findByEntityId(entityId);
  }

  public CustomUI getCustomUI(DatabaseContext context, String entityId) {
    return new SqliteRepository<>(context, "custom_uis", CustomUI.class).findByEntityId(entityId);
  }

  public List<CustomUI> getCustomUIs(DatabaseContext context) {
    return new SqliteRepository<>(context, "custom_uis", CustomUI.class).findAll();
  }

  public Driver getDriver(DatabaseContext context, String entityId) {
    return new SqliteRepository<>(context, "drivers", Driver.class).findByEntityId(entityId);
  }

  public List<Driver> getDrivers(DatabaseContext context, List<String> entityIds) {
    SqliteRepository<Driver> repo = new SqliteRepository<>(context, "drivers", Driver.class);
    List<Driver> orderedDrivers = new ArrayList<>();
    if (entityIds != null) {
      for (String id : entityIds) {
        Driver d = repo.findByEntityId(id);
        if (d != null) orderedDrivers.add(d);
      }
    }
    return orderedDrivers;
  }

  /** A slotcar by id (#1210), or null for an empty id or a deleted car. */
  public Car getCar(DatabaseContext context, String entityId) {
    if (entityId == null || entityId.isEmpty()) return null;
    return new SqliteRepository<>(context, "cars", Car.class).findByEntityId(entityId);
  }

  public List<Team> getTeams(DatabaseContext context, List<String> entityIds) {
    SqliteRepository<Team> repo = new SqliteRepository<>(context, "teams", Team.class);
    List<Team> orderedTeams = new ArrayList<>();
    if (entityIds != null) {
      for (String id : entityIds) {
        Team t = repo.findByEntityId(id);
        if (t != null) orderedTeams.add(t);
      }
    }
    return orderedTeams;
  }

  public List<Team> getAllTeams(DatabaseContext context) {
    return new SqliteRepository<>(context, "teams", Team.class).findAll();
  }

  public void saveRaceHistory(
      DatabaseContext context, com.antigravity.race.Race runtimeRace) { // fqn-collision
    if (runtimeRace == null || replayMode) {
      return;
    }
    boolean isDemo = runtimeRace.isDemoMode();
    String tableName = getCollectionName("race_history", isDemo);
    try {
      SqliteRepository<RaceHistoryRecord> repo =
          new SqliteRepository<>(context, tableName, RaceHistoryRecord.class);
      RaceHistoryRecord record = new RaceHistoryRecord();
      String recordId = resolveHistoryRecordId(repo, runtimeRace);
      record.setId(recordId);
      record.setInstallationId(ResultIds.installationIdOf(context));
      record.setDemo(isDemo);
      record.setSeasonEntityId(runtimeRace.getSeasonEntityId());
      if (runtimeRace.getRaceModel() != null) {
        record.setOriginalEntityId(runtimeRace.getRaceModel().getEntityId());
        record.setModel(runtimeRace.getRaceModel());
      }
      record.setTrack(runtimeRace.getTrack());
      record.setDrivers(runtimeRace.getDrivers());
      record.setHeats(runtimeRace.getHeats());
      record.setAccumulatedRaceTime(runtimeRace.getRaceTime());
      record.setStatistics(runtimeRace.getStatistics());
      long now = System.currentTimeMillis();
      if (runtimeRace.getStatistics() != null && runtimeRace.getStatistics().getStartMillis() > 0) {
        now = runtimeRace.getStatistics().getStartMillis();
      }
      record.setTimestamp(now);

      EventExecutionManager eventMgr = EventExecutionManager.getInstance();
      if (eventMgr.isEventActive()) {
        record.setEventRace(true);
        if (eventMgr.getActiveEvent() != null) {
          record.setEventId(eventMgr.getActiveEvent().getEntityId());
          record.setEventName(eventMgr.getActiveEvent().getName());
        }
      }

      try {
        List<SeasonDriverResult> driverResults =
            SeasonPointsCalculator.calculateDriverResultsForRace(runtimeRace);
        record.setDriverResults(driverResults);
      } catch (Exception ex) {
        logger.warn("Could not calculate driver results for race history record", ex);
      }

      repo.save(record);
      runtimeRace.setHistoryRecordId(record.getId());
      EloSyncService.getInstance().onLocalRaceSaved(context, record);
      logger.info(
          "Race successfully saved to {} with historyRecordId={}", tableName, record.getId());
    } catch (Exception e) {
      logger.error("Failed to save race to history", e);
    }
  }

  private String resolveHistoryRecordId(
      SqliteRepository<RaceHistoryRecord> repo,
      com.antigravity.race.Race runtimeRace) { // fqn-collision
    String recordId = runtimeRace.getHistoryRecordId();
    if (recordId != null && !recordId.trim().isEmpty()) {
      return recordId;
    }
    long startMillis =
        (runtimeRace.getStatistics() != null && runtimeRace.getStatistics().getStartMillis() > 0)
            ? runtimeRace.getStatistics().getStartMillis()
            : 0L;
    String origEntityId =
        runtimeRace.getRaceModel() != null ? runtimeRace.getRaceModel().getEntityId() : null;
    if (startMillis > 0 && origEntityId != null) {
      for (RaceHistoryRecord existing : repo.findAll()) {
        if (origEntityId.equals(existing.getOriginalEntityId())) {
          long existingTs = existing.getTimestamp() != null ? existing.getTimestamp() : 0L;
          if (existing.getStatistics() != null && existing.getStatistics().getStartMillis() > 0) {
            existingTs = existing.getStatistics().getStartMillis();
          }
          if (Math.abs(existingTs - startMillis) < 1000) {
            return existing.getId();
          }
        }
      }
    }
    return UUID.randomUUID().toString();
  }

  public void saveRawRaceHistoryRecord(DatabaseContext context, RaceHistoryRecord record) {
    if (context == null || record == null) return;
    try {
      if (record.getId() == null || record.getId().trim().isEmpty()) {
        record.setId(GlobalIds.newUid());
      }
      boolean isDemo = record.isDemo();
      String tableName = getCollectionName("race_history", isDemo);
      SqliteRepository<RaceHistoryRecord> repo =
          new SqliteRepository<>(context, tableName, RaceHistoryRecord.class);
      repo.save(record);
      logger.info("Raw race history record successfully saved to {}", tableName);
    } catch (Exception e) {
      logger.error("Failed to save raw race history record", e);
    }
  }

  public Season getSeason(DatabaseContext context, String seasonId) {
    if (seasonId == null || seasonId.trim().isEmpty() || context == null) {
      return null;
    }
    return new SqliteRepository<>(context, "seasons", Season.class).findByEntityId(seasonId);
  }

  public void commitRaceToSeason(
      DatabaseContext context,
      String seasonId,
      String raceName,
      long timestamp,
      boolean isDemo,
      List<SeasonDriverResult> driverResults,
      String historyRecordId) {
    if (seasonId == null
        || seasonId.trim().isEmpty()
        || driverResults == null
        || driverResults.isEmpty()) {
      return;
    }
    try {
      SqliteRepository<Season> repo = new SqliteRepository<>(context, "seasons", Season.class);
      Season season = repo.findByEntityId(seasonId);
      if (season == null) {
        logger.warn("Season not found for entity_id: {}", seasonId);
        return;
      }
      List<SeasonRaceRecord> races = season.getRaces();
      if (races == null) races = new ArrayList<>();
      String nextRaceId = String.valueOf(races.size() + 1);
      long recordTimestamp = timestamp > 0 ? timestamp : System.currentTimeMillis();
      SeasonRaceRecord newRecord =
          new SeasonRaceRecord(
              nextRaceId, raceName, recordTimestamp, isDemo, driverResults, historyRecordId);
      races.add(newRecord);

      Season updatedSeason =
          new Season(season.getName(), season.getDrops(), races, season.getEntityId(), null);
      repo.save(updatedSeason);
      logger.info(
          "Committed race '{}' results (isDemo={}, historyRecordId={}) to season '{}'",
          raceName,
          isDemo,
          historyRecordId,
          season.getName());
    } catch (Exception e) {
      logger.error("Failed to commit race to season", e);
    }
  }

  public void commitRaceToSeason(
      DatabaseContext context,
      String seasonId,
      String raceName,
      long timestamp,
      boolean isDemo,
      List<SeasonDriverResult> driverResults) {
    commitRaceToSeason(context, seasonId, raceName, timestamp, isDemo, driverResults, null);
  }

  public void updateSeasonRaceResults(
      DatabaseContext context,
      String seasonId,
      String historyRecordId,
      long timestamp,
      String raceName,
      boolean isDemo,
      List<SeasonDriverResult> updatedResults) {
    if (seasonId == null || seasonId.trim().isEmpty() || updatedResults == null) {
      return;
    }
    try {
      SqliteRepository<Season> repo = new SqliteRepository<>(context, "seasons", Season.class);
      Season season = repo.findByEntityId(seasonId);
      if (season == null) {
        logger.warn("Season not found for entity_id: {}", seasonId);
        return;
      }
      List<SeasonRaceRecord> races = season.getRaces();
      if (races == null || races.isEmpty()) {
        return;
      }

      List<SeasonRaceRecord> updatedRaces = new ArrayList<>();
      boolean matched = false;

      for (SeasonRaceRecord r : races) {
        boolean isMatch = false;
        if (historyRecordId != null
            && !historyRecordId.isEmpty()
            && historyRecordId.equals(r.getHistoryRecordId())) {
          isMatch = true;
        } else if (!matched && timestamp > 0 && Math.abs(r.getTimestamp() - timestamp) < 60000) {
          isMatch = true;
        } else if (!matched
            && raceName != null
            && raceName.equals(r.getRaceName())
            && isDemo == r.isDemo()) {
          isMatch = true;
        }

        if (isMatch && !matched) {
          matched = true;
          updatedRaces.add(
              new SeasonRaceRecord(
                  r.getRaceId(),
                  raceName != null ? raceName : r.getRaceName(),
                  r.getTimestamp(),
                  r.isDemo(),
                  updatedResults,
                  (historyRecordId != null && !historyRecordId.isEmpty())
                      ? historyRecordId
                      : r.getHistoryRecordId()));
        } else {
          updatedRaces.add(r);
        }
      }

      if (matched) {
        Season updatedSeason =
            new Season(
                season.getName(), season.getDrops(), updatedRaces, season.getEntityId(), null);
        repo.save(updatedSeason);
        logger.info(
            "Updated season '{}' race results for historyRecordId={}",
            season.getName(),
            historyRecordId);
      } else {
        logger.warn("Could not find matching race in season '{}' to update", season.getName());
      }
    } catch (Exception e) {
      logger.error("Failed to update race in season", e);
    }
  }

  public String findSeasonIdForHistoryRecord(
      DatabaseContext context,
      String historyRecordId,
      long timestamp,
      String raceName,
      boolean isDemo) {
    if (context == null) return null;
    try {
      SqliteRepository<Season> repo = new SqliteRepository<>(context, "seasons", Season.class);
      for (Season season : repo.findAll()) {
        if (season.getRaces() != null) {
          for (SeasonRaceRecord r : season.getRaces()) {
            if (historyRecordId != null
                && !historyRecordId.isEmpty()
                && historyRecordId.equals(r.getHistoryRecordId())) {
              return season.getEntityId();
            }
            if (timestamp > 0 && Math.abs(r.getTimestamp() - timestamp) < 60000) {
              return season.getEntityId();
            }
            if (raceName != null && raceName.equals(r.getRaceName()) && isDemo == r.isDemo()) {
              return season.getEntityId();
            }
          }
        }
      }
    } catch (Exception e) {
      logger.error("Failed to find season for history record", e);
    }
    return null;
  }

  public com.antigravity.race.Race buildRuntimeRaceFromHistory( // fqn-collision
      DatabaseContext context, RaceHistoryRecord record) {
    if (record == null) return null;
    Track trackToUse = record.getTrack();
    if (record.getModel() != null && record.getModel().getTrackEntityId() != null) {
      Track dbTrack = getTrack(context, record.getModel().getTrackEntityId());
      if (dbTrack != null
          && trackToUse != null
          && dbTrack.getLanes().size() == trackToUse.getLanes().size()) {
        trackToUse = dbTrack;
      }
    }

    if (record.getHeats() != null) {
      for (Heat heat : record.getHeats()) {
        if (record.getModel() != null) {
          heat.initializeStandings(
              record.getModel().getHeatScoring(),
              record.getModel().getOverallScoring(),
              record.getModel().isPractice());
        }
      }
    }

    int currentHeatIdx =
        (record.getHeats() != null && !record.getHeats().isEmpty())
            ? record.getHeats().size() - 1
            : 0;

    String seasonEntityId = record.getSeasonEntityId();
    if (seasonEntityId == null || seasonEntityId.isEmpty()) {
      long ts = record.getTimestamp() != null ? record.getTimestamp() : 0L;
      String rName = record.getModel() != null ? record.getModel().getName() : null;
      seasonEntityId =
          findSeasonIdForHistoryRecord(context, record.getId(), ts, rName, record.isDemo());
    }

    com.antigravity.race.Race race = // fqn-collision
        new com.antigravity.race.Race.Builder() // fqn-collision
            .model(record.getModel())
            .drivers(record.getDrivers())
            .track(trackToUse)
            .heats(record.getHeats())
            .currentHeatIndex(currentHeatIdx)
            .accumulatedRaceTime(record.getAccumulatedRaceTime())
            .stateClassName(com.antigravity.race.states.RaceOver.class.getName()) // fqn-collision
            .isDemoMode(record.isDemo())
            .statistics(record.getStatistics())
            .databaseContext(context)
            .skipHardwareInterface(true)
            .seasonEntityId(seasonEntityId)
            .historyRecordId(record.getId())
            .build();

    race.setHistoryRecordId(record.getId());
    race.setSeasonCommitted(true);
    return race;
  }

  public void commitRaceToSeason(
      DatabaseContext context,
      String seasonId,
      String raceName,
      boolean isDemo,
      List<SeasonDriverResult> driverResults) {
    commitRaceToSeason(context, seasonId, raceName, 0L, isDemo, driverResults);
  }

  public void commitRaceToSeason(
      DatabaseContext context,
      String seasonId,
      String raceName,
      List<SeasonDriverResult> driverResults) {
    commitRaceToSeason(context, seasonId, raceName, 0L, false, driverResults);
  }

  public void saveRaceRecords(
      DatabaseContext context, com.antigravity.race.Race runtimeRace) { // fqn-collision
    if (runtimeRace == null || runtimeRace.getRaceModel() == null || replayMode) return;
    boolean isDemo = runtimeRace.isDemoMode();
    String raceId = runtimeRace.getRaceModel().getEntityId();
    String tableName = getCollectionName("race_records", isDemo);
    try {
      context.ensureRaceRecordsTable(tableName);
      String sql =
          "INSERT INTO "
              + tableName
              + " (race_id, records_blob) VALUES (?, ?) "
              + "ON CONFLICT(race_id) DO UPDATE SET records_blob=excluded.records_blob";
      try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, raceId);
        pstmt.setBytes(2, runtimeRace.getRecordData().toByteArray());
        pstmt.executeUpdate();
      }
      logger.info(
          "SAVED RACE RECORDS: race_id={}, isDemo={}, records_size={}",
          raceId,
          isDemo,
          runtimeRace.getRecordData().toByteArray().length);
    } catch (Exception e) {
      logger.error("Failed to save race records", e);
    }
  }

  public void saveRaceRecords(
      DatabaseContext context, String raceId, byte[] recordDataBytes, boolean isDemo) {
    if (context == null
        || raceId == null
        || recordDataBytes == null
        || recordDataBytes.length == 0) {
      return;
    }
    String tableName = getCollectionName("race_records", isDemo);
    try {
      context.ensureRaceRecordsTable(tableName);
      String sql =
          "INSERT INTO "
              + tableName
              + " (race_id, records_blob) VALUES (?, ?) "
              + "ON CONFLICT(race_id) DO UPDATE SET records_blob=excluded.records_blob";
      try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, raceId);
        pstmt.setBytes(2, recordDataBytes);
        pstmt.executeUpdate();
      }
      logger.info(
          "SAVED RAW RACE RECORDS: race_id={}, isDemo={}, records_size={}",
          raceId,
          isDemo,
          recordDataBytes.length);
    } catch (Exception e) {
      logger.error("Failed to save raw race records blob for raceId={}", raceId, e);
    }
  }

  public RecordData getRaceRecords(DatabaseContext context, String raceId, boolean isDemo) {
    String tableName = getCollectionName("race_records", isDemo);
    try {
      context.ensureRaceRecordsTable(tableName);
      String sql = "SELECT records_blob FROM " + tableName + " WHERE race_id = ?";
      try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, raceId);
        try (ResultSet rs = pstmt.executeQuery()) {
          if (rs.next()) {
            byte[] bytes = rs.getBytes("records_blob");
            if (bytes != null) {
              logger.info(
                  "LOADED RACE RECORDS: race_id={}, isDemo={}, records_size={}",
                  raceId,
                  isDemo,
                  bytes.length);
              return RecordData.parseFrom(bytes);
            }
          }
        }
      }
    } catch (Exception e) {
      logger.error("Failed to load race records", e);
    }
    return null;
  }

  public void updateGlobalStatistics(
      DatabaseContext context, com.antigravity.race.Race runtimeRace) { // fqn-collision
    databaseStatisticsService.updateGlobalStatistics(context, runtimeRace);
  }

  public GlobalStatistics getGlobalStatistics(
      DatabaseContext context, String raceEntityId, RaceScope scope) {
    return databaseStatisticsService.getGlobalStatistics(context, raceEntityId, scope);
  }

  public GlobalStatistics getGlobalStatistics(
      DatabaseContext context, String raceEntityId, boolean isDemo) {
    return databaseStatisticsService.getGlobalStatistics(context, raceEntityId, isDemo);
  }

  public void recalculateStatisticsAfterHistoryEdit(
      DatabaseContext context, String raceEntityId, boolean isDemo) {
    databaseStatisticsService.recalculateStatisticsAfterHistoryEdit(context, raceEntityId, isDemo);
  }

  public List<RaceHistoryRecord> getRaceHistory(DatabaseContext context, RaceScope scope) {
    String tableName = getCollectionName("race_history", scope);
    deduplicateRaceHistoryTable(context, tableName);
    return new SqliteRepository<>(context, tableName, RaceHistoryRecord.class).findAll();
  }

  public void deduplicateRaceHistory(DatabaseContext context) {
    if (context == null) return;
    deduplicateRaceHistoryTable(context, "race_history");
    deduplicateRaceHistoryTable(context, "demo_race_history");
  }

  public void deduplicateRaceHistoryTable(DatabaseContext context, String tableName) {
    try {
      SqliteRepository<RaceHistoryRecord> repo =
          new SqliteRepository<>(context, tableName, RaceHistoryRecord.class);
      List<RaceHistoryRecord> records = repo.findAll();
      if (records == null || records.size() <= 1) return;

      Map<String, List<RaceHistoryRecord>> grouped = new HashMap<>();
      for (RaceHistoryRecord rec : records) {
        long ts = rec.getTimestamp() != null ? rec.getTimestamp() : 0L;
        if (rec.getStatistics() != null && rec.getStatistics().getStartMillis() > 0) {
          ts = rec.getStatistics().getStartMillis();
        }
        if (ts <= 0) continue;
        String origId = rec.getOriginalEntityId() != null ? rec.getOriginalEntityId() : "";
        String key = origId + ":::" + ts;
        grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(rec);
      }

      for (List<RaceHistoryRecord> dups : grouped.values()) {
        if (dups.size() > 1) {
          dups.sort((a, b) -> Double.compare(calculateTotalLaps(b), calculateTotalLaps(a)));
          RaceHistoryRecord keep = dups.get(0);
          for (int i = 1; i < dups.size(); i++) {
            RaceHistoryRecord toDelete = dups.get(i);
            repo.delete(toDelete.getId());
            logger.info(
                "Removed duplicate history record {} in favor of {} for table {}",
                toDelete.getId(),
                keep.getId(),
                tableName);
          }
        }
      }
    } catch (Exception e) {
      logger.error("Failed to deduplicate race history for table {}", tableName, e);
    }
  }

  private double calculateTotalLaps(RaceHistoryRecord rec) {
    if (rec == null || rec.getHeats() == null) return 0.0;
    double total = 0.0;
    for (Heat h : rec.getHeats()) {
      if (h.getDrivers() != null) {
        for (DriverHeatData dhd : h.getDrivers()) {
          total += dhd.getAdjustedLapCount() + dhd.getUserLaps();
        }
      }
    }
    return total;
  }

  public List<RaceHistoryRecord> getRaceHistory(DatabaseContext context, boolean isDemo) {
    return getRaceHistory(context, RaceScope.fromBoolean(isDemo));
  }

  public RaceHistoryRecord getRaceHistoryById(DatabaseContext context, String id, RaceScope scope) {
    String tableName = getCollectionName("race_history", scope);
    return new SqliteRepository<>(context, tableName, RaceHistoryRecord.class).findByEntityId(id);
  }

  public RaceHistoryRecord getRaceHistoryById(DatabaseContext context, String id, boolean isDemo) {
    return getRaceHistoryById(context, id, RaceScope.fromBoolean(isDemo));
  }

  public void upsertAutoSave(DatabaseContext context, RaceSaveData data) {
    if (data == null || context == null || context.getConnection() == null) {
      return;
    }
    boolean isDemo = data.isDemoMode();
    String tableName = getCollectionName("saved_races", isDemo);
    try {
      context.ensureTable(tableName);
      String sql =
          "INSERT INTO "
              + tableName
              + " (entity_id, sequence_id, json_data) VALUES (?, ?, ?) "
              + "ON CONFLICT(entity_id) DO UPDATE SET sequence_id=excluded.sequence_id, json_data=excluded.json_data";
      try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
        String entityId =
            data.getSaveName() != null ? data.getSaveName() : UUID.randomUUID().toString();
        pstmt.setString(1, entityId);
        pstmt.setString(2, data.getSaveName());
        pstmt.setString(3, objectMapper.writeValueAsString(data));
        pstmt.executeUpdate();
      }
    } catch (Exception e) {
      logger.error("Failed to auto-save race", e);
    }
  }

  public void saveManualRace(DatabaseContext context, RaceSaveData data) {
    upsertAutoSave(context, data);
  }

  public List<RaceSaveData> getSavedRaces(DatabaseContext context, RaceScope scope) {
    String tableName = getCollectionName("saved_races", scope);
    context.ensureTable(tableName);
    List<RaceSaveData> saves = new ArrayList<>();
    String sql = "SELECT sequence_id, json_data FROM " + tableName;
    try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql);
        ResultSet rs = pstmt.executeQuery()) {
      while (rs.next()) {
        String sequenceId = rs.getString("sequence_id");
        String json = rs.getString("json_data");
        if (json != null && !json.trim().isEmpty()) {
          try {
            RaceSaveData race = objectMapper.readValue(json, RaceSaveData.class);
            if (race != null) {
              if (race.getHeats() != null && race.getModel() != null) {
                for (Heat heat : race.getHeats()) {
                  heat.initializeStandings(
                      race.getModel().getHeatScoring(),
                      race.getModel().getOverallScoring(),
                      race.getModel().isPractice());
                }
              }
              saves.add(race);
            }
          } catch (Exception e) {
            logger.warn("Failed to parse a saved race record, marking it corrupt.", e);
            RaceSaveData corruptRace = new RaceSaveData();
            corruptRace.setSaveName(sequenceId);
            corruptRace.setCorrupt(true);
            saves.add(corruptRace);
          }
        }
      }
    } catch (Exception e) {
      logger.error("Error reading saved races", e);
    }
    return saves;
  }

  public List<RaceSaveData> getSavedRaces(DatabaseContext context, boolean isDemo) {
    return getSavedRaces(context, RaceScope.fromBoolean(isDemo));
  }

  public RaceSaveData getSavedRace(DatabaseContext context, String saveName, RaceScope scope) {
    if (context == null || saveName == null) return null;
    String tableName = getCollectionName("saved_races", scope);
    context.ensureTable(tableName);
    String sql = "SELECT json_data FROM " + tableName + " WHERE sequence_id = ? OR entity_id = ?";
    try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
      pstmt.setString(1, saveName);
      pstmt.setString(2, saveName);
      try (ResultSet rs = pstmt.executeQuery()) {
        if (rs.next()) {
          String json = rs.getString("json_data");
          if (json != null && !json.trim().isEmpty()) {
            return objectMapper.readValue(json, RaceSaveData.class);
          }
        }
      }
    } catch (Exception e) {
      logger.error("Error getting saved race {}", saveName, e);
    }
    return null;
  }

  public RaceSaveData getSavedRace(DatabaseContext context, String saveName, boolean isDemo) {
    return getSavedRace(context, saveName, RaceScope.fromBoolean(isDemo));
  }

  public boolean deleteSavedRace(DatabaseContext context, String saveName, RaceScope scope) {
    if (context == null || context.getConnection() == null || saveName == null) return false;
    String tableName = getCollectionName("saved_races", scope);
    context.ensureTable(tableName);
    String sql =
        "DELETE FROM "
            + tableName
            + " WHERE sequence_id = ? OR entity_id = ? OR json_extract(json_data, '$.saveName') = ? OR json_extract(json_data, '$.save_name') = ?";
    try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
      pstmt.setString(1, saveName);
      pstmt.setString(2, saveName);
      pstmt.setString(3, saveName);
      pstmt.setString(4, saveName);
      int rows = pstmt.executeUpdate();
      return rows > 0;
    } catch (Exception e) {
      logger.error("Error deleting saved race {}", saveName, e);
      return false;
    }
  }

  public boolean deleteSavedRace(DatabaseContext context, String saveName, boolean isDemo) {
    return deleteSavedRace(context, saveName, RaceScope.fromBoolean(isDemo));
  }

  public boolean renameSavedRace(
      DatabaseContext context, String oldSaveName, String newSaveName, RaceScope scope) {
    if (context == null
        || oldSaveName == null
        || newSaveName == null
        || newSaveName.trim().isEmpty()) {
      return false;
    }
    String tableName = getCollectionName("saved_races", scope);
    context.ensureTable(tableName);
    RaceSaveData existing = getSavedRace(context, oldSaveName, scope);
    if (existing == null) {
      return false;
    }

    String normalizedNewName = newSaveName.trim();
    if (!normalizedNewName.toLowerCase().endsWith(".json")) {
      normalizedNewName += ".json";
    }
    existing.setSaveName(normalizedNewName);

    String sql =
        "UPDATE "
            + tableName
            + " SET sequence_id = ?, entity_id = ?, json_data = ? "
            + " WHERE sequence_id = ? OR entity_id = ? OR json_extract(json_data, '$.saveName') = ? OR json_extract(json_data, '$.save_name') = ?";
    try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
      pstmt.setString(1, normalizedNewName);
      pstmt.setString(2, normalizedNewName);
      pstmt.setString(3, objectMapper.writeValueAsString(existing));
      pstmt.setString(4, oldSaveName);
      pstmt.setString(5, oldSaveName);
      pstmt.setString(6, oldSaveName);
      pstmt.setString(7, oldSaveName);
      int rows = pstmt.executeUpdate();
      return rows > 0;
    } catch (Exception e) {
      logger.error("Error renaming saved race from {} to {}", oldSaveName, normalizedNewName, e);
      return false;
    }
  }

  public boolean renameSavedRace(
      DatabaseContext context, String oldSaveName, String newSaveName, boolean isDemo) {
    return renameSavedRace(context, oldSaveName, newSaveName, RaceScope.fromBoolean(isDemo));
  }

  public void resetRaceData(DatabaseContext context, String raceEntityId) {
    deleteAllRaceData(context, raceEntityId);
  }

  public void deleteAllRaceData(DatabaseContext context, String raceEntityId) {
    if (context == null || raceEntityId == null || raceEntityId.isEmpty()) return;
    try {
      deleteFromTableWhere(
          context,
          getCollectionName("race_history", false),
          "json_data LIKE '%\"original_entity_id\":\""
              + raceEntityId
              + "\"%' OR json_data LIKE '%\"entity_id\":\""
              + raceEntityId
              + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("race_history", true),
          "json_data LIKE '%\"original_entity_id\":\""
              + raceEntityId
              + "\"%' OR json_data LIKE '%\"entity_id\":\""
              + raceEntityId
              + "\"%'");
      deleteFromRaceRecords(context, getCollectionName("race_records", false), raceEntityId);
      deleteFromRaceRecords(context, getCollectionName("race_records", true), raceEntityId);
      deleteFromTableWhere(
          context,
          getCollectionName("global_statistics", false),
          "entity_id = '"
              + raceEntityId
              + "' OR json_data LIKE '%\"race_entity_id\":\""
              + raceEntityId
              + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("global_statistics", true),
          "entity_id = '"
              + raceEntityId
              + "' OR json_data LIKE '%\"race_entity_id\":\""
              + raceEntityId
              + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("saved_races", false),
          "json_data LIKE '%\"entity_id\":\"" + raceEntityId + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("saved_races", true),
          "json_data LIKE '%\"entity_id\":\"" + raceEntityId + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("driver_statistics", false),
          "json_data LIKE '%\"race_id\":\"" + raceEntityId + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("driver_statistics", true),
          "json_data LIKE '%\"race_id\":\"" + raceEntityId + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("race_predictions", false),
          "entity_id = '"
              + raceEntityId
              + "' OR json_data LIKE '%\"raceId\":\""
              + raceEntityId
              + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("race_predictions", true),
          "entity_id = '"
              + raceEntityId
              + "' OR json_data LIKE '%\"raceId\":\""
              + raceEntityId
              + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("prediction_evaluations", false),
          "entity_id = '"
              + raceEntityId
              + "' OR json_data LIKE '%\"raceId\":\""
              + raceEntityId
              + "\"%'");
      deleteFromTableWhere(
          context,
          getCollectionName("prediction_evaluations", true),
          "entity_id = '"
              + raceEntityId
              + "' OR json_data LIKE '%\"raceId\":\""
              + raceEntityId
              + "\"%'");
    } catch (Exception e) {
      logger.error("Failed to perform cascading deletion for race {}", raceEntityId, e);
    }
  }

  private void deleteFromRaceRecords(DatabaseContext context, String tableName, String raceId) {
    try {
      context
          .getConnection()
          .createStatement()
          .execute(
              "CREATE TABLE IF NOT EXISTS "
                  + tableName
                  + " (race_id TEXT PRIMARY KEY, records_blob BLOB)");
      String sql = "DELETE FROM " + tableName + " WHERE race_id = ?";
      try (PreparedStatement pstmt = context.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, raceId);
        pstmt.executeUpdate();
      }
    } catch (Exception e) {
      // Ignore
    }
  }

  private void deleteFromTableWhere(DatabaseContext context, String tableName, String whereClause) {
    context.ensureTable(tableName);
    String sql = "DELETE FROM " + tableName + " WHERE " + whereClause;
    try (Statement stmt = context.getConnection().createStatement()) {
      stmt.execute(sql);
    } catch (Exception e) {
      // Ignore
    }
  }

  public void saveDriverStatistics(
      DatabaseContext context, com.antigravity.race.Race race) { // fqn-collision
    databaseStatisticsService.saveDriverStatistics(context, race);
  }

  public DriverStatistics getDriverStatistics(
      DatabaseContext context, String driverId, String raceId, RaceScope scope) {
    return databaseStatisticsService.getDriverStatistics(context, driverId, raceId, scope);
  }

  public void mergeLiveRaceStatistics(
      DriverStatistics stats,
      String driverId,
      String raceId,
      com.antigravity.race.Race activeRace) { // fqn-collision
    databaseStatisticsService.mergeLiveRaceStatistics(stats, driverId, raceId, activeRace);
  }

  public DriverStatistics getDriverStatistics(
      DatabaseContext context, String driverId, String raceId, boolean isDemo) {
    return databaseStatisticsService.getDriverStatistics(context, driverId, raceId, isDemo);
  }

  public DriverTrackStats getDriverTrackStats(
      DatabaseContext context, String driverId, String trackId, boolean isDemo) {
    return databaseStatisticsService.getDriverTrackStats(context, driverId, trackId, isDemo);
  }

  public void updateDriverTrackStats(
      DatabaseContext context, com.antigravity.race.Race race, boolean isDemo) { // fqn-collision
    databaseStatisticsService.updateDriverTrackStats(context, race, isDemo);
  }

  public void saveDriverTrackStats(
      DatabaseContext context, DriverTrackStats stats, boolean isDemo) {
    databaseStatisticsService.saveDriverTrackStats(context, stats, isDemo);
  }

  public RacePredictionRecord getRacePredictionRecord(
      DatabaseContext context, String raceId, boolean isDemo) {
    if (context == null || raceId == null) return null;
    String tableName = getCollectionName("race_predictions", isDemo);
    SqliteRepository<RacePredictionRecord> repo =
        new SqliteRepository<>(context, tableName, RacePredictionRecord.class);
    List<RacePredictionRecord> all = repo.findAll();
    for (RacePredictionRecord r : all) {
      if (raceId.equals(r.getRaceId())) return r;
    }
    return null;
  }

  public void saveRacePredictionRecord(
      DatabaseContext context, RacePredictionRecord record, boolean isDemo) {
    if (context == null || record == null || record.getRaceId() == null) return;
    String tableName = getCollectionName("race_predictions", isDemo);
    SqliteRepository<RacePredictionRecord> repo =
        new SqliteRepository<>(context, tableName, RacePredictionRecord.class);
    repo.save(record);
  }

  public void deleteRacePredictionRecord(DatabaseContext context, String raceId, boolean isDemo) {
    if (context == null || raceId == null) return;
    String tableName = getCollectionName("race_predictions", isDemo);
    SqliteRepository<RacePredictionRecord> repo =
        new SqliteRepository<>(context, tableName, RacePredictionRecord.class);
    repo.delete(raceId);
  }

  public PredictionEvaluationRecord getPredictionEvaluationRecord(
      DatabaseContext context, String raceId, boolean isDemo) {
    if (context == null || raceId == null) return null;
    String tableName = getCollectionName("prediction_evaluations", isDemo);
    SqliteRepository<PredictionEvaluationRecord> repo =
        new SqliteRepository<>(context, tableName, PredictionEvaluationRecord.class);
    for (PredictionEvaluationRecord r : repo.findAll()) {
      if (raceId.equals(r.getRaceId())) return r;
    }
    return null;
  }

  public void deletePredictionEvaluationRecord(
      DatabaseContext context, String raceId, boolean isDemo) {
    if (context == null || raceId == null) return;
    String tableName = getCollectionName("prediction_evaluations", isDemo);
    SqliteRepository<PredictionEvaluationRecord> repo =
        new SqliteRepository<>(context, tableName, PredictionEvaluationRecord.class);
    repo.delete(raceId);
  }

  public void savePredictionEvaluationRecord(
      DatabaseContext context, PredictionEvaluationRecord record, boolean isDemo) {
    if (context == null || record == null || record.getRaceId() == null) return;
    String tableName = getCollectionName("prediction_evaluations", isDemo);
    SqliteRepository<PredictionEvaluationRecord> repo =
        new SqliteRepository<>(context, tableName, PredictionEvaluationRecord.class);
    repo.save(record);
  }

  public EloSettings getEloSettings(DatabaseContext context) {
    if (context == null || context.getConnection() == null) {
      return EloSettings.defaults();
    }
    try {
      SqliteRepository<EloSettings> repo =
          new SqliteRepository<>(context, "elo_settings", EloSettings.class);
      EloSettings settings = repo.findByEntityId(EloSettings.DEFAULT_ENTITY_ID);
      return settings != null ? settings : EloSettings.defaults();
    } catch (Exception e) {
      logger.error("Error loading ELO settings", e);
      return EloSettings.defaults();
    }
  }

  public EloSettings saveEloSettings(DatabaseContext context, EloSettings settings) {
    EloSettings sanitized = settings != null ? settings.copy() : EloSettings.defaults();
    if (context == null || context.getConnection() == null) {
      return sanitized;
    }
    try {
      SqliteRepository<EloSettings> repo =
          new SqliteRepository<>(context, "elo_settings", EloSettings.class);
      repo.save(sanitized);
      return sanitized;
    } catch (Exception e) {
      logger.error("Error saving ELO settings", e);
      return sanitized;
    }
  }

  private String getCollectionName(String baseName, RaceScope scope) {
    if (scope == null) {
      scope = RaceScope.PRODUCTION;
    }
    return scope.getCollectionName(baseName);
  }

  private String getCollectionName(String baseName, boolean isDemo) {
    return getCollectionName(baseName, RaceScope.fromBoolean(isDemo));
  }
}
