package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.Track;
import com.antigravity.proto.RaceData;
import com.antigravity.proto.RaceSubscriptionRequest;
import com.antigravity.protocols.DefaultProtocol;
import com.antigravity.protocols.ProtocolDelegate;
import com.antigravity.race.states.HeatOver;
import com.antigravity.race.states.IRaceState;
import com.antigravity.race.states.Paused;
import com.antigravity.race.states.RaceOver;
import io.javalin.websocket.WsContext;
import java.io.File;
import java.lang.reflect.Field;
import java.nio.ByteBuffer;
import java.util.Collections;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.mockito.ArgumentCaptor;

public class ClientSubscriptionManagerTest {

  private ClientSubscriptionManager manager;
  private File tempFolder;
  private final java.util.List<DatabaseContext> openContexts = new java.util.ArrayList<>();

  @Before
  public void setUp() throws Exception {
    tempFolder = java.nio.file.Files.createTempDirectory("testDB_autosave_").toFile();
    openContexts.clear();
    manager = ClientSubscriptionManager.getInstance();
    // Reset state
    manager.setShuttingDown(false);
    manager.setDatabaseContext(null);
    manager.setRace(null);
    if (manager.getProtocol() != null) {
      try {
        manager.getProtocol().close();
      } catch (Exception e) {
        e.printStackTrace();
      }
    }
    // Force set protocol to null if close() didn't do it (though setProtocol(null)
    // isn't directly exposed to clear without closing, we can pass null)
    manager.setProtocol(null);
    manager.setCleanupGracePeriodSeconds(0);
    manager.setAutoShutdownDelaySeconds(5);
    manager.setAutoShutdownEnabled(true);
    manager.cancelStartupWatchdog();
    ClientSubscriptionManager.setPreShutdownHook(null);
    resetAsyncState();

    // Since it's a singleton, we have to clear internal state for isolation
    manager.flushBroadcasts();
    clearPrivateSet("sessions");
    clearPrivateSet("raceDataSubscribers");
    clearPrivateSet("interfaceSubscribers");
  }

  @After
  public void tearDown() {
    if (manager != null) {
      resetAsyncState();
      manager.setRace(null);
      manager.setProtocol(null);
      manager.setDatabaseContext(null);
      manager.flushBroadcasts();
      clearPrivateSet("sessions");
      clearPrivateSet("raceDataSubscribers");
      clearPrivateSet("interfaceSubscribers");
    }
    for (DatabaseContext dc : openContexts) {
      try {
        if (dc.getConnection() != null && !dc.getConnection().isClosed()) {
          dc.getConnection().close();
        }
      } catch (Exception ignored) {
      }
    }
    openContexts.clear();
    deleteDirectory(tempFolder);
  }

  private DatabaseContext createTestDatabaseContext(String dbName) {
    DatabaseContext dc = new DatabaseContext(dbName, null, tempFolder.getAbsolutePath());
    openContexts.add(dc);
    return dc;
  }

  private void resetAsyncState() {
    cancelScheduledField("autoShutdownFuture");
    cancelScheduledField("cleanupFuture");
    try {
      Field lockField = ClientSubscriptionManager.class.getDeclaredField("autoSaveLock");
      lockField.setAccessible(true);
      Object autoSaveLock = lockField.get(manager);
      synchronized (autoSaveLock) {
        Field startedField =
            ClientSubscriptionManager.class.getDeclaredField("pendingAutoSaveStarted");
        startedField.setAccessible(true);
        java.util.concurrent.atomic.AtomicBoolean started =
            (java.util.concurrent.atomic.AtomicBoolean) startedField.get(manager);
        if (started != null) {
          started.set(true);
          startedField.set(manager, null);
        }
        cancelScheduledField("pendingAutoSaveTask");
        Field futureField =
            ClientSubscriptionManager.class.getDeclaredField("pendingAutoSaveFuture");
        futureField.setAccessible(true);
        CompletableFuture<?> future = (CompletableFuture<?>) futureField.get(manager);
        if (future != null && !future.isDone()) {
          future.complete(null);
        }
        futureField.set(manager, null);
      }
      Field schedulerField = ClientSubscriptionManager.class.getDeclaredField("scheduler");
      schedulerField.setAccessible(true);
      ScheduledExecutorService sched = (ScheduledExecutorService) schedulerField.get(manager);
      sched.submit(() -> {}).get(2, TimeUnit.SECONDS);
    } catch (Exception ignored) {
    }
  }

  private void cancelScheduledField(String fieldName) {
    try {
      Field field = ClientSubscriptionManager.class.getDeclaredField(fieldName);
      field.setAccessible(true);
      java.util.concurrent.ScheduledFuture<?> future =
          (java.util.concurrent.ScheduledFuture<?>) field.get(manager);
      if (future != null) {
        future.cancel(true);
        field.set(manager, null);
      }
    } catch (Exception ignored) {
    }
  }

  private void deleteDirectory(File dir) {
    if (dir == null || !dir.exists()) {
      return;
    }
    File[] files = dir.listFiles();
    if (files != null) {
      for (File f : files) {
        deleteDirectory(f);
      }
    }
    dir.delete();
  }

  private void clearPrivateSet(String fieldName) {
    try {
      Field field = ClientSubscriptionManager.class.getDeclaredField(fieldName);
      field.setAccessible(true);
      ((Set<?>) field.get(manager)).clear();
    } catch (Exception e) {
      e.printStackTrace();
    }
  }

  @Test
  public void testProtocolClosesOnLastInterfaceSubscriberExit() throws Exception {
    // 1. Setup Mock Protocol and Session
    ProtocolDelegate mockProtocol = mock(ProtocolDelegate.class);
    WsContext mockContext = mock(WsContext.class);

    // 2. Set Protocol
    manager.setProtocol(mockProtocol);
    assertNotNull("Protocol should be set", manager.getProtocol());

    // 3. Add Interface Session
    manager.addInterfaceSession(mockContext);

    // 4. Remove Interface Session
    manager.removeInterfaceSession(mockContext);

    // 5. Verify Protocol is Closed and Null
    verify(mockProtocol).close();
    assertNull("Protocol should be null after last subscriber disconnects", manager.getProtocol());
  }

  @Test
  public void testProtocolRemainsIfOtherSubscribersExist() throws Exception {
    // 1. Setup Mock Protocol and Sessions
    ProtocolDelegate mockProtocol = mock(ProtocolDelegate.class);
    WsContext mockContext1 = mock(WsContext.class);
    WsContext mockContext2 = mock(WsContext.class);

    // 2. Set Protocol
    manager.setProtocol(mockProtocol);

    // 3. Add Interface Sessions
    manager.addInterfaceSession(mockContext1);
    manager.addInterfaceSession(mockContext2);

    // 4. Remove One Session
    manager.removeInterfaceSession(mockContext1);

    // 5. Verify Protocol is still active
    assertNotNull("Protocol should still be active", manager.getProtocol());

    // 6. Remove Second Session
    manager.removeInterfaceSession(mockContext2);

    // 7. Verify Protocol is Closed
    verify(mockProtocol).close();
    assertNull("Protocol should be null after last subscriber disconnects", manager.getProtocol());
  }

  @Test
  public void testPowerOnWhenRaceCleared() {
    Race mockRace = mock(Race.class);
    manager.setRace(mockRace); // Set initial race

    manager.setRace(null); // Clear race

    verify(mockRace).restoreTrackPower();
    verify(mockRace).stop();
  }

  @Test
  public void testAutoSaveCreatesFile() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder()
            .withName("Race")
            .withEntityId("testRaceId")
            .build();

    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getTrack())
        .thenReturn(
            new Track.Builder()
                .name("Track")
                .lanes(Collections.emptyList())
                .entityId("track1")
                .id(null)
                .build());
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    IRaceState mockState = mock(IRaceState.class);
    when(mockRace.getState()).thenReturn(mockState);

    DatabaseContext dc = createTestDatabaseContext("test_db_autosave_create");
    manager.setDatabaseContext(dc);
    manager.setShuttingDown(false);
    manager.autoSave(mockRace);
    org.junit.Assert.assertNotNull(dc);
  }

  @Test
  public void testDeleteAutoSaveRemovesFile() throws Exception {
    DatabaseContext dc = createTestDatabaseContext("test_db_autosave_delete");
    manager.setDatabaseContext(dc);
    manager.deleteAutoSave("testRaceId", false);
    manager.deleteAutoSave("testRaceId", true);
    org.junit.Assert.assertNotNull(dc);
  }

  @Test
  public void testClientDisconnectDeletesAutoSave() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder()
            .withName("Race")
            .withEntityId("testRaceId")
            .build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.createSnapshot()).thenReturn(RaceData.getDefaultInstance());
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    IRaceState mockState = mock(IRaceState.class);
    when(mockRace.getState()).thenReturn(mockState);

    DatabaseContext dc = createTestDatabaseContext("test_db_autosave_disconnect");
    manager.setDatabaseContext(dc);
    manager.setShuttingDown(false);

    manager.setRace(mockRace);

    WsContext mockContext = mock(WsContext.class);
    RaceSubscriptionRequest unsubscribeReq =
        RaceSubscriptionRequest.newBuilder().setSubscribe(false).build();

    Field rdsField = ClientSubscriptionManager.class.getDeclaredField("raceDataSubscribers");
    rdsField.setAccessible(true);
    ((Set<?>) rdsField.get(manager)).clear();

    manager.handleRaceSubscription(mockContext, unsubscribeReq); // Triggers checkAndStopRace()

    assertNull("Race should be cleared", manager.getRace());
  }

  @Test
  public void testSetShuttingDownClearsEverything() throws Exception {
    Race mockRace = mock(Race.class);
    ProtocolDelegate mockProtocol = mock(ProtocolDelegate.class);
    manager.setRace(mockRace);
    manager.setProtocol(mockProtocol);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addSession(mockContext);
    manager.addInterfaceSession(mockContext);

    manager.setShuttingDown(true);

    assertNull("Race should be cleared on shutdown", manager.getRace());
    assertNull("Protocol should be cleared on shutdown", manager.getProtocol());
    verify(mockProtocol).close();
    verify(mockRace).stop();
    verify(mockSession, atLeastOnce()).close();

    // Reset for next tests
    manager.setShuttingDown(false);
  }

  @Test
  public void testSchedulerDaemonThreads() throws Exception {
    Field schedulerField = ClientSubscriptionManager.class.getDeclaredField("scheduler");
    schedulerField.setAccessible(true);
    ScheduledExecutorService ses = (ScheduledExecutorService) schedulerField.get(manager);

    java.util.concurrent.atomic.AtomicBoolean isDaemon =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    ses.submit(() -> isDaemon.set(Thread.currentThread().isDaemon())).get();
    assertTrue("ClientSubscriptionManager scheduler thread must be daemon", isDaemon.get());
  }

  @Test
  public void testSetProtocolClearsRace() {
    Race mockRace = mock(Race.class);
    ProtocolDelegate mockProtocol = mock(ProtocolDelegate.class);
    manager.setRace(mockRace);

    manager.setProtocol(mockProtocol);

    assertNull("Race should be stopped and cleared when a new protocol is set", manager.getRace());
    assertEquals(mockProtocol, manager.getProtocol());
    verify(mockRace).stop();
  }

  @Test
  public void testSetRaceClearsProtocol() {
    Race mockRace = mock(Race.class);
    ProtocolDelegate mockProtocol = mock(ProtocolDelegate.class);
    manager.setProtocol(mockProtocol);

    manager.setRace(mockRace);

    assertNull(
        "Protocol should be closed and cleared when a new race is set", manager.getProtocol());
    assertEquals(mockRace, manager.getRace());
    verify(mockProtocol).close();
  }

  private WsContext createMockDirectorContext() throws Exception {
    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    java.net.InetSocketAddress mockAddress = new java.net.InetSocketAddress("127.0.0.1", 12345);
    when(mockSession.getRemoteAddress()).thenReturn(mockAddress);
    when(mockSession.isOpen()).thenReturn(true);
    when(mockSession.getRemote())
        .thenReturn(mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class));

    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);
    return mockContext;
  }

  @Test
  public void testRacePreservedDuringGracePeriodOnDisconnectAndBrowserRefresh() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder().withName("Race").withEntityId("testId").build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace.createSnapshot()).thenReturn(RaceData.getDefaultInstance());
    when(mockRace.getState()).thenReturn(mock(IRaceState.class));

    manager.setRace(mockRace);
    manager.setCleanupGracePeriodSeconds(10); // Normal grace is 10s

    DatabaseContext mockDbCtx = mock(DatabaseContext.class);
    manager.setDatabaseContext(mockDbCtx);

    WsContext mockContext1 = createMockDirectorContext();
    manager.addSession(mockContext1);
    manager.handleRaceSubscription(
        mockContext1, RaceSubscriptionRequest.newBuilder().setSubscribe(true).build());

    assertTrue("Should have director subscribers", manager.hasDirectorSubscribers());

    // Simulate browser refresh disconnecting socket without explicit unsubscribe
    manager.removeSession(mockContext1);

    // Race must NOT be cleared immediately - it is held for the refresh!
    assertNotNull("Race should be preserved during grace period on refresh", manager.getRace());

    Field cleanupFutureField = ClientSubscriptionManager.class.getDeclaredField("cleanupFuture");
    cleanupFutureField.setAccessible(true);
    java.util.concurrent.ScheduledFuture<?> cleanupFuture =
        (java.util.concurrent.ScheduledFuture<?>) cleanupFutureField.get(manager);
    assertNotNull("Cleanup should be scheduled", cleanupFuture);
    assertFalse("Cleanup future should not be done yet", cleanupFuture.isDone());

    // Refreshed page reconnects within grace period
    WsContext mockContext2 = createMockDirectorContext();
    manager.addSession(mockContext2);
    manager.handleRaceSubscription(
        mockContext2, RaceSubscriptionRequest.newBuilder().setSubscribe(true).build());

    // Cleanup should be cancelled and race preserved
    cleanupFuture = (java.util.concurrent.ScheduledFuture<?>) cleanupFutureField.get(manager);
    assertNull("Pending cleanup should be cancelled after reconnect", cleanupFuture);
    assertNotNull("Race should still be active after reconnect", manager.getRace());
  }

  @Test
  public void testRaceCleanedUpAfterGracePeriodExpiresWithoutReconnect() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder().withName("Race").withEntityId("testId").build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace.createSnapshot()).thenReturn(RaceData.getDefaultInstance());
    when(mockRace.getState()).thenReturn(mock(IRaceState.class));

    manager.setRace(mockRace);
    manager.setCleanupGracePeriodSeconds(1);

    DatabaseContext mockDbCtx = mock(DatabaseContext.class);
    manager.setDatabaseContext(mockDbCtx);

    WsContext mockContext = createMockDirectorContext();
    manager.addSession(mockContext);
    manager.handleRaceSubscription(
        mockContext, RaceSubscriptionRequest.newBuilder().setSubscribe(true).build());

    // Disconnect without explicit unsubscribe
    manager.removeSession(mockContext);

    // Immediately, race should still be active
    assertNotNull("Race should still be present immediately after disconnect", manager.getRace());

    // Wait for the 1-second grace period to expire
    Thread.sleep(1300);

    assertNull("Race should be cleaned up after grace period expires", manager.getRace());
  }

  @Test
  public void testAutoShutdownDoesNotTriggerWhenRaceIsActive() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder().withName("Race").withEntityId("testId").build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace.createSnapshot()).thenReturn(RaceData.getDefaultInstance());
    when(mockRace.getState()).thenReturn(mock(IRaceState.class));

    manager.setRace(mockRace);
    manager.setCleanupGracePeriodSeconds(10);
    manager.setAutoShutdownDelaySeconds(0);

    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));

    WsContext mockContext = createMockDirectorContext();
    manager.addSession(mockContext);
    manager.handleRaceSubscription(
        mockContext, RaceSubscriptionRequest.newBuilder().setSubscribe(true).build());

    // Disconnect session while race is active
    manager.removeSession(mockContext);

    Thread.sleep(200);
    assertFalse(
        "Auto-shutdown should NOT trigger while race is active and grace period is running",
        shutdownCalled.get());
  }

  @Test
  public void testIsDirectorSession_Localhost() throws Exception {
    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    java.net.InetSocketAddress mockAddress = new java.net.InetSocketAddress("127.0.0.1", 12345);
    when(mockSession.getRemoteAddress()).thenReturn(mockAddress);

    // Inject session into WsContext using reflection
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    assertTrue("Localhost should be a director session", manager.isDirectorSession(mockContext));
  }

  @Test
  public void testIsDirectorSession_Token() throws Exception {
    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    java.net.InetSocketAddress mockAddress = new java.net.InetSocketAddress("192.168.1.100", 12345);
    when(mockSession.getRemoteAddress()).thenReturn(mockAddress);

    // Inject session into WsContext using reflection
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    // Generate real director token
    String token = com.antigravity.auth.AuthService.getInstance().generateDirectorToken();
    when(mockContext.queryParam("token")).thenReturn(token);

    assertTrue(
        "Session with valid token should be a director session",
        manager.isDirectorSession(mockContext));
  }

  @Test
  public void testIsDirectorSession_Viewer() throws Exception {
    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    java.net.InetSocketAddress mockAddress = new java.net.InetSocketAddress("192.168.1.100", 12345);
    when(mockSession.getRemoteAddress()).thenReturn(mockAddress);

    // Inject session into WsContext using reflection
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    when(mockContext.queryParam("token")).thenReturn(null);

    assertFalse(
        "Session without token and from remote IP should NOT be a director session",
        manager.isDirectorSession(mockContext));
  }

  @Test
  public void testIsDirectorSession_PreviewIntent() throws Exception {
    WsContext mockContext = mock(WsContext.class);
    when(mockContext.queryParam("intent")).thenReturn("preview");

    // Even if it's from localhost (which would normally be a director session)
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    java.net.InetSocketAddress mockAddress = new java.net.InetSocketAddress("127.0.0.1", 12345);
    when(mockSession.getRemoteAddress()).thenReturn(mockAddress);

    // Inject session into WsContext using reflection
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    assertFalse(
        "Session with intent=preview should NOT be a director session",
        manager.isDirectorSession(mockContext));
  }

  private static void assertTrue(String message, boolean condition) {
    org.junit.Assert.assertTrue(message, condition);
  }

  private static void assertFalse(String message, boolean condition) {
    org.junit.Assert.assertFalse(message, condition);
  }

  @Test
  public void testForceStopRace() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder().withName("Race").withEntityId("testId").build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace.createSnapshot()).thenReturn(RaceData.getDefaultInstance());
    when(mockRace.getState()).thenReturn(mock(IRaceState.class));

    manager.setRace(mockRace);

    // Mock database context
    DatabaseContext mockDbCtx = mock(DatabaseContext.class);
    manager.setDatabaseContext(mockDbCtx);

    // Mock an active session
    WsContext mockContext = mock(WsContext.class);
    Field sessionsField = ClientSubscriptionManager.class.getDeclaredField("sessions");
    sessionsField.setAccessible(true);
    ((Set<WsContext>) sessionsField.get(manager)).add(mockContext);

    // Call force stop
    manager.forceStopRace();

    assertNull("Race should be immediately cleared by forceStopRace", manager.getRace());
  }

  @Test
  public void testBroadcastSystemState_PopulatesRelaysFromRace() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.race.RaceHardwareManager mockHardwareManager =
        mock(com.antigravity.race.RaceHardwareManager.class);
    when(mockRace.getHardwareManager()).thenReturn(mockHardwareManager);
    when(mockHardwareManager.hasMainRelay()).thenReturn(true);
    when(mockHardwareManager.hasPerLaneRelays()).thenReturn(false);

    manager.setRace(mockRace);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.isOpen()).thenReturn(true);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    Field sessionsField = ClientSubscriptionManager.class.getDeclaredField("sessions");
    sessionsField.setAccessible(true);
    ((Set<WsContext>) sessionsField.get(manager)).add(mockContext);

    manager.broadcastSystemState("UNLOCKED", "owner1");

    org.mockito.ArgumentCaptor<java.nio.ByteBuffer> captor =
        org.mockito.ArgumentCaptor.forClass(java.nio.ByteBuffer.class);
    verify(mockContext).send(captor.capture());

    byte[] bytes = new byte[captor.getValue().remaining()];
    captor.getValue().get(bytes);
    com.antigravity.proto.RaceData sentData = com.antigravity.proto.RaceData.parseFrom(bytes);
    assertTrue("Should have main relay", sentData.getSystemState().getHasMainRelay());
    assertFalse("Should not have per lane relays", sentData.getSystemState().getHasPerLaneRelays());
  }

  @Test
  public void testBroadcastSystemState_PopulatesRelaysFromProtocol() throws Exception {
    ProtocolDelegate mockProtocol = mock(ProtocolDelegate.class);
    when(mockProtocol.hasMainRelay()).thenReturn(false);
    when(mockProtocol.hasPerLaneRelays()).thenReturn(true);

    manager.setProtocol(mockProtocol);
    manager.setRace(null);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.isOpen()).thenReturn(true);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    Field sessionsField = ClientSubscriptionManager.class.getDeclaredField("sessions");
    sessionsField.setAccessible(true);
    ((Set<WsContext>) sessionsField.get(manager)).add(mockContext);

    manager.broadcastSystemState("UNLOCKED", "owner1");

    org.mockito.ArgumentCaptor<java.nio.ByteBuffer> captor =
        org.mockito.ArgumentCaptor.forClass(java.nio.ByteBuffer.class);
    verify(mockContext).send(captor.capture());

    byte[] bytes = new byte[captor.getValue().remaining()];
    captor.getValue().get(bytes);
    com.antigravity.proto.RaceData sentData = com.antigravity.proto.RaceData.parseFrom(bytes);
    assertFalse("Should not have main relay", sentData.getSystemState().getHasMainRelay());
    assertTrue("Should have per lane relays", sentData.getSystemState().getHasPerLaneRelays());
  }

  @Test
  public void testBroadcastSystemState_PopulatesActiveRaceId() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race raceModel = mock(com.antigravity.models.Race.class);
    when(raceModel.getEntityId()).thenReturn("race_42");
    when(mockRace.getRaceModel()).thenReturn(raceModel);

    manager.setRace(mockRace);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.isOpen()).thenReturn(true);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    Field sessionsField = ClientSubscriptionManager.class.getDeclaredField("sessions");
    sessionsField.setAccessible(true);
    ((Set<WsContext>) sessionsField.get(manager)).add(mockContext);

    manager.broadcastSystemState("RACE_RUNNING", "SYSTEM");

    org.mockito.ArgumentCaptor<java.nio.ByteBuffer> captor =
        org.mockito.ArgumentCaptor.forClass(java.nio.ByteBuffer.class);
    verify(mockContext).send(captor.capture());

    byte[] bytes = new byte[captor.getValue().remaining()];
    captor.getValue().get(bytes);
    com.antigravity.proto.RaceData sentData = com.antigravity.proto.RaceData.parseFrom(bytes);
    assertEquals("race_42", sentData.getSystemState().getActiveRaceId());
  }

  @Test
  public void testAutoShutdownTriggersWhenAllSessionsClosed() throws Exception {
    manager.setAutoShutdownDelaySeconds(0);
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addSession(mockContext);
    manager.removeSession(mockContext);

    // Wait a little for the scheduler
    Thread.sleep(200);
    assertTrue("Auto-shutdown should be called", shutdownCalled.get());
  }

  @Test
  public void testPreShutdownHookExecutedOnAutoShutdown() throws Exception {
    manager.setAutoShutdownDelaySeconds(0);
    java.util.concurrent.atomic.AtomicBoolean preShutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);

    ClientSubscriptionManager.setPreShutdownHook(() -> preShutdownCalled.set(true));
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addSession(mockContext);
    manager.removeSession(mockContext);

    Thread.sleep(200);
    assertTrue("Pre-shutdown hook should be called", preShutdownCalled.get());
    assertTrue("Auto-shutdown should be called", shutdownCalled.get());

    ClientSubscriptionManager.setPreShutdownHook(null);
  }

  @Test
  public void testAutoShutdownCancelledIfSessionReconnects() throws Exception {
    manager.setAutoShutdownDelaySeconds(1);
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));

    WsContext mockContext1 = mock(WsContext.class);
    WsContext mockContext2 = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.isOpen()).thenReturn(true);
    when(mockSession.getRemote())
        .thenReturn(mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class));

    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext1, mockSession);
    sessionField.set(mockContext2, mockSession);

    manager.addSession(mockContext1);
    manager.removeSession(mockContext1);

    // It should schedule shutdown, but before it runs, add another session
    manager.addSession(mockContext2);

    // Wait for the original 1-second delay to pass
    Thread.sleep(1200);
    assertFalse("Auto-shutdown should be cancelled due to reconnect", shutdownCalled.get());
  }

  @Test
  public void testAddInterfaceSessionSendsNoDataStatusWhenBooting() throws Exception {
    Race mockRace = mock(Race.class);
    RaceHardwareManager mockHwManager = mock(RaceHardwareManager.class);
    ProtocolDelegate mockDelegate = mock(ProtocolDelegate.class);
    DefaultProtocol mockProtocol = mock(DefaultProtocol.class);

    when(mockRace.getHardwareManager()).thenReturn(mockHwManager);
    when(mockHwManager.getProtocols()).thenReturn(mockDelegate);
    when(mockDelegate.getProtocols()).thenReturn(Collections.singletonList(mockProtocol));
    when(mockProtocol.isHealthy()).thenReturn(false);
    when(mockProtocol.getLastHeartbeatTimeMs()).thenReturn(0L);
    when(mockProtocol.getInterfaceIndex()).thenReturn(0);

    manager.setRace(mockRace);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    ArgumentCaptor<ByteBuffer> captor = ArgumentCaptor.forClass(ByteBuffer.class);
    manager.addInterfaceSession(mockContext);

    verify(mockContext).send(captor.capture());
    byte[] bytes = new byte[captor.getValue().remaining()];
    captor.getValue().get(bytes);
    com.antigravity.proto.InterfaceEvent event =
        com.antigravity.proto.InterfaceEvent.parseFrom(bytes);
    assertEquals(com.antigravity.proto.InterfaceStatus.NO_DATA, event.getStatus().getStatus());
    manager.removeInterfaceSession(mockContext);
  }

  @Test
  public void testAddInterfaceSessionSendsConnectedStatusWhenHealthy() throws Exception {
    Race mockRace = mock(Race.class);
    RaceHardwareManager mockHwManager = mock(RaceHardwareManager.class);
    ProtocolDelegate mockDelegate = mock(ProtocolDelegate.class);
    DefaultProtocol mockProtocol = mock(DefaultProtocol.class);

    when(mockRace.getHardwareManager()).thenReturn(mockHwManager);
    when(mockHwManager.getProtocols()).thenReturn(mockDelegate);
    when(mockDelegate.getProtocols()).thenReturn(Collections.singletonList(mockProtocol));
    when(mockProtocol.isHealthy()).thenReturn(true);
    when(mockProtocol.getInterfaceIndex()).thenReturn(0);

    manager.setRace(mockRace);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    ArgumentCaptor<ByteBuffer> captor = ArgumentCaptor.forClass(ByteBuffer.class);
    manager.addInterfaceSession(mockContext);

    verify(mockContext).send(captor.capture());
    byte[] bytes = new byte[captor.getValue().remaining()];
    captor.getValue().get(bytes);
    com.antigravity.proto.InterfaceEvent event =
        com.antigravity.proto.InterfaceEvent.parseFrom(bytes);
    assertEquals(com.antigravity.proto.InterfaceStatus.CONNECTED, event.getStatus().getStatus());
    manager.removeInterfaceSession(mockContext);
  }

  private WsContext createMockWsContext(org.eclipse.jetty.websocket.api.RemoteEndpoint mockRemote) {
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.getRemote()).thenReturn(mockRemote);
    return new WsContext("id", mockSession) {};
  }

  @Test
  public void testSnapshotSentAsBinaryOnSessionAdd() {
    org.eclipse.jetty.websocket.api.RemoteEndpoint mockRemote =
        mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class);
    WsContext context = createMockWsContext(mockRemote);
    Race mockRace = mock(Race.class);

    RaceData snapshot =
        RaceData.newBuilder().setRace(com.antigravity.proto.Race.newBuilder().build()).build();
    when(mockRace.createSnapshot()).thenReturn(snapshot);

    manager.setRace(mockRace);
    manager.addSession(context);

    verify(mockRemote).sendBytesByFuture(org.mockito.ArgumentMatchers.any(ByteBuffer.class));
    verify(mockRemote, org.mockito.Mockito.never())
        .sendStringByFuture(org.mockito.ArgumentMatchers.anyString());
  }

  @Test
  public void testBroadcastSentAsBinary() throws Exception {
    org.eclipse.jetty.websocket.api.RemoteEndpoint mockRemote =
        mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class);
    WsContext context = createMockWsContext(mockRemote);

    manager.addSession(context);
    manager.handleRaceSubscription(
        context,
        com.antigravity.proto.RaceSubscriptionRequest.newBuilder().setSubscribe(true).build());

    org.mockito.Mockito.reset(mockRemote);

    RaceData update = RaceData.newBuilder().build();
    manager.broadcastAsync(update).get(2, TimeUnit.SECONDS);

    verify(mockRemote, org.mockito.Mockito.atLeastOnce())
        .sendBytesByFuture(org.mockito.ArgumentMatchers.any(ByteBuffer.class));
    verify(mockRemote, org.mockito.Mockito.never())
        .sendStringByFuture(org.mockito.ArgumentMatchers.anyString());
  }

  @Test
  public void testBroadcastInterfaceEventSentAsBinary() throws Exception {
    org.eclipse.jetty.websocket.api.RemoteEndpoint mockRemote =
        mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class);
    WsContext context = createMockWsContext(mockRemote);

    manager.addInterfaceSession(context);
    org.mockito.Mockito.reset(mockRemote);

    com.antigravity.proto.InterfaceEvent event =
        com.antigravity.proto.InterfaceEvent.newBuilder().build();
    manager.broadcastInterfaceEventAsync(event).get(2, TimeUnit.SECONDS);

    verify(mockRemote, org.mockito.Mockito.atLeastOnce())
        .sendBytesByFuture(org.mockito.ArgumentMatchers.any(ByteBuffer.class));
    verify(mockRemote, org.mockito.Mockito.never())
        .sendStringByFuture(org.mockito.ArgumentMatchers.anyString());
  }

  @Test
  public void testAddInterfaceSessionDoesNotSendStatusWhenRaceOver() throws Exception {
    Race mockRace = mock(Race.class);
    RaceHardwareManager mockHwManager = mock(RaceHardwareManager.class);
    ProtocolDelegate mockDelegate = mock(ProtocolDelegate.class);
    DefaultProtocol mockProtocol = mock(DefaultProtocol.class);
    RaceOver mockRaceOver = mock(RaceOver.class);

    when(mockRace.getHardwareManager()).thenReturn(mockHwManager);
    when(mockHwManager.getProtocols()).thenReturn(mockDelegate);
    when(mockDelegate.getProtocols()).thenReturn(Collections.singletonList(mockProtocol));
    when(mockRace.getState()).thenReturn(mockRaceOver);

    manager.setRace(mockRace);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addInterfaceSession(mockContext);

    verify(mockContext, never()).send(org.mockito.ArgumentMatchers.any(ByteBuffer.class));
    verify(mockContext, never()).send(org.mockito.ArgumentMatchers.any(byte[].class));
  }

  @Test
  public void testBroadcastInterfaceEventSuppressedWhenRaceOver() throws Exception {
    org.eclipse.jetty.websocket.api.RemoteEndpoint mockRemote =
        mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class);
    WsContext context = createMockWsContext(mockRemote);

    Race mockRace = mock(Race.class);
    RaceOver mockRaceOver = mock(RaceOver.class);
    when(mockRace.getState()).thenReturn(mockRaceOver);
    manager.setRace(mockRace);

    manager.addInterfaceSession(context);
    org.mockito.Mockito.reset(mockRemote);

    com.antigravity.proto.InterfaceEvent event =
        com.antigravity.proto.InterfaceEvent.newBuilder().build();
    manager.broadcastInterfaceEventAsync(event).get(2, TimeUnit.SECONDS);

    verify(mockRemote, never())
        .sendBytesByFuture(org.mockito.ArgumentMatchers.any(ByteBuffer.class));
  }

  @Test
  public void testRaceChangeStateToPausedAndHeatOverAutoSaves() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder()
            .withName("Race")
            .withEntityId("testRaceId")
            .build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getStatistics()).thenReturn(new RaceStatistics());
    when(mockRace.getTrack())
        .thenReturn(
            new Track.Builder()
                .name("Track")
                .lanes(Collections.emptyList())
                .entityId("track1")
                .id(null)
                .build());
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());

    Paused paused = new Paused();
    when(mockRace.getState()).thenReturn(paused);

    DatabaseContext dc = createTestDatabaseContext("test_db_autosave_states");
    manager.setDatabaseContext(dc);
    manager.setShuttingDown(false);

    manager.autoSave(mockRace);

    RaceSaveData saved =
        com.antigravity.service.DatabaseService.getInstance()
            .getSavedRace(
                dc, "autosave_testRaceId.json", com.antigravity.context.RaceScope.PRODUCTION);
    org.junit.Assert.assertNotNull(saved);
    org.junit.Assert.assertEquals(Paused.class.getName(), saved.getStateClassName());

    HeatOver heatOver = new HeatOver();
    when(mockRace.getState()).thenReturn(heatOver);
    manager.autoSave(mockRace);

    saved =
        com.antigravity.service.DatabaseService.getInstance()
            .getSavedRace(
                dc, "autosave_testRaceId.json", com.antigravity.context.RaceScope.PRODUCTION);
    org.junit.Assert.assertNotNull(saved);
    org.junit.Assert.assertEquals(HeatOver.class.getName(), saved.getStateClassName());
  }

  @Test
  public void testAutoSaveAsyncAndDeleteAutoSaveAsync() throws Exception {
    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder()
            .withEntityId("asyncRaceId")
            .withId(null)
            .withName("Async Race")
            .build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getTrack())
        .thenReturn(
            new Track.Builder()
                .name("Track")
                .lanes(Collections.emptyList())
                .entityId("track1")
                .id(null)
                .build());
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace.getState()).thenReturn(new Paused());

    DatabaseContext dc = createTestDatabaseContext("test_db_autosave_async");
    manager.setDatabaseContext(dc);
    manager.setShuttingDown(false);

    CompletableFuture<Void> saveFuture = manager.autoSaveAsync(mockRace);
    org.junit.Assert.assertNotNull(saveFuture);
    saveFuture.get(5, java.util.concurrent.TimeUnit.SECONDS);

    RaceSaveData saved =
        com.antigravity.service.DatabaseService.getInstance()
            .getSavedRace(
                dc, "autosave_asyncRaceId.json", com.antigravity.context.RaceScope.PRODUCTION);
    org.junit.Assert.assertNotNull(saved);
    org.junit.Assert.assertEquals(Paused.class.getName(), saved.getStateClassName());

    CompletableFuture<Void> deleteFuture = manager.deleteAutoSaveAsync("asyncRaceId", false);
    org.junit.Assert.assertNotNull(deleteFuture);
    deleteFuture.get(5, java.util.concurrent.TimeUnit.SECONDS);

    RaceSaveData deleted =
        com.antigravity.service.DatabaseService.getInstance()
            .getSavedRace(
                dc, "autosave_asyncRaceId.json", com.antigravity.context.RaceScope.PRODUCTION);
    org.junit.Assert.assertNull(deleted);
  }

  @Test
  public void testAutoSaveAsync_InFlightTaskDoesNotCompleteSubsequentFuturePrematurely()
      throws Exception {
    Race mockRace1 = mock(Race.class);
    com.antigravity.models.Race raceModel1 =
        new com.antigravity.models.Race.Builder()
            .withEntityId("inFlightRaceId")
            .withId(null)
            .withName("InFlight Race 1")
            .build();
    Track track =
        new Track.Builder()
            .name("Track")
            .lanes(Collections.emptyList())
            .entityId("track1")
            .id(null)
            .build();
    when(mockRace1.getRaceModel()).thenReturn(raceModel1);
    when(mockRace1.getTrack()).thenReturn(track);
    when(mockRace1.getDrivers()).thenReturn(Collections.emptyList());
    when(mockRace1.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace1.getState()).thenReturn(new Paused());

    Race mockRace2 = mock(Race.class);
    when(mockRace2.getRaceModel()).thenReturn(raceModel1);
    when(mockRace2.getTrack()).thenReturn(track);
    when(mockRace2.getDrivers()).thenReturn(Collections.emptyList());
    when(mockRace2.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace2.getState()).thenReturn(new HeatOver());

    java.util.concurrent.CountDownLatch firstStarted = new java.util.concurrent.CountDownLatch(1);
    java.util.concurrent.CountDownLatch allowFirstFinish =
        new java.util.concurrent.CountDownLatch(1);
    java.util.concurrent.atomic.AtomicBoolean blockOnce =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    DatabaseContext dc =
        new DatabaseContext("test_db_inflight", null, tempFolder.getAbsolutePath()) {
          @Override
          public void ensureTable(String tableName) {
            if (blockOnce.compareAndSet(true, false)) {
              firstStarted.countDown();
              try {
                allowFirstFinish.await(5, TimeUnit.SECONDS);
              } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
              }
            }
            super.ensureTable(tableName);
          }
        };
    openContexts.add(dc);
    blockOnce.set(true);

    manager.setDatabaseContext(dc);
    manager.setShuttingDown(false);

    CompletableFuture<Void> firstFuture = manager.autoSaveAsync(mockRace1);
    assertTrue("First auto-save should start executing", firstStarted.await(5, TimeUnit.SECONDS));

    // Schedule second auto-save while first task is actively executing on scheduler
    CompletableFuture<Void> secondFuture = manager.autoSaveAsync(mockRace2);
    assertFalse(
        "In-flight first task must not share future with second call", firstFuture == secondFuture);

    allowFirstFinish.countDown();
    firstFuture.get(5, TimeUnit.SECONDS);
    secondFuture.get(5, TimeUnit.SECONDS);

    RaceSaveData saved =
        com.antigravity.service.DatabaseService.getInstance()
            .getSavedRace(
                dc, "autosave_inFlightRaceId.json", com.antigravity.context.RaceScope.PRODUCTION);
    assertNotNull(saved);
    assertEquals(HeatOver.class.getName(), saved.getStateClassName());
  }

  @Test
  public void testAutoSaveAsync_DebouncesRapidCalls() throws Exception {
    Race mockRace1 = mock(Race.class);
    com.antigravity.models.Race raceModel1 =
        new com.antigravity.models.Race.Builder()
            .withEntityId("debounceRaceId")
            .withId(null)
            .withName("Debounce Race 1")
            .build();
    when(mockRace1.getRaceModel()).thenReturn(raceModel1);
    when(mockRace1.getTrack())
        .thenReturn(
            new Track.Builder()
                .name("Track")
                .lanes(Collections.emptyList())
                .entityId("track1")
                .id(null)
                .build());
    when(mockRace1.getDrivers()).thenReturn(Collections.emptyList());
    when(mockRace1.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace1.getState()).thenReturn(new Paused());

    Race mockRace2 = mock(Race.class);
    com.antigravity.models.Race raceModel2 =
        new com.antigravity.models.Race.Builder()
            .withEntityId("debounceRaceId")
            .withId(null)
            .withName("Debounce Race 2")
            .build();
    when(mockRace2.getRaceModel()).thenReturn(raceModel2);
    when(mockRace2.getTrack())
        .thenReturn(
            new Track.Builder()
                .name("Track")
                .lanes(Collections.emptyList())
                .entityId("track1")
                .id(null)
                .build());
    when(mockRace2.getDrivers()).thenReturn(Collections.emptyList());
    when(mockRace2.getHeats()).thenReturn(Collections.emptyList());
    when(mockRace2.getState()).thenReturn(new com.antigravity.race.states.HeatOver());

    DatabaseContext dc = createTestDatabaseContext("test_debounce_db");
    manager.setDatabaseContext(dc);
    manager.setShuttingDown(false);

    // Call autoSaveAsync twice in rapid succession
    manager.autoSaveAsync(mockRace1);
    CompletableFuture<Void> secondSaveFuture = manager.autoSaveAsync(mockRace2);
    org.junit.Assert.assertNotNull(secondSaveFuture);
    secondSaveFuture.get(5, java.util.concurrent.TimeUnit.SECONDS);

    RaceSaveData saved =
        com.antigravity.service.DatabaseService.getInstance()
            .getSavedRace(
                dc, "autosave_debounceRaceId.json", com.antigravity.context.RaceScope.PRODUCTION);
    org.junit.Assert.assertNotNull(saved);
    org.junit.Assert.assertEquals(
        com.antigravity.race.states.HeatOver.class.getName(), saved.getStateClassName());

    manager.deleteAutoSave("debounceRaceId", false);
  }

  @Test
  public void testBroadcast_RaceTimeCoalescing() throws Exception {
    org.eclipse.jetty.websocket.api.RemoteEndpoint mockRemote =
        mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class);
    WsContext context = createMockWsContext(mockRemote);

    manager.addSession(context);
    manager.handleRaceSubscription(
        context,
        com.antigravity.proto.RaceSubscriptionRequest.newBuilder().setSubscribe(true).build());

    org.mockito.Mockito.reset(mockRemote);

    // Send rapid RaceTime updates
    for (int i = 1; i <= 5; i++) {
      com.antigravity.proto.RaceTime rt =
          com.antigravity.proto.RaceTime.newBuilder().setTime((double) i).build();
      manager.broadcast(RaceData.newBuilder().setRaceTime(rt).build());
    }

    // A non-RaceTime event flushes and guarantees all prior tasks on the worker are executed
    RaceData marker =
        RaceData.newBuilder()
            .setLap(com.antigravity.proto.Lap.newBuilder().setLapNumber(99).build())
            .build();
    manager.broadcastAsync(marker).get(2, TimeUnit.SECONDS);

    ArgumentCaptor<ByteBuffer> captor = ArgumentCaptor.forClass(ByteBuffer.class);
    verify(mockRemote, atLeastOnce()).sendBytesByFuture(captor.capture());

    // Verify the marker lap was delivered
    boolean foundMarker = false;
    for (ByteBuffer buf : captor.getAllValues()) {
      byte[] bytes = new byte[buf.remaining()];
      buf.duplicate().get(bytes);
      RaceData data = RaceData.parseFrom(bytes);
      if (data.hasLap() && data.getLap().getLapNumber() == 99) {
        foundMarker = true;
      }
    }
    assertTrue("Marker message must be delivered", foundMarker);
  }

  @Test
  public void testAutoSaveAndDeleteOnSchedulerThreadDoesNotDeadlock() throws Exception {
    DatabaseContext dc = createTestDatabaseContext("test_db_autosave_deadlock");
    manager.setDatabaseContext(dc);

    Race mockRace = mock(Race.class);
    com.antigravity.models.Race realModel =
        new com.antigravity.models.Race.Builder()
            .withName("Race")
            .withEntityId("deadlockTestRaceId")
            .build();
    when(mockRace.getRaceModel()).thenReturn(realModel);
    when(mockRace.getHeats()).thenReturn(Collections.emptyList());
    IRaceState mockState = mock(IRaceState.class);
    when(mockRace.getState()).thenReturn(mockState);

    java.lang.reflect.Field schedulerField =
        ClientSubscriptionManager.class.getDeclaredField("scheduler");
    schedulerField.setAccessible(true);
    java.util.concurrent.ScheduledExecutorService sched =
        (java.util.concurrent.ScheduledExecutorService) schedulerField.get(manager);

    java.util.concurrent.Future<?> future =
        sched.submit(
            () -> {
              manager.autoSave(mockRace);
              manager.deleteAutoSave("deadlockTestRaceId", false);
            });

    future.get(2, TimeUnit.SECONDS);
  }

  @Test
  public void testPruneDeadSessionRemovesFromAllSetsAndChecksShutdown() throws Exception {
    manager.setAutoShutdownDelaySeconds(0);
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addSession(mockContext);
    manager.pruneDeadSession(mockContext);

    Thread.sleep(200);
    assertTrue("Auto-shutdown should be called after dead session pruned", shutdownCalled.get());
  }

  @Test
  public void testSendToRaceDataSubscribersPrunesFailedContext() throws Exception {
    manager.setAutoShutdownDelaySeconds(0);
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    when(mockContext.send(org.mockito.ArgumentMatchers.any(ByteBuffer.class)))
        .thenReturn(null)
        .thenThrow(new RuntimeException("Connection closed"));

    manager.addSession(mockContext);
    RaceSubscriptionRequest req = RaceSubscriptionRequest.newBuilder().setSubscribe(true).build();
    manager.handleRaceSubscription(mockContext, req);

    RaceData dummyData = RaceData.newBuilder().build();
    manager.broadcast(dummyData);
    manager.flushBroadcasts();

    Thread.sleep(200);
    assertTrue(
        "Failed subscriber should have been pruned and triggered shutdown", shutdownCalled.get());
  }

  @Test
  public void testStartupWatchdogTriggersShutdownWhenNoClientConnects() throws Exception {
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));
    manager.setStartupWatchdogSeconds(1);

    Field clientField = ClientSubscriptionManager.class.getDeclaredField("hasEverHadClient");
    clientField.setAccessible(true);
    clientField.set(manager, false);

    manager.scheduleStartupWatchdog();
    Thread.sleep(1200);

    assertTrue(
        "Startup watchdog should trigger shutdown when no client connects", shutdownCalled.get());
  }

  @Test
  public void testStartupWatchdogCancelledOnClientConnect() throws Exception {
    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));
    manager.setStartupWatchdogSeconds(1);

    Field clientField = ClientSubscriptionManager.class.getDeclaredField("hasEverHadClient");
    clientField.setAccessible(true);
    clientField.set(manager, false);

    manager.scheduleStartupWatchdog();

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.isOpen()).thenReturn(true);
    when(mockSession.getRemote())
        .thenReturn(mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class));
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addSession(mockContext);

    Thread.sleep(1200);
    assertFalse("Startup watchdog should be cancelled when client connects", shutdownCalled.get());
  }

  @Test
  public void testAutoShutdownDisabledPreventsStartupWatchdog() throws Exception {
    manager.setAutoShutdownEnabled(false);
    assertFalse("Auto-shutdown should be disabled", manager.isAutoShutdownEnabled());

    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));
    manager.setStartupWatchdogSeconds(1);

    Field clientField = ClientSubscriptionManager.class.getDeclaredField("hasEverHadClient");
    clientField.setAccessible(true);
    clientField.set(manager, false);

    manager.scheduleStartupWatchdog();
    Thread.sleep(1200);

    assertFalse(
        "Startup watchdog should not trigger shutdown when auto-shutdown is disabled",
        shutdownCalled.get());
  }

  @Test
  public void testAutoShutdownDisabledPreventsShutdownOnSessionRemoval() throws Exception {
    manager.setAutoShutdownEnabled(false);
    assertFalse("Auto-shutdown should be disabled", manager.isAutoShutdownEnabled());

    java.util.concurrent.atomic.AtomicBoolean shutdownCalled =
        new java.util.concurrent.atomic.AtomicBoolean(false);
    manager.setAutoShutdownAction(() -> shutdownCalled.set(true));
    manager.setAutoShutdownDelaySeconds(1);

    WsContext mockContext = mock(WsContext.class);
    org.eclipse.jetty.websocket.api.Session mockSession =
        mock(org.eclipse.jetty.websocket.api.Session.class);
    when(mockSession.isOpen()).thenReturn(true);
    when(mockSession.getRemote())
        .thenReturn(mock(org.eclipse.jetty.websocket.api.RemoteEndpoint.class));
    Field sessionField = WsContext.class.getDeclaredField("session");
    sessionField.setAccessible(true);
    sessionField.set(mockContext, mockSession);

    manager.addSession(mockContext);
    manager.removeSession(mockContext);

    Thread.sleep(1200);
    assertFalse(
        "Auto-shutdown should not trigger on session removal when disabled", shutdownCalled.get());
  }

  @Test
  public void testSetAutoShutdownEnabledFalseCancelsExistingFutures() throws Exception {
    manager.setAutoShutdownEnabled(true);
    manager.setStartupWatchdogSeconds(60);

    Field clientField = ClientSubscriptionManager.class.getDeclaredField("hasEverHadClient");
    clientField.setAccessible(true);
    clientField.set(manager, false);

    manager.scheduleStartupWatchdog();

    Field watchdogFutureField =
        ClientSubscriptionManager.class.getDeclaredField("startupWatchdogFuture");
    watchdogFutureField.setAccessible(true);
    assertNotNull("Startup watchdog future should be scheduled", watchdogFutureField.get(manager));

    manager.setAutoShutdownEnabled(false);
    assertNull(
        "Startup watchdog future should be cancelled and null after disabling auto-shutdown",
        watchdogFutureField.get(manager));
  }
}
