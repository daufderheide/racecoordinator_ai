import {
  loadCollapsedPreference,
  saveCollapsedPreference,
  SitOutCollapseController,
} from "@app/components/shared/heats-filter-bar/sit-out-collapse.helper";
import { RaceParticipant } from "@app/models/race_participant";
import { Heat } from "@app/race/heat";

export const MODIFY_HEATS_RACING_COLLAPSED_KEY =
  "rc_modify_heats_racing_collapsed";
export const MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY =
  "rc_modify_heats_available_collapsed";
export const MODIFY_HEATS_SIT_OUTS_STATE_KEY = "rc_modify_heats_sit_outs_state";

export interface ModifyHeatsExpandersContext {
  getVisibleHeats: () => readonly Heat[];
  getAllHeats: () => readonly Heat[];
  getSitOuts: (heat: Heat) => readonly RaceParticipant[];
}

/**
 * Manages persistent expand/collapse state for Modify Heats pool sections and
 * per-heat sit-out drawers.
 */
export class ModifyHeatsExpanders {
  racingCollapsed = loadCollapsedPreference(
    MODIFY_HEATS_RACING_COLLAPSED_KEY,
    false,
  );
  availableCollapsed = loadCollapsedPreference(
    MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY,
    false,
  );
  readonly sitOuts = new SitOutCollapseController({
    defaultCollapsed: true,
    storageKey: MODIFY_HEATS_SIT_OUTS_STATE_KEY,
  });

  constructor(private readonly ctx: ModifyHeatsExpandersContext) {}

  toggleRacing(): void {
    this.racingCollapsed = !this.racingCollapsed;
    saveCollapsedPreference(
      MODIFY_HEATS_RACING_COLLAPSED_KEY,
      this.racingCollapsed,
    );
  }

  toggleAvailable(): void {
    this.availableCollapsed = !this.availableCollapsed;
    saveCollapsedPreference(
      MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY,
      this.availableCollapsed,
    );
  }

  sitOutKeys(): string[] {
    const allHeats = this.ctx.getAllHeats();
    return this.ctx
      .getVisibleHeats()
      .filter((heat) => this.ctx.getSitOuts(heat).length > 0)
      .map((heat) => heat.objectId || String(allHeats.indexOf(heat)));
  }

  hasAnySitOuts(): boolean {
    return this.sitOutKeys().length > 0;
  }

  isHeatCollapsed(heat: Heat, hIdx: number): boolean {
    return this.sitOuts.isCollapsed(heat.objectId || String(hIdx));
  }

  toggleHeat(heat: Heat, hIdx: number): void {
    this.sitOuts.toggleHeat(heat.objectId || String(hIdx));
  }

  areAllCollapsed(): boolean {
    return this.sitOuts.areAllCollapsed(this.sitOutKeys());
  }

  toggleAll(): void {
    this.sitOuts.toggleAll(this.sitOutKeys());
  }
}
