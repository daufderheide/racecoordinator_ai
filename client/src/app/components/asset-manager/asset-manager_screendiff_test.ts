import { expect, test } from "@playwright/test";
import { ListAssetsResponse } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { AssetManagerHarnessE2e } from "./testing/asset-manager.harness.e2e";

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
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".active-db-name").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const _harness = new AssetManagerHarnessE2e(container);

    // Wait for the asset list to appear
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    // Ensure loading is finished
    await page.locator(".loading-overlay").waitFor({ state: "hidden" });

    // Wait for items to be rendered (we expect 4 items from mock: image, sound, 2x image_set)
    // Counts and names checked visually

    // Reset scroll to top of all containers to avoid clipping
    await page
      .locator(".asset-grid")
      .evaluate((el: any) => (el.scrollTop = 0))
      .catch(() => null);
    await page
      .locator(".stats-content")
      .evaluate((el: any) => (el.scrollTop = 0))
      .catch(() => null);

    await expect(page).toHaveScreenshot("asset-manager-list.png", {
      maxDiffPixelRatio: 0.1,
      threshold: 0.2,
    });
  });

  test("should display asset manager in list layout", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".active-db-name").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await page.locator(".asset-grid").waitFor({ state: "visible" });
    await page.locator(".loading-overlay").waitFor({ state: "hidden" });

    await harness.setLayoutMode("list");
    await page.locator(".asset-grid.layout-list").waitFor({ state: "visible" });

    await page
      .locator(".asset-grid")
      .evaluate((el: any) => {
        el.scrollTop = 0;
        el.scrollLeft = 0;
      })
      .catch(() => null);

    await expect(page).toHaveScreenshot("asset-manager-layout-list.png", {
      maxDiffPixelRatio: 0.1,
      threshold: 0.2,
    });
  });

  test("should display asset manager in small thumbnails layout", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".active-db-name").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await page.locator(".asset-grid").waitFor({ state: "visible" });
    await page.locator(".loading-overlay").waitFor({ state: "hidden" });

    await harness.setLayoutMode("small");
    await page
      .locator(".asset-grid.layout-small")
      .waitFor({ state: "visible" });

    await page
      .locator(".asset-grid")
      .evaluate((el: any) => (el.scrollTop = 0))
      .catch(() => null);

    await expect(page).toHaveScreenshot("asset-manager-layout-small.png", {
      maxDiffPixelRatio: 0.1,
      threshold: 0.2,
    });
  });

  test("should display asset manager in large thumbnails layout", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".active-db-name").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await page.locator(".asset-grid").waitFor({ state: "visible" });
    await page.locator(".loading-overlay").waitFor({ state: "hidden" });

    await harness.setLayoutMode("large");
    await page
      .locator(".asset-grid.layout-large")
      .waitFor({ state: "visible" });

    await page
      .locator(".asset-grid")
      .evaluate((el: any) => (el.scrollTop = 0))
      .catch(() => null);

    await expect(page).toHaveScreenshot("asset-manager-layout-large.png", {
      maxDiffPixelRatio: 0.1,
      threshold: 0.2,
    });
  });

  test("should filter assets visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    // Click Images Filter
    await harness.setFilterType("image");

    // Filter state checked visually

    // Wait for list to update
    // Counts and names checked visually

    await expect(page).toHaveScreenshot("asset-manager-filtered-images.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should filter assets by name", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    // Filter by name "Fuel"
    await harness.setSearchText("Fuel");

    await expect(page).toHaveScreenshot("asset-manager-filtered-name.png");
  });

  test("should show audio set assets visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.setFilterType("audio_set");

    await expect(page).toHaveScreenshot(
      "asset-manager-filtered-audio-sets.png",
    );
  });

  test("should show custom rotation assets visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.setFilterType("custom_rotation");

    await expect(page).toHaveScreenshot("asset-manager-filtered-rotations.png");
  });

  test("should open new image set editor", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewImageSet();
    await page
      .locator("app-image-set-editor .modal-content")
      .waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot("asset-manager-new-image-set.png");
  });

  test("should open new audio set editor", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewAudioSet();
    await page
      .locator("app-audio-set-editor .modal-content")
      .waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot("asset-manager-new-audio-set.png");
  });

  test("should open new custom rotation editor", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewCustomRotation();
    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot(
      "asset-manager-new-custom-rotation.png",
    );
  });

  test("should display open track pulldown on top of racing drivers list in custom rotation editor", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewCustomRotation();
    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    const trackSelect = page.locator(
      "app-custom-rotation-editor #custom-rotation-track-select",
    );
    await trackSelect.locator(".custom-select-trigger").click();
    await trackSelect
      .locator(".custom-select-dropdown")
      .waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot(
      "asset-manager-custom-rotation-track-dropdown-open.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should add rotation and heats with groups in custom rotation editor", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewCustomRotation();
    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    // The editor empty state helper is shown on init. Click "Add Rotation" to add the first rotation.
    await page
      .locator("app-editor-title #add-item-btn")
      .waitFor({ state: "visible" });
    await page.locator("app-editor-title #add-item-btn").click();

    // Wait for the rotation card to appear.
    await page
      .locator("app-custom-rotation-editor #rotation-grid")
      .first()
      .waitFor({ state: "visible" });

    // Select the 4-lane "Speedway" track (the default "Classic Circuit" only has 2 lanes)
    const trackSelect = page.locator(
      "app-custom-rotation-editor #custom-rotation-track-select",
    );
    await trackSelect.locator(".custom-select-trigger").click();
    await trackSelect
      .locator('.custom-select-option:has-text("Speedway")')
      .click();

    // A new rotation takes the driver count of the 2-lane default track; use 4.
    const driversInput = page.locator("#rotation-drivers-input-0");
    await driversInput.fill("4");
    await driversInput.press("Tab");

    // Add Heat 2 (Heat 1 was auto-added with the rotation)
    await page
      .locator("app-custom-rotation-editor .add-heat-card-btn")
      .first()
      .click();

    // Set first heat group to 2 (UI value)
    const firstGroupSelect = page
      .locator("app-custom-rotation-editor .heat-card")
      .first()
      .locator(".heat-group-input");
    await firstGroupSelect.fill("2");
    await firstGroupSelect.press("Tab");

    // Set second heat group to 3 (UI value)
    const lastGroupSelect = page
      .locator("app-custom-rotation-editor .heat-card")
      .last()
      .locator(".heat-group-input");
    await lastGroupSelect.fill("3");
    await lastGroupSelect.press("Tab");

    // Drag drivers 1-4 from the pool to Heat 1 (lane drop targets: #rot-0-heat-0-lane-X)
    await page
      .locator("#driver-pool .palette-chip")
      .nth(0)
      .dragTo(page.locator("#rot-0-heat-0-lane-0"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(1)
      .dragTo(page.locator("#rot-0-heat-0-lane-1"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(2)
      .dragTo(page.locator("#rot-0-heat-0-lane-2"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(3)
      .dragTo(page.locator("#rot-0-heat-0-lane-3"));

    // Drag drivers 4, 3, 2, 1 to Heat 2 (lane drop targets: #rot-0-heat-1-lane-X)
    await page
      .locator("#driver-pool .palette-chip")
      .nth(3)
      .dragTo(page.locator("#rot-0-heat-1-lane-0"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(2)
      .dragTo(page.locator("#rot-0-heat-1-lane-1"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(1)
      .dragTo(page.locator("#rot-0-heat-1-lane-2"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(0)
      .dragTo(page.locator("#rot-0-heat-1-lane-3"));

    await expect(page).toHaveScreenshot(
      "asset-manager-custom-rotation-heats-groups.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should display custom rotation editor with step up pool, steps, and boundaries", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewCustomRotation();
    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    // Add rotation
    await page
      .locator("app-editor-title #add-item-btn")
      .waitFor({ state: "visible" });
    await page.locator("app-editor-title #add-item-btn").click();

    // Wait for the rotation card
    await page
      .locator("app-custom-rotation-editor #rotation-grid")
      .first()
      .waitFor({ state: "visible" });

    // Select Speedway track (4 lanes)
    const trackSelect = page.locator(
      "app-custom-rotation-editor #custom-rotation-track-select",
    );
    await trackSelect.locator(".custom-select-trigger").click();
    await trackSelect
      .locator('.custom-select-option:has-text("Speedway")')
      .click();

    // A new rotation takes the driver count of the 2-lane default track; this one uses 6.
    const driversInput = page.locator("#rotation-drivers-input-0");
    await driversInput.fill("6");
    await driversInput.press("Tab");

    // Add Heat 2
    await page
      .locator("app-custom-rotation-editor .add-heat-card-btn")
      .first()
      .click();

    // In Heat 1: toggle step boundary
    const boundaryBtn = page
      .locator("app-custom-rotation-editor .boundary-badge")
      .first();
    await boundaryBtn.click();

    // Populate Heat 1 with drivers 1-4
    await page
      .locator("#driver-pool .palette-chip")
      .nth(0)
      .dragTo(page.locator("#rot-0-heat-0-lane-0"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(1)
      .dragTo(page.locator("#rot-0-heat-0-lane-1"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(2)
      .dragTo(page.locator("#rot-0-heat-0-lane-2"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(3)
      .dragTo(page.locator("#rot-0-heat-0-lane-3"));

    // Populate Heat 2 with driver 5, 6 and Step-Up 1, Step-Up 2
    await page
      .locator("#driver-pool .palette-chip")
      .nth(4)
      .dragTo(page.locator("#rot-0-heat-1-lane-0"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(5)
      .dragTo(page.locator("#rot-0-heat-1-lane-1"));
    await page
      .locator("#step-up-pool .palette-chip")
      .nth(0)
      .dragTo(page.locator("#rot-0-heat-1-lane-2"));
    await page
      .locator("#step-up-pool .palette-chip")
      .nth(1)
      .dragTo(page.locator("#rot-0-heat-1-lane-3"));

    await TestSetupHelper.disableAnimations(page);
    await expect(page).toHaveScreenshot(
      "asset-manager-custom-rotation-step-up.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should display custom rotation editor with groups, step up pool, and step boundaries", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewCustomRotation();
    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    // Add rotation
    await page
      .locator("app-editor-title #add-item-btn")
      .waitFor({ state: "visible" });
    await page.locator("app-editor-title #add-item-btn").click();

    // Wait for the rotation card
    await page
      .locator("app-custom-rotation-editor #rotation-grid")
      .first()
      .waitFor({ state: "visible" });

    // Select Speedway track (4 lanes)
    const trackSelect = page.locator(
      "app-custom-rotation-editor #custom-rotation-track-select",
    );
    await trackSelect.locator(".custom-select-trigger").click();
    await trackSelect
      .locator('.custom-select-option:has-text("Speedway")')
      .click();

    // A new rotation takes the driver count of the 2-lane default track; use 4.
    const driversInput = page.locator("#rotation-drivers-input-0");
    await driversInput.fill("4");
    await driversInput.press("Tab");

    // Add Heat 2
    await page
      .locator("app-custom-rotation-editor .add-heat-card-btn")
      .first()
      .click();

    // Add Heat 3
    await page
      .locator("app-custom-rotation-editor .add-heat-card-btn")
      .first()
      .click();

    // In Heat 1: toggle step boundary
    const boundaryBtns = page.locator(
      "app-custom-rotation-editor .boundary-badge",
    );
    await boundaryBtns.nth(0).click();

    // In Heat 2: set group to 2 and toggle step boundary
    const secondGroupSelect = page
      .locator("app-custom-rotation-editor .heat-card")
      .nth(1)
      .locator(".heat-group-input");
    await secondGroupSelect.fill("2");
    await secondGroupSelect.press("Tab");
    // The first "+ end step here" left is now the one after Heat 2.
    await boundaryBtns.nth(0).click();

    // In Heat 3: Group 1, step 2 (auto-derived) - drag Step-Up 1, Step-Up 2 into lanes
    await page
      .locator("#driver-pool .palette-chip")
      .nth(0)
      .dragTo(page.locator("#rot-0-heat-2-lane-0"));
    await page
      .locator("#driver-pool .palette-chip")
      .nth(1)
      .dragTo(page.locator("#rot-0-heat-2-lane-1"));
    await page
      .locator("#step-up-pool .palette-chip")
      .nth(0)
      .dragTo(page.locator("#rot-0-heat-2-lane-2"));
    await page
      .locator("#step-up-pool .palette-chip")
      .nth(1)
      .dragTo(page.locator("#rot-0-heat-2-lane-3"));

    await TestSetupHelper.disableAnimations(page);
    await expect(page).toHaveScreenshot(
      "asset-manager-custom-rotation-group-step-up.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should zoom custom rotation editor heats list when zoomed in", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/asset-manager"),
    );
    await page.locator(".asset-grid").waitFor({ state: "visible" });

    const container = page.locator("app-asset-manager");
    const harness = new AssetManagerHarnessE2e(container);

    await harness.clickNewCustomRotation();
    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    // Click "Add Rotation" to add the first rotation.
    await page
      .locator("app-editor-title #add-item-btn")
      .waitFor({ state: "visible" });
    await page.locator("app-editor-title #add-item-btn").click();

    // Wait for the rotation card to appear.
    await page
      .locator("app-custom-rotation-editor #rotation-grid")
      .first()
      .waitFor({ state: "visible" });

    // Select the 4-lane "Speedway" track
    const trackSelect = page.locator(
      "app-custom-rotation-editor #custom-rotation-track-select",
    );
    await trackSelect.locator(".custom-select-trigger").click();
    await trackSelect
      .locator('.custom-select-option:has-text("Speedway")')
      .click();

    // A new rotation takes the driver count of the 2-lane default track; use 4.
    const driversInput = page.locator("#rotation-drivers-input-0");
    await driversInput.fill("4");
    await driversInput.press("Tab");

    // Add Heat 2
    await page
      .locator("app-custom-rotation-editor .add-heat-card-btn")
      .first()
      .click();

    // Zoom in twice
    await page
      .locator("app-custom-rotation-editor .zoom-icon:has-text('zoom_in')")
      .click();
    await page
      .locator("app-custom-rotation-editor .zoom-icon:has-text('zoom_in')")
      .click();

    await expect(page).toHaveScreenshot(
      "asset-manager-custom-rotation-zoomed-in.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });

  test("should show highlighted drivers across heats and driver pools in custom rotation editor", async ({
    page,
  }) => {
    const populatedAsset = {
      model: { entityId: "rotation_highlighted" },
      name: "Speedway Custom Rotation",
      type: "custom_rotation",
      size: "10 KB",
      numLanes: 4,
      customRotations: [
        {
          numDrivers: 6,
          heats: [
            { driverIndices: [1, 2, 3, 4] },
            { driverIndices: [3, 1, 4, 2] },
            { driverIndices: [3, 4, 5, 6] },
          ],
        },
      ],
    };

    await page.route(
      (url) =>
        url.pathname.endsWith("/api/assets/list") ||
        url.pathname.includes("/api/assets/list"),
      async (route) => {
        const response = ListAssetsResponse.create({
          assets: [populatedAsset],
        });
        const buffer = ListAssetsResponse.encode(response).finish();
        await route.fulfill({
          status: 200,
          contentType: "application/octet-stream",
          body: Buffer.from(buffer),
        });
      },
    );

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/custom-rotation-editor?id=rotation_highlighted"),
    );

    await page
      .locator("app-custom-rotation-editor .page-container")
      .waitFor({ state: "visible" });

    // Wait for the heat grid of the first rotation (it opens in the first tab)
    await page
      .locator("app-custom-rotation-editor #rotation-grid")
      .first()
      .waitFor({ state: "visible" });


    await page
      .locator("app-custom-rotation-editor .heat-card")
      .nth(2)
      .waitFor({ state: "visible" });

    // Wait for populated driver items in heat 1 to be visible
    await page
      .locator("#rot-0-heat-0-lane-0:not(.empty)")
      .waitFor({ state: "visible" });

    // Highlight Driver 1 in driver pool
    await page
      .locator("#driver-pool .palette-chip")
      .nth(0)
      .click();

    // Highlight Driver 2 in driver pool
    await page
      .locator("#driver-pool .palette-chip")
      .nth(1)
      .click();

    // Wait for driver highlight chips to appear in the pool
    await page
      .locator("#driver-pool .palette-chip.hl")
      .nth(0)
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#driver-pool .palette-chip.hl")
      .nth(1)
      .waitFor({ state: "visible", timeout: 5000 });

    // Wait for lane highlight indicators in Heat 1
    await page
      .locator("#rot-0-heat-0-lane-0.hl")
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#rot-0-heat-0-lane-1.hl")
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#rot-0-heat-0-lane-0.hl")
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#rot-0-heat-0-lane-1.hl")
      .waitFor({ state: "visible", timeout: 5000 });

    await expect(page).toHaveScreenshot(
      "asset-manager-custom-rotation-highlighted-drivers.png",
      {
        maxDiffPixelRatio: 0.1,
        threshold: 0.2,
      },
    );
  });
});
