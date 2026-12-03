import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";

import { ModifyHeatsLaneChoiceHelper } from "./modify-heats-lane-choice.helper";
import { createParticipantFromDriver } from "./modify-heats-modal.utils";

describe("ModifyHeatsLaneChoiceHelper", () => {
  function createDriver(
    id: string,
    name: string,
    seed?: number,
  ): RaceParticipant {
    const p = createParticipantFromDriver(new Driver(name, name, id));
    p.objectId = id;
    if (seed !== undefined) {
      p.seed = seed;
    }
    return p;
  }

  function createTrack(numLanes: number): Track {
    const lanes = [];
    const colors = ["#ef4444", "#ffffff", "#3b82f6", "#eab308"];
    for (let i = 0; i < numLanes; i++) {
      lanes.push({
        laneNumber: i + 1,
        background_color: colors[i % colors.length],
        foreground_color: "#ffffff",
      } as any);
    }
    return { entity_id: "track-1", name: "Test Track", lanes } as any;
  }

  describe("identifyActiveHeatSet", () => {
    it("should return null if localHeats is empty or all heats started", () => {
      expect(ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet([])).toBeNull();

      const h1 = new Heat("h1", 1, [], [], true);
      const h2 = new Heat("h2", 2, [], [], true);
      expect(
        ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet(
          [h1, h2],
          (h) => h.started,
        ),
      ).toBeNull();
    });

    it("should identify standard race active heat set", () => {
      const p1 = createDriver("p1", "Driver 1", 1);
      const p2 = createDriver("p2", "Driver 2", 2);

      const h1 = new Heat("h1", 1, [
        new DriverHeatData("d1", p1, 0),
        new DriverHeatData("d2", p2, 1),
      ]);
      const h2 = new Heat("h2", 2, [
        new DriverHeatData("d3", p2, 0),
        new DriverHeatData("d4", p1, 1),
      ]);

      const result = ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet([
        h1,
        h2,
      ]);
      expect(result).not.toBeNull();
      expect(result!.group).toBe(0);
      expect(result!.step).toBe(1);
      expect(result!.heatsInSet.length).toBe(2);
      expect(result!.participants.length).toBe(2);
      expect(result!.isStepUp).toBeFalse();
    });

    it("should identify group active heat set when group 0 is started and group 1 is unstarted", () => {
      const p1 = createDriver("p1", "Driver 1");
      const p2 = createDriver("p2", "Driver 2");
      const p3 = createDriver("p3", "Driver 3");
      const p4 = createDriver("p4", "Driver 4");

      const h1 = new Heat("h1", 1, [new DriverHeatData("d1", p1, 0)], [], true);
      h1.group = 0;
      const h2 = new Heat("h2", 2, [new DriverHeatData("d2", p2, 0)], [], true);
      h2.group = 0;

      const h3 = new Heat(
        "h3",
        3,
        [new DriverHeatData("d3", p3, 0)],
        [],
        false,
      );
      h3.group = 1;
      const h4 = new Heat(
        "h4",
        4,
        [new DriverHeatData("d4", p4, 0)],
        [],
        false,
      );
      h4.group = 1;

      const result = ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet([
        h1,
        h2,
        h3,
        h4,
      ]);
      expect(result).not.toBeNull();
      expect(result!.group).toBe(1);
      expect(result!.heatsInSet.length).toBe(2);
      expect(result!.participants.map((p) => p.objectId)).toEqual(["p3", "p4"]);
    });

    it("should identify step-up active heat set when step 1 is started and step 2 is unstarted", () => {
      const p1 = createDriver("p1", "Driver 1");
      const p2 = createDriver("p2", "Driver 2");
      const p3 = createDriver("p3", "Driver 3");

      const h1 = new Heat("h1", 1, [new DriverHeatData("d1", p1, 0)], [], true);
      h1.step = 1;
      h1.isStepUpBoundary = true;

      const h2 = new Heat(
        "h2",
        2,
        [new DriverHeatData("d2", p2, 0), new DriverHeatData("d3", p3, 1)],
        [],
        false,
      );
      h2.step = 2;

      const result = ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet([
        h1,
        h2,
      ]);
      expect(result).not.toBeNull();
      expect(result!.step).toBe(2);
      expect(result!.isStepUp).toBeTrue();
      expect(result!.heatsInSet.length).toBe(1);
      expect(result!.participants.map((p) => p.objectId)).toEqual(["p2", "p3"]);
    });
  });

  describe("getSelectionOrder", () => {
    it("should order standard / group / step 1 by qualifying seed", () => {
      const p3 = createDriver("p3", "Charlie", 3);
      const p1 = createDriver("p1", "Alice", 1);
      const p2 = createDriver("p2", "Bob", 2);

      const ordered = ModifyHeatsLaneChoiceHelper.getSelectionOrder(
        [p3, p1, p2],
        false,
        1,
      );
      expect(ordered.map((p) => p.seed)).toEqual([1, 2, 3]);
    });

    it("should order step K > 1 with direct seeds first by seed, then advancing drivers by finish rank (stepUpIndex)", () => {
      const directSeed4 = createDriver("p4", "David", 4);
      const directSeed3 = createDriver("p3", "Charlie", 3);

      const stepUp1st = createDriver("su1", "Alice (1st in Step 1)", 8);
      stepUp1st.stepUpIndex = 1;

      const stepUp2nd = createDriver("su2", "Bob (2nd in Step 1)", 6);
      stepUp2nd.stepUpIndex = 2;

      // Notice: Alice has a worse original qualifying seed (8) than Bob (6),
      // but because Alice beat Bob in Step 1 (stepUpIndex = 1 vs 2), Alice MUST pick before Bob!
      const ordered = ModifyHeatsLaneChoiceHelper.getSelectionOrder(
        [stepUp2nd, directSeed4, stepUp1st, directSeed3],
        true,
        2,
      );

      expect(ordered.map((p) => p.objectId)).toEqual([
        "p3",
        "p4",
        "su1",
        "su2",
      ]);
    });
  });

  describe("simulateRotation and generateSlots", () => {
    it("should generate lane slots matching track lane count and sit-out slots with entry hints", () => {
      const track = createTrack(4);
      // 4 lanes, 6 drivers: 4 lane slots, 2 sit-out slots
      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        6,
        "RoundRobin",
        undefined,
        1,
        false,
      );

      expect(slots.length).toBe(6);
      const laneSlots = slots.filter((s) => s.type === "lane");
      const sitOutSlots = slots.filter((s) => s.type === "sitout");

      expect(laneSlots.length).toBe(4);
      expect(sitOutSlots.length).toBe(2);

      // Lane slots have lane numbers 1..4
      expect(laneSlots.map((s) => s.laneNumber)).toEqual([1, 2, 3, 4]);

      // Sit out slots have hints for when they enter
      expect(sitOutSlots[0].sitOutIndex).toBe(1);
      expect(sitOutSlots[0].entersAtHeat).toBeGreaterThanOrEqual(2);
      expect(sitOutSlots[1].sitOutIndex).toBe(2);
      expect(sitOutSlots[1].entersAtHeat).toBeGreaterThanOrEqual(2);

      // All virtual seed indices should be unique from 0..5
      const virtualSeeds = slots.map((s) => s.virtualSeedIndex).sort();
      expect(virtualSeeds).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it("should handle EuropeanRoundRobin rotation", () => {
      const track = createTrack(4);
      const seq = ModifyHeatsLaneChoiceHelper.getRotationSequence(
        4,
        "EuropeanRoundRobin",
      );
      expect(seq).toEqual([1, 3, 4, 2]);

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        4,
        "EuropeanRoundRobin",
      );
      expect(slots.length).toBe(4);
      const virtualSeeds = slots.map((s) => s.virtualSeedIndex).sort();
      expect(virtualSeeds).toEqual([0, 1, 2, 3]);
    });

    it("should use template heat numbers for entersAtHeat when template heats are provided (interleaved groups)", () => {
      const track = createTrack(4);
      const templateHeats = [
        new Heat("h1", 1, []),
        new Heat("h3", 3, []),
        new Heat("h5", 5, []),
        new Heat("h7", 7, []),
        new Heat("h9", 9, []),
        new Heat("h11", 11, []),
      ];

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        6,
        "RoundRobin",
        undefined,
        1,
        false,
        templateHeats,
      );

      const sitOutSlots = slots.filter((s) => s.type === "sitout");
      expect(sitOutSlots.length).toBe(2);
      expect(sitOutSlots[0].entersAtHeat).toBe(3);
    });
  });

  describe("generateHeatsFromPicks", () => {
    it("should generate heats where driver assignments match chosen slots in Heat 1 and rotate properly", () => {
      const track = createTrack(4);
      const p1 = createDriver("p1", "Driver 1", 1);
      const p2 = createDriver("p2", "Driver 2", 2);
      const p3 = createDriver("p3", "Driver 3", 3);
      const p4 = createDriver("p4", "Driver 4", 4);
      const p5 = createDriver("p5", "Driver 5", 5);
      const p6 = createDriver("p6", "Driver 6", 6);

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        6,
        "RoundRobin",
      );

      // Driver 1 picks Lane 1
      slots.find((s) => s.slotId === "lane-1")!.assignedParticipant = p1;
      // Driver 2 picks Lane 3
      slots.find((s) => s.slotId === "lane-3")!.assignedParticipant = p2;
      // Driver 3 picks Lane 2
      slots.find((s) => s.slotId === "lane-2")!.assignedParticipant = p3;
      // Driver 4 picks Sit Out 1
      slots.find((s) => s.slotId === "sitout-1")!.assignedParticipant = p4;
      // Driver 5 picks Lane 4
      slots.find((s) => s.slotId === "lane-4")!.assignedParticipant = p5;
      // Driver 6 picks Sit Out 2
      slots.find((s) => s.slotId === "sitout-2")!.assignedParticipant = p6;

      const templateHeats: Heat[] = [];
      for (let i = 0; i < 6; i++) {
        templateHeats.push(new Heat(`th-${i + 1}`, i + 1, []));
      }

      const generatedHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        templateHeats,
        slots,
        track,
        "RoundRobin",
      );

      expect(generatedHeats.length).toBe(6);

      // Verify Heat 1 (index 0):
      // Lane 0 (Lane 1): p1
      expect(generatedHeats[0].heatDrivers[0].participant.objectId).toBe("p1");
      // Lane 1 (Lane 2): p3
      expect(generatedHeats[0].heatDrivers[1].participant.objectId).toBe("p3");
      // Lane 2 (Lane 3): p2
      expect(generatedHeats[0].heatDrivers[2].participant.objectId).toBe("p2");
      // Lane 3 (Lane 4): p5
      expect(generatedHeats[0].heatDrivers[3].participant.objectId).toBe("p5");

      // Verify that Sit Out 1 (p4) and Sit Out 2 (p6) are NOT in Heat 1
      const heat1ParticipantIds = generatedHeats[0].heatDrivers.map(
        (d) => d.participant.objectId,
      );
      expect(heat1ParticipantIds).not.toContain("p4");
      expect(heat1ParticipantIds).not.toContain("p6");

      // Verify that Sit Out 1 (p4) enters in a subsequent heat
      const allDriverAppearances = new Set<string>();
      for (const h of generatedHeats) {
        for (const dhd of h.heatDrivers) {
          allDriverAppearances.add(dhd.participant.objectId);
        }
      }
      expect(allDriverAppearances.has("p4")).toBeTrue();
      expect(allDriverAppearances.has("p6")).toBeTrue();
    });
  });

  describe("identifyAllGroupHeatSets", () => {
    it("should return empty array when localHeats is empty", () => {
      expect(ModifyHeatsLaneChoiceHelper.identifyAllGroupHeatSets([])).toEqual(
        [],
      );
    });

    it("should collect all non-empty groups sorted by group index and preserve started status", () => {
      const p1 = createDriver("p1", "Alice", 1);
      const p2 = createDriver("p2", "Bob", 2);
      const p3 = createDriver("p3", "Charlie", 3);
      const p4 = createDriver("p4", "David", 4);

      const h1 = new Heat(
        "h1",
        1,
        [new DriverHeatData("d1", p3, 0), new DriverHeatData("d2", p4, 1)],
        [],
        false,
      );
      h1.group = 1;

      const h2 = new Heat(
        "h2",
        2,
        [new DriverHeatData("d3", p1, 0), new DriverHeatData("d4", p2, 1)],
        [],
        true,
      );
      h2.group = 0;

      const h3 = new Heat("h3", 3, [], [], false);
      h3.group = 2; // empty group should be omitted

      const groups = ModifyHeatsLaneChoiceHelper.identifyAllGroupHeatSets([
        h1,
        h2,
        h3,
      ]);
      expect(groups.length).toBe(2);
      expect(groups[0].group).toBe(0);
      expect(groups[0].isStarted).toBeTrue();
      expect(groups[0].heatSet.heatIndices).toEqual([1]);
      expect(groups[0].heatSet.participants.map((p) => p.objectId)).toEqual([
        "p1",
        "p2",
      ]);

      expect(groups[1].group).toBe(1);
      expect(groups[1].isStarted).toBeFalse();
      expect(groups[1].heatSet.heatIndices).toEqual([0]);
      expect(groups[1].heatSet.participants.map((p) => p.objectId)).toEqual([
        "p3",
        "p4",
      ]);
    });
  });
});
