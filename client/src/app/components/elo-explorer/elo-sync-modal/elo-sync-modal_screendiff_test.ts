import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { EloExplorerHelper } from "../testing/elo-explorer_helper";

test.describe("ELO Sync Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await EloExplorerHelper.setupExplorerMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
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
            hub_url: "https://rc2-elo-sync-hub.workers.dev",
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
    const modal = page.locator("app-elo-sync-modal .modal-content");
    await modal.waitFor({ state: "visible" });
    await page.locator("#elo-sync-modal-title").waitFor({ state: "visible" });
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);

    await expect(modal).toHaveScreenshot("elo-sync-modal.png", {
      maxDiffPixelRatio: 0.05,
    });
  });
});
