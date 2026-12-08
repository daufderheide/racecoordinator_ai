package com.antigravity.util;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Model;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Global ids (#1328): everything that can be synced and that produces race data gets a {@code uid},
 * a UUID that is the same on every PC. The local {@code entity_id} (a counter per PC) stays the key
 * inside one database; the {@code uid} says which driver, car or track it is everywhere.
 *
 * <ul>
 *   <li>Only the server sets it: {@link #withUid} runs on every save of a tracked table, so an
 *       edit, a Builder or the client can't lose it.
 *   <li>A new row gets a random UUID. A row that existed before global ids gets one worked out from
 *       the database's own id and its entity id ({@link #derivedUid}), so a copy of it kept inside
 *       old race history can still find the same uid after the row is deleted.
 *   <li>A database restored from the bundled factory defaults gets new ids ({@link #renew}), so
 *       every new database has its own drivers and tracks.
 * </ul>
 */
public final class GlobalIds {

  private static final Logger logger = LoggerFactory.getLogger(GlobalIds.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();

  /** The JSON field that holds the global id. */
  public static final String FIELD = "uid";

  /** The {@code system_info} key of this database's own id. */
  public static final String DATABASE_UID_KEY = "database_uid";

  /** The tables whose rows get a global id. */
  public static final Set<String> TABLES =
      Collections.unmodifiableSet(
          new LinkedHashSet<>(
              Arrays.asList("drivers", "teams", "cars", "tracks", "races", "seasons", "events")));

  private static final Pattern UUID_PATTERN =
      Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$");

  private GlobalIds() {}

  public static boolean isTracked(String tableName) {
    return tableName != null && TABLES.contains(tableName.trim().toLowerCase(Locale.ROOT));
  }

  /** True for a UUID in its normal text form (either case). */
  public static boolean isValid(String uid) {
    return uid != null && UUID_PATTERN.matcher(uid.trim().toLowerCase(Locale.ROOT)).matches();
  }

  public static String newUid() {
    return UUID.randomUUID().toString();
  }

  /** This database's own id, made the first time it's needed. */
  public static String databaseUid(DatabaseContext ctx) {
    String stored = ctx.getSystemInfo(DATABASE_UID_KEY);
    if (isValid(stored)) {
      return stored.trim().toLowerCase(Locale.ROOT);
    }
    String created = newUid();
    ctx.setSystemInfo(DATABASE_UID_KEY, created);
    return created;
  }

  /** The fixed uid of a row that existed before global ids: always the same for the same row. */
  public static String derivedUid(DatabaseContext ctx, String tableName, String entityId) {
    return derivedUid(UUID.fromString(databaseUid(ctx)), tableName, entityId);
  }

  private static String derivedUid(UUID seed, String tableName, String entityId) {
    return nameUuidV5(seed, tableName.trim().toLowerCase(Locale.ROOT) + ":" + entityId).toString();
  }

  /**
   * The global id of the row with this entity id: the stored one, else the fixed one (for a row
   * that's no longer there). Null without an entity id.
   */
  public static String uidOfEntityId(DatabaseContext ctx, String tableName, String entityId) {
    if (ctx == null || entityId == null || entityId.trim().isEmpty()) {
      return null;
    }
    String stored = storedUid(ctx, tableName, entityId);
    return stored != null ? stored : derivedUid(ctx, tableName, entityId);
  }

  /**
   * The global id of a model: its own {@code uid}, else the stored row's, else the fixed one for
   * its entity id (for old copies inside race history). Null without an entity id.
   */
  public static String uidOf(DatabaseContext ctx, String tableName, Model model) {
    if (model == null) {
      return null;
    }
    if (isValid(model.getUid())) {
      return model.getUid().trim().toLowerCase(Locale.ROOT);
    }
    String entityId = model.getEntityId();
    if (entityId == null || entityId.trim().isEmpty() || ctx == null) {
      return null;
    }
    String stored = storedUid(ctx, tableName, entityId);
    return stored != null ? stored : derivedUid(ctx, tableName, entityId);
  }

  /** The model with this global id, or null (also for a missing or broken id). */
  public static <T extends Model> T findByUid(List<T> models, String uid) {
    if (!isValid(uid) || models == null) {
      return null;
    }
    String wanted = uid.trim().toLowerCase(Locale.ROOT);
    for (T m : models) {
      if (m != null
          && m.getUid() != null
          && wanted.equals(m.getUid().trim().toLowerCase(Locale.ROOT))) {
        return m;
      }
    }
    return null;
  }

  /**
   * Puts the right uid into a row's JSON before it's saved:
   *
   * <ol>
   *   <li>the stored row's uid, whatever the new JSON says;
   *   <li>else, for a row that is already stored without one, its fixed uid;
   *   <li>else, for a new row, the uid it brings when that's valid and no other row has it (an
   *       import keeping a driver's id);
   *   <li>else a new random uid (a new or copied row).
   * </ol>
   */
  public static String withUid(
      DatabaseContext ctx, String tableName, String entityId, String json, String existingJson) {
    try {
      JsonNode tree = MAPPER.readTree(json);
      if (!(tree instanceof ObjectNode)) {
        return json;
      }
      ObjectNode node = (ObjectNode) tree;
      String uid = uidIn(existingJson);
      if (uid == null && existingJson != null && !existingJson.trim().isEmpty()) {
        uid = derivedUid(ctx, tableName, entityId);
      }
      if (uid == null) {
        String incoming = node.path(FIELD).asText(null);
        if (isValid(incoming)
            && !usedByOtherRow(
                ctx, tableName, entityId, incoming.trim().toLowerCase(Locale.ROOT))) {
          uid = incoming.trim().toLowerCase(Locale.ROOT);
        } else {
          uid = newUid();
        }
      }
      node.put(FIELD, uid);
      return MAPPER.writeValueAsString(node);
    } catch (Exception e) {
      logger.warn("Could not set the global id of a row in {}", tableName, e);
      return json;
    }
  }

  /** Gives every row without a uid its fixed one. Safe to run any time; returns rows changed. */
  public static int backfill(DatabaseContext ctx) {
    return rewrite(ctx, false);
  }

  /**
   * Gives this database a new own id and every tracked row a new uid. For a database that was just
   * made from the bundled factory defaults, so new databases never share drivers or tracks.
   */
  public static int renew(DatabaseContext ctx) {
    if (ctx == null || ctx.getConnection() == null) {
      return 0;
    }
    ctx.setSystemInfo(DATABASE_UID_KEY, newUid());
    return rewrite(ctx, true);
  }

  private static int rewrite(DatabaseContext ctx, boolean allRows) {
    if (ctx == null || ctx.getConnection() == null) {
      return 0;
    }
    UUID seed = UUID.fromString(databaseUid(ctx));
    int changed = 0;
    for (String table : TABLES) {
      if (!tableExists(ctx.getConnection(), table)) {
        continue;
      }
      String select =
          "SELECT entity_id, json_data FROM "
              + table
              + (allRows ? "" : " WHERE " + uidExpression() + " IS NULL");
      List<String[]> updates = new ArrayList<>();
      try (PreparedStatement ps = ctx.getConnection().prepareStatement(select);
          ResultSet rs = ps.executeQuery()) {
        while (rs.next()) {
          String entityId = rs.getString("entity_id");
          JsonNode tree = parseOrNull(rs.getString("json_data"));
          if (entityId == null || !(tree instanceof ObjectNode)) {
            continue;
          }
          ((ObjectNode) tree).put(FIELD, derivedUid(seed, table, entityId));
          updates.add(new String[] {MAPPER.writeValueAsString(tree), entityId});
        }
      } catch (Exception e) {
        logger.error("Could not read {} to set global ids", table, e);
        continue;
      }
      changed += writeAll(ctx.getConnection(), table, updates);
    }
    if (changed > 0) {
      logger.info("Set global ids on {} rows", changed);
    }
    return changed;
  }

  static int writeAll(Connection conn, String table, List<String[]> updates) {
    if (updates.isEmpty()) {
      return 0;
    }
    String sql = "UPDATE " + table + " SET json_data = ? WHERE entity_id = ?";
    try {
      boolean autoCommit = conn.getAutoCommit();
      conn.setAutoCommit(false);
      try (PreparedStatement ps = conn.prepareStatement(sql)) {
        for (String[] u : updates) {
          ps.setString(1, u[0]);
          ps.setString(2, u[1]);
          ps.addBatch();
        }
        ps.executeBatch();
        conn.commit();
      } catch (SQLException e) {
        conn.rollback();
        throw e;
      } finally {
        conn.setAutoCommit(autoCommit);
      }
      return updates.size();
    } catch (SQLException e) {
      logger.error("Could not set global ids in {}", table, e);
      return 0;
    }
  }

  static String storedUid(DatabaseContext ctx, String tableName, String entityId) {
    if (ctx.getConnection() == null || !isTracked(tableName)) {
      return null;
    }
    if (!tableExists(ctx.getConnection(), tableName)) {
      return null;
    }
    String sql = "SELECT " + uidExpression() + " AS uid FROM " + tableName + " WHERE entity_id = ?";
    try (PreparedStatement ps = ctx.getConnection().prepareStatement(sql)) {
      ps.setString(1, entityId);
      try (ResultSet rs = ps.executeQuery()) {
        if (rs.next() && isValid(rs.getString("uid"))) {
          return rs.getString("uid").trim().toLowerCase(Locale.ROOT);
        }
      }
    } catch (SQLException e) {
      logger.warn("Could not read the global id of {} {}", tableName, entityId, e);
    }
    return null;
  }

  static boolean usedByOtherRow(
      DatabaseContext ctx, String tableName, String entityId, String uid) {
    if (ctx == null || ctx.getConnection() == null) {
      return false;
    }
    String sql =
        "SELECT 1 FROM "
            + tableName
            + " WHERE lower("
            + uidExpression()
            + ") = ? AND entity_id <> ? LIMIT 1";
    try (PreparedStatement ps = ctx.getConnection().prepareStatement(sql)) {
      ps.setString(1, uid);
      ps.setString(2, entityId != null ? entityId : "");
      try (ResultSet rs = ps.executeQuery()) {
        return rs.next();
      }
    } catch (SQLException e) {
      logger.warn("Could not check the global id {} in {}", uid, tableName, e);
      return true;
    }
  }

  static boolean tableExists(Connection conn, String tableName) {
    String sql = "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?";
    try (PreparedStatement ps = conn.prepareStatement(sql)) {
      ps.setString(1, tableName);
      try (ResultSet rs = ps.executeQuery()) {
        return rs.next();
      }
    } catch (SQLException e) {
      return false;
    }
  }

  /** The row's uid in SQL; a row with broken JSON reads as none instead of failing the query. */
  static String uidExpression() {
    return "(CASE WHEN json_valid(json_data) THEN json_extract(json_data, '$." + FIELD + "') END)";
  }

  static String uidIn(String json) {
    JsonNode tree = parseOrNull(json);
    if (tree == null) {
      return null;
    }
    String uid = tree.path(FIELD).asText(null);
    return isValid(uid) ? uid.trim().toLowerCase(Locale.ROOT) : null;
  }

  static JsonNode parseOrNull(String json) {
    if (json == null || json.trim().isEmpty()) {
      return null;
    }
    try {
      return MAPPER.readTree(json);
    } catch (Exception e) {
      return null;
    }
  }

  /** A name-based UUID (version 5, SHA-1), as in RFC 4122. */
  static UUID nameUuidV5(UUID namespace, String name) {
    try {
      MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
      ByteBuffer ns = ByteBuffer.allocate(16);
      ns.putLong(namespace.getMostSignificantBits());
      ns.putLong(namespace.getLeastSignificantBits());
      sha1.update(ns.array());
      sha1.update(name.getBytes(StandardCharsets.UTF_8));
      byte[] hash = sha1.digest();
      hash[6] = (byte) ((hash[6] & 0x0f) | 0x50);
      hash[8] = (byte) ((hash[8] & 0x3f) | 0x80);
      ByteBuffer out = ByteBuffer.wrap(hash, 0, 16);
      return new UUID(out.getLong(), out.getLong());
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-1 is not available", e);
    }
  }
}
