import { CommonModule } from "@angular/common";
import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  DoCheck,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Subscription } from "rxjs";
import { RacedayGhostPacingComponent } from "@app/components/raceday/components/raceday-ghost-pacing/raceday-ghost-pacing.component";
import { CheckPassMemo } from "@app/components/raceday/utils/check-pass-memo";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { LastLapIndicatorComponent } from "@app/components/shared/last-lap-indicator/last-lap-indicator.component";
import { TechFlagIconComponent } from "@app/components/shared/tech-flag-icon/tech-flag-icon.component";
import { DataService } from "@app/data.service";
import { PartTextStyleDirective } from "@app/directives/part-text-style.directive";
import {
  AbsoluteWidgetNode,
  HighlightLapStyle,
  LaneColumnWidgetSettings,
} from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { GhostBenchmarkType } from "@app/services/ghost-pacing.service";
import { TranslationService } from "@app/services/translation.service";
import {
  BadgeIndicatorSpec,
  resolveBadgeIndicatorSpec,
} from "@app/utils/badge-indicator.utils";
import {
  isColorLight,
  resolveDriftBadgeTextColor,
} from "@app/utils/color.utils";

import { RacedayLaneColumnBase } from "./raceday-lane-column.base";
import {
  checkCustomWidgetReload,
  computeHeatDataLastLaps,
  computeLastLapItemStyle,
  computeLastLapTimeStyle,
  getSvgPreserveAspectRatio,
  HeatDataLapItem,
  isCustomWidgetKey,
  isLaneColumnImageProperty,
  isNameOrTeamProperty,
  resolveColumnHeaderLabel,
  resolveLaneColumnImageUrl,
  resolvePacingBenchmarkType,
  resolvePacingDecimalPlaces,
} from "./raceday-lane-column.utils";
import { LaneColumnAnchorHelper } from "./raceday-lane-column-anchor.helper";
import { LaneColumnCustomWidgetHelper } from "./raceday-lane-column-custom-widget.helper";
import {
  getBadgeDisplayText,
  getDriftDisplayText,
  getDriftImageUrl,
  getFalseStartDisplayText,
  getInsetDriftImageUrl,
  getMinLapTimeDisplayText,
  isBadgeIndicatorActive,
  isDriftActive,
  isDriftIndicatorColumn,
  isFalseStartActive,
  isFalseStartIndicatorColumn,
  isMinLapTimeActive,
  isMinLapTimeIndicatorColumn,
  resolveColumnBadgeSpec,
  resolveLaneColumnKey,
} from "./raceday-lane-column-drift.helper";
import {
  isLaneColumnExtraGridRow,
  isOverallDataSource,
  isOverallOrSeedDataSource,
  LaneColumnDriverCache,
  resolveLaneColumnEmptyRowsMode,
} from "./raceday-lane-column-driver.helper";
import {
  buildLaneColumnFitContext,
  computeLaneColumnFitSnapshot,
  fitLaneColumnText,
  LaneColumnFitContext,
  LaneColumnFitHelper,
  LaneColumnFitInput,
} from "./raceday-lane-column-fit.helper";
import { buildLaneColumnFitInputForCell } from "./raceday-lane-column-fit-input.helper";
import {
  LaneScorePillItem,
  resolveLaneColumnOverallLaneScores,
  resolveLaneColumnRankNumber,
} from "./raceday-lane-column-format.helper";
import {
  isLaneColumnHighlighted,
  resolveLaneColumnHighlightLapStyle,
} from "./raceday-lane-column-highlight.helper";
import {
  handleLaneColumnCardClick,
  handleLaneColumnInsetClick,
  isLaneColumnInsetLapCount,
  isLaneColumnLapCountClickable,
  isLaneColumnPracticeLaneResetActive,
  isLaneColumnTeamDriverSwapActive,
  isNameOrNicknameProperty,
  isTeamProperty,
  LaneColumnAvatarHelper,
  notifyLaneColumnParentChange,
  resolveEffectiveHeaderFontSize,
  resolveEffectiveInsetFontSize,
  resolveExtraGridRowFallback,
  resolveLaneColumnBackgroundColor,
  resolveLaneColumnCardTooltip,
  resolveLaneColumnEffectiveHeaderBackgroundColor,
  resolveLaneColumnEffectiveHeaderTextColor,
  resolveLaneColumnEffectiveInsetTextColor,
  resolveLaneColumnEffectiveValueTextColor,
  resolveLaneColumnForegroundColor,
  resolveLaneColumnFormattedValue,
  resolveLaneColumnInsetDisplayValue,
} from "./raceday-lane-column-interaction.helper";
import {
  resolveIsVerticalLapsFlow,
  resolveVisibleLastLaps,
} from "./raceday-lane-column-last-laps.helper";
import {
  isTechFlagProperty,
  laneTechFlagTitle,
  resolveLaneTechFlags,
} from "./raceday-lane-column-tech-flag.helper";
import { isNumericalOrTimeText } from "./raceday-lane-column-text-wrap.helper";
import { LaneColumnViewportHelper } from "./raceday-lane-column-viewport.helper";
import {
  isLastLapTimeIndicatorProperty,
  LastLapIndicatorResult,
  resolveLastLapIndicatorResult,
  resolveLastLapIndicatorTitle,
} from "./raceday-last-lap-indicator.helper";

export { HeatDataLapItem };

@Component({
  standalone: true,
  selector: "app-raceday-lane-column",
  templateUrl: "./raceday-lane-column.component.html",
  styleUrls: ["./raceday-lane-column.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    PartTextStyleDirective,
    CommonModule,
    FormsModule,
    TranslatePipe,
    RacedayGhostPacingComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    TechFlagIconComponent,
    LastLapIndicatorComponent,
  ],
})
export class RacedayLaneColumnComponent
  extends RacedayLaneColumnBase
  implements AfterViewInit, AfterViewChecked, DoCheck, OnDestroy
{
  parent = input<any>(undefined);
  widget = input<AbsoluteWidgetNode | null>(null);
  selectedAnchor = input<string | null>(null);
  anchorSelected = output<{ widgetId: string; anchor: string | null }>();

  protected translationService = inject(TranslationService);
  protected dataService = inject(DataService, { optional: true });
  protected customWidgetService = inject(CustomWidgetService, {
    optional: true,
  });
  private cdr = inject(ChangeDetectorRef);
  private customWidgetSub?: Subscription;
  readonly isCustomWidget = isCustomWidgetKey;
  readonly isTeamProperty = isTeamProperty;
  readonly customWidgetHelper = new LaneColumnCustomWidgetHelper(
    this.customWidgetService,
  );
  readonly avatarHelper = new LaneColumnAvatarHelper();
  readonly viewportHelper = new LaneColumnViewportHelper(() => {
    this.fitContent(false);
  });
  readonly anchorHelper = new LaneColumnAnchorHelper(
    () => this.widget(),
    () => this.parent(),
    () => this.settings,
    () => this.selectedAnchor(),
    this.anchorSelected,
    () => this.notifyChange(),
  );
  readonly driverCache = new LaneColumnDriverCache();

  cardRef = viewChild<ElementRef<HTMLElement>>("cardElement");
  lastLapsRef = viewChild<ElementRef<HTMLElement>>("lastLapsContainer");
  teammateSelect = viewChild(CustomSelectComponent);
  maxVisibleLaps = signal<number | undefined>(undefined);
  private resizeObserver?: ResizeObserver;
  private cachedWidth = 0;
  private cachedHeight = 0;
  private fitHelper = new LaneColumnFitHelper();
  private lastFittedValueSnapshot?: string;
  private lastWidgetRef?: AbsoluteWidgetNode | null;
  /** Values worked out once per change-detection pass (Race Day perf). */
  private readonly passMemo = new CheckPassMemo();

  constructor() {
    super();
    if (this.customWidgetService?.customWidgets$) {
      this.customWidgetSub = this.customWidgetService.customWidgets$.subscribe(
        () => {
          this.cdr.markForCheck();
        },
      );
    }
  }

  ngAfterViewInit(): void {
    const cardEl = this.cardRef()?.nativeElement;
    if (cardEl) {
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver((entries) => {
          if (entries && entries[0] && entries[0].contentRect) {
            const rect = entries[0].contentRect;
            this.cachedWidth = Math.round(rect.width);
            this.cachedHeight = Math.round(rect.height);
          }
          this.fitContent();
        });
        this.resizeObserver.observe(cardEl);
      }
      this.viewportHelper.setup(cardEl);
    }
    this.fitContent();
    checkCustomWidgetReload(
      this.customWidgetService,
      this.columnKey,
      this.settings.insets,
    );
  }

  ngDoCheck(): void {
    this.passMemo.begin();
  }

  ngAfterViewChecked(): void {
    try {
      this.fitAfterCheck();
    } finally {
      this.passMemo.end();
    }
  }

  private fitAfterCheck(): void {
    if (
      this.isImageProperty() ||
      this.isPacingProperty() ||
      (this.isBadgeIndicatorColumn && this.isDriftImageMode)
    ) {
      this.fitHelper.fitHeaderOnly(this.cardRef()?.nativeElement, {
        isHeaderWidget: this.isHeaderWidget,
        cachedWidth: this.cachedWidth,
        cachedHeight: this.cachedHeight,
        settings: this.settings,
        widget: this.widget(),
        headerLabel: this.headerLabel,
      });
      return;
    }
    const currentWidget = this.widget();
    const currentVal = this.getCurrentFitSnapshot();
    if (
      currentWidget === this.lastWidgetRef &&
      currentVal === this.lastFittedValueSnapshot
    ) {
      return;
    }
    this.lastWidgetRef = currentWidget;
    this.lastFittedValueSnapshot = currentVal;
    if (!this.viewportHelper.isVisible) {
      this.viewportHelper.markPendingFit();
      return;
    }
    this.viewportHelper.clearPendingFit();
    this.fitContent(false);
  }

  ngOnDestroy(): void {
    this.customWidgetSub?.unsubscribe();
    this.viewportHelper.destroy();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  get settings(): LaneColumnWidgetSettings {
    return this.passMemo.get("settings", () => {
      return (
        (this.widget()?.customSettings as LaneColumnWidgetSettings) ||
        ({} as LaneColumnWidgetSettings)
      );
    });
  }

  get isHeaderWidget(): boolean {
    return Boolean(this.settings.isHeaderWidget);
  }

  get isHighlighted(): boolean {
    return this.passMemo.get("isHighlighted", () => {
      return isLaneColumnHighlighted(
        this.settings,
        this.isHeaderWidget,
        this.highlightLapStyle,
        this.targetDriver,
        this.parent(),
      );
    });
  }

  get highlightLapStyle(): HighlightLapStyle {
    return this.passMemo.get("highlightLapStyle", () =>
      resolveLaneColumnHighlightLapStyle(this.settings, this.parent()),
    );
  }

  get isLightBackground(): boolean {
    return isColorLight(this.backgroundColor);
  }

  get columnKey(): string {
    return this.passMemo.get("columnKey", () =>
      resolveLaneColumnKey(this.settings, this.widget()),
    );
  }

  get bindingMode():
    | "lane"
    | "position"
    | "overallPosition"
    | "seed"
    | "hostLane"
    | "hostDriver" {
    return this.settings.bindingMode || "lane";
  }

  get targetIndex(): number {
    return this.settings.targetIndex ?? 0;
  }

  get layoutOrientation(): "vertical" | "horizontal" {
    return this.settings.layoutOrientation || "vertical";
  }

  get isVerticalLapsFlow(): boolean {
    return resolveIsVerticalLapsFlow(
      this.settings,
      this.widget(),
      this.cachedWidth,
      this.cachedHeight,
      this.cardRef()?.nativeElement,
    );
  }

  get targetDriver(): DriverHeatData | undefined {
    return this.passMemo.get("targetDriver", () => {
      return this.driverCache.resolve(
        this.settings,
        this.columnKey,
        this.parent(),
      );
    });
  }

  get emptyRowsMode(): "remove" | "empty" | "blank" {
    return this.passMemo.get("emptyRowsMode", () => {
      return resolveLaneColumnEmptyRowsMode(
        this.settings,
        this.parent(),
        this.bindingMode,
      );
    });
  }

  get isExtraGridRow(): boolean {
    return this.passMemo.get("isExtraGridRow", () => {
      return isLaneColumnExtraGridRow(
        this.parent(),
        this.settings,
        this.targetDriver,
      );
    });
  }

  get isEmptyDriver(): boolean {
    return this.passMemo.get("isEmptyDriver", () => {
      const targetDriver = this.targetDriver;
      return !targetDriver || RacedayFormatUtils.isEmptyDriver(targetDriver);
    });
  }

  get isOverallNoDataRow(): boolean {
    return this.emptyRowsMode === "remove" && this.isExtraGridRow;
  }

  get backgroundColor(): string {
    return this.passMemo.get("backgroundColor", () => {
      return this.isHeaderWidget
        ? this.effectiveHeaderBackgroundColor
        : resolveLaneColumnBackgroundColor(
            this.settings,
            this.targetDriver,
            this.parent(),
            this.bindingMode,
            this.targetIndex,
          );
    });
  }

  get foregroundColor(): string {
    return this.passMemo.get("foregroundColor", () => {
      return this.isHeaderWidget
        ? this.effectiveHeaderTextColor
        : resolveLaneColumnForegroundColor(
            this.settings,
            this.targetDriver,
            this.parent(),
            this.bindingMode,
            this.targetIndex,
          );
    });
  }

  get effectiveHeaderTextColor(): string {
    return resolveLaneColumnEffectiveHeaderTextColor(
      this.settings,
      this.isHeaderWidget,
      () => this.foregroundColor,
    );
  }

  get effectiveHeaderBackgroundColor(): string {
    return resolveLaneColumnEffectiveHeaderBackgroundColor(this.settings);
  }

  get effectiveHeaderFontSize(): number {
    return resolveEffectiveHeaderFontSize(
      this.settings,
      this.widget(),
      this.cardRef()?.nativeElement,
      this.cachedHeight,
    );
  }

  get effectiveValueTextColor(): string {
    return resolveLaneColumnEffectiveValueTextColor(
      this.settings,
      this.foregroundColor,
    );
  }
  get effectiveInsetTextColor(): string {
    return resolveLaneColumnEffectiveInsetTextColor(
      this.settings,
      this.foregroundColor,
    );
  }

  onAnchorClick(anchor: string, event: MouseEvent): void {
    this.anchorHelper.onAnchorClick(anchor, event);
  }
  onCenterZoneClick(event: MouseEvent): void {
    this.anchorHelper.onCenterZoneClick(event);
  }
  get isUIEditorMode(): boolean {
    return this.passMemo.get(
      "isUIEditorMode",
      () => this.anchorHelper.isUIEditorMode,
    );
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

  get isLapCountClickable(): boolean {
    return this.passMemo.get("isLapCountClickable", () => {
      return (
        !this.isExtraGridRow &&
        isLaneColumnLapCountClickable(
          this.parent(),
          this.targetDriver,
          this.columnKey,
          this.isUIEditorMode,
        )
      );
    });
  }

  get isTeamDriverSwapActive(): boolean {
    return this.passMemo.get("isTeamDriverSwapActive", () => {
      return (
        !this.isExtraGridRow &&
        isLaneColumnTeamDriverSwapActive(
          this.parent(),
          this.targetDriver,
          this.columnKey,
          this.isUIEditorMode,
          this.settings.insets,
          this.settings.rowClickAction,
        )
      );
    });
  }

  get isTeamColumn(): boolean {
    return isTeamProperty(this.columnKey);
  }

  get hasTeamNameInset(): boolean {
    const insets = this.settings.insets;
    if (!insets) return false;
    return Object.values(insets).some((key) => isTeamProperty(key));
  }

  get targetTeamName(): string | undefined {
    const td = this.targetDriver as any;
    const teamObj =
      td?.participant?.team ||
      td?.driver?.team ||
      td?.team ||
      td?.actualDriver?.team;
    return typeof teamObj === "string" ? teamObj : teamObj?.name;
  }

  get isOverallData(): boolean {
    return this.passMemo.get("isOverallData", () =>
      isOverallDataSource(this.settings, this.parent(), this.bindingMode),
    );
  }

  get isOverallOrSeedData(): boolean {
    return this.passMemo.get("isOverallOrSeedData", () => {
      return isOverallOrSeedDataSource(
        this.settings,
        this.parent(),
        this.bindingMode,
      );
    });
  }

  get isCenterTeamName(): boolean {
    return Boolean(
      isNameOrNicknameProperty(this.columnKey) &&
      (this.isOverallOrSeedData || this.settings.showTeamNameOnly) &&
      this.targetTeamName &&
      !this.isEmptyDriver &&
      !this.hasTeamNameInset,
    );
  }

  get hasTeamPulldownIndicator(): boolean {
    if (!this.isTeamDriverSwapActive) return false;
    if (!this.targetTeamName) return false;
    return (
      this.hasTeamName ||
      this.isCenterTeamName ||
      this.isTeamColumn ||
      this.hasTeamNameInset
    );
  }

  get isPracticeLaneResetActive(): boolean {
    return (
      !this.isExtraGridRow &&
      isLaneColumnPracticeLaneResetActive(
        this.parent(),
        this.columnKey,
        this.isUIEditorMode,
      )
    );
  }

  get cardTooltip(): string | null {
    return this.passMemo.get("cardTooltip", () => {
      if (this.isExtraGridRow) return null;
      return resolveLaneColumnCardTooltip(
        this.translationService,
        this.isLapCountClickable,
        this.isTeamDriverSwapActive,
        this.parent(),
        this.isUIEditorMode,
      );
    });
  }

  onCardClick(event: MouseEvent): void {
    handleLaneColumnCardClick(
      event,
      this.parent(),
      this.targetDriver,
      this.columnKey,
      this.isUIEditorMode,
      this.isLapCountClickable,
      this.isTeamDriverSwapActive,
      this.teammateSelect(),
      this.widget()?.id,
      this.anchorSelected,
      this.settings.insets,
      this.settings.rowClickAction,
      this.isOverallData,
    );
  }

  isInsetLapCount(anchor: string): boolean {
    return isLaneColumnInsetLapCount(
      this.getInsetKey(anchor),
      this.isUIEditorMode,
    );
  }

  onInsetClick(anchor: string, event: MouseEvent): void {
    handleLaneColumnInsetClick(
      event,
      anchor,
      this.settings.insets,
      this.parent(),
      this.targetDriver,
      this.isUIEditorMode,
      this.isTeamDriverSwapActive,
      this.teammateSelect(),
      this.widget()?.id,
      this.anchorSelected,
      this.settings.rowClickAction,
      this.isOverallData,
    );
  }

  onResetLane(event: Event): void {
    event.stopPropagation();
    const lane =
      this.targetDriver?.laneIndex ??
      (this.bindingMode === "lane" ? this.targetIndex : -1);
    if (lane >= 0) this.parent()?.resetLane?.(lane, event);
  }

  onTeammateChange(event: any): void {
    if (this.targetDriver) {
      this.parent()?.onTeammateChange?.(this.targetDriver, event);
    }
  }

  get borderColor(): string {
    if (this.settings.showBorder === false) return "transparent";
    return this.settings.borderColor || this.foregroundColor;
  }

  get columnBorderColor(): string {
    if (this.settings.borderColor) return this.settings.borderColor;
    if (
      this.settings.showBorder !== false &&
      this.borderColor !== "transparent"
    ) {
      return this.borderColor;
    }
    return this.foregroundColor || "#ffffff";
  }

  get headerLabel(): string {
    return this.passMemo.get("headerLabel", () => {
      return resolveColumnHeaderLabel(
        this.columnKey,
        this.settings,
        this.parent(),
        (k) => this.translationService.translate(k),
        this.translationService,
      );
    });
  }

  get formattedValue(): string {
    return this.passMemo.get("formattedValue", () => {
      if (this.isExtraGridRow) {
        const fallback = resolveExtraGridRowFallback(
          this.columnKey,
          this.emptyRowsMode,
          this.settings,
          this.parent(),
          this.bindingMode,
          this.translationService,
          RacedayLayoutUtils.isNonDriverColumnWidget(this.settings),
        );
        if (fallback !== null) return fallback;
      }
      return resolveLaneColumnFormattedValue(
        this.targetDriver,
        this.columnKey,
        this.parent(),
        this.settings,
        this.bindingMode,
      );
    });
  }

  isLastLaps(): boolean {
    return this.columnKey === "lastLaps";
  }

  getLastLaps(): HeatDataLapItem[] {
    return this.passMemo.get("getLastLaps", () =>
      computeHeatDataLastLaps(this.targetDriver, this.settings, this.parent()),
    );
  }

  getVisibleLastLaps(): HeatDataLapItem[] {
    return resolveVisibleLastLaps(this.getLastLaps(), this.maxVisibleLaps());
  }

  get isBestLapHighlightEnabled(): boolean {
    return this.settings.lastLapsBestLapHighlight !== false;
  }
  getLastLapItemStyle(
    lap: HeatDataLapItem,
    isLast: boolean,
  ): Record<string, string | number | null> {
    return computeLastLapItemStyle(
      lap,
      isLast,
      this.settings,
      this.isVerticalLapsFlow,
      this.effectiveValueTextColor,
      this.columnBorderColor,
    );
  }
  getLastLapTimeStyle(
    lap: HeatDataLapItem,
  ): Record<string, string | number | null> {
    return computeLastLapTimeStyle(lap, this.settings);
  }

  get hasTeamName(): boolean {
    return Boolean(
      isNameOrNicknameProperty(this.columnKey) &&
      this.targetTeamName &&
      !this.isEmptyDriver &&
      !this.hasTeamNameInset &&
      !this.isOverallOrSeedData &&
      !this.settings.showTeamNameOnly,
    );
  }

  fitContent(force = false): void {
    const cardEl = this.cardRef()?.nativeElement;
    if (!cardEl) return;

    this.lastWidgetRef = this.widget();
    this.lastFittedValueSnapshot = this.getCurrentFitSnapshot();

    this.fitHelper.fitContent(cardEl, force, this.buildFitContext());
  }

  private getCurrentFitSnapshot(): string {
    return computeLaneColumnFitSnapshot({
      settings: this.settings,
      widget: this.widget(),
      isHeaderWidget: this.isHeaderWidget,
      headerLabel: this.headerLabel,
      isBadgeIndicatorColumn: this.isBadgeIndicatorColumn,
      mainBadgeDisplayText: this.mainBadgeDisplayText,
      formattedValue: this.formattedValue,
      isLastLaps: this.isLastLaps(),
      lastLapsLength: this.getLastLaps().length,
      isVerticalLapsFlow: this.isVerticalLapsFlow,
    });
  }

  private buildFitInput(): LaneColumnFitInput {
    return buildLaneColumnFitInputForCell(this);
  }

  private buildFitContext(): LaneColumnFitContext {
    return buildLaneColumnFitContext(this.buildFitInput(), (el) =>
      this.fitTextValue(el),
    );
  }

  private fitTextValue(cardEl: HTMLElement): void {
    fitLaneColumnText(cardEl, this.buildFitInput());
  }

  shouldAllowValueWrap(): boolean {
    if (this.widget()?.scaleMode === "fixed") {
      return false;
    }
    return isNameOrTeamProperty(this.columnKey);
  }

  get isNumericValue(): boolean {
    return (
      !isNameOrTeamProperty(this.columnKey) ||
      isNumericalOrTimeText(this.formattedValue)
    );
  }

  isImageProperty(key: string = this.columnKey): boolean {
    return isLaneColumnImageProperty(key);
  }

  getImageUrl(key: string = this.columnKey, anchor?: string): string {
    if (this.isExtraGridRow) return "";
    if (!this.isUIEditorMode && this.isEmptyDriver) return "";
    return resolveLaneColumnImageUrl(
      key,
      this.targetDriver,
      this.parent(),
      anchor,
      this.targetIndex,
      this.settings,
      this.dataService?.serverUrl,
    );
  }

  get effectiveInsetFontSize(): number {
    return resolveEffectiveInsetFontSize(
      this.settings,
      this.widget(),
      this.cardRef()?.nativeElement,
      this.cachedHeight,
    );
  }

  getInsetValue(anchor: string): string {
    const insetKey = this.getInsetKey(anchor);
    return resolveLaneColumnInsetDisplayValue(
      this.targetDriver,
      anchor,
      insetKey,
      Boolean(insetKey && this.isImageProperty(insetKey)),
      this.isExtraGridRow,
      this.emptyRowsMode,
      this.settings,
      this.parent(),
      this.bindingMode,
      this.translationService,
    );
  }

  getInsetImageUrl(anchor: string): string {
    const key = this.getInsetKey(anchor);
    if (!key || !this.isImageProperty(key)) return "";
    return this.getImageUrl(key, anchor);
  }

  get imageErrors(): Set<string> {
    return this.avatarHelper.imageErrors;
  }
  get mainImageError(): boolean {
    return this.avatarHelper.mainImageError;
  }
  isPlaceholderAvatar(url?: string, _key?: string, anchor?: string): boolean {
    return (
      !this.isExtraGridRow &&
      this.avatarHelper.isPlaceholderAvatar(this.targetDriver, url, anchor)
    );
  }
  getSvgPreserveAspectRatio(anchor?: string): string {
    const h = anchor ? this.getInsetHorizontalAlignment(anchor) : undefined;
    const v = anchor ? this.getInsetVerticalAlignment(anchor) : undefined;
    return getSvgPreserveAspectRatio(anchor, h, v);
  }
  onImageError(event: Event, anchor?: string): void {
    this.avatarHelper.onImageError(event, anchor);
    this.cdr.markForCheck();
  }

  private notifyChange(): void {
    notifyLaneColumnParentChange(this.parent(), this.widget());
    this.fitContent();
  }

  isPacingProperty(): boolean {
    return (
      !this.isExtraGridRow &&
      RacedayLayoutUtils.isPacingProperty(this.columnKey)
    );
  }

  getPacingDecimalPlaces(): number {
    return resolvePacingDecimalPlaces(
      this.settings,
      this.parent(),
      this.columnKey,
    );
  }

  getPacingBenchmarkType(): GhostBenchmarkType {
    const isOverall =
      this.columnKey.startsWith("overallGhostPacing") ||
      isOverallDataSource(this.settings, this.parent(), this.bindingMode);
    return resolvePacingBenchmarkType(this.columnKey, isOverall);
  }

  private readonly translateFn = (k: string) =>
    this.translationService.translate(k);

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

  readonly isTechFlagProperty = isTechFlagProperty;
  readonly isLastLapTimeIndicatorProperty = isLastLapTimeIndicatorProperty;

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
    return laneTechFlagTitle(this.laneTechFlags, (k, p) =>
      this.translationService.translate(k, p),
    );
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

  getCustomWidgetComponent(key: string | undefined): any {
    return this.customWidgetHelper.getCustomWidgetComponent(key);
  }

  getCustomWidgetInputsForInset(anchor: string) {
    return this.customWidgetHelper.getCustomWidgetInputsForInset(
      anchor,
      this.getInsetKey(anchor),
      this.widget(),
      this.bindingMode,
      this.targetIndex,
      this.getEffectiveInsetFontSize(anchor),
      this.parent(),
      this.isUIEditorMode,
      this.targetDriver,
      this.getEffectiveInsetTextColor(anchor),
      this.backgroundColor,
    );
  }

  getCustomWidgetInputsForMain() {
    return this.customWidgetHelper.getCustomWidgetInputsForMain(
      this.columnKey,
      this.widget(),
      this.bindingMode,
      this.targetIndex,
      this.parent(),
      this.isUIEditorMode,
      this.targetDriver,
      this.effectiveValueTextColor,
      this.backgroundColor,
    );
  }

  get isLaneScoresColumn(): boolean {
    return this.columnKey === "overallLaneScores";
  }

  get isPodiumBadgeColumn(): boolean {
    return Boolean(this.settings.podiumBadge);
  }

  get driverRankNumber(): number {
    return resolveLaneColumnRankNumber(
      this.targetDriver,
      this.targetIndex,
      isOverallOrSeedDataSource(this.settings, this.parent(), this.bindingMode),
      this.columnKey,
      this.parent(),
      this.formattedValue,
    );
  }

  get laneScoreItems(): LaneScorePillItem[] {
    if (!this.isLaneScoresColumn) return [];
    return resolveLaneColumnOverallLaneScores(
      this.targetDriver,
      this.parent(),
      this.targetIndex,
    );
  }
}
