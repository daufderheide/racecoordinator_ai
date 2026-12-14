import { expect, test } from "@playwright/test";
import { AnchorPoint } from "@app/components/raceday/column_definition";
import { RaceData } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Last Lap Time Indicator Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("should display green better, red worse, and hidden states across lanes in lane-view", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayColumns: ["driver.name", "lastLapTime", "lastLapTimeIndicator"],
      columnLayouts: {
        "driver.name": { [AnchorPoint.CenterCenter]: "driver.name" },
        lastLapTime: {
          [AnchorPoint.CenterCenter]: "lastLapTime",
          [AnchorPoint.TopRight]: "lastLapTimeIndicator",
        },
        lastLapTimeIndicator: {
          [AnchorPoint.CenterCenter]: "lastLapTimeIndicator",
        },
      },
      columnAnchors: {
        "driver.name": "Center",
        lastLapTime: "Center",
        lastLapTimeIndicator: "Center",
      },
      columnWidths: {
        "driver.name": 260,
        lastLapTime: 220,
        lastLapTimeIndicator: 140,
      },
      columnVisibility: {},
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = RaceData.create({
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Indicator Test GP",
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
              {
                objectId: "l3",
                backgroundColor: "#334155",
                foregroundColor: "#ffffff",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            driver: { model: { entityId: "d1" }, name: "Faster Driver" },
          },
          {
            objectId: "rp2",
            driver: { model: { entityId: "d2" }, name: "Slower Driver" },
          },
          {
            objectId: "rp3",
            driver: { model: { entityId: "d3" }, name: "Tied Driver" },
          },
        ],
        currentHeat: {
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              driver: {
                objectId: "rp1",
                driver: { model: { entityId: "d1" }, name: "Faster Driver" },
              },
              laps: [{ lapTime: 4.5 }, { lapTime: 3.2 }],
              averageLapTime: 3.85,
            } as any,
            {
              objectId: "hd2",
              laneIndex: 1,
              driver: {
                objectId: "rp2",
                driver: { model: { entityId: "d2" }, name: "Slower Driver" },
              },
              laps: [{ lapTime: 3.2 }, { lapTime: 4.5 }],
              averageLapTime: 3.85,
            } as any,
            {
              objectId: "hd3",
              laneIndex: 2,
              driver: {
                objectId: "rp3",
                driver: { model: { entityId: "d3" }, name: "Tied Driver" },
              },
              laps: [{ lapTime: 3.5 }],
              averageLapTime: 3.5,
            } as any,
          ],
        },
      },
    });

    await TestSetupHelper.mockRaceData(page, raceData);

    await page
      .locator("app-last-lap-indicator .last-lap-time-indicator.is-better")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator("app-last-lap-indicator .last-lap-time-indicator.is-worse")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    await page.mouse.move(0, 0);

    await expect(page.locator(".scalable-content")).toHaveScreenshot(
      "last-lap-indicator-heat-lane-view.png",
      { maxDiffPixelRatio: 0.05, animations: "disabled" },
    );
  });

  test("should display inverted arrows and overall indicators in standalone widgets", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1280,
        baseHeight: 720,
        widgets: [
          {
            id: "w-heat-inv-better",
            widgetType: "last-lap-time-indicator",
            x: 80,
            y: 120,
            width: 240,
            height: 180,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              bindingMode: "lane",
              targetIndex: 0,
              showHeader: true,
              customLabel: "Heat Faster (Down=Better)",
              lastLapComparison: "custom",
              lastLapCustomTime: 4.0,
              lastLapArrowDirection: "down_better",
            },
          },
          {
            id: "w-heat-inv-worse",
            widgetType: "last-lap-time-indicator",
            x: 360,
            y: 120,
            width: 240,
            height: 180,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              bindingMode: "lane",
              targetIndex: 1,
              showHeader: true,
              customLabel: "Heat Slower (Down=Better)",
              lastLapComparison: "custom",
              lastLapCustomTime: 4.0,
              lastLapArrowDirection: "down_better",
            },
          },
          {
            id: "w-overall-better",
            widgetType: "overall-last-lap-time-indicator",
            x: 80,
            y: 340,
            width: 240,
            height: 180,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              bindingMode: "overallPosition",
              targetIndex: 0,
              showHeader: true,
              customLabel: "Overall P1 Better",
              lastLapComparison: "overall_personal_avg",
              lastLapArrowDirection: "up_better",
            },
          },
          {
            id: "w-overall-worse",
            widgetType: "overall-last-lap-time-indicator",
            x: 360,
            y: 340,
            width: 240,
            height: 180,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              bindingMode: "overallPosition",
              targetIndex: 1,
              showHeader: true,
              customLabel: "Overall P2 Worse",
              lastLapComparison: "overall_personal_avg",
              lastLapArrowDirection: "up_better",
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

    const raceData = RaceData.create({
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Overall Indicator GP",
          track: {
            model: { entityId: "t1" },
            name: "Track 1",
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
            rank: 1,
            rankValue: 10,
            lastLapTime: 3.1,
            averageLapTime: 3.6,
            driver: { model: { entityId: "d1" }, name: "Leader Overall" },
          },
          {
            objectId: "rp2",
            rank: 2,
            rankValue: 9,
            lastLapTime: 4.4,
            averageLapTime: 3.9,
            driver: { model: { entityId: "d2" }, name: "Second Overall" },
          },
        ],
        currentHeat: {
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              driver: { objectId: "rp1" },
              laps: [{ lapTime: 3.2 }],
              averageLapTime: 3.2,
            } as any,
            {
              objectId: "hd2",
              laneIndex: 1,
              driver: { objectId: "rp2" },
              laps: [{ lapTime: 4.5 }],
              averageLapTime: 4.5,
            } as any,
          ],
        },
      },
    });

    await TestSetupHelper.mockRaceData(page, raceData);

    await page
      .locator("app-last-lap-indicator .last-lap-time-indicator.is-better")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator("app-last-lap-indicator .last-lap-time-indicator.is-worse")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    await page.mouse.move(0, 0);

    await expect(page.locator(".scalable-content")).toHaveScreenshot(
      "last-lap-indicator-widgets-overall-inverted.png",
      { maxDiffPixelRatio: 0.05, animations: "disabled" },
    );
  });

  test("should display preview indicator arrows in layout editor mode without race data", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.setupFileSystemMock(page, {});
    await TestSetupHelper.setupSettings(page, {
      columnEditorMinimized: true,
      columnEditorPositionX: 9999,
      columnEditorPositionY: 9999,
      layoutEditorMinimized: true,
      layoutEditorPositionX: 9999,
      layoutEditorPositionY: 9999,
      layoutEditorHelpShown: true,
      uiEditorHelpShown: true,
      racedayLayout: {
        baseWidth: 1600,
        baseHeight: 900,
        widgets: [
          {
            id: "w-preview-heat",
            widgetType: "last-lap-time-indicator",
            x: 460,
            y: 160,
            width: 240,
            height: 180,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              bindingMode: "lane",
              targetIndex: 0,
              showHeader: true,
              lastLapComparison: "personal_avg",
              lastLapArrowDirection: "up_better",
            },
          },
          {
            id: "w-preview-overall",
            widgetType: "overall-last-lap-time-indicator",
            x: 740,
            y: 160,
            width: 240,
            height: 180,
            zIndex: 10,
            scaleMode: "auto",
            customSettings: {
              bindingMode: "position",
              targetIndex: 0,
              showHeader: true,
              lastLapComparison: "overall_personal_avg",
              lastLapArrowDirection: "down_better",
            },
          },
        ],
      },
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor?edit=true"),
    );
    await page.locator(".layout-editor-content").waitFor({ state: "visible" });

    const firstIndicator = page.locator("app-last-lap-indicator").first();
    const secondIndicator = page.locator("app-last-lap-indicator").nth(1);
    await firstIndicator.waitFor({ state: "visible" });
    await secondIndicator.waitFor({ state: "visible" });

    const firstWrapper = page
      .locator(
        ".raceday-absolute-layout-root-wrapper > app-raceday-absolute-widget .widget-wrapper",
      )
      .first();
    const secondWrapper = page
      .locator(
        ".raceday-absolute-layout-root-wrapper > app-raceday-absolute-widget .widget-wrapper",
      )
      .nth(1);
    const box1 = (await firstWrapper.boundingBox())!;
    const box2 = (await secondWrapper.boundingBox())!;
    const minX = Math.max(0, Math.min(box1.x, box2.x) - 20);
    const minY = Math.max(0, Math.min(box1.y, box2.y) - 20);
    const maxX = Math.max(box1.x + box1.width, box2.x + box2.width) + 20;
    const maxY = Math.max(box1.y + box1.height, box2.y + box2.height) + 20;

    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot(
      "last-lap-indicator-editor-preview.png",
      {
        animations: "disabled",
        clip: {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        },
      },
    );
  });
});
