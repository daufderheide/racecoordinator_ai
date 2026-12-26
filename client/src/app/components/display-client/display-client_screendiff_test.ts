import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openDisplayClient(page: Page, lang = "en") {
  if (lang !== "en") {
    await TestSetupHelper.setupSettings(page, { language: lang });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/display-client"),
  );

  const card = page.locator(".display-card");
  await expect(card).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return card;
}

test.describe("Display Client Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("should display display client launcher card", async ({ page }) => {
    const card = await openDisplayClient(page, "en");

    await expect(card).toHaveScreenshot("display-client.png", {
      animations: "disabled",
    });
  });

  test("should display display client launcher card in French stress locale", async ({
    page,
  }) => {
    const card = await openDisplayClient(page, "fr");

    await expect(card).toHaveScreenshot("display-client-fr.png", {
      animations: "disabled",
    });
  });
});
