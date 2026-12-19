import { Component, input, NO_ERRORS_SCHEMA, output } from "@angular/core";
import { fakeAsync, TestBed, tick } from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { of } from "rxjs";
import { EntityOverviewComponent } from "@app/components/shared/entity-overview/entity-overview.component";
import { DataService } from "@app/data.service";
import { Event } from "@app/models/event";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import {
  mockLoggerService,
  mockSettingsService,
  mockTranslationService,
} from "@app/testing/unit-test-mocks";

import { EventEditorComponent } from "./event-editor.component";

@Component({
  standalone: true,
  selector: "app-editor-title",
  template: `
    <div id="editor-object-nav">
      <div id="editor-object-selector"></div>
    </div>
    <div id="toolbar-container" class="toolbar-container">
      <button type="button" id="edit-track-btn" aria-label="Edit">Edit</button>
    </div>
  `,
})
class MockEditorTitleComponent {
  titleKey = input<string>("");
  itemName = input<string | undefined>(undefined);
  items = input<{ id: string; name: string }[]>([]);
  selectedId = input<string | undefined>(undefined);
  isEditMode = input<boolean>(false);
  showEdit = input<boolean>(false);
  disabledEdit = input<boolean>(false);
  undoManager = input<any>();
  showUndo = input<boolean>(true);
  showRedo = input<boolean>(true);
  showHelp = input<boolean>(true);
  showCopy = input<boolean>(false);
  disabledCopy = input<boolean>(false);
  copyDisabledTooltipKey = input<string>("");
  showAdd = input<boolean>(false);
  showDelete = input<boolean>(false);
  disabledDelete = input<boolean>(false);
  isSaving = input<boolean>(false);
  helpSteps = input<any[]>([]);
  helpTitle = input<string>("");
  helpRecordName = input<string | undefined>();
  showItemNav = input<boolean>(true);
  overviewKey = input<string>("");
  disabledOverview = input<boolean>(false);
  help = output<void>();
  copy = output<void>();
  add = output<void>();
  delete = output<void>();
  selectedIdChange = output<string>();
  edit = output<void>();
  overview = output<void>();
}

@Component({
  standalone: true,
  selector: "app-confirmation-modal",
  template: `
    @if (visible()) {
      <button id="btn-confirm-test-evt" (click)="confirm.emit()">
        Confirm
      </button>
      <button id="btn-cancel-test-evt" (click)="cancel.emit()">Cancel</button>
    }
  `,
})
class MockConfirmationModalComponent {
  visible = input(false);
  title = input("");
  message = input("");
  confirmText = input("");
  cancelText = input("");
  confirm = output<void>();
  cancel = output<void>();
}

describe("EventEditorComponent", () => {
  let component: EventEditorComponent;
  let fixture: import("@angular/core/testing").ComponentFixture<EventEditorComponent>;
  let mockDataService: any;
  let mockRouter: any;

  beforeEach(async () => {
    const mockEvents: Event[] = [
      {
        entity_id: "evt_1",
        name: "Existing Event",
        description: "Description",
        auto_advance_time: 10,
        races: [{ raceId: "r1", maxDrivers: 0 }],
      },
    ];

    const mockRaces = [
      { entity_id: "r1", name: "Qualifying Heat" },
      { entity_id: "r2", name: "Final Sprint" },
    ];

    mockDataService = jasmine.createSpyObj("DataService", [
      "getEvents",
      "getRaces",
      "createEvent",
      "updateEvent",
      "deleteEvent",
    ]);
    mockDataService.getEvents.and.callFake(() =>
      of(JSON.parse(JSON.stringify(mockEvents))),
    );
    mockDataService.getRaces.and.callFake(() =>
      of(JSON.parse(JSON.stringify(mockRaces))),
    );
    mockDataService.createEvent.and.callFake((e: Event) =>
      of({ ...e, entity_id: "evt_new" }),
    );
    mockDataService.updateEvent.and.callFake((id: string, e: Event) => of(e));
    mockDataService.deleteEvent.and.returnValue(of({ success: true }));

    mockRouter = jasmine.createSpyObj("Router", ["navigate"]);
    const mockNavigationService = jasmine.createSpyObj("NavigationService", [
      "setLastEditedId",
      "getLastEditedId",
      "clearLastEditedId",
    ]);

    await TestBed.configureTestingModule({
      imports: [EventEditorComponent, FormsModule, TranslatePipe],
      providers: [
        { provide: DataService, useValue: mockDataService },
        { provide: Router, useValue: mockRouter },
        { provide: LoggerService, useValue: mockLoggerService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: NavigationService, useValue: mockNavigationService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: (key: string) => (key === "id" ? "evt_1" : null),
              },
            },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(EventEditorComponent, {
        set: {
          imports: [
            MockEditorTitleComponent,
            MockConfirmationModalComponent,
            EntityOverviewComponent,
            TranslatePipe,
            FormsModule,
          ],
          schemas: [NO_ERRORS_SCHEMA],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(EventEditorComponent);
    component = fixture.componentInstance;
  });

  describe("overview", () => {
    const title = () =>
      fixture.debugElement.query(By.directive(MockEditorTitleComponent))
        .componentInstance as MockEditorTitleComponent;

    it("opens straight on the event given by ?id=, with All events", () => {
      fixture.detectChanges();
      expect(component.overview.show).toBeFalse();
      expect(title().overviewKey()).toBe("OV_BACK_EVENTS");
      expect(title().disabledOverview()).toBeFalse();
      expect(title().showItemNav()).toBeTrue();
      title().overview.emit();
      fixture.detectChanges();
      expect(component.overview.show).toBeTrue();
      expect(title().overviewKey()).toBe("");
      expect(title().showItemNav()).toBeFalse();
      expect(title().showEdit()).toBeFalse();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector("app-entity-overview")).not.toBeNull();
      expect(el.querySelector(".content-split")).toBeNull();
    });

    it("turns All events off while editing", () => {
      fixture.detectChanges();
      component.isEditMode = true;
      fixture.detectChanges();
      expect(title().disabledOverview()).toBeTrue();
    });

    it("opens on the overview without an id; a card opens that event", () => {
      const route = TestBed.inject(ActivatedRoute);
      spyOn(route.snapshot.queryParamMap, "get").and.returnValue(null);
      fixture = TestBed.createComponent(EventEditorComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
      expect(component.overview.show).toBeTrue();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector(".content-split")).toBeNull();
      const cards = component.overview.cards();
      expect(cards.map((c) => c.id)).toEqual(
        component.existingEvents.map((e) => e.entity_id!),
      );
      expect(cards[0].icon).toBe("event");
      const card = el.querySelector(
        "[data-testid='overview-card-evt_1']",
      ) as HTMLButtonElement;
      card.click();
      fixture.detectChanges();
      expect(component.overview.show).toBeFalse();
      expect(component.editingEvent.entity_id).toBe("evt_1");
      expect(el.querySelector(".content-split")).not.toBeNull();
    });

    it("New event starts a new event in the editor", () => {
      fixture.detectChanges();
      component.overview.back();
      spyOn(component, "onAddNewEvent");
      title().add.emit();
      expect(component.onAddNewEvent).toHaveBeenCalled();
      expect(component.overview.show).toBeFalse();
    });
  });

  it("should create component and load target event for editing", () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.editingEvent.name).toBe("Existing Event");
  });

  it("should configure editor title with event name and update reactively", () => {
    fixture.detectChanges();
    const editorTitle = fixture.debugElement.query(
      By.directive(MockEditorTitleComponent),
    );
    expect(editorTitle).toBeTruthy();
    expect(editorTitle.componentInstance.titleKey()).toBe("EE_TITLE");
    expect(editorTitle.componentInstance.itemName()).toBe("Existing Event");

    component.editingEvent.name = "Championship Event";
    fixture.detectChanges();
    expect(editorTitle.componentInstance.itemName()).toBe("Championship Event");
  });

  it("should have password manager ignore attributes on event name input field", () => {
    fixture.detectChanges();
    const nameEl = fixture.nativeElement.querySelector("#event-name");
    expect(nameEl).toBeTruthy();
    expect(nameEl.getAttribute("data-dashlane-ignore")).toBe("true");
    expect(nameEl.getAttribute("data-1p-ignore")).toBe("true");
    expect(nameEl.getAttribute("data-lpignore")).toBe("true");
    expect(nameEl.getAttribute("data-bwignore")).toBe("true");
    expect(nameEl.getAttribute("data-form-type")).toBe("other");
    expect(nameEl.getAttribute("autocomplete")).toBe("off");
  });

  it("should validate duplicate names", () => {
    fixture.detectChanges();
    component.editingEvent.entity_id = undefined;
    component.editingEvent.name = "Existing Event";
    expect(component.isDuplicateName()).toBeTrue();
  });

  it("should support adding, reordering via drag-and-drop, and removing races in event sequence", () => {
    fixture.detectChanges();
    expect(component.editingEvent.races.length).toBe(1);

    component.selectedRaceToAddId = "r2";
    component.confirmAddRace();
    expect(component.editingEvent.races.length).toBe(2);
    expect(component.editingEvent.races[1].raceId).toBe("r2");

    component.dropRace({ previousIndex: 1, currentIndex: 0 } as any);
    expect(component.editingEvent.races[0].raceId).toBe("r2");

    component.removeRace(0);
    expect(component.editingEvent.races.length).toBe(1);
  });

  it("should toggle unlimited max drivers for race item", () => {
    fixture.detectChanges();
    const item = component.editingEvent.races[0];
    expect(item.maxDrivers).toBe(0);

    component.toggleUnlimited(item);
    expect(item.maxDrivers).toBe(4);

    component.toggleUnlimited(item);
    expect(item.maxDrivers).toBe(0);
  });

  it("should auto-save event when changes occur", () => {
    fixture.detectChanges();
    component.editingEvent.description = "Updated Description";
    component.onInputChange();
    component.onInputBlur();
    expect(mockDataService.updateEvent).toHaveBeenCalled();
  });

  it("should handle onInputFocus, onInputChange, and onInputBlur without clobbering editingEvent", fakeAsync(() => {
    fixture.detectChanges();
    component.editingEvent.name = "Initial Event";
    component.onInputFocus();

    component.editingEvent.name = "Event Name With Space ";
    component.onInputChange();

    tick(50);
    expect(mockDataService.updateEvent).not.toHaveBeenCalled();

    component.onInputBlur();
    expect(mockDataService.updateEvent).toHaveBeenCalledWith(
      jasmine.any(String),
      jasmine.objectContaining({ name: "Event Name With Space " }),
    );
    expect(component.editingEvent.name).toBe("Event Name With Space ");
  }));

  it("should append _1 if 'New Event' already exists", () => {
    component.existingEvents = [
      { entity_id: "e1", name: "New Event", races: [] },
    ];
    const unique = component.generateUniqueName("New Event");
    expect(unique).toBe("New Event_1");
  });

  it("should append _2 if 'New Event' and 'New Event_1' already exist", () => {
    component.existingEvents = [
      { entity_id: "e1", name: "New Event", races: [] },
      { entity_id: "e2", name: "New Event_1", races: [] },
    ];
    const unique = component.generateUniqueName("New Event");
    expect(unique).toBe("New Event_2");
  });

  it("should force suffix and stay on editor page when duplicating event on saveAsNew", () => {
    fixture.detectChanges();
    component.editingEvent = {
      entity_id: "evt_1",
      name: "Existing Event",
      description: "Description",
      races: [{ raceId: "r1", maxDrivers: 0 }],
    };
    component.saveAsNew();
    expect(mockDataService.createEvent).toHaveBeenCalledWith(
      jasmine.objectContaining({
        name: "Existing Event_1",
        description: "Description",
      }),
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith([], {
      queryParams: { id: "evt_new" },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
    expect(component.editingEvent.name).toBe("Existing Event_1");
  });

  it("should add race and close modal on onRaceSelect", () => {
    fixture.detectChanges();
    component.openAddRaceModal();
    expect(component.showAddRaceModal).toBeTrue();

    component.onRaceSelect("r2");
    expect(component.showAddRaceModal).toBeFalse();
    expect(
      component.editingEvent.races.some((r) => r.raceId === "r2"),
    ).toBeTrue();
  });

  it("should handle confirmDiscard modal confirm event via template binding", async () => {
    fixture.detectChanges();
    const promise = component.confirmDiscard();
    fixture.detectChanges();

    expect(component.showDiscardConfirm).toBeTrue();

    const confirmBtn = fixture.debugElement.query(
      By.css("#btn-confirm-test-evt"),
    );
    expect(confirmBtn).toBeTruthy();
    confirmBtn.nativeElement.click();
    fixture.detectChanges();

    const result = await promise;
    expect(result).toBeTrue();
    expect(component.showDiscardConfirm).toBeFalse();
    expect(component.isNavigationApproved).toBeTrue();
  });

  it("should handle confirmDiscard modal cancel event via template binding", async () => {
    fixture.detectChanges();
    const promise = component.confirmDiscard();
    fixture.detectChanges();

    expect(component.showDiscardConfirm).toBeTrue();

    const cancelBtn = fixture.debugElement.query(
      By.css("#btn-cancel-test-evt"),
    );
    expect(cancelBtn).toBeTruthy();
    cancelBtn.nativeElement.click();
    fixture.detectChanges();

    const result = await promise;
    expect(result).toBeFalse();
    expect(component.showDiscardConfirm).toBeFalse();
    expect(component.isNavigationApproved).toBeFalse();
  });

  it("should identify reasons why event changes could not be saved", () => {
    component.editingEvent = {
      entity_id: "e1",
      name: "Event 1",
      races: [{ raceId: "r1", maxDrivers: 0 }],
    } as any;
    component.existingEvents = [
      { entity_id: "e1", name: "Event 1" } as any,
      { entity_id: "e2", name: "Existing Event" } as any,
    ];

    // Empty name
    component.editingEvent.name = "";
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_EVENT_NAME_EMPTY",
    );

    // Duplicate name
    component.editingEvent.name = "Existing Event";
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_EVENT_NAME_DUPLICATE",
    );

    // No races
    component.editingEvent.name = "Unique Event";
    component.editingEvent.races = [];
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_EVENT_NO_RACES",
    );
    component.editingEvent.races = [{ raceId: "r1", maxDrivers: 0 }];

    // Saving
    component.isSaving = true;
    expect(component.getUnsavedReasons()).toContain("DISCARD_REASON_SAVING");
    component.isSaving = false;

    // Exit too quickly
    spyOn(component, "isDirtyState").and.returnValue(true);
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_EXIT_TOO_QUICKLY",
    );

    // Formatted discard message
    expect(component.discardMessage).toContain("•");
  });

  describe("Guided Help", () => {
    it("should return complete guided help steps in expected order", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(5);

      // Step 0: Welcome Step
      expect(steps[0].title).toBe("EE_HELP_WELCOME_TITLE");
      expect(steps[0].content).toBe("EE_HELP_WELCOME_CONTENT");
      expect(steps[0].position).toBe("center");
      expect(steps[0].targetId).toBeUndefined();

      // Step 1: Select Event
      expect(steps[1].targetId).toBe("editor-object-nav");
      expect(steps[1].selector).toBe("#editor-object-nav");
      expect(steps[1].title).toBe("EE_HELP_SELECTOR_TITLE");
      expect(steps[1].position).toBe("bottom");

      // Step 2: Toolbar Actions
      expect(steps[2].targetId).toBe("edit-track-btn");
      expect(steps[2].highlightTargetId).toBe("toolbar-container");
      expect(steps[2].selector).toBe("#edit-track-btn");
      expect(steps[2].highlightSelector).toBe(".toolbar-container");
      expect(steps[2].title).toBe("TOOLBAR_HELP_TITLE");
      expect(steps[2].position).toBe("bottom");

      // Step 3: LHS Panel (Event Configuration)
      expect(steps[3].targetId).toBe("event-config-panel");
      expect(steps[3].selector).toBe("#event-config-panel");
      expect(steps[3].title).toBe("EE_HELP_LHS_TITLE");
      expect(steps[3].position).toBe("right");

      // Step 4: Right Panel (Race Sequence)
      expect(steps[4].targetId).toBe("event-race-list");
      expect(steps[4].selector).toBe("#event-race-list");
      expect(steps[4].title).toBe("EE_HELP_RACE_LIST_TITLE");
      expect(steps[4].position).toBe("left");
    });

    it("should verify that all guide step DOM targets exist in the component DOM", () => {
      component.isLoading = false;
      fixture.detectChanges();
      const steps = component.getHelpSteps();
      GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
    });
  });

  describe("default name auto-select and focus", () => {
    it("should set defaultEventName and focus name input when isNew is true", fakeAsync(() => {
      const route = TestBed.inject(ActivatedRoute);
      spyOn(route.snapshot.queryParamMap, "get").and.callFake((key: string) => {
        if (key === "id") return "evt_1";
        if (key === "isNew") return "true";
        return null;
      });
      spyOn(component, "focusNameInput").and.callThrough();

      component.loadData();
      tick(200);

      expect(component.defaultEventName).toBe("Existing Event");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should update defaultEventName and focus name input on saveAsNew", fakeAsync(() => {
      spyOn(component, "focusNameInput").and.callThrough();
      component.editingEvent = {
        entity_id: "evt_1",
        name: "Existing Event",
        description: "",
        auto_advance_time: 0,
        races: [{ raceId: "r1", maxDrivers: 0 }],
      };

      component.saveAsNew();
      tick(200);

      expect(component.defaultEventName).toBe("Existing Event_1");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));
  });

  describe("Unified Editor Architecture & Read-Only vs Edit Mode", () => {
    it("should be in read-only mode by default when loading existing event", fakeAsync(() => {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();
      expect(component.isEditMode).toBeFalse();

      const nameInput = fixture.nativeElement.querySelector("#event-name");
      expect(nameInput.disabled).toBeTrue();

      const addBtn = fixture.nativeElement.querySelector("#btn-add-race");
      expect(addBtn).toBeNull();

      const removeBtn = fixture.nativeElement.querySelector(".btn-remove");
      expect(removeBtn).toBeNull();
    }));

    it("should toggle edit mode on, enable inputs, and focus name input", () => {
      fixture.detectChanges();
      spyOn(component, "focusNameInput").and.callThrough();

      component.onToggleEditMode();
      fixture.detectChanges();

      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();

      const nameInput = fixture.nativeElement.querySelector("#event-name");
      expect(nameInput.disabled).toBeFalse();

      const addBtn = fixture.nativeElement.querySelector("#btn-add-race");
      expect(addBtn).not.toBeNull();
    });

    it("should toggle edit mode off when there are no unsaved changes", () => {
      fixture.detectChanges();
      component.isEditMode = true;
      spyOn(component, "isDirtyState").and.returnValue(false);

      component.onToggleEditMode();
      expect(component.isEditMode).toBeFalse();
    });

    it("should select event by id from dropdown when not in edit mode", () => {
      fixture.detectChanges();
      expect(component.selectedEventId).toBe("evt_1");

      const evt2: Event = {
        entity_id: "evt_2",
        name: "Second Event",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      component.existingEvents.push(evt2);
      component.updateEventSelectItems();

      component.onSelectEventById("evt_2");
      expect(component.selectedEventId).toBe("evt_2");
      expect(component.editingEvent.name).toBe("Second Event");
      expect(mockRouter.navigate).toHaveBeenCalledWith([], {
        relativeTo: jasmine.any(Object),
        queryParams: { id: "evt_2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    });

    it("should not switch selection via onSelectEventById when in edit mode", () => {
      fixture.detectChanges();
      component.isEditMode = true;
      component.onSelectEventById("evt_2");
      expect(component.selectedEventId).toBe("evt_1");
    });

    it("should immediately create event in DB, activate edit mode, and focus on startNewEvent", fakeAsync(() => {
      fixture.detectChanges();
      spyOn(component, "focusNameInput").and.callThrough();

      component.startNewEvent();
      tick(200);

      expect(mockDataService.createEvent).toHaveBeenCalled();
      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();
      expect(component.selectedEventId).toBe("evt_new");
    }));

    it("should create duplicate in DB, activate edit mode, and focus on saveAsNew", fakeAsync(() => {
      fixture.detectChanges();
      spyOn(component, "focusNameInput").and.callThrough();
      component.editingEvent = {
        entity_id: "evt_1",
        name: "Grand Prix",
        description: "",
        auto_advance_time: 0,
        races: [{ raceId: "r1", maxDrivers: 0 }],
      };

      component.saveAsNew();
      tick(200);

      expect(mockDataService.createEvent).toHaveBeenCalledWith(
        jasmine.objectContaining({ name: "Grand Prix_1" }),
      );
      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should prompt confirmation and delete event on onDeleteEvent", fakeAsync(() => {
      fixture.detectChanges();
      const evt2: Event = {
        entity_id: "evt_2",
        name: "Second Event",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      component.existingEvents.push(evt2);
      component.updateEventSelectItems();

      component.onDeleteEvent();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);

      expect(mockDataService.deleteEvent).toHaveBeenCalledWith("evt_1");
      expect(
        component.existingEvents.find((e) => e.entity_id === "evt_1"),
      ).toBeUndefined();
      expect(component.selectedEventId).toBe("evt_2");
    }));

    it("should auto-select next event in alphabetical order, or previous if last was deleted", fakeAsync(() => {
      const evtA: Event = {
        entity_id: "evt_1",
        name: "Event A",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      const evtB: Event = {
        entity_id: "evt_2",
        name: "Event B",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      const evtC: Event = {
        entity_id: "evt_3",
        name: "Event C",
        description: "",
        auto_advance_time: 0,
        races: [],
      };

      component.existingEvents = [evtA, evtB, evtC];
      component.selectEvent(evtB);
      mockDataService.deleteEvent.and.returnValue(of({ success: true }));

      // Delete B -> C is selected
      component.onDeleteEvent();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);
      expect(mockDataService.deleteEvent).toHaveBeenCalledWith("evt_2");
      expect(component.selectedEventId).toBe("evt_3");
      expect(component.editingEvent?.name).toBe("Event C");

      // Delete C -> A is selected
      component.onDeleteEvent();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);
      expect(mockDataService.deleteEvent).toHaveBeenCalledWith("evt_3");
      expect(component.selectedEventId).toBe("evt_1");
      expect(component.editingEvent?.name).toBe("Event A");
    }));

    it("should cancel delete event when onCancelDelete is called", () => {
      component.editingEvent = {
        entity_id: "evt_1",
        name: "Event A",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      component.onDeleteEvent();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onCancelDelete();
      expect(component.showDeleteConfirm).toBeFalse();
      expect(mockDataService.deleteEvent).not.toHaveBeenCalled();
    });

    it("should start new event if last remaining event is deleted", fakeAsync(() => {
      fixture.detectChanges();
      mockDataService.deleteEvent.and.returnValue(of({ success: true }));
      spyOn(component, "startNewEvent").and.callThrough();

      component.existingEvents = [
        {
          entity_id: "evt_1",
          name: "Only Event",
          description: "",
          auto_advance_time: 0,
          races: [],
        },
      ];
      component.editingEvent = { ...component.existingEvents[0] };

      component.onDeleteEvent();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);

      expect(mockDataService.deleteEvent).toHaveBeenCalledWith("evt_1");
      expect(component.startNewEvent).toHaveBeenCalled();
    }));

    it("should disable keyboard undo/redo in read-only mode, and enable in edit mode", () => {
      const evt: Event = {
        entity_id: "evt_1",
        name: "Original Event",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      component.editingEvent = { ...evt };
      component.undoManager.initialize(component.editingEvent);
      component.isEditMode = true;

      component.editingEvent.name = "Modified Event";
      component.undoManager.captureState();
      expect(component.undoManager.canUndo()).toBeTrue();

      // Read-only mode
      component.isEditMode = false;

      // Keydown does nothing in read-only mode
      const zEvent = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
      component.handleKeyboardEvent(zEvent);
      expect(component.editingEvent.name).toBe("Modified Event");

      // Re-enter edit mode: undo is restored via keydown
      component.isEditMode = true;
      component.handleKeyboardEvent(zEvent);
      expect(component.editingEvent.name).toBe("Original Event");

      // Redo via keydown Ctrl+Y
      const yEvent = new KeyboardEvent("keydown", { key: "y", ctrlKey: true });
      component.handleKeyboardEvent(yEvent);
      expect(component.editingEvent.name).toBe("Modified Event");
    });

    it("should switch event without re-fetching data when selected via onSelectEventById", () => {
      const router = TestBed.inject(Router);
      const route = TestBed.inject(ActivatedRoute);
      const event2: Event = {
        entity_id: "evt_2",
        name: "Event Two",
        description: "",
        auto_advance_time: 0,
        races: [],
      };
      component.existingEvents = [component.editingEvent, event2];
      component.isEditMode = false;
      spyOn(component, "loadData").and.callThrough();

      component.onSelectEventById("evt_2");

      expect(component.selectedEventId).toBe("evt_2");
      expect(component.editingEvent?.name).toBe("Event Two");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: route,
        queryParams: { id: "evt_2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
      expect(component.loadData).not.toHaveBeenCalled();
    });

    it("provides searchable options for event settings and races", () => {
      expect(component.nav.options.map((o) => o.id)).toEqual([
        "event-description",
        "event-auto-advance",
        "event-race-list",
        "btn-add-race",
      ]);
    });
  });
});
