import {
  allFields,
  isFieldVisible,
} from "@app/components/ui-editor/inspector-kit/inspector-schema";

import { WIDGET_SCHEMAS } from "./widget-schemas";

describe("timer schema", () => {
  // The Timer reads these settings to switch off its digit glow and inner shadow (#1212). They
  // went missing from the Widget Configuration panel once already (#1277).
  for (const key of ["timerGlow", "timerInnerShadow"]) {
    it(`offers the ${key} switch, on by default`, () => {
      const field: any = allFields(WIDGET_SCHEMAS["timer"]).find(
        (f: any) => f.key === key,
      );
      expect(field).toBeDefined();
      expect(field.type).toBe("switch");
      expect(field.default).toBeTrue();
      expect(isFieldVisible(field, {})).toBeTrue();
    });
  }

  for (const [prefix, showKey, textKey, posKey, placeholderKey, defaultPos] of [
    [
      "autoStarting",
      "showAutoStartingText",
      "autoStartingText",
      "autoStartingPosition",
      "RD_AUTO_STARTING",
      "top",
    ],
    [
      "autoAdvancing",
      "showAutoAdvancingText",
      "autoAdvancingText",
      "autoAdvancingPosition",
      "RD_AUTO_ADVANCING",
      "top",
    ],
    [
      "warmup",
      "showWarmupText",
      "warmupText",
      "warmupPosition",
      "RD_WARMUP",
      "bottom",
    ],
    [
      "cooldown",
      "showCooldownText",
      "cooldownText",
      "cooldownPosition",
      "RD_COOLDOWN",
      "bottom",
    ],
  ] as const) {
    it(`configures ${prefix} with toggle, text, position, and textPart`, () => {
      const fields = allFields(WIDGET_SCHEMAS["timer"]);
      const showField: any = fields.find((f: any) => f.key === showKey);
      const textField: any = fields.find((f: any) => f.key === textKey);
      const posField: any = fields.find((f: any) => f.key === posKey);
      const partField: any = fields.find((f: any) => f.id === prefix);

      expect(showField?.type).toBe("switch");
      expect(showField?.default).toBeTrue();
      expect(isFieldVisible(showField, {})).toBeTrue();
      expect(isFieldVisible(showField, { showStatusText: false })).toBeFalse();

      expect(textField?.type).toBe("text");
      expect(textField?.placeholderKey).toBe(placeholderKey);
      expect(textField?.default).toBe("");
      expect(isFieldVisible(textField, {})).toBeTrue();
      expect(isFieldVisible(textField, { showStatusText: true })).toBeTrue();
      expect(isFieldVisible(textField, { showStatusText: false })).toBeFalse();
      expect(isFieldVisible(textField, { [showKey]: false })).toBeFalse();

      expect(posField?.type).toBe("segment");
      expect(posField?.default).toBe(defaultPos);
      expect(posField?.options.map((o: any) => o.value)).toEqual([
        "top",
        "bottom",
      ]);
      expect(isFieldVisible(posField, {})).toBeTrue();
      expect(isFieldVisible(posField, { [showKey]: false })).toBeFalse();

      expect(partField?.type).toBe("textPart");
      expect(partField?.keys?.size).toBe(`${prefix}FontSize`);
      expect(partField?.sizeMin).toBe(8);
      expect(isFieldVisible(partField, {})).toBeTrue();
      expect(isFieldVisible(partField, { showStatusText: false })).toBeFalse();
      expect(isFieldVisible(partField, { [showKey]: false })).toBeFalse();
    });
  }

  it("migrates legacy status* typography keys onto autoStarting and autoAdvancing in onOpen", () => {
    const onOpen = WIDGET_SCHEMAS["timer"].onOpen!;
    const settings: Record<string, any> = {
      statusFontSize: 24,
      statusTextColor: "#38bdf8",
      autoStartingFontSize: 30,
    };

    const changed = onOpen(settings, { widget: {}, totalLanes: 4 });
    expect(changed).toBeTrue();
    expect(settings["autoStartingFontSize"]).toBe(30);
    expect(settings["autoAdvancingFontSize"]).toBe(24);
    expect(settings["autoStartingTextColor"]).toBe("#38bdf8");
    expect(settings["autoAdvancingTextColor"]).toBe("#38bdf8");
    expect("statusFontSize" in settings).toBeFalse();
    expect("statusTextColor" in settings).toBeFalse();

    expect(onOpen(settings, { widget: {}, totalLanes: 4 })).toBeFalse();
  });
});
