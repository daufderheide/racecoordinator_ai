import { ComponentHarness } from "@angular/cdk/testing";

export class RacedayStatusBannerHarness extends ComponentHarness {
  static hostSelector = "app-raceday-status-banner";

  protected getBanner = this.locatorForOptional(".status-banner-widget");
  protected getMessage = this.locatorForOptional(".banner-message");
  protected getActionButton = this.locatorForOptional(".banner-action-btn");

  async isVisible(): Promise<boolean> {
    return (await this.getBanner()) !== null;
  }

  async getMessageText(): Promise<string | null> {
    const msg = await this.getMessage();
    return msg ? await msg.text() : null;
  }

  async clickAction(): Promise<void> {
    const btn = await this.getActionButton();
    if (btn) {
      await btn.click();
    }
  }
}
