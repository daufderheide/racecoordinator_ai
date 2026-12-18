import { GAP_MIGRATION_MAP } from "@app/components/raceday/utils/lane-view-migration.helper";

function clampDecimal(val: any): number {
  return Math.min(3, Math.max(0, Number(val)));
}

function clampIntSetting(
  settings: any,
  key: string,
  min: number,
  max: number,
  fallback: number,
  minValid: number = 0,
  strictlyPositive = false,
): void {
  if (settings[key] === undefined) return;
  const parsed = Number(settings[key]);
  const valid =
    !isNaN(parsed) &&
    (strictlyPositive ? parsed > minValid : parsed >= minValid);
  settings[key] = valid
    ? Math.min(max, Math.max(min, Math.round(parsed)))
    : fallback;
}

export function normalizeLaneColumnSettings(s: any): any {
  const current = s || {};
  if (!current["layoutOrientation"]) {
    current["layoutOrientation"] = "vertical";
  }
  if (!current["backgroundColor"]) {
    current["backgroundColor"] = "#000000";
  }
  if (
    !current["textColor"] ||
    (current["textColor"] === "#000000" &&
      current["backgroundColor"] === "#000000")
  ) {
    current["textColor"] = "#ffffff";
  }
  if (!current["bindingMode"]) {
    current["bindingMode"] = "lane";
  }

  const colKey = current["columnKey"];
  if (colKey && GAP_MIGRATION_MAP[colKey]) {
    const mapping = GAP_MIGRATION_MAP[colKey];
    current["columnKey"] = mapping.columnKey;
    if (!current["gapTarget"]) {
      current["gapTarget"] = mapping.gapTarget;
    }
    if (!current["gapMode"]) {
      current["gapMode"] = mapping.gapMode;
    }
  }

  if (current["insets"] && typeof current["insets"] === "object") {
    for (const [anchor, insetVal] of Object.entries(current["insets"])) {
      if (typeof insetVal === "string" && GAP_MIGRATION_MAP[insetVal]) {
        const mapping = GAP_MIGRATION_MAP[insetVal];
        current["insets"][anchor] = mapping.columnKey;
        if (!current["insetsConfig"]) {
          current["insetsConfig"] = {};
        }
        if (!current["insetsConfig"][anchor]) {
          current["insetsConfig"][anchor] = {};
        }
        current["insetsConfig"][anchor].columnKey = mapping.columnKey;
        if (!current["insetsConfig"][anchor].gapTarget) {
          current["insetsConfig"][anchor].gapTarget = mapping.gapTarget;
        }
        if (!current["insetsConfig"][anchor].gapMode) {
          current["insetsConfig"][anchor].gapMode = mapping.gapMode;
        }
      }
    }
  }

  if (current["insetsConfig"] && typeof current["insetsConfig"] === "object") {
    for (const [, cfg] of Object.entries(current["insetsConfig"])) {
      if (
        cfg &&
        (cfg as any).columnKey &&
        GAP_MIGRATION_MAP[(cfg as any).columnKey]
      ) {
        const mapping = GAP_MIGRATION_MAP[(cfg as any).columnKey];
        (cfg as any).columnKey = mapping.columnKey;
        if (!(cfg as any).gapTarget) {
          (cfg as any).gapTarget = mapping.gapTarget;
        }
        if (!(cfg as any).gapMode) {
          (cfg as any).gapMode = mapping.gapMode;
        }
      }
    }
  }

  return current;
}

export function sanitizeLaneColumnSettings(
  currentSettings: any,
  isCustomWidget: boolean,
): void {
  if (currentSettings["timeDecimalPlaces"] !== undefined) {
    currentSettings["timeDecimalPlaces"] = clampDecimal(
      currentSettings["timeDecimalPlaces"],
    );
  }
  if (currentSettings["showPartialHeats"] !== undefined) {
    currentSettings["showPartialHeats"] = Boolean(
      currentSettings["showPartialHeats"],
    );
  }
  if (currentSettings["decimalPlaces"] !== undefined) {
    currentSettings["decimalPlaces"] = clampDecimal(
      currentSettings["decimalPlaces"],
    );
    if (isCustomWidget) {
      currentSettings["lapDecimalPlaces"] = currentSettings["decimalPlaces"];
    }
  } else if (
    isCustomWidget &&
    currentSettings["lapDecimalPlaces"] !== undefined
  ) {
    currentSettings["lapDecimalPlaces"] = clampDecimal(
      currentSettings["lapDecimalPlaces"],
    );
    currentSettings["decimalPlaces"] = currentSettings["lapDecimalPlaces"];
  } else if (currentSettings["lapDecimalPlaces"] !== undefined) {
    currentSettings["lapDecimalPlaces"] = clampDecimal(
      currentSettings["lapDecimalPlaces"],
    );
  }
  if (currentSettings["insetTimeDecimalPlaces"] !== undefined) {
    currentSettings["insetTimeDecimalPlaces"] = clampDecimal(
      currentSettings["insetTimeDecimalPlaces"],
    );
  }
  if (currentSettings["insetLapDecimalPlaces"] !== undefined) {
    currentSettings["insetLapDecimalPlaces"] = clampDecimal(
      currentSettings["insetLapDecimalPlaces"],
    );
  }
  if (currentSettings["timeSubsecondThreshold"] !== undefined) {
    currentSettings["timeSubsecondThreshold"] = Math.max(
      0,
      Number(currentSettings["timeSubsecondThreshold"]),
    );
  }
  if (currentSettings["timeSubsecondDecimals"] !== undefined) {
    currentSettings["timeSubsecondDecimals"] = clampDecimal(
      currentSettings["timeSubsecondDecimals"],
    );
  }

  clampIntSetting(currentSettings, "lastLapsCount", 1, 9999, 5, 0, true);
  clampIntSetting(
    currentSettings,
    "lastLapsBorderWidth",
    0,
    10,
    currentSettings["borderWidth"] ?? 1,
  );
  clampIntSetting(
    currentSettings,
    "lastLapsBorderRadius",
    0,
    32,
    currentSettings["borderRadius"] ?? 8,
  );
  clampIntSetting(
    currentSettings,
    "lastLapsBorderMargin",
    -50,
    100,
    0,
    -Infinity,
  );
  clampIntSetting(currentSettings, "lastLapsBestLapBorderWidth", 0, 10, 1);
  clampIntSetting(currentSettings, "lastLapsBestLapBorderRadius", 0, 32, 4);
}
