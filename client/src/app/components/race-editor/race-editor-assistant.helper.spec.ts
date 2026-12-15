import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";

import {
  beginRaceDiffReview,
  buildRaceEditorContext,
  buildRaceUiTargets,
  cancelRaceDiffReview,
  finishRaceDiffReview,
  resolveRaceHelpSteps,
} from "./race-editor-assistant.helper";

describe("race-editor-assistant.helper", () => {
  it("enters diff-only review mode, expands sections, and applies only accepted changes onto UndoManager", () => {
    const captureSpy = jasmine.createSpy("captureState");
    const trackDiffSpy = jasmine.createSpy("trackDiffReviewCompleted");
    const host: any = {
      editingRace: {
        name: "Club Race",
        practice: false,
        heat_scoring: { finish_method: "Lap", finish_value: 15 },
      },
      isEditMode: false,
      sectionsExpanded: {
        general: false,
        heats: false,
        start_method: false,
        scoring: false,
        fuel_analog: false,
      },
      diffReview: new DiffReviewController(),
      assistantService: { trackDiffReviewCompleted: trackDiffSpy },
      getHelpSteps: () => [],
      captureState: captureSpy,
    };

    const ctx = buildRaceEditorContext(host);
    expect(ctx.page).toBe("race-editor");

    const started = beginRaceDiffReview(host, [
      { path: "practice", value: true, reason: "Practice session" },
      { path: "heat_scoring.finish_method", value: "Timed", reason: "Timed" },
      { path: "heat_scoring.finish_value", value: 180, reason: "3 minutes" },
    ]);

    expect(started).toBeTrue();
    expect(host.diffReview.isReviewing).toBeTrue();
    expect(host.sectionsExpanded.scoring).toBeTrue();
    expect(host.diffReview.hasSection("scoring-section")).toBeTrue();
    expect(host.diffReview.hasSection("analog-fuel-section")).toBeFalse();

    host.diffReview.accept("heat_scoring.finish_method");
    host.diffReview.accept("heat_scoring.finish_value");
    host.diffReview.reject("practice");

    finishRaceDiffReview(host);

    expect(host.diffReview.isReviewing).toBeFalse();
    expect(host.isEditMode).toBeTrue();
    expect(host.editingRace.heat_scoring.finish_method).toBe("Timed");
    expect(host.editingRace.heat_scoring.finish_value).toBe(180);
    expect(host.editingRace.practice).toBeFalse();
    expect(captureSpy).toHaveBeenCalledTimes(1);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "race-editor",
      "applied",
      3,
      2,
      1,
    );

    beginRaceDiffReview(host, [{ path: "practice", value: true }]);
    cancelRaceDiffReview(host);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "race-editor",
      "cancelled",
      1,
      0,
      0,
    );
  });

  it("builds UI targets and resolves #drift-time-input directly while expanding general section", () => {
    const cdrSpy = jasmine.createSpy("detectChanges");
    const translationService: any = {
      translate: (key: string) => {
        const dict: Record<string, string> = {
          RE_DRIFT_TIME: "Drift Time",
          RE_GRP_LAP_FILTERS: "Lap Filters",
          RE_GENERAL_HEADER: "General",
        };
        return dict[key] || key;
      },
    };
    const host: any = {
      translationService,
      sectionsExpanded: { general: false, heats: false },
      nav: { activeSectionId: "heats-section", activeOptionId: null },
      cdr: { detectChanges: cdrSpy },
      getHelpSteps: () => [
        { title: "Welcome", content: "Intro" },
        {
          targetId: "general-section",
          selector: "#general-section",
          title: "General",
          content: "General section",
        },
      ],
    };

    const targets = buildRaceUiTargets(translationService);
    const driftTarget = targets.find((t) => t.id === "drift-time-input");
    expect(driftTarget).toBeDefined();
    expect(driftTarget?.path).toBe("drift_time");
    expect(driftTarget?.label).toBe("Drift Time");

    const steps = resolveRaceHelpSteps(host, ["drift-time-input"], {
      id: "m1",
      role: "assistant",
      text: "**Drift Time** keeps lanes alive briefly after heat end.",
    });
    expect(steps.length).toBe(1);
    expect(steps[0].selector).toBe("#drift-time-input");
    expect(steps[0].title).toBe("Drift Time");
    expect(steps[0].content).toContain("Drift Time keeps lanes alive");

    steps[0].onEnter?.();
    expect(host.sectionsExpanded.general).toBeTrue();
    expect(host.nav.activeSectionId).toBe("general-section");
    expect(host.nav.activeOptionId).toBe("drift-time-input");
    expect(cdrSpy).toHaveBeenCalled();

    // Unmatched / non-section step IDs never fall back to Welcome step 0
    expect(resolveRaceHelpSteps(host, ["nonexistent-id"]).length).toBe(0);

    // filterProposedChanges excludes no-ops so chat count equals diff review item count
    host.editingRace = {
      practice: false,
      heat_rotation_type: "RoundRobin",
      heat_scoring: { finish_method: "Timed", finish_value: 60 },
    };
    host.diffReview = new DiffReviewController();
    const ctx = buildRaceEditorContext(host);
    const filtered = ctx.filterProposedChanges!([
      { path: "practice", value: false },
      { path: "heat_rotation_type", value: "RoundRobin" },
      { path: "heat_scoring.finish_method", value: "Timed" },
      { path: "heat_scoring.finish_value", value: 180 },
    ]);
    expect(filtered.length).toBe(1);
    expect(filtered[0].path).toBe("heat_scoring.finish_value");
  });
});
