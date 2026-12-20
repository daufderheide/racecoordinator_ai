import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

/** The tour of steps 1 and 2: who's available, and who's racing. */
export function getDriverHelpSteps(
  translationService: TranslationService,
): GuideStep[] {
  return [
    {
      title: translationService.translate("RDS_HELP_WELCOME_TITLE"),
      content: translationService.translate("RDS_HELP_WELCOME_CONTENT"),
    },
    {
      targetId: "rdl-driver-pool",
      title: translationService.translate("RDS_HELP_DRIVER_AVAILABLE_TITLE"),
      content: translationService.translate("RDS_HELP_STEPS_POOL_CONTENT"),
      position: "right",
    },
    {
      targetId: "rdl-racing-list",
      title: translationService.translate("RDS_HELP_DRIVER_RACING_TITLE"),
      content: translationService.translate("RDS_HELP_STEPS_RACING_CONTENT"),
      position: "right",
    },
  ];
}

/** The tour of step 3: the race, the season, Start / Demo, and the menu bar. */
export function getRaceHelpSteps(
  translationService: TranslationService,
): GuideStep[] {
  return [
    {
      targetId: "rdl-race-box",
      title: translationService.translate("RDS_HELP_RACE_SEASON_TITLE"),
      content: translationService.translate("RDS_HELP_STEPS_RACE_CONTENT"),
      position: "left",
    },
    {
      targetId: "rdl-season-box",
      title: translationService.translate("RDS_HELP_STEPS_SEASON_TITLE"),
      content: translationService.translate("RDS_HELP_STEPS_SEASON_CONTENT"),
      position: "left",
    },
    {
      targetId: "race-controls",
      title: translationService.translate("RDS_HELP_START_RACE_TITLE"),
      content: translationService.translate("RDS_HELP_START_RACE_CONTENT"),
      position: "top",
    },
    {
      targetId: "setup-menu-bar",
      title: translationService.translate("RDS_HELP_MENU_BAR_TITLE"),
      content: translationService.translate("RDS_HELP_MENU_BAR_CONTENT"),
      position: "bottom",
    },
  ];
}

export function getRacedaySetupHelpSteps(
  translationService: TranslationService,
): GuideStep[] {
  return [
    ...getDriverHelpSteps(translationService),
    ...getRaceHelpSteps(translationService),
  ];
}
