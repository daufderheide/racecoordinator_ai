import { Injectable, signal } from "@angular/core";
import { AudioConfig } from "@app/models/driver";
import { deepCopy } from "@app/utils/clone.utils";

export interface CopiedRaceMedia {
  slots: Record<string, string>;
  audio_slots: Record<string, AudioConfig>;
  driver_audio_overrides?: Record<string, AudioConfig>;
}

/**
 * Stores copied Images & Audio configuration from one race so it can be pasted
 * into another race within the same browser session.
 */
@Injectable({
  providedIn: "root",
})
export class RaceMediaClipboardService {
  private readonly copiedSignal = signal<CopiedRaceMedia | null>(null);

  hasCopied(): boolean {
    return this.copiedSignal() !== null;
  }

  copy(
    race:
      | {
          slots?: Record<string, string>;
          audio_slots?: Record<string, AudioConfig>;
          driver_audio_overrides?: Record<string, AudioConfig>;
        }
      | null
      | undefined,
  ): void {
    if (!race) return;
    this.copiedSignal.set({
      slots: deepCopy(race.slots || {}),
      audio_slots: deepCopy(race.audio_slots || {}),
      driver_audio_overrides: deepCopy(race.driver_audio_overrides || {}),
    });
  }

  getCopied(): CopiedRaceMedia | null {
    const val = this.copiedSignal();
    return val ? deepCopy(val) : null;
  }

  clear(): void {
    this.copiedSignal.set(null);
  }
}
