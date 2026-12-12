import { CustomUI } from "@app/models/custom-ui";
import { LayoutConfig, Settings } from "@app/models/settings";

import {
  applyLayoutAspectRatioChange,
  applyLayoutScaleModeChange,
  calculatePreviewScaleNumber,
  computeScaledLayout,
  getCanvasViewportMaxHeightHelper,
  getDefaultAspectRatioOptions,
  getEditableCanvasHeight,
  getEffectiveCanvasHeight,
  getInspectorHeightHelper,
  getLayoutAspectRatio,
  getLayoutAspectRatioOptions,
  getLayoutScaleMode,
  getLayoutZoomHelper,
  isScrollableLayout,
  LayoutZoomController,
  loadLayoutZoomFromStorage,
  persistLayoutState,
  saveLayoutZoomToStorage,
  scaleLayoutDimensions,
  setLayoutZoomHelper,
  UI_EDITOR_ZOOM_STORAGE_KEY,
} from "./ui-editor-resolution.helper";

describe("ui-editor-resolution.helper", () => {
  it("should scale layout dimensions and widgets proportionally", () => {
    const layout: LayoutConfig = {
      baseWidth: 1000,
      baseHeight: 500,
      widgets: [
        {
          id: "w1",
          widgetType: "lane-view",
          x: 100,
          y: 50,
          width: 200,
          height: 100,
          zIndex: 1,
        },
      ],
    };

    scaleLayoutDimensions(layout, 2000, 1000);
    expect(layout.baseWidth).toBe(2000);
    expect(layout.baseHeight).toBe(1000);
    expect(layout.widgets[0].x).toBe(200);
    expect(layout.widgets[0].y).toBe(100);
    expect(layout.widgets[0].width).toBe(400);
    expect(layout.widgets[0].height).toBe(200);
  });

  it("should calculate preview scale number correctly for landscape and portrait", () => {
    const scaleNoInspector = calculatePreviewScaleNumber(
      1920,
      false,
      1920,
      1080,
      2000,
    );
    const scaleWithInspector = calculatePreviewScaleNumber(
      1920,
      true,
      1920,
      1080,
      2000,
    );
    expect(scaleNoInspector).toBeGreaterThan(scaleWithInspector);

    // Portrait mode should constrain by height
    const portraitScale = calculatePreviewScaleNumber(
      1080,
      false,
      1920,
      1920,
      900,
    );
    expect(portraitScale).toBeLessThan(1920 / 1080);
  });

  it("should compute scaled layout copy", () => {
    const orig: LayoutConfig = {
      baseWidth: 1000,
      baseHeight: 500,
      widgets: [
        {
          id: "w1",
          widgetType: "lane-view",
          x: 10,
          y: 10,
          width: 100,
          height: 50,
          zIndex: 1,
        },
      ],
    };
    const scaled = computeScaledLayout(orig, 2000, 1000);
    expect(scaled.baseWidth).toBe(2000);
    expect(orig.baseWidth).toBe(1000);
  });

  it("should return default aspect ratio options with current display at the top followed by landscape and portrait groups", () => {
    const options = getDefaultAspectRatioOptions();
    expect(options.length).toBeGreaterThanOrEqual(10);
    expect(options[0].ratio).toBe("current");
    expect(options[0].label).toBe("UI_EDITOR_ASPECT_CURRENT_DISPLAY");
    expect(options[0].separator).toBeTrue();
    const landscapeOpts = options.filter((o) => o.group === "landscape");
    const portraitOpts = options.filter((o) => o.group === "portrait");
    expect(landscapeOpts.some((o) => o.ratio === "16:9")).toBeTrue();
    const opt54 = landscapeOpts.find((o) => o.ratio === "5:4");
    expect(opt54).toBeDefined();
    expect(opt54?.width).toBe(1350);
    expect(opt54?.height).toBe(1080);
    expect(opt54?.label).toBe("UI_EDITOR_ASPECT_5_4");
    expect(portraitOpts.some((o) => o.ratio === "9:16")).toBeTrue();
  });

  it("should determine layout aspect ratio from explicit field or default to 16:9", () => {
    expect(getLayoutAspectRatio(undefined)).toBe("16:9");
    expect(getLayoutAspectRatio({ widgets: [] })).toBe("16:9");
    expect(getLayoutAspectRatio({ widgets: [], aspectRatio: "4:3" })).toBe(
      "4:3",
    );
    expect(getLayoutAspectRatio({ widgets: [], aspectRatio: "5:4" })).toBe(
      "5:4",
    );
    expect(getLayoutAspectRatio({ widgets: [], aspectRatio: "16:9" })).toBe(
      "16:9",
    );
    expect(getLayoutAspectRatio({ widgets: [], aspectRatio: "current" })).toBe(
      "16:9",
    );
  });

  it("should append custom aspect ratio option if layout has non-standard ratio", () => {
    const baseOptions = getDefaultAspectRatioOptions();
    const layout: LayoutConfig = {
      widgets: [],
      aspectRatio: "1234:567",
      baseWidth: 1234,
      baseHeight: 567,
    };
    const options = getLayoutAspectRatioOptions(baseOptions, layout);
    expect(options.length).toBe(baseOptions.length + 1);
    expect(options[options.length - 1].ratio).toBe("1234:567");
  });

  it("should return correct layout scale mode with default stretch", () => {
    expect(getLayoutScaleMode(undefined)).toBe("stretch");
    expect(getLayoutScaleMode({ widgets: [] })).toBe("stretch");
    expect(getLayoutScaleMode({ widgets: [], scaleMode: "letterbox" })).toBe(
      "letterbox",
    );
    expect(getLayoutScaleMode({ widgets: [], scaleMode: "stretch" })).toBe(
      "stretch",
    );
  });

  it("should apply aspect ratio change and scale layout", () => {
    const layout: LayoutConfig = {
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [
        {
          id: "w1",
          widgetType: "timer",
          x: 100,
          y: 50,
          width: 200,
          height: 100,
          zIndex: 1,
        },
      ],
    };
    const ui: CustomUI = {
      _id: "default_ui_layout_rc_ai",
      entity_id: "default_ui_layout_rc_ai",
      name: "Default UI",
      is_default: true,
      layoutJson: "{}",
    };
    const settings = new Settings();
    const options = getDefaultAspectRatioOptions();

    applyLayoutAspectRatioChange("4:3", options, layout, ui, settings);
    expect(layout.aspectRatio).toBe("4:3");
    expect(layout.baseWidth).toBe(1440);
    expect(layout.baseHeight).toBe(1080);
    expect(layout.widgets[0].x).toBe(75); // 100 * (1440/1920)
    expect(settings.racedayLayout?.aspectRatio).toBe("4:3");

    applyLayoutAspectRatioChange("5:4", options, layout, ui, settings);
    expect(layout.aspectRatio).toBe("5:4");
    expect(layout.baseWidth).toBe(1350);
    expect(layout.baseHeight).toBe(1080);
    expect(settings.racedayLayout?.aspectRatio).toBe("5:4");
  });

  it("should apply scale mode change and persist", () => {
    const layout: LayoutConfig = {
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [],
    };
    const ui: CustomUI = {
      _id: "default_ui_layout_rc_ai",
      entity_id: "default_ui_layout_rc_ai",
      name: "Default UI",
      is_default: true,
      layoutJson: "{}",
    };
    const settings = new Settings();

    applyLayoutScaleModeChange("stretch", layout, ui, settings);
    expect(layout.scaleMode).toBe("stretch");
    expect(settings.racedayLayout?.scaleMode).toBe("stretch");
  });

  it("should compute effective and editable canvas height for scrollable 16:9 layouts", () => {
    const fixedLayout: LayoutConfig = {
      baseWidth: 1920,
      baseHeight: 1080,
      aspectRatio: "16:9",
      scaleMode: "stretch",
      widgets: [
        {
          id: "w1",
          widgetType: "timer",
          x: 0,
          y: 1200,
          width: 100,
          height: 200,
          zIndex: 1,
        },
      ],
    };
    expect(isScrollableLayout(fixedLayout)).toBeFalse();
    expect(getEffectiveCanvasHeight(fixedLayout)).toBe(1080);
    expect(getEditableCanvasHeight(fixedLayout, 1500)).toBe(1080);

    const scrollableLayout: LayoutConfig = {
      baseWidth: 1920,
      baseHeight: 1080,
      aspectRatio: "16:9",
      scaleMode: "fit-width",
      dynamicHeight: true,
      widgets: [
        {
          id: "w1",
          widgetType: "race-line-graph",
          x: 40,
          y: 1204,
          width: 1840,
          height: 650,
          zIndex: 1,
        },
        {
          id: "w2",
          widgetType: "countdown",
          x: 0,
          y: 2500,
          width: 100,
          height: 200,
          zIndex: 2,
        },
      ],
    };
    expect(isScrollableLayout(scrollableLayout)).toBeTrue();
    expect(getEffectiveCanvasHeight(scrollableLayout)).toBe(1894);
    expect(getEditableCanvasHeight(scrollableLayout)).toBe(2294);
    expect(getEditableCanvasHeight(scrollableLayout, 2500)).toBe(2500);
  });

  it("should persist layout state to default custom UI and editingSettings", () => {
    const ui: CustomUI = {
      _id: "default_ui_layout_rc_ai",
      entity_id: "default_ui_layout_rc_ai",
      name: "Default UI",
      is_default: true,
      layoutJson: "{}",
    };
    const layout: LayoutConfig = {
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [],
    };
    const settings = new Settings();

    const cache = new Map<string, LayoutConfig>();
    persistLayoutState(layout, ui, settings, cache);
    expect(settings.racedayLayout?.baseWidth).toBe(1920);
    expect(JSON.parse(ui.layoutJson || "{}").baseWidth).toBe(1920);
    expect(cache.get("default_ui_layout_rc_ai")?.baseWidth).toBe(1920);
  });

  it("should persist layout state to practice custom UI and editingSettings", () => {
    const ui: CustomUI = {
      _id: "practice_ui_layout_rc_ai",
      entity_id: "practice_ui_layout_rc_ai",
      name: "Practice UI",
      is_default: true,
      layoutJson: "{}",
    };
    const layout: LayoutConfig = {
      baseWidth: 1920,
      baseHeight: 1080,
      widgets: [],
    };
    const settings = new Settings();
    const cache = new Map<string, LayoutConfig>();

    persistLayoutState(layout, ui, settings, cache);
    expect(settings.practiceRacedayLayout?.baseWidth).toBe(1920);
    expect(JSON.parse(ui.layoutJson || "{}").baseWidth).toBe(1920);
    expect(cache.get("practice_ui_layout_rc_ai")?.baseWidth).toBe(1920);
  });

  it("should handle zoom map helper functions", () => {
    const zoomMap = new Map<string, number>();
    expect(getLayoutZoomHelper(zoomMap, "target1")).toBe(100);

    setLayoutZoomHelper(zoomMap, "target1", 175);
    expect(getLayoutZoomHelper(zoomMap, "target1")).toBe(175);

    setLayoutZoomHelper(zoomMap, "target1", 600);
    expect(getLayoutZoomHelper(zoomMap, "target1")).toBe(500);

    setLayoutZoomHelper(zoomMap, "target1", 10);
    expect(getLayoutZoomHelper(zoomMap, "target1")).toBe(75);

    setLayoutZoomHelper(zoomMap, "target1", 10, undefined, 10);
    expect(getLayoutZoomHelper(zoomMap, "target1")).toBe(10);
  });

  it("should calculate canvas viewport and inspector heights", () => {
    const vh = getCanvasViewportMaxHeightHelper();
    expect(vh).toBeGreaterThanOrEqual(500);

    // Inspector height clamped between 250 and viewportMaxHeight
    expect(getInspectorHeightHelper(200, 700)).toBe(250);
    expect(getInspectorHeightHelper(600, 700)).toBe(600);
    expect(getInspectorHeightHelper(900, 700)).toBe(700);
  });

  it("should calculate component preview scale and container dimensions", () => {
    const {
      getComponentPreviewScaleNumber,
      getComponentPreviewContainerWidth,
      getComponentPreviewContainerHeight,
    } = require("./ui-editor-resolution.helper");

    const comp = {
      activeCustomUi: { entity_id: "default_ui" },
      getLayout: () => ({ baseWidth: 1920, baseHeight: 1080 }),
      getLayoutZoom: () => 100,
      currentSelectedWidget: null,
      getPreviewScaleNumber: () => 0.5,
    };

    const scale = getComponentPreviewScaleNumber(comp);
    expect(scale).toBeGreaterThan(0);

    const width = getComponentPreviewContainerWidth(comp);
    expect(width).toBe(960);

    const height = getComponentPreviewContainerHeight(comp);
    expect(height).toBe(540);
  });

  describe("layout zoom storage & LayoutZoomController", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    afterEach(() => {
      localStorage.clear();
    });

    it("should save zoom map to localStorage and load it back", () => {
      const zoomMap = new Map<string, number>();
      zoomMap.set("layout_1", 150);
      zoomMap.set("layout_2", 80);

      saveLayoutZoomToStorage(zoomMap);

      const savedJson = localStorage.getItem(UI_EDITOR_ZOOM_STORAGE_KEY);
      expect(savedJson).toBe(JSON.stringify({ layout_1: 150, layout_2: 80 }));

      const loadedMap = loadLayoutZoomFromStorage();
      expect(loadedMap.get("layout_1")).toBe(150);
      expect(loadedMap.get("layout_2")).toBe(80);
    });

    it("should clamp loaded zoom values between 75 and 500 and ignore non-numeric entries", () => {
      localStorage.setItem(
        UI_EDITOR_ZOOM_STORAGE_KEY,
        JSON.stringify({
          normal: 120,
          tooHigh: 700,
          tooLow: 30,
          invalidStr: "not-a-number",
          nanVal: NaN,
        }),
      );

      const loaded = loadLayoutZoomFromStorage();
      expect(loaded.get("normal")).toBe(120);
      expect(loaded.get("tooHigh")).toBe(500);
      expect(loaded.get("tooLow")).toBe(75);
      expect(loaded.has("invalidStr")).toBeFalse();
    });

    it("should handle corrupt JSON and storage errors gracefully", () => {
      const mockLogger = { error: jasmine.createSpy("error") };
      localStorage.setItem(UI_EDITOR_ZOOM_STORAGE_KEY, "{corrupt json");

      const loaded = loadLayoutZoomFromStorage(mockLogger);
      expect(loaded.size).toBe(0);
      expect(mockLogger.error).toHaveBeenCalled();

      // Test save error handling
      spyOn(localStorage, "setItem").and.throwError("QuotaExceeded");
      const zoomMap = new Map<string, number>([["layout_1", 100]]);
      expect(() => saveLayoutZoomToStorage(zoomMap, mockLogger)).not.toThrow();
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it("should operate LayoutZoomController with persistence and change detection", () => {
      localStorage.setItem(
        UI_EDITOR_ZOOM_STORAGE_KEY,
        JSON.stringify({ ui_test: 140 }),
      );

      let controllerInstance: LayoutZoomController;
      const mockComp = {
        activeCustomUiId: "ui_test",
        isDestroyed: false,
        cdr: { markForCheck: jasmine.createSpy("markForCheck") },
        getPreviewContainerHeight: () => 600,
        getLayout: () => ({ baseWidth: 1920, baseHeight: 1080 }),
        currentSelectedWidget: null,
        getLayoutZoom: (u?: any) => controllerInstance.getZoom(u),
      };

      controllerInstance = new LayoutZoomController(mockComp);
      const testUi: CustomUI = {
        _id: "ui_test",
        entity_id: "ui_test",
        name: "Test UI",
        is_default: false,
        layoutJson: "{}",
      };

      // Restored from localStorage
      expect(controllerInstance.getZoom(testUi)).toBe(140);

      // setZoom
      controllerInstance.setZoom(175, testUi);
      expect(controllerInstance.getZoom(testUi)).toBe(175);
      expect(mockComp.cdr.markForCheck).toHaveBeenCalled();
      expect(
        JSON.parse(localStorage.getItem(UI_EDITOR_ZOOM_STORAGE_KEY) || "{}")
          .ui_test,
      ).toBe(175);

      // step zoom
      controllerInstance.step(15, testUi);
      expect(controllerInstance.getZoom(testUi)).toBe(190);

      // reset zoom
      controllerInstance.reset(testUi);
      expect(controllerInstance.getZoom(testUi)).toBe(100);

      // onInput
      controllerInstance.onInput(
        { target: { value: "220" } } as unknown as Event,
        testUi,
      );
      expect(controllerInstance.getZoom(testUi)).toBe(220);

      // Inspector height and preview scale
      expect(
        controllerInstance.getInspectorHeight(testUi),
      ).toBeGreaterThanOrEqual(250);
      expect(controllerInstance.getPreviewScale(testUi)).toContain("scale(");
    });

    it("should handle default fallback and null/primitive JSON values gracefully", () => {
      // Primitive JSON (number)
      localStorage.setItem(UI_EDITOR_ZOOM_STORAGE_KEY, "12345");
      const loadedPrimitive = loadLayoutZoomFromStorage();
      expect(loadedPrimitive.size).toBe(0);

      // Default fallback when ui and activeCustomUiId are undefined
      const minimalComp = {
        isDestroyed: true,
      };
      const controller = new LayoutZoomController(minimalComp);
      expect(controller.getZoom()).toBe(100);

      controller.setZoom(130);
      expect(controller.getZoom()).toBe(130);

      controller.step(10);
      expect(controller.getZoom()).toBe(140);

      controller.reset();
      expect(controller.getZoom()).toBe(100);

      // Save/load error handling without logger provided
      spyOn(localStorage, "setItem").and.throwError("StorageError");
      expect(() => saveLayoutZoomToStorage(new Map())).not.toThrow();

      spyOn(localStorage, "getItem").and.throwError("StorageError");
      expect(() => loadLayoutZoomFromStorage()).not.toThrow();
    });
  });
});
