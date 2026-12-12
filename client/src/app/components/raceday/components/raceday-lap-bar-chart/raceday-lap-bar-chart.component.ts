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
import { buildMockRaceGraphData } from "@app/components/raceday/utils/race-graph.utils";
import { DriverConverter } from "@app/converters/driver.converter";
import { DataService } from "@app/data.service";
import { RaceGraphData, RaceLapBarPoint } from "@app/models/race-graph.model";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const SEGMENT_COLORS = [
  "#00e5ff", // Cyan
  "#d500f9", // Magenta
  "#ff9100", // Amber
  "#00e676", // Green
  "#ff3d00", // Deep Orange
  "#ffd600", // Yellow
  "#2979ff", // Light Blue
];

export interface LapBarSegmentItem {
  index: number;
  value: number;
  heightPercent: number;
  color: string;
}

export interface LapBarVisualItem {
  point: RaceLapBarPoint;
  heightPercent: number;
  color: string;
  segments: LapBarSegmentItem[];
}

export interface LapBarTooltipState {
  point: RaceLapBarPoint;
  left: number;
  top: number;
  driverName: string;
}

@Component({
  standalone: true,
  selector: "app-raceday-lap-bar-chart",
  templateUrl: "./raceday-lap-bar-chart.component.html",
  styleUrls: ["./raceday-lap-bar-chart.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayLapBarChartComponent
  implements OnInit, OnChanges, OnDestroy
{
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);
  selectedHeatIndex = input<number>(0);
  lapToken = input<number>(0);

  private dataService = inject(DataService, { optional: true });
  private cdr = inject(ChangeDetectorRef);
  private sub?: Subscription;

  graphData = signal<RaceGraphData | null>(null);
  activeTooltip = signal<LapBarTooltipState | null>(null);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get driverSource(): "hostDriver" | "lane" | "leader" {
    const s = this.widget()?.customSettings?.["driverSource"];
    if (s === "lane" || s === "leader") return s;
    return "hostDriver";
  }

  get heatSource(): "current" | "selected" {
    return this.widget()?.customSettings?.["heatSource"] === "current"
      ? "current"
      : "selected";
  }

  get graphScope(): "heat" | "race" {
    return this.widget()?.customSettings?.["graphScope"] === "heat"
      ? "heat"
      : "race";
  }

  get showAverageLine(): boolean {
    return this.widget()?.customSettings?.["showAverageLine"] !== false;
  }

  get showBestHighlight(): boolean {
    return this.widget()?.customSettings?.["showBestHighlight"] !== false;
  }

  get showTitle(): boolean {
    return this.widget()?.customSettings?.["showTitle"] !== false;
  }

  get activeSeries() {
    const live = this.graphData();
    const data =
      live && live.series && live.series.length > 0
        ? live
        : this.parent()?.isUIEditorMode?.()
          ? buildMockRaceGraphData(this.graphScope)
          : null;
    if (!data || !data.series || data.series.length === 0) return null;

    if (this.driverSource === "hostDriver") {
      const targetId =
        this.parent()?.activeDriverId || this.parent()?.selectedEloDriverKey;
      if (targetId) {
        const match = data.series.find(
          (s) => s.driver_id === targetId || s.id === targetId,
        );
        if (match) return match;
      }
      return data.series[0];
    }

    if (this.driverSource === "lane") {
      const targetLane =
        Number(this.widget()?.customSettings?.["targetIndex"] ?? 0) + 1;
      return data.series.find((s) => s.lane === targetLane) || null;
    }

    return data.series[0];
  }

  getSegmentColor(segIdx: number): string {
    return SEGMENT_COLORS[segIdx % SEGMENT_COLORS.length];
  }

  get maxTime(): number {
    const list = this.activeSeries?.lap_bars;
    if (!list || list.length === 0) return 0;
    return Math.max(
      0.1,
      ...list.map((b) => Math.max(b.lap_time, b.average_lap_time || 0)),
    );
  }

  get bars(): LapBarVisualItem[] {
    const series = this.activeSeries;
    if (!series || !series.lap_bars || series.lap_bars.length === 0) return [];
    const list = series.lap_bars;
    const maxVal = this.maxTime || 1;

    return list.map((b) => {
      const heightPercent = Math.max(
        8,
        Math.min(100, (b.lap_time / maxVal) * 100),
      );
      const color =
        this.showBestHighlight && b.is_best
          ? "#10b981"
          : series.color || "#38bdf8";
      return {
        point: b,
        heightPercent,
        color,
        segments: this.buildBarSegments(b.segments, b.lap_time),
      };
    });
  }

  private buildBarSegments(
    rawSegments: number[] | undefined,
    lapTime: number,
  ): LapBarSegmentItem[] {
    if (!Array.isArray(rawSegments) || rawSegments.length === 0) {
      return [];
    }
    const vals = rawSegments.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
    const sum = vals.reduce((acc, v) => acc + v, 0);
    const denom = sum > 0 ? sum : lapTime;
    if (denom <= 0) return [];

    return vals.map((val, idx) => ({
      index: idx,
      value: val,
      heightPercent: Math.max(2, (val / denom) * 100),
      color: this.getSegmentColor(idx),
    }));
  }

  get averageTimeValue(): number {
    const list = this.activeSeries?.lap_bars;
    if (!list || list.length === 0) return 0;
    return list[list.length - 1].average_lap_time || 0;
  }

  get averageLinePercent(): number | null {
    if (!this.showAverageLine) return null;
    const avg = this.averageTimeValue;
    const maxVal = this.maxTime;
    if (!avg || avg <= 0 || !maxVal || maxVal <= 0) return null;
    return Math.max(0, Math.min(100, (avg / maxVal) * 100));
  }

  showTooltip(event: MouseEvent, point: RaceLapBarPoint): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const container = el.closest(".lap-chart-box") as HTMLElement | null;
    const containerRect = container?.getBoundingClientRect();
    const scaleX =
      container && containerRect && containerRect.width > 0
        ? container.offsetWidth / containerRect.width
        : 1;
    const scaleY =
      container && containerRect && containerRect.height > 0
        ? container.offsetHeight / containerRect.height
        : 1;
    const left = containerRect
      ? (rect.left + rect.width / 2 - containerRect.left) * scaleX
      : 0;
    const top = containerRect ? (rect.top - containerRect.top) * scaleY : 0;

    this.activeTooltip.set({
      point,
      left,
      top,
      driverName: this.resolveLapDriverName(point.driver_id),
    });
  }

  hideTooltip(): void {
    this.activeTooltip.set(null);
  }

  private resolveLapDriverName(driverId?: string): string {
    if (!driverId) return "";
    const p = this.parent();
    const participants = Array.isArray(p?.participants) ? p.participants : [];
    const hasTeam = participants.some((part: any) => Boolean(part?.team));
    if (!hasTeam) return "";

    const cached = DriverConverter.get(driverId);
    if (cached) return cached.nickname || cached.name;
    const matchP = participants.find(
      (part: any) => part?.driver?.entity_id === driverId,
    );
    if (matchP?.driver) return matchP.driver.nickname || matchP.driver.name;
    for (const heat of p?.heats || []) {
      const hd = heat?.heatDrivers?.find(
        (d: any) =>
          d?.driver?.entity_id === driverId ||
          d?.actualDriver?.entity_id === driverId,
      );
      if (hd?.actualDriver?.entity_id === driverId) {
        return hd.actualDriver.nickname || hd.actualDriver.name;
      }
      if (hd?.driver?.entity_id === driverId) {
        return hd.driver.nickname || hd.driver.name;
      }
    }
    return "";
  }

  ngOnInit(): void {
    this.fetchData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const hasUpdate =
      (changes["selectedHeatIndex"] &&
        !changes["selectedHeatIndex"].firstChange) ||
      (changes["lapToken"] && !changes["lapToken"].firstChange) ||
      (changes["widget"] && !changes["widget"].firstChange);
    if (hasUpdate) {
      this.fetchData();
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  fetchData(): void {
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
      error: () => {},
    });
  }
}
