package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomHeat;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.Driver;
import com.antigravity.models.GroupOptions;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.Lane;
import com.antigravity.models.OverallScoring;
import com.antigravity.models.Race;
import com.antigravity.models.RaceCompatibility;
import com.antigravity.models.Track;
import com.antigravity.proto.AssetMessage;
import com.antigravity.race.ClientSubscriptionManager;
import com.antigravity.race.DriverHeatData;
import com.antigravity.race.Heat;
import com.antigravity.race.PracticeSessions;
import com.antigravity.race.RaceParticipant;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
import com.antigravity.service.DatabaseService;
import com.antigravity.service.RaceCompatibilityEvaluator;
import com.antigravity.util.GlobalIds;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class RaceHeatTaskHandler {

  private static final Logger logger = LoggerFactory.getLogger(RaceHeatTaskHandler.class);
  private final DatabaseContext databaseContext;
  private final SqliteRepository<Race> raceRepository;
  private final SqliteRepository<Track> trackRepository;
  private final RaceCompatibilityEvaluator compatibilityEvaluator;

  public RaceHeatTaskHandler(DatabaseContext databaseContext, Javalin app) {
    this.databaseContext = databaseContext;
    this.raceRepository = new SqliteRepository<>(databaseContext, "races", Race.class);
    this.trackRepository = new SqliteRepository<>(databaseContext, "tracks", Track.class);
    this.compatibilityEvaluator = new RaceCompatibilityEvaluator();

    app.get("/api/races", this::getRaces, Role.VIEWER);
    app.post("/api/races", this::handleCreateRace, Role.DIRECTOR);
    app.post("/api/races/{id}/copy", this::handleCopyRace, Role.DIRECTOR);
    app.put("/api/races/{id}", this::handleUpdateRace, Role.DIRECTOR);
    app.delete("/api/races/{id}", this::handleDeleteRace, Role.DIRECTOR);
    app.post("/api/races/{id}/reset-records", this::handleResetRace, Role.ADMIN);
    app.post("/api/races/{id}/generate-heats", this::generateHeats, Role.DIRECTOR);
    app.post("/api/heats/preview", this::previewHeats, Role.DIRECTOR);
    new RaceConfigExportImportHandler(databaseContext, raceRepository, app);
  }

  public void getRaces(Context ctx) {
    List<Race> races = raceRepository.findAll();
    Map<String, String> rawJsons = raceRepository.findAllRawJson();

    List<DatabaseTaskHandler.RaceResponse> response = new ArrayList<>();
    for (Race race : races) {
      Track track = trackRepository.findByEntityId(race.getTrackEntityId());
      String rawJson = rawJsons.get(race.getEntityId());
      RaceCompatibility compat = compatibilityEvaluator.evaluate(race, rawJson);
      response.add(new DatabaseTaskHandler.RaceResponse(race, track, compat));
    }
    ctx.json(response);
  }

  public void handleCreateRace(Context ctx) {
    try {
      Race race = DatabaseHandlerUtils.bodyAsClassWithId(ctx.body(), Race.class);
      try {
        validateRace(race);
        Race created = createRace(race);
        ctx.status(201).json(created);
      } catch (IllegalArgumentException e) {
        ctx.status(400).result(e.getMessage());
      }
    } catch (Exception e) {
      logger.error("Error creating race", e);
      ctx.status(500).result("Error creating race: " + e.getMessage());
    }
  }

  public Race createRace(Race race) {
    validateRace(race);
    final String raceName = race.getName();
    boolean existing =
        raceRepository.findAll().stream()
            .anyMatch(
                r ->
                    r.getName() != null
                        && raceName != null
                        && r.getName().trim().equalsIgnoreCase(raceName.trim()));
    if (existing) {
      throw new IllegalArgumentException("Race name already exists");
    }

    if (race.getEntityId() == null
        || race.getEntityId().isEmpty()
        || "new".equals(race.getEntityId())) {
      String nextId = GlobalIds.newUid();
      race = new Race.Builder().from(race).withEntityId(nextId).withId(null).build();
    }
    raceRepository.insert(race);
    if (race.isPractice() || "Practice".equalsIgnoreCase(race.getName())) {
      databaseContext.clearDefaultArtifactDeleted("race", "Practice");
    }
    if ("Fuel Race".equalsIgnoreCase(race.getName())) {
      databaseContext.clearDefaultArtifactDeleted("race", "Fuel Race");
    }
    return race;
  }

  public void handleUpdateRace(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      String existingRawJson = raceRepository.findRawJsonByEntityId(id);
      if (existingRawJson != null) {
        Race existingRace = raceRepository.findByEntityId(id);
        RaceCompatibility compat = compatibilityEvaluator.evaluate(existingRace, existingRawJson);
        if (compat.isReadOnly()) {
          ctx.status(400)
              .result(
                  "Race is read-only because it contains features from a newer version. Please duplicate the race to make an editable copy.");
          return;
        }
      }
      String body = ctx.body();
      Race race = DatabaseHandlerUtils.bodyAsClassWithId(body, Race.class);
      try {
        validateRace(race);
        Race updated = updateRace(id, race);
        ctx.json(updated);
      } catch (IllegalArgumentException e) {
        if ("Race not found".equals(e.getMessage())) {
          ctx.status(404).result(e.getMessage());
        } else {
          ctx.status(400).result(e.getMessage());
        }
      }
    } catch (Exception e) {
      logger.error("Error updating race", e);
      ctx.status(500).result("Error updating race: " + e.getMessage());
    }
  }

  public void handleCopyRace(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      String rawJson = raceRepository.findRawJsonByEntityId(id);
      if (rawJson == null) {
        ctx.status(404).result("Race not found");
        return;
      }
      Race origRace = raceRepository.findByEntityId(id);
      String baseName = null;
      if (origRace != null && origRace.getName() != null) {
        baseName = origRace.getName();
      } else {
        try {
          com.fasterxml.jackson.databind.JsonNode rawTree =
              new com.fasterxml.jackson.databind.ObjectMapper().readTree(rawJson);
          if (rawTree.has("name")) {
            baseName = rawTree.get("name").asText();
          }
        } catch (Exception ignored) {
        }
      }
      if (baseName == null || baseName.trim().isEmpty()) {
        baseName = "Race";
      }
      String uniqueName = generateUniqueCopyName(baseName);
      String nextId = GlobalIds.newUid();
      String copyJson =
          compatibilityEvaluator.createCompatibleCopyJson(rawJson, uniqueName, nextId);
      Race created = DatabaseHandlerUtils.bodyAsClassWithId(copyJson, Race.class);
      raceRepository.insert(created);
      Track track = trackRepository.findByEntityId(created.getTrackEntityId());
      RaceCompatibility copyCompat = compatibilityEvaluator.evaluate(created, copyJson);
      ctx.status(201).json(new DatabaseTaskHandler.RaceResponse(created, track, copyCompat));
    } catch (Exception e) {
      logger.error("Error copying race", e);
      ctx.status(500).result("Error copying race: " + e.getMessage());
    }
  }

  private String generateUniqueCopyName(String baseName) {
    String candidate = baseName + " (Copy)";
    List<Race> existing = raceRepository.findAll();
    Set<String> names = new HashSet<>();
    for (Race r : existing) {
      if (r.getName() != null) {
        names.add(r.getName().trim().toLowerCase());
      }
    }
    if (!names.contains(candidate.trim().toLowerCase())) {
      return candidate;
    }
    int counter = 2;
    while (names.contains((baseName + " (Copy " + counter + ")").trim().toLowerCase())) {
      counter++;
    }
    return baseName + " (Copy " + counter + ")";
  }

  public Race updateRace(String id, Race race) {
    validateRace(race);
    final String updateRaceName = race.getName();
    boolean existing =
        raceRepository.findAll().stream()
            .anyMatch(
                r ->
                    !id.equals(r.getEntityId())
                        && r.getName() != null
                        && updateRaceName != null
                        && r.getName().trim().equalsIgnoreCase(updateRaceName.trim()));

    if (existing) {
      throw new IllegalArgumentException("Race name already exists");
    }

    race = new Race.Builder().from(race).withEntityId(id).withId(null).build();
    raceRepository.replace(id, race);
    return race;
  }

  public void handleDeleteRace(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      try {
        deleteRace(id);
        ctx.status(204);
      } catch (IllegalArgumentException e) {
        ctx.status(404).result(e.getMessage());
      }
    } catch (Exception e) {
      logger.error("Error deleting race", e);
      ctx.status(500).result("Error deleting race: " + e.getMessage());
    }
  }

  public void deleteRace(String id) {
    Race race = raceRepository.findByEntityId(id);
    DatabaseService.getInstance().deleteAllRaceData(databaseContext, id);
    raceRepository.delete(id);
    if (race != null) {
      if (race.isPractice() || "Practice".equalsIgnoreCase(race.getName())) {
        databaseContext.markDefaultArtifactDeleted("race", "Practice");
      }
      if ("Fuel Race".equalsIgnoreCase(race.getName())) {
        databaseContext.markDefaultArtifactDeleted("race", "Fuel Race");
      }
    }
  }

  public void handleResetRace(Context ctx) {
    try {
      String id = ctx.pathParam("id");
      Race race = raceRepository.findByEntityId(id);
      if (race == null) {
        ctx.status(404).result("Race not found");
        return;
      }
      resetRace(id);
      ctx.status(204);
    } catch (Exception e) {
      logger.error("Error resetting race", e);
      ctx.status(500).result("Error resetting race: " + e.getMessage());
    }
  }

  public void resetRace(String id) {
    DatabaseService.getInstance().resetRaceData(databaseContext, id);
    com.antigravity.race.Race activeRace = // fqn-collision
        ClientSubscriptionManager.getInstance().getRace();
    if (activeRace != null
        && activeRace.getRaceModel() != null
        && id.equals(activeRace.getRaceModel().getEntityId())) {
      activeRace.resetRecords();
    }
  }

  public void generateHeats(Context ctx) {
    String raceId = ctx.pathParam("id");
    Map<String, Number> body = ctx.bodyAsClass(Map.class);
    Number driverCountNum = body.get("driverCount");
    int driverCount = driverCountNum != null ? driverCountNum.intValue() : 0;

    if (driverCount <= 0) {
      ctx.status(400).result("driverCount must be greater than 0");
      return;
    }

    Race race = raceRepository.findByEntityId(raceId);
    if (race == null) {
      ctx.status(404).result("Race not found");
      return;
    }

    Track track = trackRepository.findByEntityId(race.getTrackEntityId());
    if (track == null) {
      ctx.status(404).result("Track not found for race");
      return;
    }

    List<RaceParticipant> mockDrivers = buildMockDrivers(driverCount);

    com.antigravity.race.Race tempRace = // fqn-collision
        new com.antigravity.race.Race.Builder() // fqn-collision
            .model(race)
            .drivers(mockDrivers)
            .track(track)
            .databaseContext(databaseContext)
            .skipHardwareInterface(true)
            .ephemeral(true)
            .build();

    List<Map<String, Object>> heatList = formatHeatList(tempRace.getHeats(), track);

    Map<String, Object> response = new HashMap<>();
    response.put("heats", heatList);
    ctx.json(response);

    tempRace.stop();
  }

  @SuppressWarnings("unchecked")
  public void previewHeats(Context ctx) {
    Map<String, Object> body = ctx.bodyAsClass(Map.class);
    Number driverCountNum = (Number) body.get("driverCount");
    int driverCount = driverCountNum != null ? driverCountNum.intValue() : 0;
    String trackId = (String) body.get("trackId");
    String rotationType = (String) body.get("rotationType");
    logger.debug("previewHeats: body={}", body);

    if (driverCount <= 0) {
      ctx.status(400).result("driverCount must be greater than 0");
      return;
    }

    if (trackId == null || trackId.isEmpty()) {
      ctx.status(400).result("trackId is required");
      return;
    }

    if (rotationType == null || rotationType.isEmpty()) {
      ctx.status(400).result("rotationType is required");
      return;
    }

    Track track = trackRepository.findByEntityId(trackId);
    if (track == null) {
      ctx.status(404).result("Track not found");
      return;
    }

    String customRotationAssetId = (String) body.get("custom_rotation_asset_id");
    if (customRotationAssetId == null) {
      customRotationAssetId = (String) body.get("customRotationAssetId");
    }

    int numLanes = track.getLanes() != null ? track.getLanes().size() : 0;
    Number stepUpNum = (Number) body.get("stepUp");
    if (stepUpNum == null) {
      stepUpNum = (Number) body.get("step_up");
    }
    int stepUp = stepUpNum != null ? stepUpNum.intValue() : 0;
    int maxStepUp = Math.max(0, numLanes - 1);
    if (stepUp < 0 || stepUp > maxStepUp) {
      ctx.status(400)
          .result(
              "Step-up count ("
                  + stepUp
                  + ") cannot exceed track lane count minus 1 ("
                  + maxStepUp
                  + ")");
      return;
    }

    List<CustomRotation> customRotations =
        resolveCustomRotationsFromBody(body, customRotationAssetId, numLanes);

    HeatRotationType rotationTypeEnum;
    try {
      rotationTypeEnum = HeatRotationType.valueOf(rotationType);
      if (rotationTypeEnum == HeatRotationType.CustomRoundRobin) {
        List<Integer> customSeq = (List<Integer>) body.get("customRotationSequence");
        if (customSeq == null) {
          customSeq = (List<Integer>) body.get("custom_rotation_sequence");
        }
        String error = validateCustomRoundRobinSequence(customSeq, track);
        if (error != null) {
          ctx.status(400).result(error);
          return;
        }
      }
    } catch (IllegalArgumentException e) {
      ctx.status(400).result("Invalid rotation type: " + rotationType);
      return;
    }

    Race tempRaceConfig = buildPreviewRaceConfig(body, trackId, rotationTypeEnum);
    List<RaceParticipant> mockDrivers = buildMockDrivers(driverCount);

    com.antigravity.race.Race tempRace = // fqn-collision
        new com.antigravity.race.Race.Builder() // fqn-collision
            .model(tempRaceConfig)
            .customRotations(customRotations)
            .drivers(mockDrivers)
            .track(track)
            .skipHardwareInterface(true)
            .ephemeral(true)
            .build();

    List<Map<String, Object>> heatList = formatHeatList(tempRace.getHeats(), track);

    Map<String, Object> response = new HashMap<>();
    response.put("heats", heatList);
    ctx.json(response);

    tempRace.stop();
  }

  @SuppressWarnings("unchecked")
  private Race buildPreviewRaceConfig(
      Map<String, Object> body, String trackId, HeatRotationType rotationTypeEnum) {
    Number soloLaneIndexNum = (Number) body.get("soloLaneIndex");
    int soloLaneIndex = soloLaneIndexNum != null ? soloLaneIndexNum.intValue() : 0;
    List<Integer> customRotationSequence = (List<Integer>) body.get("customRotationSequence");
    if (customRotationSequence == null) {
      customRotationSequence = (List<Integer>) body.get("custom_rotation_sequence");
    }

    String customRotationAssetId = (String) body.get("custom_rotation_asset_id");
    if (customRotationAssetId == null) {
      customRotationAssetId = (String) body.get("customRotationAssetId");
    }

    Number heatTimesThroughNum = (Number) body.get("heatTimesThrough");
    if (heatTimesThroughNum == null) {
      heatTimesThroughNum = (Number) body.get("heat_times_through");
    }
    int heatTimesThrough = heatTimesThroughNum != null ? heatTimesThroughNum.intValue() : 1;

    Object infiniteObj = body.get("infiniteTimesThrough");
    if (infiniteObj == null) {
      infiniteObj = body.get("infinite_times_through");
    }
    boolean infiniteTimesThrough =
        infiniteObj instanceof Boolean ? (Boolean) infiniteObj : heatTimesThrough <= 0;

    Boolean reverseHeats = (Boolean) body.get("reverseHeats");
    if (reverseHeats == null) {
      reverseHeats = (Boolean) body.get("reverse_heats");
    }
    boolean reverseHeatsBool = reverseHeats != null ? reverseHeats : false;

    Number stepUpNum = (Number) body.get("stepUp");
    if (stepUpNum == null) {
      stepUpNum = (Number) body.get("step_up");
    }
    int stepUp = stepUpNum != null ? stepUpNum.intValue() : 0;

    GroupOptions groupOptions = parseGroupOptionsFromBody(body);

    Object dlsRaw = body.get("driver_lane_selection");
    if (dlsRaw == null) {
      dlsRaw = body.get("driverLaneSelection");
    }
    boolean dls = false;
    if (dlsRaw instanceof Boolean) {
      dls = (Boolean) dlsRaw;
    } else if (dlsRaw instanceof String) {
      String s = ((String) dlsRaw).trim().toUpperCase();
      dls = !s.isEmpty() && !"NONE".equals(s) && !"FALSE".equals(s) && !"0".equals(s);
    }

    // A practice without an end is one heat, however many drivers there are (#471).
    boolean openPractice = Boolean.TRUE.equals(body.get("openPractice"));
    return new Race.Builder()
        .withName("Preview")
        .withTrackEntityId(trackId)
        .withHeatRotationType(rotationTypeEnum)
        .withHeatScoring(
            new HeatScoring(
                openPractice ? HeatScoring.FinishMethod.Timed : HeatScoring.FinishMethod.Lap,
                openPractice ? 0 : 10,
                HeatScoring.HeatRanking.LAP_COUNT,
                HeatScoring.HeatRankingTiebreaker.FASTEST_LAP_TIME))
        .withOverallScoring(new OverallScoring())
        .withAutoAdvanceTime(0.0)
        .withAutoStartTime(0.0)
        .withAutoAdvanceWarmupTime(0.0)
        .withAutoStartWarmupTime(0.0)
        .withSoloLaneIndex(soloLaneIndex)
        .withCustomRotationSequence(customRotationSequence)
        .withCustomRotationAssetId(customRotationAssetId)
        .withHeatTimesThrough(heatTimesThrough)
        .withInfiniteTimesThrough(infiniteTimesThrough)
        .withPractice(Boolean.TRUE.equals(body.get("practice")))
        .withReverseHeats(reverseHeatsBool)
        .withGroupOptions(groupOptions)
        .withStepUp(stepUp)
        .withDriverLaneSelection(dls)
        .build();
  }

  private List<RaceParticipant> buildMockDrivers(int driverCount) {
    List<RaceParticipant> mockDrivers = new ArrayList<>();
    for (int i = 0; i < driverCount; i++) {
      // With an id, or a practice takes them for no drivers at all.
      String name = "Driver " + (i + 1);
      Driver mockDriver = new Driver(name, name, "preview_" + (i + 1), null);
      mockDrivers.add(new RaceParticipant(mockDriver));
    }
    return mockDrivers;
  }

  private List<Map<String, Object>> formatHeatList(List<Heat> heats, Track track) {
    List<Map<String, Object>> heatList = new ArrayList<>();
    for (Heat heat : heats) {
      Map<String, Object> heatMap = new HashMap<>();
      heatMap.put("heatNumber", heat.getHeatNumber());
      heatMap.put("group", heat.getGroup());
      heatMap.put("step", heat.getStep());
      heatMap.put("isStepUpBoundary", heat.isStepUpBoundary());

      List<Map<String, Object>> lanes = new ArrayList<>();
      List<DriverHeatData> drivers = heat.getDrivers();
      for (int laneIdx = 0; laneIdx < drivers.size(); laneIdx++) {
        DriverHeatData driverData = drivers.get(laneIdx);
        Map<String, Object> laneMap = new HashMap<>();
        laneMap.put("laneNumber", laneIdx + 1);
        boolean isStepUp =
            driverData.isStepUpLane()
                || (driverData.getDriver() != null && driverData.getDriver().isStepUp());
        laneMap.put("isStepUp", isStepUp);
        if (isStepUp) {
          laneMap.put("stepUpIndex", driverData.getStepUpLaneIndex());
          laneMap.put("driverNumber", -1);
        } else {
          boolean nobody =
              driverData.getDriver() == null
                  || PracticeSessions.isLanePlaceholder(driverData.getActualDriver());
          laneMap.put("driverNumber", nobody ? 0 : driverData.getDriver().getSeed());
        }

        if (laneIdx < track.getLanes().size()) {
          Lane lane = track.getLanes().get(laneIdx);
          laneMap.put("backgroundColor", lane.getBackground_color());
          laneMap.put("foregroundColor", lane.getForeground_color());
        }

        lanes.add(laneMap);
      }
      heatMap.put("lanes", lanes);
      heatList.add(heatMap);
    }
    return heatList;
  }

  @SuppressWarnings("unchecked")
  private List<CustomRotation> resolveCustomRotationsFromBody(
      Map<String, Object> body, String customRotationAssetId, int numLanes) {
    if (customRotationAssetId != null && !customRotationAssetId.isEmpty()) {
      List<CustomRotation> rotations = resolveCustomRotations(customRotationAssetId, numLanes);
      if (rotations != null && !rotations.isEmpty()) {
        return rotations;
      }
    }
    String customRotationAssetName = (String) body.get("custom_rotation_asset_name");
    if (customRotationAssetName == null) {
      customRotationAssetName = (String) body.get("customRotationAssetName");
    }
    if (customRotationAssetName != null && !customRotationAssetName.isEmpty()) {
      List<CustomRotation> rotations = resolveCustomRotations(customRotationAssetName, numLanes);
      if (rotations != null && !rotations.isEmpty()) {
        return rotations;
      }
    }
    if (numLanes > 0) {
      List<CustomRotation> rotations = resolveCustomRotations(null, numLanes);
      if (rotations != null && !rotations.isEmpty()) {
        return rotations;
      }
    }
    List<Map<String, Object>> customRotationsRaw =
        (List<Map<String, Object>>) body.get("custom_rotations");
    if (customRotationsRaw == null) {
      customRotationsRaw = (List<Map<String, Object>>) body.get("customRotations");
    }
    return customRotationsRaw != null ? parseCustomRotations(customRotationsRaw) : null;
  }

  private String validateCustomRoundRobinSequence(
      List<Integer> customRotationSequence, Track track) {
    if (customRotationSequence == null || customRotationSequence.isEmpty()) {
      return "Custom rotation sequence is required";
    }
    int numLanes = track.getLanes().size();
    Set<Integer> uniqueLanes = new HashSet<>();
    for (Integer lane : customRotationSequence) {
      if (lane == null || lane < 0) {
        return "Lane numbers must be greater than or equal to 0 and not null";
      }
      if (lane > numLanes) {
        return "Lane number " + lane + " exceeds track lane count (" + numLanes + ")";
      }
      if (lane > 0 && !uniqueLanes.add(lane)) {
        return "Lane number " + lane + " appears more than once in rotation sequence";
      }
    }
    return null;
  }

  @SuppressWarnings("unchecked")
  private GroupOptions parseGroupOptionsFromBody(Map<String, Object> body) {
    Map<String, Object> groupOptionsMap = (Map<String, Object>) body.get("groupOptions");
    if (groupOptionsMap == null) {
      groupOptionsMap = (Map<String, Object>) body.get("group_options");
    }
    if (groupOptionsMap == null) {
      return null;
    }
    Boolean enabled = (Boolean) groupOptionsMap.get("enabled");
    Number maxGroupsNum = (Number) groupOptionsMap.get("max_groups");
    if (maxGroupsNum == null) {
      maxGroupsNum = (Number) groupOptionsMap.get("maxGroups");
    }
    Integer maxGroups = maxGroupsNum != null ? maxGroupsNum.intValue() : null;
    Boolean balance = (Boolean) groupOptionsMap.get("balance");
    Boolean allowEmpty = (Boolean) groupOptionsMap.get("allow_empty_lanes");
    if (allowEmpty == null) {
      allowEmpty = (Boolean) groupOptionsMap.get("allowEmptyLanes");
    }
    Boolean forceMultiple = (Boolean) groupOptionsMap.get("force_multiple_of_max");
    if (forceMultiple == null) {
      forceMultiple = (Boolean) groupOptionsMap.get("forceMultipleOfMax");
    }
    Boolean rotateHeats = (Boolean) groupOptionsMap.get("rotate_group_heats");
    if (rotateHeats == null) {
      rotateHeats = (Boolean) groupOptionsMap.get("rotateGroupHeats");
    }
    Number minAdvancingNum = (Number) groupOptionsMap.get("min_advancing");
    if (minAdvancingNum == null) {
      minAdvancingNum = (Number) groupOptionsMap.get("minAdvancing");
    }
    Integer minAdvancing = minAdvancingNum != null ? minAdvancingNum.intValue() : 0;
    List<String> names = (List<String>) groupOptionsMap.get("names");
    if (names == null) {
      names = (List<String>) groupOptionsMap.get("group_names");
    }
    return new GroupOptions(
        enabled, maxGroups, balance, allowEmpty, forceMultiple, rotateHeats, minAdvancing, names);
  }

  public void validateRace(Race race) {
    if (race == null) {
      return;
    }
    if (race.getHeatScoring() != null && race.getHeatScoring().getAllowFinishDnfTime() < 0) {
      throw new IllegalArgumentException("Allow finish DNF time cannot be negative");
    }
    validateStepUp(race);
    if (race.getHeatRotationType() == HeatRotationType.CustomRoundRobin) {
      validateCustomRoundRobin(race);
    } else if (race.getHeatRotationType() == HeatRotationType.Custom) {
      validateCustomRotation(race);
    }
  }

  private void validateStepUp(Race race) {
    if (race.getStepUp() < 0) {
      throw new IllegalArgumentException("Step-up count cannot be negative");
    }
    if (race.getStepUp() > 0) {
      Track track =
          trackRepository != null ? trackRepository.findByEntityId(race.getTrackEntityId()) : null;
      int numLanes = track != null && track.getLanes() != null ? track.getLanes().size() : 0;
      int maxStepUp = Math.max(0, numLanes - 1);
      if (race.getStepUp() > maxStepUp) {
        throw new IllegalArgumentException(
            "Step-up count ("
                + race.getStepUp()
                + ") cannot exceed track lane count minus 1 ("
                + maxStepUp
                + ")");
      }
    }
  }

  private void validateCustomRoundRobin(Race race) {
    List<Integer> seq = race.getCustomRotationSequence();
    if (seq == null || seq.isEmpty()) {
      throw new IllegalArgumentException("Custom rotation sequence is required");
    }
    Track track = trackRepository.findByEntityId(race.getTrackEntityId());
    int numLanes = track != null ? track.getLanes().size() : Integer.MAX_VALUE;

    Set<Integer> uniqueLanes = new HashSet<>();
    for (Integer lane : seq) {
      if (lane == null || lane < 0) {
        throw new IllegalArgumentException(
            "Lane numbers must be greater than or equal to 0 and not null");
      }
      if (lane > numLanes) {
        throw new IllegalArgumentException(
            "Lane number " + lane + " exceeds track lane count (" + numLanes + ")");
      }
      if (lane > 0 && !uniqueLanes.add(lane)) {
        throw new IllegalArgumentException(
            "Lane number " + lane + " appears more than once in rotation sequence");
      }
    }
  }

  private void validateCustomRotation(Race race) {
    Track track = trackRepository.findByEntityId(race.getTrackEntityId());
    int numLanes = track != null && track.getLanes() != null ? track.getLanes().size() : 0;
    String assetId = race.getCustomRotationAssetId();
    if ((assetId == null || assetId.isEmpty()) && race.getCustomRotationAssetName() != null) {
      assetId = race.getCustomRotationAssetName();
    }
    List<CustomRotation> rotations = null;
    if (assetId != null && !assetId.isEmpty()) {
      rotations = resolveCustomRotations(assetId, numLanes);
    }
    if (rotations == null || rotations.isEmpty()) {
      if (race.getCustomRotationAssetName() != null
          && !race.getCustomRotationAssetName().equals(assetId)) {
        rotations = resolveCustomRotations(race.getCustomRotationAssetName(), numLanes);
      }
    }
    if (rotations == null || rotations.isEmpty()) {
      rotations = resolveCustomRotations(null, numLanes);
    }
    if (rotations == null || rotations.isEmpty()) {
      throw new IllegalArgumentException("Custom rotation asset not found or empty");
    }

    Set<Integer> driverCounts = new HashSet<>();
    for (CustomRotation rot : rotations) {
      if (rot.getNumDrivers() <= 0) {
        throw new IllegalArgumentException("Driver count must be greater than 0");
      }
      if (!driverCounts.add(rot.getNumDrivers())) {
        throw new IllegalArgumentException(
            "Duplicate driver count in custom rotations: " + rot.getNumDrivers());
      }
      if (rot.getHeats() == null || rot.getHeats().isEmpty()) {
        throw new IllegalArgumentException(
            "At least one heat is required for custom rotation with "
                + rot.getNumDrivers()
                + " drivers");
      }
      Map<Integer, Integer> groupSteps = new HashMap<>();
      for (CustomHeat heat : rot.getHeats()) {
        int grp = heat.getGroup();
        int step = heat.getStep() > 0 ? heat.getStep() : groupSteps.getOrDefault(grp, 1);
        if (heat.isStepUpBoundary()) {
          groupSteps.put(grp, step + 1);
        } else {
          groupSteps.put(grp, step);
        }

        if (numLanes > 0 && heat.getDriverIndices().size() != numLanes) {
          throw new IllegalArgumentException(
              "Heat must specify "
                  + numLanes
                  + " driver indices for a "
                  + numLanes
                  + " lane track");
        }
        int minDriverIndex = numLanes > 0 ? -numLanes : -16;
        int maxDriverIndex = Math.max(100, rot.getNumDrivers());
        for (Integer dIdx : heat.getDriverIndices()) {
          if (dIdx == null || dIdx < minDriverIndex || dIdx > maxDriverIndex) {
            throw new IllegalArgumentException("Invalid driver index " + dIdx);
          }
          if (dIdx < 0 && step <= 1) {
            throw new IllegalArgumentException("Step-up drivers are not allowed in step 1");
          }
        }
      }
    }
  }

  public List<CustomRotation> resolveCustomRotations(String assetId) {
    return resolveCustomRotations(assetId, 0);
  }

  public List<CustomRotation> resolveCustomRotations(String assetId, int numLanes) {
    if (databaseContext == null) {
      return null;
    }
    AssetService assetService =
        new AssetService(
            databaseContext,
            Paths.get(
                    databaseContext.getDataRoot(),
                    databaseContext.getCurrentDatabaseName(),
                    "assets")
                .toString());
    AssetMessage asset = null;
    if (assetId != null && !assetId.isEmpty()) {
      asset = assetService.getAssetById(assetId);
      if (asset == null) {
        asset = assetService.getAssetByNameAndType(assetId, "custom_rotation");
      }
      if (asset == null) {
        asset = assetService.getAssetByName(assetId);
      }
    }
    if (asset == null && numLanes > 0) {
      asset = assetService.getCustomRotationAssetForLanes(numLanes);
    }
    if (asset == null || asset.getCustomRotationsCount() == 0) {
      return null;
    }
    List<CustomRotation> list = new ArrayList<>();
    for (com.antigravity.proto.CustomRotation protoRot : // fqn-collision
        asset.getCustomRotationsList()) { // fqn-collision
      List<CustomHeat> heats = new ArrayList<>();
      for (com.antigravity.proto.CustomHeat protoHeat : protoRot.getHeatsList()) { // fqn-collision
        heats.add(
            new CustomHeat(
                new ArrayList<>(protoHeat.getDriverIndicesList()),
                protoHeat.getGroup(),
                protoHeat.getIsStepUpBoundary(),
                protoHeat.getStep()));
      }
      list.add(new CustomRotation(protoRot.getNumDrivers(), heats, protoRot.getDescription()));
    }
    return list;
  }

  @SuppressWarnings("unchecked")
  public List<CustomRotation> parseCustomRotations(List<Map<String, Object>> customRotationsRaw) {
    if (customRotationsRaw == null) {
      return null;
    }
    List<CustomRotation> customRotations = new ArrayList<>();
    for (Map<String, Object> rotMap : customRotationsRaw) {
      Object numDriversObj = rotMap.get("numDrivers");
      if (numDriversObj == null) {
        numDriversObj = rotMap.get("num_drivers");
      }
      int numDrivers = numDriversObj instanceof Number ? ((Number) numDriversObj).intValue() : 0;
      Object descObj = rotMap.get("description");
      String description = descObj != null ? descObj.toString() : "";
      List<Map<String, Object>> heatsRaw = (List<Map<String, Object>>) rotMap.get("heats");
      List<CustomHeat> heats = new ArrayList<>();
      if (heatsRaw != null) {
        for (Map<String, Object> heatMap : heatsRaw) {
          Object driverIndicesObj = heatMap.get("driverIndices");
          if (driverIndicesObj == null) {
            driverIndicesObj = heatMap.get("driver_indices");
          }
          if (driverIndicesObj == null) {
            driverIndicesObj = heatMap.get("drivers");
          }
          List<Integer> driverIndices =
              driverIndicesObj instanceof List
                  ? (List<Integer>) driverIndicesObj
                  : new ArrayList<>();
          Object groupObj = heatMap.get("group");
          int group = groupObj != null ? ((Number) groupObj).intValue() : 0;
          Object boundaryObj = heatMap.get("isStepUpBoundary");
          if (boundaryObj == null) {
            boundaryObj = heatMap.get("is_step_up_boundary");
          }
          boolean isStepUpBoundary = boundaryObj instanceof Boolean ? (Boolean) boundaryObj : false;
          Object stepObj = heatMap.get("step");
          int step = stepObj instanceof Number ? ((Number) stepObj).intValue() : 0;
          heats.add(new CustomHeat(driverIndices, group, isStepUpBoundary, step));
        }
      }
      customRotations.add(new CustomRotation(numDrivers, heats, description));
    }
    return customRotations;
  }
}
