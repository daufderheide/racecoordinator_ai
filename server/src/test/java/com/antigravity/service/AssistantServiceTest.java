package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.AllowedFieldSpec;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.AssistantSettingsView;
import com.antigravity.models.AssistantDtos.AssistantStatusResponse;
import com.antigravity.models.AssistantDtos.KnowledgeVectorBundle;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.models.AssistantDtos.UiTargetSpec;
import com.antigravity.service.AssistantService.HttpResult;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class AssistantServiceTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();
  private KnowledgeBaseService kbService;
  private ServerConfigService configService;
  private Path settingsPath;

  @Before
  public void setUp() throws Exception {
    System.setProperty("app.data.dir", tempFolder.newFolder("app_data").getAbsolutePath());
    kbService = new KnowledgeBaseService(tempFolder.newFolder("kb").toPath());
    configService = new ServerConfigService();
    settingsPath = tempFolder.getRoot().toPath().resolve("assistant_config.json");
  }

  private AllowedFieldSpec spec(String path, String type, String... enums) {
    AllowedFieldSpec s = new AllowedFieldSpec();
    s.path = path;
    s.type = type;
    if (enums.length > 0) {
      s.enumValues = Arrays.asList(enums);
    }
    return s;
  }

  @Test
  public void testAskHybridSuccessFiltersInvalidProposedChanges() {
    String workerJson =
        "{\"answer\":\"Set heat to 180s\",\"proposedChanges\":["
            + "{\"path\":\"heat_scoring.finish_value\",\"value\":180,\"reason\":\"3 min\"},"
            + "{\"path\":\"nonexistent.hacked_field\",\"value\":99,\"reason\":\"bad\"},"
            + "{\"path\":\"heat_scoring.finish_method\",\"value\":\"InvalidEnum\",\"reason\":\"bad\"}"
            + "],\"remainingQuota\":24}";

    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> new HttpResult(200, workerJson));

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Set heat finish value";
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.allowedFields =
        Arrays.asList(
            spec("heat_scoring.finish_value", "number"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"));

    AssistantAskResponse resp = service.ask(req);
    assertEquals("HYBRID", resp.modeUsed);
    assertEquals("Set heat to 180s", resp.answer);
    assertEquals(1, resp.proposedChanges.size());
    assertEquals("heat_scoring.finish_value", resp.proposedChanges.get(0).path);
    assertEquals(Integer.valueOf(24), resp.remainingQuota);
    assertFalse(resp.citations.isEmpty());
  }

  @Test
  public void testQuotaExceededFallsBackToLocalRecipeAndNavigates() {
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> new HttpResult(429, "{\"error\":\"DAILY_QUOTA_EXCEEDED\"}"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Configure a 3 minute timed round robin race";
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.allowedFields =
        Arrays.asList(
            spec("practice", "boolean"),
            spec("heat_rotation_type", "string", "RoundRobin", "Solo"),
            spec("heat_times_through", "number"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"),
            spec("heat_scoring.finish_value", "number"),
            spec("heat_scoring.heat_ranking", "string", "LAP_COUNT", "FASTEST_LAP", "TOTAL_TIME"),
            spec("heat_scoring.allow_finish", "string", "None", "Allow", "SingleLap"),
            spec("overall_scoring.ranking_method", "string", "LAP_COUNT", "POINTS"));

    AssistantAskResponse resp = service.ask(req);
    assertEquals("LOCAL", resp.modeUsed);
    assertTrue(resp.fallbackReason.contains("quota"));
    assertFalse(resp.proposedChanges.isEmpty());
  }

  @Test
  public void testProposedChangesBlockedOutsideEditablePages() {
    String workerJson =
        "{\"answer\":\"Answer\",\"proposedChanges\":[{\"path\":\"name\",\"value\":\"X\",\"reason\":\"r\"}]}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> new HttpResult(200, workerJson));

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Change database name";
    req.page = "database-manager";
    req.allowedFields = Collections.singletonList(spec("name", "string"));

    AssistantAskResponse resp = service.ask(req);
    assertTrue(resp.proposedChanges.isEmpty());
  }

  @Test
  public void testGeminiByokSettingsMasksApiKeyAndCallsGeminiEndpoint() {
    List<String> capturedUrls = new ArrayList<>();
    List<String> capturedBodies = new ArrayList<>();
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              capturedUrls.add(url);
              capturedBodies.add(body);
              assertTrue(url.contains("generativelanguage.googleapis.com"));
              assertTrue(url.contains("key=my-secret-key"));
              return new HttpResult(
                  200,
                  "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"answer\\\":\\\"Gemini says hi\\\",\\\"createNew\\\":true,\\\"proposedChanges\\\":[{\\\"path\\\":\\\"name\\\",\\\"value\\\":\\\"Winterpokal\\\",\\\"reason\\\":\\\"Name\\\"}]}\"}]}}]}");
            });

    AssistantSettings settings = new AssistantSettings();
    settings.providerMode = "GEMINI";
    settings.apiKey = "my-secret-key";
    AssistantSettingsView view = service.updateSettings(settings);
    assertEquals("GEMINI", view.providerMode);
    assertTrue(view.hasApiKey);

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Erstelle ein neues Rennen namens 'Winterpokal'";
    req.page = "race-editor";
    req.locale = "de";
    req.allowedFields = Collections.singletonList(spec("name", "string"));
    AssistantAskResponse resp = service.ask(req);
    assertEquals("GEMINI", resp.modeUsed);
    assertTrue(resp.createNew);
    assertEquals("Gemini says hi", resp.answer);
    assertTrue(capturedUrls.get(0).contains("/models/gemini-3.5-flash-lite:generateContent"));
    assertTrue(capturedBodies.get(0).contains("createNew"));
    assertTrue(capturedBodies.get(0).contains("responseMimeType"));

    settings.model = "gemma-3-27b-it";
    service.updateSettings(settings);
    service.ask(req);
    assertTrue(capturedUrls.get(1).contains("/models/gemma-3-27b-it:generateContent"));
    assertFalse(capturedBodies.get(1).contains("responseMimeType"));
  }

  @Test
  public void testGroqAndOllamaProvidersAndErrorFallback() {
    AssistantService groqService =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              assertTrue(url.contains("api.groq.com"));
              assertEquals("Bearer g-key", h.get("Authorization"));
              return new HttpResult(
                  200,
                  "{\"choices\":[{\"message\":{\"content\":\"{\\\"answer\\\":\\\"Groq reply\\\",\\\"proposedChanges\\\":[]}\"}}]}");
            });
    AssistantSettings groqCfg = new AssistantSettings();
    groqCfg.providerMode = "GROQ";
    groqCfg.apiKey = "g-key";
    groqService.updateSettings(groqCfg);

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "What is round robin?";
    req.page = "race-editor";
    assertEquals("Groq reply", groqService.ask(req).answer);

    AssistantService failingOllama =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              throw new IOException("Connection refused");
            });
    AssistantSettings ollamaCfg = new AssistantSettings();
    ollamaCfg.providerMode = "OLLAMA";
    failingOllama.updateSettings(ollamaCfg);
    AssistantAskResponse fallback = failingOllama.ask(req);
    assertEquals("LOCAL", fallback.modeUsed);
  }

  private UiTargetSpec uiTarget(String id, String sectionId, String label, String path) {
    UiTargetSpec spec = new UiTargetSpec();
    spec.id = id;
    spec.sectionId = sectionId;
    spec.label = label;
    spec.path = path;
    return spec;
  }

  @Test
  public void testAskInfersHelpStepIdsFromQuestionAndProposedChangesWhenOmitted() {
    String workerJson =
        "{\"answer\":\"Drift time sets the post-heat coast window.\",\"helpStepIds\":[]}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              assertTrue(body.contains("drift-time-input"));
              return new HttpResult(200, workerJson);
            });

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "How does drift time work?";
    req.page = "race-editor";
    req.uiTargets =
        Arrays.asList(
            uiTarget("general-section", "general-section", "General", null),
            uiTarget("drift-time-input", "general-section", "Drift Time", "drift_time"),
            uiTarget(
                "adjust-drift-laps-input",
                "general-section",
                "Exclude Drift Laps",
                "adjust_drift_laps"),
            uiTarget(
                "heat-rotation-select", "heats-section", "Heat Rotation", "heat_rotation_type"));

    AssistantAskResponse resp = service.ask(req);
    assertFalse(resp.helpStepIds.isEmpty());
    assertEquals("drift-time-input", resp.helpStepIds.get(0));
  }

  @Test
  public void testAskMapsProposedChangesToUiTargetHelpStepIds() {
    String workerJson =
        "{\"answer\":\"Updated finish value.\",\"proposedChanges\":["
            + "{\"path\":\"heat_scoring.finish_value\",\"value\":180,\"reason\":\"3 min\"}"
            + "]}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> new HttpResult(200, workerJson));

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Set race duration to 3 minutes";
    req.page = "race-editor";
    req.allowedFields = Collections.singletonList(spec("heat_scoring.finish_value", "number"));
    req.uiTargets =
        Arrays.asList(
            uiTarget(
                "finish-value-input",
                "scoring-section",
                "Lap Count / Time (s)",
                "heat_scoring.finish_value"),
            uiTarget("drift-time-input", "general-section", "Drift Time", "drift_time"));

    AssistantAskResponse resp = service.ask(req);
    assertEquals(Collections.singletonList("finish-value-input"), resp.helpStepIds);
  }

  @Test
  public void testAskFiltersNoOpChangesAndForwardsCuratedRecipeSnippet() {
    String workerJson =
        "{\"answer\":\"Set heat duration to 180s.\",\"proposedChanges\":["
            + "{\"path\":\"heat_rotation_type\",\"value\":\"RoundRobin\",\"reason\":\"already set\"},"
            + "{\"path\":\"heat_scoring.finish_method\",\"value\":\"Timed\",\"reason\":\"already set\"},"
            + "{\"path\":\"heat_scoring.finish_value\",\"value\":\"180\",\"reason\":\"3 minutes\"}"
            + "]}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              assertTrue(body.contains("Curated Recipe"));
              assertTrue(body.contains("180"));
              return new HttpResult(200, workerJson);
            });

    Map<String, Object> heatScoring = new HashMap<>();
    heatScoring.put("finish_method", "Timed");
    heatScoring.put("finish_value", 60);
    Map<String, Object> editorState = new HashMap<>();
    editorState.put("heat_rotation_type", "RoundRobin");
    editorState.put("heat_scoring", heatScoring);

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "create a 3 minute round robin";
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.editorState = editorState;
    req.allowedFields =
        Arrays.asList(
            spec("heat_rotation_type", "string", "RoundRobin", "Bracket"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"),
            spec("heat_scoring.finish_value", "number"));

    AssistantAskResponse resp = service.ask(req);
    assertEquals(1, resp.proposedChanges.size());
    assertEquals("heat_scoring.finish_value", resp.proposedChanges.get(0).path);
    assertEquals(180.0, ((Number) resp.proposedChanges.get(0).value).doubleValue(), 0.001);
  }

  @Test
  public void testCreateNewRaceNormalizesAverageLapRotationAndBlocksSpuriousPractice() {
    String workerJson =
        "{\"answer\":\"Create a new friendly round robin race that uses 20 lap heats and scores by average lap time.\","
            + "\"proposedChanges\":["
            + "{\"path\":\"practice\",\"value\":true,\"reason\":\"bad guess\"},"
            + "{\"path\":\"heat_rotation_type\",\"value\":\"Friendly Round Robin\",\"reason\":\"rotation\"},"
            + "{\"path\":\"heat_scoring.finish_method\",\"value\":\"Lap\",\"reason\":\"20 laps\"},"
            + "{\"path\":\"heat_scoring.finish_value\",\"value\":20,\"reason\":\"20 laps\"},"
            + "{\"path\":\"heat_scoring.heat_ranking\",\"value\":\"AVERAGE_LAP\",\"reason\":\"avg lap\"}"
            + "]}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              assertFalse(body.contains("Open Practice / Qualifying Mode"));
              return new HttpResult(200, workerJson);
            });

    AssistantAskRequest req = new AssistantAskRequest();
    req.question =
        "Create a new friendly round robin race that uses 20 lap heats and scores by average lap time.";
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.allowedFields =
        Arrays.asList(
            spec("practice", "boolean"),
            spec("heat_rotation_type", "string", "RoundRobin", "FriendlyRoundRobin"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"),
            spec("heat_scoring.finish_value", "number"),
            spec("heat_scoring.heat_ranking", "string", "LAP_COUNT", "FASTEST_LAP", "TOTAL_TIME"),
            spec(
                "overall_scoring.ranking_method",
                "string",
                "LAP_COUNT",
                "FASTEST_LAP",
                "TOTAL_TIME",
                "AVERAGE_LAP",
                "POINTS"));

    AssistantAskResponse resp = service.ask(req);
    assertTrue(resp.createNew);
    assertFalse(resp.answer.equals(req.question));
    assertTrue(resp.answer.contains("overall_scoring.ranking_method"));

    assertFalse(resp.proposedChanges.stream().anyMatch(c -> "practice".equals(c.path)));
    assertTrue(
        resp.proposedChanges.stream()
            .anyMatch(
                c -> "heat_rotation_type".equals(c.path) && "FriendlyRoundRobin".equals(c.value)));
    assertTrue(
        resp.proposedChanges.stream()
            .anyMatch(
                c ->
                    "overall_scoring.ranking_method".equals(c.path)
                        && "AVERAGE_LAP".equals(c.value)));
  }

  @Test
  public void testBugReportQuestionMatchesToolbarTargetAndStripsBogusNavigateTo() {
    String workerJson =
        "{\"answer\":\"Click Report a Bug in the toolbar or check Help Center.\","
            + "\"helpStepIds\":[],"
            + "\"navigateTo\":\"/database-manager\"}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> new HttpResult(200, workerJson));

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "I found a problem, how do I report it?";
    req.page = "team-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    UiTargetSpec reportBug = uiTarget("report-bug-btn", "toolbar-container", "Report a Bug", null);
    reportBug.keywords = "report bug problem issue error crash broken github logs";
    UiTargetSpec helpCenter = uiTarget("help-center-btn", "toolbar-container", "Help Center", null);
    helpCenter.keywords = "help center documentation manual";
    req.uiTargets = Arrays.asList(reportBug, helpCenter);

    AssistantAskResponse resp = service.ask(req);
    assertEquals(Collections.singletonList("report-bug-btn"), resp.helpStepIds);
    assertEquals(null, resp.navigateTo);
  }

  @Test
  public void testValidateProposedChangesExtractsExplicitNameAndEnablesMaxGroups()
      throws Exception {
    List<AllowedFieldSpec> allowedFields =
        Arrays.asList(
            spec("name", "string"),
            spec("min_lap_time", "number"),
            spec("heat_scoring.finish_method", "string"),
            spec("heat_scoring.finish_value", "number"),
            spec("overall_scoring.ranking_method", "string"),
            spec("group_options.enabled", "boolean"),
            spec("group_options.max_groups", "number"));

    // Simulate model omitting "name" and "group_options.*" while returning other fields
    List<ProposedChange> incoming =
        Arrays.asList(
            new ProposedChange("heat_scoring.finish_method", "Lap", "20 lap count limit"),
            new ProposedChange("heat_scoring.finish_value", 20, "20 laps"),
            new ProposedChange("overall_scoring.ranking_method", "AVERAGE_LAP", "Average lap"),
            new ProposedChange("min_lap_time", 3.5, "3.5s min lap"));

    List<ProposedChange> validated =
        AssistantService.validateProposedChanges(
            incoming,
            "race-editor",
            allowedFields,
            null,
            "Create a new race named \"Assistant\" that uses a maximum of two groups, a 20 lap count limit, scores by average lap time and has a min lap time of 3.5 seconds");

    Map<String, Object> byPath = new HashMap<>();
    for (ProposedChange c : validated) {
      byPath.put(c.path, c.value);
    }
    assertEquals("Assistant", byPath.get("name"));
    assertEquals(Boolean.TRUE, byPath.get("group_options.enabled"));
    assertEquals(Integer.valueOf(2), byPath.get("group_options.max_groups"));
    assertEquals("AVERAGE_LAP", byPath.get("overall_scoring.ranking_method"));
    assertEquals(3.5, ((Number) byPath.get("min_lap_time")).doubleValue(), 0.001);
  }

  @Test
  public void testWhatIsAGroupTargetsSingleGroupSectionOnly() {
    UiTargetSpec groupSection = uiTarget("group-section", "group-section", "Groups", null);
    UiTargetSpec allowEmpty =
        uiTarget(
            "groups-allow-empty-input",
            "group-section",
            "Allow Empty Lanes",
            "group_options.allow_empty_lanes");
    allowEmpty.keywords = "Group heats Heats may run with empty lanes";
    UiTargetSpec forceMultiple =
        uiTarget(
            "groups-force-multiple-input",
            "group-section",
            "Force Multiple of Max",
            "group_options.force_multiple_of_max");
    forceMultiple.keywords = "Heats come in multiples of the group size";

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "What is a group?";
    req.page = "race-editor";
    req.uiTargets = Arrays.asList(allowEmpty, forceMultiple, groupSection);

    AssistantAskResponse localResp = new AssistantAskResponse();
    localResp.answer =
        "The Groups section divides drivers into separate racing groups. "
            + "- Allow Empty Lanes: Permits heats with empty lanes. "
            + "- Force Multiple of Max: Heats come in multiples of the group size.";
    assertEquals(
        Collections.singletonList("group-section"),
        AssistantUiTargetMatcher.resolveHelpStepIds(req, localResp));

    AssistantAskResponse llmResp = new AssistantAskResponse();
    llmResp.answer = localResp.answer;
    llmResp.helpStepIds =
        Arrays.asList("group-section", "groups-allow-empty-input", "groups-force-multiple-input");
    assertEquals(
        Collections.singletonList("group-section"),
        AssistantUiTargetMatcher.resolveHelpStepIds(req, llmResp));
  }

  @Test
  public void testCommunityWorkerAttachesDevBypassHeaderOnlyWhenConfigured() {
    Map<String, String> capturedHeaders = new HashMap<>();
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, headers, body) -> {
              capturedHeaders.clear();
              capturedHeaders.putAll(headers);
              return new HttpResult(200, "{\"answer\":\"ok\",\"proposedChanges\":[]}");
            });

    System.clearProperty("rc2.assistantDevToken");
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "How does drift time work?";
    req.page = "race-editor";
    service.ask(req);
    assertFalse(capturedHeaders.containsKey("X-RC2-Dev-Token"));

    System.setProperty("rc2.assistantDevToken", "test-secret-token");
    try {
      service.ask(req);
      assertEquals("test-secret-token", capturedHeaders.get("X-RC2-Dev-Token"));
    } finally {
      System.clearProperty("rc2.assistantDevToken");
    }
  }

  @Test
  public void testLocalModeAndPostProcessingHandleComplexGroupLapRacePrompt() throws Exception {
    AssistantService service =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantSettings localOnly = new AssistantSettings();
    localOnly.providerMode = "LOCAL_ONLY";
    service.updateSettings(localOnly);

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question =
        "Create a new race named \"Assistant\" that uses groups with maximum groups set to 3, "
            + "balance groups, allow empty lanes for groups, and max advance set to 1.  "
            + "Also make it a 20 lap race using average lap time for scoring.  "
            + "Set the min lap time to 3.5 seconds";
    req.allowedFields =
        Arrays.asList(
            spec("name", "string"),
            spec("min_lap_time", "number"),
            spec("practice", "boolean"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"),
            spec("heat_scoring.finish_value", "number"),
            spec("overall_scoring.ranking_method", "string", "LAP_COUNT", "AVERAGE_LAP"),
            spec("group_options.enabled", "boolean"),
            spec("group_options.max_groups", "number"),
            spec("group_options.min_advancing", "number"),
            spec("group_options.balance", "boolean"),
            spec("group_options.allow_empty_lanes", "boolean"));

    AssistantAskResponse resp = service.ask(req);
    assertTrue(resp.createNew);

    Map<String, Object> byPath = new HashMap<>();
    for (ProposedChange c : resp.proposedChanges) {
      byPath.put(c.path, c.value);
    }
    assertEquals("Assistant", byPath.get("name"));
    assertEquals(Boolean.TRUE, byPath.get("group_options.enabled"));
    assertEquals(Integer.valueOf(3), byPath.get("group_options.max_groups"));
    assertEquals(Boolean.TRUE, byPath.get("group_options.balance"));
    assertEquals(Boolean.TRUE, byPath.get("group_options.allow_empty_lanes"));
    assertEquals(Integer.valueOf(1), byPath.get("group_options.min_advancing"));
    assertEquals("Lap", byPath.get("heat_scoring.finish_method"));
    assertEquals(Integer.valueOf(20), byPath.get("heat_scoring.finish_value"));
    assertEquals("AVERAGE_LAP", byPath.get("overall_scoring.ranking_method"));
    assertEquals(3.5, ((Number) byPath.get("min_lap_time")).doubleValue(), 0.001);
  }

  @Test
  public void testOnlineHybridPreservesRemoteProposedChangesWithoutRegexOverrides()
      throws Exception {
    List<String> modelReplies =
        Arrays.asList(
            "{\"answer\":\"Prepared race.\",\"createNew\":true,\"proposedChanges\":["
                + "{\"path\":\"name\",\"value\":\"Custom Track Day\",\"reason\":\"LLM choice\"},"
                + "{\"path\":\"heat_scoring.finish_value\",\"value\":20,\"reason\":\"20 laps\"}"
                + "],\"helpStepIds\":[],\"navigateTo\":null}",
            "{\"answer\":\"Ask me to clarify what you want changed.\",\"proposedChanges\":[],"
                + "\"helpStepIds\":[],\"navigateTo\":null}");
    AtomicInteger callIdx = new AtomicInteger(0);
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) -> new HttpResult(200, modelReplies.get(callIdx.getAndIncrement())));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question =
        "Create a new race named \"Assistant\" that uses groups with maximum groups set to 3, "
            + "allow empty lanes for groups, and max advance set to 1. "
            + "Also make it a 20 lap race using average lap time for scoring.";
    req.allowedFields =
        Arrays.asList(
            spec("name", "string"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"),
            spec("heat_scoring.finish_value", "number"),
            spec("overall_scoring.ranking_method", "string", "LAP_COUNT", "AVERAGE_LAP"),
            spec("group_options.enabled", "boolean"),
            spec("group_options.max_groups", "number"),
            spec("group_options.min_advancing", "number"),
            spec("group_options.allow_empty_lanes", "boolean"));

    // 1. Online HYBRID keeps validated LLM changes without overwriting or injecting regex fields
    AssistantAskResponse onlinePartial = service.ask(req);
    assertEquals("HYBRID", onlinePartial.modeUsed);
    assertTrue(onlinePartial.createNew);
    Map<String, Object> firstByPath = new HashMap<>();
    for (ProposedChange c : onlinePartial.proposedChanges) {
      firstByPath.put(c.path, c.value);
    }
    assertEquals("Custom Track Day", firstByPath.get("name"));
    assertEquals(Integer.valueOf(20), firstByPath.get("heat_scoring.finish_value"));
    assertFalse(firstByPath.containsKey("group_options.enabled"));
    assertFalse(firstByPath.containsKey("group_options.max_groups"));
    assertFalse(firstByPath.containsKey("group_options.allow_empty_lanes"));
    assertFalse(firstByPath.containsKey("group_options.min_advancing"));

    // 2. Online HYBRID does not synthesize regex changes when remote LLM returns empty []
    AssistantAskResponse onlineEmpty = service.ask(req);
    assertEquals("HYBRID", onlineEmpty.modeUsed);
    assertFalse(onlineEmpty.createNew);
    assertTrue(onlineEmpty.proposedChanges.isEmpty());
  }

  @Test
  public void testLocalModeSynthesizesMissingRemoteChangesAndAlternateNamePhrasings()
      throws Exception {
    List<AllowedFieldSpec> allowedFields =
        Arrays.asList(
            spec("name", "string"),
            spec("heat_scoring.finish_method", "string", "Lap", "Timed"),
            spec("heat_scoring.finish_value", "number"),
            spec("overall_scoring.ranking_method", "string", "LAP_COUNT", "AVERAGE_LAP"),
            spec("group_options.enabled", "boolean"),
            spec("group_options.max_groups", "number"),
            spec("group_options.min_advancing", "number"),
            spec("group_options.allow_empty_lanes", "boolean"));

    // 1. LOCAL fallback synthesizes complex configuration requirements when remote is unreachable
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question =
        "Create a new race named \"Assistant\" that uses groups with maximum groups set to 3, "
            + "allow empty lanes for groups, and max advance set to 1. "
            + "Also make it a 20 lap race using average lap time for scoring.";
    req.allowedFields = allowedFields;

    AssistantAskResponse synthesized = local.ask(req);
    assertEquals("LOCAL", synthesized.modeUsed);
    assertTrue(synthesized.createNew);
    Map<String, Object> synthesizedByPath = new HashMap<>();
    for (ProposedChange c : synthesized.proposedChanges) {
      synthesizedByPath.put(c.path, c.value);
    }
    assertEquals("Assistant", synthesizedByPath.get("name"));
    assertEquals(Boolean.TRUE, synthesizedByPath.get("group_options.enabled"));
    assertEquals(Integer.valueOf(3), synthesizedByPath.get("group_options.max_groups"));
    assertEquals(Boolean.TRUE, synthesizedByPath.get("group_options.allow_empty_lanes"));
    assertEquals(Integer.valueOf(1), synthesizedByPath.get("group_options.min_advancing"));
    assertEquals("Lap", synthesizedByPath.get("heat_scoring.finish_method"));
    assertEquals(Integer.valueOf(20), synthesizedByPath.get("heat_scoring.finish_value"));
    assertEquals("AVERAGE_LAP", synthesizedByPath.get("overall_scoring.ranking_method"));

    // 2. Supports alternate explicit name phrasings in LOCAL mode
    for (String prompt :
        Arrays.asList(
            "Create a new race, name it \"Assistant\", with 20 lap heats",
            "Create a new race with the name \"Assistant\" and 20 lap heats",
            "Create a new race named: Assistant with 20 lap heats")) {
      AssistantAskRequest r = new AssistantAskRequest();
      r.page = "race-editor";
      r.question = prompt;
      r.allowedFields = allowedFields;
      AssistantAskResponse resp = local.ask(r);
      assertEquals("LOCAL", resp.modeUsed);
      assertEquals(
          prompt,
          "Assistant",
          resp.proposedChanges.stream()
              .filter(c -> "name".equals(c.path))
              .map(c -> c.value)
              .findFirst()
              .orElse(null));
    }
  }

  @Test
  public void testGetStatusReportsConnectivityRemainingQuotaAndUnlimitedOverride()
      throws Exception {
    AssistantService metered =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"ok\",\"proposedChanges\":[],\"remainingQuota\":22,\"dailyLimit\":25}"),
            (url, h) ->
                new HttpResult(
                    200,
                    "{\"status\":\"ok\",\"online\":true,\"unlimited\":false,\"remaining\":23,\"limit\":25}"));

    AssistantStatusResponse initial = metered.getStatus("en");
    assertTrue(initial.communityOnline);
    assertFalse(initial.quotaUnlimited);
    assertEquals(Integer.valueOf(23), initial.remainingQuota);
    assertEquals(Integer.valueOf(25), initial.dailyQuotaLimit);

    // Asking a question updates cached quota without another GET probe
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "How does drift time work?";
    req.page = "race-editor";
    metered.ask(req);
    AssistantStatusResponse afterAsk = metered.getStatus("en");
    assertEquals(Integer.valueOf(22), afterAsk.remainingQuota);
    assertEquals(Integer.valueOf(25), afterAsk.dailyQuotaLimit);

    // Unlimited dev bypass status
    AssistantService unlimited =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) -> new HttpResult(500, "{}"),
            (url, h) ->
                new HttpResult(
                    200,
                    "{\"status\":\"ok\",\"online\":true,\"unlimited\":true,\"remaining\":null,\"limit\":null}"));
    AssistantStatusResponse unlimitedStatus = unlimited.getStatus("en");
    assertTrue(unlimitedStatus.communityOnline);
    assertTrue(unlimitedStatus.quotaUnlimited);

    // Offline / unreachable worker reports communityOnline=false
    AssistantService offline =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) -> new HttpResult(500, "{}"),
            (url, h) -> {
              throw new IOException("Connection refused");
            });
    AssistantStatusResponse offlineStatus = offline.getStatus("en");
    assertFalse(offlineStatus.communityOnline);
  }

  @Test
  public void testHowToConfigureTrackOnRaceEditorNavigatesToTrackEditorInsteadOfEditButton()
      throws Exception {
    UiTargetSpec editBtn = new UiTargetSpec();
    editBtn.id = "edit-track-btn";
    editBtn.sectionId = "toolbar-container";
    editBtn.label = "Edit";
    editBtn.keywords = "edit read-only readonly locked unlock pencil toggle disabled";

    UiTargetSpec trackSelect = new UiTargetSpec();
    trackSelect.id = "track-select";
    trackSelect.sectionId = "general-section";
    trackSelect.label = "Track";
    trackSelect.path = "track_oid";
    trackSelect.keywords = "track circuit";

    UiTargetSpec generalSection = new UiTargetSpec();
    generalSection.id = "general-section";
    generalSection.sectionId = "general-section";
    generalSection.label = "General";

    List<UiTargetSpec> raceTargets = Arrays.asList(editBtn, trackSelect, generalSection);

    // Hybrid response where LLM mistakenly returned edit-track-btn without navigateTo
    AssistantService hybridBadEdit =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Configure tracks in the Track Editor.\",\"proposedChanges\":[],\"helpStepIds\":[\"edit-track-btn\"]}"));
    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "race-editor";
    req.question = "How do I configure my track?";
    req.uiTargets = raceTargets;

    AssistantAskResponse hybridResp = hybridBadEdit.ask(req);
    assertTrue(
        "Cross-page track configuration should not point to edit-track-btn or race fields",
        hybridResp.helpStepIds.isEmpty());
    assertEquals("/track-editor", hybridResp.navigateTo);

    // Local fallback mode should also transition to /track-editor with no edit-track-btn step
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantAskResponse localResp = local.ask(req);
    assertTrue(localResp.helpStepIds.isEmpty());
    assertEquals("/track-editor", localResp.navigateTo);

    // Genuine read-only / unlock question on race-editor still highlights edit-track-btn
    AssistantAskRequest lockedReq = new AssistantAskRequest();
    lockedReq.page = "race-editor";
    lockedReq.question = "Why can't I edit the race configuration?";
    lockedReq.uiTargets = raceTargets;
    AssistantAskResponse lockedResp = local.ask(lockedReq);
    assertTrue(lockedResp.helpStepIds.contains("edit-track-btn"));
    assertNull(lockedResp.navigateTo);
  }

  @Test
  public void testPageOverviewQuestionsReturnFullTourWithoutPartialSteps() throws Exception {
    UiTargetSpec trackName = new UiTargetSpec();
    trackName.id = "track-name-input";
    trackName.label = "Track Name";
    trackName.keywords = "track editor name";

    UiTargetSpec lanes = new UiTargetSpec();
    lanes.id = "lane-editor-section";
    lanes.label = "Lanes";
    lanes.keywords = "track editor lanes";

    UiTargetSpec interfaces = new UiTargetSpec();
    interfaces.id = "interface-list-section";
    interfaces.label = "Interfaces";
    interfaces.keywords = "track editor hardware interfaces";

    // Even if remote LLM emits 3 partial helpStepIds, server converts overview question to fullTour
    AssistantService hybrid =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"The Track Editor configures tracks, lanes, and interfaces.\","
                        + "\"proposedChanges\":[],"
                        + "\"helpStepIds\":[\"track-name-input\",\"lane-editor-section\",\"interface-list-section\"]}"));

    AssistantAskRequest trackReq = new AssistantAskRequest();
    trackReq.page = "track-editor";
    trackReq.question = "How does the track editor work?";
    trackReq.uiTargets = Arrays.asList(trackName, lanes, interfaces);

    AssistantAskResponse hybridTrackResp = hybrid.ask(trackReq);
    assertTrue(hybridTrackResp.fullTour);
    assertTrue(hybridTrackResp.helpStepIds.isEmpty());
    assertNull(hybridTrackResp.navigateTo);

    // Local fallback on race-editor also emits fullTour with no partial steps
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantAskRequest raceReq = new AssistantAskRequest();
    raceReq.page = "race-editor";
    raceReq.question = "How does the race editor work?";
    AssistantAskResponse localRaceResp = local.ask(raceReq);
    assertTrue(localRaceResp.fullTour);
    assertTrue(localRaceResp.helpStepIds.isEmpty());
    assertNull(localRaceResp.navigateTo);

    // Specific feature question must NOT trigger fullTour
    AssistantAskRequest driftReq = new AssistantAskRequest();
    driftReq.page = "race-editor";
    driftReq.question = "How does drift time work?";
    AssistantAskResponse driftResp = local.ask(driftReq);
    assertFalse(driftResp.fullTour);
  }

  @Test
  public void testTrackInterfaceMainConfigurationBreakdownAndTargetingAcrossAllInterfaces()
      throws Exception {
    UiTargetSpec interfaceList =
        uiTarget("interface-list-section", "interface-list-section", "Hardware Interfaces", null);
    interfaceList.keywords =
        "arduino phidget trakmate trackmate ds bart sensor debounce hardware pin interface";

    List<UiTargetSpec> allInterfaceTargets =
        Arrays.asList(
            interfaceList,
            buildInterfaceParent("interface-arduino-0", "Arduino", "arduino hardware interface"),
            buildInterfaceMainConfig(
                "arduino-main-config-0",
                "interface-arduino-0",
                "Arduino — Main Configuration",
                "board type uno mega com port debounce normally closed sensors relays active low analog leds lap pin pit behavior"),
            buildInterfaceParent(
                "interface-trackmate-0", "Trackmate", "trakmate trackmate hardware interface"),
            buildInterfaceMainConfig(
                "trakmate-main-config-0",
                "interface-trackmate-0",
                "Trackmate — Main Configuration",
                "trakmate com port debounce normally closed sensors relays per lane relays lap pin pit behavior"),
            buildInterfaceParent("interface-phidget-0", "Phidget", "phidget hardware interface"),
            buildInterfaceMainConfig(
                "phidget-main-config-0",
                "interface-phidget-0",
                "Phidget — Main Configuration",
                "device serial hub port lap pin pit behavior normally closed sensors relays active low analog leds"),
            buildInterfaceParent("interface-bart-0", "BART", "bart policar ble hardware interface"),
            buildInterfaceMainConfig(
                "bart-main-config-0",
                "interface-bart-0",
                "BART — Main Configuration",
                "policar bluetooth ble device name min lap time ms lap pin pit behavior"),
            buildInterfaceParent("interface-ds-0", "DS", "ds timing hardware interface"),
            buildInterfaceMainConfig(
                "ds-main-config-0",
                "interface-ds-0",
                "DS — Main Configuration",
                "com port type model ds-030 ds-200 ds-200b ds-300 ds-300rc"));

    // Simulate an online LLM that wrongly returned generic interface-list-section
    AssistantService hybrid =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Configure options under Main Configuration.\",\"proposedChanges\":[],\"helpStepIds\":[\"interface-list-section\"]}"));

    // Broad interface explanation prefers the added Arduino card
    AssistantAskRequest explainReq = new AssistantAskRequest();
    explainReq.page = "track-editor";
    explainReq.question = "Explain the arduino interface to me";
    explainReq.uiTargets = allInterfaceTargets;
    AssistantAskResponse explainResp = hybrid.ask(explainReq);
    assertEquals(Collections.singletonList("interface-arduino-0"), explainResp.helpStepIds);

    // Main Configuration question on each of the 5 added interfaces jumps straight to its main
    // expander
    Map<String, String> questionToTarget = new HashMap<>();
    questionToTarget.put(
        "What do the arduino interface main configuration options do?", "arduino-main-config-0");
    questionToTarget.put(
        "What do the trackmate interface main configuration options do?", "trakmate-main-config-0");
    questionToTarget.put(
        "What do the phidget interface main configuration options do?", "phidget-main-config-0");
    questionToTarget.put(
        "What do the bart interface main configuration options do?", "bart-main-config-0");
    questionToTarget.put(
        "What do the ds interface main configuration options do?", "ds-main-config-0");

    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    for (Map.Entry<String, String> entry : questionToTarget.entrySet()) {
      AssistantAskRequest mainReq = new AssistantAskRequest();
      mainReq.page = "track-editor";
      mainReq.question = entry.getKey();
      mainReq.uiTargets = allInterfaceTargets;

      AssistantAskResponse hybridMainResp = hybrid.ask(mainReq);
      assertEquals(
          entry.getKey(), Collections.singletonList(entry.getValue()), hybridMainResp.helpStepIds);

      AssistantAskResponse localMainResp = local.ask(mainReq);
      assertEquals(
          entry.getKey(), Collections.singletonList(entry.getValue()), localMainResp.helpStepIds);
    }

    // Verify local Arduino Main Configuration response breaks down all options cleanly
    AssistantAskRequest arduinoLocalReq = new AssistantAskRequest();
    arduinoLocalReq.page = "track-editor";
    arduinoLocalReq.question = "What do the arduino interface main configuration options do?";
    arduinoLocalReq.uiTargets = allInterfaceTargets;
    AssistantAskResponse arduinoLocalResp = local.ask(arduinoLocalReq);
    assertTrue(arduinoLocalResp.answer.contains("Board Type"));
    assertTrue(arduinoLocalResp.answer.contains("COM Port"));
    assertTrue(arduinoLocalResp.answer.contains("Debounce"));
    assertTrue(arduinoLocalResp.answer.contains("Lap Pin Pit Behavior"));
    assertTrue(arduinoLocalResp.answer.contains("Normally Closed Sensors"));
    assertTrue(arduinoLocalResp.answer.contains("Normally Closed Relays"));
    assertTrue(arduinoLocalResp.answer.contains("Active Low Analog LEDs"));

    // When Arduino is NOT added to the track yet, fall back to interface-list-section
    AssistantAskRequest notAddedReq = new AssistantAskRequest();
    notAddedReq.page = "track-editor";
    notAddedReq.question = "What do the arduino interface main configuration options do?";
    notAddedReq.uiTargets = Collections.singletonList(interfaceList);
    AssistantAskResponse notAddedResp = local.ask(notAddedReq);
    assertEquals(Collections.singletonList("interface-list-section"), notAddedResp.helpStepIds);
  }

  @Test
  public void testTrackInterfaceSpecificFieldTargetsBeatMainContainerAcrossInterfaces()
      throws Exception {
    List<UiTargetSpec> targets =
        Arrays.asList(
            buildInterfaceParent(
                "interface-arduino-0", "Arduino", "arduino interface configuration"),
            buildInterfaceMainConfig(
                "arduino-main-config-0",
                "interface-arduino-0",
                "Arduino — Main Configuration",
                "main settings overview options"),
            buildInterfaceMainConfig(
                "arduino-board-type-0",
                "arduino-main-config-0",
                "Arduino — Board Type",
                "uno mega pins"),
            buildInterfaceMainConfig(
                "trakmate-main-config-0",
                "interface-trackmate-0",
                "Trackmate — Main Configuration",
                "trakmate trackmate main settings overview options"),
            buildInterfaceMainConfig(
                "trakmate-per-lane-relays-0",
                "trakmate-main-config-0",
                "Trackmate — Has Per-Lane Relays",
                "trakmate trackmate per lane relay board"),
            buildInterfaceMainConfig(
                "phidget-main-config-0",
                "interface-phidget-0",
                "Phidget — Main Configuration",
                "main settings overview options"),
            buildInterfaceMainConfig(
                "device-0", "phidget-main-config-0", "Phidget — Device", "serial vint hub port"),
            buildInterfaceMainConfig(
                "bart-main-config-0",
                "interface-bart-0",
                "BART — Main Configuration",
                "policar bluetooth ble main settings overview options"),
            buildInterfaceMainConfig(
                "minLapMs-0",
                "bart-main-config-0",
                "BART — Minimum Lap Time (ms)",
                "policar minimum lap time ms filter"),
            buildInterfaceMainConfig(
                "ds-main-config-0",
                "interface-ds-0",
                "DS — Main Configuration",
                "main settings overview options"),
            buildInterfaceMainConfig(
                "dsType-0",
                "ds-main-config-0",
                "DS — DS Type",
                "model ds-030 ds-200 ds-200b ds-300 ds-300rc baud"));

    // Even if remote LLM returned the parent Main Configuration expander, override with leaf
    // control
    AssistantService hybridReturnedMain =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Board Type selects Arduino Uno (2-4 lanes) or Mega (6-8 lanes).\",\"proposedChanges\":[],\"helpStepIds\":[\"arduino-main-config-0\"]}"));

    AssistantAskRequest boardReq = new AssistantAskRequest();
    boardReq.page = "track-editor";
    boardReq.question = "What is the board type in the arduino config?";
    boardReq.uiTargets = targets;
    AssistantAskResponse hybridBoardResp = hybridReturnedMain.ask(boardReq);
    assertEquals(Collections.singletonList("arduino-board-type-0"), hybridBoardResp.helpStepIds);

    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantAskResponse localBoardResp = local.ask(boardReq);
    assertEquals(Collections.singletonList("arduino-board-type-0"), localBoardResp.helpStepIds);
    assertTrue(localBoardResp.answer.contains("Board Type"));
    assertTrue(localBoardResp.answer.contains("Uno"));
    assertTrue(localBoardResp.answer.contains("Mega"));

    Map<String, String> fieldQueries = new HashMap<>();
    fieldQueries.put(
        "What does Has Per-Lane Relays do in Trackmate?", "trakmate-per-lane-relays-0");
    fieldQueries.put("What does the Phidget Device selector do?", "device-0");
    fieldQueries.put("What is Minimum Lap Time in BART?", "minLapMs-0");
    fieldQueries.put("What does DS Type do in DS config?", "dsType-0");
    for (Map.Entry<String, String> entry : fieldQueries.entrySet()) {
      AssistantAskRequest q = new AssistantAskRequest();
      q.page = "track-editor";
      q.question = entry.getKey();
      q.uiTargets = targets;
      AssistantAskResponse r = local.ask(q);
      assertEquals(entry.getKey(), Collections.singletonList(entry.getValue()), r.helpStepIds);
    }
  }

  @Test
  public void testSpecificFieldTargetsOnOtherPagesOverrideContainerAndResolveLeaf() {
    List<UiTargetSpec> driverTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "driver-nickname-section",
                "driver-nickname-section",
                "Driver Nickname Section",
                "nickname callout"),
            buildInterfaceMainConfig(
                "driver-nickname-input",
                "driver-nickname-section",
                "Nickname",
                "nickname callout alias handle"));
    AssistantService hybridDriver =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"The Nickname field sets the spoken or displayed short name for a driver.\",\"proposedChanges\":[],\"helpStepIds\":[\"driver-nickname-section\"]}"));
    AssistantAskRequest driverReq = new AssistantAskRequest();
    driverReq.page = "driver-editor";
    driverReq.question = "What is a driver nickname?";
    driverReq.uiTargets = driverTargets;
    AssistantAskResponse driverResp = hybridDriver.ask(driverReq);
    assertEquals(Collections.singletonList("driver-nickname-input"), driverResp.helpStepIds);

    List<UiTargetSpec> uiTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "audio-settings-section",
                "audio-settings-section",
                "Audio Settings",
                "audio tts voice pitch volume"),
            buildInterfaceMainConfig(
                "help-tts-pitch", "audio-settings-section", "Speech Pitch", "tts pitch tone"));
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantAskRequest uiReq = new AssistantAskRequest();
    uiReq.page = "ui-editor";
    uiReq.question = "What does Speech Pitch do in audio settings?";
    uiReq.uiTargets = uiTargets;
    AssistantAskResponse uiResp = local.ask(uiReq);
    assertEquals(Collections.singletonList("help-tts-pitch"), uiResp.helpStepIds);
  }

  @Test
  public void testDeletedDefaultRacesNeverTargetsReportBugAndNavigatesToDatabaseManager() {
    UiTargetSpec reportBug = uiTarget("report-bug-btn", "toolbar-container", "Report a Bug", null);
    reportBug.keywords = "report bug problem issue error crash broken defect glitch feedback";
    UiTargetSpec helpCenter = uiTarget("help-center-btn", "toolbar-container", "Help Center", null);
    helpCenter.keywords = "help center documentation manual docs guide";

    AssistantService hybridHallucinatedBug =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Open Database Manager to Reset to Factory Defaults or add a new database.\",\"proposedChanges\":[],\"helpStepIds\":[\"report-bug-btn\"]}"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "raceday-setup";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "I deleted my default races, how do I get them back?";
    req.uiTargets = Arrays.asList(reportBug, helpCenter);

    AssistantAskResponse hybridResp = hybridHallucinatedBug.ask(req);
    assertFalse(hybridResp.helpStepIds.contains("report-bug-btn"));
    assertEquals("/database-manager", hybridResp.navigateTo);

    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
    AssistantAskResponse localResp = local.ask(req);
    assertFalse(localResp.helpStepIds.contains("report-bug-btn"));
    assertEquals("/database-manager", localResp.navigateTo);
    assertTrue(localResp.answer.contains("Database Manager"));

    // Direct matcher test: when ALL Manage menu items are present (including setup-menu-races),
    // matcher resolves to setup-menu-databases, NOT setup-menu-races or whole setup-menu-bar.
    UiTargetSpec setupMenuBar =
        buildInterfaceParent("setup-menu-bar", "Setup Menu Bar", "menu bar file manage options");
    UiTargetSpec setupMenuRaces =
        buildInterfaceMainConfig(
            "setup-menu-races",
            "setup-menu-bar",
            "Races",
            "manage race editor format rules scoring");
    UiTargetSpec setupMenuDatabases =
        buildInterfaceMainConfig(
            "setup-menu-databases",
            "setup-menu-bar",
            "Databases",
            "manage database manager reset factory default races deleted missing restore recover backup");
    req.uiTargets =
        Arrays.asList(setupMenuBar, setupMenuRaces, setupMenuDatabases, reportBug, helpCenter);
    AssistantAskResponse rawMenuContainer = new AssistantAskResponse();
    rawMenuContainer.answer =
        "Open Manage -> Databases (Database Manager) to Reset to Factory or create a new database.";
    rawMenuContainer.helpStepIds = Collections.singletonList("setup-menu-bar");
    assertEquals(
        Collections.singletonList("setup-menu-databases"),
        AssistantUiTargetMatcher.resolveHelpStepIds(req, rawMenuContainer));

    // When on another page (e.g. raceday-setup) and Open Recommended Page navigates to
    // /database-manager,
    // hide Show me where (empty helpStepIds) since the Reset button lives on Database Manager.
    AssistantService hybridReturnedMenuBar =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Open Manage -> Databases (Database Manager) to Reset to Factory or create a new database.\",\"proposedChanges\":[],\"helpStepIds\":[\"setup-menu-bar\"],\"navigateTo\":\"/database-manager\"}"));
    AssistantAskResponse menuResp = hybridReturnedMenuBar.ask(req);
    assertTrue(menuResp.helpStepIds.isEmpty());
    assertEquals("/database-manager", menuResp.navigateTo);

    AssistantAskResponse localMenuResp = local.ask(req);
    assertTrue(localMenuResp.helpStepIds.isEmpty());
    assertEquals("/database-manager", localMenuResp.navigateTo);

    // When ALREADY on database-manager, Show me where IS shown and points directly to #reset-btn.
    AssistantAskRequest dbReq = new AssistantAskRequest();
    dbReq.page = "database-manager";
    dbReq.locale = "en";
    dbReq.appVersion = "1.2.0";
    dbReq.question = "I deleted my default races, how do I get them back?";
    UiTargetSpec dbResetBtn =
        buildInterfaceMainConfig(
            "reset-btn",
            "toolbar-container",
            "Reset to Factory",
            "reset factory defaults clean deleted races default missing restore recover");
    dbReq.uiTargets = Arrays.asList(dbResetBtn, reportBug, helpCenter);
    AssistantAskResponse dbLocalResp = local.ask(dbReq);
    assertEquals(null, dbLocalResp.navigateTo);
    assertEquals(Collections.singletonList("reset-btn"), dbLocalResp.helpStepIds);
  }

  @Test
  public void testGroupAPagesSupportProposedChangesAndCreateNewRules() throws Exception {
    AssistantService hybridCar =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Configured the 1/32 GT slotcar.\",\"proposedChanges\":["
                        + "{\"path\":\"name\",\"value\":\"Porsche 911 GT3\",\"reason\":\"Set car name\"},"
                        + "{\"path\":\"scale\",\"value\":\"1/32\",\"reason\":\"Set scale\"},"
                        + "{\"path\":\"modified\",\"value\":false,\"reason\":\"Stock setup\"},"
                        + "{\"path\":\"unknown_field\",\"value\":123,\"reason\":\"Invalid\"}"
                        + "],\"helpStepIds\":[]}"));

    AssistantAskRequest carReq = new AssistantAskRequest();
    carReq.page = "car-editor";
    carReq.locale = "en";
    carReq.appVersion = "1.2.0";
    carReq.question = "Create a new car named \"Porsche 911 GT3\" in 1/32 scale";
    AllowedFieldSpec nameSpec = new AllowedFieldSpec();
    nameSpec.path = "name";
    nameSpec.type = "string";
    AllowedFieldSpec scaleSpec = new AllowedFieldSpec();
    scaleSpec.path = "scale";
    scaleSpec.type = "string";
    scaleSpec.enumValues = Arrays.asList("", "1/24", "1/32", "1/43", "1/64", "other");
    AllowedFieldSpec modifiedSpec = new AllowedFieldSpec();
    modifiedSpec.path = "modified";
    modifiedSpec.type = "boolean";
    carReq.allowedFields = Arrays.asList(nameSpec, scaleSpec, modifiedSpec);

    AssistantAskResponse carResp = hybridCar.ask(carReq);
    assertTrue(carResp.createNew);
    assertEquals(3, carResp.proposedChanges.size());
    assertEquals("Porsche 911 GT3", carResp.proposedChanges.get(0).value);

    // UI Editor is a singleton settings page: never sets createNew even if asked to "create a new"
    AssistantService hybridUi =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Adjusted master volume to 80%.\",\"proposedChanges\":["
                        + "{\"path\":\"masterVolume\",\"value\":80,\"reason\":\"Lower volume\"}"
                        + "],\"helpStepIds\":[]}"));

    AssistantAskRequest uiReq = new AssistantAskRequest();
    uiReq.page = "ui-editor";
    uiReq.locale = "en";
    uiReq.appVersion = "1.2.0";
    uiReq.question = "Create a new audio volume setting of 80";
    AllowedFieldSpec volSpec = new AllowedFieldSpec();
    volSpec.path = "masterVolume";
    volSpec.type = "number";
    volSpec.min = 0.0;
    volSpec.max = 100.0;
    uiReq.allowedFields = Collections.singletonList(volSpec);

    AssistantAskResponse uiResp = hybridUi.ask(uiReq);
    assertFalse(uiResp.createNew);
    assertEquals(1, uiResp.proposedChanges.size());
    assertEquals(80, ((Number) uiResp.proposedChanges.get(0).value).intValue());
  }

  @Test
  public void testGroupBPagesResolveSpecificUiTargets() throws Exception {
    AssistantService hybrid =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Click the Ignore Reset pill or filter the Race Ledger tab.\",\"proposedChanges\":[],\"helpStepIds\":[\"elo-ignore-reset-pill\"]}"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "elo-explorer";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "How do I ignore an ELO reset?";
    req.uiTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "elo-ignore-reset-pill",
                "elo-scope-bar",
                "Ignore ELO Reset Banner",
                "ignore reset elo ratings full history"),
            buildInterfaceMainConfig(
                "tab-leaderboard", "elo-tabs-bar", "Leaderboard Tab", "leaderboard"));

    AssistantAskResponse resp = hybrid.ask(req);
    assertEquals(Collections.singletonList("elo-ignore-reset-pill"), resp.helpStepIds);
  }

  @Test
  public void testSupportedTrackInterfacesExcludesOperatingSystems() {
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "track-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "What track interfaces does RC2 support?";
    req.uiTargets =
        Arrays.asList(
            buildInterfaceParent(
                "interface-list-section",
                "Interfaces",
                "track interfaces arduino ds phidget trackmate hardware"),
            buildInterfaceMainConfig(
                "add-interface-btn",
                "interface-list-section",
                "Add Arduino Interface",
                "arduino interface"));

    AssistantAskResponse resp = local.ask(req);
    assertTrue(resp.answer.contains("Arduino"));
    assertTrue(resp.answer.contains("Trackmate"));
    assertTrue(resp.answer.contains("Phidget"));
    assertTrue(resp.answer.contains("DS"));
    assertFalse(
        "Supported track interfaces answer must not list Windows PCs",
        resp.answer.contains("Windows PCs"));
    assertTrue(resp.helpStepIds.contains("interface-list-section"));
  }

  @Test
  public void testWhatIsAnAssetSetExplainsParameterizationAndExamples() {
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    List<UiTargetSpec> assetTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "btn-new-image-set",
                "asset-creation-actions",
                "New Image Set",
                "create new image set fuel gauge animation"),
            buildInterfaceMainConfig(
                "btn-new-audio-set",
                "asset-creation-actions",
                "New Audio Set",
                "create new audio set fuel callouts sounds"),
            buildInterfaceMainConfig(
                "btn-new-custom-rotation",
                "asset-creation-actions",
                "New Custom Rotation",
                "create new custom rotation schedule"),
            buildInterfaceMainConfig(
                "asset-new-set-zone",
                "asset-creation-actions",
                "Asset Sets",
                "asset set asset sets new set create image set audio set custom rotation set"),
            buildInterfaceParent(
                "asset-creation-actions",
                "Upload or Create Assets",
                "upload new image audio set custom rotation"),
            buildInterfaceMainConfig(
                "asset-filter-tabs",
                "asset-library-panel",
                "Filter by Asset Type",
                "filter tabs images sounds audio sets rotations"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "asset-manager";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "What is an asset set?";
    req.uiTargets = assetTargets;

    AssistantAskResponse resp = local.ask(req);
    assertEquals("LOCAL", resp.modeUsed);
    assertTrue(
        "Asset set answer should explain parameterized entries",
        resp.answer.toLowerCase().contains("parameterized"));
    assertTrue(
        "Asset set answer should explain acting as one single resource",
        resp.answer.toLowerCase().contains("single"));
    assertTrue(
        "Asset set answer should include race timer / countdown examples",
        resp.answer.contains("Default Countdown") || resp.answer.contains("Default Seconds Left"));
    assertTrue(
        "Asset set answer should include fuel set examples",
        resp.answer.contains("Default Fuel Gauge") || resp.answer.contains("Default Fuel Level"));
    assertEquals(Collections.singletonList("asset-new-set-zone"), resp.helpStepIds);

    AssistantService hybridWithBroadSteps =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"An asset set bundles related parameterized sounds or images into one resource.\",\"proposedChanges\":[],\"helpStepIds\":[\"asset-filter-tabs\",\"asset-creation-actions\"]}"));
    AssistantAskResponse hybridResp = hybridWithBroadSteps.ask(req);
    assertEquals("HYBRID", hybridResp.modeUsed);
    assertEquals(Collections.singletonList("asset-new-set-zone"), hybridResp.helpStepIds);
  }

  @Test
  public void testWhatIsAPresetSoundIncludesCustomAssetManagerSounds() {
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "driver-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "What is a preset sound?";

    AssistantAskResponse resp = local.ask(req);
    assertEquals("LOCAL", resp.modeUsed);
    assertTrue(
        "Preset sound answer should mention Asset Manager", resp.answer.contains("Asset Manager"));
    assertTrue(
        "Preset sound answer should mention custom uploaded sounds",
        resp.answer.toLowerCase().contains("custom"));
    assertFalse(
        "Preset sound answer must not claim only built-in system sound",
        resp.answer.toLowerCase().contains("built-in system sound"));
  }

  @Test
  public void testWhatIsAnImageSetPointsOnlyToNewImageSetButton() {
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    List<UiTargetSpec> assetTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "asset-upload-zone",
                "asset-creation-actions",
                "Upload Images or Sounds",
                "upload drag drop file image png wav mp3"),
            buildInterfaceMainConfig(
                "btn-new-image-set",
                "asset-creation-actions",
                "New Image Set",
                "create new image set fuel gauge animation"),
            buildInterfaceMainConfig(
                "btn-new-audio-set",
                "asset-creation-actions",
                "New Audio Set",
                "create new audio set fuel callouts sounds"),
            buildInterfaceMainConfig(
                "btn-new-custom-rotation",
                "asset-creation-actions",
                "New Custom Rotation",
                "create new custom rotation schedule"),
            buildInterfaceMainConfig(
                "asset-new-set-zone",
                "asset-creation-actions",
                "Asset Sets",
                "asset set asset sets new set create image set audio set custom rotation set"),
            buildInterfaceParent(
                "asset-creation-actions",
                "Upload or Create Assets",
                "upload new image audio set custom rotation"),
            buildInterfaceMainConfig(
                "asset-filter-tabs",
                "asset-library-panel",
                "Filter by Asset Type",
                "filter tabs images sounds audio sets rotations"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "asset-manager";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "What is an image set?";
    req.uiTargets = assetTargets;

    AssistantAskResponse localResp = local.ask(req);
    assertEquals(Collections.singletonList("btn-new-image-set"), localResp.helpStepIds);

    AssistantService hybridPadded =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"An Image Set groups multiple images parameterized by percentage such as a fuel gauge.\",\"proposedChanges\":[],\"helpStepIds\":[\"btn-new-image-set\",\"asset-filter-tabs\",\"asset-creation-actions\"]}"));
    AssistantAskResponse hybridResp = hybridPadded.ask(req);
    assertEquals(Collections.singletonList("btn-new-image-set"), hybridResp.helpStepIds);
  }

  @Test
  public void testWhatIsADriftLapPointsToDriftTimeNotMinLapTime() {
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    List<UiTargetSpec> raceTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "min-lap-time-input", "general-section", "Minimum Lap Time", "Lap filters"),
            buildInterfaceMainConfig(
                "drift-time-input",
                "general-section",
                "Drift Time",
                "Lap filters, drift lap, drift laps, coasting"),
            buildInterfaceMainConfig(
                "adjust-drift-laps-input",
                "general-section",
                "Exclude Laps With Drift from Records",
                "Laps with drift can't set records, drift lap records, exclude drift laps"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "What is a drift lap?";
    req.uiTargets = raceTargets;

    AssistantAskResponse localResp = local.ask(req);
    assertEquals(Collections.singletonList("drift-time-input"), localResp.helpStepIds);

    AssistantService hybridWrongTarget =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"A drift lap is completed while coasting after track power turns off within the Drift Time window.\",\"proposedChanges\":[],\"helpStepIds\":[\"min-lap-time-input\"]}"));
    AssistantAskResponse hybridResp = hybridWrongTarget.ask(req);
    assertEquals(Collections.singletonList("drift-time-input"), hybridResp.helpStepIds);
  }

  @Test
  public void testWhatAreWarmupAndCooldownTimesExplainsContinuousPowerAndTwoSteps() {
    AssistantService local =
        new AssistantService(
            kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));

    List<UiTargetSpec> warmupTargets =
        Arrays.asList(
            buildInterfaceMainConfig(
                "heat-times-through-input", "heats-section", "Heat Times Through", "Heat rotation"),
            buildInterfaceMainConfig(
                "auto-start-warmup-time-input",
                "heats-section",
                "Auto-Start Warmup Time (seconds)",
                "Auto-advance / Auto-start, warmup time, warmup times, auto start warmup"),
            buildInterfaceMainConfig(
                "auto-advance-warmup-time-input",
                "heats-section",
                "Auto-Advance Cooldown Time (seconds)",
                "Auto-advance / Auto-start, cooldown time, cooldown times, auto advance cooldown"),
            buildInterfaceMainConfig(
                "allow-warmup-lap-counting-input",
                "heats-section",
                "Count Warmup/Cooldown Laps",
                "Auto-advance / Auto-start"));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "race-editor";
    req.locale = "en";
    req.appVersion = "1.2.0";
    req.question = "What are the warmup and cooldown times?";
    req.uiTargets = warmupTargets;

    AssistantAskResponse localResp = local.ask(req);
    assertTrue(
        "Should explain track power remains ON",
        localResp.answer.toLowerCase().contains("track power"));
    assertTrue(
        "Should explain continuous period / end of Auto-Advance & beginning of Auto-Start",
        localResp.answer.toLowerCase().contains("end of auto-advance")
            && localResp.answer.toLowerCase().contains("beginning of auto-start"));
    assertTrue(
        "Should explain practice doesn't affect heat score",
        localResp.answer.toLowerCase().contains("heat score"));
    assertEquals(2, localResp.helpStepIds.size());
    assertTrue(localResp.helpStepIds.contains("auto-start-warmup-time-input"));
    assertTrue(localResp.helpStepIds.contains("auto-advance-warmup-time-input"));
    assertFalse(localResp.helpStepIds.contains("heat-times-through-input"));

    AssistantService hybridWithHeatTimesThrough =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, b) ->
                new HttpResult(
                    200,
                    "{\"answer\":\"Track power stays on from the end of Auto-Advance Cooldown through the beginning of Auto-Start Warmup so drivers can practice without affecting their heat score.\",\"proposedChanges\":[],\"helpStepIds\":[\"heat-times-through-input\",\"auto-advance-warmup-time-input\",\"auto-start-warmup-time-input\"]}"));
    AssistantAskResponse hybridResp = hybridWithHeatTimesThrough.ask(req);
    assertEquals(2, hybridResp.helpStepIds.size());
    assertTrue(hybridResp.helpStepIds.contains("auto-start-warmup-time-input"));
    assertTrue(hybridResp.helpStepIds.contains("auto-advance-warmup-time-input"));
    assertFalse(hybridResp.helpStepIds.contains("heat-times-through-input"));
  }

  private UiTargetSpec buildInterfaceParent(String id, String label, String keywords) {
    UiTargetSpec t = uiTarget(id, id, label, null);
    t.keywords = keywords;
    return t;
  }

  private UiTargetSpec buildInterfaceMainConfig(
      String id, String sectionId, String label, String keywords) {
    UiTargetSpec t = uiTarget(id, sectionId, label, null);
    t.keywords = keywords;
    return t;
  }

  // --- Page map and routing (practice session asked from the Driver Editor) ---

  private AssistantService serviceReplying(String workerJson, List<String> sentBodies)
      throws Exception {
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              if (sentBodies != null) {
                sentBodies.add(body);
              }
              return new HttpResult(200, workerJson);
            });
    service.setPageMap(AssistantPageMapTest.testMap());
    return service;
  }

  @Test
  public void testPracticeSessionFromDriverEditorDoesNotRenameTheDriver() throws Exception {
    // The real reply that renamed driver "BJORN" to "Practice Session".
    String workerJson =
        "{\"answer\":\"To set up a practice session, create a new race in the Race Editor.\","
            + "\"proposedChanges\":[{\"path\":\"name\",\"value\":\"Practice Session\","
            + "\"reason\":\"Set race name to practice session\"}],\"helpStepIds\":[\"driver-name\"]}";
    AssistantService service = serviceReplying(workerJson, null);

    AssistantAskRequest req = new AssistantAskRequest();
    req.question =
        "Hey, I made two drivers for myself, James and bjorn and would like to setup a practice"
            + " session for myself";
    req.page = "driver-editor";
    req.locale = "en";
    req.allowedFields = Arrays.asList(spec("name", "string"), spec("nickname", "string"));
    Map<String, Object> state = new HashMap<>();
    state.put("name", "BJORN");
    req.editorState = state;

    AssistantAskResponse resp = service.ask(req);
    assertTrue(resp.proposedChanges.isEmpty());
    assertFalse(resp.createNew);
    assertEquals("/race-editor", resp.navigateTo);
    assertTrue(resp.helpStepIds.isEmpty());
    assertTrue(resp.answer.startsWith("A practice session is a race with Practice turned on."));
    assertTrue(resp.answer.contains("Open the Race Editor"));
    assertTrue(
        "keeps the model's own Race Editor advice", resp.answer.contains("create a new race"));
  }

  @Test
  public void testRedirectInOtherLanguagesKeepsTheModelAnswer() throws Exception {
    String workerJson =
        "{\"answer\":\"Open de Race Editor en zet Practice aan.\",\"proposedChanges\":["
            + "{\"path\":\"name\",\"value\":\"Oefensessie\",\"reason\":\"r\"}]}";
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Set up a practice session for me";
    req.page = "driver-editor";
    req.locale = "nl";
    req.allowedFields = Collections.singletonList(spec("name", "string"));

    AssistantAskResponse resp = serviceReplying(workerJson, null).ask(req);
    assertTrue(resp.proposedChanges.isEmpty());
    assertEquals("/race-editor", resp.navigateTo);
    assertEquals("Open de Race Editor en zet Practice aan.", resp.answer);
  }

  @Test
  public void testRenamingTheCurrentDriverStillWorks() throws Exception {
    String workerJson =
        "{\"answer\":\"Renamed.\",\"proposedChanges\":["
            + "{\"path\":\"name\",\"value\":\"Speedy\",\"reason\":\"rename\"}]}";
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Rename this driver to Speedy for the practice session";
    req.page = "driver-editor";
    req.locale = "en";
    req.allowedFields = Collections.singletonList(spec("name", "string"));

    AssistantAskResponse resp = serviceReplying(workerJson, null).ask(req);
    assertNull(resp.navigateTo);
    assertEquals(1, resp.proposedChanges.size());
    assertEquals("Speedy", resp.proposedChanges.get(0).value);
  }

  @Test
  public void testDescriptionIsNotUsedAsAName() throws Exception {
    String workerJson =
        "{\"answer\":\"Practice turned on.\",\"proposedChanges\":["
            + "{\"path\":\"name\",\"value\":\"Practice Session\",\"reason\":\"r\"},"
            + "{\"path\":\"practice\",\"value\":true,\"reason\":\"practice\"}]}";
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Set up a practice session";
    req.page = "race-editor";
    req.locale = "en";
    req.allowedFields = Arrays.asList(spec("name", "string"), spec("practice", "boolean"));

    AssistantAskResponse resp = serviceReplying(workerJson, null).ask(req);
    assertEquals(1, resp.proposedChanges.size());
    assertEquals("practice", resp.proposedChanges.get(0).path);
  }

  @Test
  public void testExplicitNameIsStillSet() throws Exception {
    String workerJson =
        "{\"answer\":\"Done.\",\"proposedChanges\":["
            + "{\"path\":\"name\",\"value\":\"Foo\",\"reason\":\"r\"}]}";
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Create a practice race named Foo";
    req.page = "race-editor";
    req.locale = "en";
    req.allowedFields = Arrays.asList(spec("name", "string"), spec("practice", "boolean"));

    AssistantAskResponse resp = serviceReplying(workerJson, null).ask(req);
    assertTrue(
        resp.proposedChanges.stream()
            .anyMatch(c -> "name".equals(c.path) && "Foo".equals(c.value)));
  }

  @Test
  public void testPageMapIsSentFirstAndPromptStaysWithinEightSnippets() throws Exception {
    List<String> bodies = new java.util.ArrayList<>();
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Configure a 3 minute timed round robin practice race with fuel";
    req.page = "race-editor";
    req.locale = "en";
    req.allowedFields = Collections.singletonList(spec("practice", "boolean"));
    serviceReplying("{\"answer\":\"ok\",\"proposedChanges\":[]}", bodies).ask(req);

    assertEquals(1, bodies.size());
    com.fasterxml.jackson.databind.JsonNode sent =
        new com.fasterxml.jackson.databind.ObjectMapper().readTree(bodies.get(0));
    com.fasterxml.jackson.databind.JsonNode snippets = sent.path("snippets");
    assertTrue(snippets.size() <= 8);
    assertEquals(AssistantPageMap.SNIPPET_TITLE, snippets.get(0).path("title").asText());
  }

  @Test
  public void testPlainQuestionOnAnotherTopicIsNotRedirected() throws Exception {
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "What is a practice session?";
    req.page = "driver-editor";
    req.locale = "en";
    req.allowedFields = Collections.singletonList(spec("name", "string"));
    AssistantAskResponse resp =
        serviceReplying("{\"answer\":\"A race with Practice on.\",\"proposedChanges\":[]}", null)
            .ask(req);
    assertEquals("A race with Practice on.", resp.answer);
    assertTrue(resp.proposedChanges.isEmpty());
  }

  @Test
  public void testOllamaQuestionDoesNotHighlightMenuBarAndPrefersAssistantSettings()
      throws Exception {
    UiTargetSpec setupMenuBar =
        uiTarget("setup-menu-bar", "setup-menu-bar", "Setup Menu Bar", null);
    setupMenuBar.keywords = "menu bar file manage options help editors";

    UiTargetSpec assistantSettingsBtn =
        uiTarget("assistant-settings-btn", "assistant-drawer", "Assistant Settings", null);
    assistantSettingsBtn.keywords =
        "assistant settings ollama gemini groq ai provider model api key quota";

    AssistantAskRequest reqWithoutSettingsBtn = new AssistantAskRequest();
    reqWithoutSettingsBtn.question = "How do I setup a local Ollama server?";
    reqWithoutSettingsBtn.page = "raceday-setup";
    reqWithoutSettingsBtn.locale = "en";
    reqWithoutSettingsBtn.uiTargets = Collections.singletonList(setupMenuBar);

    AssistantAskResponse respWithoutSettingsBtn =
        serviceReplying(
                "{\"answer\":\"Install Ollama and pull a model, then select Ollama in Assistant Settings.\",\"proposedChanges\":[],\"helpStepIds\":[\"setup-menu-bar\"]}",
                null)
            .ask(reqWithoutSettingsBtn);
    assertTrue(
        "Assistant config question must not fall back to unrelated setup-menu-bar",
        respWithoutSettingsBtn.helpStepIds.isEmpty());

    AssistantAskRequest reqWithSettingsBtn = new AssistantAskRequest();
    reqWithSettingsBtn.question = "How do I setup a local Ollama server?";
    reqWithSettingsBtn.page = "raceday-setup";
    reqWithSettingsBtn.locale = "en";
    reqWithSettingsBtn.uiTargets = Arrays.asList(setupMenuBar, assistantSettingsBtn);

    AssistantAskResponse respWithSettingsBtn =
        serviceReplying(
                "{\"answer\":\"Install Ollama and pull a model, then select Ollama in Assistant Settings.\",\"proposedChanges\":[],\"helpStepIds\":[\"setup-menu-bar\"]}",
                null)
            .ask(reqWithSettingsBtn);
    assertEquals(
        Collections.singletonList("assistant-settings-btn"), respWithSettingsBtn.helpStepIds);
  }

  @Test
  public void testQuestionsAreNotChangeRequests() {
    assertFalse(
        AssistantService.isChangeRequest(
            "What's the difference between a custom rotation set and a custom rotation?"));
    assertFalse(AssistantService.isChangeRequest("What is an audio set?"));
    assertFalse(AssistantService.isChangeRequest("Is drift time in seconds?"));
    assertFalse(AssistantService.isChangeRequest("Which interfaces can I set up"));
    assertFalse(AssistantService.isChangeRequest("I have a question about image sets"));
    assertFalse(AssistantService.isChangeRequest(null));
  }

  @Test
  public void testRequestsAreChangeRequests() {
    assertTrue(AssistantService.isChangeRequest("Set up a practice race"));
    assertTrue(AssistantService.isChangeRequest("Can you set up a practice race?"));
    assertTrue(AssistantService.isChangeRequest("I'd like to set up a practice session"));
    assertTrue(AssistantService.isChangeRequest("Please create a new race named Club"));
    assertTrue(AssistantService.isChangeRequest("add a custom rotation set"));
  }

  @Test
  public void testDefinitionQuestionFromAnotherPageIsNotRedirected() {
    AssistantPageMap.Route route =
        new AssistantPageMap.Route("asset-manager", "Rotations live in the Asset Manager.", true);
    assertFalse(
        AssistantService.shouldRedirect(
            route,
            "What's the difference between a custom rotation set and a custom rotation?",
            Collections.emptyList()));
    assertTrue(
        AssistantService.shouldRedirect(
            route, "Create a custom rotation set", Collections.emptyList()));
  }

  @Test
  public void testHybridUsesCachedQueryEmbedOnlyWhenVectorIndexExistsAndNeverForByoProviders()
      throws Exception {
    Path cacheDir = tempFolder.newFolder("kb_hybrid_vec").toPath();
    ObjectMapper mapper = new ObjectMapper();

    KnowledgeVectorBundle vecBundle = new KnowledgeVectorBundle();
    vecBundle.locale = "en";
    vecBundle.model = "@cf/baai/bge-m3";
    vecBundle.dimensions = 4;
    vecBundle.generatedAt = "2099-01-01T00:00:00Z";
    vecBundle.vectors.put(
        "chunk:1", Base64.getEncoder().encodeToString(new byte[] {120, 40, 0, 0}));
    Files.write(
        cacheDir.resolve("kb-vectors-en.json"),
        mapper.writeValueAsString(vecBundle).getBytes(StandardCharsets.UTF_8));

    KnowledgeBaseService kbWithVec = new KnowledgeBaseService(cacheDir);
    assertTrue(kbWithVec.hasVectorIndex("en"));

    List<String> calledUrls = new ArrayList<>();
    Path settingsPath = tempFolder.getRoot().toPath().resolve("assistant_vec_cfg.json");
    ServerConfigService cfgService = new ServerConfigService();

    AssistantService service =
        new AssistantService(
            kbWithVec,
            cfgService,
            settingsPath,
            (url, headers, body) -> {
              calledUrls.add(url);
              if (url.endsWith("/api/assistant/embed")) {
                return new HttpResult(200, "{\"vector\":[0.95,0.3,0.0,0.0]}");
              }
              if (url.contains("generativelanguage.googleapis.com")) {
                return new HttpResult(
                    200,
                    "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"answer\\\":\\\"Gemini ok\\\",\\\"proposedChanges\\\":[]}\"}]}}]}");
              }
              return new HttpResult(
                  200, "{\"answer\":\"Hybrid ok\",\"proposedChanges\":[],\"helpStepIds\":[]}");
            });

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "practice session semantic check";
    req.page = "race-editor";
    req.locale = "en";

    AssistantAskResponse first = service.ask(req);
    assertEquals("Hybrid ok", first.answer);
    assertEquals(2, calledUrls.size());
    assertTrue(calledUrls.get(0).endsWith("/api/assistant/embed"));
    assertTrue(calledUrls.get(1).endsWith("/api/assistant/ask"));

    // Second identical question hits LRU queryVectorCache -> no repeat /embed call
    AssistantAskResponse second = service.ask(req);
    assertEquals("Hybrid ok", second.answer);
    assertEquals(3, calledUrls.size());
    assertTrue(calledUrls.get(2).endsWith("/api/assistant/ask"));

    // Switching to BYO Gemini uses 0 Cloudflare embed calls
    AssistantSettings geminiCfg = new AssistantSettings();
    geminiCfg.providerMode = "GEMINI";
    geminiCfg.apiKey = "test-gemini-key";
    service.updateSettings(geminiCfg);

    AssistantAskRequest geminiReq = new AssistantAskRequest();
    geminiReq.question = "another question without touching cloudflare";
    geminiReq.page = "race-editor";
    geminiReq.locale = "en";
    AssistantAskResponse geminiResp = service.ask(geminiReq);
    assertEquals("Gemini ok", geminiResp.answer);
    assertEquals(4, calledUrls.size());
    assertTrue(calledUrls.get(3).contains("generativelanguage.googleapis.com"));
  }

  @Test
  public void testLocalizedCreateNewPracticeAndUnicodeUiTargetMatchingWorkAcrossLanguages()
      throws Exception {
    // 1. Non-English model createNew + localized naming + practice mode are preserved
    String workerDeJson =
        "{\"answer\":\"Neues Rennen erstellt.\",\"createNew\":true,\"proposedChanges\":["
            + "{\"path\":\"name\",\"value\":\"Winterpokal\",\"reason\":\"Name\"},"
            + "{\"path\":\"practice\",\"value\":true,\"reason\":\"Übung\"},"
            + "{\"path\":\"heat_scoring.finish_value\",\"value\":20,\"reason\":\"20 Runden\"}]}";
    AssistantAskRequest deReq = new AssistantAskRequest();
    deReq.question = "Erstelle ein neues Übungsrennen namens 'Winterpokal' mit 20 Runden";
    deReq.page = "race-editor";
    deReq.locale = "de";
    deReq.allowedFields =
        Arrays.asList(
            spec("name", "string"),
            spec("practice", "boolean"),
            spec("heat_scoring.finish_value", "number"));

    AssistantAskResponse deResp = serviceReplying(workerDeJson, null).ask(deReq);
    assertTrue("Expected model createNew=true in German to persist", deResp.createNew);
    assertTrue(
        deResp.proposedChanges.stream()
            .anyMatch(c -> "name".equals(c.path) && "Winterpokal".equals(c.value)));
    assertTrue(
        deResp.proposedChanges.stream()
            .anyMatch(c -> "practice".equals(c.path) && Boolean.TRUE.equals(c.value)));

    // 2. Unicode UI target matching, localized overview tour, lock/bug intents work outside English
    UiTargetSpec minLapDe = uiTarget("min-lap-time-input", "general-section", "Mindestlänge", null);
    minLapDe.keywords = "für Anfänger Rundenzeit";
    AssistantAskRequest uiReq = new AssistantAskRequest();
    uiReq.question = "Wie funktioniert Mindestlänge für Anfänger?";
    uiReq.page = "race-editor";
    uiReq.locale = "de";
    uiReq.uiTargets = Collections.singletonList(minLapDe);

    AssistantAskResponse uiResp =
        serviceReplying("{\"answer\":\"Filtert kurze Runden.\",\"proposedChanges\":[]}", null)
            .ask(uiReq);
    assertFalse(uiResp.fullTour);
    assertEquals(Collections.singletonList("min-lap-time-input"), uiResp.helpStepIds);

    assertTrue(
        AssistantUiTargetMatcher.isPageOverviewQuestion(
            "race-editor", "Comment fonctionne cette page ?"));
    assertTrue(AssistantUiTargetMatcher.isBugReportIntent("Wie melde ich einen Fehler?"));
    assertTrue(AssistantUiTargetMatcher.isEditUnlockIntent("Warum ist das schreibgeschützt?", ""));
  }

  @Test
  public void testWhereEloRankingsOnRacedayNavigatesToEloExplorer() throws Exception {
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Where do I configure driver ELO rankings?";
    req.page = "raceday-setup";
    req.locale = "en";

    AssistantAskResponse inferredResp =
        serviceReplying("{\"answer\":\"Use the ELO Explorer.\",\"proposedChanges\":[]}", null)
            .ask(req);
    assertEquals("/elo-explorer", inferredResp.navigateTo);

    AssistantAskResponse modelResp =
        serviceReplying(
                "{\"answer\":\"Open ELO Explorer.\",\"navigateTo\":\"/elo-explorer\",\"proposedChanges\":[]}",
                null)
            .ask(req);
    assertEquals("/elo-explorer", modelResp.navigateTo);
  }

  @Test
  public void testSanitizeNavigateToNormalizesMissingLeadingSlash() throws Exception {
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "How do I configure my track?";
    req.page = "race-editor";
    req.locale = "en";

    AssistantAskResponse resp =
        serviceReplying(
                "{\"answer\":\"Open Track Editor via Manage > Tracks.\",\"navigateTo\":\"track-editor\",\"proposedChanges\":[]}",
                null)
            .ask(req);
    assertEquals("/track-editor", resp.navigateTo);

    assertNull(
        AssistantService.sanitizeNavigateTo(
            "/",
            "race-editor",
            new ArrayList<>(),
            new ArrayList<>(),
            new ArrayList<>(),
            req.question));
  }
}
