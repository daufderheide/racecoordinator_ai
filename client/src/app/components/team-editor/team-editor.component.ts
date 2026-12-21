import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  moveItemInArray,
} from "@angular/cdk/drag-drop";
import { Location } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { forkJoin, Subscription } from "rxjs";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import { DriverLabelManagerModalComponent } from "@app/components/shared/driver-label-manager-modal/driver-label-manager-modal.component";
import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";
import { EditorDiffBannerComponent } from "@app/components/shared/editor-diff-review/editor-diff-banner.component";
import { EditorDiffFieldControlComponent } from "@app/components/shared/editor-diff-review/editor-diff-field-control.component";
import { EditorEmptyComponent } from "@app/components/shared/editor-empty/editor-empty.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { ImageSelectorComponent } from "@app/components/shared/image-selector/image-selector.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { DriverConverter } from "@app/converters/driver.converter";
import { DataService } from "@app/data.service";
import { AutoSelectDefaultDirective } from "@app/directives/auto-select-default.directive";
import { DriverLabelsOverflowDirective } from "@app/directives/driver-labels-overflow.directive";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import { Driver } from "@app/models/driver";
import { DriverLabel } from "@app/models/driver-label";
import { Team } from "@app/models/team";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";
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
import { getContrastColor } from "@app/utils/color.utils";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";
import {
  firstByName,
  getNextSelectionAfterDelete,
  isEntityNameUnique,
  mapToSelectItems,
  showEmptyEditor,
} from "@app/utils/editor-utils";

import {
  areTeamsEqual,
  cloneTeam,
  filterLabelsByIds,
  generateUniqueTeamName,
  getAssignedTeamDrivers,
  getAvailableTeamDrivers,
  getTeamEditorHelpSteps,
  getTeamUnsavedReasons,
  resolveTeamAvatarUrl,
} from "./team-editor.helper";
import { createTeamAssistantHelper } from "./team-editor-assistant.helper";
import { TeamEditorCards } from "./team-editor-cards.helper";

@Component({
  standalone: true,
  selector: "app-team-editor",
  templateUrl: "./team-editor.component.html",
  styleUrls: ["./team-editor.component.css"],
  imports: [
    EditorEmptyComponent,
    AutoSelectDefaultDirective,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    ImageSelectorComponent,
    FormsModule,
    CdkDropList,
    CdkDrag,
    TranslatePipe,
    ConfirmationModalComponent,
    DriverLabelManagerModalComponent,
    DriverLabelsOverflowDirective,
    EditorDiffBannerComponent,
    EditorDiffFieldControlComponent,
  ],
})
export class TeamEditorComponent implements OnInit, OnDestroy, DirtyComponent {
  // Discard Changes Confirmation Modal
  lifecycle!: EditorLifecycleHelper;
  private readonly assistantService = inject(AssistantService, {
    optional: true,
  });
  readonly diffReview = new DiffReviewController();
  readonly assistantHelper = createTeamAssistantHelper(this);

  // Delete Team Confirmation Modal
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
  private isSwitchingSelection = false;
  @ViewChild(EditorTitleComponent) titleComponent!: EditorTitleComponent;
  private isDestroyed = false;
  private dataSubscription: Subscription | null = null;
  selectedTeam?: Team;
  editingTeam?: Team;
  originalTeam: Team | null = null;
  selectedTeamId?: string;
  teamSelectItems: { id: string; name: string }[] = [];
  isEditMode: boolean = false;
  private isPreservingEditModeOnNavigation: boolean = false;
  isLoading: boolean = true;
  isSaving: boolean = false;
  isDirty: boolean = false;
  isAutoSaving: boolean = false;
  isUploading: boolean = false;
  transitionToReadOnlyOnSave: boolean = false;
  scale: number = 1;
  public navigateBackOnSave = false;
  defaultTeamName: string = "";
  private initialLastEditedId: string | null = null;

  focusNameInput() {
    setTimeout(() => {
      const el = document.getElementById("team-name-input") as HTMLInputElement;
      if (el) {
        el.focus();
        el.select();
      }
    }, 0);
  }

  // Undo Manager
  undoManager!: UndoManager<Team>;

  // Data
  allDrivers: Driver[] = [];
  allTeams: Team[] = []; // For name uniqueness check
  allLabels: DriverLabel[] = [];
  isLabelManagerOpen: boolean = false;

  // Assets
  avatarAssets: any[] = [];

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;
  /** The section menu, which cards are open, and the cards' summaries. */
  readonly cards: TeamEditorCards;
  get nav(): EditorCardNav {
    return this.cards.nav;
  }

  // Connection Monitoring
  isConnectionLost = false;
  private connectionSubscription: Subscription | null = null;
  private subscriptions: Subscription[] = [];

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
    this.cards = new TeamEditorCards(this, this.translationService);
    this.undoManager = new UndoManager<Team>(
      {
        clonner: (t) => this.cloneTeam(t),
        equalizer: (a, b) => this.areTeamsEqual(a, b),
        applier: (t) => {
          const currentId = this.editingTeam?.entity_id;
          this.editingTeam = t;
          if (currentId && this.editingTeam) {
            this.editingTeam.entity_id = currentId;
          }
        },
      },
      () => this.editingTeam,
    );
    this.lifecycle = new EditorLifecycleHelper({
      cdr: this.cdr,
      translationService: this.translationService,
      getUnsavedReasons: () => this.getUnsavedReasons(),
      undoManager: this.undoManager,
      hasChanges: () => this.hasChanges(),
      isSaveValid: () => !this.isNameInvalid,
      isSaving: () => this.isSaving,
      onAutoSave: () => this.updateTeam(false, true),
      logger: this.logger,
    });
  }

  ngOnInit() {
    this.assistantService?.registerContext(this.assistantHelper.context);
    this.initialLastEditedId = this.navigationService.getLastEditedId("team");
    setTimeout(() => this.updateScale());
    this.connectionMonitor.startMonitoring();
    this.monitorConnection();
    this.raceConnectionService.connect();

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
            this.router.url.startsWith("/team-editor") ||
            this.router.url.includes("mock");
          if (!isEditorRoute) {
            return;
          }
          if (this.isSwitchingSelection) {
            this.isSwitchingSelection = false;
            return;
          }
          const nextId = paramMap.get("id");
          if (nextId && nextId !== "new") {
            this.navigationService.setLastEditedId("team", nextId);
          }
          const currentId = this.editingTeam?.entity_id;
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
          } else {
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
            this.autoSaveTeam();
          }
        }),
      );
    }
  }

  ngOnDestroy() {
    this.isDestroyed = true;
    this.assistantService?.unregisterContext("team-editor");
    this.raceConnectionService.disconnect();
    this.connectionMonitor.stopMonitoring();
    if (this.connectionSubscription) {
      this.connectionSubscription.unsubscribe();
    }
    if (this.dataSubscription) {
      this.dataSubscription.unsubscribe();
    }
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.undoManager.destroy();
  }

  @HostListener("window:resize")
  onResize() {
    this.updateScale();
  }

  @HostListener("window:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (!this.isEditMode) return;
    if ((event.metaKey || event.ctrlKey) && event.key === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        this.redo();
      } else {
        this.undo();
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "y") {
      event.preventDefault();
      this.redo();
    }
  }

  private updateScale() {
    const targetWidth = 1600;
    const targetHeight = 900;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    const scaleX = windowWidth / targetWidth;
    const scaleY = windowHeight / targetHeight;
    this.scale = Math.min(scaleX, scaleY);
  }

  loadData() {
    this.isNavigationApproved = false;
    this.isLoading = true;
    this.dataSubscription = forkJoin({
      drivers: this.dataService.getDrivers(),
      teams: this.dataService.getTeams(),
      assets: this.dataService.listAssets(),
      labels: this.dataService.getDriverLabels(),
    }).subscribe({
      next: (result) => {
        try {
          this.allLabels = (result.labels as any[]) || [];
          this.allDrivers = (result.drivers as any[]).map((d: any) => {
            const driver = DriverConverter.fromJSON(d);
            DriverConverter.register(driver);
            return driver;
          });
          this.allTeams = result.teams.map(
            (t: any) =>
              new Team(
                t.entity_id || t.entityId || "",
                t.name || "",
                t.avatarUrl || undefined,
                t.driverIds || [],
                t.labelIds || [],
              ),
          );
          this.loadDataInternal(result.assets);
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

  private cloneTeam(team: Team): Team {
    return cloneTeam(team);
  }

  private areTeamsEqual(a: Team, b: Team): boolean {
    return areTeamsEqual(a, b);
  }

  get isNameInvalid(): boolean {
    if (this.isLoading || !this.editingTeam) return false;
    return !isEntityNameUnique(
      this.editingTeam.name,
      this.editingTeam.entity_id,
      this.allTeams,
      true,
    );
  }

  isNameUnique(excludeSelf: boolean = true): boolean {
    if (!this.editingTeam) return true;
    return isEntityNameUnique(
      this.editingTeam.name,
      this.editingTeam.entity_id,
      this.allTeams,
      excludeSelf,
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

  private loadDataInternal(assets: any[]) {
    const allAssets = assets || [];
    this.avatarAssets = allAssets.filter((a) => a && a.type === "image");
    this.updateTeamSelectItems();

    const idParam = this.route.snapshot.queryParamMap.get("id");

    if (idParam === "new") {
      this.startNewTeam();
    } else if (idParam) {
      const found = this.allTeams.find((t) => t.entity_id === idParam);
      if (found) {
        this.selectTeam(found);
        this.isEditMode = false;
        this.navigationService.setLastEditedId("team", found.entity_id);
      } else {
        const lastEdited =
          this.initialLastEditedId && this.initialLastEditedId !== idParam
            ? this.initialLastEditedId
            : this.navigationService.getLastEditedId("team") !== idParam
              ? this.navigationService.getLastEditedId("team")
              : null;
        const foundLast = lastEdited
          ? this.allTeams.find((t) => t.entity_id === lastEdited)
          : undefined;
        if (foundLast) {
          this.selectTeam(foundLast);
          this.isEditMode = false;
          this.navigationService.setLastEditedId("team", foundLast.entity_id);
        } else if (this.allTeams.length > 0) {
          this.selectTeam(firstByName(this.allTeams)!);
          this.isEditMode = false;
          this.navigationService.setLastEditedId(
            "team",
            firstByName(this.allTeams)!.entity_id,
          );
        } else {
          this.showEmpty();
        }
      }
    } else {
      const lastEdited = this.navigationService.getLastEditedId("team");
      const found = lastEdited
        ? this.allTeams.find((t) => t.entity_id === lastEdited)
        : undefined;
      if (found) {
        this.selectTeam(found);
        this.isEditMode = false;
      } else if (this.allTeams.length > 0) {
        this.selectTeam(firstByName(this.allTeams)!);
        this.isEditMode = false;
        this.navigationService.setLastEditedId(
          "team",
          firstByName(this.allTeams)!.entity_id,
        );
      } else {
        this.showEmpty();
      }
    }

    const isNew = this.route.snapshot.queryParamMap.get("isNew") === "true";
    const isEdit = this.route.snapshot.queryParamMap.get("edit") === "true";
    if (
      this.isPreservingEditModeOnNavigation ||
      ((isNew || isEdit) && this.editingTeam)
    ) {
      this.isPreservingEditModeOnNavigation = false;
      this.isEditMode = true;
      if (isNew) {
        this.defaultTeamName = this.editingTeam?.name || "";
      } else {
        this.defaultTeamName = "";
      }
      this.focusNameInput();
    }
  }

  selectTeam(team: Team) {
    this.selectedTeam = team;
    this.editingTeam = this.cloneTeam(team);
    this.originalTeam = this.cloneTeam(team);
    this.selectedTeamId = team.entity_id;
    this.undoManager.initialize(this.editingTeam);
  }

  updateTeamSelectItems() {
    this.teamSelectItems = mapToSelectItems(this.allTeams);
  }

  onSelectTeamById(id: string) {
    if (this.isEditMode) return;
    if (this.selectedTeamId === id) return;
    const found = this.allTeams.find((t) => t.entity_id === id);
    if (found) {
      this.isSwitchingSelection = true;
      this.selectTeam(found);
      this.navigationService.setLastEditedId("team", found.entity_id);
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
        alert(this.translationService.translate("TEM_ERROR_NAME_EXISTS"));
        return;
      }
      this.updateTeam(false, false);
    } else {
      this.isEditMode = false;
    }
  }

  onAddNewTeam() {
    if (this.isEditMode && this.isDirtyState()) {
      this.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          this.startNewTeam();
        }
      });
    } else {
      this.startNewTeam();
    }
  }

  get isEmpty(): boolean {
    return !this.isLoading && !this.isSaving && this.allTeams.length === 0;
  }

  readonly showEmpty = () =>
    showEmptyEditor(this, "selectedTeam", "selectedTeamId");

  startNewTeam() {
    this.isSaving = true;
    const defaultName =
      this.translationService.translate("TMM_DEFAULT_TEAM_NAME") || "New Team";
    const uniqueName = this.generateUniqueName(defaultName, false);
    const newTeam = new Team("new", uniqueName, undefined, [], []);

    this.subscriptions.push(
      this.dataService.createTeam(newTeam).subscribe({
        next: (result) => {
          this.isSaving = false;
          this.isEditMode = true;
          this.isPreservingEditModeOnNavigation = true;
          this.navigationService.setLastEditedId("team", result.entity_id);

          const savedTeam = new Team(
            result.entity_id,
            uniqueName,
            undefined,
            [],
            [],
          );

          this.editingTeam = this.cloneTeam(savedTeam);
          this.selectedTeam = this.cloneTeam(savedTeam);
          this.originalTeam = this.cloneTeam(savedTeam);
          this.selectedTeamId = savedTeam.entity_id;
          this.undoManager.resetTracking(savedTeam);
          this.defaultTeamName = savedTeam.name;

          const idx = this.allTeams.findIndex(
            (t) => t.entity_id === result.entity_id,
          );
          if (idx >= 0) {
            this.allTeams[idx] = this.cloneTeam(this.editingTeam);
          } else {
            this.allTeams.push(this.cloneTeam(this.editingTeam));
          }
          this.updateTeamSelectItems();

          this.cdr.detectChanges();
          this.focusNameInput();

          this.router.navigate([], {
            queryParams: { id: result.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        },
        error: (err) => {
          this.logger.error("Failed to create team", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  onCopyTeam() {
    if (!this.editingTeam || !this.isConfigValid()) return;
    this.saveAsNew();
  }

  onDeleteTeam() {
    this.deleteTeam();
  }

  deleteTeam() {
    if (!this.editingTeam || this.editingTeam.entity_id === "new") return;
    this.showDeleteConfirm = true;
  }

  onCancelDelete() {
    this.showDeleteConfirm = false;
  }

  onConfirmDelete() {
    this.showDeleteConfirm = false;
    if (!this.editingTeam || this.editingTeam.entity_id === "new") return;
    this.isSaving = true;
    const idToDelete = this.editingTeam.entity_id;
    this.dataService.deleteTeam(idToDelete).subscribe({
      next: () => {
        this.isSaving = false;
        this.isEditMode = false;
        const nextTeam = getNextSelectionAfterDelete(this.allTeams, idToDelete);
        this.allTeams = this.allTeams.filter((t) => t.entity_id !== idToDelete);
        this.updateTeamSelectItems();
        if (nextTeam) {
          this.selectTeam(nextTeam);
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { id: nextTeam.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        } else {
          this.showEmpty();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.logger.error("Failed to delete team", err);
        this.isSaving = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Undo/Redo Proxies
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
    this.isDirty = true;
    this.undoManager.onInputChange();
    this.cdr.detectChanges();
  }
  onInputBlur() {
    this.undoManager.onInputBlur();
    this.cdr.detectChanges();
  }
  captureState() {
    this.undoManager.captureState();
    this.cdr.detectChanges();
  }

  private autoSaveTeam(): Promise<any> {
    this.logger.debug("autoSaveTeam triggered");
    if (!this.editingTeam) {
      this.logger.debug("autoSaveTeam: no editingTeam");
      return Promise.resolve();
    }
    if (this.isNameInvalid) {
      this.logger.debug("autoSaveTeam: name invalid");
      return Promise.resolve();
    }
    this.logger.debug("autoSaveTeam Triggering updateTeam");
    return this.lifecycle.scheduleAutoSave(() => this.updateTeam(false, true));
  }

  onBackClicked() {
    if (this.isConfigValid()) {
      if (this.isDirtyState()) {
        this.navigateBackOnSave = true;
        this.updateTeam();
      } else {
        this.onBack();
      }
    } else {
      this.onBack();
    }
  }

  isConfigValid(): boolean {
    return !this.isNameInvalid;
  }

  isDirtyState(): boolean {
    if (!this.undoManager) return false;
    const umChanges = this.undoManager.hasChanges();
    if (!this.editingTeam || !this.originalTeam) return umChanges;
    const manualChanges = !this.areTeamsEqual(
      this.editingTeam,
      this.originalTeam,
    );
    return this.isDirty || umChanges || manualChanges;
  }

  onBack() {
    this.isNavigationApproved = true;
    const returnUrl = this.route.snapshot.queryParamMap.get("returnUrl");
    const from = this.route.snapshot.queryParamMap.get("from");
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl);
    } else if (from === "modify-heats") {
      this.router.navigate(["/default-raceday"], {
        queryParams: { modifyHeats: "true" },
      });
    } else {
      this.router.navigate(["/raceday-setup"]);
    }
  }

  hasChanges = (): boolean => this.isDirtyState();

  getUnsavedReasons(): string[] {
    return getTeamUnsavedReasons(
      this.editingTeam,
      this.allTeams,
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
      if (this.originalTeam) {
        this.editingTeam = this.cloneTeam(this.originalTeam);
        this.undoManager.resetTracking(this.editingTeam);
      } else if (this.allTeams.length > 0) {
        this.selectTeam(firstByName(this.allTeams)!);
      }
      this.isEditMode = false;
    });
  }

  onCancelDiscard() {
    this.lifecycle.onCancelDiscard();
  }

  updateTeam(
    isSaveAsNew: boolean = false,
    isAutoSave: boolean = false,
  ): Promise<any> {
    if (!this.editingTeam || this.isSaving) return Promise.resolve();
    if (!isSaveAsNew && !this.isDirtyState()) return Promise.resolve();

    if (!isAutoSave) {
      this.isSaving = true;
      this.isAutoSaving = false;
    } else {
      this.isSaving = true;
      this.isAutoSaving = true;
    }
    return this.saveTeamData(isSaveAsNew, isAutoSave);
  }

  private saveTeamData(
    isSaveAsNew: boolean = false,
    isAutoSave: boolean = false,
  ): Promise<any> {
    if (!this.editingTeam) return Promise.resolve();

    const teamToSend = this.cloneTeam(this.editingTeam);
    const wasNew = isSaveAsNew || teamToSend.entity_id === "new";

    if (wasNew) {
      teamToSend.entity_id = "new";
    }

    const obs =
      teamToSend.entity_id === "new"
        ? this.dataService.createTeam(teamToSend)
        : this.dataService.updateTeam(teamToSend.entity_id, teamToSend);

    return new Promise((resolve, reject) => {
      obs.subscribe({
        next: (result) => {
          this.handleSaveSuccess(result, teamToSend, wasNew, isAutoSave);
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
    teamToSend: Team,
    wasNew: boolean,
    isAutoSave: boolean,
  ) {
    this.isSaving = false;
    this.isAutoSaving = false;
    this.navigationService.setLastEditedId("team", result.entity_id);

    const savedTeam = new Team(
      result.entity_id || teamToSend.entity_id,
      teamToSend.name,
      teamToSend.avatarUrl,
      [...teamToSend.driverIds],
      [...(teamToSend.labelIds || [])],
    );

    if (wasNew) {
      this.isEditMode = true;
      this.isPreservingEditModeOnNavigation = true;
      this.defaultTeamName = savedTeam.name;
    } else if (!isAutoSave || this.transitionToReadOnlyOnSave) {
      this.isEditMode = false;
      this.transitionToReadOnlyOnSave = false;
    }

    if (this.editingTeam) {
      this.editingTeam.entity_id = savedTeam.entity_id;
      this.isDirty = false;
      this.selectedTeam = this.cloneTeam(savedTeam);
      this.originalTeam = this.cloneTeam(savedTeam);
      this.selectedTeamId = savedTeam.entity_id;
      this.undoManager.resetTracking(savedTeam);
    }

    const idx = this.allTeams.findIndex(
      (t) => t.entity_id === result.entity_id,
    );
    if (idx >= 0) {
      this.allTeams[idx] = this.cloneTeam(this.editingTeam!);
    } else if (this.editingTeam) {
      this.allTeams.push(this.cloneTeam(this.editingTeam));
    }
    this.updateTeamSelectItems();

    this.cdr.detectChanges();
    if (wasNew) {
      this.focusNameInput();
    }

    if (wasNew) {
      this.handleNewTeamNavigation(
        result.entity_id || result.entityId,
        isAutoSave,
      );
    }

    if (this.navigateBackOnSave) {
      this.navigateBackOnSave = false;
      this.onBack();
    }

    if (this.isDirtyState()) {
      this.autoSaveTeam();
    }

    this.refreshTeamList();
  }

  private handleNewTeamNavigation(newId: string, isAutoSave: boolean) {
    if (isAutoSave) {
      const url = this.router.serializeUrl(
        this.router.createUrlTree(["/team-editor"], {
          queryParams: {
            id: newId,
            from: this.route.snapshot.queryParamMap.get("from"),
            returnUrl: this.route.snapshot.queryParamMap.get("returnUrl"),
          },
        }),
      );
      this.location.replaceState(url);
    } else {
      this.router.navigate(["/team-editor"], {
        queryParams: {
          id: newId,
          from: this.route.snapshot.queryParamMap.get("from"),
          returnUrl: this.route.snapshot.queryParamMap.get("returnUrl"),
        },
        replaceUrl: true,
      });
    }
  }

  private handleSaveError(err: any, isAutoSave: boolean) {
    this.logger.error("Failed to save team", err);
    if (!isAutoSave) {
      const msg =
        err.status === 409
          ? err.error ||
            this.translationService.translate("TEM_ERROR_NAME_EXISTS")
          : this.translationService.translate("TEM_ERROR_SAVE_FAILED") +
            (err.error || err.message);
      alert(msg);
    }
    this.isSaving = false;
    this.isAutoSaving = false;
    this.transitionToReadOnlyOnSave = false;
    this.cdr.detectChanges();
  }

  private refreshTeamList() {
    this.dataService.getTeams().subscribe({
      next: (teams) => {
        this.allTeams = teams.map(
          (t: any) =>
            new Team(
              t.entity_id || t.entityId || "",
              t.name || "",
              t.avatarUrl || undefined,
              t.driverIds || [],
              t.labelIds || [],
            ),
        );
        this.updateTeamSelectItems();
        this.cdr.detectChanges();
      },
      error: (err) => this.logger.error("Failed to refresh team list", err),
    });
  }

  // Driver Membership Logic
  get assignedDrivers(): Driver[] {
    return getAssignedTeamDrivers(this.editingTeam, this.allDrivers);
  }

  get availableDrivers(): Driver[] {
    return getAvailableTeamDrivers(this.editingTeam, this.allDrivers);
  }

  isDriverInTeam(driver: Driver): boolean {
    return !!this.editingTeam?.driverIds.includes(driver.entity_id);
  }

  addDriver(driver: Driver) {
    if (!this.editingTeam || this.isDriverInTeam(driver)) return;
    this.editingTeam.driverIds.push(driver.entity_id);
    this.captureState();
  }

  removeDriver(driver: Driver) {
    if (!this.editingTeam) return;
    this.editingTeam.driverIds = this.editingTeam.driverIds.filter(
      (id) => id !== driver.entity_id,
    );
    this.captureState();
  }

  onDriverDrop(event: CdkDragDrop<Driver[]>) {
    if (!this.editingTeam) return;
    moveItemInArray(
      this.editingTeam.driverIds,
      event.previousIndex,
      event.currentIndex,
    );
    this.captureState();
  }

  saveAsNew() {
    if (!this.editingTeam || this.isSaving) return;
    this.isSaving = true;
    this.editingTeam.name = this.generateUniqueName(
      this.editingTeam.name,
      true,
    );
    this.isEditMode = true;
    this.isPreservingEditModeOnNavigation = true;
    this.defaultTeamName = this.editingTeam.name;
    this.focusNameInput();
    this.isSaving = false;
    this.updateTeam(true);
  }

  generateUniqueName = (b: string, force = false): string =>
    generateUniqueTeamName(b, this.allTeams, force);

  getAvatarUrl = (u?: string): string =>
    resolveTeamAvatarUrl(u, this.dataService);

  openLabelManager = (): void => {
    this.isLabelManagerOpen = true;
  };
  closeLabelManager = (): void => {
    this.isLabelManagerOpen = false;
  };
  onLabelsUpdated = (labels: DriverLabel[]): void => {
    this.allLabels = labels || [];
  };

  onAssignedLabelsChange(assignedIds: string[]) {
    if (!this.editingTeam) return;
    this.editingTeam.labelIds = assignedIds;
    this.captureState();
  }

  unassignLabel(labelId: string) {
    if (!this.isEditMode || !this.editingTeam) return;
    this.editingTeam.labelIds = (this.editingTeam.labelIds || []).filter(
      (id) => id !== labelId,
    );
    this.captureState();
  }

  getAssignedLabels = (): DriverLabel[] =>
    filterLabelsByIds(this.editingTeam?.labelIds, this.allLabels);

  readonly getContrastColor = getContrastColor;

  getDriverLabels = (driver: Driver): DriverLabel[] =>
    filterLabelsByIds(driver?.labelIds, this.allLabels);

  getHelpSteps = (): GuideStep[] =>
    getTeamEditorHelpSteps(this.translationService, this.nav);

  startHelp = (): void => this.helpService.startGuide(this.getHelpSteps());
}
