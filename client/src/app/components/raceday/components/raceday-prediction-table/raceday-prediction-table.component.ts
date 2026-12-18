import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnInit,
  viewChild,
  ViewEncapsulation,
} from "@angular/core";
import { Router } from "@angular/router";
import { RacedayWidgetVisibilityHelper } from "@app/components/raceday/components/raceday-absolute-widget/raceday-widget-visibility.helper";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  DriverEvaluation,
  DriverProjection,
  PredictionEvaluationRecord,
} from "@app/services/race-prediction.service";
import { TranslationService } from "@app/services/translation.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_PROJECTIONS: DriverProjection[] = [
  {
    driver_id: "d1",
    driver_name: "Driver 3B",
    projected_rank: 1,
    projected_laps: 100,
    projected_time_seconds: 390.0,
    win_probability: 0.99,
    podium_probability: 1.0,
    prior_median_lap_time: 3.9,
    prior_std_dev: 0.12,
    historical_laps: 240,
    simulated_wins: 990,
    total_simulations: 1000,
  },
  {
    driver_id: "d2",
    driver_name: "Driver 5",
    projected_rank: 2,
    projected_laps: 100,
    projected_time_seconds: 398.0,
    win_probability: 0.01,
    podium_probability: 0.98,
    prior_median_lap_time: 3.98,
    prior_std_dev: 0.14,
    historical_laps: 210,
    simulated_wins: 10,
    total_simulations: 1000,
  },
  {
    driver_id: "d3",
    driver_name: "Meyer",
    projected_rank: 3,
    projected_laps: 100,
    projected_time_seconds: 403.0,
    win_probability: 0.0,
    podium_probability: 0.42,
    prior_median_lap_time: 4.03,
    prior_std_dev: 0.15,
    historical_laps: 185,
    simulated_wins: 0,
    total_simulations: 1000,
  },
];

@Component({
  standalone: true,
  selector: "app-raceday-prediction-table",
  templateUrl: "./raceday-prediction-table.component.html",
  styleUrls: ["./raceday-prediction-table.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayPredictionTableComponent implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router, { optional: true });
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });

  popoverRef = viewChild<ElementRef<HTMLElement>>("popoverCard");
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  hoveredDriverProj: DriverProjection | null = null;
  popoverTop = 0;
  popoverLeft = 0;

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  get isExpandWithContent(): boolean {
    return RacedayWidgetVisibilityHelper.isExpandWithContentRuntime(
      this.widget(),
      this.parent(),
    );
  }

  get isReviewingPastRace(): boolean {
    return Boolean(this.parent()?.isReviewingPastRace);
  }

  ngOnInit(): void {
    this.parent()?.ensurePredictionDataLoaded?.();
  }

  private flag(key: string, defaultVal = true): boolean {
    const v = this.widget()?.customSettings?.[key];
    return v === undefined ? defaultVal : v !== false;
  }

  get showProjectedLaps(): boolean {
    return this.flag("showProjectedLaps", true);
  }
  get showProjectedTime(): boolean {
    return this.flag("showProjectedTime", true);
  }
  get showWinProb(): boolean {
    return this.flag("showWinProb", true);
  }
  get showPodiumProb(): boolean {
    return this.flag("showPodiumProb", true);
  }
  get showActualRank(): boolean {
    return this.flag("showActualRank", true);
  }

  get evaluationRecord(): PredictionEvaluationRecord | null {
    const p = this.parent();
    return p?.evaluationRecord || null;
  }

  get projections(): DriverProjection[] {
    const p = this.parent();
    const preRace = p?.predictionRecord?.pre_race;
    if (preRace?.projected_standings?.length > 0) {
      return [...preRace.projected_standings].sort(
        (a, b) => a.projected_rank - b.projected_rank,
      );
    }
    return p?.isUIEditorMode?.() ? MOCK_PROJECTIONS : [];
  }

  getDriverDisplayName(proj: DriverProjection | undefined): string {
    if (!proj) return "";
    const p = this.parent();
    if (!this.isReviewingPastRace && proj.driver_id && p?.participants) {
      for (const part of p.participants) {
        const partId =
          part?.team?.entity_id || part?.driver?.entity_id || part?.objectId;
        if (partId === proj.driver_id) {
          const teamName = part?.team?.name?.trim();
          if (teamName) return teamName;
          const nickname = part?.driver?.nickname?.trim();
          if (nickname) return nickname;
          const name = part?.driver?.name?.trim();
          if (name) return name;
        }
      }
    }
    return proj.driver_name || "";
  }

  getActualRank(driverId: string): number | null {
    const evals: DriverEvaluation[] =
      this.parent()?.evaluationRecord?.driver_evaluations || [];
    const match = evals.find((e) => e.driver_id === driverId);
    return match ? match.actual_rank : null;
  }

  getWinProbPercent(prob: number | undefined): string {
    if (prob === undefined || prob === null || prob < 0) {
      return "--%";
    }
    return `${Math.round(prob * 100)}%`;
  }

  getImpliedPace(proj: DriverProjection | undefined): string {
    if (
      !proj ||
      !proj.projected_laps ||
      proj.projected_laps <= 0 ||
      !proj.projected_time_seconds ||
      proj.projected_time_seconds <= 0
    ) {
      return "";
    }
    const pace = (proj.projected_time_seconds / proj.projected_laps).toFixed(2);
    const translated = this.translationService?.translate?.("PRED_AT_PACE", {
      pace,
    });
    return translated && translated !== "PRED_AT_PACE"
      ? translated
      : `(@ ${pace}s/lap)`;
  }

  formatLaneMedians(proj: DriverProjection | undefined): string {
    if (!proj || !proj.per_lane_medians) {
      return "";
    }
    return Object.entries(proj.per_lane_medians)
      .map(([lane, val]) => `${lane}: ${val}s`)
      .join(", ");
  }

  getLaneMediansKeys(proj: DriverProjection | undefined): string[] {
    if (!proj || !proj.per_lane_medians) {
      return [];
    }
    return Object.keys(proj.per_lane_medians);
  }

  onDriverHover(event: MouseEvent, proj: DriverProjection): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    this.hoveredDriverProj = proj;

    const bounds = this.computeVisibleBounds(target);
    const targetLeft = (rect.left - bounds.originLeft) / bounds.scale;
    const targetTop = (rect.top - bounds.originTop) / bounds.scale;
    const targetWidth = rect.width / bounds.scale;

    const initialWidth = 360;
    const initialHeight = 460;
    this.applyPopoverPosition(
      targetLeft,
      targetTop,
      targetWidth,
      initialWidth,
      initialHeight,
      bounds,
    );

    // Render #popoverCard immediately so we can measure its exact height/width
    this.cdr.detectChanges();
    this.clampRenderedPopover(bounds);
  }

  private clampRenderedPopover(
    bounds: ReturnType<RacedayPredictionTableComponent["computeVisibleBounds"]>,
  ): void {
    const el = this.popoverRef()?.nativeElement;
    if (!el) return;

    const popRect = el.getBoundingClientRect();
    let adjusted = false;

    if (popRect.bottom > bounds.viewportBottom) {
      this.popoverTop -=
        (popRect.bottom - bounds.viewportBottom) / bounds.scale;
      adjusted = true;
    }
    const updatedTopPx =
      popRect.top -
      (popRect.bottom > bounds.viewportBottom
        ? popRect.bottom - bounds.viewportBottom
        : 0);
    if (updatedTopPx < bounds.viewportTop) {
      this.popoverTop += (bounds.viewportTop - updatedTopPx) / bounds.scale;
      adjusted = true;
    }
    if (popRect.right > bounds.viewportRight) {
      this.popoverLeft -= (popRect.right - bounds.viewportRight) / bounds.scale;
      adjusted = true;
    }
    if (popRect.left < bounds.viewportLeft) {
      this.popoverLeft += (bounds.viewportLeft - popRect.left) / bounds.scale;
      adjusted = true;
    }
    if (adjusted) {
      this.cdr.detectChanges();
    }
  }

  private computeVisibleBounds(target: HTMLElement): {
    scale: number;
    originLeft: number;
    originTop: number;
    viewportLeft: number;
    viewportRight: number;
    viewportTop: number;
    viewportBottom: number;
    minLeft: number;
    maxRight: number;
    minTop: number;
    maxBottom: number;
  } {
    const canvas = target.closest(".scalable-content") as HTMLElement | null;
    const canvasRect = canvas?.getBoundingClientRect();
    const wrapper = (target.closest(".raceday-body-scroll") ||
      target.closest(".dashboard-wrapper")) as HTMLElement | null;
    const wrapperRect = wrapper?.getBoundingClientRect();
    const scale = canvas ? this.parent()?.scale || 1 : 1;
    const originLeft = canvasRect ? canvasRect.left : 0;
    const originTop = canvasRect ? canvasRect.top : 0;

    const winW = typeof window !== "undefined" ? window.innerWidth : 1920;
    const winH = typeof window !== "undefined" ? window.innerHeight : 1080;
    const viewportTop = Math.max(0, wrapperRect ? wrapperRect.top : 0) + 10;
    const viewportBottom =
      Math.min(
        winH,
        wrapperRect && wrapperRect.bottom > 0 ? wrapperRect.bottom : winH,
      ) - 10;
    const viewportLeft = Math.max(0, wrapperRect ? wrapperRect.left : 0) + 10;
    const viewportRight =
      Math.min(
        winW,
        wrapperRect && wrapperRect.right > 0 ? wrapperRect.right : winW,
      ) - 10;

    return {
      scale,
      originLeft,
      originTop,
      viewportLeft,
      viewportRight,
      viewportTop,
      viewportBottom,
      minLeft: (viewportLeft - originLeft) / scale,
      maxRight: (viewportRight - originLeft) / scale,
      minTop: (viewportTop - originTop) / scale,
      maxBottom: (viewportBottom - originTop) / scale,
    };
  }

  private applyPopoverPosition(
    targetLeft: number,
    targetTop: number,
    targetWidth: number,
    popoverWidth: number,
    popoverHeight: number,
    bounds: {
      minLeft: number;
      maxRight: number;
      minTop: number;
      maxBottom: number;
    },
  ): void {
    let left = targetLeft + targetWidth + 12;
    let top = targetTop - 10;

    if (left + popoverWidth > bounds.maxRight) {
      left = targetLeft - popoverWidth - 12;
    }
    if (top + popoverHeight > bounds.maxBottom) {
      top = bounds.maxBottom - popoverHeight;
    }
    if (top < bounds.minTop) {
      top = bounds.minTop;
    }
    left = Math.max(
      bounds.minLeft,
      Math.min(left, bounds.maxRight - popoverWidth),
    );

    this.popoverTop = top;
    this.popoverLeft = left;
  }

  onDriverLeave(): void {
    this.hoveredDriverProj = null;
  }

  onSelectDriver(row: DriverProjection): void {
    if (!row.driver_id) return;
    const parent = this.parent();
    if (typeof parent?.openDriverResults === "function") {
      parent.openDriverResults(row.driver_id);
    } else {
      this.router?.navigate?.(["/driver-results", row.driver_id]);
    }
  }
}
