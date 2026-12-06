import { Heat } from "@app/race/heat";

export interface CustomHeatConfig {
  driverIndices?: number[];
  driver_indices?: number[];
  group?: number;
  isStepUpBoundary?: boolean;
  is_step_up_boundary?: boolean;
  stepUpBoundary?: boolean;
  step?: number;
}

export interface CustomRotationConfig {
  numDrivers?: number;
  num_drivers?: number;
  heats?: CustomHeatConfig[];
  description?: string;
}

export interface LaneChoiceRotationOptions {
  customRotations?: CustomRotationConfig[];
  soloLaneIndex?: number;
  templateHeats?: Heat[];
  group?: number;
  step?: number;
  isStepUp?: boolean;
  totalDriverCount?: number;
  stepUp?: number;
}

export interface SimulatedHeatMeta {
  group?: number;
  step?: number;
  isStepUpBoundary?: boolean;
}

export interface SimulationResult {
  heats: number[][];
  meta: SimulatedHeatMeta[];
}

export class ModifyHeatsLaneChoiceRotationHelper {
  /**
   * Generates rotation sequence according to race rotation type.
   */
  public static getRotationSequence(
    numLanes: number,
    rotationType: string,
    customSequence?: number[],
  ): number[] {
    const isCustom =
      rotationType === "CustomRoundRobin" || rotationType === "Custom";
    if (isCustom && customSequence && customSequence.length > 0) {
      return [...customSequence];
    }

    if (rotationType === "EuropeanRoundRobin") {
      const seq: number[] = [];
      for (let i = 0; i < numLanes; i += 2) {
        seq.push(i + 1);
      }
      let evenLane = numLanes % 2 !== 0 ? numLanes - 1 : numLanes;
      for (let i = numLanes; i > 1; i -= 2) {
        seq.push(evenLane);
        evenLane -= 2;
      }
      return seq;
    }

    const seq: number[] = [];
    for (let i = 0; i < numLanes; i++) {
      seq.push(i + 1);
    }
    return seq;
  }

  /**
   * Simulates rotation on dummy driver indices 0..D-1 across all heats of the set.
   */
  public static simulateRotationInternal(
    numLanes: number,
    driverCount: number,
    rotationType: string,
    customSequence?: number[],
    timesThrough: number = 1,
    reverseHeats: boolean = false,
    options?: LaneChoiceRotationOptions,
    extractTemplateFallback?: () => SimulationResult | null,
  ): SimulationResult {
    if (numLanes <= 0 || driverCount <= 0) {
      return { heats: [], meta: [] };
    }

    if (rotationType === "Custom") {
      return this.simulateCustomRotation(
        numLanes,
        driverCount,
        timesThrough,
        reverseHeats,
        options,
        extractTemplateFallback,
      );
    }

    let baseHeats: number[][];
    switch (rotationType) {
      case "SingleHeat":
        baseHeats = this.simulateSingleHeat(numLanes, driverCount);
        break;
      case "SingleHeatSolo":
        baseHeats = this.simulateSingleHeatSolo(
          numLanes,
          driverCount,
          options?.soloLaneIndex ?? 0,
        );
        break;
      case "SingleHeatSoloAllLanes":
      case "SingleHeatSoloAllLanesAccumulate":
        baseHeats = this.simulateSingleHeatSoloAllLanes(numLanes, driverCount);
        break;
      default:
        baseHeats = this.simulateRoundRobinBase(
          numLanes,
          driverCount,
          rotationType,
          customSequence,
        );
        break;
    }

    const heats = this.applyTimesThroughAndReverse(
      baseHeats,
      timesThrough,
      reverseHeats,
    );
    return { heats, meta: heats.map(() => ({})) };
  }

  private static simulateRoundRobinBase(
    numLanes: number,
    driverCount: number,
    rotationType: string,
    customSequence?: number[],
  ): number[][] {
    const seq = this.getRotationSequence(
      numLanes,
      rotationType,
      customSequence,
    );
    const friendly = rotationType === "FriendlyRoundRobin";
    const numHeats = Math.max(driverCount, seq.length);
    const baseHeats: number[][] = [];

    for (let h = 0; h < numHeats; h++) {
      const heatLanes: number[] = new Array(numLanes).fill(-1);
      for (let d = 0; d < driverCount; d++) {
        const v = (h + d) % numHeats;
        if (v < seq.length) {
          const lane = seq[v];
          if (lane > 0 && lane <= numLanes) {
            let idx = d;
            if (friendly && d >= numLanes) {
              idx = driverCount - (d - numLanes) - 1;
            }
            heatLanes[lane - 1] = idx;
          }
        }
      }
      baseHeats.push(heatLanes);
    }

    return baseHeats;
  }

  private static simulateSingleHeat(
    numLanes: number,
    driverCount: number,
  ): number[][] {
    const numHeats = Math.ceil(driverCount / numLanes);
    const driversPerHeat = Math.floor(driverCount / numHeats);
    const extraDrivers = driverCount % numHeats;
    const baseHeats: number[][] = [];

    let driverIndex = 0;
    for (let h = 0; h < numHeats; h++) {
      const heatLanes: number[] = new Array(numLanes).fill(-1);
      const driversInThisHeat = driversPerHeat + (h < extraDrivers ? 1 : 0);
      for (let l = 0; l < numLanes; l++) {
        if (l < driversInThisHeat && driverIndex < driverCount) {
          heatLanes[l] = driverIndex++;
        }
      }
      baseHeats.push(heatLanes);
    }
    return baseHeats;
  }

  private static simulateSingleHeatSolo(
    numLanes: number,
    driverCount: number,
    soloLaneIndex: number,
  ): number[][] {
    const effectiveLane = Math.max(
      0,
      Math.min(soloLaneIndex || 0, numLanes - 1),
    );
    const baseHeats: number[][] = [];
    for (let h = 0; h < driverCount; h++) {
      const heatLanes: number[] = new Array(numLanes).fill(-1);
      heatLanes[effectiveLane] = h;
      baseHeats.push(heatLanes);
    }
    return baseHeats;
  }

  private static simulateSingleHeatSoloAllLanes(
    numLanes: number,
    driverCount: number,
  ): number[][] {
    const baseHeats: number[][] = [];
    for (let h = 0; h < driverCount; h++) {
      baseHeats.push(new Array(numLanes).fill(h));
    }
    return baseHeats;
  }

  private static applyTimesThroughAndReverse<T>(
    items: T[],
    timesThrough: number,
    reverseHeats: boolean,
    clone: (item: T) => T = (item) =>
      (Array.isArray(item) ? [...item] : { ...item }) as T,
  ): T[] {
    let result: T[] = [];
    const tCount = Math.max(1, timesThrough || 1);
    for (let t = 0; t < tCount; t++) {
      for (const item of items) {
        result.push(clone(item));
      }
    }
    if (reverseHeats) {
      result = result.reverse();
    }
    return result;
  }

  private static selectCustomRotation(
    customRotations: CustomRotationConfig[],
    driverCount: number,
  ): CustomRotationConfig | null {
    if (!customRotations || customRotations.length === 0) {
      return null;
    }
    const getNumDrivers = (r: CustomRotationConfig) =>
      r.numDrivers ?? r.num_drivers ?? 0;

    let selected = customRotations.find(
      (r) => getNumDrivers(r) === driverCount,
    );
    if (!selected) {
      let minDiff = Number.MAX_SAFE_INTEGER;
      for (const r of customRotations) {
        const n = getNumDrivers(r);
        if (n > driverCount && n - driverCount < minDiff) {
          minDiff = n - driverCount;
          selected = r;
        }
      }
    }
    if (!selected) {
      let minDiff = Number.MAX_SAFE_INTEGER;
      for (const r of customRotations) {
        const n = getNumDrivers(r);
        if (driverCount - n < minDiff) {
          minDiff = driverCount - n;
          selected = r;
        }
      }
    }
    return selected || null;
  }

  private static simulateCustomRotation(
    numLanes: number,
    driverCount: number,
    timesThrough: number,
    reverseHeats: boolean,
    options?: LaneChoiceRotationOptions,
    extractTemplateFallback?: () => SimulationResult | null,
  ): SimulationResult {
    const totalDriverCount =
      options?.totalDriverCount && options.totalDriverCount > 0
        ? options.totalDriverCount
        : driverCount;
    const selected = this.selectCustomRotation(
      options?.customRotations || [],
      totalDriverCount,
    );

    if (!selected || !selected.heats || selected.heats.length === 0) {
      const fromTemplate = extractTemplateFallback?.();
      if (fromTemplate && fromTemplate.heats.length > 0) {
        return fromTemplate;
      }
      const fallback = this.simulateRoundRobinBase(
        numLanes,
        driverCount,
        "RoundRobin",
      );
      const heats = this.applyTimesThroughAndReverse(
        fallback,
        timesThrough,
        reverseHeats,
      );
      return { heats, meta: heats.map(() => ({})) };
    }

    const { heats: normalized, hasStepUps } = this.normalizeCustomHeats(
      selected.heats,
    );
    const stepUp = options?.stepUp ?? 0;
    const isStepUpRace =
      stepUp > 0 && totalDriverCount > numLanes && stepUp < numLanes;
    const isAnyStepUpRace = isStepUpRace || hasStepUps;

    const expanded = isAnyStepUpRace
      ? normalized
      : this.applyTimesThroughAndReverse(
          normalized,
          timesThrough,
          reverseHeats,
          (h) => ({ ...h, driverIndices: [...h.driverIndices] }),
        );

    let setHeats = expanded;
    if (options?.group != null || options?.step != null) {
      const targetGroup = options.group ?? 0;
      const targetStep = options.step ?? 1;
      const filtered = expanded.filter(
        (h) => h.group === targetGroup && h.step === targetStep,
      );
      if (filtered.length > 0) {
        setHeats = filtered;
      } else {
        const fromTemplate = extractTemplateFallback?.();
        if (fromTemplate && fromTemplate.heats.length > 0) {
          return fromTemplate;
        }
      }
    }

    return this.mapCustomHeatsToVirtualSeeds(
      setHeats,
      numLanes,
      driverCount,
      totalDriverCount,
    );
  }

  private static normalizeCustomHeats(rawHeats: CustomHeatConfig[]): {
    heats: Array<{
      driverIndices: number[];
      group: number;
      step: number;
      isStepUpBoundary: boolean;
    }>;
    hasStepUps: boolean;
  } {
    const groupSteps = new Map<number, number>();
    let hasStepUps = false;
    const heats = rawHeats.map((ch) => {
      const group = ch.group ?? 0;
      const isStepUpBoundary = Boolean(
        ch.isStepUpBoundary ?? ch.is_step_up_boundary ?? ch.stepUpBoundary,
      );
      const currentStep = groupSteps.get(group) ?? 1;
      const step = ch.step && ch.step > 0 ? ch.step : currentStep;
      if (isStepUpBoundary || step > 1) {
        hasStepUps = true;
      }
      if (isStepUpBoundary) {
        groupSteps.set(group, currentStep + 1);
      }
      const driverIndices = ch.driverIndices ?? ch.driver_indices ?? [];
      return { driverIndices, group, step, isStepUpBoundary };
    });
    return { heats, hasStepUps };
  }

  private static mapCustomHeatsToVirtualSeeds(
    setHeats: Array<{
      driverIndices: number[];
      group: number;
      step: number;
      isStepUpBoundary: boolean;
    }>,
    numLanes: number,
    driverCount: number,
    totalDriverCount: number,
  ): SimulationResult {
    const positiveSet = new Set<number>();
    const stepUpSet = new Set<number>();
    for (const h of setHeats) {
      for (let l = 0; l < Math.min(numLanes, h.driverIndices.length); l++) {
        const rawIdx = h.driverIndices[l];
        if (rawIdx > 0 && rawIdx <= totalDriverCount) {
          positiveSet.add(rawIdx);
        } else if (rawIdx < 0) {
          stepUpSet.add(-rawIdx);
        }
      }
    }

    const sortedPos = Array.from(positiveSet).sort((a, b) => a - b);
    const sortedStepUp = Array.from(stepUpSet).sort((a, b) => a - b);
    const maxPos = sortedPos.length > 0 ? sortedPos[sortedPos.length - 1] : 0;
    const useDirectOneBased =
      sortedStepUp.length === 0 && maxPos <= driverCount;

    const posMap = new Map<number, number>();
    sortedPos.forEach((rawIdx, idx) => {
      posMap.set(rawIdx, useDirectOneBased ? rawIdx - 1 : idx);
    });

    const stepUpOffset = sortedPos.length;
    const stepUpMap = new Map<number, number>();
    sortedStepUp.forEach((stepUpNum, idx) => {
      stepUpMap.set(stepUpNum, stepUpOffset + idx);
    });

    const heats: number[][] = [];
    const meta: SimulatedHeatMeta[] = [];
    for (const h of setHeats) {
      const heatLanes: number[] = new Array(numLanes).fill(-1);
      for (let l = 0; l < Math.min(numLanes, h.driverIndices.length); l++) {
        const rawIdx = h.driverIndices[l];
        if (rawIdx > 0 && rawIdx <= totalDriverCount) {
          const mapped = posMap.get(rawIdx);
          if (mapped !== undefined && mapped < driverCount) {
            heatLanes[l] = mapped;
          }
        } else if (rawIdx < 0) {
          const mapped = stepUpMap.get(-rawIdx);
          if (mapped !== undefined && mapped < driverCount) {
            heatLanes[l] = mapped;
          }
        }
      }
      heats.push(heatLanes);
      meta.push({
        group: h.group,
        step: h.step,
        isStepUpBoundary: h.isStepUpBoundary,
      });
    }

    return { heats, meta };
  }
}
