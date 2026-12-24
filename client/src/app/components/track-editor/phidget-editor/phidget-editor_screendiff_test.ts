import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { PhidgetEditorHarnessE2e } from "./testing/phidget-editor.harness.e2e";

async function waitForBoardImage(root: any) {
  const boardImg = root.locator(".board-image");
  if ((await boardImg.count()) > 0) {
    await boardImg.evaluate((img: any) => {
      return new Promise((resolve) => {
        const check = () => {
          if (
            (img as HTMLImageElement).complete &&
            (img as HTMLImageElement).naturalWidth > 0
          ) {
            resolve(true);
          } else {
            setTimeout(check, 50);
          }
        };
        img.onload = check;
        img.onerror = () => resolve(false);
        check();
      });
    });
  }
}

test.describe("Phidget Editor Component Visuals", () => {
  test.beforeEach(async ({ page }) => {
    // The interface cards are taller than a laptop screen; a tall viewport
    // keeps the whole card on screen so the element screenshots are complete.
    await page.setViewportSize({ width: 1280, height: 2400 });
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);
  });

  async function enterEditMode(page: any) {
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await page.locator("#edit-track-btn").click();
    await expect(page.locator("#track-name-input")).toBeEnabled();
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);
  }

  test("should display phidget editor with main config and pins", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t5"),
    );

    const editor = page.locator("app-phidget-editor");
    await editor.waitFor({ state: "visible" });
    await waitForBoardImage(editor);

    await enterEditMode(page);

    await expect(editor).toHaveScreenshot("phidget-editor-all-opened.png", {
      maxDiffPixels: 200,
      threshold: 0.2,
    });
  });

  test("should display phidget editor in read-only mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t5"),
    );

    const editor = page.locator("app-phidget-editor");
    await editor.waitFor({ state: "visible" });
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await waitForBoardImage(editor);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);

    await expect(editor).toHaveScreenshot("phidget-editor-read-only.png", {
      maxDiffPixels: 200,
      threshold: 0.2,
    });
  });

  test("should display phidget editor with main config collapsed", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t5"),
    );

    const editor = page.locator("app-phidget-editor");
    await editor.waitFor({ state: "visible" });
    await waitForBoardImage(editor);

    await enterEditMode(page);

    const harness = new PhidgetEditorHarnessE2e(editor);
    await harness.toggleSection("main");
    await editor
      .locator(".main-section-content")
      .waitFor({ state: "detached" });

    await expect(editor).toHaveScreenshot("phidget-editor-main-collapsed.png", {
      maxDiffPixels: 200,
      threshold: 0.2,
    });
  });

  test("should display phidget editor with digital inputs collapsed", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t5"),
    );

    const editor = page.locator("app-phidget-editor");
    await editor.waitFor({ state: "visible" });
    await waitForBoardImage(editor);

    await enterEditMode(page);

    const pinLayoutHeader = editor.locator(".pin-layout-section-header");
    await pinLayoutHeader.click();
    await editor
      .locator(".digital-in-section-header")
      .waitFor({ state: "visible" });

    const harness = new PhidgetEditorHarnessE2e(editor);
    await harness.toggleSection("digitalIn");
    await editor
      .locator(".digital-in-section-content")
      .waitFor({ state: "detached" });

    await expect(editor).toHaveScreenshot(
      "phidget-editor-digital-in-collapsed.png",
      {
        maxDiffPixels: 200,
        threshold: 0.2,
      },
    );
  });
});
