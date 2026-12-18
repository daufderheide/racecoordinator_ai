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
import { DriverResultsLookupHelper } from "@app/components/raceday/utils/driver-results-lookup.helper";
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
import { TranslationService } from "@app/services/translation.service";
import { TechFlag, techFlagsOf } from "@app/utils/tech-flags.utils";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-driver-heat-participations",
  templateUrl: "./raceday-driver-heat-participations.component.html",
  styleUrls: ["./raceday-driver-heat-participations.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    TranslatePipe,
    HeatDriverExpanderComponent,
    GhostTrajectoryDialogComponent,
  ],
})
export class RacedayDriverHeatParticipationsComponent {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  readonly expandedHeats = new Set<string>();
  private readonly collapsedHeatsByUser = new Set<string>();
  private initialExpandedDriverKey = "";
  private cachedSignature = "";
  private cachedDriverHeats: HeatExpanderData[] = [];
  private cachedMockData: ReturnType<
    typeof DriverResultsLookupHelper.getEditorMockData
  > | null = null;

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

  private ensureMockData() {
    if (!this.cachedMockData) {
      this.cachedMockData = DriverResultsLookupHelper.getEditorMockData();
    }
    return this.cachedMockData;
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

  get allHeats(): Heat[] {
    const p = this.parent();
    const list: Heat[] = Array.isArray(p?.heats) ? p.heats : [];
    const currentHeat: Heat | undefined = p?.currentHeat;
    const heatMap = new Map<string, Heat>();
    list.forEach((h) => {
      if (h?.objectId) heatMap.set(h.objectId, h);
    });
    if (currentHeat?.objectId) {
      heatMap.set(currentHeat.objectId, currentHeat);
    }
    if (heatMap.size > 0) {
      return Array.from(heatMap.values());
    }
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().heats.slice(0, 4);
    }
    return [];
  }

  get activeDriverId(): string {
    const p = this.parent();
    const id = DriverResultsLookupHelper.resolveDriverId(p);
    if (id) return id;
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().participants[0]?.driver?.entity_id || "";
    }
    return "";
  }

  get isTeam(): boolean {
    const id = this.activeDriverId;
    const participant = DriverResultsLookupHelper.resolveParticipant(
      this.participants,
      id,
    );
    if (participant?.team) return true;
    return this.driverHeats.some((dh) => !!dh.heatDriver?.participant?.team);
  }

  get techFlags(): TechFlag[] {
    const participant = DriverResultsLookupHelper.resolveParticipant(
      this.participants,
      this.activeDriverId,
    );
    return techFlagsOf(this.participants, participant);
  }

  get driverHeats(): HeatExpanderData[] {
    const heats = this.allHeats;
    const driverId = this.activeDriverId;
    if (!driverId || heats.length === 0) {
      this.cachedSignature = "";
      this.cachedDriverHeats = [];
      return this.cachedDriverHeats;
    }
    const sig = this.computeSignature(heats, driverId);
    if (sig === this.cachedSignature) {
      return this.cachedDriverHeats;
    }
    this.cachedSignature = sig;
    this.cachedDriverHeats = this.buildDriverHeats(heats, driverId);
    this.syncDefaultExpansion(driverId, this.cachedDriverHeats);
    return this.cachedDriverHeats;
  }

  isExpanded(heatId: string): boolean {
    return this.expandedHeats.has(heatId);
  }

  toggleHeat(heatId: string): void {
    if (this.expandedHeats.has(heatId)) {
      this.expandedHeats.delete(heatId);
      this.collapsedHeatsByUser.add(heatId);
    } else {
      this.expandedHeats.add(heatId);
      this.collapsedHeatsByUser.delete(heatId);
    }
    this.cdr.markForCheck();
  }

  openHeatTrajectory(data: HeatExpanderData): void {
    const driver = DriverResultsLookupHelper.resolveDriverModel(
      this.participants,
      this.allHeats,
      this.activeDriverId,
    );
    this.trajectoryDriverAName = driver?.nickname || driver?.name || "Driver";
    this.trajectoryDriverALapTimes =
      data.heatDriver?.lapTimes || (data.heatDriver as any)?.laps || [];

    const liveIds = DriverResultsLookupHelper.resolveLiveEntityIds(
      this.activeDriverId,
      driver,
      this.participants,
      this.allHeats,
    );
    TrajectoryReferenceHelper.addHeatDriverEntityIds(data.heatDriver, liveIds);

    this.trajectoryReferenceOptions =
      TrajectoryReferenceHelper.buildHeatReferenceOptions(
        data.heat,
        data.heatDriver,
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

  private computeSignature(heats: Heat[], driverId: string): string {
    const heatSigs = heats.map((h) => {
      const ds = (h.heatDrivers || []).map(
        (hd: any) =>
          `${hd.objectId}:${hd.rank}:${hd.adjustedLapCount ?? 0}:${hd.totalTime ?? 0}:${hd.lapsWithDetails?.length ?? 0}`,
      );
      return `${h.objectId}#${h.heatNumber}#${h.started ? 1 : 0}#${ds.join(",")}`;
    });
    const rankingsSize =
      this.parent()?.raceConnectionService?.driverRankings?.size ?? 0;
    const lanesCount = this.activeRace?.track?.lanes?.length ?? 0;
    return [driverId, rankingsSize, lanesCount, ...heatSigs].join("|");
  }

  private buildDriverHeats(
    heats: Heat[],
    driverId: string,
  ): HeatExpanderData[] {
    const isFastestLap = DriverResultsLookupHelper.isFastestLapRace(
      this.activeRace,
    );
    const matched: HeatExpanderData[] = [];
    for (const heat of heats) {
      const heatDriver = this.findDriverInHeat(heat, driverId);
      if (!heatDriver) continue;
      const rank = this.resolveHeatRank(heat, heatDriver);
      const { gap1st, gapAhead } = this.resolveHeatGaps(
        heat,
        heatDriver,
        rank,
        isFastestLap,
      );
      const row: HeatStandingsRow = {
        rank,
        objectId: heatDriver.objectId,
        laps: heatDriver.adjustedLapCount,
        averageLapTime: heatDriver.averageLapTime,
        medianLapTime: heatDriver.medianLapTime,
        bestLapTime: heatDriver.bestLapTime,
        totalTime: heatDriver.totalTime,
        gap1st,
        gapAhead,
        reactionTime: heatDriver.reactionTime,
      };
      const lanes = this.activeRace?.track?.lanes || [];
      const lane = lanes[heatDriver.laneIndex];
      const laneName = this.translationService
        ? this.translationService.translate("DR_LABEL_LANE", {
            lane: heatDriver.laneIndex + 1,
          })
        : `Lane ${heatDriver.laneIndex + 1}`;
      const details = heatDriver.lapsWithDetails || [];
      const maxLapTime =
        details.length > 0 ? Math.max(...details.map((l) => l.time)) : 0;

      matched.push({
        heat,
        heatDriver,
        row,
        laneColor: {
          foreground: lane?.foreground_color || "#ffffff",
          background: lane?.background_color || "#333333",
          name: laneName,
        },
        maxLapTime,
      });
    }
    matched.sort((a, b) => a.heat.heatNumber - b.heat.heatNumber);
    return matched;
  }

  private findDriverInHeat(
    heat: Heat,
    driverId: string,
  ): DriverHeatData | undefined {
    return (heat.heatDrivers || []).find(
      (hd) =>
        hd.participant?.driver?.entity_id === driverId ||
        hd.participant?.team?.entity_id === driverId ||
        hd.actualDriver?.entity_id === driverId ||
        hd.participant?.objectId === driverId,
    );
  }

  private resolveHeatRank(heat: Heat, heatDriver: DriverHeatData): number {
    if (heatDriver.rank) return heatDriver.rank;
    const rankings: Map<string, number> | undefined =
      this.parent()?.raceConnectionService?.driverRankings;
    if (rankings?.has(heatDriver.objectId)) {
      return rankings.get(heatDriver.objectId) || 0;
    }
    if (heat.standings?.length) {
      const idx = heat.standings.indexOf(heatDriver.objectId);
      if (idx !== -1) return idx + 1;
    }
    return 0;
  }

  private resolveHeatGaps(
    heat: Heat,
    heatDriver: DriverHeatData,
    rank: number,
    isFastestLap: boolean,
  ): { gap1st: number | null; gapAhead: number | null } {
    if (rank === 1) return { gap1st: null, gapAhead: null };
    let gap1st: number | null =
      heatDriver.gapLeader === undefined ||
      heatDriver.gapLeader === null ||
      isNaN(heatDriver.gapLeader)
        ? null
        : heatDriver.gapLeader;
    let gapAhead: number | null =
      heatDriver.gapPosition === undefined ||
      heatDriver.gapPosition === null ||
      isNaN(heatDriver.gapPosition)
        ? null
        : heatDriver.gapPosition;

    if (isFastestLap) {
      const leaderHd = heat.heatDrivers?.find(
        (d) =>
          d.rank === 1 || (heat.standings && heat.standings[0] === d.objectId),
      );
      if (
        heatDriver.bestLapTime <= 0 ||
        (leaderHd && leaderHd.bestLapTime <= 0)
      ) {
        gap1st = null;
      }
      const aheadHd = heat.heatDrivers?.find(
        (d) =>
          d.rank === rank - 1 ||
          (heat.standings && heat.standings[rank - 2] === d.objectId),
      );
      if (
        heatDriver.bestLapTime <= 0 ||
        (aheadHd && aheadHd.bestLapTime <= 0)
      ) {
        gapAhead = null;
      }
    }
    return { gap1st, gapAhead };
  }

  private syncDefaultExpansion(
    driverId: string,
    items: HeatExpanderData[],
  ): void {
    const currentHeat = this.parent()?.currentHeat;
    if (
      currentHeat?.started &&
      currentHeat.objectId &&
      !this.collapsedHeatsByUser.has(currentHeat.objectId)
    ) {
      this.expandedHeats.add(currentHeat.objectId);
    }
    if (this.initialExpandedDriverKey !== driverId && items.length > 0) {
      this.initialExpandedDriverKey = driverId;
      this.expandedHeats.add(items[0].heat.objectId);
    }
  }
}
