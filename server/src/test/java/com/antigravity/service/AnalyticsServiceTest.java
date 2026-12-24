package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.antigravity.App;
import com.antigravity.models.Car;
import com.antigravity.models.CrashAndLearnOptions;
import com.antigravity.models.Event;
import com.antigravity.models.FuelOptions;
import com.antigravity.models.GroupOptions;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.Track;
import com.antigravity.race.EventExecutionManager;
import com.antigravity.race.ParticipantDriverCar;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class AnalyticsServiceTest {

  private AnalyticsService service;

  @Before
  public void setup() {
    service = AnalyticsService.getInstance();
    EventExecutionManager.getInstance().cancelEvent();
  }

  @After
  public void tearDown() {
    EventExecutionManager.getInstance().cancelEvent();
  }

  @Test
  public void testGetInstance_ReturnsSingleton() {
    AnalyticsService instance1 = AnalyticsService.getInstance();
    AnalyticsService instance2 = AnalyticsService.getInstance();
    assertSame("AnalyticsService should be a singleton", instance1, instance2);
  }

  @Test
  public void testTrackRaceStart_WithNullRace_DoesNotThrow() {
    // If the service doesn't throw a NullPointerException, the test silently passes
    service.trackRaceStart(null);
  }

  @Test
  public void testTrackRaceStart_WhenDisabled_DoesNotThrow() throws Exception {
    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);
    enabledField.set(service, false);

    Race mockRace = mock(Race.class);

    // Should return early gracefully
    service.trackRaceStart(mockRace);

    enabledField.set(service, originalEnabled);
  }

  @Test
  public void testTrackRaceStart_WhenEnabled_DoesNotThrow() throws Exception {
    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);

    Field measurementIdField = AnalyticsService.class.getDeclaredField("measurementId");
    measurementIdField.setAccessible(true);
    String originalMeasurement = (String) measurementIdField.get(service);

    Field apiSecretField = AnalyticsService.class.getDeclaredField("apiSecret");
    apiSecretField.setAccessible(true);
    String originalSecret = (String) apiSecretField.get(service);

    enabledField.set(service, true);
    measurementIdField.set(service, "G-FAKE1234");
    apiSecretField.set(service, "fake_secret");

    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getId()).thenReturn("1");

    // Return empty lists to avoid NPE during size() checks
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.isDemoMode()).thenReturn(true);

    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);

    // This simulates a full payload build and an HTTP post dispatch internally over
    // a CompletableFuture thread
    // The mock server destination will fail to connect, sending a WARN to SLF4J
    // log, but should not crash test
    service.trackRaceStart(mockRace);

    // Briefly wait to let the async thread execute the build code before teardown
    Thread.sleep(100);

    // Reset state so it doesn't affect other tests interacting with singleton
    enabledField.set(service, originalEnabled);
    measurementIdField.set(service, originalMeasurement);
    apiSecretField.set(service, originalSecret);
  }

  @Test
  public void testGetClientId_GeneratesPersistentId() {
    String clientId1 = service.getClientId();
    String clientId2 = service.getClientId();

    assertNotNull(clientId1);
    assertTrue(clientId1.startsWith("rc-desktop-"));
    assertEquals("Client ID should be persistent across calls", clientId1, clientId2);
  }

  @Test
  public void testTrackAnalyticsToggle_WhenDisabled_DoesNotThrow() throws Exception {
    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);
    enabledField.set(service, false);

    // Should return early gracefully
    service.trackAnalyticsToggle(true);
    service.trackAnalyticsToggle(false);

    enabledField.set(service, originalEnabled);
  }

  @Test
  public void testTrackAnalyticsToggle_WhenEnabled_DoesNotThrow() throws Exception {
    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);

    Field measurementIdField = AnalyticsService.class.getDeclaredField("measurementId");
    measurementIdField.setAccessible(true);
    String originalMeasurement = (String) measurementIdField.get(service);

    Field apiSecretField = AnalyticsService.class.getDeclaredField("apiSecret");
    apiSecretField.setAccessible(true);
    String originalSecret = (String) apiSecretField.get(service);

    enabledField.set(service, true);
    measurementIdField.set(service, "G-FAKE1234");
    apiSecretField.set(service, "fake_secret");

    // This simulates a full payload build and an HTTP post dispatch internally over
    // a CompletableFuture thread
    service.trackAnalyticsToggle(true);
    service.trackAnalyticsToggle(false);

    // Briefly wait to let the async thread execute the build code before teardown
    Thread.sleep(100);

    // Reset state so it doesn't affect other tests interacting with singleton
    enabledField.set(service, originalEnabled);
    measurementIdField.set(service, originalMeasurement);
    apiSecretField.set(service, originalSecret);
  }

  @Test
  @SuppressWarnings("unchecked")
  public void testPayloadDataTypes() {
    Map<String, Object> params = new HashMap<>();
    params.put("engagement_time_msec", 1L);
    params.put("session_id", System.currentTimeMillis());

    Map<String, Object> payload = service.createPayload("test_event", params);

    assertNotNull(payload);
    List<Map<String, Object>> events = (List<Map<String, Object>>) payload.get("events");
    assertNotNull(events);
    assertEquals(1, events.size());

    Map<String, Object> event = events.get(0);
    Map<String, Object> eventParams = (Map<String, Object>) event.get("params");

    assertTrue(
        "engagement_time_msec should be a Long",
        eventParams.get("engagement_time_msec") instanceof Long);
    assertTrue("session_id should be a Long", eventParams.get("session_id") instanceof Long);
    assertEquals(
        "server_version should match App.SERVER_VERSION",
        App.SERVER_VERSION,
        eventParams.get("server_version"));
  }

  @Test
  public void testTrackRaceStart_HandlesErrorResponse() throws Exception {
    // This test verifies that the error handling code (including reading the error stream)
    // executes without throwing exceptions.

    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);

    Field measurementIdField = AnalyticsService.class.getDeclaredField("measurementId");
    measurementIdField.setAccessible(true);
    String originalMeasurement = (String) measurementIdField.get(service);

    enabledField.set(service, true);
    measurementIdField.set(service, "G-ERROR");

    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());

    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);

    // We can't easily mock the internal createConnection call on the real singleton
    // without more refactoring, but we can verify that triggering a transmission
    // to a non-existent endpoint doesn't crash the app and logs appropriately.
    service.trackRaceStart(mockRace);

    Thread.sleep(200);

    enabledField.set(service, originalEnabled);
    measurementIdField.set(service, originalMeasurement);
  }

  @Test
  public void testTrackRaceStart_HandlesSuccessResponse() throws Exception {
    // This test verifies that the success handling code (Status 204)
    // executes without throwing exceptions even when there is no response body.

    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);

    Field measurementIdField = AnalyticsService.class.getDeclaredField("measurementId");
    measurementIdField.setAccessible(true);
    String originalMeasurement = (String) measurementIdField.get(service);

    enabledField.set(service, true);
    measurementIdField.set(service, "G-SUCCESS");

    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());

    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);

    // Trigger transmission. Even though it won't actually hit a server,
    // we want to ensure the surrounding logic in sendPayload is stable.
    service.trackRaceStart(mockRace);

    Thread.sleep(100);

    enabledField.set(service, originalEnabled);
    measurementIdField.set(service, originalMeasurement);
  }

  @Test
  public void testBuildRaceStartParams_DigitalFuel() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    FuelOptions mockFuelOptions = mock(FuelOptions.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.isDemoMode()).thenReturn(false);
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockRace.getFuelOptions()).thenReturn(mockFuelOptions);
    when(mockFuelOptions.isEnabled()).thenReturn(true);
    when(mockTrack.hasDigitalFuel()).thenReturn(true);

    List<com.antigravity.protocols.arduino.ArduinoConfig> arduinoConfigs = new ArrayList<>();
    arduinoConfigs.add(mock(com.antigravity.protocols.arduino.ArduinoConfig.class));
    when(mockTrack.getArduinoConfigs()).thenReturn(arduinoConfigs);
    when(mockTrack.getTrackmateConfigs()).thenReturn(new ArrayList<>());

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(HeatRotationType.RoundRobin.name(), params.get("heat_rotation_type"));
    assertEquals(HeatScoring.HeatRanking.LAP_COUNT.name(), params.get("heat_scoring_method"));
    assertEquals(
        OverallScoring.OverallRanking.LAP_COUNT.name(), params.get("overall_scoring_method"));
    assertEquals("Digital", params.get("fuel_system"));
    assertEquals("Arduino", params.get("hardware_interface"));
  }

  @Test
  public void testBuildRaceStartParams_AnalogFuel() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    FuelOptions mockFuelOptions = mock(FuelOptions.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.CustomRoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.TOTAL_TIME);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod())
        .thenReturn(OverallScoring.OverallRanking.TOTAL_TIME);
    when(mockRace.getFuelOptions()).thenReturn(mockFuelOptions);
    when(mockFuelOptions.isEnabled()).thenReturn(true);
    when(mockTrack.hasDigitalFuel()).thenReturn(false);

    when(mockTrack.getArduinoConfigs()).thenReturn(new ArrayList<>());
    List<com.antigravity.protocols.trackmate.TrackmateConfig> trackmateConfigs = new ArrayList<>();
    trackmateConfigs.add(mock(com.antigravity.protocols.trackmate.TrackmateConfig.class));
    when(mockTrack.getTrackmateConfigs()).thenReturn(trackmateConfigs);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(HeatRotationType.CustomRoundRobin.name(), params.get("heat_rotation_type"));
    assertEquals(HeatScoring.HeatRanking.TOTAL_TIME.name(), params.get("heat_scoring_method"));
    assertEquals(
        OverallScoring.OverallRanking.TOTAL_TIME.name(), params.get("overall_scoring_method"));
    assertEquals("Analog", params.get("fuel_system"));
    assertEquals("Trackmate", params.get("hardware_interface"));
  }

  @Test
  public void testBuildRaceStartParams_NoFuel() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    FuelOptions mockFuelOptions = mock(FuelOptions.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.FASTEST_LAP);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod())
        .thenReturn(OverallScoring.OverallRanking.FASTEST_LAP);
    when(mockRace.getFuelOptions()).thenReturn(mockFuelOptions);
    when(mockFuelOptions.isEnabled()).thenReturn(false);

    when(mockTrack.getArduinoConfigs()).thenReturn(null);
    when(mockTrack.getTrackmateConfigs()).thenReturn(null);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals("None", params.get("fuel_system"));
    assertEquals(HeatScoring.HeatRanking.FASTEST_LAP.name(), params.get("heat_scoring_method"));
    assertEquals("None", params.get("hardware_interface"));
  }

  @Test
  public void testBuildRaceStartParams_GroupsEnabled() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    GroupOptions mockGroupOptions = mock(GroupOptions.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getGroupOptions()).thenReturn(mockGroupOptions);
    when(mockGroupOptions.isEnabled()).thenReturn(true);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(true, params.get("groups_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_GroupsDisabled() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    GroupOptions mockGroupOptions = mock(GroupOptions.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getGroupOptions()).thenReturn(mockGroupOptions);
    when(mockGroupOptions.isEnabled()).thenReturn(false);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("groups_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_NullGroupOptions() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getGroupOptions()).thenReturn(null);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("groups_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_HasSeason() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockRace.getSeasonEntityId()).thenReturn("season_abc123");

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(true, params.get("has_season"));
  }

  @Test
  public void testBuildRaceStartParams_NoSeason() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockRace.getSeasonEntityId()).thenReturn(null);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("has_season"));

    when(mockRace.getSeasonEntityId()).thenReturn("");
    Map<String, Object> paramsEmpty = service.buildRaceStartParams(mockRace);
    assertEquals(false, paramsEmpty.get("has_season"));
  }

  @Test
  public void testBuildRaceStartParams_IsEvent() throws Exception {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);

    EventExecutionManager eventMgr = EventExecutionManager.getInstance();
    List<Event.EventRaceItem> raceItems = new ArrayList<>();
    raceItems.add(new Event.EventRaceItem("race_1", 0));
    Event event = new Event("Championship", "Test Event", 5.0, raceItems, "e1", null);

    Field activeEventField = EventExecutionManager.class.getDeclaredField("activeEvent");
    activeEventField.setAccessible(true);
    activeEventField.set(eventMgr, event);

    Field currentIndexField = EventExecutionManager.class.getDeclaredField("currentRaceIndex");
    currentIndexField.setAccessible(true);
    currentIndexField.set(eventMgr, 0);

    assertTrue(eventMgr.isEventActive());

    Map<String, Object> params = service.buildRaceStartParams(mockRace);
    assertEquals(true, params.get("is_event"));
  }

  @Test
  public void testBuildRaceStartParams_NotEvent() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);

    EventExecutionManager.getInstance().cancelEvent();
    assertFalse(EventExecutionManager.getInstance().isEventActive());

    Map<String, Object> params = service.buildRaceStartParams(mockRace);
    assertEquals(false, params.get("is_event"));
  }

  @Test
  public void testBuildRaceStartParams_WithStepUps() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getStepUp()).thenReturn(2);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(true, params.get("has_step_ups"));
    assertEquals(true, params.get("step_ups_enabled"));
    assertEquals(2, params.get("step_up_count"));
  }

  @Test
  public void testBuildRaceStartParams_WithoutStepUps() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getStepUp()).thenReturn(0);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("has_step_ups"));
    assertEquals(false, params.get("step_ups_enabled"));
    assertEquals(0, params.get("step_up_count"));
    assertEquals(false, params.get("has_points_scoring"));
    assertEquals(false, params.get("points_scoring_enabled"));
    assertEquals(false, params.get("points_system_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_WithPointsScoring() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.POINTS);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(true, params.get("has_points_scoring"));
    assertEquals(true, params.get("points_scoring_enabled"));
    assertEquals(true, params.get("points_system_enabled"));
    assertEquals(OverallScoring.OverallRanking.POINTS.name(), params.get("overall_scoring_method"));
  }

  @Test
  public void testBuildRaceStartParams_WithoutPointsScoring() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("has_points_scoring"));
    assertEquals(false, params.get("points_scoring_enabled"));
    assertEquals(false, params.get("points_system_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_NullOverallScoring() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(null);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("has_points_scoring"));
    assertEquals(false, params.get("points_scoring_enabled"));
    assertEquals(false, params.get("points_system_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_NullRaceModel() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(null);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("has_step_ups"));
    assertEquals(false, params.get("step_ups_enabled"));
    assertEquals(0, params.get("step_up_count"));
    assertEquals(false, params.get("has_points_scoring"));
    assertEquals(false, params.get("points_scoring_enabled"));
    assertEquals(false, params.get("points_system_enabled"));
  }

  @Test
  public void testBuildRaceStartParams_CnLEnabled() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    CrashAndLearnOptions cnl =
        new CrashAndLearnOptions.Builder()
            .withEnabled(true)
            .withMaxCrashes(4)
            .withAutomatedCrashTime(12.5)
            .withPauseHeatOnCrash(true)
            .withAllowMultipleCrashesPerLap(true)
            .withResetCrashesEachHeat(true)
            .withResetDqEachHeat(false)
            .withHeatCrashLapPenalty(0.5)
            .withHeatTimePenalty(1.0)
            .withDqHeatScorePercentage(50.0)
            .build();

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getCrashAndLearnOptions()).thenReturn(cnl);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(true, params.get("has_crash_and_learn"));
    assertEquals(true, params.get("crash_and_learn_enabled"));
    assertEquals(true, params.get("cnl_enabled"));
    // The details are in cnl_race_started, so the race start stays within GA4's 25 parameters.
    assertFalse(params.containsKey("cnl_max_crashes"));
    assertFalse(params.containsKey("cnl_dq_heat_score_percentage"));
    assertTrue(params.size() <= 25);

    Map<String, Object> cnlParams = service.buildCnlParams(mockRace);
    assertEquals(4, cnlParams.get("max_crashes"));
    assertEquals(12.5, (Double) cnlParams.get("auto_crash_time"), 0.001);
    assertEquals(true, cnlParams.get("pause_on_crash"));
    assertEquals(true, cnlParams.get("allow_multiple_crashes_per_lap"));
    assertEquals(true, cnlParams.get("reset_crashes_each_heat"));
    assertEquals(false, cnlParams.get("reset_dq_each_heat"));
    assertEquals(0.5, (Double) cnlParams.get("heat_crash_lap_penalty"), 0.001);
    assertEquals(1.0, (Double) cnlParams.get("heat_time_penalty"), 0.001);
    assertEquals(50.0, (Double) cnlParams.get("dq_heat_score_percentage"), 0.001);
    assertTrue(cnlParams.size() <= 25);
  }

  @Test
  public void testBuildRaceStartParams_CnLDisabled() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);

    CrashAndLearnOptions cnl = new CrashAndLearnOptions.Builder().withEnabled(false).build();

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getCrashAndLearnOptions()).thenReturn(cnl);

    Map<String, Object> params = service.buildRaceStartParams(mockRace);

    assertEquals(false, params.get("has_crash_and_learn"));
    assertEquals(false, params.get("crash_and_learn_enabled"));
    assertEquals(false, params.get("cnl_enabled"));
    assertFalse(params.containsKey("cnl_max_crashes"));
  }

  @Test
  public void testBuildCnlParams() {
    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);

    CrashAndLearnOptions cnl =
        new CrashAndLearnOptions.Builder()
            .withEnabled(true)
            .withMaxCrashes(2)
            .withAutomatedCrashTime(8.0)
            .withPauseHeatOnCrash(true)
            .withAllowMultipleCrashesPerLap(false)
            .withResetCrashesEachHeat(true)
            .withResetDqEachHeat(true)
            .withHeatCrashLapPenalty(1.0)
            .withHeatTimePenalty(2.0)
            .withDqHeatScorePercentage(0.0)
            .build();

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.isDemoMode()).thenReturn(false);
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getCrashAndLearnOptions()).thenReturn(cnl);

    Map<String, Object> params = service.buildCnlParams(mockRace);

    assertEquals(true, params.get("cnl_enabled"));
    assertEquals(true, params.get("crash_and_learn_enabled"));
    assertEquals(2, params.get("max_crashes"));
    assertEquals(8.0, (Double) params.get("auto_crash_time"), 0.001);
    assertEquals(true, params.get("pause_on_crash"));
    assertEquals(false, params.get("allow_multiple_crashes_per_lap"));
    assertEquals(true, params.get("reset_crashes_each_heat"));
    assertEquals(true, params.get("reset_dq_each_heat"));
    assertEquals(1.0, (Double) params.get("heat_crash_lap_penalty"), 0.001);
    assertEquals(2.0, (Double) params.get("heat_time_penalty"), 0.001);
    assertEquals(0.0, (Double) params.get("dq_heat_score_percentage"), 0.001);
    assertEquals(0, params.get("driver_count"));
    assertEquals(0, params.get("number_of_lanes"));
    assertEquals(false, params.get("is_demo"));
  }

  @Test
  public void testTrackRaceStart_WithCnLEnabled_DoesNotThrow() throws Exception {
    Field enabledField = AnalyticsService.class.getDeclaredField("enabled");
    enabledField.setAccessible(true);
    boolean originalEnabled = (boolean) enabledField.get(service);

    enabledField.set(service, true);

    Race mockRace = mock(Race.class);
    Track mockTrack = mock(Track.class);
    com.antigravity.models.Race mockModel = mock(com.antigravity.models.Race.class);
    HeatScoring mockHeatScoring = mock(HeatScoring.class);
    OverallScoring mockOverallScoring = mock(OverallScoring.class);
    CrashAndLearnOptions cnl =
        new CrashAndLearnOptions.Builder().withEnabled(true).withMaxCrashes(3).build();

    when(mockRace.getTrack()).thenReturn(mockTrack);
    when(mockTrack.getLanes()).thenReturn(new ArrayList<>());
    when(mockRace.getDrivers()).thenReturn(new ArrayList<>());
    when(mockRace.getRaceModel()).thenReturn(mockModel);
    when(mockModel.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(mockModel.getHeatScoring()).thenReturn(mockHeatScoring);
    when(mockHeatScoring.getHeatRanking()).thenReturn(HeatScoring.HeatRanking.LAP_COUNT);
    when(mockModel.getOverallScoring()).thenReturn(mockOverallScoring);
    when(mockOverallScoring.getRankingMethod()).thenReturn(OverallScoring.OverallRanking.LAP_COUNT);
    when(mockModel.getCrashAndLearnOptions()).thenReturn(cnl);

    service.trackRaceStart(mockRace);

    Thread.sleep(100);

    enabledField.set(service, originalEnabled);
  }

  // --- Slotcars (#1256) ---

  private static Car car(String id) {
    return new Car.Builder().withName("Car " + id).withEntityId(id).build();
  }

  private static RaceParticipant entry(Car car) {
    RaceParticipant p = mock(RaceParticipant.class);
    when(p.getCar()).thenReturn(car);
    when(p.getDriverCars()).thenReturn(Collections.<ParticipantDriverCar>emptyList());
    return p;
  }

  private static RaceParticipant teamWithCarPerDriver(Car... cars) {
    RaceParticipant p = mock(RaceParticipant.class);
    List<ParticipantDriverCar> driverCars = new ArrayList<>();
    for (int i = 0; i < cars.length; i++) {
      driverCars.add(new ParticipantDriverCar("d" + i, cars[i]));
    }
    when(p.isCarPerDriver()).thenReturn(true);
    when(p.getDriverCars()).thenReturn(driverCars);
    return p;
  }

  private static Race raceWith(RaceParticipant... entries) {
    Race race = mock(Race.class);
    when(race.getDrivers()).thenReturn(new ArrayList<>(Arrays.asList(entries)));
    when(race.getLaneCars()).thenReturn(Collections.<Car>emptyList());
    return race;
  }

  @Test
  public void testCarParams_CountsDifferentCarsAndEntriesWithACar() {
    Car audi = car("1");
    Race race =
        raceWith(
            entry(audi),
            entry(audi), // the same car twice counts once
            entry(car("2")),
            entry(null),
            teamWithCarPerDriver(car("3"), null));

    Map<String, Object> params = service.buildCarParams(race);
    assertEquals(3, params.get("car_count"));
    assertEquals(4, params.get("entries_with_car"));
    assertEquals(5, params.get("driver_count"));
    assertEquals(1, params.get("car_per_driver_teams"));
    assertEquals(false, params.get("cars_stay_in_lanes"));
    assertEquals(3, service.buildRaceStartParams(race).get("car_count"));
  }

  @Test
  public void testCarParams_RaceWithoutCars() {
    Race race = raceWith(entry(null), entry(null));
    assertEquals(0, service.buildRaceStartParams(race).get("car_count"));
    Map<String, Object> params = service.buildCarParams(race);
    assertEquals(0, params.get("car_count"));
    assertEquals(0, params.get("entries_with_car"));

    Race noDrivers = mock(Race.class);
    assertEquals(0, service.buildCarParams(noDrivers).get("car_count"));
  }

  @Test
  public void testCarParams_IrocCountsTheLaneCars() {
    Race race = raceWith(entry(car("9")));
    when(race.isCarsStayInLanes()).thenReturn(true);
    when(race.getLaneCars()).thenReturn(Arrays.asList(car("1"), null, car("2"), car("1")));

    Map<String, Object> params = service.buildCarParams(race);
    assertEquals(2, params.get("car_count"));
    assertEquals(true, params.get("cars_stay_in_lanes"));
  }

  @Test
  public void testEventsStayWithinTheGa4ParameterLimit() {
    // GA4's Measurement Protocol takes at most 25 parameters per event.
    Race race = raceWith(entry(car("1")));
    assertTrue(service.buildRaceStartParams(race).size() <= 25);
    assertTrue(service.buildCarParams(race).size() <= 25);
    assertTrue(service.buildAssistantKbParams("en", true, "cached_online", 570, 5).size() <= 25);
  }

  @Test
  public void testAssistantKbParams() {
    Map<String, Object> params =
        service.buildAssistantKbParams("de", false, "packaged_fallback", 500, 5);
    assertEquals("de", params.get("locale"));
    assertEquals(false, params.get("updated"));
    assertEquals("packaged_fallback", params.get("kb_source"));
    assertEquals(500, params.get("chunk_count"));
    assertEquals(5, params.get("recipe_count"));
  }
}
