import { ComponentHarness } from "@angular/cdk/testing";

export class WindowsMenuInspectorHarness extends ComponentHarness {
  static hostSelector = "app-windows-menu-inspector";

  protected getResetButton = this.locatorForOptional(
    ".windows-menu-header .ghost-danger-btn",
  );
  protected getRows = this.locatorForAll(".windows-menu-row");

  async getRowCount(): Promise<number> {
    return (await this.getRows()).length;
  }

  async clickReset(): Promise<void> {
    const btn = await this.getResetButton();
    if (btn) {
      await btn.click();
    }
  }
}
