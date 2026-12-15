import { expect, Page, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Bug Report Modal", () => {
  test.beforeEach(async ({ page }) => {
    await TestSetupHelper.setupStandardMocks(page, {
      skipIntro: true,
      walkthroughSeen: true,
    });

    await page.route("**/api/bug-report/logs", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          available: true,
          lineCount: 3,
          logs: [
            "2026-12-15 14:00:01.123 INFO  c.a.App - Using app data directory: /Users/<redacted>/rc_data",
            "2026-12-15 14:00:02.456 WARN  c.a.client - [CLIENT <redacted>#ab12] Slow frame detected",
            "2026-12-15 14:00:05.789 ERROR c.a.h.RaceControlHandler - Failed to start race",
          ].join("\n"),
        }),
      });
    });

    await page.route("**/api/bug-report/github-user*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          exists: true,
          statusCode: 200,
          login: "daufderheide",
          name: "Dave Aufderheide",
          avatarUrl: "",
        }),
      });
    });

    await page.route("**/api/bug-report/submit", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          statusCode: 201,
          issueNumber: 142,
          issueUrl:
            "https://github.com/daufderheide/racecoordinator_ai/issues/142",
          reportId: "test-report-id",
        }),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await TestSetupHelper.waitForLocalization(page, "en", page.goto("/"));
    await TestSetupHelper.disableAnimations(page);
    await page.locator("#report-bug-btn").waitFor({ state: "visible" });
  });

  async function openBugReportDialog(page: Page) {
    await page.locator("#report-bug-btn").click();
    const dialog = page.locator("dialog.bug-report-dialog[open]");
    await expect(dialog).toBeVisible();
    await TestSetupHelper.blurActiveElement(page);
    return dialog;
  }

  test("should display bug report dialog on open", async ({ page }) => {
    const dialog = await openBugReportDialog(page);

    await expect(dialog).toHaveScreenshot("bug-report-modal-initial.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("should display verified GitHub user and scrubbed logs preview", async ({
    page,
  }) => {
    const dialog = await openBugReportDialog(page);

    await dialog.locator("#bug-report-github-user").fill("daufderheide");
    await dialog.locator("#bug-report-verify-user-btn").click();
    await dialog.locator(".bug-user-status.verified").waitFor({
      state: "visible",
    });

    await dialog.locator("#bug-report-preview-logs-btn").click();
    const preview = dialog.locator(".bug-logs-preview");
    await preview.waitFor({ state: "visible" });
    await preview.scrollIntoViewIfNeeded();
    await TestSetupHelper.blurActiveElement(page);

    await expect(dialog).toHaveScreenshot("bug-report-modal-logs-preview.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });

  test("should display created GitHub issue confirmation state", async ({
    page,
  }) => {
    const dialog = await openBugReportDialog(page);

    await dialog
      .locator("#bug-report-subject")
      .fill("[Raceday Setup] -- Start button unresponsive");
    await dialog.locator("#bug-report-submit-btn").click();
    await dialog.locator("#bug-report-issue-link").waitFor({
      state: "visible",
    });
    await TestSetupHelper.blurActiveElement(page);

    await expect(dialog).toHaveScreenshot("bug-report-modal-success.png", {
      maxDiffPixelRatio: 0.05,
      animations: "disabled",
    });
  });
});
