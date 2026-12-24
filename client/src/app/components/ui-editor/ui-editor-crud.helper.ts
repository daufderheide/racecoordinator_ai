import { CustomUI } from "@app/models/custom-ui";
import { TranslationService } from "@app/services/translation.service";

export const DEFAULT_RACEDAY_UI_NAMES = new Set([
  "default",
  "default ui",
  "racecoordinator ai",
  "racecoordinator ai (default)",
  "race coordinator 2",
  "race coordinator 2 (default)",
  "rc ai",
  "rc ai (default)",
  "rc2",
  "rc2 (default)",
  "race day (rc2)",
  "default ui layout",
  "raceday ui layout",
]);

export const DEFAULT_PRACTICE_UI_NAMES = new Set([
  "practice",
  "practice ui",
  "racecoordinator ai (practice)",
  "race coordinator 2 (practice)",
  "rc ai (practice)",
  "rc2 (practice)",
  "practice (rc2)",
  "default practice ui layout",
  "practice ui layout",
]);

export const DEFAULT_FUEL_UI_NAMES = new Set([
  "fuel",
  "fuel ui",
  "racecoordinator ai (fuel)",
  "race coordinator 2 (fuel)",
  "rc ai (fuel)",
  "rc2 (fuel)",
  "fuel (rc2)",
  "default fuel ui layout",
  "fuel ui layout",
]);

export const DEFAULT_DRIVER_STATION_UI_NAMES = new Set([
  "driver station",
  "driver station ui",
  "racecoordinator ai (driver station)",
  "race coordinator 2 (driver station)",
  "rc ai (driver station)",
  "rc2 (driver station)",
  "driver station (rc2)",
  "default driver station ui layout",
  "driver station ui layout",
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

const WINDOW_FACTORY_UI_NAME_KEYS: Record<
  string,
  { key: string; names: string[] }
> = {
  heat_results_ui_layout_rc2: {
    key: "UE_LABEL_HEAT_RESULTS_UI",
    names: [
      "rc ai (heat results)",
      "rc2 (heat results)",
      "heat results (rc2)",
      "heat results",
    ],
  },
  race_results_ui_layout_rc2: {
    key: "UE_LABEL_RACE_RESULTS_UI",
    names: [
      "rc ai (race results)",
      "rc2 (race results)",
      "race results (rc2)",
      "race results",
    ],
  },
  season_results_ui_layout_rc2: {
    key: "UE_LABEL_SEASON_RESULTS_UI",
    names: [
      "rc ai (season results)",
      "rc2 (season results)",
      "season results (rc2)",
      "season results",
    ],
  },
  prediction_results_ui_layout_rc2: {
    key: "UE_LABEL_PREDICTION_RESULTS_UI",
    names: [
      "rc ai (prediction results)",
      "rc2 (prediction results)",
      "prediction results (rc2)",
      "predictions & odds (rc2)",
      "prediction results",
    ],
  },
  elo_rankings_ui_layout_rc2: {
    key: "UE_LABEL_ELO_RANKINGS_UI",
    names: [
      "rc ai (elo rankings)",
      "rc2 (elo rankings)",
      "elo rankings (rc2)",
      "driver rankings (rc2)",
      "elo rankings",
    ],
  },
  driver_results_ui_layout_rc2: {
    key: "UE_LABEL_DRIVER_RESULTS_UI",
    names: [
      "rc ai (driver results)",
      "rc2 (driver results)",
      "driver results (rc2)",
      "driver results",
    ],
  },
};

export function getCustomUiDisplayNameKey(
  ui: CustomUI,
  translationService?: TranslationService,
): string {
  if (!ui) return "";
  const nameNorm = (ui.name || "").trim().toLowerCase();
  const entityId = ui.entity_id || (ui as any)?.id || (ui as any)?._id;
  if (entityId === "default_ui_layout_rc2") {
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
  if (entityId === "practice_ui_layout_rc2") {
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
  if (entityId === "default_fuel_ui_layout_rc2") {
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
  if (entityId === "driver_station_ui_layout_rc2") {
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
    ui.entity_id === "default_ui_layout_rc2" ||
    ui.entity_id === "practice_ui_layout_rc2" ||
    ui.entity_id === "default_fuel_ui_layout_rc2" ||
    ui.entity_id === "driver_station_ui_layout_rc2" ||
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
