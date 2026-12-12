import { CommonModule, DecimalPipe } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  DoCheck,
  inject,
  input,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { Subscription } from "rxjs";
import { DriverResultsLookupHelper } from "@app/components/raceday/utils/driver-results-lookup.helper";
import { DataService } from "@app/data.service";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-driver-stats",
  templateUrl: "./raceday-driver-stats.component.html",
  styleUrls: ["./raceday-driver-stats.component.css"],
  imports: [CommonModule, DecimalPipe, TranslatePipe, LocalDatePipe],
})
export class RacedayDriverStatsComponent implements OnInit, DoCheck, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dataService = inject(DataService, { optional: true });
  private readonly raceConnectionService = inject(RaceConnectionService, {
    optional: true,
  });

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  driverStats: any = null;
  private loadedKey = "";
  private raceOverReloaded = false;
  private subs: Subscription[] = [];
  private cachedMockData: ReturnType<
    typeof DriverResultsLookupHelper.getEditorMockData
  > | null = null;

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  ngOnInit(): void {
    if (this.raceConnectionService?.raceState$) {
      this.subs.push(
        this.raceConnectionService.raceState$.subscribe((state) => {
          if (state === RaceState.RACE_OVER && !this.raceOverReloaded) {
            this.raceOverReloaded = true;
            this.loadedKey = "";
            this.maybeLoadStats();
          }
        }),
      );
    }
    if (this.raceConnectionService?.laps$) {
      this.subs.push(
        this.raceConnectionService.laps$.subscribe(() => {
          this.loadedKey = "";
          this.maybeLoadStats();
        }),
      );
    }
    if (this.raceConnectionService?.standingsUpdate$) {
      this.subs.push(
        this.raceConnectionService.standingsUpdate$.subscribe(() => {
          this.loadedKey = "";
          this.maybeLoadStats();
        }),
      );
    }
    this.maybeLoadStats();
  }

  ngDoCheck(): void {
    this.maybeLoadStats();
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
  }

  private ensureMockData() {
    if (!this.cachedMockData) {
      this.cachedMockData = DriverResultsLookupHelper.getEditorMockData();
    }
    return this.cachedMockData;
  }

  get activeStats(): any {
    if (this.driverStats) return this.driverStats;
    if (this.parent()?.driverStats) return this.parent().driverStats;
    if (this.parent()?.isUIEditorMode?.()) {
      return {
        best_lap_time: 3.047,
        best_lap_count: 23.59,
        lane_best_lap_times: [3.112, 3.047, 3.189, 3.095],
        lane_best_lap_counts: [22.4, 23.59, 21.8, 22.95],
      };
    }
    return null;
  }

  get lanes(): any[] {
    const p = this.parent();
    const raceLanes = p?.race?.track?.lanes || p?.track?.lanes;
    if (Array.isArray(raceLanes) && raceLanes.length > 0) {
      return raceLanes;
    }
    const statsLanes = this.activeStats?.lane_best_lap_times;
    if (Array.isArray(statsLanes) && statsLanes.length > 0) {
      return statsLanes.map(() => ({ background_color: "#333" }));
    }
    if (p?.isUIEditorMode?.()) {
      return this.ensureMockData().track.lanes;
    }
    return [];
  }

  private maybeLoadStats(): void {
    const p = this.parent();
    if (!p || p.isUIEditorMode?.() || !this.dataService?.getDriverStatistics) {
      return;
    }
    const rawDriverId = DriverResultsLookupHelper.resolveDriverId(p);
    const driverId = DriverResultsLookupHelper.resolveCanonicalDriverId(
      p.participants || [],
      p.heats || [],
      rawDriverId,
    );
    const raceId = p.race?.entity_id || "";
    if (!driverId || !raceId) return;

    const key = `${driverId}|${raceId}`;
    if (key === this.loadedKey) return;
    this.loadedKey = key;

    const isDemo =
      Boolean(p.race?.is_demo) ||
      Boolean(p.race?.isDemo) ||
      raceId.startsWith("demo_");
    this.dataService.getDriverStatistics(driverId, raceId, isDemo).subscribe({
      next: (stats) => {
        this.driverStats = stats;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadedKey = "";
      },
    });
  }
}
