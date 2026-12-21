import { signal } from "@angular/core";
import {
  AvailableGroup,
  AvailableStep,
  filterHeatsByGroupAndStep,
  getAvailableGroupsForRotation,
  getAvailableSteps,
  getHeatDividerInfo,
  getRotationGroupOptions as getSharedRotationGroupOptions,
  HeatDividerInfo,
  loadShowGroupDividersPreference,
  loadShowStepDividersPreference,
  saveShowGroupDividersPreference,
  saveShowStepDividersPreference,
} from "@app/components/shared/heats-filter-bar/heats-filter.utils";
import { ICustomHeat, ICustomRotation } from "@app/proto/antigravity";
import { TranslationService } from "@app/services/translation.service";

import { LocalRotation, rotationHasStepUps } from "./rotation-export.utils";

export function hasRotationGroupFilter(
  rotation: LocalRotation | ICustomRotation,
): boolean {
  return (rotation.heats || []).some((h) => (h.group || 0) > 0);
}

export function hasRotationStepFilter(
  rotation: LocalRotation | ICustomRotation,
): boolean {
  return rotationHasStepUps(rotation);
}

export function getRotationAvailableGroups(
  rotation: LocalRotation | ICustomRotation,
  translationService: TranslationService,
): AvailableGroup[] {
  return getAvailableGroupsForRotation(
    rotation.heats || [],
    translationService,
  );
}

export function getRotationAvailableSteps(
  rotation: LocalRotation | ICustomRotation,
  translationService: TranslationService,
): AvailableStep[] {
  return getAvailableSteps(rotation.heats || [], translationService);
}

export function getRotationGroupOptions(
  rotation: LocalRotation | ICustomRotation,
  translationService: TranslationService,
): { index: number; name: string }[] {
  return getSharedRotationGroupOptions(
    rotation.heats || [],
    translationService,
  );
}

export function filterRotationHeats(
  rotation: LocalRotation | ICustomRotation,
): ICustomHeat[] {
  const localRot = rotation as LocalRotation;
  return filterHeatsByGroupAndStep(
    rotation.heats || [],
    localRot.selectedGroup ?? null,
    localRot.selectedStep ?? null,
  );
}

export function getActiveRotation(
  rotations: LocalRotation[],
): LocalRotation | undefined {
  return rotations.find((r) => r.isExpanded) || rotations[0];
}

export function getRotationDriverGroupBadge(
  rotations: LocalRotation[],
  driverId: number | null | undefined,
): string | null {
  if (!driverId || driverId <= 0) return null;
  const activeRot = getActiveRotation(rotations);
  if (!activeRot || !hasRotationGroupFilter(activeRot)) return null;

  const heat = activeRot.heats?.find((h) =>
    h.driverIndices?.includes(driverId),
  );
  if (!heat) return null;
  return `G${(heat.group || 0) + 1}`;
}

export function getRotationDriverStepBadge(
  rotations: LocalRotation[],
  driverId: number | null | undefined,
): string | null {
  if (!driverId || driverId <= 0) return null;
  const activeRot = getActiveRotation(rotations);
  if (!activeRot || !hasRotationStepFilter(activeRot)) return null;

  const heat = activeRot.heats?.find((h) =>
    h.driverIndices?.includes(driverId),
  );
  if (!heat) return null;
  return `S${heat.step || 1}`;
}

/**
 * The group/step filter and the divider switches of the heat grid: which heats
 * show, and the group and step dividers between them.
 */
export class RotationFilterView {
  readonly showGroupDividers = signal<boolean>(
    loadShowGroupDividersPreference(),
  );
  readonly showStepDividers = signal<boolean>(loadShowStepDividersPreference());
  readonly hasGroupFilter = hasRotationGroupFilter;
  readonly hasStepFilter = hasRotationStepFilter;
  readonly heats = filterRotationHeats;

  constructor(private readonly t: TranslationService) {}

  toggleGroupDividers(show: boolean): void {
    this.showGroupDividers.set(show);
    saveShowGroupDividersPreference(show);
  }

  toggleStepDividers(show: boolean): void {
    this.showStepDividers.set(show);
    saveShowStepDividersPreference(show);
  }

  /** The divider above the visible heat at this index, or null. */
  divider(rotation: LocalRotation, index: number): HeatDividerInfo | null {
    // The grid draws its own purple "Step n ends here" row, so only group
    // dividers come from here.
    if (!this.showGroupDividers()) return null;
    return getHeatDividerInfo(
      filterRotationHeats(rotation),
      index,
      rotationHasStepUps(rotation),
      hasRotationGroupFilter(rotation),
      this.t,
      undefined,
      false,
      this.showGroupDividers(),
    );
  }

  groups(rotation: LocalRotation): AvailableGroup[] {
    return getRotationAvailableGroups(rotation, this.t);
  }

  steps(rotation: LocalRotation): AvailableStep[] {
    return getRotationAvailableSteps(rotation, this.t);
  }

  /** Indices in `rotation.heats` of the visible heats, in order. */
  visibleIndices(rotation: LocalRotation | undefined): number[] {
    if (!rotation) return [];
    const all = rotation.heats || [];
    return filterRotationHeats(rotation).map((h) => all.indexOf(h));
  }

  setGroup(rotation: LocalRotation, group: number | null): void {
    rotation.selectedGroup = group;
  }

  setStep(rotation: LocalRotation, step: number | null): void {
    rotation.selectedStep = step;
  }

  clear(rotation: LocalRotation): void {
    rotation.selectedGroup = null;
    rotation.selectedStep = null;
  }
}
