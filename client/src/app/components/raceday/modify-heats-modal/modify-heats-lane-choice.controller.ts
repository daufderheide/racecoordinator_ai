import { computed, signal } from "@angular/core";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Track } from "@app/models/track";
import { Heat } from "@app/race/heat";

import {
  ActiveHeatSetInfo,
  GroupHeatSetStatus,
  LaneChoiceSlot,
  ModifyHeatsLaneChoiceHelper,
} from "./modify-heats-lane-choice.helper";
import { assignStepNumbers } from "./modify-heats-modal.utils";

export interface SavedLaneChoicePick {
  slotId: string;
  participantKey: string;
}

export interface LaneChoiceControllerDeps {
  getLocalHeats: () => Heat[];
  getRace: () => Race | undefined;
  getTrack: () => Track | undefined;
  getCurrentHeatNumber?: () => number;
  isHeatStarted: (h: Heat) => boolean;
  getCustomGroupName?: (groupIdx: number) => string;
  getDefaultGroupLabel?: (groupIdx: number) => string;
  hasCompletedGroup?: (groupIdx: number) => boolean;
  getCompletedGroupPicks?: (
    groupIdx: number,
  ) => SavedLaneChoicePick[] | undefined;
  recordCompletedGroup?: (
    groupIdx: number,
    picks: SavedLaneChoicePick[],
  ) => void;
}

export interface LaneChoiceGroupTab {
  group: number;
  label: string;
  heatsCount: number;
  participantsCount: number;
  pickedCount: number;
  isStarted: boolean;
  isComplete: boolean;
  isApplied: boolean;
  needsPicks: boolean;
}

interface GroupDraftState {
  group: number;
  heatSet: ActiveHeatSetInfo;
  isStarted: boolean;
  isApplied: boolean;
  selectionQueue: RaceParticipant[];
  slots: LaneChoiceSlot[];
  assignedPicks: {
    participant: RaceParticipant;
    slot: LaneChoiceSlot;
    isAutoSelected?: boolean;
  }[];
  currentPickerIndex: number;
  previewHeats: Heat[];
}

export interface GroupPickSnapshot {
  currentPickerIndex: number;
  isApplied: boolean;
  assignedPicks: {
    participant: RaceParticipant;
    slotId: string;
    isAutoSelected?: boolean;
  }[];
}

export interface LaneChoiceSnapshot {
  activeGroup?: number | null;
  currentPickerIndex: number;
  assignedPicks: {
    participant: RaceParticipant;
    slotId: string;
    isAutoSelected?: boolean;
  }[];
  groupDrafts?: Record<number, GroupPickSnapshot>;
}

export class ModifyHeatsLaneChoiceController {
  viewMode = signal<"grid" | "laneChoice">("grid");
  activeHeatSet = signal<ActiveHeatSetInfo | null>(null);
  selectionQueue = signal<RaceParticipant[]>([]);
  laneChoiceSlots = signal<LaneChoiceSlot[]>([]);
  currentPickerIndex = signal<number>(0);
  previewHeats = signal<Heat[]>([]);
  isMultiGroupMode = signal<boolean>(false);
  activeGroupIndex = signal<number | null>(null);
  groupTabs = signal<LaneChoiceGroupTab[]>([]);
  assignedPicks: {
    participant: RaceParticipant;
    slot: LaneChoiceSlot;
    isAutoSelected?: boolean;
  }[] = [];
  private groupStates = new Map<number, GroupDraftState>();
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

  completedGroupCount = computed(
    () => this.groupTabs().filter((t) => t.isApplied).length,
  );

  hasRemainingUnstartedGroups = computed(() =>
    this.groupTabs().some((t) => !t.isStarted && !t.isApplied),
  );

  constructor(private deps: LaneChoiceControllerDeps) {
    this.undoManager = new UndoManager<LaneChoiceSnapshot>(
      {
        clonner: (state) => {
          const clonedDrafts: Record<number, GroupPickSnapshot> | undefined =
            state.groupDrafts ? {} : undefined;
          if (state.groupDrafts && clonedDrafts) {
            for (const key of Object.keys(state.groupDrafts)) {
              const g = Number(key);
              const d = state.groupDrafts[g];
              clonedDrafts[g] = {
                currentPickerIndex: d.currentPickerIndex,
                isApplied: d.isApplied,
                assignedPicks: d.assignedPicks.map((p) => ({ ...p })),
              };
            }
          }
          return {
            activeGroup: state.activeGroup,
            currentPickerIndex: state.currentPickerIndex,
            assignedPicks: state.assignedPicks.map((p) => ({ ...p })),
            groupDrafts: clonedDrafts,
          };
        },
        equalizer: (a, b) => this.areSnapshotsEqual(a, b),
        applier: (state) => {
          this.applySnapshot(state);
        },
      },
      () => this.getSnapshot(),
    );
  }

  private areSnapshotsEqual(
    a: LaneChoiceSnapshot,
    b: LaneChoiceSnapshot,
  ): boolean {
    if (a.groupDrafts && b.groupDrafts) {
      if (a.activeGroup !== b.activeGroup) return false;
      const keysA = Object.keys(a.groupDrafts);
      const keysB = Object.keys(b.groupDrafts);
      if (keysA.length !== keysB.length) return false;
      return keysA.every((k) => {
        const g = Number(k);
        const da = a.groupDrafts![g];
        const db = b.groupDrafts![g];
        return (
          !!db &&
          da.currentPickerIndex === db.currentPickerIndex &&
          da.isApplied === db.isApplied &&
          da.assignedPicks.length === db.assignedPicks.length &&
          da.assignedPicks.every(
            (p, i) =>
              p.slotId === db.assignedPicks[i]?.slotId &&
              p.participant === db.assignedPicks[i]?.participant,
          )
        );
      });
    }
    return (
      a.currentPickerIndex === b.currentPickerIndex &&
      a.assignedPicks.length === b.assignedPicks.length &&
      a.assignedPicks.every(
        (p, i) =>
          p.slotId === b.assignedPicks[i]?.slotId &&
          p.participant === b.assignedPicks[i]?.participant,
      )
    );
  }

  private getSnapshot(): LaneChoiceSnapshot {
    if (this.isMultiGroupMode()) {
      this.syncActiveDraftFromSignals();
      const groupDrafts: Record<number, GroupPickSnapshot> = {};
      for (const [grp, draft] of this.groupStates.entries()) {
        groupDrafts[grp] = {
          currentPickerIndex: draft.currentPickerIndex,
          isApplied: draft.isApplied,
          assignedPicks: draft.assignedPicks.map((p) => ({
            participant: p.participant,
            slotId: p.slot.slotId,
            isAutoSelected: p.isAutoSelected,
          })),
        };
      }
      return {
        activeGroup: this.activeGroupIndex(),
        currentPickerIndex: this.currentPickerIndex(),
        assignedPicks: this.assignedPicks.map((p) => ({
          participant: p.participant,
          slotId: p.slot.slotId,
          isAutoSelected: p.isAutoSelected,
        })),
        groupDrafts,
      };
    }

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
    if (this.isMultiGroupMode() && state.groupDrafts) {
      const currentActive = this.activeGroupIndex();
      let currentChanged = false;
      let firstChangedGroup: number | null = null;

      for (const [grp, draft] of this.groupStates.entries()) {
        const snap = state.groupDrafts[grp];
        if (!snap) continue;
        const hadChanges =
          draft.currentPickerIndex !== snap.currentPickerIndex ||
          draft.isApplied !== snap.isApplied ||
          draft.assignedPicks.length !== snap.assignedPicks.length ||
          draft.assignedPicks.some(
            (p, i) =>
              p.slot.slotId !== snap.assignedPicks[i]?.slotId ||
              p.participant !== snap.assignedPicks[i]?.participant,
          );
        if (hadChanges) {
          if (grp === currentActive) {
            currentChanged = true;
          } else if (firstChangedGroup === null) {
            firstChangedGroup = grp;
          }
        }
        this.applyPickSnapshotToSlots(draft, snap);
        draft.isApplied = snap.isApplied;
        draft.previewHeats = this.generatePreviewHeatsForSet(
          draft.heatSet,
          draft.slots,
        );
      }

      const targetGroup = currentChanged
        ? currentActive
        : firstChangedGroup !== null
          ? firstChangedGroup
          : state.activeGroup != null && this.groupStates.has(state.activeGroup)
            ? state.activeGroup
            : currentActive;
      if (targetGroup != null) {
        this.activateGroupDraft(targetGroup);
      }
      this.refreshGroupTabs();
      return;
    }

    const slots = this.laneChoiceSlots();
    const reconstructed = this.reconstructPicksIntoSlots(
      slots,
      state.assignedPicks,
    );
    this.assignedPicks = reconstructed;
    this.currentPickerIndex.set(state.currentPickerIndex);
    this.laneChoiceSlots.set([...slots]);
    this.updatePreviewHeats();
  }

  private applyPickSnapshotToSlots(
    draft: GroupDraftState,
    snap: GroupPickSnapshot,
  ): void {
    draft.assignedPicks = this.reconstructPicksIntoSlots(
      draft.slots,
      snap.assignedPicks,
    );
    draft.currentPickerIndex = snap.currentPickerIndex;
  }

  private reconstructPicksIntoSlots(
    slots: LaneChoiceSlot[],
    picks: {
      participant: RaceParticipant;
      slotId: string;
      isAutoSelected?: boolean;
    }[],
  ): {
    participant: RaceParticipant;
    slot: LaneChoiceSlot;
    isAutoSelected?: boolean;
  }[] {
    for (const slot of slots) {
      slot.assignedParticipant = null;
    }

    const reconstructed: {
      participant: RaceParticipant;
      slot: LaneChoiceSlot;
      isAutoSelected?: boolean;
    }[] = [];

    for (const pick of picks) {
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
    return reconstructed;
  }

  isLaneChoiceEligible(): boolean {
    return ModifyHeatsLaneChoiceHelper.isHeatEligibleForLaneChoice(
      this.deps.getLocalHeats(),
      this.deps.getRace(),
      this.deps.getCurrentHeatNumber?.() ?? 0,
      this.deps.isHeatStarted,
    );
  }

  enforceEligibility(): void {
    if (this.viewMode() === "laneChoice" && !this.isLaneChoiceEligible()) {
      this.setViewMode("grid");
    }
  }

  syncOnInitializeState(): void {
    if (this.viewMode() === "laneChoice") {
      if (this.isLaneChoiceEligible()) {
        this.initLaneChoiceState();
      } else {
        this.setViewMode("grid");
      }
    }
  }

  setViewMode(mode: "grid" | "laneChoice"): void {
    if (mode === "laneChoice" && !this.isLaneChoiceEligible()) {
      return;
    }
    this.viewMode.set(mode);
    if (mode === "laneChoice") {
      this.initLaneChoiceState();
    }
  }

  initLaneChoiceState(): void {
    const localHeats = this.deps.getLocalHeats();
    const race = this.deps.getRace();
    const track = this.deps.getTrack();

    const isStepUp =
      (race?.step_up || 0) > 0 ||
      race?.heat_rotation_type === "Custom" ||
      localHeats.some((h) => (h.step || 0) > 1 || !!h.isStepUpBoundary);
    const isGroupRace = Boolean(race?.group_options?.enabled);

    if (isGroupRace && !isStepUp) {
      const groupSets = ModifyHeatsLaneChoiceHelper.identifyAllGroupHeatSets(
        localHeats,
        this.deps.isHeatStarted,
      );
      if (groupSets.length > 1) {
        this.initMultiGroupState(groupSets, race, track);
        return;
      }
    }

    this.isMultiGroupMode.set(false);
    this.groupStates.clear();
    this.activeGroupIndex.set(null);
    this.groupTabs.set([]);

    const activeSet = ModifyHeatsLaneChoiceHelper.identifyActiveHeatSet(
      localHeats,
      this.deps.isHeatStarted,
    );
    this.activeHeatSet.set(activeSet);

    if (!activeSet || activeSet.participants.length === 0) {
      this.clearWorkingState();
      return;
    }

    const queue = ModifyHeatsLaneChoiceHelper.getSelectionOrder(
      activeSet.participants,
      activeSet.isStepUp,
      activeSet.step,
    );
    this.selectionQueue.set(queue);

    if (!track) {
      return;
    }

    const slots = ModifyHeatsLaneChoiceHelper.generateSlotsForSet(
      track,
      queue.length,
      race,
      activeSet,
      localHeats,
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

  private initMultiGroupState(
    groupSets: GroupHeatSetStatus[],
    race: Race | undefined,
    track: Track | undefined,
  ): void {
    const hasUnstarted = groupSets.some((g) => !g.isStarted);
    if (!hasUnstarted) {
      this.isMultiGroupMode.set(false);
      this.groupStates.clear();
      this.activeGroupIndex.set(null);
      this.groupTabs.set([]);
      this.activeHeatSet.set(null);
      this.clearWorkingState();
      return;
    }

    this.isMultiGroupMode.set(true);
    this.groupStates.clear();

    if (!track) {
      return;
    }

    for (const gs of groupSets) {
      const queue = ModifyHeatsLaneChoiceHelper.getSelectionOrder(
        gs.heatSet.participants,
        false,
        1,
      );
      const slots = ModifyHeatsLaneChoiceHelper.generateSlotsForSet(
        track,
        queue.length,
        race,
        gs.heatSet,
        this.deps.getLocalHeats(),
      );

      const isCompletedInService = Boolean(
        this.deps.hasCompletedGroup?.(gs.group),
      );
      const isApplied = gs.isStarted || isCompletedInService;

      const assignedPicks: {
        participant: RaceParticipant;
        slot: LaneChoiceSlot;
        isAutoSelected?: boolean;
      }[] = [];
      let currentPickerIndex = 0;

      if (isApplied && !gs.isStarted) {
        const savedPicks = this.deps.getCompletedGroupPicks?.(gs.group);
        if (savedPicks && savedPicks.length > 0) {
          for (const pick of savedPicks) {
            const slot = slots.find((s) => s.slotId === pick.slotId);
            const participant = queue.find(
              (p) => this.getParticipantKey(p) === pick.participantKey,
            );
            if (slot && participant) {
              slot.assignedParticipant = participant;
              assignedPicks.push({ participant, slot });
            }
          }
          if (assignedPicks.length === queue.length) {
            currentPickerIndex = queue.length;
          } else {
            for (const s of slots) {
              s.assignedParticipant = null;
            }
            assignedPicks.length = 0;
          }
        }
      }

      const previewHeats =
        isApplied && assignedPicks.length === 0
          ? gs.heatSet.heatsInSet
          : this.generatePreviewHeatsForSet(gs.heatSet, slots);

      this.groupStates.set(gs.group, {
        group: gs.group,
        heatSet: gs.heatSet,
        isStarted: gs.isStarted,
        isApplied,
        selectionQueue: queue,
        slots,
        assignedPicks,
        currentPickerIndex,
        previewHeats,
      });
    }

    const firstPending =
      groupSets.find((gs) => {
        const draft = this.groupStates.get(gs.group);
        return draft && !draft.isStarted && !draft.isApplied;
      }) || groupSets.find((gs) => !gs.isStarted);

    if (firstPending) {
      this.activateGroupDraft(firstPending.group);
    }

    this.refreshGroupTabs();
    this.undoManager.initialize(this.getSnapshot());

    if (!this.isAllPicksComplete()) {
      this.checkAutoSelect();
    }
  }

  private clearWorkingState(): void {
    this.selectionQueue.set([]);
    this.laneChoiceSlots.set([]);
    this.currentPickerIndex.set(0);
    this.previewHeats.set([]);
    this.assignedPicks = [];
  }

  selectGroup(groupIdx: number): void {
    if (!this.isMultiGroupMode()) return;
    if (this.activeGroupIndex() === groupIdx) return;

    const target = this.groupStates.get(groupIdx);
    if (!target || target.isStarted) return;

    this.syncActiveDraftFromSignals();
    this.activateGroupDraft(groupIdx);
    if (!this.isAllPicksComplete()) {
      this.checkAutoSelect();
    }
    this.refreshGroupTabs();
  }

  selectNextIncompleteGroup(): boolean {
    if (!this.isMultiGroupMode()) return false;
    this.syncActiveDraftFromSignals();
    for (const draft of this.groupStates.values()) {
      if (!draft.isStarted && !draft.isApplied) {
        this.activateGroupDraft(draft.group);
        if (!this.isAllPicksComplete()) {
          this.checkAutoSelect();
        }
        this.refreshGroupTabs();
        return true;
      }
    }
    return false;
  }

  private activateGroupDraft(groupIdx: number): void {
    const draft = this.groupStates.get(groupIdx);
    if (!draft) return;
    this.activeGroupIndex.set(groupIdx);
    this.activeHeatSet.set(draft.heatSet);
    this.selectionQueue.set(draft.selectionQueue);
    this.laneChoiceSlots.set([...draft.slots]);
    this.assignedPicks = [...draft.assignedPicks];
    this.currentPickerIndex.set(draft.currentPickerIndex);
    this.previewHeats.set(draft.previewHeats);
  }

  private syncActiveDraftFromSignals(): void {
    const activeGroup = this.activeGroupIndex();
    if (activeGroup === null) return;
    const draft = this.groupStates.get(activeGroup);
    if (!draft) return;
    draft.slots = this.laneChoiceSlots();
    draft.assignedPicks = [...this.assignedPicks];
    draft.currentPickerIndex = this.currentPickerIndex();
    draft.previewHeats = this.previewHeats();
  }

  private refreshGroupTabs(): void {
    if (!this.isMultiGroupMode()) {
      this.groupTabs.set([]);
      return;
    }
    this.syncActiveDraftFromSignals();
    const tabs: LaneChoiceGroupTab[] = [];
    for (const draft of this.groupStates.values()) {
      const participantsCount = draft.selectionQueue.length;
      const pickedCount = draft.assignedPicks.length;
      const isComplete =
        participantsCount > 0 && draft.currentPickerIndex >= participantsCount;
      tabs.push({
        group: draft.group,
        label: this.resolveGroupLabel(draft.group),
        heatsCount: draft.heatSet.heatsInSet.length,
        participantsCount,
        pickedCount,
        isStarted: draft.isStarted,
        isComplete,
        isApplied: draft.isApplied,
        needsPicks: !draft.isStarted && !draft.isApplied,
      });
    }
    this.groupTabs.set(tabs);
  }

  private resolveGroupLabel(groupIdx: number): string {
    const custom = this.deps.getCustomGroupName?.(groupIdx);
    if (custom) return custom;
    const defaultLabel = this.deps.getDefaultGroupLabel?.(groupIdx);
    return defaultLabel || `Group ${groupIdx + 1}`;
  }

  private getParticipantKey(p: RaceParticipant): string {
    return p.objectId || p.driver?.entity_id || p.team?.entity_id || "";
  }

  isCurrentPicker(p: RaceParticipant | null | undefined): boolean {
    if (!p) return false;
    const current = this.currentPicker();
    if (!current) return false;
    if (p === current) return true;
    const pKey = this.getParticipantKey(p);
    const currentKey = this.getParticipantKey(current);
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

    if (this.isMultiGroupMode()) {
      const activeGroup = this.activeGroupIndex();
      const draft =
        activeGroup !== null ? this.groupStates.get(activeGroup) : undefined;
      if (draft) {
        draft.isApplied = false;
      }
    }

    this.updatePreviewHeats();
    this.refreshGroupTabs();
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
    const activeGroup = this.activeGroupIndex();
    const draft =
      this.isMultiGroupMode() && activeGroup !== null
        ? this.groupStates.get(activeGroup)
        : undefined;

    if (this.assignedPicks.length === 0 && !draft?.isApplied) {
      return;
    }
    for (const s of this.laneChoiceSlots()) {
      s.assignedParticipant = null;
    }
    this.assignedPicks = [];
    this.currentPickerIndex.set(0);
    this.laneChoiceSlots.set([...this.laneChoiceSlots()]);
    if (draft) {
      draft.isApplied = false;
    }
    this.updatePreviewHeats();
    this.refreshGroupTabs();
    this.undoManager.captureState();
  }

  applyCompleteGroups(
    localHeats: Heat[],
    isStepUpEnabled: boolean,
    stepUp?: number,
  ): boolean {
    if (!this.isMultiGroupMode()) {
      return this.applyPicks(localHeats, isStepUpEnabled, stepUp);
    }

    if (!this.isAllPicksComplete()) {
      return false;
    }

    this.syncActiveDraftFromSignals();
    let anyApplied = false;
    let activeAlreadyApplied = false;
    const activeGroup = this.activeGroupIndex();

    for (const draft of this.groupStates.values()) {
      if (draft.isStarted) continue;
      const isComplete =
        draft.selectionQueue.length > 0 &&
        draft.currentPickerIndex >= draft.selectionQueue.length;
      if (!isComplete) continue;

      if (!draft.isApplied) {
        const applied = this.applyDraftToHeats(localHeats, draft);
        if (applied) {
          draft.isApplied = true;
          this.deps.recordCompletedGroup?.(
            draft.group,
            draft.assignedPicks.map((p) => ({
              slotId: p.slot.slotId,
              participantKey: this.getParticipantKey(p.participant),
            })),
          );
          anyApplied = true;
        }
      } else if (draft.group === activeGroup) {
        activeAlreadyApplied = true;
      }
    }

    if (!anyApplied && !activeAlreadyApplied) {
      return false;
    }

    if (anyApplied) {
      localHeats.forEach((h, idx) => {
        h.heatNumber = idx + 1;
      });
      this.resyncGroupHeatIndices(localHeats);
    }

    this.refreshGroupTabs();
    return true;
  }

  private resyncGroupHeatIndices(localHeats: Heat[]): void {
    for (const draft of this.groupStates.values()) {
      const heatIndices: number[] = [];
      const heatsInSet: Heat[] = [];
      for (let i = 0; i < localHeats.length; i++) {
        if ((localHeats[i].group || 0) === draft.group) {
          heatIndices.push(i);
          heatsInSet.push(localHeats[i]);
        }
      }
      draft.heatSet = {
        ...draft.heatSet,
        heatIndices,
        heatsInSet,
      };
    }
    const activeGroup = this.activeGroupIndex();
    if (activeGroup !== null) {
      const activeDraft = this.groupStates.get(activeGroup);
      if (activeDraft) {
        this.activeHeatSet.set(activeDraft.heatSet);
      }
    }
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

    this.spliceHeatsIntoSet(localHeats, activeSet, newHeats);

    localHeats.forEach((h, idx) => {
      h.heatNumber = idx + 1;
    });

    if (isStepUpEnabled) {
      assignStepNumbers(localHeats, stepUp);
    }

    if (this.isMultiGroupMode()) {
      const activeGroup = this.activeGroupIndex();
      const draft =
        activeGroup !== null ? this.groupStates.get(activeGroup) : undefined;
      if (draft) {
        draft.isApplied = true;
        this.deps.recordCompletedGroup?.(
          draft.group,
          draft.assignedPicks.map((p) => ({
            slotId: p.slot.slotId,
            participantKey: this.getParticipantKey(p.participant),
          })),
        );
      }
      this.resyncGroupHeatIndices(localHeats);
      this.refreshGroupTabs();
    }
    return true;
  }

  private applyDraftToHeats(
    localHeats: Heat[],
    draft: GroupDraftState,
  ): boolean {
    const generated = this.generatePreviewHeatsForSet(
      draft.heatSet,
      draft.slots,
    );
    if (!generated || generated.length === 0) {
      return false;
    }
    draft.previewHeats = generated;
    this.spliceHeatsIntoSet(localHeats, draft.heatSet, generated);
    return true;
  }

  private spliceHeatsIntoSet(
    localHeats: Heat[],
    activeSet: ActiveHeatSetInfo,
    newHeats: Heat[],
  ): void {
    const isContiguous = activeSet.heatIndices.every(
      (idx, i) => i === 0 || idx === activeSet.heatIndices[i - 1] + 1,
    );

    if (isContiguous) {
      const firstIdx = activeSet.heatIndices[0];
      const count = activeSet.heatIndices.length;
      localHeats.splice(firstIdx, count, ...newHeats);
      return;
    }

    const matchCount = Math.min(activeSet.heatIndices.length, newHeats.length);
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

  updatePreviewHeats(): void {
    const activeSet = this.activeHeatSet();
    if (!activeSet) {
      return;
    }
    const generated = this.generatePreviewHeatsForSet(
      activeSet,
      this.laneChoiceSlots(),
    );
    this.previewHeats.set(generated);
  }

  private generatePreviewHeatsForSet(
    activeSet: ActiveHeatSetInfo,
    slots: LaneChoiceSlot[],
  ): Heat[] {
    const race = this.deps.getRace();
    const track = this.deps.getTrack();
    if (!track) {
      return [];
    }

    return ModifyHeatsLaneChoiceHelper.generateHeatsFromPicksForSet(
      activeSet,
      slots,
      track,
      race,
      this.deps.getLocalHeats(),
    );
  }

  getSlotForParticipant(p: RaceParticipant): LaneChoiceSlot | undefined {
    const key = this.getParticipantKey(p);
    return this.laneChoiceSlots().find((s) => {
      const occupant = s.assignedParticipant;
      if (!occupant) return false;
      return this.getParticipantKey(occupant) === key;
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
