import { Subject } from "rxjs";
import { Role } from "@app/models/role";

import { RacedayWindowSyncHelper } from "./raceday-window-sync.helper";

describe("RacedayWindowSyncHelper", () => {
  it("should identify secondary child windows by windowRole, layoutId, or opener", () => {
    expect(
      RacedayWindowSyncHelper.isSecondaryChildWindow({
        windowRole: "heat-results",
      }),
    ).toBeTrue();
    expect(
      RacedayWindowSyncHelper.isSecondaryChildWindow({
        route: { snapshot: { queryParams: { layoutId: "l1" } } },
      }),
    ).toBeTrue();
    expect(RacedayWindowSyncHelper.isSecondaryChildWindow({})).toBeFalse();
  });

  it("should save mainRoute and restore armed child windows once when race loads", async () => {
    const raceWindowStateService = {
      resolveKeyFromRace: jasmine
        .createSpy("resolveKeyFromRace")
        .and.returnValue("race:r1"),
      setActiveRaceKey: jasmine.createSpy("setActiveRaceKey"),
      updateMainRoute: jasmine.createSpy("updateMainRoute"),
      consumePendingRestoreKey: jasmine
        .createSpy("consumePendingRestoreKey")
        .and.returnValue("race:r1"),
      hasRestoredForKey: jasmine
        .createSpy("hasRestoredForKey")
        .and.returnValue(false),
      markRestoredForKey: jasmine.createSpy("markRestoredForKey"),
      isCurrentlyExitingRace: () => false,
    };
    const childWindowManagerService = {
      restoreWindowsForRace: jasmine
        .createSpy("restoreWindowsForRace")
        .and.returnValue(
          Promise.resolve({
            opened: 1,
            blocked: [],
            multiScreenUnavailable: true,
          }),
        ),
    };
    const host: any = {
      isUIEditorMode: () => false,
      router: { url: "/raceday" },
      authService: { currentRole: Role.ADMIN },
      raceWindowStateService,
      childWindowManagerService,
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
      isDestroyed: false,
    };

    RacedayWindowSyncHelper.syncRaceWindowState(host, { entity_id: "r1" });
    await Promise.resolve();

    expect(raceWindowStateService.setActiveRaceKey).toHaveBeenCalledWith(
      "race:r1",
    );
    expect(raceWindowStateService.updateMainRoute).toHaveBeenCalledWith(
      "race:r1",
      "/raceday",
    );
    expect(raceWindowStateService.markRestoredForKey).toHaveBeenCalledWith(
      "race:r1",
    );
    expect(
      childWindowManagerService.restoreWindowsForRace,
    ).toHaveBeenCalledWith("race:r1");
    expect(host.multiScreenUnavailableNotice).toBeTrue();
  });

  it("should save viewerPreferredRoute on Driver Station and clear it on /raceday", () => {
    const raceWindowStateService = {
      setViewerPreferredRoute: jasmine.createSpy("setViewerPreferredRoute"),
      clearViewerPreferredRoute: jasmine.createSpy("clearViewerPreferredRoute"),
      isCurrentlyExitingRace: () => false,
    };
    const host: any = {
      authService: { currentRole: Role.VIEWER },
      router: { url: "/driver-station/2" },
      raceWindowStateService,
    };

    RacedayWindowSyncHelper.syncViewerPreferredRoute(host);
    expect(raceWindowStateService.setViewerPreferredRoute).toHaveBeenCalledWith(
      "/driver-station/2",
    );

    host.router.url = "/raceday";
    RacedayWindowSyncHelper.syncViewerPreferredRoute(host);
    expect(raceWindowStateService.clearViewerPreferredRoute).toHaveBeenCalled();
  });

  it("should sync blocked windows and handle pagehide for main vs child windows", () => {
    const blocked$ = new Subject<any[]>();
    const host: any = {
      isUIEditorMode: () => false,
      subscriptions: [],
      isDestroyed: false,
      cdr: { markForCheck: jasmine.createSpy("markForCheck") },
      raceWindowStateService: {
        blockedWindows$: blocked$.asObservable(),
        markExitingRace: jasmine.createSpy("markExitingRace"),
      },
      childWindowManagerService: {
        initMainWindowSync: jasmine.createSpy("initMainWindowSync"),
        closeAllWindows: jasmine.createSpy("closeAllWindows"),
        notifyChildWindowClosed: jasmine.createSpy("notifyChildWindowClosed"),
      },
      raceConnectionService: {
        disconnect: jasmine.createSpy("disconnect"),
      },
    };

    RacedayWindowSyncHelper.initWindowStateSync(host);
    expect(
      host.childWindowManagerService.initMainWindowSync,
    ).toHaveBeenCalled();

    blocked$.next([
      { action: "RACE_RESULTS", url: "/race-results", mode: "tab" },
    ]);
    expect(host.blockedRestoreWindows.length).toBe(1);

    RacedayWindowSyncHelper.onPageHide(host);
    expect(host.raceWindowStateService.markExitingRace).toHaveBeenCalledWith(
      true,
    );
    expect(host.childWindowManagerService.closeAllWindows).toHaveBeenCalled();

    host.windowRole = "heat-results";
    RacedayWindowSyncHelper.onPageHide(host);
    expect(
      host.childWindowManagerService.notifyChildWindowClosed,
    ).toHaveBeenCalled();
  });
});
