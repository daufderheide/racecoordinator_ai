import { computed, inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";

import { AssistantService, ProposedChange } from "./assistant.service";
import {
  applyGuidedChoice,
  buildCarChanges,
  buildGuidedSummary,
  buildRaceChanges,
  buildTrackChanges,
  getGuidedSteps,
  GUIDED_FLOW_PAGES,
  GuidedAnswers,
  GuidedContextInfo,
  GuidedFlowId,
  GuidedStep,
  GuidedSummaryRow,
  initialGuidedAnswers,
  isGuidedStepAnswered,
} from "./assistant-guided-setup";
import { TranslationService } from "./translation.service";

/**
 * Holds the state of the guided race/track setup shown in the assistant
 * panel. Lives at root level so it survives the page change to the editor.
 */
@Injectable({ providedIn: "root" })
export class AssistantGuidedSetupService {
  private readonly assistant = inject(AssistantService);
  private readonly translation = inject(TranslationService, { optional: true });
  private readonly router = inject(Router, { optional: true });

  readonly flow = signal<GuidedFlowId | null>(null);
  readonly stepIndex = signal(0);
  readonly answers = signal<GuidedAnswers>({});
  readonly nameInput = signal("");

  /** What the open editor looked like when the flow started. */
  readonly info = signal<GuidedContextInfo>({});

  readonly steps = computed<GuidedStep[]>(() => {
    const flow = this.flow();
    return flow ? getGuidedSteps(flow, this.answers(), this.info()) : [];
  });

  readonly step = computed<GuidedStep | null>(
    () => this.steps()[this.stepIndex()] ?? null,
  );

  /** Questions only: the summary is not counted as a step. */
  readonly questionCount = computed(
    () => this.steps().filter((s) => s.kind !== "summary").length,
  );

  readonly canGoNext = computed(() => {
    const step = this.step();
    return Boolean(step && isGuidedStepAnswered(step, this.answers()));
  });

  /** True when the editor the flow belongs to is the one that is open. */
  readonly onRightPage = computed(() => {
    const flow = this.flow();
    return Boolean(
      flow && this.assistant.activeContext()?.page === GUIDED_FLOW_PAGES[flow],
    );
  });

  readonly summary = computed<GuidedSummaryRow[]>(() => {
    const flow = this.flow();
    return flow
      ? buildGuidedSummary(flow, this.answers(), this.nameInput())
      : [];
  });

  isActive(): boolean {
    return this.flow() !== null;
  }

  /**
   * Starts a flow. When another page is open, opens the right editor first
   * and reopens the panel there.
   */
  start(flow: GuidedFlowId): void {
    this.flow.set(flow);
    this.stepIndex.set(0);
    this.info.set(this.readContextInfo());
    this.answers.set(initialGuidedAnswers(flow, this.info()));
    this.nameInput.set("");
    const page = GUIDED_FLOW_PAGES[flow];
    if (this.assistant.getActivePage() !== page && this.router) {
      void this.router.navigateByUrl(`/${page}`).then(() => {
        this.info.set(this.readContextInfo());
        this.answers.set(initialGuidedAnswers(flow, this.info()));
        this.assistant.open();
      });
    }
  }

  cancel(): void {
    this.flow.set(null);
    this.stepIndex.set(0);
    this.answers.set({});
    this.nameInput.set("");
  }

  choose(key: string): void {
    const flow = this.flow();
    const step = this.step();
    if (!flow || !step) return;
    this.answers.set(
      applyGuidedChoice(flow, this.answers(), step.id, key, this.info()),
    );
    if (["kind", "target", "brand", "carclass"].includes(step.id)) {
      this.nameInput.set("");
    }
  }

  toggle(key: string): void {
    const step = this.step();
    if (!step) return;
    const current = { ...(this.answers()[step.id] || {}) };
    current[key] = !current[key];
    this.answers.set({ ...this.answers(), [step.id]: current });
  }

  isSelected(key: string): boolean {
    const step = this.step();
    if (!step) return false;
    const value = this.answers()[step.id];
    return step.kind === "toggles" ? Boolean(value?.[key]) : value === key;
  }

  next(): void {
    if (!this.canGoNext()) return;
    const step = this.step();
    if (
      step?.kind === "text" ||
      this.steps()[this.stepIndex() + 1]?.kind === "text"
    ) {
      this.fillDefaultName();
    }
    this.stepIndex.set(Math.min(this.stepIndex() + 1, this.steps().length - 1));
  }

  back(): void {
    this.stepIndex.set(Math.max(0, this.stepIndex() - 1));
  }

  /** Builds the changes and opens the editor's normal review. */
  finish(): boolean {
    const flow = this.flow();
    const ctx = this.assistant.activeContext();
    if (!flow || !ctx || ctx.page !== GUIDED_FLOW_PAGES[flow]) return false;
    const answers = this.answers();
    const name = this.nameInput().trim() || this.defaultName();
    if (flow === "hardware") return false;
    const createNew = flow !== "track" || answers["target"] !== "current";
    const reason = this.t("ASSISTANT_GUIDE_REASON");
    let changes: ProposedChange[];
    if (flow === "race") {
      changes = buildRaceChanges(answers, name, reason);
    } else if (flow === "car") {
      changes = buildCarChanges(answers, name, this.carClassLabel(), reason);
    } else {
      changes = buildTrackChanges(
        answers,
        name,
        this.readContextInfo().currentLanes,
        reason,
      );
    }
    if (ctx.filterProposedChanges) {
      changes = ctx.filterProposedChanges(changes, { createNew });
    }
    if (changes.length === 0 || !this.assistant.canReviewChanges(changes)) {
      return false;
    }
    this.cancel();
    this.assistant.startDiffReview(changes, createNew);
    return true;
  }

  private fillDefaultName(): void {
    if (!this.nameInput().trim()) {
      this.nameInput.set(this.defaultName());
    }
  }

  private defaultName(): string {
    const flow = this.flow();
    const answers = this.answers();
    if (flow === "track") {
      if (answers["target"] === "current" && this.info().currentTrackName) {
        return String(this.info().currentTrackName);
      }
      return this.t("ASSISTANT_GUIDE_DEFAULT_TRACK_NAME");
    }
    if (flow === "car") {
      const brand =
        answers["brand"] && answers["brand"] !== "other"
          ? String(answers["brand"])
          : "";
      const cls = answers["carclass"] !== "other" ? this.carClassLabel() : "";
      return (
        [brand, cls].filter(Boolean).join(" ") ||
        this.t("ASSISTANT_GUIDE_DEFAULT_CAR_NAME")
      );
    }
    const kind = String(answers["kind"] || "club").toUpperCase();
    return this.t(`ASSISTANT_GUIDE_KIND_${kind}`);
  }

  /** Highlights the part of the page a walkthrough step talks about. */
  showMe(target?: string): boolean {
    return target ? this.assistant.showInUi([target]) : false;
  }

  private carClassLabel(): string {
    const cls = this.answers()["carclass"];
    return cls
      ? this.t(`ASSISTANT_GUIDE_CARCLASS_${String(cls).toUpperCase()}`)
      : "";
  }

  private t(key: string): string {
    return this.translation?.translate?.(key) || key;
  }

  private readContextInfo(): GuidedContextInfo {
    const ctx = this.assistant.activeContext();
    if (!ctx || ctx.page !== "track-editor") return {};
    const state = ctx.getEditorState?.() || {};
    const lanes = Array.isArray(state["lanes"]) ? state["lanes"] : [];
    return {
      hasCurrentTrack: Boolean(state["name"]),
      currentTrackName: state["name"] || undefined,
      currentLaneCount: lanes.length || undefined,
      currentLanes: lanes,
    };
  }
}
