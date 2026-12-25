import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { RaceEditorHarnessE2e } from "./testing/race-editor.harness.e2e";
import {
  ensureRaceEditorSectionState,
  enterRaceEditorEditMode,
  settleRaceEditor,
  setupRaceEditorMocks,
} from "./testing/race-editor-visual.helper";

test.describe("Race Editor Fuel Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await setupRaceEditorMocks(page);
  });

  test("should display fuel options when enabled", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "Analog Fuel", true);

    const fuelLabel = page.locator("#fuel-enabled-input");
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    await settleRaceEditor(page);

    await expect(page.locator(".fuel-config-section").first()).toHaveScreenshot(
      "race-editor-fuel-options.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display analog fuel options with custom curve graph", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "Analog Fuel", true);

    const fuelLabel = page.locator("#fuel-enabled-input");
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    const usageSelect = page.locator("#fuel-usage-type-select");
    await usageSelect.click();
    await page
      .locator(".custom-select-option[data-value='CUSTOM_CURVE']")
      .click();

    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });
    const curveHandle = page
      .locator("#analog-fuel-usage-svg .curve-handle")
      .first();
    await curveHandle.waitFor({ state: "visible", timeout: 10000 });
    await fuelContainer.scrollIntoViewIfNeeded();

    await settleRaceEditor(page);

    await expect(fuelContainer).toHaveScreenshot(
      "race-editor-analog-custom-curve.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should hide fuel graphs when analog fuel is disabled", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "Analog Fuel", true);

    await settleRaceEditor(page);

    await expect(page.locator(".fuel-graphs-container")).toHaveCount(0);
    await expect(page.locator("#analog-fuel-section")).toHaveScreenshot(
      "race-editor-fuel-options-disabled.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display Analog Fuel section with Power Stutter options", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "Analog Fuel", true);

    const fuelLabel = page.locator("#fuel-enabled-input");
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    const outOfFuelSelect = page
      .locator("#analog-fuel-section .config-section")
      .filter({ hasText: "Out of Fuel Action" })
      .locator("app-custom-select");
    await outOfFuelSelect.click();
    await page
      .locator(".custom-select-option[data-value='POWER_STUTTER']")
      .click();

    const powerOnInput = page.locator("#fuel-power-stutter-on-input");
    await powerOnInput.waitFor({ state: "visible", timeout: 5000 });

    const outOfFuelRow = page
      .locator("#analog-fuel-section .config-row")
      .filter({ has: page.locator("#fuel-out-of-fuel-action-select") });
    const powerStutterRow = page
      .locator("#analog-fuel-section .config-row")
      .filter({ has: powerOnInput });
    await powerStutterRow.scrollIntoViewIfNeeded();

    await settleRaceEditor(page);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      outOfFuelRow,
      powerStutterRow,
    ]);

    await expect(page).toHaveScreenshot(
      "race-editor-analog-fuel-power-stutter.png",
      { clip, timeout: 15000, animations: "disabled" },
    );
  });

  test("should display fuel graph hovercard", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "Analog Fuel", true);

    const fuelLabel = page.locator("#fuel-enabled-input");
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    const svgGraph = page.locator(".fuel-graph").first();
    await svgGraph.evaluate((svg) => {
      const rect = svg.getBoundingClientRect();
      const event = new MouseEvent("mousemove", {
        clientX: rect.left + 200,
        clientY: rect.top + 75,
        bubbles: true,
        cancelable: true,
      });
      svg.dispatchEvent(event);
    });

    await expect(page.locator(".graph-hover-card").first()).toBeVisible({
      timeout: 5000,
    });

    await TestSetupHelper.disableAnimations(page);

    await expect(fuelContainer).toHaveScreenshot(
      "race-editor-analog-fuel-hovercard.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display digital fuel options for digital track", async ({
    page,
  }) => {
    await TestSetupHelper.setupDigitalTrackMocks(page);

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=new&driverCount=4"),
    );
    const harness = new RaceEditorHarnessE2e(page.locator("body"));

    await page.waitForSelector(
      '#track-select app-custom-option:has-text("Digital Haven")',
      { state: "attached", timeout: 10000 },
    );

    await harness.setTrack("t_digital");
    await ensureRaceEditorSectionState(page, "Digital Fuel", true);

    await page
      .locator("#digital-fuel-outer-section-header")
      .scrollIntoViewIfNeeded();
    await page.locator("#digital-fuel-enabled-input").click();

    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    await settleRaceEditor(page);

    await expect(page.locator("#digital-fuel-section")).toHaveScreenshot(
      "race-editor-digital-fuel-options.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display digital fuel options with custom curve graph", async ({
    page,
  }) => {
    await TestSetupHelper.setupDigitalTrackMocks(page);

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=new&driverCount=4"),
    );
    const harness = new RaceEditorHarnessE2e(page.locator("body"));

    await page.waitForSelector(
      '#track-select app-custom-option:has-text("Digital Haven")',
      { state: "attached", timeout: 10000 },
    );

    await harness.setTrack("t_digital");
    await ensureRaceEditorSectionState(page, "Digital Fuel", true);

    await page
      .locator("#digital-fuel-outer-section-header")
      .scrollIntoViewIfNeeded();
    await page.locator("#digital-fuel-enabled-input").click();

    const usageSelect = page.locator("#digital-fuel-usage-type-select");
    await usageSelect.click();
    await page
      .locator(".custom-select-option[data-value='CUSTOM_CURVE']")
      .click();

    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });
    const curveHandle = page
      .locator("#digital-fuel-usage-svg .curve-handle")
      .first();
    await curveHandle.waitFor({ state: "visible", timeout: 10000 });
    await fuelContainer.scrollIntoViewIfNeeded();

    await settleRaceEditor(page);

    await expect(fuelContainer).toHaveScreenshot(
      "race-editor-digital-custom-curve.png",
      { timeout: 15000, animations: "disabled" },
    );
  });
});
