package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.service.BugReportService.BugReportSubmitRequest;
import com.antigravity.service.BugReportService.GithubUserLookupResult;
import com.antigravity.service.BugReportService.HttpResponse;
import com.antigravity.service.BugReportService.HttpTransport;
import com.antigravity.service.BugReportService.ScreenshotAttachment;
import com.antigravity.service.BugReportService.ScrubbedLogsResult;
import com.antigravity.service.BugReportService.SubmitOutcome;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Collections;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class BugReportServiceTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private String originalAppDataDir;
  private String originalRelayProp;

  @Before
  public void setUp() {
    originalAppDataDir = System.getProperty("app.data.dir");
    originalRelayProp = System.getProperty("rcai.bugReportRelay");
  }

  @After
  public void tearDown() {
    if (originalAppDataDir != null) {
      System.setProperty("app.data.dir", originalAppDataDir);
    } else {
      System.clearProperty("app.data.dir");
    }
    if (originalRelayProp != null) {
      System.setProperty("rcai.bugReportRelay", originalRelayProp);
    } else {
      System.clearProperty("rcai.bugReportRelay");
    }
  }

  @Test
  public void testScrubLogText_RemovesPiiWhilePreservingVersions() {
    String raw =
        "2026-12-15 INFO Starting RaceCoordinator 1.2.0 on macOS\n"
            + "2026-12-15 INFO Data dir: /Users/alice/Library/Application Support/rc\n"
            + "2026-12-15 INFO Linux path: /home/bob/rc/data\n"
            + "2026-12-15 INFO Win path: C:\\Users\\Charlie\\AppData\\Local\\rc\n"
            + "2026-12-15 WARN [CLIENT 192.168.1.45#abc123] Socket timeout on 10.0.0.12\n"
            + "2026-12-15 INFO Localhost 127.0.0.1 kept\n"
            + "2026-12-15 ERROR Contact driver@example.com failed auth Bearer secretToken123 github_pat_123456\n";

    String scrubbed = BugReportService.scrubLogText(raw);

    assertTrue(scrubbed.contains("RaceCoordinator 1.2.0"));
    assertTrue(scrubbed.contains("/Users/<redacted>/Library"));
    assertFalse(scrubbed.contains("alice"));
    assertTrue(scrubbed.contains("/home/<redacted>/rc"));
    assertFalse(scrubbed.contains("bob"));
    assertTrue(scrubbed.contains("C:\\Users\\<redacted>\\AppData"));
    assertFalse(scrubbed.contains("Charlie"));
    assertTrue(scrubbed.contains("[CLIENT <redacted>#abc123]"));
    assertFalse(scrubbed.contains("192.168.1.45"));
    assertFalse(scrubbed.contains("10.0.0.12"));
    assertTrue(scrubbed.contains("Localhost 127.0.0.1 kept"));
    assertFalse(scrubbed.contains("driver@example.com"));
    assertTrue(scrubbed.contains("<redacted-email>"));
    assertFalse(scrubbed.contains("secretToken123"));
    assertFalse(scrubbed.contains("github_pat_123456"));
  }

  @Test
  public void testGetScrubbedLogs_ReadsTailAndScrubs() throws Exception {
    File dir = tempFolder.newFolder("app_data");
    System.setProperty("app.data.dir", dir.getAbsolutePath());
    File logFile = new File(dir, "racecoordinator.log");
    String content =
        "2026-12-15 INFO Boot\n" + "2026-12-15 ERROR Failed loading /Users/dave/track.db\n";
    Files.write(logFile.toPath(), content.getBytes(StandardCharsets.UTF_8));

    BugReportService service = new BugReportService();
    ScrubbedLogsResult result = service.getScrubbedLogs();

    assertTrue(result.available);
    assertEquals(2, result.lineCount);
    assertTrue(result.logs.contains("/Users/<redacted>/track.db"));
    assertFalse(result.logs.contains("/Users/dave"));
  }

  @Test
  public void testGetScrubbedLogs_MissingFileReturnsUnavailable() throws Exception {
    File dir = tempFolder.newFolder("empty_data");
    System.setProperty("app.data.dir", dir.getAbsolutePath());

    BugReportService service = new BugReportService();
    ScrubbedLogsResult result = service.getScrubbedLogs();

    assertFalse(result.available);
    assertEquals("", result.logs);
    assertEquals(0, result.lineCount);
  }

  @Test
  public void testSubmitBugReport_PostsToRelayAndReturnsIssueInfo() {
    final String[] capturedUrl = new String[1];
    final String[] capturedBody = new String[1];
    HttpTransport transport =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String jsonBody) {
            capturedUrl[0] = url;
            capturedBody[0] = jsonBody;
            return new HttpResponse(
                201,
                "{\"ok\":true,\"issueNumber\":77,\"issueUrl\":\"https://github.com/daufderheide/racecoordinator_ai/issues/77\",\"reportId\":\"abc\"}");
          }

          @Override
          public HttpResponse get(String url) {
            return new HttpResponse(200, "{}");
          }
        };

    System.setProperty("rcai.bugReportRelay", "https://custom.relay.dev/");
    BugReportService service = new BugReportService(transport, BugReportService.DEFAULT_RELAY_URL);

    BugReportSubmitRequest req = new BugReportSubmitRequest();
    req.title = "[Track Editor] -- Broken color picker";
    req.body = "### What happened?\nPicker fails.";
    req.includeLogs = true;
    req.logs = "Path /Users/tester/file.db";
    ScreenshotAttachment shot = new ScreenshotAttachment();
    shot.filename = "s1.png";
    shot.contentType = "image/png";
    shot.dataBase64 = "ZmFrZQ==";
    req.screenshots = Collections.singletonList(shot);

    SubmitOutcome outcome = service.submitBugReport(req);

    assertTrue(outcome.ok);
    assertEquals(201, outcome.statusCode);
    assertEquals(77, outcome.issueNumber);
    assertEquals("https://github.com/daufderheide/racecoordinator_ai/issues/77", outcome.issueUrl);
    assertEquals("https://custom.relay.dev/api/report", capturedUrl[0]);
    assertTrue(capturedBody[0].contains("/Users/<redacted>/file.db"));
    assertFalse(capturedBody[0].contains("/Users/tester"));
  }

  @Test
  public void testSubmitBugReport_RespectsOptOutAndHandlesNetworkError() {
    HttpTransport failingTransport =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String jsonBody) throws IOException {
            throw new IOException("No internet");
          }

          @Override
          public HttpResponse get(String url) throws IOException {
            throw new IOException("No internet");
          }
        };

    BugReportService service = new BugReportService(failingTransport, "https://relay.example.com");
    BugReportSubmitRequest req = new BugReportSubmitRequest();
    req.title = "Title";
    req.body = "Body";
    req.includeLogs = false;

    SubmitOutcome outcome = service.submitBugReport(req);
    assertFalse(outcome.ok);
    assertEquals(502, outcome.statusCode);
    assertTrue(outcome.error.contains("No internet"));
  }

  @Test
  public void testSubmitBugReport_ValidatesRequiredFields() {
    BugReportService service = new BugReportService();
    BugReportSubmitRequest req = new BugReportSubmitRequest();
    req.title = "  ";
    req.body = "Details";

    SubmitOutcome outcome = service.submitBugReport(req);
    assertFalse(outcome.ok);
    assertEquals(400, outcome.statusCode);
  }

  @Test
  public void testLookupGithubUser_FoundAndNotFound() {
    HttpTransport transport =
        new HttpTransport() {
          @Override
          public HttpResponse postJson(String url, String jsonBody) {
            return new HttpResponse(200, "{}");
          }

          @Override
          public HttpResponse get(String url) {
            if (url.endsWith("username=daufderheide")) {
              return new HttpResponse(
                  200,
                  "{\"exists\":true,\"login\":\"daufderheide\",\"name\":\"Dave\",\"avatarUrl\":\"https://avatar\"}");
            }
            return new HttpResponse(404, "{\"exists\":false,\"error\":\"GitHub user not found\"}");
          }
        };

    BugReportService service = new BugReportService(transport, "https://relay.example.com");

    GithubUserLookupResult found = service.lookupGithubUser("@daufderheide");
    assertTrue(found.exists);
    assertEquals("daufderheide", found.login);
    assertEquals("Dave", found.name);
    assertEquals("https://avatar", found.avatarUrl);

    GithubUserLookupResult missing = service.lookupGithubUser("unknown-user");
    assertFalse(missing.exists);
    assertEquals(404, missing.statusCode);
  }
}
