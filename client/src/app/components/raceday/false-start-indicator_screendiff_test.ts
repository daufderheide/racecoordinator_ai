import { expect, test } from "@playwright/test";
import { AnchorPoint } from "@app/components/raceday/column_definition";
import { RaceData } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

function createFalseStartRaceData() {
  return RaceData.create({
    race: {
      race: {
        model: { entityId: "r1" },
        name: "False Start GP",
        track: {
          model: { entityId: "t1" },
          name: "Indicator Circuit",
          lanes: [
            {
              objectId: "l1",
              backgroundColor: "#7f1d1d",
              foregroundColor: "#ffffff",
              length: 10,
            },
            {
              objectId: "l2",
              backgroundColor: "#1e3a8a",
              foregroundColor: "#ffffff",
              length: 10,
            },
          ],
        },
      },
      drivers: [
        {
          objectId: "rp1",
          driver: { model: { entityId: "d1" }, name: "Early Starter" },
        },
        {
          objectId: "rp2",
          driver: { model: { entityId: "d2" }, name: "Clean Starter" },
        },
      ],
      currentHeat: {
        heatNumber: 1,
        heatDrivers: [
          {
            objectId: "hd1",
            laneIndex: 0,
            isFalseStart: true,
            is_false_start: true,
            driver: {
              objectId: "rp1",
              driver: { model: { entityId: "d1" }, name: "Early Starter" },
            },
            laps: [{ lapTime: 12.345, lap_time: 12.345 } as any],
          } as any,
          {
            objectId: "hd2",
            laneIndex: 1,
            isFalseStart: false,
            is_false_start: false,
            driver: {
              objectId: "rp2",
              driver: { model: { entityId: "d2" }, name: "Clean Starter" },
            },
            laps: [{ lapTime: 13.456, lap_time: 13.456 } as any],
          } as any,
        ],
      },
    },
  });
}

test.describe("False Start Indicator Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("displays false start badge in lane-view column and inset for active lane only", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayColumns: ["driver.name", "lastLapTime", "falseStartIndicator"],
      columnLayouts: {
        "driver.name": { [AnchorPoint.CenterCenter]: "driver.name" },
        lastLapTime: {
          [AnchorPoint.CenterCenter]: "lastLapTime",
          [AnchorPoint.BottomCenter]: "falseStartIndicator",
        },
        falseStartIndicator: {
          [AnchorPoint.CenterCenter]: "falseStartIndicator",
        },
      },
      columnAnchors: {
        "driver.name": "Center",
        lastLapTime: "Center",
        falseStartIndicator: "Center",
      },
      columnWidths: {
        "driver.name": 280,
        lastLapTime: 220,
        falseStartIndicator: 240,
      },
      columnVisibility: {},
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await TestSetupHelper.mockRaceData(page, createFalseStartRaceData());

    await page
      .locator(".false-start-indicator")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    await page.mouse.move(0, 0);

    await expect(page.locator(".scalable-content")).toHaveScreenshot(
      "false-start-indicator-lane-view.png",
      { maxDiffPixelRatio: 0.05, animations: "disabled" },
    );
  });

  test("displays standalone false start indicator alignment, offset, weight, and case variants", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1280,
        baseHeight: 720,
        widgets: [
          {
            id: "w-fs-default",
            widgetType: "false-start-indicator",
            x: 60,
            y: 60,
            width: 340,
            height: 150,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              columnKey: "falseStartIndicator",
              bindingMode: "lane",
              targetIndex: 0,
              showHeader: true,
              customLabel: "Default (Upper Bold)",
              displayMode: "text",
              falseStartText: "False Start",
              useLaneColors: false,
              backgroundColor: "#ef4444",
              textColor: "#ffffff",
            },
          },
          {
            id: "w-fs-styled-left",
            widgetType: "false-start-indicator",
            x: 440,
            y: 60,
            width: 380,
            height: 150,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              columnKey: "falseStartIndicator",
              bindingMode: "lane",
              targetIndex: 0,
              showHeader: true,
              customLabel: "Start Top Regular AsTyped",
              displayMode: "text",
              falseStartText: "False Start",
              useLaneColors: false,
              backgroundColor: "#1e293b",
              textColor: "#fbbf24",
              valueAlignment: "start",
              valueVerticalAlignment: "top",
              valueHorizontalOffset: 10,
              valueVerticalOffset: 8,
              valueFontBold: false,
              valueFontItalic: true,
              valueLetterSpacing: 2,
              valueTextTransform: "none",
              maxFontSize: 22,
            },
          },
          {
            id: "w-fs-styled-right",
            widgetType: "false-start-indicator",
            x: 860,
            y: 60,
            width: 360,
            height: 150,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              columnKey: "falseStartIndicator",
              bindingMode: "lane",
              targetIndex: 0,
              showHeader: true,
              customLabel: "End Bottom Custom",
              displayMode: "text",
              falseStartText: "Jumped!",
              useLaneColors: false,
              backgroundColor: "#0f172a",
              textColor: "#f87171",
              valueAlignment: "end",
              valueVerticalAlignment: "bottom",
              valueHorizontalOffset: -10,
              valueVerticalOffset: -8,
              maxFontSize: 24,
            },
          },
          {
            id: "w-fs-inactive",
            widgetType: "false-start-indicator",
            x: 60,
            y: 250,
            width: 340,
            height: 140,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              columnKey: "falseStartIndicator",
              bindingMode: "lane",
              targetIndex: 1,
              showHeader: true,
              customLabel: "Clean Lane (Hidden)",
              displayMode: "text",
              falseStartText: "False Start",
              useLaneColors: false,
              backgroundColor: "#ef4444",
              textColor: "#ffffff",
            },
          },
        ],
      },
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await TestSetupHelper.mockRaceData(page, createFalseStartRaceData());

    await page
      .locator(".false-start-indicator")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    await page.mouse.move(0, 0);

    await expect(page.locator(".scalable-content")).toHaveScreenshot(
      "false-start-indicator-standalone-styles.png",
      { maxDiffPixelRatio: 0.05, animations: "disabled" },
    );
  });

  test("displays false start indicator section in layout editor inspector", async ({
    page,
  }) => {
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.setupSettings(page, {
      layoutEditorHelpShown: true,
      uiEditorHelpShown: true,
      racedayLayout: {
        baseWidth: 1600,
        baseHeight: 900,
        widgets: [
          {
            id: "w-fs-editor",
            widgetType: "lane-column",
            x: 120,
            y: 120,
            width: 280,
            height: 120,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              columnKey: "falseStartIndicator",
              bindingMode: "lane",
              targetIndex: 0,
              showHeader: true,
              displayMode: "text",
              falseStartText: "False Start",
              useLaneColors: false,
              backgroundColor: "#ef4444",
              textColor: "#ffffff",
            },
          },
        ],
      },
    });
    await page.setViewportSize({ width: 1600, height: 900 });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor?edit=true"),
    );
    await page.locator(".layout-editor-content").waitFor({ state: "visible" });

    const widgetWrapper = page.locator(".widget-wrapper").first();
    await widgetWrapper.waitFor({ state: "visible" });
    await widgetWrapper.dispatchEvent("pointerdown");

    const inspectorPanel = page.locator(".widget-inspector-panel");
    await inspectorPanel.waitFor({ state: "visible" });
    const fsSection = page.locator("#false-start-indicator-inspector-section");
    await fsSection.waitFor({ state: "visible" });

    await page.evaluate(() => {
      (document.activeElement as HTMLElement)?.blur();
      document
        .querySelector("#false-start-indicator-inspector-section")
        ?.scrollIntoView({ block: "start", inline: "nearest" });
    });
    await page.mouse.move(0, 0);

    await expect(inspectorPanel).toHaveScreenshot(
      "false-start-indicator-inspector.png",
      { maxDiffPixelRatio: 0.05, animations: "disabled" },
    );
  });
});
