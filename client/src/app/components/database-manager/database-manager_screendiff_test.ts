import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { DatabaseManagerHarnessE2e } from "./testing/database-manager.harness.e2e";

test.describe("Database Manager Visuals", () => {
  let mockDatabases = [
    {
      name: "db1",
      driverCount: 10,
      teamCount: 5,
      carCount: 10,
      trackCount: 2,
      raceCount: 5,
      eventCount: 3,
      seasonCount: 1,
      assetCount: 20,
      sizeBytes: 1024000,
    },
    {
      name: "db2",
      driverCount: 5,
      teamCount: 2,
      carCount: 4,
      trackCount: 1,
      raceCount: 2,
      eventCount: 2,
      seasonCount: 1,
      assetCount: 5,
      sizeBytes: 512000,
    },
  ];

  test.beforeEach(async ({ page }) => {
    mockDatabases = [
      {
        name: "db1",
        driverCount: 10,
        teamCount: 5,
        carCount: 10,
        trackCount: 2,
        raceCount: 5,
        eventCount: 3,
        seasonCount: 1,
        assetCount: 20,
        sizeBytes: 1024000,
      },
      {
        name: "db2",
        driverCount: 5,
        teamCount: 2,
        carCount: 4,
        trackCount: 1,
        raceCount: 2,
        eventCount: 2,
        seasonCount: 1,
        assetCount: 5,
        sizeBytes: 512000,
      },
    ];

    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);

    await page.route("**/api/databases", async (route) => {
      await route.fulfill({ json: mockDatabases });
    });

    await page.route("**/api/databases/current*", async (route) => {
      await route.fulfill({ json: { name: "db1" } });
    });

    await page.route("**/api/databases/create", async (route) => {
      const data = route.request().postDataJSON();
      const newDb = {
        name: data.name,
        driverCount: 0,
        teamCount: 0,
        carCount: 0,
        trackCount: 0,
        raceCount: 0,
        eventCount: 0,
        seasonCount: 0,
        assetCount: 0,
        sizeBytes: 0,
      };
      mockDatabases.push(newDb);
      await route.fulfill({ json: newDb });
    });

    await page.route("**/api/databases/switch", async (route) => {
      const data = route.request().postDataJSON();
      await route.fulfill({ json: { name: data.name } });
    });

    await page.route("**/api/databases/copy", async (route) => {
      const data = route.request().postDataJSON();
      const newDb = {
        name: data.name,
        driverCount: 10,
        teamCount: 5,
        carCount: 10,
        trackCount: 2,
        raceCount: 5,
        eventCount: 3,
        seasonCount: 1,
        assetCount: 20,
        sizeBytes: 1024000,
      };
      mockDatabases.push(newDb);
      await route.fulfill({ json: newDb });
    });

    await page.route("**/api/databases/reset", async (route) => {
      await route.fulfill({
        json: {
          name: "db1",
          driverCount: 0,
          teamCount: 0,
          carCount: 0,
          trackCount: 0,
          raceCount: 0,
          eventCount: 0,
          seasonCount: 0,
          assetCount: 0,
          sizeBytes: 0,
        },
      });
    });

    await page.route("**/api/databases/delete", async (route) => {
      const data = route.request().postDataJSON();
      mockDatabases = mockDatabases.filter((d) => d.name !== data.name);
      await route.fulfill({ json: {} });
    });

    await page.addInitScript(() => {
      window.localStorage.setItem("databaseManagerHelpShown", "true");
      window.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent =
          ".connection-lost-overlay, app-acknowledgement-modal, app-help-overlay { display: none !important; }";
        document.head.appendChild(style);
      });
    });
  });

  test("should display database manager with mocked databases", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/database-manager"),
    );

    const container = page.locator(".page-container");
    const _harness = new DatabaseManagerHarnessE2e(container);

    // Wait for database rows to be rendered
    await page
      .locator("button.saved-list-item")
      .first()
      .waitFor({ state: "visible" });

    await expect(page).toHaveScreenshot("database-manager-initial.png");
  });

  test("should display database manager in French stress locale", async ({
    page,
  }) => {
    await TestSetupHelper.setupSettings(page, { language: "fr" });
    await TestSetupHelper.waitForLocalization(
      page,
      "fr",
      page.goto("/database-manager"),
    );

    await page
      .locator("button.saved-list-item")
      .first()
      .waitFor({ state: "visible" });
    await TestSetupHelper.blurActiveElement(page);

    await expect(page).toHaveScreenshot("database-manager-fr.png");
  });

  // 'should handle database creation' and 'should handle database switching' tests removed:
  // They had no screenshots and are fully covered by unit tests.

  test("should handle database import visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/database-manager"),
    );

    const container = page.locator(".page-container");
    const harness = new DatabaseManagerHarnessE2e(container);

    const fileChooserPromise = page.waitForEvent("filechooser");
    await harness.clickImportDatabase();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "import_test.zip",
      mimeType: "application/zip",
      buffer: Buffer.from([]),
    });

    await harness.waitForInputModalVisible(5000);

    // Trigger duplicate name error visually
    await harness.setInputModalValue("db1");
    await TestSetupHelper.blurActiveElement(page);

    await expect(
      page.locator("app-database-manager > .modal-backdrop .modal-content"),
    ).toHaveScreenshot("database-manager-import-error.png");
  });

  test("should handle database copy visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/database-manager"),
    );

    const container = page.locator(".page-container");
    const harness = new DatabaseManagerHarnessE2e(container);

    await page
      .locator("button.saved-list-item")
      .first()
      .waitFor({ state: "visible" });
    await harness.selectDatabase(0);
    // Ensure button is ready
    await page.locator("#copy-item-btn").waitFor({ state: "visible" });
    await harness.clickCopyDatabase();
    await harness.waitForInputModalVisible(5000);
    await TestSetupHelper.blurActiveElement(page);

    await expect(
      page.locator("app-database-manager > .modal-backdrop .modal-content"),
    ).toHaveScreenshot("database-manager-copy-modal.png");
  });

  test("should handle database reset visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/database-manager"),
    );

    const container = page.locator(".page-container");
    const harness = new DatabaseManagerHarnessE2e(container);

    await page
      .locator("button.saved-list-item")
      .first()
      .waitFor({ state: "visible" });
    await harness.selectDatabase(0);
    // Ensure button is ready
    await page.locator("#reset-btn").waitFor({ state: "visible" });
    await harness.clickResetDatabase();
    // Wait for confirmation modal content to be rendered
    const confirmModal = page.locator("#confirmation-modal-content");
    await confirmModal.waitFor({ state: "visible" });
    await TestSetupHelper.blurActiveElement(page);

    await expect(confirmModal).toHaveScreenshot(
      "database-manager-reset-confirm.png",
    );
  });

  test("should handle database delete visuals", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/database-manager"),
    );

    const container = page.locator(".page-container");
    const harness = new DatabaseManagerHarnessE2e(container);

    await page
      .locator("button.saved-list-item")
      .first()
      .waitFor({ state: "visible" });
    // Select a non-current database
    await harness.selectDatabase(1);
    // Ensure button is ready
    await page.locator("#delete-track-btn").waitFor({ state: "visible" });
    await harness.clickDeleteDatabase();
    // Wait for confirmation modal content to be rendered
    const confirmModal = page.locator("#confirmation-modal-content");
    await confirmModal.waitFor({ state: "visible" });
    await TestSetupHelper.blurActiveElement(page);

    await expect(confirmModal).toHaveScreenshot(
      "database-manager-delete-confirm.png",
    );
  });
});
