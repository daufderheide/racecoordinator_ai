import { signal, WritableSignal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";

import {
  AssistantEditorContext,
  AssistantService,
  ProposedChange,
} from "./assistant.service";
import { AssistantGuidedSetupService } from "./assistant-guided-setup.service";
import { TranslationService } from "./translation.service";

describe("AssistantGuidedSetupService", () => {
  let service: AssistantGuidedSetupService;
  let assistant: jasmine.SpyObj<AssistantService> & {
    activeContext: WritableSignal<AssistantEditorContext | null>;
  };
  let router: jasmine.SpyObj<Router>;

  function context(
    page: string,
    state: Record<string, any> = {},
    filter?: (
      c: ProposedChange[],
      o?: { createNew?: boolean },
    ) => ProposedChange[],
  ): AssistantEditorContext {
    return {
      page,
      getEditorState: () => state,
      allowedFields: [],
      filterProposedChanges: filter,
      startReview: () => {},
    };
  }

  beforeEach(() => {
    const ctxSignal = signal<AssistantEditorContext | null>(null);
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
      { activeContext: ctxSignal, messages: signal<any[]>([]) },
    );
    assistant.getActivePage.and.callFake(() => ctxSignal()?.page || "home");
    assistant.canReviewChanges.and.returnValue(true);
    router = jasmine.createSpyObj("Router", ["navigateByUrl"]);
    router.navigateByUrl.and.resolveTo(true);

    TestBed.configureTestingModule({
      providers: [
        { provide: AssistantService, useValue: assistant },
        { provide: Router, useValue: router },
        {
          provide: TranslationService,
          useValue: { translate: (k: string) => `t:${k}` },
        },
      ],
    });
    service = TestBed.inject(AssistantGuidedSetupService);
  });

  it("starts on the right page without navigating", () => {
    assistant.activeContext.set(context("race-editor"));
    service.start("race");
    expect(service.isActive()).toBeTrue();
    expect(service.step()?.id).toBe("kind");
    expect(service.questionCount()).toBe(6);
    expect(service.canGoNext()).toBeFalse();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(service.onRightPage()).toBeTrue();
  });

  it("opens the editor first when another page is open", async () => {
    assistant.activeContext.set(context("driver-editor"));
    service.start("race");
    expect(router.navigateByUrl).toHaveBeenCalledWith("/race-editor");
    await Promise.resolve();
    await Promise.resolve();
    expect(assistant.open).toHaveBeenCalled();
    expect(service.onRightPage()).toBeFalse();
  });

  it("walks through a race and opens the review for a new race", () => {
    const filter = jasmine
      .createSpy("filter")
      .and.callFake((c: ProposedChange[]) =>
        c.filter((x) => x.path !== "min_lap_time"),
      );
    assistant.activeContext.set(context("race-editor", {}, filter));
    service.start("race");
    service.choose("club");
    expect(service.isSelected("club")).toBeTrue();
    service.next();
    expect(service.step()?.id).toBe("end");
    expect(service.isSelected("T5")).toBeTrue();
    service.choose("T10");
    service.next();
    service.next();
    expect(service.step()?.id).toBe("groups");
    service.next();
    expect(service.step()?.id).toBe("extras");
    service.toggle("fuel");
    expect(service.isSelected("fuel")).toBeTrue();
    service.next();
    expect(service.step()?.id).toBe("fuellaps");
    for (let i = 0; i < 4; i++) service.next();
    expect(service.step()?.id).toBe("name");
    expect(service.nameInput()).toBe("t:ASSISTANT_GUIDE_KIND_CLUB");
    service.nameInput.set("Tuesday");
    service.next();
    expect(service.step()?.kind).toBe("summary");
    expect(service.summary()[0].value).toBe("Tuesday");

    expect(service.finish()).toBeTrue();
    expect(filter).toHaveBeenCalledWith(jasmine.any(Array), {
      createNew: true,
    });
    const [changes, createNew] =
      assistant.startDiffReview.calls.mostRecent().args;
    expect(createNew).toBeTrue();
    expect(
      changes.find((c) => c.path === "heat_scoring.finish_value")?.value,
    ).toBe(600);
    expect(
      changes.find((c) => c.path === "fuel_options.enabled")?.value,
    ).toBeTrue();
    expect(changes.some((c) => c.path === "min_lap_time")).toBeFalse();
    expect(changes[0].reason).toBe("t:ASSISTANT_GUIDE_REASON");
    expect(service.isActive()).toBeFalse();
  });

  it("goes back and clears the typed name when the kind changes", () => {
    assistant.activeContext.set(context("race-editor"));
    service.start("race");
    service.choose("practice");
    service.next();
    expect(service.step()?.id).toBe("extras");
    service.back();
    expect(service.step()?.id).toBe("kind");
    service.back();
    expect(service.stepIndex()).toBe(0);
    service.nameInput.set("Old");
    service.choose("fun");
    expect(service.nameInput()).toBe("");
  });

  it("changes the open track when chosen, keeping its name", () => {
    assistant.activeContext.set(
      context("track-editor", {
        name: "Home",
        lanes: [
          {
            entity_id: "x",
            foreground_color: "#000",
            background_color: "#fff",
          },
        ],
      }),
    );
    service.start("track");
    expect(service.step()?.id).toBe("target");
    expect(service.canGoNext()).toBeFalse();
    service.choose("current");
    service.next();
    service.next();
    service.next();
    service.choose("unknown");
    service.next();
    expect(service.nameInput()).toBe("Home");
    service.next();
    expect(service.finish()).toBeTrue();
    const [changes, createNew] =
      assistant.startDiffReview.calls.mostRecent().args;
    expect(createNew).toBeFalse();
    expect(changes.find((c) => c.path === "lanes")?.value[0].entity_id).toBe(
      "x",
    );
  });

  it("names a new track with the default track name", () => {
    assistant.activeContext.set(context("track-editor", {}));
    service.start("track");
    expect(service.step()?.id).toBe("lanes");
    service.next();
    service.next();
    expect(service.canGoNext()).toBeFalse();
    service.choose("15");
    service.next();
    expect(service.nameInput()).toBe("t:ASSISTANT_GUIDE_DEFAULT_TRACK_NAME");
  });

  it("walks through a slotcar and opens the review for a new car", () => {
    assistant.activeContext.set(context("car-editor"));
    service.start("car");
    service.choose("NSR");
    service.next();
    service.next();
    service.choose("rally");
    service.next();
    service.choose("stock");
    service.next();
    expect(service.nameInput()).toBe("NSR t:ASSISTANT_GUIDE_CARCLASS_RALLY");
    service.next();
    expect(service.finish()).toBeTrue();
    const [changes, createNew] =
      assistant.startDiffReview.calls.mostRecent().args;
    expect(createNew).toBeTrue();
    expect(changes.find((c) => c.path === "brand")?.value).toBe("NSR");
    expect(changes.find((c) => c.path === "carClass")?.value).toBe(
      "t:ASSISTANT_GUIDE_CARCLASS_RALLY",
    );
  });

  it("names an unknown car with the default car name", () => {
    assistant.activeContext.set(context("car-editor"));
    service.start("car");
    service.choose("other");
    service.next();
    service.next();
    service.choose("other");
    service.next();
    service.choose("modified");
    service.next();
    expect(service.nameInput()).toBe("t:ASSISTANT_GUIDE_DEFAULT_CAR_NAME");
  });

  it("runs the lap counter walkthrough without a review and highlights steps", () => {
    assistant.activeContext.set(context("track-editor", { name: "Home" }));
    (assistant as any).showInUi = jasmine
      .createSpy("showInUi")
      .and.returnValue(true);
    service.start("hardware");
    service.choose("arduino");
    service.next();
    expect(service.step()?.kind).toBe("steps");
    expect(service.showMe("interface-list-section")).toBeTrue();
    expect((assistant as any).showInUi).toHaveBeenCalledWith([
      "interface-list-section",
    ]);
    expect(service.showMe(undefined)).toBeFalse();
    expect(service.finish()).toBeFalse();
    expect(assistant.startDiffReview).not.toHaveBeenCalled();
  });

  it("runs walkthrough buttons: other setups, pages and highlights", () => {
    assistant.activeContext.set(context("home"));
    assistant.showInUi.and.returnValue(false);
    service.start("firstnight");
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(service.onRightPage()).toBeTrue();
    expect(
      service.runInstruction({ textKey: "x", route: "/driver-editor" }),
    ).toBeTrue();
    expect(assistant.navigateToPage).toHaveBeenCalledWith("/driver-editor");
    expect(
      service.runInstruction({ textKey: "x", target: "season-name" }),
    ).toBeFalse();
    expect(service.runInstruction({ textKey: "x", flow: "track" })).toBeTrue();
    expect(service.flow()).toBe("track");
    expect(router.navigateByUrl).toHaveBeenCalledWith("/track-editor");
  });

  it("adds the fuel questions to the race when fuel is switched on", () => {
    assistant.activeContext.set(context("race-editor"));
    service.start("race");
    service.choose("club");
    for (let i = 0; i < 4; i++) service.next();
    expect(service.step()?.id).toBe("extras");
    service.toggle("fuel");
    service.next();
    expect(service.step()?.id).toBe("fuellaps");
    expect(service.isSelected("20")).toBeTrue();
  });

  describe("not pushing setups people don't want", () => {
    afterEach(() =>
      localStorage.removeItem("rcai.assistant.suggestGuidedSetups"),
    );

    it("remembers a stopped setup until the chat is cleared", () => {
      assistant.activeContext.set(context("race-editor"));
      service.start("race");
      expect(service.canSuggest("race")).toBeTrue();
      service.stop();
      expect(service.isActive()).toBeFalse();
      expect(service.canSuggest("race")).toBeFalse();
      expect(service.canSuggest("track")).toBeTrue();
      service.start("race");
      service.stop();
      expect(service.declined()).toEqual(["race"]);
      service.resetSuggestions();
      expect(service.canSuggest("race")).toBeTrue();
    });

    it("does not count finishing a walkthrough as stopping it", () => {
      assistant.activeContext.set(context("track-editor", {}));
      service.start("hardware");
      service.cancel();
      expect(service.canSuggest("hardware")).toBeTrue();
    });

    it("sends the typed request to the AI instead", () => {
      assistant.activeContext.set(context("race-editor"));
      (assistant as any).messages.set([
        { id: "guided-1", role: "user", text: "Create a race" },
      ]);
      service.start("race", " Create a race ");
      expect(service.startedFrom()).toBe("Create a race");
      service.askInstead();
      expect(assistant.ask).toHaveBeenCalledWith("Create a race");
      expect((assistant as any).messages()).toEqual([]);
      expect(service.canSuggest("race")).toBeFalse();
      expect(service.startedFrom()).toBeNull();
    });

    it("keeps other messages and does nothing more without typed text", () => {
      (assistant as any).messages.set([
        { id: "msg-1", role: "user", text: "Create a race" },
      ]);
      service.start("race", "Create a race");
      service.askInstead();
      expect((assistant as any).messages().length).toBe(1);
      assistant.ask.calls.reset();
      service.start("race");
      service.askInstead();
      expect(assistant.ask).not.toHaveBeenCalled();
    });

    it("can switch suggestions off and remembers that", () => {
      service.setSuggestionsEnabled(false);
      expect(service.canSuggest("race")).toBeFalse();
      expect(localStorage.getItem("rcai.assistant.suggestGuidedSetups")).toBe(
        "0",
      );
      service.setSuggestionsEnabled(true);
      expect(service.canSuggest("race")).toBeTrue();
    });
  });

  it("does not finish on the wrong page or without a reviewable change", () => {
    assistant.activeContext.set(context("driver-editor"));
    service.start("race");
    expect(service.finish()).toBeFalse();
    assistant.activeContext.set(context("race-editor"));
    assistant.canReviewChanges.and.returnValue(false);
    expect(service.finish()).toBeFalse();
    expect(assistant.startDiffReview).not.toHaveBeenCalled();
  });

  it("ignores actions when no flow is running", () => {
    service.choose("club");
    service.toggle("fuel");
    service.next();
    expect(service.isSelected("club")).toBeFalse();
    expect(service.summary()).toEqual([]);
    expect(service.finish()).toBeFalse();
    service.cancel();
    expect(service.isActive()).toBeFalse();
  });
});
