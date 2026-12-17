import type { DriverHeatData } from "@app/race/driver_heat_data";

export type BadgeIndicatorKind = "drift" | "minLapTime" | "falseStart";

export type BadgeIndicatorTextProp =
  | "driftText"
  | "minLapTimeText"
  | "falseStartText";

export interface BadgeIndicatorSpec {
  readonly kind: BadgeIndicatorKind;
  readonly widgetType:
    | "drift-indicator"
    | "min-lap-time-indicator"
    | "false-start-indicator";
  readonly columnKey:
    | "driftIndicator"
    | "minLapTimeIndicator"
    | "falseStartIndicator";
  readonly textProp: BadgeIndicatorTextProp;
  readonly defaultText: string;
  readonly translateKey: string;
  readonly columnLabelKey: string;
  readonly widgetTypeLabelKey: string;
  readonly cssClass: string;
  readonly inactiveClass: string;
  readonly testId: string;
  readonly altText: string;
  readonly schemaIcon: string;
  readonly inspectorIcon: string;
  readonly inspectorSectionId: string;
  readonly inspectorSectionKey: string;
  readonly inspectorTextLabelKey: string;
  readonly isDriverActive: (hd: DriverHeatData | null | undefined) => boolean;
}

export const BADGE_INDICATOR_SPECS: readonly BadgeIndicatorSpec[] = [
  {
    kind: "drift",
    widgetType: "drift-indicator",
    columnKey: "driftIndicator",
    textProp: "driftText",
    defaultText: "Drift",
    translateKey: "RD_DRIFT_LAP",
    columnLabelKey: "RD_COL_DRIFT_INDICATOR",
    widgetTypeLabelKey: "UE_WIDGET_TYPE_DRIFT_INDICATOR",
    cssClass: "drift-indicator",
    inactiveClass: "drift-inactive",
    testId: "drift-badge",
    altText: "Drift Indicator",
    schemaIcon: "drive_eta",
    inspectorIcon: "navigation",
    inspectorSectionId: "drift-indicator-inspector-section",
    inspectorSectionKey: "UE_INSPECTOR_DRIFT_INDICATOR_SECTION",
    inspectorTextLabelKey: "UE_INSPECTOR_DRIFT_TEXT",
    isDriverActive: (hd) => Boolean(hd?.isLastLapDrift),
  },
  {
    kind: "minLapTime",
    widgetType: "min-lap-time-indicator",
    columnKey: "minLapTimeIndicator",
    textProp: "minLapTimeText",
    defaultText: "Min Lap",
    translateKey: "RD_MIN_LAP_TIME",
    columnLabelKey: "RD_COL_MIN_LAP_TIME_INDICATOR",
    widgetTypeLabelKey: "UE_WIDGET_TYPE_MIN_LAP_TIME_INDICATOR",
    cssClass: "min-lap-time-indicator",
    inactiveClass: "min-lap-time-inactive",
    testId: "min-lap-time-badge",
    altText: "Min Lap Time Indicator",
    schemaIcon: "timer_off",
    inspectorIcon: "timer_off",
    inspectorSectionId: "min-lap-time-indicator-inspector-section",
    inspectorSectionKey: "UE_INSPECTOR_MIN_LAP_TIME_INDICATOR_SECTION",
    inspectorTextLabelKey: "UE_INSPECTOR_MIN_LAP_TIME_TEXT",
    isDriverActive: (hd) => Boolean(hd?.isMinLapTime),
  },
  {
    kind: "falseStart",
    widgetType: "false-start-indicator",
    columnKey: "falseStartIndicator",
    textProp: "falseStartText",
    defaultText: "False Start",
    translateKey: "RD_FALSE_START",
    columnLabelKey: "RD_COL_FALSE_START_INDICATOR",
    widgetTypeLabelKey: "UE_WIDGET_TYPE_FALSE_START_INDICATOR",
    cssClass: "false-start-indicator",
    inactiveClass: "false-start-inactive",
    testId: "false-start-badge",
    altText: "False Start Indicator",
    schemaIcon: "warning",
    inspectorIcon: "warning",
    inspectorSectionId: "false-start-indicator-inspector-section",
    inspectorSectionKey: "UE_INSPECTOR_FALSE_START_INDICATOR_SECTION",
    inspectorTextLabelKey: "UE_INSPECTOR_FALSE_START_TEXT",
    isDriverActive: (hd) => Boolean(hd?.isFalseStart),
  },
];

const SPEC_BY_KEY = new Map<string, BadgeIndicatorSpec>();
for (const spec of BADGE_INDICATOR_SPECS) {
  SPEC_BY_KEY.set(spec.widgetType, spec);
  SPEC_BY_KEY.set(spec.columnKey, spec);
}

/**
 * Resolves a badge indicator descriptor from a column key or widget type
 * (ignoring any `_suffix` appended for duplicate columns).
 */
export function resolveBadgeIndicatorSpec(
  key?: string | null,
  widgetType?: string | null,
): BadgeIndicatorSpec | undefined {
  if (key) {
    const normalized = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    const base = normalized.split("_")[0];
    const match = SPEC_BY_KEY.get(base);
    if (match) return match;
  }
  if (widgetType) {
    const base = widgetType.split("_")[0];
    return SPEC_BY_KEY.get(base);
  }
  return undefined;
}

/** Resolves the display label for a badge indicator from inset/widget settings and i18n. */
export function resolveBadgeIndicatorDisplayText(
  spec: BadgeIndicatorSpec,
  primaryConfig?: Record<string, any> | null,
  fallbackConfig?: Record<string, any> | null,
  translate?: (key: string) => string,
): string {
  const customText =
    primaryConfig?.[spec.textProp] || fallbackConfig?.[spec.textProp];
  return customText || translate?.(spec.translateKey) || spec.defaultText;
}
