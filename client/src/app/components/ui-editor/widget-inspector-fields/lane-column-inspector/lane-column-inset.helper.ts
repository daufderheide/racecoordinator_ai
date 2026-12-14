import { isLastLapTimeIndicatorProperty } from "@app/components/raceday/components/raceday-lane-column/raceday-last-lap-indicator.helper";
import { GAP_MIGRATION_MAP } from "@app/components/raceday/utils/lane-view-migration.helper";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import { AbsoluteWidgetNode, InsetConfig } from "@app/models/settings";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { TranslationService } from "@app/services/translation.service";
import { resolveCustomWidgetName } from "@app/utils/custom-widget-name.utils";
import {
  formatTimerDisplay,
  TimerDisplayFormat,
  TimerSubsecondMode,
} from "@app/utils/timer-format.utils";

import { LaneColumnInsetStyleHelper } from "./lane-column-inset-style.helper";

export interface InsetAnchorDef {
  key: string;
  labelKey: string;
  shortLabel: string;
}

export const INSET_ANCHOR_POSITIONS: readonly InsetAnchorDef[] = [
  { key: "top-left", labelKey: "UE_ANCHOR_top-left", shortLabel: "TL" },
  { key: "top-center", labelKey: "UE_ANCHOR_top-center", shortLabel: "TC" },
  { key: "top-right", labelKey: "UE_ANCHOR_top-right", shortLabel: "TR" },
  { key: "center-left", labelKey: "UE_ANCHOR_center-left", shortLabel: "CL" },
  { key: "center-right", labelKey: "UE_ANCHOR_center-right", shortLabel: "CR" },
  { key: "bottom-left", labelKey: "UE_ANCHOR_bottom-left", shortLabel: "BL" },
  {
    key: "bottom-center",
    labelKey: "UE_ANCHOR_bottom-center",
    shortLabel: "BC",
  },
  { key: "bottom-right", labelKey: "UE_ANCHOR_bottom-right", shortLabel: "BR" },
];

export class LaneColumnInsetHelper {
  public static extractDroppedWidgetKey(event: DragEvent): string | undefined {
    if (!event.dataTransfer) return undefined;
    let key: string | undefined;
    try {
      const dataStr = event.dataTransfer.getData("application/json");
      if (dataStr) {
        const data = JSON.parse(dataStr);
        if (data.key) {
          key = data.key;
        } else if (data.type) {
          key = data.type;
        }
      }
    } catch (_) {}

    if (!key) {
      const text = event.dataTransfer.getData("text/plain");
      if (text) {
        key = text;
      }
    }

    if (key && key.startsWith("lane-col:")) {
      key = key.substring("lane-col:".length);
    }
    return key;
  }

  public static getWidgetDisplayName(
    key: string,
    availableColumns: { key: string; label: string }[],
    customWidgetService?: CustomWidgetService | null,
    translationService?: TranslationService,
  ): string {
    if (!key) return "";
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    if (normalizedKey.startsWith("custom:")) {
      const def = customWidgetService?.getWidgetDefinition(normalizedKey);
      return resolveCustomWidgetName(
        normalizedKey,
        def?.manifest,
        translationService,
      );
    }
    if (normalizedKey === "image") {
      return translationService
        ? translationService.translate("UE_WIDGET_TYPE_IMAGE")
        : "Image";
    }
    const colDef = availableColumns.find((c) => c.key === normalizedKey);
    if (colDef && translationService) {
      return translationService.translate(colDef.label);
    }
    return colDef ? colDef.label : normalizedKey;
  }

  public static getWidgetIcon(key: string): string {
    if (!key) return "add_circle_outline";
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    if (normalizedKey.startsWith("custom:")) return "extension";
    if (
      normalizedKey === "driftIndicator" ||
      normalizedKey === "drift-indicator"
    ) {
      return "navigation";
    }
    if (
      normalizedKey === "minLapTimeIndicator" ||
      normalizedKey === "min-lap-time-indicator"
    ) {
      return "timer_off";
    }
    if (isLastLapTimeIndicatorProperty(normalizedKey)) {
      return "swap_vert";
    }
    if (normalizedKey === "techFlag") return "flag";
    if (
      normalizedKey.includes("Time") ||
      normalizedKey === "totalTime" ||
      normalizedKey === "segmentTime"
    ) {
      return "schedule";
    }
    if (normalizedKey.includes("lap") || normalizedKey.includes("Lap")) {
      return "flag";
    }
    if (
      normalizedKey === "image" ||
      normalizedKey.startsWith("imageset_") ||
      normalizedKey === "flag" ||
      normalizedKey === "qrCode" ||
      normalizedKey === "driverViewQrCode" ||
      normalizedKey === "driver.avatarUrl"
    ) {
      return "image";
    }
    if (
      normalizedKey.includes("driver") ||
      normalizedKey.includes("participant")
    ) {
      return "person";
    }
    if (
      normalizedKey.includes("gap") ||
      normalizedKey.includes("rank") ||
      normalizedKey.includes("seed")
    ) {
      return "leaderboard";
    }
    if (normalizedKey.includes("fuel")) return "local_gas_station";
    if (
      normalizedKey.includes("mph") ||
      normalizedKey.includes("kph") ||
      normalizedKey.includes("fph")
    ) {
      return "speed";
    }
    return "widgets";
  }

  public static isCustomWidget(key: string | undefined): boolean {
    if (!key) return false;
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    return normalizedKey.startsWith("custom:");
  }

  public static isImageWidget(key: string | undefined): boolean {
    if (!key) return false;
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    return normalizedKey === "image";
  }

  public static isImageProperty(key: string | undefined): boolean {
    if (!key) return false;
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    return (
      normalizedKey === "image" ||
      normalizedKey.startsWith("imageset_") ||
      normalizedKey === "driver.avatarUrl" ||
      normalizedKey === "flag" ||
      normalizedKey === "qrCode" ||
      normalizedKey === "driverViewQrCode"
    );
  }

  public static getOrCreateInsetConfig =
    LaneColumnInsetStyleHelper.getOrCreateInsetConfig;

  public static getInsetTimeDisplayFormat(
    currentSettings: any,
    anchor: string,
  ): string {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor).timeDisplayFormat ||
      "dynamic"
    );
  }

  public static setInsetTimeDisplayFormat(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    this.getOrCreateInsetConfig(currentSettings, anchor).timeDisplayFormat =
      val as TimerDisplayFormat;
  }

  public static getInsetTimeSubsecondMode(
    currentSettings: any,
    anchor: string,
  ): string {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor).timeSubsecondMode ||
      "never"
    );
  }

  public static setInsetTimeSubsecondMode(
    currentSettings: any,
    anchor: string,
    val: string,
  ): void {
    this.getOrCreateInsetConfig(currentSettings, anchor).timeSubsecondMode =
      val as TimerSubsecondMode;
  }

  public static getInsetTimeSubsecondThreshold(
    currentSettings: any,
    anchor: string,
  ): number {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor)
        .timeSubsecondThreshold ?? 10
    );
  }

  public static setInsetTimeSubsecondThreshold(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    this.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    ).timeSubsecondThreshold = Math.max(0, Number(val) || 0);
  }

  public static getInsetTimeSubsecondDecimals(
    currentSettings: any,
    anchor: string,
  ): number {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor)
        .timeSubsecondDecimals ?? 2
    );
  }

  public static setInsetTimeSubsecondDecimals(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    this.getOrCreateInsetConfig(currentSettings, anchor).timeSubsecondDecimals =
      Math.min(3, Math.max(0, Number(val) || 0));
  }

  public static getInsetTimeDecimalPlaces(
    currentSettings: any,
    anchor: string,
  ): number {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor).timeDecimalPlaces ??
      3
    );
  }

  public static setInsetTimeDecimalPlaces(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    this.getOrCreateInsetConfig(currentSettings, anchor).timeDecimalPlaces =
      Math.min(3, Math.max(0, Number(val) || 0));
  }

  public static getInsetLapDecimalPlaces(
    currentSettings: any,
    anchor: string,
  ): number {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor).lapDecimalPlaces ?? 2
    );
  }

  public static setInsetLapDecimalPlaces(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.lapDecimalPlaces = Math.min(3, Math.max(0, Number(val) || 0));
  }

  public static getInsetDecimalPlaces(
    currentSettings: any,
    anchor: string,
  ): number {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor).decimalPlaces ?? 2
    );
  }

  public static setInsetDecimalPlaces(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.decimalPlaces = Math.min(3, Math.max(0, Number(val) || 0));
  }

  public static getInsetHeatsDisplayMode(
    currentSettings: any,
    anchor: string,
  ): "raced" | "remaining" {
    return (
      this.getOrCreateInsetConfig(currentSettings, anchor).heatsDisplayMode ||
      "raced"
    );
  }

  public static setInsetHeatsDisplayMode(
    currentSettings: any,
    anchor: string,
    val: "raced" | "remaining",
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.heatsDisplayMode = val;
  }

  public static getInsetDefaultHorizontalAlignment =
    LaneColumnInsetStyleHelper.getInsetDefaultHorizontalAlignment;
  public static getInsetDefaultVerticalAlignment =
    LaneColumnInsetStyleHelper.getInsetDefaultVerticalAlignment;
  public static getInsetHorizontalAlignment =
    LaneColumnInsetStyleHelper.getInsetHorizontalAlignment;
  public static setInsetHorizontalAlignment =
    LaneColumnInsetStyleHelper.setInsetHorizontalAlignment;
  public static getInsetVerticalAlignment =
    LaneColumnInsetStyleHelper.getInsetVerticalAlignment;
  public static setInsetVerticalAlignment =
    LaneColumnInsetStyleHelper.setInsetVerticalAlignment;
  public static getInsetHorizontalOffset =
    LaneColumnInsetStyleHelper.getInsetHorizontalOffset;
  public static setInsetHorizontalOffset =
    LaneColumnInsetStyleHelper.setInsetHorizontalOffset;
  public static getInsetVerticalOffset =
    LaneColumnInsetStyleHelper.getInsetVerticalOffset;
  public static setInsetVerticalOffset =
    LaneColumnInsetStyleHelper.setInsetVerticalOffset;
  public static getInsetFontWeight =
    LaneColumnInsetStyleHelper.getInsetFontWeight;
  public static setInsetFontWeight =
    LaneColumnInsetStyleHelper.setInsetFontWeight;
  public static getInsetFontStyle =
    LaneColumnInsetStyleHelper.getInsetFontStyle;
  public static setInsetFontStyle =
    LaneColumnInsetStyleHelper.setInsetFontStyle;
  public static getInsetLetterSpacing =
    LaneColumnInsetStyleHelper.getInsetLetterSpacing;
  public static setInsetLetterSpacing =
    LaneColumnInsetStyleHelper.setInsetLetterSpacing;
  public static getInsetTextTransform =
    LaneColumnInsetStyleHelper.getInsetTextTransform;
  public static setInsetTextTransform =
    LaneColumnInsetStyleHelper.setInsetTextTransform;
  public static getInsetFontFamily =
    LaneColumnInsetStyleHelper.getInsetFontFamily;
  public static setInsetFontFamily =
    LaneColumnInsetStyleHelper.setInsetFontFamily;
  public static getInsetFontSize = LaneColumnInsetStyleHelper.getInsetFontSize;
  public static setInsetFontSize = LaneColumnInsetStyleHelper.setInsetFontSize;
  public static getInsetTextColor =
    LaneColumnInsetStyleHelper.getInsetTextColor;
  public static setInsetTextColor =
    LaneColumnInsetStyleHelper.setInsetTextColor;

  public static getInsetPreview(
    currentSettings: any,
    anchor: string,
    seconds: number,
  ): string {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    return formatTimerDisplay(seconds, {
      format: cfg.timeDisplayFormat || "dynamic",
      subsecondMode: cfg.timeSubsecondMode || "never",
      subsecondThreshold: cfg.timeSubsecondThreshold ?? 10,
      subsecondDecimals: cfg.timeSubsecondDecimals ?? 2,
    });
  }

  public static isInsetTotalTime(key: string | undefined): boolean {
    if (!key) return false;
    const baseKey = key.split("_")[0];
    return baseKey === "totalTime" || baseKey === "overallTotalTime";
  }

  public static isInsetGapColumn(key: string | undefined): boolean {
    if (!key) return false;
    const baseKey = key.split("_")[0];
    return (
      baseKey === "gap" ||
      baseKey === "overallGap" ||
      Boolean(GAP_MIGRATION_MAP[baseKey])
    );
  }

  public static isInsetAverageScoreColumn(key: string | undefined): boolean {
    if (!key) return false;
    const baseKey = key.split("_")[0];
    return baseKey === "averageScore";
  }

  public static getInsetShowPartialHeats(
    currentSettings: any,
    anchor: string,
  ): boolean {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    return Boolean(cfg.showPartialHeats);
  }

  public static setInsetShowPartialHeats(
    currentSettings: any,
    anchor: string,
    val: boolean,
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.showPartialHeats = val;
  }

  public static getInsetAverageScoreDecimalPlaces(
    currentSettings: any,
    anchor: string,
  ): number {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    if (cfg.decimalPlaces !== undefined) return Number(cfg.decimalPlaces);
    if (cfg.lapDecimalPlaces !== undefined) return Number(cfg.lapDecimalPlaces);
    if (cfg.timeDecimalPlaces !== undefined)
      return Number(cfg.timeDecimalPlaces);
    return 2;
  }

  public static setInsetAverageScoreDecimalPlaces(
    currentSettings: any,
    anchor: string,
    val: number,
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.decimalPlaces = val;
    cfg.lapDecimalPlaces = val;
    cfg.timeDecimalPlaces = val;
  }

  public static getInsetGapTarget(
    currentSettings: any,
    anchor: string,
  ): "leader" | "position" {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    if (cfg.gapTarget) return cfg.gapTarget;
    const insetKey = currentSettings["insets"]?.[anchor];
    if (insetKey && GAP_MIGRATION_MAP[insetKey]) {
      return GAP_MIGRATION_MAP[insetKey].gapTarget;
    }
    return "leader";
  }

  public static setInsetGapTarget(
    currentSettings: any,
    anchor: string,
    val: "leader" | "position",
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.gapTarget = val;
  }

  public static getInsetGapMode(
    currentSettings: any,
    anchor: string,
  ): "always_time" | "laps_and_time" | "always_laps" {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    if (cfg.gapMode) return cfg.gapMode;
    const insetKey = currentSettings["insets"]?.[anchor];
    if (insetKey && GAP_MIGRATION_MAP[insetKey]) {
      return GAP_MIGRATION_MAP[insetKey].gapMode;
    }
    return "always_time";
  }

  public static setInsetGapMode(
    currentSettings: any,
    anchor: string,
    val: "always_time" | "laps_and_time" | "always_laps",
  ): void {
    const cfg = this.getOrCreateInsetConfig(currentSettings, anchor);
    cfg.gapMode = val;
  }

  public static isInsetTimeColumn(
    key: string | undefined,
    currentSettings?: any,
    anchor?: string,
  ): boolean {
    if (!key) return false;
    if (this.isInsetGapColumn(key)) {
      if (currentSettings && anchor) {
        return this.getInsetGapMode(currentSettings, anchor) !== "always_laps";
      }
      return true;
    }
    return (
      RacedayLayoutUtils.isTimeColumnKey(key) && !this.isInsetTotalTime(key)
    );
  }

  public static isInsetLapColumn(
    key: string | undefined,
    currentSettings?: any,
    anchor?: string,
  ): boolean {
    if (!key || this.isCustomWidget(key)) return false;
    if (this.isInsetGapColumn(key)) {
      if (currentSettings && anchor) {
        return this.getInsetGapMode(currentSettings, anchor) === "always_laps";
      }
      return false;
    }
    return RacedayLayoutUtils.isLapColumnKey(key);
  }

  public static isInsetHeatsCountColumn(key: string | undefined): boolean {
    if (!key) return false;
    const baseKey = key.split("_")[0];
    return baseKey === "heatsRaced" || baseKey === "heatsRemaining";
  }

  public static isInsetNumericColumn(key: string | undefined): boolean {
    if (!key) return false;
    if (
      this.isInsetTotalTime(key) ||
      this.isInsetGapColumn(key) ||
      this.isInsetAverageScoreColumn(key) ||
      this.isInsetTimeColumn(key) ||
      this.isInsetLapColumn(key) ||
      this.isInsetHeatsCountColumn(key)
    ) {
      return false;
    }
    return [
      "points",
      "overallPoints",
      "trackCalls",
      "overallTrackCalls",
      "lapsLed",
      "overallLapsLed",
      "speed",
      "topSpeed",
      "averageSpeed",
      "physicalLapCount",
      "overallPhysicalLapCount",
      "crashes",
    ].includes(key.split("_")[0]);
  }

  public static buildSyntheticInsetCustomWidgetNode(
    widget: AbsoluteWidgetNode | undefined,
    anchor: string,
    key: string,
    config: InsetConfig,
  ): AbsoluteWidgetNode {
    const customSettings: Record<string, any> = {
      ...(config as any),
    };
    if (customSettings["decimalPlaces"] === undefined) {
      const parentInsetLapDec =
        widget?.customSettings?.["insetLapDecimalPlaces"];
      if (parentInsetLapDec !== undefined) {
        customSettings["decimalPlaces"] = parentInsetLapDec;
      }
    }
    return {
      ...(widget || ({} as AbsoluteWidgetNode)),
      id: `${widget?.id || "lane-col"}-inset-${anchor}`,
      widgetType: key as any,
      customSettings,
      scaleMode: "fixed",
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      zIndex: 1,
    };
  }

  public static isInsetDriftIndicatorColumn(key: string | undefined): boolean {
    if (!key) return false;
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    return RacedayLayoutUtils.isDriftIndicatorProperty(normalizedKey);
  }

  public static isInsetMinLapTimeIndicatorColumn(
    key: string | undefined,
  ): boolean {
    if (!key) return false;
    const normalizedKey = key.startsWith("lane-col:")
      ? key.substring("lane-col:".length)
      : key;
    return RacedayLayoutUtils.isMinLapTimeIndicatorProperty(normalizedKey);
  }

  public static isInsetBadgeIndicatorColumn(key: string | undefined): boolean {
    return (
      LaneColumnInsetHelper.isInsetDriftIndicatorColumn(key) ||
      LaneColumnInsetHelper.isInsetMinLapTimeIndicatorColumn(key)
    );
  }

  public static getInsetDriftDisplayMode(
    currentSettings: any,
    anchor: string,
  ): "text" | "image" {
    const config = currentSettings["insetsConfig"]?.[anchor];
    return config?.displayMode === "image" ? "image" : "text";
  }

  public static setInsetDriftDisplayMode(
    currentSettings: any,
    anchor: string,
    val: "text" | "image",
    onChange?: () => void,
  ): void {
    const config = LaneColumnInsetHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    );
    config.displayMode = val;
    onChange?.();
  }

  public static getInsetDriftText(
    currentSettings: any,
    anchor: string,
  ): string {
    const config = currentSettings["insetsConfig"]?.[anchor];
    return config?.driftText !== undefined ? config.driftText : "DRIFT";
  }

  public static setInsetDriftText(
    currentSettings: any,
    anchor: string,
    val: string,
    onChange?: () => void,
  ): void {
    const config = LaneColumnInsetHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    );
    config.driftText = val;
    onChange?.();
  }

  public static getInsetMinLapTimeText(
    currentSettings: any,
    anchor: string,
  ): string {
    const config = currentSettings["insetsConfig"]?.[anchor];
    return config?.minLapTimeText !== undefined
      ? config.minLapTimeText
      : "MIN LAP";
  }

  public static setInsetMinLapTimeText(
    currentSettings: any,
    anchor: string,
    val: string,
    onChange?: () => void,
  ): void {
    const config = LaneColumnInsetHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    );
    config.minLapTimeText = val;
    onChange?.();
  }

  public static getInsetImageUrl(currentSettings: any, anchor: string): string {
    const config = currentSettings["insetsConfig"]?.[anchor];
    return config?.imageUrl || "";
  }

  public static setInsetImageUrl(
    currentSettings: any,
    anchor: string,
    val: string | undefined,
    onChange?: () => void,
  ): void {
    const config = LaneColumnInsetHelper.getOrCreateInsetConfig(
      currentSettings,
      anchor,
    );
    config.imageUrl = val || "";
    onChange?.();
  }

  public static getInsetDriftImageUrl(
    currentSettings: any,
    anchor: string,
  ): string {
    return LaneColumnInsetHelper.getInsetImageUrl(currentSettings, anchor);
  }

  public static setInsetDriftImageUrl(
    currentSettings: any,
    anchor: string,
    val: string | undefined,
    onChange?: () => void,
  ): void {
    LaneColumnInsetHelper.setInsetImageUrl(
      currentSettings,
      anchor,
      val,
      onChange,
    );
  }

  public static normalizeSettings(s: any): any {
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

    if (
      current["insetsConfig"] &&
      typeof current["insetsConfig"] === "object"
    ) {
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

  private static sanitizeDecimalSettings(
    currentSettings: any,
    isCustomWidget: boolean,
  ): void {
    if (currentSettings["timeDecimalPlaces"] !== undefined) {
      currentSettings["timeDecimalPlaces"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["timeDecimalPlaces"])),
      );
    }
    if (currentSettings["showPartialHeats"] !== undefined) {
      currentSettings["showPartialHeats"] = Boolean(
        currentSettings["showPartialHeats"],
      );
    }
    if (currentSettings["decimalPlaces"] !== undefined) {
      currentSettings["decimalPlaces"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["decimalPlaces"])),
      );
      if (isCustomWidget) {
        currentSettings["lapDecimalPlaces"] = currentSettings["decimalPlaces"];
      }
    } else if (
      isCustomWidget &&
      currentSettings["lapDecimalPlaces"] !== undefined
    ) {
      currentSettings["lapDecimalPlaces"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["lapDecimalPlaces"])),
      );
      currentSettings["decimalPlaces"] = currentSettings["lapDecimalPlaces"];
    } else if (currentSettings["lapDecimalPlaces"] !== undefined) {
      currentSettings["lapDecimalPlaces"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["lapDecimalPlaces"])),
      );
    }
    if (currentSettings["insetTimeDecimalPlaces"] !== undefined) {
      currentSettings["insetTimeDecimalPlaces"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["insetTimeDecimalPlaces"])),
      );
    }
    if (currentSettings["insetLapDecimalPlaces"] !== undefined) {
      currentSettings["insetLapDecimalPlaces"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["insetLapDecimalPlaces"])),
      );
    }
    if (currentSettings["timeSubsecondThreshold"] !== undefined) {
      currentSettings["timeSubsecondThreshold"] = Math.max(
        0,
        Number(currentSettings["timeSubsecondThreshold"]),
      );
    }
    if (currentSettings["timeSubsecondDecimals"] !== undefined) {
      currentSettings["timeSubsecondDecimals"] = Math.min(
        3,
        Math.max(0, Number(currentSettings["timeSubsecondDecimals"])),
      );
    }
  }

  private static sanitizeLastLapsSettings(currentSettings: any): void {
    if (currentSettings["lastLapsCount"] !== undefined) {
      const parsed = Number(currentSettings["lastLapsCount"]);
      currentSettings["lastLapsCount"] =
        !isNaN(parsed) && parsed > 0 ? Math.max(1, Math.round(parsed)) : 5;
    }
    if (currentSettings["lastLapsBorderWidth"] !== undefined) {
      const parsed = Number(currentSettings["lastLapsBorderWidth"]);
      currentSettings["lastLapsBorderWidth"] =
        !isNaN(parsed) && parsed >= 0
          ? Math.min(10, Math.max(0, Math.round(parsed)))
          : (currentSettings["borderWidth"] ?? 1);
    }
    if (currentSettings["lastLapsBorderRadius"] !== undefined) {
      const parsed = Number(currentSettings["lastLapsBorderRadius"]);
      currentSettings["lastLapsBorderRadius"] =
        !isNaN(parsed) && parsed >= 0
          ? Math.min(32, Math.max(0, Math.round(parsed)))
          : (currentSettings["borderRadius"] ?? 8);
    }
    if (currentSettings["lastLapsBorderMargin"] !== undefined) {
      const parsed = Number(currentSettings["lastLapsBorderMargin"]);
      currentSettings["lastLapsBorderMargin"] = !isNaN(parsed)
        ? Math.min(100, Math.max(-50, Math.round(parsed)))
        : 0;
    }
    if (currentSettings["lastLapsBestLapBorderWidth"] !== undefined) {
      const parsed = Number(currentSettings["lastLapsBestLapBorderWidth"]);
      currentSettings["lastLapsBestLapBorderWidth"] =
        !isNaN(parsed) && parsed >= 0
          ? Math.min(10, Math.max(0, Math.round(parsed)))
          : 1;
    }
    if (currentSettings["lastLapsBestLapBorderRadius"] !== undefined) {
      const parsed = Number(currentSettings["lastLapsBestLapBorderRadius"]);
      currentSettings["lastLapsBestLapBorderRadius"] =
        !isNaN(parsed) && parsed >= 0
          ? Math.min(32, Math.max(0, Math.round(parsed)))
          : 4;
    }
  }

  public static sanitizeSettings(
    currentSettings: any,
    isCustomWidget: boolean,
  ): void {
    this.sanitizeDecimalSettings(currentSettings, isCustomWidget);
    this.sanitizeLastLapsSettings(currentSettings);
  }

  public static getPlacedInsetAnchors(
    insets: Record<string, any> | undefined,
  ): string[] {
    if (!insets) return [];
    return Object.keys(insets).filter(
      (k) => k !== "center-center" && Boolean(insets[k]),
    );
  }

  public static getSelectedMapAnchor(
    activeInspectorAnchor: string | null,
    selectedAnchor: string | null,
  ): string {
    if (activeInspectorAnchor) {
      return activeInspectorAnchor;
    }
    if (selectedAnchor) {
      return selectedAnchor;
    }
    return "center-center";
  }

  public static getEffectiveSelectedAnchor(
    activeInspectorAnchor: string | null,
    selectedAnchor: string | null,
    insets: Record<string, any> | undefined,
  ): string {
    if (activeInspectorAnchor && activeInspectorAnchor !== "center-center") {
      return activeInspectorAnchor;
    }
    if (selectedAnchor && selectedAnchor !== "center-center") {
      return selectedAnchor;
    }
    const placed = this.getPlacedInsetAnchors(insets);
    if (placed.length > 0) {
      return placed[0];
    }
    return "top-right";
  }

  public static handleDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
  }

  public static handleDragEnter(event: DragEvent): void {
    event.preventDefault();
    ((event.currentTarget || event.target) as HTMLElement)?.classList.add(
      "drag-over",
    );
  }

  public static handleDragLeave(event: DragEvent): void {
    event.preventDefault();
    ((event.currentTarget || event.target) as HTMLElement)?.classList.remove(
      "drag-over",
    );
  }

  public static getAnchorValue(
    currentSettings: any,
    widget: AbsoluteWidgetNode | undefined,
    anchor: string,
  ): string {
    if (anchor === "center-center") {
      return (
        currentSettings["columnKey"] ||
        (widget?.widgetType?.startsWith("custom:") ? widget.widgetType : "")
      );
    }
    return currentSettings["insets"]?.[anchor] || "";
  }

  public static setAnchorValue(
    currentSettings: any,
    anchor: string,
    val: string,
    onFieldChange: () => void,
  ): void {
    if (anchor === "center-center") {
      currentSettings["columnKey"] = val;
      onFieldChange();
      return;
    }
    if (!currentSettings["insets"]) {
      currentSettings["insets"] = {};
    }
    if (!val) {
      delete currentSettings["insets"][anchor];
      if (currentSettings["insetsConfig"]?.[anchor]) {
        delete currentSettings["insetsConfig"][anchor];
      }
    } else {
      currentSettings["insets"][anchor] = val;
    }
    onFieldChange();
  }

  public static hasCustomInsetTextColor(
    currentSettings: any,
    anchor: string,
  ): boolean {
    return Boolean(currentSettings["insetsConfig"]?.[anchor]?.textColor);
  }

  public static resetInsetCustomColor(
    currentSettings: any,
    anchor: string,
    onFieldChange: () => void,
  ): void {
    if (currentSettings["insetsConfig"]?.[anchor]) {
      delete currentSettings["insetsConfig"][anchor].textColor;
    }
    onFieldChange();
  }
}
