import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayLapBarChartHarness extends ComponentHarness {
  static hostSelector = "app-raceday-lap-bar-chart";

  protected getTitle = this.locatorForOptional(".bar-title");
  protected getBars = this.locatorForAll(".lap-bar-rect");

  async getTitleText(): Promise<string | null> {
    const title = await this.getTitle();
    return title ? await title.text() : null;
  }

  async getBarCount(): Promise<number> {
    return (await this.getBars()).length;
  }
}
