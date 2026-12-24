package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.AllowedFieldSpec;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantSettings;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.models.AssistantDtos.UiTargetSpec;
import com.antigravity.service.KnowledgeBaseService.ScoredChunk;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class AssistantUiTargetMatcherTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();
  private final ObjectMapper mapper = new ObjectMapper();

  private static UiTargetSpec target(
      String id, String sectionId, String label, String path, String keywords) {
    UiTargetSpec t = new UiTargetSpec();
    t.id = id;
    t.sectionId = sectionId;
    t.label = label;
    t.path = path;
    t.keywords = keywords;
    return t;
  }

  private static AllowedFieldSpec field(String path, String type, String... enums) {
    AllowedFieldSpec f = new AllowedFieldSpec();
    f.path = path;
    f.type = type;
    if (enums.length > 0) {
      f.enumValues = Arrays.asList(enums);
    }
    return f;
  }

  @Test
  public void testToPromptUiTargetsFiltersBlanksAndCapsAtSixty() {
    assertTrue(AssistantUiTargetMatcher.toPromptUiTargets(null).isEmpty());

    List<UiTargetSpec> withInvalidPrefix = new ArrayList<>();
    withInvalidPrefix.add(null);
    withInvalidPrefix.add(target("   ", "sec", "Empty", null, null));
    for (int i = 0; i < 70; i++) {
      withInvalidPrefix.add(target("id-" + i, "sec-" + i, "Label " + i, "path." + i, "kw"));
    }

    // Caps input scan at 60 items so 2 invalid prefix items yield 58 entries
    List<Map<String, Object>> filtered =
        AssistantUiTargetMatcher.toPromptUiTargets(withInvalidPrefix);
    assertEquals(58, filtered.size());

    List<UiTargetSpec> seventyValid = new ArrayList<>();
    for (int i = 0; i < 70; i++) {
      seventyValid.add(target("id-" + i, "sec-" + i, "Label " + i, "path." + i, "kw"));
    }
    List<Map<String, Object>> promptTargets =
        AssistantUiTargetMatcher.toPromptUiTargets(seventyValid);
    assertEquals(60, promptTargets.size());
    assertEquals("id-0", promptTargets.get(0).get("id"));
    assertEquals("sec-0", promptTargets.get(0).get("sectionId"));
    assertEquals("Label 0", promptTargets.get(0).get("label"));
    assertEquals("path.0", promptTargets.get(0).get("path"));
  }

  @Test
  public void testIntentDetectorsForTrackAssistantOverviewBugAndEditUnlock() {
    assertTrue(
        AssistantUiTargetMatcher.isCrossPageTrackQuestion(
            "race-editor", "How do I wire arduino pins?"));
    assertFalse(
        AssistantUiTargetMatcher.isCrossPageTrackQuestion(
            "track-editor", "How do I wire arduino pins?"));
    assertFalse(
        AssistantUiTargetMatcher.isCrossPageTrackQuestion(
            "race-editor", "How do I select a track?"));

    assertTrue(
        AssistantUiTargetMatcher.isAssistantConfigQuestion(
            "How do I configure my Gemini API key?"));
    assertTrue(
        AssistantUiTargetMatcher.isAssistantConfigQuestion(
            "Wie ändere ich das Assistent-Kontingent?"));
    assertFalse(AssistantUiTargetMatcher.isAssistantConfigQuestion("How do I set fuel capacity?"));

    assertTrue(
        AssistantUiTargetMatcher.isPageOverviewQuestion("race-editor", "How does this page work?"));
    assertTrue(
        AssistantUiTargetMatcher.isPageOverviewQuestion(
            "car-editor", "Give me a tour of the slot car editor"));
    assertFalse(
        AssistantUiTargetMatcher.isPageOverviewQuestion(
            "race-editor", "How does analog fuel work?"));

    assertTrue(AssistantUiTargetMatcher.isBugReportIntent("I found a crash when saving"));
    assertFalse(AssistantUiTargetMatcher.isBugReportIntent("How do heats rotate?"));

    assertTrue(AssistantUiTargetMatcher.isEditUnlockIntent("Why is this read-only?", ""));
    assertTrue(AssistantUiTargetMatcher.isEditUnlockIntent("Cannot edit track", ""));
    assertTrue(AssistantUiTargetMatcher.isEditUnlockIntent("", "Click the pencil unlock button"));
    assertFalse(
        AssistantUiTargetMatcher.isEditUnlockIntent("Set finish laps", "Updated finish value"));
  }

  @Test
  public void testResolveHelpStepIdsRoutesByIntentAndFallback() {
    assertTrue(
        AssistantUiTargetMatcher.resolveHelpStepIds(null, new AssistantAskResponse()).isEmpty());
    assertTrue(
        AssistantUiTargetMatcher.resolveHelpStepIds(new AssistantAskRequest(), null).isEmpty());

    AssistantAskRequest directReq = new AssistantAskRequest();
    directReq.question = "Save failed";
    AssistantAskResponse directResp = new AssistantAskResponse();
    directResp.helpStepIds =
        Arrays.asList("#edit-track-btn", "#report-bug-btn", "#finish-value-input");
    assertEquals(
        Collections.singletonList("finish-value-input"),
        AssistantUiTargetMatcher.resolveHelpStepIds(directReq, directResp));

    AssistantAskRequest req = new AssistantAskRequest();
    req.page = "raceday-setup";
    req.question = "Configure Ollama model URL";
    req.uiTargets =
        Collections.singletonList(
            target(
                "assistant-settings-btn",
                "assistant-drawer",
                "Assistant Settings",
                null,
                "ollama"));
    assertEquals(
        Collections.singletonList("assistant-settings-btn"),
        AssistantUiTargetMatcher.resolveHelpStepIds(req, new AssistantAskResponse()));

    req.page = "race-editor";
    req.question = "How do I change Finish Value?";
    req.uiTargets =
        Arrays.asList(
            target("scoring-section", "scoring-section", "Scoring", null, null),
            target(
                "finish-value-input",
                "scoring-section",
                "Finish Value",
                "heat_scoring.finish_value",
                null));
    AssistantAskResponse propResp = new AssistantAskResponse();
    propResp.proposedChanges =
        Collections.singletonList(new ProposedChange("heat_scoring.finish_value", 25, "Set laps"));
    assertEquals(
        Collections.singletonList("finish-value-input"),
        AssistantUiTargetMatcher.resolveHelpStepIds(req, propResp));

    AssistantAskResponse textResp = new AssistantAskResponse();
    textResp.answer = "Adjust the Finish Value input.";
    assertEquals(
        Collections.singletonList("finish-value-input"),
        AssistantUiTargetMatcher.resolveHelpStepIds(req, textResp));
  }

  @Test
  public void testGoldenEvalCasesOfflineRetrievalAndTargetRouting() throws Exception {
    Path casesFile = locateEvalCasesFile();
    assertTrue("Missing assistant_kb/eval_cases.json", Files.exists(casesFile));

    List<JsonNode> cases =
        mapper.readValue(Files.readAllBytes(casesFile), new TypeReference<List<JsonNode>>() {});
    assertFalse(cases.isEmpty());

    KnowledgeBaseService kb = new KnowledgeBaseService(tempFolder.newFolder("kb").toPath());
    ServerConfigService configService = new ServerConfigService();
    Path settingsPath = tempFolder.getRoot().toPath().resolve("assistant_config.json");
    AssistantService service =
        new AssistantService(
            kb,
            configService,
            settingsPath,
            (url, h, body) -> new AssistantService.HttpResult(500, "{}"));
    AssistantSettings localOnly = new AssistantSettings();
    localOnly.providerMode = "LOCAL_ONLY";
    service.updateSettings(localOnly);

    for (JsonNode evalCase : cases) {
      verifyEvalCase(kb, service, evalCase);
    }
  }

  private void verifyEvalCase(
      KnowledgeBaseService kb, AssistantService service, JsonNode evalCase) {
    String id = evalCase.path("id").asText();
    String page = evalCase.path("page").asText();
    String locale = evalCase.path("locale").asText("en");
    String question = evalCase.path("question").asText();

    assertEvalKbChunks(kb, evalCase, id, page, locale, question);

    AssistantAskRequest req = new AssistantAskRequest();
    req.question = question;
    req.page = page;
    req.locale = locale;
    req.appVersion = "2.0.0";
    req.allowedFields = defaultAllowedFields(page);
    req.uiTargets = defaultTargets(page);

    AssistantAskResponse resp = service.ask(req);
    assertNotNull("[" + id + "] Null response", resp);

    for (JsonNode stepNode : evalCase.path("helpStepIdsInclude")) {
      String expectedStep = stepNode.asText();
      assertTrue(
          "[" + id + "] Missing helpStepId '" + expectedStep + "', got " + resp.helpStepIds,
          resp.helpStepIds.contains(expectedStep));
    }
    for (JsonNode stepNode : evalCase.path("helpStepIdsExclude")) {
      String excludedStep = stepNode.asText();
      assertFalse(
          "[" + id + "] Unexpected helpStepId '" + excludedStep + "', got " + resp.helpStepIds,
          resp.helpStepIds.contains(excludedStep));
    }
    if (evalCase.has("expectedFullTour")) {
      boolean expectedTour = evalCase.path("expectedFullTour").asBoolean();
      assertEquals("[" + id + "] Unexpected fullTour flag", expectedTour, resp.fullTour);
      if (expectedTour) {
        assertTrue(
            "[" + id + "] Overview tour should not emit helpStepIds", resp.helpStepIds.isEmpty());
      }
    }
    if (evalCase.has("expectedNavigateTo")) {
      String expectedNav =
          evalCase.get("expectedNavigateTo").isNull()
              ? null
              : evalCase.get("expectedNavigateTo").asText();
      assertEquals(
          "[" + id + "] Unexpected navigateTo in offline check", expectedNav, resp.navigateTo);
    }
  }

  private void assertEvalKbChunks(
      KnowledgeBaseService kb,
      JsonNode evalCase,
      String id,
      String page,
      String locale,
      String question) {
    if (evalCase.has("topKbChunksInclude")) {
      List<ScoredChunk> chunks = kb.search(question, page, locale, "2.0.0", 6);
      assertFalse("[" + id + "] Expected non-empty KB search hits", chunks.isEmpty());
      List<String> expectedSubstrings = new ArrayList<>();
      for (JsonNode s : evalCase.path("topKbChunksInclude")) {
        expectedSubstrings.add(s.asText().toLowerCase());
      }
      boolean foundMatch =
          chunks.stream()
              .anyMatch(
                  sc -> {
                    String hay =
                        ((sc.chunk.title != null ? sc.chunk.title : "")
                                + " "
                                + (sc.chunk.content != null ? sc.chunk.content : ""))
                            .toLowerCase();
                    return expectedSubstrings.stream().anyMatch(hay::contains);
                  });
      assertTrue(
          "[" + id + "] Top KB chunks missed expected keywords: " + expectedSubstrings, foundMatch);
    }

    if (evalCase.has("topKbChunkUrlsInclude")) {
      List<ScoredChunk> chunks = kb.search(question, page, locale, "2.0.0", 6);
      assertFalse("[" + id + "] Expected non-empty KB search hits", chunks.isEmpty());
      List<String> expectedUrls = new ArrayList<>();
      for (JsonNode u : evalCase.path("topKbChunkUrlsInclude")) {
        expectedUrls.add(u.asText().toLowerCase());
      }
      boolean foundUrl =
          chunks.stream()
              .anyMatch(
                  sc -> {
                    String url = sc.chunk != null && sc.chunk.url != null ? sc.chunk.url : "";
                    String lowerUrl = url.toLowerCase();
                    return expectedUrls.stream().anyMatch(lowerUrl::contains);
                  });
      assertTrue("[" + id + "] Top KB chunks missed expected URLs: " + expectedUrls, foundUrl);
    }
  }

  private static Path locateEvalCasesFile() {
    Path direct = Paths.get("assistant_kb", "eval_cases.json");
    if (Files.exists(direct)) {
      return direct;
    }
    return Paths.get("..", "assistant_kb", "eval_cases.json");
  }

  private List<UiTargetSpec> defaultTargets(String page) {
    List<UiTargetSpec> list = new ArrayList<>();
    list.add(
        target(
            "report-bug-btn",
            "toolbar-container",
            "Report a Bug",
            null,
            "report bug problem issue error crash broken defect glitch feedback github logs"));
    list.add(
        target(
            "edit-track-btn",
            "toolbar-container",
            "Edit",
            null,
            "edit read-only readonly locked unlock pencil toggle editing configuration disabled"));
    list.add(
        target(
            "help-center-btn",
            "toolbar-container",
            "Help Center",
            null,
            "help center documentation manual docs guide"));
    if ("race-editor".equals(page)) {
      addRaceEditorTargets(list);
    } else if ("track-editor".equals(page)) {
      addTrackEditorTargets(list);
    } else if ("asset-manager".equals(page)) {
      addAssetManagerTargets(list);
    } else if ("raceday-setup".equals(page)) {
      addRacedaySetupTargets(list);
    }
    return list;
  }

  private void addRaceEditorTargets(List<UiTargetSpec> list) {
    list.add(
        target(
            "min-lap-time-input",
            "general-section",
            "Minimum Lap Time",
            "min_lap_time",
            "Lap filters"));
    list.add(
        target(
            "drift-time-input",
            "general-section",
            "Drift Time",
            "drift_time",
            "Lap filters, drift lap"));
    list.add(
        target(
            "adjust-drift-laps-input",
            "general-section",
            "Exclude Laps With Drift from Records",
            "adjust_drift_laps",
            "Laps with drift can't set records, exclude drift laps"));
    list.add(
        target(
            "heat-rotation-select", "heats-section", "Heat Rotation", "heat_rotation_type", null));
    list.add(
        target(
            "heat-times-through-input",
            "heats-section",
            "Heat Times Through",
            "heat_times_through",
            null));
    list.add(
        target(
            "auto-start-warmup-time-input",
            "heats-section",
            "Auto-Start Warmup Time (seconds)",
            "auto_start_warmup_time",
            "Auto-advance / Auto-start, warmup time"));
    list.add(
        target(
            "auto-advance-warmup-time-input",
            "heats-section",
            "Auto-Advance Cooldown Time (seconds)",
            "auto_advance_warmup_time",
            "Auto-advance / Auto-start, cooldown time"));
    list.add(
        target(
            "allow-warmup-lap-counting-input",
            "heats-section",
            "Count Warmup/Cooldown Laps",
            "allow_warmup_lap_counting",
            "Auto-advance / Auto-start"));
    list.add(
        target(
            "finish-method-select",
            "scoring-section",
            "Finish Method",
            "heat_scoring.finish_method",
            null));
    list.add(
        target(
            "finish-value-input",
            "scoring-section",
            "Finish Value",
            "heat_scoring.finish_value",
            null));
    list.add(
        target(
            "overall-ranking-select",
            "scoring-section",
            "Overall Ranking",
            "overall_scoring.ranking_method",
            null));
    list.add(
        target(
            "fuel-enabled-input",
            "analog-fuel-section",
            "Analog Fuel Enabled",
            "fuel_options.enabled",
            null));
    list.add(
        target(
            "groups-enabled-input",
            "group-section",
            "Groups Enabled",
            "group_options.enabled",
            null));
    list.add(
        target(
            "groups-max-input", "group-section", "Max Groups", "group_options.max_groups", null));
    list.add(
        target(
            "groups-allow-empty-input",
            "group-section",
            "Allow Empty Lanes",
            "group_options.allow_empty_lanes",
            "Group heats Heats may run with empty lanes"));
    list.add(
        target(
            "groups-force-multiple-input",
            "group-section",
            "Force Multiple of Max",
            "group_options.force_multiple_of_max",
            "Heats come in multiples of the group size"));
    list.add(target("group-section", "group-section", "Groups", null, null));
  }

  private void addTrackEditorTargets(List<UiTargetSpec> list) {
    list.add(
        target("track-scale-select", "track-general-settings", "Track Scale", "track_scale", null));
    list.add(target("lane-editor-section", "lane-editor-section", "Lanes", "lanes", null));
    list.add(
        target(
            "interface-list-section",
            "interface-list-section",
            "Hardware Interfaces",
            null,
            "arduino phidget trakmate ds bart sensor debounce hardware pin interface"));
  }

  private void addAssetManagerTargets(List<UiTargetSpec> list) {
    list.add(
        target(
            "btn-new-image-set",
            "asset-creation-actions",
            "New Image Set",
            null,
            "create new image set"));
    list.add(
        target(
            "btn-new-audio-set",
            "asset-creation-actions",
            "New Audio Set",
            null,
            "create new audio set"));
    list.add(
        target(
            "btn-new-custom-rotation",
            "asset-creation-actions",
            "New Custom Rotation",
            null,
            "create new custom rotation schedule"));
    list.add(
        target(
            "asset-new-set-zone",
            "asset-creation-actions",
            "Asset Sets",
            null,
            "asset set asset sets new set create image set audio set custom rotation set"));
    list.add(
        target(
            "asset-creation-actions",
            "asset-creation-actions",
            "Upload or Create Assets",
            null,
            "upload new image audio set custom rotation"));
    list.add(
        target(
            "asset-filter-tabs",
            "asset-library-panel",
            "Filter by Asset Type",
            null,
            "filter tabs images sounds audio sets rotations"));
  }

  private void addRacedaySetupTargets(List<UiTargetSpec> list) {
    list.add(
        target(
            "setup-menu-bar",
            "setup-menu-bar",
            "Setup Menu Bar",
            null,
            "menu bar file manage options help editors"));
    list.add(
        target(
            "setup-menu-file",
            "setup-menu-bar",
            "File Menu",
            null,
            "file menu load saved race settings quit"));
    list.add(
        target(
            "setup-menu-manage",
            "setup-menu-bar",
            "Manage Menu",
            null,
            "manage menu drivers teams slotcars races"));
    list.add(
        target(
            "setup-menu-options",
            "setup-menu-bar",
            "Options Menu",
            null,
            "options menu custom ui updates"));
    list.add(
        target(
            "setup-menu-help",
            "setup-menu-bar",
            "Help Menu",
            null,
            "help menu ai assistant help center report bug"));
    list.add(
        target(
            "setup-menu-databases",
            "setup-menu-bar",
            "Databases",
            null,
            "manage database manager reset factory default"));
    list.add(
        target(
            "duplicate-selected-race-btn",
            "race-selection-section",
            "Duplicate Selected Race",
            null,
            "duplicate copy"));
    list.add(
        target(
            "assistant-settings-btn",
            "assistant-drawer",
            "Assistant Settings",
            null,
            "assistant settings ollama gemini groq"));
  }

  private List<AllowedFieldSpec> defaultAllowedFields(String page) {
    if ("race-editor".equals(page)) {
      return Arrays.asList(
          field("name", "string"),
          field("min_lap_time", "number"),
          field("drift_time", "number"),
          field("practice", "boolean"),
          field("exclude_from_rankings", "boolean"),
          field(
              "heat_rotation_type",
              "string",
              "RoundRobin",
              "FriendlyRoundRobin",
              "EuropeanRoundRobin"),
          field("heat_times_through", "number"),
          field("heat_scoring.finish_method", "string", "Lap", "Timed"),
          field("heat_scoring.finish_value", "number"),
          field("heat_scoring.heat_ranking", "string", "LAP_COUNT", "FASTEST_LAP", "TOTAL_TIME"),
          field("heat_scoring.allow_finish", "string", "None", "Allow", "SingleLap"),
          field(
              "overall_scoring.ranking_method",
              "string",
              "LAP_COUNT",
              "FASTEST_LAP",
              "TOTAL_TIME",
              "AVERAGE_LAP",
              "POINTS"),
          field("fuel_options.enabled", "boolean"),
          field("fuel_options.capacity", "number"),
          field("fuel_options.start_level", "number"),
          field(
              "fuel_options.usage_type", "string", "LINEAR", "QUADRATIC", "CUBIC", "CUSTOM_CURVE"),
          field(
              "fuel_options.out_of_fuel_action",
              "string",
              "DO_NOT_COUNT_LAPS",
              "END_HEAT",
              "POWER_STUTTER"),
          field("fuel_options.refuel_rate", "number"),
          field("fuel_options.pit_stop_delay", "number"),
          field("group_options.enabled", "boolean"),
          field("group_options.max_groups", "number"),
          field("group_options.min_advancing", "number"),
          field("group_options.balance", "boolean"),
          field("group_options.allow_empty_lanes", "boolean"),
          field("group_options.force_multiple_of_max", "boolean"),
          field("group_options.rotate_group_heats", "boolean"));
    }
    if ("track-editor".equals(page)) {
      return Arrays.asList(
          field("name", "string"),
          field("num_track_sections", "number"),
          field("track_scale", "number"),
          field("lanes", "array"));
    }
    return new ArrayList<>();
  }
}
