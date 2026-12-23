package com.antigravity.models;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Upgrades uncustomized built-in {@code RC AI (Practice)} layouts to the current factory layout
 * while leaving any user-customized Practice layout untouched.
 */
final class PracticeLayoutUpgrader {

  private static final ObjectMapper MAPPER = new ObjectMapper();
  private static final List<String> DEFAULT_PRACTICE_COLUMNS =
      Arrays.asList("laneNumber", "lastLapTime", "bestLapTime", "lastLaps", "lapCount");
  private static final Set<String> TOP_ROW_WIDGET_IDS =
      new HashSet<>(
          Arrays.asList("widget-timer", "widget-branding", "widget-qr", "widget-1783269768449"));

  private PracticeLayoutUpgrader() {}

  static String ensurePracticeLayoutUpdated(String layoutJson, String columnsJson) {
    if (!isUncustomizedFactoryPracticeLayout(layoutJson, columnsJson)) {
      return layoutJson;
    }
    return CustomUI.createPractice().getLayoutJson();
  }

  static boolean isUncustomizedFactoryPracticeLayout(String layoutJson, String columnsJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return false;
    }
    try {
      String normalized = CustomUI.ensureAspectRatioAndDimensions(layoutJson);
      JsonNode candRoot = MAPPER.readTree(normalized);
      if (!candRoot.isObject() || candRoot.path("preserveLegacyHeatView").asBoolean(false)) {
        return false;
      }
      if (candRoot.path("baseWidth").asInt(1920) != 1920
          || candRoot.path("baseHeight").asInt(1080) != 1080) {
        return false;
      }
      JsonNode legacyGrid = loadResourceJson("/defaults/legacy_grid_practice_ui_layout.json");
      if (legacyGrid != null && matchesReferenceLayout(candRoot, legacyGrid, false)) {
        return true;
      }
      if (isDefaultPracticeColumns(columnsJson)) {
        JsonNode legacyLaneView = loadResourceJson("/defaults/legacy_practice_ui_layout.json");
        if (legacyLaneView != null && matchesReferenceLayout(candRoot, legacyLaneView, true)) {
          return true;
        }
      }
    } catch (Exception e) {
      return false;
    }
    return false;
  }

  private static boolean isDefaultPracticeColumns(String columnsJson) {
    if (columnsJson == null || columnsJson.trim().isEmpty() || "[]".equals(columnsJson.trim())) {
      return true;
    }
    try {
      JsonNode colsNode = MAPPER.readTree(columnsJson);
      if (!colsNode.isArray() || colsNode.size() != DEFAULT_PRACTICE_COLUMNS.size()) {
        return false;
      }
      for (int i = 0; i < DEFAULT_PRACTICE_COLUMNS.size(); i++) {
        if (!DEFAULT_PRACTICE_COLUMNS.get(i).equals(colsNode.get(i).asText(""))) {
          return false;
        }
      }
      return true;
    } catch (Exception e) {
      return false;
    }
  }

  private static boolean matchesReferenceLayout(
      JsonNode candRoot, JsonNode refRoot, boolean allowMissingCountdown) {
    JsonNode candWidgets = candRoot.get("widgets");
    JsonNode refWidgets = refRoot.get("widgets");
    if (candWidgets == null
        || !candWidgets.isArray()
        || refWidgets == null
        || !refWidgets.isArray()) {
      return false;
    }
    Map<String, JsonNode> candById = new HashMap<>();
    for (JsonNode w : candWidgets) {
      String id = w.path("id").asText("");
      if (!w.isObject() || id.isEmpty() || candById.put(id, w) != null) {
        return false;
      }
    }
    int matched = 0;
    for (JsonNode refWidget : refWidgets) {
      String id = refWidget.path("id").asText("");
      JsonNode candWidget = candById.get(id);
      if (candWidget == null) {
        if (allowMissingCountdown && "widget-countdown".equals(id)) {
          continue;
        }
        return false;
      }
      if (!widgetsMatch(id, candWidget, refWidget)) {
        return false;
      }
      matched++;
    }
    return matched == candById.size();
  }

  private static boolean widgetsMatch(String id, JsonNode cand, JsonNode ref) {
    String refType = ref.path("widgetType").asText("");
    if (!refType.equals(cand.path("widgetType").asText(""))) {
      return false;
    }
    if (!geometryMatches(id, refType, cand, ref)) {
      return false;
    }
    if (cand.path("zIndex").asInt() != ref.path("zIndex").asInt()
        || !cand.path("scaleMode").asText("auto").equals(ref.path("scaleMode").asText("auto"))
        || cand.path("fontSize").asInt(24) != ref.path("fontSize").asInt(24)
        || cand.path("textScaleFactor").asDouble(1.0) != ref.path("textScaleFactor").asDouble(1.0)
        || !cand.path("fontFamily").asText("").equals(ref.path("fontFamily").asText(""))
        || !cand.path("textColor").asText("").equals(ref.path("textColor").asText(""))
        || !cand.path("backgroundColor")
            .asText("")
            .equals(ref.path("backgroundColor").asText(""))) {
      return false;
    }
    return normalizeCustomSettings(refType, cand.get("customSettings"))
        .equals(normalizeCustomSettings(refType, ref.get("customSettings")));
  }

  private static boolean geometryMatches(String id, String type, JsonNode cand, JsonNode ref) {
    if (cand.path("x").asInt(-1) != ref.path("x").asInt(-1)
        || cand.path("width").asInt(-1) != ref.path("width").asInt(-1)) {
      return false;
    }
    int cy = cand.path("y").asInt(-1);
    int ch = cand.path("height").asInt(-1);
    int ry = ref.path("y").asInt(-1);
    int rh = ref.path("height").asInt(-1);
    if (cy == ry && ch == rh) {
      return true;
    }
    if ("menu-bar".equals(type) && cy == 0 && ch == 55 && ry == 0 && rh == 38) {
      return true;
    }
    return TOP_ROW_WIDGET_IDS.contains(id) && (cy == 49 || cy == 50) && (ch == 111 || ch == 112);
  }

  private static Map<String, JsonNode> normalizeCustomSettings(String type, JsonNode csNode) {
    Map<String, JsonNode> map = new HashMap<>();
    if (csNode == null || !csNode.isObject()) {
      return map;
    }
    Iterator<Map.Entry<String, JsonNode>> fields = csNode.fields();
    while (fields.hasNext()) {
      Map.Entry<String, JsonNode> entry = fields.next();
      map.put(entry.getKey(), entry.getValue());
    }
    if ("timer".equals(type)) {
      JsonNode fs = map.get("timeFontSize");
      if (fs != null && fs.isInt() && (fs.asInt() == 90 || fs.asInt() == 100)) {
        map.remove("timeFontSize");
      }
    } else if ("lane-column".equals(type)) {
      normalizeLaneColumnSettings(map);
    } else if ("countdown".equals(type)) {
      normalizeCountdownSettings(map);
    }
    return map;
  }

  private static void normalizeLaneColumnSettings(Map<String, JsonNode> map) {
    map.remove("expandToMatchLaneCount");
    if (isIntValue(map.get("minFontSize"), 0)) {
      map.remove("minFontSize");
    }
    if (isIntValue(map.get("maxFontSize"), 60)) {
      map.remove("maxFontSize");
    }
    JsonNode colKey = map.get("columnKey");
    if (colKey != null && "lastLapTime".equals(colKey.asText())) {
      JsonNode insets = map.get("insets");
      if (insets != null
          && insets.isObject()
          && (insets.size() == 0
              || (insets.size() == 1
                  && "driftIndicator".equals(insets.path("bottom-center").asText())))) {
        map.remove("insets");
      }
    }
  }

  private static void normalizeCountdownSettings(Map<String, JsonNode> map) {
    removeIfStringEquals(map, "lampSizingMode", "custom");
    removeIfIntEquals(map, "previewLampCount", 5);
    removeIfIntEquals(map, "maxLamps", 5);
    removeIfBooleanEquals(map, "fadeIn", true);
    removeIfBooleanEquals(map, "glowEffect", true);
    removeIfIntEquals(map, "glowOverlap", 30);
    removeIfIntEquals(map, "glowRedOverlap", 30);
    removeIfIntEquals(map, "glowGreenOverlap", 25);
  }

  private static boolean isIntValue(JsonNode node, int expected) {
    return node != null && node.isNumber() && node.asInt() == expected;
  }

  private static void removeIfIntEquals(Map<String, JsonNode> map, String key, int expected) {
    if (isIntValue(map.get(key), expected)) {
      map.remove(key);
    }
  }

  private static void removeIfBooleanEquals(
      Map<String, JsonNode> map, String key, boolean expected) {
    JsonNode node = map.get(key);
    if (node != null && node.isBoolean() && node.asBoolean() == expected) {
      map.remove(key);
    }
  }

  private static void removeIfStringEquals(Map<String, JsonNode> map, String key, String expected) {
    JsonNode node = map.get(key);
    if (node != null && node.isTextual() && expected.equals(node.asText())) {
      map.remove(key);
    }
  }

  private static JsonNode loadResourceJson(String path) {
    try {
      String raw = CustomUI.loadResourceLayout(path);
      if (raw == null || raw.isEmpty() || "{}".equals(raw)) {
        return null;
      }
      return MAPPER.readTree(raw);
    } catch (Exception e) {
      return null;
    }
  }
}
