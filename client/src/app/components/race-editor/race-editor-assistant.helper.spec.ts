import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";

import {
  beginRaceDiffReview,
  buildRaceEditorContext,
  cancelRaceDiffReview,
  finishRaceDiffReview,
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
});
