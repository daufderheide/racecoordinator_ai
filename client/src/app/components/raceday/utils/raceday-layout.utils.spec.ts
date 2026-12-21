import {
  AnchorPoint,
  ColumnDefinition,
} from "@app/components/raceday/column_definition";
import { LayoutConfig } from "@app/models/settings";

import { RacedayLayoutUtils } from "./raceday-layout.utils";

describe("RacedayLayoutUtils", () => {
  const mockColumns: ColumnDefinition[] = [
    new ColumnDefinition(
      "NAME",
      "driver.name",
      100,
      false,
      "start",
      10,
      AnchorPoint.CenterLeft,
    ),
    new ColumnDefinition(
      "LAP",
      "lapCount",
      150,
      false,
      "middle",
      8,
      AnchorPoint.CenterCenter,
    ),
    new ColumnDefinition(
      "LAST_LAP",
      "lastLapTime",
      200,
      false,
      "end",
      12,
      AnchorPoint.TopRight,
    ),
  ];

  it("should calculate column X coordinates correctly", () => {
    expect(RacedayLayoutUtils.getColumnX([], 0)).toBe(0);
    expect(RacedayLayoutUtils.getColumnX(mockColumns, 0)).toBe(0);
    expect(RacedayLayoutUtils.getColumnX(mockColumns, 1)).toBe(100);
    expect(RacedayLayoutUtils.getColumnX(mockColumns, 2)).toBe(250);
    expect(RacedayLayoutUtils.getColumnX(mockColumns, 3)).toBe(450);
  });

  it("should calculate column center X coordinates correctly", () => {
    expect(RacedayLayoutUtils.getColumnCenterX([], 0)).toBe(0);
    expect(RacedayLayoutUtils.getColumnCenterX(mockColumns, 0)).toBe(50);
    expect(RacedayLayoutUtils.getColumnCenterX(mockColumns, 1)).toBe(100 + 75);
    expect(RacedayLayoutUtils.getColumnCenterX(mockColumns, 2)).toBe(250 + 100);
  });

  it("should compute header, body, and row heights", () => {
    const layoutWithoutLaneView: LayoutConfig = {
      widgets: [{ widgetType: "timer", height: 100 } as any],
    } as any;
    expect(RacedayLayoutUtils.getHeaderHeight(undefined)).toBe(36);
    expect(RacedayLayoutUtils.getHeaderHeight(layoutWithoutLaneView)).toBe(36);
    expect(RacedayLayoutUtils.getTableBodyHeight(undefined)).toBe(672);

    const layoutWithLaneView: LayoutConfig = {
      widgets: [
        {
          widgetType: "lane-view",
          height: 500,
          customSettings: { columnFontSize: 20 },
        } as any,
      ],
    } as any;

    const headerH = RacedayLayoutUtils.getHeaderHeight(layoutWithLaneView);
    expect(headerH).toBe(Math.max(36, Math.round(20 * 1.3 + 8)));

    const bodyH = RacedayLayoutUtils.getTableBodyHeight(layoutWithLaneView);
    expect(bodyH).toBe(Math.max(100, 500 - 10 - headerH));

    const rowH = RacedayLayoutUtils.getRowHeight(layoutWithLaneView, 4);
    expect(rowH).toBe((bodyH - 3 * 2) / 4);
  });

  it("should calculate image metrics", () => {
    const metrics = RacedayLayoutUtils.getImageMetrics(mockColumns, 0, 80);
    expect(metrics.width).toBeGreaterThan(0);
    expect(metrics.height).toBeGreaterThan(0);
    expect(metrics.y).toBe((80 - metrics.height) / 2);
  });

  it("should compute column text X coordinates for various anchors", () => {
    expect(RacedayLayoutUtils.getColumnTextX([], 0)).toBe(0);

    // CenterLeft (targetAnchor) -> xBase + padding
    expect(
      RacedayLayoutUtils.getColumnTextX(mockColumns, 0, AnchorPoint.CenterLeft),
    ).toBe(10);
    // CenterRight -> xBase + width - padding
    expect(
      RacedayLayoutUtils.getColumnTextX(
        mockColumns,
        0,
        AnchorPoint.CenterRight,
      ),
    ).toBe(100 - 10);
    // CenterCenter -> xBase + width / 2
    expect(
      RacedayLayoutUtils.getColumnTextX(
        mockColumns,
        0,
        AnchorPoint.CenterCenter,
      ),
    ).toBe(50);
  });

  it("should compute column text Y coordinates for various anchors", () => {
    const rowH = 100;
    expect(RacedayLayoutUtils.getColumnTextY(rowH, AnchorPoint.TopLeft)).toBe(
      22,
    );
    expect(
      RacedayLayoutUtils.getColumnTextY(rowH, AnchorPoint.BottomLeft),
    ).toBe(78);
    expect(
      RacedayLayoutUtils.getColumnTextY(rowH, AnchorPoint.CenterCenter),
    ).toBe(52);
  });

  it("should compute column text anchor alignment", () => {
    expect(RacedayLayoutUtils.getColumnTextAnchor([], 0)).toBe("middle");
    expect(
      RacedayLayoutUtils.getColumnTextAnchor(
        mockColumns,
        0,
        AnchorPoint.TopLeft,
      ),
    ).toBe("start");
    expect(
      RacedayLayoutUtils.getColumnTextAnchor(
        mockColumns,
        0,
        AnchorPoint.TopRight,
      ),
    ).toBe("end");
    expect(
      RacedayLayoutUtils.getColumnTextAnchor(
        mockColumns,
        0,
        AnchorPoint.TopCenter,
      ),
    ).toBe("middle");
  });

  it("should compute column max width", () => {
    expect(RacedayLayoutUtils.getColumnMaxWidth([], 0)).toBe(0);
    expect(RacedayLayoutUtils.getColumnMaxWidth(mockColumns, 0)).toBe(100 - 20);
  });

  it("should get anchor font size and anchor classes", () => {
    expect(RacedayLayoutUtils.getAnchorFontSize(AnchorPoint.CenterCenter)).toBe(
      45,
    );
    expect(RacedayLayoutUtils.getAnchorFontSize(AnchorPoint.TopLeft)).toBe(20);
    expect(RacedayLayoutUtils.getAnchorClass("TopLeft")).toBe("anchor-topleft");
  });

  it("should get layout entries correctly", () => {
    expect(RacedayLayoutUtils.getLayoutEntries(null as any)).toEqual([]);
    expect(RacedayLayoutUtils.getLayoutEntries(mockColumns[0])).toEqual([
      { anchor: AnchorPoint.CenterLeft, property: "driver.name" },
    ]);

    const complexCol = new ColumnDefinition(
      "COMPLEX",
      "multiple",
      100,
      false,
      "middle",
      5,
      AnchorPoint.CenterCenter,
      (v) => v,
      {
        [AnchorPoint.TopLeft]: "driver.name",
        [AnchorPoint.BottomRight]: "lastLapTime",
      },
    );
    const entries = RacedayLayoutUtils.getLayoutEntries(complexCol);
    expect(entries.length).toBe(2);
  });

  it("should identify lap time columns", () => {
    expect(RacedayLayoutUtils.isLapTimeColumn(mockColumns[2])).toBe(true);
    expect(RacedayLayoutUtils.isLapTimeColumn(mockColumns[0])).toBe(false);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition("BEST", "bestLapTime", 200, false, "middle", 0),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition("AVG", "averageLapTime", 200, false, "middle", 0),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "MEDIAN",
          "medianLapTime",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "BEST_RACE",
          "bestRaceLapTime",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "RECORD",
          "recordLapTime",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition("SEGMENT", "segmentTime", 200, false, "middle", 0),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "STD_DEV",
          "standardDeviation",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "AVG_TOP_5",
          "averageTop5",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "AVG_TOP_10",
          "averageTop10",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "AVG_TOP_15",
          "averageTop15",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "TOP_2_CONSECUTIVE",
          "top2Consecutive",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "TOP_3_CONSECUTIVE",
          "top3Consecutive",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isLapTimeColumn(
        new ColumnDefinition(
          "CONSISTENCY",
          "consistencyScore",
          200,
          false,
          "middle",
          0,
        ),
      ),
    ).toBe(false);
    expect(RacedayLayoutUtils.isLapTimeColumn(null as any)).toBe(false);
  });

  it("should identify image and avatar properties", () => {
    expect(RacedayLayoutUtils.isImageProperty("image")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("lane-col:image")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("driver.avatarUrl")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("imageset_custom")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("fuel-gauge-builtin")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("flag")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("qrCode")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("driverViewQrCode")).toBe(true);
    expect(RacedayLayoutUtils.isImageProperty("lapCount")).toBe(false);
    expect(RacedayLayoutUtils.isImageProperty("")).toBe(false);

    expect(RacedayLayoutUtils.isAvatarProperty("driver.avatarUrl")).toBe(true);
    expect(RacedayLayoutUtils.isAvatarProperty("flag")).toBe(false);
    expect(RacedayLayoutUtils.isAvatarProperty("")).toBe(false);

    expect(RacedayLayoutUtils.isPacingProperty("ghostPacing")).toBe(true);
    expect(RacedayLayoutUtils.isPacingProperty("ghostPacingPB")).toBe(true);
    expect(RacedayLayoutUtils.isPacingProperty("ghostPacingPersonalAvg")).toBe(
      true,
    );
    expect(
      RacedayLayoutUtils.isPacingProperty("ghostPacingPersonalMedian"),
    ).toBe(true);
    expect(RacedayLayoutUtils.isPacingProperty("ghostPacingLeaderAvg")).toBe(
      true,
    );
    expect(RacedayLayoutUtils.isPacingProperty("ghostPacingLeaderMedian")).toBe(
      true,
    );
    expect(RacedayLayoutUtils.isPacingProperty("ghostPacingLeaderBest")).toBe(
      true,
    );
    expect(RacedayLayoutUtils.isPacingProperty("overallGhostPacing")).toBe(
      true,
    );
    expect(RacedayLayoutUtils.isPacingProperty("overallGhostPacingPB")).toBe(
      true,
    );
    expect(
      RacedayLayoutUtils.isPacingProperty("overallGhostPacingPersonalAvg"),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isPacingProperty("overallGhostPacingPersonalMedian"),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isPacingProperty("overallGhostPacingLeaderAvg"),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isPacingProperty("overallGhostPacingLeaderMedian"),
    ).toBe(true);
    expect(
      RacedayLayoutUtils.isPacingProperty("overallGhostPacingLeaderBest"),
    ).toBe(true);
    expect(RacedayLayoutUtils.isPacingProperty("lapCount")).toBe(false);
    expect(RacedayLayoutUtils.isPacingProperty("")).toBe(false);
  });

  it("should check if lane color should be displayed", () => {
    expect(RacedayLayoutUtils.shouldShowLaneColor(mockColumns[0])).toBe(true);
    expect(RacedayLayoutUtils.shouldShowLaneColor(mockColumns[1])).toBe(false);
    expect(RacedayLayoutUtils.shouldShowLaneColor(null as any)).toBe(false);
  });

  it("should translate label keys for columns", () => {
    expect(RacedayLayoutUtils.getLabelKeyForColumn("lapCount")).toBe(
      "RD_COL_LAP",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("physicalLapCount")).toBe(
      "UI_EDITOR_COL_LAP_COUNT",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("lapsLed")).toBe(
      "RD_COL_LAPS_LED",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("trackCalls")).toBe(
      "RD_COL_TRACK_CALLS",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("lastLapTime")).toBe(
      "RD_COL_LAP_TIME",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("bestRaceLapTime")).toBe(
      "RD_COL_BEST_RACE_LAP_TIME",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("recordLapTime")).toBe(
      "RD_COL_RECORD_LAP_TIME",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("ghostPacing")).toBe(
      "RD_COL_GHOST_PACING",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("ghostPacingPB")).toBe(
      "RD_COL_GHOST_PACING",
    );
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("ghostPacingPersonalAvg"),
    ).toBe("RD_COL_GHOST_PACING");
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("ghostPacingPersonalMedian"),
    ).toBe("RD_COL_GHOST_PACING");
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("ghostPacingLeaderAvg"),
    ).toBe("RD_COL_GHOST_PACING");
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("ghostPacingLeaderMedian"),
    ).toBe("RD_COL_GHOST_PACING");
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("ghostPacingLeaderBest"),
    ).toBe("RD_COL_GHOST_PACING");
    expect(RacedayLayoutUtils.getLabelKeyForColumn("standardDeviation")).toBe(
      "RD_COL_STD_DEV",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("consistencyScore")).toBe(
      "RD_COL_CONSISTENCY",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("averageTop5")).toBe(
      "RD_COL_AVG_TOP_5",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("averageTop10")).toBe(
      "RD_COL_AVG_TOP_10",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("averageTop15")).toBe(
      "RD_COL_AVG_TOP_15",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("top2Consecutive")).toBe(
      "RD_COL_TOP_2_CONSECUTIVE",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("top3Consecutive")).toBe(
      "RD_COL_TOP_3_CONSECUTIVE",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("overallAverageTop5")).toBe(
      "RD_COL_AVG_TOP_5",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("overallAverageTop10")).toBe(
      "RD_COL_AVG_TOP_10",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("overallAverageTop15")).toBe(
      "RD_COL_AVG_TOP_15",
    );
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("overallTop2Consecutive"),
    ).toBe("RD_COL_TOP_2_CONSECUTIVE");
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("overallTop3Consecutive"),
    ).toBe("RD_COL_TOP_3_CONSECUTIVE");
    expect(RacedayLayoutUtils.getLabelKeyForColumn("overallTotalTime")).toBe(
      "RD_COL_TOTAL_TIME",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("overallLapCount")).toBe(
      "RD_COL_LAP",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("overallBestLapTime")).toBe(
      "RD_COL_BEST_LAP",
    );
    expect(
      RacedayLayoutUtils.getLabelKeyForColumn("imageset_fuel-gauge-builtin"),
    ).toBe("RD_COL_FUEL_GAUGE");
    expect(RacedayLayoutUtils.getLabelKeyForColumn("qrCode")).toBe(
      "RD_COL_LANE_QR",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("driverViewQrCode")).toBe(
      "RD_COL_DRIVER_VIEW_QR",
    );
    expect(RacedayLayoutUtils.getLabelKeyForColumn("unknown_prop")).toBe(
      "UNKNOWN",
    );
  });

  it("should reindex column layout segment times sequentially", () => {
    const layout = {
      [AnchorPoint.TopLeft]: "segmentTime_5",
      [AnchorPoint.BottomRight]: "segmentTime_2",
      [AnchorPoint.CenterCenter]: "driver.name",
    };
    const reindexed = RacedayLayoutUtils.reindexColumnLayout(layout);
    expect(reindexed[AnchorPoint.TopLeft]).toBe("segmentTime");
    expect(reindexed[AnchorPoint.BottomRight]).toBe("segmentTime_1");
    expect(reindexed[AnchorPoint.CenterCenter]).toBe("driver.name");
  });

  it("should snap widgets to layout bounds and adjacent widgets", () => {
    const widgets = [{ id: "w1", x: 100, y: 100, width: 200, height: 150 }];

    // Near left edge (0) with threshold 10
    const snappedLeft = RacedayLayoutUtils.snapToEdges(
      widgets,
      5,
      50,
      100,
      100,
      "w2",
      "all",
    );
    expect(snappedLeft.x).toBe(0);

    // Near w1 right edge (300)
    const snappedAdjacent = RacedayLayoutUtils.snapToEdges(
      widgets,
      305,
      100,
      100,
      100,
      "w2",
      "all",
    );
    expect(snappedAdjacent.x).toBe(300);

    // Near extra snap edge guide (e.g. 500)
    const snappedGuide = RacedayLayoutUtils.snapToEdges(
      widgets,
      495,
      100,
      100,
      100,
      "w2",
      "all",
      1920,
      1080,
      [500],
      [400],
    );
    expect(snappedGuide.x).toBe(500);
  });

  describe("getDefaultColumnWidth", () => {
    it("should return 0 for dynamic name and nickname columns", () => {
      expect(RacedayLayoutUtils.getDefaultColumnWidth("driver.name")).toBe(0);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("driver.nickname")).toBe(
        0,
      );
    });

    it("should return correct default widths for standard fixed columns", () => {
      expect(RacedayLayoutUtils.getDefaultColumnWidth("lapCount")).toBe(216);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("physicalLapCount")).toBe(
        210,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("lapsLed")).toBe(216);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("trackCalls")).toBe(216);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("reactionTime")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("lastLapTime")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("lastLaps")).toBe(1650);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("medianLapTime")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("averageLapTime")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("bestLapTime")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("recordLapTime")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("totalTime")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("gapLeader")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("gapPosition")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("driver.avatarUrl")).toBe(
        120,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("flag")).toBe(120);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("laneNumber")).toBe(120);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("qrCode")).toBe(120);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("driverViewQrCode")).toBe(
        120,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("rankHeat")).toBe(108);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("rankOverall")).toBe(108);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("rankGroup")).toBe(108);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("mph")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("kph")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("fph")).toBe(330);
    });

    it("should return correct default width for fuel gauge and image sets", () => {
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("imageset_fuel-gauge-builtin"),
      ).toBe(216);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("imageset_custom_asset"),
      ).toBe(216);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("fuel-gauge-builtin"),
      ).toBe(216);
    });

    it("should return correct default width for ghost pacing columns", () => {
      expect(RacedayLayoutUtils.getDefaultColumnWidth("ghostPacing")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("ghostPacingPB")).toBe(
        330,
      );
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("ghostPacingLeaderBest"),
      ).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("bestRaceLapTime")).toBe(
        330,
      );
    });

    it("should return correct default width for driver analysis columns", () => {
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("standardDeviation"),
      ).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("consistencyScore")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("averageTop5")).toBe(330);
      expect(RacedayLayoutUtils.getDefaultColumnWidth("averageTop10")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("averageTop15")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("top2Consecutive")).toBe(
        330,
      );
      expect(RacedayLayoutUtils.getDefaultColumnWidth("top3Consecutive")).toBe(
        330,
      );
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("overallAverageTop5"),
      ).toBe(330);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("overallAverageTop10"),
      ).toBe(330);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("overallAverageTop15"),
      ).toBe(330);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("overallTop2Consecutive"),
      ).toBe(330);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("overallTop3Consecutive"),
      ).toBe(330);
    });

    it("should return 275 for unknown column keys", () => {
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("custom_unknown_key"),
      ).toBe(275);
    });

    it("should return 170 for laneNumber when in practice mode and horizontal layout", () => {
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("laneNumber", undefined, {
          isPractice: true,
          isVertical: false,
        }),
      ).toBe(170);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth(
          "customKey",
          { [AnchorPoint.CenterCenter]: "laneNumber" },
          { isPractice: true, isVertical: false },
        ),
      ).toBe(170);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("laneNumber", undefined, {
          isPractice: true,
          isVertical: true,
        }),
      ).toBe(120);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("laneNumber", undefined, {
          isPractice: false,
          isVertical: false,
        }),
      ).toBe(120);
    });

    it("should determine width from layout CenterCenter or first anchor", () => {
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("customKey", {
          [AnchorPoint.CenterCenter]: "driver.nickname",
        }),
      ).toBe(0);
      expect(
        RacedayLayoutUtils.getDefaultColumnWidth("customKey", {
          [AnchorPoint.CenterCenter]: "lapCount",
        }),
      ).toBe(216);
    });
  });

  describe("isPortraitLayout", () => {
    it("should return true when layout baseWidth is less than baseHeight", () => {
      const portraitLayout: LayoutConfig = {
        baseWidth: 1080,
        baseHeight: 1920,
        widgets: [],
      };
      expect(RacedayLayoutUtils.isPortraitLayout(portraitLayout)).toBeTrue();
    });

    it("should return false when layout baseWidth is greater than or equal to baseHeight", () => {
      const landscapeLayout: LayoutConfig = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [],
      };
      expect(RacedayLayoutUtils.isPortraitLayout(landscapeLayout)).toBeFalse();

      const squareLayout: LayoutConfig = {
        baseWidth: 1080,
        baseHeight: 1080,
        widgets: [],
      };
      expect(RacedayLayoutUtils.isPortraitLayout(squareLayout)).toBeFalse();
    });

    it("should fall back to dashboardWidth and dashboardHeight when layout dimensions are not defined", () => {
      expect(
        RacedayLayoutUtils.isPortraitLayout(undefined, 1920, 1080),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isPortraitLayout(undefined, 1080, 1920),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isPortraitLayout({ widgets: [] }, 800, 1200),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isPortraitLayout({ widgets: [] }, 1200, 800),
      ).toBeFalse();
    });
  });

  describe("ensureCountdownWidget", () => {
    it("should return undefined/layout when input is undefined or has no widgets", () => {
      expect(
        RacedayLayoutUtils.ensureCountdownWidget(undefined),
      ).toBeUndefined();
      const emptyLayout: any = {};
      expect(RacedayLayoutUtils.ensureCountdownWidget(emptyLayout)).toBe(
        emptyLayout,
      );
    });

    it("should preserve layout and not add countdown widget when missing", () => {
      const layout: LayoutConfig = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [{ id: "w1", widgetType: "lane-view" } as any],
      };
      const result = RacedayLayoutUtils.ensureCountdownWidget(layout);
      expect(result).toBeDefined();
      expect(
        result?.widgets.some((w) => w.widgetType === "countdown"),
      ).toBeFalse();
      expect(result?.widgets.length).toBe(1);
    });

    it("should backfill existing countdown widget using default 100 overlap to 30% red and 25% green", () => {
      const layout: LayoutConfig = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            customSettings: {
              glowOverlap: 100,
              glowRedOverlap: 100,
              glowGreenOverlap: 100,
            },
          } as any,
        ],
      };
      const result = RacedayLayoutUtils.ensureCountdownWidget(layout);
      const countdown = result?.widgets.find(
        (w) => w.widgetType === "countdown",
      );
      expect(countdown?.customSettings?.["glowOverlap"]).toBe(30);
      expect(countdown?.customSettings?.["glowRedOverlap"]).toBe(30);
      expect(countdown?.customSettings?.["glowGreenOverlap"]).toBe(25);
    });

    it("should preserve custom overlap settings on existing countdown widget", () => {
      const layout: LayoutConfig = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            customSettings: {
              glowOverlap: 45,
              glowRedOverlap: 45,
              glowGreenOverlap: 55,
            },
          } as any,
        ],
      };
      const result = RacedayLayoutUtils.ensureCountdownWidget(layout);
      const countdown = result?.widgets.find(
        (w) => w.widgetType === "countdown",
      );
      expect(countdown?.customSettings?.["glowOverlap"]).toBe(45);
      expect(countdown?.customSettings?.["glowRedOverlap"]).toBe(45);
      expect(countdown?.customSettings?.["glowGreenOverlap"]).toBe(55);
    });

    it("should migrate legacy custom scale to container-relative scale and set scaleVersion 2", () => {
      const layout: LayoutConfig = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            width: 1920,
            height: 1080,
            customSettings: {
              orientation: "horizontal",
              lampSizingMode: "custom",
              lampScale: 3.0,
              maxLamps: 3,
              glowEffect: true,
              glowIntensity: 100,
              glowRedOverlap: 30,
              glowGreenOverlap: 25,
            },
          } as any,
        ],
      };
      // For 1920x1080 with 3 lamps, baseFit is 564px.
      // Legacy pixel size: 120 * 3.0 = 360px.
      // Migrated lampScale: 360 / 564 = 0.638.
      const result = RacedayLayoutUtils.ensureCountdownWidget(layout);
      const countdown = result?.widgets.find(
        (w) => w.widgetType === "countdown",
      );
      expect(countdown?.customSettings?.["scaleVersion"]).toBe(2);
      expect(countdown?.customSettings?.["lampScale"]).toBeCloseTo(0.638, 2);
    });

    it("should not re-migrate when scaleVersion is already 2", () => {
      const layout: LayoutConfig = {
        baseWidth: 1920,
        baseHeight: 1080,
        widgets: [
          {
            id: "widget-countdown",
            widgetType: "countdown",
            width: 1920,
            height: 1080,
            customSettings: {
              scaleVersion: 2,
              lampSizingMode: "custom",
              lampScale: 1.5,
            },
          } as any,
        ],
      };
      const result = RacedayLayoutUtils.ensureCountdownWidget(layout);
      const countdown = result?.widgets.find(
        (w) => w.widgetType === "countdown",
      );
      expect(countdown?.customSettings?.["scaleVersion"]).toBe(2);
      expect(countdown?.customSettings?.["lampScale"]).toBe(1.5);
    });
  });

  describe("Column Type Identification (Time and Lap columns)", () => {
    it("should correctly identify time column keys", () => {
      expect(RacedayLayoutUtils.isTimeColumnKey("lastLapTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("bestLapTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("averageLapTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("medianLapTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("lastLaps")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("reactionTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("totalTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("overallTotalTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("segmentTime")).toBeTrue();
      expect(
        RacedayLayoutUtils.isTimeColumnKey("standardDeviation"),
      ).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("averageTop5")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("top2Consecutive")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("gapLeader")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("gapPosition")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumnKey("gapLeaderF1")).toBeTrue();
      expect(
        RacedayLayoutUtils.isTimeColumnKey("ghostPacingLeaderAvg"),
      ).toBeTrue();

      // Compound keys with suffixes
      expect(
        RacedayLayoutUtils.isTimeColumnKey("lastLapTime_center-center"),
      ).toBeTrue();

      // Non-time keys
      expect(RacedayLayoutUtils.isTimeColumnKey("")).toBeFalse();
      expect(RacedayLayoutUtils.isTimeColumnKey(null as any)).toBeFalse();
      expect(RacedayLayoutUtils.isTimeColumnKey("driver.name")).toBeFalse();
      expect(RacedayLayoutUtils.isTimeColumnKey("lapCount")).toBeFalse();
      expect(RacedayLayoutUtils.isTimeColumnKey("laneNumber")).toBeFalse();
    });

    it("should correctly identify lap column keys", () => {
      expect(RacedayLayoutUtils.isLapColumnKey("lapCount")).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumnKey("overallLapCount")).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumnKey("totalLaps")).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumnKey("heatTotalLaps")).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumnKey("raceTotalLaps")).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumnKey("overallTotalLaps")).toBeTrue();
      expect(
        RacedayLayoutUtils.isLapColumnKey("lapCount_center-center"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isLapColumnKey("totalLaps_bottom-right"),
      ).toBeTrue();

      expect(
        RacedayLayoutUtils.isLapColumnKey("custom:dopamine:advanced-laps"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isLapColumnKey(
          "custom:dopamine:advanced-laps_bottom-right",
        ),
      ).toBeTrue();

      expect(RacedayLayoutUtils.isLapColumnKey("")).toBeFalse();
      expect(RacedayLayoutUtils.isLapColumnKey(null as any)).toBeFalse();
      expect(RacedayLayoutUtils.isLapColumnKey("lastLapTime")).toBeFalse();
      expect(RacedayLayoutUtils.isLapColumnKey("driver.name")).toBeFalse();
      expect(RacedayLayoutUtils.isLapColumnKey("physicalLapCount")).toBeFalse();
    });

    it("should correctly identify total time column keys", () => {
      expect(RacedayLayoutUtils.isTotalTimeColumnKey("totalTime")).toBeTrue();
      expect(
        RacedayLayoutUtils.isTotalTimeColumnKey("overallTotalTime"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isTotalTimeColumnKey("totalTime_center-center"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isTotalTimeColumnKey("overallTotalTime_top-left"),
      ).toBeTrue();

      expect(RacedayLayoutUtils.isTotalTimeColumnKey("")).toBeFalse();
      expect(RacedayLayoutUtils.isTotalTimeColumnKey(null as any)).toBeFalse();
      expect(
        RacedayLayoutUtils.isTotalTimeColumnKey("lastLapTime"),
      ).toBeFalse();
      expect(RacedayLayoutUtils.isTotalTimeColumnKey("lapCount")).toBeFalse();
      expect(
        RacedayLayoutUtils.isTotalTimeColumnKey("driver.name"),
      ).toBeFalse();
    });

    it("should correctly identify lap or time column keys", () => {
      expect(RacedayLayoutUtils.isLapOrTimeColumnKey("lapCount")).toBeTrue();
      expect(RacedayLayoutUtils.isLapOrTimeColumnKey("lastLapTime")).toBeTrue();
      expect(
        RacedayLayoutUtils.isLapOrTimeColumnKey("driver.name"),
      ).toBeFalse();
      expect(RacedayLayoutUtils.isLapOrTimeColumnKey("carNumber")).toBeFalse();
    });

    it("should correctly identify column definitions and string arguments", () => {
      const timeCol = new ColumnDefinition("Time", "lastLapTime", 100);
      const lapCol = new ColumnDefinition("Laps", "lapCount", 100);
      const nameCol = new ColumnDefinition("Name", "driver.name", 100);

      expect(RacedayLayoutUtils.isTimeColumn(timeCol)).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumn(nameCol)).toBeFalse();
      expect(RacedayLayoutUtils.isTimeColumn("bestLapTime")).toBeTrue();
      expect(RacedayLayoutUtils.isTimeColumn("driver.nickname")).toBeFalse();
      expect(RacedayLayoutUtils.isTimeColumn(null as any)).toBeFalse();

      expect(RacedayLayoutUtils.isLapColumn(lapCol)).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumn(timeCol)).toBeFalse();
      expect(RacedayLayoutUtils.isLapColumn("overallLapCount")).toBeTrue();
      expect(RacedayLayoutUtils.isLapColumn("driver.name")).toBeFalse();
      expect(RacedayLayoutUtils.isLapColumn(null as any)).toBeFalse();

      expect(RacedayLayoutUtils.isLapOrTimeColumn(timeCol)).toBeTrue();
      expect(RacedayLayoutUtils.isLapOrTimeColumn(lapCol)).toBeTrue();
      expect(RacedayLayoutUtils.isLapOrTimeColumn(nameCol)).toBeFalse();
      expect(RacedayLayoutUtils.isLapOrTimeColumn(null as any)).toBeFalse();
    });

    it("should correctly identify overall column keys", () => {
      expect(
        RacedayLayoutUtils.isOverallColumnKey("overallLapCount"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isOverallColumnKey("overallBestLapTime"),
      ).toBeTrue();
      expect(RacedayLayoutUtils.isOverallColumnKey("rankOverall")).toBeTrue();
      expect(RacedayLayoutUtils.isOverallColumnKey("rankGroup")).toBeTrue();
      expect(
        RacedayLayoutUtils.isOverallColumnKey("bestRaceLapTime"),
      ).toBeTrue();
      expect(RacedayLayoutUtils.isOverallColumnKey("recordLapTime")).toBeTrue();
      expect(
        RacedayLayoutUtils.isOverallColumnKey("winProbability"),
      ).toBeTrue();
      expect(RacedayLayoutUtils.isOverallColumnKey("projectedRank")).toBeTrue();
      expect(RacedayLayoutUtils.isOverallColumnKey("projectedLaps")).toBeTrue();

      expect(RacedayLayoutUtils.isOverallColumnKey("lapCount")).toBeFalse();
      expect(RacedayLayoutUtils.isOverallColumnKey("lastLapTime")).toBeFalse();
      expect(RacedayLayoutUtils.isOverallColumnKey("driver.name")).toBeFalse();
      expect(RacedayLayoutUtils.isOverallColumnKey(undefined)).toBeFalse();
    });

    it("should correctly identify drift indicator properties and widgets", () => {
      expect(
        RacedayLayoutUtils.isDriftIndicatorProperty("driftIndicator"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isDriftIndicatorProperty("drift-indicator"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isDriftIndicatorProperty("lastLapTime"),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isDriftIndicatorProperty(undefined),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isMinLapTimeIndicatorProperty("minLapTimeIndicator"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isMinLapTimeIndicatorProperty(
          "min-lap-time-indicator",
        ),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isMinLapTimeIndicatorProperty("lastLapTime"),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isFalseStartIndicatorProperty("falseStartIndicator"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isFalseStartIndicatorProperty(
          "false-start-indicator",
        ),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isFalseStartIndicatorProperty("lastLapTime"),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isBadgeIndicatorProperty("minLapTimeIndicator"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isBadgeIndicatorProperty("falseStartIndicator"),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isBadgeIndicatorProperty("driftIndicator"),
      ).toBeTrue();

      // hasDriftIndicatorWidget with columns array
      expect(
        RacedayLayoutUtils.hasDriftIndicatorWidget(undefined, [
          "lastLapTime",
          "driftIndicator",
        ]),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.hasDriftIndicatorWidget(undefined, [
          "lastLapTime",
          "lapCount",
        ]),
      ).toBeFalse();

      // hasDriftIndicatorWidget with layout widgets
      const layoutWithWidget = {
        widgets: [
          {
            id: "w1",
            widgetType: "drift-indicator",
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            scaleMode: "fixed",
            zIndex: 1,
          },
        ],
      } as any;
      expect(
        RacedayLayoutUtils.hasDriftIndicatorWidget(layoutWithWidget),
      ).toBeTrue();

      const layoutWithLaneCol = {
        widgets: [
          {
            id: "w2",
            widgetType: "lane-column",
            customSettings: { columnKey: "driftIndicator" },
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            scaleMode: "fixed",
            zIndex: 1,
          },
        ],
      } as any;
      expect(
        RacedayLayoutUtils.hasDriftIndicatorWidget(layoutWithLaneCol),
      ).toBeTrue();

      const layoutWithInset = {
        widgets: [
          {
            id: "w3",
            widgetType: "lane-column",
            customSettings: {
              columnKey: "lastLapTime",
              insets: { "top-left": "driftIndicator" },
            },
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            scaleMode: "fixed",
            zIndex: 1,
          },
        ],
      } as any;
      expect(
        RacedayLayoutUtils.hasDriftIndicatorWidget(layoutWithInset),
      ).toBeTrue();

      const layoutWithoutDrift = {
        widgets: [
          {
            id: "w4",
            widgetType: "lane-column",
            customSettings: { columnKey: "lastLapTime" },
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            scaleMode: "fixed",
            zIndex: 1,
          },
        ],
      } as any;
      expect(
        RacedayLayoutUtils.hasDriftIndicatorWidget(layoutWithoutDrift),
      ).toBeFalse();
    });
  });

  describe("isNonDriverColumnWidget", () => {
    it("identifies standalone trackCalls and overallTrackCalls as non-driver total widgets unless scoped to driver or grid", () => {
      expect(RacedayLayoutUtils.isTrackCallColumnKey("trackCalls")).toBeTrue();
      expect(
        RacedayLayoutUtils.isTrackCallColumnKey("overallTrackCalls"),
      ).toBeTrue();
      expect(RacedayLayoutUtils.isTrackCallColumnKey("lapCount")).toBeFalse();

      expect(
        RacedayLayoutUtils.isNonDriverColumnWidget({ columnKey: "trackCalls" }),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isNonDriverColumnWidget({
          columnKey: "overallTrackCalls",
          trackCallScope: "total",
        }),
      ).toBeTrue();
      expect(
        RacedayLayoutUtils.isNonDriverColumnWidget({
          columnKey: "trackCalls",
          trackCallScope: "driver",
        }),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isNonDriverColumnWidget({
          columnKey: "trackCalls",
          gridId: "g1",
        }),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isNonDriverColumnWidget({
          columnKey: "trackCalls",
          bindingMode: "hostLane",
        }),
      ).toBeFalse();
      expect(
        RacedayLayoutUtils.isNonDriverColumnWidget({ columnKey: "lapCount" }),
      ).toBeFalse();
    });
  });
});
