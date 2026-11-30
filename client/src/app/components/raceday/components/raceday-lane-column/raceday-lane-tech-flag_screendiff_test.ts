import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

// The race screen's tech flag item (#1262): the flags the server sent show on the lane.
test.describe("Raceday lane tech flag", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("shows the flag on the lane of a flagged racer", async ({ page }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayColumns: ["laneNumber", "driver.name", "lapCount"],
      columnLayouts: {
        laneNumber: { "center-center": "laneNumber" },
        "driver.name": {
          "center-center": "driver.name",
          "top-right": "techFlag",
        },
        lapCount: { "center-center": "lapCount" },
      },
      columnAnchors: {
        laneNumber: "center-center",
        "driver.name": "center-center",
        lapCount: "center-center",
      },
      columnWidths: { laneNumber: 70, "driver.name": 260, lapCount: 100 },
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const flagged = {
      objectId: "rp1",
      driver: { model: { entityId: "d1" }, name: "Alice" },
      techFlags: [
        {
          rule: "top_group",
          value: 5.6,
          unit: "percent",
          laps: 2.69,
          other: 2,
        },
      ],
    };
    const clean = {
      objectId: "rp2",
      driver: { model: { entityId: "d2" }, name: "Bob" },
    };
    const lane = (objectId: string, bg: string, fg: string) => ({
      objectId,
      length: 10,
      backgroundColor: bg,
      foregroundColor: fg,
    });
    await TestSetupHelper.mockRaceData(page, {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Tech Flag Race",
          track: {
            model: { entityId: "t1" },
            lanes: [
              lane("l1", "#ef4444", "#ffffff"),
              lane("l2", "#3b82f6", "#ffffff"),
            ],
          },
        },
        drivers: [flagged, clean],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            { objectId: "hd1", laneIndex: 0, lapCount: 33, driver: flagged },
            { objectId: "hd2", laneIndex: 1, lapCount: 30, driver: clean },
          ],
        },
      },
    });

    await expect(page.locator('[data-testid="lane-tech-flag"]')).toHaveCount(
      1,
    );
    const laneView = page.locator(
      ".raceday-grid-container, app-raceday-lane-view",
    );
    await page.mouse.move(0, 0);
    await expect(laneView.first()).toHaveScreenshot(
      "raceday-lane-tech-flag.png",
      { maxDiffPixelRatio: 0.05 },
    );
  });
});
