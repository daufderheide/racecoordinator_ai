import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayEloHistoryGraphHarness extends ComponentHarness {
  static hostSelector = "app-raceday-elo-history-graph-widget";

  protected getGraph = this.locatorForOptional("app-elo-history-graph");
  protected getEmptyState = this.locatorForOptional(".elo-history-empty");

  async hasGraph(): Promise<boolean> {
    return (await this.getGraph()) !== null;
  }

  async getEmptyText(): Promise<string | null> {
    const empty = await this.getEmptyState();
    return empty ? await empty.text() : null;
  }
}
