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

test.describe("Drivers, Teams and Slotcars overviews", () => {
  test.use({ locale: "en" });

  for (const [route, name] of [
    ["/driver-editor", "drivers"],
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

  test("shows the drivers as a list", async ({ page }) => {
    await openOverview(page, "/driver-editor");
    await page.locator('app-entity-overview [title="List"]').click();
    await expect(page).toHaveScreenshot("overview-drivers-list.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("narrows the drivers with the search box", async ({ page }) => {
    await openOverview(page, "/driver-editor");
    await page.locator("#overview-search").fill("ali");
    await expect(page).toHaveScreenshot("overview-drivers-search.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });
});
