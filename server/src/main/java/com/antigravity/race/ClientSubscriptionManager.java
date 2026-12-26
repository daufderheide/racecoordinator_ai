package com.antigravity.race;

import com.antigravity.auth.AuthService;
import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Event;
import com.antigravity.proto.InterfaceEvent;
import com.antigravity.proto.InterfaceStatus;
import com.antigravity.proto.InterfaceStatusEvent;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceSubscriptionRequest;
import com.antigravity.proto.SystemState;
import com.antigravity.protocols.DefaultProtocol;
import com.antigravity.protocols.IProtocol;
import com.antigravity.protocols.ProtocolDelegate;
import com.antigravity.race.states.RaceOver;
import com.antigravity.service.DatabaseService;
import com.antigravity.service.LogReplayService;
import com.antigravity.util.NetworkUtils;
import com.google.protobuf.GeneratedMessageV3;
import io.javalin.websocket.WsContext;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class ClientSubscriptionManager {

  private static final Logger logger = LoggerFactory.getLogger(ClientSubscriptionManager.class);
  private static ClientSubscriptionManager instance;
  private Race currentRace;
  private ProtocolDelegate currentProtocol;
  private DatabaseContext databaseContext;
  private volatile boolean isShuttingDown = false;
  private final Set<WsContext> sessions = Collections.newSetFromMap(new ConcurrentHashMap<>());
  private final Set<WsContext> raceDataSubscribers =
      Collections.newSetFromMap(new ConcurrentHashMap<>());
  private final Set<WsContext> interfaceSubscribers =
      Collections.newSetFromMap(new ConcurrentHashMap<>());
  private final ScheduledExecutorService scheduler =
      Executors.newSingleThreadScheduledExecutor(
          r -> {
            Thread t = new Thread(r, "ClientSubscriptionManager-Scheduler");
            t.setDaemon(true);
            return t;
          });
  private final ExecutorService broadcastExecutor =
      Executors.newSingleThreadExecutor(
          r -> {
            Thread t = new Thread(r, "WebSocket-Broadcast");
            t.setDaemon(true);
            return t;
          });
  private final AtomicReference<GeneratedMessageV3> pendingRaceTimeMessage =
      new AtomicReference<>();
  private final AtomicBoolean raceTimeScheduled = new AtomicBoolean(false);
  private ScheduledFuture<?> cleanupFuture;
  private long cleanupGracePeriodSeconds = 10;
  private boolean hasEverHadClient = false;
  private ScheduledFuture<?> autoShutdownFuture;
  private final Object autoSaveLock = new Object();
  private ScheduledFuture<?> pendingAutoSaveTask;
  private AtomicBoolean pendingAutoSaveStarted;
  private CompletableFuture<Void> pendingAutoSaveFuture;
  private int autoShutdownDelaySeconds = 5;
  private ScheduledFuture<?> startupWatchdogFuture;
  private int startupWatchdogSeconds = 90;
  private static Runnable preShutdownHook;

  public static void setPreShutdownHook(Runnable hook) {
    preShutdownHook = hook;
  }

  private static void runPreShutdownHook() {
    if (preShutdownHook != null) {
      try {
        preShutdownHook.run();
      } catch (Exception ignored) {
      }
    }
  }

  private Runnable autoShutdownAction =
      () -> {
        if (!Boolean.getBoolean("skip.jni.load")) {
          runPreShutdownHook();
          System.exit(0);
        }
      };
  private volatile boolean lastDirectorExplicitlyUnsubscribed = false;

  private boolean autoShutdownEnabled = true;

  public synchronized void setAutoShutdownEnabled(boolean enabled) {
    this.autoShutdownEnabled = enabled;
    if (!enabled) {
      cancelStartupWatchdog();
      if (autoShutdownFuture != null) {
        autoShutdownFuture.cancel(false);
        autoShutdownFuture = null;
      }
    }
  }

  public synchronized boolean isAutoShutdownEnabled() {
    return autoShutdownEnabled;
  }

  void setAutoShutdownAction(Runnable action) {
    this.autoShutdownAction = action;
  }

  void setAutoShutdownDelaySeconds(int seconds) {
    this.autoShutdownDelaySeconds = seconds;
  }

  void setStartupWatchdogSeconds(int seconds) {
    this.startupWatchdogSeconds = seconds;
  }

  synchronized void cancelStartupWatchdog() {
    if (startupWatchdogFuture != null) {
      startupWatchdogFuture.cancel(false);
      startupWatchdogFuture = null;
    }
  }

  synchronized void scheduleStartupWatchdog() {
    cancelStartupWatchdog();
    if (!autoShutdownEnabled) {
      return;
    }
    if (startupWatchdogSeconds > 0) {
      startupWatchdogFuture =
          scheduler.schedule(
              () -> {
                synchronized (ClientSubscriptionManager.this) {
                  if (!hasEverHadClient && sessions.isEmpty()) {
                    logger.info(
                        "No client connected within startup window ({} seconds). Auto-shutting down"
                            + " server...",
                        startupWatchdogSeconds);
                    if (autoShutdownAction != null) {
                      runPreShutdownHook();
                      autoShutdownAction.run();
                    }
                  }
                }
              },
              startupWatchdogSeconds,
              TimeUnit.SECONDS);
    }
  }

  public synchronized void pruneDeadSession(WsContext ctx) {
    if (ctx == null) {
      return;
    }
    boolean wasInSessions = sessions.remove(ctx);
    boolean wasInRace = raceDataSubscribers.remove(ctx);
    boolean wasInInterface = interfaceSubscribers.remove(ctx);
    if (wasInSessions || wasInRace || wasInInterface) {
      logger.info(
          "Pruned dead/orphaned WebSocket session: {}. Remaining sessions: {}, Subscribers: {},"
              + " Interface: {}",
          System.identityHashCode(ctx),
          sessions.size(),
          raceDataSubscribers.size(),
          interfaceSubscribers.size());
      checkAutoShutdown();
      if (wasInInterface) {
        checkAndCloseProtocol();
      }
      checkAndStopRace(false);
    }
  }

  private ClientSubscriptionManager() {
    scheduleStartupWatchdog();
    // Start periodic ping task to detect and clean up dead/orphaned connections
    scheduler.scheduleAtFixedRate(
        () -> {
          try {
            List<WsContext> deadSessions = new ArrayList<>();
            for (WsContext ctx : sessions) {
              try {
                if (ctx.session == null || !ctx.session.isOpen()) {
                  deadSessions.add(ctx);
                } else {
                  ctx.session.getRemote().sendPing(ByteBuffer.wrap(new byte[0]));
                }
              } catch (Exception e) {
                logger.debug("Failed to ping session: {}", e.getMessage());
                deadSessions.add(ctx);
              }
            }
            for (WsContext dead : deadSessions) {
              pruneDeadSession(dead);
            }
          } catch (Throwable t) {
            logger.error("Error in ping scheduler", t);
          }
        },
        5,
        5,
        TimeUnit.SECONDS);
  }

  public static synchronized ClientSubscriptionManager getInstance() {
    if (instance == null) {
      instance = new ClientSubscriptionManager();
    }
    return instance;
  }

  public static synchronized void setInstance(ClientSubscriptionManager mgr) {
    if (mgr == null && instance != null) {
      if (instance.scheduler != null) {
        instance.setShuttingDown(true);
        instance.scheduler.shutdownNow();
      }
      if (instance.broadcastExecutor != null) {
        instance.broadcastExecutor.shutdownNow();
      }
    }
    instance = mgr;
  }

  public synchronized void setDatabaseContext(DatabaseContext databaseContext) {
    this.databaseContext = databaseContext;
  }

  public synchronized DatabaseContext getDatabaseContext() {
    return databaseContext;
  }

  public boolean isShuttingDown() {
    return isShuttingDown;
  }

  public void setShuttingDown(boolean shuttingDown) {
    this.isShuttingDown = shuttingDown;
    if (shuttingDown) {
      logger.info("Server shutting down. Cleaning up race and protocols...");
      cancelStartupWatchdog();
      synchronized (autoSaveLock) {
        if (pendingAutoSaveStarted != null) {
          pendingAutoSaveStarted.set(true);
          pendingAutoSaveStarted = null;
        }
        if (pendingAutoSaveTask != null) {
          pendingAutoSaveTask.cancel(true);
          pendingAutoSaveTask = null;
        }
        if (pendingAutoSaveFuture != null && !pendingAutoSaveFuture.isDone()) {
          pendingAutoSaveFuture.complete(null);
        }
      }
      setRace(null);
      setProtocol(null);
      if (autoShutdownFuture != null) {
        autoShutdownFuture.cancel(true);
        autoShutdownFuture = null;
      }
      if (cleanupFuture != null) {
        cleanupFuture.cancel(true);
        cleanupFuture = null;
      }
      for (WsContext ctx : sessions) {
        try {
          ctx.session.close();
        } catch (Exception ignored) {
        }
      }
      pendingRaceTimeMessage.set(null);
      sessions.clear();
      raceDataSubscribers.clear();
      interfaceSubscribers.clear();
    }
  }

  public synchronized void setCleanupGracePeriodSeconds(long seconds) {
    this.cleanupGracePeriodSeconds = seconds;
  }

  public synchronized void setRace(Race race) {
    cancelPendingCleanup();
    this.lastDirectorExplicitlyUnsubscribed = false;
    if (race != null && this.currentProtocol != null) {
      logger.info(
          "New race being set while standalone protocol is active. Closing standalone protocol.");
      setProtocol(null);
    }
    if (this.currentRace != null) {
      if (race == null) {
        this.currentRace.restoreTrackPower();
      }
      this.currentRace.stop();
    }
    this.currentRace = race;

    if (this.currentRace != null) {
      this.currentRace.dumpConfiguration();
      logger.info("New race set. Clients must explicitly subscribe to race data.");
      broadcastSystemState("RACE_RUNNING", "SYSTEM");
    } else {
      broadcastSystemState("IDLE", "");
    }
  }

  public synchronized Race getRace() {
    return currentRace;
  }

  public synchronized void setProtocol(ProtocolDelegate protocol) {
    logger.debug(
        "setProtocol called with: {}",
        (protocol == null ? "null" : protocol.getClass().getSimpleName()));
    if (protocol != null && this.currentRace != null) {
      logger.info("New protocol being set while race is active. Stopping race to allow take-over.");
      setRace(null);
    }
    if (this.currentProtocol != null) {
      try {
        this.currentProtocol.close();
      } catch (Exception e) {
        logger.error("Error closing protocol", e);
      }
    }
    this.currentProtocol = protocol;
  }

  public synchronized ProtocolDelegate getProtocol() {
    return currentProtocol;
  }

  public void addSession(WsContext ctx) {
    try {
      ctx.session.setIdleTimeout(15000); // 15 seconds idle timeout
    } catch (Exception e) {
      logger.warn("Failed to set idle timeout on session: {}", e.getMessage());
    }
    sessions.add(ctx);
    hasEverHadClient = true;
    cancelStartupWatchdog();
    if (autoShutdownFuture != null) {
      autoShutdownFuture.cancel(false);
      autoShutdownFuture = null;
    }
    // Remove auto-subscription: clients must call subscribe() explicitly
    // raceDataSubscribers.add(ctx);
    logger.info("New WebSocket session added. Total sessions: {}", sessions.size());
    sendInitialSnapshot(ctx);
  }

  private void sendInitialSnapshot(WsContext ctx) {
    try {
      if (currentRace != null) {
        SystemState sysState = buildSystemState("RACE_RUNNING", "SYSTEM");
        RaceData snapshot =
            currentRace.createSnapshot().toBuilder().setSystemState(sysState).build();
        if (snapshot.hasRace() && snapshot.getRace().hasCurrentHeat()) {
          logger.debug(
              "Snapshot includes Current Heat: {}",
              snapshot.getRace().getCurrentHeat().getObjectId());
        } else {
          logger.warn("Snapshot MISSING Current Heat!");
        }
        ctx.send(ByteBuffer.wrap(snapshot.toByteArray()));
      } else {
        SystemState sysState = buildSystemState("IDLE", "");
        RaceData snapshot = RaceData.newBuilder().setSystemState(sysState).build();
        ctx.send(ByteBuffer.wrap(snapshot.toByteArray()));
      }
    } catch (Exception e) {
      logger.warn("Failed to send initial snapshot to new session: {}", e.getMessage());
      pruneDeadSession(ctx);
    }
  }

  public synchronized void removeSession(WsContext ctx) {
    sessions.remove(ctx);
    raceDataSubscribers.remove(ctx);
    checkAutoShutdown();
    logger.info(
        "WebSocket session removed. Total sessions: {}, Subscribers: {}",
        sessions.size(),
        raceDataSubscribers.size());

    checkAndStopRace(false);
  }

  public synchronized void addInterfaceSession(WsContext ctx) {
    logger.debug("New Interface WebSocket session added: {}", System.identityHashCode(ctx));
    try {
      ctx.session.setIdleTimeout(15000); // 15 seconds idle timeout
    } catch (Exception e) {
      logger.warn("Failed to set idle timeout on interface session: {}", e.getMessage());
    }
    sessions.add(ctx);
    hasEverHadClient = true;
    cancelStartupWatchdog();
    if (autoShutdownFuture != null) {
      autoShutdownFuture.cancel(false);
      autoShutdownFuture = null;
    }
    interfaceSubscribers.add(ctx);
    logger.info(
        "New Interface WebSocket session added. Total sessions: {}, Interface Subscribers: {}",
        sessions.size(),
        interfaceSubscribers.size());

    if (currentRace != null
        && currentRace.getHardwareManager() != null
        && !(currentRace.getState() instanceof RaceOver)) {
      ProtocolDelegate delegate = currentRace.getHardwareManager().getProtocols();
      if (delegate != null && delegate.getProtocols() != null) {
        for (IProtocol p : delegate.getProtocols()) {
          InterfaceStatus status;
          if (p.isHealthy()) {
            status = InterfaceStatus.CONNECTED;
          } else if (p instanceof DefaultProtocol
              && ((DefaultProtocol) p).getLastHeartbeatTimeMs() == 0) {
            status = InterfaceStatus.NO_DATA;
          } else {
            status = InterfaceStatus.DISCONNECTED;
          }
          InterfaceStatusEvent.Builder statusBuilder =
              InterfaceStatusEvent.newBuilder()
                  .setStatus(status)
                  .setInterfaceIndex(p.getInterfaceIndex());
          if (p instanceof DefaultProtocol) {
            DefaultProtocol dp = (DefaultProtocol) p;
            statusBuilder.setSupportsRgbLeds(dp.supportsRgbLeds());
            String ver = dp.getVersion();
            if (ver != null) {
              statusBuilder.setVersion(ver);
            }
          }
          InterfaceEvent event =
              InterfaceEvent.newBuilder().setStatus(statusBuilder.build()).build();
          try {
            ctx.send(ByteBuffer.wrap(event.toByteArray()));
          } catch (Exception e) {
            logger.warn("Failed to send initial interface status: {}", e.getMessage());
          }
        }
      }
    }
  }

  public synchronized void removeInterfaceSession(WsContext ctx) {
    sessions.remove(ctx);
    interfaceSubscribers.remove(ctx);
    checkAutoShutdown();
    logger.info(
        "Interface WebSocket session removed. Total sessions: {}, Interface Subscribers: {}",
        sessions.size(),
        interfaceSubscribers.size());
    checkAndCloseProtocol();
    checkAndStopRace(false);
  }

  private synchronized void checkAutoShutdown() {
    if (!autoShutdownEnabled) {
      return;
    }
    if (sessions.isEmpty() && hasEverHadClient) {
      if (currentRace != null) {
        return;
      }
      if (autoShutdownFuture == null || autoShutdownFuture.isDone()) {
        logger.info(
            "No active sessions. Scheduling auto-shutdown in {} seconds...",
            autoShutdownDelaySeconds);
        autoShutdownFuture =
            scheduler.schedule(
                () -> {
                  if (sessions.isEmpty() && currentRace == null) {
                    logger.info("Auto-shutting down server due to 0 connected clients.");
                    if (autoShutdownAction != null) {
                      runPreShutdownHook();
                      autoShutdownAction.run();
                    }
                  }
                },
                autoShutdownDelaySeconds,
                java.util.concurrent.TimeUnit.SECONDS);
      }
    }
  }

  private synchronized void checkAndCloseProtocol() {
    if (interfaceSubscribers.isEmpty() && currentProtocol != null && currentRace == null) {
      logger.info("Last interested interface client disconnected. Closing current protocol.");
      try {
        currentProtocol.close();
      } catch (Exception e) {
        logger.error("Error closing protocol", e);
      }
      currentProtocol = null;
    }
  }

  public void handleRaceSubscription(WsContext ctx, RaceSubscriptionRequest request) {
    if (request.getSubscribe()) {
      if (isDirectorSession(ctx)) {
        this.lastDirectorExplicitlyUnsubscribed = false;
      }
      cancelPendingCleanup();
      raceDataSubscribers.add(ctx);
      logger.info("Client subscribed to race data. Subscribers: {}", raceDataSubscribers.size());
      // Send current state immediately upon subscription if race exists
      if (currentRace != null) {
        RaceData snapshot = currentRace.createSnapshot();
        if (snapshot.hasRace() && snapshot.getRace().hasCurrentHeat()) {
          logger.debug(
              "Snapshot includes Current Heat: {}",
              snapshot.getRace().getCurrentHeat().getObjectId());
        } else {
          logger.warn("Snapshot MISSING Current Heat!");
        }
        ctx.send(ByteBuffer.wrap(snapshot.toByteArray()));
      }
    } else {
      boolean wasDirector = isDirectorSession(ctx);
      raceDataSubscribers.remove(ctx);
      if (wasDirector) {
        this.lastDirectorExplicitlyUnsubscribed = true;
      }
      logger.info(
          "Client unsubscribed from race data. Subscribers: {}", raceDataSubscribers.size());
      checkAndStopRace(true);
    }
  }

  private synchronized void checkAndStopRace(boolean explicitUnsubscribe) {
    if (currentRace != null && !hasDirectorSubscribers()) {
      if (!isShuttingDown) {
        boolean immediateCleanup = explicitUnsubscribe || lastDirectorExplicitlyUnsubscribed;
        long gracePeriod = immediateCleanup ? 0 : cleanupGracePeriodSeconds;

        if (gracePeriod <= 0) {
          cancelPendingCleanup();
          performCleanup();
        } else if (cleanupFuture == null || cleanupFuture.isDone()) {
          logger.info(
              "No director subscribers left (Total Sessions: {}). Scheduling race cleanup in {} seconds...",
              sessions.size(),
              gracePeriod);
          cleanupFuture =
              scheduler.schedule(
                  () -> {
                    try {
                      performCleanup();
                    } catch (Throwable t) {
                      logger.error("Error during scheduled race cleanup", t);
                    }
                  },
                  gracePeriod,
                  TimeUnit.SECONDS);
        }
      } else {
        logger.info("Server is shutting down, preserving race state and auto-save.");
      }
    }
  }

  private synchronized void performCleanup() {
    if (!hasDirectorSubscribers() && currentRace != null) {
      logger.info(
          "Last director client disconnected/unsubscribed. Stopping and clearing current race.");
      if (currentRace.getRaceModel() != null && currentRace.getRaceModel().getEntityId() != null) {
        deleteAutoSave(currentRace.getRaceModel().getEntityId(), currentRace.isDemoMode());
      }
      cleanupFuture = null;
      setRace(null);
      checkAutoShutdown();
    }
  }

  public synchronized void forceStopRace() {
    if (currentRace != null) {
      logger.info("Force stopping current race via explicit command.");
      cancelPendingCleanup();
      if (currentRace.getRaceModel() != null && currentRace.getRaceModel().getEntityId() != null) {
        deleteAutoSave(currentRace.getRaceModel().getEntityId(), currentRace.isDemoMode());
      }
      setRace(null);
    } else {
      logger.info(
          "Force stop requested, but no race running. Broadcasting IDLE state to resync clients.");
      broadcastSystemState("IDLE", "");
    }
  }

  private synchronized void cancelPendingCleanup() {
    if (cleanupFuture != null && !cleanupFuture.isDone()) {
      logger.info("Subscriber re-connected. Cancelling pending race cleanup.");
      cleanupFuture.cancel(false);
      cleanupFuture = null;
    }
  }

  private RaceSaveData buildRaceSaveData(Race race) {
    RaceSaveData saveData = new RaceSaveData();
    saveData.setModel(race.getRaceModel());
    saveData.setTrack(race.getTrack());
    saveData.setDrivers(race.getDrivers());
    saveData.setHeats(race.getHeats());
    saveData.setStateClassName(race.getState().getClass().getName());
    saveData.setAccumulatedRaceTime(race.getRaceTime());
    saveData.setHasRacedInCurrentHeat(race.hasRacedInCurrentHeat());
    saveData.setCurrentHeatIndex(race.getHeats().indexOf(race.getCurrentHeat()));
    saveData.setDemoMode(race.isDemoMode());
    saveData.setStatistics(race.getStatistics());
    saveData.setAutoStartFired(race.isAutoStartFired());
    saveData.setAutoAdvanceFired(race.isAutoAdvanceFired());

    saveData.setAutoSave(true);
    String filename = "autosave_" + race.getRaceModel().getEntityId() + ".json";
    saveData.setSaveName(filename);
    return saveData;
  }

  private void executeUpsertAutoSave(DatabaseContext ctx, RaceSaveData saveData, String filename) {
    try {
      DatabaseService dbService = DatabaseService.getInstance();
      dbService.upsertAutoSave(ctx, saveData);
      logger.info("Auto-saved race to database: {}", filename);
    } catch (Exception e) {
      if (!isShuttingDown) {
        logger.error("Error during auto-save", e);
      }
    }
  }

  public CompletableFuture<Void> autoSaveAsync(Race race) {
    if (race == null || databaseContext == null || databaseContext.getConnection() == null) {
      return CompletableFuture.completedFuture(null);
    }
    synchronized (autoSaveLock) {
      try {
        final DatabaseContext ctx = databaseContext;
        RaceSaveData saveData = buildRaceSaveData(race);
        String filename = saveData.getSaveName();

        final AtomicBoolean taskStarted = new AtomicBoolean(false);
        boolean cancelledBeforeStart = false;
        if (pendingAutoSaveTask != null && !pendingAutoSaveTask.isDone()) {
          pendingAutoSaveTask.cancel(false);
          if (pendingAutoSaveStarted != null && pendingAutoSaveStarted.compareAndSet(false, true)) {
            cancelledBeforeStart = true;
          }
        }
        if (!cancelledBeforeStart
            || pendingAutoSaveFuture == null
            || pendingAutoSaveFuture.isDone()) {
          pendingAutoSaveFuture = new CompletableFuture<>();
        }
        final CompletableFuture<Void> future = pendingAutoSaveFuture;
        pendingAutoSaveStarted = taskStarted;

        pendingAutoSaveTask =
            scheduler.schedule(
                () -> {
                  if (!taskStarted.compareAndSet(false, true)) {
                    return;
                  }
                  try {
                    executeUpsertAutoSave(ctx, saveData, filename);
                    future.complete(null);
                  } catch (Throwable t) {
                    future.completeExceptionally(t);
                  }
                },
                150,
                TimeUnit.MILLISECONDS);

        return future;
      } catch (Exception e) {
        if (!isShuttingDown) {
          logger.error("Error preparing auto-save data", e);
        }
        CompletableFuture<Void> failed = new CompletableFuture<>();
        failed.completeExceptionally(e);
        return failed;
      }
    }
  }

  public void autoSave(Race race) {
    if (race == null || databaseContext == null || databaseContext.getConnection() == null) {
      return;
    }
    if (Thread.currentThread().getName().startsWith("ClientSubscriptionManager-Scheduler")) {
      try {
        RaceSaveData saveData = buildRaceSaveData(race);
        executeUpsertAutoSave(databaseContext, saveData, saveData.getSaveName());
      } catch (Exception e) {
        if (!isShuttingDown) {
          logger.error("Error during auto-save on scheduler thread", e);
        }
      }
      return;
    }
    try {
      autoSaveAsync(race).get(5, TimeUnit.SECONDS);
    } catch (Exception e) {
      if (!isShuttingDown) {
        logger.warn("Synchronous autoSave timed out or failed: {}", e.getMessage());
      }
    }
  }

  private void executeDeleteAutoSave(DatabaseContext ctx, String filename, boolean isDemo) {
    try {
      DatabaseService dbService = DatabaseService.getInstance();
      boolean deleted = dbService.deleteSavedRace(ctx, filename, isDemo);
      if (deleted) {
        logger.info("Deleted auto-save from db (demo={}): {}", isDemo, filename);
      }
    } catch (Exception e) {
      if (!isShuttingDown) {
        logger.error("Error deleting auto-save", e);
      }
    }
  }

  public CompletableFuture<Void> deleteAutoSaveAsync(String raceId, boolean isDemo) {
    synchronized (autoSaveLock) {
      if (pendingAutoSaveStarted != null) {
        pendingAutoSaveStarted.set(true);
      }
      if (pendingAutoSaveTask != null && !pendingAutoSaveTask.isDone()) {
        pendingAutoSaveTask.cancel(false);
      }
      if (pendingAutoSaveFuture != null && !pendingAutoSaveFuture.isDone()) {
        pendingAutoSaveFuture.complete(null);
      }
    }
    if (databaseContext == null || databaseContext.getConnection() == null || raceId == null) {
      return CompletableFuture.completedFuture(null);
    }
    final DatabaseContext ctx = databaseContext;
    String filename = "autosave_" + raceId + ".json";
    return CompletableFuture.runAsync(
        () -> executeDeleteAutoSave(ctx, filename, isDemo), scheduler);
  }

  public void deleteAutoSave(String raceId, boolean isDemo) {
    if (databaseContext == null || databaseContext.getConnection() == null || raceId == null) {
      return;
    }
    if (Thread.currentThread().getName().startsWith("ClientSubscriptionManager-Scheduler")) {
      executeDeleteAutoSave(databaseContext, "autosave_" + raceId + ".json", isDemo);
      return;
    }
    try {
      deleteAutoSaveAsync(raceId, isDemo).get(5, TimeUnit.SECONDS);
    } catch (Exception e) {
      if (!isShuttingDown) {
        logger.warn("Synchronous deleteAutoSave timed out or failed: {}", e.getMessage());
      }
    }
  }

  public boolean hasSubscribers() {
    return !raceDataSubscribers.isEmpty();
  }

  public boolean isDirectorSession(WsContext ctx) {
    try {
      String intent = ctx.queryParam("intent");
      if ("preview".equals(intent)) {
        return false;
      }

      // 1. Localhost Auto-Admin
      String remoteIp = ctx.session.getRemoteAddress().getAddress().getHostAddress();
      if (NetworkUtils.isLocalhost(remoteIp, null)) {
        return true;
      }
      // 2. Token-based Director
      String token = ctx.queryParam("token");
      if (token != null && AuthService.getInstance().isValidToken(token)) {
        return true;
      }
    } catch (Exception e) {
      logger.error("Error identifying role for WebSocket session", e);
    }
    return false;
  }

  public boolean hasDirectorSubscribers() {
    return raceDataSubscribers.stream().anyMatch(this::isDirectorSession);
  }

  public void broadcast(GeneratedMessageV3 message) {
    broadcastAsync(message);
  }

  public CompletableFuture<Void> broadcastAsync(GeneratedMessageV3 message) {
    if (raceDataSubscribers.isEmpty()) {
      return CompletableFuture.completedFuture(null);
    }

    if (isPureRaceTime(message)) {
      pendingRaceTimeMessage.set(message);
      CompletableFuture<Void> future = new CompletableFuture<>();
      if (raceTimeScheduled.compareAndSet(false, true)) {
        broadcastExecutor.submit(
            () -> {
              processPendingRaceTime();
              future.complete(null);
            });
      } else {
        future.complete(null);
      }
      return future;
    }

    if (message instanceof RaceData) {
      RaceData rd = (RaceData) message;
      if (rd.hasRaceState() || rd.hasRaceTime()) {
        pendingRaceTimeMessage.set(null);
      }
    }

    byte[] bytes = message.toByteArray();
    return CompletableFuture.runAsync(
        () -> sendToRaceDataSubscribers(bytes, message.getClass().getSimpleName()),
        broadcastExecutor);
  }

  public void flushBroadcasts() {
    try {
      broadcastExecutor.submit(() -> {}).get(2, TimeUnit.SECONDS);
    } catch (Exception ignored) {
    }
  }

  private void processPendingRaceTime() {
    GeneratedMessageV3 msg = pendingRaceTimeMessage.getAndSet(null);
    raceTimeScheduled.set(false);
    if (msg != null) {
      byte[] bt = msg.toByteArray();
      sendToRaceDataSubscribers(bt, "RaceTime");
    }
    if (pendingRaceTimeMessage.get() != null && raceTimeScheduled.compareAndSet(false, true)) {
      broadcastExecutor.submit(this::processPendingRaceTime);
    }
  }

  private void sendToRaceDataSubscribers(byte[] bytes, String msgName) {
    if (raceDataSubscribers.isEmpty()) {
      return;
    }
    long startNs = System.nanoTime();
    List<WsContext> failedSubscribers = new ArrayList<>();
    raceDataSubscribers.forEach(
        ctx -> {
          try {
            ctx.send(ByteBuffer.wrap(bytes));
          } catch (Exception e) {
            logger.warn("Failed to broadcast message to subscriber: {}", e.getMessage());
            failedSubscribers.add(ctx);
          }
        });

    if (!failedSubscribers.isEmpty()) {
      for (WsContext ctx : failedSubscribers) {
        pruneDeadSession(ctx);
      }
    }

    long elapsedNs = System.nanoTime() - startNs;
    if (elapsedNs > 25_000_000L) {
      logger.warn(
          "[PERF] WebSocket broadcast took {} ms ({} subscribers, msg: {})",
          elapsedNs / 1_000_000L,
          raceDataSubscribers.size(),
          msgName);
    }
  }

  private boolean isPureRaceTime(GeneratedMessageV3 message) {
    if (!(message instanceof RaceData)) {
      return false;
    }
    RaceData rd = (RaceData) message;
    return rd.hasRaceTime()
        && !rd.hasLap()
        && !rd.hasStandingsUpdate()
        && !rd.hasOverallStandingsUpdate()
        && !rd.hasRace()
        && !rd.hasCarData()
        && !rd.hasSegment()
        && !rd.hasFlag()
        && !rd.hasRecordData()
        && !rd.hasHeat()
        && !rd.hasSystemState()
        && !rd.hasGroupStandingsUpdate()
        && !rd.hasRaceState();
  }

  public void broadcastSystemState() {
    broadcastSystemState(
        currentRace != null ? "RACE_RUNNING" : "IDLE", currentRace != null ? "SYSTEM" : "");
  }

  public SystemState buildSystemState(String resourceLockState, String ownerId) {
    boolean isReplay =
        DatabaseService.getInstance() != null && DatabaseService.getInstance().isReplayMode();
    SystemState.Builder stateBuilder =
        SystemState.newBuilder()
            .setResourceLockState(resourceLockState)
            .setOwnerId(ownerId)
            .setIsReplayMode(isReplay);

    if (isReplay) {
      LogReplayService replayService = LogReplayService.getInstance();
      if (replayService != null) {
        stateBuilder.setLogReplayStatus(replayService.getLogReplayStatus());
      }
    }

    boolean canManualStart = true;
    boolean canManualPause = true;
    boolean canManualRestart = true;

    if (this.currentRace != null && this.currentRace.getHardwareManager() != null) {
      stateBuilder.setHasMainRelay(this.currentRace.getHardwareManager().hasMainRelay());
      stateBuilder.setHasPerLaneRelays(this.currentRace.getHardwareManager().hasPerLaneRelays());
      canManualStart = this.currentRace.getHardwareManager().canManualStart();
      canManualPause = this.currentRace.getHardwareManager().canManualPause();
      canManualRestart = this.currentRace.getHardwareManager().canManualRestart();
    } else if (this.currentProtocol != null) {
      stateBuilder.setHasMainRelay(this.currentProtocol.hasMainRelay());
      stateBuilder.setHasPerLaneRelays(this.currentProtocol.hasPerLaneRelays());
      canManualStart = this.currentProtocol.canManualStart();
      canManualPause = this.currentProtocol.canManualPause();
      canManualRestart = this.currentProtocol.canManualRestart();
    }
    stateBuilder.setCanManualStart(canManualStart);
    stateBuilder.setCanManualPause(canManualPause);
    stateBuilder.setCanManualRestart(canManualRestart);

    if (this.currentRace != null
        && this.currentRace.getRaceModel() != null
        && this.currentRace.getRaceModel().getEntityId() != null) {
      stateBuilder.setActiveRaceId(this.currentRace.getRaceModel().getEntityId());
    }
    if (this.currentRace != null && EventExecutionManager.getInstance().isEventActive()) {
      Event activeEvent = EventExecutionManager.getInstance().getActiveEvent();
      if (activeEvent != null && activeEvent.getEntityId() != null) {
        stateBuilder.setActiveEventId(activeEvent.getEntityId());
      }
    }

    return stateBuilder.build();
  }

  public void broadcastSystemState(String resourceLockState, String ownerId) {
    SystemState state = buildSystemState(resourceLockState, ownerId);
    RaceData raceData = RaceData.newBuilder().setSystemState(state).build();

    // We can broadcast to all sessions, not just raceDataSubscribers, because system state is
    // global
    byte[] bytes = raceData.toByteArray();
    sessions.forEach(
        ctx -> {
          try {
            ctx.send(ByteBuffer.wrap(bytes));
          } catch (Exception e) {
            logger.warn("Failed to send system state to session: {}", e.getMessage());
          }
        });
  }

  public void broadcastInterfaceEvent(InterfaceEvent event) {
    broadcastInterfaceEventAsync(event);
  }

  public CompletableFuture<Void> broadcastInterfaceEventAsync(InterfaceEvent event) {
    if (interfaceSubscribers.isEmpty()) {
      return CompletableFuture.completedFuture(null);
    }
    if (currentRace != null && (currentRace.getState() instanceof RaceOver)) {
      return CompletableFuture.completedFuture(null);
    }

    List<WsContext> targets = new ArrayList<>(interfaceSubscribers);
    if (targets.isEmpty()) {
      return CompletableFuture.completedFuture(null);
    }

    byte[] bytes = event.toByteArray();
    return CompletableFuture.runAsync(
        () -> {
          for (WsContext session : targets) {
            try {
              session.send(ByteBuffer.wrap(bytes));
            } catch (Exception e) {
              // Ignore or log
            }
          }
        },
        broadcastExecutor);
  }

  public synchronized int getActiveSessionCount() {
    return sessions.size();
  }

  public synchronized boolean isPendingAutoShutdown() {
    return autoShutdownFuture != null || isShuttingDown;
  }
}
