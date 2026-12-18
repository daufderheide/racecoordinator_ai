import { merge, Subscription, timer } from "rxjs";
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  skip,
  take,
  takeWhile,
} from "rxjs/operators";
import { DriverResultsLookupHelper } from "@app/components/raceday/utils/driver-results-lookup.helper";
import { Season, SeasonStandingItem } from "@app/models/season";
import { RaceState } from "@app/proto/antigravity";
import { LiveRatingsResponse } from "@app/services/elo-rankings.service";
import {
  PredictionEvaluationRecord,
  RacePredictionRecord,
} from "@app/services/race-prediction.service";

export type WindowRole =
  | "heat-results"
  | "race-results"
  | "season-results"
  | "prediction-results"
  | "elo-rankings"
  | "driver-results";

export type EloScope = "driver" | "team";
export type EloRatingScope = "overall" | "race";

export const DEFAULT_WINDOW_LAYOUT_IDS: Record<WindowRole, string> = {
  "heat-results": "heat_results_ui_layout_rc_ai",
  "race-results": "race_results_ui_layout_rc_ai",
  "season-results": "season_results_ui_layout_rc_ai",
  "prediction-results": "prediction_results_ui_layout_rc_ai",
  "elo-rankings": "elo_rankings_ui_layout_rc_ai",
  "driver-results": "driver_results_ui_layout_rc_ai",
};

const WINDOW_ROLE_DEFAULT_TITLES: Record<
  WindowRole,
  { key: string; fallback: string }
> = {
  "heat-results": { key: "RD_WIN_HEAT_RESULTS", fallback: "Heat Results" },
  "race-results": { key: "RD_WIN_RACE_RESULTS", fallback: "Race Results" },
  "season-results": {
    key: "RD_WIN_SEASON_RESULTS",
    fallback: "Season Results",
  },
  "prediction-results": {
    key: "RD_WIN_PREDICTION_RESULTS",
    fallback: "Predictions & Odds",
  },
  "elo-rankings": { key: "RD_WIN_ELO_RANKINGS", fallback: "ELO Rankings" },
  "driver-results": {
    key: "RD_WIN_DRIVER_RESULTS",
    fallback: "Driver Results",
  },
};

export interface WindowContextState {
  windowRole?: WindowRole;
  selectedHeatIndex: number;
  eloScope: EloScope;
  eloRatingScope: EloRatingScope;
  eloViewFilter: string;
  selectedEloDriverKey: string;
  cachedOverallAllCount: number | null;
  cachedRaceAllCount: number | null;
  seasonData: Season | null;
  loadedSeasonStandings: SeasonStandingItem[];
  predictionRecord: RacePredictionRecord | null;
  evaluationRecord: PredictionEvaluationRecord | null;
  eloRatingsData: LiveRatingsResponse | null;
  isReviewingPastRace: boolean;
  reviewSeasonId?: string;
  reviewRaceId?: string;
}

export class RacedayWindowContextHelper {
  static createInitialState(): WindowContextState {
    return {
      windowRole: undefined,
      selectedHeatIndex: 0,
      eloScope: "driver",
      eloRatingScope: "overall",
      eloViewFilter: "all",
      selectedEloDriverKey: "",
      cachedOverallAllCount: null,
      cachedRaceAllCount: null,
      seasonData: null,
      loadedSeasonStandings: [],
      predictionRecord: null,
      evaluationRecord: null,
      eloRatingsData: null,
      isReviewingPastRace: false,
      reviewSeasonId: undefined,
      reviewRaceId: undefined,
    };
  }

  static isWindowRole(value: unknown): value is WindowRole {
    return typeof value === "string" && value in DEFAULT_WINDOW_LAYOUT_IDS;
  }

  static resolveWindowLayoutId(role: WindowRole): string {
    return DEFAULT_WINDOW_LAYOUT_IDS[role];
  }

  static resolveWindowRoleTitle(
    role: WindowRole,
    translationService?: { translate?: (key: string) => string },
  ): string {
    const entry = WINDOW_ROLE_DEFAULT_TITLES[role];
    if (!entry) return "";
    const translated = translationService?.translate?.(entry.key);
    if (translated && translated !== entry.key) {
      return translated;
    }
    return entry.fallback;
  }

  static isDriverView(host: {
    activeDriverId?: string;
    activeWindowRole?: WindowRole;
  }): boolean {
    return (
      host.activeDriverId !== undefined &&
      host.activeWindowRole !== "driver-results"
    );
  }

  static applyRouteContext(
    host: any,
    routeData: Record<string, any> | undefined,
    queryParams: Record<string, any> | undefined,
  ): void {
    const roleCandidate =
      queryParams?.["windowRole"] || routeData?.["windowRole"];
    if (this.isWindowRole(roleCandidate)) {
      host.windowRole = roleCandidate;
    } else if (
      routeData &&
      "windowRole" in routeData &&
      !routeData["windowRole"]
    ) {
      host.windowRole = undefined;
    }

    if (queryParams && queryParams["heat"] !== undefined) {
      const parsedHeat = parseInt(String(queryParams["heat"]), 10);
      if (!isNaN(parsedHeat) && parsedHeat >= 0) {
        host.selectedHeatIndex = parsedHeat;
      }
    }

    if (
      queryParams?.["scope"] === "team" ||
      queryParams?.["scope"] === "driver"
    ) {
      host.eloScope = queryParams["scope"];
    }

    if (typeof queryParams?.["filter"] === "string") {
      host.eloViewFilter = queryParams["filter"];
    }

    if (typeof queryParams?.["driverKey"] === "string") {
      host.selectedEloDriverKey = queryParams["driverKey"];
    }

    const seasonId = queryParams?.["seasonId"] || queryParams?.["id"];
    const raceId = queryParams?.["raceId"];
    host.reviewSeasonId =
      typeof seasonId === "string" && seasonId.length > 0
        ? seasonId
        : undefined;
    host.reviewRaceId =
      typeof raceId === "string" && raceId.length > 0 ? raceId : undefined;
    host.isReviewingPastRace = Boolean(
      host.reviewSeasonId && host.reviewRaceId,
    );
  }

  static syncDefaultSelectedHeatIndex(host: any): void {
    const heats = host.heats || host.race?.heats || [];
    if (!Array.isArray(heats) || heats.length === 0) {
      host.selectedHeatIndex = 0;
      return;
    }
    const currentHeatId =
      host.currentHeat?.objectId || host.currentHeat?.heatId;
    if (host.selectedHeatIndex < 0 || host.selectedHeatIndex >= heats.length) {
      host.selectedHeatIndex = 0;
    }
    if (!host._hasExplicitSelectedHeat && currentHeatId) {
      const idx = heats.findIndex(
        (h: any) =>
          h?.objectId === currentHeatId || h?.heatId === currentHeatId,
      );
      if (idx >= 0) {
        host.selectedHeatIndex = idx;
      }
    }
  }

  static setSelectedHeatIndex(host: any, index: number): void {
    const heats = host.heats || host.race?.heats || [];
    const maxIdx = Math.max(0, heats.length - 1);
    const clamped = Math.max(0, Math.min(index, maxIdx));
    host._hasExplicitSelectedHeat = true;
    host.selectedHeatIndex = clamped;
    host.cdr?.markForCheck?.();
  }

  static setEloScope(host: any, scope: EloScope): void {
    if (host.eloScope === scope) return;
    host.eloScope = scope;
    host.selectedEloDriverKey = "";
    host.cdr?.markForCheck?.();
  }

  static setEloViewFilter(host: any, filter: string): void {
    if (host.eloViewFilter === filter) return;
    host.eloViewFilter = filter;
    host.cdr?.markForCheck?.();
  }

  static setSelectedEloDriverKey(host: any, driverKey: string): void {
    host.selectedEloDriverKey = driverKey || "";
    host.cdr?.markForCheck?.();
  }

  static setEloRatingScope(host: any, scope: EloRatingScope): void {
    const normalized: EloRatingScope = scope === "race" ? "race" : "overall";
    if (host.eloRatingScope === normalized) return;
    host.eloRatingScope = normalized;
    this.ensureEloDataLoaded(host, true);
    host.cdr?.markForCheck?.();
  }

  private static getPredictionOrDriverLabelValue(
    host: any,
    key: string,
  ): string | null {
    switch (key) {
      case "predictionMse": {
        const brier = host.evaluationRecord?.brier_score;
        return brier !== undefined && brier !== null ? brier.toFixed(3) : "---";
      }
      case "predictionMae": {
        const mae = host.evaluationRecord?.rank_mae;
        return mae !== undefined && mae !== null ? mae.toFixed(3) : "---";
      }
      case "predictionRmse": {
        const lapMae = host.evaluationRecord?.lap_projection_mae;
        return lapMae !== undefined && lapMae !== null
          ? lapMae.toFixed(3)
          : "---";
      }
      case "predictionExactRate": {
        const evals = host.evaluationRecord?.driver_evaluations || [];
        if (evals.length === 0) return "---";
        const exact = evals.filter(
          (e: any) => e.projected_rank === e.actual_rank,
        ).length;
        return `${((exact / evals.length) * 100).toFixed(1)}%`;
      }
      case "predictionTop3Rate": {
        const evals = host.evaluationRecord?.driver_evaluations || [];
        if (evals.length === 0) return "---";
        const top3 = evals.filter(
          (e: any) => e.projected_rank <= 3 && e.actual_rank <= 3,
        ).length;
        return `${((top3 / Math.min(3, evals.length)) * 100).toFixed(1)}%`;
      }
      case "driverResultsName":
      case "driverResultsStatsSummary":
      case "driverResultsBestLap":
      case "driverResultsLapCount":
        return RacedayWindowContextHelper.getDriverResultsLabelValue(host, key);
      default:
        return null;
    }
  }

  private static getDriverResultsLabelValue(host: any, key: string): string {
    const targetId = host.activeDriverId;
    const p = (host.participants || []).find(
      (cand: any) =>
        cand?.objectId === targetId ||
        cand?.driver?.entity_id === targetId ||
        cand?.driver?.objectId === targetId,
    );
    if (key === "driverResultsName") {
      return p?.driver?.nickname || p?.driver?.name || "---";
    }
    if (key === "driverResultsBestLap") {
      return p?.bestLapTime && p.bestLapTime > 0
        ? Number(p.bestLapTime).toFixed(3)
        : "--.---";
    }
    if (key === "driverResultsLapCount") {
      return p?.totalLaps !== undefined && p?.totalLaps !== null
        ? String(p.totalLaps)
        : "--";
    }
    if (!p) return "---";
    const rank = p.rank || "-";
    const laps = p.totalLaps ?? 0;
    const best =
      p.bestLapTime && p.bestLapTime > 0
        ? `${Number(p.bestLapTime).toFixed(3)}s`
        : "---";
    return `#${rank} · ${laps} Laps · Best ${best}`;
  }

  static getWindowContextLabelValue(host: any, key: string): string {
    const t = host.translationService;
    switch (key) {
      case "selectedHeatLabel": {
        const heats = host.heats || host.race?.heats || [];
        const total = Math.max(1, heats.length);
        const current = Math.min(total, (host.selectedHeatIndex ?? 0) + 1);
        return (
          t?.translate("RD_LABEL_SELECTED_HEAT_FMT", { current, total }) ||
          `${current} / ${total}`
        );
      }
      case "seasonDrops":
        return String(host.seasonData?.drops ?? 0);
      case "seasonRaceCount":
        return String(host.seasonData?.races?.length ?? 0);
      case "predictionConfidence": {
        const snapshot =
          host.predictionRecord?.realtime_snapshots?.[
            host.predictionRecord.realtime_snapshots.length - 1
          ] || host.predictionRecord?.pre_race;
        const conf = snapshot?.completed_laps;
        return conf !== undefined && conf !== null ? String(conf) : "---";
      }
      case "predictionModelName":
        return host.race?.name || "---";
      case "heatResultsTitle": {
        const heatNum = (host.selectedHeatIndex ?? 0) + 1;
        return (
          t?.translate("HR_TITLE", { heat: heatNum }) ||
          `HEAT ${heatNum} RESULTS`
        );
      }
      case "eloSummaryClub":
        return String(host.eloRatingsData?.rankings?.length ?? 0);
      case "eloSummaryCommunity":
        return host.eloRatingsData?.k_factor !== undefined
          ? `K=${host.eloRatingsData.k_factor}`
          : "---";
      case "eloSummaryTopRanked": {
        const list = host.eloRatingsData?.rankings || [];
        if (!Array.isArray(list) || list.length === 0) return "---";
        const top = list[0];
        const rating = Number(top?.live_rating ?? top?.rating ?? 0);
        return `${top?.name || "---"} · ${rating.toFixed(1)}`;
      }
      case "eloSummaryTopGainer": {
        const list = host.eloRatingsData?.rankings || [];
        if (!Array.isArray(list) || list.length === 0) return "---";
        let best = list[0];
        for (const r of list) {
          if ((r?.live_delta ?? -Infinity) > (best?.live_delta ?? -Infinity)) {
            best = r;
          }
        }
        const delta = Number(best?.live_delta ?? 0);
        const sign = delta > 0 ? "+" : "";
        return `${best?.name || "---"} · ${sign}${delta.toFixed(1)}`;
      }
      case "raceStartTime": {
        const millis =
          host.race?.start_time_millis ||
          host.race?.startTimeMillis ||
          host.fallbackRaceStartTimeMs;
        if (millis && Number(millis) > 0) {
          return `(${new Intl.DateTimeFormat(undefined, {
            dateStyle: "short",
            timeStyle: "short",
          }).format(new Date(Number(millis)))})`;
        }
        return host.isUIEditorMode?.() ? "(1/1/25, 12:00 AM)" : "";
      }
      default:
        return (
          RacedayWindowContextHelper.getPredictionOrDriverLabelValue(
            host,
            key,
          ) ?? ""
        );
    }
  }

  static openDriverResults(host: any, driverId?: string): void {
    const candidateId =
      driverId ||
      host.activeDriverId ||
      host.participants?.[0]?.team?.entity_id ||
      host.participants?.[0]?.driver?.entity_id ||
      host.participants?.[0]?.objectId;
    if (!candidateId) return;
    const resolvedId = DriverResultsLookupHelper.resolveCanonicalDriverId(
      host.participants || [],
      host.heats || [],
      candidateId,
    );
    const extras =
      host.isReviewingPastRace && host.reviewSeasonId && host.reviewRaceId
        ? {
            queryParams: {
              seasonId: host.reviewSeasonId,
              raceId: host.reviewRaceId,
            },
          }
        : undefined;
    if (extras) {
      host.router?.navigate?.(["/driver-results", resolvedId], extras);
    } else {
      host.router?.navigate?.(["/driver-results", resolvedId]);
    }
  }

  static openEloExplorer(host: any): void {
    host.router?.navigate?.(["/elo-explorer"]);
  }

  static isWaitingForWindowData(host: any): boolean {
    if (!host || host.isUIEditorMode?.() || host._initialDataTimeoutElapsed) {
      return false;
    }
    if (host.isWaitingForTargetLayout) {
      return false;
    }
    const role = host.activeWindowRole || host.windowRole;
    if (!this.isWindowRole(role)) {
      return false;
    }
    if (
      host.translationService?.getTranslationsLoaded &&
      host._translationsReady === false
    ) {
      return true;
    }
    switch (role) {
      case "elo-rankings":
        return (
          Boolean(host.eloRankingsService?.getLiveRatings) &&
          !host._eloInitialDataSettled &&
          !host.eloRatingsData
        );
      case "prediction-results":
        return (
          Boolean(host.predictionService?.getRacePredictions) &&
          !host._predictionInitialDataSettled &&
          !host.predictionRecord
        );
      case "season-results":
        return (
          Boolean(host.dataService?.getLiveSeasonStandings) &&
          !host._seasonInitialDataSettled &&
          !host.seasonData &&
          !(host.loadedSeasonStandings?.length > 0)
        );
      case "heat-results":
      case "race-results":
      case "driver-results":
        return !host.race && !host._raceIdleSettled;
      default:
        return false;
    }
  }

  static startInitialDataSafetyTimer(host: any, timeoutMs = 1200): void {
    this.clearInitialDataSafetyTimer(host);
    if (!host || host.isDestroyed || !this.isWaitingForWindowData(host)) {
      return;
    }
    host._initialDataTimer = setTimeout(() => {
      host._initialDataTimer = undefined;
      if (!host.isDestroyed) {
        host._initialDataTimeoutElapsed = true;
        host.cdr?.markForCheck?.();
      }
    }, timeoutMs);
  }

  static clearInitialDataSafetyTimer(host: any): void {
    if (host?._initialDataTimer) {
      clearTimeout(host._initialDataTimer);
      host._initialDataTimer = undefined;
    }
  }

  static ensureSeasonDataLoaded(host: any, force = false): void {
    if (host.isUIEditorMode?.()) return;
    const race = host.race || host.raceService?.getRace?.();
    const seasonId =
      host.reviewSeasonId ||
      race?.season_id ||
      (race as any)?.seasonId ||
      host.settingsService?.getSettings?.()?.selectedSeasonId;
    if (!seasonId) {
      this.ensureFallbackSeasonDataLoaded(host, force);
      return;
    }
    if (!host.dataService?.getLiveSeasonStandings) {
      host._seasonInitialDataSettled = true;
      return;
    }
    if (!force && host._loadedSeasonId === seasonId && host.seasonData) {
      host._seasonInitialDataSettled = true;
      return;
    }
    this.fetchLiveSeasonStandings(host, seasonId);
  }

  private static ensureFallbackSeasonDataLoaded(
    host: any,
    force: boolean,
  ): void {
    if (
      !host.dataService?.getSeasons ||
      !host.dataService?.getLiveSeasonStandings
    ) {
      host._seasonInitialDataSettled = true;
      return;
    }
    if (!force && (host.seasonData || host._fallbackSeasonRequested)) {
      return;
    }
    host._fallbackSeasonRequested = true;
    host.dataService.getSeasons().subscribe({
      next: (seasons: any[]) => {
        if (host.isDestroyed) return;
        const firstId = Array.isArray(seasons) ? seasons[0]?.entity_id : null;
        if (firstId) {
          this.fetchLiveSeasonStandings(host, firstId);
        } else {
          host._seasonInitialDataSettled = true;
          host.cdr?.markForCheck?.();
        }
      },
      error: () => {
        if (host.isDestroyed) return;
        host._seasonInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
    });
  }

  private static fetchLiveSeasonStandings(host: any, seasonId: string): void {
    host._loadedSeasonId = seasonId;
    host.dataService.getLiveSeasonStandings(seasonId).subscribe({
      next: (resp: any) => {
        if (host.isDestroyed) return;
        if (resp?.season) {
          host.seasonData = resp.season;
        }
        if (Array.isArray(resp?.standings)) {
          host.loadedSeasonStandings = resp.standings;
        }
        host._seasonInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
      error: () => {
        if (host.isDestroyed) return;
        host._seasonInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
    });
  }

  static ensureEloDataLoaded(host: any, force = false): void {
    if (host.isUIEditorMode?.()) return;
    if (!host.eloRankingsService?.getLiveRatings) {
      host._eloInitialDataSettled = true;
      return;
    }
    const expectedScope: EloRatingScope =
      host.eloRatingScope === "race" ? "race" : "overall";
    const race = host.race || host.raceService?.getRace?.();
    const explicitDemo = (race as any)?.is_demo ?? (race as any)?.isDemo;
    // Only pin isDemo when explicitly provided; otherwise let the server use activeRace.isDemoMode().
    const isDemo: boolean | undefined =
      typeof explicitDemo === "boolean" ? explicitDemo : undefined;
    const raceId =
      expectedScope === "race"
        ? host.reviewRaceId || race?.entity_id || host.eloRatingsData?.race_id
        : undefined;
    const cacheKey = `${expectedScope}:${isDemo ?? "auto"}:${raceId || ""}`;
    if (!force && host.eloRatingsData && host._loadedEloKey === cacheKey) {
      host._eloInitialDataSettled = true;
      return;
    }
    host._loadedEloKey = cacheKey;
    host.eloRankingsService.getLiveRatings(isDemo, raceId).subscribe({
      next: (resp: any) => {
        const currentScope: EloRatingScope =
          host.eloRatingScope === "race" ? "race" : "overall";
        if (currentScope !== expectedScope || host.isDestroyed) {
          return;
        }
        if (resp) {
          const incomingRaceId = resp.race_id || null;
          if (host._lastEloRaceId && host._lastEloRaceId !== incomingRaceId) {
            host.cachedOverallAllCount = null;
            host.cachedRaceAllCount = null;
          }
          host._lastEloRaceId = incomingRaceId;
          if (expectedScope === "overall") {
            host.cachedOverallAllCount = (resp.rankings || []).length;
          } else {
            host.cachedRaceAllCount = (resp.rankings || []).length;
          }
          if (!resp.active_race) {
            host.eloRatingScope = "overall";
            host.eloViewFilter = "all";
          }
          host.eloRatingsData = resp;
        }
        host._eloInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
      error: () => {
        if (host.isDestroyed) return;
        host._eloInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
    });
  }

  static ensurePredictionDataLoaded(host: any, force = false): void {
    if (host.isUIEditorMode?.()) return;
    if (!host.predictionService?.getRacePredictions) {
      host._predictionInitialDataSettled = true;
      return;
    }
    const race = host.race || host.raceService?.getRace?.();
    const raceId = host.reviewRaceId || race?.entity_id || "current";
    const isDemo = Boolean(
      race?.practice ||
      (race as any)?.is_demo ||
      race?.entity_id?.startsWith?.("demo_") ||
      raceId.startsWith?.("demo_"),
    );
    const cacheKey = `${raceId}:${isDemo}`;
    if (
      !force &&
      host._loadedPredictionKey === cacheKey &&
      host.predictionRecord
    ) {
      host._predictionInitialDataSettled = true;
      return;
    }
    host._loadedPredictionKey = cacheKey;
    host.predictionService.getRacePredictions(raceId, isDemo).subscribe({
      next: (record: any) => {
        if (host.isDestroyed) return;
        if (record) {
          host.predictionRecord = record;
        }
        host._predictionInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
      error: () => {
        if (host.isDestroyed) return;
        host._predictionInitialDataSettled = true;
        host.cdr?.markForCheck?.();
      },
    });
    host.predictionService.getPredictionEvaluation?.(raceId, isDemo).subscribe({
      next: (evalRec: any) => {
        if (evalRec && !host.isDestroyed) {
          host.evaluationRecord = evalRec;
          host.cdr?.markForCheck?.();
        }
      },
      error: () => {
        // Ignore transient evaluation errors
      },
    });
  }

  static bumpLapToken(host: any): void {
    if (!host || host.isDestroyed) return;
    host.lapToken = (host.lapToken || 0) + 1;
    host.cdr?.markForCheck?.();
  }

  static subscribeToGraphRefresh(host: any): void {
    const streams = [
      host?.raceConnectionService?.laps$,
      host?.raceConnectionService?.standingsUpdate$,
      host?.raceConnectionService?.overallStandingsUpdate$,
      host?.raceConnectionService?.raceState$,
      host?.raceService?.selectedRace$,
      host?.raceService?.heats$,
      host?.dataService?.socketConnected$?.pipe?.(filter(Boolean)),
    ].filter(Boolean);

    if (!Array.isArray(host?.subscriptions)) {
      return;
    }

    if (streams.length > 0) {
      host.subscriptions.push(
        merge(...streams).subscribe(() => {
          this.bumpLapToken(host);
        }),
      );
    }

    if (typeof host?.dataService?.getSystemState === "function") {
      host.subscriptions.push(
        host.dataService.getSystemState().subscribe((state: any) => {
          if (state?.resourceLockState === "IDLE" && !host.isDestroyed) {
            host._raceIdleSettled = true;
            host.cdr?.markForCheck?.();
          }
        }),
      );
    }

    this.subscribeToPredictionRefresh(host);
    this.subscribeToEloRefresh(host);
    this.subscribeToSeasonRefresh(host);
  }

  private static isRoleWindow(
    host: any,
    role: WindowRole,
    widgetTypes: string[],
  ): boolean {
    if ((host?.activeWindowRole || host?.windowRole) === role) {
      return true;
    }
    const layoutId = host?.route?.snapshot?.queryParams?.["layoutId"];
    if (layoutId && layoutId === DEFAULT_WINDOW_LAYOUT_IDS[role]) {
      return true;
    }
    const widgets =
      host?.layout?.widgets || host?.currentRacedayLayout?.widgets || [];
    return (
      Array.isArray(widgets) &&
      widgets.some((w: any) => widgetTypes.includes(w?.widgetType))
    );
  }

  private static subscribeToPredictionRefresh(host: any): void {
    const isPredictionWindow = () =>
      this.isRoleWindow(host, "prediction-results", ["prediction-table"]);

    const raceStreams = [
      host?.raceService?.selectedRace$,
      host?.dataService?.socketConnected$?.pipe?.(filter(Boolean)),
    ].filter(Boolean);
    if (raceStreams.length > 0) {
      host.subscriptions.push(
        merge(...raceStreams).subscribe(() => {
          if (isPredictionWindow() && !host.isDestroyed) {
            this.ensurePredictionDataLoaded(host, true);
          }
        }),
      );
    }

    if (host?.raceService?.participants$) {
      host.subscriptions.push(
        host.raceService.participants$
          .pipe(
            map((list: any[]) =>
              (list || [])
                .map(
                  (p) =>
                    p?.team?.entity_id ||
                    p?.driver?.entity_id ||
                    p?.objectId ||
                    "",
                )
                .filter(Boolean)
                .sort()
                .join(","),
            ),
            distinctUntilChanged(),
            skip(1),
          )
          .subscribe(() => {
            if (isPredictionWindow() && !host.isDestroyed) {
              this.ensurePredictionDataLoaded(host, true);
            }
          }),
      );
    }

    if (host?.raceConnectionService?.raceState$) {
      let evalPollSub: Subscription | undefined;
      host.subscriptions.push(
        host.raceConnectionService.raceState$.subscribe((state: any) => {
          if (!isPredictionWindow() || host.isDestroyed) return;
          if (evalPollSub) {
            evalPollSub.unsubscribe();
            evalPollSub = undefined;
          }
          if (
            state !== RaceState.RACE_OVER &&
            state !== RaceState.UNKNOWN_STATE &&
            !host.isReviewingPastRace &&
            host.evaluationRecord
          ) {
            host.evaluationRecord = null;
            host.cdr?.markForCheck?.();
          }
          this.ensurePredictionDataLoaded(host, true);
          if (state === RaceState.RACE_OVER && !host.evaluationRecord) {
            evalPollSub = timer(250, 500)
              .pipe(
                take(24),
                takeWhile(
                  () =>
                    !host.isDestroyed &&
                    isPredictionWindow() &&
                    !host.evaluationRecord,
                ),
              )
              .subscribe(() => {
                this.ensurePredictionDataLoaded(host, true);
              });
            host.subscriptions.push(evalPollSub);
          }
        }),
      );
    }
  }

  private static subscribeToEloRefresh(host: any): void {
    const isEloWindow = () =>
      this.isRoleWindow(host, "elo-rankings", [
        "elo-table",
        "elo-filter-bar",
        "elo-history-graph",
        "elo-matchups",
      ]);

    if (host?.raceConnectionService?.overallStandingsUpdate$) {
      host.subscriptions.push(
        host.raceConnectionService.overallStandingsUpdate$
          .pipe(debounceTime(250))
          .subscribe(() => {
            if (isEloWindow() && !host.isDestroyed) {
              this.ensureEloDataLoaded(host, true);
            }
          }),
      );
    }

    const resetStreams = [
      host?.raceService?.selectedRace$,
      host?.dataService?.socketConnected$?.pipe?.(filter(Boolean)),
    ].filter(Boolean);
    if (resetStreams.length > 0) {
      host.subscriptions.push(
        merge(...resetStreams).subscribe(() => {
          if (isEloWindow() && !host.isDestroyed) {
            host.cachedOverallAllCount = null;
            host.cachedRaceAllCount = null;
            this.ensureEloDataLoaded(host, true);
          }
        }),
      );
    }

    if (host?.raceService?.currentHeat$) {
      host.subscriptions.push(
        host.raceService.currentHeat$.subscribe((heat: any) => {
          const sig = (heat?.heatDrivers || [])
            .map((d: any) => `${d?.objectId}:${Boolean(d?.isFinished)}`)
            .join("|");
          if (sig && sig !== host._lastEloHeatFinishedSig) {
            const hadPrev = Boolean(host._lastEloHeatFinishedSig?.length);
            host._lastEloHeatFinishedSig = sig;
            if (hadPrev && isEloWindow() && !host.isDestroyed) {
              this.ensureEloDataLoaded(host, true);
            }
          }
        }),
      );
    }

    if (host?.raceConnectionService?.raceState$) {
      host.subscriptions.push(
        host.raceConnectionService.raceState$.subscribe((state: any) => {
          if (!isEloWindow() || host.isDestroyed) return;
          this.ensureEloDataLoaded(host, true);
          if (state === RaceState.RACE_OVER) {
            host.subscriptions.push(
              timer(400).subscribe(() => {
                if (!host.isDestroyed && isEloWindow()) {
                  this.ensureEloDataLoaded(host, true);
                }
              }),
            );
          }
        }),
      );
    }
  }

  private static subscribeToSeasonRefresh(host: any): void {
    const isSeasonWindow = () =>
      this.isRoleWindow(host, "season-results", [
        "season-standings",
        "season-race-breakdown",
      ]);

    if (host?.raceConnectionService?.overallStandingsUpdate$) {
      host.subscriptions.push(
        host.raceConnectionService.overallStandingsUpdate$
          .pipe(debounceTime(250))
          .subscribe(() => {
            if (isSeasonWindow() && !host.isDestroyed) {
              this.ensureSeasonDataLoaded(host, true);
            }
          }),
      );
    }

    const streams = [
      host?.raceService?.selectedRace$,
      host?.raceService?.heats$,
      host?.dataService?.socketConnected$?.pipe?.(filter(Boolean)),
    ].filter(Boolean);
    if (streams.length > 0) {
      host.subscriptions.push(
        merge(...streams).subscribe(() => {
          if (isSeasonWindow() && !host.isDestroyed) {
            this.ensureSeasonDataLoaded(host, true);
          }
        }),
      );
    }

    if (host?.raceConnectionService?.raceState$) {
      host.subscriptions.push(
        host.raceConnectionService.raceState$.subscribe((state: any) => {
          if (!isSeasonWindow() || host.isDestroyed) return;
          this.ensureSeasonDataLoaded(host, true);
          if (state === RaceState.RACE_OVER) {
            host.subscriptions.push(
              timer(400).subscribe(() => {
                if (!host.isDestroyed && isSeasonWindow()) {
                  this.ensureSeasonDataLoaded(host, true);
                }
              }),
            );
          }
        }),
      );
    }
  }
}
