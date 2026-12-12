import { CommonModule, DecimalPipe } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import {
  DriverOverallStandingsRow,
  DriverResultsLookupHelper,
} from "@app/components/raceday/utils/driver-results-lookup.helper";
import {
  GhostTrajectoryDialogComponent,
  TrajectoryReferenceOption,
} from "@app/components/shared/ghost-trajectory-dialog/ghost-trajectory-dialog.component";
import { TrajectoryReferenceHelper } from "@app/components/shared/ghost-trajectory-dialog/trajectory-reference.helper";
import { getOverallScoreFormat } from "@app/models/overall_scoring";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverEvaluation } from "@app/services/race-prediction.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

@Component({
  standalone: true,
  selector: "app-raceday-driver-overall-standing",
  templateUrl: "./raceday-driver-overall-standing.component.html",
  styleUrls: ["./raceday-driver-overall-standing.component.css"],
  imports: [
    CommonModule,
    DecimalPipe,
    TranslatePipe,
    GhostTrajectoryDialogComponent,
  ],
})
export class RacedayDriverOverallStandingComponent {
  private readonly cdr = inject(ChangeDetectorRef);

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  showTrajectoryModal = false;
  trajectoryDriverAName = "";
  trajectoryDriverALapTimes: number[] = [];
  trajectoryReferenceOptions: TrajectoryReferenceOption[] = [];
  trajectoryInitialReferenceId = "";
  trajectoryBenchmarkLapTime = 0;

  private cachedMockData: ReturnType<
    typeof DriverResultsLookupHelper.getEditorMockData
  > | null = null;

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  private ensureMockData() {
    if (!this.cachedMockData) {
      this.cachedMockData = DriverResultsLookupHelper.getEditorMockData();
    }
    return this.cachedMockData;
  }

  get overallRow(): DriverOverallStandingsRow | undefined {
    const p = this.parent();
    const participants = p?.participants || [];
    const driverId = DriverResultsLookupHelper.resolveDriverId(p);
    const resolved = DriverResultsLookupHelper.resolveOverallRow(
      participants,
      p?.race,
      driverId,
    );
    if (resolved) return resolved;
    if (p?.isUIEditorMode?.()) {
      const mock = this.ensureMockData();
      const first = mock.participants[0];
      return DriverResultsLookupHelper.resolveOverallRow(
        mock.participants,
        mock.race,
        first?.driver?.entity_id || "",
      );
    }
    return undefined;
  }

  get driverPredictionEvaluation(): DriverEvaluation | undefined {
    const p = this.parent();
    const driverId = DriverResultsLookupHelper.resolveDriverId(p);
    const evals: DriverEvaluation[] =
      p?.evaluationRecord?.driver_evaluations || [];
    if (!driverId || evals.length === 0) return undefined;
    return evals.find((e) => e.driver_id === driverId);
  }

  get scoreFormat(): string {
    const p = this.parent();
    const method =
      p?.race?.overall_scoring?.rankingMethod ??
      p?.race?.overallScoring?.rankingMethod;
    return getOverallScoreFormat(method);
  }

  formatGap(gap: number | null): string {
    return DriverResultsLookupHelper.formatGap(gap);
  }

  openOverallTrajectory(): void {
    const p = this.parent();
    const participants = p?.participants || [];
    const heats = p?.heats || [];
    const driverId = DriverResultsLookupHelper.resolveDriverId(p);
    const driver = DriverResultsLookupHelper.resolveDriverModel(
      participants,
      heats,
      driverId,
    );

    this.trajectoryDriverAName = driver?.nickname || driver?.name || "Driver";
    const liveIds = DriverResultsLookupHelper.resolveLiveEntityIds(
      driverId,
      driver,
      participants,
      heats,
    );
    this.trajectoryDriverALapTimes =
      TrajectoryReferenceHelper.getOverallLiveDriverLapTimes(heats, liveIds);
    this.trajectoryReferenceOptions =
      TrajectoryReferenceHelper.buildOverallReferenceOptions(
        participants,
        heats,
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
}
