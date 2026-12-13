package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.Test;

public class LegacyResultsLayoutMigratorTest {
  private static final ObjectMapper MAPPER = new ObjectMapper();

  @Test
  public void testMigrateConvertsHeatResultsLayoutToElementalWidgets() throws Exception {
    String legacy =
        "{\"purpose\":\"heat-results\",\"baseWidth\":1920,\"baseHeight\":1080,"
            + "\"scaleMode\":\"auto\",\"widgets\":["
            + "{\"id\":\"w1\",\"widgetType\":\"heat-results-selector\",\"x\":20,\"y\":20,\"width\":300,\"height\":50,\"zIndex\":100},"
            + "{\"id\":\"w2\",\"widgetType\":\"heat-results-standings\",\"x\":20,\"y\":90,\"width\":1200,\"height\":500,\"zIndex\":100,"
            + "\"customSettings\":{\"showLane\":true,\"showPosition\":true,\"showGap\":false}}"
            + "]}";
    String migrated = LegacyResultsLayoutMigrator.migrate(legacy);
    JsonNode root = MAPPER.readTree(migrated);
    assertFalse(root.has("purpose"));
    assertEquals("fit-width", root.get("scaleMode").asText());
    assertFalse(migrated.contains("heat-results-selector"));
    assertFalse(migrated.contains("heat-results-standings"));
    assertTrue(migrated.contains("\"widgetType\":\"heat-selector\""));
    assertTrue(migrated.contains("\"widgetType\":\"lane-column\""));
    assertTrue(migrated.contains("\"heatSource\":\"selected\""));
  }

  @Test
  public void testMigrateConvertsDriverAndRaceResultsWidgets() throws Exception {
    String legacy =
        "{\"purpose\":\"driver-results\",\"baseWidth\":1920,\"baseHeight\":1080,"
            + "\"widgets\":["
            + "{\"id\":\"s1\",\"widgetType\":\"driver-results-stats\",\"x\":20,\"y\":20,\"width\":500,\"height\":300,\"zIndex\":100},"
            + "{\"id\":\"s2\",\"widgetType\":\"driver-results-standing\",\"x\":20,\"y\":340,\"width\":800,\"height\":300,\"zIndex\":100},"
            + "{\"id\":\"s3\",\"widgetType\":\"driver-results-heats\",\"x\":20,\"y\":660,\"width\":800,\"height\":300,\"zIndex\":100}"
            + "]}";
    String migrated = LegacyResultsLayoutMigrator.migrate(legacy);
    JsonNode root = MAPPER.readTree(migrated);
    assertFalse(root.has("purpose"));
    assertTrue(migrated.contains("\"widgetType\":\"lap-bar-chart\""));
    assertTrue(migrated.contains("\"widgetType\":\"race-line-graph\""));
    assertTrue(migrated.contains("\"gridType\":\"overall\""));
  }

  @Test
  public void testMigrateLeavesStandardLayoutUntouched() {
    String normal =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":[{\"id\":\"w1\",\"widgetType\":\"timer\"}]}";
    assertEquals(normal, LegacyResultsLayoutMigrator.migrate(normal));
  }
}
