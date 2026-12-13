package com.antigravity.service;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Driver;
import com.antigravity.models.DriverTrackStats;
import com.antigravity.models.PredictionEvaluationRecord;
import com.antigravity.models.Race;
import com.antigravity.models.RacePredictionRecord;
import com.antigravity.models.RacePredictionRecord.PredictionSnapshot;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.prediction.PredictionEngine;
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
          }
        }
      }
    }
    return statsMap;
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
