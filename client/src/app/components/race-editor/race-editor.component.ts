import { Location } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { Subscription } from "rxjs";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { AudioSelectorComponent } from "@app/components/shared/audio-selector/audio-selector.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DriverAudioOverridesComponent } from "@app/components/shared/driver-audio-config/driver-audio-overrides.component";
import { EditorEmptyComponent } from "@app/components/shared/editor-empty/editor-empty.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorSectionClickDirective } from "@app/components/shared/editor-section-nav/editor-section-click.directive";
import {
  EditorNavGroup,
  EditorNavOption,
  EditorSectionNavComponent,
} from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { HeatListComponent } from "@app/components/shared/heat-list/heat-list.component";
import { ImageSelectorComponent } from "@app/components/shared/image-selector/image-selector.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { getCustomUiDisplayNameKey } from "@app/components/ui-editor/ui-editor-crud.helper";
import { DataService } from "@app/data.service";
import { AutoSelectDefaultDirective } from "@app/directives/auto-select-default.directive";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import { CustomUI } from "@app/models/custom-ui";
import { AudioConfig } from "@app/models/driver";
import { FuelUsageType, OutOfFuelAction } from "@app/models/fuel_options";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  ConnectionMonitorService,
  ConnectionState,
} from "@app/services/connection-monitor.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { RaceMediaClipboardService } from "@app/services/race-media-clipboard.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";
import { mapToSelectItems, showEmptyEditor } from "@app/utils/editor-utils";
import {
  applyBestLapLevel,
  BestLapLevel,
  bestLapLevel,
} from "@app/utils/tech-flags.utils";

import { FuelGraphHoverPoint, FuelGraphPlot } from "./fuel-graph.helper";
import { RaceEditorCards } from "./race-editor-cards.helper";
import {
  RaceCatalogHost,
  RaceEditorCatalogHelper,
} from "./race-editor-catalog.helper";
import { RaceEditorExportHelper } from "./race-editor-export.helper";
import {
  FuelGraphCacheEntry,
  FuelGraphHost,
  RaceEditorFuelGraphHelper,
} from "./race-editor-fuel-graph.helper";
import { RaceEditorHeatHelper, RaceHeatHost } from "./race-editor-heat.helper";
import { RaceEditorHelpHelper } from "./race-editor-help.helper";
import {
  captureRaceEditorState,
  createDefaultRaceEditorSections,
  createInitialHiddenPlots,
  createRaceLifecycleHelper,
  createRaceUndoManager,
  destroyRaceEditorHost,
  initRaceEditorHost,
} from "./race-editor-lifecycle.helper";
import {
  canSetAllRaceAudioToNone,
  getAssetForRaceSlot,
  getAudioConfigForRaceSlot,
  handleAudioAssetSelected,
  handleCopyRaceMedia,
  handlePasteRaceMedia,
  handleRaceAudioChanged,
  handleRaceDriverAudioOverrideChange,
  handleRaceSlotChanged,
  handleResetRaceDriverAudioOverrides,
  handleSetAllAudioToNone,
  handleSetAllRaceDriverAudioOverridesToNone,
  RACE_AUDIO_SLOT_DEFS,
  RACE_FLAG_SLOT_DEFS,
  RACE_FUEL_GAUGE_SLOT_DEF,
  RACE_LAMP_SLOT_DEFS,
  resolveRaceAudioUrl,
  resolveRaceSlotUrl,
} from "./race-editor-media.helper";
import { RaceEditorNavState } from "./race-editor-nav.helper";
import { RaceEditorNormalizationHelper } from "./race-editor-normalization.helper";
import {
  RaceEditorPersistenceHelper,
  RacePersistenceHost,
} from "./race-editor-persistence.helper";
import { RaceEditorPracticeHelper } from "./race-editor-practice.helper";
import { RaceEditorScoringHelper } from "./race-editor-scoring.helper";
import {
  RaceEditorSections,
  RaceEditorUiHelper,
} from "./race-editor-ui.helper";
import {
  RaceConnectionHost,
  RaceEditorValidationHelper,
  RaceValidationHost,
} from "./race-editor-validation.helper";
import { RacePracticeFormatComponent } from "./race-practice-format/race-practice-format.component";

@Component({
  standalone: true,
  selector: "app-race-editor",
  templateUrl: "./race-editor.component.html",
  styleUrls: ["./race-editor.component.css"],
  imports: [
    EditorEmptyComponent,
    AcknowledgementModalComponent,
    AudioSelectorComponent,
    AutoSelectDefaultDirective,
    EditorPanelToggleComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    EditorSectionClickDirective,
    EditorTitleComponent,
    FormsModule,
    HeatListComponent,
    ImageSelectorComponent,
    RacePracticeFormatComponent,
    TranslatePipe,
    ConfirmationModalComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    DriverAudioOverridesComponent,
  ],
})
export class RaceEditorComponent
  implements
    OnInit,
    OnDestroy,
    DirtyComponent,
    FuelGraphHost,
    RacePersistenceHost,
    RaceHeatHost,
    RaceCatalogHost,
    RaceValidationHost,
    RaceConnectionHost
{
  /** The left column folded into a rail. */
  sidePanelCollapsed = false;

  lifecycle!: EditorLifecycleHelper;

  // Delete Race Confirmation Modal
  showDeleteConfirm = false;

  get showDiscardConfirm(): boolean {
    return this.lifecycle.showDiscardConfirm;
  }
  set showDiscardConfirm(val: boolean) {
    this.lifecycle.showDiscardConfirm = val;
  }

  get isNavigationApproved(): boolean {
    return this.lifecycle.isNavigationApproved;
  }
  set isNavigationApproved(val: boolean) {
    this.lifecycle.isNavigationApproved = val;
  }

  get pendingDeactivate(): ((value: boolean) => void) | null {
    return this.lifecycle.pendingDeactivate;
  }
  set pendingDeactivate(val: ((value: boolean) => void) | null) {
    this.lifecycle.pendingDeactivate = val;
  }
  isReverting = false;
  isSwitchingSelection = false;
  editingRace: any;
  originalRace: any;
  selectedRace: any;
  selectedRaceId?: string;
  raceSelectItems: { id: string; name: string }[] = [];
  isEditMode: boolean = false;
  isPreservingEditModeOnNavigation: boolean = false;
  transitionToReadOnlyOnSave: boolean = false;
  isLoading: boolean = true;
  isSaving: boolean = false;
  isAutoSaving: boolean = false;
  scale: number = 1;
  public navigateBackOnSave = false;
  undoManager: UndoManager<any>;
  tracks: Track[] = [];
  layouts: CustomUI[] = [];
  mediaAssets: any[] = [];
  soundAssets: any[] = [];
  readonly flagSlotDefs = RACE_FLAG_SLOT_DEFS;
  readonly lampSlotDefs = RACE_LAMP_SLOT_DEFS;
  readonly fuelGaugeSlotDef = RACE_FUEL_GAUGE_SLOT_DEF;
  readonly audioSlotDefs = RACE_AUDIO_SLOT_DEFS;
  allRaces: any[] = [];
  get races(): any[] {
    return this.allRaces;
  }
  set races(val: any[]) {
    this.allRaces = val;
  }
  defaultRaceName: string = "";

  focusNameInput() {
    RaceEditorUiHelper.focusElementById("race-name-input");
  }
  driverCount: number = 4;
  generatedHeats: any[] = [];
  customRotationAssets: any[] = [];
  selectedCustomRotationAssetId: string = "";
  customSequenceText: string = "";
  @ViewChild("seasonPositionPointsList")
  seasonPositionPointsList?: ElementRef<HTMLDivElement>;

  heatRotationTypes = [
    "RoundRobin",
    "Bracket",
    "Swiss",
    "CustomRoundRobin",
    "Custom",
  ];
  raceScoringTypes = ["Points", "Time"];
  outOfFuelActions = [
    OutOfFuelAction.DO_NOT_COUNT_LAPS,
    OutOfFuelAction.END_HEAT,
    OutOfFuelAction.POWER_STUTTER,
  ];
  digitalOutOfFuelActions = [
    OutOfFuelAction.DO_NOT_COUNT_LAPS,
    OutOfFuelAction.END_HEAT,
  ];

  private static readonly EMPTY_LABELS: string[] = [];
  subscriptions: Subscription[] = [];

  // Connection Monitoring
  isConnectionLost = false;
  connectionSubscription: Subscription | null = null;

  // Acknowledgement modal properties
  showAckModal: boolean = false;
  ackModalTitle: string = "";
  ackModalMessage: string = "";

  sectionsExpanded: RaceEditorSections = createDefaultRaceEditorSections();

  isConfigValid(): boolean {
    return RaceEditorValidationHelper.isConfigValid(this);
  }

  isDirtyState(): boolean {
    return RaceEditorValidationHelper.isDirtyState(
      this.undoManager,
      this.editingRace,
      this.originalRace,
    );
  }

  hasChanges(): boolean {
    return this.isDirtyState();
  }

  getUnsavedReasons(): string[] {
    return RaceEditorValidationHelper.getUnsavedReasons(this);
  }

  get discardMessage(): string {
    return this.lifecycle.discardMessage;
  }

  confirmDiscard(): Promise<boolean> {
    return this.lifecycle.confirmDiscard();
  }

  onConfirmDiscard() {
    this.lifecycle.onConfirmDiscard(() => {
      if (this.originalRace) {
        this.selectRace(this.originalRace);
      } else if (this.allRaces.length > 0) {
        this.selectRace(this.allRaces[0]);
      }
      this.isEditMode = false;
    });
  }

  onCancelDiscard() {
    this.lifecycle.onCancelDiscard();
  }

  onSelectRaceById(id: string) {
    RaceEditorUiHelper.onSelectRaceById(this, id);
  }

  onToggleEditMode() {
    RaceEditorUiHelper.onToggleEditMode(this);
  }

  onAddNewRace() {
    RaceEditorUiHelper.onAddNewRace(this);
  }

  get isEmpty(): boolean {
    return !this.isLoading && !this.isSaving && this.allRaces.length === 0;
  }

  readonly showEmpty = () =>
    showEmptyEditor(this, "selectedRace", "selectedRaceId");

  startNewRace() {
    RaceEditorPersistenceHelper.startNewRace(this);
  }

  onDeleteRace() {
    this.deleteRace();
  }

  deleteRace() {
    RaceEditorPersistenceHelper.deleteRace(this);
  }

  onCancelDelete() {
    this.showDeleteConfirm = false;
  }

  onConfirmDelete() {
    RaceEditorPersistenceHelper.onConfirmDelete(this);
  }

  onBackClicked() {
    RaceEditorUiHelper.onBackClicked(this);
  }

  onBack() {
    RaceEditorUiHelper.navigateBack(this.route, this.router, () => {
      this.isNavigationApproved = true;
    });
  }

  scrollToAndExpandSection(tabId: string) {
    RaceEditorUiHelper.scrollToAndExpandSection(tabId, this.sectionsExpanded);
    this.cdr.detectChanges();
  }

  protected readonly nav = new RaceEditorNavState(this);
  /** The section cards and the left column (summaries, switches, folding). */
  protected readonly cards = new RaceEditorCards(this);
  get activeSectionId(): string | null {
    return this.nav.activeSectionId;
  }
  get activeOptionId(): string | null {
    return this.nav.activeOptionId;
  }
  get raceNavGroups(): EditorNavGroup[] {
    return this.nav.groups;
  }
  get raceNavOptions(): EditorNavOption[] {
    return this.nav.options;
  }
  openSection(id: string) {
    this.nav.openSection(id);
  }
  openOption(option: EditorNavOption) {
    this.nav.openOption(option);
  }
  onSectionsScroll(event: Event) {
    this.nav.onScroll(event);
  }

  toggleSection(
    section: keyof typeof this.sectionsExpanded,
    forcedState?: boolean,
  ) {
    RaceEditorUiHelper.toggleSection(
      this.sectionsExpanded,
      section,
      forcedState,
    );
  }

  areAllSectionsExpanded(): boolean {
    return RaceEditorUiHelper.areAllSectionsExpanded(this.sectionsExpanded);
  }

  toggleAllSections(forcedState?: boolean) {
    RaceEditorUiHelper.toggleAllSections(this.sectionsExpanded, forcedState);
  }

  loadExpanderState() {
    this.sectionsExpanded = RaceEditorUiHelper.loadExpanderState(
      this.sectionsExpanded,
    );
  }

  saveDriverCount() {
    RaceEditorUiHelper.saveDriverCount(this.driverCount);
  }

  loadDriverCount() {
    this.driverCount = RaceEditorUiHelper.loadDriverCount();
  }

  get isNameInvalid(): boolean {
    return RaceEditorValidationHelper.isNameInvalid(
      this.isLoading,
      this.editingRace,
      () => this.isNameDuplicate(),
    );
  }

  get isRotationInvalid(): boolean {
    return RaceEditorValidationHelper.isRotationInvalid(
      this.editingRace,
      this.tracks,
    );
  }

  get isStepUpInvalid(): boolean {
    return RaceEditorValidationHelper.isStepUpInvalid(
      this.editingRace,
      this.tracks,
    );
  }

  get maxStepUp(): number {
    const track = (this.tracks || []).find(
      (t) => t.entity_id === this.editingRace?.track_entity_id,
    );
    const numLanes = track?.lanes?.length || 0;
    return Math.max(0, numLanes - 1);
  }

  get currentTrackHasPerLaneRelays(): boolean {
    return RaceEditorValidationHelper.currentTrackHasPerLaneRelays(
      this.editingRace,
      this.tracks,
    );
  }

  onStepUpChange(_value?: number): void {
    this.captureState();
  }

  constructor(
    public route: ActivatedRoute,
    public router: Router,
    public dataService: DataService,
    public translationService: TranslationService,
    public cdr: ChangeDetectorRef,
    public location: Location,
    private helpService: HelpService,
    private settingsService: SettingsService,
    public connectionMonitor: ConnectionMonitorService,
    private raceConnectionService: RaceConnectionService,
    public logger: LoggerService,
    public navigationService: NavigationService,
    public mediaClipboard: RaceMediaClipboardService,
  ) {
    this.undoManager = createRaceUndoManager(this);
    this.lifecycle = createRaceLifecycleHelper(this);
  }

  ngOnInit() {
    initRaceEditorHost(this);
  }

  private initDriverCount() {
    RaceEditorCatalogHelper.initDriverCount(this);
  }

  private initRouteHandling() {
    RaceEditorCatalogHelper.initRouteHandling(this);
  }

  private loadDefaultRace() {
    RaceEditorCatalogHelper.loadDefaultRace(this);
  }

  ngOnDestroy() {
    destroyRaceEditorHost(this);
  }

  @HostListener("window:resize")
  onResize() {
    this.updateScale();
  }

  @HostListener("window:keydown", ["$event"])
  onKeyDown(event: KeyboardEvent) {
    RaceEditorUiHelper.handleKeyboardEvent(
      event,
      this.isEditMode,
      () => this.undoManager.undo(),
      () => this.undoManager.redo(),
    );
  }

  private updateScale() {
    this.scale = RaceEditorUiHelper.calculateScale(
      window.innerWidth,
      window.innerHeight,
    );
  }

  monitorConnection() {
    this.connectionSubscription =
      this.connectionMonitor.connectionState$.subscribe((state) => {
        this.isConnectionLost = state === ConnectionState.DISCONNECTED;

        if (this.isConnectionLost) {
          this.handleConnectionLoss();
        }
      });
  }

  handleConnectionLoss() {
    RaceEditorUiHelper.handleConnectionLoss(this);
  }

  selectRace(race: any) {
    RaceEditorPersistenceHelper.selectRace(this, race);
  }

  loadRace(id: string) {
    RaceEditorPersistenceHelper.loadRace(this, id);
  }

  loadLayouts() {
    RaceEditorCatalogHelper.loadLayouts(this);
  }

  loadMediaAssets() {
    RaceEditorCatalogHelper.loadMediaAssets(this);
  }

  getLayoutDisplayNameKey(layout: CustomUI): string {
    return getCustomUiDisplayNameKey(layout, this.translationService);
  }

  loadTracks() {
    RaceEditorCatalogHelper.loadTracks(this);
  }

  loadCustomRotationAssets() {
    RaceEditorHeatHelper.loadCustomRotationAssets(this);
  }

  get filteredCustomRotationAssets() {
    return RaceEditorHeatHelper.getFilteredCustomRotationAssets(
      this.tracks,
      this.customRotationAssets,
      this.editingRace,
    );
  }

  syncSelectedCustomRotationAsset() {
    RaceEditorHeatHelper.syncSelectedCustomRotationAsset(this);
  }

  onCustomRotationAssetChange() {
    RaceEditorHeatHelper.onCustomRotationAssetChange(this);
  }

  getDefaultLayoutId(): string {
    return RaceEditorCatalogHelper.getDefaultLayoutId(this.layouts);
  }

  createDefaultRaceTemplate(trackId: string, layoutId: string): any {
    return RaceEditorNormalizationHelper.createDefaultRaceTemplate(
      trackId,
      layoutId,
    );
  }

  get editingSettings() {
    return this.settingsService.getSettings();
  }

  get previewTTSContext() {
    return {
      driver: { name: "Driver", nickname: "Driver" },
      lane: 1,
      lap: 1,
      lapTime: 3.45,
    };
  }

  getAssetForSlot(slot: string): any | undefined {
    return getAssetForRaceSlot(this.editingRace, slot, this.mediaAssets);
  }

  getFlagUrl(slot: string): string | undefined {
    return resolveRaceSlotUrl(
      this.editingRace,
      slot,
      this.mediaAssets,
      this.dataService,
    );
  }

  getLampUrl(slot: string): string | undefined {
    return resolveRaceSlotUrl(
      this.editingRace,
      slot,
      this.mediaAssets,
      this.dataService,
    );
  }

  getFuelGaugeUrl(): string | undefined {
    return resolveRaceSlotUrl(
      this.editingRace,
      this.fuelGaugeSlotDef.slot,
      this.mediaAssets,
      this.dataService,
    );
  }

  getAudioConfigForSlot(slot: string): AudioConfig {
    return getAudioConfigForRaceSlot(this.editingRace, slot);
  }

  getAudioUrl(slot: string): string | undefined {
    return resolveRaceAudioUrl(
      this.editingRace,
      slot,
      this.soundAssets,
      this.dataService,
    );
  }

  onRaceSlotChanged(slot: string, asset: any): void {
    handleRaceSlotChanged(this, slot, asset);
  }

  onRaceAudioChanged(
    slot: string,
    field: "type" | "url" | "text",
    value: any,
  ): void {
    handleRaceAudioChanged(this, slot, field, value);
  }

  onAudioAssetSelected(slot: string, asset: any): void {
    handleAudioAssetSelected(this, slot, asset);
  }

  get canSetAllAudioToNone(): boolean {
    return this.isEditMode && canSetAllRaceAudioToNone(this.editingRace);
  }

  onSetAllAudioToNone(): void {
    handleSetAllAudioToNone(this);
  }

  onRaceDriverAudioOverrideChange(event: {
    key: string;
    config: AudioConfig | null;
  }): void {
    handleRaceDriverAudioOverrideChange(this, event);
  }

  onResetRaceDriverAudioOverrides(): void {
    handleResetRaceDriverAudioOverrides(this);
  }

  onSetAllRaceDriverAudioOverridesToNone(
    overrides: Record<string, AudioConfig>,
  ): void {
    handleSetAllRaceDriverAudioOverridesToNone(this, overrides);
  }

  get hasCopiedMedia(): boolean {
    return this.mediaClipboard.hasCopied();
  }

  copyMediaSettings(): void {
    handleCopyRaceMedia(this);
  }

  pasteMediaSettings(): void {
    handlePasteRaceMedia(this);
  }

  createNewRace() {
    RaceEditorCatalogHelper.createNewRace(this);
  }

  onInputFocus() {
    this.undoManager.onInputFocus();
  }

  onInputChange() {
    this.undoManager.onInputChange();
  }

  onInputBlur() {
    this.undoManager.onInputBlur();
  }

  get customRotationSequenceString(): string {
    return RaceEditorHeatHelper.getCustomRotationSequenceString(
      this.editingRace,
    );
  }

  syncSequenceTextFromModel() {
    RaceEditorHeatHelper.syncSequenceTextFromModel(this);
  }

  onCustomSequenceChange() {
    RaceEditorHeatHelper.onCustomSequenceChange(this);
  }

  get groupIndices(): number[] {
    return RaceEditorHeatHelper.getGroupIndices(this.editingRace);
  }

  getGroupNameInput(index: number): string {
    return RaceEditorHeatHelper.getGroupNameInput(this.editingRace, index);
  }

  setGroupNameInput(index: number, value: string): void {
    RaceEditorHeatHelper.setGroupNameInput(this.editingRace, index, value, () =>
      this.captureState(),
    );
  }

  /** Practice races start out of the driver rankings; the user can switch them back on (#1252). */
  onPracticeChange(practice: boolean): void {
    this.editingRace.practice = practice;
    this.editingRace.exclude_from_rankings = practice;
    if (!practice) RaceEditorPracticeHelper.onPracticeOff(this.editingRace);
    this.captureState();
  }

  captureState() {
    captureRaceEditorState(this);
  }

  /** Set while "Custom %" is picked, so a custom value equal to a preset stays custom. */
  techFlagsBestLapCustom = false;

  get techFlagsBestLapLevel(): BestLapLevel {
    const flags = this.editingRace?.tech_flag_options;
    return flags ? bestLapLevel(flags, this.techFlagsBestLapCustom) : "medium";
  }

  setTechFlagsBestLapLevel(level: BestLapLevel) {
    this.techFlagsBestLapCustom = level === "percent";
    applyBestLapLevel(this.editingRace.tech_flag_options, level);
    this.captureState();
  }

  enforceFuelRules() {
    RaceEditorScoringHelper.enforceFuelRules(this.editingRace, this.tracks);
  }

  get hasDigitalFuel(): boolean {
    return RaceEditorScoringHelper.hasDigitalFuel(
      this.editingRace,
      this.tracks,
    );
  }

  getAnalogFuelTooltip(): string {
    return RaceEditorScoringHelper.getAnalogFuelTooltip(
      this.editingRace,
      this.tracks,
      this.translationService,
    );
  }

  getDigitalFuelTooltip(): string {
    return RaceEditorScoringHelper.getDigitalFuelTooltip(
      this.editingRace,
      this.tracks,
      this.translationService,
    );
  }

  onRotationTypeChange() {
    RaceEditorHeatHelper.onRotationTypeChange(this);
  }

  onLaneSelected(laneIndex: number) {
    RaceEditorHeatHelper.onLaneSelected(this, laneIndex);
  }

  onDriverCountChange() {
    RaceEditorHeatHelper.onDriverCountChange(this);
  }

  loadHeats() {
    RaceEditorHeatHelper.loadHeats(this);
  }

  private autoSaveRace(): Promise<any> {
    return RaceEditorPersistenceHelper.autoSaveRace(this);
  }

  updateRace(isAutoSave: boolean = false): Promise<any> {
    return RaceEditorPersistenceHelper.updateRace(this, isAutoSave);
  }

  saveAsNew() {
    RaceEditorPersistenceHelper.saveAsNew(this);
  }

  updateRaceSelectItems() {
    this.raceSelectItems = mapToSelectItems(this.allRaces);
  }

  loadRaces() {
    RaceEditorPersistenceHelper.loadRaces(this);
  }

  // Export / Import Configuration
  @ViewChild("configFileInput")
  configFileInputRef!: ElementRef<HTMLInputElement>;

  onExportRaceConfig(): void {
    RaceEditorExportHelper.exportRaceConfig(this);
  }

  onImportRaceConfig(): void {
    if (this.isEditMode || this.isSaving) {
      return;
    }
    RaceEditorExportHelper.triggerImport(
      this.configFileInputRef?.nativeElement,
    );
  }

  onConfigFileSelected(event: Event): void {
    if (this.isEditMode || this.isSaving) {
      return;
    }
    RaceEditorExportHelper.handleFileSelected(this, event);
  }

  isNameDuplicate(): boolean {
    return RaceEditorPersistenceHelper.isNameDuplicate(
      this.editingRace,
      this.races,
    );
  }

  generateUniqueName(baseName: string, forceSuffix: boolean = false): string {
    return RaceEditorPersistenceHelper.generateUniqueName(
      baseName,
      this.allRaces,
      forceSuffix,
    );
  }

  canSaveAsNew(): boolean {
    return RaceEditorPersistenceHelper.canSaveAsNew(this.editingRace);
  }

  buildRacePayload(editingRace: any = this.editingRace): any {
    return RaceEditorNormalizationHelper.buildRacePayload(editingRace);
  }

  canUpdate(): boolean {
    return RaceEditorPersistenceHelper.canUpdate(this);
  }

  getUpdateTooltip(): string {
    return RaceEditorPersistenceHelper.getUpdateTooltip(this);
  }

  showError(title: string, message: string) {
    this.ackModalTitle = title;
    this.ackModalMessage = message;
    this.showAckModal = true;
  }

  closeAckModal() {
    this.showAckModal = false;
  }

  // Fuel Graph Hover State
  hoveredPoint: FuelGraphHoverPoint | null = null;

  hiddenPlots = createInitialHiddenPlots();

  // Cache for graph performance
  usageGraphCache: FuelGraphCacheEntry | null = null;
  pitGraphCache: FuelGraphCacheEntry | null = null;
  digitalUsageGraphCache: FuelGraphCacheEntry | null = null;
  digitalPitGraphCache: FuelGraphCacheEntry | null = null;

  draggingNode: {
    mode: "analog" | "digital";
    index: number;
  } | null = null;
  previousAnalogPreset: FuelUsageType | string = FuelUsageType.LINEAR;
  previousDigitalPreset: FuelUsageType | string = FuelUsageType.LINEAR;

  togglePlotVisibility(
    graphId: "analog_usage" | "analog_pit" | "digital_usage" | "digital_pit",
    type: FuelUsageType | string,
  ) {
    RaceEditorFuelGraphHelper.togglePlotVisibility(this, graphId, type);
  }

  isPlotHidden(
    graphId: "analog_usage" | "analog_pit" | "digital_usage" | "digital_pit",
    type: FuelUsageType | string,
  ): boolean {
    return RaceEditorFuelGraphHelper.isPlotHidden(this, graphId, type);
  }

  getFuelUsageFastestTime(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageFastestTime(this.editingRace);
  }

  getFuelUsageMaxUsage(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageMaxUsage(this.editingRace);
  }

  getFuelUsageSlowestTime(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageSlowestTime(this.editingRace);
  }

  getFuelUsageMinUsage(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageMinUsage(this.editingRace);
  }

  getFuelUsageReferenceTime(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageReferenceTime(
      this.editingRace,
    );
  }

  getFuelUsageMinTime(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageMinTime(this.editingRace);
  }

  getFuelUsageMaxTime(): number {
    return RaceEditorFuelGraphHelper.getFuelUsageMaxTime(this.editingRace);
  }

  getFuelUsageTimeRange(): string {
    return RaceEditorFuelGraphHelper.getFuelUsageTimeRange(this.editingRace);
  }

  getFuelUsageXLabels(): string[] {
    return RaceEditorFuelGraphHelper.getFuelUsageXLabels(this.editingRace);
  }

  getPitGraphYLabels(): string[] {
    return RaceEditorFuelGraphHelper.getPitGraphYLabels(this.editingRace);
  }

  getFuelUsagePlots(): FuelGraphPlot[] {
    return RaceEditorFuelGraphHelper.getFuelUsagePlots(this);
  }

  getFuelUsagePath(): string {
    return RaceEditorFuelGraphHelper.getFuelUsagePath(this);
  }

  getFuelUsageYLabels(): string[] {
    return RaceEditorFuelGraphHelper.getFuelUsageYLabels(this);
  }

  getPitGraphPlots(): FuelGraphPlot[] {
    return RaceEditorFuelGraphHelper.getPitGraphPlots(this);
  }

  getPitGraphPath(): string {
    return RaceEditorFuelGraphHelper.getPitGraphPath(this);
  }

  getPitGraphXLabels(): string[] {
    return RaceEditorFuelGraphHelper.getPitGraphXLabels(this);
  }

  getDigitalUsagePlots(): FuelGraphPlot[] {
    return RaceEditorFuelGraphHelper.getDigitalUsagePlots(this);
  }

  getDigitalUsagePath(): string {
    return RaceEditorFuelGraphHelper.getDigitalUsagePath(this);
  }

  getDigitalUsageYLabels(): string[] {
    return RaceEditorFuelGraphHelper.getDigitalUsageYLabels(this);
  }

  getDigitalPitPlots(): FuelGraphPlot[] {
    return RaceEditorFuelGraphHelper.getDigitalPitPlots(this);
  }

  getDigitalPitPath(): string {
    return RaceEditorFuelGraphHelper.getDigitalPitPath(this);
  }

  getDigitalPitXLabels(): string[] {
    return RaceEditorFuelGraphHelper.getDigitalPitXLabels(this);
  }

  onGraphMouseMove(event: MouseEvent, type: "usage" | "pit") {
    RaceEditorFuelGraphHelper.onGraphMouseMove(this, event, type);
  }

  onDigitalGraphMouseMove(event: MouseEvent, type: "usage" | "pit") {
    RaceEditorFuelGraphHelper.onDigitalGraphMouseMove(this, event, type);
  }

  onGraphMouseLeave() {
    RaceEditorFuelGraphHelper.onGraphMouseLeave(this);
  }

  isCustomCurve(mode: "analog" | "digital"): boolean {
    return RaceEditorFuelGraphHelper.isCustomCurve(this.editingRace, mode);
  }

  onUsageTypeChange(mode: "analog" | "digital", newType: any) {
    RaceEditorFuelGraphHelper.onUsageTypeChange(this, mode, newType);
  }

  initAnalogCustomCurve(
    fromPreset: FuelUsageType | string = FuelUsageType.LINEAR,
  ) {
    RaceEditorFuelGraphHelper.initAnalogCustomCurve(
      this.editingRace,
      fromPreset,
    );
  }

  initDigitalCustomCurve(
    fromPreset: FuelUsageType | string = FuelUsageType.LINEAR,
  ) {
    RaceEditorFuelGraphHelper.initDigitalCustomCurve(
      this.editingRace,
      fromPreset,
    );
  }

  resetCustomCurveToPreset(
    mode: "analog" | "digital",
    preset: "LINEAR" | "QUADRATIC" | "CUBIC",
  ) {
    RaceEditorFuelGraphHelper.resetCustomCurveToPreset(this, mode, preset);
  }

  getAnalogCurveMaxMultiplier(): number {
    return RaceEditorFuelGraphHelper.getAnalogCurveMaxMultiplier(
      this.editingRace,
    );
  }

  getDigitalCurveMaxMultiplier(): number {
    return RaceEditorFuelGraphHelper.getDigitalCurveMaxMultiplier(
      this.editingRace,
    );
  }

  getAnalogControlNodes(): Array<{
    svgX: number;
    svgY: number;
    x: number;
    y: number;
  }> {
    return RaceEditorFuelGraphHelper.getAnalogControlNodes(this);
  }

  getDigitalControlNodes(): Array<{
    svgX: number;
    svgY: number;
    x: number;
    y: number;
  }> {
    return RaceEditorFuelGraphHelper.getDigitalControlNodes(this.editingRace);
  }

  startDragNode(
    event: MouseEvent | TouchEvent,
    mode: "analog" | "digital",
    index: number,
  ) {
    RaceEditorFuelGraphHelper.startDragNode(this, event, mode, index);
  }

  @HostListener("window:mousemove", ["$event"])
  @HostListener("window:touchmove", ["$event"])
  onWindowMouseMove(event: MouseEvent | TouchEvent) {
    RaceEditorFuelGraphHelper.onWindowMouseMove(this, event);
  }

  @HostListener("window:mouseup")
  @HostListener("window:touchend")
  onWindowMouseUp() {
    RaceEditorFuelGraphHelper.onWindowMouseUp(this);
  }

  onCurveSvgClick(event: MouseEvent, mode: "analog" | "digital") {
    RaceEditorFuelGraphHelper.onCurveSvgClick(this, event, mode);
  }

  deleteControlNode(
    event: MouseEvent,
    mode: "analog" | "digital",
    index: number,
  ) {
    RaceEditorFuelGraphHelper.deleteControlNode(this, event, mode, index);
  }

  getHelpSteps(): GuideStep[] {
    return RaceEditorHelpHelper.getHelpSteps(
      this.translationService,
      this.sectionsExpanded,
      () => this.cdr.detectChanges(),
      !!this.editingRace?.practice,
    );
  }

  addSeasonPositionPoint(): void {
    RaceEditorScoringHelper.addSeasonPositionPoint(
      this.editingRace,
      () => this.captureState(),
      () =>
        RaceEditorUiHelper.scrollElementToBottom(
          this.seasonPositionPointsList?.nativeElement,
        ),
    );
  }

  removeSeasonPositionPoint(index: number): void {
    RaceEditorScoringHelper.removeSeasonPositionPoint(
      this.editingRace,
      index,
      () => this.captureState(),
    );
  }

  syncHeatPositionPoints(): void {
    RaceEditorScoringHelper.syncHeatPositionPoints(
      this.editingRace,
      this.tracks,
    );
    RaceEditorScoringHelper.syncPointsScoringHeatPositionPoints(
      this.editingRace,
      this.tracks,
    );
  }

  onOverallRankingMethodChange(method: string): void {
    RaceEditorScoringHelper.onOverallRankingMethodChange(
      this.editingRace,
      this.tracks,
      this.sectionsExpanded,
      () => this.captureState(),
      method,
    );
  }

  startHelp() {
    this.helpService.startGuide(this.getHelpSteps());
  }

  openRaceEloExplorer(): void {
    RaceEditorUiHelper.openRaceEloExplorer(this.router, this.selectedRaceId);
  }
}

export {
  getAnalogFuelUsage,
  getDigitalFuelUsage,
  interpolateFuelCurveClient,
} from "./fuel-graph.helper";
