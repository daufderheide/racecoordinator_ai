import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayEloFilterBarHarness extends ComponentHarness {
  static hostSelector = "app-raceday-elo-filter-bar";

  protected getScopeButtons = this.locatorForAll(".scope-btn");
  protected getViewSelect = this.locatorForOptional(
    ".elo-view-select app-custom-select",
  );

  async getScopeButtonCount(): Promise<number> {
    return (await this.getScopeButtons()).length;
  }

  async clickScope(index: number): Promise<void> {
    const buttons = await this.getScopeButtons();
    if (buttons[index]) {
      await buttons[index].click();
    }
  }

  async getActiveScopeIndex(): Promise<number> {
    const buttons = await this.getScopeButtons();
    for (let i = 0; i < buttons.length; i++) {
      if (await buttons[i].hasClass("active")) {
        return i;
      }
    }
    return -1;
  }

  async hasViewSelect(): Promise<boolean> {
    return (await this.getViewSelect()) !== null;
  }
}
