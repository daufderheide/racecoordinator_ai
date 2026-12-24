import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

/** Opens Race Day Setup (the Steps page), with Alice and Bob racing. */
async function openSteps(page: Page, viewport = { width: 1600, height: 900 }) {
  await page.setViewportSize(viewport);
  await TestSetupHelper.setupStandardMocks(page);
  await TestSetupHelper.setupEloRankingMocks(page);
  await TestSetupHelper.setupLocalStorage(page, {
    recentRaceIds: ["r1", "r2"],
    selectedDriverIds: ["d1", "d2"],
    racedaySetupWalkthroughSeen: true,
    language: "en",
  });
  await TestSetupHelper.waitForLocalization(page, "en", page.goto("/"));
  await page
    .locator("app-raceday-steps-layout")
    .waitFor({ state: "visible", timeout: 15000 });
  await expect(page.getByText("The Rocket").first()).toBeVisible();
  await expect(
    page.locator("#rdl-racing-list .rdl-first").first(),
  ).toBeVisible();
  await page.mouse.move(0, 0);
  await TestSetupHelper.disableAnimations(page);
}

test.describe("Race Day Setup page", () => {
  test.use({ locale: "en" });

  test("shows the Steps page", async ({ page }) => {
    await openSteps(page);
    await expect(page).toHaveScreenshot("raceday-layout-steps.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("fits the Steps page on a small screen", async ({ page }) => {
    await openSteps(page, { width: 1366, height: 768 });
    await expect(page).toHaveScreenshot("raceday-layout-steps-small.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });
});
