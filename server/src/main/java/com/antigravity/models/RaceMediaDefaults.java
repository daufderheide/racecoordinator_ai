package com.antigravity.models;

import com.antigravity.context.DatabaseContext;
import com.antigravity.proto.RaceFlag;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.HashMap;
import java.util.Map;

/** Shared defaults and flag resolution helpers for Race image and audio slots. */
public final class RaceMediaDefaults {

  public static final String LEGACY_DEFAULT_THEME_ID = "default_classic_rc_ai";
  public static final String LEGACY_PRACTICE_THEME_ID = "practice_theme_rc_ai";
  public static final String LEGACY_FUEL_THEME_ID = "default_fuel_theme_rc_ai";
  public static final String LEGACY_DRIVER_STATION_THEME_ID = "driver_station_theme_rc_ai";

  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

  private RaceMediaDefaults() {}

  public static String getFactoryLayoutIdForLegacyThemeId(String themeId) {
    if (LEGACY_DEFAULT_THEME_ID.equals(themeId)) return CustomUI.DEFAULT_UI_ID;
    if (LEGACY_PRACTICE_THEME_ID.equals(themeId)) return CustomUI.PRACTICE_UI_ID;
    if (LEGACY_FUEL_THEME_ID.equals(themeId)) return CustomUI.FUEL_UI_ID;
    return null;
  }

  public static Map<String, String> createDefaultSlots() {
    Map<String, String> slots = new HashMap<>();
    slots.put("flag.racing", "default_flag_green");
    slots.put("flag.heat_paused", "default_flag_yellow");
    slots.put("flag.heat_over", "default_flag_red");
    slots.put("flag.race_over", "default_flag_checkered");
    slots.put("flag.not_started", "default_flag_red");
    slots.put("flag.starting", "default_flag_red");
    slots.put("flag.restarting", "default_flag_yellow");
    slots.put("flag.one_lap_to_go", "default_flag_white");
    slots.put("flag.heat_finishing", "default_flag_checkered");
    slots.put("flag.warmup", "default_flag_green_yellow");
    slots.put("flag.racing_yellow", "default_flag_green_yellow");
    slots.put("flag.driver_finished", "default_flag_red");
    slots.put("flag.penalty", "default_flag_black");
    slots.put("flag.disqualified", "default_flag_black");
    slots.put("lamp.red.on", "default_start_red_on");
    slots.put("lamp.red.dim", "default_start_red_dim");
    slots.put("lamp.green", "default_start_green");
    slots.put("gauge.fuel", "default_fuel_gauge");
    return slots;
  }

  public static Map<String, AudioConfig> createDefaultAudioSlots() {
    Map<String, AudioConfig> as = new HashMap<>();
    as.put("audio.countdown", new AudioConfig("audio_set", "default_countdown", null));
    as.put("audio.seconds_left", new AudioConfig("audio_set", "default_seconds_left", null));
    as.put("audio.laps_left", new AudioConfig("audio_set", "default_laps_left", null));
    as.put("audio.auto_start", new AudioConfig("audio_set", "default_auto_start", null));
    as.put("audio.auto_advance", new AudioConfig("audio_set", "default_auto_advance", null));
    as.put("audio.yellowflag", new AudioConfig("preset", "default_yellow_flag", null));
    as.put("audio.seconds_left.halfway", new AudioConfig("preset", "default_heat_half", null));
    as.put("audio.heat_over", new AudioConfig("preset", "default_heat_over", null));
    as.put("audio.race_over", new AudioConfig("preset", "default_race_over", null));
    as.put(
        "audio.min_lap_time", new AudioConfig("tts", null, "Min lap time for {driver.nickname}"));
    return as;
  }

  public static boolean migrateLegacySlots(Map<String, String> s, boolean isDefault) {
    if (s == null) {
      return false;
    }
    boolean updated = false;
    String green = s.remove("flag.green");
    String yellow = s.remove("flag.yellow");
    String red = s.remove("flag.red");
    String white = s.remove("flag.white");
    String yellowgreen = s.remove("flag.yellowgreen");
    String checkered = s.remove("flag.checkered");
    String black = s.remove("flag.black");

    if (green != null) {
      if (!s.containsKey("flag.racing")) s.put("flag.racing", green);
      updated = true;
    }
    if (yellow != null) {
      if (!s.containsKey("flag.heat_paused")) s.put("flag.heat_paused", yellow);
      if (!s.containsKey("flag.restarting")) s.put("flag.restarting", yellow);
      updated = true;
    }
    if (red != null) {
      if (!s.containsKey("flag.not_started")) s.put("flag.not_started", red);
      if (!s.containsKey("flag.starting")) s.put("flag.starting", red);
      if (!s.containsKey("flag.heat_over")) s.put("flag.heat_over", red);
      if (!s.containsKey("flag.driver_finished")) s.put("flag.driver_finished", red);
      updated = true;
    }
    if (white != null) {
      if (!s.containsKey("flag.one_lap_to_go")) s.put("flag.one_lap_to_go", white);
      updated = true;
    }
    if (yellowgreen != null) {
      if (!s.containsKey("flag.warmup")) s.put("flag.warmup", yellowgreen);
      if (!s.containsKey("flag.racing_yellow")) s.put("flag.racing_yellow", yellowgreen);
      updated = true;
    }
    if (checkered != null) {
      if (!s.containsKey("flag.heat_finishing")) s.put("flag.heat_finishing", checkered);
      if (!s.containsKey("flag.race_over")) s.put("flag.race_over", checkered);
      updated = true;
    }
    if (black != null) {
      if (!s.containsKey("flag.penalty")) s.put("flag.penalty", black);
      if (!s.containsKey("flag.disqualified")) s.put("flag.disqualified", black);
      updated = true;
    }

    s.remove("audio.countdown");
    s.remove("audio.seconds_left");
    s.remove("audio.laps_left");
    s.remove("audio.auto_start");
    s.remove("audio.auto_advance");

    if (!s.containsKey("gauge.fuel")) {
      s.put("gauge.fuel", "default_fuel_gauge");
      updated = true;
    }

    if (isDefault && populateMissingDefaultSlots(s)) {
      updated = true;
    }
    return updated;
  }

  public static boolean populateMissingDefaultSlots(Map<String, String> slots) {
    if (slots == null) {
      return false;
    }
    boolean updated = false;
    for (Map.Entry<String, String> entry : createDefaultSlots().entrySet()) {
      if (!slots.containsKey(entry.getKey())) {
        slots.put(entry.getKey(), entry.getValue());
        updated = true;
      }
    }
    return updated;
  }

  public static boolean populateMissingDefaultAudioSlots(Map<String, AudioConfig> as) {
    if (as == null) {
      return false;
    }
    boolean updated = false;
    for (Map.Entry<String, AudioConfig> entry : createDefaultAudioSlots().entrySet()) {
      if (!as.containsKey(entry.getKey())) {
        as.put(entry.getKey(), entry.getValue());
        updated = true;
      }
    }
    for (Map.Entry<String, AudioConfig> entry : as.entrySet()) {
      AudioConfig ac = entry.getValue();
      if (ac != null && ac.getText() != null && ac.getText().contains("{{")) {
        entry.setValue(
            new AudioConfig(
                ac.getType(), ac.getUrl(), ac.getText().replace("{{", "{").replace("}}", "}")));
        updated = true;
      }
    }
    return updated;
  }

  public static RaceFlag resolveFlag(
      Map<String, String> slots,
      String slotKey,
      RaceFlag fallback,
      DatabaseContext dbCtx,
      Map<String, RaceFlag> cache) {
    if (slots == null || slotKey == null) {
      return fallback;
    }
    if (cache != null) {
      RaceFlag slotFlag = cache.get(slotKey);
      if (slotFlag != null) {
        return slotFlag;
      }
    }
    String cacheKey = slotKey + ":" + (fallback != null ? fallback.name() : "NONE");
    if (cache != null) {
      RaceFlag cached = cache.get(cacheKey);
      if (cached != null) {
        return cached;
      }
    }

    RaceFlag resolved = findSlotFlag(slots, slotKey, dbCtx);
    if (resolved != null) {
      if (cache != null) {
        cache.put(slotKey, resolved);
        cache.put(cacheKey, resolved);
      }
      return resolved;
    }

    if (cache != null && fallback != null) {
      cache.put(cacheKey, fallback);
    }
    return fallback;
  }

  public static void prewarmFlagCache(
      Map<String, String> slots, DatabaseContext dbCtx, Map<String, RaceFlag> cache) {
    if (slots == null || slots.isEmpty()) {
      return;
    }
    resolveFlag(slots, "flag.warmup", RaceFlag.GREEN_YELLOW, dbCtx, cache);
    resolveFlag(slots, "flag.not_started", RaceFlag.RED, dbCtx, cache);
    resolveFlag(slots, "flag.starting", RaceFlag.RED, dbCtx, cache);
    resolveFlag(slots, "flag.restarting", RaceFlag.YELLOW, dbCtx, cache);
    resolveFlag(slots, "flag.racing", RaceFlag.GREEN, dbCtx, cache);
    resolveFlag(slots, "flag.heat_paused", RaceFlag.YELLOW, dbCtx, cache);
    resolveFlag(slots, "flag.heat_finishing", RaceFlag.CHECKERED, dbCtx, cache);
    resolveFlag(slots, "flag.heat_over", RaceFlag.RED, dbCtx, cache);
    resolveFlag(slots, "flag.driver_finished", RaceFlag.RED, dbCtx, cache);
    resolveFlag(slots, "flag.one_lap_to_go", RaceFlag.WHITE, dbCtx, cache);
    resolveFlag(slots, "flag.race_over", RaceFlag.CHECKERED, dbCtx, cache);
    resolveFlag(slots, "flag.penalty", RaceFlag.BLACK, dbCtx, cache);
    resolveFlag(slots, "flag.disqualified", RaceFlag.BLACK, dbCtx, cache);
  }

  private static RaceFlag findSlotFlag(
      Map<String, String> slots, String slotKey, DatabaseContext dbCtx) {
    String assetId = slots.get(slotKey);
    if (assetId == null || assetId.isEmpty()) {
      return null;
    }
    RaceFlag matched = matchFlagString(assetId);
    if (matched != null) {
      return isFlagCollision(slotKey, matched) ? null : matched;
    }
    if (dbCtx != null) {
      RaceFlag fromDb = lookupFlagFromDatabase(dbCtx, assetId);
      if (fromDb != null) {
        return isFlagCollision(slotKey, fromDb) ? null : fromDb;
      }
    }
    return null;
  }

  private static boolean isFlagCollision(String slotKey, RaceFlag flag) {
    if ("flag.driver_finished".equals(slotKey) && flag == RaceFlag.BLACK) {
      return true;
    }
    if ("flag.heat_finishing".equals(slotKey) && flag == RaceFlag.GREEN_YELLOW) {
      return true;
    }
    return false;
  }

  private static RaceFlag lookupFlagFromDatabase(DatabaseContext dbCtx, String assetId) {
    try {
      dbCtx.ensureTable("assets");
      String sql = "SELECT json_data FROM assets WHERE entity_id = ?";
      try (PreparedStatement pstmt = dbCtx.getConnection().prepareStatement(sql)) {
        pstmt.setString(1, assetId);
        try (ResultSet rs = pstmt.executeQuery()) {
          if (rs.next()) {
            String json = rs.getString("json_data");
            if (json != null && !json.trim().isEmpty()) {
              JsonNode node = OBJECT_MAPPER.readTree(json);
              if (node.has("name")) {
                RaceFlag fromName = matchFlagString(node.get("name").asText());
                if (fromName != null) {
                  return fromName;
                }
              }
              if (node.has("url")) {
                RaceFlag fromUrl = matchFlagString(node.get("url").asText());
                if (fromUrl != null) {
                  return fromUrl;
                }
              }
            }
          }
        }
      }
    } catch (Exception e) {
      // Gracefully continue to fallback
    }
    return null;
  }

  private static RaceFlag matchFlagString(String str) {
    if (str == null) {
      return null;
    }
    String lower = str.toLowerCase();
    if (lower.contains("green_yellow")
        || lower.contains("yellowgreen")
        || lower.contains("yellow_green")
        || lower.contains("greenyellow")) {
      return RaceFlag.GREEN_YELLOW;
    }
    if (lower.contains("checkered") || lower.contains("checker")) {
      return RaceFlag.CHECKERED;
    }
    if (lower.contains("green")) {
      return RaceFlag.GREEN;
    }
    if (lower.contains("red")) {
      return RaceFlag.RED;
    }
    if (lower.contains("yellow")) {
      return RaceFlag.YELLOW;
    }
    if (lower.contains("white")) {
      return RaceFlag.WHITE;
    }
    if (lower.contains("black")) {
      return RaceFlag.BLACK;
    }
    return null;
  }
}
