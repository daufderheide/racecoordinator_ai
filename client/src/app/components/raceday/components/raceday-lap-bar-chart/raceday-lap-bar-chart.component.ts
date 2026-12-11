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
import { DataService } from "@app/data.service";
import { RaceGraphData, RaceLapBarPoint } from "@app/models/race-graph.model";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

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

  readonly svgWidth = 640;
  readonly svgHeight = 240;
  readonly pad = { top: 18, right: 20, bottom: 28, left: 46 };
  readonly plotWidth = this.svgWidth - this.pad.left - this.pad.right;
  readonly plotHeight = this.svgHeight - this.pad.top - this.pad.bottom;

  graphData = signal<RaceGraphData | null>(null);
  hoveredBar = signal<RaceLapBarPoint | null>(null);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get driverSource(): "hostDriver" | "lane" | "leader" {
    const s = this.widget()?.customSettings?.["driverSource"];
    if (s === "lane" || s === "leader") return s;
    return "hostDriver";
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
    } else if (this.driverSource === "lane") {
      const targetLane =
        Number(this.widget()?.customSettings?.["targetIndex"] ?? 0) + 1;
      const match = data.series.find((s) => s.lane === targetLane);
      if (match) return match;
    }
    return data.series[0];
  }

  get bars(): {
    point: RaceLapBarPoint;
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
  }[] {
    const series = this.activeSeries;
    if (!series || !series.lap_bars || series.lap_bars.length === 0) return [];
    const list = series.lap_bars;
    const maxTime = Math.max(
      1,
      ...list.map((b) => Math.max(b.lap_time, b.average_lap_time || 0)),
    );
    const barSlot = this.plotWidth / list.length;
    const barW = Math.max(3, Math.min(36, barSlot * 0.72));

    return list.map((b, i) => {
      const ratio = b.lap_time / maxTime;
      const barH = Math.max(1, ratio * this.plotHeight);
      const x = this.pad.left + i * barSlot + (barSlot - barW) / 2;
      const y = this.pad.top + (this.plotHeight - barH);
      const color =
        this.showBestHighlight && b.is_best
          ? "#10b981"
          : series.color || "#38bdf8";
      return { point: b, x, y, width: barW, height: barH, color };
    });
  }

  get averageLineY(): number | null {
    if (!this.showAverageLine) return null;
    const list = this.activeSeries?.lap_bars;
    if (!list || list.length === 0) return null;
    const avg = list[list.length - 1].average_lap_time;
    if (!avg || avg <= 0) return null;
    const maxTime = Math.max(
      1,
      ...list.map((b) => Math.max(b.lap_time, b.average_lap_time || 0)),
    );
    return this.pad.top + (1 - avg / maxTime) * this.plotHeight;
  }

  get averageTimeValue(): number {
    const list = this.activeSeries?.lap_bars;
    if (!list || list.length === 0) return 0;
    return list[list.length - 1].average_lap_time || 0;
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
    const heatIdx =
      this.graphScope === "heat" ? this.selectedHeatIndex() : undefined;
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
