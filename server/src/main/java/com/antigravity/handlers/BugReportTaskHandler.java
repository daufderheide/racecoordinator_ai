package com.antigravity.handlers;

import com.antigravity.auth.Role;
import com.antigravity.service.BugReportService;
import com.antigravity.service.BugReportService.BugReportSubmitRequest;
import com.antigravity.service.BugReportService.GithubUserLookupResult;
import com.antigravity.service.BugReportService.ScrubbedLogsResult;
import com.antigravity.service.BugReportService.SubmitOutcome;
import io.javalin.Javalin;
import io.javalin.http.Context;

/**
 * Exposes endpoints to fetch PII-scrubbed diagnostic logs and submit bug reports through the
 * server-side relay.
 */
public class BugReportTaskHandler {

  private final BugReportService bugReportService;

  public BugReportTaskHandler(Javalin app) {
    this(app, new BugReportService());
  }

  public BugReportTaskHandler(Javalin app, BugReportService bugReportService) {
    this.bugReportService = bugReportService;
    app.get("/api/bug-report/logs", this::getScrubbedLogs, Role.VIEWER);
    app.get("/api/bug-report/github-user", this::lookupGithubUser, Role.VIEWER);
    app.post("/api/bug-report/submit", this::submitBugReport, Role.VIEWER);
  }

  void lookupGithubUser(Context ctx) {
    String username = getQueryParam(ctx, "username");
    GithubUserLookupResult result = bugReportService.lookupGithubUser(username);
    setStatus(ctx, result.statusCode > 0 ? result.statusCode : (result.exists ? 200 : 404));
    setJson(ctx, result);
  }

  void getScrubbedLogs(Context ctx) {
    ScrubbedLogsResult result = bugReportService.getScrubbedLogs();
    setStatus(ctx, 200);
    setJson(ctx, result);
  }

  void submitBugReport(Context ctx) {
    BugReportSubmitRequest req;
    try {
      req = parseBody(ctx);
    } catch (Exception e) {
      setStatus(ctx, 400);
      setJson(ctx, SubmitOutcome.error(400, "Invalid bug report payload: " + e.getMessage()));
      return;
    }

    SubmitOutcome outcome = bugReportService.submitBugReport(req);
    setStatus(ctx, outcome.statusCode > 0 ? outcome.statusCode : (outcome.ok ? 201 : 500));
    setJson(ctx, outcome);
  }

  String getQueryParam(Context ctx, String key) {
    return ctx.queryParam(key);
  }

  BugReportSubmitRequest parseBody(Context ctx) {
    return ctx.bodyAsClass(BugReportSubmitRequest.class);
  }

  void setStatus(Context ctx, int status) {
    ctx.status(status);
  }

  void setJson(Context ctx, Object value) {
    ctx.json(value);
  }
}
