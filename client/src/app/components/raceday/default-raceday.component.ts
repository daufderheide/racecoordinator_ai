import { DragDropModule } from "@angular/cdk/drag-drop";
import { NgTemplateOutlet } from "@angular/common";
import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  DoCheck,
  effect,
  ElementRef,
  HostBinding,
  HostListener,
  inject,
  input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  output,
  SimpleChanges,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeStyle, Title } from "@angular/platform-browser";
import {
  ActivatedRoute,
  NavigationStart,
  Router,
  RouterStateSnapshot,
} from "@angular/router";
import { Observable, Subject, Subscription } from "rxjs";
import { debounceTime } from "rxjs/operators";
import { LoginDialogComponent } from "@app/components/login-dialog/login-dialog.component";
import { isRaceKeptOpenRoute } from "@app/components/raceday/helpers/raceday-exit-routes";
import { RacedaySlotcarsHelper } from "@app/components/raceday/helpers/raceday-slotcars.helper";
import {
  RacedaySlotcarsDialogComponent,
  SlotcarSwap,
} from "@app/components/raceday/raceday-slotcars-dialog/raceday-slotcars-dialog.component";
import { BrowserNavigationComponent } from "@app/components/shared/browser-navigation/browser-navigation.component";
import { DisallowLapRecordsDialogComponent } from "@app/components/shared/disallow-lap-records-dialog/disallow-lap-records-dialog.component";
import { GhostTrajectoryDialogComponent } from "@app/components/shared/ghost-trajectory-dialog/ghost-trajectory-dialog.component";
import { InputDialogComponent } from "@app/components/shared/input-dialog/input-dialog.component";
import { LayoutBackgroundComponent } from "@app/components/shared/layout-background/layout-background.component";
import { PdfExportDialogComponent } from "@app/components/shared/pdf-export-dialog/pdf-export-dialog.component";
import { RaceHistoryDialogComponent } from "@app/components/shared/race-history-dialog/race-history-dialog.component";
import { DataService } from "@app/data.service";
import { CanComponentDeactivate } from "@app/guards/raceday.guard";
import { Car } from "@app/models/car";
import { CustomUI } from "@app/models/custom-ui";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Role } from "@app/models/role";
import { Season, SeasonStandingItem } from "@app/models/season";
import {
  LayoutBackgroundConfig,
  LayoutConfig,
  Settings,
} from "@app/models/settings";
import { Track } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { IInterfaceAlertEvent, RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { AudioService } from "@app/services/audio.service";
import { AuthService } from "@app/services/auth.service";
import { BugReportService } from "@app/services/bug-report.service";
import { ChildWindowManagerService } from "@app/services/child-window-manager.service";
import { CustomUiService } from "@app/services/custom-ui.service";
import { CustomWidgetService } from "@app/services/custom-widget.service";
import { DateTimeFormatService } from "@app/services/date-time-format.service";
import {
  EloRankingsService,
  LiveRatingsResponse,
} from "@app/services/elo-rankings.service";
import { HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { PrintService } from "@app/services/print.service";
import { RaceService } from "@app/services/race.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { RaceFlagService } from "@app/services/race-flag.service";
import {
  PredictionEvaluationRecord,
  RacePredictionRecord,
  RacePredictionService,
} from "@app/services/race-prediction.service";
import { RaceTimeService } from "@app/services/race-time.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { FuelAudioTracker } from "@app/utils/fuel-audio-tracker";
import {
  isCustomLayoutBackground,
  LayoutBackgroundDefaultVariant,
} from "@app/utils/layout-background.utils";
import { ViewerRaceEndedHandler } from "@app/utils/viewer-race-ended-handler";

import { DefaultRacedayActionsBase } from "./bases/default-raceday-actions.base";
import { ColumnDefinition } from "./column_definition";
import { AddLapSectionsDialogComponent } from "./components/add-lap-sections-dialog/add-lap-sections-dialog.component";
import { RacedayAbsoluteWidgetComponent } from "./components/raceday-absolute-widget/raceday-absolute-widget.component";
import { RacedayHeatDriversComponent } from "./components/raceday-heat-drivers/raceday-heat-drivers.component";
import { RacedayModalsComponent } from "./components/raceday-modals/raceday-modals.component";
import { RacedayGridDescriptor } from "./helpers/raceday-grid-descriptor.helper";
import { RacedayInitSetupHelper } from "./helpers/raceday-init-setup.helper";
import { RacedayLongTaskMonitor } from "./helpers/raceday-long-task-monitor.helper";
import { RacedayRaceLifecycleHelper } from "./helpers/raceday-race-lifecycle.helper";
import { RacedayRecordsStatsHelper } from "./helpers/raceday-records-stats.helper";
import {
  EloRatingScope,
  EloScope,
  RacedayWindowContextHelper,
  WindowRole,
} from "./helpers/raceday-window-context.helper";
import { LaneGridAnimationHelper } from "./utils/lane-grid-animation.helper";
import {
  LaneGridBounds,
  LaneGridReplicationHelper,
  LaneGridSession,
} from "./utils/lane-grid-replication.helper";

export type { RacedayGridDescriptor } from "./helpers/raceday-grid-descriptor.helper";
export type { LapDisplayInfo } from "./helpers/raceday-column-layout.helper";

/**
 * The raceday component is the main component for the raceday screen.
 */
@Component({
  standalone: true,
  selector: "app-default-raceday",
  templateUrl: "./default-raceday.component.html",
  styleUrls: ["./default-raceday.component.css"],
  encapsulation: ViewEncapsulation.None,
  providers: [AudioService],
  imports: [
    RacedayModalsComponent,
    FormsModule,
    LoginDialogComponent,
    RacedayAbsoluteWidgetComponent,
    RacedayHeatDriversComponent,
    DragDropModule,
    TranslatePipe,
    AddLapSectionsDialogComponent,
    PdfExportDialogComponent,
    InputDialogComponent,
    NgTemplateOutlet,
    DisallowLapRecordsDialogComponent,
    GhostTrajectoryDialogComponent,
    RaceHistoryDialogComponent,
    BrowserNavigationComponent,
    RacedaySlotcarsDialogComponent,
    LayoutBackgroundComponent,
  ],
})
export class DefaultRacedayComponent
  extends DefaultRacedayActionsBase
  implements
    OnInit,
    AfterViewInit,
    OnDestroy,
    OnChanges,
    CanComponentDeactivate,
    DoCheck,
    AfterViewChecked
{
  showPdfExportDialog = false;
  defaultIncludeBackground = true;
  showSaveRaceDialog = false;
  saveRaceName = "";
  showDisallowLapRecordsDialog = false;
  showRaceHistoryDialog = false;
  /** Race day "Slotcars…" (#1210). */
  showSlotcarsDialog = false;
  raceCars: Car[] = [];

  get hasSlotcars(): boolean {
    return RacedaySlotcarsHelper.hasSlotcars(this);
  }

  get serverUrl(): string | undefined {
    return this.dataService?.serverUrl;
  }

  get isSlotcarSwapLocked(): boolean {
    return RacedaySlotcarsHelper.isLocked(this);
  }

  /** IROC (#1210): the cars stay in their lanes. */
  get carsStayInLanes(): boolean {
    return RacedaySlotcarsHelper.carsStayInLanes(this);
  }

  get laneCars(): (Car | undefined)[] {
    return RacedaySlotcarsHelper.laneCars(this);
  }

  onSlotcarSwap(swap: SlotcarSwap): void {
    RacedaySlotcarsHelper.swap(this, swap);
  }

  get disallowLapRecordsHeats(): Heat[] {
    return RacedayRecordsStatsHelper.getDisallowLapRecordsHeats(this);
  }

  onRecordsUpdated(event: {
    heatNumber: number;
    lane: number;
    lapIndex: number;
    countTowardsRecords: boolean;
  }): void {
    RacedayRecordsStatsHelper.onRecordsUpdated(this, event);
  }

  get currentRaceDate(): Date | number | string {
    return RacedayRecordsStatsHelper.getCurrentRaceDate(this);
  }

  private isDestroyed = false;
  private subscriptions: Subscription[] = [];
  protected heat?: Heat;
  public track?: Track;
  public race!: Race;
  protected columns: ColumnDefinition[];
  protected errorMessage?: string;
  protected startResumeShortcut: string = "Ctrl+S";
  protected pauseShortcut: string = "Ctrl+P";
  protected nextHeatShortcut: string = "Ctrl+N";
  protected restartHeatShortcut: string = "Ctrl+R";
  protected skipHeatShortcut: string = "Alt+F5";
  protected deferHeatShortcut: string = "Alt+F6";
  protected time: number = 0;
  protected timeFormat: string = "1.0-0";
  protected autoStartRemaining: number = 0;
  /** Seconds left in the Racing Yellow countdown to green (#1260). */
  protected racingYellowRestartRemaining: number = 0;
  protected autoAdvanceRemaining: number = 0;
  protected readonly LAP_ADJUSTMENT_AMOUNT = 0.25;
  protected sortedHeatDrivers: DriverHeatData[] = [];
  protected driverVisualPositions = new Map<number, number>();
  protected allDrivers: any[] = [];
  public participants: RaceParticipant[] = [];
  private raceTimeService = inject(RaceTimeService, { optional: true });
  protected ngZone = inject(NgZone);

  get isRacingYellow(): boolean {
    return this.raceFlagService.isRacingYellow;
  }

  /** Whole seconds until green during the Racing Yellow countdown, or 0 (#1260). */
  get racingYellowGreenIn(): number {
    return this.raceState === RaceState.RACING_YELLOW_RESTART
      ? Math.ceil(this.racingYellowRestartRemaining)
      : 0;
  }

  // Countdown Overlay state
  showCountdownOverlay: boolean = false;
  countdownOverlayTimeout: any = null;
  countdownLamps: any[] = [];
  /** `performance.now()` time of a "Go" scheduled on the server clock, else 0 (#1367). */
  goRevealAt = 0;
  /** #1367: page-timeline time each red lamp lights (see RacedayCountdownClockHelper). */
  redRevealAts: number[] = [];
  countdownText: string = "";
  protected showModifyHeatsModal: boolean = false;
  protected showAddLapSectionsDialog: boolean = false;
  protected isMenuModeForAddLap: boolean = false;
  protected selectedHeatDriver: DriverHeatData | null = null;
  public heats: Heat[] = [];
  countdownColor: string = "";
  countdownTotalLamps: number = 0;
  private lastPlayedCountdownSecond: number = -1;
  private lastCountdownSoundTime: number = -1;
  protected isRestarting: boolean = false;
  isPrinting = false;

  @HostListener("window:beforeprint")
  onBeforePrint() {
    this.isPrinting = true;
    this.cdr.detectChanges();
  }

  @HostListener("window:afterprint")
  onAfterPrint() {
    this.isPrinting = false;
    this.cdr.detectChanges();
  }

  // Static record values for now as requested
  // Record values
  protected raceRecordLapNickname: string = "";
  protected raceRecordLapTime: number = 0;
  protected raceRecordScoreNickname: string = "";
  protected raceRecordScore: number = 0;
  protected currentRaceBestNickname: string = "";
  protected currentRaceBestTime: number = 0;
  protected heatBestNickname: string = "";
  protected heatBestTime: number = 0;

  // Stable-order list. DOM order never changes; visual position is from rank.
  protected leaderboardEntries: any[] = [];
  protected groupLeaderboardEntries: any[] = [];
  protected groupParticipants: RaceParticipant[] = [];
  protected currentGroup: number = 0;
  protected qrCodeUrl?: string;
  protected serverUrlBase: string = window?.location?.origin || "";
  protected laneQrCodeCache = new Map<number, string>();
  protected generatingLaneQrCodes = new Set<number>();
  protected driverViewQrCodeCache = new Map<string, string>();
  private latestPredictionRecord: RacePredictionRecord | null = null;

  private previousTime: number = 0;
  private playedSecondsLeft = new Set<number>();
  private playedSecondsElapsed = new Set<number>();
  private playedLapsLeft = new Set<number>();
  private playedLapsElapsed = new Set<number>();
  private playedAutoStart = new Set<number>();
  private playedAutoStartElapsed = new Set<number>();
  private playedAutoAdvance = new Set<number>();
  private playedAutoAdvanceElapsed = new Set<number>();
  private previousAutoStartRemaining = 0;
  private previousAutoAdvanceRemaining = 0;
  private leaderLaps = 0;
  private playedHalfway = false;

  // Exit Confirmation Modal State
  showExitConfirmation = false;
  exitModalTitle = "RD_CONFIRM_EXIT_TITLE";
  exitModalMessage = "RD_CONFIRM_EXIT_MESSAGE";
  exitConfirmText = "RD_CONFIRM_EXIT_BTN_LEAVE";
  exitCancelText = "RD_CONFIRM_EXIT_BTN_STAY";

  // Skip Heat Confirmation Modal State
  showSkipHeatConfirmation = false;
  skipHeatModalTitle = "RD_CONFIRM_SKIP_HEAT_TITLE";
  skipHeatModalMessage = "RD_CONFIRM_SKIP_HEAT_MESSAGE";
  skipHeatConfirmText = "GEN_YES";
  skipHeatCancelText = "GEN_NO";

  recordData: any = null;

  // Skip Race Confirmation Modal State
  showSkipRaceConfirmation = false;
  skipRaceModalTitle = "RD_CONFIRM_SKIP_RACE_TITLE";
  skipRaceModalMessage = "RD_CONFIRM_SKIP_RACE_MESSAGE";
  skipRaceConfirmText = "GEN_YES";
  skipRaceCancelText = "GEN_NO";
  showRaceAgainConfirmation = false;

  // Restart Heat Confirmation Modal State
  showRestartHeatConfirmation = false;
  restartHeatModalTitle = "RD_CONFIRM_RESTART_HEAT_TITLE";
  restartHeatModalMessage = "RD_CONFIRM_RESTART_HEAT_MESSAGE";
  restartHeatConfirmText = "GEN_YES";
  restartHeatCancelText = "GEN_NO";

  // Defer Heat Confirmation Modal State
  showDeferHeatConfirmation = false;
  deferHeatModalTitle = "RD_CONFIRM_DEFER_HEAT_TITLE";
  deferHeatModalMessage = "RD_CONFIRM_DEFER_HEAT_MESSAGE";
  deferHeatConfirmText = "GEN_YES";
  deferHeatCancelText = "GEN_NO";

  // Acknowledgement Modal State (kept for interface errors)
  activeMenu: string | null = null;
  ackModalMessageParams: Record<string, any> = {};
  viewerRaceEndedHandler!: ViewerRaceEndedHandler;

  // Hardware Health Alert State
  currentHardwareAlert: IInterfaceAlertEvent | null = null;
  showHardwareAlertBanner = false;
  showHardwareAlertModal = false;

  get showAckModal(): boolean {
    return this.viewerRaceEndedHandler?.showAckModal ?? false;
  }
  set showAckModal(v: boolean) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.showAckModal = v;
  }
  get ackModalTitle(): string {
    return this.viewerRaceEndedHandler?.ackModalTitle ?? "";
  }
  set ackModalTitle(v: string) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.ackModalTitle = v;
  }
  get ackModalMessage(): string {
    return this.viewerRaceEndedHandler?.ackModalMessage ?? "";
  }
  set ackModalMessage(v: string) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.ackModalMessage = v;
  }
  get ackModalButtonText(): string {
    return (
      this.viewerRaceEndedHandler?.ackModalButtonText ?? "ACK_MODAL_BTN_OK"
    );
  }
  set ackModalButtonText(v: string) {
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.ackModalButtonText = v;
  }
  private _raceHasEnded = false;
  get raceHasEnded(): boolean {
    return this.viewerRaceEndedHandler?.raceHasEnded ?? this._raceHasEnded;
  }
  set raceHasEnded(v: boolean) {
    this._raceHasEnded = v;
    if (this.viewerRaceEndedHandler)
      this.viewerRaceEndedHandler.raceHasEnded = v;
  }
  forceExit = false;

  public Role = Role;
  showLoginModal = false;
  private pendingNavigationUrl = "";

  private audioService: AudioService;
  private childWindowManagerService: ChildWindowManagerService;
  private dateTimeFormatService: DateTimeFormatService;
  private titleService?: Title;
  private sanitizer?: DomSanitizer =
    inject(DomSanitizer, { optional: true }) ?? undefined;
  eloRankingsService =
    inject(EloRankingsService, { optional: true }) ?? undefined;

  constructor(
    private el: ElementRef,
    private translationService: TranslationService,
    private dataService: DataService,
    private raceService: RaceService,
    private settingsService: SettingsService,
    private raceFlagService: RaceFlagService,
    private router: Router,
    private raceConnectionService: RaceConnectionService,
    private cdr: ChangeDetectorRef,
    private customUiService: CustomUiService,
    private logger: LoggerService,
    private route: ActivatedRoute,
    private printService: PrintService,
    public authService: AuthService,
    private helpService: HelpService,
    private predictionService?: RacePredictionService,
    childWindowManagerService?: ChildWindowManagerService,
    private customWidgetService?: CustomWidgetService,
    private navigationService?: NavigationService,
    dateTimeFormatService?: DateTimeFormatService,
    audioService?: AudioService,
    titleService?: Title,
  ) {
    super();
    let injectedTitle: Title | null = null;
    try {
      injectedTitle = inject(Title, { optional: true });
    } catch {
      // Ignore if outside injection context
    }
    this.titleService = titleService ?? injectedTitle ?? undefined;
    this.audioService = audioService ?? inject(AudioService);
    this.fuelAudioTracker = new FuelAudioTracker(this.audioService, (urlOrId) =>
      this.resolveAssetPlayableUrl(urlOrId),
    );
    this.childWindowManagerService =
      childWindowManagerService ?? inject(ChildWindowManagerService);
    this.dateTimeFormatService =
      dateTimeFormatService ?? inject(DateTimeFormatService);
    this.customWidgetService =
      customWidgetService ??
      inject(CustomWidgetService, { optional: true }) ??
      undefined;
    this.navigationService =
      navigationService ??
      inject(NavigationService, { optional: true }) ??
      undefined;
    // Initial default columns, will be overwritten in ngOnInit
    this.columns = [];
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.pendingNavigationUrl = event.url;
      }
    });
    effect(() => {
      this.activeCustomUi();
      this.hasLoadedToolboxStates = false;
      this.loadToolboxExpandedStatesFromLayout();
    });
    effect(() => {
      const customizing = this.layoutCustomizing();
      if (customizing && this.isUIEditorMode()) {
        this.ensureToolboxVisible();
      }
    });
    effect(() => {
      const inputLane = this.inputLaneIndex();
      if (inputLane !== undefined) {
        this.updateRacedayLayout();
        this.updateAudioRelevance();
        this.cdr.markForCheck();
      }
    });
    effect(() => {
      const inputDriver = this.inputDriverId();
      if (inputDriver !== undefined) {
        this.checkDriverStatus();
        this.updateRacedayLayout();
        this.updateAudioRelevance();
        this.cdr.markForCheck();
      }
    });
  }

  public driverRankings = new Map<string, number>();
  protected isInterfaceConnected: boolean = false;
  protected draggingLane: number | null = null;
  protected isDragging: boolean = false;
  protected raceState: RaceState = RaceState.UNKNOWN_STATE;
  protected assets: any[] = [];
  protected hasRacedInCurrentHeat: boolean = false;
  protected highlightedDrivers: Set<string> = new Set();
  private lapHighlightTimers: Map<string, any> = new Map();
  private cachedNonGridWidgets: any[] = [];
  private cachedNonGridWidgetsRef: any[] | null = null;
  private cachedNonGridWidgetsLength = -1;
  private cachedGrids: RacedayGridDescriptor[] = [];
  private cachedGridsWidgetsRef: any[] | null = null;
  private cachedGridsWidgetsLength = -1;
  private cachedGridsDataCounts: string = "";
  private cachedGridsParticipantsCount = -1;
  private cachedGridsHeatDriversCount = -1;
  private cachedGridIds: string[] = [];
  private cachedGridIdsWidgetsRef: any[] | null = null;
  private cachedOverallGridIds?: Set<string>;
  private cachedOverallGridWidgetsRef: any = null;
  private cachedSeedGridIds?: Set<string>;
  private cachedSeedGridWidgetsRef: any = null;
  private cachedDefaultLaneWidgetSettings: any = null;
  private cachedDefaultLaneWidgetsRef: any = null;
  private carLocations = new Map<number, number>();
  private carCanRefuel = new Map<number, boolean>();
  private fuelAudioTracker: FuelAudioTracker;
  private get laneFuelAudioStates(): Map<number, any> {
    return this.fuelAudioTracker.getStates();
  }

  private dropdownIconCache = new Map<string, SafeStyle | string>();
  private deactivateSubject = new Subject<boolean>();
  private livePredictionSubject = new Subject<void>();

  // Layout customization state
  isUIEditorMode = input<boolean>(false);
  isPracticeLayoutEditor = input<boolean>(false);
  layoutCustomizing = input<boolean | undefined>(undefined);
  inputLaneIndex = input<number | undefined>(undefined);
  inputDriverId = input<string | undefined>(undefined);
  inputWindowRole = input<WindowRole | undefined>(undefined);
  routeLaneIndex?: number;
  routeDriverId?: string;
  windowRole?: WindowRole;
  isRacingInCurrentHeat = false;
  driverViewLaneIndex?: number;
  selectedHeatIndex = 0;
  eloScope: EloScope = "driver";
  eloRatingScope: EloRatingScope = "overall";
  eloViewFilter = "all";
  selectedEloDriverKey = "";
  cachedOverallAllCount: number | null = null;
  cachedRaceAllCount: number | null = null;
  seasonData: Season | null = null;
  loadedSeasonStandings: SeasonStandingItem[] = [];
  predictionRecord: RacePredictionRecord | null = null;
  evaluationRecord: PredictionEvaluationRecord | null = null;
  eloRatingsData: LiveRatingsResponse | null = null;
  isReviewingPastRace = false;
  reviewSeasonId?: string;
  reviewRaceId?: string;

  get activeWindowRole(): WindowRole | undefined {
    return this.inputWindowRole() ?? this.windowRole;
  }

  setSelectedHeatIndex(index: number): void {
    RacedayWindowContextHelper.setSelectedHeatIndex(this, index);
  }

  setEloScope(scope: EloScope): void {
    RacedayWindowContextHelper.setEloScope(this, scope);
  }

  setEloRatingScope(scope: EloRatingScope): void {
    RacedayWindowContextHelper.setEloRatingScope(this, scope);
  }

  setEloViewFilter(filter: string): void {
    RacedayWindowContextHelper.setEloViewFilter(this, filter);
  }

  setSelectedEloDriverKey(driverKey: string): void {
    RacedayWindowContextHelper.setSelectedEloDriverKey(this, driverKey);
  }

  getWindowContextLabelValue(key: string): string {
    return RacedayWindowContextHelper.getWindowContextLabelValue(this, key);
  }

  openDriverResults(driverId?: string): void {
    RacedayWindowContextHelper.openDriverResults(this, driverId);
  }

  openEloExplorer(): void {
    RacedayWindowContextHelper.openEloExplorer(this);
  }

  refreshEloData(): void {
    this.eloRefreshToken++;
    RacedayWindowContextHelper.ensureEloDataLoaded(this, true);
    this.cdr.markForCheck();
  }

  refreshPredictionsData(force = false): void {
    this.predictionRefreshToken++;
    RacedayWindowContextHelper.ensurePredictionDataLoaded(this, force);
    this.cdr.markForCheck();
  }

  ensureSeasonDataLoaded(force = false): void {
    RacedayWindowContextHelper.ensureSeasonDataLoaded(this, force);
  }

  ensureEloDataLoaded(force = false): void {
    RacedayWindowContextHelper.ensureEloDataLoaded(this, force);
  }

  ensurePredictionDataLoaded(force = false): void {
    RacedayWindowContextHelper.ensurePredictionDataLoaded(this, force);
  }

  eloRefreshToken = 0;
  predictionRefreshToken = 0;
  lapToken = 0;

  get activeDriverId(): string | undefined {
    return this.inputDriverId() !== undefined
      ? this.inputDriverId()
      : this.routeDriverId;
  }

  get isDriverView(): boolean {
    return RacedayWindowContextHelper.isDriverView(this);
  }

  private _currentHeat?: Heat;
  get currentHeat(): Heat | undefined {
    return this._currentHeat || this.raceService.getCurrentHeat() || this.heat;
  }
  set currentHeat(value: Heat | undefined) {
    this._currentHeat = value;
  }

  uiScale = input<number>(1);
  editingSettings = input<Settings | undefined>(undefined);
  activeCustomUi = input<CustomUI | null>(null);
  selectedWidgetId = input<string | null>(null);
  selectedAnchor = input<string | null>(null);
  isCountdownPreviewActive = input<boolean>(false);
  gridSession = input<LaneGridSession | null>(null);
  widgetSelected = output<string | null>();
  /** Layout Editor multi-select (phase 4c-1): all selected ids, main first. */
  selectedWidgetIds = input<string[]>([]);
  /** Shift / Ctrl-click on a widget. */
  selectionToggled = output<string>();
  /** Widgets fully inside a box drawn on the empty canvas (Shift = add). */
  boxSelected = output<{ ids: string[]; additive: boolean }>();
  /** A click (no drag) on a widget of a multi-selection: select only it. */
  soleSelected = output<string>();
  anchorSelected = output<{ widgetId: string; anchor: string | null }>();
  finishGrid = output<void>();
  deleteGrid = output<string>();
  gridBoundsChange = output<LaneGridBounds>();

  selectAnchor(widgetId: string, anchor: string | null): void {
    if (this.selectedWidgetId() !== widgetId) {
      this.widgetSelected.emit(widgetId);
    }
    this.anchorSelected.emit({ widgetId, anchor });
  }

  get visualScale(): number {
    return this.isUIEditorMode() ? this.uiScale() : this.scale;
  }

  get toolboxScale(): number {
    return 1;
  }
  @ViewChild("toolboxTemplate", { static: true })
  toolboxTemplate?: TemplateRef<any>;
  layoutChanged = output<LayoutConfig>();
  columnsChanged = output<void>();
  requestAbout = output<void>();
  private _isLayoutCustomizing = false;
  get isLayoutCustomizing(): boolean {
    return this.layoutCheckMemo.get(
      "customizing",
      () => this.layoutCustomizing() ?? this._isLayoutCustomizing,
    );
  }
  set isLayoutCustomizing(val: boolean) {
    this.layoutCheckMemo.invalidate();
    this._isLayoutCustomizing = val;
  }

  @HostBinding("style.overflow")
  get overflowStyle() {
    return this.isUIEditorMode() ? "visible" : "hidden";
  }

  @HostBinding("class.driver-station-host")
  get isDriverStationHost(): boolean {
    return this.isDriverStation && !this.isUIEditorMode();
  }

  @HostBinding("class.driver-view-host")
  get isDriverViewHost(): boolean {
    return this.isDriverView && !this.isUIEditorMode();
  }

  isLayoutEditorMinimized = false;
  layoutEditorPosition = { x: 0, y: 0 };
  layout!: LayoutConfig;

  @HostBinding("class.has-custom-bg")
  get hasCustomLayoutBackground(): boolean {
    return isCustomLayoutBackground(this.layoutBackground);
  }

  get defaultBackgroundVariant(): LayoutBackgroundDefaultVariant {
    if (this.isDriverStationHost) {
      return "driver-station";
    }
    if (this.isDriverViewHost) {
      return "driver-view";
    }
    return "raceday";
  }

  get layoutBackground(): LayoutBackgroundConfig | undefined {
    return (this.layout as LayoutConfig | undefined)?.background;
  }

  public syncLayoutFromEditor(newLayout: LayoutConfig): void {
    if (newLayout) {
      this.invalidateGridCache();
      this.layout = JSON.parse(JSON.stringify(newLayout));
      if (this.layout.widgets) {
        this.layout.widgets =
          LaneGridReplicationHelper.cleanOrphanedGridWidgets(
            this.layout.widgets,
          );
      }
      this.loadColumns();
      this.cdr.markForCheck();
    }
  }

  draggedWidgetType: string | null = null;
  toolboxSearchTerm = "";
  toolboxGroupExpandedStates = new Map<string, boolean>();
  toolboxSubgroupExpandedStates = new Map<string, boolean>();
  private hasLoadedToolboxStates = false;

  get activeLaneIndex(): number | undefined {
    if (this.inputLaneIndex() !== undefined) {
      return this.inputLaneIndex();
    }
    if (this.routeLaneIndex !== undefined) {
      return this.routeLaneIndex;
    }
    if (this.isDriverView && this.isRacingInCurrentHeat) {
      return this.driverViewLaneIndex;
    }
    return undefined;
  }

  get isDriverStation(): boolean {
    return this.activeLaneIndex !== undefined || this.isDriverStationLayout;
  }

  get isFuelRace(): boolean {
    const race = this.race || this.raceService?.getRace();
    const track = this.track || race?.track;
    return this.fuelAudioTracker?.isFuelRace(race, track) ?? false;
  }

  get isPracticeLayout(): boolean {
    const isDemo = this.race?.entity_id?.startsWith("demo_") || false;
    return (
      this.isPracticeLayoutEditor() || (this.race?.practice ?? false) || isDemo
    );
  }

  ngOnChanges(changes: SimpleChanges) {
    const settingsChange = changes["editingSettings"];
    const uiChange = changes["activeCustomUi"];
    const hasMeaningfulChange =
      (settingsChange && !settingsChange.firstChange) ||
      (uiChange && !uiChange.firstChange);

    if (hasMeaningfulChange && this.isUIEditorMode()) {
      const settings = this.editingSettings();
      if (settings) {
        this.isLayoutEditorMinimized = settings.layoutEditorMinimized ?? false;
        const targetX = settings.layoutEditorPositionX ?? 0;
        const targetY = settings.layoutEditorPositionY ?? 0;
        const clamped = this.clampLayoutEditorPosition({
          x: targetX,
          y: targetY,
        });
        if (
          this.layoutEditorPosition.x !== clamped.x ||
          this.layoutEditorPosition.y !== clamped.y
        ) {
          this.layoutEditorPosition = clamped;
        }
      }
      if (this.currentRacedayLayout?.widgets) {
        this.invalidateGridCache();
        this.layout = JSON.parse(JSON.stringify(this.currentRacedayLayout));
      } else {
        this.invalidateGridCache();
        this.layout = this.getDefaultLayout();
      }
      this.updateScale();
      this.loadColumns();
      if (this.heat) {
        this.sortHeatDrivers();
      }
      this.cdr.markForCheck();
    }
  }

  ngDoCheck(): void {
    this.layoutCheckMemo.begin();
  }

  ngAfterViewChecked(): void {
    this.layoutCheckMemo.end();
  }

  ngOnInit() {
    RacedaySlotcarsHelper.loadCars(this);
    this.setupInitialState();
    if (!this.isUIEditorMode()) RacedayLongTaskMonitor.start(this);
    this.subscribeToAssets();
    this.detectShortcutKey();
    this.updateScale();
    this.updateTabTitle();

    if (
      this.customWidgetService &&
      this.customWidgetService.getCustomWidgets().length === 0
    ) {
      this.customWidgetService.reloadCustomWidgets().catch(() => {});
    }

    if (this.customWidgetService?.customWidgets$) {
      this.subscriptions.push(
        this.customWidgetService.customWidgets$.subscribe(() => {
          if (!this.isDestroyed) {
            this.cdr.markForCheck();
          }
        }),
      );
    }

    this.initVisualViewport();
    this.initHelpStepSubscription();

    if (this.isUIEditorMode()) {
      if (this.layoutCustomizing() === undefined) {
        this.isLayoutCustomizing = true;
      }
      this.setupMockDataForEditor();
      return;
    }

    this.subscribeToRaceData();
    this.subscribeToRaceTime();
    this.subscribeToLapEvents();
    this.subscribeToLiveUpdates();
    this.subscribeToUIEvents();
    RacedayWindowContextHelper.subscribeToGraphRefresh(this);

    this.subscriptions.push(
      this.livePredictionSubject.pipe(debounceTime(500)).subscribe(() => {
        if (!this.isDestroyed) {
          this.loadPredictionsForCurrentRace();
          this.cdr.markForCheck();
        }
      }),
    );

    this.initLayoutAndTranslationSubscriptions();
    RacedayWindowContextHelper.startInitialDataSafetyTimer(this);
  }

  ngAfterViewInit(): void {
    this.initVisualViewport();
  }

  private initVisualViewport(): void {
    RacedayInitSetupHelper.initVisualViewport(this);
  }

  private initHelpStepSubscription(): void {
    RacedayInitSetupHelper.initHelpStepSubscription(this);
  }

  private initLayoutAndTranslationSubscriptions(): void {
    RacedayInitSetupHelper.initLayoutAndTranslationSubscriptions(this);
  }

  private setupInitialState() {
    RacedayInitSetupHelper.setupInitialState(this);
  }

  private subscribeToAssets() {
    RacedayInitSetupHelper.subscribeToAssets(this);
  }

  private setupMockDataForEditor() {
    RacedayInitSetupHelper.setupMockDataForEditor(this);
  }

  ngOnDestroy() {
    RacedayWindowContextHelper.clearInitialDataSafetyTimer(this);
    RacedayLongTaskMonitor.stop(this);
    RacedayRaceLifecycleHelper.cancelScheduledGo(this);
    if (this.countdownOverlayTimeout) {
      clearTimeout(this.countdownOverlayTimeout);
      this.countdownOverlayTimeout = null;
    }
    RacedayInitSetupHelper.teardownVisualViewport(this);
    LaneGridAnimationHelper.reset();
    this.lapHighlightTimers.forEach((timer) => clearTimeout(timer));
    this.lapHighlightTimers.clear();
    this.highlightedDrivers.clear();
    this.audioService.reset();
    if (
      typeof window !== "undefined" &&
      window.visualViewport &&
      typeof window.visualViewport.removeEventListener === "function" &&
      this.visualViewportHandler
    ) {
      window.visualViewport.removeEventListener(
        "resize",
        this.visualViewportHandler,
      );
      window.visualViewport.removeEventListener(
        "scroll",
        this.visualViewportHandler,
      );
    }

    if (this.isUIEditorMode()) {
      this.isDestroyed = true;
      this.subscriptions.forEach((sub) => sub.unsubscribe());
      this.subscriptions = [];
      return;
    }

    if (this.viewerRaceEndedHandler) {
      this.viewerRaceEndedHandler.stopListening();
    }
    this.isDestroyed = true;
    const currentNav = this.router.getCurrentNavigation();
    let destUrl = this.pendingNavigationUrl || this.router.url || "";
    if (currentNav && currentNav.extractedUrl) {
      destUrl = currentNav.extractedUrl.toString();
    }
    const isNavigatingToSetup = destUrl.includes("raceday-setup");
    if (
      isNavigatingToSetup &&
      !this.raceHasEnded &&
      this.raceState !== RaceState.RACE_OVER
    ) {
      sessionStorage.setItem("skipIntro", "true");
    }
    this.raceConnectionService.disconnect(isNavigatingToSetup);

    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.subscriptions = [];

    if (!this.childWindowManagerService.isRacePreservingRoute(destUrl)) {
      this.childWindowManagerService.closeAllWindows();
    }
  }

  private showInterfaceError(titleKey: string, messageKey: string) {
    if (this.raceHasEnded || this.raceState === RaceState.RACE_OVER) {
      return;
    }
    this.ackModalTitle = titleKey;
    this.ackModalMessage = messageKey;
    this.showAckModal = true;
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  openHardwareAlertDetails(alert?: IInterfaceAlertEvent | null): void {
    if (alert) {
      this.currentHardwareAlert = alert;
    }
    this.showHardwareAlertModal = true;
    this.cdr.markForCheck();
  }

  closeHardwareAlertDetails(): void {
    this.showHardwareAlertModal = false;
    this.cdr.markForCheck();
  }

  openHardwareAlertHelp(): void {
    this.helpLinkService.openHelp(
      "troubleshooting",
      "microcontroller-brownout-resets",
    );
  }

  dismissHardwareAlert(): void {
    this.showHardwareAlertBanner = false;
    this.cdr.markForCheck();
  }

  formatAlertTimestamp(timestampMs?: number | any): string {
    if (!timestampMs) return "";
    const ms =
      typeof timestampMs === "number" ? timestampMs : Number(timestampMs);
    if (isNaN(ms) || ms === 0) return "";
    const d = new Date(ms);
    return d.toLocaleTimeString();
  }

  canDeactivate(
    nextState?: RouterStateSnapshot,
  ): Observable<boolean> | Promise<boolean> | boolean {
    if (this.forceExit) {
      return true;
    }
    if (nextState) {
      if (
        this.childWindowManagerService?.isRacePreservingRoute(nextState.url) ||
        isRaceKeptOpenRoute(nextState.url)
      ) {
        return true;
      }
    }
    this.showSkipHeatConfirmation = false;
    this.showRestartHeatConfirmation = false;
    this.showDeferHeatConfirmation = false;

    if (this.raceHasEnded || this.raceState === RaceState.RACE_OVER) {
      this.exitModalTitle = "RD_RACE_ENDED_TITLE";
      this.exitModalMessage = "RD_CONFIRM_EXIT_RACE_ENDED_MESSAGE";
    } else {
      this.exitModalTitle = "RD_CONFIRM_EXIT_TITLE";
      this.exitModalMessage = "RD_CONFIRM_EXIT_MESSAGE";
    }

    this.exitConfirmText = "RD_CONFIRM_EXIT_BTN_LEAVE";
    this.exitCancelText = "RD_CONFIRM_EXIT_BTN_STAY";
    this.showExitConfirmation = true;
    this.cdr.markForCheck();
    return this.deactivateSubject.asObservable();
  }

  protected totalHeats: number = 0;
  isStartingRace = false;
  isMenuOpen = false;
  isFileMenuOpen = false;
  isManageMenuOpen = false;
  isWindowsMenuOpen = false;
  isOptionsMenuOpen = false;
  scale: number = 1;
  dashboardWidth: number = 1920;
  dashboardHeight: number = 1080;
  displayContentWidth: number = 1920;
  displayContentHeight: number = 1080;
  scaleTransform: string = "none";
  contentLeft: number = 0;
  contentTop: number = 0;
  @ViewChild("dashboardWrapper") dashboardWrapperRef?: ElementRef<HTMLElement>;
  @ViewChild("bodyScroll") bodyScrollRef?: ElementRef<HTMLElement>;
  private visualViewportHandler?: () => void;
  isDriversStationOpen = false;
  private helpLinkService = inject(HelpLinkService);
  private bugReportService = inject(BugReportService, { optional: true });

  @HostListener("window:beforeunload", ["$event"])
  onBeforeUnload($event: any) {
    if (this.authService.currentRole !== Role.VIEWER && !this.raceHasEnded) {
      $event.preventDefault();
      $event.returnValue = true;
    }
  }

  @HostListener("window:pagehide", ["$event"])
  onPageHide(_event: any) {
    if (this.isUIEditorMode()) {
      return;
    }
    this.raceConnectionService.disconnect();
    this.childWindowManagerService.closeAllWindows();
  }

  @HostListener("window:keyup", ["$event"])
  override handleKeyUpEvent(event: KeyboardEvent) {
    super.handleKeyUpEvent(event);
  }

  @HostListener("window:keydown", ["$event"])
  override handleKeyboardEvent(event: KeyboardEvent) {
    super.handleKeyboardEvent(event);
  }

  @HostListener("window:resize")
  override onResize() {
    super.onResize();
  }

  @HostListener("document:click", ["$event"])
  override onDocumentClick(event: MouseEvent) {
    super.onDocumentClick(event);
  }
}
