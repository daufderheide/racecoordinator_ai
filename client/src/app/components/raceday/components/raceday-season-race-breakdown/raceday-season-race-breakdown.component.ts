import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  input,
  OnInit,
  signal,
  ViewEncapsulation,
} from "@angular/core";
import { SeasonRaceRecord } from "@app/models/season";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

const MOCK_SEASON_RACES: SeasonRaceRecord[] = [
  {
    race_id: "r1",
    race_name: "Opening GP",
    timestamp: 1700000000000,
    is_demo: false,
    driver_results: [
      {
        driver_id: "d1",
        driver_name: "Mario",
        overall_rank: 1,
        overall_points: 25,
        overall_bonus_points: 2,
        heat_points: 10,
        heat_bonus_points: 0,
        total_points: 37,
      },
      {
        driver_id: "d2",
        driver_name: "Luigi",
        overall_rank: 2,
        overall_points: 18,
        overall_bonus_points: 0,
        heat_points: 8,
        heat_bonus_points: 0,
        total_points: 26,
      },
    ],
  },
];

@Component({
  standalone: true,
  selector: "app-raceday-season-race-breakdown",
  templateUrl: "./raceday-season-race-breakdown.component.html",
  styleUrls: ["./raceday-season-race-breakdown.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedaySeasonRaceBreakdownComponent implements OnInit {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  expandedRaceKeys = signal<Set<string>>(new Set());

  effectiveBackgroundColor = computed(() =>
    resolveWidgetBackgroundColor(this.widget()),
  );

  ngOnInit(): void {
    this.parent()?.ensureSeasonDataLoaded?.();
  }

  get races(): SeasonRaceRecord[] {
    const p = this.parent();
    const list: SeasonRaceRecord[] = p?.seasonData?.races || [];
    if (list.length > 0) {
      return [...list].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
    return p?.isUIEditorMode?.() ? MOCK_SEASON_RACES : [];
  }

  getRaceKey(race: SeasonRaceRecord, idx: number): string {
    return `${race.race_id || "race"}_${race.timestamp || 0}_${idx}`;
  }

  isExpanded(race: SeasonRaceRecord, idx: number): boolean {
    return this.expandedRaceKeys().has(this.getRaceKey(race, idx));
  }

  toggleExpand(race: SeasonRaceRecord, idx: number): void {
    const key = this.getRaceKey(race, idx);
    const next = new Set(this.expandedRaceKeys());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.expandedRaceKeys.set(next);
  }
}
