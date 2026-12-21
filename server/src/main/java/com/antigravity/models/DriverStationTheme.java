package com.antigravity.models;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

/**
 * The built-in driver station in the RC AI look: dark navy panels with light blue headings instead
 * of boxes filled with the lane colour.
 *
 * <p>Only boxes and gauges that still have the old built-in colours are changed, so a driver
 * station someone restyled themselves keeps its own colours.
 */
public final class DriverStationTheme {
  static final String PANEL = "#0d1a33";
  static final String PANEL_BORDER = "#24406e";
  static final String NAME_PANEL = "#12305e";
  static final String ACCENT = "#38bdf8";
  static final String HEADING = "#7dd3fc";
  static final String FUEL = "#22c55e";

  private static final String OLD_BOX_BORDER = "rgba(0,0,0,0.1)";
  private static final String OLD_BOX_BACKGROUND = "rgba(255,255,255,0.1)";
  private static final String OLD_GAUGE_BORDER = "#ffffff";
  private static final String OLD_GAUGE_FILL = "#d3d3d3";

  private DriverStationTheme() {}

  /** Restyles the boxes and gauges that still have the old built-in colours. */
  public static String apply(String layoutJson) {
    if (layoutJson == null || layoutJson.trim().isEmpty()) {
      return layoutJson;
    }
    try {
      ObjectMapper mapper = new ObjectMapper();
      JsonNode root = mapper.readTree(layoutJson);
      JsonNode widgets = root.path("widgets");
      if (!widgets.isArray()) {
        return layoutJson;
      }
      boolean modified = false;
      for (JsonNode widget : widgets) {
        JsonNode settings = widget.get("customSettings");
        if (!(settings instanceof ObjectNode)) {
          continue;
        }
        ObjectNode cs = (ObjectNode) settings;
        String type = widget.path("widgetType").asText("");
        if ("lane-column".equals(type) && hasOldBoxColours(cs)) {
          styleBox(cs);
          modified = true;
        } else if ("progress-gauge".equals(type) && hasOldGaugeColours(cs)) {
          styleGauge(cs);
          modified = true;
        }
      }
      return modified ? mapper.writeValueAsString(root) : layoutJson;
    } catch (Exception e) {
      return layoutJson;
    }
  }

  private static boolean hasOldBoxColours(ObjectNode cs) {
    return OLD_BOX_BORDER.equals(cs.path("borderColor").asText(""))
        && OLD_BOX_BACKGROUND.equals(cs.path("backgroundColor").asText(""));
  }

  private static boolean hasOldGaugeColours(ObjectNode cs) {
    return OLD_GAUGE_BORDER.equalsIgnoreCase(cs.path("borderColor").asText(""))
        && OLD_GAUGE_FILL.equalsIgnoreCase(cs.path("fillColor").asText(""));
  }

  private static void styleBox(ObjectNode cs) {
    String column = cs.path("columnKey").asText("");
    boolean nameOrLane = "driver.nickname".equals(column) || "laneNumber".equals(column);
    cs.put("useLaneColors", false);
    cs.put("borderWidth", nameOrLane ? 2 : 1);
    cs.put("borderRadius", 16);
    cs.put("borderColor", nameOrLane ? ACCENT : PANEL_BORDER);
    cs.put("backgroundColor", nameOrLane ? NAME_PANEL : PANEL);
    cs.put("textColor", "#ffffff");
    cs.put("valueTextColor", "#ffffff");
    cs.put("headerBackgroundColor", nameOrLane ? NAME_PANEL : PANEL);
    cs.put("headerTextColor", HEADING);
    cs.put("headerBorderBottomColor", "rgba(56,189,248,0.25)");
    cs.put("headerBorderBottomWidth", 1);
  }

  private static void styleGauge(ObjectNode cs) {
    boolean fuel = "fuel".equals(cs.path("gaugeType").asText(""));
    cs.put("borderColor", PANEL_BORDER);
    cs.put("textColor", "#cbd5e1");
    cs.put("fillColor", fuel ? FUEL : ACCENT);
  }
}
