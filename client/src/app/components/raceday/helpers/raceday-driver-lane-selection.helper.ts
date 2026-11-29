import { RaceState } from "@app/proto/antigravity";

export class RacedayDriverLaneSelectionHelper {
  public static checkDriverLaneSelection(host: any): void {
    if (
      host.isDriverView ||
      (typeof host.isUIEditorMode === "function" && host.isUIEditorMode())
    ) {
      return;
    }
    const race = host.race || host.raceService?.getRace();
    if (
      !race ||
      !race.driver_lane_selection ||
      race.driver_lane_selection === "NONE"
    ) {
      return;
    }
    const state = host.raceState;
    if (
      state !== RaceState.NOT_STARTED &&
      state !== undefined &&
      state !== null
    ) {
      return;
    }
    if (host.raceHasEnded) {
      return;
    }
    const currentHeat = host.heat || host.raceService?.getCurrentHeat();
    if (!currentHeat) {
      return;
    }
    if (
      typeof currentHeat.isStarted === "function"
        ? currentHeat.isStarted()
        : currentHeat.started
    ) {
      return;
    }
    if (host.router?.url && host.router.url.includes("/modify-heats")) {
      return;
    }

    const heatNum = currentHeat.heatNumber ?? currentHeat.heat_number ?? 1;
    const selection = race.driver_lane_selection;
    const raceService = host.raceService;

    if (!raceService) {
      return;
    }

    let shouldOpen = false;

    if (selection === true) {
      shouldOpen = this.checkLaneChoiceEligibility(
        host,
        race,
        currentHeat,
        heatNum,
        raceService,
      );
    } else {
      shouldOpen = this.checkLegacyLaneSelectionEligibility(
        host,
        race,
        currentHeat,
        heatNum,
        selection,
        raceService,
      );
    }

    if (shouldOpen) {
      const currentUrl = host.router?.url || "/raceday";
      const returnUrl = currentUrl.split("?")[0];
      host.router.navigate(["/modify-heats"], {
        queryParams: { returnUrl, laneChoice: "true" },
      });
    }
  }

  private static checkLaneChoiceEligibility(
    host: any,
    race: any,
    currentHeat: any,
    heatNum: number,
    raceService: any,
  ): boolean {
    const heats =
      host.heats && host.heats.length > 0
        ? host.heats
        : raceService.getHeats() || [];

    const groupNum = currentHeat.group ?? 0;
    const isStepUpRace =
      (race.step_up || 0) > 0 ||
      heats.some((h: any) => (h.step || 0) > 1 || Boolean(h.isStepUpBoundary));
    const isGroupRace = Boolean(race.group_options?.enabled);

    let setKey = "race";
    let isFirstInSet = false;

    if (isStepUpRace) {
      const { isFirst, stepNum } = this.evaluateStepStartEligibility(
        currentHeat,
        heats,
        heatNum,
      );
      isFirstInSet = isFirst;
      setKey = `step-${stepNum}-group-${groupNum}`;
    } else if (isGroupRace) {
      const firstHeatInGroup = heats.find(
        (h: any) => (h.group ?? 0) === groupNum,
      );
      const firstId =
        firstHeatInGroup?.objectId || firstHeatInGroup?.heatNumber;
      const currentId = currentHeat.objectId || currentHeat.heatNumber;
      isFirstInSet = firstId === currentId;
      setKey = `group-${groupNum}`;
    } else {
      isFirstInSet = heatNum === 1;
      setKey = "race";
    }

    if (isFirstInSet && !raceService.hasOpenedLaneChoice(setKey)) {
      raceService.recordLaneChoiceOpened(setKey);
      return true;
    }
    return false;
  }

  private static checkLegacyLaneSelectionEligibility(
    host: any,
    race: any,
    currentHeat: any,
    heatNum: number,
    selection: any,
    raceService: any,
  ): boolean {
    if (selection === "RACE_START") {
      if (heatNum === 1 && !raceService.hasOpenedLaneSelection("RACE_START")) {
        raceService.recordLaneSelectionOpened("RACE_START");
        return true;
      }
    } else if (selection === "HEAT_START") {
      if (!raceService.hasOpenedLaneSelection("HEAT_START", heatNum)) {
        raceService.recordLaneSelectionOpened("HEAT_START", heatNum);
        return true;
      }
    } else if (selection === "STEP_START") {
      const stepUp = race.step_up || 0;
      if (stepUp > 0) {
        const heats =
          host.heats && host.heats.length > 0
            ? host.heats
            : raceService.getHeats() || [];
        const { isFirst, stepNum } = this.evaluateStepStartEligibility(
          currentHeat,
          heats,
          heatNum,
        );
        if (
          isFirst &&
          !raceService.hasOpenedLaneSelection("STEP_START", stepNum)
        ) {
          raceService.recordLaneSelectionOpened("STEP_START", stepNum);
          return true;
        }
      }
    }
    return false;
  }

  public static evaluateStepStartEligibility(
    currentHeat: any,
    heats: any[],
    heatNum: number,
  ): { isFirst: boolean; stepNum: number } {
    const group = currentHeat.group || 0;
    const sameGroupHeats = heats.filter((h: any) => (h.group || 0) === group);
    const heatIndex = sameGroupHeats.findIndex(
      (h: any) =>
        (h.objectId &&
          currentHeat.objectId &&
          h.objectId === currentHeat.objectId) ||
        h.heatNumber === heatNum,
    );
    const prevHeat = heatIndex > 0 ? sameGroupHeats[heatIndex - 1] : undefined;
    const isFirst =
      heatIndex === -1 ||
      heatIndex === 0 ||
      (heatIndex > 0 &&
        (Boolean(prevHeat?.isStepUpBoundary) ||
          (currentHeat.step != null &&
            prevHeat?.step != null &&
            currentHeat.step > prevHeat.step)));

    let stepNum = currentHeat.step || 0;
    if (stepNum <= 0) {
      if (heatIndex <= 0) {
        stepNum = 1;
      } else {
        const boundaries = sameGroupHeats
          .slice(0, heatIndex)
          .filter(
            (h: any) => (h.group || 0) === group && h.isStepUpBoundary,
          ).length;
        stepNum = boundaries + 1;
      }
    }
    return { isFirst, stepNum };
  }
}
