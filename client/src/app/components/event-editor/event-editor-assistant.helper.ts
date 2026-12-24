import {
  DiffFieldDescriptor,
  DiffReviewController,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  buildRegistryUiTargets,
  resolvePageAssistantHelpSteps,
  StandardDiffReviewCoordinator,
} from "@app/components/shared/editor-diff-review/diff-review-assistant.utils";
import { Event } from "@app/models/event";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  ProposedChange,
} from "@app/services/assistant.service";

export const EVENT_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Event Name" },
  { path: "description", type: "string", label: "Description" },
  {
    path: "auto_advance_time",
    type: "number",
    label: "Auto-Advance Time (s)",
    min: 0,
  },
];

export const EVENT_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Event Name", sectionId: "event-config-panel" },
  description: { label: "Description", sectionId: "event-config-panel" },
  auto_advance_time: {
    label: "Auto-Advance Time (s)",
    sectionId: "event-config-panel",
  },
};

function withUniqueEventName(
  host: any,
  changes: ProposedChange[],
  createNew?: boolean,
): ProposedChange[] {
  const existing: Event[] = host.existingEvents || [];
  const competing = createNew
    ? existing
    : existing.filter((e) => e.entity_id !== host.editingEvent?.entity_id);
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) => {
    const pattern = /(_\d+)$/;
    const base = (name || "").replace(pattern, "");
    let counter = 0;
    while (true) {
      const candidate = counter === 0 ? name : `${base}_${counter}`;
      const exists = competing.some(
        (e) =>
          (e.name || "").trim().toLowerCase() ===
          candidate.trim().toLowerCase(),
      );
      if (!exists && candidate.trim() !== "") return candidate;
      counter++;
    }
  });
}

/** Creates the Assistant coordinator and EditorContext for EventEditorComponent. */
export function createEventAssistantHelper(host: any): {
  coordinator: StandardDiffReviewCoordinator<Event>;
  context: AssistantEditorContext;
} {
  const coordinator = new StandardDiffReviewCoordinator<Event>({
    page: "event-editor",
    controller: host.diffReview,
    descriptors: EVENT_DIFF_DESCRIPTORS,
    getEditingEntity: () => host.editingEvent,
    setEditingEntity: (e) => {
      host.editingEvent = e;
    },
    createInMemoryTemplate: () => {
      const uniqueName = host.generateUniqueName
        ? host.generateUniqueName("New Event", false)
        : "New Event";
      return {
        entity_id: "",
        name: uniqueName,
        description: "",
        auto_advance_time: 0,
        races: [],
      };
    },
    resolveUniqueChanges: (changes, createNew) =>
      withUniqueEventName(host, changes, createNew),
    captureSnapshot: () => ({
      editingEvent: host.editingEvent,
      originalEvent: host.originalEvent,
      selectedEventId: host.selectedEventId,
      isEditMode: host.isEditMode,
      defaultEventName: host.defaultEventName,
    }),
    restoreSnapshot: (snap) => {
      host.editingEvent = snap.editingEvent;
      host.originalEvent = snap.originalEvent;
      host.selectedEventId = snap.selectedEventId;
      host.isEditMode = snap.isEditMode;
      host.defaultEventName = snap.defaultEventName;
      host.undoManager?.resetTracking?.(snap.editingEvent);
    },
    ensureEditMode: () => {
      host.isEditMode = true;
    },
    commitCreatedEntity: () => {
      host.isEditMode = true;
      host.performSaveEvent?.()?.then((saved: Event) => {
        if (saved?.entity_id) {
          host.selectedEventId = saved.entity_id;
        }
      });
    },
    onChangesApplied: () => {
      host.undoManager?.captureState?.();
    },
    assistantService: host.assistantService,
    cdr: host.cdr,
  });

  const context: AssistantEditorContext = {
    page: "event-editor",
    getEditorState: () => host.editingEvent || null,
    allowedFields: EVENT_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () =>
      buildRegistryUiTargets("event-editor", host.translationService),
    resolveHelpSteps: (ids, msg) =>
      resolvePageAssistantHelpSteps(
        "event-editor",
        ids,
        () => host.getHelpSteps(),
        msg,
        host.translationService,
      ),
    filterProposedChanges: (changes, options) =>
      coordinator.filterProposedChanges(changes, options),
    startReview: (changes, options) =>
      coordinator.beginReview(changes, options),
  };

  return { coordinator, context };
}
