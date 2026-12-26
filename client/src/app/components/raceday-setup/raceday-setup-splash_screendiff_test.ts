import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { RacedaySetupHarnessE2e } from "./testing/raceday-setup.harness.e2e";

test.describe("Splash Screen Visual", () => {
  test.beforeEach(async ({ page }) => {
    // Setup standard mocks including server-ip
    await TestSetupHelper.setupStandardMocks(page, {
      skipIntro: false,
      walkthroughSeen: true,
    });

    // Mock Math.random for deterministic quotes on splash screen
    await page.addInitScript(() => {
      Math.random = () => 0.5;

      // Intercept the 5000ms splash close setTimeout to keep it open indefinitely
      const originalSetTimeout = window.setTimeout;
      window.setTimeout = function (
        handler: TimerHandler,
        timeout?: number,
        ...args: any[]
      ) {
        if (timeout === 5000) {
          return 0 as any; // Block the timeout
        }
        return originalSetTimeout(handler, timeout, ...args);
      } as any;
    });

    // Force fixed viewport
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("should show splash screen on initial load with server address", async ({
    page,
  }) => {
    // Navigate home
    await page.goto("/");

    // Wait for the splash screen to be visible
    const splashScreen = page.locator(".splash-screen");
    await expect(splashScreen).toBeVisible({ timeout: 10000 });

    // Wait for internal components or data loads (e.g., version text rendering)
    // We expect the `.server-address` to appear with mock IP
    await expect(page.locator(".server-address")).toBeVisible({
      timeout: 5000,
    });
    // Ensure the quote has finished its internal 500ms rotation/fade-in timer
    await expect(page.locator(".quote-text")).toBeVisible({ timeout: 5000 });

    // Take a screenshot of the splash screen layout
    await expect(page).toHaveScreenshot("splash-screen-initial.png", {
      maxDiffPixelRatio: 0.1,
      maxDiffPixels: 20000,
      animations: "disabled",
      timeout: 10000,
    });
  });
});

test.describe("Splash Screen Server Config Modal", () => {
  async function setupSplashForModal(
    page: Page,
  ): Promise<RacedaySetupHarnessE2e> {
    await page.clock.install();
    await TestSetupHelper.setupStandardMocks(page);
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.addInitScript(() => {
      Math.random = () => 0.1;

      const originalSetTimeout = window.setTimeout;
      window.setTimeout = function (
        handler: TimerHandler,
        timeout?: number,
        ...args: any[]
      ) {
        if (timeout === 5000) {
          return 0 as any;
        }
        return originalSetTimeout(handler, timeout, ...args);
      } as any;
    });

    await page.route("**/assets/i18n/en.json", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          RDS_TITLE: "Race Day Setup",
          RDS_MENU_SERVER: "SERVER",
          RDS_ABOUT_CLIENT_VERSION: "Client: {{version}}",
          RDS_ABOUT_SERVER_VERSION: "Server: {{version}}",
          RDS_ABOUT_SERVER_ADDRESS: "IP: {{ip}}:{{port}}",
          RDS_SERVER_CONFIG_TITLE: "SERVER CONFIGURATION",
          RDS_LABEL_IP: "IP ADDRESS",
          RDS_LABEL_PORT: "PORT",
          RDS_LABEL_PASSWORD: "DIRECTOR PASSWORD",
          RDS_PASSWORD_DISABLED_ALREADY_AUTH: "Already authenticated",
          RDS_BTN_SAVE_RETRY: "SAVE & RETRY",
          RDS_BTN_CANCEL: "CANCEL",
          RDS_QUOTE_1: "MOCK STABLE QUOTE FOR TESTING",
          ...Object.fromEntries(
            Array.from({ length: 30 }, (_, i) => [
              `RDS_QUOTE_${i + 1}`,
              "MOCK STABLE QUOTE FOR TESTING",
            ]),
          ),
        }),
      });
    });

    await page.goto("/");
    await TestSetupHelper.disableAnimations(page);

    const container = page.locator(".shell-container");
    const harness = new RacedaySetupHarnessE2e(container);

    await page.locator(".splash-screen").waitFor({ state: "visible" });
    await page.locator(".quote-text").waitFor({ state: "visible" });
    await page.locator(".client-version").waitFor({ state: "visible" });
    await page.locator(".server-version").waitFor({ state: "visible" });

    await page.clock.runFor(2000);
    await Promise.race([
      page.evaluate(() => document.fonts.ready),
      new Promise<void>((resolve) => setTimeout(resolve, 2000)),
    ]).catch((err) => {
      console.warn("Splash Screen visual test: font ready wait failed:", err);
    });

    await page.addStyleTag({
      content: `
        .progress-bar-container { visibility: hidden !important; }
        .splash-screen { transition: none !important; }
      `,
    });

    return harness;
  }

  test("should display server config modal correctly", async ({ page }) => {
    const harness = await setupSplashForModal(page);

    await harness.clickServerConfig();

    await page.clock.runFor(1000);

    await page.locator(".server-config-modal").waitFor({ state: "visible" });
    await page
      .locator(".server-config-modal input")
      .first()
      .waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((f) => requestAnimationFrame(f)));

    await expect(page.locator(".server-config-modal")).toHaveScreenshot(
      "server-config-modal.png",
      {
        animations: "disabled",
      },
    );
  });
});
