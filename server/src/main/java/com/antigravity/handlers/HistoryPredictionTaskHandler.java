package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.context.RaceScope;
import com.antigravity.models.DriverStatistics;
import com.antigravity.models.EloSettings;
import com.antigravity.models.EloSyncBundle;
import com.antigravity.models.EloSyncConfig;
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
import com.antigravity.service.DriverRatingsAudit;
import com.antigravity.service.DriverRatingsAudit.PreviewEntrantRequest;
import com.antigravity.service.DriverRatingsAudit.RaceScopeSummary;
import com.antigravity.service.DriverRatingsAudit.SeasonScopeSummary;
import com.antigravity.service.DriverRatingsLive;
import com.antigravity.service.EloSyncService;
import com.antigravity.service.RacePredictionService;
import com.antigravity.util.CsvExporter;
import com.antigravity.util.RequestContextUtils;
import com.antigravity.util.SeasonPointsCalculator;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
  private final ConcurrentHashMap<String, FallbackSignature> recentFallbackComputations =
      new ConcurrentHashMap<>();
  private final DatabaseContext databaseContext;

  private static final class FallbackSignature {
    final long databaseGeneration;
    final Set<String> driverIds;
    final long maxStatsUpdatedAt;
    final long recordTimestamp;

    FallbackSignature(
        long databaseGeneration,
        Set<String> driverIds,
        long maxStatsUpdatedAt,
        long recordTimestamp) {
      this.databaseGeneration = databaseGeneration;
      this.driverIds = driverIds;
      this.maxStatsUpdatedAt = maxStatsUpdatedAt;
      this.recordTimestamp = recordTimestamp;
    }

    boolean matches(FallbackSignature other) {
      return other != null
          && this.databaseGeneration == other.databaseGeneration
          && this.maxStatsUpdatedAt == other.maxStatsUpdatedAt
          && this.recordTimestamp == other.recordTimestamp
          && this.driverIds.equals(other.driverIds);
    }
  }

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
    app.get("/api/history/drivers/ratings/explorer", this::getEloExplorer, Role.VIEWER);
    app.post(
        "/api/history/drivers/ratings/explorer/season", this::getSeasonEloExplorer, Role.VIEWER);
    app.get("/api/history/drivers/ratings/settings", this::getEloSettings, Role.VIEWER);
    app.put("/api/history/drivers/ratings/settings", this::updateEloSettings, Role.DIRECTOR);
    app.post("/api/history/drivers/ratings/reset", this::resetEloRatings, Role.DIRECTOR);
    app.post("/api/history/drivers/ratings/preview", this::previewEloMatchups, Role.VIEWER);
    app.get("/api/history/drivers/ratings/sync/status", this::getEloSyncStatus, Role.VIEWER);
    app.get("/api/history/drivers/ratings/sync/key", this::getEloSyncKey, Role.DIRECTOR);
    app.put("/api/history/drivers/ratings/sync/config", this::updateEloSyncConfig, Role.DIRECTOR);
    app.post("/api/history/drivers/ratings/sync/now", this::syncEloNow, Role.DIRECTOR);
    app.post("/api/history/drivers/ratings/sync/export", this::exportEloSyncBundle, Role.DIRECTOR);
    app.post("/api/history/drivers/ratings/sync/import", this::importEloSyncBundle, Role.DIRECTOR);
    app.post("/api/history/drivers/ratings/sync/relay", this::relayEloSyncBundle, Role.DIRECTOR);
    app.post(
        "/api/history/drivers/ratings/sync/decisions", this::answerEloSyncPerson, Role.DIRECTOR);
    app.get(
        "/api/history/drivers/ratings/sync/drivers/{driverId}", this::getDriverClubId, Role.VIEWER);
    app.post(
        "/api/history/drivers/ratings/sync/drivers/{driverId}/link",
        this::linkDriverClubId,
        Role.DIRECTOR);
    app.get("/api/history/drivers/ratings/sync/people/{uid}", this::lookupClubPerson, Role.VIEWER);
    app.post(
        "/api/history/races/{raceId}/ranking-exclusion",
        this::updateRaceRankingExclusion,
        Role.DIRECTOR);
    app.get("/api/predictions/races/{id}", this::getRacePredictionRecord, Role.VIEWER);
    app.get("/api/predictions/evaluations/{id}", this::getPredictionEvaluationRecord, Role.VIEWER);
    app.post("/api/predictions/preview", this::previewPreRacePredictions, Role.VIEWER);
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

      com.antigravity.race.Race activeRace = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace();
      if (!scope.isDemo() && activeRace != null && activeRace.getRaceModel() != null) {
        if (raceId == null
            || raceId.isEmpty()
            || activeRace.getRaceModel().getEntityId().equals(raceId)) {
          scope = RaceScope.fromBoolean(activeRace.isDemoMode());
        }
      }

      DatabaseService dbService = DatabaseService.getInstance();
      DriverStatistics stats =
          dbService.getDriverStatistics(databaseContext, driverId, raceId, scope);

      if (stats == null) {
        ctx.status(404).result("Driver statistics not found");
        return;
      }
      if (activeRace != null) {
        synchronized (activeRace) {
          dbService.mergeLiveRaceStatistics(stats, driverId, raceId, activeRace);
        }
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
      boolean demo = resolveDemoParam(ctx);
      String ids = ctx.queryParam("ids");
      String seasonId = ctx.queryParam("seasonId");
      String raceId = ctx.queryParam("raceId");
      EloSettings saved = DatabaseService.getInstance().getEloSettings(databaseContext);
      String scope =
          seasonId != null && !seasonId.trim().isEmpty()
              ? "season"
              : (raceId != null && !raceId.trim().isEmpty() ? "race" : "overall");
      DriverRatings.Options options =
          parseRatingOptions(ctx, saved)
              .withDemo(demo)
              .withSeason(seasonId)
              .withRace(raceId)
              .withKind(ctx.queryParam("kind"))
              .withIds(ids == null ? null : Arrays.asList(ids.split(",")))
              .withAfterTimestamp(resolveResetTimestamp(ctx, saved, scope, demo, raceId, seasonId))
              .withHistory("true".equalsIgnoreCase(ctx.queryParam("history")));
      applyActiveMonths(ctx, options);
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

      EloSettings saved = DatabaseService.getInstance().getEloSettings(databaseContext);
      DriverRatings.Options options =
          parseRatingOptions(ctx, saved)
              .withAfterTimestamp(
                  resolveResetTimestamp(ctx, saved, "season", false, null, season.getEntityId()));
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

  /** Full ELO Explorer payload for Overall, Per-Race, or saved Season scopes (#1252). */
  public void getEloExplorer(Context ctx) {
    try {
      String scope = normalizeExplorerScope(ctx.queryParam("scope"));
      boolean demo = resolveDemoParam(ctx);
      String raceId = ctx.queryParam("raceId");
      String seasonId = ctx.queryParam("seasonId");

      EloSettings saved = DatabaseService.getInstance().getEloSettings(databaseContext);
      DriverRatings.Options options = parseRatingOptions(ctx, saved);
      String ids = ctx.queryParam("ids");
      options
          .withDemo(demo)
          .withKind(ctx.queryParam("kind"))
          .withIds(ids == null ? null : Arrays.asList(ids.split(",")));
      applyActiveMonths(ctx, options);

      List<RaceHistoryRecord> realHistory = loadRaceHistoryWithDemoFlag(false);
      List<RaceHistoryRecord> demoHistory = loadRaceHistoryWithDemoFlag(true);
      List<RaceHistoryRecord> combined = new ArrayList<>(realHistory.size() + demoHistory.size());
      combined.addAll(realHistory);
      combined.addAll(demoHistory);
      Map<String, Boolean> excludedMap = excludedNow(combined);
      Set<String> existingRaceIds = excludedMap.keySet();
      options.withExcludedNow(excludedMap);

      List<RaceScopeSummary> raceSummaries =
          DriverRatingsAudit.summarizeRaceScopes(
              realHistory, demoHistory, excludedMap, saved, demo);
      List<Season> seasons = DatabaseService.getInstance().getSeasons(databaseContext);
      List<SeasonScopeSummary> seasonSummaries =
          DriverRatingsAudit.summarizeSeasonScopes(seasons, saved, realHistory, demoHistory);
      EloSettings activeSettings = echoEffectiveSettings(saved, options);

      if ("season".equals(scope)) {
        Season targetSeason =
            DriverRatingsAudit.findTargetSeason(seasons, seasonId, realHistory, demoHistory);
        String targetSeasonId = targetSeason != null ? targetSeason.getEntityId() : seasonId;
        options.withAfterTimestamp(
            resolveResetTimestamp(ctx, saved, "season", demo, null, targetSeasonId));
        ctx.json(
            DriverRatingsAudit.computeSeasonExplorer(
                targetSeason,
                realHistory,
                demoHistory,
                options,
                activeSettings,
                existingRaceIds,
                raceSummaries,
                seasonSummaries));
        return;
      }

      if ("race".equals(scope)) {
        String targetRaceId = findTargetRaceId(raceSummaries, raceId, demo);
        options
            .withRace(targetRaceId)
            .withAfterTimestamp(
                resolveResetTimestamp(ctx, saved, "race", demo, targetRaceId, null));
        ctx.json(
            DriverRatingsAudit.computeExplorer(
                "race",
                demo ? demoHistory : realHistory,
                options,
                activeSettings,
                existingRaceIds,
                raceSummaries,
                seasonSummaries));
        return;
      }

      options.withAfterTimestamp(resolveResetTimestamp(ctx, saved, "overall", demo, null, null));
      ctx.json(
          DriverRatingsAudit.computeExplorer(
              "overall",
              demo ? demoHistory : realHistory,
              options,
              activeSettings,
              existingRaceIds,
              raceSummaries,
              seasonSummaries));
    } catch (NumberFormatException e) {
      ctx.status(400).result("Invalid number: " + e.getMessage());
    } catch (Exception e) {
      logger.error("Error computing ELO explorer", e);
      ctx.status(500).result("Error computing ELO explorer: " + e.getMessage());
    }
  }

  /** Full ELO Explorer payload for a posted or unsaved Season draft (#1252). */
  public void getSeasonEloExplorer(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Season payload is required");
        return;
      }
      Season season = DatabaseHandlerUtils.bodyAsClassWithId(body, Season.class);
      boolean demo = resolveDemoParam(ctx);

      EloSettings saved = DatabaseService.getInstance().getEloSettings(databaseContext);
      DriverRatings.Options options =
          parseRatingOptions(ctx, saved)
              .withDemo(demo)
              .withKind(ctx.queryParam("kind"))
              .withAfterTimestamp(
                  resolveResetTimestamp(
                      ctx,
                      saved,
                      "season",
                      demo,
                      null,
                      season != null ? season.getEntityId() : null));
      applyActiveMonths(ctx, options);

      List<RaceHistoryRecord> realHistory = loadRaceHistoryWithDemoFlag(false);
      List<RaceHistoryRecord> demoHistory = loadRaceHistoryWithDemoFlag(true);
      List<RaceHistoryRecord> combined = new ArrayList<>(realHistory.size() + demoHistory.size());
      combined.addAll(realHistory);
      combined.addAll(demoHistory);
      Map<String, Boolean> excludedMap = excludedNow(combined);
      options.withExcludedNow(excludedMap);

      List<RaceScopeSummary> raceSummaries =
          DriverRatingsAudit.summarizeRaceScopes(
              realHistory, demoHistory, excludedMap, saved, demo);
      List<Season> seasons = DatabaseService.getInstance().getSeasons(databaseContext);
      List<SeasonScopeSummary> seasonSummaries =
          DriverRatingsAudit.summarizeSeasonScopes(seasons, saved, realHistory, demoHistory);
      EloSettings activeSettings = echoEffectiveSettings(saved, options);

      ctx.json(
          DriverRatingsAudit.computeSeasonExplorer(
              season,
              realHistory,
              demoHistory,
              options,
              activeSettings,
              excludedMap.keySet(),
              raceSummaries,
              seasonSummaries));
    } catch (NumberFormatException e) {
      ctx.status(400).result("Invalid number: " + e.getMessage());
    } catch (Exception e) {
      logger.error("Error computing season ELO explorer", e);
      ctx.status(500).result("Error computing season ELO explorer: " + e.getMessage());
    }
  }

  /** Returns the persisted ELO settings and reset epochs (#1252). */
  public void getEloSettings(Context ctx) {
    try {
      ctx.json(DatabaseService.getInstance().getEloSettings(databaseContext));
    } catch (Exception e) {
      logger.error("Error loading ELO settings", e);
      ctx.status(500).result("Error loading ELO settings: " + e.getMessage());
    }
  }

  /** Updates persisted ELO calculation defaults while preserving reset epochs (#1252). */
  public void updateEloSettings(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Settings payload is required");
        return;
      }
      EloSettings existing = DatabaseService.getInstance().getEloSettings(databaseContext);
      EloSettings incoming = DatabaseHandlerUtils.bodyAsClassWithId(body, EloSettings.class);
      EloSettings merged =
          existing.withRuleSettings(
              incoming.getKFactor(),
              incoming.getStartRating(),
              incoming.getProvisionalRaces(),
              incoming.getProvisionalMultiplier(),
              incoming.getTeamsMode(),
              incoming.getGroupsMode());
      ctx.json(DatabaseService.getInstance().saveEloSettings(databaseContext, merged));
    } catch (Exception e) {
      logger.error("Error saving ELO settings", e);
      ctx.status(500).result("Error saving ELO settings: " + e.getMessage());
    }
  }

  /** Non-destructively sets or clears an ELO reset epoch for a target scope (#1252). */
  public void resetEloRatings(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Reset payload is required");
        return;
      }
      JsonNode root = new ObjectMapper().readTree(body);
      String scope = root.path("scope").asText("overall").trim().toLowerCase();
      String action = root.path("action").asText("reset").trim().toLowerCase();
      boolean demo = root.path("demo").asBoolean(false);
      String raceId =
          root.has("race_id") ? root.path("race_id").asText("") : root.path("raceId").asText("");
      String seasonId =
          root.has("season_id")
              ? root.path("season_id").asText("")
              : root.path("seasonId").asText("");
      long customTs = root.path("timestamp").asLong(0L);
      long newEpoch =
          "clear".equals(action) || "restore".equals(action)
              ? 0L
              : (customTs > 0L ? customTs : System.currentTimeMillis());

      EloSettings current = DatabaseService.getInstance().getEloSettings(databaseContext);
      long overall = current.getOverallResetAt();
      long demoReset = current.getDemoResetAt();
      Map<String, Long> raceResets = current.getRaceResetAt();
      Map<String, Long> seasonResets = current.getSeasonResetAt();

      if ("all".equals(scope)) {
        overall = newEpoch;
        demoReset = newEpoch;
        if (newEpoch == 0L) {
          raceResets.clear();
          seasonResets.clear();
        }
      } else if ("demo".equals(scope)) {
        demoReset = newEpoch;
      } else if ("race".equals(scope)) {
        if (raceId == null || raceId.trim().isEmpty()) {
          ctx.status(400).result("race_id is required for race reset");
          return;
        }
        String key = EloSettings.raceResetKey(raceId.trim(), demo);
        if (newEpoch == 0L) {
          raceResets.remove(key);
          if (demo) raceResets.remove(raceId.trim());
        } else {
          raceResets.put(key, newEpoch);
        }
      } else if ("season".equals(scope)) {
        if (seasonId == null || seasonId.trim().isEmpty()) {
          ctx.status(400).result("season_id is required for season reset");
          return;
        }
        if (newEpoch == 0L) {
          seasonResets.remove(seasonId.trim());
        } else {
          seasonResets.put(seasonId.trim(), newEpoch);
        }
      } else {
        if (demo) demoReset = newEpoch;
        else overall = newEpoch;
      }

      EloSettings updated =
          current.withResetTimestamps(overall, demoReset, raceResets, seasonResets);
      ctx.json(DatabaseService.getInstance().saveEloSettings(databaseContext, updated));
    } catch (Exception e) {
      logger.error("Error resetting ELO ratings", e);
      ctx.status(500).result("Error resetting ELO ratings: " + e.getMessage());
    }
  }

  /** Simulates What-If expected scores and win/loss ELO stakes for any lineup (#1252). */
  public void previewEloMatchups(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Preview payload is required");
        return;
      }
      ObjectMapper mapper = new ObjectMapper();
      JsonNode root = mapper.readTree(body);
      String scope = normalizeExplorerScope(root.path("scope").asText("overall"));
      boolean demo = root.path("demo").asBoolean(false);
      String raceId =
          root.has("race_id")
              ? root.path("race_id").asText(null)
              : root.path("raceId").asText(null);
      String seasonId =
          root.has("season_id")
              ? root.path("season_id").asText(null)
              : root.path("seasonId").asText(null);

      List<PreviewEntrantRequest> entrants = new ArrayList<>();
      if (root.has("entrants") && root.get("entrants").isArray()) {
        for (JsonNode n : root.get("entrants")) {
          entrants.add(mapper.treeToValue(n, PreviewEntrantRequest.class));
        }
      }

      EloSettings saved = DatabaseService.getInstance().getEloSettings(databaseContext);
      DriverRatings.Options options = parseRatingOptions(ctx, saved);
      if (root.has("k_factor") && root.get("k_factor").isNumber()) {
        options.withKFactor(root.get("k_factor").asDouble());
      }
      if (root.has("start_rating") && root.get("start_rating").isNumber()) {
        options.withStartRating(root.get("start_rating").asDouble());
      }
      if (root.has("provisional_races") || root.has("provisional_multiplier")) {
        int pr = root.path("provisional_races").asInt(options.getProvisionalRaces());
        double pm =
            root.path("provisional_multiplier").asDouble(options.getProvisionalMultiplier());
        options.withProvisional(pr, pm);
      }
      options.withDemo(demo);

      List<RaceHistoryRecord> realHistory = loadRaceHistoryWithDemoFlag(false);
      List<RaceHistoryRecord> demoHistory = loadRaceHistoryWithDemoFlag(true);
      List<RaceHistoryRecord> combined = new ArrayList<>(realHistory.size() + demoHistory.size());
      combined.addAll(realHistory);
      combined.addAll(demoHistory);
      options.withExcludedNow(excludedNow(combined));

      List<DriverRatings.Rating> baseline;
      if ("season".equals(scope) && seasonId != null && !seasonId.trim().isEmpty()) {
        Season s = DatabaseService.getInstance().getSeason(databaseContext, seasonId);
        options.withAfterTimestamp(saved.effectiveSeasonResetAt(seasonId));
        baseline = DriverRatings.computeForSeason(s, realHistory, demoHistory, options);
      } else if ("race".equals(scope) && raceId != null && !raceId.trim().isEmpty()) {
        options.withRace(raceId).withAfterTimestamp(saved.effectiveRaceResetAt(raceId, demo));
        baseline = DriverRatings.compute(demo ? demoHistory : realHistory, options);
      } else {
        options.withAfterTimestamp(demo ? saved.getDemoResetAt() : saved.getOverallResetAt());
        baseline = DriverRatings.compute(demo ? demoHistory : realHistory, options);
      }

      ctx.json(DriverRatingsAudit.previewMatchups(entrants, baseline, options));
    } catch (Exception e) {
      logger.error("Error computing matchup preview", e);
      ctx.status(500).result("Error computing matchup preview: " + e.getMessage());
    }
  }

  /** Toggles "Exclude from driver rankings" on a saved Race entity (#1252). */
  public void updateRaceRankingExclusion(Context ctx) {
    try {
      String raceId = ctx.pathParam("raceId");
      com.antigravity.models.Race race = // fqn-collision
          DatabaseService.getInstance().getRace(databaseContext, raceId);
      if (race == null) {
        ctx.status(404).result("Race not found");
        return;
      }
      JsonNode root =
          ctx.body() != null && !ctx.body().trim().isEmpty()
              ? new ObjectMapper().readTree(ctx.body())
              : null;
      boolean exclude =
          root != null && root.has("exclude")
              ? root.get("exclude").asBoolean()
              : !race.isExcludeFromRankings();
      com.antigravity.models.Race updated = // fqn-collision
          new com.antigravity.models.Race.Builder() // fqn-collision
              .from(race)
              .withExcludeFromRankings(exclude)
              .build();
      DatabaseService.getInstance().saveRace(databaseContext, updated);
      Map<String, Object> result = new HashMap<>();
      result.put("race_id", raceId);
      result.put("excluded", exclude);
      ctx.json(result);
    } catch (Exception e) {
      logger.error("Error updating race ranking exclusion", e);
      ctx.status(500).result("Error updating race ranking exclusion: " + e.getMessage());
    }
  }

  /** Returns the current Club ELO sync status, pending count, and any driver conflicts. */
  public void getEloSyncStatus(Context ctx) {
    try {
      ctx.json(EloSyncService.getInstance().getSyncStatus(databaseContext));
    } catch (Exception e) {
      logger.error("Error loading ELO sync status", e);
      ctx.status(500).result("Error loading ELO sync status: " + e.getMessage());
    }
  }

  /** Returns the saved Club / Track access key to authenticated Directors. */
  public void getEloSyncKey(Context ctx) {
    try {
      EloSyncConfig cfg = EloSyncService.getInstance().getSyncConfig(databaseContext);
      ctx.json(Collections.singletonMap("track_key", cfg.getTrackKey()));
    } catch (Exception e) {
      logger.error("Error loading ELO sync key", e);
      ctx.status(500).result("Error loading ELO sync key: " + e.getMessage());
    }
  }

  /** Saves opt-in Club ELO sync configuration (keeping existing track_key when omitted). */
  public void updateEloSyncConfig(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Sync config payload is required");
        return;
      }
      JsonNode root = new ObjectMapper().readTree(body);
      EloSyncService syncSvc = EloSyncService.getInstance();
      EloSyncConfig current = syncSvc.getSyncConfig(databaseContext);
      boolean enabled = root.path("enabled").asBoolean(current.isEnabled());
      boolean cloudEnabled =
          root.has("cloud_enabled")
              ? root.path("cloud_enabled").asBoolean(current.isCloudEnabled())
              : root.path("cloudEnabled").asBoolean(current.isCloudEnabled());
      String hubUrl = readStringField(root, current.getHubUrl(), "hub_url", "hubUrl");
      String clubId = readStringField(root, "", "club_id", "clubId");
      String clubName = readStringField(root, current.getClubName(), "club_name", "clubName");
      if (clubName.isEmpty() && !clubId.isEmpty() && !"default-club".equals(clubId)) {
        clubName = clubId;
      }
      String trackId = readStringField(root, current.getTrackId(), "track_id", "trackId");
      String location =
          readStringField(
              root,
              current.getLocation(),
              "location",
              "club_location",
              "clubLocation",
              "track_name",
              "trackName");
      String trackKey = readStringField(root, "", "track_key", "trackKey");
      boolean autoSync =
          root.has("auto_sync")
              ? root.path("auto_sync").asBoolean(current.isAutoSync())
              : root.path("autoSync").asBoolean(current.isAutoSync());
      // Sharing every lap time is opt-in (#1328); a missing field keeps the current choice.
      if (root.has("send_lap_times")) {
        syncSvc.setSendLapTimes(databaseContext, root.path("send_lap_times").asBoolean(false));
      }

      ctx.json(
          syncSvc.updateConfig(
              databaseContext,
              enabled,
              cloudEnabled,
              hubUrl,
              clubId,
              clubName,
              trackId,
              location,
              trackKey,
              autoSync));
    } catch (IllegalArgumentException | IllegalStateException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error updating ELO sync config", e);
      ctx.status(502).result("Error updating ELO sync config: " + e.getMessage());
    }
  }

  private static String readStringField(JsonNode root, String fallback, String... keys) {
    for (String key : keys) {
      if (root.has(key) && !root.path(key).isNull()) {
        return root.path(key).asText("");
      }
    }
    return fallback != null ? fallback : "";
  }

  /** Pushes queued outbox races and pulls the latest snapshot from the Club Hub. */
  /**
   * Answers "Same person?" for two drivers (#1328): {@code {"uid_a", "uid_b", "same"}}. Returns the
   * new sync status, with the questions and links as they are now.
   */
  /** A driver's Club Sync id and its links, for the Driver Editor (#1328). */
  public void getDriverClubId(Context ctx) {
    try {
      EloSyncService.DriverClubId view =
          EloSyncService.getInstance().driverClubId(databaseContext, ctx.pathParam("driverId"));
      if (view == null) {
        ctx.status(404).result("Unknown driver");
      } else {
        ctx.json(view);
      }
    } catch (Exception e) {
      logger.error("Error reading a driver's Club Sync id", e);
      ctx.status(500).result("Error reading the Club Sync id: " + e.getMessage());
    }
  }

  /** What the club knows about a pasted driver id, before linking it (#1328). */
  public void lookupClubPerson(Context ctx) {
    try {
      EloSyncService.ClubPerson person =
          EloSyncService.getInstance().lookupPerson(databaseContext, ctx.pathParam("uid"));
      if (person == null) {
        ctx.status(404).result("No driver with that id in this club's races yet");
      } else {
        ctx.json(person);
      }
    } catch (Exception e) {
      logger.error("Error looking up a Club Sync id", e);
      ctx.status(500).result("Error looking up the id: " + e.getMessage());
    }
  }

  /** Links a driver of this PC to a driver id from another PC (#1328). */
  public void linkDriverClubId(Context ctx) {
    try {
      JsonNode root = new ObjectMapper().readTree(ctx.body());
      ctx.json(
          EloSyncService.getInstance()
              .linkDriver(databaseContext, ctx.pathParam("driverId"), root.path("uid").asText("")));
    } catch (IllegalArgumentException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error linking a driver", e);
      ctx.status(500).result("Error linking the driver: " + e.getMessage());
    }
  }

  public void answerEloSyncPerson(Context ctx) {
    try {
      JsonNode root = new ObjectMapper().readTree(ctx.body());
      EloSyncService svc = EloSyncService.getInstance();
      svc.answer(
          databaseContext,
          root.path("uid_a").asText(""),
          root.path("uid_b").asText(""),
          root.path("same").asBoolean(false));
      ctx.json(svc.getSyncStatus(databaseContext));
    } catch (IllegalArgumentException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error saving a same-person answer", e);
      ctx.status(500).result("Error saving the answer: " + e.getMessage());
    }
  }

  public void syncEloNow(Context ctx) {
    try {
      JsonNode root =
          ctx.body() != null && !ctx.body().trim().isEmpty()
              ? new ObjectMapper().readTree(ctx.body())
              : null;
      boolean pushAll = root != null && root.path("push_all").asBoolean(false);
      ctx.json(EloSyncService.getInstance().syncWithCloud(databaseContext, pushAll));
    } catch (IllegalStateException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error syncing ELO with cloud hub", e);
      ctx.status(500).result("Error syncing ELO with cloud hub: " + e.getMessage());
    }
  }

  /** Exports an offline USB `.rcelo.json` sync bundle of local ranked races. */
  public void exportEloSyncBundle(Context ctx) {
    try {
      JsonNode root =
          ctx.body() != null && !ctx.body().trim().isEmpty()
              ? new ObjectMapper().readTree(ctx.body())
              : null;
      boolean exportAll = root != null && root.path("export_all").asBoolean(false);
      boolean markExported = root == null || root.path("mark_exported").asBoolean(true);
      ctx.json(
          EloSyncService.getInstance().buildExportBundle(databaseContext, exportAll, markExported));
    } catch (Exception e) {
      logger.error("Error exporting ELO sync bundle", e);
      ctx.status(500).result("Error exporting ELO sync bundle: " + e.getMessage());
    }
  }

  /** Imports an offline USB `.rcelo.json` sync bundle into this PC's synced ELO cache. */
  public void importEloSyncBundle(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Bundle payload is required");
        return;
      }
      EloSyncBundle bundle = DatabaseHandlerUtils.bodyAsClassWithId(body, EloSyncBundle.class);
      ctx.json(EloSyncService.getInstance().importBundle(databaseContext, bundle));
    } catch (Exception e) {
      logger.error("Error importing ELO sync bundle", e);
      ctx.status(500).result("Error importing ELO sync bundle: " + e.getMessage());
    }
  }

  /**
   * Relays an offline PC's USB `.rcelo.json` bundle to the Cloud Hub and returns refreshed pack.
   */
  public void relayEloSyncBundle(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Bundle payload is required");
        return;
      }
      EloSyncBundle bundle = DatabaseHandlerUtils.bodyAsClassWithId(body, EloSyncBundle.class);
      ctx.json(EloSyncService.getInstance().relayOfflineBundleToCloud(databaseContext, bundle));
    } catch (IllegalStateException | IllegalArgumentException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error relaying ELO sync bundle", e);
      ctx.status(500).result("Error relaying ELO sync bundle: " + e.getMessage());
    }
  }

  private DriverRatings.Options parseRatingOptions(Context ctx, EloSettings saved) {
    DriverRatings.Options options = saved != null ? saved.toOptions() : new DriverRatings.Options();
    String teams = ctx.queryParam("teams");
    if (teams != null && !teams.trim().isEmpty()) {
      options.withTeams(teams);
    }
    String groups = ctx.queryParam("groups");
    if (groups != null && !groups.trim().isEmpty()) {
      options.withGroups(groups);
    }
    Double k = doubleParam(ctx, "kFactor");
    if (k != null) options.withKFactor(k);
    Double start = doubleParam(ctx, "startRating");
    if (start != null) options.withStartRating(start);
    Double provisional = doubleParam(ctx, "provisionalRaces");
    Double multiplier = doubleParam(ctx, "provisionalMultiplier");
    if (provisional != null || multiplier != null) {
      options.withProvisional(
          provisional != null ? provisional.intValue() : options.getProvisionalRaces(),
          multiplier != null ? multiplier : options.getProvisionalMultiplier());
    }
    return options;
  }

  private boolean resolveDemoParam(Context ctx) {
    String demoQuery = ctx.queryParam("demo");
    if (demoQuery != null && !demoQuery.trim().isEmpty()) {
      return "true".equalsIgnoreCase(demoQuery.trim());
    }
    return RequestContextUtils.getRaceScope(ctx) == RaceScope.DEMO;
  }

  private static String normalizeExplorerScope(String scope) {
    if ("race".equalsIgnoreCase(scope)) return "race";
    if ("season".equalsIgnoreCase(scope)) return "season";
    return "overall";
  }

  private static void applyActiveMonths(Context ctx, DriverRatings.Options options) {
    Double months = doubleParam(ctx, "activeMonths");
    if (months != null && months > 0) {
      long monthMillis = 30L * 24 * 60 * 60 * 1000;
      options.withActiveSince(System.currentTimeMillis() - (long) (months * monthMillis));
    }
  }

  private static long resolveResetTimestamp(
      Context ctx,
      EloSettings settings,
      String scope,
      boolean demo,
      String raceId,
      String seasonId) {
    if ("true".equalsIgnoreCase(ctx.queryParam("ignoreReset"))) {
      return 0L;
    }
    Double override = doubleParam(ctx, "afterTimestamp");
    if (override != null && override >= 0) {
      return override.longValue();
    }
    if (settings == null) {
      return 0L;
    }
    if ("season".equals(scope)) {
      return settings.effectiveSeasonResetAt(seasonId);
    }
    if ("race".equals(scope)) {
      return settings.effectiveRaceResetAt(raceId, demo);
    }
    return demo ? settings.getDemoResetAt() : settings.getOverallResetAt();
  }

  private static String findTargetRaceId(
      List<RaceScopeSummary> races, String raceId, boolean demo) {
    if (raceId != null && !raceId.trim().isEmpty()) {
      return raceId.trim();
    }
    if (races == null || races.isEmpty()) return null;
    for (RaceScopeSummary r : races) {
      if ((demo ? r.getDemoCount() : r.getRealCount()) > 0) {
        return r.getRaceId();
      }
    }
    return races.get(0).getRaceId();
  }

  private static EloSettings echoEffectiveSettings(
      EloSettings saved, DriverRatings.Options options) {
    EloSettings base = saved != null ? saved : EloSettings.defaults();
    return base.withRuleSettings(
        options.getKFactor(),
        options.getStartRating(),
        options.getProvisionalRaces(),
        options.getProvisionalMultiplier(),
        options.getTeams(),
        options.getGroups());
  }

  private List<RaceHistoryRecord> loadRaceHistoryWithDemoFlag(boolean demo) {
    List<RaceHistoryRecord> history =
        DatabaseService.getInstance().getRaceHistory(databaseContext, demo);
    if (history == null) {
      history = Collections.emptyList();
    } else {
      for (RaceHistoryRecord rec : history) {
        if (rec != null) rec.setDemo(demo);
      }
    }
    if (!demo) {
      return EloSyncService.getInstance().mergeLocalAndSyncedHistory(databaseContext, history);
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
      // The caller says which ranking it wants (#1252): the rankings page asks for the demo
      // ranking during a demo race; Race Day Setup always asks for the real one. Without it, the
      // active race decides.
      String isDemoParam = ctx.queryParam("isDemo");
      boolean demo =
          isDemoParam != null && !isDemoParam.trim().isEmpty()
              ? "true".equalsIgnoreCase(isDemoParam.trim())
              : activeRace != null ? activeRace.isDemoMode() : resolveDemoParam(ctx);

      EloSettings saved = DatabaseService.getInstance().getEloSettings(databaseContext);
      String raceId = ctx.queryParam("raceId");
      String scope = raceId != null && !raceId.trim().isEmpty() ? "race" : "overall";
      DriverRatings.Options options =
          parseRatingOptions(ctx, saved)
              .withDemo(demo)
              .withRace(raceId)
              .withAfterTimestamp(resolveResetTimestamp(ctx, saved, scope, demo, raceId, null));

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

  public boolean hasMatchingParticipants(
      RacePredictionRecord record, com.antigravity.race.Race activeRace) { // fqn-collision
    if (activeRace == null || activeRace.getDrivers() == null) {
      return true;
    }
    if (record == null || record.getPreRace() == null) {
      return false;
    }
    if (activeRace.getRaceModel() != null
        && activeRace.getRaceModel().getEntityId() != null
        && record.getRaceId() != null
        && !record.getRaceId().equals(activeRace.getRaceModel().getEntityId())) {
      return true;
    }

    Set<String> activeDriverIds =
        RacePredictionService.collectParticipantIds(activeRace.getDrivers());
    if (activeDriverIds.isEmpty()) {
      return true;
    }
    Set<String> standingDriverIds =
        RacePredictionService.collectSnapshotParticipantIds(record.getPreRace());

    if (!standingDriverIds.equals(activeDriverIds)) {
      logger.debug(
          "PREDICTION: Participant mismatch between active race and pre_race (active: {}, prediction: {})",
          activeDriverIds.size(),
          standingDriverIds.size());
      return false;
    }

    List<RacePredictionRecord.PredictionSnapshot> snapshots = record.getRealtimeSnapshots();
    if (snapshots != null && !snapshots.isEmpty()) {
      RacePredictionRecord.PredictionSnapshot latest = snapshots.get(snapshots.size() - 1);
      Set<String> latestIds = RacePredictionService.collectSnapshotParticipantIds(latest);
      if (!latestIds.equals(activeDriverIds)) {
        logger.debug(
            "PREDICTION: Participant mismatch between active race and latest snapshot (active: {}, snapshot: {})",
            activeDriverIds.size(),
            latestIds.size());
        return false;
      }
    }

    return true;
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
    if (!hasMatchingParticipants(record, activeRace)) {
      return true;
    }
    if (activeRace != null && activeRace.getState() != null) {
      Object state = activeRace.getState();
      if (state instanceof com.antigravity.race.states.Starting // fqn-collision
          || state instanceof com.antigravity.race.states.Racing // fqn-collision
          || state instanceof com.antigravity.race.states.Paused // fqn-collision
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
        RacePredictionService.getInstance()
            .hydrateDisplayNames(dbContext, record, activeRace, scope.isDemo());
        boolean isStale = isStalePredictionRecord(dbContext, record, activeRace, scope.isDemo());
        if (isStale && activeRace != null && activeRace.getRaceModel() != null) {
          String activeRaceId = activeRace.getRaceModel().getEntityId();
          if (activeRaceId != null && activeRaceId.equals(targetRaceId)) {
            if (!hasMatchingParticipants(record, activeRace)) {
              logger.info(
                  "Race prediction for raceId={} has mismatched participants; recomputing synchronously",
                  targetRaceId);
              record = getOrComputePrediction(dbContext, activeRace, activeRaceId, scope);
              if (record != null) {
                ctx.json(record);
                return;
              }
            }
            String computationKey = activeRaceId + ":" + scope.isDemo();
            FallbackSignature recentFallback = recentFallbackComputations.get(computationKey);
            if (recentFallback != null
                && recentFallback.matches(
                    buildFallbackSignature(
                        dbContext, activeRace, scope.isDemo(), record.getTimestamp()))) {
              logger.debug(
                  "Skipping redundant background prediction recalculation for fallback record raceId={}",
                  targetRaceId);
            } else {
              logger.info(
                  "Race prediction for raceId={} is stale; returning cached record immediately and scheduling background update",
                  targetRaceId);
              scheduleBackgroundPrediction(dbContext, activeRace, activeRaceId, scope);
            }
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
      RacePredictionService.getInstance()
          .hydrateDisplayNames(dbContext, record, activeRace, scope.isDemo());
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

    boolean forcePreRaceRecalc =
        activeRace.getState() == null
            || activeRace.getState()
                instanceof com.antigravity.race.states.NotStarted; // fqn-collision
    RacePredictionService.getInstance()
        .generateAndSavePreRacePrediction(
            dbContext,
            activeRaceId,
            activeRace.getRaceModel(),
            participants,
            heats,
            scope.isDemo(),
            forcePreRaceRecalc);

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

    RacePredictionRecord savedRecord =
        DatabaseService.getInstance()
            .getRacePredictionRecord(dbContext, activeRaceId, scope.isDemo());
    String computationKey = activeRaceId + ":" + scope.isDemo();
    if (isFallbackPrediction(savedRecord)) {
      recentFallbackComputations.put(
          computationKey,
          buildFallbackSignature(
              dbContext, activeRace, scope.isDemo(), savedRecord.getTimestamp()));
    } else {
      recentFallbackComputations.remove(computationKey);
    }
    return savedRecord;
  }

  private static boolean isFallbackPrediction(RacePredictionRecord record) {
    if (record == null
        || record.getPreRace() == null
        || record.getPreRace().getProjectedStandings() == null) {
      return false;
    }
    for (RacePredictionRecord.DriverProjection dp : record.getPreRace().getProjectedStandings()) {
      if (dp != null && (dp.getTotalSimulations() <= 0 || dp.getProjectedRank() == -1)) {
        return true;
      }
    }
    return false;
  }

  private static FallbackSignature buildFallbackSignature(
      DatabaseContext context,
      com.antigravity.race.Race activeRace, // fqn-collision
      boolean isDemo,
      long recordTimestamp) {
    long dbGen = context != null ? context.getDatabaseGeneration() : 0L;
    Set<String> driverIds = new HashSet<>();
    long maxStatsUpdatedAt = 0L;
    if (activeRace != null && activeRace.getDrivers() != null) {
      String trackId =
          activeRace.getRaceModel() != null ? activeRace.getRaceModel().getTrackEntityId() : null;
      List<RaceParticipant> activeDrivers = new ArrayList<>(activeRace.getDrivers());
      for (RaceParticipant rp : activeDrivers) {
        if (rp != null && !PredictionEngine.isParticipantEmpty(rp)) {
          String driverId = PredictionEngine.getParticipantId(rp);
          if (driverId != null && !driverId.isEmpty() && !"EMPTY_LANE".equals(driverId)) {
            driverIds.add(driverId);
            if (context != null && trackId != null && !trackId.isEmpty()) {
              com.antigravity.models.DriverTrackStats dts = // fqn-collision
                  DatabaseService.getInstance()
                      .getDriverTrackStats(context, driverId, trackId, isDemo);
              if (dts != null && dts.getLastUpdated() > maxStatsUpdatedAt) {
                maxStatsUpdatedAt = dts.getLastUpdated();
              }
            }
          }
        }
      }
    }
    return new FallbackSignature(dbGen, driverIds, maxStatsUpdatedAt, recordTimestamp);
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

  /**
   * Computes a transient pre-race prediction snapshot for a race and lineup from Raceday Setup
   * without starting a race or persisting a prediction record.
   */
  public void previewPreRacePredictions(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Preview payload is required");
        return;
      }
      JsonNode root = new ObjectMapper().readTree(body);
      String raceId = root.path("raceId").asText(root.path("race_id").asText("")).trim();
      String eventId = root.path("eventId").asText(root.path("event_id").asText("")).trim();
      boolean isDemo = root.path("isDemo").asBoolean(root.path("is_demo").asBoolean(false));
      List<String> driverIds = RacePredictionService.extractPreviewDriverIds(root);

      DatabaseContext reqCtx = (DatabaseContext) ctx.attribute(DatabaseContext.class.getName());
      DatabaseContext dbContext = reqCtx != null ? reqCtx : databaseContext;
      DatabaseService dbService = DatabaseService.getInstance();

      if (raceId.isEmpty() && !eventId.isEmpty()) {
        com.antigravity.models.Event event = // fqn-collision
            dbService.getEvent(dbContext, eventId);
        if (event != null && event.getRaces() != null && !event.getRaces().isEmpty()) {
          raceId = event.getRaces().get(0).getRaceId();
        }
      }
      if (raceId.isEmpty()) {
        ctx.status(400).result("raceId is required");
        return;
      }
      if (driverIds.isEmpty()) {
        ctx.json(
            new RacePredictionRecord.PredictionSnapshot(
                0, 0, new HashMap<>(), new HashMap<>(), new ArrayList<>(), new ArrayList<>()));
        return;
      }

      com.antigravity.models.Race raceModel = dbService.getRace(dbContext, raceId); // fqn-collision
      if (raceModel == null) {
        ctx.status(404).result("Race not found: " + raceId);
        return;
      }
      com.antigravity.models.Track track = // fqn-collision
          dbService.getTrack(dbContext, raceModel.getTrackEntityId());
      if (track == null) {
        ctx.status(404).result("Track not found for race: " + raceId);
        return;
      }

      ctx.json(
          RacePredictionService.getInstance()
              .previewForLineup(dbContext, raceModel, track, driverIds, isDemo));
    } catch (IllegalArgumentException e) {
      ctx.status(400).result(e.getMessage() != null ? e.getMessage() : "Invalid race setup");
    } catch (Exception e) {
      logger.error("Error previewing pre-race predictions", e);
      ctx.status(500).result("Error previewing pre-race predictions: " + e.getMessage());
    }
  }
}
