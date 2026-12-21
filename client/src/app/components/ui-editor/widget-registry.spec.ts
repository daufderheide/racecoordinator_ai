import { WIDGET_REGISTRY } from "./widget-registry";

describe("WIDGET_REGISTRY", () => {
  it("should have registry entries for all known widgets", () => {
    const keys = Object.keys(WIDGET_REGISTRY);
    expect(keys.length).toBeGreaterThan(15);
    expect(keys).toContain("leaderboard");
    expect(keys).toContain("records");
    expect(keys).toContain("timer");
    expect(keys).toContain("clock");
    expect(keys).toContain("image");
    expect(keys).toContain("grid");
    expect(keys).toContain("lane-view");
    expect(keys).toContain("lane-column");
    expect(keys).toContain("drift-indicator");
    expect(keys).toContain("min-lap-time-indicator");
    expect(keys).toContain("false-start-indicator");
    expect(keys).toContain("last-lap-time-indicator");
    expect(keys).toContain("overall-last-lap-time-indicator");
    expect(keys).toContain("step-up-status");
    expect(keys).toContain("on-deck");
    expect(keys).toContain("next-heat");
    expect(keys).toContain("heat-list");
    expect(keys).toContain("group-leaderboard");
    expect(keys).toContain("heat-info");
    expect(keys).toContain("race-name");
    expect(keys).toContain("event-name");
    expect(keys).toContain("season-name");
    expect(keys).toContain("season-leaderboard");
    expect(keys).toContain("season-race-leaderboard");
    expect(keys).toContain("track-name");
    expect(keys).toContain("menu-bar");
    expect(keys).toContain("action-start-resume");
    expect(keys).toContain("action-pause");
    expect(keys).toContain("action-next-heat");
    expect(keys).toContain("action-restart-heat");
    expect(keys).toContain("action-defer-heat");
    expect(keys).toContain("action-skip-heat");
    expect(keys).toContain("action-skip-race");
    expect(keys).toContain("action-race-again");
    expect(keys).toContain("action-add-lap");
    expect(keys).toContain("action-modify-heats");
    expect(keys).toContain("action-export-pdf");
    expect(keys).toContain("action-export-csv");
    expect(keys).toContain("action-export-xls");
    expect(keys).toContain("action-open-heat-results");
    expect(keys).toContain("action-open-race-results");
    expect(keys).toContain("action-open-season-results");
    expect(keys).toContain("action-open-prediction-results");
    expect(keys).toContain("action-open-elo-rankings");
    expect(keys).toContain("action-open-driver-results");
    expect(keys).toContain("action-open-elo-explorer");
    expect(keys).toContain("action-open-trajectory");
    expect(keys).toContain("action-refresh-elo");
    expect(keys).toContain("action-refresh-predictions");
    expect(keys).toContain("action-master-power-on");
    expect(keys).toContain("action-master-power-off");
    expect(keys).toContain("action-back");
    expect(keys).toContain("action-forward");
    expect(keys).toContain("action-close");
    expect(keys).toContain("race-line-graph");
    expect(keys).toContain("lap-bar-chart");
    expect(keys).toContain("lap-history-list");
    expect(keys).toContain("elo-history-graph");
    expect(keys).toContain("heat-selector");
    expect(keys).toContain("elo-filter-bar");
    expect(keys).toContain("status-banner");
    expect(keys).toContain("season-race-breakdown");
    expect(keys).toContain("season-summary-header");
    expect(keys).toContain("elo-matchups");
    expect(keys).toContain("elo-table");
    expect(keys).toContain("prediction-table");
    expect(keys).toContain("track-records");
    expect(keys).toContain("heat-expanders");
    expect(keys).toContain("driver-profile");
    expect(keys).toContain("driver-stats");
    expect(keys).toContain("driver-overall-standing");
    expect(keys).toContain("driver-heat-participations");
  });

  it("should generate valid default settings for every registered widget", () => {
    for (const [widgetType, entry] of Object.entries(WIDGET_REGISTRY)) {
      if (entry.defaultSettings) {
        const settings = entry.defaultSettings();
        expect(settings).toBeDefined(
          `Expected defaultSettings for ${widgetType}`,
        );
        expect(typeof settings).toBe("object");
      }
    }
  });

  it("should generate specific settings for complex widgets", () => {
    const laneViewSettings = WIDGET_REGISTRY["lane-view"].defaultSettings!();
    expect(laneViewSettings["isVertical"]).toBe(false);
    expect(laneViewSettings["dataFontSize"]).toBe(54);
    expect(laneViewSettings["lastLapsCount"]).toBe(5);

    const leaderboardSettings =
      WIDGET_REGISTRY["leaderboard"].defaultSettings!();
    expect(leaderboardSettings["decimalPlaces"]).toBe(3);
    expect(leaderboardSettings["backgroundColor"]).toBe("");

    const driftSettings = WIDGET_REGISTRY["drift-indicator"].defaultSettings!();
    expect(driftSettings["columnKey"]).toBe("driftIndicator");
    expect(driftSettings["displayMode"]).toBe("text");
    expect(driftSettings["driftText"]).toBe("Drift");
    expect(driftSettings["backgroundColor"]).toBe("#ef4444");
    expect(driftSettings["textColor"]).toBe("#ffffff");

    const minLapSettings =
      WIDGET_REGISTRY["min-lap-time-indicator"].defaultSettings!();
    expect(minLapSettings["columnKey"]).toBe("minLapTimeIndicator");
    expect(minLapSettings["displayMode"]).toBe("text");
    expect(minLapSettings["minLapTimeText"]).toBe("Min Lap");
    expect(minLapSettings["backgroundColor"]).toBe("#ef4444");
    expect(minLapSettings["textColor"]).toBe("#ffffff");

    const falseStartSettings =
      WIDGET_REGISTRY["false-start-indicator"].defaultSettings!();
    expect(falseStartSettings["columnKey"]).toBe("falseStartIndicator");
    expect(falseStartSettings["displayMode"]).toBe("text");
    expect(falseStartSettings["falseStartText"]).toBe("False Start");
    expect(falseStartSettings["backgroundColor"]).toBe("#ef4444");
    expect(falseStartSettings["textColor"]).toBe("#ffffff");

    const lastLapIndSettings =
      WIDGET_REGISTRY["last-lap-time-indicator"].defaultSettings!();
    expect(lastLapIndSettings["columnKey"]).toBe("lastLapTimeIndicator");
    expect(lastLapIndSettings["lastLapComparison"]).toBe("personal_avg");
    expect(lastLapIndSettings["lastLapArrowDirection"]).toBe("up_better");

    const overallLastLapIndSettings =
      WIDGET_REGISTRY["overall-last-lap-time-indicator"].defaultSettings!();
    expect(overallLastLapIndSettings["columnKey"]).toBe(
      "overallLastLapTimeIndicator",
    );
    expect(overallLastLapIndSettings["bindingMode"]).toBe("overallPosition");
    expect(overallLastLapIndSettings["lastLapComparison"]).toBe(
      "overall_personal_avg",
    );

    const actionSettings =
      WIDGET_REGISTRY["action-start-resume"].defaultSettings!();
    expect(actionSettings["fontSize"]).toBe(24);

    const recordsSettings = WIDGET_REGISTRY["records"].defaultSettings!();
    expect(recordsSettings["showRaceRecordLap"]).toBe(true);
    expect(recordsSettings["showRaceRecordScore"]).toBe(true);
    expect(recordsSettings["showCurrentRaceBest"]).toBe(true);
    expect(recordsSettings["showHeatBest"]).toBe(true);
    expect(recordsSettings["backgroundColor"]).toBe("");

    const heatInfoSettings = WIDGET_REGISTRY["heat-info"].defaultSettings!();
    expect(heatInfoSettings["showLabel"]).toBe(true);
    expect(heatInfoSettings["customLabel"]).toBe("");
    expect(heatInfoSettings["backgroundColor"]).toBe("");

    const raceNameSettings = WIDGET_REGISTRY["race-name"].defaultSettings!();
    expect(raceNameSettings["showLabel"]).toBe(true);
    expect(raceNameSettings["customLabel"]).toBe("");
    expect(raceNameSettings["backgroundColor"]).toBe("");

    const menuBarSettings = WIDGET_REGISTRY["menu-bar"].defaultSettings!();
    expect(menuBarSettings["showFile"]).toBe(true);
    expect(menuBarSettings["showRaceDirector"]).toBe(true);
    expect(menuBarSettings["showManage"]).toBe(true);
    expect(menuBarSettings["showOptions"]).toBe(true);
    expect(menuBarSettings["showWindows"]).toBe(true);
    expect(menuBarSettings["borderGlow"]).toBe(true);
    expect(menuBarSettings["showHelp"]).toBeUndefined();
    expect(menuBarSettings["backgroundColor"]).toBe("");

    const heatListSettings = WIDGET_REGISTRY["heat-list"].defaultSettings!();
    expect(heatListSettings["showHeader"]).toBe(true);
    expect(heatListSettings["autoScrollToCurrent"]).toBe(true);
    expect(heatListSettings["highlightCurrentHeat"]).toBe(true);
    expect(heatListSettings["scaleToWindow"]).toBe(false);
    expect(heatListSettings["heatColumns"]).toBe("auto");
    expect(heatListSettings["laneColumns"]).toBe("auto");
    expect(heatListSettings["heatNumberFontSize"]).toBe(14);
    expect(heatListSettings["laneFontSize"]).toBe(12);
    expect(heatListSettings["showCurrentHeatFlag"]).toBe(true);
    expect(heatListSettings["showCurrentHeatTime"]).toBe(true);
    expect(heatListSettings["activeHeatDisplay"]).toBe("summary_lane_colors");
    expect(heatListSettings["completedHeatsDisplay"]).toBe(
      "summary_lane_colors",
    );
    expect(heatListSettings["futureHeatsDisplay"]).toBe("lane_colors");
    expect(heatListSettings["showCompletedSummary"]).toBe(true);
    expect(heatListSettings["showActiveSummary"]).toBe(true);
    expect(heatListSettings["showFutureSummary"]).toBe(false);
    expect(heatListSettings["summaryShowPosition"]).toBe(true);
    expect(heatListSettings["summaryShowDriver"]).toBe(true);
    expect(heatListSettings["summaryShowLaps"]).toBe(true);
    expect(heatListSettings["summaryShowBestLap"]).toBe(true);
    expect(heatListSettings["summaryShowGap"]).toBe(false);
    expect(heatListSettings["summaryShowAverageLap"]).toBe(false);
    expect(heatListSettings["summaryShowMedianLap"]).toBe(false);
    expect(heatListSettings["summaryLapDecimalPlaces"]).toBe("auto");
    expect(heatListSettings["summaryTimeDecimalPlaces"]).toBe(3);
    expect(heatListSettings["summaryUseLaneColors"]).toBe(true);

    const nextHeatSettings = WIDGET_REGISTRY["next-heat"].defaultSettings!();
    expect(nextHeatSettings["showTitle"]).toBe(true);
    expect(nextHeatSettings["customTitle"]).toBe("");
    expect(nextHeatSettings["titleFontSize"]).toBe(18);
    expect(nextHeatSettings["laneFontSize"]).toBe(16);
    expect(nextHeatSettings["backgroundColor"]).toBe("");
    expect(nextHeatSettings["alternatingRowContrast"]).toBe(0);

    const laneColumnSettings =
      WIDGET_REGISTRY["lane-column"].defaultSettings!();
    expect(laneColumnSettings["columnKey"]).toBe("lastLapTime");
    expect(laneColumnSettings["minFontSize"]).toBe(0);
    expect(laneColumnSettings["maxFontSize"]).toBe(60);
    expect(laneColumnSettings["bindingMode"]).toBe("lane");
    expect(laneColumnSettings["targetIndex"]).toBe(0);
    expect(laneColumnSettings["layoutOrientation"]).toBe("vertical");
    expect(laneColumnSettings["useLaneColors"]).toBe(true);
    expect(laneColumnSettings["backgroundColor"]).toBe("#000000");
    expect(laneColumnSettings["textColor"]).toBe("#ffffff");
    expect(laneColumnSettings["showBorder"]).toBe(true);
    expect(laneColumnSettings["borderRadius"]).toBe(8);
    expect(laneColumnSettings["insets"]).toEqual({});
    expect(laneColumnSettings["insetTimeDecimalPlaces"]).toBe(3);
    expect(laneColumnSettings["insetLapDecimalPlaces"]).toBe(2);
    expect(laneColumnSettings["timeDisplayFormat"]).toBe("dynamic");
    expect(laneColumnSettings["timeSubsecondMode"]).toBe("never");
    expect(laneColumnSettings["lastLapsCount"]).toBe(5);
    expect(laneColumnSettings["borderStyle"]).toBe("solid");
    expect(laneColumnSettings["lastLapsShowBorder"]).toBe(false);
    expect(laneColumnSettings["lastLapsBorderMode"]).toBe("separator");
    expect(laneColumnSettings["lastLapsBorderStyle"]).toBe("solid");
    expect(laneColumnSettings["lastLapsBorderMargin"]).toBe(0);
    expect(laneColumnSettings["lastLapsBestLapHighlight"]).toBe(true);
    expect(laneColumnSettings["lastLapsBestLapFontWeight"]).toBe("bold");
    expect(laneColumnSettings["lastLapsBestLapUnderline"]).toBe(false);
  });

  it("should configure timer default font size to 90 and include border settings", () => {
    const timerSettings = WIDGET_REGISTRY["timer"].defaultSettings!();
    expect(timerSettings["timeFontSize"]).toBe(90);
    expect(timerSettings["backgroundColor"]).toBe("");
    expect(timerSettings["showBorder"]).toBe(true);
    expect(timerSettings["borderStyle"]).toBe("solid");
    expect(timerSettings["borderColor"]).toBe("#dddddd");
    expect(timerSettings["borderWidth"]).toBe(2);
    expect(timerSettings["borderRadius"]).toBe(8);

    const clockSettings = WIDGET_REGISTRY["clock"].defaultSettings!();
    expect(clockSettings["clockMode"]).toBe("digital");
    expect(clockSettings["timezone"]).toBe("");
    expect(clockSettings["showSeconds"]).toBe(true);
    expect(clockSettings["showDate"]).toBe(false);
    expect(clockSettings["timeFontSize"]).toBe(64);
    expect(clockSettings["showBorder"]).toBe(true);
    expect(clockSettings["borderRadius"]).toBe(8);
  });

  it("should configure flag default settings with backgroundColor", () => {
    const flagSettings = WIDGET_REGISTRY["flag"].defaultSettings!();
    expect(flagSettings["displayMode"]).toBe("image");
    expect(flagSettings["backgroundColor"]).toBe("");
  });

  it("should supply border controls in default settings for all widgets with settings", () => {
    for (const [widgetType, entry] of Object.entries(WIDGET_REGISTRY)) {
      if (widgetType === "grid" || widgetType.startsWith("custom:")) continue;
      if (entry.defaultSettings) {
        const settings = entry.defaultSettings();
        expect(settings["showBorder"]).toBeDefined(
          `showBorder should be defined for ${widgetType}`,
        );
        expect(settings["borderStyle"]).toBeDefined(
          `borderStyle should be defined for ${widgetType}`,
        );
        expect(settings["borderWidth"]).toBeDefined(
          `borderWidth should be defined for ${widgetType}`,
        );
        expect(settings["borderRadius"]).toBeDefined(
          `borderRadius should be defined for ${widgetType}`,
        );
      }
    }
  });
});
