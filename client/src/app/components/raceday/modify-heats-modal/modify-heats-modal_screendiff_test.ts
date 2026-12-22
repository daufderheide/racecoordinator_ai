import { expect, Page, test } from "@playwright/test";
import { DefaultRacedayHarnessE2e } from "@app/components/raceday/testing/default-raceday.harness.e2e";
import { RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { ModifyHeatsModalHarnessE2e } from "./testing/modify-heats-modal.harness.e2e";

test.describe("Modify Heats Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);

    await page.setViewportSize({ width: 1600, height: 900 });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    await page.locator(".dashboard-wrapper").waitFor();
  });

  test("should show initial state with available and racing drivers, along with a few heats V2", async ({
    page,
  }) => {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    // Use correct protobuf field names (IRaceData -> IRace -> IRaceModel, ITrackModel, etc.)
    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#00ff00",
                foregroundColor: "#000000",
                length: 10,
              },
              {
                objectId: "l3",
                backgroundColor: "#0000ff",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l4",
                backgroundColor: "#ffff00",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d3" }, name: "Charlie" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d4" }, name: "Dave" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            heatDrivers: [
              { objectId: "hd1", driverId: "rp1", driver: { objectId: "rp1" } },
              { objectId: "hd2", driverId: "rp2", driver: { objectId: "rp2" } },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            heatDrivers: [],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    // Track API responses for debugging
    const apiResponses: string[] = [];
    page.on("response", async (resp) => {
      const url = resp.url();
      if (url.includes("/api/")) {
        const status = resp.status();
        let body = "";
        try {
          body = (await resp.text()).substring(0, 100);
        } catch {
          body = "BODY_ERROR";
        }
        apiResponses.push(`${url} -> ${status}: ${body}`);
      }
    });

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    // CRITICAL: Wait for localization to be applied to the newly opened modal
    await TestSetupHelper.waitForLocalization(page);

    // Wait for data to settle
    await page
      .locator("#database-drivers .driver-item")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    // Wait for Charlie to be visible in the racing pool
    await page
      .locator('#driver-pool .driver-item:has-text("Charlie")')
      .waitFor({ state: "visible", timeout: 15000 });

    await modalHarness.waitForLoaderToBeHidden();
    await expect(page).toHaveScreenshot("modify-heats-initial-state.png");
  });

  test("should show step-up race with step-up pool, step badges, and boundary controls", async ({
    page,
  }) => {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1", stepUp: 2 },
          name: "Step-Up Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#00ff00",
                foregroundColor: "#000000",
                length: 10,
              },
              {
                objectId: "l3",
                backgroundColor: "#0000ff",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l4",
                backgroundColor: "#ffff00",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Driver 1" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d2" }, name: "Driver 2" },
          },
          {
            objectId: "rp3",
            seed: 3,
            driver: { model: { entityId: "d3" }, name: "Driver 3" },
          },
          {
            objectId: "rp4",
            seed: 4,
            driver: { model: { entityId: "d4" }, name: "Driver 4" },
          },
          {
            objectId: "rp5",
            seed: 5,
            driver: { model: { entityId: "d5" }, name: "Driver 5" },
          },
          {
            objectId: "rp6",
            seed: 6,
            driver: { model: { entityId: "d6" }, name: "Driver 6" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            step: 1,
            isStepUpBoundary: false,
            heatDrivers: [
              {
                objectId: "hd1",
                laneIndex: 0,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
              {
                objectId: "hd2",
                laneIndex: 1,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd3",
                laneIndex: 2,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
              {
                objectId: "hd4",
                laneIndex: 3,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            step: 1,
            isStepUpBoundary: true,
            heatDrivers: [
              {
                objectId: "hd5",
                laneIndex: 0,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
              {
                objectId: "hd6",
                laneIndex: 1,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
              {
                objectId: "hd7",
                laneIndex: 2,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd8",
                laneIndex: 3,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
            ],
          },
          {
            objectId: "h3",
            heatNumber: 3,
            step: 2,
            isStepUpBoundary: true,
            heatDrivers: [
              {
                objectId: "hd9",
                laneIndex: 0,
                driverId: "rp5",
                driver: { objectId: "rp5" },
              },
              {
                objectId: "hd10",
                laneIndex: 1,
                driverId: "rp6",
                driver: { objectId: "rp6" },
              },
              {
                objectId: "hd11",
                laneIndex: 2,
                driver: {
                  objectId: "STEP_UP_0",
                  isStepUp: true,
                  stepUpIndex: 1,
                },
              },
              {
                objectId: "hd12",
                laneIndex: 3,
                driver: {
                  objectId: "STEP_UP_1",
                  isStepUp: true,
                  stepUpIndex: 2,
                },
              },
            ],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    await page
      .locator("#step-up-pool")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot("modify-heats-step-up.png");
  });

  async function setupGroupStepUpModal(page: Page) {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: {
            entityId: "r1",
          },
          name: "Group Step-Up Race",
          stepUp: 2,
          groupOptions: {
            enabled: true,
            maxGroups: 2,
          },
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#00ff00",
                foregroundColor: "#000000",
                length: 10,
              },
              {
                objectId: "l3",
                backgroundColor: "#0000ff",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l4",
                backgroundColor: "#ffff00",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Driver 1" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d2" }, name: "Driver 2" },
          },
          {
            objectId: "rp3",
            seed: 3,
            driver: { model: { entityId: "d3" }, name: "Driver 3" },
          },
          {
            objectId: "rp4",
            seed: 4,
            driver: { model: { entityId: "d4" }, name: "Driver 4" },
          },
          {
            objectId: "rp5",
            seed: 5,
            driver: { model: { entityId: "d5" }, name: "Driver 5" },
          },
          {
            objectId: "rp6",
            seed: 6,
            driver: { model: { entityId: "d6" }, name: "Driver 6" },
          },
          {
            objectId: "rp7",
            seed: 7,
            driver: { model: { entityId: "d7" }, name: "Driver 7" },
          },
          {
            objectId: "rp8",
            seed: 8,
            driver: { model: { entityId: "d8" }, name: "Driver 8" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            group: 0,
            step: 1,
            isStepUpBoundary: true,
            heatDrivers: [
              {
                objectId: "hd1",
                laneIndex: 0,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
              {
                objectId: "hd2",
                laneIndex: 1,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd3",
                laneIndex: 2,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
              {
                objectId: "hd4",
                laneIndex: 3,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            group: 1,
            step: 1,
            isStepUpBoundary: true,
            heatDrivers: [
              {
                objectId: "hd5",
                laneIndex: 0,
                driverId: "rp5",
                driver: { objectId: "rp5" },
              },
              {
                objectId: "hd6",
                laneIndex: 1,
                driverId: "rp6",
                driver: { objectId: "rp6" },
              },
              {
                objectId: "hd7",
                laneIndex: 2,
                driverId: "rp7",
                driver: { objectId: "rp7" },
              },
              {
                objectId: "hd8",
                laneIndex: 3,
                driverId: "rp8",
                driver: { objectId: "rp8" },
              },
            ],
          },
          {
            objectId: "h3",
            heatNumber: 3,
            group: 0,
            step: 2,
            isStepUpBoundary: true,
            heatDrivers: [
              {
                objectId: "hd9",
                laneIndex: 0,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
              {
                objectId: "hd10",
                laneIndex: 1,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd11",
                laneIndex: 2,
                driver: {
                  objectId: "STEP_UP_0",
                  isStepUp: true,
                  stepUpIndex: 1,
                },
              },
              {
                objectId: "hd12",
                laneIndex: 3,
                driver: {
                  objectId: "STEP_UP_1",
                  isStepUp: true,
                  stepUpIndex: 2,
                },
              },
            ],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    await page
      .locator("#step-up-pool")
      .waitFor({ state: "visible", timeout: 15000 });

    return { modalHarness };
  }

  test("should show group step-up race with group selectors, step badges, and boundary controls", async ({
    page,
  }) => {
    await setupGroupStepUpModal(page);
    await expect(page).toHaveScreenshot("modify-heats-group-step-up.png");
  });

  test("should show group filter active with only heats from selected group displayed", async ({
    page,
  }) => {
    const { modalHarness } = await setupGroupStepUpModal(page);

    await modalHarness.selectGroupFilter(0);

    // Wait for the tab to be active and filtered out heat (Heat 2) to detach
    await page
      .locator(".group-filter-section .filter-tab.active:has-text('Group 1')")
      .waitFor({ state: "visible" });
    await page
      .locator('.heat-card:has-text("Heat 2")')
      .waitFor({ state: "detached" });

    await expect(page).toHaveScreenshot("modify-heats-group-filter-active.png");
  });

  test("should show step-up filter active with only heats from selected step displayed", async ({
    page,
  }) => {
    const { modalHarness } = await setupGroupStepUpModal(page);

    await modalHarness.selectStepFilter(2);

    // Wait for the tab to be active and filtered out heats (Heat 1 and Heat 2) to detach
    await page
      .locator(".step-filter-section .filter-tab.active:has-text('Step 2')")
      .waitFor({ state: "visible" });
    await page
      .locator('.heat-card:has-text("Heat 1")')
      .waitFor({ state: "detached" });
    await page
      .locator('.heat-card:has-text("Heat 2")')
      .waitFor({ state: "detached" });

    await expect(page).toHaveScreenshot("modify-heats-step-filter-active.png");
  });

  test("should show empty filter state when no heats match the active filters", async ({
    page,
  }) => {
    const { modalHarness } = await setupGroupStepUpModal(page);

    await modalHarness.selectGroupFilter(1);
    await page
      .locator(".group-filter-section .filter-tab.active:has-text('Group 2')")
      .waitFor({ state: "visible" });

    await modalHarness.selectStepFilter(2);
    await page
      .locator(".step-filter-section .filter-tab.active:has-text('Step 2')")
      .waitFor({ state: "visible" });

    await page.locator(".empty-filter-state").waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot("modify-heats-empty-filter-state.png");
  });

  test("should show when three heats have been started and cannot be edited, along with an editable heat", async ({
    page,
  }) => {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Started Heats Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#00ff00",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Alice" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d2" }, name: "Bob" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            started: true,
            heatDrivers: [
              { objectId: "hd1", driverId: "rp1", driver: { objectId: "rp1" } },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            started: true,
            heatDrivers: [
              { objectId: "hd2", driverId: "rp2", driver: { objectId: "rp2" } },
            ],
          },
          {
            objectId: "h3",
            heatNumber: 3,
            heatDrivers: [],
          },
          {
            objectId: "h4",
            heatNumber: 4,
            heatDrivers: [],
          },
        ],
        currentHeat: { objectId: "h3", heatNumber: 3 },
        state: RaceState.PAUSED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    // CRITICAL: Wait for localization to be applied to the newly opened modal
    await TestSetupHelper.waitForLocalization(page);

    await page.waitForFunction(
      async () => {
        const overlays = document.querySelectorAll(".locked-overlay");
        return overlays.length === 3;
      },
      { timeout: 15000 },
    );

    await modalHarness.waitForLoaderToBeHidden();
    await expect(page).toHaveScreenshot("modify-heats-started-state.png");
  });

  async function setupUndoRedoTest(page: any) {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Undo/Redo Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Alice" },
          },
        ],
        heats: [{ objectId: "h1", heatNumber: 1, heatDrivers: [] }],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    // CRITICAL: Wait for modal localization
    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    const firstHeatCard = page.locator(".heat-card").first();

    return { modalHarness, firstHeatCard };
  }

  test("should show state after moving a driver to a heat", async ({
    page,
  }) => {
    const { modalHarness, firstHeatCard } = await setupUndoRedoTest(page);

    // Move Alice to Heat 1
    await modalHarness.dragDriverToHeat("Alice", 0);

    // Wait for Alice (The Rocket) to be in heat
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "visible" });

    // Screenshot after move
    await modalHarness.waitForLoaderToBeHidden();
    await expect(page).toHaveScreenshot("modify-heats-after-move.png");
  });

  test("should show state after undoing a driver move", async ({ page }) => {
    const { modalHarness, firstHeatCard } = await setupUndoRedoTest(page);

    // Move Alice to Heat 1
    await modalHarness.dragDriverToHeat("Alice", 0);
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "visible" });

    // Undo
    await modalHarness.clickUndo();

    // Wait for Alice (The Rocket) to NOT be in heat anymore
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "hidden" });

    // Screenshot after undo
    await modalHarness.waitForLoaderToBeHidden();
    await expect(page).toHaveScreenshot("modify-heats-after-undo.png");
  });

  test("should show state after redoing a driver move", async ({ page }) => {
    const { modalHarness, firstHeatCard } = await setupUndoRedoTest(page);

    // Move Alice to Heat 1
    await modalHarness.dragDriverToHeat("Alice", 0);
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "visible" });

    // Undo
    await modalHarness.clickUndo();
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "hidden" });

    // Redo
    await modalHarness.clickRedo();

    // Wait for Alice (The Rocket) to be in heat again
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "visible" });

    // Screenshot after redo
    await modalHarness.waitForLoaderToBeHidden();
    await expect(page).toHaveScreenshot("modify-heats-after-redo.png");
  });

  test("should show collapsed available list with scrollbar in racing drivers list when there are many drivers", async ({
    page,
  }) => {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    // Create 20 drivers to ensure the list is long enough to show a scrollbar
    const drivers = Array.from({ length: 20 }, (_, i) => ({
      objectId: `rp${i + 1}`,
      seed: i + 1,
      driver: {
        model: { entityId: `d_racer_${i + 1}` },
        name: `Racer ${i + 1}`,
      },
    }));

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Screendiff Scrollbar Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#00ff00",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: drivers,
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            heatDrivers: [],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    // CRITICAL: Wait for localization to be applied to the newly opened modal
    await TestSetupHelper.waitForLocalization(page);

    // Wait for the first and last Racer to be visible in the racing pool to ensure the list is fully loaded
    await page
      .locator('#driver-pool .driver-item:has-text("Racer 1")')
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator('#driver-pool .driver-item:has-text("Racer 20")')
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    // Collapse the available drivers section by clicking its header title container (second pool section)
    const availableHeader = page
      .locator(".driver-pool-section")
      .nth(1)
      .locator(".header-title-container");
    await availableHeader.click();

    // Wait for the collapsed class to be applied to the second section
    await page
      .locator(".driver-pool-section.collapsed")
      .waitFor({ state: "visible", timeout: 5000 });

    // Wait for loader to be hidden
    await modalHarness.waitForLoaderToBeHidden();

    // Capture screenshot for visual validation
    await expect(page).toHaveScreenshot(
      "modify-heats-collapsed-available-list.png",
    );
  });

  test("should show team name and team driver selector", async ({ page }) => {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Team Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d3" }, name: "Charlie" },
            team: {
              name: "The Dream Team",
              driverIds: ["d3", "d4"],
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
                laneIndex: 0,
                driverId: "rp1",
                driver: {
                  objectId: "rp1",
                  seed: 1,
                  driver: { model: { entityId: "d3" }, name: "Charlie" },
                  team: {
                    name: "The Dream Team",
                    driverIds: ["d3", "d4"],
                  },
                },
                lapsWithDetails: [
                  { time: 10, driverId: "d3" },
                  { time: 12, driverId: "d3" },
                ],
              },
            ],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    // Just capture the screen showing the team layout and chevron.
    await expect(page).toHaveScreenshot("modify-heats-team-selector.png");
  });

  test("should show zoomed in state when zoom in is clicked", async ({
    page,
  }) => {
    const { modalHarness } = await setupUndoRedoTest(page);

    // Click the zoom in icon (the second .zoom-icon in the DOM)
    const zoomInBtn = page.locator('.zoom-icon:has-text("zoom_in")');
    await zoomInBtn.click();
    await zoomInBtn.click();
    await zoomInBtn.click();
    await zoomInBtn.click();
    await zoomInBtn.click(); // Max zoom (150%)

    await modalHarness.waitForLoaderToBeHidden();

    await expect(page).toHaveScreenshot("modify-heats-zoomed-in.png");
  });

  test("should show multiple highlighted drivers across heats with high contrast and spotlight focus", async ({
    page,
  }) => {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Highlight Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ff0000",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#ffffff",
                foregroundColor: "#000000",
                length: 10,
              },
              {
                objectId: "l3",
                backgroundColor: "#0000ff",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l4",
                backgroundColor: "#ffff00",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Alice" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d2" }, name: "Bob" },
          },
          {
            objectId: "rp3",
            seed: 3,
            driver: { model: { entityId: "d3" }, name: "Charlie" },
          },
          {
            objectId: "rp4",
            seed: 4,
            driver: { model: { entityId: "d4" }, name: "Dave" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            heatDrivers: [
              {
                objectId: "hd1",
                laneIndex: 0,
                driverId: "rp1",
                driver: {
                  objectId: "rp1",
                  seed: 1,
                  driver: { model: { entityId: "d1" }, name: "Alice" },
                },
              },
              {
                objectId: "hd2",
                laneIndex: 1,
                driverId: "rp2",
                driver: {
                  objectId: "rp2",
                  seed: 2,
                  driver: { model: { entityId: "d2" }, name: "Bob" },
                },
              },
              {
                objectId: "hd3",
                laneIndex: 3,
                driverId: "rp4",
                driver: {
                  objectId: "rp4",
                  seed: 4,
                  driver: { model: { entityId: "d4" }, name: "Dave" },
                },
              },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            heatDrivers: [
              {
                objectId: "hd4",
                laneIndex: 0,
                driverId: "rp3",
                driver: {
                  objectId: "rp3",
                  seed: 3,
                  driver: { model: { entityId: "d3" }, name: "Charlie" },
                },
              },
              {
                objectId: "hd5",
                laneIndex: 2,
                driverId: "rp1",
                driver: {
                  objectId: "rp1",
                  seed: 1,
                  driver: { model: { entityId: "d1" }, name: "Alice" },
                },
              },
            ],
          },
          {
            objectId: "h3",
            heatNumber: 3,
            heatDrivers: [
              {
                objectId: "hd6",
                laneIndex: 0,
                driverId: "rp4",
                driver: {
                  objectId: "rp4",
                  seed: 4,
                  driver: { model: { entityId: "d4" }, name: "Dave" },
                },
              },
              {
                objectId: "hd7",
                laneIndex: 1,
                driverId: "rp2",
                driver: {
                  objectId: "rp2",
                  seed: 2,
                  driver: { model: { entityId: "d2" }, name: "Bob" },
                },
              },
            ],
          },
          {
            objectId: "h4",
            heatNumber: 4,
            heatDrivers: [
              {
                objectId: "hd8",
                laneIndex: 0,
                driverId: "rp3",
                driver: {
                  objectId: "rp3",
                  seed: 3,
                  driver: { model: { entityId: "d3" }, name: "Charlie" },
                },
              },
              {
                objectId: "hd9",
                laneIndex: 3,
                driverId: "rp4",
                driver: {
                  objectId: "rp4",
                  seed: 4,
                  driver: { model: { entityId: "d4" }, name: "Dave" },
                },
              },
            ],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);

    // Wait for Alice to be visible in the racing pool
    await page
      .locator('#driver-pool .driver-item:has-text("Alice")')
      .waitFor({ state: "visible", timeout: 15000 });

    // Select/highlight the first driver ("Alice")
    await page
      .locator(
        '#driver-pool .driver-item:has-text("Alice") .clickable-driver-name',
      )
      .click();

    // Select/highlight the second driver ("Bob")
    await page
      .locator(
        '#driver-pool .driver-item:has-text("Bob") .clickable-driver-name',
      )
      .click();

    // Wait for driver highlight chips to appear in the pool
    await page
      .locator(
        // The heat grid marks a followed driver with a dot by the name.
        '#driver-pool .driver-item:has-text("Alice") .driver-highlight-badge',
      )
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator(
        // The heat grid marks a followed driver with a dot by the name.
        '#driver-pool .driver-item:has-text("Bob") .driver-highlight-badge',
      )
      .waitFor({ state: "visible", timeout: 5000 });

    await modalHarness.waitForLoaderToBeHidden();

    await expect(page).toHaveScreenshot("modify-heats-highlighted-drivers.png");
  });

  async function setupLaneCheckTest(page: any, isEqual: boolean) {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = isEqual
      ? {
          race: {
            race: {
              model: { entityId: "r1" },
              name: "Lane Equality Equal Race",
              track: {
                model: { entityId: "t1" },
                name: "Test Track",
                lanes: [
                  {
                    objectId: "l1",
                    backgroundColor: "#ff0000",
                    foregroundColor: "#ffffff",
                    length: 10,
                  },
                  {
                    objectId: "l2",
                    backgroundColor: "#00ff00",
                    foregroundColor: "#000000",
                    length: 10,
                  },
                ],
              },
            },
            drivers: [
              {
                objectId: "rp1",
                seed: 1,
                driver: { model: { entityId: "d1" }, name: "Alice" },
              },
              {
                objectId: "rp2",
                seed: 2,
                driver: { model: { entityId: "d2" }, name: "Bob" },
              },
            ],
            heats: [
              {
                objectId: "h1",
                heatNumber: 1,
                heatDrivers: [
                  {
                    objectId: "hd1",
                    laneIndex: 0,
                    driverId: "rp1",
                    driver: { objectId: "rp1" },
                  },
                  {
                    objectId: "hd2",
                    laneIndex: 1,
                    driverId: "rp2",
                    driver: { objectId: "rp2" },
                  },
                ],
              },
              {
                objectId: "h2",
                heatNumber: 2,
                heatDrivers: [
                  {
                    objectId: "hd3",
                    laneIndex: 0,
                    driverId: "rp2",
                    driver: { objectId: "rp2" },
                  },
                  {
                    objectId: "hd4",
                    laneIndex: 1,
                    driverId: "rp1",
                    driver: { objectId: "rp1" },
                  },
                ],
              },
            ],
            currentHeat: { objectId: "h1", heatNumber: 1 },
            state: RaceState.NOT_STARTED,
          },
        }
      : {
          race: {
            race: {
              model: { entityId: "r1" },
              name: "Lane Equality Unequal Race",
              track: {
                model: { entityId: "t1" },
                name: "Test Track",
                lanes: [
                  {
                    objectId: "l1",
                    backgroundColor: "#ff0000",
                    foregroundColor: "#ffffff",
                    length: 10,
                  },
                  {
                    objectId: "l2",
                    backgroundColor: "#00ff00",
                    foregroundColor: "#000000",
                    length: 10,
                  },
                ],
              },
            },
            drivers: [
              {
                objectId: "rp1",
                seed: 1,
                driver: { model: { entityId: "d1" }, name: "Alice" },
              },
              {
                objectId: "rp2",
                seed: 2,
                driver: { model: { entityId: "d2" }, name: "Bob" },
              },
              {
                objectId: "rp3",
                seed: 3,
                driver: { model: { entityId: "d3" }, name: "Charlie" },
              },
            ],
            heats: [
              {
                objectId: "h1",
                heatNumber: 1,
                heatDrivers: [
                  {
                    objectId: "hd1",
                    laneIndex: 0,
                    driverId: "rp2",
                    driver: { objectId: "rp2" },
                  },
                  {
                    objectId: "hd2",
                    laneIndex: 1,
                    driverId: "rp3",
                    driver: { objectId: "rp3" },
                  },
                ],
              },
              {
                objectId: "h2",
                heatNumber: 2,
                heatDrivers: [
                  {
                    objectId: "hd3",
                    laneIndex: 0,
                    driverId: "rp3",
                    driver: { objectId: "rp3" },
                  },
                  {
                    objectId: "hd4",
                    laneIndex: 1,
                    driverId: "rp2",
                    driver: { objectId: "rp2" },
                  },
                ],
              },
            ],
            currentHeat: { objectId: "h1", heatNumber: 1 },
            state: RaceState.NOT_STARTED,
          },
        };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    return modalHarness;
  }

  test("should show lane equality check dialog with unequal lane warnings", async ({
    page,
  }) => {
    const modalHarness = await setupLaneCheckTest(page, false);
    await modalHarness.clickLaneCheck();

    await page
      .locator(".equality-report-modal")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot("modify-heats-lane-check-unequal.png");
  });

  test("should show lane equality check dialog when all lanes are equal", async ({
    page,
  }) => {
    const modalHarness = await setupLaneCheckTest(page, true);
    await modalHarness.clickLaneCheck();

    await page
      .locator(".equality-report-modal")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot("modify-heats-lane-check-equal.png");
  });

  async function setupLaneChoiceTest(page: Page): Promise<void> {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Lane Choice Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ef4444",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#ffffff",
                foregroundColor: "#000000",
                length: 10,
              },
              {
                objectId: "l3",
                backgroundColor: "#3b82f6",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l4",
                backgroundColor: "#eab308",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Driver 1" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d2" }, name: "Driver 2" },
          },
          {
            objectId: "rp3",
            seed: 3,
            driver: { model: { entityId: "d3" }, name: "Driver 3" },
          },
          {
            objectId: "rp4",
            seed: 4,
            driver: { model: { entityId: "d4" }, name: "Driver 4" },
          },
          {
            objectId: "rp5",
            seed: 5,
            driver: { model: { entityId: "d5" }, name: "Driver 5" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            group: 0,
            step: 1,
            heatDrivers: [
              {
                objectId: "hd1",
                laneIndex: 0,
                driverId: "rp1",
                driver: {
                  objectId: "rp1",
                  seed: 1,
                  driver: { model: { entityId: "d1" }, name: "Driver 1" },
                },
              },
              {
                objectId: "hd2",
                laneIndex: 1,
                driverId: "rp2",
                driver: {
                  objectId: "rp2",
                  seed: 2,
                  driver: { model: { entityId: "d2" }, name: "Driver 2" },
                },
              },
              {
                objectId: "hd3",
                laneIndex: 2,
                driverId: "rp3",
                driver: {
                  objectId: "rp3",
                  seed: 3,
                  driver: { model: { entityId: "d3" }, name: "Driver 3" },
                },
              },
              {
                objectId: "hd4",
                laneIndex: 3,
                driverId: "rp4",
                driver: {
                  objectId: "rp4",
                  seed: 4,
                  driver: { model: { entityId: "d4" }, name: "Driver 4" },
                },
              },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            group: 0,
            step: 1,
            heatDrivers: [
              {
                objectId: "hd5",
                laneIndex: 0,
                driverId: "rp5",
                driver: {
                  objectId: "rp5",
                  seed: 5,
                  driver: { model: { entityId: "d5" }, name: "Driver 5" },
                },
              },
              {
                objectId: "hd6",
                laneIndex: 1,
                driverId: "rp1",
                driver: {
                  objectId: "rp1",
                  seed: 1,
                  driver: { model: { entityId: "d1" }, name: "Driver 1" },
                },
              },
              {
                objectId: "hd7",
                laneIndex: 2,
                driverId: "rp2",
                driver: {
                  objectId: "rp2",
                  seed: 2,
                  driver: { model: { entityId: "d2" }, name: "Driver 2" },
                },
              },
              {
                objectId: "hd8",
                laneIndex: 3,
                driverId: "rp3",
                driver: {
                  objectId: "rp3",
                  seed: 3,
                  driver: { model: { entityId: "d3" }, name: "Driver 3" },
                },
              },
            ],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    await page.locator("#mode-lane-choice-btn").click();
    await page
      .locator(".lane-choice-view-container")
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator(".heats-preview-panel")
      .waitFor({ state: "visible", timeout: 15000 });
  }

  test("should show initial lane choice view with selection order, spotlight banner, and sit-out slot", async ({
    page,
  }) => {
    await setupLaneChoiceTest(page);

    await page
      .locator('.lane-choice-drivers-panel .queue-item:has-text("Alice")')
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot("modify-heats-lane-choice-initial.png");
  });

  test("should show in-progress lane choice view with driver assigned to lane and sit-out", async ({
    page,
  }) => {
    await setupLaneChoiceTest(page);

    await page
      .locator('.lane-choice-drivers-panel .queue-item:has-text("Alice")')
      .waitFor({ state: "visible", timeout: 15000 });

    await page.locator("#slot-lane-2 .slot-select-btn").click();

    await page
      .locator('#clock-picker-card:has-text("Bob")')
      .waitFor({ state: "visible", timeout: 15000 });

    await page.locator("#slot-sitout-1 .slot-select-btn").click();

    await page
      .locator('#clock-picker-card:has-text("Charlie")')
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot(
      "modify-heats-lane-choice-in-progress.png",
    );
  });

  test("should show completed lane choice view with all picks complete and preview heats grid", async ({
    page,
  }) => {
    await setupLaneChoiceTest(page);

    await page
      .locator('.lane-choice-drivers-panel .queue-item:has-text("Alice")')
      .waitFor({ state: "visible", timeout: 15000 });

    await page.locator("#slot-lane-1 .slot-select-btn").click();

    await page
      .locator('#clock-picker-card:has-text("Bob")')
      .waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#slot-lane-2 .slot-select-btn").click();

    await page
      .locator('#clock-picker-card:has-text("Charlie")')
      .waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#slot-sitout-1 .slot-select-btn").click();

    await page
      .locator('#clock-picker-card:has-text("Dave")')
      .waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#slot-lane-3 .slot-select-btn").click();

    await page
      .locator(".heats-preview-panel")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot(
      "modify-heats-lane-choice-complete.png",
    );
  });

  async function setupGroupLaneChoiceTest(page: Page): Promise<void> {
    const racedayHarness = new DefaultRacedayHarnessE2e(
      page.locator(".dashboard-wrapper"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r-group-lc" },
          name: "Group Lane Choice Race",
          groupOptions: {
            enabled: true,
            maxGroups: 2,
            names: ["Pro", "Novice"],
          },
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ef4444",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#ffffff",
                foregroundColor: "#000000",
                length: 10,
              },
              {
                objectId: "l3",
                backgroundColor: "#3b82f6",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l4",
                backgroundColor: "#eab308",
                foregroundColor: "#000000",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d1" }, name: "Driver 1" },
          },
          {
            objectId: "rp2",
            seed: 2,
            driver: { model: { entityId: "d2" }, name: "Driver 2" },
          },
          {
            objectId: "rp3",
            seed: 3,
            driver: { model: { entityId: "d3" }, name: "Driver 3" },
          },
          {
            objectId: "rp4",
            seed: 4,
            driver: { model: { entityId: "d4" }, name: "Driver 4" },
          },
          {
            objectId: "rp5",
            seed: 1,
            driver: { model: { entityId: "d5" }, name: "Driver 5" },
          },
          {
            objectId: "rp6",
            seed: 2,
            driver: { model: { entityId: "d6" }, name: "Driver 6" },
          },
          {
            objectId: "rp7",
            seed: 3,
            driver: { model: { entityId: "d7" }, name: "Driver 7" },
          },
          {
            objectId: "rp8",
            seed: 4,
            driver: { model: { entityId: "d8" }, name: "Driver 8" },
          },
        ],
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            group: 0,
            heatDrivers: [
              {
                objectId: "hd1",
                laneIndex: 0,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
              {
                objectId: "hd2",
                laneIndex: 1,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd3",
                laneIndex: 2,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
              {
                objectId: "hd4",
                laneIndex: 3,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
            ],
          },
          {
            objectId: "h2",
            heatNumber: 2,
            group: 1,
            heatDrivers: [
              {
                objectId: "hd5",
                laneIndex: 0,
                driverId: "rp5",
                driver: { objectId: "rp5" },
              },
              {
                objectId: "hd6",
                laneIndex: 1,
                driverId: "rp6",
                driver: { objectId: "rp6" },
              },
              {
                objectId: "hd7",
                laneIndex: 2,
                driverId: "rp7",
                driver: { objectId: "rp7" },
              },
              {
                objectId: "hd8",
                laneIndex: 3,
                driverId: "rp8",
                driver: { objectId: "rp8" },
              },
            ],
          },
          {
            objectId: "h3",
            heatNumber: 3,
            group: 0,
            heatDrivers: [
              {
                objectId: "hd9",
                laneIndex: 0,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd10",
                laneIndex: 1,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
              {
                objectId: "hd11",
                laneIndex: 2,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
              {
                objectId: "hd12",
                laneIndex: 3,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
            ],
          },
          {
            objectId: "h4",
            heatNumber: 4,
            group: 1,
            heatDrivers: [
              {
                objectId: "hd13",
                laneIndex: 0,
                driverId: "rp6",
                driver: { objectId: "rp6" },
              },
              {
                objectId: "hd14",
                laneIndex: 1,
                driverId: "rp7",
                driver: { objectId: "rp7" },
              },
              {
                objectId: "hd15",
                laneIndex: 2,
                driverId: "rp8",
                driver: { objectId: "rp8" },
              },
              {
                objectId: "hd16",
                laneIndex: 3,
                driverId: "rp5",
                driver: { objectId: "rp5" },
              },
            ],
          },
          {
            objectId: "h5",
            heatNumber: 5,
            group: 0,
            heatDrivers: [
              {
                objectId: "hd17",
                laneIndex: 0,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
              {
                objectId: "hd18",
                laneIndex: 1,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
              {
                objectId: "hd19",
                laneIndex: 2,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
              {
                objectId: "hd20",
                laneIndex: 3,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
            ],
          },
          {
            objectId: "h6",
            heatNumber: 6,
            group: 1,
            heatDrivers: [
              {
                objectId: "hd21",
                laneIndex: 0,
                driverId: "rp7",
                driver: { objectId: "rp7" },
              },
              {
                objectId: "hd22",
                laneIndex: 1,
                driverId: "rp8",
                driver: { objectId: "rp8" },
              },
              {
                objectId: "hd23",
                laneIndex: 2,
                driverId: "rp5",
                driver: { objectId: "rp5" },
              },
              {
                objectId: "hd24",
                laneIndex: 3,
                driverId: "rp6",
                driver: { objectId: "rp6" },
              },
            ],
          },
          {
            objectId: "h7",
            heatNumber: 7,
            group: 0,
            heatDrivers: [
              {
                objectId: "hd25",
                laneIndex: 0,
                driverId: "rp4",
                driver: { objectId: "rp4" },
              },
              {
                objectId: "hd26",
                laneIndex: 1,
                driverId: "rp1",
                driver: { objectId: "rp1" },
              },
              {
                objectId: "hd27",
                laneIndex: 2,
                driverId: "rp2",
                driver: { objectId: "rp2" },
              },
              {
                objectId: "hd28",
                laneIndex: 3,
                driverId: "rp3",
                driver: { objectId: "rp3" },
              },
            ],
          },
          {
            objectId: "h8",
            heatNumber: 8,
            group: 1,
            heatDrivers: [
              {
                objectId: "hd29",
                laneIndex: 0,
                driverId: "rp8",
                driver: { objectId: "rp8" },
              },
              {
                objectId: "hd30",
                laneIndex: 1,
                driverId: "rp5",
                driver: { objectId: "rp5" },
              },
              {
                objectId: "hd31",
                laneIndex: 2,
                driverId: "rp6",
                driver: { objectId: "rp6" },
              },
              {
                objectId: "hd32",
                laneIndex: 3,
                driverId: "rp7",
                driver: { objectId: "rp7" },
              },
            ],
          },
        ],
        currentHeat: { objectId: "h1", heatNumber: 1, group: 0 },
        state: RaceState.NOT_STARTED,
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);

    await racedayHarness.clickMenuButton("Race Control");
    await racedayHarness.clickMenuItem("Modify Heats");

    const modalHarness = new ModifyHeatsModalHarnessE2e(
      page.locator("app-modify-heats-modal"),
    );
    await page.locator("app-modify-heats-modal").waitFor();

    await TestSetupHelper.waitForLocalization(page);
    await modalHarness.waitForLoaderToBeHidden();

    await page.locator("#mode-lane-choice-btn").click();
    await page
      .locator("#lane-choice-groups-bar")
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator(".heats-preview-panel")
      .waitFor({ state: "visible", timeout: 15000 });
  }

  test("should show group switcher bar with Needs Picks status on group-only lane choice", async ({
    page,
  }) => {
    await setupGroupLaneChoiceTest(page);

    await page
      .locator("#lane-choice-group-tab-0.active.needs-picks")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot(
      "modify-heats-lane-choice-group-initial.png",
    );
  });

  test("should show Ready status on completed group tab after switching to another group", async ({
    page,
  }) => {
    await setupGroupLaneChoiceTest(page);

    await page.locator("#slot-lane-1 .slot-select-btn").click();
    await page.locator("#slot-lane-2 .slot-select-btn").click();
    await page.locator("#slot-lane-3 .slot-select-btn").click();

    await page
      .locator("#lane-choice-group-tab-0.ready")
      .waitFor({ state: "visible", timeout: 15000 });

    await page.locator("#lane-choice-group-tab-1").click();
    await page
      .locator("#lane-choice-group-tab-1.active.needs-picks")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot(
      "modify-heats-lane-choice-group-ready-switched.png",
    );
  });

  test("should show Done status on applied group and advance to next group on Confirm & Apply", async ({
    page,
  }) => {
    await setupGroupLaneChoiceTest(page);

    await page.locator("#slot-lane-1 .slot-select-btn").click();
    await page.locator("#slot-lane-2 .slot-select-btn").click();
    await page.locator("#slot-lane-3 .slot-select-btn").click();

    await page
      .locator(".spotlight-banner.complete")
      .waitFor({ state: "visible", timeout: 15000 });

    await page.locator("#lane-choice-apply-btn").click();

    await page
      .locator("#lane-choice-group-tab-0.done")
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator("#lane-choice-group-tab-1.active.needs-picks")
      .waitFor({ state: "visible", timeout: 15000 });

    await expect(page).toHaveScreenshot(
      "modify-heats-lane-choice-group-done-advanced.png",
    );
  });
});
