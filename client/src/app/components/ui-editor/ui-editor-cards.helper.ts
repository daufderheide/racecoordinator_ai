import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { Settings } from "@app/models/settings";
import { TranslationService } from "@app/services/translation.service";

import { AVAILABLE_TRANSITIONS } from "./ui-editor-constants";

/** The card ids of the Customize UI page; the first and last keep their help-tour ids. */
export const UE_CARD_IDS = {
  folders: "ui-config-section",
  template: "ue-template-section",
  look: "ue-look-section",
  audio: "audio-settings-section",
} as const;

/** The section menu of the Customize UI page: the two editor tiles and the settings cards. */
export function createUiEditorNav(
  translation: TranslationService,
): EditorCardNav {
  return new EditorCardNav({
    groups: [
      {
        id: "editors",
        labelKey: "UE_GROUP_EDITORS",
        sections: [
          { id: "btn-open-layout-editor", titleKey: "MENU_LAYOUT_EDITOR" },
          { id: "btn-open-theme-editor", titleKey: "MENU_THEME_EDITOR" },
        ],
      },
      {
        id: "settings",
        labelKey: "UE_GROUP_SETTINGS",
        sections: [
          { id: UE_CARD_IDS.folders, titleKey: "UE_CARD_FOLDERS" },
          { id: UE_CARD_IDS.template, titleKey: "UE_CARD_EXCEL_TEMPLATE" },
          { id: UE_CARD_IDS.look, titleKey: "UE_CARD_LOOK_AND_FEEL" },
          { id: UE_CARD_IDS.audio, titleKey: "UE_CARD_AUDIO" },
        ],
      },
    ],
    container: ".ui-editor-sections-wrapper",
    storageKey: "ui_editor_cards",
    translation,
  });
}

/** What the summaries read from the Customize UI component. */
export interface UiEditorCardsSource {
  readonly editingSettings: Settings | undefined;
  readonly customDirectoryName: string | null;
  readonly customWidgetDirectoryName: string | null;
}

/** The one-line summaries in the card headers of the Customize UI page. */
export class UiEditorCards {
  constructor(
    private readonly src: UiEditorCardsSource,
    private readonly t: TranslationService,
  ) {}

  /** "Custom UI: default · widgets: default", or the chosen folder names. */
  get foldersSummary(): string {
    const def = this.t.translate("UE_SUMMARY_FOLDER_DEFAULT");
    return this.t.translate("UE_SUMMARY_FOLDERS", {
      ui: this.src.customDirectoryName || def,
      widgets: this.src.customWidgetDirectoryName || def,
    });
  }

  /** The custom template's file name, or that the built-in one is used. */
  get templateSummary(): string {
    const s = this.src.editingSettings;
    if (!s?.customExportTemplateBase64) {
      return this.t.translate("UE_SUMMARY_TEMPLATE_BUILTIN");
    }
    return s.customExportTemplateName || "custom_export_template.xlsx";
  }

  /** "Page transition: Slide". */
  get lookSummary(): string {
    const key = this.src.editingSettings?.pageTransition || "slide";
    const label = AVAILABLE_TRANSITIONS.find((x) => x.key === key)?.label;
    return this.t.translate("UE_SUMMARY_TRANSITION", {
      name: label ? this.t.translate(label) : key,
    });
  }

  /** "Master 80% · voice Default · speed 1.0x". */
  get audioSummary(): string {
    const s = this.src.editingSettings;
    const rate = Number(s?.ttsRate ?? 1);
    return this.t.translate("UE_SUMMARY_AUDIO", {
      master: s?.masterVolume ?? 100,
      voice: s?.ttsVoice || this.t.translate("UE_SUMMARY_VOICE_DEFAULT"),
      rate: rate.toFixed(Number.isInteger(rate * 10) ? 1 : 2),
    });
  }
}
