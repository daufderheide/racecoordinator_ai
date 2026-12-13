import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  input,
  OnChanges,
  OnDestroy,
  OnInit,
  signal,
  SimpleChanges,
  ViewEncapsulation,
} from "@angular/core";
import { Subscription } from "rxjs";
import {
  buildMockRaceGraphData,
  buildSvgPolylinePath,
} from "@app/components/raceday/utils/race-graph.utils";
import { DataService } from "@app/data.service";
import { RaceGraphData, RaceGraphSeries } from "@app/models/race-graph.model";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-race-line-graph",
  templateUrl: "./raceday-race-line-graph.component.html",
  styleUrls: ["./raceday-race-line-graph.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayRaceLineGraphComponent
  implements OnInit, OnChanges, OnDestroy
{
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);
  selectedHeatIndex = input<number>(0);
  lapToken = input<number>(0);

  private dataService = inject(DataService, { optional: true });
  private cdr = inject(ChangeDetectorRef);
  private sub?: Subscription;
  private debounceTimer?: any;

  get svgWidth(): number {
    const w = Number(this.widget()?.width);
    return Number.isFinite(w) && w > 120 ? Math.round(w - 24) : 640;
  }

  get svgHeight(): number {
    const h = Number(this.widget()?.height);
    const headerSubtract = this.showTitle ? 48 : 16;
    const legendSubtract = this.showLegend ? 32 : 0;
    return Number.isFinite(h) && h > 100
      ? Math.max(80, Math.round(h - headerSubtract - legendSubtract))
      : 260;
  }

  readonly padBase = { top: 20, right: 24, left: 72 };
  get pad(): { top: number; right: number; bottom: number; left: number } {
    return {
      ...this.padBase,
      bottom: this.xAxisLabelKey ? 48 : 34,
    };
  }
  get plotWidth(): number {
    return Math.max(80, this.svgWidth - this.pad.left - this.pad.right);
  }
  get plotHeight(): number {
    return Math.max(60, this.svgHeight - this.pad.top - this.pad.bottom);
  }

  graphData = signal<RaceGraphData | null>(null);
  hiddenSeriesIds = signal<Set<string>>(new Set());
  hoveredSeriesId = signal<string | null>(null);
  hoveredPoint = signal<{
    seriesName: string;
    color: string;
    lapNumber: number;
    valueText: string;
    x: number;
    y: number;
  } | null>(null);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get graphScope(): "heat" | "race" {
    return this.widget()?.customSettings?.["graphScope"] === "heat"
      ? "heat"
      : "race";
  }

  get graphMetric(): "lapTimes" | "rankingHistory" {
    return this.widget()?.customSettings?.["graphMetric"] === "rankingHistory"
      ? "rankingHistory"
      : "lapTimes";
  }

  get heatSource(): "current" | "selected" {
    return this.widget()?.customSettings?.["heatSource"] === "current"
      ? "current"
      : "selected";
  }

  get showLegend(): boolean {
    return this.widget()?.customSettings?.["showLegend"] !== false;
  }

  get showGridLines(): boolean {
    return this.widget()?.customSettings?.["showGridLines"] !== false;
  }

  get showPoints(): boolean {
    return this.widget()?.customSettings?.["showPoints"] !== false;
  }

  get showTitle(): boolean {
    return this.widget()?.customSettings?.["showTitle"] !== false;
  }

  get isCenterTitle(): boolean {
    return this.widget()?.customSettings?.["titleAlign"] === "center";
  }

  get titleColor(): string | null {
    return (this.widget()?.customSettings?.["titleColor"] as string) || null;
  }

  get yAxisLabelKey(): string | null {
    return (this.widget()?.customSettings?.["yAxisLabelKey"] as string) || null;
  }

  get xAxisLabelKey(): string | null {
    return (this.widget()?.customSettings?.["xAxisLabelKey"] as string) || null;
  }

  get dashedGridLines(): boolean {
    return Boolean(this.widget()?.customSettings?.["dashedGridLines"]);
  }

  get glowSeries(): boolean {
    return Boolean(this.widget()?.customSettings?.["glowSeries"]);
  }

  get seriesStrokeWidth(): number {
    const sw = Number(this.widget()?.customSettings?.["strokeWidth"]);
    return Number.isFinite(sw) && sw > 0 ? sw : 2.2;
  }

  get driverSource(): "all" | "lane" {
    return this.widget()?.customSettings?.["driverSource"] === "lane"
      ? "lane"
      : "all";
  }

  get targetIndex(): number {
    const raw = Number(this.widget()?.customSettings?.["targetIndex"] ?? 0);
    return Number.isFinite(raw) ? raw : 0;
  }

  get titleText(): string {
    const custom = this.widget()?.customSettings?.["title"];
    if (custom) return custom;
    if (this.graphMetric === "rankingHistory") {
      return this.graphScope === "heat"
        ? "RD_GRAPH_HEAT_POSITIONS"
        : "RD_GRAPH_RACE_STANDINGS";
    }
    return this.graphScope === "heat"
      ? "RD_GRAPH_HEAT_LAP_TIMES"
      : "RD_GRAPH_RACE_LAP_TIMES";
  }

  get activeData(): RaceGraphData {
    const live = this.graphData();
    const isEditor = Boolean(this.parent()?.isUIEditorMode?.());
    const base =
      live && live.series && live.series.length > 0
        ? live
        : isEditor
          ? buildMockRaceGraphData(this.graphScope)
          : null;
    if (base) {
      if (this.driverSource === "lane") {
        const targetLane = this.targetIndex + 1;
        const matched = base.series.filter((s) => s.lane === targetLane);
        const series =
          matched.length > 0
            ? matched
            : isEditor && base.series.length > 0
              ? [base.series[this.targetIndex % base.series.length]]
              : [];
        return { ...base, series };
      }
      return base;
    }
    return {
      heat_index: this.graphScope === "heat" ? 0 : -1,
      heat_count: 0,
      scoring_method: "LAP_COUNT",
      max_x: 1,
      max_lap_time: 10,
      max_rank_x: 1,
      max_rank: 4,
      series: [],
    };
  }

  get yBounds(): { min: number; max: number; invert: boolean } {
    const data = this.activeData;
    if (this.graphMetric === "rankingHistory") {
      return {
        min: 1,
        max: Math.max(2, data.max_rank || 2),
        invert: true,
      };
    }
    const maxY = Math.max(1, data.max_lap_time || 10);
    return { min: 0, max: Math.ceil(maxY * 10) / 10, invert: false };
  }

  get xBounds(): { min: number; max: number } {
    const data = this.activeData;
    const rawMax =
      this.graphMetric === "rankingHistory" ? data.max_rank_x : data.max_x;
    return { min: 0, max: Math.max(1, rawMax || 1) };
  }

  get yTicks(): { value: number; y: number; label: string }[] {
    const { min, max, invert } = this.yBounds;
    if (this.graphMetric === "rankingHistory") {
      const count = Math.min(8, Math.max(2, Math.round(max)));
      const ticks = [];
      for (let r = 1; r <= count; r++) {
        const y =
          this.pad.top + ((r - min) / Math.max(1, max - min)) * this.plotHeight;
        ticks.push({ value: r, y, label: `#${r}` });
      }
      return ticks;
    }
    const steps = 4;
    const ticks = [];
    for (let i = 0; i <= steps; i++) {
      const val = min + ((max - min) * i) / steps;
      const y = invert
        ? this.pad.top + (i / steps) * this.plotHeight
        : this.pad.top + (1 - i / steps) * this.plotHeight;
      ticks.push({ value: val, y, label: `${val.toFixed(1)}s` });
    }
    return ticks;
  }

  get xTicks(): { value: number; x: number; label: string }[] {
    const { min, max } = this.xBounds;
    const isLapAxis =
      this.graphScope === "heat" && this.graphMetric === "lapTimes";
    const steps = isLapAxis && max <= 6 ? Math.max(1, Math.round(max)) : 5;
    const ticks = [];
    for (let i = 0; i <= steps; i++) {
      const val = min + ((max - min) * i) / steps;
      const x = this.pad.left + (i / steps) * this.plotWidth;
      const label = isLapAxis
        ? `${Math.round(val)}`
        : max < 5
          ? `${val.toFixed(1)}s`
          : `${Math.round(val)}s`;
      ticks.push({ value: val, x, label });
    }
    return ticks;
  }

  get renderedSeries(): {
    series: RaceGraphSeries;
    hidden: boolean;
    path: string;
    points: { cx: number; cy: number; lapNumber: number; valueText: string }[];
  }[] {
    const data = this.activeData;
    const { min: xMin, max: xMax } = this.xBounds;
    const { min: yMin, max: yMax, invert } = this.yBounds;
    const xSpan = Math.max(1e-6, xMax - xMin);
    const ySpan = Math.max(1e-6, yMax - yMin);
    const hiddenSet = this.hiddenSeriesIds();

    return (data.series || []).map((s) => {
      const rawPts =
        this.graphMetric === "rankingHistory"
          ? s.ranking_points || []
          : s.lap_time_points || [];
      const pts =
        rawPts.length === 1 && xMax > xMin
          ? [rawPts[0], { ...rawPts[0], x: xMax }]
          : rawPts;
      const hidden = hiddenSet.has(s.id);
      const path = hidden
        ? ""
        : buildSvgPolylinePath(
            pts,
            xMin,
            xMax,
            yMin,
            yMax,
            this.pad.left,
            this.plotWidth,
            this.pad.top,
            this.plotHeight,
            invert,
          );
      const mapped = hidden
        ? []
        : pts.map((pt) => {
            const cx = this.pad.left + ((pt.x - xMin) / xSpan) * this.plotWidth;
            const ratio = (pt.y - yMin) / ySpan;
            const cy = invert
              ? this.pad.top + ratio * this.plotHeight
              : this.pad.top + (1 - ratio) * this.plotHeight;
            return {
              cx,
              cy,
              lapNumber: pt.lap_number,
              valueText:
                this.graphMetric === "rankingHistory"
                  ? `#${Math.round(pt.y)}`
                  : `${pt.y.toFixed(3)}s`,
            };
          });
      return { series: s, hidden, path, points: mapped };
    });
  }

  ngOnInit(): void {
    this.fetchGraphData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const hasUpdate =
      (changes["selectedHeatIndex"] &&
        !changes["selectedHeatIndex"].firstChange) ||
      (changes["lapToken"] && !changes["lapToken"].firstChange) ||
      (changes["widget"] && !changes["widget"].firstChange);
    if (hasUpdate) {
      this.scheduleFetch();
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
  }

  toggleSeries(seriesId: string): void {
    const next = new Set(this.hiddenSeriesIds());
    if (next.has(seriesId)) {
      next.delete(seriesId);
    } else {
      next.add(seriesId);
    }
    this.hiddenSeriesIds.set(next);
  }

  soloSeries(seriesId: string): void {
    const allIds = (this.activeData.series || []).map((s) => s.id);
    if (allIds.length <= 1) return;
    const currentHidden = this.hiddenSeriesIds();
    const isAlreadySolo =
      !currentHidden.has(seriesId) && currentHidden.size === allIds.length - 1;
    if (isAlreadySolo) {
      this.hiddenSeriesIds.set(new Set());
      return;
    }
    this.hiddenSeriesIds.set(new Set(allIds.filter((id) => id !== seriesId)));
  }

  private scheduleFetch(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => this.fetchGraphData(), 150);
  }

  fetchGraphData(): void {
    if (
      this.parent()?.isUIEditorMode?.() ||
      !this.dataService?.getRaceGraphData
    ) {
      return;
    }
    let heatIdx: number | undefined;
    if (this.graphScope === "heat") {
      if (this.heatSource === "current") {
        const heats = this.parent()?.heats || [];
        const cur = this.parent()?.currentHeat;
        const idx = heats.findIndex(
          (h: any) =>
            h?.objectId && cur?.objectId && h.objectId === cur.objectId,
        );
        heatIdx = idx >= 0 ? idx : 0;
      } else {
        heatIdx = this.selectedHeatIndex();
      }
    }
    const historyId = this.parent()?.reviewRaceId;
    const obs = historyId
      ? this.dataService.getRaceGraphData(
          heatIdx,
          historyId,
          Boolean(this.parent()?.race?.is_demo),
        )
      : this.dataService.getRaceGraphData(heatIdx);
    this.sub?.unsubscribe();
    this.sub = obs.subscribe({
      next: (data) => {
        this.graphData.set(data);
        this.cdr.markForCheck();
      },
      error: () => {
        // Retain prior graph state if no active race exists yet
      },
    });
  }
}
