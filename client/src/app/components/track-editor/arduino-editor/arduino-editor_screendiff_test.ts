import { expect, test } from "@playwright/test";
import { InterfaceEvent, InterfaceStatus } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { ArduinoEditorHarnessE2e } from "./testing/arduino-editor.harness.e2e";

async function waitForBoardImage(page: any, root: any) {
  const boardImg = root.locator(".board-image");
  if ((await boardImg.count()) > 0) {
    await boardImg.evaluate((img: any) => {
      return new Promise((resolve) => {
        const check = () => {
          if (
            (img as HTMLImageElement).complete &&
            (img as HTMLImageElement).naturalWidth > 0
          ) {
            resolve(true);
          } else {
            setTimeout(check, 50);
          }
        };
        img.onload = check;
        img.onerror = () => resolve(false);
        check();
      });
    });
  }
}

async function enterEditMode(page: any) {
  await page.locator(".page-container").waitFor();
  await page.locator(".loader-overlay").waitFor({ state: "hidden" });
  await page.locator("#edit-track-btn").click();
  await expect(page.locator("#track-name-input")).toBeEnabled();
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  await TestSetupHelper.disableAnimations(page);
}

test.describe("Arduino Editor Component Visuals", () => {
  test.beforeEach(async ({ page }) => {
    // The interface cards are taller than a laptop screen; a tall viewport
    // keeps the whole card on screen so the element screenshots are complete.
    await page.setViewportSize({ width: 1280, height: 2400 });
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);
  });

  test("should display editor with pin grid and assignments", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-arduino-editor");
    const _harness = new ArduinoEditorHarnessE2e(editor);

    await expect(editor).toBeVisible();
    await enterEditMode(page);

    // Wait for board image to be loaded to avoid blank white sections
    await waitForBoardImage(page, editor);

    // Board type checked visually
    // Take snapshot of the editor area
    await expect(editor).toHaveScreenshot("arduino-editor-component.png", {
      maxDiffPixels: 200,
      threshold: 0.2,
    });
  });

  test("should display arduino editor in read-only mode", async ({ page }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );

    const editor = page.locator("app-arduino-editor");
    await expect(editor).toBeVisible();
    await page.locator(".page-container").waitFor();
    await page.locator(".loader-overlay").waitFor({ state: "hidden" });
    await waitForBoardImage(page, editor);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await TestSetupHelper.disableAnimations(page);

    await expect(editor).toHaveScreenshot("arduino-editor-read-only.png", {
      maxDiffPixels: 200,
      threshold: 0.2,
    });
  });

  test("should display reserved pins section with open pin pulldown", async ({
    page,
  }) => {
    await page.route("**/api/tracks", async (route) => {
      const tracks = [
        {
          entity_id: "t-mix",
          name: "Mixed Pins",
          lanes: [
            {
              entity_id: "l1",
              length: 10,
              backgroundColor: "#fff",
              foregroundColor: "#000",
            },
          ],
          arduino_configs: [
            {
              name: "Arduino Mix",
              commPort: "COM1",
              baudRate: 115200,
              debounceUs: 5000,
              hardwareType: 0, // Uno
              digitalIds: [0, 0, 2, 3, 1], // D2 Call Button (Master), D3 Relay (Master), D4 Reserved
              analogIds: [-1, -1, -1, -1],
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

    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t-mix"),
    );

    const editor = page.locator("app-arduino-editor");
    const _harness = new ArduinoEditorHarnessE2e(editor);

    await expect(editor).toBeVisible();
    await enterEditMode(page);
    await waitForBoardImage(page, editor);

    const reservedGroup = editor.locator(
      '[data-testid="arduino-wiring-reserved"]',
    );
    await expect(reservedGroup).toBeVisible();

    const reservedTrigger = reservedGroup.locator(
      '[data-testid="arduino-wiring-pin-reserved:d4"] .custom-select-trigger',
    );
    await reservedTrigger.click();

    const dropdown = reservedGroup.locator(".custom-select-dropdown").first();
    await expect(dropdown).toBeVisible();

    const clip = await TestSetupHelper.getClipForLocators(page, [
      reservedGroup,
      dropdown,
    ]);
    await expect(page).toHaveScreenshot(
      "arduino-editor-reserved-pins-open.png",
      {
        clip,
      },
    );
  });
});

const VOLTAGE_BASE = 7000;

test.describe("Arduino Editor Voltage Divider Config Visuals", () => {
  const voltageTrack = {
    entity_id: "t-voltage",
    name: "Voltage Track",
    lanes: [
      {
        entity_id: "l1",
        length: 12.5,
        backgroundColor: "#ff0000",
        foregroundColor: "#ffffff",
      },
      {
        entity_id: "l2",
        length: 12.5,
        backgroundColor: "#0000ff",
        foregroundColor: "#ffffff",
      },
      {
        entity_id: "l3",
        length: 12.5,
        backgroundColor: "#00ff00",
        foregroundColor: "#ffffff",
      },
    ],
    arduino_configs: [
      {
        name: "Voltage Arduino",
        commPort: "COM5",
        baudRate: 115200,
        debounceUs: 5000,
        hardwareType: 0,
        digitalIds: [-1, -1, -1, -1],
        analogIds: [
          VOLTAGE_BASE,
          VOLTAGE_BASE + 1,
          VOLTAGE_BASE + 2,
          -1,
          -1,
          -1,
        ],
        normallyClosedLaneSensors: false,
        normallyClosedRelays: true,
        activeLowAnalogLeds: false,
        usePitsAsLaps: false,
        useLapsForSegments: true,
        ledStrings: null,
        ledLaneColorOverrides: null,
        lapPinPitBehavior: 3,
        voltageConfigs: { 0: 900, 1: 1023, 2: 1023 },
      },
    ],
  };

  test.beforeEach(async ({ page }) => {
    // The interface cards are taller than a laptop screen; a tall viewport
    // keeps the whole card on screen so the element screenshots are complete.
    await page.setViewportSize({ width: 1280, height: 2400 });
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);

    await page.route("**/api/tracks", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([voltageTrack]),
      });
    });
  });

  test("should display voltage divider configuration section with lanes independent", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t-voltage"),
    );

    const editor = page.locator("app-arduino-editor");
    const harness = new ArduinoEditorHarnessE2e(editor);

    await expect(editor).toBeVisible();
    await enterEditMode(page);

    if (!(await harness.isSectionExpanded("voltage"))) {
      await harness.toggleSection("voltage");
    }

    // Linked state checked visually

    await expect(editor.locator(".voltage-config-section")).toHaveScreenshot(
      "voltage-config-lanes-independent.png",
    );
  });

  test("should display linked state for all voltage lanes", async ({
    page,
  }) => {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t-voltage"),
    );

    const editor = page.locator("app-arduino-editor");
    const harness = new ArduinoEditorHarnessE2e(editor);

    await expect(editor).toBeVisible();
    await enterEditMode(page);

    if (!(await harness.isSectionExpanded("voltage"))) {
      await harness.toggleSection("voltage");
    }

    await harness.clickVoltageLink(0);
    // Linked state checked visually

    await expect(editor.locator(".voltage-config-section")).toHaveScreenshot(
      "voltage-config-lanes-linked.png",
    );
  });
});

test.describe("Arduino Editor Section Expander States", () => {
  test.beforeEach(async ({ page }) => {
    // The interface cards are taller than a laptop screen; a tall viewport
    // keeps the whole card on screen so the element screenshots are complete.
    await page.setViewportSize({ width: 1280, height: 2400 });
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);
  });

  async function openEditor(page: any) {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );
    const editor = page.locator("app-arduino-editor");
    await expect(editor).toBeVisible();
    await waitForBoardImage(page, editor);
    await enterEditMode(page);
    return editor;
  }

  test("should show all sections expanded by default", async ({ page }) => {
    const editor = await openEditor(page);
    const _harness = new ArduinoEditorHarnessE2e(editor);

    // Section expansion checked visually

    await expect(editor).toHaveScreenshot("arduino-editor-all-expanded.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should collapse main section when header is clicked", async ({
    page,
  }) => {
    const editor = await openEditor(page);
    const harness = new ArduinoEditorHarnessE2e(editor);

    await harness.toggleSection("main");
    // Expansion state checked visually

    await expect(editor).toHaveScreenshot("arduino-editor-main-collapsed.png", {
      maxDiffPixelRatio: 0.05,
    });
  });

  test("should collapse digital pins section when header is clicked", async ({
    page,
  }) => {
    const editor = await openEditor(page);
    const harness = new ArduinoEditorHarnessE2e(editor);

    await harness.toggleSection("digital");
    // Expansion state checked visually

    await expect(editor).toHaveScreenshot(
      "arduino-editor-digital-collapsed.png",
      { maxDiffPixelRatio: 0.05 },
    );
  });

  test("should collapse analog pins section when header is clicked", async ({
    page,
  }) => {
    const editor = await openEditor(page);
    const harness = new ArduinoEditorHarnessE2e(editor);

    await harness.toggleSection("analog");
    // Expansion state checked visually

    await expect(editor).toHaveScreenshot(
      "arduino-editor-analog-collapsed.png",
      { maxDiffPixelRatio: 0.05 },
    );
  });
});

test.describe("Arduino Editor Pin Behavior Dropdown Visuals", () => {
  const sendInterfaceStatusEvent = async (page: any, statusObj: any) => {
    const event = InterfaceEvent.create({ status: statusObj });
    const data = Array.from(InterfaceEvent.encode(event).finish());
    await page.evaluate((data: any) => {
      // @ts-ignore
      const sockets = (window.allMockSockets || []).filter(
        (s: any) => s.url && s.url.includes("interface-data"),
      );
      sockets.forEach((socket: any) => {
        const ev = new MessageEvent("message", {
          data: new Uint8Array(data).buffer,
        });
        socket.dispatchEvent(ev);
        if (socket.onmessage) socket.onmessage(ev);
      });
    }, data);
  };

  test.beforeEach(async ({ page }) => {
    // The interface cards are taller than a laptop screen; a tall viewport
    // keeps the whole card on screen so the element screenshots are complete.
    await page.setViewportSize({ width: 1280, height: 2400 });
    await TestSetupHelper.setupStandardMocks(page);
    await TestSetupHelper.disableAnimations(page);
  });

  async function openEditor(page: any) {
    await TestSetupHelper.waitForLocalization(
      page,
      "en",
      page.goto("/track-editor?id=t1"),
    );
    const editor = page.locator("app-arduino-editor");
    await expect(editor).toBeVisible();
    await waitForBoardImage(page, editor);
    await enterEditMode(page);
    return editor;
  }

  test("should show pin behavior dropdown with RGB LED enabled on modern firmware", async ({
    page,
  }) => {
    const editor = await openEditor(page);
    await sendInterfaceStatusEvent(page, {
      interfaceIndex: 0,
      status: InterfaceStatus.CONNECTED,
      supportsRgbLeds: true,
      version: "2.1.0.0",
    });

    // The pin-by-pin grid sits inside the Pin Layout expander.
    await editor.locator("#arduino-pin-layout-0 > .section-header").click();
    const trigger = editor.locator("#arduino-digital-selector-22");
    await trigger.click();

    const dropdown = editor.locator(".dropdown-menu").first();
    await expect(dropdown).toBeVisible();

    const othersHeader = dropdown.locator(".group-header", {
      hasText: "Others",
    });
    await othersHeader.click();

    const ledItem = dropdown.locator(".dropdown-item", {
      hasText: "LED RGB String",
    });
    await expect(ledItem).toBeVisible();

    await expect(dropdown).toHaveScreenshot(
      "arduino-editor-pin-dropdown-rgb-enabled.png",
    );
  });

  test("should show pin behavior dropdown with RGB LED disabled on legacy firmware", async ({
    page,
  }) => {
    const editor = await openEditor(page);
    await sendInterfaceStatusEvent(page, {
      interfaceIndex: 0,
      status: InterfaceStatus.CONNECTED,
      supportsRgbLeds: false,
      version: "1.0.0.15",
    });

    // The pin-by-pin grid sits inside the Pin Layout expander.
    await editor.locator("#arduino-pin-layout-0 > .section-header").click();
    const trigger = editor.locator("#arduino-digital-selector-22");
    await trigger.click();

    const dropdown = editor.locator(".dropdown-menu").first();
    await expect(dropdown).toBeVisible();

    const othersHeader = dropdown.locator(".group-header", {
      hasText: "Others",
    });
    await othersHeader.click();

    const ledItem = dropdown.locator(".dropdown-item", {
      hasText: "LED RGB String",
    });
    await expect(ledItem).toBeVisible();

    await expect(dropdown).toHaveScreenshot(
      "arduino-editor-pin-dropdown-rgb-disabled.png",
    );
  });
});
