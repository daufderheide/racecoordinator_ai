import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { DataService } from "@app/data.service";
import { AssistantService } from "@app/services/assistant.service";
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
            translate: (k: string) => k,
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
    ).toBe("ASSISTANT_CREATE_NEW_PROPOSED_COUNT");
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
});
