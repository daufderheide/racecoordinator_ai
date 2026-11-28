import { Driver } from "@app/models/driver";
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
});
