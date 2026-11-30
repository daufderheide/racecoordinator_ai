import { HttpClient } from "@angular/common/http";
import { inject, Injectable, Injector } from "@angular/core";
import { BehaviorSubject } from "rxjs";
import { DataService } from "@app/data.service";
import { PaceBaseline } from "@app/utils/tech-flags.utils";

/**
 * Each driver's usual pace in earlier runs of the current race (#1262), for the historical pace
 * tech flag. Loaded once per race and shared by the results pages.
 */
@Injectable({
  providedIn: "root",
})
export class TechFlagPaceService {
  private readonly injector = inject(Injector);
  private readonly baselinesSubject = new BehaviorSubject<
    Map<string, PaceBaseline>
  >(new Map());
  /** By driver id; a new map each time they're loaded. */
  readonly baselines$ = this.baselinesSubject.asObservable();
  private loadedKey: string | null = null;

  get baselines(): Map<string, PaceBaseline> {
    return this.baselinesSubject.value;
  }

  /**
   * Loads the baselines for a race, unless they're already loaded for it. The key tells races
   * apart, for example the race id and its start time.
   */
  load(key: string | null | undefined): void {
    if (!key || key === this.loadedKey) return;
    // Looked up here, so pages that never show the flags don't need HTTP.
    const http = this.injector.get(HttpClient, null);
    const data = this.injector.get(DataService, null);
    if (!http || !data) return;
    this.loadedKey = key;
    const url = `${data.getBaseUrl()}/api/races/current/pace-baselines`;
    http.get<PaceBaseline[]>(url).subscribe({
      next: (list) => {
        if (key !== this.loadedKey) return;
        const map = new Map<string, PaceBaseline>();
        for (const b of list ?? []) {
          if (b?.driver_id) map.set(b.driver_id, b);
        }
        this.baselinesSubject.next(map);
      },
      error: () => {
        // Without history the other rules still work; try again on the next load.
        if (key === this.loadedKey) this.loadedKey = null;
      },
    });
  }
}

/** The key for a race's baselines: the race and when it started. */
export function paceBaselineKey(
  race: { entity_id?: string; start_time_millis?: number } | null | undefined,
): string | null {
  if (!race?.entity_id) return null;
  return `${race.entity_id}:${race.start_time_millis ?? ""}`;
}
