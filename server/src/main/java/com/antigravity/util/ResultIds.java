package com.antigravity.util;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Global ids for race results (#1328). A result keeps full copies of the race setup, track,
 * drivers, teams and cars it was run with. Those copies come from the race as it ran, not from the
 * database, so they don't carry their {@code uid}. Every time a result is saved, {@link #withUids}
 * stamps each copy with the uid of the row it was copied from, so a result still says exactly who
 * raced after a driver is renamed or deleted, and on any PC it's synced to.
 *
 * <p>The result itself gets a {@code uid} too: a result saved by this app already has a UUID as its
 * id, which becomes its uid; an imported result keeps the uid it brings.
 */
public final class ResultIds {

  private static final Logger logger = LoggerFactory.getLogger(ResultIds.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();

  /** The tables that hold race results. */
  public static final Set<String> TABLES =
      Collections.unmodifiableSet(
          new LinkedHashSet<>(Arrays.asList("race_history", "demo_race_history")));

  private ResultIds() {}

  public static boolean isResultTable(String tableName) {
    return tableName != null && TABLES.contains(tableName.trim().toLowerCase(Locale.ROOT));
  }

  /** This PC's id, for stamping the results it runs; null when the app config isn't loaded. */
  public static String installationIdOf(DatabaseContext ctx) {
    return ctx != null && ctx.getConfigService() != null
        ? ctx.getConfigService().getInstallationId()
        : null;
  }

  /**
   * Puts the result's uid into its JSON and stamps the copies inside it, before it's saved. The
   * result's uid is the stored one; else one it brings when no other result has it (an import);
   * else its own id when that's a UUID; else a fixed one for an old result, or a new one.
   */
  public static String withUids(
      DatabaseContext ctx, String tableName, String entityId, String json, String existingJson) {
    try {
      JsonNode tree = MAPPER.readTree(json);
      if (!(tree instanceof ObjectNode)) {
        return json;
      }
      ObjectNode node = (ObjectNode) tree;
      node.put(GlobalIds.FIELD, resultUid(ctx, tableName, entityId, node, existingJson));
      stampCopies(ctx, node, new HashMap<>());
      return MAPPER.writeValueAsString(node);
    } catch (Exception e) {
      logger.warn("Could not set the global ids of a result in {}", tableName, e);
      return json;
    }
  }

  private static String resultUid(
      DatabaseContext ctx,
      String tableName,
      String entityId,
      ObjectNode node,
      String existingJson) {
    String stored = GlobalIds.uidIn(existingJson);
    if (stored != null) {
      return stored;
    }
    String incoming = node.path(GlobalIds.FIELD).asText(null);
    if (GlobalIds.isValid(incoming)) {
      String uid = incoming.trim().toLowerCase(Locale.ROOT);
      if (!GlobalIds.usedByOtherRow(ctx, tableName, entityId, uid)) {
        return uid;
      }
    }
    if (GlobalIds.isValid(entityId)) {
      String uid = entityId.trim().toLowerCase(Locale.ROOT);
      if (!GlobalIds.usedByOtherRow(ctx, tableName, entityId, uid)) {
        return uid;
      }
    }
    boolean alreadyStored = existingJson != null && !existingJson.trim().isEmpty();
    return alreadyStored && entityId != null
        ? GlobalIds.derivedUid(ctx, tableName, entityId)
        : GlobalIds.newUid();
  }

  /** The copies a result keeps, and the table each one comes from. */
  private static void stampCopies(
      DatabaseContext ctx, ObjectNode result, Map<String, String> cache) {
    stamp(ctx, result.get("model"), "races", cache);
    stamp(ctx, result.get("track"), "tracks", cache);
    JsonNode participants = result.get("drivers");
    if (participants == null || !participants.isArray()) {
      return;
    }
    for (JsonNode p : participants) {
      stamp(ctx, p.get("driver"), "drivers", cache);
      stamp(ctx, p.get("team"), "teams", cache);
      stamp(ctx, p.get("car"), "cars", cache);
      JsonNode teamDrivers = p.get("teamDrivers");
      if (teamDrivers != null && teamDrivers.isArray()) {
        for (JsonNode d : teamDrivers) {
          stamp(ctx, d, "drivers", cache);
        }
      }
      JsonNode driverCars = p.get("driverCars");
      if (driverCars != null && driverCars.isArray()) {
        for (JsonNode dc : driverCars) {
          stamp(ctx, dc.get("car"), "cars", cache);
        }
      }
    }
  }

  private static void stamp(
      DatabaseContext ctx, JsonNode copy, String table, Map<String, String> cache) {
    if (!(copy instanceof ObjectNode)) {
      return;
    }
    ObjectNode node = (ObjectNode) copy;
    String own = node.path(GlobalIds.FIELD).asText(null);
    if (GlobalIds.isValid(own)) {
      node.put(GlobalIds.FIELD, own.trim().toLowerCase(Locale.ROOT));
      return;
    }
    String entityId = node.path("entity_id").asText(null);
    if (!isRealEntity(entityId)) {
      return;
    }
    String uid =
        cache.computeIfAbsent(
            table + ":" + entityId,
            k -> {
              String stored = GlobalIds.storedUid(ctx, table, entityId);
              return stored != null ? stored : GlobalIds.derivedUid(ctx, table, entityId);
            });
    node.put(GlobalIds.FIELD, uid);
  }

  /** False for empty lanes, step-up places and drivers that only exist in synced club races. */
  private static boolean isRealEntity(String entityId) {
    if (entityId == null || entityId.trim().isEmpty()) {
      return false;
    }
    return !Driver.EMPTY_DRIVER_ID.equals(entityId)
        && !entityId.startsWith(Driver.STEP_UP_DRIVER_ID_PREFIX)
        && !entityId.startsWith("club-")
        && !entityId.startsWith("sync");
  }

  /**
   * Stamps every result that has no uid yet: once per result, the first time its database is opened
   * with this version. Done while the drivers, cars and tracks still exist, so old results keep
   * pointing at the right ones. Returns the results changed.
   */
  public static int backfill(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return 0;
    }
    int changed = 0;
    for (String table : TABLES) {
      if (!GlobalIds.tableExists(ctx.getConnection(), table)) {
        continue;
      }
      String select =
          "SELECT entity_id, json_data FROM "
              + table
              + " WHERE "
              + GlobalIds.uidExpression()
              + " IS NULL";
      List<String[]> rows = new ArrayList<>();
      try (PreparedStatement ps = ctx.getConnection().prepareStatement(select);
          ResultSet rs = ps.executeQuery()) {
        while (rs.next()) {
          rows.add(new String[] {rs.getString("entity_id"), rs.getString("json_data")});
        }
      } catch (Exception e) {
        logger.error("Could not read {} to set global ids", table, e);
        continue;
      }
      List<String[]> updates = new ArrayList<>();
      for (String[] row : rows) {
        if (row[0] == null || !(GlobalIds.parseOrNull(row[1]) instanceof ObjectNode)) {
          continue;
        }
        String json = withUids(ctx, table, row[0], row[1], row[1]);
        if (!json.equals(row[1])) {
          updates.add(new String[] {json, row[0]});
        }
      }
      changed += GlobalIds.writeAll(ctx.getConnection(), table, updates);
    }
    if (changed > 0) {
      logger.info("Set global ids on {} race results", changed);
    }
    return changed;
  }
}
