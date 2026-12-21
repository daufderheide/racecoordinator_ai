/* eslint-disable no-restricted-syntax */
import { CommonModule, DecimalPipe } from "@angular/common";
import { Component, EventEmitter, inject, Input, Output } from "@angular/core";
import { TechFlagIconComponent } from "@app/components/shared/tech-flag-icon/tech-flag-icon.component";
import { DriverConverter } from "@app/converters/driver.converter";
import { RaceParticipant } from "@app/models/race_participant";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { carTooltip } from "@app/utils/car-results.utils";
import {
  isTechFlaggedLap,
  TechFlag,
  techFlagLine,
} from "@app/utils/tech-flags.utils";

export interface HeatStandingsRow {
  rank: number;
  objectId: string;
  laps: number;
  averageLapTime: number;
  medianLapTime: number;
  bestLapTime: number;
  totalTime: number;
  gap1st: number | null;
  gapAhead: number | null;
  reactionTime: number;
}

export interface HeatExpanderData {
  heat: Heat;
  heatDriver: DriverHeatData;
  row: HeatStandingsRow;
  laneColor: { foreground: string; background: string; name: string };
  maxLapTime: number;
  driverName?: string;
}

@Component({
  selector: "app-heat-driver-expander",
  standalone: true,
  imports: [TechFlagIconComponent, CommonModule, DecimalPipe, TranslatePipe],
  templateUrl: "./heat-driver-expander.component.html",
  styleUrls: ["./heat-driver-expander.component.css"],
})
export class HeatDriverExpanderComponent {
  @Input() heatData!: HeatExpanderData;
  @Input() isExpanded = false;
  @Input() isTeam = false;
  @Input() participants: RaceParticipant[] = [];
  @Input() allHeats: Heat[] = [];
  @Input() customStatsTitle?: string;
  @Input() isGroupRace = false;
  @Input() groupNames: string[] = [];
  /** This racer's tech-inspection flags for the race (#1262). */
  @Input() techFlags: TechFlag[] = [];
  /**
   * "card": the editor card look (icon box, "Heat N · Lane L", one-line summary, chevron),
   * used by the Driver Results window. "classic" keeps the lane-badge header.
   */
  @Input() variant: "classic" | "card" = "classic";

  private readonly translation = inject(TranslationService);

  /** Card title, such as "Heat 3 · Lane 2". */
  get cardTitle(): string {
    return this.translation.translate("DR_HEAT_CARD_TITLE", {
      heat: this.heatData?.heat?.heatNumber ?? "",
      lane: this.heatData?.laneColor?.name ?? "",
    });
  }

  /** Card summary, such as "53 laps · best 5.980 · 2nd". */
  get cardSummary(): string {
    const row = this.heatData?.row;
    if (!row) return "";
    const parts: string[] = [];
    if (row.laps > 0) {
      const laps = Math.round(row.laps * 100) / 100;
      parts.push(
        this.translation.translate(
          laps === 1 ? "DR_HEAT_CARD_LAP_ONE" : "DR_HEAT_CARD_LAPS",
          { count: laps },
        ),
      );
    }
    if (row.bestLapTime > 0 && isFinite(row.bestLapTime)) {
      parts.push(
        this.translation.translate("DR_HEAT_CARD_BEST", {
          time: row.bestLapTime.toFixed(3),
        }),
      );
    }
    if (row.rank > 0) parts.push(this.ordinal(row.rank));
    return parts.join(" · ");
  }

  /** "2nd", "2e", "2." … from the language's ordinal rules. */
  private ordinal(rank: number): string {
    const lang = this.translation.getCurrentLanguageValue?.() || "en";
    let category = "other";
    try {
      category = new Intl.PluralRules(lang, { type: "ordinal" }).select(rank);
    } catch {
      category = "other";
    }
    return this.translation.translate(
      `DR_HEAT_CARD_PLACE_${category.toUpperCase()}`,
      { rank },
    );
  }

  /** True for the lap the best-lap rule flagged (#1262). */
  protected isTechFlaggedLap(lapTime: number): boolean {
    return isTechFlaggedLap(this.techFlags, lapTime);
  }

  /** True when the flagged lap was set in this heat. */
  protected get hasTechFlaggedLap(): boolean {
    return (this.heatData?.heatDriver?.lapsWithDetails ?? []).some((lap) =>
      this.isTechFlaggedLap(lap.time),
    );
  }

  /** The tooltip line of the best-lap flag: a translation key and its values. */
  protected get techFlagLapLine() {
    const flag = this.techFlags?.find((f) => f.rule === "best_lap");
    return flag ? techFlagLine(flag) : null;
  }

  /** Tooltip for the heat's car: name, class, scale and setup (#1210). */
  protected readonly carTooltip = carTooltip;

  protected formatGap(gap: number | null | undefined): string {
    if (gap === null || gap === undefined || isNaN(gap)) return "--.---";
    if (gap === 0) return "0.000";
    const sign = gap > 0 ? "+" : "";
    return `${sign}${gap.toFixed(3)}`;
  }

  get customGroupName(): string {
    const groupIdx = this.heatData?.heat?.group;
    if (
      groupIdx !== undefined &&
      this.groupNames &&
      this.groupNames[groupIdx] &&
      this.groupNames[groupIdx].trim() !== ""
    ) {
      return this.groupNames[groupIdx].trim();
    }
    return "";
  }

  @Output() toggle = new EventEmitter<void>();
  @Output() openTrajectory = new EventEmitter<HeatExpanderData>();

  onOpenTrajectory(event: Event) {
    event.stopPropagation();
    this.openTrajectory.emit(this.heatData);
  }

  activeTooltip: {
    lap: any;
    lapIdx: number;
    left: number;
    top: number;
    heatId: string;
  } | null = null;

  get dh(): HeatExpanderData {
    return this.heatData;
  }

  onToggle() {
    this.toggle.emit();
  }

  showTooltip(event: MouseEvent, lap: any, lapIdx: number, heatId: string) {
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();

    let containerLeft = 0;
    let containerTop = 0;

    // The tooltip is positioned inside .lap-chart-box, which has position: relative.
    // So its left and top CSS properties must be relative to .lap-chart-box.
    const container = el.closest(".lap-chart-box");
    if (container) {
      const containerRect = container.getBoundingClientRect();
      containerLeft = containerRect.left;
      containerTop = containerRect.top;
    }

    this.activeTooltip = {
      lap,
      lapIdx,
      left: rect.left + rect.width / 2 - containerLeft,
      top: rect.top - containerTop,
      heatId,
    };
  }

  hideTooltip() {
    this.activeTooltip = null;
  }

  getLapBarHeight(time: number, maxLapTime: number): number {
    if (!maxLapTime || time <= 0) return 0;
    const minHeight = 10;

    if (time >= maxLapTime) return 100;

    return (
      minHeight +
      Math.min((time / maxLapTime) * (100 - minHeight), 100 - minHeight)
    );
  }

  getSegmentColor(segIdx: number): string {
    const colors = [
      "#00e5ff", // Cyan
      "#d500f9", // Magenta
      "#ff9100", // Amber
      "#00e676", // Green
      "#ff3d00", // Deep Orange
      "#ffd600", // Yellow
      "#2979ff", // Light Blue
    ];
    return colors[segIdx % colors.length];
  }

  getDriverName(driverId: string): string {
    if (!driverId) return "";
    const cached = DriverConverter.get(driverId);
    if (cached) return cached.nickname || cached.name;
    const p = this.participants.find(
      (curr) => curr.driver && curr.driver.entity_id === driverId,
    );
    if (p && p.driver) return p.driver.nickname || p.driver.name;
    for (const heat of this.allHeats) {
      if (heat.heatDrivers) {
        const hd = heat.heatDrivers.find(
          (d) =>
            (d.driver && d.driver.entity_id === driverId) ||
            (d.actualDriver && d.actualDriver.entity_id === driverId),
        );
        if (hd) {
          if (hd.actualDriver && hd.actualDriver.entity_id === driverId) {
            return hd.actualDriver.nickname || hd.actualDriver.name;
          }
          if (hd.driver && hd.driver.entity_id === driverId) {
            return hd.driver.nickname || hd.driver.name;
          }
        }
      }
    }
    return driverId;
  }

  get validLaps(): number[] {
    return this.heatData?.heatDriver?.validLaps ?? [];
  }

  get standardDeviation(): number | null {
    return this.heatData?.heatDriver?.standardDeviation ?? null;
  }

  get consistencyScore(): number | null {
    return this.heatData?.heatDriver?.consistencyScore ?? null;
  }

  get averageTop5(): number | null {
    return this.heatData?.heatDriver?.averageTop5 ?? null;
  }

  get averageTop10(): number | null {
    return this.heatData?.heatDriver?.averageTop10 ?? null;
  }

  get averageTop15(): number | null {
    return this.heatData?.heatDriver?.averageTop15 ?? null;
  }

  get top2Consecutive(): number | null {
    return this.heatData?.heatDriver?.top2Consecutive ?? null;
  }

  get top3Consecutive(): number | null {
    return this.heatData?.heatDriver?.top3Consecutive ?? null;
  }
}
