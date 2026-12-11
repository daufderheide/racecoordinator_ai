package com.antigravity.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Migrates legacy coarse results widgets and purpose-tagged layouts to elemental widgets. */
public final class LegacyResultsLayoutMigrator {
  private static final ObjectMapper MAPPER = new ObjectMapper();

  private LegacyResultsLayoutMigrator() {}

  public static String migrate(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      JsonNode root = MAPPER.readTree(layoutJson);
      if (!(root instanceof ObjectNode)) {
        return layoutJson;
      }
      ObjectNode obj = (ObjectNode) root;
      boolean modified = false;
      if (obj.has("purpose")) {
        obj.remove("purpose");
        String sm = obj.path("scaleMode").asText("");
        if (sm.isEmpty() || "auto".equals(sm)) {
          obj.put("scaleMode", "fit-width");
        }
        modified = true;
      }
      JsonNode widgetsNode = obj.get("widgets");
      if (widgetsNode instanceof ArrayNode) {
        ArrayNode nextWidgets = MAPPER.createArrayNode();
        boolean widgetsChanged = false;
        for (JsonNode wNode : widgetsNode) {
          if (wNode instanceof ObjectNode && migrateWidget((ObjectNode) wNode, nextWidgets)) {
            widgetsChanged = true;
          } else {
            nextWidgets.add(wNode);
          }
        }
        if (widgetsChanged) {
          obj.set("widgets", nextWidgets);
          modified = true;
        }
      }
      return modified ? MAPPER.writeValueAsString(obj) : layoutJson;
    } catch (Exception e) {
      return layoutJson;
    }
  }

  private static boolean migrateWidget(ObjectNode w, ArrayNode out) {
    String type = w.path("widgetType").asText("");
    if ("heat-results-selector".equals(type)) {
      w.put("widgetType", "heat-selector");
      out.add(w);
      return true;
    }
    if ("driver-results-stats".equals(type)) {
      w.put("widgetType", "lap-bar-chart");
      ObjectNode cs = w.with("customSettings");
      cs.put("driverSource", "selectedDriver");
      cs.put("graphScope", "race");
      out.add(w);
      return true;
    }
    if ("driver-results-heats".equals(type)) {
      w.put("widgetType", "race-line-graph");
      ObjectNode cs = w.with("customSettings");
      cs.put("graphScope", "race");
      cs.put("graphMetric", "lapTimes");
      out.add(w);
      return true;
    }
    if ("heat-results-standings".equals(type)) {
      expandGrid(w, out, "heat", "selected", buildHeatColumns(w.path("customSettings")));
      return true;
    }
    if ("race-results-standings".equals(type) || "driver-results-standing".equals(type)) {
      expandGrid(w, out, "overall", "current", buildOverallColumns());
      return true;
    }
    return false;
  }

  private static List<String> buildHeatColumns(JsonNode cs) {
    List<String> cols = new ArrayList<>();
    if (cs.path("showLane").asBoolean(true)) cols.add("laneNumber");
    if (cs.path("showPosition").asBoolean(true)) cols.add("rankHeat");
    cols.add("driver.nickname");
    if (cs.path("showLaps").asBoolean(true)) cols.add("lapCount");
    if (cs.path("showBestLap").asBoolean(true)) cols.add("bestLapTime");
    if (cs.path("showAverageLap").asBoolean(true)) cols.add("averageLapTime");
    if (cs.path("showGap").asBoolean(true)) cols.add("gap");
    return cols;
  }

  private static List<String> buildOverallColumns() {
    return Arrays.asList(
        "rankOverall",
        "driver.nickname",
        "overallLapCount",
        "overallBestLapTime",
        "overallAverageLapTime",
        "overallGap");
  }

  private static void expandGrid(
      ObjectNode src, ArrayNode out, String gridType, String heatSource, List<String> colKeys) {
    String baseId = src.path("id").asText("migrated-grid");
    String gridId = "grid-" + baseId;
    int gx = src.path("x").asInt(20);
    int gy = src.path("y").asInt(220);
    int gw = Math.max(400, src.path("width").asInt(1200));
    int gh = Math.max(240, src.path("height").asInt(480));
    int z = src.path("zIndex").asInt(100);
    int headerH = 40;
    int lanes = 4;
    int rowH = Math.max(40, (gh - headerH) / lanes);
    int colW = Math.max(80, gw / Math.max(1, colKeys.size()));
    for (int i = 0; i < colKeys.size(); i++) {
      int cx = gx + i * colW;
      String masterId = gridId + "-c" + i;
      addGridCell(
          out,
          masterId + "_grid_header",
          masterId,
          colKeys.get(i),
          gridId,
          gridType,
          heatSource,
          cx,
          gy,
          colW,
          headerH,
          z + 1,
          0,
          true,
          colKeys.size(),
          i,
          gx,
          gy,
          gw,
          gh);
      for (int lane = 0; lane < lanes; lane++) {
        String cellId = lane == 0 ? masterId : masterId + "_grid_lane_" + lane;
        addGridCell(
            out,
            cellId,
            lane == 0 ? null : masterId,
            colKeys.get(i),
            gridId,
            gridType,
            heatSource,
            cx,
            gy + headerH + lane * rowH,
            colW,
            rowH,
            z,
            lane,
            false,
            colKeys.size(),
            i,
            gx,
            gy,
            gw,
            gh);
      }
    }
  }

  private static void addGridCell(
      ArrayNode out,
      String id,
      String masterId,
      String colKey,
      String gridId,
      String gridType,
      String heatSource,
      int x,
      int y,
      int w,
      int h,
      int z,
      int lane,
      boolean isHeader,
      int colCount,
      int colIdx,
      int gx,
      int gy,
      int gw,
      int gh) {
    ObjectNode node = MAPPER.createObjectNode();
    node.put("id", id);
    node.put("widgetType", "lane-column");
    node.put("x", x);
    node.put("y", y);
    node.put("width", w);
    node.put("height", h);
    node.put("zIndex", z);
    node.put("scaleMode", "auto");
    ObjectNode cs = node.putObject("customSettings");
    cs.put("columnKey", colKey);
    cs.put("gridId", gridId);
    cs.put("gridType", gridType);
    cs.put("heatSource", heatSource);
    cs.put("rowClickAction", "driver-results");
    cs.put("bindingMode", "overall".equals(gridType) ? "overallPosition" : "position");
    cs.put("gridTotalLanes", 4);
    cs.put("gridDirection", "vertical");
    cs.put("layoutOrientation", "vertical");
    cs.put("showHeader", isHeader);
    cs.put("isHeaderWidget", isHeader);
    cs.put("headerPlacement", "top");
    cs.put("headerHeight", 40);
    cs.put("sortByStandings", true);
    cs.put("sortByBindingMode", true);
    cs.put("linkColumns", true);
    cs.put("expandToMatchLaneCount", true);
    cs.put("emptyRowsMode", "hide");
    cs.put("cellWidthRatio", 1.0 / Math.max(1, colCount));
    cs.put("cellOffsetXRatio", (double) colIdx / Math.max(1, colCount));
    cs.put("cellHeightRatio", 1);
    cs.put("cellOffsetYRatio", 0);
    if (!isHeader) {
      cs.put("gridLane", lane);
      cs.put("targetIndex", lane);
    }
    if (masterId != null) {
      cs.put("gridMasterId", masterId);
    }
    ObjectNode bounds = cs.putObject("gridBounds");
    bounds.put("x", gx);
    bounds.put("y", gy);
    bounds.put("width", gw);
    bounds.put("height", gh);
    out.add(node);
  }
}
