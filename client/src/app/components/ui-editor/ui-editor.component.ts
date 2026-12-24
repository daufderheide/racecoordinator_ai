import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  HostListener,
  inject,
  NO_ERRORS_SCHEMA,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, NavigationStart, Router } from "@angular/router";
import { forkJoin, from, isObservable, of, Subscription } from "rxjs";
import { catchError } from "rxjs/operators";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";
import { EditorDiffBannerComponent } from "@app/components/shared/editor-diff-review/editor-diff-banner.component";
import { EditorDiffFieldControlComponent } from "@app/components/shared/editor-diff-review/editor-diff-field-control.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorSectionClickDirective } from "@app/components/shared/editor-section-nav/editor-section-click.directive";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { DataService } from "@app/data.service";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import { Settings } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";
import { AudioService } from "@app/services/audio.service";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { FileSystemService } from "@app/services/file-system.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";

import { EnterPathModalComponent } from "./components/enter-path-modal/enter-path-modal";
import { TemplateVariablesModalComponent } from "./components/template-variables-modal/template-variables-modal.component";
import { createUiEditorAssistantHelper } from "./ui-editor-assistant.helper";
import {
  AVAILABLE_TRANSITIONS,
  DEFAULT_SECTIONS_EXPANDED,
} from "./ui-editor-constants";
import {
  handleUiEditorKeyboardShortcut,
  resolveBackNavigation,
} from "./ui-editor-data.helper";
import { DirectoryController } from "./ui-editor-directory.helper";
import {
  buildUiEditorHelpContext,
  getUiEditorHelpSteps,
  handleUiEditorHelpStep,
} from "./ui-editor-help.helper";
import {
  executeTemplateFileSelected,
  handleDownloadTemplate,
  handleTestExport,
} from "./ui-editor-io.helper";
import {
  areUiEditorSettingsEqual,
  cloneUiEditorSettings,
  executeTestTtsVoice,
  handleCalloutSpacingChange,
  handleClearCustomTemplate,
  handleMasterVolumeChange,
  handlePageTransitionChange,
  handleTtsPitchChange,
  handleTtsRateChange,
  handleTtsVoiceChange,
  handleTtsVolumeChange,
  handleUrgentQueueTtlChange,
  initAvailableVoices,
  loadExpanderStateFromStorage,
  saveExpanderStateToStorage,
} from "./ui-editor-settings.helper";

/** Which remembered open/closed state belongs to each card. */
const UE_CARD_KEYS: Record<string, string> = {
  "ue-layouts-card": "customUIs",
  "ue-transition-card": "transition",
  "ue-folders-card": "config",
  "ue-excel-card": "excel",
  "ue-sound-card": "audioSettings",
  "ue-voice-card": "voice",
};

/** The left menu: the three groups and their cards. */
function createUiEditorNav(translation: TranslationService): EditorCardNav {
  return new EditorCardNav({
    groups: [
      {
        id: "screens",
        labelKey: "UE_GROUP_SCREENS",
        sections: [
          { id: "ue-layouts-card", titleKey: "UE_CARD_LAYOUTS" },
          { id: "ue-transition-card", titleKey: "UE_CARD_TRANSITION" },
        ],
      },
      {
        id: "files",
        labelKey: "UE_GROUP_FILES",
        sections: [
          { id: "ue-folders-card", titleKey: "UE_CARD_FOLDERS" },
          { id: "ue-excel-card", titleKey: "UE_LABEL_EXPORT_TEMPLATE" },
        ],
      },
      {
        id: "sound",
        labelKey: "UE_GROUP_SOUND",
        sections: [
          { id: "ue-sound-card", titleKey: "UE_CARD_SOUND" },
          { id: "ue-voice-card", titleKey: "UE_CARD_VOICE" },
        ],
      },
    ],
    container: ".ue-sections",
    storageKey: "ui_editor_cards",
    translation,
  });
}

@Component({
  standalone: true,
  selector: "app-ui-editor",
  templateUrl: "./ui-editor.component.html",
  styleUrls: ["./ui-editor.component.css", "./ui-editor-page.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    EditorTitleComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    EditorSectionClickDirective,
    EditorPanelToggleComponent,
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    TemplateVariablesModalComponent,
    EnterPathModalComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    EditorDiffBannerComponent,
    EditorDiffFieldControlComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
})
export class UIEditorComponent implements OnInit, OnDestroy, DirtyComponent {
  private isDestroyed = false;
  private dataSubscription: Subscription | null = null;
  private routerSubscription: Subscription | null = null;
  private undoSubscription: Subscription | null = null;
  private helpSubscription: Subscription | null = null;
  private cleanupVoices: (() => void) | null = null;
  private pendingNavigationUrl = "";

  isLoading = true;
  isSaving = false;
  editingSettings: Settings = new Settings();

  customDirectoryName: string | null = null;
  customDirectoryPath: string | null = null;
  customWidgetDirectoryName: string | null = null;
  customWidgetDirectoryPath: string | null = null;

  showEnterPathModal = false;
  enterPathType: "ui" | "widgets" | null = null;
  manualPathInput = "";
  enterPathError: string | null = null;

  showTemplateVariablesModal = false;
  showSuccessModal = false;
  successModalTitle = "";
  successModalMessage = "";
  successModalParams: any = {};

  isNavigationApproved = false;
  availableTransitions = AVAILABLE_TRANSITIONS;
  availableVoices: SpeechSynthesisVoice[] = [];
  sectionsExpanded: Record<string, boolean> = {
    customUIs: DEFAULT_SECTIONS_EXPANDED["customUIs"] ?? true,
    config: DEFAULT_SECTIONS_EXPANDED["config"] ?? true,
    audioSettings: DEFAULT_SECTIONS_EXPANDED["audioSettings"] ?? true,
    transition: true,
    excel: true,
    voice: true,
  };
  sidePanelCollapsed = false;

  readonly nav: EditorCardNav;

  undoManager!: UndoManager<Settings>;
  lifecycle!: EditorLifecycleHelper;
  directoryController = new DirectoryController(this);

  private params = toSignal(this.route.queryParams);
  backTargetUrl = computed(
    () => resolveBackNavigation(this.params, this.route).targetUrl,
  );
  backQueryParams = computed(
    () => resolveBackNavigation(this.params, this.route).queryParams,
  );

  get showDiscardConfirm(): boolean {
    return this.lifecycle.showDiscardConfirm;
  }
  set showDiscardConfirm(val: boolean) {
    this.lifecycle.showDiscardConfirm = val;
  }

  get pendingDeactivate(): ((result: boolean) => void) | null {
    return this.lifecycle.pendingDeactivate;
  }
  set pendingDeactivate(val: ((result: boolean) => void) | null) {
    this.lifecycle.pendingDeactivate = val;
  }

  get discardMessage(): string {
    return this.lifecycle.discardMessage;
  }

  private childWindowManagerService: ChildWindowManagerService;
  public customWidgetService?: CustomWidgetService;
  private audioService?: AudioService;
  private assistantService = inject(AssistantService, { optional: true });
  readonly diffReview = new DiffReviewController();
  readonly assistantHelper = createUiEditorAssistantHelper(this);

  constructor(
    private settingsService: SettingsService,
    private fileSystem: FileSystemService,
    private dataService: DataService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    public translationService: TranslationService,
    private logger: LoggerService,
    private route: ActivatedRoute,
    private raceConnectionService: RaceConnectionService,
    private helpService: HelpService,
    childWindowManagerService?: ChildWindowManagerService,
    customWidgetService?: CustomWidgetService,
    audioService?: AudioService,
  ) {
    this.nav = createUiEditorNav(this.translationService);
    this.childWindowManagerService =
      childWindowManagerService ?? inject(ChildWindowManagerService);
    this.customWidgetService =
      customWidgetService ??
      inject(CustomWidgetService, { optional: true }) ??
      undefined;
    this.audioService =
      audioService ?? inject(AudioService, { optional: true }) ?? undefined;

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.pendingNavigationUrl = event.url;
      }
    });

    this.undoManager = new UndoManager<Settings>(
      {
        clonner: (s) => cloneUiEditorSettings(s),
        equalizer: (a, b) => areUiEditorSettingsEqual(a, b),
        applier: (s) => {
          this.editingSettings = s;
          this.cdr.markForCheck();
        },
      },
      () => this.editingSettings,
    );

    this.lifecycle = new EditorLifecycleHelper({
      cdr: this.cdr,
      translationService: this.translationService,
      getUnsavedReasons: () => this.getUnsavedReasons(),
      undoManager: this.undoManager,
      hasChanges: () => this.hasChanges(),
      isSaveValid: () => true,
      isSaving: () => this.isSaving,
      onAutoSave: () => this.autoSaveState(),
      autoSaveOnDiscard: true,
      logger: this.logger,
    });
  }

  ngOnInit(): void {
    this.assistantService?.registerContext(this.assistantHelper.context);
    this.cleanupVoices = initAvailableVoices(this);
    this.loadExpanderState();
    this.loadData();

    if (
      this.customWidgetService &&
      this.customWidgetService.getCustomWidgets().length === 0
    ) {
      this.customWidgetService.reloadCustomWidgets().catch(() => {});
    }

    this.raceConnectionService.connect();

    this.undoSubscription = this.undoManager.stateCommitted$.subscribe(() => {
      this.autoSaveState().catch(() => {});
    });

    this.helpSubscription = this.helpService.currentStep$.subscribe((step) => {
      if (handleUiEditorHelpStep(step, this.sectionsExpanded)) {
        this.saveExpanderState();
        this.cdr.markForCheck();
      }
    });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.assistantService?.unregisterContext("ui-editor");
    this.cleanupVoices?.();
    this.raceConnectionService.disconnect();
    this.dataSubscription?.unsubscribe();
    this.routerSubscription?.unsubscribe();
    this.undoSubscription?.unsubscribe();
    this.helpSubscription?.unsubscribe();
    this.undoManager.destroy();

    const destUrl =
      this.router.getCurrentNavigation()?.extractedUrl?.toString() ||
      this.pendingNavigationUrl ||
      this.router.url ||
      "";
    if (!this.childWindowManagerService.isRacePreservingRoute(destUrl)) {
      this.childWindowManagerService.closeAllWindows();
    }
  }

  @HostListener("window:pagehide")
  onPageHide(): void {
    this.raceConnectionService.disconnect();
    this.childWindowManagerService.closeAllWindows();
  }

  @HostListener("window:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent): void {
    handleUiEditorKeyboardShortcut(
      event,
      () => this.undo(),
      () => this.redo(),
    );
  }

  loadData(): void {
    this.isLoading = true;
    const toSafeObs = (val: any) =>
      val && (isObservable(val) || typeof val.then === "function")
        ? from(val).pipe(catchError(() => of(undefined)))
        : of(val ?? undefined);

    const dirHandle$ = toSafeObs(this.fileSystem.getCustomDirectoryHandle());
    const widgetDirHandle$ = this.fileSystem.getCustomWidgetDirectoryHandle
      ? toSafeObs(this.fileSystem.getCustomWidgetDirectoryHandle())
      : of(undefined);

    this.dataSubscription = forkJoin({
      dirHandle: dirHandle$,
      widgetDirHandle: widgetDirHandle$,
    }).subscribe({
      next: ({ dirHandle, widgetDirHandle }) => {
        this.customDirectoryName = dirHandle?.name || null;
        this.customDirectoryPath =
          this.fileSystem?.getServerCustomUiPath?.() ||
          this.customDirectoryName;
        this.customWidgetDirectoryName = widgetDirHandle?.name || null;
        this.customWidgetDirectoryPath =
          this.fileSystem?.getServerCustomWidgetPath?.() ||
          this.customWidgetDirectoryName;
        this.editingSettings = cloneUiEditorSettings(
          this.settingsService.getSettings(),
        );
        this.undoManager.initialize(this.editingSettings);
        this.isLoading = false;
        if (!this.isDestroyed) this.cdr.markForCheck();
      },
      error: (err) => {
        this.logger?.error("Failed to load UI editor settings", err);
        this.isLoading = false;
        this.editingSettings = cloneUiEditorSettings(
          this.settingsService?.getSettings?.() || new Settings(),
        );
        this.undoManager?.initialize(this.editingSettings);
        if (!this.isDestroyed) this.cdr?.markForCheck();
      },
    });
  }

  loadExpanderState(): void {
    this.sectionsExpanded = loadExpanderStateFromStorage(this.sectionsExpanded);
  }

  saveExpanderState(): void {
    saveExpanderStateToStorage(this.sectionsExpanded, this.logger);
  }

  toggleSection(section: string): void {
    this.setSection(section, !this.sectionsExpanded[section]);
  }

  /** A card picked in the left menu: open it, then scroll to it. */
  openCard(id: string): void {
    const key = UE_CARD_KEYS[id];
    if (key && !this.sectionsExpanded[key]) this.setSection(key, true);
    this.nav.openSection(id);
  }

  /** Opens or closes one card and remembers it. */
  setSection(section: string, open: boolean): void {
    this.sectionsExpanded[section] = open;
    this.saveExpanderState();
  }

  /** The chosen page transition, as a text key, for its card's summary. */
  get transitionSummary(): string {
    const key = this.editingSettings?.pageTransition || "slide";
    return (
      this.availableTransitions.find((t) => t.key === key)?.label ??
      "UE_TRANSITION_SLIDE"
    );
  }

  /** The folders in use, or that the built-in look is used. */
  get foldersSummary(): string {
    const names = [this.customDirectoryName, this.customWidgetDirectoryName]
      .filter((n): n is string => !!n)
      .join(" · ");
    return (
      names || this.translationService.translate("UE_FOLDERS_SUMMARY_NONE")
    );
  }

  /** The Excel template in use. */
  get excelSummary(): string {
    return this.editingSettings?.customExportTemplateBase64
      ? this.editingSettings.customExportTemplateName ||
          "custom_export_template.xlsx"
      : this.translationService.translate("UE_TEMPLATE_DEFAULT");
  }

  /** The main volume, for the Sound card. */
  get soundSummary(): string {
    const volume = this.editingSettings?.masterVolume ?? 100;
    return `${this.translationService.translate("UE_LABEL_MASTER_VOLUME")} ${volume}%`;
  }

  /** The voice and its speed, for the Voice card. */
  get voiceSummary(): string {
    const voice =
      this.editingSettings?.ttsVoice ||
      this.translationService.translate("UE_OPTION_TTS_VOICE_DEFAULT");
    return `${voice} · ${this.editingSettings?.ttsRate ?? 1}x`;
  }

  navigateToLayoutEditor = (): void => {
    const returnUrl = this.router?.url
      ? this.router.url.split("?")[0]
      : "/ui-editor";
    this.router?.navigate(["/layout-editor"], {
      queryParams: { returnUrl },
    });
  };

  selectDirectory = () => this.directoryController.selectDirectory();
  resetDefault = () => this.directoryController.resetDefault();
  selectWidgetDirectory = () =>
    this.directoryController.selectWidgetDirectory();
  resetWidgetDefault = () => this.directoryController.resetWidgetDefault();
  exportStarterWidgets = () => this.directoryController.exportStarterWidgets();
  updateSampleWidgets = () => this.directoryController.updateSampleWidgets();
  promptEnterPath = (type: "ui" | "widgets") =>
    this.directoryController.promptEnterPath(type);
  cancelEnterPathModal = () => this.directoryController.cancelEnterPathModal();
  confirmEnterPath = (path?: string) =>
    this.directoryController.confirmEnterPath(path);

  openSuccessModal = (params?: {
    title?: string;
    message?: string;
    params?: any;
  }): void => {
    this.successModalTitle = params?.title || "";
    this.successModalMessage = params?.message || "";
    this.successModalParams = params?.params || {};
    this.showSuccessModal = true;
  };

  onSuccessModalAcknowledge = (): void => {
    this.showSuccessModal = false;
    this.successModalTitle = "";
    this.successModalMessage = "";
    this.successModalParams = {};
    this.cdr.markForCheck();
  };

  onTemplateFileSelected = (event: Event): void => {
    executeTemplateFileSelected(event, this.editingSettings, () => {
      this.captureState();
      this.cdr.markForCheck();
    });
  };

  clearCustomTemplate = () => handleClearCustomTemplate(this);
  openTemplateVariablesModal = (): void => {
    this.showTemplateVariablesModal = true;
  };
  downloadTemplate = () => handleDownloadTemplate(this);
  testExport = () => handleTestExport(this);
  onPageTransitionChange = (t: string) => handlePageTransitionChange(this, t);
  onMasterVolumeChange = (v: number | string) =>
    handleMasterVolumeChange(this, v);
  onUrgentQueueTtlChange = (t: number) => handleUrgentQueueTtlChange(this, t);
  onCalloutSpacingChange = (s: number) => handleCalloutSpacingChange(this, s);
  onTtsVoiceChange = (v: string) => handleTtsVoiceChange(this, v);
  onTtsRateChange = (r: number | string) => handleTtsRateChange(this, r);
  onTtsPitchChange = (p: number | string) => handleTtsPitchChange(this, p);
  onTtsVolumeChange = (v: number | string) => handleTtsVolumeChange(this, v);
  testTtsVoice = () => executeTestTtsVoice(this);

  save(): void {
    this.isSaving = true;
    this.settingsService.saveSettings(this.editingSettings);
    this.isSaving = false;
    this.undoManager.resetTracking(this.editingSettings);
    if (!this.isDestroyed) this.cdr.markForCheck();
  }

  autoSaveState(): Promise<void> {
    if (this.isLoading || this.isSaving || !this.hasChanges()) {
      return Promise.resolve();
    }
    this.isSaving = true;
    this.settingsService.saveSettings(this.editingSettings);
    this.isSaving = false;
    this.undoManager.resetTracking(this.editingSettings);
    if (!this.isDestroyed) this.cdr.markForCheck();
    return Promise.resolve();
  }

  getUnsavedReasons(): string[] {
    const reasons: string[] = [];
    if (this.isSaving) {
      reasons.push("DISCARD_REASON_SAVING");
    } else if (this.hasChanges()) {
      reasons.push("DISCARD_REASON_EXIT_TOO_QUICKLY");
    }
    return reasons;
  }

  confirmDiscard = (): Promise<boolean> => this.lifecycle.confirmDiscard();
  onConfirmDiscard = () => this.lifecycle.onConfirmDiscard();
  onCancelDiscard = () => this.lifecycle.onCancelDiscard();

  async onBack(): Promise<void> {
    if (this.hasChanges()) {
      await this.autoSaveState();
    }
    this.isNavigationApproved = true;
    this.router.navigate([this.backTargetUrl()], {
      queryParams: this.backQueryParams(),
    });
  }

  hasChanges(): boolean {
    return this.undoManager.hasChanges();
  }

  undo(): void {
    this.undoManager.undo();
  }

  redo(): void {
    this.undoManager.redo();
  }

  captureState(): void {
    this.editingSettings = cloneUiEditorSettings(this.editingSettings);
    this.undoManager.captureState();
  }

  getHelpSteps(): GuideStep[] {
    return getUiEditorHelpSteps(buildUiEditorHelpContext(this));
  }

  startHelp(): void {
    this.helpService.startGuide(this.getHelpSteps());
  }
}
