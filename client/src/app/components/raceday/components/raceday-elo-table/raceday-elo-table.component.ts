import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  ViewEncapsulation,
} from "@angular/core";
import { EloRatingScope } from "@app/components/raceday/helpers/raceday-window-context.helper";
import { AbsoluteWidgetNode } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  HeadToHeadMatchup,
  LiveDriverRating,
  LiveRatingsResponse,
} from "@app/services/elo-rankings.service";
import { TranslationService } from "@app/services/translation.service";
import { resolveWidgetBackgroundColor } from "@app/utils/widget-style.utils";

export type EloSortColumn =
  | "live_position"
  | "name"
  | "live_rating"
  | "live_delta"
  | "max_gain"
  | "races";

const MOCK_ELO_MATCHUPS: HeadToHeadMatchup[] = [
  {
    opponent_id: "d2",
    opponent_name: "Bob",
    opponent_kind: "driver",
    opponent_rating: 1495,
    opponent_race_rank: 2,
    opponent_status: "RACING",
    win_probability: 0.55,
    gain_on_win: 14.4,
    loss_on_loss: -17.6,
    draw_delta: -1.6,
    live_delta: 0,
    outcome: "PENDING",
  },
];

const MOCK_ELO_RESPONSE: LiveRatingsResponse = {
  active_race: true,
  race_id: "mock_race",
  race_name: "Lap Based",
  race_state: "PRE_RACE",
  is_demo: false,
  counts_for_rankings: false,
  has_started: false,
  k_factor: 32,
  start_rating: 1500,
  provisional_races: 5,
  provisional_multiplier: 2,
  rankings: [
    {
      kind: "driver",
      id: "d1",
      name: "D1",
      pre_race_position: 1,
      live_position: 1,
      pre_race_rating: 1533.3,
      live_rating: 1533.3,
      live_delta: 0,
      races: 4,
      wins: 2,
      last_change: 18.0,
      last_raced: Date.now(),
      provisional: true,
      in_current_race: true,
      group: 0,
      race_rank: 1,
      race_status: "PRE_RACE",
      heats_raced: 0,
      total_heats: 4,
      max_gain: 28.6,
      max_loss: -35.4,
      expected_rank: 5.0,
      matchups: MOCK_ELO_MATCHUPS,
    },
    {
      kind: "driver",
      id: "d2",
      name: "Bob",
      pre_race_position: 2,
      live_position: 2,
      pre_race_rating: 1495.0,
      live_rating: 1495.0,
      live_delta: 0,
      races: 3,
      wins: 1,
      last_change: -12.4,
      last_raced: Date.now(),
      provisional: false,
      in_current_race: true,
      group: 0,
      race_rank: 2,
      race_status: "PRE_RACE",
      heats_raced: 0,
      total_heats: 4,
      max_gain: 32.7,
      max_loss: -31.3,
      expected_rank: 5.6,
      matchups: [],
    },
  ],
};

@Component({
  standalone: true,
  selector: "app-raceday-elo-table",
  templateUrl: "./raceday-elo-table.component.html",
  styleUrls: ["./raceday-elo-table.component.css"],
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, TranslatePipe],
})
export class RacedayEloTableComponent implements OnInit {
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });

  widget = input<AbsoluteWidgetNode | null>(null);
  parent = input<any>(undefined);

  sortColumn: EloSortColumn = "live_position";
  sortDirection: "ascending" | "descending" = "ascending";
  sortAnnouncement = "";
  expandedKeys = new Set<string>();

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
  get showStakes(): boolean {
    return this.flag("showStakes", true);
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

  get columnCount(): number {
    return (
      2 +
      (this.showLiveRating ? 1 : 0) +
      (this.showDelta ? 1 : 0) +
      (this.showStakes ? 1 : 0) +
      (this.showRaces ? 1 : 0)
    );
  }

  get ratingsData(): LiveRatingsResponse | null {
    const p = this.parent();
    if (p?.eloRatingsData) {
      return p.eloRatingsData;
    }
    return p?.isUIEditorMode?.() ? MOCK_ELO_RESPONSE : null;
  }

  get ratingScope(): EloRatingScope {
    return this.parent()?.eloRatingScope === "race" ? "race" : "overall";
  }

  get viewFilter(): "all" | "race" {
    return this.parent()?.eloViewFilter === "race" ? "race" : "all";
  }

  get selectedDriverKey(): string {
    return this.parent()?.selectedEloDriverKey || "";
  }

  get cachedOverallAllCount(): number | null {
    const p = this.parent();
    if (
      p?.cachedOverallAllCount !== undefined &&
      p?.cachedOverallAllCount !== null
    ) {
      return p.cachedOverallAllCount;
    }
    return this.ratingScope === "overall" && this.ratingsData?.rankings
      ? this.ratingsData.rankings.length
      : null;
  }

  get cachedRaceAllCount(): number | null {
    const p = this.parent();
    if (p?.cachedRaceAllCount !== undefined && p?.cachedRaceAllCount !== null) {
      return p.cachedRaceAllCount;
    }
    return this.ratingScope === "race" && this.ratingsData?.rankings
      ? this.ratingsData.rankings.length
      : null;
  }

  get rows(): LiveDriverRating[] {
    return this.displayedRows;
  }

  get displayedRows(): LiveDriverRating[] {
    const rankings = this.ratingsData?.rankings || [];
    const teamOnly = this.parent()?.eloScope === "team";
    const viewFilter = this.viewFilter;
    const filtered = rankings.filter(
      (r) =>
        (!teamOnly || (r.kind || "driver") === "team") &&
        (viewFilter === "all" || r.in_current_race),
    );
    const collator = new Intl.Collator(undefined, {
      numeric: true,
      sensitivity: "base",
    });
    const factor = this.sortDirection === "ascending" ? 1 : -1;
    return filtered.sort((a, b) => this.compareRows(a, b, factor, collator));
  }

  private compareRows(
    a: LiveDriverRating,
    b: LiveDriverRating,
    factor: number,
    collator: Intl.Collator,
  ): number {
    let cmp = 0;
    switch (this.sortColumn) {
      case "live_position":
        cmp = (a.live_position ?? 0) - (b.live_position ?? 0);
        break;
      case "name":
        cmp = collator.compare(a.name || "", b.name || "");
        break;
      case "live_rating":
        cmp = (a.live_rating ?? 0) - (b.live_rating ?? 0);
        break;
      case "live_delta":
        cmp =
          (a.in_current_race ? (a.live_delta ?? 0) : -999999) -
          (b.in_current_race ? (b.live_delta ?? 0) : -999999);
        break;
      case "max_gain":
        cmp =
          (a.in_current_race ? (a.max_gain ?? 0) : -999999) -
          (b.in_current_race ? (b.max_gain ?? 0) : -999999);
        break;
      case "races":
        cmp = (a.races ?? 0) - (b.races ?? 0);
        break;
    }
    return cmp !== 0
      ? cmp * factor
      : (a.live_position ?? 0) - (b.live_position ?? 0);
  }

  get activeRaceParticipants(): LiveDriverRating[] {
    return (this.ratingsData?.rankings || []).filter((r) => r.in_current_race);
  }

  get finishedParticipantCount(): number {
    return this.activeRaceParticipants.filter(
      (r) => r.race_status === "FINISHED",
    ).length;
  }

  get topGainer(): LiveDriverRating | null {
    const racers = this.activeRaceParticipants.filter(
      (r) => (r.live_delta ?? 0) > 0,
    );
    if (racers.length === 0) return null;
    return racers.reduce((best, cur) =>
      (cur.live_delta ?? 0) > (best.live_delta ?? 0) ? cur : best,
    );
  }

  get leaderDriver(): LiveDriverRating | null {
    const list = this.ratingsData?.rankings || [];
    return list.length > 0 ? list[0] : null;
  }

  get hasAnyExpandableMatchups(): boolean {
    return this.displayedRows.some((r) => r.matchups && r.matchups.length > 0);
  }

  get allExpanded(): boolean {
    const expandable = this.displayedRows.filter(
      (r) => r.matchups && r.matchups.length > 0,
    );
    return (
      expandable.length > 0 &&
      expandable.every((r) => this.expandedKeys.has(this.getRowKey(r)))
    );
  }

  setActiveTab(scope: EloRatingScope, filter: "all" | "race"): void {
    const p = this.parent();
    p?.setEloViewFilter?.(filter);
    p?.setEloRatingScope?.(scope);
  }

  isTabActive(scope: EloRatingScope, filter: "all" | "race"): boolean {
    return this.ratingScope === scope && this.viewFilter === filter;
  }

  sortBy(column: EloSortColumn, labelKey: string): void {
    if (this.sortColumn === column) {
      this.sortDirection =
        this.sortDirection === "ascending" ? "descending" : "ascending";
    } else {
      this.sortColumn = column;
      this.sortDirection =
        column === "live_rating" ||
        column === "live_delta" ||
        column === "max_gain" ||
        column === "races"
          ? "descending"
          : "ascending";
    }
    const label = this.translationService?.translate?.(labelKey) || labelKey;
    const dir =
      this.translationService?.translate?.(
        this.sortDirection === "ascending" ? "ELO_SORT_ASC" : "ELO_SORT_DESC",
      ) || this.sortDirection;
    this.sortAnnouncement = `${label}: ${dir}`;
  }

  getAriaSort(column: EloSortColumn): "ascending" | "descending" | null {
    return this.sortColumn === column ? this.sortDirection : null;
  }

  getRowKey(row: LiveDriverRating): string {
    return `${row.kind || "driver"}:${row.id}`;
  }

  onSelectRow(row: LiveDriverRating): void {
    this.parent()?.setSelectedEloDriverKey?.(row.id);
  }

  toggleRow(row: LiveDriverRating): void {
    if (!row.matchups || row.matchups.length === 0) return;
    const key = this.getRowKey(row);
    if (this.expandedKeys.has(key)) {
      this.expandedKeys.delete(key);
    } else {
      this.expandedKeys.add(key);
    }
  }

  toggleExpandAll(): void {
    if (this.allExpanded) {
      this.expandedKeys.clear();
      return;
    }
    for (const r of this.displayedRows) {
      if (r.matchups && r.matchups.length > 0) {
        this.expandedKeys.add(this.getRowKey(r));
      }
    }
  }

  isExpanded(row: LiveDriverRating): boolean {
    return this.expandedKeys.has(this.getRowKey(row));
  }

  getRankChange(row: LiveDriverRating): number {
    if (
      !row.in_current_race ||
      !this.ratingsData?.has_started ||
      !this.ratingsData?.counts_for_rankings
    ) {
      return 0;
    }
    return (row.pre_race_position ?? 0) - (row.live_position ?? 0);
  }

  formatRating(val: number | undefined | null): string {
    return Number(val ?? 0).toFixed(1);
  }

  get kFactor(): number {
    return this.ratingsData?.k_factor ?? 32;
  }

  get startRatingValue(): number {
    return this.ratingsData?.start_rating ?? 1500;
  }

  hasPrevChange(row: LiveDriverRating): boolean {
    return (row.races ?? 0) > 0 && (row.last_change ?? 0) !== 0;
  }

  formatDelta(val: number | undefined | null): string {
    if (val === undefined || val === null) return "0.0";
    const fixed = Number(val).toFixed(1);
    return val > 0 ? `+${fixed}` : fixed;
  }

  formatWinProb(prob: number | undefined | null): string {
    if (prob === undefined || prob === null) return "--%";
    return `${Math.round(prob * 100)}%`;
  }

  getRaceStatusLabelKey(status: string): string {
    switch (status) {
      case "FINISHED":
        return "ELO_STATUS_FINISHED";
      case "RACING":
        return "ELO_STATUS_RACING";
      case "PRE_RACE":
        return "ELO_STATUS_PRE_RACE";
      default:
        return "";
    }
  }

  getOutcomeLabelKey(outcome: string): string {
    switch (outcome) {
      case "WON":
        return "ELO_OUTCOME_WON";
      case "LOST":
        return "ELO_OUTCOME_LOST";
      case "DRAW":
        return "ELO_OUTCOME_DRAW";
      case "AHEAD":
        return "ELO_OUTCOME_AHEAD";
      case "BEHIND":
        return "ELO_OUTCOME_BEHIND";
      case "TIED":
        return "ELO_OUTCOME_TIED";
      default:
        return "ELO_OUTCOME_PENDING";
    }
  }

  isPositiveOutcome(m: HeadToHeadMatchup): boolean {
    return m.outcome === "WON" || m.outcome === "AHEAD";
  }

  isNegativeOutcome(m: HeadToHeadMatchup): boolean {
    return m.outcome === "LOST" || m.outcome === "BEHIND";
  }
}
