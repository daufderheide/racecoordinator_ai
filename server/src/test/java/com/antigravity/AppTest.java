package com.antigravity;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.LoggerContext;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.rolling.RollingFileAppender;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.awt.GraphicsEnvironment;
import java.io.File;
import java.io.FileWriter;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.slf4j.LoggerFactory;

public class AppTest {

  private Logger rootLogger;
  private RollingFileAppender<ILoggingEvent> mockAppender;
  private File tempFile;

  @Before
  @SuppressWarnings("unchecked")
  public void setup() throws Exception {
    LoggerContext context = (LoggerContext) LoggerFactory.getILoggerFactory();
    for (Logger logger : context.getLoggerList()) {
      logger.detachAndStopAllAppenders();
    }
    rootLogger = context.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME);

    mockAppender = mock(RollingFileAppender.class);
    tempFile = File.createTempFile("testlog", ".log");
    when(mockAppender.getFile()).thenReturn(tempFile.getAbsolutePath());

    rootLogger.addAppender(mockAppender);
  }

  @After
  public void teardown() {
    if (tempFile != null && tempFile.exists()) {
      tempFile.delete();
    }

    if (tempFile != null && tempFile.getParentFile() != null) {
      File[] rolledFiles =
          tempFile
              .getParentFile()
              .listFiles(
                  (dir, name) ->
                      name.startsWith("racecoordinator.") && name.endsWith("_session.log"));
      if (rolledFiles != null) {
        for (File f : rolledFiles) {
          f.delete();
        }
      }
    }

    if (rootLogger != null && mockAppender != null) {
      rootLogger.detachAppender(mockAppender);
    }
    App.setCurrentTrayIcon(null);
  }

  @Test
  public void testApplyApplicationName_SetsMacAppNameWhenUnset() {
    String previous = System.getProperty("apple.awt.application.name");
    try {
      System.clearProperty("apple.awt.application.name");
      App.applyApplicationName();
      assertEquals("Race Coordinator AI", System.getProperty("apple.awt.application.name"));
    } finally {
      restoreProperty("apple.awt.application.name", previous);
    }
  }

  @Test
  public void testApplyApplicationName_KeepsExplicitlyProvidedName() {
    String previous = System.getProperty("apple.awt.application.name");
    try {
      System.setProperty("apple.awt.application.name", "Custom Name");
      App.applyApplicationName();
      assertEquals("Custom Name", System.getProperty("apple.awt.application.name"));
    } finally {
      restoreProperty("apple.awt.application.name", previous);
    }
  }

  private static void restoreProperty(String key, String value) {
    if (value == null) {
      System.clearProperty(key);
    } else {
      System.setProperty(key, value);
    }
  }

  @Test
  public void testParseServerPortDefault() {
    int port = App.parseServerPort(new String[0]);
    assertEquals(7070, port);
  }

  @Test
  public void testParseServerPortArgs() {
    assertEquals(9090, App.parseServerPort(new String[] {"--port", "9090"}));
    assertEquals(9091, App.parseServerPort(new String[] {"-p", "9091"}));
    assertEquals(9092, App.parseServerPort(new String[] {"--port=9092"}));
  }

  @Test
  public void testTriggerLogRollover_SkipsWhenFileEmpty() {
    App.triggerLogRollover();
    verify(mockAppender, never()).stop();
    verify(mockAppender, never()).start();
  }

  @Test
  public void testTriggerLogRollover_ExecutesWhenFileNotEmpty() throws Exception {
    try (FileWriter writer = new FileWriter(tempFile)) {
      writer.write("logs");
    }

    App.triggerLogRollover();
    verify(mockAppender, times(1)).stop();
    verify(mockAppender, times(1)).start();

    assertFalse("Original file should have been renamed", tempFile.exists());

    File[] rolledFiles =
        tempFile
            .getParentFile()
            .listFiles(
                (dir, name) ->
                    name.startsWith("racecoordinator.") && name.endsWith("_session.log"));
    assertNotNull(rolledFiles);
    assertTrue("There should be exactly one rolled over file", rolledFiles.length == 1);
  }

  @Test
  public void testApplyNoCacheHeadersSetsRequiredHeaders() {
    Context ctx = mock(Context.class);

    App.applyNoCacheHeaders(ctx);

    verify(ctx).header("Cache-Control", "no-cache, no-store, must-revalidate");
    verify(ctx).header("Pragma", "no-cache");
    verify(ctx).header("Expires", "0");
  }

  @Test
  public void testShowPortConflictDialog_HeadlessTrueDoesNotThrow() {
    App.showPortConflictDialog("Port Conflict Test", "Test port conflict message", true);
  }

  @Test
  public void testShowPortConflictDialog_HeadlessFalseDoesNotThrow() {
    if (GraphicsEnvironment.isHeadless()) {
      App.showPortConflictDialog("Port Conflict Test", "Test port conflict message", false);
    }
  }

  @Test
  public void testRemoveTrayIcon_WhenNull_DoesNotThrow() {
    App.setCurrentTrayIcon(null);
    App.removeTrayIcon();
    assertNull(App.getCurrentTrayIcon());
  }

  @Test
  public void testSetAndGetAndRemoveCurrentTrayIcon() {
    App.setCurrentTrayIcon(null);
    assertNull(App.getCurrentTrayIcon());

    if (!GraphicsEnvironment.isHeadless() && java.awt.SystemTray.isSupported()) {
      java.awt.image.BufferedImage img =
          new java.awt.image.BufferedImage(16, 16, java.awt.image.BufferedImage.TYPE_INT_ARGB);
      java.awt.TrayIcon icon = new java.awt.TrayIcon(img, "Test");
      App.setCurrentTrayIcon(icon);
      assertSame(icon, App.getCurrentTrayIcon());

      App.removeTrayIcon();
      assertNull(App.getCurrentTrayIcon());
    }
  }

  @Test
  public void testResolveHelpFilePath_WhenBundledDirectoryExists() throws Exception {
    File tempDir = Files.createTempDirectory("app_static_test").toFile();
    File helpDir = new File(tempDir, "help");
    helpDir.mkdirs();
    try {
      String resolved = App.resolveHelpFilePath(tempDir.getAbsolutePath());
      assertEquals(helpDir.getAbsolutePath(), resolved);
    } finally {
      helpDir.delete();
      tempDir.delete();
    }
  }

  @Test
  public void testResolveHelpFilePath_WhenBundledMissing_FallsBackToHelpCenterSite()
      throws Exception {
    File tempDir = Files.createTempDirectory("app_static_no_help").toFile();
    try {
      String resolved = App.resolveHelpFilePath(tempDir.getAbsolutePath());
      if (new File("help_center/site").isDirectory()) {
        assertEquals("help_center/site", resolved);
      } else if (new File("../help_center/site").isDirectory()) {
        assertEquals("../help_center/site", resolved);
      } else {
        assertNull(resolved);
      }
    } finally {
      tempDir.delete();
    }
  }

  @Test
  public void testHandleNotFound_IgnoresNonHtmlRequests() {
    Context ctx = mock(Context.class);
    when(ctx.header("Accept")).thenReturn("application/json");

    App.handleNotFound(ctx, "non_existent_dir");

    verify(ctx, never()).result(org.mockito.ArgumentMatchers.anyString());
  }

  @Test
  public void testHandleNotFound_HelpPath_Serves404Html() throws Exception {
    File tempDir = Files.createTempDirectory("app_help_404_test").toFile();
    File helpDir = new File(tempDir, "help");
    helpDir.mkdirs();
    File help404 = new File(helpDir, "404.html");
    try (FileWriter writer = new FileWriter(help404)) {
      writer.write("<h1>Help Not Found</h1>");
    }

    try {
      Context ctx = mock(Context.class);
      when(ctx.header("Accept")).thenReturn("text/html,application/xhtml+xml");
      when(ctx.path()).thenReturn("/help/invalid-page");

      App.handleNotFound(ctx, tempDir.getAbsolutePath());

      verify(ctx).contentType("text/html");
      verify(ctx).result("<h1>Help Not Found</h1>");
    } finally {
      help404.delete();
      helpDir.delete();
      tempDir.delete();
    }
  }

  @Test
  public void testHandleNotFound_SpaFallback_ServesIndexHtml() throws Exception {
    File tempDir = Files.createTempDirectory("app_spa_fallback_test").toFile();
    File indexHtml = new File(tempDir, "index.html");
    try (FileWriter writer = new FileWriter(indexHtml)) {
      writer.write("<html><body>App</body></html>");
    }

    try {
      Context ctx = mock(Context.class);
      when(ctx.header("Accept")).thenReturn("text/html");
      when(ctx.path()).thenReturn("/race-setup");

      App.handleNotFound(ctx, tempDir.getAbsolutePath());

      verify(ctx).status(200);
      verify(ctx).contentType("text/html");
      verify(ctx).result("<html><body>App</body></html>");
    } finally {
      indexHtml.delete();
      tempDir.delete();
    }
  }

  @Test
  public void testApplyStaticRevalidationHeaders_SetsNoCacheMustRevalidate() {
    Map<String, String> headers = new HashMap<>();
    App.applyStaticRevalidationHeaders(headers);
    assertEquals("no-cache, must-revalidate", headers.get("Cache-Control"));
  }

  @Test
  public void testServeIndexHtml_SetsNoCacheHeadersAnd200() throws Exception {
    File tempDir = Files.createTempDirectory("app_index_test").toFile();
    File indexHtml = new File(tempDir, "index.html");
    try (FileWriter writer = new FileWriter(indexHtml)) {
      writer.write("<html><body>Root</body></html>");
    }

    try {
      Context ctx = mock(Context.class);
      App.serveIndexHtml(ctx, tempDir.getAbsolutePath());

      verify(ctx).header("Cache-Control", "no-cache, no-store, must-revalidate");
      verify(ctx).header("Pragma", "no-cache");
      verify(ctx).header("Expires", "0");
      verify(ctx).status(200);
      verify(ctx).contentType("text/html");
      verify(ctx).result("<html><body>Root</body></html>");
    } finally {
      indexHtml.delete();
      tempDir.delete();
    }
  }

  @Test
  public void testCreateJavalin_StaticAndIndexCacheControlHeadersOnWire() throws Exception {
    File tempDir = Files.createTempDirectory("app_http_cache_test").toRealPath().toFile();
    File indexHtml = new File(tempDir, "index.html");
    File assetsDir = new File(tempDir, "assets");
    assetsDir.mkdirs();
    File cssFile = new File(assetsDir, "default-style.css");
    try (FileWriter writer = new FileWriter(indexHtml)) {
      writer.write("<html><body>LiveApp</body></html>");
    }
    try (FileWriter writer = new FileWriter(cssFile)) {
      writer.write("body { color: white; }");
    }

    Javalin server = App.createJavalin(tempDir.getAbsolutePath());
    server.get("/", ctx -> App.serveIndexHtml(ctx, tempDir.getAbsolutePath()));
    server.get("/index.html", ctx -> App.serveIndexHtml(ctx, tempDir.getAbsolutePath()));
    server.get("/api/custom-ui", ctx -> ctx.result("[]"));
    server.get(
        "/api/assets/logo.png",
        ctx -> {
          ctx.header("Cache-Control", "no-cache, must-revalidate");
          ctx.result("png");
        });
    server.after("/api/*", App::applyApiNoCacheHeadersIfAbsent);
    server.error(404, ctx -> App.handleNotFound(ctx, tempDir.getAbsolutePath()));

    try {
      server.start(0);
      int port = server.port();

      HttpURLConnection rootConn =
          (HttpURLConnection) new URL("http://localhost:" + port + "/").openConnection();
      rootConn.setRequestMethod("GET");
      assertEquals(200, rootConn.getResponseCode());
      assertEquals("no-cache, no-store, must-revalidate", rootConn.getHeaderField("Cache-Control"));
      assertEquals("no-cache", rootConn.getHeaderField("Pragma"));
      assertEquals("0", rootConn.getHeaderField("Expires"));
      rootConn.disconnect();

      HttpURLConnection cssConn =
          (HttpURLConnection)
              new URL("http://localhost:" + port + "/assets/default-style.css").openConnection();
      cssConn.setRequestMethod("GET");
      assertEquals(200, cssConn.getResponseCode());
      assertEquals("no-cache, must-revalidate", cssConn.getHeaderField("Cache-Control"));
      cssConn.disconnect();

      HttpURLConnection spaConn =
          (HttpURLConnection)
              new URL("http://localhost:" + port + "/raceday-setup").openConnection();
      spaConn.setRequestMethod("GET");
      spaConn.setRequestProperty("Accept", "text/html");
      assertEquals(200, spaConn.getResponseCode());
      assertEquals("no-cache, no-store, must-revalidate", spaConn.getHeaderField("Cache-Control"));
      spaConn.disconnect();

      HttpURLConnection apiConn =
          (HttpURLConnection)
              new URL("http://localhost:" + port + "/api/custom-ui").openConnection();
      apiConn.setRequestMethod("GET");
      assertEquals(200, apiConn.getResponseCode());
      assertEquals("no-cache, no-store, must-revalidate", apiConn.getHeaderField("Cache-Control"));
      assertEquals("no-cache", apiConn.getHeaderField("Pragma"));
      assertEquals("0", apiConn.getHeaderField("Expires"));
      apiConn.disconnect();

      HttpURLConnection assetConn =
          (HttpURLConnection)
              new URL("http://localhost:" + port + "/api/assets/logo.png").openConnection();
      assetConn.setRequestMethod("GET");
      assertEquals(200, assetConn.getResponseCode());
      assertEquals("no-cache, must-revalidate", assetConn.getHeaderField("Cache-Control"));
      assetConn.disconnect();
    } finally {
      server.stop();
      cssFile.delete();
      assetsDir.delete();
      indexHtml.delete();
      tempDir.delete();
    }
  }

  @Test
  public void testIsHeadless_WithArgs() {
    assertTrue(App.isHeadless(new String[] {"--headless"}));
    assertTrue(App.isHeadless(new String[] {"--daemon"}));
    assertTrue(App.isHeadless(new String[] {"--port", "7070", "--headless"}));
  }

  @Test
  public void testIsHeadless_WithNonHeadlessArgs() {
    boolean envHeadless = GraphicsEnvironment.isHeadless();
    if (!envHeadless) {
      assertFalse(App.isHeadless(new String[] {"--port", "7070"}));
      assertFalse(App.isHeadless(new String[0]));
      assertFalse(App.isHeadless(null));
    }
  }

  @Test
  public void testIsHeadless_WithSystemProperty() {
    String originalProp = System.getProperty("java.awt.headless");
    try {
      System.setProperty("java.awt.headless", "true");
      assertTrue(App.isHeadless(new String[0]));
    } finally {
      if (originalProp != null) {
        System.setProperty("java.awt.headless", originalProp);
      } else {
        System.clearProperty("java.awt.headless");
      }
    }
  }

  @Test
  public void testIsAutoShutdownDisabled_WithArgs() {
    assertTrue(App.isAutoShutdownDisabled(new String[] {"--daemon"}));
    assertTrue(App.isAutoShutdownDisabled(new String[] {"--service"}));
    assertTrue(App.isAutoShutdownDisabled(new String[] {"--no-auto-shutdown"}));
    assertTrue(App.isAutoShutdownDisabled(new String[] {"--headless", "--daemon"}));

    // --headless alone does NOT disable auto-shutdown (critical for desktop)
    assertFalse(App.isAutoShutdownDisabled(new String[] {"--headless"}));
    assertFalse(App.isAutoShutdownDisabled(new String[] {"--port", "7070"}));
    assertFalse(App.isAutoShutdownDisabled(new String[0]));
    assertFalse(App.isAutoShutdownDisabled(null));
  }

  @Test
  public void testIsAutoShutdownDisabled_WithSystemProperties() {
    try {
      System.setProperty("server.autoShutdown", "false");
      assertTrue(App.isAutoShutdownDisabled(new String[0]));
    } finally {
      System.clearProperty("server.autoShutdown");
    }

    try {
      System.setProperty("server.auto-shutdown", "false");
      assertTrue(App.isAutoShutdownDisabled(new String[0]));
    } finally {
      System.clearProperty("server.auto-shutdown");
    }

    try {
      System.setProperty("server.daemon", "true");
      assertTrue(App.isAutoShutdownDisabled(new String[0]));
    } finally {
      System.clearProperty("server.daemon");
    }
  }
}
