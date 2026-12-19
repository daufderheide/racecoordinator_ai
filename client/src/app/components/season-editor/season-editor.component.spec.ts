import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, input, NO_ERRORS_SCHEMA, output } from "@angular/core";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { FormsModule } from "@angular/forms";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, convertToParamMap, Router } from "@angular/router";
import { of, Subject, throwError } from "rxjs";
import { EntityOverviewComponent } from "@app/components/shared/entity-overview/entity-overview.component";
import { DataService } from "@app/data.service";
import { Season } from "@app/models/season";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  EloRankingsService,
  SeasonDriverRating,
} from "@app/services/elo-rankings.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { TranslationService } from "@app/services/translation.service";
import { GuideStepTestHelper } from "@app/testing/guide-step-test.helper";
import {
  mockLoggerService,
  mockTranslationService,
} from "@app/testing/unit-test-mocks";

import { SeasonEditorComponent } from "./season-editor.component";
import {
  buildRaceRecordFromHistory,
  calculateDriverHeatPointsMap,
} from "./season-editor.utils";
import { SeasonEditorHarness } from "./testing/season-editor.harness";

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
  back = output<void>();
  overview = output<void>();
}

@Component({
  standalone: true,
  selector: "app-confirmation-modal",
  template: `
    @if (visible()) {
      <button id="btn-confirm-test" (click)="confirm.emit()">Confirm</button>
      <button id="btn-cancel-test" (click)="cancel.emit()">Cancel</button>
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

describe("SeasonEditorComponent", () => {
  let component: SeasonEditorComponent;
  let fixture: ComponentFixture<SeasonEditorComponent>;

  beforeEach(async () => {
    const mockDataService = {
      getSeasons: () => of([]),
      getRaceHistory: () => of([]),
      getAllFinishedRaceHistory: () => of([]),
      createSeason: (s: any) => of({ ...s, entity_id: "s1" }),
      updateSeason: (id: string, s: any) => of({ ...s, entity_id: id }),
      deleteSeason: (_id: string) => of({}),
      previewRacePackage: (_file: any) =>
        of({
          temp_package_token: "tok-season",
          duplicate_race: false,
          manifest: { race_name: "Imported Race" } as any,
          driver_mappings: [],
        }),
      commitRacePackage: (_req: any) =>
        of({
          success: true,
          imported_race_id: "imp-1",
          race_name: "Imported Race",
          driver_count: 2,
          drivers_created: 1,
          drivers_linked: 1,
        }),
      getDrivers: () => of([]),
    };

    const mockNavigationService = {
      getLastEditedId: (_type: string) => null,
      setLastEditedId: (_type: string, _id: string) => {},
      clearLastEditedId: (_type: string) => {},
    };

    const mockEloRankingsService = {
      getSeasonRatings: jasmine
        .createSpy("getSeasonRatings")
        .and.returnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [
        SeasonEditorComponent,
        FormsModule,
        TranslatePipe,
        LocalDatePipe,
        DatePipe,
        DecimalPipe,
      ],
      providers: [
        { provide: DataService, useValue: mockDataService },
        {
          provide: TranslationService,
          useValue: {
            ...mockTranslationService,
            translate: jasmine
              .createSpy("translate")
              .and.callFake((key: string) => {
                if (key === "SM_DEFAULT_SEASON_NAME") return "New Season";
                return mockTranslationService.translate(key);
              }),
          },
        },
        { provide: LoggerService, useValue: mockLoggerService },
        { provide: NavigationService, useValue: mockNavigationService },
        { provide: EloRankingsService, useValue: mockEloRankingsService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParams: {} } },
        },
        {
          provide: Router,
          useValue: { navigate: jasmine.createSpy("navigate") },
        },
      ],
    })
      .overrideComponent(SeasonEditorComponent, {
        set: {
          imports: [
            MockEditorTitleComponent,
            MockConfirmationModalComponent,
            EntityOverviewComponent,
            TranslatePipe,
            LocalDatePipe,
            FormsModule,
            DatePipe,
            DecimalPipe,
          ],
          schemas: [NO_ERRORS_SCHEMA],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(SeasonEditorComponent);
    component = fixture.componentInstance;
    // Opened without an id the editor starts on the overview of all seasons.
    // These tests are about the editor page; the overview has its own below.
    component.overview.show = false;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  describe("overview", () => {
    const title = (f: ComponentFixture<SeasonEditorComponent>) =>
      f.debugElement.query(By.directive(MockEditorTitleComponent))
        .componentInstance as MockEditorTitleComponent;

    const seasons: Season[] = [
      {
        entity_id: "s1",
        name: "Winter",
        drops: 1,
        races: [
          {
            race_id: "r1",
            race_name: "Round 1",
            timestamp: 100,
            driver_results: [
              {
                driver_id: "d1",
                driver_name: "Ann",
                overall_rank: 1,
                overall_points: 10,
                heat_points: 0,
                total_points: 10,
              },
            ],
          },
        ],
      },
      { entity_id: "s2", name: "Summer", drops: 0, races: [] },
    ];

    function open(
      params: Record<string, string>,
    ): ComponentFixture<SeasonEditorComponent> {
      const route = TestBed.inject(ActivatedRoute) as any;
      route.snapshot.queryParamMap = convertToParamMap(params);
      spyOn(TestBed.inject(DataService), "getSeasons").and.returnValue(
        of(JSON.parse(JSON.stringify(seasons))),
      );
      const f = TestBed.createComponent(SeasonEditorComponent);
      f.detectChanges();
      return f;
    }

    it("opens on a card per season without an id", () => {
      const f = open({});
      const c = f.componentInstance;
      expect(c.overview.show).toBeTrue();
      const el: HTMLElement = f.nativeElement;
      expect(el.querySelector("app-entity-overview")).not.toBeNull();
      expect(el.querySelector(".content-split")).toBeNull();
      expect(title(f).overviewKey()).toBe("");
      expect(title(f).showItemNav()).toBeFalse();
      expect(title(f).showEdit()).toBeFalse();
      expect(el.querySelector("#season-elo-explorer-btn")).toBeNull();
      const cards = c.overview.cards();
      expect(cards.map((x) => x.id)).toEqual(["s1", "s2"]);
      expect(cards[0].icon).toBe("emoji_events");
      expect(cards[0].stats.map((x) => x.value)).toEqual(["1", "1"]);
      f.destroy();
    });

    it("a card opens that season in the editor", () => {
      const f = open({});
      const c = f.componentInstance;
      const other = c.selectedSeasonId === "s1" ? "s2" : "s1";
      (
        f.nativeElement.querySelector(
          `[data-testid='overview-card-${other}']`,
        ) as HTMLButtonElement
      ).click();
      f.detectChanges();
      expect(c.overview.show).toBeFalse();
      expect(c.editingSeason.entity_id).toBe(other);
      expect(title(f).overviewKey()).toBe("OV_BACK_SEASONS");
      expect(f.nativeElement.querySelector(".content-split")).not.toBeNull();
      f.destroy();
    });

    it("opens straight on the season given by ?id= (Race Day setup Edit)", () => {
      const f = open({
        id: "s2",
        from: "raceday-setup",
        returnUrl: "/raceday-setup",
      });
      const c = f.componentInstance;
      expect(c.overview.show).toBeFalse();
      expect(c.editingSeason.entity_id).toBe("s2");
      expect(title(f).overviewKey()).toBe("OV_BACK_SEASONS");
      c.isEditMode = true;
      f.detectChanges();
      expect(title(f).disabledOverview()).toBeTrue();
      c.isEditMode = false;
      f.detectChanges();
      title(f).overview.emit();
      f.detectChanges();
      expect(c.overview.show).toBeTrue();
      f.destroy();
    });

    it("New season starts a new season in the editor", () => {
      const f = open({});
      const c = f.componentInstance;
      spyOn(c, "onAddNewSeason");
      (f.nativeElement.querySelector("#overview-new") as HTMLElement).click();
      expect(c.onAddNewSeason).toHaveBeenCalled();
      expect(c.overview.show).toBeFalse();
      f.destroy();
    });
  });

  it("should configure editor title with SE_TITLE and update itemName reactively", () => {
    const editorTitle = fixture.debugElement.query(
      By.directive(MockEditorTitleComponent),
    );
    expect(editorTitle).toBeTruthy();
    expect(editorTitle.componentInstance.titleKey()).toBe("SE_TITLE");
    expect(editorTitle.componentInstance.itemName()).toBe(
      component.editingSeason.name,
    );

    component.editingSeason.name = "Updated Championship";
    fixture.detectChanges();
    expect(editorTitle.componentInstance.itemName()).toBe(
      "Updated Championship",
    );
  });

  it("should auto-save season on state commit if valid and reset hasChanges() to false", () => {
    const dataService = TestBed.inject(DataService);
    const router = TestBed.inject(Router);
    (router.navigate as jasmine.Spy).calls.reset();
    spyOn(dataService, "createSeason").and.callThrough();

    component.editingSeason = {
      name: "New Auto-Saved Season",
      drops: 2,
      races: [],
    };
    component.captureState();

    expect(dataService.createSeason).toHaveBeenCalled();
    expect(component.hasChanges()).toBeFalse();
    expect(component.isDirty).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: jasmine.anything(),
      queryParams: { id: "s1" },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  });

  it("should navigate with replaceUrl: true when auto-saving a new season to prevent duplicate browser history entries", () => {
    const dataService = TestBed.inject(DataService);
    const router = TestBed.inject(Router);
    (router.navigate as jasmine.Spy).calls.reset();
    spyOn(dataService, "createSeason").and.returnValue(
      of({
        entity_id: "new_s_999",
        name: "New Season Saved",
        drops: 0,
        races: [],
      }),
    );

    component.editingSeason = {
      name: "New Season Saved",
      drops: 0,
      races: [],
    };
    component.autoSaveSeason();

    expect(dataService.createSeason).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: jasmine.anything(),
      queryParams: { id: "new_s_999" },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  });

  it("should not trigger URL navigation when auto-saving an existing season", () => {
    const dataService = TestBed.inject(DataService);
    const router = TestBed.inject(Router);
    (router.navigate as jasmine.Spy).calls.reset();
    spyOn(dataService, "updateSeason").and.returnValue(
      of({
        entity_id: "existing_s_123",
        name: "Updated Season",
        drops: 1,
        races: [],
      }),
    );

    component.editingSeason = {
      entity_id: "existing_s_123",
      name: "Updated Season",
      drops: 1,
      races: [],
    };
    component.autoSaveSeason();

    expect(dataService.updateSeason).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("should preserve trailing whitespace in season name and not clobber editingSeason on autoSave", () => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "updateSeason").and.returnValue(
      of({
        entity_id: "s1",
        name: "Winter Championship ",
        drops: 0,
        races: [],
      }),
    );

    component.editingSeason = {
      entity_id: "s1",
      name: "Winter Championship ",
      drops: 0,
      races: [],
    };

    component.autoSaveSeason();

    expect(dataService.updateSeason).toHaveBeenCalledWith(
      "s1",
      jasmine.objectContaining({ name: "Winter Championship " }),
    );
    expect(component.editingSeason.name).toBe("Winter Championship ");
  });

  it("should handle onInputFocus, onInputChange, and onInputBlur via undoManager", fakeAsync(() => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "updateSeason").and.callThrough();

    component.editingSeason.entity_id = "s1";
    component.onInputFocus();
    component.editingSeason.name = "Season Typing ";
    component.onInputChange();

    // Debounced - should not have committed yet
    tick(50);
    expect(dataService.updateSeason).not.toHaveBeenCalled();

    // On blur - commits immediately
    component.onInputBlur();
    expect(dataService.updateSeason).toHaveBeenCalledWith(
      "s1",
      jasmine.objectContaining({ name: "Season Typing " }),
    );
    expect(component.editingSeason.name).toBe("Season Typing ");
  }));

  it("should handle confirmDiscard modal confirm event via template binding", async () => {
    const promise = component.confirmDiscard();
    fixture.detectChanges();

    expect(component.showDiscardConfirm).toBeTrue();

    const confirmBtn = fixture.debugElement.query(By.css("#btn-confirm-test"));
    expect(confirmBtn).toBeTruthy();
    confirmBtn.nativeElement.click();
    fixture.detectChanges();

    const result = await promise;
    expect(result).toBeTrue();
    expect(component.showDiscardConfirm).toBeFalse();
    expect(component.isNavigationApproved).toBeTrue();
  });

  it("should handle confirmDiscard modal cancel event via template binding", async () => {
    const promise = component.confirmDiscard();
    fixture.detectChanges();

    expect(component.showDiscardConfirm).toBeTrue();

    const cancelBtn = fixture.debugElement.query(By.css("#btn-cancel-test"));
    expect(cancelBtn).toBeTruthy();
    cancelBtn.nativeElement.click();
    fixture.detectChanges();

    const result = await promise;
    expect(result).toBeFalse();
    expect(component.showDiscardConfirm).toBeFalse();
    expect(component.isNavigationApproved).toBeFalse();
  });

  it("should identify reasons why season changes could not be saved", () => {
    component.editingSeason = {
      entity_id: "s1",
      name: "Season 1",
      drops: 1,
    } as any;
    component.existingSeasons = [
      { entity_id: "s1", name: "Season 1" } as any,
      { entity_id: "s2", name: "Existing Season" } as any,
    ];

    // Empty name
    component.editingSeason.name = "";
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_SEASON_NAME_EMPTY",
    );

    // Duplicate name
    component.editingSeason.name = "Existing Season";
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_SEASON_NAME_DUPLICATE",
    );

    // Invalid drops
    component.editingSeason.name = "Unique Season";
    component.editingSeason.drops = -1;
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_SEASON_DROPS_INVALID",
    );
    component.editingSeason.drops = 0;

    // Saving
    component.isSaving = true;
    expect(component.getUnsavedReasons()).toContain("DISCARD_REASON_SAVING");
    component.isSaving = false;

    // Exit too quickly
    spyOnProperty(component, "isDirty", "get").and.returnValue(true);
    expect(component.getUnsavedReasons()).toContain(
      "DISCARD_REASON_EXIT_TOO_QUICKLY",
    );

    // Formatted discard message
    expect(component.discardMessage).toContain("•");
  });

  it("should generate unique default name for new season", () => {
    expect(component.editingSeason.name).toBe("New Season");
  });

  it("should recalculate standings when races are added or removed", () => {
    const mockRace = {
      race_id: "r1",
      race_name: "Grand Prix 1",
      timestamp: Date.now(),
      driver_results: [
        {
          driver_id: "d1",
          driver_name: "Speedy",
          overall_rank: 1,
          overall_points: 10,
          heat_points: 5,
          total_points: 15,
        },
        {
          driver_id: "d2",
          driver_name: "Racer",
          overall_rank: 2,
          overall_points: 8,
          heat_points: 3,
          total_points: 11,
        },
      ],
    };

    component.editingSeason.races = [mockRace];
    component.calculateStandings();

    expect(component.standings.length).toBe(2);
    expect(component.standings[0].driver_name).toBe("Speedy");
    expect(component.standings[0].net_points).toBe(15);
    expect(component.standings[0].dropped_points).toBe(0);
    expect(component.standings[0].gross_points).toBe(15);
    expect(component.standings[1].driver_name).toBe("Racer");
    expect(component.standings[1].net_points).toBe(11);
    expect(component.standings[1].dropped_points).toBe(0);
    expect(component.standings[1].gross_points).toBe(11);

    // Remove race and recalculate
    component.removeRaceFromSeason(0);
    expect(component.editingSeason.races.length).toBe(0);
    expect(component.standings.length).toBe(0);
  });

  it("should calculate dropped points correctly when season drops is greater than 0", () => {
    component.editingSeason = {
      name: "Season With Drops",
      drops: 1,
      races: [
        {
          race_id: "r1",
          race_name: "Race 1",
          timestamp: 1000,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Speedy",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 0,
              total_points: 25,
            },
          ],
        },
        {
          race_id: "r2",
          race_name: "Race 2",
          timestamp: 2000,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Speedy",
              overall_rank: 2,
              overall_points: 10,
              heat_points: 0,
              total_points: 10,
            },
          ],
        },
      ],
    };

    component.calculateStandings();

    expect(component.standings.length).toBe(1);
    expect(component.standings[0].driver_name).toBe("Speedy");
    expect(component.standings[0].gross_points).toBe(35);
    expect(component.standings[0].dropped_points).toBe(10);
    expect(component.standings[0].net_points).toBe(25);
    expect(component.getDroppedPoints(component.standings[0])).toBe(10);
    expect(
      component.getDroppedPoints({
        driver_id: "d9",
        driver_name: "Fallback",
        net_points: 20,
        gross_points: 30,
        races_run: 2,
      }),
    ).toBe(10);
  });

  it("should open add race modal, sort available finished races most recent to oldest, and add selected race", () => {
    component.existingSeasons = [
      {
        name: "Past Season",
        drops: 0,
        races: [
          {
            race_id: "r101",
            race_name: "Older Race",
            timestamp: 1000,
            driver_results: [],
          },
          {
            race_id: "r102",
            race_name: "Newer Race",
            timestamp: 5000,
            driver_results: [],
          },
        ],
      },
    ];

    component.openAddRaceModal();
    expect(component.showAddRaceModal).toBeTrue();
    expect(component.availableFinishedRaces.length).toBe(2);
    expect(component.availableFinishedRaces[0].race_name).toBe("Newer Race");
    expect(component.availableFinishedRaces[1].race_name).toBe("Older Race");

    // Select and add race
    component.selectedRaceToAddId = "r102_5000";
    component.addRaceToSeason();

    expect(component.editingSeason.races?.length).toBe(1);
    expect(component.editingSeason.races?.[0].race_name).toBe("Newer Race");
    expect(component.showAddRaceModal).toBeFalse();
  });

  it("should toggle race expander state", () => {
    expect(component.isRaceExpanded("r1")).toBeFalse();
    component.toggleRaceExpanded("r1");
    expect(component.isRaceExpanded("r1")).toBeTrue();
    component.toggleRaceExpanded("r1");
    expect(component.isRaceExpanded("r1")).toBeFalse();
  });

  it("should tag demo races with is_demo: true when loading race history", () => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([
        {
          original_entity_id: "demo_1",
          timestamp: 9000,
          demo: true,
          model: { name: "Demo Grand Prix" },
          drivers: [],
        },
      ]),
    );

    component.openAddRaceModal();

    expect(component.availableFinishedRaces.length).toBe(1);
    expect(component.availableFinishedRaces[0].is_demo).toBeTrue();
    expect(component.availableFinishedRaces[0].race_name).toBe(
      "Demo Grand Prix",
    );
  });

  it("should filter out races that are part of an event from the available races dialog", () => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([
        {
          original_entity_id: "race_in_event_1",
          timestamp: 10000,
          is_event_race: true,
          event_id: "evt_summer",
          model: { name: "Heat 1 of Summer Event" },
          drivers: [],
        },
        {
          original_entity_id: "standalone_race_1",
          timestamp: 20000,
          is_event_race: false,
          model: { name: "Standalone Grand Prix" },
          drivers: [],
        },
      ]),
    );

    component.openAddRaceModal();

    expect(component.availableFinishedRaces.length).toBe(1);
    expect(component.availableFinishedRaces[0].race_id).toBe(
      "standalone_race_1",
    );
  });

  it("should include finished events (both demo and non-demo) in the available races dialog if not added yet", () => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([
        {
          original_entity_id: "event_prod_1",
          timestamp: 30000,
          is_event_summary: true,
          is_demo: false,
          model: { name: "2026 Official Championship Event" },
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Dave",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 0,
              total_points: 25,
            },
          ],
        },
        {
          original_entity_id: "event_demo_1",
          timestamp: 40000,
          is_event_summary: true,
          is_demo: true,
          model: { name: "2026 Demo Cup Event" },
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Dave",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 0,
              total_points: 25,
            },
          ],
        },
      ]),
    );

    component.openAddRaceModal();

    expect(component.availableFinishedRaces.length).toBe(2);
    expect(
      component.availableFinishedRaces.some(
        (r) =>
          r.race_name === "2026 Official Championship Event" &&
          !r.is_demo &&
          r.is_event,
      ),
    ).toBeTrue();
    expect(
      component.availableFinishedRaces.some(
        (r) => r.race_name === "2026 Demo Cup Event" && r.is_demo && r.is_event,
      ),
    ).toBeTrue();
  });

  it("should exclude finished events if they have already been added to the season", () => {
    component.editingSeason.races = [
      {
        race_id: "event_prod_1",
        race_name: "2026 Official Championship Event",
        timestamp: 30000,
        driver_results: [],
      },
    ];

    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([
        {
          original_entity_id: "event_prod_1",
          timestamp: 30000,
          is_event_summary: true,
          model: { name: "2026 Official Championship Event" },
          driver_results: [],
        },
      ]),
    );

    component.openAddRaceModal();

    expect(component.availableFinishedRaces.length).toBe(0);
  });

  it("should exclude finished races if they are already added to the season, even when race_id differs but timestamp matches", () => {
    component.editingSeason.races = [
      {
        race_id: "1",
        race_name: "Sunday Sprint",
        timestamp: 1700000000000,
        driver_results: [],
      },
    ];

    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([
        {
          original_entity_id: "race_hist_abc",
          timestamp: 1700000000000,
          model: { name: "Sunday Sprint" },
          driver_results: [],
        },
      ]),
    );

    component.openAddRaceModal();

    expect(component.availableFinishedRaces.length).toBe(0);
  });

  it("should keep remaining finished runs of the same race template available when one run is added to the season", () => {
    // 3 runs of the same race template (same original_entity_id, distinct timestamps)
    const run1 = {
      original_entity_id: "race_template_1",
      timestamp: 1000,
      model: { name: "Club Sprint" },
      driver_results: [],
    };
    const run2 = {
      original_entity_id: "race_template_1",
      timestamp: 2000,
      model: { name: "Club Sprint" },
      driver_results: [],
    };
    const run3 = {
      original_entity_id: "race_template_1",
      timestamp: 3000,
      model: { name: "Club Sprint" },
      driver_results: [],
    };

    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([run1, run2, run3]),
    );

    // Initial state: season has no races
    component.editingSeason.races = [];
    component.openAddRaceModal();

    // All 3 runs should initially be available
    expect(component.availableFinishedRaces.length).toBe(3);

    // Add run 1 to the season
    component.addRaceToSeason(component.availableFinishedRaces[2]); // timestamp 1000
    expect(component.editingSeason.races.length).toBe(1);
    expect(component.editingSeason.races[0].timestamp).toBe(1000);

    // Open modal again: run 2 and run 3 must still be available (not filtered out by race_id)
    component.openAddRaceModal();
    expect(component.availableFinishedRaces.length).toBe(2);
    expect(
      component.availableFinishedRaces.some((r) => r.timestamp === 2000),
    ).toBeTrue();
    expect(
      component.availableFinishedRaces.some((r) => r.timestamp === 3000),
    ).toBeTrue();

    // Add run 2 to the season
    component.addRaceToSeason(
      component.availableFinishedRaces.find((r) => r.timestamp === 2000),
    );
    expect(component.editingSeason.races.length).toBe(2);

    // Open modal again: only run 3 should remain
    component.openAddRaceModal();
    expect(component.availableFinishedRaces.length).toBe(1);
    expect(component.availableFinishedRaces[0].timestamp).toBe(3000);
  });

  it("should toggle race expanders independently when multiple runs share the same race_id", () => {
    const race1 = {
      race_id: "race_template_1",
      race_name: "Club Sprint",
      timestamp: 1000,
      driver_results: [],
    };
    const race2 = {
      race_id: "race_template_1",
      race_name: "Club Sprint",
      timestamp: 2000,
      driver_results: [],
    };
    component.editingSeason.races = [race1, race2];

    expect(component.isRaceExpanded(race1, 0)).toBeFalse();
    expect(component.isRaceExpanded(race2, 1)).toBeFalse();

    component.toggleRaceExpanded(race1, 0);
    expect(component.isRaceExpanded(race1, 0)).toBeTrue();
    expect(component.isRaceExpanded(race2, 1)).toBeFalse();

    component.toggleRaceExpanded(race2, 1);
    expect(component.isRaceExpanded(race1, 0)).toBeTrue();
    expect(component.isRaceExpanded(race2, 1)).toBeTrue();

    component.toggleRaceExpanded(race1, 0);
    expect(component.isRaceExpanded(race1, 0)).toBeFalse();
    expect(component.isRaceExpanded(race2, 1)).toBeTrue();
  });

  it("should render modal-race-list with title attribute on race item names when add finished race modal is open", () => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of([
        {
          original_entity_id: "r_test_1",
          timestamp: 10000,
          model: { name: "Test Grand Prix With Long Title" },
          drivers: [],
        },
      ]),
    );

    component.openAddRaceModal();
    fixture.detectChanges();

    const listEl = fixture.nativeElement.querySelector(".modal-race-list");
    expect(listEl).toBeTruthy();

    const nameEl = fixture.nativeElement.querySelector(".race-item-name");
    expect(nameEl).toBeTruthy();
    expect(nameEl.getAttribute("title")).toBe(
      "Test Grand Prix With Long Title",
    );
    expect(nameEl.textContent.trim()).toBe("Test Grand Prix With Long Title");
  });

  it("should have password manager ignore attributes on season name input field", () => {
    const inputEl = fixture.nativeElement.querySelector("#season-name");
    expect(inputEl).toBeTruthy();
    expect(inputEl.getAttribute("data-dashlane-ignore")).toBe("true");
    expect(inputEl.getAttribute("data-1p-ignore")).toBe("true");
    expect(inputEl.getAttribute("data-lpignore")).toBe("true");
    expect(inputEl.getAttribute("data-bwignore")).toBe("true");
    expect(inputEl.getAttribute("data-form-type")).toBe("other");
    expect(inputEl.getAttribute("autocomplete")).toBe("off");
  });

  it("should duplicate season including races run within the season when saveAsNew is called", () => {
    const dataService = TestBed.inject(DataService);
    spyOn(dataService, "createSeason").and.callFake((s: any) =>
      of({ ...s, entity_id: "duplicated_season_id" }),
    );

    component.editingSeason = {
      entity_id: "orig_1",
      name: "Championship 2026",
      drops: 1,
      races: [
        {
          race_id: "r1",
          race_name: "Race 1",
          timestamp: 10000,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Speedy",
              overall_rank: 1,
              overall_points: 10,
              heat_points: 5,
              total_points: 15,
            },
          ],
        },
      ],
    };

    component.saveAsNew();

    expect(dataService.createSeason).toHaveBeenCalled();
    const createdPayload = (
      dataService.createSeason as jasmine.Spy
    ).calls.mostRecent().args[0];
    expect(createdPayload.entity_id).toBeUndefined();
    expect(createdPayload.name).toBe("Championship 2026_1");
    expect(createdPayload.drops).toBe(1);
    expect(createdPayload.races.length).toBe(1);
    expect(createdPayload.races[0].race_name).toBe("Race 1");
    expect(createdPayload.races[0].driver_results.length).toBe(1);
    expect(component.editingSeason.entity_id).toBe("duplicated_season_id");
    expect(component.standings.length).toBe(1);
  });

  it("should set last edited season ID in NavigationService when canceling", () => {
    const navService = TestBed.inject(NavigationService);
    spyOn(navService, "setLastEditedId");

    component.editingSeason = {
      entity_id: "season_123",
      name: "Winter 2026",
      drops: 0,
    };
    component.onCancel();

    expect(navService.setLastEditedId).toHaveBeenCalledWith(
      "season",
      "season_123",
    );
  });

  it("should set last edited season ID in NavigationService when saving", () => {
    const navService = TestBed.inject(NavigationService);
    spyOn(navService, "setLastEditedId");

    component.editingSeason = {
      entity_id: "season_456",
      name: "Spring 2026",
      drops: 1,
    };
    component.onSave();

    expect(navService.setLastEditedId).toHaveBeenCalledWith(
      "season",
      "season_456",
    );
  });

  it("should navigate to /raceday-setup with skipIntro when canceling if from raceday-setup", () => {
    sessionStorage.clear();
    const router = TestBed.inject(Router);
    const route = TestBed.inject(ActivatedRoute);
    (route.snapshot.queryParams as any) = {
      from: "raceday-setup",
      returnUrl: "/raceday-setup",
    };

    component.editingSeason = {
      entity_id: "season_123",
      name: "Winter 2026",
      drops: 0,
    };
    component.onCancel();

    expect(sessionStorage.getItem("skipIntro")).toBe("true");
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"], {
      queryParams: { skipIntro: "true" },
    });
  });

  it("should delegate onBack to onCancel", () => {
    spyOn(component, "onCancel");
    component.onBack();
    expect(component.onCancel).toHaveBeenCalled();
  });

  it("should navigate to /raceday-setup with skipIntro when saving if from raceday-setup", () => {
    sessionStorage.clear();
    const router = TestBed.inject(Router);
    const route = TestBed.inject(ActivatedRoute);
    (route.snapshot.queryParams as any) = {
      from: "raceday-setup",
      returnUrl: "/raceday-setup",
    };

    component.editingSeason = {
      entity_id: "season_123",
      name: "Winter 2026",
      drops: 0,
    };
    component.onSave();

    expect(sessionStorage.getItem("skipIntro")).toBe("true");
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"], {
      queryParams: { skipIntro: "true" },
    });
  });

  it("should interact via SeasonEditorHarness", async () => {
    component.isLoading = false;
    component.editingSeason = {
      entity_id: "s100",
      name: "Autumn Series",
      drops: 2,
    };
    fixture.detectChanges();

    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      SeasonEditorHarness,
    );

    const name = await harness.getName();
    expect(name).toBe("Autumn Series");

    const drops = await harness.getDrops();
    expect(drops).toBe(2);

    await harness.setName("Spring Series");
    expect(component.editingSeason.name).toBe("Spring Series");
  });

  it("should extract statistics.startMillis for SeasonRaceRecord timestamp in buildRaceRecordFromHistory", () => {
    const historyItem = {
      original_entity_id: "race_999",
      model: { name: "Sprint Cup" },
      statistics: {
        startMillis: 1710000000000,
        startTime: "2024-03-09T10:00:00Z",
      },
      id: { timestamp: 1710000120 }, // 2 minutes later
    };

    const record = buildRaceRecordFromHistory(historyItem);
    expect(record.timestamp).toBe(1710000000000);
  });

  it("should fall back to parsing statistics.startTime ISO string if startMillis is absent", () => {
    const isoString = "2024-05-15T14:30:00.000Z";
    const expectedMillis = new Date(isoString).getTime();
    const historyItem = {
      original_entity_id: "race_888",
      model: { name: "Indy Cup" },
      statistics: {
        startTime: isoString,
      },
      id: { timestamp: 1710000120 },
    };

    const record = buildRaceRecordFromHistory(historyItem);
    expect(record.timestamp).toBe(expectedMillis);
  });

  it("should calculate position points for drivers from season_scoring when driver_results is absent in history item", () => {
    const historyItem = {
      original_entity_id: "race_777",
      model: {
        name: "Formula 1 Cup",
        season_scoring: {
          position_points: [25, 18, 15],
          heat_position_points: [3, 1],
        },
      },
      drivers: [
        { driver: { entity_id: "d1", name: "Driver 1" }, rank: 1 },
        { driver: { entity_id: "d2", name: "Driver 2" }, rank: 2 },
      ],
    };

    const record = buildRaceRecordFromHistory(historyItem);
    expect(record.driver_results.length).toBe(2);
    expect(record.driver_results[0].overall_points).toBe(25);
    expect(record.driver_results[0].total_points).toBe(25);
    expect(record.driver_results[1].overall_points).toBe(18);
    expect(record.driver_results[1].total_points).toBe(18);
  });

  it("should preserve pre-calculated driver_results when present on history item", () => {
    const historyItem = {
      original_entity_id: "race_666",
      model: { name: "Pro Cup" },
      driver_results: [
        {
          driver_id: "d10",
          driver_name: "Pro 10",
          overall_rank: 1,
          overall_points: 30,
          overall_bonus_points: 4,
          heat_points: 5,
          heat_bonus_points: 2,
          total_points: 41,
        },
      ],
    };

    const record = buildRaceRecordFromHistory(historyItem);
    expect(record.driver_results.length).toBe(1);
    expect(record.driver_results[0].driver_id).toBe("d10");
    expect(record.driver_results[0].overall_points).toBe(30);
    expect(record.driver_results[0].overall_bonus_points).toBe(4);
    expect(record.driver_results[0].heat_points).toBe(5);
    expect(record.driver_results[0].heat_bonus_points).toBe(2);
    expect(record.driver_results[0].total_points).toBe(41);
  });

  it("should calculate heat position points map correctly based on heat laps and times", () => {
    const heatPointsList = [5, 3, 1];
    const heats = [
      {
        drivers: [
          { driverId: "d1", laps: [1, 2, 3], totalTime: 15.0 }, // 3 laps, 15.0s -> 1st (5 pts)
          { driverId: "d2", laps: [1, 2, 3], totalTime: 16.5 }, // 3 laps, 16.5s -> 2nd (3 pts)
          { driverId: "d3", laps: [1, 2], totalTime: 12.0 }, // 2 laps -> 3rd (1 pt)
        ],
      },
      {
        drivers: [
          { driver: { entity_id: "d2" }, laps: [1, 2, 3, 4], totalTime: 20.0 }, // 4 laps -> 1st (5 pts)
          { driver: { entity_id: "d1" }, laps: [1, 2], totalTime: 10.0 }, // 2 laps -> 2nd (3 pts)
        ],
      },
    ];

    const heatPointsMap = calculateDriverHeatPointsMap(heats, heatPointsList);
    // d1: 5 (heat 1) + 3 (heat 2) = 8
    expect(heatPointsMap.get("d1")).toBe(8);
    // d2: 3 (heat 1) + 5 (heat 2) = 8
    expect(heatPointsMap.get("d2")).toBe(8);
    // d3: 1 (heat 1) = 1
    expect(heatPointsMap.get("d3")).toBe(1);
  });

  it("should return empty map for invalid heats or empty heat points list in calculateDriverHeatPointsMap", () => {
    expect(calculateDriverHeatPointsMap([], [5, 3]).size).toBe(0);
    expect(calculateDriverHeatPointsMap(null as any, [5, 3]).size).toBe(0);
    expect(calculateDriverHeatPointsMap([{ drivers: [] }], []).size).toBe(0);
  });

  it("should handle race expansion, removal, and add race modal with history filtering", () => {
    const dataService = TestBed.inject(DataService);
    component.editingSeason = {
      name: "Season A",
      drops: 0,
      races: [
        {
          race_id: "r1",
          race_name: "Race 1",
          timestamp: 1000,
          driver_results: [],
        },
      ],
    };

    expect(component.isRaceExpanded("r1")).toBeFalse();
    component.toggleRaceExpanded("r1");
    expect(component.isRaceExpanded("r1")).toBeTrue();
    component.toggleRaceExpanded("r1");
    expect(component.isRaceExpanded("r1")).toBeFalse();

    const mockEvent = {
      stopPropagation: jasmine.createSpy("stopPropagation"),
    } as any;
    component.removeRaceFromSeason(0, mockEvent);
    expect(mockEvent.stopPropagation).toHaveBeenCalled();
    expect(component.editingSeason.races?.length).toBe(0);

    const historyItems = [
      {
        original_entity_id: "event_sum_1",
        is_event_summary: true,
        event_name: "Event Summary",
        driver_results: [],
      },
      {
        original_entity_id: "event_sub_1",
        is_event_race: true,
        event_id: "e1",
        model: { name: "Sub Race" },
      },
      {
        original_entity_id: "race_reg_1",
        model: { name: "Regular Race" },
        driver_results: [],
      },
    ];
    spyOn(dataService, "getAllFinishedRaceHistory").and.returnValue(
      of(historyItems),
    );

    component.openAddRaceModal();
    expect(component.availableFinishedRaces.length).toBeGreaterThan(0);
  });

  it("should format decimal points in standings table to at most 2 decimal places", () => {
    component.editingSeason = {
      name: "Championship 2026",
      drops: 0,
      races: [],
    };
    component.standings = [
      {
        driver_id: "d1",
        driver_name: "Max",
        net_points: 33.333333333333336,
        gross_points: 50.126,
        races_run: 3,
      },
      {
        driver_id: "d2",
        driver_name: "Lewis",
        net_points: 25,
        gross_points: 25.5,
        races_run: 2,
      },
    ];
    fixture.detectChanges();

    const headers = fixture.nativeElement.querySelectorAll(
      ".standings-table thead tr th",
    );
    expect(headers.length).toBe(8);
    expect(headers[0].textContent.trim()).toBe("SM_RANK");
    expect(headers[1].textContent.trim()).toBe("SM_DRIVER");
    expect(headers[2].textContent.trim()).toBe("SM_NET_POINTS");
    expect(headers[3].textContent.trim()).toBe("SM_DROPPED_POINTS");
    expect(headers[4].textContent.trim()).toBe("SM_GROSS_POINTS");
    expect(headers[5].textContent.trim()).toBe("SM_RACES");
    expect(headers[6].textContent.trim()).toBe("SM_ELO_RANK");
    expect(headers[7].textContent.trim()).toBe("SM_ELO_RATING");

    const rows = fixture.nativeElement.querySelectorAll(
      ".standings-table tbody tr",
    );
    expect(rows.length).toBe(2);

    const firstRowCols = rows[0].querySelectorAll("td");
    expect(firstRowCols[2].textContent.trim()).toBe("33.33");
    expect(firstRowCols[3].textContent.trim()).toBe("16.79");
    expect(firstRowCols[4].textContent.trim()).toBe("50.13");
    expect(firstRowCols[6].textContent.trim()).toBe("--");
    expect(firstRowCols[7].textContent.trim()).toBe("--");

    const secondRowCols = rows[1].querySelectorAll("td");
    expect(secondRowCols[2].textContent.trim()).toBe("25");
    expect(secondRowCols[3].textContent.trim()).toBe("0.5");
    expect(secondRowCols[4].textContent.trim()).toBe("25.5");
    expect(secondRowCols[6].textContent.trim()).toBe("--");
    expect(secondRowCols[7].textContent.trim()).toBe("--");
  });

  it("should display season ELO rank and rating for drivers and teams in season summary", () => {
    const eloService = TestBed.inject(EloRankingsService);
    const mockRatings: SeasonDriverRating[] = [
      {
        position: 1,
        kind: "team",
        id: "team1",
        name: "Team Alpha",
        rating: 1532.4,
        races: 2,
        wins: 2,
        last_change: 16.2,
        last_raced: 2000,
      },
      {
        position: 2,
        kind: "driver",
        id: "d1",
        name: "Max",
        rating: 1484.0,
        races: 2,
        wins: 0,
        last_change: -16.0,
        last_raced: 2000,
      },
    ];
    (eloService.getSeasonRatings as jasmine.Spy).and.returnValue(
      of(mockRatings),
    );

    const season: Season = {
      entity_id: "s_elo",
      name: "ELO Season",
      drops: 0,
      races: [
        {
          race_id: "r1",
          race_name: "Race 1",
          timestamp: 2000,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Max",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 5,
              total_points: 30,
            },
            {
              driver_id: "t_team1",
              driver_name: "Team Alpha",
              overall_rank: 2,
              overall_points: 18,
              heat_points: 2,
              total_points: 20,
            },
          ],
        },
      ],
    };

    component.selectSeason(season);
    fixture.detectChanges();

    expect(eloService.getSeasonRatings).toHaveBeenCalledWith(
      jasmine.objectContaining({ entity_id: "s_elo" }),
    );

    const rows = fixture.nativeElement.querySelectorAll(
      ".standings-table tbody tr",
    );
    expect(rows.length).toBe(2);

    // Max is 1st in points, #2 in season ELO (1484.0)
    const maxCols = rows[0].querySelectorAll("td");
    expect(maxCols[1].textContent.trim()).toBe("Max");
    expect(maxCols[6].textContent.trim()).toBe("#2");
    expect(maxCols[7].textContent.trim()).toBe("1484.0");

    // Team Alpha is 2nd in points, #1 in season ELO (1532.4)
    const teamCols = rows[1].querySelectorAll("td");
    expect(teamCols[1].textContent.trim()).toBe("Team Alpha");
    expect(teamCols[6].textContent.trim()).toBe("#1");
    expect(teamCols[7].textContent.trim()).toBe("1532.4");
  });

  it("should refresh season ELO when races are added or removed and ignore stale responses", () => {
    const eloService = TestBed.inject(EloRankingsService);
    const firstSubject = new Subject<SeasonDriverRating[] | null>();
    const secondSubject = new Subject<SeasonDriverRating[] | null>();
    const spy = eloService.getSeasonRatings as jasmine.Spy;
    spy.and.returnValues(
      firstSubject.asObservable(),
      secondSubject.asObservable(),
      of([]),
    );

    const seasonA: Season = {
      entity_id: "sA",
      name: "Season A",
      drops: 0,
      races: [
        {
          race_id: "r1",
          race_name: "Race 1",
          timestamp: 1000,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Alice",
              overall_rank: 1,
              overall_points: 25,
              heat_points: 0,
              total_points: 25,
            },
            {
              driver_id: "d2",
              driver_name: "Bob",
              overall_rank: 2,
              overall_points: 18,
              heat_points: 0,
              total_points: 18,
            },
          ],
        },
      ],
    };

    component.selectSeason(seasonA);
    expect(spy.calls.count()).toBe(1);

    // Changing name or drops does not re-fetch ELO because races didn't change
    component.editingSeason.name = "Season A Renamed";
    component.editingSeason.drops = 1;
    component.onInputChange();
    expect(spy.calls.count()).toBe(1);

    // Adding a race triggers a new ELO request
    component.addRaceToSeason({
      race_id: "r2",
      race_name: "Race 2",
      timestamp: 2000,
      driver_results: [
        {
          driver_id: "d2",
          driver_name: "Bob",
          overall_rank: 1,
          overall_points: 25,
          heat_points: 0,
          total_points: 25,
        },
        {
          driver_id: "d1",
          driver_name: "Alice",
          overall_rank: 2,
          overall_points: 18,
          heat_points: 0,
          total_points: 18,
        },
      ],
    });
    expect(spy.calls.count()).toBe(2);

    // Stale first response arrives late -> must be ignored
    firstSubject.next([
      {
        position: 1,
        kind: "driver",
        id: "d1",
        name: "Alice",
        rating: 1999.0,
        races: 1,
        wins: 1,
        last_change: 0,
        last_raced: 1000,
      },
    ]);
    expect(component.getSeasonElo("d1")).toBeUndefined();

    // Latest response arrives -> applied
    secondSubject.next([
      {
        position: 1,
        kind: "driver",
        id: "d2",
        name: "Bob",
        rating: 1505.3,
        races: 2,
        wins: 1,
        last_change: 5.3,
        last_raced: 2000,
      },
    ]);
    expect(component.getSeasonElo("d2")?.rating).toBe(1505.3);

    // Removing all races clears seasonEloMap without an extra HTTP call
    component.removeRaceFromSeason(1);
    component.removeRaceFromSeason(0);
    expect(component.getSeasonElo("d2")).toBeUndefined();
  });

  it("should format decimal points in race breakdown table to at most 2 decimal places", () => {
    component.editingSeason = {
      name: "Championship 2026",
      drops: 0,
      races: [
        {
          race_id: "r1",
          race_name: "Race 1",
          timestamp: 1000,
          driver_results: [
            {
              driver_id: "d1",
              driver_name: "Max",
              overall_rank: 1,
              overall_points: 25.3333,
              overall_bonus_points: 1.555,
              heat_points: 10.2,
              heat_bonus_points: 0.777,
              total_points: 37.8653,
            },
          ],
        },
      ],
    };
    component.expandedRaceIds.add("r1");
    fixture.detectChanges();

    const breakdownRows = fixture.nativeElement.querySelectorAll(
      ".race-breakdown-table tbody tr",
    );
    expect(breakdownRows.length).toBe(1);

    const cols = breakdownRows[0].querySelectorAll("td");
    expect(cols[2].textContent.trim()).toBe("25.33");
    expect(cols[3].textContent.trim()).toBe("1.56");
    expect(cols[4].textContent.trim()).toBe("10.2");
    expect(cols[5].textContent.trim()).toBe("0.78");
    expect(cols[6].textContent.trim()).toBe("37.87");
  });

  it("should render badges in .season-meta in the Standings card", () => {
    component.editingSeason = {
      name: "Summer Cup 2026",
      drops: 1,
      races: [{ race_id: "r1", is_demo: true } as any],
    };
    component.isLoading = false;
    component.nav.setOpen("season-standings-card", true);
    fixture.detectChanges();

    const infoBar = fixture.nativeElement.querySelector("#season-info-bar");
    const meta = infoBar.querySelector(".season-meta");
    const demoBadge = meta.querySelector(".demo-badge");
    const metaPill = meta.querySelector(".meta-pill");

    expect(demoBadge).toBeTruthy();
    expect(metaPill.textContent).toContain("1");
  });

  describe("Guided Help", () => {
    it("should return complete guided help steps in expected order", () => {
      const steps = component.getHelpSteps();
      expect(steps.length).toBe(7);

      // Step 0: Welcome Step
      expect(steps[0].title).toBe("SE_HELP_WELCOME_TITLE");
      expect(steps[0].content).toBe("SE_HELP_WELCOME_CONTENT");
      expect(steps[0].position).toBe("center");
      expect(steps[0].targetId).toBeUndefined();

      // Step 1: Select Season
      expect(steps[1].targetId).toBe("editor-object-nav");
      expect(steps[1].selector).toBe("#editor-object-nav");
      expect(steps[1].title).toBe("SE_HELP_SELECTOR_TITLE");
      expect(steps[1].position).toBe("bottom");

      // Step 2: Toolbar Actions
      expect(steps[2].targetId).toBe("edit-track-btn");
      expect(steps[2].highlightTargetId).toBe("toolbar-container");
      expect(steps[2].selector).toBe("#edit-track-btn");
      expect(steps[2].highlightSelector).toBe(".toolbar-container");
      expect(steps[2].title).toBe("TOOLBAR_HELP_TITLE");
      expect(steps[2].position).toBe("bottom");

      // Step 3: LHS Panel (Season Configuration)
      expect(steps[3].targetId).toBe("season-config-panel");
      expect(steps[3].selector).toBe("#season-config-panel");
      expect(steps[3].title).toBe("SE_HELP_LHS_TITLE");
      expect(steps[3].position).toBe("right");

      // Step 4: RHS Top Bar (Season Info Bar)
      expect(steps[4].targetId).toBe("season-info-bar");
      expect(steps[4].selector).toBe("#season-info-bar");
      expect(steps[4].title).toBe("SE_HELP_INFO_BAR_TITLE");
      expect(steps[4].position).toBe("bottom");

      // Step 5: Season Standings
      expect(steps[5].targetId).toBe("season-editor-standings");
      expect(steps[5].selector).toBe("#season-editor-standings");
      expect(steps[5].title).toBe("SE_HELP_STANDINGS_TITLE");
      expect(steps[5].position).toBe("left");

      // Step 6: Race Breakdown
      expect(steps[6].targetId).toBe("season-editor-breakdown");
      expect(steps[6].selector).toBe("#season-editor-breakdown");
      expect(steps[6].title).toBe("SE_HELP_BREAKDOWN_TITLE");
      expect(steps[6].position).toBe("left");
    });

    it("should verify that all guide step DOM targets exist in the component DOM", () => {
      component.isLoading = false;
      fixture.detectChanges();
      const steps = component.getHelpSteps();
      GuideStepTestHelper.verifyGuideStepsExistInDom(fixture, steps);
    });
  });

  describe("default name auto-select and focus", () => {
    it("should set defaultSeasonName and focus name input when isNew is true", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "getSeasons").and.returnValue(
        of([{ entity_id: "s1", name: "Season 1", drops: 0, races: [] }]),
      );
      const route = TestBed.inject(ActivatedRoute);
      (route.snapshot.queryParams as any) = { id: "s1", isNew: "true" };
      spyOn(component, "focusNameInput").and.callThrough();

      component.loadData("s1");
      tick(200);

      expect(component.defaultSeasonName).toBe("Season 1");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));

    it("should update defaultSeasonName and focus name input on saveAsNew", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "createSeason").and.returnValue(
        of({ entity_id: "s_new", name: "Season 1_1", drops: 0, races: [] }),
      );
      spyOn(component, "focusNameInput").and.callThrough();
      component.editingSeason = {
        entity_id: "s1",
        name: "Season 1",
        drops: 0,
        races: [],
      };

      component.saveAsNew();
      tick(200);

      expect(component.defaultSeasonName).toBe("Season 1_1");
      expect(component.focusNameInput).toHaveBeenCalled();
    }));
  });

  describe("Unified Editor Architecture & Read-Only vs Edit Mode", () => {
    it("should be in read-only mode by default when loading existing season", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "getSeasons").and.returnValue(
        of([{ entity_id: "s1", name: "Winter 2026", drops: 0, races: [] }]),
      );
      component.loadData("s1");
      tick();
      fixture.detectChanges();
      expect(component.isEditMode).toBeFalse();

      const nameInput = fixture.nativeElement.querySelector("#season-name");
      expect(nameInput.disabled).toBeTrue();

      const dropsInput = fixture.nativeElement.querySelector("#season-drops");
      expect(dropsInput.disabled).toBeTrue();

      const addBtn = fixture.nativeElement.querySelector("#btn-add-race");
      expect(addBtn).toBeNull();

      const removeBtn = fixture.nativeElement.querySelector(".btn-remove-race");
      expect(removeBtn).toBeNull();
    }));

    it("should keep race expanders open/closable even in read-only mode", () => {
      component.isEditMode = false;
      component.editingSeason = {
        entity_id: "s1",
        name: "Winter 2026",
        drops: 0,
        races: [
          {
            race_id: "r1",
            race_name: "Race 1",
            timestamp: 1000,
            driver_results: [
              {
                driver_id: "d1",
                driver_name: "Driver 1",
                overall_rank: 1,
                overall_points: 25,
                heat_points: 0,
                total_points: 25,
              },
            ],
          },
        ],
      };
      fixture.detectChanges();

      const expanderKey = component.getRaceExpanderKey(
        component.editingSeason.races![0],
        0,
      );
      expect(component.isRaceExpanded(expanderKey)).toBeFalse();

      const expanderTitle = fixture.nativeElement.querySelector(
        ".expander-title-bar",
      );
      expect(expanderTitle).toBeTruthy();
      expanderTitle.click();
      fixture.detectChanges();

      expect(
        component.isRaceExpanded(component.editingSeason.races![0], 0),
      ).toBeTrue();
      const breakdownTable = fixture.nativeElement.querySelector(
        ".race-breakdown-table",
      );
      expect(breakdownTable).toBeTruthy();

      // Collapse it back
      expanderTitle.click();
      fixture.detectChanges();
      expect(
        component.isRaceExpanded(component.editingSeason.races![0], 0),
      ).toBeFalse();
    });

    it("should toggle edit mode on, enable inputs, and focus name input", () => {
      component.isEditMode = false;
      fixture.detectChanges();
      spyOn(component, "focusNameInput").and.callThrough();

      component.onToggleEditMode();
      fixture.detectChanges();

      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();

      const nameInput = fixture.nativeElement.querySelector("#season-name");
      expect(nameInput.disabled).toBeFalse();

      const dropsInput = fixture.nativeElement.querySelector("#season-drops");
      expect(dropsInput.disabled).toBeFalse();

      const addBtn = fixture.nativeElement.querySelector("#btn-add-race");
      expect(addBtn).not.toBeNull();
    });

    it("should toggle edit mode off when there are no unsaved changes", () => {
      fixture.detectChanges();
      component.isEditMode = true;
      spyOn(component, "hasChanges").and.returnValue(false);

      component.onToggleEditMode();
      expect(component.isEditMode).toBeFalse();
    });

    it("should select season by id from dropdown when not in edit mode", () => {
      const router = TestBed.inject(Router);
      (router.navigate as jasmine.Spy).calls.reset();
      component.isEditMode = false;
      component.selectedSeasonId = "s1";
      fixture.detectChanges();

      const s2: Season = {
        entity_id: "s2",
        name: "Second Season",
        drops: 0,
        races: [],
      };
      component.existingSeasons.push(s2);
      component.updateSeasonSelectItems();

      component.onSelectSeasonById("s2");
      expect(component.selectedSeasonId).toBe("s2");
      expect(component.editingSeason.name).toBe("Second Season");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: jasmine.any(Object),
        queryParams: { id: "s2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    });

    it("should not switch selection via onSelectSeasonById when in edit mode", () => {
      fixture.detectChanges();
      component.selectedSeasonId = "s1";
      component.isEditMode = true;
      component.onSelectSeasonById("s2");
      expect(component.selectedSeasonId).toBe("s1");
    });

    it("should immediately create season in DB, activate edit mode, and focus on startNewSeason", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "createSeason").and.returnValue(
        of({
          entity_id: "s_new_db",
          name: "New Season",
          drops: 0,
          races: [],
        }),
      );
      fixture.detectChanges();
      spyOn(component, "focusNameInput").and.callThrough();

      component.startNewSeason();
      tick(200);

      expect(dataService.createSeason).toHaveBeenCalled();
      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();
      expect(component.selectedSeasonId).toBe("s_new_db");
    }));

    it("should create duplicate in DB, activate edit mode, and focus on saveAsNew", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "createSeason").and.returnValue(
        of({
          entity_id: "s_copy_db",
          name: "Winter Championship_1",
          drops: 1,
          races: [],
        }),
      );
      fixture.detectChanges();
      spyOn(component, "focusNameInput").and.callThrough();
      component.editingSeason = {
        entity_id: "s1",
        name: "Winter Championship",
        drops: 1,
        races: [],
      };

      component.saveAsNew();
      tick(200);

      expect(dataService.createSeason).toHaveBeenCalledWith(
        jasmine.objectContaining({ name: "Winter Championship_1" }),
      );
      expect(component.isEditMode).toBeTrue();
      expect(component.focusNameInput).toHaveBeenCalled();
      expect(component.selectedSeasonId).toBe("s_copy_db");
    }));

    it("should prompt confirmation and delete season on onDeleteSeason", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "deleteSeason").and.returnValue(of({}));

      const s1: Season = {
        entity_id: "s1",
        name: "Season One",
        drops: 0,
        races: [],
      };
      const s2: Season = {
        entity_id: "s2",
        name: "Season Two",
        drops: 0,
        races: [],
      };
      component.existingSeasons = [s1, s2];
      component.editingSeason = { ...s1 };
      component.updateSeasonSelectItems();

      component.onDeleteSeason();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);

      expect(dataService.deleteSeason).toHaveBeenCalledWith("s1");
      expect(
        component.existingSeasons.find((s) => s.entity_id === "s1"),
      ).toBeUndefined();
      expect(component.selectedSeasonId).toBe("s2");
    }));

    it("should auto-select next season in alphabetical order, or previous if last was deleted", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      const sA: Season = {
        entity_id: "s1",
        name: "Season A",
        drops: 0,
        races: [],
      };
      const sB: Season = {
        entity_id: "s2",
        name: "Season B",
        drops: 0,
        races: [],
      };
      const sC: Season = {
        entity_id: "s3",
        name: "Season C",
        drops: 0,
        races: [],
      };

      component.existingSeasons = [sA, sB, sC];
      component.selectSeason(sB);
      spyOn(dataService, "deleteSeason").and.returnValue(of({}));

      // Delete B -> C is selected
      component.onDeleteSeason();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);
      expect(dataService.deleteSeason).toHaveBeenCalledWith("s2");
      expect(component.selectedSeasonId).toBe("s3");
      expect(component.editingSeason?.name).toBe("Season C");

      // Delete C -> A is selected
      component.onDeleteSeason();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);
      expect(dataService.deleteSeason).toHaveBeenCalledWith("s3");
      expect(component.selectedSeasonId).toBe("s1");
      expect(component.editingSeason?.name).toBe("Season A");
    }));

    it("should cancel delete season when onCancelDelete is called", () => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "deleteSeason");
      component.editingSeason = {
        entity_id: "s1",
        name: "Season One",
        drops: 0,
        races: [],
      };

      component.onDeleteSeason();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onCancelDelete();
      expect(component.showDeleteConfirm).toBeFalse();
      expect(dataService.deleteSeason).not.toHaveBeenCalled();
    });

    it("should start new season if last remaining season is deleted", fakeAsync(() => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "deleteSeason").and.returnValue(of({}));
      spyOn(component, "startNewSeason").and.callThrough();

      const s1: Season = {
        entity_id: "s1",
        name: "Only Season",
        drops: 0,
        races: [],
      };
      component.existingSeasons = [s1];
      component.editingSeason = { ...s1 };

      component.onDeleteSeason();
      expect(component.showDeleteConfirm).toBeTrue();
      component.onConfirmDelete();
      tick(200);

      expect(dataService.deleteSeason).toHaveBeenCalledWith("s1");
      expect(component.startNewSeason).toHaveBeenCalled();
    }));

    it("should disable undo/redo and keyboard shortcuts in read-only mode, and enable in edit mode", () => {
      const s1: Season = {
        entity_id: "s1",
        name: "Season One",
        drops: 0,
        races: [],
      };
      component.editingSeason = { ...s1 };
      component.undoManager.initialize(component.editingSeason);
      component.isEditMode = true;

      component.editingSeason.name = "Modified Season";
      component.undoManager.captureState();
      expect(component.undoManager.canUndo()).toBeTrue();

      // Read-only mode
      component.isEditMode = false;

      // onUndo does nothing in read-only mode
      component.onUndo();
      expect(component.editingSeason.name).toBe("Modified Season");

      // onRedo does nothing in read-only mode
      component.onRedo();
      expect(component.editingSeason.name).toBe("Modified Season");

      // Keydown does nothing in read-only mode
      const zEvent = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
      component.handleKeyboardEvent(zEvent);
      expect(component.editingSeason.name).toBe("Modified Season");

      // Re-enter edit mode: undo is restored
      component.isEditMode = true;
      component.onUndo();
      expect(component.editingSeason.name).toBe("Season One");

      component.onRedo();
      expect(component.editingSeason.name).toBe("Modified Season");

      // Keydown works in edit mode
      component.handleKeyboardEvent(zEvent);
      expect(component.editingSeason.name).toBe("Season One");
    });

    it("should switch season without re-fetching data when selected via onSelectSeasonById", () => {
      const router = TestBed.inject(Router);
      const route = TestBed.inject(ActivatedRoute);
      const season2: Season = {
        entity_id: "s2",
        name: "Season Two",
        drops: 0,
        races: [],
      };
      component.existingSeasons = [component.editingSeason, season2];
      component.isEditMode = false;
      spyOn(component, "loadData").and.callThrough();

      component.onSelectSeasonById("s2");

      expect(component.selectedSeasonId).toBe("s2");
      expect(component.editingSeason?.name).toBe("Season Two");
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: route,
        queryParams: { id: "s2" },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
      expect(component.loadData).not.toHaveBeenCalled();
    });

    it("should handle onSeasonPackageFileSelected with valid file", () => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "previewRacePackage").and.callThrough();
      const mockFile = new File(["dummy"], "race.rcpack", {
        type: "application/zip",
      });
      const event = {
        target: { files: [mockFile], value: "race.rcpack" },
      } as any;

      component.onSeasonPackageFileSelected(event);

      expect(dataService.previewRacePackage).toHaveBeenCalledWith(mockFile);
      expect(component.showSeasonPackageModal).toBeTrue();
      expect(component.seasonPackagePreview).toBeDefined();
      expect(component.isImportingSeasonPackage).toBeFalse();
    });

    it("should return early if no file in onSeasonPackageFileSelected", () => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "previewRacePackage").and.callThrough();
      const event = { target: { files: [] } } as any;

      component.onSeasonPackageFileSelected(event);

      expect(dataService.previewRacePackage).not.toHaveBeenCalled();
    });

    it("should handle error in previewRacePackage gracefully", () => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "previewRacePackage").and.returnValue(
        throwError(() => new Error("Invalid preview")),
      );
      const mockFile = new File(["dummy"], "race.rcpack");
      const event = {
        target: { files: [mockFile], value: "race.rcpack" },
      } as any;

      component.onSeasonPackageFileSelected(event);

      expect(component.isImportingSeasonPackage).toBeFalse();
      expect(component.showSeasonPackageModal).toBeFalse();
    });

    it("should close season package modal on closeSeasonPackageModal", () => {
      component.showSeasonPackageModal = true;
      component.seasonPackagePreview = { temp_package_token: "tok" } as any;

      component.closeSeasonPackageModal();

      expect(component.showSeasonPackageModal).toBeFalse();
      expect(component.seasonPackagePreview).toBeNull();
    });

    it("should reload data and close modals on onSeasonPackageCommitted", () => {
      spyOn(component, "loadData");
      component.showAddRaceModal = true;
      component.showSeasonPackageModal = true;
      component.editingSeason = {
        entity_id: "s1",
        name: "Season 1",
        drops: 0,
        races: [],
      };

      component.onSeasonPackageCommitted({
        success: true,
        race_name: "Sprint Cup",
        race_config_name: "Sprint Cup",
        race_config_action: "AUTO_RENAME",
        imported_race_id: "r1",
        driver_count: 2,
        drivers_created: 1,
        drivers_linked: 1,
      } as any);

      expect(component.showSeasonPackageModal).toBeFalse();
      expect(component.showAddRaceModal).toBeFalse();
      expect(component.loadData).toHaveBeenCalledWith("s1");
      expect(component.showPackageAckModal).toBeTrue();
      expect(component.packageAckTitle).toBe("RPM_IMPORT_SUCCESS_TITLE");

      component.closePackageAckModal();
      expect(component.showPackageAckModal).toBeFalse();
    });

    it("should render preview badge on the import package button in add race modal", () => {
      component.showAddRaceModal = true;
      fixture.detectChanges();
      const importBtn = fixture.nativeElement.querySelector(
        ".btn-import-package",
      );
      expect(importBtn).toBeTruthy();
      const badge = importBtn.querySelector("app-preview-badge");
      expect(badge).toBeTruthy();
    });

    it("should show skipped message when onSeasonPackageCommitted has action SKIPPED", () => {
      spyOn(component, "loadData");
      component.editingSeason = {
        entity_id: "s1",
        name: "Season 1",
        drops: 0,
        races: [],
      };

      component.onSeasonPackageCommitted({
        success: true,
        action: "SKIPPED",
        race_name: "Sprint Cup",
        imported_race_id: "r1",
        driver_count: 2,
        drivers_created: 1,
        drivers_linked: 1,
      } as any);

      expect(component.showPackageAckModal).toBeTrue();
      expect(component.packageAckTitle).toBe("RPM_IMPORT_SUCCESS_TITLE");
      expect(component.packageAckMessage).toBe("RPM_IMPORT_SKIPPED_MSG");
      expect(component.packageAckParams).toEqual({
        raceName: "Sprint Cup",
        driverCount: 2,
        createdCount: 1,
        linkedCount: 1,
      });
    });

    it("should preserve edit mode after season package import completes", () => {
      const dataService = TestBed.inject(DataService);
      spyOn(dataService, "getSeasons").and.returnValue(
        of([
          {
            entity_id: "s1",
            name: "Season 1",
            drops: 0,
            races: [
              {
                race_id: "r1",
                race_name: "Sprint Cup",
                timestamp: 1700000000,
                driver_results: [],
              },
            ],
          } as Season,
        ]),
      );

      component.isEditMode = true;
      component.editingSeason = {
        entity_id: "s1",
        name: "Season 1",
        drops: 0,
        races: [],
      };

      component.onSeasonPackageCommitted({
        success: true,
        race_name: "Sprint Cup",
        race_config_name: "Sprint Cup",
        race_config_action: "AUTO_RENAME",
        imported_race_id: "r1",
        driver_count: 2,
        drivers_created: 1,
        drivers_linked: 1,
      } as any);

      expect(component.isEditMode).toBeTrue();
    });

    it("should navigate to ELO Explorer scoped to selected season", () => {
      component.selectedSeasonId = "s42";
      const router = TestBed.inject(Router);
      if (!jasmine.isSpy(router.navigate)) {
        spyOn(router, "navigate");
      }
      component.openSeasonEloExplorer();
      expect(router.navigate).toHaveBeenCalledWith(["/elo-explorer"], {
        queryParams: { scope: "season", seasonId: "s42" },
      });
    });
  });
});
