import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openDemoConfigModal(page: Page, lang = "en") {
  await TestSetupHelper.setupStandardMocks(page, {
    skipIntro: true,
    walkthroughSeen: true,
  });
  await TestSetupHelper.setupSettings(page, {
    recentRaceIds: ["r1", "r2"],
    selectedDriverIds: ["d1", "d2"],
    racedaySetupWalkthroughSeen: true,
    language: lang,
  });

  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/raceday-setup"),
  );
  await expect(page.locator(".setup-container")).toBeVisible({
    timeout: 15000,
  });
  await TestSetupHelper.disableAnimations(page);

  const gearBtn = page.locator("#demo-settings-btn");
  await expect(gearBtn).toBeVisible();
  await gearBtn.click();

  const modal = page.locator("app-demo-config-modal .demo-config-modal");
  await expect(modal).toBeVisible();
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("Demo Config Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("should display demo race configuration modal", async ({ page }) => {
    const modal = await openDemoConfigModal(page, "en");

    await expect(modal).toHaveScreenshot("demo-config-modal.png", {
      animations: "disabled",
    });
  });

  test("should display demo race configuration modal in French stress locale", async ({
    page,
  }) => {
    const modal = await openDemoConfigModal(page, "fr");

    await expect(modal).toHaveScreenshot("demo-config-modal-fr.png", {
      animations: "disabled",
    });
  });
});
