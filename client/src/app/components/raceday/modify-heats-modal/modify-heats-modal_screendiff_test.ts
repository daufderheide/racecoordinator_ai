import { expect, Page, test } from "@playwright/test";
import { RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { ModifyHeatsModalHarnessE2e } from "./testing/modify-heats-modal.harness.e2e";
import {
  buildInitialModifyHeatsRaceData,
  buildLane,
  captureClippedModalSection,
  openModifyHeatsModal,
  setupModifyHeatsMocks,
} from "./testing/modify-heats-visual.helper";

async function setupGroupStepUpModal(
  page: Page,
): Promise<ModifyHeatsModalHarnessE2e> {
  const raceData = {
    race: {
      race: {
        model: { entityId: "r1" },
        name: "Group Step-Up Race",
        stepUp: 2,
        groupOptions: { enabled: true, maxGroups: 2 },
        track: {
          model: { entityId: "t1" },
          name: "Test Track",
          lanes: [
            buildLane("l1", "#ff0000", "#ffffff"),
            buildLane("l2", "#00ff00", "#000000"),
            buildLane("l3", "#0000ff", "#ffffff"),
            buildLane("l4", "#ffff00", "#000000"),
          ],
        },
      },
      drivers: Array.from({ length: 8 }, (_, idx) => ({
        objectId: `rp${idx + 1}`,
        seed: idx + 1,
        driver: {
          model: { entityId: `d${idx + 1}` },
          name: `Driver ${idx + 1}`,
        },
      })),
      heats: [
        {
          objectId: "h1",
          heatNumber: 1,
          group: 0,
          step: 1,
          isStepUpBoundary: true,
          heatDrivers: ["rp1", "rp2", "rp3", "rp4"].map((id, i) => ({
            objectId: `hd${i + 1}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
        {
          objectId: "h2",
          heatNumber: 2,
          group: 1,
          step: 1,
          isStepUpBoundary: true,
          heatDrivers: ["rp5", "rp6", "rp7", "rp8"].map((id, i) => ({
            objectId: `hd${i + 5}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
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
              driver: { objectId: "STEP_UP_0", isStepUp: true, stepUpIndex: 1 },
            },
            {
              objectId: "hd12",
              laneIndex: 3,
              driver: { objectId: "STEP_UP_1", isStepUp: true, stepUpIndex: 2 },
            },
          ],
        },
      ],
      currentHeat: { objectId: "h1", heatNumber: 1 },
      state: RaceState.NOT_STARTED,
    },
  };

  const modalHarness = await openModifyHeatsModal(page, raceData);
  await page
    .locator("#step-up-pool")
    .waitFor({ state: "visible", timeout: 15000 });
  return modalHarness;
}

async function setupUndoRedoTest(page: Page) {
  const raceData = {
    race: {
      race: {
        model: { entityId: "r1" },
        name: "Undo/Redo Race",
        track: {
          model: { entityId: "t1" },
          name: "Test Track",
          lanes: [buildLane("l1", "#ff0000", "#ffffff")],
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

  const modalHarness = await openModifyHeatsModal(page, raceData);
  const firstHeatCard = page.locator(".heat-card").first();
  return { modalHarness, firstHeatCard };
}

async function setupLaneCheckTest(
  page: Page,
  isEqual: boolean,
): Promise<ModifyHeatsModalHarnessE2e> {
  const lanes = [
    buildLane("l1", "#ff0000", "#ffffff"),
    buildLane("l2", "#00ff00", "#000000"),
  ];
  const raceData = isEqual
    ? {
        race: {
          race: {
            model: { entityId: "r1" },
            name: "Lane Equality Equal Race",
            track: { model: { entityId: "t1" }, name: "Test Track", lanes },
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
            track: { model: { entityId: "t1" }, name: "Test Track", lanes },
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

  return openModifyHeatsModal(page, raceData);
}

test.describe("Modify Heats Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await setupModifyHeatsMocks(page);
  });

  test("should show initial state with available and racing drivers, along with a few heats", async ({
    page,
  }) => {
    await openModifyHeatsModal(page, buildInitialModifyHeatsRaceData(), "en");
    await page
      .locator("#database-drivers .driver-item")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator('#driver-pool .driver-item:has-text("Charlie")')
      .waitFor({ state: "visible", timeout: 15000 });
    await expect(page).toHaveScreenshot("modify-heats-initial-state.png");
  });

  test("should show initial state in French stress locale", async ({
    page,
  }) => {
    await openModifyHeatsModal(page, buildInitialModifyHeatsRaceData(), "fr");
    await page
      .locator("#database-drivers .driver-item")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator('#driver-pool .driver-item:has-text("Charlie")')
      .waitFor({ state: "visible", timeout: 15000 });
    await expect(page).toHaveScreenshot("modify-heats-initial-state-fr.png");
  });

  test("should show step-up race with step-up pool, step badges, and boundary controls", async ({
    page,
  }) => {
    const raceData = {
      race: {
        race: {
          model: { entityId: "r1", stepUp: 2 },
          name: "Step-Up Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              buildLane("l1", "#ff0000", "#ffffff"),
              buildLane("l2", "#00ff00", "#000000"),
              buildLane("l3", "#0000ff", "#ffffff"),
              buildLane("l4", "#ffff00", "#000000"),
            ],
          },
        },
        drivers: Array.from({ length: 6 }, (_, idx) => ({
          objectId: `rp${idx + 1}`,
          seed: idx + 1,
          driver: {
            model: { entityId: `d${idx + 1}` },
            name: `Driver ${idx + 1}`,
          },
        })),
        heats: [
          {
            objectId: "h1",
            heatNumber: 1,
            step: 1,
            isStepUpBoundary: false,
            heatDrivers: ["rp1", "rp2", "rp3", "rp4"].map((id, i) => ({
              objectId: `hd${i + 1}`,
              laneIndex: i,
              driverId: id,
              driver: { objectId: id },
            })),
          },
          {
            objectId: "h2",
            heatNumber: 2,
            step: 1,
            isStepUpBoundary: true,
            heatDrivers: ["rp4", "rp3", "rp2", "rp1"].map((id, i) => ({
              objectId: `hd${i + 5}`,
              laneIndex: i,
              driverId: id,
              driver: { objectId: id },
            })),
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

    await openModifyHeatsModal(page, raceData);
    await page
      .locator("#step-up-pool")
      .waitFor({ state: "visible", timeout: 15000 });

    await captureClippedModalSection(
      page,
      ["app-editor-title", ".modify-heats-mode-bar", ".heat-grid-aside"],
      [page.locator(".editor-panel"), page.locator(".heats-grid")],
      "modify-heats-step-up.png",
    );
  });

  test("should show group step-up race with group selectors, step badges, and boundary controls", async ({
    page,
  }) => {
    await setupGroupStepUpModal(page);
    await captureClippedModalSection(
      page,
      ["app-editor-title", ".modify-heats-mode-bar", ".heat-grid-aside"],
      [
        page.locator(".editor-panel"),
        page.locator("app-heats-filter-bar"),
        page.locator(".heats-grid"),
      ],
      "modify-heats-group-step-up.png",
    );
  });

  test("should show group filter active with only heats from selected group displayed", async ({
    page,
  }) => {
    const modalHarness = await setupGroupStepUpModal(page);
    await modalHarness.selectGroupFilter(0);
    await page
      .locator(".group-filter-section .filter-tab.active:has-text('Group 1')")
      .waitFor({ state: "visible" });
    await page
      .locator('.heat-card:has-text("Heat 2")')
      .waitFor({ state: "detached" });

    await captureClippedModalSection(
      page,
      [
        "app-editor-title",
        ".modify-heats-mode-bar",
        ".editor-panel",
        ".heat-grid-aside",
      ],
      [page.locator("app-heats-filter-bar"), page.locator(".heats-grid")],
      "modify-heats-group-filter-active.png",
    );
  });

  test("should show step-up filter active with only heats from selected step displayed", async ({
    page,
  }) => {
    const modalHarness = await setupGroupStepUpModal(page);
    await modalHarness.selectStepFilter(2);
    await page
      .locator(".step-filter-section .filter-tab.active:has-text('Step 2')")
      .waitFor({ state: "visible" });
    await page
      .locator('.heat-card:has-text("Heat 1")')
      .waitFor({ state: "detached" });
    await page
      .locator('.heat-card:has-text("Heat 2")')
      .waitFor({ state: "detached" });

    await captureClippedModalSection(
      page,
      [
        "app-editor-title",
        ".modify-heats-mode-bar",
        ".editor-panel",
        ".heat-grid-aside",
      ],
      [page.locator("app-heats-filter-bar"), page.locator(".heats-grid")],
      "modify-heats-step-filter-active.png",
    );
  });

  test("should show empty filter state when no heats match the active filters", async ({
    page,
  }) => {
    const modalHarness = await setupGroupStepUpModal(page);
    await modalHarness.selectGroupFilter(1);
    await page
      .locator(".group-filter-section .filter-tab.active:has-text('Group 2')")
      .waitFor({ state: "visible" });

    await modalHarness.selectStepFilter(2);
    await page
      .locator(".step-filter-section .filter-tab.active:has-text('Step 2')")
      .waitFor({ state: "visible" });
    await page.locator(".empty-filter-state").waitFor({ state: "visible" });

    await captureClippedModalSection(
      page,
      [
        "app-editor-title",
        ".modify-heats-mode-bar",
        ".editor-panel",
        ".heat-grid-aside",
      ],
      [page.locator("app-heats-filter-bar"), page.locator(".heats-grid")],
      "modify-heats-empty-filter-state.png",
    );
  });

  test("should show when three heats have been started and cannot be edited, along with an editable heat", async ({
    page,
  }) => {
    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Started Heats Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              buildLane("l1", "#ff0000", "#ffffff"),
              buildLane("l2", "#00ff00", "#000000"),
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
          { objectId: "h3", heatNumber: 3, heatDrivers: [] },
          { objectId: "h4", heatNumber: 4, heatDrivers: [] },
        ],
        currentHeat: { objectId: "h3", heatNumber: 3 },
        state: RaceState.PAUSED,
      },
    };

    const modalHarness = await openModifyHeatsModal(page, raceData);
    await page.waitForFunction(
      () => document.querySelectorAll(".locked-overlay").length === 3,
      { timeout: 15000 },
    );
    await modalHarness.waitForLoaderToBeHidden();
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".heats-grid")).toHaveScreenshot(
      "modify-heats-started-state.png",
    );
  });

  test("should show state after moving a driver to a heat", async ({
    page,
  }) => {
    const { modalHarness, firstHeatCard } = await setupUndoRedoTest(page);
    await modalHarness.dragDriverToHeat("Alice", 0);
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "visible" });
    await modalHarness.waitForLoaderToBeHidden();
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".preview-panel")).toHaveScreenshot(
      "modify-heats-after-move.png",
    );
  });

  test("should show state after undoing a driver move", async ({ page }) => {
    const { modalHarness, firstHeatCard } = await setupUndoRedoTest(page);
    await modalHarness.dragDriverToHeat("Alice", 0);
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "visible" });

    await modalHarness.clickUndo();
    await firstHeatCard
      .locator('.driver-item:has-text("The Rocket")')
      .waitFor({ state: "hidden" });
    await modalHarness.waitForLoaderToBeHidden();
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".preview-panel")).toHaveScreenshot(
      "modify-heats-after-undo.png",
    );
  });

  test("should show collapsed available list with scrollbar in racing drivers list when there are many drivers", async ({
    page,
  }) => {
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
              buildLane("l1", "#ff0000", "#ffffff"),
              buildLane("l2", "#00ff00", "#000000"),
            ],
          },
        },
        drivers,
        heats: [{ objectId: "h1", heatNumber: 1, heatDrivers: [] }],
        currentHeat: { objectId: "h1", heatNumber: 1 },
        state: RaceState.NOT_STARTED,
      },
    };

    const modalHarness = await openModifyHeatsModal(page, raceData);
    await page
      .locator('#driver-pool .driver-item:has-text("Racer 1")')
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator('#driver-pool .driver-item:has-text("Racer 20")')
      .first()
      .waitFor({ state: "visible", timeout: 15000 });

    const availableHeader = page
      .locator(".driver-pool-section")
      .nth(1)
      .locator(".header-title-container");
    await availableHeader.click();
    await page
      .locator(".driver-pool-section.collapsed")
      .waitFor({ state: "visible", timeout: 5000 });

    await modalHarness.waitForLoaderToBeHidden();
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".editor-panel")).toHaveScreenshot(
      "modify-heats-collapsed-available-list.png",
    );
  });

  test("should show team with driver count in racing list and team driver selector", async ({
    page,
  }) => {
    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Team Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [buildLane("l1", "#ff0000", "#ffffff")],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            seed: 1,
            driver: { model: { entityId: "d3" }, name: "Charlie" },
            team: { name: "The Dream Team", driverIds: ["d3", "d4"] },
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
                  team: { name: "The Dream Team", driverIds: ["d3", "d4"] },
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

    await openModifyHeatsModal(page, raceData);
    await captureClippedModalSection(
      page,
      [
        "app-editor-title",
        ".modify-heats-mode-bar",
        ".heat-grid-aside",
        ".editor-panel > .driver-pool-section:last-child",
      ],
      [
        page.locator(".editor-panel > .driver-pool-section").first(),
        page.locator(".heats-grid"),
      ],
      "modify-heats-team-selector.png",
    );
  });

  test("should show zoomed in state when zoom in is clicked", async ({
    page,
  }) => {
    const { modalHarness } = await setupUndoRedoTest(page);
    const zoomInBtn = page.locator('.zoom-icon:has-text("zoom_in")');
    for (let i = 0; i < 5; i++) {
      await zoomInBtn.click();
    }
    await modalHarness.waitForLoaderToBeHidden();
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".heats-grid")).toHaveScreenshot(
      "modify-heats-zoomed-in.png",
    );
  });

  test("should show multiple highlighted drivers across heats with high contrast and spotlight focus", async ({
    page,
  }) => {
    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Highlight Screendiff Race",
          track: {
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              buildLane("l1", "#ff0000", "#ffffff"),
              buildLane("l2", "#ffffff", "#000000"),
              buildLane("l3", "#0000ff", "#ffffff"),
              buildLane("l4", "#ffff00", "#000000"),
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

    const modalHarness = await openModifyHeatsModal(page, raceData);
    await page
      .locator('#driver-pool .driver-item:has-text("Alice")')
      .waitFor({ state: "visible", timeout: 15000 });
    await page
      .locator(
        '#driver-pool .driver-item:has-text("Alice") .clickable-driver-name',
      )
      .click();
    await page
      .locator(
        '#driver-pool .driver-item:has-text("Bob") .clickable-driver-name',
      )
      .click();
    await page
      .locator(
        '#driver-pool .driver-item:has-text("Alice") .driver-highlight-badge',
      )
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator(
        '#driver-pool .driver-item:has-text("Bob") .driver-highlight-badge',
      )
      .waitFor({ state: "visible", timeout: 5000 });
    await modalHarness.waitForLoaderToBeHidden();

    await captureClippedModalSection(
      page,
      ["app-editor-title", ".modify-heats-mode-bar"],
      [page.locator(".content-split")],
      "modify-heats-highlighted-drivers.png",
    );
  });

  test("should show lane equality check dialog with unequal lane warnings", async ({
    page,
  }) => {
    const modalHarness = await setupLaneCheckTest(page, false);
    await modalHarness.clickLaneCheck();
    const reportModal = page.locator(".equality-report-modal");
    await reportModal.waitFor({ state: "visible", timeout: 15000 });
    await TestSetupHelper.blurActiveElement(page);
    await expect(reportModal).toHaveScreenshot(
      "modify-heats-lane-check-unequal.png",
    );
  });

  test("should show lane equality check dialog when all lanes are equal", async ({
    page,
  }) => {
    const modalHarness = await setupLaneCheckTest(page, true);
    await modalHarness.clickLaneCheck();
    const reportModal = page.locator(".equality-report-modal");
    await reportModal.waitFor({ state: "visible", timeout: 15000 });
    await TestSetupHelper.blurActiveElement(page);
    await expect(reportModal).toHaveScreenshot(
      "modify-heats-lane-check-equal.png",
    );
  });
});
