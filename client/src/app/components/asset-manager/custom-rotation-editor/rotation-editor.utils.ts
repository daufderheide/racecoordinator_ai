import { CdkDragDrop } from "@angular/cdk/drag-drop";
import {
  IAssetMessage,
  ICustomHeat,
  ICustomRotation,
} from "@app/proto/antigravity";
import { GuideStep } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { TranslationService } from "@app/services/translation.service";
import { deepCopy } from "@app/utils/clone.utils";

import {
  assignCustomRotationStepNumbers,
  buildRotationsAssetExportJson,
  buildSingleRotationExportJson,
  downloadJsonFile,
  findSortedInsertionIndex,
  LocalRotation,
  sortRotationsByDrivers,
} from "./rotation-export.utils";
import { filterRotationHeats } from "./rotation-filter.helper";

export interface VirtualDriver {
  id: number;
  name: string;
}

export interface StepUpDriver {
  id: number;
  stepUpIndex: number;
  name: string;
}

export function generateVirtualDrivers(count: number): VirtualDriver[] {
  const list: VirtualDriver[] = [];
  for (let i = 1; i <= count; i++) {
    list.push({ id: i, name: `Driver ${i}` });
  }
  return list;
}

export function generateStepUpDrivers(count: number): StepUpDriver[] {
  const list: StepUpDriver[] = [];
  for (let i = 1; i <= count; i++) {
    list.push({
      id: -i,
      stepUpIndex: i,
      name: `Step-Up ${i}`,
    });
  }
  return list;
}

export function calculateMaxDriverAndStepUp(rotations: LocalRotation[]): {
  maxDriverId: number;
  maxStepUpId: number;
} {
  let maxDriverId = 0;
  let maxStepUpId = 0;
  rotations.forEach((rot) => {
    if (rot.numDrivers && rot.numDrivers > maxDriverId) {
      maxDriverId = rot.numDrivers;
    }
    rot.heats?.forEach((heat) => {
      heat.driverIndices?.forEach((id) => {
        if (id && id > maxDriverId) {
          maxDriverId = id;
        } else if (id && id < 0) {
          const stepUpIdx = -id;
          if (stepUpIdx > maxStepUpId) {
            maxStepUpId = stepUpIdx;
          }
        }
      });
    });
  });
  return { maxDriverId, maxStepUpId };
}

export function buildHeatDropListIds(
  rotations: LocalRotation[],
  numLanes: number,
): string[] {
  const ids = ["driver-pool", "step-up-pool"];
  rotations.forEach((rot, rotIdx) => {
    if (rot.isExpanded) {
      rot.heats?.forEach((h, hIdx) => {
        for (let lIdx = 0; lIdx < numLanes; lIdx++) {
          ids.push(`rot-${rotIdx}-heat-${hIdx}-lane-${lIdx}`);
        }
      });
    }
  });
  return ids;
}

export function adjustHeatLanes(
  rotations: LocalRotation[],
  numLanes: number,
): void {
  rotations.forEach((rot) => {
    rot.heats?.forEach((heat) => {
      const currentIndices = heat.driverIndices || [];
      if (currentIndices.length < numLanes) {
        heat.driverIndices = [
          ...currentIndices,
          ...new Array(numLanes - currentIndices.length).fill(0),
        ];
      } else if (currentIndices.length > numLanes) {
        heat.driverIndices = currentIndices.slice(0, numLanes);
      }
    });
  });
}

export function generateUniqueRotationAssetName(
  baseName: string = "New Custom Rotation",
  allAssets: IAssetMessage[],
  currentAssetId?: string,
): string {
  const pattern = /(_\d+|\s+\d+)$/;
  const base = baseName.replace(pattern, "");
  let index = 1;
  let candidate = `${base} ${index}`;
  while (
    allAssets.some(
      (a) =>
        a.type === "custom_rotation" &&
        a.name?.trim().toLowerCase() === candidate.toLowerCase() &&
        (!currentAssetId || a.model?.entityId !== currentAssetId),
    )
  ) {
    index++;
    candidate = `${base} ${index}`;
  }
  return candidate;
}

export function handleRotationDrop(
  event: CdkDragDrop<any>,
  internalRotations: LocalRotation[],
): boolean {
  const fromId = event.previousContainer.id;
  const toId = event.container.id;

  if (
    (fromId === "driver-pool" || fromId === "step-up-pool") &&
    toId.startsWith("rot-")
  ) {
    const parts = toId.split("-");
    const rotIdx = parseInt(parts[1], 10);
    const heatIdx = parseInt(parts[3], 10);
    const laneIdx = parseInt(parts[5], 10);

    const rotation = internalRotations[rotIdx];
    const heat = rotation?.heats?.[heatIdx];
    if (heat && heat.driverIndices) {
      const driverId = event.item.data.id;
      heat.driverIndices[laneIdx] = driverId;
      return true;
    }
  } else if (fromId.startsWith("rot-") && toId.startsWith("rot-")) {
    const fromParts = fromId.split("-");
    const fromRotIdx = parseInt(fromParts[1], 10);
    const fromHeatIdx = parseInt(fromParts[3], 10);
    const fromLaneIdx = parseInt(fromParts[5], 10);

    const parts = toId.split("-");
    const rotIdx = parseInt(parts[1], 10);
    const heatIdx = parseInt(parts[3], 10);
    const laneIdx = parseInt(parts[5], 10);

    if (fromRotIdx === rotIdx) {
      const rotation = internalRotations[rotIdx];
      const fromHeat = rotation?.heats?.[fromHeatIdx];
      const toHeat = rotation?.heats?.[heatIdx];

      if (
        fromHeat &&
        toHeat &&
        fromHeat.driverIndices &&
        toHeat.driverIndices
      ) {
        const temp = fromHeat.driverIndices[fromLaneIdx];
        fromHeat.driverIndices[fromLaneIdx] = toHeat.driverIndices[laneIdx];
        toHeat.driverIndices[laneIdx] = temp;
        return true;
      }
    }
  } else if (
    fromId.startsWith("rot-") &&
    (toId === "driver-pool" || toId === "step-up-pool")
  ) {
    const fromParts = fromId.split("-");
    const fromRotIdx = parseInt(fromParts[1], 10);
    const fromHeatIdx = parseInt(fromParts[3], 10);
    const fromLaneIdx = parseInt(fromParts[5], 10);

    const rotation = internalRotations[fromRotIdx];
    const heat = rotation?.heats?.[fromHeatIdx];
    if (heat && heat.driverIndices) {
      heat.driverIndices[fromLaneIdx] = 0;
      return true;
    }
  }
  return false;
}

export function initializeRotationOriginalHeatNumbers(
  rotations: (ICustomRotation | LocalRotation)[],
): void {
  rotations.forEach((rot) => {
    rot.heats?.forEach((heat: any, hIdx: number) => {
      if (
        heat.originalHeatNumber === undefined ||
        heat.originalHeatNumber === null
      ) {
        heat.originalHeatNumber = hIdx + 1;
      }
    });
  });
}

export function getOriginalHeatDisplay(
  heat: ICustomHeat | null | undefined,
): string {
  if (!heat) return "--";
  const orig = (heat as any).originalHeatNumber;
  return orig !== undefined && orig !== null ? `${orig}` : "--";
}

export function syncRotationDriverCounts(rotations: LocalRotation[]): void {
  rotations.forEach((rot) => {
    let maxDriverInHeats = 0;
    rot.heats?.forEach((heat) => {
      heat.driverIndices?.forEach((id) => {
        if (id && id > maxDriverInHeats) {
          maxDriverInHeats = id;
        }
      });
    });
    if (maxDriverInHeats > (rot.numDrivers || 0)) {
      rot.numDrivers = maxDriverInHeats;
    }
  });
}

export function restoreRotationsWithExpandedState(
  stateRotations: ICustomRotation[],
  currentRotations: LocalRotation[],
): LocalRotation[] {
  const oldMap = new Map<number, boolean>();
  currentRotations.forEach((r) => {
    if (r.numDrivers !== undefined && r.numDrivers !== null) {
      oldMap.set(r.numDrivers, !!r.isExpanded);
    }
  });

  return deepCopy(stateRotations).map((r: any) => ({
    ...r,
    isExpanded:
      r.numDrivers !== undefined && r.numDrivers !== null
        ? oldMap.has(r.numDrivers)
          ? oldMap.get(r.numDrivers)
          : true
        : true,
  }));
}

export function isRotationNameUnique(
  name: string,
  allAssets: IAssetMessage[],
  currentAssetId?: string,
): boolean {
  const trimmed = (name || "").trim();
  if (!trimmed) {
    return false;
  }
  return !allAssets.some(
    (a) =>
      a.type === "custom_rotation" &&
      a.name?.trim().toLowerCase() === trimmed.toLowerCase() &&
      a.model?.entityId !== currentAssetId,
  );
}

export function getRotationUnsavedReasons(
  assetName: string,
  isNameUnique: boolean,
  rotations: LocalRotation[],
  hasValidationErrors: boolean,
  isSaving: boolean,
  isDirty: boolean,
): string[] {
  const reasons: string[] = [];
  const nameTrimmed = (assetName || "").trim();
  if (!nameTrimmed) {
    reasons.push("DISCARD_REASON_ROTATION_NAME_EMPTY");
  } else if (!isNameUnique) {
    reasons.push("DISCARD_REASON_ROTATION_NAME_DUPLICATE");
  }

  if (rotations.length === 0) {
    reasons.push("DISCARD_REASON_ROTATION_EMPTY");
  } else if (hasValidationErrors) {
    reasons.push("DISCARD_REASON_ROTATION_ERRORS");
  }

  if (isSaving) {
    reasons.push("DISCARD_REASON_SAVING");
  } else if (reasons.length === 0 && isDirty) {
    reasons.push("DISCARD_REASON_EXIT_TOO_QUICKLY");
  }

  return reasons;
}

export function calculateWindowScale(
  windowWidth: number,
  windowHeight: number,
  targetWidth = 1600,
  targetHeight = 900,
): number {
  const scaleX = windowWidth / targetWidth;
  const scaleY = windowHeight / targetHeight;
  return Math.min(scaleX, scaleY);
}

export function insertRotationSorted(
  rotations: LocalRotation[],
  newRot: LocalRotation,
): void {
  const insertIdx = findSortedInsertionIndex(rotations, newRot.numDrivers || 0);
  if (insertIdx === -1) {
    rotations.push(newRot);
  } else {
    rotations.splice(insertIdx, 0, newRot);
  }
}

export function areAllRotationsExpanded(rotations: LocalRotation[]): boolean {
  return rotations.length > 0 && rotations.every((r) => !!r.isExpanded);
}

export function toggleAllRotationsExpanded(
  rotations: LocalRotation[],
  forcedState?: boolean,
): void {
  if (rotations.length === 0) {
    return;
  }
  const next =
    forcedState !== undefined
      ? forcedState
      : !areAllRotationsExpanded(rotations);
  rotations.forEach((r) => {
    r.isExpanded = next;
  });
}

export function appendHeatToRotation(
  rotation: ICustomRotation,
  numLanes: number,
): void {
  if (!rotation.heats) {
    rotation.heats = [];
  }
  rotation.heats.push({
    driverIndices: new Array(numLanes).fill(0),
    group: 0,
    isStepUpBoundary: false,
    step: 1,
  });
  assignCustomRotationStepNumbers(rotation);
}

export function reorderFilteredRotationHeat(
  rotation: LocalRotation,
  previousIndex: number,
  currentIndex: number,
): boolean {
  if (!rotation.heats || previousIndex === currentIndex) {
    return false;
  }
  const filtered = filterRotationHeats(rotation);
  const realPrevIndex = rotation.heats.indexOf(filtered[previousIndex]);
  const realTargetIndex = rotation.heats.indexOf(filtered[currentIndex]);
  if (realPrevIndex === -1 || realTargetIndex === -1) {
    return false;
  }
  const [moved] = rotation.heats.splice(realPrevIndex, 1);
  rotation.heats.splice(realTargetIndex, 0, moved);
  assignCustomRotationStepNumbers(rotation);
  return true;
}

export async function exportSingleRotationHelper(
  assetName: string,
  numLanes: number,
  rotation: LocalRotation,
  logger: LoggerService,
): Promise<void> {
  const { fileName, jsonContent } = buildSingleRotationExportJson(
    assetName,
    numLanes,
    rotation,
  );
  await downloadJsonFile(fileName, jsonContent);
  logger.info(
    `Exported rotation for ${rotation.numDrivers || 0} drivers completed`,
  );
}

export async function exportRotationsAssetHelper(
  assetName: string,
  numLanes: number,
  rotations: LocalRotation[],
  logger: LoggerService,
): Promise<void> {
  const sortedRotations = sortRotationsByDrivers([...rotations]);
  const { fileName, jsonContent } = buildRotationsAssetExportJson(
    assetName,
    numLanes,
    sortedRotations,
  );
  await downloadJsonFile(fileName, jsonContent);
  logger.info("Export asset process completed");
}

export function buildCustomRotationHelpSteps(
  t: TranslationService,
): GuideStep[] {
  return [
    {
      title: t.translate("CRE_HELP_WELCOME_TITLE"),
      content: t.translate("CRE_HELP_WELCOME_CONTENT"),
      position: "center",
    },
    {
      targetId: "driver-pool",
      selector: "#driver-pool",
      title: t.translate("CRE_HELP_DRIVER_POOL_TITLE"),
      content: t.translate("CRE_HELP_DRIVER_POOL_CONTENT"),
      position: "right",
    },
    {
      targetId: "step-up-pool",
      selector: "#step-up-pool",
      title: t.translate("CRE_HELP_STEP_UP_POOL_TITLE"),
      content: t.translate("CRE_HELP_STEP_UP_POOL_CONTENT"),
      position: "right",
    },
  ];
}
