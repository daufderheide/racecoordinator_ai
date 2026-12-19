import { Locator } from "@playwright/test";

import { DefaultRacedaySetupHarnessBase } from "./default-raceday-setup.harness.base";

export class DefaultRacedaySetupHarnessE2e implements DefaultRacedaySetupHarnessBase {
  constructor(private locator: Locator) {}

  private get base() {
    return DefaultRacedaySetupHarnessBase;
  }

  private get removeAllBtn() {
    return this.locator.locator(this.base.selectors.removeAllBtn);
  }
  private get addAllBtn() {
    return this.locator.locator(this.base.selectors.addAllBtn);
  }
  private get sortByRankingBtn() {
    return this.locator.locator(this.base.selectors.sortByRankingBtn);
  }

  private get randomizeBtn() {
    return this.locator.locator(this.base.selectors.randomizeBtn);
  }
  private get viewRosterBtn() {
    return this.locator.locator(this.base.selectors.viewRosterBtn);
  }
  private get startBtn() {
    return this.locator.locator(this.base.selectors.startBtn);
  }

  private get unselectedDrivers() {
    return this.locator.locator(this.base.selectors.poolDriver);
  }
  private get selectedDrivers() {
    return this.locator.locator(this.base.selectors.laneDriver);
  }
  private get raceCards() {
    return this.locator.locator(this.base.selectors.raceCard);
  }
  private get dropdownTrigger() {
    return this.locator.locator(this.base.selectors.dropdownTrigger);
  }
  private get optionsMenu() {
    return this.locator.locator(this.base.selectors.optionsMenu);
  }
  private get fileMenu() {
    return this.locator.locator(this.base.selectors.fileMenu);
  }
  private get configMenu() {
    return this.locator.locator(this.base.selectors.configMenu);
  }
  private get helpMenu() {
    return this.locator.locator(this.base.selectors.helpMenu);
  }
  private get dropdownMenu() {
    return this.locator.locator(`${this.base.selectors.menuDropdown}`);
  }
  private get localizationMenuItem() {
    return this.locator.locator('[data-testid="menu-item-localization"]');
  }
  private get localizationSubMenu() {
    return this.locator.locator('[data-testid="submenu-localization"]');
  }
  private get automaticUpdatesMenuItem() {
    return this.locator.locator('[data-testid="menu-item-automatic-updates"]');
  }
  private get automaticUpdatesSubMenu() {
    return this.locator.locator('[data-testid="submenu-automatic-updates"]');
  }

  async clickRemoveAll(): Promise<void> {
    await this.removeAllBtn.click();
  }

  async clickAddAll(): Promise<void> {
    await this.addAllBtn.click();
  }

  async clickRandomize(): Promise<void> {
    await this.randomizeBtn.click();
  }

  async clickSortByRanking(): Promise<void> {
    await this.sortByRankingBtn.click();
  }

  async clickOpenRoster(): Promise<void> {
    await this.viewRosterBtn.click();
  }

  async isStartEnabled(): Promise<boolean> {
    return await this.startBtn.isEnabled();
  }

  async clickStart(): Promise<void> {
    await this.startBtn.click();
  }

  async getUnselectedDriverCount(): Promise<number> {
    await this.unselectedDrivers.first().waitFor({ state: "attached" });
    return await this.unselectedDrivers.count();
  }

  async getSelectedDriverCount(): Promise<number> {
    await this.selectedDrivers.first().waitFor({ state: "attached" });
    return await this.selectedDrivers.count();
  }

  async getUnselectedDriverName(index: number): Promise<string> {
    const item = this.unselectedDrivers.nth(index);
    return await item.locator(this.base.selectors.driverName).innerText();
  }

  /** On the Steps page one tap adds a driver (a second would add the next). */
  async doubleClickUnselectedDriver(index: number): Promise<void> {
    await this.unselectedDrivers.nth(index).click();
  }

  async clickUnselectedDriver(index: number): Promise<void> {
    await this.unselectedDrivers.nth(index).click();
  }

  async clickSelectedDriver(index: number): Promise<void> {
    await this.selectedDrivers.nth(index).click();
  }

  async getRaceCardCount(): Promise<number> {
    await this.raceCards.first().waitFor({ state: "attached" });
    return await this.raceCards.count();
  }

  async clickRaceDropdown(): Promise<void> {
    await this.dropdownTrigger.click();
  }

  async selectSeason(name: string): Promise<void> {
    const select = this.locator.locator(this.base.selectors.seasonSelect);
    await select.waitFor({ state: "visible" });
    await select.locator(".custom-select-trigger").click();
    await select.locator(`.custom-select-option:has-text("${name}")`).click();
  }

  async openOptionsMenu(): Promise<void> {
    await this.optionsMenu.click();
  }

  async clickOptionsMenuOptionByText(text: string): Promise<void> {
    const item = this.dropdownMenu.locator(
      `${this.base.selectors.menuDropdownItem}:has-text("${text}")`,
    );
    await item.waitFor({ state: "visible" });
    await item.click();
  }

  async openLocalizationSubMenu(): Promise<void> {
    await this.localizationMenuItem.waitFor({ state: "visible" });
    await this.localizationMenuItem.click();
  }

  async openAutomaticUpdatesSubMenu(): Promise<void> {
    await this.automaticUpdatesMenuItem.waitFor({ state: "visible" });
    await this.automaticUpdatesMenuItem.click();
  }

  async openFileMenu(): Promise<void> {
    await this.fileMenu.click();
  }
  async openConfigMenu(): Promise<void> {
    await this.configMenu.click();
  }
  async openHelpMenu(): Promise<void> {
    await this.helpMenu.click();
  }

  async isMenuDropdownVisible(menuClass: string): Promise<boolean> {
    const dropdown = this.locator.locator(`.${menuClass} .menu-dropdown`);
    // Wait for it a bit if needed, or just check count/visibility
    return await dropdown.isVisible();
  }
}
