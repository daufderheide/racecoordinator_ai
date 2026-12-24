import { Car } from "@app/models/car";
import { CarField } from "@app/models/car-field";
import { TranslationService } from "@app/services/translation.service";

import {
  carCustomSummary,
  carNavOptions,
  carNotesSummary,
  carProfileSummary,
  carSetupSummary,
  createCarEditorNav,
} from "./car-editor-cards.helper";

describe("car-editor-cards.helper", () => {
  const t = {
    translate: (k: string, p?: Record<string, unknown>) =>
      p ? `${k}(${Object.values(p).join(",")})` : k,
  } as unknown as TranslationService;

  const car = (init: Partial<Car>): Car => init as Car;
  const field = (entity_id: string, type = "text"): CarField =>
    ({ entity_id, type }) as unknown as CarField;

  beforeEach(() => localStorage.removeItem("car_editor_cards"));
  afterEach(() => localStorage.removeItem("car_editor_cards"));

  it("builds the menu: one band with four cards in order", () => {
    const nav = createCarEditorNav(t);
    expect(nav.sectionIds()).toEqual([
      "car-profile-panel",
      "car-setup-section",
      "car-custom-section",
      "car-notes-section",
    ]);
    expect(nav.groups.length).toBe(1);
    expect(nav.groups[0].label).toBe("CE_GROUP_CAR");
    expect(nav.groups[0].items.map((i) => i.label)).toEqual([
      "CE_CARD_PROFILE",
      "CE_HEADER_SETUP",
      "CE_CARD_CUSTOM",
      "CE_LABEL_NOTES",
    ]);
    expect(nav.activeSectionId).toBe("car-profile-panel");
    expect(nav.allOpen).toBeTrue();
  });

  describe("carProfileSummary", () => {
    it("joins brand, class and translated scale", () => {
      expect(
        carProfileSummary(
          car({ brand: "Slot.it", carClass: "GT", scale: "1/32" }),
          t,
        ),
      ).toBe("Slot.it · GT · CE_SCALE_1_32");
    });

    it("skips empty and blank parts and an unknown scale", () => {
      expect(
        carProfileSummary(
          car({ brand: "  ", carClass: " LMP ", scale: "1/99" }),
          t,
        ),
      ).toBe("LMP");
    });

    it("says nothing is filled in for an empty or missing car", () => {
      expect(carProfileSummary(car({ scale: "" }), t)).toBe(
        "CE_SUMMARY_NOTHING",
      );
      expect(carProfileSummary(undefined, t)).toBe("CE_SUMMARY_NOTHING");
    });
  });

  describe("carSetupSummary", () => {
    it("joins the filled setup values in order and adds modified", () => {
      expect(
        carSetupSummary(
          car({
            motor: "Flat6",
            magnet: "",
            chassis: "Alu",
            gears: "9/27",
            tyres: " Ortmann ",
            modified: true,
          }),
          t,
        ),
      ).toBe("Flat6 · Alu · 9/27 · Ortmann · CE_SUMMARY_MODIFIED");
    });

    it("shows only modified when nothing else is set", () => {
      expect(carSetupSummary(car({ modified: true }), t)).toBe(
        "CE_SUMMARY_MODIFIED",
      );
    });

    it("says nothing is filled in otherwise", () => {
      expect(carSetupSummary(car({ modified: false }), t)).toBe(
        "CE_SUMMARY_NOTHING",
      );
      expect(carSetupSummary(undefined, t)).toBe("CE_SUMMARY_NOTHING");
    });
  });

  describe("carCustomSummary", () => {
    it("says there are no fields when the user has none", () => {
      expect(carCustomSummary(car({}), [], t)).toBe("CE_SUMMARY_NO_FIELDS");
    });

    it("counts filled text fields and true booleans", () => {
      const fields = [
        field("f1"),
        field("f2"),
        field("f3", "boolean"),
        field("f4", "boolean"),
        field("f5"),
      ];
      const c = car({
        customValues: { f1: "x", f2: "   ", f3: "true", f4: "false" },
      });
      expect(carCustomSummary(c, fields, t)).toBe(
        "CE_SUMMARY_FIELDS_FILLED(2,5)",
      );
    });

    it("counts none filled for a car without values", () => {
      expect(carCustomSummary(undefined, [field("f1")], t)).toBe(
        "CE_SUMMARY_FIELDS_FILLED(0,1)",
      );
    });
  });

  describe("carNotesSummary", () => {
    it("says there are no notes when empty or blank", () => {
      expect(carNotesSummary(undefined, t)).toBe("CE_SUMMARY_NO_NOTES");
      expect(carNotesSummary(car({ notes: " \n\t " }), t)).toBe(
        "CE_SUMMARY_NO_NOTES",
      );
    });

    it("collapses whitespace into one line", () => {
      expect(carNotesSummary(car({ notes: "  Fast\n\n on   oval  " }), t)).toBe(
        "Fast on oval",
      );
    });

    it("keeps notes of exactly 60 characters whole", () => {
      const notes = "a".repeat(60);
      expect(carNotesSummary(car({ notes }), t)).toBe(notes);
    });

    it("cuts longer notes at 60 characters with an ellipsis", () => {
      const notes = `${"word ".repeat(11)}${"b".repeat(20)}`;
      const summary = carNotesSummary(car({ notes }), t);
      expect(summary.endsWith("…")).toBeTrue();
      expect(summary).toBe(`${notes.slice(0, 60).trimEnd()}…`);
      expect(summary.length).toBeLessThanOrEqual(61);
    });

    it("drops a trailing space before the ellipsis", () => {
      const notes = `${"x".repeat(59)} more text`;
      expect(carNotesSummary(car({ notes }), t)).toBe(`${"x".repeat(59)}…`);
    });
  });

  describe("carNavOptions", () => {
    it("includes static car fields and dynamic custom fields under car-custom-section", () => {
      const custom = [
        { entity_id: "cf1", name: "Pinion", type: "text" },
      ] as CarField[];
      const options = carNavOptions(t, custom);
      const customOpt = options.find((o) => o.id === "car-custom-cf1");
      expect(customOpt).toEqual({
        id: "car-custom-cf1",
        sectionId: "car-custom-section",
        label: "Pinion",
        hint: "CE_CARD_CUSTOM",
      });
      expect(options[options.length - 1].id).toBe("car-notes-input");
      expect(createCarEditorNav(t).options.length).toBe(12);
    });
  });
});
