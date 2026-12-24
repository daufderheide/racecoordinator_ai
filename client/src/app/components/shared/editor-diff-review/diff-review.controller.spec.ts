import { DiffReviewController } from "./diff-review.controller";

describe("DiffReviewController", () => {
  const descriptors = {
    practice: { label: "Practice", sectionId: "general" },
    "heat_scoring.finish_value": {
      label: "Heat Finish Value",
      sectionId: "heats",
    },
    "fuel_options.enabled": { label: "Fuel Enabled", sectionId: "analog_fuel" },
  };

  it("filters to only changed fields and applies only accepted changes on finish", () => {
    const controller = new DiffReviewController();
    const state: Record<string, any> = {
      practice: false,
      "heat_scoring.finish_value": 15,
      "fuel_options.enabled": false,
    };

    const started = controller.beginReview(
      [
        { path: "practice", value: false, reason: "already false" },
        { path: "heat_scoring.finish_value", value: 180, reason: "3 minutes" },
        { path: "fuel_options.enabled", value: true, reason: "Enable fuel" },
      ],
      (path) => state[path],
      descriptors,
    );

    expect(started).toBeTrue();
    expect(controller.items.length).toBe(2);
    expect(controller.hasField("practice")).toBeFalse();
    expect(controller.hasField("heat_scoring.finish_value")).toBeTrue();
    expect(controller.hasSection("general")).toBeFalse();
    expect(controller.hasSection("heats")).toBeTrue();

    controller.accept("heat_scoring.finish_value");
    controller.reject("fuel_options.enabled");
    expect(controller.acceptedCount).toBe(1);
    expect(controller.rejectedCount).toBe(1);

    const accepted = controller.finishReview();
    expect(controller.isReviewing).toBeFalse();
    expect(accepted.length).toBe(1);
    expect(accepted[0].path).toBe("heat_scoring.finish_value");
    expect(accepted[0].proposedValue).toBe(180);
  });

  it("supports acceptAll, rejectAll, and cancelReview", () => {
    const controller = new DiffReviewController();
    controller.beginReview(
      [
        { path: "heat_scoring.finish_value", value: 180 },
        { path: "fuel_options.enabled", value: true },
      ],
      () => null,
      descriptors,
    );

    controller.acceptAll();
    expect(controller.acceptedCount).toBe(2);

    controller.rejectAll();
    expect(controller.rejectedCount).toBe(2);

    controller.cancelReview();
    expect(controller.isReviewing).toBeFalse();
    expect(controller.items.length).toBe(0);
  });

  it("rewrites only non-empty name proposals via resolveUniqueNameProposal", () => {
    const resolved = DiffReviewController.resolveUniqueNameProposal(
      [
        { path: "name", value: "Assistant", reason: "Requested name" },
        { path: "heat_scoring.finish_value", value: 20 },
      ],
      (name) => `${name}_1`,
    );

    expect(resolved[0]).toEqual({
      path: "name",
      value: "Assistant_1",
      reason: "Requested name",
    });
    expect(resolved[1]).toEqual({
      path: "heat_scoring.finish_value",
      value: 20,
    });
  });
});
