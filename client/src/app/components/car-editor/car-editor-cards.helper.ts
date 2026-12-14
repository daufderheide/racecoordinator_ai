import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { Car, CAR_SCALE_OPTIONS } from "@app/models/car";
import { CarField } from "@app/models/car-field";
import { TranslationService } from "@app/services/translation.service";

/** Longest bit of the notes shown on the closed Notes card. */
const NOTES_SUMMARY_LENGTH = 60;

/** The Slotcar Editor's section menu: one band with four cards. */
export function createCarEditorNav(
  translation: TranslationService,
): EditorCardNav {
  return new EditorCardNav({
    groups: [
      {
        id: "car",
        labelKey: "CE_GROUP_CAR",
        sections: [
          { id: "car-profile-panel", titleKey: "CE_CARD_PROFILE" },
          { id: "car-setup-section", titleKey: "CE_HEADER_SETUP" },
          { id: "car-custom-section", titleKey: "CE_CARD_CUSTOM" },
          { id: "car-notes-section", titleKey: "CE_LABEL_NOTES" },
        ],
      },
    ],
    container: ".car-sections-wrapper",
    storageKey: "car_editor_cards",
    translation,
  });
}

function filled(parts: (string | undefined)[]): string[] {
  return parts.map((p) => (p ?? "").trim()).filter((p) => p !== "");
}

/** One line for the Profile card: brand, class and scale, skipping the empty ones. */
export function carProfileSummary(
  car: Car | undefined,
  t: TranslationService,
): string {
  const scale = CAR_SCALE_OPTIONS.find(
    (o) => o.value !== "" && o.value === car?.scale,
  );
  const parts = filled([
    car?.brand,
    car?.carClass,
    scale ? t.translate(scale.labelKey) : "",
  ]);
  return parts.length > 0
    ? parts.join(" · ")
    : t.translate("CE_SUMMARY_NOTHING");
}

/** One line for the Setup card: the filled-in setup values, and "modified". */
export function carSetupSummary(
  car: Car | undefined,
  t: TranslationService,
): string {
  const parts = filled([
    car?.motor,
    car?.magnet,
    car?.chassis,
    car?.gears,
    car?.tyres,
  ]);
  if (car?.modified) parts.push(t.translate("CE_SUMMARY_MODIFIED"));
  return parts.length > 0
    ? parts.join(" · ")
    : t.translate("CE_SUMMARY_NOTHING");
}

/** One line for the Your Fields card: how many of the user's fields have a value. */
export function carCustomSummary(
  car: Car | undefined,
  fields: CarField[],
  t: TranslationService,
): string {
  if (fields.length === 0) return t.translate("CE_SUMMARY_NO_FIELDS");
  const values = car?.customValues ?? {};
  const count = fields.filter((f) => {
    const v = (values[f.entity_id] ?? "").trim();
    return f.type === "boolean" ? v === "true" : v !== "";
  }).length;
  return t.translate("CE_SUMMARY_FIELDS_FILLED", {
    filled: count,
    total: fields.length,
  });
}

/** One line for the Notes card: the start of the notes. */
export function carNotesSummary(
  car: Car | undefined,
  t: TranslationService,
): string {
  const notes = (car?.notes ?? "").replace(/\s+/g, " ").trim();
  if (!notes) return t.translate("CE_SUMMARY_NO_NOTES");
  return notes.length > NOTES_SUMMARY_LENGTH
    ? `${notes.slice(0, NOTES_SUMMARY_LENGTH).trimEnd()}…`
    : notes;
}
