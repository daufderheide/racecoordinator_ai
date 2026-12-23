package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class Race extends Model {

  /** Same default as the restart countdown. */
  public static final double DEFAULT_RACING_YELLOW_RESTART_TIME = 5.0;

  private final String name;

  @JsonProperty("track_entity_id")
  private final String trackEntityId;

  @JsonProperty("heat_rotation_type")
  private final HeatRotationType heatRotationType;

  @JsonProperty("heat_scoring")
  private final HeatScoring heatScoring;

  @JsonProperty("overall_scoring")
  private final OverallScoring overallScoring;

  @JsonProperty("season_scoring")
  @JsonAlias("seasonScoring")
  private final SeasonScoring seasonScoring;

  @JsonProperty("points_scoring")
  @JsonAlias("pointsScoring")
  @com.fasterxml.jackson.annotation.JsonInclude(
      com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
  private final PointsScoring pointsScoring;

  @JsonProperty("min_lap_time")
  private final double minLapTime;

  @JsonProperty("fuel_options")
  private final AnalogFuelOptions fuelOptions;

  @JsonProperty("digital_fuel_options")
  private final DigitalFuelOptions digitalFuelOptions;

  @JsonProperty("team_options")
  private final TeamOptions teamOptions;

  @JsonProperty("crash_and_learn_options")
  @JsonAlias({"crashAndLearnOptions", "cnl_options", "cnlOptions"})
  private final CrashAndLearnOptions crashAndLearnOptions;

  @JsonProperty("auto_advance_time")
  private final double autoAdvanceTime;

  @JsonProperty("auto_start_time")
  private final double autoStartTime;

  @JsonProperty("auto_advance_warmup_time")
  private final double autoAdvanceWarmupTime;

  @JsonProperty("auto_start_warmup_time")
  private final double autoStartWarmupTime;

  @JsonProperty("drift_time")
  private final double driftTime;

  @JsonProperty("start_time")
  private final double startTime;

  @JsonProperty("restart_time")
  private final double restartTime;

  @JsonProperty("start_randomizer")
  @JsonAlias({"startDelay", "start_delay", "startRandomizer"})
  private final double startRandomizer;

  @JsonProperty("restart_randomizer")
  @JsonAlias({"restartDelay", "restart_delay", "restartRandomizer"})
  private final double restartRandomizer;

  @JsonProperty("solo_lane_index")
  @JsonAlias("soloLaneIndex")
  private final int soloLaneIndex;

  @JsonProperty("custom_rotation_sequence")
  @JsonAlias("customRotationSequence")
  private final List<Integer> customRotationSequence;

  @JsonProperty("custom_rotation_asset_id")
  @JsonAlias("customRotationAssetId")
  private final String customRotationAssetId;

  @JsonProperty("custom_rotation_asset_name")
  @JsonAlias({"customRotationAssetName", "custom_rotation_name", "customRotationName"})
  private final String customRotationAssetName;

  @JsonProperty("custom_rotations")
  @JsonAlias("customRotations")
  private final List<CustomRotation> customRotations;

  @JsonProperty("heat_times_through")
  @JsonAlias("heatTimesThrough")
  private final int heatTimesThrough;

  @JsonProperty("infinite_times_through")
  @JsonAlias("infiniteTimesThrough")
  private final boolean infiniteTimesThrough;

  @JsonProperty("reverse_heats")
  @JsonAlias("reverseHeats")
  private final boolean reverseHeats;

  @JsonProperty("hot_start")
  @JsonAlias("hotStart")
  private final boolean hotStart;

  @JsonProperty("start_at_current")
  @JsonAlias("startAtCurrent")
  private final boolean startAtCurrent;

  @JsonProperty("restart_on_false_start")
  @JsonAlias("restartOnFalseStart")
  private final boolean restartOnFalseStart;

  @JsonProperty("false_start_lap_penalty")
  @JsonAlias("falseStartLapPenalty")
  private final double falseStartLapPenalty;

  @JsonProperty("false_start_time_penalty")
  @JsonAlias("falseStartTimePenalty")
  private final double falseStartTimePenalty;

  @JsonProperty("group_options")
  @JsonAlias("groupOptions")
  private final GroupOptions groupOptions;

  @JsonProperty("start_behind_sensor")
  @JsonAlias("startBehindSensor")
  private final boolean startBehindSensor;

  @JsonProperty("practice")
  private final boolean practice;

  @JsonProperty("adjust_drift_laps")
  @JsonAlias("adjustDriftLaps")
  private final boolean adjustDriftLaps;

  /** IROC: the slotcars stay in their lanes and the drivers rotate (#1210). */
  @JsonProperty("cars_stay_in_lanes")
  @JsonAlias("carsStayInLanes")
  private final boolean carsStayInLanes;

  /** Leaves this race out of the driver rankings (#1252). */
  /** Null when the race never set it: then a practice race is left out and others count. */
  @JsonProperty("exclude_from_rankings")
  @JsonAlias("excludeFromRankings")
  private final Boolean excludeFromRankings;

  @JsonProperty("layout_id")
  @JsonAlias({"layoutId", "ui_id", "uiId"})
  private final String layoutId;

  @JsonProperty("slots")
  private final Map<String, String> slots;

  @JsonProperty("audio_slots")
  @JsonAlias({"audioSlots"})
  private final Map<String, AudioConfig> audioSlots;

  @JsonProperty("driver_audio_overrides")
  @JsonAlias({"driverAudioOverrides"})
  private final Map<String, AudioConfig> driverAudioOverrides;

  @JsonProperty("step_up")
  @JsonAlias("stepUp")
  private final int stepUp;

  @JsonProperty("driver_lane_selection")
  @JsonAlias({"driverLaneSelection", "lane_selection", "laneSelection"})
  private final boolean driverLaneSelection;

  @JsonProperty("racing_yellow_enabled")
  private final boolean racingYellowEnabled;

  /** Countdown before green when a Racing Yellow ends; 0 goes straight to green (#1260). */
  @JsonProperty("racing_yellow_restart_time")
  private final double racingYellowRestartTime;

  /** Tech-inspection flags on the results (#1262). */
  @JsonProperty("tech_flag_options")
  @JsonAlias("techFlagOptions")
  private final TechFlagOptions techFlagOptions;

  /** Whether laps count on the heat display during warmup/cooldown (#1276); defaults to true. */
  @JsonProperty("allow_warmup_lap_counting")
  @JsonAlias("allowWarmupLapCounting")
  private final boolean allowWarmupLapCounting;

  /** Trigger a callbutton (Racing Yellow or Pause) when a driver triggers min lap time (#1307). */
  @JsonProperty("auto_yellow_on_min_lap_time")
  @JsonAlias("autoYellowOnMinLapTime")
  private final boolean autoYellowOnMinLapTime;

  @JsonProperty("_compat_meta")
  @JsonAlias({"compatMeta", "_compatMeta"})
  @com.fasterxml.jackson.annotation.JsonInclude(
      com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
  private final Map<String, Object> compatMeta;

  @JsonCreator
  public Race(
      @JsonProperty("name") String name,
      @JsonProperty("track_entity_id") @JsonAlias("trackEntityId") String trackEntityId,
      @JsonProperty("heat_rotation_type") @JsonAlias("heatRotationType")
          HeatRotationType heatRotationType,
      @JsonProperty("heat_scoring") @JsonAlias("heatScoring") HeatScoring heatScoring,
      @JsonProperty("race_scoring") HeatScoring oldHeatScoring,
      @JsonProperty("overall_scoring") @JsonAlias("overallScoring") OverallScoring overallScoring,
      @JsonProperty("season_scoring") @JsonAlias("seasonScoring") SeasonScoring seasonScoring,
      @JsonProperty("points_scoring") @JsonAlias("pointsScoring") PointsScoring pointsScoring,
      @JsonProperty("min_lap_time") @JsonAlias("minLapTime") Double minLapTime,
      @JsonProperty("fuel_options") @JsonAlias("fuelOptions") AnalogFuelOptions fuelOptions,
      @JsonProperty("digital_fuel_options") @JsonAlias("digitalFuelOptions")
          DigitalFuelOptions digitalFuelOptions,
      @JsonProperty("team_options") @JsonAlias("teamOptions") TeamOptions teamOptions,
      @JsonProperty("crash_and_learn_options")
          @JsonAlias({"crashAndLearnOptions", "cnl_options", "cnlOptions"})
          CrashAndLearnOptions crashAndLearnOptions,
      @JsonProperty("auto_advance_time") @JsonAlias("autoAdvanceTime") Double autoAdvanceTime,
      @JsonProperty("auto_start_time") @JsonAlias("autoStartTime") Double autoStartTime,
      @JsonProperty("auto_advance_warmup_time") @JsonAlias("autoAdvanceWarmupTime")
          Double autoAdvanceWarmupTime,
      @JsonProperty("auto_start_warmup_time") @JsonAlias("autoStartWarmupTime")
          Double autoStartWarmupTime,
      @JsonProperty("drift_time") @JsonAlias("driftTime") Double driftTime,
      @JsonProperty("start_time") @JsonAlias("startTime") Double startTime,
      @JsonProperty("restart_time") @JsonAlias("restartTime") Double restartTime,
      @JsonProperty("start_randomizer") @JsonAlias({"startDelay", "start_delay", "startRandomizer"})
          Double startRandomizer,
      @JsonProperty("restart_randomizer")
          @JsonAlias({"restartDelay", "restart_delay", "restartRandomizer"})
          Double restartRandomizer,
      @JsonProperty("solo_lane_index") @JsonAlias("soloLaneIndex") Integer soloLaneIndex,
      @JsonProperty("custom_rotation_sequence") @JsonAlias("customRotationSequence")
          List<Integer> customRotationSequence,
      @JsonProperty("custom_rotation_asset_id") @JsonAlias("customRotationAssetId")
          String customRotationAssetId,
      @JsonProperty("custom_rotation_asset_name")
          @JsonAlias({"customRotationAssetName", "custom_rotation_name", "customRotationName"})
          String customRotationAssetName,
      @JsonProperty("custom_rotations") @JsonAlias("customRotations")
          List<CustomRotation> customRotations,
      @JsonProperty("heat_times_through") @JsonAlias("heatTimesThrough") Integer heatTimesThrough,
      @JsonProperty("infinite_times_through") @JsonAlias("infiniteTimesThrough")
          Boolean infiniteTimesThrough,
      @JsonProperty("reverse_heats") @JsonAlias("reverseHeats") Boolean reverseHeats,
      @JsonProperty("hot_start") @JsonAlias("hotStart") Boolean hotStart,
      @JsonProperty("start_at_current") @JsonAlias("startAtCurrent") Boolean startAtCurrent,
      @JsonProperty("restart_on_false_start") @JsonAlias("restartOnFalseStart")
          Boolean restartOnFalseStart,
      @JsonProperty("false_start_lap_penalty") @JsonAlias("falseStartLapPenalty")
          Double falseStartLapPenalty,
      @JsonProperty("false_start_time_penalty") @JsonAlias("falseStartTimePenalty")
          Double falseStartTimePenalty,
      @JsonProperty("group_options") @JsonAlias("groupOptions") GroupOptions groupOptions,
      @JsonProperty("start_behind_sensor") @JsonAlias("startBehindSensor")
          Boolean startBehindSensor,
      @JsonProperty("practice") @JsonAlias("practice") Boolean practice,
      @JsonProperty("adjust_drift_laps") @JsonAlias("adjustDriftLaps") Boolean adjustDriftLaps,
      @JsonProperty("cars_stay_in_lanes") @JsonAlias("carsStayInLanes") Boolean carsStayInLanes,
      @JsonProperty("exclude_from_rankings") @JsonAlias("excludeFromRankings")
          Boolean excludeFromRankings,
      @JsonProperty("layout_id") @JsonAlias({"layoutId", "ui_id", "uiId"}) String layoutId,
      @JsonProperty("slots") Map<String, String> slots,
      @JsonProperty("audio_slots") @JsonAlias({"audioSlots"}) Map<String, AudioConfig> audioSlots,
      @JsonProperty("driver_audio_overrides") @JsonAlias({"driverAudioOverrides"})
          Map<String, AudioConfig> driverAudioOverrides,
      @JsonProperty("step_up") @JsonAlias("stepUp") Integer stepUp,
      @JsonProperty("driver_lane_selection")
          @JsonAlias({"driverLaneSelection", "lane_selection", "laneSelection"})
          Object driverLaneSelection,
      @JsonProperty("racing_yellow_enabled") @JsonAlias("racingYellowEnabled")
          Boolean racingYellowEnabled,
      @JsonProperty("racing_yellow_restart_time") @JsonAlias("racingYellowRestartTime")
          Double racingYellowRestartTime,
      @JsonProperty("tech_flag_options") @JsonAlias("techFlagOptions")
          TechFlagOptions techFlagOptions,
      @JsonProperty("allow_warmup_lap_counting") @JsonAlias("allowWarmupLapCounting")
          Boolean allowWarmupLapCounting,
      @JsonProperty("auto_yellow_on_min_lap_time") @JsonAlias("autoYellowOnMinLapTime")
          Boolean autoYellowOnMinLapTime,
      @JsonProperty("_compat_meta") @JsonAlias({"compatMeta", "_compatMeta", "compat_meta"})
          Map<String, Object> compatMeta,
      @JsonProperty("entity_id") String entityId,
      @JsonProperty("_id") String id) {
    super(id, entityId);
    this.name = name;
    this.trackEntityId = trackEntityId;
    this.heatRotationType = heatRotationType;
    this.heatScoring =
        heatScoring != null
            ? heatScoring
            : (oldHeatScoring != null ? oldHeatScoring : new HeatScoring());
    this.overallScoring = overallScoring != null ? overallScoring : new OverallScoring();
    this.seasonScoring = seasonScoring != null ? seasonScoring : new SeasonScoring();
    this.pointsScoring =
        pointsScoring != null
            ? pointsScoring
            : ((this.overallScoring.getRankingMethod() == OverallScoring.OverallRanking.POINTS)
                ? new PointsScoring()
                : null);
    this.minLapTime = minLapTime != null ? minLapTime : 1.5;
    this.fuelOptions = fuelOptions != null ? fuelOptions : new AnalogFuelOptions();
    this.digitalFuelOptions =
        digitalFuelOptions != null ? digitalFuelOptions : new DigitalFuelOptions();
    this.teamOptions = teamOptions != null ? teamOptions : new TeamOptions();
    this.crashAndLearnOptions =
        crashAndLearnOptions != null ? crashAndLearnOptions : new CrashAndLearnOptions();
    this.autoAdvanceTime = autoAdvanceTime != null ? autoAdvanceTime : 0.0;
    this.autoStartTime = autoStartTime != null ? autoStartTime : 0.0;
    this.autoAdvanceWarmupTime = autoAdvanceWarmupTime != null ? autoAdvanceWarmupTime : 0.0;
    this.autoStartWarmupTime = autoStartWarmupTime != null ? autoStartWarmupTime : 0.0;
    this.driftTime = driftTime != null ? driftTime : 0.5;
    this.startTime = startTime != null ? startTime : 5.0;
    this.restartTime = restartTime != null ? restartTime : 5.0;
    this.startRandomizer = startRandomizer != null ? startRandomizer : 0.0;
    this.restartRandomizer = restartRandomizer != null ? restartRandomizer : 0.0;
    this.soloLaneIndex = soloLaneIndex != null ? soloLaneIndex : 0;
    this.customRotationSequence =
        customRotationSequence != null ? customRotationSequence : new ArrayList<>();
    this.customRotationAssetId =
        (customRotationAssetId != null && !customRotationAssetId.isEmpty())
            ? customRotationAssetId
            : customRotationAssetName;
    this.customRotationAssetName =
        (customRotationAssetName != null && !customRotationAssetName.isEmpty())
            ? customRotationAssetName
            : null;
    this.customRotations = customRotations != null ? customRotations : new ArrayList<>();
    boolean isInfinite =
        infiniteTimesThrough != null
            ? infiniteTimesThrough
            : (heatTimesThrough != null && heatTimesThrough <= 0);
    this.infiniteTimesThrough = isInfinite;
    this.heatTimesThrough =
        (heatTimesThrough != null && heatTimesThrough >= 1) ? heatTimesThrough : 1;
    this.reverseHeats = reverseHeats != null ? reverseHeats : false;
    this.hotStart = hotStart != null ? hotStart : false;
    this.startAtCurrent = startAtCurrent != null ? startAtCurrent : false;
    this.restartOnFalseStart = restartOnFalseStart != null ? restartOnFalseStart : false;
    this.falseStartLapPenalty = falseStartLapPenalty != null ? falseStartLapPenalty : 0.0;
    this.falseStartTimePenalty = falseStartTimePenalty != null ? falseStartTimePenalty : 0.0;
    this.groupOptions = groupOptions != null ? groupOptions : new GroupOptions();
    this.startBehindSensor = startBehindSensor != null ? startBehindSensor : true;
    this.practice = practice != null ? practice : false;
    this.adjustDriftLaps = adjustDriftLaps != null ? adjustDriftLaps : false;
    this.carsStayInLanes = carsStayInLanes != null ? carsStayInLanes : false;
    this.excludeFromRankings = excludeFromRankings;
    this.layoutId =
        (layoutId != null && !layoutId.trim().isEmpty()) ? layoutId.trim() : CustomUI.DEFAULT_UI_ID;
    this.slots = slots != null ? new HashMap<>(slots) : RaceMediaDefaults.createDefaultSlots();
    this.audioSlots =
        audioSlots != null
            ? new HashMap<>(audioSlots)
            : RaceMediaDefaults.createDefaultAudioSlots();
    this.driverAudioOverrides =
        driverAudioOverrides != null ? new HashMap<>(driverAudioOverrides) : new HashMap<>();
    this.stepUp = stepUp != null ? stepUp : 0;
    this.driverLaneSelection = parseDriverLaneSelection(driverLaneSelection);
    this.racingYellowEnabled = Boolean.TRUE.equals(racingYellowEnabled);
    this.racingYellowRestartTime =
        racingYellowRestartTime != null
            ? Math.max(0.0, racingYellowRestartTime)
            : DEFAULT_RACING_YELLOW_RESTART_TIME;
    this.techFlagOptions = techFlagOptions != null ? techFlagOptions : new TechFlagOptions();
    this.allowWarmupLapCounting = allowWarmupLapCounting != null ? allowWarmupLapCounting : true;
    this.autoYellowOnMinLapTime = Boolean.TRUE.equals(autoYellowOnMinLapTime);
    this.compatMeta = syncCompatMeta(compatMeta, this.stepUp, this.overallScoring);
  }

  private static boolean parseDriverLaneSelection(Object val) {
    if (val == null) {
      return false;
    }
    if (val instanceof Boolean) {
      return (Boolean) val;
    }
    if (val instanceof Number) {
      return ((Number) val).intValue() != 0;
    }
    String s = val.toString().trim();
    if (s.isEmpty()
        || "NONE".equalsIgnoreCase(s)
        || "FALSE".equalsIgnoreCase(s)
        || "0".equalsIgnoreCase(s)
        || "DLS_NONE".equalsIgnoreCase(s)) {
      return false;
    }
    return true;
  }

  public static class Builder {

    private String name;
    private String trackEntityId;
    private HeatRotationType heatRotationType = HeatRotationType.RoundRobin;
    private HeatScoring heatScoring = new HeatScoring();
    private OverallScoring overallScoring = new OverallScoring();
    private SeasonScoring seasonScoring = new SeasonScoring();
    private PointsScoring pointsScoring;
    private double minLapTime = 1.5;
    private AnalogFuelOptions fuelOptions = new AnalogFuelOptions();
    private DigitalFuelOptions digitalFuelOptions = new DigitalFuelOptions();
    private TeamOptions teamOptions = new TeamOptions();
    private CrashAndLearnOptions crashAndLearnOptions = new CrashAndLearnOptions();
    private double autoAdvanceTime = 0.0;
    private double autoStartTime = 0.0;
    private double autoAdvanceWarmupTime = 0.0;
    private double autoStartWarmupTime = 0.0;
    private double driftTime = 0.5;
    private double startTime = 5.0;
    private double restartTime = 5.0;
    private double startRandomizer = 0.0;
    private double restartRandomizer = 0.0;
    private int soloLaneIndex = 0;
    private List<Integer> customRotationSequence = new ArrayList<>();
    private String customRotationAssetId;
    private String customRotationAssetName;
    private List<CustomRotation> customRotations = new ArrayList<>();
    private int heatTimesThrough = 1;
    private Boolean infiniteTimesThrough = null;
    private boolean reverseHeats = false;
    private boolean hotStart = false;
    private boolean startAtCurrent = false;
    private boolean restartOnFalseStart = false;
    private double falseStartLapPenalty = 0.0;
    private double falseStartTimePenalty = 0.0;
    private GroupOptions groupOptions = new GroupOptions();
    private boolean startBehindSensor = true;
    private boolean practice = false;
    private boolean adjustDriftLaps = false;
    private boolean carsStayInLanes = false;
    private Boolean excludeFromRankings;
    private String layoutId = CustomUI.DEFAULT_UI_ID;
    private Map<String, String> slots = RaceMediaDefaults.createDefaultSlots();
    private Map<String, AudioConfig> audioSlots = RaceMediaDefaults.createDefaultAudioSlots();
    private Map<String, AudioConfig> driverAudioOverrides = new HashMap<>();
    private int stepUp = 0;
    private boolean driverLaneSelection = false;
    private boolean racingYellowEnabled;
    private double racingYellowRestartTime = DEFAULT_RACING_YELLOW_RESTART_TIME;
    private TechFlagOptions techFlagOptions = new TechFlagOptions();
    private boolean allowWarmupLapCounting = true;
    private boolean autoYellowOnMinLapTime = false;
    private Map<String, Object> compatMeta;
    private String entityId;
    private String id;

    public Builder from(Race other) {
      this.name = other.getName();
      this.trackEntityId = other.getTrackEntityId();
      this.heatRotationType = other.getHeatRotationType();
      this.heatScoring = other.getHeatScoring();
      this.overallScoring = other.getOverallScoring();
      this.seasonScoring = other.getSeasonScoring();
      this.pointsScoring = other.getPointsScoring();
      this.minLapTime = other.getMinLapTime();
      this.fuelOptions = other.getFuelOptions();
      this.digitalFuelOptions = other.getDigitalFuelOptions();
      this.teamOptions = other.getTeamOptions();
      this.crashAndLearnOptions = other.getCrashAndLearnOptions();
      this.autoAdvanceTime = other.getAutoAdvanceTime();
      this.autoStartTime = other.getAutoStartTime();
      this.autoAdvanceWarmupTime = other.getAutoAdvanceWarmupTime();
      this.autoStartWarmupTime = other.getAutoStartWarmupTime();
      this.driftTime = other.getDriftTime();
      this.startTime = other.getStartTime();
      this.restartTime = other.getRestartTime();
      this.startRandomizer = other.getStartRandomizer();
      this.restartRandomizer = other.getRestartRandomizer();
      this.soloLaneIndex = other.getSoloLaneIndex();
      this.customRotationSequence = other.getCustomRotationSequence();
      this.customRotationAssetId = other.getCustomRotationAssetId();
      this.customRotationAssetName = other.getCustomRotationAssetName();
      this.customRotations = other.getCustomRotations();
      this.heatTimesThrough = other.getHeatTimesThrough();
      this.infiniteTimesThrough = other.isInfiniteTimesThrough();
      this.reverseHeats = other.isReverseHeats();
      this.hotStart = other.isHotStart();
      this.startAtCurrent = other.isStartAtCurrent();
      this.restartOnFalseStart = other.isRestartOnFalseStart();
      this.falseStartLapPenalty = other.getFalseStartLapPenalty();
      this.falseStartTimePenalty = other.getFalseStartTimePenalty();
      this.groupOptions = other.getGroupOptions();
      this.startBehindSensor = other.isStartBehindSensor();
      this.practice = other.isPractice();
      this.adjustDriftLaps = other.isAdjustDriftLaps();
      this.carsStayInLanes = other.isCarsStayInLanes();
      this.excludeFromRankings = other.excludeFromRankings;
      this.layoutId = other.getLayoutId();
      this.slots =
          other.getSlots() != null
              ? new HashMap<>(other.getSlots())
              : RaceMediaDefaults.createDefaultSlots();
      this.audioSlots =
          other.getAudioSlots() != null
              ? new HashMap<>(other.getAudioSlots())
              : RaceMediaDefaults.createDefaultAudioSlots();
      this.driverAudioOverrides =
          other.getDriverAudioOverrides() != null
              ? new HashMap<>(other.getDriverAudioOverrides())
              : new HashMap<>();
      this.stepUp = other.getStepUp();
      this.driverLaneSelection = other.isDriverLaneSelection();
      this.racingYellowEnabled = other.isRacingYellowEnabled();
      this.racingYellowRestartTime = other.getRacingYellowRestartTime();
      this.techFlagOptions = other.getTechFlagOptions();
      this.allowWarmupLapCounting = other.isAllowWarmupLapCounting();
      this.autoYellowOnMinLapTime = other.isAutoYellowOnMinLapTime();
      this.compatMeta = other.getCompatMeta();
      this.entityId = other.getEntityId();
      this.id = other.getId();
      return this;
    }

    public Builder withName(String name) {
      this.name = name;
      return this;
    }

    public Builder withTrackEntityId(String trackEntityId) {
      this.trackEntityId = trackEntityId;
      return this;
    }

    public Builder withHeatRotationType(HeatRotationType heatRotationType) {
      this.heatRotationType = heatRotationType;
      return this;
    }

    public Builder withHeatScoring(HeatScoring heatScoring) {
      this.heatScoring = heatScoring;
      return this;
    }

    public Builder withOverallScoring(OverallScoring overallScoring) {
      this.overallScoring = overallScoring;
      return this;
    }

    public Builder withSeasonScoring(SeasonScoring seasonScoring) {
      this.seasonScoring = seasonScoring;
      return this;
    }

    public Builder withPointsScoring(PointsScoring pointsScoring) {
      this.pointsScoring = pointsScoring;
      return this;
    }

    public Builder withMinLapTime(double minLapTime) {
      this.minLapTime = minLapTime;
      return this;
    }

    public Builder withFuelOptions(AnalogFuelOptions fuelOptions) {
      this.fuelOptions = fuelOptions;
      return this;
    }

    public Builder withDigitalFuelOptions(DigitalFuelOptions digitalFuelOptions) {
      this.digitalFuelOptions = digitalFuelOptions;
      return this;
    }

    public Builder withTeamOptions(TeamOptions teamOptions) {
      this.teamOptions = teamOptions;
      return this;
    }

    public Builder withCrashAndLearnOptions(CrashAndLearnOptions crashAndLearnOptions) {
      this.crashAndLearnOptions = crashAndLearnOptions;
      return this;
    }

    public Builder withAutoAdvanceTime(double autoAdvanceTime) {
      this.autoAdvanceTime = autoAdvanceTime;
      return this;
    }

    public Builder withAutoStartTime(double autoStartTime) {
      this.autoStartTime = autoStartTime;
      return this;
    }

    public Builder withAutoAdvanceWarmupTime(double autoAdvanceWarmupTime) {
      this.autoAdvanceWarmupTime = autoAdvanceWarmupTime;
      return this;
    }

    public Builder withAutoStartWarmupTime(double autoStartWarmupTime) {
      this.autoStartWarmupTime = autoStartWarmupTime;
      return this;
    }

    public Builder withDriftTime(double driftTime) {
      this.driftTime = driftTime;
      return this;
    }

    public Builder withStartTime(double startTime) {
      this.startTime = startTime;
      return this;
    }

    public Builder withRestartTime(double restartTime) {
      this.restartTime = restartTime;
      return this;
    }

    public Builder withStartRandomizer(double startRandomizer) {
      this.startRandomizer = startRandomizer;
      return this;
    }

    public Builder withRestartRandomizer(double restartRandomizer) {
      this.restartRandomizer = restartRandomizer;
      return this;
    }

    public Builder withSoloLaneIndex(int soloLaneIndex) {
      this.soloLaneIndex = soloLaneIndex;
      return this;
    }

    public Builder withCustomRotationSequence(List<Integer> customRotationSequence) {
      this.customRotationSequence = customRotationSequence;
      return this;
    }

    public Builder withCustomRotationAssetId(String customRotationAssetId) {
      this.customRotationAssetId = customRotationAssetId;
      return this;
    }

    public Builder withCustomRotationAssetName(String customRotationAssetName) {
      this.customRotationAssetName = customRotationAssetName;
      return this;
    }

    public Builder withCustomRotations(List<CustomRotation> customRotations) {
      this.customRotations = customRotations;
      return this;
    }

    public Builder withHeatTimesThrough(int heatTimesThrough) {
      this.heatTimesThrough = heatTimesThrough;
      return this;
    }

    public Builder withInfiniteTimesThrough(boolean infiniteTimesThrough) {
      this.infiniteTimesThrough = infiniteTimesThrough;
      return this;
    }

    public Builder withReverseHeats(boolean reverseHeats) {
      this.reverseHeats = reverseHeats;
      return this;
    }

    public Builder withHotStart(boolean hotStart) {
      this.hotStart = hotStart;
      return this;
    }

    public Builder withStartAtCurrent(boolean startAtCurrent) {
      this.startAtCurrent = startAtCurrent;
      return this;
    }

    public Builder withRestartOnFalseStart(boolean restartOnFalseStart) {
      this.restartOnFalseStart = restartOnFalseStart;
      return this;
    }

    public Builder withFalseStartLapPenalty(double falseStartLapPenalty) {
      this.falseStartLapPenalty = falseStartLapPenalty;
      return this;
    }

    public Builder withFalseStartTimePenalty(double falseStartTimePenalty) {
      this.falseStartTimePenalty = falseStartTimePenalty;
      return this;
    }

    public Builder withGroupOptions(GroupOptions groupOptions) {
      this.groupOptions = groupOptions;
      return this;
    }

    public Builder withStartBehindSensor(boolean startBehindSensor) {
      this.startBehindSensor = startBehindSensor;
      return this;
    }

    public Builder withPractice(boolean practice) {
      this.practice = practice;
      return this;
    }

    public Builder withAdjustDriftLaps(boolean adjustDriftLaps) {
      this.adjustDriftLaps = adjustDriftLaps;
      return this;
    }

    public Builder withCarsStayInLanes(boolean carsStayInLanes) {
      this.carsStayInLanes = carsStayInLanes;
      return this;
    }

    public Builder withExcludeFromRankings(boolean excludeFromRankings) {
      this.excludeFromRankings = excludeFromRankings;
      return this;
    }

    public Builder withLayoutId(String layoutId) {
      this.layoutId = layoutId;
      return this;
    }

    public Builder withSlots(Map<String, String> slots) {
      this.slots = slots != null ? new HashMap<>(slots) : new HashMap<>();
      return this;
    }

    public Builder withAudioSlots(Map<String, AudioConfig> audioSlots) {
      this.audioSlots = audioSlots != null ? new HashMap<>(audioSlots) : new HashMap<>();
      return this;
    }

    public Builder withDriverAudioOverrides(Map<String, AudioConfig> driverAudioOverrides) {
      this.driverAudioOverrides =
          driverAudioOverrides != null ? new HashMap<>(driverAudioOverrides) : new HashMap<>();
      return this;
    }

    public Builder withStepUp(int stepUp) {
      this.stepUp = stepUp;
      return this;
    }

    public Builder withDriverLaneSelection(boolean driverLaneSelection) {
      this.driverLaneSelection = driverLaneSelection;
      return this;
    }

    public Builder withRacingYellowEnabled(boolean racingYellowEnabled) {
      this.racingYellowEnabled = racingYellowEnabled;
      return this;
    }

    public Builder withRacingYellowRestartTime(double racingYellowRestartTime) {
      this.racingYellowRestartTime = racingYellowRestartTime;
      return this;
    }

    public Builder withDriverLaneSelection(DriverLaneSelection driverLaneSelection) {
      this.driverLaneSelection =
          driverLaneSelection != null && driverLaneSelection != DriverLaneSelection.NONE;
      return this;
    }

    public Builder withTechFlagOptions(TechFlagOptions techFlagOptions) {
      this.techFlagOptions = techFlagOptions != null ? techFlagOptions : new TechFlagOptions();
      return this;
    }

    public Builder withAllowWarmupLapCounting(boolean allowWarmupLapCounting) {
      this.allowWarmupLapCounting = allowWarmupLapCounting;
      return this;
    }

    public Builder withAutoYellowOnMinLapTime(boolean autoYellowOnMinLapTime) {
      this.autoYellowOnMinLapTime = autoYellowOnMinLapTime;
      return this;
    }

    public Builder withCompatMeta(Map<String, Object> compatMeta) {
      this.compatMeta = compatMeta;
      return this;
    }

    public Builder withEntityId(String entityId) {
      this.entityId = entityId;
      return this;
    }

    public Builder withId(String id) {
      this.id = id;
      return this;
    }

    public Race build() {
      return create();
    }

    private Race create() {
      return new Race(
          name,
          trackEntityId,
          heatRotationType,
          heatScoring,
          null,
          overallScoring,
          seasonScoring,
          pointsScoring,
          minLapTime,
          fuelOptions,
          digitalFuelOptions,
          teamOptions,
          crashAndLearnOptions,
          autoAdvanceTime,
          autoStartTime,
          autoAdvanceWarmupTime,
          autoStartWarmupTime,
          driftTime,
          startTime,
          restartTime,
          startRandomizer,
          restartRandomizer,
          soloLaneIndex,
          customRotationSequence,
          customRotationAssetId,
          customRotationAssetName,
          customRotations,
          heatTimesThrough,
          infiniteTimesThrough,
          reverseHeats,
          hotStart,
          startAtCurrent,
          restartOnFalseStart,
          falseStartLapPenalty,
          falseStartTimePenalty,
          groupOptions,
          startBehindSensor,
          practice,
          adjustDriftLaps,
          carsStayInLanes,
          excludeFromRankings,
          layoutId,
          slots,
          audioSlots,
          driverAudioOverrides,
          stepUp,
          driverLaneSelection,
          racingYellowEnabled,
          racingYellowRestartTime,
          techFlagOptions,
          allowWarmupLapCounting,
          autoYellowOnMinLapTime,
          compatMeta,
          entityId,
          id);
    }
  }

  public boolean isRacingYellowEnabled() {
    return racingYellowEnabled;
  }

  public double getRacingYellowRestartTime() {
    return racingYellowRestartTime;
  }

  public static Map<String, Object> syncCompatMeta(
      Map<String, Object> existingMeta, int stepUp, OverallScoring overallScoring) {
    List<Map<String, Object>> otherFeatures = new ArrayList<>();
    if (existingMeta != null && existingMeta.get("features") instanceof List) {
      List<?> list = (List<?>) existingMeta.get("features");
      for (Object obj : list) {
        if (obj instanceof Map) {
          @SuppressWarnings("unchecked")
          Map<String, Object> f = (Map<String, Object>) obj;
          String id = (String) f.get("id");
          if (!"step_up".equals(id)
              && !"points_overall".equals(id)
              && !"points_scoring".equals(id)) {
            otherFeatures.add(f);
          }
        }
      }
    }

    List<Map<String, Object>> features = new ArrayList<>(otherFeatures);
    if (stepUp > 0) {
      Map<String, Object> f = new LinkedHashMap<>();
      f.put("id", "step_up");
      f.put("criticality", "ADVISORY");
      f.put("description", "Step-Up ladder progression");
      features.add(f);
    }
    if (overallScoring != null
        && overallScoring.getRankingMethod() == OverallScoring.OverallRanking.POINTS) {
      Map<String, Object> f = new LinkedHashMap<>();
      f.put("id", "points_overall");
      f.put("criticality", "REQUIRED");
      f.put("description", "Points overall ranking");
      Map<String, Object> fallback = new LinkedHashMap<>();
      fallback.put("target_path", "overall_scoring.ranking_method");
      fallback.put("value", "LAP_COUNT");
      f.put("fallback", fallback);
      features.add(f);
    }

    if (features.isEmpty()) {
      return null;
    }
    Map<String, Object> meta = new LinkedHashMap<>();
    meta.put("min_version", "1.2.0");
    meta.put("features", features);
    return meta;
  }

  public Map<String, Object> getCompatMeta() {
    return compatMeta;
  }

  public int getStepUp() {
    return stepUp;
  }

  public double getMinLapTime() {
    return minLapTime;
  }

  public String getName() {
    return name;
  }

  public String getTrackEntityId() {
    return trackEntityId;
  }

  public HeatRotationType getHeatRotationType() {
    return heatRotationType;
  }

  public HeatScoring getHeatScoring() {
    return heatScoring;
  }

  public OverallScoring getOverallScoring() {
    return overallScoring;
  }

  public SeasonScoring getSeasonScoring() {
    return seasonScoring;
  }

  public PointsScoring getPointsScoring() {
    return pointsScoring;
  }

  public AnalogFuelOptions getFuelOptions() {
    return fuelOptions;
  }

  public DigitalFuelOptions getDigitalFuelOptions() {
    return digitalFuelOptions;
  }

  public TeamOptions getTeamOptions() {
    return teamOptions;
  }

  public CrashAndLearnOptions getCrashAndLearnOptions() {
    return crashAndLearnOptions;
  }

  public double getAutoAdvanceTime() {
    return autoAdvanceTime;
  }

  public double getAutoStartTime() {
    return autoStartTime;
  }

  public double getAutoAdvanceWarmupTime() {
    return autoAdvanceWarmupTime;
  }

  public double getAutoStartWarmupTime() {
    return autoStartWarmupTime;
  }

  public double getDriftTime() {
    return driftTime;
  }

  public double getStartTime() {
    return startTime;
  }

  public double getRestartTime() {
    return restartTime;
  }

  public double getStartRandomizer() {
    return startRandomizer;
  }

  public double getRestartRandomizer() {
    return restartRandomizer;
  }

  public int getSoloLaneIndex() {
    return soloLaneIndex;
  }

  public List<Integer> getCustomRotationSequence() {
    return customRotationSequence;
  }

  public String getCustomRotationAssetId() {
    return customRotationAssetId;
  }

  public String getCustomRotationAssetName() {
    return customRotationAssetName;
  }

  public List<CustomRotation> getCustomRotations() {
    return customRotations;
  }

  public int getHeatTimesThrough() {
    return heatTimesThrough;
  }

  public boolean isInfiniteTimesThrough() {
    return infiniteTimesThrough;
  }

  public boolean isReverseHeats() {
    return reverseHeats;
  }

  public boolean isHotStart() {
    return hotStart;
  }

  public boolean isStartAtCurrent() {
    return startAtCurrent;
  }

  public boolean isRestartOnFalseStart() {
    return restartOnFalseStart;
  }

  public double getFalseStartLapPenalty() {
    return falseStartLapPenalty;
  }

  public double getFalseStartTimePenalty() {
    return falseStartTimePenalty;
  }

  public GroupOptions getGroupOptions() {
    return groupOptions;
  }

  public boolean isStartBehindSensor() {
    return startBehindSensor;
  }

  @JsonProperty("practice")
  public boolean isPractice() {
    return practice;
  }

  @JsonProperty("adjust_drift_laps")
  public boolean isAdjustDriftLaps() {
    return adjustDriftLaps;
  }

  @JsonProperty("cars_stay_in_lanes")
  public boolean isCarsStayInLanes() {
    return carsStayInLanes;
  }

  /**
   * Whether the race is left out of the driver rankings. Unless the race sets it, practice races
   * are left out and the others count (#1252); the user can switch either way.
   */
  @JsonProperty("exclude_from_rankings")
  public boolean isExcludeFromRankings() {
    return excludeFromRankings != null ? excludeFromRankings : practice;
  }

  @JsonProperty("layout_id")
  public String getLayoutId() {
    return layoutId;
  }

  @JsonProperty("slots")
  public Map<String, String> getSlots() {
    return slots;
  }

  @JsonProperty("audio_slots")
  public Map<String, AudioConfig> getAudioSlots() {
    return audioSlots;
  }

  @JsonProperty("driver_audio_overrides")
  public Map<String, AudioConfig> getDriverAudioOverrides() {
    return driverAudioOverrides;
  }

  @JsonProperty("driver_lane_selection")
  public boolean isDriverLaneSelection() {
    return driverLaneSelection;
  }

  @JsonProperty("driver_lane_selection")
  public boolean getDriverLaneSelection() {
    return driverLaneSelection;
  }

  @JsonProperty("tech_flag_options")
  public TechFlagOptions getTechFlagOptions() {
    return techFlagOptions;
  }

  @JsonProperty("allow_warmup_lap_counting")
  public boolean isAllowWarmupLapCounting() {
    return allowWarmupLapCounting;
  }

  @JsonProperty("auto_yellow_on_min_lap_time")
  public boolean isAutoYellowOnMinLapTime() {
    return autoYellowOnMinLapTime;
  }
}
