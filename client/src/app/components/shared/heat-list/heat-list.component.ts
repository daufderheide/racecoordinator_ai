import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
} from "@angular/cdk/drag-drop";
import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import {
  computeRotationChecks,
  RotationChecks,
  rotationGroupColor,
} from "@app/components/asset-manager/custom-rotation-editor/rotation-checks.utils";
import { heatSitsOut } from "@app/components/asset-manager/custom-rotation-editor/rotation-grid.helper";
import { RotationHighlightManager } from "@app/components/asset-manager/custom-rotation-editor/rotation-highlight.helper";
import {
  AvailableGroup,
  AvailableStep,
  filterHeatsByGroupAndStep,
  getAvailableSteps,
  getHeatDividerInfo,
  HeatDividerInfo,
  HeatLike,
  loadShowGroupDividersPreference,
  loadShowStepDividersPreference,
  saveShowGroupDividersPreference,
  saveShowStepDividersPreference,
} from "@app/components/shared/heats-filter-bar/heats-filter.utils";
import { HeatsFilterBarComponent } from "@app/components/shared/heats-filter-bar/heats-filter-bar.component";
import { SitOutCollapseController } from "@app/components/shared/heats-filter-bar/sit-out-collapse.helper";
import { HeatsGridDividerComponent } from "@app/components/shared/heats-grid-divider/heats-grid-divider.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ICustomHeat } from "@app/proto/antigravity";
import { LoggerService } from "@app/services/logger.service";
import { TranslationService } from "@app/services/translation.service";

import {
  ComputeChecksRotation,
  normalizePreviewHeats,
} from "./heat-list-preview.helper";

export interface NormalizedPreviewHeat extends HeatLike {
  raw: any;
  heatNumber: number;
  group: number;
  step: number;
  isStepUpBoundary: boolean;
  lanes: any[];
  customHeat: ICustomHeat;
}

const RACE_EDITOR_SIT_OUTS_STATE_KEY = "rc_race_editor_sit_outs_state";

@Component({
  standalone: true,
  selector: "app-heat-list",
  templateUrl: "./heat-list.component.html",
  styleUrls: ["./heat-list.component.css"],
  imports: [
    CommonModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    HeatsFilterBarComponent,
    HeatsGridDividerComponent,
    TranslatePipe,
  ],
})
export class HeatListComponent {
  private readonly translationService = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly logger = inject(LoggerService);

  heats = input<any[]>([]);
  driverCount = input<number>(0);
  showHeader = input(true);
  columns = input(2);
  canDragLanes = input(false);
  showGroups = input(false);
  maxGroups = input<number>(1);
  groupNames = input<string[]>([]);
  stepUp = input<number>(0);
  /** "cards": a card per heat. "table": unified grid with filters, sit-outs, balance, and rest. */
  layout = input<"cards" | "table">("cards");
  laneSelected = output<number>();

  readonly selectedGroup = signal<number | null>(null);
  readonly selectedStep = signal<number | null>(null);
  readonly showGroupDividers = signal<boolean>(
    loadShowGroupDividersPreference(),
  );
  readonly showStepDividers = signal<boolean>(loadShowStepDividersPreference());

  readonly sitOutCollapse = new SitOutCollapseController({
    defaultCollapsed: true,
    storageKey: RACE_EDITOR_SIT_OUTS_STATE_KEY,
  });
  readonly highlight = new RotationHighlightManager(this.cdr);
  readonly groupColor = rotationGroupColor;

  readonly normalizedHeats = computed<NormalizedPreviewHeat[]>(() =>
    normalizePreviewHeats(this.heats()),
  );

  readonly effectiveDriverCount = computed<number>(() => {
    let maxD = this.driverCount() || 0;
    for (const h of this.normalizedHeats()) {
      for (const v of h.customHeat.driverIndices || []) {
        if (v > maxD) {
          maxD = v;
        }
      }
    }
    return maxD;
  });

  readonly tableLanes = computed<any[]>(() => this.heats()[0]?.lanes ?? []);

  readonly hasGroupFilter = computed<boolean>(
    () => this.showGroups() || this.normalizedHeats().some((h) => h.group > 0),
  );

  readonly hasStepFilter = computed<boolean>(
    () =>
      this.stepUp() > 0 ||
      this.normalizedHeats().some(
        (h) =>
          h.isStepUpBoundary ||
          h.step > 1 ||
          (h.customHeat.driverIndices || []).some((v) => v < 0),
      ),
  );

  readonly availableSteps = computed<AvailableStep[]>(() =>
    this.hasStepFilter()
      ? getAvailableSteps(this.normalizedHeats(), this.translationService)
      : [],
  );

  readonly filteredHeats = computed<NormalizedPreviewHeat[]>(() =>
    filterHeatsByGroupAndStep(
      this.normalizedHeats(),
      this.selectedGroup(),
      this.selectedStep(),
    ),
  );

  readonly checks = computed<RotationChecks>(() => {
    const rot: ComputeChecksRotation = {
      numDrivers: this.effectiveDriverCount(),
      heats: this.normalizedHeats().map((h) => h.customHeat),
    };
    return computeRotationChecks(rot, this.tableLanes().length);
  });

  constructor() {
    effect(() => {
      const h = this.heats();
      this.logger.debug(
        "HeatListComponent received new heats:",
        h?.length,
        "heats",
      );
      this.logger.debug("Heats data:", h);
    });

    effect(
      () => {
        if (!this.hasGroupFilter() && this.selectedGroup() !== null) {
          this.selectedGroup.set(null);
        }
        if (!this.hasStepFilter() && this.selectedStep() !== null) {
          this.selectedStep.set(null);
        } else if (this.selectedStep() !== null) {
          const validSteps = this.availableSteps().map((s) => s.step);
          if (!validSteps.includes(this.selectedStep()!)) {
            this.selectedStep.set(null);
          }
        }
        const maxD = this.effectiveDriverCount();
        for (const key of Array.from(
          this.highlight.highlightedDrivers.keys(),
        )) {
          if (key > maxD) {
            this.highlight.highlightedDrivers.delete(key);
          }
        }
      },
      { allowSignalWrites: true },
    );
  }

  availableGroups(): AvailableGroup[] {
    if (!this.hasGroupFilter()) {
      return [];
    }
    const heats = this.normalizedHeats();
    const maxGroupIdx = Math.max(
      0,
      this.showGroups() ? (this.maxGroups() || 1) - 1 : 0,
      ...heats.map((h) => h.group),
    );
    const groups: AvailableGroup[] = [];
    for (let i = 0; i <= maxGroupIdx; i++) {
      const customName = this.getCustomGroupName(i);
      const name =
        customName ||
        this.translationService.translate("RD_FILTER_GROUP_N", { n: i + 1 });
      const count = heats.filter((h) => h.group === i).length;
      groups.push({ index: i, name, count });
    }
    return groups;
  }

  getCustomGroupName(groupIdx: number): string {
    const names = this.groupNames();
    if (
      groupIdx !== undefined &&
      groupIdx !== null &&
      names &&
      names[groupIdx] &&
      names[groupIdx].trim() !== ""
    ) {
      return names[groupIdx].trim();
    }
    return "";
  }

  setGroupFilter(group: number | null): void {
    this.selectedGroup.set(group);
  }

  setStepFilter(step: number | null): void {
    this.selectedStep.set(step);
  }

  clearFilters(): void {
    this.selectedGroup.set(null);
    this.selectedStep.set(null);
  }

  toggleGroupDividers(show: boolean): void {
    this.showGroupDividers.set(show);
    saveShowGroupDividersPreference(show);
  }

  toggleStepDividers(show: boolean): void {
    this.showStepDividers.set(show);
    saveShowStepDividersPreference(show);
  }

  getHeatDivider(index: number): HeatDividerInfo | null {
    if (!this.showGroupDividers() && !this.showStepDividers()) {
      return null;
    }
    return getHeatDividerInfo(
      this.filteredHeats(),
      index,
      this.hasStepFilter(),
      this.hasGroupFilter(),
      this.translationService,
      (grpIdx) => (this.showGroups() ? this.getCustomGroupName(grpIdx) : ""),
      this.showStepDividers(),
      this.showGroupDividers(),
    );
  }

  getSitOutDrivers(heat: NormalizedPreviewHeat): number[] {
    return heatSitsOut(heat.customHeat, this.effectiveDriverCount());
  }

  private sitOutKeys(): string[] {
    const nDrivers = this.effectiveDriverCount();
    return this.filteredHeats()
      .filter((h) => heatSitsOut(h.customHeat, nDrivers).length > 0)
      .map((h) => String(h.heatNumber));
  }

  hasSitOuts(): boolean {
    return this.sitOutKeys().length > 0;
  }

  isHeatSitOutCollapsed(heat: NormalizedPreviewHeat): boolean {
    return this.sitOutCollapse.isCollapsed(String(heat.heatNumber));
  }

  toggleHeatSitOut(heat: NormalizedPreviewHeat): void {
    this.sitOutCollapse.toggleHeat(String(heat.heatNumber));
  }

  areAllSitOutsCollapsed(): boolean {
    return this.sitOutCollapse.areAllCollapsed(this.sitOutKeys());
  }

  toggleAllSitOuts(): void {
    this.sitOutCollapse.toggleAll(this.sitOutKeys());
  }

  getCellDriverValue(lane: any): number {
    if (lane?.isStepUp) {
      return -(lane.stepUpIndex && lane.stepUpIndex > 0 ? lane.stepUpIndex : 1);
    }
    return lane?.driverNumber && lane.driverNumber > 0 ? lane.driverNumber : 0;
  }

  onCellClick(
    heat: NormalizedPreviewHeat,
    lane: any,
    driverValue: number,
    event: MouseEvent,
  ): void {
    if (driverValue === 0) {
      this.onLaneClick(lane.laneNumber - 1, heat.raw);
      return;
    }
    this.highlight.toggleDriverHighlight(driverValue, event);
  }

  trackByHeatNumber(index: number, heat: any): number {
    return heat.heatNumber || index;
  }

  trackByLaneNumber(index: number, lane: any): number {
    return lane.laneNumber || index;
  }

  onDrop(event: CdkDragDrop<any[]>, _heat: any) {
    if (!this.canDragLanes()) return;
    const targetLaneIndex = event.currentIndex;
    this.laneSelected.emit(targetLaneIndex);
  }

  isLaneOccupied(lane: any): boolean {
    return (!!lane.driverNumber && lane.driverNumber > 0) || !!lane.isStepUp;
  }

  onLaneClick(laneIndex: number, targetHeat?: any) {
    const heats = this.heats();
    if (!this.canDragLanes() || !heats || heats.length === 0) return;

    const heat = targetHeat || heats[0];
    if (
      heat &&
      heat.lanes &&
      heat.lanes[laneIndex] &&
      !this.isLaneOccupied(heat.lanes[laneIndex])
    ) {
      this.laneSelected.emit(laneIndex);
    }
  }
}
