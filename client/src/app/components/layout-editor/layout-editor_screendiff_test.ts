import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Layout Editor Visuals", () => {
  test.use({ viewport: { width: 1600, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);

    await TestSetupHelper.setupSettings(page, {
      layoutEditorHelpShown: true,
      uiEditorHelpShown: true,
    });

    await page.addInitScript(() => {
      localStorage.removeItem("layout_editor_zoom");
    });

    await TestSetupHelper.setupFileSystemMock(page, {});
    await TestSetupHelper.disableAnimations(page);
  });

  test("should display default race layout in view mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const preview = page.locator(".raceday-preview-container");
    await preview.waitFor({ state: "visible" });

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("layout-editor-default-view.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 15000,
      animations: "disabled",
    });
  });

  test("should display layout editor in edit mode with toolbox", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const editBtn = page.locator("#edit-track-btn");
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    const toolbox = page.locator(".layout-customizer-toolbox");
    await toolbox.waitFor({ state: "visible" });

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("layout-editor-edit-mode.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 15000,
      animations: "disabled",
    });
  });

  test("should display layout editor in French stress locale", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, {
      language: "fr",
      layoutEditorHelpShown: true,
      uiEditorHelpShown: true,
    });
    await TestSetupHelper.waitForLocalization(
      page,
      "fr",
      page.goto("/layout-editor"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const editBtn = page.locator("#edit-track-btn");
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    await page
      .locator(".layout-customizer-toolbox")
      .waitFor({ state: "visible" });
    await TestSetupHelper.waitForImagesLoaded(container);
    await TestSetupHelper.blurActiveElement(page);
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(page).toHaveScreenshot("layout-editor-fr.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 15000,
      animations: "disabled",
    });
  });

  test("should display practice layout in view mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor?id=practice_ui_layout_rc2"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const preview = page.locator(".raceday-preview-container");
    await preview.waitFor({ state: "visible" });

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(container).toHaveScreenshot(
      "layout-editor-practice-layout.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 15000,
        animations: "disabled",
      },
    );
  });

  test("should display driver station layout in view mode", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor?id=driver_station_ui_layout_rc2"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const preview = page.locator(".raceday-preview-container");
    await preview.waitFor({ state: "visible" });

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(container).toHaveScreenshot(
      "layout-editor-driver-station-layout.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 15000,
        animations: "disabled",
      },
    );
  });

  test("should display widget inspector when widget is selected in edit mode", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const editBtn = page.locator("#edit-track-btn");
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    const widget = page
      .locator(".raceday-preview-container .widget-wrapper")
      .first();
    await widget.waitFor({ state: "visible" });
    await widget.dispatchEvent("pointerdown");

    const inspector = page.locator(".widget-inspector-panel");
    await inspector.waitFor({ state: "visible" });

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(container).toHaveScreenshot(
      "layout-editor-widget-inspector.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 15000,
        animations: "disabled",
      },
    );
  });

  test("should display Record options for a bound Label", async ({ page }) => {
    const layout = {
      entity_id: "record-label-layout",
      name: "Record Label Preview",
      is_default: false,
      layoutJson: JSON.stringify({
        baseWidth: 1600,
        baseHeight: 900,
        widgets: [
          {
            id: "record-value",
            widgetType: "label",
            x: 180,
            y: 180,
            width: 200,
            height: 60,
            customSettings: {
              recordField: "heatBestTime",
              recordDecimals: 2,
              emptyValueMode: "text",
              emptyValueText: "Awaiting lap",
            },
          },
        ],
      }),
    };
    await TestSetupHelper.setupCustomUiMocks(page, [layout]);
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor?id=record-label-layout"),
    );
    await page.locator("#edit-track-btn").click();
    await page
      .locator(".raceday-preview-container .widget-wrapper")
      .first()
      .dispatchEvent("pointerdown");
    const inspector = page.locator(
      ".widget-inspector-panel [data-folder='content']",
    );
    await inspector.locator("[data-field='emptyValueText'] input").waitFor();
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await expect(inspector).toHaveScreenshot(
      "layout-editor-record-label-inspector.png",
    );
  });

  test("should display widget library in dark mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const editBtn = page.locator("#edit-track-btn");
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    const toolbox = page.locator(".layout-customizer-toolbox");
    await toolbox.waitFor({ state: "visible" });

    await toolbox.locator("#toolbox-theme-toggle").click();
    await toolbox.locator(".toolbox-subgroup-header").first().click();

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(toolbox).toHaveScreenshot(
      "layout-editor-toolbox-dark-theme.png",
      {
        animations: "disabled",
      },
    );
  });

  test("should display widget library and widget configuration in dark mode", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/layout-editor"),
    );
    const container = page.locator(".layout-editor-content");
    await container.waitFor({ state: "visible" });

    const editBtn = page.locator("#edit-track-btn");
    await editBtn.waitFor({ state: "visible" });
    await editBtn.click();

    const toolbox = page.locator(".layout-customizer-toolbox");
    await toolbox.waitFor({ state: "visible" });
    await toolbox.locator("#toolbox-theme-toggle").click();

    const widget = page
      .locator(".raceday-preview-container .widget-wrapper")
      .first();
    await widget.waitFor({ state: "visible" });
    await widget.dispatchEvent("pointerdown");

    const inspector = page.locator(".widget-inspector-panel");
    await inspector.waitFor({ state: "visible" });
    await inspector.locator("#kit-theme-toggle").click();

    await TestSetupHelper.waitForImagesLoaded(container);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.mouse.move(0, 0);

    await expect(container).toHaveScreenshot("layout-editor-dark-panels.png", {
      maxDiffPixelRatio: 0.05,
      maxDiffPixels: 15000,
      animations: "disabled",
    });
  });
});
