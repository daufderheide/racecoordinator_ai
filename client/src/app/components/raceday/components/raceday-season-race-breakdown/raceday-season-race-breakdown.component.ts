import { CommonModule, DecimalPipe } from "@angular/common";
import {
  Component,
  computed,
  input,
  OnInit,
  signal,
  ViewEncapsulation,
} from "@angular/core";
import { SeasonDriverResult, SeasonRaceRecord } from "@app/models/season";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

export interface BonusBreakdownEntry {
  key: string;
  labelKey: string;
  params?: { [key: string]: any };
  points: number;
}

const BONUS_BASE_LABELS: Record<string, string> = {
  fastest_lap: "SS_BONUS_FASTEST_LAP",
  fastest_lap_per_lane: "SS_BONUS_FASTEST_LAP_LANE",
  led_lap: "SS_BONUS_LED_LAP",
  most_laps_led: "SS_BONUS_MOST_LAPS_LED",
};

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
  imports: [CommonModule, DecimalPipe, LocalDatePipe, TranslatePipe],
})
export class RacedaySeasonRaceBreakdownComponent implements OnInit {
  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  expandedRaceKeys = signal<Set<string>>(new Set());
  expandedDriverKeys = signal<Set<string>>(new Set());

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
      return [...list].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    }
    return p?.isUIEditorMode?.() ? MOCK_SEASON_RACES : [];
  }

  getRaceKey(race: SeasonRaceRecord, idx: number): string {
    return `${race.race_id || "race"}_${race.timestamp || 0}_${idx}`;
  }

  isLiveRace(race: SeasonRaceRecord): boolean {
    return race?.race_id === "live_race" || race?.race_id === "live_event";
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

  isDriverExpanded(
    race: SeasonRaceRecord,
    idx: number,
    driverId: string,
  ): boolean {
    return this.expandedDriverKeys().has(
      `${this.getRaceKey(race, idx)}__${driverId}`,
    );
  }

  toggleDriverExpand(
    race: SeasonRaceRecord,
    idx: number,
    driverId: string,
  ): void {
    const key = `${this.getRaceKey(race, idx)}__${driverId}`;
    const next = new Set(this.expandedDriverKeys());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.expandedDriverKeys.set(next);
  }

  getOverallBonusEntries(res: SeasonDriverResult): BonusBreakdownEntry[] {
    return this.mapBonusBreakdown(res.overall_bonus_breakdown, "lane");
  }

  getHeatBonusEntries(res: SeasonDriverResult): BonusBreakdownEntry[] {
    return this.mapBonusBreakdown(res.heat_bonus_breakdown, "heat");
  }

  private mapBonusBreakdown(
    breakdown: Record<string, number> | undefined,
    scope: "lane" | "heat",
  ): BonusBreakdownEntry[] {
    if (!breakdown) return [];
    const entries: BonusBreakdownEntry[] = [];
    for (const [key, value] of Object.entries(breakdown)) {
      if (typeof value !== "number" || value <= 0) continue;
      entries.push(this.createBonusEntry(key, value, scope));
    }
    return entries.sort((a, b) => this.compareBonusEntries(a, b, scope));
  }

  private createBonusEntry(
    key: string,
    points: number,
    scope: "lane" | "heat",
  ): BonusBreakdownEntry {
    if (scope === "lane") {
      const laneMatch = key.match(/^fastest_lap_lane_(\d+)$/);
      if (laneMatch) {
        return {
          key,
          labelKey: "SS_BONUS_FASTEST_LAP_LANE_NUM",
          params: { lane: laneMatch[1] },
          points,
        };
      }
    } else {
      const heatPatterns: [RegExp, string][] = [
        [/^fastest_lap_heat_(\d+)$/, "SS_BONUS_FASTEST_LAP_HEAT_NUM"],
        [/^led_lap_heat_(\d+)$/, "SS_BONUS_LED_LAP_HEAT_NUM"],
        [/^most_laps_led_heat_(\d+)$/, "SS_BONUS_MOST_LAPS_LED_HEAT_NUM"],
      ];
      for (const [pattern, labelKey] of heatPatterns) {
        const match = key.match(pattern);
        if (match) {
          return { key, labelKey, params: { heat: match[1] }, points };
        }
      }
    }
    return { key, labelKey: BONUS_BASE_LABELS[key] || key, points };
  }

  private compareBonusEntries(
    a: BonusBreakdownEntry,
    b: BonusBreakdownEntry,
    scope: "lane" | "heat",
  ): number {
    if (scope === "heat") {
      const aHeat = Number(a.params?.["heat"] ?? 0);
      const bHeat = Number(b.params?.["heat"] ?? 0);
      if (aHeat !== bHeat) return aHeat - bHeat;
    }
    if (b.points !== a.points) return b.points - a.points;
    if (scope === "lane") {
      const aLane = Number(a.params?.["lane"] ?? 0);
      const bLane = Number(b.params?.["lane"] ?? 0);
      if (aLane !== bLane) return aLane - bLane;
    }
    return a.key.localeCompare(b.key);
  }
}
