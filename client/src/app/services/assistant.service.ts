import { HttpClient } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { DataService } from "@app/data.service";
import {
  AssistantReproSnapshot,
  buildAssistantBugReportPrefill,
  buildAssistantReproSnapshot,
} from "@app/services/assistant-bug-report.helper";
import { matchLocalUiTargetIds } from "@app/services/assistant-target-matching.helper";
import { BugReportService } from "@app/services/bug-report.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import {
  findPageUiTarget,
  getPageUiTargets,
} from "@app/services/page-ui-targets.registry";
import { TranslationService } from "@app/services/translation.service";
import { CLIENT_VERSION } from "@app/version";

export interface AllowedFieldSpec {
  path: string;
  type: "string" | "number" | "boolean" | "array" | "object";
  label?: string;
  enumValues?: string[];
  min?: number;
  max?: number;
}

export interface ProposedChange {
  path: string;
  value: any;
  reason?: string;
}

export interface AssistantCitation {
  title: string;
  sourceName: string;
  sourceScope?: string;
  url?: string;
  snippet?: string;
}

export interface KnowledgeRecipe {
  id: string;
  page: string;
  title: string;
  description: string;
  tags: string[];
  changes: ProposedChange[];
}

export interface AssistantAskResponse {
  answer: string;
  modeUsed?: string;
  fallbackReason?: string;
  createNew?: boolean;
  fullTour?: boolean;
  proposedChanges?: ProposedChange[];
  helpStepIds?: string[];
  navigateTo?: string | null;
  citations?: AssistantCitation[];
  matchedRecipes?: KnowledgeRecipe[];
  remainingQuota?: number | null;
  dailyLimit?: number | null;
  quotaUnlimited?: boolean;
  rating?: "up" | "down";
  reproSnapshot?: AssistantReproSnapshot;
}

export interface AssistantStatus {
  kbSource: string;
  kbGeneratedAt?: string;
  kbAppVersion?: string;
  chunkCount: number;
  recipeCount: number;
  providerMode: string;
  hasApiKey: boolean;
  lastRefreshError?: string;
  communityOnline?: boolean;
  remainingQuota?: number | null;
  dailyQuotaLimit?: number | null;
  quotaUnlimited?: boolean;
}

export interface AssistantSettingsView {
  providerMode: string;
  communityHubUrl?: string | null;
  kbBaseUrl?: string | null;
  hasApiKey: boolean;
  model?: string | null;
  ollamaUrl?: string | null;
  autoUpdateKb: boolean;
}

export interface AssistantSettingsUpdate {
  providerMode: string;
  communityHubUrl?: string | null;
  kbBaseUrl?: string | null;
  apiKey?: string | null;
  model?: string | null;
  ollamaUrl?: string | null;
  autoUpdateKb: boolean;
}

export interface AssistantUiTarget {
  id: string;
  sectionId?: string;
  label: string;
  path?: string;
  keywords?: string;
}

export function extractAssistantStepExcerpt(
  fallbackText: string,
  msg?: AssistantMessage,
): string {
  if (!msg || msg.role !== "assistant") {
    return fallbackText;
  }
  let raw = (msg.text || "")
    .replace(/[*_`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (msg.query) {
    const cleanQuery = msg.query
      .replace(/[*_`#>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleanQuery && raw.toLowerCase().startsWith(cleanQuery.toLowerCase())) {
      raw = raw
        .slice(cleanQuery.length)
        .replace(/^[\s:.\-—]+/, "")
        .trim();
    }
  }
  if (!raw) return fallbackText;
  if (raw.length <= 220) return raw;
  const cut = raw.slice(0, 217);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 120 ? cut.slice(0, lastSpace) : cut) + "...";
}

export function createToolbarEditUiTarget(
  translationService?: TranslationService,
): AssistantUiTarget {
  const fullTooltip =
    translationService?.translate?.("EDITOR_TOOLTIP_EDIT") || "Edit";
  const shortLabel =
    fullTooltip.replace(/\s*\([^)]*\)\s*/g, "").trim() || fullTooltip;
  return {
    id: "edit-track-btn",
    sectionId: "toolbar-container",
    label: shortLabel,
    keywords: "edit read-only readonly locked unlock pencil toggle disabled",
  };
}

export function createToolbarEditHelpStep(
  translationService?: TranslationService,
  msg?: AssistantMessage,
): GuideStep {
  return {
    targetId: "edit-track-btn",
    selector: "#edit-track-btn",
    title: translationService?.translate?.("EDITOR_TOOLTIP_EDIT") || "Edit",
    content: extractAssistantStepExcerpt(
      translationService?.translate?.("TOOLBAR_HELP_CONTENT") || "",
      msg,
    ),
    position: "bottom",
  };
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  query?: string;
  text: string;
  modeUsed?: string;
  fallbackReason?: string;
  createNew?: boolean;
  fullTour?: boolean;
  proposedChanges?: ProposedChange[];
  helpStepIds?: string[];
  navigateTo?: string | null;
  citations?: AssistantCitation[];
  matchedRecipes?: KnowledgeRecipe[];
  remainingQuota?: number | null;
  dailyLimit?: number | null;
  quotaUnlimited?: boolean;
  rating?: "up" | "down";
  reproSnapshot?: AssistantReproSnapshot;
}

export interface AssistantEditorContext {
  page: string;
  getEditorState: () => Record<string, any> | null;
  allowedFields: AllowedFieldSpec[];
  getHelpSteps?: () => GuideStep[];
  getUiTargets?: () => AssistantUiTarget[];
  resolveHelpSteps?: (stepIds: string[], msg?: AssistantMessage) => GuideStep[];
  filterProposedChanges?: (
    changes: ProposedChange[],
    options?: { createNew?: boolean },
  ) => ProposedChange[];
  startReview?: (
    changes: ProposedChange[],
    options?: { createNew?: boolean },
  ) => void;
}

@Injectable({
  providedIn: "root",
})
export class AssistantService {
  private http = inject(HttpClient, { optional: true });
  private dataService = inject(DataService, { optional: true });
  private translationService = inject(TranslationService, { optional: true });
  private helpService = inject(HelpService, { optional: true });
  private helpLinkService = inject(HelpLinkService, { optional: true });
  private analyticsService = inject(AnalyticsService, { optional: true });
  private bugReportService = inject(BugReportService, { optional: true });
  private router = inject(Router, { optional: true });

  readonly isOpen = signal(false);
  readonly isLoading = signal(false);
  readonly messages = signal<AssistantMessage[]>([]);
  readonly status = signal<AssistantStatus | null>(null);
  readonly settings = signal<AssistantSettingsView | null>(null);
  readonly activeContext = signal<AssistantEditorContext | null>(null);
  private toolbarHelpProviders: {
    owner: unknown;
    getSteps: () => GuideStep[];
  }[] = [];

  private msgSeq = 0;

  private getBaseUrl(): string {
    return this.dataService?.baseUrl || "";
  }

  private getLocale(): string {
    return this.translationService?.getCurrentLanguageValue?.() || "en";
  }

  getActivePage(): string {
    const ctx = this.activeContext();
    if (ctx?.page) {
      return ctx.page;
    }
    const url = this.router?.url || "/";
    const clean = url.split("?")[0].replace(/^\//, "");
    return clean || "raceday-setup";
  }

  registerContext(ctx: AssistantEditorContext): void {
    this.activeContext.set(ctx);
  }

  unregisterContext(page: string): void {
    const current = this.activeContext();
    if (current && current.page === page) {
      this.activeContext.set(null);
    }
  }

  registerToolbarHelp(owner: unknown, getSteps: () => GuideStep[]): void {
    this.toolbarHelpProviders = [
      ...this.toolbarHelpProviders.filter((p) => p.owner !== owner),
      { owner, getSteps },
    ];
  }

  unregisterToolbarHelp(owner: unknown): void {
    this.toolbarHelpProviders = this.toolbarHelpProviders.filter(
      (p) => p.owner !== owner,
    );
  }

  open(source: "toolbar" | "menu" = "toolbar"): void {
    this.isOpen.set(true);
    this.analyticsService?.trackClick?.("assistant_opened", {
      page: this.getActivePage(),
      source,
    });
    void this.loadStatus();
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(source: "toolbar" | "menu" = "toolbar"): void {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open(source);
    }
  }

  clearMessages(): void {
    this.messages.set([]);
  }

  async loadStatus(): Promise<void> {
    if (!this.http) return;
    try {
      const locale = encodeURIComponent(this.getLocale());
      const res = await firstValueFrom(
        this.http.get<AssistantStatus>(
          `${this.getBaseUrl()}/api/assistant/status?locale=${locale}`,
        ),
      );
      this.status.set(res);
    } catch {
      // Non-fatal
    }
  }

  async refreshKb(): Promise<boolean> {
    if (!this.http) return false;
    try {
      const locale = encodeURIComponent(this.getLocale());
      const res = await firstValueFrom(
        this.http.post<{ updated: boolean; status: AssistantStatus }>(
          `${this.getBaseUrl()}/api/assistant/kb/refresh?locale=${locale}`,
          {},
        ),
      );
      if (res?.status) {
        this.status.set(res.status);
      }
      return Boolean(res?.updated);
    } catch {
      return false;
    }
  }

  async loadSettings(): Promise<void> {
    if (!this.http) return;
    try {
      const res = await firstValueFrom(
        this.http.get<AssistantSettingsView>(
          `${this.getBaseUrl()}/api/assistant/settings`,
        ),
      );
      this.settings.set(res);
    } catch {
      // Non-fatal
    }
  }

  async saveSettings(update: AssistantSettingsUpdate): Promise<boolean> {
    if (!this.http) return false;
    try {
      const res = await firstValueFrom(
        this.http.post<AssistantSettingsView>(
          `${this.getBaseUrl()}/api/assistant/settings`,
          update,
        ),
      );
      this.settings.set(res);
      this.analyticsService?.trackClick?.("assistant_settings_updated", {
        provider_mode: update.providerMode,
        auto_update_kb: update.autoUpdateKb,
        has_custom_model: Boolean(update.model),
        has_api_key: Boolean(res?.hasApiKey),
      });
      await this.loadStatus();
      return true;
    } catch {
      return false;
    }
  }

  async ask(question: string, isQuickPrompt = false): Promise<void> {
    const trimmed = question.trim();
    if (!trimmed || this.isLoading()) return;

    const userMsg: AssistantMessage = {
      id: `msg-${++this.msgSeq}`,
      role: "user",
      text: trimmed,
    };
    this.messages.update((prev) => [...prev, userMsg]);
    this.isLoading.set(true);
    const activePage = this.getActivePage();

    try {
      const ctx = this.activeContext();
      const editorState = ctx?.getEditorState?.() || null;
      const allowedFields = ctx?.allowedFields || [];
      const uiTargets = this.getEffectiveUiTargets(ctx);
      const locale = this.getLocale();
      const payload = {
        question: trimmed,
        page: activePage,
        locale,
        appVersion: CLIENT_VERSION,
        editorState,
        allowedFields,
        uiTargets,
      };
      const resp = this.http
        ? await firstValueFrom(
            this.http.post<AssistantAskResponse>(
              `${this.getBaseUrl()}/api/assistant/ask`,
              payload,
            ),
          )
        : { answer: "Assistant HTTP client unavailable." };

      this.recordAskSuccess({
        trimmed,
        isQuickPrompt,
        activePage,
        locale,
        ctx,
        editorState,
        allowedFields,
        uiTargets,
        resp,
      });
    } catch (err: any) {
      this.recordAskError(activePage, isQuickPrompt, err);
    } finally {
      this.isLoading.set(false);
    }
  }

  private recordAskSuccess(params: {
    trimmed: string;
    isQuickPrompt: boolean;
    activePage: string;
    locale: string;
    ctx: AssistantEditorContext | null;
    editorState: Record<string, any> | null;
    allowedFields: AllowedFieldSpec[];
    uiTargets: AssistantUiTarget[];
    resp: AssistantAskResponse;
  }): void {
    const {
      trimmed,
      isQuickPrompt,
      activePage,
      locale,
      ctx,
      editorState,
      allowedFields,
      uiTargets,
      resp,
    } = params;
    const createNew = Boolean(resp.createNew);
    const rawProposedChangesCount = resp.proposedChanges?.length || 0;
    const effectiveChanges = ctx?.filterProposedChanges
      ? ctx.filterProposedChanges(resp.proposedChanges || [], { createNew })
      : resp.proposedChanges || [];
    const reproSnapshot = buildAssistantReproSnapshot({
      page: activePage,
      locale,
      appVersion: CLIENT_VERSION,
      status: this.status(),
      settings: this.settings(),
      uiTargets,
      allowedFieldPaths: allowedFields.map((f) => f.path),
      editorState,
      rawProposedChangesCount,
    });

    this.analyticsService?.trackClick?.("assistant_question_asked", {
      page: activePage,
      is_quick_prompt: isQuickPrompt,
      mode_used: resp.modeUsed || "LOCAL",
      used_fallback: Boolean(resp.fallbackReason),
      proposed_changes_count: effectiveChanges.length,
      citation_count: resp.citations?.length || 0,
    });

    this.messages.update((prev) => [
      ...prev,
      {
        id: `msg-${++this.msgSeq}`,
        role: "assistant",
        query: trimmed,
        text: resp.answer,
        modeUsed: resp.modeUsed,
        fallbackReason: resp.fallbackReason,
        createNew,
        fullTour: Boolean(resp.fullTour),
        proposedChanges: effectiveChanges,
        helpStepIds: resp.helpStepIds || [],
        navigateTo: resp.navigateTo || null,
        citations: resp.citations || [],
        matchedRecipes: resp.matchedRecipes || [],
        remainingQuota: resp.remainingQuota ?? null,
        dailyLimit: resp.dailyLimit ?? null,
        quotaUnlimited: resp.quotaUnlimited,
        reproSnapshot,
      },
    ]);
    this.syncStatusFromResponse(resp);
  }

  private recordAskError(
    activePage: string,
    isQuickPrompt: boolean,
    err: any,
  ): void {
    this.analyticsService?.trackClick?.("assistant_question_asked", {
      page: activePage,
      is_quick_prompt: isQuickPrompt,
      mode_used: "ERROR",
      used_fallback: false,
      proposed_changes_count: 0,
      citation_count: 0,
    });
    this.messages.update((prev) => [
      ...prev,
      {
        id: `msg-${++this.msgSeq}`,
        role: "assistant",
        text:
          err?.error?.message ||
          this.translationService?.translate?.("ASSISTANT_ERROR_REQUEST") ||
          "Could not reach the assistant service.",
        modeUsed: "ERROR",
      },
    ]);
  }

  private syncStatusFromResponse(resp: AssistantAskResponse): void {
    const current = this.status();
    if (!current) {
      return;
    }
    if (resp.modeUsed === "HYBRID") {
      this.status.set({
        ...current,
        communityOnline: true,
        remainingQuota:
          resp.remainingQuota !== undefined
            ? resp.remainingQuota
            : current.remainingQuota,
        dailyQuotaLimit: resp.dailyLimit ?? current.dailyQuotaLimit ?? null,
        quotaUnlimited: Boolean(
          resp.quotaUnlimited || resp.remainingQuota == null,
        ),
      });
      return;
    }
    if (resp.modeUsed === "LOCAL" && resp.fallbackReason) {
      const quotaExhausted =
        resp.remainingQuota === 0 ||
        resp.fallbackReason.toLowerCase().includes("quota");
      this.status.set({
        ...current,
        communityOnline: quotaExhausted,
        remainingQuota: quotaExhausted ? 0 : current.remainingQuota,
        dailyQuotaLimit: resp.dailyLimit ?? current.dailyQuotaLimit ?? null,
        quotaUnlimited: false,
      });
    }
  }

  canReviewChanges(changes?: ProposedChange[]): boolean {
    return Boolean(
      changes && changes.length > 0 && this.activeContext()?.startReview,
    );
  }

  startDiffReview(changes: ProposedChange[], createNew = false): void {
    const ctx = this.activeContext();
    if (!ctx?.startReview || !changes || changes.length === 0) return;
    this.analyticsService?.trackClick?.("assistant_action_clicked", {
      page: this.getActivePage(),
      action: createNew ? "review_new" : "review_changes",
      target: String(changes.length),
    });
    this.close();
    if (createNew) {
      ctx.startReview(changes, { createNew: true });
    } else {
      ctx.startReview(changes);
    }
  }

  trackDiffReviewCompleted(
    page: string,
    outcome: "applied" | "applied_none" | "cancelled",
    totalCount: number,
    acceptedCount: number,
    rejectedCount: number,
  ): void {
    this.analyticsService?.trackClick?.("assistant_diff_review_completed", {
      page,
      outcome,
      total_count: totalCount,
      accepted_count: acceptedCount,
      rejected_count: rejectedCount,
    });
  }

  canShowInUi(msg?: AssistantMessage | null): boolean {
    if (!msg || msg.role !== "assistant" || msg.fullTour) return false;
    return this.resolveStepsForMessage(msg).length > 0;
  }

  canStartFullTour(msg?: AssistantMessage | null): boolean {
    if (!msg || msg.role !== "assistant" || !msg.fullTour) return false;
    return this.getFullTourSteps().length > 0;
  }

  startFullTour(): boolean {
    if (!this.helpService) return false;
    const steps = this.getFullTourSteps();
    if (steps.length === 0) return false;
    this.analyticsService?.trackClick?.("assistant_action_clicked", {
      page: this.getActivePage(),
      action: "start_guided_tour",
      target: "full_tour",
    });
    this.close();
    this.helpService.startGuide(steps);
    return true;
  }

  private getFullTourSteps(): GuideStep[] {
    const ctxSteps = this.activeContext()?.getHelpSteps?.() || [];
    if (ctxSteps.length > 0) {
      return ctxSteps;
    }
    for (let i = this.toolbarHelpProviders.length - 1; i >= 0; i--) {
      const steps = this.toolbarHelpProviders[i].getSteps() || [];
      if (steps.length > 0) {
        return steps;
      }
    }
    return [];
  }

  showMessageInUi(msg?: AssistantMessage | null): boolean {
    if (!msg || msg.role !== "assistant" || !this.helpService) return false;
    const toRun = this.resolveStepsForMessage(msg);
    if (toRun.length === 0) return false;
    this.launchGuideSteps(toRun);
    return true;
  }

  showInUi(stepIds?: string[]): boolean {
    const ctx = this.activeContext();
    if (!this.helpService) return false;
    const targets = (stepIds || [])
      .map((s) => s.replace(/^#/, "").trim())
      .filter(Boolean);
    if (targets.length === 0) return false;
    const toRun = this.resolveStepsFromTargetIds(ctx, targets);
    if (toRun.length === 0) return false;
    this.launchGuideSteps(toRun);
    return true;
  }

  private launchGuideSteps(toRun: GuideStep[]): void {
    if (!this.helpService || toRun.length === 0) return;
    this.analyticsService?.trackClick?.("assistant_action_clicked", {
      page: this.getActivePage(),
      action: "show_in_ui",
      target: toRun[0]?.selector || toRun[0]?.targetId || "tour",
    });
    const keepDrawerOpen = toRun.some(
      (step) =>
        step.targetId === "assistant-settings-btn" ||
        step.selector === "#assistant-settings-btn",
    );
    if (!keepDrawerOpen) {
      this.close();
    }
    this.helpService.startGuide(toRun);
  }

  private resolveStepsForMessage(msg: AssistantMessage): GuideStep[] {
    if (!this.helpService) return [];
    const ctx = this.activeContext();
    const targetIds = this.resolveTargetIdsForMessage(ctx, msg);
    if (targetIds.length === 0) return [];
    return this.resolveStepsFromTargetIds(ctx, targetIds, msg);
  }

  private resolveStepsFromTargetIds(
    ctx: AssistantEditorContext | null,
    targetIds: string[],
    msg?: AssistantMessage,
  ): GuideStep[] {
    const collected: GuideStep[] = [];
    const covered = new Set<string>();
    const activePage = this.getActivePage();
    const tourSteps = ctx?.getHelpSteps?.() || this.getFullTourSteps() || [];
    const addStep = (step: GuideStep) => {
      const id = (step.selector || step.targetId || "").replace(/^#/, "");
      if (id && covered.has(id)) return;
      if (id) covered.add(id);
      collected.push(step);
    };

    if (ctx?.resolveHelpSteps) {
      for (const step of ctx.resolveHelpSteps(targetIds, msg)) {
        addStep(step);
      }
    }

    for (const id of targetIds) {
      if (covered.has(id)) continue;
      const toolbarStep = this.resolveGlobalToolbarStep(id, msg);
      if (toolbarStep) {
        addStep(toolbarStep);
        continue;
      }

      const pageTarget = findPageUiTarget(
        activePage,
        id,
        this.translationService ?? undefined,
      );
      if (pageTarget) {
        addStep({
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

      const exactTourStep = tourSteps.find(
        (s) => (s.selector || s.targetId || "").replace(/^#/, "") === id,
      );
      if (exactTourStep) {
        addStep({
          ...exactTourStep,
          content: msg
            ? extractAssistantStepExcerpt(exactTourStep.title || "", msg)
            : exactTourStep.content,
        });
      }
    }

    if (
      !ctx?.resolveHelpSteps &&
      collected.length === 0 &&
      tourSteps.length > 0
    ) {
      for (const step of tourSteps) {
        const sel = (step.selector || step.targetId || "").replace(/^#/, "");
        if (
          sel &&
          targetIds.some((t) => sel === t || sel.includes(t) || t.includes(sel))
        ) {
          addStep({
            ...step,
            content: msg
              ? extractAssistantStepExcerpt(step.title || "", msg)
              : step.content,
          });
        }
      }
    }

    return collected;
  }

  private getEffectiveUiTargets(
    ctx: AssistantEditorContext | null,
  ): AssistantUiTarget[] {
    const base = ctx?.getUiTargets
      ? ctx.getUiTargets()
      : getPageUiTargets(
          this.getActivePage(),
          this.translationService ?? undefined,
        );
    const globals = this.getGlobalToolbarTargets(Boolean(ctx?.getUiTargets));
    if (globals.length === 0) return base;
    const seen = new Set(base.map((t) => t.id));
    return [...base, ...globals.filter((t) => !seen.has(t.id))];
  }

  private getGlobalToolbarTargets(
    hasPageTargets: boolean,
  ): AssistantUiTarget[] {
    const t = this.translationService;
    const result: AssistantUiTarget[] = [];
    const assistantSettingsEl =
      typeof document !== "undefined"
        ? document.getElementById("assistant-settings-btn")
        : null;
    if (assistantSettingsEl) {
      result.push({
        id: "assistant-settings-btn",
        sectionId: "assistant-drawer",
        label: t?.translate?.("ASSISTANT_SETTINGS") || "Assistant Settings",
        keywords:
          "assistant settings, ollama, local ollama, gemini, groq, api key, provider mode, model, quota, daily limit, community relay, knowledge base, refresh kb",
      });
    }
    const toolbarEl =
      typeof document !== "undefined"
        ? document.getElementById("toolbar-container")
        : null;
    if (!toolbarEl && hasPageTargets) {
      return result;
    }
    const candidates: AssistantUiTarget[] = [
      {
        id: "report-bug-btn",
        sectionId: "toolbar-container",
        label: t?.translate?.("TOOLBAR_REPORT_BUG") || "Report a Bug",
        keywords:
          "report bug problem issue error crash broken defect glitch feedback github logs screenshot toolbar",
      },
      createToolbarEditUiTarget(t ?? undefined),
      {
        id: "help-center-btn",
        sectionId: "toolbar-container",
        label: t?.translate?.("ELO_BTN_HELP") || "Help Center",
        keywords: "help center documentation manual docs guide",
      },
    ];
    if (!toolbarEl) {
      result.push(candidates[0]);
      return result;
    }
    result.push(
      ...candidates.filter((c) => Boolean(document.getElementById(c.id))),
    );
    return result;
  }

  private resolveGlobalToolbarStep(
    id: string,
    msg?: AssistantMessage,
  ): GuideStep | null {
    const t = this.translationService;
    if (id === "assistant-settings-btn") {
      return {
        targetId: "assistant-settings-btn",
        selector: "#assistant-settings-btn",
        title: t?.translate?.("ASSISTANT_SETTINGS") || "Assistant Settings",
        content: extractAssistantStepExcerpt(
          t?.translate?.("ASSISTANT_SETTINGS") || "Assistant Settings",
          msg,
        ),
        position: "left",
      };
    }
    if (id === "edit-track-btn") {
      return createToolbarEditHelpStep(t ?? undefined, msg);
    }
    if (id === "report-bug-btn") {
      return {
        targetId: "report-bug-btn",
        selector: "#report-bug-btn",
        title: t?.translate?.("TOOLBAR_REPORT_BUG") || "Report a Bug",
        content: extractAssistantStepExcerpt(
          t?.translate?.("TOOLBAR_REPORT_BUG") || "Report a Bug",
          msg,
        ),
        position: "bottom",
      };
    }
    if (id === "help-center-btn") {
      return {
        targetId: "help-center-btn",
        selector: "#help-center-btn",
        title: t?.translate?.("ELO_BTN_HELP") || "Help Center",
        content: extractAssistantStepExcerpt(
          t?.translate?.("ELO_BTN_HELP") || "Help Center",
          msg,
        ),
        position: "bottom",
      };
    }
    return null;
  }

  private resolveTargetIdsForMessage(
    ctx: AssistantEditorContext | null,
    msg: AssistantMessage,
  ): string[] {
    if (msg.fullTour) {
      return [];
    }
    if (
      this.shouldShowNavigate(msg.navigateTo) &&
      (!msg.proposedChanges || msg.proposedChanges.length === 0)
    ) {
      return [];
    }
    const fromResponse = (msg.helpStepIds || [])
      .map((s) => s.replace(/^#/, "").trim())
      .filter(Boolean);
    if (fromResponse.length > 0) {
      return fromResponse;
    }

    const targets = this.getEffectiveUiTargets(ctx);
    if (targets.length === 0) {
      return [];
    }

    if (msg.proposedChanges && msg.proposedChanges.length > 0) {
      const byPath = new Map<string, string>();
      for (const t of targets) {
        if (t.path && !byPath.has(t.path)) {
          byPath.set(t.path, t.id);
        }
      }
      const matched = msg.proposedChanges
        .map((c) => byPath.get(c.path))
        .filter((id): id is string => Boolean(id));
      if (matched.length > 0) {
        return Array.from(new Set(matched)).slice(0, 3);
      }
    }

    return matchLocalUiTargetIds(targets, msg.query || "", msg.text || "");
  }

  navigateToPage(route: string): void {
    if (!route || !this.router) return;
    this.analyticsService?.trackClick?.("assistant_action_clicked", {
      page: this.getActivePage(),
      action: "navigate",
      target: route,
    });
    this.close();
    void this.router.navigateByUrl(route);
  }

  shouldShowNavigate(route?: string | null): boolean {
    if (!route) return false;
    const target = route.replace(/^\//, "").split("?")[0];
    return Boolean(target && target !== this.getActivePage());
  }

  rateMessage(msgId: string, rating: "up" | "down"): void {
    let ratedMsg: AssistantMessage | null = null;
    let ratingChanged = false;
    this.messages.update((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || m.role !== "assistant") {
          return m;
        }
        ratingChanged = m.rating !== rating;
        ratedMsg = { ...m, rating };
        return ratedMsg;
      }),
    );
    if (!ratedMsg) {
      return;
    }
    const targetMsg: AssistantMessage = ratedMsg;
    if (ratingChanged) {
      this.analyticsService?.trackClick?.("assistant_response_rated", {
        page: targetMsg.reproSnapshot?.page || this.getActivePage(),
        rating,
        mode_used: targetMsg.modeUsed || "LOCAL",
        used_fallback: Boolean(targetMsg.fallbackReason),
        proposed_changes_count: targetMsg.proposedChanges?.length || 0,
        citation_count: targetMsg.citations?.length || 0,
        help_steps_count: targetMsg.helpStepIds?.length || 0,
        has_navigate_to: Boolean(targetMsg.navigateTo),
      });
    }
    if (rating === "down") {
      this.reportUnhelpfulMessage(targetMsg);
    }
  }

  reportUnhelpfulMessage(msg: AssistantMessage): void {
    if (!msg || msg.role !== "assistant" || !this.bugReportService) {
      return;
    }
    const pageSlug = msg.reproSnapshot?.page || this.getActivePage();
    const pageDisplay =
      this.bugReportService.resolveShortPageName?.(`/${pageSlug}`) || pageSlug;
    const browserOs = this.bugReportService.getBrowserOsSummary?.() || "";
    const prefill = buildAssistantBugReportPrefill(msg, browserOs, pageDisplay);
    this.analyticsService?.trackClick?.("assistant_action_clicked", {
      page: pageSlug,
      action: "report_unhelpful_response",
      target: msg.modeUsed || "LOCAL",
    });
    this.bugReportService.open(prefill.pageName, prefill);
  }

  openCitation(citation: AssistantCitation): void {
    const rawUrl = citation?.url?.trim();
    if (!rawUrl) return;
    this.analyticsService?.trackClick?.("assistant_action_clicked", {
      page: this.getActivePage(),
      action: "citation",
      target: citation.sourceName || "citation",
    });
    if (rawUrl.startsWith("/help/")) {
      const [pathPart, fragment] = rawUrl.split("#");
      const segments = pathPart
        .replace(/^\/help\//, "")
        .split("/")
        .filter(Boolean);
      const supportedLocales = new Set([
        "en",
        "de",
        "es",
        "fr",
        "it",
        "nl",
        "pt",
      ]);
      const article =
        segments.length > 1 && supportedLocales.has(segments[0])
          ? segments[1]
          : segments[0] || "";
      if (this.helpLinkService) {
        this.helpLinkService.openHelp(article, fragment || undefined);
        return;
      }
      if (typeof window !== "undefined") {
        window.open(`${this.getBaseUrl()}${rawUrl}`, "_blank", "noopener");
      }
      return;
    }
    if (
      (rawUrl.startsWith("https://") || rawUrl.startsWith("http://")) &&
      typeof window !== "undefined"
    ) {
      window.open(rawUrl, "_blank", "noopener");
    }
  }
}
