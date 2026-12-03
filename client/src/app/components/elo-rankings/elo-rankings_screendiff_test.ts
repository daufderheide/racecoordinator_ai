import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { EloRankingsHelper } from "./testing/elo-rankings_helper";

test.describe("ELO Rankings Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should render pre-race ELO rankings", async ({ page }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createPreRaceMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    await page.locator(".elo-table").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-rankings-pre-race.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render live ELO rankings with expanded head-to-head matchups", async ({
    page,
  }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createLiveRaceMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    await page.locator(".elo-table").waitFor({ state: "visible" });
    await page.locator(".driver-row").first().click();
    await page.locator(".matchups-drawer-row").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-rankings-live-matchups.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should filter to current race on unranked demo race", async ({
    page,
  }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createUnrankedDemoMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    await page.locator(".unranked-banner").waitFor({ state: "visible" });
    await page.locator(".filter-pill").nth(1).click();
    await page.locator(".elo-table").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot(
      "elo-rankings-current-race-unranked.png",
      {
        maxDiffPixelRatio: 0.05,
      },
    );
  });

  test("should render global leaderboard when no race is active", async ({
    page,
  }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createGlobalIdleMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    await page.locator(".elo-table").waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-rankings-global-idle.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should keep sticky table header opaque when scrolling", async ({
    page,
  }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createLongListMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    const wrapper = page.locator(".table-wrapper");
    await wrapper.waitFor({ state: "visible" });
    await wrapper.evaluate((el) => {
      el.scrollTop = 240;
    });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-rankings-scrolled-header.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should switch to individual race ELO tab", async ({ page }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createLiveRaceMockData(),
      EloRankingsHelper.createRaceScopedLiveMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    await page.locator(".elo-table").waitFor({ state: "visible" });
    await page.locator(".filter-pill").nth(2).click();
    await page
      .locator(".elo-table .rating-main", { hasText: "1528.4" })
      .waitFor({ state: "visible" });
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-rankings-race-scope.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should render ELO rating over time graph with race names and timestamps", async ({
    page,
  }) => {
    await EloRankingsHelper.injectMockLiveRatings(
      page,
      EloRankingsHelper.createHistoryGraphMockData(),
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-rankings"),
    );

    const graphSection = page.locator(
      "app-elo-history-graph .graphs-container",
    );
    await graphSection.waitFor({ state: "visible" });
    await graphSection.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("elo-rankings-history-graph.png", {
      maxDiffPixelRatio: 0.05,
    });
  });
});
