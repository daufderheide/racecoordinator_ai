import { expect, test } from "@playwright/test";
import { RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Raceday Start Sequence Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1920, height: 1080 });

    await page.waitForLoadState("networkidle");
  });

  test("should show 1 red and 4 dim lamps at start of 5s countdown", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    // Transition to STARTING state
    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 5.0,
      autoStartRemaining: 5.0,
    });

    const overlay = page.locator(".countdown-overlay");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator("img.start-lamp")
      .nth(4)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);

    // First lamp illuminates immediately at T=5.0s (1 red, 4 dim)
    await expect(page).toHaveScreenshot("start-sequence-5s-1-red.png");
  });

  test("should show 3 red lamps when countdown is at 2.5s", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    // Transition to STARTING state and tick down
    // At T=2.5, 5 - floor(2.5) = 5 - 2 = 3 lamps should be ON
    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 2.5,
      autoStartRemaining: 2.5,
    });

    const overlay = page.locator(".countdown-overlay");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator("img.start-lamp.on")
      .nth(2)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);
    await expect(page).toHaveScreenshot("start-sequence-3-red.png");
  });

  test("should show all green lamps when race starts", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    // Transition to STARTING then RACING
    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 0.1,
      autoStartRemaining: 0.1,
    });
    await TestSetupHelper.sendRaceState(page, RaceState.RACING);

    const overlay = page.locator(".countdown-overlay");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator("img.start-lamp.go")
      .nth(4)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);
    await expect(page).toHaveScreenshot("start-sequence-all-green.png");
  });

  test("should stay green if a late countdown message arrives after race start", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    // 1. Transition to STARTING then RACING
    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 0.1,
      autoStartRemaining: 0.1,
    });
    await TestSetupHelper.sendRaceState(page, RaceState.RACING);

    // 2. Wait a tiny bit, but less than 1s (overlay still visible)

    // 3. Send a late RACETIME message that would normally show red lamps if the state check wasn't there
    // For example, if we were back in STARTING at 2.5s
    await TestSetupHelper.sendRaceTime(page, {
      time: 2.5,
      autoStartRemaining: 2.5,
    });

    const overlay = page.locator(".countdown-overlay");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator("img.start-lamp.go")
      .nth(4)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);
    await expect(page).toHaveScreenshot(
      "start-sequence-stay-green-late-msg.png",
    );
  });

  test("should show 3 lamps (1 red and 2 dim) when start_time is set to 3s", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r-3s" },
          name: "Test Race",
          startTime: 3.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);
    // Ensure the app has processed the new race data before we trigger the state change

    // Transition to STARTING state
    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 3.0,
      autoStartRemaining: 3.0,
    });

    const overlay = page.locator(".countdown-overlay");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator("img.start-lamp")
      .nth(2)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);

    // Verify the visual state with exactly 3 lamps
    await expect(page).toHaveScreenshot("start-sequence-3-lamps-total.png");
  });

  test("should show 2 lamps (1 red and 1 dim) when resuming from pause with 2s restart duration", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r-restart-2s" },
          name: "Test Race",
          startTime: 5.0,
          restartTime: 2.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);
    // Ensure the app has processed the new race data before we trigger the state change

    // 1. Initial State: RACING
    await TestSetupHelper.sendRaceState(page, RaceState.RACING);

    // 2. PAUSE
    await TestSetupHelper.sendRaceState(page, RaceState.PAUSED);

    // 3. Resume -> STARTING
    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 2.0,
      autoStartRemaining: 2.0,
    });

    const overlay = page.locator(".countdown-overlay");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator("img.start-lamp")
      .nth(1)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);

    // Verify the visual state with exactly 2 lamps (restart_time = 2.0)
    await expect(page).toHaveScreenshot("start-sequence-restart-2-lamps.png");
  });

  const PORTRAIT_COUNTDOWN_WIDGET = {
    id: "widget-countdown",
    widgetType: "countdown",
    x: 0,
    y: 0,
    width: 1080,
    height: 1920,
    zIndex: 2000,
    scaleMode: "auto",
    customSettings: {
      orientation: "vertical",
      lampScale: 1.0,
      blurArea: "fullscreen",
      blurAmount: 50,
      lampSizingMode: "custom",
      previewLampCount: 5,
    },
  };

  test("should show vertical lamps in portrait mode with top lamp illuminated at 5s", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1080, height: 1920 });
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1080,
        baseHeight: 1920,
        scaleMode: "letterbox",
        aspectRatio: "9:16",
        widgets: [PORTRAIT_COUNTDOWN_WIDGET],
      },
    });
    await page.route("**/api/custom-ui", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            entity_id: "default_ui_layout_rc2",
            name: "Default Portrait UI",
            layoutJson: JSON.stringify({
              baseWidth: 1080,
              baseHeight: 1920,
              aspectRatio: "9:16",
              widgets: [PORTRAIT_COUNTDOWN_WIDGET],
            }),
          },
        ]),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r-portrait" },
          name: "Portrait Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 5.0,
      autoStartRemaining: 5.0,
    });

    const overlay = page.locator(".countdown-overlay.portrait");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator(".lamps-container.vertical img.start-lamp")
      .nth(4)
      .waitFor({ state: "attached" });
    await overlay
      .locator(".lamps-container.vertical img.start-lamp.on")
      .nth(0)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);

    await expect(page).toHaveScreenshot(
      "start-sequence-portrait-5s-initial.png",
    );
  });

  test("should show 3 red vertical lamps in portrait mode when countdown is at 2.5s", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1080, height: 1920 });
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1080,
        baseHeight: 1920,
        scaleMode: "letterbox",
        aspectRatio: "9:16",
        widgets: [PORTRAIT_COUNTDOWN_WIDGET],
      },
    });
    await page.route("**/api/custom-ui", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            entity_id: "default_ui_layout_rc2",
            name: "Default Portrait UI",
            layoutJson: JSON.stringify({
              baseWidth: 1080,
              baseHeight: 1920,
              aspectRatio: "9:16",
              widgets: [PORTRAIT_COUNTDOWN_WIDGET],
            }),
          },
        ]),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r-portrait" },
          name: "Portrait Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 2.5,
      autoStartRemaining: 2.5,
    });

    const overlay = page.locator(".countdown-overlay.portrait");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator(".lamps-container.vertical img.start-lamp.on")
      .nth(2)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);

    await expect(page).toHaveScreenshot("start-sequence-portrait-3-red.png");
  });

  test("should show all green vertical lamps when race starts in portrait mode", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1080, height: 1920 });
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1080,
        baseHeight: 1920,
        scaleMode: "letterbox",
        aspectRatio: "9:16",
        widgets: [PORTRAIT_COUNTDOWN_WIDGET],
      },
    });
    await page.route("**/api/custom-ui", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            entity_id: "default_ui_layout_rc2",
            name: "Default Portrait UI",
            layoutJson: JSON.stringify({
              baseWidth: 1080,
              baseHeight: 1920,
              aspectRatio: "9:16",
              widgets: [PORTRAIT_COUNTDOWN_WIDGET],
            }),
          },
        ]),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r-portrait" },
          name: "Portrait Test Race",
          startTime: 5.0,
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#333",
                foregroundColor: "#fff",
              },
            ],
          },
        },
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [{ laneIndex: 0, driver: { name: "Racer" } }],
        },
      },
    };
    await TestSetupHelper.mockRaceData(page, raceData);

    await TestSetupHelper.sendRaceState(page, RaceState.STARTING);
    await TestSetupHelper.sendRaceTime(page, {
      time: 0.1,
      autoStartRemaining: 0.1,
    });
    await TestSetupHelper.sendRaceState(page, RaceState.RACING);

    const overlay = page.locator(".countdown-overlay.portrait");
    await overlay.waitFor({ state: "visible" });
    await overlay
      .locator(".lamps-container.vertical img.start-lamp.go")
      .nth(4)
      .waitFor({ state: "attached" });
    await TestSetupHelper.waitForImagesLoaded(overlay);
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.hideElements(page, [
      ".raceday-grid-container",
      "app-raceday-absolute-widget:not(:has(app-raceday-countdown))",
    ]);

    await expect(page).toHaveScreenshot(
      "start-sequence-portrait-all-green.png",
    );
  });
});
