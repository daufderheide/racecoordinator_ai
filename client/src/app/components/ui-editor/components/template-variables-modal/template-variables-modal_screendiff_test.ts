import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openTemplateVariablesModal(page: Page, lang = "en") {
  await TestSetupHelper.setupSettings(page, {
    language: lang,
    uiEditorHelpShown: true,
    layoutEditorHelpShown: true,
  });

  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/ui-editor"),
  );
  const editor = page.locator(".ue-container");
  await editor.waitFor({ state: "visible" });
  await TestSetupHelper.disableAnimations(page);

  const varsBtn = page
    .locator(
      "#help-export-template .directory-actions button.ue-btn:not(.reset)",
    )
    .nth(3);
  await varsBtn.scrollIntoViewIfNeeded();
  await expect(varsBtn).toBeVisible();
  await varsBtn.click();

  const modal = page.locator("app-template-variables-modal .modal-dialog");
  await expect(modal).toBeVisible();
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("Template Variables Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await page.addInitScript(() => {
      localStorage.removeItem("ui_editor_expanders");
    });
    await TestSetupHelper.setupFileSystemMock(page, {});
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display Excel template variables reference modal", async ({
    page,
  }) => {
    const modal = await openTemplateVariablesModal(page, "en");

    await expect(modal).toHaveScreenshot("template-variables-modal.png", {
      animations: "disabled",
    });
  });

  test("should display Excel template variables modal in French stress locale", async ({
    page,
  }) => {
    const modal = await openTemplateVariablesModal(page, "fr");

    await expect(modal).toHaveScreenshot("template-variables-modal-fr.png", {
      animations: "disabled",
    });
  });
});
