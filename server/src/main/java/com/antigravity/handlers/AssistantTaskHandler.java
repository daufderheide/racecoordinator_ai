package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.AssistantSettingsView;
import com.antigravity.models.AssistantDtos.AssistantStatusResponse;
import com.antigravity.service.AssistantService;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.util.HashMap;
import java.util.Map;

/** HTTP endpoints for the embedded AI Assistant and Knowledge Base management. */
public class AssistantTaskHandler {

  private final AssistantService assistantService;

  public AssistantTaskHandler(Javalin app, AssistantService assistantService) {
    this.assistantService = assistantService;
    app.get("/api/assistant/status", this::getStatus, Role.VIEWER);
    app.post("/api/assistant/ask", this::ask, Role.DIRECTOR);
    app.post("/api/assistant/kb/refresh", this::refreshKb, Role.DIRECTOR);
    app.get("/api/assistant/settings", this::getSettings, Role.ADMIN);
    app.post("/api/assistant/settings", this::updateSettings, Role.ADMIN);
  }

  void getStatus(Context ctx) {
    String locale = getQueryParam(ctx, "locale");
    AssistantStatusResponse status = assistantService.getStatus(locale);
    writeJson(ctx, status);
  }

  void ask(Context ctx) {
    AssistantAskRequest req = readBody(ctx, AssistantAskRequest.class);
    AssistantAskResponse resp = assistantService.ask(req);
    writeJson(ctx, resp);
  }

  void refreshKb(Context ctx) {
    String locale = getQueryParam(ctx, "locale");
    boolean updated = assistantService.refreshKb(locale);
    Map<String, Object> result = new HashMap<>();
    result.put("updated", Boolean.valueOf(updated));
    result.put("status", assistantService.getStatus(locale));
    writeJson(ctx, result);
  }

  void getSettings(Context ctx) {
    AssistantSettingsView view = assistantService.getSettingsView();
    writeJson(ctx, view);
  }

  void updateSettings(Context ctx) {
    AssistantSettings incoming = readBody(ctx, AssistantSettings.class);
    AssistantSettingsView view = assistantService.updateSettings(incoming);
    writeJson(ctx, view);
  }

  String getQueryParam(Context ctx, String key) {
    return ctx.queryParam(key);
  }

  <T> T readBody(Context ctx, Class<T> clazz) {
    return ctx.bodyAsClass(clazz);
  }

  void writeJson(Context ctx, Object payload) {
    ctx.json(payload);
  }
}
