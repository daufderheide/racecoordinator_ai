import { OutputEmitterRef, WritableSignal } from "@angular/core";
import {
  getInsetLastLapArrowDirection,
  getInsetLastLapComparison,
  getInsetLastLapCustomTime,
  isLastLapTimeIndicatorProperty,
} from "@app/components/raceday/components/raceday-lane-column/raceday-last-lap-indicator.helper";
import {
  InsetConfig,
  LastLapArrowDirection,
  LastLapComparisonType,
} from "@app/models/settings";
import { BadgeIndicatorSpec } from "@app/utils/badge-indicator.utils";

import { LaneColumnInsetHelper } from "./lane-column-inset.helper";
import { LaneColumnInspectorGridBase } from "./lane-column-inspector-grid.base";

export abstract class LaneColumnInspectorInsetBase extends LaneColumnInspectorGridBase {
  abstract activeInspectorAnchor: WritableSignal<string | null>;
  abstract anchorChange: OutputEmitterRef<string | null>;
  abstract activeScope: WritableSignal<"widget" | "grid" | "column" | "inset">;
  abstract tabChange: OutputEmitterRef<string>;

  abstract getAnchorValue(anchor: string): string;
  abstract setAnchorValue(anchor: string, val: string): void;

  backToColumn(): void {
    this.activeInspectorAnchor.set(null);
    this.anchorChange.emit(null);
    this.activeScope.set("column");
    this.tabChange.emit("column");
  }

  removeInset(anchor: string): void {
    this.setAnchorValue(anchor, "");
    if (this.currentSettings["insetsConfig"]?.[anchor]) {
      delete this.currentSettings["insetsConfig"][anchor];
    }
    this.onFieldChange();
    this.backToColumn();
  }

  getInsetConfig(anchor: string): InsetConfig {
    return LaneColumnInsetHelper.getOrCreateInsetConfig(
      this.currentSettings,
      anchor,
    );
  }

  getInsetTimeDisplayFormat(anchor: string): string {
    return LaneColumnInsetHelper.getInsetTimeDisplayFormat(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTimeDisplayFormat(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetTimeDisplayFormat(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetTimeSubsecondMode(anchor: string): string {
    return LaneColumnInsetHelper.getInsetTimeSubsecondMode(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTimeSubsecondMode(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetTimeSubsecondMode(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetTimeSubsecondThreshold(anchor: string): number {
    return LaneColumnInsetHelper.getInsetTimeSubsecondThreshold(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTimeSubsecondThreshold(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetTimeSubsecondThreshold(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetTimeSubsecondDecimals(anchor: string): number {
    return LaneColumnInsetHelper.getInsetTimeSubsecondDecimals(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTimeSubsecondDecimals(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetTimeSubsecondDecimals(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetTimeDecimalPlaces(anchor: string): number {
    return LaneColumnInsetHelper.getInsetTimeDecimalPlaces(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTimeDecimalPlaces(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetTimeDecimalPlaces(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetLapDecimalPlaces(anchor: string): number {
    return LaneColumnInsetHelper.getInsetLapDecimalPlaces(
      this.currentSettings,
      anchor,
    );
  }

  setInsetLapDecimalPlaces(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetLapDecimalPlaces(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetDecimalPlaces(anchor: string): number {
    return LaneColumnInsetHelper.getInsetDecimalPlaces(
      this.currentSettings,
      anchor,
    );
  }

  setInsetDecimalPlaces(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetDecimalPlaces(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetHorizontalAlignment(anchor: string): "left" | "center" | "right" {
    return LaneColumnInsetHelper.getInsetHorizontalAlignment(
      this.currentSettings,
      anchor,
    );
  }

  setInsetHorizontalAlignment(
    anchor: string,
    val: "left" | "center" | "right",
  ): void {
    LaneColumnInsetHelper.setInsetHorizontalAlignment(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetVerticalAlignment(anchor: string): "top" | "center" | "bottom" {
    return LaneColumnInsetHelper.getInsetVerticalAlignment(
      this.currentSettings,
      anchor,
    );
  }

  setInsetVerticalAlignment(
    anchor: string,
    val: "top" | "center" | "bottom",
  ): void {
    LaneColumnInsetHelper.setInsetVerticalAlignment(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetHorizontalOffset(anchor: string): number {
    return LaneColumnInsetHelper.getInsetHorizontalOffset(
      this.currentSettings,
      anchor,
    );
  }

  setInsetHorizontalOffset(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetHorizontalOffset(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetVerticalOffset(anchor: string): number {
    return LaneColumnInsetHelper.getInsetVerticalOffset(
      this.currentSettings,
      anchor,
    );
  }

  setInsetVerticalOffset(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetVerticalOffset(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetFontWeight(anchor: string): string {
    return LaneColumnInsetHelper.getInsetFontWeight(
      this.currentSettings,
      anchor,
    );
  }

  setInsetFontWeight(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetFontWeight(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  getInsetFontStyle(anchor: string): string {
    return LaneColumnInsetHelper.getInsetFontStyle(
      this.currentSettings,
      anchor,
    );
  }

  setInsetFontStyle(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetFontStyle(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  getInsetLetterSpacing(anchor: string): number {
    return LaneColumnInsetHelper.getInsetLetterSpacing(
      this.currentSettings,
      anchor,
    );
  }

  setInsetLetterSpacing(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetLetterSpacing(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetTextTransform(anchor: string): string {
    return LaneColumnInsetHelper.getInsetTextTransform(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTextTransform(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetTextTransform(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetFontFamily(anchor: string): string {
    return LaneColumnInsetHelper.getInsetFontFamily(
      this.currentSettings,
      anchor,
    );
  }

  setInsetFontFamily(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetFontFamily(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  getInsetFontSize(anchor: string): number {
    return LaneColumnInsetHelper.getInsetFontSize(this.currentSettings, anchor);
  }

  setInsetFontSize(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetFontSize(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  getInsetTextColor(anchor: string): string {
    return LaneColumnInsetHelper.getInsetTextColor(
      this.currentSettings,
      anchor,
    );
  }

  setInsetTextColor(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetTextColor(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  hasCustomInsetTextColor(anchor: string): boolean {
    return LaneColumnInsetHelper.hasCustomInsetTextColor(
      this.currentSettings,
      anchor,
    );
  }

  resetInsetCustomColor(anchor: string): void {
    LaneColumnInsetHelper.resetInsetCustomColor(
      this.currentSettings,
      anchor,
      () => this.onFieldChange(),
    );
  }

  getInsetPreview(anchor: string, seconds: number): string {
    return LaneColumnInsetHelper.getInsetPreview(
      this.currentSettings,
      anchor,
      seconds,
    );
  }

  isInsetTotalTime(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetTotalTime(this.getAnchorValue(anchor));
  }

  isInsetGapColumn(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetGapColumn(this.getAnchorValue(anchor));
  }

  isInsetAverageScoreColumn(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetAverageScoreColumn(
      this.getAnchorValue(anchor),
    );
  }

  getInsetShowPartialHeats(anchor: string): boolean {
    return LaneColumnInsetHelper.getInsetShowPartialHeats(
      this.currentSettings,
      anchor,
    );
  }

  setInsetShowPartialHeats(anchor: string, val: boolean): void {
    LaneColumnInsetHelper.setInsetShowPartialHeats(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetAverageScoreDecimalPlaces(anchor: string): number {
    return LaneColumnInsetHelper.getInsetAverageScoreDecimalPlaces(
      this.currentSettings,
      anchor,
    );
  }

  setInsetAverageScoreDecimalPlaces(anchor: string, val: number): void {
    LaneColumnInsetHelper.setInsetAverageScoreDecimalPlaces(
      this.currentSettings,
      anchor,
      val,
    );
    this.onFieldChange();
  }

  getInsetGapTarget(anchor: string): "leader" | "position" {
    return LaneColumnInsetHelper.getInsetGapTarget(
      this.currentSettings,
      anchor,
    );
  }

  setInsetGapTarget(anchor: string, val: "leader" | "position"): void {
    LaneColumnInsetHelper.setInsetGapTarget(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  getInsetGapMode(
    anchor: string,
  ): "always_time" | "laps_and_time" | "always_laps" {
    return LaneColumnInsetHelper.getInsetGapMode(this.currentSettings, anchor);
  }

  setInsetGapMode(
    anchor: string,
    val: "always_time" | "laps_and_time" | "always_laps",
  ): void {
    LaneColumnInsetHelper.setInsetGapMode(this.currentSettings, anchor, val);
    this.onFieldChange();
  }

  isInsetTimeColumn(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetTimeColumn(
      this.getAnchorValue(anchor),
      this.currentSettings,
      anchor,
    );
  }

  isInsetLapColumn(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetLapColumn(
      this.getAnchorValue(anchor),
      this.currentSettings,
      anchor,
    );
  }

  isInsetNumericColumn(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetNumericColumn(
      this.getAnchorValue(anchor),
    );
  }

  isInsetHeatsCount(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetHeatsCountColumn(
      this.getAnchorValue(anchor),
    );
  }

  getInsetHeatsDisplayMode(anchor: string): "raced" | "remaining" {
    return LaneColumnInsetHelper.getInsetHeatsDisplayMode(
      this.currentSettings,
      anchor,
    );
  }

  setInsetHeatsDisplayMode(anchor: string, mode: "raced" | "remaining"): void {
    LaneColumnInsetHelper.setInsetHeatsDisplayMode(
      this.currentSettings,
      anchor,
      mode,
    );
    this.onFieldChange();
  }

  isInsetDriftIndicator(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetDriftIndicatorColumn(
      this.getAnchorValue(anchor),
    );
  }

  isInsetMinLapTimeIndicator(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetMinLapTimeIndicatorColumn(
      this.getAnchorValue(anchor),
    );
  }

  isInsetFalseStartIndicator(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetFalseStartIndicatorColumn(
      this.getAnchorValue(anchor),
    );
  }

  isInsetBadgeIndicator(anchor: string): boolean {
    return LaneColumnInsetHelper.isInsetBadgeIndicatorColumn(
      this.getAnchorValue(anchor),
    );
  }

  getInsetBadgeSpec(anchor: string): BadgeIndicatorSpec | undefined {
    return LaneColumnInsetHelper.getInsetBadgeSpec(this.getAnchorValue(anchor));
  }

  getInsetBadgeText(anchor: string): string {
    return LaneColumnInsetHelper.getInsetBadgeText(
      this.currentSettings,
      anchor,
      this.getAnchorValue(anchor),
    );
  }

  setInsetBadgeText(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetBadgeText(
      this.currentSettings,
      anchor,
      this.getAnchorValue(anchor),
      val,
      () => this.onFieldChange(),
    );
  }

  isInsetDriftImage(anchor: string): boolean {
    return (
      this.isInsetBadgeIndicator(anchor) &&
      LaneColumnInsetHelper.getInsetDriftDisplayMode(
        this.currentSettings,
        anchor,
      ) === "image"
    );
  }

  getInsetDriftDisplayMode(anchor: string): "text" | "image" {
    return LaneColumnInsetHelper.getInsetDriftDisplayMode(
      this.currentSettings,
      anchor,
    );
  }

  setInsetDriftDisplayMode(anchor: string, val: "text" | "image"): void {
    LaneColumnInsetHelper.setInsetDriftDisplayMode(
      this.currentSettings,
      anchor,
      val,
      () => this.onFieldChange(),
    );
  }

  getInsetDriftText(anchor: string): string {
    return LaneColumnInsetHelper.getInsetDriftText(
      this.currentSettings,
      anchor,
    );
  }

  setInsetDriftText(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetDriftText(
      this.currentSettings,
      anchor,
      val,
      () => this.onFieldChange(),
    );
  }

  getInsetMinLapTimeText(anchor: string): string {
    return LaneColumnInsetHelper.getInsetMinLapTimeText(
      this.currentSettings,
      anchor,
    );
  }

  setInsetMinLapTimeText(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetMinLapTimeText(
      this.currentSettings,
      anchor,
      val,
      () => this.onFieldChange(),
    );
  }

  getInsetFalseStartText(anchor: string): string {
    return LaneColumnInsetHelper.getInsetFalseStartText(
      this.currentSettings,
      anchor,
    );
  }

  setInsetFalseStartText(anchor: string, val: string): void {
    LaneColumnInsetHelper.setInsetFalseStartText(
      this.currentSettings,
      anchor,
      val,
      () => this.onFieldChange(),
    );
  }

  isInsetImageWidget(anchor: string): boolean {
    return LaneColumnInsetHelper.isImageWidget(this.getAnchorValue(anchor));
  }

  isInsetImageOnly(anchor: string): boolean {
    return this.isInsetDriftImage(anchor) || this.isInsetImageWidget(anchor);
  }

  getInsetImageUrl(anchor: string): string {
    return LaneColumnInsetHelper.getInsetImageUrl(this.currentSettings, anchor);
  }

  setInsetImageUrl(anchor: string, val: string | undefined): void {
    LaneColumnInsetHelper.setInsetImageUrl(
      this.currentSettings,
      anchor,
      val,
      () => this.onFieldChange(),
    );
  }

  getInsetDriftImageUrl(anchor: string): string {
    return this.getInsetImageUrl(anchor);
  }

  setInsetDriftImageUrl(anchor: string, val: string | undefined): void {
    this.setInsetImageUrl(anchor, val);
  }

  isInsetLastLapIndicator(anchor: string): boolean {
    return isLastLapTimeIndicatorProperty(this.getAnchorValue(anchor));
  }

  getInsetLastLapComparison(anchor: string): LastLapComparisonType {
    return getInsetLastLapComparison(
      this.getInsetConfig(anchor) as Record<string, any>,
      this.getAnchorValue(anchor),
    );
  }

  setInsetLastLapComparison(anchor: string, val: LastLapComparisonType): void {
    this.getInsetConfig(anchor).lastLapComparison = val;
    this.onFieldChange();
  }

  getInsetLastLapCustomTime(anchor: string): number {
    return getInsetLastLapCustomTime(
      this.getInsetConfig(anchor) as Record<string, any>,
    );
  }

  setInsetLastLapCustomTime(anchor: string, val: number): void {
    this.getInsetConfig(anchor).lastLapCustomTime = Math.max(
      0,
      Number(val) || 0,
    );
    this.onFieldChange();
  }

  getInsetLastLapArrowDirection(anchor: string): LastLapArrowDirection {
    return getInsetLastLapArrowDirection(
      this.getInsetConfig(anchor) as Record<string, any>,
    );
  }

  setInsetLastLapArrowDirection(
    anchor: string,
    val: LastLapArrowDirection,
  ): void {
    this.getInsetConfig(anchor).lastLapArrowDirection = val;
    this.onFieldChange();
  }
}
