import { HttpClient } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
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

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  modeUsed?: string;
  fallbackReason?: string;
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
  startReview?: (changes: ProposedChange[]) => void;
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

  open(): void {
    this.isOpen.set(true);
    void this.loadStatus();
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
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
      await this.loadStatus();
      return true;
    } catch {
      return false;
    }
  }

  async ask(question: string): Promise<void> {
    const trimmed = question.trim();
    if (!trimmed || this.isLoading()) return;

    const userMsg: AssistantMessage = {
      id: `msg-${++this.msgSeq}`,
      role: "user",
      text: trimmed,
    };
    this.messages.update((prev) => [...prev, userMsg]);
    this.isLoading.set(true);

    try {
      const ctx = this.activeContext();
      const payload = {
        question: trimmed,
        page: this.getActivePage(),
        locale: this.getLocale(),
        appVersion: CLIENT_VERSION,
        editorState: ctx?.getEditorState?.() || null,
        allowedFields: ctx?.allowedFields || [],
      };
      const resp = this.http
        ? await firstValueFrom(
            this.http.post<AssistantAskResponse>(
              `${this.getBaseUrl()}/api/assistant/ask`,
              payload,
            ),
          )
        : { answer: "Assistant HTTP client unavailable." };

      this.messages.update((prev) => [
        ...prev,
        {
          id: `msg-${++this.msgSeq}`,
          role: "assistant",
          text: resp.answer,
          modeUsed: resp.modeUsed,
          fallbackReason: resp.fallbackReason,
          proposedChanges: resp.proposedChanges || [],
          helpStepIds: resp.helpStepIds || [],
          navigateTo: resp.navigateTo || null,
          citations: resp.citations || [],
          matchedRecipes: resp.matchedRecipes || [],
          remainingQuota: resp.remainingQuota ?? null,
        },
      ]);
    } catch (err: any) {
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

  startDiffReview(changes: ProposedChange[]): void {
    const ctx = this.activeContext();
    if (!ctx?.startReview || !changes || changes.length === 0) return;
    this.close();
    ctx.startReview(changes);
  }

  showInUi(stepIds?: string[]): boolean {
    const ctx = this.activeContext();
    if (!ctx?.getHelpSteps || !this.helpService) return false;
    const steps = ctx.getHelpSteps();
    if (!steps || steps.length === 0) return false;
    const targets = (stepIds || []).map((s) => s.replace(/^#/, ""));
    const matched =
      targets.length > 0
        ? steps.filter((step) => {
            const sel = (step.selector || step.targetId || "").replace(
              /^#/,
              "",
            );
            return targets.some((t) => sel.includes(t) || t.includes(sel));
          })
        : [];
    const toRun = matched.length > 0 ? matched : [steps[0]];
    this.close();
    this.helpService.startGuide(toRun);
    return true;
  }

  navigateToPage(route: string): void {
    if (!route || !this.router) return;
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
