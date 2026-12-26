import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openAudioUnlockBanner(page: Page, lang = "en") {
  await TestSetupHelper.setupStandardMocks(page, {
    skipIntro: true,
    walkthroughSeen: true,
  });
  await TestSetupHelper.setupSettings(page, {
    racedaySetupWalkthroughSeen: true,
    language: lang,
  });

  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/raceday-setup"),
  );
  await expect(page.locator(".setup-container")).toBeVisible({
    timeout: 15000,
  });
  await TestSetupHelper.disableAnimations(page);

  const banner = page.locator("app-audio-unlock-prompt .audio-unlock-banner");
  await expect(banner).toBeVisible();
  return banner;
}

test.describe("Audio Unlock Prompt Visuals", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });

  test("should display mobile tap-to-enable audio banner", async ({ page }) => {
    const banner = await openAudioUnlockBanner(page, "en");

    await expect(banner).toHaveScreenshot("audio-unlock-prompt.png", {
      animations: "disabled",
    });
  });

  test("should display mobile audio banner in French stress locale", async ({
    page,
  }) => {
    const banner = await openAudioUnlockBanner(page, "fr");

    await expect(banner).toHaveScreenshot("audio-unlock-prompt-fr.png", {
      animations: "disabled",
    });
  });
});
