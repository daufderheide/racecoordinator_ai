import { expect, Page } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

export async function setupRaceEditorMocks(page: Page): Promise<void> {
  await TestSetupHelper.setupStandardMocks(page);
  await TestSetupHelper.setupRaceWebSocketMocks(page);
  await TestSetupHelper.setupThemeMocks(page);
  await TestSetupHelper.setupCustomUiMocks(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForLoadState("networkidle");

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
}

export async function ensureRaceEditorSectionState(
  page: Page,
  sectionText: string,
  expand: boolean,
): Promise<void> {
  const escapedText = sectionText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const header = page.locator(".section-header").filter({
    has: page.locator("h1, h2, h3, h4", {
      hasText: new RegExp(`^\\s*${escapedText}\\s*$`),
    }),
  });
  const icon = header.locator(".expander-icon, .card-chevron");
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

export async function enterRaceEditorEditMode(page: Page): Promise<void> {
  await page.locator("#edit-track-btn").click();
  await expect(page.locator("#race-name-input")).toBeEnabled();
  await TestSetupHelper.blurActiveElement(page);
  await TestSetupHelper.disableAnimations(page);
}

export async function settleRaceEditor(page: Page): Promise<void> {
  await TestSetupHelper.blurActiveElement(page);
  await page.mouse.move(0, 0);
  await TestSetupHelper.disableAnimations(page);
}
