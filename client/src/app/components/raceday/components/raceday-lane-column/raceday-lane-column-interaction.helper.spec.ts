import { Role } from "@app/models/role";
import { RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";

import {
  applyLaneColumnLastLapsFit,
  deleteLaneColumnAnchor,
  fitLaneColumnHeaderText,
  formatLaneColumnInsetValue,
  handleLaneColumnCardClick,
  handleLaneColumnInsetClick,
  isLaneColumnInsetLapCount,
  isLaneColumnLapCountClickable,
  isLaneColumnPracticeLaneResetActive,
  isLaneColumnTeamDriverSwapActive,
  isNameOrNicknameProperty,
  isTeamProperty,
  notifyLaneColumnParentChange,
  resolveEffectiveHeaderFontSize,
  resolveEffectiveInsetFontSize,
  resolveHeatEmptyLaneIndex,
  resolveLaneColumnBackgroundColor,
  resolveLaneColumnCardTooltip,
  resolveLaneColumnForegroundColor,
  resolveLaneColumnFormattedValue,
  setLaneColumnInset,
} from "./raceday-lane-column-interaction.helper";

describe("raceday-lane-column-interaction.helper", () => {
  const mockTranslationService: any = {
    translate: jasmine.createSpy("translate").and.callFake((key: string) => {
      if (key === "RD_LAP_COLUMN_TOOLTIP") return "Edit Laps";
      if (key === "RD_PRACTICE_DRIVER_TOOLTIP") return "Practice Driver";
      if (key === "RD_TEAM_DRIVER_TOOLTIP") return "Swap Driver";
      return key;
    }),
  };

  const dummyParticipant: any = { objectId: "d1", name: "Driver 1" };
  const mockHd = new DriverHeatData("d1", dummyParticipant, 0);

  describe("isLaneColumnLapCountClickable", () => {
    it("should return false if parent, hd, or isUIEditorMode is set", () => {
      expect(
        isLaneColumnLapCountClickable(null, mockHd, "lapCount", false),
      ).toBeFalse();
      expect(
        isLaneColumnLapCountClickable({}, undefined, "lapCount", false),
      ).toBeFalse();
      expect(
        isLaneColumnLapCountClickable({}, mockHd, "lapCount", true),
      ).toBeFalse();
    });

    it("should delegate to parent.isLapCountColumnClickable when present", () => {
      const parent = {
        isLapCountColumnClickable: jasmine.createSpy().and.returnValue(true),
      };
      expect(
        isLaneColumnLapCountClickable(parent, mockHd, "customProp", false),
      ).toBeTrue();
      expect(parent.isLapCountColumnClickable).toHaveBeenCalledWith(mockHd, {
        propertyName: "customProp",
      });
    });

    it("should recognize default lap count columns", () => {
      const parent = {};
      expect(
        isLaneColumnLapCountClickable(parent, mockHd, "lapCount", false),
      ).toBeTrue();
      expect(
        isLaneColumnLapCountClickable(
          parent,
          mockHd,
          "physicalLapCount",
          false,
        ),
      ).toBeTrue();
      expect(
        isLaneColumnLapCountClickable(parent, mockHd, "totalTime", false),
      ).toBeTrue();
      expect(
        isLaneColumnLapCountClickable(
          parent,
          mockHd,
          "overallTotalTime",
          false,
        ),
      ).toBeTrue();
      expect(
        isLaneColumnLapCountClickable(parent, mockHd, "driver.name", false),
      ).toBeFalse();
    });
  });

  describe("isLaneColumnTeamDriverSwapActive", () => {
    it("should return false if parent or hd missing or in UI editor mode", () => {
      expect(
        isLaneColumnTeamDriverSwapActive(null, mockHd, "driver.name", false),
      ).toBeFalse();
      expect(
        isLaneColumnTeamDriverSwapActive({}, undefined, "driver.name", false),
      ).toBeFalse();
      expect(
        isLaneColumnTeamDriverSwapActive({}, mockHd, "driver.name", true),
      ).toBeFalse();
    });

    it("should delegate to parent.isTeamDriverSwapActive when present", () => {
      const parent = {
        isTeamDriverSwapActive: jasmine.createSpy().and.returnValue(true),
      };
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "driver.name", false),
      ).toBeTrue();
    });

    it("should return false for VIEWER role", () => {
      const parent = {
        isTeam: () => true,
        authService: { currentRole: Role.VIEWER },
      };
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "driver.name", false),
      ).toBeFalse();
    });

    it("should return true for team driver swap when conditions met", () => {
      const parent = {
        isTeam: () => true,
        authService: { currentRole: Role.ADMIN },
      };
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "driver.name", false),
      ).toBeTrue();
      expect(
        isLaneColumnTeamDriverSwapActive(
          parent,
          mockHd,
          "driver.nickname",
          false,
        ),
      ).toBeTrue();
      expect(
        isLaneColumnTeamDriverSwapActive(
          parent,
          mockHd,
          "participant.team.name_suffix",
          false,
        ),
      ).toBeTrue();
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "lapTime", false),
      ).toBeFalse();

      // Should return true when column is lapTime but insets contain team or name widget
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "lapTime", false, {
          "bottom-right": "participant.team.name",
        }),
      ).toBeTrue();
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "lapTime", false, {
          "top-left": "driver.name",
        }),
      ).toBeTrue();
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "lapTime", false, {
          "bottom-right": "bestLapTime",
        }),
      ).toBeFalse();
    });

    it("should return false when isDriverSwapDisabled returns true", () => {
      const parent = {
        isTeam: () => true,
        isDriverSwapDisabled: () => true,
        authService: { currentRole: Role.ADMIN },
      };
      expect(
        isLaneColumnTeamDriverSwapActive(parent, mockHd, "driver.name", false),
      ).toBeFalse();
    });
  });

  describe("isLaneColumnPracticeLaneResetActive", () => {
    it("should return false if parent missing, in UI editor, not practice, or VIEWER", () => {
      expect(
        isLaneColumnPracticeLaneResetActive(null, "laneNumber", false),
      ).toBeFalse();
      expect(
        isLaneColumnPracticeLaneResetActive(
          { race: { practice: true } },
          "laneNumber",
          true,
        ),
      ).toBeFalse();
      expect(
        isLaneColumnPracticeLaneResetActive(
          { race: { practice: false } },
          "laneNumber",
          false,
        ),
      ).toBeFalse();
      expect(
        isLaneColumnPracticeLaneResetActive(
          {
            race: { practice: true },
            authService: { currentRole: Role.VIEWER },
          },
          "laneNumber",
          false,
        ),
      ).toBeFalse();
    });

    it("should return true for practice lane or name properties", () => {
      const parent = {
        race: { practice: true },
        authService: { currentRole: Role.ADMIN },
      };
      expect(
        isLaneColumnPracticeLaneResetActive(parent, "laneNumber", false),
      ).toBeTrue();
      expect(
        isLaneColumnPracticeLaneResetActive(parent, "driver.name", false),
      ).toBeTrue();
      expect(
        isLaneColumnPracticeLaneResetActive(parent, "lapTime", false),
      ).toBeFalse();
    });
  });

  describe("resolveLaneColumnCardTooltip", () => {
    it("should return null in UI editor mode or when neither active", () => {
      expect(
        resolveLaneColumnCardTooltip(
          mockTranslationService,
          true,
          true,
          {},
          true,
        ),
      ).toBeNull();
      expect(
        resolveLaneColumnCardTooltip(
          mockTranslationService,
          false,
          false,
          {},
          false,
        ),
      ).toBeNull();
    });

    it("should return lap tooltip when lap count is clickable", () => {
      expect(
        resolveLaneColumnCardTooltip(
          mockTranslationService,
          true,
          false,
          {},
          false,
        ),
      ).toBe("Edit Laps");
    });

    it("should return practice or team tooltip when driver swap is active", () => {
      expect(
        resolveLaneColumnCardTooltip(
          mockTranslationService,
          false,
          true,
          { race: { practice: true } },
          false,
        ),
      ).toBe("Practice Driver");
      expect(
        resolveLaneColumnCardTooltip(
          mockTranslationService,
          false,
          true,
          { race: { practice: false } },
          false,
        ),
      ).toBe("Swap Driver");
    });
  });

  describe("isLaneColumnInsetLapCount", () => {
    it("should return false in UI editor mode or if key is undefined", () => {
      expect(isLaneColumnInsetLapCount("lapCount", true)).toBeFalse();
      expect(isLaneColumnInsetLapCount(undefined, false)).toBeFalse();
    });

    it("should identify lap count keys", () => {
      expect(isLaneColumnInsetLapCount("lapCount", false)).toBeTrue();
      expect(isLaneColumnInsetLapCount("physicalLapCount", false)).toBeTrue();
      expect(isLaneColumnInsetLapCount("totalTime", false)).toBeTrue();
      expect(isLaneColumnInsetLapCount("overallTotalTime", false)).toBeTrue();
      expect(isLaneColumnInsetLapCount("driver.name", false)).toBeFalse();
    });
  });

  describe("formatLaneColumnInsetValue", () => {
    it("should return empty string if key is falsy", () => {
      expect(
        formatLaneColumnInsetValue(
          mockHd,
          "top-left",
          undefined,
          {} as any,
          {},
        ),
      ).toBe("");
    });

    it("should return '--' if hd is undefined", () => {
      expect(
        formatLaneColumnInsetValue(
          undefined,
          "top-left",
          "lapCount",
          {} as any,
          {},
        ),
      ).toBe("--");
    });

    it("should handle emptyRowsMode for undefined driver", () => {
      // blank mode returns empty string
      expect(
        formatLaneColumnInsetValue(
          undefined,
          "top-left",
          "lapCount",
          { emptyRowsMode: "blank" } as any,
          {},
        ),
      ).toBe("");

      // empty mode returns '--'
      expect(
        formatLaneColumnInsetValue(
          undefined,
          "top-left",
          "lapCount",
          { emptyRowsMode: "empty" } as any,
          {},
        ),
      ).toBe("--");
    });

    it("should delegate to parent.formatValue when available", () => {
      const parent = {
        columns: [{ propertyName: "lapCount" }],
        formatValue: jasmine.createSpy().and.returnValue("42 Laps"),
      };
      const result = formatLaneColumnInsetValue(
        mockHd,
        "top-left",
        "lapCount",
        {
          insetsConfig: {
            "top-left": {
              timeDecimalPlaces: 4,
              lapDecimalPlaces: 1,
              decimalPlaces: 2,
              timeDisplayFormat: "seconds",
              timeSubsecondMode: "always",
              timeSubsecondThreshold: 5,
              timeSubsecondDecimals: 3,
            },
          },
        } as any,
        parent,
      );
      expect(result).toBe("42 Laps");
      expect(parent.formatValue).toHaveBeenCalled();
    });

    it("should pass gapMode always_laps to getPropertyValue and formatValue for insets", () => {
      let passedValue: any;
      const parent = {
        columns: [{ propertyName: "gap" }],
        formatValue: jasmine.createSpy().and.callFake((_k, val) => {
          passedValue = val;
          return "mock-gap";
        }),
      };
      const hdWithGaps: any = {
        ...mockHd,
        gapLeader: 2.461,
        gapLeaderLaps: 0.5,
      };
      const result = formatLaneColumnInsetValue(
        hdWithGaps,
        "bottom-right",
        "gap",
        {
          insetsConfig: {
            "bottom-right": {
              gapTarget: "leader",
              gapMode: "always_laps",
            },
          },
        } as any,
        parent,
      );
      expect(result).toBe("mock-gap");
      expect(passedValue).toBe(0.5);
    });

    it("should return team name in fallback when isOverallOrSeedDataSource is true and driver is a team", () => {
      const teamHd = {
        participant: { team: { name: "Apex Racers" } },
        driver: { name: "Alice", nickname: "Rocket" },
      } as any;
      const resName = formatLaneColumnInsetValue(
        teamHd,
        "top-left",
        "driver.name",
        { gridType: "overall" } as any,
        {},
      );
      expect(resName).toBe("Apex Racers");

      const resNick = formatLaneColumnInsetValue(
        teamHd,
        "top-left",
        "driver.nickname",
        { bindingMode: "seed" } as any,
        {},
      );
      expect(resNick).toBe("Apex Racers");
    });
  });

  describe("fitLaneColumnHeaderText", () => {
    it("should measure and scale font size appropriately", () => {
      const cardEl = document.createElement("div");
      Object.defineProperty(cardEl, "clientWidth", {
        value: 100,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 50,
        configurable: true,
      });
      const headerEl = document.createElement("div");
      headerEl.className = "lane-col-header";
      cardEl.appendChild(headerEl);

      fitLaneColumnHeaderText(
        cardEl,
        { headerFontSize: 24 } as any,
        null,
        "TEST HEADER",
      );
      expect(headerEl.style.fontSize).toMatch(/\d+px/);
    });

    it("should respect explicit headerFontSize in auto scaleMode and fit within bounds", () => {
      const cardEl = document.createElement("div");
      Object.defineProperty(cardEl, "clientWidth", {
        value: 200,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 100,
        configurable: true,
      });
      const headerEl = document.createElement("div");
      headerEl.className = "lane-col-header";
      cardEl.appendChild(headerEl);

      fitLaneColumnHeaderText(
        cardEl,
        { headerFontSize: 28 } as any,
        { scaleMode: "auto" } as any,
        "TEST",
      );
      const parsedSize = parseInt(headerEl.style.fontSize, 10);
      expect(parsedSize).toBe(28);
    });

    it("should auto-scale header font size in auto scaleMode when custom headerFontSize is not set", () => {
      const cardEl = document.createElement("div");
      Object.defineProperty(cardEl, "clientWidth", {
        value: 200,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 100,
        configurable: true,
      });
      const headerEl = document.createElement("div");
      headerEl.className = "lane-col-header";
      cardEl.appendChild(headerEl);

      fitLaneColumnHeaderText(
        cardEl,
        {} as any,
        { scaleMode: "auto" } as any,
        "TEST",
      );
      const parsedSize = parseInt(headerEl.style.fontSize, 10);
      expect(parsedSize).toBeGreaterThan(8);
    });

    it("should wrap multi-line header text when wrapping allows a larger font size without overflowing", () => {
      const cardEl = document.createElement("div");
      cardEl.className = "header-widget-card";
      Object.defineProperty(cardEl, "clientWidth", {
        value: 120,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 40,
        configurable: true,
      });
      const headerEl = document.createElement("div");
      headerEl.className = "lane-col-header header-widget-only";
      cardEl.appendChild(headerEl);

      fitLaneColumnHeaderText(
        cardEl,
        { isHeaderWidget: true } as any,
        { scaleMode: "auto" } as any,
        "Super Long Nickname Name Should Fit",
      );
      expect(headerEl.style.whiteSpace).toBe("normal");
      expect(headerEl.style.wordBreak).toBe("break-word");
      const parsedSize = parseInt(headerEl.style.fontSize, 10);
      expect(parsedSize).toBeGreaterThanOrEqual(7);
    });

    it("should scale down on single line when text cannot wrap or is a single long word", () => {
      const cardEl = document.createElement("div");
      cardEl.className = "header-widget-card";
      Object.defineProperty(cardEl, "clientWidth", {
        value: 80,
        configurable: true,
      });
      Object.defineProperty(cardEl, "clientHeight", {
        value: 36,
        configurable: true,
      });
      const headerEl = document.createElement("div");
      headerEl.className = "lane-col-header header-widget-only";
      cardEl.appendChild(headerEl);

      fitLaneColumnHeaderText(
        cardEl,
        { isHeaderWidget: true } as any,
        { scaleMode: "auto" } as any,
        "OVERALL_POSITION",
      );
      expect(headerEl.style.whiteSpace).toBe("nowrap");
      const parsedSize = parseInt(headerEl.style.fontSize, 10);
      expect(parsedSize).toBeLessThanOrEqual(14);
      expect(parsedSize).toBeGreaterThanOrEqual(7);
    });

    it("should gracefully do nothing if header element missing", () => {
      const cardEl = document.createElement("div");
      expect(() =>
        fitLaneColumnHeaderText(cardEl, {} as any, null, "TEST"),
      ).not.toThrow();
    });
  });

  describe("resolveEffectiveHeaderFontSize", () => {
    it("should calculate auto size based on card height", () => {
      const cardEl = document.createElement("div");
      Object.defineProperty(cardEl, "clientHeight", {
        value: 100,
        configurable: true,
      });
      const size = resolveEffectiveHeaderFontSize(
        {} as any,
        { scaleMode: "auto" } as any,
        cardEl,
      );
      expect(size).toBe(18);
    });

    it("should calculate auto size based on 55% of header height when isHeaderWidget is true", () => {
      const cardEl = document.createElement("div");
      cardEl.className = "header-widget-card";
      Object.defineProperty(cardEl, "clientHeight", {
        value: 36,
        configurable: true,
      });
      const size = resolveEffectiveHeaderFontSize(
        { isHeaderWidget: true } as any,
        { scaleMode: "auto" } as any,
        cardEl,
      );
      expect(size).toBe(20); // 36 * 0.55 = 19.8 -> 20
    });

    it("should return custom size if defined", () => {
      const size = resolveEffectiveHeaderFontSize(
        { headerFontSize: 20 } as any,
        null,
      );
      expect(size).toBe(20);
    });

    it("should fallback to 14 by default", () => {
      const size = resolveEffectiveHeaderFontSize({} as any, null);
      expect(size).toBe(14);
    });
  });

  describe("resolveEffectiveInsetFontSize", () => {
    it("should calculate auto size based on card height", () => {
      const cardEl = document.createElement("div");
      Object.defineProperty(cardEl, "clientHeight", {
        value: 100,
        configurable: true,
      });
      const size = resolveEffectiveInsetFontSize(
        {} as any,
        { scaleMode: "auto" } as any,
        cardEl,
      );
      expect(size).toBe(24);
    });

    it("should return custom size if defined", () => {
      const size = resolveEffectiveInsetFontSize(
        { insetFontSize: 22 } as any,
        null,
      );
      expect(size).toBe(22);
    });

    it("should fallback to 18 by default", () => {
      const size = resolveEffectiveInsetFontSize({} as any, null);
      expect(size).toBe(18);
    });
  });

  describe("setLaneColumnInset", () => {
    it("should update columnKey for center-center", () => {
      const node: any = { customSettings: {} };
      setLaneColumnInset(node, "center-center", "newKey");
      expect(node.customSettings.columnKey).toBe("newKey");
    });

    it("should set inset for specific anchor", () => {
      const node: any = {};
      setLaneColumnInset(node, "top-left", "customProp");
      expect(node.customSettings.insets["top-left"]).toBe("customProp");
    });
  });

  describe("deleteLaneColumnAnchor", () => {
    it("should delete inset and insetsConfig for anchor", () => {
      const node: any = {
        id: "w1",
        customSettings: {
          insets: { "top-left": "val" },
          insetsConfig: { "top-left": { fontSize: 12 } },
        },
      };
      const parent = { selectAnchor: jasmine.createSpy("selectAnchor") };
      const emitter = { emit: jasmine.createSpy("emit") };

      deleteLaneColumnAnchor(node, "top-left", parent, "top-left", emitter);
      expect(node.customSettings.insets["top-left"]).toBeUndefined();
      expect(node.customSettings.insetsConfig["top-left"]).toBeUndefined();
      expect(parent.selectAnchor).toHaveBeenCalledWith("w1", null);
      expect(emitter.emit).toHaveBeenCalledWith({
        widgetId: "w1",
        anchor: null,
      });
    });
  });

  describe("notifyLaneColumnParentChange", () => {
    it("should trigger parent emitters and change detection", () => {
      const parent = {
        gridSession: () => true,
        onMasterWidgetModified: jasmine.createSpy(),
        layout: {},
        layoutChanged: { emit: jasmine.createSpy() },
        markLayoutDirty: jasmine.createSpy(),
        columnsChanged: { emit: jasmine.createSpy() },
        onWidgetSettingsChanged: jasmine.createSpy(),
        cdr: { markForCheck: jasmine.createSpy() },
      };
      const node: any = { id: "w1" };

      notifyLaneColumnParentChange(parent, node);
      expect(parent.onMasterWidgetModified).toHaveBeenCalledWith(node);
      expect(parent.layoutChanged.emit).toHaveBeenCalledWith(parent.layout);
      expect(parent.markLayoutDirty).toHaveBeenCalled();
      expect(parent.columnsChanged.emit).toHaveBeenCalled();
      expect(parent.onWidgetSettingsChanged).toHaveBeenCalledWith(node);
      expect(parent.cdr.markForCheck).toHaveBeenCalled();
    });

    it("should not call onMasterWidgetModified when widget is null", () => {
      const parent = {
        gridSession: () => ({ gridId: "grid-1" }),
        onMasterWidgetModified: jasmine.createSpy(),
      };
      notifyLaneColumnParentChange(parent, null);
      expect(parent.onMasterWidgetModified).not.toHaveBeenCalled();
    });

    it("should not call onMasterWidgetModified when widget gridId does not match session gridId", () => {
      const parent = {
        gridSession: () => ({ gridId: "grid-1" }),
        onMasterWidgetModified: jasmine.createSpy(),
      };
      const node: any = {
        id: "w1",
        customSettings: { gridId: "other-grid" },
      };
      notifyLaneColumnParentChange(parent, node);
      expect(parent.onMasterWidgetModified).not.toHaveBeenCalled();
    });

    it("should resolve master widget and transfer insets when modifying a mirrored child widget", () => {
      const masterNode: any = {
        id: "w-master",
        customSettings: { gridId: "grid-1", gridLane: 0 },
      };
      const childNode: any = {
        id: "w-master_grid_lane_1",
        customSettings: {
          gridId: "grid-1",
          gridMasterId: "w-master",
          gridLane: 1,
          insets: { "bottom-right": "qrCode" },
          insetsConfig: { "bottom-right": { timeDecimalPlaces: 2 } },
          columnKey: "driver.name",
        },
      };
      const parent = {
        gridSession: () => ({
          gridId: "grid-1",
          sourceLaneIndex: 0,
          mirrorRows: true,
        }),
        onMasterWidgetModified: jasmine.createSpy(),
        layout: { widgets: [masterNode, childNode] },
      };

      notifyLaneColumnParentChange(parent, childNode);
      expect(parent.onMasterWidgetModified).toHaveBeenCalledWith(masterNode);
      expect(masterNode.customSettings["insets"]).toEqual({
        "bottom-right": "qrCode",
      });
      expect(masterNode.customSettings["insetsConfig"]).toEqual({
        "bottom-right": { timeDecimalPlaces: 2 },
      });
      expect(masterNode.customSettings["columnKey"]).toBe("driver.name");
    });

    it("should copy gapMode and gapTarget from childNode to masterNode", () => {
      const masterNode: any = {
        id: "w-master-gap",
        customSettings: {
          gridId: "grid-1",
          gridLane: 0,
          columnKey: "gap",
          gapMode: "always_time",
          gapTarget: "leader",
        },
      };
      const childNode: any = {
        id: "w-master-gap_grid_lane_1",
        customSettings: {
          gridId: "grid-1",
          gridMasterId: "w-master-gap",
          gridLane: 1,
          columnKey: "gap",
          gapMode: "always_laps",
          gapTarget: "position",
        },
      };
      const parent = {
        gridSession: () => ({
          gridId: "grid-1",
          sourceLaneIndex: 0,
          mirrorRows: true,
        }),
        onMasterWidgetModified: jasmine.createSpy(),
        layout: { widgets: [masterNode, childNode] },
      };

      notifyLaneColumnParentChange(parent, childNode);
      expect(parent.onMasterWidgetModified).toHaveBeenCalledWith(masterNode);
      expect(masterNode.customSettings["gapMode"]).toBe("always_laps");
      expect(masterNode.customSettings["gapTarget"]).toBe("position");
    });
  });

  describe("resolveLaneColumnBackgroundColor and resolveLaneColumnForegroundColor", () => {
    it("should respect useLaneColors: false", () => {
      const settings = {
        useLaneColors: false,
        backgroundColor: "#customBg",
        textColor: "#customFg",
      };
      expect(
        resolveLaneColumnBackgroundColor(
          settings as any,
          mockHd,
          {},
          "lane",
          0,
        ),
      ).toBe("#customBg");
      expect(
        resolveLaneColumnForegroundColor(
          settings as any,
          mockHd,
          {},
          "lane",
          0,
        ),
      ).toBe("#customFg");
    });

    it("should retrieve track lane color when parent provides track", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      expect(
        resolveLaneColumnBackgroundColor({} as any, mockHd, parent, "lane", 0),
      ).toBe("#lane0Bg");
      expect(
        resolveLaneColumnForegroundColor({} as any, mockHd, parent, "lane", 0),
      ).toBe("#lane0Fg");
    });

    it("should resolve hostLane foreground and background colors from parent active lane", () => {
      const parent = {
        activeLaneForegroundColor: "#000000",
        activeLaneBackgroundColor: "#ffffff",
        isDriverStation: false,
      };
      expect(
        resolveLaneColumnForegroundColor(
          {} as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("#000000");
      expect(
        resolveLaneColumnBackgroundColor(
          {} as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("#ffffff");
    });

    it("should return activeLaneBackgroundColor for hostLane in driver station mode when useLaneColors is true", () => {
      const parent = {
        activeLaneForegroundColor: "#000000",
        activeLaneBackgroundColor: "#ffffff",
        isDriverStation: true,
        isUIEditorMode: () => false,
      };
      expect(
        resolveLaneColumnBackgroundColor(
          {} as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("#ffffff");
      expect(
        resolveLaneColumnForegroundColor(
          {} as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("#000000");
    });

    it("should preserve custom backgroundColor for hostLane when useLaneColors is false", () => {
      const parent = {
        activeLaneForegroundColor: "#000000",
        activeLaneBackgroundColor: "#ffffff",
        isDriverStation: true,
        isUIEditorMode: () => false,
      };
      const settings = {
        useLaneColors: false,
        backgroundColor: "rgba(255,255,255,0.1)",
      };
      expect(
        resolveLaneColumnBackgroundColor(
          settings as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("rgba(255,255,255,0.1)");
    });

    it("should return default text color when useLaneColors is false and textColor is unset", () => {
      const parent = {
        activeLaneForegroundColor: "#000000",
        activeLaneBackgroundColor: "#ffffff",
        isDriverStation: true,
        isUIEditorMode: () => false,
      };
      const settings = {
        useLaneColors: false,
        backgroundColor: "rgba(255,255,255,0.1)",
      };
      expect(
        resolveLaneColumnForegroundColor(
          settings as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("#ffffff");
      expect(
        resolveLaneColumnBackgroundColor(
          settings as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("rgba(255,255,255,0.1)");
    });

    it("should respect explicit textColor in driver station mode when useLaneColors is false", () => {
      const parent = {
        activeLaneForegroundColor: "#000000",
        activeLaneBackgroundColor: "#ffffff",
        isDriverStation: true,
        isUIEditorMode: () => false,
      };
      const settings = {
        useLaneColors: false,
        textColor: "#customColor",
      };
      expect(
        resolveLaneColumnForegroundColor(
          settings as any,
          undefined,
          parent,
          "hostLane",
          0,
        ),
      ).toBe("#customColor");
    });

    it("should not apply lane 0 color to empty row or undefined driver in position mode", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      const settings = {
        useLaneColors: true,
        backgroundColor: "#defaultBg",
        textColor: "#defaultFg",
      };

      expect(
        resolveLaneColumnBackgroundColor(
          settings as any,
          undefined,
          parent,
          "position",
          5,
        ),
      ).toBe("#defaultBg");
      expect(
        resolveLaneColumnForegroundColor(
          settings as any,
          undefined,
          parent,
          "position",
          5,
        ),
      ).toBe("#defaultFg");

      // Without explicit settings fallback, defaults to transparent and white
      expect(
        resolveLaneColumnBackgroundColor(
          {} as any,
          undefined,
          parent,
          "position",
          5,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          {} as any,
          undefined,
          parent,
          "position",
          5,
        ),
      ).toBe("#ffffff");
    });

    it("should not apply lane 0 color to empty driver in position mode", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      const emptyHd: any = { isEmpty: true, laneIndex: 0 };

      expect(
        resolveLaneColumnBackgroundColor(
          {} as any,
          emptyHd,
          parent,
          "position",
          4,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          {} as any,
          emptyHd,
          parent,
          "position",
          4,
        ),
      ).toBe("#ffffff");
    });

    it("should not apply lane 0 color to non-heat driver with laneIndex -1 in position mode", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      const nonHeatHd = new DriverHeatData(
        "d2",
        { objectId: "d2", name: "Driver 2" } as any,
        -1,
      );

      expect(
        resolveLaneColumnBackgroundColor(
          {} as any,
          nonHeatHd,
          parent,
          "overallPosition",
          3,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          {} as any,
          nonHeatHd,
          parent,
          "overallPosition",
          3,
        ),
      ).toBe("#ffffff");
    });

    it("should still retrieve lane color in lane mode when driver is undefined", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      expect(
        resolveLaneColumnBackgroundColor(
          {} as any,
          undefined,
          parent,
          "lane",
          0,
        ),
      ).toBe("#lane0Bg");
      expect(
        resolveLaneColumnForegroundColor(
          {} as any,
          undefined,
          parent,
          "lane",
          0,
        ),
      ).toBe("#lane0Fg");
    });

    it("should consider all positions not in a lane and style like non-lane rows when race is over with overall data source", () => {
      const parent = {
        raceState: RaceState.RACE_OVER,
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      const activeHd = new DriverHeatData(
        "d1",
        { objectId: "d1", name: "Driver 1" } as any,
        0,
      );
      const settings = {
        useLaneColors: true,
        gridType: "overall",
        backgroundColor: "#defaultBg",
        textColor: "#defaultFg",
      };

      // Even though hd has laneIndex: 0, it should be considered not in a lane and use fallback colors
      expect(
        resolveLaneColumnBackgroundColor(
          settings as any,
          activeHd,
          parent,
          "position",
          0,
        ),
      ).toBe("#defaultBg");
      expect(
        resolveLaneColumnForegroundColor(
          settings as any,
          activeHd,
          parent,
          "position",
          0,
        ),
      ).toBe("#defaultFg");

      // Without explicit settings colors, defaults to transparent and #ffffff
      expect(
        resolveLaneColumnBackgroundColor(
          { useLaneColors: true, gridType: "overall" } as any,
          activeHd,
          parent,
          "overallPosition",
          0,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          { useLaneColors: true, gridType: "overall" } as any,
          activeHd,
          parent,
          "overallPosition",
          0,
        ),
      ).toBe("#ffffff");
    });

    it("should keep lane color when race is NOT over with overall data source", () => {
      const parent = {
        raceState: RaceState.RACING,
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      const activeHd = new DriverHeatData(
        "d1",
        {
          objectId: "d1",
          name: "Driver 1",
          driver: { entity_id: "d1", name: "Driver 1" },
        } as any,
        0,
        { entity_id: "d1", name: "Driver 1" } as any,
      );
      const settings = {
        useLaneColors: true,
        gridType: "overall",
        backgroundColor: "#defaultBg",
        textColor: "#defaultFg",
      };

      expect(
        resolveLaneColumnBackgroundColor(
          settings as any,
          activeHd,
          parent,
          "position",
          0,
        ),
      ).toBe("#lane0Bg");
      expect(
        resolveLaneColumnForegroundColor(
          settings as any,
          activeHd,
          parent,
          "position",
          0,
        ),
      ).toBe("#lane0Fg");
    });

    it("should keep lane color when race is over with heat data source", () => {
      const parent = {
        raceState: RaceState.RACE_OVER,
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
          ],
        },
      };
      const activeHd = new DriverHeatData(
        "d1",
        {
          objectId: "d1",
          name: "Driver 1",
          driver: { entity_id: "d1", name: "Driver 1" },
        } as any,
        0,
        { entity_id: "d1", name: "Driver 1" } as any,
      );
      const heatSettings = {
        useLaneColors: true,
        gridType: "heat",
        gridId: "grid-heat-1",
        bindingMode: "overallPosition",
        backgroundColor: "#defaultBg",
        textColor: "#defaultFg",
      };

      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          activeHd,
          parent,
          "overallPosition",
          0,
        ),
      ).toBe("#lane0Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          activeHd,
          parent,
          "overallPosition",
          0,
        ),
      ).toBe("#lane0Fg");
    });

    it("should apply lane colors to empty driver on heat grid in position mode", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
            { background_color: "#lane2Bg", foreground_color: "#lane2Fg" },
            { background_color: "#lane3Bg", foreground_color: "#lane3Fg" },
          ],
        },
      };
      const emptyHd: any = { isEmpty: true, laneIndex: 3 };
      const heatSettings = {
        useLaneColors: true,
        gridType: "heat",
      };

      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          emptyHd,
          parent,
          "position",
          3,
        ),
      ).toBe("#lane3Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          emptyHd,
          parent,
          "position",
          3,
        ),
      ).toBe("#lane3Fg");
    });

    it("should apply lane colors via parent.getLaneColor for empty driver on heat grid", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
            { background_color: "#lane2Bg", foreground_color: "#lane2Fg" },
            { background_color: "#lane3Bg", foreground_color: "#lane3Fg" },
          ],
        },
        getLaneColor: (hd: any, prop: string) => {
          if (hd.laneIndex === 2) {
            return prop === "background_color"
              ? "#customLane2Bg"
              : "#customLane2Fg";
          }
          return "";
        },
      };
      const emptyHd: any = { isEmpty: true, laneIndex: 2 };
      const heatSettings = {
        useLaneColors: true,
        gridType: "heat",
      };

      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          emptyHd,
          parent,
          "position",
          2,
        ),
      ).toBe("#customLane2Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          emptyHd,
          parent,
          "position",
          2,
        ),
      ).toBe("#customLane2Fg");
    });

    it("should resolve unoccupied lane color when driver is undefined in position mode within track lanes", () => {
      const createActiveDriver = (id: string, lane: number) =>
        new DriverHeatData(
          id,
          {
            objectId: id,
            name: id,
            driver: { entity_id: id, name: id },
          } as any,
          lane,
          { entity_id: id, name: id } as any,
        );
      const active0 = createActiveDriver("d0", 0);
      const active1 = createActiveDriver("d1", 1);
      const active2 = createActiveDriver("d2", 2);
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
            { background_color: "#lane2Bg", foreground_color: "#lane2Fg" },
            { background_color: "#lane3Bg", foreground_color: "#lane3Fg" },
          ],
        },
        heatDrivers: [active0, active1, active2],
      };
      const heatSettings = {
        useLaneColors: true,
        gridType: "heat",
      };

      // TargetIndex 3 represents the 4th position row (the unoccupied lane 3)
      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          3,
        ),
      ).toBe("#lane3Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          3,
        ),
      ).toBe("#lane3Fg");
    });

    it("should resolve unoccupied lane colors in order when multiple lanes are empty in position mode", () => {
      const createActiveDriver = (id: string, lane: number) =>
        new DriverHeatData(
          id,
          {
            objectId: id,
            name: id,
            driver: { entity_id: id, name: id },
          } as any,
          lane,
          { entity_id: id, name: id } as any,
        );
      const active1 = createActiveDriver("d1", 1);
      const active3 = createActiveDriver("d3", 3);
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
            { background_color: "#lane2Bg", foreground_color: "#lane2Fg" },
            { background_color: "#lane3Bg", foreground_color: "#lane3Fg" },
          ],
        },
        heatDrivers: [active1, active3],
      };
      const heatSettings = {
        useLaneColors: true,
        gridType: "heat",
      };

      // 2 active drivers occupy lanes 1 & 3; unoccupied lanes are 0 & 2
      // targetIndex 2 is the 1st unoccupied lane (Lane 0)
      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          2,
        ),
      ).toBe("#lane0Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          2,
        ),
      ).toBe("#lane0Fg");

      // targetIndex 3 is the 2nd unoccupied lane (Lane 2)
      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          3,
        ),
      ).toBe("#lane2Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          3,
        ),
      ).toBe("#lane2Fg");
    });

    it("should not apply lane color to empty row beyond physical track lanes in position mode", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
          ],
        },
      };
      const emptyHd: any = { isEmpty: true, laneIndex: 0 };
      const heatSettings = {
        useLaneColors: true,
        gridType: "heat",
      };

      // targetIndex 2 and 3 are beyond the 2 physical lanes
      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          emptyHd,
          parent,
          "position",
          2,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          emptyHd,
          parent,
          "position",
          2,
        ),
      ).toBe("#ffffff");

      expect(
        resolveLaneColumnBackgroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          3,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          heatSettings as any,
          undefined,
          parent,
          "position",
          3,
        ),
      ).toBe("#ffffff");
    });

    it("should not apply lane color to empty driver on overall grid in position mode", () => {
      const parent = {
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
          ],
        },
      };
      const emptyHd: any = { isEmpty: true, laneIndex: 0 };
      const overallSettings = {
        useLaneColors: true,
        gridType: "overall",
      };

      expect(
        resolveLaneColumnBackgroundColor(
          overallSettings as any,
          emptyHd,
          parent,
          "position",
          0,
        ),
      ).toBe("transparent");
      expect(
        resolveLaneColumnForegroundColor(
          overallSettings as any,
          emptyHd,
          parent,
          "position",
          0,
        ),
      ).toBe("#ffffff");
    });

    it("should preserve lane color for drivers and empty lanes on heat grid with overall column widget even when race is over", () => {
      const parent = {
        isRaceOver: () => true,
        track: {
          lanes: [
            { background_color: "#lane0Bg", foreground_color: "#lane0Fg" },
            { background_color: "#lane1Bg", foreground_color: "#lane1Fg" },
          ],
        },
        drivers: [
          new DriverHeatData("d0", { objectId: "d0", name: "D0" } as any, 0),
        ],
        getLaneColor: (hd: any, prop: string) =>
          hd?.laneIndex === 0
            ? prop === "background_color"
              ? "#lane0Bg"
              : "#lane0Fg"
            : null,
      };
      const activeHd = new DriverHeatData(
        "d0",
        { objectId: "d0", name: "D0" } as any,
        0,
      );
      const emptyHd: any = { isEmpty: true, laneIndex: -1 };
      const heatWidgetSettings = {
        useLaneColors: true,
        gridType: "heat",
        columnKey: "overallLapCount",
      };

      // Active driver when race is over preserves lane color
      expect(
        resolveLaneColumnBackgroundColor(
          heatWidgetSettings as any,
          activeHd,
          parent,
          "lane",
          0,
        ),
      ).toBe("#lane0Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatWidgetSettings as any,
          activeHd,
          parent,
          "lane",
          0,
        ),
      ).toBe("#lane0Fg");

      // Empty lane preserves lane color via resolveHeatEmptyLaneIndex
      expect(
        resolveLaneColumnBackgroundColor(
          heatWidgetSettings as any,
          emptyHd,
          parent,
          "position",
          1,
        ),
      ).toBe("#lane1Bg");
      expect(
        resolveLaneColumnForegroundColor(
          heatWidgetSettings as any,
          emptyHd,
          parent,
          "position",
          1,
        ),
      ).toBe("#lane1Fg");
    });
  });

  describe("resolveHeatEmptyLaneIndex", () => {
    it("should return -1 when track or lanes are missing or targetIndex is invalid", () => {
      expect(resolveHeatEmptyLaneIndex(undefined, 0)).toBe(-1);
      expect(resolveHeatEmptyLaneIndex({}, 0)).toBe(-1);
      expect(resolveHeatEmptyLaneIndex({}, -1, { lanes: [{}] })).toBe(-1);
      expect(
        resolveHeatEmptyLaneIndex({}, 4, { lanes: [{}, {}, {}, {}] }),
      ).toBe(-1);
    });

    it("should return empty lanes in order when some lanes are unoccupied", () => {
      const track = { lanes: [{}, {}, {}, {}] };
      const active0 = new DriverHeatData(
        "d0",
        {
          objectId: "d0",
          name: "D0",
          driver: { entity_id: "d0", name: "D0" },
        } as any,
        0,
        { entity_id: "d0", name: "D0" } as any,
      );
      const active2 = new DriverHeatData(
        "d2",
        {
          objectId: "d2",
          name: "D2",
          driver: { entity_id: "d2", name: "D2" },
        } as any,
        2,
        { entity_id: "d2", name: "D2" } as any,
      );
      const parent = { heatDrivers: [active0, active2] };

      // Active count is 2 (lanes 0 and 2). Unoccupied lanes are 1 and 3.
      expect(resolveHeatEmptyLaneIndex(parent, 2, track)).toBe(1);
      expect(resolveHeatEmptyLaneIndex(parent, 3, track)).toBe(3);
    });

    it("should handle all lanes unoccupied when heatDrivers is empty", () => {
      const track = { lanes: [{}, {}, {}] };
      const parent = { heatDrivers: [] };

      expect(resolveHeatEmptyLaneIndex(parent, 0, track)).toBe(0);
      expect(resolveHeatEmptyLaneIndex(parent, 1, track)).toBe(1);
      expect(resolveHeatEmptyLaneIndex(parent, 2, track)).toBe(2);
      expect(resolveHeatEmptyLaneIndex(parent, 3, track)).toBe(-1);
    });
  });

  describe("handleLaneColumnCardClick", () => {
    it("should dispatch null anchor selection when isUIEditorMode is true and widgetId is provided", () => {
      const parent = { selectAnchor: jasmine.createSpy("selectAnchor") };
      const emitter = { emit: jasmine.createSpy("emit") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "lapCount",
        true,
        true,
        false,
        null,
        "widget-1",
        emitter,
      );
      expect(parent.selectAnchor).toHaveBeenCalledWith("widget-1", null);
      expect(emitter.emit).toHaveBeenCalledWith({
        widgetId: "widget-1",
        anchor: null,
      });
    });

    it("should dispatch inset anchor when clicking on an inset cell that has a widget in UI editor mode", () => {
      const parent = { selectAnchor: jasmine.createSpy("selectAnchor") };
      const emitter = { emit: jasmine.createSpy("emit") };
      const insetEl = document.createElement("div");
      insetEl.className = "inset-cell tl";
      insetEl.setAttribute("data-anchor", "top-left");
      const event: any = {
        target: insetEl,
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "lapCount",
        true,
        false,
        false,
        null,
        "widget-1",
        emitter,
        { "top-left": "lapCount" },
      );
      expect(parent.selectAnchor).toHaveBeenCalledWith("widget-1", "top-left");
      expect(emitter.emit).toHaveBeenCalledWith({
        widgetId: "widget-1",
        anchor: "top-left",
      });
    });

    it("should dispatch null anchor when clicking on an inset cell that has no widget in UI editor mode", () => {
      const parent = { selectAnchor: jasmine.createSpy("selectAnchor") };
      const emitter = { emit: jasmine.createSpy("emit") };
      const insetEl = document.createElement("div");
      insetEl.className = "drop-zone tl";
      const event: any = {
        target: insetEl,
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "lapCount",
        true,
        false,
        false,
        null,
        "widget-1",
        emitter,
        {},
      );
      expect(parent.selectAnchor).toHaveBeenCalledWith("widget-1", null);
      expect(emitter.emit).toHaveBeenCalledWith({
        widgetId: "widget-1",
        anchor: null,
      });
    });

    it("should do nothing if isUIEditorMode is true or parent/hd is missing", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "lapCount",
        true,
        true,
        false,
      );
      expect(parent.onCellClick).not.toHaveBeenCalled();

      handleLaneColumnCardClick(
        event,
        null,
        mockHd,
        "lapCount",
        false,
        true,
        false,
      );
      expect(parent.onCellClick).not.toHaveBeenCalled();

      handleLaneColumnCardClick(
        event,
        parent,
        undefined,
        "lapCount",
        false,
        true,
        false,
      );
      expect(parent.onCellClick).not.toHaveBeenCalled();
    });

    it("should call parent.onCellClick when isLapCountClickable is true", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "lapCount",
        false,
        true,
        false,
      );
      expect(parent.onCellClick).toHaveBeenCalledWith(
        mockHd,
        { propertyName: "lapCount" } as any,
        event,
      );
    });

    it("should pass true as 4th argument on inset click when isOverallDataSourceWidget is true", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-left",
        { "top-left": "totalTime" },
        parent,
        mockHd,
        false,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
      );
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(parent.onCellClick).toHaveBeenCalledWith(
        mockHd,
        { propertyName: "totalTime" } as any,
        event,
        true,
      );
    });

    it("should pass true as 4th argument to parent.onCellClick when isOverallDataSourceWidget is true", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "overallTotalTime",
        false,
        true,
        false,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
      );
      expect(parent.onCellClick).toHaveBeenCalledWith(
        mockHd,
        { propertyName: "overallTotalTime" } as any,
        event,
        true,
      );
    });

    it("should open teammate select if isTeamDriverSwapActive is true", () => {
      const select = { toggleOpen: jasmine.createSpy("toggleOpen") };
      const event: any = {
        target: document.createElement("div"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        {},
        mockHd,
        "driver.name",
        false,
        false,
        true,
        select,
      );
      expect(select.toggleOpen).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
    });

    it("should not open teammate select if click was inside custom-select", () => {
      const select = { toggleOpen: jasmine.createSpy("toggleOpen") };
      const selectEl = document.createElement("app-custom-select");
      const target = document.createElement("span");
      selectEl.appendChild(target);
      const event: any = {
        target,
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        {},
        mockHd,
        "driver.name",
        false,
        false,
        true,
        select,
      );
      expect(select.toggleOpen).not.toHaveBeenCalled();
    });

    it("should navigate to driver-results for team drivers instead of opening teammate select when rowClickAction is driver-results", () => {
      const select = { toggleOpen: jasmine.createSpy("toggleOpen") };
      const parent = {
        openDriverResults: jasmine.createSpy("openDriverResults"),
      };
      const teamHd: any = {
        participant: {
          objectId: "rp-team-1",
          team: { entity_id: "team-99", name: "Team Alpha" },
          driver: { entity_id: "d-1", name: "Alice" },
        },
        driver: { entity_id: "d-1", name: "Alice" },
      };
      const event: any = {
        target: document.createElement("div"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };

      expect(
        isLaneColumnTeamDriverSwapActive(
          { isTeam: () => true, isDriverSwapDisabled: () => false },
          teamHd,
          "driver.nickname",
          false,
          undefined,
          "driver-results",
        ),
      ).toBeFalse();

      handleLaneColumnCardClick(
        event,
        parent,
        teamHd,
        "driver.nickname",
        false,
        false,
        true,
        select,
        undefined,
        undefined,
        undefined,
        "driver-results",
      );

      expect(select.toggleOpen).not.toHaveBeenCalled();
      expect(parent.openDriverResults).toHaveBeenCalledWith("team-99");
      expect(event.stopPropagation).toHaveBeenCalled();
    });
  });

  describe("handleLaneColumnInsetClick", () => {
    it("should dispatch anchor selection if isUIEditorMode is true and inset has a widget", () => {
      const parent = { selectAnchor: jasmine.createSpy("selectAnchor") };
      const emitter = { emit: jasmine.createSpy("emit") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-left",
        { "top-left": "lapCount" },
        parent,
        mockHd,
        true,
        false,
        null,
        "widget-1",
        emitter,
      );
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(parent.selectAnchor).toHaveBeenCalledWith("widget-1", "top-left");
      expect(emitter.emit).toHaveBeenCalledWith({
        widgetId: "widget-1",
        anchor: "top-left",
      });
    });

    it("should dispatch null anchor selection if isUIEditorMode is true and inset has no widget", () => {
      const parent = { selectAnchor: jasmine.createSpy("selectAnchor") };
      const emitter = { emit: jasmine.createSpy("emit") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-left",
        {},
        parent,
        mockHd,
        true,
        false,
        null,
        "widget-1",
        emitter,
      );
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(parent.selectAnchor).toHaveBeenCalledWith("widget-1", null);
      expect(emitter.emit).toHaveBeenCalledWith({
        widgetId: "widget-1",
        anchor: null,
      });
    });

    it("should not call parent.onCellClick if isUIEditorMode is true", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-left",
        { "top-left": "lapCount" },
        parent,
        mockHd,
        true,
      );
      expect(parent.onCellClick).not.toHaveBeenCalled();
    });

    it("should invoke parent.onCellClick for lapCount inset", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-left",
        { "top-left": "lapCount" },
        parent,
        mockHd,
        false,
      );
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(parent.onCellClick).toHaveBeenCalledWith(
        mockHd,
        { propertyName: "lapCount" } as any,
        event,
      );
    });

    it("should pass true as 4th argument on inset click when isOverallDataSourceWidget is true", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-left",
        { "top-left": "totalTime" },
        parent,
        mockHd,
        false,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
      );
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(parent.onCellClick).toHaveBeenCalledWith(
        mockHd,
        { propertyName: "totalTime" } as any,
        event,
        true,
      );
    });

    it("should pass true as 4th argument to parent.onCellClick when isOverallDataSourceWidget is true", () => {
      const parent = { onCellClick: jasmine.createSpy("onCellClick") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnCardClick(
        event,
        parent,
        mockHd,
        "overallTotalTime",
        false,
        true,
        false,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
      );
      expect(parent.onCellClick).toHaveBeenCalledWith(
        mockHd,
        { propertyName: "overallTotalTime" } as any,
        event,
        true,
      );
    });

    it("should toggle teammate select for team name inset when team swap active", () => {
      const select = { toggleOpen: jasmine.createSpy("toggleOpen") };
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
        target: document.createElement("div"),
      };
      handleLaneColumnInsetClick(
        event,
        "top-right",
        { "top-right": "participant.team.name" },
        {},
        mockHd,
        false,
        true,
        select,
      );
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(select.toggleOpen).toHaveBeenCalled();
    });

    it("should not toggle teammate select if click on team inset was inside app-custom-select", () => {
      const select = { toggleOpen: jasmine.createSpy("toggleOpen") };
      const selectEl = document.createElement("app-custom-select");
      const innerChild = document.createElement("span");
      selectEl.appendChild(innerChild);
      const event: any = {
        stopPropagation: jasmine.createSpy("stopPropagation"),
        target: innerChild,
      };
      handleLaneColumnInsetClick(
        event,
        "bottom-right",
        { "bottom-right": "team.name" },
        {},
        mockHd,
        false,
        true,
        select,
      );
      expect(select.toggleOpen).not.toHaveBeenCalled();
    });

    it("should not open teammate select on team inset click when rowClickAction is driver-results", () => {
      const select = { toggleOpen: jasmine.createSpy("toggleOpen") };
      const event: any = {
        target: document.createElement("div"),
        stopPropagation: jasmine.createSpy("stopPropagation"),
      };
      handleLaneColumnInsetClick(
        event,
        "bottom-right",
        { "bottom-right": "team.name" },
        {},
        mockHd,
        false,
        true,
        select,
        undefined,
        undefined,
        "driver-results",
      );
      expect(select.toggleOpen).not.toHaveBeenCalled();
    });
  });

  describe("resolveLaneColumnFormattedValue", () => {
    it("should return -- when hd is undefined", () => {
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "lapCount",
          {},
          {} as any,
          "lane",
        ),
      ).toBe("--");
    });

    it("should handle emptyRowsMode for undefined driver", () => {
      // blank mode returns empty string
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "lapCount",
          {},
          { emptyRowsMode: "blank" } as any,
          "lane",
        ),
      ).toBe("");

      // empty mode returns '--' for lapCount
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "lapCount",
          {},
          { emptyRowsMode: "empty" } as any,
          "lane",
        ),
      ).toBe("--");

      // empty mode returns 'RD_EMPTY_LANE' for driver.name on heat/lane grid
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "driver.name",
          {},
          { emptyRowsMode: "empty" } as any,
          "lane",
        ),
      ).toBe("RD_EMPTY_LANE");

      // empty mode returns '--' for driver.name on overall grid
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "driver.name",
          {},
          { gridType: "overall", emptyRowsMode: "empty" } as any,
          "overallPosition",
        ),
      ).toBe("--");

      // isNameOrNicknameProperty helper
      expect(isNameOrNicknameProperty("driver.name")).toBeTrue();
      expect(isNameOrNicknameProperty("driver.nickname")).toBeTrue();
      expect(isNameOrNicknameProperty("name")).toBeTrue();
      expect(isNameOrNicknameProperty("nickname")).toBeTrue();
      expect(isNameOrNicknameProperty("lapCount")).toBeFalse();

      // isTeamProperty helper
      expect(isTeamProperty("participant.team.name")).toBeTrue();
      expect(isTeamProperty("participant.team.name_0")).toBeTrue();
      expect(isTeamProperty("team.name")).toBeTrue();
      expect(isTeamProperty("team")).toBeTrue();
      expect(isTeamProperty("driver.name")).toBeFalse();
      expect(isTeamProperty("driver.nickname")).toBeFalse();
      expect(isTeamProperty("lapCount")).toBeFalse();
      expect(isTeamProperty("")).toBeFalse();
      expect(isTeamProperty(undefined)).toBeFalse();
    });

    it("should delegate to parent.formatValue if provided", () => {
      const parent = {
        formatValue: jasmine
          .createSpy("formatValue")
          .and.returnValue("Formatted 42"),
      };
      const result = resolveLaneColumnFormattedValue(
        mockHd,
        "lapCount",
        parent,
        {} as any,
        "lane",
      );
      expect(result).toBe("Formatted 42");
    });

    it("should pass gapMode always_laps to getPropertyValue and formatValue for main column", () => {
      let passedValue: any;
      const parent = {
        formatValue: jasmine.createSpy().and.callFake((_k, val) => {
          passedValue = val;
          return "mock-main-gap";
        }),
      };
      const hdWithGaps: any = {
        ...mockHd,
        gapLeader: 2.461,
        gapLeaderLaps: 0.5,
      };
      const result = resolveLaneColumnFormattedValue(
        hdWithGaps,
        "gap",
        parent,
        {
          gapTarget: "leader",
          gapMode: "always_laps",
        } as any,
        "lane",
      );
      expect(result).toBe("mock-main-gap");
      expect(passedValue).toBe(0.5);
    });

    it("should resolve team name on overall/seed standings for team drivers", () => {
      const teamHd: any = {
        driver: { entity_id: "d1", name: "Driver 1" },
        participant: { team: { name: "Team Fast" } },
      };
      const parent = {
        gridSession: () => ({ dataSource: "overallStandings" }),
      };
      const result = resolveLaneColumnFormattedValue(
        teamHd,
        "driver.name",
        parent,
        {} as any,
        "overallPosition",
      );
      expect(result).toBe("Team Fast");
    });
  });

  describe("applyLaneColumnLastLapsFit", () => {
    it("should handle null cardEl gracefully", () => {
      const onFit = jasmine.createSpy("onFit");
      expect(() =>
        applyLaneColumnLastLapsFit(null, {} as any, null, 5, true, onFit),
      ).not.toThrow();
      expect(onFit).not.toHaveBeenCalled();
    });

    it("should apply custom scaling font size and lap count", () => {
      const el = document.createElement("div");
      const onFit = jasmine.createSpy("onFit");
      const widget: any = { scaleMode: "fixed", fontSize: 24 };
      applyLaneColumnLastLapsFit(
        el,
        { valueFontSize: 24 } as any,
        widget,
        8,
        true,
        onFit,
      );
      expect(onFit).toHaveBeenCalledWith(8);
      expect(el.style.getPropertyValue("--lane-col-last-laps-font-size")).toBe(
        "24px",
      );
    });

    it("should honor configured lastLapsCount in custom scaling mode", () => {
      const el = document.createElement("div");
      const onFit = jasmine.createSpy("onFit");
      const widget: any = { scaleMode: "fixed", fontSize: 20 };
      applyLaneColumnLastLapsFit(
        el,
        { valueFontSize: 20, lastLapsCount: 6 } as any,
        widget,
        0,
        true,
        onFit,
      );
      expect(onFit).toHaveBeenCalledWith(6);
    });

    it("should pass configured lastLapsCount to fitColumnLastLaps in fit scaling mode", () => {
      const el = document.createElement("div");
      Object.defineProperty(el, "clientWidth", { value: 300 });
      Object.defineProperty(el, "clientHeight", { value: 400 });
      const onFit = jasmine.createSpy("onFit");
      const widget: any = { scaleMode: "auto" };
      applyLaneColumnLastLapsFit(
        el,
        { lastLapsCount: 4 } as any,
        widget,
        10,
        true,
        onFit,
      );
      expect(onFit).toHaveBeenCalled();
      const calledLaps = onFit.calls.mostRecent().args[0];
      expect(calledLaps).toBeLessThanOrEqual(4);
    });

    it("should apply minFontSize and maxFontSize limits for lastLaps in auto scale mode", () => {
      const el = document.createElement("div");
      Object.defineProperty(el, "clientWidth", { value: 600 });
      Object.defineProperty(el, "clientHeight", { value: 600 });
      const onFit = jasmine.createSpy("onFit");
      const widget: any = { scaleMode: "auto" };

      applyLaneColumnLastLapsFit(
        el,
        { lastLapsCount: 3, minFontSize: 20, maxFontSize: 80 } as any,
        widget,
        3,
        true,
        onFit,
      );
      expect(
        parseInt(
          el.style.getPropertyValue("--lane-col-last-laps-font-size"),
          10,
        ),
      ).toBe(80);

      applyLaneColumnLastLapsFit(
        el,
        { lastLapsCount: 5, minFontSize: 30, maxFontSize: 60 } as any,
        widget,
        5,
        true,
        onFit,
      );
      const smallEl = document.createElement("div");
      Object.defineProperty(smallEl, "clientWidth", { value: 120 });
      Object.defineProperty(smallEl, "clientHeight", { value: 100 });
      applyLaneColumnLastLapsFit(
        smallEl,
        { lastLapsCount: 5, minFontSize: 30, maxFontSize: 60 } as any,
        widget,
        5,
        true,
        onFit,
      );
      expect(
        parseInt(
          smallEl.style.getPropertyValue("--lane-col-last-laps-font-size"),
          10,
        ),
      ).toBeGreaterThanOrEqual(30);

      applyLaneColumnLastLapsFit(
        el,
        { lastLapsCount: 3, minFontSize: 0, maxFontSize: 0 } as any,
        widget,
        3,
        true,
        onFit,
      );
      expect(el.style.getPropertyValue("--lane-col-last-laps-font-size")).toBe(
        "0px",
      );
    });

    it("should format averageScore when in an overall data source", () => {
      const hd = {
        driver: { entity_id: "d1" },
        actualDriver: { entity_id: "d1" },
      } as any;
      const parent = {
        formatValue: jasmine.createSpy("formatValue").and.returnValue("18.50"),
        race: {
          heat_scoring: { heatRanking: 1 },
          heats: [
            {
              heatNumber: 1,
              isCompleted: true,
              heatDrivers: [{ driver: { entity_id: "d1" }, lapCount: 18.5 }],
            },
          ],
        },
      };
      const res = resolveLaneColumnFormattedValue(
        hd,
        "averageScore",
        parent,
        { gridType: "overall" } as any,
        "overallPosition",
      );
      expect(res).toBe("18.50");
      expect(parent.formatValue).toHaveBeenCalled();
    });

    it("should return -- for averageScore when in an overall data source if no heats completed", () => {
      const hd = {
        driver: { entity_id: "d1" },
        actualDriver: { entity_id: "d1" },
      } as any;
      const parent = {
        race: {
          heat_scoring: { heatRanking: 1 },
          heats: [],
        },
      };
      const res = resolveLaneColumnFormattedValue(
        hd,
        "averageScore",
        parent,
        { gridType: "overall", lapDecimalPlaces: 2 } as any,
        "overallPosition",
      );
      expect(res).toBe("--");
    });

    it("resolves standalone trackCalls and overallTrackCalls as totals without hd, and respects grid/blank mode", () => {
      const parent = {
        heat: { trackCalls: 5 },
        race: { total_track_calls: 12 },
      };
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "trackCalls",
          parent,
          { columnKey: "trackCalls" } as any,
          "lane",
        ),
      ).toBe("5");
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "overallTrackCalls",
          parent,
          { columnKey: "overallTrackCalls" } as any,
          "lane",
        ),
      ).toBe("12");
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "trackCalls",
          parent,
          { columnKey: "trackCalls", emptyRowsMode: "blank" } as any,
          "lane",
        ),
      ).toBe("");
      expect(
        resolveLaneColumnFormattedValue(
          undefined,
          "trackCalls",
          parent,
          { columnKey: "trackCalls", gridId: "g1" } as any,
          "lane",
        ),
      ).toBe("--");
    });
  });
});
