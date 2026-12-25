import { TestBed } from "@angular/core/testing";

import { ChildWindowManagerService } from "./child-window-manager.service";
import { RaceWindowStateService } from "./race-window-state.service";

describe("ChildWindowManagerService", () => {
  let service: ChildWindowManagerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ChildWindowManagerService],
    });
    service = TestBed.inject(ChildWindowManagerService);
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  describe("window opening and getters/setters", () => {
    let mockWindow: any;

    beforeEach(() => {
      mockWindow = {
        close: jasmine.createSpy("close"),
        closed: false,
      };
      spyOn(window, "open").and.returnValue(mockWindow);
    });

    it("should open and store heatResultsWindow and apply optional title", () => {
      mockWindow.document = { title: "" };
      const win = service.openWindow(
        "HEAT_RESULTS",
        "/heat-results",
        "Custom Heats",
      );
      expect(window.open).toHaveBeenCalledWith("/heat-results", "_blank");
      expect(win).toBe(mockWindow);
      expect(service.getHeatResultsWindow()).toBe(mockWindow);
      expect(mockWindow.document.title).toBe("Custom Heats");
    });

    it("should open and store raceResultsWindow", () => {
      const win = service.openWindow("RACE_RESULTS", "/race-results");
      expect(window.open).toHaveBeenCalledWith("/race-results", "_blank");
      expect(win).toBe(mockWindow);
      expect(service.getRaceResultsWindow()).toBe(mockWindow);
    });

    it("should open and store seasonResultsWindow", () => {
      const win = service.openWindow("SEASON_RESULTS", "/season-results");
      expect(window.open).toHaveBeenCalledWith("/season-results", "_blank");
      expect(win).toBe(mockWindow);
      expect(service.getSeasonResultsWindow()).toBe(mockWindow);
    });

    it("should open and store predictionResultsWindow", () => {
      const win = service.openWindow(
        "PREDICTION_RESULTS",
        "/prediction-results",
      );
      expect(window.open).toHaveBeenCalledWith("/prediction-results", "_blank");
      expect(win).toBe(mockWindow);
      expect(service.getPredictionResultsWindow()).toBe(mockWindow);
    });

    it("should open and store eloRankingsWindow", () => {
      const win = service.openWindow("ELO_RANKINGS", "/elo-rankings");
      expect(window.open).toHaveBeenCalledWith("/elo-rankings", "_blank");
      expect(win).toBe(mockWindow);
      expect(service.getEloRankingsWindow()).toBe(mockWindow);
    });

    it("should open and store leaderBoardWindow", () => {
      const win = service.openWindow("LEADERBOARD", "/leaderboard");
      expect(window.open).toHaveBeenCalledWith("/leaderboard", "_blank");
      expect(win).toBe(mockWindow);
      expect(service.getLeaderBoardWindow()).toBe(mockWindow);
    });

    it("should return null if window.open fails", () => {
      (window.open as jasmine.Spy).and.returnValue(null);
      const win = service.openWindow("HEAT_RESULTS", "/heat-results");
      expect(win).toBeNull();
    });

    it("should allow setting windows manually via setters", () => {
      service.setHeatResultsWindow(mockWindow);
      expect(service.getHeatResultsWindow()).toBe(mockWindow);

      service.setRaceResultsWindow(mockWindow);
      expect(service.getRaceResultsWindow()).toBe(mockWindow);

      service.setSeasonResultsWindow(mockWindow);
      expect(service.getSeasonResultsWindow()).toBe(mockWindow);

      service.setPredictionResultsWindow(mockWindow);
      expect(service.getPredictionResultsWindow()).toBe(mockWindow);

      service.setEloRankingsWindow(mockWindow);
      expect(service.getEloRankingsWindow()).toBe(mockWindow);

      service.setLeaderBoardWindow(mockWindow);
      expect(service.getLeaderBoardWindow()).toBe(mockWindow);
    });

    it("should manage driverStationTabs correctly", () => {
      service.addDriverStationTab(mockWindow);
      expect(service.getDriverStationTabs().length).toBe(1);
      expect(service.getDriverStationTabs()[0]).toBe(mockWindow);

      service.addDriverStationTab(null);
      expect(service.getDriverStationTabs().length).toBe(1);

      service.clearDriverStationTabs();
      expect(service.getDriverStationTabs().length).toBe(0);
    });

    it("should open layout window via openLayoutWindow", () => {
      const win = service.openLayoutWindow("/default-raceday?layoutId=l1");
      expect(window.open).toHaveBeenCalledWith(
        "/default-raceday?layoutId=l1",
        "_blank",
      );
      expect(win).toBe(mockWindow);
    });

    it("should set win.document.title if title is provided and win.document exists", () => {
      const mockWinWithDoc = {
        close: jasmine.createSpy("close"),
        closed: false,
        document: { title: "" },
      };
      (window.open as jasmine.Spy).and.returnValue(mockWinWithDoc);
      service.openLayoutWindow(
        "/default-raceday?layoutId=l1",
        "Custom Layout Title",
      );
      expect(mockWinWithDoc.document.title).toBe("Custom Layout Title");
    });
  });

  describe("closeAllWindows", () => {
    it("should close all active windows and clear references", () => {
      const win1 = { close: jasmine.createSpy("close1"), closed: false };
      const win2 = { close: jasmine.createSpy("close2"), closed: false };
      const win3 = { close: jasmine.createSpy("close3"), closed: false };
      const win4 = { close: jasmine.createSpy("close4"), closed: false };
      const win5 = { close: jasmine.createSpy("close5"), closed: false };
      const tab1 = { close: jasmine.createSpy("closeTab1"), closed: false };
      const tabClosed = {
        close: jasmine.createSpy("closeTabClosed"),
        closed: true,
      };
      const layoutTab1 = {
        close: jasmine.createSpy("closeLayout1"),
        closed: false,
      };
      spyOn(window, "open").and.returnValue(layoutTab1 as any);

      service.setLeaderBoardWindow(win1 as any);
      service.setHeatResultsWindow(win2 as any);
      service.setRaceResultsWindow(win3 as any);
      service.setSeasonResultsWindow(win4 as any);
      service.setPredictionResultsWindow(win5 as any);
      service.addDriverStationTab(tab1 as any);
      service.addDriverStationTab(tabClosed as any);
      service.openLayoutWindow("/default-raceday?layoutId=l1");

      service.closeAllWindows();

      expect(win1.close).toHaveBeenCalled();
      expect(win2.close).toHaveBeenCalled();
      expect(win3.close).toHaveBeenCalled();
      expect(win4.close).toHaveBeenCalled();
      expect(win5.close).toHaveBeenCalled();
      expect(tab1.close).toHaveBeenCalled();
      expect(tabClosed.close).not.toHaveBeenCalled();
      expect(layoutTab1.close).toHaveBeenCalled();

      expect(service.getLeaderBoardWindow()).toBeNull();
      expect(service.getHeatResultsWindow()).toBeNull();
      expect(service.getRaceResultsWindow()).toBeNull();
      expect(service.getSeasonResultsWindow()).toBeNull();
      expect(service.getPredictionResultsWindow()).toBeNull();
      expect(service.getDriverStationTabs().length).toBe(0);
    });
  });

  describe("isRacePreservingRoute", () => {
    it("should return false for falsy URLs or raceday-setup", () => {
      expect(service.isRacePreservingRoute()).toBeFalse();
      expect(service.isRacePreservingRoute("")).toBeFalse();
      expect(service.isRacePreservingRoute("/raceday-setup")).toBeFalse();
      expect(
        service.isRacePreservingRoute("/raceday-setup?param=1"),
      ).toBeFalse();
      expect(service.isRacePreservingRoute("/")).toBeFalse();
      expect(service.isRacePreservingRoute("/database-manager")).toBeFalse();
    });

    it("should return true for race-preserving routes", () => {
      expect(service.isRacePreservingRoute("/raceday")).toBeTrue();
      expect(service.isRacePreservingRoute("/default-raceday")).toBeTrue();
      expect(service.isRacePreservingRoute("/ui-editor")).toBeTrue();
      expect(
        service.isRacePreservingRoute("/ui-editor?returnUrl=%2Fraceday"),
      ).toBeTrue();
      expect(service.isRacePreservingRoute("/layout-editor")).toBeTrue();
      expect(service.isRacePreservingRoute("/layout-manager")).toBeTrue();
      expect(
        service.isRacePreservingRoute("/layout-editor?id=layout1"),
      ).toBeTrue();
      expect(service.isRacePreservingRoute("/modify-heats")).toBeTrue();
      expect(service.isRacePreservingRoute("/driver-station/1")).toBeTrue();
      expect(
        service.isRacePreservingRoute("/driver-view/driver-123"),
      ).toBeTrue();
      expect(service.isRacePreservingRoute("/team-editor")).toBeTrue();
      expect(service.isRacePreservingRoute("/team-manager")).toBeTrue();
      expect(service.isRacePreservingRoute("/driver-editor")).toBeTrue();
      expect(service.isRacePreservingRoute("/driver-manager")).toBeTrue();
      expect(service.isRacePreservingRoute("/driver-results/123")).toBeTrue();
      expect(service.isRacePreservingRoute("/prediction-results")).toBeTrue();
    });
  });

  describe("window state capture and restore", () => {
    it("should snapshot open windows with geometry before closeAllWindows", () => {
      const stateService = TestBed.inject(RaceWindowStateService);
      localStorage.clear();
      stateService.setActiveRaceKey("race:r99");

      const popupWin: any = {
        closed: false,
        close: jasmine.createSpy("close"),
        screenX: 1600,
        screenY: 50,
        outerWidth: 900,
        outerHeight: 700,
        innerWidth: 880,
        innerHeight: 640,
        location: { pathname: "/race-results", search: "" },
      };
      const closedWin: any = {
        closed: true,
        close: jasmine.createSpy("closeClosed"),
      };
      let call = 0;
      spyOn(window, "open").and.callFake(() => {
        call++;
        return call === 1 ? popupWin : closedWin;
      });

      service.openWindow("RACE_RESULTS", "/race-results");
      service.openWindow("HEAT_RESULTS", "/heat-results");

      service.closeAllWindows();

      expect(popupWin.close).toHaveBeenCalled();
      const saved = stateService.getSavedState("race:r99");
      expect(saved?.childWindows.length).toBe(1);
      expect(saved?.childWindows[0]).toEqual({
        action: "RACE_RESULTS",
        url: "/race-results",
        mode: "popup",
        left: 1600,
        top: 50,
        width: 880,
        height: 640,
      });
      localStorage.clear();
    });

    it("should restore saved tabs and popups and track blocked windows", async () => {
      const stateService = TestBed.inject(RaceWindowStateService);
      localStorage.clear();
      stateService.saveState("event:e5", {
        mainRoute: "/raceday",
        childWindows: [
          { action: "HEAT_RESULTS", url: "/heat-results", mode: "tab" },
          {
            action: "LAYOUT",
            url: "/default-raceday?layoutId=l1",
            title: "TV View",
            mode: "popup",
            left: 100,
            top: 100,
            width: 800,
            height: 600,
          },
        ],
        updatedAt: Date.now(),
      });

      const openedWin: any = {
        closed: false,
        close: jasmine.createSpy("close"),
        moveTo: jasmine.createSpy("moveTo"),
      };
      const openSpy = spyOn(window, "open").and.returnValues(openedWin, null);

      const res = await service.restoreWindowsForRace("event:e5");
      expect(openSpy.calls.argsFor(0)).toEqual(["/heat-results", "_blank"]);
      expect(openSpy.calls.argsFor(1)).toEqual([
        "/default-raceday?layoutId=l1",
        "_blank",
        "popup=yes,left=100,top=100,width=800,height=600",
      ]);
      expect(res.opened).toBe(1);
      expect(res.blocked.length).toBe(1);

      openSpy.and.returnValue(openedWin);
      const retryRes = await service.restoreBlockedWindows();
      expect(retryRes.opened).toBe(1);
      expect(retryRes.blocked.length).toBe(0);
      localStorage.clear();
    });
  });
});
