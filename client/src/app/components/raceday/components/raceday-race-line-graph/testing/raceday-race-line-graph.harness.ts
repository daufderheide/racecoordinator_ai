import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayRaceLineGraphHarness extends ComponentHarness {
  static hostSelector = "app-raceday-race-line-graph";

  protected getTitle = this.locatorForOptional(".graph-title");
  protected getLegendPills = this.locatorForAll(".legend-pill");
  protected getSvg = this.locatorForOptional(".graph-svg");

  async getTitleText(): Promise<string | null> {
    const title = await this.getTitle();
    return title ? await title.text() : null;
  }

  async getLegendCount(): Promise<number> {
    return (await this.getLegendPills()).length;
  }

  async toggleSeries(index: number): Promise<void> {
    const pills = await this.getLegendPills();
    if (pills[index]) {
      await pills[index].click();
    }
  }

  async hasSvg(): Promise<boolean> {
    return (await this.getSvg()) !== null;
  }
}
