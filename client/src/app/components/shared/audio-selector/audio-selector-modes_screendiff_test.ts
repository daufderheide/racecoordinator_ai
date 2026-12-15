import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openRaceAudioSection(page: Page) {
  // Navigate to Race Editor for r1 in edit mode
  await TestSetupHelper.waitForLocalization(
    page,
    "en",
    page.goto("/race-editor?id=r1&driverCount=4"),
  );
  await page.locator(".page-container").waitFor();
  await page.locator(".loader-overlay").waitFor({ state: "hidden" });

  await page.locator("#edit-track-btn").click();
  await expect(page.locator("#race-name-input")).toBeEnabled();
  await TestSetupHelper.blurActiveElement(page);
  await TestSetupHelper.disableAnimations(page);

  const audioSection = page.locator("#media-audio-section");
  await audioSection.waitFor({ state: "visible" });

  const audioGrid = audioSection.locator(".race-audio-grid");
  if (!(await audioGrid.isVisible())) {
    const audioHeader = audioSection.locator(".section-header");
    await audioHeader.scrollIntoViewIfNeeded();
    await audioHeader.click();
    await audioGrid.waitFor({ state: "visible" });
  }

  return audioGrid;
}

test.describe("Audio Selector Modes Visuals", () => {
  test.beforeEach(async ({ page }) => {
    // Setup standard mocks
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.setupFileSystemMock(page, {});

    await TestSetupHelper.setupSettings(page, {
      raceEditorHelpShown: true,
      layoutEditorHelpShown: true,
    });

    await page.addInitScript(() => {
      localStorage.removeItem("rc.last_edited_race_id");
    });

    await TestSetupHelper.disableAnimations(page);
  });

  test("should display audio selector in single mode", async ({ page }) => {
    const audioGrid = await openRaceAudioSection(page);

    // Find the Yellow Flag audio selector (which is mode="single")
    const yellowFlagSelector = audioGrid.locator("#help-race-audio-yellowflag");
    await yellowFlagSelector.waitFor({ state: "visible" });
    await yellowFlagSelector.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);

    // Take screenshot — the image validates that Preset, TTS, None are shown and Audio Set is not
    await expect(yellowFlagSelector).toHaveScreenshot(
      "audio-selector-single-mode.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 10000,
        animations: "disabled",
      },
    );
  });

  test("should display audio selector in set mode", async ({ page }) => {
    const audioGrid = await openRaceAudioSection(page);

    // Find the Countdown Audio Set selector (which is mode="set")
    const countdownSelector = audioGrid.locator("#help-race-audio-countdown");
    await countdownSelector.waitFor({ state: "visible" });
    await countdownSelector.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);

    // Take screenshot — the image validates that Audio Set and None are shown, Preset and TTS are not
    await expect(countdownSelector).toHaveScreenshot(
      "audio-selector-set-mode.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 10000,
        animations: "disabled",
      },
    );
  });
});
