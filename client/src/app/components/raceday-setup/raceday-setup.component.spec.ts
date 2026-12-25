import { ChangeDetectorRef, Compiler, Injector } from "@angular/core";
import {
  ComponentFixture,
  discardPeriodicTasks,
  fakeAsync,
  flushMicrotasks,
  TestBed,
  tick,
} from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { BehaviorSubject, of, throwError } from "rxjs";
import { AnalyticsService } from "@app/analytics.service";
import { DataService } from "@app/data.service";
import { Role } from "@app/models/role";
import { Settings } from "@app/models/settings";
import { RaceFlag } from "@app/proto/antigravity";
import { AuthService } from "@app/services/auth.service";
import {
  ConnectionMonitorService,
  ConnectionState,
} from "@app/services/connection-monitor.service";
import { DynamicComponentService } from "@app/services/dynamic-component.service";
import { EloRankingsService } from "@app/services/elo-rankings.service";
import { FileSystemService } from "@app/services/file-system.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { UpdateService } from "@app/services/update.service";

import { RacedaySetupComponent } from "./raceday-setup.component";

describe("RacedaySetupComponent", () => {
  let component: RacedaySetupComponent;
  let fixture: ComponentFixture<RacedaySetupComponent>;
  let mockFileSystemService: jasmine.SpyObj<FileSystemService>;
  let mockContainer: jasmine.SpyObj<any>;
  let mockDataService: jasmine.SpyObj<DataService>;
  let mockSettingsService: jasmine.SpyObj<SettingsService>;
  let mockDynamicComponentService: jasmine.SpyObj<DynamicComponentService>;
  let mockTranslationService: jasmine.SpyObj<TranslationService>;
  let mockConnectionMonitor: jasmine.SpyObj<ConnectionMonitorService>;
  let mockAnalyticsService: jasmine.SpyObj<AnalyticsService>;
  let mockLoggerService: jasmine.SpyObj<LoggerService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockNavigationService: jasmine.SpyObj<NavigationService>;
  let mockUpdateService: jasmine.SpyObj<UpdateService>;
  let mockHelpLinkService: jasmine.SpyObj<HelpLinkService>;
  let mockActivatedRoute: any;
  let connectionStateSubject: BehaviorSubject<ConnectionState>;

  beforeEach(() => {
    sessionStorage.clear();
    mockRouter = jasmine.createSpyObj("Router", ["navigate", "navigateByUrl"]);
    mockActivatedRoute = {
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy("get").and.returnValue(null),
        },
      },
    };
    mockNavigationService = jasmine.createSpyObj("NavigationService", [
      "getPreviousUrl",
      "getLastHistoryUrl",
      "getDirection",
    ]);
    mockNavigationService.getPreviousUrl.and.returnValue(null);
    mockNavigationService.getLastHistoryUrl.and.returnValue(null);
    mockFileSystemService = jasmine.createSpyObj("FileSystemService", [
      "selectCustomFolder",
      "hasCustomFiles",
      "getCustomFile",
    ]);
    mockContainer = jasmine.createSpyObj("ViewContainerRef", [
      "clear",
      "createComponent",
    ]);
    mockContainer.createComponent.and.returnValue({
      instance: {
        requestServerConfig: { subscribe: () => {} },
        requestAbout: { subscribe: () => {} },
      },
    });
    mockDataService = jasmine.createSpyObj("DataService", [
      "getDrivers",
      "getSeasons",
      "setServerAddress",
      "getServerVersion",
      "getServerIp",
      "getRaceFlag",
      "getSystemState",
    ]);
    mockDataService.getSeasons.and.returnValue(of([]));
    mockDataService.getSystemState.and.returnValue(of({} as any));
    mockSettingsService = jasmine.createSpyObj("SettingsService", [
      "getSettings",
      "saveSettings",
    ]);
    mockDynamicComponentService = jasmine.createSpyObj(
      "DynamicComponentService",
      ["createDynamicComponent"],
    );
    mockTranslationService = jasmine.createSpyObj("TranslationService", [
      "getTranslationsLoaded",
      "translate",
    ]);
    mockAnalyticsService = jasmine.createSpyObj("AnalyticsService", [
      "trackEvent",
      "initTracking",
      "updateOptOutStatus",
      "trackClick",
    ]);
    mockLoggerService = jasmine.createSpyObj("LoggerService", [
      "debug",
      "info",
      "warn",
      "error",
      "log",
    ]);

    mockAuthService = jasmine.createSpyObj("AuthService", [
      "loginAsDirector",
      "changeDirectorPassword",
      "getDirectorPassword",
      "logout",
      "fetchRoleFromServer",
    ]);
    Object.defineProperty(mockAuthService, "currentRole", {
      get: () => Role.ADMIN,
      configurable: true,
    });
    mockAuthService.loginAsDirector.and.returnValue(of(true));
    mockAuthService.fetchRoleFromServer.and.returnValue(of(Role.VIEWER));
    Object.defineProperty(mockAuthService, "currentRole$", {
      get: () => of(Role.ADMIN),
      configurable: true,
    });
    Object.defineProperty(mockAuthService, "roleInitialized$", {
      get: () => of(true),
    });
    mockAuthService.loginAsDirector.and.returnValue(of(true));
    mockAuthService.changeDirectorPassword.and.returnValue(of(true));
    mockAuthService.getDirectorPassword.and.returnValue(of(""));
    mockAuthService.fetchRoleFromServer.and.returnValue(of(Role.ADMIN));

    mockUpdateService = jasmine.createSpyObj("UpdateService", [
      "checkForUpdates",
      "installUpdate",
      "skipUpdate",
      "cancelUpdate",
      "snoozeUpdate",
      "getUpdateProgress",
    ]);
    mockUpdateService.snoozeUpdate.and.returnValue(of("OK"));
    mockUpdateService.getUpdateProgress.and.returnValue(
      of({ progress: 0, status: "" }),
    );
    mockUpdateService.checkForUpdates.and.returnValue(
      of({
        updateAvailable: false,
        latestVersion: "",
        downloadUrl: "",
        releaseNotes: "",
        releaseUrl: "",
        isWindows: false,
      }),
    );

    mockHelpLinkService = jasmine.createSpyObj("HelpLinkService", [
      "openHelp",
      "buildHelpUrl",
    ]);
    mockHelpLinkService.buildHelpUrl.and.callFake(
      (article: string, section?: string) =>
        `https://daufderheide.github.io/racecoordinator2/${article}/${section ? "#" + section : ""}`,
    );

    connectionStateSubject = new BehaviorSubject<ConnectionState>(
      ConnectionState.CONNECTED,
    );
    mockConnectionMonitor = jasmine.createSpyObj("ConnectionMonitorService", [
      "startMonitoring",
      "stopMonitoring",
      "waitForConnection",
      "checkConnection",
    ]);
    Object.defineProperty(mockConnectionMonitor, "connectionState$", {
      get: () => connectionStateSubject.asObservable(),
    });
    Object.defineProperty(mockConnectionMonitor, "currentState", {
      get: () => connectionStateSubject.value,
      configurable: true,
    });

    mockConnectionMonitor.waitForConnection.and.returnValue(Promise.resolve());
    mockConnectionMonitor.checkConnection.and.returnValue(of(true));

    mockDataService.getDrivers.and.returnValue(of([]));
    mockDataService.getServerVersion.and.returnValue(of("0.0.0"));
    mockDataService.getServerIp.and.returnValue(of("192.168.1.100"));
    mockDataService.getRaceFlag.and.returnValue(of(RaceFlag.RED));
    mockSettingsService.getSettings.and.returnValue(new Settings());
    mockTranslationService.getTranslationsLoaded.and.returnValue(of(true));
    mockTranslationService.translate.and.callFake((key: string) => key);
    mockTranslationService.getBrowserLanguage = jasmine
      .createSpy()
      .and.returnValue("en");
    mockTranslationService.getSupportedLanguages = jasmine
      .createSpy()
      .and.returnValue([]);

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: FileSystemService, useValue: mockFileSystemService },
        {
          provide: Compiler,
          useValue: {
            compileModuleAsync: () =>
              Promise.resolve({
                create: () => ({
                  componentFactoryResolver: {
                    resolveComponentFactory: () => {},
                  },
                }),
              }),
          },
        },
        { provide: Injector, useValue: {} },
        { provide: ChangeDetectorRef, useValue: { detectChanges: () => {} } },
        { provide: DataService, useValue: mockDataService },
        { provide: SettingsService, useValue: mockSettingsService },
        {
          provide: DynamicComponentService,
          useValue: mockDynamicComponentService,
        },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: ConnectionMonitorService, useValue: mockConnectionMonitor },
        { provide: AnalyticsService, useValue: mockAnalyticsService },
        { provide: LoggerService, useValue: mockLoggerService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: NavigationService, useValue: mockNavigationService },
        { provide: UpdateService, useValue: mockUpdateService },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
        {
          provide: EloRankingsService,
          useValue: { getLiveRatings: () => of(null) },
        },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ],
      imports: [RacedaySetupComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedaySetupComponent);
    component = fixture.componentInstance;
    component.clientVersion = "TEST-CLIENT-VERSION";
    component.container = mockContainer;
  });

  afterEach(() => {
    fixture.destroy();
    try {
      discardPeriodicTasks();
    } catch (e) {
      // Not in fakeAsync zone
    }
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  describe("Splash Screen Logic", () => {
    it("should initialize with splash screen showing", () => {
      expect(component.showSplash).toBeTrue();
      expect(component.minTimeElapsed).toBeFalse();
      expect(component.connectionVerified).toBeFalse();
    });

    it("should render fallback splash title when APP_TITLE translation is not loaded", () => {
      fixture.detectChanges();
      const titleEl = fixture.nativeElement.querySelector(".splash-title");
      expect(titleEl).toBeTruthy();
      expect(
        titleEl.querySelector(".splash-title-prefix")?.textContent?.trim(),
      ).toBe("Race Coordinator");
      expect(
        titleEl.querySelector(".splash-title-accent")?.textContent?.trim(),
      ).toBe("2");
      const wingEl = fixture.nativeElement.querySelector(".splash-wing-title");
      expect(
        wingEl?.querySelector(".splash-title-prefix")?.textContent?.trim(),
      ).toBe("Race Coordinator");
      expect(
        wingEl?.querySelector(".splash-title-accent")?.textContent?.trim(),
      ).toBe("2");
    });

    it("should render translated APP_TITLE with trailing accent token on splash screen", () => {
      mockTranslationService.translate.and.callFake((key: string) =>
        key === "APP_TITLE" ? "Custom Club 3" : key,
      );
      component.translationsLoaded = true;
      fixture.detectChanges();
      const titleEl = fixture.nativeElement.querySelector(".splash-title");
      expect(
        titleEl.querySelector(".splash-title-prefix")?.textContent?.trim(),
      ).toBe("Custom Club");
      expect(
        titleEl.querySelector(".splash-title-accent")?.textContent?.trim(),
      ).toBe("3");
      const wingEl = fixture.nativeElement.querySelector(".splash-wing-title");
      expect(
        wingEl?.querySelector(".splash-title-prefix")?.textContent?.trim(),
      ).toBe("Custom Club");
      expect(
        wingEl?.querySelector(".splash-title-accent")?.textContent?.trim(),
      ).toBe("3");
    });

    it("should render single-word APP_TITLE without accent span", () => {
      mockTranslationService.translate.and.callFake((key: string) =>
        key === "APP_TITLE" ? "RaceCoordinator" : key,
      );
      component.translationsLoaded = true;
      fixture.detectChanges();
      const titleEl = fixture.nativeElement.querySelector(".splash-title");
      expect(
        titleEl.querySelector(".splash-title-prefix")?.textContent?.trim(),
      ).toBe("RaceCoordinator");
      expect(titleEl.querySelector(".splash-title-accent")).toBeNull();
    });

    it("should bypass splash screen if returning from a non-race screen", fakeAsync(() => {
      mockNavigationService.getPreviousUrl.and.returnValue("/driver-editor");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
    }));

    it("should bypass splash screen if returning from race-editor", fakeAsync(() => {
      mockNavigationService.getPreviousUrl.and.returnValue("/race-editor");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
    }));

    it("should bypass splash screen if returning from raceday-setup", fakeAsync(() => {
      mockNavigationService.getPreviousUrl.and.returnValue("/raceday-setup");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
    }));

    it("should bypass splash screen if skipIntro query param is true", fakeAsync(() => {
      mockActivatedRoute.snapshot.queryParamMap.get.and.callFake(
        (param: string) => (param === "skipIntro" ? "true" : null),
      );
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
    }));

    it("should bypass splash screen if sessionStorage has skipIntro === 'true'", fakeAsync(() => {
      sessionStorage.setItem("skipIntro", "true");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
      expect(sessionStorage.getItem("skipIntro")).toBeNull();
    }));

    it("should NOT bypass splash screen if returning from a race screen without skipIntro", fakeAsync(() => {
      mockNavigationService.getPreviousUrl.and.returnValue("/raceday");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeTrue();
      expect(component.minTimeElapsed).toBeFalse();
      tick(5000);
      expect(component.showSplash).toBeFalse();
    }));

    it("should bypass splash screen if returning from a race screen when skipIntro is in sessionStorage", fakeAsync(() => {
      mockNavigationService.getPreviousUrl.and.returnValue("/raceday");
      sessionStorage.setItem("skipIntro", "true");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
      expect(sessionStorage.getItem("skipIntro")).toBeNull();
    }));

    it("should bypass splash screen when router.url indicates returning from an editor", fakeAsync(() => {
      (mockRouter as any).url = "/driver-editor";
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
    }));

    it("should NOT bypass splash screen when router.url indicates returning from a race screen without skipIntro", fakeAsync(() => {
      (mockRouter as any).url = "/raceday";
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeTrue();
      expect(component.minTimeElapsed).toBeFalse();
      tick(5000);
      expect(component.showSplash).toBeFalse();
    }));

    it("should bypass splash screen when getLastHistoryUrl indicates returning from an editor", fakeAsync(() => {
      (mockRouter as any).url = "/raceday-setup";
      mockNavigationService.getLastHistoryUrl.and.returnValue("/track-editor");
      component.ngOnInit();
      tick(100);
      expect(component.showSplash).toBeFalse();
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.connectionVerified).toBeTrue();
    }));

    it("should fetch and update server IP address on init", fakeAsync(() => {
      component.ngOnInit();
      tick(100);
      expect(component.serverIp).toBe("192.168.1.100");
    }));

    it("should wait for minimum time and connection service before hiding splash", fakeAsync(() => {
      component.ngOnInit();
      tick(100);
      expect(component.connectionVerified).toBeTrue();
      expect(component.minTimeElapsed).toBeFalse();
      tick(5000);
      expect(component.minTimeElapsed).toBeTrue();
      expect(component.showSplash).toBeFalse();
      expect(mockConnectionMonitor.startMonitoring).toHaveBeenCalled();
    }));

    it("should set splashTimeoutElapsed to true after 5 seconds and check connection status", fakeAsync(() => {
      mockConnectionMonitor.waitForConnection.and.returnValue(
        new Promise(() => {}),
      ); // Never resolves
      component.ngOnInit();
      tick(100);
      expect(component.splashTimeoutElapsed).toBeFalse();
      tick(5000);
      expect(component.splashTimeoutElapsed).toBeTrue();
      expect(component.isServerConnected).toBeFalse();
    }));

    it("should set splashTimeoutElapsed to true after 5 seconds and indicate viewer wait if connected but no race is running", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );
      const systemStateSubject = new BehaviorSubject<any>({
        resourceLockState: "IDLE",
      });
      mockDataService.getSystemState.and.returnValue(
        systemStateSubject.asObservable(),
      );

      component.ngOnInit();
      tick(100);
      expect(component.connectionVerified).toBeTrue();
      expect(component.isServerConnected).toBeTrue();
      tick(5000);
      expect(component.splashTimeoutElapsed).toBeTrue();
      expect(component.showSplash).toBeTrue();
    }));

    it("should render server-down warning message when splash screen times out and server is disconnected", fakeAsync(() => {
      mockConnectionMonitor.waitForConnection.and.returnValue(
        new Promise(() => {}),
      ); // Never resolves
      Object.defineProperty(mockConnectionMonitor, "currentState", {
        get: () => ConnectionState.DISCONNECTED,
        configurable: true,
      });
      fixture.detectChanges();
      tick(5000);
      fixture.detectChanges();

      const msgEl = fixture.nativeElement.querySelector(
        ".splash-status-message.server-down",
      );
      expect(msgEl).toBeTruthy();
      expect(msgEl.textContent.trim()).toBe("RDS_SPLASH_WAIT_SERVER");
    }));

    it("should render viewer-wait warning message when splash screen times out and role is viewer with no race running", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );
      const systemStateSubject = new BehaviorSubject<any>({
        resourceLockState: "IDLE",
      });
      mockDataService.getSystemState.and.returnValue(
        systemStateSubject.asObservable(),
      );

      fixture.detectChanges();
      tick(5000);
      fixture.detectChanges();

      const msgEl = fixture.nativeElement.querySelector(
        ".splash-status-message.viewer-wait",
      );
      expect(msgEl).toBeTruthy();
      expect(msgEl.textContent.trim()).toBe("RDS_SPLASH_WAIT_RACE");
    }));
  });

  describe("Connection Monitoring", () => {
    it("should react to connection loss from service", fakeAsync(() => {
      component.ngOnInit();
      tick(6000);
      expect(component.isConnectionLost).toBeFalse();
      connectionStateSubject.next(ConnectionState.DISCONNECTED);
      tick();
      expect(component.isConnectionLost).toBeTrue();
    }));

    it("should react to connection restoration from service", fakeAsync(() => {
      component.ngOnInit();
      tick(6000);
      connectionStateSubject.next(ConnectionState.DISCONNECTED);
      tick();
      expect(component.isConnectionLost).toBeTrue();
      connectionStateSubject.next(ConnectionState.CONNECTED);
      tick();
      expect(component.isConnectionLost).toBeFalse();
    }));

    it("should reset to splash if connection lost for too long", fakeAsync(() => {
      component.ngOnInit();
      tick(6000);
      mockConnectionMonitor.waitForConnection.and.returnValue(
        new Promise(() => {}),
      );
      connectionStateSubject.next(ConnectionState.DISCONNECTED);
      tick();
      tick(6000);
      expect(component.showSplash).toBeTrue();
      expect(component.connectionVerified).toBeFalse();
      expect(mockConnectionMonitor.waitForConnection).toHaveBeenCalledTimes(2);
    }));
  });

  describe("Server Configuration UI", () => {
    it("should manually check connection on save config", fakeAsync(() => {
      component.saveServerConfig();
      expect(mockConnectionMonitor.checkConnection).toHaveBeenCalled();
      expect(mockConnectionMonitor.waitForConnection).toHaveBeenCalled();
    }));

    it("should attempt to login as director if password is provided", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );
      component.directorPassword = "my-secret-password";
      component.saveServerConfig();
      flushMicrotasks();
      expect(mockAuthService.loginAsDirector).toHaveBeenCalledWith(
        "my-secret-password",
      );
    }));

    it("should not attempt to login as director if password is empty", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );
      component.directorPassword = "";
      component.saveServerConfig();
      flushMicrotasks();
      expect(mockAuthService.loginAsDirector).not.toHaveBeenCalled();
    }));

    it("should populate directorPassword with getDirectorPassword if currentRole is ADMIN on openServerConfig", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.ADMIN,
      );
      mockAuthService.getDirectorPassword.and.returnValue(of("admin-secret"));

      component.openServerConfig();
      tick();

      expect(mockAuthService.getDirectorPassword).toHaveBeenCalled();
      expect(component.directorPassword).toBe("admin-secret");
      expect(component.showPassword).toBeFalse();
    }));

    it("should keep directorPassword empty on openServerConfig if role is not ADMIN", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );

      component.openServerConfig();
      tick();

      expect(mockAuthService.getDirectorPassword).not.toHaveBeenCalled();
      expect(component.directorPassword).toBe("");
    }));

    it("should call changeDirectorPassword on saveServerConfig if role is ADMIN", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.ADMIN,
      );
      component.directorPassword = "new-admin-password";
      component.saveServerConfig();
      flushMicrotasks();

      expect(mockAuthService.changeDirectorPassword).toHaveBeenCalledWith(
        "new-admin-password",
      );
    }));
  });

  describe("Dynamic Component Interaction", () => {
    it("should listen to requestServerConfig from default component", fakeAsync(() => {
      mockContainer.createComponent.and.returnValue({
        instance: {
          requestServerConfig: {
            subscribe: (callback: any) => {
              callback();
              return { unsubscribe: () => {} };
            },
          },
          requestAbout: { subscribe: () => {} },
        },
      });
      mockFileSystemService.hasCustomFiles.and.returnValue(
        Promise.resolve(false),
      );
      component.ngOnInit();
      tick(6000);
      expect(component.showServerConfig).toBeTrue();
    }));

    it("should listen to requestAbout from default component", fakeAsync(() => {
      mockContainer.createComponent.and.returnValue({
        instance: {
          requestServerConfig: { subscribe: () => {} },
          requestAbout: {
            subscribe: (callback: any) => {
              callback();
              return { unsubscribe: () => {} };
            },
          },
        },
      });
      mockFileSystemService.hasCustomFiles.and.returnValue(
        Promise.resolve(false),
      );
      component.ngOnInit();
      tick(6000);
      expect(component.showAboutDialog).toBeTrue();
    }));
  });

  it("should load default component if no custom files", fakeAsync(() => {
    mockFileSystemService.hasCustomFiles.and.returnValue(
      Promise.resolve(false),
    );
    mockContainer.createComponent.and.returnValue({
      instance: {
        requestServerConfig: { subscribe: () => {} },
        requestAbout: { subscribe: () => {} },
      },
    });
    component.ngOnInit();
    tick(6000);
    expect(mockContainer.createComponent).toHaveBeenCalled();
  }));

  describe("Custom UI Folder Logic", () => {
    it("should try to load from 'raceday-setup' subfolder first", fakeAsync(() => {
      mockFileSystemService.hasCustomFiles.and.callFake(
        (file?: string, subfolder?: string) => {
          if (subfolder === "raceday-setup") return Promise.resolve(true);
          return Promise.resolve(false);
        },
      );
      mockFileSystemService.getCustomFile.and.returnValue(
        Promise.resolve("<html></html>"),
      );

      component.ngOnInit();
      tick(6000);

      expect(mockFileSystemService.hasCustomFiles).toHaveBeenCalledWith(
        "raceday-setup.component.html",
        "raceday-setup",
      );
      expect(mockFileSystemService.getCustomFile).toHaveBeenCalledWith(
        "raceday-setup.component.html",
        "raceday-setup",
      );
    }));

    it("should fall back to root custom folder if subfolder missing", fakeAsync(() => {
      mockFileSystemService.hasCustomFiles.and.callFake(
        (file?: string, subfolder?: string) => {
          if (subfolder === "raceday-setup") return Promise.resolve(false);
          if (!subfolder) return Promise.resolve(true);
          return Promise.resolve(false);
        },
      );
      mockFileSystemService.getCustomFile.and.returnValue(
        Promise.resolve("<html></html>"),
      );

      component.ngOnInit();
      tick(6000);

      expect(mockFileSystemService.hasCustomFiles).toHaveBeenCalledWith(
        "raceday-setup.component.html",
        "raceday-setup",
      );
      expect(mockFileSystemService.hasCustomFiles).toHaveBeenCalledWith(
        "raceday-setup.component.html",
      );
      expect(mockFileSystemService.getCustomFile).toHaveBeenCalledWith(
        "raceday-setup.component.html",
        undefined,
      );
    }));

    it("should fall back to default component if both custom locations missing", fakeAsync(() => {
      mockFileSystemService.hasCustomFiles.and.returnValue(
        Promise.resolve(false),
      );

      component.ngOnInit();
      tick(6000);

      expect(mockFileSystemService.hasCustomFiles).toHaveBeenCalledWith(
        "raceday-setup.component.html",
        "raceday-setup",
      );
      expect(mockFileSystemService.hasCustomFiles).toHaveBeenCalledWith(
        "raceday-setup.component.html",
      );
      // Verify loadDefaultComponent by checking that we don't call getCustomFile
      expect(mockFileSystemService.getCustomFile).not.toHaveBeenCalled();
    }));

    it("should fetch default stylesheet if custom CSS is not found", fakeAsync(() => {
      mockFileSystemService.hasCustomFiles.and.callFake(
        (file?: string, subfolder?: string) => {
          if (subfolder === "raceday-setup") return Promise.resolve(true);
          return Promise.resolve(false);
        },
      );
      mockFileSystemService.getCustomFile.and.callFake(
        (filename: string, _subfolder?: string) => {
          if (filename === "raceday-setup.component.html") {
            return Promise.resolve("<html></html>");
          }
          if (filename === "raceday-setup.component.css") {
            return Promise.reject(new Error("File not found"));
          }
          return Promise.resolve("");
        },
      );

      const mockFetchResponse = {
        ok: true,
        text: () => Promise.resolve(".default-style {}"),
      };
      spyOn(window, "fetch").and.returnValue(
        Promise.resolve(mockFetchResponse as any),
      );
      mockDynamicComponentService.createDynamicComponent.and.returnValue(
        Promise.resolve(class {}),
      );

      component.ngOnInit();
      tick(6000);

      expect(window.fetch).toHaveBeenCalledWith(
        "/assets/default-styles/raceday-setup/default-raceday-setup.component.css",
      );
      expect(
        mockDynamicComponentService.createDynamicComponent,
      ).toHaveBeenCalledWith(
        jasmine.any(Function),
        "<html></html>",
        ".default-style {}",
        jasmine.any(String),
      );
    }));
  });

  describe("Viewer Auto-Transition", () => {
    let systemStateSubject: BehaviorSubject<any>;

    beforeEach(() => {
      systemStateSubject = new BehaviorSubject<any>(null);
      mockDataService.getSystemState.and.returnValue(
        systemStateSubject.asObservable(),
      );
    });

    it("should stay on splash screen when connected as viewer and resourceLockState is not RACE_RUNNING", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );

      component.ngOnInit();
      tick(6000); // Let splash screen timer run

      // Initially null system state
      expect(component.showSplash).toBeTrue();
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      // Transition to IDLE state
      systemStateSubject.next({ resourceLockState: "IDLE" });
      tick();
      expect(component.showSplash).toBeTrue();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    }));

    it("should automatically navigate to /raceday as viewer when resourceLockState becomes RACE_RUNNING", fakeAsync(() => {
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );

      component.ngOnInit();
      tick(6000); // Let splash screen timer run

      systemStateSubject.next({ resourceLockState: "RACE_RUNNING" });
      tick();

      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
    }));

    it("should navigate viewer to sticky viewerPreferredRoute when RACE_RUNNING starts", fakeAsync(() => {
      const settings = new Settings();
      settings.viewerPreferredRoute = "/driver-station/2";
      mockSettingsService.getSettings.and.returnValue(settings);
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );

      component.ngOnInit();
      tick(6000);
      expect(component.viewerSavedRouteLabel).toEqual({
        key: "RDS_VIEWER_SAVED_DRIVER_STATION",
        params: { lane: "2" },
      });

      systemStateSubject.next({
        resourceLockState: "RACE_RUNNING",
        activeRaceId: "race-1",
      });
      tick();

      expect(mockRouter.navigateByUrl).toHaveBeenCalledWith(
        "/driver-station/2",
      );
    }));

    it("should clear sticky viewerPreferredRoute when clearViewerPreferredRoute is called", fakeAsync(() => {
      const settings = new Settings();
      settings.viewerPreferredRoute = "/driver-station/3";
      mockSettingsService.getSettings.and.returnValue(settings);
      spyOnProperty(mockAuthService, "currentRole", "get").and.returnValue(
        Role.VIEWER,
      );

      component.ngOnInit();
      tick(6000);
      expect(component.viewerSavedRouteLabel).not.toBeNull();

      component.clearViewerPreferredRoute();
      expect(component.viewerSavedRouteLabel).toBeNull();

      systemStateSubject.next({ resourceLockState: "RACE_RUNNING" });
      tick();
      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday"]);
    }));
  });

  describe("Update Banner", () => {
    it("should format updateVersionHtml correctly when update is available", () => {
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };

      const html: any = component.updateVersionHtml;
      const htmlStr = html.changingThisBreaksApplicationSecurity || html;
      expect(htmlStr).toContain('href="http://example.com/release"');
      expect(htmlStr).toContain("v1.2.3");
      expect(htmlStr).toContain('target="_blank"');
    });

    it("should return empty string for updateVersionHtml when update is not available", () => {
      component.updateResult = null;
      expect(component.updateVersionHtml).toBe("");
    });

    it("should compute canAutoInstall correctly", () => {
      component.updateResult = null;
      expect(component.canAutoInstall).toBeFalse();

      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: false,
        isLinux: true,
      };
      expect(component.canAutoInstall).toBeTrue();

      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
        isLinux: false,
      };
      expect(component.canAutoInstall).toBeTrue();

      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: false,
        isLinux: false,
      };
      expect(component.canAutoInstall).toBeFalse();
    });

    it("should call updateService.installUpdate when installUpdate is called", () => {
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: false,
        isLinux: true,
      };

      mockUpdateService.installUpdate.and.returnValue(of(true));
      component.installUpdate();

      expect(mockUpdateService.installUpdate).toHaveBeenCalledWith(
        "http://example.com/dl",
      );
      expect(component.isUpdating).toBeTrue();
    });

    it("should show downgrade confirmation modal when installUpdate is called with a downgrade", () => {
      component.serverVersion = "1.1.0-alpha.20261001";
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "1.0.1-beta.1",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };

      mockUpdateService.installUpdate.and.returnValue(of(true));
      component.installUpdate();

      expect(component.showDowngradeModal).toBeTrue();
      expect(mockUpdateService.installUpdate).not.toHaveBeenCalled();

      // Confirming the modal proceeds with install
      component.confirmDowngradeUpdate();
      expect(component.showDowngradeModal).toBeFalse();
      expect(mockUpdateService.installUpdate).toHaveBeenCalledWith(
        "http://example.com/dl",
      );
    });

    it("should not show downgrade confirmation modal when updating to a higher version", () => {
      component.serverVersion = "1.1.0-alpha.20261001";
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "1.2.0-beta.1",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };

      mockUpdateService.installUpdate.and.returnValue(of(true));
      component.installUpdate();

      expect(component.showDowngradeModal).toBeFalse();
      expect(mockUpdateService.installUpdate).toHaveBeenCalledWith(
        "http://example.com/dl",
      );
    });

    it("should not show downgrade confirmation modal when updating from daily alpha to manual alpha", () => {
      component.serverVersion = "1.1.0-alpha.20261029";
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.1.0-alpha.60ab8fa",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };

      mockUpdateService.installUpdate.and.returnValue(of(true));
      component.installUpdate();

      expect(component.showDowngradeModal).toBeFalse();
      expect(mockUpdateService.installUpdate).toHaveBeenCalledWith(
        "http://example.com/dl",
      );
    });

    it("should intercept onDownloadUpdate when version is a downgrade", () => {
      component.serverVersion = "1.1.0-alpha.20261001";
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "1.0.1-beta.1",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: false,
      };

      const event = new MouseEvent("click");
      spyOn(event, "preventDefault");
      component.onDownloadUpdate(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(component.showDowngradeModal).toBeTrue();

      component.cancelDowngradeUpdate();
      expect(component.showDowngradeModal).toBeFalse();
    });

    it("should transition to RDS_UPDATE_STATUS_CONFIRM_PROMPT and trigger reload when update completes", fakeAsync(() => {
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };

      const reloadSpy = jasmine.createSpy("reloadApp");
      component.reloadApp = reloadSpy;

      mockUpdateService.installUpdate.and.returnValue(of(true));
      mockUpdateService.getUpdateProgress.and.returnValue(
        of({ progress: 100, status: "RDS_UPDATE_STATUS_LAUNCHING" }),
      );
      mockDataService.getServerVersion.and.returnValue(of("v1.2.3"));

      component.installUpdate();
      tick(100);

      expect(component.updateProgress?.status).toBe(
        "RDS_UPDATE_STATUS_CONFIRM_PROMPT",
      );
      expect(component.updateProgress?.progress).toBe(100);

      tick(3000);

      expect(mockDataService.getServerVersion).toHaveBeenCalled();
      expect(component.updateProgress?.status).toBe(
        "RDS_UPDATE_STATUS_RESTARTING",
      );
      expect(reloadSpy).toHaveBeenCalled();
    }));

    it("should not reload if server returns pre-update version and has not gone offline", fakeAsync(() => {
      const reloadSpy = jasmine.createSpy("reloadApp");
      component.reloadApp = reloadSpy;
      component.targetUpdateVersion = "v1.2.3";
      component.preUpdateServerVersion = "v1.0.0";

      // Server is still running the old version v1.0.0
      mockDataService.getServerVersion.and.returnValue(of("v1.0.0"));

      component.waitForServerRestartAndReload(1000, 1000);

      tick(1000);
      expect(reloadSpy).not.toHaveBeenCalled();

      tick(2000);
      expect(reloadSpy).not.toHaveBeenCalled();

      if (component.restartPollSubscription) {
        component.restartPollSubscription.unsubscribe();
      }
    }));

    it("should reload when server returns after being offline", fakeAsync(() => {
      const reloadSpy = jasmine.createSpy("reloadApp");
      component.reloadApp = reloadSpy;
      component.isUpdating = true;
      component.targetUpdateVersion = "v1.2.3";
      component.preUpdateServerVersion = "v1.0.0";

      let callCount = 0;
      mockDataService.getServerVersion.and.callFake(() => {
        callCount++;
        if (callCount === 1) {
          return throwError(() => new Error("Server offline"));
        }
        return of("v1.2.3");
      });

      component.waitForServerRestartAndReload(1000, 1000);

      tick(1000); // call 1: offline
      expect(component.updateProgress?.status).toBe(
        "RDS_UPDATE_STATUS_INSTALLING",
      );
      expect(reloadSpy).not.toHaveBeenCalled();

      tick(1000); // call 2: comes back online with new version
      expect(reloadSpy).toHaveBeenCalled();
    }));

    it("should suppress connection loss overlay and splash reset when isUpdating is true", () => {
      component.isUpdating = true;
      component.updateProgress = {
        progress: 100,
        status: "RDS_UPDATE_STATUS_CONFIRM_PROMPT",
      };

      component.handleConnectionLoss();

      expect(component.isConnectionLost).toBeFalse();
      expect(component.updateProgress.status).toBe(
        "RDS_UPDATE_STATUS_INSTALLING",
      );
    });

    it("should recover pending update session from sessionStorage", () => {
      const spyRestart = spyOn(component, "startRestartWatcher");
      spyOn(window.sessionStorage, "getItem").and.returnValue(
        JSON.stringify({
          targetVersion: "v2.0.0",
          initialVersion: "v1.0.0",
          timestamp: Date.now(),
        }),
      );

      component.checkPendingUpdateSession();

      expect(component.isUpdating).toBeTrue();
      expect(component.targetUpdateVersion).toBe("v2.0.0");
      expect(component.updateProgress?.status).toBe(
        "RDS_UPDATE_STATUS_INSTALLING",
      );
      expect(spyRestart).toHaveBeenCalled();
    });

    it("should return correct subtext and indeterminate progress flag", () => {
      component.isUpdating = true;

      component.updateProgress = {
        progress: 100,
        status: "RDS_UPDATE_STATUS_CONFIRM_PROMPT",
      };
      expect(component.updateSubtext).toBe("RDS_UPDATE_CONFIRM_PROMPT_INFO");
      expect(component.isIndeterminateProgress).toBeTrue();
      expect(component.showCancelInUpdate).toBeTrue();

      component.updateProgress = {
        progress: 100,
        status: "RDS_UPDATE_STATUS_INSTALLING",
      };
      expect(component.updateSubtext).toBe("RDS_UPDATE_INSTALLING_INFO");
      expect(component.isIndeterminateProgress).toBeTrue();
      expect(component.showCancelInUpdate).toBeFalse();

      component.updateProgress = {
        progress: 50,
        status: "RDS_UPDATE_STATUS_DOWNLOADING",
      };
      expect(component.updateSubtext).toBeNull();
      expect(component.isIndeterminateProgress).toBeFalse();
      expect(component.showCancelInUpdate).toBeTrue();
    });

    it("should handle timeout when server never shuts down during update", fakeAsync(() => {
      component.isUpdating = true;
      component.targetUpdateVersion = "v1.2.3";
      component.preUpdateServerVersion = "v1.0.0";
      mockDataService.getServerVersion.and.returnValue(of("v1.0.0"));

      component.waitForServerRestartAndReload(1000, 1000);

      // Advance past the 90-second timeout
      tick(95000);

      expect(component.updateTimedOut).toBeTrue();
      expect(component.updateTitleTextKey).toBe("RDS_UPDATE_STATUS_TIMEOUT");
    }));

    it("should call updateService.cancelUpdate and clean up state when cancelUpdate is called", () => {
      component.isUpdating = true;
      component.updateProgress = {
        progress: 50,
        status: "RDS_UPDATE_STATUS_DOWNLOADING",
      };
      mockUpdateService.cancelUpdate.and.returnValue(of(true));

      component.cancelUpdate();

      expect(mockUpdateService.cancelUpdate).toHaveBeenCalled();
      expect(component.isUpdating).toBeFalse();
      expect(component.updateProgress).toBeNull();
    });

    it("should clean up update state and force check for updates when retryUpdate is called", () => {
      const cleanupSpy = spyOn(
        component,
        "cleanupUpdateState",
      ).and.callThrough();
      const checkSpy = spyOn(component, "checkForUpdates");

      component.retryUpdate();

      expect(cleanupSpy).toHaveBeenCalled();
      expect(checkSpy).toHaveBeenCalledWith(true);
    });

    it("should retry polling if server returns error during restart", fakeAsync(() => {
      const reloadSpy = jasmine.createSpy("reloadApp");
      component.reloadApp = reloadSpy;

      let callCount = 0;
      mockDataService.getServerVersion.and.callFake(() => {
        callCount++;
        if (callCount === 1) {
          return throwError(() => new Error("Server offline"));
        }
        return of("v1.2.3");
      });

      component.waitForServerRestartAndReload(1000, 1000);

      tick(1000);
      expect(reloadSpy).not.toHaveBeenCalled();

      tick(1000);
      expect(reloadSpy).toHaveBeenCalled();
    }));

    it("should call updateService.skipUpdate and clear result when skipVersion is called", () => {
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };

      mockUpdateService.skipUpdate.and.returnValue(of(true));
      component.skipVersion();

      expect(mockUpdateService.skipUpdate).toHaveBeenCalledWith("v1.2.3");
      expect(component.updateResult).toBeNull();
    });

    it("should reset updateBannerDismissed and call checkForUpdates with force when manual update check is triggered", () => {
      component.updateBannerDismissed = true;
      const mockResult = {
        updateAvailable: true,
        latestVersion: "v1.2.4",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };
      mockUpdateService.checkForUpdates.and.returnValue(of(mockResult));

      component.checkForUpdates(true);

      expect(mockUpdateService.checkForUpdates).toHaveBeenCalledWith(true);
      expect(component.updateBannerDismissed).toBeFalse();
      expect(component.updateResult).toEqual(mockResult);
      expect(component.isUpdateBannerVisible).toBeTrue();
    });

    it("should update isUpdateBannerVisible when banner is dismissed", () => {
      component.updateResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };
      component.updateBannerDismissed = false;
      expect(component.isUpdateBannerVisible).toBeTrue();

      component.dismissUpdateBanner();
      expect(component.updateBannerDismissed).toBeTrue();
      expect(component.isUpdateBannerVisible).toBeFalse();
      expect(mockUpdateService.snoozeUpdate).toHaveBeenCalledWith("v1.2.3", 7);
    });

    it("should keep the update banner centred on both the splash and setup pages", fakeAsync(() => {
      mockUpdateService.checkForUpdates.and.returnValue(
        of({
          updateAvailable: true,
          latestVersion: "v1.2.3",
          releaseNotes: "",
          downloadUrl: "http://example.com/dl",
          releaseUrl: "http://example.com/release",
          isWindows: true,
        }),
      );
      fixture.detectChanges();
      tick();
      component.checkForUpdates(true);

      component.showSplash = true;
      fixture.detectChanges();
      let banner = fixture.nativeElement.querySelector(".update-banner");
      banner.style.transition = "none";
      expect(banner.classList).not.toContain("below-menu");
      expect(window.getComputedStyle(banner).top).toBe("10px");
      expect(window.getComputedStyle(banner).transform).not.toBe("none");

      component.showSplash = false;
      fixture.detectChanges();
      banner = fixture.nativeElement.querySelector(".update-banner");
      banner.style.transition = "none";
      expect(banner.classList).toContain("below-menu");
      expect(window.getComputedStyle(banner).top).toBe("52px");
      expect(window.getComputedStyle(banner).transform).not.toBe("none");

      const containerRect = fixture.nativeElement
        .querySelector(".shell-container")
        .getBoundingClientRect();
      const bannerRect = banner.getBoundingClientRect();
      const containerCenter = containerRect.left + containerRect.width / 2;
      const bannerCenter = bannerRect.left + bannerRect.width / 2;
      expect(Math.abs(bannerCenter - containerCenter)).toBeLessThanOrEqual(1);
    }));

    it("should render update banner as a single line with nowrap", fakeAsync(() => {
      const mockResult = {
        updateAvailable: true,
        latestVersion: "v1.2.3",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };
      mockUpdateService.checkForUpdates.and.returnValue(of(mockResult));
      fixture.detectChanges();
      tick();

      component.checkForUpdates(true);
      fixture.detectChanges();

      const banner = fixture.nativeElement.querySelector(".update-banner");
      expect(banner).toBeTruthy();
      expect(window.getComputedStyle(banner).whiteSpace).toBe("nowrap");

      const title = fixture.nativeElement.querySelector(".update-title");
      expect(title).toBeTruthy();
      expect(window.getComputedStyle(title).whiteSpace).toBe("nowrap");

      const primaryBtn = fixture.nativeElement.querySelector(
        ".update-btn-primary",
      );
      expect(primaryBtn).toBeTruthy();
      expect(window.getComputedStyle(primaryBtn).whiteSpace).toBe("nowrap");

      const secondaryBtns = fixture.nativeElement.querySelectorAll(
        ".update-btn-secondary",
      );
      expect(secondaryBtns.length).toBeGreaterThan(0);
      expect(window.getComputedStyle(secondaryBtns[0]).whiteSpace).toBe(
        "nowrap",
      );
    }));

    it("should cancel update when cancelUpdate is called", () => {
      mockUpdateService.cancelUpdate.and.returnValue(of(true));
      component.isUpdating = true;
      component.updateProgress = { progress: 50, status: "DOWNLOADING" };

      component.cancelUpdate();

      expect(mockUpdateService.cancelUpdate).toHaveBeenCalled();
      expect(component.isUpdating).toBeFalse();
      expect(component.updateProgress).toBeNull();
    });

    it("should show up-to-date acknowledgement modal when manual update check finds no updates", () => {
      const mockResult = {
        updateAvailable: false,
        latestVersion: "",
        releaseNotes: "",
        downloadUrl: "",
        releaseUrl: "",
        isWindows: true,
      };
      mockUpdateService.checkForUpdates.and.returnValue(of(mockResult));

      component.checkForUpdates(true);

      expect(mockUpdateService.checkForUpdates).toHaveBeenCalledWith(true);
      expect(component.showUpToDateModal).toBeTrue();
      expect(component.isUpdateBannerVisible).toBeFalse();

      component.acknowledgeUpToDate();
      expect(component.showUpToDateModal).toBeFalse();
    });

    it("should not show up-to-date acknowledgement modal during automatic update check", () => {
      const mockResult = {
        updateAvailable: false,
        latestVersion: "",
        releaseNotes: "",
        downloadUrl: "",
        releaseUrl: "",
        isWindows: true,
      };
      mockUpdateService.checkForUpdates.and.returnValue(of(mockResult));

      component.checkForUpdates(false);

      expect(mockUpdateService.checkForUpdates).toHaveBeenCalledWith(false);
      expect(component.showUpToDateModal).toBeFalse();
    });

    it("should not show up-to-date acknowledgement modal when manual check finds an update available", () => {
      const mockResult = {
        updateAvailable: true,
        latestVersion: "v2.0.0",
        releaseNotes: "",
        downloadUrl: "http://example.com/dl",
        releaseUrl: "http://example.com/release",
        isWindows: true,
      };
      mockUpdateService.checkForUpdates.and.returnValue(of(mockResult));

      component.checkForUpdates(true);

      expect(mockUpdateService.checkForUpdates).toHaveBeenCalledWith(true);
      expect(component.showUpToDateModal).toBeFalse();
      expect(component.isUpdateBannerVisible).toBeTrue();
    });

    it("should not show up-to-date acknowledgement modal and should display error banner when update check fails with an error", () => {
      mockUpdateService.checkForUpdates.and.returnValue(
        throwError(() => ({ status: 500, message: "Network error" })),
      );
      fixture.detectChanges();

      component.checkForUpdates(true);
      fixture.detectChanges();

      expect(mockUpdateService.checkForUpdates).toHaveBeenCalledWith(true);
      expect(component.showUpToDateModal).toBeFalse();
      expect(component.isUpdateErrorVisible).toBeTrue();

      const errorBanner = fixture.nativeElement.querySelector(
        ".update-banner.is-error",
      );
      expect(errorBanner).toBeTruthy();

      const closeBtn = errorBanner.querySelector(".update-btn-secondary");
      closeBtn.click();
      fixture.detectChanges();
      expect(component.isUpdateErrorVisible).toBeFalse();
    });

    it("should display error banner with clickable reason link to specific Help Center section when manual update check returns checkFailed", () => {
      mockUpdateService.checkForUpdates.and.returnValue(
        of({
          updateAvailable: false,
          latestVersion: "",
          releaseNotes: "",
          downloadUrl: "",
          releaseUrl: "",
          isWindows: true,
          checkFailed: true,
          errorMessage: "Could not resolve host: api.github.com",
          errorCode: "DNS_RESOLUTION_FAILED",
        }),
      );
      fixture.detectChanges();

      component.checkForUpdates(true);
      fixture.detectChanges();

      expect(component.showUpToDateModal).toBeFalse();
      expect(component.isUpdateErrorVisible).toBeTrue();
      expect(component.updateErrorDetails).toBe(
        "Could not resolve host: api.github.com",
      );
      expect(
        fixture.nativeElement.querySelector(".update-banner.is-error"),
      ).toBeTruthy();
      const link: HTMLAnchorElement = fixture.nativeElement.querySelector(
        ".update-banner.is-error .update-error-link",
      );
      expect(link).toBeTruthy();
      expect(link.textContent?.trim()).toBe(
        "Could not resolve host: api.github.com",
      );
      expect(link.getAttribute("href")).toBe(
        "https://daufderheide.github.io/racecoordinator2/troubleshooting/#update-dns-resolution",
      );

      link.click();
      expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith(
        "troubleshooting",
        "update-dns-resolution",
      );
    });
  });

  describe("Server Configuration, Connection and Quote Lifecycle", () => {
    it("should toggle server configuration modal and load director password for admin", () => {
      Object.defineProperty(mockAuthService, "currentRole", {
        get: () => Role.ADMIN,
        configurable: true,
      });
      mockAuthService.getDirectorPassword.and.returnValue(of("secret123"));

      component.toggleServerConfig();
      expect(component.showServerConfig).toBeTrue();
      expect(mockAuthService.getDirectorPassword).toHaveBeenCalled();
      expect(component.directorPassword).toBe("secret123");

      component.toggleServerConfig();
      expect(component.showServerConfig).toBeFalse();
    });

    it("should save server configuration and update director password for admin", fakeAsync(() => {
      Object.defineProperty(mockAuthService, "currentRole", {
        get: () => Role.ADMIN,
        configurable: true,
      });
      mockAuthService.changeDirectorPassword.and.returnValue(of(true));
      mockSettingsService.getSettings.and.returnValue({} as any);

      component.tempServerIp = "192.168.1.100";
      component.tempServerPort = 9000;
      component.directorPassword = "newPassword";

      component.saveServerConfig();

      expect(mockSettingsService.saveSettings).toHaveBeenCalled();
      expect(mockDataService.setServerAddress).toHaveBeenCalledWith(
        "192.168.1.100",
        9000,
      );
      expect(mockAuthService.changeDirectorPassword).toHaveBeenCalledWith(
        "newPassword",
      );
      expect(component.showServerConfig).toBeFalse();
    }));

    it("should handle connection loss and restored states", () => {
      component.isConnectionLost = false;

      component.handleConnectionLoss();
      expect(component.isConnectionLost).toBeTrue();

      component.handleConnectionRestored();
      expect(component.isConnectionLost).toBeFalse();
      expect(mockDataService.getServerVersion).toHaveBeenCalled();
      expect(mockDataService.getServerIp).toHaveBeenCalled();
    });

    it("should update clientVersion when server version is refreshed", () => {
      mockDataService.getServerVersion.and.returnValue(of("2.5.0"));
      (component as any).refreshServerInfo();
      expect(component.serverVersion).toBe("2.5.0");
    });

    it("should rotate quotes on quote click", fakeAsync(() => {
      component.showSplash = true;
      component.onQuoteClick();
      tick(500);

      expect(component.quoteVisible).toBeTrue();
      expect(component.currentQuoteKey).toMatch(/^RDS_QUOTE_/);
      component.stopQuoteRotation();
    }));

    it("should select custom folder on configureCustomView", async () => {
      mockFileSystemService.selectCustomFolder.and.returnValue(
        Promise.resolve(false),
      );
      await component.configureCustomView();
      expect(mockFileSystemService.selectCustomFolder).toHaveBeenCalled();
    });

    it("should keep scale at 1 on resize", () => {
      spyOnProperty(window, "innerWidth", "get").and.returnValue(800);
      spyOnProperty(window, "innerHeight", "get").and.returnValue(600);

      component.onResize();
      expect(component.scale).toBe(1);
    });
  });
});
