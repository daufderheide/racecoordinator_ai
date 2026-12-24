import { CommonModule } from "@angular/common";
import {
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { AssistantGuidedSetupComponent } from "@app/components/shared/assistant-guided-setup/assistant-guided-setup.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  AssistantMessage,
  AssistantService,
} from "@app/services/assistant.service";
import {
  detectGuidedSetupIntent,
  detectGuidedSetupTopic,
  GuidedFlowId,
} from "@app/services/assistant-guided-setup";
import { AssistantGuidedSetupService } from "@app/services/assistant-guided-setup.service";
import { TranslationService } from "@app/services/translation.service";

import {
  MarkdownBlock,
  parseMarkdownBlocks,
} from "./assistant-markdown.helper";

@Component({
  standalone: true,
  selector: "app-assistant-drawer",
  templateUrl: "./assistant-drawer.component.html",
  styleUrls: ["./assistant-drawer.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
    AssistantGuidedSetupComponent,
  ],
})
export class AssistantDrawerComponent {
  readonly assistant = inject(AssistantService);
  readonly guided = inject(AssistantGuidedSetupService);
  private readonly translationService = inject(TranslationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly markdownCache = new Map<string, MarkdownBlock[]>();
  private readonly questionInputEl =
    viewChild<ElementRef<HTMLInputElement>>("questionInputEl");
  private readonly messagesContainerEl = viewChild<ElementRef<HTMLDivElement>>(
    "messagesContainerEl",
  );
  private scrollTimerId: ReturnType<typeof setTimeout> | null = null;
  private lastScrolledStateKey = "";

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.scrollTimerId !== null) {
        clearTimeout(this.scrollTimerId);
      }
    });

    effect(() => {
      const open = this.assistant.isOpen();
      const settingsOpen = this.showSettings();
      const el = this.questionInputEl();
      if (open && !settingsOpen && el) {
        el.nativeElement.focus({ preventScroll: true });
      }
    });

    effect(() => {
      const open = this.assistant.isOpen();
      const settingsOpen = this.showSettings();
      const msgs = this.assistant.messages();
      const loading = this.assistant.isLoading();
      const guidedKey = `${this.guided.flow() ?? ""}:${this.guided.stepIndex()}`;
      const container = this.messagesContainerEl()?.nativeElement;
      if (
        !open ||
        settingsOpen ||
        !container ||
        (msgs.length === 0 && !this.guided.isActive())
      ) {
        return;
      }
      const lastId = msgs[msgs.length - 1]?.id || "";
      const stateKey = `${msgs.length}:${lastId}:${loading}:${guidedKey}`;
      if (stateKey === this.lastScrolledStateKey) {
        return;
      }
      this.lastScrolledStateKey = stateKey;
      if (this.scrollTimerId !== null) {
        clearTimeout(this.scrollTimerId);
      }
      this.scrollTimerId = setTimeout(() => {
        this.scrollTimerId = null;
        this.scrollMessagesIntoView();
      }, 0);
    });
  }

  scrollMessagesIntoView(): void {
    const container = this.messagesContainerEl()?.nativeElement;
    const msgs = this.assistant.messages();
    if (container && this.guided.isActive()) {
      container.scrollTop = container.scrollHeight;
      return;
    }
    if (!container || msgs.length === 0) {
      return;
    }
    const last = msgs[msgs.length - 1];
    if (this.assistant.isLoading() || last.role === "user") {
      container.scrollTop = container.scrollHeight;
      return;
    }
    const msgNodes = container.querySelectorAll<HTMLElement>(".assistant-msg");
    const answerEl = msgNodes.length > 0 ? msgNodes[msgNodes.length - 1] : null;
    if (!answerEl) {
      return;
    }
    const padding = 12;
    const containerRect = container.getBoundingClientRect();
    const answerRelTop =
      answerEl.getBoundingClientRect().top -
      containerRect.top +
      container.scrollTop;
    let targetTop = Math.max(0, answerRelTop - padding);
    const prevEl = msgNodes.length > 1 ? msgNodes[msgNodes.length - 2] : null;
    if (prevEl && prevEl.classList.contains("user")) {
      const questionRelTop =
        prevEl.getBoundingClientRect().top -
        containerRect.top +
        container.scrollTop;
      const maxGap = Math.max(80, container.clientHeight * 0.6);
      if (answerRelTop - questionRelTop <= maxGap) {
        targetTop = Math.max(0, questionRelTop - padding);
      }
    }
    container.scrollTop = targetTop;
  }

  getStatusTone(): "online" | "limited" | "offline" {
    const st = this.assistant.status();
    if (!st) return "offline";
    if (st.providerMode === "LOCAL_ONLY") return "offline";
    if (st.providerMode === "GEMINI" || st.providerMode === "GROQ") {
      return st.hasApiKey ? "online" : "limited";
    }
    if (st.providerMode === "OLLAMA") {
      return st.communityOnline ? "online" : "offline";
    }
    if (!st.communityOnline) return "offline";
    if (!st.quotaUnlimited && st.remainingQuota === 0) return "limited";
    return "online";
  }

  getStatusLabel(): string {
    const st = this.assistant.status();
    if (!st) {
      return this.translationService.translate("ASSISTANT_STATUS_LOADING");
    }
    if (st.providerMode === "LOCAL_ONLY") {
      return this.translationService.translate("ASSISTANT_STATUS_LOCAL_ONLY");
    }
    if (st.providerMode === "GEMINI" || st.providerMode === "GROQ") {
      const provider = st.providerMode === "GEMINI" ? "Gemini" : "Groq";
      return this.translationService.translate(
        st.hasApiKey
          ? "ASSISTANT_STATUS_BYOK_READY"
          : "ASSISTANT_STATUS_BYOK_MISSING",
        { provider },
      );
    }
    if (st.providerMode === "OLLAMA") {
      return this.translationService.translate(
        st.communityOnline
          ? "ASSISTANT_STATUS_OLLAMA_READY"
          : "ASSISTANT_STATUS_OLLAMA_OFFLINE",
      );
    }
    if (!st.communityOnline) {
      return this.translationService.translate(
        "ASSISTANT_STATUS_OFFLINE_LOCAL",
      );
    }
    if (st.quotaUnlimited) {
      return this.translationService.translate(
        "ASSISTANT_STATUS_HYBRID_UNLIMITED",
      );
    }
    if (st.remainingQuota === 0) {
      return this.translationService.translate(
        "ASSISTANT_STATUS_HYBRID_LIMIT_REACHED",
      );
    }
    if (
      typeof st.remainingQuota === "number" &&
      typeof st.dailyQuotaLimit === "number" &&
      st.dailyQuotaLimit > 0
    ) {
      return this.translationService.translate(
        "ASSISTANT_STATUS_HYBRID_QUOTA",
        {
          remaining: st.remainingQuota,
          limit: st.dailyQuotaLimit,
        },
      );
    }
    if (typeof st.remainingQuota === "number") {
      return this.translationService.translate(
        "ASSISTANT_STATUS_HYBRID_REMAINING",
        { remaining: st.remainingQuota },
      );
    }
    return this.translationService.translate("ASSISTANT_STATUS_HYBRID_ONLINE");
  }

  getMarkdownBlocks(text: string): MarkdownBlock[] {
    let blocks = this.markdownCache.get(text);
    if (!blocks) {
      blocks = parseMarkdownBlocks(text);
      this.markdownCache.set(text, blocks);
    }
    return blocks;
  }

  questionInput = "";
  showSettings = signal(false);
  isRefreshingKb = signal(false);
  isSavingSettings = signal(false);
  settingsMessage = signal<string | null>(null);

  // Editable settings form state
  providerMode = "HYBRID";
  apiKeyInput = "";
  clearStoredApiKey = false;
  modelInput = "";
  ollamaUrlInput = "http://localhost:11434";
  communityHubUrlInput = "";
  kbBaseUrlInput = "";
  autoUpdateKb = true;
  suggestGuided = true;

  getQuickPrompts(): string[] {
    const page = this.assistant.getActivePage();
    if (page === "race-editor") {
      return [
        "Configure a 3-minute timed Round Robin race",
        "How does drift time work?",
        "Enable analog fuel with power stutter",
      ];
    }
    if (page === "track-editor") {
      return [
        "Set up a 4-lane 1:32 club track",
        "How do I configure Arduino lap sensors and debounce?",
      ];
    }
    return [
      "How do I set up a new track and race?",
      "Where do I configure driver ELO rankings?",
    ];
  }

  /** The guided-setup chips shown first in an empty panel, per page. */
  getGuidedChips(): { flow: GuidedFlowId; labelKey: string }[] {
    const page = this.assistant.getActivePage();
    if (page === "track-editor") {
      return [
        { flow: "track", labelKey: "ASSISTANT_GUIDE_START_TRACK" },
        { flow: "hardware", labelKey: "ASSISTANT_GUIDE_START_HARDWARE" },
        { flow: "laps", labelKey: "ASSISTANT_GUIDE_START_LAPS" },
      ];
    }
    if (page === "car-editor") {
      return [{ flow: "car", labelKey: "ASSISTANT_GUIDE_START_CAR" }];
    }
    if (page === "season-editor") {
      return [{ flow: "season", labelKey: "ASSISTANT_GUIDE_START_SEASON" }];
    }
    if (page === "team-editor") {
      return [{ flow: "team", labelKey: "ASSISTANT_GUIDE_START_TEAM" }];
    }
    return [
      { flow: "race", labelKey: "ASSISTANT_GUIDE_START_RACE" },
      { flow: "firstnight", labelKey: "ASSISTANT_GUIDE_START_FIRSTNIGHT" },
    ];
  }

  startGuided(flow: GuidedFlowId): void {
    this.guided.start(flow);
  }

  /**
   * The guided setup to offer under an AI answer to a set-up question, or
   * null. Not offered when the answer already proposes changes.
   */
  getGuidedOffer(msg: AssistantMessage): GuidedFlowId | null {
    if (!this.canOfferUnder(msg) || this.guided.isActive()) return null;
    const flow = detectGuidedSetupTopic(msg.query || "");
    if (!flow || !this.guided.canSuggest(flow)) return null;
    // Offer each setup once per chat: only under the first answer about it.
    const first = this.assistant
      .messages()
      .find(
        (m) =>
          this.canOfferUnder(m) &&
          detectGuidedSetupTopic(m.query || "") === flow,
      );
    return first?.id === msg.id ? flow : null;
  }

  private canOfferUnder(msg: AssistantMessage): boolean {
    return (
      msg.role === "assistant" &&
      msg.modeUsed !== "ERROR" &&
      !msg.proposedChanges?.length
    );
  }

  /** Clears the chat; guided setups the user stopped may be offered again. */
  clearChat(): void {
    this.assistant.clearMessages();
    this.guided.resetSuggestions();
  }

  async sendQuestion(prompt?: string): Promise<void> {
    const text = (prompt ?? this.questionInput).trim();
    if (!text) return;
    if (!prompt) {
      this.questionInput = "";
    }
    const flow = prompt ? null : detectGuidedSetupIntent(text);
    if (flow && this.guided.canSuggest(flow)) {
      this.assistant.messages.update((msgs) => [
        ...msgs,
        { id: `guided-${Date.now()}`, role: "user", text },
      ]);
      this.guided.start(flow, text);
      return;
    }
    await this.assistant.ask(text, Boolean(prompt));
    if (this.assistant.isOpen() && !this.showSettings()) {
      this.questionInputEl()?.nativeElement.focus({ preventScroll: true });
    }
  }

  async toggleSettings(): Promise<void> {
    const next = !this.showSettings();
    this.showSettings.set(next);
    this.settingsMessage.set(null);
    this.suggestGuided = this.guided.suggestionsEnabled();
    if (next) {
      await Promise.all([
        this.assistant.loadSettings(),
        this.assistant.loadStatus(),
      ]);
      const cfg = this.assistant.settings();
      if (cfg) {
        this.providerMode = cfg.providerMode || "HYBRID";
        this.modelInput = cfg.model || "";
        this.ollamaUrlInput = cfg.ollamaUrl || "http://localhost:11434";
        this.communityHubUrlInput = cfg.communityHubUrl || "";
        this.kbBaseUrlInput = cfg.kbBaseUrl || "";
        this.autoUpdateKb = cfg.autoUpdateKb ?? true;
        this.apiKeyInput = "";
        this.clearStoredApiKey = false;
      }
    }
  }

  async onRefreshKb(): Promise<void> {
    this.isRefreshingKb.set(true);
    this.settingsMessage.set(null);
    const updated = await this.assistant.refreshKb();
    this.isRefreshingKb.set(false);
    this.settingsMessage.set(
      updated ? "ASSISTANT_KB_UPDATED" : "ASSISTANT_KB_UP_TO_DATE",
    );
  }

  onClearApiKey(): void {
    this.apiKeyInput = "";
    this.clearStoredApiKey = true;
  }

  async onSaveSettings(): Promise<void> {
    this.isSavingSettings.set(true);
    this.settingsMessage.set(null);
    this.guided.setSuggestionsEnabled(this.suggestGuided);
    const ok = await this.assistant.saveSettings({
      providerMode: this.providerMode,
      apiKey: this.clearStoredApiKey
        ? ""
        : this.apiKeyInput.trim()
          ? this.apiKeyInput.trim()
          : null,
      model: this.modelInput.trim() || null,
      ollamaUrl: this.ollamaUrlInput.trim() || "http://localhost:11434",
      communityHubUrl: this.communityHubUrlInput.trim() || null,
      kbBaseUrl: this.kbBaseUrlInput.trim() || null,
      autoUpdateKb: this.autoUpdateKb,
    });
    this.isSavingSettings.set(false);
    this.apiKeyInput = "";
    this.clearStoredApiKey = false;
    this.settingsMessage.set(
      ok ? "ASSISTANT_SETTINGS_SAVED" : "ASSISTANT_SETTINGS_ERROR",
    );
  }
}
