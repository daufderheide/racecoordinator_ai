package com.antigravity.race;

import com.antigravity.context.DatabaseContext;
import com.antigravity.converters.HeatConverter;
import com.antigravity.converters.RaceConverter;
import com.antigravity.converters.RaceParticipantConverter;
import com.antigravity.models.Car;
import com.antigravity.models.CrashAndLearnOptions;
import com.antigravity.models.CustomHeat;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.Driver;
import com.antigravity.models.FuelOptions;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.HeatScoring;
import com.antigravity.models.HeatScoring.AllowFinish;
import com.antigravity.models.OverallScoring.OverallRanking;
import com.antigravity.models.RaceConfigDump;
import com.antigravity.models.Theme;
import com.antigravity.models.Track;
import com.antigravity.proto.AlertType;
import com.antigravity.proto.AssetMessage;
import com.antigravity.proto.CallbuttonEvent;
import com.antigravity.proto.DemoConfig;
import com.antigravity.proto.GroupStandingsUpdate;
import com.antigravity.proto.InterfaceAlertEvent;
import com.antigravity.proto.InterfaceEvent;
import com.antigravity.proto.InterfaceStatus;
import com.antigravity.proto.InterfaceStatusEvent;
import com.antigravity.proto.ModifyHeatsRequest;
import com.antigravity.proto.ModifyHeatsResponse;
import com.antigravity.proto.OverallStandingsUpdate;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceFlag;
import com.antigravity.proto.RaceState;
import com.antigravity.proto.RaceTime;
import com.antigravity.proto.RecordData;
import com.antigravity.proto.RegenerateHeatsRequest;
import com.antigravity.proto.RegenerateHeatsResponse;
import com.antigravity.proto.StandingsUpdate;
import com.antigravity.protocols.CarData;
import com.antigravity.protocols.CarLocation;
import com.antigravity.protocols.PartialTime;
import com.antigravity.protocols.ProtocolDelegate;
import com.antigravity.protocols.ProtocolListener;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.IRaceState;
import com.antigravity.race.states.NotStarted;
import com.antigravity.race.states.Paused;
import com.antigravity.race.states.RaceOver;
import com.antigravity.race.states.RaceStateMapper;
import com.antigravity.race.states.Racing;
import com.antigravity.race.states.Starting;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
import com.antigravity.service.DatabaseService;
import com.antigravity.service.SleepPreventionService;
import com.google.protobuf.GeneratedMessageV3;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Race implements ProtocolListener {
  private static final Logger logger = LoggerFactory.getLogger(Race.class);
  private static final DateTimeFormatter DISPLAY_DATE_TIME_FORMATTER =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

  private com.antigravity.models.Race model; // fqn-collision
  private final Track track;
  private Theme theme;
  private final List<RaceParticipant> drivers;
  private List<Heat> heats;
  private Map<String, Integer> cachedDriverToGroup;
  private Heat currentHeat;
  private final OverallStandings overallStandings;
  private final List<CustomRotation> customRotations;
  private String customRotationAssetName;

  private final RaceHardwareManager hardwareManager;
  private final RaceRecords recordsManager;
  private final RaceHeatManager heatManager;
  private final RaceCrashManager crashManager;

  private boolean isDemoMode;
  private DemoConfig demoConfig;
  private DatabaseContext databaseContext;
  private String seasonEntityId;

  private IRaceState state;
  private float accumulatedRaceTime = 0.0f;
  private boolean hasRacedInCurrentHeat = false;

  /** Cars stay in their lanes (#1210): the car on each lane, by lane index; null = none. */
  private final List<Car> laneCars = new ArrayList<>();

  private boolean autoStartFired = false;
  private boolean autoAdvanceFired = false;
  private double autoStartRemaining = 0;
  private double autoAdvanceRemaining = 0;
  private Boolean mainPower = null;
  private Boolean[] lanePower;
  private volatile boolean stopped = false;
  private volatile boolean modifyHeatsOpen = false;
  private String historyRecordId;

  private HeatExecutionManager executionManager;
  private RaceStatistics statistics;
  private String fallbackStartTime;

  public boolean isStopped() {
    return stopped;
  }

  public String getHistoryRecordId() {
    return historyRecordId;
  }

  public void setHistoryRecordId(String historyRecordId) {
    this.historyRecordId = historyRecordId;
  }

  public boolean isModifyHeatsOpen() {
    return modifyHeatsOpen;
  }

  public void setModifyHeatsOpen(boolean modifyHeatsOpen) {
    this.modifyHeatsOpen = modifyHeatsOpen;
  }

  private Race(Builder builder) {
    this.model = builder.model;
    this.track = builder.track;
    int numLanes =
        this.track != null && this.track.getLanes() != null ? this.track.getLanes().size() : 0;
    int maxStepUp = Math.max(0, numLanes - 1);
    if (this.model != null) {
      if (this.model.getStepUp() < 0) {
        throw new IllegalArgumentException("Step-up count cannot be negative");
      }
      if (this.model.getStepUp() > maxStepUp) {
        throw new IllegalArgumentException(
            "Step-up count ("
                + this.model.getStepUp()
                + ") cannot exceed track lane count minus 1 ("
                + maxStepUp
                + ")");
      }
    }
    if (builder.theme != null) {
      this.theme = builder.theme;
    } else if (builder.databaseContext != null) {
      this.theme = loadDefaultTheme(builder.databaseContext);
    } else {
      this.theme = null;
    }
    this.seasonEntityId = builder.seasonEntityId;
    this.historyRecordId = builder.historyRecordId;
    this.drivers = builder.drivers != null ? new ArrayList<>(builder.drivers) : new ArrayList<>();
    this.databaseContext = builder.databaseContext;
    if (this.theme != null && this.databaseContext != null) {
      this.theme.prewarmFlagCache(this.databaseContext);
    }
    this.customRotations =
        builder.customRotations != null
            ? new ArrayList<>(builder.customRotations)
            : new ArrayList<>();
    this.customRotationAssetName = builder.customRotationAssetName;

    this.recordsManager = new RaceRecords(this);
    loadExistingRecords(builder.isDemoMode, builder.existingRecords);

    this.heatManager = new RaceHeatManager(this);
    this.hardwareManager = new RaceHardwareManager(this);
    this.crashManager = new RaceCrashManager(this);

    initCustomRotations();
    initializeHeats(builder);

    this.accumulatedRaceTime = builder.accumulatedRaceTime;
    this.lanePower = new Boolean[this.track.getLanes().size()];
    this.hasRacedInCurrentHeat = builder.hasRacedInCurrentHeat;
    this.autoStartFired = builder.autoStartFired;
    this.autoAdvanceFired = builder.autoAdvanceFired;
    this.statistics = builder.statistics != null ? builder.statistics : new RaceStatistics();

    this.overallStandings =
        new OverallStandings(
            model.getHeatScoring(),
            model.getOverallScoring(),
            model.getPointsScoring(),
            model.getGroupOptions(),
            model.isPractice(),
            model.getStepUp());
    this.demoConfig = builder.demoConfig;
    boolean isFinishedRace =
        builder.skipHardwareInterface
            || (builder.stateClassName != null
                && builder.stateClassName.equals(RaceOver.class.getName()));
    if (!isFinishedRace) {
      this.hardwareManager.createProtocols(builder.isDemoMode, builder.demoConfig);
    }
    if (this.hardwareManager.getProtocols() != null) {
      SleepPreventionService.getInstance().acquireSleepLock();
    }
    this.isDemoMode = builder.isDemoMode;

    this.executionManager = new HeatExecutionManager(this);
    initializeHeatExecutionState();

    this.state = restoreState(builder.stateClassName);

    if (builder.heats == null) {
      initializeFuelLevels();
    }

    this.state.enter(this);

    if (isTimeBasedRanking()) {
      recordsManager.recalculateScoreRecords();
    }
    recordsManager.broadcastRecords();
    updateAndBroadcastOverallStandings();
  }

  private void loadExistingRecords(boolean isDemoMode, RecordData injectedRecords) {
    if (injectedRecords != null) {
      if (injectedRecords.hasOverall()) {
        this.recordsManager.loadOverallRaceRecords(injectedRecords.getOverall());
      }
      return;
    }
    if (this.databaseContext != null && this.model != null && this.model.getEntityId() != null) {
      DatabaseService dbService = DatabaseService.getInstance();
      if (dbService != null) {
        RecordData existingRecords =
            dbService.getRaceRecords(this.databaseContext, this.model.getEntityId(), isDemoMode);
        if (existingRecords != null) {
          // Only load Overall records — Current session always starts fresh.
          // Loading stale current records from a previous session causes the UI to show
          // old per-session records before any laps have been run.
          if (existingRecords.hasOverall()) {
            this.recordsManager.loadOverallRaceRecords(existingRecords.getOverall());
          }
        }
      }
    }
  }

  private void initCustomRotations() {
    if (this.model != null && this.model.getHeatRotationType() == HeatRotationType.Custom) {
      int numLanes =
          this.track != null && this.track.getLanes() != null ? this.track.getLanes().size() : 0;
      if (this.customRotations.isEmpty()) {
        List<CustomRotation> resolved =
            resolveCustomRotations(this.model.getCustomRotationAssetId(), numLanes);
        if (resolved == null && this.model.getCustomRotationAssetName() != null) {
          resolved = resolveCustomRotations(this.model.getCustomRotationAssetName(), numLanes);
        }
        if (resolved == null && numLanes > 0) {
          resolved = resolveCustomRotations(null, numLanes);
        }
        if (resolved != null) {
          this.customRotations.addAll(resolved);
        }
      } else if (this.customRotationAssetName == null) {
        String assetId = this.model.getCustomRotationAssetId();
        if (assetId == null || assetId.isEmpty()) {
          assetId = this.model.getCustomRotationAssetName();
        }
        resolveCustomRotations(assetId, numLanes);
      }
    }
  }

  private void initializeHeats(Builder builder) {
    if (builder.heats == null) {
      for (int i = 0; i < this.drivers.size(); i++) {
        this.drivers.get(i).setSeed(i + 1);
      }
      int numLanes = this.track.getLanes().size();
      while (this.drivers.size() < numLanes) {
        this.drivers.add(new RaceParticipant(Driver.EMPTY_DRIVER));
      }
      this.heats = HeatBuilder.buildHeats(this, this.drivers, this.customRotations);
      this.currentHeat = this.heats.get(0);
      recordsManager.resetHeatRecords();
    } else {
      this.heats = new ArrayList<>(builder.heats);
      linkDriverReferences();

      for (Heat heat : this.heats) {
        if (heat.getHeatStandings() == null) {
          heat.initializeStandings(
              this.model.getHeatScoring(), this.model.getOverallScoring(), this.model.isPractice());
        }
      }

      if (builder.currentHeatIndex >= 0 && builder.currentHeatIndex < this.heats.size()) {
        this.currentHeat = this.heats.get(builder.currentHeatIndex);
      } else if (!this.heats.isEmpty()) {
        this.currentHeat = this.heats.get(0);
      }
    }
  }

  private void linkDriverReferences() {
    // Link the DriverHeatData's driver references to the master driver list in
    // this.drivers.
    // This is crucial because JSON/SQLite deserialization creates separate
    // instances,
    // causing overall
    // standings updates to not propagate to the heat's driver objects.
    java.util.Map<String, RaceParticipant> masterDrivers = new java.util.HashMap<>();
    for (RaceParticipant rp : this.drivers) {
      masterDrivers.put(rp.getStableId(), rp);
    }
    for (Heat heat : this.heats) {
      for (DriverHeatData dhd : heat.getDrivers()) {
        if (dhd.getDriver() != null) {
          RaceParticipant master = masterDrivers.get(dhd.getDriver().getStableId());
          if (master != null) {
            dhd.setDriver(master);
          }
        }
      }
    }
  }

  private IRaceState restoreState(String stateClassName) {
    if (stateClassName != null) {
      try {
        Class<?> clazz = Class.forName(stateClassName);
        return (IRaceState) clazz.getDeclaredConstructor().newInstance();
      } catch (Exception e) {
        logger.error("Failed to restore race state", e);
      }
    }
    return new NotStarted();
  }

  private Theme loadDefaultTheme(DatabaseContext dbCtx) {
    try {
      SqliteRepository<Theme> repo = new SqliteRepository<>(dbCtx, "themes", Theme.class);
      for (Theme t : repo.findAll()) {
        if (t.isDefault()) {
          return t;
        }
      }
    } catch (Exception e) {
      logger.warn("Could not load default theme from database: {}", e.getMessage());
    }
    return null;
  }

  public void init() {
    if (this.hardwareManager.getProtocols() != null) {
      if (this.hardwareManager.open()) {
        initializeHardwareState();
      }
      SleepPreventionService.getInstance().acquireSleepLock();
    }
  }

  public boolean isFinished() {
    return this.state instanceof RaceOver;
  }

  public static class Builder {
    private com.antigravity.models.Race model; // fqn-collision
    private List<RaceParticipant> drivers;
    private Track track;
    private boolean isDemoMode = false;
    private DatabaseContext databaseContext;
    private List<Heat> heats;
    private List<CustomRotation> customRotations;
    private int currentHeatIndex = -1;
    private float accumulatedRaceTime = 0f;
    private boolean hasRacedInCurrentHeat = false;
    private boolean autoStartFired = false;
    private boolean autoAdvanceFired = false;
    private String stateClassName = null;
    private RaceStatistics statistics;
    private DemoConfig demoConfig;
    private RecordData existingRecords;
    private String seasonEntityId;
    private String historyRecordId;
    private Theme theme;
    private boolean skipHardwareInterface = false;
    private String customRotationAssetName;

    public Builder customRotationAssetName(String customRotationAssetName) {
      this.customRotationAssetName = customRotationAssetName;
      return this;
    }

    public Builder historyRecordId(String historyRecordId) {
      this.historyRecordId = historyRecordId;
      return this;
    }

    public Builder skipHardwareInterface(boolean skipHardwareInterface) {
      this.skipHardwareInterface = skipHardwareInterface;
      return this;
    }

    public Builder theme(Theme theme) {
      this.theme = theme;
      return this;
    }

    public Builder seasonEntityId(String seasonEntityId) {
      this.seasonEntityId = seasonEntityId;
      return this;
    }

    public Builder model(com.antigravity.models.Race model) { // fqn-collision
      this.model = model;
      if (model != null && model.getCustomRotations() != null) {
        this.customRotations = model.getCustomRotations();
      }
      return this;
    }

    public Builder existingRecords(RecordData existingRecords) {
      this.existingRecords = existingRecords;
      return this;
    }

    public Builder drivers(List<RaceParticipant> drivers) {
      this.drivers = drivers;
      return this;
    }

    public Builder track(Track track) {
      this.track = track;
      return this;
    }

    public Builder isDemoMode(boolean isDemoMode) {
      this.isDemoMode = isDemoMode;
      return this;
    }

    public Builder databaseContext(DatabaseContext dc) {
      this.databaseContext = dc;
      return this;
    }

    public Builder heats(List<Heat> heats) {
      this.heats = heats;
      return this;
    }

    public Builder customRotations(List<CustomRotation> cr) {
      this.customRotations = cr;
      return this;
    }

    public Builder currentHeatIndex(int index) {
      this.currentHeatIndex = index;
      return this;
    }

    public Builder accumulatedRaceTime(float time) {
      this.accumulatedRaceTime = time;
      return this;
    }

    public Builder hasRacedInCurrentHeat(boolean b) {
      this.hasRacedInCurrentHeat = b;
      return this;
    }

    public Builder autoStartFired(boolean b) {
      this.autoStartFired = b;
      return this;
    }

    public Builder autoAdvanceFired(boolean b) {
      this.autoAdvanceFired = b;
      return this;
    }

    public Builder stateClassName(String name) {
      this.stateClassName = name;
      return this;
    }

    public Builder statistics(RaceStatistics stats) {
      this.statistics = stats;
      return this;
    }

    public Builder demoConfig(DemoConfig config) {
      this.demoConfig = config;
      return this;
    }

    public Race build() {
      return new Race(this);
    }
  }

  public Theme getTheme() {
    return theme;
  }

  public synchronized void setTheme(Theme theme) {
    this.theme = theme;
    if (this.theme != null && this.databaseContext != null) {
      this.theme.prewarmFlagCache(this.databaseContext);
    }
    syncRaceState();
  }

  public boolean isPractice() {
    return model != null && model.isPractice();
  }

  public List<RaceParticipant> getDrivers() {
    return drivers;
  }

  public synchronized void updateDriver(Driver updatedDriver) {
    if (updatedDriver == null || updatedDriver.getEntityId() == null) {
      return;
    }
    String id = updatedDriver.getEntityId();
    if (drivers != null) {
      synchronized (this.drivers) {
        for (RaceParticipant rp : drivers) {
          if (rp.getDriver() != null && id.equals(rp.getDriver().getEntityId())) {
            rp.setDriver(updatedDriver);
          }
          if (rp.getTeamDrivers() != null) {
            for (int i = 0; i < rp.getTeamDrivers().size(); i++) {
              Driver td = rp.getTeamDrivers().get(i);
              if (td != null && id.equals(td.getEntityId())) {
                rp.getTeamDrivers().set(i, updatedDriver);
              }
            }
          }
        }
      }
    }
    if (heats != null) {
      for (Heat heat : heats) {
        updateHeatDrivers(heat, id, updatedDriver);
      }
    }
    if (currentHeat != null) {
      updateHeatDrivers(currentHeat, id, updatedDriver);
    }
  }

  private void updateHeatDrivers(Heat heat, String id, Driver updatedDriver) {
    if (heat == null || heat.getDrivers() == null) {
      return;
    }
    for (DriverHeatData dhd : heat.getDrivers()) {
      if (dhd != null) {
        if (dhd.getActualDriver() != null && id.equals(dhd.getActualDriver().getEntityId())) {
          dhd.setActualDriver(updatedDriver);
        }
        if (dhd.getDriver() != null
            && dhd.getDriver().getDriver() != null
            && id.equals(dhd.getDriver().getDriver().getEntityId())) {
          dhd.getDriver().setDriver(updatedDriver);
        }
      }
    }
  }

  public String getSeasonEntityId() {
    return seasonEntityId;
  }

  public void setSeasonEntityId(String seasonEntityId) {
    this.seasonEntityId = seasonEntityId;
  }

  public String getName() {
    return model != null && model.getName() != null ? model.getName() : "";
  }

  public String getTrackName() {
    return track != null && track.getName() != null ? track.getName() : "";
  }

  public int getNumTrackSections() {
    return track != null ? track.getNumTrackSections() : 0;
  }

  public String getStartTime() {
    if (statistics != null) {
      if (statistics.getStartTime() != null && !statistics.getStartTime().trim().isEmpty()) {
        return formatStartTime(statistics.getStartTime());
      }
      if (statistics.getStartMillis() > 0) {
        return formatMillis(statistics.getStartMillis());
      }
    }
    if (heats != null) {
      for (Heat h : heats) {
        if (h.getStatistics() != null) {
          if (h.getStatistics().getStartTime() != null
              && !h.getStatistics().getStartTime().trim().isEmpty()) {
            return formatStartTime(h.getStatistics().getStartTime());
          }
          if (h.getStatistics().getStartMillis() > 0) {
            return formatMillis(h.getStatistics().getStartMillis());
          }
        }
      }
    }
    if (fallbackStartTime != null && !fallbackStartTime.trim().isEmpty()) {
      return formatStartTime(fallbackStartTime);
    }
    return "";
  }

  public void setFallbackStartTime(String fallbackStartTime) {
    this.fallbackStartTime = fallbackStartTime;
  }

  private static String formatStartTime(String raw) {
    if (raw == null || raw.trim().isEmpty()) {
      return "";
    }
    String trimmed = raw.trim();
    try {
      OffsetDateTime odt = OffsetDateTime.parse(trimmed);
      return odt.format(DISPLAY_DATE_TIME_FORMATTER);
    } catch (Exception e1) {
      try {
        LocalDateTime ldt = LocalDateTime.parse(trimmed);
        return ldt.format(DISPLAY_DATE_TIME_FORMATTER);
      } catch (Exception e2) {
        try {
          Instant inst = Instant.parse(trimmed);
          return inst.atZone(ZoneId.systemDefault()).format(DISPLAY_DATE_TIME_FORMATTER);
        } catch (Exception e3) {
          try {
            LocalDateTime ldt = LocalDateTime.parse(trimmed, DISPLAY_DATE_TIME_FORMATTER);
            return ldt.format(DISPLAY_DATE_TIME_FORMATTER);
          } catch (Exception e4) {
            return trimmed;
          }
        }
      }
    }
  }

  private static String formatMillis(long millis) {
    if (millis <= 0) {
      return "";
    }
    try {
      return Instant.ofEpochMilli(millis)
          .atZone(ZoneId.systemDefault())
          .format(DISPLAY_DATE_TIME_FORMATTER);
    } catch (Exception e) {
      return "";
    }
  }

  public Track getTrack() {
    return track;
  }

  public int getLaneCount() {
    return track != null ? track.getLaneCount() : 0;
  }

  public List<Heat> getHeats() {
    return heats;
  }

  public void setHeats(List<Heat> heats) {
    this.heats = heats;
    this.cachedDriverToGroup = null;
  }

  public Heat getCurrentHeat() {
    return currentHeat;
  }

  public void setCurrentHeat(Heat h) {
    this.currentHeat = h;
    recordsManager.resetHeatRecords();
    recordsManager.broadcastRecords();
    updateAndBroadcastOverallStandings();
  }

  public IRaceState getState() {
    return state;
  }

  public RaceStatistics getStatistics() {
    return statistics;
  }

  public double getMinLapTime() {
    return model.getMinLapTime();
  }

  public float getRaceTime() {
    return accumulatedRaceTime;
  }

  public void addRaceTime(float delta) {
    accumulatedRaceTime += delta;
  }

  public void resetRaceTime() {
    accumulatedRaceTime = 0.0f;
  }

  public boolean hasRacedInCurrentHeat() {
    return hasRacedInCurrentHeat;
  }

  public void setHasRacedInCurrentHeat(boolean b) {
    this.hasRacedInCurrentHeat = b;
  }

  public boolean isAutoStartFired() {
    return autoStartFired;
  }

  public void setAutoStartFired(boolean b) {
    this.autoStartFired = b;
  }

  public boolean isAutoAdvanceFired() {
    return autoAdvanceFired;
  }

  public void setAutoAdvanceFired(boolean b) {
    this.autoAdvanceFired = b;
  }

  public double getAutoStartRemaining() {
    if (state instanceof RaceOver
        || state instanceof Paused
        || state instanceof Racing
        || state instanceof HeatOver) {
      return 0.0;
    }
    return autoStartRemaining;
  }

  public void setAutoStartRemaining(double d) {
    this.autoStartRemaining = d;
  }

  public double getAutoAdvanceRemaining() {
    if (state instanceof RaceOver || state instanceof Paused || state instanceof Racing) {
      EventExecutionManager eventMgr = EventExecutionManager.getInstance();
      if (eventMgr.isEventActive() && eventMgr.getAutoAdvanceRemainingSeconds() > 0) {
        return eventMgr.getAutoAdvanceRemainingSeconds();
      }
      return 0.0;
    }
    EventExecutionManager eventMgr = EventExecutionManager.getInstance();
    if (eventMgr.isEventActive() && eventMgr.getAutoAdvanceRemainingSeconds() > 0) {
      return eventMgr.getAutoAdvanceRemainingSeconds();
    }
    return autoAdvanceRemaining;
  }

  public void setAutoAdvanceRemaining(double d) {
    this.autoAdvanceRemaining = d;
  }

  public void clearAutoTimers() {
    this.autoStartRemaining = 0;
    this.autoAdvanceRemaining = 0;
    EventExecutionManager.getInstance().cancelAutoAdvanceTimer();
  }

  public boolean isMainPower() {
    return mainPower != null && mainPower.booleanValue();
  }

  public boolean isLanePower(int lane) {
    if (lanePower != null && lane >= 0 && lane < lanePower.length && lanePower[lane] != null) {
      return lanePower[lane].booleanValue();
    }
    return false;
  }

  public void setMainPower(boolean on) {
    boolean mainPowerChanged = (this.mainPower == null || this.mainPower.booleanValue() != on);
    if (mainPowerChanged) {
      logger.info("Race.setMainPower called: on={}", on);
      this.mainPower = on;
      if (hardwareManager.getProtocols() != null) {
        hardwareManager.getProtocols().setMainPower(on);
      }
    }
    syncLanePowerWithState(on);
  }

  public void restoreTrackPower() {
    logger.info("Race.restoreTrackPower called");
    this.mainPower = true;
    if (hardwareManager.getProtocols() != null) {
      hardwareManager.getProtocols().setMainPower(true);
    }
    setLanePower(true, -1);
  }

  public void forceUserMainPower(boolean on) {
    logger.info("Race.forceUserMainPower (manual power toggle) called: on={}", on);
    this.mainPower = on;
    if (hardwareManager.getProtocols() != null) {
      hardwareManager.getProtocols().forceMainPower(on);
      if (!hardwareManager.getProtocols().hasMainRelay()
          && hardwareManager.getProtocols().hasPerLaneRelays()) {
        forceLanePower(on, -1);
      }
    }
  }

  public com.antigravity.models.Race getRaceModel() { // fqn-collision
    return model;
  }

  public void setRaceModel(com.antigravity.models.Race model) { // fqn-collision
    this.model = model;
  }

  public List<CustomRotation> getCustomRotations() {
    return customRotations;
  }

  public String getCustomRotationAssetName() {
    if (this.customRotationAssetName != null && !this.customRotationAssetName.isEmpty()) {
      return this.customRotationAssetName;
    }
    String assetId = this.model != null ? this.model.getCustomRotationAssetId() : null;
    if (databaseContext == null) {
      if (this.model != null && this.model.getCustomRotationAssetName() != null) {
        this.customRotationAssetName = this.model.getCustomRotationAssetName();
        return this.customRotationAssetName;
      }
      return null;
    }
    try {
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
      if (asset == null && this.model != null && this.model.getCustomRotationAssetName() != null) {
        asset =
            assetService.getAssetByNameAndType(
                this.model.getCustomRotationAssetName(), "custom_rotation");
        if (asset == null) {
          asset = assetService.getAssetByName(this.model.getCustomRotationAssetName());
        }
      }
      if (asset == null && this.track != null && this.track.getLanes() != null) {
        asset = assetService.getCustomRotationAssetForLanes(this.track.getLanes().size());
      }
      if (asset != null && asset.getName() != null && !asset.getName().isEmpty()) {
        this.customRotationAssetName = asset.getName();
        return this.customRotationAssetName;
      }
    } catch (Exception e) {
      logger.warn("Failed to resolve custom rotation asset name for ID {}", assetId, e);
    }
    if (this.model != null && this.model.getCustomRotationAssetName() != null) {
      this.customRotationAssetName = this.model.getCustomRotationAssetName();
      return this.customRotationAssetName;
    }
    return null;
  }

  public void setCustomRotationAssetName(String customRotationAssetName) {
    this.customRotationAssetName = customRotationAssetName;
  }

  public Object getCustomRotationsDisplay() {
    String assetName = getCustomRotationAssetName();
    if (assetName != null && !assetName.isEmpty()) {
      return assetName;
    }
    if (this.model != null
        && this.model.getCustomRotations() != null
        && !this.model.getCustomRotations().isEmpty()) {
      return this.model.getCustomRotations();
    }
    return "[]";
  }

  public DatabaseContext getDatabaseContext() {
    return databaseContext;
  }

  public boolean isDemoMode() {
    return isDemoMode;
  }

  @Override
  public boolean isFuelRace() {
    FuelOptions analogFuel = getFuelOptions();
    FuelOptions digitalFuel =
        getRaceModel() != null ? getRaceModel().getDigitalFuelOptions() : null;
    return (analogFuel != null && analogFuel.isEnabled())
        || (digitalFuel != null && digitalFuel.isEnabled());
  }

  public FuelOptions getFuelOptions() {
    if (track != null && track.hasDigitalFuel()) {
      return model.getDigitalFuelOptions();
    }
    return model.getFuelOptions();
  }

  private void initializeFuelLevels() {
    FuelOptions fuelOptions = getFuelOptions();
    if (fuelOptions != null && fuelOptions.isEnabled()) {
      double initialLevel = (fuelOptions.getCapacity() * fuelOptions.getStartLevel()) / 100.0;
      for (int i = 0; i < drivers.size(); i++) {
        RaceParticipant driver = drivers.get(i);
        driver.setFuelLevel(initialLevel);
        setFuelLevel(i, initialLevel, fuelOptions.getCapacity());
      }
    }
  }

  public void initializeHardwareState() {
    this.hardwareManager.initializeHardwareState();
  }

  private List<CustomRotation> resolveCustomRotations(String assetId, int numLanes) {
    if (databaseContext == null) return null;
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
    if (asset == null) return null;
    if (asset.getName() != null && !asset.getName().isEmpty()) {
      this.customRotationAssetName = asset.getName();
    }
    if (asset.getCustomRotationsCount() == 0) return null;
    List<CustomRotation> result = new ArrayList<>();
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
      result.add(new CustomRotation(protoRot.getNumDrivers(), heats, protoRot.getDescription()));
    }
    return result;
  }

  public boolean isTimeBasedRanking() {
    if (model == null || model.getOverallScoring() == null) return false;
    OverallRanking method = model.getOverallScoring().getRankingMethod();
    return method == OverallRanking.FASTEST_LAP
        || method == OverallRanking.TOTAL_TIME
        || method == OverallRanking.AVERAGE_LAP;
  }

  public void resetHeatRecords() {
    recordsManager.resetHeatRecords();
  }

  public RaceTime buildRaceTime() {
    return RaceTime.newBuilder()
        .setTime(getRaceTime())
        .setAutoStartRemaining(getAutoStartRemaining())
        .setAutoAdvanceRemaining(getAutoAdvanceRemaining())
        .setRacingYellowRestartRemaining(RaceStateMapper.restartCountdownRemaining(state))
        .build();
  }

  public void broadcastTime() {
    broadcast(RaceData.newBuilder().setRaceTime(buildRaceTime()).build());
  }

  public void broadcast(GeneratedMessageV3 message) {
    ClientSubscriptionManager.getInstance().broadcast(message);
  }

  public synchronized void broadcastFuelLevels() {
    if (currentHeat == null || currentHeat.getDrivers() == null) return;
    FuelOptions analogFuel = getFuelOptions();
    FuelOptions digitalFuel =
        getRaceModel() != null ? getRaceModel().getDigitalFuelOptions() : null;

    if ((analogFuel == null || !analogFuel.isEnabled())
        && (digitalFuel == null || !digitalFuel.isEnabled())) {
      return;
    }

    for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
      DriverHeatData driverData = currentHeat.getDrivers().get(i);
      if (driverData != null && driverData.getDriver() != null) {
        RaceParticipant participant = driverData.getDriver();
        RaceFlag laneFlag = state != null ? state.getLaneFlagType(this, i) : RaceFlag.UNKNOWN_FLAG;
        driverData.setFlag(laneFlag);

        CarLocation currentLoc = driverData.getCurrentLocation();
        com.antigravity.proto.CarData.Builder carDataBuilder = // fqn-collision
            com.antigravity.proto.CarData.newBuilder() // fqn-collision
                .setLane(i)
                .setFuelLevel(participant.getFuelLevel())
                .setIsRefueling(driverData.isRefueling())
                .setCanRefuel(driverData.isCanRefuel())
                .setFlag(laneFlag);
        if (currentLoc != null) {
          carDataBuilder.setLocation(currentLoc.getValue());
        }
        com.antigravity.proto.CarData carData = carDataBuilder.build(); // fqn-collision

        broadcast(RaceData.newBuilder().setCarData(carData).build());
      }
    }
  }

  public void syncRaceState() {
    RaceState protoState = getProtoState(state);
    RaceFlag protoFlag = state.getFlagType(this);
    syncRaceState(protoState, protoFlag, getAutoStartRemaining() + getAutoAdvanceRemaining());
  }

  public void syncRaceState(RaceState protoState, RaceFlag protoFlag, double countdown) {
    if (hardwareManager.getProtocols() != null) {
      hardwareManager.getProtocols().setRaceState(protoState, protoFlag, countdown);
    }
  }

  public synchronized void changeState(IRaceState newState) {
    if (this.stopped) {
      return;
    }
    logger.info(
        "Race state transition: {} -> {}",
        this.state != null ? this.state.getClass().getSimpleName() : "null",
        newState != null ? newState.getClass().getSimpleName() : "null");
    if (this.state != null) {
      this.state.exit(this);
    }
    this.state = newState;
    this.state.enter(this);

    broadcastCurrentState();

    if (state instanceof RaceOver) {
      ClientSubscriptionManager.getInstance()
          .deleteAutoSaveAsync(model.getEntityId(), isDemoMode());
    } else if (state instanceof Paused || state instanceof HeatOver) {
      ClientSubscriptionManager.getInstance().autoSaveAsync(this);
    }
  }

  /** Sends the current race state and flag to the clients and the hardware. */
  public synchronized void broadcastCurrentState() {
    RaceState protoState = getProtoState(state);
    RaceFlag protoFlag = state.getFlagType(this);
    broadcastState(protoState, protoFlag, getAutoStartRemaining() + getAutoAdvanceRemaining());
  }

  public void setRaceState(RaceState protoState, RaceFlag protoFlag, double countdown) {
    broadcastState(protoState, protoFlag, countdown);
  }

  private void broadcastState(RaceState protoState, RaceFlag protoFlag, double countdown) {
    RaceData.Builder dataBuilder =
        RaceData.newBuilder()
            .setRaceState(protoState)
            .setFlag(protoFlag)
            .setRaceTime(buildRaceTime());

    if (currentHeat != null && currentHeat.getDrivers() != null) {
      for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
        DriverHeatData dhd = currentHeat.getDrivers().get(i);
        if (dhd != null) {
          dhd.setFinished(state.isDriverFinished(this, i, dhd));
          dhd.setFlag(state.getLaneFlagType(this, i));
        }
      }
      dataBuilder.setRace(
          com.antigravity.proto.Race.newBuilder() // fqn-collision
              .setCurrentHeat(HeatConverter.toProto(currentHeat, new HashSet<>()))
              .build());
    }
    broadcast(dataBuilder.build());

    if (hardwareManager.getProtocols() != null) {
      hardwareManager.getProtocols().setRaceState(protoState, protoFlag, countdown);
    }
    updatePowerForFlag(protoFlag);
  }

  public void broadcastFlag(RaceFlag flag) {
    if (currentHeat != null && currentHeat.getDrivers() != null) {
      for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
        DriverHeatData dhd = currentHeat.getDrivers().get(i);
        if (dhd != null) {
          dhd.setFinished(state.isDriverFinished(this, i, dhd));
          dhd.setFlag(state.getLaneFlagType(this, i));
        }
      }
      broadcast(
          RaceData.newBuilder()
              .setFlag(flag)
              .setRace(
                  com.antigravity.proto.Race.newBuilder() // fqn-collision
                      .setCurrentHeat(HeatConverter.toProto(currentHeat, new HashSet<>()))
                      .build())
              .build());
    } else {
      broadcast(RaceData.newBuilder().setFlag(flag).build());
    }

    if (hardwareManager != null && hardwareManager.getProtocols() != null) {
      hardwareManager
          .getProtocols()
          .setRaceState(
              getProtoState(state), flag, getAutoStartRemaining() + getAutoAdvanceRemaining());
    }
    updatePowerForFlag(flag);
  }

  public synchronized boolean startRace() {
    if (this.stopped) {
      return false;
    }
    if (hardwareManager.getProtocols() != null && !hardwareManager.getProtocols().isHealthy()) {
      logger.warn("startRace: protocol reports unhealthy not starting.");
      return false;
    }
    state.start(this);
    return true;
  }

  public synchronized void recordTrackCall(int lane) {
    if (currentHeat != null) {
      if (lane >= 0 && currentHeat.getDrivers() != null && lane < currentHeat.getDrivers().size()) {
        DriverHeatData dhd = currentHeat.getDrivers().get(lane);
        if (dhd != null) {
          dhd.incrementTrackCalls();
          logger.info("Recorded track call for lane {}. New count: {}", lane, dhd.getTrackCalls());
        }
      } else {
        currentHeat.incrementMasterTrackCalls();
        logger.info(
            "Recorded master track call. New master count: {}", currentHeat.getMasterTrackCalls());
      }
      currentHeat.incrementTrackCalls();
    }
  }

  public synchronized void pauseRace() {
    if (this.stopped) {
      return;
    }
    if (state instanceof Racing || (state instanceof Starting && hasRacedInCurrentHeat())) {
      recordTrackCall(-1);
    }
    state.pause(this);
  }

  public synchronized void restartHeat() {
    if (this.stopped) {
      return;
    }
    state.restartHeat(this);
    ClientSubscriptionManager.getInstance().autoSaveAsync(this);
  }

  public synchronized void skipHeat() {
    if (this.stopped) {
      return;
    }
    state.skipHeat(this);
    ClientSubscriptionManager.getInstance().autoSaveAsync(this);
  }

  public synchronized void skipRace() {
    if (this.stopped) {
      return;
    }
    if (state instanceof RaceOver) {
      throw new IllegalStateException("Cannot skip race: Race is already over.");
    }
    if (state instanceof Paused) {
      HeatScoring scoring = getRaceModel() != null ? getRaceModel().getHeatScoring() : null;
      boolean isAutoSegmentScoring =
          scoring != null
              && (scoring.getAllowFinish() == AllowFinish.NoneAutoSegments
                  || scoring.getAllowFinish() == AllowFinish.SingleLapAutoSegments);
      if (!isAutoSegmentScoring && executionManager != null) {
        executionManager.removePauseAutoSegments();
      }
    }
    changeState(new RaceOver());
  }

  public synchronized void deferHeat() {
    if (this.stopped) {
      return;
    }
    state.deferHeat(this);
    ClientSubscriptionManager.getInstance().autoSaveAsync(this);
  }

  public synchronized void stop() {
    this.stopped = true;
    SleepPreventionService.getInstance().releaseSleepLock();
    if (state != null) {
      state.exit(this);
    }
    if (hardwareManager.getProtocols() != null) {
      hardwareManager.getProtocols().clearLeds();
      hardwareManager.close();
    }
  }

  public void forceMainPowerSync() {
    hardwareManager.forceMainPowerSync();
  }

  public void setLanePower(boolean on, int lane) {
    if (lane < 0) {
      boolean anyChanged = false;
      for (int i = 0; i < track.getLanes().size(); i++) {
        if (lanePower != null && i < lanePower.length) {
          if (lanePower[i] == null || lanePower[i].booleanValue() != on) {
            lanePower[i] = on;
            anyChanged = true;
            if (hardwareManager.getProtocols() != null) {
              hardwareManager.getProtocols().setLanePower(on, i);
            }
          }
        }
      }
      if (anyChanged) {
        logger.info("Race.setLanePower called: on={}, lane={}", on, lane);
      }
    } else {
      if (lanePower != null && lane < lanePower.length) {
        if (lanePower[lane] != null && lanePower[lane].booleanValue() == on) {
          return;
        }
        lanePower[lane] = on;
      }
      logger.info("Race.setLanePower called: on={}, lane={}", on, lane);
      if (hardwareManager.getProtocols() != null) {
        hardwareManager.getProtocols().setLanePower(on, lane);
      }
    }
  }

  public void forceLanePower(boolean on, int lane) {
    if (lane < 0) {
      if (track != null && track.getLanes() != null) {
        for (int i = 0; i < track.getLanes().size(); i++) {
          if (lanePower != null && i < lanePower.length) {
            lanePower[i] = on;
          }
          if (hardwareManager.getProtocols() != null) {
            hardwareManager.getProtocols().forceLanePower(on, i);
          }
        }
      }
      logger.info("Race.forceLanePower called: on={}, lane={}", on, lane);
    } else {
      if (lanePower != null && lane < lanePower.length) {
        lanePower[lane] = on;
      }
      logger.info("Race.forceLanePower called: on={}, lane={}", on, lane);
      if (hardwareManager.getProtocols() != null) {
        hardwareManager.getProtocols().forceLanePower(on, lane);
      }
    }
  }

  public void syncLanePowerWithState(boolean on) {
    if (!on) {
      setLanePower(false, -1);
      return;
    }
    if (state != null && state.getFlagType(this) == RaceFlag.GREEN_YELLOW) {
      setLanePower(true, -1);
      return;
    }
    Set<Integer> finishedLanes = executionManager.getFinishedLanes();
    for (int i = 0; i < getTrack().getLanes().size(); i++) {
      boolean hasPenalty =
          currentHeat != null
              && i < currentHeat.getDrivers().size()
              && currentHeat.getDrivers().get(i).getRemainingFalseStartTimePenalty() > 0;
      boolean isDq =
          currentHeat != null
              && i < currentHeat.getDrivers().size()
              && currentHeat.getDrivers().get(i).isDisqualified();
      setLanePower(!finishedLanes.contains(i) && !hasPenalty && !isDq, i);
    }
  }

  public void updatePowerForFlag(RaceFlag flag) {
    hardwareManager.updatePowerForFlag(flag);
  }

  public void startProtocols() {
    if (hardwareManager.getProtocols() != null) hardwareManager.getProtocols().startTimer();
  }

  public List<PartialTime> stopProtocols() {
    return hardwareManager.getProtocols() != null
        ? hardwareManager.getProtocols().stopTimer()
        : new ArrayList<>();
  }

  public void setHeatStandings(List<Integer> rankings) {
    if (hardwareManager.getProtocols() != null)
      hardwareManager.getProtocols().setHeatStandings(rankings);
  }

  public void setRefueling(int lane, boolean on) {
    if (hardwareManager.getProtocols() != null)
      hardwareManager.getProtocols().setRefueling(lane, on);
  }

  public void setFuelLevel(int lane, double fuelLevel, double capacity) {
    if (hardwareManager.getProtocols() != null)
      hardwareManager.getProtocols().setFuelLevel(lane, fuelLevel, capacity);
  }

  public void setHeatProgress(double progress) {
    if (hardwareManager.getProtocols() != null)
      hardwareManager.getProtocols().setHeatProgress(progress);
  }

  public void initializeHeatExecutionState() {
    int laneCount = (track != null && track.getLanes() != null) ? track.getLanes().size() : 0;
    this.executionManager.initialize(laneCount);
  }

  public HeatExecutionManager getHeatExecutionManager() {
    return executionManager;
  }

  public boolean isFirstHeatForDriver(String stableId, Heat currentHeat) {
    if (heats == null || heats.isEmpty()) return true;
    for (Heat heat : heats) {
      if (heat == currentHeat) {
        break;
      }
      if (heat.isStarted()) {
        for (DriverHeatData dhd : heat.getDrivers()) {
          if (dhd != null
              && dhd.getDriver() != null
              && dhd.getDriver().getStableId() != null
              && dhd.getDriver().getStableId().equals(stableId)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  public Heat getLastHeatForDriver(String stableId, Heat currentHeat) {
    if (heats == null || heats.isEmpty()) return null;
    Heat lastFound = null;
    for (Heat heat : heats) {
      if (heat == currentHeat) {
        break;
      }
      if (heat.isStarted()) {
        for (DriverHeatData dhd : heat.getDrivers()) {
          if (dhd != null
              && dhd.getDriver() != null
              && dhd.getDriver().getStableId() != null
              && dhd.getDriver().getStableId().equals(stableId)) {
            lastFound = heat;
            break;
          }
        }
      }
    }
    return lastFound;
  }

  public void prepareHeat() {
    this.hasRacedInCurrentHeat = false;
    initializeHeatExecutionState();
    FuelOptions fuelOptions = getFuelOptions();
    if (fuelOptions != null && fuelOptions.isEnabled()) {
      boolean resetAtStart = fuelOptions.isResetFuelAtHeatStart();
      double startLevel = (fuelOptions.getCapacity() * fuelOptions.getStartLevel()) / 100.0;

      if (currentHeat != null && currentHeat.getDrivers() != null) {
        for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
          DriverHeatData heatData = currentHeat.getDrivers().get(i);
          RaceParticipant participant = heatData.getDriver();
          if (participant == null || participant.getDriver() == null) continue;
          if (resetAtStart) {
            participant.setFuelLevel(startLevel);
            setFuelLevel(i, startLevel, fuelOptions.getCapacity());
          }
          heatData.setInitialFuelLevel(participant.getFuelLevel());
        }

        broadcastFuelLevels();
        updateAndBroadcastOverallStandings();
        broadcast(
            RaceData.newBuilder()
                .setHeat(
                    com.antigravity.converters.HeatConverter.toProto( // fqn-collision
                        currentHeat, new java.util.HashSet<>()))
                .build());
      }
    } else {
      if (currentHeat != null && currentHeat.getDrivers() != null) {
        for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
          DriverHeatData heatData = currentHeat.getDrivers().get(i);
          RaceParticipant participant = heatData.getDriver();
          if (participant != null) {
            heatData.setInitialFuelLevel(participant.getFuelLevel());
          }
        }
      }
    }
    refreshCarSnapshots();
    crashManager.initializeHeatDrivers(currentHeat);
    syncLanePowerWithState(true);
  }

  /**
   * Copies each entry's car onto the current heat (#1210), so the results keep the car as it ran.
   * Only while the heat hasn't been raced yet: once laps count, the snapshot stays as it was.
   */
  public void refreshCarSnapshots() {
    if (currentHeat == null || currentHeat.getDrivers() == null || hasRacedInCurrentHeat) {
      return;
    }
    List<DriverHeatData> heatDrivers = currentHeat.getDrivers();
    for (int lane = 0; lane < heatDrivers.size(); lane++) {
      DriverHeatData heatData = heatDrivers.get(lane);
      if (isCarsStayInLanes()) {
        // IROC: the car belongs to the lane; whoever races this lane in this heat drives it.
        heatData.setCar(getLaneCar(lane));
        continue;
      }
      RaceParticipant participant = heatData.getDriver();
      heatData.setCar(participant != null ? participant.carFor(heatData.getActualDriver()) : null);
    }
  }

  /** True when the race keeps the slotcars in their lanes (IROC, #1210). */
  public boolean isCarsStayInLanes() {
    return model != null && model.isCarsStayInLanes();
  }

  /** The car on each lane, by lane index (null = no car). Empty unless cars stay in lanes. */
  public List<Car> getLaneCars() {
    return Collections.unmodifiableList(laneCars);
  }

  public Car getLaneCar(int lane) {
    return lane >= 0 && lane < laneCars.size() ? laneCars.get(lane) : null;
  }

  /** Puts a car on a lane (null removes it). Takes effect from the next heat that hasn't run. */
  public void setLaneCar(int lane, Car car) {
    if (lane < 0) return;
    while (laneCars.size() <= lane) laneCars.add(null);
    laneCars.set(lane, car);
  }

  public void setLaneCars(List<Car> cars) {
    laneCars.clear();
    if (cars != null) laneCars.addAll(cars);
  }

  public void resetCurrentHeat() {
    if (currentHeat != null) {
      this.hasRacedInCurrentHeat = false;
      statistics.incrementRestartCount();
      for (DriverHeatData driverData : currentHeat.getDrivers()) driverData.reset();
      crashManager.resetCurrentHeat(currentHeat);
      currentHeat.resetTrackCalls();
      currentHeat.getHeatStandings().reset();
      currentHeat.setStarted(false);
      resetRaceTime();
      initializeHeatExecutionState();
      FuelOptions fuelOptions = getFuelOptions();
      if (fuelOptions != null && fuelOptions.isEnabled()) {
        double capacity = fuelOptions.getCapacity();
        for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
          DriverHeatData heatData = currentHeat.getDrivers().get(i);
          double fuelLevel = heatData.getInitialFuelLevel();
          heatData.getDriver().setFuelLevel(fuelLevel);
          setFuelLevel(i, fuelLevel, capacity);
        }
      }
      StandingsUpdate update = currentHeat.getHeatStandings().updateStandings();
      broadcast(
          RaceData.newBuilder()
              .setRace(
                  com.antigravity.proto.Race.newBuilder() // fqn-collision
                      .setCurrentHeat(HeatConverter.toProto(currentHeat, new HashSet<>()))
                      .build())
              .setHeat(HeatConverter.toProto(currentHeat, new HashSet<>()))
              .setStandingsUpdate(update)
              .build());
      broadcastFuelLevels();
      updateAndBroadcastOverallStandings();
      resetHeatRecords();
      broadcastRecords();
      broadcastTime();
    }
  }

  public void restartHeatForFalseStart() {
    if (currentHeat != null) {
      this.hasRacedInCurrentHeat = false;
      statistics.incrementRestartCount();
      for (DriverHeatData driverData : currentHeat.getDrivers()) {
        driverData.resetForFalseStart();
      }
      currentHeat.resetTrackCalls();
      currentHeat.getHeatStandings().reset();
      currentHeat.setStarted(false);
      resetRaceTime();
      initializeHeatExecutionState();
      FuelOptions fuelOptions = getFuelOptions();
      if (fuelOptions != null && fuelOptions.isEnabled()) {
        double capacity = fuelOptions.getCapacity();
        for (int i = 0; i < currentHeat.getDrivers().size(); i++) {
          DriverHeatData heatData = currentHeat.getDrivers().get(i);
          double fuelLevel = heatData.getInitialFuelLevel();
          heatData.getDriver().setFuelLevel(fuelLevel);
          setFuelLevel(i, fuelLevel, capacity);
        }
      }
      StandingsUpdate update = currentHeat.getHeatStandings().updateStandings();
      broadcast(
          RaceData.newBuilder()
              .setRace(
                  com.antigravity.proto.Race.newBuilder() // fqn-collision
                      .setCurrentHeat(HeatConverter.toProto(currentHeat, new HashSet<>()))
                      .build())
              .setHeat(HeatConverter.toProto(currentHeat, new HashSet<>()))
              .setStandingsUpdate(update)
              .build());
      broadcastFuelLevels();
      resetHeatRecords();
      broadcastRecords();
      broadcastTime();
      updateAndBroadcastOverallStandings();
      setAutoStartFired(false);
      setAutoAdvanceFired(false);
      changeState(new NotStarted());
    }
  }

  public synchronized void recalculateOverallStandings() {
    recalculateOverallStandings(null);
  }

  public synchronized void recalculateOverallStandings(String completedDriverParticipantId) {
    if (overallStandings != null) {
      synchronized (this.drivers) {
        overallStandings.recalculate(
            this.drivers,
            this.heats != null ? new ArrayList<>(this.heats) : null,
            this.getRaceModel() != null ? this.getRaceModel().getHeatRotationType() : null,
            completedDriverParticipantId);
        StepUpStatusCalculator.calculateStepUpStatuses(this);
      }
    }
  }

  public synchronized RaceData.Builder populateOverallStandings(RaceData.Builder dataBuilder) {
    recalculateOverallStandings();
    recordsManager.recalculateScoreRecords();
    List<com.antigravity.proto.RaceParticipant> participants = new ArrayList<>(); // fqn-collision
    synchronized (this.drivers) {
      for (RaceParticipant driver : this.drivers) {
        if (driver.getDriver() != Driver.EMPTY_DRIVER) {
          participants.add(RaceParticipantConverter.toProto(driver, new HashSet<>()));
        }
      }
    }
    dataBuilder
        .setOverallStandingsUpdate(
            OverallStandingsUpdate.newBuilder().addAllParticipants(participants).build())
        .setRecordData(getRecordData());
    GroupStandingsUpdate groupStandings = buildGroupStandingsUpdate();
    if (groupStandings != null) {
      dataBuilder.setGroupStandingsUpdate(groupStandings);
    }
    if (seasonEntityId != null && !seasonEntityId.isEmpty()) {
      dataBuilder.setRace(RaceConverter.toProto(this));
    }
    return dataBuilder;
  }

  public void updateAndBroadcastOverallStandings() {
    broadcast(populateOverallStandings(RaceData.newBuilder()).build());
  }

  private GroupStandingsUpdate buildGroupStandingsUpdate() {
    if (this.model.getGroupOptions() == null
        || !this.model.getGroupOptions().isEnabled()
        || this.currentHeat == null) {
      return null;
    }
    int currentGroup = this.currentHeat.getGroup();
    Map<String, Integer> driverToGroup = getDriverToGroup();
    List<com.antigravity.proto.RaceParticipant> groupParticipants = // fqn-collision
        new ArrayList<>();
    int groupRank = 1;
    synchronized (this.drivers) {
      for (RaceParticipant driver : this.drivers) {
        if (driver.getDriver() != Driver.EMPTY_DRIVER) {
          Integer g = driverToGroup.get(driver.getStableId());
          if (g != null && g == currentGroup) {
            com.antigravity.proto.RaceParticipant.Builder b = // fqn-collision
                RaceParticipantConverter.toProto(driver, new HashSet<>()).toBuilder();
            groupParticipants.add(b.setRank(groupRank++).build());
          }
        }
      }
    }
    return GroupStandingsUpdate.newBuilder()
        .setGroup(currentGroup)
        .addAllParticipants(groupParticipants)
        .build();
  }

  private Map<String, Integer> getDriverToGroup() {
    if (this.cachedDriverToGroup != null) {
      return this.cachedDriverToGroup;
    }
    Map<String, Integer> map = new HashMap<>();
    if (this.heats != null) {
      for (Heat heat : this.heats) {
        for (DriverHeatData dhd : heat.getDrivers()) {
          if (dhd.getDriver() != null) {
            map.put(dhd.getDriver().getStableId(), heat.getGroup());
          }
        }
      }
    }
    this.cachedDriverToGroup = map;
    return map;
  }

  public void updateScoreRecords() {
    recordsManager.updateScoreRecords();
  }

  public void resetRecords() {
    recordsManager.resetAllRecords();
    recordsManager.broadcastRecords();
  }

  @Override
  public void onLap(int lane, double lapTime, int interfaceId, int interfaceIndex) {
    if (state.onLap(lane, lapTime, interfaceId, false)) {
      if (hardwareManager != null && hardwareManager.getProtocols() != null) {
        hardwareManager.getProtocols().triggerLap(lane);
      }
      DriverHeatData dhd = currentHeat.getDrivers().get(lane);
      if (dhd != null) {
        boolean countTowardsRecords = true;
        if (!dhd.getLaps().isEmpty()) {
          countTowardsRecords = dhd.getLaps().get(dhd.getLaps().size() - 1).isCountTowardsRecords();
        }
        if (countTowardsRecords) {
          recordsManager.onLap(dhd, dhd.getLastLapTime(), lane);
        }
      }
    }
  }

  @Override
  public void onLapSensor(int lane, boolean active, int interfaceIndex) {
    if (hardwareManager != null && hardwareManager.getProtocols() != null) {
      hardwareManager.getProtocols().setLapSensor(lane, active);
    }
  }

  public RecordData getRecordData() {
    return recordsManager.getRecordData();
  }

  public RaceRecords getRecordsManager() {
    return recordsManager;
  }

  public RaceHardwareManager getHardwareManager() {
    return hardwareManager;
  }

  public void broadcastRecords() {
    recordsManager.broadcastRecords();
  }

  /** Only for testing! */
  public void injectProtocols(ProtocolDelegate protocols) {
    if (hardwareManager != null) {
      hardwareManager.setProtocols(protocols);
    }
  }

  @Override
  public void onSegment(int lane, double time, int id, int idx) {
    state.onSegment(lane, time, id);
  }

  @Override
  public synchronized void onCallbutton(int lane, int idx) {
    if (stopped) return;
    state.onCallbutton(this, lane);
    ClientSubscriptionManager.getInstance()
        .broadcastInterfaceEvent(
            InterfaceEvent.newBuilder()
                .setCallbutton(
                    CallbuttonEvent.newBuilder().setLane(lane).setInterfaceIndex(idx).build())
                .build());
  }

  public CrashAndLearnOptions getCrashAndLearnOptions() {
    return crashManager.getCrashAndLearnOptions();
  }

  public boolean isCnlEnabled() {
    return crashManager.isCnlEnabled();
  }

  public synchronized void recordCrash(int lane) {
    crashManager.recordCrash(lane);
  }

  public synchronized void updateDriverCrashes(Heat heat, DriverHeatData dhd, int newCrashes) {
    crashManager.updateDriverCrashes(heat, dhd, newCrashes);
  }

  public void calculateDqAutoSegments(DriverHeatData dhd, int lane) {
    crashManager.calculateDqAutoSegments(dhd, lane);
  }

  @Override
  public void onInterfaceStatus(InterfaceStatus s, int idx) {
    if (this.stopped) {
      return;
    }
    ClientSubscriptionManager.getInstance()
        .broadcastInterfaceEvent(
            InterfaceEvent.newBuilder()
                .setStatus(
                    InterfaceStatusEvent.newBuilder().setStatus(s).setInterfaceIndex(idx).build())
                .build());

    if (s == InterfaceStatus.DISCONNECTED) {
      stopRaceOperationsOnHardwareDisconnect();
    }
  }

  @Override
  public void onCarData(CarData cd) {
    if (this.stopped) {
      return;
    }
    state.onCarData(cd);
  }

  @Override
  public synchronized void onStartTimer(int interfaceIndex) {
    RaceHardwareEventHandler.handleStartTimer(this, interfaceIndex);
  }

  @Override
  public synchronized void onPauseTimer(int interfaceIndex) {
    RaceHardwareEventHandler.handlePauseTimer(this, interfaceIndex);
  }

  @Override
  public synchronized void onEndHeat(int interfaceIndex) {
    RaceHardwareEventHandler.handleEndHeat(this, interfaceIndex);
  }

  @Override
  public synchronized void onAbort(int interfaceIndex) {
    RaceHardwareEventHandler.handleAbort(this, interfaceIndex);
  }

  @Override
  public void onInterfaceEvent(InterfaceEvent e) {
    if (this.stopped) {
      return;
    }
    ClientSubscriptionManager.getInstance().broadcastInterfaceEvent(e);
    if (e.hasStatus() && e.getStatus().getStatus() == InterfaceStatus.DISCONNECTED) {
      stopRaceOperationsOnHardwareDisconnect();
    }
    if (e.hasAlert()) {
      handleInterfaceAlert(e.getAlert());
    }
  }

  public void handleInterfaceAlert(InterfaceAlertEvent alert) {
    if (alert != null && alert.getAlertType() == AlertType.ALERT_TYPE_BROWNOUT_RESET) {
      if (statistics != null) {
        statistics.incrementHardwareResetCount();
      }
    }
  }

  public synchronized void stopRaceOperationsOnHardwareDisconnect() {
    if (this.stopped) {
      return;
    }
    logger.warn("Track interface disconnected. Stopping all race operations until manual action.");

    EventExecutionManager.getInstance().cancelAutoAdvanceTimer();

    if (state instanceof Racing || state instanceof Starting) {
      state.pause(this);
    } else if (state instanceof NotStarted) {
      state.pause(this);
    } else if (state instanceof HeatOver) {
      state.pause(this);
    } else if (state instanceof Paused) {
      clearAutoTimers();
    } else if (state instanceof RaceOver) {
      clearAutoTimers();
    }
  }

  public boolean isLastHeat() {
    return heats.indexOf(currentHeat) == heats.size() - 1;
  }

  public boolean isFirstHeat() {
    return heats != null && !heats.isEmpty() && heats.indexOf(currentHeat) == 0;
  }

  public RaceData createSnapshot() {
    Set<String> sentIds = new HashSet<>();
    RaceData.Builder builder =
        RaceData.newBuilder()
            .setRace(RaceConverter.toProto(this, sentIds))
            .setRaceTime(
                com.antigravity.proto.RaceTime.newBuilder() // fqn-collision
                    .setTime(accumulatedRaceTime)
                    .setAutoStartRemaining(getAutoStartRemaining())
                    .setAutoAdvanceRemaining(getAutoAdvanceRemaining())
                    .build())
            .setRecordData(getRecordData());

    if (state != null) {
      builder.setRaceState(getProtoState(state));
      builder.setFlag(state.getFlagType(this));
    }

    GroupStandingsUpdate groupStandings = buildGroupStandingsUpdate();
    if (groupStandings != null) {
      builder.setGroupStandingsUpdate(groupStandings);
    }

    return builder.build();
  }

  public boolean isActive() {
    return !(state instanceof NotStarted)
        && !(state instanceof HeatOver)
        && !(state instanceof RaceOver);
  }

  public synchronized void moveToNextHeat() {
    state.nextHeat(this);
  }

  public synchronized void changeLane(int from, int to) {
    if (!state.canChangeLane(this)) {
      return;
    }
    if (from < 0 || to < 0 || from >= track.getLanes().size() || to >= track.getLanes().size()) {
      return;
    }

    // Swap in heat
    DriverHeatData fromDriver = currentHeat.getDrivers().get(from);
    DriverHeatData toDriver = currentHeat.getDrivers().get(to);
    currentHeat.getDrivers().set(from, toDriver);
    currentHeat.getDrivers().set(to, fromDriver);

    // Swap transient state
    executionManager.changeLane(from, to);

    // Re-sync lane power
    syncLanePowerWithState(mainPower);
    broadcast(HeatConverter.toProto(currentHeat, new HashSet<>()));
  }

  public static com.antigravity.proto.RaceState getProtoState(IRaceState state) { // fqn-collision
    return RaceStateMapper.toProto(state);
  }

  public RaceHeatManager getHeatManager() {
    return heatManager;
  }

  public RaceCrashManager getCrashManager() {
    return crashManager;
  }

  public synchronized ModifyHeatsResponse modifyHeats(ModifyHeatsRequest request) {
    return heatManager.modifyHeats(request);
  }

  public synchronized RegenerateHeatsResponse regenerateHeats(RegenerateHeatsRequest request) {
    return heatManager.regenerateHeats(request);
  }

  public void saveGlobalRecords() {
    recordsManager.saveGlobalRecords();
  }

  public void dumpConfiguration() {
    if (logger.isTraceEnabled()) {
      try {
        RaceConfigDump dump = new RaceConfigDump();
        dump.setRace(model);
        dump.setTrack(track);
        dump.setDrivers(drivers);
        dump.setCustomRotations(customRotations);
        if (databaseContext != null && model != null && model.getEntityId() != null) {
          DatabaseService dbService = DatabaseService.getInstance();
          if (dbService != null) {
            RecordData existingRecords =
                dbService.getRaceRecords(
                    this.databaseContext, this.model.getEntityId(), isDemoMode);
            if (existingRecords != null) {
              dump.setRecordDataBase64(
                  java.util.Base64.getEncoder().encodeToString(existingRecords.toByteArray()));
            }
          }
        }
        com.fasterxml.jackson.databind.ObjectMapper mapper =
            new com.fasterxml.jackson.databind.ObjectMapper();
        mapper.configure(
            com.fasterxml.jackson.databind.SerializationFeature.FAIL_ON_EMPTY_BEANS, false);
        String json = mapper.writeValueAsString(dump);
        logger.trace("RaceConfigDump: {}", json);
      } catch (Exception e) {
        logger.error("Failed to dump race configuration for log replay", e);
      }
    }
  }
}
