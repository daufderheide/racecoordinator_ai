import { Subscription } from "rxjs";
import { activeRace } from "@app/components/raceday-setup/layouts/raceday-layout";
import { PredictionSnapshot } from "@app/services/race-prediction.service";

import { isDriver, Participant } from "./raceday-setup-participant.helper";

const DEBOUNCE_MS = 120;

interface PredictionHostState {
  timer?: ReturnType<typeof setTimeout>;
  sub?: Subscription;
}

const hostStateMap = new WeakMap<object, PredictionHostState>();

function getState(host: object): PredictionHostState {
  let state = hostStateMap.get(host);
  if (!state) {
    state = {};
    hostStateMap.set(host, state);
  }
  return state;
}

function clearPending(host: object): void {
  const state = hostStateMap.get(host);
  if (!state) return;
  if (state.timer !== undefined) {
    clearTimeout(state.timer);
    state.timer = undefined;
  }
  if (state.sub) {
    state.sub.unsubscribe();
    state.sub = undefined;
  }
}

function participantIdsOf(host: any): string[] {
  const list: Participant[] = host?.selectedParticipants || [];
  return list
    .map((p) =>
      typeof host?.getParticipantUniqueId === "function"
        ? host.getParticipantUniqueId(p)
        : (isDriver(p) ? "d_" : "t_") + p.entity_id,
    )
    .filter((id: string) => !!id);
}

/**
 * Loads transient pre-race projections for the currently selected race and
 * lineup in Race Day Setup, debouncing rapid lineup edits and skipping fetches
 * while the Projections tab is inactive.
 */
export class RacedaySetupPredictionHelper {
  static currentKey(host: any): string {
    const race = host ? activeRace(host) : undefined;
    const raceId = race?.entity_id || "";
    const ids = participantIdsOf(host);
    if (!raceId || ids.length === 0) return "";
    return `${raceId}|${ids.join(",")}`;
  }

  static setActive(host: any, active: boolean): void {
    if (!host) return;
    host.preRaceProjectionsActive = active;
    if (!active) {
      clearPending(host);
      host.preRacePredictionLoading = false;
      return;
    }
    const key = RacedaySetupPredictionHelper.currentKey(host);
    if (!key) {
      host.preRacePrediction = null;
      host.preRacePredictionLoading = false;
      host.lastPreRacePredictionKey = "";
      return;
    }
    if (key !== host.lastPreRacePredictionKey) {
      RacedaySetupPredictionHelper.loadNow(host);
    }
  }

  static onLineupOrRaceChanged(host: any): void {
    if (!host) return;
    const key = RacedaySetupPredictionHelper.currentKey(host);
    if (!key) {
      clearPending(host);
      host.preRacePrediction = null;
      host.preRacePredictionLoading = false;
      host.lastPreRacePredictionKey = "";
      host.cdr?.markForCheck?.();
      return;
    }
    if (key === host.lastPreRacePredictionKey) {
      return;
    }
    host.preRacePrediction = null;
    host.lastPreRacePredictionKey = "";
    if (!host.preRaceProjectionsActive) {
      clearPending(host);
      host.preRacePredictionLoading = false;
      return;
    }
    RacedaySetupPredictionHelper.scheduleLoad(host);
  }

  static refresh(host: any): void {
    if (!host) return;
    host.lastPreRacePredictionKey = "";
    RacedaySetupPredictionHelper.loadNow(host, true);
  }

  static scheduleLoad(host: any): void {
    clearPending(host);
    const state = getState(host);
    host.preRacePredictionLoading = true;
    host.cdr?.markForCheck?.();
    state.timer = setTimeout(() => {
      state.timer = undefined;
      RacedaySetupPredictionHelper.loadNow(host, true);
    }, DEBOUNCE_MS);
  }

  static loadNow(host: any, force = false): void {
    const race = host ? activeRace(host) : undefined;
    const raceId = race?.entity_id || "";
    const driverIds = participantIdsOf(host);
    const key = RacedaySetupPredictionHelper.currentKey(host);

    if (!key || !raceId || driverIds.length === 0) {
      clearPending(host);
      host.preRacePrediction = null;
      host.preRacePredictionLoading = false;
      host.lastPreRacePredictionKey = "";
      host.cdr?.markForCheck?.();
      return;
    }

    if (
      !force &&
      key === host.lastPreRacePredictionKey &&
      host.preRacePrediction !== null
    ) {
      return;
    }

    // Always preview real race history only (never demo races), matching ELO rankings.
    const preview$ = host.racePredictionService?.previewPreRacePredictions?.(
      raceId,
      driverIds,
      false,
    );
    if (!preview$) {
      host.preRacePrediction = null;
      host.preRacePredictionLoading = false;
      host.cdr?.markForCheck?.();
      return;
    }

    clearPending(host);
    const state = getState(host);
    host.preRacePredictionLoading = true;
    host.cdr?.markForCheck?.();

    state.sub = preview$.subscribe({
      next: (snap: PredictionSnapshot | null) => {
        state.sub = undefined;
        if (RacedaySetupPredictionHelper.currentKey(host) !== key) {
          return;
        }
        host.preRacePrediction = snap;
        host.lastPreRacePredictionKey = snap ? key : "";
        host.preRacePredictionLoading = false;
        host.cdr?.markForCheck?.();
      },
      error: () => {
        state.sub = undefined;
        if (RacedaySetupPredictionHelper.currentKey(host) !== key) {
          return;
        }
        host.preRacePrediction = null;
        host.lastPreRacePredictionKey = "";
        host.preRacePredictionLoading = false;
        host.cdr?.markForCheck?.();
      },
    });
  }

  static destroy(host: any): void {
    if (host) {
      clearPending(host);
    }
  }
}
