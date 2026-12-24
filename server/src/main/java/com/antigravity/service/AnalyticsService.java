package com.antigravity.service;

import com.antigravity.App;
import com.antigravity.models.Car;
import com.antigravity.models.CrashAndLearnOptions;
import com.antigravity.models.OverallScoring;
import com.antigravity.race.EventExecutionManager;
import com.antigravity.race.ParticipantDriverCar;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class AnalyticsService {

  private static final Logger logger = LoggerFactory.getLogger(AnalyticsService.class);
  private static AnalyticsService instance;

  private String measurementId;
  private String apiSecret;
  private final boolean enabled;
  private boolean userEnabled = true;
  private final ObjectMapper mapper;
  private final ServerConfigService configService;

  private AnalyticsService() {
    this.mapper = new ObjectMapper();

    Properties props = new Properties();
    try (InputStream input =
        getClass().getClassLoader().getResourceAsStream("analytics.properties")) {
      if (input != null) {
        props.load(input);
        this.measurementId = props.getProperty("ga.measurement.id");
        this.apiSecret = props.getProperty("ga.api.secret");
      } else {
        logger.error("Analytics Error: analytics.properties file not found in resources");
      }
    } catch (Exception ex) {
      logger.error("Analytics Error: Could not load analytics.properties", ex);
    }

    this.configService = new ServerConfigService();
    this.userEnabled = configService.isShareAnalyticsEnabled();

    boolean hasMeasurementId =
        this.measurementId != null
            && !this.measurementId.isEmpty()
            && !this.measurementId.contains("XXXXX");
    boolean hasApiSecret =
        this.apiSecret != null
            && !this.apiSecret.isEmpty()
            && !this.apiSecret.contains("your_api_secret");

    if (!hasMeasurementId) {
      logger.error(
          "Analytics Error: 'ga.measurement.id' is missing or invalid in analytics.properties");
    }
    if (!hasApiSecret) {
      logger.error(
          "Analytics Error: 'ga.api.secret' is missing or invalid in analytics.properties");
    }

    if (hasMeasurementId && hasApiSecret) {
      this.enabled = true;
      logger.info("Google Analytics Measurement Protocol configured and enabled.");
    } else {
      this.enabled = false;
      logger.info("Google Analytics Measurement Protocol disabled (no valid credentials found).");
    }
  }

  public void setUserEnabled(boolean enabled) {
    this.userEnabled = enabled;
    this.configService.setShareAnalyticsEnabled(enabled);
    logger.info("Analytics sharing {}", enabled ? "enabled" : "disabled");
    trackAnalyticsToggle(enabled);
  }

  public void trackAnalyticsToggle(boolean newStatus) {
    if (!enabled) {
      return;
    }

    Map<String, Object> params = new HashMap<>();
    params.put("analytics_enabled", newStatus);
    params.put("engagement_time_msec", 1L);
    params.put("session_id", System.currentTimeMillis());

    sendPayload(createPayload("analytics_toggled", params));
  }

  public boolean isUserEnabled() {
    return this.userEnabled;
  }

  public static synchronized AnalyticsService getInstance() {
    if (instance == null) {
      instance = new AnalyticsService();
    }
    return instance;
  }

  public String getClientId() {
    return this.configService.getAnalyticsClientId();
  }

  public String getMeasurementId() {
    return this.measurementId;
  }

  public void trackRaceStart(Race race) {
    if (!enabled || !userEnabled || race == null) {
      return;
    }

    sendPayload(createPayload("backend_race_started", buildRaceStartParams(race)));

    boolean hasCrashAndLearn =
        race.getRaceModel() != null
            && race.getRaceModel().getCrashAndLearnOptions() != null
            && race.getRaceModel().getCrashAndLearnOptions().isEnabled();
    if (hasCrashAndLearn) {
      sendPayload(createPayload("cnl_race_started", buildCnlParams(race)));
    }

    // Slotcars (#1256): only for races with cars, so the race-start event stays under GA's
    // 25-parameter limit. Races without cars are the backend_race_started events with car_count 0.
    Map<String, Object> carParams = buildCarParams(race);
    if ((Integer) carParams.get("car_count") > 0) {
      sendPayload(createPayload("car_race_started", carParams));
    }
  }

  /* package */ Map<String, Object> buildRaceStartParams(Race race) {
    Map<String, Object> params = new HashMap<>();
    params.put(
        "number_of_lanes",
        race.getTrack() != null && race.getTrack().getLanes() != null
            ? race.getTrack().getLanes().size()
            : 0);
    params.put("driver_count", race.getDrivers() != null ? race.getDrivers().size() : 0);
    params.put("car_count", countCars(race, null));
    params.put("is_demo", race.isDemoMode());
    params.put(
        "heat_rotation_type",
        race.getRaceModel() != null && race.getRaceModel().getHeatRotationType() != null
            ? race.getRaceModel().getHeatRotationType().name()
            : "None");
    params.put(
        "heat_scoring_method",
        race.getRaceModel() != null
                && race.getRaceModel().getHeatScoring() != null
                && race.getRaceModel().getHeatScoring().getHeatRanking() != null
            ? race.getRaceModel().getHeatScoring().getHeatRanking().name()
            : "None");
    params.put(
        "overall_scoring_method",
        race.getRaceModel() != null
                && race.getRaceModel().getOverallScoring() != null
                && race.getRaceModel().getOverallScoring().getRankingMethod() != null
            ? race.getRaceModel().getOverallScoring().getRankingMethod().name()
            : "None");
    params.put(
        "fuel_system",
        race.getFuelOptions() != null && race.getFuelOptions().isEnabled()
            ? (race.getTrack() != null && race.getTrack().hasDigitalFuel() ? "Digital" : "Analog")
            : "None");
    boolean hasArduino =
        race.getTrack() != null
            && race.getTrack().getArduinoConfigs() != null
            && !race.getTrack().getArduinoConfigs().isEmpty();
    boolean hasTrackmate =
        race.getTrack() != null
            && race.getTrack().getTrackmateConfigs() != null
            && !race.getTrack().getTrackmateConfigs().isEmpty();

    String hardwareInterface = "None";
    if (hasArduino && hasTrackmate) {
      hardwareInterface = "Multiple";
    } else if (hasArduino) {
      hardwareInterface = "Arduino";
    } else if (hasTrackmate) {
      hardwareInterface = "Trackmate";
    }
    params.put("hardware_interface", hardwareInterface);
    params.put(
        "groups_enabled",
        race.getRaceModel() != null
            && race.getRaceModel().getGroupOptions() != null
            && race.getRaceModel().getGroupOptions().isEnabled());
    params.put(
        "has_season", race.getSeasonEntityId() != null && !race.getSeasonEntityId().isEmpty());
    params.put("is_event", EventExecutionManager.getInstance().isEventActive());
    boolean hasStepUps = race.getRaceModel() != null && race.getRaceModel().getStepUp() > 0;
    params.put("has_step_ups", hasStepUps);
    params.put("step_ups_enabled", hasStepUps);
    params.put("step_up_count", race.getRaceModel() != null ? race.getRaceModel().getStepUp() : 0);
    boolean hasPointsScoring =
        race.getRaceModel() != null
            && race.getRaceModel().getOverallScoring() != null
            && race.getRaceModel().getOverallScoring().getRankingMethod()
                == OverallScoring.OverallRanking.POINTS;
    params.put("has_points_scoring", hasPointsScoring);
    params.put("points_scoring_enabled", hasPointsScoring);
    params.put("points_system_enabled", hasPointsScoring);

    boolean hasCrashAndLearn =
        race.getRaceModel() != null
            && race.getRaceModel().getCrashAndLearnOptions() != null
            && race.getRaceModel().getCrashAndLearnOptions().isEnabled();
    params.put("has_crash_and_learn", hasCrashAndLearn);
    params.put("crash_and_learn_enabled", hasCrashAndLearn);
    params.put("cnl_enabled", hasCrashAndLearn);
    // The Crash and Learn details go in cnl_race_started: GA4 drops parameters past 25 per event.

    params.put("engagement_time_msec", 1L);
    params.put("session_id", System.currentTimeMillis());
    return params;
  }

  /** The slotcar parameters of a race start (#1256). */
  /* package */ Map<String, Object> buildCarParams(Race race) {
    Map<String, Object> params = new HashMap<>();
    int[] entries = new int[2]; // [entries with a car, team entries with a car per driver]
    params.put("car_count", countCars(race, entries));
    params.put("entries_with_car", entries[0]);
    params.put("driver_count", race.getDrivers() != null ? race.getDrivers().size() : 0);
    params.put("cars_stay_in_lanes", race.isCarsStayInLanes());
    params.put("car_per_driver_teams", entries[1]);
    params.put(
        "number_of_lanes",
        race.getTrack() != null && race.getTrack().getLanes() != null
            ? race.getTrack().getLanes().size()
            : 0);
    params.put("is_demo", race.isDemoMode());
    params.put("engagement_time_msec", 1L);
    params.put("session_id", System.currentTimeMillis());
    return params;
  }

  /**
   * The number of different slotcars in the race. With IROC the cars belong to the lanes, otherwise
   * to the entries. When {@code entries} is given, it gets the entries with a car and the team
   * entries with a car per driver.
   */
  private static int countCars(Race race, int[] entries) {
    Set<String> carIds = new HashSet<>();
    if (race.isCarsStayInLanes()) {
      if (race.getLaneCars() != null) {
        for (Car car : race.getLaneCars()) {
          addCar(carIds, car);
        }
      }
      return carIds.size();
    }
    if (race.getDrivers() == null) {
      return 0;
    }
    for (RaceParticipant entry : race.getDrivers()) {
      boolean hasCar = false;
      if (entry.isCarPerDriver()) {
        if (entries != null) entries[1]++;
        for (ParticipantDriverCar dc : entry.getDriverCars()) {
          hasCar |= addCar(carIds, dc.getCar());
        }
      } else {
        hasCar = addCar(carIds, entry.getCar());
      }
      if (entries != null && hasCar) entries[0]++;
    }
    return carIds.size();
  }

  private static boolean addCar(Set<String> carIds, Car car) {
    if (car == null || car.getEntityId() == null) {
      return false;
    }
    carIds.add(car.getEntityId());
    return true;
  }

  public void trackAssistantKbRefreshed(
      String locale, boolean updated, String kbSource, int chunkCount, int recipeCount) {
    if (!enabled || !userEnabled) {
      return;
    }
    sendPayload(
        createPayload(
            "assistant_kb_refreshed",
            buildAssistantKbParams(locale, updated, kbSource, chunkCount, recipeCount)));
  }

  /* package */ Map<String, Object> buildAssistantKbParams(
      String locale, boolean updated, String kbSource, int chunkCount, int recipeCount) {
    Map<String, Object> params = new HashMap<>();
    params.put("locale", locale != null ? locale : "en");
    params.put("updated", Boolean.valueOf(updated));
    params.put("kb_source", kbSource != null ? kbSource : "unknown");
    params.put("chunk_count", chunkCount);
    params.put("recipe_count", recipeCount);
    params.put("engagement_time_msec", 1L);
    params.put("session_id", System.currentTimeMillis());
    return params;
  }

  /* package */ Map<String, Object> buildCnlParams(Race race) {
    Map<String, Object> params = new HashMap<>();
    CrashAndLearnOptions cnl =
        race.getRaceModel() != null && race.getRaceModel().getCrashAndLearnOptions() != null
            ? race.getRaceModel().getCrashAndLearnOptions()
            : new CrashAndLearnOptions.Builder().build();

    params.put("cnl_enabled", cnl.isEnabled());
    params.put("crash_and_learn_enabled", cnl.isEnabled());
    params.put("max_crashes", cnl.getMaxCrashes());
    params.put("auto_crash_time", cnl.getAutomatedCrashTime());
    params.put("pause_on_crash", cnl.isPauseHeatOnCrash());
    params.put("allow_multiple_crashes_per_lap", cnl.isAllowMultipleCrashesPerLap());
    params.put("reset_crashes_each_heat", cnl.isResetCrashesEachHeat());
    params.put("reset_dq_each_heat", cnl.isResetDqEachHeat());
    params.put("heat_crash_lap_penalty", cnl.getHeatCrashLapPenalty());
    params.put("heat_time_penalty", cnl.getHeatTimePenalty());
    params.put("dq_heat_score_percentage", cnl.getDqHeatScorePercentage());
    params.put("driver_count", race.getDrivers() != null ? race.getDrivers().size() : 0);
    params.put(
        "number_of_lanes",
        race.getTrack() != null && race.getTrack().getLanes() != null
            ? race.getTrack().getLanes().size()
            : 0);
    params.put("is_demo", race.isDemoMode());
    params.put("engagement_time_msec", 1L);
    params.put("session_id", System.currentTimeMillis());
    return params;
  }

  /* package */ Map<String, Object> createPayload(String eventName, Map<String, Object> params) {
    Map<String, Object> event = new HashMap<>();
    event.put("name", eventName);

    // Append server version to all backend tracking events
    params.put("server_version", App.SERVER_VERSION);

    event.put("params", params);

    Map<String, Object> payload = new HashMap<>();
    payload.put("client_id", getClientId());
    payload.put("events", Collections.singletonList(event));
    return payload;
  }

  private void sendPayload(Map<String, Object> payload) {
    CompletableFuture.runAsync(
        () -> {
          try {
            String jsonPayload = mapper.writeValueAsString(payload);
            logger.debug("Sending GA telemetry payload: {}", jsonPayload);

            // Use production endpoint
            String urlString =
                String.format(
                    "https://www.google-analytics.com/mp/collect?measurement_id=%s&api_secret=%s",
                    measurementId, apiSecret);

            URL url = new URL(urlString);
            HttpURLConnection conn = createConnection(url);
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setDoOutput(true);

            try (OutputStream os = conn.getOutputStream()) {
              byte[] input = jsonPayload.getBytes("utf-8");
              os.write(input, 0, input.length);
            }

            int statusCode = conn.getResponseCode();
            StringBuilder responseBody = new StringBuilder();
            try (InputStream is =
                (statusCode >= 400) ? conn.getErrorStream() : conn.getInputStream()) {
              if (is != null) {
                byte[] buffer = new byte[1024];
                int bytesRead;
                while ((bytesRead = is.read(buffer)) != -1) {
                  responseBody.append(new String(buffer, 0, bytesRead, "utf-8"));
                }
              }
            } catch (Exception bodyEx) {
              responseBody
                  .append("(could not read response body: ")
                  .append(bodyEx.getMessage())
                  .append(")");
            }

            if (statusCode >= 400) {
              logger.warn(
                  "Failed to send GA telemetry. Status: {}. Response: {}",
                  statusCode,
                  responseBody);
            } else {
              logger.debug(
                  "Successfully sent GA telemetry. Status: {}. Response: {}",
                  statusCode,
                  responseBody);
            }
          } catch (Exception e) {
            logger.warn("Error sending GA telemetry: {}", e.getMessage());
          }
        });
  }

  protected HttpURLConnection createConnection(URL url) throws Exception {
    return (HttpURLConnection) url.openConnection();
  }
}
