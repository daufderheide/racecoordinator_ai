import { TestBed } from "@angular/core/testing";
import { of, Subject, throwError } from "rxjs";
import { DataService } from "@app/data.service";
import { CustomUI } from "@app/models/custom-ui";
import { LoggerService } from "@app/services/logger.service";
import { CLIENT_VERSION_BUILD } from "@app/version";

import { CustomUiService } from "./custom-ui.service";

describe("CustomUiService", () => {
  let service: CustomUiService;
  let dataServiceSpy: jasmine.SpyObj<DataService>;
  let loggerSpy: jasmine.SpyObj<LoggerService>;

  const mockCustomUIs: CustomUI[] = [
    {
      entity_id: "default_ui_layout_rc_ai",
      name: "Default UI Layout",
      is_default: true,
      layoutJson: "[]",
    },
    {
      entity_id: "custom-layout-1",
      name: "My Custom Layout",
      is_default: false,
      layoutJson: '[{"type":"lane-view"}]',
    },
  ];

  beforeEach(() => {
    CustomUiService.clearSnapshot();
    const dataSpy = jasmine.createSpyObj("DataService", ["getCustomUIs"]);
    dataSpy.socketConnected$ = of(true);
    const lSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "warn",
      "error",
      "debug",
      "log",
    ]);

    TestBed.configureTestingModule({
      providers: [
        CustomUiService,
        { provide: DataService, useValue: dataSpy },
        { provide: LoggerService, useValue: lSpy },
      ],
    });

    service = TestBed.inject(CustomUiService);
    dataServiceSpy = TestBed.inject(DataService) as jasmine.SpyObj<DataService>;
    loggerSpy = TestBed.inject(LoggerService) as jasmine.SpyObj<LoggerService>;

    dataServiceSpy.getCustomUIs.and.returnValue(of(mockCustomUIs));
  });

  afterEach(() => {
    CustomUiService.clearSnapshot();
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  it("should initialize and load custom UIs and emit on customUIs$", async () => {
    let emittedUIs: CustomUI[] = [];
    service.customUIs$.subscribe((uis) => {
      emittedUIs = uis;
    });

    await service.initialize();
    expect(service.isInitialized()).toBeTrue();
    expect(service.getCustomUIs().length).toBe(2);
    expect(service.getCustomUI("custom-layout-1")?.name).toBe(
      "My Custom Layout",
    );
    expect(service.getCustomUI("non-existent")).toBeUndefined();
    expect(emittedUIs.length).toBe(2);
    expect(emittedUIs[1].name).toBe("My Custom Layout");
  });

  it("should handle initialization error when server is offline (status 0)", async () => {
    dataServiceSpy.getCustomUIs.and.returnValue(
      throwError(() => ({ status: 0, message: "Offline" })),
    );

    await service.initialize();
    expect(service.isInitialized()).toBeTrue();
    expect(service.getCustomUIs().length).toBe(0);
    expect(loggerSpy.debug).toHaveBeenCalled();
  });

  it("should handle initialization error when server returns error (status 500)", async () => {
    dataServiceSpy.getCustomUIs.and.returnValue(
      throwError(() => ({ status: 500, message: "Internal error" })),
    );

    await service.initialize();
    expect(service.isInitialized()).toBeTrue();
    expect(service.getCustomUIs().length).toBe(0);
    expect(loggerSpy.error).toHaveBeenCalled();
  });

  it("should auto-initialize custom UIs when socketConnected$ emits true", () => {
    const socketSubject = new Subject<boolean>();
    const customDataSpy = jasmine.createSpyObj("DataService", ["getCustomUIs"]);
    customDataSpy.socketConnected$ = socketSubject.asObservable();
    customDataSpy.getCustomUIs.and.returnValue(of(mockCustomUIs));

    const customLoggerSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "error",
      "debug",
      "log",
    ]);

    spyOn(CustomUiService.prototype, "initialize").and.callThrough();

    new CustomUiService(customDataSpy as any, customLoggerSpy as any);

    expect(CustomUiService.prototype.initialize).not.toHaveBeenCalled();

    socketSubject.next(true);

    expect(CustomUiService.prototype.initialize).toHaveBeenCalled();
  });

  it("should clear cached custom UIs and reload on resetForDatabaseChange", async () => {
    await service.initialize();
    expect(service.getCustomUIs().length).toBe(2);

    const newDbUis: CustomUI[] = [
      {
        entity_id: "db2-ui",
        name: "DB2 UI",
        is_default: true,
        layoutJson: "[]",
      },
    ];
    dataServiceSpy.getCustomUIs.and.returnValue(of(newDbUis));

    await service.resetForDatabaseChange();
    expect(service.getCustomUIs()).toEqual(newDbUis);
    expect(service.getCustomUI("custom-layout-1")).toBeUndefined();
    expect(service.getCustomUI("db2-ui")?.name).toBe("DB2 UI");
  });

  it("should ignore stale out-of-order initialize() responses", async () => {
    const firstResponse$ = new Subject<CustomUI[]>();
    const secondResponse$ = new Subject<CustomUI[]>();
    let callCount = 0;
    dataServiceSpy.getCustomUIs.and.callFake(() => {
      callCount++;
      return callCount === 1
        ? firstResponse$.asObservable()
        : secondResponse$.asObservable();
    });

    const firstPromise = service.initialize();
    const secondPromise = service.initialize();

    const newerUIs: CustomUI[] = [
      {
        entity_id: "newer-ui",
        name: "Newer UI",
        is_default: false,
        layoutJson: "[]",
      },
    ];
    const staleUIs: CustomUI[] = [
      {
        entity_id: "stale-ui",
        name: "Stale UI",
        is_default: false,
        layoutJson: "[]",
      },
    ];

    secondResponse$.next(newerUIs);
    secondResponse$.complete();
    await secondPromise;

    firstResponse$.next(staleUIs);
    firstResponse$.complete();
    await firstPromise;

    expect(service.getCustomUIs()).toEqual(newerUIs);
    expect(service.getCustomUI("stale-ui")).toBeUndefined();
    expect(service.getCustomUI("newer-ui")?.name).toBe("Newer UI");
  });

  it("should deduplicate concurrent ensureInitialized calls and resolve immediately once initialized", async () => {
    const socketSubject = new Subject<boolean>();
    const response$ = new Subject<CustomUI[]>();
    const customDataSpy = jasmine.createSpyObj("DataService", ["getCustomUIs"]);
    customDataSpy.socketConnected$ = socketSubject.asObservable();
    customDataSpy.getCustomUIs.and.returnValue(response$.asObservable());
    const customLoggerSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "error",
      "debug",
      "log",
    ]);

    const svc = new CustomUiService(
      customDataSpy as any,
      customLoggerSpy as any,
    );

    const p1 = svc.ensureInitialized();
    const p2 = svc.ensureInitialized();

    expect(customDataSpy.getCustomUIs).toHaveBeenCalledTimes(1);

    response$.next(mockCustomUIs);
    response$.complete();
    await Promise.all([p1, p2]);

    expect(svc.isInitialized()).toBeTrue();
    expect(svc.getCustomUIs().length).toBe(2);

    await svc.ensureInitialized();
    expect(customDataSpy.getCustomUIs).toHaveBeenCalledTimes(1);
  });

  it("should not cancel an in-flight ensureInitialized fetch when socketConnected$ emits true", async () => {
    const socketSubject = new Subject<boolean>();
    const response$ = new Subject<CustomUI[]>();
    const customDataSpy = jasmine.createSpyObj("DataService", ["getCustomUIs"]);
    customDataSpy.socketConnected$ = socketSubject.asObservable();
    customDataSpy.getCustomUIs.and.returnValue(response$.asObservable());
    const customLoggerSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "error",
      "debug",
      "log",
    ]);

    const svc = new CustomUiService(
      customDataSpy as any,
      customLoggerSpy as any,
    );

    const initPromise = svc.ensureInitialized();
    expect(customDataSpy.getCustomUIs).toHaveBeenCalledTimes(1);

    socketSubject.next(true);
    expect(customDataSpy.getCustomUIs).toHaveBeenCalledTimes(1);

    response$.next(mockCustomUIs);
    response$.complete();
    await initPromise;

    expect(svc.isInitialized()).toBeTrue();
    expect(svc.getCustomUIs().length).toBe(2);
  });

  it("should seed synchronously from window.opener snapshot when version matches and ignore version mismatch", () => {
    const openerDescriptor = Object.getOwnPropertyDescriptor(window, "opener");
    const openerDataSpy = jasmine.createSpyObj("DataService", ["getCustomUIs"]);
    openerDataSpy.socketConnected$ = new Subject<boolean>().asObservable();
    const openerLoggerSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "error",
      "debug",
      "log",
    ]);

    try {
      Object.defineProperty(window, "opener", {
        configurable: true,
        value: {
          __rcCustomUIs: {
            version: CLIENT_VERSION_BUILD,
            customUIs: mockCustomUIs,
          },
        },
      });

      const seededSvc = new CustomUiService(
        openerDataSpy as any,
        openerLoggerSpy as any,
      );
      expect(seededSvc.isInitialized()).toBeTrue();
      expect(seededSvc.getCustomUI("custom-layout-1")?.name).toBe(
        "My Custom Layout",
      );

      CustomUiService.clearSnapshot();
      Object.defineProperty(window, "opener", {
        configurable: true,
        value: {
          __rcCustomUIs: {
            version: "stale-version",
            customUIs: mockCustomUIs,
          },
        },
      });

      const unseededSvc = new CustomUiService(
        openerDataSpy as any,
        openerLoggerSpy as any,
      );
      expect(unseededSvc.isInitialized()).toBeFalse();
      expect(unseededSvc.getCustomUIs()).toEqual([]);
    } finally {
      if (openerDescriptor) {
        Object.defineProperty(window, "opener", openerDescriptor);
      } else {
        delete (window as any).opener;
      }
    }
  });

  it("should seed synchronously from sessionStorage snapshot on refresh and clear it on resetForDatabaseChange", async () => {
    await service.initialize();
    expect(window.sessionStorage.getItem("rc_custom_uis_snapshot")).toContain(
      "custom-layout-1",
    );

    const refreshDataSpy = jasmine.createSpyObj("DataService", [
      "getCustomUIs",
    ]);
    refreshDataSpy.socketConnected$ = new Subject<boolean>().asObservable();
    const refreshLoggerSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "error",
      "debug",
      "log",
    ]);

    const refreshedSvc = new CustomUiService(
      refreshDataSpy as any,
      refreshLoggerSpy as any,
    );
    expect(refreshedSvc.isInitialized()).toBeTrue();
    expect(refreshedSvc.getCustomUI("custom-layout-1")?.name).toBe(
      "My Custom Layout",
    );

    refreshDataSpy.getCustomUIs.and.returnValue(of([]));
    await refreshedSvc.resetForDatabaseChange();
    expect(refreshedSvc.getCustomUIs()).toEqual([]);
    expect(window.sessionStorage.getItem("rc_custom_uis_snapshot")).toBeNull();

    const newDbUis: CustomUI[] = [
      {
        entity_id: "db2-ui",
        name: "DB2 UI",
        is_default: true,
        layoutJson: "[]",
      },
    ];
    refreshDataSpy.getCustomUIs.and.returnValue(of(newDbUis));
    await refreshedSvc.resetForDatabaseChange();
    expect(window.sessionStorage.getItem("rc_custom_uis_snapshot")).toContain(
      "db2-ui",
    );
    expect(
      window.sessionStorage.getItem("rc_custom_uis_snapshot"),
    ).not.toContain("custom-layout-1");
  });
});
