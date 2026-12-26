import { expect, test } from "@playwright/test";
import {
  MOCK_DRIVER_LABELS,
  MOCK_DRIVERS,
} from "@app/testing/data/drivers_data";
import { MOCK_TEAMS } from "@app/testing/data/teams_data";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { TeamEditorHarnessE2e } from "./testing/team-editor.harness.e2e";

test.describe("Team Editor Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await page.setViewportSize({ width: 1600, height: 900 });
    await TestSetupHelper.disableAnimations(page);
  });

  async function enterEditMode(page: any) {
    await page.locator("#edit-track-btn").click();
    await expect(page.locator("#team-name-input")).toBeEnabled();
    await TestSetupHelper.blurActiveElement(page);
    await TestSetupHelper.disableAnimations(page);
  }

  test("should display team editor", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );

    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await enterEditMode(page);

    await expect(page).toHaveScreenshot("team-editor-initial.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display team editor in French stress locale", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, { language: "fr" });
    await TestSetupHelper.waitForLocalization(
      page,
      "fr",
      page.goto("/team-editor?id=t1"),
    );

    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await enterEditMode(page);

    await expect(page).toHaveScreenshot("team-editor-fr.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display team editor in read-only mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );

    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);

    await expect(page).toHaveScreenshot("team-editor-read-only.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display team editor with newly created team and selected name", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await page.locator("#add-item-btn").click();
    await page.waitForFunction(() => {
      const input = document.querySelector(
        "#team-name-input",
      ) as HTMLInputElement;
      return (
        input &&
        input.value.startsWith("New Team") &&
        document.activeElement === input &&
        input.selectionStart === 0 &&
        input.selectionEnd === input.value.length
      );
    });
    await page.mouse.move(0, 0);
    await TestSetupHelper.disableAnimations(page);

    await expect(page.locator(".content-split")).toHaveScreenshot(
      "team-editor-new.png",
      {
        animations: "disabled",
        maxDiffPixelRatio: 0.05,
      },
    );
  });

  test("should open avatar selector", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );

    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await enterEditMode(page);

    const container = page.locator(".page-container");
    const harness = new TeamEditorHarnessE2e(container);

    await harness.clickAvatar();

    const modal = page.locator("app-item-selector .modal-content");
    await modal.waitFor({ state: "visible" });
    await TestSetupHelper.blurActiveElement(page);

    await expect(modal).toHaveScreenshot("team-editor-avatar-selector.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should allow adding/removing drivers", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );

    const container = page.locator(".page-container");
    const _harness = new TeamEditorHarnessE2e(container);

    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await enterEditMode(page);

    // Click on the first available driver to assign them
    const availableDriver = page.locator(".driver-grid .driver-item").first();
    await availableDriver.click();
    await TestSetupHelper.blurActiveElement(page);

    await expect(page.locator("#team-members-card")).toHaveScreenshot(
      "team-editor-driver-added.png",
      {
        animations: "disabled",
        maxDiffPixelRatio: 0.05,
      },
    );
  });

  test("should display team editor with assigned labels", async ({ page }) => {
    const teamsWithLabels = MOCK_TEAMS.map((t) => {
      if (t.entity_id === "t1") {
        return { ...t, labelIds: ["lbl-pro", "lbl-amateur"] };
      }
      return t;
    });

    await page.route("**/api/teams", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(teamsWithLabels),
      });
    });

    await page.route("**/api/teams/*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(teamsWithLabels[0]),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );

    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await enterEditMode(page);

    await expect(page.locator("#team-labels-card")).toHaveScreenshot(
      "team-editor-with-labels.png",
      {
        animations: "disabled",
        maxDiffPixelRatio: 0.05,
      },
    );
  });

  test("should display team editor with multi-label overflow shrunk to dots", async ({
    page,
  }) => {
    const multiLabels = [
      ...MOCK_DRIVER_LABELS,
      { entity_id: "lbl-vet", name: "Veteran", color: "#d97706" },
      { entity_id: "lbl-champ", name: "Champion", color: "#9333ea" },
    ];

    const teamWithManyLabels = {
      ...MOCK_TEAMS[0],
      labelIds: ["lbl-pro", "lbl-amateur", "lbl-rookie", "lbl-vet"],
      driverIds: ["d1", "d2"],
    };

    const overflowDrivers = [
      {
        ...MOCK_DRIVERS[0],
        entity_id: "d1",
        name: "Alice",
        nickname: "The Rocket",
        label_ids: ["lbl-pro"],
      },
      {
        ...MOCK_DRIVERS[1],
        entity_id: "d2",
        name: "Bob",
        nickname: "Drift King",
        label_ids: ["lbl-pro", "lbl-amateur"],
      },
      {
        ...MOCK_DRIVERS[2],
        entity_id: "d3",
        name: "Charlie",
        nickname: "Speedy",
        label_ids: ["lbl-pro", "lbl-amateur", "lbl-rookie"],
      },
      {
        ...MOCK_DRIVERS[3],
        entity_id: "d4",
        name: "Dave",
        nickname: "Apex Hunter",
        label_ids: [
          "lbl-pro",
          "lbl-amateur",
          "lbl-rookie",
          "lbl-vet",
          "lbl-champ",
        ],
      },
    ];

    await page.route("**/api/driver-labels", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(multiLabels),
      });
    });

    await page.route("**/api/drivers", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(overflowDrivers),
      });
    });

    await page.route("**/api/teams", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([teamWithManyLabels]),
      });
    });

    await page.route("**/api/teams/*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(teamWithManyLabels),
      });
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/team-editor?id=t1"),
    );

    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });

    await enterEditMode(page);

    await TestSetupHelper.hideElements(page, [
      "app-editor-title",
      "#team-config-panel",
      "#team-profile-panel",
    ]);
    const clip = await TestSetupHelper.getClipForLocators(page, [
      page.locator("#team-labels-card"),
      page.locator("#team-members-card"),
    ]);
    await expect(page).toHaveScreenshot(
      "team-editor-labels-overflow-dots.png",
      {
        clip,
        animations: "disabled",
        maxDiffPixelRatio: 0.05,
      },
    );
  });
});
