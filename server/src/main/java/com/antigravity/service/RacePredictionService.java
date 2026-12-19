package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.handlers.RaceControlHandler;
import com.antigravity.models.Driver;
import com.antigravity.models.DriverTrackStats;
import com.antigravity.models.PredictionEvaluationRecord;
import com.antigravity.models.Race;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.RacePredictionRecord;
import com.antigravity.models.RacePredictionRecord.PredictionSnapshot;
import com.antigravity.models.Track;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.prediction.PredictionEngine;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class RacePredictionService {

  private static final RacePredictionService instance = new RacePredictionService();
  private final PredictionEngine engine;

  public static RacePredictionService getInstance() {
    return instance;
  }

  public RacePredictionService() {
    this.engine = new PredictionEngine();
  }

  public RacePredictionService(PredictionEngine engine) {
    this.engine = engine;
  }

  public static class PreviewPredictionResult {
    @JsonProperty("snapshot")
    private final PredictionSnapshot snapshot;

    @JsonProperty("is_demo")
    private final boolean demo;

    @JsonProperty("has_real_data")
    private final boolean hasRealData;

    @JsonProperty("has_demo_data")
    private final boolean hasDemoData;

    public PreviewPredictionResult(
        PredictionSnapshot snapshot, boolean demo, boolean hasRealData, boolean hasDemoData) {
      this.snapshot = snapshot;
      this.demo = demo;
      this.hasRealData = hasRealData;
      this.hasDemoData = hasDemoData;
    }

    public static PreviewPredictionResult empty(boolean isDemo) {
      PredictionSnapshot empty =
          new PredictionSnapshot(
              0, 0, new HashMap<>(), new HashMap<>(), new ArrayList<>(), new ArrayList<>());
      return new PreviewPredictionResult(empty, isDemo, false, false);
    }

    public PredictionSnapshot getSnapshot() {
      return snapshot;
    }

    public boolean isDemo() {
      return demo;
    }

    public boolean isHasRealData() {
      return hasRealData;
    }

    public boolean isHasDemoData() {
      return hasDemoData;
    }
  }

  /**
   * Computes a transient pre-race prediction snapshot for a setup lineup without persisting to DB.
   */
  public PredictionSnapshot previewForLineup(
      DatabaseContext context,
      Race raceModel,
      Track track,
      List<String> driverIds,
      boolean isDemo) {
    PreviewPredictionResult result =
        previewForLineupWithScope(context, raceModel, track, driverIds, isDemo ? "demo" : "real");
    return result.getSnapshot();
  }

  /** Computes a transient pre-race prediction preview supporting "auto", "real", or "demo" mode. */
  public PreviewPredictionResult previewForLineupWithScope(
      DatabaseContext context, Race raceModel, Track track, List<String> driverIds, String mode) {
    String normalizedMode = mode != null ? mode.trim().toLowerCase() : "auto";
    if (raceModel == null || track == null || driverIds == null || driverIds.isEmpty()) {
      return PreviewPredictionResult.empty("demo".equals(normalizedMode));
    }
    List<RaceParticipant> participants = RaceControlHandler.resolveParticipants(context, driverIds);
    if (participants.isEmpty()) {
      return PreviewPredictionResult.empty("demo".equals(normalizedMode));
    }
    String trackId = raceModel.getTrackEntityId() != null ? raceModel.getTrackEntityId() : "";
    Map<String, DriverTrackStats> realStats =
        loadDriverStatsMap(context, trackId, participants, false);
    Map<String, DriverTrackStats> demoStats =
        loadDriverStatsMap(context, trackId, participants, true);
    boolean hasRealData = hasAnyUsablePace(realStats);
    boolean hasDemoData = hasAnyUsablePace(demoStats);
    boolean useDemo =
        "demo".equals(normalizedMode)
            ? true
            : ("real".equals(normalizedMode) ? false : (!hasRealData && hasDemoData));
    Map<String, DriverTrackStats> chosenStats = useDemo ? demoStats : realStats;
    PredictionSnapshot snap =
        computeTransientSnapshot(context, raceModel, track, participants, chosenStats);
    return new PreviewPredictionResult(snap, useDemo, hasRealData, hasDemoData);
  }

  public static String extractPreviewMode(JsonNode root) {
    if (root == null) {
      return "auto";
    }
    String mode = root.path("mode").asText("").trim();
    if (!mode.isEmpty()) {
      return mode;
    }
    if (root.has("isDemo") || root.has("is_demo")) {
      boolean explicitDemo = root.path("isDemo").asBoolean(root.path("is_demo").asBoolean(false));
      return explicitDemo ? "demo" : "real";
    }
    return "auto";
  }

  public static List<String> extractPreviewDriverIds(JsonNode root) {
    List<String> driverIds = new ArrayList<>();
    if (root == null) {
      return driverIds;
    }
    JsonNode idsNode = root.has("driverIds") ? root.get("driverIds") : root.get("driver_ids");
    if (idsNode != null && idsNode.isArray()) {
      for (JsonNode idNode : idsNode) {
        String id = idNode.asText("").trim();
        if (!id.isEmpty()) {
          driverIds.add(id);
        }
      }
    }
    return driverIds;
  }

  private PredictionSnapshot computeTransientSnapshot(
      DatabaseContext context,
      Race raceModel,
      Track track,
      List<RaceParticipant> participants,
      Map<String, DriverTrackStats> statsMap) {
    PredictionSnapshot empty =
        new PredictionSnapshot(
            0, 0, new HashMap<>(), new HashMap<>(), new ArrayList<>(), new ArrayList<>());
    com.antigravity.race.Race tempRace = null; // fqn-collision
    try {
      tempRace =
          new com.antigravity.race.Race.Builder() // fqn-collision
              .model(raceModel)
              .drivers(participants)
              .track(track)
              .databaseContext(context)
              .skipHardwareInterface(true)
              .ephemeral(true)
              .build();
      PredictionSnapshot snap =
          engine.generatePreRacePrediction(
              raceModel, tempRace.getDrivers(), tempRace.getHeats(), statsMap);
      return snap != null ? snap : empty;
    } finally {
      if (tempRace != null) {
        tempRace.stop();
      }
    }
  }

  private boolean hasAnyUsablePace(Map<String, DriverTrackStats> statsMap) {
    if (statsMap == null || statsMap.isEmpty()) {
      return false;
    }
    for (DriverTrackStats dts : statsMap.values()) {
      if (DatabaseStatisticsService.hasUsableTrackPace(dts)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Computes a transient pre-race prediction snapshot for a setup lineup without persisting to DB.
   */
  public PredictionSnapshot previewPreRacePrediction(
      DatabaseContext context,
      Race raceModel,
      List<RaceParticipant> participants,
      List<Heat> heats,
      boolean isDemo) {
    if (raceModel == null || participants == null || heats == null) {
      return null;
    }
    String trackId = raceModel.getTrackEntityId() != null ? raceModel.getTrackEntityId() : "";
    Map<String, DriverTrackStats> statsMap =
        loadDriverStatsMap(context, trackId, participants, isDemo);
    return engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);
  }

  public RacePredictionRecord generateAndSavePreRacePrediction(
      DatabaseContext context,
      String raceId,
      Race raceModel,
      List<RaceParticipant> participants,
      List<Heat> heats,
      boolean isDemo) {
    return generateAndSavePreRacePrediction(
        context, raceId, raceModel, participants, heats, isDemo, false);
  }

  public RacePredictionRecord generateAndSavePreRacePrediction(
      DatabaseContext context,
      String raceId,
      Race raceModel,
      List<RaceParticipant> participants,
      List<Heat> heats,
      boolean isDemo,
      boolean force) {

    if (raceId == null || participants == null || heats == null) {
      return null;
    }

    String trackId = raceModel != null ? raceModel.getTrackEntityId() : "";
    Set<String> currentIds = collectParticipantIds(participants);

    if (!force && context != null) {
      RacePredictionRecord existing =
          DatabaseService.getInstance().getRacePredictionRecord(context, raceId, isDemo);
      if (existing != null && existing.getPreRace() != null) {
        List<RacePredictionRecord.DriverProjection> standings =
            existing.getPreRace().getProjectedStandings();
        if (standings != null && !standings.isEmpty()) {
          Set<String> existingIds = collectSnapshotParticipantIds(existing.getPreRace());
          boolean hasDiagnostics = true;
          for (RacePredictionRecord.DriverProjection dp : standings) {
            if (dp != null
                && dp.getDriverId() != null
                && !"EMPTY_LANE".equalsIgnoreCase(dp.getDriverId())) {
              if (dp.getTotalSimulations() <= 0) {
                hasDiagnostics = false;
              }
            }
          }
          if (existingIds.equals(currentIds) && hasDiagnostics) {
            return existing;
          }
        }
      }
    }
    Map<String, DriverTrackStats> statsMap =
        loadDriverStatsMap(context, trackId, participants, isDemo);

    PredictionSnapshot preRaceSnapshot =
        engine.generatePreRacePrediction(raceModel, participants, heats, statsMap);

    RacePredictionRecord record = null;
    if (context != null) {
      record = DatabaseService.getInstance().getRacePredictionRecord(context, raceId, isDemo);
    }
    if (record == null) {
      record = new RacePredictionRecord();
      record.setRaceId(raceId);
    } else if (!collectSnapshotParticipantIds(record.getPreRace()).equals(currentIds)) {
      record.setRealtimeSnapshots(new ArrayList<>());
    }
    record.setTimestamp(System.currentTimeMillis());
    record.setPreRace(preRaceSnapshot);
    if (record.getRealtimeSnapshots() == null) {
      record.setRealtimeSnapshots(new ArrayList<>());
    }

    if (context != null) {
      DatabaseService.getInstance().saveRacePredictionRecord(context, record, isDemo);
    }

    return record;
  }

  public void prepareForNewRace(
      DatabaseContext context, String raceId, List<RaceParticipant> participants, boolean isDemo) {
    if (context == null || raceId == null || raceId.isEmpty()) {
      return;
    }
    DatabaseService db = DatabaseService.getInstance();
    db.deletePredictionEvaluationRecord(context, raceId, isDemo);

    RacePredictionRecord existing = db.getRacePredictionRecord(context, raceId, isDemo);
    if (existing == null) {
      return;
    }

    Set<String> currentIds = collectParticipantIds(participants);
    Set<String> preRaceIds = collectSnapshotParticipantIds(existing.getPreRace());
    if (preRaceIds.isEmpty()
        || !preRaceIds.equals(currentIds)
        || (existing.getRealtimeSnapshots() != null
            && !existing.getRealtimeSnapshots().isEmpty())) {
      db.deleteRacePredictionRecord(context, raceId, isDemo);
    }
  }

  public void invalidateIfParticipantsChanged(
      DatabaseContext context, String raceId, List<RaceParticipant> participants, boolean isDemo) {
    if (context == null || raceId == null || raceId.isEmpty()) {
      return;
    }
    DatabaseService db = DatabaseService.getInstance();
    RacePredictionRecord existing = db.getRacePredictionRecord(context, raceId, isDemo);
    if (existing == null) {
      return;
    }

    Set<String> currentIds = collectParticipantIds(participants);
    Set<String> preRaceIds = collectSnapshotParticipantIds(existing.getPreRace());
    if (!preRaceIds.equals(currentIds)) {
      db.deletePredictionEvaluationRecord(context, raceId, isDemo);
      db.deleteRacePredictionRecord(context, raceId, isDemo);
    }
  }

  public static Set<String> collectParticipantIds(List<RaceParticipant> participants) {
    Set<String> ids = new HashSet<>();
    if (participants == null) {
      return ids;
    }
    for (RaceParticipant rp : participants) {
      if (rp != null && !PredictionEngine.isParticipantEmpty(rp)) {
        String pId = PredictionEngine.getParticipantId(rp);
        if (pId != null && !pId.isEmpty() && !"EMPTY_LANE".equalsIgnoreCase(pId)) {
          ids.add(pId);
        }
      }
    }
    return ids;
  }

  public static Set<String> collectSnapshotParticipantIds(PredictionSnapshot snapshot) {
    Set<String> ids = new HashSet<>();
    if (snapshot == null || snapshot.getProjectedStandings() == null) {
      return ids;
    }
    for (RacePredictionRecord.DriverProjection dp : snapshot.getProjectedStandings()) {
      if (dp != null
          && dp.getDriverId() != null
          && !dp.getDriverId().isEmpty()
          && !"EMPTY_LANE".equalsIgnoreCase(dp.getDriverId())) {
        ids.add(dp.getDriverId());
      }
    }
    return ids;
  }

  private Map<String, DriverTrackStats> loadDriverStatsMap(
      DatabaseContext context, String trackId, List<RaceParticipant> participants, boolean isDemo) {
    Map<String, DriverTrackStats> statsMap = new HashMap<>();
    if (context == null || trackId == null || trackId.isEmpty() || participants == null) {
      return statsMap;
    }
    DatabaseService db = DatabaseService.getInstance();
    Set<String> missingIds = new HashSet<>();
    for (RaceParticipant rp : participants) {
      if (rp == null || PredictionEngine.isParticipantEmpty(rp)) {
        continue;
      }
      String driverId = PredictionEngine.getParticipantId(rp);
      if (driverId != null && !driverId.isEmpty() && !statsMap.containsKey(driverId)) {
        DriverTrackStats dts = db.getDriverTrackStats(context, driverId, trackId, isDemo);
        if (dts != null) {
          statsMap.put(driverId, dts);
        }
        if (!DatabaseStatisticsService.hasUsableTrackPace(dts)) {
          missingIds.add(driverId);
        }
      }
      if (rp.isTeamParticipant() && rp.getTeamDrivers() != null) {
        for (Driver td : rp.getTeamDrivers()) {
          if (td == null || td.isEmpty()) {
            continue;
          }
          String memberId = td.getEntityId();
          if (memberId != null && !memberId.isEmpty() && !statsMap.containsKey(memberId)) {
            DriverTrackStats memberStats =
                db.getDriverTrackStats(context, memberId, trackId, isDemo);
            if (memberStats != null) {
              statsMap.put(memberId, memberStats);
            }
            if (!DatabaseStatisticsService.hasUsableTrackPace(memberStats)) {
              missingIds.add(memberId);
            }
          }
        }
      }
    }
    if (!missingIds.isEmpty()) {
      synthesizeTrackStatsFromHistory(context, trackId, missingIds, isDemo, statsMap);
    }
    return statsMap;
  }

  private void synthesizeTrackStatsFromHistory(
      DatabaseContext context,
      String trackId,
      Set<String> missingIds,
      boolean isDemo,
      Map<String, DriverTrackStats> statsMap) {
    List<RaceHistoryRecord> records = DatabaseService.getInstance().getRaceHistory(context, isDemo);
    if (records == null || records.isEmpty()) {
      return;
    }
    Map<String, List<Double>> allLapsByDriver = new HashMap<>();
    Map<String, Map<Integer, List<Double>>> laneLapsByDriver = new HashMap<>();
    for (RaceHistoryRecord rec : records) {
      if (rec == null || rec.isEventSummary()) {
        continue;
      }
      String recTrackId =
          rec.getTrack() != null && rec.getTrack().getEntityId() != null
              ? rec.getTrack().getEntityId()
              : (rec.getModel() != null ? rec.getModel().getTrackEntityId() : null);
      if (!trackId.equals(recTrackId)) {
        continue;
      }
      double minLap = rec.getModel() != null ? rec.getModel().getMinLapTime() : 0.0;
      collectLapsFromRecord(rec, minLap, missingIds, allLapsByDriver, laneLapsByDriver);
    }
    for (Map.Entry<String, List<Double>> entry : allLapsByDriver.entrySet()) {
      DriverTrackStats synthesized =
          buildSynthesizedStats(
              entry.getKey(), trackId, entry.getValue(), laneLapsByDriver.get(entry.getKey()));
      if (DatabaseStatisticsService.hasUsableTrackPace(synthesized)) {
        statsMap.put(entry.getKey(), synthesized);
      }
    }
  }

  private void collectLapsFromRecord(
      RaceHistoryRecord rec,
      double minLap,
      Set<String> missingIds,
      Map<String, List<Double>> allLapsByDriver,
      Map<String, Map<Integer, List<Double>>> laneLapsByDriver) {
    if (rec.getHeats() == null) {
      return;
    }
    for (Heat heat : rec.getHeats()) {
      if (heat == null || heat.getDrivers() == null) {
        continue;
      }
      for (DriverHeatData dhd : heat.getDrivers()) {
        if (dhd == null || dhd.getLaps() == null || dhd.getLaps().isEmpty()) {
          continue;
        }
        String participantId =
            dhd.getDriver() != null ? PredictionEngine.getParticipantId(dhd.getDriver()) : null;
        String actualId =
            dhd.getActualDriver() != null ? dhd.getActualDriver().getEntityId() : null;
        int laneIdx = dhd.getLane();
        for (DriverHeatData.LapData lap : dhd.getLaps()) {
          if (lap == null) {
            continue;
          }
          double t = lap.getLapTime();
          if (t <= 0 || (minLap > 0 && t < minLap)) {
            continue;
          }
          if (participantId != null && missingIds.contains(participantId)) {
            recordSyntheticLap(participantId, laneIdx, t, allLapsByDriver, laneLapsByDriver);
          }
          String memberId =
              (lap.getDriverId() != null && !lap.getDriverId().isEmpty())
                  ? lap.getDriverId()
                  : actualId;
          if (memberId != null
              && !memberId.equals(participantId)
              && missingIds.contains(memberId)) {
            recordSyntheticLap(memberId, laneIdx, t, allLapsByDriver, laneLapsByDriver);
          }
        }
      }
    }
  }

  private void recordSyntheticLap(
      String driverId,
      int laneIdx,
      double lapTime,
      Map<String, List<Double>> allLapsByDriver,
      Map<String, Map<Integer, List<Double>>> laneLapsByDriver) {
    allLapsByDriver.computeIfAbsent(driverId, k -> new ArrayList<>()).add(lapTime);
    laneLapsByDriver
        .computeIfAbsent(driverId, k -> new HashMap<>())
        .computeIfAbsent(laneIdx, k -> new ArrayList<>())
        .add(lapTime);
  }

  private DriverTrackStats buildSynthesizedStats(
      String driverId, String trackId, List<Double> allLaps, Map<Integer, List<Double>> byLane) {
    DriverTrackStats stats = new DriverTrackStats();
    stats.setDriverId(driverId);
    stats.setTrackId(trackId);
    stats.setTotalLaps(allLaps.size());
    stats.setOverallMedianLapTime(DatabaseStatisticsService.calculateMedian(allLaps));
    List<DriverTrackStats.LanePaceStats> laneStatsList = new ArrayList<>();
    if (byLane != null) {
      for (Map.Entry<Integer, List<Double>> laneEntry : byLane.entrySet()) {
        List<Double> laneLaps = laneEntry.getValue();
        if (laneLaps == null || laneLaps.isEmpty()) {
          continue;
        }
        DriverTrackStats.LanePaceStats lps = new DriverTrackStats.LanePaceStats();
        lps.setLaneIndex(laneEntry.getKey());
        lps.setSampleSizeLaps(laneLaps.size());
        lps.setMedianLapTime(DatabaseStatisticsService.calculateMedian(laneLaps));
        lps.setStdDev(calculateSampleStdDev(laneLaps));
        laneStatsList.add(lps);
      }
    }
    stats.setLaneStats(laneStatsList);
    return stats;
  }

  private double calculateSampleStdDev(List<Double> values) {
    if (values == null || values.size() < 2) {
      return 0.0;
    }
    double sum = 0.0;
    for (double v : values) {
      sum += v;
    }
    double mean = sum / values.size();
    double sq = 0.0;
    for (double v : values) {
      double diff = v - mean;
      sq += diff * diff;
    }
    return Math.sqrt(sq / (values.size() - 1));
  }

  public PredictionSnapshot updateRealtimePrediction(
      DatabaseContext context,
      String raceId,
      Race raceModel,
      List<RaceParticipant> participants,
      List<Heat> heats,
      int currentHeatIndex,
      Map<String, PredictionEngine.DriverHeatState> driverHeatStates,
      boolean isDemo) {

    String trackId = raceModel != null ? raceModel.getTrackEntityId() : "";
    Map<String, DriverTrackStats> statsMap =
        loadDriverStatsMap(context, trackId, participants, isDemo);

    PredictionSnapshot snapshot =
        engine.generateRealtimePrediction(
            raceModel, participants, heats, statsMap, currentHeatIndex, driverHeatStates);

    if (context != null && raceId != null) {
      RacePredictionRecord record =
          DatabaseService.getInstance().getRacePredictionRecord(context, raceId, isDemo);
      Set<String> currentIds = collectParticipantIds(participants);
      if (record == null) {
        record = new RacePredictionRecord();
        record.setRaceId(raceId);
        record.setRealtimeSnapshots(new ArrayList<>());
        record.setPreRace(
            engine.generatePreRacePrediction(raceModel, participants, heats, statsMap));
      } else if (record.getPreRace() == null
          || !collectSnapshotParticipantIds(record.getPreRace()).equals(currentIds)) {
        record.setPreRace(
            engine.generatePreRacePrediction(raceModel, participants, heats, statsMap));
        record.setRealtimeSnapshots(new ArrayList<>());
      }
      record.setTimestamp(System.currentTimeMillis());
      if (record.getRealtimeSnapshots() == null) {
        record.setRealtimeSnapshots(new ArrayList<>());
      }
      record.getRealtimeSnapshots().add(snapshot);

      if (record.getRealtimeSnapshots().size() > 50) {
        record.getRealtimeSnapshots().remove(0);
      }

      DatabaseService.getInstance().saveRacePredictionRecord(context, record, isDemo);
      DatabaseService.getInstance().deletePredictionEvaluationRecord(context, raceId, isDemo);
    }

    return snapshot;
  }

  public PredictionEvaluationRecord evaluateAndSavePostRacePrediction(
      DatabaseContext context,
      String raceId,
      List<RacePredictionRecord.DriverProjection> actualStandings,
      boolean isDemo) {

    if (context == null || raceId == null || actualStandings == null) {
      return null;
    }

    RacePredictionRecord record =
        DatabaseService.getInstance().getRacePredictionRecord(context, raceId, isDemo);
    if (record == null || record.getPreRace() == null) {
      return null;
    }

    PredictionEvaluationRecord evalRecord =
        engine.evaluatePredictionAccuracy(raceId, record.getPreRace(), actualStandings);

    DatabaseService.getInstance().savePredictionEvaluationRecord(context, evalRecord, isDemo);

    return evalRecord;
  }

  public void hydrateDisplayNames(
      DatabaseContext context,
      RacePredictionRecord record,
      com.antigravity.race.Race activeRace, // fqn-collision
      boolean isDemo) {
    if (record == null || activeRace == null || activeRace.getDrivers() == null) {
      return;
    }
    String activeId =
        activeRace.getRaceModel() != null ? activeRace.getRaceModel().getEntityId() : null;
    if (activeId != null && record.getRaceId() != null && !activeId.equals(record.getRaceId())) {
      return;
    }
    Map<String, String> displayNames = new HashMap<>();
    for (RaceParticipant rp : new ArrayList<>(activeRace.getDrivers())) {
      if (rp == null || PredictionEngine.isParticipantEmpty(rp)) {
        continue;
      }
      String pid = PredictionEngine.getParticipantId(rp);
      if (pid == null || pid.isEmpty()) {
        continue;
      }
      String display =
          rp.getTeam() != null && rp.getTeam().getName() != null
              ? rp.getTeam().getName()
              : (rp.getDriver() != null ? rp.getDriver().getDisplayName() : null);
      if (display != null && !display.trim().isEmpty()) {
        displayNames.put(pid, display);
      }
    }
    if (displayNames.isEmpty()) {
      return;
    }
    boolean changed = hydrateSnapshotNames(record.getPreRace(), displayNames);
    if (record.getRealtimeSnapshots() != null) {
      for (PredictionSnapshot snap : record.getRealtimeSnapshots()) {
        if (hydrateSnapshotNames(snap, displayNames)) {
          changed = true;
        }
      }
    }
    if (changed && context != null) {
      DatabaseService.getInstance().saveRacePredictionRecord(context, record, isDemo);
    }
  }

  private boolean hydrateSnapshotNames(
      PredictionSnapshot snapshot, Map<String, String> displayNames) {
    if (snapshot == null || snapshot.getProjectedStandings() == null) {
      return false;
    }
    boolean changed = false;
    for (RacePredictionRecord.DriverProjection dp : snapshot.getProjectedStandings()) {
      if (dp != null && dp.getDriverId() != null) {
        String resolved = displayNames.get(dp.getDriverId());
        if (resolved != null && !resolved.equals(dp.getDriverName())) {
          dp.setDriverName(resolved);
          changed = true;
        }
      }
    }
    return changed;
  }
}
