import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openShortcutsSheet(page: Page, lang = "en") {
  await TestSetupHelper.setupStandardMocks(page, {
    skipIntro: true,
    walkthroughSeen: true,
  });
  if (lang !== "en") {
    await TestSetupHelper.setupSettings(page, {
      racedaySetupWalkthroughSeen: true,
      language: lang,
    });
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  await TestSetupHelper.waitForLocalization(
    page,
    lang,
    page.goto("/raceday-setup"),
  );
  await TestSetupHelper.disableAnimations(page);
  await expect(page.locator(".setup-container")).toBeVisible({
    timeout: 15000,
  });
  await TestSetupHelper.blurActiveElement(page);

  await page.keyboard.press("?");
  const sheet = page.locator("#keyboard-shortcuts-sheet .ks-sheet");
  await expect(sheet).toBeVisible();
  await expect(page.locator("#keyboard-shortcuts-close")).toBeFocused();
  await TestSetupHelper.blurActiveElement(page);
  return sheet;
}

test.describe("Shortcuts Sheet Visuals", () => {
  test("should display keyboard shortcuts sheet", async ({ page }) => {
    const sheet = await openShortcutsSheet(page, "en");

    await expect(sheet).toHaveScreenshot("shortcuts-sheet.png", {
      animations: "disabled",
    });
  });

  test("should display keyboard shortcuts sheet in French stress locale", async ({
    page,
  }) => {
    const sheet = await openShortcutsSheet(page, "fr");

    await expect(sheet).toHaveScreenshot("shortcuts-sheet-fr.png", {
      animations: "disabled",
    });
  });
});
