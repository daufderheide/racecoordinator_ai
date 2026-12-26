import { TestBed } from "@angular/core/testing";
import { SavedChildWindowState } from "@app/models/settings";
import { LoggerService } from "@app/services/logger.service";
import { SettingsService } from "@app/services/settings.service";

import { RaceWindowStateService } from "./race-window-state.service";

describe("RaceWindowStateService", () => {
  let service: RaceWindowStateService;
  let settingsService: SettingsService;
  let mockLogger: any;

  beforeEach(() => {
    localStorage.clear();
    mockLogger = {
      debug: jasmine.createSpy("debug"),
      info: jasmine.createSpy("info"),
      warn: jasmine.createSpy("warn"),
      error: jasmine.createSpy("error"),
    };
    TestBed.configureTestingModule({
      providers: [
        RaceWindowStateService,
        SettingsService,
        { provide: LoggerService, useValue: mockLogger },
      ],
    });
    service = TestBed.inject(RaceWindowStateService);
    settingsService = TestBed.inject(SettingsService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("should build race and event keys correctly", () => {
    expect(service.buildRaceKey("r1", undefined, false)).toBe("race:r1");
    expect(service.buildRaceKey("r1", "e1", true)).toBe("event:e1");
    expect(service.buildRaceKey(undefined, "e1", false)).toBe("event:e1");
    expect(service.buildRaceKey(undefined, undefined, false)).toBeNull();
  });

  it("should resolve keys from Race and SystemState", () => {
    expect(service.resolveKeyFromRace({ entity_id: "r_9" })).toBe("race:r_9");
    expect(
      service.resolveKeyFromRace({
        entity_id: "r_9",
        is_event: true,
        event_id: "ev_3",
      }),
    ).toBe("event:ev_3");
    expect(
      service.resolveKeyFromSystemState({
        activeRaceId: "r_2",
        activeEventId: "",
      }),
    ).toBe("race:r_2");
    expect(
      service.resolveKeyFromSystemState({
        activeRaceId: "r_2",
        activeEventId: "ev_7",
      }),
    ).toBe("event:ev_7");
  });

  it("should persist mainRoute and childWindows per race key and strip returnUrl", () => {
    service.updateMainRoute(
      "race:r1",
      "/driver-station/2?returnUrl=%2Fraceday",
    );
    service.updateChildWindows("race:r1", [
      { action: "HEAT_RESULTS", url: "/heat-results", mode: "tab" },
    ]);

    const saved = service.getSavedState("race:r1");
    expect(saved?.mainRoute).toBe("/driver-station/2");
    expect(saved?.childWindows.length).toBe(1);
    expect(saved?.childWindows[0].action).toBe("HEAT_RESULTS");

    // Re-loading from SettingsService reflects persisted data
    const settings = settingsService.getSettings();
    expect(settings.raceWindowStates["race:r1"]?.mainRoute).toBe(
      "/driver-station/2",
    );
  });

  it("should ignore updateMainRoute while exiting race or for non-race routes", () => {
    service.updateMainRoute("race:r1", "/driver-station/1");
    service.markExitingRace(true);
    service.updateMainRoute("race:r1", "/raceday");
    expect(service.getSavedState("race:r1")?.mainRoute).toBe(
      "/driver-station/1",
    );

    service.markExitingRace(false);
    service.updateMainRoute("race:r1", "/raceday-setup");
    expect(service.getSavedState("race:r1")?.mainRoute).toBe(
      "/driver-station/1",
    );
  });

  it("should resolve viewer target route with preferred route taking precedence", () => {
    expect(service.resolveViewerTargetRoute("race:r1")).toBe("/raceday");

    service.updateMainRoute("race:r1", "/driver-view/d1");
    expect(service.resolveViewerTargetRoute("race:r1")).toBe("/driver-view/d1");

    service.setViewerPreferredRoute("/driver-station/3?returnUrl=%2Fraceday");
    expect(service.resolveViewerTargetRoute("race:r1")).toBe(
      "/driver-station/3",
    );
    expect(service.formatViewerRouteLabel("/driver-station/3")).toEqual({
      key: "RDS_VIEWER_SAVED_DRIVER_STATION",
      params: { lane: "3" },
    });

    service.clearViewerPreferredRoute();
    expect(service.getViewerPreferredRoute()).toBeUndefined();
    expect(service.resolveViewerTargetRoute("race:r1")).toBe("/driver-view/d1");
  });

  it("should classify tab vs popup geometry relative to parent window", () => {
    const parentWin = {
      screenX: 100,
      screenY: 100,
      outerWidth: 1200,
      outerHeight: 800,
    } as any;

    const tabChild = {
      screenX: 101,
      screenY: 100,
      outerWidth: 1200,
      outerHeight: 800,
      innerWidth: 1180,
      innerHeight: 720,
    } as any;
    expect(service.extractWindowGeometry(tabChild, parentWin)).toEqual({
      mode: "tab",
    });

    const popupChild = {
      screenX: 1920,
      screenY: 0,
      outerWidth: 1080,
      outerHeight: 1920,
      innerWidth: 1060,
      innerHeight: 1840,
    } as any;
    expect(service.extractWindowGeometry(popupChild, parentWin)).toEqual({
      mode: "popup",
      left: 1920,
      top: 0,
      width: 1060,
      height: 1840,
    });
  });

  it("should build window features only for popup mode", () => {
    expect(
      service.buildWindowFeatures({
        action: "RACE_RESULTS",
        url: "/race-results",
        mode: "tab",
      }),
    ).toBeUndefined();

    expect(
      service.buildWindowFeatures({
        action: "RACE_RESULTS",
        url: "/race-results",
        mode: "popup",
        left: 1920,
        top: 0,
        width: 1000,
        height: 800,
      }),
    ).toBe("popup=yes,left=1920,top=0,width=1000,height=800");
  });

  it("should restore child windows and record any blocked by popup blocker", async () => {
    const items: SavedChildWindowState[] = [
      { action: "HEAT_RESULTS", url: "/heat-results", mode: "tab" },
      {
        action: "RACE_RESULTS",
        url: "/race-results",
        mode: "popup",
        left: 50,
        top: 50,
        width: 800,
        height: 600,
      },
    ];
    const mockWin = { moveTo: jasmine.createSpy("moveTo") } as any;
    const focusSpy = spyOn(window, "focus");
    let callCount = 0;
    const result = await service.restoreChildWindows(items, () => {
      callCount++;
      return callCount === 1 ? mockWin : null;
    });

    expect(result.opened).toBe(1);
    expect(result.blocked.length).toBe(1);
    expect(result.blocked[0].action).toBe("RACE_RESULTS");
    expect(service.getBlockedWindows().length).toBe(1);
    expect(focusSpy).toHaveBeenCalled();
  });

  it("should report multiScreenUnavailable when off-screen popup restored without getScreenDetails", async () => {
    const originalGetScreenDetails = (window as any).getScreenDetails;
    delete (window as any).getScreenDetails;
    try {
      const items: SavedChildWindowState[] = [
        {
          action: "RACE_RESULTS",
          url: "/race-results",
          mode: "popup",
          left: 50000,
          top: 0,
          width: 800,
          height: 600,
        },
      ];
      const mockWin = { moveTo: jasmine.createSpy("moveTo") } as any;
      const result = await service.restoreChildWindows(items, () => mockWin);
      expect(result.opened).toBe(1);
      expect(result.multiScreenUnavailable).toBeTrue();
    } finally {
      (window as any).getScreenDetails = originalGetScreenDetails;
    }
  });
});
