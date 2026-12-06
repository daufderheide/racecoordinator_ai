package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.service.EloCommunityService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.javalin.Javalin;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Sharing the club's ELO ratings with the community rankings website (#1252). */
public class EloCommunityTaskHandler {
  private static final Logger logger = LoggerFactory.getLogger(EloCommunityTaskHandler.class);
  private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
  static final String PATH = "/api/history/drivers/ratings/community";

  private final DatabaseContext databaseContext;
  private final EloCommunityService service;

  public EloCommunityTaskHandler(DatabaseContext databaseContext, Javalin app) {
    this(databaseContext, app, EloCommunityService.getInstance());
  }

  EloCommunityTaskHandler(
      DatabaseContext databaseContext, Javalin app, EloCommunityService service) {
    this.databaseContext = databaseContext;
    this.service = service;
    if (app != null) {
      app.get(PATH, this::getStatus, Role.VIEWER);
      app.put(PATH, this::update, Role.DIRECTOR);
      app.post(PATH + "/send", this::sendNow, Role.DIRECTOR);
    }
  }

  public void getStatus(Context ctx) {
    ctx.json(service.getStatus(databaseContext));
  }

  /** Body: {@code enabled}, {@code club_name}, {@code club_location}. */
  public void update(Context ctx) {
    try {
      String body = ctx.body();
      if (body == null || body.trim().isEmpty()) {
        ctx.status(400).result("Settings are required");
        return;
      }
      JsonNode root = OBJECT_MAPPER.readTree(body);
      ctx.json(
          service.update(
              databaseContext,
              root.path("enabled").asBoolean(false),
              root.path("club_name").asText(""),
              root.path("club_location").asText("")));
    } catch (IllegalArgumentException | IllegalStateException e) {
      ctx.status(400).result(e.getMessage());
    } catch (Exception e) {
      logger.error("Error updating the ELO community settings", e);
      ctx.status(502).result("Couldn't reach the community rankings: " + e.getMessage());
    }
  }

  public void sendNow(Context ctx) {
    ctx.json(service.sendNow(databaseContext));
  }
}
