import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayPredictionTableHarness extends ComponentHarness {
  static hostSelector = "app-raceday-prediction-table";

  protected getRows = this.locatorForAll(".prediction-row");

  async getRowCount(): Promise<number> {
    return (await this.getRows()).length;
  }

  async selectRow(index: number): Promise<void> {
    const rows = await this.getRows();
    if (rows[index]) {
      await rows[index].click();
    }
  }
}
