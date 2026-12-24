import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

/**
 * Race History is a page now (Home > Race History on Race Day Setup navigates
 * to /race-history). The page reuses the dialog's logic, so its visuals are
 * kept with the dialog's tests.
 */
async function openRaceHistoryPage(page: Page, raceName = "Daytona") {
  const setupMenu = page.locator('[data-testid="setup-menu-setup"]');
  await expect(setupMenu).toBeVisible();
  await setupMenu.click();

  const historyMenuItem = page.locator('[data-testid="menu-race-history"]');
  await expect(historyMenuItem).toBeVisible();
  await historyMenuItem.click();

  await expect(page).toHaveURL(/\/race-history/);
  const historyPage = page.locator("app-race-history .race-history-page");
  await expect(historyPage).toBeVisible();

  const raceItem = historyPage
    .locator("button.saved-list-item")
    .filter({ hasText: raceName });
  await expect(raceItem).toBeVisible();
  await raceItem.click();
  await expect(raceItem).toHaveClass(/active/);
  await expect(historyPage.locator("#race-history-band")).toContainText(
    raceName,
  );

  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  await page.mouse.move(0, 0);
  await TestSetupHelper.disableAnimations(page);
  return historyPage;
}

test.describe("Race History Page Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page, {
      skipIntro: true,
      walkthroughSeen: true,
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/raceday-setup"),
    );
    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator(".setup-container")).toBeVisible({
      timeout: 15000,
    });
  });

  test("should display race history page with ineligible lap counts", async ({
    page,
  }) => {
    const historyPage = await openRaceHistoryPage(page);
    // Daytona has 2 ineligible laps; the Lap records card summarises them.
    await expect(
      historyPage.locator("#race-history-records-section .card-header"),
    ).toContainText("2");

    await expect(historyPage).toHaveScreenshot("race-history-dialog.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("should filter race history list by search term", async ({ page }) => {
    const historyPage = await openRaceHistoryPage(page);

    const searchInput = historyPage.locator("#race-history-search");
    await expect(searchInput).toBeVisible();
    await searchInput.fill("Daytona");
    await expect(historyPage.locator("button.saved-list-item")).toHaveCount(1);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());

    await expect(historyPage).toHaveScreenshot(
      "race-history-dialog-filtered.png",
      {
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
      },
    );
  });

  test("should display expanded race details with export package button", async ({
    page,
  }) => {
    const historyPage = await openRaceHistoryPage(page);

    const shareCard = historyPage.locator("#race-history-share-section");
    await shareCard.scrollIntoViewIfNeeded();
    await expect(shareCard.locator(".btn-export-package")).toBeVisible();
    await expect(
      historyPage.locator("#race-history-runs-section .run-row").first(),
    ).toBeVisible();

    await expect(historyPage).toHaveScreenshot(
      "race-history-dialog-expanded.png",
      {
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
      },
    );
  });
});

test.describe("Race History Page Visuals - German Locale", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page, {
      skipIntro: true,
      walkthroughSeen: true,
    });
    await TestSetupHelper.setupSettings(page, { language: "de" });

    await page.setViewportSize({ width: 1280, height: 800 });
    await TestSetupHelper.waitForLocalization(
      page,
      "de",
      page.goto("/raceday-setup"),
    );
    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator(".setup-container")).toBeVisible({
      timeout: 15000,
    });
  });

  test("should display race history page with German date format", async ({
    page,
  }) => {
    const historyPage = await openRaceHistoryPage(page);
    await expect(
      historyPage.locator("#race-history-runs-section .run-row .col-date"),
    ).not.toHaveCount(0);

    await expect(historyPage).toHaveScreenshot("race-history-dialog-de.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });
});
