import { RaceState } from "@app/proto/antigravity";

import { RacedayDriverLaneSelectionHelper } from "./raceday-driver-lane-selection.helper";

describe("RacedayDriverLaneSelectionHelper", () => {
  let mockHost: any;
  let mockRaceService: any;

  beforeEach(() => {
    mockRaceService = {
      getRace: jasmine.createSpy("getRace").and.returnValue({
        driver_lane_selection: true,
      }),
      getCurrentHeat: jasmine.createSpy("getCurrentHeat").and.returnValue({
        heatNumber: 1,
        started: false,
        isStarted: () => false,
      }),
      getHeats: jasmine
        .createSpy("getHeats")
        .and.returnValue([
          { heatNumber: 1, objectId: "h1", group: 0, step: 1 },
        ]),
      hasOpenedLaneChoice: jasmine
        .createSpy("hasOpenedLaneChoice")
        .and.returnValue(false),
      recordLaneChoiceOpened: jasmine.createSpy("recordLaneChoiceOpened"),
      hasOpenedLaneSelection: jasmine
        .createSpy("hasOpenedLaneSelection")
        .and.returnValue(false),
      recordLaneSelectionOpened: jasmine.createSpy("recordLaneSelectionOpened"),
    };

    mockHost = {
      isDriverView: false,
      isUIEditorMode: () => false,
      race: {
        driver_lane_selection: true,
      },
      raceState: RaceState.NOT_STARTED,
      raceHasEnded: false,
      heat: {
        heatNumber: 1,
        started: false,
        isStarted: () => false,
      },
      heats: [{ heatNumber: 1, objectId: "h1", group: 0, step: 1 }],
      raceService: mockRaceService,
      router: {
        url: "/raceday",
        navigate: jasmine.createSpy("navigate"),
      },
    };
  });

  describe("checkDriverLaneSelection guards", () => {
    it("should return early if host is in driver view", () => {
      mockHost.isDriverView = true;
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if host is in UI editor mode", () => {
      mockHost.isUIEditorMode = () => true;
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if race has no driver lane selection", () => {
      mockHost.race.driver_lane_selection = false;
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if driver lane selection is NONE", () => {
      mockHost.race.driver_lane_selection = "NONE";
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if race state is already running", () => {
      mockHost.raceState = RaceState.RACING;
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if race has ended", () => {
      mockHost.raceHasEnded = true;
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if heat is already started", () => {
      mockHost.heat = {
        heatNumber: 1,
        started: true,
        isStarted: () => true,
      };
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should return early if already on modify-heats page", () => {
      mockHost.router.url = "/modify-heats?laneChoice=true";
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });
  });

  describe("standard race lane choice", () => {
    it("should navigate to modify heats with laneChoice=true on heat 1 when not yet opened", () => {
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneChoiceOpened).toHaveBeenCalledWith(
        "race",
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });

    it("should not open if already recorded as opened", () => {
      mockRaceService.hasOpenedLaneChoice.and.returnValue(true);
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });
  });

  describe("group race lane choice", () => {
    beforeEach(() => {
      mockHost.race.group_options = { enabled: true };
      mockHost.heats = [
        { heatNumber: 1, objectId: "h1", group: 0 },
        { heatNumber: 2, objectId: "h2", group: 1 },
      ];
    });

    it("should open on heat 1 for group-only races and not re-open on first heat of subsequent groups", () => {
      mockHost.heat = {
        heatNumber: 1,
        objectId: "h1",
        group: 0,
        started: false,
        isStarted: () => false,
      };
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneChoiceOpened).toHaveBeenCalledWith(
        "race",
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });

      mockHost.router.navigate.calls.reset();
      mockRaceService.recordLaneChoiceOpened.calls.reset();
      mockRaceService.hasOpenedLaneChoice.and.callFake(
        (key: string) => key === "race",
      );

      mockHost.heat = {
        heatNumber: 2,
        objectId: "h2",
        group: 1,
        started: false,
        isStarted: () => false,
      };
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneChoiceOpened).not.toHaveBeenCalled();
      expect(mockHost.router.navigate).not.toHaveBeenCalled();
    });

    it("should still open per group and step when race has step-ups enabled", () => {
      mockHost.race.step_up = 2;
      mockHost.heats = [
        {
          heatNumber: 1,
          objectId: "h1",
          group: 0,
          step: 1,
          isStepUpBoundary: true,
        },
        {
          heatNumber: 2,
          objectId: "h2",
          group: 1,
          step: 1,
          isStepUpBoundary: true,
        },
      ];
      mockHost.heat = {
        heatNumber: 2,
        objectId: "h2",
        group: 1,
        step: 1,
        started: false,
        isStarted: () => false,
      };
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneChoiceOpened).toHaveBeenCalledWith(
        "step-1-group-1",
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });
  });

  describe("step-up race lane choice", () => {
    beforeEach(() => {
      mockHost.race.step_up = 2;
      mockHost.heats = [
        {
          heatNumber: 1,
          objectId: "h1",
          group: 0,
          step: 1,
          isStepUpBoundary: true,
        },
        {
          heatNumber: 2,
          objectId: "h2",
          group: 0,
          step: 2,
          isStepUpBoundary: false,
        },
      ];
    });

    it("should open for start of step 2", () => {
      mockHost.heat = {
        heatNumber: 2,
        objectId: "h2",
        group: 0,
        step: 2,
        started: false,
        isStarted: () => false,
      };
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneChoiceOpened).toHaveBeenCalledWith(
        "step-2-group-0",
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });
  });

  describe("legacy string options fallback", () => {
    it("should handle RACE_START", () => {
      mockHost.race.driver_lane_selection = "RACE_START";
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneSelectionOpened).toHaveBeenCalledWith(
        "RACE_START",
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });

    it("should handle HEAT_START", () => {
      mockHost.race.driver_lane_selection = "HEAT_START";
      mockHost.heat.heatNumber = 3;
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneSelectionOpened).toHaveBeenCalledWith(
        "HEAT_START",
        3,
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });

    it("should handle STEP_START", () => {
      mockHost.race.driver_lane_selection = "STEP_START";
      mockHost.race.step_up = 2;
      mockHost.heats = [
        {
          heatNumber: 1,
          objectId: "h1",
          group: 0,
          step: 1,
          isStepUpBoundary: true,
        },
        {
          heatNumber: 2,
          objectId: "h2",
          group: 0,
          step: 2,
          isStepUpBoundary: false,
        },
      ];
      mockHost.heat = {
        heatNumber: 2,
        objectId: "h2",
        group: 0,
        step: 2,
        started: false,
        isStarted: () => false,
      };
      RacedayDriverLaneSelectionHelper.checkDriverLaneSelection(mockHost);
      expect(mockRaceService.recordLaneSelectionOpened).toHaveBeenCalledWith(
        "STEP_START",
        2,
      );
      expect(mockHost.router.navigate).toHaveBeenCalledWith(["/modify-heats"], {
        queryParams: { returnUrl: "/raceday", laneChoice: "true" },
      });
    });
  });

  describe("evaluateStepStartEligibility", () => {
    it("should identify heat 1 as step 1 first heat", () => {
      const heats = [{ heatNumber: 1, objectId: "h1", group: 0, step: 1 }];
      const result =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 1, objectId: "h1", group: 0, step: 1 },
          heats,
          1,
        );
      expect(result.isFirst).toBeTrue();
      expect(result.stepNum).toBe(1);
    });

    it("should identify step boundary transitions", () => {
      const heats = [
        {
          heatNumber: 1,
          objectId: "h1",
          group: 0,
          step: 1,
          isStepUpBoundary: true,
        },
        {
          heatNumber: 2,
          objectId: "h2",
          group: 0,
          step: 2,
          isStepUpBoundary: false,
        },
      ];
      const result =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 2, objectId: "h2", group: 0, step: 2 },
          heats,
          2,
        );
      expect(result.isFirst).toBeTrue();
      expect(result.stepNum).toBe(2);
    });

    it("should identify first heat of step 1 for group 2 in an interleaved race", () => {
      const heats = [
        { heatNumber: 1, objectId: "h1", group: 0, step: 1 },
        { heatNumber: 2, objectId: "h2", group: 1, step: 1 },
        { heatNumber: 3, objectId: "h3", group: 0, step: 1 },
        { heatNumber: 4, objectId: "h4", group: 1, step: 1 },
      ];
      const resultG1 =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 1, objectId: "h1", group: 0, step: 1 },
          heats,
          1,
        );
      expect(resultG1.isFirst).toBeTrue();
      expect(resultG1.stepNum).toBe(1);

      const resultG2 =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 2, objectId: "h2", group: 1, step: 1 },
          heats,
          2,
        );
      expect(resultG2.isFirst).toBeTrue();
      expect(resultG2.stepNum).toBe(1);

      const resultG1NonFirst =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 3, objectId: "h3", group: 0, step: 1 },
          heats,
          3,
        );
      expect(resultG1NonFirst.isFirst).toBeFalse();
    });

    it("should identify step boundary transitions in interleaved groups", () => {
      const heats = [
        {
          heatNumber: 1,
          objectId: "h1",
          group: 0,
          step: 1,
          isStepUpBoundary: true,
        },
        {
          heatNumber: 2,
          objectId: "h2",
          group: 1,
          step: 1,
          isStepUpBoundary: true,
        },
        {
          heatNumber: 3,
          objectId: "h3",
          group: 0,
          step: 2,
          isStepUpBoundary: false,
        },
        {
          heatNumber: 4,
          objectId: "h4",
          group: 1,
          step: 2,
          isStepUpBoundary: false,
        },
      ];
      const resultG1Step2 =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 3, objectId: "h3", group: 0, step: 2 },
          heats,
          3,
        );
      expect(resultG1Step2.isFirst).toBeTrue();
      expect(resultG1Step2.stepNum).toBe(2);

      const resultG2Step2 =
        RacedayDriverLaneSelectionHelper.evaluateStepStartEligibility(
          { heatNumber: 4, objectId: "h4", group: 1, step: 2 },
          heats,
          4,
        );
      expect(resultG2Step2.isFirst).toBeTrue();
      expect(resultG2Step2.stepNum).toBe(2);
    });
  });
});
