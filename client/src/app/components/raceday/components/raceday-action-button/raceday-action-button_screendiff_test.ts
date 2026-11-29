import { expect, test } from "@playwright/test";
import { RaceFlag, RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Raceday Action Button Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });

    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        widgets: [
          {
            id: "w1",
            widgetType: "action-start-resume",
            x: 100,
            y: 100,
            width: 170,
            height: 80,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
          {
            id: "w2",
            widgetType: "action-pause",
            x: 300,
            y: 100,
            width: 170,
            height: 80,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
          {
            id: "w3",
            widgetType: "action-next-heat",
            x: 500,
            y: 100,
            width: 170,
            height: 80,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
          {
            id: "w4",
            widgetType: "action-restart-heat",
            x: 700,
            y: 100,
            width: 170,
            height: 80,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
        ],
      },
    });
  });

  test("should display the Racing Yellow caution on Race Day", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();
    await TestSetupHelper.sendRaceState(page, RaceState.RACING_YELLOW);
    await TestSetupHelper.sendRaceFlag(page, RaceFlag.CAUTION);
    await TestSetupHelper.sendRaceTime(page, { time: 32 });
    await expect(page.locator(".racing-yellow-banner")).toHaveScreenshot(
      "raceday-racing-yellow.png",
    );
  });

  test("should count down to green at the end of a Racing Yellow", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();
    await TestSetupHelper.sendRaceState(page, RaceState.RACING_YELLOW_RESTART);
    await TestSetupHelper.sendRaceFlag(page, RaceFlag.CAUTION);
    await TestSetupHelper.sendRaceTime(page, {
      time: 32,
      racingYellowRestartRemaining: 2.4,
    });
    await expect(page.getByTestId("racing-yellow-green-in")).toHaveText(
      /Green in 3/,
    );
    await expect(page.locator(".racing-yellow-banner")).toHaveScreenshot(
      "raceday-racing-yellow-restart.png",
    );
  });

  test("should display action buttons correctly based on race state", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await page.locator(".dashboard-wrapper").waitFor();

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [{ objectId: "l1", length: 10 }],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            driver: {
              model: { entityId: "d1" },
              name: "Apex Hunter",
              nickname: "Apex",
            },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            heatDrivers: [
              {
                objectId: "hd1",
                driver: {
                  model: { entityId: "d1" },
                  name: "Apex Hunter",
                  nickname: "Apex",
                },
                laneIndex: 0,
              },
            ],
          },
        ],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              driver: {
                model: { entityId: "d1" },
                name: "Apex Hunter",
                nickname: "Apex",
              },
              laneIndex: 0,
            },
          ],
        },
      },
      raceTime: {
        time: 15.0,
        heatTime: 15.0,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    const dashboard = page.locator(".dashboard-wrapper");
    await expect(dashboard).toHaveScreenshot("raceday-action-buttons.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display action back button widget", async ({ page }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        widgets: [
          {
            id: "w-back",
            widgetType: "action-back",
            x: 50,
            y: 50,
            width: 36,
            height: 36,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
        ],
      },
    });

    await page.addInitScript(() => {
      window.history.replaceState({ appHistoryIndex: 1 }, "");
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await page.locator(".dashboard-wrapper").waitFor();
    const backBtn = page.locator("app-raceday-action-button button");
    await backBtn.waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);

    await expect(backBtn).toHaveScreenshot("raceday-action-back-button.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display action back button widget hovered", async ({ page }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        widgets: [
          {
            id: "w-back",
            widgetType: "action-back",
            x: 50,
            y: 50,
            width: 36,
            height: 36,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
        ],
      },
    });

    await page.addInitScript(() => {
      window.history.replaceState({ appHistoryIndex: 1 }, "");
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await page.locator(".dashboard-wrapper").waitFor();
    const backBtn = page.locator("app-raceday-action-button button");
    await backBtn.waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    await backBtn.hover();

    await expect(backBtn).toHaveScreenshot(
      "raceday-action-back-button-hover.png",
      {
        maxDiffPixelRatio: 0.05,
      },
    );
  });

  test("should display action back button widget disabled", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        widgets: [
          {
            id: "w-back",
            widgetType: "action-back",
            x: 50,
            y: 50,
            width: 36,
            height: 36,
            scaleMode: "auto",
            customSettings: { backgroundColor: "", fontSize: 24 },
          },
        ],
      },
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await page.locator(".dashboard-wrapper").waitFor();
    const backBtn = page.locator("app-raceday-action-button button");
    await backBtn.waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);

    await expect(backBtn).toHaveScreenshot(
      "raceday-action-back-button-disabled.png",
      {
        maxDiffPixelRatio: 0.05,
      },
    );
  });
});

// https://github.com/daufderheide/racecoordinator_ai/issues/679
test.describe("Raceday Race Again Action Button Visuals", () => {
  const raceAgainLayout = {
    racedayLayout: {
      widgets: [
        {
          id: "w-race-again",
          widgetType: "action-race-again",
          x: 100,
          y: 100,
          width: 220,
          height: 80,
          scaleMode: "auto",
          customSettings: { backgroundColor: "", fontSize: 24 },
        },
      ],
    },
  };
  const raceData = (event?: { index: number; total: number }) => ({
    race: {
      race: {
        model: { entityId: "r1" },
        name: "Screendiff Race",
        track: {
          model: { entityId: "t1" },
          name: "Test Track",
          lanes: [{ objectId: "l1", length: 10 }],
        },
      },
      ...(event
        ? {
            isEvent: true,
            eventName: "Club Event",
            currentEventRaceIndex: event.index,
            totalEventRaces: event.total,
          }
        : {}),
    },
  });

  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
    await TestSetupHelper.setupSettings(page, raceAgainLayout);
  });

  test("should display the Race Again button enabled once the race is over", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();
    await TestSetupHelper.mockRaceData(page, raceData());
    await TestSetupHelper.sendRaceState(page, RaceState.RACE_OVER);

    const button = page.locator("app-raceday-action-button button");
    await expect(button).toBeEnabled();
    await expect(button).toHaveScreenshot(
      "raceday-action-race-again-enabled.png",
    );
  });

  test("should display the Race Again button disabled before the last race of an event", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();
    await TestSetupHelper.mockRaceData(page, raceData({ index: 0, total: 3 }));
    await TestSetupHelper.sendRaceState(page, RaceState.RACE_OVER);

    const button = page.locator("app-raceday-action-button button");
    await expect(button).toBeDisabled();
    await expect(button).toHaveScreenshot(
      "raceday-action-race-again-disabled-mid-event.png",
    );
  });
});
