package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertSame;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.Test;

public class DriverStationThemeTest {
  private static final String OLD_BOX =
      "{\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"%s\","
          + "\"borderColor\":\"rgba(0,0,0,0.1)\",\"backgroundColor\":\"rgba(255,255,255,0.1)\","
          + "\"useLaneColors\":true}}";
  private static final String OLD_GAUGE =
      "{\"widgetType\":\"progress-gauge\",\"customSettings\":{\"gaugeType\":\"%s\","
          + "\"borderColor\":\"#ffffff\",\"fillColor\":\"#d3d3d3\"}}";

  private static JsonNode settings(String json, int index) throws Exception {
    return new ObjectMapper().readTree(json).get("widgets").get(index).get("customSettings");
  }

  @Test
  public void restylesOldBoxesWithoutLaneColours() throws Exception {
    String json =
        "{\"widgets\":["
            + String.format(OLD_BOX, "driver.nickname")
            + ","
            + String.format(OLD_BOX, "lapCount")
            + "]}";
    String result = DriverStationTheme.apply(json);

    JsonNode name = settings(result, 0);
    assertFalse(name.get("useLaneColors").asBoolean());
    assertEquals(DriverStationTheme.NAME_PANEL, name.get("backgroundColor").asText());
    assertEquals(DriverStationTheme.ACCENT, name.get("borderColor").asText());

    JsonNode lap = settings(result, 1);
    assertFalse(lap.get("useLaneColors").asBoolean());
    assertEquals(DriverStationTheme.PANEL, lap.get("backgroundColor").asText());
    assertEquals(DriverStationTheme.HEADING, lap.get("headerTextColor").asText());
  }

  @Test
  public void restylesOldGauges() throws Exception {
    String json =
        "{\"widgets\":["
            + String.format(OLD_GAUGE, "heat-progress")
            + ","
            + String.format(OLD_GAUGE, "fuel")
            + "]}";
    String result = DriverStationTheme.apply(json);
    assertEquals(DriverStationTheme.ACCENT, settings(result, 0).get("fillColor").asText());
    assertEquals(DriverStationTheme.FUEL, settings(result, 1).get("fillColor").asText());
    assertEquals(DriverStationTheme.PANEL_BORDER, settings(result, 1).get("borderColor").asText());
  }

  @Test
  public void keepsColoursSomeoneChose() {
    String json =
        "{\"widgets\":[{\"widgetType\":\"lane-column\",\"customSettings\":{"
            + "\"borderColor\":\"#ff0000\",\"backgroundColor\":\"#00ff00\",\"useLaneColors\":true}}]}";
    assertSame(json, DriverStationTheme.apply(json));
  }

  @Test
  public void leavesEmptyOrBrokenLayoutsAlone() {
    assertNull(DriverStationTheme.apply(null));
    assertEquals("", DriverStationTheme.apply(""));
    assertEquals("not json", DriverStationTheme.apply("not json"));
    assertEquals("{\"x\":1}", DriverStationTheme.apply("{\"x\":1}"));
  }
}
