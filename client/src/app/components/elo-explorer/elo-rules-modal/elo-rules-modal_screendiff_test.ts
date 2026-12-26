import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { EloExplorerHelper } from "../testing/elo-explorer_helper";

async function openEloRulesModal(page: Page, lang = "en") {
  if (lang !== "en") {
    await TestSetupHelper.setupSettings(page, { language: lang });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/elo-explorer"),
  );

  const trigger = page.locator("#elo-rules-trigger-btn");
  await expect(trigger).toBeVisible();
  await trigger.click();

  const modal = page.locator("app-elo-rules-modal .modal-content");
  await expect(modal).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("ELO Rules Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await EloExplorerHelper.setupExplorerMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("should display ELO rules configuration modal", async ({ page }) => {
    const modal = await openEloRulesModal(page, "en");

    await expect(modal).toHaveScreenshot("elo-rules-modal.png", {
      animations: "disabled",
    });
  });

  test("should display ELO rules configuration modal in French stress locale", async ({
    page,
  }) => {
    const modal = await openEloRulesModal(page, "fr");

    await expect(modal).toHaveScreenshot("elo-rules-modal-fr.png", {
      animations: "disabled",
    });
  });
});
