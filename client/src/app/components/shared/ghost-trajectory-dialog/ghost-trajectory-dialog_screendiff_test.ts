import { expect, Page, test } from "@playwright/test";
import {
  buildResultsCustomUIs,
  buildRichResultsRaceData,
  setupResultsHttpMocks,
} from "@app/components/raceday/testing/results-windows-mocks.helper";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openTrajectoryDialog(page: Page, lang = "en") {
  if (lang !== "en") {
    await TestSetupHelper.setupSettings(page, { language: lang });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/driver-results/d1"),
  );
  await TestSetupHelper.mockRaceData(page, buildRichResultsRaceData());

  const trigger = page.locator(
    "app-raceday-driver-overall-standing button.trajectory-btn",
  );
  await expect(trigger).toBeVisible();
  await trigger.click();

  const modal = page.locator(
    "app-ghost-trajectory-dialog .trajectory-modal-container",
  );
  await expect(modal).toBeVisible();
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  return modal;
}

test.describe("Ghost Trajectory Dialog Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupSeasonMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page, buildResultsCustomUIs());
    await setupResultsHttpMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display ghost trajectory comparison modal", async ({ page }) => {
    const modal = await openTrajectoryDialog(page, "en");

    await expect(modal).toHaveScreenshot("ghost-trajectory-dialog.png", {
      animations: "disabled",
    });
  });

  test("should display ghost trajectory modal in French stress locale", async ({
    page,
  }) => {
    const modal = await openTrajectoryDialog(page, "fr");

    await expect(modal).toHaveScreenshot("ghost-trajectory-dialog-fr.png", {
      animations: "disabled",
    });
  });
});
