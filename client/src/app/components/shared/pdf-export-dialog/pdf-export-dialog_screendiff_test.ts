import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openPdfExportDialog(page: Page, lang = "en") {
  if (lang !== "en") {
    await TestSetupHelper.setupSettings(page, { language: lang });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/default-raceday"),
  );

  const fileMenuBtn = page
    .locator("app-raceday-menu-bar .menu-wrapper")
    .first()
    .locator("button.menu-button-top");
  await expect(fileMenuBtn).toBeVisible();
  await fileMenuBtn.click();

  const pdfMenuItem = page
    .locator("app-raceday-menu-bar .menu-dropdown .menu-item")
    .filter({ hasText: "PDF" });
  await expect(pdfMenuItem).toBeVisible();
  await pdfMenuItem.click();

  const modal = page.locator("#pdf-export-modal-content");
  await expect(modal).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("PDF Export Dialog Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("should display PDF export options dialog", async ({ page }) => {
    const modal = await openPdfExportDialog(page, "en");

    await expect(modal).toHaveScreenshot("pdf-export-dialog.png", {
      animations: "disabled",
    });
  });

  test("should display PDF export options dialog in French stress locale", async ({
    page,
  }) => {
    const modal = await openPdfExportDialog(page, "fr");

    await expect(modal).toHaveScreenshot("pdf-export-dialog-fr.png", {
      animations: "disabled",
    });
  });
});
