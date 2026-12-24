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

  for (const [
    prefix,
    showKey,
    textKey,
    posKey,
    placeholderKey,
    defaultPos,
    defaultColor,
    defaultGlowSize,
    defaultGlowIntensity,
    defaultPulse,
  ] of [
    [
      "autoStarting",
      "showAutoStartingText",
      "autoStartingText",
      "autoStartingPosition",
      "RD_AUTO_STARTING",
      "top",
      "#ffaa00",
      8,
      50,
      false,
    ],
    [
      "autoAdvancing",
      "showAutoAdvancingText",
      "autoAdvancingText",
      "autoAdvancingPosition",
      "RD_AUTO_ADVANCING",
      "top",
      "#ffaa00",
      8,
      50,
      false,
    ],
    [
      "warmup",
      "showWarmupText",
      "warmupText",
      "warmupPosition",
      "RD_WARMUP",
      "bottom",
      "#00ffff",
      12,
      60,
      true,
    ],
    [
      "cooldown",
      "showCooldownText",
      "cooldownText",
      "cooldownPosition",
      "RD_COOLDOWN",
      "bottom",
      "#00ffff",
      12,
      60,
      true,
    ],
    [
      "allowFinish",
      "showAllowFinishText",
      "allowFinishText",
      "allowFinishPosition",
      "RD_ALLOW_FINISH",
      "bottom",
      "#ffaa00",
      12,
      60,
      true,
    ],
  ] as const) {
    it(`configures ${prefix} with toggle, text, position, glow, pulse, and textPart`, () => {
      const fields = allFields(WIDGET_SCHEMAS["timer"]);
      const showField: any = fields.find((f: any) => f.key === showKey);
      const textField: any = fields.find((f: any) => f.key === textKey);
      const posField: any = fields.find((f: any) => f.key === posKey);
      const glowField: any = fields.find((f: any) => f.key === `${prefix}Glow`);
      const glowColorField: any = fields.find(
        (f: any) => f.key === `${prefix}GlowColor`,
      );
      const glowSizeField: any = fields.find(
        (f: any) => f.key === `${prefix}GlowSize`,
      );
      const glowIntensityField: any = fields.find(
        (f: any) => f.key === `${prefix}GlowIntensity`,
      );
      const pulseField: any = fields.find(
        (f: any) => f.key === `${prefix}Pulse`,
      );
      const pulseDurationField: any = fields.find(
        (f: any) => f.key === `${prefix}PulseDuration`,
      );
      const pulseMinOpacityField: any = fields.find(
        (f: any) => f.key === `${prefix}PulseMinOpacity`,
      );
      const pulseScaleField: any = fields.find(
        (f: any) => f.key === `${prefix}PulseScale`,
      );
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

      expect(glowField?.type).toBe("switch");
      expect(glowField?.default).toBeTrue();
      expect(isFieldVisible(glowField, {})).toBeTrue();
      expect(isFieldVisible(glowField, { showStatusText: false })).toBeFalse();
      expect(isFieldVisible(glowField, { [showKey]: false })).toBeFalse();

      expect(glowColorField?.type).toBe("color");
      expect(glowColorField?.default).toBe("");
      expect(glowColorField?.placeholder).toBe(defaultColor);
      expect(isFieldVisible(glowColorField, {})).toBeTrue();
      expect(
        isFieldVisible(glowColorField, { [`${prefix}Glow`]: false }),
      ).toBeFalse();

      expect(glowSizeField?.type).toBe("stepper");
      expect(glowSizeField?.default).toBe(defaultGlowSize);
      expect(glowSizeField?.unit).toBe("px");
      expect(isFieldVisible(glowSizeField, {})).toBeTrue();
      expect(
        isFieldVisible(glowSizeField, { [`${prefix}Glow`]: false }),
      ).toBeFalse();

      expect(glowIntensityField?.type).toBe("stepper");
      expect(glowIntensityField?.default).toBe(defaultGlowIntensity);
      expect(glowIntensityField?.unit).toBe("%");
      expect(isFieldVisible(glowIntensityField, {})).toBeTrue();
      expect(
        isFieldVisible(glowIntensityField, { [`${prefix}Glow`]: false }),
      ).toBeFalse();

      expect(pulseField?.type).toBe("switch");
      expect(pulseField?.default).toBe(defaultPulse);
      expect(isFieldVisible(pulseField, {})).toBeTrue();
      expect(isFieldVisible(pulseField, { showStatusText: false })).toBeFalse();
      expect(isFieldVisible(pulseField, { [showKey]: false })).toBeFalse();

      for (const [subField, expectedDefault, expectedUnit] of [
        [pulseDurationField, 1.5, "s"],
        [pulseMinOpacityField, 70, "%"],
        [pulseScaleField, 102, "%"],
      ] as const) {
        expect(subField?.type).toBe("stepper");
        expect(subField?.default).toBe(expectedDefault);
        expect(subField?.unit).toBe(expectedUnit);
        expect(isFieldVisible(subField, {})).toBe(defaultPulse);
        expect(
          isFieldVisible(subField, { [`${prefix}Pulse`]: true }),
        ).toBeTrue();
        expect(
          isFieldVisible(subField, { [`${prefix}Pulse`]: false }),
        ).toBeFalse();
        expect(
          isFieldVisible(subField, {
            [`${prefix}Pulse`]: true,
            [showKey]: false,
          }),
        ).toBeFalse();
      }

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
