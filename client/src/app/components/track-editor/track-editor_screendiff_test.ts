import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { TrackEditorHarnessE2e } from "./testing/track-editor.harness.e2e";

test.describe("Track Editor Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.addInitScript(() => {
      window.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent =
          "app-acknowledgement-modal { display: none !important; }";
        document.head.appendChild(style);
      });
    });
  });

  async function enterEditMode(page: any) {
    await page.locator("#edit-track-btn").click();
    await expect(page.locator("#track-name-input")).toBeEnabled();
    await TestSetupHelper.blurActiveElement(page);
    await TestSetupHelper.disableAnimations(page);
  }

  test("should display track editor for existing track", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-track-editor");
    const _harness = new TrackEditorHarnessE2e(editor);

    await expect(editor).toBeVisible();

    await enterEditMode(page);

    // Track name and lane count checked visually

    // Lane Editor

    // Arduino Config
    await expect(page).toHaveScreenshot("track-editor-existing.png", {
      maxDiffPixelRatio: 0.1,
      animations: "disabled",
    });
  });

  test("should display track editor in French stress locale", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, { language: "fr" });
    await TestSetupHelper.waitForLocalization(
      page,
      "fr",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-track-editor");
    await expect(editor).toBeVisible();
    await enterEditMode(page);

    await expect(page).toHaveScreenshot("track-editor-fr.png", {
      maxDiffPixelRatio: 0.1,
      animations: "disabled",
    });
  });

  test("should display track editor in read-only mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-track-editor");
    await expect(editor).toBeVisible();
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);

    await expect(page).toHaveScreenshot("track-editor-read-only.png", {
      maxDiffPixelRatio: 0.1,
      animations: "disabled",
    });
  });

  test("should display track editor for new track", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-track-editor");
    await expect(editor).toBeVisible();
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await page.locator("#add-item-btn").click();
    await page.waitForFunction(() => {
      const input = document.querySelector(
        "#track-name-input",
      ) as HTMLInputElement;
      return (
        input &&
        input.value.startsWith("New Track") &&
        document.activeElement === input &&
        input.selectionStart === 0 &&
        input.selectionEnd === input.value.length
      );
    });
    await page.mouse.move(0, 0);
    await TestSetupHelper.disableAnimations(page);

    await expect(page.locator(".content-split")).toHaveScreenshot(
      "track-editor-new.png",
      {
        maxDiffPixelRatio: 0.1,
        animations: "disabled",
      },
    );
  });

  test("should display digital pins grid", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-track-editor");

    await enterEditMode(page);

    const digitalSection = page.locator("#arduino-digital-0");
    if (!(await digitalSection.isVisible())) {
      await page.locator(".pin-layout-section-header").first().click();
    }

    const arEditors = await new TrackEditorHarnessE2e(
      editor,
    ).getArduinoEditorHarnesses();
    const arHarness = arEditors[0];

    // Check if Digital is expanded, if not expand
    if (!(await arHarness.isSectionExpanded("digital"))) {
      await arHarness.toggleSection("digital");
    }

    await digitalSection.scrollIntoViewIfNeeded();
    await TestSetupHelper.blurActiveElement(page);

    await expect(digitalSection).toHaveScreenshot(
      "track-editor-pins-grid.png",
      {
        maxDiffPixelRatio: 0.1,
        animations: "disabled",
      },
    );
  });

  test("should highlight track name in red when duplicate", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-track-editor");
    const harness = new TrackEditorHarnessE2e(editor);

    await enterEditMode(page);

    await harness.setTrackName("Speedway");
    await TestSetupHelper.blurActiveElement(page);

    await expect(page.locator("#track-name-section")).toHaveScreenshot(
      "track-editor-duplicate-name-error.png",
      { maxDiffPixelRatio: 0.1, animations: "disabled" },
    );
  });
});
