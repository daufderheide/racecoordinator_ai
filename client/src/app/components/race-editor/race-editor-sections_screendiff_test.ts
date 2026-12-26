import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import {
  ensureRaceEditorSectionState,
  enterRaceEditorEditMode,
  settleRaceEditor,
  setupRaceEditorMocks,
} from "./testing/race-editor-visual.helper";

async function openTechFlagsSection(page: Page) {
  await page.setViewportSize({ width: 1280, height: 1100 });
  await TestSetupHelper.waitForLocalization(
    page,
    "en",
    page.goto("/race-editor?id=r1&driverCount=4"),
  );
  await enterRaceEditorEditMode(page);
  await page
    .locator("#race-editor-nav .section-nav-item", {
      hasText: "Tech Inspection Flags",
    })
    .click();
  await ensureRaceEditorSectionState(page, "Tech Inspection Flags", true);
  const section = page.locator("#tech-flags-section");
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator("#tech-flags-enabled-input")).toBeVisible();
  return section;
}

test.describe("Race Editor Sections Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await setupRaceEditorMocks(page);
  });

  test("should show Racing Yellow controls in the race editor", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/race-editor?id=r1&driverCount=4"),
    );
    await enterRaceEditorEditMode(page);
    const section = page.locator("#start-method-section");
    if (
      await section
        .locator(".expander-icon, .card-chevron")
        .evaluate((icon) => icon.classList.contains("collapsed"))
    ) {
      await section.locator(".section-header").click();
    }
    const options = section.locator("#racing-yellow-settings");
    await options.getByText("Racing Yellow", { exact: true }).click();
    await settleRaceEditor(page);
    await expect(options).toHaveScreenshot("race-editor-racing-yellow.png", {
      animations: "disabled",
    });
  });

  test("should show the Tech Flags tab switched off", async ({ page }) => {
    const section = await openTechFlagsSection(page);
    await settleRaceEditor(page);
    await expect(section).toHaveScreenshot("race-editor-tech-flags-off.png", {
      animations: "disabled",
    });
  });

  test("should show the Tech Flags tab switched on with its rules", async ({
    page,
  }) => {
    const section = await openTechFlagsSection(page);
    await section.locator("#tech-flags-enabled-input").click();
    await expect(
      section.locator('[data-testid="tech-flags-lap-ahead-input"]'),
    ).toBeEnabled();
    await settleRaceEditor(page);
    await expect(section).toHaveScreenshot("race-editor-tech-flags-on.png", {
      animations: "disabled",
    });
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);

    await settleRaceEditor(page);
    await expect(page.locator("#scoring-section")).toHaveScreenshot(
      "race-editor-scoring-expanded.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display Scoring Heat column with Fastest Lap and tiebreaker selector", async ({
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
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);

    const rankingSelect = page.locator("#heat-ranking-select");
    await rankingSelect.scrollIntoViewIfNeeded();
    await rankingSelect.click();
    await page
      .locator(".custom-select-option[data-value='FASTEST_LAP']")
      .click();

    const tiebreakerSelect = page.locator("#heat-tiebreaker-select");
    await tiebreakerSelect.waitFor({ state: "visible", timeout: 10000 });

    const heatScoringCol = page
      .locator("#scoring-section .scoring-column")
      .first();
    await heatScoringCol.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(heatScoringCol).toHaveScreenshot(
      "race-editor-scoring-fastest-lap-tiebreaker.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display Scoring Overall column with Step-Up configuration", async ({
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
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Scoring", true);

    const stepUpInput = page.locator("#step-up-input");
    await stepUpInput.waitFor({ state: "visible", timeout: 10000 });
    await stepUpInput.fill("2");

    const overallScoringCol = page
      .locator("#scoring-section .scoring-column")
      .nth(1);
    await overallScoringCol.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(overallScoringCol).toHaveScreenshot(
      "race-editor-scoring-step-up-configured.png",
      { timeout: 15000, animations: "disabled" },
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);

    await settleRaceEditor(page);
    await expect(page.locator("#team-options-section")).toHaveScreenshot(
      "race-editor-team-expanded.png",
      { timeout: 15000, animations: "disabled" },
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", true);

    await settleRaceEditor(page);
    await expect(page.locator("#heats-section")).toHaveScreenshot(
      "race-editor-heats-expanded.png",
      { timeout: 15000, animations: "disabled" },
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", true);

    const groupEnabledLabel = page.locator("#groups-enabled-input");
    await groupEnabledLabel.scrollIntoViewIfNeeded();
    await groupEnabledLabel.click();

    await settleRaceEditor(page);
    await expect(page.locator("#group-section")).toHaveScreenshot(
      "race-editor-groups-expanded.png",
      { timeout: 15000, animations: "disabled" },
    );
  });

  test("should display Groups Heats card with Rotate Group Heats enabled", async ({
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
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", true);

    const groupEnabledLabel = page.locator("#groups-enabled-input");
    await groupEnabledLabel.scrollIntoViewIfNeeded();
    await groupEnabledLabel.click();

    const rotateLabel = page.locator("#groups-rotate-heats-input").first();
    await rotateLabel.scrollIntoViewIfNeeded();
    await rotateLabel.click();

    const groupHeatsHeader = page.locator(
      "#group-section .groups-heats-group > .config-header",
    );
    const groupHeatsItems = page.locator(
      "#group-section .groups-heats-group .checkbox-section",
    );
    await groupHeatsHeader.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      groupHeatsHeader,
      groupHeatsItems.nth(0),
      groupHeatsItems.nth(2),
    ]);

    await expect(page).toHaveScreenshot("race-editor-groups-rotate-heats.png", {
      clip,
      timeout: 15000,
      animations: "disabled",
    });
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", false);
    await ensureRaceEditorSectionState(page, "Season Points", true);

    await settleRaceEditor(page);
    await expect(page.locator("#season-points-section")).toHaveScreenshot(
      "race-editor-season-points-expanded.png",
      { timeout: 15000, animations: "disabled" },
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", false);
    await ensureRaceEditorSectionState(page, "Season Points", false);

    const pointsSection = page.locator("#points-scoring-section");
    await pointsSection.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(pointsSection).toHaveScreenshot(
      "race-editor-points-scoring-disabled.png",
      { timeout: 15000, animations: "disabled" },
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

    await enterRaceEditorEditMode(page);

    const rankingSelect = page.locator("#overall-ranking-select");
    await rankingSelect.scrollIntoViewIfNeeded();
    await rankingSelect.click();
    await page.locator(".custom-select-option[data-value='POINTS']").click();

    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", false);
    await ensureRaceEditorSectionState(page, "Season Points", false);
    await ensureRaceEditorSectionState(page, "Points Scoring", true);

    const pointsSection = page.locator("#points-scoring-section");
    await pointsSection.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(pointsSection).toHaveScreenshot(
      "race-editor-points-scoring-expanded.png",
      { timeout: 15000, animations: "disabled" },
    );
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", false);
    await ensureRaceEditorSectionState(page, "Season Points", false);
    await ensureRaceEditorSectionState(page, "Crash and Learn", true);

    const cnlSection = page.locator("#crash-and-learn-section");
    await cnlSection.waitFor({ state: "visible", timeout: 10000 });
    await cnlSection.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(cnlSection).toHaveScreenshot("race-editor-cnl-disabled.png", {
      timeout: 15000,
      animations: "disabled",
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

    await enterRaceEditorEditMode(page);
    await ensureRaceEditorSectionState(page, "General", false);
    await ensureRaceEditorSectionState(page, "Scoring", false);
    await ensureRaceEditorSectionState(page, "Analog Fuel", false);
    await ensureRaceEditorSectionState(page, "Digital Fuel", false);
    await ensureRaceEditorSectionState(page, "Teams", false);
    await ensureRaceEditorSectionState(page, "Heats", false);
    await ensureRaceEditorSectionState(page, "Groups", false);
    await ensureRaceEditorSectionState(page, "Season Points", false);
    await ensureRaceEditorSectionState(page, "Crash and Learn", true);

    const cnlSection = page.locator("#crash-and-learn-section");
    await cnlSection.waitFor({ state: "visible", timeout: 10000 });

    const cnlToggle = page.locator("#cnl-enabled-input");
    await cnlToggle.scrollIntoViewIfNeeded();
    await cnlToggle.click();

    await page
      .locator("#cnl-auto-crash-time-input")
      .waitFor({ state: "visible", timeout: 5000 });
    await cnlSection.scrollIntoViewIfNeeded();
    await settleRaceEditor(page);

    await expect(cnlSection).toHaveScreenshot("race-editor-cnl-enabled.png", {
      timeout: 15000,
      animations: "disabled",
    });
  });
});
