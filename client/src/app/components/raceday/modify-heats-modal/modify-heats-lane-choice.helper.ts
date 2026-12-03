import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";

import {
  createParticipantFromDriver,
  isPlaceholderParticipant,
  isStepUpParticipant,
} from "./modify-heats-modal.utils";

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

    // Find the first unstarted heat
    const firstUnstartedIdx = localHeats.findIndex((h) => !checkStarted(h));
    if (firstUnstartedIdx === -1) {
      return null;
    }

    const unstartedHeat = localHeats[firstUnstartedIdx];
    const group = unstartedHeat.group || 0;
    const step = unstartedHeat.step || 1;

    // Check if any heat has step > 0 or stepUpBoundary
    const isStepUp = localHeats.some(
      (h) => (h.step || 0) > 1 || !!h.isStepUpBoundary,
    );

    // Calculate total steps in this group
    let totalSteps = 1;
    if (isStepUp) {
      const groupHeats = localHeats.filter((h) => (h.group || 0) === group);
      for (const h of groupHeats) {
        if ((h.step || 1) > totalSteps) {
          totalSteps = h.step || 1;
        }
      }
    }

    // Filter heats in this set:
    // If step-up: matching group and step
    // If groups only: matching group
    // Else: all heats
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

    // Collect distinct participants across heats in this set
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
   *
   * For Standard, Group, or Step 1:
   *   Drivers are ordered by race qualifying seed (participant.seed).
   *
   * For Step K > 1:
   *   Direct seeds are ordered by race qualifying seed.
   *   Advancing step-up drivers (stepUpIndex > 0) are ordered by their finish position
   *   from the previous step (stepUpIndex: 1 = 1st place, 2 = 2nd place, etc.).
   */
  public static getSelectionOrder(
    participants: RaceParticipant[],
    isStepUp: boolean,
    stepNumber: number,
  ): RaceParticipant[] {
    const list = [...participants];

    if (!isStepUp || stepNumber <= 1) {
      // Standard / group / step 1: Sort purely by qualifying seed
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

    // Step K > 1: Partition into direct seeds vs stepping-up drivers
    const directSeeds: RaceParticipant[] = [];
    const stepUpDrivers: RaceParticipant[] = [];

    for (const p of list) {
      if (p.stepUpIndex != null && p.stepUpIndex > 0) {
        stepUpDrivers.push(p);
      } else {
        directSeeds.push(p);
      }
    }

    // Direct seeds sorted by qualifying seed
    directSeeds.sort((a, b) => {
      const seedA = a.seed != null && a.seed > 0 ? a.seed : 9999;
      const seedB = b.seed != null && b.seed > 0 ? b.seed : 9999;
      if (seedA !== seedB) return seedA - seedB;
      return (a.driver?.name || a.team?.name || "").localeCompare(
        b.driver?.name || b.team?.name || "",
      );
    });

    // Step-up drivers sorted by previous step finish order (stepUpIndex: 1, 2, ...)
    stepUpDrivers.sort((a, b) => (a.stepUpIndex || 0) - (b.stepUpIndex || 0));

    return [...directSeeds, ...stepUpDrivers];
  }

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

    // Standard Round Robin / Friendly Round Robin: [1, 2, ..., numLanes]
    const seq: number[] = [];
    for (let i = 0; i < numLanes; i++) {
      seq.push(i + 1);
    }
    return seq;
  }

  /**
   * Simulates rotation on dummy driver indices 0..D-1 across all heats of the set.
   * Returns a 2D array: [heatIndex][laneIndex] = dummy driver index (-1 if empty).
   */
  public static simulateRotation(
    numLanes: number,
    driverCount: number,
    rotationType: string,
    customSequence?: number[],
    timesThrough: number = 1,
    reverseHeats: boolean = false,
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

    // Apply times through
    let allHeats: number[][] = [];
    const tCount = Math.max(1, timesThrough);
    for (let t = 0; t < tCount; t++) {
      for (const h of baseHeats) {
        allHeats.push([...h]);
      }
    }

    // Apply reverse heats
    if (reverseHeats) {
      allHeats.reverse();
    }

    return allHeats;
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
  ): LaneChoiceSlot[] {
    const lanes = track?.lanes || [];
    const numLanes = lanes.length;
    const simulatedHeats = this.simulateRotation(
      numLanes,
      driverCount,
      rotationType,
      customSequence,
      timesThrough,
      reverseHeats,
    );

    const firstHeat = simulatedHeats[0] || [];
    const slots: LaneChoiceSlot[] = [];

    // 1. Create Lane Slots (Lanes 1..numLanes)
    for (let l = 0; l < numLanes; l++) {
      const virtualSeedIndex = firstHeat[l] ?? l;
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

    // 2. Identify Sit-Out Drivers (dummy indices that are NOT in firstHeat)
    const activeInFirstHeat = new Set(firstHeat.filter((idx) => idx >= 0));
    const sitOutData: Array<{
      virtualSeedIndex: number;
      entersAtHeat: number;
    }> = [];

    for (let d = 0; d < driverCount; d++) {
      if (!activeInFirstHeat.has(d)) {
        // Find first heat index >= 1 where driver d appears in a lane
        let entersAtHeat =
          templateHeats && templateHeats[1]?.heatNumber != null
            ? templateHeats[1].heatNumber
            : 2;
        for (let h = 1; h < simulatedHeats.length; h++) {
          if (simulatedHeats[h].includes(d)) {
            entersAtHeat =
              templateHeats && templateHeats[h]?.heatNumber != null
                ? templateHeats[h].heatNumber
                : h + 1;
            break;
          }
        }
        sitOutData.push({ virtualSeedIndex: d, entersAtHeat });
      }
    }

    // Sort sit-outs by entry heat ascending so Sit Out 1 enters sooner
    sitOutData.sort((a, b) => a.entersAtHeat - b.entersAtHeat);

    // 3. Create Sit-Out Slots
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
  ): Heat[] {
    const lanes = track?.lanes || [];
    const numLanes = lanes.length;
    const driverCount = slots.length;

    // Order participants by their virtual seed index
    const orderedParticipants: Array<RaceParticipant | null> = new Array(
      driverCount,
    ).fill(null);
    for (const slot of slots) {
      if (slot.assignedParticipant) {
        orderedParticipants[slot.virtualSeedIndex] = slot.assignedParticipant;
      }
    }

    // Simulate rotation with the same parameters
    const simulatedHeats = this.simulateRotation(
      numLanes,
      driverCount,
      rotationType,
      customSequence,
      timesThrough,
      reverseHeats,
    );

    const generatedHeats: Heat[] = [];

    for (let hIdx = 0; hIdx < simulatedHeats.length; hIdx++) {
      const templateHeat = heatsInSet[hIdx];
      const heatNumber = templateHeat?.heatNumber ?? hIdx + 1;
      const group = templateHeat?.group ?? 0;
      const step = templateHeat?.step ?? 0;
      const isStepUpBoundary = templateHeat?.isStepUpBoundary ?? false;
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
          // Empty lane placeholder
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
