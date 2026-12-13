import { expect, test } from "@playwright/test";
import { DefaultRacedaySetupHarnessE2e } from "@app/components/raceday-setup/testing/default-raceday-setup.harness.e2e";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { SeasonSummaryHarnessBase } from "./testing/season-summary.harness.base";

test.describe("Season Summary Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupEloRankingMocks(page);
    await TestSetupHelper.setupLocalStorage(page, {
      racedaySetupWalkthroughSeen: true,
      language: "en",
    });
    await page.setViewportSize({ width: 1600, height: 900 });
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.disableAnimations(page);
  });

  async function openSetupAndSelectSeason(page: any, seasonName: string) {
    await TestSetupHelper.waitForLocalization(page, "en", page.goto("/"));
    await page.locator(".setup-container").waitFor({ state: "visible" });
    const splashScreen = page.locator(".splash-screen");
    if ((await splashScreen.count()) > 0) {
      await splashScreen.waitFor({ state: "hidden" });
    }
    const harness = new DefaultRacedaySetupHarnessE2e(
      page.locator(".setup-container"),
    );
    await harness.selectSeason(seasonName);
    const summaryHost = page.locator(SeasonSummaryHarnessBase.hostSelector);
    await summaryHost.waitFor({ state: "visible" });
    await TestSetupHelper.disableAnimations(page);
    return summaryHost;
  }

  test("should display season summary with no races run in season", async ({
    page,
  }) => {
    const summaryHost = await openSetupAndSelectSeason(
      page,
      "2026 Empty Championship",
    );
    await summaryHost
      .locator(SeasonSummaryHarnessBase.selectors.emptyStandings)
      .waitFor({ state: "visible" });

    await expect(summaryHost).toHaveScreenshot("season-summary-no-races.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display season summary with standings and demo badge", async ({
    page,
  }) => {
    const summaryHost = await openSetupAndSelectSeason(
      page,
      "2026 Pro GT Championship",
    );
    await summaryHost
      .locator(SeasonSummaryHarnessBase.selectors.standingsWrapper)
      .waitFor({ state: "visible" });

    await expect(summaryHost).toHaveScreenshot("season-summary-races-run.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });
});
