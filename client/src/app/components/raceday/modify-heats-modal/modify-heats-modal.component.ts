import {
  CdkDrag,
  CdkDragDrop,
  CdkDragEnd,
  CdkDragMove,
  CdkDropList,
  DragDropModule,
} from "@angular/cdk/drag-drop";
import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  HostListener,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeStyle } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { Subscription } from "rxjs";
import { rotationGroupColor } from "@app/components/asset-manager/custom-rotation-editor/rotation-checks.utils";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { CarPickDialogComponent } from "@app/components/shared/car-pick-dialog/car-pick-dialog.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import {
  HeatDividerInfo,
  loadShowGroupDividersPreference,
  loadShowStepDividersPreference,
  saveShowGroupDividersPreference,
  saveShowStepDividersPreference,
} from "@app/components/shared/heats-filter-bar/heats-filter.utils";
import { HeatsFilterBarComponent } from "@app/components/shared/heats-filter-bar/heats-filter-bar.component";
import { HeatsGridDividerComponent } from "@app/components/shared/heats-grid-divider/heats-grid-divider.component";
import {
  UndoEventType,
  UndoManager,
} from "@app/components/shared/undo-redo-controls/undo-manager";
import { DataService } from "@app/data.service";
import { CarChoice } from "@app/models/car-choice";
import { Driver } from "@app/models/driver";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Team } from "@app/models/team";
import { Track } from "@app/models/track";
import { AvatarUrlPipe } from "@app/pipes/avatar-url.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { GuideStep } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { TeammateUtils } from "@app/utils/teammate.utils";

import {
  DropContext,
  DropResult,
  ModifyHeatsService,
} from "./modify-heats.service";
import {
  createLaneChoiceController,
  createModifyHeatsUndoManager,
  executeApplyLaneChoice,
  executeLaneCheck,
  handleExitConfirm,
  handleGroupChange,
  handleHeatDropHelper,
  handleHeatMouseMove,
  handlePointMouseMove,
  handleStepChange,
  handleTeammateChange,
  handleToggleStepUpBoundary,
  initModifyHeatsLifecycle,
  navigateToEditorHelper,
  performAutoSave,
  refreshModifyHeatsPools,
  removeDriverFromHeatHelper,
  removeHeatHelper,
  runRegenerateWorkflow,
  syncStepUpBoundaries,
} from "./modify-heats-actions.helper";
import { ModifyHeatsCars } from "./modify-heats-cars";
import { ModifyHeatsExpanders } from "./modify-heats-expanders.helper";
import { HeatGridStats } from "./modify-heats-grid-stats";
import { LaneChoiceSlot } from "./modify-heats-lane-choice.helper";
import {
  calculateModalScale,
  collectHeatCardBounds,
  getContrastTextColor,
  getDatabaseItemTrackId,
  getLastStartedHeatIndex,
  getModifyHeatsValidationError,
  getOriginalHeatDisplay as getOriginalHeatDisplayHelper,
  getParticipantAvatar,
  getParticipantKey,
  getParticipantMeta,
  getParticipantName,
  getParticipantNickname,
  getParticipantPoolMeta,
  HeatCardBounds,
  HeatDropAction,
  isDriver,
  isHeatStarted as isHeatStartedHelper,
  isParticipantInStartedHeat,
  isPlaceholderParticipant,
  isStepUpParticipant,
  isTeam,
  ModifyHeatsState,
  revertSaveFailure,
  shouldShowOriginalHeatTag as shouldShowOriginalHeatTagHelper,
  validateGroupSequence,
} from "./modify-heats-modal.utils";
import {
  addHeatToState,
  AvailableGroup,
  AvailableStep,
  buildModifyHeatsHelpSteps,
  canEnterDriverDropListPredicate,
  canEnterHeatsGridPredicate,
  cloneInitialHeats,
  DriverHighlightManager,
  filterHeatsByGroupAndStep,
  getAvailableGroups,
  getAvailableSteps,
  getCustomGroupName,
  getDriverHeatDataInLaneHelper,
  getDropdownArrowBg as createDropdownArrowBg,
  getHeatDriverMeta as extractHeatDriverMeta,
  getHeatValidationWarning,
  getModifyHeatsDivider,
  getParticipantDriverStats,
  getParticipantGroupBadge,
  getParticipantStepBadge,
  handleUndoRedoKey,
  HeatDragDropController,
  isHeatIncompatibleWithDraggedParticipant,
  isStepUpEnabledHelper,
  resolveDraggedParticipant,
} from "./modify-heats-ui.helper";

@Component({
  standalone: true,
  selector: "app-modify-heats-modal",
  templateUrl: "./modify-heats-modal.component.html",
  styleUrls: [
    "./modify-heats-modal.component.css",
    "./modify-heats-grid.component.css",
  ],
  imports: [
    CommonModule,
    FormsModule,
    DragDropModule,
    TranslatePipe,
    AvatarUrlPipe,
    EditorTitleComponent,
    AcknowledgementModalComponent,
    ConfirmationModalComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    CarPickDialogComponent,
    HeatsFilterBarComponent,
    HeatsGridDividerComponent,
  ],
})
export class ModifyHeatsModalComponent implements OnInit, OnDestroy {
  private raceService = inject(RaceService);
  private raceConnectionService = inject(RaceConnectionService);
  private settingsService = inject(SettingsService);
  private route = inject(ActivatedRoute);
  private translationService = inject(TranslationService);

  raceInput = input<Race | undefined>(undefined);
  trackInput = input<Track | undefined>(undefined);
  participantsInput = input<RaceParticipant[]>([]);
  heatsInput = input<Heat[]>([]);
  currentHeatNumberInput = input<number | undefined>(undefined);
  raceStateInput = input<RaceState | undefined>(undefined);
  close = output<boolean>();

  private localRaceState = signal<RaceState>(RaceState.NOT_STARTED);
  private localCurrentHeatNumber = signal<number | undefined>(undefined);

  race = computed(() => this.raceInput() || this.raceService.getRace()!);
  track = computed(
    () =>
      this.trackInput() ||
      this.raceInput()?.track ||
      this.raceService.getRace()?.track!,
  );
  participants = computed(() => {
    const list =
      this.participantsInput().length > 0
        ? this.participantsInput()
        : this.raceService.getParticipants();
    return [...list].sort((a, b) => (a.seed || 0) - (b.seed || 0));
  });
  heats = computed(() =>
    this.heatsInput().length > 0
      ? this.heatsInput()
      : this.raceService.getHeats(),
  );
  currentHeatNumber = computed(() =>
    this.currentHeatNumberInput() !== undefined
      ? this.currentHeatNumberInput()!
      : (this.localCurrentHeatNumber() ??
        this.raceService.getCurrentHeat()?.heatNumber ??
        0),
  );
  raceState = computed(() =>
    this.raceStateInput() !== undefined
      ? this.raceStateInput()!
      : this.localRaceState(),
  );

  protected localHeats: Heat[] = [];
  protected localParticipants: RaceParticipant[] = [];
  protected driverPool: RaceParticipant[] = [];
  protected stepUpPool: RaceParticipant[] = [];
  protected databaseDrivers: Driver[] = [];
  protected databaseTeams: Team[] = [];
  protected databaseParticipants: (Driver | Team)[] = [];
  protected allDrivers: Driver[] = [];
  // Slotcars (#1210); none per racer when the cars stay in their lanes.
  protected cars = new ModifyHeatsCars(() => this.allDrivers, this.race);
  protected laneChoice = createLaneChoiceController({
    getLocalHeats: () => this.localHeats,
    getRace: () => this.race(),
    getTrack: () => this.track(),
    getCurrentHeatNumber: () => this.currentHeatNumber(),
    isHeatStarted: (h) => this.isHeatStarted(h),
    getCustomGroupName: (grpIdx) => this.getCustomGroupName(grpIdx),
    translationService: this.translationService,
    raceService: this.raceService,
  });
  private savingCount = 0;
  protected get isSaving(): boolean {
    return this.savingCount > 0;
  }
  private bumpSaving = (delta: number): void => {
    this.savingCount += delta;
    this.cdr.detectChanges();
  };
  private showAckError(title: string, message: string): void {
    this.ackModalTitle = title;
    this.ackModalMessage = message;
    this.showAckModal = true;
  }
  protected hasUnsavedChanges = false;
  protected showExitConfirmation = false;
  protected errorMessage = signal<string | undefined>(undefined);
  protected scale = 1;
  zoomLevel = 100;

  isDirtyState = (): boolean => this.undoManager?.hasChanges() ?? false;
  private isRecovering = false;
  protected heatDragController = new HeatDragDropController();
  protected get hoveredHeatIdx(): number {
    return this.heatDragController.hoveredHeatIdx;
  }
  protected set hoveredHeatIdx(val: number) {
    this.heatDragController.hoveredHeatIdx = val;
  }
  protected get isDraggingHeat(): boolean {
    return this.heatDragController.isDraggingHeat;
  }
  protected set isDraggingHeat(val: boolean) {
    this.heatDragController.isDraggingHeat = val;
  }
  protected get heatDropAction(): HeatDropAction {
    return this.heatDragController.heatDropAction;
  }
  protected set heatDropAction(val: HeatDropAction) {
    this.heatDragController.heatDropAction = val;
  }
  protected get activeInsertSlot(): number {
    return this.heatDragController.activeInsertSlot;
  }
  protected allTeams: Team[] = [];
  protected isLoading = false;
  protected equalityReport: any[] | null = null;
  protected isHeatsEqual: boolean = false;
  protected get isRacingDriversCollapsed(): boolean {
    return this.expanders.racingCollapsed;
  }
  protected set isRacingDriversCollapsed(val: boolean) {
    this.expanders.racingCollapsed = val;
  }
  protected get isAvailableDriversCollapsed(): boolean {
    return this.expanders.availableCollapsed;
  }
  protected set isAvailableDriversCollapsed(val: boolean) {
    this.expanders.availableCollapsed = val;
  }
  selectedGroup = signal<number | null>(null);
  selectedStep = signal<number | null>(null);
  showGroupDividers = signal<boolean>(loadShowGroupDividersPreference());
  showStepDividers = signal<boolean>(loadShowStepDividersPreference());
  draggedParticipant: RaceParticipant | null = null;

  toggleGroupDividers = (show: boolean): void => {
    this.showGroupDividers.set(show);
    saveShowGroupDividersPreference(show);
  };
  toggleStepDividers = (show: boolean): void => {
    this.showStepDividers.set(show);
    saveShowStepDividersPreference(show);
  };
  hasGroupFilter = (): boolean => !!this.race()?.group_options?.enabled;
  hasStepFilter = (): boolean => this.isStepUpEnabled;
  isFilterActive = (): boolean =>
    this.selectedGroup() !== null || this.selectedStep() !== null;
  availableGroups = (): AvailableGroup[] =>
    getAvailableGroups(this.race(), this.localHeats, this.translationService);
  availableSteps = (): AvailableStep[] =>
    getAvailableSteps(this.localHeats, this.translationService);
  filteredHeats = (): Heat[] =>
    filterHeatsByGroupAndStep(
      this.localHeats,
      this.selectedGroup(),
      this.selectedStep(),
    );

  getHeatDivider = (index: number): HeatDividerInfo | null =>
    getModifyHeatsDivider(
      this.filteredHeats(),
      index,
      this.isStepUpEnabled,
      this.hasGroupFilter(),
      this.translationService,
      this.race(),
      this.showStepDividers(),
      this.showGroupDividers(),
    );
  private cdr = inject(ChangeDetectorRef);
  private highlightManager = new DriverHighlightManager(this.cdr);
  protected get highlightedDrivers(): Map<string, string> {
    return this.highlightManager.highlightedDrivers;
  }

  private router = inject(Router);
  private logger = inject(LoggerService);
  private sanitizer = inject(DomSanitizer);
  private navigationService =
    inject(NavigationService, { optional: true }) ?? undefined;

  // Acknowledgement modal properties
  protected showAckModal = false;
  protected ackModalTitle = "";
  protected ackModalMessage = "";

  // Undo Manager
  protected undoManager!: UndoManager<ModifyHeatsState>;
  get activeUndoManager(): UndoManager<any> {
    return this.laneChoice.viewMode() === "laneChoice"
      ? this.laneChoice.undoManager
      : this.undoManager;
  }
  private subscriptions: Subscription[] = [];

  // For drag and drop connection
  protected heatDropListIds: string[] = [
    "driver-pool",
    "database-drivers",
    "step-up-pool",
  ];
  protected connectedTo: string[] = [
    "driver-pool",
    "database-drivers",
    "step-up-pool",
  ];

  // Drag and drop predicates
  protected canEnterHeatsGrid = canEnterHeatsGridPredicate;
  protected canEnterSitOutList = (): boolean => false;
  protected canEnterDriverDropList = (
    drag: CdkDrag<any>,
    drop?: CdkDropList<any>,
  ): boolean =>
    canEnterDriverDropListPredicate(
      drag,
      drop,
      this.localHeats,
      this.isStepUpEnabled,
      (h) => this.isHeatStarted(h),
    );

  private modifyHeatsService = inject(ModifyHeatsService);

  constructor(protected dataService: DataService) {
    this.undoManager = createModifyHeatsUndoManager(
      () => ({
        heats: this.localHeats,
        participants: this.localParticipants,
      }),
      (state) => {
        this.localHeats = state.heats;
        this.localParticipants = state.participants;
        this.refreshAllPools(true);
      },
    );
  }

  @HostListener("window:resize")
  onResize() {
    this.updateScale();
  }

  @HostListener("window:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent) {
    handleUndoRedoKey(event, this.activeUndoManager);
  }

  private updateScale() {
    this.scale = calculateModalScale(window.innerWidth, window.innerHeight);
  }

  ngOnInit() {
    this.updateScale();
    this.isLoading = true;
    this.subscriptions.push(
      ...initModifyHeatsLifecycle({
        dataService: this.dataService,
        modifyHeatsService: this.modifyHeatsService,
        raceConnectionService: this.raceConnectionService,
        raceService: this.raceService,
        undoManager: this.undoManager,
        laneChoiceUndoManager: this.laneChoice.undoManager,
        logger: this.logger,
        initialHeats: this.heats(),
        initialParticipants: this.participants(),
        isStepUpEnabled: () => this.isStepUpEnabled,
        stepUp: this.race()?.step_up,
        setHeatsAndParticipants: (heats, participants) => {
          this.localHeats = heats;
          this.localParticipants = participants;
        },
        markDirtyFromSavedState: () => {
          this.hasUnsavedChanges = true;
        },
        loadCars: () => this.cars.load(this.dataService),
        setAllDrivers: (drivers) => (this.allDrivers = drivers),
        setAllTeams: (teams) => (this.allTeams = teams),
        refreshAllPools: (updateDb) => this.refreshAllPools(updateDb),
        onLaneCheck: () => this.onLaneCheck(false),
        initializeState: () => this.initializeState(),
        finishDataLoad: () => this.finishDataLoad(),
        isRecovering: () => this.isRecovering,
        hasUnsavedOrLocalHeats: () =>
          this.localHeats.length > 0 ||
          this.hasUnsavedChanges ||
          this.undoManager.hasChanges(),
        onRaceState: (state) => {
          this.localRaceState.set(state);
          this.laneChoice.enforceEligibility();
        },
        onCurrentHeat: (heat) => {
          this.localCurrentHeatNumber.set(heat?.heatNumber);
          this.laneChoice.enforceEligibility();
        },
        onUndoRedo: (type) => this.autoSave(type),
        onDetectChanges: () => this.cdr.detectChanges(),
      }),
    );
    this.updateDropListConnections();
  }

  protected get isLaneChoiceEligible(): boolean {
    return this.laneChoice.isLaneChoiceEligible();
  }

  private finishDataLoad(): void {
    if (this.route.snapshot.queryParamMap.get("laneChoice") === "true") {
      this.laneChoice.setViewMode("laneChoice");
    }
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  private initializeState() {
    this.localHeats = cloneInitialHeats(this.heats());
    this.localParticipants = [...this.participants()];

    syncStepUpBoundaries(
      this.localHeats,
      this.isStepUpEnabled,
      this.race()?.step_up,
    );

    this.undoManager.initialize({
      heats: this.localHeats,
      participants: this.localParticipants,
    });
    this.refreshAllPools(true);
    this.onLaneCheck(false);
    this.laneChoice.syncOnInitializeState();
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.raceConnectionService.disconnect();

    // Always finalize on exit so the server can reconcile race state
    // (e.g. advance past already-completed heats, or transition to RaceOver).
    this.dataService.finalizeModifyHeats().subscribe({
      next: () =>
        this.logger.debug("Modify heats finalized successfully on server"),
      error: (err) =>
        this.logger.error("Failed to finalize modify heats on server", err),
    });
  }

  getHelpSteps(): GuideStep[] {
    return buildModifyHeatsHelpSteps(this.translationService, () => {
      this.laneChoice.setViewMode("grid");
      this.cdr.detectChanges();
    });
  }

  protected getParticipantName = getParticipantName;
  protected getParticipantNickname = (p: RaceParticipant): string =>
    getParticipantNickname(p, this.translationService);
  protected getParticipantAvatar = getParticipantAvatar;
  protected getDatabaseItemTrackId = getDatabaseItemTrackId;
  protected isPlaceholderParticipant = isPlaceholderParticipant;
  protected isDriver = isDriver;
  protected isTeam = isTeam;
  protected getParticipantMeta = (p: RaceParticipant): string =>
    getParticipantMeta(p, this.translationService);
  protected getParticipantPoolMeta = (p: RaceParticipant): string =>
    getParticipantPoolMeta(p, this.translationService);
  protected validateGroupSequence = validateGroupSequence;

  /** Racing participants shown in the heat grid's helper panels. */
  /** Sits-out column, lane balance and rest panels of the heat grid. */
  protected grid = new HeatGridStats(() => ({
    heats: this.localHeats,
    participants: this.localParticipants,
    lanes: this.track()?.lanes?.length || 0,
  }));

  protected isDriverHighlighted = (p: RaceParticipant | null | undefined) =>
    this.highlightManager.isDriverHighlighted(p);
  protected getDriverHighlightColor = (p: RaceParticipant | null | undefined) =>
    this.highlightManager.getDriverHighlightColor(p);
  protected toggleDriverHighlight = (
    p: RaceParticipant | null | undefined,
    event?: MouseEvent,
  ) => this.highlightManager.toggleDriverHighlight(p, event);
  protected clearDriverHighlights = () =>
    this.highlightManager.clearDriverHighlights();

  protected getContrastTextColor = getContrastTextColor;

  protected hasHighlightedDrivers = () =>
    this.highlightManager.hasHighlightedDrivers();
  protected isHeatHighlighted = (heat: Heat) =>
    this.highlightManager.isHeatHighlighted(heat);
  protected getHeatHighlightColors = (heat: Heat) =>
    this.highlightManager.getHeatHighlightColors(heat);

  protected getCustomGroupName = (groupIdx: number): string =>
    getCustomGroupName(this.race(), groupIdx);
  protected readonly groupColor = rotationGroupColor;
  protected readonly expanders = new ModifyHeatsExpanders({
    getVisibleHeats: () => this.filteredHeats(),
    getAllHeats: () => this.localHeats,
    getSitOuts: (heat) => this.grid.sitsOut(heat),
  });

  protected get isStepUpEnabled(): boolean {
    return isStepUpEnabledHelper(this.race(), this.localHeats);
  }

  private refreshAllPools(updateDb = false): void {
    const pools = refreshModifyHeatsPools(
      this.localHeats,
      this.localParticipants,
      this.allDrivers,
      this.allTeams,
      this.race()?.step_up,
      this.track()?.lanes?.length || 4,
      this.isStepUpEnabled,
    );
    this.driverPool = pools.driverPool;
    this.stepUpPool = pools.stepUpPool;
    this.heatDropListIds = pools.dropListIds;
    this.connectedTo = [...pools.dropListIds];
    if (updateDb) {
      this.databaseDrivers = pools.databaseDrivers;
      this.databaseTeams = pools.databaseTeams;
      this.databaseParticipants = pools.databaseParticipants;
    }
  }

  protected onStepChange(heat: Heat, newStep: number) {
    handleStepChange(heat, newStep);
    this.undoManager.captureState();
    this.autoSave();
  }

  protected toggleStepUpBoundary(heat: Heat) {
    handleToggleStepUpBoundary(
      heat,
      this.localHeats,
      this.isStepUpEnabled,
      this.race()?.step_up,
    );
    this.undoManager.captureState();
    this.autoSave();
  }

  protected isStepUpParticipant = isStepUpParticipant;

  private updateDatabaseParticipants = (): void => this.refreshAllPools(true);
  private updateDropListConnections = (): void => this.refreshAllPools(false);

  protected isHeatStarted(heat: Heat): boolean {
    return isHeatStartedHelper(
      heat,
      this.currentHeatNumber(),
      this.raceState(),
    );
  }

  protected get isRegenerateDisabled(): boolean {
    return false;
  }

  getOriginalHeatDisplay(heat: Heat): string {
    return getOriginalHeatDisplayHelper(heat, this.heats());
  }

  shouldShowOriginalHeatTag = (heat: Heat): boolean =>
    shouldShowOriginalHeatTagHelper(heat, this.heats());

  protected getDriverHeatDataInLane = (
    heatIdx: number,
    laneIdx: number,
  ): DriverHeatData | null =>
    getDriverHeatDataInLaneHelper(this.localHeats, heatIdx, laneIdx);
  protected isTeamLane = (dhd: DriverHeatData): boolean =>
    TeammateUtils.isTeam(dhd);
  protected getTeammates = (dhd: DriverHeatData): Driver[] =>
    TeammateUtils.getTeammates(dhd, this.allDrivers);
  protected getDropdownArrowBg = (color: string): SafeStyle =>
    createDropdownArrowBg(this.sanitizer, color);

  protected onTeammateChange(
    heatIdx: number,
    dhd: DriverHeatData,
    eventOrValue: any,
  ) {
    if (
      handleTeammateChange(
        this.localHeats,
        heatIdx,
        dhd,
        eventOrValue,
        this.allDrivers,
      )
    ) {
      this.undoManager.captureState();
      this.autoSave();
    }
  }

  protected getHeatDriverMeta(dhd: DriverHeatData): string {
    return extractHeatDriverMeta(dhd, this.translationService);
  }

  protected getDriverStats = (hd: DriverHeatData, driverId: string): string =>
    getParticipantDriverStats(
      hd,
      driverId,
      this.localHeats,
      this.translationService,
    );

  private getServiceContext(): DropContext {
    return {
      localHeats: this.localHeats,
      localParticipants: this.localParticipants,
      allDrivers: this.allDrivers,
      allTeams: this.allTeams,
      race: this.race(),
      isHeatStarted: (h) => this.isHeatStarted(h),
      isParticipantInStartedHeat: (p) => this.isParticipantInStartedHeat(p),
    };
  }

  private syncAndAutoSave(updateDb = false): void {
    this.refreshAllPools(updateDb);
    this.undoManager.captureState();
    this.autoSave();
  }

  private applyMutationResult(
    result: DropResult,
    removedParticipant?: RaceParticipant,
  ): void {
    if (result.error) {
      this.showAckError(result.error.title, result.error.message);
    }
    if (result.actionTaken) {
      this.localHeats = result.updatedHeats;
      this.localParticipants = result.updatedParticipants;
      if (removedParticipant) {
        this.highlightManager.removeDriver(
          getParticipantKey(removedParticipant),
        );
      }
      this.updateSeeds();
      this.syncAndAutoSave(true);
    }
  }

  protected onDrop(event: CdkDragDrop<any>) {
    this.applyMutationResult(
      this.modifyHeatsService.handleDrop(event, this.getServiceContext()),
    );
  }

  protected onRemoveFromRacing(participant: RaceParticipant) {
    if (this.isSaving) return;
    this.applyMutationResult(
      this.modifyHeatsService.handleRemoveFromRacing(
        participant,
        this.getServiceContext(),
      ),
      participant,
    );
  }

  protected onAddFromAvailable(item: Driver | Team) {
    if (this.isSaving) return;
    this.applyMutationResult(
      this.modifyHeatsService.handleAddFromAvailable(
        item,
        this.getServiceContext(),
      ),
    );
  }

  protected isParticipantInStartedHeat(participant: RaceParticipant): boolean {
    return isParticipantInStartedHeat(participant, this.localHeats, (h) =>
      this.isHeatStarted(h),
    );
  }

  protected getLastStartedHeatIndex(): number {
    return getLastStartedHeatIndex(this.localHeats, (h) =>
      this.isHeatStarted(h),
    );
  }

  protected isHeatSwapHighlight(index: number, heat: Heat): boolean {
    return this.heatDragController.isHeatSwapHighlight(index, heat, (h) =>
      this.isHeatStarted(h),
    );
  }

  protected onHeatDragStarted = (): void =>
    this.heatDragController.onDragStarted();
  protected onHeatDragEnded = (): void => this.heatDragController.onDragEnded();

  protected onHeatHover = (index: number): void =>
    this.heatDragController.onHover(
      index,
      this.localHeats,
      this.getLastStartedHeatIndex(),
      (h) => this.isHeatStarted(h),
    );

  protected onHeatMouseEnter = (index: number, event: MouseEvent): void =>
    this.onHeatMouseMove(index, event);

  protected onHeatMouseMove = (index: number, event: MouseEvent): void =>
    handleHeatMouseMove(
      index,
      event,
      this.heatDragController,
      this.localHeats,
      this.getLastStartedHeatIndex(),
      (h) => this.isHeatStarted(h),
    );

  protected onGridMouseMove = (event: MouseEvent): void =>
    handlePointMouseMove(
      event.clientX,
      event.clientY,
      this.heatDragController,
      this.localHeats,
      this.getLastStartedHeatIndex(),
      (h: Heat) => this.isHeatStarted(h),
    );

  protected onHeatDragMoved = (event: CdkDragMove<Heat>): void =>
    handlePointMouseMove(
      event.pointerPosition.x,
      event.pointerPosition.y,
      this.heatDragController,
      this.localHeats,
      this.getLastStartedHeatIndex(),
      (h: Heat) => this.isHeatStarted(h),
    );

  protected getHeatCardBounds = (): HeatCardBounds[] =>
    collectHeatCardBounds(this.localHeats, (h) => this.isHeatStarted(h));

  protected onHeatDrop(event: CdkDragDrop<Heat[]>): void {
    const newHeats = handleHeatDropHelper(
      event,
      this.heatDragController,
      this.localHeats,
      this.getLastStartedHeatIndex(),
      (h) => this.isHeatStarted(h),
      () => this.getHeatCardBounds(),
      this.isStepUpEnabled,
      this.race()?.step_up,
    );
    if (newHeats) {
      this.localHeats = newHeats;
      this.syncAndAutoSave();
    }
  }

  protected onAddHeat(): void {
    if (this.isSaving) return;
    addHeatToState(
      this.localHeats,
      this.selectedGroup(),
      this.selectedStep(),
      this.race()?.step_up,
      this.isStepUpEnabled,
    );
    this.syncAndAutoSave();
  }

  protected onRemoveHeat(index: number): void {
    if (this.isSaving) return;
    if (
      !removeHeatHelper(
        this.localHeats,
        index,
        (h) => this.isHeatStarted(h),
        this.race()?.step_up,
        this.isStepUpEnabled,
      )
    ) {
      return;
    }
    this.syncAndAutoSave();
  }

  protected onRemoveFromHeat(heatIdx: number, laneIdx: number): void {
    if (this.isSaving) return;
    if (
      !removeDriverFromHeatHelper(this.localHeats, heatIdx, laneIdx, (h) =>
        this.isHeatStarted(h),
      )
    ) {
      return;
    }
    this.syncAndAutoSave();
  }

  protected onRegenerateHeats() {
    this.errorMessage.set(undefined);
    runRegenerateWorkflow({
      localParticipants: this.localParticipants,
      dataService: this.dataService,
      onStartSaving: () => this.bumpSaving(1),
      onSuccess: (heats) => {
        this.localHeats = heats;
        this.raceService.resetLaneChoiceCompletedGroups?.();
        this.syncAndAutoSave(true);
      },
      onError: (msg) => {
        this.errorMessage.set(msg);
        this.showAckError("RD_REGENERATE_HEATS_FAILED", msg);
      },
      onComplete: () => this.bumpSaving(-1),
    });
  }

  get canSave(): boolean {
    return !this.isSaving && this.getValidationError() === null;
  }

  private getValidationError(): string | null {
    return getModifyHeatsValidationError(
      this.localHeats,
      this.heats(),
      this.localParticipants,
      this.race(),
      (h) => this.isHeatStarted(h),
      this.translationService,
    );
  }

  get currentValidationError(): string | null {
    return this.getValidationError();
  }

  protected onAckModalClose = () => {
    this.showAckModal = false;
  };

  private navigateToEditor(path: string) {
    navigateToEditorHelper(
      path,
      this.route,
      this.router,
      this.modifyHeatsService,
      this.localHeats,
      this.localParticipants,
    );
  }

  onManageTeams = () => this.navigateToEditor("/team-editor");
  onManageDrivers = () => this.navigateToEditor("/driver-editor");

  private exitToReturnUrl = (): void =>
    handleExitConfirm(
      this.route,
      this.router,
      this.close,
      this.navigationService,
    );

  protected onExitConfirm = (): void => {
    this.showExitConfirmation = false;
    this.exitToReturnUrl();
  };

  protected onExitCancel = (): void => {
    this.showExitConfirmation = false;
  };

  protected onCarPicked(choice: CarChoice): void {
    if (this.cars.pick(choice)) this.autoSave();
  }

  protected applyLaneChoiceAndSave = (): void =>
    executeApplyLaneChoice({
      laneChoice: this.laneChoice,
      localHeats: this.localHeats,
      isStepUpEnabled: this.isStepUpEnabled,
      stepUp: this.race()?.step_up,
      route: this.route,
      refreshPools: () => this.refreshAllPools(false),
      captureState: () => this.undoManager.captureState(),
      autoSave: () => this.autoSave("push"),
      exitToReturnUrl: () => this.exitToReturnUrl(),
    });

  protected onSlotDropped = (
    event: CdkDragDrop<any, any>,
    slot: LaneChoiceSlot,
  ): void => {
    event.item.reset();
    this.laneChoice.handleSlotDrop(event.item?.data, slot);
  };

  protected onLaneChoiceDragEnded = (
    event: CdkDragEnd<RaceParticipant>,
  ): void => {
    event.source.reset();
  };

  protected canEnterSlot = (drag: CdkDrag<RaceParticipant>): boolean =>
    this.laneChoice.isCurrentPicker(drag?.data) &&
    !this.laneChoice.isAllPicksComplete();

  protected autoSave(
    triggeredBy: UndoEventType = "push",
    isGroupChange: boolean = false,
  ) {
    performAutoSave({
      validationError: this.getValidationError(),
      triggeredBy,
      isGroupChange,
      translationService: this.translationService,
      undoManager: this.undoManager,
      setErrorMessage: (msg) => this.errorMessage.set(msg),
      setHasUnsavedChanges: (dirty) => (this.hasUnsavedChanges = dirty),
      onLaneCheck: () => this.onLaneCheck(false),
      onStartSaving: () => this.bumpSaving(1),
      onFailure: () => this.handleSaveFailure(triggeredBy),
      onComplete: () => this.bumpSaving(-1),
      localHeats: this.localHeats,
      localParticipants: this.localParticipants,
      track: this.track(),
      isHeatStarted: (h) => this.isHeatStarted(h),
      dataService: this.dataService,
    });
  }

  private handleSaveFailure(triggeredBy: UndoEventType) {
    this.isRecovering = true;
    try {
      revertSaveFailure(triggeredBy, this.undoManager);
    } finally {
      this.isRecovering = false;
    }
    this.hasUnsavedChanges = false;
  }

  setGroupFilter = (grpIndex: number | null): void =>
    this.selectedGroup.set(grpIndex);
  setStepFilter = (step: number | null): void => this.selectedStep.set(step);
  clearFilters = (): void => {
    this.selectedGroup.set(null);
    this.selectedStep.set(null);
  };
  getHeatIndex = (heat: Heat): number => this.localHeats.indexOf(heat);

  onDriverDragStarted(
    participant: RaceParticipant | Driver | Team | null | undefined,
  ): void {
    this.draggedParticipant = resolveDraggedParticipant(participant);
  }

  onDriverDragEnded = (): void => {
    this.draggedParticipant = null;
  };

  isHeatIncompatible(heat: Heat): boolean {
    return isHeatIncompatibleWithDraggedParticipant(
      heat,
      this.draggedParticipant,
      this.localHeats,
      this.isStepUpEnabled,
      !!this.race()?.group_options?.enabled,
      (h) => this.isHeatStarted(h),
    );
  }

  isHeatCompatible = (heat: Heat): boolean =>
    !!this.draggedParticipant && !this.isHeatIncompatible(heat);

  getHeatWarning(heat: Heat): string | null {
    return getHeatValidationWarning(
      heat,
      this.localHeats,
      this.race(),
      this.isStepUpEnabled,
      this.translationService,
      (h) => this.isHeatStarted(h),
    );
  }

  getParticipantGroupBadge = (p: RaceParticipant): string | null =>
    getParticipantGroupBadge(p, this.localHeats, this.race());

  getParticipantStepBadge = (p: RaceParticipant): string | null =>
    getParticipantStepBadge(p, this.localHeats, this.isStepUpEnabled);

  protected onGroupSelectChange = (heat: Heat, val: any): void =>
    this.onGroupChange(heat, Number(val) + 1);

  protected onGroupChange(heat: Heat, newValue: number) {
    if (!handleGroupChange(heat, newValue)) return;
    this.undoManager.captureState();
    this.hasUnsavedChanges = true;
    this.autoSave("push", true);
  }

  private updateSeeds() {
    this.localParticipants.forEach((p, i) => (p.seed = i + 1));
  }

  protected onLaneCheck(showModal = true) {
    const res = executeLaneCheck(
      this.localParticipants,
      this.localHeats,
      this.track(),
      this.translationService,
      this.isStepUpEnabled,
      this.race(),
    );
    this.isHeatsEqual = res.allEqual;
    if (showModal) this.equalityReport = res.reports;
  }

  protected closeReport = (): void => {
    this.equalityReport = null;
  };
  protected toggleRacingDrivers = (): void => this.expanders.toggleRacing();
  protected toggleAvailableDrivers = (): void =>
    this.expanders.toggleAvailable();
}
