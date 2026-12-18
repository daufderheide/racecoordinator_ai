import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { DataService } from "@app/data.service";
import { AssistantService } from "@app/services/assistant.service";
import { GuidedFlowId } from "@app/services/assistant-guided-setup";
import { TranslationService } from "@app/services/translation.service";

import { AssistantDrawerComponent } from "./assistant-drawer.component";

describe("AssistantDrawerComponent", () => {
  let fixture: ComponentFixture<AssistantDrawerComponent>;
  let component: AssistantDrawerComponent;
  let assistant: AssistantService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistantDrawerComponent, NoopAnimationsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DataService, useValue: { baseUrl: "" } },
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string, params?: Record<string, any>) => {
              if (!params) return k;
              const suffixes = Object.entries(params)
                .map(([pk, pv]) => `${pk}=${pv}`)
                .join(",");
              return `${k}:${suffixes}`;
            },
            getCurrentLanguageValue: () => "en",
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssistantDrawerComponent);
    component = fixture.componentInstance;
    assistant = TestBed.inject(AssistantService);
  });

  it("renders drawer when opened and switches to settings panel", async () => {
    expect(fixture.nativeElement.querySelector("#assistant-drawer")).toBeNull();
    assistant.isOpen.set(true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#assistant-drawer"),
    ).not.toBeNull();

    const input = fixture.nativeElement.querySelector(
      "#assistant-question-input",
    ) as HTMLInputElement | null;
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);

    component.showSettings.set(true);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#assistant-settings-panel"),
    ).not.toBeNull();

    component.showSettings.set(false);
    fixture.detectChanges();
    const reopenedInput = fixture.nativeElement.querySelector(
      "#assistant-question-input",
    ) as HTMLInputElement | null;
    expect(document.activeElement).toBe(reopenedInput);
  });

  it("shows assistant mascot logo and conditionally renders Show me where button", () => {
    assistant.isOpen.set(true);
    assistant.registerContext({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      getUiTargets: () => [
        {
          id: "drift-time-input",
          sectionId: "general-section",
          label: "Drift Time",
          path: "drift_time",
        },
      ],
      resolveHelpSteps: (ids) =>
        ids.includes("drift-time-input")
          ? [
              {
                targetId: "drift-time-input",
                selector: "#drift-time-input",
                title: "Drift Time",
                content: "c",
              },
            ]
          : [],
      startReview: () => {},
    });

    assistant.messages.set([
      {
        id: "u1",
        role: "user",
        text: "How does drift time work?",
      },
      {
        id: "m1",
        role: "assistant",
        query: "How does drift time work?",
        text: "Drift time sets coast duration.",
        helpStepIds: ["drift-time-input"],
      },
      {
        id: "m2",
        role: "assistant",
        query: "Unrelated question",
        text: "General advice.",
        helpStepIds: [],
      },
    ]);
    fixture.detectChanges();

    const logo = fixture.nativeElement.querySelector(
      "img.assistant-logo",
    ) as HTMLImageElement | null;
    expect(logo?.getAttribute("src")).toContain("assets/assistant_mascot.png");

    const showButtons = fixture.nativeElement.querySelectorAll(
      ".msg-actions .action-chip-btn",
    );
    expect(showButtons.length).toBe(1);

    assistant.messages.set([
      {
        id: "m3",
        role: "assistant",
        text: "Drafted new race.",
        createNew: true,
        proposedChanges: [
          { path: "heat_rotation_type", value: "FriendlyRoundRobin" },
        ],
      },
    ]);
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector(".proposal-title")
        ?.textContent.trim(),
    ).toBe("ASSISTANT_CREATE_NEW_PROPOSED_COUNT:count=1");
    expect(
      fixture.nativeElement.querySelector(".review-changes-btn")?.textContent,
    ).toContain("ASSISTANT_REVIEW_AND_CREATE");
  });

  it("renders markdown headings, bold text, inline code, lists, and rules cleanly without raw syntax", () => {
    assistant.isOpen.set(true);
    assistant.messages.set([
      {
        id: "md-1",
        role: "assistant",
        text: [
          "**Race Editor — Groups**",
          "",
          "Divides drivers into separate pools with `max_groups`.",
          "",
          "- **Max Groups**: Maximum group count.",
          "- **Balance Seeds**: Spreads drivers evenly.",
          "---",
          "**Related:** Heat Setup",
        ].join("\n"),
      },
    ]);
    fixture.detectChanges();

    const mdRoot = fixture.nativeElement.querySelector(
      ".msg-text--markdown",
    ) as HTMLElement | null;
    expect(mdRoot).not.toBeNull();
    expect(mdRoot?.querySelector(".md-heading")?.textContent?.trim()).toBe(
      "Race Editor — Groups",
    );
    expect(mdRoot?.querySelectorAll("ul.md-list li").length).toBe(2);
    expect(mdRoot?.querySelector("code.md-code")?.textContent?.trim()).toBe(
      "max_groups",
    );
    expect(mdRoot?.querySelector("hr.md-hr")).not.toBeNull();
    expect(mdRoot?.textContent).not.toContain("**");
  });

  it("displays assistant assistance level and remaining quota or infinite indicator", () => {
    assistant.isOpen.set(true);

    assistant.status.set({
      kbSource: "online_cached",
      chunkCount: 20,
      recipeCount: 4,
      providerMode: "HYBRID",
      hasApiKey: false,
      communityOnline: true,
      remainingQuota: 19,
      dailyQuotaLimit: 25,
      quotaUnlimited: false,
    });
    fixture.detectChanges();
    const strip = fixture.nativeElement.querySelector(
      "#assistant-status-strip",
    ) as HTMLElement;
    expect(strip.getAttribute("data-status-tone")).toBe("online");
    expect(strip.textContent).toContain(
      "ASSISTANT_STATUS_HYBRID_QUOTA:remaining=19,limit=25",
    );

    assistant.status.set({
      ...assistant.status()!,
      remainingQuota: null,
      dailyQuotaLimit: null,
      quotaUnlimited: true,
    });
    fixture.detectChanges();
    expect(strip.getAttribute("data-status-tone")).toBe("online");
    expect(strip.textContent).toContain("ASSISTANT_STATUS_HYBRID_UNLIMITED");

    assistant.status.set({
      ...assistant.status()!,
      remainingQuota: 0,
      dailyQuotaLimit: 25,
      quotaUnlimited: false,
    });
    fixture.detectChanges();
    expect(strip.getAttribute("data-status-tone")).toBe("limited");
    expect(strip.textContent).toContain(
      "ASSISTANT_STATUS_HYBRID_LIMIT_REACHED",
    );

    assistant.status.set({
      ...assistant.status()!,
      communityOnline: false,
    });
    fixture.detectChanges();
    expect(strip.getAttribute("data-status-tone")).toBe("offline");
    expect(strip.textContent).toContain("ASSISTANT_STATUS_OFFLINE_LOCAL");
  });

  it("scrolls to keep the question and top of a new answer in view, or top of answer when question is tall", () => {
    assistant.isOpen.set(true);
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector(
      "#assistant-messages",
    ) as HTMLDivElement;
    container.style.height = "220px";
    container.style.maxHeight = "220px";
    container.style.overflowY = "auto";
    container.style.display = "block";

    const longBody = Array.from(
      { length: 24 },
      (_, idx) =>
        `Detailed explanation line ${idx + 1} for scroll verification.`,
    ).join("\n");

    assistant.messages.set([
      { id: "old-u", role: "user", text: "Earlier question 1" },
      { id: "old-a", role: "assistant", text: longBody },
      { id: "u-now", role: "user", text: "How does drift time work?" },
      { id: "a-now", role: "assistant", text: longBody },
    ]);
    fixture.detectChanges();
    container.scrollTop = 0;

    component.scrollMessagesIntoView();

    const msgNodes = container.querySelectorAll<HTMLElement>(".assistant-msg");
    const qEl = msgNodes[msgNodes.length - 2];
    const aEl = msgNodes[msgNodes.length - 1];
    const cRect = container.getBoundingClientRect();
    const qTop = qEl.getBoundingClientRect().top - cRect.top;
    const aTop = aEl.getBoundingClientRect().top - cRect.top;
    expect(container.scrollTop).toBeGreaterThan(0);
    expect(qTop).toBeGreaterThanOrEqual(0);
    expect(aTop).toBeGreaterThan(qTop);
    expect(aTop).toBeLessThan(container.clientHeight);

    // Huge question (>60% height): scroll straight to top of the answer
    const hugeQuestion = Array.from(
      { length: 18 },
      (_, idx) => `Long question line ${idx + 1}`,
    ).join("\n");
    assistant.messages.set([
      { id: "old-u", role: "user", text: "Earlier question 1" },
      { id: "old-a", role: "assistant", text: longBody },
      { id: "u-huge", role: "user", text: hugeQuestion },
      { id: "a-huge", role: "assistant", text: longBody },
    ]);
    fixture.detectChanges();
    container.scrollTop = 0;

    component.scrollMessagesIntoView();

    const updatedNodes =
      container.querySelectorAll<HTMLElement>(".assistant-msg");
    const hugeAnswerEl = updatedNodes[updatedNodes.length - 1];
    const aAfterRect = hugeAnswerEl.getBoundingClientRect();
    const cAfterRect = container.getBoundingClientRect();
    expect(Math.abs(aAfterRect.top - cAfterRect.top - 12)).toBeLessThanOrEqual(
      2,
    );
  });

  it("renders Start Guided Tour button instead of Show me where for fullTour responses when a tour exists", () => {
    const startTourSpy = spyOn(assistant, "startFullTour").and.returnValue(
      true,
    );
    assistant.registerContext({
      page: "track-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      getHelpSteps: () => [{ title: "Welcome", content: "Overview" }],
    });
    assistant.isOpen.set(true);
    assistant.messages.set([
      { id: "u1", role: "user", text: "How does the track editor work?" },
      {
        id: "a1",
        role: "assistant",
        query: "How does the track editor work?",
        text: "Track Editor overview.",
        fullTour: true,
        helpStepIds: [],
      },
    ]);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll(".action-chip-btn"),
    ) as HTMLButtonElement[];
    expect(buttons.length).toBe(1);
    expect(buttons[0].textContent).toContain("ASSISTANT_START_GUIDED_TOUR");
    expect(buttons[0].textContent).not.toContain("ASSISTANT_SHOW_IN_UI");

    buttons[0].click();
    expect(startTourSpy).toHaveBeenCalled();

    // Hides tour button completely if page has no tour
    assistant.unregisterContext("track-editor");
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelectorAll(".action-chip-btn").length,
    ).toBe(0);
  });

  it("renders rating controls on non-error assistant responses and shows report chip when rated down", () => {
    const rateSpy = spyOn(assistant, "rateMessage").and.callThrough();
    const reportSpy = spyOn(assistant, "reportUnhelpfulMessage");

    assistant.isOpen.set(true);
    assistant.messages.set([
      {
        id: "a-ok",
        role: "assistant",
        query: "Q?",
        text: "Helpful answer",
        modeUsed: "HYBRID",
      },
      {
        id: "a-err",
        role: "assistant",
        text: "Error response",
        modeUsed: "ERROR",
      },
    ]);
    fixture.detectChanges();

    const rateControls = fixture.nativeElement.querySelectorAll(
      ".msg-rating-controls",
    );
    expect(rateControls.length).toBe(1);

    const upBtn = fixture.nativeElement.querySelector(
      ".rate-btn.up",
    ) as HTMLButtonElement;
    const downBtn = fixture.nativeElement.querySelector(
      ".rate-btn.down",
    ) as HTMLButtonElement;
    expect(upBtn).toBeTruthy();
    expect(downBtn).toBeTruthy();

    upBtn.click();
    fixture.detectChanges();
    expect(rateSpy).toHaveBeenCalledWith("a-ok", "up");
    expect(upBtn.classList.contains("active")).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".action-chip-btn.danger-chip"),
    ).toBeNull();

    downBtn.click();
    fixture.detectChanges();
    expect(rateSpy).toHaveBeenCalledWith("a-ok", "down");
    expect(reportSpy).toHaveBeenCalledTimes(1);
    expect(downBtn.classList.contains("active")).toBeTrue();
    const reportChip = fixture.nativeElement.querySelector(
      ".action-chip-btn.danger-chip",
    ) as HTMLButtonElement;
    expect(reportChip).toBeTruthy();
    expect(reportChip.textContent).toContain("ASSISTANT_REPORT_RESPONSE_ISSUE");
  });
});

describe("AssistantDrawerComponent guided setup", () => {
  let fixture: ComponentFixture<AssistantDrawerComponent>;
  let component: AssistantDrawerComponent;
  let assistant: AssistantService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistantDrawerComponent, NoopAnimationsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DataService, useValue: { baseUrl: "" } },
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string) => k,
            getCurrentLanguageValue: () => "en",
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AssistantDrawerComponent);
    component = fixture.componentInstance;
    assistant = TestBed.inject(AssistantService);
    assistant.registerContext({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      startReview: () => {},
    });
    assistant.isOpen.set(true);
  });

  afterEach(() => {
    component.guided.cancel();
    component.guided.resetSuggestions();
    localStorage.removeItem("rcai.assistant.suggestGuidedSetups");
    component.guided.suggestionsEnabled.set(true);
  });

  it("shows the guided chip first and starts the race setup from it", () => {
    fixture.detectChanges();
    const chip = fixture.nativeElement.querySelector(
      '.guided-chip[data-flow="race"]',
    ) as HTMLButtonElement;
    expect(chip.textContent).toContain("ASSISTANT_GUIDE_START_RACE");
    chip.click();
    fixture.detectChanges();
    expect(component.guided.flow()).toBe("race");
    expect(
      fixture.nativeElement.querySelector("#assistant-guided-setup"),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector(".assistant-empty")).toBeNull();
  });

  it("offers the track and lap counter setups on the track editor", () => {
    assistant.registerContext({
      page: "track-editor",
      getEditorState: () => ({}),
      allowedFields: [],
    });
    expect(component.getGuidedChips().map((c) => c.flow)).toEqual([
      "track",
      "hardware",
      "laps",
    ]);
  });

  it("offers the season and team walkthroughs on their pages", () => {
    const pages: [string, GuidedFlowId][] = [
      ["season-editor", "season"],
      ["team-editor", "team"],
    ];
    for (const [page, flow] of pages) {
      assistant.registerContext({
        page,
        getEditorState: () => ({}),
        allowedFields: [],
      });
      expect(component.getGuidedChips().map((c) => c.flow)).toEqual([flow]);
    }
    assistant.registerContext({
      page: "raceday-setup",
      getEditorState: () => ({}),
      allowedFields: [],
    });
    expect(component.getGuidedChips().map((c) => c.flow)).toEqual([
      "race",
      "firstnight",
    ]);
  });

  it("offers the slotcar setup on the slotcar editor", () => {
    assistant.registerContext({
      page: "car-editor",
      getEditorState: () => ({}),
      allowedFields: [],
    });
    expect(component.getGuidedChips()).toEqual([
      { flow: "car", labelKey: "ASSISTANT_GUIDE_START_CAR" },
    ]);
  });

  it("answers a typed set-up request with the guided setup instead of the AI", async () => {
    const askSpy = spyOn(assistant, "ask").and.resolveTo();
    component.questionInput = "I want to set up a new race";
    await component.sendQuestion();
    expect(askSpy).not.toHaveBeenCalled();
    expect(component.guided.flow()).toBe("race");
    expect(assistant.messages().at(-1)?.text).toBe(
      "I want to set up a new race",
    );
    expect(component.questionInput).toBe("");
  });

  it("still sends questions and quick prompts to the AI", async () => {
    const askSpy = spyOn(assistant, "ask").and.resolveTo();
    component.questionInput = "How do I set up a new race?";
    await component.sendQuestion();
    await component.sendQuestion("Set up a new race");
    expect(askSpy).toHaveBeenCalledTimes(2);
    expect(component.guided.isActive()).toBeFalse();
  });

  it("offers the guided setup under an AI answer to a set-up question", () => {
    assistant.messages.set([
      { id: "u1", role: "user", text: "How do I set up a new race?" },
      {
        id: "a1",
        role: "assistant",
        query: "How do I set up a new race?",
        text: "Open the Race Editor and press Add.",
        modeUsed: "HYBRID",
      },
    ]);
    fixture.detectChanges();
    const offer = fixture.nativeElement.querySelector(
      ".guided-offer-btn",
    ) as HTMLButtonElement;
    expect(offer.textContent).toContain("ASSISTANT_GUIDE_OFFER");
    offer.click();
    fixture.detectChanges();
    expect(component.guided.flow()).toBe("race");
    expect(fixture.nativeElement.querySelector(".guided-offer-btn")).toBeNull();
  });

  it("does not offer it for other answers, errors or answers with changes", () => {
    const base = { id: "a", role: "assistant" as const, text: "x" };
    expect(
      component.getGuidedOffer({ ...base, query: "How does drift time work?" }),
    ).toBeNull();
    expect(
      component.getGuidedOffer({
        ...base,
        query: "Create a race",
        modeUsed: "ERROR",
      }),
    ).toBeNull();
    expect(
      component.getGuidedOffer({
        ...base,
        query: "Create a race with 10 minute heats",
        proposedChanges: [{ path: "name", value: "x" }],
      }),
    ).toBeNull();
    expect(
      component.getGuidedOffer({
        id: "u",
        role: "user",
        text: "Create a race",
      }),
    ).toBeNull();
    const track = { ...base, id: "t1", query: "How do I set up my track?" };
    assistant.messages.set([track]);
    expect(component.getGuidedOffer(track)).toBe("track");
  });

  it("sends a typed request to the AI once that setup was stopped", async () => {
    const askSpy = spyOn(assistant, "ask").and.resolveTo();
    component.questionInput = "I want to set up a new race";
    await component.sendQuestion();
    component.guided.stop();
    component.questionInput = "I want to set up a new race";
    await component.sendQuestion();
    expect(askSpy).toHaveBeenCalledWith("I want to set up a new race", false);
    expect(component.guided.isActive()).toBeFalse();
  });

  it("offers each setup once per chat and not after it was stopped", () => {
    const answer = (id: string) => ({
      id,
      role: "assistant" as const,
      query: "How do I set up a new race?",
      text: "x",
    });
    assistant.messages.set([answer("a1"), answer("a2")]);
    expect(component.getGuidedOffer(answer("a1"))).toBe("race");
    expect(component.getGuidedOffer(answer("a2"))).toBeNull();
    component.guided.start("race");
    component.guided.stop();
    expect(component.getGuidedOffer(answer("a1"))).toBeNull();
    component.clearChat();
    expect(assistant.messages()).toEqual([]);
    expect(component.guided.canSuggest("race")).toBeTrue();
  });

  it("suggests nothing by itself when the switch is off", async () => {
    const askSpy = spyOn(assistant, "ask").and.resolveTo();
    component.guided.setSuggestionsEnabled(false);
    component.questionInput = "I want to set up a new race";
    await component.sendQuestion();
    expect(askSpy).toHaveBeenCalled();
    const answer = {
      id: "a1",
      role: "assistant" as const,
      query: "How do I set up a new race?",
      text: "x",
    };
    assistant.messages.set([answer]);
    expect(component.getGuidedOffer(answer)).toBeNull();
    // The chips stay: they only start a setup when someone taps them.
    assistant.messages.set([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector(".guided-chip")).not.toBeNull();
  });

  it("shows and saves the suggestions switch in the settings", async () => {
    spyOn(assistant, "loadSettings").and.resolveTo();
    spyOn(assistant, "loadStatus").and.resolveTo();
    spyOn(assistant, "saveSettings").and.resolveTo(true);
    await component.toggleSettings();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector("#assistant-suggest-guided"),
    ).not.toBeNull();
    expect(component.suggestGuided).toBeTrue();
    component.suggestGuided = false;
    await component.onSaveSettings();
    expect(component.guided.suggestionsEnabled()).toBeFalse();
  });

  it("scrolls to the guided card while it is open", () => {
    component.guided.start("race");
    fixture.detectChanges();
    expect(() => component.scrollMessagesIntoView()).not.toThrow();
  });
});
