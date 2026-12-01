import { expect, test } from "@playwright/test";
import { MOCK_RACES } from "@app/testing/data/races_data";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { RaceEditorHarnessE2e } from "./testing/race-editor.harness.e2e";

test.describe("Race Editor Visuals", () => {
  test.beforeEach(async ({ page }) => {
    // Setup standard mocks
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForLoadState("networkidle");

    // Mock Heat Preview API
    await page.route("**/api/heats/preview", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          heats: [
            {
              heatNumber: 1,
              lanes: [
                {
                  laneNumber: 1,
                  driverNumber: 1,
                  backgroundColor: "#ff0000",
                  foregroundColor: "#ffffff",
                },
                {
                  laneNumber: 2,
                  driverNumber: 2,
                  backgroundColor: "#00ff00",
                  foregroundColor: "#000000",
                },
              ],
            },
          ],
        }),
      });
    });
  });

  async function ensureSectionState(
    page: any,
    sectionText: string,
    expand: boolean,
  ) {
    const escapedText = sectionText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const header = page.locator(".section-header").filter({
      has: page.locator("h1, h2, h3, h4", {
        hasText: new RegExp(`^\\s*${escapedText}\\s*$`),
      }),
    });
    const icon = header.locator(".expander-icon");
    const isCollapsed = await icon.evaluate((node: HTMLElement) =>
      node.classList.contains("collapsed"),
    );

    if (expand && isCollapsed) {
      await header.scrollIntoViewIfNeeded();
      await header.click();
    } else if (!expand && !isCollapsed) {
      await header.scrollIntoViewIfNeeded();
      await header.click();
    }
  }

  async function enterEditMode(page: any) {
    await page.locator("#edit-track-btn").click();
    await expect(page.locator("#race-name-input")).toBeEnabled();
    await TestSetupHelper.blurActiveElement(page);
    await TestSetupHelper.disableAnimations(page);
  }

  test("should display race editor for existing race", async ({ page }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    const _harness = new RaceEditorHarnessE2e(page.locator("body"));

    // Verify Editor Form is attached
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });
    await expect(page.locator("app-heat-list")).toBeAttached({
      timeout: 10000,
    });

    // Ensure drift settings are visible
    // We use the specific classes we added to the template for robust selection
    const minLapInput = page.locator(".min-lap-time-input");
    const driftTimeInput = page.locator(".drift-time-input");

    await minLapInput.waitFor({ state: "visible", timeout: 10000 });
    await driftTimeInput.waitFor({ state: "visible", timeout: 10000 });

    await enterEditMode(page);

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the entire editor
    await expect(page).toHaveScreenshot("race-editor.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should show Racing Yellow controls in the race editor", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await enterEditMode(page);
    const section = page.locator("#start-method-section");
    if (
      await section
        .locator(".expander-icon")
        .evaluate((icon) => icon.classList.contains("collapsed"))
    ) {
      await section.locator(".section-header").click();
    }
    const options = section.locator("#racing-yellow-settings");
    await options.getByText("Racing Yellow", { exact: true }).click();
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await expect(options).toHaveScreenshot("race-editor-racing-yellow.png");
  });

  // The Tech Flags section (#1262), opened from the menu: off by default, then on with all the rules.
  async function openTechFlags(page: any) {
    // Tall enough for the whole section, with the historical pace row.
    await page.setViewportSize({ width: 1280, height: 1100 });
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await enterEditMode(page);
    await page
      .locator("#race-editor-nav .section-nav-item", {
        hasText: "Tech Inspection Flags",
      })
      .click();
    await ensureSectionState(page, "Tech Inspection Flags", true);
    const section = page.locator("#tech-flags-section");
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator("#tech-flags-enabled-input")).toBeVisible();
    return section;
  }

  test("should show the Tech Flags tab switched off", async ({ page }) => {
    const section = await openTechFlags(page);
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await expect(section).toHaveScreenshot("race-editor-tech-flags-off.png");
  });

  test("should show the Tech Flags tab switched on with its rules", async ({
    page,
  }) => {
    const section = await openTechFlags(page);
    await section.locator("#tech-flags-enabled-input").click();
    await expect(
      section.locator('[data-testid="tech-flags-lap-ahead-input"]'),
    ).toBeEnabled();
    await TestSetupHelper.blurActiveElement(page);
    await page.mouse.move(0, 0);
    await expect(section).toHaveScreenshot("race-editor-tech-flags-on.png");
  });

  test("should display race editor in read-only mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);

    await expect(page).toHaveScreenshot("race-editor-read-only.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display validation error for duplicate name", async ({
    page,
  }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    const harness = new RaceEditorHarnessE2e(page.locator("body"));

    await enterEditMode(page);

    // Change name to a duplicate
    await harness.setName("Endurance Challenge");
    await page.keyboard.press("Tab"); // Trigger blur/commit

    // With auto-saving, duplicate name triggers an 'invalid' class highlighting

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the name input area showing the potential error style if any
    await expect(page).toHaveScreenshot("race-editor-duplicate-name.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display validation error for invalid custom rotation", async ({
    page,
  }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await enterEditMode(page);

    // Select Custom Round Robin
    await page.locator(".editor-section app-custom-select").first().click();
    await page
      .locator(".custom-select-option[data-value='CustomRoundRobin']")
      .click();

    // Enter an invalid sequence (e.g. duplicate lane 1)
    const customSeqInput = page.locator("#custom-sequence-input");
    await customSeqInput.waitFor({ state: "visible" });
    await customSeqInput.fill("1, 1, 2, 3");
    await page.keyboard.press("Tab"); // Trigger blur/commit

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the editor area showing invalid highlights
    await expect(page).toHaveScreenshot("race-editor-invalid-rotation.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should show error modal on duplication failure", async ({ page }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    const harness = new RaceEditorHarnessE2e(page.locator("body"));

    // Mock save failure (create race)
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

    // Wait for Editor Form to fully load before triggering actions
    await page.waitForSelector(".editor-panel", {
      state: "visible",
      timeout: 10000,
    });

    await enterEditMode(page);

    // Click details - Duplication
    await harness.clickCopy();

    // Wait for Error Modal (app-acknowledgement-modal .modal-backdrop)
    await page.waitForSelector("app-acknowledgement-modal .modal-backdrop", {
      state: "visible",
      timeout: 10000,
    });
    const backdrop = page.locator("app-acknowledgement-modal .modal-backdrop");

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the error modal
    await expect(backdrop).toHaveScreenshot("race-editor-save-error.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display fuel options when enabled", async ({ page }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    // Verify Editor Form is attached
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Ensure Fuel section is expanded
    await ensureSectionState(page, "Analog Fuel", true);

    // Toggle fuel enabled checkbox by label for reliability
    const fuelLabel = page
      .locator('.fuel-config-section label:has-text("Enable Analog Fuel")')
      .first();
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    // Wait for charts to render before screenshotting
    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the fuel configuration section
    await expect(page.locator(".fuel-config-section").first()).toHaveScreenshot(
      "race-editor-fuel-options.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display analog fuel options with custom curve graph", async ({
    page,
  }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    // Verify Editor Form is attached
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Ensure Fuel section is expanded
    await ensureSectionState(page, "Analog Fuel", true);

    // Toggle fuel enabled checkbox by label for reliability
    const fuelLabel = page
      .locator('.fuel-config-section label:has-text("Enable Analog Fuel")')
      .first();
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    // Select CUSTOM_CURVE in the fuel usage type dropdown
    const usageSelect = page.locator("#fuel-usage-type-select");
    await usageSelect.click();
    await page
      .locator(".custom-select-option[data-value='CUSTOM_CURVE']")
      .click();

    // Wait for custom curve handles to be visible
    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });
    const curveHandle = page
      .locator("#analog-fuel-usage-svg .curve-handle")
      .first();
    await curveHandle.waitFor({ state: "visible", timeout: 10000 });
    await fuelContainer.scrollIntoViewIfNeeded();

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the fuel graphs container showing custom curve graph
    await expect(fuelContainer).toHaveScreenshot(
      "race-editor-analog-custom-curve.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should hide fuel graphs when analog fuel is disabled", async ({
    page,
  }) => {
    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    // Verify Editor Form is attached
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Wait for loading to complete

    // Ensure Fuel section is expanded
    await ensureSectionState(page, "Analog Fuel", true);

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the fuel configuration section
    await expect(page.locator(".fuel-config-section").first()).toHaveScreenshot(
      "race-editor-fuel-options-disabled.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display digital fuel options for digital track", async ({
    page,
  }) => {
    // Setup digital track mocks
    await TestSetupHelper.setupDigitalTrackMocks(page);

    // Navigate to Race Editor for a new race with the digital track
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

    // Select the digital track using the harness
    await harness.setTrack("t_digital");

    // Ensure section is expanded
    await ensureSectionState(page, "Digital Fuel", true);

    // Scroll down to ensure digital fuel section is visible in the panel
    await page
      .locator('.section-header:has-text("Digital Fuel")')
      .scrollIntoViewIfNeeded();

    // Enable digital fuel - click the label since the native checkbox is hidden (0x0)
    await page.locator("#digital-fuel-enabled-label").click();

    // Wait for digital charts to render
    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the digital fuel configuration section
    await expect(page.locator("#digital-fuel-section")).toHaveScreenshot(
      "race-editor-digital-fuel-options.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display digital fuel options with custom curve graph", async ({
    page,
  }) => {
    // Setup digital track mocks
    await TestSetupHelper.setupDigitalTrackMocks(page);

    // Navigate to Race Editor for a new race with the digital track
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

    // Select the digital track using the harness
    await harness.setTrack("t_digital");

    // Ensure section is expanded
    await ensureSectionState(page, "Digital Fuel", true);

    // Scroll down to ensure digital fuel section is visible in the panel
    await page
      .locator('.section-header:has-text("Digital Fuel")')
      .scrollIntoViewIfNeeded();

    // Enable digital fuel - click the label since the native checkbox is hidden (0x0)
    await page.locator("#digital-fuel-enabled-label").click();

    // Select CUSTOM_CURVE in the digital fuel usage type dropdown
    const usageSelect = page.locator("#digital-fuel-usage-type-select");
    await usageSelect.click();
    await page
      .locator(".custom-select-option[data-value='CUSTOM_CURVE']")
      .click();

    // Wait for custom curve handles to be visible
    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });
    const curveHandle = page
      .locator("#digital-fuel-usage-svg .curve-handle")
      .first();
    await curveHandle.waitFor({ state: "visible", timeout: 10000 });
    await fuelContainer.scrollIntoViewIfNeeded();

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the fuel graphs container showing custom curve graph
    await expect(fuelContainer).toHaveScreenshot(
      "race-editor-digital-custom-curve.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Scoring section expanded", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Collapse sections to isolate Scoring
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#scoring-section")).toHaveScreenshot(
      "race-editor-scoring-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Scoring section with Fastest Lap and tiebreaker selector", async ({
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

    await enterEditMode(page);

    // Collapse sections to isolate Scoring
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);

    // Select FASTEST_LAP in Heat Ranking dropdown
    const rankingSelect = page.locator("#heat-ranking-select");
    await rankingSelect.scrollIntoViewIfNeeded();
    await rankingSelect.click();
    await page
      .locator(".custom-select-option[data-value='FASTEST_LAP']")
      .click();

    // Ensure tiebreaker selector is visible
    const tiebreakerSelect = page.locator("#heat-tiebreaker-select");
    await tiebreakerSelect.waitFor({ state: "visible", timeout: 10000 });

    await TestSetupHelper.blurActiveElement(page);
    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#scoring-section")).toHaveScreenshot(
      "race-editor-scoring-fastest-lap-tiebreaker.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Analog Fuel section expanded", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Collapse sections to isolate Analog Fuel
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#analog-fuel-section")).toHaveScreenshot(
      "race-editor-fuel-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Analog Fuel section with Power Stutter options", async ({
    page,
  }) => {
    // Setup mocks
    await TestSetupHelper.setupStandardMocks(page);

    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    // Verify Editor Form is attached
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Ensure Fuel section is expanded
    await ensureSectionState(page, "Analog Fuel", true);

    // Toggle fuel enabled checkbox by label for reliability
    const fuelLabel = page
      .locator('.fuel-config-section label:has-text("Enable Analog Fuel")')
      .first();
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    // Select POWER_STUTTER in the out-of-fuel action dropdown
    const outOfFuelSelect = page
      .locator("#analog-fuel-section .config-section")
      .filter({ hasText: "Out of Fuel Action" })
      .locator("app-custom-select");
    await outOfFuelSelect.click();
    await page
      .locator(".custom-select-option[data-value='POWER_STUTTER']")
      .click();

    // Wait for the Power Stutter inputs to appear
    await page
      .locator("#analog-fuel-section .config-section label")
      .filter({ hasText: "Power On Time" })
      .waitFor({ state: "visible", timeout: 5000 });

    // Wait for charts to render before screenshotting
    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the section
    await expect(page.locator("#analog-fuel-section")).toHaveScreenshot(
      "race-editor-analog-fuel-power-stutter.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display fuel graph hovercard", async ({ page }) => {
    // Setup mocks
    await TestSetupHelper.setupStandardMocks(page);

    // Navigate to Race Editor
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    // Verify Editor Form is attached
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Ensure Fuel section is expanded
    await ensureSectionState(page, "Analog Fuel", true);

    // Toggle fuel enabled
    const fuelLabel = page
      .locator('.fuel-config-section label:has-text("Enable Analog Fuel")')
      .first();
    await fuelLabel.scrollIntoViewIfNeeded();
    await fuelLabel.waitFor({ state: "visible", timeout: 5000 });
    await fuelLabel.click();

    // Wait for charts to render
    const fuelContainer = page.locator(".fuel-graphs-container");
    await fuelContainer.waitFor({ state: "visible", timeout: 10000 });

    // Hover over the first graph (usage graph) near the center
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

    // Wait for the hover card to appear
    await expect(page.locator(".graph-hover-card").first()).toBeVisible({
      timeout: 5000,
    });

    // Disable animations
    await TestSetupHelper.disableAnimations(page);

    // Screenshot the graphs container
    await expect(fuelContainer).toHaveScreenshot(
      "race-editor-analog-fuel-hovercard.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Teams section expanded", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Collapse sections to isolate Teams
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#team-options-section")).toHaveScreenshot(
      "race-editor-team-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Heats section expanded", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Collapse other sections to isolate Heats
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);

    // Expand Heats
    await ensureSectionState(page, "Heats", true);

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#heats-section")).toHaveScreenshot(
      "race-editor-heats-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Scoring section with Step-Up configuration", async ({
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

    await enterEditMode(page);

    // Collapse other sections to isolate Scoring
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);

    // Expand Scoring
    await ensureSectionState(page, "Scoring", true);

    // Set Step-Up count to 2
    const stepUpInput = page.locator("#step-up-input");
    await stepUpInput.waitFor({ state: "visible", timeout: 10000 });
    await stepUpInput.fill("2");
    await TestSetupHelper.blurActiveElement(page);

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#scoring-section")).toHaveScreenshot(
      "race-editor-scoring-step-up-configured.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Groups section expanded", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Collapse sections to isolate Groups
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);

    // Expand Groups
    await ensureSectionState(page, "Groups", true);

    // Enable groups to show all options - find the first checkbox in the section
    const groupEnabledLabel = page
      .locator('#group-section label:has-text("Enable Groups")')
      .first();
    await groupEnabledLabel.scrollIntoViewIfNeeded();
    await groupEnabledLabel.click();

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#group-section")).toHaveScreenshot(
      "race-editor-groups-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Groups section with Rotate Group Heats enabled in step-up race", async ({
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

    await enterEditMode(page);

    // Collapse sections to isolate Groups
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);

    // Expand Groups
    await ensureSectionState(page, "Groups", true);

    // Enable groups
    const groupEnabledLabel = page
      .locator('#group-section label:has-text("Enable Groups")')
      .first();
    await groupEnabledLabel.scrollIntoViewIfNeeded();
    await groupEnabledLabel.click();

    // Enable Rotate Group Heats (Interleave)
    const rotateLabel = page.locator("#groups-rotate-heats-input").first();
    await rotateLabel.scrollIntoViewIfNeeded();
    await rotateLabel.click();

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#group-section")).toHaveScreenshot(
      "race-editor-groups-rotate-heats.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Season Points section expanded", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await expect(page.locator(".editor-panel")).toBeAttached({
      timeout: 10000,
    });

    await enterEditMode(page);

    // Collapse other sections to isolate Season Points
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);
    await ensureSectionState(page, "Groups", false);

    // Expand Season Points
    await ensureSectionState(page, "Season Points", true);

    await TestSetupHelper.disableAnimations(page);
    await expect(page.locator("#season-points-section")).toHaveScreenshot(
      "race-editor-season-points-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Points Scoring section disabled when overall scoring is not points", async ({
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

    await enterEditMode(page);

    // Collapse other sections to isolate Points Scoring
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);
    await ensureSectionState(page, "Groups", false);
    await ensureSectionState(page, "Season Points", false);

    const pointsSection = page.locator("#points-scoring-section");
    await pointsSection.scrollIntoViewIfNeeded();
    await TestSetupHelper.blurActiveElement(page);
    await TestSetupHelper.disableAnimations(page);

    await expect(pointsSection).toHaveScreenshot(
      "race-editor-points-scoring-disabled.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display Points Scoring section expanded when overall scoring is points", async ({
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

    await enterEditMode(page);

    // Select POINTS in Overall Scoring dropdown
    const rankingSelect = page.locator("#overall-ranking-select");
    await rankingSelect.scrollIntoViewIfNeeded();
    await rankingSelect.click();
    await page.locator(".custom-select-option[data-value='POINTS']").click();

    // Collapse other sections to isolate Points Scoring
    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);
    await ensureSectionState(page, "Groups", false);
    await ensureSectionState(page, "Season Points", false);

    // Ensure Points Scoring section is expanded
    await ensureSectionState(page, "Points Scoring", true);

    const pointsSection = page.locator("#points-scoring-section");
    await pointsSection.scrollIntoViewIfNeeded();
    await TestSetupHelper.blurActiveElement(page);
    await TestSetupHelper.disableAnimations(page);

    await expect(pointsSection).toHaveScreenshot(
      "race-editor-points-scoring-expanded.png",
      { timeout: 15000, maxDiffPixelRatio: 0.05 },
    );
  });

  test("should display race editor in fullscreen mode with navigation buttons", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );

    await enterEditMode(page);

    await TestSetupHelper.disableAnimations(page);

    await page.evaluate(() => {
      (window as any).fullscreenService?.setFullscreenOverride(true);
    });

    const header = page.locator("app-editor-title");
    await header.waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot("race-editor-fullscreen.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display banner and disabled controls for race that cannot be edited", async ({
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

    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);

    await expect(page).toHaveScreenshot("race-editor-cannot-be-edited.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display Crash and Learn section when disabled", async ({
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

    await enterEditMode(page);

    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);
    await ensureSectionState(page, "Groups", false);
    await ensureSectionState(page, "Season Points", false);
    await ensureSectionState(page, "Crash and Learn", true);

    const cnlSection = page.locator("#crash-and-learn-section");
    await cnlSection.waitFor({ state: "visible", timeout: 10000 });
    await cnlSection.scrollIntoViewIfNeeded();

    await TestSetupHelper.disableAnimations(page);
    await expect(cnlSection).toHaveScreenshot("race-editor-cnl-disabled.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display Crash and Learn section when enabled", async ({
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

    await enterEditMode(page);

    await ensureSectionState(page, "General", false);
    await ensureSectionState(page, "Scoring", false);
    await ensureSectionState(page, "Analog Fuel", false);
    await ensureSectionState(page, "Digital Fuel", false);
    await ensureSectionState(page, "Teams", false);
    await ensureSectionState(page, "Heats", false);
    await ensureSectionState(page, "Groups", false);
    await ensureSectionState(page, "Season Points", false);
    await ensureSectionState(page, "Crash and Learn", true);

    const cnlSection = page.locator("#crash-and-learn-section");
    await cnlSection.waitFor({ state: "visible", timeout: 10000 });

    const cnlToggle = page
      .locator('.cnl-config-section label:has-text("Enable Crash and Learn")')
      .first();
    await cnlToggle.scrollIntoViewIfNeeded();
    await cnlToggle.click();

    await page
      .locator("#cnl-auto-crash-time-input")
      .waitFor({ state: "visible", timeout: 5000 });
    await cnlSection.scrollIntoViewIfNeeded();

    await TestSetupHelper.disableAnimations(page);
    await expect(cnlSection).toHaveScreenshot("race-editor-cnl-enabled.png", {
      timeout: 15000,
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display race config import conflict modal", async ({ page }) => {
    await page.route("**/api/races/import-config**", async (route) => {
      await route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({
          conflict: true,
          existing_name: "Grand Prix",
          suggested_name: "Grand Prix (Copy)",
        }),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    const fileInput = page.locator("#configFileInput");
    await fileInput.setInputFiles({
      name: "Grand_Prix.rccfg.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });

    const modal = page.locator("#config-conflict-modal-content");
    await expect(modal).toBeVisible();
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.mouse.move(0, 0);
    await TestSetupHelper.disableAnimations(page);

    await expect(modal).toHaveScreenshot(
      "race-editor-config-conflict-modal.png",
      {
        timeout: 15000,
        maxDiffPixelRatio: 0.05,
      },
    );
  });
});
