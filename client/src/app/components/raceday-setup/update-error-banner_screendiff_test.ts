import { expect, Page, test } from "@playwright/test";
import { DefaultRacedaySetupHarnessE2e } from "@app/components/raceday-setup/testing/default-raceday-setup.harness.e2e";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function setupUpdateErrorPage(page: Page): Promise<void> {
  await TestSetupHelper.setupLocalStorage(page, {
    recentRaceIds: ["r1", "r2"],
    selectedDriverIds: ["d1", "d2"],
    racedaySetupWalkthroughSeen: true,
    language: "en",
  });

  await TestSetupHelper.waitForLocalization(page, "en", page.goto("/"));

  await expect(page.locator(".setup-container")).toBeVisible({
    timeout: 15000,
  });

  const splashScreen = page.locator(".splash-screen");
  if ((await splashScreen.count()) > 0) {
    await expect(splashScreen).not.toBeVisible({ timeout: 10000 });
  }

  await Promise.race([
    page.evaluate(() => document.fonts.ready),
    new Promise<void>((resolve) => setTimeout(resolve, 2000)),
  ]).catch((err) => {
    console.warn("Raceday Setup visual test: font ready wait failed:", err);
  });

  await TestSetupHelper.disableAnimations(page);
}

test.describe("Raceday Setup Update Error Banner", () => {
  test.use({ locale: "en" });

  test("should display update check error banner when manual update check fails", async ({
    page,
  }) => {
    await TestSetupHelper.setupStandardMocks(page);

    await page.route("**/api/update/check*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          updateAvailable: false,
          latestVersion: "",
          releaseNotes: "",
          downloadUrl: "",
          releaseUrl: "",
          isWindows: true,
          checkFailed: true,
          errorMessage: "Could not resolve host: api.github.com",
          errorCode: "DNS_RESOLUTION_FAILED",
        }),
      });
    });

    await setupUpdateErrorPage(page);

    const container = page.locator(".setup-container");
    const harness = new DefaultRacedaySetupHarnessE2e(container);
    await harness.openOptionsMenu();
    await harness.openAutomaticUpdatesSubMenu();

    const checkBtn = page.locator('[data-testid="item-check-updates"]');
    await checkBtn.waitFor({ state: "visible" });
    await checkBtn.click();

    const errorBanner = page.locator(".update-banner.is-error");
    await expect(errorBanner).toBeVisible({ timeout: 10000 });

    // Strict single screenshot assertion per test (project rule)
    await expect(errorBanner).toHaveScreenshot(
      "raceday-setup-update-check-error-banner-en.png",
      {
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
        timeout: 10000,
      },
    );
  });

  test("should display update install error banner when auto-update installation fails", async ({
    page,
  }) => {
    await TestSetupHelper.setupStandardMocks(page);

    await page.route("**/api/update/check*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          updateAvailable: true,
          latestVersion: "v1.2.0-alpha.20261207",
          releaseNotes: "Daily alpha release notes",
          downloadUrl: "https://example.com/setup.exe",
          releaseUrl: "https://example.com/release",
          isWindows: true,
        }),
      });
    });

    await page.route("**/api/update/install", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "Update started",
      });
    });

    await page.route("**/api/update/progress", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          progress: 35,
          status: "RDS_UPDATE_STATUS_FAILED",
          error: "Download failed with HTTP 404",
          errorCode: "NETWORK_ERROR",
        }),
      });
    });

    await setupUpdateErrorPage(page);

    const installBtn = page.locator(".update-banner .update-btn-primary");
    await installBtn.waitFor({ state: "visible", timeout: 10000 });
    await installBtn.click();

    const errorBanner = page.locator(".update-banner.is-error");
    await expect(errorBanner).toBeVisible({ timeout: 10000 });

    // Strict single screenshot assertion per test (project rule)
    await expect(errorBanner).toHaveScreenshot(
      "raceday-setup-update-install-error-banner-en.png",
      {
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
        timeout: 10000,
      },
    );
  });
});
