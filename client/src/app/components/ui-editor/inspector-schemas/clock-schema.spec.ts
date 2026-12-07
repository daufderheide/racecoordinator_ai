import {
  allFields,
  isFieldVisible,
} from "@app/components/ui-editor/inspector-kit/inspector-schema";

import { getInspectorSchema } from "./widget-schemas";

describe("clockSchema", () => {
  const fields = () => allFields(getInspectorSchema("clock")!);
  const field = (id: string) => fields().find((f) => f.id === id)!;

  it("is registered under WIDGET_SCHEMAS['clock']", () => {
    const schema = getInspectorSchema("clock");
    expect(schema).toBeTruthy();
    expect(schema?.widgetType).toBe("clock");
    expect(schema?.icon).toBe("schedule");
  });

  it("hides analog-only fields in default digital mode and shows them in analog/both", () => {
    expect(
      isFieldVisible(field("hourFormat"), { clockMode: "digital" }),
    ).toBeTrue();
    expect(
      isFieldVisible(field("analogStyle"), { clockMode: "digital" }),
    ).toBeFalse();
    expect(
      isFieldVisible(field("bothLayout"), { clockMode: "digital" }),
    ).toBeFalse();

    expect(
      isFieldVisible(field("hourFormat"), { clockMode: "analog" }),
    ).toBeFalse();
    expect(
      isFieldVisible(field("analogStyle"), { clockMode: "analog" }),
    ).toBeTrue();
    expect(
      isFieldVisible(field("bothLayout"), { clockMode: "analog" }),
    ).toBeFalse();

    expect(
      isFieldVisible(field("hourFormat"), { clockMode: "both" }),
    ).toBeTrue();
    expect(
      isFieldVisible(field("analogStyle"), { clockMode: "both" }),
    ).toBeTrue();
    expect(
      isFieldVisible(field("bothLayout"), { clockMode: "both" }),
    ).toBeTrue();
  });

  it("toggles date, timezone, and AM/PM visibility conditionally", () => {
    expect(
      isFieldVisible(field("dateFormat"), { showDate: false }),
    ).toBeFalse();
    expect(isFieldVisible(field("dateFormat"), { showDate: true })).toBeTrue();
    expect(
      isFieldVisible(field("customDatePattern"), {
        showDate: true,
        dateFormat: "medium",
      }),
    ).toBeFalse();
    expect(
      isFieldVisible(field("customDatePattern"), {
        showDate: true,
        dateFormat: "custom",
      }),
    ).toBeTrue();

    expect(
      isFieldVisible(field("customTimezone"), { timezone: "" }),
    ).toBeFalse();
    expect(
      isFieldVisible(field("customTimezone"), { timezone: "custom" }),
    ).toBeTrue();

    expect(
      isFieldVisible(field("showAmPm"), {
        clockMode: "digital",
        hourFormat: "24h",
      }),
    ).toBeFalse();
    expect(
      isFieldVisible(field("showAmPm"), {
        clockMode: "digital",
        hourFormat: "12h",
      }),
    ).toBeTrue();
  });
});
