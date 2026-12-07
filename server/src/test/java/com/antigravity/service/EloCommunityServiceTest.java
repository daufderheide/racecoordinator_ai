package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.EloCommunityConfig;
import com.antigravity.models.RaceHistoryRecord;
import com.antigravity.service.EloSyncService.HttpResponse;
import com.antigravity.service.EloSyncService.HttpTransport;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class EloCommunityServiceTest {
  private Path tempDir;
  private DatabaseContext db;
  private FakeHub hub;
  private EloCommunityService service;

  /** Records every request and answers like the community hub. */
  static final class FakeHub implements HttpTransport {
    final List<String[]> requests = new CopyOnWriteArrayList<>();
    int ratingsStatus = 200;

    @Override
    public HttpResponse postJson(String url, String key, String trackId, String body) {
      requests.add(new String[] {url, key, body});
      if (url.endsWith("/api/register")) {
        return new HttpResponse(
            200,
            "{\"club_id\":\"basement-raceway-ab12\",\"key\":\"secret-key\","
                + "\"website_url\":\"https://example.test/#/club/basement-raceway-ab12\"}");
      }
      return new HttpResponse(ratingsStatus, ratingsStatus == 200 ? "{\"ok\":true}" : "nope");
    }

    @Override
    public HttpResponse getJson(String url, String key, String trackId) throws IOException {
      throw new IOException("not used");
    }

    long count(String suffix) {
      return requests.stream().filter(r -> r[0].endsWith(suffix)).count();
    }
  }

  @Before
  public void setUp() throws Exception {
    tempDir = Files.createTempDirectory("elo_community_svc_");
    db =
        new DatabaseContext(
            "club", null, tempDir.toAbsolutePath().toString() + java.io.File.separator);
    hub = new FakeHub();
    service = new EloCommunityService(hub);
    service.backgroundSends = false;
    System.setProperty("rcai.eloCommunityHub", "https://hub.example.test/");
  }

  @After
  public void tearDown() throws Exception {
    System.clearProperty("rcai.eloCommunityHub");
    if (db != null && db.getConnection() != null) db.getConnection().close();
  }

  @Test
  public void hubUrlComesFromTheOverrideWithoutTrailingSlash() {
    assertEquals("https://hub.example.test", service.hubUrl());
    System.clearProperty("rcai.eloCommunityHub");
    if (System.getenv("RCAI_ELO_COMMUNITY_HUB") != null) return; // an environment override is set
    assertEquals("https://rcai-elo-sync-hub.daufderh.workers.dev", service.hubUrl());
    service.defaultHubUrl = "";
    assertEquals("", service.hubUrl());
  }

  @Test
  public void switchingOnRegistersOnceAndKeepsTheKeyOnTheServer() throws Exception {
    EloCommunityService.StatusView status =
        service.update(db, true, "Basement Raceway", "Ohio, USA");
    assertTrue(status.isEnabled());
    assertTrue(status.isRegistered());
    assertEquals("basement-raceway-ab12", status.getClubId());
    assertEquals("https://example.test/#/club/basement-raceway-ab12", status.getWebsiteUrl());
    assertEquals(1, hub.count("/api/register"));
    assertTrue(hub.requests.get(0)[2].contains("Basement Raceway"));

    EloCommunityConfig saved = service.getConfig(db);
    assertEquals("secret-key", saved.getClubKey());
    String json = new ObjectMapper().writeValueAsString(service.getStatus(db));
    assertFalse("the client never sees the key", json.contains("secret-key"));

    // Switching off and on again doesn't register a second time.
    service.update(db, false, "Basement Raceway", "Ohio, USA");
    service.update(db, true, "Basement Raceway", "Ohio, USA");
    assertEquals(1, hub.count("/api/register"));
  }

  @Test
  public void sendNowPostsTheSnapshotWithTheClubKey() throws Exception {
    service.update(db, true, "Basement Raceway", "");
    EloCommunityService.StatusView status = service.sendNow(db);
    String[] sent =
        hub.requests.stream()
            .filter(r -> r[0].endsWith("/ratings"))
            .reduce((a, b) -> b)
            .orElseThrow(AssertionError::new);
    assertEquals("https://hub.example.test/api/clubs/basement-raceway-ab12/ratings", sent[0]);
    assertEquals("secret-key", sent[1]);
    assertTrue(sent[2].contains("\"schema_version\":1"));
    assertTrue(sent[2].contains("\"Basement Raceway\""));
    assertEquals(EloCommunityConfig.STATUS_SENT, status.getLastStatus());
    assertTrue(status.getLastSentAt() > 0);
  }

  @Test
  public void aFailedSendIsShownAsAnError() throws Exception {
    service.update(db, true, "Basement Raceway", "");
    hub.ratingsStatus = 500;
    EloCommunityService.StatusView status = service.sendNow(db);
    assertEquals(EloCommunityConfig.STATUS_ERROR, status.getLastStatus());
    assertTrue(status.getLastError().contains("500"));
  }

  @Test
  public void startUpAndSavedRacesQueueASendOnlyWhenOn() throws Exception {
    service.update(db, true, "Basement Raceway", "");
    service.onStartup(db);
    RaceHistoryRecord demo = new RaceHistoryRecord();
    demo.setDemo(true);
    service.onLocalRaceSaved(db, demo);
    service.onLocalRaceSaved(null, null);
    // Background sends are off in this test: only the registration went out.
    assertEquals(1, hub.requests.size());
  }

  @Test
  public void nothingIsSentWhileSharingIsOff() {
    service.sendNow(db);
    service.onStartup(db);
    assertEquals(0, hub.requests.size());
  }

  @Test
  public void switchingOnNeedsANameAndAHub() throws Exception {
    try {
      service.update(db, true, "  ", "");
      fail("a club name is required");
    } catch (IllegalArgumentException expected) {
      // expected
    }
    System.clearProperty("rcai.eloCommunityHub");
    service.defaultHubUrl = "";
    if (!service.hubUrl().isEmpty()) return; // an environment override is set
    try {
      service.update(db, true, "Basement Raceway", "");
      fail("no hub to register with");
    } catch (IllegalStateException expected) {
      assertFalse(service.getStatus(db).isAvailable());
    }
  }
}
