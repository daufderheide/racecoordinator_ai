import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { EloExplorerHelper } from "../testing/elo-explorer_helper";

test.describe("ELO Reset Modal Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await EloExplorerHelper.setupExplorerMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should render non-destructive ELO reset modal", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/elo-explorer"),
    );

    await page.locator("#reset-btn").click();
    const modal = page.locator("app-elo-reset-modal .modal-content");
    await modal.waitFor({ state: "visible" });
    await page.locator("#elo-reset-modal-title").waitFor({ state: "visible" });
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);

    await expect(modal).toHaveScreenshot("elo-reset-modal.png", {
      maxDiffPixelRatio: 0.05,
    });
  });
});
