import { expect, test } from "@playwright/test";
import { MOCK_RACES } from "@app/testing/data/races_data";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { RaceEditorHarnessE2e } from "./testing/race-editor.harness.e2e";
import {
  enterRaceEditorEditMode,
  settleRaceEditor,
  setupRaceEditorMocks,
} from "./testing/race-editor-visual.helper";

test.describe("Race Editor Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await setupRaceEditorMocks(page);
  });

  test("should display race editor for existing race", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    const _harness = new RaceEditorHarnessE2e(page.locator("body"));

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });
    await expect(page.locator("#heat-preview-wide app-heat-list")).toBeAttached(
      {
        timeout: 10000,
      },
    );

    await page.locator(".min-lap-time-input").waitFor({
      state: "visible",
      timeout: 10000,
    });
    await page.locator(".drift-time-input").waitFor({
      state: "visible",
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await settleRaceEditor(page);

    await expect(page).toHaveScreenshot("race-editor.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("should display race editor in French stress locale", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, { language: "fr" });
    await TestSetupHelper.waitForLocalization(
      page,
      "fr",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });
    await expect(page.locator("#heat-preview-wide app-heat-list")).toBeAttached(
      {
        timeout: 10000,
      },
    );
    await page.locator(".min-lap-time-input").waitFor({
      state: "visible",
      timeout: 10000,
    });
    await page.locator(".drift-time-input").waitFor({
      state: "visible",
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await settleRaceEditor(page);

    await expect(page).toHaveScreenshot("race-editor-fr.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("should display race editor general section in read-only mode", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await settleRaceEditor(page);

    await expect(page.locator("#general-section")).toHaveScreenshot(
      "race-editor-read-only.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display validation error for duplicate name", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    const harness = new RaceEditorHarnessE2e(page.locator("body"));

    await enterRaceEditorEditMode(page);

    await harness.setName("Endurance Challenge");
    await page.keyboard.press("Tab");

    await settleRaceEditor(page);

    await expect(page.locator("#race-name-section")).toHaveScreenshot(
      "race-editor-duplicate-name.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display validation error for invalid custom rotation", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await enterRaceEditorEditMode(page);

    await page.locator("#heat-rotation-select").click();
    await page
      .locator(".custom-select-option[data-value='CustomRoundRobin']")
      .click();

    const customSeqInput = page.locator("#custom-sequence-input");
    await customSeqInput.waitFor({ state: "visible" });
    await customSeqInput.fill("1, 1, 2, 3");
    await page.keyboard.press("Tab");

    const rotationGroup = page.locator("#heats-section .card-group").first();
    await rotationGroup.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(rotationGroup).toHaveScreenshot(
      "race-editor-invalid-rotation.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should show error modal on duplication failure", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    const harness = new RaceEditorHarnessE2e(page.locator("body"));

    await page.route("**/api/races", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify("Internal Server Error"),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(MOCK_RACES),
        });
      }
    });

    await page.waitForSelector(".editor-panel", {
      state: "visible",
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await harness.clickCopy();

    const modalContent = page.locator(
      "app-acknowledgement-modal .modal-content",
    );
    await modalContent.waitFor({ state: "visible", timeout: 10000 });

    await settleRaceEditor(page);

    await expect(modalContent).toHaveScreenshot("race-editor-save-error.png", {
      timeout: 15000,
      animations: "disabled",
    });
  });

  test("should display race editor header in fullscreen mode with navigation buttons", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await enterRaceEditorEditMode(page);
    await settleRaceEditor(page);

    await page.evaluate(() => {
      (window as any).fullscreenService?.setFullscreenOverride(true);
    });

    const header = page.locator("app-editor-title");
    await header.waitFor({ state: "visible" });

    await expect(header).toHaveScreenshot("race-editor-fullscreen.png", {
      timeout: 15000,
      animations: "disabled",
    });
  });

  test("should display banner and disabled name input for race that cannot be edited", async ({
    page,
  }) => {
    const incompatibleRace = {
      ...MOCK_RACES[0],
      entity_id: "r_incompat",
      name: "Championship 2027",
      compatibility: {
        status: "INCOMPATIBLE",
        can_run: false,
        is_read_only: true,
        blocking_features: ["points_scoring"],
      },
    };

    await page.route("**/api/races", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([incompatibleRace, ...MOCK_RACES]),
        });
      } else {
        await route.fallback();
      }
    });

    await page.route("**/api/races/r_incompat", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(incompatibleRace),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r_incompat&driverCount=4"),
    );

    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    const banner = page.locator("#race-compat-read-only-banner");
    await banner.waitFor({ state: "visible", timeout: 10000 });

    await TestSetupHelper.hideElements(page, [
      "#race-editor-nav",
      ".rhs-wrapper",
    ]);
    await settleRaceEditor(page);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      banner,
      page.locator("#race-name-section"),
    ]);

    await expect(page).toHaveScreenshot("race-editor-cannot-be-edited.png", {
      clip,
      timeout: 15000,
      animations: "disabled",
    });
  });
});
