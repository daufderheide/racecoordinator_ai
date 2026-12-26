import { expect, Page, test } from "@playwright/test";
import {
  buildRichResultsRaceData,
  setupResultsHttpMocks,
} from "@app/components/raceday/testing/results-windows-mocks.helper";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openRaceLineGraph(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    language: lang,
    racedayLayout: {
      baseWidth: 1600,
      baseHeight: 900,
      widgets: [
        {
          id: "w-race-line-graph",
          widgetType: "race-line-graph",
          x: 60,
          y: 60,
          width: 720,
          height: 380,
          zIndex: 1,
          scaleMode: "auto",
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
    "app-raceday-race-line-graph .race-line-graph-widget",
  );
  await expect(widget).toBeVisible();
  await expect(widget.locator(".graph-svg path").first()).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return widget;
}

test.describe("Raceday Race Line Graph Widget Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await setupResultsHttpMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display race line graph widget", async ({ page }) => {
    const widget = await openRaceLineGraph(page, "en");

    await expect(widget).toHaveScreenshot("raceday-race-line-graph.png", {
      animations: "disabled",
    });
  });

  test("should display race line graph widget in French stress locale", async ({
    page,
  }) => {
    const widget = await openRaceLineGraph(page, "fr");

    await expect(widget).toHaveScreenshot("raceday-race-line-graph-fr.png", {
      animations: "disabled",
    });
  });
});
