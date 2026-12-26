import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openNewLayoutModal(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    layoutEditorHelpShown: true,
    uiEditorHelpShown: true,
    language: lang,
  });

  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/layout-editor"),
  );

  const addBtn = page.locator("#add-item-btn");
  await expect(addBtn).toBeVisible();
  await addBtn.click();

  const modal = page.locator("#new-layout-modal-content");
  await expect(modal).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("New Layout Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("should display new layout template picker modal", async ({ page }) => {
    const modal = await openNewLayoutModal(page, "en");

    await expect(modal).toHaveScreenshot("new-layout-modal.png", {
      animations: "disabled",
    });
  });

  test("should display new layout template picker modal in French stress locale", async ({
    page,
  }) => {
    const modal = await openNewLayoutModal(page, "fr");

    await expect(modal).toHaveScreenshot("new-layout-modal-fr.png", {
      animations: "disabled",
    });
  });
});
