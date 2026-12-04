import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  EloAuditRow,
  EloExplorerScope,
  EloPreviewEntrantRequest,
  EloPreviewResponse,
} from "@app/services/elo-explorer.service";

export interface SimulatorLineupEntry {
  key: string;
  kind: string;
  id: string;
  name: string;
  rating: number | null;
  provisional: boolean | null;
}

@Component({
  standalone: true,
  selector: "app-elo-simulator",
  templateUrl: "./elo-simulator.component.html",
  styleUrls: ["./elo-simulator.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class EloSimulatorComponent {
  rankings = input<EloAuditRow[]>([]);
  scope = input<EloExplorerScope>("overall");
  startRating = input<number>(1500);
  previewResult = input<EloPreviewResponse | null>(null);
  isCalculating = input<boolean>(false);
  initialLineup = input<SimulatorLineupEntry[] | null>(null);

  runPreview = output<EloPreviewEntrantRequest[]>();
  lineupChange = output<SimulatorLineupEntry[]>();

  lineup = signal<SimulatorLineupEntry[]>([]);
  selectedDriverKey = signal<string>("");
  customName = signal<string>("");
  customRating = signal<number>(1500);

  private lastAutoSeedKey = "";
  private restoredInitialLineup = false;

  constructor() {
    effect(
      () => {
        const rows = this.rankings();
        const sig = `${this.scope()}:${rows.length}:${rows[0]?.id || ""}`;
        const saved = this.initialLineup();
        if (!this.restoredInitialLineup && saved !== null && rows.length > 0) {
          this.restoredInitialLineup = true;
          const rowMap = new Set(rows.map((r) => `${r.kind}:${r.id}`));
          const valid = saved.filter(
            (e) => e.rating !== null || rowMap.has(e.key),
          );
          if (valid.length > 0 || saved.length === 0) {
            this.lastAutoSeedKey = sig;
            this.lineup.set(valid);
            this.emitPreview(valid);
          }
        } else if (
          this.lineup().length === 0 &&
          rows.length >= 2 &&
          sig !== this.lastAutoSeedKey
        ) {
          this.lastAutoSeedKey = sig;
          const seeded = rows.slice(0, Math.min(4, rows.length)).map((r) => ({
            key: `${r.kind}:${r.id}`,
            kind: r.kind,
            id: r.id,
            name: r.name,
            rating: null,
            provisional: null,
          }));
          this.lineup.set(seeded);
          this.emitPreview(seeded);
        }
        const avail = this.availableDrivers();
        const currentKey = this.selectedDriverKey();
        if (
          avail.length > 0 &&
          !avail.some((d) => `${d.kind}:${d.id}` === currentKey)
        ) {
          this.selectedDriverKey.set(`${avail[0].kind}:${avail[0].id}`);
        } else if (avail.length === 0 && currentKey) {
          this.selectedDriverKey.set("");
        }
      },
      { allowSignalWrites: true },
    );
  }

  readonly availableDrivers = computed(() => {
    const existing = new Set(this.lineup().map((e) => e.key));
    return this.rankings().filter((r) => !existing.has(`${r.kind}:${r.id}`));
  });

  readonly widestDriverLabel = computed(() => {
    let longest = "";
    for (const d of this.availableDrivers()) {
      const label = `${d.name} (${d.rating.toFixed(1)})`;
      if (label.length > longest.length) {
        longest = label;
      }
    }
    return longest;
  });

  addSelectedDriver(): void {
    const key = this.selectedDriverKey();
    if (!key) return;
    const found = this.rankings().find((r) => `${r.kind}:${r.id}` === key);
    if (!found) return;
    if (this.lineup().some((e) => e.key === key)) return;
    const next: SimulatorLineupEntry[] = [
      ...this.lineup(),
      {
        key,
        kind: found.kind,
        id: found.id,
        name: found.name,
        rating: null,
        provisional: null,
      },
    ];
    this.lineup.set(next);
    this.lineupChange.emit(next);
    const remaining = this.rankings().filter(
      (r) => !next.some((e) => e.key === `${r.kind}:${r.id}`),
    );
    this.selectedDriverKey.set(
      remaining.length > 0 ? `${remaining[0].kind}:${remaining[0].id}` : "",
    );
    this.emitPreview(next);
  }

  addCustomEntrant(): void {
    const name = (this.customName() || "").trim();
    if (!name) return;
    const id = `custom-${Date.now()}`;
    const rating = Number(this.customRating()) || this.startRating();
    const next: SimulatorLineupEntry[] = [
      ...this.lineup(),
      {
        key: `driver:${id}`,
        kind: "driver",
        id,
        name,
        rating,
        provisional: false,
      },
    ];
    this.lineup.set(next);
    this.lineupChange.emit(next);
    this.customName.set("");
    this.emitPreview(next);
  }

  removeEntrant(key: string): void {
    const next = this.lineup().filter((e) => e.key !== key);
    this.lineup.set(next);
    this.lineupChange.emit(next);
    this.emitPreview(next);
  }

  clearLineup(): void {
    this.lineup.set([]);
    this.lineupChange.emit([]);
    this.emitPreview([]);
  }

  formatSigned(value: number): string {
    const rounded = Math.round(value * 10) / 10;
    return `${rounded > 0 ? "+" : ""}${rounded.toFixed(1)}`;
  }

  private emitPreview(entries: SimulatorLineupEntry[]): void {
    this.runPreview.emit(
      entries.map((e) => ({
        kind: e.kind,
        id: e.id,
        name: e.name,
        rating: e.rating,
        provisional: e.provisional,
      })),
    );
  }
}
