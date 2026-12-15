import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

type Layout = "steps" | "grid" | "cards";

/** Opens Race Day Setup in one of the new looks, with Alice and Bob racing. */
async function openLayout(
  page: Page,
  layout: Layout,
  viewport = { width: 1600, height: 900 },
) {
  await page.setViewportSize(viewport);
  await TestSetupHelper.setupStandardMocks(page, {
    racedaySetupLayout: layout,
  });
  await TestSetupHelper.setupEloRankingMocks(page);
  await TestSetupHelper.setupLocalStorage(page, {
    recentRaceIds: ["r1", "r2"],
    selectedDriverIds: ["d1", "d2"],
    racedaySetupWalkthroughSeen: true,
    racedaySetupLayout: layout,
    language: "en",
  });
  await TestSetupHelper.waitForLocalization(page, "en", page.goto("/"));
  await page
    .locator(`app-raceday-${layout}-layout`)
    .waitFor({ state: "visible", timeout: 15000 });
  await expect(page.getByText("Alice").first()).toBeVisible();
  await page.mouse.move(0, 0);
  await TestSetupHelper.disableAnimations(page);
}

test.describe("Race Day Setup layouts", () => {
  test.use({ locale: "en" });

  for (const layout of ["steps", "grid", "cards"] as Layout[]) {
    test(`shows the ${layout} layout`, async ({ page }) => {
      await openLayout(page, layout);
      await expect(page).toHaveScreenshot(`raceday-layout-${layout}.png`, {
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
      });
    });

    test(`fits the ${layout} layout on a small screen`, async ({ page }) => {
      await openLayout(page, layout, { width: 1366, height: 768 });
      await expect(page).toHaveScreenshot(
        `raceday-layout-${layout}-small.png`,
        { maxDiffPixelRatio: 0.05, animations: "disabled" },
      );
    });
  }

  test("shows numbered empty lanes and compact lists in Classic on a small screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupEloRankingMocks(page);
    await TestSetupHelper.setupLocalStorage(page, {
      selectedDriverIds: ["d1", "d2"],
      racedaySetupWalkthroughSeen: true,
      racedaySetupLayout: "classic",
      language: "en",
    });
    await TestSetupHelper.waitForLocalization(page, "en", page.goto("/"));
    await page.locator(".classic-split").waitFor({ state: "visible" });
    await expect(page.getByText("Alice").first()).toBeVisible();
    await page.mouse.move(0, 0);
    await TestSetupHelper.disableAnimations(page);
    await expect(page).toHaveScreenshot("raceday-layout-classic-small.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });
});
