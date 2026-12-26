import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

async function openLoginDialog(page: Page) {
  await TestSetupHelper.waitForLocalization(
    page,
    "en",
    page.goto("/default-raceday"),
  );

  const loginBtn = page.locator('[data-testid="raceday-menu-login"]');
  await expect(loginBtn).toBeVisible();
  await loginBtn.click();

  const modal = page.locator("app-login-dialog .modal-content");
  await expect(modal).toBeVisible();
  return modal;
}

test.describe("Login Dialog Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.route("**/api/auth/role", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ role: "VIEWER" }),
      });
    });
  });

  test("should display director login dialog", async ({ page }) => {
    const modal = await openLoginDialog(page);
    await TestSetupHelper.blurActiveElement(page);

    await expect(modal).toHaveScreenshot("login-dialog.png", {
      animations: "disabled",
    });
  });

  test("should display invalid password error state", async ({ page }) => {
    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ message: "Invalid password" }),
      });
    });

    const modal = await openLoginDialog(page);
    await modal.locator("input.form-input").fill("wrong");
    await modal.locator("button.btn-confirm").click();
    await expect(modal.locator(".error-message")).toBeVisible();
    await TestSetupHelper.blurActiveElement(page);

    await expect(modal).toHaveScreenshot("login-dialog-error.png", {
      animations: "disabled",
    });
  });
});
