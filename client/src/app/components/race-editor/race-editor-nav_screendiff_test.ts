import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

// The Race Editor's section menu in the left column, which replaced the tabs above the settings.
test.describe("Race Editor section menu", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await page.locator("#race-editor-nav").waitFor({ state: "visible" });
    await TestSetupHelper.disableAnimations(page);
  });

  test("should show the sections in groups with the one in view highlighted", async ({
    page,
  }) => {
    const nav = page.locator("#race-editor-nav");
    await expect(nav.locator(".section-nav-item.active")).toHaveText(
      "General",
    );
    await page.mouse.move(0, 0);
    await expect(nav).toHaveScreenshot("race-editor-nav.png");
  });

  test("should find a section by name and highlight it once opened", async ({
    page,
  }) => {
    const nav = page.locator("#race-editor-nav");
    await nav.locator("#editor-section-nav-search").fill("fuel");
    await expect(nav.locator(".section-nav-item")).toHaveCount(2);
    await nav.locator(".section-nav-item", { hasText: "Digital Fuel" }).click();
    await expect(
      nav.locator(".section-nav-item.active .section-nav-item-label"),
    ).toHaveText("Digital Fuel");
    await page.mouse.move(0, 0);
    await expect(nav).toHaveScreenshot("race-editor-nav-search.png");
  });

  test("should fold the heat list away under the menu", async ({ page }) => {
    await page.locator("#heat-list-toggle").click();
    await expect(page.locator("#heat-list-section app-heat-list")).toBeHidden();
    await page.mouse.move(0, 0);
    await expect(page.locator("#race-config-panel")).toHaveScreenshot(
      "race-editor-nav-heat-list-folded.png",
    );
  });
});
