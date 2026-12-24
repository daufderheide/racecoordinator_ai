package com.antigravity.handlers;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Car;
import com.antigravity.models.Driver;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.models.SeasonRaceRecord.SeasonDriverResult;
import com.antigravity.models.TeamOptions;
import com.antigravity.protocols.CarLocation;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.HeatExecutionManager;
import com.antigravity.race.Race;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.Paused;
import com.antigravity.race.states.RaceOver;
import com.antigravity.race.states.Racing;
import com.antigravity.race.states.Starting;
import com.antigravity.service.DatabaseService;
import com.antigravity.util.SeasonPointsCalculator;
import io.javalin.http.Context;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class DriverLaneHeatHandler {

  private static final Logger logger = LoggerFactory.getLogger(DriverLaneHeatHandler.class);
  private final DatabaseContext databaseContext;

  public DriverLaneHeatHandler(DatabaseContext databaseContext) {
    this.databaseContext = databaseContext;
  }

  public void changeLane(Context ctx) {
    try {
      int fromLane = Integer.parseInt(ctx.pathParam("fromLane"));
      int toLane = Integer.parseInt(ctx.pathParam("toLane"));
      logger.info("ClientCommand received: change-lane from {} to {}", fromLane, toLane);
      ReplayLogger.logReplayCommand(
          "changeLane", ReplayLogger.mapOf("fromLane", fromLane, "toLane", toLane));

      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      race.changeLane(fromLane, toLane);
      ctx.status(200).result("Lane changed");
    } catch (Exception e) {
      logger.error("Error changing lane", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void resetLaneHeatData(Context ctx) {
    try {
      String laneParam = ctx.pathParam("lane");
      int lane = "all".equalsIgnoreCase(laneParam) ? -1 : Integer.parseInt(laneParam);
      logger.info("ClientCommand received: reset-lane-heat-data lane {}", lane);
      ReplayLogger.logReplayCommand("resetLaneHeatData", ReplayLogger.mapOf("lane", lane));
      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Heat currentHeat = race.getCurrentHeat();
      if (currentHeat == null) {
        ctx.status(404).result("No active heat found");
        return;
      }

      List<DriverHeatData> drivers = currentHeat.getDrivers();
      HeatExecutionManager execMgr = race.getHeatExecutionManager();
      if (lane == -1) {
        for (DriverHeatData dhd : drivers) {
          dhd.reset();
        }
        if (execMgr != null) {
          execMgr.resetAllLanes();
        }
      } else if (lane >= 0 && lane < drivers.size()) {
        if (!race.getRaceModel().isPractice()) {
          ctx.status(403).result("Resetting a specific lane is only allowed in practice races");
          return;
        }
        drivers.get(lane).reset();
        if (execMgr != null) {
          execMgr.resetLane(lane);
        }
      } else {
        ctx.status(400).result("Invalid lane index: " + lane);
        return;
      }

      race.updateAndBroadcastOverallStandings();
      race.broadcast(race.createSnapshot());
      ctx.status(200);
    } catch (Exception e) {
      logger.error("Error resetting heat data", e);
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void changeActualDriver(Context ctx) {
    try {
      int lane = Integer.parseInt(ctx.pathParam("lane"));
      Map<String, String> body = ctx.bodyAsClass(HashMap.class);
      String driverId = body.get("driverId");
      logger.info(
          "ClientCommand received: change-actual-driver lane {} driverId {}", lane, driverId);
      ReplayLogger.logReplayCommand(
          "changeActualDriver", ReplayLogger.mapOf("lane", lane, "driverId", driverId));

      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Heat targetHeat = race.getCurrentHeat();
      if (race.isLanePractice() && race.getState() instanceof HeatOver) {
        // Practice without drivers (#471): a change during the break is for the next session;
        // the session that just finished keeps its driver and laps.
        Heat next = race.getOrCreateNextHeat();
        if (next != null) {
          targetHeat = next;
        }
      }
      List<DriverHeatData> drivers = targetHeat.getDrivers();
      if (lane >= 0 && lane < drivers.size()) {
        DriverHeatData dhd = drivers.get(lane);
        DatabaseService dbService = DatabaseService.getInstance();
        List<Driver> driversList =
            dbService.getDrivers(databaseContext, Collections.singletonList(driverId));
        Driver driver = driversList.isEmpty() ? null : driversList.get(0);
        if (Driver.EMPTY_DRIVER_ID.equals(driverId)) {
          driver = Driver.EMPTY_DRIVER;
        }
        // Practice without drivers (#471): the "Lane N" placeholders aren't in the database.
        RaceParticipant lanePlaceholder = race.findLanePlaceholder(driverId);
        if (driver == null && lanePlaceholder != null) {
          driver = lanePlaceholder.getDriver();
        }

        if (driver != null) {
          TeamOptions options = race.getRaceModel().getTeamOptions();
          if (options != null
              && options.isRequirePitStopChangeDriver()
              && race.getState() instanceof Racing) {
            CarLocation loc = dhd.getCurrentLocation();
            boolean inPit =
                loc == CarLocation.PitRow
                    || (loc != null
                        && loc.getValue() >= CarLocation.PitBayBase.getValue()
                        && loc.getValue()
                            < CarLocation.PitBayBase.getValue()
                                + race.getTrack().getLanes().size());
            if (!inPit || !dhd.isCanRefuel()) {
              ctx.status(403).result("RD_ERR_DRIVER_CHANGE_NOT_IN_PIT");
              return;
            }
          }

          if (race.getRaceModel().isPractice() && driver != null) {
            for (DriverHeatData otherDhd : drivers) {
              if (otherDhd != dhd && !Driver.EMPTY_DRIVER_ID.equals(driverId)) {
                boolean matchesActual =
                    otherDhd.getActualDriver() != null
                        && otherDhd.getActualDriver().getEntityId() != null
                        && otherDhd.getActualDriver().getEntityId().equals(driverId);

                boolean matchesScheduled =
                    otherDhd.getDriver() != null
                        && otherDhd.getDriver().getDriver() != null
                        && otherDhd.getDriver().getDriver().getEntityId() != null
                        && otherDhd.getDriver().getDriver().getEntityId().equals(driverId);

                if (matchesActual || matchesScheduled) {
                  otherDhd.setActualDriver(Driver.EMPTY_DRIVER);
                  otherDhd.setDriver(new RaceParticipant(Driver.EMPTY_DRIVER));
                  otherDhd.reset();
                }
              }
            }
            dhd.reset();
            dhd.setDriver(lanePlaceholder != null ? lanePlaceholder : new RaceParticipant(driver));
          }

          dhd.setActualDriver(driver);
          race.addPracticeDriver(targetHeat, dhd.getDriver());
          race.refreshCarSnapshots();
          race.updateAndBroadcastOverallStandings();
          race.broadcast(race.createSnapshot());
          ctx.status(200);
        } else {
          ctx.status(404).result("RD_ERR_DRIVER_NOT_FOUND");
        }
      } else {
        ctx.status(400).result("Invalid lane index: " + lane);
      }
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  /**
   * Quick car swap on race day (#1210): gives the racer on this lane another slotcar, between
   * heats. An empty carId means no car. A team with a car per driver changes the car of the driver
   * on the lane. The change holds for this heat and the heats after it; heats already run keep
   * their car.
   */
  @SuppressWarnings("unchecked")
  public void changeCar(Context ctx) {
    try {
      int lane = Integer.parseInt(ctx.pathParam("lane"));
      Map<String, String> body = ctx.bodyAsClass(HashMap.class);
      String carId = body.get("carId") != null ? body.get("carId") : "";
      logger.info("ClientCommand received: change-car lane {} carId {}", lane, carId);
      ReplayLogger.logReplayCommand("changeCar", ReplayLogger.mapOf("lane", lane, "carId", carId));

      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null || race.getCurrentHeat() == null) {
        ctx.status(404).result("No active race found");
        return;
      }
      // Between heats only: not while a heat counts down, runs or is paused. After a heat the new
      // car is for the next heats; the finished heat keeps its snapshot.
      if (race.getState() instanceof Racing
          || race.getState() instanceof Starting
          || race.getState() instanceof Paused
          || race.getState() instanceof RaceOver) {
        ctx.status(409).result("RD_ERR_CAR_SWAP_HEAT_STARTED");
        return;
      }
      List<DriverHeatData> drivers = race.getCurrentHeat().getDrivers();
      if (lane < 0 || lane >= drivers.size()) {
        ctx.status(400).result("Invalid lane index: " + lane);
        return;
      }
      Car car = null;
      if (!carId.isEmpty()) {
        car = DatabaseService.getInstance().getCar(databaseContext, carId);
        if (car == null) {
          ctx.status(404).result("RD_ERR_CAR_NOT_FOUND");
          return;
        }
      }

      // IROC: the car belongs to the lane, so an empty lane can get one too.
      if (race.isCarsStayInLanes()) {
        race.setLaneCar(lane, car);
        race.refreshCarSnapshots();
        race.broadcast(race.createSnapshot());
        ctx.status(200);
        return;
      }

      DriverHeatData dhd = drivers.get(lane);
      RaceParticipant participant = dhd.getDriver();
      if (participant == null
          || participant.getDriver() == null
          || Driver.EMPTY_DRIVER_ID.equals(participant.getDriver().getEntityId())) {
        ctx.status(400).result("RD_ERR_CAR_SWAP_EMPTY_LANE");
        return;
      }

      if (participant.isCarPerDriver()) {
        Driver actual = dhd.getActualDriver();
        if (actual == null || actual.getEntityId() == null) {
          ctx.status(400).result("RD_ERR_CAR_SWAP_EMPTY_LANE");
          return;
        }
        participant.setDriverCar(actual.getEntityId(), car);
      } else {
        participant.setCar(car);
      }
      race.refreshCarSnapshots();
      race.broadcast(race.createSnapshot());
      ctx.status(200);
    } catch (Exception e) {
      logger.error("Error changing car", e);
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void changeHeatActualDriver(Context ctx) {
    try {
      int heatNumber = Integer.parseInt(ctx.pathParam("heatNumber"));
      int lane = Integer.parseInt(ctx.pathParam("lane"));
      Map<String, String> body = ctx.bodyAsClass(HashMap.class);
      String driverId = body.get("driverId");
      logger.info(
          "ClientCommand received: change-heat-actual-driver heat {} lane {} driverId {}",
          heatNumber,
          lane,
          driverId);
      ReplayLogger.logReplayCommand(
          "changeHeatActualDriver",
          ReplayLogger.mapOf("heatNumber", heatNumber, "lane", lane, "driverId", driverId));

      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Heat targetHeat = null;
      for (Heat h : race.getHeats()) {
        if (h.getHeatNumber() == heatNumber) {
          targetHeat = h;
          break;
        }
      }

      if (targetHeat == null) {
        ctx.status(404).result("Heat not found: " + heatNumber);
        return;
      }

      List<DriverHeatData> drivers = targetHeat.getDrivers();
      if (lane >= 0 && lane < drivers.size()) {
        DriverHeatData dhd = drivers.get(lane);
        DatabaseService dbService = DatabaseService.getInstance();
        List<Driver> driversList =
            dbService.getDrivers(databaseContext, Collections.singletonList(driverId));
        Driver driver = driversList.isEmpty() ? null : driversList.get(0);
        if (Driver.EMPTY_DRIVER_ID.equals(driverId)) {
          driver = Driver.EMPTY_DRIVER;
        }

        if (driver != null) {
          if (heatNumber == race.getCurrentHeat().getHeatNumber()) {
            TeamOptions options = race.getRaceModel().getTeamOptions();
            if (options != null
                && options.isRequirePitStopChangeDriver()
                && race.getState() instanceof Racing) {
              CarLocation loc = dhd.getCurrentLocation();
              boolean inPit =
                  loc == CarLocation.PitRow
                      || (loc != null
                          && loc.getValue() >= CarLocation.PitBayBase.getValue()
                          && loc.getValue()
                              < CarLocation.PitBayBase.getValue()
                                  + race.getTrack().getLanes().size());
              if (!inPit || !dhd.isCanRefuel()) {
                ctx.status(403).result("RD_ERR_DRIVER_CHANGE_NOT_IN_PIT");
                return;
              }
            }
          }

          if (race.getRaceModel().isPractice() && driver != null) {
            for (DriverHeatData otherDhd : drivers) {
              if (otherDhd != dhd
                  && otherDhd.getActualDriver() != null
                  && otherDhd.getActualDriver().getEntityId() != null
                  && otherDhd.getActualDriver().getEntityId().equals(driverId)
                  && !Driver.EMPTY_DRIVER_ID.equals(driverId)) {
                otherDhd.setActualDriver(Driver.EMPTY_DRIVER);
                otherDhd.reset();
              }
            }
            dhd.reset();
          }

          dhd.setActualDriver(driver);
          race.updateAndBroadcastOverallStandings();
          race.broadcast(race.createSnapshot());
          ctx.status(200);
        } else {
          ctx.status(404).result("RD_ERR_DRIVER_NOT_FOUND");
        }
      } else {
        ctx.status(400).result("Invalid lane index: " + lane);
      }
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void updateUserLaps(Context ctx) {
    logger.info("ClientCommand received: update-user-laps");
    try {
      updateUserLaps(ctx, ctx.pathParamMap(), ctx.bodyAsClass(HashMap.class));
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void updateUserTime(Context ctx) {
    logger.info("ClientCommand received: update-user-time");
    try {
      updateUserLaps(ctx, ctx.pathParamMap(), ctx.bodyAsClass(HashMap.class));
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  public void updateUserLaps(
      Context ctx, Map<String, String> pathParams, Map<String, Object> body) {
    try {
      int lane = Integer.parseInt(pathParams.get("lane"));
      ReplayLogger.logReplayCommand(
          "updateUserLaps", ReplayLogger.mapOf("lane", lane, "body", body));
      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Heat currentHeat = race.getCurrentHeat();
      if (currentHeat == null) {
        ctx.status(404).result("No current heat found");
        return;
      }

      List<DriverHeatData> drivers = currentHeat.getDrivers();
      if (lane >= 0 && lane < drivers.size()) {
        DriverHeatData dhd = drivers.get(lane);
        if (applyAdjustment(race, currentHeat, dhd, body)) {
          recalculateAndBroadcast(race, currentHeat);
          Map<String, Object> resp = new HashMap<>();
          resp.put("adjustedLapCount", dhd.getAdjustedLapCount());
          resp.put("totalTime", dhd.getTotalTime());
          resp.put("userTime", dhd.getUserTime());
          resp.put("crashes", dhd.getCrashes());
          resp.put("disqualified", dhd.isDisqualified());
          resp.put("penaltyLaps", dhd.getPenaltyLaps());
          resp.put("penaltyTime", dhd.getPenaltyTime());
          resp.put("autoCalculatedLaps", dhd.getAutoCalculatedLaps());
          ctx.status(200).json(resp);
        } else {
          ctx.status(400).result("Missing userLaps, userTime, or crashes in body");
        }
      } else {
        ctx.status(400).result("Invalid lane index: " + lane);
      }
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void updateHeatUserLaps(Context ctx) {
    logger.info("ClientCommand received: update-heat-user-laps");
    handleHeatAdjustment(ctx, ctx.bodyAsClass(HashMap.class));
  }

  @SuppressWarnings("unchecked")
  public void updateHeatUserTime(Context ctx) {
    logger.info("ClientCommand received: update-heat-user-time");
    handleHeatAdjustment(ctx, ctx.bodyAsClass(HashMap.class));
  }

  private void handleHeatAdjustment(Context ctx, Map<String, Object> body) {
    try {
      int heatNumber = Integer.parseInt(ctx.pathParam("heatNumber"));
      int lane = Integer.parseInt(ctx.pathParam("lane"));
      ReplayLogger.logReplayCommand(
          "updateHeatUserLaps",
          ReplayLogger.mapOf("heatNumber", heatNumber, "lane", lane, "body", body));

      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Heat targetHeat = findHeat(race, heatNumber);
      if (targetHeat == null) {
        ctx.status(404).result("Heat not found: " + heatNumber);
        return;
      }

      List<DriverHeatData> drivers = targetHeat.getDrivers();
      if (lane >= 0 && lane < drivers.size()) {
        DriverHeatData dhd = drivers.get(lane);
        if (applyAdjustment(race, targetHeat, dhd, body)) {
          recalculateAndBroadcast(race, targetHeat);
          Map<String, Object> resp = new HashMap<>();
          resp.put("adjustedLapCount", dhd.getAdjustedLapCount());
          resp.put("totalTime", dhd.getTotalTime());
          resp.put("userTime", dhd.getUserTime());
          resp.put("crashes", dhd.getCrashes());
          resp.put("disqualified", dhd.isDisqualified());
          resp.put("penaltyLaps", dhd.getPenaltyLaps());
          resp.put("penaltyTime", dhd.getPenaltyTime());
          resp.put("autoCalculatedLaps", dhd.getAutoCalculatedLaps());
          ctx.status(200).json(resp);
        } else {
          ctx.status(400).result("Missing userLaps, userTime, or crashes in body");
        }
      } else {
        ctx.status(400).result("Invalid lane index: " + lane);
      }
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void updateBatchUserLaps(Context ctx) {
    logger.info("ClientCommand received: update-batch-user-laps");
    handleBatchAdjustment(ctx);
  }

  @SuppressWarnings("unchecked")
  public void updateBatchUserTime(Context ctx) {
    logger.info("ClientCommand received: update-batch-user-time");
    handleBatchAdjustment(ctx);
  }

  @SuppressWarnings("unchecked")
  public void updateCrashes(Context ctx) {
    logger.info("ClientCommand received: update-crashes");
    try {
      updateUserLaps(ctx, ctx.pathParamMap(), ctx.bodyAsClass(HashMap.class));
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  @SuppressWarnings("unchecked")
  public void updateHeatCrashes(Context ctx) {
    logger.info("ClientCommand received: update-heat-crashes");
    handleHeatAdjustment(ctx, ctx.bodyAsClass(HashMap.class));
  }

  @SuppressWarnings("unchecked")
  public void updateBatchCrashes(Context ctx) {
    logger.info("ClientCommand received: update-batch-crashes");
    handleBatchAdjustment(ctx);
  }

  @SuppressWarnings("unchecked")
  private void handleBatchAdjustment(Context ctx) {
    try {
      List<Map<String, Object>> updates = ctx.bodyAsClass(List.class);
      ReplayLogger.logReplayCommand("updateBatchUserLaps", ReplayLogger.mapOf("updates", updates));
      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Set<Heat> heatsToRecalculate = new HashSet<>();
      for (Map<String, Object> update : updates) {
        int heatNumber = ((Number) update.get("heatNumber")).intValue();
        int lane = ((Number) update.get("laneIndex")).intValue();

        Heat targetHeat = findHeat(race, heatNumber);
        if (targetHeat == null) {
          ctx.status(404).result("Heat not found: " + heatNumber);
          return;
        }

        List<DriverHeatData> drivers = targetHeat.getDrivers();
        if (lane >= 0 && lane < drivers.size()) {
          DriverHeatData dhd = drivers.get(lane);
          if (applyAdjustment(race, targetHeat, dhd, update)) {
            heatsToRecalculate.add(targetHeat);
          }
        } else {
          ctx.status(400).result("Invalid lane index: " + lane + " for heat " + heatNumber);
          return;
        }
      }

      for (Heat heat : heatsToRecalculate) {
        checkCurrentHeatFinishConditions(race, heat);
        heat.initializeStandings(
            race.getRaceModel().getHeatScoring(),
            race.getRaceModel().getOverallScoring(),
            race.getRaceModel().isPractice());
      }
      race.updateAndBroadcastOverallStandings();
      race.updateScoreRecords();
      race.broadcast(race.createSnapshot());

      if (race.getHistoryRecordId() != null && !race.getHistoryRecordId().isEmpty()) {
        postProcessHistoryRaceAlteration(race);
      }

      ctx.status(200).result("OK");
    } catch (Exception e) {
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }

  private boolean applyAdjustment(
      Race race, Heat heat, DriverHeatData dhd, Map<String, Object> body) {
    boolean updated = false;
    if (body.containsKey("userLaps")) {
      double value = ((Number) body.get("userLaps")).doubleValue();
      dhd.setUserLaps(value);
      updated = true;
    }
    if (body.containsKey("userTime")) {
      double value = ((Number) body.get("userTime")).doubleValue();
      dhd.setUserTime(value);
      updated = true;
    }
    if (body.containsKey("crashes")) {
      int value = ((Number) body.get("crashes")).intValue();
      race.updateDriverCrashes(heat, dhd, value);
      updated = true;
    }
    return updated;
  }

  private void checkCurrentHeatFinishConditions(Race race, Heat heat) {
    if (race == null
        || heat == null
        || heat != race.getCurrentHeat()
        || !(race.getState() instanceof Racing)
        || race.getHeatExecutionManager() == null
        || race.getRaceModel() == null
        || race.getRaceModel().getHeatScoring() == null
        || race.getRaceModel().getHeatScoring().getFinishMethod() != HeatScoring.FinishMethod.Lap) {
      return;
    }
    HeatExecutionManager execMgr = race.getHeatExecutionManager();
    List<DriverHeatData> drivers = heat.getDrivers();
    if (drivers == null) {
      return;
    }
    for (int i = 0; i < drivers.size(); i++) {
      if (!(race.getState() instanceof Racing)) {
        break;
      }
      DriverHeatData dhd = drivers.get(i);
      if (dhd != null
          && !dhd.isEmptyParticipant()
          && !dhd.isDisqualified()
          && !execMgr.getFinishedLanes().contains(i)) {
        execMgr.checkFinishCondition(dhd, i);
      }
    }
  }

  private void recalculateAndBroadcast(Race race, Heat heat) {
    checkCurrentHeatFinishConditions(race, heat);
    heat.initializeStandings(
        race.getRaceModel().getHeatScoring(),
        race.getRaceModel().getOverallScoring(),
        race.getRaceModel().isPractice());
    race.updateAndBroadcastOverallStandings();
    race.updateScoreRecords();
    race.broadcast(race.createSnapshot());

    if (race.getHistoryRecordId() != null && !race.getHistoryRecordId().isEmpty()) {
      postProcessHistoryRaceAlteration(race);
    }
  }

  private Heat findHeat(Race race, int heatNumber) {
    for (Heat h : race.getHeats()) {
      if (h.getHeatNumber() == heatNumber) {
        return h;
      }
    }
    return null;
  }

  private void postProcessHistoryRaceAlteration(Race race) {
    if (race == null || race.getHistoryRecordId() == null || race.getHistoryRecordId().isEmpty()) {
      return;
    }
    try {
      DatabaseService dbService = DatabaseService.getInstance();
      if (dbService == null || databaseContext == null) return;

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
      ClientSubscriptionManager.getInstance().broadcast(race.createSnapshot());
      logger.info(
          "Successfully updated history race alteration for historyRecordId={}",
          race.getHistoryRecordId());
    } catch (Exception e) {
      logger.error("Error post-processing history race alteration", e);
    }
  }

  private Heat findTargetHeat(Race race, int heatNumber) {
    if (race.getHeats() != null) {
      for (Heat h : race.getHeats()) {
        if (h.getHeatNumber() == heatNumber) {
          return h;
        }
      }
    }
    if (race.getCurrentHeat() != null && race.getCurrentHeat().getHeatNumber() == heatNumber) {
      return race.getCurrentHeat();
    }
    return null;
  }

  private DriverHeatData findHeatDriver(Heat heat, int lane) {
    List<DriverHeatData> drivers = heat.getDrivers();
    if (drivers == null || drivers.isEmpty()) {
      return null;
    }
    if (lane >= 0 && lane < drivers.size()) {
      DriverHeatData direct = drivers.get(lane);
      if (direct != null && (direct.getLane() == lane || direct.getLane() == 0)) {
        return direct;
      }
    }
    for (DriverHeatData d : drivers) {
      if (d.getLane() == lane) {
        return d;
      }
    }
    if (lane >= 0 && lane < drivers.size()) {
      return drivers.get(lane);
    }
    return null;
  }

  private void syncPostRaceHistoryRecord(
      Race race, int heatNumber, int lane, int lapIndex, boolean countTowardsRecords) {
    if (!(race.getState() instanceof RaceOver)) {
      return;
    }
    DatabaseContext dbCtx = ClientSubscriptionManager.getInstance().getDatabaseContext();
    if (dbCtx == null || DatabaseService.getInstance() == null) {
      return;
    }
    try {
      DatabaseService dbService = DatabaseService.getInstance();
      RaceHistoryRecord targetRecord = null;
      if (race.getHistoryRecordId() != null) {
        targetRecord =
            dbService.getRaceHistoryById(dbCtx, race.getHistoryRecordId(), race.isDemoMode());
      }
      if (targetRecord == null) {
        List<RaceHistoryRecord> historyList = dbService.getRaceHistory(dbCtx, race.isDemoMode());
        if (historyList != null && !historyList.isEmpty()) {
          targetRecord =
              historyList.stream()
                  .filter(
                      r ->
                          (r.getModel() != null
                              && race.getRaceModel() != null
                              && (Objects.equals(
                                      r.getModel().getEntityId(), race.getRaceModel().getEntityId())
                                  || Objects.equals(
                                      r.getModel().getName(), race.getRaceModel().getName()))))
                  .max(Comparator.comparingLong(RaceHistoryRecord::getTimestamp))
                  .orElse(null);
        }
      }
      if (targetRecord == null) {
        logger.warn(
            "Could not find matching saved race history record for race: {}",
            race.getRaceModel() != null ? race.getRaceModel().getName() : "unknown");
        return;
      }
      DriverHeatData historyDhd = null;
      if (targetRecord.getHeats() != null) {
        for (Heat h : targetRecord.getHeats()) {
          if (h.getHeatNumber() == heatNumber) {
            historyDhd = findHeatDriver(h, lane);
            break;
          }
        }
      }
      if (historyDhd != null && lapIndex >= 0 && lapIndex < historyDhd.getLaps().size()) {
        historyDhd.getLaps().get(lapIndex).setCountTowardsRecords(countTowardsRecords);
        historyDhd.recalculateBestLapTime();
        dbService.saveRawRaceHistoryRecord(dbCtx, targetRecord);
        String raceEntityId = targetRecord.getOriginalEntityId();
        if (raceEntityId == null && targetRecord.getModel() != null) {
          raceEntityId = targetRecord.getModel().getEntityId();
        }
        if (raceEntityId != null && !raceEntityId.isEmpty()) {
          dbService.recalculateStatisticsAfterHistoryEdit(dbCtx, raceEntityId, race.isDemoMode());
        }
        dbService.saveRaceRecords(dbCtx, race);
        logger.info(
            "Successfully synced lap record status to race history {}: heat {} lane {} lapIndex {} countTowardsRecords={}",
            targetRecord.getId(),
            heatNumber,
            lane,
            lapIndex,
            countTowardsRecords);
      } else {
        logger.warn(
            "Could not find heat driver or lap in target race history: heatNumber={}, lane={}, lapIndex={}",
            heatNumber,
            lane,
            lapIndex);
      }
    } catch (Exception ex) {
      logger.warn("Could not sync lap record status to saved history: {}", ex.getMessage(), ex);
    }
  }

  @SuppressWarnings("unchecked")
  public void updateLapRecordStatus(Context ctx) {
    try {
      int heatNumber = Integer.parseInt(ctx.pathParam("heatNumber"));
      int lane = Integer.parseInt(ctx.pathParam("lane"));
      int lapIndex = Integer.parseInt(ctx.pathParam("lapIndex"));
      Map<String, Object> body = ctx.bodyAsClass(HashMap.class);
      boolean countTowardsRecords =
          body.containsKey("countTowardsRecords")
              ? (Boolean) body.get("countTowardsRecords")
              : true;

      logger.info(
          "ClientCommand received: update-lap-record-status heat {} lane {} lapIndex {} countTowardsRecords {}",
          heatNumber,
          lane,
          lapIndex,
          countTowardsRecords);

      Race race = ClientSubscriptionManager.getInstance().getRace();
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      Heat targetHeat = findTargetHeat(race, heatNumber);
      if (targetHeat == null) {
        ctx.status(404).result("Heat not found: " + heatNumber);
        return;
      }

      DriverHeatData dhd = findHeatDriver(targetHeat, lane);
      if (dhd == null) {
        ctx.status(400).result("Invalid lane index: " + lane);
        return;
      }

      if (lapIndex < 0 || lapIndex >= dhd.getLaps().size()) {
        ctx.status(400).result("Invalid lap index: " + lapIndex);
        return;
      }

      DriverHeatData.LapData targetLap = dhd.getLaps().get(lapIndex);
      targetLap.setCountTowardsRecords(countTowardsRecords);
      dhd.recalculateBestLapTime();

      targetHeat.initializeStandings(
          race.getRaceModel().getHeatScoring(),
          race.getRaceModel().getOverallScoring(),
          race.getRaceModel().isPractice());
      race.updateAndBroadcastOverallStandings();
      race.updateScoreRecords();
      race.broadcast(race.createSnapshot());

      syncPostRaceHistoryRecord(race, heatNumber, lane, lapIndex, countTowardsRecords);

      ctx.status(200).json(Collections.singletonMap("bestLapTime", dhd.getBestLapTime()));
    } catch (Exception e) {
      logger.error("Error updating lap record status", e);
      ctx.status(500).result("Error: " + e.getMessage());
    }
  }
}
