import { expect, Page, test } from "@playwright/test";
import { buildRichResultsRaceData } from "@app/components/raceday/testing/results-windows-mocks.helper";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openLapHistoryList(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    language: lang,
    racedayLayout: {
      baseWidth: 1600,
      baseHeight: 900,
      widgets: [
        {
          id: "w-lap-history",
          widgetType: "lap-history-list",
          x: 60,
          y: 60,
          width: 440,
          height: 380,
          zIndex: 1,
          scaleMode: "auto",
          customSettings: {
            driverSource: "lane",
            heatSource: "current",
            targetIndex: 0,
          },
        },
      ],
    },
  });

  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/default-raceday"),
  );
  await TestSetupHelper.mockRaceData(page, buildRichResultsRaceData());

  const widget = page.locator(
    "app-raceday-lap-history-list .lap-history-list-widget",
  );
  await expect(widget).toBeVisible();
  await expect(widget.locator(".lap-history-card").first()).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return widget;
}

test.describe("Raceday Lap History List Widget Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display lap history list with lap times and segments", async ({
    page,
  }) => {
    const widget = await openLapHistoryList(page, "en");

    await expect(widget).toHaveScreenshot("raceday-lap-history-list.png", {
      animations: "disabled",
    });
  });

  test("should display lap history list in French stress locale", async ({
    page,
  }) => {
    const widget = await openLapHistoryList(page, "fr");

    await expect(widget).toHaveScreenshot("raceday-lap-history-list-fr.png", {
      animations: "disabled",
    });
  });
});
