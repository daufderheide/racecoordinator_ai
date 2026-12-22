import { of, throwError } from "rxjs";
import { Lane } from "@app/models/lane";
import { Track } from "@app/models/track";

import { TrackEditorPersistenceHelper } from "./track-editor-persistence.helper";

describe("TrackEditorPersistenceHelper", () => {
  let mockHost: any;

  beforeEach(() => {
    mockHost = {
      editingTrack: new Track({
        entity_id: "t1",
        name: "Circuit",
        lanes: [new Lane("l1", "w", "b", 50)],
      }),
      selectedTrack: undefined,
      selectedTrackId: "t1",
      originalTrack: null,
      allTracks: [
        new Track({ entity_id: "t1", name: "Circuit", lanes: [] }),
        new Track({ entity_id: "t2", name: "Circuit 2", lanes: [] }),
      ],
      trackName: "Circuit",
      defaultTrackName: "Circuit",
      numTrackSections: 100,
      trackScale: 1.0,
      lanes: [new Lane("l1", "w", "b", 50)],
      arduinoConfigs: [],
      trackmateConfigs: [],
      phidgetConfigs: [],
      bartConfigs: [],
      dsConfigs: [],
      isEditMode: true,
      isPreservingEditModeOnNavigation: false,
      transitionToReadOnlyOnSave: false,
      isSaving: false,
      isAutoSaving: false,
      isDirty: false,
      isLoading: false,
      navigateBackOnSave: false,
      isDestroyed: false,
      subscriptions: [],
      undoManager: {
        updateHistory: jasmine.createSpy("updateHistory"),
        resetTracking: jasmine.createSpy("resetTracking"),
      },
      dataService: {
        createTrack: jasmine
          .createSpy("createTrack")
          .and.returnValue(of({ entity_id: "new_id", name: "New" })),
        updateTrack: jasmine
          .createSpy("updateTrack")
          .and.returnValue(of({ entity_id: "t1", name: "Updated" })),
        deleteTrack: jasmine.createSpy("deleteTrack").and.returnValue(of({})),
        getTracks: jasmine.createSpy("getTracks").and.returnValue(of([])),
      },
      navigationService: {
        setLastEditedId: jasmine.createSpy("setLastEditedId"),
        getLastEditedId: jasmine
          .createSpy("getLastEditedId")
          .and.returnValue(null),
      },
      translationService: {
        translate: jasmine
          .createSpy("translate")
          .and.callFake((k: string) => k),
      },
      logger: {
        error: jasmine.createSpy("error"),
        debug: jasmine.createSpy("debug"),
      },
      router: {
        navigate: jasmine.createSpy("navigate"),
        serializeUrl: jasmine
          .createSpy("serializeUrl")
          .and.returnValue("/mock-url"),
        createUrlTree: jasmine.createSpy("createUrlTree"),
      },
      route: {
        snapshot: {
          queryParamMap: {
            get: jasmine.createSpy("get").and.returnValue(null),
          },
        },
      },
      location: {
        replaceState: jasmine.createSpy("replaceState"),
      },
      cdr: {
        detectChanges: jasmine.createSpy("detectChanges"),
      },
      updateTrackSelectItems: jasmine.createSpy("updateTrackSelectItems"),
      createSnapshot: jasmine
        .createSpy("createSnapshot")
        .and.callFake(() => mockHost.editingTrack),
      cloneTrack: jasmine
        .createSpy("cloneTrack")
        .and.callFake((t: Track) => new Track(t)),
      focusNameInput: jasmine.createSpy("focusNameInput"),
      onBack: jasmine.createSpy("onBack"),
      isDirtyState: jasmine.createSpy("isDirtyState").and.returnValue(false),
      autoSaveTrack: jasmine.createSpy("autoSaveTrack"),
      applyTrackToState: jasmine.createSpy("applyTrackToState"),
      selectTrack: jasmine.createSpy("selectTrack"),
      startNewTrack: jasmine.createSpy("startNewTrack"),
      showEmpty: jasmine.createSpy("showEmpty"),
      updateHelpSteps: jasmine.createSpy("updateHelpSteps"),
    };
  });

  describe("saveTrackData", () => {
    it("should update track when editingTrack is existing", async () => {
      await TrackEditorPersistenceHelper.saveTrackData(mockHost, false, false);
      expect(mockHost.dataService.updateTrack).toHaveBeenCalled();
      expect(mockHost.navigationService.setLastEditedId).toHaveBeenCalledWith(
        "track",
        "t1",
      );
    });

    it("should create track when isSaveAsNew is true", async () => {
      await TrackEditorPersistenceHelper.saveTrackData(mockHost, true, false);
      expect(mockHost.dataService.createTrack).toHaveBeenCalled();
    });

    it("should handle error when update fails", async () => {
      mockHost.dataService.updateTrack.and.returnValue(
        throwError(() => ({ status: 500 })),
      );
      spyOn(window, "alert");

      await expectAsync(
        TrackEditorPersistenceHelper.saveTrackData(mockHost, false, false),
      ).toBeRejected();

      expect(mockHost.isSaving).toBeFalse();
      expect(window.alert).toHaveBeenCalledWith("TE_ERROR_SAVE_FAILED");
    });
  });

  describe("handleSaveSuccess", () => {
    it("should exit edit mode on normal save", () => {
      TrackEditorPersistenceHelper.handleSaveSuccess(
        mockHost,
        { entity_id: "t1", name: "Circuit" },
        false,
        false,
      );
      expect(mockHost.isEditMode).toBeFalse();
      expect(mockHost.undoManager.resetTracking).toHaveBeenCalled();
    });

    it("should remain in edit mode for newly created track", () => {
      TrackEditorPersistenceHelper.handleSaveSuccess(
        mockHost,
        { entity_id: "new_1", name: "New Track" },
        true,
        false,
      );
      expect(mockHost.isEditMode).toBeTrue();
      expect(mockHost.focusNameInput).toHaveBeenCalled();
      expect(mockHost.undoManager.updateHistory).toHaveBeenCalled();
    });

    it("should trigger onBack when navigateBackOnSave is true", () => {
      mockHost.navigateBackOnSave = true;
      TrackEditorPersistenceHelper.handleSaveSuccess(
        mockHost,
        { entity_id: "t1", name: "Circuit" },
        false,
        false,
      );
      expect(mockHost.onBack).toHaveBeenCalled();
    });

    it("should preserve newer lane color edits made while save was in flight and trigger follow-up autoSave", () => {
      const sentState = new Track({
        entity_id: "t1",
        name: "Circuit",
        lanes: [new Lane("l1", "w", "#111111", 50)],
      });
      // User changed the lane color while the save was in flight
      mockHost.lanes = [new Lane("l1", "w", "#222222", 50)];
      mockHost.createSnapshot.and.callFake(
        () =>
          new Track({
            entity_id: "t1",
            name: "Circuit",
            lanes: mockHost.lanes,
          }),
      );

      TrackEditorPersistenceHelper.handleSaveSuccess(
        mockHost,
        {
          entity_id: "t1",
          name: "Circuit",
          lanes: [new Lane("l1", "w", "#111111", 50)],
        },
        false,
        true,
        sentState,
      );

      expect(mockHost.lanes[0].background_color).toBe("#222222");
      expect(mockHost.isDirty).toBeTrue();
      expect(mockHost.autoSaveTrack).toHaveBeenCalled();
    });
  });

  describe("deleteTrack", () => {
    it("should delete existing track and select next available track", () => {
      TrackEditorPersistenceHelper.deleteTrack(mockHost);
      expect(mockHost.dataService.deleteTrack).toHaveBeenCalledWith("t1");
      expect(mockHost.selectTrack).toHaveBeenCalledWith(mockHost.allTracks[0]);
    });

    it("should do nothing if track is new", () => {
      mockHost.editingTrack.entity_id = "new";
      TrackEditorPersistenceHelper.deleteTrack(mockHost);
      expect(mockHost.dataService.deleteTrack).not.toHaveBeenCalled();
    });
  });

  describe("persistNewTrack", () => {
    it("should persist track and update state on success", () => {
      const track = new Track({ entity_id: "new", name: "Fresh", lanes: [] });
      TrackEditorPersistenceHelper.persistNewTrack(mockHost, track);
      expect(mockHost.dataService.createTrack).toHaveBeenCalled();
      expect(mockHost.isEditMode).toBeTrue();
    });

    it("should handle error during persistNewTrack", () => {
      mockHost.dataService.createTrack.and.returnValue(
        throwError(() => new Error("Fail")),
      );
      const track = new Track({ entity_id: "new", name: "Fresh", lanes: [] });
      TrackEditorPersistenceHelper.persistNewTrack(mockHost, track);
      expect(mockHost.applyTrackToState).toHaveBeenCalledWith(track);
      expect(mockHost.focusNameInput).toHaveBeenCalled();
    });

    it("runs a waiting follow-up once after the new track exists", () => {
      const after = jasmine.createSpy("after");
      mockHost._afterNewTrackCreated = after;
      const track = new Track({ entity_id: "new", name: "Fresh", lanes: [] });
      TrackEditorPersistenceHelper.persistNewTrack(mockHost, track);
      expect(after).toHaveBeenCalledTimes(1);
      expect(mockHost._afterNewTrackCreated).toBeUndefined();
      TrackEditorPersistenceHelper.runAfterNewTrackCreated(mockHost);
      expect(after).toHaveBeenCalledTimes(1);
    });

    it("runs the waiting follow-up when creating the track fails too", () => {
      const after = jasmine.createSpy("after");
      mockHost._afterNewTrackCreated = after;
      mockHost.dataService.createTrack.and.returnValue(
        throwError(() => new Error("Fail")),
      );
      TrackEditorPersistenceHelper.persistNewTrack(
        mockHost,
        new Track({ entity_id: "new", name: "Fresh", lanes: [] }),
      );
      expect(after).toHaveBeenCalledTimes(1);
    });
  });

  describe("loadTracksData", () => {
    it("should load tracks and start new track if id query param is 'new'", () => {
      mockHost.route.snapshot.queryParamMap.get.and.callFake((key: string) => {
        return key === "id" ? "new" : null;
      });
      mockHost.dataService.getTracks.and.returnValue(of([]));

      TrackEditorPersistenceHelper.loadTracksData(mockHost);
      expect(mockHost.startNewTrack).toHaveBeenCalled();
    });

    it("should select matching track when id query param matches", () => {
      const track = new Track({ entity_id: "t2", name: "T2", lanes: [] });
      mockHost.route.snapshot.queryParamMap.get.and.callFake((key: string) => {
        return key === "id" ? "t2" : null;
      });
      mockHost.dataService.getTracks.and.returnValue(of([track]));

      TrackEditorPersistenceHelper.loadTracksData(mockHost);
      expect(mockHost.selectTrack).toHaveBeenCalledWith(track);
      expect(mockHost.isEditMode).toBeFalse();
    });
  });

  describe("setupRouteSubscription", () => {
    it("should not reload tracks when queryParam id matches current editingTrack and host has unsaved changes", () => {
      mockHost.loadData = jasmine.createSpy("loadData");
      mockHost.hasChanges = jasmine
        .createSpy("hasChanges")
        .and.returnValue(true);
      mockHost.isNavigationApproved = false;
      mockHost.isReverting = false;
      mockHost.isSwitchingSelection = false;
      mockHost.router.url = "/track-editor?id=t1";
      mockHost.route.queryParamMap = of({
        get: (key: string) => (key === "id" ? "t1" : null),
      });

      TrackEditorPersistenceHelper.setupRouteSubscription(mockHost);
      expect(mockHost.loadData).not.toHaveBeenCalled();
    });
  });
});
