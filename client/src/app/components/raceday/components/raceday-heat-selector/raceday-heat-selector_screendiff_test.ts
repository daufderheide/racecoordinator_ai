import { expect, Page, test } from "@playwright/test";
import { buildRichResultsRaceData } from "@app/components/raceday/testing/results-windows-mocks.helper";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openHeatSelector(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    language: lang,
    racedayLayout: {
      baseWidth: 1600,
      baseHeight: 900,
      widgets: [
        {
          id: "w-heat-selector",
          widgetType: "heat-selector",
          x: 60,
          y: 60,
          width: 420,
          height: 64,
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
    "app-raceday-heat-selector .heat-selector-widget",
  );
  await expect(widget).toBeVisible();
  await expect(widget.locator(".selected-text")).toContainText("1");
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return widget;
}

test.describe("Raceday Heat Selector Widget Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display heat selector widget", async ({ page }) => {
    const widget = await openHeatSelector(page, "en");

    await expect(widget).toHaveScreenshot("raceday-heat-selector.png", {
      animations: "disabled",
    });
  });

  test("should display heat selector widget in French stress locale", async ({
    page,
  }) => {
    const widget = await openHeatSelector(page, "fr");

    await expect(widget).toHaveScreenshot("raceday-heat-selector-fr.png", {
      animations: "disabled",
    });
  });
});
