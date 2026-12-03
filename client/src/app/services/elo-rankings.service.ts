import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { catchError, finalize, Observable, of, shareReplay } from "rxjs";
import { DataService } from "@app/data.service";
import { Season } from "@app/models/season";

export interface HeadToHeadMatchup {
  opponent_id: string;
  opponent_name: string;
  opponent_kind: "driver" | "team" | string;
  opponent_rating: number;
  opponent_race_rank: number;
  opponent_status: "PRE_RACE" | "RACING" | "FINISHED" | string;
  win_probability: number;
  gain_on_win: number;
  loss_on_loss: number;
  draw_delta: number;
  live_delta: number;
  outcome:
    | "PENDING"
    | "AHEAD"
    | "BEHIND"
    | "TIED"
    | "WON"
    | "LOST"
    | "DRAW"
    | string;
}

export interface RatingHistoryPoint {
  timestamp: number;
  race_id: string;
  race_name?: string;
  rating: number;
  is_live?: boolean;
}

export interface LiveDriverRating {
  kind: "driver" | "team" | string;
  id: string;
  name: string;
  pre_race_position: number;
  live_position: number;
  pre_race_rating: number;
  live_rating: number;
  live_delta: number;
  races: number;
  wins: number;
  last_change: number;
  last_raced: number;
  provisional: boolean;
  in_current_race: boolean;
  group: number;
  race_rank: number;
  race_status: "NOT_IN_RACE" | "PRE_RACE" | "RACING" | "FINISHED" | string;
  heats_raced: number;
  total_heats: number;
  max_gain: number;
  max_loss: number;
  expected_rank: number;
  matchups: HeadToHeadMatchup[];
  history?: RatingHistoryPoint[];
}

export interface SeasonDriverRating {
  position: number;
  kind: "driver" | "team" | string;
  id: string;
  name: string;
  rating: number;
  races: number;
  wins: number;
  last_change: number;
  last_raced: number;
}

export interface LiveRatingsResponse {
  active_race: boolean;
  race_id?: string;
  scope_race_id?: string | null;
  race_name?: string;
  race_state?: string;
  is_demo: boolean;
  counts_for_rankings: boolean;
  has_started: boolean;
  k_factor: number;
  start_rating: number;
  provisional_races: number;
  provisional_multiplier: number;
  rankings: LiveDriverRating[];
}

@Injectable({
  providedIn: "root",
})
export class EloRankingsService {
  private inFlightRequests = new Map<
    string,
    Observable<LiveRatingsResponse | null>
  >();

  constructor(
    private http: HttpClient,
    private dataService: DataService,
  ) {}

  getLiveRatings(
    isDemo?: boolean,
    raceId?: string,
  ): Observable<LiveRatingsResponse | null> {
    const trimmedRaceId = raceId?.trim() || "";
    const cacheKey = `${isDemo !== undefined ? String(isDemo) : ""}|${trimmedRaceId}`;
    const existing = this.inFlightRequests.get(cacheKey);
    if (existing) {
      return existing;
    }

    const baseUrl = this.dataService.serverUrl || "";
    const params: string[] = [];
    if (isDemo !== undefined) {
      params.push(`isDemo=${isDemo}`);
    }
    if (trimmedRaceId) {
      params.push(`raceId=${encodeURIComponent(trimmedRaceId)}`);
    }
    params.push(`t=${Date.now()}`);
    const url = `${baseUrl}/api/history/drivers/ratings/live?${params.join("&")}`;
    const req$ = this.http.get<LiveRatingsResponse>(url).pipe(
      catchError(() => of(null)),
      shareReplay(1),
      finalize(() => {
        this.inFlightRequests.delete(cacheKey);
      }),
    );

    this.inFlightRequests.set(cacheKey, req$);
    return req$;
  }

  getSeasonRatings(
    season: Season | undefined | null,
  ): Observable<SeasonDriverRating[] | null> {
    if (!season || !season.races || season.races.length === 0) {
      return of([]);
    }
    const baseUrl = this.dataService.serverUrl || "";
    const url = `${baseUrl}/api/history/drivers/ratings/season`;
    return this.http
      .post<SeasonDriverRating[]>(url, season)
      .pipe(catchError(() => of(null)));
  }
}
