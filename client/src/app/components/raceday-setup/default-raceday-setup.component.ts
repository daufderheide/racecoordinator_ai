import { CdkDragDrop } from "@angular/cdk/drag-drop";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { StepsLayoutComponent } from "@app/components/raceday-setup/layouts/steps-layout.component";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { CarPickDialogComponent } from "@app/components/shared/car-pick-dialog/car-pick-dialog.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import {
  MainMenuAction,
  MainMenuService,
} from "@app/components/shared/main-menu/main-menu.service";
import { RaceHistoryDialogComponent } from "@app/components/shared/race-history-dialog/race-history-dialog.component";
import { RacingRosterDialogComponent } from "@app/components/shared/racing-roster-dialog/racing-roster-dialog.component";
import { DataService } from "@app/data.service";
import { Car } from "@app/models/car";
import { CarChoice } from "@app/models/car-choice";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { Event as EventModel } from "@app/models/event";
import { Race } from "@app/models/race";
import { Season, SeasonStandingItem } from "@app/models/season";
import { Team } from "@app/models/team";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { IDemoConfig } from "@app/proto/antigravity";
import { AssistantService } from "@app/services/assistant.service";
import { BugReportService } from "@app/services/bug-report.service";
import { DemoConfigService } from "@app/services/demo-config.service";
import {
  EloRankingsService,
  LiveDriverRating,
} from "@app/services/elo-rankings.service";
import { FileSystemService } from "@app/services/file-system.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { LoggerService } from "@app/services/logger.service";
import {
  racedaySetupShortcuts,
  registerPageShortcuts,
} from "@app/services/page-shortcuts";
import {
  ParticipantValidationService,
  ValidationResult,
} from "@app/services/participant-validation.service";
import { RaceService } from "@app/services/race.service";
import {
  PredictionSnapshot,
  RacePredictionService,
} from "@app/services/race-prediction.service";
import { RaceWindowStateService } from "@app/services/race-window-state.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { UpdateChannel } from "@app/services/update.service";
import { calculateSeasonStandings } from "@app/utils/season.utils";

import { RacedaySetupCarPick } from "./raceday-setup-car-pick";
import { RacedaySetupCarsHelper } from "./raceday-setup-cars.helper";
import {
  formatEnumDisplay,
  getContrastColor,
  getEventDriverLimitWarning,
  getFinishValueDisplay,
  getHeatRankingDisplay,
  getHeatRotationTypeDisplay,
  getItemMaxDrivers,
  getItemRaceId,
  getLayoutDisplay,
  getLayoutDisplayNameKey,
  getOverallRankingDisplay,
  getRaceCardBackgroundClass,
  getRaceFinishMethod,
  getRaceFinishValue,
  getStartRaceTooltip,
  getTrackName,
  hasWarmup,
  isHandsFree,
  isPracticeRace,
} from "./raceday-setup-formatting.helper";
import {
  FirstHeats,
  RacedaySetupHeatsHelper,
} from "./raceday-setup-heats.helper";
import { getRacedaySetupHelpSteps } from "./raceday-setup-help.helper";
import { RacedaySetupInitHelper } from "./raceday-setup-init.helper";
import { RacedaySetupLaneCars } from "./raceday-setup-lane-cars";
import { RacedaySetupLaunchHelper } from "./raceday-setup-launch.helper";
import {
  moveParticipant,
  runSetupMenuAction,
  swapParticipants,
} from "./raceday-setup-lineup.helper";
import { RacedaySetupMenuHelper } from "./raceday-setup-menu.helper";
import {
  RacedaySetupNavigationHelper,
  SetupMenuId,
} from "./raceday-setup-navigation.helper";
import {
  computeUnselectedParticipants,
  getDriver,
  getLocalizedName,
  getLocalizedNickname,
  getLocalizedTeamMembers,
  getParticipantAvatarUrl,
  getParticipantLabels,
  getParticipantUniqueId,
  getTeam,
  isDriver,
  isTeam,
  naturalSortParticipants,
  Participant,
  participantHasLabel,
} from "./raceday-setup-participant.helper";
import { RacedaySetupPredictionHelper } from "./raceday-setup-prediction.helper";
import { RacedaySetupRankingHelper } from "./raceday-setup-ranking.helper";
import {
  ISavedRace,
  RacedaySetupSavedRaceHelper,
} from "./raceday-setup-saved-race.helper";
import { RacedaySetupSelectionHelper } from "./raceday-setup-selection.helper";
import { RacedaySetupUiHelper } from "./raceday-setup-ui.helper";

@Component({
  standalone: true,
  selector: "app-default-raceday-setup",
  templateUrl: "./default-raceday-setup.component.html",
  styleUrls: ["./default-raceday-setup.component.css"],
  imports: [
    StepsLayoutComponent,
    FormsModule,
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    RacingRosterDialogComponent,
    TranslatePipe,
    EditorTitleComponent,
    RaceHistoryDialogComponent,
    CarPickDialogComponent,
  ],
})
export class DefaultRacedaySetupComponent implements OnInit, OnDestroy {
  showRaceHistoryDialog: boolean = false;
  requestServerConfig = output<void>();
  @ViewChild("importSettingsInput")
  importSettingsInput?: ElementRef<HTMLInputElement>;

  private helpLinkService = inject(HelpLinkService);
  private mainMenu = inject(MainMenuService);
  private unregisterMainMenu: (() => void) | null = null;
  private eloRankingsService = inject(EloRankingsService);
  private racePredictionService = inject(RacePredictionService, {
    optional: true,
  });
  protected raceWindowStateService = inject(RaceWindowStateService, {
    optional: true,
  });

  eloRankings: LiveDriverRating[] | null = null;
  preRacePrediction: PredictionSnapshot | null = null;
  preRacePredictionLoading = false;
  /** The first heat and lane of each seed, from the selected race. */
  firstHeats: FirstHeats = {};
  /** Total heats calculated by the server for the current race and lineup. */
  heatCount = 0;
  preRaceProjectionsActive = false;
  lastPreRacePredictionKey = "";
  private route = inject(ActivatedRoute, { optional: true });

  // Driver/Team State
  selectedParticipants: Participant[] = [];
  unselectedParticipants: Participant[] = [];
  selectedParticipantItem: Participant | null = null;
  clickedParticipantItem: Participant | null = null;
  public allDrivers: Driver[] = [];
  public allTeams: Team[] = [];
  /** Slotcars (#1210): the database, the pick per entry, the entry being picked for. */
  public allCars: Car[] = [];
  public carChoices: Record<string, CarChoice> = {};
  public carPickTarget: Participant | null = null;
  /** Cars stay in their lanes (IROC); the picks are `laneCars`, set by loadCars. */
  protected laneCarsUi = new RacedaySetupLaneCars(this);
  protected carPick = new RacedaySetupCarPick(this);
  public driverLabels: DriverLabel[] = [];
  public selectedAvailableLabelIds: string[] = [];
  public selectedRacingLabelIds: string[] = [];
  public availableLabelMatchMode: "any" | "all" = "any";
  public racingLabelMatchMode: "any" | "all" = "any";

  get selectedAvailableLabelId(): string {
    return this.selectedAvailableLabelIds.length > 0
      ? this.selectedAvailableLabelIds[0]
      : "";
  }

  set selectedAvailableLabelId(val: string) {
    this.selectedAvailableLabelIds = val ? [val] : [];
  }

  get selectedRacingLabelId(): string {
    return this.selectedRacingLabelIds.length > 0
      ? this.selectedRacingLabelIds[0]
      : "";
  }

  set selectedRacingLabelId(val: string) {
    this.selectedRacingLabelIds = val ? [val] : [];
  }

  // Search State
  availableSearchQuery: string = "";
  racingSearchQuery: string = "";
  availableActiveIndex: number = 0;
  racingActiveIndex: number = 0;

  get filteredAvailableParticipants(): Participant[] {
    return RacedaySetupSelectionHelper.filteredAvailable(this);
  }

  get filteredRacingParticipants(): Participant[] {
    return RacedaySetupSelectionHelper.filteredRacing(this);
  }

  // Race / Event State
  get isEventMode(): boolean {
    return !!this.selectedEvent;
  }
  races: Race[] = [];
  selectedRace?: Race;
  quickStartRaces: Race[] = [];
  events: EventModel[] = [];
  selectedEvent?: EventModel;

  // UI State
  scale: number = 1;
  translationsLoaded: boolean = false;
  isOptionsDropdownOpen: boolean = false;
  isFileDropdownOpen: boolean = false;
  isMac: boolean = false;
  quitShortcut: string = "Ctrl+Q";
  showLoadRaceModal: boolean = false;
  editingSaveFilename: string | null = null;
  editingSaveNewName: string = "";
  showAutoSavePrompt: boolean = false;
  autoSaveFileToLoad: string | null = null;
  pendingIsDemo: boolean = false;
  savedRaces: ISavedRace[] = [];
  selectedSavedRace: ISavedRace | null = null;
  loadedRaceName: string = "";
  public isRefreshingList: boolean = false;
  public showWelcomeMessage: boolean = true;
  isAvailableDriversCollapsed: boolean = false;

  // Conflict Error Modal
  showErrorModal: boolean = false;
  errorTitle: string = "";
  errorMessage: string = "";
  errorMessageParams?: Record<string, string>;
  showRacingRosterDialog: boolean = false;
  private _demoConfig?: IDemoConfig;
  readonly demoConfigService = inject(DemoConfigService, { optional: true });

  get showDemoConfigModal(): boolean {
    return this.demoConfigService?.isOpen() ?? false;
  }
  set showDemoConfigModal(value: boolean) {
    if (value) this.demoConfigService?.open();
    else this.demoConfigService?.close();
  }

  get demoConfig(): IDemoConfig | undefined {
    return this.demoConfigService?.config() ?? this._demoConfig;
  }
  set demoConfig(value: IDemoConfig | undefined) {
    this._demoConfig = value;
    this.demoConfigService?.config.set(value);
  }

  // Quit Fallback Modal
  showQuitBlockedModal: boolean = false;

  // Season State
  seasons: Season[] = [];
  selectedSeason?: Season;
  seasonStandings: SeasonStandingItem[] = [];

  // Track State
  tracks: Track[] = [];

  // Race State Additions
  isRaceRunning: boolean = false;
  showEndRacePrompt: boolean = false;
  showTrackEditorPrompt: boolean = false;

  // Modals
  public isAboutModalVisible = false;
  private assistantService = inject(AssistantService, { optional: true });
  private bugReportService = inject(BugReportService, { optional: true });

  isConfigDropdownOpen: boolean = false;
  isCustomizeDropdownOpen: boolean = false;
  isHelpDropdownOpen: boolean = false;
  isLogDropdownOpen: boolean = false;
  isClientLogOpen: boolean = false;
  isServerLogOpen: boolean = false;
  isCustomUIPanelOpen: boolean = false;

  clientLogLevels = ["DEBUG", "INFO", "WARN", "ERROR"];
  serverLogLevels = ["TRACE", "DEBUG", "INFO", "WARN", "ERROR"];
  currentClientLogLevel: string = "INFO";
  currentServerLogLevel: string = "INFO";
  menuItems = RacedaySetupNavigationHelper.buildMenuItems(this);

  /** This page's keys on the shortcuts sheet (? key). */
  protected readonly pageShortcuts = registerPageShortcuts(
    "raceday-setup",
    () => racedaySetupShortcuts(this),
  );

  constructor(
    protected dataService: DataService,
    private cdr: ChangeDetectorRef,
    private raceService: RaceService,
    private router: Router,
    private translationService: TranslationService,
    private settingsService: SettingsService,
    private fileSystem: FileSystemService,
    private helpService: HelpService,
    private logger: LoggerService,
    private validationService: ParticipantValidationService,
  ) {}

  customUIs: any[] = [];
  readonly moveParticipant = (from: number, to: number): void =>
    moveParticipant(this, from, to);
  readonly swapParticipants = (a: number, b: number): void =>
    swapParticipants(this, a, b);

  /** Whether each driver gets a car button (cars exist, and they don't stay in lanes). */
  readonly showCarPick = (): boolean =>
    this.allCars.length > 0 && !this.laneCarsUi.active();

  ngOnInit() {
    this.updateScale();
    this.unregisterMainMenu = this.mainMenu.register((action) =>
      this.onMainMenuAction(action),
    );

    RacedaySetupInitHelper.fetchInitialData(this, (result) =>
      this.initInitialData(result),
    );
    RacedaySetupInitHelper.initSystemSubscriptions(this);
    RacedaySetupCarsHelper.loadCars(this);
    RacedaySetupRankingHelper.load(this);
  }

  readonly sortByRanking = () => RacedaySetupRankingHelper.sortByRanking(this);

  readonly setPreRaceProjectionsActive = (active: boolean): void =>
    RacedaySetupPredictionHelper.setActive(this, active);

  readonly refreshPreRaceProjections = (): void =>
    RacedaySetupPredictionHelper.refresh(this);

  readonly carSummary = (participant: Participant): string =>
    RacedaySetupCarsHelper.summary(this, participant);

  readonly openCarPick = (participant: Participant, event?: Event) =>
    RacedaySetupCarsHelper.open(this, participant, event);

  readonly onCarPicked = (choice: CarChoice) =>
    RacedaySetupCarsHelper.save(this, choice);

  ngOnDestroy() {
    this.unregisterMainMenu?.();
    this.unregisterMainMenu = null;
    RacedaySetupPredictionHelper.destroy(this);
    RacedaySetupHeatsHelper.destroy(this);
  }

  private initInitialData(result: any) {
    RacedaySetupInitHelper.initInitialData(this, result);
    this.handleRaceAgainRequest();
    // A menu entry picked on another page that needs this page (e.g. Server).
    const pending = this.mainMenu.takePending();
    if (pending) setTimeout(() => this.onMainMenuAction(pending));
  }

  /** Runs an entry of the main menu bar (shared by every page). */
  readonly onMainMenuAction = (action: MainMenuAction) =>
    runSetupMenuAction(this, action);

  /**
   * Raceday "File → Race Again" navigates here with ?raceAgain=1 after ending
   * the current race. Once the last race, season and drivers are restored,
   * start the same race again. The flag is removed from the URL first so a
   * page refresh doesn't start yet another race.
   */
  private handleRaceAgainRequest() {
    RacedaySetupLaunchHelper.handleRaceAgainRequest(this);
  }

  readonly detectShortcutKey = () =>
    RacedaySetupUiHelper.detectShortcutKey(this);

  @HostListener("window:keydown", ["$event"])
  onKeyDown(event: KeyboardEvent) {
    RacedaySetupUiHelper.onKeyDown(this, event);
  }

  @HostListener("window:resize")
  onResize() {
    this.updateScale();
  }

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent) {
    RacedaySetupUiHelper.onDocumentClick(this, event);
  }

  private updateScale() {
    this.scale = RacedaySetupUiHelper.calculateScale(
      window.innerWidth,
      window.innerHeight,
    );
  }

  readonly getParticipantAvatarUrl = (participant: Participant): string =>
    getParticipantAvatarUrl(participant, this.dataService.serverUrl);

  readonly getLocalizedName = (participant: Participant): string =>
    getLocalizedName(participant, this.translationService);

  readonly getLocalizedNickname = (participant: Participant): string =>
    getLocalizedNickname(participant, this.translationService);

  readonly getLocalizedTeamMembers = (participant: Participant): string =>
    getLocalizedTeamMembers(participant, this.translationService);

  readonly participantHasLabel = (
    participant: Participant,
    labelId: string,
  ): boolean => participantHasLabel(participant, labelId, this.allDrivers);

  getParticipantLabels(participant: Participant): DriverLabel[] {
    return getParticipantLabels(
      participant,
      this.allDrivers,
      this.driverLabels,
    );
  }

  readonly onAvailableLabelFilterChange = (
    filter: string | string[] | { value: string | string[] },
  ) => RacedaySetupSelectionHelper.onAvailableLabelFilterChange(this, filter);

  readonly onRacingLabelFilterChange = (
    filter: string | string[] | { value: string | string[] },
  ) => RacedaySetupSelectionHelper.onRacingLabelFilterChange(this, filter);

  readonly toggleAvailableLabelMatchMode = () =>
    RacedaySetupSelectionHelper.toggleAvailableLabelMatchMode(this);

  readonly toggleRacingLabelMatchMode = () =>
    RacedaySetupSelectionHelper.toggleRacingLabelMatchMode(this);

  readonly clearAvailableLabelFilter = () =>
    RacedaySetupSelectionHelper.clearAvailableLabelFilter(this);

  readonly clearRacingLabelFilter = () =>
    RacedaySetupSelectionHelper.clearRacingLabelFilter(this);

  readonly getContrastColor = (color: string | undefined): string =>
    getContrastColor(color);

  readonly isParticipantInRacing = (participant: Participant): boolean =>
    RacedaySetupSelectionHelper.isParticipantInRacing(this, participant);

  isParticipantInAvailable(participant: Participant): boolean {
    return RacedaySetupSelectionHelper.isParticipantInAvailable(
      this,
      participant,
    );
  }

  readonly isAnyModalOrDropdownOpen = (): boolean =>
    RacedaySetupNavigationHelper.isAnyMenuDropdownOpen(this);

  readonly handleEditKey = (event: KeyboardEvent): boolean =>
    RacedaySetupSelectionHelper.handleEditKey(this, event);

  readonly handleEnterKey = (
    event?: KeyboardEvent,
    inputElem?: HTMLInputElement,
  ): boolean =>
    RacedaySetupSelectionHelper.handleEnterKey(this, event, inputElem);

  readonly handleArrowKey = (event: KeyboardEvent): boolean =>
    RacedaySetupSelectionHelper.handleArrowKey(this, event);

  selectParticipant(
    participant: Participant,
    index?: number,
    event?: MouseEvent,
  ) {
    RacedaySetupSelectionHelper.selectParticipant(
      this,
      participant,
      index,
      event,
    );
  }

  onParticipantContextMenu(
    event: MouseEvent,
    participant: Participant,
    index?: number,
  ) {
    RacedaySetupSelectionHelper.onParticipantContextMenu(
      this,
      event,
      participant,
      index,
    );
  }

  readonly isParticipantSelected = (participant: Participant): boolean =>
    RacedaySetupSelectionHelper.isParticipantSelected(this, participant);

  toggleParticipantSelection(
    participant: Participant,
    isSelected: boolean,
    forcedFocusElem?: HTMLInputElement,
  ) {
    RacedaySetupSelectionHelper.toggleParticipantSelection(
      this,
      participant,
      isSelected,
      forcedFocusElem,
    );
  }

  private showParticipantValidationError(
    validationResult: ValidationResult,
  ): void {
    RacedaySetupSelectionHelper.showParticipantValidationError(
      this,
      validationResult,
    );
  }

  private updateAvailableActiveItem(): void {
    RacedaySetupSelectionHelper.updateAvailableActiveItem(this);
  }

  readonly addAllParticipants = (inputElem?: HTMLInputElement) =>
    RacedaySetupSelectionHelper.addAllParticipants(this, inputElem);

  addAllFilteredAvailableParticipants(inputElem?: HTMLInputElement) {
    this.addAllParticipants(inputElem);
  }

  removeAllFilteredRacingParticipants(inputElem?: HTMLInputElement) {
    this.removeAllParticipants(inputElem);
  }

  onAvailableSearchQueryChange() {
    RacedaySetupSelectionHelper.onAvailableSearchQueryChange(this);
  }

  onRacingSearchQueryChange() {
    RacedaySetupSelectionHelper.onRacingSearchQueryChange(this);
  }

  onAvailableSearchKeydown(event: KeyboardEvent, inputElem?: HTMLInputElement) {
    RacedaySetupSelectionHelper.onAvailableSearchKeydown(
      this,
      event,
      inputElem,
    );
  }

  onRacingSearchKeydown(event: KeyboardEvent, inputElem?: HTMLInputElement) {
    RacedaySetupSelectionHelper.onRacingSearchKeydown(this, event, inputElem);
  }

  addActiveAvailableParticipant(inputElem?: HTMLInputElement) {
    RacedaySetupSelectionHelper.addActiveAvailableParticipant(this, inputElem);
  }

  removeActiveRacingParticipant(inputElem?: HTMLInputElement) {
    RacedaySetupSelectionHelper.removeActiveRacingParticipant(this, inputElem);
  }

  private scrollActiveAvailableItemIntoView() {
    RacedaySetupUiHelper.scrollActiveAvailableItemIntoView(this);
  }

  private scrollActiveRacingItemIntoView() {
    RacedaySetupUiHelper.scrollActiveRacingItemIntoView(this);
  }

  scrollRacingParticipantIntoView(participant: Participant) {
    RacedaySetupUiHelper.scrollRacingParticipantIntoView(this, participant);
  }

  removeAllParticipants(inputElem?: HTMLInputElement) {
    RacedaySetupSelectionHelper.removeAllParticipants(this, inputElem);
  }

  randomizeParticipants() {
    RacedaySetupSelectionHelper.randomizeParticipants(this);
  }

  readonly isDriver = (
    participant: Participant | undefined,
  ): participant is Driver => isDriver(participant);

  readonly isTeam = (
    participant: Participant | undefined,
  ): participant is Team => isTeam(participant);

  readonly getDriver = (
    participant: Participant | undefined,
  ): Driver | undefined => getDriver(participant);

  readonly getTeam = (participant: Participant | undefined): Team | undefined =>
    getTeam(participant);

  readonly getParticipantUniqueId = (participant: Participant): string =>
    getParticipantUniqueId(participant);

  private updateListWithRefresh(
    action: () => void,
    forcedFocusElem?: HTMLInputElement,
    onComplete?: () => void,
  ) {
    RacedaySetupUiHelper.updateListWithRefresh(
      this,
      action,
      forcedFocusElem,
      onComplete,
    );
  }

  drop(event: CdkDragDrop<Participant[]>) {
    RacedaySetupSelectionHelper.drop(this, event);
  }

  // --- Race Logic ---

  selectEvent(event: EventModel) {
    RacedaySetupLaunchHelper.selectEvent(this, event);
  }

  selectRace(race: Race) {
    RacedaySetupLaunchHelper.selectRace(this, race);
  }

  saveSettings(updateRecent: boolean = false) {
    RacedaySetupLaunchHelper.saveSettings(this, updateRecent);
  }

  startRace(
    isDemo: boolean,
    options?: { discardAutoSave?: boolean; raceAgain?: boolean },
  ) {
    RacedaySetupLaunchHelper.startRace(this, isDemo, options);
  }

  readonly getItemRaceId = (item: any): string => getItemRaceId(item);

  readonly getItemMaxDrivers = (item: any): number => getItemMaxDrivers(item);

  getRace(raceId: string): Race | undefined {
    if (!raceId) return undefined;
    return this.races.find((rc) => rc.entity_id === raceId);
  }

  getRaceName(raceId: string): string {
    if (!raceId) return "";
    const r = this.getRace(raceId);
    return r ? r.name : raceId;
  }

  readonly getRaceFinishMethod = (raceId: string): string =>
    getRaceFinishMethod(raceId, this.races, this.translationService);

  readonly getRaceFinishValue = (raceId: string): string =>
    getRaceFinishValue(raceId, this.races, this.translationService);

  getEventDriverLimitWarning(): string | null {
    if (!this.isEventMode || !this.selectedEvent) return null;
    return getEventDriverLimitWarning(
      this.selectedEvent,
      this.selectedParticipants.length,
      this.races,
      this.translationService,
    );
  }

  joinRace() {
    this.router.navigate(["/raceday"]);
  }

  promptEndRace() {
    this.showEndRacePrompt = true;
    this.cdr.detectChanges();
  }

  onConfirmEndRace() {
    RacedaySetupLaunchHelper.onConfirmEndRace(this);
  }

  onCancelEndRace() {
    this.showEndRacePrompt = false;
  }

  onConfirmAutoSave() {
    RacedaySetupLaunchHelper.onConfirmAutoSave(this);
  }

  onCancelAutoSave() {
    RacedaySetupLaunchHelper.onCancelAutoSave(this);
  }

  private proceedWithStart(isDemo: boolean) {
    RacedaySetupLaunchHelper.proceedWithStart(this, isDemo);
  }

  private handleInitializeRaceError(response: any) {
    RacedaySetupLaunchHelper.handleInitializeRaceError(this, response);
  }

  selectQuickStartItem(item: any) {
    RacedaySetupLaunchHelper.selectQuickStartItem(this, item);
  }

  updateQuickStartRaces(recentRaceIds: string[] = []) {
    RacedaySetupLaunchHelper.updateQuickStartRaces(this, recentRaceIds);
  }

  getStartRaceTooltip(): string {
    return getStartRaceTooltip(
      this.selectedParticipants.length > 0 || this.canStartWithoutDrivers(),
      this.translationService,
    );
  }

  readonly getRaceCardBackgroundClass = (index: number): string =>
    getRaceCardBackgroundClass(index);

  /** A practice can start without drivers: every lane gets a "Lane N" placeholder (#471). */
  canStartWithoutDrivers(): boolean {
    return !this.isEventMode && !!this.selectedRace?.practice;
  }

  public updateUnselectedParticipants() {
    this.unselectedParticipants = computeUnselectedParticipants(
      this.selectedParticipants,
      this.allDrivers,
      this.allTeams,
    );
  }

  private naturalSortParticipants(a: Participant, b: Participant): number {
    return naturalSortParticipants(a, b);
  }

  // --- Options Menu Logic ---

  toggleLogDropdown(event: Event) {
    RacedaySetupNavigationHelper.toggleLogDropdown(this, event);
  }

  toggleClientLogDropdown(event: Event) {
    RacedaySetupNavigationHelper.toggleClientLogDropdown(this, event);
  }

  /** Demo Race: starts at once, with the saved demo settings. */
  startDemo() {
    this.startRace(true);
  }

  /** The gear next to Demo Race: opens the demo settings. */
  openDemoSettings() {
    this.demoConfigService?.open();
    this.cdr.detectChanges();
  }

  onDemoConfigConfirm(config: IDemoConfig) {
    this._demoConfig = config;
    this.demoConfigService?.save(config);
    this.saveSettings();
    this.cdr.detectChanges();
  }

  onDemoConfigCancel() {
    this.demoConfigService?.close();
    this.cdr.detectChanges();
  }

  openRacingRosterDialog(): void {
    this.selectedParticipants = [...this.selectedParticipants];
    this.showRacingRosterDialog = true;
    this.cdr.detectChanges();
  }

  closeRacingRosterDialog(): void {
    this.showRacingRosterDialog = false;
    this.cdr.detectChanges();
  }

  toggleServerLogDropdown(event: Event) {
    RacedaySetupNavigationHelper.toggleServerLogDropdown(this, event);
  }

  closeOptionsDropdown() {
    RacedaySetupNavigationHelper.closeOptionsDropdown(this);
  }

  onLanguageSelected() {
    this.closeOptionsDropdown();
  }

  setClientLogLevel(level: string) {
    RacedaySetupNavigationHelper.setClientLogLevel(this, level);
  }

  setServerLogLevel(level: string) {
    RacedaySetupNavigationHelper.setServerLogLevel(this, level);
  }

  openServerSettings() {
    this.closeOptionsDropdown();
    this.requestServerConfig.emit();
  }

  configureCustomUI() {
    RacedaySetupNavigationHelper.configureCustomUI(this);
  }

  // --- File Menu Logic ---

  closeFileDropdown() {
    this.isFileDropdownOpen = false;
  }

  quit() {
    RacedaySetupMenuHelper.quit(this);
  }

  closeWindow() {
    RacedaySetupMenuHelper.closeWindow(this);
  }

  handleQuitBlockedFallback() {
    RacedaySetupMenuHelper.handleQuitBlockedFallback(this);
  }

  onAcknowledgeQuitModal() {
    RacedaySetupMenuHelper.onAcknowledgeQuitModal(this);
  }

  redirectToBlank() {
    RacedaySetupMenuHelper.redirectToBlank(this);
  }

  getWindowLocation(): Location {
    return window.location;
  }

  readonly exportSettings = (): Promise<boolean> =>
    RacedaySetupMenuHelper.exportSettings(this);

  triggerImportSettings() {
    RacedaySetupMenuHelper.triggerImportSettings(this);
  }

  importSettings(event: Event) {
    RacedaySetupMenuHelper.importSettings(this, event);
  }

  reloadWindow() {
    window.location.reload();
  }

  openAssetManager() {
    this.closeCustomizeDropdown();
    this.router.navigate(["/asset-manager"]);
  }

  openDriverManager() {
    RacedaySetupNavigationHelper.openDriverManager(this);
  }

  editParticipant(participant?: Participant | null) {
    RacedaySetupNavigationHelper.editParticipant(this, participant);
  }

  openTeamManager() {
    RacedaySetupNavigationHelper.openTeamManager(this);
  }

  openCarManager() {
    RacedaySetupNavigationHelper.openCarManager(this);
  }

  openTrackManager() {
    RacedaySetupNavigationHelper.openTrackManager(this);
  }

  openLayoutEditor() {
    RacedaySetupNavigationHelper.openLayoutEditor(this);
  }

  onConfirmTrackEditor() {
    RacedaySetupNavigationHelper.onConfirmTrackEditor(this);
  }

  onCancelTrackEditor() {
    this.showTrackEditorPrompt = false;
  }

  duplicateSelectedRace(): void {
    RacedaySetupLaunchHelper.duplicateSelectedRace(this);
  }

  editSelectedRace() {
    RacedaySetupNavigationHelper.editSelectedRace(this);
  }

  editSelectedEvent() {
    RacedaySetupNavigationHelper.editSelectedEvent(this);
  }

  editSelectedSeason() {
    RacedaySetupNavigationHelper.editSelectedSeason(this);
  }

  openRaceManager() {
    RacedaySetupNavigationHelper.openRaceManager(this);
  }

  openEventManager() {
    RacedaySetupNavigationHelper.openEventManager(this);
  }

  onSeasonChange() {
    RacedaySetupNavigationHelper.onSeasonChange(this);
  }

  selectSeason(season?: Season) {
    RacedaySetupNavigationHelper.selectSeason(this, season);
  }

  calculateSeasonStandings(): void {
    this.seasonStandings = calculateSeasonStandings(this.selectedSeason);
  }

  compareSeasons(s1?: Season, s2?: Season): boolean {
    return RacedaySetupNavigationHelper.compareSeasons(s1, s2);
  }

  openSeasonManager() {
    RacedaySetupNavigationHelper.openSeasonManager(this);
  }

  closeConfigDropdown() {
    this.isConfigDropdownOpen = false;
  }

  closeCustomizeDropdown() {
    this.isCustomizeDropdownOpen = false;
  }

  closeHelpDropdown() {
    RacedaySetupNavigationHelper.closeHelpDropdown(this);
  }

  readonly isAnyMenuDropdownOpen = (): boolean =>
    RacedaySetupNavigationHelper.isAnyMenuDropdownOpen(this);

  toggleMenu(id: SetupMenuId, event: Event) {
    RacedaySetupNavigationHelper.toggleMenu(this, id, event);
  }

  onMenuItemHover(id: SetupMenuId) {
    RacedaySetupNavigationHelper.onMenuItemHover(this, id);
  }

  readonly formatEnumDisplay = (value: string | undefined): string =>
    formatEnumDisplay(value, this.translationService);

  readonly getHeatRotationTypeDisplay = (type: string | undefined): string =>
    getHeatRotationTypeDisplay(type, this.translationService);

  readonly isPracticeRace = (race: any): boolean => isPracticeRace(race);

  readonly getHeatRankingDisplay = (race: any): string =>
    getHeatRankingDisplay(race, this.translationService);

  readonly getOverallRankingDisplay = (race: any): string =>
    getOverallRankingDisplay(race, this.translationService);

  readonly getFinishValueDisplay = (race: any): string =>
    getFinishValueDisplay(race, this.translationService);

  readonly getLayoutDisplayNameKey = (layout: any): string =>
    getLayoutDisplayNameKey(layout, this.translationService);

  readonly getLayoutDisplay = (race: any): string =>
    getLayoutDisplay(race, this.customUIs, this.translationService);

  readonly getTrackName = (race: any): string =>
    getTrackName(race, this.tracks, this.translationService);

  readonly isHandsFree = (race?: any): boolean => isHandsFree(race);

  readonly hasWarmup = (race?: any): boolean => hasWarmup(race);

  openHelpCenter() {
    RacedaySetupNavigationHelper.openHelpCenter(this);
  }

  openAssistant() {
    this.closeHelpDropdown();
    this.assistantService?.open("menu");
  }

  openBugReport() {
    RacedaySetupNavigationHelper.openBugReport(this);
  }

  onBrandingClick() {
    RacedaySetupNavigationHelper.onBrandingClick(this);
  }

  onBrandingKeyDown(event: KeyboardEvent) {
    RacedaySetupNavigationHelper.onBrandingKeyDown(this, event);
  }

  isUpdateBannerVisible = input<boolean>(false);

  openAbout() {
    RacedaySetupNavigationHelper.openAbout(this);
  }

  requestAbout = output<void>();

  onCheckForUpdates() {
    RacedaySetupNavigationHelper.onCheckForUpdates(this);
  }

  onChannelSelected(channel: UpdateChannel) {
    RacedaySetupNavigationHelper.onChannelSelected(this, channel);
  }

  requestCheckForUpdates = output<void>();

  openDatabaseManager() {
    this.closeOptionsDropdown();
    this.router.navigate(["/database-manager"]);
  }

  readonly getHelpSteps = (): GuideStep[] =>
    getRacedaySetupHelpSteps(this.translationService);

  openRaceHistory(): void {
    RacedaySetupNavigationHelper.openRaceHistory(this);
  }

  openEloExplorer(): void {
    this.isFileDropdownOpen = false;
    this.router.navigate(["/elo-explorer"]);
  }

  loadSavedRaces() {
    RacedaySetupSavedRaceHelper.loadSavedRaces(this);
  }

  selectSavedRace(file: ISavedRace) {
    RacedaySetupSavedRaceHelper.selectSavedRace(this, file);
  }

  startInlineRename(event: MouseEvent, file: ISavedRace) {
    RacedaySetupSavedRaceHelper.startInlineRename(this, event, file);
  }

  saveInlineRename(file: ISavedRace) {
    RacedaySetupSavedRaceHelper.saveInlineRename(this, file);
  }

  cancelInlineRename() {
    RacedaySetupSavedRaceHelper.cancelInlineRename(this);
  }

  closeLoadRaceModal() {
    RacedaySetupSavedRaceHelper.closeLoadRaceModal(this);
  }

  confirmLoadRace() {
    RacedaySetupSavedRaceHelper.confirmLoadRace(this);
  }

  showDeleteSavedRaceConfirm = false;
  savedRaceToDelete: ISavedRace | null = null;

  deleteSavedRace(event: MouseEvent, file: ISavedRace) {
    RacedaySetupSavedRaceHelper.deleteSavedRace(this, event, file);
  }

  onCancelDeleteSavedRace() {
    RacedaySetupSavedRaceHelper.onCancelDeleteSavedRace(this);
  }

  onConfirmDeleteSavedRace() {
    RacedaySetupSavedRaceHelper.onConfirmDeleteSavedRace(this);
  }
}
