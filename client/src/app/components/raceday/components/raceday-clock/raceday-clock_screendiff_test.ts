import { expect, test } from "@playwright/test";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Raceday Clock Widget Visuals", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const fixedMs = Date.UTC(2026, 11, 6, 14, 5, 9, 250);
      const OrigDate = window.Date;
      function FixedDate(this: any, ...args: any[]) {
        if (!(this instanceof FixedDate)) {
          return new OrigDate(fixedMs).toString();
        }
        return args.length === 0
          ? new OrigDate(fixedMs)
          : new (OrigDate as any)(...args);
      }
      FixedDate.prototype = OrigDate.prototype;
      FixedDate.now = () => fixedMs;
      FixedDate.parse = OrigDate.parse;
      FixedDate.UTC = OrigDate.UTC;
      (window as any).Date = FixedDate;
    });

    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });

    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1600,
        baseHeight: 900,
        widgets: [
          {
            id: "w-clock-digital-default",
            widgetType: "clock",
            x: 60,
            y: 60,
            width: 320,
            height: 140,
            zIndex: 1,
            scaleMode: "auto",
            customSettings: {
              clockMode: "digital",
              timezone: "UTC",
              hourFormat: "24h",
              showSeconds: true,
            },
          },
          {
            id: "w-clock-digital-date",
            widgetType: "clock",
            x: 420,
            y: 60,
            width: 380,
            height: 170,
            zIndex: 1,
            scaleMode: "auto",
            customSettings: {
              clockMode: "digital",
              timezone: "UTC",
              hourFormat: "12h",
              showSeconds: true,
              showAmPm: true,
              leadingZeroHour: false,
              digitalGlow: true,
              showDate: true,
              datePosition: "below",
              dateFormat: "medium",
              showWeekday: true,
              showTimezoneLabel: true,
              timeTextColor: "#38bdf8",
              ampmTextColor: "#f59e0b",
              dateTextColor: "#e2e8f0",
              backgroundColor: "#0f172a",
              borderColor: "#38bdf8",
              borderWidth: 2,
              borderRadius: 10,
            },
          },
          {
            id: "w-clock-analog-railway",
            widgetType: "clock",
            x: 60,
            y: 260,
            width: 240,
            height: 240,
            zIndex: 1,
            scaleMode: "auto",
            customSettings: {
              clockMode: "analog",
              timezone: "UTC",
              analogStyle: "railway",
              dialShape: "circle",
              numberStyle: "none",
              tickStyle: "hours-and-minutes",
              handStyle: "lollipop",
              showAnalogSeconds: true,
              secondHandMotion: "tick",
              backgroundColor: "transparent",
              showBorder: false,
            },
          },
          {
            id: "w-clock-analog-chrono",
            widgetType: "clock",
            x: 340,
            y: 260,
            width: 240,
            height: 240,
            zIndex: 1,
            scaleMode: "auto",
            customSettings: {
              clockMode: "analog",
              timezone: "UTC",
              analogStyle: "chronograph",
              dialShape: "rounded-square",
              numberStyle: "roman",
              tickStyle: "hours",
              handStyle: "tapered",
              showAnalogSeconds: true,
              secondHandMotion: "tick",
              backgroundColor: "#020617",
              borderColor: "#e9c507",
              borderWidth: 2,
              borderRadius: 16,
            },
          },
          {
            id: "w-clock-both-stacked",
            widgetType: "clock",
            x: 640,
            y: 260,
            width: 280,
            height: 300,
            zIndex: 1,
            scaleMode: "auto",
            customSettings: {
              clockMode: "both",
              bothLayout: "stacked",
              timezone: "UTC",
              hourFormat: "24h",
              analogStyle: "modern",
              numberStyle: "quarterly",
              showDate: true,
              datePosition: "above",
              dateFormat: "iso",
              backgroundColor: "#0f172a",
              borderColor: "#334155",
              borderWidth: 2,
              borderRadius: 12,
            },
          },
          {
            id: "w-clock-both-overlay",
            widgetType: "clock",
            x: 960,
            y: 260,
            width: 260,
            height: 260,
            zIndex: 1,
            scaleMode: "auto",
            customSettings: {
              clockMode: "both",
              bothLayout: "overlay",
              timezone: "UTC",
              hourFormat: "24h",
              showSeconds: false,
              analogStyle: "classic",
              numberStyle: "arabic",
              tickStyle: "dots",
              backgroundColor: "transparent",
              showBorder: false,
            },
          },
        ],
      },
    });
  });

  test("should display default simple digital clock", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();

    const clock = page.locator("app-raceday-clock").nth(0);
    await clock.waitFor({ state: "visible" });

    await expect(clock).toHaveScreenshot("raceday-clock-digital-default.png", {
      animations: "disabled",
    });
  });

  test("should display digital clock with date, glow, AM/PM, and timezone", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();

    const clock = page.locator("app-raceday-clock").nth(1);
    await clock.waitFor({ state: "visible" });

    await expect(clock).toHaveScreenshot(
      "raceday-clock-digital-date-glow.png",
      {
        animations: "disabled",
      },
    );
  });

  test("should display analog railway clock", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();

    const clock = page.locator("app-raceday-clock").nth(2);
    await clock.waitFor({ state: "visible" });

    await expect(clock).toHaveScreenshot("raceday-clock-analog-railway.png", {
      animations: "disabled",
    });
  });

  test("should display analog chronograph clock with rounded square dial and Roman numerals", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();

    const clock = page.locator("app-raceday-clock").nth(3);
    await clock.waitFor({ state: "visible" });

    await expect(clock).toHaveScreenshot(
      "raceday-clock-analog-chronograph.png",
      {
        animations: "disabled",
      },
    );
  });

  test("should display combined stacked analog and digital clock with date", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();

    const clock = page.locator("app-raceday-clock").nth(4);
    await clock.waitFor({ state: "visible" });

    await expect(clock).toHaveScreenshot("raceday-clock-both-stacked.png", {
      animations: "disabled",
    });
  });

  test("should display combined overlay clock with digital readout inside dial", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );
    await page.locator(".dashboard-wrapper").waitFor();

    const clock = page.locator("app-raceday-clock").nth(5);
    await clock.waitFor({ state: "visible" });

    await expect(clock).toHaveScreenshot("raceday-clock-both-overlay.png", {
      animations: "disabled",
    });
  });
});
