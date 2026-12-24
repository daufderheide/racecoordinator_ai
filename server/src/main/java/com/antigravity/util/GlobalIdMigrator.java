package com.antigravity.util;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomUI;
import com.antigravity.models.RaceMediaDefaults;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Migrates legacy local {@code entity_id} values (and separate {@code uid} fields) to unified UUID
 * {@code entity_id} values across all tables and foreign-key references, and renews all ids for
 * databases created from factory defaults.
 */
final class GlobalIdMigrator {

  private static final Logger logger = LoggerFactory.getLogger(GlobalIdMigrator.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();

  private static final String PRE_MIGRATION_BACKUP_FILENAME = "database.db.pre_global_id.bak";
  private static final String COUNTERS_SNAPSHOT_KEY = "global_entity_ids_counters";
  private static final String[] KEY_ONLY_RACE_TABLES = {
    "global_statistics",
    "demo_global_statistics",
    "race_predictions",
    "demo_race_predictions",
    "prediction_evaluations",
    "demo_prediction_evaluations"
  };
  private static final String[] RACE_RECORD_TABLES = {"race_records", "demo_race_records"};
  private static final String[] COMPOUND_KEY_TABLES = {
    "driver_statistics", "demo_driver_statistics", "driver_track_stats", "demo_driver_track_stats"
  };
  private static final String[] CUSTOM_UI_JSON_FIELDS = {
    "layoutJson",
    "columnsJson",
    "columnLayoutsJson",
    "columnVisibilityJson",
    "columnWidthsJson",
    "columnAnchorsJson"
  };

  private GlobalIdMigrator() {}

  private static final class RowUpdate {
    final String oldPk;
    final String newPk;
    final String sequenceId;
    final String json;

    RowUpdate(String oldPk, String newPk, String sequenceId, String json) {
      this.oldPk = oldPk;
      this.newPk = newPk;
      this.sequenceId = sequenceId;
      this.json = json;
    }
  }

  private static final class MigrationPlan {
    final Map<String, List<RowUpdate>> tableUpdates = new LinkedHashMap<>();
    final Map<String, List<String[]>> raceRecordUpdates = new LinkedHashMap<>();
    int primaryChangeCount = 0;

    boolean isEmpty() {
      for (List<RowUpdate> list : tableUpdates.values()) {
        if (!list.isEmpty()) {
          return false;
        }
      }
      for (List<String[]> list : raceRecordUpdates.values()) {
        if (!list.isEmpty()) {
          return false;
        }
      }
      return true;
    }
  }

  static int migrate(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return 0;
    }
    LegacyRc2Migrator.migrateBuiltInIds(ctx);
    boolean alreadyMigrated = "1".equals(ctx.getSystemInfo(GlobalIds.MIGRATED_KEY));
    String currentCounters;
    try {
      currentCounters = readCountersSnapshot(ctx.getConnection());
      if (alreadyMigrated && !needsFullMigrationScan(ctx, currentCounters)) {
        return 0;
      }
    } catch (SQLException e) {
      logger.error("Could not inspect database keys for id migration", e);
      return 0;
    }
    Map<String, Map<String, String>> idMaps = new HashMap<>();
    UUID seed = UUID.fromString(GlobalIds.databaseUid(ctx));

    try {
      for (String table : allPrimaryTables()) {
        idMaps.put(table, collectTableMap(ctx.getConnection(), table, seed, false));
      }
    } catch (SQLException e) {
      logger.error("Could not scan database tables for id migration", e);
      return 0;
    }
    MigrationPlan plan = buildMigrationPlan(ctx, idMaps, false);
    if (plan == null) {
      return 0;
    }
    if (plan.isEmpty()) {
      markMigrated(ctx, alreadyMigrated, currentCounters);
      return 0;
    }
    if (!createPreMigrationBackupIfNeeded(ctx)) {
      return 0;
    }
    int changed = applyMigrationPlan(ctx, plan);
    if (changed < 0) {
      return 0;
    }
    markMigrated(ctx, false, currentCounters);
    if (changed > 0) {
      logger.info("Migrated {} rows to unified global entity_ids", changed);
    }
    return changed;
  }

  private static void markMigrated(
      DatabaseContext ctx, boolean alreadyMigrated, String currentCounters) {
    if (!alreadyMigrated) {
      ctx.setSystemInfo(GlobalIds.MIGRATED_KEY, "1");
    }
    if (!currentCounters.equals(ctx.getSystemInfo(COUNTERS_SNAPSHOT_KEY))) {
      ctx.setSystemInfo(COUNTERS_SNAPSHOT_KEY, currentCounters);
    }
  }

  static int renew(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return 0;
    }
    ctx.setSystemInfo(GlobalIds.DATABASE_UID_KEY, GlobalIds.newUid());
    UUID newSeed = UUID.fromString(GlobalIds.databaseUid(ctx));
    Map<String, Map<String, String>> idMaps = new HashMap<>();

    try {
      for (String table : allPrimaryTables()) {
        idMaps.put(table, collectTableMap(ctx.getConnection(), table, newSeed, true));
      }
    } catch (SQLException e) {
      logger.error("Could not scan database tables for id renewal", e);
      return 0;
    }
    MigrationPlan plan = buildMigrationPlan(ctx, idMaps, true);
    if (plan == null) {
      return 0;
    }
    int changed = applyMigrationPlan(ctx, plan);
    if (changed < 0) {
      return 0;
    }
    String currentCounters = "";
    try {
      currentCounters = readCountersSnapshot(ctx.getConnection());
    } catch (SQLException e) {
      logger.debug("Could not read counters after renewal", e);
    }
    markMigrated(ctx, false, currentCounters);
    if (changed > 0) {
      logger.info("Renewed {} rows with fresh global entity_ids", changed);
    }
    return changed;
  }

  private static boolean needsFullMigrationScan(DatabaseContext ctx, String currentCounters)
      throws SQLException {
    String storedCounters = ctx.getSystemInfo(COUNTERS_SNAPSHOT_KEY);
    if (storedCounters == null || !storedCounters.equals(currentCounters)) {
      return true;
    }
    Connection conn = ctx.getConnection();
    for (String table : allPrimaryTables()) {
      if (hasUnmigratedPrimaryKey(conn, table)) {
        return true;
      }
    }
    for (String table : KEY_ONLY_RACE_TABLES) {
      if (hasUnmigratedKeyColumn(conn, table, "entity_id")) {
        return true;
      }
    }
    for (String table : RACE_RECORD_TABLES) {
      if (hasUnmigratedKeyColumn(conn, table, "race_id")) {
        return true;
      }
    }
    for (String table : COMPOUND_KEY_TABLES) {
      if (hasUnmigratedCompoundKey(conn, table)) {
        return true;
      }
    }
    return hasTrackWithUnmigratedLanes(conn);
  }

  private static String readCountersSnapshot(Connection conn) throws SQLException {
    if (!GlobalIds.tableExists(conn, "counters")) {
      return "";
    }
    StringBuilder sb = new StringBuilder();
    String sql = "SELECT name, seq FROM counters ORDER BY name";
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        sb.append(rs.getString("name")).append('=').append(rs.getInt("seq")).append(';');
      }
    }
    return sb.toString();
  }

  private static boolean hasUnmigratedPrimaryKey(Connection conn, String table)
      throws SQLException {
    if (!GlobalIds.tableExists(conn, table)) {
      return false;
    }
    String sql = "SELECT entity_id FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String id = rs.getString("entity_id");
        if (id == null) {
          continue;
        }
        if (!isBuiltInId(table, id) && !isNormalizedUuid(id)) {
          return true;
        }
      }
    }
    return false;
  }

  private static boolean hasUnmigratedKeyColumn(Connection conn, String table, String column)
      throws SQLException {
    if (!GlobalIds.tableExists(conn, table)) {
      return false;
    }
    String sql = "SELECT " + column + " FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String id = rs.getString(column);
        if (ResultIds.isRealEntity(id) && !isNormalizedUuid(id)) {
          return true;
        }
      }
    }
    return false;
  }

  private static boolean hasUnmigratedCompoundKey(Connection conn, String table)
      throws SQLException {
    if (!GlobalIds.tableExists(conn, table)) {
      return false;
    }
    String sql = "SELECT entity_id FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String id = rs.getString("entity_id");
        if (id == null) {
          continue;
        }
        int sep = id.lastIndexOf('_');
        if (sep <= 0 || sep >= id.length() - 1) {
          if (ResultIds.isRealEntity(id) && !isNormalizedUuid(id)) {
            return true;
          }
          continue;
        }
        String left = id.substring(0, sep);
        String driverPart = left.startsWith("t_") ? left.substring(2) : left;
        String right = id.substring(sep + 1);
        if ((ResultIds.isRealEntity(driverPart) && !isNormalizedUuid(driverPart))
            || (ResultIds.isRealEntity(right) && !isNormalizedUuid(right))) {
          return true;
        }
      }
    }
    return false;
  }

  private static boolean hasTrackWithUnmigratedLanes(Connection conn) throws SQLException {
    if (!GlobalIds.tableExists(conn, "tracks")) {
      return false;
    }
    String sql = "SELECT json_data FROM tracks";
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        JsonNode tree = GlobalIds.parseOrNull(rs.getString("json_data"));
        JsonNode lanes = tree instanceof ObjectNode ? tree.get("lanes") : null;
        if (!(lanes instanceof ArrayNode)) {
          continue;
        }
        for (JsonNode lane : lanes) {
          if (!(lane instanceof ObjectNode)) {
            continue;
          }
          String id = textOrNull((ObjectNode) lane, "entity_id");
          if (!isNormalizedUuid(id) || !id.equals(textOrNull((ObjectNode) lane, "_id"))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private static boolean isNormalizedUuid(String id) {
    return GlobalIds.isValid(id) && id.equals(id.trim().toLowerCase(Locale.ROOT));
  }

  private static boolean createPreMigrationBackupIfNeeded(DatabaseContext ctx) {
    if (ctx.getDataRoot() == null
        || ctx.getDataRoot().trim().isEmpty()
        || ctx.getCurrentDatabaseName() == null
        || ctx.getCurrentDatabaseName().trim().isEmpty()) {
      return true;
    }
    Path dbDir = Paths.get(ctx.getDataRoot(), ctx.getCurrentDatabaseName());
    Path dbPath = dbDir.resolve("database.db");
    Path backupPath = dbDir.resolve(PRE_MIGRATION_BACKUP_FILENAME);
    if (!Files.exists(dbPath) || Files.exists(backupPath)) {
      return true;
    }
    try (Statement stmt = ctx.getConnection().createStatement()) {
      stmt.execute("PRAGMA wal_checkpoint(TRUNCATE)");
    } catch (SQLException e) {
      logger.debug("Pre-migration WAL checkpoint skipped: {}", e.getMessage());
    }
    Path tempBackup = dbDir.resolve(PRE_MIGRATION_BACKUP_FILENAME + ".tmp");
    try {
      Files.copy(dbPath, tempBackup, StandardCopyOption.REPLACE_EXISTING);
      try {
        Files.move(
            tempBackup,
            backupPath,
            StandardCopyOption.REPLACE_EXISTING,
            StandardCopyOption.ATOMIC_MOVE);
      } catch (AtomicMoveNotSupportedException e) {
        Files.move(tempBackup, backupPath, StandardCopyOption.REPLACE_EXISTING);
      }
      logger.info("Created pre-migration database backup at {}", backupPath);
      return true;
    } catch (IOException e) {
      logger.error(
          "Failed to create pre-migration database backup at {}; aborting migration",
          backupPath,
          e);
      try {
        Files.deleteIfExists(tempBackup);
      } catch (IOException ignored) {
      }
      return false;
    }
  }

  private static List<String> allPrimaryTables() {
    List<String> tables = new ArrayList<>(GlobalIds.TABLES);
    tables.addAll(ResultIds.TABLES);
    return tables;
  }

  private static Map<String, String> collectTableMap(
      Connection conn, String table, UUID seed, boolean forceNew) throws SQLException {
    Map<String, String> map = new LinkedHashMap<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return map;
    }
    Set<String> claimed = new HashSet<>();
    String sql = "SELECT entity_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String json = rs.getString("json_data");
        if (oldId == null) {
          continue;
        }
        String newId = pickTargetId(table, oldId, json, seed, forceNew, claimed);
        map.put(oldId, newId);
      }
    }
    return map;
  }

  private static String pickTargetId(
      String table, String oldId, String json, UUID seed, boolean forceNew, Set<String> claimed) {
    if (isBuiltInId(table, oldId)) {
      String kept = oldId.trim();
      claimed.add(kept);
      return kept;
    }
    if (!forceNew) {
      String legacyDefault = matchLegacyDefaultId(table, oldId, json, claimed);
      if (legacyDefault != null) {
        claimed.add(legacyDefault);
        return legacyDefault;
      }
    }
    String candidate = null;
    if (!forceNew) {
      String uid = GlobalIds.uidIn(json);
      if (uid != null && !claimed.contains(uid)) {
        candidate = uid;
      } else if (GlobalIds.isValid(oldId)) {
        String norm = oldId.trim().toLowerCase(Locale.ROOT);
        if (!claimed.contains(norm)) {
          candidate = norm;
        }
      }
    }
    if (candidate == null) {
      String derived = GlobalIds.derivedUid(seed, table, oldId);
      candidate = !claimed.contains(derived) ? derived : GlobalIds.newUid();
    }
    claimed.add(candidate);
    return candidate;
  }

  private static MigrationPlan buildMigrationPlan(
      DatabaseContext ctx, Map<String, Map<String, String>> idMaps, boolean forceNew) {
    Connection conn = ctx.getConnection();
    MigrationPlan plan = new MigrationPlan();
    try {
      for (String table : GlobalIds.TABLES) {
        List<RowUpdate> updates = collectTrackedUpdates(ctx, conn, table, idMaps, forceNew);
        plan.tableUpdates.put(table, updates);
        plan.primaryChangeCount += updates.size();
      }
      for (String table : ResultIds.TABLES) {
        List<RowUpdate> updates = collectResultUpdates(ctx, conn, table, idMaps, forceNew);
        plan.tableUpdates.put(table, updates);
        plan.primaryChangeCount += updates.size();
      }
      plan.tableUpdates.put(
          "saved_races", collectSavedRaceUpdates(ctx, conn, "saved_races", idMaps, forceNew));
      plan.tableUpdates.put(
          "demo_saved_races",
          collectSavedRaceUpdates(ctx, conn, "demo_saved_races", idMaps, forceNew));
      plan.tableUpdates.put(
          "global_statistics", collectGlobalStatsUpdates(ctx, conn, "global_statistics", idMaps));
      plan.tableUpdates.put(
          "demo_global_statistics",
          collectGlobalStatsUpdates(ctx, conn, "demo_global_statistics", idMaps));
      plan.tableUpdates.put(
          "driver_statistics", collectDriverStatsUpdates(ctx, conn, "driver_statistics", idMaps));
      plan.tableUpdates.put(
          "demo_driver_statistics",
          collectDriverStatsUpdates(ctx, conn, "demo_driver_statistics", idMaps));
      plan.tableUpdates.put(
          "driver_track_stats",
          collectDriverTrackStatsUpdates(ctx, conn, "driver_track_stats", idMaps));
      plan.tableUpdates.put(
          "demo_driver_track_stats",
          collectDriverTrackStatsUpdates(ctx, conn, "demo_driver_track_stats", idMaps));
      plan.raceRecordUpdates.put(
          "race_records", collectRaceRecordUpdates(ctx, conn, "race_records", idMaps));
      plan.raceRecordUpdates.put(
          "demo_race_records", collectRaceRecordUpdates(ctx, conn, "demo_race_records", idMaps));
      plan.tableUpdates.put(
          "race_predictions", collectRacePredictionUpdates(ctx, conn, "race_predictions", idMaps));
      plan.tableUpdates.put(
          "demo_race_predictions",
          collectRacePredictionUpdates(ctx, conn, "demo_race_predictions", idMaps));
      plan.tableUpdates.put(
          "prediction_evaluations",
          collectPredictionEvaluationUpdates(ctx, conn, "prediction_evaluations", idMaps));
      plan.tableUpdates.put(
          "demo_prediction_evaluations",
          collectPredictionEvaluationUpdates(ctx, conn, "demo_prediction_evaluations", idMaps));
      plan.tableUpdates.put("elo_settings", collectEloSettingsUpdates(ctx, conn, idMaps));
      return plan;
    } catch (Exception e) {
      logger.error("Error planning database id migration", e);
      return null;
    }
  }

  private static int applyMigrationPlan(DatabaseContext ctx, MigrationPlan plan) {
    Connection conn = ctx.getConnection();
    try {
      boolean autoCommit = conn.getAutoCommit();
      conn.setAutoCommit(false);
      try {
        for (Map.Entry<String, List<RowUpdate>> entry : plan.tableUpdates.entrySet()) {
          applyRowUpdates(conn, entry.getKey(), entry.getValue());
        }
        for (Map.Entry<String, List<String[]>> entry : plan.raceRecordUpdates.entrySet()) {
          applyRaceRecordUpdates(conn, entry.getKey(), entry.getValue());
        }
        conn.commit();
      } catch (Exception e) {
        conn.rollback();
        throw e;
      } finally {
        conn.setAutoCommit(autoCommit);
      }
    } catch (Exception e) {
      logger.error("Error rewriting database ids", e);
      return -1;
    }
    return plan.primaryChangeCount;
  }

  private static List<RowUpdate> collectTrackedUpdates(
      DatabaseContext ctx,
      Connection conn,
      String table,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    Map<String, String> selfMap = idMaps.get(table);
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String newId = selfMap != null ? selfMap.getOrDefault(oldId, oldId) : oldId;
        node.remove(GlobalIds.FIELD);
        node.put("_id", newId);
        node.put("entity_id", newId);
        rewriteTrackedForeignKeys(ctx, table, node, idMaps, forceNew);
        if (!newId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static void rewriteTrackedForeignKeys(
      DatabaseContext ctx,
      String table,
      ObjectNode node,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    if ("drivers".equals(table)) {
      remapDriverLabels(ctx, node, idMaps);
      remapDriverAudioAssets(node, idMaps);
    } else if ("teams".equals(table)) {
      remapStringArray(ctx, "drivers", node.get("driverIds"), idMaps);
      remapDriverLabels(ctx, node, idMaps);
    } else if ("cars".equals(table)) {
      remapCarCustomValues(ctx, node, idMaps);
    } else if ("tracks".equals(table)) {
      remapTrackLanes(ctx, node, node.path("entity_id").asText(""), forceNew);
    } else if ("races".equals(table)) {
      remapTextField(ctx, "tracks", node, "track_entity_id", idMaps);
      remapTextField(ctx, "themes", node, "theme_id", idMaps);
      remapTextField(ctx, "custom_uis", node, "layout_id", idMaps);
      remapTextField(ctx, "custom_uis", node, "layoutId", idMaps);
      remapAssetMapValues(node.get("slots"), idMaps);
      remapAudioMapUrls(node.get("audio_slots"), idMaps);
      remapAudioMapUrls(node.get("audioSlots"), idMaps);
      remapAudioMapUrls(node.get("driver_audio_overrides"), idMaps);
      remapAudioMapUrls(node.get("driverAudioOverrides"), idMaps);
      remapTextField(ctx, "assets", node, "custom_rotation_asset_id", idMaps);
      remapTextField(ctx, "assets", node, "customRotationAssetId", idMaps);
    } else if ("themes".equals(table)) {
      remapThemeReferences(ctx, node, idMaps);
    } else if ("custom_uis".equals(table)) {
      remapCustomUiAssetReferences(node, idMaps);
      remapAudioMapUrls(node.get("driver_audio_overrides"), idMaps);
      remapAudioMapUrls(node.get("driverAudioOverrides"), idMaps);
    } else if ("events".equals(table) && node.get("races") instanceof ArrayNode) {
      for (JsonNode item : node.get("races")) {
        if (item instanceof ObjectNode) {
          ObjectNode obj = (ObjectNode) item;
          remapTextField(ctx, "races", obj, "race_id", idMaps);
          remapTextField(ctx, "races", obj, "raceId", idMaps);
        }
      }
    } else if ("seasons".equals(table) && node.get("races") instanceof ArrayNode) {
      for (JsonNode item : node.get("races")) {
        if (item instanceof ObjectNode) {
          remapSeasonRace(ctx, (ObjectNode) item, idMaps, forceNew);
        }
      }
    }
  }

  private static void remapSeasonRace(
      DatabaseContext ctx,
      ObjectNode rec,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    boolean isDemo = rec.path("is_demo").asBoolean(false);
    String histTable = isDemo ? "demo_race_history" : "race_history";
    String histId = textOrNull(rec, "history_record_id");
    if (histId != null) {
      rec.put("history_record_id", remapKnownOrValid(ctx, histTable, histId, idMaps, forceNew));
    }
    if (rec.get("driver_results") instanceof ArrayNode) {
      for (JsonNode dr : rec.get("driver_results")) {
        if (dr instanceof ObjectNode) {
          String dId = textOrNull((ObjectNode) dr, "driver_id");
          if (dId != null) {
            ((ObjectNode) dr).put("driver_id", remapParticipantId(ctx, dId, idMaps));
          }
        }
      }
    }
  }

  private static List<RowUpdate> collectResultUpdates(
      DatabaseContext ctx,
      Connection conn,
      String table,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    Map<String, String> selfMap = idMaps.get(table);
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String newId = selfMap != null ? selfMap.getOrDefault(oldId, oldId) : oldId;
        node.remove(GlobalIds.FIELD);
        node.put("_id", newId);
        remapResultFields(ctx, node, idMaps, forceNew);
        if (!newId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static void remapResultFields(
      DatabaseContext ctx,
      ObjectNode node,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    remapTextField(ctx, "races", node, "original_entity_id", idMaps);
    String srcRace = textOrNull(node, "source_race_id");
    if (srcRace != null && idMaps.get("races").containsKey(srcRace)) {
      node.put("source_race_id", idMaps.get("races").get(srcRace));
    }
    remapTextField(ctx, "seasons", node, "season_entity_id", idMaps);
    remapTextField(ctx, "events", node, "event_id", idMaps);
    remapEmbeddedRace(ctx, node.get("model"), idMaps, forceNew);
    remapEmbeddedModel(ctx, "tracks", node.get("track"), idMaps, forceNew);
    remapParticipants(ctx, node.get("drivers"), idMaps, forceNew);
    remapHeats(ctx, node.get("heats"), idMaps, forceNew);
    if (node.get("driver_results") instanceof ArrayNode) {
      for (JsonNode dr : node.get("driver_results")) {
        if (dr instanceof ObjectNode) {
          String dId = textOrNull((ObjectNode) dr, "driver_id");
          if (dId != null) {
            ((ObjectNode) dr).put("driver_id", remapParticipantId(ctx, dId, idMaps));
          }
        }
      }
    }
  }

  private static List<RowUpdate> collectSavedRaceUpdates(
      DatabaseContext ctx,
      Connection conn,
      String table,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String pk = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (pk == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        remapEmbeddedRace(ctx, node.get("model"), idMaps, forceNew);
        remapEmbeddedModel(ctx, "tracks", node.get("track"), idMaps, forceNew);
        remapParticipants(ctx, node.get("drivers"), idMaps, forceNew);
        remapHeats(ctx, node.get("heats"), idMaps, forceNew);
        if (!node.equals(original)) {
          updates.add(new RowUpdate(pk, pk, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static List<RowUpdate> collectGlobalStatsUpdates(
      DatabaseContext ctx, Connection conn, String table, Map<String, Map<String, String>> idMaps)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String newId = remapEntityId(ctx, "races", oldId, idMaps);
        if (node.has("_id")) {
          node.put("_id", newId);
        }
        if (textOrNull(node, "race_entity_id") != null) {
          node.put(
              "race_entity_id",
              remapEntityId(ctx, "races", node.get("race_entity_id").asText(), idMaps));
        }
        if (!newId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static List<RowUpdate> collectDriverStatsUpdates(
      DatabaseContext ctx, Connection conn, String table, Map<String, Map<String, String>> idMaps)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String dId = textOrNull(node, "driver_id");
        String rId = textOrNull(node, "race_id");
        if (dId == null || rId == null) {
          continue;
        }
        String newDriverId = remapParticipantId(ctx, dId, idMaps);
        String newRaceId = remapEntityId(ctx, "races", rId, idMaps);
        String newId = newDriverId + "_" + newRaceId;
        node.put("driver_id", newDriverId);
        node.put("race_id", newRaceId);
        if (node.has("_id")) {
          node.put("_id", newId);
        }
        if (!newId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static List<RowUpdate> collectDriverTrackStatsUpdates(
      DatabaseContext ctx, Connection conn, String table, Map<String, Map<String, String>> idMaps)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String dId = textOrNull(node, "driver_id");
        String tId = textOrNull(node, "track_id");
        if (dId == null || tId == null) {
          continue;
        }
        String newDriverId = remapParticipantId(ctx, dId, idMaps);
        String newTrackId = remapEntityId(ctx, "tracks", tId, idMaps);
        String newId = newDriverId + "_" + newTrackId;
        node.put("driver_id", newDriverId);
        node.put("track_id", newTrackId);
        if (node.has("_id")) {
          node.put("_id", newId);
        }
        if (!newId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static List<String[]> collectRaceRecordUpdates(
      DatabaseContext ctx, Connection conn, String table, Map<String, Map<String, String>> idMaps)
      throws SQLException {
    List<String[]> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT race_id FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("race_id");
        if (oldId == null) {
          continue;
        }
        String newId = remapEntityId(ctx, "races", oldId, idMaps);
        if (!newId.equals(oldId)) {
          updates.add(new String[] {newId, oldId});
        }
      }
    }
    return updates;
  }

  private static void applyRaceRecordUpdates(Connection conn, String table, List<String[]> updates)
      throws SQLException {
    if (updates.isEmpty()) {
      return;
    }
    try (PreparedStatement ps =
        conn.prepareStatement("UPDATE OR IGNORE " + table + " SET race_id = ? WHERE race_id = ?")) {
      for (String[] u : updates) {
        ps.setString(1, u[0]);
        ps.setString(2, u[1]);
        ps.addBatch();
      }
      ps.executeBatch();
    }
  }

  private static List<RowUpdate> collectRacePredictionUpdates(
      DatabaseContext ctx, Connection conn, String table, Map<String, Map<String, String>> idMaps)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String newRaceId = remapEntityId(ctx, "races", oldId, idMaps);
        if (node.has("_id")) {
          node.put("_id", newRaceId);
        }
        if (textOrNull(node, "race_id") != null) {
          node.put("race_id", remapEntityId(ctx, "races", node.get("race_id").asText(), idMaps));
        }
        remapPredictionSnapshot(ctx, node.get("pre_race"), idMaps);
        if (node.get("realtime_snapshots") instanceof ArrayNode) {
          for (JsonNode snap : node.get("realtime_snapshots")) {
            remapPredictionSnapshot(ctx, snap, idMaps);
          }
        }
        if (!newRaceId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newRaceId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static void remapPredictionSnapshot(
      DatabaseContext ctx, JsonNode snapNode, Map<String, Map<String, String>> idMaps) {
    if (!(snapNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode snap = (ObjectNode) snapNode;
    remapParticipantMapKeys(ctx, snap.get("win_probabilities"), idMaps);
    remapParticipantMapKeys(ctx, snap.get("podium_probabilities"), idMaps);
    if (snap.get("projected_standings") instanceof ArrayNode) {
      for (JsonNode p : snap.get("projected_standings")) {
        if (p instanceof ObjectNode) {
          String dId = textOrNull((ObjectNode) p, "driver_id");
          if (dId != null) {
            ((ObjectNode) p).put("driver_id", remapParticipantId(ctx, dId, idMaps));
          }
        }
      }
    }
    if (snap.get("heat_forecasts") instanceof ArrayNode) {
      for (JsonNode hf : snap.get("heat_forecasts")) {
        if (hf instanceof ObjectNode) {
          ObjectNode hfObj = (ObjectNode) hf;
          String winnerId = textOrNull(hfObj, "predicted_winner_id");
          if (winnerId != null) {
            hfObj.put("predicted_winner_id", remapParticipantId(ctx, winnerId, idMaps));
          }
          remapParticipantMapKeys(ctx, hfObj.get("driver_projected_laps"), idMaps);
        }
      }
    }
  }

  private static List<RowUpdate> collectPredictionEvaluationUpdates(
      DatabaseContext ctx, Connection conn, String table, Map<String, Map<String, String>> idMaps)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, table)) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM " + table;
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String oldId = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (oldId == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        String newRaceId = remapEntityId(ctx, "races", oldId, idMaps);
        if (node.has("_id")) {
          node.put("_id", newRaceId);
        }
        if (textOrNull(node, "race_id") != null) {
          node.put("race_id", remapEntityId(ctx, "races", node.get("race_id").asText(), idMaps));
        }
        if (node.get("driver_evaluations") instanceof ArrayNode) {
          for (JsonNode de : node.get("driver_evaluations")) {
            if (de instanceof ObjectNode) {
              String dId = textOrNull((ObjectNode) de, "driver_id");
              if (dId != null) {
                ((ObjectNode) de).put("driver_id", remapParticipantId(ctx, dId, idMaps));
              }
            }
          }
        }
        if (!newRaceId.equals(oldId) || !node.equals(original)) {
          updates.add(new RowUpdate(oldId, newRaceId, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static void remapEmbeddedRace(
      DatabaseContext ctx,
      JsonNode raceNode,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    if (!(raceNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode node = (ObjectNode) raceNode;
    remapEmbeddedModel(ctx, "races", node, idMaps, forceNew);
    remapTextField(ctx, "tracks", node, "track_entity_id", idMaps);
    remapTextField(ctx, "themes", node, "theme_id", idMaps);
    remapTextField(ctx, "assets", node, "custom_rotation_asset_id", idMaps);
    remapTextField(ctx, "assets", node, "customRotationAssetId", idMaps);
  }

  private static void remapParticipants(
      DatabaseContext ctx,
      JsonNode arrayNode,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    if (!(arrayNode instanceof ArrayNode)) {
      return;
    }
    for (JsonNode p : arrayNode) {
      if (p instanceof ObjectNode) {
        remapSingleParticipant(ctx, (ObjectNode) p, idMaps, forceNew);
      }
    }
  }

  private static void remapSingleParticipant(
      DatabaseContext ctx,
      ObjectNode p,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    remapEmbeddedDriver(ctx, p.get("driver"), idMaps, forceNew);
    JsonNode teamNode = p.get("team");
    if (teamNode instanceof ObjectNode) {
      remapEmbeddedModel(ctx, "teams", teamNode, idMaps, forceNew);
      remapStringArray(ctx, "drivers", teamNode.get("driverIds"), idMaps);
    }
    remapEmbeddedModel(ctx, "cars", p.get("car"), idMaps, forceNew);
    if (p.get("teamDrivers") instanceof ArrayNode) {
      for (JsonNode td : p.get("teamDrivers")) {
        remapEmbeddedDriver(ctx, td, idMaps, forceNew);
      }
    }
    if (p.get("driverCars") instanceof ArrayNode) {
      for (JsonNode dc : p.get("driverCars")) {
        if (dc instanceof ObjectNode) {
          ObjectNode dcObj = (ObjectNode) dc;
          remapTextField(ctx, "drivers", dcObj, "driverId", idMaps);
          remapEmbeddedModel(ctx, "cars", dcObj.get("car"), idMaps, forceNew);
        }
      }
    }
  }

  private static void remapHeats(
      DatabaseContext ctx,
      JsonNode heatsNode,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    if (!(heatsNode instanceof ArrayNode)) {
      return;
    }
    for (JsonNode h : heatsNode) {
      if (!(h instanceof ObjectNode) || !(h.get("drivers") instanceof ArrayNode)) {
        continue;
      }
      for (JsonNode dhd : h.get("drivers")) {
        if (!(dhd instanceof ObjectNode)) {
          continue;
        }
        ObjectNode dhdObj = (ObjectNode) dhd;
        if (dhdObj.get("driver") instanceof ObjectNode) {
          remapSingleParticipant(ctx, (ObjectNode) dhdObj.get("driver"), idMaps, forceNew);
        }
        remapEmbeddedDriver(ctx, dhdObj.get("actualDriver"), idMaps, forceNew);
        remapEmbeddedModel(ctx, "cars", dhdObj.get("car"), idMaps, forceNew);
        if (dhdObj.get("laps") instanceof ArrayNode) {
          for (JsonNode lap : dhdObj.get("laps")) {
            if (lap instanceof ObjectNode) {
              ObjectNode lapObj = (ObjectNode) lap;
              String dId = textOrNull(lapObj, "driverId");
              if (dId != null) {
                lapObj.put("driverId", remapParticipantId(ctx, dId, idMaps));
              }
            }
          }
        }
      }
    }
  }

  private static void remapEmbeddedDriver(
      DatabaseContext ctx,
      JsonNode driverNode,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    if (!(driverNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode node = (ObjectNode) driverNode;
    String oldId = textOrNull(node, "entity_id");
    String storedUid = !forceNew ? GlobalIds.uidIn(node.toString()) : null;
    node.remove(GlobalIds.FIELD);
    if (oldId != null && oldId.startsWith("t_")) {
      String newId = remapParticipantId(ctx, oldId, idMaps);
      node.put("entity_id", newId);
      if (node.has("_id")) {
        node.put("_id", newId);
      }
      remapDriverLabels(ctx, node, idMaps);
      remapDriverAudioAssets(node, idMaps);
      return;
    }
    String newId = oldId != null ? remapEntityId(ctx, "drivers", oldId, idMaps) : storedUid;
    if (newId != null) {
      node.put("entity_id", newId);
      if (node.has("_id")) {
        node.put("_id", newId);
      }
    }
    remapDriverLabels(ctx, node, idMaps);
    remapDriverAudioAssets(node, idMaps);
  }

  private static void remapEmbeddedModel(
      DatabaseContext ctx,
      String table,
      JsonNode modelNode,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    if (!(modelNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode node = (ObjectNode) modelNode;
    String storedUid = !forceNew ? validUid(node.path(GlobalIds.FIELD).asText(null)) : null;
    node.remove(GlobalIds.FIELD);
    String oldId = textOrNull(node, "entity_id");
    String newId = oldId != null ? remapEntityId(ctx, table, oldId, idMaps) : storedUid;
    if (newId != null) {
      node.put("entity_id", newId);
      if (node.has("_id")) {
        node.put("_id", newId);
      }
    }
    if ("tracks".equals(table)) {
      remapTrackLanes(ctx, node, newId != null ? newId : oldId, forceNew);
    } else if ("cars".equals(table)) {
      remapCarCustomValues(ctx, node, idMaps);
    } else if ("teams".equals(table)) {
      remapDriverLabels(ctx, node, idMaps);
    }
  }

  private static void remapStringArray(
      DatabaseContext ctx,
      String table,
      JsonNode arrayNode,
      Map<String, Map<String, String>> idMaps) {
    if (!(arrayNode instanceof ArrayNode)) {
      return;
    }
    ArrayNode arr = (ArrayNode) arrayNode;
    for (int i = 0; i < arr.size(); i++) {
      String val = arr.get(i).asText(null);
      if (val != null) {
        arr.set(i, remapEntityId(ctx, table, val, idMaps));
      }
    }
  }

  private static void remapParticipantMapKeys(
      DatabaseContext ctx, JsonNode mapNode, Map<String, Map<String, String>> idMaps) {
    if (!(mapNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode obj = (ObjectNode) mapNode;
    Map<String, JsonNode> remapped = new LinkedHashMap<>();
    Iterator<Map.Entry<String, JsonNode>> fields = obj.fields();
    while (fields.hasNext()) {
      Map.Entry<String, JsonNode> entry = fields.next();
      remapped.put(remapParticipantId(ctx, entry.getKey(), idMaps), entry.getValue());
    }
    obj.removeAll();
    for (Map.Entry<String, JsonNode> entry : remapped.entrySet()) {
      obj.set(entry.getKey(), entry.getValue());
    }
  }

  private static void remapTextField(
      DatabaseContext ctx,
      String table,
      ObjectNode obj,
      String field,
      Map<String, Map<String, String>> idMaps) {
    String val = textOrNull(obj, field);
    if (val != null) {
      obj.put(field, remapEntityId(ctx, table, val, idMaps));
    }
  }

  private static String remapParticipantId(
      DatabaseContext ctx, String id, Map<String, Map<String, String>> idMaps) {
    if (id == null || id.trim().isEmpty()) {
      return id;
    }
    if (id.startsWith("t_")) {
      return "t_" + remapEntityId(ctx, "teams", id.substring(2), idMaps);
    }
    return remapEntityId(ctx, "drivers", id, idMaps);
  }

  private static String remapKnownOrValid(
      DatabaseContext ctx,
      String table,
      String id,
      Map<String, Map<String, String>> idMaps,
      boolean forceNew) {
    Map<String, String> map = idMaps.get(table);
    if (map != null && map.containsKey(id)) {
      return map.get(id);
    }
    if (!forceNew && GlobalIds.isValid(id)) {
      return id.trim().toLowerCase(Locale.ROOT);
    }
    return GlobalIds.derivedUid(ctx, table, id);
  }

  private static String remapEntityId(
      DatabaseContext ctx, String table, String oldId, Map<String, Map<String, String>> idMaps) {
    if (oldId == null
        || oldId.trim().isEmpty()
        || !ResultIds.isRealEntity(oldId)
        || isBuiltInId(table, oldId)) {
      return oldId;
    }
    Map<String, String> map = idMaps.get(table);
    if (map != null) {
      if (map.containsKey(oldId)) {
        return map.get(oldId);
      }
      if (GlobalIds.isValid(oldId)) {
        String lower = oldId.trim().toLowerCase(Locale.ROOT);
        if (map.containsKey(lower)) {
          return map.get(lower);
        }
        return lower;
      }
    }
    return GlobalIds.isValid(oldId)
        ? oldId.trim().toLowerCase(Locale.ROOT)
        : GlobalIds.derivedUid(ctx, table, oldId);
  }

  private static boolean isBuiltInId(String table, String id) {
    if (id == null) {
      return false;
    }
    String norm = id.trim();
    if ("themes".equals(table)) {
      return RaceMediaDefaults.LEGACY_DEFAULT_THEME_ID.equals(norm)
          || RaceMediaDefaults.LEGACY_PRACTICE_THEME_ID.equals(norm)
          || RaceMediaDefaults.LEGACY_FUEL_THEME_ID.equals(norm)
          || RaceMediaDefaults.LEGACY_DRIVER_STATION_THEME_ID.equals(norm)
          || "heat_results_theme_rc2".equals(norm)
          || "race_results_theme_rc2".equals(norm)
          || "season_results_theme_rc2".equals(norm)
          || "prediction_results_theme_rc2".equals(norm)
          || "elo_rankings_theme_rc2".equals(norm)
          || "driver_results_theme_rc2".equals(norm);
    }
    if ("custom_uis".equals(table)) {
      return CustomUI.DEFAULT_FACTORY_UI_IDS.contains(norm);
    }
    if ("assets".equals(table)) {
      return norm.startsWith("default_");
    }
    return false;
  }

  private static String matchLegacyDefaultId(
      String table, String oldId, String json, Set<String> claimed) {
    if (!"2".equals(oldId)) {
      return null;
    }
    JsonNode tree = GlobalIds.parseOrNull(json);
    if (!(tree instanceof ObjectNode)) {
      return null;
    }
    boolean isDefault = tree.path("is_default").asBoolean(false);
    String name = tree.path("name").asText("");
    if ("themes".equals(table)
        && (isDefault || "Fuel Theme".equalsIgnoreCase(name))
        && !claimed.contains(RaceMediaDefaults.LEGACY_FUEL_THEME_ID)) {
      return RaceMediaDefaults.LEGACY_FUEL_THEME_ID;
    }
    if ("custom_uis".equals(table)
        && (isDefault || "Fuel UI".equalsIgnoreCase(name))
        && !claimed.contains(CustomUI.FUEL_UI_ID)) {
      return CustomUI.FUEL_UI_ID;
    }
    return null;
  }

  private static void remapTrackLanes(
      DatabaseContext ctx, ObjectNode trackNode, String trackId, boolean forceNew) {
    JsonNode lanes = trackNode.get("lanes");
    if (!(lanes instanceof ArrayNode)) {
      return;
    }
    Set<String> seen = new HashSet<>();
    for (int i = 0; i < lanes.size(); i++) {
      if (!(lanes.get(i) instanceof ObjectNode)) {
        continue;
      }
      ObjectNode lane = (ObjectNode) lanes.get(i);
      String oldId = textOrNull(lane, "entity_id");
      if (oldId == null) {
        oldId = textOrNull(lane, "_id");
      }
      String newId;
      if (!forceNew && GlobalIds.isValid(oldId)) {
        String norm = oldId.trim().toLowerCase(Locale.ROOT);
        newId = !seen.contains(norm) ? norm : GlobalIds.newUid();
      } else if (forceNew) {
        newId = GlobalIds.newUid();
      } else {
        String key =
            (trackId != null ? trackId : "") + ":" + i + ":" + (oldId != null ? oldId : "");
        String derived = GlobalIds.derivedUid(ctx, "lanes", key);
        newId = !seen.contains(derived) ? derived : GlobalIds.newUid();
      }
      seen.add(newId);
      lane.put("entity_id", newId);
      lane.put("_id", newId);
    }
  }

  private static void remapDriverLabels(
      DatabaseContext ctx, ObjectNode node, Map<String, Map<String, String>> idMaps) {
    remapStringArray(ctx, "driver_labels", node.get("labelIds"), idMaps);
    remapStringArray(ctx, "driver_labels", node.get("label_ids"), idMaps);
    remapStringArray(ctx, "driver_labels", node.get("labels"), idMaps);
  }

  private static void remapCarCustomValues(
      DatabaseContext ctx, ObjectNode node, Map<String, Map<String, String>> idMaps) {
    remapCarCustomValueArray(ctx, node.get("customValues"), idMaps);
    remapCarCustomValueArray(ctx, node.get("custom_values"), idMaps);
  }

  private static void remapCarCustomValueArray(
      DatabaseContext ctx, JsonNode valuesNode, Map<String, Map<String, String>> idMaps) {
    if (!(valuesNode instanceof ArrayNode)) {
      return;
    }
    for (JsonNode item : valuesNode) {
      if (item instanceof ObjectNode) {
        ObjectNode obj = (ObjectNode) item;
        remapTextField(ctx, "car_fields", obj, "fieldId", idMaps);
        remapTextField(ctx, "car_fields", obj, "field_id", idMaps);
      }
    }
  }

  private static void remapThemeReferences(
      DatabaseContext ctx, ObjectNode node, Map<String, Map<String, String>> idMaps) {
    remapTextField(ctx, "custom_uis", node, "uiId", idMaps);
    remapTextField(ctx, "custom_uis", node, "ui_id", idMaps);
    remapTextField(ctx, "custom_uis", node, "ui_layout_id", idMaps);
    remapTextField(ctx, "custom_uis", node, "custom_ui_id", idMaps);
    remapTextField(ctx, "themes", node, "driver_station_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "driverStationThemeId", idMaps);
    remapTextField(ctx, "themes", node, "driver_view_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "driverViewThemeId", idMaps);
    remapTextField(ctx, "themes", node, "heat_results_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "heatResultsThemeId", idMaps);
    remapTextField(ctx, "themes", node, "race_results_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "raceResultsThemeId", idMaps);
    remapTextField(ctx, "themes", node, "season_results_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "seasonResultsThemeId", idMaps);
    remapTextField(ctx, "themes", node, "prediction_results_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "predictionResultsThemeId", idMaps);
    remapTextField(ctx, "themes", node, "elo_rankings_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "eloRankingsThemeId", idMaps);
    remapTextField(ctx, "themes", node, "driver_results_theme_id", idMaps);
    remapTextField(ctx, "themes", node, "driverResultsThemeId", idMaps);
    remapStringArray(ctx, "themes", node.get("companion_theme_ids"), idMaps);
    remapStringArray(ctx, "themes", node.get("companionThemeIds"), idMaps);
    remapStringArray(ctx, "themes", node.get("window_theme_ids"), idMaps);
    remapStringArray(ctx, "themes", node.get("windowThemeIds"), idMaps);
    remapAssetMapValues(node.get("slots"), idMaps);
    remapAudioMapUrls(node.get("audio_slots"), idMaps);
    remapAudioMapUrls(node.get("driver_audio_overrides"), idMaps);
    remapAudioMapUrls(node.get("driverAudioOverrides"), idMaps);
  }

  private static void remapCustomUiAssetReferences(
      ObjectNode node, Map<String, Map<String, String>> idMaps) {
    Map<String, String> assetMap = idMaps.get("assets");
    if (assetMap == null || assetMap.isEmpty()) {
      return;
    }
    Map<String, String> tokenMap = new HashMap<>();
    for (Map.Entry<String, String> entry : assetMap.entrySet()) {
      if (entry.getKey() != null
          && entry.getValue() != null
          && !entry.getKey().equals(entry.getValue())) {
        tokenMap.put("imageset_" + entry.getKey(), "imageset_" + entry.getValue());
      }
    }
    if (tokenMap.isEmpty()) {
      return;
    }
    for (String field : CUSTOM_UI_JSON_FIELDS) {
      String raw = textOrNull(node, field);
      if (raw == null || !raw.contains("imageset_")) {
        continue;
      }
      JsonNode parsed = GlobalIds.parseOrNull(raw);
      if (parsed == null) {
        continue;
      }
      if (remapImageSetTokens(parsed, tokenMap)) {
        try {
          node.put(field, MAPPER.writeValueAsString(parsed));
        } catch (Exception e) {
          logger.warn("Could not serialize updated CustomUI field {}", field, e);
        }
      }
    }
  }

  private static boolean remapImageSetTokens(JsonNode node, Map<String, String> tokenMap) {
    boolean changed = false;
    if (node instanceof ObjectNode) {
      ObjectNode obj = (ObjectNode) node;
      Map<String, JsonNode> rebuilt = new LinkedHashMap<>();
      boolean keyChanged = false;
      Iterator<Map.Entry<String, JsonNode>> fields = obj.fields();
      while (fields.hasNext()) {
        Map.Entry<String, JsonNode> entry = fields.next();
        String key = entry.getKey();
        String nextKey = tokenMap.getOrDefault(key, key);
        if (!nextKey.equals(key)) {
          keyChanged = true;
          changed = true;
        }
        JsonNode val = entry.getValue();
        if (val != null && val.isTextual()) {
          String nextVal = tokenMap.getOrDefault(val.asText(), val.asText());
          if (!nextVal.equals(val.asText())) {
            val = obj.textNode(nextVal);
            entry.setValue(val);
            changed = true;
          }
        } else if (remapImageSetTokens(val, tokenMap)) {
          changed = true;
        }
        rebuilt.put(nextKey, val);
      }
      if (keyChanged) {
        obj.removeAll();
        for (Map.Entry<String, JsonNode> entry : rebuilt.entrySet()) {
          obj.set(entry.getKey(), entry.getValue());
        }
      }
    } else if (node instanceof ArrayNode) {
      ArrayNode arr = (ArrayNode) node;
      for (int i = 0; i < arr.size(); i++) {
        JsonNode item = arr.get(i);
        if (item != null && item.isTextual()) {
          String nextVal = tokenMap.getOrDefault(item.asText(), item.asText());
          if (!nextVal.equals(item.asText())) {
            arr.set(i, arr.textNode(nextVal));
            changed = true;
          }
        } else if (remapImageSetTokens(item, tokenMap)) {
          changed = true;
        }
      }
    }
    return changed;
  }

  private static void remapDriverAudioAssets(
      ObjectNode node, Map<String, Map<String, String>> idMaps) {
    Map<String, String> assetMap = idMaps.get("assets");
    if (assetMap == null || assetMap.isEmpty()) {
      return;
    }
    Iterator<Map.Entry<String, JsonNode>> fields = node.fields();
    while (fields.hasNext()) {
      Map.Entry<String, JsonNode> entry = fields.next();
      if (entry.getValue() instanceof ObjectNode) {
        ObjectNode audioNode = (ObjectNode) entry.getValue();
        String url = textOrNull(audioNode, "url");
        if (url != null && assetMap.containsKey(url)) {
          audioNode.put("url", assetMap.get(url));
        }
      }
    }
  }

  private static void remapAssetMapValues(
      JsonNode mapNode, Map<String, Map<String, String>> idMaps) {
    Map<String, String> assetMap = idMaps.get("assets");
    if (!(mapNode instanceof ObjectNode) || assetMap == null || assetMap.isEmpty()) {
      return;
    }
    ObjectNode obj = (ObjectNode) mapNode;
    Iterator<Map.Entry<String, JsonNode>> fields = obj.fields();
    while (fields.hasNext()) {
      Map.Entry<String, JsonNode> entry = fields.next();
      String val = entry.getValue().asText(null);
      if (val != null && assetMap.containsKey(val)) {
        entry.setValue(obj.textNode(assetMap.get(val)));
      }
    }
  }

  private static void remapAudioMapUrls(JsonNode mapNode, Map<String, Map<String, String>> idMaps) {
    Map<String, String> assetMap = idMaps.get("assets");
    if (!(mapNode instanceof ObjectNode) || assetMap == null || assetMap.isEmpty()) {
      return;
    }
    for (JsonNode val : mapNode) {
      if (val instanceof ObjectNode) {
        ObjectNode audio = (ObjectNode) val;
        String url = textOrNull(audio, "url");
        if (url != null && assetMap.containsKey(url)) {
          audio.put("url", assetMap.get(url));
        }
      }
    }
  }

  private static List<RowUpdate> collectEloSettingsUpdates(
      DatabaseContext ctx, Connection conn, Map<String, Map<String, String>> idMaps)
      throws Exception {
    List<RowUpdate> updates = new ArrayList<>();
    if (!GlobalIds.tableExists(conn, "elo_settings")) {
      return updates;
    }
    String sql = "SELECT entity_id, sequence_id, json_data FROM elo_settings";
    try (PreparedStatement ps = conn.prepareStatement(sql);
        ResultSet rs = ps.executeQuery()) {
      while (rs.next()) {
        String pk = rs.getString("entity_id");
        String seqId = rs.getString("sequence_id");
        String raw = rs.getString("json_data");
        JsonNode tree = GlobalIds.parseOrNull(raw);
        if (pk == null || !(tree instanceof ObjectNode)) {
          continue;
        }
        ObjectNode original = (ObjectNode) tree;
        ObjectNode node = original.deepCopy();
        remapEloRaceResetKeys(ctx, node.get("race_reset_at"), idMaps);
        remapEloRaceResetKeys(ctx, node.get("raceResetAt"), idMaps);
        remapEloSeasonResetKeys(ctx, node.get("season_reset_at"), idMaps);
        remapEloSeasonResetKeys(ctx, node.get("seasonResetAt"), idMaps);
        if (!node.equals(original)) {
          updates.add(new RowUpdate(pk, pk, seqId, MAPPER.writeValueAsString(node)));
        }
      }
    }
    return updates;
  }

  private static void remapEloRaceResetKeys(
      DatabaseContext ctx, JsonNode mapNode, Map<String, Map<String, String>> idMaps) {
    if (!(mapNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode obj = (ObjectNode) mapNode;
    Map<String, JsonNode> remapped = new LinkedHashMap<>();
    Iterator<Map.Entry<String, JsonNode>> fields = obj.fields();
    while (fields.hasNext()) {
      Map.Entry<String, JsonNode> entry = fields.next();
      String key = entry.getKey();
      String newKey =
          key.startsWith("demo:")
              ? "demo:" + remapEntityId(ctx, "races", key.substring("demo:".length()), idMaps)
              : remapEntityId(ctx, "races", key, idMaps);
      remapped.put(newKey, entry.getValue());
    }
    obj.removeAll();
    for (Map.Entry<String, JsonNode> entry : remapped.entrySet()) {
      obj.set(entry.getKey(), entry.getValue());
    }
  }

  private static void remapEloSeasonResetKeys(
      DatabaseContext ctx, JsonNode mapNode, Map<String, Map<String, String>> idMaps) {
    if (!(mapNode instanceof ObjectNode)) {
      return;
    }
    ObjectNode obj = (ObjectNode) mapNode;
    Map<String, JsonNode> remapped = new LinkedHashMap<>();
    Iterator<Map.Entry<String, JsonNode>> fields = obj.fields();
    while (fields.hasNext()) {
      Map.Entry<String, JsonNode> entry = fields.next();
      remapped.put(remapEntityId(ctx, "seasons", entry.getKey(), idMaps), entry.getValue());
    }
    obj.removeAll();
    for (Map.Entry<String, JsonNode> entry : remapped.entrySet()) {
      obj.set(entry.getKey(), entry.getValue());
    }
  }

  private static int applyRowUpdates(Connection conn, String table, List<RowUpdate> updates)
      throws SQLException {
    if (updates.isEmpty()) {
      return 0;
    }
    try (PreparedStatement del =
        conn.prepareStatement("DELETE FROM " + table + " WHERE entity_id = ?")) {
      for (RowUpdate u : updates) {
        del.setString(1, u.oldPk);
        del.addBatch();
      }
      del.executeBatch();
    }
    String insertSql =
        "INSERT OR REPLACE INTO " + table + " (entity_id, sequence_id, json_data) VALUES (?, ?, ?)";
    try (PreparedStatement ins = conn.prepareStatement(insertSql)) {
      for (RowUpdate u : updates) {
        ins.setString(1, u.newPk);
        ins.setString(2, u.sequenceId);
        ins.setString(3, u.json);
        ins.addBatch();
      }
      ins.executeBatch();
    }
    return updates.size();
  }

  private static String textOrNull(ObjectNode node, String field) {
    JsonNode v = node.get(field);
    if (v == null || v.isNull() || !v.isTextual()) {
      return null;
    }
    String s = v.asText();
    return s.trim().isEmpty() ? null : s;
  }

  private static String validUid(String s) {
    return GlobalIds.isValid(s) ? s.trim().toLowerCase(Locale.ROOT) : null;
  }
}
