import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { catchError, finalize, Observable, of, shareReplay } from "rxjs";
import { DataService } from "@app/data.service";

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
}

export interface LiveRatingsResponse {
  active_race: boolean;
  race_id?: string;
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
  private inFlight$: Observable<LiveRatingsResponse | null> | null = null;

  constructor(
    private http: HttpClient,
    private dataService: DataService,
  ) {}

  getLiveRatings(isDemo?: boolean): Observable<LiveRatingsResponse | null> {
    if (this.inFlight$) {
      return this.inFlight$;
    }

    const baseUrl = this.dataService.serverUrl || "";
    const demoParam = isDemo !== undefined ? `isDemo=${isDemo}&` : "";
    const url = `${baseUrl}/api/history/drivers/ratings/live?${demoParam}t=${Date.now()}`;
    const req$ = this.http.get<LiveRatingsResponse>(url).pipe(
      catchError(() => of(null)),
      shareReplay(1),
      finalize(() => {
        this.inFlight$ = null;
      }),
    );

    this.inFlight$ = req$;
    return req$;
  }
}
