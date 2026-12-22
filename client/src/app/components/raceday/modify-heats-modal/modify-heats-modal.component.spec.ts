import { CdkDropList, DragDropModule } from "@angular/cdk/drag-drop";
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { ActivatedRoute, Router } from "@angular/router";
import { of } from "rxjs";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { DataService } from "@app/data.service";
import { Driver } from "@app/models/driver";
import { GroupOptions } from "@app/models/group_options";
import { Race } from "@app/models/race";
import { RaceParticipant } from "@app/models/race_participant";
import { Team } from "@app/models/team";
import { Track } from "@app/models/track";
import { AvatarUrlPipe } from "@app/pipes/avatar-url.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { ParticipantValidationService } from "@app/services/participant-validation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";
import { provideMockAuthService } from "@app/testing/mock-auth.service";

import {
  MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY,
  MODIFY_HEATS_RACING_COLLAPSED_KEY,
  MODIFY_HEATS_SIT_OUTS_STATE_KEY,
} from "./modify-heats-expanders.helper";
import { ModifyHeatsModalComponent } from "./modify-heats-modal.component";
import {
  createParticipantFromDriver,
  executeHeatReorder,
} from "./modify-heats-modal.utils";

describe("ModifyHeatsModalComponent", () => {
  let component: ModifyHeatsModalComponent;
  let fixture: ComponentFixture<ModifyHeatsModalComponent>;
  let mockDataService: any;
  let mockTranslationService: any;
  let mockValidationService: any;
  let mockRaceConnectionService: any;

  const clearStoredExpanderState = () => {
    localStorage.removeItem(MODIFY_HEATS_RACING_COLLAPSED_KEY);
    localStorage.removeItem(MODIFY_HEATS_AVAILABLE_COLLAPSED_KEY);
    localStorage.removeItem(MODIFY_HEATS_SIT_OUTS_STATE_KEY);
  };

  beforeEach(async () => {
    clearStoredExpanderState();
    mockDataService = jasmine.createSpyObj("DataService", [
      "getDrivers",
      "getTeams",
      "regenerateHeats",
      "modifyHeats",
      "updateRaceSubscription",
      "openModifyHeats",
      "finalizeModifyHeats",
    ]);
    mockDataService.updateRaceSubscription.and.stub();
    mockDataService.getDrivers.and.returnValue(of([]));
    mockDataService.getTeams.and.returnValue(of([]));
    mockDataService.regenerateHeats.and.returnValue(
      of({ success: true, heats: [] }),
    );
    mockDataService.modifyHeats.and.returnValue(of({ success: true }));
    mockDataService.openModifyHeats.and.returnValue(of("OK"));
    mockDataService.finalizeModifyHeats.and.returnValue(of("OK"));

    mockTranslationService = jasmine.createSpyObj("TranslationService", [
      "translate",
    ]);
    mockTranslationService.translate.and.callFake((key: string) => key);

    mockValidationService = jasmine.createSpyObj(
      "ParticipantValidationService",
      ["validate", "getErrorMessage"],
    );

    mockRaceConnectionService = jasmine.createSpyObj("RaceConnectionService", [
      "connect",
      "disconnect",
    ]);
    mockRaceConnectionService.raceState$ = of(RaceState.NOT_STARTED);

    const mockActivatedRoute = {
      queryParams: of({}),
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy("get").and.returnValue(null),
        },
      },
    };

    const mockRouter = {
      navigate: jasmine.createSpy("navigate"),
      navigateByUrl: jasmine.createSpy("navigateByUrl"),
      url: "/raceday",
      events: of(),
    };

    await TestBed.configureTestingModule({
      imports: [
        ModifyHeatsModalComponent,
        DragDropModule,
        TranslatePipe,
        AvatarUrlPipe,
        NoopAnimationsModule,
      ],
      providers: [
        provideMockAuthService(),
        { provide: DataService, useValue: mockDataService },
        { provide: TranslationService, useValue: mockTranslationService },
        {
          provide: ParticipantValidationService,
          useValue: mockValidationService,
        },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: Router, useValue: mockRouter },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ModifyHeatsModalComponent);
    component = fixture.componentInstance;

    // Provide required inputs to prevent NG0950 errors
    const track = createMockTrack();
    fixture.componentRef.setInput("trackInput", track);
    fixture.componentRef.setInput("raceInput", createMockRace(track, true));
  });

  afterEach(() => {
    clearStoredExpanderState();
  });

  const createMockRace = (track: Track, groupEnabled: boolean = false) => {
    const race = new Race("race-1", "Test Race", track);
    // Use defineProperty to ensure the value is set correctly and picks up by signals
    Object.defineProperty(race, "group_options", {
      value: new GroupOptions(groupEnabled),
      writable: true,
      configurable: true,
    });
    return race;
  };

  const createMockTrack = () => {
    return new Track({
      entity_id: "track-1",
      name: "Test Track",
      num_track_sections: 100,
      lanes: [
        {
          lane_index: 0,
          background_color: "red",
          foreground_color: "white",
        } as any,
        {
          lane_index: 1,
          background_color: "blue",
          foreground_color: "white",
        } as any,
      ],
    });
  };

  it("should show all participants in RACING pool even if they are assigned to a heat", () => {
    const driver = new Driver("d1", "Austin", "Austin");
    const participant = new RaceParticipant(
      "rp1",
      driver,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      100,
    );
    const heat = new Heat("h1", 1, [
      new DriverHeatData("dhd1", participant, 0),
    ]);

    const track = createMockTrack();
    fixture.componentRef.setInput("raceInput", createMockRace(track));
    fixture.componentRef.setInput("trackInput", track);
    fixture.componentRef.setInput("participantsInput", [participant]);
    fixture.componentRef.setInput("heatsInput", [heat]);
    fixture.componentRef.setInput("raceStateInput", RaceState.NOT_STARTED);

    fixture.detectChanges();

    // Verify driverPool contains the participant despite being in heat 1
    expect(component["driverPool"].length).toBe(1);
    expect(component["driverPool"][0].objectId).toBe("rp1");
  });

  it("should show team participants in RACING pool even if they are assigned to a heat", () => {
    const team = new Team("t1", "The Girls", undefined, ["d1", "d2"]);
    const participant = new RaceParticipant(
      "rp-team",
      new Driver("EMPTY_LANE", "Empty", "Empty"),
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      100,
      0,
      0,
      team,
    );
    const heat = new Heat("h1", 1, [
      new DriverHeatData("dhd-team", participant, 0),
    ]);

    const track = createMockTrack();
    fixture.componentRef.setInput("raceInput", createMockRace(track));
    fixture.componentRef.setInput("trackInput", track);
    fixture.componentRef.setInput("participantsInput", [participant]);
    fixture.componentRef.setInput("heatsInput", [heat]);

    fixture.detectChanges();

    expect(component["driverPool"].length).toBe(1);
    expect(component["driverPool"][0].team?.name).toBe("The Girls");
  });

  it("should exclude empty lane placeholders from the RACING pool", () => {
    const placeholder = new RaceParticipant(
      "rp-empty",
      new Driver("EMPTY_LANE", "Empty", "Empty"),
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      100,
    );

    const track = createMockTrack();
    fixture.componentRef.setInput("raceInput", createMockRace(track));
    fixture.componentRef.setInput("trackInput", track);
    fixture.componentRef.setInput("participantsInput", [placeholder]);
    fixture.componentRef.setInput("heatsInput", []);

    fixture.detectChanges();

    expect(component["driverPool"].length).toBe(0);
  });

  it("should configure CdkDropList id and enter predicates", () => {
    const track = createMockTrack();
    fixture.componentRef.setInput("raceInput", createMockRace(track));
    fixture.componentRef.setInput("trackInput", track);
    fixture.componentRef.setInput("heatsInput", [new Heat("h1", 1, [])]);
    fixture.detectChanges();

    const laneEl = fixture.debugElement.query(By.css('[id="heat-0-lane-0"]'));
    expect(laneEl).toBeTruthy();
    const dropListDir = laneEl.injector.get(CdkDropList);
    const poolEl = fixture.debugElement.query(By.css("#driver-pool"));
    const poolDropListDir = poolEl.injector.get(CdkDropList);
    expect(dropListDir.id).toBe("heat-0-lane-0");
    expect(poolDropListDir.id).toBe("driver-pool");

    const heatDrag = { data: new Heat("h1", 1, []) } as any;
    const driverDrag = {
      data: new RaceParticipant(
        "rp1",
        new Driver("d1", "Driver 1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      ),
    } as any;

    expect(component["canEnterHeatsGrid"](heatDrag, dropListDir)).toBeTrue();
    expect(component["canEnterHeatsGrid"](driverDrag, dropListDir)).toBeFalse();
    expect(
      component["canEnterDriverDropList"](driverDrag, dropListDir),
    ).toBeTrue();
    expect(
      component["canEnterDriverDropList"](heatDrag, dropListDir),
    ).toBeFalse();
  });

  describe("database participant filtering", () => {
    let d1: Driver, d2: Driver, t1: Team, t2: Team;

    beforeEach(() => {
      d1 = new Driver("d1", "Driver 1", "D1");
      d2 = new Driver("d2", "Driver 2", "D2");
      t1 = new Team("t1", "Team 1", undefined, ["d1"]);
      t2 = new Team("t2", "Team 2", undefined, ["d2"]);

      component["allDrivers"] = [d1, d2];
      component["allTeams"] = [t1, t2];
    });

    it("should filter out drivers already in the race", () => {
      const p1 = new RaceParticipant("rp1", d1, 0, 0, 0, 0, 0, 0, 0, 0, 100);
      component["localParticipants"] = [p1];

      component["updateDatabaseParticipants"]();

      expect(component["databaseDrivers"]).not.toContain(d1);
      expect(component["databaseDrivers"]).toContain(d2);
    });

    it("should filter out teams already in the race", () => {
      const p1 = new RaceParticipant(
        "rp-t1",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
        0,
        0,
        t1,
      );
      component["localParticipants"] = [p1];

      component["updateDatabaseParticipants"]();

      expect(component["databaseTeams"]).not.toContain(t1);
      expect(component["databaseTeams"]).toContain(t2);
    });

    it("should filter out drivers who are in teams already in the race", () => {
      // t1 contains d1
      const p1 = new RaceParticipant(
        "rp-t1",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
        0,
        0,
        t1,
      );
      component["localParticipants"] = [p1];

      component["updateDatabaseParticipants"]();

      expect(component["databaseDrivers"]).not.toContain(d1);
    });

    it("should filter out teams that contain drivers already in the race", () => {
      // t1 contains d1
      const p1 = new RaceParticipant("rp1", d1, 0, 0, 0, 0, 0, 0, 0, 0, 100);
      component["localParticipants"] = [p1];

      component["updateDatabaseParticipants"]();

      expect(component["databaseTeams"]).not.toContain(t1);
    });
  });

  describe("heat locking logic", () => {
    it("should consider heat started if heat.started is true", () => {
      const heat = new Heat("h1", 1, [], [], true);
      expect(component["isHeatStarted"](heat)).toBeTrue();
    });

    it("should consider heat started if heat number is less than current heat number", () => {
      fixture.componentRef.setInput("currentHeatNumberInput", 2);
      const heat = new Heat("h1", 1, [], [], false);
      expect(component["isHeatStarted"](heat)).toBeTrue();
    });

    it("should consider heat started if race state is RACE_OVER", () => {
      fixture.componentRef.setInput("raceStateInput", RaceState.RACE_OVER);
      const heat = new Heat("h1", 1, [], [], false);
      expect(component["isHeatStarted"](heat)).toBeTrue();
    });

    it("should consider current heat started if race is in active state", () => {
      fixture.componentRef.setInput("currentHeatNumberInput", 1);
      fixture.componentRef.setInput("raceStateInput", RaceState.RACING);
      const heat = new Heat("h1", 1, [], [], false);
      expect(component["isHeatStarted"](heat)).toBeTrue();
    });

    it("should NOT consider current heat started if race is NOT_STARTED", () => {
      fixture.componentRef.setInput("currentHeatNumberInput", 1);
      fixture.componentRef.setInput("raceStateInput", RaceState.NOT_STARTED);
      const heat = new Heat("h1", 1, [], [], false);
      expect(component["isHeatStarted"](heat)).toBeFalse();
    });
  });

  describe("actions", () => {
    it("should add a new heat when onAddHeat is called", () => {
      const initialHeatsCount = component["localHeats"].length;
      component["onAddHeat"]();
      expect(component["localHeats"].length).toBe(initialHeatsCount + 1);
      expect(component["localHeats"][initialHeatsCount].heatNumber).toBe(
        initialHeatsCount + 1,
      );
    });

    it("should remove a heat when onRemoveHeat is called on an unstarted heat", () => {
      const heat1 = new Heat("h1", 1, [], [], false);
      const heat2 = new Heat("h2", 2, [], [], false);
      component["localHeats"] = [heat1, heat2];

      component["onRemoveHeat"](0);

      expect(component["localHeats"].length).toBe(1);
      expect(component["localHeats"][0].objectId).toBe("h2");
      expect(component["localHeats"][0].heatNumber).toBe(1); // Renumbered
    });

    it("should NOT remove a heat if it is started", () => {
      const heat1 = new Heat("h1", 1, [], [], true);
      component["localHeats"] = [heat1];

      component["onRemoveHeat"](0);

      expect(component["localHeats"].length).toBe(1);
    });

    it("should pass all local participants including empty drivers to regenerateHeats", () => {
      const realDriver = new RaceParticipant(
        "rp1",
        new Driver("d1", "Real", "Real"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const emptyDriver = new RaceParticipant(
        "rp-empty",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      component["localParticipants"] = [realDriver, emptyDriver];

      component["onRegenerateHeats"]();

      expect(mockDataService.regenerateHeats).toHaveBeenCalled();
      const calledWith =
        mockDataService.regenerateHeats.calls.mostRecent().args[0];
      // Should have 2 items, we are verifying empty drivers are NOT filtered out
      expect(calledWith.length).toBe(2);
      expect(calledWith[0].driver.name).toBe("Real");
      expect(calledWith[1].driver.name).toBe("Empty");
    });

    it("should remove a participant when onRemoveFromRacing is called", () => {
      const realDriver = new RaceParticipant(
        "rp1",
        new Driver("d1", "Real", "Real"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      component["localParticipants"] = [realDriver];
      component["localHeats"] = [
        new Heat(
          "h1",
          1,
          [new DriverHeatData("dhd1", realDriver, 0)],
          [],
          false,
        ),
      ];

      component["onRemoveFromRacing"](realDriver);

      expect(component["localParticipants"]).not.toContain(realDriver);
      expect(component["localHeats"][0].heatDrivers.length).toBe(0);
      expect(mockDataService.modifyHeats).toHaveBeenCalled();
    });

    it("should remove a participant from a heat lane when onRemoveFromHeat is called", () => {
      const realDriver = new RaceParticipant(
        "rp1",
        new Driver("d1", "Real", "Real"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      component["localParticipants"] = [realDriver];
      component["localHeats"] = [
        new Heat(
          "h1",
          1,
          [new DriverHeatData("dhd1", realDriver, 0)],
          [],
          false,
        ),
      ];

      component["onRemoveFromHeat"](0, 0);

      expect(component["localHeats"][0].heatDrivers.length).toBe(0);
      expect(mockDataService.modifyHeats).toHaveBeenCalled();
    });

    it("should add an available driver to the bottom of racing participants when onAddFromAvailable is called", () => {
      const newDriver = new Driver("d2", "New Driver", "New");
      const placeholder = new RaceParticipant(
        "rp-empty",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      component["localParticipants"] = [placeholder];
      component["allDrivers"] = [newDriver];
      mockValidationService.validate.and.returnValue({ isValid: true });

      component["onAddFromAvailable"](newDriver);

      expect(component["localParticipants"].length).toBe(2);
      expect(component["localParticipants"][0].driver.entity_id).toBe("d2");
      expect(component["localParticipants"][1].objectId).toBe("rp-empty");
      expect(mockDataService.modifyHeats).toHaveBeenCalled();
    });
  });

  describe("team and driver stats", () => {
    let pTeam: RaceParticipant;
    let d1: Driver, d2: Driver;
    let t1: Team;
    let heat1: Heat;

    beforeEach(() => {
      d1 = new Driver("d1", "Driver 1", "D1");
      d2 = new Driver("d2", "Driver 2", "D2");
      t1 = new Team("t1", "Team 1", undefined, ["d1", "d2"]);
      pTeam = new RaceParticipant(
        "rp-t1",
        d1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
        0,
        0,
        t1,
      );
      heat1 = new Heat("h1", 1, [new DriverHeatData("dhd1", pTeam, 0, d1)]);

      component["allDrivers"] = [d1, d2];
      component["localHeats"] = [heat1];
    });

    it("should identify team lane", () => {
      expect(component["isTeamLane"](heat1.heatDrivers[0])).toBeTrue();
    });

    it("should return teammates", () => {
      const teammates = component["getTeammates"](heat1.heatDrivers[0]);
      expect(teammates.length).toBe(2);
      expect(teammates).toContain(d1);
      expect(teammates).toContain(d2);
    });

    it("should generate SVG arrow background", () => {
      const bg = component["getDropdownArrowBg"]("#ff0000");
      expect(bg.toString()).toContain("data:image/svg+xml");
      expect(bg.toString()).toContain("%23ff0000");
    });

    it("should return heat driver meta for team", () => {
      const meta = component["getHeatDriverMeta"](heat1.heatDrivers[0]);
      expect(meta).toBe("D1");
    });

    it("should return driver stats", () => {
      heat1.heatDrivers[0].addLapTime(
        1,
        15.0,
        15.0,
        15.0,
        15.0,
        0,
        "d1",
        false,
      );
      const stats = component["getDriverStats"](heat1.heatDrivers[0], "d1");
      expect(stats).toContain(
        "RD_STATS_HEAT_ABBR: 1 RD_STATS_LAP_ABBR / 15.0s",
      );
      expect(stats).toContain(
        "RD_STATS_TOTAL_ABBR: 1 RD_STATS_LAP_ABBR / 15.0s",
      );
    });

    it("should change teammate", () => {
      const event = { target: { value: "d2" } } as any;
      component["onTeammateChange"](0, heat1.heatDrivers[0], event);

      const updatedDhd = component["localHeats"][0].heatDrivers[0];
      expect(updatedDhd.actualDriver).toBe(d2);
    });
  });

  describe("validation", () => {
    it("should return error if a started heat was modified", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "D2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const originalHeat = new Heat(
        "h1",
        1,
        [new DriverHeatData("dhd1", p1, 0)],
        [],
        true,
      );

      fixture.componentRef.setInput("heatsInput", [originalHeat]);
      component["localHeats"] = [
        new Heat("h1", 1, [new DriverHeatData("dhd1", p2, 0)], [], true),
      ];

      const error = component["getValidationError"]();
      expect(error).toBe("RD_ERR_STARTED_HEAT_MODIFIED");
    });

    it("should return error if a participant from a started heat was removed", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const originalHeat = new Heat(
        "h1",
        1,
        [new DriverHeatData("dhd1", p1, 0)],
        [],
        true,
      );

      fixture.componentRef.setInput("heatsInput", [originalHeat]);
      fixture.componentRef.setInput("participantsInput", [p1]);
      component["localParticipants"] = []; // p1 removed

      const error = component["getValidationError"]();
      expect(error).toBe("RD_ERR_STARTED_PARTICIPANT_REMOVED");
    });

    it("should return null if no validation errors", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const originalHeat = new Heat(
        "h1",
        1,
        [new DriverHeatData("dhd1", p1, 0)],
        [],
        false,
      ); // not started

      fixture.componentRef.setInput("heatsInput", [originalHeat]);
      fixture.componentRef.setInput("participantsInput", [p1]);
      component["localHeats"] = [new Heat("h1", 1, [], [], false)]; // modified but unstarted
      component["localParticipants"] = [p1];

      const error = component["getValidationError"]();
      expect(error).toBeNull();
    });
  });

  describe("group validation", () => {
    it("should prevent dropping a driver into a heat with a different group assignment", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const heat1 = new Heat("h1", 1, [new DriverHeatData("dhd1", p1, 0)]);
      heat1.group = 0; // Group 1
      const heat2 = new Heat("h2", 2, []);
      heat2.group = 1; // Group 2

      const track = createMockTrack();
      const race = createMockRace(track);
      race.group_options.enabled = true;

      fixture.componentRef.setInput("raceInput", race);
      fixture.componentRef.setInput("heatsInput", [heat1, heat2]);
      fixture.componentRef.setInput("participantsInput", [p1]);
      fixture.detectChanges();

      // Mock event for dropping p1 into heat 2 lane 0
      const event: any = {
        container: { id: "heat-1-lane-0" }, // toHIdx = 1, toLIdx = 0
        previousContainer: { id: "driver-pool" },
        item: { data: p1 },
      };

      component["onDrop"](event);

      expect(component["showAckModal"]).toBeTrue();
      expect(component["ackModalMessage"]).toBe(
        "RD_ERR_PARTICIPANT_MULTIPLE_GROUPS",
      );
    });
  });

  describe("Group modifications and Undo/Redo", () => {
    let p1: RaceParticipant;
    let heat1: Heat, heat2: Heat;

    beforeEach(async () => {
      p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      heat1 = new Heat("h1", 1, [new DriverHeatData("dhd1", p1, 0)]);
      heat1.group = 0; // Group 1
      heat2 = new Heat("h2", 2, []);
      heat2.group = 0; // Group 1

      const track = createMockTrack();
      const race = {
        entity_id: "race-1",
        name: "Test Race",
        track: track,
        group_options: { enabled: true },
        clone: function () {
          return { ...this };
        },
      };

      fixture.componentRef.setInput("raceInput", race as any);
      fixture.componentRef.setInput("trackInput", track);
      fixture.componentRef.setInput("heatsInput", [heat1, heat2]);

      component["undoManager"].initialize({
        heats: [heat1, heat2],
        participants: [p1],
      });
      fixture.detectChanges();

      // Force enabled state on the signal's value to be absolutely sure
      if (component.race()) {
        (component.race() as any).group_options = { enabled: true };
      }
    });

    it("should return custom group name if present in race group_options", () => {
      if (component.race()) {
        (component.race() as any).group_options = {
          enabled: true,
          names: ["Novice Group", "Expert Group"],
        };
      }
      expect(component["getCustomGroupName"](0)).toBe("Novice Group");
      expect(component["getCustomGroupName"](1)).toBe("Expert Group");
      expect(component["getCustomGroupName"](2)).toBe("");
    });

    it("should render group badge stacked above the car selector without truncating", () => {
      if (component.race()) {
        (component.race() as any).group_options = {
          enabled: true,
          names: ["Novice Group", "Expert Group"],
        };
      }
      component["driverPool"] = [p1];
      component["cars"].allCars = [{ entity_id: "c1", name: "Car 1" } as any];
      fixture.detectChanges();
      const itemEl = fixture.nativeElement.querySelector(
        ".driver-pool .driver-item",
      ) as HTMLElement;
      expect(itemEl).toBeTruthy();
      const metaText = itemEl.querySelector(".driver-meta .driver-meta-text");
      expect(metaText).toBeTruthy();
      expect(
        itemEl.querySelector(".driver-meta .driver-group-badge"),
      ).toBeNull();

      const asideEl = itemEl.querySelector(".driver-item-aside") as HTMLElement;
      expect(asideEl).toBeTruthy();
      const groupBadge = asideEl.querySelector(
        ".driver-group-badge",
      ) as HTMLElement;
      const carBtn = asideEl.querySelector(".car-pick-btn") as HTMLElement;
      expect(groupBadge).toBeTruthy();
      expect(carBtn).toBeTruthy();
      expect(groupBadge.getAttribute("title")).toBe("Novice Group");
      expect(groupBadge.textContent?.trim()).toBe("Novice Group");
      expect(getComputedStyle(asideEl).flexDirection).toBe("column");
      expect(getComputedStyle(groupBadge).textOverflow).not.toBe("ellipsis");
      expect(groupBadge.getBoundingClientRect().top).toBeLessThan(
        carBtn.getBoundingClientRect().top,
      );
    });

    it("should keep Available header label untruncated and action icons within the section container frame", () => {
      mockTranslationService.translate.and.callFake((key: string) =>
        key === "RDS_SECTION_AVAILABLE" ? "Available" : key,
      );
      const track = createMockTrack();
      const p1 = createParticipantFromDriver(
        new Driver("d1", "Charlie", "Speedy"),
      );
      const h1 = new Heat(
        "h1",
        1,
        [new DriverHeatData("dhd1", p1, 0)],
        [],
        false,
      );
      fixture.componentRef.setInput("trackInput", track);
      fixture.componentRef.setInput("heatsInput", [h1]);
      fixture.componentRef.setInput("participantsInput", [p1]);
      component.ngOnInit();
      component["databaseDrivers"] = Array.from(
        { length: 20 },
        (_, i) => new Driver(`dd${i}`, `Driver ${i}`, `Nick ${i}`),
      );
      component["databaseTeams"] = Array.from(
        { length: 10 },
        (_, i) => new Team(`dt${i}`, `Team ${i}`, undefined, []),
      );
      fixture.detectChanges();

      const driversBtn = fixture.nativeElement.querySelector(
        ".editor-panel .drivers-pill",
      ) as HTMLElement;
      const availableSection = driversBtn?.closest(
        ".driver-pool-section",
      ) as HTMLElement;
      const heading = availableSection?.querySelector("h3") as HTMLElement;
      expect(availableSection).toBeTruthy();
      expect(driversBtn).toBeTruthy();
      expect(heading).toBeTruthy();
      expect(heading.scrollWidth).toBeLessThanOrEqual(heading.clientWidth + 1);
      expect(driversBtn.getBoundingClientRect().right).toBeLessThanOrEqual(
        availableSection.getBoundingClientRect().right,
      );
    });

    it("should allow valid sequential group change", () => {
      component["onGroupChange"](heat2, 2);
      expect(heat2.group).toBe(1);
      expect(component["errorMessage"]()).toBeUndefined();
    });

    it("should allow non-sequential group change", fakeAsync(() => {
      const targetHeat = component["localHeats"][1];
      fixture.detectChanges();
      tick();
      component["onGroupChange"](targetHeat, 3); // Group 1 exists, Group 3 is too far
      fixture.detectChanges();
      tick();

      expect(targetHeat.group).toBe(2);
      expect(component["errorMessage"]()).toBeUndefined();
    }));

    it("should prevent group change that causes participant to be in multiple groups", fakeAsync(() => {
      const targetHeat = component["localHeats"][1];
      targetHeat.heatDrivers = [new DriverHeatData("dhd2", p1, 0)];
      fixture.detectChanges();
      tick();

      component["onGroupChange"](targetHeat, 2);
      fixture.detectChanges();
      tick();

      expect(targetHeat.group).toBe(1);
      expect(component["errorMessage"]()).toBe(
        "RD_ERR_PARTICIPANT_MULTIPLE_GROUPS",
      );
    }));

    it("should prevent group change to less than 1", fakeAsync(() => {
      const targetHeat = component["localHeats"][1];
      fixture.detectChanges();
      tick();
      component["onGroupChange"](targetHeat, 0);
      fixture.detectChanges();
      tick();

      expect(targetHeat.group).toBe(-1);
      expect(component["errorMessage"]()).toBe("RD_ERR_GROUP_MIN_VALUE");
    }));

    it("should undo group change correctly", () => {
      component["onGroupChange"](component["localHeats"][1], 2);
      expect(component["localHeats"][1].group).toBe(1);

      component["undoManager"].undo();
      expect(component["localHeats"][1].group).toBe(0);
    });

    it("should redo group change correctly", () => {
      component["onGroupChange"](component["localHeats"][1], 2);
      component["undoManager"].undo();
      component["undoManager"].redo();
      expect(component["localHeats"][1].group).toBe(1);
    });

    it("should revert state on server save failure", () => {
      mockDataService.modifyHeats.and.returnValue(of({ success: false }));

      component["onGroupChange"](component["localHeats"][1], 2);
      // Server failure should trigger undo
      expect(component["localHeats"][1].group).toBe(0);
    });

    it("should reset tracking on successful save", () => {
      mockDataService.modifyHeats.and.returnValue(of({ success: true }));

      // Trigger a change (like changing a group index)
      component["onGroupChange"](component["localHeats"][1], 2);

      // Verify that after successful autosave, hasChanges() is false
      expect(component["undoManager"].hasChanges()).toBeFalse();
    });
  });

  describe("validateGroupSequence", () => {
    it("should be valid for empty heats", () => {
      const result = component["validateGroupSequence"]([]);
      expect(result.isValid).toBeTrue();
    });

    it("should be valid for single group", () => {
      const heat1 = new Heat("h1", 1, []);
      heat1.group = 0;
      const result = component["validateGroupSequence"]([heat1]);
      expect(result.isValid).toBeTrue();
    });

    it("should be valid if starting from non-zero", () => {
      const heat1 = new Heat("h1", 1, []);
      heat1.group = 1;
      const result = component["validateGroupSequence"]([heat1]);
      expect(result.isValid).toBeTrue();
    });

    it("should be valid if there is a gap", () => {
      const h1 = new Heat("h1", 1, []);
      h1.group = 0;
      const h2 = new Heat("h2", 2, []);
      h2.group = 2;
      const result = component["validateGroupSequence"]([h1, h2]);
      expect(result.isValid).toBeTrue();
    });
  });

  describe("onLaneCheck", () => {
    it("should perform lane equality checking and populate equalityReport and isHeatsEqual", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "D2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const heat1 = new Heat("h1", 1, [
        new DriverHeatData("dhd1", p1, 0),
        new DriverHeatData("dhd2", p2, 1),
      ]);
      const heat2 = new Heat("h2", 2, [
        new DriverHeatData("dhd3", p2, 0),
        new DriverHeatData("dhd4", p1, 1),
      ]);

      const track = createMockTrack();
      fixture.componentRef.setInput("trackInput", track);
      component["localHeats"] = [heat1, heat2];
      component["localParticipants"] = [p1, p2];

      component["onLaneCheck"]();

      expect(component["equalityReport"]).toBeDefined();
      expect(component["isHeatsEqual"]).toBeTrue();
    });

    it("should ignore empty lanes (Driver.isEmpty()) when checking lane equality", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const emptyParticipant = new RaceParticipant(
        "p-empty",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const heat1 = new Heat("h1", 1, [
        new DriverHeatData("dhd1", p1, 0),
        new DriverHeatData("dhd2", emptyParticipant, 1),
      ]);
      const heat2 = new Heat("h2", 2, [
        new DriverHeatData("dhd3", p1, 0),
        new DriverHeatData("dhd4", emptyParticipant, 1),
      ]);

      const track = createMockTrack();
      fixture.componentRef.setInput("trackInput", track);
      component["localHeats"] = [heat1, heat2];
      component["localParticipants"] = [p1, emptyParticipant];

      component["onLaneCheck"]();

      expect(component["isHeatsEqual"]).toBeTrue();
      expect(component["equalityReport"]?.[0]?.key).toBe("AM_REPORT_ALL_EQUAL");
    });

    it("should mark as unequal and add an empty heat warning if a heat is completely empty", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const heat1 = new Heat("h1", 1, []);
      const heat2 = new Heat("h2", 2, [new DriverHeatData("dhd3", p1, 0)]);

      const track = createMockTrack();
      fixture.componentRef.setInput("trackInput", track);
      component["localHeats"] = [heat1, heat2];
      component["localParticipants"] = [p1];

      component["onLaneCheck"]();

      expect(component["isHeatsEqual"]).toBeFalse();
      expect(component["equalityReport"]?.[0]?.key).toBe(
        "AM_REPORT_EMPTY_HEAT",
      );
      expect(component["equalityReport"]?.[0]?.params?.heat).toBe(1);
    });

    it("should populate equalityReport with summarized lane equality when drivers have unequal assignments in multi-driver races", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "Driver 1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "Driver 2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const p3 = new RaceParticipant(
        "p3",
        new Driver("d3", "Driver 3", "D3"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      // Heat 1: p2 on Lane 1, p3 on Lane 2 (p1 has 0 heats on Lane 1; p2 and p3 each have 1 heat on Lane 1 across heats)
      // Heat 2: p3 on Lane 1, p2 on Lane 2
      const heat1 = new Heat("h1", 1, [
        new DriverHeatData("dhd1", p2, 0),
        new DriverHeatData("dhd2", p3, 1),
      ]);
      const heat2 = new Heat("h2", 2, [
        new DriverHeatData("dhd3", p3, 0),
        new DriverHeatData("dhd4", p2, 1),
      ]);

      const track = createMockTrack();
      fixture.componentRef.setInput("trackInput", track);
      component["localHeats"] = [heat1, heat2];
      component["localParticipants"] = [p1, p2, p3];

      component["onLaneCheck"]();

      expect(component["isHeatsEqual"]).toBeFalse();
      expect(component["equalityReport"]?.length).toBeGreaterThan(0);
      const lane1Report = component["equalityReport"]?.find(
        (r) => r.params?.lane === 1,
      );
      expect(lane1Report?.key).toBe("AM_REPORT_LANE_DIFF_SINGLE");
      expect(lane1Report?.params?.driver).toBe("Driver 1");
      expect(lane1Report?.params?.count).toBe(0);
      expect(lane1Report?.params?.expectedCount).toBe(1);
    });

    it("should update isHeatsEqual but not open diagnostic report overlay when showModal is false", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "D2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const heat1 = new Heat("h1", 1, [
        new DriverHeatData("dhd1", p1, 0),
        new DriverHeatData("dhd2", p2, 1),
      ]);
      const heat2 = new Heat("h2", 2, [
        new DriverHeatData("dhd3", p2, 0),
        new DriverHeatData("dhd4", p1, 1),
      ]);

      const track = createMockTrack();
      fixture.componentRef.setInput("trackInput", track);
      component["localHeats"] = [heat1, heat2];
      component["localParticipants"] = [p1, p2];

      component["equalityReport"] = null;

      component["onLaneCheck"](false);

      expect(component["isHeatsEqual"]).toBeTrue();
      expect(component["equalityReport"]).toBeNull();
    });

    it("should call onLaneCheck(false) during component initialization to set isHeatsEqual", () => {
      spyOn(component as any, "onLaneCheck").and.callThrough();

      fixture.detectChanges();

      expect(component["onLaneCheck"]).toHaveBeenCalledWith(false);
      expect(component["isHeatsEqual"]).toBeFalse();
    });

    it("should call onLaneCheck(false) during autoSave to update isHeatsEqual", fakeAsync(() => {
      fixture.detectChanges();

      spyOn(component as any, "onLaneCheck").and.callThrough();

      component["autoSave"]();
      tick();

      expect(component["onLaneCheck"]).toHaveBeenCalledWith(false);
    }));

    it("should bind isHeatsEqual to EditorTitleComponent's isHeatsEqual input", () => {
      fixture.detectChanges();

      const editorTitleEl = fixture.debugElement.query(
        By.directive(EditorTitleComponent),
      );
      expect(editorTitleEl).toBeTruthy();

      component["isHeatsEqual"] = false;
      fixture.detectChanges();
      expect(editorTitleEl.componentInstance.isHeatsEqual()).toBeFalse();

      component["isHeatsEqual"] = true;
      fixture.detectChanges();
      expect(editorTitleEl.componentInstance.isHeatsEqual()).toBeTrue();
    });
  });

  describe("collapsible available drivers sidebar height", () => {
    let container: HTMLDivElement;
    let styleElement: HTMLStyleElement;

    beforeEach(() => {
      // Inject a style to disable transitions/animations completely for instant layout updates
      styleElement = document.createElement("style");
      styleElement.innerHTML = `
        * {
          transition: none !important;
          transition-duration: 0s !important;
          animation: none !important;
        }
      `;
      document.head.appendChild(styleElement);

      container = document.createElement("div");
      container.style.height = "800px";
      container.style.display = "flex";
      container.style.flexDirection = "column";
      document.body.appendChild(container);
      container.appendChild(fixture.nativeElement);
    });

    afterEach(() => {
      if (container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
      if (styleElement && styleElement.parentNode) {
        styleElement.parentNode.removeChild(styleElement);
      }
    });

    it("should give more height to the racing list when available drivers pool is collapsed", () => {
      fixture.detectChanges();
      // Setup elements with styling
      const editorPanel = fixture.nativeElement.querySelector(
        ".editor-panel",
      ) as HTMLElement;
      expect(editorPanel).toBeTruthy();
      editorPanel.style.height = "500px";
      editorPanel.style.display = "flex";
      editorPanel.style.flexDirection = "column";

      // Mock participants and drivers to simulate a real pool layout
      component["databaseParticipants"] = [
        new Driver("d-avail", "Avail Driver", "Avail"),
      ];
      component["driverPool"] = [
        new RaceParticipant(
          "rp-racing",
          new Driver("d-racing", "Racing Driver", "Racing"),
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          100,
        ),
      ];

      // Toggle first to ensure starting at expanded state
      component["isAvailableDriversCollapsed"] = false;
      fixture.detectChanges();

      const poolSections = fixture.nativeElement.querySelectorAll(
        ".driver-pool-section",
      );
      expect(poolSections.length).toBe(2);

      const racingSection = poolSections[0] as HTMLElement;
      const availableSection = poolSections[1] as HTMLElement;

      // Get original height of racing drivers pool section when expanded
      const heightExpanded = racingSection.offsetHeight;

      // Collapse available drivers pool
      component["toggleAvailableDrivers"]();
      fixture.detectChanges();

      expect(component["isAvailableDriversCollapsed"]).toBeTrue();
      expect(availableSection.classList.contains("collapsed")).toBeTrue();

      // Get new height of racing drivers pool section when collapsed
      const heightCollapsed = racingSection.offsetHeight;

      // Verification: the racing pool height must be significantly larger when available drivers is collapsed
      expect(heightCollapsed).toBeGreaterThan(heightExpanded);
    });

    it("should collapse and expand the racing drivers list when its header is clicked", () => {
      component["isRacingDriversCollapsed"] = false;
      component["isAvailableDriversCollapsed"] = false;
      fixture.detectChanges();

      const poolSections = fixture.nativeElement.querySelectorAll(
        ".driver-pool-section",
      );
      const racingSection = poolSections[0] as HTMLElement;
      const availableSection = poolSections[1] as HTMLElement;
      const racingHeader = racingSection.querySelector(
        ".section-header.clickable",
      ) as HTMLElement;
      expect(racingHeader).toBeTruthy();

      const availableHeightExpanded = availableSection.offsetHeight;

      racingHeader.click();
      fixture.detectChanges();

      expect(component["isRacingDriversCollapsed"]).toBeTrue();
      expect(racingSection.classList.contains("collapsed")).toBeTrue();
      expect(availableSection.offsetHeight).toBeGreaterThan(
        availableHeightExpanded,
      );

      racingHeader.click();
      fixture.detectChanges();
      expect(component["isRacingDriversCollapsed"]).toBeFalse();
      expect(racingSection.classList.contains("collapsed")).toBeFalse();
    });

    it("should display nickname prominently followed by driver name in racing and available lists", () => {
      fixture.detectChanges();
      const d1 = new Driver("d1", "Charlie", "Speedy");
      const d2 = new Driver("d2", "Alice", "");
      const d3 = new Driver("d3", "Bob", "Drift King");
      const team = new Team("t1", "Team Alpha", undefined, ["d1", "d2"]);

      component["driverPool"] = [createParticipantFromDriver(d1)];
      component["databaseParticipants"] = [d2, d3, team];
      fixture.detectChanges();

      const racingName = fixture.nativeElement.querySelector(
        "#driver-pool .driver-item .driver-name-text",
      ) as HTMLElement;
      const racingMeta = fixture.nativeElement.querySelector(
        "#driver-pool .driver-item .driver-meta-text",
      ) as HTMLElement;
      expect(racingName.textContent?.trim()).toBe("Speedy");
      expect(racingMeta.textContent?.trim()).toBe("Charlie");

      const availItems = Array.from(
        fixture.nativeElement.querySelectorAll(
          "#database-drivers .driver-item",
        ),
      ) as HTMLElement[];
      expect(availItems.length).toBe(3);

      // Driver without nickname falls back to name
      expect(
        availItems[0].querySelector(".driver-name")?.textContent?.trim(),
      ).toBe("Alice");
      expect(
        availItems[0].querySelector(".driver-meta")?.textContent?.trim(),
      ).toBe("Alice");

      // Driver with nickname shows nickname prominently, then name
      expect(
        availItems[1].querySelector(".driver-name")?.textContent?.trim(),
      ).toBe("Drift King");
      expect(
        availItems[1].querySelector(".driver-meta")?.textContent?.trim(),
      ).toBe("Bob");

      // Team keeps team name + driver count
      expect(
        availItems[2].querySelector(".driver-name")?.textContent?.trim(),
      ).toBe("Team Alpha");
      expect(
        availItems[2].querySelector(".driver-meta")?.textContent?.trim(),
      ).toContain("RDS_TEAM_DRIVERS");
    });
  });

  describe("seeding order maintenance and preservation", () => {
    it("should sort participants by seed order on retrieval", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        3,
        100,
      ); // seed 3
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "D2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        100,
      ); // seed 1
      const p3 = new RaceParticipant(
        "p3",
        new Driver("d3", "D3", "D3"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
        100,
      ); // seed 2

      fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
      fixture.detectChanges();

      const sorted = component.participants();
      expect(sorted[0].objectId).toBe("p2");
      expect(sorted[1].objectId).toBe("p3");
      expect(sorted[2].objectId).toBe("p1");
    });

    it("should correctly re-order participants inside the driver pool via onDrop", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        100,
      );
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "D2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
        100,
      );
      const p3 = new RaceParticipant(
        "p3",
        new Driver("d3", "D3", "D3"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        3,
        100,
      );

      fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
      fixture.detectChanges();

      // Trigger a drag and drop re-order (moving p1 to position after p2)
      const event: any = {
        container: { id: "driver-pool", data: [p1, p2, p3] },
        previousContainer: { id: "driver-pool", data: [p1, p2, p3] },
        item: { data: p1 },
        previousIndex: 0,
        currentIndex: 1,
      };

      component["onDrop"](event);

      expect(component["localParticipants"][0].objectId).toBe("p2");
      expect(component["localParticipants"][1].objectId).toBe("p1");
      expect(component["localParticipants"][2].objectId).toBe("p3");
    });

    it("should correctly insert new driver from database at the dropped index", () => {
      const p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "D1", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        100,
      );
      const p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "D2", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
        100,
      );
      const newDriver = new Driver("d3", "D3", "D3");

      fixture.componentRef.setInput("participantsInput", [p1, p2]);
      component["allDrivers"] = [newDriver];
      fixture.detectChanges();

      mockValidationService.validate.and.returnValue({ isValid: true });

      // Dropping d3 at index 1 (between p1 and p2)
      const event: any = {
        container: { id: "driver-pool", data: [p1, p2] },
        previousContainer: { id: "database-drivers", data: [newDriver] },
        item: { data: newDriver },
        previousIndex: 0,
        currentIndex: 1,
      };

      component["onDrop"](event);

      // Verify new participant is inserted at index 1
      expect(component["localParticipants"][0].objectId).toBe("p1");
      expect(component["localParticipants"][1].driver.name).toBe("D3");
      expect(component["localParticipants"][2].objectId).toBe("p2");
    });

    it("should call openModifyHeats on initialization", () => {
      fixture.detectChanges();
      expect(mockDataService.openModifyHeats).toHaveBeenCalled();
    });
  });

  describe("ngOnDestroy finalization", () => {
    it("should always call finalizeModifyHeats when destroyed", () => {
      // Setup with no started heats
      const heat1 = new Heat("h1", 1, [], [], false);
      const heat2 = new Heat("h2", 2, [], [], false);
      component["localHeats"] = [heat1, heat2];

      fixture.detectChanges();

      // Destroy the component
      fixture.destroy();

      expect(mockDataService.finalizeModifyHeats).toHaveBeenCalled();
    });

    it("should call finalizeModifyHeats even when all heats are started", () => {
      // Setup with all started heats
      const heat1 = new Heat("h1", 1, [], [], true);
      component["localHeats"] = [heat1];
      fixture.componentRef.setInput("raceStateInput", RaceState.HEAT_OVER);

      fixture.detectChanges();

      fixture.destroy();

      expect(mockDataService.finalizeModifyHeats).toHaveBeenCalled();
    });

    it("should call finalizeModifyHeats when some heats started and some not", () => {
      // Setup with mixed started/unstarted heats (the original bug scenario)
      const heat1 = new Heat("h1", 1, [], [], true); // started
      const heat2 = new Heat("h2", 2, [], [], false); // not started
      component["localHeats"] = [heat1, heat2];

      fixture.destroy();

      expect(mockDataService.finalizeModifyHeats).toHaveBeenCalled();
    });

    it("should correctly calculate teammate data, styles, and stats", () => {
      const driver1 = new Driver("d1", "Driver 1", "D1");
      const driver2 = new Driver("d2", "Driver 2", "D2");
      const team = new Team("t1", "Team 1", undefined, ["d1", "d2"]);
      const rp = new RaceParticipant(
        "rp1",
        driver1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
        0,
        0,
        team,
      );
      const dhd = new DriverHeatData("dhd1", rp, 0, driver1);

      component["allDrivers"] = [driver1, driver2];
      expect(component["isTeamLane"](dhd)).toBeTrue();
      expect(component["getTeammates"](dhd).length).toBe(2);

      const style = component["getDropdownArrowBg"]("#ff0000");
      expect(style).toBeDefined();

      const meta = component["getHeatDriverMeta"](dhd);
      expect(meta).toBe("D1");

      const stats = component["getDriverStats"](dhd, "d1");
      expect(stats).toContain("0");
    });

    it("should handle onTeammateChange", () => {
      const driver1 = new Driver("d1", "Driver 1", "D1");
      const driver2 = new Driver("d2", "Driver 2", "D2");
      const team = new Team("t1", "Team 1", undefined, ["d1", "d2"]);
      const rp = new RaceParticipant(
        "rp1",
        driver1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
        0,
        0,
        team,
      );
      const dhd = new DriverHeatData("dhd1", rp, 0, driver1);
      const heat = new Heat("h1", 1, [dhd], [], false);

      component["allDrivers"] = [driver1, driver2];
      component["localHeats"] = [heat];

      const mockEvent: any = { target: { value: "d2" } };
      component["onTeammateChange"](0, dhd, mockEvent);

      expect(
        component["localHeats"][0].heatDrivers[0].actualDriver?.entity_id,
      ).toBe("d2");
    });

    it("should handle navigation to team manager and driver manager", () => {
      const router = TestBed.inject(Router);
      component.onManageTeams();
      expect(router.navigate).toHaveBeenCalledWith(
        ["/team-editor"],
        jasmine.any(Object),
      );

      component.onManageDrivers();
      expect(router.navigate).toHaveBeenCalledWith(
        ["/driver-editor"],
        jasmine.any(Object),
      );
    });

    it("should handle exit confirmation and cancellation", () => {
      const router = TestBed.inject(Router);
      spyOn(component.close, "emit");

      (component as any).onExitCancel();
      expect((component as any).showExitConfirmation).toBeFalse();

      (component as any).onExitConfirm();
      expect(component.close.emit).toHaveBeenCalledWith(false);
      expect(router.navigateByUrl).toHaveBeenCalled();
    });

    it("should handle ack modal close and canSave evaluation", () => {
      (component as any).showAckModal = true;
      (component as any).onAckModalClose();
      expect((component as any).showAckModal).toBeFalse();

      expect(component.canSave).toBeDefined();
      expect(component.currentValidationError).toBeDefined();
    });
    describe("Zoom Support", () => {
      it("should update zoomLevel and bind it to the heats grid", () => {
        const track = createMockTrack();
        const race = createMockRace(track);
        const heat1 = new Heat("h1", 1, []);
        fixture.componentRef.setInput("raceInput", race);
        fixture.componentRef.setInput("heatsInput", [heat1]);
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const grid = compiled.querySelector(".heats-grid") as HTMLElement;
        expect(grid).toBeTruthy();
        expect(grid.style.zoom).toBe("1");

        component.zoomLevel = 80;
        fixture.detectChanges();
        expect(grid.style.zoom).toBe("0.8");
      });
    });

    describe("Heat Drag and Drop (Swap and Move Between Heats)", () => {
      let heat1: Heat;
      let heat2: Heat;
      let heat3: Heat;
      let heat4: Heat;

      beforeEach(() => {
        const track = createMockTrack();
        const race = createMockRace(track);
        heat1 = new Heat("h1", 1, [], []);
        heat2 = new Heat("h2", 2, [], []);
        heat3 = new Heat("h3", 3, [], []);
        heat4 = new Heat("h4", 4, [], []);

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("raceInput", race);
        fixture.componentRef.setInput("heatsInput", [
          heat1,
          heat2,
          heat3,
          heat4,
        ]);
        fixture.detectChanges();
      });

      it("should track dragging lifecycle through onHeatDragStarted and onHeatDragEnded", () => {
        (component as any)["heatDropAction"] = {
          type: "swap",
          targetIndex: 2,
        };
        (component as any)["hoveredHeatIdx"] = 2;

        (component as any)["onHeatDragStarted"]();
        expect((component as any)["isDraggingHeat"]).toBeTrue();
        expect((component as any)["heatDropAction"]).toBeNull();
        expect((component as any)["hoveredHeatIdx"]).toBe(-1);

        (component as any)["heatDropAction"] = {
          type: "insert",
          slotIndex: 1,
        };
        (component as any)["hoveredHeatIdx"] = 1;

        (component as any)["onHeatDragEnded"]();
        expect((component as any)["isDraggingHeat"]).toBeFalse();
        expect((component as any)["heatDropAction"]).toBeNull();
        expect((component as any)["hoveredHeatIdx"]).toBe(-1);
      });

      it("should detect insert action on left 20% of card when hovering", () => {
        (component as any)["isDraggingHeat"] = true;
        const mockCardEl = {
          getBoundingClientRect: () => ({
            left: 100,
            right: 300,
            width: 200,
            top: 50,
            bottom: 250,
            height: 200,
          }),
        };
        const mockEvent = { currentTarget: mockCardEl, clientX: 120 } as any;

        (component as any)["onHeatMouseEnter"](2, mockEvent);
        expect((component as any)["heatDropAction"]).toEqual({
          type: "insert",
          slotIndex: 2,
        });
        expect(component["activeInsertSlot"]).toBe(2);
        expect((component as any)["hoveredHeatIdx"]).toBe(-1);
      });

      it("should detect insert action on right 20% of card when hovering", () => {
        (component as any)["isDraggingHeat"] = true;
        const mockCardEl = {
          getBoundingClientRect: () => ({
            left: 100,
            right: 300,
            width: 200,
            top: 50,
            bottom: 250,
            height: 200,
          }),
        };
        const mockEvent = { currentTarget: mockCardEl, clientX: 280 } as any;

        (component as any)["onHeatMouseMove"](1, mockEvent);
        expect((component as any)["heatDropAction"]).toEqual({
          type: "insert",
          slotIndex: 2,
        });
        expect(component["activeInsertSlot"]).toBe(2);
        expect((component as any)["hoveredHeatIdx"]).toBe(-1);
      });

      it("should detect swap action on middle 60% of card when hovering", () => {
        (component as any)["isDraggingHeat"] = true;
        const mockCardEl = {
          getBoundingClientRect: () => ({
            left: 100,
            right: 300,
            width: 200,
            top: 50,
            bottom: 250,
            height: 200,
          }),
        };
        const mockEvent = { currentTarget: mockCardEl, clientX: 200 } as any;

        (component as any)["onHeatMouseMove"](2, mockEvent);
        expect((component as any)["heatDropAction"]).toEqual({
          type: "swap",
          targetIndex: 2,
        });
        expect(component["activeInsertSlot"]).toBe(-1);
        expect((component as any)["hoveredHeatIdx"]).toBe(2);
        expect(component["isHeatSwapHighlight"](2, heat3)).toBeTrue();
        expect(component["isHeatSwapHighlight"](1, heat2)).toBeFalse();
      });

      it("should not allow swap or insert before started heats during hover", () => {
        (component as any)["localHeats"][0].started = true;
        (component as any)["isDraggingHeat"] = true;
        const mockCardEl = {
          getBoundingClientRect: () => ({
            left: 100,
            right: 300,
            width: 200,
            top: 50,
            bottom: 250,
            height: 200,
          }),
        };
        const middleEvent = {
          currentTarget: mockCardEl,
          clientX: 200,
        } as any;
        (component as any)["onHeatMouseMove"](0, middleEvent);
        expect((component as any)["heatDropAction"]).toBeNull();

        const leftEvent = { currentTarget: mockCardEl, clientX: 110 } as any;
        (component as any)["onHeatMouseMove"](0, leftEvent);
        expect((component as any)["heatDropAction"]).toBeNull();
      });

      it("should ignore mouseenter/mousemove if not dragging", () => {
        (component as any)["isDraggingHeat"] = false;
        const mockCardEl = {
          getBoundingClientRect: () => ({
            left: 100,
            right: 300,
            width: 200,
            top: 50,
            bottom: 250,
            height: 200,
          }),
        };
        const mockEvent = { currentTarget: mockCardEl, clientX: 200 } as any;
        (component as any)["onHeatMouseMove"](1, mockEvent);
        expect((component as any)["heatDropAction"]).toBeNull();
      });

      it("should handle onHeatHover for swap and reset", () => {
        (component as any)["isDraggingHeat"] = true;
        (component as any)["onHeatHover"](2);
        expect((component as any)["heatDropAction"]).toEqual({
          type: "swap",
          targetIndex: 2,
        });
        expect((component as any)["hoveredHeatIdx"]).toBe(2);

        (component as any)["onHeatHover"](-1);
        expect((component as any)["heatDropAction"]).toBeNull();
        expect((component as any)["hoveredHeatIdx"]).toBe(-1);
      });

      it("should execute heat swap on drop when action is swap", () => {
        spyOn(component as any, "autoSave").and.callThrough();
        spyOn(
          (component as any)["undoManager"],
          "captureState",
        ).and.callThrough();

        (component as any)["isDraggingHeat"] = true;
        (component as any)["heatDropAction"] = {
          type: "swap",
          targetIndex: 2,
        };

        const mockDropEvent: any = {
          item: { data: heat2 },
        };

        (component as any)["onHeatDrop"](mockDropEvent);

        expect(
          (component as any)["localHeats"].map((h: Heat) => h.objectId),
        ).toEqual(["h1", "h3", "h2", "h4"]);
        expect(
          (component as any)["localHeats"].map((h: Heat) => h.heatNumber),
        ).toEqual([1, 2, 3, 4]);
        expect(
          (component as any)["undoManager"].captureState,
        ).toHaveBeenCalled();
        expect((component as any)["autoSave"]).toHaveBeenCalled();
        expect((component as any)["isDraggingHeat"]).toBeFalse();
        expect((component as any)["heatDropAction"]).toBeNull();
      });

      it("should execute heat insert (move forward between heats) on drop", () => {
        spyOn(component as any, "autoSave").and.callThrough();
        spyOn(
          (component as any)["undoManager"],
          "captureState",
        ).and.callThrough();

        (component as any)["isDraggingHeat"] = true;
        (component as any)["heatDropAction"] = {
          type: "insert",
          slotIndex: 3,
        };

        const mockDropEvent: any = {
          item: { data: heat1 },
        };

        (component as any)["onHeatDrop"](mockDropEvent);

        expect(
          (component as any)["localHeats"].map((h: Heat) => h.objectId),
        ).toEqual(["h2", "h3", "h1", "h4"]);
        expect(
          (component as any)["localHeats"].map((h: Heat) => h.heatNumber),
        ).toEqual([1, 2, 3, 4]);
        expect(
          (component as any)["undoManager"].captureState,
        ).toHaveBeenCalled();
        expect((component as any)["autoSave"]).toHaveBeenCalled();
      });

      it("should execute heat insert (move backward between heats) on drop", () => {
        spyOn(component as any, "autoSave").and.callThrough();
        spyOn(
          (component as any)["undoManager"],
          "captureState",
        ).and.callThrough();

        (component as any)["isDraggingHeat"] = true;
        (component as any)["heatDropAction"] = {
          type: "insert",
          slotIndex: 1,
        };

        const mockDropEvent: any = {
          item: { data: heat4 },
        };

        (component as any)["onHeatDrop"](mockDropEvent);

        expect(
          (component as any)["localHeats"].map((h: Heat) => h.objectId),
        ).toEqual(["h1", "h4", "h2", "h3"]);
        expect(
          (component as any)["localHeats"].map((h: Heat) => h.heatNumber),
        ).toEqual([1, 2, 3, 4]);
        expect(
          (component as any)["undoManager"].captureState,
        ).toHaveBeenCalled();
        expect((component as any)["autoSave"]).toHaveBeenCalled();
      });

      it("should not reorder heats if dragged heat is started", () => {
        spyOn(component as any, "autoSave");
        (component as any)["localHeats"][1].started = true;

        (component as any)["isDraggingHeat"] = true;
        (component as any)["heatDropAction"] = {
          type: "swap",
          targetIndex: 3,
        };

        const mockDropEvent: any = {
          item: { data: (component as any)["localHeats"][1] },
        };

        (component as any)["onHeatDrop"](mockDropEvent);

        expect(
          (component as any)["localHeats"].map((h: Heat) => h.objectId),
        ).toEqual(["h1", "h2", "h3", "h4"]);
        expect((component as any)["autoSave"]).not.toHaveBeenCalled();
      });

      it("should not reorder heats if inserting at or before last started heat", () => {
        spyOn(component as any, "autoSave");
        (component as any)["localHeats"][0].started = true;

        (component as any)["isDraggingHeat"] = true;
        (component as any)["heatDropAction"] = {
          type: "insert",
          slotIndex: 0,
        };

        const mockDropEvent: any = {
          item: { data: (component as any)["localHeats"][2] },
        };

        (component as any)["onHeatDrop"](mockDropEvent);

        expect(
          (component as any)["localHeats"].map((h: Heat) => h.objectId),
        ).toEqual(["h1", "h2", "h3", "h4"]);
        expect((component as any)["autoSave"]).not.toHaveBeenCalled();
      });

      it("should compute action from dropPoint when heatDropAction is not pre-set", () => {
        spyOn(component as any, "getHeatCardBounds").and.returnValue([
          {
            index: 0,
            rect: {
              left: 0,
              right: 100,
              top: 0,
              bottom: 100,
              width: 100,
              height: 100,
            },
          },
          {
            index: 1,
            rect: {
              left: 120,
              right: 220,
              top: 0,
              bottom: 100,
              width: 100,
              height: 100,
            },
          },
        ]);
        spyOn(component as any, "autoSave");

        const mockDropEvent: any = {
          item: { data: heat4 },
          dropPoint: { x: 110, y: 50 },
        };

        (component as any)["heatDropAction"] = null;
        (component as any)["onHeatDrop"](mockDropEvent);

        expect(
          (component as any)["localHeats"].map((h: Heat) => h.objectId),
        ).toEqual(["h1", "h4", "h2", "h3"]);
        expect((component as any)["autoSave"]).toHaveBeenCalled();
      });
    });
  });

  describe("Driver Highlighting", () => {
    let p1: RaceParticipant;
    let p2: RaceParticipant;
    let heat1: Heat;
    let heat2: Heat;

    beforeEach(() => {
      const d1 = new Driver("d1", "Austin", "Austin");
      const d2 = new Driver("d2", "Bob", "Bob");
      p1 = new RaceParticipant("rp1", d1, 0, 0, 0, 0, 0, 0, 0, 0, 100);
      p2 = new RaceParticipant("rp2", d2, 0, 0, 0, 0, 0, 0, 0, 0, 100);

      heat1 = new Heat("h1", 1, [new DriverHeatData("dhd1", p1, 0)]);
      heat2 = new Heat("h2", 2, [
        new DriverHeatData("dhd2", p2, 0),
        new DriverHeatData("dhd3", p1, 1),
      ]);

      const track = createMockTrack();
      fixture.componentRef.setInput("raceInput", createMockRace(track));
      fixture.componentRef.setInput("trackInput", track);
      fixture.componentRef.setInput("participantsInput", [p1, p2]);
      fixture.componentRef.setInput("heatsInput", [heat1, heat2]);
      fixture.componentRef.setInput("raceStateInput", RaceState.NOT_STARTED);

      fixture.detectChanges();
    });

    it("should toggle driver highlight on and off when driver name is clicked in driver pool", () => {
      expect(component["isDriverHighlighted"](p1)).toBeFalse();
      expect(component["getDriverHighlightColor"](p1)).toBeNull();

      // Click on p1 driver name in the driver pool
      const poolDriverNames = fixture.debugElement.queryAll(
        By.css("#driver-pool .driver-name"),
      );
      expect(poolDriverNames.length).toBeGreaterThanOrEqual(1);

      poolDriverNames[0].nativeElement.click();
      fixture.detectChanges();

      expect(component["isDriverHighlighted"](p1)).toBeTrue();
      const color1 = component["getDriverHighlightColor"](p1);
      expect(color1).toBeTruthy();

      // DOM check in driver pool
      const poolDriverItems = fixture.debugElement.queryAll(
        By.css("#driver-pool .driver-item"),
      );
      expect(
        poolDriverItems[0].nativeElement.classList.contains(
          "driver-highlighted",
        ),
      ).toBeTrue();
      const badge = poolDriverNames[0].query(By.css(".driver-highlight-badge"));
      expect(badge).toBeTruthy();

      // DOM check in heats: p1 races in Heat 1 Lane 0 and Heat 2 Lane 1
      const heat1Lane0 = fixture.debugElement.query(
        By.css("#heat-0-lane-0 .driver-item.populated"),
      );
      expect(
        heat1Lane0.nativeElement.classList.contains("driver-highlighted"),
      ).toBeTrue();

      const heat2Lane1 = fixture.debugElement.query(
        By.css("#heat-1-lane-1 .driver-item.populated"),
      );
      expect(
        heat2Lane1.nativeElement.classList.contains("driver-highlighted"),
      ).toBeTrue();

      // p2 in Heat 2 Lane 0 is not highlighted
      const heat2Lane0 = fixture.debugElement.query(
        By.css("#heat-1-lane-0 .driver-item.populated"),
      );
      expect(
        heat2Lane0.nativeElement.classList.contains("driver-highlighted"),
      ).toBeFalse();

      // Click p1 again to remove highlight
      poolDriverNames[0].nativeElement.click();
      fixture.detectChanges();

      expect(component["isDriverHighlighted"](p1)).toBeFalse();
      expect(component["getDriverHighlightColor"](p1)).toBeNull();
      expect(
        poolDriverItems[0].nativeElement.classList.contains(
          "driver-highlighted",
        ),
      ).toBeFalse();
      expect(
        heat1Lane0.nativeElement.classList.contains("driver-highlighted"),
      ).toBeFalse();
      expect(
        heat2Lane1.nativeElement.classList.contains("driver-highlighted"),
      ).toBeFalse();
    });

    it("should allow any number of drivers to be highlighted concurrently with different colors", () => {
      const poolDriverNames = fixture.debugElement.queryAll(
        By.css("#driver-pool .driver-name"),
      );

      // Highlight p1
      poolDriverNames[0].nativeElement.click();
      // Highlight p2
      poolDriverNames[1].nativeElement.click();
      fixture.detectChanges();

      expect(component["isDriverHighlighted"](p1)).toBeTrue();
      expect(component["isDriverHighlighted"](p2)).toBeTrue();

      const color1 = component["getDriverHighlightColor"](p1);
      const color2 = component["getDriverHighlightColor"](p2);
      expect(color1).toBeTruthy();
      expect(color2).toBeTruthy();
      expect(color1).not.toBe(color2);

      // Both should be highlighted with their respective distinct colors in Heat 2
      const heat2Lane0 = fixture.debugElement.query(
        By.css("#heat-1-lane-0 .driver-item.populated"),
      );
      const heat2Lane1 = fixture.debugElement.query(
        By.css("#heat-1-lane-1 .driver-item.populated"),
      );

      expect(
        heat2Lane0.nativeElement.classList.contains("driver-highlighted"),
      ).toBeTrue();
      expect(
        heat2Lane1.nativeElement.classList.contains("driver-highlighted"),
      ).toBeTrue();
      expect(
        heat2Lane0.nativeElement.style.getPropertyValue(
          "--driver-highlight-color",
        ),
      ).toBe(color2);
      expect(
        heat2Lane1.nativeElement.style.getPropertyValue(
          "--driver-highlight-color",
        ),
      ).toBe(color1);
    });

    it("should toggle highlight when clicking driver name in a heat lane", () => {
      const heat1Lane0Name = fixture.debugElement.query(
        By.css("#heat-0-lane-0 .driver-name"),
      );
      expect(heat1Lane0Name).toBeTruthy();

      heat1Lane0Name.nativeElement.click();
      fixture.detectChanges();

      expect(component["isDriverHighlighted"](p1)).toBeTrue();

      // Check that p1 is also highlighted in Heat 2 Lane 1 and driver pool
      const heat2Lane1 = fixture.debugElement.query(
        By.css("#heat-1-lane-1 .driver-item.populated"),
      );
      expect(
        heat2Lane1.nativeElement.classList.contains("driver-highlighted"),
      ).toBeTrue();

      const poolDriverItem0 = fixture.debugElement.query(
        By.css("#driver-pool .driver-item"),
      );
      expect(
        poolDriverItem0.nativeElement.classList.contains("driver-highlighted"),
      ).toBeTrue();

      // Click p1's name in Heat 2 Lane 1 to remove highlight
      const heat2Lane1Name = fixture.debugElement.query(
        By.css("#heat-1-lane-1 .driver-name"),
      );
      heat2Lane1Name.nativeElement.click();
      fixture.detectChanges();

      expect(component["isDriverHighlighted"](p1)).toBeFalse();
      expect(
        heat2Lane1.nativeElement.classList.contains("driver-highlighted"),
      ).toBeFalse();
    });

    it("should allow highlighting drivers even in a started heat", () => {
      heat1.started = true;
      fixture.detectChanges();

      const heat1Lane0Name = fixture.debugElement.query(
        By.css("#heat-0-lane-0 .driver-name"),
      );
      heat1Lane0Name.nativeElement.click();
      fixture.detectChanges();

      expect(component["isDriverHighlighted"](p1)).toBeTrue();
    });

    it("should stop dblclick propagation on driver name", () => {
      spyOn<any>(component, "onRemoveFromRacing");
      spyOn<any>(component, "onRemoveFromHeat");

      const poolDriverName = fixture.debugElement.query(
        By.css("#driver-pool .driver-name"),
      );
      const dblClickEvent = new MouseEvent("dblclick", {
        bubbles: true,
        cancelable: true,
      });
      poolDriverName.nativeElement.dispatchEvent(dblClickEvent);

      expect((component as any)["onRemoveFromRacing"]).not.toHaveBeenCalled();

      const heatLaneName = fixture.debugElement.query(
        By.css("#heat-0-lane-0 .driver-name"),
      );
      heatLaneName.nativeElement.dispatchEvent(dblClickEvent);
      expect((component as any)["onRemoveFromHeat"]).not.toHaveBeenCalled();
    });

    it("should ignore non-left click events", () => {
      const rightClickEvent = new MouseEvent("click", { button: 2 });
      component["toggleDriverHighlight"](p1, rightClickEvent);

      expect(component["isDriverHighlighted"](p1)).toBeFalse();
    });

    it("should clean up driver highlight when driver is removed from racing", () => {
      component["toggleDriverHighlight"](p1);
      expect(component["isDriverHighlighted"](p1)).toBeTrue();

      mockDataService.modifyHeats.and.returnValue(of({ success: true }));
      component["onRemoveFromRacing"](p1);

      expect(component["isDriverHighlighted"](p1)).toBeFalse();
    });

    it("should clear all highlights when clearDriverHighlights is called", () => {
      component["toggleDriverHighlight"](p1);
      component["toggleDriverHighlight"](p2);
      expect(component["isDriverHighlighted"](p1)).toBeTrue();
      expect(component["isDriverHighlighted"](p2)).toBeTrue();

      component["clearDriverHighlights"]();

      expect(component["isDriverHighlighted"](p1)).toBeFalse();
      expect(component["isDriverHighlighted"](p2)).toBeFalse();
    });
  });

  describe("Original Heat Tag", () => {
    let heat1: Heat;
    let heat2: Heat;

    beforeEach(() => {
      heat1 = new Heat("h1", 1, [], [], false);
      heat2 = new Heat("h2", 2, [], [], false);
      fixture.componentRef.setInput("heatsInput", [heat1, heat2]);
      fixture.componentRef.setInput("trackInput", createMockTrack());
      component.ngOnInit();
      fixture.detectChanges();
    });

    it("should initialize localHeats with originalHeatNumber matching initial heat numbers", () => {
      expect(component["localHeats"][0].originalHeatNumber).toBe(1);
      expect(component["localHeats"][1].originalHeatNumber).toBe(2);
    });

    it("should return the original heat number string in getOriginalHeatDisplay", () => {
      expect(component.getOriginalHeatDisplay(component["localHeats"][0])).toBe(
        "1",
      );
      expect(component.getOriginalHeatDisplay(component["localHeats"][1])).toBe(
        "2",
      );
    });

    it("should return '--' for newly added heats in getOriginalHeatDisplay", () => {
      component["onAddHeat"]();
      const addedHeat = component["localHeats"][2];
      expect(component.getOriginalHeatDisplay(addedHeat)).toBe("--");
    });

    it("should fallback to heatsInput when heat.originalHeatNumber is undefined", () => {
      const heatWithoutOrig = new Heat("h1", 1, [], [], false);
      expect(component.getOriginalHeatDisplay(heatWithoutOrig)).toBe("1");

      const unknownHeat = new Heat("unknown", 99, [], [], false);
      expect(component.getOriginalHeatDisplay(unknownHeat)).toBe("--");
    });

    it("should hide redundant original heat tag when heat matches its original number", () => {
      expect(
        component.shouldShowOriginalHeatTag(component["localHeats"][0]),
      ).toBeFalse();
      expect(
        component.shouldShowOriginalHeatTag(component["localHeats"][1]),
      ).toBeFalse();
      const tags = fixture.debugElement.queryAll(By.css(".original-heat-tag"));
      expect(tags.length).toBe(0);
    });

    it("should render '--' with is-new class for newly added heat in the DOM", () => {
      component["onAddHeat"]();
      fixture.detectChanges();

      const tags = fixture.debugElement.queryAll(By.css(".original-heat-tag"));
      expect(tags.length).toBe(1);

      const newTagEl = tags[0].nativeElement as HTMLElement;
      expect(newTagEl.getAttribute("data-original-heat")).toBe("--");
      expect(newTagEl.textContent?.trim()).toBe("· #--");
      expect(newTagEl.classList.contains("is-new")).toBeTrue();
    });

    it("should preserve original heat numbers after swapping heats", () => {
      const action = { type: "swap" as const, targetIndex: 1 };
      const reorderResult = executeHeatReorder(
        component["localHeats"],
        0,
        action,
      );
      expect(reorderResult.reordered).toBeTrue();
      component["localHeats"] = reorderResult.newHeats;
      fixture.detectChanges();

      expect(component["localHeats"][0].heatNumber).toBe(1);
      expect(component["localHeats"][0].originalHeatNumber).toBe(2);
      expect(component.getOriginalHeatDisplay(component["localHeats"][0])).toBe(
        "2",
      );

      expect(component["localHeats"][1].heatNumber).toBe(2);
      expect(component["localHeats"][1].originalHeatNumber).toBe(1);
      expect(component.getOriginalHeatDisplay(component["localHeats"][1])).toBe(
        "1",
      );

      const tags = fixture.debugElement.queryAll(By.css(".original-heat-tag"));
      expect(tags[0].nativeElement.getAttribute("data-original-heat")).toBe(
        "2",
      );
      expect(tags[1].nativeElement.getAttribute("data-original-heat")).toBe(
        "1",
      );
    });

    it("should reset originalHeatNumber on regenerate heats", () => {
      const protoHeat1 = { objectId: "reg-h1", heatNumber: 1, heatDrivers: [] };
      const protoHeat2 = { objectId: "reg-h2", heatNumber: 2, heatDrivers: [] };
      mockDataService.regenerateHeats.and.returnValue(
        of({ success: true, heats: [protoHeat1, protoHeat2] }),
      );

      component["onRegenerateHeats"]();
      expect(component["localHeats"].length).toBe(2);
      expect(component["localHeats"][0].originalHeatNumber).toBe(1);
      expect(component["localHeats"][1].originalHeatNumber).toBe(2);
      expect(component.getOriginalHeatDisplay(component["localHeats"][0])).toBe(
        "1",
      );
      expect(component.getOriginalHeatDisplay(component["localHeats"][1])).toBe(
        "2",
      );
    });
  });

  describe("empty lane rendering and getDriverHeatDataInLane", () => {
    it("should return null from getDriverHeatDataInLane when lane has placeholder driver", () => {
      const pReal = new RaceParticipant(
        "rp1",
        new Driver("d1", "Dave", "Dave"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const pEmpty = new RaceParticipant(
        "rp-empty",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const dhdReal = new DriverHeatData("dhd1", pReal, 0);
      const dhdEmpty = new DriverHeatData("dhd2", pEmpty, 1);
      component["localHeats"] = [
        new Heat("h1", 1, [dhdReal, dhdEmpty], [], false),
      ];

      expect(component["getDriverHeatDataInLane"](0, 0)).toBe(dhdReal);
      expect(component["getDriverHeatDataInLane"](0, 1)).toBeNull();
      expect(component["getDriverHeatDataInLane"](0, 2)).toBeNull();
    });

    it("should render dotted empty lane indicator for empty or placeholder lanes in the DOM", () => {
      const pReal = new RaceParticipant(
        "rp1",
        new Driver("d1", "Dave", "Dave"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const pEmpty = new RaceParticipant(
        "rp-empty",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const dhdReal = new DriverHeatData("dhd1", pReal, 0);
      const dhdEmpty = new DriverHeatData("dhd2", pEmpty, 1);
      const heat = new Heat("h1", 1, [dhdReal, dhdEmpty], [], false);

      fixture.componentRef.setInput("heatsInput", [heat]);
      fixture.componentRef.setInput("trackInput", createMockTrack());
      fixture.detectChanges();

      const populatedItems = fixture.debugElement.queryAll(
        By.css(".driver-item.populated"),
      );
      const emptyItems = fixture.debugElement.queryAll(
        By.css(".driver-item.empty"),
      );

      // Only lane 0 is populated
      expect(populatedItems.length).toBe(1);
      expect(populatedItems[0].nativeElement.textContent).toContain("Dave");
      expect(populatedItems[0].nativeElement.textContent).not.toContain(
        "Empty",
      );

      // Lane 1 is empty and shows the dotted empty indicator
      expect(emptyItems.length).toBe(1);
      expect(emptyItems[0].nativeElement.textContent.trim()).toBe(
        "RD_EMPTY_LANE",
      );
    });

    it("should not remove placeholder driver on double-click", () => {
      const pEmpty = new RaceParticipant(
        "rp-empty",
        new Driver("EMPTY_LANE", "Empty", "Empty"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      const dhdEmpty = new DriverHeatData("dhd2", pEmpty, 1);
      const heat = new Heat("h1", 1, [dhdEmpty], [], false);
      component["localHeats"] = [heat];

      component["onRemoveFromHeat"](0, 1);
      expect(heat.heatDrivers.length).toBe(1);
    });
  });

  describe("Step-Up Race Heat Header and Step Assignment", () => {
    it("should assign step numbers to heats on initialization when step_up > 0", () => {
      fixture.componentRef.setInput("raceInput", {
        step_up: 2,
        group_options: { enabled: false },
      } as any);

      const h1 = new Heat("h1", 1, [], [], false);
      const h2 = new Heat("h2", 2, [], [], false);
      h2.isStepUpBoundary = true;
      const h3 = new Heat("h3", 3, [], [], false);

      fixture.componentRef.setInput("heatsInput", [h1, h2, h3]);
      component["initializeState"]();

      expect(component["localHeats"][0].step).toBe(1);
      expect(component["localHeats"][1].step).toBe(1);
      expect(component["localHeats"][2].step).toBe(2);
    });

    it("should toggle step-up boundary and recalculate step assignments", () => {
      fixture.componentRef.setInput("raceInput", {
        step_up: 2,
        group_options: { enabled: false },
      } as any);

      const h1 = new Heat("h1", 1, [], [], false);
      const h2 = new Heat("h2", 2, [], [], false);
      const h3 = new Heat("h3", 3, [], [], false);
      component["localHeats"] = [h1, h2, h3];

      component["toggleStepUpBoundary"](h1);
      expect(h1.isStepUpBoundary).toBeTrue();
      expect(h1.step).toBe(1);
      expect(h2.step).toBe(2);
      expect(h3.step).toBe(2);

      component["toggleStepUpBoundary"](h1);
      expect(h1.isStepUpBoundary).toBeFalse();
      expect(h1.step).toBe(1);
      expect(h2.step).toBe(1);
      expect(h3.step).toBe(1);
    });

    it("should assign step numbers when adding a new heat in step-up race", () => {
      fixture.componentRef.setInput("raceInput", {
        step_up: 1,
        group_options: { enabled: false },
      } as any);

      const h1 = new Heat("h1", 1, [], [], false);
      h1.isStepUpBoundary = true;
      component["localHeats"] = [h1];

      component["onAddHeat"]();
      expect(component["localHeats"].length).toBe(2);
      expect(component["localHeats"][0].step).toBe(1);
      expect(component["localHeats"][1].step).toBe(2);
    });
  });

  describe("Driver Drag and Drop (Lane Swap, Add to Lane, Remove to Pool)", () => {
    let p1: RaceParticipant;
    let p2: RaceParticipant;
    let p3: RaceParticipant;
    let heat1: Heat;
    let track: Track;
    let race: any;

    beforeEach(() => {
      p1 = new RaceParticipant(
        "p1",
        new Driver("d1", "Dave", "D1"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      p2 = new RaceParticipant(
        "p2",
        new Driver("d2", "Alice", "D2"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );
      p3 = new RaceParticipant(
        "p3",
        new Driver("d3", "Bob", "D3"),
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        100,
      );

      track = createMockTrack();
      race = createMockRace(track);

      heat1 = new Heat("h1", 1, [
        new DriverHeatData("dhd1", p1, 0),
        new DriverHeatData("dhd2", p2, 1),
      ]);

      fixture.componentRef.setInput("raceInput", race);
      fixture.componentRef.setInput("trackInput", track);
      fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
      fixture.componentRef.setInput("heatsInput", [heat1]);
      fixture.detectChanges();
    });

    it("should include all lane drop lists in connectedTo and heatDropListIds", () => {
      expect(component["heatDropListIds"]).toContain("driver-pool");
      expect(component["heatDropListIds"]).toContain("database-drivers");
      expect(component["heatDropListIds"]).toContain("heat-0-lane-0");
      expect(component["heatDropListIds"]).toContain("heat-0-lane-1");

      expect(component["connectedTo"]).toContain("driver-pool");
      expect(component["connectedTo"]).toContain("database-drivers");
      expect(component["connectedTo"]).toContain("heat-0-lane-0");
      expect(component["connectedTo"]).toContain("heat-0-lane-1");
    });

    it("should update heatDropListIds and connectedTo when initializeState is called", () => {
      component["localHeats"] = [];
      component["heatDropListIds"] = [
        "driver-pool",
        "database-drivers",
        "step-up-pool",
      ];
      component["connectedTo"] = [
        "driver-pool",
        "database-drivers",
        "step-up-pool",
      ];

      // Simulate state re-initialization when heats are populated
      component["initializeState"]();

      expect(component["heatDropListIds"]).toContain("heat-0-lane-0");
      expect(component["heatDropListIds"]).toContain("heat-0-lane-1");
      expect(component["connectedTo"]).toContain("heat-0-lane-0");
      expect(component["connectedTo"]).toContain("heat-0-lane-1");
    });

    it("should swap drivers between lanes within the same heat", () => {
      const event: any = {
        previousContainer: { id: "heat-0-lane-0" },
        container: { id: "heat-0-lane-1" },
        item: { data: p1 },
      };

      component["onDrop"](event);

      const driversInHeat = component["localHeats"][0].heatDrivers;
      const lane0 = driversInHeat.find((d) => d.laneIndex === 0);
      const lane1 = driversInHeat.find((d) => d.laneIndex === 1);

      expect(lane0?.participant.objectId).toBe("p2");
      expect(lane1?.participant.objectId).toBe("p1");
      expect(mockDataService.modifyHeats).toHaveBeenCalled();
    });

    it("should move driver to empty lane within the same heat", () => {
      const event: any = {
        previousContainer: { id: "heat-0-lane-0" },
        container: { id: "heat-0-lane-2" },
        item: { data: p1 },
      };

      component["onDrop"](event);

      const driversInHeat = component["localHeats"][0].heatDrivers;
      const lane0 = driversInHeat.find((d) => d.laneIndex === 0);
      const lane2 = driversInHeat.find((d) => d.laneIndex === 2);

      expect(lane0).toBeUndefined();
      expect(lane2?.participant.objectId).toBe("p1");
    });

    it("should remove driver from heat when dragged to driver pool", () => {
      const event: any = {
        previousContainer: { id: "heat-0-lane-0" },
        container: { id: "driver-pool" },
        item: { data: p1 },
      };

      component["onDrop"](event);

      const driversInHeat = component["localHeats"][0].heatDrivers;
      expect(driversInHeat.find((d) => d.laneIndex === 0)).toBeUndefined();
      expect(driversInHeat.length).toBe(1);
      expect(mockDataService.modifyHeats).toHaveBeenCalled();
    });

    it("should add driver from driver pool to a heat lane", () => {
      const event: any = {
        previousContainer: { id: "driver-pool" },
        container: { id: "heat-0-lane-2" },
        item: { data: p3 },
      };

      component["onDrop"](event);

      const driversInHeat = component["localHeats"][0].heatDrivers;
      const lane2 = driversInHeat.find((d) => d.laneIndex === 2);
      expect(lane2?.participant.objectId).toBe("p3");
      expect(mockDataService.modifyHeats).toHaveBeenCalled();
    });

    describe("Step-Up Race Drag and Drop", () => {
      let suHeat1: Heat;
      let suHeat2: Heat;
      let suParticipant: RaceParticipant;

      beforeEach(() => {
        const suRace = {
          entity_id: "race-su",
          name: "Step-Up Race",
          track: track,
          step_up: 1,
          heat_rotation_type: "Standard",
          group_options: { enabled: false },
          clone: function () {
            return { ...this };
          },
        };

        suParticipant = new RaceParticipant(
          "STEP_UP_0",
          new Driver("Step-Up 1", "Step-Up 1", "STEP_UP_0"),
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          100,
        );
        suParticipant.isStepUp = true;
        suParticipant.stepUpIndex = 1;

        // Step 1: heat 1 with 2 regular drivers
        suHeat1 = new Heat("h1", 1, [
          new DriverHeatData("dhd1", p1, 0),
          new DriverHeatData("dhd2", p2, 1),
        ]);
        suHeat1.isStepUpBoundary = true;
        suHeat1.step = 1;

        // Step 2: heat 2 with 1 step-up driver and 1 regular driver
        suHeat2 = new Heat("h2", 2, [
          new DriverHeatData("dhd3", suParticipant, 0),
          new DriverHeatData("dhd4", p3, 1),
        ]);
        suHeat2.step = 2;

        fixture.componentRef.setInput("raceInput", suRace);
        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
        fixture.componentRef.setInput("heatsInput", [suHeat1, suHeat2]);
        component["initializeState"]();
        fixture.detectChanges();
      });

      it("should swap driver lanes within a step 1 heat in a step-up race", () => {
        const event: any = {
          previousContainer: { id: "heat-0-lane-0" },
          container: { id: "heat-0-lane-1" },
          item: { data: p1 },
        };

        component["onDrop"](event);

        const driversInHeat = component["localHeats"][0].heatDrivers;
        const lane0 = driversInHeat.find((d) => d.laneIndex === 0);
        const lane1 = driversInHeat.find((d) => d.laneIndex === 1);

        expect(lane0?.participant.objectId).toBe("p2");
        expect(lane1?.participant.objectId).toBe("p1");
        expect(component["errorMessage"]()).toBeUndefined();
      });

      it("should swap driver lanes within a step 2 heat in a step-up race", () => {
        const event: any = {
          previousContainer: { id: "heat-1-lane-0" },
          container: { id: "heat-1-lane-1" },
          item: { data: suParticipant },
        };

        component["onDrop"](event);

        const driversInHeat = component["localHeats"][1].heatDrivers;
        const lane0 = driversInHeat.find((d) => d.laneIndex === 0);
        const lane1 = driversInHeat.find((d) => d.laneIndex === 1);

        expect(lane0?.participant.objectId).toBe("p3");
        expect(lane1?.participant.objectId).toBe("STEP_UP_0");
        expect(component["errorMessage"]()).toBeUndefined();
      });

      it("should remove regular driver from step 2 heat to pool", () => {
        const event: any = {
          previousContainer: { id: "heat-1-lane-1" },
          container: { id: "driver-pool" },
          item: { data: p3 },
        };

        component["onDrop"](event);

        const driversInHeat = component["localHeats"][1].heatDrivers;
        expect(driversInHeat.find((d) => d.laneIndex === 1)).toBeUndefined();
        expect(component["errorMessage"]()).toBeUndefined();
      });

      it("should bring regular driver from pool into step 2 heat empty lane", () => {
        const event: any = {
          previousContainer: { id: "driver-pool" },
          container: { id: "heat-1-lane-2" },
          item: { data: p2 },
        };

        component["onDrop"](event);

        const driversInHeat = component["localHeats"][1].heatDrivers;
        const lane2 = driversInHeat.find((d) => d.laneIndex === 2);
        expect(lane2?.participant.objectId).toBe("p2");
        expect(component["errorMessage"]()).toBeUndefined();
      });

      it("should remove step-up driver from step 2 heat to step-up pool without reverting", () => {
        const event: any = {
          previousContainer: { id: "heat-1-lane-0" },
          container: { id: "step-up-pool" },
          item: { data: suParticipant },
        };

        component["onDrop"](event);

        const driversInHeat = component["localHeats"][1].heatDrivers;
        expect(driversInHeat.find((d) => d.laneIndex === 0)).toBeUndefined();
        expect(component["errorMessage"]()).toBe(
          "RD_ERR_STEP_UP_COUNT_MISMATCH",
        );
        expect(component["hasUnsavedChanges"]).toBeTrue();
      });

      it("should not allow dropping a step-up driver into a step 1 heat", () => {
        const event: any = {
          previousContainer: { id: "step-up-pool" },
          container: { id: "heat-0-lane-2" },
          item: { data: suParticipant },
        };

        component["onDrop"](event);

        expect(component["showAckModal"]).toBeTrue();
        expect(component["ackModalMessage"]).toBe("RD_ERR_STEP_UP_IN_STEP_ONE");
        const driversInHeat = component["localHeats"][0].heatDrivers;
        expect(driversInHeat.find((d) => d.laneIndex === 2)).toBeUndefined();
      });

      it("should bring step-up driver from step-up pool into step 2 heat empty lane", () => {
        // First remove suParticipant so heat 1 lane 0 is empty
        component["localHeats"][1].heatDrivers = component[
          "localHeats"
        ][1].heatDrivers.filter((d) => d.laneIndex !== 0);
        component["undoManager"].captureState();

        const event: any = {
          previousContainer: { id: "step-up-pool" },
          container: { id: "heat-1-lane-0" },
          item: { data: suParticipant },
        };

        component["onDrop"](event);

        const driversInHeat = component["localHeats"][1].heatDrivers;
        const lane0 = driversInHeat.find((d) => d.laneIndex === 0);
        expect(lane0?.participant.objectId).toBe("STEP_UP_0");
        expect(component["errorMessage"]()).toBeUndefined();
      });
    });

    describe("group and step filters and controls", () => {
      beforeEach(() => {
        const race = component.race();
        if (race) {
          Object.defineProperty(race, "group_options", {
            value: new GroupOptions(true, 2),
            writable: true,
            configurable: true,
          });
          Object.defineProperty(race, "step_up", {
            value: 2,
            writable: true,
            configurable: true,
          });
        }
        component["localHeats"] = [
          new Heat("h1", 1, [], []),
          new Heat("h2", 2, [], []),
          new Heat("h3", 3, [], []),
          new Heat("h4", 4, [], []),
        ];
        component["localHeats"][0].group = 0;
        component["localHeats"][0].step = 1;
        component["localHeats"][0].isStepUpBoundary = true;
        component["localHeats"][1].group = 1;
        component["localHeats"][1].step = 1;
        component["localHeats"][1].isStepUpBoundary = true;
        component["localHeats"][2].group = 0;
        component["localHeats"][2].step = 2;
        component["localHeats"][3].group = 1;
        component["localHeats"][3].step = 2;
        component["undoManager"].initialize({
          heats: component["localHeats"],
          participants: component["localParticipants"],
        });
      });

      it("should filter heats by group", () => {
        expect(component.filteredHeats().length).toBe(4);
        component.setGroupFilter(0);
        expect(component.selectedGroup()).toBe(0);
        expect(component.isFilterActive()).toBeTrue();
        expect(component.filteredHeats().length).toBe(2);
        expect(
          component.filteredHeats().every((h) => h.group === 0),
        ).toBeTrue();

        component.clearFilters();
        expect(component.selectedGroup()).toBeNull();
        expect(component.isFilterActive()).toBeFalse();
        expect(component.filteredHeats().length).toBe(4);
      });

      it("should filter heats by step", () => {
        component.setStepFilter(2);
        expect(component.selectedStep()).toBe(2);
        expect(component.isFilterActive()).toBeTrue();
        expect(component.filteredHeats().length).toBe(2);
        expect(component.filteredHeats().every((h) => h.step === 2)).toBeTrue();
      });

      it("should filter heats by both group and step concurrently", () => {
        component.setGroupFilter(1);
        component.setStepFilter(2);
        expect(component.filteredHeats().length).toBe(1);
        expect(component.filteredHeats()[0].heatNumber).toBe(4);
      });

      it("should update heat group via onGroupSelectChange", () => {
        const heat = component["localHeats"][0];
        expect(heat.group).toBe(0);

        component["onGroupSelectChange"](heat, 1);
        expect(heat.group).toBe(1);
        expect(component["hasUnsavedChanges"]).toBeTrue();
      });

      it("should render group select in heat actions when groups enabled", () => {
        fixture.detectChanges();
        const headerGroupContainer = fixture.nativeElement.querySelector(
          ".heat-acts .header-group-container",
        );
        expect(headerGroupContainer).toBeTruthy();
        const select = headerGroupContainer.querySelector("app-custom-select");
        expect(select).toBeTruthy();
      });

      it("should inherit selectedGroup and selectedStep when onAddHeat is called", () => {
        component.setGroupFilter(1);
        component.setStepFilter(2);
        component["onAddHeat"]();

        const addedHeat =
          component["localHeats"][component["localHeats"].length - 1];
        expect(addedHeat.group).toBe(1);
        expect(addedHeat.step).toBe(2);
      });

      it("should track dragged participant on onDriverDragStarted and onDriverDragEnded", () => {
        const participant = createParticipantFromDriver(
          new Driver("Test", "Test", "d-1"),
        );
        component.onDriverDragStarted(participant);
        expect(component.draggedParticipant).toBe(participant);

        const rawDriver = new Driver("d-raw", "Raw", "Raw");
        component.onDriverDragStarted(rawDriver);
        expect(component.draggedParticipant?.driver?.entity_id).toBe("d-raw");

        const rawTeam = new Team("t-raw", "Team A", undefined, ["d-raw"]);
        component.onDriverDragStarted(rawTeam);
        expect(component.draggedParticipant?.team?.objectId).toBe("t-raw");

        component.onDriverDragStarted(null);
        expect(component.draggedParticipant).toBeNull();

        component.onDriverDragEnded();
        expect(component.draggedParticipant).toBeNull();
      });

      it("should return heat divider info when step or group changes between heats", () => {
        expect(component.getHeatDivider(0)).toBeNull();

        const div1 = component.getHeatDivider(1);
        expect(div1).not.toBeNull();
        expect(div1?.groupChanged).toBeTrue();
        expect(div1?.stepChanged).toBeFalse();

        const div2 = component.getHeatDivider(2);
        expect(div2).not.toBeNull();
        expect(div2?.stepChanged).toBeTrue();
        expect(div2?.groupChanged).toBeTrue();

        // Toggling group dividers off hides group divider on heat 1 (group only)
        component.toggleGroupDividers(false);
        expect(component.showGroupDividers()).toBeFalse();
        expect(component.getHeatDivider(1)).toBeNull();

        // Heat 2 has both step and group change; with group dividers off and step dividers on, stepChanged should still be true but groupChanged false
        const div2StepOnly = component.getHeatDivider(2);
        expect(div2StepOnly).not.toBeNull();
        expect(div2StepOnly?.stepChanged).toBeTrue();
        expect(div2StepOnly?.groupChanged).toBeFalse();

        // Toggling step dividers off as well makes heat 2 return null
        component.toggleStepDividers(false);
        expect(component.showStepDividers()).toBeFalse();
        expect(component.getHeatDivider(2)).toBeNull();

        // Toggling both back on restores dividers
        component.toggleGroupDividers(true);
        component.toggleStepDividers(true);
        expect(component.showGroupDividers()).toBeTrue();
        expect(component.showStepDividers()).toBeTrue();
        expect(component.getHeatDivider(1)).not.toBeNull();
        expect(component.getHeatDivider(2)).not.toBeNull();
      });
    });

    describe("step-up active step validation in component", () => {
      it("should not show warning for step 2 heat when step 1 heats have started and step 2 has real drivers", () => {
        const heat1 = new Heat("h1", 1, [], [], false);
        heat1.step = 1;
        heat1.started = true;
        const heat2 = new Heat(
          "h2",
          2,
          [
            new DriverHeatData(
              "dhd1",
              createParticipantFromDriver(new Driver("d1", "D1", "d1")),
              0,
            ),
          ],
          [],
          false,
        );
        heat2.step = 2;

        component["localHeats"] = [heat1, heat2];
        const race = new Race("r1", "Step-Up Race", {} as any);
        Object.defineProperty(race, "step_up", { value: 2 });
        fixture.componentRef.setInput("raceInput", race);
        fixture.detectChanges();

        expect(component.getHeatWarning(heat2)).toBeNull();
      });

      it("should reject step-up participant in canEnterDriverDropList for step 2 heat when step 1 has completed", () => {
        const heat1 = new Heat("h1", 1, [], [], false);
        heat1.step = 1;
        heat1.started = true;
        const heat2 = new Heat("h2", 2, [], [], false);
        heat2.step = 2;

        component["localHeats"] = [heat1, heat2];
        const race = new Race("r1", "Step-Up Race", {} as any);
        Object.defineProperty(race, "step_up", { value: 2 });
        fixture.componentRef.setInput("raceInput", race);
        fixture.detectChanges();

        const stepUpPart = createParticipantFromDriver(
          new Driver("su1", "Step-Up 1", "su1"),
        );
        stepUpPart.isStepUp = true;

        const drag: any = { data: stepUpPart };
        const drop: any = { data: { heatIndex: 1, laneIndex: 0 } };

        const allowed = (component as any).canEnterDriverDropList(drag, drop);
        expect(allowed).toBeFalse();
      });
    });

    describe("Lane Choice Mode", () => {
      let p1: RaceParticipant;
      let p2: RaceParticipant;
      let p3: RaceParticipant;
      let p4: RaceParticipant;
      let track: Track;
      let race: Race;

      beforeEach(() => {
        p1 = createParticipantFromDriver(new Driver("d1", "Alice", "Alice"));
        p1.seed = 1;
        p2 = createParticipantFromDriver(new Driver("d2", "Bob", "Bob"));
        p2.seed = 2;
        p3 = createParticipantFromDriver(
          new Driver("d3", "Charlie", "Charlie"),
        );
        p3.seed = 3;
        p4 = createParticipantFromDriver(new Driver("d4", "David", "David"));
        p4.seed = 4;

        track = createMockTrack();
        race = createMockRace(track);
        (race as any).driver_lane_selection = true;

        const h1 = new Heat("h1", 1, [
          new DriverHeatData("dhd1", p1, 0, p1.driver),
          new DriverHeatData("dhd2", p2, 1, p2.driver),
        ]);
        const h2 = new Heat("h2", 2, [
          new DriverHeatData("dhd3", p3, 0, p3.driver),
          new DriverHeatData("dhd4", p4, 1, p4.driver),
        ]);

        fixture.componentRef.setInput("raceInput", race);
        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("participantsInput", [p1, p2, p3, p4]);
        fixture.componentRef.setInput("heatsInput", [h1, h2]);
        component.ngOnInit();
        fixture.detectChanges();
      });

      it("should switch between grid and laneChoice modes", () => {
        expect(component["laneChoice"].viewMode()).toBe("grid");

        const laneChoiceBtn = fixture.debugElement.query(
          By.css("#mode-lane-choice-btn"),
        );
        expect(laneChoiceBtn).toBeTruthy();
        laneChoiceBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].viewMode()).toBe("laneChoice");
        expect(component["laneChoice"].activeHeatSet()).not.toBeNull();

        const gridBtn = fixture.debugElement.query(By.css("#mode-grid-btn"));
        gridBtn.nativeElement.click();
        fixture.detectChanges();
        expect(component["laneChoice"].viewMode()).toBe("grid");
      });

      it("should render on-the-clock driver, slots, and allow selecting slots", () => {
        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const queue = component["laneChoice"].selectionQueue();
        expect(queue.length).toBe(4);
        expect(component["laneChoice"].currentPicker()?.seed).toBe(1);

        const slotCards = fixture.debugElement.queryAll(By.css(".slot-card"));
        expect(slotCards.length).toBeGreaterThan(0);

        slotCards[0].nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].currentPickerIndex()).toBe(1);
        expect(component["laneChoice"].currentPicker()?.seed).toBe(2);

        // #lane-choice-undo-btn should be removed
        expect(
          fixture.debugElement.query(By.css("#lane-choice-undo-btn")),
        ).toBeNull();

        // Toolbar undo button should work
        const undoBtn = fixture.debugElement.query(By.css("#undo-btn"));
        expect(undoBtn).toBeTruthy();
        expect(undoBtn.nativeElement.disabled).toBeFalse();
        undoBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].currentPickerIndex()).toBe(0);
        expect(component["laneChoice"].currentPicker()?.seed).toBe(1);

        // Toolbar redo button should work
        const redoBtn = fixture.debugElement.query(By.css("#redo-btn"));
        expect(redoBtn).toBeTruthy();
        expect(redoBtn.nativeElement.disabled).toBeFalse();
        redoBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].currentPickerIndex()).toBe(1);
        expect(component["laneChoice"].currentPicker()?.seed).toBe(2);
      });

      it("should reset all picks when reset button is clicked", () => {
        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const slotCards = fixture.debugElement.queryAll(By.css(".slot-card"));
        slotCards[0].nativeElement.click();
        fixture.detectChanges();
        expect(component["laneChoice"].currentPickerIndex()).toBe(1);

        const resetBtn = fixture.debugElement.query(
          By.css("#lane-choice-reset-btn"),
        );
        resetBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].currentPickerIndex()).toBe(0);
        expect(
          component["laneChoice"].laneChoiceSlots()[0].assignedParticipant,
        ).toBeNull();
      });

      it("should apply lane choices to localHeats and trigger autoSave", () => {
        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const slots = component["laneChoice"].laneChoiceSlots();
        for (let i = 0; i < slots.length; i++) {
          component["laneChoice"].selectSlot(slots[i]);
        }
        fixture.detectChanges();

        expect(component["laneChoice"].isAllPicksComplete()).toBeTrue();
        spyOn(component as any, "autoSave").and.callThrough();

        const applyBtn = fixture.debugElement.query(
          By.css("#lane-choice-apply-btn"),
        );
        expect(applyBtn.nativeElement.disabled).toBeFalse();
        applyBtn.nativeElement.click();
        fixture.detectChanges();

        expect((component as any).autoSave).toHaveBeenCalled();
        expect(component["laneChoice"].viewMode()).toBe("grid");
      });

      it("should go back in navigation history when applying lane choice with matching returnUrl", () => {
        const route = TestBed.inject(ActivatedRoute) as any;
        route.snapshot.queryParamMap.get.and.callFake((key: string) =>
          key === "returnUrl" ? "/raceday" : null,
        );
        const navService = (component as any).navigationService;
        spyOn(navService, "canGoBack").and.returnValue(true);
        spyOn(navService, "getBackUrl").and.returnValue("/raceday");
        spyOn(navService, "goBack");
        const router = TestBed.inject(Router);
        spyOn(component.close, "emit");

        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const slots = component["laneChoice"].laneChoiceSlots();
        for (let i = 0; i < slots.length; i++) {
          component["laneChoice"].selectSlot(slots[i]);
        }
        fixture.detectChanges();

        const applyBtn = fixture.debugElement.query(
          By.css("#lane-choice-apply-btn"),
        );
        applyBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component.close.emit).toHaveBeenCalledWith(false);
        expect(navService.goBack).toHaveBeenCalled();
        expect(router.navigateByUrl).not.toHaveBeenCalled();
      });

      it("should render selection order in left panel and configure drag permissions", () => {
        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const leftPanel = fixture.debugElement.query(
          By.css(".lane-choice-drivers-panel"),
        );
        expect(leftPanel).toBeTruthy();

        const queueDrivers = fixture.debugElement.queryAll(
          By.css(".queue-item"),
        );
        expect(queueDrivers.length).toBe(4);

        // First driver is on the clock and draggable
        expect(queueDrivers[0].classes["current"]).toBeTrue();
        expect(queueDrivers[0].classes["draggable"]).toBeTrue();

        // Other drivers are not on the clock
        expect(queueDrivers[1].classes["current"]).toBeFalsy();
        expect(queueDrivers[1].classes["draggable"]).toBeFalsy();

        // Check clock picker drop list container
        const clockDropList = fixture.debugElement.query(
          By.css("#clock-picker-drop-list"),
        );
        expect(clockDropList).toBeTruthy();

        // Check drag permissions via canEnterSlot
        const currentPicker = component["laneChoice"].currentPicker();
        expect(
          component["canEnterSlot"]({ data: currentPicker } as any),
        ).toBeTrue();
        const otherParticipant = component["laneChoice"].selectionQueue()[1];
        expect(
          component["canEnterSlot"]({ data: otherParticipant } as any),
        ).toBeFalse();

        // Test slot select button
        const selectBtn = fixture.debugElement.query(
          By.css(".slot-select-btn"),
        );
        expect(selectBtn).toBeTruthy();
        selectBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].currentPickerIndex()).toBe(1);

        // Test drop handling and reset
        const nextPicker = component["laneChoice"].currentPicker();
        const mockItem = {
          data: nextPicker,
          reset: jasmine.createSpy("reset"),
        };
        const slot2 = component["laneChoice"].laneChoiceSlots()[1];
        component["onSlotDropped"]({ item: mockItem } as any, slot2);
        fixture.detectChanges();

        expect(mockItem.reset).toHaveBeenCalled();
        expect(component["laneChoice"].currentPickerIndex()).toBe(2);
        expect(slot2.assignedParticipant?.seed).toBe(nextPicker?.seed);

        // Test drag ended resets source
        const mockSource = { reset: jasmine.createSpy("reset") };
        component["onLaneChoiceDragEnded"]({ source: mockSource } as any);
        expect(mockSource.reset).toHaveBeenCalled();
      });

      it("should keep Reset Picks and Confirm & Apply buttons pinned in spotlight banner outside the scrollable preview area", () => {
        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const banner = fixture.debugElement.query(By.css(".spotlight-banner"));
        expect(banner).toBeTruthy();

        const actionBarInBanner = banner.query(
          By.css(".lane-choice-action-bar"),
        );
        expect(actionBarInBanner).toBeTruthy();
        expect(
          actionBarInBanner.query(By.css("#lane-choice-reset-btn")),
        ).toBeTruthy();
        expect(
          actionBarInBanner.query(By.css("#lane-choice-apply-btn")),
        ).toBeTruthy();

        const scrollContainer = fixture.debugElement.query(
          By.css(".lane-choice-work-scroll"),
        );
        expect(scrollContainer).toBeTruthy();
        expect(
          scrollContainer.query(By.css(".slots-selection-panel")),
        ).toBeTruthy();
        expect(
          scrollContainer.query(By.css(".lane-choice-action-bar")),
        ).toBeNull();

        // Complete all picks and verify buttons stay in the banner while preview heats render in scroll container
        const slots = component["laneChoice"].laneChoiceSlots();
        for (let i = 0; i < slots.length; i++) {
          component["laneChoice"].selectSlot(slots[i]);
        }
        fixture.detectChanges();

        expect(banner.classes["complete"]).toBeTrue();
        expect(
          banner.query(By.css("#lane-choice-reset-btn")).nativeElement.disabled,
        ).toBeFalse();
        expect(
          banner.query(By.css("#lane-choice-apply-btn")).nativeElement.disabled,
        ).toBeFalse();
        expect(
          scrollContainer.query(By.css(".heats-preview-panel")),
        ).toBeTruthy();
        expect(
          scrollContainer.query(By.css("#lane-choice-apply-btn")),
        ).toBeNull();
      });

      it("should show group switcher tabs with status and advance across groups before exiting on Confirm & Apply", () => {
        const groupRace = createMockRace(track, true);
        Object.defineProperty(groupRace, "group_options", {
          value: new GroupOptions(true, 2, false, true, false, true, 0, [
            "Pro",
            "Novice",
          ]),
          writable: true,
        });
        (groupRace as any).driver_lane_selection = true;

        const g0h1 = new Heat("g0h1", 1, [
          new DriverHeatData("ghd1", p1, 0, p1.driver),
          new DriverHeatData("ghd2", p2, 1, p2.driver),
        ]);
        g0h1.group = 0;
        const g1h2 = new Heat("g1h2", 2, [
          new DriverHeatData("ghd3", p3, 0, p3.driver),
          new DriverHeatData("ghd4", p4, 1, p4.driver),
        ]);
        g1h2.group = 1;

        fixture.componentRef.setInput("raceInput", groupRace);
        fixture.componentRef.setInput("heatsInput", [g0h1, g1h2]);
        fixture.componentRef.setInput("participantsInput", [p1, p2, p3, p4]);
        component.ngOnInit();
        component["laneChoice"].setViewMode("laneChoice");
        fixture.detectChanges();

        const groupsBar = fixture.debugElement.query(
          By.css("#lane-choice-groups-bar"),
        );
        expect(groupsBar).toBeTruthy();

        const tab0 = fixture.debugElement.query(
          By.css("#lane-choice-group-tab-0"),
        );
        const tab1 = fixture.debugElement.query(
          By.css("#lane-choice-group-tab-1"),
        );
        expect(tab0.nativeElement.textContent).toContain("Pro");
        expect(tab0.nativeElement.textContent).toContain(
          "RD_LANE_CHOICE_GROUP_NEEDS_PICKS",
        );
        expect(tab1.nativeElement.textContent).toContain("Novice");
        expect(tab1.nativeElement.textContent).toContain(
          "RD_LANE_CHOICE_GROUP_NEEDS_PICKS",
        );

        // Complete picks for Pro (Group 0) -> auto-select completes 2nd driver
        const g0Slots = component["laneChoice"].laneChoiceSlots();
        component["laneChoice"].selectSlot(g0Slots[0]);
        fixture.detectChanges();
        expect(tab0.nativeElement.textContent).toContain(
          "RD_LANE_CHOICE_GROUP_READY",
        );

        // Switching to Novice preserves Pro's picks
        tab1.nativeElement.click();
        fixture.detectChanges();
        expect(component["laneChoice"].activeGroupIndex()).toBe(1);
        expect(tab0.nativeElement.textContent).toContain(
          "RD_LANE_CHOICE_GROUP_READY",
        );

        // Switch back to Pro and Confirm & Apply -> stays in laneChoice and advances to Novice
        tab0.nativeElement.click();
        fixture.detectChanges();
        spyOn(component.close, "emit");
        const applyBtn = fixture.debugElement.query(
          By.css("#lane-choice-apply-btn"),
        );
        applyBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].viewMode()).toBe("laneChoice");
        expect(component["laneChoice"].activeGroupIndex()).toBe(1);
        expect(tab0.nativeElement.textContent).toContain(
          "RD_LANE_CHOICE_GROUP_DONE",
        );
        expect(component.close.emit).not.toHaveBeenCalled();

        // Now complete Novice and Confirm & Apply -> switches back to grid when all groups done
        const g1Slots = component["laneChoice"].laneChoiceSlots();
        component["laneChoice"].selectSlot(g1Slots[1]);
        fixture.detectChanges();
        applyBtn.nativeElement.click();
        fixture.detectChanges();

        expect(component["laneChoice"].viewMode()).toBe("grid");
      });

      it("should disable lane choice tab on ineligible heats and enable on eligible heats", () => {
        const h1 = component["localHeats"][0];
        const h2 = component["localHeats"][1];
        h1.heatNumber = 1;
        h2.heatNumber = 2;

        // Heat 1 unstarted -> enabled
        fixture.componentRef.setInput("currentHeatNumberInput", 1);
        fixture.componentRef.setInput("raceStateInput", RaceState.NOT_STARTED);
        fixture.detectChanges();
        let laneChoiceBtn = fixture.debugElement.query(
          By.css("#mode-lane-choice-btn"),
        );
        expect(laneChoiceBtn.nativeElement.disabled).toBeFalse();
        expect(laneChoiceBtn.attributes["title"]).toBeUndefined();

        // Heat 1 active (RACING / HEAT_OVER) -> disabled
        fixture.componentRef.setInput("raceStateInput", RaceState.RACING);
        fixture.detectChanges();
        expect(laneChoiceBtn.nativeElement.disabled).toBeTrue();
        expect(laneChoiceBtn.attributes["title"]).toBe(
          "RD_LANE_CHOICE_DISABLED_TOOLTIP",
        );

        // Heat 2 in standard race -> disabled
        h1.started = true;
        fixture.componentRef.setInput("currentHeatNumberInput", 2);
        fixture.componentRef.setInput("raceStateInput", RaceState.NOT_STARTED);
        fixture.detectChanges();
        expect(laneChoiceBtn.nativeElement.disabled).toBeTrue();

        // Clicking disabled button should not enter laneChoice mode
        laneChoiceBtn.nativeElement.click();
        fixture.detectChanges();
        expect(component["laneChoice"].viewMode()).toBe("grid");

        // Group race: first heat of Group 1 (Heat 2) -> enabled
        const groupRace = createMockRace(track, true);
        h1.group = 0;
        h2.group = 1;
        fixture.componentRef.setInput("raceInput", groupRace);
        fixture.detectChanges();
        laneChoiceBtn = fixture.debugElement.query(
          By.css("#mode-lane-choice-btn"),
        );
        expect(laneChoiceBtn.nativeElement.disabled).toBeFalse();

        // Step-up race: first heat of Step 2 (Heat 2 after boundary on Heat 1) -> enabled
        const stepRace = createMockRace(track, false);
        Object.defineProperty(stepRace, "step_up", {
          value: 2,
          writable: true,
        });
        h1.group = 0;
        h2.group = 0;
        h1.step = 1;
        h1.isStepUpBoundary = true;
        h2.step = 2;
        fixture.componentRef.setInput("raceInput", stepRace);
        fixture.detectChanges();
        expect(laneChoiceBtn.nativeElement.disabled).toBeFalse();
      });

      it("should ignore laneChoice=true query param when current heat is ineligible and exit laneChoice if heat starts", () => {
        const route = TestBed.inject(ActivatedRoute) as any;
        route.snapshot.queryParamMap.get.and.callFake((key: string) =>
          key === "laneChoice" ? "true" : null,
        );
        const h1 = component["localHeats"][0];
        h1.started = true;
        fixture.componentRef.setInput("currentHeatNumberInput", 2);
        fixture.componentRef.setInput("raceStateInput", RaceState.NOT_STARTED);
        component["finishDataLoad"]();
        fixture.detectChanges();
        expect(component["laneChoice"].viewMode()).toBe("grid");

        // Eligible at Heat 1 -> enters laneChoice, then exits to grid if heat starts
        h1.started = false;
        fixture.componentRef.setInput("currentHeatNumberInput", 1);
        component["finishDataLoad"]();
        fixture.detectChanges();
        expect(component["laneChoice"].viewMode()).toBe("laneChoice");

        fixture.componentRef.setInput("raceStateInput", RaceState.RACING);
        component["laneChoice"].enforceEligibility();
        fixture.detectChanges();
        expect(component["laneChoice"].viewMode()).toBe("grid");
      });

      it("provides section-level guided tour steps for Modify Heats", () => {
        const steps = component.getHelpSteps();
        expect(steps.length).toBe(3);
        expect(steps[1].selector).toBe("#mode-grid-btn");
        expect(steps[2].selector).toBe("#driver-pool");
        component["laneChoice"].setViewMode("laneChoice");
        steps[2].onEnter?.();
        expect(component["laneChoice"].viewMode()).toBe("grid");
      });
    });

    describe("Sit-outs row below heat lanes", () => {
      it("should display sit-outs below the lanes with avatar and driver nickname and toggle highlight on click", () => {
        const track = createMockTrack();
        const d1 = new Driver("d1", "Charlie", "Speedy", "c.png");
        const d2 = new Driver("d2", "Dave", "Noob", "d.png");
        const d3 = new Driver("d3", "Alice", "", "a.png");
        const p1 = createParticipantFromDriver(d1);
        const p2 = createParticipantFromDriver(d2);
        const p3 = createParticipantFromDriver(d3);

        const h1 = new Heat(
          "h1",
          1,
          [
            new DriverHeatData("dhd1", p1, 0),
            new DriverHeatData("dhd2", p2, 1),
          ],
          [],
          false,
        );
        const h2 = new Heat(
          "h2",
          2,
          [
            new DriverHeatData("dhd3", p1, 0),
            new DriverHeatData("dhd4", p3, 1),
          ],
          [],
          false,
        );

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("heatsInput", [h1, h2]);
        fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
        component.ngOnInit();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector(".hgh-out")).toBeNull();

        const cards = fixture.nativeElement.querySelectorAll(".heat-card");
        expect(cards.length).toBe(2);

        // Sit-out sections default to closed
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out.is-collapsed")
            .length,
        ).toBe(2);
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out-list").length,
        ).toBe(0);

        // Expand all sit-out sections via the filter bar toggle
        const toggleAllBtn = fixture.nativeElement.querySelector(
          "app-heats-filter-bar #toggle-all-sitouts-btn",
        ) as HTMLButtonElement;
        expect(toggleAllBtn).toBeTruthy();
        toggleAllBtn.click();
        fixture.detectChanges();

        const h1SitOuts = cards[0].querySelector(".heat-sits-out");
        expect(h1SitOuts).toBeTruthy();
        expect(
          h1SitOuts.querySelector(".heat-sits-out-label")?.textContent,
        ).toContain("MH_SITS_OUT");
        const h1Chips = h1SitOuts.querySelectorAll(".heat-sits-out-chip");
        expect(h1Chips.length).toBe(1);
        expect(h1Chips[0].querySelector("img")).toBeTruthy();
        expect(
          h1Chips[0].querySelector(".heat-sits-out-name")?.textContent?.trim(),
        ).toBe("Alice");

        const h2SitOuts = cards[1].querySelector(".heat-sits-out");
        expect(h2SitOuts).toBeTruthy();
        expect(
          h2SitOuts.querySelector(".heat-sits-out-name")?.textContent?.trim(),
        ).toBe("Noob");

        // Clicking the sit-out chip toggles highlighting for that driver
        (h2SitOuts.querySelector(".heat-sits-out-chip") as HTMLElement).click();
        fixture.detectChanges();
        expect(component["isDriverHighlighted"](p2)).toBeTrue();
        expect(
          h2SitOuts
            .querySelector(".heat-sits-out-chip")
            .classList.contains("highlighted"),
        ).toBeTrue();

        // Sit-out list is a cdkDropList connected to heat lanes and rejects incoming drops
        const sitOutDropListDe = fixture.debugElement.query(
          By.css("#sit-out-pool-1"),
        );
        expect(sitOutDropListDe).toBeTruthy();
        expect(component["canEnterSitOutList"]()).toBeFalse();
      });

      it("should hide the sit-outs row when all racing drivers are in the heat", () => {
        const track = createMockTrack();
        const p1 = createParticipantFromDriver(
          new Driver("d1", "Charlie", "Speedy"),
        );
        const p2 = createParticipantFromDriver(
          new Driver("d2", "Dave", "Noob"),
        );
        const h1 = new Heat(
          "h1",
          1,
          [
            new DriverHeatData("dhd1", p1, 0),
            new DriverHeatData("dhd2", p2, 1),
          ],
          [],
          false,
        );

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("heatsInput", [h1]);
        fixture.componentRef.setInput("participantsInput", [p1, p2]);
        component.ngOnInit();
        fixture.detectChanges();

        expect(
          fixture.nativeElement.querySelector(".heat-card .heat-sits-out"),
        ).toBeNull();
        expect(
          fixture.nativeElement.querySelector("#toggle-all-sitouts-btn"),
        ).toBeNull();
      });

      it("should collapse and expand all sit-out sections via the global toggle and individual heat toggles", () => {
        const track = createMockTrack();
        const p1 = createParticipantFromDriver(
          new Driver("d1", "Charlie", "Speedy"),
        );
        const p2 = createParticipantFromDriver(
          new Driver("d2", "Dave", "Noob"),
        );
        const p3 = createParticipantFromDriver(
          new Driver("d3", "Alice", "Ace"),
        );
        const h1 = new Heat(
          "h1",
          1,
          [
            new DriverHeatData("dhd1", p1, 0),
            new DriverHeatData("dhd2", p2, 1),
          ],
          [],
          false,
        );
        const h2 = new Heat(
          "h2",
          2,
          [
            new DriverHeatData("dhd3", p1, 0),
            new DriverHeatData("dhd4", p3, 1),
          ],
          [],
          false,
        );

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("heatsInput", [h1, h2]);
        fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
        component.ngOnInit();
        fixture.detectChanges();

        const toggleAllBtn = fixture.nativeElement.querySelector(
          "app-heats-filter-bar #toggle-all-sitouts-btn",
        ) as HTMLButtonElement;
        expect(toggleAllBtn).toBeTruthy();
        // Starts collapsed by default
        expect(toggleAllBtn.getAttribute("aria-label")).toBe(
          "RD_EXPAND_ALL_SIT_OUTS",
        );
        expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("false");
        expect(toggleAllBtn.textContent).toContain("unfold_more");
        expect(toggleAllBtn.textContent).toContain("RD_EXPAND_ALL_SIT_OUTS");
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out-list").length,
        ).toBe(0);
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out.is-collapsed")
            .length,
        ).toBe(2);

        // Expand all sit-out sections
        toggleAllBtn.click();
        fixture.detectChanges();
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out-list").length,
        ).toBe(2);
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out.is-collapsed")
            .length,
        ).toBe(0);
        expect(toggleAllBtn.getAttribute("aria-label")).toBe(
          "RD_COLLAPSE_ALL_SIT_OUTS",
        );
        expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("true");
        expect(toggleAllBtn.textContent).toContain("unfold_less");

        // Collapse a single heat sit-out section individually
        const firstHeatToggle = fixture.nativeElement.querySelector(
          ".heat-sits-out-toggle",
        ) as HTMLButtonElement;
        firstHeatToggle.click();
        fixture.detectChanges();
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out-list").length,
        ).toBe(1);
        expect(toggleAllBtn.getAttribute("aria-label")).toBe(
          "RD_COLLAPSE_ALL_SIT_OUTS",
        );
        expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("true");

        // Collapse the remaining heat individually -> all are collapsed
        const secondHeatToggle = fixture.nativeElement.querySelectorAll(
          ".heat-sits-out-toggle",
        )[1] as HTMLButtonElement;
        secondHeatToggle.click();
        fixture.detectChanges();
        expect(
          fixture.nativeElement.querySelectorAll(".heat-sits-out-list").length,
        ).toBe(0);
        expect(toggleAllBtn.getAttribute("aria-expanded")).toBe("false");
      });

      it("should persist Racing, Available, and sit-out expander states across re-opens", () => {
        const track = createMockTrack();
        const p1 = createParticipantFromDriver(
          new Driver("d1", "Charlie", "Speedy"),
        );
        const p2 = createParticipantFromDriver(
          new Driver("d2", "Dave", "Noob"),
        );
        const p3 = createParticipantFromDriver(
          new Driver("d3", "Alice", "Ace"),
        );
        const h1 = new Heat(
          "h1",
          1,
          [
            new DriverHeatData("dhd1", p1, 0),
            new DriverHeatData("dhd2", p2, 1),
          ],
          [],
          false,
        );
        const h2 = new Heat(
          "h2",
          2,
          [
            new DriverHeatData("dhd3", p1, 0),
            new DriverHeatData("dhd4", p3, 1),
          ],
          [],
          false,
        );

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("heatsInput", [h1, h2]);
        fixture.componentRef.setInput("participantsInput", [p1, p2, p3]);
        component.ngOnInit();
        fixture.detectChanges();

        component["toggleRacingDrivers"]();
        component["toggleAvailableDrivers"]();
        // Expand only Heat 1's sit-out section while leaving Heat 2 closed
        (
          fixture.nativeElement.querySelector(
            ".heat-sits-out-toggle",
          ) as HTMLButtonElement
        ).click();
        fixture.detectChanges();

        // Simulate closing and re-opening Modify Heats
        const reopenedFixture = TestBed.createComponent(
          ModifyHeatsModalComponent,
        );
        const reopenedComponent = reopenedFixture.componentInstance;
        reopenedFixture.componentRef.setInput("trackInput", track);
        reopenedFixture.componentRef.setInput(
          "raceInput",
          createMockRace(track, true),
        );
        reopenedFixture.componentRef.setInput("heatsInput", [h1, h2]);
        reopenedFixture.componentRef.setInput("participantsInput", [
          p1,
          p2,
          p3,
        ]);
        reopenedComponent.ngOnInit();
        reopenedFixture.detectChanges();

        expect(reopenedComponent["isRacingDriversCollapsed"]).toBeTrue();
        expect(reopenedComponent["isAvailableDriversCollapsed"]).toBeTrue();
        const sitOutRows =
          reopenedFixture.nativeElement.querySelectorAll(".heat-sits-out");
        expect(sitOutRows.length).toBe(2);
        expect(sitOutRows[0].classList.contains("is-collapsed")).toBeFalse();
        expect(sitOutRows[1].classList.contains("is-collapsed")).toBeTrue();
      });
    });

    describe("Rotation-editor grid parity (nicknames, lane balance levels, rest strips)", () => {
      it("should display driver nicknames in heat lane cells, lane balance, and rest panels with 3-level balance status", () => {
        const track = createMockTrack();
        const p1 = createParticipantFromDriver(
          new Driver("d1", "Charlie", "Speedy"),
        );
        const p2 = createParticipantFromDriver(
          new Driver("d2", "Dave", "Noob"),
        );
        const h1 = new Heat(
          "h1",
          1,
          [
            new DriverHeatData("dhd1", p1, 0),
            new DriverHeatData("dhd2", p2, 1),
          ],
          [],
          false,
        );
        const h2 = new Heat(
          "h2",
          2,
          [
            new DriverHeatData("dhd3", p2, 0),
            new DriverHeatData("dhd4", p1, 1),
          ],
          [],
          false,
        );

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("heatsInput", [h1, h2]);
        fixture.componentRef.setInput("participantsInput", [p1, p2]);
        component.ngOnInit();
        fixture.detectChanges();

        // Heat grid lane cells show driver nickname with colored lane dots instead of avatars
        const laneItems = Array.from(
          fixture.nativeElement.querySelectorAll(
            ".heats-grid .heat-card .driver-item.populated",
          ),
        ) as HTMLElement[];
        expect(
          laneItems.every((item) => item.querySelector(".lane-dot") !== null),
        ).toBeTrue();
        expect(
          laneItems.every(
            (item) => item.querySelector(".driver-avatar") === null,
          ),
        ).toBeTrue();
        const laneNames = laneItems.map((el) =>
          el.querySelector(".driver-name-text")?.textContent?.trim(),
        );
        expect(laneNames).toEqual(["Speedy", "Noob", "Noob", "Speedy"]);

        // Group bar and right-hand heat actions are rendered per heat row
        expect(
          fixture.nativeElement.querySelectorAll(".heat-card .grp-bar").length,
        ).toBe(2);
        expect(
          fixture.nativeElement.querySelectorAll(".heat-card .heat-acts")
            .length,
        ).toBe(2);

        // Each driver cell fills the full lane column and centers its name
        const firstRow = fixture.nativeElement.querySelector(
          ".heats-grid .heat-card .heat-row",
        ) as HTMLElement;
        const headerLanes = Array.from(
          fixture.nativeElement.querySelectorAll(".heat-grid-head .hgh-lane"),
        ) as HTMLElement[];
        const rowLaneContainers = Array.from(
          firstRow.querySelectorAll(".lane-row"),
        ) as HTMLElement[];
        expect(rowLaneContainers.length).toBe(headerLanes.length);
        rowLaneContainers.forEach((laneRowEl, idx) => {
          const cellEl = laneRowEl.querySelector(".lane-cell") as HTMLElement;
          const driverItemEl = laneRowEl.querySelector(
            ".driver-item",
          ) as HTMLElement;
          const rowRect = laneRowEl.getBoundingClientRect();
          const cellRect = cellEl.getBoundingClientRect();
          const itemRect = driverItemEl.getBoundingClientRect();
          const headRect = headerLanes[idx].getBoundingClientRect();
          expect(Math.abs(cellRect.width - rowRect.width)).toBeLessThanOrEqual(
            1,
          );
          expect(Math.abs(itemRect.width - rowRect.width)).toBeLessThanOrEqual(
            1,
          );
          expect(Math.abs(itemRect.width - headRect.width)).toBeLessThanOrEqual(
            1,
          );
          expect(getComputedStyle(driverItemEl).justifyContent).toBe("center");
        });

        // Lane balance shows driver nicknames, 3-level ok cells, and RE_ROT_BALANCE_OK
        const balanceEl = fixture.nativeElement.querySelector(
          "#mh-lane-balance",
        ) as HTMLElement;
        expect(
          balanceEl.querySelector(".mh-balance-state")?.textContent,
        ).toContain("RE_ROT_BALANCE_OK");
        const balanceNames = Array.from(
          balanceEl.querySelectorAll(".mh-name"),
        ).map((el) => (el as HTMLElement).textContent?.trim());
        expect(balanceNames).toEqual(["Speedy", "Noob"]);
        expect(balanceEl.querySelectorAll(".mh-count.mx-ok").length).toBe(4);

        // Rest panel shows driver nicknames and RE_ROT_LONGEST_WAIT title
        const restEl = fixture.nativeElement.querySelector(
          "#mh-rest",
        ) as HTMLElement;
        const restNames = Array.from(restEl.querySelectorAll(".mh-name")).map(
          (el) => (el as HTMLElement).textContent?.trim(),
        );
        expect(restNames).toEqual(["Speedy", "Noob"]);
        expect(
          restEl.querySelector(".mh-rest-bar")?.getAttribute("title"),
        ).toBe("RE_ROT_LONGEST_WAIT");
      });

      it("should show RE_ROT_BALANCE_BAD, low/high balance cells, and preserve started heat lock", () => {
        const track = createMockTrack();
        const p1 = createParticipantFromDriver(
          new Driver("d1", "Charlie", "Speedy"),
        );
        const p2 = createParticipantFromDriver(
          new Driver("d2", "Dave", "Noob"),
        );
        const h1 = new Heat(
          "h1",
          1,
          [
            new DriverHeatData("dhd1", p1, 0),
            new DriverHeatData("dhd2", p2, 1),
          ],
          [],
          false,
        );
        const h2 = new Heat(
          "h2",
          2,
          [new DriverHeatData("dhd3", p1, 0)],
          [],
          false,
        );
        const h3 = new Heat(
          "h3",
          3,
          [new DriverHeatData("dhd4", p1, 0)],
          [],
          false,
        );

        fixture.componentRef.setInput("trackInput", track);
        fixture.componentRef.setInput("heatsInput", [h1, h2, h3]);
        fixture.componentRef.setInput("participantsInput", [p1, p2]);
        fixture.componentRef.setInput("currentHeatNumberInput", 2);
        fixture.componentRef.setInput("raceStateInput", RaceState.RACING);
        component.ngOnInit();
        fixture.detectChanges();

        const balanceEl = fixture.nativeElement.querySelector(
          "#mh-lane-balance",
        ) as HTMLElement;
        expect(
          balanceEl.querySelector(".mh-balance-state")?.textContent,
        ).toContain("RE_ROT_BALANCE_BAD");
        expect(mockTranslationService.translate).toHaveBeenCalledWith(
          "RE_ROT_BALANCE_BAD",
          { count: 2 },
        );
        expect(balanceEl.querySelector(".mh-count.mx-high")).toBeTruthy();
        expect(balanceEl.querySelector(".mh-count.mx-low")).toBeTruthy();

        // Started heats remain locked
        const cards = fixture.nativeElement.querySelectorAll(".heat-card");
        expect(cards[0].classList.contains("started")).toBeTrue();
        expect(cards[1].classList.contains("started")).toBeTrue();
        expect(cards[2].classList.contains("started")).toBeFalse();
        expect(cards[0].querySelector(".lock-icon")).toBeTruthy();
        expect(cards[2].querySelector(".btn-remove")).toBeTruthy();

        // Rest panel marks blocks in started heats as done
        const firstRestBar = fixture.nativeElement.querySelector(
          "#mh-rest .mh-rest-bar",
        ) as HTMLElement;
        const blocks = firstRestBar.querySelectorAll("i");
        expect(blocks[0].classList.contains("done")).toBeTrue();
        expect(blocks[1].classList.contains("done")).toBeTrue();
        expect(blocks[2].classList.contains("done")).toBeFalse();
      });
    });
  });
});
