import {
  createNewDriverTemplate,
  generateUniqueDriverName,
} from "@app/components/driver-editor/driver-editor.helper";
import { buildNewDriverTemplate } from "@app/components/driver-editor/driver-editor-actions.helper";
import {
  DiffFieldDescriptor,
  DiffReviewController,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  buildRegistryUiTargets,
  resolvePageAssistantHelpSteps,
  StandardDiffReviewCoordinator,
  writeNestedPath,
} from "@app/components/shared/editor-diff-review/diff-review-assistant.utils";
import { Driver } from "@app/models/driver";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  ProposedChange,
} from "@app/services/assistant.service";

export const DRIVER_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Driver Name" },
  { path: "nickname", type: "string", label: "Driver Nickname" },
  {
    path: "lapAudio.type",
    type: "string",
    label: "Lap Audio Mode",
    enumValues: ["preset", "tts"],
  },
  { path: "lapAudio.text", type: "string", label: "Lap TTS Text" },
  {
    path: "bestLapAudio.type",
    type: "string",
    label: "Personal Best Lap Audio Mode",
    enumValues: ["preset", "tts"],
  },
  {
    path: "bestLapAudio.text",
    type: "string",
    label: "Personal Best Lap TTS Text",
  },
  {
    path: "penaltyAudio.type",
    type: "string",
    label: "False Start Audio Mode",
    enumValues: ["preset", "tts"],
  },
  {
    path: "penaltyAudio.text",
    type: "string",
    label: "False Start TTS Text",
  },
  {
    path: "driftLapAudio.type",
    type: "string",
    label: "Drift Lap Audio Mode",
    enumValues: ["preset", "tts"],
  },
  {
    path: "driftLapAudio.text",
    type: "string",
    label: "Drift Lap TTS Text",
  },
];

export const DRIVER_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Driver Name", sectionId: "driver-profile-panel" },
  nickname: { label: "Nickname", sectionId: "driver-profile-panel" },
  "lapAudio.type": {
    label: "Lap Audio Mode",
    sectionId: "driver-audio-section",
  },
  "lapAudio.text": {
    label: "Lap TTS Text",
    sectionId: "driver-audio-section",
  },
  "bestLapAudio.type": {
    label: "Best Lap Audio Mode",
    sectionId: "driver-audio-section",
  },
  "bestLapAudio.text": {
    label: "Best Lap TTS Text",
    sectionId: "driver-audio-section",
  },
  "penaltyAudio.type": {
    label: "False Start Audio Mode",
    sectionId: "driver-audio-section",
  },
  "penaltyAudio.text": {
    label: "False Start TTS Text",
    sectionId: "driver-audio-section",
  },
  "driftLapAudio.type": {
    label: "Drift Lap Audio Mode",
    sectionId: "driver-audio-section",
  },
  "driftLapAudio.text": {
    label: "Drift Lap TTS Text",
    sectionId: "driver-audio-section",
  },
};

function withUniqueDriverFields(
  host: any,
  changes: ProposedChange[],
  createNew?: boolean,
): ProposedChange[] {
  const allDrivers: any[] = host.allDrivers || [];
  const competing = createNew
    ? allDrivers
    : allDrivers.filter((d) => d.entity_id !== host.editingDriver?.entity_id);
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) =>
    generateUniqueDriverName(competing, name, false),
  );
}

/** Creates the Assistant coordinator and EditorContext for DriverEditorComponent. */
export function createDriverAssistantHelper(host: any): {
  coordinator: StandardDiffReviewCoordinator<Driver>;
  context: AssistantEditorContext;
} {
  const coordinator = new StandardDiffReviewCoordinator<Driver>({
    page: "driver-editor",
    controller: host.diffReview,
    descriptors: DRIVER_DIFF_DESCRIPTORS,
    getEditingEntity: () => host.editingDriver,
    setEditingEntity: (d) => {
      host.editingDriver = d;
    },
    createInMemoryTemplate: () => {
      const defaults = buildNewDriverTemplate(
        host.allDrivers || [],
        "New Driver",
        "New Driver Nickname",
      );
      const created = createNewDriverTemplate();
      created.entity_id = "new";
      created.name = defaults.name || "New Driver";
      created.nickname = defaults.nickname || "New Driver Nickname";
      return created;
    },
    resolveUniqueChanges: (changes, createNew) =>
      withUniqueDriverFields(host, changes, createNew),
    captureSnapshot: () => ({
      editingDriver: host.editingDriver,
      originalDriver: host.originalDriver,
      selectedDriver: host.selectedDriver,
      selectedDriverId: host.selectedDriverId,
      isEditMode: host.isEditMode,
      defaultDriverName: host.defaultDriverName,
      defaultDriverNickname: host.defaultDriverNickname,
    }),
    restoreSnapshot: (snap) => {
      host.editingDriver = snap.editingDriver;
      host.originalDriver = snap.originalDriver;
      host.selectedDriver = snap.selectedDriver;
      host.selectedDriverId = snap.selectedDriverId;
      host.isEditMode = snap.isEditMode;
      host.defaultDriverName = snap.defaultDriverName;
      host.defaultDriverNickname = snap.defaultDriverNickname;
      host.undoManager?.resetTracking?.(snap.editingDriver);
    },
    expandReviewSections: () => {
      if (host.sectionsExpanded) {
        host.sectionsExpanded.audio = true;
      }
    },
    ensureEditMode: () => {
      host.isEditMode = true;
    },
    applyAcceptedChanges: (entity, accepted) => {
      for (const item of accepted) {
        writeNestedPath(entity, item.path, item.proposedValue);
      }
      if (
        host.isNameNicknameLinked &&
        entity.name &&
        !accepted.some((a) => a.path === "nickname")
      ) {
        entity.nickname = entity.name;
      }
    },
    commitCreatedEntity: () => {
      host.isEditMode = true;
      host.selectedDriverId = "new";
      host.updateDriver?.(false, true);
    },
    onChangesApplied: () => {
      host.captureState?.();
    },
    assistantService: host.assistantService,
    cdr: host.cdr,
  });

  const context: AssistantEditorContext = {
    page: "driver-editor",
    getEditorState: () => host.editingDriver || null,
    allowedFields: DRIVER_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () =>
      buildRegistryUiTargets("driver-editor", host.translationService),
    resolveHelpSteps: (ids, msg) =>
      resolvePageAssistantHelpSteps(
        "driver-editor",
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
