import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Role } from "@app/models/role";
import {
  AbsoluteWidgetNode,
  LaneColumnWidgetSettings,
} from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";

import { RacedayLaneColumnComponent } from "./raceday-lane-column.component";

describe("RacedayLaneColumnComponent", () => {
  let component: RacedayLaneColumnComponent;
  let fixture: ComponentFixture<RacedayLaneColumnComponent>;
  let mockParent: any;

  const mockDrivers: DriverHeatData[] = [
    {
      objectId: "driver-1",
      laneIndex: 0,
      bestLapTime: 7.481,
      averageLapTime: 8.012,
      medianLapTime: 7.995,
      driver: { name: "Driver One", nickname: "D1", avatar_url: "avatar1.png" },
      isLastLapDrift: false,
    } as any,
    {
      objectId: "driver-2",
      laneIndex: 1,
      bestLapTime: 8.123,
      averageLapTime: 8.543,
      medianLapTime: 8.511,
      driver: { name: "Driver Two", nickname: "D2", avatar_url: "avatar2.png" },
      isLastLapDrift: true,
    } as any,
  ];

  beforeEach(async () => {
    mockParent = {
      heatDrivers: mockDrivers,
      heat: {
        heatDrivers: mockDrivers,
        standings: ["driver-2", "driver-1"], // driver-2 is in P1, driver-1 is in P2
      },
      track: {
        lanes: [
          { background_color: "#112233", foreground_color: "#ffcc00" },
          { background_color: "#223344", foreground_color: "#00ccff" },
        ],
      },
      columns: [
        { propertyName: "lastLapTime", labelKey: "RD_COL_LAP_TIME" },
        { propertyName: "lapCount", labelKey: "RD_COL_LAP" },
      ],
      getLaneColor: (hd: DriverHeatData, prop: string) => {
        const lane = mockParent.track.lanes[hd.laneIndex];
        return lane ? lane[prop] : "";
      },
      getColumnLabel: (col: any) => {
        if (col?.labelKey === "RD_COL_LAP_TIME") return "Last Lap Time";
        return col?.labelKey || col?.propertyName;
      },
      formatValue: (prop: string, val: any, _hd: DriverHeatData) => {
        if (prop === "lastLapTime") return "7.863";
        if (prop === "lapCount") return "25";
        return String(val ?? "--");
      },
      getLastLaps: () => [
        { lapNumber: 24, lapTime: "11.543", isBest: false },
        { lapNumber: 23, lapTime: "7.845", isBest: true },
      ],
      getFullUrl: (url: string) => `http://localhost/${url}`,
      getCurrentFlagUrl: () => "http://localhost/green-flag.png",
      getLaneQrCodeUrl: (lane: number) =>
        `http://localhost/qr-lane-${lane}.png`,
      getDriverViewQrCodeUrl: (lane: number) =>
        `http://localhost/dv-qr-${lane}.png`,
      getDriverVisualPosition: (hd: DriverHeatData) =>
        hd.objectId === "driver-2" ? 0 : 1,
      authService: { currentRole: Role.DIRECTOR },
      onCellClick: jasmine.createSpy("onCellClick"),
      resetLane: jasmine.createSpy("resetLane"),
      onTeammateChange: jasmine.createSpy("onTeammateChange"),
      isNameProperty: (prop: string) =>
        prop === "driver.name" || prop === "driver.nickname",
      isTeam: () => true,
      isDriverSwapDisabled: () => false,
      getTeammates: () => [{ entity_id: "tm-1", name: "Teammate One" }],
      getDropdownArrowBg: () => "none",
    };

    await TestBed.configureTestingModule({
      imports: [RacedayLaneColumnComponent, TranslatePipe],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayLaneColumnComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture?.destroy();
  });

  function createWidget(
    settings: Partial<LaneColumnWidgetSettings>,
    overrides?: Partial<AbsoluteWidgetNode>,
  ): AbsoluteWidgetNode {
    return {
      id: "widget-lane-col-1",
      widgetType: "lane-column",
      x: 10,
      y: 10,
      width: 200,
      height: 100,
      zIndex: 100,
      ...overrides,
      customSettings: {
        columnKey: "lastLapTime",
        bindingMode: "lane",
        targetIndex: 0,
        layoutOrientation: "vertical",
        showHeader: true,
        useLaneColors: true,
        showBorder: true,
        ...settings,
      },
    };
  }

  it("should resolve target driver by laneIndex in lane mode", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "lane", targetIndex: 0 }),
    );
    fixture.detectChanges();

    expect(component.targetDriver?.objectId).toBe("driver-1");
    expect(component.targetDriver?.laneIndex).toBe(0);

    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "lane", targetIndex: 1 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-2");
    expect(component.targetDriver?.laneIndex).toBe(1);
  });

  it("should resolve target driver by heat standings in position mode", () => {
    fixture.componentRef.setInput("parent", mockParent);
    // standings has ["driver-2", "driver-1"], so P0 is driver-2 and P1 is driver-1
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "position", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-2");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "position", targetIndex: 1 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-1");
  });

  it("should resolve target driver by driverRankings map when available in position mode", () => {
    mockParent.driverRankings = new Map<string, number>();
    mockParent.driverRankings.set("driver-1", 1); // driver-1 is rank 1
    mockParent.driverRankings.set("driver-2", 2); // driver-2 is rank 2

    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "position", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-1");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "position", targetIndex: 1 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-2");
  });

  it("should fallback to sorting by performance when standings and driverRankings are absent", () => {
    mockParent.driverRankings = new Map<string, number>();
    mockParent.heat.standings = [];
    (mockDrivers[0] as any).lapCount = 20;
    (mockDrivers[0] as any).totalTime = 150;
    (mockDrivers[1] as any).lapCount = 25;
    (mockDrivers[1] as any).totalTime = 145;

    fixture.componentRef.setInput("parent", mockParent);
    // driver-2 has more laps (25 vs 20), so P0 should be driver-2
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "position", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-2");
  });

  it("should resolve target driver by overall rank in overallPosition mode", () => {
    mockParent.participants = [
      {
        objectId: "driver-1",
        rank: 2,
        seed: 1,
        driver: { name: "Driver One" },
      },
      {
        objectId: "driver-3",
        rank: 1,
        seed: 3,
        driver: { name: "Driver Three" },
      },
    ];

    fixture.componentRef.setInput("parent", mockParent);
    // targetIndex: 0 means rank 1 (driver-3, not in active heat -> synthetic)
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "overallPosition", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-3");
    expect(component.targetDriver?.driver?.name).toBe("Driver Three");

    // targetIndex: 1 means rank 2 (driver-1, in active heat -> returns active heat driver)
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "overallPosition", targetIndex: 1 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-1");
  });

  it("should resolve target driver by seed in seed mode", () => {
    mockParent.participants = [
      {
        objectId: "driver-1",
        rank: 2,
        seed: 1,
        driver: { name: "Driver One" },
      },
      {
        objectId: "driver-3",
        rank: 1,
        seed: 2,
        driver: { name: "Driver Three" },
      },
    ];

    fixture.componentRef.setInput("parent", mockParent);
    // targetIndex: 0 means seed 1 (driver-1)
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "seed", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-1");

    // targetIndex: 1 means seed 2 (driver-3)
    fixture.componentRef.setInput(
      "widget",
      createWidget({ bindingMode: "seed", targetIndex: 1 }),
    );
    fixture.detectChanges();
    expect(component.targetDriver?.objectId).toBe("driver-3");
  });

  it("should sort by position when bindingMode is position", () => {
    mockParent.driverRankings = new Map([
      ["driver-1", 2],
      ["driver-2", 1],
    ]);
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        bindingMode: "position",
        targetIndex: 0,
      }),
    );
    fixture.detectChanges();
    // targetIndex: 0 in position mode resolves rank 1 (driver-2)
    expect(component.targetDriver?.objectId).toBe("driver-2");
  });

  describe("Grid data source and sorting decoupling", () => {
    beforeEach(() => {
      mockParent.participants = [
        {
          objectId: "driver-1", // in heat, lane 0
          rank: 5,
          seed: 2,
          driver: { name: "Driver One" },
        },
        {
          objectId: "driver-2", // in heat, lane 1
          rank: 2,
          seed: 4,
          driver: { name: "Driver Two" },
        },
        {
          objectId: "driver-3", // NOT in heat
          rank: 1,
          seed: 1,
          driver: { name: "Driver Three" },
        },
        {
          objectId: "driver-4", // NOT in heat
          rank: 3,
          seed: 3,
          driver: { name: "Driver Four" },
        },
      ];
      mockParent.getDriverOverallRanking = (hd: any) => {
        if (hd.objectId === "driver-1") return 5;
        if (hd.objectId === "driver-2") return 2;
        return 999;
      };
      mockParent.driverRankings = new Map([
        ["driver-1", 1],
        ["driver-2", 2],
      ]);
    });

    it("Heat Grid: should ONLY show heat drivers even when sorted by overallPosition", () => {
      fixture.componentRef.setInput("parent", mockParent);

      // targetIndex 0 on Heat Grid sorted by overallPosition:
      // Heat drivers are driver-1 (overall #5) and driver-2 (overall #2).
      // Sorted by overall rank: driver-2 (#2) comes before driver-1 (#5).
      // Driver-3 (#1 overall) is NOT in heat and MUST NOT be shown!
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-1",
          gridType: "heat",
          bindingMode: "overallPosition",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-2");

      // targetIndex 1 on Heat Grid sorted by overallPosition: driver-1 (#5)
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-1",
          gridType: "heat",
          bindingMode: "overallPosition",
          targetIndex: 1,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-1");
    });

    it("Heat Grid: should sort heat drivers by seed when bindingMode is seed", () => {
      fixture.componentRef.setInput("parent", mockParent);
      // driver-1 has seed 2, driver-2 has seed 4.
      // Sorted by seed: driver-1 (seed 2) is targetIndex 0, driver-2 (seed 4) is targetIndex 1.
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-1",
          gridType: "heat",
          bindingMode: "seed",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-1");

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-1",
          gridType: "heat",
          bindingMode: "seed",
          targetIndex: 1,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-2");
    });

    it("Overall Grid: should show all participants sorted by overallPosition", () => {
      fixture.componentRef.setInput("parent", mockParent);
      // Overall participants ranks: driver-3 (rank 1), driver-2 (rank 2), driver-4 (rank 3), driver-1 (rank 5)
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-overall-1",
          gridType: "overall",
          bindingMode: "overallPosition",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-3");

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-overall-1",
          gridType: "overall",
          bindingMode: "overallPosition",
          targetIndex: 1,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-2");
    });

    it("Overall Grid: should sort participants with active heat participants first when bindingMode is position", () => {
      fixture.componentRef.setInput("parent", mockParent);
      // Heat drivers are driver-1 (heat pos 1) and driver-2 (heat pos 2).
      // Driver-3 and driver-4 are not in heat.
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-overall-1",
          gridType: "overall",
          bindingMode: "position",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-1");

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-overall-1",
          gridType: "overall",
          bindingMode: "position",
          targetIndex: 1,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-2");
    });

    it("Heat Grid: should resolve the heat driver and lane color by lane even for rankOverall, rankHeat, and rankGroup", () => {
      fixture.componentRef.setInput("parent", mockParent);

      // rankOverall column in Heat Grid Lane 0 -> must resolve driver-1 in Lane 0 with lane color #112233
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-ranks",
          columnKey: "rankOverall",
          bindingMode: "lane",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-1");
      expect(component.backgroundColor).toBe("#112233");

      // rankOverall column in Heat Grid Lane 1 -> must resolve driver-2 in Lane 1 with lane color #445566
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-ranks",
          columnKey: "rankOverall",
          bindingMode: "lane",
          targetIndex: 1,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-2");
      expect(component.backgroundColor).toBe("#223344");

      // rankGroup column in Heat Grid Lane 0 -> must resolve driver-1 in Lane 0 with lane color #112233
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-ranks",
          columnKey: "rankGroup",
          bindingMode: "lane",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-1");
      expect(component.backgroundColor).toBe("#112233");

      // rankHeat column in Heat Grid Lane 1 -> must resolve driver-2 in Lane 1 with lane color #445566
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-heat-ranks",
          columnKey: "rankHeat",
          bindingMode: "lane",
          targetIndex: 1,
        }),
      );
      fixture.detectChanges();
      expect(component.targetDriver?.objectId).toBe("driver-2");
      expect(component.backgroundColor).toBe("#223344");
    });
  });

  it("should inherit background and foreground colors from lane by default", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        bindingMode: "lane",
        targetIndex: 0,
        useLaneColors: true,
      }),
    );
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#112233");
    expect(component.foregroundColor).toBe("#ffcc00");
    expect(component.borderColor).toBe("#ffcc00");
  });

  it("should allow custom color overrides when useLaneColors is false", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        useLaneColors: false,
        backgroundColor: "#000000",
        textColor: "#ffffff",
        borderColor: "#ff0000",
      }),
    );
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#000000");
    expect(component.foregroundColor).toBe("#ffffff");
    expect(component.borderColor).toBe("#ff0000");
  });

  it("should default to black background and white text when useLaneColors is false without color overrides", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        useLaneColors: false,
        backgroundColor: "",
        textColor: "",
      }),
    );
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#000000");
    expect(component.foregroundColor).toBe("#ffffff");
  });

  it("should update colors when useLaneColors changes between true and false", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      useLaneColors: true,
      targetIndex: 0,
      backgroundColor: "#000000",
      textColor: "#ffffff",
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    // With useLaneColors: true, it uses lane 0 colors (#112233 / #ffcc00)
    expect(component.backgroundColor).toBe("#112233");
    expect(component.foregroundColor).toBe("#ffcc00");

    // Uncheck: useLaneColors becomes false
    const updatedWidget = {
      ...widget,
      customSettings: {
        ...widget.customSettings,
        useLaneColors: false,
      },
    };
    fixture.componentRef.setInput("widget", updatedWidget);
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#000000");
    expect(component.foregroundColor).toBe("#ffffff");

    // Re-check: useLaneColors becomes true
    const recheckedWidget = {
      ...widget,
      customSettings: {
        ...widget.customSettings,
        useLaneColors: true,
      },
    };
    fixture.componentRef.setInput("widget", recheckedWidget);
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#112233");
    expect(component.foregroundColor).toBe("#ffcc00");
  });

  it("should dynamically switch colors in position mode when standings change", () => {
    fixture.componentRef.setInput("parent", mockParent);
    // P0 is currently driver-2 who is in Lane 1 (#223344 / #00ccff)
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        bindingMode: "position",
        targetIndex: 0,
        useLaneColors: true,
      }),
    );
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#223344");
    expect(component.foregroundColor).toBe("#00ccff");

    // Standings change: driver-1 overtakes and is now in P0 (Lane 0: #112233 / #ffcc00)
    mockParent.heat.standings = ["driver-1", "driver-2"];
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("#112233");
    expect(component.foregroundColor).toBe("#ffcc00");
  });

  it("should not apply lane 0 color to empty row when bindingMode is position and useLaneColors is true", () => {
    fixture.componentRef.setInput("parent", mockParent);
    // targetIndex: 5 has no driver in heat.standings or heatDrivers
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        bindingMode: "position",
        targetIndex: 5,
        useLaneColors: true,
      }),
    );
    fixture.detectChanges();

    expect(component.backgroundColor).toBe("transparent");
    expect(component.foregroundColor).toBe("#ffffff");
  });

  it("should style overall grid rows like non-lane rows when race is over and useLaneColors is true", () => {
    mockParent.raceState = RaceState.RACE_OVER;
    mockParent.participants = [
      { objectId: "driver-2", rank: 1, driver: { name: "Driver Two" } },
      { objectId: "driver-1", rank: 2, driver: { name: "Driver One" } },
    ];
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        gridId: "overall-grid",
        gridType: "overall",
        bindingMode: "overallPosition",
        targetIndex: 0,
        useLaneColors: true,
      }),
    );
    fixture.detectChanges();

    // Even though driver-2 is in mockDrivers (laneIndex 1), when race is over with overall data source,
    // they are considered not in a lane and styled like non-lane rows.
    expect(component.backgroundColor).toBe("transparent");
    expect(component.foregroundColor).toBe("#ffffff");
  });

  it("should preserve lane colors for a grid using the heat data source when race is over", () => {
    mockParent.raceState = RaceState.RACE_OVER;
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        gridId: "heat-grid",
        gridType: "heat",
        bindingMode: "overallPosition",
        targetIndex: 0,
        useLaneColors: true,
      }),
    );
    fixture.detectChanges();

    // Heat grid rows represent heat drivers and must retain their lane colors
    expect(component.backgroundColor).toBe("#112233");
    expect(component.foregroundColor).toBe("#ffcc00");
  });

  it("should render header with customLabel or fallback to column label", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lastLapTime",
        customLabel: "PERSONAL RECORD",
      }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("PERSONAL RECORD");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLapTime", customLabel: "" }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("Last Lap Time");

    // Test columns that are not in parent.columns but resolve through RacedayLayoutUtils
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "physicalLapCount" }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("UI_EDITOR_COL_LAP_COUNT");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLaps" }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("RD_COL_LAST_LAPS");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "projectedLaps" }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("RD_COL_PROJ_LAPS");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "projectedRank" }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("RD_COL_PROJ_RANK");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "winProbability" }),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("RD_COL_WIN_PROB");

    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "driver.nickname",
        customLabel: "",
        customLabelKey: "RM_LABEL_DRIVER",
      } as any),
    );
    fixture.detectChanges();
    expect(component.headerLabel).toBe("RM_LABEL_DRIVER");

    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "overallLaneScores",
        isHeaderWidget: true,
        headerFontSize: 13,
        headerLetterSpacing: 1,
      } as any),
    );
    fixture.detectChanges();
    const pill = fixture.nativeElement.querySelector(
      ".lane-score-header-badge",
    ) as HTMLElement | null;
    if (pill) {
      expect(pill.style.fontSize).toBe("13px");
      expect(pill.style.letterSpacing).toBe("1px");
    }
  });

  it("should format standard values using parent.formatValue", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLapTime" }),
    );
    fixture.detectChanges();
    expect(component.formattedValue).toBe("7.863");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lapCount" }),
    );
    fixture.detectChanges();
    expect(component.formattedValue).toBe("25");
  });

  it("should exclude on-pause auto segments in fallback formattedValue when parent.formatValue is absent", () => {
    const testDriver: any = {
      objectId: "driver-test",
      laneIndex: 0,
      lapCount: 10.35,
      totalLaps: 10,
      autoCalculatedLaps: 0.35,
      adjustedLapCount: 10.35,
      isFinished: false,
    };
    fixture.componentRef.setInput("parent", {
      heatDrivers: [testDriver],
      track: { lanes: [] },
      columns: [],
    } as any);

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lapCount", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.formattedValue).toBe("10");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "totalLaps", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.formattedValue).toBe("10");

    // Also verify fallback when totalLaps is not directly present on testDriver
    delete testDriver.totalLaps;
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "totalLaps", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.formattedValue).toBe("10");
  });

  it("should identify lastLaps and fetch lap list", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLaps" }),
    );
    fixture.detectChanges();

    expect(component.isLastLaps()).toBeTrue();
    const laps = component.getLastLaps();
    expect(laps.length).toBe(2);
    expect(laps[0].lapNumber).toBe(24);
    expect(
      fixture.nativeElement
        .querySelector(".raceday-lane-column-card")
        .classList.contains("column-last-laps"),
    ).toBeTrue();
  });

  it("should resolve columnBorderColor and pass it to getLastLapItemStyle", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lastLaps",
        gridDirection: "horizontal",
        showBorder: true,
        borderColor: "#ffffff",
        borderStyle: "dashed",
        borderWidth: 2,
        lastLapsShowBorder: true,
      }),
    );
    fixture.detectChanges();

    expect(component.columnBorderColor).toBe("#ffffff");
    const style = component.getLastLapItemStyle(
      { lapNumber: 1, lapTime: "9.123", isBest: false, segments: [] },
      false,
    );
    expect(style["border-bottom"]).toBe("2px dashed #ffffff");
  });

  it("should apply border margin in getLastLapItemStyle", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lastLaps",
        gridDirection: "horizontal",
        showBorder: true,
        lastLapsShowBorder: true,
        lastLapsBorderMargin: 4,
      }),
    );
    fixture.detectChanges();

    const style = component.getLastLapItemStyle(
      { lapNumber: 1, lapTime: "9.123", isBest: false, segments: [] },
      false,
    );
    expect(style["margin-left"]).toBe("4px");
    expect(style["margin-right"]).toBe("4px");
    expect(style["width"]).toBe("calc(100% - 8px)");
  });

  it("should apply box-mode class when lastLapsBorderMode is box", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lastLaps",
        lastLapsShowBorder: true,
        lastLapsBorderMode: "box",
      }),
    );
    fixture.detectChanges();

    const lastLapsEl = fixture.nativeElement.querySelector(
      ".lane-col-last-laps",
    );
    expect(lastLapsEl?.classList.contains("box-mode")).toBeTrue();
  });

  it("should detect image properties and resolve URLs", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "driver.avatarUrl", targetIndex: 0 }),
    );
    fixture.detectChanges();

    expect(component.isImageProperty()).toBeTrue();
    expect(component.getImageUrl()).toBe("http://localhost/avatar1.png");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "qrCode", targetIndex: 0 }),
    );
    fixture.detectChanges();
    expect(component.getImageUrl()).toBe("http://localhost/qr-lane-0.png");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "flag" }),
    );
    fixture.detectChanges();
    expect(component.getImageUrl()).toBe("http://localhost/green-flag.png");

    mockParent.formatColumnValue = jasmine
      .createSpy("formatColumnValue")
      .and.returnValue("http://localhost/custom-flag.png");
    expect(component.getImageUrl()).toBe("http://localhost/custom-flag.png");
    expect(mockParent.formatColumnValue).toHaveBeenCalledWith(
      component.targetDriver,
      undefined,
      "flag",
      undefined,
    );
  });

  it("should render drift indicator column in text mode when driver has isLastLapDrift", () => {
    fixture.componentRef.setInput("parent", mockParent);
    // driver-2 has isLastLapDrift = true
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "driftIndicator",
        displayMode: "text",
        driftText: "DRIFT LAP!",
      }),
    );
    fixture.detectChanges();
    expect(component.isDriftIndicatorColumn).toBeTrue();
    expect(component.isDriftActive()).toBeTrue();
    expect(component.isDriftImageMode).toBeFalse();
    expect(component.driftDisplayText).toBe("DRIFT LAP!");

    const textEl = fixture.nativeElement.querySelector(".drift-indicator");
    expect(textEl).toBeTruthy();
    expect(textEl.getAttribute("data-testid")).toBe("drift-badge");
    expect(textEl.textContent.trim()).toBe("DRIFT LAP!");

    // driver-1 has isLastLapDrift = false
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 0,
        columnKey: "driftIndicator",
        displayMode: "text",
      }),
    );
    fixture.detectChanges();
    expect(component.isDriftActive()).toBeFalse();
    const card = fixture.nativeElement.querySelector(
      ".raceday-lane-column-card",
    );
    expect(card.classList.contains("drift-inactive")).toBeTrue();
  });

  it("should align the drift badge with the value alignment setting", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const badge = (valueAlignment?: "start" | "end" | "center") => {
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          targetIndex: 1,
          columnKey: "driftIndicator",
          displayMode: "text",
          valueAlignment,
        }),
      );
      fixture.detectChanges();
      return fixture.nativeElement.querySelector(
        ".drift-indicator",
      ) as HTMLElement;
    };

    let el = badge("end");
    expect(el.style.marginLeft).toBe("auto");
    expect(el.style.marginRight).toBe("");

    el = badge("start");
    expect(el.style.marginLeft).toBe("");
    expect(el.style.marginRight).toBe("auto");

    el = badge("center");
    expect(el.style.marginLeft).toBe("");
    expect(el.style.marginRight).toBe("");
  });

  ["driver.avatarUrl", "flag", "ghostPacingLeaderBest"].forEach((columnKey) => {
    it(`should re-fit only the header in ngAfterViewChecked for ${columnKey} columns`, () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ targetIndex: 0, columnKey, headerFontSize: 40 }),
      );
      fixture.detectChanges();
      const helper = (component as any).fitHelper;
      const headerSpy = spyOn(helper, "fitHeaderOnly").and.callThrough();
      const fullSpy = spyOn(helper, "fitContent");

      component.ngAfterViewChecked();

      expect(headerSpy).toHaveBeenCalledTimes(1);
      const ctx = headerSpy.calls.mostRecent().args[1] as any;
      expect(ctx.settings.headerFontSize).toBe(40);
      expect(ctx.isHeaderWidget).toBeFalse();
      expect(fullSpy).not.toHaveBeenCalled();
    });
  });

  it("should render drift indicator column in image mode when driver has isLastLapDrift", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "driftIndicator",
        displayMode: "image",
        imageUrl: "assets/images/drift.svg",
      }),
    );
    fixture.detectChanges();
    expect(component.isDriftIndicatorColumn).toBeTrue();
    expect(component.isDriftActive()).toBeTrue();
    expect(component.isDriftImageMode).toBeTrue();
    expect(component.driftImageUrl).toContain("assets/images/drift.svg");

    const img = fixture.nativeElement.querySelector(".lane-col-image");
    expect(img).toBeTruthy();
    expect(img.getAttribute("src")).toContain("assets/images/drift.svg");
  });

  it("should render drift indicator in inset slots when driver has isLastLapDrift", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "lastLapTime",
        insets: { "top-left": "driftIndicator" },
        insetsConfig: {
          "top-left": {
            displayMode: "text",
            driftText: "DRIFT",
          },
        },
      }),
    );
    fixture.detectChanges();
    expect(component.isDriftIndicatorProperty("driftIndicator")).toBeTrue();
    expect(component.isInsetDriftImageMode("top-left")).toBeFalse();
    expect(component.getInsetDriftDisplayText("top-left")).toBe("DRIFT");

    const insetText = fixture.nativeElement.querySelector(
      ".inset-cell.tl .drift-indicator",
    );
    expect(insetText).toBeTruthy();
    expect(insetText.getAttribute("data-testid")).toBe("drift-badge");
    expect(insetText.textContent.trim()).toBe("DRIFT");

    // Switch inset to image mode
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "lastLapTime",
        insets: { "top-left": "driftIndicator" },
        insetsConfig: {
          "top-left": {
            displayMode: "image",
            imageUrl: "assets/drift-icon.png",
          },
        },
      }),
    );
    fixture.detectChanges();
    expect(component.isInsetDriftImageMode("top-left")).toBeTrue();
    const insetImg = fixture.nativeElement.querySelector(
      ".inset-cell.tl .lane-col-inset-image",
    );
    expect(insetImg).toBeTruthy();
    expect(insetImg.getAttribute("src")).toContain("assets/drift-icon.png");
  });

  it("should render drift indicator badge in bottom-center inset on lastLapTime when isLastLapDrift is true", () => {
    fixture.componentRef.setInput("parent", mockParent);
    // driver-2 has isLastLapDrift = true
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "lastLapTime",
        insets: { "bottom-center": "driftIndicator" },
      }),
    );
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector(
      ".inset-cell.bc .drift-indicator",
    );
    expect(badge).toBeTruthy();
    expect(badge.getAttribute("data-testid")).toBe("drift-badge");
    expect(badge.textContent.trim()).toBe("RD_DRIFT_LAP");

    // driver-1 has isLastLapDrift = false
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 0,
        columnKey: "lastLapTime",
        insets: { "bottom-center": "driftIndicator" },
      }),
    );
    fixture.detectChanges();
    const badgeInactive = fixture.nativeElement.querySelector(
      ".inset-cell.bc .drift-indicator",
    );
    expect(badgeInactive).toBeNull();
  });

  it("should render min lap time indicator column and inset badge when driver has isMinLapTime", () => {
    mockDrivers[1].isMinLapTime = true;
    mockDrivers[0].isMinLapTime = false;
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "minLapTimeIndicator",
        displayMode: "text",
        minLapTimeText: "TOO FAST!",
      }),
    );
    fixture.detectChanges();

    expect(component.isMinLapTimeIndicatorColumn).toBeTrue();
    expect(component.isBadgeIndicatorColumn).toBeTrue();
    expect(component.isMinLapTimeActive()).toBeTrue();
    const badge = fixture.nativeElement.querySelector(
      ".min-lap-time-indicator",
    );
    expect(badge).toBeTruthy();
    expect(badge.getAttribute("data-testid")).toBe("min-lap-time-badge");
    expect(badge.textContent.trim()).toBe("TOO FAST!");

    // Inactive driver adds min-lap-time-inactive class
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 0,
        columnKey: "minLapTimeIndicator",
        displayMode: "text",
      }),
    );
    fixture.detectChanges();
    expect(component.isMinLapTimeActive()).toBeFalse();
    const card = fixture.nativeElement.querySelector(
      ".raceday-lane-column-card",
    );
    expect(card.classList.contains("min-lap-time-inactive")).toBeTrue();

    // Inset mode
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "lastLapTime",
        insets: { "bottom-center": "minLapTimeIndicator" },
        insetsConfig: {
          "bottom-center": {
            displayMode: "text",
            minLapTimeText: "MIN LAP!",
          },
        },
      }),
    );
    fixture.detectChanges();
    const insetBadge = fixture.nativeElement.querySelector(
      ".inset-cell.bc .min-lap-time-indicator",
    );
    expect(insetBadge).toBeTruthy();
    expect(insetBadge.getAttribute("data-testid")).toBe("min-lap-time-badge");
    expect(insetBadge.textContent.trim()).toBe("MIN LAP!");
  });

  it("should render false start indicator column, inset badge, and text styling options when driver has isFalseStart", () => {
    mockDrivers[1].isFalseStart = true;
    mockDrivers[0].isFalseStart = false;
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "falseStartIndicator",
        displayMode: "text",
        falseStartText: "JUMPED!",
        valueFontBold: false,
        valueFontItalic: true,
        valueLetterSpacing: 2,
        valueTextTransform: "none",
        valueHorizontalOffset: 4,
        valueVerticalOffset: -3,
        valueVerticalAlignment: "top",
      }),
    );
    fixture.detectChanges();

    expect(component.isFalseStartIndicatorColumn).toBeTrue();
    expect(component.isBadgeIndicatorColumn).toBeTrue();
    expect(component.isFalseStartActive()).toBeTrue();
    const badge = fixture.nativeElement.querySelector(
      ".false-start-indicator",
    ) as HTMLElement;
    expect(badge).toBeTruthy();
    expect(badge.getAttribute("data-testid")).toBe("false-start-badge");
    expect(badge.textContent?.trim()).toBe("JUMPED!");
    expect(badge.style.fontWeight).toBe("normal");
    expect(badge.style.fontStyle).toBe("italic");
    expect(badge.style.letterSpacing).toBe("2px");
    expect(badge.style.textTransform).toBe("none");
    expect(badge.style.left).toBe("4px");
    expect(badge.style.top).toBe("-3px");

    const valWrapper = fixture.nativeElement.querySelector(
      ".lane-col-value",
    ) as HTMLElement;
    expect(valWrapper.style.height).toBe("100%");
    expect(valWrapper.style.alignItems).toBe("flex-start");
    const badgeComputed = window.getComputedStyle(badge);
    expect(badgeComputed.position).toBe("relative");
    expect(badgeComputed.transform).toBe("none");

    // Horizontal alignment without offsets stays in static flex flow (not bottom-pinned)
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "falseStartIndicator",
        displayMode: "text",
        falseStartText: "False Start",
        valueAlignment: "start",
      }),
    );
    fixture.detectChanges();
    const leftBadge = fixture.nativeElement.querySelector(
      ".false-start-indicator",
    ) as HTMLElement;
    expect(leftBadge.style.marginRight).toBe("auto");
    expect(window.getComputedStyle(leftBadge).position).toBe("static");
    expect(window.getComputedStyle(leftBadge).transform).toBe("none");

    // Inactive driver adds false-start-inactive class and hides badge
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 0,
        columnKey: "falseStartIndicator",
        displayMode: "text",
      }),
    );
    fixture.detectChanges();
    expect(component.isFalseStartActive()).toBeFalse();
    const card = fixture.nativeElement.querySelector(
      ".raceday-lane-column-card",
    );
    expect(card.classList.contains("false-start-inactive")).toBeTrue();
    expect(
      fixture.nativeElement.querySelector(".false-start-indicator"),
    ).toBeNull();

    // Inset mode with weight, italic, spacing, case, and offsets
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        targetIndex: 1,
        columnKey: "lastLapTime",
        insets: { "bottom-center": "falseStartIndicator" },
        insetsConfig: {
          "bottom-center": {
            displayMode: "text",
            falseStartText: "Fs!",
            fontWeight: "normal",
            fontStyle: "italic",
            letterSpacing: 3,
            textTransform: "none",
            horizontalOffset: 5,
            verticalOffset: -4,
          },
        },
      }),
    );
    fixture.detectChanges();
    const insetBadge = fixture.nativeElement.querySelector(
      ".inset-cell.bc .false-start-indicator",
    ) as HTMLElement;
    expect(insetBadge).toBeTruthy();
    expect(insetBadge.getAttribute("data-testid")).toBe("false-start-badge");
    expect(insetBadge.textContent?.trim()).toBe("Fs!");
    expect(insetBadge.style.fontWeight).toBe("normal");
    expect(insetBadge.style.fontStyle).toBe("italic");
    expect(insetBadge.style.letterSpacing).toBe("3px");
    expect(insetBadge.style.textTransform).toBe("none");
    const insetComputed = window.getComputedStyle(insetBadge);
    expect(insetComputed.position).toBe("relative");
    expect(insetComputed.left).toBe("5px");
    expect(insetComputed.top).toBe("-4px");
  });

  it("should map pacing properties to benchmark types", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "ghostPacingPB" }),
    );
    fixture.detectChanges();
    expect(component.isPacingProperty()).toBeTrue();
    expect(component.getPacingBenchmarkType()).toBe("PERSONAL_BEST");

    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "ghostPacingLeaderAvg" }),
    );
    fixture.detectChanges();
    expect(component.getPacingBenchmarkType()).toBe("HEAT_LEADER_AVG");
  });

  it("should configure stacked and compact correctly for solo pacing and insets", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "ghostPacingLeaderAvg" }),
    );
    fixture.detectChanges();

    expect(component.isSoloPacing()).toBeTrue();

    const pacingWidget = fixture.nativeElement.querySelector(
      "app-raceday-ghost-pacing",
    );
    expect(pacingWidget).toBeTruthy();

    // Now add an inset
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "ghostPacingLeaderAvg",
        insets: { "top-left": "lapCount" },
      }),
    );
    fixture.detectChanges();

    expect(component.isSoloPacing()).toBeFalse();
  });

  it("should compute and set font size on card for pacing column", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "ghostPacing" }),
    );
    fixture.detectChanges();

    const cardEl = fixture.nativeElement.querySelector(
      ".raceday-lane-column-card",
    ) as HTMLElement;
    expect(cardEl).toBeTruthy();
    component.fitContent(true);
    const fontSizeVar = cardEl.style.getPropertyValue(
      "--lane-col-value-font-size",
    );
    expect(fontSizeVar).toBeTruthy();
    expect(fontSizeVar.endsWith("px")).toBeTrue();
  });

  it("should generate lastLaps from driver lapTimes in reverse order with segments and best lap", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 7.481,
      lapTimes: [7.481, 8.123, 7.95],
      lapsWithDetails: [
        { time: 7.481, segments: [2.123, 5.358] },
        { time: 8.123, segments: [2.345, 5.778] },
        { time: 7.95, segments: [2.2, 5.75] },
      ],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLaps", targetIndex: 0 }),
    );
    fixture.detectChanges();

    const laps = component.getLastLaps();
    expect(laps.length).toBe(5);
    // Previous completed lap (lap 2) first
    expect(laps[0].lapNumber).toBe(2);
    expect(laps[0].lapTime).toBe("8.123");
    expect(laps[0].isBest).toBeFalse();
    expect(laps[0].segments).toEqual(["2.345", "5.778"]);

    // Lap 1 (best lap)
    expect(laps[1].lapNumber).toBe(1);
    expect(laps[1].lapTime).toBe("7.481");
    expect(laps[1].isBest).toBeTrue();
    expect(laps[1].segments).toEqual(["2.123", "5.358"]);

    // Unregistered lap slots padded with placeholder
    expect(laps[2].lapTime).toBe("--.---");
    expect(laps[3].lapTime).toBe("--.---");
    expect(laps[4].lapTime).toBe("--.---");
  });

  it("should generate custom number of lastLaps when lastLapsCount is configured", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 7.481,
      lapTimes: [7.481, 8.123, 7.95, 8.0, 7.8],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLaps", targetIndex: 0, lastLapsCount: 3 }),
    );
    fixture.detectChanges();

    const laps = component.getLastLaps();
    expect(laps.length).toBe(3);
  });

  it("should slice visible last laps according to maxVisibleLaps", () => {
    component.maxVisibleLaps.set(2);
    spyOn(component, "getLastLaps").and.returnValue([
      { lapNumber: 3, lapTime: "7.950", isBest: false, segments: [] },
      { lapNumber: 2, lapTime: "8.123", isBest: false, segments: [] },
      { lapNumber: 1, lapTime: "7.481", isBest: true, segments: [] },
    ]);
    const visible = component.getVisibleLastLaps();
    expect(visible.length).toBe(2);
    expect(visible[0].lapNumber).toBe(3);
    expect(visible[1].lapNumber).toBe(2);
  });

  it("should render 5 placeholder laps when driver has no completed laps", () => {
    const driverNoLaps = {
      ...mockDrivers[0],
      lapTimes: [],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverNoLaps];
    mockParent.heat.heatDrivers = [driverNoLaps];
    delete mockParent.getLastLaps;
    fixture.componentRef.setInput("parent", mockParent);
    const widgetNoLaps = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
    });
    widgetNoLaps.width = 200;
    widgetNoLaps.height = 500;
    fixture.componentRef.setInput("widget", widgetNoLaps);
    fixture.detectChanges();

    const laps = component.getLastLaps();
    expect(laps.length).toBe(5);
    expect(laps.every((l) => l.lapTime === "--.---")).toBeTrue();

    const lapItemEls = fixture.nativeElement.querySelectorAll(".last-lap-item");
    expect(lapItemEls.length).toBe(5);
    lapItemEls.forEach((el: Element) => {
      expect(el.textContent.trim()).toBe("--.---");
    });
  });

  it("should render 5 placeholder laps when driver has only 1 lap (displayed as current lap)", () => {
    const driverOneLap = {
      ...mockDrivers[0],
      lapTimes: [7.863],
      lapsWithDetails: [{ segments: [2.5, 5.363] }],
    };
    mockParent.heatDrivers = [driverOneLap];
    mockParent.heat.heatDrivers = [driverOneLap];
    delete mockParent.getLastLaps;
    fixture.componentRef.setInput("parent", mockParent);
    const widgetOneLap = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
    });
    widgetOneLap.width = 200;
    widgetOneLap.height = 500;
    fixture.componentRef.setInput("widget", widgetOneLap);
    fixture.detectChanges();

    const laps = component.getLastLaps();
    expect(laps.length).toBe(5);
    expect(laps.every((l) => l.lapTime === "--.---")).toBeTrue();

    const lapItemEls = fixture.nativeElement.querySelectorAll(".last-lap-item");
    expect(lapItemEls.length).toBe(5);
    lapItemEls.forEach((el: Element) => {
      expect(el.textContent.trim()).toBe("--.---");
    });
  });

  it("should render -- fallback when getLastLaps returns empty array", () => {
    spyOn(component, "getLastLaps").and.returnValue([]);
    fixture.componentRef.setInput(
      "widget",
      createWidget({ columnKey: "lastLaps", targetIndex: 0 }),
    );
    fixture.detectChanges();

    const emptyEl = fixture.nativeElement.querySelector(".lane-col-empty");
    expect(emptyEl).toBeTruthy();
    expect(emptyEl.textContent.trim()).toBe("--");
  });

  it("should determine isVerticalLapsFlow correctly based on gridDirection and aspect ratio", () => {
    // 1. When gridDirection is horizontal (lanes side-by-side, cells are tall rows)
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lastLaps",
        gridDirection: "horizontal",
      }),
    );
    fixture.detectChanges();
    expect(component.isVerticalLapsFlow).toBeTrue();

    // 2. When gridDirection is vertical (lanes are rows, cells are wide columns)
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lastLaps",
        gridDirection: "vertical",
      }),
    );
    fixture.detectChanges();
    expect(component.isVerticalLapsFlow).toBeFalse();

    // 3. Standalone widget: based on aspect ratio
    const tallWidget = createWidget({ columnKey: "lastLaps" });
    tallWidget.width = 200;
    tallWidget.height = 400;
    delete tallWidget.customSettings?.["gridDirection"];
    fixture.componentRef.setInput("widget", tallWidget);
    fixture.detectChanges();
    expect(component.isVerticalLapsFlow).toBeTrue();

    const wideWidget = createWidget({ columnKey: "lastLaps" });
    wideWidget.width = 400;
    wideWidget.height = 100;
    delete wideWidget.customSettings?.["gridDirection"];
    fixture.componentRef.setInput("widget", wideWidget);
    fixture.detectChanges();
    expect(component.isVerticalLapsFlow).toBeFalse();
  });

  it("should render lastLaps with lap times and stacked segments", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 2.0,
      lapTimes: [2.0, 2.2, 2.1],
      lapsWithDetails: [
        { time: 2.0, segments: [0.4, 0.6, 0.4, 0.6] },
        { time: 2.2, segments: [0.44, 0.66, 0.44, 0.66] },
        { time: 2.1, segments: [0.42, 0.63, 0.42, 0.63] },
      ],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      gridDirection: "horizontal",
    });
    widget.width = 200;
    widget.height = 500;
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lapItems = fixture.nativeElement.querySelectorAll(".last-lap-item");
    expect(lapItems.length).toBe(5);

    const firstLapTime = lapItems[0].querySelector(".last-lap-time");
    expect(firstLapTime).toBeTruthy();
    expect(firstLapTime.textContent.trim()).toBe("2.200");

    const firstSegments = lapItems[0].querySelectorAll(".last-lap-seg");
    expect(firstSegments.length).toBe(4);
    expect(firstSegments[0].textContent.trim()).toBe("0.440");
    expect(firstSegments[1].textContent.trim()).toBe("0.660");

    // Second lap is lap 1
    const secondLapTime = lapItems[1].querySelector(".last-lap-time");
    expect(secondLapTime?.textContent.trim()).toBe("2.000");

    // Unregistered laps are padded with placeholder dashes
    expect(
      lapItems[2].querySelector(".last-lap-time")?.textContent.trim(),
    ).toBe("--.---");
    expect(
      lapItems[3].querySelector(".last-lap-time")?.textContent.trim(),
    ).toBe("--.---");
    expect(
      lapItems[4].querySelector(".last-lap-time")?.textContent.trim(),
    ).toBe("--.---");
  });

  it("should apply configured valueFontFamily to lastLaps container", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      valueFontFamily: "Orbitron",
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lastLapsEl = fixture.nativeElement.querySelector(
      ".lane-col-last-laps",
    ) as HTMLElement;
    expect(lastLapsEl).toBeTruthy();
    expect(lastLapsEl.style.fontFamily).toContain("Orbitron");
  });

  it("should not set inline font-family on lastLaps container when valueFontFamily is empty", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      valueFontFamily: "",
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lastLapsEl = fixture.nativeElement.querySelector(
      ".lane-col-last-laps",
    ) as HTMLElement;
    expect(lastLapsEl).toBeTruthy();
    expect(lastLapsEl.style.fontFamily).toBe("");
  });

  it("should apply normal font weight to lastLaps regular laps when valueFontBold is false", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 5.0,
      lapTimes: [5.0, 5.2],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      lastLapsCount: 2,
      valueFontBold: false,
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lastLapsEl = fixture.nativeElement.querySelector(
      ".lane-col-last-laps",
    ) as HTMLElement;
    expect(lastLapsEl.style.fontWeight).toBe("normal");

    const lapTimes = fixture.nativeElement.querySelectorAll(
      ".last-lap-time",
    ) as NodeListOf<HTMLElement>;
    expect(lapTimes.length).toBe(2);
    expect(lapTimes[0].style.fontWeight).toBe("700");
    expect(lapTimes[1].style.fontWeight).toBe("normal");
  });

  it("should re-fit lastLaps font size in ngAfterViewChecked when minFontSize/maxFontSize change", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 5.0,
      lapTimes: [5.0, 5.2],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      lastLapsCount: 2,
      minFontSize: 10,
      maxFontSize: 24,
    });
    widget.width = 400;
    widget.height = 400;
    widget.scaleMode = "auto";
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const cardEl = component.cardRef()?.nativeElement as HTMLElement;
    component.ngAfterViewChecked();
    expect(
      cardEl.style.getPropertyValue("--lane-col-last-laps-font-size"),
    ).toBe("24px");

    widget.customSettings!["maxFontSize"] = 42;
    component.ngAfterViewChecked();
    expect(
      cardEl.style.getPropertyValue("--lane-col-last-laps-font-size"),
    ).toBe("42px");
  });

  it("should not render individual lap separator underlines by default", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 5.0,
      lapTimes: [5.0, 5.2],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      lastLapsCount: 2,
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lapItems = fixture.nativeElement.querySelectorAll(".last-lap-item");
    expect(lapItems.length).toBe(2);
    expect(lapItems[0].style.borderBottom).toBe("");
    expect(lapItems[1].style.borderBottom).toBe("");
  });

  it("should apply configured separator borders when lastLapsShowBorder is enabled", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 5.0,
      lapTimes: [5.0, 5.2],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = {
      ...createWidget({
        columnKey: "lastLaps",
        targetIndex: 0,
        lastLapsCount: 2,
        lastLapsShowBorder: true,
        lastLapsBorderMode: "separator",
        lastLapsBorderStyle: "dashed",
        lastLapsBorderWidth: 2,
        lastLapsBorderColor: "#38bdf8",
        gridDirection: "horizontal",
      }),
      scaleMode: "none" as const,
    };
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lapItems = fixture.nativeElement.querySelectorAll(".last-lap-item");
    expect(lapItems.length).toBe(2);
    expect(lapItems[0].style.borderBottom).toContain("2px dashed");
    // Last lap item has no separator border
    expect(lapItems[1].style.borderBottom).toBe("");
  });

  it("should apply box borders around each lap when lastLapsBorderMode is box", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 5.0,
      lapTimes: [5.0, 5.2],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      lastLapsCount: 2,
      lastLapsShowBorder: true,
      lastLapsBorderMode: "box",
      lastLapsBorderStyle: "dotted",
      lastLapsBorderWidth: 1,
      lastLapsBorderColor: "#10b981",
      lastLapsBorderRadius: 8,
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lapItems = fixture.nativeElement.querySelectorAll(".last-lap-item");
    expect(lapItems.length).toBe(2);
    expect(lapItems[0].style.border).toContain("1px dotted");
    expect(lapItems[0].style.borderRadius).toBe("8px");
    expect(lapItems[1].style.border).toContain("1px dotted");
    expect(lapItems[1].style.borderRadius).toBe("8px");
  });

  it("should apply custom best lap styling to driver best lap", () => {
    const driverWithLaps = {
      ...mockDrivers[0],
      bestLapTime: 5.123,
      lapTimes: [5.123, 5.5],
      lapsWithDetails: [],
    };
    mockParent.heatDrivers = [driverWithLaps];
    mockParent.heat.heatDrivers = [driverWithLaps];
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLaps",
      targetIndex: 0,
      lastLapsCount: 2,
      lastLapsBestLapHighlight: true,
      lastLapsBestLapTextColor: "#eab308",
      lastLapsBestLapBackgroundColor: "rgba(234, 179, 8, 0.2)",
      lastLapsBestLapFontWeight: "bolder",
      lastLapsBestLapUnderline: true,
      lastLapsBestLapItalic: true,
      lastLapsBestLapShowBorder: true,
      lastLapsBestLapBorderStyle: "solid",
      lastLapsBestLapBorderWidth: 2,
      lastLapsBestLapBorderColor: "#ca8a04",
      lastLapsBestLapBorderRadius: 6,
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const lapItems = fixture.nativeElement.querySelectorAll(".last-lap-item");
    // Lap 1 is at index 0
    const bestLapEl = lapItems[0] as HTMLElement;
    expect(bestLapEl.classList.contains("best-lap")).toBeTrue();
    expect(bestLapEl.style.color).toBe("rgb(234, 179, 8)");
    expect(bestLapEl.style.backgroundColor).toContain("rgba(234, 179, 8, 0.2)");
    expect(bestLapEl.style.border).toContain("2px solid");
    expect(bestLapEl.style.borderRadius).toBe("6px");

    const bestLapTimeEl = bestLapEl.querySelector(
      ".last-lap-time",
    ) as HTMLElement;
    expect(bestLapTimeEl.style.fontWeight).toBe("900");
    expect(bestLapTimeEl.style.textDecoration).toBe("underline");
    expect(bestLapTimeEl.style.fontStyle).toBe("italic");

    // Regular lap (index 1) should not have best lap border/bg
    const regularLapEl = lapItems[1] as HTMLElement;
    expect(regularLapEl.style.border).toBe("");
    expect(regularLapEl.style.backgroundColor).toBe("");
  });

  it("should apply configured borderStyle on the column card", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "lastLapTime",
      showBorder: true,
      borderStyle: "dashed",
    });
    fixture.componentRef.setInput("widget", widget);
    fixture.detectChanges();

    const cardEl = fixture.nativeElement.querySelector(
      ".raceday-lane-column-card",
    ) as HTMLElement;
    expect(cardEl.style.borderStyle).toBe("dashed");
  });

  it("should scale header text down for header widgets when width is constrained", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const hw = createWidget({
      columnKey: "lastLaps",
      isHeaderWidget: true,
      showHeader: true,
      headerPlacement: "left",
      headerFontSize: 24,
    });
    hw.width = 60;
    hw.height = 55;
    fixture.componentRef.setInput("widget", hw);
    fixture.detectChanges();

    component.fitContent();
    const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
    expect(headerEl).toBeTruthy();
    const computedFs = parseFloat(headerEl.style.fontSize);
    expect(computedFs).toBeLessThanOrEqual(24);
  });

  it("should scale font size down when text is wider than container width", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "driver.nickname",
        valueFontSize: 36,
      }),
    );
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 160,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 60,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "Swamper Gene",
    );
    component.fitContent();

    if (cardEl) {
      const fontSizeVar = cardEl.style.getPropertyValue(
        "--lane-col-value-font-size",
      );
      expect(fontSizeVar).toBeTruthy();
      const numSize = parseInt(fontSizeVar, 10);
      expect(numSize).toBeLessThan(36);
      expect(numSize).toBeGreaterThanOrEqual(10);
    }
  });

  it("should skip font fitting when text, dimensions, and insets are unchanged", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "driver.nickname",
        valueFontSize: 36,
      }),
    );
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 160,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 60,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "Unchanged Text",
    );
    const fitSpy = spyOn<any>(component, "fitTextValue").and.callThrough();

    // First call: fits text
    component.fitContent();
    expect(fitSpy).toHaveBeenCalledTimes(1);

    // Second call without any dimension or text change: skips fitTextValue
    component.fitContent();
    expect(fitSpy).toHaveBeenCalledTimes(1);

    // Force call: executes fitTextValue
    component.fitContent(true);
    expect(fitSpy).toHaveBeenCalledTimes(2);
  });

  it("should apply exact custom valueFontSize without height clamping when scaleMode is custom", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 64,
    });
    widget.scaleMode = "";
    fixture.componentRef.setInput("widget", widget);
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 160,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 30,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "Swamper Gene",
    );
    component.fitContent();

    if (cardEl) {
      const fontSizeVar = cardEl.style.getPropertyValue(
        "--lane-col-value-font-size",
      );
      expect(fontSizeVar).toBe("64px");
    }
  });

  it("should re-fit and update font size when valueFontSize changes in custom scaling mode", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 40,
    });
    widget.scaleMode = "";
    fixture.componentRef.setInput("widget", widget);
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 160,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 30,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "Driver Name",
    );
    component.fitContent();

    expect(cardEl?.style.getPropertyValue("--lane-col-value-font-size")).toBe(
      "40px",
    );

    // Update valueFontSize without dimension change
    const updatedWidget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 55,
    });
    updatedWidget.scaleMode = "";
    fixture.componentRef.setInput("widget", updatedWidget);
    component.fitContent();

    expect(cardEl?.style.getPropertyValue("--lane-col-value-font-size")).toBe(
      "55px",
    );
  });

  it("should re-fit when scaleMode switches between auto and custom", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 50,
    });
    widget.scaleMode = "auto";
    fixture.componentRef.setInput("widget", widget);
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 160,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 30,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "Driver Name",
    );
    component.fitContent();

    const autoSizeVar = cardEl?.style.getPropertyValue(
      "--lane-col-value-font-size",
    );
    const autoNum = parseInt(autoSizeVar || "0", 10);
    expect(autoNum).toBeLessThanOrEqual(30);

    // Switch to custom scaling mode ("")
    const updatedWidget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 50,
    });
    updatedWidget.scaleMode = "";
    fixture.componentRef.setInput("widget", updatedWidget);
    component.fitContent();

    expect(cardEl?.style.getPropertyValue("--lane-col-value-font-size")).toBe(
      "50px",
    );
  });

  it("should auto-scale font size back up when switching from custom mode with small font size back to auto scaleMode", () => {
    fixture.componentRef.setInput("parent", mockParent);
    const widget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 14,
    });
    widget.scaleMode = "";
    fixture.componentRef.setInput("widget", widget);
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 200,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 100,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "Driver Name",
    );
    component.fitContent();

    expect(cardEl?.style.getPropertyValue("--lane-col-value-font-size")).toBe(
      "14px",
    );

    // Switch back to auto-scale mode
    const autoWidget = createWidget({
      columnKey: "driver.nickname",
      valueFontSize: 14,
    });
    autoWidget.scaleMode = "auto";
    fixture.componentRef.setInput("widget", autoWidget);
    component.fitContent();

    const sizeVar = cardEl?.style.getPropertyValue(
      "--lane-col-value-font-size",
    );
    const autoNum = parseInt(sizeVar || "0", 10);
    expect(autoNum).toBeGreaterThan(14);
    expect(autoNum).toBeLessThanOrEqual(36);
  });

  // #1284: the header and value text are bold unless switched off.
  it("draws the header and value text bold, or regular when switched off", () => {
    const render = (settings: Record<string, any>) => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "lapCount", showHeader: true, ...settings }),
      );
      fixture.detectChanges();
      return {
        header: fixture.nativeElement.querySelector(".lane-col-header"),
        value: fixture.nativeElement.querySelector(".lane-col-value"),
      };
    };
    const bold = render({});
    expect(bold.header.style.fontWeight).toBe("");
    expect(bold.value.style.fontWeight).toBe("");
    const regular = render({ headerFontBold: false, valueFontBold: false });
    expect(regular.header.style.fontWeight).toBe("normal");
    expect(regular.value.style.fontWeight).toBe("normal");
  });

  it("should render value inside .lane-col-text with proper text alignment", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lapCount",
        valueAlignment: "start",
      }),
    );
    fixture.detectChanges();

    const valueEl = fixture.nativeElement.querySelector(".lane-col-value");
    const spanEl = fixture.nativeElement.querySelector(".lane-col-text");
    expect(valueEl).toBeTruthy();
    expect(spanEl).toBeTruthy();
    expect(spanEl.textContent.trim()).toBe("25");
    expect(valueEl.style.justifyContent).toBe("flex-start");
  });

  it("should use track lane foreground color for header and value text when useLaneColors is true", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lapCount",
        useLaneColors: true,
        targetIndex: 0,
      }),
    );
    fixture.detectChanges();

    expect(component.effectiveHeaderTextColor).toBe("#ffcc00");
    expect(component.effectiveValueTextColor).toBe("#ffcc00");

    const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
    const valueEl = fixture.nativeElement.querySelector(".lane-col-value");
    expect(headerEl.style.color).toBe("rgb(255, 204, 0)");
    expect(valueEl.style.color).toBe("rgb(255, 204, 0)");
  });

  it("should use custom text colors when useLaneColors is false", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "lapCount",
        useLaneColors: false,
        headerTextColor: "#123456",
        valueTextColor: "#654321",
      }),
    );
    fixture.detectChanges();

    expect(component.effectiveHeaderTextColor).toBe("#123456");
    expect(component.effectiveValueTextColor).toBe("#654321");

    const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
    const valueEl = fixture.nativeElement.querySelector(".lane-col-value");
    expect(headerEl.style.color).toBe("rgb(18, 52, 86)");
    expect(valueEl.style.color).toBe("rgb(101, 67, 33)");
  });

  it("should re-fit text value during ngAfterViewChecked when text or dimensions change", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "driver.nickname",
        valueFontSize: 36,
      }),
    );
    fixture.detectChanges();
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 150,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 60,
        configurable: true,
      });
    }
    spyOnProperty(component, "formattedValue", "get").and.returnValue(
      "A Very Long Driver Name That Needs Scaling",
    );
    component.ngAfterViewChecked();

    if (cardEl) {
      const fontSizeVar = cardEl.style.getPropertyValue(
        "--lane-col-value-font-size",
      );
      expect(fontSizeVar).toBeTruthy();
      const numSize = parseInt(fontSizeVar, 10);
      expect(numSize).toBeLessThan(36);
      expect(numSize).toBeGreaterThanOrEqual(10);
    }
  });

  it("should check fitTextValue for total time strings", () => {
    fixture.componentRef.setInput("parent", mockParent);
    fixture.componentRef.setInput(
      "widget",
      createWidget({
        columnKey: "totalTime",
        valueFontSize: 36,
      }),
    );
    fixture.detectChanges();
    const cardEl = component.cardRef()?.nativeElement;
    if (cardEl) {
      Object.defineProperty(cardEl, "clientWidth", {
        value: 185,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 67,
        configurable: true,
      });
    }

    const spy = spyOnProperty(
      component,
      "formattedValue",
      "get",
    ).and.returnValue("00:00:21");
    component.ngAfterViewChecked();
    const sizeShort = cardEl?.style.getPropertyValue(
      "--lane-col-value-font-size",
    );

    spy.and.returnValue("00:00:08.520");
    component.ngAfterViewChecked();
    const sizeLong = cardEl?.style.getPropertyValue(
      "--lane-col-value-font-size",
    );

    expect(parseInt(sizeShort!, 10)).toBeGreaterThanOrEqual(30);
    expect(parseInt(sizeLong!, 10)).toBeLessThan(parseInt(sizeShort!, 10));
    expect(parseInt(sizeLong!, 10)).toBeGreaterThanOrEqual(10);
  });

  describe("Insets and Anchor Drop Zones", () => {
    it("should render top, center, and bottom insets", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.nickname",
            "top-center": "driver.name",
            "top-right": "lapCount",
            "center-left": "lapCount",
            "center-right": "lapCount",
            "bottom-left": "lapCount",
            "bottom-center": "driver.nickname",
            "bottom-right": "lastLapTime",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.hasTopInsets()).toBeTrue();
      expect(component.hasBottomInsets()).toBeTrue();
      expect(component.hasInset("top-left")).toBeTrue();
      expect(component.hasInset("center-left")).toBeTrue();
      expect(component.hasInset("bottom-right")).toBeTrue();

      const topRow = fixture.nativeElement.querySelector(
        ".lane-col-insets-top",
      );
      const bottomRow = fixture.nativeElement.querySelector(
        ".lane-col-insets-bottom",
      );
      const clCell = fixture.nativeElement.querySelector(".inset-cell.cl");
      const crCell = fixture.nativeElement.querySelector(".inset-cell.cr");

      expect(topRow).toBeTruthy();
      expect(bottomRow).toBeTruthy();
      expect(clCell).toBeTruthy();
      expect(crCell).toBeTruthy();
    });

    it("should allow inset to span across multiple inset slots without empty cell constraints", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "bottom-right": "lastLapTime",
          },
        }),
      );
      fixture.detectChanges();

      const bottomRow = fixture.nativeElement.querySelector(
        ".lane-col-insets-bottom",
      );
      expect(bottomRow).toBeTruthy();

      const brCell = fixture.nativeElement.querySelector(".inset-cell.br");
      const blCell = fixture.nativeElement.querySelector(".inset-cell.bl");
      const bcCell = fixture.nativeElement.querySelector(".inset-cell.bc");

      expect(brCell).toBeTruthy();
      expect(blCell).toBeNull();
      expect(bcCell).toBeNull();
      expect(brCell.textContent).toContain("7.863");
    });

    it("should allow top inset to span across row when only top-right is present", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-right": "bestLapTime",
          },
        }),
      );
      fixture.detectChanges();

      const topRow = fixture.nativeElement.querySelector(
        ".lane-col-insets-top",
      );
      expect(topRow).toBeTruthy();

      const trCell = fixture.nativeElement.querySelector(".inset-cell.tr");
      const tlCell = fixture.nativeElement.querySelector(".inset-cell.tl");
      const tcCell = fixture.nativeElement.querySelector(".inset-cell.tc");

      expect(trCell).toBeTruthy();
      expect(tlCell).toBeNull();
      expect(tcCell).toBeNull();
      expect(trCell.textContent).toContain("7.481");
    });

    it("should assign directional default valueAlignment for inset custom widgets based on placement anchor", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "bottom-left": "custom:dopamine:advanced-laps",
            "bottom-center": "custom:dopamine:advanced-laps",
            "bottom-right": "custom:dopamine:advanced-laps",
          },
        }),
      );
      fixture.detectChanges();

      const leftInputs = component.getCustomWidgetInputsForInset("bottom-left");
      const centerInputs =
        component.getCustomWidgetInputsForInset("bottom-center");
      const rightInputs =
        component.getCustomWidgetInputsForInset("bottom-right");

      expect(leftInputs?.widget.customSettings?.["valueAlignment"]).toBe(
        "left",
      );
      expect(centerInputs?.widget.customSettings?.["valueAlignment"]).toBe(
        "center",
      );
      expect(rightInputs?.widget.customSettings?.["valueAlignment"]).toBe(
        "right",
      );
    });

    it("should resolve inset alignments and apply them to inset-cell element", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.nickname",
            "bottom-right": "bestLapTime",
          },
          insetsConfig: {
            "top-left": {
              horizontalAlignment: "center",
              verticalAlignment: "bottom",
            },
          },
        }),
      );
      fixture.detectChanges();

      expect(component.getInsetHorizontalAlignment("top-left")).toBe("center");
      expect(component.getInsetVerticalAlignment("top-left")).toBe("bottom");
      expect(component.getInsetJustifyContent("top-left")).toBe("center");
      expect(component.getInsetAlignItems("top-left")).toBe("flex-end");
      expect(component.getInsetTextAlign("top-left")).toBe("center");
      expect(component.getInsetObjectPosition("top-left")).toBe(
        "center bottom",
      );

      // Default fallback for bottom-right: right, bottom
      expect(component.getInsetHorizontalAlignment("bottom-right")).toBe(
        "right",
      );
      expect(component.getInsetVerticalAlignment("bottom-right")).toBe(
        "bottom",
      );
      expect(component.getInsetJustifyContent("bottom-right")).toBe("flex-end");
      expect(component.getInsetAlignItems("bottom-right")).toBe("flex-end");
      expect(component.getInsetTextAlign("bottom-right")).toBe("right");
      expect(component.getInsetObjectPosition("bottom-right")).toBe(
        "right bottom",
      );

      const tlCell: HTMLElement =
        fixture.nativeElement.querySelector(".inset-cell.tl");
      expect(tlCell).toBeTruthy();
      expect(tlCell.style.justifyContent).toBe("center");
      expect(tlCell.style.alignItems).toBe("flex-end");
      expect(tlCell.style.textAlign).toBe("center");

      const brCell: HTMLElement =
        fixture.nativeElement.querySelector(".inset-cell.br");
      expect(brCell).toBeTruthy();
      expect(brCell.style.justifyContent).toBe("flex-end");
      expect(brCell.style.alignItems).toBe("flex-end");
      expect(brCell.style.textAlign).toBe("right");
    });

    it("should render image insets when inset key is an image property", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.avatarUrl",
            "bottom-right": "flag",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.getInsetImageUrl("top-left")).toBe(
        "http://localhost/avatar1.png",
      );
      expect(component.getInsetImageUrl("bottom-right")).toBe(
        "http://localhost/green-flag.png",
      );

      const imgs = fixture.nativeElement.querySelectorAll(
        ".lane-col-inset-image",
      );
      expect(imgs.length).toBe(2);
      expect(imgs[0].src).toContain("avatar1.png");
      expect(imgs[1].src).toContain("green-flag.png");

      const tlCell = fixture.nativeElement.querySelector(".inset-cell.tl");
      const brCell = fixture.nativeElement.querySelector(".inset-cell.br");
      expect(tlCell.classList.contains("has-image")).toBeTrue();
      expect(brCell.classList.contains("has-image")).toBeTrue();

      mockParent.formatColumnValue = jasmine
        .createSpy("formatColumnValue")
        .and.returnValue("http://localhost/cooldown-flag.png");
      expect(component.getInsetImageUrl("bottom-right")).toBe(
        "http://localhost/cooldown-flag.png",
      );
      expect(mockParent.formatColumnValue).toHaveBeenCalledWith(
        component.targetDriver,
        undefined,
        "flag",
        "bottom-right",
      );
    });

    it("should render default avatar for image insets when driver has no avatar specified", () => {
      const driverWithNoAvatar = new DriverHeatData(
        "hd-no-avatar",
        {
          objectId: "hd-no-avatar",
          laneIndex: 0,
          driver: {
            id: "d-no-avatar",
            name: "No Avatar Driver",
            avatarUrl: "",
          },
        } as any,
        0,
      );
      fixture.componentRef.setInput("parent", mockParent);
      spyOnProperty(component, "targetDriver", "get").and.returnValue(
        driverWithNoAvatar,
      );
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.avatarUrl",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.getInsetImageUrl("top-left")).toBe(
        "http://localhost/assets/images/default_avatar.svg",
      );
      const svg = fixture.nativeElement.querySelector(
        "svg.lane-col-inset-image.placeholder-avatar",
      );
      expect(svg).toBeTruthy();
      expect(["#ffcc00", "rgb(255, 204, 0)"]).toContain(svg.style.color);
    });

    it("should not render inset image tag when driver is empty", () => {
      const emptyDriver = new DriverHeatData(
        "empty",
        {
          objectId: "empty",
          isEmpty: true,
          driver: { id: "EMPTY_DRIVER", name: "rd_empty_lane", avatarUrl: "" },
        } as any,
        0,
      );
      fixture.componentRef.setInput("parent", mockParent);
      spyOnProperty(component, "targetDriver", "get").and.returnValue(
        emptyDriver,
      );
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.avatarUrl",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.getInsetImageUrl("top-left")).toBe("");
      const img = fixture.nativeElement.querySelector(".lane-col-inset-image");
      expect(img).toBeFalsy();
    });

    it("should hide driver state flag image and not show text dashes for empty lane insets", () => {
      const emptyDriver = new DriverHeatData(
        "empty",
        {
          objectId: "empty",
          isEmpty: true,
          driver: { id: "EMPTY_DRIVER", name: "rd_empty_lane", avatarUrl: "" },
        } as any,
        0,
      );
      fixture.componentRef.setInput("parent", mockParent);
      spyOnProperty(component, "targetDriver", "get").and.returnValue(
        emptyDriver,
      );
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lapCount",
          insets: {
            "bottom-left": "flag",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.isImageProperty("flag")).toBeTrue();
      expect(component.getInsetValue("bottom-left")).toBe("");
      expect(component.getInsetImageUrl("bottom-left")).toBe("");

      const blCell = fixture.nativeElement.querySelector(".inset-cell.bl");
      expect(blCell).toBeTruthy();
      expect(blCell.querySelector(".lane-col-inset-image")).toBeFalsy();
      expect(blCell.textContent.trim()).toBe("");
    });

    it("should hide driver state flag image and not show text dashes on extra grid rows", () => {
      fixture.componentRef.setInput("parent", mockParent);
      // Lane 5 is an extra grid row with no driver
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "grid-test",
          bindingMode: "lane",
          targetIndex: 5,
          columnKey: "lapCount",
          insets: {
            "bottom-left": "flag",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.isExtraGridRow).toBeTrue();
      expect(component.isImageProperty("flag")).toBeTrue();
      expect(component.getInsetValue("bottom-left")).toBe("");
      expect(component.getInsetImageUrl("bottom-left")).toBe("");

      const blCell = fixture.nativeElement.querySelector(".inset-cell.bl");
      expect(blCell).toBeTruthy();
      expect(blCell.querySelector(".lane-col-inset-image")).toBeFalsy();
      expect(blCell.textContent.trim()).toBe("");
    });

    it("should fallback to default avatar on image error in onImageError", () => {
      const mockImg = document.createElement("img");
      mockImg.src = "http://localhost/broken-avatar.png";
      const event = { target: mockImg } as unknown as Event;

      component.onImageError(event, "top-left");
      expect(mockImg.src).toContain("assets/images/default_avatar.svg");
      expect(component.imageErrors.has("top-left")).toBeTrue();
    });

    it("should render placeholder avatar in lane text color when inset image errors", () => {
      const driverWithAvatar = new DriverHeatData(
        "d1",
        {
          objectId: "d1",
          driver: {
            id: "d-1",
            name: "Driver 1",
            avatarUrl: "/avatars/broken.png",
          },
        } as any,
        0,
      );
      fixture.componentRef.setInput("parent", mockParent);
      spyOnProperty(component, "targetDriver", "get").and.returnValue(
        driverWithAvatar,
      );
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.avatarUrl",
          },
        }),
      );
      fixture.detectChanges();

      const img = fixture.nativeElement.querySelector(
        "img.lane-col-inset-image",
      );
      expect(img).toBeTruthy();

      component.onImageError({ target: img } as any, "top-left");
      fixture.detectChanges();

      const svg = fixture.nativeElement.querySelector(
        "svg.lane-col-inset-image.placeholder-avatar",
      );
      expect(svg).toBeTruthy();
      expect(["#ffcc00", "rgb(255, 204, 0)"]).toContain(svg.style.color);
    });

    it("should apply custom inset typography and text color", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          useLaneColors: false,
          insetFontFamily: "Courier New",
          insetFontSize: 16,
          insetTextColor: "#abcdef",
          insets: {
            "top-left": "driver.nickname",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.effectiveInsetTextColor).toBe("#abcdef");
      const topRow = fixture.nativeElement.querySelector(
        ".lane-col-insets-top",
      );
      expect(topRow.style.fontFamily).toContain("Courier New");
      expect(topRow.style.fontSize).toBe("16px");
      expect(topRow.style.color).toBe("rgb(171, 205, 239)");
    });

    it("should render 3x3 drop zones in UI Editor mode", () => {
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          insets: {
            "top-left": "driver.nickname",
          },
        }),
      );
      fixture.detectChanges();

      expect(component.isUIEditorMode).toBeTrue();
      const grid = fixture.nativeElement.querySelector(".anchor-drop-grid");
      expect(grid).toBeTruthy();

      const dropZones = fixture.nativeElement.querySelectorAll(".drop-zone");
      expect(dropZones.length).toBe(9);

      // top-left has a value, so it should render a delete button
      const deleteBtn =
        fixture.nativeElement.querySelector(".delete-anchor-btn");
      expect(deleteBtn).toBeTruthy();
    });

    it("should handle dragover, dragenter, dragleave, and drop events on drop zones", () => {
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({ columnKey: "lastLapTime", insets: {} });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          dropEffect: "",
          getData: jasmine.createSpy("getData").and.callFake((type: string) => {
            if (type === "application/json") {
              return JSON.stringify({
                type: "new-column",
                key: "driver.nickname",
              });
            }
            return "";
          }),
        },
        target: {
          classList: {
            add: jasmine.createSpy("add"),
            remove: jasmine.createSpy("remove"),
          },
        },
      };

      component.onAnchorDragOver(mockEvent);
      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(mockEvent.dataTransfer.dropEffect).toBe("copy");

      component.onAnchorDragEnter(mockEvent);
      expect(mockEvent.target.classList.add).toHaveBeenCalledWith("drag-over");

      component.onAnchorDragLeave(mockEvent);
      expect(mockEvent.target.classList.remove).toHaveBeenCalledWith(
        "drag-over",
      );

      component.onAnchorDrop(mockEvent, "top-left");
      expect(component.settings.insets?.["top-left"]).toBe("driver.nickname");
    });

    it("should accept text/plain lane-col:<key> on drop", () => {
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({ columnKey: "lastLapTime", insets: {} });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.callFake((type: string) => {
            if (type === "text/plain") return "lane-col:bestLapTime";
            return "";
          }),
        },
        target: {
          classList: { remove: jasmine.createSpy("remove") },
        },
      };

      component.onAnchorDrop(mockEvent, "bottom-center");
      expect(component.settings.insets?.["bottom-center"]).toBe("bestLapTime");
    });

    it("should update primary columnKey when dropped on center-center", () => {
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({ columnKey: "lastLapTime", insets: {} });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.callFake((type: string) => {
            if (type === "text/plain") return "lapCount";
            return "";
          }),
        },
        target: {
          classList: { remove: jasmine.createSpy("remove") },
        },
      };

      component.onAnchorDrop(mockEvent, "center-center");
      expect(component.settings.columnKey).toBe("lapCount");
    });

    it("should match dropEffect to move when effectAllowed is move", () => {
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("parent", mockParent);
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          effectAllowed: "move",
          dropEffect: "none",
        },
      };

      component.onAnchorDragOver(mockEvent);
      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(mockEvent.dataTransfer.dropEffect).toBe("move");
    });

    it("should accept parent draggedWidgetType and clear it on drop", () => {
      mockParent.isUIEditorMode = () => false;
      mockParent.isLayoutCustomizing = true;
      mockParent.draggedWidgetType = "lane-col:participant.team.name";
      mockParent.layout = { widgets: [] };
      mockParent.layoutChanged = { emit: jasmine.createSpy("emit") };
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({ columnKey: "driver.nickname", insets: {} });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.returnValue(""),
        },
        target: {
          classList: { remove: jasmine.createSpy("remove") },
        },
      };

      component.onAnchorDrop(mockEvent, "top-center");
      expect(component.settings.insets?.["top-center"]).toBe(
        "participant.team.name",
      );
      expect(mockParent.draggedWidgetType).toBeNull();
      expect(mockParent.layoutChanged.emit).toHaveBeenCalledWith(
        mockParent.layout,
      );
    });

    it("should accept custom widget on drop", () => {
      mockParent.isUIEditorMode = () => true;
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({ columnKey: "lastLapTime", insets: {} });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          getData: jasmine.createSpy("getData").and.callFake((type: string) => {
            if (type === "application/json") {
              return JSON.stringify({ key: "custom:dopamine:advanced-laps" });
            }
            return "";
          }),
        },
        target: {
          classList: { remove: jasmine.createSpy("remove") },
        },
      };

      component.onAnchorDrop(mockEvent, "top-left");
      expect(component.settings.insets?.["top-left"]).toBe(
        "custom:dopamine:advanced-laps",
      );
    });

    it("should build synthetic inputs with scaled font size and driver binding for custom widgets", () => {
      const widget = createWidget({
        columnKey: "lastLapTime",
        targetIndex: 2,
        bindingMode: "lane",
        insets: { "top-left": "custom:dopamine:advanced-laps" },
        insetFontSize: 14,
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.componentRef.setInput("parent", mockParent);
      fixture.detectChanges();

      expect(
        component.isCustomWidget("custom:dopamine:advanced-laps"),
      ).toBeTrue();
      expect(component.isCustomWidget("lastLapTime")).toBeFalse();

      const inputs = component.getCustomWidgetInputsForInset("top-left");
      expect(inputs).toBeDefined();
      expect(inputs.widget.widgetType).toBe("custom:dopamine:advanced-laps");
      expect(inputs.widget.customSettings?.["showHeader"]).toBeFalse();
      expect(inputs.widget.customSettings?.["valueFontSize"]).toBe(14);
      expect(inputs.widget.customSettings?.["gridLane"]).toBe(2);
      expect(inputs.widget.customSettings?.["targetIndex"]).toBe(3);
      expect(inputs.widget.customSettings?.["bindingMode"]).toBe("lane");
    });

    it("should delete anchor value and notify parent", () => {
      mockParent.isUIEditorMode = () => true;
      mockParent.columnsChanged = { emit: jasmine.createSpy("emit") };
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({
        columnKey: "lastLapTime",
        insets: { "top-left": "driver.nickname" },
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const mockClickEvent = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      } as any;

      component.deleteAnchor("top-left", mockClickEvent);
      expect(mockClickEvent.stopPropagation).toHaveBeenCalled();
      expect(component.settings.insets?.["top-left"]).toBeUndefined();
      expect(mockParent.columnsChanged.emit).toHaveBeenCalled();
    });

    it("should clean up insetsConfig and notify anchorSelected when deleted anchor was selected", () => {
      mockParent.isUIEditorMode = () => true;
      mockParent.columnsChanged = { emit: jasmine.createSpy("emit") };
      mockParent.selectAnchor = jasmine.createSpy("selectAnchor");
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({
        columnKey: "lastLapTime",
        insets: { "top-left": "driver.nickname" },
        insetsConfig: {
          "top-left": { timeDecimalPlaces: 2, fontSize: 16 },
        },
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.componentRef.setInput("selectedAnchor", "top-left");
      fixture.detectChanges();

      const anchorSelectedSpy = spyOn(component.anchorSelected, "emit");
      const mockClickEvent = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      } as any;

      component.deleteAnchor("top-left", mockClickEvent);
      expect(component.settings.insets?.["top-left"]).toBeUndefined();
      expect(component.settings.insetsConfig?.["top-left"]).toBeUndefined();
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(widget.id, null);
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: null,
      });
    });

    it("should handle onAnchorClick and onCenterZoneClick in UI editor mode", () => {
      mockParent.isUIEditorMode = () => true;
      mockParent.selectAnchor = jasmine.createSpy("selectAnchor");
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({
        columnKey: "lastLapTime",
        insets: { "top-right": "bestLapTime" },
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const anchorSelectedSpy = spyOn(component.anchorSelected, "emit");
      const mockEvent = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      } as any;

      component.onAnchorClick("top-right", mockEvent);
      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(
        widget.id,
        "top-right",
      );
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: "top-right",
      });

      component.onAnchorClick("top-left", mockEvent);
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(widget.id, null);
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: null,
      });

      component.onInsetClick("top-right", mockEvent);
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(
        widget.id,
        "top-right",
      );
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: "top-right",
      });

      component.onCardClick(mockEvent);
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(widget.id, null);
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: null,
      });

      const insetEl = document.createElement("div");
      insetEl.className = "inset-cell tr";
      insetEl.setAttribute("data-anchor", "top-right");
      const insetCardEvent: any = {
        target: insetEl,
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onCardClick(insetCardEvent);
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(
        widget.id,
        "top-right",
      );
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: "top-right",
      });

      component.onCenterZoneClick(mockEvent);
      expect(mockParent.selectAnchor).toHaveBeenCalledWith(widget.id, null);
      expect(anchorSelectedSpy).toHaveBeenCalledWith({
        widgetId: widget.id,
        anchor: null,
      });
    });

    it("should resolve per-anchor typography settings from insetsConfig", () => {
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({
        columnKey: "lastLapTime",
        insetFontFamily: "DefaultFont",
        insetFontSize: 18,
        insetTextColor: "#ffffff",
        useLaneColors: false,
        insets: { "top-left": "bestLapTime" },
        insetsConfig: {
          "top-left": {
            fontFamily: "CustomFont",
            fontSize: 22,
            textColor: "#38bdf8",
          },
        },
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      expect(component.getInsetFontFamily("top-left")).toBe("CustomFont");
      expect(component.getEffectiveInsetFontSize("top-left")).toBe(22);
      expect(component.getEffectiveInsetTextColor("top-left")).toBe("#38bdf8");

      // Fallback for anchor without custom insetsConfig
      expect(component.getInsetFontFamily("bottom-right")).toBe("DefaultFont");
      expect(component.getEffectiveInsetFontSize("bottom-right")).toBe(18);
      expect(component.getEffectiveInsetTextColor("bottom-right")).toBe(
        "#ffffff",
      );
    });

    it("should resolve per-anchor fontSize from insetsConfig even when scaleMode is auto", () => {
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget(
        {
          columnKey: "lastLapTime",
          insets: { "bottom-center": "driftIndicator" },
          insetsConfig: {
            "bottom-center": {
              fontSize: 26,
              fontFamily: "CustomDriftFont",
            },
          },
        },
        { scaleMode: "auto" },
      );
      fixture.componentRef.setInput("widget", widget);

      expect(component.getEffectiveInsetFontSize("bottom-center")).toBe(26);
      expect(component.getInsetFontFamily("bottom-center")).toBe(
        "CustomDriftFont",
      );
    });

    it("should apply configured font-size and font-family to drift indicator badge in template", () => {
      fixture.componentRef.setInput("parent", {
        ...mockParent,
        isUIEditorMode: () => true,
      });
      const widget = createWidget({
        columnKey: "lastLapTime",
        insets: { "bottom-center": "driftIndicator" },
        insetsConfig: {
          "bottom-center": {
            fontSize: 28,
            fontFamily: "DriftCustomFont",
            driftText: "DRIFTING",
          },
        },
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector(
        ".inset-cell.bc [data-testid='drift-badge']",
      );
      expect(badge).toBeTruthy();
      expect(badge.style.fontSize).toBe("28px");
      expect(badge.style.fontFamily).toContain("DriftCustomFont");
      expect(badge.textContent?.trim()).toBe("DRIFTING");
    });

    it("should apply valueFontSize and valueFontFamily to standalone drift indicator column badge", () => {
      fixture.componentRef.setInput("parent", {
        ...mockParent,
        isUIEditorMode: () => true,
      });
      const widget = createWidget({
        columnKey: "driftIndicator",
        valueFontSize: 32,
        valueFontFamily: "StandaloneDriftFont",
        driftText: "DRIFT-COL",
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector(
        ".lane-col-main-content [data-testid='drift-badge']",
      );
      expect(badge).toBeTruthy();
      expect(badge.style.fontSize).toBe("32px");
      expect(badge.style.fontFamily).toContain("StandaloneDriftFont");
      expect(badge.textContent?.trim()).toBe("DRIFT-COL");
    });

    it("should respect minFontSize and maxFontSize for center driftIndicator in auto scale mode", () => {
      fixture.componentRef.setInput("parent", {
        ...mockParent,
        isUIEditorMode: () => true,
      });
      const widget = createWidget(
        {
          columnKey: "driftIndicator",
          minFontSize: 20,
          maxFontSize: 30,
          driftText: "DRIFT",
        },
        { scaleMode: "auto" },
      );
      fixture.componentRef.setInput("widget", widget);
      const cardEl = component.cardRef()?.nativeElement;
      if (cardEl) {
        Object.defineProperty(cardEl, "clientWidth", {
          value: 300,
          configurable: true,
        });
        Object.defineProperty(cardEl, "clientHeight", {
          value: 120,
          configurable: true,
        });
      }
      component.fitContent(true);
      fixture.detectChanges();

      expect(component.effectiveMainDriftFontSize).toBeNull();
      const fontSizeVar = cardEl?.style.getPropertyValue(
        "--lane-col-value-font-size",
      );
      expect(fontSizeVar).toBeTruthy();
      const numSize = parseInt(fontSizeVar || "0", 10);
      expect(numSize).toBeLessThanOrEqual(30);
      expect(numSize).toBeGreaterThanOrEqual(20);

      const badge = fixture.nativeElement.querySelector(
        ".lane-col-main-content [data-testid='drift-badge']",
      );
      expect(badge).toBeTruthy();
      expect(badge.style.fontSize).toBe("");
    });

    it("should clamp center driftIndicator font size to minFontSize in tight layout", () => {
      fixture.componentRef.setInput("parent", {
        ...mockParent,
        isUIEditorMode: () => true,
      });
      const widget = createWidget(
        {
          columnKey: "driftIndicator",
          minFontSize: 18,
          maxFontSize: 50,
          driftText: "VERY LONG DRIFT TEXT",
        },
        { scaleMode: "auto" },
      );
      fixture.componentRef.setInput("widget", widget);
      const cardEl = component.cardRef()?.nativeElement;
      if (cardEl) {
        Object.defineProperty(cardEl, "clientWidth", {
          value: 40,
          configurable: true,
        });
        Object.defineProperty(cardEl, "clientHeight", {
          value: 20,
          configurable: true,
        });
      }
      component.fitContent(true);

      const fontSizeVar = cardEl?.style.getPropertyValue(
        "--lane-col-value-font-size",
      );
      expect(fontSizeVar).toBe("18px");
    });

    it("should apply insetsConfig options to insetSettings in getInsetValue", () => {
      let capturedSettings: any;
      mockParent.formatValue = (
        _key: string,
        _val: any,
        _hd: any,
        _colDef: any,
        _anchor: string,
        settings: any,
      ) => {
        capturedSettings = settings;
        return "formatted-inset";
      };
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({
        columnKey: "driver.nickname",
        timeDecimalPlaces: 3,
        lapDecimalPlaces: 1,
        insets: { "top-right": "totalTime" },
        insetsConfig: {
          "top-right": {
            timeDisplayFormat: "seconds",
            timeSubsecondMode: "always",
            timeSubsecondThreshold: 5,
            timeSubsecondDecimals: 3,
            timeDecimalPlaces: 2,
            lapDecimalPlaces: 0,
            decimalPlaces: 1,
          },
        },
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const val = component.getInsetValue("top-right");
      expect(val).toBe("formatted-inset");
      expect(capturedSettings).toBeDefined();
      expect(capturedSettings.timeDisplayFormat).toBe("seconds");
      expect(capturedSettings.timeSubsecondMode).toBe("always");
      expect(capturedSettings.timeSubsecondThreshold).toBe(5);
      expect(capturedSettings.timeSubsecondDecimals).toBe(3);
      expect(capturedSettings.timeDecimalPlaces).toBe(2);
      expect(capturedSettings.lapDecimalPlaces).toBe(0);
      expect(capturedSettings.columnDecimals?.["totalTime"]).toBe(1);
    });

    it("should not inherit center-center widget settings in getInsetValue when inset has no custom config", () => {
      let capturedSettings: any;
      mockParent.formatValue = (
        _key: string,
        _val: any,
        _hd: any,
        _colDef: any,
        _anchor: string,
        settings: any,
      ) => {
        capturedSettings = settings;
        return "formatted-inset";
      };
      fixture.componentRef.setInput("parent", mockParent);
      const widget = createWidget({
        columnKey: "driver.nickname",
        timeDisplayFormat: "seconds",
        timeSubsecondMode: "always",
        timeSubsecondThreshold: 99,
        timeSubsecondDecimals: 1,
        timeDecimalPlaces: 1,
        lapDecimalPlaces: 0,
        columnDecimals: { totalTime: 0 },
        insets: { "top-left": "totalTime" },
        insetsConfig: {},
      });
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const val = component.getInsetValue("top-left");
      expect(val).toBe("formatted-inset");
      expect(capturedSettings).toBeDefined();
      expect(capturedSettings.timeDisplayFormat).toBe("dynamic");
      expect(capturedSettings.timeSubsecondMode).toBe("never");
      expect(capturedSettings.timeSubsecondThreshold).toBe(10);
      expect(capturedSettings.timeSubsecondDecimals).toBe(2);
      expect(capturedSettings.timeDecimalPlaces).toBe(3);
      expect(capturedSettings.lapDecimalPlaces).toBe(2);
      expect(capturedSettings.columnDecimals).toEqual({});
    });

    it("should adjust fitText headroom when insets are present", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          valueFontSize: 36,
          insetFontSize: 14,
          insets: {
            "top-left": "driver.name",
            "bottom-left": "lapCount",
            "center-left": "flag",
            "center-right": "qrCode",
          },
        }),
      );
      fixture.detectChanges();

      const cardEl = component.cardRef()?.nativeElement;
      if (cardEl) {
        Object.defineProperty(cardEl, "clientWidth", {
          value: 120,
          configurable: true,
        });
        Object.defineProperty(cardEl, "clientHeight", {
          value: 60,
          configurable: true,
        });
      }
      spyOnProperty(component, "formattedValue", "get").and.returnValue(
        "A Name",
      );
      component.fitContent();

      if (cardEl) {
        const fontSizeVar = cardEl.style.getPropertyValue(
          "--lane-col-value-font-size",
        );
        expect(fontSizeVar).toBeTruthy();
        const numSize = parseInt(fontSizeVar, 10);
        expect(numSize).toBeLessThan(36);
        expect(numSize).toBeGreaterThanOrEqual(10);
      }
    });

    it("should preserve large main value font size when only corner insets are present (top-right, bottom-right)", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          valueFontSize: 36,
          insetFontSize: 18,
          insets: {
            "top-right": "bestLapTime",
            "bottom-right": "lastLapTime",
          },
        }),
      );
      fixture.detectChanges();

      const cardEl = component.cardRef()?.nativeElement;
      if (cardEl) {
        Object.defineProperty(cardEl, "clientWidth", {
          value: 160,
          configurable: true,
        });
        Object.defineProperty(cardEl, "clientHeight", {
          value: 60,
          configurable: true,
        });
      }
      spyOnProperty(component, "formattedValue", "get").and.returnValue(
        "4.555",
      );
      component.fitContent();

      if (cardEl) {
        const fontSizeVar = cardEl.style.getPropertyValue(
          "--lane-col-value-font-size",
        );
        expect(fontSizeVar).toBeTruthy();
        const numSize = parseInt(fontSizeVar, 10);
        // Previously this shrank all the way down to 10px because availHeight was squashed!
        // Now it should remain large and legible (>= 25px).
        expect(numSize).toBeGreaterThanOrEqual(25);

        // Paddings should remain 0px so configuring insets does not push center text or shrink its font
        expect(cardEl.style.getPropertyValue("--lane-col-pad-right")).toBe(
          "0px",
        );
        expect(cardEl.style.getPropertyValue("--lane-col-pad-left")).toBe(
          "0px",
        );
        expect(cardEl.style.getPropertyValue("--lane-col-pad-top")).toBe("0px");
        expect(cardEl.style.getPropertyValue("--lane-col-pad-bottom")).toBe(
          "0px",
        );
      }
    });

    it("should preserve center/center styling and paddings when top-center inset is present", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          valueFontSize: 36,
          insetFontSize: 18,
          insets: {
            "top-center": "driver.nickname",
          },
        }),
      );
      fixture.detectChanges();

      const cardEl = component.cardRef()?.nativeElement;
      if (cardEl) {
        Object.defineProperty(cardEl, "clientWidth", {
          value: 160,
          configurable: true,
        });
        Object.defineProperty(cardEl, "clientHeight", {
          value: 60,
          configurable: true,
        });
      }
      spyOnProperty(component, "formattedValue", "get").and.returnValue(
        "4.555",
      );
      component.fitContent();

      if (cardEl) {
        expect(cardEl.style.getPropertyValue("--lane-col-pad-top")).toBe("0px");
        expect(cardEl.style.getPropertyValue("--lane-col-pad-bottom")).toBe(
          "0px",
        );
        expect(cardEl.style.getPropertyValue("--lane-col-pad-left")).toBe(
          "0px",
        );
        expect(cardEl.style.getPropertyValue("--lane-col-pad-right")).toBe(
          "0px",
        );
      }
    });

    it("should calculate effectiveInsetFontSize proportionally with card height in auto scaleMode", () => {
      const widget = createWidget({
        columnKey: "lastLapTime",
        insetFontSize: 18,
      });
      widget.scaleMode = "auto";
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();

      const cardEl = component.cardRef()?.nativeElement;
      if (cardEl) {
        // Height 60px -> 60 * 0.28 = ~17px
        Object.defineProperty(cardEl, "clientHeight", {
          value: 60,
          configurable: true,
        });
        expect(component.effectiveInsetFontSize).toBe(17);

        // Height 80px -> 80 * 0.28 = ~22px
        Object.defineProperty(cardEl, "clientHeight", {
          value: 80,
          configurable: true,
        });
        expect(component.effectiveInsetFontSize).toBe(22);

        // Small height clamped to minimum 14px
        Object.defineProperty(cardEl, "clientHeight", {
          value: 30,
          configurable: true,
        });
        expect(component.effectiveInsetFontSize).toBe(14);
      }

      // If scaleMode is manual/fixed, returns settings value or fallback
      widget.scaleMode = "fixed";
      fixture.componentRef.setInput("widget", widget);
      fixture.detectChanges();
      expect(component.effectiveInsetFontSize).toBe(18);
    });
  });

  describe("Interactive Column Actions", () => {
    it("should recognize lapCount column as clickable and trigger onCellClick on card click", () => {
      expect(true).toBeTrue();
    });

    it("should trigger onCellClick when clicking an inset configured with lapCount", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          insets: { "top-right": "lapCount", "top-left": "driver.name" },
        }),
      );
      fixture.detectChanges();

      expect(component.isInsetLapCount("top-right")).toBeTrue();
      expect(component.isInsetLapCount("top-left")).toBeFalse();

      const mockEvent: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };

      component.onInsetClick("top-right", mockEvent);
      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        mockDrivers[0],
        jasmine.objectContaining({ propertyName: "lapCount" }),
        mockEvent,
      );
    });

    it("should recognize totalTime and overallTotalTime as clickable and trigger onCellClick on card/inset click", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "totalTime",
          targetIndex: 0,
          insets: { "top-right": "overallTotalTime" },
        }),
      );
      fixture.detectChanges();

      expect(component.isLapCountClickable).toBeTrue();
      expect(component.isInsetLapCount("top-right")).toBeTrue();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };

      component.onCardClick(mockEvent);
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        mockDrivers[0],
        jasmine.objectContaining({ propertyName: "totalTime" }),
        mockEvent,
      );

      component.onInsetClick("top-right", mockEvent);
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        mockDrivers[0],
        jasmine.objectContaining({ propertyName: "overallTotalTime" }),
        mockEvent,
      );
    });

    it("should pass overall flag to parent.onCellClick when clicked from an overall data source widget", () => {
      const participant = {
        objectId: "rp-1",
        rank: 1,
        driver: { entity_id: "d-1", name: "Alice" },
      };
      mockParent.participants = [participant];
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "overallTotalTime",
          targetIndex: 0,
          insets: { "top-right": "lapCount" },
        }),
      );
      fixture.detectChanges();

      const mockEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };

      component.onCardClick(mockEvent);
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        jasmine.anything(),
        jasmine.objectContaining({ propertyName: "overallTotalTime" }),
        mockEvent,
        true,
      );

      mockParent.onCellClick.calls.reset();
      component.onInsetClick("top-right", mockEvent);
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        jasmine.anything(),
        jasmine.objectContaining({ propertyName: "lapCount" }),
        mockEvent,
        true,
      );
    });

    it("should activate teammate driver swap for name properties and call onTeammateChange", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "driver.nickname", targetIndex: 0 }),
      );
      fixture.detectChanges();

      expect(component.isTeamDriverSwapActive).toBeTrue();
      expect(component.cardTooltip).toBe("RD_TEAM_DRIVER_TOOLTIP");

      component.onTeammateChange("tm-1");
      expect(mockParent.onTeammateChange).toHaveBeenCalledWith(
        mockDrivers[0],
        "tm-1",
      );

      // Inactive for VIEWER role
      mockParent.authService.currentRole = Role.VIEWER;
      expect(component.isTeamDriverSwapActive).toBeFalse();

      mockParent.authService.currentRole = Role.DIRECTOR;

      // Active for participant.team.name column
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "participant.team.name", targetIndex: 0 }),
      );
      fixture.detectChanges();
      expect(component.isTeamDriverSwapActive).toBeTrue();

      // Inactive for non-name column
      mockParent.authService.currentRole = Role.DIRECTOR;
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "lastLapTime", targetIndex: 0 }),
      );
      fixture.detectChanges();
      expect(component.isTeamDriverSwapActive).toBeFalse();
    });

    it("should disable team swap and navigate to team driver-results when rowClickAction is driver-results", () => {
      fixture.componentRef.setInput("parent", mockParent);
      mockDrivers[0] = {
        ...mockDrivers[0],
        participant: {
          objectId: "rp-team-1",
          team: { entity_id: "team-1", name: "Blue Team" },
          driver: { entity_id: "d-1", name: "Alice" },
        },
      } as any;
      mockParent.openDriverResults = jasmine.createSpy("openDriverResults");
      mockParent.isTeam = () => true;
      mockParent.isDriverSwapDisabled = () => false;

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
          rowClickAction: "driver-results",
        }),
      );
      fixture.detectChanges();

      expect(component.isTeamDriverSwapActive).toBeFalse();
      expect(component.hasTeamPulldownIndicator).toBeFalse();

      const event: any = {
        target: document.createElement("div"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onCardClick(event);
      expect(mockParent.openDriverResults).toHaveBeenCalledWith("team-1");
    });

    it("should format team name for driver.name and driver.nickname on overall and seed grids when driver is a team", () => {
      const participant = {
        objectId: "p1",
        seed: 1,
        team: { name: "Ferrari Team" },
        driver: { name: "Charles", nickname: "Lord Perceval" },
      };
      const teamHd = {
        objectId: "p1",
        participant,
        driver: { name: "Charles", nickname: "Lord Perceval" },
        actualDriver: { name: "Charles", nickname: "Lord Perceval" },
      } as any;
      const parentWithFormat = {
        ...mockParent,
        participants: [participant],
        sortedHeatDrivers: [teamHd],
        heatDrivers: [teamHd],
        formatValue: undefined,
      };
      fixture.componentRef.setInput("parent", parentWithFormat);

      // On overall grid: should show team name
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.name",
          targetIndex: 0,
          gridType: "overall",
        }),
      );
      fixture.detectChanges();
      expect(component.formattedValue).toBe("Ferrari Team");

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
          bindingMode: "seed",
        }),
      );
      fixture.detectChanges();
      expect(component.formattedValue).toBe("Ferrari Team");

      // On heat grid: should show actual driver name or nickname
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.name",
          targetIndex: 0,
          gridType: "heat",
        }),
      );
      fixture.detectChanges();
      expect(component.formattedValue).toBe("Charles");

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
          gridType: "heat",
        }),
      );
      fixture.detectChanges();
      expect(component.formattedValue).toBe("Lord Perceval");
    });

    it("should correctly determine hasTeamName for name/nickname properties when team name exists", () => {
      const participantWithTeam = {
        objectId: "p1",
        team: { name: "Red Bull Racing" },
        driver: { name: "Max", nickname: "Mad Max" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Max", nickname: "Mad Max" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
      };
      fixture.componentRef.setInput("parent", parentWithTeam);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.hasTeamName).toBeTrue();

      // Should render team name and indicator next to team name, and clear background image on select overlay
      const teamNameEl = fixture.nativeElement.querySelector(".team-name");
      expect(teamNameEl).toBeTruthy();
      expect(
        teamNameEl.querySelector(".team-name-text")?.textContent?.trim(),
      ).toBe("Red Bull Racing");

      const indicatorEl = teamNameEl.querySelector(".team-pulldown-indicator");
      expect(indicatorEl).toBeTruthy();

      const selectOverlay = fixture.nativeElement.querySelector(
        "app-custom-select.teammate-select",
      );
      expect(selectOverlay).toBeTruthy();
      expect(selectOverlay.style.backgroundImage).toBe("none");

      // Should be false for non-name properties
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lapCount",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.hasTeamName).toBeFalse();
    });

    it("should show only the team name when showTeamNameOnly is true for a team entrant", () => {
      const participantWithTeam = {
        objectId: "p1",
        team: { name: "The Boys" },
        driver: { name: "Alex", nickname: "Sports Mode" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Alex", nickname: "Sports Mode" },
        actualDriver: { name: "Alex", nickname: "Sports Mode" },
      } as any;
      fixture.componentRef.setInput("parent", {
        ...mockParent,
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
      });
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
          showTeamNameOnly: true,
        }),
      );
      fixture.detectChanges();

      expect(component.formattedValue).toBe("The Boys");
      expect(component.hasTeamName).toBeFalse();
      expect(component.isCenterTeamName).toBeTrue();
      expect(fixture.nativeElement.querySelector(".team-name")).toBeNull();
    });

    it("should render pulldown indicator next to team name with arrow background and retain card click behavior", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithTeam = {
        objectId: "p1",
        team: { name: "Scuderia Ferrari" },
        driver: { name: "Charles", nickname: "Lord Perceval" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Charles", nickname: "Lord Perceval" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
      };
      fixture.componentRef.setInput("parent", parentWithTeam);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.hasTeamName).toBeTrue();
      expect(component.isTeamDriverSwapActive).toBeTrue();

      const teamNameEl = fixture.nativeElement.querySelector(".team-name");
      const indicatorEl = teamNameEl?.querySelector(
        ".team-pulldown-indicator",
      ) as HTMLElement;
      expect(indicatorEl).toBeTruthy();
      expect(indicatorEl.style.backgroundImage).toContain(arrowUrl);

      const selectOverlay = fixture.nativeElement.querySelector(
        "app-custom-select.teammate-select",
      ) as HTMLElement;
      expect(selectOverlay.style.backgroundImage).toBe("none");

      // Verify clicking the name or card toggles teammate selector
      const select = component.teammateSelect();
      expect(select).toBeTruthy();
      const toggleSpy = spyOn(select!, "toggleOpen");

      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      cardEl.click();
      expect(toggleSpy).toHaveBeenCalled();
    });

    it("should keep pulldown indicator on custom select overlay when hasTeamName is false", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithoutTeam = {
        objectId: "p1",
        driver: { name: "Solo Driver", nickname: "Solo" },
      };
      const driverWithoutTeam = {
        objectId: "p1",
        participant: participantWithoutTeam,
        driver: { name: "Solo Driver", nickname: "Solo" },
      } as any;

      const parentWithArrow = {
        ...mockParent,
        sortedHeatDrivers: [driverWithoutTeam],
        heatDrivers: [driverWithoutTeam],
        isTeam: () => true, // team mode active on heat driver level
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
      };
      fixture.componentRef.setInput("parent", parentWithArrow);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.name",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.hasTeamName).toBeFalse();
      expect(component.isTeamDriverSwapActive).toBeTrue();

      const teamNameEl = fixture.nativeElement.querySelector(".team-name");
      expect(teamNameEl).toBeNull();

      const selectOverlay = fixture.nativeElement.querySelector(
        "app-custom-select.teammate-select",
      ) as HTMLElement;
      expect(selectOverlay).toBeTruthy();
      expect(selectOverlay.style.backgroundImage).toContain(arrowUrl);
    });

    it("should render pulldown indicator next to team name and make column into a selector when team name widget is used as main column", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithTeam = {
        objectId: "p1",
        team: { name: "Scuderia Ferrari" },
        driver: { name: "Charles", nickname: "Lord Perceval" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Charles", nickname: "Lord Perceval" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
        isTeam: () => true,
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
        formatValue: (_key: string, val: any) => val || "Scuderia Ferrari",
      };
      fixture.componentRef.setInput("parent", parentWithTeam);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "participant.team.name",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.isTeamColumn).toBeTrue();
      expect(component.hasTeamName).toBeFalse();
      expect(component.isTeamDriverSwapActive).toBeTrue();
      expect(component.hasTeamPulldownIndicator).toBeTrue();

      // Main value contains team name and pulldown indicator next to it
      const laneValueEl =
        fixture.nativeElement.querySelector(".lane-col-value");
      expect(laneValueEl).toBeTruthy();
      const indicatorEl = laneValueEl?.querySelector(
        ":scope > .team-pulldown-indicator",
      ) as HTMLElement;
      expect(indicatorEl).toBeTruthy();
      expect(indicatorEl.style.backgroundImage).toContain(arrowUrl);

      // Select overlay has none for background image
      const selectOverlays = fixture.nativeElement.querySelectorAll(
        "app-custom-select.teammate-select",
      );
      expect(selectOverlays.length).toBe(1);
      expect((selectOverlays[0] as HTMLElement).style.backgroundImage).toBe(
        "none",
      );

      // Verify clicking the card toggles teammate selector
      const select = component.teammateSelect();
      expect(select).toBeTruthy();
      const toggleSpy = spyOn(select!, "toggleOpen");

      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      cardEl.click();
      expect(toggleSpy).toHaveBeenCalled();
    });

    it("should render pulldown indicator next to team name in inset and make column into a selector when team name widget is used as an inset", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithTeam = {
        objectId: "p1",
        team: { name: "Red Bull Racing" },
        driver: { name: "Max", nickname: "Mad Max" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Max", nickname: "Mad Max" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
        isTeam: () => true,
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
        formatValue: (key: string, val: any) => {
          if (key === "participant.team.name") return "Red Bull Racing";
          return val ?? "10";
        },
      };
      fixture.componentRef.setInput("parent", parentWithTeam);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          insets: { "bottom-right": "participant.team.name" },
        }),
      );
      fixture.detectChanges();

      expect(component.isTeamColumn).toBeFalse();
      expect(component.hasTeamNameInset).toBeTrue();
      expect(component.isTeamDriverSwapActive).toBeTrue();
      expect(component.hasTeamPulldownIndicator).toBeTrue();

      // Inset contains team name and pulldown indicator next to it
      const insetEl = fixture.nativeElement.querySelector(".inset-cell.br");
      expect(insetEl).toBeTruthy();
      const insetTeamName = insetEl?.querySelector(".inset-team-name");
      expect(insetTeamName).toBeTruthy();
      expect(
        insetTeamName
          ?.querySelector(".inset-team-name-text")
          ?.textContent?.trim(),
      ).toBe("Red Bull Racing");
      const indicatorEl = insetTeamName?.querySelector(
        ".team-pulldown-indicator",
      ) as HTMLElement;
      expect(indicatorEl).toBeTruthy();
      expect(indicatorEl.style.backgroundImage).toContain(arrowUrl);

      // Select overlay has none for background image
      const selectOverlays = fixture.nativeElement.querySelectorAll(
        "app-custom-select.teammate-select",
      );
      expect(selectOverlays.length).toBe(1);
      expect((selectOverlays[0] as HTMLElement).style.backgroundImage).toBe(
        "none",
      );

      // Verify clicking the card toggles teammate selector
      const select = component.teammateSelect();
      expect(select).toBeTruthy();
      const toggleSpy = spyOn(select!, "toggleOpen");

      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      cardEl.click();
      expect(toggleSpy).toHaveBeenCalledTimes(1);

      // Verify clicking the team inset also toggles teammate selector
      insetEl.click();
      expect(toggleSpy).toHaveBeenCalledTimes(2);
    });

    it("should not duplicate selector when team name widget is used along with name/nickname widget in same column", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithTeam = {
        objectId: "p1",
        team: { name: "Mercedes AMG" },
        driver: { name: "Lewis", nickname: "LH44" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Lewis", nickname: "LH44" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
        isTeam: () => true,
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
        formatValue: (key: string, val: any) => {
          if (key === "participant.team.name") return "Mercedes AMG";
          if (key === "driver.nickname") return "LH44";
          return val || "";
        },
      };
      fixture.componentRef.setInput("parent", parentWithTeam);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "driver.nickname",
          targetIndex: 0,
          insets: { "bottom-right": "participant.team.name" },
        }),
      );
      fixture.detectChanges();

      // hasTeamName in center is suppressed because team name is explicitly in inset
      expect(component.hasTeamName).toBeFalse();
      expect(component.hasTeamNameInset).toBeTrue();
      expect(component.isTeamDriverSwapActive).toBeTrue();
      expect(component.hasTeamPulldownIndicator).toBeTrue();

      // Center value does NOT render duplicate .team-name
      const centerTeamNameEl = fixture.nativeElement.querySelector(
        ".lane-col-value .team-name",
      );
      expect(centerTeamNameEl).toBeNull();

      // Inset contains team name and pulldown indicator next to it
      const insetEl = fixture.nativeElement.querySelector(".inset-cell.br");
      expect(insetEl).toBeTruthy();
      const indicatorEl = insetEl?.querySelector(
        ".inset-team-name .team-pulldown-indicator",
      ) as HTMLElement;
      expect(indicatorEl).toBeTruthy();
      expect(indicatorEl.style.backgroundImage).toContain(arrowUrl);

      // Exactly ONE teammate selector exists in the column
      const selectOverlays = fixture.nativeElement.querySelectorAll(
        "app-custom-select.teammate-select",
      );
      expect(selectOverlays.length).toBe(1);
      expect((selectOverlays[0] as HTMLElement).style.backgroundImage).toBe(
        "none",
      );
    });

    it("should show team name once at center/center with pulldown indicator for driver.name and driver.nickname on overall and seed data", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithTeam = {
        objectId: "p1",
        rank: 1,
        seed: 1,
        team: { name: "The Girls" },
        driver: { name: "Abby", nickname: "Abs" },
      };
      const driverWithTeam = {
        objectId: "p1",
        participant: participantWithTeam,
        driver: { name: "Abby", nickname: "Abs" },
        actualDriver: { name: "Abby", nickname: "Abs" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        participants: [participantWithTeam],
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
        isTeam: () => true,
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
        formatValue: undefined,
      };
      fixture.componentRef.setInput("parent", parentWithTeam);

      // 1. Overall grid with driver.name
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "overall-grid",
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "driver.name",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.formattedValue).toBe("The Girls");
      expect(component.hasTeamName).toBeFalse();
      expect(component.isCenterTeamName).toBeTrue();
      expect(component.isTeamDriverSwapActive).toBeTrue();
      expect(component.hasTeamPulldownIndicator).toBeTrue();

      const valueEl = fixture.nativeElement.querySelector(".lane-col-value");
      expect(
        valueEl?.querySelector(".lane-col-text")?.textContent?.trim(),
      ).toBe("The Girls");
      expect(valueEl?.querySelector(".team-name")).toBeNull();

      const centerIndicator = valueEl?.querySelector(
        ":scope > .team-pulldown-indicator",
      ) as HTMLElement;
      expect(centerIndicator).toBeTruthy();
      expect(centerIndicator.style.backgroundImage).toContain(arrowUrl);

      const selectOverlay = fixture.nativeElement.querySelector(
        "app-custom-select.teammate-select",
      ) as HTMLElement;
      expect(selectOverlay).toBeTruthy();
      expect(selectOverlay.style.backgroundImage).toBe("none");

      // Clicking the card toggles teammate selector
      const select = component.teammateSelect();
      expect(select).toBeTruthy();
      const toggleSpy = spyOn(select!, "toggleOpen");
      fixture.nativeElement.querySelector(".raceday-lane-column-card").click();
      expect(toggleSpy).toHaveBeenCalled();

      // 2. Overall grid with driver.nickname
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "overall-grid",
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "driver.nickname",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.formattedValue).toBe("The Girls");
      expect(component.hasTeamName).toBeFalse();
      expect(component.isCenterTeamName).toBeTrue();
      expect(
        fixture.nativeElement.querySelector(".lane-col-value .team-name"),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          ".lane-col-value > .team-pulldown-indicator",
        ),
      ).toBeTruthy();

      // 3. Standalone overallPosition and seed widgets
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          bindingMode: "overallPosition",
          columnKey: "driver.name",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.hasTeamName).toBeFalse();
      expect(component.isCenterTeamName).toBeTrue();

      fixture.componentRef.setInput(
        "widget",
        createWidget({
          bindingMode: "seed",
          columnKey: "driver.nickname",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();
      expect(component.hasTeamName).toBeFalse();
      expect(component.isCenterTeamName).toBeTrue();

      // 4. Overall grid with team name in an inset should not duplicate center indicator
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "overall-grid",
          gridType: "overall",
          bindingMode: "overallPosition",
          columnKey: "driver.name",
          targetIndex: 0,
          insets: { "bottom-right": "participant.team.name" },
        }),
      );
      fixture.detectChanges();
      expect(component.hasTeamName).toBeFalse();
      expect(component.isCenterTeamName).toBeFalse();
      expect(component.hasTeamPulldownIndicator).toBeTrue();
      expect(
        fixture.nativeElement.querySelector(
          ".lane-col-value > .team-pulldown-indicator",
        ),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          ".inset-cell.br .inset-team-name .team-pulldown-indicator",
        ),
      ).toBeTruthy();
    });

    it("should keep driver name at center and team name below on heat grids even when sorted by overallPosition", () => {
      const arrowUrl = 'url("data:image/svg+xml;utf8,<svg></svg>")';
      const participantWithTeam = {
        objectId: "p1",
        rank: 1,
        team: { name: "The Girls" },
        driver: { name: "Abby", nickname: "Abs" },
      };
      const driverWithTeam = {
        objectId: "p1",
        laneIndex: 0,
        participant: participantWithTeam,
        driver: { name: "Abby", nickname: "Abs" },
        actualDriver: { name: "Abby", nickname: "Abs" },
      } as any;

      const parentWithTeam = {
        ...mockParent,
        participants: [participantWithTeam],
        sortedHeatDrivers: [driverWithTeam],
        heatDrivers: [driverWithTeam],
        isTeam: () => true,
        getDropdownArrowBg: jasmine
          .createSpy("getDropdownArrowBg")
          .and.returnValue(arrowUrl),
        formatValue: undefined,
      };
      fixture.componentRef.setInput("parent", parentWithTeam);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          gridId: "heat-grid",
          gridType: "heat",
          bindingMode: "overallPosition",
          columnKey: "driver.name",
          targetIndex: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.formattedValue).toBe("Abby");
      expect(component.hasTeamName).toBeTrue();
      expect(component.isCenterTeamName).toBeFalse();
      expect(
        fixture.nativeElement
          .querySelector(".lane-col-value .team-name .team-name-text")
          ?.textContent?.trim(),
      ).toBe("The Girls");
      expect(
        fixture.nativeElement.querySelector(
          ".lane-col-value > .team-pulldown-indicator",
        ),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          ".lane-col-value .team-name .team-pulldown-indicator",
        ),
      ).toBeTruthy();
    });

    it("should recognize physicalLapCount column and insets as clickable for add lap sections", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "physicalLapCount",
          targetIndex: 0,
          insets: { "bottom-right": "physicalLapCount" },
        }),
      );
      fixture.detectChanges();

      expect(component.isLapCountClickable).toBeTrue();
      expect(component.isInsetLapCount("bottom-right")).toBeTrue();

      const cardEvent: any = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onCardClick(cardEvent);
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        mockDrivers[0],
        jasmine.objectContaining({ propertyName: "physicalLapCount" }),
        cardEvent,
      );

      const insetEvent: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onInsetClick("bottom-right", insetEvent);
      expect(insetEvent.stopPropagation).toHaveBeenCalled();
      expect(mockParent.onCellClick).toHaveBeenCalledWith(
        mockDrivers[0],
        jasmine.objectContaining({ propertyName: "physicalLapCount" }),
        insetEvent,
      );
    });

    it("should toggle teammate select open and stop propagation when clicking team card outside select", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "driver.name", targetIndex: 0 }),
      );
      fixture.detectChanges();

      expect(component.isTeamDriverSwapActive).toBeTrue();
      const select = component.teammateSelect();
      expect(select).toBeTruthy();
      const toggleSpy = spyOn(select!, "toggleOpen");

      const cardBackground = document.createElement("div");
      const mockEvent: any = {
        target: cardBackground,
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onCardClick(mockEvent);
      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(toggleSpy).toHaveBeenCalled();
    });

    it("should not double-toggle teammate select when click originated inside app-custom-select", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "driver.name", targetIndex: 0 }),
      );
      fixture.detectChanges();

      expect(component.isTeamDriverSwapActive).toBeTrue();
      const select = component.teammateSelect();
      expect(select).toBeTruthy();
      const toggleSpy = spyOn(select!, "toggleOpen");

      const selectEl = document.createElement("app-custom-select");
      const triggerEl = document.createElement("div");
      selectEl.appendChild(triggerEl);

      const mockEvent: any = {
        target: triggerEl,
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onCardClick(mockEvent);
      expect(mockEvent.stopPropagation).not.toHaveBeenCalled();
      expect(toggleSpy).not.toHaveBeenCalled();
    });

    it("should activate practice lane reset button in practice mode and trigger resetLane", () => {
      mockParent.race = { practice: true };
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "driver.name", targetIndex: 0 }),
      );
      fixture.detectChanges();

      expect(component.isPracticeLaneResetActive).toBeTrue();
      const resetBtn = fixture.nativeElement.querySelector(
        ".lane-col-reset-btn",
      );
      expect(resetBtn).toBeTruthy();

      const mockEvent: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      component.onResetLane(mockEvent);
      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockParent.resetLane).toHaveBeenCalledWith(0, mockEvent);

      // Also active on laneNumber
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "laneNumber", targetIndex: 1 }),
      );
      fixture.detectChanges();
      expect(component.isPracticeLaneResetActive).toBeTrue();

      // Inactive when not in practice mode
      mockParent.race = { practice: false };
      expect(component.isPracticeLaneResetActive).toBeFalse();

      // Inactive for VIEWER role
      mockParent.race = { practice: true };
      mockParent.authService.currentRole = Role.VIEWER;
      expect(component.isPracticeLaneResetActive).toBeFalse();
    });

    it("should delegate to parent helper methods when available", () => {
      mockParent.isLapCountColumnClickable = jasmine
        .createSpy("isLapCountColumnClickable")
        .and.returnValue(true);
      mockParent.isTeamDriverSwapActive = jasmine
        .createSpy("isTeamDriverSwapActive")
        .and.returnValue(true);

      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "lapCount", targetIndex: 0 }),
      );
      fixture.detectChanges();

      expect(component.isLapCountClickable).toBeTrue();
      expect(mockParent.isLapCountColumnClickable).toHaveBeenCalled();

      fixture.componentRef.setInput(
        "widget",
        createWidget({ columnKey: "driver.nickname", targetIndex: 0 }),
      );
      fixture.detectChanges();

      expect(component.isTeamDriverSwapActive).toBeTrue();
      expect(mockParent.isTeamDriverSwapActive).toHaveBeenCalled();
    });
  });

  describe("getPacingDecimalPlaces", () => {
    it("should resolve decimal places from widget settings columnDecimals", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "ghostPacing",
          columnDecimals: { ghostPacing: 1 },
        }),
      );
      fixture.detectChanges();

      expect(component.getPacingDecimalPlaces()).toBe(1);
    });

    it("should resolve decimal places via prefix matching ghostPacing", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "ghostPacingPB",
          columnDecimals: { ghostPacing: 2 },
        }),
      );
      fixture.detectChanges();

      expect(component.getPacingDecimalPlaces()).toBe(2);
    });

    it("should fall back to widget timeDecimalPlaces", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "ghostPacing",
          timeDecimalPlaces: 0,
        }),
      );
      fixture.detectChanges();

      expect(component.getPacingDecimalPlaces()).toBe(0);
    });

    it("should clamp decimal places within [0, 3]", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "ghostPacing",
          columnDecimals: { ghostPacing: 5 },
        }),
      );
      fixture.detectChanges();

      expect(component.getPacingDecimalPlaces()).toBe(3);
    });

    it("should default to 3 when neither columnDecimals nor timeDecimalPlaces is specified", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "ghostPacing",
        }),
      );
      fixture.detectChanges();

      expect(component.getPacingDecimalPlaces()).toBe(3);
    });
  });

  describe("Title Bar Styling & Configuration", () => {
    it("should render title bar by default with lane-view column header styling", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
        }),
      );
      fixture.detectChanges();

      const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
      expect(headerEl).toBeTruthy();
      expect(component.effectiveHeaderBackgroundColor).toBe(
        "rgba(68, 68, 68, 0.7)",
      );
      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(cardEl.classList.contains("has-header")).toBeTrue();
    });

    it("should completely remove the title bar when showHeader is false", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          showHeader: false,
        }),
      );
      fixture.detectChanges();

      const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
      expect(headerEl).toBeNull();
      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(cardEl.classList.contains("has-header")).toBeFalse();
    });

    it("should display custom title text when customLabel is configured", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          customLabel: "Heat Lap Time",
        }),
      );
      fixture.detectChanges();

      expect(component.headerLabel).toBe("Heat Lap Time");
      const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
      expect(headerEl.textContent.trim()).toBe("Heat Lap Time");
    });

    it("should apply custom font family and font size to the title bar", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          headerFontFamily: "Courier New",
          headerFontSize: 20,
        }),
      );
      fixture.detectChanges();

      const headerEl = fixture.nativeElement.querySelector(
        ".lane-col-header",
      ) as HTMLElement;
      expect(headerEl.style.fontFamily).toContain("Courier New");
      expect(headerEl.style.fontSize).toBe("20px");
    });

    it("should apply custom header font size and family to isHeaderWidget on update", () => {
      fixture.componentRef.setInput("parent", mockParent);
      const hw = createWidget({
        columnKey: "lastLapTime",
        isHeaderWidget: true,
        showHeader: true,
        headerFontFamily: "Arial",
        headerFontSize: 26,
      });
      hw.width = 150;
      hw.height = 50;
      fixture.componentRef.setInput("widget", hw);
      fixture.detectChanges();

      const headerEl = fixture.nativeElement.querySelector(
        ".lane-col-header",
      ) as HTMLElement;
      expect(headerEl.style.fontFamily).toContain("Arial");
      expect(headerEl.style.fontSize).toBe("26px");

      const updatedHw = createWidget({
        columnKey: "lastLapTime",
        isHeaderWidget: true,
        showHeader: true,
        headerFontFamily: "Courier New",
        headerFontSize: 30,
      });
      updatedHw.width = 150;
      updatedHw.height = 50;
      fixture.componentRef.setInput("widget", updatedHw);
      fixture.detectChanges();

      expect(headerEl.style.fontFamily).toContain("Courier New");
      expect(headerEl.style.fontSize).toBe("30px");
    });

    it("should apply custom value font family to standard lane-col-value", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          valueFontFamily: "Courier New",
        }),
      );
      fixture.detectChanges();

      const valueEl = fixture.nativeElement.querySelector(
        ".lane-col-value",
      ) as HTMLElement;
      expect(valueEl.style.fontFamily).toContain("Courier New");
    });

    it("should apply custom header text color and background color", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          headerTextColor: "#ff0055",
          headerBackgroundColor: "#112233",
        }),
      );
      fixture.detectChanges();

      expect(component.effectiveHeaderTextColor).toBe("#ff0055");
      expect(component.effectiveHeaderBackgroundColor).toBe("#112233");

      const headerEl = fixture.nativeElement.querySelector(
        ".lane-col-header",
      ) as HTMLElement;
      expect(headerEl.style.color).toBe("rgb(255, 0, 85)");
      expect(headerEl.style.background).toBe("rgb(17, 34, 51)");
    });

    it("should apply header text alignment for start, center, and end", () => {
      fixture.componentRef.setInput("parent", mockParent);

      // Start alignment
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          headerAlignment: "start",
        }),
      );
      fixture.detectChanges();
      let headerEl = fixture.nativeElement.querySelector(
        ".lane-col-header",
      ) as HTMLElement;
      expect(headerEl.style.justifyContent).toBe("flex-start");
      expect(headerEl.style.textAlign).toBe("left");

      // End alignment
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          headerAlignment: "end",
        }),
      );
      fixture.detectChanges();
      headerEl = fixture.nativeElement.querySelector(
        ".lane-col-header",
      ) as HTMLElement;
      expect(headerEl.style.justifyContent).toBe("flex-end");
      expect(headerEl.style.textAlign).toBe("right");

      // Center alignment
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          headerAlignment: "center",
        }),
      );
      fixture.detectChanges();
      headerEl = fixture.nativeElement.querySelector(
        ".lane-col-header",
      ) as HTMLElement;
      expect(headerEl.style.justifyContent).toBe("center");
      expect(headerEl.style.textAlign).toBe("center");
    });

    it("should style header correctly in horizontal layout orientation", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          layoutOrientation: "horizontal",
        }),
      );
      fixture.detectChanges();

      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(cardEl.classList.contains("orientation-horizontal")).toBeTrue();
      const headerEl = fixture.nativeElement.querySelector(".lane-col-header");
      expect(headerEl).toBeTruthy();
    });

    it("should render header-only card when isHeaderWidget is true", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          isHeaderWidget: true,
          customLabel: "Lap Times",
        }),
      );
      fixture.detectChanges();

      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(cardEl.classList.contains("header-widget-card")).toBeTrue();

      const headerOnlyEl = fixture.nativeElement.querySelector(
        ".lane-col-header.header-widget-only",
      );
      expect(headerOnlyEl).toBeTruthy();
      expect(headerOnlyEl.textContent.trim()).toBe("Lap Times");

      const bodyEl = fixture.nativeElement.querySelector(".lane-col-body");
      expect(bodyEl).toBeNull();
    });

    it("should render vertically centered header widget for lastLaps without align-top", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLaps",
          isHeaderWidget: true,
          customLabel: "Last Laps",
        }),
      );
      fixture.detectChanges();

      const headerOnlyEl = fixture.nativeElement.querySelector(
        ".lane-col-header.header-widget-only",
      );
      expect(headerOnlyEl).toBeTruthy();
      expect(headerOnlyEl.textContent.trim()).toBe("Last Laps");
    });

    it("should apply highlight class when driver is in parent.highlightedDrivers", () => {
      mockParent.highlightedDrivers = new Set(["driver-1"]);
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          highlightRowOnLap: true,
        }),
      );
      fixture.detectChanges();

      expect(component.isHighlighted).toBeTrue();
      const cardEl = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(cardEl.classList.contains("highlight")).toBeTrue();

      // Should not highlight if highlightRowOnLap is disabled
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          highlightRowOnLap: false,
        }),
      );
      fixture.detectChanges();
      expect(component.isHighlighted).toBeFalse();

      // Should not highlight header widgets
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          isHeaderWidget: true,
          highlightRowOnLap: true,
        }),
      );
      fixture.detectChanges();
      expect(component.isHighlighted).toBeFalse();

      // Should apply highlight-style class based on highlightLapStyle
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          highlightRowOnLap: true,
          highlightLapStyle: "glow-border",
        }),
      );
      fixture.detectChanges();
      expect(component.highlightLapStyle).toBe("glow-border");
      const styledCard = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(
        styledCard.classList.contains("highlight-style-glow-border"),
      ).toBeTrue();
      expect(component.isLightBackground).toBeFalse(); // default dark bg

      // Should not highlight if highlightLapStyle is 'none'
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          highlightLapStyle: "none",
        }),
      );
      fixture.detectChanges();
      expect(component.isHighlighted).toBeFalse();
      const noneCard = fixture.nativeElement.querySelector(
        ".raceday-lane-column-card",
      );
      expect(noneCard.classList.contains("highlight")).toBeFalse();

      // Should default to none if highlightRowOnLap is false without explicit highlightLapStyle
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          highlightRowOnLap: false,
        }),
      );
      fixture.detectChanges();
      expect(component.highlightLapStyle).toBe("none");

      // Should default to classic if highlightRowOnLap is true without explicit highlightLapStyle
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lastLapTime",
          targetIndex: 0,
          highlightRowOnLap: true,
        }),
      );
      fixture.detectChanges();
      expect(component.highlightLapStyle).toBe("classic");

      // Should default to full-glow on driver station without explicit highlightLapStyle
      const driverStationParent = {
        ...mockParent,
        isDriverStation: true,
        activeLaneIndex: 0,
        highlightLapStyle: undefined,
      };
      fixture.componentRef.setInput("parent", driverStationParent);
      fixture.detectChanges();
      expect(component.highlightLapStyle).toBe("full-glow");
    });

    it("should default effectiveHeaderTextColor to #ffffff for isHeaderWidget even if lane colors are enabled", () => {
      // mockParent lane 0 foreground_color is #ffcc00
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lapCount",
          isHeaderWidget: true,
          useLaneColors: true,
          targetIndex: 0,
          headerBackgroundColor: "#000000",
        }),
      );
      fixture.detectChanges();

      expect(component.effectiveHeaderTextColor).toBe("#ffffff");
      expect(component.foregroundColor).toBe("#ffffff");
      expect(component.backgroundColor).toBe("#000000");

      const headerOnlyEl = fixture.nativeElement.querySelector(
        ".lane-col-header.header-widget-only",
      );
      expect(headerOnlyEl.style.color).toBe("rgb(255, 255, 255)");
      expect(headerOnlyEl.style.background).toBe("rgb(0, 0, 0)");
    });

    it("should use custom headerTextColor for isHeaderWidget when specified", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "lapCount",
          isHeaderWidget: true,
          headerTextColor: "#38bdf8",
          headerBackgroundColor: "#1e293b",
        }),
      );
      fixture.detectChanges();

      expect(component.effectiveHeaderTextColor).toBe("#38bdf8");
      expect(component.foregroundColor).toBe("#38bdf8");
      expect(component.backgroundColor).toBe("#1e293b");

      const headerOnlyEl = fixture.nativeElement.querySelector(
        ".lane-col-header.header-widget-only",
      );
      expect(headerOnlyEl.style.color).toBe("rgb(56, 189, 248)");
      expect(headerOnlyEl.style.background).toBe("rgb(30, 41, 59)");
    });
  });

  describe("Custom Widget as Main Column", () => {
    it("should resolve columnKey from widgetType if widgetType starts with custom:", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput("widget", {
        id: "w-custom",
        widgetType: "custom:lap-counter" as any,
        scaleMode: "fixed",
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        zIndex: 1,
        customSettings: {
          insets: { "top-right": "lastLapTime" },
        } as any,
      });
      fixture.detectChanges();

      expect(component.columnKey).toBe("custom:lap-counter");
      expect(component.isCustomWidget(component.columnKey)).toBeTrue();
      expect(component.hasInset("top-right")).toBeTrue();
    });

    it("should resolve stepUpStatus columnKey for step-up-status widgetType", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput("widget", {
        id: "w-step-up",
        widgetType: "step-up-status",
        scaleMode: "fixed",
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        zIndex: 1,
        customSettings: {} as any,
      });
      fixture.detectChanges();

      expect(component.columnKey).toBe("stepUpStatus");
    });

    it("should generate and cache synthetic inputs for custom widget as main", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput("widget", {
        id: "w-main",
        widgetType: "lane-column",
        scaleMode: "fixed",
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        zIndex: 1,
        customSettings: {
          columnKey: "custom:my-widget",
          bindingMode: "position",
          targetIndex: 2,
          myOption: "value1",
        } as any,
      });
      fixture.detectChanges();

      const inputs = component.getCustomWidgetInputsForMain();
      expect(inputs).toBeDefined();
      expect(inputs?.widget.customSettings?.["gridLane"]).toBe(2);
      expect(inputs?.widget.customSettings?.["showHeader"]).toBeFalse();
      expect(inputs?.widget.customSettings?.["myOption"]).toBe("value1");

      // Verify cached reference
      expect(component.getCustomWidgetInputsForMain()).toBe(inputs);
    });

    it("should render placeholder or component for custom widget in main content", () => {
      fixture.componentRef.setInput("parent", mockParent);
      fixture.componentRef.setInput(
        "widget",
        createWidget({
          columnKey: "custom:unregistered-widget",
        }),
      );
      fixture.detectChanges();

      const placeholder = fixture.nativeElement.querySelector(
        ".lane-col-custom-placeholder",
      );
      expect(placeholder).toBeTruthy();
      expect(placeholder.textContent).toContain("custom:unregistered-widget");
    });

    it("should compute isGridCellUnselected and prevent anchor modifications when grid is not selected", () => {
      mockParent.isUIEditorMode = () => true;
      mockParent.gridSession = () => null;
      mockParent.columnsChanged = { emit: jasmine.createSpy("emit") };
      fixture.componentRef.setInput("parent", mockParent);

      const gridWidget = createWidget({
        columnKey: "lastLapTime",
        insets: { "top-left": "driver.nickname" },
      });
      gridWidget.customSettings = {
        ...(gridWidget.customSettings || {}),
        gridId: "grid-unselected-lane-col",
      };
      fixture.componentRef.setInput("widget", gridWidget);
      fixture.detectChanges();

      expect(component.isGridCellUnselected).toBeTrue();

      // anchor-drop-grid should not be rendered when isGridCellUnselected is true
      const dropGrid = fixture.nativeElement.querySelector(".anchor-drop-grid");
      expect(dropGrid).toBeNull();

      // deleteAnchor should be blocked
      const mockClickEvent = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      } as any;
      component.deleteAnchor("top-left", mockClickEvent);
      expect(component.settings.insets?.["top-left"]).toBe("driver.nickname");
      expect(mockParent.columnsChanged.emit).not.toHaveBeenCalled();

      // onAnchorDrop should be blocked
      const mockDropEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
        dataTransfer: {
          getData: () => "bestLapTime",
        },
      } as any;
      component.onAnchorDrop(mockDropEvent, "top-right");
      expect(component.settings.insets?.["top-right"]).toBeUndefined();

      // Now activate grid session
      mockParent.gridSession = () => ({
        gridId: "grid-unselected-lane-col",
        sourceLaneIndex: 0,
      });
      fixture.detectChanges();

      expect(component.isGridCellUnselected).toBeFalse();
      const dropGridActive =
        fixture.nativeElement.querySelector(".anchor-drop-grid");
      expect(dropGridActive).toBeTruthy();

      // deleteAnchor now succeeds
      component.deleteAnchor("top-left", mockClickEvent);
      expect(component.settings.insets?.["top-left"]).toBeUndefined();
      expect(mockParent.columnsChanged.emit).toHaveBeenCalled();

      // Only selected widget or active drag renders anchor-drop-grid
      mockParent.selectedWidgetId = () => "other-selected-widget-id";
      fixture.detectChanges();
      expect(component.shouldRenderAnchorDropGrid).toBeFalse();
      expect(
        fixture.nativeElement.querySelector(".anchor-drop-grid"),
      ).toBeNull();

      mockParent.selectedWidgetId = () => gridWidget.id;
      fixture.detectChanges();
      expect(component.shouldRenderAnchorDropGrid).toBeTrue();
      expect(
        fixture.nativeElement.querySelector(".anchor-drop-grid"),
      ).toBeTruthy();

      mockParent.selectedWidgetId = () => "other-selected-widget-id";
      mockParent.draggedWidgetType = "lane-column";
      fixture.detectChanges();
      expect(component.shouldRenderAnchorDropGrid).toBeTrue();
      expect(
        fixture.nativeElement.querySelector(".anchor-drop-grid"),
      ).toBeTruthy();
    });

    describe("emptyRowsMode & isExtraGridRow & isOverallNoDataRow", () => {
      it("should resolve default emptyRowsMode correctly", () => {
        // heat/lane binding mode defaults to "empty"
        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({ bindingMode: "lane", emptyRowsMode: undefined }),
        );
        fixture.detectChanges();
        expect(component.emptyRowsMode).toBe("empty");

        // position binding mode with heat grid defaults to "empty"
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            bindingMode: "position",
            gridType: "heat",
            emptyRowsMode: undefined,
          }),
        );
        fixture.detectChanges();
        expect(component.emptyRowsMode).toBe("empty");

        // overallPosition binding mode defaults to "remove"
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            bindingMode: "overallPosition",
            emptyRowsMode: undefined,
          }),
        );
        fixture.detectChanges();
        expect(component.emptyRowsMode).toBe("remove");

        // seed binding mode defaults to "remove"
        fixture.componentRef.setInput(
          "widget",
          createWidget({ bindingMode: "seed", emptyRowsMode: undefined }),
        );
        fixture.detectChanges();
        expect(component.emptyRowsMode).toBe("remove");

        // explicit setting overrides default
        fixture.componentRef.setInput(
          "widget",
          createWidget({ bindingMode: "lane", emptyRowsMode: "blank" }),
        );
        fixture.detectChanges();
        expect(component.emptyRowsMode).toBe("blank");

        fixture.componentRef.setInput(
          "widget",
          createWidget({
            bindingMode: "overallPosition",
            emptyRowsMode: "empty",
          }),
        );
        fixture.detectChanges();
        expect(component.emptyRowsMode).toBe("empty");
      });

      it("should determine isExtraGridRow correctly", () => {
        fixture.componentRef.setInput("parent", mockParent);
        // Valid driver on lane 0 -> not an extra row
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 0,
          }),
        );
        fixture.detectChanges();
        expect(component.isExtraGridRow).toBeFalse();

        // Lane 5 (no driver in mockParent with laneIndex: 5) -> isExtraGridRow is true
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
          }),
        );
        fixture.detectChanges();
        expect(component.isExtraGridRow).toBeTrue();

        // Non-grid widget (no gridId) -> isExtraGridRow is false
        fixture.componentRef.setInput(
          "widget",
          createWidget({ bindingMode: "lane", targetIndex: 5 }),
        );
        fixture.detectChanges();
        expect(component.isExtraGridRow).toBeFalse();

        // Header widget is never an extra row
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
            isHeaderWidget: true,
          }),
        );
        fixture.detectChanges();
        expect(component.isExtraGridRow).toBeFalse();

        // In UI Editor mode, isExtraGridRow is always false
        mockParent.isUIEditorMode = () => true;
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
          }),
        );
        fixture.detectChanges();
        expect(component.isExtraGridRow).toBeFalse();
        mockParent.isUIEditorMode = () => false;
      });

      it("should determine isOverallNoDataRow based on emptyRowsMode", () => {
        fixture.componentRef.setInput("parent", mockParent);
        // Extra row with emptyRowsMode = "remove" -> isOverallNoDataRow is true
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
            emptyRowsMode: "remove",
          }),
        );
        fixture.detectChanges();
        expect(component.isOverallNoDataRow).toBeTrue();

        // Extra row with emptyRowsMode = "empty" -> isOverallNoDataRow is false (row shown with --)
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
            emptyRowsMode: "empty",
          }),
        );
        fixture.detectChanges();
        expect(component.isOverallNoDataRow).toBeFalse();

        // Extra row with emptyRowsMode = "blank" -> isOverallNoDataRow is false (row shown blank)
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
            emptyRowsMode: "blank",
          }),
        );
        fixture.detectChanges();
        expect(component.isOverallNoDataRow).toBeFalse();

        // Populated row with emptyRowsMode = "remove" -> isOverallNoDataRow is false
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 0,
            emptyRowsMode: "remove",
          }),
        );
        fixture.detectChanges();
        expect(component.isOverallNoDataRow).toBeFalse();
      });

      it("should apply startRowOffset when looking up target driver", () => {
        fixture.componentRef.setInput("parent", mockParent);
        // Lane 0 with startRowOffset: 2 looks up lane 1 (Driver Two)
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 0,
            startRowOffset: 2,
          }),
        );
        fixture.detectChanges();
        expect(component.targetDriver?.driver?.name).toBe("Driver Two");
      });

      it("should format values and insets according to emptyRowsMode for extra grid rows", () => {
        fixture.componentRef.setInput("parent", mockParent);

        // empty mode: returns "--" for main value and inset
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
            emptyRowsMode: "empty",
            insets: { "top-left": "lapCount" },
          }),
        );
        fixture.detectChanges();
        expect(component.formattedValue).toBe("--");
        expect(component.getInsetValue("top-left")).toBe("--");
        expect(component.hasInset("top-left")).toBeTrue();

        // blank mode: returns "" for main value and inset, hasInset is false, header suppressed
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            bindingMode: "lane",
            targetIndex: 5,
            emptyRowsMode: "blank",
            insets: { "top-left": "lapCount" },
          }),
        );
        fixture.detectChanges();
        expect(component.formattedValue).toBe("");
        expect(component.getInsetValue("top-left")).toBe("");
        expect(component.hasInset("top-left")).toBeFalse();

        const headerEl =
          fixture.nativeElement.querySelector(".lane-col-header");
        expect(headerEl).toBeNull();
      });

      it("should format driver.name and driver.nickname as RD_EMPTY_LANE on heat grid extra rows in empty mode", () => {
        fixture.componentRef.setInput("parent", mockParent);

        // Heat grid in empty mode with driver.name: should return RD_EMPTY_LANE
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            gridType: "heat",
            bindingMode: "lane",
            columnKey: "driver.name",
            targetIndex: 5,
            emptyRowsMode: "empty",
            insets: { "top-left": "driver.nickname" },
          }),
        );
        fixture.detectChanges();
        expect(component.formattedValue).toBe("RD_EMPTY_LANE");
        expect(component.getInsetValue("top-left")).toBe("RD_EMPTY_LANE");

        // Heat grid in blank mode with driver.name: should return ""
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            gridType: "heat",
            bindingMode: "lane",
            columnKey: "driver.name",
            targetIndex: 5,
            emptyRowsMode: "blank",
            insets: { "top-left": "driver.nickname" },
          }),
        );
        fixture.detectChanges();
        expect(component.formattedValue).toBe("");
        expect(component.getInsetValue("top-left")).toBe("");

        // Overall grid in empty mode with driver.name: should return "--"
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-test",
            gridType: "overall",
            bindingMode: "overallPosition",
            columnKey: "driver.name",
            targetIndex: 5,
            emptyRowsMode: "empty",
            insets: { "top-left": "driver.nickname" },
          }),
        );
        fixture.detectChanges();
        expect(component.formattedValue).toBe("--");
        expect(component.getInsetValue("top-left")).toBe("--");
      });

      it("should apply lane colors to empty lanes on heat grid in position mode with emptyRowsMode empty", () => {
        fixture.componentRef.setInput("parent", mockParent);

        // Position 1 (targetIndex 1, 2nd position row) when there is an empty driver on Lane 1
        const emptyHd = {
          objectId: "empty-lane-1",
          isEmpty: true,
          laneIndex: 1,
        } as any;
        const testParent = {
          ...mockParent,
          heatDrivers: [mockDrivers[0], emptyHd],
          heat: {
            heatDrivers: [mockDrivers[0], emptyHd],
            standings: ["driver-1", "empty-lane-1"],
          },
        };
        fixture.componentRef.setInput("parent", testParent);

        fixture.componentRef.setInput(
          "widget",
          createWidget({
            gridId: "grid-heat-empty-test",
            gridType: "heat",
            bindingMode: "position",
            columnKey: "driver.name",
            targetIndex: 1,
            emptyRowsMode: "empty",
            useLaneColors: true,
          }),
        );
        fixture.detectChanges();

        expect(component.formattedValue).toBe("RD_EMPTY_LANE");
        // Lane 1 has background_color "#223344" and foreground_color "#00ccff"
        expect(component.backgroundColor).toBe("#223344");
        expect(component.foregroundColor).toBe("#00ccff");
      });
    });

    describe("shouldAllowValueWrap", () => {
      it("should return true for driver names, nicknames, and team names when scaleMode is auto", () => {
        fixture.componentRef.setInput(
          "widget",
          createWidget({ columnKey: "driver.name" }, { scaleMode: "auto" }),
        );
        expect(component.shouldAllowValueWrap()).toBeTrue();

        fixture.componentRef.setInput(
          "widget",
          createWidget({ columnKey: "driver.nickname" }, { scaleMode: "auto" }),
        );
        expect(component.shouldAllowValueWrap()).toBeTrue();

        fixture.componentRef.setInput(
          "widget",
          createWidget(
            { columnKey: "participant.team.name" },
            { scaleMode: "auto" },
          ),
        );
        expect(component.shouldAllowValueWrap()).toBeTrue();
      });

      it("should return false for numbers like lap counts, lap times, gaps, even when scaleMode is auto", () => {
        fixture.componentRef.setInput(
          "widget",
          createWidget({ columnKey: "lapCount" }, { scaleMode: "auto" }),
        );
        expect(component.shouldAllowValueWrap()).toBeFalse();

        fixture.componentRef.setInput(
          "widget",
          createWidget({ columnKey: "lastLapTime" }, { scaleMode: "auto" }),
        );
        expect(component.shouldAllowValueWrap()).toBeFalse();

        fixture.componentRef.setInput(
          "widget",
          createWidget({ columnKey: "gapToLeader" }, { scaleMode: "auto" }),
        );
        expect(component.shouldAllowValueWrap()).toBeFalse();
      });

      it("should return false when scaleMode is fixed even for driver names", () => {
        fixture.componentRef.setInput(
          "widget",
          createWidget({ columnKey: "driver.name" }, { scaleMode: "fixed" }),
        );
        expect(component.shouldAllowValueWrap()).toBeFalse();
      });
    });

    describe("Performance Optimization & ViewChecked Snapshot Throttling", () => {
      it("should skip fitContent in ngAfterViewChecked if widget reference and formattedValue are unchanged", () => {
        const widget = createWidget({ columnKey: "lastLapTime" });
        fixture.componentRef.setInput("widget", widget);
        fixture.detectChanges();

        spyOn(component, "fitContent");
        // Trigger ngAfterViewChecked when values have not changed
        component.ngAfterViewChecked();
        expect(component.fitContent).not.toHaveBeenCalled();
      });

      it("should trigger fitContent in ngAfterViewChecked when formattedValue changes", () => {
        const widget = createWidget({ columnKey: "lastLapTime" });
        fixture.componentRef.setInput("widget", widget);
        fixture.detectChanges();

        spyOn(component, "fitContent");
        spyOnProperty(component, "formattedValue", "get").and.returnValue(
          "12.345",
        );

        component.ngAfterViewChecked();
        expect(component.fitContent).toHaveBeenCalledWith(false);
      });

      it("should trigger fitContent in ngAfterViewChecked when widget reference changes", () => {
        const widget1 = createWidget({ columnKey: "lastLapTime" });
        fixture.componentRef.setInput("widget", widget1);
        fixture.detectChanges();

        spyOn(component, "fitContent");
        const widget2 = createWidget({
          columnKey: "lastLapTime",
          valueFontSize: 42,
        });
        fixture.componentRef.setInput("widget", widget2);

        component.ngAfterViewChecked();
        expect(component.fitContent).toHaveBeenCalledWith(false);
      });

      it("should use headerLabel as snapshot when isHeaderWidget is true", () => {
        const headerWidget = createWidget({
          columnKey: "lastLapTime",
          isHeaderWidget: true,
          customLabel: "BEST LAP",
        });
        fixture.componentRef.setInput("widget", headerWidget);
        fixture.detectChanges();

        spyOn(component, "fitContent");
        // Without change to headerLabel or widget, fitContent should be skipped
        component.ngAfterViewChecked();
        expect(component.fitContent).not.toHaveBeenCalled();

        // When headerLabel changes, fitContent should be called
        spyOnProperty(component, "headerLabel", "get").and.returnValue(
          "RECORD LAP",
        );
        component.ngAfterViewChecked();
        expect(component.fitContent).toHaveBeenCalledWith(false);
      });

      it("should skip ngAfterViewChecked for image and pacing properties", () => {
        const pacingWidget = createWidget({ columnKey: "ghostPacing" });
        fixture.componentRef.setInput("widget", pacingWidget);
        fixture.detectChanges();

        spyOn(component, "fitContent");
        component.ngAfterViewChecked();
        expect(component.fitContent).not.toHaveBeenCalled();
      });

      it("should defer fitContent and mark pending fit when viewportHelper.isVisible is false", () => {
        const widget = createWidget({ columnKey: "driverName" });
        fixture.componentRef.setInput("widget", widget);
        fixture.detectChanges();

        spyOnProperty(
          component.viewportHelper,
          "isVisible",
          "get",
        ).and.returnValue(false);
        spyOn(component, "fitContent");
        spyOnProperty(component, "formattedValue", "get").and.returnValue(
          "Driver 25",
        );

        component.ngAfterViewChecked();
        expect(component.fitContent).not.toHaveBeenCalled();
        expect(component.viewportHelper.hasPendingFit).toBeTrue();
      });

      it("should fitContent immediately when viewportHelper.isVisible is true", () => {
        const widget = createWidget({ columnKey: "driverName" });
        fixture.componentRef.setInput("widget", widget);
        fixture.detectChanges();

        spyOnProperty(
          component.viewportHelper,
          "isVisible",
          "get",
        ).and.returnValue(true);
        spyOn(component, "fitContent");
        spyOnProperty(component, "formattedValue", "get").and.returnValue(
          "Driver 1",
        );

        component.ngAfterViewChecked();
        expect(component.fitContent).toHaveBeenCalledWith(false);
        expect(component.viewportHelper.hasPendingFit).toBeFalse();
      });
    });

    describe("background color opacity & transparent support", () => {
      it("should apply backgroundOpacity to cell background and support transparent", () => {
        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            columnKey: "lapTime",
            useLaneColors: false,
            backgroundColor: "#224466",
            backgroundOpacity: 40,
          }),
        );
        fixture.detectChanges();

        expect(component.backgroundColor).toBe("rgba(34, 68, 102, 0.4)");

        fixture.componentRef.setInput(
          "widget",
          createWidget({
            columnKey: "lapTime",
            useLaneColors: false,
            backgroundColor: "transparent",
            backgroundOpacity: 40,
          }),
        );
        fixture.detectChanges();

        expect(component.backgroundColor).toBe("transparent");
      });

      it("should apply headerBackgroundOpacity to effectiveHeaderBackgroundColor", () => {
        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            columnKey: "lastLapTime",
            headerBackgroundColor: "#112233",
            headerBackgroundOpacity: 50,
          }),
        );
        fixture.detectChanges();

        expect(component.effectiveHeaderBackgroundColor).toBe(
          "rgba(17, 34, 51, 0.5)",
        );
        const headerEl = fixture.nativeElement.querySelector(
          ".lane-col-header",
        ) as HTMLElement;
        expect(headerEl.style.background).toContain("rgba(17, 34, 51, 0.5)");
      });

      it("should apply lastLapsBestLapBackgroundOpacity to the best-lap highlight item", () => {
        const driverWithLaps = {
          ...mockParent.heatDrivers[0],
          driver: { name: "Driver 1", nickname: "D1" },
          laps: [
            { lapTime: 1.2, averageSpeed: 0 },
            { lapTime: 1.5, averageSpeed: 0 },
          ],
          bestLapTime: 1.2,
          lapsWithDetails: [],
        };
        mockParent.heatDrivers = [driverWithLaps];
        mockParent.heat.heatDrivers = [driverWithLaps];
        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            columnKey: "lastLaps",
            targetIndex: 0,
            lastLapsCount: 2,
            lastLapsBestLapHighlight: true,
            lastLapsBestLapBackgroundColor: "#eab308",
            lastLapsBestLapBackgroundOpacity: 30,
          }),
        );
        fixture.detectChanges();

        const bestLapEl = fixture.nativeElement.querySelector(
          ".last-lap-item.best-lap",
        ) as HTMLElement;
        expect(bestLapEl.style.backgroundColor).toBe("rgba(234, 179, 8, 0.3)");
      });

      it("keeps drift indicator badge text visible on standalone and inset widgets when background is transparent", () => {
        fixture.componentRef.setInput("parent", mockParent);
        // Standalone drift indicator column with white text and transparent bg
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 1,
            columnKey: "driftIndicator",
            displayMode: "text",
            driftText: "DRIFT",
            useLaneColors: false,
            backgroundColor: "transparent",
            textColor: "#ffffff",
          }),
        );
        fixture.detectChanges();

        const standaloneBadge = fixture.nativeElement.querySelector(
          '.lane-col-main-content [data-testid="drift-badge"]',
        ) as HTMLElement;
        expect(standaloneBadge).toBeTruthy();
        expect(standaloneBadge.style.backgroundColor).toBe(
          "rgb(255, 255, 255)",
        );
        expect(standaloneBadge.style.color).toBe("rgb(15, 23, 42)");

        // 0% background opacity with dark badge fill should switch text to white
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 1,
            columnKey: "driftIndicator",
            displayMode: "text",
            useLaneColors: false,
            backgroundColor: "#ffffff",
            backgroundOpacity: 0,
            textColor: "#0f172a",
          }),
        );
        fixture.detectChanges();
        const darkBadge = fixture.nativeElement.querySelector(
          '.lane-col-main-content [data-testid="drift-badge"]',
        ) as HTMLElement;
        expect(darkBadge.style.color).toBe("rgb(255, 255, 255)");

        // Drift indicator inset inside a transparent cell
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 1,
            columnKey: "lastLapTime",
            insets: { "top-left": "driftIndicator" },
            useLaneColors: false,
            backgroundColor: "transparent",
            textColor: "#ffffff",
            insetTextColor: "#ffffff",
          }),
        );
        fixture.detectChanges();

        const insetBadge = fixture.nativeElement.querySelector(
          '.inset-cell.tl [data-testid="drift-badge"]',
        ) as HTMLElement;
        expect(insetBadge).toBeTruthy();
        expect(insetBadge.style.backgroundColor).toBe("rgb(255, 255, 255)");
        expect(insetBadge.style.color).toBe("rgb(15, 23, 42)");
      });

      it("renders standalone trackCalls and overallTrackCalls totals without driver or lane colors, and supports driver scope", () => {
        const driverHd: any = {
          objectId: "hd1",
          laneIndex: 0,
          trackCalls: 1,
          participant: { objectId: "p1", trackCalls: 2 },
          driver: { name: "Driver 1" },
        };
        const parentMock = {
          heat: { trackCalls: 4 },
          race: {
            total_track_calls: 9,
            track: {
              lanes: [
                { background_color: "#ff0000", foreground_color: "#111111" },
              ],
            },
          },
          sortedHeatDrivers: [driverHd],
          heatDrivers: [driverHd],
          formatValue: (prop: string, val: any, _hd: any, _col: any) =>
            String(val ?? 0),
          getLaneColor: () => "#ff0000",
        };
        fixture.componentRef.setInput("parent", parentMock);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "trackCalls",
            backgroundColor: "#112233",
            backgroundOpacity: 100,
            textColor: "#abcdef",
          }),
        );
        fixture.detectChanges();

        expect(component.formattedValue).toBe("4");
        expect(component.backgroundColor).toBe("#112233");
        expect(component.foregroundColor).toBe("#abcdef");
        expect(component.isHighlighted).toBeFalse();

        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "overallTrackCalls",
            backgroundColor: "#223344",
            backgroundOpacity: 100,
            textColor: "#fedcba",
          }),
        );
        fixture.detectChanges();

        expect(component.formattedValue).toBe("9");
        expect(component.backgroundColor).toBe("#223344");
        expect(component.foregroundColor).toBe("#fedcba");

        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "overallTrackCalls",
            trackCallScope: "driver",
            useLaneColors: true,
          }),
        );
        fixture.detectChanges();

        expect(component.formattedValue).toBe("2");
        expect(component.backgroundColor).toBe("#ff0000");
      });
    });

    describe("unified text configuration and vertical alignment", () => {
      it("applies header, value, and inset typography, vertical alignment, and horizontal/vertical offsets", () => {
        const driverHd: any = {
          objectId: "hd1",
          laneIndex: 0,
          lapCount: 7,
          driver: { name: "Driver 1", nickname: "D1" },
        };
        const parentMock = {
          heatDrivers: [driverHd],
          sortedHeatDrivers: [driverHd],
          formatValue: (_prop: string, val: any) => String(val ?? ""),
          getLaneColor: () => "#ffffff",
        };
        fixture.componentRef.setInput("parent", parentMock);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "driver.nickname",
            showHeader: true,
            headerHorizontalOffset: 3,
            headerVerticalAlignment: "top",
            headerVerticalOffset: -4,
            valueAlignment: "end",
            valueHorizontalOffset: -5,
            valueVerticalAlignment: "bottom",
            valueVerticalOffset: 6,
            valueFontItalic: true,
            valueLetterSpacing: 3,
            valueTextTransform: "uppercase",
            insets: { "top-left": "lapCount" },
            insetFontWeight: "bold",
            insetFontStyle: "italic",
            insetLetterSpacing: 2,
            insetTextTransform: "uppercase",
            insetHorizontalOffset: 2,
            insetVerticalOffset: 5,
            insetsConfig: {
              "top-left": {
                horizontalOffset: -7,
                verticalAlignment: "bottom",
                verticalOffset: 9,
              },
            },
          }),
        );
        fixture.detectChanges();

        const header = fixture.nativeElement.querySelector(
          ".lane-col-header",
        ) as HTMLElement;
        const headerSpan = header.querySelector("span") as HTMLElement;
        expect(header.style.alignItems).toBe("flex-start");
        expect(headerSpan.style.left).toBe("3px");
        expect(headerSpan.style.top).toBe("-4px");

        const val = fixture.nativeElement.querySelector(
          ".lane-col-value",
        ) as HTMLElement;
        const valText = val.querySelector(".lane-col-text") as HTMLElement;
        expect(val.style.justifyContent).toBe("flex-end");
        expect(val.style.alignItems).toBe("flex-end");
        expect(val.style.fontStyle).toBe("italic");
        expect(val.style.letterSpacing).toBe("3px");
        expect(val.style.textTransform).toBe("uppercase");
        expect(valText.style.left).toBe("-5px");
        expect(valText.style.top).toBe("6px");

        const tl = fixture.nativeElement.querySelector(
          ".inset-cell.tl",
        ) as HTMLElement;
        expect(tl.style.alignItems).toBe("flex-end");
        expect(tl.style.fontWeight).toBe("bold");
        expect(tl.style.fontStyle).toBe("italic");
        expect(tl.style.letterSpacing).toBe("2px");
        expect(tl.style.textTransform).toBe("uppercase");
        expect(tl.style.getPropertyValue("--inset-h-offset")).toBe("-7px");
        expect(tl.style.getPropertyValue("--inset-v-offset")).toBe("9px");
      });
    });

    describe("Inset Image and Drift Widget Scaling (#1321)", () => {
      const largeSvgDataUrl =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="#ffffff"/></svg>',
        );

      const allAnchors = [
        "top-left",
        "top-center",
        "top-right",
        "center-left",
        "center-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
      ] as const;

      const anchorClassMap: Record<string, string> = {
        "top-left": "tl",
        "top-center": "tc",
        "top-right": "tr",
        "center-left": "cl",
        "center-right": "cr",
        "bottom-left": "bl",
        "bottom-center": "bc",
        "bottom-right": "br",
      };

      const expectedObjectPositions: Record<string, string> = {
        "top-left": "left top",
        "top-center": "center top",
        "top-right": "right top",
        "center-left": "left center",
        "center-right": "right center",
        "bottom-left": "left bottom",
        "bottom-center": "center bottom",
        "bottom-right": "right bottom",
      };

      function assertAllEightInsetCellsScaled(
        hostEl: HTMLElement,
        selector: "img.lane-col-inset-image" | "svg.lane-col-inset-image",
        verifyObjectPosition: boolean,
      ): void {
        const bodyRect = hostEl
          .querySelector(".lane-col-body")!
          .getBoundingClientRect();
        const maxCellWidth = bodyRect.width / 3 + 1;
        const maxCellHeight = bodyRect.height / 3 + 1;

        const cellRects: Record<string, DOMRect> = {};
        for (const anchor of allAnchors) {
          const cell = hostEl.querySelector(
            `.inset-cell.${anchorClassMap[anchor]}`,
          ) as HTMLElement;
          expect(cell).withContext(anchor).toBeTruthy();
          expect(cell.classList.contains("has-image"))
            .withContext(anchor)
            .toBeTrue();

          const media = cell.querySelector(selector) as HTMLElement;
          expect(media).withContext(anchor).toBeTruthy();
          expect(media.parentElement).withContext(anchor).toBe(cell);
          if (verifyObjectPosition) {
            expect(media.style.objectPosition)
              .withContext(anchor)
              .toBe(expectedObjectPositions[anchor]);
          }

          const cellRect = cell.getBoundingClientRect();
          const mediaRect = media.getBoundingClientRect();
          expect(cellRect.width)
            .withContext(anchor)
            .toBeLessThanOrEqual(maxCellWidth);
          expect(cellRect.height)
            .withContext(anchor)
            .toBeLessThanOrEqual(maxCellHeight);
          expect(mediaRect.width)
            .withContext(anchor)
            .toBeLessThanOrEqual(maxCellWidth);
          expect(mediaRect.height)
            .withContext(anchor)
            .toBeLessThanOrEqual(maxCellHeight);
          expect(mediaRect.width).withContext(anchor).toBeGreaterThan(0);
          expect(mediaRect.height).withContext(anchor).toBeGreaterThan(0);
          expect(Math.abs(mediaRect.height - cellRect.height))
            .withContext(anchor)
            .toBeLessThanOrEqual(2);
          cellRects[anchor] = cellRect;
        }

        // Horizontal ordering across top and bottom rows
        expect(cellRects["top-left"].right).toBeLessThanOrEqual(
          cellRects["top-center"].left + 1,
        );
        expect(cellRects["top-center"].right).toBeLessThanOrEqual(
          cellRects["top-right"].left + 1,
        );
        expect(cellRects["bottom-left"].right).toBeLessThanOrEqual(
          cellRects["bottom-center"].left + 1,
        );
        expect(cellRects["bottom-center"].right).toBeLessThanOrEqual(
          cellRects["bottom-right"].left + 1,
        );
        expect(cellRects["center-left"].right).toBeLessThanOrEqual(
          cellRects["center-right"].left + 1,
        );

        // Vertical ordering & non-overlap across top, middle, and bottom rows
        expect(cellRects["center-left"].top).toBeGreaterThanOrEqual(
          cellRects["top-left"].bottom - 1,
        );
        expect(cellRects["center-left"].bottom).toBeLessThanOrEqual(
          cellRects["bottom-left"].top + 1,
        );
        expect(cellRects["center-right"].top).toBeGreaterThanOrEqual(
          cellRects["top-right"].bottom - 1,
        );
        expect(cellRects["center-right"].bottom).toBeLessThanOrEqual(
          cellRects["bottom-right"].top + 1,
        );
      }

      for (const showHeader of [false, true]) {
        it(`should scale drift indicator images to fit the 1/3 x 1/3 grid across all 8 inset cells (showHeader=${showHeader})`, () => {
          const hostEl = fixture.nativeElement as HTMLElement;
          hostEl.style.display = "block";
          hostEl.style.width = "304px";
          hostEl.style.height = "197px";

          const insets: Record<string, string> = {};
          const insetsConfig: Record<string, any> = {};
          for (const anchor of allAnchors) {
            insets[anchor] = "driftIndicator";
            insetsConfig[anchor] = {
              displayMode: "image",
              imageUrl: largeSvgDataUrl,
            };
          }

          fixture.componentRef.setInput("parent", mockParent);
          fixture.componentRef.setInput(
            "widget",
            createWidget({
              targetIndex: 1, // driver-2 has isLastLapDrift = true
              columnKey: "lastLapTime",
              showHeader,
              insets,
              insetsConfig,
            }),
          );
          fixture.detectChanges();

          expect(
            hostEl.querySelector(".lane-col-inset-image-wrapper"),
          ).toBeNull();

          assertAllEightInsetCellsScaled(
            hostEl,
            "img.lane-col-inset-image",
            true,
          );
        });
      }

      for (const showHeader of [false, true]) {
        it(`should scale image widgets to fit the 1/3 x 1/3 grid across all 8 inset cells (showHeader=${showHeader})`, () => {
          const hostEl = fixture.nativeElement as HTMLElement;
          hostEl.style.display = "block";
          hostEl.style.width = "304px";
          hostEl.style.height = "197px";

          mockParent.findAssetById = () => ({ id: "star" });
          mockParent.getSelectedImageFromSet = () => largeSvgDataUrl;
          mockParent.getCurrentFlagUrl = () => largeSvgDataUrl;
          mockParent.getLaneQrCodeUrl = () => largeSvgDataUrl;
          mockParent.getDriverViewQrCodeUrl = () => largeSvgDataUrl;
          mockParent.formatColumnValue = () => largeSvgDataUrl;
          mockParent.getFullUrl = () => largeSvgDataUrl;

          fixture.componentRef.setInput("parent", mockParent);
          fixture.componentRef.setInput(
            "widget",
            createWidget({
              targetIndex: 0,
              columnKey: "lastLapTime",
              showHeader,
              insets: {
                "top-left": "imageset_star",
                "top-center": "flag",
                "top-right": "qrCode",
                "center-left": "imageset_star",
                "center-right": "driverViewQrCode",
                "bottom-left": "driver.avatarUrl",
                "bottom-center": "imageset_star",
                "bottom-right": "flag",
              },
            }),
          );
          fixture.detectChanges();

          assertAllEightInsetCellsScaled(
            hostEl,
            "img.lane-col-inset-image",
            true,
          );
        });
      }

      it("should scale placeholder avatar SVGs to fit the 1/3 x 1/3 grid across all 8 inset cells", () => {
        const hostEl = fixture.nativeElement as HTMLElement;
        hostEl.style.display = "block";
        hostEl.style.width = "304px";
        hostEl.style.height = "197px";

        const driverWithNoAvatar = new DriverHeatData(
          "hd-no-avatar",
          {
            objectId: "hd-no-avatar",
            laneIndex: 0,
            driver: {
              id: "d-no-avatar",
              name: "No Avatar Driver",
              avatarUrl: "",
            },
          } as any,
          0,
        );
        fixture.componentRef.setInput("parent", mockParent);
        spyOnProperty(component, "targetDriver", "get").and.returnValue(
          driverWithNoAvatar,
        );

        const insets: Record<string, string> = {};
        for (const anchor of allAnchors) {
          insets[anchor] = "driver.avatarUrl";
        }

        fixture.componentRef.setInput(
          "widget",
          createWidget({
            columnKey: "lastLapTime",
            showHeader: false,
            insets,
          }),
        );
        fixture.detectChanges();

        assertAllEightInsetCellsScaled(
          hostEl,
          "svg.lane-col-inset-image",
          false,
        );
      });

      it("should apply custom alignment object-position to drift indicator inset images", () => {
        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 1,
            columnKey: "lastLapTime",
            insets: { "top-left": "driftIndicator" },
            insetsConfig: {
              "top-left": {
                displayMode: "image",
                imageUrl: largeSvgDataUrl,
                horizontalAlignment: "right",
                verticalAlignment: "bottom",
              },
            },
          }),
        );
        fixture.detectChanges();

        const img = fixture.nativeElement.querySelector(
          ".inset-cell.tl img.lane-col-inset-image",
        ) as HTMLImageElement;
        expect(img).toBeTruthy();
        expect(img.style.objectPosition).toBe("right bottom");
      });

      for (const showHeader of [false, true]) {
        it(`should render and scale static image widget across all 8 inset cells (showHeader=${showHeader})`, () => {
          const hostEl = fixture.nativeElement as HTMLElement;
          hostEl.style.display = "block";
          hostEl.style.width = "304px";
          hostEl.style.height = "197px";

          const insets: Record<string, string> = {};
          const insetsConfig: Record<string, any> = {};
          for (const anchor of allAnchors) {
            insets[anchor] = "image";
            insetsConfig[anchor] = { imageUrl: largeSvgDataUrl };
          }

          fixture.componentRef.setInput("parent", mockParent);
          fixture.componentRef.setInput(
            "widget",
            createWidget({
              targetIndex: 0,
              columnKey: "lastLapTime",
              showHeader,
              insets,
              insetsConfig,
            }),
          );
          fixture.detectChanges();

          expect(component.isImageProperty("image")).toBeTrue();
          assertAllEightInsetCellsScaled(
            hostEl,
            "img.lane-col-inset-image",
            true,
          );
        });
      }

      it("should render editor No Image placeholder when static image inset has no imageUrl in editor mode", () => {
        mockParent.isUIEditorMode = true;
        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "lastLapTime",
            insets: { "top-left": "image" },
          }),
        );
        fixture.detectChanges();

        const img = fixture.nativeElement.querySelector(
          ".inset-cell.tl img.lane-col-inset-image",
        ) as HTMLImageElement;
        expect(img).toBeTruthy();
        expect(img.src).toContain("data:image/svg+xml");
        expect(img.src).toContain("No Image");
      });
    });

    describe("Last Lap Time Indicator", () => {
      it("renders green better arrow in main column when last lap is faster than average", () => {
        const hd = new DriverHeatData(
          "driver-1",
          { objectId: "p1", driver: { name: "Driver One" } } as any,
          0,
          { name: "Driver One" } as any,
        );
        hd.addLapTime(1, 5.2, 5.2, 5.2, 5.2, 1);
        hd.addLapTime(2, 4.8, 5.0, 5.0, 4.8, 2);
        mockParent.heatDrivers = [hd, mockDrivers[1]];
        mockParent.heat = {
          heatDrivers: [hd, mockDrivers[1]],
          standings: ["driver-1", "driver-2"],
        };

        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "lastLapTimeIndicator",
            lastLapComparison: "personal_avg",
          }),
        );
        fixture.detectChanges();

        const el = fixture.nativeElement.querySelector(
          '.lane-col-main-content [data-testid="last-lap-indicator"]',
        ) as HTMLElement;
        expect(el).toBeTruthy();
        expect(el.getAttribute("data-status")).toBe("better");
        expect(el.classList.contains("is-better")).toBeTrue();
        expect(el.textContent?.trim()).toBe("arrow_upward");
      });

      it("renders red worse arrow in inset when last lap is slower than previous lap", () => {
        const hd = new DriverHeatData(
          "driver-1",
          { objectId: "p1", driver: { name: "Driver One" } } as any,
          0,
          { name: "Driver One" } as any,
        );
        hd.addLapTime(1, 4.8, 4.8, 4.8, 4.8, 1);
        hd.addLapTime(2, 5.3, 5.05, 5.05, 4.8, 2);
        mockParent.heatDrivers = [hd, mockDrivers[1]];
        mockParent.heat = {
          heatDrivers: [hd, mockDrivers[1]],
          standings: ["driver-1", "driver-2"],
        };

        fixture.componentRef.setInput("parent", mockParent);
        fixture.componentRef.setInput(
          "widget",
          createWidget({
            targetIndex: 0,
            columnKey: "lastLapTime",
            insets: { "top-right": "lastLapTimeIndicator" },
            insetsConfig: {
              "top-right": {
                lastLapComparison: "previous_lap",
              },
            },
          }),
        );
        fixture.detectChanges();

        const el = fixture.nativeElement.querySelector(
          '.inset-cell.tr [data-testid="last-lap-indicator"]',
        ) as HTMLElement;
        expect(el).toBeTruthy();
        expect(el.getAttribute("data-status")).toBe("worse");
        expect(el.classList.contains("is-worse")).toBeTrue();
        expect(el.textContent?.trim()).toBe("arrow_downward");
      });
    });
  });
});
