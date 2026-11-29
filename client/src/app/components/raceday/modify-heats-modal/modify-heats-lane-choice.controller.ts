import { computed, signal } from "@angular/core";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { Heat } from "@app/race/heat";

import {
  ActiveHeatSetInfo,
  LaneChoiceSlot,
  ModifyHeatsLaneChoiceHelper,
} from "./modify-heats-lane-choice.helper";
import { assignStepNumbers } from "./modify-heats-modal.utils";

export interface LaneChoiceControllerDeps {
  getLocalHeats: () => Heat[];
  getRace: () => Race | undefined;
  getTrack: () => Track | undefined;
  isHeatStarted: (h: Heat) => boolean;
}

export interface LaneChoiceSnapshot {
  currentPickerIndex: number;
  assignedPicks: {
    participant: RaceParticipant;
    slotId: string;
    isAutoSelected?: boolean;
  }[];
}

export class ModifyHeatsLaneChoiceController {
  viewMode = signal<"grid" | "laneChoice">("grid");
  activeHeatSet = signal<ActiveHeatSetInfo | null>(null);
  selectionQueue = signal<RaceParticipant[]>([]);
  laneChoiceSlots = signal<LaneChoiceSlot[]>([]);
  currentPickerIndex = signal<number>(0);
  previewHeats = signal<Heat[]>([]);
  assignedPicks: {
    participant: RaceParticipant;
    slot: LaneChoiceSlot;
    isAutoSelected?: boolean;
  }[] = [];
  undoManager: UndoManager<LaneChoiceSnapshot>;

  currentPicker = computed(() => {
    const q = this.selectionQueue();
    const idx = this.currentPickerIndex();
    return idx < q.length ? q[idx] : null;
  });

  isAllPicksComplete = computed(() => {
    const q = this.selectionQueue();
    return q.length > 0 && this.currentPickerIndex() >= q.length;
  });

  laneSlots = computed(() =>
    this.laneChoiceSlots().filter((s) => s.type === "lane"),
  );

  sitOutSlots = computed(() =>
    this.laneChoiceSlots().filter((s) => s.type === "sitout"),
  );

  constructor(private deps: LaneChoiceControllerDeps) {
    this.undoManager = new UndoManager<LaneChoiceSnapshot>(
      {
        clonner: (state) => ({
          currentPickerIndex: state.currentPickerIndex,
          assignedPicks: state.assignedPicks.map((p) => ({ ...p })),
        }),
        equalizer: (a, b) =>
          a.currentPickerIndex === b.currentPickerIndex &&
          a.assignedPicks.length === b.assignedPicks.length &&
          a.assignedPicks.every(
            (p, i) =>
              p.slotId === b.assignedPicks[i]?.slotId &&
              p.participant === b.assignedPicks[i]?.participant,
          ),
        applier: (state) => {
          this.applySnapshot(state);
        },
      },
      () => this.getSnapshot(),
    );
  }

  private getSnapshot(): LaneChoiceSnapshot {
    return {
      currentPickerIndex: this.currentPickerIndex(),
      assignedPicks: this.assignedPicks.map((p) => ({
        participant: p.participant,
        slotId: p.slot.slotId,
        isAutoSelected: p.isAutoSelected,
      })),
    };
  }

  private applySnapshot(state: LaneChoiceSnapshot): void {
    const slots = this.laneChoiceSlots();
    for (const slot of slots) {
      slot.assignedParticipant = null;
    }

    const reconstructed: {
      participant: RaceParticipant;
      slot: LaneChoiceSlot;
      isAutoSelected?: boolean;
    }[] = [];

    for (const pick of state.assignedPicks) {
      const slot = slots.find((s) => s.slotId === pick.slotId);
      if (slot) {
        slot.assignedParticipant = pick.participant;
        reconstructed.push({
          participant: pick.participant,
          slot,
          isAutoSelected: pick.isAutoSelected,
        });
      }
    }

    this.assignedPicks = reconstructed;
    this.currentPickerIndex.set(state.currentPickerIndex);
    this.laneChoiceSlots.set([...slots]);
    this.updatePreviewHeats();
  }

  setViewMode(mode: "grid" | "laneChoice"): void {
    this.viewMode.set(mode);
    if (mode === "laneChoice") {
      this.initLaneChoiceState();
    }
  }

  initLaneChoiceState(): void {
    const localHeats = this.deps.getLocalHeats();
    const activeSet = ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet(
      localHeats,
      this.deps.isHeatStarted,
    );
    this.activeHeatSet.set(activeSet);

    if (!activeSet || activeSet.participants.length === 0) {
      this.selectionQueue.set([]);
      this.laneChoiceSlots.set([]);
      this.currentPickerIndex.set(0);
      this.previewHeats.set([]);
      this.assignedPicks = [];
      return;
    }

    const queue = ModifyHeatsLaneChoiceHelper.getSelectionOrder(
      activeSet.participants,
      activeSet.isStepUp,
      activeSet.step,
    );
    this.selectionQueue.set(queue);

    const race = this.deps.getRace();
    const track = this.deps.getTrack();
    if (!track) {
      return;
    }

    const slots = ModifyHeatsLaneChoiceHelper.generateSlots(
      track,
      queue.length,
      race?.heat_rotation_type || "RoundRobin",
      race?.custom_rotation_sequence,
      race?.heat_times_through || 1,
      race?.reverse_heats || false,
      activeSet.heatsInSet,
    );
    this.laneChoiceSlots.set(slots);
    this.assignedPicks = [];
    this.currentPickerIndex.set(0);
    this.updatePreviewHeats();
    this.undoManager.initialize({
      currentPickerIndex: 0,
      assignedPicks: [],
    });
    this.checkAutoSelect();
  }

  isCurrentPicker(p: RaceParticipant | null | undefined): boolean {
    if (!p) return false;
    const current = this.currentPicker();
    if (!current) return false;
    if (p === current) return true;
    const pKey = p.objectId || p.driver?.entity_id || p.team?.entity_id;
    const currentKey =
      current.objectId || current.driver?.entity_id || current.team?.entity_id;
    return Boolean(pKey && currentKey && pKey === currentKey);
  }

  handleSlotDrop(
    draggedParticipant: RaceParticipant | undefined,
    slot: LaneChoiceSlot,
  ): boolean {
    if (!draggedParticipant || !this.isCurrentPicker(draggedParticipant)) {
      return false;
    }
    if (slot.assignedParticipant || this.isAllPicksComplete()) {
      return false;
    }
    this.selectSlot(slot);
    return true;
  }

  selectSlot(slot: LaneChoiceSlot, isAutoSelected = false): void {
    const current = this.currentPicker();
    if (!current || slot.assignedParticipant) {
      return;
    }

    slot.assignedParticipant = current;
    this.assignedPicks.push({ participant: current, slot, isAutoSelected });
    this.currentPickerIndex.update((idx) => idx + 1);
    this.laneChoiceSlots.set([...this.laneChoiceSlots()]);

    this.updatePreviewHeats();
    if (!this.isAllPicksComplete()) {
      this.checkAutoSelect();
    }

    if (!isAutoSelected) {
      this.undoManager.captureState();
    }
  }

  private checkAutoSelect(): void {
    const current = this.currentPicker();
    if (!current || this.isAllPicksComplete()) {
      return;
    }

    const availableSlots = this.laneChoiceSlots().filter(
      (s) => !s.assignedParticipant,
    );
    const remainingPickers =
      this.selectionQueue().length - this.currentPickerIndex();

    if (availableSlots.length === 1 && remainingPickers === 1) {
      this.selectSlot(availableSlots[0], true);
    }
  }

  undoLastPick(): void {
    this.undoManager.undo();
  }

  undo(): void {
    this.undoManager.undo();
  }

  redo(): void {
    this.undoManager.redo();
  }

  get canUndo(): boolean {
    return this.undoManager.canUndo();
  }

  get canRedo(): boolean {
    return this.undoManager.canRedo();
  }

  resetPicks(): void {
    if (this.assignedPicks.length === 0) {
      return;
    }
    for (const s of this.laneChoiceSlots()) {
      s.assignedParticipant = null;
    }
    this.assignedPicks = [];
    this.currentPickerIndex.set(0);
    this.laneChoiceSlots.set([...this.laneChoiceSlots()]);
    this.updatePreviewHeats();
    this.undoManager.captureState();
  }

  applyPicks(
    localHeats: Heat[],
    isStepUpEnabled: boolean,
    stepUp?: number,
  ): boolean {
    if (!this.isAllPicksComplete()) return false;
    const activeSet = this.activeHeatSet();
    if (!activeSet) return false;

    this.updatePreviewHeats();
    const newHeats = this.previewHeats();
    if (!newHeats || newHeats.length === 0) return false;

    const isContiguous = activeSet.heatIndices.every(
      (idx, i) => i === 0 || idx === activeSet.heatIndices[i - 1] + 1,
    );

    if (isContiguous) {
      const firstIdx = activeSet.heatIndices[0];
      const count = activeSet.heatIndices.length;
      localHeats.splice(firstIdx, count, ...newHeats);
    } else {
      const matchCount = Math.min(
        activeSet.heatIndices.length,
        newHeats.length,
      );
      for (let i = 0; i < matchCount; i++) {
        localHeats[activeSet.heatIndices[i]] = newHeats[i];
      }
      if (activeSet.heatIndices.length > newHeats.length) {
        for (
          let i = activeSet.heatIndices.length - 1;
          i >= newHeats.length;
          i--
        ) {
          localHeats.splice(activeSet.heatIndices[i], 1);
        }
      } else if (newHeats.length > activeSet.heatIndices.length) {
        const lastIdx = activeSet.heatIndices[activeSet.heatIndices.length - 1];
        localHeats.splice(
          lastIdx + 1,
          0,
          ...newHeats.slice(activeSet.heatIndices.length),
        );
      }
    }

    localHeats.forEach((h, idx) => {
      h.heatNumber = idx + 1;
    });

    if (isStepUpEnabled) {
      assignStepNumbers(localHeats, stepUp);
    }
    return true;
  }

  updatePreviewHeats(): void {
    const activeSet = this.activeHeatSet();
    const race = this.deps.getRace();
    const track = this.deps.getTrack();
    if (!activeSet || !track) {
      return;
    }

    const generated = ModifyHeatsLaneChoiceHelper.generateHeatsFromPicks(
      activeSet.heatsInSet,
      this.laneChoiceSlots(),
      track,
      race?.heat_rotation_type || "RoundRobin",
      race?.custom_rotation_sequence,
      race?.heat_times_through || 1,
      race?.reverse_heats || false,
    );
    this.previewHeats.set(generated);
  }

  getSlotForParticipant(p: RaceParticipant): LaneChoiceSlot | undefined {
    const key = p.objectId || p.driver?.entity_id || p.team?.entity_id;
    return this.laneChoiceSlots().find((s) => {
      const occupant = s.assignedParticipant;
      if (!occupant) return false;
      const occupantKey =
        occupant.objectId ||
        occupant.driver?.entity_id ||
        occupant.team?.entity_id;
      return occupantKey === key;
    });
  }

  getLaneColor(laneIndex: number): string {
    const track = this.deps.getTrack();
    return track?.lanes?.[laneIndex]?.background_color || "#38bdf8";
  }

  getHeatSetLabel(getCustomGroupName: (grpIdx: number) => string): string {
    const set = this.activeHeatSet();
    if (!set) return "";
    const isGroupRace = Boolean(this.deps.getRace()?.group_options?.enabled);
    const hasGroup = isGroupRace || set.group > 0;
    const groupIdx = isGroupRace ? set.group : set.group - 1;
    const groupName = hasGroup
      ? getCustomGroupName(groupIdx) || `Group ${groupIdx + 1}`
      : "";

    if (set.isStepUp && hasGroup) {
      return `${groupName} - Step ${set.step}`;
    }
    if (set.isStepUp) {
      return `Step ${set.step} of ${set.totalSteps}`;
    }
    if (hasGroup) {
      return groupName;
    }
    return "Heat Set";
  }
}
