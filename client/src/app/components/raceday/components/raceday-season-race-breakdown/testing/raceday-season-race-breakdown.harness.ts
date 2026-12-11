import { ComponentHarness } from "@angular/cdk/testing";

export class RacedaySeasonRaceBreakdownHarness extends ComponentHarness {
  static hostSelector = "app-raceday-season-race-breakdown";

  protected getRaceToggles = this.locatorForAll(".breakdown-race-toggle");
  protected getTables = this.locatorForAll(".breakdown-table");

  async getRaceCount(): Promise<number> {
    return (await this.getRaceToggles()).length;
  }

  async toggleRace(index: number): Promise<void> {
    const toggles = await this.getRaceToggles();
    if (toggles[index]) {
      await toggles[index].click();
    }
  }

  async getExpandedTableCount(): Promise<number> {
    return (await this.getTables()).length;
  }
}
