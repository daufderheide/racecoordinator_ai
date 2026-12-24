import {
  DiffFieldDescriptor,
  DiffReviewController,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  buildRegistryUiTargets,
  resolvePageAssistantHelpSteps,
  StandardDiffReviewCoordinator,
} from "@app/components/shared/editor-diff-review/diff-review-assistant.utils";
import { generateUniqueTeamName } from "@app/components/team-editor/team-editor.helper";
import { Team } from "@app/models/team";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  ProposedChange,
} from "@app/services/assistant.service";

export const TEAM_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Team Name" },
];

export const TEAM_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Team Name", sectionId: "team-profile-panel" },
};

function withUniqueTeamName(
  host: any,
  changes: ProposedChange[],
  createNew?: boolean,
): ProposedChange[] {
  const allTeams: any[] = host.allTeams || [];
  const competing = createNew
    ? allTeams
    : allTeams.filter((t) => t.entity_id !== host.editingTeam?.entity_id);
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) =>
    generateUniqueTeamName(name, competing, false),
  );
}

/** Creates the Assistant coordinator and EditorContext for TeamEditorComponent. */
export function createTeamAssistantHelper(host: any): {
  coordinator: StandardDiffReviewCoordinator<Team>;
  context: AssistantEditorContext;
} {
  const coordinator = new StandardDiffReviewCoordinator<Team>({
    page: "team-editor",
    controller: host.diffReview,
    descriptors: TEAM_DIFF_DESCRIPTORS,
    getEditingEntity: () => host.editingTeam,
    setEditingEntity: (t) => {
      host.editingTeam = t;
    },
    createInMemoryTemplate: () => {
      const unique = generateUniqueTeamName(
        "New Team",
        host.allTeams || [],
        false,
      );
      return new Team("new", unique, undefined, [], []);
    },
    resolveUniqueChanges: (changes, createNew) =>
      withUniqueTeamName(host, changes, createNew),
    captureSnapshot: () => ({
      editingTeam: host.editingTeam,
      originalTeam: host.originalTeam,
      selectedTeam: host.selectedTeam,
      selectedTeamId: host.selectedTeamId,
      isEditMode: host.isEditMode,
      defaultTeamName: host.defaultTeamName,
    }),
    restoreSnapshot: (snap) => {
      host.editingTeam = snap.editingTeam;
      host.originalTeam = snap.originalTeam;
      host.selectedTeam = snap.selectedTeam;
      host.selectedTeamId = snap.selectedTeamId;
      host.isEditMode = snap.isEditMode;
      host.defaultTeamName = snap.defaultTeamName;
      host.undoManager?.resetTracking?.(snap.editingTeam);
    },
    ensureEditMode: () => {
      host.isEditMode = true;
    },
    commitCreatedEntity: () => {
      host.isEditMode = true;
      host.selectedTeamId = "new";
      host.updateTeam?.(false, true);
    },
    onChangesApplied: () => {
      host.captureState?.();
    },
    assistantService: host.assistantService,
    cdr: host.cdr,
  });

  const context: AssistantEditorContext = {
    page: "team-editor",
    getEditorState: () => host.editingTeam || null,
    allowedFields: TEAM_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () =>
      buildRegistryUiTargets("team-editor", host.translationService),
    resolveHelpSteps: (ids, msg) =>
      resolvePageAssistantHelpSteps(
        "team-editor",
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
