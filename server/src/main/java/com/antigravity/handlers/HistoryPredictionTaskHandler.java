package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.context.RaceScope;
import com.antigravity.models.DriverStatistics;
import com.antigravity.models.GlobalStatistics;
import com.antigravity.models.PredictionEvaluationRecord;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.RacePredictionRecord;
import com.antigravity.models.Season;
import com.antigravity.models.SeasonRaceRecord.SeasonDriverResult;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.prediction.PredictionEngine;
import com.antigravity.race.states.Paused;
import com.antigravity.race.states.Racing;
import com.antigravity.service.CarStatistics;
import com.antigravity.service.DatabaseService;
import com.antigravity.service.DriverRatings;
import com.antigravity.service.DriverRatingsLive;
import com.antigravity.service.RacePredictionService;
import com.antigravity.util.CsvExporter;
import com.antigravity.util.RequestContextUtils;
import com.antigravity.util.SeasonPointsCalculator;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class HistoryPredictionTaskHandler {

  private static final Logger logger = LoggerFactory.getLogger(HistoryPredictionTaskHandler.class);
  private static final ExecutorService backgroundPredictionExecutor =
      Executors.newSingleThreadExecutor(
          r -> {
            Thread t = new Thread(r, "PreRace-Prediction-Worker");
            t.setDaemon(true);
            return t;
          });
  private static final ConcurrentHashMap<String, CompletableFuture<RacePredictionRecord>>
      inFlightPredictions = new ConcurrentHashMap<>();
  private final DatabaseContext databaseContext;

  public HistoryPredictionTaskHandler(DatabaseContext databaseContext, Javalin app) {
    this.databaseContext = databaseContext;

    app.get("/api/history/races", this::getRaceHistoryList, Role.VIEWER);
    app.get("/api/history/races/{id}", this::getRaceHistoryById, Role.VIEWER);
    app.get("/api/history/races/{id}/export", this::exportRaceHistoryCsv, Role.VIEWER);
    app.post("/api/history/races/{id}/load", this::loadRaceHistory, Role.DIRECTOR);
    app.post("/api/history/races/{id}/lap-sections", this::updateHistoryLapSections, Role.DIRECTOR);
    app.put(
        "/api/history/races/{id}/heats/{heatNumber}/drivers/{lane}/laps/{lapIndex}/record-status",
        this::updateHistoryLapRecordStatus,
        Role.DIRECTOR);
    app.get("/api/history/stats", this::getGlobalStatistics, Role.VIEWER);
    app.get("/api/history/drivers/{driverId}/stats", this::getDriverStatistics, Role.VIEWER);
    app.get("/api/history/cars/stats", this::getCarStatistics, Role.VIEWER);
    app.get("/api/history/drivers/ratings", this::getDriverRatings, Role.VIEWER);
    app.get("/api/history/drivers/ratings/live", this::getLiveDriverRatings, Role.VIEWER);
    app.post("/api/history/drivers/ratings/season", this::getSeasonDriverRatings, Role.VIEWER);
    app.get("/api/predictions/races/{id}", this::getRacePredictionRecord, Role.VIEWER);
    app.get("/api/predictions/evaluations/{id}", this::getPredictionEvaluationRecord, Role.VIEWER);
  }

  public void getRaceHistoryList(Context ctx) {
    try {
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      DatabaseService dbService = DatabaseService.getInstance();
      List<RaceHistoryRecord> history = dbService.getRaceHistory(databaseContext, scope);
      if (history != null) {
        for (RaceHistoryRecord rec : history) {
          if (scope == RaceScope.DEMO) {
            rec.setDemo(true);
          }
          if (rec.getTimestamp() != null) {
            rec.setTimestamp(rec.getTimestamp());
          }
        }
      }
      ctx.json(history);
    } catch (Exception e) {
      logger.error("Error fetching race history list", e);
      ctx.status(500).result("Error fetching race history list: " + e.getMessage());
    }
  }

  public void getRaceHistoryById(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      DatabaseService dbService = DatabaseService.getInstance();
      RaceHistoryRecord history = dbService.getRaceHistoryById(databaseContext, id, scope);
      if (history == null) {
        RaceScope altScope = (scope == RaceScope.DEMO) ? RaceScope.PRODUCTION : RaceScope.DEMO;
        history = dbService.getRaceHistoryById(databaseContext, id, altScope);
      }
      if (history == null) {
        ctx.status(404).result("Race history not found");
        return;
      }
      ctx.json(history);
    } catch (Exception e) {
      logger.error("Error fetching race history", e);
      ctx.status(500).result("Error fetching race history: " + e.getMessage());
    }
  }

  public void exportRaceHistoryCsv(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      DatabaseService dbService = DatabaseService.getInstance();
      RaceHistoryRecord history = dbService.getRaceHistoryById(databaseContext, id, scope);
      if (history == null) {
        RaceScope altScope = (scope == RaceScope.DEMO) ? RaceScope.PRODUCTION : RaceScope.DEMO;
        history = dbService.getRaceHistoryById(databaseContext, id, altScope);
      }
      if (history == null) {
        ctx.status(404).result("Race history not found");
        return;
      }

      com.antigravity.race.Race tempRace = // fqn-collision
          new com.antigravity.race.Race.Builder() // fqn-collision
              .model(history.getModel())
              .track(history.getTrack())
              .drivers(history.getDrivers())
              .heats(history.getHeats())
              .accumulatedRaceTime(history.getAccumulatedRaceTime())
              .statistics(history.getStatistics())
              .build();

      String csvContent = CsvExporter.export(tempRace);

      String raceName =
          history.getModel() != null ? history.getModel().getName() : "Historical_Race";
      String filename =
          raceName.replaceAll("[^a-zA-Z0-9.-]", "_") + "_" + System.currentTimeMillis() + ".csv";
      ctx.header("Content-Disposition", "attachment; filename=\"" + filename + "\"");
      ctx.contentType("text/csv");
      ctx.result(csvContent);

    } catch (Exception e) {
      logger.error("Error exporting race history", e);
      ctx.status(500).result("Error exporting race history: " + e.getMessage());
    }
  }

  public void loadRaceHistory(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      Race currentRace = ClientSubscriptionManager.getInstance().getRace();
      if (currentRace != null
          && (currentRace.getState() instanceof Racing
              || currentRace.getState() instanceof Paused)) {
        ctx.status(409)
            .result(
                "A live race is currently in progress. Please pause and save or finish it first.");
        return;
      }

      DatabaseService dbService = DatabaseService.getInstance();
      RaceHistoryRecord history = findHistoryRecord(id, scope, dbService);
      if (history == null) {
        ctx.status(404).result("Race history not found");
        return;
      }

      Race race = dbService.buildRuntimeRaceFromHistory(databaseContext, history);
      if (race == null) {
        ctx.status(500).result("Failed to build race from history");
        return;
      }

      ClientSubscriptionManager.getInstance().setRace(race);
      if (!race.isFinished()) {
        race.init();
      }
      ClientSubscriptionManager.getInstance().broadcast(race.createSnapshot());

      ctx.status(200).result("Race history loaded successfully");
    } catch (Exception e) {
      logger.error("Error loading race history", e);
      ctx.status(500).result("Error loading race history: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void updateHistoryLapSections(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      List<Map<String, Object>> updates = ctx.bodyAsClass(List.class);
      if (updates == null || updates.isEmpty()) {
        ctx.status(400).result("Updates cannot be empty");
        return;
      }

      DatabaseService dbService = DatabaseService.getInstance();
      Race targetRace = resolveTargetRaceForEdit(id, scope, dbService);
      if (targetRace == null) {
        ctx.status(404).result("Race history not found");
        return;
      }

      String applyError = applyLapSectionUpdates(targetRace, updates);
      if (applyError != null) {
        ctx.status(400).result(applyError);
        return;
      }

      postProcessHistoricalSectionUpdates(targetRace, dbService);

      Race currentRace = ClientSubscriptionManager.getInstance().getRace();
      if (currentRace != null && id.equals(currentRace.getHistoryRecordId())) {
        ClientSubscriptionManager.getInstance().broadcast(targetRace.createSnapshot());
      }

      ctx.status(200).result("History lap sections updated successfully");
    } catch (Exception e) {
      logger.error("Error updating history lap sections", e);
      ctx.status(500).result("Error updating history lap sections: " + e.getMessage());
    }
  }

  private RaceHistoryRecord findHistoryRecord(
      String id, RaceScope scope, DatabaseService dbService) {
    RaceHistoryRecord history = dbService.getRaceHistoryById(databaseContext, id, scope);
    if (history == null) {
      RaceScope altScope = (scope == RaceScope.DEMO) ? RaceScope.PRODUCTION : RaceScope.DEMO;
      history = dbService.getRaceHistoryById(databaseContext, id, altScope);
      if (history != null) {
        history.setDemo(altScope.isDemo());
      }
    }
    return history;
  }

  private Race resolveTargetRaceForEdit(String id, RaceScope scope, DatabaseService dbService) {
    Race currentRace = ClientSubscriptionManager.getInstance().getRace();
    if (currentRace != null && id.equals(currentRace.getHistoryRecordId())) {
      return currentRace;
    }
    RaceHistoryRecord history = findHistoryRecord(id, scope, dbService);
    if (history == null) {
      return null;
    }
    Race reconstructed = dbService.buildRuntimeRaceFromHistory(databaseContext, history);
    if (reconstructed != null) {
      reconstructed.init();
    }
    return reconstructed;
  }

  private String applyLapSectionUpdates(Race race, List<Map<String, Object>> updates) {
    Set<Heat> heatsToRecalc = new HashSet<>();
    for (Map<String, Object> u : updates) {
      int heatNumber = ((Number) u.get("heatNumber")).intValue();
      int lane =
          u.containsKey("laneIndex")
              ? ((Number) u.get("laneIndex")).intValue()
              : ((Number) u.get("lane")).intValue();
      Heat targetHeat = null;
      for (Heat h : race.getHeats()) {
        if (h.getHeatNumber() == heatNumber) {
          targetHeat = h;
          break;
        }
      }
      if (targetHeat == null) {
        return "Heat not found: " + heatNumber;
      }
      if (lane < 0 || lane >= targetHeat.getDrivers().size()) {
        return "Invalid lane index: " + lane;
      }
      boolean updated = false;
      if (u.containsKey("userLaps")) {
        double userLaps = ((Number) u.get("userLaps")).doubleValue();
        targetHeat.getDrivers().get(lane).setUserLaps(userLaps);
        updated = true;
      }
      if (u.containsKey("userTime")) {
        double userTime = ((Number) u.get("userTime")).doubleValue();
        targetHeat.getDrivers().get(lane).setUserTime(userTime);
        updated = true;
      }
      if (updated) {
        heatsToRecalc.add(targetHeat);
      }
    }

    for (Heat h : heatsToRecalc) {
      h.initializeStandings(
          race.getRaceModel().getHeatScoring(),
          race.getRaceModel().getOverallScoring(),
          race.getRaceModel().isPractice());
    }
    race.updateAndBroadcastOverallStandings();
    race.updateScoreRecords();
    return null;
  }

  private void postProcessHistoricalSectionUpdates(Race race, DatabaseService dbService) {
    dbService.saveRaceHistory(databaseContext, race);
    String seasonEntityId = race.getSeasonEntityId();
    String raceName = race.getRaceModel() != null ? race.getRaceModel().getName() : "Race";
    long raceStart = race.getStatistics() != null ? race.getStatistics().getStartMillis() : 0L;
    if (seasonEntityId == null || seasonEntityId.isEmpty()) {
      seasonEntityId =
          dbService.findSeasonIdForHistoryRecord(
              databaseContext, race.getHistoryRecordId(), raceStart, raceName, race.isDemoMode());
      if (seasonEntityId != null) {
        race.setSeasonEntityId(seasonEntityId);
      }
    }

    if (seasonEntityId != null && !seasonEntityId.isEmpty()) {
      List<SeasonDriverResult> newSeasonResults =
          SeasonPointsCalculator.calculateDriverResultsForRace(race);
      dbService.updateSeasonRaceResults(
          databaseContext,
          seasonEntityId,
          race.getHistoryRecordId(),
          raceStart,
          raceName,
          race.isDemoMode(),
          newSeasonResults);
    }

    String raceEntityId = race.getRaceModel() != null ? race.getRaceModel().getEntityId() : null;
    if (raceEntityId != null && !raceEntityId.isEmpty()) {
      dbService.recalculateStatisticsAfterHistoryEdit(
          databaseContext, raceEntityId, race.isDemoMode());
    }
    dbService.updateDriverTrackStats(databaseContext, race, race.isDemoMode());
    dbService.saveRaceRecords(databaseContext, race);
  }

  @SuppressWarnings("unchecked")
  public void updateHistoryLapRecordStatus(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      int heatNumber = Integer.parseInt(ctx.pathParam("heatNumber"));
      int lane = Integer.parseInt(ctx.pathParam("lane"));
      int lapIndex = Integer.parseInt(ctx.pathParam("lapIndex"));
      Map<String, Object> body = ctx.bodyAsClass(HashMap.class);
      boolean countTowardsRecords =
          body.containsKey("countTowardsRecords")
              ? (Boolean) body.get("countTowardsRecords")
              : true;

      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      DatabaseService dbService = DatabaseService.getInstance();
      RaceHistoryRecord history = dbService.getRaceHistoryById(databaseContext, id, scope);
      if (history == null) {
        RaceScope altScope = (scope == RaceScope.DEMO) ? RaceScope.PRODUCTION : RaceScope.DEMO;
        history = dbService.getRaceHistoryById(databaseContext, id, altScope);
        if (history != null) {
          scope = altScope;
          history.setDemo(altScope.isDemo());
        }
      }
      if (history == null) {
        ctx.status(404).result("Race history not found");
        return;
      }

      DriverHeatData dhd = findHistoryDriverHeatData(history, heatNumber, lane);
      if (dhd == null) {
        ctx.status(400).result("Heat or lane not found");
        return;
      }
      if (lapIndex < 0 || lapIndex >= dhd.getLaps().size()) {
        ctx.status(400).result("Invalid lap index: " + lapIndex);
        return;
      }

      DriverHeatData.LapData targetLap = dhd.getLaps().get(lapIndex);
      targetLap.setCountTowardsRecords(countTowardsRecords);
      dhd.recalculateBestLapTime();

      dbService.saveRawRaceHistoryRecord(databaseContext, history);

      String raceEntityId = history.getOriginalEntityId();
      if (raceEntityId == null && history.getModel() != null) {
        raceEntityId = history.getModel().getEntityId();
      }
      if (raceEntityId != null && !raceEntityId.isEmpty()) {
        dbService.recalculateStatisticsAfterHistoryEdit(
            databaseContext, raceEntityId, scope.isDemo());
      }

      ctx.status(200).json(Collections.singletonMap("bestLapTime", dhd.getBestLapTime()));
    } catch (Exception e) {
      logger.error("Error updating history lap record status", e);
      ctx.status(500).result("Error updating history lap record status: " + e.getMessage());
    }
  }

  private DriverHeatData findHistoryDriverHeatData(
      RaceHistoryRecord history, int heatNumber, int lane) {
    if (history.getHeats() == null) return null;
    for (Heat h : history.getHeats()) {
      if (h.getHeatNumber() == heatNumber) {
        if (h.getDrivers() == null) return null;
        if (lane >= 0 && lane < h.getDrivers().size()) {
          DriverHeatData direct = h.getDrivers().get(lane);
          if (direct != null && (direct.getLane() == lane || direct.getLane() == 0)) {
            return direct;
          }
        }
        for (DriverHeatData d : h.getDrivers()) {
          if (d.getLane() == lane) {
            return d;
          }
        }
        if (lane >= 0 && lane < h.getDrivers().size()) {
          return h.getDrivers().get(lane);
        }
        return null;
      }
    }
    return null;
  }

  public void getGlobalStatistics(Context ctx) {
    try {
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      String raceId = ctx.queryParam("raceId");
      if (raceId == null || raceId.isEmpty()) {
        raceId = "global";
      }
      DatabaseService dbService = DatabaseService.getInstance();
      GlobalStatistics stats = dbService.getGlobalStatistics(databaseContext, raceId, scope);
      ctx.json(stats);
    } catch (Exception e) {
      logger.error("Error fetching global statistics", e);
      ctx.status(500).result("Error fetching global statistics: " + e.getMessage());
    }
  }

  public void getDriverStatistics(Context ctx) {
    try {
      String driverId = ctx.pathParam("driverId");
      String raceId = ctx.queryParam("raceId");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);

      if (!scope.isDemo()) {
        com.antigravity.race.Race activeRace = // fqn-collision
            ClientSubscriptionManager.getInstance().getRace();
        if (activeRace != null && activeRace.getRaceModel() != null) {
          if (raceId == null
              || raceId.isEmpty()
              || activeRace.getRaceModel().getEntityId().equals(raceId)) {
            scope = RaceScope.fromBoolean(activeRace.isDemoMode());
          }
        }
      }

      DatabaseService dbService = DatabaseService.getInstance();
      DriverStatistics stats =
          dbService.getDriverStatistics(databaseContext, driverId, raceId, scope);

      if (stats == null) {
        ctx.status(404).result("Driver statistics not found");
        return;
      }
      ctx.json(stats);
    } catch (Exception e) {
      logger.error("Error fetching driver statistics", e);
      ctx.status(500).result("Error fetching driver statistics: " + e.getMessage());
    }
  }

  /**
   * Car stats from the saved races (#1210): {@code groupBy} = car, class, brand, scale, motor,
   * magnet, chassis, gears, tyres, custom:&lt;fieldId&gt;, track or driver; optional filters {@code
   * carId}, {@code carClass}, {@code trackId}, {@code driverId}; {@code demo=true} for demo races.
   */
  public void getCarStatistics(Context ctx) {
    try {
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      List<RaceHistoryRecord> history =
          DatabaseService.getInstance().getRaceHistory(databaseContext, scope);
      CarStatistics.Filters filters =
          new CarStatistics.Filters(
              ctx.queryParam("carId"),
              ctx.queryParam("carClass"),
              ctx.queryParam("trackId"),
              ctx.queryParam("driverId"));
      ctx.json(CarStatistics.compute(history, ctx.queryParam("groupBy"), filters));
    } catch (Exception e) {
      logger.error("Error fetching car statistics", e);
      ctx.status(500).result("Error fetching car statistics: " + e.getMessage());
    }
  }

  /**
   * Elo driver ratings from the saved races (#1252). Optional: {@code seasonId}, {@code
   * activeMonths} (hide drivers without a race in that many months), {@code history=true} (rating
   * after every race), and the open settings {@code kFactor}, {@code startRating}, {@code
   * provisionalRaces}, {@code provisionalMultiplier} and {@code teams} (share or skip).
   */
  public void getDriverRatings(Context ctx) {
    try {
      boolean demo = RequestContextUtils.getRaceScope(ctx) == RaceScope.DEMO;
      String ids = ctx.queryParam("ids");
      DriverRatings.Options options =
          parseRatingOptions(ctx)
              .withDemo(demo)
              .withSeason(ctx.queryParam("seasonId"))
              .withRace(ctx.queryParam("raceId"))
              .withKind(ctx.queryParam("kind"))
              .withIds(ids == null ? null : Arrays.asList(ids.split(",")))
              .withHistory("true".equalsIgnoreCase(ctx.queryParam("history")));
      Double months = doubleParam(ctx, "activeMonths");
      if (months != null && months > 0) {
        long monthMillis = 30L * 24 * 60 * 60 * 1000;
        options.withActiveSince(System.currentTimeMillis() - (long) (months * monthMillis));
      }
      // Real and demo races each have their own table, so each has its own ranking.
      List<RaceHistoryRecord> history = loadRaceHistoryWithDemoFlag(demo);
      options.withExcludedNow(excludedNow(history));
      ctx.json(DriverRatings.compute(history, options));
    } catch (NumberFormatException e) {
      ctx.status(400).result("Invalid number: " + e.getMessage());
    } catch (Exception e) {
      logger.error("Error fetching driver ratings", e);
      ctx.status(500).result("Error fetching driver ratings: " + e.getMessage());
    }
  }

  /**
   * Season-scoped Elo driver ratings computed strictly from the races included in the posted {@link
   * Season}. Matches each season race against stored race history when available.
   */
  public void getSeasonDriverRatings(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Season payload is required");
        return;
      }
      Season season = DatabaseHandlerUtils.bodyAsClassWithId(body, Season.class);
      if (season == null || season.getRaces() == null || season.getRaces().isEmpty()) {
        ctx.json(Collections.emptyList());
        return;
      }

      DriverRatings.Options options = parseRatingOptions(ctx);
      List<RaceHistoryRecord> realHistory = loadRaceHistoryWithDemoFlag(false);
      List<RaceHistoryRecord> demoHistory = loadRaceHistoryWithDemoFlag(true);
      List<RaceHistoryRecord> combined = new ArrayList<>(realHistory.size() + demoHistory.size());
      combined.addAll(realHistory);
      combined.addAll(demoHistory);
      options.withExcludedNow(excludedNow(combined));
      ctx.json(DriverRatings.computeForSeason(season, realHistory, demoHistory, options));
    } catch (NumberFormatException e) {
      ctx.status(400).result("Invalid number: " + e.getMessage());
    } catch (Exception e) {
      logger.error("Error fetching season driver ratings", e);
      ctx.status(500).result("Error fetching season driver ratings: " + e.getMessage());
    }
  }

  private DriverRatings.Options parseRatingOptions(Context ctx) {
    DriverRatings.Options options =
        new DriverRatings.Options()
            .withTeams(ctx.queryParam("teams"))
            .withGroups(ctx.queryParam("groups"));
    Double k = doubleParam(ctx, "kFactor");
    if (k != null) options.withKFactor(k);
    Double start = doubleParam(ctx, "startRating");
    if (start != null) options.withStartRating(start);
    Double provisional = doubleParam(ctx, "provisionalRaces");
    Double multiplier = doubleParam(ctx, "provisionalMultiplier");
    if (provisional != null || multiplier != null) {
      options.withProvisional(
          provisional != null ? provisional.intValue() : 5, multiplier != null ? multiplier : 2);
    }
    return options;
  }

  private List<RaceHistoryRecord> loadRaceHistoryWithDemoFlag(boolean demo) {
    List<RaceHistoryRecord> history =
        DatabaseService.getInstance().getRaceHistory(databaseContext, demo);
    if (history == null) {
      return Collections.emptyList();
    }
    for (RaceHistoryRecord rec : history) {
      if (rec != null) rec.setDemo(demo);
    }
    return history;
  }

  /**
   * Live Elo driver rankings (#1252) combining historical ratings with the active race's current
   * standings, stakes, and head-to-head matchups.
   */
  public void getLiveDriverRatings(Context ctx) {
    try {
      ctx.header("Cache-Control", "no-cache, no-store, must-revalidate");
      Race activeRace = ClientSubscriptionManager.getInstance().getRace();
      boolean demo =
          activeRace != null
              ? activeRace.isDemoMode()
              : RequestContextUtils.getRaceScope(ctx) == RaceScope.DEMO;

      DriverRatings.Options options =
          parseRatingOptions(ctx).withDemo(demo).withRace(ctx.queryParam("raceId"));

      List<RaceHistoryRecord> history = loadRaceHistoryWithDemoFlag(demo);
      options.withExcludedNow(excludedNow(history));
      ctx.json(DriverRatingsLive.compute(history, activeRace, options));
    } catch (NumberFormatException e) {
      ctx.status(400).result("Invalid number: " + e.getMessage());
    } catch (Exception e) {
      logger.error("Error fetching live driver ratings", e);
      ctx.status(500).result("Error fetching live driver ratings: " + e.getMessage());
    }
  }

  /**
   * Whether each race in the history is left out of the rankings as it is set now (#1252), so
   * switching "Use for driver rankings" also changes the races already run. Deleted races keep what
   * was saved with them.
   */
  private Map<String, Boolean> excludedNow(List<RaceHistoryRecord> history) {
    Map<String, Boolean> out = new HashMap<>();
    if (history == null) return out;
    for (RaceHistoryRecord rec : history) {
      if (rec == null) continue;
      String id =
          rec.getOriginalEntityId() != null
              ? rec.getOriginalEntityId()
              : rec.getModel() != null ? rec.getModel().getEntityId() : null;
      if (id == null || out.containsKey(id)) continue;
      com.antigravity.models.Race race = // fqn-collision
          DatabaseService.getInstance().getRace(databaseContext, id);
      if (race != null) out.put(id, race.isExcludeFromRankings());
    }
    return out;
  }

  private static Double doubleParam(Context ctx, String name) {
    String v = ctx.queryParam(name);
    return v == null || v.trim().isEmpty() ? null : Double.valueOf(v.trim());
  }

  public boolean isStalePredictionRecord(
      DatabaseContext database,
      RacePredictionRecord record,
      com.antigravity.race.Race activeRace, // fqn-collision
      boolean isDemo) {
    if (record == null || record.getPreRace() == null) {
      logger.debug("PREDICTION: Stale because record or preRace is null");
      return true;
    }
    if (activeRace != null && activeRace.getState() != null) {
      Object state = activeRace.getState();
      if (state instanceof com.antigravity.race.states.Starting // fqn-collision
          || state instanceof com.antigravity.race.states.Racing // fqn-collision
          || state instanceof com.antigravity.race.states.HeatOver // fqn-collision
          || state instanceof com.antigravity.race.states.RaceOver) { // fqn-collision
        return false;
      }
    }

    List<RacePredictionRecord.DriverProjection> standings =
        record.getPreRace().getProjectedStandings();
    if (standings == null || standings.isEmpty()) {
      logger.debug("PREDICTION: Stale because standings is null or empty");
      return true;
    }

    if (activeRace != null && activeRace.getDrivers() != null) {
      Set<String> activeDriverIds = new HashSet<>();
      List<RaceParticipant> activeDrivers = new ArrayList<>(activeRace.getDrivers());
      for (RaceParticipant rp : activeDrivers) {
        if (rp != null && !PredictionEngine.isParticipantEmpty(rp)) {
          String pId = PredictionEngine.getParticipantId(rp);
          if (pId != null && !pId.isEmpty() && !"EMPTY_LANE".equals(pId)) {
            activeDriverIds.add(pId);
          }
        }
      }

      Set<String> standingDriverIds = new HashSet<>();
      for (RacePredictionRecord.DriverProjection dp : standings) {
        if (dp != null
            && dp.getDriverId() != null
            && !"EMPTY_LANE".equalsIgnoreCase(dp.getDriverId())) {
          standingDriverIds.add(dp.getDriverId());
        }
      }

      if (!standingDriverIds.equals(activeDriverIds)) {
        logger.debug(
            "PREDICTION: Stale because active race drivers do not match prediction standings (active: {}, prediction: {})",
            activeDriverIds.size(),
            standingDriverIds.size());
        return true;
      }

      if (isDriverTrackStatsUpdated(database, record, activeRace, isDemo)) {
        return true;
      }
    }

    double totalWinProb = 0.0;
    Set<Integer> ranks = new HashSet<>();
    for (RacePredictionRecord.DriverProjection dp : standings) {
      if (dp == null || dp.getDriverId() == null) {
        logger.debug("PREDICTION: Stale because driver projection is null");
        return true;
      }
      if (dp.getTotalSimulations() <= 0) {
        logger.trace(
            "PREDICTION: Stale because DriverProjection is missing diagnostic metadata for driver: {}",
            dp.getDriverId());
        return true;
      }
      if ("EMPTY_LANE".equalsIgnoreCase(dp.getDriverId())
          || "Empty Lane".equalsIgnoreCase(dp.getDriverName())) {
        logger.trace("PREDICTION: Stale because empty lane driver found");
        return true;
      }
      if (dp.getProjectedRank() != -1) {
        if (ranks.contains(dp.getProjectedRank())) {
          logger.debug("PREDICTION: Stale because duplicate rank found: " + dp.getProjectedRank());
          return true;
        }
        ranks.add(dp.getProjectedRank());
      } else {
        logger.debug("PREDICTION: Stale because rank is -1 (fallback prediction)");
        return true;
      }
      totalWinProb += dp.getWinProbability();
    }

    if (standings.size() > 1 && totalWinProb >= 0.0 && totalWinProb < 0.95) {
      logger.debug("PREDICTION: Stale because totalWinProb < 0.95: " + totalWinProb);
    }

    return false;
  }

  public boolean isDriverTrackStatsUpdated(
      DatabaseContext context,
      RacePredictionRecord record,
      com.antigravity.race.Race activeRace, // fqn-collision
      boolean isDemo) {
    if (activeRace == null || activeRace.getRaceModel() == null || context == null) {
      return false;
    }
    String trackId = activeRace.getRaceModel().getTrackEntityId();
    if (trackId == null || trackId.isEmpty() || activeRace.getDrivers() == null) {
      return false;
    }
    long recordTimestamp = record.getTimestamp();
    List<RaceParticipant> activeDrivers = new ArrayList<>(activeRace.getDrivers());
    for (RaceParticipant rp : activeDrivers) {
      if (rp != null && !PredictionEngine.isParticipantEmpty(rp)) {
        String driverId = PredictionEngine.getParticipantId(rp);
        if (driverId != null && !driverId.isEmpty()) {
          com.antigravity.models.DriverTrackStats dts = // fqn-collision
              DatabaseService.getInstance().getDriverTrackStats(context, driverId, trackId, isDemo);
          if (dts != null && dts.getLastUpdated() > recordTimestamp) {
            logger.info(
                "PREDICTION: Stale in NotStarted state because driver {} track stats updated at {} > record timestamp {}",
                driverId,
                dts.getLastUpdated(),
                recordTimestamp);
            return true;
          }
        }
      }
    }
    return false;
  }

  public void getRacePredictionRecord(Context ctx) {
    try {
      String raceId = ctx.pathParam("id");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      boolean forceRecalc =
          "true".equals(ctx.queryParam("force")) || "true".equals(ctx.queryParam("recalculate"));
      DatabaseService dbService = DatabaseService.getInstance();
      DatabaseContext reqCtx = (DatabaseContext) ctx.attribute(DatabaseContext.class.getName());
      DatabaseContext dbContext = reqCtx != null ? reqCtx : databaseContext;

      com.antigravity.race.Race activeRace = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace();

      if (activeRace != null && activeRace.getRaceModel() != null) {
        String activeId = activeRace.getRaceModel().getEntityId();
        if ("current".equals(raceId) || (activeId != null && activeId.equals(raceId))) {
          scope = RaceScope.fromBoolean(activeRace.isDemoMode());
        }
      }

      String targetRaceId = raceId;
      if ("current".equals(raceId) && activeRace != null && activeRace.getRaceModel() != null) {
        targetRaceId = activeRace.getRaceModel().getEntityId();
      }

      RacePredictionRecord record = null;
      if (!forceRecalc && dbContext != null && targetRaceId != null && !targetRaceId.isEmpty()) {
        record = dbService.getRacePredictionRecord(dbContext, targetRaceId, scope.isDemo());
      }

      if (record != null && !forceRecalc) {
        boolean isStale = isStalePredictionRecord(dbContext, record, activeRace, scope.isDemo());
        if (isStale && activeRace != null && activeRace.getRaceModel() != null) {
          String activeRaceId = activeRace.getRaceModel().getEntityId();
          if (activeRaceId != null && activeRaceId.equals(targetRaceId)) {
            logger.info(
                "Race prediction for raceId={} is stale; returning cached record immediately and scheduling background update",
                targetRaceId);
            scheduleBackgroundPrediction(dbContext, activeRace, activeRaceId, scope);
          }
        }
        ctx.json(record);
        return;
      }

      if (activeRace != null && activeRace.getRaceModel() != null) {
        String activeRaceId = activeRace.getRaceModel().getEntityId();
        if (activeRaceId != null && activeRaceId.equals(targetRaceId)) {
          record = getOrComputePrediction(dbContext, activeRace, activeRaceId, scope);
        }
      }

      if (record == null) {
        ctx.status(404).result("Race prediction record not found");
        return;
      }
      ctx.json(record);
    } catch (Exception e) {
      logger.error("Error fetching race prediction record", e);
      ctx.status(500).result("Error fetching race prediction record: " + e.getMessage());
    }
  }

  private void scheduleBackgroundPrediction(
      DatabaseContext dbContext,
      com.antigravity.race.Race activeRace, // fqn-collision
      String activeRaceId,
      RaceScope scope) {
    if (activeRace == null || activeRaceId == null || activeRaceId.isEmpty()) {
      return;
    }
    String computationKey = activeRaceId + ":" + scope.isDemo();
    CompletableFuture<RacePredictionRecord> future = new CompletableFuture<>();
    CompletableFuture<RacePredictionRecord> existing =
        inFlightPredictions.putIfAbsent(computationKey, future);

    if (existing != null) {
      logger.debug(
          "Background prediction already in flight for raceId={}, skipping duplicate schedule",
          activeRaceId);
      return;
    }

    backgroundPredictionExecutor.submit(
        () -> {
          try {
            logger.info(
                "Starting background pre-race prediction recalculation for raceId={}",
                activeRaceId);
            RacePredictionRecord computed =
                doComputePrediction(dbContext, activeRace, activeRaceId, scope);
            future.complete(computed);
            logger.info(
                "Completed background pre-race prediction recalculation for raceId={}",
                activeRaceId);
          } catch (Throwable t) {
            logger.warn(
                "Failed background pre-race prediction recalculation for raceId={}",
                activeRaceId,
                t);
            future.completeExceptionally(t);
          } finally {
            inFlightPredictions.remove(computationKey, future);
          }
        });
  }

  private RacePredictionRecord getOrComputePrediction(
      DatabaseContext dbContext,
      com.antigravity.race.Race activeRace, // fqn-collision
      String activeRaceId,
      RaceScope scope) {
    String computationKey = activeRaceId + ":" + scope.isDemo();
    CompletableFuture<RacePredictionRecord> future = new CompletableFuture<>();
    CompletableFuture<RacePredictionRecord> existing =
        inFlightPredictions.putIfAbsent(computationKey, future);

    if (existing != null) {
      try {
        return existing.get(15, TimeUnit.SECONDS);
      } catch (Exception e) {
        logger.warn(
            "Waiting for in-flight prediction failed for raceId={}, falling back to database",
            activeRaceId,
            e);
        return DatabaseService.getInstance()
            .getRacePredictionRecord(dbContext, activeRaceId, scope.isDemo());
      }
    }

    try {
      RacePredictionRecord computed =
          doComputePrediction(dbContext, activeRace, activeRaceId, scope);
      future.complete(computed);
      return computed;
    } catch (Throwable t) {
      future.completeExceptionally(t);
      if (t instanceof RuntimeException) {
        throw (RuntimeException) t;
      }
      throw new RuntimeException("Error computing pre-race prediction", t);
    } finally {
      inFlightPredictions.remove(computationKey, future);
    }
  }

  private RacePredictionRecord doComputePrediction(
      DatabaseContext dbContext,
      com.antigravity.race.Race activeRace, // fqn-collision
      String activeRaceId,
      RaceScope scope) {
    List<RaceParticipant> participants =
        activeRace.getDrivers() != null
            ? new ArrayList<>(activeRace.getDrivers())
            : Collections.emptyList();
    List<Heat> heats =
        activeRace.getHeats() != null
            ? new ArrayList<>(activeRace.getHeats())
            : Collections.emptyList();

    RacePredictionService.getInstance()
        .generateAndSavePreRacePrediction(
            dbContext,
            activeRaceId,
            activeRace.getRaceModel(),
            participants,
            heats,
            scope.isDemo(),
            true);

    int currentHeatIdx =
        heats != null && activeRace.getCurrentHeat() != null
            ? heats.indexOf(activeRace.getCurrentHeat())
            : 0;
    if (currentHeatIdx < 0) {
      currentHeatIdx = 0;
    }

    Map<String, PredictionEngine.DriverHeatState> actualLaps =
        HeatExecutionManager.buildDriverHeatStates(activeRace);

    RacePredictionService.getInstance()
        .updateRealtimePrediction(
            dbContext,
            activeRaceId,
            activeRace.getRaceModel(),
            participants,
            heats,
            currentHeatIdx,
            actualLaps,
            scope.isDemo());

    return DatabaseService.getInstance()
        .getRacePredictionRecord(dbContext, activeRaceId, scope.isDemo());
  }

  public static void flushBackgroundPredictions() {
    try {
      backgroundPredictionExecutor.submit(() -> {}).get(5, TimeUnit.SECONDS);
    } catch (Exception e) {
      logger.warn("Failed to flush background predictions", e);
    }
  }

  public void getPredictionEvaluationRecord(Context ctx) {
    try {
      ctx.header("Cache-Control", "no-cache, no-store, must-revalidate");
      String raceId = ctx.pathParam("id");
      RaceScope scope = RequestContextUtils.getRaceScope(ctx);
      DatabaseService dbService = DatabaseService.getInstance();

      com.antigravity.race.Race activeRace = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace();

      if (!scope.isDemo() && activeRace != null && activeRace.getRaceModel() != null) {
        if ("current".equals(raceId) || activeRace.getRaceModel().getEntityId().equals(raceId)) {
          scope = RaceScope.fromBoolean(activeRace.isDemoMode());
        }
      }

      String targetRaceId = raceId;
      if ("current".equals(raceId) && activeRace != null && activeRace.getRaceModel() != null) {
        targetRaceId = activeRace.getRaceModel().getEntityId();
      }

      if (activeRace != null && activeRace.getRaceModel() != null) {
        String activeEntityId = activeRace.getRaceModel().getEntityId();
        if ("current".equals(raceId)
            || (activeEntityId != null && activeEntityId.equals(targetRaceId))) {
          if (!(activeRace.getState()
              instanceof com.antigravity.race.states.RaceOver)) { // fqn-collision
            ctx.status(404)
                .result("Prediction evaluation unavailable while race is pre-race or in-race");
            return;
          }
        }
      }

      PredictionEvaluationRecord eval =
          dbService.getPredictionEvaluationRecord(databaseContext, targetRaceId, scope.isDemo());
      if (eval == null) {
        ctx.status(404).result("Prediction evaluation record not found");
        return;
      }
      ctx.json(eval);
    } catch (Exception e) {
      logger.error("Error fetching prediction evaluation record", e);
      ctx.status(500).result("Error fetching prediction evaluation record: " + e.getMessage());
    }
  }
}
