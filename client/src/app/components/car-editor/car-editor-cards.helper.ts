import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { Car, CAR_SCALE_OPTIONS } from "@app/models/car";
import { CarField } from "@app/models/car-field";
import { TranslationService } from "@app/services/translation.service";

/** Longest bit of the notes shown on the closed Notes card. */
const NOTES_SUMMARY_LENGTH = 60;

const CAR_STATIC_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "car-image-selector",
    sectionId: "car-profile-panel",
    labelKey: "UE_KIT_IMAGE",
    hintKey: "CE_CARD_PROFILE",
    extraKeywords: "avatar picture",
  },
  {
    id: "car-brand-input",
    sectionId: "car-profile-panel",
    labelKey: "CE_LABEL_BRAND",
    hintKey: "CE_CARD_PROFILE",
  },
  {
    id: "car-class-input",
    sectionId: "car-profile-panel",
    labelKey: "CE_LABEL_CLASS",
    hintKey: "CE_CARD_PROFILE",
  },
  {
    id: "car-scale-select",
    sectionId: "car-profile-panel",
    labelKey: "CE_LABEL_SCALE",
    hintKey: "CE_CARD_PROFILE",
  },
  {
    id: "car-motor-input",
    sectionId: "car-setup-section",
    labelKey: "CE_LABEL_MOTOR",
    hintKey: "CE_HEADER_SETUP",
  },
  {
    id: "car-magnet-input",
    sectionId: "car-setup-section",
    labelKey: "CE_LABEL_MAGNET",
    hintKey: "CE_HEADER_SETUP",
  },
  {
    id: "car-chassis-input",
    sectionId: "car-setup-section",
    labelKey: "CE_LABEL_CHASSIS",
    hintKey: "CE_HEADER_SETUP",
  },
  {
    id: "car-gears-input",
    sectionId: "car-setup-section",
    labelKey: "CE_LABEL_GEARS",
    hintKey: "CE_HEADER_SETUP",
  },
  {
    id: "car-tyres-input",
    sectionId: "car-setup-section",
    labelKey: "CE_LABEL_TYRES",
    hintKey: "CE_HEADER_SETUP",
  },
  {
    id: "car-modified-input",
    sectionId: "car-setup-section",
    labelKey: "CE_LABEL_MODIFIED",
    hintKey: "CE_HEADER_SETUP",
  },
  {
    id: "car-manage-fields-btn",
    sectionId: "car-custom-section",
    labelKey: "CE_MANAGE_FIELDS",
    hintKey: "CE_CARD_CUSTOM",
  },
  {
    id: "car-notes-input",
    sectionId: "car-notes-section",
    labelKey: "CE_LABEL_NOTES",
    hintKey: "CE_LABEL_NOTES",
  },
];

/** Searchable options across the Slotcar Editor's cards, including custom fields. */
export function carNavOptions(
  t: TranslationService,
  customFields: readonly CarField[] = [],
): EditorNavOption[] {
  const staticOpts = buildEditorNavOptions(CAR_STATIC_OPTION_DEFS, t);
  const customHint = t.translate("CE_CARD_CUSTOM");
  const customOpts: EditorNavOption[] = customFields.map((field) => ({
    id: `car-custom-${field.entity_id}`,
    sectionId: "car-custom-section",
    label: field.name,
    hint: customHint,
  }));
  const notesIndex = staticOpts.findIndex((o) => o.id === "car-notes-input");
  if (notesIndex === -1) return [...staticOpts, ...customOpts];
  return [
    ...staticOpts.slice(0, notesIndex),
    ...customOpts,
    ...staticOpts.slice(notesIndex),
  ];
}

/** The Slotcar Editor's section menu: one band with four cards. */
export function createCarEditorNav(
  translation: TranslationService,
  options?: () => EditorNavOption[],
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
    options: options ?? (() => carNavOptions(translation)),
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
