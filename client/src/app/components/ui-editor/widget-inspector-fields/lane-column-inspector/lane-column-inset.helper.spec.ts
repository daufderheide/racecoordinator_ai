import {
  INSET_ANCHOR_POSITIONS,
  LaneColumnInsetHelper,
} from "./lane-column-inset.helper";

describe("LaneColumnInsetHelper", () => {
  describe("INSET_ANCHOR_POSITIONS", () => {
    it("should define exactly 8 positions with short labels", () => {
      expect(INSET_ANCHOR_POSITIONS.length).toBe(8);
      const keys = INSET_ANCHOR_POSITIONS.map((p) => p.key);
      expect(keys).toEqual([
        "top-left",
        "top-center",
        "top-right",
        "center-left",
        "center-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
      ]);
      const shortLabels = INSET_ANCHOR_POSITIONS.map((p) => p.shortLabel);
      expect(shortLabels).toEqual([
        "TL",
        "TC",
        "TR",
        "CL",
        "CR",
        "BL",
        "BC",
        "BR",
      ]);
    });
  });

  describe("extractDroppedWidgetKey", () => {
    it("should return undefined if no dataTransfer", () => {
      const event = {} as DragEvent;
      expect(
        LaneColumnInsetHelper.extractDroppedWidgetKey(event),
      ).toBeUndefined();
    });

    it("should extract key from application/json payload with key property", () => {
      const mockEvent = {
        dataTransfer: {
          getData: (format: string) => {
            if (format === "application/json") {
              return JSON.stringify({ key: "custom:dopamine:advanced-laps" });
            }
            return "";
          },
        },
      } as unknown as DragEvent;

      expect(LaneColumnInsetHelper.extractDroppedWidgetKey(mockEvent)).toBe(
        "custom:dopamine:advanced-laps",
      );
    });

    it("should extract type with lane-col: prefix stripped from application/json", () => {
      const mockEvent = {
        dataTransfer: {
          getData: (format: string) => {
            if (format === "application/json") {
              return JSON.stringify({ type: "lane-col:bestLapTime" });
            }
            return "";
          },
        },
      } as unknown as DragEvent;

      expect(LaneColumnInsetHelper.extractDroppedWidgetKey(mockEvent)).toBe(
        "bestLapTime",
      );
    });

    it("should extract from text/plain with lane-col: prefix stripped", () => {
      const mockEvent = {
        dataTransfer: {
          getData: (format: string) => {
            if (format === "text/plain") {
              return "lane-col:driver.nickname";
            }
            return "";
          },
        },
      } as unknown as DragEvent;

      expect(LaneColumnInsetHelper.extractDroppedWidgetKey(mockEvent)).toBe(
        "driver.nickname",
      );
    });

    it("should extract raw text/plain if no prefix", () => {
      const mockEvent = {
        dataTransfer: {
          getData: (format: string) => {
            if (format === "text/plain") {
              return "custom:my-widget";
            }
            return "";
          },
        },
      } as unknown as DragEvent;

      expect(LaneColumnInsetHelper.extractDroppedWidgetKey(mockEvent)).toBe(
        "custom:my-widget",
      );
    });

    it("should handle invalid JSON gracefully and fallback to text/plain", () => {
      const mockEvent = {
        dataTransfer: {
          getData: (format: string) => {
            if (format === "application/json") {
              return "{invalid json";
            }
            if (format === "text/plain") {
              return "lane-col:lastLapTime";
            }
            return "";
          },
        },
      } as unknown as DragEvent;

      expect(LaneColumnInsetHelper.extractDroppedWidgetKey(mockEvent)).toBe(
        "lastLapTime",
      );
    });
  });

  describe("getWidgetDisplayName", () => {
    it("should return empty string for falsy key", () => {
      expect(LaneColumnInsetHelper.getWidgetDisplayName("", [])).toBe("");
    });

    it("should return custom widget manifest name if registered", () => {
      const mockCustomService = {
        getWidgetDefinition: (key: string) => {
          if (key === "custom:dopamine:advanced-laps") {
            return { manifest: { name: "Advanced Laps" } };
          }
          return undefined;
        },
      } as any;

      expect(
        LaneColumnInsetHelper.getWidgetDisplayName(
          "custom:dopamine:advanced-laps",
          [],
          mockCustomService,
        ),
      ).toBe("Advanced Laps");
    });

    it("should strip custom: prefix if definition has no manifest name", () => {
      expect(
        LaneColumnInsetHelper.getWidgetDisplayName(
          "custom:unknown-widget",
          [],
          undefined,
        ),
      ).toBe("unknown-widget");
    });

    it("should translate column label when found in availableColumns", () => {
      const mockTranslation = {
        translate: (k: string) => (k === "RD_COL_BEST_LAP" ? "Best Lap" : k),
      } as any;
      const columns = [{ key: "bestLapTime", label: "RD_COL_BEST_LAP" }];

      expect(
        LaneColumnInsetHelper.getWidgetDisplayName(
          "bestLapTime",
          columns,
          undefined,
          mockTranslation,
        ),
      ).toBe("Best Lap");
    });

    it("should return col.label if no translationService provided", () => {
      const columns = [{ key: "bestLapTime", label: "Best Lap Label" }];
      expect(
        LaneColumnInsetHelper.getWidgetDisplayName("bestLapTime", columns),
      ).toBe("Best Lap Label");
    });

    it("should return translated label for image widget", () => {
      const mockTranslation = {
        translate: (k: string) =>
          k === "UE_WIDGET_TYPE_IMAGE" ? "Image Widget" : k,
      } as any;

      expect(
        LaneColumnInsetHelper.getWidgetDisplayName(
          "image",
          [],
          undefined,
          mockTranslation,
        ),
      ).toBe("Image Widget");
      expect(
        LaneColumnInsetHelper.getWidgetDisplayName("lane-col:image", []),
      ).toBe("Image");
    });

    it("should fallback to key if column not found", () => {
      expect(
        LaneColumnInsetHelper.getWidgetDisplayName("unregisteredKey", []),
      ).toBe("unregisteredKey");
    });
  });

  describe("getWidgetIcon", () => {
    it("should return add_circle_outline for empty key", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("")).toBe(
        "add_circle_outline",
      );
    });

    it("should return extension for custom widgets", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("custom:my-widget")).toBe(
        "extension",
      );
    });

    it("should return schedule for time properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("bestLapTime")).toBe(
        "schedule",
      );
      expect(LaneColumnInsetHelper.getWidgetIcon("totalTime")).toBe("schedule");
      expect(LaneColumnInsetHelper.getWidgetIcon("segmentTime")).toBe(
        "schedule",
      );
    });

    it("should return flag for lap properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("lapCount")).toBe("flag");
      expect(LaneColumnInsetHelper.getWidgetIcon("heatTotalLaps")).toBe("flag");
    });

    it("should return person for driver properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("driver.name")).toBe("person");
      expect(LaneColumnInsetHelper.getWidgetIcon("participant.team.name")).toBe(
        "person",
      );
    });

    it("should return leaderboard for rank and gap properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("rank")).toBe("leaderboard");
      expect(LaneColumnInsetHelper.getWidgetIcon("gapLeader")).toBe(
        "leaderboard",
      );
      expect(LaneColumnInsetHelper.getWidgetIcon("seed")).toBe("leaderboard");
    });

    it("should return local_gas_station for fuel properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("fuelLevel")).toBe(
        "local_gas_station",
      );
    });

    it("should return speed for speed properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("mph")).toBe("speed");
      expect(LaneColumnInsetHelper.getWidgetIcon("averageSpeed_kph")).toBe(
        "speed",
      );
    });

    it("should return image for image, flag, and qrCode properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("image")).toBe("image");
      expect(LaneColumnInsetHelper.getWidgetIcon("lane-col:image")).toBe(
        "image",
      );
      expect(LaneColumnInsetHelper.getWidgetIcon("imageset_avatar")).toBe(
        "image",
      );
      expect(LaneColumnInsetHelper.getWidgetIcon("flag")).toBe("image");
      expect(LaneColumnInsetHelper.getWidgetIcon("qrCode")).toBe("image");
    });

    it("should fallback to widgets for other properties", () => {
      expect(LaneColumnInsetHelper.getWidgetIcon("customOther")).toBe(
        "widgets",
      );
    });
  });

  describe("isCustomWidget and isImageProperty", () => {
    it("should correctly identify custom widgets", () => {
      expect(
        LaneColumnInsetHelper.isCustomWidget("custom:dopamine:advanced-laps"),
      ).toBeTrue();
      expect(LaneColumnInsetHelper.isCustomWidget("bestLapTime")).toBeFalse();
      expect(LaneColumnInsetHelper.isCustomWidget(undefined)).toBeFalse();
    });

    it("should correctly identify static image widget keys", () => {
      expect(LaneColumnInsetHelper.isImageWidget("image")).toBeTrue();
      expect(LaneColumnInsetHelper.isImageWidget("lane-col:image")).toBeTrue();
      expect(LaneColumnInsetHelper.isImageWidget("flag")).toBeFalse();
      expect(LaneColumnInsetHelper.isImageWidget(undefined)).toBeFalse();
    });

    it("should correctly identify image properties", () => {
      expect(LaneColumnInsetHelper.isImageProperty("image")).toBeTrue();
      expect(
        LaneColumnInsetHelper.isImageProperty("lane-col:image"),
      ).toBeTrue();
      expect(
        LaneColumnInsetHelper.isImageProperty("imageset_avatar"),
      ).toBeTrue();
      expect(
        LaneColumnInsetHelper.isImageProperty("driver.avatarUrl"),
      ).toBeTrue();
      expect(LaneColumnInsetHelper.isImageProperty("flag")).toBeTrue();
      expect(LaneColumnInsetHelper.isImageProperty("qrCode")).toBeTrue();
      expect(
        LaneColumnInsetHelper.isImageProperty("driverViewQrCode"),
      ).toBeTrue();
      expect(LaneColumnInsetHelper.isImageProperty("lastLapTime")).toBeFalse();
      expect(LaneColumnInsetHelper.isImageProperty(undefined)).toBeFalse();
    });
  });

  describe("Inset Config Getters and Setters", () => {
    let settings: any;

    beforeEach(() => {
      settings = {};
    });

    it("should create insetsConfig object if missing and get/set time display format", () => {
      expect(
        LaneColumnInsetHelper.getInsetTimeDisplayFormat(settings, "top-left"),
      ).toBe("dynamic");
      LaneColumnInsetHelper.setInsetTimeDisplayFormat(
        settings,
        "top-left",
        "mm_ss",
      );
      expect(
        LaneColumnInsetHelper.getInsetTimeDisplayFormat(settings, "top-left"),
      ).toBe("mm_ss");
    });

    it("should get and set subsecond mode, threshold, and decimals", () => {
      expect(
        LaneColumnInsetHelper.getInsetTimeSubsecondMode(settings, "top-right"),
      ).toBe("never");
      LaneColumnInsetHelper.setInsetTimeSubsecondMode(
        settings,
        "top-right",
        "threshold",
      );
      expect(
        LaneColumnInsetHelper.getInsetTimeSubsecondMode(settings, "top-right"),
      ).toBe("threshold");

      expect(
        LaneColumnInsetHelper.getInsetTimeSubsecondThreshold(
          settings,
          "top-right",
        ),
      ).toBe(10);
      LaneColumnInsetHelper.setInsetTimeSubsecondThreshold(
        settings,
        "top-right",
        15,
      );
      expect(
        LaneColumnInsetHelper.getInsetTimeSubsecondThreshold(
          settings,
          "top-right",
        ),
      ).toBe(15);

      expect(
        LaneColumnInsetHelper.getInsetTimeSubsecondDecimals(
          settings,
          "top-right",
        ),
      ).toBe(2);
      LaneColumnInsetHelper.setInsetTimeSubsecondDecimals(
        settings,
        "top-right",
        3,
      );
      expect(
        LaneColumnInsetHelper.getInsetTimeSubsecondDecimals(
          settings,
          "top-right",
        ),
      ).toBe(3);
    });

    it("should get and set font family, size, and text color", () => {
      settings.insetFontFamily = "Roboto";
      settings.insetFontSize = 16;
      settings.insetTextColor = "#cccccc";

      expect(
        LaneColumnInsetHelper.getInsetFontFamily(settings, "bottom-left"),
      ).toBe("Roboto");
      LaneColumnInsetHelper.setInsetFontFamily(
        settings,
        "bottom-left",
        "Consolas",
      );
      expect(
        LaneColumnInsetHelper.getInsetFontFamily(settings, "bottom-left"),
      ).toBe("Consolas");

      expect(
        LaneColumnInsetHelper.getInsetFontSize(settings, "bottom-left"),
      ).toBe(16);
      LaneColumnInsetHelper.setInsetFontSize(settings, "bottom-left", 22);
      expect(
        LaneColumnInsetHelper.getInsetFontSize(settings, "bottom-left"),
      ).toBe(22);
      LaneColumnInsetHelper.setInsetFontSize(settings, "bottom-left", 500);
      expect(
        LaneColumnInsetHelper.getInsetFontSize(settings, "bottom-left"),
      ).toBe(500);
      LaneColumnInsetHelper.setInsetFontSize(settings, "bottom-left", 1500);
      expect(
        LaneColumnInsetHelper.getInsetFontSize(settings, "bottom-left"),
      ).toBe(1000);

      expect(
        LaneColumnInsetHelper.getInsetTextColor(settings, "bottom-left"),
      ).toBe("#cccccc");
      LaneColumnInsetHelper.setInsetTextColor(
        settings,
        "bottom-left",
        "#ff0000",
      );
      expect(
        LaneColumnInsetHelper.getInsetTextColor(settings, "bottom-left"),
      ).toBe("#ff0000");
    });

    it("should format preview timer value", () => {
      LaneColumnInsetHelper.setInsetTimeDisplayFormat(
        settings,
        "top-left",
        "mm_ss",
      );
      const preview = LaneColumnInsetHelper.getInsetPreview(
        settings,
        "top-left",
        75,
      );
      expect(preview).toContain("01:15");
    });

    it("should check inset column types", () => {
      expect(LaneColumnInsetHelper.isInsetTotalTime("totalTime")).toBeTrue();
      expect(
        LaneColumnInsetHelper.isInsetTotalTime("overallTotalTime"),
      ).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetTotalTime("lapTime")).toBeFalse();

      expect(LaneColumnInsetHelper.isInsetTimeColumn("bestLapTime")).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetTimeColumn("totalTime")).toBeFalse();

      expect(LaneColumnInsetHelper.isInsetLapColumn("lapCount")).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetLapColumn("totalLaps")).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetLapColumn("driver.name")).toBeFalse();
      expect(
        LaneColumnInsetHelper.isInsetLapColumn("custom:dopamine:advanced-laps"),
      ).toBeFalse();

      expect(LaneColumnInsetHelper.isInsetNumericColumn("points")).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetNumericColumn("speed")).toBeTrue();
      expect(
        LaneColumnInsetHelper.isInsetNumericColumn("driver.name"),
      ).toBeFalse();
    });

    it("should normalize and sanitize settings", () => {
      const normalized = LaneColumnInsetHelper.normalizeSettings({});
      expect(normalized.layoutOrientation).toBe("vertical");
      expect(normalized.backgroundColor).toBe("#000000");
      expect(normalized.textColor).toBe("#ffffff");
      expect(normalized.bindingMode).toBe("lane");

      const hostLaneSettings = LaneColumnInsetHelper.normalizeSettings({
        bindingMode: "hostLane",
      });
      expect(hostLaneSettings.bindingMode).toBe("hostLane");

      const s = {
        timeDecimalPlaces: 5,
        lapDecimalPlaces: -1,
        decimalPlaces: 4,
        insetTimeDecimalPlaces: 5,
        insetLapDecimalPlaces: -2,
        timeSubsecondThreshold: -5,
        timeSubsecondDecimals: 10,
        lastLapsCount: 12,
      };
      LaneColumnInsetHelper.sanitizeSettings(s, true);
      expect(s.timeDecimalPlaces).toBe(3);
      expect(s.lapDecimalPlaces).toBe(3);
      expect(s.decimalPlaces).toBe(3);
      expect(s.insetTimeDecimalPlaces).toBe(3);
      expect(s.insetLapDecimalPlaces).toBe(0);
      expect(s.timeSubsecondThreshold).toBe(0);
      expect(s.timeSubsecondDecimals).toBe(3);
      expect(s.lastLapsCount).toBe(12);

      const marginSettings = {
        lastLapsBorderMargin: 12.6,
      };
      LaneColumnInsetHelper.sanitizeSettings(marginSettings, true);
      expect(marginSettings.lastLapsBorderMargin).toBe(13);

      const negativeMarginSettings = {
        lastLapsBorderMargin: -15,
      };
      LaneColumnInsetHelper.sanitizeSettings(negativeMarginSettings, true);
      expect(negativeMarginSettings.lastLapsBorderMargin).toBe(-15);

      const outOfBoundsMarginSettings = {
        lastLapsBorderMargin: -999,
      };
      LaneColumnInsetHelper.sanitizeSettings(outOfBoundsMarginSettings, true);
      expect(outOfBoundsMarginSettings.lastLapsBorderMargin).toBe(-50);

      const invalidMarginSettings = {
        lastLapsBorderMargin: NaN,
      };
      LaneColumnInsetHelper.sanitizeSettings(invalidMarginSettings, true);
      expect(invalidMarginSettings.lastLapsBorderMargin).toBe(0);

      const invalidSettings = {
        lastLapsCount: -5,
      };
      LaneColumnInsetHelper.sanitizeSettings(invalidSettings, true);
      expect(invalidSettings.lastLapsCount).toBe(5);
    });

    it("should manage placed and effective selected anchors", () => {
      expect(LaneColumnInsetHelper.getPlacedInsetAnchors(undefined)).toEqual(
        [],
      );
      const insets = {
        "top-left": "laps",
        "bottom-right": "points",
        "center-center": "main",
      };
      expect(LaneColumnInsetHelper.getPlacedInsetAnchors(insets)).toEqual([
        "top-left",
        "bottom-right",
      ]);

      expect(
        LaneColumnInsetHelper.getEffectiveSelectedAnchor(
          "bottom-left",
          null,
          insets,
        ),
      ).toBe("bottom-left");
      expect(
        LaneColumnInsetHelper.getEffectiveSelectedAnchor(
          "center-center",
          "top-center",
          insets,
        ),
      ).toBe("top-center");
      expect(
        LaneColumnInsetHelper.getEffectiveSelectedAnchor(null, null, insets),
      ).toBe("top-left");
      expect(
        LaneColumnInsetHelper.getEffectiveSelectedAnchor(null, null, {}),
      ).toBe("top-right");

      expect(
        LaneColumnInsetHelper.getSelectedMapAnchor("bottom-center", null),
      ).toBe("bottom-center");
      expect(
        LaneColumnInsetHelper.getSelectedMapAnchor("center-center", "top-left"),
      ).toBe("center-center");
      expect(
        LaneColumnInsetHelper.getSelectedMapAnchor(null, "top-right"),
      ).toBe("top-right");
      expect(LaneColumnInsetHelper.getSelectedMapAnchor(null, null)).toBe(
        "center-center",
      );
    });

    it("should get and set anchor values", () => {
      const s: any = { columnKey: "laps", insets: {} };
      expect(
        LaneColumnInsetHelper.getAnchorValue(s, undefined, "center-center"),
      ).toBe("laps");

      let changed = false;
      LaneColumnInsetHelper.setAnchorValue(
        s,
        "center-center",
        "bestLapTime",
        () => {
          changed = true;
        },
      );
      expect(s.columnKey).toBe("bestLapTime");
      expect(changed).toBeTrue();

      LaneColumnInsetHelper.setAnchorValue(
        s,
        "top-right",
        "custom:fuel",
        () => {},
      );
      expect(
        LaneColumnInsetHelper.getAnchorValue(s, undefined, "top-right"),
      ).toBe("custom:fuel");

      LaneColumnInsetHelper.setAnchorValue(s, "top-right", "", () => {});
      expect(s.insets["top-right"]).toBeUndefined();
    });

    it("should handle custom inset text color and reset", () => {
      const s: any = { insetsConfig: { "top-left": { textColor: "#123456" } } };
      expect(
        LaneColumnInsetHelper.hasCustomInsetTextColor(s, "top-left"),
      ).toBeTrue();
      expect(
        LaneColumnInsetHelper.hasCustomInsetTextColor(s, "top-right"),
      ).toBeFalse();

      let changed = false;
      LaneColumnInsetHelper.resetInsetCustomColor(s, "top-left", () => {
        changed = true;
      });
      expect(s.insetsConfig["top-left"].textColor).toBeUndefined();
      expect(changed).toBeTrue();
    });

    it("should get and set inset image url", () => {
      const s: any = {};
      expect(LaneColumnInsetHelper.getInsetImageUrl(s, "top-left")).toBe("");

      let changed = 0;
      LaneColumnInsetHelper.setInsetImageUrl(
        s,
        "top-left",
        "/api/assets/logo.png",
        () => {
          changed++;
        },
      );
      expect(s.insetsConfig["top-left"].imageUrl).toBe("/api/assets/logo.png");
      expect(LaneColumnInsetHelper.getInsetImageUrl(s, "top-left")).toBe(
        "/api/assets/logo.png",
      );
      expect(changed).toBe(1);

      LaneColumnInsetHelper.setInsetImageUrl(s, "top-left", undefined, () => {
        changed++;
      });
      expect(LaneColumnInsetHelper.getInsetImageUrl(s, "top-left")).toBe("");
      expect(changed).toBe(2);
    });

    it("should handle drag over, enter, leave events", () => {
      const el = document.createElement("div");
      const dragOverEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        dataTransfer: { dropEffect: "none" },
      } as any;
      LaneColumnInsetHelper.handleDragOver(dragOverEvent);
      expect(dragOverEvent.preventDefault).toHaveBeenCalled();
      expect(dragOverEvent.dataTransfer.dropEffect).toBe("copy");

      const dragEnterEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        currentTarget: el,
      } as any;
      LaneColumnInsetHelper.handleDragEnter(dragEnterEvent);
      expect(el.classList.contains("drag-over")).toBeTrue();

      const dragLeaveEvent = {
        preventDefault: jasmine.createSpy("preventDefault"),
        currentTarget: el,
      } as any;
      LaneColumnInsetHelper.handleDragLeave(dragLeaveEvent);
      expect(el.classList.contains("drag-over")).toBeFalse();
    });

    it("should build synthetic inset custom widget node and inherit parent insetLapDecimalPlaces", () => {
      const node = LaneColumnInsetHelper.buildSyntheticInsetCustomWidgetNode(
        {
          id: "parent-col",
          widgetType: "lane-column",
          customSettings: { insetLapDecimalPlaces: 2 },
        } as any,
        "top-right",
        "custom:fuel_gauge",
        { textColor: "#ff0000" } as any,
      );
      expect(node.id).toBe("parent-col-inset-top-right");
      expect(node.widgetType).toBe("custom:fuel_gauge" as any);
      expect((node.customSettings as any).textColor).toBe("#ff0000");
      expect((node.customSettings as any).decimalPlaces).toBe(2);
    });

    it("should set lapDecimalPlaces and decimalPlaces in setInsetLapDecimalPlaces and setInsetDecimalPlaces", () => {
      const settings: any = {};
      LaneColumnInsetHelper.setInsetLapDecimalPlaces(
        settings,
        "bottom-right",
        3,
      );
      expect(
        LaneColumnInsetHelper.getInsetLapDecimalPlaces(
          settings,
          "bottom-right",
        ),
      ).toBe(3);
      expect(
        LaneColumnInsetHelper.getInsetDecimalPlaces(settings, "bottom-right"),
      ).toBe(2);

      LaneColumnInsetHelper.setInsetDecimalPlaces(settings, "bottom-right", 1);
      expect(
        LaneColumnInsetHelper.getInsetLapDecimalPlaces(
          settings,
          "bottom-right",
        ),
      ).toBe(3);
      expect(
        LaneColumnInsetHelper.getInsetDecimalPlaces(settings, "bottom-right"),
      ).toBe(1);
    });

    it("should get default horizontal and vertical alignments based on anchor", () => {
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment("top-left"),
      ).toBe("left");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment("top-center"),
      ).toBe("center");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment("top-right"),
      ).toBe("right");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment("center-left"),
      ).toBe("left");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment(
          "center-right",
        ),
      ).toBe("right");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment("bottom-left"),
      ).toBe("left");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment(
          "bottom-center",
        ),
      ).toBe("center");
      expect(
        LaneColumnInsetHelper.getInsetDefaultHorizontalAlignment(
          "bottom-right",
        ),
      ).toBe("right");

      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("top-left"),
      ).toBe("top");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("top-center"),
      ).toBe("top");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("top-right"),
      ).toBe("top");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("center-left"),
      ).toBe("center");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("center-right"),
      ).toBe("center");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("bottom-left"),
      ).toBe("bottom");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("bottom-center"),
      ).toBe("bottom");
      expect(
        LaneColumnInsetHelper.getInsetDefaultVerticalAlignment("bottom-right"),
      ).toBe("bottom");
    });

    it("should get and set horizontal alignment with valueAlignment fallback", () => {
      const s: any = {};
      // Default fallback
      expect(
        LaneColumnInsetHelper.getInsetHorizontalAlignment(s, "top-left"),
      ).toBe("left");
      expect(
        LaneColumnInsetHelper.getInsetHorizontalAlignment(s, "top-center"),
      ).toBe("center");

      // valueAlignment fallback (start / end)
      s.insetsConfig = {
        "top-center": { valueAlignment: "start" },
        "top-right": { valueAlignment: "end" },
      };
      expect(
        LaneColumnInsetHelper.getInsetHorizontalAlignment(s, "top-center"),
      ).toBe("left");
      expect(
        LaneColumnInsetHelper.getInsetHorizontalAlignment(s, "top-right"),
      ).toBe("right");

      // Explicit set
      LaneColumnInsetHelper.setInsetHorizontalAlignment(s, "top-left", "right");
      expect(
        LaneColumnInsetHelper.getInsetHorizontalAlignment(s, "top-left"),
      ).toBe("right");
      expect(s.insetsConfig["top-left"].horizontalAlignment).toBe("right");
      expect(s.insetsConfig["top-left"].valueAlignment).toBe("right");
    });

    it("should get and set vertical alignment", () => {
      const s: any = {};
      // Default fallback
      expect(
        LaneColumnInsetHelper.getInsetVerticalAlignment(s, "top-left"),
      ).toBe("top");
      expect(
        LaneColumnInsetHelper.getInsetVerticalAlignment(s, "center-left"),
      ).toBe("center");
      expect(
        LaneColumnInsetHelper.getInsetVerticalAlignment(s, "bottom-left"),
      ).toBe("bottom");

      // Explicit set
      LaneColumnInsetHelper.setInsetVerticalAlignment(s, "top-left", "bottom");
      expect(
        LaneColumnInsetHelper.getInsetVerticalAlignment(s, "top-left"),
      ).toBe("bottom");
      expect(s.insetsConfig["top-left"].verticalAlignment).toBe("bottom");
    });

    it("should recognize gap columns including legacy gap keys in isInsetGapColumn", () => {
      expect(LaneColumnInsetHelper.isInsetGapColumn("gap")).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetGapColumn("overallGap")).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetGapColumn("gapLeader")).toBeTrue();
      expect(
        LaneColumnInsetHelper.isInsetGapColumn("gapPositionF1"),
      ).toBeTrue();
      expect(
        LaneColumnInsetHelper.isInsetGapColumn("overallGapLeader"),
      ).toBeTrue();
      expect(LaneColumnInsetHelper.isInsetGapColumn("lastLapTime")).toBeFalse();
    });

    it("should infer inset gap target and mode from legacy key if unset in insetsConfig", () => {
      const s: any = {
        insets: { "bottom-right": "gapPositionF1" },
        insetsConfig: {},
      };
      expect(LaneColumnInsetHelper.getInsetGapTarget(s, "bottom-right")).toBe(
        "position",
      );
      expect(LaneColumnInsetHelper.getInsetGapMode(s, "bottom-right")).toBe(
        "laps_and_time",
      );
    });

    it("should normalize legacy gap settings in normalizeSettings", () => {
      const s: any = {
        columnKey: "gapLeader",
        insets: {
          "bottom-right": "gapPosition",
        },
      };
      const normalized = LaneColumnInsetHelper.normalizeSettings(s);
      expect(normalized.columnKey).toBe("gap");
      expect(normalized.gapTarget).toBe("leader");
      expect(normalized.gapMode).toBe("always_time");
      expect(normalized.insets["bottom-right"]).toBe("gap");
      expect(normalized.insetsConfig["bottom-right"].columnKey).toBe("gap");
      expect(normalized.insetsConfig["bottom-right"].gapTarget).toBe(
        "position",
      );
      expect(normalized.insetsConfig["bottom-right"].gapMode).toBe(
        "always_time",
      );
    });

    it("should handle averageScore inset helpers correctly", () => {
      expect(
        LaneColumnInsetHelper.isInsetAverageScoreColumn("averageScore"),
      ).toBeTrue();
      expect(
        LaneColumnInsetHelper.isInsetAverageScoreColumn("averageScore_0"),
      ).toBeTrue();
      expect(
        LaneColumnInsetHelper.isInsetAverageScoreColumn("lapCount"),
      ).toBeFalse();

      const s: any = {
        insets: { "top-left": "averageScore" },
        insetsConfig: {},
      };

      expect(
        LaneColumnInsetHelper.getInsetShowPartialHeats(s, "top-left"),
      ).toBeFalse();
      LaneColumnInsetHelper.setInsetShowPartialHeats(s, "top-left", true);
      expect(
        LaneColumnInsetHelper.getInsetShowPartialHeats(s, "top-left"),
      ).toBeTrue();

      expect(
        LaneColumnInsetHelper.getInsetAverageScoreDecimalPlaces(s, "top-left"),
      ).toBe(2);
      LaneColumnInsetHelper.setInsetAverageScoreDecimalPlaces(s, "top-left", 3);
      expect(
        LaneColumnInsetHelper.getInsetAverageScoreDecimalPlaces(s, "top-left"),
      ).toBe(3);
      expect(s.insetsConfig["top-left"].decimalPlaces).toBe(3);
      expect(s.insetsConfig["top-left"].lapDecimalPlaces).toBe(3);
      expect(s.insetsConfig["top-left"].timeDecimalPlaces).toBe(3);
    });
  });
});
