import { getEditorToolbarHelpStep } from "@app/components/shared/toolbar/toolbar.component";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { ThemeEditorSections } from "./theme-editor.component";

export interface ThemeEditorHelpContext {
  translationService: TranslationService;
  sectionsExpanded?: ThemeEditorSections | Record<string, boolean>;
  expandSection?: (sectionKey: string) => void;
  onSectionExpanded?: () => void;
}

export class ThemeEditorHelpHelper {
  private static buildSectionHelpStep(
    t: TranslationService,
    targetId: string,
    titleKey: string,
    contentKey: string,
    sectionKey: string,
    sectionsExpanded?: ThemeEditorSections | Record<string, boolean>,
    onSectionExpanded?: () => void,
  ): GuideStep {
    return {
      targetId,
      selector: `#${targetId}`,
      title: t.translate(titleKey),
      content: t.translate(contentKey),
      position: "bottom",
      onEnter: () => {
        if (sectionsExpanded) {
          (sectionsExpanded as Record<string, boolean>)[sectionKey] = true;
        }
        onSectionExpanded?.();
      },
    };
  }

  static getHelpSteps(
    translationService: TranslationService,
    sectionsExpanded?: ThemeEditorSections | Record<string, boolean>,
    onSectionExpanded?: () => void,
  ): GuideStep[] {
    const t = translationService;
    return [
      {
        title: t.translate("THM_HELP_WELCOME_TITLE"),
        content: t.translate("THM_HELP_WELCOME_CONTENT"),
        position: "center",
      },
      {
        targetId: "editor-object-nav",
        selector: "#editor-object-nav",
        title: t.translate("THM_HELP_SELECTOR_TITLE"),
        content: t.translate("THM_HELP_SELECTOR_CONTENT"),
        position: "bottom",
      },
      getEditorToolbarHelpStep(t, true),
      {
        targetId: "theme-controls-bar",
        selector: "#theme-controls-bar",
        title: t.translate("THM_HELP_TOP_SELECTORS_TITLE"),
        content: t.translate("THM_HELP_TOP_SELECTORS_CONTENT"),
        position: "bottom",
      },
      this.buildSectionHelpStep(
        t,
        "theme-flags-section",
        "THM_HELP_FLAGS_TITLE",
        "THM_HELP_FLAGS_CONTENT",
        "flags",
        sectionsExpanded,
        onSectionExpanded,
      ),
      this.buildSectionHelpStep(
        t,
        "theme-countdown-section",
        "THM_HELP_COUNTDOWN_TITLE",
        "THM_HELP_COUNTDOWN_CONTENT",
        "countdown",
        sectionsExpanded,
        onSectionExpanded,
      ),
      this.buildSectionHelpStep(
        t,
        "theme-fuel-section",
        "THM_HELP_FUEL_TITLE",
        "THM_HELP_FUEL_CONTENT",
        "fuelGauge",
        sectionsExpanded,
        onSectionExpanded,
      ),
      this.buildSectionHelpStep(
        t,
        "theme-audio-section",
        "THM_HELP_AUDIO_TITLE",
        "THM_HELP_AUDIO_CONTENT",
        "audio",
        sectionsExpanded,
        onSectionExpanded,
      ),
      this.buildSectionHelpStep(
        t,
        "theme-driver-audio-section",
        "THM_HELP_DRIVER_AUDIO_TITLE",
        "THM_HELP_DRIVER_AUDIO_CONTENT",
        "driverAudioOverrides",
        sectionsExpanded,
        onSectionExpanded,
      ),
      this.buildSectionHelpStep(
        t,
        "theme-window-themes-section",
        "THM_HELP_WINDOW_ROLES_TITLE",
        "THM_HELP_WINDOW_ROLES_CONTENT",
        "windowThemes",
        sectionsExpanded,
        onSectionExpanded,
      ),
    ];
  }
}

export function buildThemeEditorHelpSteps(
  ctx: ThemeEditorHelpContext,
): GuideStep[] {
  const sections = ctx.sectionsExpanded || {
    flags: false,
    countdown: false,
    fuelGauge: false,
    audio: false,
    driverAudioOverrides: false,
    windowThemes: false,
  };
  return ThemeEditorHelpHelper.getHelpSteps(
    ctx.translationService,
    sections,
    () => {
      if (ctx.expandSection) {
        if (sections["flags"]) ctx.expandSection("flags");
        if (sections["countdown"]) ctx.expandSection("countdown");
        if (sections["fuelGauge"]) ctx.expandSection("fuelGauge");
        if (sections["audio"]) ctx.expandSection("audio");
        if (sections["driverAudioOverrides"])
          ctx.expandSection("driverAudioOverrides");
        if (sections["windowThemes"]) ctx.expandSection("windowThemes");
      }
      ctx.onSectionExpanded?.();
    },
  );
}
