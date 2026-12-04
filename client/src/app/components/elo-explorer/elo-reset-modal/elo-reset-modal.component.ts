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
  EloExplorerScope,
  EloRaceScopeSummary,
  EloResetPayload,
  EloSeasonScopeSummary,
  EloSettingsPayload,
} from "@app/services/elo-explorer.service";

export type ResetMode = "now" | "custom" | "clear";

@Component({
  standalone: true,
  selector: "app-elo-reset-modal",
  templateUrl: "./elo-reset-modal.component.html",
  styleUrls: ["./elo-reset-modal.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class EloResetModalComponent {
  visible = input<boolean>(false);
  settings = input<EloSettingsPayload | null>(null);
  races = input<EloRaceScopeSummary[]>([]);
  seasons = input<EloSeasonScopeSummary[]>([]);
  defaultScope = input<EloExplorerScope>("overall");
  defaultDemo = input<boolean>(false);
  defaultRaceId = input<string | undefined>(undefined);
  defaultSeasonId = input<string | undefined>(undefined);
  isSubmitting = input<boolean>(false);

  cancelModal = output<void>();
  confirmReset = output<EloResetPayload>();

  targetScope = signal<"overall" | "race" | "season" | "demo" | "all">(
    "overall",
  );
  targetDemo = signal<boolean>(false);
  targetRaceId = signal<string>("");
  targetSeasonId = signal<string>("");
  resetMode = signal<ResetMode>("now");
  customDateTime = signal<string>("");

  constructor() {
    effect(
      () => {
        if (this.visible()) {
          const scope = this.defaultScope();
          const demo = this.defaultDemo();
          this.targetDemo.set(demo);
          if (scope === "overall" && demo) {
            this.targetScope.set("demo");
          } else {
            this.targetScope.set(scope);
          }
          const races = this.races();
          const seasons = this.seasons();
          this.targetRaceId.set(
            this.defaultRaceId() || (races.length > 0 ? races[0].race_id : ""),
          );
          this.targetSeasonId.set(
            this.defaultSeasonId() ||
              (seasons.length > 0 ? seasons[0].season_id : ""),
          );
          this.resetMode.set("now");
          this.customDateTime.set(this.formatDateTimeLocal(Date.now()));
        }
      },
      { allowSignalWrites: true },
    );
  }

  readonly activeResetEntries = computed(() => {
    const s = this.settings();
    if (!s) return [];
    const entries: {
      key: string;
      labelKey: string;
      name?: string;
      timestamp: number;
      payload: EloResetPayload;
    }[] = [];
    if (s.overall_reset_at > 0) {
      entries.push({
        key: "overall",
        labelKey: "ELO_EXPLORER_SCOPE_OVERALL",
        timestamp: s.overall_reset_at,
        payload: { scope: "overall", demo: false, action: "clear" },
      });
    }
    if (s.demo_reset_at > 0) {
      entries.push({
        key: "demo",
        labelKey: "ELO_BADGE_DEMO",
        timestamp: s.demo_reset_at,
        payload: { scope: "demo", demo: true, action: "clear" },
      });
    }
    const raceMap = s.race_reset_at || {};
    for (const [k, ts] of Object.entries(raceMap)) {
      if (ts > 0) {
        const isDemoKey = k.startsWith("demo:");
        const rawRaceId = isDemoKey ? k.slice(5) : k;
        const found = this.races().find((r) => r.race_id === rawRaceId);
        entries.push({
          key: `race:${k}`,
          labelKey: "ELO_EXPLORER_SCOPE_RACE",
          name: `${found?.race_name || rawRaceId}${isDemoKey ? " (Demo)" : ""}`,
          timestamp: ts,
          payload: {
            scope: "race",
            race_id: rawRaceId,
            demo: isDemoKey,
            action: "clear",
          },
        });
      }
    }
    const seasonMap = s.season_reset_at || {};
    for (const [sid, ts] of Object.entries(seasonMap)) {
      if (ts > 0) {
        const found = this.seasons().find((sn) => sn.season_id === sid);
        entries.push({
          key: `season:${sid}`,
          labelKey: "ELO_EXPLORER_SCOPE_SEASON",
          name: found?.season_name || sid,
          timestamp: ts,
          payload: { scope: "season", season_id: sid, action: "clear" },
        });
      }
    }
    return entries;
  });

  readonly canSubmit = computed(() => {
    if (this.isSubmitting()) return false;
    const scope = this.targetScope();
    if (scope === "race" && !this.targetRaceId()) return false;
    if (scope === "season" && !this.targetSeasonId()) return false;
    if (this.resetMode() === "custom") {
      const parsed = Date.parse(this.customDateTime());
      if (Number.isNaN(parsed) || parsed <= 0) return false;
    }
    return true;
  });

  onSubmit(): void {
    if (!this.canSubmit()) return;
    const scope = this.targetScope();
    const mode = this.resetMode();
    const payload: EloResetPayload = {
      scope,
      action: mode === "clear" ? "clear" : "reset",
      demo: scope === "demo" ? true : this.targetDemo(),
    };
    if (scope === "race") {
      payload.race_id = this.targetRaceId();
    } else if (scope === "season") {
      payload.season_id = this.targetSeasonId();
    }
    if (mode === "custom") {
      payload.timestamp = Date.parse(this.customDateTime());
    }
    this.confirmReset.emit(payload);
  }

  onClearSpecific(payload: EloResetPayload): void {
    if (this.isSubmitting()) return;
    this.confirmReset.emit(payload);
  }

  formatTimestamp(ts: number): string {
    if (!ts) return "--";
    return new Date(ts).toLocaleString();
  }

  private formatDateTimeLocal(ts: number): string {
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
