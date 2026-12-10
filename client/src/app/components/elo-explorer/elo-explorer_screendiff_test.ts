import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { EloExplorerHelper } from "./testing/elo-explorer_helper";

test.describe("ELO Explorer Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await EloExplorerHelper.setupExplorerMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should render overall ELO explorer leaderboard and over-time graph", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer"),
    );

    await page.locator(".explorer-table").waitFor({ state: "visible" });
    await page.locator("app-elo-history-graph").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-overall.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should clearly mark the demo ranking as demo data", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer?demo=true"),
    );

    await page
      .locator("#elo-explorer-demo-banner")
      .waitFor({ state: "visible" });
    await page.locator(".explorer-table").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-demo-data.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render season ELO explorer scope", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer?scope=season&seasonId=s_winter"),
    );

    await page.locator("#explorer-season-select").waitFor({ state: "visible" });
    await page.locator(".explorer-table").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-season.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render driver-by-driver breakdown tab", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer?driverId=d1&tab=driver"),
    );

    await page
      .locator("#driver-breakdown-select")
      .waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-driver-breakdown.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render race-by-race ledger tab with expanded matchups", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer?tab=race"),
    );

    await page.locator(".ledger-detail-pane .explorer-table").waitFor({
      state: "visible",
    });
    await page.locator(".expand-inline-btn").first().click();
    await page.locator(".matchup-grid").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-race-ledger.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render what-if matchup simulator tab", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer?tab=simulator"),
    );

    await page.locator(".sim-table").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-simulator.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render non-destructive ELO reset modal", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer"),
    );

    await page.locator("#reset-btn").click();
    await page.locator("#elo-reset-modal-title").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-reset-modal.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render Club ELO Sync modal with USB and Cloud controls", async ({
    page,
  }) => {
    await page.route(
      "**/api/history/drivers/ratings/sync/status",
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            enabled: true,
            cloud_enabled: true,
            hub_url: "https://rcai-elo-sync-hub.workers.dev",
            default_hub_available: true,
            using_default_hub: false,
            club_id: "austin-slot-club",
            club_name: "Austin Slot Club",
            track_id: "trk-austin-01",
            location: "Texas, USA",
            has_track_key: true,
            track_key_hint: "••••9876",
            website_url: "https://example.test/#/club/austin-slot-club",
            auto_sync: false,
            last_sync_at: 1700259200000,
            last_sync_status: "SYNCED",
            last_sync_error: "",
            pending_count: 1,
            synced_races_count: 3,
            synced_drivers_count: 6,
            conflicts: [],
          }),
        });
      },
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer"),
    );

    await page.locator("#elo-sync-trigger-btn").click();
    await page.locator("#elo-sync-modal-title").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-explorer-sync-modal.png", {
      maxDiffPixelRatio: 0.05,
    });
  });
});
