import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  input,
  ViewEncapsulation,
} from "@angular/core";
import { RacedayWidgetVisibilityHelper } from "@app/components/raceday/components/raceday-absolute-widget/raceday-widget-visibility.helper";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import { createMockEditorData } from "@app/components/raceday/utils/raceday-mock.utils";
import {
  GhostTrajectoryDialogComponent,
  TrajectoryReferenceOption,
} from "@app/components/shared/ghost-trajectory-dialog/ghost-trajectory-dialog.component";
import { TrajectoryReferenceHelper } from "@app/components/shared/ghost-trajectory-dialog/trajectory-reference.helper";
import {
  HeatDriverExpanderComponent,
  HeatExpanderData,
  HeatStandingsRow,
} from "@app/components/shared/heat-driver-expander/heat-driver-expander.component";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TechFlag, techFlagsOf } from "@app/utils/tech-flags.utils";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-heat-expanders",
  templateUrl: "./raceday-heat-expanders.component.html",
  styleUrls: ["./raceday-heat-expanders.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    TranslatePipe,
    HeatDriverExpanderComponent,
    GhostTrajectoryDialogComponent,
  ],
})
export class RacedayHeatExpandersComponent {
  private readonly cdr = inject(ChangeDetectorRef);

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  readonly expandedHeats = new Set<string>();
  private readonly initializedHeatKeys = new Set<string>();
  private cachedSignature = "";
  private cachedHeatData: HeatExpanderData[] = [];
  private cachedMockData: ReturnType<typeof createMockEditorData> | null = null;

  showTrajectoryModal = false;
  trajectoryDriverAName = "";
  trajectoryDriverALapTimes: number[] = [];
  trajectoryReferenceOptions: TrajectoryReferenceOption[] = [];
  trajectoryInitialReferenceId = "";
  trajectoryBenchmarkLapTime = 0;

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get isExpandWithContent(): boolean {
    return RacedayWidgetVisibilityHelper.isExpandWithContentRuntime(
      this.widget(),
      this.parent(),
    );
  }

  get activeRace(): Race | undefined {
    const p = this.parent();
    if (p?.race) return p.race;
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().race;
    }
    return undefined;
  }

  get participants(): RaceParticipant[] {
    const p = this.parent();
    if (Array.isArray(p?.participants) && p.participants.length > 0) {
      return p.participants;
    }
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().participants;
    }
    return p?.participants ?? [];
  }

  get activeHeat(): Heat | undefined {
    const p = this.parent();
    const heats: Heat[] = Array.isArray(p?.heats) ? p.heats : [];
    const idx =
      typeof p?.selectedHeatIndex === "number" ? p.selectedHeatIndex : -1;
    if (idx >= 0 && heats[idx]) {
      return heats[idx];
    }
    if (p?.heat) return p.heat;
    if (p?.currentHeat) return p.currentHeat;
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().heat;
    }
    return undefined;
  }

  get isTeam(): boolean {
    return this.participants.some((p) => !!p?.team);
  }

  get heatDataList(): HeatExpanderData[] {
    const heat = this.activeHeat;
    if (!heat?.heatDrivers?.length) {
      this.cachedSignature = "";
      this.cachedHeatData = [];
      return this.cachedHeatData;
    }
    const sig = this.computeSignature(heat);
    if (sig === this.cachedSignature) {
      return this.cachedHeatData;
    }
    this.cachedSignature = sig;
    this.cachedHeatData = this.buildHeatDataList(heat);
    this.ensureInitialExpansion(heat, this.cachedHeatData);
    return this.cachedHeatData;
  }

  isExpanded(driverId: string): boolean {
    return this.expandedHeats.has(driverId);
  }

  toggleHeat(driverId: string): void {
    if (this.expandedHeats.has(driverId)) {
      this.expandedHeats.delete(driverId);
    } else {
      this.expandedHeats.add(driverId);
    }
    this.cdr.markForCheck();
  }

  techFlagsOf(participant?: RaceParticipant): TechFlag[] {
    return techFlagsOf(this.participants, participant);
  }

  openHeatTrajectory(data: HeatExpanderData): void {
    const heat = data.heat;
    const heatDriver = data.heatDriver;
    this.trajectoryDriverAName = data.driverName || "Driver";
    this.trajectoryDriverALapTimes =
      heatDriver?.lapTimes || (heatDriver as any)?.laps || [];

    const liveIds = new Set<string>();
    TrajectoryReferenceHelper.addHeatDriverEntityIds(heatDriver, liveIds);

    this.trajectoryReferenceOptions =
      TrajectoryReferenceHelper.buildHeatReferenceOptions(
        heat,
        heatDriver,
        liveIds,
      );
    this.trajectoryInitialReferenceId =
      this.trajectoryReferenceOptions.length > 0
        ? this.trajectoryReferenceOptions[0].id
        : "";
    this.trajectoryBenchmarkLapTime = 0;
    this.showTrajectoryModal = true;
    this.cdr.markForCheck();
  }

  closeTrajectoryDialog(): void {
    this.showTrajectoryModal = false;
    this.cdr.markForCheck();
  }

  private ensureMockData(): ReturnType<typeof createMockEditorData> {
    if (!this.cachedMockData) {
      this.cachedMockData = createMockEditorData();
    }
    return this.cachedMockData;
  }

  private computeSignature(heat: Heat): string {
    const driverSigs = heat.heatDrivers.map((hd: any) => {
      const laps = hd.adjustedLapCount ?? hd.lapTimes?.length ?? 0;
      const detailsLen = hd.lapsWithDetails?.length ?? 0;
      return `${hd.objectId}:${hd.rank}:${laps}:${hd.totalTime}:${hd.bestLapTime}:${detailsLen}:${hd.penaltyLaps}:${hd.crashes}`;
    });
    const lanesCount = this.activeRace?.track?.lanes?.length ?? 0;
    const ranksSize =
      this.parent()?.raceConnectionService?.driverRankings?.size ?? 0;
    return [
      heat.objectId || "",
      heat.heatNumber ?? 0,
      (heat.standings || []).join(","),
      lanesCount,
      this.participants.length,
      ranksSize,
      ...driverSigs,
    ].join("|");
  }

  private buildHeatDataList(heat: Heat): HeatExpanderData[] {
    const validDrivers = heat.heatDrivers.filter(
      (hd) => !RacedayFormatUtils.isEmptyDriver(hd),
    );
    const items = validDrivers
      .map((hd) => this.buildHeatExpanderData(heat, hd))
      .filter((item): item is HeatExpanderData => item !== null);
    items.sort((a, b) => a.heatDriver.laneIndex - b.heatDriver.laneIndex);
    return items;
  }

  private buildHeatExpanderData(
    heat: Heat,
    heatDriver: DriverHeatData,
  ): HeatExpanderData | null {
    const rank = this.resolveRank(heat, heatDriver);
    const row: HeatStandingsRow = {
      rank,
      objectId: heatDriver.objectId,
      laps: heatDriver.adjustedLapCount,
      averageLapTime: heatDriver.averageLapTime,
      medianLapTime: heatDriver.medianLapTime,
      bestLapTime: heatDriver.bestLapTime,
      totalTime: heatDriver.totalTime,
      gap1st: heatDriver.gapLeader ?? 0,
      gapAhead: heatDriver.gapPosition ?? 0,
      reactionTime: heatDriver.reactionTime,
    };

    const lanes = this.activeRace?.track?.lanes || [];
    const lane = lanes[heatDriver.laneIndex];
    const foreground = lane?.foreground_color || "#ffffff";
    const background = lane?.background_color || "#333333";
    const laneName = `Lane ${heatDriver.laneIndex + 1}`;

    const details = heatDriver.lapsWithDetails || [];
    const maxLapTime =
      details.length > 0 ? Math.max(...details.map((l) => l.time)) : 0;

    return {
      heat,
      heatDriver,
      row,
      laneColor: { foreground, background, name: laneName },
      maxLapTime,
      driverName: this.resolveDriverName(heatDriver),
    };
  }

  private resolveRank(heat: Heat, heatDriver: DriverHeatData): number {
    if (heatDriver.rank) return heatDriver.rank;
    const rankings: Map<string, number> | undefined =
      this.parent()?.raceConnectionService?.driverRankings;
    if (rankings?.has(heatDriver.objectId)) {
      return rankings.get(heatDriver.objectId) || 0;
    }
    const participantId = heatDriver.participant?.objectId;
    if (participantId && rankings?.has(participantId)) {
      return rankings.get(participantId) || 0;
    }
    if (heat.standings?.length) {
      let idx = heat.standings.indexOf(heatDriver.objectId);
      if (idx === -1 && participantId) {
        idx = heat.standings.indexOf(participantId);
      }
      if (idx !== -1) return idx + 1;
    }
    return 0;
  }

  private resolveDriverName(heatDriver: DriverHeatData): string {
    const hdAny = heatDriver as any;
    const team = heatDriver.participant?.team;
    if (team?.name) return team.name;
    const actual = heatDriver.actualDriver;
    if (actual) return actual.nickname || actual.name || "";
    const driver = heatDriver.participant?.driver;
    if (driver) return driver.nickname || driver.name || "";
    return (
      hdAny.driver?.nickname ||
      hdAny.driver?.name ||
      hdAny.driver?.driver?.nickname ||
      hdAny.driver?.driver?.name ||
      ""
    );
  }

  private ensureInitialExpansion(heat: Heat, items: HeatExpanderData[]): void {
    const key = heat.objectId || `heat-${heat.heatNumber}`;
    if (this.initializedHeatKeys.has(key) || items.length === 0) {
      return;
    }
    this.initializedHeatKeys.add(key);
    this.expandedHeats.add(items[0].heatDriver.objectId);
  }
}
