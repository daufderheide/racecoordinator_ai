package com.antigravity.converters;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AnalogFuelOptions;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomHeat;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.DigitalFuelOptions;
import com.antigravity.models.FuelCurvePoint;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.PointsScoring;
import com.antigravity.models.Race;
import com.antigravity.models.Track;
import com.antigravity.proto.RaceModel;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.Test;

public class RaceConverterTest {

  @Test
  public void testToProto_AllowFinish_None() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.None);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatScoring(heatScoring)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatScoring.AllowFinish.AF_NONE,
        proto.getHeatScoring().getAllowFinish());
  }

  @Test
  public void testToProto_ExcludeFromRankings() {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();
    Race counted = new Race.Builder().withName("R").withTrackEntityId("track-id").build();
    assertEquals(
        false, RaceConverter.toProto(counted, track, new HashSet<>()).getExcludeFromRankings());
    Race left = new Race.Builder().from(counted).withExcludeFromRankings(true).build();
    assertEquals(
        true, RaceConverter.toProto(left, track, new HashSet<>()).getExcludeFromRankings());
  }

  @Test
  public void testToProto_AllowWarmupLapCounting() {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();
    Race enabled = new Race.Builder().withName("R").withTrackEntityId("track-id").build();
    assertTrue(RaceConverter.toProto(enabled, track, new HashSet<>()).getAllowWarmupLapCounting());

    Race disabled = new Race.Builder().from(enabled).withAllowWarmupLapCounting(false).build();
    assertFalse(
        RaceConverter.toProto(disabled, track, new HashSet<>()).getAllowWarmupLapCounting());
  }

  @Test
  public void testToProto_AllowFinish_Allow() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.Allow);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatScoring(heatScoring)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatScoring.AllowFinish.AF_ALLOW,
        proto.getHeatScoring().getAllowFinish());
  }

  @Test
  public void testToProto_AllowFinish_SingleLap() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.SingleLap);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatScoring(heatScoring)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatScoring.AllowFinish.AF_SINGLE_LAP,
        proto.getHeatScoring().getAllowFinish());
  }

  @Test
  public void testToProto_AllowFinish_NoneAutoSegments() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.NoneAutoSegments);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatScoring(heatScoring)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatScoring.AllowFinish.AF_NONE_AUTO_SEGMENTS,
        proto.getHeatScoring().getAllowFinish());
  }

  @Test
  public void testToProto_AllowFinish_SingleLapAutoSegments() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.SingleLapAutoSegments);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatScoring(heatScoring)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatScoring.AllowFinish.AF_SINGLE_LAP_AUTO_SEGMENTS,
        proto.getHeatScoring().getAllowFinish());
  }

  @Test
  public void testToProto_AnalogFuelOptions() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.None);
    AnalogFuelOptions fuelOptions =
        new AnalogFuelOptions(
            true,
            false,
            null,
            com.antigravity.models.FuelOptions.OutOfFuelAction.DO_NOT_COUNT_LAPS,
            120.0,
            AnalogFuelOptions.FuelUsageType.LINEAR,
            5.0,
            100.0,
            8.0,
            3.0,
            5.0);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(heatScoring)
            .withMinLapTime(0.0)
            .withFuelOptions(fuelOptions)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(true, proto.getFuelOptions().getEnabled());
    assertEquals(120.0, proto.getFuelOptions().getCapacity(), 0.001);
    assertEquals(5.0, proto.getFuelOptions().getUsageRate(), 0.001);
    assertEquals(2.5, proto.getFuelOptions().getFastestTime(), 0.001);
    assertEquals(6.25, proto.getFuelOptions().getMaxUsage(), 0.001);
    assertEquals(7.5, proto.getFuelOptions().getSlowestTime(), 0.001);
    assertEquals(3.75, proto.getFuelOptions().getMinUsage(), 0.001);
  }

  @Test
  public void testToProto_AnalogFuelOptions_FourParameters() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Timed,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME,
            HeatScoring.AllowFinish.None);
    AnalogFuelOptions fuelOptions =
        new AnalogFuelOptions(
            true,
            false,
            false,
            com.antigravity.models.FuelOptions.OutOfFuelAction.DO_NOT_COUNT_LAPS,
            120.0,
            AnalogFuelOptions.FuelUsageType.LINEAR,
            5.0,
            100.0,
            8.0,
            3.0,
            5.0,
            1.0,
            1.0,
            null,
            2.0,
            8.0,
            6.0,
            2.0);
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatRotationType(HeatRotationType.RoundRobin)
            .withHeatScoring(heatScoring)
            .withMinLapTime(0.0)
            .withFuelOptions(fuelOptions)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(true, proto.getFuelOptions().getEnabled());
    assertEquals(2.0, proto.getFuelOptions().getFastestTime(), 0.001);
    assertEquals(8.0, proto.getFuelOptions().getMaxUsage(), 0.001);
    assertEquals(6.0, proto.getFuelOptions().getSlowestTime(), 0.001);
    assertEquals(2.0, proto.getFuelOptions().getMinUsage(), 0.001);
  }

  @Test
  public void testToProto_HeatRotationType() {
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatRotationType(HeatRotationType.SingleHeatSolo)
            .withSoloLaneIndex(2)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatRotationType.SINGLE_HEAT_SOLO, proto.getHeatRotationType());
    assertEquals(2, proto.getSoloLaneIndex());
  }

  @Test
  public void testToProto_HeatRotationType_SingleHeatSoloAllLanesAccumulate() {
    Race race =
        new Race.Builder()
            .withName("Test Race")
            .withTrackEntityId("track-id")
            .withHeatRotationType(HeatRotationType.SingleHeatSoloAllLanesAccumulate)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(
        com.antigravity.proto.HeatRotationType.SINGLE_HEAT_SOLO_ALL_LANES_ACCUMULATE,
        proto.getHeatRotationType());
  }

  @Test
  public void testToProto_RaceSnapshot_PopulatesRecordDataAndHeats() {
    // Setup
    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "white", 10));
    com.antigravity.models.Track trackModel =
        new com.antigravity.models.Track.Builder()
            .name("Track")
            .lanes(lanes)
            .arduinoConfigs(null)
            .entityId("t1")
            .id(null)
            .build();

    List<com.antigravity.race.RaceParticipant> drivers = new ArrayList<>();
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Team("Team", null, new ArrayList<>(), "t1", null)));

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(new com.antigravity.models.Race.Builder().withName("Test Race").build())
            .track(trackModel)
            .drivers(drivers)
            .isDemoMode(true)
            .build();

    Set<String> sentObjectIds = new HashSet<>();

    // Execute
    com.antigravity.proto.Race proto = RaceConverter.toProto(race, sentObjectIds);

    // Verify
    assertNotNull(proto);
    assertNotNull(proto.getRace());
    assertEquals("Test Race", proto.getRace().getName());
    assertNotNull(proto.getRecordData());
  }

  @Test
  public void testToProto_OverloadedMethod() {
    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    com.antigravity.models.Track trackModel =
        new com.antigravity.models.Track.Builder()
            .name("Track")
            .lanes(lanes)
            .arduinoConfigs(null)
            .entityId("t1")
            .id(null)
            .build();

    List<com.antigravity.race.RaceParticipant> drivers = new ArrayList<>();
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Team("Team", null, new ArrayList<>(), "t1", null)));

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(new com.antigravity.models.Race.Builder().withName("Test Race").build())
            .track(trackModel)
            .drivers(drivers)
            .isDemoMode(true)
            .build();

    com.antigravity.proto.Race proto = RaceConverter.toProto(race);
    assertNotNull(proto);
    assertEquals("Test Race", proto.getRace().getName());
  }

  @Test
  public void testToProto_LayoutIdSlotsAndAudioSlots() {
    java.util.Map<String, String> slots = new java.util.HashMap<>();
    slots.put("flag.racing", "custom_green");
    java.util.Map<String, com.antigravity.models.AudioConfig> audioSlots =
        new java.util.HashMap<>();
    audioSlots.put(
        "audio.heat_over", new com.antigravity.models.AudioConfig("tts", "", "Heat over"));
    Race race =
        new Race.Builder()
            .withName("Practice Race")
            .withTrackEntityId("t1")
            .withLayoutId("practice_ui_layout_rc2")
            .withInfiniteTimesThrough(true)
            .withSlots(slots)
            .withAudioSlots(audioSlots)
            .build();
    Track track = new Track.Builder().name("Track").lanes(new ArrayList<>()).entityId("t1").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertNotNull(proto);
    assertTrue(proto.getInfiniteTimesThrough());
    assertEquals("practice_ui_layout_rc2", proto.getLayoutId());
    assertEquals("custom_green", proto.getSlotsMap().get("flag.racing"));
    assertEquals("tts", proto.getAudioSlotsMap().get("audio.heat_over").getType());
    assertEquals("Heat over", proto.getAudioSlotsMap().get("audio.heat_over").getText());
  }

  @Test
  public void testToProto_SeasonStandingBreakdownFields() {
    com.antigravity.models.SeasonScoring scoring =
        new com.antigravity.models.SeasonScoring(
            java.util.Arrays.asList(25.0),
            java.util.Arrays.asList(5.0),
            0.0,
            2.0, // heat fastest lap
            0.0,
            0.0,
            false,
            0.0,
            10.0, // overall fastest lap
            0.0,
            0.0,
            0.0,
            false);

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("Season Race")
            .withSeasonScoring(scoring)
            .build();

    com.antigravity.models.Driver d1 = new com.antigravity.models.Driver("D1", "D1", "d1", null);
    com.antigravity.race.RaceParticipant rp1 = new com.antigravity.race.RaceParticipant(d1);
    rp1.setRank(1);

    com.antigravity.models.Track trackModel =
        new com.antigravity.models.Track.Builder()
            .name("Track")
            .lanes(new ArrayList<>())
            .entityId("t1")
            .build();

    com.antigravity.race.DriverHeatData dhd1 = new com.antigravity.race.DriverHeatData(rp1);
    dhd1.addLap(4.5, false, true);
    com.antigravity.race.Heat heat1 =
        new com.antigravity.race.Heat(1, java.util.Arrays.asList(dhd1), false);

    // Create db context with Season
    com.antigravity.context.DatabaseContext dbCtx =
        org.mockito.Mockito.mock(com.antigravity.context.DatabaseContext.class);
    com.antigravity.models.Season season =
        new com.antigravity.models.Season("2026 Season", 0, new ArrayList<>(), "s1", null);

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(raceModel)
            .track(trackModel)
            .drivers(java.util.Arrays.asList(rp1))
            .heats(java.util.Arrays.asList(heat1))
            .seasonEntityId("s1")
            .databaseContext(dbCtx)
            .isDemoMode(true)
            .stateClassName("com.antigravity.race.states.RaceOver")
            .build();

    com.antigravity.service.DatabaseService dbService =
        org.mockito.Mockito.mock(com.antigravity.service.DatabaseService.class);
    org.mockito.Mockito.when(dbService.getSeason(dbCtx, "s1")).thenReturn(season);

    com.antigravity.service.DatabaseService origService =
        com.antigravity.service.DatabaseService.getInstance();
    // Swap DatabaseService instance temporarily or test toProto
    com.antigravity.service.DatabaseService.setInstance(dbService);
    try {
      com.antigravity.proto.Race proto = RaceConverter.toProto(race);
      assertNotNull(proto);
      assertEquals(1, proto.getSeasonStandingsCount());
      com.antigravity.proto.SeasonStanding standingProto = proto.getSeasonStandings(0);
      assertEquals("d1", standingProto.getDriverId());
      assertEquals(25.0, standingProto.getCurrentRaceOverallPoints(), 0.001);
      assertEquals(10.0, standingProto.getCurrentRaceOverallBonusPoints(), 0.001);
      assertEquals(5.0, standingProto.getCurrentRaceHeatPoints(), 0.001);
      assertEquals(2.0, standingProto.getCurrentRaceHeatBonusPoints(), 0.001);
      assertEquals(1, standingProto.getCurrentRaceOverallRank());
      assertEquals(42.0, standingProto.getCurrentRacePoints(), 0.001);
      assertEquals(
          10.0,
          standingProto.getCurrentRaceOverallBonusBreakdownMap().getOrDefault("fastest_lap", 0.0),
          0.001);
      assertEquals(
          2.0,
          standingProto
              .getCurrentRaceHeatBonusBreakdownMap()
              .getOrDefault("fastest_lap_heat_1", 0.0),
          0.001);
    } finally {
      com.antigravity.service.DatabaseService.setInstance(
          origService != null ? origService : new com.antigravity.service.DatabaseService());
    }
  }

  @Test
  public void testSerializeRaceWithEmptyLanes() {
    com.antigravity.models.Race raceModel =
        org.mockito.Mockito.mock(com.antigravity.models.Race.class);
    Track track = org.mockito.Mockito.mock(Track.class);
    List<com.antigravity.race.RaceParticipant> drivers = new ArrayList<>();

    // 1 real driver
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Real Driver", "Real Nick", "real1", "1")));

    // 2 lanes
    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("Red", "red", 1));
    lanes.add(new com.antigravity.models.Lane("Blue", "blue", 2));
    org.mockito.Mockito.when(track.getLanes()).thenReturn(lanes);
    org.mockito.Mockito.when(track.getArduinoConfigs()).thenReturn(new ArrayList<>());
    org.mockito.Mockito.when(track.getEntityId()).thenReturn("track1");
    org.mockito.Mockito.when(track.getObjectId()).thenReturn("track1");
    org.mockito.Mockito.when(track.getName()).thenReturn("Track 1");

    org.mockito.Mockito.when(raceModel.getHeatRotationType())
        .thenReturn(HeatRotationType.RoundRobin);
    org.mockito.Mockito.when(raceModel.getHeatScoring()).thenReturn(new HeatScoring());
    org.mockito.Mockito.when(raceModel.getOverallScoring())
        .thenReturn(new com.antigravity.models.OverallScoring());
    org.mockito.Mockito.when(raceModel.getTrackEntityId()).thenReturn("track1");
    org.mockito.Mockito.when(raceModel.getEntityId()).thenReturn("race1");
    org.mockito.Mockito.when(raceModel.getObjectId()).thenReturn("race1");
    org.mockito.Mockito.when(raceModel.getName()).thenReturn("Race 1");

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(raceModel)
            .drivers(drivers)
            .track(track)
            .isDemoMode(true)
            .build();

    Set<String> sentObjectIds = new HashSet<>();
    com.antigravity.proto.Race proto = RaceConverter.toProto(race, sentObjectIds);

    assertNotNull(proto);
    assertEquals(2, proto.getDriversCount());

    com.antigravity.proto.RaceParticipant emptyParticipant = null;
    com.antigravity.proto.RaceParticipant realParticipant = null;

    for (com.antigravity.proto.RaceParticipant p : proto.getDriversList()) {
      if ("Real Driver".equals(p.getDriver().getName())) {
        realParticipant = p;
      } else if ("Empty".equals(p.getDriver().getName())) {
        emptyParticipant = p;
      }
    }

    assertNotNull(realParticipant);
    assertNotNull(emptyParticipant);

    assertEquals("Empty", emptyParticipant.getDriver().getName());
    assertEquals("Empty", emptyParticipant.getDriver().getNickname());
    assertEquals(
        com.antigravity.models.Driver.EMPTY_DRIVER_ID,
        emptyParticipant.getDriver().getModel().getEntityId());

    org.junit.Assert.assertTrue(proto.getHeatsCount() > 0);
    com.antigravity.proto.Heat heat0 = proto.getHeats(0);
    assertEquals(2, heat0.getHeatDriversCount());
  }

  @Test
  public void testToProto_PopulatesStartTimeMillis() {
    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "white", 10));
    Track track =
        new Track.Builder().name("Track").lanes(lanes).arduinoConfigs(null).entityId("t1").build();

    List<com.antigravity.race.RaceParticipant> drivers = new ArrayList<>();
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Driver 1", "D1", "d1", null)));

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(new com.antigravity.models.Race.Builder().withName("Test Race").build())
            .track(track)
            .drivers(drivers)
            .isDemoMode(true)
            .build();

    long testStartMillis = 1756578000000L;
    race.getStatistics().setStartMillis(testStartMillis);

    com.antigravity.proto.Race proto = RaceConverter.toProto(race);
    assertNotNull(proto);
    assertEquals(testStartMillis, proto.getStartTimeMillis());
  }

  @Test
  public void testToProto_PopulatesStateAndFlag() {
    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "white", 10));
    Track track =
        new Track.Builder().name("Track").lanes(lanes).arduinoConfigs(null).entityId("t1").build();

    List<com.antigravity.race.RaceParticipant> drivers = new ArrayList<>();
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Driver 1", "D1", "d1", null)));

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(new com.antigravity.models.Race.Builder().withName("Test Race").build())
            .track(track)
            .drivers(drivers)
            .isDemoMode(true)
            .stateClassName(com.antigravity.race.states.RaceOver.class.getName()) // fqn-collision
            .build();

    com.antigravity.proto.Race proto = RaceConverter.toProto(race);
    assertNotNull(proto);
    assertEquals(com.antigravity.proto.RaceState.RACE_OVER, proto.getState());
    assertEquals(com.antigravity.proto.RaceFlag.CHECKERED, proto.getFlag());
  }

  @Test
  public void testToProto_PopulatesTotalTrackCalls() {
    List<com.antigravity.models.Lane> lanes = new ArrayList<>();
    lanes.add(new com.antigravity.models.Lane("red", "white", 10));
    Track track =
        new Track.Builder().name("Track").lanes(lanes).arduinoConfigs(null).entityId("t1").build();

    List<com.antigravity.race.RaceParticipant> drivers = new ArrayList<>();
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Driver 1", "D1", "d1", null)));
    drivers.add(
        new com.antigravity.race.RaceParticipant(
            new com.antigravity.models.Driver("Driver 2", "D2", "d2", null)));

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(new com.antigravity.models.Race.Builder().withName("Test Race").build())
            .track(track)
            .drivers(drivers)
            .isDemoMode(true)
            .build();

    race.getHeats().get(0).incrementTrackCalls();
    race.getHeats().get(0).incrementTrackCalls();
    if (race.getHeats().size() > 1) {
      race.getHeats().get(1).incrementTrackCalls();
    }

    com.antigravity.proto.Race proto = RaceConverter.toProto(race);
    assertNotNull(proto);
    int expected = race.getTotalTrackCalls();
    assertEquals(expected, proto.getTotalTrackCalls());
    assertTrue(proto.getTotalTrackCalls() >= 2);
  }

  @Test
  public void testToProto_AnalogFuelOptions_CustomCurve() {
    List<FuelCurvePoint> curve =
        Arrays.asList(
            new FuelCurvePoint(0.0, 4.0),
            new FuelCurvePoint(0.5, 1.0),
            new FuelCurvePoint(1.0, 0.0));
    AnalogFuelOptions fuelOptions =
        new AnalogFuelOptions(
            true,
            false,
            null,
            com.antigravity.models.FuelOptions.OutOfFuelAction.DO_NOT_COUNT_LAPS,
            120.0,
            com.antigravity.models.FuelOptions.FuelUsageType.CUSTOM_CURVE,
            5.0,
            100.0,
            8.0,
            3.0,
            6.0,
            1.0,
            1.0,
            curve);
    Race race =
        new Race.Builder()
            .withName("Custom Analog Fuel Race")
            .withTrackEntityId("track-1")
            .withFuelOptions(fuelOptions)
            .build();
    Track track = new Track.Builder().entityId("track-1").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertEquals(
        com.antigravity.proto.FuelUsageType.CUSTOM_CURVE, proto.getFuelOptions().getUsageType());
    assertEquals(3, proto.getFuelOptions().getCustomCurveCount());
    assertEquals(0.0, proto.getFuelOptions().getCustomCurve(0).getX(), 0.001);
    assertEquals(4.0, proto.getFuelOptions().getCustomCurve(0).getY(), 0.001);
    assertEquals(0.5, proto.getFuelOptions().getCustomCurve(1).getX(), 0.001);
    assertEquals(1.0, proto.getFuelOptions().getCustomCurve(1).getY(), 0.001);
    assertEquals(1.0, proto.getFuelOptions().getCustomCurve(2).getX(), 0.001);
    assertEquals(0.0, proto.getFuelOptions().getCustomCurve(2).getY(), 0.001);
  }

  @Test
  public void testToProto_DigitalFuelOptions_CustomCurve() {
    List<FuelCurvePoint> curve =
        Arrays.asList(
            new FuelCurvePoint(0.0, 0.0),
            new FuelCurvePoint(0.5, 0.4),
            new FuelCurvePoint(1.0, 1.0));
    DigitalFuelOptions digitalFuel =
        new DigitalFuelOptions(
            true,
            false,
            null,
            com.antigravity.models.FuelOptions.OutOfFuelAction.DO_NOT_COUNT_LAPS,
            100.0,
            com.antigravity.models.FuelOptions.FuelUsageType.CUSTOM_CURVE,
            4.0,
            100.0,
            10.0,
            2.0,
            curve);
    Race race =
        new Race.Builder()
            .withName("Custom Digital Fuel Race")
            .withTrackEntityId("track-1")
            .withDigitalFuelOptions(digitalFuel)
            .build();
    Track track = new Track.Builder().entityId("track-1").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertEquals(
        com.antigravity.proto.FuelUsageType.CUSTOM_CURVE,
        proto.getDigitalFuelOptions().getUsageType());
    assertEquals(3, proto.getDigitalFuelOptions().getCustomCurveCount());
    assertEquals(0.0, proto.getDigitalFuelOptions().getCustomCurve(0).getX(), 0.001);
    assertEquals(0.0, proto.getDigitalFuelOptions().getCustomCurve(0).getY(), 0.001);
    assertEquals(0.5, proto.getDigitalFuelOptions().getCustomCurve(1).getX(), 0.001);
    assertEquals(0.4, proto.getDigitalFuelOptions().getCustomCurve(1).getY(), 0.001);
    assertEquals(1.0, proto.getDigitalFuelOptions().getCustomCurve(2).getX(), 0.001);
    assertEquals(1.0, proto.getDigitalFuelOptions().getCustomCurve(2).getY(), 0.001);
  }

  @Test
  public void testToProto_StepUp() {
    Race race =
        new Race.Builder()
            .withName("Step Up Race")
            .withTrackEntityId("track-1")
            .withStepUp(2)
            .build();
    Track track = new Track.Builder().entityId("track-1").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertEquals(2, proto.getStepUp());
  }

  @Test
  public void testToProto_PointsScoring() {
    PointsScoring pointsScoring =
        new PointsScoring(
            Arrays.asList(25.0, 18.0, 15.0),
            Arrays.asList(5.0, 3.0, 2.0),
            10.0,
            1.5,
            2.0,
            3.0,
            true,
            4.0,
            2.5,
            1.0,
            3.5,
            true);
    Race race =
        new Race.Builder()
            .withName("Points Race")
            .withTrackEntityId("track-1")
            .withPointsScoring(pointsScoring)
            .build();
    Track track = new Track.Builder().entityId("track-1").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertNotNull(proto.getPointsScoring());
    assertEquals(3, proto.getPointsScoring().getPositionPointsCount());
    assertEquals(25.0, proto.getPointsScoring().getPositionPoints(0), 0.001);
    assertEquals(3, proto.getPointsScoring().getHeatPositionPointsCount());
    assertEquals(5.0, proto.getPointsScoring().getHeatPositionPoints(0), 0.001);
    assertEquals(10.0, proto.getPointsScoring().getHeatCarryOverPct(), 0.001);
    assertEquals(1.5, proto.getPointsScoring().getHeatBonusFastestLap(), 0.001);
    assertEquals(2.0, proto.getPointsScoring().getHeatBonusLedLap(), 0.001);
    assertEquals(3.0, proto.getPointsScoring().getHeatBonusMostLapsLed(), 0.001);
    org.junit.Assert.assertTrue(proto.getPointsScoring().getHeatOneBonusPerDriver());
    assertEquals(4.0, proto.getPointsScoring().getOverallBonusFastestLap(), 0.001);
    assertEquals(2.5, proto.getPointsScoring().getOverallBonusFastestLapPerLane(), 0.001);
    assertEquals(1.0, proto.getPointsScoring().getOverallBonusLedLap(), 0.001);
    assertEquals(3.5, proto.getPointsScoring().getOverallBonusMostLapsLed(), 0.001);
    org.junit.Assert.assertTrue(proto.getPointsScoring().getOverallOneBonusPerDriver());
  }

  @Test
  public void testToProto_OverallScoring_PointsAndLapCountTiebreaker() {
    OverallScoring overall =
        new OverallScoring(
            2,
            OverallScoring.OverallRanking.POINTS,
            OverallScoring.OverallRankingTiebreaker.LAP_COUNT);
    Race race =
        new Race.Builder()
            .withName("Points Overall Race")
            .withTrackEntityId("track-1")
            .withOverallScoring(overall)
            .build();
    Track track = new Track.Builder().entityId("track-1").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertEquals(
        com.antigravity.proto.OverallScoring.OverallRanking.OR_POINTS,
        proto.getOverallScoring().getRankingMethod());
    assertEquals(
        com.antigravity.proto.OverallScoring.OverallRankingTiebreaker.ORT_LAP_COUNT,
        proto.getOverallScoring().getTiebreaker());
    assertEquals(2, proto.getOverallScoring().getDroppedHeats());
  }

  @Test
  public void testToProto_CrashAndLearnOptions() {
    com.antigravity.models.CrashAndLearnOptions cnl =
        new com.antigravity.models.CrashAndLearnOptions.Builder()
            .withEnabled(true)
            .withAutomatedCrashTime(4.5)
            .withMaxCrashes(5)
            .withPauseHeatOnCrash(false)
            .withAllowMultipleCrashesPerLap(false)
            .withResetCrashesEachHeat(false)
            .withResetDqEachHeat(false)
            .withHeatCrashLapPenalty(1.5)
            .withHeatTimePenalty(3.0)
            .withDqHeatScorePercentage(50.0)
            .build();
    Race race =
        new Race.Builder()
            .withName("CNL Race")
            .withTrackEntityId("track-cnl")
            .withCrashAndLearnOptions(cnl)
            .build();
    Track track = new Track.Builder().entityId("track-cnl").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertNotNull(proto.getCrashAndLearnOptions());
    org.junit.Assert.assertTrue(proto.getCrashAndLearnOptions().getEnabled());
    assertEquals(4.5, proto.getCrashAndLearnOptions().getAutomatedCrashTime(), 0.001);
    assertEquals(5, proto.getCrashAndLearnOptions().getMaxCrashes());
    org.junit.Assert.assertFalse(proto.getCrashAndLearnOptions().getPauseHeatOnCrash());
    org.junit.Assert.assertFalse(proto.getCrashAndLearnOptions().getAllowMultipleCrashesPerLap());
    org.junit.Assert.assertFalse(proto.getCrashAndLearnOptions().getResetCrashesEachHeat());
    org.junit.Assert.assertFalse(proto.getCrashAndLearnOptions().getResetDqEachHeat());
    assertEquals(1.5, proto.getCrashAndLearnOptions().getHeatCrashLapPenalty(), 0.001);
    assertEquals(3.0, proto.getCrashAndLearnOptions().getHeatTimePenalty(), 0.001);
    assertEquals(50.0, proto.getCrashAndLearnOptions().getDqHeatScorePercentage(), 0.001);
  }

  @Test
  public void testToProto_TechFlagOptions() {
    com.antigravity.models.TechFlagOptions flags =
        new com.antigravity.models.TechFlagOptions(
            true, false, 2.0, true, 0.12, true, false, 2, 1.2, true, 3.0, 4, false, 5.0, 2, true);
    Race race =
        new Race.Builder()
            .withName("Tech Race")
            .withTrackEntityId("track-tf")
            .withTechFlagOptions(flags)
            .build();
    Track track = new Track.Builder().entityId("track-tf").name("Track").build();

    com.antigravity.proto.TechFlagOptions proto = // fqn-collision
        RaceConverter.toProto(race, track, new HashSet<>()).getTechFlagOptions();
    org.junit.Assert.assertTrue(proto.getEnabled());
    org.junit.Assert.assertFalse(proto.getLapAheadEnabled());
    assertEquals(2.0, proto.getLapAheadPercent(), 0.001);
    org.junit.Assert.assertTrue(proto.getBestLapEnabled());
    assertEquals(0.12, proto.getBestLapMargin(), 0.001);
    org.junit.Assert.assertTrue(proto.getBestLapMarginInSeconds());
    org.junit.Assert.assertFalse(proto.getTopGroupEnabled());
    assertEquals(2, proto.getTopGroupSize());
    assertEquals(1.2, proto.getTopGroupPercent(), 0.001);
    org.junit.Assert.assertTrue(proto.getBigGapEnabled());
    assertEquals(3.0, proto.getBigGapPercent(), 0.001);
    assertEquals(4, proto.getMinFieldSize());
    org.junit.Assert.assertFalse(proto.getPaceHistoryEnabled());
    assertEquals(5.0, proto.getPaceHistoryPercent(), 0.001);
    assertEquals(2, proto.getPaceHistoryMinRaces());
    org.junit.Assert.assertTrue(proto.getShowAfterEachHeat());
  }

  @Test
  public void testToProto_DriverLaneSelection() {
    Track track = new Track.Builder().entityId("track-dls").name("Track").build();

    Race raceTrue =
        new Race.Builder()
            .withName("DLS True")
            .withTrackEntityId("track-dls")
            .withDriverLaneSelection(true)
            .build();
    RaceModel protoTrue = RaceConverter.toProto(raceTrue, track, new HashSet<>());
    assertTrue(protoTrue.getDriverLaneSelection());

    Race raceFalse =
        new Race.Builder()
            .withName("DLS False")
            .withTrackEntityId("track-dls")
            .withDriverLaneSelection(false)
            .build();
    RaceModel protoFalse = RaceConverter.toProto(raceFalse, track, new HashSet<>());
    assertFalse(protoFalse.getDriverLaneSelection());
  }

  @Test
  public void testToProto_RaceModel_IncludesCustomRotations() {
    List<CustomHeat> customHeats =
        Arrays.asList(
            new CustomHeat(Arrays.asList(2, 1), 0, true, 1),
            new CustomHeat(Arrays.asList(-1, 1), 0, false, 2));
    CustomRotation rotation = new CustomRotation(2, customHeats, "2-driver custom");
    Race race =
        new Race.Builder()
            .withName("Custom Race")
            .withTrackEntityId("track-custom")
            .withHeatRotationType(HeatRotationType.Custom)
            .withCustomRotations(Arrays.asList(rotation))
            .build();
    Track track = new Track.Builder().entityId("track-custom").name("Track").build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(1, proto.getCustomRotationsCount());
    assertEquals(2, proto.getCustomRotations(0).getNumDrivers());
    assertEquals("2-driver custom", proto.getCustomRotations(0).getDescription());
    assertEquals(2, proto.getCustomRotations(0).getHeatsCount());
    assertEquals(
        Arrays.asList(2, 1), proto.getCustomRotations(0).getHeats(0).getDriverIndicesList());
    assertTrue(proto.getCustomRotations(0).getHeats(0).getIsStepUpBoundary());
    assertEquals(1, proto.getCustomRotations(0).getHeats(0).getStep());
    assertEquals(
        Arrays.asList(-1, 1), proto.getCustomRotations(0).getHeats(1).getDriverIndicesList());
    assertEquals(2, proto.getCustomRotations(0).getHeats(1).getStep());
  }

  @Test
  public void testToProto_DomainRace_IncludesResolvedCustomRotations() {
    List<com.antigravity.models.Lane> lanes =
        Arrays.asList(
            new com.antigravity.models.Lane("red", "white", 10),
            new com.antigravity.models.Lane("blue", "white", 10));
    Track trackModel =
        new Track.Builder()
            .name("Track")
            .lanes(lanes)
            .arduinoConfigs(null)
            .entityId("t-custom")
            .id(null)
            .build();

    List<CustomRotation> resolvedRotations =
        Arrays.asList(
            new CustomRotation(
                2,
                Arrays.asList(
                    new CustomHeat(Arrays.asList(2, 1)), new CustomHeat(Arrays.asList(1, 2))),
                "Resolved asset rotation"));

    com.antigravity.race.Race race =
        new com.antigravity.race.Race.Builder()
            .model(
                new Race.Builder()
                    .withName("Custom Asset Race")
                    .withTrackEntityId("t-custom")
                    .withHeatRotationType(HeatRotationType.Custom)
                    .withCustomRotationAssetId("asset-custom-1")
                    .build())
            .track(trackModel)
            .drivers(
                Arrays.asList(
                    new com.antigravity.race.RaceParticipant(
                        new com.antigravity.models.Driver("d1", "D1")),
                    new com.antigravity.race.RaceParticipant(
                        new com.antigravity.models.Driver("d2", "D2"))))
            .customRotations(resolvedRotations)
            .isDemoMode(true)
            .build();

    com.antigravity.proto.Race proto =
        RaceConverter.toProto(race, new HashSet<>()); // fqn-collision

    assertEquals(1, proto.getRace().getCustomRotationsCount());
    assertEquals(2, proto.getRace().getCustomRotations(0).getNumDrivers());
    assertEquals("Resolved asset rotation", proto.getRace().getCustomRotations(0).getDescription());
    assertEquals(2, proto.getRace().getCustomRotations(0).getHeatsCount());
    assertEquals(
        Arrays.asList(2, 1),
        proto.getRace().getCustomRotations(0).getHeats(0).getDriverIndicesList());
  }

  @Test
  public void testToProto_AutoYellowOnMinLapTime() {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();
    Race defaultRace =
        new Race.Builder().withName("Default Race").withTrackEntityId("track-id").build();
    Race enabledRace =
        new Race.Builder()
            .withName("Auto Yellow Race")
            .withTrackEntityId("track-id")
            .withAutoYellowOnMinLapTime(true)
            .build();

    assertFalse(
        RaceConverter.toProto(defaultRace, track, new HashSet<>()).getAutoYellowOnMinLapTime());
    assertTrue(
        RaceConverter.toProto(enabledRace, track, new HashSet<>()).getAutoYellowOnMinLapTime());
  }

  @Test
  public void testToProto_DriverAudioOverrides() {
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();
    Map<String, AudioConfig> overrides = new HashMap<>();
    overrides.put("lap", new AudioConfig("preset", "asset-lap-1", ""));
    overrides.put("bestLap", new AudioConfig("tts", "", "Fastest lap"));
    Race race =
        new Race.Builder()
            .withName("Audio Override Race")
            .withTrackEntityId("track-id")
            .withDriverAudioOverrides(overrides)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());

    assertEquals(2, proto.getDriverAudioOverridesCount());
    assertEquals("preset", proto.getDriverAudioOverridesMap().get("lap").getType());
    assertEquals("asset-lap-1", proto.getDriverAudioOverridesMap().get("lap").getUrl());
    assertEquals("tts", proto.getDriverAudioOverridesMap().get("bestLap").getType());
    assertEquals("Fastest lap", proto.getDriverAudioOverridesMap().get("bestLap").getText());
  }

  @Test
  public void testToProto_AllowFinishDnfTime() {
    HeatScoring heatScoring =
        new HeatScoring(
            HeatScoring.FinishMethod.Lap,
            15,
            HeatScoring.HeatRanking.LAP_COUNT,
            HeatScoring.HeatRankingTiebreaker.AVERAGE_LAP_TIME,
            HeatScoring.AllowFinish.SingleLapAutoSegments,
            18.5);
    Race race =
        new Race.Builder()
            .withName("DNF Race")
            .withTrackEntityId("track-id")
            .withHeatScoring(heatScoring)
            .build();
    Track track =
        new Track.Builder()
            .name("Test Track")
            .lanes(new ArrayList<>())
            .arduinoConfigs(null)
            .entityId("track-id")
            .id(null)
            .build();

    RaceModel proto = RaceConverter.toProto(race, track, new HashSet<>());
    assertEquals(18.5, proto.getHeatScoring().getAllowFinishDnfTime(), 0.001);
  }

  private void assertNotNull(Object obj) {
    org.junit.Assert.assertNotNull(obj);
  }
}
