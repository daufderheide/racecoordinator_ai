import { of, Subject, throwError } from "rxjs";

import {
  RaceEditorPersistenceHelper,
  RacePersistenceHost,
} from "./race-editor-persistence.helper";

describe("RaceEditorPersistenceHelper", () => {
  let mockHost: RacePersistenceHost;

  beforeEach(() => {
    mockHost = {
      showEmpty: jasmine.createSpy("showEmpty"),
      editingRace: {
        entity_id: "r1",
        name: "GP Race",
        layout_id: "l1",
        track_entity_id: "tr1",
      },
      selectedRace: null,
      selectedRaceId: "r1",
      originalRace: null,
      allRaces: [
        { entity_id: "r1", name: "GP Race" },
        { entity_id: "r2", name: "Indy 500" },
      ],
      races: [
        { entity_id: "r1", name: "GP Race" },
        { entity_id: "r2", name: "Indy 500" },
      ],
      tracks: [{ entity_id: "tr1", name: "Track 1" }] as any,
      layouts: [{ entity_id: "l1", name: "Layout 1" }] as any,
      isEditMode: false,
      isPreservingEditModeOnNavigation: false,
      transitionToReadOnlyOnSave: false,
      isSaving: false,
      isAutoSaving: false,
      isLoading: false,
      driverCount: 4,
      defaultRaceName: "GP Race",
      navigateBackOnSave: false,
      subscriptions: [],
      undoManager: {
        resetTracking: jasmine.createSpy("resetTracking"),
        initialize: jasmine.createSpy("initialize"),
      } as any,
      lifecycle: {
        scheduleAutoSave: jasmine
          .createSpy("scheduleAutoSave")
          .and.callFake((fn: any) => fn()),
      } as any,
      dataService: {
        createRace: jasmine
          .createSpy("createRace")
          .and.returnValue(of({ entity_id: "r3", name: "Created Race" })),
        copyRace: jasmine
          .createSpy("copyRace")
          .and.returnValue(of({ entity_id: "r4", name: "Copied Race" })),
        updateRace: jasmine
          .createSpy("updateRace")
          .and.returnValue(of({ entity_id: "r1", name: "Updated Race" })),
        deleteRace: jasmine
          .createSpy("deleteRace")
          .and.returnValue(of({ success: true })),
        getRaces: jasmine.createSpy("getRaces").and.returnValue(
          of([
            { entity_id: "r1", name: "GP Race" },
            { entity_id: "r2", name: "Indy 500" },
          ]),
        ),
      } as any,
      navigationService: {
        setLastEditedId: jasmine.createSpy("setLastEditedId"),
      } as any,
      translationService: {
        translate: jasmine
          .createSpy("translate")
          .and.callFake((k: string) => k),
      } as any,
      logger: {
        debug: jasmine.createSpy("debug"),
        error: jasmine.createSpy("error"),
      } as any,
      router: {
        navigate: jasmine.createSpy("navigate"),
        createUrlTree: jasmine.createSpy("createUrlTree"),
        serializeUrl: jasmine.createSpy("serializeUrl").and.returnValue("/url"),
      } as any,
      route: {
        snapshot: {
          queryParamMap: {
            get: jasmine.createSpy("get").and.returnValue(null),
          },
        },
      } as any,
      location: {
        replaceState: jasmine.createSpy("replaceState"),
      } as any,
      cdr: {
        detectChanges: jasmine.createSpy("detectChanges"),
      } as any,
      isNavigationApproved: false,
      showDeleteConfirm: false,
      isRotationInvalid: false,
      updateRaceSelectItems: jasmine.createSpy("updateRaceSelectItems"),
      loadHeats: jasmine.createSpy("loadHeats"),
      selectRace: jasmine.createSpy("selectRace"),
      syncSelectedCustomRotationAsset: jasmine.createSpy(
        "syncSelectedCustomRotationAsset",
      ),
      syncSequenceTextFromModel: jasmine.createSpy("syncSequenceTextFromModel"),
      focusNameInput: jasmine.createSpy("focusNameInput"),
      onBack: jasmine.createSpy("onBack"),
      showError: jasmine.createSpy("showError"),
      isDirtyState: jasmine.createSpy("isDirtyState").and.returnValue(true),
      getDefaultLayoutId: jasmine
        .createSpy("getDefaultLayoutId")
        .and.returnValue("l1"),
      enforceFuelRules: jasmine.createSpy("enforceFuelRules"),
      syncHeatPositionPoints: jasmine.createSpy("syncHeatPositionPoints"),
      isNameDuplicate: jasmine
        .createSpy("isNameDuplicate")
        .and.callFake(() =>
          RaceEditorPersistenceHelper.isNameDuplicate(
            mockHost.editingRace,
            mockHost.races,
          ),
        ),
    };
  });

  describe("Validation and Naming", () => {
    it("should detect duplicate names correctly", () => {
      expect(
        RaceEditorPersistenceHelper.isNameDuplicate(
          mockHost.editingRace,
          mockHost.races,
        ),
      ).toBeFalse();

      const dupRace = { entity_id: "new", name: "GP Race" };
      expect(
        RaceEditorPersistenceHelper.isNameDuplicate(dupRace, mockHost.races),
      ).toBeTrue();
    });

    it("should generate unique race names with and without forced suffix", () => {
      const name1 = RaceEditorPersistenceHelper.generateUniqueName(
        "GP Race",
        mockHost.allRaces,
        false,
      );
      expect(name1).toBe("GP Race_1");

      const name2 = RaceEditorPersistenceHelper.generateUniqueName(
        "Unique Race",
        mockHost.allRaces,
        false,
      );
      expect(name2).toBe("Unique Race");

      const name3 = RaceEditorPersistenceHelper.generateUniqueName(
        "Unique Race",
        mockHost.allRaces,
        true,
      );
      expect(name3).toBe("Unique Race_1");
    });

    it("should determine canSaveAsNew correctly", () => {
      expect(
        RaceEditorPersistenceHelper.canSaveAsNew(mockHost.editingRace),
      ).toBeTrue();
      expect(
        RaceEditorPersistenceHelper.canSaveAsNew({ name: "", layout_id: "l1" }),
      ).toBeFalse();
      expect(
        RaceEditorPersistenceHelper.canSaveAsNew({
          name: "Test",
          layout_id: "",
        }),
      ).toBeFalse();
    });

    it("should determine canUpdate and update tooltip", () => {
      expect(RaceEditorPersistenceHelper.canUpdate(mockHost)).toBeTrue();
      expect(RaceEditorPersistenceHelper.getUpdateTooltip(mockHost)).toBe("");

      (mockHost.isDirtyState as jasmine.Spy).and.returnValue(false);
      expect(RaceEditorPersistenceHelper.canUpdate(mockHost)).toBeFalse();
      expect(RaceEditorPersistenceHelper.getUpdateTooltip(mockHost)).toBe(
        "RE_TOOLTIP_NO_CHANGES",
      );

      (mockHost.isDirtyState as jasmine.Spy).and.returnValue(true);
      mockHost.editingRace.name = "Indy 500";
      expect(RaceEditorPersistenceHelper.getUpdateTooltip(mockHost)).toBe(
        "RE_TOOLTIP_NAME_EXISTS",
      );

      mockHost.editingRace.name = "Valid Race";
      mockHost.isRotationInvalid = true;
      expect(RaceEditorPersistenceHelper.getUpdateTooltip(mockHost)).toBe(
        "RE_TOOLTIP_INVALID_ROTATION",
      );
    });
  });

  describe("startNewRace", () => {
    it("should create default template and call createRace", () => {
      RaceEditorPersistenceHelper.startNewRace(mockHost);
      expect(mockHost.dataService.createRace).toHaveBeenCalled();
      expect(mockHost.navigationService.setLastEditedId).toHaveBeenCalledWith(
        "race",
        "r3",
      );
      expect(mockHost.isEditMode).toBeTrue();
      expect(mockHost.router.navigate).toHaveBeenCalled();
    });

    it("should handle createRace error gracefully", () => {
      (mockHost.dataService.createRace as jasmine.Spy).and.returnValue(
        throwError(() => new Error("Creation error")),
      );
      RaceEditorPersistenceHelper.startNewRace(mockHost);
      expect(mockHost.isSaving).toBeFalse();
      expect(mockHost.logger.error).toHaveBeenCalled();
    });
  });

  describe("deleteRace and onConfirmDelete", () => {
    it("should set showDeleteConfirm to true on deleteRace", () => {
      RaceEditorPersistenceHelper.deleteRace(mockHost);
      expect(mockHost.showDeleteConfirm).toBeTrue();
    });

    it("should delete race and select next on confirmation", () => {
      RaceEditorPersistenceHelper.onConfirmDelete(mockHost);
      expect(mockHost.dataService.deleteRace).toHaveBeenCalledWith("r1");
      expect(mockHost.selectRace).toHaveBeenCalledWith(
        jasmine.objectContaining({ entity_id: "r2" }),
      );
    });

    it("should show the empty screen if no other races remain after delete", () => {
      mockHost.allRaces = [{ entity_id: "r1", name: "GP Race" }];
      RaceEditorPersistenceHelper.onConfirmDelete(mockHost);
      expect(mockHost.dataService.deleteRace).toHaveBeenCalledWith("r1");
      expect(mockHost.dataService.createRace).not.toHaveBeenCalled();
      expect(mockHost.showEmpty).toHaveBeenCalled();
    });
  });

  describe("updateRace and autoSaveRace", () => {
    it("should save existing race updates", async () => {
      await RaceEditorPersistenceHelper.updateRace(mockHost, false);
      expect(mockHost.dataService.updateRace).toHaveBeenCalled();
      expect(mockHost.undoManager.resetTracking).toHaveBeenCalled();
    });

    it("should navigate back if navigateBackOnSave is true", async () => {
      mockHost.navigateBackOnSave = true;
      await RaceEditorPersistenceHelper.updateRace(mockHost, false);
      expect(mockHost.onBack).toHaveBeenCalled();
    });

    it("should trigger autoSaveRace via lifecycle scheduleAutoSave", async () => {
      await RaceEditorPersistenceHelper.autoSaveRace(mockHost);
      expect(mockHost.lifecycle.scheduleAutoSave).toHaveBeenCalled();
    });

    it("should return false for canUpdate if race is read-only", () => {
      mockHost.editingRace.compatibility = { is_read_only: true } as any;
      expect(RaceEditorPersistenceHelper.canUpdate(mockHost)).toBeFalse();
    });
  });

  describe("edits made while a save is in flight (#1195)", () => {
    let first: Subject<any>;
    let second: Subject<any>;
    const sentWarmups = () =>
      (mockHost.dataService.updateRace as jasmine.Spy).calls
        .allArgs()
        .map(([, payload]) => payload.auto_start_warmup_time);

    beforeEach(() => {
      first = new Subject<any>();
      second = new Subject<any>();
      (mockHost.dataService.updateRace as jasmine.Spy).and.returnValues(
        first,
        second,
      );
      mockHost.isEditMode = true;
      mockHost.editingRace.auto_start_time = 60;
      mockHost.editingRace.auto_start_warmup_time = 1;
    });

    const finish = (s: Subject<any>) => {
      s.next({ entity_id: "r1" });
      s.complete();
    };

    it("saves the digit typed during an auto-save instead of dropping it", () => {
      RaceEditorPersistenceHelper.updateRace(mockHost, true); // "1" sent
      mockHost.editingRace.auto_start_warmup_time = 10; // "0" typed
      RaceEditorPersistenceHelper.updateRace(mockHost, true); // dropped: saving
      expect(sentWarmups()).toEqual([1]);

      finish(first);
      expect(sentWarmups()).toEqual([1, 10]);
      finish(second);
      expect(mockHost.isSaving).toBeFalse();
      expect(mockHost.originalRace.auto_start_warmup_time).toBe(10);
    });

    it("marks only what was sent as saved while newer edits are pending", () => {
      RaceEditorPersistenceHelper.updateRace(mockHost, true);
      mockHost.editingRace.auto_start_warmup_time = 10;
      finish(first);

      // Between the two saves, the tracked state is what the server has.
      expect(mockHost.originalRace.auto_start_warmup_time).toBe(1);
      expect(mockHost.selectedRace.auto_start_warmup_time).toBe(1);
      expect(
        (mockHost.undoManager.resetTracking as jasmine.Spy).calls.mostRecent()
          .args[0].auto_start_warmup_time,
      ).toBe(1);
      expect(
        mockHost.allRaces.find((r) => r.entity_id === "r1")
          .auto_start_warmup_time,
      ).toBe(1);
      // The editor itself keeps the newer value.
      expect(mockHost.editingRace.auto_start_warmup_time).toBe(10);
    });

    it("leaving edit mode during an auto-save stores the latest edits first", () => {
      RaceEditorPersistenceHelper.updateRace(mockHost, true);
      mockHost.editingRace.auto_start_warmup_time = 10;
      mockHost.transitionToReadOnlyOnSave = true; // "leave edit mode" clicked

      finish(first);
      expect(mockHost.isEditMode).toBeTrue(); // not yet: 10 isn't stored
      expect(sentWarmups()).toEqual([1, 10]);

      finish(second);
      expect(mockHost.isEditMode).toBeFalse();
      expect(mockHost.transitionToReadOnlyOnSave).toBeFalse();
    });

    it("saves only once when nothing changed during the save", () => {
      mockHost.transitionToReadOnlyOnSave = true;
      RaceEditorPersistenceHelper.updateRace(mockHost, true);
      finish(first);
      expect(sentWarmups()).toEqual([1]);
      expect(mockHost.isEditMode).toBeFalse();
      expect(mockHost.originalRace.auto_start_warmup_time).toBe(1);
    });

    it("navigates back only after the follow-up save", () => {
      mockHost.navigateBackOnSave = true;
      RaceEditorPersistenceHelper.updateRace(mockHost, false);
      mockHost.editingRace.auto_start_warmup_time = 10;
      finish(first);
      expect(mockHost.onBack).not.toHaveBeenCalled();
      finish(second);
      expect(mockHost.onBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("saveAsNew", () => {
    it("should create a copy of race with new unique name", () => {
      RaceEditorPersistenceHelper.saveAsNew(mockHost);
      expect(mockHost.dataService.createRace).toHaveBeenCalledWith(
        jasmine.objectContaining({ name: "GP Race_1" }),
      );
    });

    it("should invoke dataService.copyRace if editing race is read-only", () => {
      mockHost.editingRace.compatibility = { is_read_only: true } as any;
      RaceEditorPersistenceHelper.saveAsNew(mockHost);
      expect(mockHost.dataService.copyRace).toHaveBeenCalledWith("r1");
      expect(mockHost.editingRace.entity_id).toBe("r4");
      expect(mockHost.isEditMode).toBeTrue();
    });

    it("should preserve driver_lane_selection, cars_stay_in_lanes, and practice when saving as new", () => {
      mockHost.editingRace = {
        entity_id: "r1",
        name: "Original Race",
        layout_id: "l1",
        driver_lane_selection: true,
        cars_stay_in_lanes: true,
        practice: true,
        step_up: 2,
      };
      (mockHost.dataService.createRace as jasmine.Spy).and.callFake(
        (payload: any) => of({ entity_id: "r_copy", ...payload }),
      );

      RaceEditorPersistenceHelper.saveAsNew(mockHost);

      expect(mockHost.editingRace.entity_id).toBe("r_copy");
      expect(mockHost.editingRace.driver_lane_selection).toBeTrue();
      expect(mockHost.editingRace.cars_stay_in_lanes).toBeTrue();
      expect(mockHost.editingRace.practice).toBeTrue();
      expect(mockHost.editingRace.step_up).toBe(2);
      expect(mockHost.originalRace.driver_lane_selection).toBeTrue();
      expect(mockHost.selectedRace.driver_lane_selection).toBeTrue();
      expect(mockHost.syncSelectedCustomRotationAsset).toHaveBeenCalled();
      expect(mockHost.syncSequenceTextFromModel).toHaveBeenCalled();
    });

    it("should preserve driver_lane_selection and normalize when copying incompatible race", () => {
      mockHost.editingRace = {
        entity_id: "r1",
        name: "Incompatible Race",
        layout_id: "l1",
        driver_lane_selection: true,
        cars_stay_in_lanes: true,
        compatibility: { is_read_only: true },
      };
      (mockHost.dataService.copyRace as jasmine.Spy).and.returnValue(
        of({
          entity_id: "r_compat_copy",
          name: "Incompatible Race (Copy)",
          driver_lane_selection: true,
          cars_stay_in_lanes: true,
        }),
      );

      RaceEditorPersistenceHelper.saveAsNew(mockHost);

      expect(mockHost.dataService.copyRace).toHaveBeenCalledWith("r1");
      expect(mockHost.editingRace.entity_id).toBe("r_compat_copy");
      expect(mockHost.editingRace.driver_lane_selection).toBeTrue();
      expect(mockHost.editingRace.cars_stay_in_lanes).toBeTrue();
      expect(mockHost.syncSelectedCustomRotationAsset).toHaveBeenCalled();
      expect(mockHost.syncSequenceTextFromModel).toHaveBeenCalled();
    });
  });

  describe("loadRaces and loadRace", () => {
    it("should load races and update select items", () => {
      RaceEditorPersistenceHelper.loadRaces(mockHost);
      expect(mockHost.dataService.getRaces).toHaveBeenCalled();
      expect(mockHost.allRaces.length).toBe(2);
      expect(mockHost.updateRaceSelectItems).toHaveBeenCalled();
    });

    it("should load race by id and select it", () => {
      RaceEditorPersistenceHelper.loadRace(mockHost, "r2");
      expect(mockHost.selectRace).toHaveBeenCalledWith(
        jasmine.objectContaining({ entity_id: "r2" }),
      );
    });

    it("should select race and initialize undoManager and enforce fuel rules", () => {
      mockHost.driverCount = 4;
      mockHost.isPreservingEditModeOnNavigation = true;
      const race = { entity_id: "r10", name: "New Race" };
      RaceEditorPersistenceHelper.selectRace(mockHost, race);
      expect(mockHost.selectedRace).toBe(race);
      expect(mockHost.selectedRaceId).toBe("r10");
      expect(mockHost.undoManager.initialize).toHaveBeenCalled();
      expect(mockHost.enforceFuelRules).toHaveBeenCalled();
      expect(mockHost.syncHeatPositionPoints).toHaveBeenCalled();
      expect(mockHost.syncSelectedCustomRotationAsset).toHaveBeenCalled();
      expect(mockHost.loadHeats).toHaveBeenCalled();
      expect(mockHost.syncSequenceTextFromModel).toHaveBeenCalled();
      expect(mockHost.isEditMode).toBeTrue();
      expect(mockHost.focusNameInput).toHaveBeenCalled();
      expect(mockHost.cdr.detectChanges).toHaveBeenCalled();
    });

    it("should force isEditMode to false when selecting a read-only race", () => {
      mockHost.isPreservingEditModeOnNavigation = true;
      const race = {
        entity_id: "r10",
        name: "Read-Only Race",
        compatibility: { is_read_only: true },
      };
      RaceEditorPersistenceHelper.selectRace(mockHost, race);
      expect(mockHost.isEditMode).toBeFalse();
    });
  });
});
