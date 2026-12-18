import { fakeAsync, flush, TestBed, tick } from "@angular/core/testing";
import { of, Subject } from "rxjs";
import { RaceParticipantConverter } from "@app/converters/race_participant.converter";
import { DataService } from "@app/data.service";
import { Driver } from "@app/models/driver";
import {
  AlertSeverity,
  AlertType,
  IInterfaceEvent,
  ILap,
  InterfaceStatus,
  LapType,
  RaceFlag,
  RaceState,
} from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { RaceParticipant } from "@app/race/race_participant";

import { ChildWindowManagerService } from "./child-window-manager.service";
import { RaceService } from "./race.service";
import { RaceConnectionService } from "./race-connection.service";
import { WakeLockService } from "./wake-lock.service";

describe("RaceConnectionService", () => {
  let service: RaceConnectionService;
  let mockDataService: any;
  let mockRaceService: any;
  let mockWakeLockService: jasmine.SpyObj<WakeLockService>;

  let interfaceEventsSubject: Subject<IInterfaceEvent>;
  let raceUpdateSubject: Subject<any>;
  let lapsSubject: Subject<ILap>;
  let standingsUpdateSubject: Subject<any>;
  let groupStandingsUpdateSubject: Subject<any>;

  beforeEach(() => {
    interfaceEventsSubject = new Subject<IInterfaceEvent>();
    raceUpdateSubject = new Subject<any>();
    lapsSubject = new Subject<ILap>();
    standingsUpdateSubject = new Subject<any>();
    groupStandingsUpdateSubject = new Subject<any>();

    mockDataService = jasmine.createSpyObj("DataService", [
      "getInterfaceEvents",
      "getRaceUpdate",
      "getLaps",
      "getRaceTime",
      "getCarData",
      "getStandingsUpdate",
      "getOverallStandingsUpdate",
      "getGroupStandingsUpdate",
      "getReactionTimes",
      "getSegments",
      "getRaceState",
      "getDrivers",
      "getRaceFlag",
      "connectToInterfaceDataSocket",
      "disconnectFromInterfaceDataSocket",
      "updateRaceSubscription",
      "getRecordData",
      "getHeats",
      "getSystemState",
    ]);
    mockDataService.socketConnected$ = of(true);

    mockDataService.getInterfaceEvents.and.returnValue(
      interfaceEventsSubject.asObservable(),
    );
    mockDataService.getRaceUpdate.and.returnValue(
      raceUpdateSubject.asObservable(),
    );
    mockDataService.getLaps.and.returnValue(lapsSubject.asObservable());
    mockDataService.getRaceTime.and.returnValue(of(0));
    mockDataService.getCarData.and.returnValue(of({}));
    mockDataService.getStandingsUpdate.and.returnValue(
      standingsUpdateSubject.asObservable(),
    );
    mockDataService.getOverallStandingsUpdate.and.returnValue(of({}));
    mockDataService.getGroupStandingsUpdate.and.returnValue(
      groupStandingsUpdateSubject.asObservable(),
    );
    mockDataService.getReactionTimes.and.returnValue(of({}));
    mockDataService.getSegments.and.returnValue(of(null));
    mockDataService.getRaceState.and.returnValue(of(RaceState.NOT_STARTED));
    mockDataService.getDrivers.and.returnValue(of([]));
    mockDataService.getRaceFlag.and.returnValue(of(RaceFlag.RED));
    mockDataService.getRecordData.and.returnValue(of(null));
    mockDataService.getHeats.and.returnValue(of({}));
    mockDataService.getSystemState.and.returnValue(of(null));

    mockRaceService = jasmine.createSpyObj("RaceService", [
      "getRace",
      "setRace",
      "getCurrentHeat",
      "setCurrentHeat",
      "getHeats",
      "setHeats",
      "setParticipants",
      "getParticipants",
      "setGroupParticipants",
      "setLaneCars",
      "clear",
    ]);
    mockRaceService.getParticipants.and.returnValue([]);
    mockRaceService.getHeats.and.returnValue([]);
    mockRaceService.getCurrentHeat.and.returnValue({
      heatDrivers: [
        { objectId: "d1", addLapTime: jasmine.createSpy("addLapTime") },
      ],
    });

    mockWakeLockService = jasmine.createSpyObj("WakeLockService", [
      "request",
      "release",
    ]);
    mockWakeLockService.request.and.resolveTo(true);
    mockWakeLockService.release.and.resolveTo();

    TestBed.configureTestingModule({
      providers: [
        RaceConnectionService,
        { provide: DataService, useValue: mockDataService },
        { provide: RaceService, useValue: mockRaceService },
        { provide: WakeLockService, useValue: mockWakeLockService },
      ],
    });
    service = TestBed.inject(RaceConnectionService);
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  describe("connect / disconnect (Reference Counting)", () => {
    it("should call startConnection only on first connect", () => {
      spyOn<any>(service, "startConnection").and.callThrough();

      service.connect();
      expect((service as any).startConnection).toHaveBeenCalledTimes(1);

      service.connect();
      expect((service as any).startConnection).toHaveBeenCalledTimes(1); // Should still be 1
    });

    it("should call stopConnection when reference count reaches 0", fakeAsync(() => {
      spyOn<any>(service, "stopConnection").and.callThrough();

      service.connect();
      service.connect(); // Count = 2

      service.disconnect();
      expect((service as any).stopConnection).not.toHaveBeenCalled();

      service.disconnect();
      tick(2000); // Wait for delayed disconnection
      expect((service as any).stopConnection).toHaveBeenCalledTimes(1);
    }));

    it("should bypass timeout and call stopConnection immediately if force=true", fakeAsync(() => {
      spyOn<any>(service, "stopConnection").and.callThrough();

      service.connect(); // Count = 1

      service.disconnect(true);

      // Should be called immediately without ticking
      expect((service as any).stopConnection).toHaveBeenCalledTimes(1);
    }));

    it("should not decrement connectionCount below 0 on excessive disconnect calls", () => {
      service.disconnect();
      service.disconnect();
      expect((service as any).connectionCount).toBe(0);
    });

    it("should call closeAllWindows on childWindowManagerService when stopConnection runs", () => {
      const childWindowManager = TestBed.inject(ChildWindowManagerService);
      spyOn(childWindowManager, "closeAllWindows");

      (service as any).stopConnection();

      expect(childWindowManager.closeAllWindows).toHaveBeenCalled();
    });
  });

  describe("Watchdog and Alerts", () => {
    it("should emit timeout alert after 30s of NO_STATUS on startup", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();
      expect(emittedAlert).toBeNull();

      tick(30000);
      expect(emittedAlert).toEqual({
        titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
        messageKey: "ACK_MODAL_MSG_DISCONNECTED",
      });
      sub.unsubscribe();
      flush();
    }));

    it("should clear timeout alerts when CONNECTED is received", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();
      tick(30000); // Trigger timeout
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_DISCONNECTED");

      // First connection should be silent (suppress CONNECTED alert)
      // but it clears the previous error
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });

      // The previous alert remains in emittedAlert because we didn't emit a new one
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_DISCONNECTED");

      sub.unsubscribe();
      flush();
    }));

    it("should show CONNECTED alert only if it was previously connected during the session", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();

      // First connection - silent
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(emittedAlert).toBeNull();

      // Disconnect - should emit immediately without waiting 5000ms watchdog
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_DISCONNECTED");

      // Reconnect - should show alert now because hasInitiallyConnected is true
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_CONNECTED");

      sub.unsubscribe();
      flush();
    }));

    it("should emit DISCONNECTED alert immediately without 5-second delay", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(emittedAlert).toBeNull();

      // Send DISCONNECTED status
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });

      // Emitted immediately at 0ms delay
      expect(emittedAlert).toEqual({
        titleKey: "ACK_MODAL_TITLE_DISCONNECTED",
        messageKey: "ACK_MODAL_MSG_DISCONNECTED",
      });

      sub.unsubscribe();
      flush();
    }));

    it("should log status transitions and watchdog timeouts", fakeAsync(() => {
      const logger = (service as any).logger;
      spyOn(logger, "info");
      spyOn(logger, "debug");
      spyOn(logger, "warn");

      service.connect();

      // First status change
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(logger.info).toHaveBeenCalledWith(
        `RaceConnectionService: Interface status changed from -1 to ${InterfaceStatus.CONNECTED}`,
      );

      // Same status should log debug/trace without info spam
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(logger.debug).toHaveBeenCalledWith(
        "RaceConnectionService: Interface status unchanged:",
        InterfaceStatus.CONNECTED,
      );

      // Watchdog timeout warning
      tick(11000); // 10s watchdog after initial connection
      expect(logger.warn).toHaveBeenCalledWith(
        jasmine.stringMatching(/Interface watchdog timeout reached/),
      );
      flush();
    }));

    it("should reset connection state on each NEW connection session (startConnection)", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      // --- SESSION 1 ---
      service.connect();
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(emittedAlert).toBeNull(); // Silent first connect
      service.disconnect();
      flush();

      // --- SESSION 2 ---
      emittedAlert = null;
      service.connect(); // Should call startConnection and reset hasInitiallyConnected

      // First connection of second session should also be silent
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      expect(emittedAlert).toBeNull();

      sub.unsubscribe();
      flush();
    }));

    it("should emit alert immediately when initial status is DISCONNECTED", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_DISCONNECTED");

      sub.unsubscribe();
      flush();
    }));

    it("should set 5s alarm when DISCONNECTED is received after initial connection", fakeAsync(() => {
      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.CONNECTED },
      });
      emittedAlert = null;

      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });
      tick(5000);
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_DISCONNECTED");

      sub.unsubscribe();
      flush();
    }));

    it("should suppress watchdog alerts when systemState is IDLE", fakeAsync(() => {
      const systemStateSubject = new Subject<any>();
      mockDataService.getSystemState.and.returnValue(
        systemStateSubject.asObservable(),
      );

      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();

      // Emit IDLE system state
      systemStateSubject.next({ resourceLockState: "IDLE" });

      // After 30 seconds, normally a timeout would fire, but should be suppressed
      tick(30000);
      expect(emittedAlert).toBeNull();

      // When DISCONNECTED event occurs, it should also be suppressed
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });
      tick(30000);
      expect(emittedAlert).toBeNull();

      sub.unsubscribe();
      flush();
    }));

    it("should resume watchdog alerts when systemState transitions back to RACE_RUNNING", fakeAsync(() => {
      const systemStateSubject = new Subject<any>();
      mockDataService.getSystemState.and.returnValue(
        systemStateSubject.asObservable(),
      );

      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();

      // Start with IDLE
      systemStateSubject.next({ resourceLockState: "IDLE" });
      tick(30000);
      expect(emittedAlert).toBeNull();

      // Transition to RACE_RUNNING
      systemStateSubject.next({ resourceLockState: "RACE_RUNNING" });

      // After transition, no status watchdog should be reset and eventually fire if no status
      tick(30000);
      expect(emittedAlert.titleKey).toBe("ACK_MODAL_TITLE_DISCONNECTED");

      sub.unsubscribe();
      flush();
    }));

    it("should suppress watchdog alerts and not connect to interface socket if raceState is RACE_OVER", fakeAsync(() => {
      mockDataService.getRaceState.and.returnValue(of(RaceState.RACE_OVER));

      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();

      expect(
        mockDataService.connectToInterfaceDataSocket,
      ).not.toHaveBeenCalled();

      // Tick watchdog timeout
      tick(30000);
      expect(emittedAlert).toBeNull();

      // Even if an interface event arrives, alert is suppressed
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });
      tick(30000);
      expect(emittedAlert).toBeNull();

      sub.unsubscribe();
      flush();
    }));

    it("should disconnect from interface socket and suppress alerts when race transitions to RACE_OVER", fakeAsync(() => {
      const raceStateSubject = new Subject<RaceState>();
      mockDataService.getRaceState.and.returnValue(
        raceStateSubject.asObservable(),
      );

      let emittedAlert: any = null;
      const sub = service.interfaceAlert$.subscribe(
        (alert) => (emittedAlert = alert),
      );

      service.connect();

      // Transition to RACE_OVER
      raceStateSubject.next(RaceState.RACE_OVER);
      expect(
        mockDataService.disconnectFromInterfaceDataSocket,
      ).toHaveBeenCalled();

      // Interface events after RACE_OVER should not emit alerts
      interfaceEventsSubject.next({
        status: { status: InterfaceStatus.DISCONNECTED },
      });
      tick(30000);
      expect(emittedAlert).toBeNull();

      sub.unsubscribe();
      flush();
    }));
  });

  describe("Data Stream Forwarding", () => {
    it("should pipe laps to laps$", (done) => {
      const lapData: ILap = { objectId: "d1", lapTime: 1.234 };
      service.connect();

      service.laps$.subscribe((lap) => {
        if (lap) {
          expect(lap).toEqual(lapData);
          done();
        }
      });

      lapsSubject.next(lapData);
    });

    it("should route lap to Lane 2 without affecting Lane 1 in solo practice mode", () => {
      const driver = new Driver("d_solo", "McLaren Red", "MR");
      const participant = new RaceParticipant("p_solo", driver);
      const lane0Driver = new DriverHeatData(
        "dhd_lane0",
        participant,
        0,
        driver,
      );
      const lane1Driver = new DriverHeatData(
        "dhd_lane1",
        participant,
        1,
        driver,
      );

      spyOn(lane0Driver, "addLapTime");
      spyOn(lane1Driver, "addLapTime");

      mockRaceService.getCurrentHeat.and.returnValue({
        objectId: "heat_solo",
        heatDrivers: [lane0Driver, lane1Driver],
      });

      service.connect();

      // Lap occurs on Lane 2 (lane index 1)
      const lapOnLane2: ILap = {
        objectId: "dhd_lane1",
        interfaceId: 1,
        driverId: "d_solo",
        lapNumber: 1,
        lapTime: 3.456,
      };
      lapsSubject.next(lapOnLane2);

      expect(lane1Driver.addLapTime).toHaveBeenCalled();
      expect(lane0Driver.addLapTime).not.toHaveBeenCalled();
    });

    it("should forward lap totalTime to addLapTime", () => {
      const driver = new Driver("d_test", "Driver Test", "DT");
      const participant = new RaceParticipant("p_test", driver);
      const hd = new DriverHeatData("dhd_test", participant, 0, driver);
      spyOn(hd, "addLapTime");

      mockRaceService.getCurrentHeat.and.returnValue({
        objectId: "heat_test",
        heatDrivers: [hd],
      });

      service.connect();

      const lapData: ILap = {
        objectId: "dhd_test",
        interfaceId: 0,
        driverId: "d_test",
        lapNumber: 1,
        lapTime: 3.456,
        averageLapTime: 3.456,
        medianLapTime: 3.456,
        bestLapTime: 3.456,
        adjustedLapCount: 1,
        totalTime: 3.456,
      };
      lapsSubject.next(lapData);

      expect(hd.addLapTime).toHaveBeenCalledWith(
        1,
        3.456,
        3.456,
        3.456,
        3.456,
        1,
        "d_test",
        undefined,
        undefined,
        jasmine.any(Array),
        true,
        3.456,
      );
    });

    it("should update driver adjustedLapCount when FALSE_START lap is received", () => {
      const driver = new Driver("d_fs", "False Starter", "FS");
      const participant = new RaceParticipant("p_fs", driver);
      const hd = new DriverHeatData("dhd_fs", participant, 0, driver);
      spyOn(hd, "addLapTime");

      mockRaceService.getCurrentHeat.and.returnValue({
        objectId: "heat_fs",
        heatDrivers: [hd],
      });

      service.connect();

      const falseStartLap: ILap = {
        objectId: "dhd_fs",
        type: LapType.FALSE_START,
        adjustedLapCount: -1,
        flag: RaceFlag.RED,
      };
      lapsSubject.next(falseStartLap);

      expect(hd.addLapTime).not.toHaveBeenCalled();
      expect(hd.adjustedLapCount).toBe(-1);
      expect(hd.lapCount).toBe(-1);
      expect(hd.flag).toBe(RaceFlag.RED);
      expect(hd.falseStarts).toBe(1);
      expect(hd.reactionTime).toBe(0);
    });

    it("should keep reactionTime -1 on FALSE_START when restart_on_false_start is true", () => {
      const driver = new Driver("d_fs2", "False Starter 2", "FS2");
      const participant = new RaceParticipant("p_fs2", driver);
      const hd = new DriverHeatData("dhd_fs2", participant, 0, driver);
      hd.reactionTime = -1;

      mockRaceService.getRace.and.returnValue({
        restart_on_false_start: true,
      });
      mockRaceService.getCurrentHeat.and.returnValue({
        objectId: "heat_fs2",
        heatDrivers: [hd],
      });

      service.connect();

      lapsSubject.next({
        objectId: "dhd_fs2",
        type: LapType.FALSE_START,
        adjustedLapCount: 0,
        flag: RaceFlag.RED,
      });

      expect(hd.falseStarts).toBe(1);
      expect(hd.reactionTime).toBe(-1);
    });

    it("should pipe flags to raceFlag$", (done) => {
      const mockFlagSubject = new Subject<RaceFlag>();
      mockDataService.getRaceFlag.and.returnValue(
        mockFlagSubject.asObservable(),
      );

      service.connect();

      service.raceFlag$.subscribe((flag) => {
        if (flag === RaceFlag.GREEN) {
          expect(flag).toBe(RaceFlag.GREEN);
          done();
        }
      });

      mockFlagSubject.next(RaceFlag.GREEN);
    });

    it("should drop transient raceTime 0 during STARTING transition", fakeAsync(() => {
      const raceStateSubject = new Subject<RaceState>();
      mockDataService.getRaceState.and.returnValue(
        raceStateSubject.asObservable(),
      );

      const raceTimeSubject = new Subject<any>();
      mockDataService.getRaceTime.and.returnValue(
        raceTimeSubject.asObservable(),
      );

      const emittedTimes: any[] = [];
      service.connect();
      service.raceTime$.subscribe((t) => emittedTimes.push(t));

      raceStateSubject.next(RaceState.STARTING);
      tick();

      raceTimeSubject.next({ time: 5.0, autoStartRemaining: 5.0 });
      tick();

      raceTimeSubject.next({ time: 0, autoStartRemaining: 0 });
      tick();

      expect(emittedTimes.length).toBe(2);
      expect(emittedTimes[0].time).toBe(0);
      expect(emittedTimes[1].time).toBe(5.0);
    }));
  });

  describe("Connection recovery", () => {
    it("should hydrate drivers when socketConnected$ emits true", () => {
      const socketSubject = new Subject<boolean>();
      mockDataService.socketConnected$ = socketSubject.asObservable();

      spyOn<any>(service, "hydrateDrivers").and.callThrough();

      service.connect();

      expect((service as any).hydrateDrivers).not.toHaveBeenCalled();

      socketSubject.next(true);

      expect((service as any).hydrateDrivers).toHaveBeenCalled();
    });
  });

  describe("Standings Updates", () => {
    it("should update heat standings correctly when receiving a standings update", fakeAsync(() => {
      service.connect();

      const heatMock = {
        heatDrivers: [
          { objectId: "d1", rank: 0, gapLeader: 0, gapPosition: 0 },
          { objectId: "d2", rank: 0, gapLeader: 0, gapPosition: 0 },
        ],
        standings: [] as string[],
      };

      mockRaceService.getCurrentHeat.and.returnValue(heatMock);

      const updateData = {
        updates: [
          { objectId: "d2", rank: 1, gapLeader: 0, gapPosition: 0 },
          { objectId: "d1", rank: 2, gapLeader: 5, gapPosition: 5 },
        ],
      };

      standingsUpdateSubject.next(updateData);
      tick();

      expect(heatMock.standings).toEqual(["d2", "d1"]);
      expect(heatMock.heatDrivers[0].rank).toBe(2);
      expect(heatMock.heatDrivers[1].rank).toBe(1);
    }));
  });

  describe("Reaction Times, Segments and Stream Events", () => {
    it("should process reaction times and emit via reactionTimes$", fakeAsync(() => {
      service.connect();

      const reactionTimeSubject = new Subject<any>();
      mockDataService.getReactionTimes.and.returnValue(
        reactionTimeSubject.asObservable(),
      );

      let emittedReaction: any;
      service.reactionTimes$.subscribe((rt) => (emittedReaction = rt));

      (service as any).reactionTimeSubject.next({
        objectId: "d1",
        reactionTime: 0.125,
      });
      tick();

      expect(emittedReaction).toEqual({
        objectId: "d1",
        reactionTime: 0.125,
      });
    }));

    it("should process record data updates and emit on recordData$", fakeAsync(() => {
      let recordEmitted: any;
      service.recordData$.subscribe((rec) => (recordEmitted = rec));

      const mockRecord: any = {
        trackRecords: [],
        overallRecords: [],
      };

      (service as any).recordDataSubject.next(mockRecord);
      tick();

      expect(recordEmitted).toBe(mockRecord);
    }));

    it("should handle force disconnect immediately", fakeAsync(() => {
      service.connect();
      expect((service as any).isConnected).toBeTrue();

      service.disconnect(true);
      tick();

      expect((service as any).isConnected).toBeFalse();
      expect((service as any).connectionCount).toBe(0);
    }));

    it("should process race updates with event, season, driver, and heat payloads", fakeAsync(() => {
      service.connect();

      const mockExistingRace: any = {
        entity_id: "old_race_id",
        practice: false,
      };
      mockRaceService.getRace = jasmine
        .createSpy("getRace")
        .and.returnValue(mockExistingRace);
      mockRaceService.setRace = jasmine.createSpy("setRace");
      mockRaceService.setParticipants = jasmine.createSpy("setParticipants");
      mockRaceService.setHeats = jasmine.createSpy("setHeats");
      mockRaceService.setCurrentHeat = jasmine.createSpy("setCurrentHeat");

      const updatePayload: any = {
        race: {
          model: { entityId: "new_race_id" },
          name: "Championship Race",
          heatScoring: { finishMethod: 1 },
          overallScoring: { rankingMethod: 1 },
          lanes: [],
        },
        isEvent: true,
        eventId: "event_123",
        eventName: "Grand Prix Cup",
        currentEventRaceIndex: 2,
        totalEventRaces: 5,
        autoAdvanceRemainingSeconds: 15,
        isSeason: true,
        seasonId: "season_456",
        seasonName: "2026 Pro Season",
        seasonStandings: [{ driverId: "d1", points: 25 }],
        drivers: [
          {
            driver: { model: { entityId: "d1" }, name: "Driver 1" },
            car: { name: "Car 1" },
          },
        ],
        heats: [
          {
            heatNumber: 1,
            heatDrivers: [],
          },
        ],
        currentHeat: {
          heatNumber: 1,
          heatDrivers: [],
        },
        recordData: { trackRecords: [] },
      };

      (service as any).driversLoaded = true;
      (service as any).processRaceUpdate(updatePayload);
      tick();

      expect(mockRaceService.setRace).toHaveBeenCalled();
      expect(mockRaceService.setParticipants).toHaveBeenCalled();
      expect(mockRaceService.setHeats).toHaveBeenCalled();
      expect(mockRaceService.setCurrentHeat).toHaveBeenCalled();
      // Cars stay in their lanes (#1210): a full update sets the lane cars.
      expect(mockRaceService.setLaneCars).toHaveBeenCalledWith([]);

      const participantsOrder =
        mockRaceService.setParticipants.calls.first().invocationOrder;
      const heatsOrder = mockRaceService.setHeats.calls.first().invocationOrder;
      const raceOrder = mockRaceService.setRace.calls.first().invocationOrder;
      const currentHeatOrder =
        mockRaceService.setCurrentHeat.calls.first().invocationOrder;

      expect(participantsOrder).toBeLessThan(raceOrder);
      expect(heatsOrder).toBeLessThan(raceOrder);
      expect(raceOrder).toBeLessThan(currentHeatOrder);
    }));

    it("should buffer heat updates when drivers are not loaded and flush once hydrated", fakeAsync(() => {
      const heatsSubject = new Subject<any>();
      const driversSubject = new Subject<any>();
      mockDataService.getHeats.and.returnValue(heatsSubject.asObservable());
      mockDataService.getDrivers.and.returnValue(driversSubject.asObservable());

      service.connect();
      (service as any).driversLoaded = false;

      const mockHeatProto = {
        heatNumber: 1,
        heatDrivers: [],
      };

      heatsSubject.next(mockHeatProto);
      tick();

      expect((service as any).pendingHeat).toBe(mockHeatProto);
      expect(mockRaceService.setCurrentHeat).not.toHaveBeenCalled();

      driversSubject.next([]);
      tick();

      expect((service as any).driversLoaded).toBeTrue();
      expect((service as any).pendingHeat).toBeNull();
      expect(mockRaceService.setCurrentHeat).toHaveBeenCalled();
    }));

    it("should handle error in driver loading gracefully and flush pendingUpdate", fakeAsync(() => {
      const errorDriversSubject = new Subject<any>();
      mockDataService.getDrivers.and.returnValue(
        errorDriversSubject.asObservable(),
      );

      service.connect();
      (service as any).driversLoaded = false;
      (service as any).pendingUpdate = { isEvent: true };
      spyOn(service as any, "processRaceUpdate");

      errorDriversSubject.error(new Error("Network failure"));
      tick();

      expect((service as any).driversLoaded).toBeTrue();
      expect((service as any).processRaceUpdate).toHaveBeenCalledWith({
        isEvent: true,
      });
      expect((service as any).pendingUpdate).toBeNull();
    }));

    it("should update driver participant fuelLevel using laneIndex when carData is received", () => {
      const carDataSubject = new Subject<any>();
      mockDataService.getCarData.and.returnValue(carDataSubject.asObservable());

      const mockHeat = {
        heatDrivers: [
          {
            laneIndex: 2,
            participant: { fuelLevel: 100 },
          },
        ],
      } as any;
      mockRaceService.getCurrentHeat.and.returnValue(mockHeat);

      service.connect();

      carDataSubject.next({
        lane: 2,
        fuelLevel: 45.5,
        isRefueling: true,
      });

      expect(mockHeat.heatDrivers[0].participant.fuelLevel).toBe(45.5);
      expect(mockHeat.heatDrivers[0].isRefueling).toBeTrue();
    });

    it("should merge pending race updates when drivers are not loaded rather than overwriting", fakeAsync(() => {
      const driversSubject = new Subject<any>();
      mockDataService.getDrivers.and.returnValue(driversSubject.asObservable());

      service.connect();
      (service as any).driversLoaded = false;

      const fullUpdate = {
        race: { name: "Full Grand Prix", model: { entityId: "r1" } },
        drivers: [{ name: "Driver 1" }],
        heats: [{ heatNumber: 1 }],
      };

      const partialUpdate = {
        currentHeat: { heatNumber: 2 },
        state: RaceState.RACING,
      };

      raceUpdateSubject.next(fullUpdate);
      tick();

      expect((service as any).pendingUpdate.race).toBeDefined();
      expect((service as any).pendingUpdate.drivers.length).toBe(1);

      raceUpdateSubject.next(partialUpdate);
      tick();

      expect((service as any).pendingUpdate.race).toBeDefined();
      expect((service as any).pendingUpdate.drivers.length).toBe(1);
      expect((service as any).pendingUpdate.heats.length).toBe(1);
      expect((service as any).pendingUpdate.currentHeat.heatNumber).toBe(2);
      expect((service as any).pendingUpdate.state).toBe(RaceState.RACING);
    }));

    it("should trigger updateRaceSubscription(true) when heat arrives but race track is missing", () => {
      const heatsSubject = new Subject<any>();
      mockDataService.getHeats.and.returnValue(heatsSubject.asObservable());
      mockRaceService.getRace.and.returnValue(null);

      service.connect();
      (service as any).driversLoaded = true;

      mockDataService.updateRaceSubscription.calls.reset();

      heatsSubject.next({
        heatNumber: 1,
        heatDrivers: [],
      });

      expect(mockDataService.updateRaceSubscription).toHaveBeenCalledWith(true);
    });

    it("should trigger updateRaceSubscription(true) when partial race update arrives but race track is missing", () => {
      mockRaceService.getRace.and.returnValue(null);

      service.connect();
      (service as any).driversLoaded = true;

      mockDataService.updateRaceSubscription.calls.reset();

      raceUpdateSubject.next({
        currentHeat: { heatNumber: 1 },
      });

      expect(mockDataService.updateRaceSubscription).toHaveBeenCalledWith(true);
    });

    it("should reset isRaceEnded to false and connect to interface socket on startConnection", () => {
      // Simulate state where previous race was RACE_OVER
      (service as any).raceStateSubject.next(RaceState.RACE_OVER);
      (service as any).isRaceEnded = true;

      service.connect();

      expect((service as any).isRaceEnded).toBeFalse();
      expect(mockDataService.connectToInterfaceDataSocket).toHaveBeenCalled();
    });

    it("should reset isRaceEnded and reconnect interface socket when getRaceState transitions from RACE_OVER to NOT_STARTED", () => {
      const stateSubject = new Subject<RaceState>();
      mockDataService.getRaceState.and.returnValue(stateSubject.asObservable());

      service.connect();
      (service as any).isRaceEnded = true;
      mockDataService.connectToInterfaceDataSocket.calls.reset();

      stateSubject.next(RaceState.NOT_STARTED);

      expect((service as any).isRaceEnded).toBeFalse();
      expect(mockDataService.connectToInterfaceDataSocket).toHaveBeenCalled();
    });

    it("should reset connection and ended flags on stopConnection", () => {
      service.connect();
      (service as any).isRaceEnded = true;
      service.isInterfaceConnected = true;
      (service as any).lastInterfaceStatus = 1;
      (service as any).hasInitiallyConnected = true;

      service.disconnect(true);

      expect((service as any).isRaceEnded).toBeFalse();
      expect(service.isInterfaceConnected).toBeFalse();
      expect((service as any).lastInterfaceStatus).toBe(-1);
      expect((service as any).hasInitiallyConnected).toBeFalse();
    });

    it("should reset isRaceEnded and reconnect when processRaceUpdate receives a NOT_STARTED state", () => {
      service.connect();
      (service as any).driversLoaded = true;
      (service as any).isRaceEnded = true;
      mockDataService.connectToInterfaceDataSocket.calls.reset();

      (service as any).processRaceUpdate({
        state: RaceState.NOT_STARTED,
        race: {},
      });

      expect((service as any).isRaceEnded).toBeFalse();
      expect(mockDataService.connectToInterfaceDataSocket).toHaveBeenCalled();
      expect(service["raceStateSubject"].value).toBe(RaceState.NOT_STARTED);
    });

    it("should update total_track_calls and re-emit race when partial race update changes totalTrackCalls", () => {
      const existingRace: any = {
        entity_id: "r1",
        track: { lanes: [] },
        total_track_calls: 0,
      };
      mockRaceService.getRace.and.returnValue(existingRace);

      service.connect();
      (service as any).driversLoaded = true;
      mockRaceService.setRace.calls.reset();

      raceUpdateSubject.next({
        totalTrackCalls: 2,
      });

      expect(existingRace.total_track_calls).toBe(2);
      expect(mockRaceService.setRace).toHaveBeenCalledWith(existingRace);
    });
  });

  describe("WakeLock", () => {
    it("should request wake lock when race enters active Raceday states", () => {
      mockWakeLockService.request.calls.reset();
      (service as any).raceStateSubject.next(RaceState.NOT_STARTED);
      expect(mockWakeLockService.request).toHaveBeenCalled();

      mockWakeLockService.request.calls.reset();
      (service as any).raceStateSubject.next(RaceState.STARTING);
      expect(mockWakeLockService.request).toHaveBeenCalled();

      mockWakeLockService.request.calls.reset();
      (service as any).raceStateSubject.next(RaceState.RACING);
      expect(mockWakeLockService.request).toHaveBeenCalled();

      mockWakeLockService.request.calls.reset();
      (service as any).raceStateSubject.next(RaceState.PAUSED);
      expect(mockWakeLockService.request).toHaveBeenCalled();

      mockWakeLockService.request.calls.reset();
      (service as any).raceStateSubject.next(RaceState.HEAT_OVER);
      expect(mockWakeLockService.request).toHaveBeenCalled();

      mockWakeLockService.request.calls.reset();
      (service as any).raceStateSubject.next(RaceState.RACE_OVER);
      expect(mockWakeLockService.request).toHaveBeenCalled();
    });

    it("should release wake lock when race enters inactive states", () => {
      mockWakeLockService.release.calls.reset();
      (service as any).raceStateSubject.next(RaceState.UNKNOWN_STATE);
      expect(mockWakeLockService.release).toHaveBeenCalled();
    });

    it("should release wake lock on ngOnDestroy", () => {
      mockWakeLockService.release.calls.reset();
      service.ngOnDestroy();
      expect(mockWakeLockService.release).toHaveBeenCalled();
    });

    it("should process group standings update without corrupting overall participant ranks", () => {
      service.connect();

      const overallProto = {
        objectId: "p-d15",
        driver: { model: { entityId: "d15" }, name: "Driver 15" },
        rank: 15,
      };
      const overallParticipant =
        RaceParticipantConverter.fromProto(overallProto);
      expect(overallParticipant.rank).toBe(15);

      groupStandingsUpdateSubject.next({
        group: 2,
        participants: [
          {
            objectId: "p-d15",
            driver: { model: { entityId: "d15" }, name: "Driver 15" },
            rank: 5,
          },
        ],
      });

      expect(mockRaceService.setGroupParticipants).toHaveBeenCalled();
      const groupParticipants =
        mockRaceService.setGroupParticipants.calls.mostRecent().args[0];
      expect(groupParticipants[0].rank).toBe(5);
      expect(groupParticipants[0].groupRank).toBe(5);

      // The overall participant must retain its original rank 15!
      expect(overallParticipant.rank).toBe(15);
      expect(overallParticipant.groupRank).toBe(5);
    });

    it("should sync overall gaps and ranks to current heatDrivers on handleOverallStandingsIncoming", () => {
      service.connect();

      const mockHeatDriver: any = {
        objectId: "hd-1",
        driver: { entity_id: "d1", name: "Driver 1" },
        participant: {
          objectId: "p-d1",
          gapLeader: 0,
          gapPosition: 0,
          rank: 0,
        },
      };
      mockRaceService.getCurrentHeat.and.returnValue({
        heatDrivers: [mockHeatDriver],
      });

      const update = {
        participants: [
          {
            objectId: "p-d1",
            driver: { model: { entityId: "d1" }, name: "Driver 1" },
            rank: 2,
            gapLeader: 0.25,
            gapPosition: 0.25,
            fuelLevel: 80,
          },
        ],
      };

      (service as any).handleOverallStandingsIncoming(update);

      expect(mockRaceService.setParticipants).toHaveBeenCalled();
      expect(mockHeatDriver.overallRank).toBe(2);
      expect(mockHeatDriver.overallGapLeader).toBe(0.25);
      expect(mockHeatDriver.overallGapPosition).toBe(0.25);
      expect(mockHeatDriver.participant.gapLeader).toBe(0.25);
      expect(mockHeatDriver.participant.gapPosition).toBe(0.25);
      expect(mockHeatDriver.participant.fuelLevel).toBe(80);
    });

    it("should emit hardware alerts and track hardwareAlertCount on interface alert event", () => {
      service.connect();

      let receivedAlert: any = null;
      const sub = service.hardwareAlert$.subscribe((alert) => {
        receivedAlert = alert;
      });

      expect(service.hardwareAlertCount).toBe(0);

      const alertEvent: IInterfaceEvent = {
        alert: {
          interfaceIndex: 0,
          interfaceName: "Arduino (COM1)",
          alertType: AlertType.ALERT_TYPE_BROWNOUT_RESET,
          severity: AlertSeverity.ALERT_SEVERITY_WARNING,
          titleKey: "ALERT_BROWNOUT_TITLE",
          messageKey: "ALERT_BROWNOUT_MSG",
          details: "Microcontroller brownout detected",
          occurrenceCount: 1,
          timestampMs: 1234567890,
        },
      };

      interfaceEventsSubject.next(alertEvent);

      expect(receivedAlert).not.toBeNull();
      expect(receivedAlert.titleKey).toBe("ALERT_BROWNOUT_TITLE");
      expect(receivedAlert.occurrenceCount).toBe(1);
      expect(service.hardwareAlertCount).toBe(1);

      // Subsequent alert increments count
      interfaceEventsSubject.next({
        alert: {
          ...alertEvent.alert,
          occurrenceCount: 2,
        },
      });

      expect(service.hardwareAlertCount).toBe(2);

      service.clearHardwareAlert();
      expect(service.hardwareAlertCount).toBe(0);
      sub.unsubscribe();
    });

    it("should set isMinLapTime on MIN_LAP_TIME lap event and clear on next valid lap", () => {
      const driverData = new DriverHeatData(
        "hd1",
        {
          objectId: "p1",
          driver: { entity_id: "d1", name: "Driver 1" },
        } as any,
        0,
      );
      mockRaceService.getCurrentHeat.and.returnValue({
        objectId: "h1",
        heatNumber: 1,
        heatDrivers: [driverData],
      });
      mockRaceService.getHeats.and.returnValue([]);

      (service as any).handleLapIncoming({
        objectId: "hd1",
        lapTime: 0.9,
        type: LapType.MIN_LAP_TIME,
      });
      expect(driverData.isMinLapTime).toBeTrue();

      (service as any).handleLapIncoming({
        objectId: "hd1",
        lapNumber: 1,
        lapTime: 4.5,
        averageLapTime: 4.5,
        medianLapTime: 4.5,
        bestLapTime: 4.5,
        adjustedLapCount: 1,
        type: LapType.LAP,
      });
      expect(driverData.isMinLapTime).toBeFalse();
    });

    it("should set isFalseStart on FALSE_START lap event, keep on MIN_LAP_TIME, and clear on next counted lap", () => {
      const driverData = new DriverHeatData(
        "hd1",
        {
          objectId: "p1",
          driver: { entity_id: "d1", name: "Driver 1" },
        } as any,
        0,
      );
      mockRaceService.getCurrentHeat.and.returnValue({
        objectId: "h1",
        heatNumber: 1,
        heatDrivers: [driverData],
      });
      mockRaceService.getHeats.and.returnValue([]);

      (service as any).handleLapIncoming({
        objectId: "hd1",
        lapTime: 0,
        type: LapType.FALSE_START,
      });
      expect(driverData.isFalseStart).toBeTrue();

      (service as any).handleLapIncoming({
        objectId: "hd1",
        lapTime: 0.9,
        type: LapType.MIN_LAP_TIME,
      });
      expect(driverData.isFalseStart).toBeTrue();

      (service as any).handleLapIncoming({
        objectId: "hd1",
        lapNumber: 1,
        lapTime: 4.5,
        averageLapTime: 4.5,
        medianLapTime: 4.5,
        bestLapTime: 4.5,
        adjustedLapCount: 1,
        type: LapType.LAP,
      });
      expect(driverData.isFalseStart).toBeFalse();
    });
  });
});
