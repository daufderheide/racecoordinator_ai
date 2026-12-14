import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { catchError, firstValueFrom, of, Subscription } from "rxjs";
import { AudioSelectorComponent } from "@app/components/shared/audio-selector/audio-selector.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DriverAudioConfigComponent } from "@app/components/shared/driver-audio-config/driver-audio-config.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import {
  EditorSavedItem,
  EditorSavedListComponent,
} from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import {
  FormatConflictChoice,
  FormatConflictModalComponent,
} from "@app/components/shared/format-conflict-modal/format-conflict-modal.component";
import { ImageSelectorComponent } from "@app/components/shared/image-selector/image-selector.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { MAIN_AUDIO_SLOTS } from "@app/components/ui-editor/ui-editor-constants";
import {
  getCustomUiDisplayNameKey,
  getThemeDisplayNameKey,
  isThemeDefault,
} from "@app/components/ui-editor/ui-editor-crud.helper";
import { applyAudioConfigUpdate } from "@app/components/ui-editor/ui-editor-theme.helper";
import {
  getThemeAudioConfigForSlot,
  getThemeAudioUrl,
  resolveThemeAsset,
  resolveThemeFlag,
  resolveThemeFuelGauge,
  resolveThemeLamp,
} from "@app/components/ui-editor/ui-editor-theme-assets.helper";
import { DataService } from "@app/data.service";
import { AutoSelectDefaultDirective } from "@app/directives/auto-select-default.directive";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import { CustomUI } from "@app/models/custom-ui";
import { AudioConfig } from "@app/models/driver";
import { Settings } from "@app/models/settings";
import { Theme } from "@app/models/theme";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";
import { mockTTSContext } from "@app/utils/audio";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";
import { ExpanderStateManager, SelectItem } from "@app/utils/editor-utils";

import {
  areThemesEqual,
  buildThemeSelectItems,
  cloneTheme,
  getLastEditedThemeId,
  getThemeUnsavedReasons,
  isThemeNameUnique,
  resolveInitialTheme,
  setLastEditedThemeId,
} from "./theme-editor.helper";
import {
  handleDeleteCurrentTheme,
  handleDriverAudioOverrideChange,
  handleDuplicateCurrentTheme,
  handleResetDriverAudioOverrides,
  handleSaveCurrentTheme,
  handleStartNewTheme,
  handleThemeAudioChange,
  handleThemeSlotChange,
} from "./theme-editor-actions.helper";
import { ThemeEditorExportHelper } from "./theme-editor-export.helper";
import { ThemeEditorHelpHelper } from "./theme-editor-help.helper";
import {
  ThemeEditorNavState,
  ThemeEditorSections,
  ThemeSearchSlot,
  themeSlotElementId,
} from "./theme-editor-nav.helper";

export type { ThemeEditorSections } from "./theme-editor-nav.helper";

/** A titled group of slots inside a card. */
interface SlotGroup<T> {
  titleKey: string;
  slots: T[];
}

/** Flags grouped by when they show. */
const FLAG_GROUPS: { titleKey: string; slots: string[] }[] = [
  {
    titleKey: "THM_GROUP_BEFORE_HEAT",
    slots: [
      "flag.not_started",
      "flag.warmup",
      "flag.starting",
      "flag.restarting",
    ],
  },
  {
    titleKey: "THM_GROUP_DURING_HEAT",
    slots: [
      "flag.racing",
      "flag.racing_yellow",
      "flag.heat_paused",
      "flag.one_lap_to_go",
      "flag.heat_finishing",
    ],
  },
  {
    titleKey: "THM_GROUP_AFTER_HEAT",
    slots: ["flag.heat_over", "flag.race_over"],
  },
  {
    titleKey: "THM_GROUP_PER_DRIVER",
    slots: ["flag.driver_finished", "flag.penalty", "flag.disqualified"],
  },
];

/** Race sounds grouped by when they play. */
const SOUND_GROUPS: { titleKey: string; slots: string[] }[] = [
  {
    titleKey: "THM_GROUP_START",
    slots: ["audio.countdown", "audio.auto_start"],
  },
  {
    titleKey: "THM_GROUP_DURING_HEAT",
    slots: [
      "audio.seconds_left",
      "audio.seconds_left.halfway",
      "audio.laps_left",
      "audio.yellowflag",
      "audio.min_lap_time",
    ],
  },
  {
    titleKey: "THM_GROUP_END",
    slots: ["audio.heat_over", "audio.race_over", "audio.auto_advance"],
  },
];

@Component({
  standalone: true,
  selector: "app-theme-editor",
  templateUrl: "./theme-editor.component.html",
  styleUrls: ["./theme-editor.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSavedListComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    ConfirmationModalComponent,
    FormatConflictModalComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    ImageSelectorComponent,
    AudioSelectorComponent,
    DriverAudioConfigComponent,
    TranslatePipe,
    AutoSelectDefaultDirective,
  ],
})
export class ThemeEditorComponent implements OnInit, OnDestroy, DirtyComponent {
  @ViewChild("themeFileInput") themeFileInput?: ElementRef<HTMLInputElement>;

  isEditMode = false;
  isLoading = true;
  isSaving = false;
  isAutoSaving = false;
  showDeleteConfirm = false;
  isNavigationApproved = false;
  showImportModal = false;
  importModalTitle = "";
  importModalMessage = "";
  importModalParams: any = {};
  showImportConflictModal = false;
  importConflictExistingName = "";
  importConflictSuggestedName = "";
  pendingImportFile: File | null = null;

  allThemes: Theme[] = [];
  selectedThemeId: string | undefined = undefined;
  editingTheme: Theme | null = null;
  originalTheme: Theme | null = null;
  defaultThemeNames: { [id: string]: string } = {};

  displayCustomUIs: CustomUI[] = [];
  assets: any[] = [];
  soundAssets: any[] = [];
  editingSettings: Settings = new Settings();
  previewTTSContext: any = mockTTSContext();

  mainAudioSlots = MAIN_AUDIO_SLOTS;

  readonly flagSlots: readonly { slot: string; labelKey: string }[] = [
    { slot: "flag.racing", labelKey: "UE_LABEL_FLAG_RACING" },
    { slot: "flag.heat_paused", labelKey: "UE_LABEL_FLAG_HEAT_PAUSED" },
    { slot: "flag.heat_over", labelKey: "UE_LABEL_FLAG_HEAT_OVER" },
    { slot: "flag.race_over", labelKey: "UE_LABEL_FLAG_RACE_OVER" },
    { slot: "flag.not_started", labelKey: "UE_LABEL_FLAG_NOT_STARTED" },
    { slot: "flag.starting", labelKey: "UE_LABEL_FLAG_STARTING" },
    { slot: "flag.restarting", labelKey: "UE_LABEL_FLAG_RESTARTING" },
    { slot: "flag.one_lap_to_go", labelKey: "UE_LABEL_FLAG_ONE_LAP_TO_GO" },
    { slot: "flag.heat_finishing", labelKey: "UE_LABEL_FLAG_HEAT_FINISHING" },
    { slot: "flag.warmup", labelKey: "UE_LABEL_FLAG_WARMUP" },
    { slot: "flag.racing_yellow", labelKey: "UE_LABEL_FLAG_RACING_YELLOW" },
    { slot: "flag.driver_finished", labelKey: "UE_LABEL_FLAG_DRIVER_FINISHED" },
    { slot: "flag.penalty", labelKey: "UE_LABEL_FLAG_PENALTY" },
    { slot: "flag.disqualified", labelKey: "UE_LABEL_FLAG_DISQUALIFIED" },
  ];

  readonly lampSlots: readonly { slot: string; labelKey: string }[] = [
    { slot: "lamp.red.dim", labelKey: "UE_LABEL_LAMP_RED_OFF" },
    { slot: "lamp.red.on", labelKey: "UE_LABEL_LAMP_RED_ON" },
    { slot: "lamp.green", labelKey: "UE_LABEL_LAMP_GREEN" },
  ];

  /** The flags in the Flags card, grouped by when they show. */
  readonly flagGroups: SlotGroup<{ slot: string; labelKey: string }>[] =
    FLAG_GROUPS.map((g) => ({
      titleKey: g.titleKey,
      slots: g.slots.map(
        (slot) => this.flagSlots.find((f) => f.slot === slot)!,
      ),
    }));

  /** The race sounds, grouped by when they play. */
  readonly soundGroups: SlotGroup<(typeof MAIN_AUDIO_SLOTS)[number]>[] =
    SOUND_GROUPS.map((g) => ({
      titleKey: g.titleKey,
      slots: g.slots
        .map((key) => MAIN_AUDIO_SLOTS.find((a) => a.key === key))
        .filter((a): a is (typeof MAIN_AUDIO_SLOTS)[number] => !!a),
    }));

  /** The left column: section menu and search. */
  readonly nav = new ThemeEditorNavState(this);

  /** The section menu folded away to its header bar. */
  navCollapsed = false;

  /** The Saved Themes list folded away to its header bar. */
  savedListCollapsed = false;

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;

  /** Element id of a flag or lamp slot, for search and the help guide. */
  readonly slotId = themeSlotElementId;

  undoManager!: UndoManager<Theme>;
  lifecycle!: EditorLifecycleHelper;
  expanderManager!: ExpanderStateManager<ThemeEditorSections>;

  sectionsExpanded: ThemeEditorSections = {
    general: true,
    flags: true,
    countdown: false,
    fuelGauge: false,
    audio: false,
    driverAudioOverrides: false,
  };

  public raceConnectionService = inject(RaceConnectionService, {
    optional: true,
  });
  public childWindowManagerService = inject(ChildWindowManagerService, {
    optional: true,
  });
  private readonly helpService = inject(HelpService);

  private subscriptions: Subscription[] = [];
  private queryParamSub?: Subscription;

  constructor(
    public dataService: DataService,
    public settingsService: SettingsService,
    public themeService: ThemeService,
    public translationService: TranslationService,
    public navigationService: NavigationService,
    public logger: LoggerService,
    public router: Router,
    public route: ActivatedRoute,
    public cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.raceConnectionService?.connect();
    this.expanderManager = new ExpanderStateManager(
      "theme_editor_expanders",
      this.sectionsExpanded,
      this.logger,
    );
    this.sectionsExpanded = this.expanderManager.load();

    this.initUndoManager();
    this.initLifecycle();
    this.loadData();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.queryParamSub?.unsubscribe();
    this.raceConnectionService?.disconnect();

    const destUrl =
      this.router?.getCurrentNavigation?.()?.extractedUrl?.toString() ||
      this.router?.url ||
      "";
    if (
      this.childWindowManagerService &&
      !this.childWindowManagerService.isRacePreservingRoute(destUrl)
    ) {
      this.childWindowManagerService.closeAllWindows();
    }
  }

  @HostListener("window:pagehide")
  onPageHide(): void {
    this.raceConnectionService?.disconnect();
    this.childWindowManagerService?.closeAllWindows();
  }

  get themeSelectItems(): SelectItem[] {
    return buildThemeSelectItems(this.allThemes, this.translationService);
  }

  /** All themes for the Saved Themes list, built-in ones tagged. */
  get savedThemes(): EditorSavedItem[] {
    return this.themeSelectItems.map((item) => ({
      ...item,
      tagKey: this.allThemes.find((t) => t.entity_id === item.id)?.is_default
        ? "THM_SAVED_BUILT_IN"
        : undefined,
    }));
  }

  get displayThemes(): Theme[] {
    return this.allThemes;
  }

  private initUndoManager(): void {
    this.undoManager = new UndoManager<Theme>(
      {
        clonner: (item: Theme) => cloneTheme(item) as Theme,
        equalizer: (a: Theme, b: Theme) => areThemesEqual(a, b),
        applier: (item: Theme) => {
          this.editingTheme = cloneTheme(item);
          this.cdr.markForCheck();
        },
      },
      () =>
        this.editingTheme
          ? (cloneTheme(this.editingTheme) ?? undefined)
          : undefined,
    );

    this.subscriptions.push(
      this.undoManager.stateCommitted$.subscribe((event) => {
        if (
          event.type === "push" ||
          event.type === "undo" ||
          event.type === "redo"
        ) {
          this.autoSaveTheme();
        }
      }),
    );
  }

  private initLifecycle(): void {
    this.lifecycle = new EditorLifecycleHelper({
      cdr: this.cdr,
      translationService: this.translationService,
      getUnsavedReasons: () =>
        getThemeUnsavedReasons(
          this.editingTheme,
          this.originalTheme,
          this.allThemes,
          this.translationService,
        ),
      onRevert: () => {
        if (this.originalTheme) {
          this.editingTheme = cloneTheme(this.originalTheme);
          if (this.editingTheme) {
            this.undoManager.initialize(this.editingTheme);
          }
        }
        this.isEditMode = false;
        this.cdr.markForCheck();
      },
      undoManager: this.undoManager,
      hasChanges: () => this.isDirtyState(),
      isSaveValid: () => this.isConfigValid(),
      isSaving: () => this.isSaving || this.isAutoSaving,
      onAutoSave: () => this.saveCurrentTheme(true),
      autoSaveOnDiscard: true,
      logger: this.logger,
    });
  }

  async loadData(): Promise<void> {
    this.isLoading = true;
    try {
      this.editingSettings =
        this.settingsService.getSettings() || new Settings();

      const [themes, uis, rawAssets] = await Promise.all([
        firstValueFrom(
          this.dataService.getThemes().pipe(catchError(() => of([]))),
        ),
        firstValueFrom(
          this.dataService.getCustomUIs().pipe(catchError(() => of([]))),
        ),
        firstValueFrom(
          this.dataService.listAssets().pipe(catchError(() => of([]))),
        ),
      ]);

      const assetList: any[] = Array.isArray(rawAssets) ? rawAssets : [];
      this.allThemes = themes || [];
      this.displayCustomUIs = uis || [];
      this.assets = assetList.filter(
        (a: any) =>
          a.type === "image" ||
          a.type === "audio" ||
          a.type === "sound" ||
          a.type === "image_set" ||
          a.type === "audio_set",
      );
      this.soundAssets = assetList.filter(
        (a: any) =>
          a.type === "audio" || a.type === "sound" || a.type === "audio_set",
      );

      for (const t of this.allThemes) {
        this.defaultThemeNames[t.entity_id] = t.name;
      }

      this.queryParamSub = this.route.queryParams.subscribe((params) => {
        const targetId = params["id"] || params["themeId"];
        const lastEditedId = getLastEditedThemeId(this.navigationService);
        const initial = resolveInitialTheme(
          targetId,
          this.allThemes,
          lastEditedId,
        );
        if (initial && initial.entity_id !== this.selectedThemeId) {
          this.selectThemeById(initial.entity_id, false);
        }
        if (params["edit"] === "true") {
          this.isEditMode = true;
        }
      });
    } catch (err) {
      this.logger.error("Failed to load data in theme editor", err);
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  selectThemeById(id: string, updateUrl = true): void {
    const theme = this.allThemes.find((t) => t.entity_id === id);
    if (!theme) return;
    this.selectedThemeId = id;
    setLastEditedThemeId(id, this.navigationService);
    this.editingTheme = cloneTheme(theme);
    this.originalTheme = cloneTheme(theme);
    this.defaultThemeNames[id] = theme.name;
    if (this.editingTheme) {
      this.undoManager.initialize(this.editingTheme);
    }

    if (updateUrl) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { id },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    }
    this.cdr.markForCheck();
  }

  onSelectThemeById(id: string): void {
    if (id === this.selectedThemeId) return;
    if (this.isDirtyState()) {
      this.lifecycle.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          this.isEditMode = false;
          this.selectThemeById(id);
        }
      });
    } else {
      this.isEditMode = false;
      this.selectThemeById(id);
    }
  }

  onToggleEditMode(): void {
    if (!this.isEditMode) {
      this.isEditMode = true;
      this.cdr.markForCheck();
      return;
    }

    if (this.isSaving || this.isAutoSaving) return;

    if (this.isDirtyState()) {
      if (!this.isConfigValid()) {
        alert(this.translationService.translate("THM_ERROR_NAME_INVALID"));
        return;
      }
      this.saveCurrentTheme();
    } else {
      this.isEditMode = false;
      this.cdr.markForCheck();
    }
  }

  onAddNewTheme(): void {
    if (this.isEditMode && this.isDirtyState()) {
      this.lifecycle.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          handleStartNewTheme(this);
        }
      });
    } else {
      handleStartNewTheme(this);
    }
  }

  onCopyTheme(): void {
    if (!this.editingTheme || this.isSaving) return;
    if (this.isEditMode && this.isDirtyState()) {
      this.lifecycle.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          handleDuplicateCurrentTheme(this);
        }
      });
    } else {
      handleDuplicateCurrentTheme(this);
    }
  }

  onDeleteTheme(): void {
    if (!this.editingTheme || this.isSaving) return;
    this.showDeleteConfirm = true;
  }

  onConfirmDeleteTheme(): Promise<void> {
    return handleDeleteCurrentTheme(this);
  }

  onCancelDeleteTheme(): void {
    this.showDeleteConfirm = false;
  }

  onExportTheme(): Promise<void> {
    return ThemeEditorExportHelper.exportTheme(this);
  }

  onImportThemeClick(): void {
    if (this.isEditMode && this.isDirtyState()) {
      this.lifecycle.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          this.isEditMode = false;
          ThemeEditorExportHelper.triggerImport(
            this.themeFileInput?.nativeElement,
          );
        }
      });
    } else {
      ThemeEditorExportHelper.triggerImport(this.themeFileInput?.nativeElement);
    }
  }

  onThemeFileSelected(event: Event): Promise<void> {
    return ThemeEditorExportHelper.handleFileSelected(this, event);
  }

  onThemeConflictChoice(choice: FormatConflictChoice): Promise<void> {
    return ThemeEditorExportHelper.resolveConflict(this, choice);
  }

  closeImportModal(): void {
    this.showImportModal = false;
    this.cdr.markForCheck();
  }

  saveCurrentTheme(isAutoSave = false): Promise<any> {
    return handleSaveCurrentTheme(this, isAutoSave);
  }

  autoSaveTheme(): Promise<any> {
    if (!this.editingTheme || !this.isEditMode) return Promise.resolve();
    if (!this.isConfigValid()) return Promise.resolve();
    return this.lifecycle.scheduleAutoSave(() => this.saveCurrentTheme(true));
  }

  captureState(): void {
    if (this.isEditMode) {
      this.undoManager.captureState();
      this.cdr.markForCheck();
    }
  }

  isDirtyState(): boolean {
    if (!this.isEditMode || !this.editingTheme || !this.originalTheme) {
      return false;
    }
    return (
      !areThemesEqual(this.editingTheme, this.originalTheme) ||
      (this.undoManager ? this.undoManager.hasChanges() : false)
    );
  }

  isConfigValid(): boolean {
    if (!this.editingTheme?.name || !this.editingTheme.name.trim()) {
      return false;
    }
    return isThemeNameUnique(
      this.editingTheme.name,
      this.originalTheme?.entity_id,
      this.allThemes,
    );
  }

  isThemeDefault(theme: Theme | null): boolean {
    return isThemeDefault(theme as Theme);
  }

  getCustomUiDisplayNameKey(ui: CustomUI): string {
    return getCustomUiDisplayNameKey(ui, this.translationService);
  }

  getThemeDisplayNameKey(theme: Theme): string {
    return getThemeDisplayNameKey(theme, this.translationService);
  }

  // --- Image & Audio Slot Resolvers ---
  getFlagUrl(slot: string): string | undefined {
    return resolveThemeFlag(this, slot, this.editingTheme || undefined);
  }

  getLampUrl(slot: string): string | undefined {
    return resolveThemeLamp(this, slot, this.editingTheme || undefined);
  }

  getFuelGaugeUrl(): string | undefined {
    return resolveThemeFuelGauge(this, this.editingTheme || undefined);
  }

  getAudioUrl(slot: string): string | undefined {
    if (!this.editingTheme) return undefined;
    return getThemeAudioUrl(
      slot,
      this.editingTheme,
      this.dataService,
      this.assets,
    );
  }

  getAudioConfigForSlot(slot: string): AudioConfig {
    if (!this.editingTheme) return { type: "preset" };
    return getThemeAudioConfigForSlot(slot, this.editingTheme);
  }

  getAssetForSlot(slot: string): any | undefined {
    return resolveThemeAsset(this, slot, this.editingTheme || undefined);
  }

  onThemeSlotChanged(slot: string, asset: any): void {
    handleThemeSlotChange(this, slot, asset);
  }

  onThemeAudioChanged(
    slot: string,
    field: "type" | "url" | "text",
    value: any,
  ): void {
    handleThemeAudioChange(this, slot, field, value);
  }

  get canSetAllAudioToNone(): boolean {
    const theme = this.editingTheme;
    return (
      this.isEditMode &&
      !this.isSaving &&
      !this.isAutoSaving &&
      !!theme &&
      this.mainAudioSlots.some(
        ({ key }) => theme.audio_slots?.[key]?.type !== "none",
      )
    );
  }

  onSetAllAudioToNone(): void {
    const theme = this.editingTheme;
    if (!theme || !this.canSetAllAudioToNone) return;

    for (const { key } of this.mainAudioSlots) {
      if (theme.audio_slots?.[key]?.type !== "none") {
        applyAudioConfigUpdate(theme, key, "type", "none");
      }
    }
    this.captureState();
  }

  onAudioAssetSelected(slot: string, asset: any): void {
    const assetId = asset?.model?.entityId || asset?.entity_id || asset?.id;
    if (assetId) {
      this.onThemeAudioChanged(slot, "url", assetId);
    }
  }

  onDriverAudioOverrideChange(event: {
    key: string;
    config: AudioConfig | null;
  }): void {
    handleDriverAudioOverrideChange(this, event);
  }

  onResetDriverAudioOverrides(): void {
    handleResetDriverAudioOverrides(this);
  }

  // --- Expanders ---
  toggleSection(section: keyof ThemeEditorSections): void {
    this.expanderManager.toggle(this.sectionsExpanded, section);
    this.cdr.markForCheck();
  }

  /** A card was opened or closed from its header. */
  setSection(section: keyof ThemeEditorSections, open: boolean): void {
    this.sectionsExpanded[section] = open;
    this.saveSections();
    this.cdr.markForCheck();
  }

  saveSections(): void {
    this.expanderManager.save(this.sectionsExpanded);
  }

  /** The flags, lamps and sounds that the menu's search box can find, by section. */
  searchSlots(): Record<string, ThemeSearchSlot[]> {
    return {
      "theme-flags-section": this.flagSlots.map((f) => ({
        id: themeSlotElementId(f.slot),
        labelKey: f.labelKey,
      })),
      "theme-countdown-section": this.lampSlots.map((l) => ({
        id: themeSlotElementId(l.slot),
        labelKey: l.labelKey,
      })),
      "theme-fuel-section": [
        {
          id: themeSlotElementId("gauge.fuel"),
          labelKey: "UE_HEADER_FUEL_GAUGE",
        },
      ],
      "theme-audio-section": this.mainAudioSlots.map((a) => ({
        id: a.helpId,
        labelKey: a.label,
      })),
    };
  }

  // --- Card summaries (one line under each card title) ---

  get generalSummary(): string {
    const ui = this.displayCustomUIs.find(
      (u) => u.entity_id === this.editingTheme?.uiId,
    );
    return ui
      ? this.translationService.translate(this.getCustomUiDisplayNameKey(ui))
      : "";
  }

  get flagsSummary(): string {
    return this.translationService.translate("THM_SUMMARY_FLAGS", {
      count: this.flagSlots.length,
      groups: this.flagGroups.length,
    });
  }

  get startLightsSummary(): string {
    return this.translationService.translate("THM_SUMMARY_LAMPS", {
      count: this.lampSlots.length,
    });
  }

  get fuelSummary(): string {
    const asset = this.getAssetForSlot("gauge.fuel");
    return (
      asset?.name || this.translationService.translate("THM_SUMMARY_DEFAULT")
    );
  }

  get soundsSummary(): string {
    const on = this.mainAudioSlots.filter(
      ({ key }) => this.getAudioConfigForSlot(key).type !== "none",
    ).length;
    return this.translationService.translate("THM_SUMMARY_SOUNDS", {
      on,
      total: this.mainAudioSlots.length,
    });
  }

  get driverSoundsSummary(): string {
    const count = Object.keys(
      this.editingTheme?.driver_audio_overrides || {},
    ).length;
    return count
      ? this.translationService.translate("THM_SUMMARY_DRIVER_SOUNDS", {
          count,
        })
      : this.translationService.translate("THM_SUMMARY_NO_DRIVER_SOUNDS");
  }

  areAllSectionsExpanded(): boolean {
    return Object.values(this.sectionsExpanded).every(Boolean);
  }

  toggleAllSections(): void {
    const next = !this.areAllSectionsExpanded();
    (
      Object.keys(this.sectionsExpanded) as Array<keyof ThemeEditorSections>
    ).forEach((key) => {
      this.sectionsExpanded[key] = next;
    });
    this.expanderManager.save(this.sectionsExpanded);
    this.cdr.markForCheck();
  }

  // --- Guided Tour ---
  getHelpSteps(): GuideStep[] {
    return ThemeEditorHelpHelper.getHelpSteps(
      this.translationService,
      this.sectionsExpanded,
      () => this.cdr.detectChanges(),
    );
  }

  startHelp(): void {
    this.helpService.startGuide(this.getHelpSteps());
  }

  onBack(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get("returnUrl");
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl);
    } else if (this.navigationService?.canGoBack()) {
      this.navigationService.goBack();
    } else {
      this.router.navigate(["/raceday-setup"]);
    }
  }

  hasChanges(): boolean {
    return this.isDirtyState();
  }

  getUnsavedReasons(): string[] {
    return getThemeUnsavedReasons(
      this.editingTheme,
      this.originalTheme,
      this.allThemes,
      this.translationService,
    );
  }

  confirmDiscard(): Promise<boolean> {
    return this.lifecycle.confirmDiscard();
  }

  canDeactivate(): Promise<boolean> | boolean {
    if (this.isDirtyState()) {
      return this.lifecycle.confirmDiscard();
    }
    return true;
  }
}
