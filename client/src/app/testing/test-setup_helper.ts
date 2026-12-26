import { Locator, Page } from "@playwright/test";
import { Settings } from "@app/models/settings";
import {
  GetPhidgetDevicesResponse,
  IInterfaceAlertEvent,
  InitializeInterfaceResponse,
  InterfaceEvent,
  IRaceTime,
  ListAssetsResponse,
  RaceData,
  RaceFlag,
  RaceState,
  SaveCustomRotationResponse,
  UpdateInterfaceConfigResponse,
} from "@app/proto/antigravity";

import {} from "./data/assets_data";
import { MOCK_CAR_FIELDS, MOCK_CARS } from "./data/cars_data";
import { MOCK_DRIVER_LABELS, MOCK_DRIVERS } from "./data/drivers_data";
import { MOCK_RACES } from "./data/races_data";
import { MOCK_TEAMS } from "./data/teams_data";
import { MOCK_FACTORY_SETTINGS, MOCK_TRACKS } from "./data/tracks_data";

export interface SetupOptions {
  /** Serve the mock Slotcar database (#1210); without it /api/cars is empty. */
  cars?: boolean;
  skipIntro?: boolean;
  walkthroughSeen?: boolean;
  trackManagerHelpShown?: boolean;
  trackEditorHelpShown?: boolean;
  driverManagerHelpShown?: boolean;
  driverEditorHelpShown?: boolean;
  teamManagerHelpShown?: boolean;
  teamEditorHelpShown?: boolean;
  carEditorHelpShown?: boolean;
  assetManagerHelpShown?: boolean;
  raceManagerHelpShown?: boolean;
  raceEditorHelpShown?: boolean;
  uiEditorHelpShown?: boolean;
  layoutEditorHelpShown?: boolean;
  themeEditorHelpShown?: boolean;
  recentRaceIds?: string[];
  selectedDriverIds?: string[];
  driverLabels?: any[];
}

export class TestSetupHelper {
  static async setupStandardMocks(page: Page, options: SetupOptions = {}) {
    // Listen for console logs from the browser and prefix them for visibility
    const isVerbose = !!process.env["PW_VERBOSE"];
    page.on("console", (msg) => {
      const type = msg.type();
      const text = msg.text();

      if (isVerbose) {
        if (
          type === "error" ||
          type === "warning" ||
          text.includes("MockWebSocket") ||
          text.includes("RACE_FLAG_DEBUG")
        ) {
          console.log(`BROWSER [${type.toUpperCase()}]: ${text}`);
        }
        return;
      }

      // Default: Only log genuine errors, filtering out known benign browser/engine warnings
      if (type === "error") {
        if (
          text.includes("interactive-widget") ||
          text.includes("Failed to get server directories") ||
          text.includes("FileSystemService")
        ) {
          return;
        }
        console.log(`BROWSER [ERROR]: ${text}`);
      }
    });

    page.on("pageerror", (err) =>
      console.error(`BROWSER ERROR: ${err.message}`),
    );

    if (isVerbose) {
      page.on("requestfailed", (request) => {
        console.log(
          `BROWSER [REQUEST_FAILED]: ${request.url()} failed with: ${request.failure()?.errorText}`,
        );
      });
    }

    // Mock WebSockets by default to avoid connection refused/watchdog issues
    await this.setupWebSocketMock(page);

    // Mock Localization
    await this.setupLocalizationMocks(page);

    // Mock specialized APIs
    await this.setupDriverMocks(page, options);
    await this.setupRaceRestMocks(page);
    await this.setupTrackMocks(page);
    await this.setupTeamMocks(page);
    // Cars only where a test asks for them: with cars, Race Day Setup, Modify
    // Heats and the race day menu show their slotcar parts (#1210).
    await this.setupCarMocks(page, options.cars ? undefined : []);
    await this.setupCarFieldMocks(page);
    await this.setupEventMocks(page);
    await this.setupSeasonMocks(page);
    await this.setupAssetMocks(page);
    await this.setupThemeMocks(page);
    await page.route("**/api/custom-ui", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    });
    await page.route("**/api/custom-ui/*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
    });

    // Mock Server Version API
    await page.route("**/api/version", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "TEST-SERVER-VERSION",
      });
    });

    // Mock Auth Role API to ensure UI tests run as DIRECTOR
    await page.route("**/api/auth/role", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ role: "DIRECTOR" }),
      });
    });

    // Mock Client Version Override
    await page.addInitScript(() => {
      (window as any).CLIENT_VERSION_OVERRIDE = "TEST-CLIENT-VERSION";
      (window as any).isPlaywright = true;
    });

    // Mock Server IP API
    await page.route("**/api/server-ip", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "192.168.1.100",
      });
    });

    // Mock Database Stats API
    await page.route("**/api/databases/current*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          name: "Mock_Database.db",
          totalSize: "450 KB",
          imageCount: 5,
          soundCount: 3,
        }),
      });
    });

    // Mock Settings using localStorage (since no component actually calls /api/settings)
    await this.setupSettings(page, {
      racedaySetupWalkthroughSeen: options.walkthroughSeen ?? true,
      trackManagerHelpShown: options.trackManagerHelpShown ?? true,
      trackEditorHelpShown: options.trackEditorHelpShown ?? true,
      driverManagerHelpShown: options.driverManagerHelpShown ?? true,
      driverEditorHelpShown: options.driverEditorHelpShown ?? true,
      teamManagerHelpShown: options.teamManagerHelpShown ?? true,
      teamEditorHelpShown: options.teamEditorHelpShown ?? true,
      carEditorHelpShown: options.carEditorHelpShown ?? true,
      assetManagerHelpShown: options.assetManagerHelpShown ?? true,
      raceManagerHelpShown: options.raceManagerHelpShown ?? true,
      raceEditorHelpShown: options.raceEditorHelpShown ?? true,
      uiEditorHelpShown: options.uiEditorHelpShown ?? true,
      layoutEditorHelpShown: options.layoutEditorHelpShown ?? true,
      themeEditorHelpShown: options.themeEditorHelpShown ?? true,
      recentRaceIds: options.recentRaceIds ?? ["r1", "r2"],
      selectedDriverIds: options.selectedDriverIds ?? ["d1", "d2"],

      racedayColumns: ["driver.name", "lapCount"],

      columnLayouts: {
        "driver.name": { CenterCenter: "driver.name" },
        lapCount: { CenterCenter: "lapCount" },
      },
      columnAnchors: {
        "driver.name": "Center",
        lapCount: "Center",
      },
      columnWidths: {},
      columnVisibility: {},
    });

    // Mock Google Analytics to prevent external network requests that cause layout shifts
    await page.route("**/gtag/js*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} window.gtag = gtag;",
      });
    });

    // Mock Analytics Config API
    await page.route("**/api/analytics/config", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          clientId: "mock-client-id",
          measurementId: "G-MOCK-ID",
        }),
      });
    });

    // Mock Log Level API
    await page.route("**/api/settings/log-level*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "OK",
      });
    });

    // Handle skip intro
    if (options.skipIntro) {
      await page.addInitScript(() => {
        window.sessionStorage.setItem("skipIntro", "true");
      });
    }
  }

  static async setupDriverMocks(page: Page, options: SetupOptions = {}) {
    let currentDrivers = [...MOCK_DRIVERS];
    let currentLabels =
      options.driverLabels !== undefined
        ? [...options.driverLabels]
        : [...MOCK_DRIVER_LABELS];

    await page.route("**/api/driver-labels", async (route) => {
      const method = route.request().method();
      if (method === "POST") {
        const postData = route.request().postDataJSON();
        const newLabel = {
          ...postData,
          entity_id: postData.entity_id || `lbl-${Date.now()}`,
        };
        currentLabels.push(newLabel);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(newLabel),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentLabels),
        });
      }
    });

    await page.route("**/api/driver-labels/*", async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      const id = url.split("/").pop();

      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentLabels.findIndex((l) => l.entity_id === id);
        if (index !== -1) {
          currentLabels[index] = { ...currentLabels[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentLabels[index] || postData),
        });
      } else if (method === "DELETE") {
        currentLabels = currentLabels.filter((l) => l.entity_id !== id);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      } else {
        await route.continue();
      }
    });

    await page.route("**/api/drivers", async (route) => {
      const method = route.request().method();
      if (method === "POST") {
        const postData = route.request().postDataJSON();
        const newDriver = { ...postData, entity_id: `d-${Date.now()}` };
        currentDrivers.push(newDriver);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(newDriver),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentDrivers),
        });
      }
    });

    await page.route("**/api/drivers/*", async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      const id = url.split("/").pop();

      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentDrivers.findIndex((d) => d.entity_id === id);
        if (index !== -1) {
          currentDrivers[index] = { ...currentDrivers[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(postData),
        });
      } else if (method === "DELETE") {
        currentDrivers = currentDrivers.filter((d) => d.entity_id !== id);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      } else {
        await route.continue();
      }
    });

    await page.route("**/api/history/drivers/*/stats", async (route) => {
      const url = route.request().url();
      const matches = url.match(/\/api\/history\/drivers\/([^\/]+)\/stats/);
      const driverId = matches ? matches[1] : "d1";
      const isTeam = driverId.includes("team") || driverId.startsWith("t_");

      const mockStats = {
        driver_id: driverId,
        race_id: "race123",
        best_lap_time: isTeam ? 9.8 : 9.8,
        best_lap_count: isTeam ? 4.0 : 3.0,
        lane_best_lap_times: isTeam ? [9.8, 10.2] : [9.8, 10.5],
        lane_best_lap_counts: isTeam ? [4.0, 3.0] : [3.0, 2.0],
      };

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockStats),
      });
    });
  }

  /**
   * The real-race ELO ranking (#1252) for Race Day Setup's card: the first
   * drivers, with fixed ratings so the screenshots don't change.
   */
  static async setupEloRankingMocks(page: Page, drivers: any[] = MOCK_DRIVERS) {
    await page.route("**/api/history/drivers/ratings/live*", async (route) => {
      // Not in list order, so "Sort by ranking" visibly reorders the racers.
      const ratings = [1538.2, 1612.4, 1471.1, 1574.8, 1503.6, 1442.9];
      const position = (i: number) =>
        ratings.filter((r) => r > ratings[i]).length + 1;
      const rankings = drivers
        .slice(0, ratings.length)
        .map((d: any, i: number) => ({
          kind: "driver",
          id: d.entity_id,
          name: d.nickname || d.name,
          pre_race_position: position(i),
          live_position: position(i),
          pre_race_rating: ratings[i],
          live_rating: ratings[i],
          live_delta: 0,
          races: 12 - position(i),
          wins: Math.max(0, 6 - position(i)),
          last_change: 0,
          last_raced: 0,
          provisional: position(i) === ratings.length,
          in_current_race: false,
          group: 0,
          race_rank: 0,
          race_status: "NOT_IN_RACE",
          heats_raced: 0,
          total_heats: 0,
          max_gain: 0,
          max_loss: 0,
          expected_rank: 0,
          matchups: [],
        }));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          active_race: false,
          is_demo: false,
          counts_for_rankings: true,
          has_started: false,
          rankings,
        }),
      });
    });
  }

  static async setupTeamMocks(page: Page) {
    let currentTeams = [...MOCK_TEAMS];

    await page.route("**/api/teams", async (route) => {
      const method = route.request().method();
      if (method === "POST") {
        const postData = route.request().postDataJSON();
        const newTeam = { ...postData, entity_id: `team-${Date.now()}` };
        currentTeams.push(newTeam);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(newTeam),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentTeams),
        });
      }
    });

    await page.route("**/api/teams/*", async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      const id = url.split("/").pop();

      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentTeams.findIndex((t) => t.entity_id === id);
        if (index !== -1) {
          currentTeams[index] = { ...currentTeams[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(postData),
        });
      } else if (method === "DELETE") {
        currentTeams = currentTeams.filter((t) => t.entity_id !== id);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      } else {
        await route.continue();
      }
    });
  }

  static async setupCarMocks(page: Page, cars: any[] = MOCK_CARS) {
    let currentCars: any[] = cars.map((c) => ({ ...c }));
    let nextId = currentCars.length + 1;

    await page.route("**/api/cars", async (route) => {
      if (route.request().method() === "POST") {
        const newCar = {
          ...route.request().postDataJSON(),
          entity_id: `c${nextId++}`,
        };
        currentCars.push(newCar);
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(newCar),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentCars),
        });
      }
    });

    await page.route("**/api/cars/*", async (route) => {
      const method = route.request().method();
      const id = route.request().url().split("/").pop();
      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentCars.findIndex((c) => c.entity_id === id);
        if (index !== -1) {
          currentCars[index] = { ...currentCars[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(postData),
        });
      } else if (method === "DELETE") {
        currentCars = currentCars.filter((c) => c.entity_id !== id);
        await route.fulfill({ status: 204, body: "" });
      } else {
        await route.continue();
      }
    });
  }

  static async setupCarFieldMocks(page: Page) {
    let fields: any[] = MOCK_CAR_FIELDS.map((f) => ({ ...f }));
    let nextId = 1;

    await page.route("**/api/car-fields", async (route) => {
      if (route.request().method() === "POST") {
        const field = {
          ...route.request().postDataJSON(),
          entity_id: `f-new-${nextId++}`,
          position: fields.length,
        };
        fields.push(field);
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify(field),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(fields),
        });
      }
    });

    await page.route("**/api/car-fields/*", async (route) => {
      const method = route.request().method();
      const id = route.request().url().split("/").pop();
      if (method === "PUT") {
        const data = route.request().postDataJSON();
        fields = fields.map((f) =>
          f.entity_id === id ? { ...f, ...data } : f,
        );
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(fields.find((f) => f.entity_id === id)),
        });
      } else if (method === "DELETE") {
        fields = fields.filter((f) => f.entity_id !== id);
        await route.fulfill({ status: 204, body: "" });
      } else {
        await route.continue();
      }
    });
  }

  static async setupEventMocks(page: Page) {
    let currentEvents: any[] = [
      {
        entity_id: "evt_1",
        name: "Grand Prix Event",
        description: "Standard grand prix event",
        auto_advance_time: 5,
        races: [{ raceId: "r1", maxDrivers: 0 }],
      },
    ];

    await page.route("**/api/events", async (route) => {
      const method = route.request().method();
      if (method === "POST") {
        const postData = route.request().postDataJSON();
        const newEvent = { ...postData, entity_id: `evt-${Date.now()}` };
        currentEvents.push(newEvent);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(newEvent),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentEvents),
        });
      }
    });

    await page.route("**/api/events/*", async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      const id = url.split("/").pop();

      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentEvents.findIndex((e) => e.entity_id === id);
        if (index !== -1) {
          currentEvents[index] = { ...currentEvents[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(postData),
        });
      } else if (method === "DELETE") {
        currentEvents = currentEvents.filter((e) => e.entity_id !== id);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      } else if (method === "GET") {
        const found = currentEvents.find((e) => e.entity_id === id);
        if (found) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(found),
          });
        } else {
          await route.fulfill({ status: 404 });
        }
      } else {
        await route.continue();
      }
    });
  }

  static async setupSeasonMocks(page: Page) {
    const mockSeasons = [
      {
        entity_id: "s_empty",
        name: "2026 Empty Championship",
        drops: 0,
        races: [],
      },
      {
        entity_id: "s_active",
        name: "2026 Pro GT Championship",
        drops: 1,
        races: [
          {
            race_id: "r_demo1",
            race_name: "Grand Prix Practice (Demo)",
            timestamp: 1700000000000,
            is_demo: true,
            driver_results: [
              {
                driver_id: "d1",
                driver_name: "Alice",
                overall_rank: 1,
                overall_points: 25,
                heat_points: 10,
                total_points: 35,
              },
              {
                driver_id: "d2",
                driver_name: "Bob",
                overall_rank: 2,
                overall_points: 18,
                heat_points: 8,
                total_points: 26,
              },
              {
                driver_id: "d3",
                driver_name: "Charlie",
                overall_rank: 3,
                overall_points: 15,
                heat_points: 6,
                total_points: 21,
              },
            ],
          },
          {
            race_id: "r_official1",
            race_name: "Daytona 500 Championship",
            timestamp: 1700003600000,
            is_demo: false,
            driver_results: [
              {
                driver_id: "d2",
                driver_name: "Bob",
                overall_rank: 1,
                overall_points: 25,
                heat_points: 12,
                total_points: 37,
              },
              {
                driver_id: "d1",
                driver_name: "Alice",
                overall_rank: 2,
                overall_points: 18,
                heat_points: 9,
                total_points: 27,
              },
              {
                driver_id: "d3",
                driver_name: "Charlie",
                overall_rank: 3,
                overall_points: 15,
                heat_points: 7,
                total_points: 22,
              },
            ],
          },
        ],
      },
    ];

    const mockFinishedRaceHistory = [
      {
        _id: "hist_demo1",
        original_entity_id: "r_demo1",
        timestamp: 1700000000000,
        is_demo: true,
        isDemo: true,
        model: { entity_id: "r_demo1", name: "Grand Prix Practice (Demo)" },
        track: { name: "Demo Circuit" },
        ineligible_lap_count: 1,
        drivers: [{ driver: { name: "Demo Driver", entity_id: "dd1" } }],
        heats: [
          {
            heatNumber: 1,
            drivers: [
              {
                lane: 0,
                driver: { name: "Demo Driver", entity_id: "dd1" },
                laps: [
                  { lapTime: 2.89, countTowardsRecords: false },
                  { lapTime: 3.11, countTowardsRecords: true },
                ],
              },
            ],
          },
        ],
      },
      {
        _id: "hist_off1",
        original_entity_id: "r_official1",
        timestamp: 1700003600000,
        is_demo: false,
        isDemo: false,
        model: { entity_id: "r_official1", name: "Daytona 500 Championship" },
        track: { name: "Daytona International Speedway" },
        ineligible_lap_count: 2,
        drivers: [
          { driver: { name: "Alice", entity_id: "d1" } },
          { driver: { name: "Bob", entity_id: "d2" } },
          { driver: { name: "Charlie", entity_id: "d3" } },
        ],
        heats: [
          {
            heatNumber: 1,
            drivers: [
              {
                lane: 0,
                driver: { name: "Alice", entity_id: "d1" },
                laps: [
                  { lapTime: 3.456, countTowardsRecords: true },
                  { lapTime: 3.123, countTowardsRecords: false },
                  { lapTime: 3.512, countTowardsRecords: true },
                ],
              },
              {
                lane: 1,
                driver: { name: "Bob", entity_id: "d2" },
                laps: [
                  { lapTime: 3.789, countTowardsRecords: true },
                  { lapTime: 3.245, countTowardsRecords: false },
                  { lapTime: 3.654, countTowardsRecords: true },
                ],
              },
            ],
          },
          {
            heatNumber: 2,
            drivers: [
              {
                lane: 0,
                driver: { name: "Charlie", entity_id: "d3" },
                laps: [{ lapTime: 3.5, countTowardsRecords: true }],
              },
            ],
          },
        ],
      },
      {
        _id: "hist_demo2",
        original_entity_id: "r_demo2",
        timestamp: 1700007200000,
        is_demo: true,
        isDemo: true,
        model: {
          entity_id: "r_demo2",
          name: "Monaco Simulation Sprint (Demo)",
        },
        track: { name: "Monaco Grand Prix Circuit" },
        ineligible_lap_count: 0,
        drivers: [{ driver: { name: "Demo Driver", entity_id: "dd1" } }],
        heats: [
          {
            heatNumber: 1,
            drivers: [
              {
                lane: 0,
                driver: { name: "Demo Driver", entity_id: "dd1" },
                laps: [
                  { lapTime: 3.89, countTowardsRecords: true },
                  { lapTime: 3.95, countTowardsRecords: true },
                ],
              },
            ],
          },
        ],
      },
      {
        _id: "hist_off2",
        original_entity_id: "r_official2",
        timestamp: 1700010800000,
        is_demo: false,
        isDemo: false,
        model: {
          entity_id: "r_official2",
          name: "Le Mans 24h Endurance Qualifier",
        },
        track: { name: "Circuit de la Sarthe" },
        ineligible_lap_count: 0,
        drivers: [
          { driver: { name: "Charlie", entity_id: "d3" } },
          { driver: { name: "Dave", entity_id: "d4" } },
        ],
        heats: [
          {
            heatNumber: 1,
            drivers: [
              {
                lane: 0,
                driver: { name: "Charlie", entity_id: "d3" },
                laps: [
                  { lapTime: 4.102, countTowardsRecords: true },
                  { lapTime: 4.055, countTowardsRecords: true },
                ],
              },
            ],
          },
        ],
      },
      {
        _id: "hist_demo3",
        original_entity_id: "r_demo3",
        timestamp: 1700014400000,
        is_demo: true,
        isDemo: true,
        model: {
          entity_id: "r_demo3",
          name: "Silverstone Test Session (Demo)",
        },
        track: { name: "Silverstone Arena" },
        ineligible_lap_count: 0,
      },
      {
        _id: "hist_off3",
        original_entity_id: "r_official3",
        timestamp: 1700018000000,
        is_demo: false,
        isDemo: false,
        model: {
          entity_id: "r_official3",
          name: "Spa-Francorchamps Grand Prix",
        },
        track: { name: "Circuit de Spa-Francorchamps" },
        ineligible_lap_count: 0,
      },
      {
        _id: "hist_demo4",
        original_entity_id: "r_demo4",
        timestamp: 1700021600000,
        is_demo: true,
        isDemo: true,
        model: { entity_id: "r_demo4", name: "Nürburgring Time Trial (Demo)" },
        track: { name: "Nürburgring Nordschleife" },
        ineligible_lap_count: 0,
      },
      {
        _id: "hist_off4",
        original_entity_id: "r_official4",
        timestamp: 1700025200000,
        is_demo: false,
        isDemo: false,
        model: {
          entity_id: "r_official4",
          name: "Indy 500 Championship Final",
        },
        track: { name: "Indianapolis Motor Speedway" },
        ineligible_lap_count: 0,
      },
      {
        _id: "hist_demo5",
        original_entity_id: "r_demo5",
        timestamp: 1700028800000,
        is_demo: true,
        isDemo: true,
        model: { entity_id: "r_demo5", name: "Suzuka Warmup Session (Demo)" },
        track: { name: "Suzuka International Racing Course" },
        ineligible_lap_count: 0,
      },
      {
        _id: "hist_off5",
        original_entity_id: "r_official5",
        timestamp: 1700032400000,
        is_demo: false,
        isDemo: false,
        model: { entity_id: "r_official5", name: "Interlagos Season Finale" },
        track: { name: "Autódromo José Carlos Pace" },
        ineligible_lap_count: 0,
      },
    ];

    await page.route("**/api/seasons", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(mockSeasons),
        });
      } else {
        await route.continue();
      }
    });

    await page.route("**/api/seasons/*", async (route) => {
      const url = route.request().url();
      const seasonId = url.split("/").pop()?.split("?")[0];
      const match =
        mockSeasons.find((s) => s.entity_id === seasonId) || mockSeasons[0];
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(match),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(match),
        });
      }
    });

    await page.route("**/api/history/drivers/ratings/season", async (route) => {
      let body: any = null;
      try {
        body = route.request().postDataJSON();
      } catch {
        body = null;
      }
      const races = Array.isArray(body?.races) ? [...body.races] : [];
      races.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
      const ratings = new Map<
        string,
        {
          id: string;
          name: string;
          rating: number;
          races: number;
          wins: number;
        }
      >();
      for (const r of races) {
        const results = (r?.driver_results || []).filter(
          (res: any) => res?.driver_id && (res.overall_rank || 0) > 0,
        );
        if (results.length < 2) continue;
        const before = results.map((res: any) => {
          const id = res.driver_id;
          if (!ratings.has(id)) {
            ratings.set(id, {
              id,
              name: res.driver_name || id,
              rating: 1500,
              races: 0,
              wins: 0,
            });
          }
          return ratings.get(id)!.rating;
        });
        const k = 32 / (results.length - 1);
        results.forEach((res: any, i: number) => {
          let change = 0;
          for (let j = 0; j < results.length; j++) {
            if (i === j) continue;
            const score =
              res.overall_rank === results[j].overall_rank
                ? 0.5
                : res.overall_rank < results[j].overall_rank
                  ? 1
                  : 0;
            const expected =
              1 / (1 + Math.pow(10, (before[j] - before[i]) / 400));
            change += k * (score - expected);
          }
          const entry = ratings.get(res.driver_id)!;
          const mult = entry.races < 5 ? 2 : 1;
          entry.rating += change * mult;
          entry.races += 1;
          if (res.overall_rank === 1) entry.wins += 1;
        });
      }
      const sorted = Array.from(ratings.values())
        .map((e) => ({
          ...e,
          kind: e.id.startsWith("t_") ? "team" : "driver",
          id: e.id.startsWith("t_") ? e.id.substring(2) : e.id,
          rating: Math.round(e.rating * 10) / 10,
          last_change: 0,
          last_raced: 0,
        }))
        .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
      const out = sorted.map((e, idx) => ({
        position: idx + 1,
        ...e,
      }));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(out),
      });
    });

    await page.route(
      "**/api/history/races/*/heats/*/drivers/*/laps/*/record-status",
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, bestLapTime: 3.123 }),
        });
      },
    );

    await page.route("**/api/history/races*", async (route) => {
      const url = route.request().url();
      const idMatch = url.match(/\/api\/history\/races\/([^\/?]+)/);
      if (idMatch && idMatch[1] && idMatch[1] !== "stats") {
        const item =
          mockFinishedRaceHistory.find((r) => r._id === idMatch[1]) ||
          mockFinishedRaceHistory[0];
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(item),
        });
        return;
      }
      const isDemo = url.includes("demo=true");
      const filtered = mockFinishedRaceHistory.filter((r) =>
        isDemo ? r.is_demo : !r.is_demo,
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          filtered.length > 0 ? filtered : mockFinishedRaceHistory,
        ),
      });
    });

    await page.route("**/api/race-history/finished", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockFinishedRaceHistory),
      });
    });

    await page.route("**/api/race-history", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockFinishedRaceHistory),
      });
    });
  }

  static async setupLocalizationMocks(page: Page) {
    // Read en.json from disk to serve as mock
    const fs = require("fs");
    const path = require("path");

    // Try to locate the assets folder relative to CWD
    const i18nPath = path.resolve(process.cwd(), "client/src/assets/i18n");
    const altPath = path.resolve(process.cwd(), "src/assets/i18n");
    const rootPath = path.resolve(process.cwd(), "assets/i18n");
    const relativePath = path.resolve(__dirname, "../../assets/i18n");

    let finalPath = i18nPath;
    if (!fs.existsSync(finalPath)) {
      if (fs.existsSync(altPath)) {
        finalPath = altPath;
      } else if (fs.existsSync(rootPath)) {
        finalPath = rootPath;
      } else if (fs.existsSync(relativePath)) {
        finalPath = relativePath;
      }
    }

    // Use Regex to match the path regardless of query params (e.g. ?t=...)
    await page.route(/\/assets\/i18n\/.*\.json/, async (route) => {
      const url = route.request().url();
      const match = url.match(/\/assets\/i18n\/([a-z]{2,3})\.json/);
      const lang = match ? match[1] : "en";
      try {
        const filePath = path.join(finalPath, `${lang}.json`);
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, "utf8");
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: content,
          });
          return;
        }
      } catch (e) {
        // Silent fail
      }

      await route.continue();
    });

    // Mock background images to avoid dev-server flakiness
    await page.route("**/*.png", async (route) => {
      const url = route.request().url();
      if (process.env["PW_VERBOSE"]) {
        console.log(`DEBUG: Asset request hit: ${url}`);
      }

      // Extract filename
      const match = url.match(/\/([^\/]+\.png)(\?.*)?$/);
      if (!match) {
        if (process.env["PW_VERBOSE"]) {
          console.warn(`DEBUG: Asset URL did not match regex: ${url}`);
        }
        return route.continue();
      }

      let filename = match[1];

      // Strip Vite asset hash if present (e.g., splash_screen.a2761eff2852baea.png -> splash_screen.png)
      const hashMatch = filename.match(/^(.*?)\.[0-9a-f]{8,20}\.png$/i);
      if (hashMatch) {
        filename = hashMatch[1] + ".png";
      }

      if (filename === "driver_helmet.png") {
        filename = "red-yellow.png";
      }

      // Try multiple potential base paths
      const potentialPaths = [
        path.resolve(process.cwd(), "client/src/assets/images/defaults"),
        path.resolve(process.cwd(), "src/assets/images/defaults"),
        path.resolve(process.cwd(), "assets/images/defaults"),
        path.resolve(process.cwd(), "client/src/assets/images"),
        path.resolve(process.cwd(), "src/assets/images"),
        path.resolve(process.cwd(), "assets/images"),
        path.resolve(process.cwd(), "client/src/assets"),
        path.resolve(process.cwd(), "src/assets"),
        path.resolve(process.cwd(), "assets"),
        path.resolve(process.cwd(), "server/src/main/resources/defaults"),
        path.resolve(process.cwd(), "../server/src/main/resources/defaults"),
        path.resolve(process.cwd(), "src/main/resources/defaults"),
      ];

      let filePath = "";
      for (const basePath of potentialPaths) {
        const testPath = path.join(basePath, filename);
        if (fs.existsSync(testPath)) {
          filePath = testPath;
          break;
        }
      }

      if (filePath) {
        const content = fs.readFileSync(filePath);
        await route.fulfill({
          status: 200,
          contentType: "image/png",
          body: content,
        });
        return;
      }

      // FALLBACK: If physical file is missing, return a 1x1 transparent PNG to keep tests stable
      const transparentPng = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
        "base64",
      );
      await route.fulfill({
        status: 200,
        contentType: "image/png",
        body: transparentPng,
      });
    });
  }

  static async waitForLocalization(
    page: Page,
    _lang: string = "en",
    action?: Promise<any>,
  ) {
    // 1. Perform the action (e.g. goto)
    if (action) await action;

    // 2. Wait for the Service level readiness flag
    // This is set to true in TranslationService.ts when the JSON is loaded and applied
    // We wait for it to be exactly true (it starts as undefined/false)
    await page.waitForFunction(
      () => (window as any).isTranslationsLoaded === true,
      { timeout: 15000 },
    );

    // 3. Wait for any visible keys to be replaced by text (e.g. RD_TITLE -> "Modify Heats")
    // This is more robust than just waiting for the flag, as Angular's change detection
    // might still be catching up.
    await page
      .waitForFunction(
        () => {
          const walk = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
          );
          let node;
          while ((node = walk.nextNode())) {
            const text = node.textContent?.trim() || "";
            // If the text looks like one of our common localization keys, it hasn't been replaced yet.
            const prefixes =
              /^(RD|DE|RE|RDS|AM|DBM|DM|AE|TEM|TE|TMM|TM|RM|UE|UI|ASSET|AS|GEN|HELP|HR|OR|IS|LOG|ACK|APP|CD|DR|RGB|TOOLBAR)_/;
            if (/^[A-Z][A-Z0-9_]+$/.test(text) && prefixes.test(text)) {
              return false;
            }
          }
          return true;
        },
        { timeout: 5000 },
      )
      .catch(() => {
        // Log a warning but don't fail, as some text might legitimately look like a key
        console.warn(
          "TestSetupHelper: Some potential localization keys (RD_/DE_/RE_/RDS_) might still be visible in the DOM after timeout.",
        );
      });

    // 4. Ensure fonts and layout have settled after text swap
    // We execute the font loading in the browser, but race it at the Node level with a 5-second timeout
    // to prevent any event loop stalls or fake timer issues from hanging the test suite.
    const fontsEvaluatePromise = page
      .evaluate(async () => {
        try {
          await document.fonts.load("24px 'Material Icons'", "delete");
          await document.fonts.ready;
        } catch (e) {
          // Ignore font loading errors/stalls
        }
      })
      .catch((err) => {
        console.warn(
          "TestSetupHelper: font settling evaluate failed/timed out:",
          err,
        );
      });

    const fontsTimeoutPromise = new Promise<void>((resolve) => {
      setTimeout(resolve, 5000);
    });

    await Promise.race([fontsEvaluatePromise, fontsTimeoutPromise]);

    // Wait a brief moment to ensure all synchronous image mocks and CSS have painted
    await page.waitForTimeout(500);

    // 5. Wait for a paint cycle to ensure DOM updates are flushed
    // Race with a setTimeout fallback in case the tab is throttled in the background
    await page.evaluate(
      () =>
        new Promise<void>((res) => {
          let done = false;
          const resolve = () => {
            if (done) return;
            done = true;
            res();
          };
          setTimeout(resolve, 500);
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );

    // 6. Final safety wait for complex components (like SVGs) to stabilize
    // Increased to 500ms to ensure stability with 18 workers and production rendering
    await page.waitForTimeout(500);
  }

  static async waitForImagesLoaded(target: Locator | Page) {
    await (target as any).evaluate((node: HTMLElement | Document) => {
      const root = node instanceof Document ? node.body : (node as HTMLElement);
      const images = Array.from(root.querySelectorAll("img"));
      return Promise.all(
        images.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
            setTimeout(resolve, 1000);
          });
        }),
      );
    });
  }

  static async setupTrackMocks(page: Page) {
    let currentTracks = [...MOCK_TRACKS];

    await page.route("**/api/tracks", async (route) => {
      const method = route.request().method();
      if (method === "POST") {
        const postData = route.request().postDataJSON();
        const newTrack = { ...postData, entity_id: `t-${Date.now()}` };
        currentTracks.push(newTrack);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(newTrack),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentTracks),
        });
      }
    });

    await page.route("**/api/tracks/*", async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      const id = url.split("/").pop()?.split("?")[0];

      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentTracks.findIndex((t) => t.entity_id === id);
        if (index !== -1) {
          currentTracks[index] = { ...currentTracks[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(postData),
        });
      } else if (method === "DELETE") {
        currentTracks = currentTracks.filter((t) => t.entity_id !== id);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      } else if (method === "GET") {
        const found = currentTracks.find((t) => t.entity_id === id);
        if (found) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(found),
          });
        } else {
          await route.fulfill({
            status: 404,
            contentType: "application/json",
            body: JSON.stringify({ error: "Track not found" }),
          });
        }
      } else {
        await route.continue();
      }
    });

    await page.route("**/api/serial-ports", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(["COM1", "COM2", "COM3", "COM4"]),
      });
    });

    await page.route("**/api/tracks/factory-settings", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_FACTORY_SETTINGS),
      });
    });

    // Mock interface initialization and updates to avoid browser errors
    await page.route("**/api/initialize-interface", async (route) => {
      const response = InitializeInterfaceResponse.create({
        success: true,
      });
      const buffer = InitializeInterfaceResponse.encode(response).finish();
      await route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        body: Buffer.from(buffer),
      });
    });

    await page.route("**/api/update-interface-config", async (route) => {
      const response = UpdateInterfaceConfigResponse.create({
        success: true,
      });
      const buffer = UpdateInterfaceConfigResponse.encode(response).finish();
      await route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        body: Buffer.from(buffer),
      });
    });

    await page.route("**/api/phidgets", async (route) => {
      const resp = GetPhidgetDevicesResponse.create({
        devices: [
          {
            name: "Phidget 8/8/8",
            serialNumber: 12345,
            isHubPort: false,
            hubPort: 0,
            digitalInputCount: 8,
            digitalOutputCount: 8,
            analogInputCount: 8,
          },
        ],
      });
      const buffer = GetPhidgetDevicesResponse.encode(resp).finish();
      await route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        body: Buffer.from(buffer),
      });
    });
  }

  static async setupDigitalTrackMocks(page: Page) {
    await page.route("**/api/tracks", async (route) => {
      const tracks = [
        {
          entity_id: "t_digital",
          name: "Digital Haven",
          has_digital_fuel: true, // Use the new property we added to the model/converter
          lanes: [
            {
              entity_id: "l1",
              length: 15.0,
              backgroundColor: "#ffff00",
              foregroundColor: "#000000",
            },
          ],
          arduino_configs: [
            {
              name: "Arduino Digital",
              commPort: "COM5",
              baudRate: 115200,
              debounceUs: 5000,
              hardwareType: 1,
              digitalIds: [1001],
              analogIds: [-1],
              voltageConfigs: { 1: 12.0 }, // This also indicates digital fuel
              normallyClosedLaneSensors: false,
              normallyClosedRelays: true,
              activeLowAnalogLeds: false,
              usePitsAsLaps: false,
              useLapsForSegments: true,
              ledStrings: null,
              ledLaneColorOverrides: null,
              lapPinPitBehavior: 3,
            },
          ],
        },
      ];

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(tracks),
      });
    });
  }

  static async setupAssetMocks(page: Page) {
    const fs = require("fs");
    const path = require("path");

    const defaultAssets = [
      {
        model: { entityId: "default_flag_green" },
        name: "Green Flag",
        type: "image",
        size: "28 KB",
        url: "/api/assets/download?filename=flag_green.png",
        filename: "flag_green.png",
      },
      {
        model: { entityId: "default_flag_red" },
        name: "Red Flag",
        type: "image",
        size: "28 KB",
        url: "/api/assets/download?filename=flag_red.png",
        filename: "flag_red.png",
      },
      {
        model: { entityId: "default_flag_yellow" },
        name: "Yellow Flag",
        type: "image",
        size: "30 KB",
        url: "/api/assets/download?filename=flag_yellow.png",
        filename: "flag_yellow.png",
      },
      {
        model: { entityId: "default_flag_green_yellow" },
        name: "Yellow Green Flag",
        type: "image",
        size: "24 KB",
        url: "/api/assets/download?filename=flag_green_yellow.png",
        filename: "flag_green_yellow.png",
      },
      {
        model: { entityId: "default_flag_black" },
        name: "Black Flag",
        type: "image",
        size: "27 KB",
        url: "/api/assets/download?filename=flag_black.png",
        filename: "flag_black.png",
      },
      {
        model: { entityId: "default_flag_white" },
        name: "White Flag",
        type: "image",
        size: "24 KB",
        url: "/api/assets/download?filename=flag_white.png",
        filename: "flag_white.png",
      },
      {
        model: { entityId: "default_flag_checkered" },
        name: "Checkered Flag",
        type: "image",
        size: "28 KB",
        url: "/api/assets/download?filename=flag_checkered.png",
        filename: "flag_checkered.png",
      },
      {
        model: { entityId: "default_start_red_on" },
        name: "Start Lamp Red",
        type: "image",
        size: "27 KB",
        url: "assets/images/start_red_on.png",
        filename: "start_red_on.png",
      },
      {
        model: { entityId: "default_start_red_dim" },
        name: "Start Lamp Dim",
        type: "image",
        size: "26 KB",
        url: "assets/images/start_red_dim.png",
        filename: "start_red_dim.png",
      },
      {
        model: { entityId: "default_start_green" },
        name: "Start Lamp Green",
        type: "image",
        size: "28 KB",
        url: "assets/images/start_green.png",
        filename: "start_green.png",
      },
      {
        model: { entityId: "fuel-gauge-builtin" },
        name: "Fuel Gauge",
        type: "image_set",
        size: "1.2 MB",
        url: "/api/assets/download?filename=fuel-gauge.json",
        filename: "fuel-gauge.json",
        images: [
          {
            percentage: 0,
            url: "/api/assets/download?filename=fuel_0.png",
            name: "fuel_0.png",
          },
          {
            percentage: 50,
            url: "/api/assets/download?filename=fuel_50.png",
            name: "fuel_50.png",
          },
          {
            percentage: 100,
            url: "/api/assets/download?filename=fuel_100.png",
            name: "fuel_100.png",
          },
        ],
      },
      {
        model: { entityId: "1" },
        name: "Test Image 1 with a very long name that should wrap to two lines",
        type: "image",
        size: "150 KB",
        url: "/api/assets/download?filename=img1.png",
        filename: "img1.png",
      },
      {
        model: { entityId: "2" },
        name: "Test Sound 1",
        type: "audio",
        size: "50 KB",
        url: "/api/assets/download?filename=snd1.mp3",
        filename: "snd1.mp3",
      },
      {
        model: { entityId: "set123" },
        name: "Custom Dash",
        type: "image_set",
        size: "1.2 MB",
        url: "/api/assets/download?filename=dash.json",
        filename: "dash.json",
        images: [
          {
            percentage: 30,
            url: "/api/assets/download?filename=img1.png",
            name: "img1.png",
          },
          {
            percentage: 70,
            url: "/api/assets/download?filename=img2.png",
            name: "img2.png",
          },
        ],
      },
      {
        model: { entityId: "mock-flag-1" },
        name: "Checker Flag",
        type: "image",
        url: "/api/assets/download?filename=flag_checkered.png",
        filename: "flag_checkered.png",
      },
      {
        model: { entityId: "mock-flag-2" },
        name: "Blue Flag",
        type: "image",
        url: "/api/assets/download?filename=blue.png",
        filename: "blue.png",
      },
      {
        model: { entityId: "mock-flag-3" },
        name: "Yellow Flag",
        type: "image",
        url: "/api/assets/download?filename=flag_yellow.png",
        filename: "flag_yellow.png",
      },
      {
        model: { entityId: "audioset1" },
        name: "Test Audio Set",
        type: "audio_set",
        size: "200 KB",
        audioEntries: [
          {
            name: "Entry 1",
            timeSeconds: 1,
            url: "/api/assets/download?filename=snd1.mp3",
          },
          {
            name: "Entry 2",
            timeSeconds: 2,
            url: "/api/assets/download?filename=snd2.mp3",
          },
        ],
      },
      {
        model: { entityId: "rotation1" },
        name: "4-Lane Rotation",
        type: "custom_rotation",
        size: "10 KB",
        numLanes: 4,
        customRotations: [
          {
            numDrivers: 4,
            heats: [
              { driverIndices: [0, 1, 2, 3] },
              { driverIndices: [1, 2, 3, 0] },
            ],
          },
        ],
      },
    ];

    const idToFilenameMap: Record<string, string> = {
      default_flag_green: "flag_green.png",
      default_flag_red: "flag_red.png",
      default_flag_yellow: "flag_yellow.png",
      default_flag_green_yellow: "flag_green_yellow.png",
      default_flag_black: "flag_black.png",
      default_flag_white: "flag_white.png",
      default_flag_checkered: "flag_checkered.png",
      default_start_red_on: "start_red_on.png",
      default_start_red_dim: "start_red_dim.png",
      default_start_green: "start_green.png",
      "fuel-0.png": "fuel_0.png",
      "fuel-50.png": "fuel_50.png",
      "fuel-100.png": "fuel_100.png",
    };

    const findAssetFile = (rawNameOrId: string) => {
      if (!rawNameOrId) return null;
      let target = idToFilenameMap[rawNameOrId] || rawNameOrId;

      const matchedAsset = defaultAssets.find(
        (a) => a.model?.entityId === rawNameOrId || a.filename === rawNameOrId,
      );
      if (matchedAsset && matchedAsset.filename) {
        target =
          idToFilenameMap[matchedAsset.filename] || matchedAsset.filename;
      }

      const baseName = path.basename(target);
      const potentialDirs = [
        path.resolve(process.cwd(), "client/src/assets/images/defaults"),
        path.resolve(process.cwd(), "src/assets/images/defaults"),
        path.resolve(process.cwd(), "assets/images/defaults"),
        path.resolve(process.cwd(), "client/src/assets/images"),
        path.resolve(process.cwd(), "src/assets/images"),
        path.resolve(process.cwd(), "assets/images"),
        path.resolve(process.cwd(), "server/src/main/resources/defaults"),
        path.resolve(process.cwd(), "../server/src/main/resources/defaults"),
        path.resolve(process.cwd(), "src/main/resources/defaults"),
        path.resolve(process.cwd(), "client/src/assets"),
        path.resolve(process.cwd(), "src/assets"),
        path.resolve(process.cwd(), "assets"),
      ];

      for (const dir of potentialDirs) {
        const testPath = path.join(dir, baseName);
        if (fs.existsSync(testPath) && fs.statSync(testPath).isFile()) {
          return testPath;
        }
      }
      return null;
    };

    const generateFallbackSvg = (nameOrId: string) => {
      const lower = (nameOrId || "").toLowerCase();
      let fill = "#3f51b5";
      let text = "CUSTOM IMAGE";
      let textColor = "white";

      if (
        lower.includes("green_yellow") ||
        lower.includes("yellow_green") ||
        lower.includes("green-yellow")
      ) {
        fill = "#8bc34a";
        text = "GREEN/YELLOW";
      } else if (lower.includes("green")) {
        fill = "#2e7d32";
        text = "GREEN";
      } else if (lower.includes("yellow")) {
        fill = "#fbc02d";
        text = "YELLOW";
        textColor = "#111827";
      } else if (lower.includes("red")) {
        fill = "#c62828";
        text = "RED";
      } else if (lower.includes("white")) {
        fill = "#f5f5f5";
        text = "WHITE";
        textColor = "#111827";
      } else if (lower.includes("black")) {
        fill = "#212121";
        text = "BLACK";
      } else if (lower.includes("checkered") || lower.includes("checker")) {
        return `<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="checkers" width="20" height="20" patternUnits="userSpaceOnUse">
              <rect width="10" height="10" fill="#000000" />
              <rect x="10" width="10" height="10" fill="#ffffff" />
              <rect y="10" width="10" height="10" fill="#ffffff" />
              <rect x="10" y="10" width="10" height="10" fill="#000000" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#checkers)" />
        </svg>`.trim();
      }

      return `<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
        <rect width="100" height="100" fill="${fill}" />
        <text x="50" y="50" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle" fill="${textColor}" dominant-baseline="middle">${text}</text>
      </svg>`.trim();
    };

    await page.route(
      (url) =>
        url.pathname.endsWith("/api/assets/list") ||
        url.pathname.includes("/api/assets/list"),
      async (route) => {
        const response = ListAssetsResponse.create({ assets: defaultAssets });
        const buffer = ListAssetsResponse.encode(response).finish();

        await route.fulfill({
          status: 200,
          contentType: "application/octet-stream",
          body: Buffer.from(buffer),
        });
      },
    );

    // Mock Asset Download API
    await page.route(
      (url) =>
        url.pathname.includes("/api/assets/download") ||
        url.pathname.endsWith("/api/assets/download"),
      async (route) => {
        const urlStr = route.request().url();
        let nameOrId = "";
        try {
          const parsed = new URL(urlStr);
          nameOrId = parsed.searchParams.get("filename") || "";
          if (!nameOrId) {
            const match = parsed.pathname.match(
              /\/api\/assets\/download\/(.+)$/,
            );
            if (match) {
              nameOrId = match[1];
            }
          }
        } catch (e) {
          // fallback
        }

        const filePath = findAssetFile(nameOrId);
        if (filePath) {
          const isSvg = filePath.endsWith(".svg");
          const isJpg = filePath.endsWith(".jpg") || filePath.endsWith(".jpeg");
          const isPng = filePath.endsWith(".png");
          const contentType = isSvg
            ? "image/svg+xml"
            : isJpg
              ? "image/jpeg"
              : isPng
                ? "image/png"
                : "application/octet-stream";
          await route.fulfill({
            status: 200,
            contentType,
            body: fs.readFileSync(filePath),
          });
          return;
        }

        await route.fulfill({
          status: 200,
          contentType: "image/svg+xml",
          body: generateFallbackSvg(nameOrId),
        });
      },
    );

    // Mock Custom Rotation Save API
    await page.route("**/api/assets/save-custom-rotation", async (route) => {
      const response = SaveCustomRotationResponse.create({
        success: true,
        asset: {
          model: { entityId: "mock-new-rotation-id" },
          name: "New Custom Rotation Set 1",
          type: "custom_rotation",
          numLanes: 4,
          customRotations: [],
        },
      });
      const buffer = SaveCustomRotationResponse.encode(response).finish();
      await route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        body: Buffer.from(buffer),
      });
    });
  }

  /**
   * Universal WebSocket mock to avoid ERR_CONNECTION_REFUSED and watchdog timeouts.
   */
  static async setupWebSocketMock(page: Page) {
    await page.addInitScript(() => {
      // General testing disables the watchdog to prevent unstable timeouts. Tests that need it will override it.
      if (typeof (window as any).WATCHDOG_TIMEOUT === "undefined") {
        (window as any).WATCHDOG_TIMEOUT = 99999999;
      }
      if (typeof (window as any).INITIAL_WATCHDOG_TIMEOUT === "undefined") {
        (window as any).INITIAL_WATCHDOG_TIMEOUT = 99999999;
      }

      window.allMockSockets = [];
      window.MockWebSocket = class extends EventTarget {
        url: string;
        readyState: number;
        protocol: string = "";
        extensions: string = "";
        binaryType: BinaryType = "blob";
        bufferedAmount = 0;
        onopen: any = null;
        onmessage: any = null;
        onclose: any = null;
        onerror: any = null;
        private heartbeatInterval: any;
        private openTimeout: any;
        private initialHeartbeatTimeout: any;

        constructor(url: string) {
          super();
          this.url = url;
          this.readyState = 0; // CONNECTING
          window.allMockSockets?.push(this);

          this.openTimeout = setTimeout(() => {
            this.readyState = 1; // OPEN
            window.mockSocket = this;
            const openEvent = new Event("open");
            this.dispatchEvent(openEvent);
            if (this.onopen) this.onopen(openEvent);

            if (url.includes("interface-data")) {
              console.log(
                `MockWebSocket: Detected interface-data socket. heartbeatDisabled=${!!(window as any).disableMockHeartbeat}`,
              );

              // status 0 = CONNECTED. InterfaceEvent (Tag 3, Len 2) -> InterfaceStatusEvent (Tag 1, Val 0)
              // Bytes: 1A 02 08 00
              const connectedBuffer = new Uint8Array([0x1a, 0x02, 0x08, 0x00])
                .buffer;
              const sendHeartbeat = () => {
                try {
                  const event = new MessageEvent("message", {
                    data: connectedBuffer,
                  });
                  this.dispatchEvent(event);
                  if (this.onmessage) this.onmessage(event);
                  console.debug(
                    "MockWebSocket: Sent CONNECTED heartbeat (RAW)",
                  );
                } catch (e) {
                  console.error("Error sending mock interface heartbeat", e);
                }
              };

              // Initial heartbeat if not disabled
              this.initialHeartbeatTimeout = setTimeout(() => {
                // @ts-ignore
                if (!window.disableMockHeartbeat) {
                  console.log("MockWebSocket: Sending initial pulse");
                  sendHeartbeat();
                } else {
                  console.log("MockWebSocket: Initial pulse suppressed");
                }
              }, 500);

              // Periodic heartbeat if not disabled
              // @ts-ignore
              if (!window.disableMockHeartbeat) {
                // Heartbeat disabled: we rely on WATCHDOG_TIMEOUT scaling instead to avoid breaking Playwright's auto-waiting stability checks with an active running setInterval
                console.log(
                  "MockWebSocket: Periodic heartbeat disabled by test framework to prevent auto-waiting flakes.",
                );
              }
            }

            // Initial race data if available
            if (url.includes("race-data") && window.mockRaceDataBuffer) {
              const event = new MessageEvent("message", {
                data: window.mockRaceDataBuffer,
              });
              this.dispatchEvent(event);
              if (this.onmessage) this.onmessage(event);
            }
          }, 100);
        }

        send(data: any) {
          console.debug(`MockWebSocket: send called with ${data.length} bytes`);
        }
        close() {
          if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
          if (this.openTimeout) clearTimeout(this.openTimeout);
          if (this.initialHeartbeatTimeout)
            clearTimeout(this.initialHeartbeatTimeout);
        }

        static get CONNECTING() {
          return 0;
        }
        static get OPEN() {
          return 1;
        }
        static get CLOSING() {
          return 2;
        }
        static get CLOSED() {
          return 3;
        }
      };

      // @ts-ignore
      window.WebSocket = window.MockWebSocket;
    });
  }

  static async setupRaceRestMocks(page: Page) {
    let currentRaces = [...MOCK_RACES];

    await page.route("**/api/races", async (route) => {
      const method = route.request().method();
      if (method === "POST") {
        const postData = route.request().postDataJSON();
        const newRace = { ...postData, entity_id: `r-${Date.now()}` };
        currentRaces.push(newRace);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(newRace),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentRaces),
        });
      }
    });

    await page.route("**/api/races/*", async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      const id = url.split("/").pop()?.split("?")[0];

      if (method === "PUT") {
        const postData = route.request().postDataJSON();
        const index = currentRaces.findIndex((r) => r.entity_id === id);
        if (index !== -1) {
          currentRaces[index] = { ...currentRaces[index], ...postData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(postData),
        });
      } else if (method === "DELETE") {
        currentRaces = currentRaces.filter((r) => r.entity_id !== id);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      } else if (method === "GET") {
        const found = currentRaces.find((r) => r.entity_id === id);
        if (found) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify(found),
          });
        } else {
          await route.fulfill({
            status: 404,
            contentType: "application/json",
            body: JSON.stringify({ error: "Race not found" }),
          });
        }
      } else {
        await route.continue();
      }
    });

    // Mock heats modification endpoints
    await page.route("**/api/modify-heats", async (route) => {
      // Return a successful ModifyHeatsResponse (success: true)
      // Tag 1 (success) = true (1) -> 08 01
      const buffer = new Uint8Array([0x08, 0x01]);
      await route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        body: Buffer.from(buffer),
      });
    });

    await page.route("**/api/regenerate-heats", async (route) => {
      // Return a successful RegenerateHeatsResponse (success: true)
      // Tag 1 (success) = true (1) -> 08 01
      const buffer = new Uint8Array([0x08, 0x01]);
      await route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        body: Buffer.from(buffer),
      });
    });

    await page.route("**/api/heats/preview", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ heats: [] }),
      });
    });

    await page.route("**/api/races/*/generate-heats", async (route) => {
      const url = route.request().url();
      const match = /\/api\/races\/([^/]+)\/generate-heats/.exec(url);
      const raceId = match ? match[1] : "";
      const body = route.request().postDataJSON?.() || {};
      const driverCount = Number(body?.driverCount) || 0;
      const race = currentRaces.find((r) => r.entity_id === raceId);
      const track = MOCK_TRACKS.find(
        (t) => t.entity_id === race?.track_entity_id,
      );
      const lanes = track?.lanes || [];
      const laneTotal = lanes.length || 2;
      if (driverCount <= 0) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ heats: [] }),
        });
        return;
      }
      const isSingleHeat = race?.heat_rotation_type === "SingleHeat";
      const heatTotal = isSingleHeat ? 1 : Math.max(driverCount, laneTotal);
      const heats = Array.from({ length: heatTotal }, (_, h) => ({
        heatNumber: h + 1,
        lanes: Array.from({ length: laneTotal }, (_, l) => ({
          laneNumber: l + 1,
          driverNumber: l < driverCount ? ((h + l) % driverCount) + 1 : 0,
          backgroundColor: lanes[l]?.background_color || "#334155",
          foregroundColor: lanes[l]?.foreground_color || "#ffffff",
        })),
      }));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ heats }),
      });
    });

    await page.route("**/api/saved-races*", async (route) => {
      const url = route.request().url();
      const isDemo = url.includes("demo=true");
      if (isDemo) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([
            { filename: "20260826-020000_Demo_Sprint.json", corrupt: false },
          ]),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([
            { filename: "20260826-005121_Super_Cup.json", corrupt: false },
            { filename: "20260826-011234_Night_Race.json", corrupt: false },
          ]),
        });
      }
    });

    await page.route("**/api/rename-saved-race", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "Race save renamed successfully: My_New_Race.json",
      });
    });

    await page.route("**/api/save-race", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "Race saved successfully: Custom_Save.json",
      });
    });

    await page.route("**/api/load-race", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "Race loaded successfully",
      });
    });
  }

  static async setupRaceWebSocketMocks(page: Page) {
    const raceData = RaceData.create({
      race: {
        // IRace
        race: {
          // IRaceModel
          model: { entityId: "r1" },
          name: "Mock GP",
          track: {
            // ITrackModel
            model: { entityId: "t1" },
            name: "Test Track",
            lanes: [
              {
                objectId: "l1",
                length: 10,
                backgroundColor: "#550000",
                foregroundColor: "#ffffff",
              },
              {
                objectId: "l2",
                length: 10,
                backgroundColor: "#005500",
                foregroundColor: "#ffffff",
              },
            ],
          },
          fuelOptions: {
            enabled: true,
            capacity: 100,
            usageType: 0, // Per lap
            usageRate: 1.0,
            startLevel: 100,
          },
        },
        currentHeat: {
          heatNumber: 1,
          standings: ["hd1", "hd2"],
          heatDrivers: [
            {
              objectId: "hd1",
              driver: {
                objectId: "rp1",
                fuelLevel: 75.5,
                driver: {
                  model: { entityId: "d1" },
                  name: "Driver 1",
                  avatarUrl: "/api/assets/download?filename=img1.png",
                },
              },
            },
            {
              objectId: "hd2",
              driver: {
                objectId: "rp2",
                fuelLevel: 42.0,
                driver: {
                  model: { entityId: "d2" },
                  name: "Driver 2",
                  avatarUrl: "/api/assets/download?filename=img1.png",
                },
              },
            },
          ],
        },
        heats: [{ heatNumber: 1 }, { heatNumber: 2 }],
      },
    });

    const buffer = RaceData.encode(raceData).finish();
    const dataArray = Array.from(buffer);

    await page.addInitScript((data) => {
      window.mockRaceDataBuffer = new Uint8Array(data as number[]).buffer;
      // Also broadcast it to any already open sockets
      if (window.allMockSockets) {
        const raceSockets = window.allMockSockets.filter((s: any) =>
          s.url.includes("race-data"),
        );
        raceSockets.forEach((s: any) => {
          const event = new MessageEvent("message", {
            data: window.mockRaceDataBuffer,
          });
          s.dispatchEvent(event);
          if (s.onmessage) s.onmessage(event);
        });
      }
    }, dataArray);
  }

  static async mockRaceData(page: Page, data: any) {
    // Inject missing ranks into mock drivers so that leaderboard and position visuals
    // work automatically (they rely on rank rather than pure array index now)
    if (data?.race?.drivers) {
      data.race.drivers.forEach((driver: any, index: number) => {
        // Don't inject rank for empty drivers (usually have empty entityId)
        const isEmptyDriver = driver?.driver?.model?.entityId === "";
        if (driver.rank === undefined && !isEmptyDriver) {
          driver.rank = index + 1;
        }
      });
    }

    if (data?.race?.race) {
      const r = data.race.race;
      if (r.heat_scoring && !r.heatScoring) {
        r.heatScoring = { ...r.heat_scoring };
      }
      if (r.heatScoring) {
        if (
          r.heatScoring.allow_finish !== undefined &&
          r.heatScoring.allowFinish === undefined
        ) {
          r.heatScoring.allowFinish = r.heatScoring.allow_finish;
        }
        if (
          r.heatScoring.allowFinish === "Allow" ||
          r.heatScoring.allowFinish === "AF_ALLOW" ||
          r.heatScoring.allowFinish === 1
        ) {
          r.heatScoring.allowFinish = 1;
        } else if (
          r.heatScoring.allowFinish === "SingleLap" ||
          r.heatScoring.allowFinish === "AF_SINGLE_LAP" ||
          r.heatScoring.allowFinish === 2
        ) {
          r.heatScoring.allowFinish = 2;
        } else if (
          r.heatScoring.allowFinish === "NoneAutoSegments" ||
          r.heatScoring.allowFinish === "AF_NONE_AUTO_SEGMENTS" ||
          r.heatScoring.allowFinish === 3
        ) {
          r.heatScoring.allowFinish = 3;
        } else if (
          r.heatScoring.allowFinish === "SingleLapAutoSegments" ||
          r.heatScoring.allowFinish === "AF_SINGLE_LAP_AUTO_SEGMENTS" ||
          r.heatScoring.allowFinish === 4
        ) {
          r.heatScoring.allowFinish = 4;
        } else if (
          r.heatScoring.allowFinish === "None" ||
          r.heatScoring.allowFinish === "AF_NONE" ||
          r.heatScoring.allowFinish === 0
        ) {
          r.heatScoring.allowFinish = 0;
        }
      }
    }

    const injectHeatStandings = (heat: any) => {
      if (!heat) return;
      if (heat.heatDrivers) {
        heat.heatDrivers.forEach((hd: any, index: number) => {
          if (!hd.objectId) {
            hd.objectId =
              hd.driver?.objectId ||
              hd.driver?.driver?.model?.entityId ||
              hd.driver?.model?.entityId ||
              hd.actualDriver?.model?.entityId ||
              `hd_${hd.laneIndex ?? index}`;
          }
        });
        if (!heat.standings || heat.standings.length === 0) {
          heat.standings = heat.heatDrivers
            .filter((hd: any) => {
              const isEmptyDriver =
                hd?.driver?.driver?.model?.entityId === "" ||
                hd?.driver?.model?.entityId === "" ||
                hd?.actualDriver?.model?.entityId === "" ||
                hd?.driver?.name === "Empty";
              return !isEmptyDriver && hd.objectId;
            })
            .map((hd: any) => hd.objectId);
        }
      }
      if (heat.standings) {
        heat.standings = heat.standings.filter(
          (s: any) => typeof s === "string" && s.length > 0,
        );
      }
    };

    if (data?.race?.currentHeat) {
      injectHeatStandings(data.race.currentHeat);
    }
    if (data?.race?.heats && Array.isArray(data.race.heats)) {
      data.race.heats.forEach((h: any) => injectHeatStandings(h));
    }
    if (data?.heat) {
      injectHeatStandings(data.heat);
    }

    const buffer = RaceData.encode(data).finish();
    const dataArray = Array.from(buffer);
    await page.evaluate((bufferArray) => {
      const buffer = new Uint8Array(bufferArray as number[]).buffer;
      // Broadcast to mock sockets
      // @ts-ignore
      if (window.allMockSockets) {
        // @ts-ignore
        const raceSockets = window.allMockSockets.filter((s: any) =>
          s.url.includes("race-data"),
        );
        raceSockets.forEach((s: any) => {
          const event = new MessageEvent("message", { data: buffer });
          s.dispatchEvent(event);
          if (s.onmessage) s.onmessage(event);
        });
      }
    }, dataArray);
  }

  static async sendRaceState(page: Page, raceState: RaceState) {
    const raceData = { raceState };
    const buffer = RaceData.encode(raceData).finish();
    const dataArray = Array.from(buffer);
    await page.evaluate((bufferArray) => {
      const buffer = new Uint8Array(bufferArray as number[]).buffer;
      // @ts-ignore
      if (window.allMockSockets) {
        // @ts-ignore
        const raceSockets = window.allMockSockets.filter((s: any) =>
          s.url.includes("race-data"),
        );
        raceSockets.forEach((s: any) => {
          const event = new MessageEvent("message", { data: buffer });
          s.dispatchEvent(event);
          if (s.onmessage) s.onmessage(event);
        });
      }
    }, dataArray);
  }

  static async sendRaceFlag(page: Page, raceFlag: RaceFlag) {
    const raceData = { flag: raceFlag };
    const buffer = RaceData.encode(raceData).finish();
    const dataArray = Array.from(buffer);
    await page.evaluate((bufferArray) => {
      const buffer = new Uint8Array(bufferArray as number[]).buffer;
      // @ts-ignore
      if (window.allMockSockets) {
        // @ts-ignore
        const raceSockets = window.allMockSockets.filter((s: any) =>
          s.url.includes("race-data"),
        );
        raceSockets.forEach((s: any) => {
          const event = new MessageEvent("message", { data: buffer });
          s.dispatchEvent(event);
          if (s.onmessage) s.onmessage(event);
        });
      }
    }, dataArray);
  }

  static async sendRaceTime(page: Page, raceTime: IRaceTime) {
    const raceData = { raceTime };
    const buffer = RaceData.encode(raceData).finish();
    const dataArray = Array.from(buffer);
    await page.evaluate((bufferArray) => {
      const buffer = new Uint8Array(bufferArray as number[]).buffer;
      // @ts-ignore
      if (window.allMockSockets) {
        // @ts-ignore
        const raceSockets = window.allMockSockets.filter((s: any) =>
          s.url.includes("race-data"),
        );
        raceSockets.forEach((s: any) => {
          const event = new MessageEvent("message", { data: buffer });
          s.dispatchEvent(event);
          if (s.onmessage) s.onmessage(event);
        });
      }
    }, dataArray);
  }

  static async sendInterfaceAlert(
    page: Page,
    alertEvent: IInterfaceAlertEvent,
  ) {
    const interfaceEvent = InterfaceEvent.create({ alert: alertEvent });
    const buffer = InterfaceEvent.encode(interfaceEvent).finish();
    const dataArray = Array.from(buffer);
    await page.evaluate((bufferArray) => {
      const buffer = new Uint8Array(bufferArray as number[]).buffer;
      // @ts-ignore
      if (window.allMockSockets) {
        // @ts-ignore
        const interfaceSockets = window.allMockSockets.filter((s: any) =>
          s.url.includes("interface-data"),
        );
        interfaceSockets.forEach((s: any) => {
          const event = new MessageEvent("message", { data: buffer });
          s.dispatchEvent(event);
          if (s.onmessage) s.onmessage(event);
        });
      }
    }, dataArray);
  }

  static async setupLocalStorage(
    page: Page,
    settings: {
      recentRaceIds?: string[];
      selectedDriverIds?: string[];
      selectedCarChoices?: Record<string, unknown>;
      selectedLaneCars?: Record<string, string[]>;
      racedaySetupWalkthroughSeen?: boolean;
      shareAnalytics?: boolean;
      language?: string;
    } = {},
  ) {
    await page.addInitScript((s) => {
      const defaultSettings = {
        recentRaceIds: ["r1", "r2"],
        selectedDriverIds: ["d1", "d2"],
        racedaySetupWalkthroughSeen: false,
        language: "",
      };
      // @ts-ignore
      window.localStorage.setItem(
        "racecoordinator_settings",
        JSON.stringify({ ...defaultSettings, ...s }),
      );
    }, settings);
  }

  static async setupSessionStorage(
    page: Page,
    settings: Record<string, string> = {},
  ) {
    await page.addInitScript((s) => {
      for (const [key, value] of Object.entries(s)) {
        window.sessionStorage.setItem(key, value);
      }
    }, settings);
  }
  static async setupThemeMocks(page: Page, customThemesList?: any[]) {
    await page.route("**/api/themes", async (route) => {
      const themes = customThemesList ?? [
        {
          entity_id: "default_classic_rc2",
          name: "Race Day (RC2)",
          is_default: true,
          uiId: "default_ui_layout_rc2",
          slots: {
            "flag.racing": "default_flag_green",
            "flag.heat_paused": "default_flag_yellow",
            "flag.heat_over": "default_flag_red",
            "flag.race_over": "default_flag_checkered",
            "flag.not_started": "default_flag_red",
            "flag.starting": "default_flag_red",
            "flag.restarting": "default_flag_yellow",
            "flag.one_lap_to_go": "default_flag_white",
            "flag.heat_finishing": "default_flag_checkered",
            "flag.warmup": "default_flag_green_yellow",
            "flag.racing_yellow": "default_flag_green_yellow",
            "flag.driver_finished": "default_flag_red",
            "flag.penalty": "default_flag_black",
            "flag.disqualified": "default_flag_black",
            "lamp.red.on": "default_start_red_on",
            "lamp.red.dim": "default_start_red_dim",
            "lamp.green": "default_start_green",
            "gauge.fuel": "fuel-gauge-builtin",
          },
          audio_slots: {},
        },
        {
          entity_id: "practice_theme_rc2",
          name: "Practice (RC2)",
          is_default: true,
          uiId: "practice_ui_layout_rc2",
          slots: {
            "flag.racing": "default_flag_green",
            "flag.heat_paused": "default_flag_yellow",
            "flag.heat_over": "default_flag_red",
            "flag.race_over": "default_flag_checkered",
            "flag.not_started": "default_flag_red",
            "flag.starting": "default_flag_red",
            "flag.restarting": "default_flag_yellow",
            "flag.one_lap_to_go": "default_flag_white",
            "flag.heat_finishing": "default_flag_checkered",
            "flag.warmup": "default_flag_green_yellow",
            "flag.racing_yellow": "default_flag_green_yellow",
            "flag.driver_finished": "default_flag_red",
            "flag.penalty": "default_flag_black",
            "flag.disqualified": "default_flag_black",
            "lamp.red.on": "default_start_red_on",
            "lamp.red.dim": "default_start_red_dim",
            "lamp.green": "default_start_green",
            "gauge.fuel": "fuel-gauge-builtin",
          },
          audio_slots: {},
        },
        {
          entity_id: "default_fuel_theme_rc2",
          name: "Fuel (RC2)",
          is_default: true,
          uiId: "default_fuel_ui_layout_rc2",
          slots: {
            "flag.racing": "default_flag_green",
            "flag.heat_paused": "default_flag_yellow",
            "flag.heat_over": "default_flag_red",
            "flag.race_over": "default_flag_checkered",
            "flag.not_started": "default_flag_red",
            "flag.starting": "default_flag_red",
            "flag.restarting": "default_flag_yellow",
            "flag.one_lap_to_go": "default_flag_white",
            "flag.heat_finishing": "default_flag_checkered",
            "flag.warmup": "default_flag_green_yellow",
            "flag.racing_yellow": "default_flag_green_yellow",
            "flag.driver_finished": "default_flag_red",
            "flag.penalty": "default_flag_black",
            "flag.disqualified": "default_flag_black",
            "lamp.red.on": "default_start_red_on",
            "lamp.red.dim": "default_start_red_dim",
            "lamp.green": "default_start_green",
            "gauge.fuel": "fuel-gauge-builtin",
          },
          audio_slots: {},
        },
        {
          entity_id: "custom_theme_1",
          name: "Custom Theme",
          is_default: false,
          uiId: "default_ui_layout_rc2",
          slots: {
            "flag.racing": "default_flag_green",
            "flag.heat_paused": "default_flag_yellow",
            "flag.heat_over": "default_flag_red",
            "flag.race_over": "default_flag_checkered",
            "flag.not_started": "default_flag_red",
            "flag.starting": "default_flag_red",
            "flag.restarting": "default_flag_yellow",
            "flag.one_lap_to_go": "default_flag_white",
            "flag.heat_finishing": "default_flag_checkered",
            "flag.warmup": "default_flag_green_yellow",
            "flag.racing_yellow": "default_flag_green_yellow",
            "flag.driver_finished": "default_flag_red",
            "flag.penalty": "default_flag_black",
            "flag.disqualified": "default_flag_black",
            "lamp.red.on": "default_start_red_on",
            "lamp.red.dim": "default_start_red_dim",
            "lamp.green": "default_start_green",
            "gauge.fuel": "fuel-gauge-builtin",
          },
          audio_slots: {},
        },
      ];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(themes),
      });
    });

    await page.route("**/api/themes/*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
    });
  }

  static async setupCustomUiMocks(page: Page, customUIsList?: any[]) {
    const defaultSettings = new Settings();
    await page.route("**/api/custom-ui", async (route) => {
      const mockSettings = (page as any).__customSettings;
      const defaultLayoutJson = mockSettings?.racedayLayout?.widgets?.length
        ? JSON.stringify(mockSettings.racedayLayout)
        : JSON.stringify(Settings.DEFAULT_LAYOUT);
      const practiceLayoutJson = mockSettings?.practiceRacedayLayout?.widgets
        ?.length
        ? JSON.stringify(mockSettings.practiceRacedayLayout)
        : JSON.stringify(Settings.DEFAULT_PRACTICE_LAYOUT);

      const customUIs = customUIsList ?? [
        {
          entity_id: "default_ui_layout_rc2",
          name: "Race Day (RC2)",
          is_default: true,
          layoutJson: defaultLayoutJson,
          columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
          columnLayoutsJson: JSON.stringify(defaultSettings.columnLayouts),
          columnVisibilityJson: JSON.stringify(
            defaultSettings.columnVisibility,
          ),
          columnWidthsJson: JSON.stringify(defaultSettings.columnWidths),
          columnAnchorsJson: JSON.stringify(defaultSettings.columnAnchors),
        },
        {
          entity_id: "practice_ui_layout_rc2",
          name: "Practice (RC2)",
          is_default: true,
          layoutJson: practiceLayoutJson,
          columnsJson: JSON.stringify(Settings.DEFAULT_PRACTICE_COLUMNS),
          columnLayoutsJson: JSON.stringify(
            defaultSettings.practiceColumnLayouts,
          ),
          columnVisibilityJson: JSON.stringify(
            defaultSettings.practiceColumnVisibility,
          ),
          columnWidthsJson: JSON.stringify(
            defaultSettings.practiceColumnWidths,
          ),
          columnAnchorsJson: JSON.stringify(
            defaultSettings.practiceColumnAnchors,
          ),
        },
        {
          entity_id: "default_fuel_ui_layout_rc2",
          name: "Fuel (RC2)",
          is_default: true,
          layoutJson: JSON.stringify(Settings.DEFAULT_LAYOUT),
          columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
          columnLayoutsJson: JSON.stringify(defaultSettings.columnLayouts),
          columnVisibilityJson: JSON.stringify(
            defaultSettings.columnVisibility,
          ),
          columnWidthsJson: JSON.stringify(defaultSettings.columnWidths),
          columnAnchorsJson: JSON.stringify(defaultSettings.columnAnchors),
        },
        {
          entity_id: "driver_station_ui_layout_rc2",
          name: "Driver Station",
          is_default: true,
          layoutJson: JSON.stringify(Settings.DEFAULT_DRIVER_STATION_LAYOUT),
          columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
          columnLayoutsJson: JSON.stringify(defaultSettings.columnLayouts),
          columnVisibilityJson: JSON.stringify(
            defaultSettings.columnVisibility,
          ),
          columnWidthsJson: JSON.stringify(defaultSettings.columnWidths),
          columnAnchorsJson: JSON.stringify(defaultSettings.columnAnchors),
        },
        {
          entity_id: "custom_ui_1",
          name: "Custom UI Layout",
          is_default: false,
          layoutJson: JSON.stringify(Settings.DEFAULT_LAYOUT),
          columnsJson: JSON.stringify(Settings.DEFAULT_COLUMNS),
          columnLayoutsJson: JSON.stringify(defaultSettings.columnLayouts),
          columnVisibilityJson: JSON.stringify(
            defaultSettings.columnVisibility,
          ),
          columnWidthsJson: JSON.stringify(defaultSettings.columnWidths),
          columnAnchorsJson: JSON.stringify(defaultSettings.columnAnchors),
        },
      ];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(customUIs),
      });
    });

    await page.route("**/api/custom-ui/*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
    });
  }

  static async setupFileSystemMock(
    page: Page,
    customFiles: Record<string, string>,
  ) {
    await page.addInitScript((files) => {
      // Helper to create a file handle
      const createMockFileHandle = (name: string, content: string) => ({
        kind: "file",
        name: name,
        getFile: async () => ({
          text: async () => content,
          size: content.length,
        }),
        createWritable: async () => ({
          seek: async () => {},
          write: async (newContent: string) => {
            files[name] += newContent;
          },
          close: async () => {},
        }),
      });

      // Mock Directory Handle
      const mockDirectoryHandle = {
        kind: "directory",
        name: "mock-custom-dir",
        queryPermission: async () => "granted",
        requestPermission: async () => "granted",
        getFileHandle: async (name: string, options?: { create?: boolean }) => {
          if (files[name]) {
            return createMockFileHandle(name, files[name]);
          }
          if (options?.create) {
            files[name] = ""; // Create empty file
            return createMockFileHandle(name, files[name]);
          }
          throw new Error("File not found: " + name);
        },
      };

      // Mock IndexedDB Structure
      const mockStore = {
        get: (key: string) => {
          const request: any = { result: null, onsuccess: null, onerror: null };
          setTimeout(() => {
            if (key === "raceday-setup-dir" || key === "custom-widgets-dir") {
              request.result = mockDirectoryHandle;
            }
            if (request.onsuccess) request.onsuccess({ target: request });
          }, 10);
          return request;
        },
        put: () => {
          const req: any = { onsuccess: null, onerror: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 10);
          return req;
        },
        delete: () => {
          const req: any = { onsuccess: null, onerror: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 10);
          return req;
        },
      };

      const mockTransaction = {
        objectStore: (_name: string) => mockStore,
      };

      const mockDB = {
        objectStoreNames: { contains: () => true },
        createObjectStore: () => mockStore,
        transaction: (_stores: any, _mode: any) => mockTransaction,
      };

      const createOpenRequest = () => {
        const listeners: Record<string, Function[]> = {};
        const req: any = {
          result: mockDB,
          onsuccess: null,
          onerror: null,
          onupgradeneeded: null,
          addEventListener: (event: string, fn: Function) => {
            listeners[event] = listeners[event] || [];
            listeners[event].push(fn);
          },
        };
        setTimeout(() => {
          const event = { target: req };
          if (req.onsuccess) {
            req.onsuccess(event);
          }
          if (listeners["success"]) {
            listeners["success"].forEach((fn) => fn(event));
          }
        }, 10);
        return req;
      };

      const openFn = (_name: string, _version?: number) => createOpenRequest();

      // Override window.indexedDB
      try {
        Object.defineProperty(window, "indexedDB", {
          value: {
            open: openFn,
          },
          writable: true,
        });
      } catch (e) {
        // Fallback
        (window as any).indexedDB = {
          open: openFn,
        };
      }
    }, customFiles);
  }

  /**
   * Mock Settings using localStorage.
   * Raceday component reads settings directly from localStorage via SettingsService.
   */
  static async setupSettings(page: Page, settings: any) {
    (page as any).__customSettings = {
      ...((page as any).__customSettings || {}),
      ...settings,
    };
    await page.addInitScript((s) => {
      const existing = localStorage.getItem("racecoordinator_settings");
      const parsedExisting = existing ? JSON.parse(existing) : {};

      // Preserve help and walkthrough flags so we don't accidentally trigger UI overlays in tests
      const preserved: any = {};
      for (const key of Object.keys(parsedExisting)) {
        if (
          key.endsWith("HelpShown") ||
          key === "racedaySetupWalkthroughSeen"
        ) {
          preserved[key] = parsedExisting[key];
        }
      }

      const newSettings = { ...parsedExisting, ...preserved, ...s };
      newSettings.serverPort = parseInt(window.location.port) || 4250;
      localStorage.setItem(
        "racecoordinator_settings",
        JSON.stringify(newSettings),
      );
    }, settings);
  }

  static async disableAnimations(page: Page) {
    await page.emulateMedia({ reducedMotion: "reduce" }).catch(() => {});

    const css = `
      *, *::before, *::after, svg, svg *, path, circle, rect, line, polygon, polyline, ellipse, text {
        transition: none !important;
        animation: none !important;
        transition-duration: 0s !important;
        animation-duration: 0s !important;
        scroll-behavior: auto !important;
        caret-color: transparent !important;
        clip-path: none !important;
        backdrop-filter: none !important;
      }
      
      ::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }
      * {
        scrollbar-width: none !important;
      }
    `;

    // Persist across navigation
    await page.addInitScript((styleContent) => {
      // Ensure prefers-reduced-motion matches true when animations are disabled
      if (typeof window !== "undefined" && window.matchMedia) {
        const origMatchMedia = window.matchMedia.bind(window);
        window.matchMedia = (query: string) => {
          if (query && query.includes("prefers-reduced-motion")) {
            return {
              matches: true,
              media: query,
              onchange: null,
              addListener: () => {},
              removeListener: () => {},
              addEventListener: () => {},
              removeEventListener: () => {},
              dispatchEvent: () => false,
            } as any;
          }
          return origMatchMedia(query);
        };
      }

      const injectStyle = () => {
        if (document.getElementById("playwright-disable-animations")) return;
        const style = document.createElement("style");
        style.id = "playwright-disable-animations";
        style.textContent = styleContent;
        document.head.appendChild(style);
      };
      if (document.head) {
        injectStyle();
      } else {
        document.addEventListener("DOMContentLoaded", injectStyle);
      }

      // Also inject periodically just in case Angular or something rewrites head
      const observer = new MutationObserver(() => {
        if (
          document.head &&
          !document.getElementById("playwright-disable-animations")
        ) {
          injectStyle();
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    }, css);

    // Apply immediately to current execution context to be safe
    await page.addStyleTag({ content: css }).catch(() => {});
  }

  static async setupManyTracksMock(page: Page) {
    await page.route("**/api/tracks", async (route) => {
      const tracks = [];
      for (let i = 1; i <= 20; i++) {
        let name = `Track ${i}`;
        if (i === 5) {
          name =
            "Extremely Long Track Name That Should Definitely Be Truncated In Both The Sidebar And The Summary Title To Prevent Layout Issues";
        }
        tracks.push({
          entity_id: `t${i}`,
          name: name,
          lanes: [
            {
              entity_id: `l${i}_1`,
              length: 10,
              backgroundColor: "#ff0000",
              foregroundColor: "#ffffff",
            },
            {
              entity_id: `l${i}_2`,
              length: 10,
              backgroundColor: "#0000ff",
              foregroundColor: "#ffffff",
            },
          ],
          arduino_configs: [
            {
              name: `Arduino ${i}`,
              commPort: `COM${i}`,
              baudRate: 115200,
              debounceUs: 5000,
              hardwareType: 1,
              digitalIds: [1001, 1002],
              analogIds: [-1, -1],
              normallyClosedLaneSensors: false,
              normallyClosedRelays: true,
              activeLowAnalogLeds: false,
              usePitsAsLaps: false,
              useLapsForSegments: true,
              ledStrings: null,
              ledLaneColorOverrides: null,
              lapPinPitBehavior: 3,
            },
          ],
        });
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(tracks),
      });
    });
  }

  static async setupCustomWidgets(
    page: Page,
    widgetFilesByFolder: Record<string, Record<string, string>>,
  ) {
    await page.addInitScript((filesMap) => {
      function createMockHandle(
        filesByFolder: Record<string, Record<string, string>>,
      ) {
        return {
          name: "MockWidgetsDir",
          kind: "directory",
          queryPermission: async () => "granted",
          requestPermission: async () => "granted",
          async *values() {
            for (const folderName of Object.keys(filesByFolder)) {
              yield createSubHandle(folderName, filesByFolder[folderName]);
            }
          },
          async getDirectoryHandle(name: string) {
            if (filesByFolder[name]) {
              return createSubHandle(name, filesByFolder[name]);
            }
            throw new Error("Directory not found: " + name);
          },
        };

        function createSubHandle(
          folderName: string,
          files: Record<string, string>,
        ) {
          return {
            name: folderName,
            kind: "directory",
            queryPermission: async () => "granted",
            requestPermission: async () => "granted",
            async *values() {
              for (const fileName of Object.keys(files)) {
                yield {
                  name: fileName,
                  kind: "file",
                  async getFile() {
                    return new File([files[fileName]], fileName, {
                      type: "text/plain",
                    });
                  },
                };
              }
            },
            async getFileHandle(fileName: string) {
              if (files[fileName] !== undefined) {
                return {
                  name: fileName,
                  kind: "file",
                  async getFile() {
                    return new File([files[fileName]], fileName, {
                      type: "text/plain",
                    });
                  },
                  async createWritable() {
                    return {
                      write: async (content: string) => {
                        files[fileName] = content;
                      },
                      close: async () => {},
                    };
                  },
                };
              }
              throw new Error("File not found: " + fileName);
            },
          };
        }
      }

      const mockHandle = createMockHandle(filesMap);

      if (typeof IDBObjectStore !== "undefined") {
        const origGet = IDBObjectStore.prototype.get;
        IDBObjectStore.prototype.get = function (query: any) {
          if (this.name === "handles" && query === "custom-widgets-dir") {
            const req = {
              result: mockHandle,
              onsuccess: null as any,
              onerror: null as any,
              readyState: "done",
            };
            setTimeout(() => {
              if (typeof req.onsuccess === "function") {
                req.onsuccess({ target: req });
              }
            }, 0);
            return req as any;
          }
          return origGet.apply(this, arguments as any);
        };
      }
    }, widgetFilesByFolder);
  }

  /**
   * Deterministically blurs all inputs, selects, textareas, and active elements,
   * yielding to the browser macrotask queue (setTimeout 0) so any component focusNameInput()
   * timers scheduled during user interactions (e.g. edit mode toggle, add item) complete
   * before the elements are blurred, avoiding focus ring and cursor blink race conditions.
   */
  static async blurActiveElement(page: Page): Promise<void> {
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            (document.activeElement as HTMLElement)?.blur();
            document
              .querySelectorAll("input, select, textarea, button")
              .forEach((el: any) => el.blur());
            resolve(true);
          }, 0);
        }),
    );
  }

  /**
   * Hides unrelated UI regions using `visibility: hidden` (preserving flex/grid layout geometry)
   * so sub-state screenshots do not break when shared sibling chrome changes.
   */
  static async hideElements(page: Page, selectors: string[]): Promise<void> {
    if (selectors.length === 0) return;
    const rule = `${selectors.join(", ")} { visibility: hidden !important; pointer-events: none !important; }`;
    await page.addStyleTag({ content: rule });
  }

  /**
   * Hides shared editor shell chrome (toolbar, title, saved-items sidebar, section nav)
   * without triggering reflow, isolating the editor content area for sub-state tests.
   */
  static async hideEditorChrome(page: Page): Promise<void> {
    await this.hideElements(page, [
      "app-toolbar",
      "app-editor-title",
      "app-editor-saved-list",
      "app-editor-section-nav",
    ]);
  }

  /**
   * Computes a clamped viewport `clip` rectangle covering the union bounding box
   * of all provided visible locators plus optional padding.
   */
  static async getClipForLocators(
    page: Page,
    locators: Locator[],
    padding = 8,
  ): Promise<{ x: number; y: number; width: number; height: number }> {
    const boxes: Array<{
      x: number;
      y: number;
      width: number;
      height: number;
    }> = [];
    for (const loc of locators) {
      const box = await loc.boundingBox();
      if (box) boxes.push(box);
    }
    if (boxes.length === 0) {
      throw new Error(
        "getClipForLocators: no visible bounding boxes found for locators",
      );
    }
    const minX = Math.min(...boxes.map((b) => b.x));
    const minY = Math.min(...boxes.map((b) => b.y));
    const maxX = Math.max(...boxes.map((b) => b.x + b.width));
    const maxY = Math.max(...boxes.map((b) => b.y + b.height));
    const viewport = page.viewportSize() ?? { width: 1280, height: 720 };
    const x = Math.max(0, Math.floor(minX - padding));
    const y = Math.max(0, Math.floor(minY - padding));
    const right = Math.min(viewport.width, Math.ceil(maxX + padding));
    const bottom = Math.min(viewport.height, Math.ceil(maxY + padding));
    return {
      x,
      y,
      width: Math.max(1, right - x),
      height: Math.max(1, bottom - y),
    };
  }
}
