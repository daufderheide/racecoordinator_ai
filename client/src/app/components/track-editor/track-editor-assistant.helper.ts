import {
  DiffFieldDescriptor,
  DiffReviewController,
  DiffReviewItem,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import { Lane } from "@app/models/lane";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  AssistantMessage,
  AssistantUiTarget,
  createToolbarEditHelpStep,
  createToolbarEditUiTarget,
  extractAssistantStepExcerpt,
  ProposedChange,
} from "@app/services/assistant.service";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import { TrackEditorCrudHelper } from "./track-editor-crud.helper";

export const TRACK_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Track Name" },
  {
    path: "num_track_sections",
    type: "number",
    label: "Number of Track Sections",
    min: 1,
  },
  {
    path: "track_scale",
    type: "number",
    label: "Track Scale",
    min: 0.001,
    max: 1,
  },
  { path: "lanes", type: "array", label: "Lanes" },
];

export const TRACK_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Track Name", sectionId: "track-name-section" },
  num_track_sections: {
    label: "Track Sections",
    sectionId: "num-track-sections-section",
  },
  track_scale: { label: "Track Scale", sectionId: "track-scale-section" },
  lanes: {
    label: "Lanes",
    sectionId: "lane-editor-section",
    formatValue: (val: any) =>
      Array.isArray(val) ? `${val.length} lanes` : String(val ?? "—"),
  },
};

export function readTrackEditorField(host: any, path: string): any {
  switch (path) {
    case "name":
      return host.trackName;
    case "num_track_sections":
      return host.numTrackSections;
    case "track_scale":
      return host.trackScale;
    case "lanes":
      return host.lanes;
    default:
      return undefined;
  }
}

export function buildTrackUiTargets(
  translationService?: TranslationService,
): AssistantUiTarget[] {
  if (!translationService) return [];
  const t = (key: string) => translationService.translate(key);
  return [
    createToolbarEditUiTarget(translationService),
    {
      id: "track-name-input",
      sectionId: "track-general-settings",
      label: t("TE_TRACK_NAME"),
      path: "name",
    },
    {
      id: "num-track-sections-input",
      sectionId: "track-general-settings",
      label: t("TE_NUM_TRACK_SECTIONS"),
      path: "num_track_sections",
    },
    {
      id: "track-scale-select",
      sectionId: "track-general-settings",
      label: t("TE_TRACK_SCALE"),
      path: "track_scale",
    },
    {
      id: "lane-editor-section",
      sectionId: "lane-editor-section",
      label: t("TE_LANE_EDITOR"),
      path: "lanes",
    },
    {
      id: "interface-list-section",
      sectionId: "interface-list-section",
      label: t("TE_HELP_INTERFACE_LIST_TITLE"),
      keywords:
        "arduino phidget trakmate ds bart sensor debounce hardware pin interface",
    },
  ];
}

export function resolveTrackHelpSteps(
  host: any,
  targetIds: string[],
  msg?: AssistantMessage,
): GuideStep[] {
  if (!targetIds || targetIds.length === 0) return [];
  const t: TranslationService | undefined = host?.translationService;
  const normalized = targetIds.map((id) => id.replace(/^#/, "").trim());
  const targets = buildTrackUiTargets(t);
  const byId = new Map(targets.map((item) => [item.id, item]));
  const directSteps: GuideStep[] = [];

  for (const id of normalized) {
    if (id === "edit-track-btn") {
      directSteps.push(createToolbarEditHelpStep(t, msg));
      continue;
    }
    const item = byId.get(id);
    if (!item) continue;
    directSteps.push({
      targetId: item.id,
      selector: `#${item.id}`,
      title: item.label,
      content: extractAssistantStepExcerpt(item.label, msg),
      position: "right",
      onEnter: () => {
        if (host.sectionsExpanded) {
          if (item.sectionId === "lane-editor-section") {
            host.sectionsExpanded.lanes = true;
          } else if (item.sectionId === "interface-list-section") {
            host.sectionsExpanded.interfaces = true;
          }
        }
        host.cdr?.detectChanges?.();
      },
    });
  }

  if (directSteps.length > 0) {
    return directSteps;
  }

  const allHelpSteps: GuideStep[] = host?.getHelpSteps?.() || [];
  return allHelpSteps.filter((step) => {
    const sel = (step.selector || step.targetId || "").replace(/^#/, "");
    return Boolean(sel && normalized.includes(sel));
  });
}

function withUniqueTrackName(
  host: any,
  changes: ProposedChange[],
): ProposedChange[] {
  const allTracks: any[] = host.allTracks || [];
  const competing = allTracks.filter(
    (t) => t.entity_id !== host.editingTrack?.entity_id,
  );
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) =>
    TrackEditorCrudHelper.generateUniqueTrackName(name, competing, false),
  );
}

export function buildTrackEditorContext(host: any): AssistantEditorContext {
  return {
    page: "track-editor",
    getEditorState: () => ({
      name: host.trackName,
      num_track_sections: host.numTrackSections,
      track_scale: host.trackScale,
      lanes: host.lanes,
      arduino_configs: host.arduinoConfigs,
      phidget_configs: host.phidgetConfigs,
    }),
    allowedFields: TRACK_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () => buildTrackUiTargets(host.translationService),
    resolveHelpSteps: (stepIds: string[], msg?: AssistantMessage) =>
      resolveTrackHelpSteps(host, stepIds, msg),
    filterProposedChanges: (changes: ProposedChange[]) => {
      const uniqueChanges = withUniqueTrackName(host, changes);
      return host.editingTrack
        ? DiffReviewController.filterEffectiveProposals(
            uniqueChanges,
            (path) => readTrackEditorField(host, path),
            TRACK_DIFF_DESCRIPTORS,
          )
        : uniqueChanges;
    },
    startReview: (changes: ProposedChange[]) =>
      beginTrackDiffReview(host, changes),
  };
}

export function beginTrackDiffReview(
  host: any,
  changes: ProposedChange[],
): boolean {
  const controller: DiffReviewController = host.diffReview;
  if (!host.editingTrack || !controller) return false;
  const started = controller.beginReview(
    withUniqueTrackName(host, changes),
    (path) => readTrackEditorField(host, path),
    TRACK_DIFF_DESCRIPTORS,
  );
  if (started && host.sectionsExpanded && controller.hasField("lanes")) {
    host.sectionsExpanded.lanes = true;
  }
  host.cdr?.detectChanges?.();
  return started;
}

export function finishTrackDiffReview(host: any): void {
  const controller: DiffReviewController = host.diffReview;
  if (!controller) return;
  const totalCount = controller.items.length;
  const rejectedCount = controller.rejectedCount;
  const accepted: DiffReviewItem[] = controller.finishReview();
  host.assistantService?.trackDiffReviewCompleted?.(
    "track-editor",
    accepted.length > 0 ? "applied" : "applied_none",
    totalCount,
    accepted.length,
    rejectedCount,
  );
  if (accepted.length > 0 && host.editingTrack) {
    if (!host.isEditMode) {
      host.isEditMode = true;
    }
    for (const item of accepted) {
      if (item.path === "name") {
        host.trackName = String(item.proposedValue);
      } else if (item.path === "num_track_sections") {
        host.numTrackSections = Number(item.proposedValue);
      } else if (item.path === "track_scale") {
        host.trackScale = Number(item.proposedValue);
      } else if (item.path === "lanes" && Array.isArray(item.proposedValue)) {
        host.lanes = item.proposedValue.map(
          (l: any, idx: number) =>
            new Lane(
              l.entity_id || `lane-${idx + 1}`,
              l.foreground_color || "#ffffff",
              l.background_color || "#3b82f6",
              Number(l.length ?? host.numTrackSections ?? 100),
            ),
        );
      }
    }
    if (typeof host.captureState === "function") {
      host.captureState();
    }
  }
  host.cdr?.detectChanges?.();
}

export function cancelTrackDiffReview(host: any): void {
  const controller: DiffReviewController = host.diffReview;
  if (!controller) return;
  const totalCount = controller.items.length;
  const acceptedCount = controller.acceptedCount;
  const rejectedCount = controller.rejectedCount;
  controller.cancelReview();
  host.assistantService?.trackDiffReviewCompleted?.(
    "track-editor",
    "cancelled",
    totalCount,
    acceptedCount,
    rejectedCount,
  );
  host.cdr?.detectChanges?.();
}

export function createTrackDiffActions(host: any) {
  return {
    finish: () => finishTrackDiffReview(host),
    cancel: () => cancelTrackDiffReview(host),
  };
}
