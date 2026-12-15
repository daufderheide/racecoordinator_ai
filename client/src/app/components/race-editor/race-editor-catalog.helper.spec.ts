import { of, Subject, throwError } from "rxjs";
import { CustomUI } from "@app/models/custom-ui";
import { DEFAULT_CUSTOM_UI_ID } from "@app/models/race-media";
import { Track } from "@app/models/track";

import {
  RaceCatalogHost,
  RaceEditorCatalogHelper,
} from "./race-editor-catalog.helper";

describe("RaceEditorCatalogHelper", () => {
  let mockHost: RaceCatalogHost;
  let mockDataService: any;
  let mockTranslationService: any;
  let mockNavigationService: any;
  let mockLogger: any;
  let mockCdr: any;
  let mockRouter: any;
  let mockRoute: any;
  let queryParamMapSubject: Subject<any>;

  beforeEach(() => {
    queryParamMapSubject = new Subject<any>();
    mockDataService = {
      getCustomUIs: jasmine.createSpy("getCustomUIs").and.returnValue(
        of([
          {
            entity_id: DEFAULT_CUSTOM_UI_ID,
            name: "Default",
          } as CustomUI,
          {
            entity_id: "practice_ui",
            name: "Practice",
          } as CustomUI,
        ]),
      ),
      listAssets: jasmine.createSpy("listAssets").and.returnValue(of([])),
      getTracks: jasmine.createSpy("getTracks").and.returnValue(
        of([
          {
            entity_id: "track_1",
            name: "Main Track",
            lanes: [{}, {}],
            num_track_sections: 100,
          },
        ]),
      ),
    };
    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((k: string) => k),
    };
    mockNavigationService = {
      getLastEditedId: jasmine
        .createSpy("getLastEditedId")
        .and.returnValue("race_123"),
      setLastEditedId: jasmine.createSpy("setLastEditedId"),
    };
    mockLogger = {
      error: jasmine.createSpy("error"),
      debug: jasmine.createSpy("debug"),
    };
    mockCdr = {
      detectChanges: jasmine.createSpy("detectChanges"),
    };
    mockRouter = {
      url: "/race-editor",
      navigate: jasmine.createSpy("navigate"),
    };
    mockRoute = {
      queryParamMap: queryParamMapSubject.asObservable(),
      snapshot: {
        queryParamMap: {
          get: jasmine.createSpy("snapshot.get").and.returnValue(null),
        },
      },
    };

    mockHost = {
      tracks: [],
      layouts: [],
      mediaAssets: [],
      soundAssets: [],
      editingRace: { entity_id: "race_old" },
      originalRace: null,
      defaultRaceName: "",
      isNavigationApproved: false,
      isLoading: false,
      driverCount: 4,
      isReverting: false,
      isSwitchingSelection: false,
      undoManager: {
        initialize: jasmine.createSpy("initialize"),
      } as any,
      subscriptions: [],
      route: mockRoute,
      router: mockRouter,
      dataService: mockDataService,
      translationService: mockTranslationService,
      navigationService: mockNavigationService,
      logger: mockLogger,
      cdr: mockCdr,
      focusNameInput: jasmine.createSpy("focusNameInput"),
      syncHeatPositionPoints: jasmine.createSpy("syncHeatPositionPoints"),
      enforceFuelRules: jasmine.createSpy("enforceFuelRules"),
      syncSelectedCustomRotationAsset: jasmine.createSpy(
        "syncSelectedCustomRotationAsset",
      ),
      syncSequenceTextFromModel: jasmine.createSpy("syncSequenceTextFromModel"),
      hasChanges: jasmine.createSpy("hasChanges").and.returnValue(false),
      confirmDiscard: jasmine
        .createSpy("confirmDiscard")
        .and.returnValue(Promise.resolve(true)),
      startNewRace: jasmine.createSpy("startNewRace"),
      loadRace: jasmine.createSpy("loadRace"),
      saveDriverCount: jasmine.createSpy("saveDriverCount"),
      loadDriverCount: jasmine.createSpy("loadDriverCount"),
    };
  });

  describe("getDefaultLayoutId", () => {
    it("should return DEFAULT_CUSTOM_UI_ID if layouts is empty", () => {
      expect(RaceEditorCatalogHelper.getDefaultLayoutId([])).toBe(
        DEFAULT_CUSTOM_UI_ID,
      );
      expect(RaceEditorCatalogHelper.getDefaultLayoutId(null as any)).toBe(
        DEFAULT_CUSTOM_UI_ID,
      );
    });

    it("should return default layout if present", () => {
      const layouts = [
        { entity_id: "other", name: "Other" } as CustomUI,
        {
          entity_id: DEFAULT_CUSTOM_UI_ID,
          name: "Default",
        } as CustomUI,
      ];
      expect(RaceEditorCatalogHelper.getDefaultLayoutId(layouts)).toBe(
        DEFAULT_CUSTOM_UI_ID,
      );
    });
  });

  describe("loadLayouts", () => {
    it("should load layouts and assign default layout if editingRace has none", () => {
      mockHost.editingRace = { entity_id: "r1" };
      RaceEditorCatalogHelper.loadLayouts(mockHost);
      expect(mockDataService.getCustomUIs).toHaveBeenCalled();
      expect(mockHost.layouts.length).toBe(2);
      expect(mockHost.editingRace.layout_id).toBe(DEFAULT_CUSTOM_UI_ID);
      expect(mockCdr.detectChanges).toHaveBeenCalled();
    });

    it("should handle getCustomUIs error", () => {
      mockDataService.getCustomUIs.and.returnValue(
        throwError(() => new Error("Network error")),
      );
      RaceEditorCatalogHelper.loadLayouts(mockHost);
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe("loadTracks", () => {
    it("should load tracks and initialize track for new race", (done) => {
      mockHost.editingRace = { entity_id: "new" };
      RaceEditorCatalogHelper.loadTracks(mockHost);
      expect(mockDataService.getTracks).toHaveBeenCalled();
      expect(mockHost.tracks.length).toBe(1);
      expect(mockHost.editingRace.track_entity_id).toBe("track_1");
      expect(mockHost.undoManager.initialize).toHaveBeenCalled();
      expect(mockHost.enforceFuelRules).toHaveBeenCalled();

      setTimeout(() => {
        expect(mockCdr.detectChanges).toHaveBeenCalled();
        done();
      }, 10);
    });

    it("should handle error gracefully", () => {
      mockDataService.getTracks.and.returnValue(
        throwError(() => new Error("Track err")),
      );
      RaceEditorCatalogHelper.loadTracks(mockHost);
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe("createNewRace", () => {
    it("should initialize default template and set properties", (done) => {
      mockHost.tracks = [
        new Track({ entity_id: "t_1", name: "T1", lanes: [] }),
      ];
      mockHost.layouts = [{ entity_id: "l_1", name: "Layout 1" } as CustomUI];
      RaceEditorCatalogHelper.createNewRace(mockHost);

      expect(mockHost.isNavigationApproved).toBeFalse();
      expect(mockHost.focusNameInput).toHaveBeenCalled();
      expect(mockHost.editingRace.track_entity_id).toBe("t_1");
      expect(mockHost.editingRace.layout_id).toBe("l_1");
      expect(mockHost.undoManager.initialize).toHaveBeenCalled();

      setTimeout(() => {
        expect(mockCdr.detectChanges).toHaveBeenCalled();
        done();
      }, 10);
    });
  });

  describe("initDriverCount", () => {
    it("should read driverCount from query params if valid", () => {
      (mockRoute.snapshot.queryParamMap.get as jasmine.Spy).and.returnValue(
        "6",
      );
      RaceEditorCatalogHelper.initDriverCount(mockHost);
      expect(mockHost.driverCount).toBe(6);
      expect(mockHost.saveDriverCount).toHaveBeenCalled();
    });

    it("should fallback to loadDriverCount if param is missing or invalid", () => {
      (mockRoute.snapshot.queryParamMap.get as jasmine.Spy).and.returnValue(
        "invalid",
      );
      RaceEditorCatalogHelper.initDriverCount(mockHost);
      expect(mockHost.loadDriverCount).toHaveBeenCalled();
    });
  });

  describe("loadDefaultRace", () => {
    it("should load last edited race if present", () => {
      RaceEditorCatalogHelper.loadDefaultRace(mockHost);
      expect(mockHost.loadRace).toHaveBeenCalledWith("race_123");
    });

    it("should load empty id if no last edited race", () => {
      mockNavigationService.getLastEditedId.and.returnValue(null);
      RaceEditorCatalogHelper.loadDefaultRace(mockHost);
      expect(mockHost.loadRace).toHaveBeenCalledWith("");
    });
  });

  describe("initRouteHandling", () => {
    it("should subscribe to route.queryParamMap and load race", () => {
      RaceEditorCatalogHelper.initRouteHandling(mockHost);
      expect(mockHost.subscriptions.length).toBe(1);

      const paramMap = {
        get: (key: string) => (key === "id" ? "race_99" : null),
      };
      queryParamMapSubject.next(paramMap);
      expect(mockNavigationService.setLastEditedId).toHaveBeenCalledWith(
        "race",
        "race_99",
      );
      expect(mockHost.loadRace).toHaveBeenCalledWith("race_99");
    });

    it("should prompt discard when changes are unsaved", async () => {
      mockHost.hasChanges = jasmine
        .createSpy("hasChanges")
        .and.returnValue(true);
      (mockHost.confirmDiscard as jasmine.Spy).and.returnValue(
        Promise.resolve(false),
      );

      RaceEditorCatalogHelper.initRouteHandling(mockHost);
      const paramMap = {
        get: (key: string) => (key === "id" ? "race_diff" : null),
      };
      queryParamMapSubject.next(paramMap);

      await Promise.resolve();
      expect(mockHost.isReverting).toBeTrue();
      expect(mockRouter.navigate).toHaveBeenCalled();
    });
  });
});
