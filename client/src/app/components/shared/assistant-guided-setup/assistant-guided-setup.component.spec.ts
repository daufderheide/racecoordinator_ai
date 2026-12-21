import { signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import {
  AssistantEditorContext,
  AssistantService,
} from "@app/services/assistant.service";
import { AssistantGuidedSetupService } from "@app/services/assistant-guided-setup.service";
import { TranslationService } from "@app/services/translation.service";

import { AssistantGuidedSetupComponent } from "./assistant-guided-setup.component";

describe("AssistantGuidedSetupComponent", () => {
  let fixture: ComponentFixture<AssistantGuidedSetupComponent>;
  let guided: AssistantGuidedSetupService;
  let assistant: jasmine.SpyObj<AssistantService>;
  const ctx = signal<AssistantEditorContext | null>(null);

  const el = (sel: string) =>
    fixture.nativeElement.querySelector(sel) as HTMLElement | null;

  beforeEach(async () => {
    ctx.set({
      page: "race-editor",
      getEditorState: () => ({}),
      allowedFields: [],
      startReview: () => {},
    });
    assistant = Object.assign(
      jasmine.createSpyObj("AssistantService", [
        "getActivePage",
        "open",
        "canReviewChanges",
        "startDiffReview",
        "navigateToPage",
        "showInUi",
        "ask",
      ]),
      { activeContext: ctx, messages: signal<any[]>([]) },
    );
    assistant.getActivePage.and.callFake(() => ctx()?.page || "home");
    assistant.canReviewChanges.and.returnValue(true);
    const router = jasmine.createSpyObj("Router", ["navigateByUrl"]);
    router.navigateByUrl.and.resolveTo(true);

    await TestBed.configureTestingModule({
      imports: [AssistantGuidedSetupComponent],
      providers: [
        { provide: AssistantService, useValue: assistant },
        { provide: Router, useValue: router },
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string, p?: Record<string, any>) =>
              p ? `${k}:${JSON.stringify(p)}` : k,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssistantGuidedSetupComponent);
    guided = TestBed.inject(AssistantGuidedSetupService);
  });

  it("renders nothing when no setup is running", () => {
    fixture.detectChanges();
    expect(el("#assistant-guided-setup")).toBeNull();
  });

  it("shows the first question with progress and options", () => {
    guided.start("race");
    fixture.detectChanges();
    expect(el(".guided-title")?.textContent).toContain(
      "ASSISTANT_GUIDE_KIND_TITLE",
    );
    expect(el(".guided-progress-text")?.textContent).toContain('"step":1');
    expect(fixture.componentInstance.progressPercent()).toBe(17);
    expect(el("#assistant-guided-back")).toBeNull();
    const next = el("#assistant-guided-next") as HTMLButtonElement;
    expect(next.disabled).toBeTrue();

    (el('[data-option="club"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el('[data-option="club"]')?.classList).toContain("selected");
    expect(el('[data-option="club"]')?.getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(next.disabled).toBeFalse();
    next.click();
    fixture.detectChanges();
    expect(el(".guided-suggested")).not.toBeNull();
    expect(el("#assistant-guided-back")).not.toBeNull();
  });

  it("switches toggles, edits the name and opens the review", () => {
    guided.start("race");
    guided.choose("practice");
    guided.next();
    guided.choose("sessions");
    guided.next();
    guided.choose("T5");
    guided.next();
    fixture.detectChanges();
    const fuel = el('[data-option="autonext"]') as HTMLButtonElement;
    expect(fuel.getAttribute("role")).toBe("switch");
    expect(fuel.textContent).toContain("ASSISTANT_GUIDE_OFF");
    fuel.click();
    fixture.detectChanges();
    expect(fuel.textContent).toContain("ASSISTANT_GUIDE_ON");

    (el("#assistant-guided-next") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el("#assistant-guided-next")?.textContent).toContain(
      "ASSISTANT_GUIDE_SHOW_SUMMARY",
    );
    fixture.componentInstance.onNameChange("Free run");
    (el("#assistant-guided-next") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el(".guided-summary")?.textContent).toContain("Free run");
    expect(el(".guided-progress")).toBeNull();

    (el("#assistant-guided-review") as HTMLButtonElement).click();
    expect(assistant.startDiffReview).toHaveBeenCalled();
  });

  it("offers to open the right editor when the summary is on another page", () => {
    guided.start("race");
    guided.choose("practice");
    guided.next();
    guided.choose("sessions");
    guided.next();
    guided.choose("T5");
    guided.next();
    guided.next();
    guided.next();
    ctx.set({
      page: "driver-editor",
      getEditorState: () => ({}),
      allowedFields: [],
    });
    fixture.detectChanges();
    expect(el(".guided-wrong-page")).not.toBeNull();
    (el("#assistant-guided-open-page") as HTMLButtonElement).click();
    expect(assistant.navigateToPage).toHaveBeenCalledWith("/race-editor");
  });

  it("shows walkthrough steps with Show me buttons and a Done button", () => {
    ctx.set({
      page: "track-editor",
      getEditorState: () => ({}),
      allowedFields: [],
    });
    guided.start("hardware");
    guided.choose("phidget");
    guided.next();
    fixture.detectChanges();
    const items = fixture.nativeElement.querySelectorAll(".guided-step-item");
    expect(items.length).toBe(5);
    const showMe = el(
      '.guided-show-me[data-target="phidget-main-config-0"]',
    ) as HTMLButtonElement;
    assistant.showInUi.and.returnValue(false);
    showMe.click();
    fixture.detectChanges();
    expect(assistant.showInUi).toHaveBeenCalledWith(["phidget-main-config-0"]);
    expect(el(".guided-wrong-page")).not.toBeNull();
    assistant.showInUi.and.returnValue(true);
    showMe.click();
    fixture.detectChanges();
    expect(el(".guided-wrong-page")).toBeNull();
    (el("#assistant-guided-done") as HTMLButtonElement).click();
    expect(guided.isActive()).toBeFalse();
  });

  it("shows setup and page buttons in the first race night walkthrough", () => {
    ctx.set({ page: "home", getEditorState: () => ({}), allowedFields: [] });
    guided.start("firstnight");
    fixture.detectChanges();
    expect(el(".guided-progress")).toBeNull();
    (
      el('.guided-show-me[data-route="/driver-editor"]') as HTMLButtonElement
    ).click();
    expect(assistant.navigateToPage).toHaveBeenCalledWith("/driver-editor");
    (el('.guided-show-me[data-flow="race"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(guided.flow()).toBe("race");
  });

  it("offers to just answer a typed request on the first step only", () => {
    guided.start("race", "Create a race");
    fixture.detectChanges();
    const btn = el("#assistant-guided-ask-instead") as HTMLButtonElement;
    expect(btn.textContent).toContain("ASSISTANT_GUIDE_ASK_INSTEAD");
    guided.choose("club");
    guided.next();
    fixture.detectChanges();
    expect(el("#assistant-guided-ask-instead")).toBeNull();
    guided.back();
    fixture.detectChanges();
    (el("#assistant-guided-ask-instead") as HTMLButtonElement).click();
    expect(assistant.ask).toHaveBeenCalledWith("Create a race");
    guided.start("race");
    fixture.detectChanges();
    expect(el("#assistant-guided-ask-instead")).toBeNull();
  });

  it("stops the setup", () => {
    guided.start("race");
    fixture.detectChanges();
    (el("#assistant-guided-stop") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(guided.isActive()).toBeFalse();
    expect(guided.canSuggest("race")).toBeFalse();
    expect(el("#assistant-guided-setup")).toBeNull();
    fixture.componentInstance.openEditor();
    expect(assistant.navigateToPage).not.toHaveBeenCalled();
  });
});
