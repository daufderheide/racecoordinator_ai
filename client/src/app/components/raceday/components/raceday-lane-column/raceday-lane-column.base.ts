import {
  getPartFontWeight,
  getPartHorizontalOffset,
  getPartVerticalOffset,
  normalizeHorizontalAlign,
} from "@app/directives/part-text-style.directive";
import {
  AbsoluteWidgetNode,
  LaneColumnWidgetSettings,
} from "@app/models/settings";
import { DriverHeatData } from "@app/race/driver_heat_data";
import {
  BadgeIndicatorSpec,
  resolveBadgeIndicatorSpec,
} from "@app/utils/badge-indicator.utils";
import { resolveDriftBadgeTextColor } from "@app/utils/color.utils";

import { LaneColumnAnchorHelper } from "./raceday-lane-column-anchor.helper";
import {
  getBadgeDisplayText,
  getDriftDisplayText,
  getDriftImageUrl,
  getEffectiveMainDriftFontSize,
  getFalseStartDisplayText,
  getInsetBadgeDisplayText,
  getInsetDriftDisplayText,
  getInsetDriftImageUrl,
  getInsetFalseStartDisplayText,
  getInsetMinLapTimeDisplayText,
  getMinLapTimeDisplayText,
  isBadgeIndicatorActive,
  isDriftActive,
  isDriftImageMode,
  isDriftIndicatorColumn,
  isDriftIndicatorProperty,
  isFalseStartActive,
  isFalseStartIndicatorColumn,
  isFalseStartIndicatorProperty,
  isInsetDriftImageMode,
  isMinLapTimeActive,
  isMinLapTimeIndicatorColumn,
  isMinLapTimeIndicatorProperty,
  resolveColumnBadgeSpec,
} from "./raceday-lane-column-drift.helper";
import {
  isTechFlagProperty,
  laneTechFlagTitle,
  resolveLaneTechFlags,
} from "./raceday-lane-column-tech-flag.helper";
import {
  isLastLapTimeIndicatorProperty,
  LastLapIndicatorResult,
  resolveLastLapIndicatorResult,
  resolveLastLapIndicatorTitle,
} from "./raceday-last-lap-indicator.helper";

export abstract class RacedayLaneColumnBase {
  abstract readonly anchorHelper: LaneColumnAnchorHelper;
  abstract get settings(): LaneColumnWidgetSettings;
  abstract get columnKey(): string;
  abstract get effectiveInsetFontSize(): number;
  abstract get effectiveInsetTextColor(): string;
  abstract get isExtraGridRow(): boolean;
  abstract get emptyRowsMode(): "remove" | "empty" | "blank";
  abstract get isUIEditorMode(): boolean;
  abstract get targetDriver(): DriverHeatData | undefined;
  abstract get backgroundColor(): string;
  abstract get targetIndex(): number;
  abstract parent(): any;
  abstract widget(): AbsoluteWidgetNode | null;
  protected abstract readonly dataService: { serverUrl?: string } | null;
  protected abstract readonly translationService: {
    translate: (k: string, params?: { [key: string]: any }) => string;
  };
  protected readonly translateFn = (
    k: string,
    params?: { [key: string]: any },
  ) => this.translationService.translate(k, params);

  readonly isDriftIndicatorProperty = isDriftIndicatorProperty;
  readonly isMinLapTimeIndicatorProperty = isMinLapTimeIndicatorProperty;
  readonly isFalseStartIndicatorProperty = isFalseStartIndicatorProperty;
  readonly isTechFlagProperty = isTechFlagProperty;
  readonly isLastLapTimeIndicatorProperty = isLastLapTimeIndicatorProperty;

  isBadgeIndicatorProperty(key: string | undefined): boolean {
    return Boolean(resolveBadgeIndicatorSpec(key));
  }

  getInsetKey(anchor: string): string | undefined {
    return this.settings.insets?.[anchor];
  }

  isInsetDriftImageMode(anchor: string): boolean {
    return isInsetDriftImageMode(this.settings, anchor);
  }

  getInsetDriftDisplayText(anchor: string): string {
    return getInsetDriftDisplayText(this.settings, anchor, this.translateFn);
  }

  getInsetMinLapTimeDisplayText(anchor: string): string {
    return getInsetMinLapTimeDisplayText(
      this.settings,
      anchor,
      this.translateFn,
    );
  }

  getInsetFalseStartDisplayText(anchor: string): string {
    return getInsetFalseStartDisplayText(
      this.settings,
      anchor,
      this.translateFn,
    );
  }

  getInsetBadgeDisplayText(anchor: string): string {
    const spec = resolveBadgeIndicatorSpec(this.getInsetKey(anchor));
    if (!spec) return "";
    return getInsetBadgeDisplayText(
      spec,
      this.settings,
      anchor,
      this.translateFn,
    );
  }

  getInsetBadgeClass(anchor: string): string {
    return resolveBadgeIndicatorSpec(this.getInsetKey(anchor))?.cssClass || "";
  }

  getInsetBadgeTestId(anchor: string): string {
    return resolveBadgeIndicatorSpec(this.getInsetKey(anchor))?.testId || "";
  }

  getInsetBadgeAlt(anchor: string): string {
    return resolveBadgeIndicatorSpec(this.getInsetKey(anchor))?.altText || "";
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

  get mainBadgeFontWeight(): string | null {
    return getPartFontWeight(this.settings, "value");
  }

  get valueHorizontalAlignNormalized(): "left" | "center" | "right" | null {
    return normalizeHorizontalAlign(this.settings.valueAlignment);
  }

  get isDriftImageMode(): boolean {
    return isDriftImageMode(this.settings);
  }

  isScaleAuto(): boolean {
    return this.widget()?.scaleMode === "auto";
  }

  get effectiveMainDriftFontSize(): number | null {
    return getEffectiveMainDriftFontSize(this.settings, this.isScaleAuto());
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

  onAnchorClick(anchor: string, event: MouseEvent): void {
    this.anchorHelper.onAnchorClick(anchor, event);
  }

  onCenterZoneClick(event: MouseEvent): void {
    this.anchorHelper.onCenterZoneClick(event);
  }

  get isGridCellUnselected(): boolean {
    return this.anchorHelper.isGridCellUnselected;
  }

  get isWidgetInGrid(): boolean {
    return this.anchorHelper.isWidgetInGrid;
  }

  get isSelectedWidget(): boolean {
    return this.anchorHelper.isSelectedWidget;
  }

  get shouldRenderAnchorDropGrid(): boolean {
    return this.anchorHelper.shouldRenderAnchorDropGrid;
  }

  get mainBadgeSpec(): BadgeIndicatorSpec | undefined {
    return resolveColumnBadgeSpec(this.columnKey, this.widget());
  }

  get isDriftIndicatorColumn(): boolean {
    return isDriftIndicatorColumn(this.columnKey, this.widget());
  }

  get isMinLapTimeIndicatorColumn(): boolean {
    return isMinLapTimeIndicatorColumn(this.columnKey, this.widget());
  }

  get isFalseStartIndicatorColumn(): boolean {
    return isFalseStartIndicatorColumn(this.columnKey, this.widget());
  }

  get isBadgeIndicatorColumn(): boolean {
    return Boolean(this.mainBadgeSpec);
  }

  isDriftActive = () => isDriftActive(this.isUIEditorMode, this.targetDriver);

  isMinLapTimeActive = () =>
    isMinLapTimeActive(this.isUIEditorMode, this.targetDriver);

  isFalseStartActive = () =>
    isFalseStartActive(this.isUIEditorMode, this.targetDriver);

  isMainBadgeActive(): boolean {
    return isBadgeIndicatorActive(
      this.mainBadgeSpec,
      this.isUIEditorMode,
      this.targetDriver,
    );
  }

  isInsetBadgeActive(anchor: string): boolean {
    return isBadgeIndicatorActive(
      resolveBadgeIndicatorSpec(this.getInsetKey(anchor)),
      this.isUIEditorMode,
      this.targetDriver,
    );
  }

  get driftImageUrl(): string {
    return getDriftImageUrl(
      this.settings,
      this.isUIEditorMode,
      this.dataService?.serverUrl,
    );
  }

  getLastLapIndicatorResult(
    key: string = this.columnKey,
    anchor?: string,
  ): LastLapIndicatorResult {
    return resolveLastLapIndicatorResult(
      key,
      this.targetDriver,
      this.parent(),
      this.settings,
      anchor,
      this.isUIEditorMode,
      this.targetIndex,
    );
  }

  getLastLapIndicatorTitle = (result: LastLapIndicatorResult): string =>
    resolveLastLapIndicatorTitle(result, this.translateFn);

  /** Shown once the heat is over (#1262); always in the UI editor, as a preview. */
  isTechFlagActive = (): boolean =>
    this.isUIEditorMode || this.laneTechFlags.length > 0;

  get laneTechFlags() {
    return resolveLaneTechFlags(this.parent(), this.targetDriver);
  }

  get techFlagTitle(): string {
    return laneTechFlagTitle(this.laneTechFlags, this.translateFn);
  }

  get driftDisplayText(): string {
    return getDriftDisplayText(this.settings, this.translateFn);
  }

  get minLapTimeDisplayText(): string {
    return getMinLapTimeDisplayText(this.settings, this.translateFn);
  }

  get falseStartDisplayText(): string {
    return getFalseStartDisplayText(this.settings, this.translateFn);
  }

  get mainBadgeDisplayText(): string {
    const spec = this.mainBadgeSpec;
    return spec
      ? getBadgeDisplayText(spec, this.settings, this.translateFn)
      : "";
  }

  get mainBadgeClass(): string {
    return this.mainBadgeSpec?.cssClass || "";
  }

  get mainBadgeTestId(): string {
    return this.mainBadgeSpec?.testId || "";
  }

  get mainBadgeAlt(): string {
    return this.mainBadgeSpec?.altText || "";
  }

  getDriftBadgeTextColor(badgeBg?: string): string {
    return resolveDriftBadgeTextColor(this.backgroundColor, badgeBg);
  }

  getInsetDriftImageUrl(anchor: string): string {
    return getInsetDriftImageUrl(
      this.settings,
      anchor,
      this.isUIEditorMode,
      this.dataService?.serverUrl,
    );
  }
}
