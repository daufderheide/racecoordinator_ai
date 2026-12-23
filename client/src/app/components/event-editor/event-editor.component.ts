import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
} from "@angular/cdk/drag-drop";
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
import { forkJoin, Subscription } from "rxjs";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { DiffReviewController } from "@app/components/shared/editor-diff-review/diff-review.controller";
import { EditorDiffBannerComponent } from "@app/components/shared/editor-diff-review/editor-diff-banner.component";
import { EditorDiffFieldControlComponent } from "@app/components/shared/editor-diff-review/editor-diff-field-control.component";
import { EditorEmptyComponent } from "@app/components/shared/editor-empty/editor-empty.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorSectionClickDirective } from "@app/components/shared/editor-section-nav/editor-section-click.directive";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { DataService } from "@app/data.service";
import { AutoSelectDefaultDirective } from "@app/directives/auto-select-default.directive";
import { DirtyComponent } from "@app/interfaces/dirty-component";
import { Event, EventRaceItem } from "@app/models/event";
import { Race } from "@app/models/race";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";
import { GuideStep } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { EditorLifecycleHelper } from "@app/utils/editor-lifecycle.helper";
import {
  firstByName,
  getNextSelectionAfterDelete,
  mapToSelectItems,
  showEmptyEditor,
} from "@app/utils/editor-utils";

import { createEventAssistantHelper } from "./event-editor-assistant.helper";
import { EventEditorHelpHelper } from "./event-editor-help.helper";

const EVENT_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "event-description",
    sectionId: "event-general-section",
    labelKey: "EE_LABEL_DESCRIPTION",
    hintKey: "EE_CARD_GENERAL",
  },
  {
    id: "event-auto-advance",
    sectionId: "event-general-section",
    labelKey: "EE_LABEL_AUTO_ADVANCE",
    hintKey: "EE_CARD_GENERAL",
  },
  {
    id: "event-race-list",
    sectionId: "event-races-section",
    labelKey: "EE_LABEL_RACES",
    hintKey: "EE_LABEL_RACES",
  },
  {
    id: "btn-add-race",
    sectionId: "event-races-section",
    labelKey: "EE_BTN_ADD_RACE",
    hintKey: "EE_LABEL_RACES",
  },
];

@Component({
  standalone: true,
  selector: "app-event-editor",
  templateUrl: "./event-editor.component.html",
  styleUrls: ["./event-editor.component.css"],
  imports: [
    EditorEmptyComponent,
    AutoSelectDefaultDirective,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    EditorSectionClickDirective,
    TranslatePipe,
    FormsModule,
    DragDropModule,
    ConfirmationModalComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    EditorDiffBannerComponent,
    EditorDiffFieldControlComponent,
  ],
})
export class EventEditorComponent implements OnInit, OnDestroy, DirtyComponent {
  lifecycle!: EditorLifecycleHelper;
  // Delete Event Confirmation Modal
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

  isEditMode = false;
  private isPreservingEditModeOnNavigation = false;
  private transitionToReadOnlyOnSave = false;
  eventSelectItems: { id: string; name: string }[] = [];
  selectedEventId = "";
  originalEvent?: Event;

  editingEvent: Event = {
    name: "",
    description: "",
    auto_advance_time: 0,
    races: [],
  };

  existingEvents: Event[] = [];
  availableRaces: Race[] = [];

  isLoading = true;
  isSaving = false;
  scale = 1;
  defaultEventName = "";

  focusNameInput() {
    setTimeout(() => {
      const el = document.getElementById("event-name") as HTMLInputElement;
      if (el) {
        el.focus();
        el.select();
      }
    }, 0);
  }
  showAddRaceModal = false;
  selectedRaceToAddId = "";

  undoManager: UndoManager<Event>;
  private isReverting = false;
  private isSwitchingSelection = false;
  private subscriptions: Subscription[] = [];

  private dataService = inject(DataService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private logger = inject(LoggerService);
  private navigationService = inject(NavigationService);
  private settingsService = inject(SettingsService);
  private translationService = inject(TranslationService);
  private assistantService = inject(AssistantService, { optional: true });
  readonly diffReview = new DiffReviewController();
  readonly assistantHelper = createEventAssistantHelper(this);

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;
  /** The section menu and which cards are open. */
  readonly nav = new EditorCardNav({
    groups: [
      {
        id: "event",
        labelKey: "EE_GROUP_EVENT",
        sections: [
          { id: "event-general-section", titleKey: "EE_CARD_GENERAL" },
          { id: "event-races-section", titleKey: "EE_LABEL_RACES" },
        ],
      },
    ],
    container: ".event-sections-wrapper",
    storageKey: "event_editor_cards",
    translation: this.translationService,
    options: () =>
      buildEditorNavOptions(EVENT_OPTION_DEFS, this.translationService),
  });

  /** One line for the General card. */
  get generalSummary(): string {
    const secs = Number(this.editingEvent.auto_advance_time) || 0;
    return secs > 0
      ? this.translationService.translate("EE_SUMMARY_AUTO_ADVANCE", {
          seconds: secs,
        })
      : this.translationService.translate("EE_SUMMARY_NO_AUTO_ADVANCE");
  }

  /** One line for the Race Sequence card: how many races, and their names. */
  get racesSummary(): string {
    const names = this.editingEvent.races.map((r) =>
      this.getRaceName(this.getItemRaceId(r)),
    );
    if (names.length === 0) {
      return this.translationService.translate("EE_SUMMARY_NO_RACES");
    }
    return this.translationService.translate("EE_SUMMARY_RACES", {
      count: names.length,
      names: names.join(", "),
    });
  }

  constructor() {
    this.undoManager = new UndoManager<Event>(
      {
        clonner: (e) => this.cloneEvent(e),
        equalizer: (a, b) => this.areEventsEqual(a, b),
        applier: (e) => {
          const currentId = this.editingEvent?.entity_id;
          this.editingEvent = e;
          if (currentId && this.editingEvent) {
            this.editingEvent.entity_id = currentId;
          }
        },
      },
      () => this.editingEvent,
    );

    this.subscriptions.push(
      this.undoManager.stateCommitted$.subscribe((event) => {
        if (
          event.type === "push" ||
          event.type === "undo" ||
          event.type === "redo"
        ) {
          this.autoSaveEvent();
        }
      }),
    );

    this.lifecycle = new EditorLifecycleHelper({
      cdr: this.cdr,
      translationService: this.translationService,
      getUnsavedReasons: () => this.getUnsavedReasons(),
      undoManager: this.undoManager,
      hasChanges: () => this.hasChanges(),
      isSaveValid: () => this.isConfigValid(),
      isSaving: () => this.isSaving,
      onAutoSave: () => this.autoSaveEvent(),
      logger: this.logger,
    });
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
          const isEditorRoute =
            !this.router.url ||
            this.router.url === "/" ||
            this.router.url.startsWith("/event-editor") ||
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
            this.navigationService.setLastEditedId("event", nextId);
          }
          const currentId = this.editingEvent?.entity_id;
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
  }

  ngOnDestroy(): void {
    this.assistantService?.unregisterContext("event-editor");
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
        this.undoManager.redo();
      } else {
        this.undoManager.undo();
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "y") {
      event.preventDefault();
      this.undoManager.redo();
    }
  }

  private updateScale(): void {
    const baseWidth = 1600;
    const baseHeight = 900;
    const scaleX = window.innerWidth / baseWidth;
    const scaleY = window.innerHeight / baseHeight;
    this.scale = Math.min(scaleX, scaleY);
  }

  private cloneEvent(e: Event): Event {
    if (!e) {
      return { name: "", description: "", auto_advance_time: 0, races: [] };
    }
    return {
      entity_id: e.entity_id,
      name: e.name,
      description: e.description || "",
      auto_advance_time: e.auto_advance_time || 0,
      races: (e.races || []).map((r: any) => ({
        raceId: r.raceId || r.race_id || "",
        maxDrivers:
          r.maxDrivers !== undefined
            ? r.maxDrivers
            : r.max_drivers !== undefined
              ? r.max_drivers
              : 0,
      })),
    };
  }

  private areEventsEqual(a: Event, b: Event): boolean {
    if (!a || !b) return a === b;
    if (a.name !== b.name) return false;
    if ((a.description || "") !== (b.description || "")) return false;
    if ((a.auto_advance_time || 0) !== (b.auto_advance_time || 0)) return false;
    const racesA = a.races || [];
    const racesB = b.races || [];
    if (racesA.length !== racesB.length) return false;
    for (let i = 0; i < racesA.length; i++) {
      if (this.getItemRaceId(racesA[i]) !== this.getItemRaceId(racesB[i]))
        return false;
      if (
        this.getItemMaxDrivers(racesA[i]) !== this.getItemMaxDrivers(racesB[i])
      )
        return false;
    }
    return true;
  }

  updateEventSelectItems(): void {
    this.eventSelectItems = mapToSelectItems(this.existingEvents);
  }

  selectEvent(event: Event): void {
    this.editingEvent = this.cloneEvent(event);
    this.originalEvent = this.cloneEvent(event);
    this.selectedEventId = event.entity_id || "";
    if (event.entity_id) {
      this.navigationService.setLastEditedId("event", event.entity_id);
    }
    this.undoManager.initialize(this.editingEvent);
  }

  onSelectEventById(id: string): void {
    if (this.isEditMode) return;
    if (this.selectedEventId === id) return;
    const found = this.existingEvents.find((e) => e.entity_id === id);
    if (found) {
      this.isSwitchingSelection = true;
      this.selectEvent(found);
      if (found.entity_id) {
        this.navigationService.setLastEditedId("event", found.entity_id);
      }
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { id: found.entity_id },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    }
  }

  loadData(): void {
    this.isLoading = true;
    const eventId = this.route.snapshot.queryParamMap.get("id");

    forkJoin({
      events: this.dataService.getEvents(),
      races: this.dataService.getRaces(),
    }).subscribe({
      next: (result) => {
        this.existingEvents = result.events || [];
        this.availableRaces = result.races || [];
        this.updateEventSelectItems();

        if (eventId === "new") {
          this.startNewEvent();
        } else {
          // The asked-for one, else the last edited, else the first.
          const wanted =
            eventId || this.navigationService.getLastEditedId("event");
          const found =
            this.existingEvents.find((e) => e.entity_id === wanted) ??
            firstByName(this.existingEvents);
          if (found) {
            this.selectEvent(found);
            this.isEditMode = false;
          } else {
            this.showEmpty();
          }
        }

        const isNew =
          this.route.snapshot.queryParamMap?.get?.("isNew") === "true" ||
          this.route.snapshot.queryParams?.["isNew"] === "true";
        const isEdit =
          this.route.snapshot.queryParamMap?.get?.("edit") === "true" ||
          this.route.snapshot.queryParams?.["edit"] === "true";
        if (
          this.isPreservingEditModeOnNavigation ||
          ((isNew || isEdit) && this.editingEvent)
        ) {
          this.isPreservingEditModeOnNavigation = false;
          this.isEditMode = true;
          this.defaultEventName = this.editingEvent.name;
          this.focusNameInput();
        }

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.logger.error("Failed to load event editor data", err);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  generateUniqueName(baseName: string, forceSuffix: boolean = false): string {
    const pattern = /(_\d+)$/;
    const base = (baseName || "").replace(pattern, "");

    let counter = forceSuffix ? 1 : 0;
    while (true) {
      const candidate = counter === 0 ? baseName : `${base}_${counter}`;
      const exists = this.existingEvents.some(
        (e) =>
          (e.name || "").trim().toLowerCase() ===
          candidate.trim().toLowerCase(),
      );
      if (!exists && candidate.trim() !== "") {
        return candidate;
      }
      counter++;
    }
  }

  onInputFocus(): void {
    this.undoManager.onInputFocus();
  }

  onInputBlur(): void {
    this.undoManager.onInputBlur();
    this.cdr.markForCheck();
  }

  onInputChange(): void {
    this.undoManager.onInputChange();
  }

  isDuplicateName(): boolean {
    if (!this.editingEvent.name) return false;
    const trimmed = this.editingEvent.name.trim().toLowerCase();
    return this.existingEvents.some(
      (e) =>
        e.entity_id !== this.editingEvent.entity_id &&
        (e.name || "").trim().toLowerCase() === trimmed,
    );
  }

  isConfigValid(): boolean {
    if (!this.editingEvent.name || !this.editingEvent.name.trim()) return false;
    if (this.isDuplicateName()) return false;
    if (!this.editingEvent.races || this.editingEvent.races.length === 0)
      return false;
    return true;
  }

  isDirtyState(): boolean {
    return this.undoManager ? this.undoManager.hasChanges() : false;
  }

  hasChanges(): boolean {
    return this.isDirtyState();
  }

  getUnsavedReasons(): string[] {
    const reasons: string[] = [];
    if (!this.editingEvent) return reasons;

    const nameTrimmed = this.editingEvent.name?.trim() || "";
    if (!nameTrimmed) {
      reasons.push("DISCARD_REASON_EVENT_NAME_EMPTY");
    } else if (this.isDuplicateName()) {
      reasons.push("DISCARD_REASON_EVENT_NAME_DUPLICATE");
    }

    if (!this.editingEvent.races || this.editingEvent.races.length === 0) {
      reasons.push("DISCARD_REASON_EVENT_NO_RACES");
    }

    if (this.isSaving) {
      reasons.push("DISCARD_REASON_SAVING");
    } else if (reasons.length === 0 && this.isDirtyState()) {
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

    if (this.isDirtyState()) {
      if (!this.isConfigValid()) {
        if (this.isDuplicateName()) {
          alert(this.translationService.translate("EE_ERR_DUPLICATE_NAME"));
        } else if (!this.editingEvent.name?.trim()) {
          alert(this.translationService.translate("EE_ERR_NAME_REQUIRED"));
        } else {
          alert(this.translationService.translate("EE_ERR_RACES_REQUIRED"));
        }
        return;
      }
      this.autoSaveEvent();
      this.isEditMode = false;
    } else {
      this.isEditMode = false;
    }
  }

  onAddNewEvent(): void {
    if (this.isEditMode && this.isDirtyState()) {
      this.confirmDiscard().then((confirmed) => {
        if (confirmed) {
          this.startNewEvent();
        }
      });
    } else {
      this.startNewEvent();
    }
  }

  get isEmpty(): boolean {
    return (
      !this.isLoading && !this.isSaving && this.existingEvents.length === 0
    );
  }

  readonly showEmpty = () => showEmptyEditor(this, "selectedEventId");

  startNewEvent(): void {
    this.isSaving = true;
    const defaultName =
      this.translationService.translate("EM_DEFAULT_EVENT_NAME") || "New Event";
    const uniqueName = this.generateUniqueName(defaultName, false);
    const newEvent: Event = {
      name: uniqueName,
      description: "",
      auto_advance_time: 0,
      races: [],
    };

    this.subscriptions.push(
      this.dataService.createEvent(newEvent).subscribe({
        next: (saved) => {
          this.isSaving = false;
          this.isEditMode = true;
          this.isPreservingEditModeOnNavigation = true;
          if (saved?.entity_id) {
            this.navigationService.setLastEditedId("event", saved.entity_id);
          }
          this.existingEvents.push(saved);
          this.updateEventSelectItems();
          this.selectEvent(saved);
          this.defaultEventName = saved.name;
          this.cdr.detectChanges();
          this.focusNameInput();
          this.router.navigate([], {
            queryParams: { id: saved.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        },
        error: (err) => {
          this.logger.error("Failed to create event", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  saveAsNew(): void {
    if (!this.editingEvent || !this.isConfigValid() || this.isSaving) return;
    this.isSaving = true;

    const uniqueName = this.generateUniqueName(this.editingEvent.name, true);
    const newCopy: Event = {
      ...this.cloneEvent(this.editingEvent),
      entity_id: undefined,
      name: uniqueName,
    };

    this.subscriptions.push(
      this.dataService.createEvent(newCopy).subscribe({
        next: (saved) => {
          this.isSaving = false;
          this.isEditMode = true;
          this.isPreservingEditModeOnNavigation = true;
          if (saved?.entity_id) {
            this.navigationService.setLastEditedId("event", saved.entity_id);
          }
          this.existingEvents.push(saved);
          this.updateEventSelectItems();
          this.selectEvent(saved);
          this.defaultEventName = saved.name;
          this.cdr.detectChanges();
          this.focusNameInput();
          this.router.navigate([], {
            queryParams: { id: saved?.entity_id },
            queryParamsHandling: "merge",
            replaceUrl: true,
          });
        },
        error: (err) => {
          this.logger.error("Failed to copy event", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  onDeleteEvent(): void {
    if (!this.editingEvent?.entity_id) return;
    this.showDeleteConfirm = true;
  }

  onCancelDelete(): void {
    this.showDeleteConfirm = false;
  }

  onConfirmDelete(): void {
    this.showDeleteConfirm = false;
    if (!this.editingEvent?.entity_id) return;
    this.isSaving = true;
    const idToDelete = this.editingEvent.entity_id;
    this.subscriptions.push(
      this.dataService.deleteEvent(idToDelete).subscribe({
        next: () => {
          this.isSaving = false;
          this.isEditMode = false;
          const nextEvent = getNextSelectionAfterDelete(
            this.existingEvents,
            idToDelete,
          );
          this.existingEvents = this.existingEvents.filter(
            (e) => e.entity_id !== idToDelete,
          );
          this.updateEventSelectItems();
          if (nextEvent) {
            this.selectEvent(nextEvent);
            this.router.navigate([], {
              relativeTo: this.route,
              queryParams: { id: nextEvent.entity_id },
              queryParamsHandling: "merge",
              replaceUrl: true,
            });
          } else {
            this.showEmpty();
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.logger.error("Failed to delete event", err);
          this.isSaving = false;
          this.cdr.detectChanges();
        },
      }),
    );
  }

  autoSaveEvent(): Promise<any> {
    if (!this.isConfigValid()) return Promise.resolve();
    return this.lifecycle.scheduleAutoSave(() => this.performSaveEvent());
  }

  performSaveEvent(): Promise<any> {
    if (this.isSaving) return Promise.resolve();
    this.isSaving = true;

    const op = this.editingEvent.entity_id
      ? this.dataService.updateEvent(
          this.editingEvent.entity_id,
          this.editingEvent,
        )
      : this.dataService.createEvent(this.editingEvent);

    return new Promise((resolve, reject) => {
      this.subscriptions.push(
        op.subscribe({
          next: (saved) => {
            if (saved) {
              if (saved.entity_id) {
                this.editingEvent.entity_id = saved.entity_id;
                this.navigationService.setLastEditedId(
                  "event",
                  saved.entity_id,
                );
              }
              const idx = this.existingEvents.findIndex(
                (e) => e.entity_id === saved.entity_id,
              );
              if (idx >= 0) {
                this.existingEvents[idx] = saved;
              } else {
                this.existingEvents.push(saved);
              }
              this.updateEventSelectItems();
              this.originalEvent = this.cloneEvent(this.editingEvent);
              this.undoManager.resetTracking(this.editingEvent);
            }
            this.isSaving = false;
            if (this.transitionToReadOnlyOnSave) {
              this.isEditMode = false;
              this.transitionToReadOnlyOnSave = false;
            }
            this.cdr.detectChanges();
            resolve(saved);
          },
          error: (err) => {
            this.logger.error("Failed to auto-save event", err);
            this.isSaving = false;
            this.cdr.detectChanges();
            reject(err);
          },
        }),
      );
    });
  }

  saveEvent(): void {
    this.autoSaveEvent();
  }

  onBack(): void {
    this.isNavigationApproved = true;
    sessionStorage.setItem("skipIntro", "true");
    const returnUrl = this.route.snapshot.queryParamMap.get("returnUrl");
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl);
      return;
    }
    const from = this.route.snapshot.queryParamMap.get("from");
    if (from === "raceday-setup" || from === "raceday") {
      this.router.navigate(["/raceday-setup"], {
        queryParams: { skipIntro: "true" },
      });
      return;
    }
    this.router.navigate(["/raceday-setup"]);
  }

  cancel(): void {
    this.onBack();
  }

  getRaceId(r: any): string {
    if (!r) return "";
    return r.entity_id || "";
  }

  getItemRaceId(item: any): string {
    if (!item) return "";
    return item.raceId || item.race_id || "";
  }

  getItemMaxDrivers(item: any): number {
    if (!item || typeof item !== "object") return 0;
    return item.maxDrivers !== undefined
      ? item.maxDrivers
      : item.max_drivers !== undefined
        ? item.max_drivers
        : 0;
  }

  setMaxDrivers(item: any, val: number | string): void {
    if (!item) return;
    const num = typeof val === "number" ? val : parseInt(val, 10) || 0;
    item.maxDrivers = num;
    item.max_drivers = num;
    this.onInputChange();
  }

  openAddRaceModal(): void {
    this.selectedRaceToAddId = "";
    this.showAddRaceModal = true;
  }

  closeAddRaceModal(): void {
    this.showAddRaceModal = false;
    this.selectedRaceToAddId = "";
  }

  onRaceSelect(raceId: string): void {
    if (!raceId) return;
    this.editingEvent.races.push({
      raceId: raceId,
      maxDrivers: 0, // Default to Unlimited
    });
    this.showAddRaceModal = false;
    this.selectedRaceToAddId = "";
    this.onInputChange();
  }

  confirmAddRace(): void {
    if (this.selectedRaceToAddId) {
      this.onRaceSelect(this.selectedRaceToAddId);
    }
  }

  removeRace(index: number): void {
    this.editingEvent.races.splice(index, 1);
    this.onInputChange();
  }

  dropRace(event: CdkDragDrop<any[]>): void {
    moveItemInArray(
      this.editingEvent.races,
      event.previousIndex,
      event.currentIndex,
    );
    this.onInputChange();
  }

  getRaceName(raceId: string): string {
    if (!raceId) return "";
    const race = this.availableRaces.find((r) => r.entity_id === raceId);
    return race ? race.name : raceId;
  }

  /** One line under "Who races" that says who goes into this race. */
  whoRacesHint(item: EventRaceItem, idx: number): string {
    const count = this.getItemMaxDrivers(item);
    const prev = idx; // the race before is #idx (1-based)
    if (idx === 0) {
      return count > 0
        ? this.translationService.translate("EE_WHO_HINT_TOP_FIRST", { count })
        : this.translationService.translate("EE_WHO_HINT_ALL_FIRST");
    }
    return count > 0
      ? this.translationService.translate("EE_WHO_HINT_TOP_NEXT", {
          count,
          prev,
        })
      : this.translationService.translate("EE_WHO_HINT_ALL_NEXT", { prev });
  }

  toggleUnlimited(item: EventRaceItem): void {
    const current = this.getItemMaxDrivers(item);
    const newVal = current === 0 ? 4 : 0;
    this.setMaxDrivers(item, newVal);
  }

  getHelpSteps(): GuideStep[] {
    return EventEditorHelpHelper.getHelpSteps(
      this.translationService,
      this.nav,
    );
  }
}
