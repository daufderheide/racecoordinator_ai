import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Lock Overlay Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("should display system locked overlay for non-admin users", async ({
    page,
  }) => {
    await page.route("**/api/auth/role", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ role: "VIEWER" }),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor({ state: "visible" });
    await page.waitForFunction(() =>
      (window as any).allMockSockets?.some(
        (s: any) => s.url.includes("race-data") && s.readyState === 1,
      ),
    );

    await TestSetupHelper.mockRaceData(page, {
      systemState: {
        resourceLockState: "TRACK_EDITOR",
        ownerId: "Pit-Laptop",
      },
    });

    const dialog = page.locator("app-lock-overlay .dialog");
    await expect(dialog).toBeVisible();
    await TestSetupHelper.blurActiveElement(page);

    await expect(dialog).toHaveScreenshot("lock-overlay.png", {
      animations: "disabled",
    });
  });

  test("should display admin override dismiss button when locked", async ({
    page,
  }) => {
    await page.route("**/api/auth/role", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ role: "ADMIN" }),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor({ state: "visible" });
    await page.waitForFunction(() =>
      (window as any).allMockSockets?.some(
        (s: any) => s.url.includes("race-data") && s.readyState === 1,
      ),
    );

    await TestSetupHelper.mockRaceData(page, {
      systemState: {
        resourceLockState: "RACE_EDITOR",
        ownerId: "Race-Control",
      },
    });

    const dialog = page.locator("app-lock-overlay .dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".btn-dismiss")).toBeVisible();
    await TestSetupHelper.blurActiveElement(page);

    await expect(dialog).toHaveScreenshot("lock-overlay-admin.png", {
      animations: "disabled",
    });
  });
});
