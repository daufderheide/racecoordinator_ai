import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import {
  buildResultsCustomUIs,
  buildRichResultsRaceData,
  setupResultsHttpMocks,
} from "./testing/results-windows-mocks.helper";

async function openResultsWindow(
  page: Page,
  routePath: string,
  readySelector: string,
  locale = "en",
): Promise<void> {
  if (locale !== "en") {
    await TestSetupHelper.setupSettings(page, { language: locale });
  }
  await TestSetupHelper.waitForLocalization(page, locale, page.goto(routePath));
  await TestSetupHelper.mockRaceData(page, buildRichResultsRaceData());
  await page.locator(readySelector).first().waitFor({ state: "visible" });
  await TestSetupHelper.waitForImagesLoaded(page.locator(".dashboard-wrapper"));
  await TestSetupHelper.disableAnimations(page);
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.mouse.move(0, 0);
}

async function scrollBodyToBottom(page: Page): Promise<void> {
  await page.locator(".raceday-body-scroll").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.evaluate(() => new Promise(requestAnimationFrame));
}

test.describe("Default Results & Data Windows Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupSeasonMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page, buildResultsCustomUIs());
    await setupResultsHttpMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should render Heat Results default window", async ({ page }) => {
    await openResultsWindow(page, "/heat-results", "app-raceday-lap-bar-chart");
    await expect(page).toHaveScreenshot("heat-results-window.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Heat Results scrolled to bottom graphs", async ({
    page,
  }) => {
    await openResultsWindow(page, "/heat-results", ".graph-svg");
    await scrollBodyToBottom(page);
    await expect(page).toHaveScreenshot("heat-results-scrolled.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Race Results default window", async ({ page }) => {
    await openResultsWindow(page, "/race-results", "app-raceday-lane-column");
    await expect(page).toHaveScreenshot("race-results-window.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Race Results scrolled to track records", async ({
    page,
  }) => {
    await openResultsWindow(page, "/race-results", "app-raceday-track-records");
    await scrollBodyToBottom(page);
    await expect(page).toHaveScreenshot("race-results-scrolled.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Season Results default window", async ({ page }) => {
    await openResultsWindow(
      page,
      "/season-results?id=s_active",
      "app-raceday-season-race-breakdown .breakdown-race-card",
    );
    await expect(page).toHaveScreenshot("season-results-window.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Prediction Results default window", async ({ page }) => {
    await openResultsWindow(
      page,
      "/prediction-results",
      "app-raceday-prediction-table .prediction-table tbody tr",
    );
    await expect(page).toHaveScreenshot("prediction-results-window.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render ELO Rankings default window", async ({ page }) => {
    await openResultsWindow(
      page,
      "/elo-rankings",
      "app-raceday-elo-table table.elo-table tbody tr",
    );
    await expect(page).toHaveScreenshot("elo-rankings-window.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Driver Results default window", async ({ page }) => {
    await openResultsWindow(
      page,
      "/driver-results/d1",
      "app-raceday-driver-heat-participations",
    );
    await expect(page).toHaveScreenshot("driver-results-window.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });

  test("should render Heat Results default window in French stress locale", async ({
    page,
  }) => {
    await openResultsWindow(
      page,
      "/heat-results",
      "app-raceday-lap-bar-chart",
      "fr",
    );
    await expect(page).toHaveScreenshot("heat-results-window-fr.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 5000,
    });
  });
});
