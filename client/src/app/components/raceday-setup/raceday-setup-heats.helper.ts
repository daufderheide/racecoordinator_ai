import { Subscription } from "rxjs";
import { activeRace } from "@app/components/raceday-setup/layouts/raceday-layout";

/** Where a seed drives for the first time. Both count from 1. */
export interface FirstHeat {
  heat: number;
  lane: number;
}

/** First heat and lane by seed (1 = top of the racing list). */
export type FirstHeats = Record<number, FirstHeat>;

const DEBOUNCE_MS = 120;

interface HeatsState {
  key: string;
  raceId: string;
  timer?: ReturnType<typeof setTimeout>;
  sub?: Subscription;
}

const states = new WeakMap<object, HeatsState>();

/** Reads the server's heat list: the first heat each seed is in. */
export function firstHeatsOf(heats: any[] | undefined): FirstHeats {
  const out: FirstHeats = {};
  (heats ?? []).forEach((heat, i) => {
    for (const lane of heat?.lanes ?? []) {
      const seed = Number(lane?.driverNumber);
      // 0 is an empty lane, -1 a step-up place that is not known yet.
      if (!(seed > 0) || out[seed]) continue;
      out[seed] = {
        heat: Number(heat.heatNumber) || i + 1,
        lane: Number(lane.laneNumber),
      };
    }
  });
  return out;
}

/**
 * Asks the server which heat and lane each seed starts in, using the selected
 * race's own rotation. Seeds alone decide this, so it only asks again when the
 * race or the number of drivers changes.
 */
export class RacedaySetupHeatsHelper {
  static onLineupOrRaceChanged(host: any): void {
    if (!host) return;
    const race: any = activeRace(host);
    const count = host.selectedParticipants?.length ?? 0;
    // With lane choice, drivers pick their lanes later: nothing to show yet.
    const raceId =
      count > 0 && !race?.driver_lane_selection ? race?.entity_id || "" : "";
    const key = raceId ? `${raceId}|${count}` : "";
    const state = states.get(host) ?? { key: "", raceId: "" };
    states.set(host, state);
    if (key === state.key) return;

    RacedaySetupHeatsHelper.cancel(state);
    // Another race: its heats differ completely. Same race: keep the old
    // ones for the moment the new ones take, so the list doesn't flicker.
    if (raceId !== state.raceId) {
      host.firstHeats = {};
      host.heatCount = 0;
    }
    state.key = key;
    state.raceId = raceId;
    if (!key) return;
    state.timer = setTimeout(() => {
      state.timer = undefined;
      RacedaySetupHeatsHelper.load(host, state, raceId, count);
    }, DEBOUNCE_MS);
  }

  static destroy(host: any): void {
    const state = host && states.get(host);
    if (state) RacedaySetupHeatsHelper.cancel(state);
  }

  private static load(
    host: any,
    state: HeatsState,
    raceId: string,
    count: number,
  ): void {
    const done = (heats: FirstHeats, heatCount: number) => {
      host.firstHeats = heats;
      host.heatCount = heatCount;
      host.cdr?.markForCheck?.();
    };
    state.sub = host.dataService?.generateHeats?.(raceId, count)?.subscribe({
      next: (res: any) =>
        done(firstHeatsOf(res?.heats), res?.heats?.length ?? 0),
      error: () => {
        // Ask again at the next change instead of showing wrong places.
        state.key = "";
        done({}, 0);
      },
    });
  }

  private static cancel(state: HeatsState): void {
    clearTimeout(state.timer);
    state.timer = undefined;
    state.sub?.unsubscribe();
    state.sub = undefined;
  }
}
