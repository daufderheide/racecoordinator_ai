import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

/** Opens an editor page without an id, so it shows the overview of all items. */
async function openOverview(page: Page, route: string) {
  await page.setViewportSize({ width: 1600, height: 900 });
  await TestSetupHelper.setupStandardMocks(page, {
    skipIntro: true,
    cars: true,
  });
  await TestSetupHelper.setupEloRankingMocks(page);
  await TestSetupHelper.waitForLocalization(page, "en", page.goto(route));
  await page
    .locator("app-entity-overview .ov-card")
    .first()
    .waitFor({ state: "visible", timeout: 15000 });
  await page.mouse.move(0, 0);
  await TestSetupHelper.disableAnimations(page);
}

test.describe("Teams and Slotcars overviews", () => {
  test.use({ locale: "en" });

  for (const [route, name] of [
    ["/team-editor", "teams"],
    ["/car-editor", "cars"],
  ]) {
    test(`shows the ${name} overview`, async ({ page }) => {
      await openOverview(page, route);
      await expect(page).toHaveScreenshot(`overview-${name}.png`, {
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
      });
    });
  }
});
