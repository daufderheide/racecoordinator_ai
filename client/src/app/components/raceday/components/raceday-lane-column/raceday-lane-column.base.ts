import {
  getPartHorizontalOffset,
  getPartVerticalOffset,
} from "@app/directives/part-text-style.directive";
import { LaneColumnWidgetSettings } from "@app/models/settings";

import { LaneColumnAnchorHelper } from "./raceday-lane-column-anchor.helper";
import {
  getInsetDriftDisplayText,
  getInsetMinLapTimeDisplayText,
  isDriftIndicatorProperty,
  isInsetDriftImageMode,
  isMinLapTimeIndicatorProperty,
} from "./raceday-lane-column-drift.helper";

export abstract class RacedayLaneColumnBase {
  abstract readonly anchorHelper: LaneColumnAnchorHelper;
  abstract get settings(): LaneColumnWidgetSettings;
  abstract get columnKey(): string;
  abstract get effectiveInsetFontSize(): number;
  abstract get effectiveInsetTextColor(): string;
  abstract get isExtraGridRow(): boolean;
  abstract get emptyRowsMode(): "remove" | "empty" | "blank";
  protected abstract readonly translationService: {
    translate: (k: string) => string;
  };

  readonly isDriftIndicatorProperty = isDriftIndicatorProperty;
  readonly isMinLapTimeIndicatorProperty = isMinLapTimeIndicatorProperty;

  isBadgeIndicatorProperty(key: string | undefined): boolean {
    return (
      this.isDriftIndicatorProperty(key) ||
      this.isMinLapTimeIndicatorProperty(key)
    );
  }

  getInsetKey(anchor: string): string | undefined {
    return this.settings.insets?.[anchor];
  }

  isInsetDriftImageMode(anchor: string): boolean {
    return isInsetDriftImageMode(this.settings, anchor);
  }

  getInsetDriftDisplayText(anchor: string): string {
    return getInsetDriftDisplayText(this.settings, anchor, (k) =>
      this.translationService.translate(k),
    );
  }

  getInsetMinLapTimeDisplayText(anchor: string): string {
    return getInsetMinLapTimeDisplayText(this.settings, anchor, (k) =>
      this.translationService.translate(k),
    );
  }

  getInsetBadgeDisplayText(anchor: string): string {
    return this.isMinLapTimeIndicatorProperty(this.getInsetKey(anchor))
      ? this.getInsetMinLapTimeDisplayText(anchor)
      : this.getInsetDriftDisplayText(anchor);
  }

  getInsetBadgeClass(anchor: string): string {
    return this.isMinLapTimeIndicatorProperty(this.getInsetKey(anchor))
      ? "min-lap-time-indicator"
      : "drift-indicator";
  }

  getInsetBadgeTestId(anchor: string): string {
    return this.isMinLapTimeIndicatorProperty(this.getInsetKey(anchor))
      ? "min-lap-time-badge"
      : "drift-badge";
  }

  getInsetBadgeAlt(anchor: string): string {
    return this.isMinLapTimeIndicatorProperty(this.getInsetKey(anchor))
      ? "Min Lap Time Indicator"
      : "Drift Indicator";
  }

  getInsetFontFamily(anchor: string): string | null {
    return (
      this.settings.insetsConfig?.[anchor]?.fontFamily ||
      this.settings.insetFontFamily ||
      null
    );
  }

  getEffectiveInsetFontSize(anchor?: string): number {
    if (anchor && this.settings.insetsConfig?.[anchor]?.fontSize) {
      return this.settings.insetsConfig[anchor].fontSize!;
    }
    return this.effectiveInsetFontSize;
  }

  getEffectiveInsetTextColor(anchor?: string): string {
    return (
      (anchor && this.settings.insetsConfig?.[anchor]?.textColor) ||
      this.effectiveInsetTextColor
    );
  }

  getInsetHorizontalAlignment(anchor: string): "left" | "center" | "right" {
    return this.anchorHelper.getInsetHorizontalAlignment(anchor);
  }

  getInsetVerticalAlignment(anchor: string): "top" | "center" | "bottom" {
    return this.anchorHelper.getInsetVerticalAlignment(anchor);
  }

  getInsetJustifyContent(anchor: string): string {
    return this.anchorHelper.getInsetJustifyContent(anchor);
  }

  getInsetAlignItems(anchor: string): string {
    return this.anchorHelper.getInsetAlignItems(anchor);
  }

  getInsetTextAlign(anchor: string): string {
    return this.anchorHelper.getInsetHorizontalAlignment(anchor);
  }

  getInsetObjectPosition(anchor: string): string {
    return this.anchorHelper.getInsetObjectPosition(anchor);
  }

  getInsetHorizontalOffset(anchor: string): number | null {
    return this.anchorHelper.getInsetHorizontalOffset(anchor);
  }

  getInsetVerticalOffset(anchor: string): number | null {
    return this.anchorHelper.getInsetVerticalOffset(anchor);
  }

  getInsetFontWeight(anchor: string): string | null {
    return this.anchorHelper.getInsetFontWeight(anchor);
  }

  getInsetFontStyle(anchor: string): string | null {
    return this.anchorHelper.getInsetFontStyle(anchor);
  }

  getInsetLetterSpacing(anchor: string): number | null {
    return this.anchorHelper.getInsetLetterSpacing(anchor);
  }

  getInsetTextTransform(anchor: string): string | null {
    return this.anchorHelper.getInsetTextTransform(anchor);
  }

  get headerHorizontalOffset(): number | null {
    return getPartHorizontalOffset(this.settings, "header");
  }

  get headerVerticalOffset(): number | null {
    return getPartVerticalOffset(this.settings, "header");
  }

  get valueHorizontalOffset(): number | null {
    return getPartHorizontalOffset(this.settings, "value");
  }

  get valueVerticalOffset(): number | null {
    return getPartVerticalOffset(this.settings, "value");
  }

  get effectiveSelectedAnchor(): string | null {
    return this.anchorHelper.effectiveSelectedAnchor;
  }

  isAnchorSelected(anchor: string): boolean {
    return this.anchorHelper.isAnchorSelected(anchor);
  }

  hasAnchorValue(anchor: string): boolean {
    return this.anchorHelper.hasAnchorValue(anchor, this.columnKey);
  }

  onAnchorDragOver(event: DragEvent): void {
    this.anchorHelper.onAnchorDragOver(event);
  }

  onAnchorDragEnter(event: DragEvent): void {
    this.anchorHelper.onAnchorDragEnter(event);
  }

  onAnchorDragLeave(event: DragEvent): void {
    this.anchorHelper.onAnchorDragLeave(event);
  }

  onAnchorDrop(event: DragEvent, anchor: string): void {
    this.anchorHelper.onAnchorDrop(event, anchor);
  }

  setInset(anchor: string, key: string): void {
    this.anchorHelper.setInset(anchor, key);
  }

  deleteAnchor(anchor: string, event?: Event): void {
    this.anchorHelper.deleteAnchor(anchor, event);
  }

  hasInset(anchor: string): boolean {
    return this.anchorHelper.hasInset(
      anchor,
      this.isExtraGridRow && this.emptyRowsMode === "blank",
    );
  }
  hasTopInsets(): boolean {
    return this.anchorHelper.hasSideInsets(
      "top",
      this.isExtraGridRow && this.emptyRowsMode === "blank",
    );
  }
  hasBottomInsets(): boolean {
    return this.anchorHelper.hasSideInsets(
      "bottom",
      this.isExtraGridRow && this.emptyRowsMode === "blank",
    );
  }
  hasLeftInsets(): boolean {
    return this.anchorHelper.hasSideInsets(
      "left",
      this.isExtraGridRow && this.emptyRowsMode === "blank",
    );
  }
  hasRightInsets(): boolean {
    return this.anchorHelper.hasSideInsets(
      "right",
      this.isExtraGridRow && this.emptyRowsMode === "blank",
    );
  }

  isSoloPacing(): boolean {
    return (
      !this.hasTopInsets() &&
      !this.hasBottomInsets() &&
      !this.hasLeftInsets() &&
      !this.hasRightInsets()
    );
  }
}
