package com.antigravity.models;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

public class RaceTest {

  @Test
  public void testRaceBuilderWithGroupOptions() {
    GroupOptions groupOptions = new GroupOptions(true, 4, true, false, true, false, 2);

    Race race = new Race.Builder().withName("Test Race").withGroupOptions(groupOptions).build();

    assertNotNull(race.getGroupOptions());
    assertTrue(race.getGroupOptions().isEnabled());
    assertEquals(4, race.getGroupOptions().getMaxGroups());
    assertTrue(race.getGroupOptions().isBalance());
    assertFalse(race.getGroupOptions().isAllowEmptyLanes());
    assertTrue(race.getGroupOptions().isForceMultipleOfMax());
    assertFalse(race.getGroupOptions().isRotateGroupHeats());
    assertEquals(2, race.getGroupOptions().getMinAdvancing());
  }

  @Test
  public void testRaceCloneWithGroupOptions() {
    GroupOptions groupOptions = new GroupOptions(true, 3, false, true, false, true, 1);
    Race original = new Race.Builder().withName("Original").withGroupOptions(groupOptions).build();

    Race cloned = new Race.Builder().from(original).build();

    assertNotNull(cloned.getGroupOptions());
    assertTrue(cloned.getGroupOptions().isEnabled());
    assertEquals(3, cloned.getGroupOptions().getMaxGroups());
    assertEquals(1, cloned.getGroupOptions().getMinAdvancing());
    assertTrue(cloned.getGroupOptions().isRotateGroupHeats());
  }

  @Test
  public void testRaceCloneWithPointsScoring() {
    PointsScoring ps = new PointsScoring(Arrays.asList(10.0), Arrays.asList(5.0));
    Race original = new Race.Builder().withName("Original").withPointsScoring(ps).build();

    Race cloned = new Race.Builder().from(original).build();

    assertNotNull(cloned.getPointsScoring());
    assertEquals(1, cloned.getPointsScoring().getPositionPoints().size());
    assertEquals(10.0, cloned.getPointsScoring().getPositionPoints().get(0), 0.001);
  }

  @Test
  public void testRaceConstructorWithNulls() {
    Race race =
        new Race.Builder()
            .withName("Race")
            .withTrackEntityId("track1")
            .withEntityId("race1")
            .build();

    assertNotNull(race.getGroupOptions());
    assertFalse(race.getGroupOptions().isEnabled());
    assertEquals(1, race.getGroupOptions().getMaxGroups());
    assertEquals(0, race.getGroupOptions().getMinAdvancing());
    assertEquals(1.5, race.getMinLapTime(), 0.001);
  }

  @Test
  public void testDefaultMinLapTime() {
    Race race = new Race.Builder().withName("Default Race").build();
    assertEquals(1.5, race.getMinLapTime(), 0.001);

    Race customMinLapRace = new Race.Builder().withName("Custom").withMinLapTime(2.5).build();
    assertEquals(2.5, customMinLapRace.getMinLapTime(), 0.001);
  }

  @Test
  public void testRaceCloneWithCrashAndLearnOptions() {
    CrashAndLearnOptions cnl =
        new CrashAndLearnOptions.Builder()
            .withEnabled(true)
            .withAutomatedCrashTime(6.0)
            .withMaxCrashes(4)
            .withHeatCrashLapPenalty(2.0)
            .build();
    Race original = new Race.Builder().withName("Original").withCrashAndLearnOptions(cnl).build();

    Race cloned = new Race.Builder().from(original).build();

    assertNotNull(cloned.getCrashAndLearnOptions());
    assertTrue(cloned.getCrashAndLearnOptions().isEnabled());
    assertEquals(6.0, cloned.getCrashAndLearnOptions().getAutomatedCrashTime(), 0.001);
    assertEquals(4, cloned.getCrashAndLearnOptions().getMaxCrashes());
    assertEquals(2.0, cloned.getCrashAndLearnOptions().getHeatCrashLapPenalty(), 0.001);
  }

  // Cars stay in their lanes, IROC (#1210)
  @Test
  public void testCarsStayInLanesIsOffByDefaultAndSurvivesCopyAndJson() throws Exception {
    assertFalse(new Race.Builder().withName("Plain").build().isCarsStayInLanes());

    Race iroc = new Race.Builder().withName("IROC").withCarsStayInLanes(true).build();
    assertTrue(new Race.Builder().from(iroc).build().isCarsStayInLanes());

    ObjectMapper mapper = new ObjectMapper();
    String json = mapper.writeValueAsString(iroc);
    assertTrue(json.contains("\"cars_stay_in_lanes\":true"));
    assertTrue(mapper.readValue(json, Race.class).isCarsStayInLanes());
    assertTrue(
        "the camelCase name is read too",
        mapper
            .readValue("{\"@id\":1,\"name\":\"R\",\"carsStayInLanes\":true}", Race.class)
            .isCarsStayInLanes());
  }

  // Leave a race out of the driver rankings (#1252)
  @Test
  public void testExcludeFromRankingsIsOffByDefaultAndSurvivesCopyAndJson() throws Exception {
    assertFalse(new Race.Builder().withName("Plain").build().isExcludeFromRankings());

    Race left = new Race.Builder().withName("Qualifying").withExcludeFromRankings(true).build();
    assertTrue(new Race.Builder().from(left).build().isExcludeFromRankings());

    ObjectMapper mapper = new ObjectMapper();
    String json = mapper.writeValueAsString(left);
    assertTrue(json.contains("\"exclude_from_rankings\":true"));
    assertTrue(mapper.readValue(json, Race.class).isExcludeFromRankings());
    assertTrue(
        "the camelCase name is read too",
        mapper
            .readValue("{\"@id\":1,\"name\":\"R\",\"excludeFromRankings\":true}", Race.class)
            .isExcludeFromRankings());
  }

  @Test
  public void testPracticeRacesStartLeftOutOfTheRankingsButCanCount() throws Exception {
    Race practice = new Race.Builder().withName("Practice").withPractice(true).build();
    assertTrue(practice.isExcludeFromRankings());
    assertTrue(new Race.Builder().from(practice).build().isExcludeFromRankings());

    Race counted =
        new Race.Builder().withName("P").withPractice(true).withExcludeFromRankings(false).build();
    assertFalse(counted.isExcludeFromRankings());
    assertFalse(new Race.Builder().from(counted).build().isExcludeFromRankings());

    ObjectMapper mapper = new ObjectMapper();
    assertTrue(
        "an older practice race without the option stays out",
        mapper
            .readValue("{\"@id\":1,\"name\":\"R\",\"practice\":true}", Race.class)
            .isExcludeFromRankings());
    assertFalse(
        mapper.readValue(mapper.writeValueAsString(counted), Race.class).isExcludeFromRankings());
  }

  // Racing Yellow countdown to green (#1260)
  @Test
  public void testRacingYellowRestartTimeDefaultsAndSurvivesCopyAndJson() throws Exception {
    assertEquals(
        Race.DEFAULT_RACING_YELLOW_RESTART_TIME,
        new Race.Builder().withName("Plain").build().getRacingYellowRestartTime(),
        0.0);

    Race race = new Race.Builder().withName("Caution").withRacingYellowRestartTime(3.0).build();
    assertEquals(3.0, new Race.Builder().from(race).build().getRacingYellowRestartTime(), 0.0);

    ObjectMapper mapper = new ObjectMapper();
    String json = mapper.writeValueAsString(race);
    assertTrue(json.contains("\"racing_yellow_restart_time\":3.0"));
    assertEquals(3.0, mapper.readValue(json, Race.class).getRacingYellowRestartTime(), 0.0);
    assertEquals(
        "an older race without the field gets the default",
        Race.DEFAULT_RACING_YELLOW_RESTART_TIME,
        mapper.readValue("{\"@id\":1,\"name\":\"R\"}", Race.class).getRacingYellowRestartTime(),
        0.0);
    assertEquals(
        "a negative countdown means none",
        0.0,
        mapper
            .readValue("{\"@id\":1,\"name\":\"R\",\"racingYellowRestartTime\":-2}", Race.class)
            .getRacingYellowRestartTime(),
        0.0);
  }

  @Test
  public void testDriverLaneSelectionDefaultsAndSurvivesCopyAndJson() throws Exception {
    Race defaultRace = new Race.Builder().withName("Default").build();
    assertFalse(defaultRace.isDriverLaneSelection());

    Race customRace = new Race.Builder().withName("Custom").withDriverLaneSelection(true).build();
    assertTrue(customRace.isDriverLaneSelection());

    Race copied = new Race.Builder().from(customRace).build();
    assertTrue(copied.isDriverLaneSelection());

    ObjectMapper mapper = new ObjectMapper();
    String json = mapper.writeValueAsString(customRace);
    assertTrue(json.contains("\"driver_lane_selection\":true"));
    assertTrue(mapper.readValue(json, Race.class).isDriverLaneSelection());

    Race fromCamelCase =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"R\",\"driverLaneSelection\":\"STEP_START\"}", Race.class);
    assertTrue(fromCamelCase.isDriverLaneSelection());

    Race fromRaceStart =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"R\",\"lane_selection\":\"RACE_START\"}", Race.class);
    assertTrue(fromRaceStart.isDriverLaneSelection());

    Race fromNone =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"R\",\"driver_lane_selection\":\"NONE\"}", Race.class);
    assertFalse(fromNone.isDriverLaneSelection());

    Race fromBoolFalse =
        mapper.readValue("{\"@id\":1,\"name\":\"R\",\"driver_lane_selection\":false}", Race.class);
    assertFalse(fromBoolFalse.isDriverLaneSelection());
  }

  @Test
  public void testRaceBuilderFromCopiesAllFields() throws Exception {
    Race original =
        new Race.Builder()
            .withName("Complete Race")
            .withTrackEntityId("trk_99")
            .withHeatRotationType(com.antigravity.models.HeatRotationType.EuropeanRoundRobin)
            .withHeatScoring(
                new HeatScoring(
                    HeatScoring.FinishMethod.Timed,
                    15,
                    HeatScoring.HeatRanking.FASTEST_LAP,
                    HeatScoring.HeatRankingTiebreaker.MEDIAN_LAP_TIME,
                    HeatScoring.AllowFinish.Allow))
            .withOverallScoring(
                new OverallScoring(
                    2,
                    OverallScoring.OverallRanking.POINTS,
                    OverallScoring.OverallRankingTiebreaker.MEDIAN_LAP_TIME))
            .withSeasonScoring(
                new SeasonScoring(
                    java.util.Arrays.asList(10.0, 8.0, 6.0), java.util.Arrays.asList(2.0, 1.0)))
            .withPointsScoring(new PointsScoring())
            .withMinLapTime(2.2)
            .withFuelOptions(new AnalogFuelOptions())
            .withDigitalFuelOptions(new DigitalFuelOptions())
            .withTeamOptions(new TeamOptions())
            .withCrashAndLearnOptions(new CrashAndLearnOptions())
            .withAutoAdvanceTime(1.1)
            .withAutoStartTime(2.2)
            .withAutoAdvanceWarmupTime(3.3)
            .withAutoStartWarmupTime(4.4)
            .withDriftTime(0.8)
            .withStartTime(6.0)
            .withRestartTime(7.0)
            .withStartRandomizer(1.2)
            .withRestartRandomizer(2.3)
            .withSoloLaneIndex(3)
            .withCustomRotationSequence(java.util.Arrays.asList(1, 2))
            .withCustomRotationAssetId("asset_id")
            .withCustomRotationAssetName("asset_name")
            .withCustomRotations(java.util.Collections.emptyList())
            .withHeatTimesThrough(3)
            .withReverseHeats(true)
            .withHotStart(true)
            .withStartAtCurrent(true)
            .withRestartOnFalseStart(true)
            .withFalseStartLapPenalty(1.5)
            .withFalseStartTimePenalty(2.5)
            .withGroupOptions(new GroupOptions())
            .withStartBehindSensor(false)
            .withPractice(true)
            .withAdjustDriftLaps(true)
            .withCarsStayInLanes(true)
            .withLayoutId("layout_dark")
            .withStepUp(4)
            .withDriverLaneSelection(true)
            .withAllowWarmupLapCounting(false)
            .withAutoYellowOnMinLapTime(true)
            .withDriverAudioOverrides(
                Collections.singletonMap("lap", new AudioConfig("preset", "asset_1", "")))
            .withEntityId("ent_123")
            .withId("id_123")
            .build();

    Race copy = new Race.Builder().from(original).build();

    for (java.lang.reflect.Method m : Race.class.getMethods()) {
      if (m.getDeclaringClass() != Race.class
          && m.getDeclaringClass() != com.antigravity.models.Model.class) {
        continue;
      }
      if (m.getParameterCount() == 0
          && (m.getName().startsWith("get") || m.getName().startsWith("is"))) {
        Object origVal = m.invoke(original);
        Object copyVal = m.invoke(copy);
        assertNotNull("Getter " + m.getName() + " returned null on original", origVal);
        assertEquals("Getter " + m.getName() + " did not match on copy", origVal, copyVal);
      }
    }
  }

  @Test
  public void testAllowWarmupLapCountingDefaultsToTrueAndDeserializes() throws Exception {
    Race defaultRace = new Race.Builder().withName("Default").build();
    assertTrue(defaultRace.isAllowWarmupLapCounting());

    ObjectMapper mapper = new ObjectMapper();
    Race omitted = mapper.readValue("{\"@id\":1,\"name\":\"Omitted\"}", Race.class);
    assertTrue(omitted.isAllowWarmupLapCounting());

    Race disabled =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"Disabled\",\"allow_warmup_lap_counting\":false}", Race.class);
    assertFalse(disabled.isAllowWarmupLapCounting());
  }

  @Test
  public void testAutoYellowOnMinLapTimeDefaultsToFalseAndDeserializes() throws Exception {
    Race defaultRace = new Race.Builder().withName("Default").build();
    assertFalse(defaultRace.isAutoYellowOnMinLapTime());

    ObjectMapper mapper = new ObjectMapper();
    Race omitted = mapper.readValue("{\"@id\":1,\"name\":\"Omitted\"}", Race.class);
    assertFalse(omitted.isAutoYellowOnMinLapTime());

    Race enabled =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"Enabled\",\"auto_yellow_on_min_lap_time\":true}", Race.class);
    assertTrue(enabled.isAutoYellowOnMinLapTime());

    Race camelCase =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"Camel\",\"autoYellowOnMinLapTime\":true}", Race.class);
    assertTrue(camelCase.isAutoYellowOnMinLapTime());
  }

  @Test
  public void testDriverAudioOverridesDefaultsEmptyAndDeserializesBothKeys() throws Exception {
    Race defaultRace = new Race.Builder().withName("Default").build();
    assertNotNull(defaultRace.getDriverAudioOverrides());
    assertTrue(defaultRace.getDriverAudioOverrides().isEmpty());

    ObjectMapper mapper = new ObjectMapper();
    Race snake =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"Snake\",\"driver_audio_overrides\":{\"lap\":{\"type\":\"preset\",\"url\":\"a1\",\"text\":\"\"}}}",
            Race.class);
    assertEquals("a1", snake.getDriverAudioOverrides().get("lap").getUrl());

    Race camel =
        mapper.readValue(
            "{\"@id\":1,\"name\":\"Camel\",\"driverAudioOverrides\":{\"bestLap\":{\"type\":\"tts\",\"url\":\"\",\"text\":\"Best!\"}}}",
            Race.class);
    assertEquals("Best!", camel.getDriverAudioOverrides().get("bestLap").getText());
  }
}
