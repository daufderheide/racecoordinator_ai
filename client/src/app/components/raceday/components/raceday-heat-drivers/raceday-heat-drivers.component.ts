import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { SafeStyle } from "@angular/platform-browser";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import {
  getPartFontWeight,
  getPartHorizontalOffset,
  getPartVerticalOffset,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { isColorLight } from "@app/utils/color.utils";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

/** Lane badge height in auto scale, in lane font sizes (see the widget CSS). */
const AUTO_BADGE_HEIGHT = 1.5;

const COMPACT_ROW_GAP = 2;
const COMPACT_ROW_PADDING_Y = 2;
const DEFAULT_CUSTOM_ROW_GAP = 4;
const DEFAULT_CUSTOM_ROW_PADDING_Y = 4;
const MAX_CUSTOM_ROW_SPACING = 40;

interface HeatDriversSpacingOptions {
  spacingBase: number;
  hasTeams: boolean;
  hasCustomFontSize: boolean;
  explicitSpacing: { gap: number; paddingY: number } | null;
}

@Component({
  standalone: true,
  selector: "app-raceday-heat-drivers",
  templateUrl: "./raceday-heat-drivers.component.html",
  styleUrls: ["./raceday-heat-drivers.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    PartTextStyleDirective,
    CommonModule,
    TranslatePipe,
    FormsModule,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class RacedayHeatDriversComponent implements AfterViewInit, OnDestroy {
  type = input<"next-heat" | "on-deck">("next-heat");
  track = input<Track | undefined>(undefined);
  currentHeat = input<Heat | undefined>(undefined);
  heats = input<Heat[]>([]);
  parent = input<any>(undefined);
  widget = input<any>(undefined);

  panelBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  isLightBackground = computed(() => {
    const bg = this.panelBackgroundColor();
    return bg ? isColorLight(bg) : false;
  });

  /** Light shade behind each row. On by default, as before (#1213). */
  rowShading = computed(
    () => this.widget()?.customSettings?.["rowShading"] !== false,
  );

  /** The title glows by default; it can be switched off (#1213). */
  titleGlow = computed(
    () => this.widget()?.customSettings?.["titleGlow"] !== false,
  );

  /** Whether the title is shown for next-heat. On by default (#1309). */
  showTitle = computed(
    () =>
      this.type() !== "next-heat" ||
      this.widget()?.customSettings?.["showTitle"] !== false,
  );

  /** Custom title text for next-heat, or "" to use the translated default (#1309). */
  customTitleText = computed(() => {
    if (this.type() !== "next-heat") return "";
    const custom = this.widget()?.customSettings?.["customTitle"];
    return typeof custom === "string" ? custom.trim() : "";
  });

  /** Explicit row spacing override when set to compact or custom (#1359). */
  explicitRowSpacing = computed<{ gap: number; paddingY: number } | null>(
    () => {
      const settings = this.widget()?.customSettings;
      const mode = settings?.["rowSpacingMode"];
      if (mode === "compact") {
        return { gap: COMPACT_ROW_GAP, paddingY: COMPACT_ROW_PADDING_Y };
      }
      if (mode === "custom") {
        const rawGap = Number(settings?.["rowGap"]);
        const rawPadding = Number(settings?.["rowPadding"]);
        const gap = Number.isFinite(rawGap)
          ? Math.max(0, Math.min(MAX_CUSTOM_ROW_SPACING, rawGap))
          : DEFAULT_CUSTOM_ROW_GAP;
        const paddingY = Number.isFinite(rawPadding)
          ? Math.max(0, Math.min(MAX_CUSTOM_ROW_SPACING, rawPadding))
          : DEFAULT_CUSTOM_ROW_PADDING_Y;
        return { gap, paddingY };
      }
      return null;
    },
  );

  customRowGapCss = computed(() => {
    const s = this.explicitRowSpacing();
    return s ? `${s.gap}px` : null;
  });

  customRowPaddingYCss = computed(() => {
    const s = this.explicitRowSpacing();
    return s ? `${s.paddingY}px` : null;
  });

  rowBg = computed(() => {
    if (this.type() !== "next-heat") return null;
    if (!this.rowShading()) return "transparent";
    const bg = this.panelBackgroundColor();
    if (bg && isColorLight(bg)) {
      return "rgba(0, 0, 0, 0.03)";
    }
    return null;
  });

  rowHoverBg = computed(() => {
    if (this.type() !== "next-heat") return null;
    const bg = this.panelBackgroundColor();
    if (bg && isColorLight(bg)) {
      return "rgba(0, 0, 0, 0.08)";
    }
    return null;
  });

  rowOddBg = computed(() => {
    if (this.type() !== "next-heat") return null;
    const contrast = Number(
      this.widget()?.customSettings?.["alternatingRowContrast"],
    );
    const isLight = this.isLightBackground();

    if (isNaN(contrast) || contrast <= 0) {
      if (!this.rowShading()) return "transparent";
      return isLight ? "rgba(0, 0, 0, 0.03)" : null;
    }

    const c = Math.max(0, Math.min(100, contrast));
    const alpha = (0.03 + (c / 100) * 0.25).toFixed(3);
    return isLight
      ? `rgba(0, 0, 0, ${alpha})`
      : `rgba(255, 255, 255, ${alpha})`;
  });

  rowOddHoverBg = computed(() => {
    if (this.type() !== "next-heat") return null;
    const contrast = Number(
      this.widget()?.customSettings?.["alternatingRowContrast"],
    );
    const isLight = this.isLightBackground();

    if (isNaN(contrast) || contrast <= 0) {
      return isLight ? "rgba(0, 0, 0, 0.08)" : null;
    }

    const c = Math.max(0, Math.min(100, contrast));
    const hoverAlpha = Math.min(0.5, 0.03 + (c / 100) * 0.25 + 0.05).toFixed(3);
    return isLight
      ? `rgba(0, 0, 0, ${hoverAlpha})`
      : `rgba(255, 255, 255, ${hoverAlpha})`;
  });

  private driversPanel = viewChild<ElementRef<HTMLElement>>("driversPanel");
  private resizeObserver?: ResizeObserver;
  private translationService = inject(TranslationService);

  constructor() {
    effect(() => {
      // Trigger whenever inputs change
      this.track();
      this.drivers();
      this.type();
      this.widget();
      this.showTitle();
      this.customTitleText();
      this.explicitRowSpacing();

      // Schedule fit on next microtask
      setTimeout(() => this.fitText(), 0);
    });
  }

  ngAfterViewInit() {
    const panelEl = this.driversPanel()?.nativeElement;
    if (panelEl && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.fitText();
      });
      this.resizeObserver.observe(panelEl);
    }
  }

  ngOnDestroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  private fitText() {
    const panelEl = this.driversPanel()?.nativeElement;
    const widgetData = this.widget();

    if (!panelEl) return;

    const isAuto = widgetData?.scaleMode === "auto";
    if (!isAuto) {
      this.resetCSSProperties(panelEl);
      return;
    }

    const isTitleShown = this.showTitle();
    const rawTitleText = isTitleShown
      ? this.customTitleText() ||
        this.translationService.translate(
          this.type() === "on-deck" ? "RD_WIN_ON_DECK" : "RD_WIN_NEXT_HEAT",
        )
      : "";
    const titleTransform = widgetData?.customSettings?.titleTextTransform;
    const titleText =
      titleTransform === "none" ? rawTitleText : rawTitleText.toUpperCase();

    // Font families and weights
    const titleFontFamily =
      widgetData?.customSettings?.titleFontFamily || "sans-serif";
    const laneFontFamily =
      widgetData?.customSettings?.laneFontFamily || "sans-serif";

    // Use canvas to measure text
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    let titleWidthAt100 = 100;
    let maxRowWidthAt100 = 0;

    if (context) {
      if (isTitleShown) {
        const titleWeight =
          getPartFontWeight(widgetData?.customSettings, "title") || "bold";
        context.font = `${titleWeight} 100px ${titleFontFamily}`;
        titleWidthAt100 = context.measureText(titleText).width || 1;
      }

      const driversList = this.drivers();
      maxRowWidthAt100 = this.measureMaxRowWidthAt100(
        context,
        driversList,
        laneFontFamily,
        getPartFontWeight(widgetData?.customSettings, "lane"),
      );
    }

    const containerWidth = panelEl.clientWidth;
    const containerHeight = panelEl.clientHeight;

    // We pad container bounds
    const availableWidth = containerWidth * 0.92;
    const availableHeight = containerHeight * 0.9;

    // Calculate limit width based on title (title S = 1.125 * lane S)
    const limitWidthTitle = isTitleShown
      ? (availableWidth * 100) / (1.125 * titleWidthAt100)
      : Infinity;

    // Calculate limit width based on driver row (lane S = S)
    const limitWidthRow = availableWidth / (maxRowWidthAt100 / 100 + 0.24);

    // Calculate height limit
    const trackLaneCount = this.track()?.lanes?.length || 0;
    const N = Math.max(trackLaneCount, this.drivers().length, 1);

    const explicitSpacing = this.explicitRowSpacing();
    const hasTeams = this.drivers().some((hd) => this.isTeam(hd));
    const limitHeight = this.computeAutoFitHeightLimit(
      availableHeight,
      N,
      isTitleShown,
      hasTeams,
      explicitSpacing,
    );

    const baseScaleFactor = widgetData?.textScaleFactor ?? 1;
    const targetLaneFontSize = Math.max(
      Math.floor(
        Math.min(limitHeight, limitWidthTitle, limitWidthRow) * baseScaleFactor,
      ),
      8,
    );

    const targetTitleFontSize = Math.floor(targetLaneFontSize * 1.125);

    const customLaneSize = Number(widgetData?.customSettings?.["laneFontSize"]);
    const customTitleSize = Number(
      widgetData?.customSettings?.["titleFontSize"],
    );
    if (customLaneSize > 0 || customTitleSize > 0) {
      // A custom font size only changes the text: when larger than auto-fit,
      // the rows keep the auto-fit depth so bigger text uses up padding
      // instead of overflowing (#1196). When smaller than auto-fit, spacing
      // scales down with the chosen font size instead of stretching rows (#1359).
      const laneSize =
        customLaneSize > 0
          ? customLaneSize
          : Math.floor(customTitleSize / 1.125);
      const titleSize =
        customTitleSize > 0 ? customTitleSize : Math.floor(laneSize * 1.125);
      this.applyCSSProperties(panelEl, laneSize, titleSize, {
        spacingBase: targetLaneFontSize,
        hasTeams,
        hasCustomFontSize: true,
        explicitSpacing,
      });
      return;
    }

    // Apply via CSS custom properties
    this.applyCSSProperties(panelEl, targetLaneFontSize, targetTitleFontSize, {
      spacingBase: targetLaneFontSize,
      hasTeams,
      hasCustomFontSize: false,
      explicitSpacing,
    });
  }

  private computeAutoFitHeightLimit(
    availableHeight: number,
    rowCount: number,
    isTitleShown: boolean,
    hasTeams: boolean,
    explicitSpacing: { gap: number; paddingY: number } | null,
  ): number {
    if (explicitSpacing) {
      // With fixed pixel row spacing, subtract fixed gap/padding first so
      // auto-fit text scales to the remaining space cleanly.
      const fixedSpacingPx =
        rowCount * 2 * explicitSpacing.paddingY +
        Math.max(0, rowCount - 1) * explicitSpacing.gap +
        (isTitleShown ? explicitSpacing.gap : 0);
      const rowContentFactor = hasTeams
        ? 1.87
        : Math.max(1.15, AUTO_BADGE_HEIGHT);
      const scalableFactor =
        (isTitleShown ? 2.1 : 0) + rowContentFactor * rowCount;
      return Math.max(
        8,
        Math.max(0, availableHeight - fixedSpacingPx) / scalableFactor,
      );
    }

    // Each item has: vertical padding (1.0 * S), line-height/badge content (~1.15 * S normal, ~1.87 * S stacked),
    // and flex gap (0.5 * S) between adjacent items.
    const itemHeightMultiplier = hasTeams ? 3.4 : 2.7;
    const heightFactor = isTitleShown
      ? 2.1 + itemHeightMultiplier * rowCount
      : Math.max(1, itemHeightMultiplier * rowCount - 0.5);
    return availableHeight / heightFactor;
  }

  private resetCSSProperties(panelEl: HTMLElement) {
    panelEl.style.removeProperty("--heat-drivers-font-size");
    panelEl.style.removeProperty("--heat-drivers-title-size");
    panelEl.style.removeProperty("--heat-drivers-padding-x");
    panelEl.style.removeProperty("--heat-drivers-padding-y");
    panelEl.style.removeProperty("--heat-drivers-gap");
    panelEl.style.removeProperty("--heat-drivers-item-padding-x");
    panelEl.style.removeProperty("--heat-drivers-item-padding-y");
    panelEl.style.removeProperty("--heat-drivers-title-margin");
    panelEl.style.removeProperty("--heat-drivers-badge-height");
  }

  private measureMaxRowWidthAt100(
    context: CanvasRenderingContext2D,
    driversList: DriverHeatData[],
    laneFontFamily: string,
    laneFontWeight: string | null = null,
  ): number {
    if (driversList.length === 0) {
      // Empty state text: "N/A"
      const naText = this.translationService.translate("GEN_NA");
      context.font = `italic ${laneFontWeight || "normal"} 93.75px ${laneFontFamily}`; // 15px/16px = 93.75%
      return context.measureText(naText).width || 1;
    }

    let maxWidth = 0;
    const driverWeight = laneFontWeight || "600";
    const badgeWeight = laneFontWeight || "bold";
    for (const hd of driversList) {
      let driverText = hd.driver?.nickname || hd.driver?.name || "";
      let teamName = "";
      if (this.isTeam(hd)) {
        teamName =
          hd.participant?.team?.name || (hd.driver as any)?.team?.name || "";
      }

      let textPadding = 0;
      if (
        this.parent() &&
        this.isTeam(hd) &&
        this.parent().authService.currentRole !== this.parent().Role.VIEWER
      ) {
        textPadding = 44; // 44px at S=100px
      }

      context.font = `${driverWeight} 100px ${laneFontFamily}`;
      let driverWidth = context.measureText(driverText).width || 1;

      if (teamName) {
        context.font = `${driverWeight} 70px ${laneFontFamily}`;
        const teamWidth = context.measureText(teamName).width || 1;
        driverWidth = Math.max(driverWidth, teamWidth);
      }

      // Lane badge text
      const badgeText =
        this.translationService.translate("HL_LANE_TAG", {
          lane: hd.laneIndex + 1,
        }) || `L${hd.laneIndex + 1}`;
      context.font = `${badgeWeight} 87.5px ${laneFontFamily}`;
      const badgeTextWidth = context.measureText(badgeText).width || 1;
      const badgeWidth = badgeTextWidth + 105; // text width + padding

      const rowWidth = driverWidth + textPadding + badgeWidth + 8; // 8px margin-left at 100px
      if (rowWidth > maxWidth) {
        maxWidth = rowWidth;
      }
    }
    return maxWidth;
  }

  /**
   * Sets the font sizes and spacing as CSS custom properties.
   * Spacing normally scales with the lane font size. When a custom font size
   * is larger than the auto-fit size `spacingBase`, the gaps follow
   * `spacingBase` instead and row padding shrinks so each row keeps the
   * auto-fit depth (#1196). When a custom font size is smaller than or equal
   * to `spacingBase`, spacing scales down with the custom font size (#1359).
   * Explicit `compact` or `custom` row spacing overrides gap and vertical
   * row padding directly. The lane badge fits the text (1.1x) whenever a
   * custom font size is used (#1242).
   */
  private applyCSSProperties(
    panelEl: HTMLElement,
    targetLaneFontSize: number,
    targetTitleFontSize: number,
    options?: HeatDriversSpacingOptions,
  ) {
    const hasCustomFontSize = options?.hasCustomFontSize ?? false;
    const explicitSpacing = options?.explicitSpacing ?? null;
    const autoBase = options?.spacingBase ?? targetLaneFontSize;
    const preserveDepth = hasCustomFontSize && targetLaneFontSize > autoBase;

    const base = preserveDepth ? autoBase : targetLaneFontSize;
    // Row content height in font sizes: one line (1.1) or name + team line.
    const contentFactor = options?.hasTeams ? 1.87 : 1.1;
    // At the auto-fit size the 1.5x lane badge is the tallest part of a
    // one-line row, so it sets the depth the rows keep.
    const rowDepthAtBase =
      (Math.max(contentFactor, AUTO_BADGE_HEIGHT) + 1) * base;
    const defaultItemPaddingY = preserveDepth
      ? Math.max(2, (rowDepthAtBase - contentFactor * targetLaneFontSize) / 2)
      : targetLaneFontSize * 0.5;

    const gap = explicitSpacing ? explicitSpacing.gap : base * 0.5;
    const itemPaddingY = explicitSpacing
      ? explicitSpacing.paddingY
      : defaultItemPaddingY;
    const titleMargin = explicitSpacing
      ? Math.max(
          4,
          Math.min(
            base * 0.75,
            explicitSpacing.gap + explicitSpacing.paddingY + 4,
          ),
        )
      : base * 0.75;

    const set = (name: string, px: number) =>
      panelEl.style.setProperty(name, `${px}px`);
    set("--heat-drivers-font-size", targetLaneFontSize);
    set("--heat-drivers-title-size", targetTitleFontSize);
    set("--heat-drivers-padding-x", base * 0.75);
    set("--heat-drivers-padding-y", base * 0.75);
    set("--heat-drivers-gap", gap);
    set("--heat-drivers-item-padding-x", targetLaneFontSize * 0.75);
    set("--heat-drivers-item-padding-y", itemPaddingY);
    set("--heat-drivers-title-margin", titleMargin);
    if (hasCustomFontSize) {
      set("--heat-drivers-badge-height", targetLaneFontSize * 1.1);
    } else {
      panelEl.style.removeProperty("--heat-drivers-badge-height");
    }
  }

  nextHeatNumber = computed<number>(() => {
    const cur = this.currentHeat();
    return cur ? cur.heatNumber + 1 : 0;
  });

  drivers = computed<DriverHeatData[]>(() => {
    const cur = this.currentHeat();
    const hts = this.heats();
    if (!cur || !hts || hts.length === 0) {
      return [];
    }
    const nextHeat = hts.find((h) => h.heatNumber === cur.heatNumber + 1);
    if (!nextHeat || !nextHeat.heatDrivers) {
      return [];
    }

    if (this.type() === "next-heat") {
      return nextHeat.heatDrivers;
    }

    const activeDrivers = nextHeat.heatDrivers.filter((hd) => {
      return hd.driver && !this.parent()?.isEmptyDriver(hd);
    });

    if (this.type() === "on-deck") {
      const currentDriverIds = new Set(
        cur.heatDrivers?.map((d) => d.driver?.entity_id).filter(Boolean) || [],
      );
      return activeDrivers.filter((hd) => {
        const id = hd.driver?.entity_id;
        return id && !currentDriverIds.has(id);
      });
    }

    return activeDrivers;
  });

  isTeam(hd: DriverHeatData): boolean {
    return this.parent()?.isTeam(hd) ?? false;
  }

  isEditMode(): boolean {
    const parent = this.parent();
    if (!parent) return false;
    const isCustomizing = parent.isLayoutCustomizing;
    const isUIEditor =
      typeof parent.isUIEditorMode === "function"
        ? parent.isUIEditorMode()
        : parent.isUIEditorMode;
    return !!(isCustomizing || isUIEditor);
  }

  getTeammates(hd: DriverHeatData): any[] {
    return this.parent()?.getTeammates(hd) ?? [];
  }

  getDropdownArrowBg(_hd: DriverHeatData): SafeStyle | string {
    if (!this.parent()) return "";
    const color = this.widget()?.customSettings?.["laneTextColor"] || "#f8fafc";
    return this.parent().getDropdownIcon(color);
  }

  getDriverStats(hd: DriverHeatData, driverId: string): string {
    return this.parent()?.getDriverStats(hd, driverId) ?? "";
  }

  onTeammateChange(hd: DriverHeatData, event: any) {
    const nextHeatNum = this.nextHeatNumber();
    if (this.parent() && nextHeatNum > 0) {
      this.parent().onNextHeatTeammateChange(hd, event, nextHeatNum);
    }
  }

  getLaneBackgroundColor(laneIndex: number): string {
    return this.track()?.lanes?.[laneIndex]?.background_color || "#333333";
  }

  getLaneForegroundColor(laneIndex: number): string {
    return this.track()?.lanes?.[laneIndex]?.foreground_color || "#ffffff";
  }

  get laneHorizontalOffset(): number | null {
    return getPartHorizontalOffset(this.widget()?.customSettings, "lane");
  }

  get laneVerticalOffset(): number | null {
    return getPartVerticalOffset(this.widget()?.customSettings, "lane");
  }

  trackByDriver(index: number, hd: DriverHeatData): string {
    const lane = hd.laneIndex ?? index;
    const driverId = hd.driver?.entity_id;
    if (driverId && driverId !== "EMPTY_LANE") {
      return `${lane}-${driverId}`;
    }
    return `lane-${lane}`;
  }
}
