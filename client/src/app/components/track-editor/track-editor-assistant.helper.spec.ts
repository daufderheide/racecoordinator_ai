import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";

import {
  beginTrackDiffReview,
  buildTrackEditorContext,
  cancelTrackDiffReview,
  finishTrackDiffReview,
} from "./track-editor-assistant.helper";

describe("track-editor-assistant.helper", () => {
  it("reviews track scale and lanes and applies accepted changes on finish", () => {
    const captureSpy = jasmine.createSpy("captureState");
    const trackDiffSpy = jasmine.createSpy("trackDiffReviewCompleted");
    const host: any = {
      editingTrack: { entity_id: "t1", name: "Old Track" },
      trackName: "Old Track",
      numTrackSections: 100,
      trackScale: 1.0,
      lanes: [],
      arduinoConfigs: [],
      phidgetConfigs: [],
      isEditMode: false,
      sectionsExpanded: { lanes: false, interfaces: false },
      diffReview: new DiffReviewController(),
      assistantService: { trackDiffReviewCompleted: trackDiffSpy },
      getHelpSteps: () => [],
      captureState: captureSpy,
    };

    const ctx = buildTrackEditorContext(host);
    expect(ctx.page).toBe("track-editor");

    const started = beginTrackDiffReview(host, [
      { path: "track_scale", value: 0.03125, reason: "1:32 scale" },
      {
        path: "lanes",
        value: [
          {
            foreground_color: "#fff",
            background_color: "#ef4444",
            length: 100,
          },
          {
            foreground_color: "#000",
            background_color: "#eab308",
            length: 100,
          },
        ],
        reason: "2 club lanes",
      },
    ]);

    expect(started).toBeTrue();
    expect(host.sectionsExpanded.lanes).toBeTrue();
    expect(host.diffReview.hasSection("lane-editor-section")).toBeTrue();
    expect(host.diffReview.hasSection("interface-list-section")).toBeFalse();

    host.diffReview.acceptAll();
    finishTrackDiffReview(host);

    expect(host.isEditMode).toBeTrue();
    expect(host.trackScale).toBe(0.03125);
    expect(host.lanes.length).toBe(2);
    expect(captureSpy).toHaveBeenCalledTimes(1);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "track-editor",
      "applied",
      2,
      2,
      0,
    );

    beginTrackDiffReview(host, [{ path: "name", value: "New Track" }]);
    cancelTrackDiffReview(host);
    expect(trackDiffSpy).toHaveBeenCalledWith(
      "track-editor",
      "cancelled",
      1,
      0,
      0,
    );
  });
});
