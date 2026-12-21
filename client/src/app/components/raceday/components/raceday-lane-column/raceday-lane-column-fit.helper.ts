import {
  AbsoluteWidgetNode,
  LaneColumnWidgetSettings,
} from "@app/models/settings";

import {
  fitColumnPacingValue,
  fitColumnTextValue,
} from "./raceday-lane-column.utils";
import {
  applyLaneColumnLastLapsFit,
  fitLaneColumnHeaderText,
} from "./raceday-lane-column-interaction.helper";
import { normalizeNumericFitShape } from "./raceday-lane-column-text-wrap.helper";

export interface LaneColumnFitContext {
  isHeaderWidget: boolean;
  isLastLaps: boolean;
  isImageProperty: boolean;
  isPacingProperty: boolean;
  formattedValue: string;
  cachedWidth: number;
  cachedHeight: number;
  settings: LaneColumnWidgetSettings;
  widget: AbsoluteWidgetNode | null;
  headerLabel: string;
  lastLapsLength: number;
  isVerticalLapsFlow: boolean;
  hasTeamName?: boolean;
  setMaxVisibleLaps: (count: number | undefined) => void;
  onFitTextValue: (cardEl: HTMLElement) => void;
  onFitPacingValue?: (cardEl: HTMLElement) => void;
}

/** The part of the fit context the header fit needs. */
export type LaneColumnHeaderFitContext = Pick<
  LaneColumnFitContext,
  | "isHeaderWidget"
  | "cachedWidth"
  | "cachedHeight"
  | "settings"
  | "widget"
  | "headerLabel"
>;

export class LaneColumnFitHelper {
  private lastInsetsRef: any = null;
  private lastInsetsKey = "";
  private lastFittedText = "";
  private lastFittedWidth = 0;
  private lastFittedHeight = 0;
  private lastFittedInsets = "";
  private lastFittedValueFontSize?: number;
  private lastFittedMinFontSize?: number;
  private lastFittedMaxFontSize?: number;
  private lastFittedValueFontFamily?: string;
  private lastFittedScaleMode?: string;
  private lastFittedHasTeamName?: boolean;
  private lastFittedHeaderFontSize?: number;
  private lastFittedHeaderFontFamily?: string;
  private lastFittedHeaderLabel = "";
  private lastFittedHeaderWidth = 0;
  private lastFittedHeaderHeight = 0;

  public fitContent(
    cardEl: HTMLElement | undefined,
    force: boolean,
    ctx: LaneColumnFitContext,
  ): void {
    if (!cardEl) return;

    const explicitW = ctx.cachedWidth || cardEl.clientWidth;
    const explicitH = ctx.cachedHeight || cardEl.clientHeight;

    const isHeaderOnly = this.fitHeader(
      cardEl,
      force,
      ctx,
      explicitW,
      explicitH,
    );
    if (isHeaderOnly) return;

    if (ctx.isLastLaps) {
      applyLaneColumnLastLapsFit(
        cardEl,
        ctx.settings,
        ctx.widget,
        ctx.lastLapsLength,
        ctx.isVerticalLapsFlow,
        ctx.setMaxVisibleLaps,
      );
    } else if (ctx.isPacingProperty) {
      ctx.onFitPacingValue?.(cardEl);
    } else if (!ctx.isImageProperty) {
      this.fitDataValue(cardEl, force, ctx);
    }
  }

  /**
   * Re-fits only the column header (cached on size, font and label). Used for image,
   * pacing and drift-image columns, whose value fit must not re-run on every view check
   * but whose header font settings still need to apply when they change.
   */
  public fitHeaderOnly(
    cardEl: HTMLElement | undefined,
    ctx: LaneColumnHeaderFitContext,
  ): void {
    if (!cardEl || ctx.isHeaderWidget) return;
    const explicitW = ctx.cachedWidth || cardEl.clientWidth;
    const explicitH = ctx.cachedHeight || cardEl.clientHeight;
    this.fitHeader(cardEl, false, ctx, explicitW, explicitH);
  }

  private fitHeader(
    cardEl: HTMLElement,
    force: boolean,
    ctx: LaneColumnHeaderFitContext,
    explicitW: number,
    explicitH: number,
  ): boolean {
    const isHeaderOnly = Boolean(ctx.isHeaderWidget);
    if (!isHeaderOnly && ctx.settings.showHeader === false) {
      return false;
    }

    const headerFont = ctx.settings.headerFontSize;
    const headerFamily = ctx.settings.headerFontFamily || "";
    const headerLabel = ctx.headerLabel || "";
    const unchanged =
      !force &&
      explicitW > 0 &&
      explicitH > 0 &&
      explicitW === this.lastFittedHeaderWidth &&
      explicitH === this.lastFittedHeaderHeight &&
      headerFont === this.lastFittedHeaderFontSize &&
      headerFamily === this.lastFittedHeaderFontFamily &&
      headerLabel === this.lastFittedHeaderLabel;

    if (unchanged) {
      return isHeaderOnly;
    }

    this.lastFittedHeaderWidth = explicitW;
    this.lastFittedHeaderHeight = explicitH;
    this.lastFittedHeaderFontSize = headerFont;
    this.lastFittedHeaderFontFamily = headerFamily;
    this.lastFittedHeaderLabel = headerLabel;

    fitLaneColumnHeaderText(
      cardEl,
      ctx.settings,
      ctx.widget,
      ctx.headerLabel,
      explicitW,
      explicitH,
    );
    return isHeaderOnly;
  }

  private fitDataValue(
    cardEl: HTMLElement,
    force: boolean,
    ctx: LaneColumnFitContext,
  ): void {
    const text = normalizeNumericFitShape(ctx.formattedValue || "");
    const w = ctx.cachedWidth || cardEl.clientWidth;
    const h = ctx.cachedHeight || cardEl.clientHeight;
    let insetsKey = this.lastInsetsKey;
    if (ctx.settings.insets !== this.lastInsetsRef) {
      this.lastInsetsRef = ctx.settings.insets;
      insetsKey = JSON.stringify(ctx.settings.insets || {});
      this.lastInsetsKey = insetsKey;
    }
    const valSize = ctx.settings.valueFontSize ?? 0;
    const minValSize = ctx.settings.minFontSize;
    const maxValSize = ctx.settings.maxFontSize;
    const valFamily = ctx.settings.valueFontFamily || "";
    const scaleMode = ctx.widget?.scaleMode || "";
    const hasTeamName = Boolean(ctx.hasTeamName);
    if (
      !force &&
      w > 0 &&
      h > 0 &&
      text === this.lastFittedText &&
      w === this.lastFittedWidth &&
      h === this.lastFittedHeight &&
      insetsKey === this.lastFittedInsets &&
      valSize === this.lastFittedValueFontSize &&
      minValSize === this.lastFittedMinFontSize &&
      maxValSize === this.lastFittedMaxFontSize &&
      valFamily === this.lastFittedValueFontFamily &&
      scaleMode === this.lastFittedScaleMode &&
      hasTeamName === this.lastFittedHasTeamName
    ) {
      return;
    }
    this.lastFittedText = text;
    this.lastFittedWidth = w;
    this.lastFittedHeight = h;
    this.lastFittedInsets = insetsKey;
    this.lastFittedValueFontSize = valSize;
    this.lastFittedMinFontSize = minValSize;
    this.lastFittedMaxFontSize = maxValSize;
    this.lastFittedValueFontFamily = valFamily;
    this.lastFittedScaleMode = scaleMode;
    this.lastFittedHasTeamName = hasTeamName;

    ctx.onFitTextValue(cardEl);
  }
}

export interface LaneColumnFitSnapshotParams {
  settings: LaneColumnWidgetSettings;
  widget: AbsoluteWidgetNode | null;
  isHeaderWidget: boolean;
  headerLabel: string;
  isBadgeIndicatorColumn: boolean;
  mainBadgeDisplayText: string;
  formattedValue: string;
  isLastLaps: boolean;
  lastLapsLength: number;
  isVerticalLapsFlow: boolean;
}

export function computeLaneColumnFitSnapshot(
  params: LaneColumnFitSnapshotParams,
): string {
  const s = params.settings;
  const base = params.isHeaderWidget
    ? params.headerLabel
    : params.isBadgeIndicatorColumn
      ? params.mainBadgeDisplayText
      : params.formattedValue;
  const fontKey = `${s.minFontSize ?? ""}|${s.maxFontSize ?? ""}|${s.valueFontSize ?? ""}|${s.valueFontFamily ?? ""}|${s.valueFontBold ?? ""}|${(s as any).valueFontWeight ?? ""}|${s.valueLetterSpacing ?? ""}|${s.valueTextTransform ?? ""}|${s.headerFontSize ?? ""}|${s.headerFontFamily ?? ""}|${s.showHeader ?? ""}|${params.widget?.scaleMode ?? ""}`;
  if (params.isLastLaps) {
    return `${base}||lastLaps|${params.lastLapsLength}|${s.lastLapsCount ?? ""}|${params.isVerticalLapsFlow}|${fontKey}`;
  }
  return `${base}||${fontKey}`;
}

export interface LaneColumnFitInput {
  columnKey: string;
  isHeaderWidget: boolean;
  isLastLaps: boolean;
  isImageProperty: boolean;
  isBadgeImageMode: boolean;
  isPacingProperty: boolean;
  isBadgeIndicatorColumn: boolean;
  mainBadgeDisplayText: string;
  formattedValue: string;
  cachedWidth: number;
  cachedHeight: number;
  settings: LaneColumnWidgetSettings;
  widget: AbsoluteWidgetNode | null;
  headerLabel: string;
  lastLapsLength: number;
  isVerticalLapsFlow: boolean;
  hasTeamName: boolean;
  layoutOrientation: "vertical" | "horizontal";
  hasLeftInsets: boolean;
  hasRightInsets: boolean;
  hasInset: (anchor: string) => boolean;
  effectiveInsetFontSize: number;
  setMaxVisibleLaps: (count: number | undefined) => void;
}

function resolveBadgeFitText(input: LaneColumnFitInput): string {
  return input.settings.valueTextTransform === "none"
    ? input.mainBadgeDisplayText
    : input.mainBadgeDisplayText.toUpperCase();
}

export function fitLaneColumnText(
  el: HTMLElement,
  input: LaneColumnFitInput,
): void {
  const valueText = input.isBadgeIndicatorColumn
    ? resolveBadgeFitText(input)
    : input.formattedValue?.trim() || "";
  fitColumnTextValue(
    el,
    valueText,
    input.settings,
    input.widget?.scaleMode,
    input.layoutOrientation,
    input.hasLeftInsets,
    input.hasRightInsets,
    input.hasInset,
    input.effectiveInsetFontSize,
    input.cachedWidth || el.clientWidth,
    input.cachedHeight || el.clientHeight,
    input.widget?.textScaleFactor ?? 1,
    input.hasTeamName,
    input.columnKey,
  );
}

export function buildLaneColumnFitContext(
  input: LaneColumnFitInput,
  onFitTextValue: (el: HTMLElement) => void = (el) =>
    fitLaneColumnText(el, input),
): LaneColumnFitContext {
  return {
    isHeaderWidget: input.isHeaderWidget,
    isLastLaps: input.isLastLaps,
    isImageProperty: input.isImageProperty || input.isBadgeImageMode,
    isPacingProperty: input.isPacingProperty,
    formattedValue: input.isBadgeIndicatorColumn
      ? resolveBadgeFitText(input)
      : input.formattedValue,
    cachedWidth: input.cachedWidth,
    cachedHeight: input.cachedHeight,
    settings: input.settings,
    widget: input.widget,
    headerLabel: input.headerLabel,
    lastLapsLength: input.lastLapsLength,
    isVerticalLapsFlow: input.isVerticalLapsFlow,
    hasTeamName: input.hasTeamName,
    setMaxVisibleLaps: input.setMaxVisibleLaps,
    onFitTextValue,
    onFitPacingValue: (el) =>
      fitColumnPacingValue(
        el,
        input.settings,
        input.widget?.scaleMode,
        input.layoutOrientation,
        input.hasLeftInsets,
        input.hasRightInsets,
        input.hasInset,
        input.effectiveInsetFontSize,
        input.cachedWidth || el.clientWidth,
        input.cachedHeight || el.clientHeight,
        input.widget?.textScaleFactor ?? 1,
      ),
  };
}
