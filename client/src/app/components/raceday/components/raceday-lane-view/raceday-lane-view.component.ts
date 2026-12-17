import { CdkDrag, CdkDragHandle, CdkDropList } from "@angular/cdk/drag-drop";
import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  input,
  NgZone,
  OnDestroy,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RacedayGhostPacingComponent } from "@app/components/raceday/components/raceday-ghost-pacing/raceday-ghost-pacing.component";
import {
  getSvgPreserveAspectRatio,
  resolvePacingBenchmarkType,
} from "@app/components/raceday/components/raceday-lane-column/raceday-lane-column.utils";
import { resolveAssetUrl } from "@app/components/raceday/components/raceday-lane-column/raceday-lane-column-drift.helper";
import {
  LastLapIndicatorResult,
  resolveLastLapIndicatorResult,
} from "@app/components/raceday/components/raceday-lane-column/raceday-last-lap-indicator.helper";
import { RacedayLayoutUtils } from "@app/components/raceday/utils/raceday-layout.utils";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { LastLapIndicatorComponent } from "@app/components/shared/last-lap-indicator/last-lap-indicator.component";
import {
  getPartFontWeight,
  getPartHorizontalOffset,
  getPartVerticalOffset,
  partSettingKey,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { AbsoluteWidgetNode, HighlightLapStyle } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { GhostBenchmarkType } from "@app/services/ghost-pacing.service";
import { resolveBadgeIndicatorSpec } from "@app/utils/badge-indicator.utils";
import {
  isColorLight,
  resolveDriftBadgeTextColor,
} from "@app/utils/color.utils";

@Component({
  standalone: true,
  selector: "app-raceday-lane-view",
  templateUrl: "./raceday-lane-view.component.html",
  styleUrls: ["./raceday-lane-view.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    PartTextStyleDirective,
    CommonModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    TranslatePipe,
    FormsModule,
    RacedayGhostPacingComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    LastLapIndicatorComponent,
  ],
})
export class RacedayLaneViewComponent implements AfterViewInit, OnDestroy {
  parent = input<any>(undefined);
  widget = input<AbsoluteWidgetNode | null>(null);

  get highlightLapStyle(): HighlightLapStyle {
    const customStyle = this.widget()?.customSettings?.[
      "highlightLapStyle"
    ] as HighlightLapStyle;
    if (customStyle) {
      return customStyle;
    }
    const highlightRow = this.widget()?.customSettings?.["highlightRowOnLap"];
    if (highlightRow === false) {
      return "none";
    }
    if (highlightRow === true) {
      return "classic";
    }
    return this.parent()?.highlightLapStyle || "classic";
  }

  isLaneColorLight(hd: any): boolean {
    if (this.parent()?.isLaneColorLight) {
      return Boolean(this.parent().isLaneColorLight(hd));
    }
    const bg = this.parent()?.getLaneColor?.(hd, "background_color");
    return isColorLight(bg);
  }

  private laneViewContainer =
    viewChild<ElementRef<HTMLElement>>("laneViewContainer");
  private fitTextTargets =
    viewChildren<ElementRef<HTMLElement>>("fitTextTarget");

  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;
  private lastWidth = 0;
  private lastHeight = 0;
  private resizeTimeout?: any;
  private mutationTimeout?: any;
  private fittedCellState = new WeakMap<
    HTMLElement,
    { shape: string; width: number; height: number }
  >();
  private zone = inject(NgZone);

  constructor() {}

  private normalizeFitShape(text: string): string {
    const trimmed = text.trim();
    return /^[+-]?[\d.,:\s%#/-]+$/.test(trimmed)
      ? trimmed.replace(/\d/g, "8")
      : trimmed;
  }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (entry) {
            const width = entry.contentRect.width;
            const height = entry.contentRect.height;
            if (
              Math.abs(this.lastWidth - width) < 1 &&
              Math.abs(this.lastHeight - height) < 1
            ) {
              return;
            }

            this.lastWidth = width;
            this.lastHeight = height;
          }

          if (this.resizeTimeout) {
            clearTimeout(this.resizeTimeout);
          }
          this.resizeTimeout = setTimeout(() => this.fitTexts(), 10);
        });
        const container = this.laneViewContainer()?.nativeElement;
        if (container) {
          this.resizeObserver.observe(container);
        }
      }

      if (typeof MutationObserver !== "undefined") {
        this.mutationObserver = new MutationObserver(() => {
          if (this.mutationTimeout) {
            clearTimeout(this.mutationTimeout);
          }
          this.mutationTimeout = setTimeout(() => this.fitTexts(), 50);
        });
        const container = this.laneViewContainer()?.nativeElement;
        if (container) {
          this.mutationObserver.observe(container, {
            childList: true,
            characterData: true,
            subtree: true,
          });
        }
      }
    });
  }

  ngOnDestroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    if (this.mutationTimeout) {
      clearTimeout(this.mutationTimeout);
    }
  }

  private fitTexts() {
    const targets = this.fitTextTargets()
      .map((t) => t.nativeElement)
      .filter((el) => el.clientHeight > 0 && el.clientWidth > 0);
    if (!targets.length) return;

    const dirtyTargets: {
      el: HTMLElement;
      shape: string;
      width: number;
      height: number;
    }[] = [];

    for (const el of targets) {
      if (el.querySelector("img")) continue;
      const width = el.clientWidth;
      const height = el.clientHeight;
      const shape = this.normalizeFitShape(el.textContent || "");
      const prev = this.fittedCellState.get(el);
      if (
        prev &&
        prev.shape === shape &&
        Math.abs(prev.width - width) < 1 &&
        Math.abs(prev.height - height) < 1
      ) {
        continue;
      }
      dirtyTargets.push({ el, shape, width, height });
    }

    if (!dirtyTargets.length) return;

    // Reset only dirty cells to natural size
    dirtyTargets.forEach(({ el }) => {
      el.style.removeProperty("--text-fit-scale");
    });

    for (const { el, shape, width, height } of dirtyTargets) {
      const textEl =
        (el.querySelector(".teammate-display-name") as HTMLElement) || el;

      const checkOverflow = (element: HTMLElement) => {
        return (
          element.scrollHeight > element.clientHeight + 1 ||
          element.scrollWidth > element.clientWidth + 1 ||
          (element.firstElementChild &&
            element.firstElementChild.scrollHeight >
              element.clientHeight + 1) ||
          (element.firstElementChild &&
            element.firstElementChild.scrollWidth > element.clientWidth + 1)
        );
      };

      if (checkOverflow(textEl)) {
        let minScale = 0.1;
        let maxScale = 1.0;
        let bestScale = 1.0;

        // Binary search for the best scale factor
        for (let i = 0; i < 6; i++) {
          const scale = (minScale + maxScale) / 2;
          el.style.setProperty("--text-fit-scale", scale.toString());

          if (checkOverflow(textEl)) {
            maxScale = scale; // still too big
          } else {
            bestScale = scale; // fits, try bigger
            minScale = scale;
          }
        }
        el.style.setProperty("--text-fit-scale", bestScale.toString());
      }

      this.fittedCellState.set(el, { shape, width, height });
    }
  }

  getColumnLabel(col: any): string {
    const customLabels = this.widget()?.customSettings?.["columnLabels"];
    if (customLabels && customLabels[col.propertyName] !== undefined) {
      return customLabels[col.propertyName];
    }
    return this.parent().getColumnLabel(col);
  }

  getPacingBenchmarkType(property?: string): GhostBenchmarkType {
    const isOverall =
      Boolean(property?.startsWith("overallGhostPacing")) ||
      this.widget()?.customSettings?.["gridType"] === "overall" ||
      Boolean(
        this.parent()?.isGridOverall?.(
          this.widget()?.customSettings?.["gridId"],
        ),
      );
    return resolvePacingBenchmarkType(property || "", isOverall);
  }

  isPacingProperty(property?: string): boolean {
    return RacedayLayoutUtils.isPacingProperty(property || "");
  }

  getPacingDecimalPlaces(col?: any, entry?: any): number {
    const s =
      this.widget()?.customSettings ||
      (this.parent() as any)?.laneViewWidgetSettings ||
      (this.parent() as any)?.currentRacedayLayout?.widgets?.find?.(
        (w: any) => w.widgetType === "lane-view",
      )?.customSettings;

    const isInset = Boolean(
      entry?.anchor && !entry.anchor.startsWith("center-"),
    );
    if (isInset) {
      if (s?.["insetTimeDecimalPlaces"] !== undefined) {
        return Math.min(3, Math.max(0, Number(s["insetTimeDecimalPlaces"])));
      }
      if (s?.["timeDecimalPlaces"] !== undefined) {
        return Math.min(3, Math.max(0, Number(s["timeDecimalPlaces"])));
      }
      return 3;
    }

    const customColDecimals =
      s?.["columnDecimals"] || s?.["columnDecimalPlaces"];
    const colKey = typeof col === "string" ? col : col?.propertyName;
    const propKey = typeof entry === "string" ? entry : entry?.property;
    const isPacing =
      this.isPacingProperty(propKey) ||
      this.isPacingProperty(colKey) ||
      Boolean(
        colKey &&
        (colKey.startsWith("ghostPacing") ||
          colKey.startsWith("overallGhostPacing")),
      ) ||
      Boolean(
        propKey &&
        (propKey.startsWith("ghostPacing") ||
          propKey.startsWith("overallGhostPacing")),
      );

    if (customColDecimals) {
      if (
        colKey &&
        customColDecimals[colKey] !== undefined &&
        customColDecimals[colKey] !== null &&
        customColDecimals[colKey] !== ""
      ) {
        return Math.min(3, Math.max(0, Number(customColDecimals[colKey])));
      }
      if (
        propKey &&
        customColDecimals[propKey] !== undefined &&
        customColDecimals[propKey] !== null &&
        customColDecimals[propKey] !== ""
      ) {
        return Math.min(3, Math.max(0, Number(customColDecimals[propKey])));
      }
      if (colKey && colKey.includes("_")) {
        for (const subKey of colKey.split("_")) {
          if (
            customColDecimals[subKey] !== undefined &&
            customColDecimals[subKey] !== null &&
            customColDecimals[subKey] !== ""
          ) {
            return Math.min(3, Math.max(0, Number(customColDecimals[subKey])));
          }
        }
      }
      if (isPacing) {
        for (const k of Object.keys(customColDecimals)) {
          if (
            (k.startsWith("ghostPacing") ||
              k.startsWith("overallGhostPacing")) &&
            customColDecimals[k] !== undefined &&
            customColDecimals[k] !== null &&
            customColDecimals[k] !== ""
          ) {
            return Math.min(3, Math.max(0, Number(customColDecimals[k])));
          }
        }
      }
    }

    if (s?.["timeDecimalPlaces"] !== undefined) {
      return Math.min(3, Math.max(0, Number(s["timeDecimalPlaces"])));
    }
    return 3;
  }

  isLaneEmpty(hd: any): boolean {
    if (this.parent()?.isEmptyDriver) {
      return this.parent().isEmptyDriver(hd);
    }
    if (this.parent()?.isLaneOccupied) {
      return !this.parent().isLaneOccupied(hd);
    }
    return false;
  }

  isPacingActive(entry: any, hd: any): boolean {
    return this.isPacingProperty(entry?.property) && !this.isLaneEmpty(hd);
  }

  isSoloCenterPacing(col: any, entry: any, hd?: any): boolean {
    if (hd && this.isLaneEmpty(hd)) return false;
    if (!entry || entry.anchor !== "center-center") return false;
    if (!this.isPacingProperty(entry.property)) return false;
    const entries = this.parent()?.getLayoutEntries?.(col);
    return Boolean(entries && entries.length === 1);
  }

  isNameProperty(property?: string): boolean {
    if (!property) return false;
    const baseKey = property.split("_")[0];
    if (this.parent()?.isNameProperty) {
      return this.parent().isNameProperty(property);
    }
    return baseKey === "driver.name" || baseKey === "driver.nickname";
  }

  isTeamProperty(property?: string): boolean {
    if (!property) return false;
    const baseKey = property.split("_")[0];
    return baseKey === "participant.team.name";
  }

  isTeamOrNameProperty(property?: string): boolean {
    return this.isNameProperty(property) || this.isTeamProperty(property);
  }

  hasNameProperty(col: any): boolean {
    if (!col) return false;
    if (this.isNameProperty(col.propertyName)) return true;
    if (col.layout) {
      return Object.values(col.layout).some((p: any) => this.isNameProperty(p));
    }
    const entries = this.parent()?.getLayoutEntries?.(col);
    if (entries && Array.isArray(entries)) {
      return entries.some((e: any) => this.isNameProperty(e?.property));
    }
    return false;
  }

  shouldShowTeammateSelect(col: any, entry: any, hd: any): boolean {
    if (!hd || !entry?.property) return false;
    const p = this.parent();
    if (!p) return false;
    if (!p.isTeam?.(hd)) return false;

    // Driver name or nickname always provides the team selector
    if (this.isNameProperty(entry.property)) {
      return true;
    }

    // Team name only provides the selector if the column does not have a name/nickname
    // and this entry is not an inset (i.e. it is center-center)
    if (this.isTeamProperty(entry.property)) {
      if (this.hasNameProperty(col)) {
        return false;
      }
      if (entry.anchor && entry.anchor !== "center-center") {
        return false;
      }
      return true;
    }

    return false;
  }

  getTeammateDisplayName(hd: any, property?: string): string {
    if (!hd || !property) return "";
    const baseKey = property.split("_")[0];
    if (baseKey === "driver.nickname") {
      return (
        hd.actualDriver?.nickname ||
        hd.actualDriver?.name ||
        hd.driver?.nickname ||
        hd.driver?.name ||
        ""
      );
    }
    if (baseKey === "participant.team.name") {
      return (
        hd.participant?.team?.name ||
        hd.driver?.team?.name ||
        hd.actualDriver?.name ||
        hd.driver?.name ||
        ""
      );
    }
    return hd.actualDriver?.name || hd.driver?.name || "";
  }

  imageErrors = new Set<string>();

  isPlaceholderAvatar(url?: string, key?: string, errorKey?: string): boolean {
    if (errorKey && this.imageErrors.has(errorKey)) {
      return true;
    }
    if (!url) {
      return false;
    }
    return url.includes("default_avatar.svg");
  }

  getSvgPreserveAspectRatio(anchor?: string): string {
    return getSvgPreserveAspectRatio(anchor);
  }

  onImageError(event: Event, errorKey?: string): void {
    if (errorKey) {
      this.imageErrors.add(errorKey);
    }
    const target = event?.target as HTMLImageElement;
    if (target && !target.src?.includes("default_avatar.svg")) {
      target.src = "assets/images/default_avatar.svg";
    }
  }

  isDriftIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isDriftIndicatorProperty(prop);
  }

  isMinLapTimeIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isMinLapTimeIndicatorProperty(prop);
  }

  isFalseStartIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isFalseStartIndicatorProperty(prop);
  }

  isLastLapTimeIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isLastLapTimeIndicatorProperty(prop);
  }

  getLastLapIndicatorResult(
    prop: string,
    hd: any,
    anchor?: string,
    rowIndex: number = 0,
  ): LastLapIndicatorResult {
    const p = this.parent();
    const inEditor =
      typeof p?.isUIEditorMode === "function"
        ? p.isUIEditorMode()
        : Boolean(p?.isUIEditorMode || p?.isLayoutCustomizing);
    return resolveLastLapIndicatorResult(
      prop,
      hd,
      p,
      this.widget()?.customSettings,
      anchor,
      inEditor,
      rowIndex,
    );
  }

  getLastLapIndicatorTitle(result: LastLapIndicatorResult): string {
    const translate = (k: string) =>
      this.parent()?.translationService?.translate?.(k) || k;
    if (result.state === "better") {
      return translate("RD_LAST_LAP_FASTER_TOOLTIP");
    }
    if (result.state === "worse") {
      return translate("RD_LAST_LAP_SLOWER_TOOLTIP");
    }
    return "";
  }

  isBadgeIndicatorProperty(prop: string | undefined): boolean {
    return RacedayLayoutUtils.isBadgeIndicatorProperty(prop);
  }

  isDriftActive(hd: any): boolean {
    const p = this.parent();
    const inEditor =
      typeof p?.isUIEditorMode === "function"
        ? p.isUIEditorMode()
        : Boolean(p?.isUIEditorMode);
    if (inEditor || Boolean(p?.isLayoutCustomizing)) return true;
    return Boolean(hd?.isLastLapDrift);
  }

  isMinLapTimeActive(hd: any): boolean {
    const p = this.parent();
    const inEditor =
      typeof p?.isUIEditorMode === "function"
        ? p.isUIEditorMode()
        : Boolean(p?.isUIEditorMode);
    if (inEditor || Boolean(p?.isLayoutCustomizing)) return true;
    return Boolean(hd?.isMinLapTime);
  }

  isFalseStartActive(hd: any): boolean {
    const p = this.parent();
    const inEditor =
      typeof p?.isUIEditorMode === "function"
        ? p.isUIEditorMode()
        : Boolean(p?.isUIEditorMode);
    if (inEditor || Boolean(p?.isLayoutCustomizing)) return true;
    return Boolean(hd?.isFalseStart);
  }

  isBadgeActive(prop: string | undefined, hd: any): boolean {
    const spec = resolveBadgeIndicatorSpec(prop);
    if (!spec) return false;
    const p = this.parent();
    const inEditor =
      typeof p?.isUIEditorMode === "function"
        ? p.isUIEditorMode()
        : Boolean(p?.isUIEditorMode);
    if (inEditor || Boolean(p?.isLayoutCustomizing)) return true;
    return spec.isDriverActive(hd);
  }

  getBadgeClass(prop: string | undefined): string {
    return resolveBadgeIndicatorSpec(prop)?.cssClass || "";
  }

  getBadgeTestId(prop: string | undefined): string {
    return resolveBadgeIndicatorSpec(prop)?.testId || "";
  }

  isDriftImageMode(col?: any, anchor?: string): boolean {
    const cfg =
      anchor &&
      anchor !== "center-center" &&
      this.widget()?.customSettings?.["insetsConfig"]?.[anchor]
        ? this.widget()?.customSettings?.["insetsConfig"]?.[anchor]
        : this.widget()?.customSettings;
    return cfg?.displayMode === "image";
  }

  getDriftImageUrl(col?: any, anchor?: string): string {
    const cfg =
      anchor &&
      anchor !== "center-center" &&
      this.widget()?.customSettings?.["insetsConfig"]?.[anchor]
        ? this.widget()?.customSettings?.["insetsConfig"]?.[anchor]
        : this.widget()?.customSettings;
    return resolveAssetUrl(
      cfg?.imageUrl || "",
      this.parent()?.dataService?.serverUrl,
    );
  }

  getDriftInsetFontSize(col?: any, anchor?: string): number | null {
    const s = this.widget()?.customSettings;
    if (
      anchor &&
      anchor !== "center-center" &&
      s?.["insetsConfig"]?.[anchor]?.fontSize
    ) {
      return s["insetsConfig"][anchor].fontSize;
    }
    if (this.widget()?.scaleMode !== "auto") {
      if (anchor && !anchor.startsWith("center-") && s?.["insetFontSize"]) {
        return s["insetFontSize"];
      }
      if (s?.["dataFontSize"]) {
        return s["dataFontSize"];
      }
    }
    return null;
  }

  getDriftInsetFontFamily(col?: any, anchor?: string): string | null {
    const s = this.widget()?.customSettings;
    if (
      anchor &&
      anchor !== "center-center" &&
      s?.["insetsConfig"]?.[anchor]?.fontFamily
    ) {
      return s["insetsConfig"][anchor].fontFamily;
    }
    if (anchor && !anchor.startsWith("center-")) {
      return s?.["insetFontFamily"] || null;
    }
    return s?.["dataFontFamily"] || null;
  }

  getDriftBadgeTextColor(
    cellBg: string | null | undefined,
    badgeBg: string | null | undefined,
  ): string {
    return resolveDriftBadgeTextColor(cellBg, badgeBg);
  }

  partHorizontalOffset(prefix: string): number | null {
    return getPartHorizontalOffset(this.widget()?.customSettings, prefix);
  }

  partVerticalOffset(prefix: string): number | null {
    return getPartVerticalOffset(this.widget()?.customSettings, prefix);
  }

  anchorHorizontalOffset(anchor?: string): number | null {
    return this.partHorizontalOffset(
      anchor?.startsWith("center-") ? "data" : "inset",
    );
  }

  anchorVerticalOffset(anchor?: string): number | null {
    return this.partVerticalOffset(
      anchor?.startsWith("center-") ? "data" : "inset",
    );
  }

  private anchorPrefix(anchor?: string): string {
    return anchor?.startsWith("center-") ? "data" : "inset";
  }

  anchorBadgeFontWeight(anchor?: string): string | null {
    return getPartFontWeight(
      this.widget()?.customSettings,
      this.anchorPrefix(anchor),
    );
  }

  anchorBadgeFontStyle(anchor?: string): string | null {
    const s = this.widget()?.customSettings;
    if (!s) return null;
    const prefix = this.anchorPrefix(anchor);
    const v = s[partSettingKey(prefix, "FontStyle")];
    if (v === "italic" || v === "normal") return v;
    const italic = s[partSettingKey(prefix, "FontItalic")];
    return typeof italic === "boolean" ? (italic ? "italic" : "normal") : null;
  }

  anchorBadgeLetterSpacing(anchor?: string): string | null {
    const s = this.widget()?.customSettings;
    if (!s) return null;
    const v = s[partSettingKey(this.anchorPrefix(anchor), "LetterSpacing")];
    if (v === undefined || v === null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? `${n}px` : null;
  }

  anchorBadgeTextTransform(anchor?: string): string | null {
    const s = this.widget()?.customSettings;
    if (!s) return null;
    const v = s[partSettingKey(this.anchorPrefix(anchor), "TextTransform")];
    return v === "uppercase" || v === "none" ? v : null;
  }

  onCellClick(hd: any, col: any, event: MouseEvent): void {
    const isOverall =
      this.widget()?.customSettings?.["gridType"] === "overall" ||
      Boolean(
        this.parent()?.isGridOverall?.(
          this.widget()?.customSettings?.["gridId"],
        ),
      );
    if (isOverall) {
      this.parent()?.onCellClick?.(hd, col, event, true);
    } else {
      this.parent()?.onCellClick?.(hd, col, event);
    }
  }
}
