import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  signal,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { of } from "rxjs";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import {
  getPartHorizontalOffset,
  getPartVerticalOffset,
  normalizeVerticalAlign,
  PartTextStyleDirective,
} from "@app/directives/part-text-style.directive";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import { Heat } from "@app/race/heat";
import { RaceFlagService } from "@app/services/race-flag.service";
import { RaceTimeService } from "@app/services/race-time.service";
import { emptyLaneLabel, emptyValue } from "@app/utils/empty-value.utils";

import {
  calculateCardDimensions,
  calculateOptimalNonSummaryFontSize,
  calculateOptimalSummaryHeaderFontSize,
  calculateOptimalSummaryRowFontSize,
} from "./raceday-heat-list-scaler";
import { RacedayHeatTableComponent } from "./raceday-heat-table.component";

export interface ProcessedHeatLane {
  laneNumber: number;
  driverNickname: string;
  isTeam: boolean;
  teamName: string;
  backgroundColor: string;
  foregroundColor: string;
  isOccupied: boolean;
  rank: number;
  formattedRank: string;
  lapCount: number;
  formattedLaps: string;
  bestLapTime: number;
  formattedBestLap: string;
  gapLeader: number;
  formattedGap: string;
  averageLapTime: number;
  formattedAvgLap: string;
  medianLapTime: number;
  formattedMedianLap: string;
}

export interface ProcessedHeat {
  objectId?: string;
  heatNumber: number;
  group: number;
  groupName: string;
  hasGroup: boolean;
  isActive: boolean;
  isCurrent: boolean;
  isCompleted: boolean;
  showSummary: boolean;
  useLaneColors: boolean;
  lanes: ProcessedHeatLane[];
}

@Component({
  standalone: true,
  selector: "app-raceday-heat-list",
  templateUrl: "./raceday-heat-list.component.html",
  styleUrls: ["./raceday-heat-list.component.css"],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PartTextStyleDirective,
    CommonModule,
    TranslatePipe,
    RacedayHeatTableComponent,
  ],
})
export class RacedayHeatListComponent implements AfterViewInit, OnDestroy {
  widget = input<AbsoluteWidgetNode | null>(null);
  track = input<Track | undefined>(undefined);
  race = input<any>(undefined);
  currentHeat = input<Heat | undefined>(undefined);
  raceState = input<RaceState>();
  heats = input<any[]>([]);
  parent = input<any>(undefined);
  currentFlagUrl = input<string>("");
  formattedTime = input<string>("");

  private raceFlagService = inject(RaceFlagService, { optional: true });
  private raceTimeService = inject(RaceTimeService, { optional: true });

  private serviceFlagUrl = toSignal(
    this.raceFlagService?.currentFlagUrl$ ?? of(""),
    {
      initialValue:
        typeof this.raceFlagService?.getCurrentFlagUrl === "function"
          ? this.raceFlagService.getCurrentFlagUrl()
          : "",
    },
  );

  private serviceFormattedTime = toSignal(
    this.raceTimeService?.formattedTime$ ?? of(""),
    { initialValue: this.raceTimeService?.formattedTime ?? "" },
  );

  displayFlagUrl = computed(() => {
    return this.currentFlagUrl() || this.serviceFlagUrl() || "";
  });

  displayFormattedTime = computed(() => {
    return this.formattedTime() || this.serviceFormattedTime() || "";
  });

  showCurrentHeatFlag = computed(() => {
    return this.widget()?.customSettings?.["showCurrentHeatFlag"] !== false;
  });

  showCurrentHeatTime = computed(() => {
    return this.widget()?.customSettings?.["showCurrentHeatTime"] !== false;
  });

  scrollContainer = viewChild<ElementRef<HTMLElement>>("scrollContainer");

  containerDimensions = signal<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  private resizeObserver?: ResizeObserver;

  showHeader = computed(() => {
    return this.widget()?.customSettings?.["showHeader"] !== false;
  });

  autoScrollToCurrent = computed(() => {
    return this.widget()?.customSettings?.["autoScrollToCurrent"] !== false;
  });

  highlightCurrentHeat = computed(() => {
    return this.widget()?.customSettings?.["highlightCurrentHeat"] !== false;
  });

  tableLayout = computed(
    () => this.widget()?.customSettings?.["heatListLayout"] === "table",
  );

  scaleToWindow = computed(
    () =>
      !this.tableLayout() &&
      this.widget()?.customSettings?.["scaleToWindow"] === true,
  );

  heatColumnsSetting = computed(() => {
    return this.widget()?.customSettings?.["heatColumns"] || "auto";
  });

  laneColumnsSetting = computed(() => {
    return this.widget()?.customSettings?.["laneColumns"] || "auto";
  });

  trackLaneCount = computed(() => {
    return this.track()?.lanes?.length || 4;
  });

  activeHeatDisplay = computed(() => {
    const custom = this.widget()?.customSettings;
    if (custom?.["activeHeatDisplay"]) {
      return custom["activeHeatDisplay"];
    }
    if (custom?.["showActiveSummary"] !== false) {
      return custom?.["summaryUseLaneColors"] !== false
        ? "summary_lane_colors"
        : "summary";
    }
    return "lane_colors";
  });

  completedHeatsDisplay = computed(() => {
    const custom = this.widget()?.customSettings;
    if (custom?.["completedHeatsDisplay"]) {
      return custom["completedHeatsDisplay"];
    }
    if (custom?.["showCompletedSummary"] !== false) {
      return custom?.["summaryUseLaneColors"] !== false
        ? "summary_lane_colors"
        : "summary";
    }
    return "lane_colors";
  });

  futureHeatsDisplay = computed(() => {
    const custom = this.widget()?.customSettings;
    if (custom?.["futureHeatsDisplay"]) {
      return custom["futureHeatsDisplay"];
    }
    if (custom?.["showFutureSummary"] === true) {
      return custom?.["summaryUseLaneColors"] !== false
        ? "summary_lane_colors"
        : "summary";
    }
    return "lane_colors";
  });

  showCompletedSummary = computed(() => {
    const mode = this.completedHeatsDisplay();
    return mode === "summary" || mode === "summary_lane_colors";
  });

  showActiveSummary = computed(() => {
    const mode = this.activeHeatDisplay();
    return mode === "summary" || mode === "summary_lane_colors";
  });

  showFutureSummary = computed(() => {
    const mode = this.futureHeatsDisplay();
    return mode === "summary" || mode === "summary_lane_colors";
  });

  summaryShowPosition = computed(() => {
    return this.widget()?.customSettings?.["summaryShowPosition"] !== false;
  });

  summaryShowDriver = computed(() => {
    return this.widget()?.customSettings?.["summaryShowDriver"] !== false;
  });

  summaryShowLaps = computed(() => {
    return this.widget()?.customSettings?.["summaryShowLaps"] !== false;
  });

  summaryShowBestLap = computed(() => {
    return this.widget()?.customSettings?.["summaryShowBestLap"] !== false;
  });

  summaryShowGap = computed(() => {
    return this.widget()?.customSettings?.["summaryShowGap"] === true;
  });

  summaryShowAverageLap = computed(() => {
    return this.widget()?.customSettings?.["summaryShowAverageLap"] === true;
  });

  summaryShowMedianLap = computed(() => {
    return this.widget()?.customSettings?.["summaryShowMedianLap"] === true;
  });

  summaryLapDecimalPlaces = computed(() => {
    return this.widget()?.customSettings?.["summaryLapDecimalPlaces"] ?? "auto";
  });

  summaryTimeDecimalPlaces = computed(() => {
    const p = this.widget()?.customSettings?.["summaryTimeDecimalPlaces"];
    return p !== undefined && p !== null && !isNaN(Number(p)) ? Number(p) : 3;
  });

  summaryUseLaneColors = computed(() => {
    return this.widget()?.customSettings?.["summaryUseLaneColors"] !== false;
  });

  isGroupEnabled = computed(() => {
    const raceObj = this.race() ?? this.parent()?.race;
    const groupOptions = raceObj?.group_options ?? raceObj?.groupOptions;
    return !!groupOptions?.enabled;
  });

  processedHeats = computed<ProcessedHeat[]>(() => {
    const rawHeats = this.heats() || [];
    const cur = this.currentHeat();
    const curHeatNum = cur?.heatNumber ?? -1;
    const trackObj = this.track();
    const raceObj = this.race() ?? this.parent()?.race;
    const raceState = this.raceState() ?? this.parent()?.raceState;

    return rawHeats.map((h, idx) =>
      this.buildProcessedHeat(
        h,
        idx,
        cur,
        curHeatNum,
        trackObj,
        raceObj,
        raceState,
      ),
    );
  });

  private buildProcessedHeat(
    h: any,
    idx: number,
    cur: Heat | undefined,
    curHeatNum: number,
    trackObj: Track | undefined,
    raceObj: any,
    raceState: RaceState | undefined,
  ): ProcessedHeat {
    const isRaceOver = raceState === RaceState.RACE_OVER;
    const heatNum = h.heatNumber ?? idx + 1;
    const groupNum =
      typeof h.group === "number" ? h.group : parseInt(h.group, 10) || 0;
    const groupOptions = raceObj?.group_options ?? raceObj?.groupOptions;
    const hasGroup = !!groupOptions?.enabled;
    let groupName = "";
    if (hasGroup) {
      const customName = groupOptions?.names?.[groupNum] || h.groupName;
      groupName =
        customName && customName.trim() !== "" ? customName.trim() : "";
    } else if (h.groupName) {
      groupName = h.groupName.trim();
    }

    const isCurrentHeat = heatNum === curHeatNum && !isRaceOver;
    const isCurrent = this.highlightCurrentHeat() && isCurrentHeat;
    const isCompleted =
      (curHeatNum > 0 && heatNum < curHeatNum) ||
      (heatNum === curHeatNum &&
        (isRaceOver ||
          (this.tableLayout() && raceState === RaceState.HEAT_OVER))) ||
      !!h.isCompleted;
    const isActive = isCurrentHeat;

    let displayMode: string;
    if (isActive) {
      displayMode = this.activeHeatDisplay();
    } else if (isCompleted) {
      displayMode = this.completedHeatsDisplay();
    } else {
      displayMode = this.futureHeatsDisplay();
    }

    const showSummary =
      displayMode === "summary" || displayMode === "summary_lane_colors";
    const useLaneColors =
      displayMode === "lane_colors" || displayMode === "summary_lane_colors";

    const lanes = this.buildHeatLanes(h, cur, trackObj, isCompleted, isActive);

    return {
      objectId: h.objectId,
      heatNumber: heatNum,
      group: groupNum,
      groupName,
      hasGroup,
      isActive,
      isCurrent,
      isCompleted,
      showSummary,
      useLaneColors,
      lanes,
    };
  }

  private buildHeatLanes(
    h: any,
    cur: Heat | undefined,
    trackObj: Track | undefined,
    isCompleted: boolean,
    isActive: boolean,
  ): ProcessedHeatLane[] {
    const totalTrackLanes = trackObj?.lanes?.length || 0;
    const driversSource =
      (isActive && cur?.heatDrivers?.length
        ? cur.heatDrivers
        : h.heatDrivers) || [];

    if (
      driversSource.length > 0 ||
      (h.heatDrivers && Array.isArray(h.heatDrivers))
    ) {
      const laneCount = Math.max(totalTrackLanes, driversSource.length);
      const lanes: ProcessedHeatLane[] = [];
      for (let laneIdx = 0; laneIdx < laneCount; laneIdx++) {
        const hd = driversSource.find((d: any) => d.laneIndex === laneIdx);
        lanes.push(
          this.buildSingleLaneFromDriver(
            hd,
            laneIdx,
            trackObj,
            isCompleted,
            isActive,
            h.standings,
          ),
        );
      }
      return lanes;
    }

    if (h.lanes && Array.isArray(h.lanes)) {
      return this.buildLanesFromLegacyLanes(
        h.lanes,
        trackObj,
        isCompleted,
        isActive,
      );
    }

    return [];
  }

  private buildSingleLaneFromDriver(
    hd: any,
    laneIdx: number,
    trackObj: Track | undefined,
    isCompleted: boolean,
    isActive: boolean,
    standings?: string[],
  ): ProcessedHeatLane {
    const trackLane = trackObj?.lanes?.[laneIdx];
    const isTm = this.isTeam(hd);
    const teamName = isTm ? this.getTeamName(hd) : "";
    const driverNickname = this.getDriverNickname(hd);
    const isOccupied = !!(driverNickname || teamName);
    const timeDec = this.summaryTimeDecimalPlaces();
    const lapDecSetting = this.summaryLapDecimalPlaces();

    let rank = 99;
    let formattedRank = this.empty("--");
    let lapCount = 0;
    let formattedLaps = this.empty("--");
    let bestLapTime = 0;
    let formattedBestLap = this.empty("--");
    let gapLeader = 0;
    let formattedGap = this.empty("--");
    let averageLapTime = 0;
    let formattedAvgLap = this.empty("--");
    let medianLapTime = 0;
    let formattedMedianLap = this.empty("--");

    if (isOccupied && hd) {
      if (isCompleted || isActive) {
        if (typeof hd.rank === "number" && hd.rank > 0 && hd.rank < 90) {
          rank = hd.rank;
          formattedRank = String(rank);
        } else if (standings && Array.isArray(standings)) {
          const sidIdx = standings.findIndex(
            (sid: string) =>
              sid && (sid === hd.objectId || sid === hd.participant?.objectId),
          );
          if (sidIdx >= 0) {
            rank = sidIdx + 1;
            formattedRank = String(rank);
          }
        }

        lapCount = this.extractDriverLaps(hd, isCompleted);
        formattedLaps =
          lapDecSetting === "auto"
            ? lapCount % 1 !== 0
              ? lapCount.toFixed(3)
              : String(lapCount)
            : lapCount.toFixed(Number(lapDecSetting));

        if (typeof hd.bestLapTime === "number" && hd.bestLapTime > 0) {
          bestLapTime = hd.bestLapTime;
          formattedBestLap = bestLapTime.toFixed(timeDec);
        }

        if (typeof hd.gapLeader === "number") {
          gapLeader = hd.gapLeader;
          formattedGap = this.formatLaneGap(
            hd,
            rank,
            lapCount,
            bestLapTime,
            timeDec,
          );
        }

        if (typeof hd.averageLapTime === "number" && hd.averageLapTime > 0) {
          averageLapTime = hd.averageLapTime;
          formattedAvgLap = averageLapTime.toFixed(timeDec);
        }

        if (typeof hd.medianLapTime === "number" && hd.medianLapTime > 0) {
          medianLapTime = hd.medianLapTime;
          formattedMedianLap = medianLapTime.toFixed(timeDec);
        }
      }
    }

    return {
      laneNumber: laneIdx + 1,
      driverNickname,
      isTeam: isTm,
      teamName,
      backgroundColor: trackLane?.background_color || "#333333",
      foregroundColor: trackLane?.foreground_color || "#ffffff",
      isOccupied,
      rank,
      formattedRank,
      lapCount,
      formattedLaps,
      bestLapTime,
      formattedBestLap,
      gapLeader,
      formattedGap,
      averageLapTime,
      formattedAvgLap,
      medianLapTime,
      formattedMedianLap,
    };
  }

  /** Placeholder where a value is missing: own, blank or own text (phase 3c). */
  empty(fallback: string): string {
    return emptyValue(this.widget()?.customSettings, fallback);
  }

  /** The "Empty Lane" label: own, blank or own text (phase 3c). */
  emptyLane(fallback: string): string {
    return emptyLaneLabel(this.widget()?.customSettings, fallback);
  }

  private formatLaneGap(
    hd: any,
    rank: number,
    lapCount: number,
    bestLapTime: number,
    timeDec: number,
  ): string {
    if (typeof hd.gapLeader !== "number") {
      return this.empty("--");
    }
    const fixed = Math.abs(hd.gapLeader).toFixed(timeDec);
    const isZero = Number(fixed) === 0;
    if (rank === 1) {
      return this.empty("--");
    }
    if (isZero) {
      return lapCount > 0 ||
        bestLapTime > 0 ||
        RacedayFormatUtils.hasHeatData(hd)
        ? "+" + fixed
        : this.empty("--");
    }
    return (hd.gapLeader > 0 ? "+" : "-") + fixed;
  }

  private extractDriverLaps(hd: any, isCompleted = false): number {
    let laps = 0;
    if (typeof hd.lapCount === "number") {
      laps = hd.lapCount;
    } else if (
      typeof hd.adjustedLapCount === "number" &&
      hd.adjustedLapCount !== 0
    ) {
      laps = hd.adjustedLapCount;
    } else if (Array.isArray(hd.laps)) {
      laps = hd.laps.length;
    } else if (Array.isArray(hd.lapTimes)) {
      laps = hd.lapTimes.length;
    }
    if (!isCompleted && !hd?.isFinished && (hd?.autoCalculatedLaps || 0) > 0) {
      laps =
        Math.round((laps - hd.autoCalculatedLaps + Number.EPSILON) * 1e6) / 1e6;
    }
    return laps;
  }

  private buildLanesFromLegacyLanes(
    rawLanes: any[],
    trackObj: Track | undefined,
    isCompleted: boolean,
    isActive: boolean,
  ): ProcessedHeatLane[] {
    const timeDec = this.summaryTimeDecimalPlaces();
    const lapDecSetting = this.summaryLapDecimalPlaces();

    return rawLanes.map((lane: any, laneIdx: number) => {
      const trackLane = trackObj?.lanes?.[laneIdx];
      const isTm = !!lane.teamName;
      const teamName = lane.teamName || "";
      const driverNickname =
        lane.nickname ||
        lane.driverNickname ||
        (lane.driverNumber ? String(lane.driverNumber) : "");
      const isOccupied = !!(driverNickname || teamName);

      let rank = 99;
      let formattedRank = this.empty("--");
      let laps = 0;
      let formattedLaps = this.empty("--");
      let bestTime = 0;
      let formattedBestLap = this.empty("--");
      let gapLeader = 0;
      let formattedGap = this.empty("--");
      let averageLapTime = 0;
      let formattedAvgLap = this.empty("--");
      let medianLapTime = 0;
      let formattedMedianLap = this.empty("--");

      if (isOccupied && (isCompleted || isActive)) {
        if (typeof lane.rank === "number" && lane.rank > 0 && lane.rank < 90) {
          rank = lane.rank;
          formattedRank = String(rank);
        }

        laps = typeof lane.lapCount === "number" ? lane.lapCount : 0;
        formattedLaps =
          lapDecSetting === "auto"
            ? laps % 1 !== 0
              ? laps.toFixed(3)
              : String(laps)
            : laps.toFixed(Number(lapDecSetting));

        bestTime = typeof lane.bestLapTime === "number" ? lane.bestLapTime : 0;
        if (bestTime > 0) {
          formattedBestLap = bestTime.toFixed(timeDec);
        }

        gapLeader =
          typeof lane.gapLeader === "number"
            ? lane.gapLeader
            : lane.gapLeader || 0;
        const fixed = Math.abs(gapLeader).toFixed(timeDec);
        const isZero = Number(fixed) === 0;
        if (rank === 1) {
          formattedGap = this.empty("--");
        } else if (isZero) {
          formattedGap =
            laps > 0 || bestTime > 0 || RacedayFormatUtils.hasHeatData(lane)
              ? "+" + fixed
              : this.empty("--");
        } else if (gapLeader > 0) {
          formattedGap = "+" + fixed;
        } else {
          formattedGap = "-" + fixed;
        }

        averageLapTime = lane.averageLapTime || 0;
        if (averageLapTime > 0) {
          formattedAvgLap = Number(lane.averageLapTime).toFixed(timeDec);
        }

        medianLapTime = lane.medianLapTime || 0;
        if (medianLapTime > 0) {
          formattedMedianLap = Number(lane.medianLapTime).toFixed(timeDec);
        }
      }

      return {
        laneNumber: lane.laneNumber ?? laneIdx + 1,
        driverNickname,
        isTeam: isTm,
        teamName,
        backgroundColor:
          lane.backgroundColor || trackLane?.background_color || "#333333",
        foregroundColor:
          lane.foregroundColor || trackLane?.foreground_color || "#ffffff",
        isOccupied,
        rank,
        formattedRank,
        lapCount: laps,
        formattedLaps,
        bestLapTime: bestTime,
        formattedBestLap,
        gapLeader,
        formattedGap,
        averageLapTime,
        formattedAvgLap,
        medianLapTime,
        formattedMedianLap,
      };
    });
  }

  autoFitLayout = computed(() => {
    const n = this.processedHeats().length;
    if (n <= 0) {
      return { columns: 1, rows: 1, scale: 1 };
    }

    const { width, height } = this.containerDimensions();
    return this.calculateOptimalFit(n, width, height);
  });

  summaryHeaderFontSize = computed(() => {
    if (!this.scaleToWindow()) {
      return this.widget()?.customSettings?.["summaryHeaderFontSize"] || 12;
    }
    const { width, height } = this.containerDimensions();
    if (width <= 0 || height <= 0) {
      return this.widget()?.customSettings?.["summaryHeaderFontSize"] || 12;
    }

    const fit = this.autoFitLayout();
    const dims = calculateCardDimensions(
      width,
      height,
      fit.columns,
      fit.rows,
      fit.scale,
    );

    const heats = this.processedHeats();
    const summaryHeats = heats.filter((h) => h.showSummary);
    const maxLanes =
      summaryHeats.length > 0
        ? Math.max(...summaryHeats.map((h) => h.lanes?.length || 0), 1)
        : Math.max(this.trackLaneCount(), 4);

    return calculateOptimalSummaryHeaderFontSize({
      contentWidth: dims.contentWidth,
      contentHeight: dims.contentHeight,
      scale: fit.scale,
      maxLanes,
      columns: {
        pos: this.summaryShowPosition(),
        driver: this.summaryShowDriver(),
        laps: this.summaryShowLaps(),
        bestLap: this.summaryShowBestLap(),
        gap: this.summaryShowGap(),
        avgLap: this.summaryShowAverageLap(),
        medianLap: this.summaryShowMedianLap(),
      },
    });
  });

  summaryRowFontSize = computed(() => {
    if (!this.scaleToWindow()) {
      return this.widget()?.customSettings?.["summaryRowFontSize"] || 12;
    }
    const { width, height } = this.containerDimensions();
    if (width <= 0 || height <= 0) {
      return this.widget()?.customSettings?.["summaryRowFontSize"] || 12;
    }

    const fit = this.autoFitLayout();
    const dims = calculateCardDimensions(
      width,
      height,
      fit.columns,
      fit.rows,
      fit.scale,
    );

    const heats = this.processedHeats();
    const summaryHeats = heats.filter((h) => h.showSummary);
    const maxLanes =
      summaryHeats.length > 0
        ? Math.max(...summaryHeats.map((h) => h.lanes?.length || 0), 1)
        : Math.max(this.trackLaneCount(), 4);

    return calculateOptimalSummaryRowFontSize({
      contentWidth: dims.contentWidth,
      contentHeight: dims.contentHeight,
      scale: fit.scale,
      maxLanes,
      columns: {
        pos: this.summaryShowPosition(),
        driver: this.summaryShowDriver(),
        laps: this.summaryShowLaps(),
        bestLap: this.summaryShowBestLap(),
        gap: this.summaryShowGap(),
        avgLap: this.summaryShowAverageLap(),
        medianLap: this.summaryShowMedianLap(),
      },
    });
  });

  summaryFontSize = computed(() => {
    return this.summaryRowFontSize();
  });

  nonSummaryFontSize = computed(() => {
    if (!this.scaleToWindow()) {
      return this.widget()?.customSettings?.["laneFontSize"] || 12;
    }
    const { width, height } = this.containerDimensions();
    if (width <= 0 || height <= 0) {
      return this.widget()?.customSettings?.["laneFontSize"] || 12;
    }

    const fit = this.autoFitLayout();
    const dims = calculateCardDimensions(
      width,
      height,
      fit.columns,
      fit.rows,
      fit.scale,
    );

    const heats = this.processedHeats();
    const nonSummaryHeats = heats.filter((h) => !h.showSummary);
    const maxLanes =
      nonSummaryHeats.length > 0
        ? Math.max(...nonSummaryHeats.map((h) => h.lanes?.length || 0), 1)
        : Math.max(this.trackLaneCount(), 4);

    const laneSetting = this.laneColumnsSetting();
    let laneCols = 1;
    if (laneSetting === "auto") {
      laneCols = Math.min(this.trackLaneCount(), 4);
    } else {
      const parsed = parseInt(laneSetting, 10);
      laneCols = isNaN(parsed) ? 2 : parsed;
    }

    let hasTeam = false;
    let maxNameLen = 8;
    for (const h of nonSummaryHeats) {
      for (const l of h.lanes || []) {
        if (!l.isOccupied) continue;
        if (l.isTeam && l.teamName) {
          hasTeam = true;
          maxNameLen = Math.max(maxNameLen, l.teamName.length);
        }
        if (l.driverNickname) {
          maxNameLen = Math.max(maxNameLen, l.driverNickname.length);
        }
      }
    }

    return calculateOptimalNonSummaryFontSize({
      contentWidth: dims.contentWidth,
      contentHeight: dims.contentHeight,
      scale: fit.scale,
      maxLanes,
      laneColumns: laneCols,
      hasTeam,
      longestDriverNameLength: maxNameLen,
    });
  });

  constructor() {
    effect((onCleanup) => {
      const cur = this.currentHeat();
      const table = this.tableLayout();
      const shouldAutoScroll =
        this.autoScrollToCurrent() && (table || !this.scaleToWindow());
      if (!cur || !shouldAutoScroll) return;

      const timer = setTimeout(() => {
        const container = this.scrollContainer()?.nativeElement;
        if (!container) return;
        const activeCard = container.querySelector(
          table
            ? `[data-heat-number="${cur.heatNumber}"]`
            : `#heat-card-${cur.heatNumber}`,
        ) as HTMLElement;
        if (activeCard) {
          activeCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 50);
      onCleanup(() => clearTimeout(timer));
    });
  }

  ngAfterViewInit() {
    const el = this.scrollContainer()?.nativeElement;
    if (el && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            this.containerDimensions.set({ width, height });
          }
        }
      });
      this.resizeObserver.observe(el);
    }
  }

  ngOnDestroy() {
    this.resizeObserver?.disconnect();
  }

  calculateOptimalFit(
    n: number,
    width: number,
    height: number,
  ): { columns: number; rows: number; scale: number } {
    if (n <= 0) return { columns: 1, rows: 1, scale: 1 };

    if (width > 0 && height > 0) {
      const targetAspect = 2.2;
      let bestCols = 1;
      let bestRows = n;
      let bestScore = Infinity;

      const maxCols = Math.min(n, 12);
      for (let c = 1; c <= maxCols; c++) {
        const r = Math.ceil(n / c);
        const cellW = (width - (c - 1) * 6) / c;
        const cellH = (height - (r - 1) * 6) / r;
        if (cellW <= 0 || cellH <= 0) continue;

        const aspect = cellW / cellH;
        const aspectDiff = Math.abs(Math.log(aspect / targetAspect));
        const emptySlots = c * r - n;
        const emptyPenalty = (emptySlots / n) * 0.25;
        const squishPenalty = cellH < 35 ? (35 - cellH) * 0.1 : 0;

        const totalScore = aspectDiff + emptyPenalty + squishPenalty;
        if (totalScore < bestScore) {
          bestScore = totalScore;
          bestCols = c;
          bestRows = r;
        }
      }

      const finalCellW = (width - (bestCols - 1) * 6) / bestCols;
      const finalCellH = (height - (bestRows - 1) * 6) / bestRows;
      const scaleW = finalCellW / 240;
      const scaleH = finalCellH / 110;
      const scale = Math.max(0.4, Math.min(2.0, Math.min(scaleW, scaleH)));

      return { columns: bestCols, rows: bestRows, scale };
    }

    // Default layout purely based on N
    let cols = 1;
    if (n <= 2) cols = n;
    else if (n <= 4) cols = 2;
    else if (n <= 6) cols = 3;
    else if (n <= 8) cols = 4;
    else if (n <= 12) cols = 4;
    else if (n <= 16) cols = 4;
    else if (n <= 20) cols = 5;
    else if (n <= 30) cols = 6;
    else cols = 8;

    const rows = Math.ceil(n / cols);
    const scale = Math.max(0.4, Math.min(1.0, 1.2 / Math.sqrt(rows)));
    return { columns: cols, rows, scale };
  }

  isTeam(hd: any): boolean {
    if (!hd) return false;
    if (hd.isEmpty === true || hd.isEmptyLane === true) return false;
    if (this.parent()?.isTeam) {
      return this.parent().isTeam(hd);
    }
    return !!(hd?.participant?.team || hd?.driver?.team);
  }

  getTeamName(hd: any): string {
    if (!hd) return "";
    if (hd.isEmpty === true || hd.isEmptyLane === true) return "";
    return hd?.participant?.team?.name || hd?.driver?.team?.name || "";
  }

  getDriverNickname(hd: any): string {
    if (!hd) return "";
    if (hd.isEmpty === true || hd.isEmptyLane === true) return "";
    const d = hd.actualDriver || (hd.driver as any)?.driver || hd.driver;
    if (d?.isEmpty === true) return "";
    return d?.nickname || d?.name || "";
  }

  getLaneColumnsStyle(): string {
    const setting = this.laneColumnsSetting();
    if (setting === "auto") {
      const count = Math.min(this.trackLaneCount(), 4);
      return `repeat(${Math.max(count, 1)}, 1fr)`;
    }
    const cols = parseInt(setting, 10);
    return `repeat(${isNaN(cols) ? 2 : cols}, 1fr)`;
  }

  calculateAutoCardMinWidth(): number {
    let minWidth = 280;

    // 1. Single-line title bar requirement
    let headerDemand = 65;
    const hasGroupName =
      this.isGroupEnabled() || this.processedHeats().some((h) => !!h.groupName);
    if (hasGroupName) {
      headerDemand += 85;
    }
    let statusDemand = 0;
    if (this.showCurrentHeatFlag()) {
      statusDemand += 34;
    }
    if (this.showCurrentHeatTime()) {
      statusDemand += 84;
    }
    if (statusDemand > 0) {
      headerDemand += statusDemand + 8;
    }
    headerDemand += 20;
    minWidth = Math.max(minWidth, headerDemand);

    // 2. Summary table column demand
    const hasSummary =
      this.showActiveSummary() ||
      this.showCompletedSummary() ||
      this.showFutureSummary();
    if (hasSummary) {
      let tableDemand = 0;
      if (this.summaryShowPosition()) {
        tableDemand += 46;
      }
      if (this.summaryShowDriver()) {
        tableDemand += 155;
      }
      if (this.summaryShowLaps()) {
        tableDemand += 56;
      }
      if (this.summaryShowBestLap()) {
        tableDemand += 105;
      }
      if (this.summaryShowGap()) {
        tableDemand += 70;
      }
      if (this.summaryShowAverageLap()) {
        tableDemand += 95;
      }
      if (this.summaryShowMedianLap()) {
        tableDemand += 95;
      }
      tableDemand += 40;
      minWidth = Math.max(minWidth, tableDemand);
    }

    // 3. Lane badge column demand (accounting for lane count and driver/team name length)
    const laneSetting = this.laneColumnsSetting();
    let laneCols = 1;
    if (laneSetting === "auto") {
      laneCols = Math.min(this.trackLaneCount(), 4);
    } else {
      const parsed = parseInt(laneSetting, 10);
      laneCols = isNaN(parsed) ? 1 : parsed;
    }

    if (laneCols > 1) {
      let maxSampledLen = 0;
      for (const heat of this.processedHeats()) {
        if (!heat.lanes) continue;
        for (const lane of heat.lanes) {
          if (!lane.isOccupied) continue;
          if (lane.driverNickname) {
            maxSampledLen = Math.max(maxSampledLen, lane.driverNickname.length);
          }
          if (lane.isTeam && lane.teamName) {
            maxSampledLen = Math.max(maxSampledLen, lane.teamName.length);
          }
        }
      }

      // Default to 9 chars ("Driver 20"), capped between 9 and 13 chars
      const effectiveChars = Math.min(13, Math.max(9, maxSampledLen));

      // Fixed overhead: Tag L1 (~22px) + Gap (6px) + Badge Padding (16px) = 44px
      // Character width at ~12px font is ~7.5px + 8px safety margin
      const textWidth = Math.round(effectiveChars * 7.5 + 8);
      const singleBadgeWidth = 44 + textWidth; // ~120px for 9 chars, ~150px for 13 chars

      // Total badge demand: columns * badgeWidth + gaps + card padding (24px)
      const badgesDemand =
        laneCols * singleBadgeWidth + (laneCols - 1) * 4 + 24;
      minWidth = Math.max(minWidth, badgesDemand);
    }

    return Math.round(minWidth);
  }

  getHeatColumnsStyle(): string {
    if (this.scaleToWindow()) {
      return `repeat(${this.autoFitLayout().columns}, 1fr)`;
    }
    const setting = this.heatColumnsSetting();
    if (setting === "auto") {
      const minWidth = this.calculateAutoCardMinWidth();
      return `repeat(auto-fill, minmax(${minWidth}px, 1fr))`;
    }
    const cols = parseInt(setting, 10);
    return `repeat(${isNaN(cols) ? 1 : cols}, 1fr)`;
  }

  getHeatRowsStyle(): string {
    if (this.scaleToWindow()) {
      return `repeat(${this.autoFitLayout().rows}, 1fr)`;
    }
    return "none";
  }

  trackByHeatNumber(_index: number, heat: ProcessedHeat): number {
    return heat.heatNumber;
  }

  trackByLaneNumber(_index: number, lane: ProcessedHeatLane): number {
    return lane.laneNumber;
  }

  partHorizontalOffset(prefix: string): number | null {
    return getPartHorizontalOffset(this.widget()?.customSettings, prefix);
  }

  partVerticalOffset(prefix: string): number | null {
    return getPartVerticalOffset(this.widget()?.customSettings, prefix);
  }

  partCssVerticalAlign(prefix: string): string | null {
    const v = normalizeVerticalAlign(
      this.widget()?.customSettings?.[`${prefix}VerticalAlignment`],
    );
    if (v === "center") return "middle";
    return v;
  }
}
