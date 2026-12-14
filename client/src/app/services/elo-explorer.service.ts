import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { DataService } from "@app/data.service";
import { Season } from "@app/models/season";
import {
  LiveDriverRating,
  RatingHistoryPoint,
} from "@app/services/elo-rankings.service";

export type EloExplorerScope = "overall" | "race" | "season";

export interface EloSettingsPayload {
  entity_id?: string;
  overall_reset_at: number;
  demo_reset_at: number;
  race_reset_at: Record<string, number>;
  season_reset_at: Record<string, number>;
  k_factor: number;
  start_rating: number;
  provisional_races: number;
  provisional_multiplier: number;
  teams_mode: "team" | "share" | "skip";
  groups_mode: "group" | "overall";
}

export interface EloMatchupDetail {
  opponent_kind: string;
  opponent_id: string;
  opponent_name: string;
  opponent_rank: number;
  opponent_pre_rating: number;
  expected_score: number;
  actual_score: number;
  delta: number;
  win_delta: number;
  loss_delta: number;
}

export interface EloRaceLedgerEntry {
  rank: number;
  group: number;
  kind: string;
  id: string;
  name: string;
  pre_rating: number;
  delta: number;
  post_rating: number;
  provisional: boolean;
  multiplier: number;
  expected_rank: number;
  matchups: EloMatchupDetail[];
}

export interface EloRaceLedger {
  history_id: string;
  race_id: string;
  race_name: string;
  timestamp: number;
  demo: boolean;
  status:
    | "COUNTED"
    | "EXCLUDED_BY_SETTING"
    | "PRACTICE_EXCLUDED"
    | "BEFORE_RESET"
    | "TOO_FEW_ENTRIES"
    | "DUPLICATE_FINGERPRINT";
  excluded_by_setting: boolean;
  can_toggle_exclusion: boolean;
  group_count: number;
  entry_count: number;
  base_k_factor: number;
  source_track_name?: string;
  entries: EloRaceLedgerEntry[];
}

export interface EloAuditPoint {
  timestamp: number;
  race_history_id: string;
  race_id: string;
  race_name: string;
  rank: number;
  field_size: number;
  pre_rating: number;
  delta: number;
  rating: number;
  provisional: boolean;
  multiplier: number;
}

export interface EloHeadToHeadRecord {
  opponent_kind: string;
  opponent_id: string;
  opponent_name: string;
  races: number;
  wins: number;
  losses: number;
  draws: number;
  net_elo_delta: number;
}

export interface EloAuditRow {
  position: number;
  kind: string;
  id: string;
  name: string;
  rating: number;
  starting_rating: number;
  net_change: number;
  races: number;
  wins: number;
  podiums: number;
  last_change: number;
  last_raced: number;
  provisional: boolean;
  peak_rating: number;
  peak_race_id?: string;
  peak_race_name?: string;
  peak_timestamp: number;
  lowest_rating: number;
  lowest_race_id?: string;
  lowest_race_name?: string;
  lowest_timestamp: number;
  best_gain: number;
  best_gain_race_name?: string;
  best_gain_timestamp: number;
  worst_loss: number;
  worst_loss_race_name?: string;
  worst_loss_timestamp: number;
  biggest_upset_prob: number;
  biggest_upset_race_name?: string;
  actual_matchup_wins: number;
  expected_matchup_wins: number;
  matchup_count: number;
  history: EloAuditPoint[];
  h2h_records: EloHeadToHeadRecord[];
}

export interface EloRaceScopeSummary {
  race_id: string;
  race_name: string;
  real_count: number;
  demo_count: number;
  excluded: boolean;
  can_toggle_exclusion: boolean;
  last_raced: number;
  reset_at: number;
}

export interface EloSeasonScopeSummary {
  season_id: string;
  season_name: string;
  drops: number;
  race_count: number;
  reset_at: number;
  last_raced?: number;
}

export interface EloExplorerResponse {
  scope: EloExplorerScope;
  demo: boolean;
  race_id?: string;
  season_id?: string;
  reset_at: number;
  counted_races_count: number;
  total_races_count: number;
  settings: EloSettingsPayload;
  races: EloRaceScopeSummary[];
  seasons: EloSeasonScopeSummary[];
  rankings: EloAuditRow[];
  race_ledgers: EloRaceLedger[];
}

export interface EloPreviewEntrantRequest {
  kind: string;
  id: string;
  name?: string;
  rating?: number | null;
  provisional?: boolean | null;
}

export interface EloPreviewEntrantResult {
  kind: string;
  id: string;
  name: string;
  rating: number;
  provisional: boolean;
  multiplier: number;
  win_all_delta: number;
  lose_all_delta: number;
  expected_rank: number;
  avg_expected_win_rate: number;
  matchups: EloMatchupDetail[];
}

export interface EloPreviewResponse {
  k_factor: number;
  entrants: EloPreviewEntrantResult[];
}

export interface EloExplorerQuery {
  scope?: EloExplorerScope;
  demo?: boolean;
  raceId?: string;
  seasonId?: string;
  kind?: "all" | "driver" | "team";
  activeMonths?: number;
  ignoreReset?: boolean;
  kFactor?: number;
  startRating?: number;
  provisionalRaces?: number;
  provisionalMultiplier?: number;
  teams?: "team" | "share" | "skip";
  groups?: "group" | "overall";
}

export interface EloResetPayload {
  scope: "overall" | "race" | "season" | "demo" | "all";
  action?: "reset" | "clear";
  demo?: boolean;
  race_id?: string;
  season_id?: string;
  timestamp?: number;
}

export interface EloSyncDriverConflict {
  local_id: string;
  local_name: string;
  local_nickname: string;
  remote_name: string;
  remote_nickname: string;
  home_track: string;
  conflict_type: string;
  /** The two drivers' global ids (#1328); missing for drivers from older apps. */
  uid_a?: string;
  uid_b?: string;
}

/** Two drivers the club treats as one person (#1328). */
export interface EloSyncDriverLink {
  uid_a: string;
  uid_b: string;
  name_a: string;
  nickname_a: string;
  /** True when the first driver is one of this PC's. */
  here_a: boolean;
  name_b: string;
  nickname_b: string;
  home_track_b: string;
}

/** A driver id as the club knows it (#1328): its newest name and the PC it races at. */
export interface EloClubPerson {
  uid: string;
  name: string;
  nickname: string;
  home_track: string;
  /** True when it's a driver of this PC. */
  here: boolean;
}

/** A driver's Club Sync id and the drivers of other PCs it's linked to (#1328). */
export interface EloDriverClubId {
  driver_id: string;
  uid: string;
  sync_enabled: boolean;
  links: EloClubPerson[];
}

export interface EloSyncStatus {
  enabled: boolean;
  cloud_enabled: boolean;
  hub_url: string;
  default_hub_available?: boolean;
  using_default_hub?: boolean;
  club_id: string;
  club_name: string;
  track_id: string;
  location: string;
  has_track_key: boolean;
  track_key_hint: string;
  website_url?: string;
  auto_sync: boolean;
  last_sync_at: number;
  last_sync_status: string;
  last_sync_error: string;
  pending_count: number;
  synced_races_count: number;
  synced_drivers_count: number;
  conflicts: EloSyncDriverConflict[];
  linked_people?: EloSyncDriverLink[];
  /** Whether every lap time is shared with the hub (#1328); off by default. */
  send_lap_times?: boolean;
}

export interface EloSyncConfigUpdate {
  enabled: boolean;
  cloud_enabled: boolean;
  hub_url: string;
  club_id?: string;
  club_name: string;
  track_id?: string;
  location: string;
  track_key?: string;
  auto_sync: boolean;
  send_lap_times?: boolean;
}

export interface EloSyncBundlePayload {
  schema_version?: number;
  exported_at?: number;
  club_id?: string;
  source_track_id?: string;
  source_track_name?: string;
  drivers: Array<{ name: string; nickname: string; home_track?: string }>;
  races: Array<Record<string, unknown>>;
}

export interface EloSyncSummary {
  added_races: number;
  skipped_duplicates: number;
  pushed_races: number;
  drivers_added: number;
  conflicts: EloSyncDriverConflict[];
  bundle?: EloSyncBundlePayload | null;
}

@Injectable({
  providedIn: "root",
})
export class EloExplorerService {
  constructor(
    private http: HttpClient,
    private dataService: DataService,
  ) {}

  getExplorer(query: EloExplorerQuery = {}): Observable<EloExplorerResponse> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/explorer`;
    return this.http.get<EloExplorerResponse>(url, {
      params: this.buildQueryParams(query),
    });
  }

  postSeasonExplorer(
    season: Season,
    query: EloExplorerQuery = {},
  ): Observable<EloExplorerResponse> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/explorer/season`;
    return this.http.post<EloExplorerResponse>(url, season, {
      params: this.buildQueryParams(query),
    });
  }

  getSettings(): Observable<EloSettingsPayload> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/settings`;
    return this.http.get<EloSettingsPayload>(url);
  }

  updateSettings(
    settings: Partial<EloSettingsPayload>,
  ): Observable<EloSettingsPayload> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/settings`;
    return this.http.put<EloSettingsPayload>(url, settings);
  }

  resetRatings(payload: EloResetPayload): Observable<EloSettingsPayload> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/reset`;
    return this.http.post<EloSettingsPayload>(url, payload);
  }

  previewMatchups(request: {
    scope: EloExplorerScope;
    demo?: boolean;
    race_id?: string;
    season_id?: string;
    k_factor?: number;
    start_rating?: number;
    provisional_races?: number;
    provisional_multiplier?: number;
    entrants: EloPreviewEntrantRequest[];
  }): Observable<EloPreviewResponse> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/preview`;
    return this.http.post<EloPreviewResponse>(url, request);
  }

  updateRaceRankingExclusion(
    raceId: string,
    exclude: boolean,
  ): Observable<{ race_id: string; excluded: boolean }> {
    const url = `${this.dataService.serverUrl}/api/history/races/${encodeURIComponent(raceId)}/ranking-exclusion`;
    return this.http.post<{ race_id: string; excluded: boolean }>(url, {
      exclude,
    });
  }

  getSyncStatus(): Observable<EloSyncStatus> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/status`;
    return this.http.get<EloSyncStatus>(url);
  }

  getSyncKey(): Observable<{ track_key: string }> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/key`;
    return this.http.get<{ track_key: string }>(url);
  }

  updateSyncConfig(config: EloSyncConfigUpdate): Observable<EloSyncStatus> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/config`;
    return this.http.put<EloSyncStatus>(url, config);
  }

  /** Answers "Same person?" for two drivers (#1328); returns the new sync status. */
  answerSyncPerson(
    uidA: string,
    uidB: string,
    same: boolean,
  ): Observable<EloSyncStatus> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/decisions`;
    return this.http.post<EloSyncStatus>(url, {
      uid_a: uidA,
      uid_b: uidB,
      same,
    });
  }

  /** A driver's Club Sync id and its links, for the Driver Editor (#1328). */
  getDriverClubId(driverId: string): Observable<EloDriverClubId> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/drivers/${encodeURIComponent(driverId)}`;
    return this.http.get<EloDriverClubId>(url);
  }

  /** What the club knows about a pasted Club Sync id (#1328). */
  lookupClubPerson(uid: string): Observable<EloClubPerson> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/people/${encodeURIComponent(uid)}`;
    return this.http.get<EloClubPerson>(url);
  }

  /** Links a driver of this PC to a driver id from another PC (#1328). */
  linkDriverClubId(driverId: string, uid: string): Observable<EloDriverClubId> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/drivers/${encodeURIComponent(driverId)}/link`;
    return this.http.post<EloDriverClubId>(url, { uid });
  }

  syncNow(pushAll = false): Observable<EloSyncSummary> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/now`;
    return this.http.post<EloSyncSummary>(url, { push_all: pushAll });
  }

  exportSyncBundle(
    exportAll = false,
    markExported = true,
  ): Observable<EloSyncBundlePayload> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/export`;
    return this.http.post<EloSyncBundlePayload>(url, {
      export_all: exportAll,
      mark_exported: markExported,
    });
  }

  importSyncBundle(bundle: EloSyncBundlePayload): Observable<EloSyncSummary> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/import`;
    return this.http.post<EloSyncSummary>(url, bundle);
  }

  relaySyncBundle(bundle: EloSyncBundlePayload): Observable<EloSyncSummary> {
    const url = `${this.dataService.serverUrl}/api/history/drivers/ratings/sync/relay`;
    return this.http.post<EloSyncSummary>(url, bundle);
  }

  /** Converts explorer rows into graph-compatible LiveDriverRating objects. */
  toGraphRows(rows: EloAuditRow[]): LiveDriverRating[] {
    return (rows || []).map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      pre_race_position: r.position,
      live_position: r.position,
      pre_race_rating: r.rating,
      live_rating: r.rating,
      live_delta: 0,
      races: r.races,
      wins: r.wins,
      last_change: r.last_change,
      last_raced: r.last_raced,
      provisional: r.provisional,
      in_current_race: false,
      group: 0,
      race_rank: 0,
      race_status: "NOT_IN_RACE",
      heats_raced: 0,
      total_heats: 0,
      max_gain: 0,
      max_loss: 0,
      expected_rank: r.position,
      history: (r.history || []).map(
        (pt): RatingHistoryPoint => ({
          timestamp: pt.timestamp,
          race_id: pt.race_history_id,
          race_name: pt.race_name,
          rating: pt.rating,
          is_live: false,
        }),
      ),
      matchups: [],
    }));
  }

  private buildQueryParams(query: EloExplorerQuery): HttpParams {
    let params = new HttpParams();
    if (query.scope) params = params.set("scope", query.scope);
    if (query.demo !== undefined)
      params = params.set("demo", String(query.demo));
    if (query.raceId) params = params.set("raceId", query.raceId);
    if (query.seasonId) params = params.set("seasonId", query.seasonId);
    if (query.kind && query.kind !== "all") {
      params = params.set("kind", query.kind);
    }
    if (query.activeMonths && query.activeMonths > 0) {
      params = params.set("activeMonths", String(query.activeMonths));
    }
    if (query.ignoreReset !== undefined) {
      params = params.set("ignoreReset", String(query.ignoreReset));
    }
    if (query.kFactor !== undefined) {
      params = params.set("kFactor", String(query.kFactor));
    }
    if (query.startRating !== undefined) {
      params = params.set("startRating", String(query.startRating));
    }
    if (query.provisionalRaces !== undefined) {
      params = params.set("provisionalRaces", String(query.provisionalRaces));
    }
    if (query.provisionalMultiplier !== undefined) {
      params = params.set(
        "provisionalMultiplier",
        String(query.provisionalMultiplier),
      );
    }
    if (query.teams) params = params.set("teams", query.teams);
    if (query.groups) params = params.set("groups", query.groups);
    return params;
  }
}
