import {
  DiffFieldDescriptor,
  DiffReviewController,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  buildRegistryUiTargets,
  resolvePageAssistantHelpSteps,
  StandardDiffReviewCoordinator,
} from "@app/components/shared/editor-diff-review/diff-review-assistant.utils";
import { Season } from "@app/models/season";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  ProposedChange,
} from "@app/services/assistant.service";

export const SEASON_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Season Name" },
  {
    path: "drops",
    type: "number",
    label: "Dropped Races",
    min: 0,
    max: 50,
  },
];

export const SEASON_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Season Name", sectionId: "season-config-panel" },
  drops: { label: "Dropped Races", sectionId: "season-config-panel" },
};

function withUniqueSeasonName(
  host: any,
  changes: ProposedChange[],
  createNew?: boolean,
): ProposedChange[] {
  const existing: Season[] = host.existingSeasons || [];
  const competing = createNew
    ? existing
    : existing.filter((s) => s.entity_id !== host.editingSeason?.entity_id);
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) => {
    const pattern = /(_\d+)$/;
    const base = (name || "").replace(pattern, "").trim();
    let counter = 0;
    while (true) {
      const candidate = counter === 0 ? name : `${base}_${counter}`;
      const exists = competing.some(
        (s) =>
          (s.name || "").trim().toLowerCase() ===
          candidate.trim().toLowerCase(),
      );
      if (!exists && candidate.trim() !== "") return candidate;
      counter++;
    }
  });
}

/** Creates the Assistant coordinator and EditorContext for SeasonEditorComponent. */
export function createSeasonAssistantHelper(host: any): {
  coordinator: StandardDiffReviewCoordinator<Season>;
  context: AssistantEditorContext;
} {
  const coordinator = new StandardDiffReviewCoordinator<Season>({
    page: "season-editor",
    controller: host.diffReview,
    descriptors: SEASON_DIFF_DESCRIPTORS,
    getEditingEntity: () => host.editingSeason,
    setEditingEntity: (s) => {
      host.editingSeason = s;
    },
    createInMemoryTemplate: () => {
      const uniqueName = host.generateUniqueName
        ? host.generateUniqueName("New Season", false)
        : "New Season";
      return {
        entity_id: "",
        name: uniqueName,
        drops: 0,
        races: [],
      };
    },
    resolveUniqueChanges: (changes, createNew) =>
      withUniqueSeasonName(host, changes, createNew),
    captureSnapshot: () => ({
      editingSeason: host.editingSeason,
      originalSeason: host.originalSeason,
      selectedSeasonId: host.selectedSeasonId,
      isEditMode: host.isEditMode,
      defaultSeasonName: host.defaultSeasonName,
    }),
    restoreSnapshot: (snap) => {
      host.editingSeason = snap.editingSeason;
      host.originalSeason = snap.originalSeason;
      host.selectedSeasonId = snap.selectedSeasonId;
      host.isEditMode = snap.isEditMode;
      host.defaultSeasonName = snap.defaultSeasonName;
      host.undoManager?.resetTracking?.(snap.editingSeason);
    },
    ensureEditMode: () => {
      host.isEditMode = true;
    },
    commitCreatedEntity: () => {
      host.isEditMode = true;
      host.performSaveSeason?.()?.then((saved: Season) => {
        if (saved?.entity_id) {
          host.selectedSeasonId = saved.entity_id;
        }
      });
    },
    onChangesApplied: () => {
      host.captureState?.();
    },
    assistantService: host.assistantService,
    cdr: host.cdr,
  });

  const context: AssistantEditorContext = {
    page: "season-editor",
    getEditorState: () => host.editingSeason || null,
    allowedFields: SEASON_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () =>
      buildRegistryUiTargets("season-editor", host.translationService),
    resolveHelpSteps: (ids, msg) =>
      resolvePageAssistantHelpSteps(
        "season-editor",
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
