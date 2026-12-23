import { DecimalPipe } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { forkJoin, of, Subscription } from "rxjs";
import { catchError } from "rxjs/operators";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";
import { EditorDiffBannerComponent } from "@app/components/shared/editor-diff-review/editor-diff-banner.component";
import { EditorDiffFieldControlComponent } from "@app/components/shared/editor-diff-review/editor-diff-field-control.component";
import { EditorEmptyComponent } from "@app/components/shared/editor-empty/editor-empty.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorSectionClickDirective } from "@app/components/shared/editor-section-nav/editor-section-click.directive";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { PreviewBadgeComponent } from "@app/components/shared/preview-badge/preview-badge.component";
import { RacePackageModalComponent } from "@app/components/shared/race-package-modal/race-package-modal.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { DataService } from "@app/data.service";
import { AutoSelectDefaultDirective } from "@app/directives/auto-select-default.directive";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import {
  RacePackagePreview,
  RacePackageResult,
} from "@app/models/race-package.model";
import {
  Season,
  SeasonRaceRecord,
  SeasonStandingItem,
} from "@app/models/season";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";
import {
  EloRankingsService,
  SeasonDriverRating,
} from "@app/services/elo-rankings.service";
import { GuideStep } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";
import {
  firstByName,
  getNextSelectionAfterDelete,
  isEntityNameUnique,
  mapToSelectItems,
  showEmptyEditor,
} from "@app/utils/editor-utils";

import {
  areSeasonsEqual,
  buildSeasonPackageAckDetails,
  calculateSeasonStandings,
  cloneSeason,
  collectAvailableFinishedRaces,
  extractDemoHistorySet,
  fillSeasonEloMap,
  getDroppedPoints,
  tagSeasonRaces,
} from "./season-editor.utils";
import { createSeasonAssistantHelper } from "./season-editor-assistant.helper";
import {
  createSeasonCardNav,
  isRaceRowOpen,
  raceExpanderKey,
  seasonRacesSummary,
  seasonSettingsSummary,
  seasonStandingsSummary,
  toggleRaceRow,
} from "./season-editor-cards.helper";
import { SeasonEditorHelpHelper } from "./season-editor-help.helper";

@Component({
  standalone: true,
  selector: "app-season-editor",
  templateUrl: "./season-editor.component.html",
  styleUrls: ["./season-editor.component.css"],
  imports: [
    EditorEmptyComponent,
    AutoSelectDefaultDirective,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    EditorSectionClickDirective,
    TranslatePipe,
    LocalDatePipe,
    FormsModule,
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    DecimalPipe,
    RacePackageModalComponent,
    PreviewBadgeComponent,
    EditorDiffBannerComponent,
    EditorDiffFieldControlComponent,
  ],
})
export class SeasonEditorComponent
  implements OnInit, OnDestroy, DirtyComponent
{
  lifecycle!: EditorLifecycleHelper;
  // Delete Season Confirmation Modal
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

  isEditMode = false;
  private isPreservingEditModeOnNavigation = false;
  private transitionToReadOnlyOnSave = false;
  private isSwitchingSelection = false;
  seasonSelectItems: { id: string; name: string }[] = [];
  selectedSeasonId = "";
  originalSeason?: Season;

  editingSeason: Season = {
    name: "",
    drops: 0,
    races: [],
  };

  existingSeasons: Season[] = [];
  standings: SeasonStandingItem[] = [];
  seasonEloMap = new Map<string, SeasonDriverRating>();
  expandedRaceIds: Set<string> = new Set<string>();

  showAddRaceModal = false;
  availableFinishedRaces: SeasonRaceRecord[] = [];
  selectedRaceToAddId = "";
  showSeasonPackageModal = false;
  seasonPackagePreview: RacePackagePreview | null = null;
  isImportingSeasonPackage = false;
  showPackageAckModal = false;
  packageAckTitle = "";
  packageAckMessage = "";
  packageAckParams: any = {};

  isLoading = true;
  isSaving = false;
  scale = 1;
  defaultSeasonName = "";

  focusNameInput() {
    setTimeout(() => {
      const el = document.getElementById("season-name") as HTMLInputElement;
      if (el) {
        el.focus();
        el.select();
      }
    }, 0);
  }

  undoManager: UndoManager<Season>;
  private subscriptions: Subscription[] = [];
  private eloRequestSeq = 0;
  private lastEloRacesSignature = "";

  private dataService = inject(DataService);
  private eloRankingsService = inject(EloRankingsService, { optional: true });
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private logger = inject(LoggerService);
  private navigationService = inject(NavigationService);
  private settingsService = inject(SettingsService);
  private translationService = inject(TranslationService);
  private assistantService = inject(AssistantService, { optional: true });
  readonly diffReview = new DiffReviewController();
  readonly assistantHelper = createSeasonAssistantHelper(this);

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;
  /** The section menu and which cards are open. */
  readonly nav = createSeasonCardNav(this.translationService);

  get settingsSummary(): string {
    return seasonSettingsSummary(this.translationService, this.editingSeason);
  }

  get standingsSummary(): string {
    return seasonStandingsSummary(this.translationService, this.standings);
  }

  get racesSummary(): string {
    return seasonRacesSummary(this.translationService, this.editingSeason);
  }

  constructor() {
    this.undoManager = new UndoManager<Season>(
      {
        clonner: (s) => cloneSeason(s),
        equalizer: (a, b) => areSeasonsEqual(a, b),
        applier: (s) => {
          const currentId = this.editingSeason?.entity_id;
          this.editingSeason = s;
          if (currentId && this.editingSeason) {
            this.editingSeason.entity_id = currentId;
          }
          this.calculateStandings();
        },
      },
      () => this.editingSeason,
    );

    this.subscriptions.push(
      this.undoManager.stateCommitted$.subscribe((event) => {
        if (
          event.type === "push" ||
          event.type === "undo" ||
          event.type === "redo"
        ) {
          this.autoSaveSeason();
        }
        this.cdr.markForCheck();
      }),
    );

    this.lifecycle = new EditorLifecycleHelper({
      cdr: this.cdr,
      translationService: this.translationService,
      getUnsavedReasons: () => this.getUnsavedReasons(),
      undoManager: this.undoManager,
      hasChanges: () => this.hasChanges(),
      isSaveValid: () => this.isFormValid,
      isSaving: () => this.isSaving,
      onAutoSave: () => this.autoSaveSeason(),
      logger: this.logger,
    });
  }

  get isDirty(): boolean {
    return this.undoManager ? this.undoManager.hasChanges() : false;
  }

  isDirtyState(): boolean {
    return this.isDirty;
  }

  hasChanges(): boolean {
    return this.isDirty;
  }

  getUnsavedReasons(): string[] {
    const reasons: string[] = [];
    if (!this.editingSeason) return reasons;

    const nameTrimmed = this.editingSeason.name?.trim() || "";
    if (!nameTrimmed) {
      reasons.push("DISCARD_REASON_SEASON_NAME_EMPTY");
    } else if (this.isNameDuplicate) {
      reasons.push("DISCARD_REASON_SEASON_NAME_DUPLICATE");
    }

    if (
      this.editingSeason.drops === undefined ||
      this.editingSeason.drops < 0
    ) {
      reasons.push("DISCARD_REASON_SEASON_DROPS_INVALID");
    }

    if (this.isSaving) {
      reasons.push("DISCARD_REASON_SAVING");
    } else if (reasons.length === 0 && this.isDirty) {
      reasons.push("DISCARD_REASON_EXIT_TOO_QUICKLY");
    }

    return reasons;
  }

  get discardMessage(): string {
    return this.lifecycle.discardMessage;
  }

  confirmDiscard(): Promise<boolean> {
    return this.lifecycle.confirmDiscard();
  }

  onConfirmDiscard(): void {
    this.lifecycle.onConfirmDiscard();
  }

  onCancelDiscard(): void {
    this.lifecycle.onCancelDiscard();
  }

  ngOnInit(): void {
    this.assistantService?.registerContext(this.assistantHelper.context);
    this.updateScale();

    if (this.route.queryParamMap) {
      this.subscriptions.push(
        this.route.queryParamMap.subscribe((paramMap) => {
          if (this.isReverting) {
            this.isReverting = false;
            return;
          }
          if (this.isSwitchingSelection) {
            this.isSwitchingSelection = false;
            return;
          }
          const isEditorRoute =
            !this.router.url ||
            this.router.url === "/" ||
            this.router.url.startsWith("/season-editor") ||
            this.router.url.includes("mock");
          if (!isEditorRoute) {
            return;
          }
          const nextId = paramMap.get("id");
          if (nextId && nextId !== "new") {
            this.navigationService.setLastEditedId("season", nextId);
          }
          const currentId = this.editingSeason?.entity_id;
          if (
            currentId &&
            nextId !== currentId &&
            this.hasChanges() &&
            !this.isNavigationApproved
          ) {
            this.confirmDiscard().then((confirmed) => {
              if (confirmed) {
                this.loadData(nextId);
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
            this.loadData(nextId);
          }
        }),
      );
    } else {
      const seasonId = this.route.snapshot.queryParams["id"];
      this.loadData(seasonId);
    }
  }

  updateSeasonSelectItems(): void {
    this.seasonSelectItems = mapToSelectItems(this.existingSeasons);
  }

  selectSeason(season: Season): void {
    this.editingSeason = cloneSeason(season);
    this.originalSeason = cloneSeason(season);
    this.selectedSeasonId = season.entity_id || "";
    if (season.entity_id) {
      this.navigationService.setLastEditedId("season", season.entity_id);
    }
    this.lastEloRacesSignature = "";
    this.seasonEloMap.clear();
    this.calculateStandings();
    this.undoManager.initialize(this.editingSeason);
  }

  onSelectSeasonById(id: string): void {
    if (this.isEditMode) return;
    if (this.selectedSeasonId === id) return;
    const found = this.existingSeasons.find((s) => s.entity_id === id);
    if (found) {
      this.isSwitchingSelection = true;
      this.selectSeason(found);
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { id: found.entity_id },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    }
  }

  loadData(seasonIdParam?: string | null): void {
    this.isLoading = true;
    this.isNavigationApproved = false;
    const seasonId =
      seasonIdParam !== undefined
        ? seasonIdParam
        : (this.route.snapshot?.queryParamMap?.get("id") ??
          this.route.snapshot?.queryParams?.["id"]);

    forkJoin([
      this.dataService.getSeasons().pipe(catchError(() => of([]))),
      this.dataService
        .getAllFinishedRaceHistory()
        .pipe(catchError(() => of([]))),
    ]).subscribe({
      next: ([seasons, history]) => {
        this.existingSeasons = seasons || [];
        const demoHistorySet = extractDemoHistorySet(history);
        this.existingSeasons.forEach((s) => tagSeasonRaces(s, demoHistorySet));
        this.updateSeasonSelectItems();

        if (seasonId === "new") {
          this.startNewSeason();
        } else {
          // The asked-for one, else the last edited, else the first.
          const wanted =
            seasonId || this.navigationService.getLastEditedId("season");
          const found =
            this.existingSeasons.find((s) => s.entity_id === wanted) ??
            firstByName(this.existingSeasons);
          if (found) {
            this.selectSeason(found);
            this.isEditMode = false;
          } else {
            this.showEmpty();
          }
        }

        const isNew =
          this.route.snapshot?.queryParamMap?.get("isNew") === "true" ||
          this.route.snapshot?.queryParams?.["isNew"] === "true";
        if (
          this.isPreservingEditModeOnNavigation ||
          (isNew && this.editingSeason)
        ) {
          this.isPreservingEditModeOnNavigation = false;
          this.isEditMode = true;
          this.defaultSeasonName = this.editingSeason.name;
          this.focusNameInput();
        }

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.logger.error("Failed to load seasons in editor", err);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  get hasDemoRaces(): boolean {
    if (!this.editingSeason || !this.editingSeason.races) return false;
    return this.editingSeason.races.some((r) => Boolean(r.is_demo));
  }

  get selectedRaceToAddIsDemo(): boolean {
    if (!this.selectedRaceToAddId) return false;
    const found = this.availableFinishedRaces.find(
      (r) =>
        `${r.race_id}_${r.timestamp}` === this.selectedRaceToAddId ||
        r.race_id === this.selectedRaceToAddId,
    );
    return Boolean(found?.is_demo);
  }

  calculateStandings(): void {
    this.standings = calculateSeasonStandings(this.editingSeason);
    this.loadSeasonElo();
  }

  private loadSeasonElo(): void {
    const races = this.editingSeason?.races;
    if (!races || races.length === 0) {
      this.eloRequestSeq++;
      this.lastEloRacesSignature = "";
      this.seasonEloMap.clear();
      return;
    }

    const signature = JSON.stringify(races);
    if (signature === this.lastEloRacesSignature) {
      return;
    }
    this.lastEloRacesSignature = signature;

    if (!this.eloRankingsService) {
      return;
    }

    const seq = ++this.eloRequestSeq;
    const sub = this.eloRankingsService
      .getSeasonRatings(this.editingSeason)
      .subscribe((ratings) => {
        if (seq !== this.eloRequestSeq) {
          return;
        }
        fillSeasonEloMap(this.seasonEloMap, ratings);
        this.cdr.markForCheck();
      });
    this.subscriptions.push(sub);
  }

  getSeasonElo(driverId: string): SeasonDriverRating | undefined {
    return this.seasonEloMap.get(driverId);
  }

  getDroppedPoints(item: SeasonStandingItem): number {
    return getDroppedPoints(item);
  }

  getRaceExpanderKey(race: SeasonRaceRecord, idx: number): string {
    return raceExpanderKey(race, idx);
  }

  toggleRaceExpanded(raceOrId: SeasonRaceRecord | string, idx?: number): void {
    toggleRaceRow(this.expandedRaceIds, raceOrId, idx);
    this.cdr.detectChanges();
  }

  isRaceExpanded(raceOrId: SeasonRaceRecord | string, idx?: number): boolean {
    return isRaceRowOpen(this.expandedRaceIds, raceOrId, idx);
  }

  removeRaceFromSeason(index: number, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!this.editingSeason.races) return;
    this.editingSeason.races.splice(index, 1);
    this.calculateStandings();
    this.captureState();
  }

  openAddRaceModal(): void {
    this.selectedRaceToAddId = "";
    const existingRaces = this.editingSeason?.races || [];

    this.subscriptions.push(
      this.dataService.getAllFinishedRaceHistory().subscribe({
        next: (history) => {
          this.availableFinishedRaces = collectAvailableFinishedRaces(
            existingRaces,
            this.existingSeasons,
            history,
          );
          this.showAddRaceModal = true;
          this.cdr.detectChanges();
        },
        error: () => {
          this.availableFinishedRaces = collectAvailableFinishedRaces(
            existingRaces,
            this.existingSeasons,
            [],
          );
          this.showAddRaceModal = true;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  closeAddRaceModal(): void {
    this.showAddRaceModal = false;
    this.selectedRaceToAddId = "";
  }

  addRaceToSeason(targetRace?: SeasonRaceRecord): void {
    const target =
      targetRace ||
      this.availableFinishedRaces.find(
        (r) =>
          `${r.race_id}_${r.timestamp}` === this.selectedRaceToAddId ||
          r.race_id === this.selectedRaceToAddId,
      );
    if (target) {
      if (!this.editingSeason.races) {
        this.editingSeason.races = [];
      }
      const newRec = JSON.parse(JSON.stringify(target));
      if (newRec.is_demo === undefined || newRec.is_demo === null) {
        newRec.is_demo = target.is_demo !== undefined ? target.is_demo : true;
      }
      this.editingSeason.races.push(newRec);
      this.calculateStandings();
      this.captureState();
    }
    this.closeAddRaceModal();
  }

  onSeasonPackageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.isImportingSeasonPackage = true;
    this.cdr.detectChanges();

    this.dataService.previewRacePackage(file).subscribe({
      next: (preview) => {
        this.isImportingSeasonPackage = false;
        this.seasonPackagePreview = preview;
        this.showSeasonPackageModal = true;
        input.value = "";
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isImportingSeasonPackage = false;
        input.value = "";
        this.logger.error("Failed to preview race package:", err);
        this.cdr.detectChanges();
      },
    });
  }

  closeSeasonPackageModal(): void {
    this.showSeasonPackageModal = false;
    this.seasonPackagePreview = null;
    this.cdr.detectChanges();
  }

  onSeasonPackageCommitted(result: RacePackageResult): void {
    this.closeSeasonPackageModal();
    this.closeAddRaceModal();
    if (this.isEditMode) {
      this.isPreservingEditModeOnNavigation = true;
    }
    if (this.editingSeason?.entity_id) {
      this.loadData(this.editingSeason.entity_id);
    }

    const ack = buildSeasonPackageAckDetails(result, (key) =>
      this.translationService.translate(key),
    );
    if (ack) {
      this.packageAckTitle = ack.title;
      this.packageAckMessage = ack.message;
      this.packageAckParams = ack.params;
      this.showPackageAckModal = true;
      this.cdr.detectChanges();
    }
  }

  closePackageAckModal(): void {
    this.showPackageAckModal = false;
    this.cdr.detectChanges();
  }

  generateUniqueName(baseName: string, forceSuffix: boolean = false): string {
    const pattern = /(_\d+)$/;
    const base = (baseName || "").replace(pattern, "").trim();

    let counter = forceSuffix ? 1 : 0;
    while (true) {
      const candidate = counter === 0 ? base : `${base}_${counter}`;
      const exists = this.existingSeasons.some(
        (s) =>
          (s.name || "").trim().toLowerCase() ===
          candidate.trim().toLowerCase(),
      );
      if (!exists && candidate.trim() !== "") {
        return candidate;
      }
      counter++;
    }
  }

  ngOnDestroy(): void {
    this.assistantService?.unregisterContext("season-editor");
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  @HostListener("window:resize")
  onResize(): void {
    this.updateScale();
  }

  @HostListener("window:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (!this.isEditMode) return;
    if ((event.metaKey || event.ctrlKey) && event.key === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        this.onRedo();
      } else {
        this.onUndo();
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "y") {
      event.preventDefault();
      this.onRedo();
    }
  }

  private updateScale(): void {
    const targetWidth = 1600;
    const targetHeight = 900;
    const scaleX = window.innerWidth / targetWidth;
    const scaleY = window.innerHeight / targetHeight;
    this.scale = Math.min(scaleX, scaleY);
  }

  onInputFocus(): void {
    this.undoManager.onInputFocus();
  }

  onInputBlur(): void {
    this.undoManager.onInputBlur();
    this.cdr.markForCheck();
  }

  onInputChange(): void {
    this.calculateStandings();
    this.undoManager.onInputChange();
  }

  captureState(): void {
    this.undoManager.captureState();
    this.cdr.markForCheck();
  }

  get isNameDuplicate(): boolean {
    if (!this.editingSeason?.name?.trim()) return false;
    return !isEntityNameUnique(
      this.editingSeason.name,
      this.editingSeason.entity_id,
      this.existingSeasons,
    );
  }

  get isFormValid(): boolean {
    if (
      !this.editingSeason ||
      !this.editingSeason.name ||
      this.editingSeason.name.trim() === ""
    ) {
      return false;
    }
    if (this.isNameDuplicate) {
      return false;
    }
    if (
      this.editingSeason.drops === undefined ||
      this.editingSeason.drops < 0
    ) {
      return false;
    }
    return true;
  }

  onToggleEditMode(): void {
    if (!this.isEditMode) {
      this.isEditMode = true;
      this.focusNameInput();
      return;
    }

    if (this.isSaving) {
      this.transitionToReadOnlyOnSave = true;
      return;
    }

    if (this.isDirty) {
      if (!this.isFormValid) {
        if (this.isNameDuplicate) {
          alert(this.translationService.translate("SE_NAME_EXISTS"));
        } else if (!this.editingSeason.name?.trim()) {
          alert(this.translationService.translate("SE_NAME_REQUIRED"));
        } else {
          alert(this.translationService.translate("SE_DROPS_INVALID"));
        }
        return;
      }
      this.autoSaveSeason();
      this.isEditMode = false;
    } else {
      this.isEditMode = false;
    }
  }

  onAddNewSeason(): void {
    if (this.isEditMode && this.isDirty) {
      this.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          this.startNewSeason();
        }
      });
    } else {
      this.startNewSeason();
    }
  }

  get isEmpty(): boolean {
    return (
      !this.isLoading && !this.isSaving && this.existingSeasons.length === 0
    );
  }

  readonly showEmpty = () => showEmptyEditor(this, "selectedSeasonId");

  startNewSeason(): void {
    this.isSaving = true;
    const defaultName =
      this.translationService.translate("SM_DEFAULT_SEASON_NAME") ||
      "New Season";
    const uniqueName = this.generateUniqueName(defaultName, false);
    const newSeason: Season = {
      name: uniqueName,
      drops: 0,
      races: [],
    };

    this.subscriptions.push(
      this.dataService.createSeason(newSeason).subscribe({
        next: (saved) => {
          this.isSaving = false;
          this.isEditMode = true;
          this.isPreservingEditModeOnNavigation = true;
          if (saved?.entity_id) {
            this.navigationService.setLastEditedId("season", saved.entity_id);
          }
          this.existingSeasons.push(saved);
          this.updateSeasonSelectItems();
          this.selectSeason(saved);
          this.defaultSeasonName = saved.name;
          this.cdr.detectChanges();
          this.focusNameInput();
          this.router.navigate([], {
            queryParams: { id: saved.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        },
        error: (err) => {
          this.logger.error("Failed to create season", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  saveAsNew(): void {
    if (!this.editingSeason || !this.isFormValid || this.isSaving) return;
    this.isSaving = true;

    const uniqueName = this.generateUniqueName(this.editingSeason.name, true);
    const newCopy: Season = {
      ...cloneSeason(this.editingSeason),
      entity_id: undefined,
      name: uniqueName,
    };

    this.subscriptions.push(
      this.dataService.createSeason(newCopy).subscribe({
        next: (saved) => {
          this.isSaving = false;
          this.isEditMode = true;
          this.isPreservingEditModeOnNavigation = true;
          if (saved?.entity_id) {
            this.navigationService.setLastEditedId("season", saved.entity_id);
          }
          this.existingSeasons.push(saved);
          this.updateSeasonSelectItems();
          this.selectSeason(saved);
          this.defaultSeasonName = saved.name;
          this.cdr.detectChanges();
          this.focusNameInput();
          this.router.navigate([], {
            queryParams: { id: saved?.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        },
        error: (err) => {
          this.logger.error("Failed to copy season", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  onDeleteSeason(): void {
    if (!this.editingSeason?.entity_id) return;
    this.showDeleteConfirm = true;
  }

  onCancelDelete(): void {
    this.showDeleteConfirm = false;
  }

  onConfirmDelete(): void {
    this.showDeleteConfirm = false;
    if (!this.editingSeason?.entity_id) return;
    this.isSaving = true;
    const idToDelete = this.editingSeason.entity_id;
    this.subscriptions.push(
      this.dataService.deleteSeason(idToDelete).subscribe({
        next: () => {
          this.isSaving = false;
          this.isEditMode = false;
          const nextSeason = getNextSelectionAfterDelete(
            this.existingSeasons,
            idToDelete,
          );
          this.existingSeasons = this.existingSeasons.filter(
            (s) => s.entity_id !== idToDelete,
          );
          this.updateSeasonSelectItems();
          if (nextSeason) {
            this.selectSeason(nextSeason);
            this.router.navigate([], {
              relativeTo: this.route,
              queryParams: { id: nextSeason.entity_id },
              queryParamsHandling: "merge",
              replaceUrl: true,
            });
          } else {
            this.showEmpty();
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.logger.error("Failed to delete season", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  autoSaveSeason(): Promise<any> {
    if (!this.isFormValid) return Promise.resolve();
    return this.lifecycle.scheduleAutoSave(() => this.performSaveSeason());
  }

  performSaveSeason(): Promise<any> {
    if (this.isSaving) return Promise.resolve();
    this.isSaving = true;

    const payload: Season = {
      ...this.editingSeason,
      name: this.editingSeason.name,
      drops: Number(this.editingSeason.drops) || 0,
    };

    const op = payload.entity_id
      ? this.dataService.updateSeason(payload.entity_id, payload)
      : this.dataService.createSeason(payload);

    return new Promise((resolve, reject) => {
      this.subscriptions.push(
        op.subscribe({
          next: (savedSeason) => {
            if (savedSeason) {
              const isNew = !payload.entity_id;
              if (savedSeason.entity_id) {
                this.editingSeason.entity_id = savedSeason.entity_id;
                this.navigationService.setLastEditedId(
                  "season",
                  savedSeason.entity_id,
                );
              }
              this.undoManager.resetTracking(this.editingSeason);
              const idx = this.existingSeasons.findIndex(
                (s) => s.entity_id === savedSeason.entity_id,
              );
              if (idx !== -1) {
                this.existingSeasons[idx] = savedSeason;
              } else {
                this.existingSeasons.push(savedSeason);
              }
              this.updateSeasonSelectItems();

              if (isNew && savedSeason.entity_id) {
                this.isReverting = true;
                this.router.navigate([], {
                  relativeTo: this.route,
                  queryParams: { id: savedSeason.entity_id },
                  queryParamsHandling: "merge",
                  replaceUrl: true,
                });
              }
            }
            if (this.transitionToReadOnlyOnSave) {
              this.isEditMode = false;
              this.transitionToReadOnlyOnSave = false;
            }
            this.isSaving = false;
            this.cdr.detectChanges();
            resolve(savedSeason);
          },
          error: (err) => {
            this.logger.error("Failed to auto-save season", err);
            this.isSaving = false;
            this.cdr.detectChanges();
            reject(err);
          },
        }),
      );
    });
  }

  onSave(): void {
    if (!this.isFormValid || this.isSaving) return;
    this.autoSaveSeason();
    if (this.editingSeason?.entity_id) {
      this.navigationService.setLastEditedId(
        "season",
        this.editingSeason.entity_id,
      );
    }
    this.isNavigationApproved = true;
    const from =
      this.route.snapshot?.queryParamMap?.get("from") ??
      this.route.snapshot?.queryParams?.["from"];
    const returnUrl =
      this.route.snapshot?.queryParamMap?.get("returnUrl") ??
      this.route.snapshot?.queryParams?.["returnUrl"];
    if (from === "raceday-setup" || returnUrl === "/raceday-setup") {
      sessionStorage.setItem("skipIntro", "true");
      this.router.navigate(["/raceday-setup"], {
        queryParams: { skipIntro: "true" },
      });
      return;
    }
  }

  cancel(): void {
    if (this.editingSeason?.entity_id) {
      this.navigationService.setLastEditedId(
        "season",
        this.editingSeason.entity_id,
      );
    }
    this.isNavigationApproved = true;
    sessionStorage.setItem("skipIntro", "true");
    this.router.navigate(["/raceday-setup"], {
      queryParams: { skipIntro: "true" },
    });
  }

  onCancel(): void {
    this.cancel();
  }

  onBack(): void {
    this.onCancel();
  }

  onUndo(): void {
    if (!this.isEditMode) return;
    this.undoManager.undo();
  }

  onRedo(): void {
    if (!this.isEditMode) return;
    this.undoManager.redo();
  }

  private cloneSeason(season: Season): Season {
    return cloneSeason(season);
  }

  getHelpSteps(): GuideStep[] {
    return SeasonEditorHelpHelper.getHelpSteps(this.translationService, (id) =>
      this.nav.highlightForHelp(id),
    );
  }

  openSeasonEloExplorer(): void {
    const seasonId = this.selectedSeasonId;
    this.router.navigate(["/elo-explorer"], {
      queryParams:
        seasonId && seasonId !== "new"
          ? { scope: "season", seasonId }
          : { scope: "season" },
    });
  }
}
