import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { AnalyticsService } from "@app/analytics.service";
import { DataService } from "@app/data.service";
import { HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { TranslationService } from "@app/services/translation.service";

import { AssistantService } from "./assistant.service";

describe("AssistantService", () => {
  let service: AssistantService;
  let httpMock: HttpTestingController;
  let helpServiceSpy: jasmine.SpyObj<HelpService>;
  let helpLinkSpy: jasmine.SpyObj<HelpLinkService>;
  let analyticsSpy: jasmine.SpyObj<AnalyticsService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    helpServiceSpy = jasmine.createSpyObj("HelpService", ["startGuide"]);
    helpLinkSpy = jasmine.createSpyObj("HelpLinkService", ["openHelp"]);
    analyticsSpy = jasmine.createSpyObj("AnalyticsService", ["trackClick"]);
    routerSpy = jasmine.createSpyObj("Router", ["navigateByUrl"], {
      url: "/race-editor?id=1",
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
});
