package com.antigravity.handlers;

import com.antigravity.context.DatabaseContext;
import com.antigravity.handlers.ClientCommandTaskHandler.TaskResult;
import com.antigravity.handlers.dto.RaceGraphData;
import com.antigravity.models.Car;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Driver;
import com.antigravity.models.Race;
import com.antigravity.models.RaceCompatibility;
import com.antigravity.models.Team;
import com.antigravity.models.Track;
import com.antigravity.proto.DeferHeatResponse;
import com.antigravity.proto.DriverCarChoice;
import com.antigravity.proto.EndRaceRequest;
import com.antigravity.proto.EndRaceResponse;
import com.antigravity.proto.InitializeRaceRequest;
import com.antigravity.proto.InitializeRaceResponse;
import com.antigravity.proto.ModifyHeatsRequest;
import com.antigravity.proto.ModifyHeatsResponse;
import com.antigravity.proto.NextHeatResponse;
import com.antigravity.proto.ParticipantCarChoice;
import com.antigravity.proto.PauseRaceRequest;
import com.antigravity.proto.PauseRaceResponse;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RegenerateHeatsRequest;
import com.antigravity.proto.RegenerateHeatsResponse;
import com.antigravity.proto.RestartHeatResponse;
import com.antigravity.proto.SkipHeatResponse;
import com.antigravity.proto.SkipRaceResponse;
import com.antigravity.proto.StartRaceResponse;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.EventExecutionManager;
import com.antigravity.race.Heat;
import com.antigravity.race.RaceGraphCalculator;
import com.antigravity.race.RaceHardwareEventHandler;
import com.antigravity.race.RaceParticipant;
import com.antigravity.race.states.NotStarted;
import com.antigravity.race.states.RaceOver;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AnalyticsService;
import com.antigravity.service.DatabaseService;
import com.antigravity.service.RaceCompatibilityEvaluator;
import com.antigravity.service.RacePredictionService;
import com.google.protobuf.InvalidProtocolBufferException;
import io.javalin.http.Context;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class RaceControlHandler {

  private static final Logger logger = LoggerFactory.getLogger(RaceControlHandler.class);
  private final DatabaseContext databaseContext;

  public RaceControlHandler(DatabaseContext databaseContext) {
    this.databaseContext = databaseContext;
  }

  public void initializeRace(Context ctx) {
    try {
      InitializeRaceRequest request = InitializeRaceRequest.parseFrom(ctx.bodyAsBytes());
      logger.info(
          "InitializeRaceRequest received: race_id={}, driver_ids={}",
          request.getRaceId(),
          request.getDriverIdsList());

      TaskResult result = handleInitializeRace(request);

      if (result.status != 200) {
        ctx.status(result.status);
      }
      if (result.contentType != null) {
        ctx.contentType(result.contentType);
      }
      if (result.result instanceof byte[]) {
        ctx.result((byte[]) result.result);
      } else if (result.result instanceof String) {
        ctx.result((String) result.result);
      }

    } catch (InvalidProtocolBufferException e) {
      logger.error("Error parsing InitializeRaceRequest", e);
      ctx.status(400).result("Invalid Protobuf message: " + e.getMessage());
    } catch (Exception e) {
      logger.error("Error initializing race", e);
      ctx.status(500).result("Internal Server Error: " + e.toString());
    }
  }

  public TaskResult handleInitializeRace(InitializeRaceRequest request) throws Exception {
    DatabaseService dbService = DatabaseService.getInstance();

    if (request.getRaceAgain() && !isCurrentRaceOver()) {
      return TaskResult.error(409, "Race Again is only allowed once the race is over");
    }
    if (request.getRaceAgain() && isEventBetweenRaces()) {
      return TaskResult.error(409, "Race Again is only allowed once the whole event is over");
    }

    if (request.getEventId() != null && !request.getEventId().isEmpty()) {
      return handleInitializeEvent(request);
    }

    com.antigravity.race.EventExecutionManager.getInstance().cancelEvent(); // fqn-collision

    Race raceModel = dbService.getRace(databaseContext, request.getRaceId());
    if (raceModel == null) {
      return TaskResult.error(404, "Race not found");
    }

    String raceRawJson =
        new SqliteRepository<>(databaseContext, "races", Race.class)
            .findRawJsonByEntityId(request.getRaceId());
    RaceCompatibility compat = new RaceCompatibilityEvaluator().evaluate(raceModel, raceRawJson);
    if (!compat.isCanRun()) {
      return TaskResult.error(
          400,
          "Cannot start race: contains unsupported features for this version. Please duplicate the race to run.");
    }

    if (ClientSubscriptionManager.getInstance().hasDirectorSubscribers()
        && ClientSubscriptionManager.getInstance().getRace() != null
        && ClientSubscriptionManager.getInstance().getRace().isActive()) {
      return TaskResult.error(409, "Cannot start new race while client is watching an active race");
    }

    List<String> participantIds = request.getDriverIdsList();
    List<String> rawIds =
        participantIds.stream()
            .map(id -> id.startsWith("d_") || id.startsWith("t_") ? id.substring(2) : id)
            .collect(Collectors.toList());

    List<Driver> drivers = dbService.getDrivers(databaseContext, rawIds);
    List<Team> teams = dbService.getTeams(databaseContext, rawIds);

    InitializeRaceResponse dupes = checkParticipantDuplicates(participantIds, drivers, teams);
    if (dupes != null) {
      return TaskResult.success(dupes.toByteArray());
    }

    List<Team> allTeams = dbService.getAllTeams(databaseContext);
    List<RaceParticipant> participants =
        buildParticipants(participantIds, drivers, teams, allTeams, request.getCarChoicesList());

    Track raceTrack =
        DatabaseService.getInstance().getTrack(databaseContext, raceModel.getTrackEntityId());
    if (raceTrack == null) {
      InitializeRaceResponse response =
          InitializeRaceResponse.newBuilder()
              .setSuccess(false)
              .setErrorCode("TRACK_DELETED")
              .build();
      return TaskResult.success(response.toByteArray());
    }

    String layoutId = raceModel.getLayoutId();
    if (layoutId != null && !layoutId.trim().isEmpty()) {
      String trimmedLayoutId = layoutId.trim();
      List<CustomUI> allUis = DatabaseService.getInstance().getCustomUIs(databaseContext);
      boolean layoutDeleted =
          databaseContext.isDefaultArtifactDeleted("custom_ui", trimmedLayoutId)
              || (!allUis.isEmpty()
                  && allUis.stream().noneMatch(ui -> trimmedLayoutId.equals(ui.getEntityId())));
      if (layoutDeleted) {
        InitializeRaceResponse response =
            InitializeRaceResponse.newBuilder()
                .setSuccess(false)
                .setErrorCode("LAYOUT_DELETED")
                .build();
        return TaskResult.success(response.toByteArray());
      }
    }

    return startRuntimeRace(raceModel, participants, raceTrack, request);
  }

  /**
   * File → Race Again restarts the race that just finished, so it is only allowed while the current
   * race is in the race over state. https://github.com/daufderheide/racecoordinator2/issues/679
   */
  private static boolean isCurrentRaceOver() {
    com.antigravity.race.Race current = // fqn-collision
        ClientSubscriptionManager.getInstance().getRace();
    return current != null && current.getState() instanceof RaceOver;
  }

  /**
   * In an event, Race Again restarts the whole event, so it is refused until the last race of the
   * event is over. https://github.com/daufderheide/racecoordinator2/issues/679
   */
  private static boolean isEventBetweenRaces() {
    com.antigravity.race.EventExecutionManager mgr = // fqn-collision
        com.antigravity.race.EventExecutionManager.getInstance(); // fqn-collision
    return mgr.isEventActive() && !mgr.isOnLastRace();
  }

  private TaskResult handleInitializeEvent(InitializeRaceRequest request) throws Exception {
    DatabaseService dbService = DatabaseService.getInstance();
    com.antigravity.models.Event event = // fqn-collision
        dbService.getEvent(databaseContext, request.getEventId());
    if (event == null) {
      return TaskResult.error(404, "Event not found: " + request.getEventId());
    }
    if (ClientSubscriptionManager.getInstance().hasDirectorSubscribers()
        && ClientSubscriptionManager.getInstance().getRace() != null
        && ClientSubscriptionManager.getInstance().getRace().isActive()) {
      return TaskResult.error(409, "Cannot start new race while client is watching an active race");
    }
    com.antigravity.race.EventExecutionManager.getInstance() // fqn-collision
        .startEvent(
            event,
            request.getDriverIdsList(),
            request.getIsDemoMode(),
            request.getDemoConfig(),
            databaseContext,
            request.getSeasonId());
    InitializeRaceResponse response = InitializeRaceResponse.newBuilder().setSuccess(true).build();
    return TaskResult.success(response.toByteArray());
  }

  private InitializeRaceResponse checkParticipantDuplicates(
      List<String> participantIds, List<Driver> drivers, List<Team> teams) {
    Map<String, List<String>> driverToTeamNames = new HashMap<>();
    Set<String> individualDriverIds = new HashSet<>();

    for (String pid : participantIds) {
      String rawId = pid.startsWith("d_") || pid.startsWith("t_") ? pid.substring(2) : pid;
      if (pid.startsWith("d_")) {
        individualDriverIds.add(rawId);
      } else if (pid.startsWith("t_")) {
        Team team =
            teams.stream().filter(t -> t.getEntityId().equals(rawId)).findFirst().orElse(null);
        if (team != null) {
          for (String dId : team.getDriverIds()) {
            driverToTeamNames.computeIfAbsent(dId, k -> new ArrayList<>()).add(team.getName());
          }
        }
      }
    }

    for (String dId : individualDriverIds) {
      if (driverToTeamNames.containsKey(dId)) {
        Driver d =
            drivers.stream().filter(drv -> drv.getEntityId().equals(dId)).findFirst().orElse(null);
        String dName = d != null ? d.getName() : dId;
        return InitializeRaceResponse.newBuilder()
            .setSuccess(false)
            .setErrorCode("DUPE_INDIVIDUAL_TEAM")
            .setDriverName(dName)
            .addAllTeamNames(driverToTeamNames.get(dId))
            .build();
      }
    }

    for (Map.Entry<String, List<String>> entry : driverToTeamNames.entrySet()) {
      if (entry.getValue().size() > 1) {
        String dId = entry.getKey();
        Driver d =
            drivers.stream().filter(drv -> drv.getEntityId().equals(dId)).findFirst().orElse(null);
        if (d == null) {
          d = DatabaseService.getInstance().getDriver(databaseContext, dId);
        }
        String dName = d != null ? d.getName() : dId;
        return InitializeRaceResponse.newBuilder()
            .setSuccess(false)
            .setErrorCode("DUPE_MULTIPLE_TEAMS")
            .setDriverName(dName)
            .addAllTeamNames(entry.getValue())
            .build();
      }
    }

    return null;
  }

  /** Resolves participant IDs (`d_`/`t_` prefixed or raw) into {@link RaceParticipant} entries. */
  public static List<RaceParticipant> resolveParticipants(
      DatabaseContext databaseContext, List<String> participantIds) {
    if (databaseContext == null || participantIds == null || participantIds.isEmpty()) {
      return Collections.emptyList();
    }
    DatabaseService dbService = DatabaseService.getInstance();
    List<String> rawIds =
        participantIds.stream()
            .filter(id -> id != null && !id.isEmpty())
            .map(id -> id.startsWith("d_") || id.startsWith("t_") ? id.substring(2) : id)
            .collect(Collectors.toList());
    if (rawIds.isEmpty()) {
      return Collections.emptyList();
    }
    List<Driver> drivers = dbService.getDrivers(databaseContext, rawIds);
    List<Team> teams = dbService.getTeams(databaseContext, rawIds);
    List<Team> allTeams = dbService.getAllTeams(databaseContext);
    List<RaceParticipant> participants = new ArrayList<>();
    for (String pid : participantIds) {
      if (pid != null && !pid.isEmpty()) {
        addParticipant(databaseContext, pid, drivers, teams, allTeams, participants);
      }
    }
    return participants;
  }

  private List<RaceParticipant> buildParticipants(
      List<String> participantIds,
      List<Driver> drivers,
      List<Team> teams,
      List<Team> allTeams,
      List<ParticipantCarChoice> carChoices) {
    Map<String, ParticipantCarChoice> choiceById = new HashMap<>();
    if (carChoices != null) {
      for (ParticipantCarChoice c : carChoices) {
        choiceById.put(c.getParticipantId(), c);
      }
    }
    List<RaceParticipant> participants = new ArrayList<>();
    for (String pid : participantIds) {
      int before = participants.size();
      addParticipant(databaseContext, pid, drivers, teams, allTeams, participants);
      if (participants.size() > before) {
        applyCarChoice(participants.get(participants.size() - 1), choiceById.get(pid));
      }
    }
    return participants;
  }

  /**
   * Cars stay in their lanes (#1210): the car picked for each lane, read from the Slotcar database.
   * One entry per track lane; an empty or unknown id leaves that lane without a car.
   */
  private List<Car> resolveLaneCars(List<String> laneCarIds, Track track) {
    int lanes = track.getLanes() != null ? track.getLanes().size() : 0;
    List<Car> cars = new ArrayList<>();
    for (int lane = 0; lane < lanes; lane++) {
      String id = lane < laneCarIds.size() ? laneCarIds.get(lane) : "";
      cars.add(
          id == null || id.isEmpty()
              ? null
              : DatabaseService.getInstance().getCar(databaseContext, id));
    }
    return cars;
  }

  /** The slotcar(s) picked for one roster entry (#1210), read from the Slotcar database. */
  private void applyCarChoice(RaceParticipant rp, ParticipantCarChoice choice) {
    if (choice == null) return;
    DatabaseService db = DatabaseService.getInstance();
    rp.setCarPerDriver(choice.getCarPerDriver());
    if (choice.getCarPerDriver()) {
      for (DriverCarChoice dc : choice.getDriverCarsList()) {
        rp.setDriverCar(dc.getDriverId(), db.getCar(databaseContext, dc.getCarId()));
      }
    } else {
      rp.setCar(db.getCar(databaseContext, choice.getCarId()));
    }
  }

  private static void addParticipant(
      DatabaseContext databaseContext,
      String pid,
      List<Driver> drivers,
      List<Team> teams,
      List<Team> allTeams,
      List<RaceParticipant> participants) {
    String rawId = pid.startsWith("d_") || pid.startsWith("t_") ? pid.substring(2) : pid;
    boolean isExplicitDriver = pid.startsWith("d_");
    boolean isExplicitTeam = pid.startsWith("t_");

    if (!isExplicitTeam) {
      Driver driver =
          drivers.stream().filter(d -> d.getEntityId().equals(rawId)).findFirst().orElse(null);
      if (driver != null) {
        Team driverTeam = null;
        if (!isExplicitDriver) {
          driverTeam =
              allTeams.stream()
                  .filter(t -> t.getDriverIds().contains(rawId))
                  .findFirst()
                  .orElse(null);
        }

        if (driverTeam != null) {
          participants.add(new RaceParticipant(driver, driverTeam));
        } else {
          participants.add(new RaceParticipant(driver));
        }
        return;
      }
    }

    if (!isExplicitDriver) {
      Team team =
          teams.stream().filter(t -> t.getEntityId().equals(rawId)).findFirst().orElse(null);
      if (team != null) {
        RaceParticipant rp = new RaceParticipant(team);
        List<Driver> teamDrivers =
            DatabaseService.getInstance().getDrivers(databaseContext, team.getDriverIds());
        rp.setTeamDrivers(teamDrivers);
        participants.add(rp);
      }
    }
  }

  private TaskResult startRuntimeRace(
      Race raceModel,
      List<RaceParticipant> participants,
      Track raceTrack,
      InitializeRaceRequest request) {
    com.antigravity.race.Race runtimeRace = null; // fqn-collision
    try {
      runtimeRace =
          new com.antigravity.race.Race.Builder() // fqn-collision
              .model(raceModel)
              .drivers(participants)
              .track(raceTrack)
              .databaseContext(databaseContext)
              .isDemoMode(request.getIsDemoMode())
              .demoConfig(request.getDemoConfig())
              .seasonEntityId(request.getSeasonId())
              .build();
      if (raceModel.isCarsStayInLanes()) {
        runtimeRace.setLaneCars(resolveLaneCars(request.getLaneCarIdsList(), raceTrack));
        // The first heat is prepared while the race is built, so take its snapshot again.
        runtimeRace.refreshCarSnapshots();
      }

      ClientSubscriptionManager.getInstance().setRace(runtimeRace);
      RacePredictionService.getInstance()
          .prepareForNewRace(
              databaseContext,
              raceModel.getEntityId(),
              runtimeRace.getDrivers(),
              request.getIsDemoMode());
      runtimeRace.init();

      logger.info(
          "Initialized race: name={}, id={}, isHotStart={}, startTime={}, autoStartTime={}, autoStartWarmupTime={}",
          runtimeRace.getRaceModel().getName(),
          runtimeRace.getRaceModel().getEntityId(),
          runtimeRace.getRaceModel().isHotStart(),
          runtimeRace.getRaceModel().getStartTime(),
          runtimeRace.getRaceModel().getAutoStartTime(),
          runtimeRace.getRaceModel().getAutoStartWarmupTime());
      AnalyticsService.getInstance().trackRaceStart(runtimeRace);

      RaceData raceDataSnapshot = runtimeRace.createSnapshot();
      runtimeRace.broadcast(raceDataSnapshot);
    } catch (IllegalArgumentException e) {
      logger.error("Validation failed during race initialization", e);
      if (runtimeRace != null) {
        runtimeRace.stop();
      }
      String errorCode = "UNKNOWN_ERROR";
      if (e.getMessage() != null && e.getMessage().contains("No custom rotations defined")) {
        errorCode = "NO_CUSTOM_ROTATIONS";
      } else if (e.getMessage() != null) {
        errorCode = e.getMessage();
      }
      InitializeRaceResponse response =
          InitializeRaceResponse.newBuilder().setSuccess(false).setErrorCode(errorCode).build();
      return TaskResult.success(response.toByteArray());
    } catch (Exception e) {
      logger.error("Failed to set or initialize race", e);
      if (runtimeRace != null) {
        runtimeRace.stop();
      }
      String errorCode = "INITIALIZATION_FAILED";
      if (e.getMessage() != null) {
        errorCode = e.getMessage();
      }
      InitializeRaceResponse response =
          InitializeRaceResponse.newBuilder().setSuccess(false).setErrorCode(errorCode).build();
      return TaskResult.success(response.toByteArray());
    }

    InitializeRaceResponse response = InitializeRaceResponse.newBuilder().setSuccess(true).build();
    return TaskResult.success(response.toByteArray());
  }

  public void startRace(Context ctx) {
    logger.info("ClientCommand received: start-race");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        logger.warn("startRace rejected: No active race found");
        ctx.status(404).result("No active race found");
        return;
      }

      if (race.getHardwareManager() != null && !race.getHardwareManager().canManualStart()) {
        logger.warn("startRace rejected: Manual start is not permitted for this track interface");
        StartRaceResponse response =
            StartRaceResponse.newBuilder()
                .setSuccess(false)
                .setMessage("Manual start is not permitted for this track interface")
                .build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
        return;
      }

      try {
        boolean success = race.startRace();
        if (!success) {
          boolean healthy =
              race.getHardwareManager() != null
                  && race.getHardwareManager().getProtocols() != null
                  && race.getHardwareManager().getProtocols().isHealthy();
          logger.warn(
              "startRace rejected: Race could not start (stopped={}, state={}, healthy={})",
              race.isStopped(),
              race.getState() != null ? race.getState().getClass().getSimpleName() : "null",
              healthy);
        }

        StartRaceResponse response =
            StartRaceResponse.newBuilder()
                .setSuccess(success)
                .setMessage(
                    success ? "Race started successfully" : "Track interface not connected.")
                .build();
        if (success) {
          ReplayLogger.logReplayCommand("startRace", null);
        }
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (IllegalStateException e) {
        StartRaceResponse response =
            StartRaceResponse.newBuilder().setSuccess(false).setMessage(e.getMessage()).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }

    } catch (Exception e) {
      logger.error("Error processing startRace", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void pauseRace(Context ctx) {
    logger.info("ClientCommand received: pause-race");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      if (race.getHardwareManager() != null && !race.getHardwareManager().canManualPause()) {
        logger.warn("pauseRace rejected: Manual pause is not permitted for this track interface");
        PauseRaceResponse response =
            PauseRaceResponse.newBuilder()
                .setSuccess(false)
                .setMessage("Manual pause is not permitted for this track interface")
                .build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
        return;
      }

      try {
        byte[] body = ctx.bodyAsBytes();
        boolean trackCall = body != null && PauseRaceRequest.parseFrom(body).getTrackCall();
        if (trackCall) {
          RaceHardwareEventHandler.handleTrackCall(race);
        } else {
          race.pauseRace();
        }

        PauseRaceResponse response =
            PauseRaceResponse.newBuilder()
                .setSuccess(true)
                .setMessage(trackCall ? "Track call processed" : "Race paused successfully")
                .build();
        ReplayLogger.logReplayCommand(trackCall ? "trackCall" : "pauseRace", null);
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (IllegalStateException e) {
        PauseRaceResponse response =
            PauseRaceResponse.newBuilder().setSuccess(false).setMessage(e.getMessage()).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }
    } catch (Exception e) {
      logger.error("Error processing pauseRace", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void endRace(Context ctx) {
    logger.info("ClientCommand received: end-race");
    try {
      EndRaceRequest.parseFrom(ctx.bodyAsBytes());
      logger.info("End race requested via HTTP API.");
      ClientSubscriptionManager.getInstance().forceStopRace();

      EndRaceResponse response =
          EndRaceResponse.newBuilder()
              .setSuccess(true)
              .setMessage("Race ended successfully")
              .build();
      ReplayLogger.logReplayCommand("endRace", null);
      ctx.contentType("application/octet-stream").result(response.toByteArray());
    } catch (Exception e) {
      logger.error("Error processing endRace", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void abortTimers(Context ctx) {
    logger.info("ClientCommand received: abort-timers");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      if (race.getState() != null
          && (!(race.getState() instanceof RaceOver)
              || race.getAutoAdvanceRemaining() > 0
              || EventExecutionManager.getInstance().getAutoAdvanceRemainingSeconds() > 0)) {
        if (!(race.getState() instanceof RaceOver)) {
          race.clearAutoTimers();
        }
        race.pauseRace();
      } else {
        race.clearAutoTimers();
        race.broadcast(race.createSnapshot());
      }

      ctx.status(200);
      PauseRaceResponse response =
          PauseRaceResponse.newBuilder()
              .setSuccess(true)
              .setMessage("Timers aborted successfully")
              .build();
      ctx.contentType("application/octet-stream").result(response.toByteArray());
    } catch (Exception e) {
      logger.error("Error processing abortTimers", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void nextHeat(Context ctx) {
    logger.info("ClientCommand received: next-heat");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      try {
        if (race.getState() instanceof com.antigravity.race.states.HeatOver) { // fqn-collision
          race.clearAutoTimers();
        }
        race.moveToNextHeat();
        ClientSubscriptionManager.getInstance().autoSave(race);

        NextHeatResponse response =
            NextHeatResponse.newBuilder()
                .setSuccess(true)
                .setMessage("Moved to next heat successfully")
                .build();
        ReplayLogger.logReplayCommand("nextHeat", null);
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (Exception e) {
        NextHeatResponse response =
            NextHeatResponse.newBuilder().setSuccess(false).setMessage(e.getMessage()).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }
    } catch (Exception e) {
      logger.error("Error processing nextHeat", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void restartHeat(Context ctx) {
    logger.info("ClientCommand received: restart-heat");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      if (race.getHardwareManager() != null && !race.getHardwareManager().canManualRestart()) {
        logger.warn(
            "restartHeat rejected: Manual restart is not permitted for this track interface");
        RestartHeatResponse response =
            RestartHeatResponse.newBuilder()
                .setSuccess(false)
                .setMessage("Manual restart is not permitted for this track interface")
                .build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
        return;
      }

      try {
        race.restartHeat();
        ClientSubscriptionManager.getInstance().autoSave(race);

        RestartHeatResponse response =
            RestartHeatResponse.newBuilder()
                .setSuccess(true)
                .setMessage("Heat restarted successfully")
                .build();
        ReplayLogger.logReplayCommand("restartHeat", null);
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (IllegalStateException e) {
        RestartHeatResponse response =
            RestartHeatResponse.newBuilder().setSuccess(false).setMessage(e.getMessage()).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }
    } catch (Exception e) {
      logger.error("Error processing restartHeat", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void skipHeat(Context ctx) {
    logger.info("ClientCommand received: skip-heat");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      try {
        race.skipHeat();
        ClientSubscriptionManager.getInstance().autoSave(race);

        SkipHeatResponse response =
            SkipHeatResponse.newBuilder()
                .setSuccess(true)
                .setMessage("Heat skipped successfully")
                .build();
        ReplayLogger.logReplayCommand("skipHeat", null);
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (IllegalStateException e) {
        SkipHeatResponse response =
            SkipHeatResponse.newBuilder().setSuccess(false).setMessage(e.getMessage()).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }
    } catch (Exception e) {
      logger.error("Error processing skipHeat", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void skipRace(Context ctx) {
    logger.info("ClientCommand received: skip-race");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      if (race.getState() instanceof RaceOver) {
        SkipRaceResponse response =
            SkipRaceResponse.newBuilder()
                .setSuccess(false)
                .setMessage("Race is already over")
                .build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
        return;
      }

      try {
        race.skipRace();
        ClientSubscriptionManager.getInstance().autoSave(race);

        SkipRaceResponse response =
            SkipRaceResponse.newBuilder()
                .setSuccess(true)
                .setMessage("Race skipped successfully")
                .build();
        ReplayLogger.logReplayCommand("skipRace", null);
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (IllegalStateException e) {
        SkipRaceResponse response =
            SkipRaceResponse.newBuilder().setSuccess(false).setMessage(e.getMessage()).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }
    } catch (Exception e) {
      logger.error("Error processing skipRace", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void deferHeat(Context ctx) {
    logger.info("ClientCommand received: defer-heat");
    ReplayLogger.logReplayCommand("deferHeat", null);
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      try {
        race.deferHeat();
        ClientSubscriptionManager.getInstance().autoSave(race);

        DeferHeatResponse response = DeferHeatResponse.newBuilder().setSuccess(true).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      } catch (IllegalStateException e) {
        DeferHeatResponse response = DeferHeatResponse.newBuilder().setSuccess(false).build();
        ctx.contentType("application/octet-stream").result(response.toByteArray());
      }
    } catch (Exception e) {
      logger.error("Error processing deferHeat", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void modifyHeats(Context ctx) {
    try {
      ModifyHeatsRequest request = ModifyHeatsRequest.parseFrom(ctx.bodyAsBytes());
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      ModifyHeatsResponse response = race.modifyHeats(request);
      ReplayLogger.logReplayCommand(
          "modifyHeats",
          ReplayLogger.mapOf(
              "requestBase64", Base64.getEncoder().encodeToString(request.toByteArray())));
      ctx.contentType("application/octet-stream").result(response.toByteArray());
    } catch (Exception e) {
      logger.error("Error modifying heats", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void regenerateHeats(Context ctx) {
    try {
      RegenerateHeatsRequest request = RegenerateHeatsRequest.parseFrom(ctx.bodyAsBytes());
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }

      RegenerateHeatsResponse response = race.regenerateHeats(request);
      ReplayLogger.logReplayCommand(
          "regenerateHeats",
          ReplayLogger.mapOf(
              "requestBase64", Base64.getEncoder().encodeToString(request.toByteArray())));
      ctx.contentType("application/octet-stream").result(response.toByteArray());
    } catch (Exception e) {
      logger.error("Error regenerating heats", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void openModifyHeats(Context ctx) {
    logger.info("ClientCommand received: open-modify-heats");
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race != null) {
        race.setModifyHeatsOpen(true);
      }
      ctx.status(200).result("OK");
    } catch (Exception e) {
      logger.error("Error opening modify heats", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void finalizeModifyHeats(Context ctx) {
    try {
      com.antigravity.race.Race race = // fqn-collision
          ClientSubscriptionManager.getInstance().getRace(); // fqn-collision
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }
      race.setModifyHeatsOpen(false);

      boolean allStarted = !race.getHeats().isEmpty();
      Heat firstUnstarted = null;
      for (Heat h : race.getHeats()) {
        if (!h.isStarted()) {
          allStarted = false;
          if (firstUnstarted == null) {
            firstUnstarted = h;
          }
        }
      }

      if (allStarted && !(race.getState() instanceof RaceOver)) {
        race.changeState(new RaceOver());
      } else if (race.getCurrentHeat() != null
          && race.getCurrentHeat().isStarted()
          && race.getState() instanceof NotStarted) {
        if (firstUnstarted != null) {
          race.setCurrentHeat(firstUnstarted);
          race.broadcast(race.createSnapshot());
        } else {
          race.changeState(new RaceOver());
        }
      }
      ReplayLogger.logReplayCommand("finalizeModifyHeats", null);
      ctx.status(200).result("OK");
    } catch (Exception e) {
      logger.error("Error finalizing modify heats", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }

  public void getRaceGraphData(Context ctx) {
    try {
      String historyId = ctx.queryParam("historyId");
      com.antigravity.race.Race race = null; // fqn-collision
      if (historyId != null && !historyId.trim().isEmpty()) {
        boolean isDemo = Boolean.parseBoolean(String.valueOf(ctx.queryParam("isDemo")));
        DatabaseService dbService = DatabaseService.getInstance();
        com.antigravity.models.RaceHistoryRecord record = // fqn-collision
            dbService.getRaceHistoryById(databaseContext, historyId.trim(), isDemo);
        if (record == null) {
          record = dbService.getRaceHistoryById(databaseContext, historyId.trim(), !isDemo);
        }
        if (record != null) {
          race = dbService.buildRuntimeRaceFromHistory(databaseContext, record);
        }
      } else {
        race = ClientSubscriptionManager.getInstance().getRace();
      }
      if (race == null) {
        ctx.status(404).result("No active race found");
        return;
      }
      String heatParam = ctx.queryParam("heatIndex");
      RaceGraphData data;
      synchronized (race) {
        if (heatParam != null && !heatParam.trim().isEmpty()) {
          int heatIndex = Integer.parseInt(heatParam.trim());
          data =
              heatIndex >= 0
                  ? RaceGraphCalculator.calculateHeatGraph(race, heatIndex)
                  : RaceGraphCalculator.calculateRaceGraph(race);
        } else {
          data = RaceGraphCalculator.calculateRaceGraph(race);
        }
      }
      ctx.json(data);
    } catch (NumberFormatException e) {
      ctx.status(400).result("Invalid heatIndex parameter");
    } catch (Exception e) {
      logger.error("Error computing race graph data", e);
      ctx.status(500).result("Internal Server Error: " + e.getMessage());
    }
  }
}
