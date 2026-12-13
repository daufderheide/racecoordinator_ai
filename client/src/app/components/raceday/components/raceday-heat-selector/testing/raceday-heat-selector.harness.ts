import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayHeatSelectorHarness extends ComponentHarness {
  static hostSelector = "app-raceday-heat-selector";

  protected getNavButtons = this.locatorForAll(".ghost-icon-btn");
  protected getDropdown = this.locatorForOptional(
    ".heat-selector-dropdown app-custom-select",
  );

  async clickPrevious(): Promise<void> {
    const buttons = await this.getNavButtons();
    if (buttons[0]) {
      await buttons[0].click();
    }
  }

  async clickNext(): Promise<void> {
    const buttons = await this.getNavButtons();
    if (buttons[1]) {
      await buttons[1].click();
    }
  }

  async hasDropdown(): Promise<boolean> {
    return (await this.getDropdown()) !== null;
  }
}
