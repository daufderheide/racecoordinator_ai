package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.AllowedFieldSpec;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.AssistantSettingsView;
import com.antigravity.models.AssistantDtos.AssistantStatusResponse;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.models.AssistantDtos.UiTargetSpec;
import com.antigravity.service.AssistantService.HttpResult;
import java.io.IOException;
import java.nio.file.Path;
import java.util.Arrays;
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
  public void testProposedChangesBlockedOutsideRaceAndTrackEditors() {
    String workerJson =
        "{\"answer\":\"Answer\",\"proposedChanges\":[{\"path\":\"name\",\"value\":\"X\",\"reason\":\"r\"}]}";
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> new HttpResult(200, workerJson));

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "Change driver name";
    req.page = "driver-editor";
    req.allowedFields = Collections.singletonList(spec("name", "string"));

    AssistantAskResponse resp = service.ask(req);
    assertTrue(resp.proposedChanges.isEmpty());
  }

  @Test
  public void testGeminiByokSettingsMasksApiKeyAndCallsGeminiEndpoint() {
    AssistantService service =
        new AssistantService(
            kbService,
            configService,
            settingsPath,
            (url, h, body) -> {
              assertTrue(url.contains("generativelanguage.googleapis.com"));
              assertTrue(url.contains("key=my-secret-key"));
              return new HttpResult(
                  200,
                  "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"answer\\\":\\\"Gemini says hi\\\",\\\"proposedChanges\\\":[]}\"}]}}]}");
            });

    AssistantSettings settings = new AssistantSettings();
    settings.providerMode = "GEMINI";
    settings.apiKey = "my-secret-key";
    AssistantSettingsView view = service.updateSettings(settings);
    assertEquals("GEMINI", view.providerMode);
    assertTrue(view.hasApiKey);

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "How does drift time work?";
    req.page = "race-editor";
    AssistantAskResponse resp = service.ask(req);
    assertEquals("GEMINI", resp.modeUsed);
    assertEquals("Gemini says hi", resp.answer);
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

    System.clearProperty("rcai.assistantDevToken");
    AssistantAskRequest req = new AssistantAskRequest();
    req.question = "How does drift time work?";
    req.page = "race-editor";
    service.ask(req);
    assertFalse(capturedHeaders.containsKey("X-RCAI-Dev-Token"));

    System.setProperty("rcai.assistantDevToken", "test-secret-token");
    try {
      service.ask(req);
      assertEquals("test-secret-token", capturedHeaders.get("X-RCAI-Dev-Token"));
    } finally {
      System.clearProperty("rcai.assistantDevToken");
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
  public void testHybridModeEnforcesExplicitNameAndSynthesizesMissingRemoteChanges()
      throws Exception {
    List<String> modelReplies =
        Arrays.asList(
            "{\"answer\":\"Prepared race.\",\"proposedChanges\":["
                + "{\"path\":\"name\",\"value\":\"Generic Group Race\",\"reason\":\"LLM guess\"},"
                + "{\"path\":\"heat_scoring.finish_value\",\"value\":20,\"reason\":\"20 laps\"}"
                + "],\"helpStepIds\":[],\"navigateTo\":null}",
            "{\"answer\":\"Configuring race.\",\"proposedChanges\":[],"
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

    // 1. Overwrites non-placeholder LLM-guessed name with explicit quoted name
    AssistantAskResponse overwritten = service.ask(req);
    Map<String, Object> firstByPath = new HashMap<>();
    for (ProposedChange c : overwritten.proposedChanges) {
      firstByPath.put(c.path, c.value);
    }
    assertEquals("Assistant", firstByPath.get("name"));
    assertEquals(Boolean.TRUE, firstByPath.get("group_options.enabled"));
    assertEquals(Integer.valueOf(3), firstByPath.get("group_options.max_groups"));
    assertEquals(Boolean.TRUE, firstByPath.get("group_options.allow_empty_lanes"));
    assertEquals(Integer.valueOf(1), firstByPath.get("group_options.min_advancing"));

    // 2. Synthesizes requirements when HYBRID returns empty proposedChanges
    AssistantAskResponse synthesized = service.ask(req);
    assertTrue(synthesized.createNew);
    Map<String, Object> secondByPath = new HashMap<>();
    for (ProposedChange c : synthesized.proposedChanges) {
      secondByPath.put(c.path, c.value);
    }
    assertEquals("Assistant", secondByPath.get("name"));
    assertEquals(Boolean.TRUE, secondByPath.get("group_options.enabled"));
    assertEquals(Integer.valueOf(3), secondByPath.get("group_options.max_groups"));
    assertEquals("Lap", secondByPath.get("heat_scoring.finish_method"));
    assertEquals(Integer.valueOf(20), secondByPath.get("heat_scoring.finish_value"));
    assertEquals("AVERAGE_LAP", secondByPath.get("overall_scoring.ranking_method"));

    // 3. Supports alternate explicit name phrasings when LLM omits changes
    for (String prompt :
        Arrays.asList(
            "Create a new race, name it \"Assistant\", with 20 lap heats",
            "Create a new race with the name \"Assistant\" and 20 lap heats",
            "Create a new race named: Assistant with 20 lap heats")) {
      AssistantService local =
          new AssistantService(
              kbService, configService, settingsPath, (url, h, b) -> new HttpResult(500, "{}"));
      AssistantAskRequest r = new AssistantAskRequest();
      r.page = "race-editor";
      r.question = prompt;
      r.allowedFields = req.allowedFields;
      AssistantAskResponse resp = local.ask(r);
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
}
