package com.antigravity.handlers;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.antigravity.auth.Role;
import com.antigravity.service.BugReportService;
import com.antigravity.service.BugReportService.BugReportSubmitRequest;
import com.antigravity.service.BugReportService.GithubUserLookupResult;
import com.antigravity.service.BugReportService.ScrubbedLogsResult;
import com.antigravity.service.BugReportService.SubmitOutcome;
import io.javalin.Javalin;
import io.javalin.http.Context;
import org.junit.Before;
import org.junit.Test;

public class BugReportTaskHandlerTest {

  private Javalin app;
  private BugReportService service;
  private BugReportTaskHandler handler;
  private Context ctx;

  @Before
  public void setUp() {
    app = mock(Javalin.class);
    service = mock(BugReportService.class);
    ctx = mock(Context.class);
    handler = spy(new BugReportTaskHandler(app, service));
    doNothing().when(handler).setStatus(any(), anyInt());
    doNothing().when(handler).setJson(any(), any());
  }

  @Test
  public void testRoutesRegistered() {
    verify(app).get(eq("/api/bug-report/logs"), any(), eq(Role.VIEWER));
    verify(app).get(eq("/api/bug-report/github-user"), any(), eq(Role.VIEWER));
    verify(app).post(eq("/api/bug-report/submit"), any(), eq(Role.VIEWER));
  }

  @Test
  public void testLookupGithubUser() {
    doReturn("daufderheide").when(handler).getQueryParam(ctx, "username");
    GithubUserLookupResult result =
        GithubUserLookupResult.found("daufderheide", "Dave", "https://avatar");
    when(service.lookupGithubUser("daufderheide")).thenReturn(result);

    handler.lookupGithubUser(ctx);

    verify(handler).setStatus(ctx, 200);
    verify(handler).setJson(ctx, result);
  }

  @Test
  public void testGetScrubbedLogs() {
    ScrubbedLogsResult result = new ScrubbedLogsResult("line1\nline2", 2, true);
    when(service.getScrubbedLogs()).thenReturn(result);

    handler.getScrubbedLogs(ctx);

    verify(handler).setStatus(ctx, 200);
    verify(handler).setJson(ctx, result);
  }

  @Test
  public void testSubmitBugReport_Success() {
    BugReportSubmitRequest req = new BugReportSubmitRequest();
    req.title = "Bug";
    req.body = "Desc";
    doReturn(req).when(handler).parseBody(ctx);

    SubmitOutcome outcome =
        SubmitOutcome.success(
            201, 99, "https://github.com/daufderheide/racecoordinator_ai/issues/99", "id");
    when(service.submitBugReport(req)).thenReturn(outcome);

    handler.submitBugReport(ctx);

    verify(handler).setStatus(ctx, 201);
    verify(handler).setJson(ctx, outcome);
  }

  @Test
  public void testSubmitBugReport_InvalidPayload() {
    doThrow(new RuntimeException("bad json")).when(handler).parseBody(ctx);

    handler.submitBugReport(ctx);

    verify(handler).setStatus(ctx, 400);
  }
}
