import { HttpClientTestingModule } from "@angular/common/http/testing";
import { CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { NoopAnimationsModule } from "@angular/platform-browser/animations";
import { ChildrenOutletContexts, NavigationEnd, Router } from "@angular/router";
import { of, Subject } from "rxjs";
import { RaceFlag } from "@app/proto/antigravity";

import { AnalyticsService } from "./analytics.service";
import { AppComponent } from "./app.component";
import { DataService } from "./data.service";
import { CustomUiService } from "./services/custom-ui.service";
import { NavigationService } from "./services/navigation.service";
import { SettingsService } from "./services/settings.service";

describe("AppComponent", () => {
  let fixture: ComponentFixture<AppComponent>;
  let component: AppComponent;
  let mockRouter: any;
  let mockDataService: any;
  let mockAnalyticsService: any;
  let mockNavigationService: any;
  let mockSettingsService: any;
  let routerEvents: Subject<any>;
  let systemStateSubject: Subject<any>;

  beforeEach(async () => {
    routerEvents = new Subject<any>();
    systemStateSubject = new Subject<any>();
    mockRouter = {
      navigate: jasmine.createSpy("navigate"),
      events: routerEvents.asObservable(),
      url: "/test-page",
    };

    mockDataService = jasmine.createSpyObj("DataService", [
      "getServerVersion",
      "connectToRaceDataSocket",
      "getRaceUpdate",
      "getRaceFlag",
      "updateRaceSubscription",
      "connectToInterfaceDataSocket",
      "disconnectFromInterfaceDataSocket",
      "getHeats",
      "getSystemState",
      "getServerLogLevel",
      "setServerLogLevel",
      "disconnectAllSockets",
      "getDefaultDemoConfig",
    ]);
    mockDataService.disconnectAllSockets.and.stub();
    mockDataService.getServerVersion.and.returnValue(of("TEST-SERVER-VERSION"));
    mockDataService.connectToRaceDataSocket.and.stub();
    mockDataService.getRaceUpdate.and.returnValue(new Subject().asObservable());
    mockDataService.getRaceFlag.and.returnValue(of(RaceFlag.RED));
    mockDataService.updateRaceSubscription.and.stub();
    mockDataService.connectToInterfaceDataSocket.and.stub();
    mockDataService.disconnectFromInterfaceDataSocket.and.stub();
    mockDataService.getHeats.and.returnValue(new Subject().asObservable());
    mockDataService.getSystemState.and.returnValue(
      systemStateSubject.asObservable(),
    );
    mockDataService.getServerLogLevel.and.returnValue(of("INFO"));
    mockDataService.setServerLogLevel.and.returnValue(of({}));
    mockDataService.getDefaultDemoConfig.and.returnValue({});

    mockAnalyticsService = jasmine.createSpyObj("AnalyticsService", [
      "trackEvent",
      "initTracking",
      "updateOptOutStatus",
      "trackClick",
    ]);

    const mockContexts = jasmine.createSpyObj("ChildrenOutletContexts", [
      "getContext",
      "onChildOutletCreated",
      "onChildOutletDestroyed",
    ]);

    mockNavigationService = jasmine.createSpyObj("NavigationService", [
      "getDirection",
    ]);
    mockNavigationService.getDirection.and.returnValue("forward");

    const mockCustomUiService = jasmine.createSpyObj("CustomUiService", [
      "initialize",
    ]);
    mockCustomUiService.initialize.and.returnValue(Promise.resolve());

    mockSettingsService = jasmine.createSpyObj("SettingsService", [
      "getSettings",
      "saveSettings",
    ]);
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "slide",
    });

    await TestBed.configureTestingModule({
      imports: [NoopAnimationsModule, HttpClientTestingModule, AppComponent],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: DataService, useValue: mockDataService },
        { provide: AnalyticsService, useValue: mockAnalyticsService },
        { provide: NavigationService, useValue: mockNavigationService },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: ChildrenOutletContexts, useValue: mockContexts },
        { provide: CustomUiService, useValue: mockCustomUiService },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges(); // Trigger ngOnInit
  });

  it("should create the app", () => {
    console.log("TEST: AppComponent should create");
    expect(component).toBeTruthy();
  });

  it("should return correct animation data for slide transition", () => {
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "slide",
    });
    const data = component.calculateRouteAnimationData();

    // Format: {type}:{direction}:{path}:{counter}
    expect(data).toMatch(/^slide:forward:test-page:\d+$/);
  });

  it("should return null when transition is none", () => {
    mockSettingsService.getSettings.and.returnValue({ pageTransition: "none" });
    const data = component.calculateRouteAnimationData();
    expect(data).toBeNull();
  });

  it("should increment counter on NavigationEnd", () => {
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "slide",
    });
    // Consume initial navigation
    routerEvents.next(new NavigationEnd(0, "/initial", "/initial"));

    const firstData = component.calculateRouteAnimationData();
    const firstCounter = parseInt(firstData!.split(":")[3]);

    routerEvents.next(new NavigationEnd(1, "/new-page", "/new-page"));

    const secondData = component.calculateRouteAnimationData();
    const secondCounter = parseInt(secondData!.split(":")[3]);

    expect(secondCounter).toBe(firstCounter + 1);
  });

  it("should handle random transition stably between navigations", () => {
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "random",
    });

    // Consume initial navigation
    routerEvents.next(new NavigationEnd(0, "/initial", "/initial"));

    const firstCall = component.calculateRouteAnimationData();
    const secondCall = component.calculateRouteAnimationData();

    // Should be identical since it only changes on NavigationEnd
    expect(firstCall).toBe(secondCall);

    // Trigger navigation
    routerEvents.next(new NavigationEnd(1, "/next", "/next"));

    const thirdCall = component.calculateRouteAnimationData();

    // Counter changes, and possibly type (though random could hit same type)
    expect(thirdCall).not.toBe(firstCall);
  });

  it("should update routeAnimationData synchronously on a real path change", () => {
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "slide",
    });
    // Consume initial navigation
    routerEvents.next(new NavigationEnd(0, "/initial", "/initial"));

    mockRouter.url = "/new-page";
    routerEvents.next(new NavigationEnd(1, "/new-page", "/new-page"));

    const animData = component["routeAnimationData"];
    expect(animData).toMatch(/^slide:forward:new-page:\d+$/);
  });

  it("should NOT update routeAnimationData on query-parameter-only navigations", () => {
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "slide",
    });
    // Consume initial navigation
    routerEvents.next(new NavigationEnd(0, "/initial", "/initial"));

    mockRouter.url = "/some-page";
    routerEvents.next(new NavigationEnd(1, "/some-page", "/some-page"));
    const initialAnimData = component["routeAnimationData"];

    // Trigger query-param-only navigation
    mockRouter.url = "/some-page?id=123";
    routerEvents.next(
      new NavigationEnd(2, "/some-page?id=123", "/some-page?id=123"),
    );

    const postQueryAnimData = component["routeAnimationData"];
    expect(postQueryAnimData).toBe(initialAnimData);
  });

  it("should include direction from NavigationService", () => {
    mockNavigationService.getDirection.and.returnValue("backward");
    const data = component.calculateRouteAnimationData();
    expect(data).toContain(":backward:");
  });

  it("should NOT update routeAnimationData on initial navigation to prevent double transition on splash screen", () => {
    mockSettingsService.getSettings.and.returnValue({
      pageTransition: "slide",
    });

    // Initial state before any navigation should be null
    expect(component["routeAnimationData"]).toBeNull();

    // Fire the first navigation event
    routerEvents.next(new NavigationEnd(0, "/initial", "/initial"));

    // State should still be null to prevent animation
    expect(component["routeAnimationData"]).toBeNull();

    // Fire a subsequent navigation event
    mockRouter.url = "/new-page";
    routerEvents.next(new NavigationEnd(1, "/new-page", "/new-page"));

    // State should now be updated to trigger the animation
    expect(component["routeAnimationData"]).not.toBeNull();
    expect(component["routeAnimationData"]).toMatch(
      /^slide:forward:new-page:\d+$/,
    );
  });

  describe("SystemState resourceLockState IDLE navigation", () => {
    it("should navigate to /raceday-setup when on /raceday and resourceLockState becomes IDLE", () => {
      mockRouter.url = "/raceday";
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should navigate to /raceday-setup when on /default-raceday and resourceLockState becomes IDLE", () => {
      mockRouter.url = "/default-raceday";
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(mockRouter.navigate).toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should NOT navigate to /raceday-setup when on /ui-editor with returnUrl query param", () => {
      mockRouter.url = "/ui-editor?returnUrl=/default-raceday";
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(mockRouter.navigate).not.toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should NOT navigate to /raceday-setup when on /driver-station with returnUrl query param", () => {
      mockRouter.url = "/driver-station/1?returnUrl=/default-raceday";
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(mockRouter.navigate).not.toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should NOT navigate to /raceday-setup when on /driver-view with returnUrl query param", () => {
      mockRouter.url = "/driver-view/123?returnUrl=/default-raceday";
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(mockRouter.navigate).not.toHaveBeenCalledWith(["/raceday-setup"]);
    });

    it("should NOT navigate to /raceday-setup when on /raceday-setup already", () => {
      mockRouter.url = "/raceday-setup";
      systemStateSubject.next({ resourceLockState: "IDLE" });

      expect(mockRouter.navigate).not.toHaveBeenCalledWith(["/raceday-setup"]);
    });
  });

  describe("Window Drag and Drop Protection", () => {
    it("should prevent default browser navigation on window dragover", () => {
      const event = new DragEvent("dragover", { cancelable: true });
      spyOn(event, "preventDefault");

      component.onWindowDragOver(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("should prevent default browser navigation on window drop", () => {
      const event = new DragEvent("drop", { cancelable: true });
      spyOn(event, "preventDefault");

      component.onWindowDrop(event);

      expect(event.preventDefault).toHaveBeenCalled();
    });
  });

  describe("Window Unload Lifecycle", () => {
    it("should disconnect all sockets on window unload", () => {
      component.onWindowUnload();
      expect(mockDataService.disconnectAllSockets).toHaveBeenCalled();
    });
  });

  describe("Audio Unlock Prompt Integration", () => {
    it("should include app-audio-unlock-prompt in the root template", () => {
      const promptElement = fixture.nativeElement.querySelector(
        "app-audio-unlock-prompt",
      );
      expect(promptElement).toBeTruthy();
    });

    it("should include app-demo-config-modal in the root template", () => {
      const modalElement = fixture.nativeElement.querySelector(
        "app-demo-config-modal",
      );
      expect(modalElement).toBeTruthy();
    });
  });

  describe("Preload Class Cleanup", () => {
    it("should clear preload classes on subsequent NavigationEnd events", () => {
      document.documentElement.classList.add(
        "rc-results-preload",
        "rc-raceday-preload",
        "rc-layout-preload",
      );
      // Initial navigation keeps the preload class active during bootstrap
      routerEvents.next(new NavigationEnd(0, "/elo-rankings", "/elo-rankings"));
      expect(
        document.documentElement.classList.contains("rc-results-preload"),
      ).toBeTrue();

      // Subsequent SPA navigation removes preload classes
      routerEvents.next(new NavigationEnd(1, "/elo-explorer", "/elo-explorer"));
      expect(
        document.documentElement.classList.contains("rc-results-preload"),
      ).toBeFalse();
      expect(
        document.documentElement.classList.contains("rc-raceday-preload"),
      ).toBeFalse();
      expect(
        document.documentElement.classList.contains("rc-layout-preload"),
      ).toBeFalse();
    });
  });
});
