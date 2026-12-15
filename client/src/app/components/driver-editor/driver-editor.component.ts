import { Location } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { forkJoin, Subscription } from "rxjs";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import { DriverAudioConfigComponent } from "@app/components/shared/driver-audio-config/driver-audio-config.component";
import { DriverExportModalComponent } from "@app/components/shared/driver-export-modal/driver-export-modal.component";
import { DriverLabelManagerModalComponent } from "@app/components/shared/driver-label-manager-modal/driver-label-manager-modal.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSavedListComponent } from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import {
  driverOverview,
  EntityOverviewComponent,
} from "@app/components/shared/entity-overview/editor-overviews";
import { ImageSelectorComponent } from "@app/components/shared/image-selector/image-selector.component";
import { ImportModalComponent } from "@app/components/shared/import-modal/import-modal.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { DataService } from "@app/data.service";
import { AutoSelectDefaultDirective } from "@app/directives/auto-select-default.directive";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import { AssetType, normalizeAssetType } from "@app/models/asset";
import { Driver } from "@app/models/driver";
import { DriverImportResult } from "@app/models/driver-import.model";
import { DriverLabel } from "@app/models/driver-label";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  ConnectionMonitorService,
  ConnectionState,
} from "@app/services/connection-monitor.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { createTTSContext, mockTTSContext } from "@app/utils/audio";
import { getContrastColor } from "@app/utils/color.utils";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";

import { DriverClubIdComponent } from "./driver-club-id/driver-club-id.component";
import {
  areDriversEqual,
  cloneDriver,
  DriverAudioSlot,
  focusDriverNameInput,
  generateUniqueDriverName,
  generateUniqueDriverNickname,
  getDriverUnsavedReasons,
  isDriverNameUnique,
  isDriverNicknameUnique,
  mergeDriverAsset,
  syncLinkedNameAndNickname,
  toDriver,
  updateDriverAudioText,
  updateDriverAudioType,
  updateDriverAudioUrl,
} from "./driver-editor.helper";
import {
  applySavedDriver,
  buildDriverSelectItems,
  buildNewDriverTemplate,
  formatSaveErrorMessage,
  loadLinkState,
  mapRawDrivers,
  navigateDriverEditorBack,
  navigateNewDriver,
  prepareDriverForSaveAsNew,
  processImportedAssets,
  removeDriverFromList,
  resolveInitialDriverId,
  resolveTargetDriverIdAfterImport,
  saveLinkState,
} from "./driver-editor-actions.helper";
import {
  DRIVER_CARD_NAV_GROUPS,
  DRIVER_SOUND_CARDS,
  driverClubSyncSummary,
  driverLabelsSummary,
  driverProfileSummary,
  DriverSoundCard,
  driverSoundsSummary,
} from "./driver-editor-cards.helper";
import { buildDriverEditorHelpSteps } from "./driver-editor-help.helper";

export { DriverAudioSlot } from "./driver-editor.helper";

@Component({
  standalone: true,
  selector: "app-driver-editor",
  templateUrl: "./driver-editor.component.html",
  styleUrls: ["./driver-editor.component.css"],
  imports: [
    EntityOverviewComponent,
    AutoSelectDefaultDirective,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSavedListComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    ImageSelectorComponent,
    FormsModule,
    DriverAudioConfigComponent,
    TranslatePipe,
    ConfirmationModalComponent,
    ImportModalComponent,
    DriverExportModalComponent,
    DriverLabelManagerModalComponent,
    DriverClubIdComponent,
  ],
})
export class DriverEditorComponent
  implements OnInit, OnDestroy, DirtyComponent
{
  /** Opens on an overview of everyone; a card opens the editor. */
  readonly overview = driverOverview(this);
  // Discard Changes Confirmation Modal
  lifecycle!: EditorLifecycleHelper;

  // Delete Driver Confirmation Modal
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
  private isReverting = false;
  @ViewChild(EditorTitleComponent) titleComponent!: EditorTitleComponent;
  private isDestroyed = false;
  private dataSubscription: Subscription | null = null;
  selectedDriver?: Driver;
  editingDriver?: Driver;
  isLoading: boolean = true;
  isSaving: boolean = false;
  isAutoSaving: boolean = false;
  isUploading: boolean = false;
  scale: number = 1;
  public navigateBackOnSave = false;
  defaultDriverName: string = "";
  defaultDriverNickname: string = "";

  focusNameInput() {
    focusDriverNameInput();
  }

  // Unified Editor & Selection State
  isEditMode: boolean = false;
  private isPreservingEditModeOnNavigation: boolean = false;
  private transitionToReadOnlyOnSave: boolean = false;
  driverSelectItems: { id: string; name: string }[] = [];
  selectedDriverId: string | undefined = undefined;

  // Manual change tracking baseline
  originalDriver: Driver | null = null;

  // Undo Manager
  undoManager!: UndoManager<Driver>;

  // Driver Data
  allDrivers: Driver[] = [];
  allLabels: DriverLabel[] = [];
  isLabelManagerOpen: boolean = false;
  private initialLastEditedId: string | null = null;

  // Assets for presets
  avatarAssets: any[] = [];
  soundAssets: any[] = [];

  // Connection Monitoring
  isConnectionLost = false;
  private connectionSubscription: Subscription | null = null;
  private subscriptions: Subscription[] = [];

  isNameNicknameLinked: boolean = false;

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;
  /** The Saved Drivers list folded to its header bar. */
  savedListCollapsed = false;
  /** The four Sounds cards. */
  readonly soundCards: readonly DriverSoundCard[] = DRIVER_SOUND_CARDS;
  /** The section menu and which cards are open. */
  readonly nav: EditorCardNav;
  readonly clubId = viewChild(DriverClubIdComponent);

  /** One line for the Profile card. */
  get profileSummary(): string {
    return driverProfileSummary(
      this.translationService,
      this.editingDriver,
      this.isNameNicknameLinked,
    );
  }

  /** One line for the Labels card. */
  get labelsSummary(): string {
    return driverLabelsSummary(
      this.translationService,
      this.getAssignedLabels(),
    );
  }

  /** One line for the Club Sync card. */
  get clubSyncSummary(): string {
    return driverClubSyncSummary(
      this.translationService,
      this.clubId()?.info(),
    );
  }

  /** One line for a Sounds card: how many of its sounds are on. */
  soundsSummary(card: DriverSoundCard): string {
    return driverSoundsSummary(
      this.translationService,
      this.editingDriver,
      card.group,
    );
  }

  /** Opens every Sounds card (the help tour points into them). */
  openSoundCards(): void {
    for (const card of this.soundCards) this.nav.setOpen(card.id, true);
  }

  saveLinkState() {
    saveLinkState(this.isNameNicknameLinked, this.logger);
  }

  loadLinkState() {
    this.isNameNicknameLinked = loadLinkState(false, this.logger);
  }

  toggleNameNicknameLink() {
    this.isNameNicknameLinked = !this.isNameNicknameLinked;
    this.saveLinkState();
    if (
      this.isNameNicknameLinked &&
      syncLinkedNameAndNickname(this.editingDriver)
    ) {
      this.onInputChange();
    }
  }

  constructor(
    private dataService: DataService,
    private cdr: ChangeDetectorRef,
    private translationService: TranslationService,
    private router: Router,
    protected route: ActivatedRoute,
    private connectionMonitor: ConnectionMonitorService,
    private location: Location,
    private helpService: HelpService,
    private raceConnectionService: RaceConnectionService,
    private settingsService: SettingsService,
    private logger: LoggerService,
    private navigationService: NavigationService,
  ) {
    this.undoManager = new UndoManager<Driver>(
      {
        clonner: (d) => cloneDriver(d),
        equalizer: (a, b) => areDriversEqual(a, b),
        applier: (d) => {
          // Preserve context ID safe-guard
          const currentId = this.editingDriver?.entity_id;
          this.editingDriver = d;
          if (currentId && this.editingDriver) {
            this.editingDriver.entity_id = currentId;
          }
        },
      },
      () => this.editingDriver, // snapshotGetter
    );
    this.nav = new EditorCardNav({
      groups: DRIVER_CARD_NAV_GROUPS,
      container: ".driver-sections-wrapper",
      storageKey: "driver_editor_cards",
      translation: this.translationService,
    });
    this.lifecycle = new EditorLifecycleHelper({
      cdr: this.cdr,
      translationService: this.translationService,
      getUnsavedReasons: () => this.getUnsavedReasons(),
      undoManager: this.undoManager,
      hasChanges: () => this.hasChanges(),
      isSaveValid: () => !this.isNameInvalid && !this.isNicknameInvalid,
      isSaving: () => this.isSaving,
      onAutoSave: () => this.updateDriver(false, true),
      logger: this.logger,
    });
  }

  ngOnInit() {
    this.initialLastEditedId = this.navigationService.getLastEditedId("driver");
    this.updateScale();
    this.connectionMonitor.startMonitoring();
    this.monitorConnection();
    this.raceConnectionService.connect();
    this.loadLinkState();

    this.subscriptions.push(
      this.helpService.currentStep$.subscribe((step) => {
        if (
          step?.selector?.includes("audio") ||
          step?.selector?.includes("-group")
        ) {
          this.openSoundCards();
          this.cdr.detectChanges();
        }
      }),
    );
    if (this.route.queryParamMap) {
      this.subscriptions.push(
        this.route.queryParamMap.subscribe((paramMap) => {
          if (this.isReverting) {
            this.isReverting = false;
            return;
          }
          const isEditorRoute =
            !this.router.url ||
            this.router.url === "/" ||
            this.router.url.startsWith("/driver-editor") ||
            this.router.url.includes("mock");
          if (!isEditorRoute) {
            return;
          }
          const nextId = paramMap.get("id");
          if (nextId && nextId !== "new") {
            this.navigationService.setLastEditedId("driver", nextId);
          }
          const currentId = this.editingDriver?.entity_id;
          if (
            currentId &&
            nextId !== currentId &&
            this.hasChanges() &&
            !this.isNavigationApproved
          ) {
            this.confirmDiscard().then((confirmed) => {
              if (confirmed) {
                this.loadData();
              } else {
                this.isReverting = true;
                this.router.navigate([], {
                  relativeTo: this.route,
                  queryParams: {
                    id: currentId,
                    from: this.route.snapshot.queryParamMap.get("from"),
                    returnUrl:
                      this.route.snapshot.queryParamMap.get("returnUrl"),
                  },
                  queryParamsHandling: "merge",
                });
              }
            });
          } else if (!currentId || nextId !== currentId) {
            this.loadData();
          }
        }),
      );
    } else {
      this.loadData();
    }

    if (this.undoManager) {
      this.subscriptions.push(
        this.undoManager.stateCommitted$.subscribe((event) => {
          if (
            event.type === "push" ||
            event.type === "undo" ||
            event.type === "redo"
          ) {
            this.autoSaveDriver();
          }
        }),
      );
    }
  }

  ngOnDestroy() {
    this.isDestroyed = true;
    this.raceConnectionService.disconnect();
    this.connectionMonitor.stopMonitoring();
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.undoManager.destroy();
  }

  get ttsContext(): any {
    if (!this.editingDriver) return mockTTSContext();
    return createTTSContext(this.editingDriver, {
      lastLapTime: 1.234,
      bestLapTime: 1.234,
      averageLapTime: 1.5,
      lapCount: 10,
    });
  }

  @HostListener("window:resize")
  onResize() {
    this.updateScale();
  }

  @HostListener("window:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (!this.isEditMode) return;
    const isCtrlOrMeta = event.metaKey || event.ctrlKey;
    if (isCtrlOrMeta && event.key === "z") {
      event.preventDefault();
      event.shiftKey ? this.redo() : this.undo();
    } else if (isCtrlOrMeta && event.key === "y") {
      event.preventDefault();
      this.redo();
    }
  }

  private updateScale() {
    this.scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  }

  loadData() {
    this.isNavigationApproved = false;
    this.isLoading = true;
    this.dataSubscription = forkJoin({
      drivers: this.dataService.getDrivers(),
      assets: this.dataService.listAssets(),
      labels: this.dataService.getDriverLabels(),
    }).subscribe({
      next: (result) => {
        try {
          this.loadDataInternal(result.drivers, result.assets, result.labels);
        } finally {
          this.isLoading = false;
          if (!this.isDestroyed) {
            this.cdr.detectChanges();
          }
        }
      },
      error: (err) => {
        this.logger.error("Failed to load data", err);
        this.isLoading = false;
        if (!this.isDestroyed) {
          this.cdr.detectChanges();
        }
      },
    });
  }

  get isNameInvalid(): boolean {
    if (this.isLoading || !this.editingDriver) return false;
    return !this.editingDriver.name.trim() || !this.isNameUnique(true);
  }

  get isNicknameInvalid(): boolean {
    if (this.isLoading || !this.editingDriver) return false;
    return !this.editingDriver.nickname?.trim() || !this.isNicknameUnique(true);
  }

  areDriversEqual = areDriversEqual;
  toDriver = toDriver;

  isNameUnique(excludeSelf: boolean = true): boolean {
    const id = excludeSelf ? this.editingDriver?.entity_id : undefined;
    return isDriverNameUnique(this.allDrivers, this.editingDriver?.name, id);
  }

  isNicknameUnique(excludeSelf: boolean = true): boolean {
    const id = excludeSelf ? this.editingDriver?.entity_id : undefined;
    return isDriverNicknameUnique(
      this.allDrivers,
      this.editingDriver?.nickname,
      id,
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
    let startTime = Date.now();
    const intervalId = setInterval(() => {
      if (!this.isConnectionLost) {
        clearInterval(intervalId);
        return;
      }

      if (Date.now() - startTime > 5000) {
        clearInterval(intervalId);
        this.router.navigate(["/raceday-setup"]);
      }
    }, 1000);
  }

  onBack() {
    navigateDriverEditorBack(this.router, this.route);
  }

  isConfigValid(): boolean {
    return !this.isNameInvalid && !this.isNicknameInvalid;
  }

  isDirtyState(): boolean {
    if (!this.undoManager) return false;
    const umChanges = this.undoManager.hasChanges();
    if (!this.editingDriver || !this.originalDriver) return umChanges;
    const manualChanges = !areDriversEqual(
      this.editingDriver,
      this.originalDriver,
    );
    return umChanges || manualChanges;
  }

  hasChanges = (): boolean => this.isDirtyState();

  getUnsavedReasons(): string[] {
    return getDriverUnsavedReasons(
      this.editingDriver,
      this.isNameUnique(true),
      this.isNicknameUnique(true),
      this.isSaving,
      this.isDirtyState(),
    );
  }

  get discardMessage(): string {
    return this.lifecycle.discardMessage;
  }

  confirmDiscard = (): Promise<boolean> => this.lifecycle.confirmDiscard();

  onConfirmDiscard() {
    this.lifecycle.onConfirmDiscard(() => {
      if (this.originalDriver) {
        this.editingDriver = cloneDriver(this.originalDriver);
        this.undoManager.resetTracking(this.editingDriver);
      } else if (this.allDrivers.length > 0) {
        this.selectDriver(this.allDrivers[0]);
      }
      this.isEditMode = false;
    });
  }

  onCancelDiscard() {
    this.lifecycle.onCancelDiscard();
  }

  saveAsNew() {
    if (!this.editingDriver) return;
    const { name, nickname } = prepareDriverForSaveAsNew(
      this.editingDriver,
      this.allDrivers,
    );
    this.editingDriver.name = name;
    this.editingDriver.nickname = nickname;
    this.isEditMode = true;
    this.defaultDriverName = name;
    this.defaultDriverNickname = nickname;
    this.focusNameInput();
    this.updateDriver(true);
  }

  generateUniqueName(baseName: string, forceSuffix: boolean = false): string {
    return generateUniqueDriverName(this.allDrivers, baseName, forceSuffix);
  }

  generateUniqueNickname(
    baseNickname: string,
    forceSuffix: boolean = false,
  ): string {
    return generateUniqueDriverNickname(
      this.allDrivers,
      baseNickname,
      forceSuffix,
    );
  }

  private autoSaveDriver(): Promise<any> {
    if (!this.editingDriver) return Promise.resolve();
    if (this.isNameInvalid || this.isNicknameInvalid) return Promise.resolve();
    return this.lifecycle.scheduleAutoSave(() =>
      this.updateDriver(false, true),
    );
  }

  updateDriver(
    isSaveAsNew: boolean = false,
    isAutoSave: boolean = false,
  ): Promise<any> {
    if (!this.editingDriver || (!isSaveAsNew && !this.isDirtyState()))
      return Promise.resolve();
    if (this.isSaving) return Promise.resolve();
    this.isSaving = true;
    this.isAutoSaving = isAutoSave;
    return this.saveDriverData(isSaveAsNew, isAutoSave);
  }

  private loadDataInternal(
    rawDrivers: any[],
    assets: any[],
    rawLabels: any[] = [],
  ) {
    this.allDrivers = mapRawDrivers(rawDrivers);
    this.allLabels = rawLabels || [];
    this.updateDriverSelectItems();

    const processed = processImportedAssets(assets);
    this.avatarAssets = processed.avatarAssets;
    this.soundAssets = processed.soundAssets;

    const idParam = this.route.snapshot.queryParamMap.get("id");
    const resolved = resolveInitialDriverId(
      this.allDrivers,
      idParam,
      this.initialLastEditedId,
      this.navigationService.getLastEditedId("driver"),
    );
    if (resolved.isNew || !resolved.target) {
      this.startNewDriver();
    } else {
      this.selectDriver(resolved.target);
      this.isEditMode = false;
      this.navigationService.setLastEditedId(
        "driver",
        resolved.target.entity_id,
      );
    }

    const isNew = this.route.snapshot.queryParamMap.get("isNew") === "true";
    const isEdit = this.route.snapshot.queryParamMap.get("edit") === "true";
    if (
      this.isPreservingEditModeOnNavigation ||
      ((isNew || isEdit) && this.editingDriver)
    ) {
      this.isPreservingEditModeOnNavigation = false;
      this.isEditMode = true;
      if (isNew) {
        this.defaultDriverName = this.editingDriver?.name || "";
        this.defaultDriverNickname = this.editingDriver?.nickname || "";
      } else {
        this.defaultDriverName = "";
        this.defaultDriverNickname = "";
      }
      this.focusNameInput();
    }
  }

  undo() {
    if (!this.isEditMode) return;
    this.undoManager.undo();
  }
  redo() {
    if (!this.isEditMode) return;
    this.undoManager.redo();
  }

  onInputFocus() {
    this.undoManager.onInputFocus();
  }
  onInputChange() {
    this.undoManager.onInputChange();
    this.cdr.detectChanges();
  }
  onNameChange(name: string) {
    if (!this.editingDriver) return;
    this.editingDriver.name = name;
    if (this.isNameNicknameLinked) {
      this.editingDriver.nickname = name;
    }
    this.onInputChange();
  }
  onNicknameChange(nickname: string) {
    if (!this.editingDriver) return;
    this.editingDriver.nickname = nickname;
    if (this.isNameNicknameLinked) {
      this.editingDriver.name = nickname;
    }
    this.onInputChange();
  }
  onInputBlur() {
    this.undoManager.onInputBlur();
    this.cdr.detectChanges();
  }
  captureState() {
    this.undoManager.captureState();
    this.cdr.detectChanges();
  }

  onAudioTypeChange(
    slot: DriverAudioSlot,
    type: "preset" | "tts" | "none" | "audio_set",
  ) {
    if (!this.editingDriver) return;
    updateDriverAudioType(this.editingDriver, slot, type);
    this.captureState();
    this.cdr.markForCheck();
  }

  onAudioUrlChange(slot: DriverAudioSlot, url: string | undefined) {
    if (!this.editingDriver) return;
    updateDriverAudioUrl(this.editingDriver, slot, url);
    this.captureState();
    this.cdr.markForCheck();
  }

  onAudioTextChange(slot: DriverAudioSlot, text: string | undefined) {
    if (!this.editingDriver) return;
    updateDriverAudioText(this.editingDriver, slot, text);
    this.onInputChange();
    this.cdr.markForCheck();
  }

  onDriverAudioConfigChange(_event: {
    key: string;
    field: "type" | "url" | "text";
    value: any;
  }) {
    this.captureState();
    this.cdr.markForCheck();
  }

  onAssetSelected(asset: any) {
    if (!asset) return;
    const type = normalizeAssetType(asset.type);
    if (type === AssetType.AUDIO) {
      this.soundAssets = mergeDriverAsset(this.soundAssets, asset);
    } else if (type === AssetType.IMAGE) {
      this.avatarAssets = mergeDriverAsset(this.avatarAssets, asset);
    }
    this.captureState();
    this.cdr.markForCheck();
  }

  selectDriver(driver: Driver) {
    this.selectedDriver = driver;
    this.editingDriver = cloneDriver(driver);
    this.originalDriver = cloneDriver(driver);
    this.selectedDriverId = driver.entity_id;
    this.undoManager.initialize(this.editingDriver);
  }

  updateDriverSelectItems() {
    this.driverSelectItems = buildDriverSelectItems(this.allDrivers);
  }

  onSelectDriverById(id: string, force: boolean = false) {
    if (this.isEditMode && !force) return;
    if (this.selectedDriverId === id && !force) return;
    const found = this.allDrivers.find((d) => d.entity_id === id);
    if (found) {
      this.isEditMode = false;
      this.selectDriver(found);
      this.navigationService.setLastEditedId("driver", found.entity_id);
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { id: found.entity_id },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    }
  }

  onToggleEditMode() {
    if (!this.isEditMode) {
      this.isEditMode = true;
      this.focusNameInput();
      return;
    }

    if (this.isSaving) {
      this.transitionToReadOnlyOnSave = true;
      return;
    }

    if (this.isDirtyState()) {
      if (!this.isConfigValid()) {
        alert(this.translationService.translate("DE_ERROR_NAME_EXISTS"));
        return;
      }
      this.updateDriver(false, false);
    } else {
      this.isEditMode = false;
    }
  }

  onAddNewDriver() {
    if (this.isEditMode && this.isDirtyState()) {
      this.confirmDiscard().then(
        (confirmed) => confirmed && this.startNewDriver(),
      );
    } else {
      this.startNewDriver();
    }
  }

  startNewDriver() {
    this.isSaving = true;
    this.isEditMode = true;
    const defaultName =
      this.translationService.translate("DM_DEFAULT_DRIVER_NAME") ||
      "New Driver";
    const defaultNickname =
      this.translationService.translate("DM_DEFAULT_DRIVER_NICKNAME") ||
      "New Driver Nickname";
    const template = buildNewDriverTemplate(
      this.allDrivers,
      defaultName,
      defaultNickname,
    );

    this.subscriptions.push(
      this.dataService.createDriver(template).subscribe({
        next: (result) => {
          this.handleSaveSuccess(result, template, true, false, false);
        },
        error: (err) => {
          this.logger.error("Failed to create driver", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  onCopyDriver() {
    if (!this.editingDriver || !this.isConfigValid()) return;
    this.saveAsNew();
  }

  deleteDriver() {
    if (!this.editingDriver || this.editingDriver.entity_id === "new") return;
    this.showDeleteConfirm = true;
  }

  onDeleteDriver() {
    this.deleteDriver();
  }

  private saveDriverData(
    isSaveAsNew: boolean = false,
    isAutoSave: boolean = false,
  ): Promise<any> {
    if (!this.editingDriver) return Promise.resolve();

    const driverToSend = { ...this.editingDriver };
    const wasNew = isSaveAsNew || driverToSend.entity_id === "new";

    if (wasNew) {
      driverToSend.entity_id = "new";
    }

    const obs =
      driverToSend.entity_id === "new"
        ? this.dataService.createDriver(driverToSend)
        : this.dataService.updateDriver(driverToSend.entity_id, driverToSend);

    return new Promise((resolve, reject) => {
      obs.subscribe({
        next: (result) => {
          this.handleSaveSuccess(
            result,
            driverToSend,
            wasNew,
            isSaveAsNew,
            isAutoSave,
          );
          resolve(result);
        },
        error: (err) => {
          this.handleSaveError(err, isAutoSave);
          reject(err);
        },
      });
    });
  }

  private handleSaveSuccess(
    result: any,
    driverToSend: any,
    wasNew: boolean,
    isSaveAsNew: boolean,
    isAutoSave: boolean,
  ) {
    this.isSaving = false;
    this.isAutoSaving = false;
    this.navigationService.setLastEditedId("driver", result.entity_id);

    const applied = applySavedDriver({
      result,
      driverToSend,
      wasNew,
      isSaveAsNew,
      isAutoSave,
      transitionToReadOnlyOnSave: this.transitionToReadOnlyOnSave,
      editingDriver: this.editingDriver,
      allDrivers: this.allDrivers,
    });

    this.isEditMode = applied.isEditMode;
    this.transitionToReadOnlyOnSave = applied.transitionToReadOnlyOnSave;
    this.isPreservingEditModeOnNavigation =
      applied.isPreservingEditModeOnNavigation;
    this.editingDriver = applied.editingDriver;
    this.allDrivers = applied.allDrivers;

    const savedDriver = applied.savedDriver;
    if (wasNew || isSaveAsNew) {
      this.defaultDriverName = savedDriver.name;
      this.defaultDriverNickname = savedDriver.nickname || "";
    }
    this.selectedDriver = cloneDriver(savedDriver);
    this.originalDriver = cloneDriver(savedDriver);
    this.selectedDriverId = savedDriver.entity_id;
    this.undoManager.resetTracking(savedDriver);
    this.updateDriverSelectItems();

    this.cdr.detectChanges();
    if (wasNew || isSaveAsNew) this.focusNameInput();
    if (wasNew) {
      navigateNewDriver(
        this.router,
        this.route,
        this.location,
        result.entity_id,
        isAutoSave,
      );
    }
    if (this.navigateBackOnSave) this.onBack();
    if (this.isDirtyState()) this.autoSaveDriver();
    this.refreshDriverList();
  }

  private handleSaveError(err: any, isAutoSave: boolean) {
    this.logger.error("Failed to save driver", err);
    if (!isAutoSave) {
      alert(formatSaveErrorMessage(err, this.translationService));
    }
    this.isSaving = false;
    this.isAutoSaving = false;
    this.transitionToReadOnlyOnSave = false;
    this.cdr.detectChanges();
  }

  refreshDriverList(targetIdToSelect?: string) {
    this.dataSubscription = forkJoin({
      drivers: this.dataService.getDrivers(),
      assets: this.dataService.listAssets(),
      labels: this.dataService.getDriverLabels(),
    }).subscribe({
      next: ({ drivers, assets, labels }) => {
        this.allDrivers = mapRawDrivers(drivers);
        this.allLabels = labels || [];
        this.updateDriverSelectItems();

        const processed = processImportedAssets(assets);
        this.avatarAssets = processed.avatarAssets;
        this.soundAssets = processed.soundAssets;

        if (targetIdToSelect) {
          const found = this.allDrivers.find(
            (d) => d.entity_id === targetIdToSelect,
          );
          if (found) {
            this.isEditMode = false;
            this.selectDriver(found);
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => this.logger.error("Failed to refresh driver list", err),
    });
  }

  showImportModal = false;

  onOpenImportModal() {
    this.showImportModal = true;
  }

  onDriversImported(result: DriverImportResult) {
    const targetId = resolveTargetDriverIdAfterImport(
      result,
      this.selectedDriverId,
    );
    this.refreshDriverList(targetId);
    if (targetId) {
      this.onSelectDriverById(targetId, true);
    }
  }

  showExportModal = false;

  onOpenExportModal() {
    if (
      this.isEditMode ||
      this.isSaving ||
      !this.allDrivers ||
      this.allDrivers.length === 0
    ) {
      return;
    }
    this.showExportModal = true;
  }

  onCancelDelete() {
    this.showDeleteConfirm = false;
  }

  onConfirmDelete() {
    this.showDeleteConfirm = false;
    if (!this.editingDriver || this.editingDriver.entity_id === "new") return;
    this.isSaving = true;
    const idToDelete = this.editingDriver.entity_id;
    this.dataService.deleteDriver(idToDelete).subscribe({
      next: () => {
        this.isSaving = false;
        this.isEditMode = false;
        const { nextDriver, updatedDrivers } = removeDriverFromList(
          this.allDrivers,
          idToDelete,
        );
        this.allDrivers = updatedDrivers;
        this.updateDriverSelectItems();
        if (nextDriver) {
          this.selectDriver(nextDriver);
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { id: nextDriver.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        } else {
          this.startNewDriver();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.logger.error("Failed to delete driver", err);
        this.isSaving = false;
        this.cdr.detectChanges();
      },
    });
  }

  openLabelManager() {
    this.isLabelManagerOpen = true;
  }

  closeLabelManager() {
    this.isLabelManagerOpen = false;
  }

  onLabelsUpdated(labels: DriverLabel[]) {
    this.allLabels = labels;
  }

  onAssignedLabelsChange(assignedIds: string[]) {
    if (this.editingDriver) {
      this.editingDriver.labelIds = assignedIds;
      this.captureState();
    }
  }

  unassignLabel(labelId: string) {
    if (!this.isEditMode || !this.editingDriver) return;
    this.editingDriver.labelIds = (this.editingDriver.labelIds || []).filter(
      (id) => id !== labelId,
    );
    this.captureState();
  }

  getAssignedLabels(): DriverLabel[] {
    if (!this.editingDriver || !this.editingDriver.labelIds) return [];
    const ids = new Set(this.editingDriver.labelIds);
    return this.allLabels.filter((l) => ids.has(l.entity_id));
  }

  readonly getContrastColor = getContrastColor;

  getHelpSteps(): GuideStep[] {
    return buildDriverEditorHelpSteps({
      translationService: this.translationService,
      expandAudioSection: () => this.openSoundCards(),
    });
  }

  openDriverEloExplorer(): void {
    const driverId = this.selectedDriverId;
    this.router.navigate(["/elo-explorer"], {
      queryParams:
        driverId && driverId !== "new"
          ? { driverId, tab: "driver" }
          : { tab: "driver" },
    });
  }
}
