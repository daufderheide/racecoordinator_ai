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
import { LiveDriverRating } from "@app/services/elo-rankings.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_ELO_TABLE_ROWS: LiveDriverRating[] = [
  {
    kind: "driver",
    id: "d1",
    name: "Alice",
    pre_race_position: 1,
    live_position: 1,
    pre_race_rating: 1520,
    live_rating: 1538,
    live_delta: 18,
    races: 12,
    wins: 6,
    last_change: 18,
    last_raced: Date.now(),
    provisional: false,
    in_current_race: true,
    group: 0,
    race_rank: 1,
    race_status: "RACING",
    heats_raced: 2,
    total_heats: 4,
    max_gain: 25,
    max_loss: -20,
    expected_rank: 1,
    matchups: [],
  },
  {
    kind: "driver",
    id: "d2",
    name: "Bob",
    pre_race_position: 2,
    live_position: 2,
    pre_race_rating: 1495,
    live_rating: 1482,
    live_delta: -13,
    races: 10,
    wins: 3,
    last_change: -13,
    last_raced: Date.now(),
    provisional: false,
    in_current_race: true,
    group: 0,
    race_rank: 2,
    race_status: "RACING",
    heats_raced: 2,
    total_heats: 4,
    max_gain: 20,
    max_loss: -24,
    expected_rank: 2,
    matchups: [],
  },
];

@Component({
  standalone: true,
  selector: "app-raceday-elo-table",
  templateUrl: "./raceday-elo-table.component.html",
  styleUrls: ["./raceday-elo-table.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayEloTableComponent implements OnInit {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  ngOnInit(): void {
    this.parent()?.ensureEloDataLoaded?.();
  }

  private flag(key: string, defaultVal = true): boolean {
    const v = this.widget()?.customSettings?.[key];
    return v === undefined ? defaultVal : v !== false;
  }

  get showPreRaceRating(): boolean {
    return this.flag("showPreRaceRating", true);
  }
  get showLiveRating(): boolean {
    return this.flag("showLiveRating", true);
  }
  get showDelta(): boolean {
    return this.flag("showDelta", true);
  }
  get showRaces(): boolean {
    return this.flag("showRaces", true);
  }
  get showWins(): boolean {
    return this.flag("showWins", true);
  }
  get showExpectedRank(): boolean {
    return this.flag("showExpectedRank", true);
  }

  get selectedDriverKey(): string {
    return this.parent()?.selectedEloDriverKey || "";
  }

  get rows(): LiveDriverRating[] {
    const p = this.parent();
    const rankings: LiveDriverRating[] = p?.eloRatingsData?.rankings || [];
    const scope = p?.eloScope === "team" ? "team" : "driver";
    const viewFilter = p?.eloViewFilter === "race" ? "race" : "all";
    const filtered = rankings.filter(
      (r) =>
        (r.kind || "driver") === scope &&
        (viewFilter === "all" || r.in_current_race),
    );
    if (filtered.length > 0) {
      return [...filtered].sort((a, b) => a.live_position - b.live_position);
    }
    return p?.isUIEditorMode?.() ? MOCK_ELO_TABLE_ROWS : [];
  }

  onSelectRow(row: LiveDriverRating): void {
    this.parent()?.setSelectedEloDriverKey?.(row.id);
  }
}
