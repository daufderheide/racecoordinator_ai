import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { AssetManagerHarnessE2e } from "../testing/asset-manager.harness.e2e";

test.describe("Audio Set Editor Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.addStyleTag({
      content: ".connection-lost-overlay { display: none !important; }",
    });
  });

  test("should open new audio set editor", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".active-db-name").waitFor({ state: "visible" });
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const harness = new AssetManagerHarnessE2e(
      page.locator("app-asset-manager"),
    );
    await harness.clickNewAudioSet();

    const modal = page.locator("app-audio-set-editor .modal-content");
    await modal.waitFor({ state: "visible" });
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);

    await expect(modal).toHaveScreenshot("audio-set-editor-new.png");
  });
});
