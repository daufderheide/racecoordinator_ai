import { BASE_AVAILABLE_COLUMNS } from "@app/components/ui-editor/ui-editor-constants";
import {
  generateUniqueCustomUiName,
  getCustomUiDisplayNameKey,
  isCustomUiDefault,
} from "@app/components/ui-editor/ui-editor-crud.helper";
import {
  getDefaultLayoutResetData,
  LayoutImportResult,
} from "@app/components/ui-editor/ui-editor-io.helper";
import { CustomUI } from "@app/models/custom-ui";
import { Settings } from "@app/models/settings";
import { NavigationService } from "@app/services/navigation.service";
import { TranslationService } from "@app/services/translation.service";
import { deepCopy } from "@app/utils/clone.utils";
import { isEntityNameUnique, SelectItem } from "@app/utils/editor-utils";
import { naturalSortCompare } from "@app/utils/sorting.utils";

export const LAYOUT_AVAILABLE_COLUMNS: { key: string; label: string }[] = [
  ...BASE_AVAILABLE_COLUMNS,
];

export interface LayoutTemplateOption {
  id: string;
  name: string;
}

export function createFallbackDefaultLayouts(
  racedayLayout?: any,
  practiceRacedayLayout?: any,
): CustomUI[] {
  const defaultSettings = new Settings();
  return [
    {
      entity_id: "default_ui_layout_rc_ai",
      name: "RC AI",
      is_default: true,
      layoutJson: JSON.stringify(racedayLayout || Settings.DEFAULT_LAYOUT),
      columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
      columnLayoutsJson: JSON.stringify(defaultSettings.columnLayouts),
      columnVisibilityJson: JSON.stringify(defaultSettings.columnVisibility),
      columnWidthsJson: JSON.stringify(defaultSettings.columnWidths),
      columnAnchorsJson: JSON.stringify(defaultSettings.columnAnchors),
    },
    {
      entity_id: "practice_ui_layout_rc_ai",
      name: "RC AI (Practice)",
      is_default: true,
      layoutJson: JSON.stringify(
        practiceRacedayLayout || Settings.DEFAULT_PRACTICE_LAYOUT,
      ),
      columnsJson: JSON.stringify(Settings.DEFAULT_PRACTICE_COLUMNS),
      columnLayoutsJson: JSON.stringify(defaultSettings.practiceColumnLayouts),
      columnVisibilityJson: JSON.stringify(
        defaultSettings.practiceColumnVisibility,
      ),
      columnWidthsJson: JSON.stringify(defaultSettings.practiceColumnWidths),
      columnAnchorsJson: JSON.stringify(defaultSettings.practiceColumnAnchors),
    },
    {
      entity_id: "default_fuel_ui_layout_rc_ai",
      name: "RC AI (Fuel)",
      is_default: true,
      layoutJson: JSON.stringify(Settings.DEFAULT_FUEL_LAYOUT),
      columnsJson: JSON.stringify(Settings.DEFAULT_FUEL_COLUMNS),
      columnLayoutsJson: JSON.stringify({
        laneNumber: { "center-center": "laneNumber" },
        "driver.nickname": {
          "center-center": "driver.nickname",
          "bottom-right": "participant.team.name",
          "bottom-left": "driverViewQrCode",
        },
        "imageset_fuel-gauge-builtin": {
          "center-center": "imageset_fuel-gauge-builtin",
        },
        lapCount: {
          "center-center": "lapCount",
          "bottom-left": "flag",
        },
        lastLapTime: {
          "center-center": "lastLapTime",
          "top-right": "bestLapTime",
          "bottom-right": "averageLapTime",
        },
        gap: {
          "center-center": "gap",
          "bottom-right": "gapPosition",
        },
      }),
      columnVisibilityJson: JSON.stringify({
        "imageset_fuel-gauge-builtin": "FuelRaceOnly",
      }),
      columnWidthsJson: JSON.stringify({
        lapCount: 210,
        "imageset_fuel-gauge-builtin": 210,
        lastLapTime: 310,
        gap: 310,
      }),
      columnAnchorsJson: JSON.stringify({}),
    },
    {
      entity_id: "driver_station_ui_layout_rc_ai",
      name: "Driver Station",
      is_default: true,
      layoutJson: JSON.stringify(Settings.DEFAULT_DRIVER_STATION_LAYOUT),
      columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
      columnLayoutsJson: JSON.stringify(defaultSettings.columnLayouts),
      columnVisibilityJson: JSON.stringify(defaultSettings.columnVisibility),
      columnWidthsJson: JSON.stringify(defaultSettings.columnWidths),
      columnAnchorsJson: JSON.stringify(defaultSettings.columnAnchors),
    },
  ];
}

export function syncLayoutSettingsWithDefaults(
  layouts: CustomUI[],
  racedayLayout?: any,
  practiceRacedayLayout?: any,
): void {
  const defaultSettings = new Settings();
  for (const ui of layouts) {
    const isPractice = ui.entity_id === "practice_ui_layout_rc_ai";
    if (!ui.columnLayoutsJson) {
      ui.columnLayoutsJson = JSON.stringify(
        isPractice
          ? defaultSettings.practiceColumnLayouts
          : defaultSettings.columnLayouts,
      );
    }
    if (!ui.columnVisibilityJson) {
      ui.columnVisibilityJson = JSON.stringify(
        isPractice
          ? defaultSettings.practiceColumnVisibility
          : defaultSettings.columnVisibility,
      );
    }
    if (!ui.columnWidthsJson) {
      ui.columnWidthsJson = JSON.stringify(
        isPractice
          ? defaultSettings.practiceColumnWidths
          : defaultSettings.columnWidths,
      );
    }
    if (!ui.columnAnchorsJson) {
      ui.columnAnchorsJson = JSON.stringify(
        isPractice
          ? defaultSettings.practiceColumnAnchors
          : defaultSettings.columnAnchors,
      );
    }
  }
  if (racedayLayout?.widgets?.length) {
    const defaultUi = layouts.find(
      (u) => u.entity_id === "default_ui_layout_rc_ai",
    );
    if (
      defaultUi &&
      (!defaultUi.layoutJson ||
        defaultUi.layoutJson === "{}" ||
        defaultUi.layoutJson === "[]" ||
        defaultUi.layoutJson === JSON.stringify(Settings.DEFAULT_LAYOUT))
    ) {
      defaultUi.layoutJson = JSON.stringify(racedayLayout);
    }
  }
  if (practiceRacedayLayout?.widgets?.length) {
    const practiceUi = layouts.find(
      (u) => u.entity_id === "practice_ui_layout_rc_ai",
    );
    if (
      practiceUi &&
      (!practiceUi.layoutJson ||
        practiceUi.layoutJson === "{}" ||
        practiceUi.layoutJson === "[]" ||
        practiceUi.layoutJson ===
          JSON.stringify(Settings.DEFAULT_PRACTICE_LAYOUT))
    ) {
      practiceUi.layoutJson = JSON.stringify(practiceRacedayLayout);
    }
  }
}

export function areLayoutsEqual(
  a: CustomUI | null | undefined,
  b: CustomUI | null | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.entity_id === b.entity_id &&
    (a.name || "") === (b.name || "") &&
    (a.is_default || false) === (b.is_default || false) &&
    (a.layoutJson || "") === (b.layoutJson || "") &&
    (a.columnsJson || "") === (b.columnsJson || "") &&
    (a.columnLayoutsJson || "") === (b.columnLayoutsJson || "") &&
    (a.columnVisibilityJson || "") === (b.columnVisibilityJson || "") &&
    (a.columnWidthsJson || "") === (b.columnWidthsJson || "") &&
    (a.columnAnchorsJson || "") === (b.columnAnchorsJson || "") &&
    JSON.stringify(a.driver_audio_overrides || {}) ===
      JSON.stringify(b.driver_audio_overrides || {})
  );
}

export function cloneLayout(ui: CustomUI): CustomUI {
  return deepCopy(ui);
}

export function isLayoutNameUnique(
  name: string | null | undefined,
  currentId: string | undefined,
  allLayouts: CustomUI[],
): boolean {
  return isEntityNameUnique(name, currentId, allLayouts);
}

export function getLayoutDisplayName(
  ui: CustomUI,
  translationService?: TranslationService,
): string {
  if (!ui) return "";
  const key = getCustomUiDisplayNameKey(ui, translationService);
  if (key && translationService) {
    const translated = translationService.translate(key);
    if (translated && translated !== key) {
      return translated;
    }
  }
  return ui.name || "";
}

export function buildLayoutSelectItems(
  layouts: CustomUI[] | null | undefined,
  translationService?: TranslationService,
): SelectItem[] {
  if (!layouts || layouts.length === 0) {
    return [];
  }
  return layouts
    .map((ui) => ({
      id: ui.entity_id,
      name: getLayoutDisplayName(ui, translationService),
    }))
    .sort((a, b) => naturalSortCompare(a.name, b.name));
}

export function buildLayoutTemplateOptions(
  allLayouts: CustomUI[],
  translationService?: TranslationService,
): LayoutTemplateOption[] {
  const defaultIds = [
    "default_ui_layout_rc_ai",
    "practice_ui_layout_rc_ai",
    "default_fuel_ui_layout_rc_ai",
    "driver_station_ui_layout_rc_ai",
    "heat_results_ui_layout_rc_ai",
    "race_results_ui_layout_rc_ai",
    "season_results_ui_layout_rc_ai",
    "prediction_results_ui_layout_rc_ai",
    "elo_rankings_ui_layout_rc_ai",
    "driver_results_ui_layout_rc_ai",
  ];
  const keyMap: Record<string, string> = {
    default_ui_layout_rc_ai: "UE_LABEL_DEFAULT_RACEDAY_UI",
    practice_ui_layout_rc_ai: "UE_LABEL_DEFAULT_PRACTICE_UI",
    default_fuel_ui_layout_rc_ai: "UE_LABEL_DEFAULT_FUEL_UI",
    driver_station_ui_layout_rc_ai: "UE_LABEL_DEFAULT_DRIVER_STATION_UI",
    heat_results_ui_layout_rc_ai: "UE_LABEL_HEAT_RESULTS_UI",
    race_results_ui_layout_rc_ai: "UE_LABEL_RACE_RESULTS_UI",
    season_results_ui_layout_rc_ai: "UE_LABEL_SEASON_RESULTS_UI",
    prediction_results_ui_layout_rc_ai: "UE_LABEL_PREDICTION_RESULTS_UI",
    elo_rankings_ui_layout_rc_ai: "UE_LABEL_ELO_RANKINGS_UI",
    driver_results_ui_layout_rc_ai: "UE_LABEL_DRIVER_RESULTS_UI",
  };
  const options: LayoutTemplateOption[] = [];
  for (const id of defaultIds) {
    const existing = allLayouts.find((u) => u.entity_id === id);
    let displayName = "";
    if (existing) {
      displayName = getLayoutDisplayName(existing, translationService);
    } else {
      displayName = translationService?.translate(keyMap[id]) || id;
    }
    options.push({ id, name: displayName });
  }
  const emptyName =
    translationService?.translate("LE_TEMPLATE_EMPTY") || "Empty Layout";
  options.push({ id: "empty", name: emptyName });
  return options;
}

export function resolveTemplateSource(
  templateId: string | undefined,
  allLayouts?: CustomUI[],
): CustomUI | "empty" | null {
  if (templateId === "empty") {
    return "empty";
  }
  const targetId = templateId || "default_ui_layout_rc_ai";
  if (targetId === "default_ui_layout_rc_ai") {
    const resetData = getDefaultLayoutResetData(false);
    return {
      entity_id: "default_ui_layout_rc_ai",
      name: "RC AI",
      is_default: true,
      layoutJson: JSON.stringify(resetData.defaultLayout),
      columnsJson: JSON.stringify(resetData.columns),
      columnLayoutsJson: JSON.stringify(resetData.columnLayouts),
      columnVisibilityJson: JSON.stringify(resetData.columnVisibility),
      columnWidthsJson: JSON.stringify(resetData.columnWidths),
      columnAnchorsJson: JSON.stringify(resetData.columnAnchors),
    };
  }
  if (targetId === "practice_ui_layout_rc_ai") {
    const resetData = getDefaultLayoutResetData(true);
    return {
      entity_id: "practice_ui_layout_rc_ai",
      name: "RC AI (Practice)",
      is_default: true,
      layoutJson: JSON.stringify(resetData.defaultLayout),
      columnsJson: JSON.stringify(resetData.columns),
      columnLayoutsJson: JSON.stringify(resetData.columnLayouts),
      columnVisibilityJson: JSON.stringify(resetData.columnVisibility),
      columnWidthsJson: JSON.stringify(resetData.columnWidths),
      columnAnchorsJson: JSON.stringify(resetData.columnAnchors),
    };
  }
  if (targetId === "driver_station_ui_layout_rc_ai") {
    const resetData = getDefaultLayoutResetData(
      false,
      undefined,
      undefined,
      true,
    );
    return {
      entity_id: "driver_station_ui_layout_rc_ai",
      name: "Driver Station",
      is_default: true,
      layoutJson: JSON.stringify(resetData.defaultLayout),
      columnsJson: JSON.stringify(resetData.columns),
      columnLayoutsJson: JSON.stringify(resetData.columnLayouts),
      columnVisibilityJson: JSON.stringify(resetData.columnVisibility),
      columnWidthsJson: JSON.stringify(resetData.columnWidths),
      columnAnchorsJson: JSON.stringify(resetData.columnAnchors),
    };
  }
  if (targetId === "default_fuel_ui_layout_rc_ai") {
    const resetData = getDefaultLayoutResetData(
      false,
      undefined,
      undefined,
      false,
      true,
    );
    return {
      entity_id: "default_fuel_ui_layout_rc_ai",
      name: "RC AI (Fuel)",
      is_default: true,
      layoutJson: JSON.stringify(resetData.defaultLayout),
      columnsJson: JSON.stringify(resetData.columns),
      columnLayoutsJson: JSON.stringify(resetData.columnLayouts),
      columnVisibilityJson: JSON.stringify(resetData.columnVisibility),
      columnWidthsJson: JSON.stringify(resetData.columnWidths),
      columnAnchorsJson: JSON.stringify(resetData.columnAnchors),
    };
  }
  if (allLayouts && allLayouts.length > 0) {
    const found = allLayouts.find((u) => u.entity_id === targetId);
    if (found) {
      return found;
    }
  }
  return null;
}

export function buildNewLayoutTemplate(
  baseName: string,
  existingLayouts: CustomUI[],
  templateSource?: CustomUI | "empty" | null,
): CustomUI {
  const newName = generateUniqueCustomUiName(baseName, existingLayouts);
  if (templateSource === "empty") {
    const resetData = getDefaultLayoutResetData(false);
    const emptyLayout = {
      ...resetData.defaultLayout,
      widgets: [],
    };
    return {
      "@id": 1,
      entity_id: "new",
      name: newName,
      is_default: false,
      layoutJson: JSON.stringify(emptyLayout),
      columnsJson: JSON.stringify(resetData.columns),
      columnLayoutsJson: JSON.stringify(resetData.columnLayouts),
      columnVisibilityJson: JSON.stringify(resetData.columnVisibility),
      columnWidthsJson: JSON.stringify(resetData.columnWidths),
      columnAnchorsJson: JSON.stringify(resetData.columnAnchors),
    };
  }

  if (templateSource) {
    return {
      "@id": 1,
      entity_id: "new",
      name: newName,
      is_default: false,
      layoutJson:
        templateSource.layoutJson ||
        JSON.stringify(getDefaultLayoutResetData(false).defaultLayout),
      columnsJson: templateSource.columnsJson || "[]",
      columnLayoutsJson: templateSource.columnLayoutsJson || "{}",
      columnVisibilityJson: templateSource.columnVisibilityJson || "{}",
      columnWidthsJson: templateSource.columnWidthsJson || "{}",
      columnAnchorsJson: templateSource.columnAnchorsJson || "{}",
      driver_audio_overrides: templateSource.driver_audio_overrides
        ? deepCopy(templateSource.driver_audio_overrides)
        : undefined,
    };
  }

  const resetData = getDefaultLayoutResetData(false);
  return {
    "@id": 1,
    entity_id: "new",
    name: newName,
    is_default: false,
    layoutJson: JSON.stringify(resetData.defaultLayout),
    columnsJson: JSON.stringify(resetData.columns),
    columnLayoutsJson: JSON.stringify(resetData.columnLayouts),
    columnVisibilityJson: JSON.stringify(resetData.columnVisibility),
    columnWidthsJson: JSON.stringify(resetData.columnWidths),
    columnAnchorsJson: JSON.stringify(resetData.columnAnchors),
  };
}

export function buildDuplicateLayoutTemplate(
  source: CustomUI,
  existingLayouts: CustomUI[],
): CustomUI {
  const baseName = `${source.name || "Layout"} Copy`;
  const newName = generateUniqueCustomUiName(baseName, existingLayouts);
  const cloned = cloneLayout(source);
  cloned.entity_id = "new";
  delete (cloned as any)._id;
  delete cloned["@id"];
  cloned.name = newName;
  cloned.is_default = false;
  return cloned;
}

export function buildImportedLayoutTemplate(
  rawJsonObj: any,
  importedData: NonNullable<LayoutImportResult["data"]>,
  fileName: string,
  existingLayouts: CustomUI[],
  fallbackName: string,
): CustomUI {
  const jsonName =
    typeof rawJsonObj?.name === "string" && rawJsonObj.name.trim()
      ? rawJsonObj.name.trim()
      : typeof rawJsonObj?.layoutExport?.name === "string" &&
          rawJsonObj.layoutExport.name.trim()
        ? rawJsonObj.layoutExport.name.trim()
        : "";
  const fileBaseName = (fileName || "")
    .replace(/([_-]?layout)?\.json$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
  const baseName = jsonName || fileBaseName || fallbackName || "New UI Layout";
  const newName = generateUniqueCustomUiName(baseName, existingLayouts || []);

  const created: CustomUI = {
    "@id": 1,
    entity_id: "new",
    name: newName,
    is_default: false,
    layoutJson: JSON.stringify(importedData.layout),
    columnsJson: JSON.stringify(importedData.columns),
    columnLayoutsJson: JSON.stringify(importedData.columnLayouts),
    columnVisibilityJson: JSON.stringify(importedData.columnVisibility),
    columnAnchorsJson: JSON.stringify(importedData.columnAnchors),
    columnWidthsJson: JSON.stringify(importedData.columnWidths),
  };

  if (
    rawJsonObj?.driver_audio_overrides &&
    typeof rawJsonObj.driver_audio_overrides === "object"
  ) {
    created.driver_audio_overrides = deepCopy(
      rawJsonObj.driver_audio_overrides,
    );
  }

  return created;
}

export function getLayoutUnsavedReasons(
  editing: CustomUI | null,
  original: CustomUI | null,
  allLayouts: CustomUI[],
  translationService: TranslationService,
): string[] {
  if (!editing || !original) return [];
  const reasons: string[] = [];

  if (!editing.name || !editing.name.trim()) {
    reasons.push(
      translationService.translate("LE_ERROR_NAME_INVALID") ||
        "Layout name cannot be empty",
    );
  } else if (
    !isLayoutNameUnique(editing.name, original.entity_id, allLayouts)
  ) {
    reasons.push(
      translationService.translate("LE_ERROR_NAME_INVALID") ||
        "Layout name must be unique",
    );
  }

  if (editing.name !== original.name) {
    reasons.push(
      translationService.translate("LE_LAYOUT_NAME") || "Layout Name",
    );
  }

  if (
    editing.layoutJson !== original.layoutJson ||
    editing.columnsJson !== original.columnsJson ||
    editing.columnLayoutsJson !== original.columnLayoutsJson ||
    editing.columnVisibilityJson !== original.columnVisibilityJson ||
    editing.columnWidthsJson !== original.columnWidthsJson ||
    editing.columnAnchorsJson !== original.columnAnchorsJson
  ) {
    reasons.push(
      translationService.translate("UE_HEADER_CUSTOM_UI_LAYOUTS") ||
        "Widget Layout Configuration",
    );
  }

  if (
    JSON.stringify(editing.driver_audio_overrides || {}) !==
    JSON.stringify(original.driver_audio_overrides || {})
  ) {
    reasons.push(
      translationService.translate("LE_DRIVER_AUDIO_OVERRIDES") ||
        "Driver Audio Overrides",
    );
  }

  return reasons;
}

export const LAYOUT_LAST_EDITED_STORAGE_KEY = "rc.last_edited_layout_id";
export const LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY =
  "rc.last_edited_layout_widgets";

export interface LayoutLastEditedWidgetState {
  widgetId: string;
  tab?: "widget" | "grid" | "column" | "inset" | string;
}

export function isGridElement(widget: any): boolean {
  if (!widget) return false;
  return Boolean(
    widget.customSettings?.["gridId"] || widget.customSettings?.gridId,
  );
}

export function getLastEditedWidgetForLayout(
  layoutId: string,
  navigationService?: NavigationService | null,
): LayoutLastEditedWidgetState | null {
  if (!layoutId) return null;
  const navValue = navigationService?.getLastEditedId?.(
    `layout_widget_${layoutId}`,
  );
  if (navValue) {
    try {
      const parsed = JSON.parse(navValue);
      if (parsed && typeof parsed === "object" && parsed.widgetId) {
        return parsed;
      }
    } catch (_e) {
      if (typeof navValue === "string") {
        return { widgetId: navValue };
      }
    }
  }
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY);
      if (raw) {
        const map = JSON.parse(raw);
        if (map && typeof map === "object" && map[layoutId]) {
          const item = map[layoutId];
          if (typeof item === "string") {
            return { widgetId: item };
          }
          if (item && typeof item === "object" && item.widgetId) {
            return item;
          }
        }
      }
    } catch (_e) {
      // Ignore storage errors
    }
  }
  return null;
}

export function setLastEditedWidgetForLayout(
  layoutId: string,
  state: LayoutLastEditedWidgetState,
  navigationService?: NavigationService | null,
): void {
  if (!layoutId || !state || !state.widgetId) return;
  navigationService?.setLastEditedId?.(
    `layout_widget_${layoutId}`,
    JSON.stringify(state),
  );
  if (typeof localStorage !== "undefined") {
    try {
      let map: Record<string, LayoutLastEditedWidgetState> = {};
      const raw = localStorage.getItem(LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY);
      if (raw) {
        try {
          map = JSON.parse(raw) || {};
        } catch (_e) {
          map = {};
        }
      }
      map[layoutId] = state;
      localStorage.setItem(
        LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY,
        JSON.stringify(map),
      );
    } catch (_e) {
      // Ignore storage errors
    }
  }
}

export function clearLastEditedWidgetForLayout(
  layoutId: string,
  navigationService?: NavigationService | null,
): void {
  if (!layoutId) return;
  navigationService?.clearLastEditedId?.(`layout_widget_${layoutId}`);
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY);
      if (raw) {
        const map = JSON.parse(raw) || {};
        delete map[layoutId];
        localStorage.setItem(
          LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY,
          JSON.stringify(map),
        );
      }
    } catch (_e) {
      // Ignore storage errors
    }
  }
}

export function clearAllLastEditedWidgets(
  _navigationService?: NavigationService | null,
): void {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(LAYOUT_LAST_EDITED_WIDGET_STORAGE_KEY);
    } catch (_e) {
      // Ignore storage errors
    }
  }
}

export function getLastEditedLayoutId(
  navigationService?: NavigationService | null,
): string | null {
  const navId = navigationService?.getLastEditedId?.("layout");
  if (navId) {
    return navId;
  }
  if (typeof localStorage !== "undefined") {
    try {
      return localStorage.getItem(LAYOUT_LAST_EDITED_STORAGE_KEY) || null;
    } catch (_e) {
      // Ignore storage errors
    }
  }
  return null;
}

export function setLastEditedLayoutId(
  id: string,
  navigationService?: NavigationService | null,
): void {
  if (!id) return;
  navigationService?.setLastEditedId?.("layout", id);
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(LAYOUT_LAST_EDITED_STORAGE_KEY, id);
    } catch (_e) {
      // Ignore storage errors
    }
  }
}

export function clearLastEditedLayoutId(
  navigationService?: NavigationService | null,
): void {
  navigationService?.clearLastEditedId?.("layout");
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(LAYOUT_LAST_EDITED_STORAGE_KEY);
    } catch (_e) {
      // Ignore storage errors
    }
  }
}

export function resolveInitialLayout(
  paramsId: string | null | undefined,
  allLayouts: CustomUI[],
  lastEditedId?: string | null,
): CustomUI | null {
  if (!allLayouts || allLayouts.length === 0) {
    return null;
  }
  if (paramsId) {
    const found = allLayouts.find((u) => u.entity_id === paramsId);
    if (found) {
      return found;
    }
  }
  if (lastEditedId) {
    const foundLast = allLayouts.find((u) => u.entity_id === lastEditedId);
    if (foundLast) {
      return foundLast;
    }
  }
  return allLayouts[0];
}

export { isCustomUiDefault };
