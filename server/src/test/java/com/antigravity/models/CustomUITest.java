package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.Test;

public class CustomUITest {

  @Test
  public void testCustomUIProperties() {
    CustomUI ui =
        new CustomUI(
            "Custom Layout",
            false,
            "[{\"type\":\"lane-view\"}]",
            "[\"col1\"]",
            "{\"col1\":[]}",
            "{\"col1\":true}",
            "{\"col1\":\"200px\"}",
            "{\"col1\":\"top\"}",
            "custom-ui-1",
            "db-id-1");

    assertEquals("Custom Layout", ui.getName());
    assertFalse(ui.isDefault());
    assertEquals("[{\"type\":\"lane-view\"}]", ui.getLayoutJson());
    assertEquals("[\"col1\"]", ui.getColumnsJson());
    assertEquals("{\"col1\":[]}", ui.getColumnLayoutsJson());
    assertEquals("{\"col1\":true}", ui.getColumnVisibilityJson());
    assertEquals("{\"col1\":\"200px\"}", ui.getColumnWidthsJson());
    assertEquals("{\"col1\":\"top\"}", ui.getColumnAnchorsJson());
    assertEquals("custom-ui-1", ui.getEntityId());
    assertEquals("db-id-1", ui.getId());
  }

  @Test
  public void testDefaultCustomUIConstants() {
    assertEquals("default_ui_layout_rc2", CustomUI.DEFAULT_UI_ID);
    assertEquals("practice_ui_layout_rc2", CustomUI.PRACTICE_UI_ID);
    assertEquals("default_fuel_ui_layout_rc2", CustomUI.FUEL_UI_ID);
    assertEquals("driver_station_ui_layout_rc2", CustomUI.DRIVER_STATION_UI_ID);

    CustomUI defaultUi = CustomUI.createDefault();
    assertTrue(defaultUi.isDefault());
    assertEquals(CustomUI.DEFAULT_UI_NAME, defaultUi.getName());
    assertEquals(CustomUI.DEFAULT_UI_ID, defaultUi.getEntityId());
    assertTrue(defaultUi.getColumnsJson().contains("averageLapTime"));
    assertTrue(defaultUi.getColumnsJson().contains("ghostPacingLeaderAvg"));
    assertTrue(defaultUi.getColumnWidthsJson().contains("\"ghostPacingLeaderAvg\":200"));
    assertTrue(defaultUi.getColumnWidthsJson().contains("\"averageLapTime\":310"));
    assertTrue(defaultUi.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
    assertFalse(defaultUi.getLayoutJson().contains("\"widgetType\":\"lane-view\""));
    assertFalse(CustomUI.hasLaneView(defaultUi.getLayoutJson()));
    assertTrue(defaultUi.getLayoutJson().contains("\"highlightLapStyle\":\"shimmer\""));
    assertTrue(defaultUi.getLayoutJson().contains("\"expandToMatchLaneCount\":true"));

    CustomUI practiceUi = CustomUI.createPractice();
    assertTrue(practiceUi.isDefault());
    assertEquals(CustomUI.PRACTICE_UI_NAME, practiceUi.getName());
    assertEquals(CustomUI.PRACTICE_UI_ID, practiceUi.getEntityId());
    assertTrue(practiceUi.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
    assertTrue(practiceUi.getLayoutJson().contains("\"widgetType\":\"clock\""));
    assertTrue(practiceUi.getLayoutJson().contains("\"columnKey\":\"driver.nickname\""));
    assertFalse(practiceUi.getLayoutJson().contains("\"widgetType\":\"lane-view\""));
    assertFalse(CustomUI.hasLaneView(practiceUi.getLayoutJson()));
    assertTrue(practiceUi.getLayoutJson().contains("\"highlightLapStyle\":\"shimmer\""));
    assertTrue(practiceUi.getLayoutJson().contains("\"expandToMatchLaneCount\":true"));

    CustomUI fuelUi = CustomUI.createFuel();
    assertTrue(fuelUi.isDefault());
    assertEquals(CustomUI.FUEL_UI_NAME, fuelUi.getName());
    assertEquals(CustomUI.FUEL_UI_ID, fuelUi.getEntityId());
    assertTrue(fuelUi.getColumnsJson().contains("imageset_fuel-gauge-builtin"));
    assertTrue(fuelUi.getColumnWidthsJson().contains("\"imageset_fuel-gauge-builtin\":210"));
    assertTrue(fuelUi.getLayoutJson().contains("\"highlightLapStyle\":\"shimmer\""));
    assertTrue(fuelUi.getLayoutJson().contains("\"expandToMatchLaneCount\":true"));
    assertTrue(fuelUi.getColumnWidthsJson().contains("\"lapCount\":210"));
    assertTrue(fuelUi.getColumnWidthsJson().contains("\"lastLapTime\":310"));
    assertTrue(fuelUi.getColumnWidthsJson().contains("\"gap\":310"));
    assertTrue(fuelUi.getLayoutJson().contains("\"widgetType\":\"lane-column\""));
    assertFalse(fuelUi.getLayoutJson().contains("\"widgetType\":\"lane-view\""));
    assertFalse(CustomUI.hasLaneView(fuelUi.getLayoutJson()));

    CustomUI driverStationUi = CustomUI.createDriverStation();
    assertTrue(driverStationUi.isDefault());
    assertEquals(CustomUI.DRIVER_STATION_UI_NAME, driverStationUi.getName());
    assertEquals(CustomUI.DRIVER_STATION_UI_ID, driverStationUi.getEntityId());
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-progress"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-nickname"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-lane-number"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-rank-heat"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-rank-overall"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-lap-count"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-last-lap-time"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-gap-leader"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-best-lap-time"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-flag"));
    assertTrue(driverStationUi.getLayoutJson().contains("widget-ds-fuel"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"lapDecimalPlaces\":0"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"timeDisplayFormat\":\"dynamic\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"scaleMode\":\"auto\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"customLabel\":\"GAP LEADER\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"baseWidth\":1080"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"baseHeight\":1920"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"aspectRatio\":\"9:16\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"scaleMode\":\"stretch\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"useLaneColors\":false"));
    assertFalse(driverStationUi.getLayoutJson().contains("\"useLaneColors\":true"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"highlightLapStyle\":\"full-glow\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"highlightRowOnLap\":true"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"borderColor\":\"#24406e\""));
    assertTrue(driverStationUi.getLayoutJson().contains("\"headerTextColor\":\"#7dd3fc\""));
    assertFalse(driverStationUi.getLayoutJson().contains("rgba(255,255,255,0.1)"));
    assertTrue(driverStationUi.getLayoutJson().contains("\"fillColor\":\"#38bdf8\""));

    assertTrue(defaultUi.getLayoutJson().contains("widget-countdown"));
    assertTrue(defaultUi.getLayoutJson().contains("\"glowEffect\":true"));
    assertTrue(defaultUi.getLayoutJson().contains("\"glowOverlap\":30"));
    assertTrue(defaultUi.getLayoutJson().contains("\"glowRedOverlap\":30"));
    assertTrue(defaultUi.getLayoutJson().contains("\"glowGreenOverlap\":25"));
    assertTrue(practiceUi.getLayoutJson().contains("widget-countdown"));
    assertTrue(practiceUi.getLayoutJson().contains("\"glowEffect\":true"));
    assertTrue(practiceUi.getLayoutJson().contains("\"glowOverlap\":30"));
    assertTrue(practiceUi.getLayoutJson().contains("\"glowRedOverlap\":30"));
    assertTrue(practiceUi.getLayoutJson().contains("\"glowGreenOverlap\":25"));
    assertTrue(fuelUi.getLayoutJson().contains("widget-countdown"));
    assertTrue(fuelUi.getLayoutJson().contains("\"glowEffect\":true"));
    assertTrue(fuelUi.getLayoutJson().contains("\"glowOverlap\":30"));
    assertTrue(fuelUi.getLayoutJson().contains("\"glowRedOverlap\":30"));
    assertTrue(fuelUi.getLayoutJson().contains("\"glowGreenOverlap\":25"));

    assertTrue(defaultUi.getLayoutJson().contains("\"baseWidth\":1920"));
    assertTrue(defaultUi.getLayoutJson().contains("\"baseHeight\":1080"));
    assertTrue(defaultUi.getLayoutJson().contains("\"aspectRatio\":\"16:9\""));
    assertTrue(defaultUi.getLayoutJson().contains("\"scaleMode\":\"stretch\""));

    assertTrue(practiceUi.getLayoutJson().contains("\"baseWidth\":1920"));
    assertTrue(practiceUi.getLayoutJson().contains("\"baseHeight\":1080"));
    assertTrue(practiceUi.getLayoutJson().contains("\"aspectRatio\":\"16:9\""));
    assertTrue(practiceUi.getLayoutJson().contains("\"scaleMode\":\"stretch\""));

    assertTrue(fuelUi.getLayoutJson().contains("\"baseWidth\":1920"));
    assertTrue(fuelUi.getLayoutJson().contains("\"baseHeight\":1080"));
    assertTrue(fuelUi.getLayoutJson().contains("\"aspectRatio\":\"16:9\""));
    assertTrue(fuelUi.getLayoutJson().contains("\"scaleMode\":\"stretch\""));

    assertTrue(defaultUi.getColumnLayoutsJson().contains("\"bottom-center\":\"driftIndicator\""));
    assertTrue(practiceUi.getColumnLayoutsJson().contains("\"bottom-center\":\"driftIndicator\""));
    assertTrue(fuelUi.getColumnLayoutsJson().contains("\"bottom-center\":\"driftIndicator\""));
    assertTrue(
        driverStationUi
            .getLayoutJson()
            .contains("\"insets\":{\"bottom-center\":\"driftIndicator\"}"));

    assertTrue(defaultUi.getLayoutJson().contains("\"bottom-center\":\"driftIndicator\""));
    assertTrue(practiceUi.getLayoutJson().contains("\"bottom-center\":\"driftIndicator\""));
    assertTrue(fuelUi.getLayoutJson().contains("\"bottom-center\":\"driftIndicator\""));
  }

  @Test
  public void testEnsureAspectRatioAndDimensions() {
    String layoutWithCurrent =
        "{\"widgets\":[{\"id\":\"w1\",\"x\":10,\"y\":10,\"width\":100,\"height\":50}],\"aspectRatio\":\"current\"}";
    String fixedCurrent = CustomUI.ensureAspectRatioAndDimensions(layoutWithCurrent);
    assertTrue(fixedCurrent.contains("\"aspectRatio\":\"16:9\""));
    assertTrue(fixedCurrent.contains("\"baseWidth\":1920"));
    assertTrue(fixedCurrent.contains("\"baseHeight\":1080"));
    assertTrue(fixedCurrent.contains("\"scaleMode\":\"stretch\""));

    // Legacy practice layout on MacBook 1728x899
    String legacyMacBook =
        "{\"widgets\":[{\"id\":\"w1\",\"x\":100,\"y\":100,\"width\":200,\"height\":100}],\"baseWidth\":1728,\"baseHeight\":899}";
    String fixedMacBook = CustomUI.ensureAspectRatioAndDimensions(legacyMacBook);
    assertTrue(fixedMacBook.contains("\"baseWidth\":1920"));
    assertTrue(fixedMacBook.contains("\"baseHeight\":1080"));
    assertTrue(fixedMacBook.contains("\"aspectRatio\":\"16:9\""));
    assertTrue(fixedMacBook.contains("\"scaleMode\":\"stretch\""));
    assertTrue(fixedMacBook.contains("\"width\":222"));

    // Already 16:9 layout preserved
    String standard169 =
        "{\"widgets\":[],\"baseWidth\":1920,\"baseHeight\":1080,\"aspectRatio\":\"16:9\",\"scaleMode\":\"stretch\"}";
    assertEquals(standard169, CustomUI.ensureAspectRatioAndDimensions(standard169));

    // Null or invalid handled
    assertEquals(null, CustomUI.ensureAspectRatioAndDimensions(null));
    assertEquals("", CustomUI.ensureAspectRatioAndDimensions(""));
    assertEquals("not-json", CustomUI.ensureAspectRatioAndDimensions("not-json"));
  }

  @Test
  public void testEnsureCountdownWidget() {
    String layoutWithoutCountdown =
        "{\"widgets\":[{\"id\":\"w1\",\"widgetType\":\"timer\"}],\"baseWidth\":1920,\"baseHeight\":1080}";
    String backfilled = CustomUI.ensureCountdownWidget(layoutWithoutCountdown);
    assertFalse(backfilled.contains("widget-countdown"));
    assertFalse(backfilled.contains("\"widgetType\":\"countdown\""));
    assertEquals(layoutWithoutCountdown, backfilled);

    // Existing countdown widget without glowEffect backfills glowEffect, maxLamps, fadeIn and
    // glowOverlap
    String layoutWithOldCountdown =
        "{\"widgets\":[{\"id\":\"widget-countdown\",\"widgetType\":\"countdown\",\"customSettings\":{\"lampScale\":1.0,\"previewLampCount\":7}}]}";
    String backfilledExisting = CustomUI.ensureCountdownWidget(layoutWithOldCountdown);
    assertTrue(backfilledExisting.contains("\"maxLamps\":7"));
    assertTrue(backfilledExisting.contains("\"fadeIn\":true"));
    assertTrue(backfilledExisting.contains("\"glowEffect\":true"));
    assertTrue(backfilledExisting.contains("\"glowOverlap\":30"));
    assertTrue(backfilledExisting.contains("\"glowRedOverlap\":30"));
    assertTrue(backfilledExisting.contains("\"glowGreenOverlap\":25"));

    // Existing countdown widget with old default overlap (100) backfills to 30 and 25
    String layoutWithDefault100 =
        "{\"widgets\":[{\"id\":\"widget-countdown\",\"widgetType\":\"countdown\",\"customSettings\":{\"glowOverlap\":100,\"glowRedOverlap\":100,\"glowGreenOverlap\":100}}]}";
    String backfilled100 = CustomUI.ensureCountdownWidget(layoutWithDefault100);
    assertTrue(backfilled100.contains("\"glowOverlap\":30"));
    assertTrue(backfilled100.contains("\"glowRedOverlap\":30"));
    assertTrue(backfilled100.contains("\"glowGreenOverlap\":25"));

    // Existing countdown widget with custom overlap (e.g. 45 and 55) is preserved
    String layoutWithCustom =
        "{\"widgets\":[{\"id\":\"widget-countdown\",\"widgetType\":\"countdown\",\"customSettings\":{\"glowOverlap\":45,\"glowRedOverlap\":45,\"glowGreenOverlap\":55}}]}";
    String preservedCustom = CustomUI.ensureCountdownWidget(layoutWithCustom);
    assertTrue(preservedCustom.contains("\"glowOverlap\":45"));
    assertTrue(preservedCustom.contains("\"glowRedOverlap\":45"));
    assertTrue(preservedCustom.contains("\"glowGreenOverlap\":55"));

    // Calling again should not duplicate
    String alreadyPresent = CustomUI.ensureCountdownWidget(backfilledExisting);
    assertEquals(backfilledExisting, alreadyPresent);

    // Null or invalid returns input
    assertEquals(null, CustomUI.ensureCountdownWidget(null));
    assertEquals("", CustomUI.ensureCountdownWidget(""));
    assertEquals("invalid json", CustomUI.ensureCountdownWidget("invalid json"));
  }

  @Test
  public void testWithLayoutJson() {
    CustomUI ui = CustomUI.createDefault();
    CustomUI updated = ui.withLayoutJson("{\"widgets\":[]}");
    assertEquals("{\"widgets\":[]}", updated.getLayoutJson());
    assertEquals(ui.getName(), updated.getName());
    assertEquals(ui.getEntityId(), updated.getEntityId());
  }

  @Test
  public void testLegacyNames() {
    assertTrue(CustomUI.isLegacyDefaultName(null));
    assertTrue(CustomUI.isLegacyDefaultName(""));
    assertTrue(CustomUI.isLegacyDefaultName("default"));
    assertTrue(CustomUI.isLegacyDefaultName("Default UI"));
    assertTrue(CustomUI.isLegacyDefaultName("default ui layout"));
    assertTrue(CustomUI.isLegacyDefaultName("raceday ui layout"));
    assertTrue(CustomUI.isLegacyDefaultName("RaceCoordinator AI"));
    assertTrue(CustomUI.isLegacyDefaultName("RaceCoordinator AI (Default)"));
    assertTrue(CustomUI.isLegacyDefaultName("Race Coordinator 2"));
    assertTrue(CustomUI.isLegacyDefaultName("Race Coordinator 2 (Default)"));
    assertTrue(CustomUI.isLegacyDefaultName("RC AI"));
    assertTrue(CustomUI.isLegacyDefaultName("RC AI (Default)"));
    assertTrue(CustomUI.isLegacyDefaultName("RC2"));
    assertTrue(CustomUI.isLegacyDefaultName("RC2 (Default)"));
    assertTrue(CustomUI.isLegacyDefaultName("Race Day (RC2)"));
    assertFalse(CustomUI.isLegacyDefaultName("Custom Leaderboard"));

    assertTrue(CustomUI.isLegacyPracticeName(null));
    assertTrue(CustomUI.isLegacyPracticeName(""));
    assertTrue(CustomUI.isLegacyPracticeName("practice"));
    assertTrue(CustomUI.isLegacyPracticeName("Practice UI"));
    assertTrue(CustomUI.isLegacyPracticeName("Practice UI Layout"));
    assertTrue(CustomUI.isLegacyPracticeName("default practice ui layout"));
    assertTrue(CustomUI.isLegacyPracticeName("RaceCoordinator AI (Practice)"));
    assertTrue(CustomUI.isLegacyPracticeName("Race Coordinator 2 (Practice)"));
    assertTrue(CustomUI.isLegacyPracticeName("RC AI (Practice)"));
    assertTrue(CustomUI.isLegacyPracticeName("RC2 (Practice)"));
    assertTrue(CustomUI.isLegacyPracticeName("Practice (RC2)"));
    assertFalse(CustomUI.isLegacyPracticeName("Custom Leaderboard"));

    assertTrue(CustomUI.isLegacyFuelName(null));
    assertTrue(CustomUI.isLegacyFuelName(""));
    assertTrue(CustomUI.isLegacyFuelName("fuel"));
    assertTrue(CustomUI.isLegacyFuelName("Fuel UI"));
    assertTrue(CustomUI.isLegacyFuelName("Fuel UI Layout"));
    assertTrue(CustomUI.isLegacyFuelName("default fuel ui layout"));
    assertTrue(CustomUI.isLegacyFuelName("RaceCoordinator AI (Fuel)"));
    assertTrue(CustomUI.isLegacyFuelName("Race Coordinator 2 (Fuel)"));
    assertTrue(CustomUI.isLegacyFuelName("RC AI (Fuel)"));
    assertTrue(CustomUI.isLegacyFuelName("RC2 (Fuel)"));
    assertTrue(CustomUI.isLegacyFuelName("Fuel (RC2)"));
    assertFalse(CustomUI.isLegacyFuelName("Custom Leaderboard"));

    assertTrue(CustomUI.isLegacyDriverStationName(null));
    assertTrue(CustomUI.isLegacyDriverStationName(""));
    assertTrue(CustomUI.isLegacyDriverStationName("driver station"));
    assertTrue(CustomUI.isLegacyDriverStationName("driver station ui"));
    assertTrue(CustomUI.isLegacyDriverStationName("driver station layout"));
    assertTrue(CustomUI.isLegacyDriverStationName("default driver station ui layout"));
    assertTrue(CustomUI.isLegacyDriverStationName("RaceCoordinator AI (Driver Station)"));
    assertTrue(CustomUI.isLegacyDriverStationName("Race Coordinator 2 (Driver Station)"));
    assertTrue(CustomUI.isLegacyDriverStationName("RC AI (Driver Station)"));
    assertTrue(CustomUI.isLegacyDriverStationName("RC2 (Driver Station)"));
    assertTrue(CustomUI.isLegacyDriverStationName("Driver Station (RC2)"));
    assertFalse(CustomUI.isLegacyDriverStationName("Custom Leaderboard"));
  }

  @Test
  public void testHasLaneView() {
    assertFalse(CustomUI.hasLaneView(null));
    assertFalse(CustomUI.hasLaneView(""));
    assertFalse(CustomUI.hasLaneView("{\"widgets\":[{\"widgetType\":\"leaderboard\"}]}"));
    assertTrue(CustomUI.hasLaneView("{\"widgets\":[{\"widgetType\":\"lane-view\"}]}"));
    assertTrue(CustomUI.hasLaneView("{\"widgets\":[{\"widgetType\": \"lane-view\"}]}"));
    assertFalse(
        CustomUI.hasLaneView(
            "{\"preserveLegacyHeatView\":true,\"widgets\":[{\"widgetType\":\"lane-view\"}]}"));
    assertEquals(" (Pre-Migration Backup)", CustomUI.PRE_MIGRATION_BACKUP_SUFFIX);
  }

  @Test
  public void testEnsurePracticeTopRowCoordinates() {
    assertNull(CustomUI.ensurePracticeTopRowCoordinates(null));
    assertEquals("", CustomUI.ensurePracticeTopRowCoordinates(""));
    assertEquals("not json", CustomUI.ensurePracticeTopRowCoordinates("not json"));

    String input =
        "{\"widgets\":["
            + "{\"id\":\"widget-menu-bar\",\"widgetType\":\"menu-bar\",\"x\":0,\"y\":0,\"width\":1920,\"height\":55},"
            + "{\"id\":\"widget-timer\",\"widgetType\":\"timer\",\"x\":779,\"y\":49,\"width\":441,\"height\":112},"
            + "{\"id\":\"widget-qr\",\"widgetType\":\"qr\",\"x\":469,\"y\":50,\"width\":132,\"height\":111}"
            + "]}";

    String result = CustomUI.ensurePracticeTopRowCoordinates(input);
    assertTrue(result.contains("\"height\":38"));
    assertTrue(result.contains("\"y\":38"));
    assertTrue(result.contains("\"height\":111"));
    assertFalse(result.contains("\"y\":49"));
    assertFalse(result.contains("\"y\":50"));
  }

  @Test
  public void testEnsureDriverStationLapHighlight() {
    assertNull(CustomUI.ensureDriverStationLapHighlight(null));
    assertEquals("", CustomUI.ensureDriverStationLapHighlight(""));
    assertEquals("not json", CustomUI.ensureDriverStationLapHighlight("not json"));

    String input =
        "{\"widgets\":["
            + "{\"id\":\"widget-ds-lane-number\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"laneNumber\",\"highlightLapStyle\":\"classic\"}},"
            + "{\"id\":\"widget-ds-nickname\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"driver.nickname\"}},"
            + "{\"id\":\"widget-ds-flag\",\"widgetType\":\"flag\"}"
            + "]}";

    String result = CustomUI.ensureDriverStationLapHighlight(input);
    assertTrue(result.contains("\"highlightLapStyle\":\"full-glow\""));
    assertTrue(result.contains("\"highlightRowOnLap\":true"));
    assertFalse(result.contains("\"highlightLapStyle\":\"classic\""));
  }

  @Test
  public void testEnsureDriverStationProgressGaugeDefaults() {
    assertNull(CustomUI.ensureDriverStationProgressGaugeDefaults(null));
    assertEquals("", CustomUI.ensureDriverStationProgressGaugeDefaults(""));
    assertEquals("not json", CustomUI.ensureDriverStationProgressGaugeDefaults("not json"));

    String input =
        "{\"widgets\":["
            + "{\"id\":\"widget-ds-progress\",\"widgetType\":\"progress-gauge\",\"customSettings\":{\"gaugeType\":\"heat-progress\"}},"
            + "{\"id\":\"widget-ds-fuel\",\"widgetType\":\"progress-gauge\",\"customSettings\":{\"gaugeType\":\"fuel\",\"borderColor\":\"#38bdf8\",\"textColor\":\"#f59e0b\",\"fillColor\":\"#ef4444\"}},"
            + "{\"id\":\"widget-ds-nickname\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"driver.nickname\"}}"
            + "]}";

    String result = CustomUI.ensureDriverStationProgressGaugeDefaults(input);
    // widget-ds-progress should receive defaults
    assertTrue(result.contains("\"borderColor\":\"#ffffff\""));
    assertTrue(result.contains("\"textColor\":\"#ffffff\""));
    assertTrue(result.contains("\"fillColor\":\"#d3d3d3\""));
    // widget-ds-fuel custom colors should be preserved
    assertTrue(result.contains("\"borderColor\":\"#38bdf8\""));
    assertTrue(result.contains("\"textColor\":\"#f59e0b\""));
    assertTrue(result.contains("\"fillColor\":\"#ef4444\""));
  }

  @Test
  public void testEnsureDriftIndicatorInsets() {
    assertNull(CustomUI.ensureDriftIndicatorInsets(null));
    assertEquals("", CustomUI.ensureDriftIndicatorInsets(""));
    assertEquals("not json", CustomUI.ensureDriftIndicatorInsets("not json"));

    String inputWithoutInsets =
        "{\"widgets\":["
            + "{\"id\":\"w1\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"lastLapTime\"}},"
            + "{\"id\":\"w2\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"lapTime\"}},"
            + "{\"id\":\"w3\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"lapCount\"}}"
            + "]}";

    String result = CustomUI.ensureDriftIndicatorInsets(inputWithoutInsets);
    assertTrue(result.contains("\"bottom-center\":\"driftIndicator\""));

    String inputWithExistingInsets =
        "{\"widgets\":["
            + "{\"id\":\"w1\",\"widgetType\":\"lane-column\",\"customSettings\":{\"columnKey\":\"lastLapTime\",\"insets\":{\"bottom-right\":\"bestLapTime\"}}}"
            + "]}";

    String result2 = CustomUI.ensureDriftIndicatorInsets(inputWithExistingInsets);
    assertTrue(result2.contains("\"bottom-center\":\"driftIndicator\""));
    assertTrue(result2.contains("\"bottom-right\":\"bestLapTime\""));
  }

  @Test
  public void testEnsureDriftIndicatorColumnLayouts() {
    assertNull(CustomUI.ensureDriftIndicatorColumnLayouts(null));
    assertEquals("", CustomUI.ensureDriftIndicatorColumnLayouts(""));
    assertEquals("not json", CustomUI.ensureDriftIndicatorColumnLayouts("not json"));

    String inputWithoutInset =
        "{\"lastLapTime\":{\"center-center\":\"lastLapTime\",\"bottom-right\":\"bestLapTime\"},"
            + "\"lapTime\":{\"center-center\":\"lapTime\"}}";
    String result = CustomUI.ensureDriftIndicatorColumnLayouts(inputWithoutInset);
    assertTrue(result.contains("\"lastLapTime\":{"));
    assertTrue(result.contains("\"lapTime\":{"));
    assertTrue(result.contains("\"bottom-center\":\"driftIndicator\""));

    String inputAlreadyHas =
        "{\"lastLapTime\":{\"center-center\":\"lastLapTime\",\"bottom-center\":\"driftIndicator\"}}";
    String resultAlready = CustomUI.ensureDriftIndicatorColumnLayouts(inputAlreadyHas);
    assertEquals(inputAlreadyHas, resultAlready);
  }

  @Test
  public void testEnsureHeatGridExpandToLaneCount() {
    assertNull(CustomUI.ensureHeatGridExpandToLaneCount(null));
    assertEquals("", CustomUI.ensureHeatGridExpandToLaneCount(""));
    assertEquals("not json", CustomUI.ensureHeatGridExpandToLaneCount("not json"));

    String input =
        "{\"widgets\":["
            + "{\"id\":\"heat1\",\"widgetType\":\"lane-column\",\"customSettings\":{\"gridId\":\"g1\",\"gridType\":\"heat\"}},"
            + "{\"id\":\"heatFalse\",\"widgetType\":\"lane-column\",\"customSettings\":{\"gridId\":\"g2\",\"gridType\":\"heat\",\"expandToMatchLaneCount\":false}},"
            + "{\"id\":\"overall1\",\"widgetType\":\"lane-column\",\"customSettings\":{\"gridId\":\"g3\",\"gridType\":\"overall\"}}"
            + "]}";
    String result = CustomUI.ensureHeatGridExpandToLaneCount(input);
    assertTrue(result.contains("\"id\":\"heat1\""));
    assertTrue(
        result.contains("\"gridId\":\"g1\",\"gridType\":\"heat\",\"expandToMatchLaneCount\":true"));
    assertTrue(
        result.contains(
            "\"gridId\":\"g2\",\"gridType\":\"heat\",\"expandToMatchLaneCount\":false"));
    assertFalse(
        result.contains("\"gridId\":\"g3\",\"gridType\":\"overall\",\"expandToMatchLaneCount\""));
  }

  @Test
  public void testCreateRaceResultsLayout() throws Exception {
    CustomUI raceResults = CustomUI.createRaceResults();
    assertNotNull(raceResults);
    assertEquals(CustomUI.RACE_RESULTS_UI_ID, raceResults.getEntityId());

    JsonNode root = new ObjectMapper().readTree(raceResults.getLayoutJson());
    assertEquals(1920, root.path("baseWidth").asInt());
    assertEquals(1080, root.path("baseHeight").asInt());
    assertEquals("16:9", root.path("aspectRatio").asText());
    assertTrue(root.path("dynamicHeight").asBoolean());
    assertEquals("fit-width", root.path("scaleMode").asText());

    JsonNode rankingGraph = null;
    JsonNode lapsGraph = null;
    JsonNode trackRecords = null;
    boolean hasCloseWidget = false;
    for (JsonNode widget : root.path("widgets")) {
      String id = widget.path("id").asText();
      String widgetType = widget.path("widgetType").asText();
      if ("w-rr-close".equals(id) || "action-close".equals(widgetType)) {
        hasCloseWidget = true;
      } else if ("w-rr-graph".equals(id)) {
        rankingGraph = widget;
      } else if ("w-rr-graph-laps".equals(id)) {
        lapsGraph = widget;
      } else if ("w-rr-track-records".equals(id)) {
        trackRecords = widget;
      }
    }

    assertFalse(hasCloseWidget);
    assertNotNull(rankingGraph);
    assertEquals(40, rankingGraph.path("x").asInt());
    assertEquals(1840, rankingGraph.path("width").asInt());
    assertEquals(650, rankingGraph.path("height").asInt());

    assertNotNull(lapsGraph);
    assertEquals(40, lapsGraph.path("x").asInt());
    assertEquals(1840, lapsGraph.path("width").asInt());
    assertEquals(650, lapsGraph.path("height").asInt());
    assertTrue(
        lapsGraph.path("y").asInt()
            >= rankingGraph.path("y").asInt() + rankingGraph.path("height").asInt());

    assertNotNull(trackRecords);
    assertEquals("track-records", trackRecords.path("widgetType").asText());
    assertEquals(40, trackRecords.path("x").asInt());
    assertEquals(1840, trackRecords.path("width").asInt());
    assertTrue(
        trackRecords.path("y").asInt()
            >= lapsGraph.path("y").asInt() + lapsGraph.path("height").asInt());
  }

  @Test
  public void testEnsureRaceResultsLayoutUpdated() {
    assertNull(CustomUI.ensureRaceResultsLayoutUpdated(null));
    assertEquals("", CustomUI.ensureRaceResultsLayoutUpdated(""));
    assertEquals("not json", CustomUI.ensureRaceResultsLayoutUpdated("not json"));

    String legacyDefaultLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-rr-close\",\"widgetType\":\"action-close\",\"x\":1832,\"y\":16},"
            + "{\"id\":\"w-rr-graph\",\"widgetType\":\"race-line-graph\",\"x\":40,\"y\":560,\"width\":908,\"height\":480}"
            + "]}";
    String updated = CustomUI.ensureRaceResultsLayoutUpdated(legacyDefaultLayout);
    assertFalse(updated.contains("w-rr-close"));
    assertTrue(updated.contains("w-rr-track-records"));
    assertTrue(updated.contains("1840"));
    assertTrue(updated.contains("\"height\":650"));

    String intermediateStackedLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1880,\"widgets\":["
            + "{\"id\":\"w-rr-graph\",\"widgetType\":\"race-line-graph\",\"x\":40,\"y\":534,\"width\":1840,\"height\":440},"
            + "{\"id\":\"w-rr-track-records\",\"widgetType\":\"track-records\",\"x\":40,\"y\":1454,\"width\":1840,\"height\":390}"
            + "]}";
    String upgradedIntermediate =
        CustomUI.ensureRaceResultsLayoutUpdated(intermediateStackedLayout);
    assertTrue(upgradedIntermediate.contains("\"height\":650"));
    assertTrue(upgradedIntermediate.contains("\"baseHeight\":1080"));

    String customizedLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-rr-graph\",\"widgetType\":\"race-line-graph\",\"x\":40,\"y\":560,\"width\":800,\"height\":480}"
            + "]}";
    assertEquals(customizedLayout, CustomUI.ensureRaceResultsLayoutUpdated(customizedLayout));

    String alreadyUpdatedLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1880,\"widgets\":["
            + "{\"id\":\"w-rr-close\",\"widgetType\":\"action-close\"},"
            + "{\"id\":\"w-rr-graph\",\"width\":908},"
            + "{\"id\":\"w-rr-track-records\",\"widgetType\":\"track-records\"}"
            + "]}";
    assertEquals(
        alreadyUpdatedLayout, CustomUI.ensureRaceResultsLayoutUpdated(alreadyUpdatedLayout));

    String legacyPrototypeLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"widget-close\",\"widgetType\":\"action-close\",\"x\":20,\"y\":16},"
            + "{\"id\":\"widget-records\",\"widgetType\":\"records\",\"x\":20,\"y\":60},"
            + "{\"id\":\"widget-xls\",\"widgetType\":\"action-export-xls\",\"x\":1720,\"y\":16},"
            + "{\"id\":\"widget-graph-laps\",\"widgetType\":\"race-line-graph\",\"x\":20,\"y\":400,\"width\":920,\"height\":420},"
            + "{\"id\":\"widget-graph-rank\",\"widgetType\":\"race-line-graph\",\"x\":980,\"y\":400,\"width\":920,\"height\":420},"
            + "{\"id\":\"widget-graph-bar\",\"widgetType\":\"lap-bar-chart\",\"x\":20,\"y\":840,\"width\":1880,\"height\":300}"
            + "]}";
    String upgradedPrototype = CustomUI.ensureRaceResultsLayoutUpdated(legacyPrototypeLayout);
    assertFalse(upgradedPrototype.contains("action-close"));
    assertFalse(upgradedPrototype.contains("action-export-xls"));
    assertFalse(upgradedPrototype.contains("lap-bar-chart"));
    assertTrue(upgradedPrototype.contains("w-rr-track-records"));
    assertTrue(upgradedPrototype.contains("race_results_bg.png"));
  }

  @Test
  public void testDefaultHeatResultsCustomUILayout() throws Exception {
    CustomUI heatResults = CustomUI.createHeatResults();
    assertNotNull(heatResults);
    assertEquals(CustomUI.HEAT_RESULTS_UI_ID, heatResults.getEntityId());

    JsonNode root = new ObjectMapper().readTree(heatResults.getLayoutJson());
    assertEquals(1920, root.path("baseWidth").asInt());
    assertEquals(1080, root.path("baseHeight").asInt());

    JsonNode titleWidget = null;
    JsonNode laneBadge = null;
    JsonNode lapHistory = null;
    JsonNode rankGraph = null;
    JsonNode lapGraph = null;
    boolean hasCloseWidget = false;
    for (JsonNode widget : root.path("widgets")) {
      String id = widget.path("id").asText();
      String widgetType = widget.path("widgetType").asText();
      if ("w-hr-close".equals(id) || "action-close".equals(widgetType)) {
        hasCloseWidget = true;
      } else if ("w-hr-title".equals(id)) {
        titleWidget = widget;
      } else if ("w-hr-card-lane".equals(id)) {
        laneBadge = widget;
      } else if ("w-hr-card-laps".equals(id)) {
        lapHistory = widget;
      } else if ("w-hr-graph-rank".equals(id)) {
        rankGraph = widget;
      } else if ("w-hr-graph-lap".equals(id)) {
        lapGraph = widget;
      }
    }

    assertFalse(hasCloseWidget);
    assertNotNull(titleWidget);
    assertTrue(titleWidget.path("width").asInt() >= 570);
    assertEquals("auto", titleWidget.path("scaleMode").asText());
    assertNotNull(laneBadge);
    assertEquals("grid-heat-cards", laneBadge.path("customSettings").path("gridId").asText());
    assertEquals("template", laneBadge.path("customSettings").path("cellLayout").asText());
    assertTrue(laneBadge.path("customSettings").path("collapsibleRows").asBoolean());
    assertTrue(laneBadge.path("customSettings").path("expandWithContent").asBoolean());
    assertNotNull(lapHistory);
    assertEquals("lap-history-list", lapHistory.path("widgetType").asText());

    assertNotNull(rankGraph);
    assertEquals(40, rankGraph.path("x").asInt());
    assertEquals(1840, rankGraph.path("width").asInt());
    assertEquals(650, rankGraph.path("height").asInt());

    assertNotNull(lapGraph);
    assertEquals(40, lapGraph.path("x").asInt());
    assertEquals(1840, lapGraph.path("width").asInt());
    assertEquals(650, lapGraph.path("height").asInt());
    assertTrue(
        lapGraph.path("y").asInt()
            >= rankGraph.path("y").asInt() + rankGraph.path("height").asInt());
  }

  @Test
  public void testEnsureHeatResultsLayoutUpdated() {
    assertNull(CustomUI.ensureHeatResultsLayoutUpdated(null));
    assertEquals("", CustomUI.ensureHeatResultsLayoutUpdated(""));
    assertEquals("not json", CustomUI.ensureHeatResultsLayoutUpdated("not json"));

    String legacyDefaultLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1440,\"widgets\":["
            + "{\"id\":\"w-hr-close\",\"widgetType\":\"action-close\",\"x\":40,\"y\":42},"
            + "{\"id\":\"grid-heat-results-c0\",\"widgetType\":\"lane-column\"},"
            + "{\"id\":\"w-hr-graph-rank\",\"widgetType\":\"race-line-graph\",\"x\":40,\"y\":636,\"width\":908,\"height\":420},"
            + "{\"id\":\"w-hr-bar\",\"widgetType\":\"lap-bar-chart\",\"x\":40,\"y\":1076,\"width\":1840,\"height\":330}"
            + "]}";
    String updated = CustomUI.ensureHeatResultsLayoutUpdated(legacyDefaultLayout);
    assertFalse(updated.contains("w-hr-close"));
    assertFalse(updated.contains("grid-heat-results"));
    assertTrue(updated.contains("grid-heat-cards"));
    assertTrue(updated.contains("\"lap-history-list\""));
    assertTrue(updated.contains("\"height\":650"));

    String oldExpandersLayout =
        "{\"baseWidth\":1920,\"baseHeight\":2140,\"widgets\":["
            + "{\"id\":\"w-hr-title\",\"widgetType\":\"label\",\"x\":40,\"y\":34,\"width\":430,\"height\":54},"
            + "{\"id\":\"w-hr-expanders\",\"widgetType\":\"heat-expanders\",\"x\":40,\"y\":122}"
            + "]}";
    String upgradedExpanders = CustomUI.ensureHeatResultsLayoutUpdated(oldExpandersLayout);
    assertTrue(upgradedExpanders.contains("grid-heat-cards"));
    assertTrue(upgradedExpanders.contains("\"width\":570"));
    assertTrue(upgradedExpanders.contains("\"scaleMode\":\"auto\""));
    assertFalse(upgradedExpanders.contains("w-hr-card-car"));
    assertTrue(upgradedExpanders.contains("w-hr-card-trajectory"));
    assertTrue(upgradedExpanders.contains("\"podiumBadge\":true"));
    assertTrue(upgradedExpanders.contains("\"showTeamNameOnly\":true"));

    String initialCardLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-hr-card-driver\",\"widgetType\":\"lane-column\"},"
            + "{\"id\":\"w-hr-card-car\",\"widgetType\":\"lane-column\"}"
            + "]}";
    String upgradedCards = CustomUI.ensureHeatResultsLayoutUpdated(initialCardLayout);
    assertFalse(upgradedCards.contains("w-hr-card-car"));
    assertTrue(upgradedCards.contains("w-hr-card-trajectory"));
    assertTrue(upgradedCards.contains("\"podiumBadge\":true"));
    assertTrue(upgradedCards.contains("\"showTeamNameOnly\":true"));

    String customizedLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-hr-graph-rank\",\"widgetType\":\"race-line-graph\",\"x\":40,\"y\":560,\"width\":800,\"height\":480}"
            + "]}";
    assertEquals(customizedLayout, CustomUI.ensureHeatResultsLayoutUpdated(customizedLayout));
  }

  @Test
  public void testDefaultDriverResultsCustomUILayout() throws Exception {
    CustomUI driverResults = CustomUI.createDriverResults();
    assertNotNull(driverResults);

    JsonNode root = new ObjectMapper().readTree(driverResults.getLayoutJson());
    assertEquals(1920, root.path("baseWidth").asInt());

    JsonNode profile = null;
    JsonNode stats = null;
    JsonNode overall = null;
    JsonNode heats = null;
    boolean hasCloseWidget = false;
    for (JsonNode widget : root.path("widgets")) {
      String id = widget.path("id").asText();
      String widgetType = widget.path("widgetType").asText();
      if ("w-dr-close".equals(id) || "action-close".equals(widgetType)) {
        hasCloseWidget = true;
      } else if ("driver-profile".equals(widgetType)) {
        profile = widget;
      } else if ("driver-stats".equals(widgetType)) {
        stats = widget;
      } else if ("driver-overall-standing".equals(widgetType)) {
        overall = widget;
      } else if ("driver-heat-participations".equals(widgetType)) {
        heats = widget;
      }
    }

    assertFalse(hasCloseWidget);
    assertNotNull(profile);
    assertNotNull(stats);
    assertTrue(stats.path("customSettings").path("expandWithContent").asBoolean());
    assertNotNull(overall);
    assertTrue(overall.path("customSettings").path("expandWithContent").asBoolean());
    assertNotNull(heats);
    assertTrue(heats.path("customSettings").path("expandWithContent").asBoolean());
  }

  @Test
  public void testEnsureDriverResultsLayoutUpdated() {
    assertNull(CustomUI.ensureDriverResultsLayoutUpdated(null));
    assertEquals("", CustomUI.ensureDriverResultsLayoutUpdated(""));
    assertEquals("not json", CustomUI.ensureDriverResultsLayoutUpdated("not json"));

    String legacyLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1560,\"widgets\":["
            + "{\"id\":\"w-dr-close\",\"widgetType\":\"action-close\",\"x\":40,\"y\":42},"
            + "{\"id\":\"grid-driver-overall-c0\",\"widgetType\":\"lane-column\"},"
            + "{\"id\":\"w-dr-graph-lap\",\"widgetType\":\"race-line-graph\"}"
            + "]}";
    String updated = CustomUI.ensureDriverResultsLayoutUpdated(legacyLayout);
    assertFalse(updated.contains("w-dr-close"));
    assertTrue(updated.contains("driver-profile"));
    assertTrue(updated.contains("driver-stats"));
    assertTrue(updated.contains("driver-overall-standing"));
    assertTrue(updated.contains("driver-heat-participations"));

    String customLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-custom\",\"widgetType\":\"driver-stats\"}"
            + "]}";
    assertEquals(customLayout, CustomUI.ensureDriverResultsLayoutUpdated(customLayout));
  }

  @Test
  public void testEnsureResultsExpandWithContent() {
    assertNull(CustomUI.ensureResultsExpandWithContent(null, CustomUI.HEAT_RESULTS_UI_ID));
    assertEquals("", CustomUI.ensureResultsExpandWithContent("", CustomUI.HEAT_RESULTS_UI_ID));

    String heatInput =
        "{\"widgets\":["
            + "{\"id\":\"grid-heat-results-c0\",\"widgetType\":\"lane-column\",\"customSettings\":{\"gridId\":\"grid-heat-results\"}}"
            + "]}";
    String heatResult =
        CustomUI.ensureResultsExpandWithContent(heatInput, CustomUI.HEAT_RESULTS_UI_ID);
    assertTrue(heatResult.contains("\"expandWithContent\":true"));

    String seasonInput =
        "{\"widgets\":["
            + "{\"id\":\"w-sr-standings\",\"widgetType\":\"season-leaderboard\",\"customSettings\":{}},"
            + "{\"id\":\"w-sr-race-standings\",\"widgetType\":\"season-race-leaderboard\",\"customSettings\":{\"expandWithContent\":false}}"
            + "]}";
    String seasonResult =
        CustomUI.ensureResultsExpandWithContent(seasonInput, CustomUI.SEASON_RESULTS_UI_ID);
    assertTrue(seasonResult.contains("\"expandWithContent\":true"));
    assertTrue(seasonResult.contains("\"expandWithContent\":false"));

    // Non-results layout should remain untouched
    assertEquals(
        heatInput, CustomUI.ensureResultsExpandWithContent(heatInput, CustomUI.DEFAULT_UI_ID));
  }

  @Test
  public void testCreateAndUpgradePredictionResultsLayout() throws Exception {
    CustomUI predictionResults = CustomUI.createPredictionResults();
    assertNotNull(predictionResults);
    assertEquals(CustomUI.PREDICTION_RESULTS_UI_ID, predictionResults.getEntityId());

    JsonNode root = new ObjectMapper().readTree(predictionResults.getLayoutJson());
    assertEquals("16:9", root.path("aspectRatio").asText());
    assertTrue(root.path("dynamicHeight").asBoolean());
    assertEquals("fit-width", root.path("scaleMode").asText());

    boolean hasCloseWidget = false;
    JsonNode predTable = null;
    for (JsonNode widget : root.path("widgets")) {
      String id = widget.path("id").asText();
      String widgetType = widget.path("widgetType").asText();
      if ("w-pr-close".equals(id) || "action-close".equals(widgetType)) {
        hasCloseWidget = true;
      } else if ("w-pr-table".equals(id) && "prediction-table".equals(widgetType)) {
        predTable = widget;
      }
    }
    assertFalse(hasCloseWidget);
    assertNotNull(predTable);
    assertTrue(predTable.path("customSettings").path("expandWithContent").asBoolean());

    String legacyWithCloseAndCards =
        "{\"baseWidth\":1920,\"baseHeight\":1140,\"widgets\":["
            + "{\"id\":\"w-pr-close\",\"widgetType\":\"action-close\"},"
            + "{\"id\":\"w-pr-conf\",\"widgetType\":\"label\"},"
            + "{\"id\":\"w-pr-table\",\"widgetType\":\"prediction-table\"}"
            + "]}";
    String upgraded = CustomUI.ensurePredictionResultsLayoutUpdated(legacyWithCloseAndCards);
    assertFalse(upgraded.contains("w-pr-close"));
    assertFalse(upgraded.contains("w-pr-conf"));
    assertTrue(upgraded.contains("\"dynamicHeight\":true"));
  }

  @Test
  public void testEloRankingsLayoutHasDynamicHeightFullWidthTableHistoryAndNoCloseButton()
      throws Exception {
    String json = CustomUI.loadResourceLayout("/defaults/elo_rankings_ui_layout.json");
    ObjectMapper mapper = new ObjectMapper();
    JsonNode root = mapper.readTree(json);

    assertEquals("16:9", root.path("aspectRatio").asText());
    assertEquals("fit-width", root.path("scaleMode").asText());
    assertTrue(root.path("dynamicHeight").asBoolean());

    boolean hasCloseWidget = false;
    JsonNode eloTable = null;
    JsonNode eloHistory = null;
    for (JsonNode widget : root.path("widgets")) {
      String id = widget.path("id").asText();
      String widgetType = widget.path("widgetType").asText();
      if ("w-elo-close".equals(id) || "action-close".equals(widgetType)) {
        hasCloseWidget = true;
      } else if ("w-elo-table".equals(id) && "elo-table".equals(widgetType)) {
        eloTable = widget;
      } else if ("w-elo-history".equals(id) && "elo-history-graph".equals(widgetType)) {
        eloHistory = widget;
      }
    }
    assertFalse(hasCloseWidget);
    assertNotNull(eloTable);
    assertNotNull(eloHistory);
    assertEquals(1840, eloTable.path("width").asInt());
    assertEquals(1840, eloHistory.path("width").asInt());
    assertTrue(eloTable.path("customSettings").path("expandWithContent").asBoolean());
    assertTrue(eloHistory.path("customSettings").path("expandWithContent").asBoolean());

    String legacyElo =
        "{\"baseWidth\":1920,\"baseHeight\":1380,\"widgets\":["
            + "{\"id\":\"w-elo-close\",\"widgetType\":\"action-close\"},"
            + "{\"id\":\"w-elo-glass\",\"widgetType\":\"label\"},"
            + "{\"id\":\"w-elo-matchups\",\"widgetType\":\"elo-matchups\"},"
            + "{\"id\":\"w-elo-table\",\"widgetType\":\"elo-table\"}"
            + "]}";
    String upgraded = CustomUI.ensureEloRankingsLayoutUpdated(legacyElo);
    assertFalse(upgraded.contains("w-elo-close"));
    assertFalse(upgraded.contains("w-elo-glass"));
    assertFalse(upgraded.contains("w-elo-matchups"));
    assertTrue(upgraded.contains("\"dynamicHeight\":true"));
    assertEquals(112, mapper.readTree(upgraded).path("fixedHeaderHeight").asInt());
  }

  @Test
  public void testAllResultsLayoutsConfigureFixedHeaderHeight() throws Exception {
    String[] files = {
      "/defaults/race_results_ui_layout.json",
      "/defaults/heat_results_ui_layout.json",
      "/defaults/driver_results_ui_layout.json",
      "/defaults/season_results_ui_layout.json",
      "/defaults/prediction_results_ui_layout.json",
      "/defaults/elo_rankings_ui_layout.json"
    };
    int[] expected = {112, 112, 136, 112, 112, 112};
    ObjectMapper mapper = new ObjectMapper();
    for (int i = 0; i < files.length; i++) {
      JsonNode root = mapper.readTree(CustomUI.loadResourceLayout(files[i]));
      assertEquals(expected[i], root.path("fixedHeaderHeight").asInt());
    }

    String legacyJson =
        "{\"baseWidth\":1920,\"baseHeight\":2300,\"aspectRatio\":\"custom\",\"scaleMode\":\"fit-width\",\"widgets\":[]}";
    String upgradedDriver =
        CustomUI.ensureResultsFixedHeader(legacyJson, CustomUI.DRIVER_RESULTS_UI_ID);
    JsonNode upgradedDriverRoot = mapper.readTree(upgradedDriver);
    assertEquals(136, upgradedDriverRoot.path("fixedHeaderHeight").asInt());
    assertEquals("16:9", upgradedDriverRoot.path("aspectRatio").asText());
    assertEquals(1080, upgradedDriverRoot.path("baseHeight").asInt());

    String upgradedRace =
        CustomUI.ensureResultsFixedHeader(
            "{\"baseWidth\":1920,\"baseHeight\":1520,\"aspectRatio\":\"dynamic\",\"scaleMode\":\"fit-width\",\"widgets\":[]}",
            CustomUI.RACE_RESULTS_UI_ID);
    JsonNode upgradedRaceRoot = mapper.readTree(upgradedRace);
    assertEquals(112, upgradedRaceRoot.path("fixedHeaderHeight").asInt());
    assertEquals("16:9", upgradedRaceRoot.path("aspectRatio").asText());
    assertEquals(1080, upgradedRaceRoot.path("baseHeight").asInt());
  }

  @Test
  public void testSeasonResultsLayoutHasSummaryHeaderDynamicHeightAndNoCloseButton()
      throws Exception {
    String json = CustomUI.loadResourceLayout("/defaults/season_results_ui_layout.json");
    ObjectMapper mapper = new ObjectMapper();
    JsonNode root = mapper.readTree(json);

    assertEquals("16:9", root.path("aspectRatio").asText());
    assertEquals("fit-width", root.path("scaleMode").asText());
    assertTrue(root.path("dynamicHeight").asBoolean());
    assertEquals(112, root.path("fixedHeaderHeight").asInt());

    boolean hasCloseWidget = false;
    JsonNode summaryHeader = null;
    for (JsonNode widget : root.path("widgets")) {
      String id = widget.path("id").asText();
      String widgetType = widget.path("widgetType").asText();
      if ("w-sr-close".equals(id) || "action-close".equals(widgetType)) {
        hasCloseWidget = true;
      } else if ("w-sr-summary-header".equals(id) && "season-summary-header".equals(widgetType)) {
        summaryHeader = widget;
      }
    }
    assertFalse(hasCloseWidget);
    assertNotNull(summaryHeader);
    assertEquals(1792, summaryHeader.path("width").asInt());

    String legacySeason =
        "{\"baseWidth\":1920,\"baseHeight\":1180,\"widgets\":["
            + "{\"id\":\"w-sr-close\",\"widgetType\":\"action-close\"},"
            + "{\"id\":\"w-sr-card-name\",\"widgetType\":\"season-name\"},"
            + "{\"id\":\"w-sr-drops\",\"widgetType\":\"label\"},"
            + "{\"id\":\"w-sr-races\",\"widgetType\":\"label\"}"
            + "]}";
    String upgraded = CustomUI.ensureSeasonResultsLayoutUpdated(legacySeason);
    assertFalse(upgraded.contains("w-sr-close"));
    assertFalse(upgraded.contains("w-sr-drops"));
    assertFalse(upgraded.contains("w-sr-races"));
    assertTrue(upgraded.contains("season-summary-header"));
    assertTrue(upgraded.contains("\"dynamicHeight\":true"));
  }

  @Test
  public void testEnsurePracticeLayoutUpdatedUpgradesUncustomizedAndPreservesCustom() {
    assertNull(CustomUI.ensurePracticeLayoutUpdated(null));
    assertEquals("", CustomUI.ensurePracticeLayoutUpdated(""));
    assertEquals("not json", CustomUI.ensurePracticeLayoutUpdated("not json"));

    // Current factory practice layout stays untouched
    String currentFactory = CustomUI.createPractice().getLayoutJson();
    assertEquals(currentFactory, CustomUI.ensurePracticeLayoutUpdated(currentFactory));

    // Uncustomized prior 31-widget factory grid upgrades cleanly
    String oldGrid = CustomUI.loadResourceLayout("/defaults/legacy_grid_practice_ui_layout.json");
    assertEquals(currentFactory, CustomUI.ensurePracticeLayoutUpdated(oldGrid));

    // Variant from earlier factory commits (timeFontSize:100, pre-drift insets) also upgrades
    String olderGridVariant =
        oldGrid
            .replace("\"timeFontSize\":90", "\"timeFontSize\":100")
            .replace("\"insets\":{\"bottom-center\":\"driftIndicator\"},", "");
    assertEquals(currentFactory, CustomUI.ensurePracticeLayoutUpdated(olderGridVariant));

    // Uncustomized legacy lane-view practice layout upgrades when columns are default
    String legacyLaneView = CustomUI.loadResourceLayout("/defaults/legacy_practice_ui_layout.json");
    assertEquals(
        currentFactory,
        CustomUI.ensurePracticeLayoutUpdated(
            legacyLaneView,
            "[\"laneNumber\",\"lastLapTime\",\"bestLapTime\",\"lastLaps\",\"lapCount\"]"));

    // Preserved legacy heat view stays untouched
    String preservedLegacy =
        legacyLaneView.replaceFirst("\\{", "{\"preserveLegacyHeatView\":true,");
    assertEquals(preservedLegacy, CustomUI.ensurePracticeLayoutUpdated(preservedLegacy));

    // Customized columns on legacy lane-view stay untouched
    assertEquals(
        legacyLaneView,
        CustomUI.ensurePracticeLayoutUpdated(legacyLaneView, "[\"driver.nickname\",\"lapCount\"]"));

    // Customized prior 31-widget grid stays untouched (e.g. timer font size edited by user)
    String customizedGrid = oldGrid.replace("\"timeFontSize\":90", "\"timeFontSize\":72");
    assertEquals(customizedGrid, CustomUI.ensurePracticeLayoutUpdated(customizedGrid));

    // Customized countdown glow setting stays untouched
    String customizedCountdown =
        oldGrid.replace("\"glowGreenOverlap\":25", "\"glowGreenOverlap\":55");
    assertEquals(customizedCountdown, CustomUI.ensurePracticeLayoutUpdated(customizedCountdown));
  }
}
