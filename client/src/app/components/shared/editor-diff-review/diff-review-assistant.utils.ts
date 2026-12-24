import { ChangeDetectorRef } from "@angular/core";
import {
  AssistantMessage,
  AssistantService,
  createToolbarEditHelpStep,
  extractAssistantStepExcerpt,
  ProposedChange,
} from "@app/services/assistant.service";
import { GuideStep } from "@app/services/help.service";
import {
  findPageUiTarget,
  getPageUiTargets,
} from "@app/services/page-ui-targets.registry";
import { TranslationService } from "@app/services/translation.service";

import {
  DiffFieldDescriptor,
  DiffReviewController,
  DiffReviewItem,
} from "./diff-review.controller";

/** Reads a dot-separated nested property path from a model object. */
export function readNestedPath(obj: any, path: string): any {
  if (!obj || !path) return undefined;
  let cur = obj;
  for (const part of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
}

/** Writes a value to a dot-separated nested property path, creating intermediate objects as needed. */
export function writeNestedPath(obj: any, path: string, value: any): void {
  if (!obj || !path) return;
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (cur[part] == null || typeof cur[part] !== "object") {
      cur[part] = {};
    }
    cur = cur[part];
  }
  cur[parts[parts.length - 1]] = value;
}

/** Resolves specific UI help steps with answer excerpts and section expansion hooks for a page. */
export function resolvePageAssistantHelpSteps(
  page: string,
  targetIds: string[],
  getHelpSteps: () => GuideStep[],
  msg?: AssistantMessage,
  translationService?: TranslationService,
): GuideStep[] {
  const steps: GuideStep[] = [];
  const seen = new Set<string>();
  const tourSteps = getHelpSteps() || [];

  for (const rawId of targetIds) {
    const id = rawId.replace(/^#/, "").trim();
    if (!id || seen.has(id)) continue;
    if (id === "edit-track-btn") {
      seen.add(id);
      steps.push(createToolbarEditHelpStep(translationService, msg));
      continue;
    }

    const pageTarget = findPageUiTarget(page, id, translationService);
    if (pageTarget) {
      seen.add(id);
      steps.push({
        targetId: pageTarget.id,
        selector: `#${pageTarget.id}`,
        title: pageTarget.label,
        content: extractAssistantStepExcerpt(pageTarget.label, msg),
        position: pageTarget.position || "bottom",
        onEnter: () => {
          const sectionStep = tourSteps.find(
            (s) =>
              (s.selector || s.targetId || "").replace(/^#/, "") ===
              pageTarget.sectionId,
          );
          sectionStep?.onEnter?.();
          if (
            pageTarget.expandSelector &&
            typeof document !== "undefined" &&
            (pageTarget.alwaysClickExpand ||
              !document.getElementById(pageTarget.id))
          ) {
            const trigger = document.querySelector(
              pageTarget.expandSelector,
            ) as HTMLElement | null;
            trigger?.click?.();
          }
          if (typeof document !== "undefined") {
            document
              .getElementById(pageTarget.id)
              ?.scrollIntoView?.({ block: "center", behavior: "auto" });
          }
        },
      });
      continue;
    }

    const exactTour = tourSteps.find(
      (s) => (s.selector || s.targetId || "").replace(/^#/, "") === id,
    );
    if (exactTour) {
      seen.add(id);
      steps.push({
        ...exactTour,
        content: extractAssistantStepExcerpt(exactTour.title || "", msg),
      });
    }
  }
  return steps;
}

/** Exposes registry targets for a page so EditorContext and global pages stay consistent. */
export function buildRegistryUiTargets(
  page: string,
  translationService?: TranslationService,
) {
  return getPageUiTargets(page, translationService);
}

export interface StandardDiffReviewAdapter<T> {
  page: string;
  controller: DiffReviewController;
  descriptors: Record<string, DiffFieldDescriptor>;
  getEditingEntity: () => T | undefined;
  setEditingEntity: (entity: T) => void;
  createInMemoryTemplate?: () => T;
  resolveUniqueChanges?: (
    changes: ProposedChange[],
    createNew?: boolean,
  ) => ProposedChange[];
  captureSnapshot: () => any;
  restoreSnapshot: (snapshot: any) => void;
  expandReviewSections?: (acceptedItems?: DiffReviewItem[]) => void;
  ensureEditMode?: () => void;
  applyAcceptedChanges?: (entity: T, accepted: DiffReviewItem[]) => void;
  commitCreatedEntity?: (entity: T) => void;
  onChangesApplied?: () => void;
  assistantService?: AssistantService;
  cdr?: ChangeDetectorRef;
}

/** Manages Diff-Only Review Mode for object-backed configuration editors. */
export class StandardDiffReviewCoordinator<T> {
  private pendingCreateSnapshot: any = null;
  private isCreatingNew = false;

  constructor(private readonly adapter: StandardDiffReviewAdapter<T>) {}

  filterProposedChanges(
    changes: ProposedChange[],
    options?: { createNew?: boolean },
  ): ProposedChange[] {
    const resolved = this.adapter.resolveUniqueChanges
      ? this.adapter.resolveUniqueChanges(changes, options?.createNew)
      : changes;
    const baseline =
      options?.createNew && this.adapter.createInMemoryTemplate
        ? this.adapter.createInMemoryTemplate()
        : this.adapter.getEditingEntity();
    if (!baseline) return resolved;
    return DiffReviewController.filterEffectiveProposals(
      resolved,
      (path) => readNestedPath(baseline, path),
      this.adapter.descriptors,
    );
  }

  beginReview(
    changes: ProposedChange[],
    options?: { createNew?: boolean },
  ): boolean {
    const resolved = this.adapter.resolveUniqueChanges
      ? this.adapter.resolveUniqueChanges(changes, options?.createNew)
      : changes;
    if (options?.createNew && this.adapter.createInMemoryTemplate) {
      this.pendingCreateSnapshot = this.adapter.captureSnapshot();
      this.isCreatingNew = true;
      this.adapter.setEditingEntity(this.adapter.createInMemoryTemplate());
    } else {
      this.pendingCreateSnapshot = null;
      this.isCreatingNew = false;
    }

    const current = this.adapter.getEditingEntity();
    if (!current) {
      this.restorePendingSnapshot();
      return false;
    }

    const started = this.adapter.controller.beginReview(
      resolved,
      (path) => readNestedPath(current, path),
      this.adapter.descriptors,
    );
    if (!started) {
      this.restorePendingSnapshot();
      this.adapter.cdr?.detectChanges?.();
      return false;
    }
    this.adapter.expandReviewSections?.(this.adapter.controller.items);
    this.adapter.cdr?.detectChanges?.();
    return true;
  }

  finishReview(): void {
    const totalCount = this.adapter.controller.items.length;
    const rejectedCount = this.adapter.controller.rejectedCount;
    const accepted = this.adapter.controller.finishReview();
    this.adapter.assistantService?.trackDiffReviewCompleted?.(
      this.adapter.page,
      accepted.length > 0 ? "applied" : "applied_none",
      totalCount,
      accepted.length,
      rejectedCount,
    );

    const entity = this.adapter.getEditingEntity();
    if (accepted.length > 0 && entity) {
      const created = this.isCreatingNew;
      this.pendingCreateSnapshot = null;
      this.isCreatingNew = false;

      if (!created) {
        this.adapter.ensureEditMode?.();
      }
      if (this.adapter.applyAcceptedChanges) {
        this.adapter.applyAcceptedChanges(entity, accepted);
      } else {
        for (const item of accepted) {
          writeNestedPath(entity, item.path, item.proposedValue);
        }
      }
      if (created && this.adapter.commitCreatedEntity) {
        this.adapter.commitCreatedEntity(entity);
      } else {
        this.adapter.onChangesApplied?.();
      }
    } else if (this.pendingCreateSnapshot) {
      this.restorePendingSnapshot();
    }
    this.adapter.cdr?.detectChanges?.();
  }

  cancelReview(): void {
    const totalCount = this.adapter.controller.items.length;
    const acceptedCount = this.adapter.controller.acceptedCount;
    const rejectedCount = this.adapter.controller.rejectedCount;
    this.adapter.controller.cancelReview();
    this.restorePendingSnapshot();
    this.adapter.assistantService?.trackDiffReviewCompleted?.(
      this.adapter.page,
      "cancelled",
      totalCount,
      acceptedCount,
      rejectedCount,
    );
    this.adapter.cdr?.detectChanges?.();
  }

  private restorePendingSnapshot(): void {
    if (this.pendingCreateSnapshot) {
      this.adapter.restoreSnapshot(this.pendingCreateSnapshot);
    }
    this.pendingCreateSnapshot = null;
    this.isCreatingNew = false;
  }
}
