import { expect, test } from "@playwright/test";
import { RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

test.describe("Raceday Lane Column Standalone Widget Visuals", () => {
  test.beforeEach(async ({ page }) => {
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
            id: "w-col-1",
            widgetType: "lane-column",
            x: 80,
            y: 100,
            width: 320,
            height: 180,
            zIndex: 1,
            customSettings: {
              columnKey: "lapCount",
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#38bdf8",
              valueFontSize: 42,
            },
          },
          {
            id: "w-col-2",
            widgetType: "lane-column",
            x: 440,
            y: 100,
            width: 320,
            height: 180,
            zIndex: 1,
            customSettings: {
              columnKey: "lastLapTime",
              laneIndex: 1,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#10b981",
              valueFontSize: 36,
            },
          },
          {
            id: "w-col-last-laps-sep",
            widgetType: "lane-column",
            x: 80,
            y: 320,
            width: 520,
            height: 160,
            zIndex: 1,
            customSettings: {
              columnKey: "lastLaps",
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#e2e8f0",
              lastLapsCount: 5,
              lastLapsShowBorder: true,
              lastLapsBorderMode: "separator",
              lastLapsBorderColor: "#475569",
              lastLapsBorderWidth: 1,
              lastLapsBestLapHighlight: true,
              lastLapsBestLapTextColor: "#fbbf24",
              lastLapsBestLapBackgroundColor: "rgba(245, 158, 11, 0.2)",
              lastLapsBestLapShowBorder: true,
              lastLapsBestLapBorderColor: "#f59e0b",
              lastLapsBestLapBorderWidth: 2,
              lastLapsBestLapFontWeight: "bold",
            },
          },
          {
            id: "w-col-last-laps-box",
            widgetType: "lane-column",
            x: 80,
            y: 520,
            width: 520,
            height: 160,
            zIndex: 1,
            customSettings: {
              columnKey: "lastLaps",
              laneIndex: 1,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#0f172a",
              headerBackgroundColor: "#1e293b",
              headerTextColor: "#94a3b8",
              valueTextColor: "#f1f5f9",
              lastLapsCount: 4,
              lastLapsShowBorder: true,
              lastLapsBorderMode: "box",
              lastLapsBorderColor: "#334155",
              lastLapsBorderWidth: 1,
              lastLapsBorderRadius: 6,
              lastLapsBestLapHighlight: true,
              lastLapsBestLapTextColor: "#38bdf8",
              lastLapsBestLapBackgroundColor: "rgba(56, 189, 248, 0.15)",
              lastLapsBestLapShowBorder: true,
              lastLapsBestLapBorderColor: "#0284c7",
              lastLapsBestLapBorderWidth: 2,
              lastLapsBestLapBorderRadius: 6,
              lastLapsBestLapFontWeight: "bold",
            },
          },
          {
            id: "w-col-step-up",
            widgetType: "lane-column",
            x: 440,
            y: 320,
            width: 320,
            height: 160,
            zIndex: 1,
            customSettings: {
              columnKey: "stepUpStatus",
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#38bdf8",
              valueFontSize: 32,
            },
          },
        ],
      },
    });
  });

  async function setupRacedayWithHeat(page: any): Promise<void> {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r1" },
          name: "Driver Station Test",
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ef4444",
                foregroundColor: "#ffffff",
                length: 10,
              },
              {
                objectId: "l2",
                backgroundColor: "#3b82f6",
                foregroundColor: "#ffffff",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            stepUpStatus: "Active",
            driver: { name: "Alice", stepUpStatus: "Active" },
          },
          {
            objectId: "rp2",
            stepUpStatus: "Pending",
            driver: { name: "Bob", stepUpStatus: "Pending" },
          },
        ],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              lapCount: 14,
              lastLapTime: 5.421,
              bestLapTime: 5.123,
              stepUpStatus: "Active",
              lapTimes: [5.601, 5.432, 5.21, 5.123, 5.34, 5.421],
              driver: {
                objectId: "rp1",
                stepUpStatus: "Active",
                driver: { name: "Alice", stepUpStatus: "Active" },
              },
            },
            {
              objectId: "hd2",
              laneIndex: 1,
              lapCount: 12,
              lastLapTime: 5.689,
              bestLapTime: 5.25,
              stepUpStatus: "Pending",
              lapTimes: [5.8, 5.5, 5.25, 5.689],
              driver: {
                objectId: "rp2",
                stepUpStatus: "Pending",
                driver: { name: "Bob", stepUpStatus: "Pending" },
              },
            },
          ],
        },
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);
    await page.locator(".dashboard-wrapper").waitFor();
  }

  // #1284: the header and value text can be drawn in a regular weight.
  test("should draw a column bold by default and regular with Bold switched off", async ({
    page,
  }) => {
    const column = (id: string, x: number, bold: boolean) => ({
      id,
      widgetType: "lane-column",
      x,
      y: 100,
      width: 320,
      height: 180,
      zIndex: 1,
      customSettings: {
        columnKey: "driver.name",
        laneIndex: 0,
        showHeader: true,
        showBorder: true,
        borderWidth: 2,
        borderRadius: 8,
        backgroundColor: "#1e293b",
        headerBackgroundColor: "#0f172a",
        headerTextColor: "#94a3b8",
        valueTextColor: "#f8fafc",
        valueFontFamily: "Arial",
        headerFontFamily: "Arial",
        valueFontSize: 42,
        ...(bold ? {} : { headerFontBold: false, valueFontBold: false }),
      },
    });
    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1600,
        baseHeight: 900,
        widgets: [column("w-bold", 80, true), column("w-regular", 440, false)],
      },
    });
    await setupRacedayWithHeat(page);
    await expect(page.locator("app-raceday-lane-column")).toHaveCount(2);
    await expect(
      page.locator("app-raceday-lane-column .lane-col-text").first(),
    ).toHaveText("Alice");

    await expect(page).toHaveScreenshot(
      "raceday-lane-column-bold-regular.png",
      {
        clip: { x: 60, y: 80, width: 720, height: 220 },
        maxDiffPixelRatio: 0.05,
        animations: "disabled",
      },
    );
  });

  test("should display standalone driver station lane column widgets", async ({
    page,
  }) => {
    await setupRacedayWithHeat(page);

    const columnCard = page.locator("app-raceday-lane-column").first();
    await columnCard.waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-standalone.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should display standalone last laps widget with separator borders and best lap highlight", async ({
    page,
  }) => {
    await setupRacedayWithHeat(page);

    const columnCard = page.locator(".column-last-laps").nth(0);
    await columnCard.waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-last-laps-separator.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should display standalone last laps widget with box mode borders", async ({
    page,
  }) => {
    await setupRacedayWithHeat(page);

    const columnCard = page.locator(".column-last-laps").nth(1);
    await columnCard.waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-last-laps-box.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should display standalone step-up status lane column widget", async ({
    page,
  }) => {
    await setupRacedayWithHeat(page);

    const columnCard = page.locator("app-raceday-lane-column").filter({
      has: page.locator(".lane-col-header", { hasText: "STEP UP STATUS" }),
    });
    await columnCard.waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-step-up-status.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });
});

test.describe("Raceday Lane Column Team Driver Visuals", () => {
  test.beforeEach(async ({ page }) => {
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
            id: "w-col-team-name-under",
            widgetType: "lane-column",
            x: 80,
            y: 100,
            width: 340,
            height: 180,
            zIndex: 1,
            customSettings: {
              columnKey: "driver.name",
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#38bdf8",
              valueFontSize: 28,
            },
          },
          {
            id: "w-col-team-name-inset",
            widgetType: "lane-column",
            x: 460,
            y: 100,
            width: 340,
            height: 180,
            zIndex: 1,
            customSettings: {
              columnKey: "driver.name",
              insets: {
                "bottom-right": "participant.team.name",
              },
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#38bdf8",
              valueFontSize: 28,
            },
          },
          {
            id: "w-col-team-center",
            widgetType: "lane-column",
            x: 840,
            y: 100,
            width: 340,
            height: 180,
            zIndex: 1,
            customSettings: {
              columnKey: "participant.team.name",
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#10b981",
              valueFontSize: 28,
            },
          },
        ],
      },
    });
  });

  async function setupRacedayWithTeam(
    page: any,
    options: {
      requirePitStop?: boolean;
      raceState?: number;
      currentLocation?: number;
      canRefuel?: boolean;
    } = {},
  ): Promise<void> {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      raceState: options.raceState ?? 0,
      race: {
        race: {
          model: { entityId: "r_team_visual" },
          name: "Team Visual Race",
          teamOptions: {
            heat_lap_limit: 10,
            overall_lap_limit: 20,
            requirePitStopChangeDriver: options.requirePitStop ?? false,
            require_pit_stop_change_driver: options.requirePitStop ?? false,
          },
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#ef4444",
                foregroundColor: "#ffffff",
                length: 12.5,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            team: {
              model: { entityId: "t1" },
              name: "Scuderia Ferrari",
              driverIds: ["d1", "d2"],
            },
            driver: {
              model: { entityId: "d1" },
              name: "Charles Leclerc",
              nickname: "Lord Perceval",
            },
          },
        ],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              lapCount: 8,
              lastLapTime: 5.123,
              bestLapTime: 5.012,
              currentLocation: options.currentLocation ?? 0,
              canRefuel: options.canRefuel ?? false,
              driver: {
                objectId: "rp1",
                team: {
                  model: { entityId: "t1" },
                  name: "Scuderia Ferrari",
                  driverIds: ["d1", "d2"],
                },
                driver: {
                  model: { entityId: "d1" },
                  name: "Charles Leclerc",
                  nickname: "Lord Perceval",
                },
              },
              actualDriver: {
                model: { entityId: "d1" },
                name: "Charles Leclerc",
                nickname: "Lord Perceval",
              },
              participant: {
                objectId: "rp1",
                team: {
                  model: { entityId: "t1" },
                  name: "Scuderia Ferrari",
                  driverIds: ["d1", "d2"],
                },
                driver: {
                  model: { entityId: "d1" },
                  name: "Charles Leclerc",
                  nickname: "Lord Perceval",
                },
              },
            },
          ],
        },
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);
    if (options.raceState !== undefined) {
      await TestSetupHelper.sendRaceState(page, options.raceState);
    }
    await page.locator(".dashboard-wrapper").waitFor();
  }

  test("should display driver name with team name and pulldown indicator below driver name", async ({
    page,
  }) => {
    await setupRacedayWithTeam(page);

    const columnCard = page.locator("app-raceday-lane-column").nth(0);
    await columnCard.waitFor({ state: "visible" });
    await columnCard
      .locator(".team-name .team-pulldown-indicator")
      .waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-team-name-under-driver.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should display driver name with team name in inset and indicator next to inset", async ({
    page,
  }) => {
    await setupRacedayWithTeam(page);

    const columnCard = page.locator("app-raceday-lane-column").nth(1);
    await columnCard.waitFor({ state: "visible" });
    await columnCard
      .locator(".inset-team-name .team-pulldown-indicator")
      .waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-team-name-inset.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should display team name as center widget with indicator next to team name", async ({
    page,
  }) => {
    await setupRacedayWithTeam(page);

    const columnCard = page.locator("app-raceday-lane-column").nth(2);
    await columnCard.waitFor({ state: "visible" });
    await columnCard
      .locator(".lane-col-value > .team-pulldown-indicator")
      .waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-team-name-center.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should not display team pulldown indicator when car is on track during race requiring pit stop", async ({
    page,
  }) => {
    await setupRacedayWithTeam(page, {
      requirePitStop: true,
      raceState: RaceState.RACING,
      currentLocation: 0,
      canRefuel: false,
    });

    const columnCard = page.locator("app-raceday-lane-column").nth(0);
    await columnCard.waitFor({ state: "visible" });
    await columnCard
      .locator(".team-name .team-name-text")
      .waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-team-pulldown-hidden-on-track.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should display team pulldown indicator when car is pitting and able to refuel during race requiring pit stop", async ({
    page,
  }) => {
    await setupRacedayWithTeam(page, {
      requirePitStop: true,
      raceState: RaceState.RACING,
      currentLocation: 1,
      canRefuel: true,
    });

    const columnCard = page.locator("app-raceday-lane-column").nth(0);
    await columnCard.waitFor({ state: "visible" });
    await columnCard
      .locator(".team-name .team-pulldown-indicator")
      .waitFor({ state: "visible" });

    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-team-pulldown-visible-in-pit.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });
});

test.describe("Raceday Lane Column Inset Image Scaling Visuals", () => {
  const star640Svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">',
    '<rect x="16" y="16" width="608" height="608" rx="64" fill="#1e293b" stroke="#38bdf8" stroke-width="24"/>',
    '<polygon points="320,64 388,236 576,248 430,368 478,552 320,450 162,552 210,368 64,248 252,236" fill="#facc15" stroke="#ffffff" stroke-width="16"/>',
    "</svg>",
  ].join("");

  const star640DataUrl =
    "data:image/svg+xml;utf8," + encodeURIComponent(star640Svg);

  const allInsetAnchors = [
    "top-left",
    "top-center",
    "top-right",
    "center-left",
    "center-right",
    "bottom-left",
    "bottom-center",
    "bottom-right",
  ] as const;

  async function setupInsetColumnPage(
    page: any,
    insets: Record<string, string>,
    insetsConfig: Record<string, any> = {},
  ): Promise<void> {
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.setupRaceWebSocketMocks(page);
    await TestSetupHelper.setupAssetMocks(page);
    await TestSetupHelper.disableAnimations(page);
    await page.setViewportSize({ width: 1600, height: 900 });

    await page.route("**/api/assets/download*img1.png*", async (route: any) => {
      await route.fulfill({
        status: 200,
        contentType: "image/svg+xml",
        body: star640Svg,
      });
    });

    await TestSetupHelper.setupSettings(page, {
      racedayLayout: {
        baseWidth: 1600,
        baseHeight: 900,
        widgets: [
          {
            id: "w-col-inset-images",
            widgetType: "lane-column",
            x: 80,
            y: 100,
            width: 304,
            height: 197,
            zIndex: 1,
            customSettings: {
              columnKey: "lastLapTime",
              laneIndex: 0,
              showHeader: true,
              showBorder: true,
              borderWidth: 2,
              borderRadius: 8,
              backgroundColor: "#1e293b",
              headerBackgroundColor: "#0f172a",
              headerTextColor: "#94a3b8",
              valueTextColor: "#38bdf8",
              valueFontSize: 42,
              insets,
              insetsConfig,
            },
          },
        ],
      },
    });

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/default-raceday"),
    );

    const raceData = {
      race: {
        race: {
          model: { entityId: "r_inset_images" },
          name: "Inset Scaling Test",
          fuelOptions: { enabled: true, capacity: 100 },
          track: {
            lanes: [
              {
                objectId: "l1",
                backgroundColor: "#0f172a",
                foregroundColor: "#ffffff",
                length: 10,
              },
            ],
          },
        },
        drivers: [
          {
            objectId: "rp1",
            fuelLevel: 30,
            driver: {
              name: "Alice",
              nickname: "Rocket",
              avatarUrl: star640DataUrl,
            },
          },
        ],
        currentHeat: {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            {
              objectId: "hd1",
              laneIndex: 0,
              lapCount: 14,
              lastLapTime: 5.421,
              bestLapTime: 5.123,
              laps: [
                {
                  lapTime: 5.421,
                  lap_time: 5.421,
                  isDrift: true,
                  is_drift: true,
                },
              ],
              driver: {
                objectId: "rp1",
                fuelLevel: 30,
                driver: {
                  name: "Alice",
                  nickname: "Rocket",
                  avatarUrl: star640DataUrl,
                },
              },
            },
          ],
        },
      },
    };

    await TestSetupHelper.mockRaceData(page, raceData);
    await page.locator(".dashboard-wrapper").waitFor();

    const columnCard = page.locator("app-raceday-lane-column").first();
    await columnCard.waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const imgs = Array.from(
        document.querySelectorAll(
          "app-raceday-lane-column .inset-cell img.lane-col-inset-image",
        ),
      ) as HTMLImageElement[];
      return (
        imgs.length === 8 &&
        imgs.every((img) => img.complete && img.naturalWidth > 0)
      );
    });
    await page.mouse.move(0, 0);
  }

  test("should scale drift indicator images uniformly across all 8 inset cells", async ({
    page,
  }) => {
    const insets: Record<string, string> = {};
    const insetsConfig: Record<string, any> = {};
    for (const anchor of allInsetAnchors) {
      insets[anchor] = "driftIndicator";
      insetsConfig[anchor] = {
        displayMode: "image",
        imageUrl: star640DataUrl,
      };
    }

    await setupInsetColumnPage(page, insets, insetsConfig);

    const columnCard = page.locator("app-raceday-lane-column").first();
    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-drift-insets-all-8.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should scale image widgets uniformly across all 8 inset cells", async ({
    page,
  }) => {
    const insets: Record<string, string> = {
      "top-left": "imageset_set123",
      "top-center": "flag",
      "top-right": "qrCode",
      "center-left": "imageset_set123",
      "center-right": "driverViewQrCode",
      "bottom-left": "driver.avatarUrl",
      "bottom-center": "imageset_fuel-gauge-builtin",
      "bottom-right": "imageset_set123",
    };

    await setupInsetColumnPage(page, insets);

    const columnCard = page.locator("app-raceday-lane-column").first();
    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-image-insets-all-8.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });

  test("should scale static image widget across all 8 inset cells", async ({
    page,
  }) => {
    const insets: Record<string, string> = {};
    const insetsConfig: Record<string, any> = {};
    for (const anchor of allInsetAnchors) {
      insets[anchor] = "image";
      insetsConfig[anchor] = {
        imageUrl: star640DataUrl,
      };
    }

    await setupInsetColumnPage(page, insets, insetsConfig);

    const columnCard = page.locator("app-raceday-lane-column").first();
    await expect(columnCard).toHaveScreenshot(
      "raceday-lane-column-static-image-insets-all-8.png",
      {
        maxDiffPixelRatio: 0.05,
        maxDiffPixels: 5000,
        animations: "disabled",
      },
    );
  });
});
