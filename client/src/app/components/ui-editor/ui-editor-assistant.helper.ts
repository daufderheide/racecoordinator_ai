import { DiffFieldDescriptor } from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  buildRegistryUiTargets,
  resolvePageAssistantHelpSteps,
  StandardDiffReviewCoordinator,
} from "@app/components/shared/editor-diff-review/diff-review-assistant.utils";
import { Settings } from "@app/models/settings";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
} from "@app/services/assistant.service";

export const UI_EDITOR_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  {
    path: "pageTransition",
    type: "string",
    label: "Page Transition",
    enumValues: ["none", "random", "slide", "zoom", "blur", "fade"],
  },
  {
    path: "masterVolume",
    type: "number",
    label: "Master Volume (%)",
    min: 0,
    max: 100,
  },
  {
    path: "urgentQueueTtl",
    type: "number",
    label: "Urgent Queue Lifetime (ms)",
    min: 3000,
    max: 10000,
  },
  {
    path: "calloutSpacing",
    type: "number",
    label: "Callout Spacing (ms)",
    min: 0,
    max: 1500,
  },
  { path: "ttsVoice", type: "string", label: "TTS Voice" },
  {
    path: "ttsRate",
    type: "number",
    label: "TTS Speech Rate",
    min: 0.1,
    max: 2.0,
  },
  {
    path: "ttsPitch",
    type: "number",
    label: "TTS Voice Pitch",
    min: 0,
    max: 2.0,
  },
  {
    path: "ttsVolume",
    type: "number",
    label: "TTS Speech Volume (%)",
    min: 0,
    max: 100,
  },
];

export const UI_EDITOR_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  pageTransition: {
    label: "Page Transition",
    sectionId: "help-custom-uis",
  },
  masterVolume: {
    label: "Master Volume (%)",
    sectionId: "audio-settings-section",
  },
  urgentQueueTtl: {
    label: "Urgent Queue Lifetime (ms)",
    sectionId: "audio-settings-section",
  },
  calloutSpacing: {
    label: "Callout Spacing (ms)",
    sectionId: "audio-settings-section",
  },
  ttsVoice: { label: "TTS Voice", sectionId: "audio-settings-section" },
  ttsRate: { label: "TTS Speech Rate", sectionId: "audio-settings-section" },
  ttsPitch: { label: "TTS Voice Pitch", sectionId: "audio-settings-section" },
  ttsVolume: {
    label: "TTS Speech Volume (%)",
    sectionId: "audio-settings-section",
  },
};

/** The card (its key in sectionsExpanded) that holds each field. */
const CARD_OF_FIELD: Record<string, string> = {
  pageTransition: "transition",
  masterVolume: "audioSettings",
  urgentQueueTtl: "audioSettings",
  calloutSpacing: "audioSettings",
  ttsVoice: "voice",
  ttsRate: "voice",
  ttsPitch: "voice",
  ttsVolume: "voice",
};

/** Creates the Assistant coordinator and EditorContext for UIEditorComponent. */
export function createUiEditorAssistantHelper(host: any): {
  coordinator: StandardDiffReviewCoordinator<Settings>;
  context: AssistantEditorContext;
} {
  const coordinator = new StandardDiffReviewCoordinator<Settings>({
    page: "ui-editor",
    controller: host.diffReview,
    descriptors: UI_EDITOR_DIFF_DESCRIPTORS,
    getEditingEntity: () => host.editingSettings,
    setEditingEntity: (s) => {
      host.editingSettings = s;
    },
    captureSnapshot: () => ({
      editingSettings: host.editingSettings,
    }),
    restoreSnapshot: (snap) => {
      host.editingSettings = snap.editingSettings;
      host.undoManager?.resetTracking?.(snap.editingSettings);
    },
    expandReviewSections: (items) => {
      if (!host.sectionsExpanded || !items) return;
      for (const item of items) {
        const card = CARD_OF_FIELD[item.path];
        if (card) host.sectionsExpanded[card] = true;
      }
    },
    onChangesApplied: () => {
      host.captureState?.();
    },
    assistantService: host.assistantService,
    cdr: host.cdr,
  });

  const context: AssistantEditorContext = {
    page: "ui-editor",
    getEditorState: () => host.editingSettings || null,
    allowedFields: UI_EDITOR_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () =>
      buildRegistryUiTargets("ui-editor", host.translationService),
    resolveHelpSteps: (ids, msg) =>
      resolvePageAssistantHelpSteps(
        "ui-editor",
        ids,
        () => host.getHelpSteps(),
        msg,
        host.translationService,
      ),
    filterProposedChanges: (changes, options) =>
      coordinator.filterProposedChanges(changes, {
        ...options,
        createNew: false,
      }),
    startReview: (changes, options) =>
      coordinator.beginReview(changes, { ...options, createNew: false }),
  };

  return { coordinator, context };
}
