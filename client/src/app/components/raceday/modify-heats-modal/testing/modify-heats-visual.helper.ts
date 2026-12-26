import { expect, Locator, Page } from "@playwright/test";
import { DefaultRacedayHarnessE2e } from "@app/components/raceday/testing/default-raceday.harness.e2e";
import { RaceState } from "@app/proto/antigravity";
import { TestSetupHelper } from "@app/testing/test-setup_helper";

import { ModifyHeatsModalHarnessE2e } from "./modify-heats-modal.harness.e2e";

export function buildLane(
  objectId: string,
  backgroundColor: string,
  foregroundColor: string,
  length = 10,
) {
  return { objectId, backgroundColor, foregroundColor, length };
}

export async function setupModifyHeatsMocks(page: Page): Promise<void> {
  await TestSetupHelper.setupStandardMocks(page);
  await TestSetupHelper.setupRaceWebSocketMocks(page);
  await TestSetupHelper.setupAssetMocks(page);
  await TestSetupHelper.disableAnimations(page);
  await page.setViewportSize({ width: 1600, height: 900 });
}

export async function openModifyHeatsModal(
  page: Page,
  raceData: Record<string, any>,
  locale: "en" | "fr" = "en",
): Promise<ModifyHeatsModalHarnessE2e> {
  if (locale !== "en") {
    await TestSetupHelper.setupSettings(page, { language: locale });
  }
  await TestSetupHelper.waitForLocalization(
    page,
    locale,
    page.goto("/default-raceday"),
  );
  await page.locator(".dashboard-wrapper").waitFor();
  await TestSetupHelper.mockRaceData(page, raceData);

  const racedayHarness = new DefaultRacedayHarnessE2e(
    page.locator(".dashboard-wrapper"),
  );
  const menuLabel = locale === "fr" ? "Contrôle de course" : "Race Control";
  const itemLabel = locale === "fr" ? "Modifier Manches" : "Modify Heats";
  await racedayHarness.clickMenuButton(menuLabel);
  await racedayHarness.clickMenuItem(itemLabel);

  const modal = page.locator("app-modify-heats-modal");
  await modal.waitFor();
  await TestSetupHelper.waitForLocalization(page, locale);
  const modalHarness = new ModifyHeatsModalHarnessE2e(modal);
  await modalHarness.waitForLoaderToBeHidden();
  await TestSetupHelper.disableAnimations(page);
  return modalHarness;
}

export async function captureClippedModalSection(
  page: Page,
  hideSelectors: string[],
  clipLocators: Locator[],
  snapshotName: string,
): Promise<void> {
  await TestSetupHelper.disableAnimations(page);
  await TestSetupHelper.blurActiveElement(page);
  await page.mouse.move(0, 0);
  await TestSetupHelper.hideElements(page, hideSelectors);
  const clip = await TestSetupHelper.getClipForLocators(page, clipLocators);
  await expect(page).toHaveScreenshot(snapshotName, {
    clip,
    animations: "disabled",
  });
}

export function buildInitialModifyHeatsRaceData(): Record<string, any> {
  return {
    race: {
      race: {
        model: { entityId: "r1" },
        name: "Screendiff Race",
        track: {
          model: { entityId: "t1" },
          name: "Test Track",
          lanes: [
            buildLane("l1", "#ff0000", "#ffffff"),
            buildLane("l2", "#00ff00", "#000000"),
            buildLane("l3", "#0000ff", "#ffffff"),
            buildLane("l4", "#ffff00", "#000000"),
          ],
        },
      },
      drivers: [
        {
          objectId: "rp1",
          seed: 1,
          driver: { model: { entityId: "d3" }, name: "Charlie" },
        },
        {
          objectId: "rp2",
          seed: 2,
          driver: { model: { entityId: "d4" }, name: "Dave" },
        },
      ],
      heats: [
        {
          objectId: "h1",
          heatNumber: 1,
          heatDrivers: [
            { objectId: "hd1", driverId: "rp1", driver: { objectId: "rp1" } },
            { objectId: "hd2", driverId: "rp2", driver: { objectId: "rp2" } },
          ],
        },
        {
          objectId: "h2",
          heatNumber: 2,
          heatDrivers: [],
        },
      ],
      currentHeat: { objectId: "h1", heatNumber: 1 },
      state: RaceState.NOT_STARTED,
    },
  };
}
