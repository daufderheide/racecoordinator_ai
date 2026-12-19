import { DecimalPipe } from "@angular/common";
import { Component, computed, input, output } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  DriverProjection,
  PredictionPreviewMode,
  PredictionSnapshot,
} from "@app/services/race-prediction.service";

/**
 * Compact pre-race Monte Carlo projections summary shown in the Race Day
 * Setup standings panel alongside Season standings and ELO rankings.
 */
@Component({
  standalone: true,
  selector: "app-projection-summary",
  templateUrl: "./projection-summary.component.html",
  styleUrls: [
    "../season-summary/season-summary.component.css",
    "./projection-summary.component.css",
  ],
  imports: [TranslatePipe, DecimalPipe],
})
export class ProjectionSummaryComponent {
  prediction = input<PredictionSnapshot | null | undefined>(undefined);
  loading = input<boolean>(false);
  isDemo = input<boolean>(false);
  hasRealData = input<boolean>(false);
  hasDemoData = input<boolean>(false);
  mode = input<PredictionPreviewMode>("auto");
  hasRace = input<boolean>(false);
  hasDrivers = input<boolean>(false);
  raceName = input<string>("");
  isTimedRace = input<boolean>(false);
  compact = input<boolean>(false);
  resolveDriverName = input<
    ((driverId: string, fallbackName: string) => string) | undefined
  >(undefined);

  refresh = output<void>();
  modeChange = output<PredictionPreviewMode>();

  canToggleScope = computed<boolean>(() => {
    if (!this.hasRace() || !this.hasDrivers()) return false;
    return (
      (this.hasRealData() && this.hasDemoData()) ||
      (!this.isDemo() && this.hasDemoData()) ||
      (this.isDemo() && this.hasRealData())
    );
  });

  rows = computed<DriverProjection[]>(() => {
    const standings = this.prediction()?.projected_standings;
    if (!standings?.length) return [];
    return [...standings].sort((a, b) => a.projected_rank - b.projected_rank);
  });

  hasSimulations = computed<boolean>(() =>
    this.rows().some(
      (r) => (r.total_simulations ?? 0) > 0 && r.projected_rank > 0,
    ),
  );

  displayName(row: DriverProjection): string {
    const resolver = this.resolveDriverName();
    return resolver
      ? resolver(row.driver_id, row.driver_name)
      : row.driver_name;
  }

  formatProb(prob: number | undefined): string {
    if (prob === undefined || prob === null || prob < 0) {
      return "--";
    }
    return `${Math.round(prob * 100)}%`;
  }

  formatPace(row: DriverProjection): string {
    if (
      !row.projected_laps ||
      row.projected_laps <= 0 ||
      !row.projected_time_seconds ||
      row.projected_time_seconds <= 0
    ) {
      return "--";
    }
    return (row.projected_time_seconds / row.projected_laps).toFixed(2);
  }

  onRefresh(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.hasRace() || !this.hasDrivers() || this.loading()) {
      return;
    }
    this.refresh.emit();
  }

  onToggleScope(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.hasRace() || !this.hasDrivers() || this.loading()) {
      return;
    }
    this.modeChange.emit(this.isDemo() ? "real" : "demo");
  }
}
