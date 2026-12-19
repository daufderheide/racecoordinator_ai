import { ComponentHarness } from "@angular/cdk/testing";

import { DefaultRacedaySetupHarnessBase } from "./default-raceday-setup.harness.base";

export class DriverItemHarness extends ComponentHarness {
  static hostSelector = DefaultRacedaySetupHarnessBase.selectors.driverItem;
  protected getNameEl = this.locatorFor(
    DefaultRacedaySetupHarnessBase.selectors.driverName,
  );

  async getName(): Promise<string> {
    return await (await this.getNameEl()).text();
  }

  async isSelected(): Promise<boolean> {
    // On the Steps page, drivers in the race sit on a lane.
    return await (await this.host()).hasClass("rdl-lane");
  }
}

export class MenuDropdownHarness extends ComponentHarness {
  static hostSelector = DefaultRacedaySetupHarnessBase.selectors.menuDropdown;
  protected getItems = this.locatorForAll(
    DefaultRacedaySetupHarnessBase.selectors.menuDropdownItem,
  );

  async clickItemByText(text: string): Promise<void> {
    const items = await this.getItems();
    for (const item of items) {
      if ((await item.text()).includes(text)) {
        await item.click();
        return;
      }
    }
  }
}

export class DefaultRacedaySetupHarness
  extends ComponentHarness
  implements DefaultRacedaySetupHarnessBase
{
  static hostSelector = DefaultRacedaySetupHarnessBase.hostSelector;

  protected getDriverItems = this.locatorForAll(
    DefaultRacedaySetupHarnessBase.selectors.driverItem,
  );
  protected getRemoveAllBtn = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.removeAllBtn,
  );
  protected getAddAllBtn = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.addAllBtn,
  );
  protected getRandomizeBtn = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.randomizeBtn,
  );
  protected getViewRosterBtn = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.viewRosterBtn,
  );
  protected getStartBtn = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.startBtn,
  );
  protected getRaceCards = this.locatorForAll(
    DefaultRacedaySetupHarnessBase.selectors.raceCard,
  );
  protected getDropdownTrigger = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.dropdownTrigger,
  );
  protected getOptionsMenu = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.optionsMenu,
  );
  protected getFileMenu = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.fileMenu,
  );
  protected getConfigMenu = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.configMenu,
  );
  protected getHelpMenu = this.locatorForOptional(
    DefaultRacedaySetupHarnessBase.selectors.helpMenu,
  );

  // ... (clickAddAll/clickRandomize use driverActionBarBtn inside methods)

  // Existing methods for backward compatibility
  async clickDriverItem(): Promise<void> {
    const items = await this.getDriverItems();
    if (items.length > 0) {
      await items[0].click();
    }
  }

  async doubleClickDriverItem(): Promise<void> {
    const items = await this.getDriverItems();
    if (items.length > 0) {
      await items[0].dispatchEvent("dblclick");
    }
  }

  // Base methods implementation
  async clickRemoveAll(): Promise<void> {
    const btn = await this.getRemoveAllBtn();
    if (btn) await btn.click();
  }

  async clickAddAll(): Promise<void> {
    const btn = await this.getAddAllBtn();
    if (btn) {
      await btn.click();
      return;
    }
    const buttons = await this.locatorForAll(
      DefaultRacedaySetupHarnessBase.selectors.driverActionBarBtn,
    )();
    if (buttons.length > 1) await buttons[1].click();
  }

  async clickRandomize(): Promise<void> {
    const btn = await this.getRandomizeBtn();
    if (btn) {
      await btn.click();
      return;
    }
    const buttons = await this.locatorForAll(
      DefaultRacedaySetupHarnessBase.selectors.driverActionBarBtn,
    )();
    if (buttons.length > 3) await buttons[3].click();
  }

  async clickOpenRoster(): Promise<void> {
    const btn = await this.getViewRosterBtn();
    if (btn) {
      await btn.click();
      return;
    }
    const buttons = await this.locatorForAll(
      DefaultRacedaySetupHarnessBase.selectors.driverActionBarBtn,
    )();
    if (buttons.length > 0) await buttons[0].click();
  }

  async isStartEnabled(): Promise<boolean> {
    const btn = await this.getStartBtn();
    if (!btn) return false;
    return !(await btn.getProperty("disabled"));
  }

  async clickStart(): Promise<void> {
    const btn = await this.getStartBtn();
    if (btn) await btn.click();
  }

  async getUnselectedDriverCount(): Promise<number> {
    const drivers = await this.locatorForAll(DriverItemHarness)();
    let count = 0;
    for (const d of drivers) {
      if (!(await d.isSelected())) count++;
    }
    return count;
  }

  async getSelectedDriverCount(): Promise<number> {
    const drivers = await this.locatorForAll(DriverItemHarness)();
    let count = 0;
    for (const d of drivers) {
      if (await d.isSelected()) count++;
    }
    return count;
  }

  async getUnselectedDriverName(index: number): Promise<string> {
    const drivers = await this.locatorForAll(DriverItemHarness)();
    let unselectedCount = 0;
    for (const d of drivers) {
      if (!(await d.isSelected())) {
        if (unselectedCount === index) {
          return await d.getName();
        }
        unselectedCount++;
      }
    }
    return "";
  }

  async doubleClickUnselectedDriver(index: number): Promise<void> {
    const drivers = await this.locatorForAll(DriverItemHarness)();
    let unselectedCount = 0;
    for (const d of drivers) {
      if (!(await d.isSelected())) {
        if (unselectedCount === index) {
          const host = await d.host();
          await host.dispatchEvent("dblclick");
          return;
        }
        unselectedCount++;
      }
    }
  }

  async clickUnselectedDriver(index: number): Promise<void> {
    const drivers = await this.locatorForAll(DriverItemHarness)();
    let unselectedCount = 0;
    for (const d of drivers) {
      if (!(await d.isSelected())) {
        if (unselectedCount === index) {
          const host = await d.host();
          await host.click();
          return;
        }
        unselectedCount++;
      }
    }
  }

  async clickSelectedDriver(index: number): Promise<void> {
    const drivers = await this.locatorForAll(DriverItemHarness)();
    let selectedCount = 0;
    for (const d of drivers) {
      if (await d.isSelected()) {
        if (selectedCount === index) {
          const host = await d.host();
          await host.click();
          return;
        }
        selectedCount++;
      }
    }
  }

  async getRaceCardCount(): Promise<number> {
    return (await this.getRaceCards()).length;
  }

  async clickRaceDropdown(): Promise<void> {
    const trigger = await this.getDropdownTrigger();
    if (trigger) await trigger.click();
  }

  async selectSeason(_name: string): Promise<void> {
    const select = await this.locatorForOptional(
      DefaultRacedaySetupHarnessBase.selectors.seasonSelect,
    )();
    if (select) {
      await select.dispatchEvent("change");
    }
  }

  async openOptionsMenu(): Promise<void> {
    const menu = await this.getOptionsMenu();
    if (menu) await menu.click();
  }

  async clickOptionsMenuOptionByText(text: string): Promise<void> {
    const dropdowns = await this.locatorForAll(MenuDropdownHarness)();
    if (dropdowns.length > 0) {
      await dropdowns[0].clickItemByText(text);
    }
  }

  async openLocalizationSubMenu(): Promise<void> {
    const item = await this.locatorForOptional(
      '[data-testid="menu-item-localization"]',
    )();
    if (item) await item.click();
  }

  async openAutomaticUpdatesSubMenu(): Promise<void> {
    const item = await this.locatorForOptional(
      '[data-testid="menu-item-automatic-updates"]',
    )();
    if (item) await item.click();
  }

  async openFileMenu(): Promise<void> {
    const menu = await this.getFileMenu();
    if (menu) await menu.click();
  }

  async openConfigMenu(): Promise<void> {
    const menu = await this.getConfigMenu();
    if (menu) await menu.click();
  }

  async openHelpMenu(): Promise<void> {
    const menu = await this.getHelpMenu();
    if (menu) await menu.click();
  }

  async isMenuDropdownVisible(menuClass: string): Promise<boolean> {
    const dropdown = await this.locatorForOptional(
      `.${menuClass} .menu-dropdown`,
    )();
    return dropdown !== null;
  }
}
