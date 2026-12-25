import { expect, Locator, Page, test } from "@playwright/test";
import { ListAssetsResponse } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { AssetManagerHarnessE2e } from "../testing/asset-manager.harness.e2e";

async function openNewCustomRotationEditor(
  page: Page,
  locale: "en" | "fr" = "en",
): Promise<void> {
  if (locale !== "en") {
    await TestSetupHelper.setupSettings(page, { language: locale });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    locale,
    page.goto("/asset-manager"),
  );
  await page.locator(".asset-grid").waitFor({ state: "visible" });

  const harness = new AssetManagerHarnessE2e(page.locator("app-asset-manager"));
  await harness.clickNewCustomRotation();
  await page
    .locator("app-custom-rotation-editor .page-container")
    .waitFor({ state: "visible" });
  await TestSetupHelper.waitForLocalization(page, locale);
  await TestSetupHelper.disableAnimations(page);
}

async function openPopulatedCustomRotationEditor(
  page: Page,
  locale: "en" | "fr" = "en",
): Promise<void> {
  if (locale !== "en") {
    await TestSetupHelper.setupSettings(page, { language: locale });
  }

  const populatedAsset = {
    model: { entityId: "rotation_populated" },
    name: "Speedway Custom Rotation",
    type: "custom_rotation",
    size: "10 KB",
    numLanes: 4,
    customRotations: [
      {
        numDrivers: 5,
        heats: [
          { driverIndices: [1, 2, 3, 4] },
          { driverIndices: [5, 1, 2, 3] },
          { driverIndices: [4, 5, 1, 2] },
        ],
      },
      {
        numDrivers: 4,
        heats: [
          { driverIndices: [1, 2, 3, 4] },
          { driverIndices: [2, 3, 4, 1] },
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
    locale,
    page.goto("/custom-rotation-editor?id=rotation_populated"),
  );
  await page
    .locator("app-custom-rotation-editor .page-container")
    .waitFor({ state: "visible" });
  await page
    .locator("app-custom-rotation-editor #rotation-grid")
    .first()
    .waitFor({ state: "visible" });
  await page
    .locator("#rot-0-heat-0-lane-0:not(.empty)")
    .waitFor({ state: "visible" });
  await TestSetupHelper.waitForLocalization(page, locale);
  await TestSetupHelper.disableAnimations(page);
}

async function addRotationWithSpeedway(
  page: Page,
  numDrivers: string,
  extraHeats = 1,
): Promise<void> {
  await page
    .locator("app-editor-title #add-item-btn")
    .waitFor({ state: "visible" });
  await page.locator("app-editor-title #add-item-btn").click();
  await page
    .locator("app-custom-rotation-editor #rotation-grid")
    .first()
    .waitFor({ state: "visible" });

  const trackSelect = page.locator(
    "app-custom-rotation-editor #custom-rotation-track-select",
  );
  await trackSelect.locator(".custom-select-trigger").click();
  await trackSelect
    .locator('.custom-select-option:has-text("Speedway")')
    .click();

  const driversInput = page.locator("#rotation-drivers-input-0");
  await driversInput.fill(numDrivers);
  await driversInput.press("Tab");

  for (let i = 0; i < extraHeats; i++) {
    await page
      .locator("app-custom-rotation-editor .add-heat-card-btn")
      .first()
      .click();
  }
}

async function captureClippedEditorSection(
  page: Page,
  hideSelectors: string[],
  clipLocators: Locator[],
  snapshotName: string,
): Promise<void> {
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  await page.mouse.move(0, 0);
  await TestSetupHelper.hideElements(page, hideSelectors);
  const clip = await TestSetupHelper.getClipForLocators(page, clipLocators);
  await expect(page).toHaveScreenshot(snapshotName, {
    clip,
    animations: "disabled",
  });
}

test.describe("Custom Rotation Editor Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.addStyleTag({
      content: ".connection-lost-overlay { display: none !important; }",
    });
  });

  test("should display populated custom rotation editor", async ({ page }) => {
    await openPopulatedCustomRotationEditor(page, "en");
    await TestSetupHelper.blurActiveElement(page);
    await expect(page).toHaveScreenshot("custom-rotation-editor-initial.png");
  });

  test("should display populated custom rotation editor in French stress locale", async ({
    page,
  }) => {
    await openPopulatedCustomRotationEditor(page, "fr");
    await TestSetupHelper.blurActiveElement(page);
    await expect(page).toHaveScreenshot("custom-rotation-editor-fr.png");
  });

  test("should display empty state when creating a new custom rotation set", async ({
    page,
  }) => {
    await openNewCustomRotationEditor(page, "en");
    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".rotation-workspace")).toHaveScreenshot(
      "custom-rotation-editor-new.png",
    );
  });

  test("should display open track pulldown on top of racing drivers list", async ({
    page,
  }) => {
    await openPopulatedCustomRotationEditor(page);
    await page.locator("#driver-pool").waitFor({ state: "visible" });

    const trackSelect = page.locator(
      "app-custom-rotation-editor #custom-rotation-track-select",
    );
    await trackSelect.locator(".custom-select-trigger").click();
    const dropdown = trackSelect.locator(".custom-select-dropdown");
    await dropdown.waitFor({ state: "visible" });

    await captureClippedEditorSection(
      page,
      ["app-editor-title", ".rhs-wrapper"],
      [page.locator("#custom-rotation-config-panel"), dropdown],
      "custom-rotation-track-dropdown-open.png",
    );
  });

  test("should add rotation and heats with groups", async ({ page }) => {
    await openNewCustomRotationEditor(page);
    await addRotationWithSpeedway(page, "4", 1);

    const firstGroupSelect = page
      .locator("app-custom-rotation-editor .heat-card")
      .first()
      .locator(".heat-group-input");
    await firstGroupSelect.fill("2");
    await firstGroupSelect.press("Tab");

    const lastGroupSelect = page
      .locator("app-custom-rotation-editor .heat-card")
      .last()
      .locator(".heat-group-input");
    await lastGroupSelect.fill("3");
    await lastGroupSelect.press("Tab");

    for (let i = 0; i < 4; i++) {
      await page
        .locator("#driver-pool .palette-chip")
        .nth(i)
        .dragTo(page.locator(`#rot-0-heat-0-lane-${i}`));
      await page
        .locator("#driver-pool .palette-chip")
        .nth(3 - i)
        .dragTo(page.locator(`#rot-0-heat-1-lane-${i}`));
    }

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".rotation-workspace")).toHaveScreenshot(
      "custom-rotation-heats-groups.png",
    );
  });

  test("should display step up pool, steps, and boundaries", async ({
    page,
  }) => {
    await openNewCustomRotationEditor(page);
    await addRotationWithSpeedway(page, "6", 1);

    await page
      .locator("app-custom-rotation-editor .boundary-badge")
      .first()
      .click();

    for (let i = 0; i < 4; i++) {
      await page
        .locator("#driver-pool .palette-chip")
        .nth(i)
        .dragTo(page.locator(`#rot-0-heat-0-lane-${i}`));
    }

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

    await captureClippedEditorSection(
      page,
      ["app-editor-title", "aside.rotation-checks"],
      [
        page.locator("#custom-rotation-config-panel"),
        page.locator(".rotation-main"),
      ],
      "custom-rotation-step-up.png",
    );
  });

  test("should display groups, step up pool, and step boundaries", async ({
    page,
  }) => {
    await openNewCustomRotationEditor(page);
    await addRotationWithSpeedway(page, "4", 2);

    const boundaryBtns = page.locator(
      "app-custom-rotation-editor .boundary-badge",
    );
    await boundaryBtns.nth(0).click();

    const secondGroupSelect = page
      .locator("app-custom-rotation-editor .heat-card")
      .nth(1)
      .locator(".heat-group-input");
    await secondGroupSelect.fill("2");
    await secondGroupSelect.press("Tab");
    await boundaryBtns.nth(0).click();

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

    await captureClippedEditorSection(
      page,
      ["app-editor-title", "aside.rotation-checks"],
      [
        page.locator("#custom-rotation-config-panel"),
        page.locator(".rotation-main"),
      ],
      "custom-rotation-group-step-up.png",
    );
  });

  test("should zoom heats list when zoomed in", async ({ page }) => {
    await openNewCustomRotationEditor(page);
    await addRotationWithSpeedway(page, "4", 1);

    const zoomIn = page.locator(
      "app-custom-rotation-editor .zoom-icon:has-text('zoom_in')",
    );
    await zoomIn.click();
    await zoomIn.click();

    await TestSetupHelper.blurActiveElement(page);
    await expect(page.locator(".rotation-main")).toHaveScreenshot(
      "custom-rotation-zoomed-in.png",
    );
  });

  test("should show highlighted drivers across heats and driver pools", async ({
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
    await page
      .locator("app-custom-rotation-editor #rotation-grid")
      .first()
      .waitFor({ state: "visible" });
    await page
      .locator("app-custom-rotation-editor .heat-card")
      .nth(2)
      .waitFor({ state: "visible" });
    await page
      .locator("#rot-0-heat-0-lane-0:not(.empty)")
      .waitFor({ state: "visible" });

    await page.locator("#driver-pool .palette-chip").nth(0).click();
    await page.locator("#driver-pool .palette-chip").nth(1).click();

    await page
      .locator("#driver-pool .palette-chip.hl")
      .nth(0)
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#driver-pool .palette-chip.hl")
      .nth(1)
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#rot-0-heat-0-lane-0.hl")
      .waitFor({ state: "visible", timeout: 5000 });
    await page
      .locator("#rot-0-heat-0-lane-1.hl")
      .waitFor({ state: "visible", timeout: 5000 });

    await captureClippedEditorSection(
      page,
      ["app-editor-title"],
      [page.locator(".content-split")],
      "custom-rotation-highlighted-drivers.png",
    );
  });
});
