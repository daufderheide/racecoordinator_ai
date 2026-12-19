import { inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { catchError, of } from "rxjs";
import { DataService } from "@app/data.service";
import { CarStatRow } from "@app/models/car-stats";
import {
  EloRankingsService,
  LiveDriverRating,
} from "@app/services/elo-rankings.service";

import {
  OverviewCard,
  OverviewFilter,
  OverviewSort,
} from "./entity-overview.component";

/** inject() that gives null instead of throwing (e.g. in unit tests). */
function safeInject<T>(token: new (...args: any[]) => T): T | null {
  try {
    return inject(token, { optional: true });
  } catch {
    return null;
  }
}

/** What an editor gives its overview. */
export interface EditorOverviewHooks {
  /** Opens one item in the editor. */
  select: (id: string) => void;
  /** Starts a new item in the editor. */
  add: () => void;
  /** The cards, built from the editor's lists. */
  cards: (o: EditorOverview) => OverviewCard[];
  /** A key that changes when the lists change (keeps the cards stable). */
  signature: () => string;
  /** Called after ratings or stats arrive (change detection). */
  changed?: () => void;
  /** Filter chips (labels, classes). */
  filters?: () => OverviewFilter[];
  /** Sort choices. */
  sorts?: OverviewSort[];
}

/**
 * Every record editor with an overview (Teams, Slotcars, Tracks, Race formats, Events,
 * Seasons) opens on an overview of all its records; a card opens the editor. Deep links (?id=…, ?isNew, ?edit) still open the editor straight
 * away. Holds the ELO ratings and car stats shown on the cards.
 */
export class EditorOverview {
  show: boolean;
  ratings: LiveDriverRating[] = [];
  carStats: CarStatRow[] = [];
  private cache: { key: string; cards: OverviewCard[] } | null = null;

  /**
   * Call from a field initializer (needs the injector). `ratings` loads the
   * ELO ratings (drivers, teams), `carStats` races and best laps per car.
   */
  constructor(
    private readonly hooks: EditorOverviewHooks,
    opts: { ratings?: boolean; carStats?: boolean } = {},
  ) {
    const q = safeInject(ActivatedRoute)?.snapshot?.queryParamMap;
    this.show = !(
      q?.get("id") ||
      q?.get("isNew") === "true" ||
      q?.get("edit") === "true"
    );
    if (opts.ratings) {
      safeInject(EloRankingsService)
        ?.getLiveRatings?.(false)
        ?.pipe(catchError(() => of(null)))
        .subscribe((data) => {
          this.ratings = data?.rankings || [];
          this.refresh();
        });
    }
    if (opts.carStats) {
      safeInject(DataService)
        ?.getCarStatistics?.({ groupBy: "car", isDemo: false })
        ?.pipe(catchError(() => of(null)))
        .subscribe((rows) => {
          this.carStats = Array.isArray(rows) ? rows : [];
          this.refresh();
        });
    }
  }

  private refresh(): void {
    this.cache = null;
    this.hooks.changed?.();
  }

  get sorts(): OverviewSort[] {
    return this.hooks.sorts ?? [];
  }

  filters(): OverviewFilter[] {
    return this.hooks.filters?.() ?? [];
  }

  cards(): OverviewCard[] {
    const key = this.hooks.signature();
    if (this.cache?.key === key) return this.cache.cards;
    const cards = this.hooks.cards(this);
    this.cache = { key, cards };
    return cards;
  }

  open(id: string): void {
    this.show = false;
    this.hooks.select(id);
  }

  create(): void {
    this.show = false;
    this.hooks.add();
  }

  back(): void {
    this.show = true;
    this.cache = null;
  }
}
