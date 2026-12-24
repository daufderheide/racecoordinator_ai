package com.antigravity.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.models.AssistantDtos.AllowedFieldSpec;
import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.AssistantSettings;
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
import java.util.List;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/**
 * Deterministic offline CI evaluation gate driven by `assistant_kb/eval_cases.json`. Verifies KB
 * retrieval relevance, UI target spotlighting, navigation filtering, and local preset behavior
 * without live LLM network calls.
 */
public class AssistantEvalTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();
  private final ObjectMapper mapper = new ObjectMapper();

  private static Path locateEvalCasesFile() {
    Path direct = Paths.get("assistant_kb", "eval_cases.json");
    if (Files.exists(direct)) {
      return direct;
    }
    return Paths.get("..", "assistant_kb", "eval_cases.json");
  }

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
              "Lap filters, drift lap, drift laps, coasting"));
      list.add(
          target(
              "adjust-drift-laps-input",
              "general-section",
              "Exclude Laps With Drift from Records",
              "adjust_drift_laps",
              "Laps with drift can't set records, drift lap records, exclude drift laps"));
      list.add(
          target(
              "heat-rotation-select",
              "heats-section",
              "Heat Rotation",
              "heat_rotation_type",
              null));
      list.add(
          target(
              "heat-times-through-input",
              "heats-section",
              "Heat Times Through",
              "heat_times_through",
              "Heat rotation"));
      list.add(
          target(
              "auto-start-warmup-time-input",
              "heats-section",
              "Auto-Start Warmup Time (seconds)",
              "auto_start_warmup_time",
              "Auto-advance / Auto-start, warmup time, warmup times, auto start warmup"));
      list.add(
          target(
              "auto-advance-warmup-time-input",
              "heats-section",
              "Auto-Advance Cooldown Time (seconds)",
              "auto_advance_warmup_time",
              "Auto-advance / Auto-start, cooldown time, cooldown times, auto advance cooldown"));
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
    } else if ("track-editor".equals(page)) {
      list.add(
          target(
              "track-scale-select", "track-general-settings", "Track Scale", "track_scale", null));
      list.add(target("lane-editor-section", "lane-editor-section", "Lanes", "lanes", null));
      list.add(
          target(
              "interface-list-section",
              "interface-list-section",
              "Hardware Interfaces",
              null,
              "arduino phidget trakmate ds bart sensor debounce hardware pin interface"));
    } else if ("asset-manager".equals(page)) {
      list.add(
          target(
              "btn-new-image-set",
              "asset-creation-actions",
              "New Image Set",
              null,
              "create new image set fuel gauge animation"));
      list.add(
          target(
              "btn-new-audio-set",
              "asset-creation-actions",
              "New Audio Set",
              null,
              "create new audio set fuel callouts sounds"));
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
    } else if ("raceday-setup".equals(page)) {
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
              "file menu load saved race rename delete autosave history elo explorer export import settings quit"));
      list.add(
          target(
              "setup-menu-manage",
              "setup-menu-bar",
              "Manage Menu",
              null,
              "manage menu drivers teams slotcars races events seasons tracks layouts assets databases"));
      list.add(
          target(
              "setup-menu-options",
              "setup-menu-bar",
              "Options Menu",
              null,
              "options menu custom ui server ip port password director language updates release channel demo configuration"));
      list.add(
          target(
              "setup-menu-help",
              "setup-menu-bar",
              "Help Menu",
              null,
              "help menu log levels ai assistant help center report bug about"));
      list.add(
          target(
              "setup-menu-databases",
              "setup-menu-bar",
              "Databases",
              null,
              "manage database manager reset factory default races deleted missing restore recover backup"));
      list.add(
          target(
              "duplicate-selected-race-btn",
              "race-selection-section",
              "Duplicate Selected Race",
              null,
              "duplicate copy read only lock warning incompatible cannot start"));
      list.add(
          target(
              "assistant-settings-btn",
              "assistant-drawer",
              "Assistant Settings",
              null,
              "assistant settings ollama gemini groq ai provider model api key quota"));
    }
    return list;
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

    for (JsonNode c : cases) {
      String id = c.path("id").asText();
      String page = c.path("page").asText();
      String locale = c.path("locale").asText("en");
      String question = c.path("question").asText();

      if (c.has("topKbChunksInclude")) {
        List<ScoredChunk> chunks = kb.search(question, page, locale, "1.2.0", 6);
        assertFalse("[" + id + "] Expected non-empty KB search hits", chunks.isEmpty());
        List<String> expectedSubstrings = new ArrayList<>();
        for (JsonNode s : c.path("topKbChunksInclude")) {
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
            "[" + id + "] Top KB chunks missed expected keywords: " + expectedSubstrings,
            foundMatch);
      }

      if (c.has("topKbChunkUrlsInclude")) {
        List<ScoredChunk> chunks = kb.search(question, page, locale, "1.2.0", 6);
        assertFalse("[" + id + "] Expected non-empty KB search hits", chunks.isEmpty());
        List<String> expectedUrls = new ArrayList<>();
        for (JsonNode u : c.path("topKbChunkUrlsInclude")) {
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
        assertTrue(
            "[" + id + "] Top KB chunks missed expected URL fragments: " + expectedUrls, foundUrl);
      }

      AssistantAskRequest req = new AssistantAskRequest();
      req.question = question;
      req.page = page;
      req.locale = locale;
      req.appVersion = "1.2.0";
      req.allowedFields = defaultAllowedFields(page);
      req.uiTargets = defaultTargets(page);

      AssistantAskResponse resp = service.ask(req);
      assertNotNull("[" + id + "] Null response", resp);

      if (c.has("helpStepIdsInclude")) {
        for (JsonNode stepNode : c.path("helpStepIdsInclude")) {
          String expectedStep = stepNode.asText();
          assertTrue(
              "[" + id + "] Missing helpStepId '" + expectedStep + "', got " + resp.helpStepIds,
              resp.helpStepIds.contains(expectedStep));
        }
      }

      if (c.has("helpStepIdsExclude")) {
        for (JsonNode stepNode : c.path("helpStepIdsExclude")) {
          String excludedStep = stepNode.asText();
          assertFalse(
              "[" + id + "] Unexpected helpStepId '" + excludedStep + "', got " + resp.helpStepIds,
              resp.helpStepIds.contains(excludedStep));
        }
      }

      if (c.has("expectedFullTour")) {
        boolean expectedTour = c.path("expectedFullTour").asBoolean();
        assertEquals("[" + id + "] Unexpected fullTour flag", expectedTour, resp.fullTour);
        if (expectedTour) {
          assertTrue(
              "["
                  + id
                  + "] Overview tour should not emit partial helpStepIds, got "
                  + resp.helpStepIds,
              resp.helpStepIds.isEmpty());
        }
      }

      if (c.has("expectedNavigateTo")) {
        String expectedNav =
            c.get("expectedNavigateTo").isNull() ? null : c.get("expectedNavigateTo").asText();
        assertEquals(
            "[" + id + "] Unexpected navigateTo in offline check", expectedNav, resp.navigateTo);
      }
    }
  }
}
