import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { AnalyticsService } from "@app/analytics.service";
import { DataService } from "@app/data.service";
import { BugReportService } from "@app/services/bug-report.service";
import { HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { TranslationService } from "@app/services/translation.service";

import {
  AssistantService,
  createToolbarEditUiTarget,
  extractAssistantStepExcerpt,
} from "./assistant.service";
import {
  isBugReportQueryText,
  matchLocalUiTargetIds,
  normalizeTargetMatchText,
} from "./assistant-target-matching.helper";

describe("AssistantService", () => {
  let service: AssistantService;
  let httpMock: HttpTestingController;
  let helpServiceSpy: jasmine.SpyObj<HelpService>;
  let helpLinkSpy: jasmine.SpyObj<HelpLinkService>;
  let analyticsSpy: jasmine.SpyObj<AnalyticsService>;
  let bugReportSpy: jasmine.SpyObj<BugReportService>;
  let currentRouterUrl = "/race-editor?id=1";
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    currentRouterUrl = "/race-editor?id=1";
    helpServiceSpy = jasmine.createSpyObj("HelpService", ["startGuide"]);
    helpLinkSpy = jasmine.createSpyObj("HelpLinkService", ["openHelp"]);
    analyticsSpy = jasmine.createSpyObj("AnalyticsService", ["trackClick"]);
    bugReportSpy = jasmine.createSpyObj("BugReportService", [
      "open",
      "resolveShortPageName",
      "getBrowserOsSummary",
    ]);
    bugReportSpy.resolveShortPageName.and.returnValue("Track Editor");
    bugReportSpy.getBrowserOsSummary.and.returnValue("Chrome on macOS");
    routerSpy = jasmine.createSpyObj("Router", ["navigateByUrl"]);
    Object.defineProperty(routerSpy, "url", {
      configurable: true,
      get: () => currentRouterUrl,
    });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: DataService,
          useValue: { baseUrl: "http://localhost:7070" },
        },
        {
          provide: TranslationService,
          useValue: {
            getCurrentLanguageValue: () => "en",
            translate: (k: string) => k,
          },
        },
        { provide: HelpService, useValue: helpServiceSpy },
        { provide: HelpLinkService, useValue: helpLinkSpy },
        { provide: AnalyticsService, useValue: analyticsSpy },
        { provide: BugReportService, useValue: bugReportSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    service = TestBed.inject(AssistantService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("sends active editor context and records assistant response", async () => {
    const startReviewSpy = jasmine.createSpy("startReview");
    service.registerContext({
      page: "race-editor",
      getEditorState: () => ({ name: "My Race", practice: false }),
      allowedFields: [{ path: "practice", type: "boolean" }],
      startReview: startReviewSpy,
    });

    const askPromise = service.ask("Make this a practice race");
    const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
    expect(req.request.method).toBe("POST");
    expect(req.request.body.page).toBe("race-editor");
    expect(req.request.body.editorState.name).toBe("My Race");

    req.flush({
      answer: "Enable practice mode.",
      modeUsed: "HYBRID",
      proposedChanges: [{ path: "practice", value: true, reason: "Practice" }],
    });

    await askPromise;
    expect(service.messages().length).toBe(2);
    expect(service.messages()[1].proposedChanges?.length).toBe(1);

    service.open("menu");
    const statusReq = httpMock.expectOne(
      "http://localhost:7070/api/assistant/status?locale=en",
    );
    statusReq.flush({
      kbSource: "packaged_fallback",
      chunkCount: 10,
      recipeCount: 5,
    });

    expect(analyticsSpy.trackClick).toHaveBeenCalledWith("assistant_opened", {
      page: "race-editor",
      source: "menu",
    });
    expect(analyticsSpy.trackClick).toHaveBeenCalledWith(
      "assistant_question_asked",
      {
        page: "race-editor",
        is_quick_prompt: false,
        mode_used: "HYBRID",
        used_fallback: false,
        proposed_changes_count: 1,
        citation_count: 0,
      },
    );

    service.startDiffReview(service.messages()[1].proposedChanges!);
    expect(service.isOpen()).toBeFalse();
    expect(startReviewSpy).toHaveBeenCalledWith([
      { path: "practice", value: true, reason: "Practice" },
    ]);
  });

  it("highlights matching UI help step and navigates when requested", () => {
    service.registerContext({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      getHelpSteps: () => [
        { selector: "#heat-scoring-section", title: "Heats", content: "c" },
        { selector: "#fuel-section", title: "Fuel", content: "c" },
      ],
    });

    service.open();
    const statusReq = httpMock.expectOne(
      "http://localhost:7070/api/assistant/status?locale=en",
    );
    statusReq.flush({
      kbSource: "packaged_fallback",
      chunkCount: 10,
      recipeCount: 5,
    });

    const shown = service.showInUi(["fuel-section"]);
    expect(shown).toBeTrue();
    expect(service.isOpen()).toBeFalse();
    expect(helpServiceSpy.startGuide).toHaveBeenCalledWith([
      { selector: "#fuel-section", title: "Fuel", content: "c" },
    ]);

    service.navigateToPage("/track-editor");
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith("/track-editor");
  });

  it("opens Help Center citations via HelpLinkService and hides redundant same-page navigation", () => {
    expect(service.shouldShowNavigate("/race-editor")).toBeFalse();
    expect(service.shouldShowNavigate("/elo-explorer")).toBeTrue();

    service.openCitation({
      title: "Driver ELO Rankings",
      sourceName: "Help Center",
      url: "/help/elo-rankings/#head-to-head",
    });
    expect(helpLinkSpy.openHelp).toHaveBeenCalledWith(
      "elo-rankings",
      "head-to-head",
    );
    expect(analyticsSpy.trackClick).toHaveBeenCalledWith(
      "assistant_action_clicked",
      {
        page: "race-editor",
        action: "citation",
        target: "Help Center",
      },
    );
  });

  it("tracks assistant_settings_updated without exposing API keys", async () => {
    const savePromise = service.saveSettings({
      providerMode: "GEMINI",
      apiKey: "secret-key",
      model: "gemini-2.5-flash",
      autoUpdateKb: true,
    });
    const req = httpMock.expectOne(
      "http://localhost:7070/api/assistant/settings",
    );
    req.flush({
      providerMode: "GEMINI",
      hasApiKey: true,
      autoUpdateKb: true,
    });
    await Promise.resolve();

    const statusReq = httpMock.expectOne(
      "http://localhost:7070/api/assistant/status?locale=en",
    );
    statusReq.flush({
      kbSource: "packaged_fallback",
      chunkCount: 10,
      recipeCount: 5,
    });
    await savePromise;

    expect(analyticsSpy.trackClick).toHaveBeenCalledWith(
      "assistant_settings_updated",
      {
        provider_mode: "GEMINI",
        auto_update_kb: true,
        has_custom_model: true,
        has_api_key: true,
      },
    );
  });

  it("resolves specific UI steps from message query/changes and hides Show in UI when nothing matches", async () => {
    const expandSpy = jasmine.createSpy("onEnter");
    service.registerContext({
      page: "race-editor",
      getEditorState: () => ({ drift_time: 0.5 }),
      allowedFields: [{ path: "drift_time", type: "number" }],
      getUiTargets: () => [
        {
          id: "general-section",
          sectionId: "general-section",
          label: "General",
        },
        {
          id: "drift-time-input",
          sectionId: "general-section",
          label: "Drift Time",
          path: "drift_time",
          keywords: "Lap Filters",
        },
        {
          id: "fuel-enabled-input",
          sectionId: "analog-fuel-section",
          label: "Enable Analog Fuel",
          path: "fuel_options.enabled",
        },
      ],
      resolveHelpSteps: (stepIds, msg) =>
        stepIds.map((id) => ({
          targetId: id,
          selector: `#${id}`,
          title: id,
          content: msg?.text || id,
          onEnter: expandSpy,
        })),
    });

    const driftPromise = service.ask("How does drift time work?");
    const driftReq = httpMock.expectOne(
      "http://localhost:7070/api/assistant/ask",
    );
    expect(driftReq.request.body.uiTargets.length).toBe(3);
    driftReq.flush({
      answer: "Drift time extends lap counting briefly after heat end.",
      helpStepIds: [],
    });
    await driftPromise;

    const userDriftMsg = service.messages()[0];
    expect(userDriftMsg.role).toBe("user");
    expect(service.canShowInUi(userDriftMsg)).toBeFalse();
    expect(service.showMessageInUi(userDriftMsg)).toBeFalse();

    const driftMsg = service.messages()[1];
    expect(service.canShowInUi(driftMsg)).toBeTrue();
    expect(service.showMessageInUi(driftMsg)).toBeTrue();
    expect(helpServiceSpy.startGuide).toHaveBeenCalledWith([
      jasmine.objectContaining({
        targetId: "drift-time-input",
        selector: "#drift-time-input",
      }),
    ]);

    const genericPromise = service.ask("Tell me a joke");
    const genericReq = httpMock.expectOne(
      "http://localhost:7070/api/assistant/ask",
    );
    genericReq.flush({
      answer: "No race settings apply to that question.",
      helpStepIds: [],
    });
    await genericPromise;

    const genericMsg = service.messages()[3];
    expect(service.canShowInUi(genericMsg)).toBeFalse();
    expect(service.showMessageInUi(genericMsg)).toBeFalse();

    expect(
      extractAssistantStepExcerpt("Fallback", {
        id: "u1",
        role: "user",
        text: "How does drift time work?",
      }),
    ).toBe("Fallback");
    expect(
      extractAssistantStepExcerpt("Fallback", {
        id: "a1",
        role: "assistant",
        query: "How does drift time work?",
        text: "How does drift time work? It sets the post-heat coast window in seconds.",
      }),
    ).toBe("It sets the post-heat coast window in seconds.");
  });

  it("applies filterProposedChanges and preserves createNew flag when starting review", async () => {
    const startReviewSpy = jasmine.createSpy("startReview");
    service.registerContext({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      filterProposedChanges: (changes) =>
        changes.filter((c) => c.path === "heat_scoring.finish_value"),
      startReview: startReviewSpy,
    });

    const p = service.ask("Create a new 3 minute round robin race");
    const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
    req.flush({
      answer: "Set to 3 minutes.",
      createNew: true,
      proposedChanges: [
        { path: "heat_rotation_type", value: "RoundRobin" },
        { path: "heat_scoring.finish_value", value: 180 },
      ],
    });
    await p;

    const msg = service.messages()[1];
    expect(msg.createNew).toBeTrue();
    expect(msg.proposedChanges).toEqual([
      { path: "heat_scoring.finish_value", value: 180 },
    ]);

    service.startDiffReview(msg.proposedChanges!, Boolean(msg.createNew));
    expect(startReviewSpy).toHaveBeenCalledWith(
      [{ path: "heat_scoring.finish_value", value: 180 }],
      { createNew: true },
    );
  });

  it("matches toolbar Edit button for read-only / edit questions", async () => {
    service.registerContext({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      getUiTargets: () => [
        {
          id: "edit-track-btn",
          sectionId: "toolbar-container",
          label: "Edit",
          keywords:
            "edit read-only readonly locked unlock pencil toggle editing configuration modify change disabled",
        },
        {
          id: "race-name-section",
          sectionId: "race-name-section",
          label: "Race Name",
          path: "name",
        },
      ],
      resolveHelpSteps: (ids, msg) =>
        ids.map((id) => ({
          targetId: id,
          selector: `#${id}`,
          title: id,
          content: msg?.text || "",
        })),
    });

    const p = service.ask("Why can't I edit the race configuration?");
    const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
    req.flush({
      answer: "Click the Edit pencil button in the toolbar to unlock editing.",
      helpStepIds: [],
    });
    await p;

    const msg = service.messages()[1];
    expect(service.canShowInUi(msg)).toBeTrue();
    expect(service.showMessageInUi(msg)).toBeTrue();
    expect(helpServiceSpy.startGuide).toHaveBeenCalledWith([
      jasmine.objectContaining({
        targetId: "edit-track-btn",
        selector: "#edit-track-btn",
      }),
    ]);
  });

  it("exposes global Report a Bug toolbar target on pages without editor context", async () => {
    const p = service.ask("I found a problem, how do I report it?");
    const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
    expect(
      req.request.body.uiTargets.some((t: any) => t.id === "report-bug-btn"),
    ).toBeTrue();
    req.flush({
      answer: "Use Report a Bug on the toolbar to attach logs and submit.",
      helpStepIds: [],
    });
    await p;

    const msg = service.messages()[1];
    expect(service.canShowInUi(msg)).toBeTrue();
    expect(service.showMessageInUi(msg)).toBeTrue();
    expect(helpServiceSpy.startGuide).toHaveBeenCalledWith([
      jasmine.objectContaining({
        targetId: "report-bug-btn",
        selector: "#report-bug-btn",
      }),
    ]);
  });

  it("updates live status quota fields after HYBRID responses and quota-limit fallbacks", async () => {
    service.status.set({
      kbSource: "online_cached",
      chunkCount: 100,
      recipeCount: 5,
      providerMode: "HYBRID",
      hasApiKey: false,
      communityOnline: true,
      remainingQuota: 25,
      dailyQuotaLimit: 25,
      quotaUnlimited: false,
    });

    const p1 = service.ask("First question");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer: "Answer 1",
      modeUsed: "HYBRID",
      remainingQuota: 24,
      dailyLimit: 25,
      quotaUnlimited: false,
    });
    await p1;

    expect(service.status()?.remainingQuota).toBe(24);
    expect(service.status()?.dailyQuotaLimit).toBe(25);
    expect(service.status()?.communityOnline).toBeTrue();

    const p2 = service.ask("Second question");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer: "Local fallback answer",
      modeUsed: "LOCAL",
      fallbackReason: "Daily community AI quota reached; using local Help KB.",
      remainingQuota: 0,
      dailyLimit: 25,
    });
    await p2;

    expect(service.status()?.remainingQuota).toBe(0);
    expect(service.status()?.communityOnline).toBeTrue();
    expect(service.status()?.quotaUnlimited).toBeFalse();
  });

  it("prefers navigating to /track-editor over showing race-editor fallback steps when asking how to configure a track", async () => {
    const toolbarEdit = createToolbarEditUiTarget();
    expect(toolbarEdit.keywords).not.toContain("configuration");

    service.registerContext({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      getUiTargets: () => [
        {
          id: "track-select",
          sectionId: "general-section",
          label: "Track",
          path: "track_oid",
          keywords: "track circuit",
        },
        toolbarEdit,
      ],
      resolveHelpSteps: () => [
        {
          targetId: "track-select",
          selector: "#track-select",
          title: "Track",
          content: "Select a track",
        },
      ],
    });

    const p = service.ask("How do I configure my track?");
    const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
    const editTarget = req.request.body.uiTargets.find(
      (t: any) => t.id === "edit-track-btn",
    );
    expect(editTarget).toBeDefined();
    expect(editTarget.keywords).not.toContain("configuration");

    req.flush({
      answer: "Open the Track Editor to configure lanes and sensors.",
      helpStepIds: [],
      navigateTo: "/track-editor",
    });
    await p;

    const msg = service.messages()[1];
    expect(service.shouldShowNavigate(msg.navigateTo)).toBeTrue();
    expect(service.canShowInUi(msg)).toBeFalse();
  });

  it("launches the full page guided tour for fullTour responses and hides Show me where when no tour exists", async () => {
    const fullSteps = [
      { title: "Welcome", content: "Overview" },
      { targetId: "lane-editor-section", title: "Lanes", content: "Lanes" },
    ];
    service.registerContext({
      page: "track-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      getHelpSteps: () => fullSteps,
      getUiTargets: () => [
        {
          id: "lane-editor-section",
          label: "Lanes",
          keywords: "track editor lanes",
        },
      ],
    });

    const p1 = service.ask("How does the track editor work?");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer: "The Track Editor configures lanes and hardware interfaces.",
      fullTour: true,
      helpStepIds: [],
    });
    await p1;

    const overviewMsg = service.messages()[1];
    expect(service.canStartFullTour(overviewMsg)).toBeTrue();
    expect(service.canShowInUi(overviewMsg)).toBeFalse();
    expect(service.startFullTour()).toBeTrue();
    expect(helpServiceSpy.startGuide).toHaveBeenCalledWith(fullSteps);

    // Falls back to toolbar-registered help steps when active context is unregistered
    service.unregisterContext("track-editor");
    const toolbarSteps = [
      { title: "Driver Editor", content: "Section overview" },
    ];
    const owner = {};
    service.registerToolbarHelp(owner, () => toolbarSteps);
    expect(service.canStartFullTour(overviewMsg)).toBeTrue();
    expect(service.startFullTour()).toBeTrue();
    expect(helpServiceSpy.startGuide).toHaveBeenCalledWith(toolbarSteps);

    // Guardrail: when a page defines no guided tour, both buttons stay hidden
    service.unregisterToolbarHelp(owner);
    expect(service.canStartFullTour(overviewMsg)).toBeFalse();
    expect(service.canShowInUi(overviewMsg)).toBeFalse();
  });

  it("targets specific controls with answer content and section/tab expansion across non-race/track pages", async () => {
    // Driver Editor: specific control + collapsed Personal Lap Sounds section header click
    currentRouterUrl = "/driver-editor?id=7";
    const audioSectionEl = document.createElement("div");
    audioSectionEl.id = "driver-audio-section";
    const audioHeaderEl = document.createElement("div");
    audioHeaderEl.className = "section-header";
    const audioClickSpy = jasmine.createSpy("audioHeaderClick");
    audioHeaderEl.addEventListener("click", audioClickSpy);
    audioSectionEl.appendChild(audioHeaderEl);
    document.body.appendChild(audioSectionEl);

    try {
      const p1 = service.ask("How do Personal Lap Sounds work?");
      const req1 = httpMock.expectOne(
        "http://localhost:7070/api/assistant/ask",
      );
      expect(
        req1.request.body.uiTargets.some(
          (t: any) => t.id === "driver-nickname-input",
        ),
      ).toBeTrue();
      expect(
        req1.request.body.uiTargets.some(
          (t: any) => t.id === "driver-personal-lap-group",
        ),
      ).toBeTrue();
      req1.flush({
        answer:
          "Personal Lap Sounds play announcements for your laps and best laps.",
        helpStepIds: [],
      });
      await p1;

      const msg1 = service.messages()[1];
      expect(service.canShowInUi(msg1)).toBeTrue();
      expect(service.showMessageInUi(msg1)).toBeTrue();
      const firstCallArgs =
        helpServiceSpy.startGuide.calls.mostRecent().args[0];
      expect(firstCallArgs.length).toBe(1);
      expect(firstCallArgs[0].selector).toBe("#driver-personal-lap-group");
      expect(firstCallArgs[0].content).toContain(
        "Personal Lap Sounds play announcements",
      );
      firstCallArgs[0].onEnter?.();
      expect(audioClickSpy).toHaveBeenCalledTimes(1);
    } finally {
      audioSectionEl.remove();
    }

    // ELO Explorer: always clicks tab trigger when targeting selector inside a tab
    currentRouterUrl = "/elo-explorer";
    const tabDriverBtn = document.createElement("button");
    tabDriverBtn.id = "tab-driver";
    const tabClickSpy = jasmine.createSpy("tabDriverClick");
    tabDriverBtn.addEventListener("click", tabClickSpy);
    const compareSelect = document.createElement("div");
    compareSelect.id = "driver-compare-select";
    document.body.appendChild(tabDriverBtn);
    document.body.appendChild(compareSelect);

    try {
      const p2 = service.ask("What does the Compare Driver Selector do?");
      httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
        answer:
          "Compare Driver Selector overlays a second driver on the trend chart.",
        helpStepIds: [],
      });
      await p2;

      const msg2 = service.messages()[3];
      expect(service.canShowInUi(msg2)).toBeTrue();
      expect(service.showMessageInUi(msg2)).toBeTrue();
      const secondCallArgs =
        helpServiceSpy.startGuide.calls.mostRecent().args[0];
      expect(secondCallArgs[0].selector).toBe("#driver-compare-select");
      expect(secondCallArgs[0].content).toContain("overlays a second driver");
      secondCallArgs[0].onEnter?.();
      expect(tabClickSpy).toHaveBeenCalledTimes(1);
    } finally {
      tabDriverBtn.remove();
      compareSelect.remove();
    }

    // UI Editor: leaf TTS selector resolves cleanly with answer content
    currentRouterUrl = "/ui-editor";
    const p3 = service.ask("What does TTS Voice do?");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer: "TTS Voice picks the speech synthesis voice used for callouts.",
      helpStepIds: [],
    });
    await p3;

    const msg3 = service.messages()[5];
    expect(service.canShowInUi(msg3)).toBeTrue();
    expect(service.showMessageInUi(msg3)).toBeTrue();
    const thirdCallArgs = helpServiceSpy.startGuide.calls.mostRecent().args[0];
    expect(thirdCallArgs[0].selector).toBe("#help-tts-voice");
    expect(thirdCallArgs[0].content).toContain("speech synthesis voice");

    // Guardrail: report-bug-btn never steals non-bug recovery questions even if answer mentions it
    currentRouterUrl = "/raceday-setup";
    const p4 = service.ask(
      "I deleted my default races, how do I get them back?",
    );
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer:
        "Open Manage -> Databases rather than Report a Bug to Reset to Factory.",
      helpStepIds: [],
      navigateTo: "/database-manager",
    });
    await p4;
    const msg4 = service.messages()[7];
    expect(service.shouldShowNavigate(msg4.navigateTo)).toBeTrue();
    expect(service.canShowInUi(msg4)).toBeFalse();

    // When navigateTo opens a different page (/database-manager), suppress Show me where on this page
    const manageTrigger = document.createElement("div");
    manageTrigger.id = "setup-menu-manage";
    const manageClickSpy = jasmine.createSpy("manageClick");
    manageTrigger.addEventListener("click", manageClickSpy);
    document.body.appendChild(manageTrigger);
    try {
      const p5 = service.ask(
        "I deleted my default races, how do I get them back?",
      );
      httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
        answer:
          "Go to Manage -> Databases to reset or create a fresh database.",
        helpStepIds: ["setup-menu-databases"],
        navigateTo: "/database-manager",
      });
      await p5;

      const msg5 = service.messages()[9];
      expect(service.shouldShowNavigate(msg5.navigateTo)).toBeTrue();
      expect(service.canShowInUi(msg5)).toBeFalse();

      // Same-page menu lookup (no navigateTo) opens Manage -> Databases via #setup-menu-manage
      const p6 = service.ask("Where is the Databases menu option?");
      httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
        answer: "Open Manage -> Databases to manage databases.",
        helpStepIds: ["setup-menu-databases"],
      });
      await p6;

      const msg6 = service.messages()[11];
      expect(service.canShowInUi(msg6)).toBeTrue();
      expect(service.showMessageInUi(msg6)).toBeTrue();
      const sixthCallArgs =
        helpServiceSpy.startGuide.calls.mostRecent().args[0];
      expect(sixthCallArgs[0].selector).toBe("#setup-menu-databases");
      sixthCallArgs[0].onEnter?.();
      expect(manageClickSpy).toHaveBeenCalledTimes(1);
    } finally {
      manageTrigger.remove();
    }

    // When on database-manager, deleted default races DOES show Show me where -> #reset-btn
    currentRouterUrl = "/database-manager";
    const p7 = service.ask(
      "I deleted my default races, how do I get them back?",
    );
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer:
        "Click Reset to Factory to restore all default races, tracks, and drivers.",
      helpStepIds: [],
    });
    await p7;
    const msg7 = service.messages()[13];
    expect(service.canShowInUi(msg7)).toBeTrue();
    expect(service.showMessageInUi(msg7)).toBeTrue();
    const seventhCallArgs =
      helpServiceSpy.startGuide.calls.mostRecent().args[0];
    expect(seventhCallArgs[0].selector).toBe("#reset-btn");
    expect(seventhCallArgs[0].content).toContain("restore all default races");
  });

  it("rates assistant responses and pre-fills reproducible GitHub bug report on thumbs down", async () => {
    currentRouterUrl = "/track-editor";
    service.status.set({
      kbSource: "online",
      kbAppVersion: "1.2.0",
      kbGeneratedAt: "2026-12-16T00:00:00Z",
      chunkCount: 591,
      recipeCount: 9,
      providerMode: "HYBRID",
      hasApiKey: false,
    });
    service.registerContext({
      page: "track-editor",
      getEditorState: () => ({
        name: "My Club Track",
        secretToken: "super-secret-token",
        largeBlob: "x".repeat(400),
      }),
      allowedFields: [{ path: "name", type: "string", label: "Track Name" }],
    });

    const p = service.ask("What track interfaces does RC AI support?");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer: "Wrong OS list: Windows PCs",
      modeUsed: "HYBRID",
      proposedChanges: [],
      helpStepIds: ["interface-list-section"],
      citations: [
        {
          title: "Track Editor",
          sourceName: "Help Center",
          sourceScope: "rcai_docs",
          url: "/help/en/track-editor/",
        },
      ],
    });
    await p;

    const msg = service.messages()[1];
    analyticsSpy.trackClick.calls.reset();

    // Thumbs up records telemetry once without opening BugReportService
    service.rateMessage(msg.id, "up");
    service.rateMessage(msg.id, "up");
    expect(service.messages()[1].rating).toBe("up");
    expect(bugReportSpy.open).not.toHaveBeenCalled();
    expect(analyticsSpy.trackClick).toHaveBeenCalledTimes(1);
    expect(analyticsSpy.trackClick).toHaveBeenCalledWith(
      "assistant_response_rated",
      jasmine.objectContaining({
        page: "track-editor",
        rating: "up",
        mode_used: "HYBRID",
      }),
    );

    // Thumbs down records telemetry and opens prefilled GitHub BugReportService
    service.rateMessage(msg.id, "down");
    expect(service.messages()[1].rating).toBe("down");
    expect(bugReportSpy.open).toHaveBeenCalledTimes(1);
    const [pageArg, prefillArg] = bugReportSpy.open.calls.mostRecent().args;
    expect(pageArg).toBe("AI Assistant (Track Editor)");
    expect(prefillArg?.title).toContain(
      "[AI Assistant (track-editor)] What track interfaces does RC AI support?",
    );
    expect(prefillArg?.body).toContain(
      "What track interfaces does RC AI support?",
    );
    expect(prefillArg?.body).toContain("Wrong OS list: Windows PCs");
    expect(prefillArg?.body).toContain("My Club Track");
    expect(prefillArg?.body).toContain("<redacted>");
    expect(prefillArg?.body).not.toContain("super-secret-token");
    expect(prefillArg?.body).toContain("- Server Version: pending");
  });

  it("points What is an asset set? to the single LHS new-set button group instead of multi-step flow", async () => {
    service.registerContext({
      page: "asset-manager",
      getEditorState: () => ({}),
      allowedFields: [],
    });

    const p = service.ask("What is an asset set?");
    const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
    const sentTargets = req.request.body.uiTargets || [];
    expect(
      sentTargets.some((t: any) => t.id === "asset-new-set-zone"),
    ).toBeTrue();
    req.flush({
      answer:
        "An Asset Set bundles related parameterized sounds or images into one resource.",
      modeUsed: "LOCAL",
      proposedChanges: [],
      helpStepIds: [],
      citations: [],
    });
    await p;

    const msg = service.messages()[1];
    service.showMessageInUi(msg);
    expect(helpServiceSpy.startGuide).toHaveBeenCalledTimes(1);
    const steps = helpServiceSpy.startGuide.calls.mostRecent().args[0];
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#asset-new-set-zone");
  });

  it("points What is an image set? solely to the New Image Set button on the LHS", async () => {
    service.registerContext({
      page: "asset-manager",
      getEditorState: () => ({}),
      allowedFields: [],
    });

    const p = service.ask("What is an image set?");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer:
        "An Image Set groups multiple image frames mapped from 0% to 100%, such as a fuel gauge.",
      modeUsed: "LOCAL",
      proposedChanges: [],
      helpStepIds: [],
      citations: [],
    });
    await p;

    const msg = service.messages()[1];
    service.showMessageInUi(msg);
    expect(helpServiceSpy.startGuide).toHaveBeenCalledTimes(1);
    const steps = helpServiceSpy.startGuide.calls.mostRecent().args[0];
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#btn-new-image-set");
  });

  it("does not spotlight setup-menu-bar for How do I setup a local Ollama server?", async () => {
    service.registerContext({
      page: "raceday-setup",
      getEditorState: () => ({}),
      allowedFields: [],
      getUiTargets: () => [
        {
          id: "setup-menu-bar",
          sectionId: "setup-menu-bar",
          label: "Setup Menu Bar",
          keywords: "menu bar file manage options help editors",
        },
      ],
    });

    const p = service.ask("How do I setup a local Ollama server?");
    httpMock.expectOne("http://localhost:7070/api/assistant/ask").flush({
      answer: "Install Ollama and select it in Assistant Settings.",
      modeUsed: "LOCAL",
      proposedChanges: [],
      helpStepIds: [],
      citations: [],
    });
    await p;

    const msg = service.messages()[1];
    service.showMessageInUi(msg);
    expect(helpServiceSpy.startGuide).not.toHaveBeenCalled();
  });

  it("spotlights #assistant-settings-btn while keeping drawer open for Ollama setup", async () => {
    const settingsBtn = document.createElement("button");
    settingsBtn.id = "assistant-settings-btn";
    document.body.appendChild(settingsBtn);

    try {
      service.registerContext({
        page: "raceday-setup",
        getEditorState: () => ({}),
        allowedFields: [],
        getUiTargets: () => [
          {
            id: "setup-menu-bar",
            sectionId: "setup-menu-bar",
            label: "Setup Menu Bar",
            keywords: "menu bar file manage options help editors",
          },
        ],
      });

      service.open();
      httpMock
        .expectOne("http://localhost:7070/api/assistant/status?locale=en")
        .flush({
          kbSource: "packaged_fallback",
          chunkCount: 10,
          recipeCount: 5,
        });
      expect(service.isOpen()).toBeTrue();

      const p = service.ask("How do I setup a local Ollama server?");
      const req = httpMock.expectOne("http://localhost:7070/api/assistant/ask");
      const sentIds = (req.request.body.uiTargets || []).map(
        (t: { id: string }) => t.id,
      );
      expect(sentIds).toContain("assistant-settings-btn");

      req.flush({
        answer: "Install Ollama and select it in Assistant Settings.",
        modeUsed: "LOCAL",
        proposedChanges: [],
        helpStepIds: [],
        citations: [],
      });
      await p;

      const msg = service.messages()[1];
      service.showMessageInUi(msg);
      expect(service.isOpen()).toBeTrue();
      expect(helpServiceSpy.startGuide).toHaveBeenCalledTimes(1);
      const steps = helpServiceSpy.startGuide.calls.mostRecent().args[0];
      expect(steps.length).toBe(1);
      expect(steps[0].selector).toBe("#assistant-settings-btn");
    } finally {
      settingsBtn.remove();
    }
  });

  it("preserves Unicode letters for localized target matching across non-English locales", () => {
    const norm = normalizeTargetMatchText(
      "Temps de dérive pour débutants: 0,5s",
    );
    expect(norm).toContain("dérive");
    expect(norm).toContain("débutant");
    expect(
      isBugReportQueryText(
        normalizeTargetMatchText("Wie melde ich einen Fehler?"),
      ),
    ).toBeTrue();

    const matched = matchLocalUiTargetIds(
      [
        {
          id: "drift-time-input",
          sectionId: "general-section",
          label: "Temps de dérive",
          path: "drift_time",
        },
        {
          id: "min-lap-time-input",
          sectionId: "general-section",
          label: "Temps au tour minimum",
          path: "min_lap_time",
        },
      ],
      "Comment fonctionne le Temps de dérive ?",
      "Le Temps de dérive prolonge la détection après coupure.",
    );
    expect(matched).toEqual(["drift-time-input"]);
  });
});
