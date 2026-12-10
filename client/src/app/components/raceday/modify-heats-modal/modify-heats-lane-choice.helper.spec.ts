import { Driver } from "@app/models/driver";
import { GroupOptions } from "@app/models/group_options";
import { Race } from "@app/models/race";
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

  describe("configured rotation support", () => {
    it("should generate slots and heats using Custom rotation definition rather than RoundRobin", () => {
      const track = createTrack(4);
      const p1 = createDriver("p1", "Alice", 1);
      const p2 = createDriver("p2", "Bob", 2);
      const p3 = createDriver("p3", "Charlie", 3);
      const p4 = createDriver("p4", "David", 4);
      const p5 = createDriver("p5", "Eve", 5);

      const customRotations = [
        {
          numDrivers: 5,
          heats: [
            { driverIndices: [2, 4, 1, 3] }, // Heat 1: v1, v3, v0, v2 (v4 sits out)
            { driverIndices: [5, 1, 4, 2] }, // Heat 2: v4 enters!
            { driverIndices: [3, 5, 2, 1] },
            { driverIndices: [4, 2, 3, 5] },
            { driverIndices: [1, 3, 5, 4] },
          ],
        },
      ];

      const templateHeats = Array.from(
        { length: 5 },
        (_, i) => new Heat(`th-${i + 1}`, i + 1, []),
      );

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        5,
        "Custom",
        [],
        1,
        false,
        templateHeats,
        { customRotations, totalDriverCount: 5 },
      );

      expect(slots.length).toBe(5);
      // Heat 1 has custom pattern [2, 4, 1, 3] -> virtualSeedIndices [1, 3, 0, 2]
      expect(slots.find((s) => s.slotId === "lane-1")!.virtualSeedIndex).toBe(
        1,
      );
      expect(slots.find((s) => s.slotId === "lane-2")!.virtualSeedIndex).toBe(
        3,
      );
      expect(slots.find((s) => s.slotId === "lane-3")!.virtualSeedIndex).toBe(
        0,
      );
      expect(slots.find((s) => s.slotId === "lane-4")!.virtualSeedIndex).toBe(
        2,
      );
      expect(slots.find((s) => s.slotId === "sitout-1")!.virtualSeedIndex).toBe(
        4,
      );
      expect(slots.find((s) => s.slotId === "sitout-1")!.entersAtHeat).toBe(2);

      // Assign picks: p1 -> Lane 1 (v1), p2 -> SitOut 1 (v4), p3 -> Lane 3 (v0), p4 -> Lane 2 (v3), p5 -> Lane 4 (v2)
      slots.find((s) => s.slotId === "lane-1")!.assignedParticipant = p1;
      slots.find((s) => s.slotId === "sitout-1")!.assignedParticipant = p2;
      slots.find((s) => s.slotId === "lane-3")!.assignedParticipant = p3;
      slots.find((s) => s.slotId === "lane-2")!.assignedParticipant = p4;
      slots.find((s) => s.slotId === "lane-4")!.assignedParticipant = p5;

      const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        templateHeats,
        slots,
        track,
        "Custom",
        [],
        1,
        false,
        { customRotations, totalDriverCount: 5 },
      );

      expect(generated.length).toBe(5);
      // Heat 1 matches custom [v1, v3, v0, v2] = [p1, p4, p3, p5]
      expect(
        generated[0].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p1", "p4", "p3", "p5"]);
      // Heat 2 matches custom [v4, v0, v3, v1] = [p2, p3, p4, p1]
      expect(
        generated[1].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p2", "p3", "p4", "p1"]);
      // Heat 3 matches custom [v2, v4, v1, v0] = [p5, p2, p1, p3]
      expect(
        generated[2].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p5", "p2", "p1", "p3"]);
    });

    it("should handle Custom rotation with closest-above numDrivers, empty lanes, timesThrough, and reverseHeats", () => {
      const track = createTrack(4);
      const p1 = createDriver("p1", "Alice", 1);
      const p2 = createDriver("p2", "Bob", 2);
      const p3 = createDriver("p3", "Charlie", 3);

      // Only 4-driver custom rotation provided for 3 drivers; index 4 is empty (-1)
      const customRotations = [
        {
          numDrivers: 4,
          heats: [
            { driverIndices: [1, 0, 2, 4] }, // 4 > totalDriverCount(3) -> empty
            { driverIndices: [3, 2, 1, 0] },
          ],
        },
      ];

      // timesThrough = 2, reverseHeats = true -> Heat 1 is old Heat 2 reversed: [3, 2, 1, 0]
      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "Custom",
        [],
        2,
        true,
        undefined,
        { customRotations, totalDriverCount: 3 },
      );

      expect(slots.length).toBe(3);
      // Heat 1 after reverse is [v2, v1, v0, empty], so Lane 4 is omitted (no invalid -1 slot)
      expect(slots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "lane-2",
        "lane-3",
      ]);
      slots[0].assignedParticipant = p1; // v2
      slots[1].assignedParticipant = p2; // v1
      slots[2].assignedParticipant = p3; // v0

      const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        slots,
        track,
        "Custom",
        [],
        2,
        true,
        { customRotations, totalDriverCount: 3 },
      );

      expect(generated.length).toBe(4);
      const idOrEmpty = (d: DriverHeatData) =>
        d.participant.driver?.entity_id === "EMPTY_LANE"
          ? "EMPTY_LANE"
          : d.participant.objectId;
      // Reversed order: H0 = old H2 [p1, p2, p3, empty], H1 = old H1 [p3, empty, p2, empty]
      expect(generated[0].heatDrivers.map(idOrEmpty)).toEqual([
        "p1",
        "p2",
        "p3",
        "EMPTY_LANE",
      ]);
      expect(generated[1].heatDrivers.map(idOrEmpty)).toEqual([
        "p3",
        "EMPTY_LANE",
        "p2",
        "EMPTY_LANE",
      ]);
    });

    it("should handle Custom rotation with step-up subset and negative step-up placeholders", () => {
      const track = createTrack(4);
      const d1 = createDriver("p1", "Seed 1", 1);
      const d2 = createDriver("p2", "Seed 2", 2);
      const su1 = createDriver("su1", "Winner 1", 5);
      su1.stepUpIndex = 1;
      const su2 = createDriver("su2", "Winner 2", 6);
      su2.stepUpIndex = 2;

      const customRotations = [
        {
          numDrivers: 6,
          heats: [
            {
              driverIndices: [3, 4, 5, 6],
              group: 0,
              isStepUpBoundary: true,
              step: 1,
            },
            {
              driverIndices: [-1, 1, 2, -2],
              group: 0,
              isStepUpBoundary: false,
              step: 2,
            },
          ],
        },
      ];

      const step2Template = new Heat("h2", 2, [
        new DriverHeatData("x0", su1, 0),
        new DriverHeatData("x1", d1, 1),
        new DriverHeatData("x2", d2, 2),
        new DriverHeatData("x3", su2, 3),
      ]);
      step2Template.group = 0;
      step2Template.step = 2;

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        4,
        "Custom",
        [],
        1,
        false,
        [step2Template],
        {
          customRotations,
          totalDriverCount: 6,
          group: 0,
          step: 2,
          isStepUp: true,
        },
      );

      // queue for step 2 = [d1 (0), d2 (1), su1 (2), su2 (3)]
      // custom Heat 2 = [-1 (v2), 1 (v0), 2 (v1), -2 (v3)]
      expect(slots.map((s) => s.virtualSeedIndex)).toEqual([2, 0, 1, 3]);
      slots[0].assignedParticipant = d1; // Lane 1 -> v2
      slots[1].assignedParticipant = d2; // Lane 2 -> v0
      slots[2].assignedParticipant = su1; // Lane 3 -> v1
      slots[3].assignedParticipant = su2; // Lane 4 -> v3

      const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [step2Template],
        slots,
        track,
        "Custom",
        [],
        1,
        false,
        {
          customRotations,
          totalDriverCount: 6,
          group: 0,
          step: 2,
          isStepUp: true,
        },
      );

      expect(generated.length).toBe(1);
      expect(
        generated[0].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p1", "p2", "su1", "su2"]);
    });

    it("should preserve Custom rotation from templateHeats if customRotations array is empty", () => {
      const track = createTrack(4);
      const p1 = createDriver("p1", "Driver 1", 1);
      const p2 = createDriver("p2", "Driver 2", 2);
      const p3 = createDriver("p3", "Driver 3", 3);

      // Existing custom template puts Driver 1 in Lane 4, Driver 2 in Lane 2, Driver 3 sits out then enters Lane 3 in Heat 2
      const h1 = new Heat("h1", 1, [
        new DriverHeatData("d0", p2, 1),
        new DriverHeatData("d1", p1, 3),
      ]);
      const h2 = new Heat("h2", 2, [
        new DriverHeatData("d2", p1, 0),
        new DriverHeatData("d3", p3, 2),
      ]);

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "Custom",
        [],
        1,
        false,
        [h1, h2],
      );

      expect(slots.map((s) => s.slotId)).toEqual([
        "lane-2",
        "lane-4",
        "sitout-1",
      ]);
      expect(slots.find((s) => s.slotId === "sitout-1")!.entersAtHeat).toBe(2);

      // Swap p1 into Lane 2 and p2 into Lane 4, p3 keeps sitout-1
      slots.find((s) => s.slotId === "lane-2")!.assignedParticipant = p1;
      slots.find((s) => s.slotId === "lane-4")!.assignedParticipant = p2;
      slots.find((s) => s.slotId === "sitout-1")!.assignedParticipant = p3;

      const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [h1, h2],
        slots,
        track,
        "Custom",
      );

      expect(generated[0].heatDrivers[1].participant.objectId).toBe("p1");
      expect(generated[0].heatDrivers[3].participant.objectId).toBe("p2");
      expect(generated[1].heatDrivers[0].participant.objectId).toBe("p2");
      expect(generated[1].heatDrivers[2].participant.objectId).toBe("p3");
    });

    it("should support SingleHeat, SingleHeatSolo, and SingleHeatSoloAllLanes rotations", () => {
      const track = createTrack(4);
      const drivers = Array.from({ length: 5 }, (_, i) =>
        createDriver(`p${i + 1}`, `Driver ${i + 1}`, i + 1),
      );

      // SingleHeat: 5 drivers across 4 lanes -> 2 heats (3 drivers, 2 drivers)
      const singleSlots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        5,
        "SingleHeat",
      );
      expect(singleSlots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "lane-2",
        "lane-3",
        "sitout-1",
        "sitout-2",
      ]);
      // Seed 1..5 reverse pick so Driver 5 runs Heat 1 Lane 1
      singleSlots.forEach((s, idx) => {
        s.assignedParticipant = drivers[4 - idx];
      });
      const singleHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        singleSlots,
        track,
        "SingleHeat",
      );
      expect(singleHeats.length).toBe(2);
      expect(
        singleHeats[0].heatDrivers
          .slice(0, 3)
          .map((d) => d.participant.objectId),
      ).toEqual(["p5", "p4", "p3"]);
      expect(
        singleHeats[1].heatDrivers
          .slice(0, 2)
          .map((d) => d.participant.objectId),
      ).toEqual(["p2", "p1"]);

      // SingleHeatSolo on Lane 3 (soloLaneIndex = 2) with 3 drivers
      const soloSlots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "SingleHeatSolo",
        undefined,
        1,
        false,
        undefined,
        { soloLaneIndex: 2 },
      );
      expect(soloSlots.map((s) => s.slotId)).toEqual([
        "lane-3",
        "sitout-1",
        "sitout-2",
      ]);
      soloSlots[0].assignedParticipant = drivers[2]; // p3 runs Heat 1
      soloSlots[1].assignedParticipant = drivers[0]; // p1 runs Heat 2
      soloSlots[2].assignedParticipant = drivers[1]; // p2 runs Heat 3
      const soloHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        soloSlots,
        track,
        "SingleHeatSolo",
        undefined,
        1,
        false,
        { soloLaneIndex: 2 },
      );
      expect(soloHeats.length).toBe(3);
      expect(soloHeats[0].heatDrivers[2].participant.objectId).toBe("p3");
      expect(soloHeats[1].heatDrivers[2].participant.objectId).toBe("p1");
      expect(soloHeats[2].heatDrivers[2].participant.objectId).toBe("p2");

      // SingleHeatSoloAllLanes with 3 drivers
      const allLaneSlots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "SingleHeatSoloAllLanes",
      );
      expect(allLaneSlots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "sitout-1",
        "sitout-2",
      ]);
      allLaneSlots[0].assignedParticipant = drivers[1]; // p2 runs all 4 lanes in Heat 1
      allLaneSlots[1].assignedParticipant = drivers[2];
      allLaneSlots[2].assignedParticipant = drivers[0];
      const allLaneHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        allLaneSlots,
        track,
        "SingleHeatSoloAllLanes",
      );
      expect(allLaneHeats.length).toBe(3);
      expect(
        allLaneHeats[0].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p2", "p2", "p2", "p2"]);
    });

    it("should allow picking any lane slot in RoundRobin when driver count is less than lane count without losing drivers", () => {
      const track = createTrack(4);
      const p1 = createDriver("p1", "Driver 1", 1);
      const p2 = createDriver("p2", "Driver 2", 2);
      const p3 = createDriver("p3", "Driver 3", 3);

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "RoundRobin",
      );
      expect(slots.length).toBe(4);
      expect(slots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "lane-2",
        "lane-3",
        "lane-4",
      ]);
      expect(slots.map((s) => s.virtualSeedIndex)).toEqual([0, 1, 2, 3]);

      // Pick Lane 1, Lane 3, Lane 4 (leaving Lane 2 empty)
      slots[0].assignedParticipant = p1;
      slots[2].assignedParticipant = p2;
      slots[3].assignedParticipant = p3;

      const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        slots,
        track,
        "RoundRobin",
      );
      expect(generated.length).toBe(4);
      expect(generated[0].heatDrivers[0].participant.objectId).toBe("p1");
      expect(generated[0].heatDrivers[1].participant.driver.entity_id).toBe(
        "EMPTY_LANE",
      );
      expect(generated[0].heatDrivers[2].participant.objectId).toBe("p2");
      expect(generated[0].heatDrivers[3].participant.objectId).toBe("p3");
    });

    it("should allow picking any lane slot in CustomRoundRobin when driver count is less than sequence length and follow custom sequence", () => {
      const track = createTrack(4);
      const p1 = createDriver("p1", "Driver 1", 1);
      const p2 = createDriver("p2", "Driver 2", 2);
      const p3 = createDriver("p3", "Driver 3", 3);
      const customSeq = [1, 3, 2, 4];

      const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "CustomRoundRobin",
        customSeq,
      );
      expect(slots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "lane-2",
        "lane-3",
        "lane-4",
      ]);

      // Pick Lane 1, Lane 2, Lane 4 (leaving Lane 3 empty)
      slots.find((s) => s.slotId === "lane-1")!.assignedParticipant = p1;
      slots.find((s) => s.slotId === "lane-2")!.assignedParticipant = p3;
      slots.find((s) => s.slotId === "lane-4")!.assignedParticipant = p2;

      const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        slots,
        track,
        "CustomRoundRobin",
        customSeq,
      );
      expect(generated.length).toBe(4);
      // Heat 1: L1=p1, L2=p3, L3=Empty, L4=p2
      expect(generated[0].heatDrivers[0].participant.objectId).toBe("p1");
      expect(generated[0].heatDrivers[1].participant.objectId).toBe("p3");
      expect(generated[0].heatDrivers[2].participant.driver.entity_id).toBe(
        "EMPTY_LANE",
      );
      expect(generated[0].heatDrivers[3].participant.objectId).toBe("p2");
      // Heat 2 follows [1, 3, 2, 4]: p1 (1->3), p3 (2->4), p2 (4->1)
      expect(generated[1].heatDrivers[0].participant.objectId).toBe("p2");
      expect(generated[1].heatDrivers[1].participant.driver.entity_id).toBe(
        "EMPTY_LANE",
      );
      expect(generated[1].heatDrivers[2].participant.objectId).toBe("p1");
      expect(generated[1].heatDrivers[3].participant.objectId).toBe("p3");
    });

    it("should support EuropeanRoundRobin, FriendlyRoundRobin with sit-outs, and SingleHeatSoloAllLanesAccumulate", () => {
      const track = createTrack(4);
      const drivers = Array.from({ length: 6 }, (_, i) =>
        createDriver(`p${i + 1}`, `Driver ${i + 1}`, i + 1),
      );

      // EuropeanRoundRobin on 4 lanes -> sequence [1, 3, 4, 2]
      const euroSlots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        4,
        "EuropeanRoundRobin",
      );
      euroSlots.forEach((s, idx) => {
        s.assignedParticipant = drivers[idx];
      });
      const euroHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        euroSlots,
        track,
        "EuropeanRoundRobin",
      );
      expect(
        euroHeats[0].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p1", "p2", "p3", "p4"]);
      // In [1, 3, 4, 2]: H1 L1->L3 (p1 at L3), L3->L4 (p3 at L4), L4->L2 (p4 at L2), L2->L1 (p2 at L1)
      expect(
        euroHeats[1].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p2", "p4", "p1", "p3"]);

      // FriendlyRoundRobin with 6 drivers on 4 lanes (2 sit-outs)
      const friendlySlots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        6,
        "FriendlyRoundRobin",
      );
      expect(friendlySlots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "lane-2",
        "lane-3",
        "lane-4",
        "sitout-1",
        "sitout-2",
      ]);
      // Friendly puts virtual seed 4 into sitout-1 (enters Heat 2) and seed 5 into sitout-2 (enters Heat 3)
      expect(friendlySlots[4].virtualSeedIndex).toBe(4);
      expect(friendlySlots[4].entersAtHeat).toBe(2);
      expect(friendlySlots[5].virtualSeedIndex).toBe(5);
      expect(friendlySlots[5].entersAtHeat).toBe(3);
      friendlySlots.forEach((s, idx) => {
        s.assignedParticipant = drivers[idx];
      });
      const friendlyHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        friendlySlots,
        track,
        "FriendlyRoundRobin",
      );
      expect(friendlyHeats.length).toBe(6);
      expect(friendlyHeats[1].heatDrivers[0].participant.objectId).toBe("p5");

      // SingleHeatSoloAllLanesAccumulate
      const accSlots = ModifyHeatsLaneChoiceHelper.generateSlots(
        track,
        3,
        "SingleHeatSoloAllLanesAccumulate",
      );
      expect(accSlots.map((s) => s.slotId)).toEqual([
        "lane-1",
        "sitout-1",
        "sitout-2",
      ]);
      accSlots[0].assignedParticipant = drivers[2]; // p3 first heat
      accSlots[1].assignedParticipant = drivers[0];
      accSlots[2].assignedParticipant = drivers[1];
      const accHeats = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
        [],
        accSlots,
        track,
        "SingleHeatSoloAllLanesAccumulate",
      );
      expect(accHeats.length).toBe(3);
      expect(
        accHeats[0].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p3", "p3", "p3", "p3"]);
      expect(
        accHeats[1].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p1", "p1", "p1", "p1"]);
      expect(
        accHeats[2].heatDrivers.map((d) => d.participant.objectId),
      ).toEqual(["p2", "p2", "p2", "p2"]);
    });
  });

  describe("isHeatEligibleForLaneChoice", () => {
    it("should return false when localHeats is empty or target heat is started", () => {
      const track = createTrack(2);
      const race = new Race("r1", "Standard", track, "RoundRobin");
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          [],
          race,
          1,
          () => false,
        ),
      ).toBeFalse();

      const h1 = new Heat("h1", 1, [], [], true);
      const h2 = new Heat("h2", 2, [], [], false);
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          [h1, h2],
          race,
          1,
          (h) => !!h.started,
        ),
      ).toBeFalse();
    });

    it("should allow only heat 1 in a standard race", () => {
      const track = createTrack(2);
      const race = new Race("r1", "Standard", track, "RoundRobin");
      const h1 = new Heat("h1", 1, []);
      const h2 = new Heat("h2", 2, []);
      const h3 = new Heat("h3", 3, []);

      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          [h1, h2, h3],
          race,
          1,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      h1.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          [h1, h2, h3],
          race,
          2,
          (h) => !!h.started,
        ),
      ).toBeFalse();

      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          [h1, h2, h3],
          race,
          0,
          (h) => !!h.started,
        ),
      ).toBeFalse();
    });

    it("should allow the first heat of each group in sequential and interleaved group races", () => {
      const track = createTrack(2);
      const groupRace = new Race("r-grp", "Group Race", track, "RoundRobin");
      Object.defineProperty(groupRace, "group_options", {
        value: new GroupOptions(true, 2),
        writable: true,
      });

      // Sequential: G0 (h1, h2), G1 (h3, h4)
      const seqH1 = new Heat("h1", 1, []);
      seqH1.group = 0;
      const seqH2 = new Heat("h2", 2, []);
      seqH2.group = 0;
      const seqH3 = new Heat("h3", 3, []);
      seqH3.group = 1;
      const seqH4 = new Heat("h4", 4, []);
      seqH4.group = 1;
      const seqHeats = [seqH1, seqH2, seqH3, seqH4];

      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          seqHeats,
          groupRace,
          1,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      seqH1.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          seqHeats,
          groupRace,
          2,
          (h) => !!h.started,
        ),
      ).toBeFalse();

      seqH2.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          seqHeats,
          groupRace,
          3,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      seqH3.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          seqHeats,
          groupRace,
          4,
          (h) => !!h.started,
        ),
      ).toBeFalse();

      // Interleaved: G0 (h1, h3), G1 (h2, h4)
      const intH1 = new Heat("ih1", 1, []);
      intH1.group = 0;
      const intH2 = new Heat("ih2", 2, []);
      intH2.group = 1;
      const intH3 = new Heat("ih3", 3, []);
      intH3.group = 0;
      const intH4 = new Heat("ih4", 4, []);
      intH4.group = 1;
      const intHeats = [intH1, intH2, intH3, intH4];

      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          intHeats,
          groupRace,
          1,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      intH1.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          intHeats,
          groupRace,
          2,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      intH2.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          intHeats,
          groupRace,
          3,
          (h) => !!h.started,
        ),
      ).toBeFalse();

      intH3.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          intHeats,
          groupRace,
          4,
          (h) => !!h.started,
        ),
      ).toBeFalse();
    });

    it("should allow only the first heat of each step (per group) in step-up races", () => {
      const track = createTrack(2);
      const stepRace = new Race("r-step", "Step Race", track, "RoundRobin");
      Object.defineProperty(stepRace, "step_up", {
        value: 2,
        writable: true,
      });

      const h1 = new Heat("h1", 1, []);
      h1.step = 1;
      const h2 = new Heat("h2", 2, []);
      h2.step = 1;
      h2.isStepUpBoundary = true;
      const h3 = new Heat("h3", 3, []);
      h3.step = 2;
      const h4 = new Heat("h4", 4, []);
      h4.step = 2;
      const heats = [h1, h2, h3, h4];

      // Step 1 Heat 1 -> eligible
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          heats,
          stepRace,
          1,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      // Step 1 Heat 2 -> not eligible
      h1.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          heats,
          stepRace,
          2,
          (h) => !!h.started,
        ),
      ).toBeFalse();

      // Step 2 Heat 3 -> eligible
      h2.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          heats,
          stepRace,
          3,
          (h) => !!h.started,
        ),
      ).toBeTrue();

      // Step 2 Heat 4 -> not eligible
      h3.started = true;
      expect(
        ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
          heats,
          stepRace,
          4,
          (h) => !!h.started,
        ),
      ).toBeFalse();
    });
  });
});
