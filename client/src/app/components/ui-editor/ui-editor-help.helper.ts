import { getEditorToolbarHelpStep } from "@app/components/shared/toolbar/toolbar.component";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

export interface UiEditorHelpContext {
  translationService: TranslationService;
  sectionsExpanded?: Record<string, boolean>;
  onSectionExpanded?: () => void;
  /** Opens a settings card, so the tour can point into it. */
  openCard?: (id: string) => void;
}

/** What the tour needs of the card menu: whether a card is open, and opening it. */
export interface UiEditorHelpCards {
  isOpen(id: string): boolean;
  setOpen(id: string, open: boolean): void;
}

export function buildUiEditorHelpContext(comp: any): UiEditorHelpContext {
  return {
    translationService: comp.translationService,
    sectionsExpanded: comp.sectionsExpanded,
    onSectionExpanded: () => {
      comp.saveExpanderState?.();
      comp.cdr?.markForCheck?.();
    },
    openCard: (id: string) => comp.nav?.setOpen?.(id, true),
  };
}

export class UiEditorHelpHelper {
  static getHelpSteps(ctx: UiEditorHelpContext): GuideStep[] {
    const t = ctx.translationService;
    return [
      // 1) Customize UI overview with Help Center link
      {
        title: t.translate("UE_HELP_WELCOME_TITLE"),
        content: t.translate("UE_HELP_WELCOME_CONTENT"),
        position: "center",
      },
      // 2) Toolbar
      getEditorToolbarHelpStep(t, false),
      // 3) Customize UI Settings expander
      {
        targetId: "ui-config-section",
        selector: "#ui-config-section",
        title: t.translate("UE_HELP_CONFIG_SECTION_TITLE"),
        content: t.translate("UE_HELP_CONFIG_SECTION_CONTENT"),
        position: "bottom",
        onEnter: () => {
          if (ctx.sectionsExpanded) {
            ctx.sectionsExpanded["config"] = true;
          }
          ctx.openCard?.("ui-config-section");
          ctx.onSectionExpanded?.();
        },
      },
      // 4) Audio Settings expander
      {
        targetId: "audio-settings-section",
        selector: "#audio-settings-section",
        title: t.translate("UE_HELP_AUDIO_SECTION_TITLE"),
        content: t.translate("UE_HELP_AUDIO_SECTION_CONTENT"),
        position: "bottom",
        onEnter: () => {
          if (ctx.sectionsExpanded) {
            ctx.sectionsExpanded["audioSettings"] = true;
          }
          ctx.openCard?.("audio-settings-section");
          ctx.onSectionExpanded?.();
        },
      },
    ];
  }
}

export function getUiEditorHelpSteps(ctx: UiEditorHelpContext): GuideStep[] {
  return UiEditorHelpHelper.getHelpSteps(ctx);
}

export function handleUiEditorHelpStep(
  step: GuideStep | null,
  sectionsExpanded: Record<string, boolean>,
  cards?: UiEditorHelpCards,
): boolean {
  if (!step?.selector) return false;
  let changed = false;
  const cardMap: Record<string, string> = {
    "#ui-config-section": "ui-config-section",
    "#help-custom-ui": "ui-config-section",
    "#audio-settings-section": "audio-settings-section",
    "#help-audio-settings": "audio-settings-section",
  };
  for (const [prefix, id] of Object.entries(cardMap)) {
    if (cards && step.selector.startsWith(prefix) && !cards.isOpen(id)) {
      cards.setOpen(id, true);
      changed = true;
    }
  }
  const expandMap: Record<string, string> = {
    "#ui-config-section": "config",
    "#help-custom-ui": "config",
    "#audio-settings-section": "audioSettings",
    "#help-audio-settings": "audioSettings",
  };
  for (const [prefix, sec] of Object.entries(expandMap)) {
    if (step.selector.startsWith(prefix) && !sectionsExpanded[sec]) {
      sectionsExpanded[sec] = true;
      changed = true;
    }
  }
  return changed;
}
