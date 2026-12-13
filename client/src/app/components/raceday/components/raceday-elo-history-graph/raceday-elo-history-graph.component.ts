import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  input,
  OnInit,
  ViewEncapsulation,
} from "@angular/core";
import { EloHistoryGraphComponent } from "@app/components/elo-rankings/elo-history-graph/elo-history-graph.component";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { LiveDriverRating } from "@app/services/elo-rankings.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_ELO_ROWS: LiveDriverRating[] = [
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
    history: [
      {
        timestamp: 1700000000000,
        race_id: "r1",
        race_name: "Race 1",
        rating: 1500,
      },
      {
        timestamp: 1700086400000,
        race_id: "r2",
        race_name: "Race 2",
        rating: 1520,
      },
      {
        timestamp: 1700172800000,
        race_id: "r3",
        race_name: "Race 3",
        rating: 1538,
        is_live: true,
      },
    ],
  },
];

@Component({
  standalone: true,
  selector: "app-raceday-elo-history-graph-widget",
  templateUrl: "./raceday-elo-history-graph.component.html",
  styleUrls: ["./raceday-elo-history-graph.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe, EloHistoryGraphComponent],
})
export class RacedayEloHistoryGraphWidgetComponent implements OnInit {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  ngOnInit(): void {
    this.parent()?.ensureEloDataLoaded?.();
  }

  get rows(): LiveDriverRating[] {
    const p = this.parent();
    const rankings: LiveDriverRating[] = p?.eloRatingsData?.rankings || [];
    const teamOnly = p?.eloScope === "team";
    const filtered = rankings.filter(
      (r) => !teamOnly || (r.kind || "driver") === "team",
    );
    if (filtered.length > 0) return filtered;
    return p?.isUIEditorMode?.() ? MOCK_ELO_ROWS : [];
  }

  get ratingScope(): "overall" | "race" {
    return this.parent()?.eloRatingScope === "race" ? "race" : "overall";
  }

  get raceName(): string | undefined {
    return this.parent()?.eloRatingsData?.race_name;
  }

  get focusedKeys(): string[] | null {
    const key = this.parent()?.selectedEloDriverKey;
    return key ? [`${this.parent()?.eloScope || "driver"}:${key}`] : null;
  }

  get viewFilter(): "all" | "race" {
    return this.parent()?.eloViewFilter === "race" ? "race" : "all";
  }

  get startRating(): number {
    return this.parent()?.eloRatingsData?.start_rating ?? 1500;
  }
}
