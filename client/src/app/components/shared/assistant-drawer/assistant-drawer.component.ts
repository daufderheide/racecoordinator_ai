import { CommonModule } from "@angular/common";
import {
  Component,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";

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
  ],
})
export class AssistantDrawerComponent {
  readonly assistant = inject(AssistantService);
  private readonly markdownCache = new Map<string, MarkdownBlock[]>();
  private readonly questionInputEl =
    viewChild<ElementRef<HTMLInputElement>>("questionInputEl");

  constructor() {
    effect(() => {
      const open = this.assistant.isOpen();
      const settingsOpen = this.showSettings();
      const el = this.questionInputEl();
      if (open && !settingsOpen && el) {
        el.nativeElement.focus({ preventScroll: true });
      }
    });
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

  async sendQuestion(prompt?: string): Promise<void> {
    const text = (prompt ?? this.questionInput).trim();
    if (!text) return;
    if (!prompt) {
      this.questionInput = "";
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
