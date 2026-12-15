import { HttpClient } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { DataService } from "@app/data.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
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
  proposedChanges?: ProposedChange[];
  helpStepIds?: string[];
  navigateTo?: string | null;
  citations?: AssistantCitation[];
  matchedRecipes?: KnowledgeRecipe[];
  remainingQuota?: number | null;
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
    keywords:
      "edit read-only readonly locked unlock pencil toggle editing configuration modify change disabled",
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
  proposedChanges?: ProposedChange[];
  helpStepIds?: string[];
  navigateTo?: string | null;
  citations?: AssistantCitation[];
  matchedRecipes?: KnowledgeRecipe[];
  remainingQuota?: number | null;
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
  private router = inject(Router, { optional: true });

  readonly isOpen = signal(false);
  readonly isLoading = signal(false);
  readonly messages = signal<AssistantMessage[]>([]);
  readonly status = signal<AssistantStatus | null>(null);
  readonly settings = signal<AssistantSettingsView | null>(null);
  readonly activeContext = signal<AssistantEditorContext | null>(null);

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
      const payload = {
        question: trimmed,
        page: activePage,
        locale: this.getLocale(),
        appVersion: CLIENT_VERSION,
        editorState: ctx?.getEditorState?.() || null,
        allowedFields: ctx?.allowedFields || [],
        uiTargets: ctx?.getUiTargets?.() || [],
      };
      const resp = this.http
        ? await firstValueFrom(
            this.http.post<AssistantAskResponse>(
              `${this.getBaseUrl()}/api/assistant/ask`,
              payload,
            ),
          )
        : { answer: "Assistant HTTP client unavailable." };

      const createNew = Boolean(resp.createNew);
      const effectiveChanges = ctx?.filterProposedChanges
        ? ctx.filterProposedChanges(resp.proposedChanges || [], { createNew })
        : resp.proposedChanges || [];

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
          proposedChanges: effectiveChanges,
          helpStepIds: resp.helpStepIds || [],
          navigateTo: resp.navigateTo || null,
          citations: resp.citations || [],
          matchedRecipes: resp.matchedRecipes || [],
          remainingQuota: resp.remainingQuota ?? null,
        },
      ]);
    } catch (err: any) {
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
    } finally {
      this.isLoading.set(false);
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
    if (!msg || msg.role !== "assistant") return false;
    return this.resolveStepsForMessage(msg).length > 0;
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
    if (!ctx || !this.helpService) return false;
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
    this.close();
    this.helpService.startGuide(toRun);
  }

  private resolveStepsForMessage(msg: AssistantMessage): GuideStep[] {
    const ctx = this.activeContext();
    if (!ctx || !this.helpService) return [];
    const targetIds = this.resolveTargetIdsForMessage(ctx, msg);
    if (targetIds.length === 0) return [];
    return this.resolveStepsFromTargetIds(ctx, targetIds, msg);
  }

  private resolveStepsFromTargetIds(
    ctx: AssistantEditorContext,
    targetIds: string[],
    msg?: AssistantMessage,
  ): GuideStep[] {
    if (ctx.resolveHelpSteps) {
      return ctx.resolveHelpSteps(targetIds, msg);
    }
    if (!ctx.getHelpSteps) return [];
    const steps = ctx.getHelpSteps() || [];
    return steps.filter((step) => {
      const sel = (step.selector || step.targetId || "").replace(/^#/, "");
      if (!sel) return false;
      return targetIds.some(
        (t) => sel === t || sel.includes(t) || t.includes(sel),
      );
    });
  }

  private resolveTargetIdsForMessage(
    ctx: AssistantEditorContext,
    msg: AssistantMessage,
  ): string[] {
    const fromResponse = (msg.helpStepIds || [])
      .map((s) => s.replace(/^#/, "").trim())
      .filter(Boolean);
    if (fromResponse.length > 0) {
      return fromResponse;
    }

    const targets = ctx.getUiTargets?.() || [];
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

    const qNorm = this.normalizeForMatch(msg.query || "");
    const aNorm = this.normalizeForMatch(msg.text || "");
    const qTokens = this.tokenizeForMatch(qNorm);
    const aTokens = this.tokenizeForMatch(aNorm);

    let bestScore = 0;
    const scored: { id: string; score: number }[] = [];
    for (const t of targets) {
      const labelNorm = this.normalizeForMatch(t.label);
      const labelTokens = this.tokenizeForMatch(labelNorm);
      const extraTokens = this.tokenizeForMatch(
        this.normalizeForMatch(`${t.keywords || ""} ${t.path || ""}`),
      );
      let score = 0;
      if (labelNorm) {
        if (qNorm.includes(labelNorm)) {
          score += 20 + labelTokens.size * 2;
        } else if (labelTokens.size >= 2 && aNorm.includes(labelNorm)) {
          score += 8 + labelTokens.size;
        }
      }
      for (const tok of labelTokens) {
        if (qTokens.has(tok)) score += 5;
        else if (aTokens.has(tok)) score += 2;
      }
      for (const tok of extraTokens) {
        if (!labelTokens.has(tok)) {
          if (qTokens.has(tok)) score += 2;
          else if (aTokens.has(tok)) score += 0.5;
        }
      }
      if (t.sectionId && t.id === t.sectionId && score > 0) {
        score -= 2;
      }
      if (score >= 6) {
        scored.push({ id: t.id, score });
        if (score > bestScore) bestScore = score;
      }
    }

    if (scored.length === 0) return [];
    scored.sort((a, b) => b.score - a.score);
    const minScore = Math.max(6, bestScore * 0.65);
    return Array.from(
      new Set(scored.filter((s) => s.score >= minScore).map((s) => s.id)),
    ).slice(0, 3);
  }

  private normalizeForMatch(text: string): string {
    return (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  private tokenizeForMatch(normalized: string): Set<string> {
    const stop = new Set([
      "a",
      "an",
      "and",
      "are",
      "can",
      "do",
      "does",
      "for",
      "how",
      "in",
      "is",
      "it",
      "me",
      "my",
      "of",
      "on",
      "or",
      "set",
      "the",
      "to",
      "use",
      "what",
      "when",
      "where",
      "which",
      "why",
      "with",
      "work",
    ]);
    return new Set(
      normalized
        .split(/\s+/)
        .filter((part) => part.length > 1 && !stop.has(part)),
    );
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
