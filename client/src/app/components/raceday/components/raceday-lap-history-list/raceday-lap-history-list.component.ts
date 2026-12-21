import { CommonModule, DecimalPipe } from "@angular/common";
import { Component, computed, input, ViewEncapsulation } from "@angular/core";
import { RacedayWidgetVisibilityHelper } from "@app/components/raceday/components/raceday-absolute-widget/raceday-widget-visibility.helper";
import { TechFlagIconComponent } from "@app/components/shared/tech-flag-icon/tech-flag-icon.component";
import { DriverConverter } from "@app/converters/driver.converter";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData, LapDetail } from "@app/race/driver_heat_data";
import {
  isTechFlaggedLap,
  TechFlag,
  techFlagLine,
} from "@app/utils/tech-flags.utils";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_EDITOR_LAPS: LapDetail[] = [
  {
    time: 4.512,
    driverId: "mock-1",
    isDrift: false,
    segments: [1.512, 3.0],
  },
  {
    time: 4.215,
    driverId: "mock-1",
    isDrift: false,
    segments: [1.41, 2.805],
  },
  {
    time: 4.68,
    driverId: "mock-1",
    isDrift: true,
    segments: [1.58, 3.1],
  },
];

@Component({
  standalone: true,
  selector: "app-raceday-lap-history-list",
  templateUrl: "./raceday-lap-history-list.component.html",
  styleUrls: ["./raceday-lap-history-list.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, DecimalPipe, TranslatePipe, TechFlagIconComponent],
})
export class RacedayLapHistoryListComponent {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);
  selectedHeatIndex = input<number>(0);
  lapToken = input<number>(0);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get driverSource(): "hostDriver" | "lane" {
    return this.widget()?.customSettings?.["driverSource"] === "lane"
      ? "lane"
      : "hostDriver";
  }

  get heatSource(): "current" | "selected" {
    return this.widget()?.customSettings?.["heatSource"] === "current"
      ? "current"
      : "selected";
  }

  get targetIndex(): number {
    const raw = Number(this.widget()?.customSettings?.["targetIndex"] ?? 0);
    return Number.isFinite(raw) ? raw : 0;
  }

  get showTitle(): boolean {
    return this.widget()?.customSettings?.["showTitle"] !== false;
  }

  get titleText(): string {
    return this.widget()?.customSettings?.["title"] || "DR_LAP_TIMES_SEGMENTS";
  }

  get showSegments(): boolean {
    return this.widget()?.customSettings?.["showSegments"] !== false;
  }

  get showDriverName(): boolean {
    return this.widget()?.customSettings?.["showDriverName"] !== false;
  }

  get showBestBadge(): boolean {
    return this.widget()?.customSettings?.["showBestBadge"] !== false;
  }

  get showDriftBadge(): boolean {
    return this.widget()?.customSettings?.["showDriftBadge"] !== false;
  }

  get isExpandWithContent(): boolean {
    return RacedayWidgetVisibilityHelper.isExpandWithContentRuntime(
      this.widget(),
      this.parent(),
    );
  }

  get activeHeat(): any {
    const p = this.parent();
    if (!p) return undefined;
    const heats: any[] = p.heats || p.race?.heats || [];
    if (this.heatSource === "current") {
      return p.heat || heats[0];
    }
    const idx = this.selectedHeatIndex();
    return heats[idx] || p.heat || heats[0];
  }

  get activeHeatDriver(): DriverHeatData | undefined {
    const heat = this.activeHeat;
    const p = this.parent();
    const drivers: DriverHeatData[] =
      heat?.heatDrivers ||
      (this.heatSource === "current"
        ? p?.heatDrivers || p?.sortedHeatDrivers
        : []) ||
      [];
    if (drivers.length === 0) return undefined;

    if (this.driverSource === "lane") {
      const target = this.targetIndex;
      return (
        drivers.find((d) => d.laneIndex === target) ??
        (drivers[target]?.laneIndex == null ? drivers[target] : undefined)
      );
    }

    const activeId = p?.activeDriverId || p?.selectedEloDriverKey;
    if (!activeId) return drivers[0];
    return drivers.find(
      (d) =>
        d.objectId === activeId ||
        d.participant?.objectId === activeId ||
        d.driver?.entity_id === activeId,
    );
  }

  get laps(): LapDetail[] {
    // Subscribe to lapToken updates when parent signal/input changes
    this.lapToken();
    const hd = this.activeHeatDriver;
    if (!hd) {
      return this.parent()?.isUIEditorMode?.() ? MOCK_EDITOR_LAPS : [];
    }
    if (hd.lapsWithDetails && hd.lapsWithDetails.length > 0) {
      return hd.lapsWithDetails;
    }
    const rawTimes = hd.lapTimes || [];
    if (rawTimes.length > 0) {
      return rawTimes.map((t) => ({
        time: t,
        driverId: hd.driver?.entity_id || "",
        isDrift: false,
      }));
    }
    return this.parent()?.isUIEditorMode?.() ? MOCK_EDITOR_LAPS : [];
  }

  get bestLapTime(): number {
    const hd = this.activeHeatDriver as any;
    if (hd?.bestLapTime && hd.bestLapTime > 0) {
      return hd.bestLapTime;
    }
    const times = this.laps.map((l) => l.time).filter((t) => t > 0);
    return times.length > 0 ? Math.min(...times) : 0;
  }

  get isTeam(): boolean {
    return Boolean(this.activeHeatDriver?.participant?.team);
  }

  get techFlags(): TechFlag[] {
    const hd = this.activeHeatDriver;
    const p = this.parent();
    const pid = hd?.participant?.objectId || p?.activeDriverId;
    if (pid && typeof p?.getParticipantTechFlags === "function") {
      return p.getParticipantTechFlags(pid) || [];
    }
    return p?.activeTechFlags || [];
  }

  get techFlagLapLine() {
    const flag = this.techFlags?.find((f) => f.rule === "best_lap");
    return flag ? techFlagLine(flag) : null;
  }

  isTechFlaggedLap(lapTime: number): boolean {
    return isTechFlaggedLap(this.techFlags, lapTime);
  }

  getDriverName(driverId: string | undefined): string {
    if (!driverId) return "";
    const cached = DriverConverter.get(driverId);
    if (cached) return cached.nickname || cached.name;
    const hd = this.activeHeatDriver;
    if (hd?.actualDriver && hd.actualDriver.entity_id === driverId) {
      return hd.actualDriver.nickname || hd.actualDriver.name || "";
    }
    if (hd?.driver && hd.driver.entity_id === driverId) {
      return hd.driver.nickname || hd.driver.name || "";
    }
    const participants: any[] =
      this.parent()?.participants || this.parent()?.race?.participants || [];
    const p = participants.find(
      (curr) => curr?.driver && curr.driver.entity_id === driverId,
    );
    if (p?.driver) {
      return p.driver.nickname || p.driver.name || "";
    }
    return "";
  }
}
