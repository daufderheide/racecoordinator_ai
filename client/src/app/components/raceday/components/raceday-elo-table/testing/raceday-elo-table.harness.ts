import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayEloTableHarness extends ComponentHarness {
  static hostSelector = "app-raceday-elo-table";

  protected getRows = this.locatorForAll(".elo-row");
  protected getSelectedRows = this.locatorForAll(".elo-row.is-selected");

  async getRowCount(): Promise<number> {
    return (await this.getRows()).length;
  }

  async selectRow(index: number): Promise<void> {
    const rows = await this.getRows();
    if (rows[index]) {
      await rows[index].click();
    }
  }

  async hasSelectedRow(): Promise<boolean> {
    return (await this.getSelectedRows()).length > 0;
  }
}
