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
  HeadToHeadMatchup,
  LiveDriverRating,
} from "@app/services/elo-rankings.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_MATCHUPS: HeadToHeadMatchup[] = [
  {
    opponent_id: "d2",
    opponent_name: "Bob",
    opponent_kind: "driver",
    opponent_rating: 1495,
    opponent_race_rank: 2,
    opponent_status: "RACING",
    win_probability: 0.54,
    gain_on_win: 14.7,
    loss_on_loss: -17.3,
    draw_delta: -1.3,
    live_delta: 14.7,
    outcome: "AHEAD",
  },
];

@Component({
  standalone: true,
  selector: "app-raceday-elo-matchups",
  templateUrl: "./raceday-elo-matchups.component.html",
  styleUrls: ["./raceday-elo-matchups.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayEloMatchupsComponent implements OnInit {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  ngOnInit(): void {
    this.parent()?.ensureEloDataLoaded?.();
  }

  get selectedDriver(): LiveDriverRating | null {
    const p = this.parent();
    const rankings: LiveDriverRating[] = p?.eloRatingsData?.rankings || [];
    const scope = p?.eloScope === "team" ? "team" : "driver";
    const scoped = rankings.filter((r) => (r.kind || "driver") === scope);
    if (scoped.length === 0) return null;
    const key = p?.selectedEloDriverKey;
    return (
      (key ? scoped.find((r) => r.id === key) : undefined) ||
      scoped.find((r) => r.in_current_race) ||
      scoped[0]
    );
  }

  get matchups(): HeadToHeadMatchup[] {
    const drv = this.selectedDriver;
    if (drv && drv.matchups && drv.matchups.length > 0) {
      return drv.matchups;
    }
    return this.parent()?.isUIEditorMode?.() ? MOCK_MATCHUPS : [];
  }
}
