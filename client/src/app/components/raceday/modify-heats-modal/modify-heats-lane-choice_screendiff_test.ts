import { expect, Page, test } from "@playwright/test";
import { RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import {
  buildLane,
  openModifyHeatsModal,
  setupModifyHeatsMocks,
} from "./testing/modify-heats-visual.helper";

async function setupLaneChoiceTest(page: Page): Promise<void> {
  const raceData = {
    race: {
      race: {
        model: { entityId: "r1" },
        name: "Lane Choice Screendiff Race",
        track: {
          model: { entityId: "t1" },
          name: "Test Track",
          lanes: [
            buildLane("l1", "#ef4444", "#ffffff"),
            buildLane("l2", "#ffffff", "#000000"),
            buildLane("l3", "#3b82f6", "#ffffff"),
            buildLane("l4", "#eab308", "#000000"),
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

  await openModifyHeatsModal(page, raceData);
  await page.locator("#mode-lane-choice-btn").click();
  await page
    .locator(".lane-choice-view-container")
    .waitFor({ state: "visible", timeout: 15000 });
  await page
    .locator(".heats-preview-panel")
    .waitFor({ state: "visible", timeout: 15000 });
}

async function setupGroupLaneChoiceTest(page: Page): Promise<void> {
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
            buildLane("l1", "#ef4444", "#ffffff"),
            buildLane("l2", "#ffffff", "#000000"),
            buildLane("l3", "#3b82f6", "#ffffff"),
            buildLane("l4", "#eab308", "#000000"),
          ],
        },
      },
      drivers: Array.from({ length: 8 }, (_, idx) => ({
        objectId: `rp${idx + 1}`,
        seed: (idx % 4) + 1,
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
          heatDrivers: ["rp2", "rp3", "rp4", "rp1"].map((id, i) => ({
            objectId: `hd${i + 9}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
        {
          objectId: "h4",
          heatNumber: 4,
          group: 1,
          heatDrivers: ["rp6", "rp7", "rp8", "rp5"].map((id, i) => ({
            objectId: `hd${i + 13}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
        {
          objectId: "h5",
          heatNumber: 5,
          group: 0,
          heatDrivers: ["rp3", "rp4", "rp1", "rp2"].map((id, i) => ({
            objectId: `hd${i + 17}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
        {
          objectId: "h6",
          heatNumber: 6,
          group: 1,
          heatDrivers: ["rp7", "rp8", "rp5", "rp6"].map((id, i) => ({
            objectId: `hd${i + 21}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
        {
          objectId: "h7",
          heatNumber: 7,
          group: 0,
          heatDrivers: ["rp4", "rp1", "rp2", "rp3"].map((id, i) => ({
            objectId: `hd${i + 25}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
        {
          objectId: "h8",
          heatNumber: 8,
          group: 1,
          heatDrivers: ["rp8", "rp5", "rp6", "rp7"].map((id, i) => ({
            objectId: `hd${i + 29}`,
            laneIndex: i,
            driverId: id,
            driver: { objectId: id },
          })),
        },
      ],
      currentHeat: { objectId: "h1", heatNumber: 1, group: 0 },
      state: RaceState.NOT_STARTED,
    },
  };

  await openModifyHeatsModal(page, raceData);
  await page.locator("#mode-lane-choice-btn").click();
  await page
    .locator("#lane-choice-groups-bar")
    .waitFor({ state: "visible", timeout: 15000 });
  await page
    .locator(".heats-preview-panel")
    .waitFor({ state: "visible", timeout: 15000 });
}

test.describe("Modify Heats Lane Choice Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await setupModifyHeatsMocks(page);
  });

  test("should show initial lane choice view with selection order, spotlight banner, and sit-out slot", async ({
    page,
  }) => {
    await setupLaneChoiceTest(page);
    await page
      .locator('.lane-choice-drivers-panel .queue-item:has-text("Alice")')
      .waitFor({ state: "visible", timeout: 15000 });
    await TestSetupHelper.blurActiveElement(page);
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

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".lane-choice-view-container")).toHaveScreenshot(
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

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".lane-choice-view-container")).toHaveScreenshot(
      "modify-heats-lane-choice-complete.png",
    );
  });

  test("should show group switcher bar with Needs Picks status on group-only lane choice", async ({
    page,
  }) => {
    await setupGroupLaneChoiceTest(page);
    await page
      .locator("#lane-choice-group-tab-0.active.needs-picks")
      .waitFor({ state: "visible", timeout: 15000 });
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".lane-choice-view-container")).toHaveScreenshot(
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

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".lane-choice-view-container")).toHaveScreenshot(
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

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".lane-choice-view-container")).toHaveScreenshot(
      "modify-heats-lane-choice-group-done-advanced.png",
    );
  });
});
