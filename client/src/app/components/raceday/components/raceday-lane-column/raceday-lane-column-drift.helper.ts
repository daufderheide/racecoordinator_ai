import {
  AbsoluteWidgetNode,
  LaneColumnWidgetSettings,
} from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import {
  BadgeIndicatorSpec,
  resolveBadgeIndicatorDisplayText,
  resolveBadgeIndicatorSpec,
} from "@app/utils/badge-indicator.utils";

const WIDGET_COLUMN_KEY_ALIASES: Record<string, string> = {
  "average-score": "averageScore",
  averageScore: "averageScore",
  "drift-indicator": "driftIndicator",
  driftIndicator: "driftIndicator",
  "min-lap-time-indicator": "minLapTimeIndicator",
  minLapTimeIndicator: "minLapTimeIndicator",
  "false-start-indicator": "falseStartIndicator",
  falseStartIndicator: "falseStartIndicator",
  "last-lap-time-indicator": "lastLapTimeIndicator",
  lastLapTimeIndicator: "lastLapTimeIndicator",
  "overall-last-lap-time-indicator": "overallLastLapTimeIndicator",
  overallLastLapTimeIndicator: "overallLastLapTimeIndicator",
  "step-up-status": "stepUpStatus",
  stepUpStatus: "stepUpStatus",
};

export function resolveLaneColumnKey(
  settings: LaneColumnWidgetSettings,
  widget: AbsoluteWidgetNode | null | undefined,
): string {
  if (settings.columnKey) return settings.columnKey;
  const type = widget?.widgetType;
  if (type && WIDGET_COLUMN_KEY_ALIASES[type]) {
    return WIDGET_COLUMN_KEY_ALIASES[type];
  }
  return type && type.startsWith("custom:") ? type : "lastLapTime";
}

export function resolveColumnBadgeSpec(
  columnKey: string | undefined,
  widget: AbsoluteWidgetNode | null | undefined,
): BadgeIndicatorSpec | undefined {
  return resolveBadgeIndicatorSpec(columnKey, widget?.widgetType);
}

export function isDriftIndicatorColumn(
  columnKey: string,
  widget: AbsoluteWidgetNode | null | undefined,
): boolean {
  return resolveColumnBadgeSpec(columnKey, widget)?.kind === "drift";
}

export function isDriftIndicatorProperty(key: string | undefined): boolean {
  return resolveBadgeIndicatorSpec(key)?.kind === "drift";
}

export function isMinLapTimeIndicatorColumn(
  columnKey: string,
  widget: AbsoluteWidgetNode | null | undefined,
): boolean {
  return resolveColumnBadgeSpec(columnKey, widget)?.kind === "minLapTime";
}

export function isMinLapTimeIndicatorProperty(
  key: string | undefined,
): boolean {
  return resolveBadgeIndicatorSpec(key)?.kind === "minLapTime";
}

export function isFalseStartIndicatorColumn(
  columnKey: string,
  widget: AbsoluteWidgetNode | null | undefined,
): boolean {
  return resolveColumnBadgeSpec(columnKey, widget)?.kind === "falseStart";
}

export function isFalseStartIndicatorProperty(
  key: string | undefined,
): boolean {
  return resolveBadgeIndicatorSpec(key)?.kind === "falseStart";
}

export function isBadgeIndicatorActive(
  spec: BadgeIndicatorSpec | undefined,
  isUIEditorMode: boolean,
  targetDriver: DriverHeatData | null | undefined,
): boolean {
  if (!spec) return false;
  if (isUIEditorMode) return true;
  return spec.isDriverActive(targetDriver);
}

export function isDriftActive(
  isUIEditorMode: boolean,
  targetDriver: DriverHeatData | null | undefined,
): boolean {
  return isBadgeIndicatorActive(
    resolveBadgeIndicatorSpec("driftIndicator"),
    isUIEditorMode,
    targetDriver,
  );
}

export function isMinLapTimeActive(
  isUIEditorMode: boolean,
  targetDriver: DriverHeatData | null | undefined,
): boolean {
  return isBadgeIndicatorActive(
    resolveBadgeIndicatorSpec("minLapTimeIndicator"),
    isUIEditorMode,
    targetDriver,
  );
}

export function isFalseStartActive(
  isUIEditorMode: boolean,
  targetDriver: DriverHeatData | null | undefined,
): boolean {
  return isBadgeIndicatorActive(
    resolveBadgeIndicatorSpec("falseStartIndicator"),
    isUIEditorMode,
    targetDriver,
  );
}

export function isDriftImageMode(settings: LaneColumnWidgetSettings): boolean {
  return settings.displayMode === "image";
}

export function resolveAssetUrl(raw: string, serverUrl?: string): string {
  if (!raw) return "";
  if (raw.startsWith("http") || raw.startsWith("data:")) return raw;
  if (!serverUrl || serverUrl.includes("undefined")) return raw;
  const base = serverUrl.endsWith("/") ? serverUrl.slice(0, -1) : serverUrl;
  const path = raw.startsWith("/") ? raw : "/" + raw;
  return base + path;
}

export function getDriftImageUrl(
  settings: LaneColumnWidgetSettings,
  isUIEditorMode: boolean,
  serverUrl?: string,
): string {
  const raw = settings.imageUrl || "";
  if (!raw && isUIEditorMode) {
    return 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="384" height="239" viewBox="0 0 384 239"><rect width="384" height="239" fill="%231e293b"/><text x="192" y="120" font-family="sans-serif" font-size="16" fill="%2394a3b8" text-anchor="middle">No Drift Image Selected</text></svg>';
  }
  return resolveAssetUrl(raw, serverUrl);
}

export function getBadgeDisplayText(
  spec: BadgeIndicatorSpec,
  settings: LaneColumnWidgetSettings,
  translate: (key: string) => string,
): string {
  return resolveBadgeIndicatorDisplayText(spec, settings, null, translate);
}

export function getDriftDisplayText(
  settings: LaneColumnWidgetSettings,
  translate: (key: string) => string,
): string {
  return getBadgeDisplayText(
    resolveBadgeIndicatorSpec("driftIndicator")!,
    settings,
    translate,
  );
}

export function getMinLapTimeDisplayText(
  settings: LaneColumnWidgetSettings,
  translate: (key: string) => string,
): string {
  return getBadgeDisplayText(
    resolveBadgeIndicatorSpec("minLapTimeIndicator")!,
    settings,
    translate,
  );
}

export function getFalseStartDisplayText(
  settings: LaneColumnWidgetSettings,
  translate: (key: string) => string,
): string {
  return getBadgeDisplayText(
    resolveBadgeIndicatorSpec("falseStartIndicator")!,
    settings,
    translate,
  );
}

export function getEffectiveMainDriftFontSize(
  settings: LaneColumnWidgetSettings,
  isScaleAuto: boolean,
): number | null {
  if (isScaleAuto) {
    return null;
  }
  if (settings.minFontSize != null || settings.maxFontSize != null) {
    return null;
  }
  return settings.valueFontSize || null;
}

export function isInsetDriftImageMode(
  settings: LaneColumnWidgetSettings,
  anchor: string,
): boolean {
  const cfg = settings.insetsConfig?.[anchor];
  return cfg?.displayMode === "image";
}

export function resolveInsetImageAssetUrl(
  rawUrl: string | undefined,
  isUIEditorMode: boolean,
  serverUrl?: string,
): string {
  const raw = rawUrl || "";
  if (!raw && isUIEditorMode) {
    return 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60" viewBox="0 0 100 60"><rect width="100" height="60" fill="%231e293b"/><text x="50" y="35" font-family="sans-serif" font-size="10" fill="%2394a3b8" text-anchor="middle">No Image</text></svg>';
  }
  return resolveAssetUrl(raw, serverUrl);
}

export function getInsetDriftImageUrl(
  settings: LaneColumnWidgetSettings,
  anchor: string,
  isUIEditorMode: boolean,
  serverUrl?: string,
): string {
  const cfg = settings.insetsConfig?.[anchor];
  return resolveInsetImageAssetUrl(cfg?.imageUrl, isUIEditorMode, serverUrl);
}

export function getInsetBadgeDisplayText(
  spec: BadgeIndicatorSpec,
  settings: LaneColumnWidgetSettings,
  anchor: string,
  translate: (key: string) => string,
): string {
  const cfg = settings.insetsConfig?.[anchor];
  return resolveBadgeIndicatorDisplayText(spec, cfg, settings, translate);
}

export function getInsetDriftDisplayText(
  settings: LaneColumnWidgetSettings,
  anchor: string,
  translate: (key: string) => string,
): string {
  return getInsetBadgeDisplayText(
    resolveBadgeIndicatorSpec("driftIndicator")!,
    settings,
    anchor,
    translate,
  );
}

export function getInsetMinLapTimeDisplayText(
  settings: LaneColumnWidgetSettings,
  anchor: string,
  translate: (key: string) => string,
): string {
  return getInsetBadgeDisplayText(
    resolveBadgeIndicatorSpec("minLapTimeIndicator")!,
    settings,
    anchor,
    translate,
  );
}

export function getInsetFalseStartDisplayText(
  settings: LaneColumnWidgetSettings,
  anchor: string,
  translate: (key: string) => string,
): string {
  return getInsetBadgeDisplayText(
    resolveBadgeIndicatorSpec("falseStartIndicator")!,
    settings,
    anchor,
    translate,
  );
}
