import { Driver } from "@app/models/driver";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";

import {
  LaneChoiceRotationOptions,
  ModifyHeatsLaneChoiceRotationHelper,
  SimulationResult,
} from "./modify-heats-lane-choice-rotation.helper";
import {
  createParticipantFromDriver,
  isPlaceholderParticipant,
  isStepUpParticipant,
} from "./modify-heats-modal.utils";

export {
  CustomHeatConfig,
  CustomRotationConfig,
  LaneChoiceRotationOptions,
} from "./modify-heats-lane-choice-rotation.helper";

export interface LaneChoiceSlot {
  slotId: string;
  type: "lane" | "sitout";
  laneIndex?: number; // 0-based lane index
  laneNumber?: number; // 1-based lane number
  laneColor?: string;
  laneName?: string;
  sitOutIndex?: number; // 1-based sit out number (1..N)
  entersAtHeat?: number; // 1-based heat relative to start of set
  virtualSeedIndex: number; // 0..D-1
  assignedParticipant?: RaceParticipant | null;
}

export interface ActiveHeatSetInfo {
  group: number;
  step: number;
  heatsInSet: Heat[];
  heatIndices: number[]; // indices in localHeats
  participants: RaceParticipant[];
  isStepUp: boolean;
  totalSteps: number;
}

export interface GroupHeatSetStatus {
  group: number;
  heatSet: ActiveHeatSetInfo;
  isStarted: boolean;
}

export class ModifyHeatsLaneChoiceHelper {
  /**
   * Determines whether the current heat is eligible for setting lane choice.
   * Eligible heats are:
   * - Unstarted heats where automatic lane choice would trigger if configured
   *   (Heat 1 of the race, and the first heat of each step in step-up races)
   * - Plus the first heat a group runs in (for group races).
   */
  public static isHeatEligibleForLaneChoice(
    localHeats: Heat[],
    race: Race | undefined,
    currentHeatNumber: number,
    isHeatStarted: (h: Heat) => boolean,
  ): boolean {
    if (!localHeats || localHeats.length === 0) {
      return false;
    }

    const targetHeat =
      currentHeatNumber > 0
        ? localHeats.find((h) => h.heatNumber === currentHeatNumber)
        : localHeats.find((h) => !isHeatStarted(h));

    if (!targetHeat || isHeatStarted(targetHeat)) {
      return false;
    }

    const isGroupRace = Boolean(race?.group_options?.enabled);
    const sameGroupHeats =
      isGroupRace || !race
        ? localHeats.filter((h) => (h.group || 0) === (targetHeat.group || 0))
        : localHeats;

    const heatIndex = sameGroupHeats.indexOf(targetHeat);
    if (heatIndex === -1) {
      return false;
    }
    if (heatIndex === 0) {
      return true;
    }

    const isStepUpRace =
      (race?.step_up || 0) > 0 ||
      localHeats.some((h) => (h.step || 0) > 1 || Boolean(h.isStepUpBoundary));
    if (!isStepUpRace) {
      return false;
    }

    const prevHeat = sameGroupHeats[heatIndex - 1];
    return (
      Boolean(prevHeat?.isStepUpBoundary) ||
      (targetHeat.step != null &&
        prevHeat?.step != null &&
        targetHeat.step > prevHeat.step)
    );
  }

  /**
   * Identifies the current unstarted heat set from local heats.
   */
  public static identifyActiveHeatSet(
    localHeats: Heat[],
    isHeatStarted?: (h: Heat) => boolean,
  ): ActiveHeatSetInfo | null {
    if (!localHeats || localHeats.length === 0) {
      return null;
    }

    const checkStarted = isHeatStarted || ((h: Heat) => !!h.started);

    const firstUnstartedIdx = localHeats.findIndex((h) => !checkStarted(h));
    if (firstUnstartedIdx === -1) {
      return null;
    }

    const unstartedHeat = localHeats[firstUnstartedIdx];
    const group = unstartedHeat.group || 0;
    const step = unstartedHeat.step || 1;

    const isStepUp = localHeats.some(
      (h) => (h.step || 0) > 1 || !!h.isStepUpBoundary,
    );

    let totalSteps = 1;
    if (isStepUp) {
      const groupHeats = localHeats.filter((h) => (h.group || 0) === group);
      for (const h of groupHeats) {
        if ((h.step || 1) > totalSteps) {
          totalSteps = h.step || 1;
        }
      }
    }

    const heatIndices: number[] = [];
    const heatsInSet: Heat[] = [];

    for (let i = 0; i < localHeats.length; i++) {
      const h = localHeats[i];
      const match = isStepUp
        ? (h.group || 0) === group && (h.step || 1) === step
        : (h.group || 0) === group;

      if (match) {
        heatIndices.push(i);
        heatsInSet.push(h);
      }
    }

    const participants = this.collectDistinctParticipants(heatsInSet);

    return {
      group,
      step,
      heatsInSet,
      heatIndices,
      participants,
      isStepUp,
      totalSteps,
    };
  }

  /**
   * Identifies all group heat sets in a group-only race, ordered by group index.
   */
  public static identifyAllGroupHeatSets(
    localHeats: Heat[],
    isHeatStarted?: (h: Heat) => boolean,
  ): GroupHeatSetStatus[] {
    if (!localHeats || localHeats.length === 0) {
      return [];
    }

    const checkStarted = isHeatStarted || ((h: Heat) => !!h.started);
    const groupMap = new Map<
      number,
      { heatsInSet: Heat[]; heatIndices: number[] }
    >();

    for (let i = 0; i < localHeats.length; i++) {
      const h = localHeats[i];
      const g = h.group || 0;
      let entry = groupMap.get(g);
      if (!entry) {
        entry = { heatsInSet: [], heatIndices: [] };
        groupMap.set(g, entry);
      }
      entry.heatIndices.push(i);
      entry.heatsInSet.push(h);
    }

    const sortedGroups = Array.from(groupMap.keys()).sort((a, b) => a - b);
    const result: GroupHeatSetStatus[] = [];

    for (const group of sortedGroups) {
      const { heatsInSet, heatIndices } = groupMap.get(group)!;
      const participants = this.collectDistinctParticipants(heatsInSet);
      if (participants.length === 0) {
        continue;
      }
      const isStarted = heatsInSet.some((h) => checkStarted(h));
      result.push({
        group,
        isStarted,
        heatSet: {
          group,
          step: 1,
          heatsInSet,
          heatIndices,
          participants,
          isStepUp: false,
          totalSteps: 1,
        },
      });
    }

    return result;
  }

  public static countDistinctParticipants(heats: Heat[]): number {
    return this.collectDistinctParticipants(heats || []).length;
  }

  private static collectDistinctParticipants(
    heatsInSet: Heat[],
  ): RaceParticipant[] {
    const seenIds = new Set<string>();
    const participants: RaceParticipant[] = [];

    for (const h of heatsInSet) {
      for (const dhd of h.heatDrivers || []) {
        const p = dhd.participant;
        if (p && !isPlaceholderParticipant(p) && !isStepUpParticipant(p)) {
          const key = p.objectId || p.driver?.entity_id || p.team?.entity_id;
          if (key && !seenIds.has(key)) {
            seenIds.add(key);
            participants.push(p);
          }
        }
      }
    }

    return participants;
  }

  /**
   * Determines the turn-based selection order for drivers in this heat set.
   */
  public static getSelectionOrder(
    participants: RaceParticipant[],
    isStepUp: boolean,
    stepNumber: number,
  ): RaceParticipant[] {
    const list = [...participants];

    if (!isStepUp || stepNumber <= 1) {
      list.sort((a, b) => {
        const seedA = a.seed != null && a.seed > 0 ? a.seed : 9999;
        const seedB = b.seed != null && b.seed > 0 ? b.seed : 9999;
        if (seedA !== seedB) return seedA - seedB;
        return (a.driver?.name || a.team?.name || "").localeCompare(
          b.driver?.name || b.team?.name || "",
        );
      });
      return list;
    }

    const directSeeds: RaceParticipant[] = [];
    const stepUpDrivers: RaceParticipant[] = [];

    for (const p of list) {
      if (p.stepUpIndex != null && p.stepUpIndex > 0) {
        stepUpDrivers.push(p);
      } else {
        directSeeds.push(p);
      }
    }

    directSeeds.sort((a, b) => {
      const seedA = a.seed != null && a.seed > 0 ? a.seed : 9999;
      const seedB = b.seed != null && b.seed > 0 ? b.seed : 9999;
      if (seedA !== seedB) return seedA - seedB;
      return (a.driver?.name || a.team?.name || "").localeCompare(
        b.driver?.name || b.team?.name || "",
      );
    });

    stepUpDrivers.sort((a, b) => (a.stepUpIndex || 0) - (b.stepUpIndex || 0));

    return [...directSeeds, ...stepUpDrivers];
  }

  public static getRotationSequence(
    numLanes: number,
    rotationType: string,
    customSequence?: number[],
  ): number[] {
    return ModifyHeatsLaneChoiceRotationHelper.getRotationSequence(
      numLanes,
      rotationType,
      customSequence,
    );
  }

  public static simulateRotation(
    numLanes: number,
    driverCount: number,
    rotationType: string,
    customSequence?: number[],
    timesThrough: number = 1,
    reverseHeats: boolean = false,
    options?: LaneChoiceRotationOptions,
  ): number[][] {
    return ModifyHeatsLaneChoiceRotationHelper.simulateRotationInternal(
      numLanes,
      driverCount,
      rotationType,
      customSequence,
      timesThrough,
      reverseHeats,
      options,
      options?.templateHeats?.length
        ? () =>
            this.extractSimulationFromTemplateHeats(
              options.templateHeats!,
              numLanes,
              options,
            )
        : undefined,
    ).heats;
  }

  private static extractSimulationFromTemplateHeats(
    templateHeats: Heat[],
    numLanes: number,
    options?: LaneChoiceRotationOptions,
  ): SimulationResult {
    const distinctParticipants =
      this.collectDistinctParticipants(templateHeats);
    const ordered = this.getSelectionOrder(
      distinctParticipants,
      Boolean(options?.isStepUp),
      options?.step ?? 1,
    );
    const keyToVirtualIdx = new Map<string, number>();
    ordered.forEach((p, idx) => {
      const key = p.objectId || p.driver?.entity_id || p.team?.entity_id;
      if (key) {
        keyToVirtualIdx.set(key, idx);
      }
    });

    const heats: number[][] = [];
    const meta = [];
    for (const h of templateHeats) {
      const heatLanes: number[] = new Array(numLanes).fill(-1);
      for (const dhd of h.heatDrivers || []) {
        const p = dhd.participant;
        if (!p || isPlaceholderParticipant(p) || isStepUpParticipant(p)) {
          continue;
        }
        const key = p.objectId || p.driver?.entity_id || p.team?.entity_id;
        const vIdx = key ? keyToVirtualIdx.get(key) : undefined;
        if (
          vIdx !== undefined &&
          dhd.laneIndex >= 0 &&
          dhd.laneIndex < numLanes
        ) {
          heatLanes[dhd.laneIndex] = vIdx;
        }
      }
      heats.push(heatLanes);
      meta.push({
        group: h.group ?? 0,
        step: h.step ?? 0,
        isStepUpBoundary: Boolean(h.isStepUpBoundary),
      });
    }
    return { heats, meta };
  }

  public static buildRotationOptionsForSet(
    race: Race | undefined,
    heatSet: ActiveHeatSetInfo,
    localHeats: Heat[],
  ): LaneChoiceRotationOptions {
    const totalDriverCount =
      this.countDistinctParticipants(localHeats) || heatSet.participants.length;
    return {
      customRotations: race?.custom_rotations,
      soloLaneIndex: race?.solo_lane_index,
      templateHeats: heatSet.heatsInSet,
      group: heatSet.group,
      step: heatSet.step,
      isStepUp: heatSet.isStepUp,
      totalDriverCount,
      stepUp: race?.step_up,
    };
  }

  /**
   * Generates the available lane and sit-out slots for a heat set,
   * using the race's full rotation configuration.
   */
  public static generateSlotsForSet(
    track: Track,
    driverCount: number,
    race: Race | undefined,
    heatSet: ActiveHeatSetInfo,
    localHeats: Heat[],
  ): LaneChoiceSlot[] {
    return this.generateSlots(
      track,
      driverCount,
      race?.heat_rotation_type || "RoundRobin",
      race?.custom_rotation_sequence,
      race?.heat_times_through || 1,
      race?.reverse_heats || false,
      heatSet.heatsInSet,
      this.buildRotationOptionsForSet(race, heatSet, localHeats),
    );
  }

  /**
   * Generates the available lane and sit-out slots for a heat set,
   * with the exact 1-to-1 virtual seed mapping and sit-out entry heat hints.
   */
  public static generateSlots(
    track: Track,
    driverCount: number,
    rotationType: string,
    customSequence?: number[],
    timesThrough: number = 1,
    reverseHeats: boolean = false,
    templateHeats?: Heat[],
    options?: LaneChoiceRotationOptions,
  ): LaneChoiceSlot[] {
    const lanes = track?.lanes || [];
    const numLanes = lanes.length;
    const effectiveTemplateHeats = templateHeats ?? options?.templateHeats;
    const isStandardRoundRobinFamily =
      rotationType === "RoundRobin" ||
      rotationType === "FriendlyRoundRobin" ||
      rotationType === "EuropeanRoundRobin";
    const hasCustomRoundRobinPad =
      rotationType === "CustomRoundRobin" &&
      Boolean(customSequence && customSequence.length > 0) &&
      customSequence!.every((l) => l > 0 && l <= numLanes);
    let simDriverCount = driverCount;
    if (isStandardRoundRobinFamily) {
      simDriverCount = Math.max(driverCount, numLanes);
    } else if (hasCustomRoundRobinPad) {
      simDriverCount = Math.max(driverCount, customSequence!.length);
    }
    const simulatedHeats = this.simulateRotation(
      numLanes,
      simDriverCount,
      rotationType,
      customSequence,
      timesThrough,
      reverseHeats,
      {
        ...options,
        templateHeats: effectiveTemplateHeats,
      },
    );

    const firstHeat = simulatedHeats[0] || [];
    const slots: LaneChoiceSlot[] = [];
    const activeInFirstHeat = new Set<number>();

    for (let l = 0; l < numLanes; l++) {
      const virtualSeedIndex = firstHeat[l];
      if (
        virtualSeedIndex == null ||
        virtualSeedIndex < 0 ||
        activeInFirstHeat.has(virtualSeedIndex)
      ) {
        continue;
      }
      activeInFirstHeat.add(virtualSeedIndex);
      slots.push({
        slotId: `lane-${l + 1}`,
        type: "lane",
        laneIndex: l,
        laneNumber: l + 1,
        laneColor: lanes[l]?.background_color || "",
        laneName: `Lane ${l + 1}`,
        virtualSeedIndex,
        assignedParticipant: null,
      });
    }

    const sitOutData: Array<{
      virtualSeedIndex: number;
      entersAtHeat: number;
    }> = [];

    for (let d = 0; d < simDriverCount; d++) {
      if (!activeInFirstHeat.has(d)) {
        let entersAtHeat =
          effectiveTemplateHeats &&
          effectiveTemplateHeats[1]?.heatNumber != null
            ? effectiveTemplateHeats[1].heatNumber
            : 2;
        for (let h = 1; h < simulatedHeats.length; h++) {
          if (simulatedHeats[h].includes(d)) {
            entersAtHeat =
              effectiveTemplateHeats &&
              effectiveTemplateHeats[h]?.heatNumber != null
                ? effectiveTemplateHeats[h].heatNumber
                : h + 1;
            break;
          }
        }
        sitOutData.push({ virtualSeedIndex: d, entersAtHeat });
      }
    }

    sitOutData.sort((a, b) => a.entersAtHeat - b.entersAtHeat);

    for (let s = 0; s < sitOutData.length; s++) {
      slots.push({
        slotId: `sitout-${s + 1}`,
        type: "sitout",
        sitOutIndex: s + 1,
        entersAtHeat: sitOutData[s].entersAtHeat,
        virtualSeedIndex: sitOutData[s].virtualSeedIndex,
        assignedParticipant: null,
      });
    }

    return slots;
  }

  /**
   * Applies the user-assigned lane choices to generate the new heats for a heat set.
   */
  public static generateHeatsFromPicksForSet(
    heatSet: ActiveHeatSetInfo,
    slots: LaneChoiceSlot[],
    track: Track,
    race: Race | undefined,
    localHeats: Heat[],
  ): Heat[] {
    return this.generateHeatsFromPicks(
      heatSet.heatsInSet,
      slots,
      track,
      race?.heat_rotation_type || "RoundRobin",
      race?.custom_rotation_sequence,
      race?.heat_times_through || 1,
      race?.reverse_heats || false,
      this.buildRotationOptionsForSet(race, heatSet, localHeats),
    );
  }

  /**
   * Applies the user-assigned lane choices to generate the new heats for the set.
   */
  public static generateHeatsFromPicks(
    heatsInSet: Heat[],
    slots: LaneChoiceSlot[],
    track: Track,
    rotationType: string,
    customSequence?: number[],
    timesThrough: number = 1,
    reverseHeats: boolean = false,
    options?: LaneChoiceRotationOptions,
  ): Heat[] {
    const lanes = track?.lanes || [];
    const numLanes = lanes.length;
    const driverCount = slots.length;

    const orderedParticipants: Array<RaceParticipant | null> = new Array(
      driverCount,
    ).fill(null);
    for (const slot of slots) {
      if (slot.assignedParticipant && slot.virtualSeedIndex >= 0) {
        orderedParticipants[slot.virtualSeedIndex] = slot.assignedParticipant;
      }
    }

    const effectiveTemplateHeats = options?.templateHeats ?? heatsInSet;
    const mergedOptions: LaneChoiceRotationOptions = {
      ...options,
      templateHeats: effectiveTemplateHeats,
    };
    const { heats: simulatedHeats, meta: simulatedMeta } =
      ModifyHeatsLaneChoiceRotationHelper.simulateRotationInternal(
        numLanes,
        driverCount,
        rotationType,
        customSequence,
        timesThrough,
        reverseHeats,
        mergedOptions,
        effectiveTemplateHeats?.length
          ? () =>
              this.extractSimulationFromTemplateHeats(
                effectiveTemplateHeats,
                numLanes,
                mergedOptions,
              )
          : undefined,
      );

    const generatedHeats: Heat[] = [];

    for (let hIdx = 0; hIdx < simulatedHeats.length; hIdx++) {
      const templateHeat = heatsInSet[hIdx];
      const heatMeta = simulatedMeta[hIdx];
      const heatNumber = templateHeat?.heatNumber ?? hIdx + 1;
      const group = templateHeat?.group ?? heatMeta?.group ?? 0;
      const step = templateHeat?.step ?? heatMeta?.step ?? 0;
      const isStepUpBoundary =
        templateHeat?.isStepUpBoundary ?? heatMeta?.isStepUpBoundary ?? false;
      const objectId =
        templateHeat?.objectId || `gen-heat-${hIdx}-${Date.now()}`;

      const heatDrivers: DriverHeatData[] = [];
      const laneOccupants = simulatedHeats[hIdx];

      for (let l = 0; l < numLanes; l++) {
        const dummyIdx = laneOccupants[l];
        const participant =
          dummyIdx >= 0 ? orderedParticipants[dummyIdx] : null;

        if (participant) {
          const dhdId = `dhd-${objectId}-lane-${l}`;
          const actualDriver = participant.driver;
          const dhd = new DriverHeatData(dhdId, participant, l, actualDriver);
          heatDrivers.push(dhd);
        } else {
          const dhdId = `dhd-empty-${objectId}-lane-${l}`;
          const emptyP = createParticipantFromDriver(
            new Driver("EMPTY_LANE", "Empty", "Empty"),
          );
          const dhd = new DriverHeatData(dhdId, emptyP, l);
          heatDrivers.push(dhd);
        }
      }

      const heat = new Heat(objectId, heatNumber, heatDrivers);
      heat.group = group;
      heat.step = step;
      heat.isStepUpBoundary = isStepUpBoundary;
      generatedHeats.push(heat);
    }

    return generatedHeats;
  }
}
