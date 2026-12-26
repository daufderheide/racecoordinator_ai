import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { AssetManagerHarnessE2e } from "./testing/asset-manager.harness.e2e";

async function openAssetManager(
  page: Page,
  locale: "en" | "fr" = "en",
): Promise<AssetManagerHarnessE2e> {
  if (locale !== "en") {
    await TestSetupHelper.setupSettings(page, { language: locale });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    locale,
    page.goto("/asset-manager"),
  );
  await page.locator(".active-db-name").waitFor({ state: "visible" });
  await page.locator(".asset-grid").waitFor({ state: "visible" });
  await page.locator(".loading-overlay").waitFor({ state: "hidden" });

  await page
    .locator(".asset-grid")
    .evaluate((el: any) => {
      el.scrollTop = 0;
      el.scrollLeft = 0;
    })
    .catch(() => null);
  await page
    .locator(".stats-content")
    .evaluate((el: any) => (el.scrollTop = 0))
    .catch(() => null);

  return new AssetManagerHarnessE2e(page.locator("app-asset-manager"));
}

test.describe("Asset Manager Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);

    // Hide connection overlay to prevent test flakiness
    await page.addStyleTag({
      content: ".connection-lost-overlay { display: none !important; }",
    });
  });

  test("should display asset manager with mocked assets", async ({ page }) => {
    await openAssetManager(page, "en");
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);

    await expect(page).toHaveScreenshot("asset-manager-list.png", {
      maxDiffPixelRatio: 0.1,
      threshold: 0.2,
    });
  });

  test("should display asset manager in French stress locale", async ({
    page,
  }) => {
    await openAssetManager(page, "fr");
    await TestSetupHelper.disableAnimations(page);
    await TestSetupHelper.blurActiveElement(page);

    await expect(page).toHaveScreenshot("asset-manager-fr.png", {
      maxDiffPixelRatio: 0.1,
      threshold: 0.2,
    });
  });

  test("should display asset manager in list layout", async ({ page }) => {
    const harness = await openAssetManager(page);
    await harness.setLayoutMode("list");
    await page.locator(".asset-grid.layout-list").waitFor({ state: "visible" });
    await page
      .locator(".asset-grid")
      .evaluate((el: any) => {
        el.scrollTop = 0;
        el.scrollLeft = 0;
      })
      .catch(() => null);

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-layout-list.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should display asset manager in small thumbnails layout", async ({
    page,
  }) => {
    const harness = await openAssetManager(page);
    await harness.setLayoutMode("small");
    await page
      .locator(".asset-grid.layout-small")
      .waitFor({ state: "visible" });
    await page
      .locator(".asset-grid")
      .evaluate((el: any) => (el.scrollTop = 0))
      .catch(() => null);

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-layout-small.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should display asset manager in large thumbnails layout", async ({
    page,
  }) => {
    const harness = await openAssetManager(page);
    await harness.setLayoutMode("large");
    await page
      .locator(".asset-grid.layout-large")
      .waitFor({ state: "visible" });
    await page
      .locator(".asset-grid")
      .evaluate((el: any) => (el.scrollTop = 0))
      .catch(() => null);

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-layout-large.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should filter assets visuals", async ({ page }) => {
    const harness = await openAssetManager(page);
    await harness.setFilterType("image");

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-filtered-images.png",
      {
        maxDiffPixelRatio: 0.05,
      },
    );
  });

  test("should filter assets by name", async ({ page }) => {
    const harness = await openAssetManager(page);
    await harness.setSearchText("Fuel");

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-filtered-name.png",
    );
  });

  test("should show audio set assets visuals", async ({ page }) => {
    const harness = await openAssetManager(page);
    await harness.setFilterType("audio_set");

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-filtered-audio-sets.png",
    );
  });

  test("should show custom rotation assets visuals", async ({ page }) => {
    const harness = await openAssetManager(page);
    await harness.setFilterType("custom_rotation");

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator("#asset-library-panel")).toHaveScreenshot(
      "asset-manager-filtered-rotations.png",
    );
  });
});
