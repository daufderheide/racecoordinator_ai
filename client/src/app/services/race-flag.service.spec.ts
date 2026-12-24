import { TestBed } from "@angular/core/testing";
import { BehaviorSubject, of, Subject } from "rxjs";
import { DataService } from "@app/data.service";
import { RaceFlag, RaceState } from "@app/proto/antigravity";

import { RaceService } from "./race.service";
import { RaceConnectionService } from "./race-connection.service";
import { RaceFlagService } from "./race-flag.service";
import { RaceTimeService } from "./race-time.service";
import { SettingsService } from "./settings.service";

describe("RaceFlagService", () => {
  let service: RaceFlagService;
  let raceFlagSubject: BehaviorSubject<RaceFlag>;
  let raceStateSubject: BehaviorSubject<RaceState>;
  let currentHeatSubject: BehaviorSubject<any>;

  beforeEach(() => {
    raceFlagSubject = new BehaviorSubject<RaceFlag>(RaceFlag.RED);
    raceStateSubject = new BehaviorSubject<RaceState>(RaceState.NOT_STARTED);
    currentHeatSubject = new BehaviorSubject<any>(null);

    const raceConnectionSpy = jasmine.createSpyObj(
      "RaceConnectionService",
      [],
      {
        raceFlag$: raceFlagSubject.asObservable(),
        raceState$: raceStateSubject.asObservable(),
      },
    );

    const raceServiceSpy = jasmine.createSpyObj("RaceService", ["getRace"], {
      currentHeat$: currentHeatSubject.asObservable(),
    });
    raceServiceSpy.getRace.and.returnValue(null);

    const raceTimeSpy = jasmine.createSpyObj("RaceTimeService", [], {
      isWarmup$: of(false),
      isCooldown$: of(false),
      isWarmup: false,
      isCooldown: false,
    });

    const settingsServiceSpy = jasmine.createSpyObj("SettingsService", [
      "getSettings",
    ]);
    const dataServiceSpy = jasmine.createSpyObj("DataService", ["listAssets"], {
      serverUrl: "http://localhost:7070",
    });
    dataServiceSpy.listAssets.and.returnValue(of([]));
    dataServiceSpy.socketConnected$ = of(true);

    TestBed.configureTestingModule({
      providers: [
        RaceFlagService,
        { provide: RaceConnectionService, useValue: raceConnectionSpy },
        { provide: RaceService, useValue: raceServiceSpy },
        { provide: RaceTimeService, useValue: raceTimeSpy },
        { provide: SettingsService, useValue: settingsServiceSpy },
        { provide: DataService, useValue: dataServiceSpy },
      ],
    });
    service = TestBed.inject(RaceFlagService);
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  it("should return flag.not_started and red color initially", () => {
    expect(service.getFlagType()).toBe("flag.not_started");
    expect(service.getFlagColor()).toBe("red");
  });

  it("shows the Racing Yellow flag during the Racing Yellow state", () => {
    raceStateSubject.next(RaceState.RACING_YELLOW);
    raceFlagSubject.next(RaceFlag.CAUTION);
    expect(service.isRacingYellow).toBeTrue();
    expect(service.getFlagType()).toBe("flag.racing_yellow");
    expect(service.getFlagColor()).toBe("yellow");

    raceStateSubject.next(RaceState.RACING_YELLOW_RESTART);
    expect(service.isRacingYellow).toBeTrue();
    expect(service.getFlagType()).toBe("flag.racing_yellow");

    raceStateSubject.next(RaceState.PAUSED);
    raceFlagSubject.next(RaceFlag.YELLOW);
    expect(service.isRacingYellow).toBeFalse();
  });

  it("falls back to the warmup flag when racing_yellow is unset on the race", () => {
    const raceSvc = TestBed.inject(RaceService) as jasmine.SpyObj<RaceService>;
    raceSvc.getRace.and.returnValue({
      slots: { "flag.warmup": "asset-warmup-id" },
    } as any);
    (service as any).assets = [
      { entity_id: "asset-warmup-id", url: "/assets/warmup.png" },
    ];
    raceStateSubject.next(RaceState.RACING_YELLOW);
    raceFlagSubject.next(RaceFlag.CAUTION);
    expect(service.getFlagUrl()).toBe(
      "http://localhost:7070/assets/warmup.png",
    );
  });

  it("should update behavioral flag type and color when RaceConnectionService emits", () => {
    raceStateSubject.next(RaceState.RACING);
    raceFlagSubject.next(RaceFlag.GREEN);
    expect(service.getFlagType()).toBe("flag.racing");
    expect(service.getFlagColor()).toBe("green");

    raceStateSubject.next(RaceState.PAUSED);
    raceFlagSubject.next(RaceFlag.YELLOW);
    expect(service.getFlagType()).toBe("flag.heat_paused");
    expect(service.getFlagColor()).toBe("yellow");

    raceStateSubject.next(RaceState.RACING);
    raceFlagSubject.next(RaceFlag.WHITE);
    expect(service.getFlagType()).toBe("flag.one_lap_to_go");
    expect(service.getFlagColor()).toBe("white");

    raceStateSubject.next(RaceState.RACING);
    raceFlagSubject.next(RaceFlag.CHECKERED);
    expect(service.getFlagType()).toBe("flag.heat_finishing");
    expect(service.getFlagColor()).toBe("checkered");

    raceStateSubject.next(RaceState.RACE_OVER);
    raceFlagSubject.next(RaceFlag.CHECKERED);
    expect(service.getFlagType()).toBe("flag.race_over");
    expect(service.getFlagColor()).toBe("checkered");

    raceFlagSubject.next(RaceFlag.GREEN_YELLOW);
    expect(service.getFlagType()).toBe("flag.warmup");
    expect(service.getFlagColor()).toBe("green");

    raceFlagSubject.next(RaceFlag.BLACK);
    expect(service.getFlagType()).toBe("flag.penalty");
    expect(service.getFlagColor()).toBe("black");
  });

  it("should distinguish initial start from restart countdown", () => {
    raceStateSubject.next(RaceState.STARTING);
    raceFlagSubject.next(RaceFlag.RED);
    currentHeatSubject.next({ started: false, heatDrivers: [] });
    expect(service.getFlagType()).toBe("flag.starting");

    // Pre-heat userLaps adjustment (physicalLapCount === 0, lapCount > 0) must still be initial start
    currentHeatSubject.next({
      started: false,
      heatDrivers: [{ physicalLapCount: 0, lapCount: 5 }],
    });
    expect(service.getFlagType()).toBe("flag.starting");

    currentHeatSubject.next({ started: true, heatDrivers: [] });
    expect(service.getFlagType()).toBe("flag.restarting");
  });

  it("should return translatable flag names", () => {
    raceStateSubject.next(RaceState.NOT_STARTED);
    raceFlagSubject.next(RaceFlag.RED);
    expect(service.getFlagNameKey()).toBe("UE_LABEL_FLAG_NOT_STARTED");

    raceStateSubject.next(RaceState.RACING);
    raceFlagSubject.next(RaceFlag.GREEN);
    expect(service.getFlagNameKey()).toBe("UE_LABEL_FLAG_RACING");
  });

  describe("getFlagUrl", () => {
    let raceService: jasmine.SpyObj<RaceService>;
    let settingsService: jasmine.SpyObj<any>;

    beforeEach(() => {
      raceService = TestBed.inject(RaceService) as jasmine.SpyObj<RaceService>;
      settingsService = TestBed.inject(SettingsService) as any;

      settingsService.getSettings.and.returnValue({
        serverIp: "localhost",
        serverPort: 7070,
      });
    });

    it("should resolve via race slot if available", () => {
      raceService.getRace.and.returnValue({
        slots: { "flag.racing": "asset-green-id" },
      } as any);
      (service as any).assets = [
        { entity_id: "asset-green-id", url: "/assets/green.png" },
      ];

      raceStateSubject.next(RaceState.RACING);
      const url = service.getFlagUrl(RaceFlag.GREEN);
      expect(url).toBe("http://localhost:7070/assets/green.png");
    });

    it("should use dataService.serverUrl to resolve asset URLs (mobile bug fix)", () => {
      const dataService = TestBed.inject(DataService) as any;
      const originalServerUrl = dataService.serverUrl;
      Object.defineProperty(dataService, "serverUrl", {
        get: () => "http://192.168.1.100:7070",
        configurable: true,
      });

      raceService.getRace.and.returnValue({
        slots: { "flag.racing": "asset-green-id" },
      } as any);
      (service as any).assets = [
        { entity_id: "asset-green-id", url: "/assets/green.png" },
      ];

      settingsService.getSettings.and.returnValue({
        serverIp: "localhost",
        serverPort: 7070,
      });

      raceStateSubject.next(RaceState.RACING);
      const url = service.getFlagUrl(RaceFlag.GREEN);
      expect(url).toBe("http://192.168.1.100:7070/assets/green.png");

      Object.defineProperty(dataService, "serverUrl", {
        get: () => originalServerUrl,
        configurable: true,
      });
    });

    it("should fall back to default race slot assets when no race is active", () => {
      const dataService = TestBed.inject(DataService) as any;
      dataService.getAssetUrl = jasmine
        .createSpy("getAssetUrl")
        .and.callFake((id: string) => `/assets/default/${id}.png`);
      raceService.getRace.and.returnValue(undefined);
      (service as any).assets = [];

      expect(service.getFlagUrl("flag.racing")).toContain("default_flag_green");
      expect(service.getFlagUrl("flag.heat_paused")).toContain(
        "default_flag_yellow",
      );
      expect(service.getFlagUrl("flag.heat_over")).toContain(
        "default_flag_red",
      );
    });

    it("should handle asset matching by model.entityId, _id, or dataService.getAssetUrl", () => {
      raceService.getRace.and.returnValue({
        slots: { "flag.racing": "asset-custom" },
      } as any);
      const dataService = TestBed.inject(DataService) as any;
      dataService.getAssetUrl = jasmine
        .createSpy("getAssetUrl")
        .and.returnValue("https://cdn.example.com/asset.png");

      // Match by model.entityId
      (service as any).assets = [
        { model: { entityId: "asset-custom" }, url: "assets/custom1.png" },
      ];
      expect(service.getFlagUrl("flag.racing")).toBe(
        "http://localhost:7070/assets/custom1.png",
      );

      // Match by _id
      (service as any).assets = [
        { _id: "asset-custom", url: "https://external.com/custom2.png" },
      ];
      expect(service.getFlagUrl("flag.racing")).toBe(
        "https://external.com/custom2.png",
      );

      // Fallback to dataService.getAssetUrl
      (service as any).assets = [];
      expect(service.getFlagUrl("flag.racing")).toBe(
        "https://cdn.example.com/asset.png",
      );
    });

    it("should fallback to unknown state switch cases when state is UNKNOWN_STATE", () => {
      raceStateSubject.next(RaceState.UNKNOWN_STATE);

      expect(service.getBehavioralFlagKey(RaceFlag.GREEN)).toBe("flag.racing");
      expect(service.getBehavioralFlagKey(RaceFlag.YELLOW)).toBe(
        "flag.heat_paused",
      );
      expect(service.getBehavioralFlagKey(RaceFlag.RED)).toBe(
        "flag.not_started",
      );
      expect(service.getBehavioralFlagKey(RaceFlag.CHECKERED)).toBe(
        "flag.heat_finishing",
      );
      expect(service.getBehavioralFlagKey(RaceFlag.UNKNOWN_FLAG)).toBe(
        "flag.not_started",
      );
    });

    it("should test getFlagTypeForFlag and getFlagColor branches", () => {
      expect(service.getFlagTypeForFlag(RaceFlag.GREEN)).toBe("green");
      expect(service.getFlagTypeForFlag(RaceFlag.YELLOW)).toBe("yellow");
      expect(service.getFlagTypeForFlag(RaceFlag.RED)).toBe("red");
      expect(service.getFlagTypeForFlag(RaceFlag.WHITE)).toBe("white");
      expect(service.getFlagTypeForFlag(RaceFlag.CHECKERED)).toBe("checkered");
      expect(service.getFlagTypeForFlag(RaceFlag.BLACK)).toBe("black");
      expect(service.getFlagTypeForFlag(RaceFlag.GREEN_YELLOW)).toBe("green");
      expect(service.getFlagTypeForFlag(RaceFlag.UNKNOWN_FLAG)).toBe("red");
    });

    it("should fallback to an empty string if neither race slot nor settings provide a URL", () => {
      raceService.getRace.and.returnValue(undefined);
      settingsService.getSettings.and.returnValue({
        serverIp: "localhost",
        serverPort: 7070,
      });

      const url = service.getFlagUrl("flag.unconfigured");
      expect(url).toBe("");
    });
  });

  describe("Connection recovery", () => {
    it("should reload assets when socketConnected$ emits true", () => {
      const socketSubject = new Subject<boolean>();
      const assetsSubject = new Subject<any[]>();

      const customDataServiceSpy = jasmine.createSpyObj(
        "DataService",
        ["listAssets"],
        { serverUrl: "http://localhost:7070" },
      );
      customDataServiceSpy.socketConnected$ = socketSubject.asObservable();
      customDataServiceSpy.listAssets.and.returnValue(
        assetsSubject.asObservable(),
      );

      const customRaceConnectionSpy = jasmine.createSpyObj(
        "RaceConnectionService",
        [],
        {
          raceFlag$: of(RaceFlag.RED),
          raceState$: of(RaceState.RACING),
        },
      );
      const customRaceServiceSpy = jasmine.createSpyObj(
        "RaceService",
        ["getRace"],
        {
          currentHeat$: of(null),
        },
      );
      customRaceServiceSpy.getRace.and.returnValue({
        slots: { "flag.racing": "asset-green-id" },
      } as any);
      const customSettingsServiceSpy = jasmine.createSpyObj("SettingsService", [
        "getSettings",
      ]);
      customSettingsServiceSpy.getSettings.and.returnValue({
        serverIp: "localhost",
        serverPort: 7070,
      });

      const customService = new RaceFlagService(
        customRaceConnectionSpy as any,
        customRaceServiceSpy as any,
        customSettingsServiceSpy as any,
        customDataServiceSpy as any,
      );

      expect(customDataServiceSpy.listAssets).not.toHaveBeenCalled();

      socketSubject.next(true);

      expect(customDataServiceSpy.listAssets).toHaveBeenCalled();

      const mockAssets = [
        { entity_id: "asset-green-id", url: "/assets/green.png" },
      ];
      assetsSubject.next(mockAssets);

      expect(customService.getFlagUrl(RaceFlag.GREEN)).toContain("green.png");
    });
  });

  describe("getCurrentFlagUrl and currentFlagUrl$", () => {
    it("should return the behavioral flag url via getCurrentFlagUrl", () => {
      spyOn(service, "getFlagUrl").and.returnValue(
        "http://localhost:7070/assets/flag.png",
      );
      expect(service.getCurrentFlagUrl()).toBe(
        "http://localhost:7070/assets/flag.png",
      );
      expect(service.getFlagUrl).toHaveBeenCalledWith(service.getFlagType());
    });

    it("should emit on currentFlagUrl$ when race flag or race state changes", (done) => {
      spyOn(service, "getFlagUrl").and.returnValue(
        "http://localhost:7070/assets/green.png",
      );

      service.currentFlagUrl$.subscribe((url) => {
        if (url === "http://localhost:7070/assets/green.png") {
          expect(url).toBe("http://localhost:7070/assets/green.png");
          done();
        }
      });

      raceFlagSubject.next(RaceFlag.GREEN);
    });
  });

  describe("with RaceTimeService (cooldown & warmup)", () => {
    let mockRaceTimeService: any;
    let isCooldownSubject: BehaviorSubject<boolean>;
    let isWarmupSubject: BehaviorSubject<boolean>;
    let serviceWithTime: RaceFlagService;

    beforeEach(() => {
      isCooldownSubject = new BehaviorSubject<boolean>(false);
      isWarmupSubject = new BehaviorSubject<boolean>(false);
      mockRaceTimeService = {
        isCooldown$: isCooldownSubject.asObservable(),
        isWarmup$: isWarmupSubject.asObservable(),
        isCooldown: false,
        isWarmup: false,
      };

      serviceWithTime = new RaceFlagService(
        TestBed.inject(RaceConnectionService),
        TestBed.inject(RaceService),
        TestBed.inject(SettingsService),
        TestBed.inject(DataService),
        mockRaceTimeService,
      );
    });

    it("should return flag.warmup when in HEAT_OVER during cooldown", () => {
      raceStateSubject.next(RaceState.HEAT_OVER);
      raceFlagSubject.next(RaceFlag.RED);
      mockRaceTimeService.isCooldown = true;
      expect(serviceWithTime.getFlagType()).toBe("flag.warmup");
      expect(serviceWithTime.getFlagColor()).toBe("green");
    });

    it("should return flag.heat_over when in HEAT_OVER not during cooldown", () => {
      raceStateSubject.next(RaceState.HEAT_OVER);
      raceFlagSubject.next(RaceFlag.RED);
      mockRaceTimeService.isCooldown = false;
      expect(serviceWithTime.getFlagType()).toBe("flag.heat_over");
      expect(serviceWithTime.getFlagColor()).toBe("red");
    });

    it("should return flag.warmup when in RACE_OVER during cooldown and flag.race_over after cooldown", () => {
      raceStateSubject.next(RaceState.RACE_OVER);
      raceFlagSubject.next(RaceFlag.GREEN_YELLOW);
      mockRaceTimeService.isCooldown = true;
      expect(serviceWithTime.getFlagType()).toBe("flag.warmup");
      expect(serviceWithTime.getFlagColor()).toBe("green");

      raceFlagSubject.next(RaceFlag.CHECKERED);
      mockRaceTimeService.isCooldown = false;
      expect(serviceWithTime.getFlagType()).toBe("flag.race_over");
      expect(serviceWithTime.getFlagColor()).toBe("checkered");
    });

    it("should return flag.warmup when in NOT_STARTED during warmup", () => {
      raceStateSubject.next(RaceState.NOT_STARTED);
      raceFlagSubject.next(RaceFlag.RED);
      mockRaceTimeService.isWarmup = true;
      expect(serviceWithTime.getFlagType()).toBe("flag.warmup");
      expect(serviceWithTime.getFlagColor()).toBe("green");
    });

    it("should emit new flag url when isCooldown$ emits", (done) => {
      raceStateSubject.next(RaceState.HEAT_OVER);
      mockRaceTimeService.isCooldown = true;
      spyOn(serviceWithTime, "getFlagUrl").and.returnValue(
        "http://localhost:7070/assets/warmup.png",
      );

      serviceWithTime.currentFlagUrl$.subscribe((url) => {
        if (url === "http://localhost:7070/assets/warmup.png") {
          expect(url).toBe("http://localhost:7070/assets/warmup.png");
          done();
        }
      });

      isCooldownSubject.next(true);
    });
  });

  describe("handleRaceStateChange and handleRaceFlagChange", () => {
    it("should update isRacingYellow and emit flag url on RACING_YELLOW state change", () => {
      expect(service.isRacingYellow).toBeFalse();

      service.handleRaceStateChange(RaceState.RACING_YELLOW);
      expect(service.isRacingYellow).toBeTrue();
      expect(service.getFlagType()).toBe("flag.racing_yellow");

      service.handleRaceStateChange(RaceState.RACING);
      expect(service.isRacingYellow).toBeFalse();
      expect(service.getFlagType()).toBe("flag.racing");
    });

    it("should update flag on PAUSED state change", () => {
      service.handleRaceStateChange(RaceState.PAUSED);
      expect(service.isRacingYellow).toBeFalse();
      expect(service.getFlagType()).toBe("flag.heat_paused");
    });

    it("should no-op when state is identical", () => {
      service.handleRaceStateChange(RaceState.PAUSED);
      const notifySpy = spyOn<any>(service, "notifySubscribers");
      service.handleRaceStateChange(RaceState.PAUSED);
      expect(notifySpy).not.toHaveBeenCalled();
    });

    it("should update flag on handleRaceFlagChange", () => {
      service.handleRaceStateChange(RaceState.UNKNOWN_STATE);
      service.handleRaceFlagChange(RaceFlag.YELLOW);
      expect(service.getFlagType()).toBe("flag.heat_paused");

      const notifySpy = spyOn<any>(service, "notifySubscribers");
      service.handleRaceFlagChange(RaceFlag.YELLOW);
      expect(notifySpy).not.toHaveBeenCalled();
    });
  });
});
