import { Component, input, output } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { of } from "rxjs";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { Role } from "@app/models/role";
import { DateTimeFormatService } from "@app/services/date-time-format.service";
import { TranslationService } from "@app/services/translation.service";
import { provideMockAuthService } from "@app/testing/mock-auth.service";

import { RaceHistoryComponent } from "./race-history.component";

@Component({ standalone: true, selector: "app-editor-title", template: "" })
class MockEditorTitleComponent {
  titleKey = input("");
  showUndo = input(true);
  showRedo = input(true);
  showImport = input(false);
  importTitleKey = input("");
  disabledImport = input(false);
  helpSteps = input<any[]>([]);
  import = output<void>();
}

const lapHeats = [{ drivers: [{ laps: [{ lapTime: 5.2 }] }] }];

function run(id: string, ts: number, over: any = {}) {
  return {
    _id: id,
    entity_id: "race_gp",
    model: { name: "Grand Prix" },
    track: { name: "Thunder Track" },
    is_demo: false,
    heats: lapHeats,
    drivers: [],
    timestamp: ts,
    ineligible_lap_count: 0,
    ...over,
  };
}

describe("RaceHistoryComponent", () => {
  let fixture: ComponentFixture<RaceHistoryComponent>;
  let component: RaceHistoryComponent;
  let data: jasmine.SpyObj<DataService>;
  let router: jasmine.SpyObj<Router>;
  let translate: jasmine.Spy;
  let format: jasmine.Spy;

  const histories = () => [
    run("gp_1", 1000, {
      ineligible_lap_count: 1,
      drivers: [{ driver: { name: "Alice" } }, { name: "Bob" }],
    }),
    run("gp_2", 50_000_000, { ineligible_lap_count: 2 }),
    run("sprint_1", 9_000_000, {
      entity_id: "race_sprint",
      model: { name: "Sprint Cup" },
      track: { name: "Speedway" },
    }),
    run("demo_1", 99_000_000, {
      entity_id: "race_demo",
      model: { name: "Demo Race" },
      is_demo: true,
    }),
    // No lap data: left out of the list.
    run("nolaps", 5000, { entity_id: "race_x", heats: [] }),
  ];

  async function setUp(list: any[] = histories(), role = Role.ADMIN) {
    data = jasmine.createSpyObj("DataService", [
      "getAllFinishedRaceHistory",
      "getRaceHistoryById",
      "loadRaceHistory",
      "getSeasons",
      "getDrivers",
    ]);
    data.getAllFinishedRaceHistory.and.returnValue(of(list));
    data.loadRaceHistory.and.returnValue(of({} as any));
    data.getSeasons.and.returnValue(of([]));
    data.getDrivers.and.returnValue(of([]));
    router = jasmine.createSpyObj("Router", ["navigate"]);
    translate = jasmine
      .createSpy("translate")
      .and.callFake((key: string, params?: any) =>
        params ? `${key} ${JSON.stringify(params)}` : key,
      );
    format = jasmine
      .createSpy("format")
      .and.callFake((v: any, preset: any) =>
        v === null || v === undefined
          ? ""
          : `${v}@${typeof preset === "string" ? preset : "custom"}`,
      );

    TestBed.overrideComponent(RaceHistoryComponent, {
      remove: { imports: [EditorTitleComponent] },
      add: { imports: [MockEditorTitleComponent] },
    });
    await TestBed.configureTestingModule({
      imports: [RaceHistoryComponent],
      providers: [
        { provide: DataService, useValue: data },
        {
          provide: TranslationService,
          useValue: { translate, get: (k: string) => of(k) },
        },
        { provide: DateTimeFormatService, useValue: { format } },
        { provide: Router, useValue: router },
        provideMockAuthService(role),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RaceHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  const el = (sel: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(sel);

  afterEach(() => localStorage.removeItem("race_history_cards"));

  it("loads the races on start and lists real races before demo ones", async () => {
    await setUp();
    expect(data.getAllFinishedRaceHistory).toHaveBeenCalledTimes(1);
    expect(component.savedItems).toEqual([
      { id: "prod:::race_gp", name: "Grand Prix", tagKey: "2" },
      { id: "prod:::race_sprint", name: "Sprint Cup", tagKey: "1" },
      { id: "demo:::race_demo", name: "Demo Race", tagKey: "RHD_BADGE_DEMO" },
    ]);
  });

  it("reads the role for edit and admin rights", async () => {
    await setUp(histories(), Role.DIRECTOR);
    expect(component.canEdit).toBeTrue();
    expect(component.isAdmin).toBeFalse();
  });

  it("groups once per load", async () => {
    await setUp();
    const first = component.groupedHistories;
    expect(component.groupedHistories).toBe(first);
    component.raceHistories = [...component.raceHistories];
    expect(component.groupedHistories).not.toBe(first);
  });

  it("keeps the race list until the search or the races change", async () => {
    await setUp();
    const items = component.savedItems;
    expect(component.savedItems).toBe(items);
    component.searchTerm = "speed";
    const found = component.savedItems;
    expect(found).not.toBe(items);
    expect(found.map((i) => i.name)).toEqual(["Sprint Cup"]);
  });

  it("shows the newest race until one is picked", async () => {
    await setUp();
    expect(component.pickedGroup?.id).toBe("prod:::race_gp");
    component.onPickGroup("prod:::race_sprint");
    expect(component.pickedGroupId).toBe("prod:::race_sprint");
    expect(component.pickedGroup?.raceName).toBe("Sprint Cup");
    component.onPickGroup("gone");
    expect(component.pickedGroup?.id).toBe("prod:::race_gp");
  });

  it("shows the first search hit when nothing is picked", async () => {
    await setUp();
    component.searchTerm = "demo";
    expect(component.pickedGroup?.id).toBe("demo:::race_demo");
  });

  it("renders the picked race's band and runs", async () => {
    await setUp();
    expect(el("#race-history-band h2")!.textContent).toContain("Grand Prix");
    const rows = fixture.nativeElement.querySelectorAll(".run-row");
    expect(rows.length).toBe(2);
    // Newest run first and selected.
    expect(rows[0].classList).toContain("selected");
    expect(rows[1].textContent).toContain("Alice, Bob");
  });

  it("marks a demo race in the band", async () => {
    await setUp();
    component.onPickGroup("demo:::race_demo");
    fixture.detectChanges();
    expect(el("#race-history-band .badge-demo")).not.toBeNull();
  });

  it("selects a run when its row is clicked", async () => {
    await setUp();
    const rows = fixture.nativeElement.querySelectorAll(".run-row");
    rows[1].click();
    fixture.detectChanges();
    const group = component.pickedGroup!;
    expect(component.getSelectedRaceId(group)).toBe("gp_1");
    expect(component.isSelectedRun(group, group.races[1])).toBeTrue();
    expect(component.isSelectedRun(group, group.races[0])).toBeFalse();
  });

  it("opens a run in the race screen", async () => {
    await setUp();
    const group = component.pickedGroup!;
    component.openRun(group, group.races[1]);
    expect(data.loadRaceHistory).toHaveBeenCalledWith("gp_1", false);
    expect(router.navigate).toHaveBeenCalledWith(["/raceday"]);
  });

  it("opens a run from its Open button without other clicks", async () => {
    await setUp();
    const buttons = fixture.nativeElement.querySelectorAll(".btn-open-race");
    buttons[0].click();
    expect(data.loadRaceHistory).toHaveBeenCalledWith("gp_2", false);
  });

  it("shows an empty state that goes to Race Day Setup", async () => {
    await setUp([]);
    expect(component.pickedGroup).toBeNull();
    expect(component.bandBlurb).toBe("");
    expect(component.runsSummary).toBe("");
    expect(component.selectedRunLabel).toBe("");
    (el("#race-history-empty-btn") as HTMLButtonElement).click();
    expect(router.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
  });

  it("shows no-results instead of the empty state while searching", async () => {
    await setUp();
    component.searchTerm = "nothing like this";
    fixture.detectChanges();
    expect(el("#race-history-empty")).toBeNull();
    expect(fixture.nativeElement.textContent).toContain("RHD_NO_RACES");
  });

  it("names a run's track and at most three drivers", async () => {
    await setUp();
    const group = component.pickedGroup!;
    expect(component.runTrack(group, { track: { name: "Other" } })).toBe(
      "Other",
    );
    expect(component.runTrack(group, {})).toBe("Thunder Track");
    expect(component.runDrivers(null)).toBe("");
    expect(
      component.runDrivers({
        drivers: [
          { driver: { name: "A" } },
          { name: " B " },
          { name: "" },
          { driver: { name: "C" } },
          { name: "D" },
          { name: "E" },
        ],
      }),
    ).toBe("A, B, C +2");
  });

  it("gives a run's id from _id, id or entity_id", async () => {
    await setUp();
    expect(component.runId({ _id: "x", id: "y" })).toBe("x");
    expect(component.runId({ id: "y", entity_id: "z" })).toBe("y");
    expect(component.runId({ entity_id: "z" })).toBe("z");
    expect(component.runId(null)).toBe("");
  });

  it("describes the race's dates and track in the band", async () => {
    await setUp();
    expect(component.bandBlurb).toBe(
      "1000@shortDate – 50000000@shortDate · Thunder Track",
    );
    component.onPickGroup("prod:::race_sprint");
    expect(component.bandBlurb).toBe("9000000@shortDate · Speedway");
  });

  it("summarises the runs", async () => {
    await setUp();
    expect(component.runsSummary).toBe(
      'RHD_RUNS_SUMMARY {"count":2,"date":"50000000@custom"}',
    );
    component.onPickGroup("prod:::race_sprint");
    expect(component.runsSummary).toBe(
      'RHD_RUNS_SUMMARY_ONE {"count":1,"date":"9000000@custom"}',
    );
  });

  it("summarises the disallowed laps", async () => {
    await setUp();
    expect(component.recordsSummary).toBe('RHD_RECORDS_SUMMARY {"count":3}');
    component.onPickGroup("prod:::race_sprint");
    expect(component.recordsSummary).toBe("RHD_RECORDS_SUMMARY_NONE");
    component.raceHistories = [run("one", 1, { ineligible_lap_count: 1 })];
    component.pickedGroupId = null;
    expect(component.recordsSummary).toBe(
      'RHD_RECORDS_SUMMARY_ONE {"count":1}',
    );
  });

  it("names the selected run on the records and share cards", async () => {
    await setUp();
    expect(component.selectedRunLabel).toBe("50000000@short");
    expect(component.shareSummary).toBe(
      'RHD_SHARE_SUMMARY {"date":"50000000@short"}',
    );
    const group = component.pickedGroup!;
    component.onSelectRaceForGroup(group.id, "gp_1");
    expect(component.selectedRunLabel).toBe("1000@short");
  });

  it("opens the lap records dialog for the selected run", async () => {
    await setUp();
    const group = component.pickedGroup!;
    component.onSelectRaceForGroup(group.id, "gp_1");
    component.editRaceLaps(group);
    expect(component.showDisallowDialog).toBeTrue();
    expect(component.selectedHistoryDetails._id).toBe("gp_1");
  });

  it("has a help tour for the list and the runs", async () => {
    await setUp();
    const steps = component.getHelpSteps();
    expect(steps.length).toBe(3);
    expect(steps[0].position).toBe("center");
    expect(steps[1].selector).toBe("#race-history-panel");
    expect(steps[2].selector).toBe("#race-history-runs-section");
    expect(steps[2].title).toBe("RHD_HELP_RUNS_TITLE");
  });

  it("lists the three cards in the card nav", async () => {
    await setUp();
    expect(component.nav.sectionIds()).toEqual([
      "race-history-runs-section",
      "race-history-records-section",
      "race-history-share-section",
    ]);
    expect(component.nav.options.map((o) => o.id)).toEqual([
      "race-history-runs-table",
      "race-history-edit-laps-btn",
      "race-history-reset-records-btn",
      "race-history-export-package-btn",
    ]);
  });

  it("highlights the clicked section in the LHS outline under OnPush", async () => {
    await setUp();
    const shareHeader = fixture.nativeElement.querySelector(
      "#race-history-share-section-header",
    ) as HTMLElement;
    expect(shareHeader).toBeTruthy();

    shareHeader.click();
    fixture.detectChanges();
    expect(component.nav.activeSectionId).toBe("race-history-share-section");
    const shareNavBtn = fixture.nativeElement.querySelector(
      '#race-history-nav button[data-section="race-history-share-section"]',
    ) as HTMLElement;
    expect(shareNavBtn.classList).toContain("active");

    const openRunBtn = fixture.nativeElement.querySelector(
      "#race-history-runs-table .btn-open-race",
    ) as HTMLElement;
    expect(openRunBtn).toBeTruthy();
    openRunBtn.click();
    fixture.detectChanges();
    expect(component.nav.activeSectionId).toBe("race-history-runs-section");
    const runsNavBtn = fixture.nativeElement.querySelector(
      '#race-history-nav button[data-section="race-history-runs-section"]',
    ) as HTMLElement;
    expect(runsNavBtn.classList).toContain("active");
  });
});
