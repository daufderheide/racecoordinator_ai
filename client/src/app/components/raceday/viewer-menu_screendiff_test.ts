import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Viewer Race Director Menu", () => {
  test.beforeEach(async ({ page }) => {
    // 1. Setup standard mocks
    await TestSetupHelper.setupStandardMocks(page);

    // 2. Fulfill Role API to return VIEWER (overriding the one in setupStandardMocks)
    await page.route("**/api/auth/role", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ role: "VIEWER" }),
      });
    });
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.waitForLoadState("networkidle");

    await TestSetupHelper.setupSettings(page, {
      racedayColumns: ["driver.name_driver.nickname", "lapCount"],
      columnLayouts: {
        "driver.name_driver.nickname": {
          TopCenter: "driver.name",
          BottomCenter: "driver.nickname",
        },
        lapCount: { CenterCenter: "lapCount" },
      },
      columnAnchors: {
        "driver.name_driver.nickname": "Center",
        lapCount: "Center",
      },
      columnWidths: {
        "driver.name_driver.nickname": 200,
        lapCount: 100,
      },
    });
  });

  test("should display disabled race director menu with login option for viewer", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await expect(page.locator(".scalable-content")).toBeVisible();

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Viewer GP",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                length: 10,
                backgroundColor: "#550000",
                foregroundColor: "#ffffff",
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            driver: {
              model: { entityId: "d1" },
              name: "Driver 1",
            },
          },
        ],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              driver: {
                objectId: "rp1",
                driver: {
                  model: { entityId: "d1" },
                  name: "Driver 1",
                },
              },
            },
          ],
        },
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);
    await page
      .locator(".raceday-lane-column-card, .table-row, .raceday-grid-container")
      .first()
      .waitFor({ state: "visible" });

    // 1. Open the Race Director menu dropdown (the second top-level menu button)
    const raceDirectorMenuButton = page.locator(".menu-button-top").nth(1);
    await expect(raceDirectorMenuButton).toBeVisible();
    await raceDirectorMenuButton.dispatchEvent("click");

    // 2. Wait for the menu dropdown to be visible
    const dropdown = page.locator(".menu-dropdown").first();
    await expect(dropdown).toBeVisible();

    // 3. Take a screenshot of the menu bar and dropdown only
    const menuBar = page.locator("app-raceday-menu-bar");
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-menu-bar))",
    ]);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      menuBar,
      dropdown,
    ]);
    await expect(page).toHaveScreenshot("raceday-viewer-menu.png", {
      clip,
      animations: "disabled",
    });
  });

  test("should display disabled save option in Home menu for viewer", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await expect(page.locator(".scalable-content")).toBeVisible();

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Viewer GP",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                length: 10,
                backgroundColor: "#550000",
                foregroundColor: "#ffffff",
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            driver: {
              model: { entityId: "d1" },
              name: "Driver 1",
            },
          },
        ],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              driver: {
                objectId: "rp1",
                driver: {
                  model: { entityId: "d1" },
                  name: "Driver 1",
                },
              },
            },
          ],
        },
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);
    await page
      .locator(".raceday-lane-column-card, .table-row, .raceday-grid-container")
      .first()
      .waitFor({ state: "visible" });

    // 1. Open the Home menu dropdown (the first top-level menu button)
    const fileMenuButton = page.locator(".menu-button-top").first();
    await expect(fileMenuButton).toBeVisible();
    await fileMenuButton.dispatchEvent("click");

    // 2. Wait for the menu dropdown to be visible
    const dropdown = page.locator(".menu-dropdown").first();
    await expect(dropdown).toBeVisible();

    // 3. Take a screenshot of the menu bar and dropdown only
    const menuBar = page.locator("app-raceday-menu-bar");
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-menu-bar))",
    ]);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      menuBar,
      dropdown,
    ]);
    await expect(page).toHaveScreenshot("raceday-viewer-home-menu.png", {
      clip,
      animations: "disabled",
    });
  });

  test("should display localization submenu in Settings menu and open it", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await expect(page.locator(".scalable-content")).toBeVisible();

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Viewer GP",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                length: 10,
                backgroundColor: "#550000",
                foregroundColor: "#ffffff",
              },
            ],
          },
        },
        drivers: [],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [],
        },
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    // 1. Open the Settings menu dropdown
    const optionsMenuButton = page.locator("#options-menu-button");
    await expect(optionsMenuButton).toBeVisible();
    await optionsMenuButton.dispatchEvent("click");

    // 2. Wait for the menu dropdown to be visible
    const dropdown = page.locator(".menu-dropdown").first();
    await expect(dropdown).toBeVisible();

    // 3. Click the localization menu item to open submenu
    const locItem = page.locator('[data-testid="menu-item-localization"]');
    await expect(locItem).toBeVisible();
    await locItem.click();

    // 4. Expect submenu to be visible
    const submenu = page.locator('[data-testid="submenu-localization"]');
    await expect(submenu).toBeVisible();

    // 5. Take a screenshot of the menu bar, dropdown, and localization submenu
    const menuBar = page.locator("app-raceday-menu-bar");
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-menu-bar))",
    ]);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      menuBar,
      dropdown,
      submenu,
    ]);
    await expect(page).toHaveScreenshot("raceday-localization-submenu.png", {
      clip,
      animations: "disabled",
    });
  });
});
