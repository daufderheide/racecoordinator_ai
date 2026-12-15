import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  ɵɵCdkScrollable,
} from "@angular/cdk/drag-drop";
import { NgClass } from "@angular/common";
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
import { forkJoin } from "rxjs";
import { CardsLayoutComponent } from "@app/components/raceday-setup/layouts/cards-layout.component";
import { GridLayoutComponent } from "@app/components/raceday-setup/layouts/grid-layout.component";
import {
  DEFAULT_RACEDAY_LAYOUT,
  laneCount,
  RACEDAY_LAYOUTS,
  RacedayLayout,
} from "@app/components/raceday-setup/layouts/raceday-layout";
import { StepsLayoutComponent } from "@app/components/raceday-setup/layouts/steps-layout.component";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { CarPickDialogComponent } from "@app/components/shared/car-pick-dialog/car-pick-dialog.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DemoConfigModalComponent } from "@app/components/shared/demo-config-modal/demo-config-modal.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { EloSummaryComponent } from "@app/components/shared/elo-summary/elo-summary.component";
import {
  MainMenuAction,
  MainMenuService,
} from "@app/components/shared/main-menu/main-menu.service";
import { RaceHistoryDialogComponent } from "@app/components/shared/race-history-dialog/race-history-dialog.component";
import { RacingRosterDialogComponent } from "@app/components/shared/racing-roster-dialog/racing-roster-dialog.component";
import { SeasonSummaryComponent } from "@app/components/shared/season-summary/season-summary.component";
import { DataService } from "@app/data.service";
import { DriverLabelsOverflowDirective } from "@app/directives/driver-labels-overflow.directive";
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
import { SettingsService } from "@app/services/settings.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";
import { UpdateChannel } from "@app/services/update.service";
import { calculateSeasonStandings } from "@app/utils/season.utils";
import { naturalSortCompare } from "@app/utils/sorting.utils";

import { LaneCarsBarComponent } from "./lane-cars-bar/lane-cars-bar.component";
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
  getOverallRankingDisplay,
  getRaceCardBackgroundClass,
  getRaceFinishMethod,
  getRaceFinishValue,
  getStartRaceTooltip,
  getThemeDisplay,
  getThemeDisplayNameKey,
  getTrackName,
  hasWarmup,
  isHandsFree,
  isPracticeRace,
} from "./raceday-setup-formatting.helper";
import { getRacedaySetupHelpSteps } from "./raceday-setup-help.helper";
import { RacedaySetupInitHelper } from "./raceday-setup-init.helper";
import { RacedaySetupLaneCars } from "./raceday-setup-lane-cars";
import { RacedaySetupLaunchHelper } from "./raceday-setup-launch.helper";
import { RacedaySetupMenuHelper } from "./raceday-setup-menu.helper";
import {
  RacedaySetupNavigationHelper,
  SetupMenuId,
} from "./raceday-setup-navigation.helper";
import {
  computeUnselectedParticipants,
  filterParticipants,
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
  Participant,
  participantHasLabel,
} from "./raceday-setup-participant.helper";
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
  styleUrl: "./default-raceday-setup.component.css",
  imports: [
    StepsLayoutComponent,
    GridLayoutComponent,
    CardsLayoutComponent,
    ɵɵCdkScrollable,
    CdkDropList,
    CdkDrag,
    FormsModule,
    NgClass,
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    DemoConfigModalComponent,
    RacingRosterDialogComponent,
    SeasonSummaryComponent,
    EloSummaryComponent,
    TranslatePipe,
    EditorTitleComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    RaceHistoryDialogComponent,
    DriverLabelsOverflowDirective,
    CarPickDialogComponent,
    LaneCarsBarComponent,
  ],
})
export class DefaultRacedaySetupComponent implements OnInit, OnDestroy {
  showRaceHistoryDialog: boolean = false;
  requestServerConfig = output<void>();
  @ViewChild("availScrollContainer") availScrollContainer?: ElementRef;
  @ViewChild("racingScrollContainer") racingScrollContainer?: ElementRef;
  @ViewChild("raceSearchInput")
  raceSearchInput?: ElementRef<HTMLInputElement>;
  @ViewChild("raceDropdownTrigger")
  raceDropdownTrigger?: ElementRef<HTMLElement>;
  @ViewChild("raceDropdownMenu") raceDropdownMenu?: ElementRef<HTMLElement>;
  @ViewChild("importSettingsInput")
  importSettingsInput?: ElementRef<HTMLInputElement>;

  private helpLinkService = inject(HelpLinkService);
  private mainMenu = inject(MainMenuService);
  private unregisterMainMenu: (() => void) | null = null;
  private eloRankingsService = inject(EloRankingsService);

  eloRankings: LiveDriverRating[] | null = null;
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

  imageErrors = new Set<string>();

  // Search State
  raceSearchQuery: string = "";
  raceDropdownActiveIndex: number = -1;
  availableSearchQuery: string = "";
  racingSearchQuery: string = "";
  availableActiveIndex: number = 0;
  racingActiveIndex: number = 0;

  get filteredAvailableParticipants(): Participant[] {
    return filterParticipants(
      this.unselectedParticipants,
      this.selectedAvailableLabelIds,
      this.availableLabelMatchMode,
      this.availableSearchQuery,
      this.allDrivers,
      this.translationService,
    );
  }

  get filteredRacingParticipants(): Participant[] {
    return filterParticipants(
      this.selectedParticipants,
      this.selectedRacingLabelIds,
      this.racingLabelMatchMode,
      this.racingSearchQuery,
      this.allDrivers,
      this.translationService,
    );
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
  isDropdownOpen: boolean = false;
  isEventDropdownOpen: boolean = false;
  isOptionsDropdownOpen: boolean = false;
  isFileDropdownOpen: boolean = false;
  isMac: boolean = false;
  quitShortcut: string = "Alt+F4";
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
  showDemoConfigModal: boolean = false;
  showRacingRosterDialog: boolean = false;
  demoConfig?: IDemoConfig;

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
    private themeService: ThemeService,
  ) {}

  /** Which look of the page is shown (see layouts/raceday-layout.ts). */
  racedayLayout: RacedayLayout = DEFAULT_RACEDAY_LAYOUT;
  readonly racedayLayouts = RACEDAY_LAYOUTS;

  setRacedayLayout(layout: RacedayLayout): void {
    this.racedayLayout = layout;
    const settings = this.settingsService.getSettings();
    settings.racedaySetupLayout = layout;
    this.settingsService.saveSettings(settings);
  }

  /** Moves a racing driver to another place (lane) in the line-up. */
  moveParticipant(from: number, to: number): void {
    const list = [...this.selectedParticipants];
    if (from < 0 || from >= list.length) return;
    const target = Math.max(0, Math.min(to, list.length - 1));
    const [p] = list.splice(from, 1);
    list.splice(target, 0, p);
    this.selectedParticipants = list;
    this.saveSettings();
  }

  /**
   * Classic page: numbered "empty lane" slots after the racing drivers, so a
   * short list still shows how many lanes are free (not while searching).
   */
  emptyLaneSlots(): number[] {
    if (
      this.filteredRacingParticipants.length !==
      this.selectedParticipants.length
    ) {
      return [];
    }
    const free = laneCount(this) - this.selectedParticipants.length;
    return Array.from(
      { length: Math.max(0, free) },
      (_, k) => this.selectedParticipants.length + k + 1,
    );
  }

  /** Whether each driver gets a car button (cars exist, and they don't stay in lanes). */
  showCarPick(): boolean {
    return this.allCars.length > 0 && !this.laneCarsUi.active();
  }

  /** Swaps two racing drivers' places (lanes). */
  swapParticipants(a: number, b: number): void {
    const list = [...this.selectedParticipants];
    if (!list[a] || !list[b]) return;
    [list[a], list[b]] = [list[b], list[a]];
    this.selectedParticipants = list;
    this.saveSettings();
  }

  ngOnInit() {
    this.updateScale();
    const savedLayout = this.settingsService?.getSettings()?.racedaySetupLayout;
    if (RACEDAY_LAYOUTS.some((l) => l.id === savedLayout)) {
      this.racedayLayout = savedLayout as RacedayLayout;
    }
    this.unregisterMainMenu = this.mainMenu.register((action) =>
      this.onMainMenuAction(action),
    );

    forkJoin({
      drivers: this.dataService.getDrivers(),
      teams: this.dataService.getTeams(),
      races: this.dataService.getRaces(),
      events: this.dataService.getEvents(),
      seasons: this.dataService.getSeasons(),
      driverLabels: this.dataService.getDriverLabels(),
      tracks: this.dataService.getTracks(),
    }).subscribe({
      next: (result) => this.initInitialData(result),
      error: (err) => this.logger.error("Error loading initial data", err),
    });

    this.initSystemSubscriptions();
    RacedaySetupCarsHelper.loadCars(this);
    RacedaySetupRankingHelper.load(this);
  }

  sortByRanking(): void {
    RacedaySetupRankingHelper.sortByRanking(this);
  }

  carSummary(participant: Participant): string {
    return RacedaySetupCarsHelper.summary(this, participant);
  }

  openCarPick(participant: Participant, event?: Event): void {
    RacedaySetupCarsHelper.open(this, participant, event);
  }

  onCarPicked(choice: CarChoice): void {
    RacedaySetupCarsHelper.save(this, choice);
  }

  ngOnDestroy() {
    this.unregisterMainMenu?.();
    this.unregisterMainMenu = null;
  }

  private initInitialData(result: any) {
    RacedaySetupInitHelper.initInitialData(this, result);
    this.handleRaceAgainRequest();
    // A menu entry picked on another page that needs this page (e.g. Server).
    const pending = this.mainMenu.takePending();
    if (pending) setTimeout(() => this.onMainMenuAction(pending));
  }

  /** Runs an entry of the main menu bar (shared by every page). */
  onMainMenuAction(action: MainMenuAction): void {
    switch (action) {
      case "race-day-setup":
        return; // already here
      case "resume-saved-race":
        return this.loadSavedRaces();
      case "race-history":
        return this.openRaceHistory();
      case "elo-explorer":
        return this.openEloExplorer();
      case "quit":
        return this.quit();
      case "drivers":
        return this.openDriverManager();
      case "teams":
        return this.openTeamManager();
      case "cars":
        return this.openCarManager();
      case "track":
        return this.openTrackManager();
      case "race-formats":
        return this.openRaceManager();
      case "events":
        return this.openEventManager();
      case "seasons":
        return this.openSeasonManager();
      case "demo":
        return this.configureDemo();
      case "layout-editor":
        return this.openLayoutEditor();
      case "theme-editor":
        return this.openThemeEditor();
      case "custom-ui":
        return this.configureCustomUI();
      case "assets":
        return this.openAssetManager();
      case "server":
        return this.openServerSettings();
      case "databases":
        return this.openDatabaseManager();
      case "export-settings":
        void this.exportSettings();
        return;
      case "import-settings":
        return this.triggerImportSettings();
      case "check-updates":
        return this.onCheckForUpdates();
      case "help-center":
        return this.openHelpCenter();
      case "about":
        return this.openAbout();
    }
  }

  /**
   * Raceday "File → Race Again" navigates here with ?raceAgain=1 after ending
   * the current race. Once the last race, season and drivers are restored,
   * start the same race again. The flag is removed from the URL first so a
   * page refresh doesn't start yet another race.
   */
  private handleRaceAgainRequest() {
    RacedaySetupLaunchHelper.handleRaceAgainRequest(this);
  }

  private initSystemSubscriptions() {
    RacedaySetupInitHelper.initSystemSubscriptions(this);
  }

  detectShortcutKey() {
    RacedaySetupUiHelper.detectShortcutKey(this);
  }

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

  getParticipantAvatarUrl(participant: Participant): string {
    return getParticipantAvatarUrl(participant, this.dataService.serverUrl);
  }

  getLocalizedName(participant: Participant): string {
    return getLocalizedName(participant, this.translationService);
  }

  getLocalizedNickname(participant: Participant): string {
    return getLocalizedNickname(participant, this.translationService);
  }

  getLocalizedTeamMembers(participant: Participant): string {
    return getLocalizedTeamMembers(participant, this.translationService);
  }

  participantHasLabel(participant: Participant, labelId: string): boolean {
    return participantHasLabel(participant, labelId, this.allDrivers);
  }

  getParticipantLabels(participant: Participant): DriverLabel[] {
    return getParticipantLabels(
      participant,
      this.allDrivers,
      this.driverLabels,
    );
  }

  onAvailableLabelFilterChange(
    filter: string | string[] | { value: string | string[] },
  ): void {
    RacedaySetupSelectionHelper.onAvailableLabelFilterChange(this, filter);
  }

  onRacingLabelFilterChange(
    filter: string | string[] | { value: string | string[] },
  ): void {
    RacedaySetupSelectionHelper.onRacingLabelFilterChange(this, filter);
  }

  toggleAvailableLabelMatchMode(): void {
    RacedaySetupSelectionHelper.toggleAvailableLabelMatchMode(this);
  }

  toggleRacingLabelMatchMode(): void {
    RacedaySetupSelectionHelper.toggleRacingLabelMatchMode(this);
  }

  clearAvailableLabelFilter(): void {
    RacedaySetupSelectionHelper.clearAvailableLabelFilter(this);
  }

  clearRacingLabelFilter(): void {
    RacedaySetupSelectionHelper.clearRacingLabelFilter(this);
  }

  getContrastColor(color: string | undefined): string {
    return getContrastColor(color);
  }

  onParticipantImageError(participant: Participant) {
    const id = this.getParticipantUniqueId(participant);
    this.imageErrors.add(id);
    this.cdr.detectChanges();
  }

  isParticipantInRacing(participant: Participant): boolean {
    return RacedaySetupSelectionHelper.isParticipantInRacing(this, participant);
  }

  isParticipantInAvailable(participant: Participant): boolean {
    return RacedaySetupSelectionHelper.isParticipantInAvailable(
      this,
      participant,
    );
  }

  isAnyModalOrDropdownOpen(): boolean {
    return RacedaySetupNavigationHelper.isAnyMenuDropdownOpen(this);
  }

  handleEditKey(event: KeyboardEvent): boolean {
    return RacedaySetupSelectionHelper.handleEditKey(this, event);
  }

  handleEnterKey(event?: KeyboardEvent, inputElem?: HTMLInputElement): boolean {
    return RacedaySetupSelectionHelper.handleEnterKey(this, event, inputElem);
  }

  handleArrowKey(event: KeyboardEvent): boolean {
    return RacedaySetupSelectionHelper.handleArrowKey(this, event);
  }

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

  isParticipantSelected(participant: Participant): boolean {
    return RacedaySetupSelectionHelper.isParticipantSelected(this, participant);
  }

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

  addAllParticipants(inputElem?: HTMLInputElement) {
    RacedaySetupSelectionHelper.addAllParticipants(this, inputElem);
  }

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

  isDriver(participant: Participant | undefined): participant is Driver {
    return isDriver(participant);
  }

  isTeam(participant: Participant | undefined): participant is Team {
    return isTeam(participant);
  }

  getDriver(participant: Participant | undefined): Driver | undefined {
    return getDriver(participant);
  }

  getTeam(participant: Participant | undefined): Team | undefined {
    return getTeam(participant);
  }

  getParticipantUniqueId(participant: Participant): string {
    return getParticipantUniqueId(participant);
  }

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

  trackByParticipant = (index: number, participant: Participant): string => {
    return (this.isDriver(participant) ? "d_" : "t_") + participant.entity_id;
  };

  preventSelection(event: Event) {
    event.preventDefault();
  }

  onDragStarted(_event: any) {
    if (window.getSelection) {
      window.getSelection()?.removeAllRanges();
    }
  }

  drop(event: CdkDragDrop<Participant[]>) {
    RacedaySetupSelectionHelper.drop(this, event);
  }

  toggleAvailableDrivers() {
    this.isAvailableDriversCollapsed = !this.isAvailableDriversCollapsed;
    this.cdr.detectChanges();
  }

  // --- Race Logic ---

  toggleDropdown(event: Event) {
    RacedaySetupLaunchHelper.toggleDropdown(this, event);
  }

  closeDropdown() {
    RacedaySetupLaunchHelper.closeDropdown(this);
  }

  onRaceTriggerKeydown(event: KeyboardEvent) {
    RacedaySetupLaunchHelper.onRaceTriggerKeydown(this, event);
  }

  onRaceSearchKeydown(event: KeyboardEvent) {
    RacedaySetupLaunchHelper.onRaceSearchKeydown(this, event);
  }

  clearRaceSearch(event: Event) {
    RacedaySetupLaunchHelper.clearRaceSearch(this, event);
  }

  get activeRaceDropdownOptionId(): string | null {
    return this.isDropdownOpen && this.raceDropdownActiveIndex >= 0
      ? `race-option-${this.raceDropdownActiveIndex}`
      : null;
  }

  toggleEventDropdown(e: MouseEvent) {
    RacedaySetupLaunchHelper.toggleEventDropdown(this, e);
  }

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

  getItemRaceId(item: any): string {
    return getItemRaceId(item);
  }

  getItemMaxDrivers(item: any): number {
    return getItemMaxDrivers(item);
  }

  getRace(raceId: string): Race | undefined {
    if (!raceId) return undefined;
    return this.races.find((rc) => rc.entity_id === raceId);
  }

  getRaceName(raceId: string): string {
    if (!raceId) return "";
    const r = this.getRace(raceId);
    return r ? r.name : raceId;
  }

  getRaceFinishMethod(raceId: string): string {
    return getRaceFinishMethod(raceId, this.races);
  }

  getRaceFinishValue(raceId: string): string {
    return getRaceFinishValue(raceId, this.races, this.translationService);
  }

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
    const err = RacedaySetupLaunchHelper.parseInitializeRaceError(
      response,
      this.selectedRace?.name || "",
      this.selectedEvent?.name || "",
      this.translationService,
    );
    this.errorTitle = err.errorTitle;
    this.errorMessage = err.errorMessage;
    this.errorMessageParams = err.errorMessageParams;
    this.showErrorModal = true;
    this.cdr.detectChanges();
  }

  selectQuickStartItem(item: any) {
    RacedaySetupLaunchHelper.selectQuickStartItem(this, item);
  }

  updateQuickStartRaces(recentRaceIds: string[] = []) {
    this.quickStartRaces = RacedaySetupLaunchHelper.computeQuickStartRaces(
      recentRaceIds,
      this.settingsService?.getSettings(),
      this.races,
      this.events,
    ) as Race[];
  }

  getStartRaceTooltip(): string {
    return getStartRaceTooltip(
      this.selectedParticipants.length > 0,
      this.translationService,
    );
  }

  getRaceCardBackgroundClass(index: number): string {
    return getRaceCardBackgroundClass(index);
  }

  get filteredRaces(): Race[] {
    const q = this.raceSearchQuery.trim().toLowerCase();
    if (!q) return this.races;
    return this.races.filter((r) => r.name.toLowerCase().includes(q));
  }

  get filteredEvents(): EventModel[] {
    const q = this.raceSearchQuery.trim().toLowerCase();
    if (!q) return this.events;
    return this.events.filter((e) => e.name.toLowerCase().includes(q));
  }

  public updateUnselectedParticipants() {
    this.unselectedParticipants = computeUnselectedParticipants(
      this.selectedParticipants,
      this.allDrivers,
      this.allTeams,
    );
  }

  private naturalSortParticipants(a: Participant, b: Participant): number {
    return naturalSortCompare(a.name || "", b.name || "");
  }

  // --- Options Menu Logic ---

  toggleLogDropdown(event: Event) {
    RacedaySetupNavigationHelper.toggleLogDropdown(this, event);
  }

  toggleClientLogDropdown(event: Event) {
    RacedaySetupNavigationHelper.toggleClientLogDropdown(this, event);
  }

  configureDemo() {
    this.showDemoConfigModal = true;
    this.closeConfigDropdown();
    this.cdr.detectChanges();
  }

  onDemoConfigConfirm(config: IDemoConfig) {
    this.demoConfig = config;
    this.showDemoConfigModal = false;
    this.saveSettings();
    this.cdr.detectChanges();
  }

  onDemoConfigCancel() {
    this.showDemoConfigModal = false;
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

  configureCustomUI() {
    this.closeDropdown();
    this.closeCustomizeDropdown();
    this.router.navigate(["/ui-editor"]);
  }

  openServerSettings() {
    this.closeOptionsDropdown();
    this.requestServerConfig.emit();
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

  exportSettings(): Promise<boolean> {
    return RacedaySetupMenuHelper.exportSettings(this);
  }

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

  openThemeEditor() {
    RacedaySetupNavigationHelper.openThemeEditor(this);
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
    if (!s1 && !s2) return true;
    if (!s1 || !s2) return false;
    return s1.entity_id === s2.entity_id;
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

  isAnyMenuDropdownOpen(): boolean {
    return RacedaySetupNavigationHelper.isAnyMenuDropdownOpen(this);
  }

  toggleMenu(id: SetupMenuId, event: Event) {
    RacedaySetupNavigationHelper.toggleMenu(this, id, event);
  }

  onMenuItemHover(id: SetupMenuId) {
    RacedaySetupNavigationHelper.onMenuItemHover(this, id);
  }

  formatEnumDisplay(value: string | undefined): string {
    return formatEnumDisplay(value);
  }

  getHeatRotationTypeDisplay(type: string | undefined): string {
    return getHeatRotationTypeDisplay(type, this.translationService);
  }

  isPracticeRace(race: any): boolean {
    return isPracticeRace(race);
  }

  getHeatRankingDisplay(race: any): string {
    return getHeatRankingDisplay(race, this.translationService);
  }

  getOverallRankingDisplay(race: any): string {
    return getOverallRankingDisplay(race, this.translationService);
  }

  getFinishValueDisplay(race: any): string {
    return getFinishValueDisplay(race, this.translationService);
  }

  getThemeDisplayNameKey(theme: any): string {
    return getThemeDisplayNameKey(theme, this.translationService);
  }

  getThemeDisplay(race: any): string {
    return getThemeDisplay(
      race,
      this.themeService.getThemes(),
      this.translationService,
    );
  }

  getTrackName(race: any): string {
    return getTrackName(race, this.tracks, this.translationService);
  }

  isHandsFree(race?: any): boolean {
    return isHandsFree(race);
  }

  hasWarmup(race?: any): boolean {
    return hasWarmup(race);
  }

  openHelpCenter() {
    this.closeHelpDropdown();
    this.helpLinkService.openHelp("");
  }

  onBrandingClick() {
    RacedaySetupNavigationHelper.onBrandingClick(this);
  }

  onBrandingKeyDown(event: KeyboardEvent) {
    RacedaySetupNavigationHelper.onBrandingKeyDown(this, event);
  }

  isUpdateBannerVisible = input<boolean>(false);

  openAbout() {
    this.closeHelpDropdown();
    this.requestAbout.emit();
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

  onSearchChange() {
    RacedaySetupLaunchHelper.onSearchChange(this);
  }

  getHelpSteps(): GuideStep[] {
    return getRacedaySetupHelpSteps(this.translationService);
  }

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
