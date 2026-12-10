import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  Inject,
  inject,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { Router } from "@angular/router";
import { Subscription } from "rxjs";
import { debounceTime } from "rxjs/operators";
import { BrowserNavigationComponent } from "@app/components/shared/browser-navigation/browser-navigation.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import {
  EloRankingsService,
  HeadToHeadMatchup,
  LiveDriverRating,
  LiveRatingsResponse,
} from "@app/services/elo-rankings.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";

import { EloHistoryGraphComponent } from "./elo-history-graph/elo-history-graph.component";

export type EloSortColumn =
  | "live_position"
  | "name"
  | "live_rating"
  | "live_delta"
  | "max_gain"
  | "races";

export type EloRatingScope = "overall" | "race";

@Component({
  standalone: true,
  selector: "app-default-elo-rankings",
  templateUrl: "./default-elo-rankings.component.html",
  styleUrls: ["./default-elo-rankings.component.css"],
  imports: [
    CommonModule,
    TranslatePipe,
    BrowserNavigationComponent,
    EloHistoryGraphComponent,
  ],
})
export class DefaultEloRankingsComponent implements OnInit, OnDestroy {
  ratingsData: LiveRatingsResponse | null = null;
  isLoading = true;
  ratingScope: EloRatingScope = "overall";
  viewFilter: "all" | "race" = "all";
  cachedOverallAllCount: number | null = null;
  cachedRaceAllCount: number | null = null;
  sortColumn: EloSortColumn = "live_position";
  sortDirection: "ascending" | "descending" = "ascending";
  sortAnnouncement = "";

  expandedKeys = new Set<string>();
  recentlyFinishedKeys = new Set<string>();

  private previousStatuses = new Map<string, string>();
  private lastHeatFinishedSignature = "";
  private lastRaceId: string | null = null;
  private subscriptions = new Subscription();
  private flashTimeouts = new Map<string, ReturnType<typeof setTimeout>>();
  private helpLinkService = inject(HelpLinkService, { optional: true });
  private router = inject(Router, { optional: true });

  constructor(
    @Inject(RaceConnectionService)
    protected raceConnectionService: RaceConnectionService,
    @Inject(RaceService) protected raceService: RaceService,
    @Inject(TranslationService)
    protected translationService: TranslationService,
    @Inject(EloRankingsService)
    protected eloRankingsService: EloRankingsService,
    @Inject(ChangeDetectorRef) protected cdr: ChangeDetectorRef,
  ) {}

  openHelpCenter(): void {
    this.helpLinkService?.openHelp("elo-rankings");
  }

  openExplorer(): void {
    const scope = this.ratingScope === "race" ? "race" : "overall";
    const raceId = this.ratingsData?.race_id;
    this.router?.navigate(["/elo-explorer"], {
      queryParams: scope === "race" && raceId ? { scope, raceId } : { scope },
    });
  }

  ngOnInit(): void {
    if (typeof this.raceConnectionService?.connect === "function") {
      this.raceConnectionService.connect();
    }

    this.subscribeToRaceEvents();
    this.loadRatings();
  }

  ngOnDestroy(): void {
    if (typeof this.raceConnectionService?.disconnect === "function") {
      this.raceConnectionService.disconnect();
    }
    this.subscriptions.unsubscribe();
    this.flashTimeouts.forEach((t) => clearTimeout(t));
    this.flashTimeouts.clear();
  }

  @HostListener("window:pagehide")
  onPageHide(): void {
    if (typeof this.raceConnectionService?.disconnect === "function") {
      this.raceConnectionService.disconnect();
    }
  }

  private subscribeToRaceEvents(): void {
    if (this.raceConnectionService?.raceState$) {
      this.subscriptions.add(
        this.raceConnectionService.raceState$.subscribe((state) => {
          this.loadRatings();
          if (state === RaceState.RACE_OVER) {
            // Re-fetch once more after RaceOver finishes saving history.
            const t = setTimeout(() => this.loadRatings(), 400);
            this.flashTimeouts.set("__race_over_sync", t);
          }
        }),
      );
    }

    if (this.raceConnectionService?.overallStandingsUpdate$) {
      this.subscriptions.add(
        this.raceConnectionService.overallStandingsUpdate$
          .pipe(debounceTime(250))
          .subscribe(() => {
            this.loadRatings();
          }),
      );
    }

    if (this.raceService?.currentHeat$) {
      this.subscriptions.add(
        this.raceService.currentHeat$.subscribe((heat) => {
          const sig = (heat?.heatDrivers || [])
            .map((d) => `${d?.objectId}:${Boolean(d?.isFinished)}`)
            .join("|");
          if (sig && sig !== this.lastHeatFinishedSignature) {
            const hadPrev = this.lastHeatFinishedSignature.length > 0;
            this.lastHeatFinishedSignature = sig;
            if (hadPrev) {
              this.loadRatings();
            }
          }
        }),
      );
    }

    if (this.raceService?.selectedRace$) {
      this.subscriptions.add(
        this.raceService.selectedRace$.subscribe(() => {
          this.cachedOverallAllCount = null;
          this.cachedRaceAllCount = null;
          this.loadRatings(true);
        }),
      );
    }
  }

  loadRatings(resetTransitions = false): void {
    const race =
      typeof this.raceService?.getRace === "function"
        ? this.raceService.getRace()
        : null;
    // A demo race shows the demo ranking, clearly marked; a real race the real one (#1252).
    const isDemo = Boolean((race as any)?.is_demo);
    const expectedScope = this.ratingScope;
    const raceId =
      expectedScope === "race"
        ? (race as any)?.entity_id || this.ratingsData?.race_id
        : undefined;

    this.eloRankingsService.getLiveRatings(isDemo, raceId).subscribe((data) => {
      if (this.ratingScope !== expectedScope) {
        return;
      }
      if (data) {
        const incomingRaceId = data.race_id || null;
        if (
          resetTransitions ||
          (this.lastRaceId &&
            incomingRaceId &&
            this.lastRaceId !== incomingRaceId)
        ) {
          this.previousStatuses.clear();
        }
        if (this.lastRaceId !== incomingRaceId) {
          this.cachedOverallAllCount = null;
          this.cachedRaceAllCount = null;
        }
        this.lastRaceId = incomingRaceId;
        this.detectFinishedTransitions(data.rankings || []);
        this.ratingsData = data;
        if (expectedScope === "overall") {
          this.cachedOverallAllCount = (data.rankings || []).length;
        } else {
          this.cachedRaceAllCount = (data.rankings || []).length;
        }
        if (!data.active_race) {
          this.ratingScope = "overall";
          this.viewFilter = "all";
        }
      }
      this.isLoading = false;
      this.cdr.markForCheck();
    });
  }

  private detectFinishedTransitions(rows: LiveDriverRating[]): void {
    for (const row of rows) {
      const key = this.getRowKey(row);
      const prev = this.previousStatuses.get(key);
      if (
        prev &&
        prev !== "FINISHED" &&
        row.race_status === "FINISHED" &&
        row.in_current_race
      ) {
        this.recentlyFinishedKeys.add(key);
        const existing = this.flashTimeouts.get(key);
        if (existing) {
          clearTimeout(existing);
        }
        const timer = setTimeout(() => {
          this.recentlyFinishedKeys.delete(key);
          this.flashTimeouts.delete(key);
          this.cdr.markForCheck();
        }, 2500);
        this.flashTimeouts.set(key, timer);
      }
      this.previousStatuses.set(key, row.race_status);
    }
  }

  getRowKey(row: LiveDriverRating): string {
    return `${row.kind}:${row.id}`;
  }

  get displayedRows(): LiveDriverRating[] {
    const rows = this.ratingsData?.rankings || [];
    const filtered =
      this.viewFilter === "race"
        ? rows.filter((r) => r.in_current_race)
        : [...rows];

    const factor = this.sortDirection === "ascending" ? 1 : -1;
    const collator = new Intl.Collator(undefined, {
      numeric: true,
      sensitivity: "base",
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      switch (this.sortColumn) {
        case "live_position":
          cmp = a.live_position - b.live_position;
          break;
        case "name":
          cmp = collator.compare(a.name || "", b.name || "");
          break;
        case "live_rating":
          cmp = a.live_rating - b.live_rating;
          break;
        case "live_delta":
          cmp =
            (a.in_current_race ? a.live_delta : -999999) -
            (b.in_current_race ? b.live_delta : -999999);
          break;
        case "max_gain":
          cmp =
            (a.in_current_race ? a.max_gain : -999999) -
            (b.in_current_race ? b.max_gain : -999999);
          break;
        case "races":
          cmp = a.races - b.races;
          break;
      }
      if (cmp !== 0) {
        return cmp * factor;
      }
      return a.live_position - b.live_position;
    });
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
    const racers = this.activeRaceParticipants.filter((r) => r.live_delta > 0);
    if (racers.length === 0) return null;
    return racers.reduce((best, cur) =>
      cur.live_delta > best.live_delta ? cur : best,
    );
  }

  get leaderDriver(): LiveDriverRating | null {
    const rows = this.ratingsData?.rankings || [];
    return rows.length > 0 ? rows[0] : null;
  }

  get hasAnyExpandableMatchups(): boolean {
    return this.displayedRows.some((r) => r.matchups && r.matchups.length > 0);
  }

  get hasGraphData(): boolean {
    return this.displayedRows.some((r) => (r.history?.length || 0) > 0);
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

  setViewFilter(filter: "all" | "race"): void {
    this.viewFilter = filter;
  }

  setActiveTab(scope: EloRatingScope, filter: "all" | "race"): void {
    const scopeChanged = this.ratingScope !== scope;
    this.ratingScope = scope;
    this.viewFilter = filter;
    if (scopeChanged) {
      this.previousStatuses.clear();
      this.loadRatings(true);
    }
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
    const label = this.translationService.translate(labelKey);
    const dir = this.translationService.translate(
      this.sortDirection === "ascending" ? "ELO_SORT_ASC" : "ELO_SORT_DESC",
    );
    this.sortAnnouncement = `${label}: ${dir}`;
  }

  getAriaSort(column: EloSortColumn): "ascending" | "descending" | null {
    return this.sortColumn === column ? this.sortDirection : null;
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

  isRecentlyFinished(row: LiveDriverRating): boolean {
    return this.recentlyFinishedKeys.has(this.getRowKey(row));
  }

  getRankChange(row: LiveDriverRating): number {
    if (
      !row.in_current_race ||
      !this.ratingsData?.has_started ||
      !this.ratingsData?.counts_for_rankings
    ) {
      return 0;
    }
    return row.pre_race_position - row.live_position;
  }

  formatDelta(val: number | undefined | null): string {
    if (val === undefined || val === null) return "0.0";
    const fixed = val.toFixed(1);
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

  getRaceStateBannerKey(state: string | undefined): string {
    switch (state) {
      case "RACE_OVER":
        return "ELO_STATE_FINAL";
      case "HEAT_OVER":
        return "ELO_STATE_HEAT_OVER";
      case "RACING":
      case "STARTING":
      case "PAUSED":
        return "ELO_STATE_LIVE";
      default:
        return "ELO_STATE_PRE_RACE";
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
