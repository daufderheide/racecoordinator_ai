import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openStatusBanner(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    language: lang,
    racedayLayout: {
      baseWidth: 1600,
      baseHeight: 900,
      widgets: [
        {
          id: "w-status-banner",
          widgetType: "status-banner",
          x: 60,
          y: 60,
          width: 900,
          height: 64,
          zIndex: 1,
          scaleMode: "auto",
          customSettings: {
            bannerSource: "custom",
            customText: "RD_BANNER_PAST_RACE_REVIEW",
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
  const banner = page.locator(
    "app-raceday-status-banner .status-banner-widget",
  );
  await expect(banner).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return banner;
}

test.describe("Raceday Status Banner Widget Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display status banner widget", async ({ page }) => {
    const banner = await openStatusBanner(page, "en");

    await expect(banner).toHaveScreenshot("raceday-status-banner.png", {
      animations: "disabled",
    });
  });

  test("should display status banner widget in French stress locale", async ({
    page,
  }) => {
    const banner = await openStatusBanner(page, "fr");

    await expect(banner).toHaveScreenshot("raceday-status-banner-fr.png", {
      animations: "disabled",
    });
  });
});
