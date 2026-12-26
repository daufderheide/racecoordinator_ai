import { expect, Page, test } from "@playwright/test";
import { InspectorKitHarnessE2e } from "@app/components/ui-editor/inspector-kit/testing/inspector-kit.harness.e2e";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openActionButtonInspector(
  page: Page,
  widget: Record<string, any>,
): Promise<InspectorKitHarnessE2e> {
  await TestSetupHelper.setupSettings(page, {
    columnEditorMinimized: true,
    columnEditorPositionX: 9999,
    columnEditorPositionY: 9999,
    layoutEditorHelpShown: true,
    uiEditorHelpShown: true,
    racedayLayout: {
      widgets: [widget],
    },
  });

  await TestSetupHelper.waitForLocalization(
    page,
    "en",
    page.goto("/layout-editor?edit=true"),
  );
  await TestSetupHelper.disableAnimations(page);
  await page.locator(".layout-editor-content").waitFor({ state: "visible" });

  // Select the action button widget via its wrapper after it is visibly mounted
  const actionButtonWidget = page
    .locator(".widget-wrapper")
    .filter({ has: page.locator("app-raceday-action-button") })
    .first();
  await actionButtonWidget.waitFor({ state: "visible" });
  await actionButtonWidget.dispatchEvent("pointerdown");

  // Wait for the inspector panel to be visible and open Text (Label) + Behaviour
  const inspectorPanel = page.locator(".widget-inspector-panel");
  await inspectorPanel.waitFor({ state: "visible" });

  const kit = new InspectorKitHarnessE2e(page);
  await kit.waitForForm();
  await kit.openFolder("behaviour");
  await kit.openFolder("text");
  await kit.openPart("label");
  await kit.settle('[data-folder="text"]');
  return kit;
}

test.describe("Action Button Inspector Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.setupThemeMocks(page);
    await TestSetupHelper.setupCustomUiMocks(page);
    await TestSetupHelper.setupFileSystemMock(page, {});
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("should display action button inspector", async ({ page }) => {
    const kit = await openActionButtonInspector(page, {
      id: "test-widget",
      widgetType: "action-start-resume",
      x: 100,
      y: 100,
      width: 170,
      height: 80,
      scaleMode: "auto",
      customSettings: {
        backgroundColor: "",
        fontSize: 24,
      },
    });

    await expect(kit.panel).toHaveScreenshot("action-button-inspector.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should display action button inspector for action back button", async ({
    page,
  }) => {
    const kit = await openActionButtonInspector(page, {
      id: "test-back-widget",
      widgetType: "action-back",
      x: 100,
      y: 100,
      width: 36,
      height: 36,
      scaleMode: "auto",
      customSettings: {
        backgroundColor: "",
        fontSize: 24,
      },
    });

    await expect(kit.panel).toHaveScreenshot(
      "action-back-button-inspector.png",
      {
        animations: "disabled",
        maxDiffPixelRatio: 0.05,
      },
    );
  });
});
