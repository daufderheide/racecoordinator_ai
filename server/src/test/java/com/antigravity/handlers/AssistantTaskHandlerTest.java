package com.antigravity.handlers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.AssistantSettingsView;
import com.antigravity.models.AssistantDtos.AssistantStatusResponse;
import com.antigravity.service.AssistantService;
import com.antigravity.service.AssistantService.HttpResult;
import com.antigravity.service.KnowledgeBaseService;
import com.antigravity.service.ServerConfigService;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.nio.file.Path;
import java.util.Map;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class AssistantTaskHandlerTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();
  private AssistantTaskHandler handler;
  private Object lastJson;
  private String queryLocale = "en";
  private Object requestBody;

  @Before
  public void setUp() throws Exception {
    System.setProperty("app.data.dir", tempFolder.newFolder("app_data").getAbsolutePath());
    KnowledgeBaseService kb = new KnowledgeBaseService(tempFolder.newFolder("kb").toPath());
    ServerConfigService configService = new ServerConfigService();
    Path settingsPath = tempFolder.getRoot().toPath().resolve("assistant_config.json");
    AssistantService service =
        new AssistantService(
            kb,
            configService,
            settingsPath,
            (u, h, b) -> new HttpResult(200, "{\"answer\":\"ok\"}"));

    Javalin app = Javalin.create();
    handler =
        new AssistantTaskHandler(app, service) {
          @Override
          String getQueryParam(Context ctx, String key) {
            return queryLocale;
          }

          @Override
          @SuppressWarnings("unchecked")
          <T> T readBody(Context ctx, Class<T> clazz) {
            return (T) requestBody;
          }

          @Override
          void writeJson(Context ctx, Object payload) {
            lastJson = payload;
          }
        };
  }

  @Test
  public void testGetStatusAndRefresh() {
    queryLocale = "de";
    handler.getStatus(null);
    assertTrue(lastJson instanceof AssistantStatusResponse);
    AssistantStatusResponse status = (AssistantStatusResponse) lastJson;
    assertEquals("packaged_fallback", status.kbSource);
    assertTrue(status.chunkCount > 0);

    handler.refreshKb(null);
    assertTrue(lastJson instanceof Map);
    @SuppressWarnings("unchecked")
    Map<String, Object> refreshResult = (Map<String, Object>) lastJson;
    assertEquals(Boolean.FALSE, refreshResult.get("updated"));
    assertNotNull(refreshResult.get("status"));
  }

  @Test
  public void testAskAndSettingsEndpoints() {
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "What is round robin?";
    req.page = "race-editor";
    requestBody = req;
    handler.ask(null);
    assertTrue(lastJson instanceof AssistantAskResponse);
    assertEquals("ok", ((AssistantAskResponse) lastJson).answer);

    AssistantSettings incoming = new AssistantSettings();
    incoming.providerMode = "LOCAL_ONLY";
    incoming.apiKey = "secret";
    requestBody = incoming;
    handler.updateSettings(null);
    assertTrue(lastJson instanceof AssistantSettingsView);
    assertEquals("LOCAL_ONLY", ((AssistantSettingsView) lastJson).providerMode);
    assertTrue(((AssistantSettingsView) lastJson).hasApiKey);

    AssistantSettings clearKey = new AssistantSettings();
    clearKey.providerMode = "HYBRID";
    clearKey.apiKey = "";
    requestBody = clearKey;
    handler.updateSettings(null);
    handler.getSettings(null);
    assertEquals("HYBRID", ((AssistantSettingsView) lastJson).providerMode);
    assertFalse(((AssistantSettingsView) lastJson).hasApiKey);
  }
}
