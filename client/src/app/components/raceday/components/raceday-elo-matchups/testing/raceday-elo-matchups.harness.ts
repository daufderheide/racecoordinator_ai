import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayEloMatchupsHarness extends ComponentHarness {
  static hostSelector = "app-raceday-elo-matchups";

  protected getDriverBadge = this.locatorForOptional(".matchups-driver-badge");
  protected getRows = this.locatorForAll(".matchups-table tbody tr");
  protected getEmptyState = this.locatorForOptional(".matchups-empty");

  async getSelectedDriverName(): Promise<string | null> {
    const badge = await this.getDriverBadge();
    return badge ? await badge.text() : null;
  }

  async getRowCount(): Promise<number> {
    return (await this.getRows()).length;
  }

  async getEmptyText(): Promise<string | null> {
    const empty = await this.getEmptyState();
    return empty ? await empty.text() : null;
  }
}
