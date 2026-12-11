import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  input,
  OnInit,
  ViewEncapsulation,
} from "@angular/core";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  DriverEvaluation,
  DriverProjection,
} from "@app/services/race-prediction.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_PROJECTIONS: DriverProjection[] = [
  {
    driver_id: "d1",
    driver_name: "Mario",
    projected_rank: 1,
    projected_laps: 48,
    projected_time_seconds: 180.5,
    win_probability: 0.62,
    podium_probability: 0.94,
  },
  {
    driver_id: "d2",
    driver_name: "Luigi",
    projected_rank: 2,
    projected_laps: 46,
    projected_time_seconds: 181.2,
    win_probability: 0.28,
    podium_probability: 0.85,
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
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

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

  get projections(): DriverProjection[] {
    const p = this.parent();
    const record = p?.predictionRecord;
    const snapshots = record?.realtime_snapshots || [];
    const latest =
      snapshots.length > 0 ? snapshots[snapshots.length - 1] : record?.pre_race;
    if (latest?.projected_standings?.length > 0) {
      return [...latest.projected_standings].sort(
        (a, b) => a.projected_rank - b.projected_rank,
      );
    }
    return p?.isUIEditorMode?.() ? MOCK_PROJECTIONS : [];
  }

  getActualRank(driverId: string): number | null {
    const evals: DriverEvaluation[] =
      this.parent()?.evaluationRecord?.driver_evaluations || [];
    const match = evals.find((e) => e.driver_id === driverId);
    return match ? match.actual_rank : null;
  }

  onSelectDriver(row: DriverProjection): void {
    if (row.driver_id) {
      this.parent()?.openDriverResults?.(row.driver_id);
    }
  }
}
