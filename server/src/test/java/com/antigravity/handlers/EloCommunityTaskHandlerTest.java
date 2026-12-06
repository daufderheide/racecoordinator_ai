package com.antigravity.handlers;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.auth.Role;
import com.antigravity.context.DatabaseContext;
import com.antigravity.service.EloCommunityService;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.Handler;
import org.junit.Before;
import org.junit.Test;

public class EloCommunityTaskHandlerTest {
  private DatabaseContext db;
  private EloCommunityService service;
  private EloCommunityTaskHandler handler;
  private Context ctx;

  @Before
  public void setUp() {
    db = mock(DatabaseContext.class);
    service = mock(EloCommunityService.class);
    handler = new EloCommunityTaskHandler(db, null, service);
    ctx = mock(Context.class);
    when(ctx.status(any(Integer.class))).thenReturn(ctx);
  }

  @Test
  public void registersItsRoutes() {
    Javalin app = mock(Javalin.class);
    new EloCommunityTaskHandler(db, app, service);
    verify(app).get(eq(EloCommunityTaskHandler.PATH), any(Handler.class), eq(Role.VIEWER));
    verify(app).put(eq(EloCommunityTaskHandler.PATH), any(Handler.class), eq(Role.DIRECTOR));
    verify(app)
        .post(eq(EloCommunityTaskHandler.PATH + "/send"), any(Handler.class), eq(Role.DIRECTOR));
  }

  @Test
  public void updatePassesTheSettings() throws Exception {
    when(ctx.body())
        .thenReturn("{\"enabled\":true,\"club_name\":\"Basement\",\"club_location\":\"Ohio\"}");
    handler.update(ctx);
    verify(service).update(db, true, "Basement", "Ohio");
  }

  @Test
  public void updateWithoutABodyIsABadRequest() {
    when(ctx.body()).thenReturn("");
    handler.update(ctx);
    verify(ctx).status(400);
  }

  @Test
  public void aMissingNameIsABadRequest() throws Exception {
    when(ctx.body()).thenReturn("{\"enabled\":true}");
    when(service.update(any(), eq(true), anyString(), anyString()))
        .thenThrow(new IllegalArgumentException("A club name is required"));
    handler.update(ctx);
    verify(ctx).status(400);
  }

  @Test
  public void statusAndSendGoToTheService() {
    handler.getStatus(ctx);
    verify(service).getStatus(db);
    handler.sendNow(ctx);
    verify(service).sendNow(db);
  }
}
