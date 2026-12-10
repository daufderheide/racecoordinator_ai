import { Driver } from "@app/models/driver";
import { GroupOptions } from "@app/models/group_options";
import { Lane } from "@app/models/lane";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";

import { ModifyHeatsLaneChoiceController } from "./modify-heats-lane-choice.controller";
import { createParticipantFromDriver } from "./modify-heats-modal.utils";

describe("ModifyHeatsLaneChoiceController", () => {
  let controller: ModifyHeatsLaneChoiceController;
  let mockTrack: Track;
  let mockRace: Race;
  let mockHeats: Heat[];
  let participants: RaceParticipant[];

  beforeEach(() => {
    const lanes = [
      new Lane("lane-1", "#ffffff", "#ff0000", 100),
      new Lane("lane-2", "#000000", "#ffffff", 100),
      new Lane("lane-3", "#ffffff", "#0000ff", 100),
    ];
    mockTrack = new Track({
      entity_id: "track-1",
      name: "Test Track",
      lanes,
    });

    mockRace = new Race("race-1", "Test Race", mockTrack, "RoundRobin");

    const d1 = new Driver("d1", "Alice", "Alice");
    const d2 = new Driver("d2", "Bob", "Bob");
    const d3 = new Driver("d3", "Charlie", "Charlie");
    const d4 = new Driver("d4", "David", "David");

    const p1 = createParticipantFromDriver(d1);
    p1.seed = 1;
    const p2 = createParticipantFromDriver(d2);
    p2.seed = 2;
    const p3 = createParticipantFromDriver(d3);
    p3.seed = 3;
    const p4 = createParticipantFromDriver(d4);
    p4.seed = 4;
    participants = [p1, p2, p3, p4];

    mockHeats = [
      new Heat("h1", 1, [
        new DriverHeatData("dhd1", p1, 0, d1),
        new DriverHeatData("dhd2", p2, 1, d2),
        new DriverHeatData("dhd3", p3, 2, d3),
      ]),
      new Heat("h2", 2, [
        new DriverHeatData("dhd4", p4, 0, d4),
        new DriverHeatData("dhd5", p1, 1, d1),
        new DriverHeatData("dhd6", p2, 2, d2),
      ]),
      new Heat("h3", 3, [
        new DriverHeatData("dhd7", p3, 0, d3),
        new DriverHeatData("dhd8", p4, 1, d4),
        new DriverHeatData("dhd9", p1, 2, d1),
      ]),
      new Heat("h4", 4, [
        new DriverHeatData("dhd10", p2, 0, d2),
        new DriverHeatData("dhd11", p3, 1, d3),
        new DriverHeatData("dhd12", p4, 2, d4),
      ]),
    ];

    controller = new ModifyHeatsLaneChoiceController({
      getLocalHeats: () => mockHeats,
      getRace: () => mockRace,
      getTrack: () => mockTrack,
      isHeatStarted: (h) => !!h.started,
    });
  });

  it("should initialize with viewMode grid", () => {
    expect(controller.viewMode()).toBe("grid");
    expect(controller.activeHeatSet()).toBeNull();
  });

  it("should switch to laneChoice viewMode and initialize state", () => {
    controller.setViewMode("laneChoice");
    expect(controller.viewMode()).toBe("laneChoice");

    const activeSet = controller.activeHeatSet();
    expect(activeSet).not.toBeNull();
    expect(activeSet?.participants.length).toBe(4);

    const queue = controller.selectionQueue();
    expect(queue.length).toBe(4);
    expect(queue[0].seed).toBe(1);

    const slots = controller.laneChoiceSlots();
    expect(slots.length).toBe(4); // 3 lanes + 1 sit-out
    expect(controller.laneSlots().length).toBe(3);
    expect(controller.sitOutSlots().length).toBe(1);
    expect(controller.previewHeats().length).toBe(4);
  });

  it("should show empty lanes initially and populate lanes as drivers select slots", () => {
    controller.setViewMode("laneChoice");
    const initialHeats = controller.previewHeats();
    expect(initialHeats.length).toBe(4);

    // Initially all lanes in Heat 1 are empty
    expect(initialHeats[0].heatDrivers.length).toBe(3);
    for (const hd of initialHeats[0].heatDrivers) {
      expect(hd.participant.driver.isEmpty()).toBeTrue();
    }

    // Alice (seed 1) picks Lane 1 (slots[0], virtualSeedIndex 0)
    const slots = controller.laneChoiceSlots();
    controller.selectSlot(slots[0]);

    const updatedHeats = controller.previewHeats();
    expect(updatedHeats.length).toBe(4);
    // In Heat 1, Lane 0 should now have Alice
    const heat1Lane0 = updatedHeats[0].heatDrivers.find(
      (d) => d.laneIndex === 0,
    );
    expect(heat1Lane0?.participant.seed).toBe(1);
    // Other lanes in Heat 1 remain empty
    const heat1Lane1 = updatedHeats[0].heatDrivers.find(
      (d) => d.laneIndex === 1,
    );
    expect(heat1Lane1?.participant.driver.isEmpty()).toBeTrue();
  });

  it("should handle selecting slots sequentially and compute completion", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();

    expect(controller.currentPicker()?.seed).toBe(1);
    expect(controller.isAllPicksComplete()).toBeFalse();

    // Alice picks Lane 1
    controller.selectSlot(slots[0]);
    expect(controller.currentPickerIndex()).toBe(1);
    expect(slots[0].assignedParticipant?.seed).toBe(1);
    expect(controller.currentPicker()?.seed).toBe(2);

    // Bob picks Sit Out 1
    controller.selectSlot(slots[3]);
    expect(controller.currentPickerIndex()).toBe(2);
    expect(slots[3].assignedParticipant?.seed).toBe(2);

    // Charlie picks Lane 2 -> Only David and Lane 3 left, so David is auto-selected!
    controller.selectSlot(slots[1]);
    expect(controller.currentPickerIndex()).toBe(4);
    expect(slots[2].assignedParticipant?.seed).toBe(4);
    expect(controller.isAllPicksComplete()).toBeTrue();
    expect(controller.previewHeats().length).toBe(4);
  });

  it("should auto-select the remaining slot when only one selection is left", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();

    // Alice picks Lane 1 (slots[0])
    controller.selectSlot(slots[0]);
    // Bob picks Sit Out 1 (slots[3])
    controller.selectSlot(slots[3]);

    // 2 choices left: Lane 2 (slots[1]) and Lane 3 (slots[2])
    expect(controller.currentPickerIndex()).toBe(2);
    expect(controller.isAllPicksComplete()).toBeFalse();

    // Charlie picks Lane 2 -> Only Lane 3 is left for David
    controller.selectSlot(slots[1]);

    // David should be automatically assigned to Lane 3 (slots[2])
    expect(controller.currentPickerIndex()).toBe(4);
    expect(slots[2].assignedParticipant?.seed).toBe(4);
    expect(controller.isAllPicksComplete()).toBeTrue();
  });

  it("should undo both the auto-selected pick and the trigger pick on undoLastPick", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();

    controller.selectSlot(slots[0]); // Alice picks Lane 1
    controller.selectSlot(slots[3]); // Bob picks Sit Out 1
    controller.selectSlot(slots[1]); // Charlie picks Lane 2 -> David auto-assigned to Lane 3

    expect(controller.isAllPicksComplete()).toBeTrue();
    expect(slots[2].assignedParticipant?.seed).toBe(4);

    // Undoing should undo David (auto) AND Charlie (user trigger)
    controller.undoLastPick();
    expect(controller.currentPickerIndex()).toBe(2); // Charlie is on the clock again
    expect(slots[1].assignedParticipant).toBeNull();
    expect(slots[2].assignedParticipant).toBeNull();
    expect(controller.isAllPicksComplete()).toBeFalse();

    // Redoing should restore Charlie and auto-selected David
    controller.redo();
    expect(controller.currentPickerIndex()).toBe(4);
    expect(slots[1].assignedParticipant?.seed).toBe(3);
    expect(slots[2].assignedParticipant?.seed).toBe(4);
    expect(controller.isAllPicksComplete()).toBeTrue();
  });

  it("should not auto-select if multiple slots remain for the last driver", () => {
    // 2 participants on a 3-lane track
    const twoHeats = [
      new Heat("th1", 1, [
        new DriverHeatData("dhd1", participants[0], 0, participants[0].driver),
        new DriverHeatData("dhd2", participants[1], 1, participants[1].driver),
      ]),
      new Heat("th2", 2, [
        new DriverHeatData("dhd3", participants[1], 0, participants[1].driver),
        new DriverHeatData("dhd4", participants[0], 1, participants[0].driver),
      ]),
    ];
    const customController = new ModifyHeatsLaneChoiceController({
      getLocalHeats: () => twoHeats,
      getRace: () => mockRace,
      getTrack: () => mockTrack,
      isHeatStarted: (h) => !!h.started,
    });

    customController.setViewMode("laneChoice");
    const slots = customController.laneChoiceSlots(); // 3 lane slots
    expect(slots.length).toBe(3);

    // Driver 1 picks Slot 0 (2 slots left: 1 and 2, but only 1 driver left)
    customController.selectSlot(slots[0]);
    expect(customController.currentPickerIndex()).toBe(1);
    expect(customController.isAllPicksComplete()).toBeFalse();

    // Driver 2 still has 2 slots to choose from, so no auto-select
    expect(slots[1].assignedParticipant).toBeNull();
    expect(slots[2].assignedParticipant).toBeNull();

    // Driver 2 actively picks Slot 2
    customController.selectSlot(slots[2]);
    expect(customController.currentPickerIndex()).toBe(2);
    expect(customController.isAllPicksComplete()).toBeTrue();
  });

  it("should undo last pick correctly", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();

    controller.selectSlot(slots[0]);
    expect(controller.currentPickerIndex()).toBe(1);
    expect(slots[0].assignedParticipant).not.toBeNull();

    controller.undoLastPick();
    expect(controller.currentPickerIndex()).toBe(0);
    expect(slots[0].assignedParticipant).toBeNull();
  });

  it("should reset all picks", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();

    controller.selectSlot(slots[0]);
    controller.selectSlot(slots[1]);
    expect(controller.currentPickerIndex()).toBe(2);

    controller.resetPicks();
    expect(controller.currentPickerIndex()).toBe(0);
    expect(slots[0].assignedParticipant).toBeNull();
    expect(slots[1].assignedParticipant).toBeNull();
    expect(controller.previewHeats().length).toBe(4);
    for (const hd of controller.previewHeats()[0].heatDrivers) {
      expect(hd.participant.driver.isEmpty()).toBeTrue();
    }
  });

  it("should find slot for participant", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();
    controller.selectSlot(slots[0]);

    const found = controller.getSlotForParticipant(participants[0]);
    expect(found?.slotId).toBe("lane-1");

    const notFound = controller.getSlotForParticipant(participants[1]);
    expect(notFound).toBeUndefined();
  });

  it("should get lane color from track", () => {
    expect(controller.getLaneColor(0)).toBe("#ff0000");
    expect(controller.getLaneColor(1)).toBe("#ffffff");
    expect(controller.getLaneColor(2)).toBe("#0000ff");
  });

  it("should generate appropriate heat set labels", () => {
    controller.setViewMode("laneChoice");
    const getGroup = (idx: number) => `Group ${idx + 1}`;
    expect(controller.getHeatSetLabel(getGroup)).toBe("Heat Set");

    controller.activeHeatSet.set({
      group: 1,
      step: 0,
      heatsInSet: [],
      heatIndices: [],
      participants: [],
      isStepUp: false,
      totalSteps: 1,
    });
    expect(controller.getHeatSetLabel(getGroup)).toBe("Group 1");

    controller.activeHeatSet.set({
      group: 0,
      step: 2,
      heatsInSet: [],
      heatIndices: [],
      participants: [],
      isStepUp: true,
      totalSteps: 3,
    });
    expect(controller.getHeatSetLabel(getGroup)).toBe("Step 2 of 3");

    controller.activeHeatSet.set({
      group: 2,
      step: 2,
      heatsInSet: [],
      heatIndices: [],
      participants: [],
      isStepUp: true,
      totalSteps: 3,
    });
    expect(controller.getHeatSetLabel(getGroup)).toBe("Group 2 - Step 2");
  });

  it("should check isCurrentPicker correctly", () => {
    controller.setViewMode("laneChoice");
    expect(controller.isCurrentPicker(participants[0])).toBeTrue();
    expect(controller.isCurrentPicker(participants[1])).toBeFalse();
    expect(controller.isCurrentPicker(null)).toBeFalse();
    expect(controller.isCurrentPicker(undefined)).toBeFalse();
  });

  it("should handle slot drops correctly", () => {
    controller.setViewMode("laneChoice");
    const slots = controller.laneChoiceSlots();

    // Reject drop from participant not on the clock
    const rejected = controller.handleSlotDrop(participants[1], slots[0]);
    expect(rejected).toBeFalse();
    expect(slots[0].assignedParticipant).toBeNull();
    expect(controller.currentPickerIndex()).toBe(0);

    // Accept drop from current picker (Alice)
    const accepted = controller.handleSlotDrop(participants[0], slots[0]);
    expect(accepted).toBeTrue();
    expect(slots[0].assignedParticipant?.seed).toBe(1);
    expect(controller.currentPickerIndex()).toBe(1);

    // Reject drop onto already assigned slot
    const rejectAssigned = controller.handleSlotDrop(participants[1], slots[0]);
    expect(rejectAssigned).toBeFalse();
  });

  describe("applyPicks", () => {
    it("should return false if all picks are not complete", () => {
      controller.setViewMode("laneChoice");
      expect(controller.applyPicks(mockHeats, false)).toBeFalse();
    });

    it("should return false if activeHeatSet is null", () => {
      controller.activeHeatSet.set(null);
      expect(controller.applyPicks(mockHeats, false)).toBeFalse();
    });

    it("should replace heats in-place for contiguous heats", () => {
      controller.setViewMode("laneChoice");
      const slots = controller.laneChoiceSlots();
      controller.selectSlot(slots[0]);
      controller.selectSlot(slots[1]);
      controller.selectSlot(slots[2]); // 4th auto-selects
      expect(controller.isAllPicksComplete()).toBeTrue();

      const result = controller.applyPicks(mockHeats, false);
      expect(result).toBeTrue();
      expect(mockHeats.length).toBe(4);
      expect(mockHeats[0].heatNumber).toBe(1);
      expect(mockHeats[1].heatNumber).toBe(2);
      expect(mockHeats[2].heatNumber).toBe(3);
      expect(mockHeats[3].heatNumber).toBe(4);
    });

    it("should preserve interleaved group heats when applying picks for group 1", () => {
      const groupRace = new Race(
        "race-grp",
        "Group Race",
        mockTrack,
        "RoundRobin",
      );
      Object.defineProperty(groupRace, "group_options", {
        value: new GroupOptions(true, 2, false, true, false, true),
        writable: true,
      });

      const dE = new Driver("dE", "Eve", "Eve");
      const dF = new Driver("dF", "Frank", "Frank");
      const dG = new Driver("dG", "Grace", "Grace");
      const dH = new Driver("dH", "Heidi", "Heidi");
      const pE = createParticipantFromDriver(dE);
      const pF = createParticipantFromDriver(dF);
      const pG = createParticipantFromDriver(dG);
      const pH = createParticipantFromDriver(dH);

      const makeHeat = (
        id: string,
        num: number,
        grp: number,
        ps: RaceParticipant[],
      ) => {
        const dhds = ps.map(
          (p, idx) => new DriverHeatData(`dhd-${id}-${idx}`, p, idx, p.driver),
        );
        const h = new Heat(id, num, dhds);
        h.group = grp;
        return h;
      };

      const h1 = makeHeat("h1", 1, 0, participants);
      const h2 = makeHeat("h2", 2, 1, [pE, pF, pG]);
      const h3 = makeHeat("h3", 3, 0, participants);
      const h4 = makeHeat("h4", 4, 1, [pE, pF, pH]);
      const h5 = makeHeat("h5", 5, 0, participants);
      const h6 = makeHeat("h6", 6, 1, [pE, pG, pH]);
      const h7 = makeHeat("h7", 7, 0, participants);
      const h8 = makeHeat("h8", 8, 1, [pF, pG, pH]);

      const interleavedHeats = [h1, h2, h3, h4, h5, h6, h7, h8];

      const grpController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => interleavedHeats,
        getRace: () => groupRace,
        getTrack: () => mockTrack,
        isHeatStarted: () => false,
      });

      grpController.setViewMode("laneChoice");
      const active = grpController.activeHeatSet();
      expect(active).not.toBeNull();
      expect(active?.group).toBe(0);
      expect(active?.heatIndices).toEqual([0, 2, 4, 6]);

      // Complete picks for Group 0
      const slots = grpController.laneChoiceSlots();
      grpController.selectSlot(slots[0]); // Alice Lane 1
      grpController.selectSlot(slots[1]); // Bob Lane 2
      grpController.selectSlot(slots[2]); // Charlie Lane 3 (David Sitout auto-selected)
      expect(grpController.isAllPicksComplete()).toBeTrue();

      const success = grpController.applyPicks(interleavedHeats, false);
      expect(success).toBeTrue();

      // Crucial verification: Group 1 heats (indices 1, 3, 5, 7) must NOT be deleted or moved!
      expect(interleavedHeats.length).toBe(8);
      expect(interleavedHeats.map((h) => h.group)).toEqual([
        0, 1, 0, 1, 0, 1, 0, 1,
      ]);
      expect(interleavedHeats.map((h) => h.heatNumber)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8,
      ]);
      expect(interleavedHeats[1].objectId).toBe("h2");
      expect(interleavedHeats[3].objectId).toBe("h4");
      expect(interleavedHeats[5].objectId).toBe("h6");
      expect(interleavedHeats[7].objectId).toBe("h8");

      // Verify Group 0 heats at 0, 2, 4, 6 were updated with the picks
      const g0Heat1Lane0 = interleavedHeats[0].heatDrivers.find(
        (d) => d.laneIndex === 0,
      );
      expect(g0Heat1Lane0?.participant?.driver?.name).toBe("Alice");
    });

    it("should preserve interleaved group heats when applying picks for group 2", () => {
      const groupRace = new Race(
        "race-grp",
        "Group Race",
        mockTrack,
        "RoundRobin",
      );
      Object.defineProperty(groupRace, "group_options", {
        value: new GroupOptions(true, 2, false, true, false, true),
        writable: true,
      });

      const dE = new Driver("dE", "Eve", "Eve");
      const dF = new Driver("dF", "Frank", "Frank");
      const dG = new Driver("dG", "Grace", "Grace");
      const dH = new Driver("dH", "Heidi", "Heidi");
      const pE = createParticipantFromDriver(dE);
      const pF = createParticipantFromDriver(dF);
      const pG = createParticipantFromDriver(dG);
      const pH = createParticipantFromDriver(dH);

      const makeHeat = (
        id: string,
        num: number,
        grp: number,
        ps: RaceParticipant[],
      ) => {
        const dhds = ps.map(
          (p, idx) => new DriverHeatData(`dhd-${id}-${idx}`, p, idx, p.driver),
        );
        const h = new Heat(id, num, dhds);
        h.group = grp;
        return h;
      };

      const h1 = makeHeat("h1", 1, 0, participants);
      const h2 = makeHeat("h2", 2, 1, [pE, pF, pG, pH]);
      const h3 = makeHeat("h3", 3, 0, participants);
      const h4 = makeHeat("h4", 4, 1, [pE, pF, pG, pH]);
      const h5 = makeHeat("h5", 5, 0, participants);
      const h6 = makeHeat("h6", 6, 1, [pE, pF, pG, pH]);
      const h7 = makeHeat("h7", 7, 0, participants);
      const h8 = makeHeat("h8", 8, 1, [pE, pF, pG, pH]);

      const interleavedHeats = [h1, h2, h3, h4, h5, h6, h7, h8];

      // Simulate Group 0 heat 1 already started, so Group 1 is next active unstarted set
      const isHeatStarted = (h: Heat) => h.objectId === "h1";

      const grpController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => interleavedHeats,
        getRace: () => groupRace,
        getTrack: () => mockTrack,
        isHeatStarted,
      });

      grpController.setViewMode("laneChoice");
      const active = grpController.activeHeatSet();
      expect(active).not.toBeNull();
      expect(active?.group).toBe(1);
      expect(active?.heatIndices).toEqual([1, 3, 5, 7]);

      const slots = grpController.laneChoiceSlots();
      grpController.selectSlot(slots[0]);
      grpController.selectSlot(slots[1]);
      grpController.selectSlot(slots[2]);
      expect(grpController.isAllPicksComplete()).toBeTrue();

      const success = grpController.applyPicks(interleavedHeats, false);
      expect(success).toBeTrue();

      // Groups must still alternate
      expect(interleavedHeats.map((h) => h.group)).toEqual([
        0, 1, 0, 1, 0, 1, 0, 1,
      ]);
      expect(interleavedHeats.map((h) => h.heatNumber)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8,
      ]);
      // Group 0 heats at 0, 2, 4, 6 remain untouched
      expect(interleavedHeats[0].objectId).toBe("h1");
      expect(interleavedHeats[2].objectId).toBe("h3");
      expect(interleavedHeats[4].objectId).toBe("h5");
      expect(interleavedHeats[6].objectId).toBe("h7");
    });

    it("should handle mismatched heat counts gracefully when non-contiguous", () => {
      // Setup active set with 3 heat indices, but previewHeats has 2 heats
      controller.setViewMode("laneChoice");
      const dummyHeats = [
        new Heat("dh1", 1, []),
        new Heat("dh2", 2, []),
        new Heat("dh3", 3, []),
        new Heat("dh4", 4, []),
        new Heat("dh5", 5, []),
      ];
      dummyHeats[0].group = 0;
      dummyHeats[1].group = 1;
      dummyHeats[2].group = 0;
      dummyHeats[3].group = 1;
      dummyHeats[4].group = 0;

      controller.activeHeatSet.set({
        group: 0,
        step: 1,
        heatsInSet: [dummyHeats[0], dummyHeats[2], dummyHeats[4]],
        heatIndices: [0, 2, 4],
        participants: [participants[0]],
        isStepUp: false,
        totalSteps: 1,
      });

      // Mock preview heats with 2 items (fewer than heatIndices)
      const newH1 = new Heat("new1", 1, []);
      newH1.group = 0;
      const newH2 = new Heat("new2", 3, []);
      newH2.group = 0;
      controller.previewHeats.set([newH1, newH2]);
      spyOn(controller, "isAllPicksComplete").and.returnValue(true);
      spyOn(controller, "updatePreviewHeats").and.callFake(() => {});

      const ok = controller.applyPicks(dummyHeats, false);
      expect(ok).toBeTrue();
      // One heat removed because newHeats.length (2) < heatIndices.length (3)
      expect(dummyHeats.length).toBe(4);
      expect(dummyHeats.map((h) => h.group)).toEqual([0, 1, 0, 1]);
    });
  });

  describe("getHeatSetLabel for group races", () => {
    it("should generate appropriate heat set labels for group races", () => {
      const groupRace = new Race(
        "race-grp",
        "Group Race",
        mockTrack,
        "RoundRobin",
      );
      Object.defineProperty(groupRace, "group_options", {
        value: new GroupOptions(true, 2, false, true, false, true, 0, [
          "Pro",
          "Novice",
        ]),
        writable: true,
      });

      const grpController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => mockHeats,
        getRace: () => groupRace,
        getTrack: () => mockTrack,
        isHeatStarted: () => false,
      });

      const getCustomName = (idx: number) =>
        groupRace.group_options.names[idx] || "";

      grpController.activeHeatSet.set({
        group: 0,
        step: 1,
        heatsInSet: [],
        heatIndices: [],
        participants: [],
        isStepUp: false,
        totalSteps: 1,
      });
      expect(grpController.getHeatSetLabel(getCustomName)).toBe("Pro");

      grpController.activeHeatSet.set({
        group: 1,
        step: 1,
        heatsInSet: [],
        heatIndices: [],
        participants: [],
        isStepUp: false,
        totalSteps: 1,
      });
      expect(grpController.getHeatSetLabel(getCustomName)).toBe("Novice");

      // Default names when custom name is empty
      const emptyNameRace = new Race(
        "race-grp2",
        "Group Race",
        mockTrack,
        "RoundRobin",
      );
      Object.defineProperty(emptyNameRace, "group_options", {
        value: new GroupOptions(true, 2),
        writable: true,
      });
      const grpController2 = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => mockHeats,
        getRace: () => emptyNameRace,
        getTrack: () => mockTrack,
        isHeatStarted: () => false,
      });
      grpController2.activeHeatSet.set({
        group: 0,
        step: 1,
        heatsInSet: [],
        heatIndices: [],
        participants: [],
        isStepUp: false,
        totalSteps: 1,
      });
      expect(grpController2.getHeatSetLabel(() => "")).toBe("Group 1");
    });
  });

  describe("multi-group lane choice mode", () => {
    function setupMultiGroupController(options?: {
      isStepUp?: boolean;
      completedGroups?: Map<
        number,
        { slotId: string; participantKey: string }[]
      >;
    }) {
      const groupRace = new Race(
        "race-multi-grp",
        "Multi Group Race",
        mockTrack,
        "RoundRobin",
      );
      Object.defineProperty(groupRace, "group_options", {
        value: new GroupOptions(true, 2, false, true, false, true, 0, [
          "Pro",
          "Novice",
        ]),
        writable: true,
      });
      if (options?.isStepUp) {
        Object.defineProperty(groupRace, "step_up", {
          value: 1,
          writable: true,
        });
      }

      const dE = new Driver("dE", "Eve", "Eve");
      const dF = new Driver("dF", "Frank", "Frank");
      const dG = new Driver("dG", "Grace", "Grace");
      const pE = createParticipantFromDriver(dE);
      pE.seed = 1;
      const pF = createParticipantFromDriver(dF);
      pF.seed = 2;
      const pG = createParticipantFromDriver(dG);
      pG.seed = 3;

      const makeHeat = (
        id: string,
        num: number,
        grp: number,
        ps: RaceParticipant[],
      ) => {
        const dhds = ps.map(
          (p, idx) => new DriverHeatData(`dhd-${id}-${idx}`, p, idx, p.driver),
        );
        const h = new Heat(id, num, dhds);
        h.group = grp;
        if (options?.isStepUp) {
          h.step = 1;
          h.isStepUpBoundary = true;
        }
        return h;
      };

      const heats = [
        makeHeat("h1", 1, 0, [
          participants[0],
          participants[1],
          participants[2],
        ]),
        makeHeat("h2", 2, 1, [pE, pF, pG]),
        makeHeat("h3", 3, 0, [
          participants[1],
          participants[2],
          participants[0],
        ]),
        makeHeat("h4", 4, 1, [pF, pG, pE]),
        makeHeat("h5", 5, 0, [
          participants[2],
          participants[0],
          participants[1],
        ]),
        makeHeat("h6", 6, 1, [pG, pE, pF]),
      ];

      const completed =
        options?.completedGroups ??
        new Map<number, { slotId: string; participantKey: string }[]>();

      const grpController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => heats,
        getRace: () => groupRace,
        getTrack: () => mockTrack,
        isHeatStarted: (h) => !!h.started,
        getCustomGroupName: (idx) => groupRace.group_options.names[idx] || "",
        hasCompletedGroup: (idx) => completed.has(idx),
        getCompletedGroupPicks: (idx) => completed.get(idx),
        recordCompletedGroup: (idx, picks) => completed.set(idx, picks),
      });

      return { grpController, heats, completed };
    }

    it("should enable multi-group mode for group-only races and not for step-up group races", () => {
      const { grpController } = setupMultiGroupController();
      grpController.setViewMode("laneChoice");

      expect(grpController.isMultiGroupMode()).toBeTrue();
      expect(grpController.activeGroupIndex()).toBe(0);
      expect(grpController.groupTabs().length).toBe(2);
      expect(grpController.groupTabs()[0].label).toBe("Pro");
      expect(grpController.groupTabs()[0].needsPicks).toBeTrue();
      expect(grpController.groupTabs()[1].label).toBe("Novice");
      expect(grpController.groupTabs()[1].needsPicks).toBeTrue();
      expect(grpController.completedGroupCount()).toBe(0);
      expect(grpController.hasRemainingUnstartedGroups()).toBeTrue();

      const { grpController: stepController } = setupMultiGroupController({
        isStepUp: true,
      });
      stepController.setViewMode("laneChoice");
      expect(stepController.isMultiGroupMode()).toBeFalse();
      expect(stepController.groupTabs().length).toBe(0);
    });

    it("should preserve per-group picks when switching between groups and apply all complete groups", () => {
      const { grpController, heats, completed } = setupMultiGroupController();
      grpController.setViewMode("laneChoice");

      // Pick all for Pro (Group 0)
      const g0Slots = grpController.laneChoiceSlots();
      grpController.selectSlot(g0Slots[1]); // Alice -> Lane 2
      grpController.selectSlot(g0Slots[0]); // Bob -> Lane 1 (Charlie auto -> Lane 3)
      expect(grpController.isAllPicksComplete()).toBeTrue();
      expect(grpController.groupTabs()[0].isComplete).toBeTrue();
      expect(grpController.groupTabs()[0].isApplied).toBeFalse();

      // Switch to Novice (Group 1) without applying yet
      grpController.selectGroup(1);
      expect(grpController.activeGroupIndex()).toBe(1);
      expect(grpController.isAllPicksComplete()).toBeFalse();
      expect(grpController.groupTabs()[0].isComplete).toBeTrue();
      expect(grpController.groupTabs()[0].pickedCount).toBe(3);

      // Switch back to Pro and verify picks are preserved
      grpController.selectGroup(0);
      expect(grpController.isAllPicksComplete()).toBeTrue();
      expect(
        grpController.laneChoiceSlots()[1].assignedParticipant?.driver.name,
      ).toBe("Alice");

      // Switch to Novice, complete Novice picks, and apply all complete groups at once
      grpController.selectGroup(1);
      const g1Slots = grpController.laneChoiceSlots();
      grpController.selectSlot(g1Slots[2]); // Eve -> Lane 3
      grpController.selectSlot(g1Slots[0]); // Frank -> Lane 1 (Grace auto -> Lane 2)
      expect(grpController.isAllPicksComplete()).toBeTrue();

      const ok = grpController.applyCompleteGroups(heats, false);
      expect(ok).toBeTrue();
      expect(completed.has(0)).toBeTrue();
      expect(completed.has(1)).toBeTrue();
      expect(grpController.completedGroupCount()).toBe(2);
      expect(grpController.hasRemainingUnstartedGroups()).toBeFalse();
      expect(heats.map((h) => h.group)).toEqual([0, 1, 0, 1, 0, 1]);
      expect(
        heats[0].heatDrivers.find((d) => d.laneIndex === 1)?.participant.driver
          .name,
      ).toBe("Alice");
      expect(
        heats[1].heatDrivers.find((d) => d.laneIndex === 2)?.participant.driver
          .name,
      ).toBe("Eve");
    });

    it("should advance to next incomplete group when only one group is applied and restore completed picks on re-open", () => {
      const { grpController, heats, completed } = setupMultiGroupController();
      grpController.setViewMode("laneChoice");

      // Apply only Group 0
      const g0Slots = grpController.laneChoiceSlots();
      grpController.selectSlot(g0Slots[0]);
      grpController.selectSlot(g0Slots[1]);
      expect(grpController.applyCompleteGroups(heats, false)).toBeTrue();

      expect(grpController.completedGroupCount()).toBe(1);
      expect(grpController.hasRemainingUnstartedGroups()).toBeTrue();
      expect(grpController.selectNextIncompleteGroup()).toBeTrue();
      expect(grpController.activeGroupIndex()).toBe(1);

      // Simulate re-opening Lane Choice with Group 0 already completed in RaceService
      const { grpController: reopened } = setupMultiGroupController({
        completedGroups: completed,
      });
      reopened.setViewMode("laneChoice");
      // Automatically opens on Group 1 (the incomplete group)
      expect(reopened.activeGroupIndex()).toBe(1);
      expect(reopened.groupTabs()[0].isApplied).toBeTrue();
      expect(reopened.groupTabs()[1].needsPicks).toBeTrue();

      // Inspecting Group 0 shows its restored picks and allows resetting
      reopened.selectGroup(0);
      expect(reopened.isAllPicksComplete()).toBeTrue();
      expect(reopened.groupTabs()[0].isApplied).toBeTrue();

      reopened.resetPicks();
      expect(reopened.isAllPicksComplete()).toBeFalse();
      expect(reopened.groupTabs()[0].isApplied).toBeFalse();
      expect(reopened.groupTabs()[0].needsPicks).toBeTrue();
    });

    it("should undo/redo within active group and across groups cleanly", () => {
      const { grpController } = setupMultiGroupController();
      grpController.setViewMode("laneChoice");

      // Make 1 pick in Group 0
      const g0Slots = grpController.laneChoiceSlots();
      grpController.selectSlot(g0Slots[0]);
      expect(grpController.currentPickerIndex()).toBe(1);

      // Switch to Group 1 and make 1 pick
      grpController.selectGroup(1);
      const g1Slots = grpController.laneChoiceSlots();
      grpController.selectSlot(g1Slots[0]);
      expect(grpController.currentPickerIndex()).toBe(1);

      // Undo stays on Group 1 and reverts Group 1's pick
      grpController.undoLastPick();
      expect(grpController.activeGroupIndex()).toBe(1);
      expect(grpController.currentPickerIndex()).toBe(0);

      // Second undo reverts Group 0's pick and switches back to Group 0
      grpController.undoLastPick();
      expect(grpController.activeGroupIndex()).toBe(0);
      expect(grpController.currentPickerIndex()).toBe(0);

      // Redo restores Group 0's pick
      grpController.redo();
      expect(grpController.activeGroupIndex()).toBe(0);
      expect(grpController.currentPickerIndex()).toBe(1);
    });
  });

  describe("Race rotation configuration integration", () => {
    it("should apply Custom rotation configuration from race once virtual seeds are assigned", () => {
      const customRotations = [
        {
          numDrivers: 4,
          heats: [
            { driverIndices: [2, 1, 3] }, // Heat 1: v1, v0, v2 (v3 sits out)
            { driverIndices: [4, 3, 2] }, // Heat 2: v3 enters in Lane 1!
            { driverIndices: [1, 4, 3] },
            { driverIndices: [3, 2, 4] },
          ],
        },
      ];
      const customRace = new Race(
        "race-custom",
        "Custom Race",
        mockTrack,
        "Custom",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        0,
        0,
        0,
        0,
        0.5,
        1.5,
        5,
        5,
        0,
        0,
        0,
        [],
        "custom-asset-1",
        customRotations,
      );

      const customHeats = [0, 1, 2, 3].map(
        (idx) =>
          new Heat(`ch-${idx + 1}`, idx + 1, [
            new DriverHeatData(
              `cd-${idx}-0`,
              participants[idx],
              0,
              participants[idx].driver,
            ),
            new DriverHeatData(
              `cd-${idx}-1`,
              participants[(idx + 1) % 4],
              1,
              participants[(idx + 1) % 4].driver,
            ),
            new DriverHeatData(
              `cd-${idx}-2`,
              participants[(idx + 2) % 4],
              2,
              participants[(idx + 2) % 4].driver,
            ),
          ]),
      );

      const customController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => customHeats,
        getRace: () => customRace,
        getTrack: () => mockTrack,
        isHeatStarted: (h) => !!h.started,
      });

      customController.setViewMode("laneChoice");

      const slots = customController.laneChoiceSlots();
      // Heat 1 of custom rotation is [2, 1, 3] -> virtualSeedIndex [1, 0, 2], plus SitOut 1 -> 3
      expect(slots.find((s) => s.slotId === "lane-1")?.virtualSeedIndex).toBe(
        1,
      );
      expect(slots.find((s) => s.slotId === "lane-2")?.virtualSeedIndex).toBe(
        0,
      );
      expect(slots.find((s) => s.slotId === "lane-3")?.virtualSeedIndex).toBe(
        2,
      );
      expect(slots.find((s) => s.slotId === "sitout-1")?.virtualSeedIndex).toBe(
        3,
      );

      // Alice (seed 1) -> SitOut 1 (v3)
      // Bob (seed 2) -> Lane 1 (v1)
      // Charlie (seed 3) -> Lane 3 (v2)
      // David (seed 4) auto -> Lane 2 (v0)
      customController.selectSlot(slots.find((s) => s.slotId === "sitout-1")!);
      customController.selectSlot(slots.find((s) => s.slotId === "lane-1")!);
      customController.selectSlot(slots.find((s) => s.slotId === "lane-3")!);

      expect(customController.isAllPicksComplete()).toBeTrue();
      expect(customController.applyPicks(customHeats, true)).toBeTrue();

      // Heat 1: [v1, v0, v2] = [Bob, David, Charlie]
      expect(
        customHeats[0].heatDrivers.map((d) => d.participant.driver.name),
      ).toEqual(["Bob", "David", "Charlie"]);
      // Heat 2: [v3, v2, v1] = [Alice, Charlie, Bob]
      expect(
        customHeats[1].heatDrivers.map((d) => d.participant.driver.name),
      ).toEqual(["Alice", "Charlie", "Bob"]);
      // Heat 3: [v0, v3, v2] = [David, Alice, Charlie]
      expect(
        customHeats[2].heatDrivers.map((d) => d.participant.driver.name),
      ).toEqual(["David", "Alice", "Charlie"]);
    });

    it("should apply SingleHeatSolo with solo_lane_index from race configuration", () => {
      const soloRace = new Race(
        "race-solo",
        "Solo Race",
        mockTrack,
        "SingleHeatSolo",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        0,
        0,
        0,
        0,
        0.5,
        1.5,
        5,
        5,
        0,
        0,
        1, // solo_lane_index = Lane 2
      );

      const soloController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => mockHeats,
        getRace: () => soloRace,
        getTrack: () => mockTrack,
        isHeatStarted: (h) => !!h.started,
      });

      soloController.setViewMode("laneChoice");

      const slots = soloController.laneChoiceSlots();
      expect(slots.map((s) => s.slotId)).toEqual([
        "lane-2",
        "sitout-1",
        "sitout-2",
        "sitout-3",
      ]);

      // Alice -> SitOut 2 (Heat 3), Bob -> Lane 2 (Heat 1), Charlie -> SitOut 1 (Heat 2), David auto -> SitOut 3 (Heat 4)
      soloController.selectSlot(slots.find((s) => s.slotId === "sitout-2")!);
      soloController.selectSlot(slots.find((s) => s.slotId === "lane-2")!);
      soloController.selectSlot(slots.find((s) => s.slotId === "sitout-1")!);

      expect(soloController.applyPicks(mockHeats, false)).toBeTrue();
      expect(mockHeats.length).toBe(4);
      expect(mockHeats[0].heatDrivers[1].participant.driver.name).toBe("Bob");
      expect(mockHeats[1].heatDrivers[1].participant.driver.name).toBe(
        "Charlie",
      );
      expect(mockHeats[2].heatDrivers[1].participant.driver.name).toBe("Alice");
      expect(mockHeats[3].heatDrivers[1].participant.driver.name).toBe("David");
    });
  });

  describe("eligibility guard", () => {
    it("should report eligibility and block switching to laneChoice when current heat is ineligible", () => {
      let currentNum = 1;
      const guardedController = new ModifyHeatsLaneChoiceController({
        getLocalHeats: () => mockHeats,
        getRace: () => mockRace,
        getTrack: () => mockTrack,
        getCurrentHeatNumber: () => currentNum,
        isHeatStarted: (h) => !!h.started || h.heatNumber < currentNum,
      });

      expect(guardedController.isLaneChoiceEligible()).toBeTrue();

      currentNum = 2;
      expect(guardedController.isLaneChoiceEligible()).toBeFalse();
      guardedController.setViewMode("laneChoice");
      expect(guardedController.viewMode()).toBe("grid");
    });
  });
});
