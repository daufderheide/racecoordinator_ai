import { getCustomUiDisplayNameKey } from "@app/components/ui-editor/ui-editor-crud.helper";
import { Race } from "@app/models/race";
import {
  DEFAULT_CUSTOM_UI_ID,
  DRIVER_STATION_CUSTOM_UI_ID,
  FUEL_CUSTOM_UI_ID,
  PRACTICE_CUSTOM_UI_ID,
} from "@app/models/race-media";
import { TranslationService } from "@app/services/translation.service";
import { getContrastColor as utilsGetContrastColor } from "@app/utils/color.utils";

const ENUM_TRANSLATION_KEYS: Record<string, string> = {
  LAP_COUNT: "RE_LAP_COUNT",
  FASTEST_LAP: "SS_BONUS_FASTEST_LAP",
  TOTAL_TIME: "DR_HEADER_TOTAL",
  AVERAGE_LAP: "UE_INSPECTOR_HEAT_LIST_SUMMARY_COL_AVG_LAP",
  POINTS: "RE_OR_POINTS",
  LAP: "RE_FINISH_METHOD_LAP",
  TIMED: "RE_FINISH_METHOD_TIMED",
};

/**
 * Formats an enum string for UI display, resolving known scoring and finish
 * method values via TranslationService with a title-cased fallback.
 */
export function formatEnumDisplay(
  value: string | undefined,
  translationService?: TranslationService,
): string {
  if (!value) return "";
  const key = ENUM_TRANSLATION_KEYS[value.trim().toUpperCase()];
  if (key && translationService) {
    const translated = translationService.translate(key);
    if (translated && translated !== key) {
      return translated;
    }
  }
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

export function getHeatRotationTypeDisplay(
  type: string | undefined,
  translationService: TranslationService,
): string {
  if (!type) return "";
  const key = `RE_ROTATION_${type
    .replace(/([A-Z])/g, "_$1")
    .toUpperCase()
    .replace(/^_/, "")}`;
  const translated = translationService.translate(key);
  return translated && translated !== key
    ? translated
    : type.replace(/([A-Z])/g, " $1").trim();
}

export function isPracticeRace(race: any): boolean {
  return !!(race?.practice || race?.heat_rotation_type === "Practice");
}

export function getHeatRankingDisplay(
  race: any,
  translationService: TranslationService,
): string {
  if (isPracticeRace(race)) {
    return translationService.translate("GEN_UNRANKED");
  }
  return formatEnumDisplay(
    race?.heat_scoring?.heat_ranking,
    translationService,
  );
}

export function getOverallRankingDisplay(
  race: any,
  translationService: TranslationService,
): string {
  if (isPracticeRace(race)) {
    return translationService.translate("GEN_UNRANKED");
  }
  return formatEnumDisplay(
    race?.overall_scoring?.ranking_method,
    translationService,
  );
}

export function getFinishValueDisplay(
  race: any,
  translationService: TranslationService,
): string {
  const val = race?.heat_scoring?.finish_value;
  if (val === 0 || val === "0") {
    return translationService.translate("GEN_INFINITE");
  }
  return val !== undefined && val !== null ? String(val) : "";
}

export function getLayoutDisplayNameKey(
  layout: any,
  translationService: TranslationService,
): string {
  if (!layout) return "";
  return getCustomUiDisplayNameKey(layout, translationService);
}

export function getLayoutDisplay(
  race: any,
  layouts: any[],
  translationService: TranslationService,
): string {
  const layoutList = layouts || [];
  const defaultLayout = layoutList.find(
    (l) => l.is_default || l.entity_id === DEFAULT_CUSTOM_UI_ID,
  );
  const layoutId =
    race?.layout_id || defaultLayout?.entity_id || DEFAULT_CUSTOM_UI_ID;
  const layout = layoutList.find(
    (l) => (l.entity_id || (l as any).id || (l as any)._id) === layoutId,
  );
  if (layout) {
    const key = getLayoutDisplayNameKey(layout, translationService);
    return translationService.translate(key) || layout.name || layoutId;
  }
  if (layoutId === DEFAULT_CUSTOM_UI_ID) {
    return (
      translationService.translate("UE_LABEL_DEFAULT_RACEDAY_UI") ||
      "Race Day (RC2)"
    );
  }
  if (layoutId === PRACTICE_CUSTOM_UI_ID) {
    return (
      translationService.translate("UE_LABEL_DEFAULT_PRACTICE_UI") ||
      "Practice (RC2)"
    );
  }
  if (layoutId === FUEL_CUSTOM_UI_ID) {
    return (
      translationService.translate("UE_LABEL_DEFAULT_FUEL_UI") || "Fuel (RC2)"
    );
  }
  if (layoutId === DRIVER_STATION_CUSTOM_UI_ID) {
    return (
      translationService.translate("UE_LABEL_DEFAULT_DRIVER_STATION_UI") ||
      "Driver Station (RC2)"
    );
  }
  return layoutId;
}

export function isHandsFree(race?: any): boolean {
  if (!race) {
    return false;
  }
  return (race.auto_advance_time ?? 0) > 0 && (race.auto_start_time ?? 0) > 0;
}

export function hasWarmup(race?: any): boolean {
  if (!race) {
    return false;
  }
  return (
    (race.auto_advance_warmup_time ?? 0) > 0 ||
    (race.auto_start_warmup_time ?? 0) > 0
  );
}

export function getItemRaceId(item: any): string {
  if (!item) return "";
  return item.raceId || item.race_id || "";
}

export function getItemMaxDrivers(item: any): number {
  if (!item) return 0;
  return item.maxDrivers !== undefined
    ? item.maxDrivers
    : item.max_drivers !== undefined
      ? item.max_drivers
      : 0;
}

export function getRaceFinishMethod(
  raceId: string,
  races: Race[],
  translationService?: TranslationService,
): string {
  const race: any = races.find((rc) => rc.entity_id === raceId);
  if (!race) return "";
  const fm =
    race.heat_scoring?.finish_method || race.heat_scoring?.finishMethod;
  return formatEnumDisplay(fm, translationService);
}

export function getRaceFinishValue(
  raceId: string,
  races: Race[],
  translationService: TranslationService,
): string {
  const race: any = races.find((rc) => rc.entity_id === raceId);
  if (!race) return "";
  const val =
    race.heat_scoring?.finish_value !== undefined
      ? race.heat_scoring?.finish_value
      : race.heat_scoring?.finishValue;
  if (val === 0 || val === "0") {
    return translationService.translate("GEN_INFINITE");
  }
  return val !== undefined && val !== null ? String(val) : "";
}

export function getEventDriverLimitWarning(
  event: any,
  selectedParticipantsCount: number,
  races: Race[],
  translationService: TranslationService,
): string | null {
  if (event && event.races && event.races.length > 0) {
    const race0 = event.races[0];
    const maxDrivers = getItemMaxDrivers(race0);
    const raceId = getItemRaceId(race0);
    if (maxDrivers > 0 && selectedParticipantsCount > maxDrivers) {
      const r = races.find((rc) => rc.entity_id === raceId);
      const raceName = r ? r.name : raceId;
      return (
        translationService.translate("RDS_EVENT_WARNING_LIMIT", {
          limit: maxDrivers,
          raceName: raceName,
        }) ||
        `Warning: Only the top ${maxDrivers} drivers will participate in ${raceName}.`
      );
    }
  }
  return null;
}

export function getStartRaceTooltip(
  hasSelectedParticipants: boolean,
  translationService: TranslationService,
): string {
  if (hasSelectedParticipants) return "";
  return translationService.translate("RDS_START_RACE_TOOLTIP");
}

export function getRaceCardBackgroundClass(index: number): string {
  const backgrounds = ["card-bg-gp", "card-bg-tt"];
  return backgrounds[index % backgrounds.length];
}

export function getContrastColor(color: string | undefined): string {
  return utilsGetContrastColor(color);
}

export function getTrackName(
  race: any,
  tracks: any[],
  translationService: TranslationService,
): string {
  if (!race?.track_entity_id) {
    return translationService.translate("GEN_NONE") || "None";
  }
  const track = tracks.find((t: any) => t.entity_id === race.track_entity_id);
  return track?.name || race.track_entity_id;
}

/**
 * Splits the localized application title into main text and trailing accent token
 * for splash screen rendering, falling back cleanly before translations load.
 */
export function getSplashTitleParts(
  translationsLoaded: boolean,
  translationService: TranslationService,
): { prefix: string; accent: string } {
  const raw = translationsLoaded
    ? translationService.translate("APP_TITLE")
    : "";
  const title = !raw || raw === "APP_TITLE" ? "Race Coordinator 2" : raw.trim();
  const lastSpace = title.lastIndexOf(" ");
  if (lastSpace > 0) {
    return {
      prefix: title.slice(0, lastSpace),
      accent: title.slice(lastSpace + 1),
    };
  }
  return { prefix: title, accent: "" };
}
