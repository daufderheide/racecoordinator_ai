import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openDriverAudioOverridesModal(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    language: lang,
    layoutEditorHelpShown: true,
    uiEditorHelpShown: true,
  });

  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/layout-editor"),
  );
  const triggerBtn = page.locator("#btn-driver-audio-overrides");
  await expect(triggerBtn).toBeVisible();
  await triggerBtn.click();

  const modal = page.locator("#driver-audio-overrides-modal");
  await expect(modal).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("Driver Audio Config Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.setupFileSystemMock(page, {});
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display driver audio overrides modal", async ({ page }) => {
    const modal = await openDriverAudioOverridesModal(page, "en");

    await expect(modal).toHaveScreenshot("driver-audio-overrides.png", {
      animations: "disabled",
    });
  });

  test("should display driver audio overrides modal in French stress locale", async ({
    page,
  }) => {
    const modal = await openDriverAudioOverridesModal(page, "fr");

    await expect(modal).toHaveScreenshot("driver-audio-overrides-fr.png", {
      animations: "disabled",
    });
  });
});
