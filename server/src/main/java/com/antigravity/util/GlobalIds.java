package com.antigravity.util;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Model;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Global ids (#1328): every user-created entity ({@link #TABLES} and {@link ResultIds#TABLES}) uses
 * a UUID as its {@code entity_id} ({@code _id} for race results).
 *
 * <ul>
 *   <li>New rows created by handlers, importers, or copy operations get a random UUID via {@link
 *       #newUid()} (or keep a valid unused UUID brought by an import).
 *   <li>Existing databases with legacy local counter ids ({@code "1"}, {@code "2"}, ...) or a
 *       separate {@code uid} field are migrated once on open/import by {@link #migrate}, preserving
 *       any stored {@code uid} or deriving a deterministic UUID via {@link #derivedUid} while
 *       preserving built-in default ids for factory themes, custom UIs, and default assets.
 *   <li>Databases restored from {@code factory_default.zip} get fresh unique ids via {@link #renew}
 *       so new databases never share drivers, teams, tracks, or races.
 * </ul>
 */
public final class GlobalIds {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  /** The legacy JSON field that held the separate global id before unification. */
  public static final String FIELD = "uid";

  /** The {@code system_info} key of this database's own id. */
  public static final String DATABASE_UID_KEY = "database_uid";

  /** The {@code system_info} key recording that legacy ids have been migrated to UUIDs. */
  public static final String MIGRATED_KEY = "global_entity_ids_v2";

  /** The tables whose user-created rows use global UUIDs as their {@code entity_id}. */
  public static final Set<String> TABLES =
      Collections.unmodifiableSet(
          new LinkedHashSet<>(
              Arrays.asList(
                  "drivers",
                  "teams",
                  "cars",
                  "tracks",
                  "races",
                  "seasons",
                  "events",
                  "driver_labels",
                  "car_fields",
                  "themes",
                  "custom_uis",
                  "assets")));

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

  /** The fixed uid of a legacy row: always the same for the same (database, table, legacy id). */
  public static String derivedUid(DatabaseContext ctx, String tableName, String entityId) {
    return derivedUid(UUID.fromString(databaseUid(ctx)), tableName, entityId);
  }

  static String derivedUid(UUID seed, String tableName, String entityId) {
    return nameUuidV5(seed, tableName.trim().toLowerCase(Locale.ROOT) + ":" + entityId).toString();
  }

  /**
   * The global id of the row with this entity id: the id itself if it is a UUID, else the fixed
   * derived UUID for a legacy/deleted real entity. Null for empty or synthetic ids.
   */
  public static String uidOfEntityId(DatabaseContext ctx, String tableName, String entityId) {
    if (entityId == null || entityId.trim().isEmpty()) {
      return null;
    }
    if (isValid(entityId)) {
      return entityId.trim().toLowerCase(Locale.ROOT);
    }
    if (ctx == null || !ResultIds.isRealEntity(entityId)) {
      return null;
    }
    return derivedUid(ctx, tableName, entityId);
  }

  /** The global id of a model: its {@code entity_id} if valid, else derived for legacy ids. */
  public static String uidOf(DatabaseContext ctx, String tableName, Model model) {
    if (model == null) {
      return null;
    }
    return uidOfEntityId(ctx, tableName, model.getEntityId());
  }

  /** The model with this entity id (case-insensitive for UUIDs), or null. */
  public static <T extends Model> T findByEntityId(List<T> models, String id) {
    if (id == null || id.trim().isEmpty() || models == null) {
      return null;
    }
    String wanted = id.trim();
    boolean isUuid = isValid(wanted);
    for (T m : models) {
      if (m == null || m.getEntityId() == null) {
        continue;
      }
      String candidate = m.getEntityId().trim();
      if (isUuid ? wanted.equalsIgnoreCase(candidate) : wanted.equals(candidate)) {
        return m;
      }
    }
    return null;
  }

  /** Migrates any legacy local ids or separate {@code uid} fields to unified UUID entity ids. */
  public static int migrate(DatabaseContext ctx) {
    return GlobalIdMigrator.migrate(ctx);
  }

  /**
   * Gives this database a new own id and every tracked/result row a new UUID {@code entity_id},
   * updating all internal references. Used when creating a database from factory defaults.
   */
  public static int renew(DatabaseContext ctx) {
    return GlobalIdMigrator.renew(ctx);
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
