import { CustomUI } from "@app/models/custom-ui";
import { TranslationService } from "@app/services/translation.service";

import {
  buildDuplicateEntityName,
  generateUniqueCustomUiName,
  getCustomUiDisplayNameKey,
  isCustomUiDefault,
  isCustomUiNameInvalid,
} from "./ui-editor-crud.helper";

describe("ui-editor-crud.helper", () => {
  it("should identify default and custom UIs correctly and validate names", () => {
    const defaultUi: CustomUI = {
      entity_id: "default_ui_layout_rc_ai",
      name: "Default UI Layout",
      is_default: true,
    };
    expect(isCustomUiDefault(defaultUi)).toBeTrue();
    expect(getCustomUiDisplayNameKey(defaultUi)).toBe(
      "UE_LABEL_DEFAULT_RACEDAY_UI",
    );

    const practiceUi: CustomUI = {
      entity_id: "practice_ui_layout_rc_ai",
      name: "Default Practice UI Layout",
      is_default: true,
    };
    expect(getCustomUiDisplayNameKey(practiceUi)).toBe(
      "UE_LABEL_DEFAULT_PRACTICE_UI",
    );

    const fuelUi: CustomUI = {
      entity_id: "default_fuel_ui_layout_rc_ai",
      name: "Default Fuel UI Layout",
      is_default: true,
    };
    expect(isCustomUiDefault(fuelUi)).toBeTrue();
    expect(getCustomUiDisplayNameKey(fuelUi)).toBe("UE_LABEL_DEFAULT_FUEL_UI");

    const customUi: CustomUI = {
      entity_id: "custom_ui_1",
      name: "My Layout",
      is_default: false,
    };
    expect(isCustomUiDefault(customUi)).toBeFalse();
    expect(getCustomUiDisplayNameKey(customUi)).toBe("My Layout");

    const renamedDefaultUi: CustomUI = {
      entity_id: "default_ui_layout_rc_ai",
      name: "Renamed Default Layout",
      is_default: true,
    };
    expect(getCustomUiDisplayNameKey(renamedDefaultUi)).toBe(
      "Renamed Default Layout",
    );

    const renamedPracticeUi: CustomUI = {
      entity_id: "practice_ui_layout_rc_ai",
      name: "Renamed Practice Layout",
      is_default: true,
    };
    expect(getCustomUiDisplayNameKey(renamedPracticeUi)).toBe(
      "Renamed Practice Layout",
    );

    const renamedFuelUi: CustomUI = {
      entity_id: "default_fuel_ui_layout_rc_ai",
      name: "Renamed Fuel Layout",
      is_default: true,
    };
    expect(getCustomUiDisplayNameKey(renamedFuelUi)).toBe(
      "Renamed Fuel Layout",
    );

    expect(isCustomUiNameInvalid(customUi, [customUi])).toBeFalse();

    const invalidUi: CustomUI = {
      entity_id: "custom_ui_invalid",
      name: "  ",
      is_default: false,
    };
    expect(isCustomUiNameInvalid(invalidUi, [customUi, invalidUi])).toBeTrue();
  });

  it("should build duplicate entity name using translation service", () => {
    const translationServiceSpy = jasmine.createSpyObj<TranslationService>(
      "TranslationService",
      ["translate"],
    );
    translationServiceSpy.translate.and.callFake((key: string) => {
      if (key === "UE_LABEL_DEFAULT_RACEDAY_UI") return "Default UI Layout";
      if (key === "UE_LABEL_COPY_SUFFIX") return " (Copy)";
      return key;
    });

    const dupName = buildDuplicateEntityName(
      "Default UI Layout",
      true,
      "UE_LABEL_DEFAULT_RACEDAY_UI",
      translationServiceSpy,
    );
    expect(dupName).toBe("Default UI Layout (Copy)");
  });

  describe("generateUniqueCustomUiName", () => {
    it("should return trimmed base name when existingUis is empty", () => {
      expect(generateUniqueCustomUiName("New UI Layout", [])).toBe(
        "New UI Layout",
      );
    });

    it("should return base name when not taken", () => {
      const existing: CustomUI[] = [
        { entity_id: "1", name: "RC AI", is_default: true },
        { entity_id: "2", name: "Practice", is_default: true },
      ];
      expect(generateUniqueCustomUiName("New UI Layout", existing)).toBe(
        "New UI Layout",
      );
    });

    it("should append suffix 2 when base name already exists", () => {
      const existing: CustomUI[] = [
        { entity_id: "1", name: "New UI Layout", is_default: false },
      ];
      expect(generateUniqueCustomUiName("New UI Layout", existing)).toBe(
        "New UI Layout 2",
      );
    });

    it("should be case-insensitive and increment suffix until available", () => {
      const existing: CustomUI[] = [
        { entity_id: "1", name: "new ui layout", is_default: false },
        { entity_id: "2", name: "New UI Layout 2", is_default: false },
      ];
      expect(generateUniqueCustomUiName("New UI Layout", existing)).toBe(
        "New UI Layout 3",
      );
    });

    it("should fallback to default name if baseName is empty", () => {
      expect(generateUniqueCustomUiName("", [])).toBe("New UI Layout");
    });
  });
});
