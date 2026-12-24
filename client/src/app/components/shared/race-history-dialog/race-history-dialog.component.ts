import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  input,
  OnChanges,
  OnInit,
  output,
  SimpleChanges,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DisallowLapRecordsDialogComponent } from "@app/components/shared/disallow-lap-records-dialog/disallow-lap-records-dialog.component";
import { PreviewBadgeComponent } from "@app/components/shared/preview-badge/preview-badge.component";
import { RacePackageModalComponent } from "@app/components/shared/race-package-modal/race-package-modal.component";
import { DataService } from "@app/data.service";
import {
  RacePackagePreview,
  RacePackageResult,
} from "@app/models/race-package.model";
import { isAtLeast, Role } from "@app/models/role";
import { Season } from "@app/models/season";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AuthService } from "@app/services/auth.service";
import { LoggerService } from "@app/services/logger.service";
import { TranslationService } from "@app/services/translation.service";
import { saveFileAs } from "@app/utils/file-download.utils";

export interface GroupedRaceHistory {
  id: string;
  raceName: string;
  raceEntityId?: string;
  isDemo: boolean;
  earliestDate: number | null;
  latestDate: number | null;
  ineligibleLapCount: number;
  races: any[];
  trackName?: string;
}

@Component({
  standalone: true,
  selector: "app-race-history-dialog",
  templateUrl: "./race-history-dialog.component.html",
  styleUrls: ["./race-history-dialog.component.css"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    LocalDatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
    DisallowLapRecordsDialogComponent,
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    RacePackageModalComponent,
    PreviewBadgeComponent,
  ],
})
export class RaceHistoryDialogComponent implements OnInit, OnChanges {
  private dataService = inject(DataService);
  private authService = inject(AuthService);
  private translationService = inject(TranslationService);
  private logger = inject(LoggerService);
  protected router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);

  visible = input<boolean>(false);
  close = output<void>();

  canEdit: boolean = false;
  isAdmin: boolean = false;
  isLoading: boolean = false;
  isResetting: boolean = false;
  showResetConfirmation: boolean = false;
  showResetSuccess: boolean = false;
  resetRaceName: string = "";
  resetRaceEntityId: string = "";
  raceHistories: any[] = [];
  searchTerm: string = "";

  selectedRaceGroup: GroupedRaceHistory | null = null;
  selectedHistoryDetails: any | null = null;
  showDisallowDialog: boolean = false;
  isLoadingDetails: boolean = false;

  selectedRaceIdByGroup: Map<string, string> = new Map();
  showPackageModal: boolean = false;
  packagePreview: RacePackagePreview | null = null;
  availableSeasons: Season[] = [];
  isExportingPackage: boolean = false;
  isImportingPackage: boolean = false;
  showPackageAckModal: boolean = false;
  packageAckTitle: string = "";
  packageAckMessage: string = "";
  packageAckParams: any = {};

  ngOnInit(): void {
    this.authService.currentRole$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => {
        this.canEdit = isAtLeast(role, Role.DIRECTOR);
        this.isAdmin = role === Role.ADMIN;
        this.cdr.markForCheck();
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["visible"] && this.visible()) {
      this.loadHistories();
    }
  }

  loadHistories(): void {
    this.isLoading = true;
    this.raceHistories = [];
    this.cdr.markForCheck();

    this.dataService.getAllFinishedRaceHistory().subscribe({
      next: (histories) => {
        this.raceHistories = [...(histories || [])].sort((a, b) => {
          const timeA = this.getNumericRaceTimestamp(a) || 0;
          const timeB = this.getNumericRaceTimestamp(b) || 0;
          return timeB - timeA;
        });
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  hasRecordData(race: any): boolean {
    if (!race || !Array.isArray(race.heats) || race.heats.length === 0) {
      return false;
    }
    for (const heat of race.heats) {
      const drivers = heat?.drivers || heat?.heatDrivers || heat?.heat_drivers;
      if (!Array.isArray(drivers)) continue;
      for (const driver of drivers) {
        const laps =
          driver?.laps ||
          driver?.lapsWithDetails ||
          driver?._lapsWithDetails ||
          driver?._laps ||
          driver?.lapTimes ||
          driver?._lapTimes;
        if (!Array.isArray(laps)) continue;
        for (const lap of laps) {
          const num =
            typeof lap === "number"
              ? lap
              : parseFloat(lap?.time ?? lap?.lapTime ?? lap?.lap_time ?? 0);
          if (!isNaN(num) && num > 0) {
            return true;
          }
        }
      }
    }
    return false;
  }

  getRaceTimestamp(race: any): number | string | null {
    if (!race) return null;
    if (race.timestamp) return race.timestamp;
    if (race.statistics?.startMillis) return race.statistics.startMillis;
    if (race.statistics?.startTime) return race.statistics.startTime;
    if (race.created_at) return race.created_at;
    if (race.model?.created_at) return race.model.created_at;
    if (race.heats && race.heats.length > 0) {
      for (const h of race.heats) {
        if (h.statistics?.startMillis) return h.statistics.startMillis;
        if (h.statistics?.startTime) return h.statistics.startTime;
      }
    }
    return null;
  }

  getNumericRaceTimestamp(race: any): number | null {
    const val = this.getRaceTimestamp(race);
    if (val === null || val === undefined) return null;
    if (typeof val === "number") return val;
    const parsed = new Date(val).getTime();
    return isNaN(parsed) ? null : parsed;
  }

  get groupedHistories(): GroupedRaceHistory[] {
    const groupsMap = new Map<string, GroupedRaceHistory>();

    for (const h of this.raceHistories) {
      if (!this.hasRecordData(h)) {
        continue;
      }
      const isDemo = Boolean(h.is_demo);
      const raceName =
        (h.model?.name || h.name || "").trim() || "Completed Race";
      const raceEntityId = (
        h.original_entity_id ||
        h.model?.entity_id ||
        h.entity_id ||
        ""
      ).trim();
      const entityId = (raceEntityId || h.model?.id || h.id || raceName).trim();
      const groupKey = `${isDemo ? "demo" : "prod"}:::${entityId}`;

      let group = groupsMap.get(groupKey);
      if (!group) {
        group = {
          id: groupKey,
          raceName,
          raceEntityId: raceEntityId || undefined,
          isDemo,
          earliestDate: null,
          latestDate: null,
          ineligibleLapCount: 0,
          races: [],
          trackName: h.track?.name,
        };
        groupsMap.set(groupKey, group);
      } else if (!group.raceEntityId && raceEntityId) {
        group.raceEntityId = raceEntityId;
      }

      const ts = this.getNumericRaceTimestamp(h);
      const existingIndex =
        ts !== null
          ? group.races.findIndex((r) => {
              const rTs = this.getNumericRaceTimestamp(r);
              return rTs !== null && Math.abs(rTs - ts) < 1000;
            })
          : -1;

      if (existingIndex >= 0) {
        const existing = group.races[existingIndex];
        if (
          this.calculateRecordLapWeight(h) >
          this.calculateRecordLapWeight(existing)
        ) {
          group.races[existingIndex] = h;
        }
      } else {
        group.races.push(h);
      }

      if (ts !== null) {
        if (group.earliestDate === null || ts < group.earliestDate) {
          group.earliestDate = ts;
        }
        if (group.latestDate === null || ts > group.latestDate) {
          group.latestDate = ts;
        }
      }

      group.ineligibleLapCount += this.getIneligibleLapCount(h);
    }

    for (const group of groupsMap.values()) {
      group.races.sort((a, b) => {
        const timeA = this.getNumericRaceTimestamp(a) || 0;
        const timeB = this.getNumericRaceTimestamp(b) || 0;
        return timeB - timeA;
      });
    }

    // Real races first, demo races after them; each newest first.
    return Array.from(groupsMap.values()).sort((a, b) => {
      if (a.isDemo !== b.isDemo) return a.isDemo ? 1 : -1;
      const timeA = a.latestDate ?? 0;
      const timeB = b.latestDate ?? 0;
      return timeB - timeA;
    });
  }

  get filteredHistories(): GroupedRaceHistory[] {
    const groups = this.groupedHistories;
    if (!this.searchTerm || !this.searchTerm.trim()) {
      return groups;
    }
    const term = this.searchTerm.toLowerCase().trim();
    return groups.filter((g) => {
      const name = (g.raceName || "").toLowerCase();
      const track = (g.trackName || "").toLowerCase();
      return name.includes(term) || track.includes(term);
    });
  }

  private calculateRecordLapWeight(race: any): number {
    if (!race || !Array.isArray(race.heats)) return 0;
    let total = 0;
    for (const heat of race.heats) {
      const drivers = heat?.drivers || heat?.heatDrivers || heat?.heat_drivers;
      if (!Array.isArray(drivers)) continue;
      for (const d of drivers) {
        const userLaps = Number(d?.userLaps ?? d?.user_laps ?? 0);
        const adj = Number(d?.adjustedLapCount ?? d?.adjusted_lap_count ?? 0);
        const laps = Array.isArray(d?.laps) ? d.laps.length : 0;
        total += userLaps + adj + laps;
      }
    }
    return total;
  }

  getSelectedRaceId(group: GroupedRaceHistory): string {
    if (!group || !group.races || group.races.length === 0) return "";
    const selectedId = this.selectedRaceIdByGroup.get(group.id);
    if (
      selectedId &&
      group.races.some((r) => (r._id || r.id || r.entity_id) === selectedId)
    ) {
      return selectedId;
    }
    return (
      group.races[0]._id || group.races[0].id || group.races[0].entity_id || ""
    );
  }

  onSelectRaceForGroup(groupId: string, raceId: string): void {
    this.selectedRaceIdByGroup.set(groupId, raceId);
    this.cdr.markForCheck();
  }

  getSelectedRace(group: GroupedRaceHistory): any {
    if (!group || !group.races || group.races.length === 0) return null;
    const selectedId = this.getSelectedRaceId(group);
    return (
      group.races.find((r) => (r._id || r.id || r.entity_id) === selectedId) ||
      group.races[0]
    );
  }

  editRaceLaps(target: any): void {
    if (!target) return;

    if (Array.isArray(target.races)) {
      this.selectedRaceGroup = target;
      const selectedRun =
        this.getSelectedRace(target) || target.races[0] || null;
      this.selectedHistoryDetails = selectedRun;
      this.showDisallowDialog = true;
      this.cdr.markForCheck();
      return;
    }

    // Backwards-compatible single-item invocation (e.g. from unit tests)
    const id = target._id || target.id || target.entity_id;
    const isDemo = Boolean(target.is_demo);
    const raceName =
      (target.model?.name || target.name || "").trim() || "Completed Race";
    const ts = this.getNumericRaceTimestamp(target);
    const syntheticGroup: GroupedRaceHistory = {
      id: `${isDemo ? "demo" : "prod"}:::${id || raceName}`,
      raceName,
      isDemo,
      earliestDate: ts,
      latestDate: ts,
      ineligibleLapCount: this.getIneligibleLapCount(target),
      races: [target],
      trackName: target.track?.name,
    };

    if (id && typeof this.dataService?.getRaceHistoryById === "function") {
      this.isLoadingDetails = true;
      this.cdr.markForCheck();
      this.dataService.getRaceHistoryById(id, isDemo).subscribe({
        next: (fullRecord) => {
          this.isLoadingDetails = false;
          const resolved = fullRecord || target;
          resolved.is_demo = isDemo;
          syntheticGroup.races = [resolved];
          syntheticGroup.ineligibleLapCount =
            this.getIneligibleLapCount(resolved);
          this.selectedRaceGroup = syntheticGroup;
          this.selectedHistoryDetails = resolved;
          this.showDisallowDialog = true;
          this.cdr.markForCheck();
        },
        error: () => {
          this.isLoadingDetails = false;
          syntheticGroup.races = [target];
          this.selectedRaceGroup = syntheticGroup;
          this.selectedHistoryDetails = target;
          this.showDisallowDialog = true;
          this.cdr.markForCheck();
        },
      });
    } else {
      this.selectedRaceGroup = syntheticGroup;
      this.selectedHistoryDetails = target;
      this.showDisallowDialog = true;
      this.cdr.markForCheck();
    }
  }

  getIneligibleLapCount(race: any): number {
    if (!race) return 0;
    if (typeof race.ineligible_lap_count === "number") {
      return race.ineligible_lap_count;
    }
    if (typeof race.ineligibleLapCount === "number") {
      return race.ineligibleLapCount;
    }
    return this.calculateIneligibleLapsFromHeats(race);
  }

  calculateIneligibleLapsFromHeats(race: any): number {
    if (!race || !Array.isArray(race.heats)) return 0;
    let count = 0;
    for (const heat of race.heats) {
      const drivers = heat?.drivers || heat?.heatDrivers || heat?.heat_drivers;
      if (!Array.isArray(drivers)) continue;
      for (const driver of drivers) {
        const laps =
          driver?.laps ||
          driver?.lapsWithDetails ||
          driver?._lapsWithDetails ||
          driver?._laps;
        if (!Array.isArray(laps)) continue;
        for (const lap of laps) {
          if (typeof lap === "object" && lap !== null) {
            const countTowardsRecords =
              lap.countTowardsRecords ?? lap.count_towards_records ?? true;
            if (countTowardsRecords === false) {
              count++;
            }
          }
        }
      }
    }
    return count;
  }

  onRecordsUpdated(event: {
    raceId?: string;
    heatNumber: number;
    lane: number;
    lapIndex: number;
    countTowardsRecords: boolean;
  }): void {
    const raceId =
      event.raceId ||
      this.selectedHistoryDetails?._id ||
      this.selectedHistoryDetails?.id ||
      this.selectedHistoryDetails?.entity_id;

    const targetList = this.selectedRaceGroup
      ? this.selectedRaceGroup.races
      : this.raceHistories;

    const target = raceId
      ? targetList.find((h) => (h._id || h.id || h.entity_id) === raceId) ||
        this.raceHistories.find(
          (h) => (h._id || h.id || h.entity_id) === raceId,
        )
      : targetList[0];

    if (target) {
      const heat = (target.heats || []).find(
        (h: any) => (h.heatNumber ?? h.heat_number) === event.heatNumber,
      );
      if (heat) {
        const drivers =
          heat.drivers || heat.heatDrivers || heat.heat_drivers || [];
        const dhd = drivers.find((d: any, idx: number) => {
          const laneVal = d.lane ?? d.laneIndex ?? d.lane_index ?? idx;
          return laneVal === event.lane;
        });
        const laps = dhd?.laps || dhd?.lapsWithDetails || dhd?._lapsWithDetails;
        if (laps && laps[event.lapIndex]) {
          laps[event.lapIndex].countTowardsRecords = event.countTowardsRecords;
        }
      }
      const updatedCount = this.calculateIneligibleLapsFromHeats(target);
      target.ineligible_lap_count = updatedCount;
      target.ineligibleLapCount = updatedCount;

      if (this.selectedRaceGroup) {
        this.selectedRaceGroup.ineligibleLapCount =
          this.selectedRaceGroup.races.reduce(
            (sum, r) => sum + this.getIneligibleLapCount(r),
            0,
          );
      }
      this.cdr.markForCheck();
    }
  }

  closeDisallowDialog(): void {
    this.showDisallowDialog = false;
    this.selectedRaceGroup = null;
    this.selectedHistoryDetails = null;
    this.loadHistories();
    this.cdr.markForCheck();
  }

  openRace(group: GroupedRaceHistory): void {
    if (!group || !group.races || group.races.length === 0) return;
    const selectedRace = this.getSelectedRace(group);
    const id = selectedRace?._id || selectedRace?.id || selectedRace?.entity_id;
    if (!id) return;

    this.isLoadingDetails = true;
    this.cdr.markForCheck();
    this.dataService.loadRaceHistory(id, group.isDemo).subscribe({
      next: () => {
        this.isLoadingDetails = false;
        this.close.emit();
        this.router.navigate(["/raceday"]);
      },
      error: () => {
        this.isLoadingDetails = false;
        this.cdr.markForCheck();
      },
    });
  }

  getRaceEntityId(group: GroupedRaceHistory): string {
    if (!group) return "";
    if (group.raceEntityId) return group.raceEntityId;
    for (const r of group.races || []) {
      const eid =
        r.original_entity_id ||
        r.model?.entity_id ||
        r.entity_id ||
        r.model?.id ||
        r.id;
      if (eid && eid !== group.raceName) {
        return String(eid).trim();
      }
    }
    return "";
  }

  getResetTooltip(): string {
    if (!this.isAdmin) {
      return this.translationService.translate("RM_RESET_ADMIN_ONLY_TOOLTIP");
    }
    return this.translationService.translate("RM_BTN_RESET_RECORDS");
  }

  onResetRecords(group: GroupedRaceHistory): void {
    if (!this.isAdmin || !group) {
      return;
    }
    const raceId = this.getRaceEntityId(group);
    if (!raceId) {
      return;
    }
    this.resetRaceName = group.raceName || "";
    this.resetRaceEntityId = raceId;
    this.showResetConfirmation = true;
    this.cdr.markForCheck();
  }

  onCancelReset(): void {
    this.showResetConfirmation = false;
    this.resetRaceEntityId = "";
    this.cdr.markForCheck();
  }

  onConfirmReset(): void {
    this.showResetConfirmation = false;
    if (!this.resetRaceEntityId) {
      return;
    }
    const raceId = this.resetRaceEntityId;
    this.isResetting = true;
    this.cdr.markForCheck();

    this.dataService.resetRaceRecords(raceId).subscribe({
      next: () => {
        this.isResetting = false;
        this.showResetSuccess = true;
        this.loadHistories();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isResetting = false;
        this.logger.error("Failed to reset race records:", err);
        this.cdr.markForCheck();
      },
    });
  }

  onCloseResetSuccess(): void {
    this.showResetSuccess = false;
    this.resetRaceName = "";
    this.resetRaceEntityId = "";
    this.cdr.markForCheck();
  }

  async exportRacePackage(group: GroupedRaceHistory): Promise<void> {
    if (!group) return;
    const selectedRace = this.getSelectedRace(group);
    const raceId =
      selectedRace?._id || selectedRace?.id || selectedRace?.entity_id;
    if (!raceId) return;

    const sanitizedName = (group.raceName || "race")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "_");
    const filename = `${sanitizedName}.rcpack`;

    this.isExportingPackage = true;
    this.cdr.markForCheck();
    try {
      await saveFileAs({
        suggestedName: filename,
        data: async () => {
          return await firstValueFrom(
            this.dataService.exportRacePackageBlob(raceId),
          );
        },
        mimeType: "application/zip",
        description: "Race Coordinator Race Package",
        extension: ".rcpack",
      });
    } catch (err) {
      this.logger.error("Failed to export race package:", err);
    } finally {
      this.isExportingPackage = false;
      this.cdr.markForCheck();
    }
  }

  onPackageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.isImportingPackage = true;
    this.cdr.markForCheck();

    this.dataService.getSeasons().subscribe({
      next: (seasons) => (this.availableSeasons = seasons || []),
      error: () => (this.availableSeasons = []),
    });

    this.dataService.previewRacePackage(file).subscribe({
      next: (preview) => {
        this.isImportingPackage = false;
        this.packagePreview = preview;
        this.showPackageModal = true;
        input.value = "";
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isImportingPackage = false;
        input.value = "";
        this.logger.error("Failed to preview race package:", err);
        this.cdr.markForCheck();
      },
    });
  }

  closePackageModal(): void {
    this.showPackageModal = false;
    this.packagePreview = null;
    this.cdr.markForCheck();
  }

  onPackageCommitted(result: RacePackageResult): void {
    this.closePackageModal();
    this.loadHistories();

    if (result && result.success) {
      this.packageAckTitle = "RPM_IMPORT_SUCCESS_TITLE";
      if (result.action === "SKIPPED") {
        this.packageAckMessage = "RPM_IMPORT_SKIPPED_MSG";
        this.packageAckParams = {
          raceName: result.race_name || "Race",
          driverCount: result.driver_count || 0,
          createdCount: result.drivers_created || 0,
          linkedCount: result.drivers_linked || 0,
        };
      } else {
        let detailKey = "RPM_CONFIG_DETAIL_CREATED";
        if (result.race_config_action === "AUTO_RENAME") {
          detailKey = "RPM_CONFIG_DETAIL_RENAMED";
        } else if (result.race_config_action === "OVERWRITE") {
          detailKey = "RPM_CONFIG_DETAIL_OVERWRITTEN";
        } else if (result.race_config_action === "USE_EXISTING") {
          detailKey = "RPM_CONFIG_DETAIL_LINKED";
        } else if (result.race_config_action === "SKIPPED") {
          detailKey = "RPM_CONFIG_DETAIL_SKIPPED";
        }

        this.packageAckMessage = "RPM_IMPORT_SUCCESS_HISTORY_MSG";
        this.packageAckParams = {
          raceName: result.race_name || "Race",
          configName: result.race_config_name || result.race_name || "Race",
          configDetail: this.translationService.translate(detailKey),
          driverCount: result.driver_count || 0,
          createdCount: result.drivers_created || 0,
          linkedCount: result.drivers_linked || 0,
        };
      }
      this.showPackageAckModal = true;
      this.cdr.markForCheck();
    }
  }

  closePackageAckModal(): void {
    this.showPackageAckModal = false;
    this.cdr.markForCheck();
  }

  onDismiss(): void {
    this.close.emit();
  }
}
