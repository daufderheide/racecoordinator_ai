import { ICustomHeat } from "@app/proto/antigravity";

import { NormalizedPreviewHeat } from "./heat-list.component";

export interface ComputeChecksRotation {
  numDrivers: number;
  heats: ICustomHeat[];
}

/** Converts preview heat payloads from `/api/heats/preview` into normalized rows with `ICustomHeat` data. */
export function normalizePreviewHeats(heats: any[]): NormalizedPreviewHeat[] {
  return (heats || []).map((heat, idx) => {
    const lanes = heat?.lanes || [];
    const driverIndices = lanes.map((lane: any) => {
      if (lane?.isStepUp) {
        return -(lane.stepUpIndex && lane.stepUpIndex > 0
          ? lane.stepUpIndex
          : 1);
      }
      return lane?.driverNumber && lane.driverNumber > 0
        ? lane.driverNumber
        : 0;
    });
    const group = heat?.group ?? 0;
    const step = heat?.step && heat.step > 0 ? heat.step : 1;
    const isStepUpBoundary = !!heat?.isStepUpBoundary;
    return {
      raw: heat,
      heatNumber: heat?.heatNumber ?? idx + 1,
      group,
      step,
      isStepUpBoundary,
      lanes,
      customHeat: {
        driverIndices,
        group,
        step,
        isStepUpBoundary,
      },
    };
  });
}
