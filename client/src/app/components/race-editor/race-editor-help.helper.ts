import { getEditorToolbarHelpStep } from "@app/components/shared/toolbar/toolbar.component";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { PRACTICE_SECTION_ID } from "./race-editor-nav.helper";
import { RaceEditorSections } from "./race-editor-ui.helper";

interface ExpanderHelpDef {
  targetId: string;
  titleKey: string;
  contentKey: string;
  sectionKey: keyof RaceEditorSections;
}

/** In the order of the page, which follows the section menu. */
const EXPANDER_HELP_DEFS: ExpanderHelpDef[] = [
  {
    targetId: "general-section",
    titleKey: "RE_HELP_EXPANDER_GENERAL_TITLE",
    contentKey: "RE_HELP_EXPANDER_GENERAL_CONTENT",
    sectionKey: "general",
  },
  {
    targetId: "practice-format-section",
    titleKey: "RE_PRACTICE_FORMAT_HEADER",
    contentKey: "RE_HELP_EXPANDER_PRACTICE_FORMAT_CONTENT",
    sectionKey: "practice_format",
  },
  {
    targetId: "heats-section",
    titleKey: "RE_HELP_EXPANDER_HEATS_TITLE",
    contentKey: "RE_HELP_EXPANDER_HEATS_CONTENT",
    sectionKey: "heats",
  },
  {
    targetId: "group-section",
    titleKey: "RE_HELP_EXPANDER_GROUPS_TITLE",
    contentKey: "RE_HELP_EXPANDER_GROUPS_CONTENT",
    sectionKey: "groups",
  },
  {
    targetId: "team-options-section",
    titleKey: "RE_HELP_EXPANDER_TEAM_OPTIONS_TITLE",
    contentKey: "RE_HELP_EXPANDER_TEAM_OPTIONS_CONTENT",
    sectionKey: "team",
  },
  {
    targetId: "crash-and-learn-section",
    titleKey: "RE_HELP_EXPANDER_CRASH_AND_LEARN_TITLE",
    contentKey: "RE_HELP_EXPANDER_CRASH_AND_LEARN_CONTENT",
    sectionKey: "crash_and_learn",
  },
  {
    targetId: "start-method-section",
    titleKey: "RE_HELP_EXPANDER_START_METHOD_TITLE",
    contentKey: "RE_HELP_EXPANDER_START_METHOD_CONTENT",
    sectionKey: "start_method",
  },
  {
    targetId: "scoring-section",
    titleKey: "RE_HELP_EXPANDER_SCORING_TITLE",
    contentKey: "RE_HELP_EXPANDER_SCORING_CONTENT",
    sectionKey: "scoring",
  },
  {
    targetId: "points-scoring-section",
    titleKey: "RE_HELP_EXPANDER_POINTS_SCORING_TITLE",
    contentKey: "RE_HELP_EXPANDER_POINTS_SCORING_CONTENT",
    sectionKey: "points_scoring",
  },
  {
    targetId: "season-points-section",
    titleKey: "RE_HELP_EXPANDER_SEASON_POINTS_TITLE",
    contentKey: "RE_HELP_EXPANDER_SEASON_POINTS_CONTENT",
    sectionKey: "season_points",
  },
  {
    targetId: "analog-fuel-section",
    titleKey: "RE_HELP_EXPANDER_ANALOG_FUEL_TITLE",
    contentKey: "RE_HELP_EXPANDER_ANALOG_FUEL_CONTENT",
    sectionKey: "fuel_analog",
  },
  {
    targetId: "digital-fuel-outer-section",
    titleKey: "RE_HELP_EXPANDER_DIGITAL_FUEL_TITLE",
    contentKey: "RE_HELP_EXPANDER_DIGITAL_FUEL_CONTENT",
    sectionKey: "fuel_digital",
  },
  {
    targetId: "media-images-section",
    titleKey: "RE_HELP_EXPANDER_MEDIA_IMAGES_TITLE",
    contentKey: "RE_HELP_EXPANDER_MEDIA_IMAGES_CONTENT",
    sectionKey: "media_images",
  },
  {
    targetId: "media-audio-section",
    titleKey: "RE_HELP_EXPANDER_MEDIA_AUDIO_TITLE",
    contentKey: "RE_HELP_EXPANDER_MEDIA_AUDIO_CONTENT",
    sectionKey: "media_audio",
  },
  {
    targetId: "media-driver-audio-section",
    titleKey: "RE_HELP_EXPANDER_DRIVER_AUDIO_OVERRIDES_TITLE",
    contentKey: "RE_HELP_EXPANDER_DRIVER_AUDIO_OVERRIDES_CONTENT",
    sectionKey: "media_driver_audio",
  },
  {
    targetId: "tech-flags-section",
    titleKey: "RE_HELP_EXPANDER_TECH_FLAGS_TITLE",
    contentKey: "RE_HELP_EXPANDER_TECH_FLAGS_CONTENT",
    sectionKey: "tech_flags",
  },
];

export class RaceEditorHelpHelper {
  static getHelpSteps(
    translationService: TranslationService,
    sectionsExpanded: any,
    onSectionExpanded?: () => void,
    practice = false,
  ): GuideStep[] {
    const t = translationService;
    return [
      // 1) Race editor: Brief overview of the race editor and a link to the help center
      {
        title: t.translate("RE_HELP_WELCOME_TITLE"),
        content: t.translate("RE_HELP_WELCOME_CONTENT"),
        position: "center",
      },
      // 2) Select race: Setup same as the driver/team editor. Highlight the selector and count
      {
        targetId: "editor-object-nav",
        selector: "#editor-object-nav",
        title: t.translate("RE_HELP_SELECTOR_TITLE"),
        content: t.translate("RE_HELP_SELECTOR_CONTENT"),
        position: "bottom",
      },
      // 3) Toolbar, use the same text and help center link as the driver. Point to pencil directly
      getEditorToolbarHelpStep(t, true),
      // 4) LHS: Points entire left panel (race name + section navigation)
      {
        targetId: "race-config-panel",
        selector: "#race-config-panel",
        title: t.translate("RE_HELP_LHS_TITLE"),
        content: t.translate("RE_HELP_LHS_CONTENT"),
        position: "right",
      },
      // 5) Point to each expander title and explain at a high level what each expander controls
      ...EXPANDER_HELP_DEFS.filter(
        // Only a practice has the Practice Format card (#471).
        (def) => practice || def.targetId !== PRACTICE_SECTION_ID,
      ).map((def) => ({
        targetId: def.targetId,
        selector: `#${def.targetId}`,
        title: t.translate(def.titleKey),
        content: t.translate(def.contentKey),
        position: "left" as const,
        onEnter: () => {
          if (sectionsExpanded) {
            sectionsExpanded[def.sectionKey] = true;
          }
          if (onSectionExpanded) {
            onSectionExpanded();
          }
        },
      })),
    ];
  }
}
