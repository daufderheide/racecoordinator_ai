import { CustomUI } from "@app/models/custom-ui";
import { Theme } from "@app/models/theme";
import { TranslationService } from "@app/services/translation.service";
import { isEntityNameUnique } from "@app/utils/editor-utils";

export const DEFAULT_RACEDAY_UI_NAMES = new Set([
  "default",
  "default ui",
  "racecoordinator ai",
  "racecoordinator ai (default)",
  "rc ai",
  "rc ai (default)",
  "default ui layout",
  "raceday ui layout",
]);

export const DEFAULT_PRACTICE_UI_NAMES = new Set([
  "practice",
  "practice ui",
  "racecoordinator ai (practice)",
  "rc ai (practice)",
  "default practice ui layout",
  "practice ui layout",
]);

export const DEFAULT_FUEL_UI_NAMES = new Set([
  "fuel",
  "fuel ui",
  "racecoordinator ai (fuel)",
  "rc ai (fuel)",
  "default fuel ui layout",
  "fuel ui layout",
]);

export const DEFAULT_DRIVER_STATION_UI_NAMES = new Set([
  "driver station",
  "driver station ui",
  "racecoordinator ai (driver station)",
  "rc ai (driver station)",
  "default driver station ui layout",
  "driver station ui layout",
]);

export const DEFAULT_THEME_NAMES = new Set([
  "default",
  "racecoordinator ai",
  "racecoordinator ai (default)",
  "rc ai",
  "rc ai (default)",
  "classic",
  "classic theme",
  "default theme",
]);

export const DEFAULT_PRACTICE_THEME_NAMES = new Set([
  "racecoordinator ai (practice)",
  "rc ai (practice)",
  "practice",
  "practice theme",
]);

export const DEFAULT_FUEL_THEME_NAMES = new Set([
  "racecoordinator ai (fuel)",
  "rc ai (fuel)",
  "fuel",
  "fuel theme",
]);

export const DEFAULT_DRIVER_STATION_THEME_NAMES = new Set([
  "racecoordinator ai (driver station)",
  "rc ai (driver station)",
  "driver station",
  "driver station theme",
]);

export function isLegacyRacedayUiName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_RACEDAY_UI_NAMES.has(name.trim().toLowerCase());
}

export function isLegacyPracticeUiName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_PRACTICE_UI_NAMES.has(name.trim().toLowerCase());
}

export function isLegacyFuelUiName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_FUEL_UI_NAMES.has(name.trim().toLowerCase());
}

export function isLegacyDriverStationUiName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_DRIVER_STATION_UI_NAMES.has(name.trim().toLowerCase());
}

export function isLegacyDefaultThemeName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_THEME_NAMES.has(name.trim().toLowerCase());
}

export function isLegacyPracticeThemeName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_PRACTICE_THEME_NAMES.has(name.trim().toLowerCase());
}

export function isLegacyFuelThemeName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_FUEL_THEME_NAMES.has(name.trim().toLowerCase());
}

const WINDOW_FACTORY_UI_NAME_KEYS: Record<
  string,
  { key: string; names: string[] }
> = {
  heat_results_ui_layout_rc_ai: {
    key: "UE_LABEL_HEAT_RESULTS_UI",
    names: ["rc ai (heat results)", "heat results"],
  },
  race_results_ui_layout_rc_ai: {
    key: "UE_LABEL_RACE_RESULTS_UI",
    names: ["rc ai (race results)", "race results"],
  },
  season_results_ui_layout_rc_ai: {
    key: "UE_LABEL_SEASON_RESULTS_UI",
    names: ["rc ai (season results)", "season results"],
  },
  prediction_results_ui_layout_rc_ai: {
    key: "UE_LABEL_PREDICTION_RESULTS_UI",
    names: ["rc ai (prediction results)", "prediction results"],
  },
  elo_rankings_ui_layout_rc_ai: {
    key: "UE_LABEL_ELO_RANKINGS_UI",
    names: ["rc ai (elo rankings)", "elo rankings"],
  },
  driver_results_ui_layout_rc_ai: {
    key: "UE_LABEL_DRIVER_RESULTS_UI",
    names: ["rc ai (driver results)", "driver results"],
  },
};

const WINDOW_FACTORY_THEME_NAME_KEYS: Record<
  string,
  { key: string; names: string[] }
> = {
  heat_results_theme_rc_ai: {
    key: "UE_LABEL_HEAT_RESULTS_THEME",
    names: ["rc ai (heat results)", "heat results"],
  },
  race_results_theme_rc_ai: {
    key: "UE_LABEL_RACE_RESULTS_THEME",
    names: ["rc ai (race results)", "race results"],
  },
  season_results_theme_rc_ai: {
    key: "UE_LABEL_SEASON_RESULTS_THEME",
    names: ["rc ai (season results)", "season results"],
  },
  prediction_results_theme_rc_ai: {
    key: "UE_LABEL_PREDICTION_RESULTS_THEME",
    names: ["rc ai (prediction results)", "prediction results"],
  },
  elo_rankings_theme_rc_ai: {
    key: "UE_LABEL_ELO_RANKINGS_THEME",
    names: ["rc ai (elo rankings)", "elo rankings"],
  },
  driver_results_theme_rc_ai: {
    key: "UE_LABEL_DRIVER_RESULTS_THEME",
    names: ["rc ai (driver results)", "driver results"],
  },
};

export function isLegacyDriverStationThemeName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  return DEFAULT_DRIVER_STATION_THEME_NAMES.has(name.trim().toLowerCase());
}

export function getCustomUiDisplayNameKey(
  ui: CustomUI,
  translationService?: TranslationService,
): string {
  if (!ui) return "";
  const nameNorm = (ui.name || "").trim().toLowerCase();
  const entityId = ui.entity_id || (ui as any)?.id || (ui as any)?._id;
  if (entityId === "default_ui_layout_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_DEFAULT_RACEDAY_UI")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_RACEDAY_UI_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_DEFAULT_RACEDAY_UI";
    }
    return ui.name || "";
  }
  if (entityId === "practice_ui_layout_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_DEFAULT_PRACTICE_UI")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_PRACTICE_UI_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_DEFAULT_PRACTICE_UI";
    }
    return ui.name || "";
  }
  if (entityId === "default_fuel_ui_layout_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_DEFAULT_FUEL_UI")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_FUEL_UI_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_DEFAULT_FUEL_UI";
    }
    return ui.name || "";
  }
  if (entityId === "driver_station_ui_layout_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_DEFAULT_DRIVER_STATION_UI")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_DRIVER_STATION_UI_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_DEFAULT_DRIVER_STATION_UI";
    }
    return ui.name || "";
  }
  if (entityId && WINDOW_FACTORY_UI_NAME_KEYS[entityId]) {
    const entry = WINDOW_FACTORY_UI_NAME_KEYS[entityId];
    const translated = translationService
      ?.translate(entry.key)
      ?.trim()
      .toLowerCase();
    if (
      entry.names.includes(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return entry.key;
    }
    return ui.name || "";
  }
  return ui.name || "UE_LABEL_DEFAULT_UI";
}

export function isCustomUiDefault(ui: CustomUI): boolean {
  return (
    ui.is_default ||
    ui.entity_id === "default_ui_layout_rc_ai" ||
    ui.entity_id === "practice_ui_layout_rc_ai" ||
    ui.entity_id === "default_fuel_ui_layout_rc_ai" ||
    ui.entity_id === "driver_station_ui_layout_rc_ai" ||
    Boolean(ui.entity_id && WINDOW_FACTORY_UI_NAME_KEYS[ui.entity_id])
  );
}

export function isCustomUiNameInvalid(
  ui: CustomUI,
  allUis: CustomUI[],
): boolean {
  if (!ui.name || !ui.name.trim()) return true;
  const trimmed = ui.name.trim().toLowerCase();
  return allUis.some(
    (other) =>
      other.entity_id !== ui.entity_id &&
      other.name?.trim().toLowerCase() === trimmed,
  );
}

export function getThemeDisplayNameKey(
  theme: Theme,
  translationService?: TranslationService,
): string {
  if (!theme) return "";
  const nameNorm = (theme.name || "").trim().toLowerCase();
  const entityId = theme.entity_id || (theme as any)?.id || (theme as any)?._id;
  if (entityId === "practice_theme_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_PRACTICE_THEME")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_PRACTICE_THEME_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_PRACTICE_THEME";
    }
    return theme.name || "";
  }
  if (entityId === "default_fuel_theme_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_FUEL_THEME")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_FUEL_THEME_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_FUEL_THEME";
    }
    return theme.name || "";
  }
  if (entityId === "driver_station_theme_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_DRIVER_STATION_THEME")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_DRIVER_STATION_THEME_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_DRIVER_STATION_THEME";
    }
    return theme.name || "";
  }
  if (entityId && WINDOW_FACTORY_THEME_NAME_KEYS[entityId]) {
    const entry = WINDOW_FACTORY_THEME_NAME_KEYS[entityId];
    const translated = translationService
      ?.translate(entry.key)
      ?.trim()
      .toLowerCase();
    if (
      entry.names.includes(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return entry.key;
    }
    return theme.name || "";
  }
  if (theme.is_default || entityId === "default_classic_rc_ai") {
    const translated = translationService
      ?.translate("UE_LABEL_DEFAULT_THEME")
      ?.trim()
      .toLowerCase();
    if (
      DEFAULT_THEME_NAMES.has(nameNorm) ||
      (translated && nameNorm === translated)
    ) {
      return "UE_LABEL_DEFAULT_THEME";
    }
    return theme.name || "";
  }
  return theme.name || entityId || "";
}

export function isThemeDefault(theme: Theme): boolean {
  return (
    theme.is_default ||
    theme.entity_id === "default_classic_rc_ai" ||
    theme.entity_id === "practice_theme_rc_ai" ||
    theme.entity_id === "default_fuel_theme_rc_ai" ||
    theme.entity_id === "driver_station_theme_rc_ai" ||
    Boolean(theme.entity_id && WINDOW_FACTORY_THEME_NAME_KEYS[theme.entity_id])
  );
}

export function isThemeNameDuplicate(
  theme: Theme,
  allThemes: Theme[],
): boolean {
  if (!theme.name?.trim()) return false;
  return !isEntityNameUnique(theme.name, theme.entity_id, allThemes);
}

export function isThemeNameInvalid(theme: Theme, allThemes: Theme[]): boolean {
  if (!theme.name?.trim()) return true;
  return isThemeNameDuplicate(theme, allThemes);
}

export function buildDuplicateEntityName(
  currentName: string,
  isDefault: boolean,
  defaultKey: string,
  translationService: TranslationService,
): string {
  const baseName = isDefault
    ? translationService.translate(defaultKey)
    : currentName;
  const copySuffix = translationService.translate("UE_LABEL_COPY_SUFFIX");
  return baseName + copySuffix;
}

export function generateUniqueCustomUiName(
  baseName: string,
  existingUis: CustomUI[],
): string {
  const trimmedBase = (baseName || "New UI Layout").trim();
  const lowerBase = trimmedBase.toLowerCase();
  const exists = (existingUis || []).some(
    (u) => (u.name || "").trim().toLowerCase() === lowerBase,
  );
  if (!exists) {
    return trimmedBase;
  }
  let suffix = 2;
  while (true) {
    const candidate = `${trimmedBase} ${suffix}`;
    const candidateLower = candidate.toLowerCase();
    if (
      !(existingUis || []).some(
        (u) => (u.name || "").trim().toLowerCase() === candidateLower,
      )
    ) {
      return candidate;
    }
    suffix++;
  }
}

export function generateUniqueThemeName(
  baseName: string,
  existingThemes: Theme[],
): string {
  const trimmedBase = (baseName || "New Theme").trim();
  const lowerBase = trimmedBase.toLowerCase();
  const exists = (existingThemes || []).some(
    (t) => (t.name || "").trim().toLowerCase() === lowerBase,
  );
  if (!exists) {
    return trimmedBase;
  }
  let suffix = 2;
  while (true) {
    const candidate = `${trimmedBase} ${suffix}`;
    const candidateLower = candidate.toLowerCase();
    if (
      !(existingThemes || []).some(
        (t) => (t.name || "").trim().toLowerCase() === candidateLower,
      )
    ) {
      return candidate;
    }
    suffix++;
  }
}
