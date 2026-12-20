import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { RacedayFormatUtils } from "@app/components/raceday/utils/raceday-format.utils";
import {
  carLabel,
  CarPickDialogComponent,
} from "@app/components/shared/car-pick-dialog/car-pick-dialog.component";
import { PreviewBadgeComponent } from "@app/components/shared/preview-badge/preview-badge.component";
import { Car } from "@app/models/car";
import { CarChoice, emptyCarChoice } from "@app/models/car-choice";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { getContrastColor } from "@app/utils/color.utils";

export interface SlotcarSwap {
  lane: number;
  carId: string;
}

interface LaneRow {
  lane: number;
  color: string;
  name: string;
  carId: string;
  carLabel: string;
}

/**
 * Race day "Slot Cars" (#1210): the coming heat, lane by lane, with the car
 * each racer will use. Clicking a lane opens the shared car picker in single
 * mode; between heats only, so a heat that ran keeps its car in the results.
 */
@Component({
  standalone: true,
  selector: "app-raceday-slotcars-dialog",
  templateUrl: "./raceday-slotcars-dialog.component.html",
  styleUrls: [
    "../../shared/car-pick-dialog/car-pick-dialog.component.css",
    "./raceday-slotcars-dialog.component.css",
  ],
  imports: [TranslatePipe, PreviewBadgeComponent, CarPickDialogComponent],
})
export class RacedaySlotcarsDialogComponent {
  /** Dark or light lane number, readable on any lane color. */
  protected readonly chipText = getContrastColor;

  private translation = inject(TranslationService, { optional: true });

  visible = input(false);
  heat = input<Heat | undefined>(undefined);
  track = input<Track | undefined>(undefined);
  cars = input<Car[]>([]);
  /** A heat is counting down, racing or paused: no swaps now. */
  locked = input(false);
  /** IROC (#1210): the cars stay in their lanes; rows are lanes, with the lane's car. */
  lanesMode = input(false);
  laneCars = input<(Car | undefined)[]>([]);
  /** Prefix for car pictures stored on the server ("/assets/…"). */
  serverUrl = input("");

  swap = output<SlotcarSwap>();
  close = output<void>();

  /** Lane currently being edited in the nested car picker, or null. */
  pickingLane = signal<number | null>(null);

  constructor() {
    effect(() => {
      if (!this.visible() || this.locked()) {
        this.pickingLane.set(null);
      }
    });
  }

  sortedCars = computed(() =>
    [...this.cars()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    ),
  );

  rows = computed<LaneRow[]>(() => {
    const lanes = this.lanesMode();
    const allCars = this.cars();
    return (this.heat()?.heatDrivers || [])
      .filter((hd) => lanes || !this.isEmptyLane(hd))
      .map((hd) => {
        // In lanes mode the lane's car right now: after a heat has run, its
        // own copy keeps the old car while a swap is for the next heats.
        const currentCar = lanes ? this.laneCars()[hd.laneIndex] : hd.car;
        const carId = currentCar?.entity_id || "";
        const resolved =
          allCars.find((c) => c.entity_id === carId) ?? currentCar;
        return {
          lane: hd.laneIndex,
          color: this.track()?.lanes?.[hd.laneIndex]?.background_color || "",
          name: this.isEmptyLane(hd) ? "" : this.racerName(hd),
          carId,
          carLabel: resolved ? carLabel(resolved) : "",
        };
      });
  });

  pickingRow = computed<LaneRow | null>(() => {
    const lane = this.pickingLane();
    return lane === null
      ? null
      : (this.rows().find((r) => r.lane === lane) ?? null);
  });

  pickingEntryName = computed(() => {
    const row = this.pickingRow();
    if (!row) return "";
    const lane = this.laneLabel(row.lane);
    return row.name ? `${lane} · ${row.name}` : lane;
  });

  pickingChoice = computed<CarChoice>(() => {
    const row = this.pickingRow();
    return row
      ? { carId: row.carId, carPerDriver: false, driverCars: {} }
      : emptyCarChoice();
  });

  /** Cars assigned to other lanes in the same heat: car id → racer/lane name. */
  pickingTakenBy = computed<Record<string, string>>(() => {
    const active = this.pickingRow();
    if (!active) return {};
    const taken: Record<string, string> = {};
    for (const r of this.rows()) {
      if (r.lane === active.lane || !r.carId) continue;
      taken[r.carId] ??= r.name || this.laneLabel(r.lane);
    }
    return taken;
  });

  label(car: Car): string {
    return carLabel(car);
  }

  openCarPick(row: LaneRow): void {
    if (this.locked()) return;
    this.pickingLane.set(row.lane);
  }

  onCarPicked(choice: CarChoice): void {
    const row = this.pickingRow();
    this.pickingLane.set(null);
    if (!row) return;
    this.onSwap(row, choice.carId || "");
  }

  onSwap(row: LaneRow, carId: string): void {
    if (this.locked() || (carId || "") === row.carId) return;
    this.swap.emit({ lane: row.lane, carId: carId || "" });
  }

  onClose(): void {
    this.pickingLane.set(null);
    this.close.emit();
  }

  private laneLabel(lane: number): string {
    return (
      this.translation?.translate("LCD_LANE", { lane: lane + 1 }) ||
      `Lane ${lane + 1}`
    );
  }

  private isEmptyLane(hd: DriverHeatData): boolean {
    return RacedayFormatUtils.isEmptyDriver(hd);
  }

  /** "Team (driver on the lane)" for a team, else the driver's name. */
  private racerName(hd: DriverHeatData): string {
    const team = hd.participant?.team;
    const driver = hd.actualDriver ?? hd.participant?.driver;
    if (team && driver && driver.name && driver.name !== team.name) {
      return `${team.name} (${driver.name})`;
    }
    return team?.name || driver?.name || "";
  }
}
