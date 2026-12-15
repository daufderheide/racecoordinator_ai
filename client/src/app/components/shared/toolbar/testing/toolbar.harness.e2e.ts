import { Locator } from "@playwright/test";

import { ToolbarHarnessBase } from "./toolbar.harness.base";

export class ToolbarHarnessE2e implements ToolbarHarnessBase {
  constructor(private locator: Locator) {}

  private get base() {
    return ToolbarHarnessBase;
  }

  private get undoButton() {
    return this.locator.locator(this.base.selectors.undo);
  }
  private get redoButton() {
    return this.locator.locator(this.base.selectors.redo);
  }
  private get editButton() {
    return this.locator.locator(this.base.selectors.edit);
  }
  private get helpButton() {
    return this.locator.locator(this.base.selectors.help);
  }
  private get deleteButton() {
    return this.locator.locator(this.base.selectors.delete);
  }
  private get analyticsButton() {
    return this.locator.locator(this.base.selectors.analytics);
  }
  private get reportBugButton() {
    return this.locator.locator(this.base.selectors.reportBug);
  }
  private get addButton() {
    return this.locator.locator(this.base.selectors.add);
  }

  async isUndoVisible(): Promise<boolean> {
    return await this.undoButton.isVisible();
  }
  async isRedoVisible(): Promise<boolean> {
    return await this.redoButton.isVisible();
  }
  async isEditVisible(): Promise<boolean> {
    return await this.editButton.isVisible();
  }
  async isHelpVisible(): Promise<boolean> {
    return await this.helpButton.isVisible();
  }
  async isDeleteVisible(): Promise<boolean> {
    return await this.deleteButton.isVisible();
  }
  async isAnalyticsVisible(): Promise<boolean> {
    return await this.analyticsButton.isVisible();
  }
  async isReportBugVisible(): Promise<boolean> {
    return await this.reportBugButton.isVisible();
  }
  async isAddVisible(): Promise<boolean> {
    return await this.addButton.isVisible();
  }

  async isUndoDisabled(): Promise<boolean> {
    return await this.undoButton.isDisabled();
  }
  async isRedoDisabled(): Promise<boolean> {
    return await this.redoButton.isDisabled();
  }
  async isEditDisabled(): Promise<boolean> {
    return await this.editButton.isDisabled();
  }
  async isDeleteDisabled(): Promise<boolean> {
    return await this.deleteButton.isDisabled();
  }
  async isAddDisabled(): Promise<boolean> {
    return await this.addButton.isDisabled();
  }

  async clickUndo(): Promise<void> {
    await this.undoButton.click();
  }
  async clickRedo(): Promise<void> {
    await this.redoButton.click();
  }
  async clickEdit(): Promise<void> {
    await this.editButton.click();
  }
  async clickHelp(): Promise<void> {
    await this.helpButton.click();
  }
  async clickDelete(): Promise<void> {
    return await this.deleteButton.click();
  }
  async clickAnalytics(): Promise<void> {
    await this.analyticsButton.click();
  }
  async clickReportBug(): Promise<void> {
    await this.reportBugButton.click();
  }
  async clickAdd(): Promise<void> {
    await this.addButton.click();
  }

  /**
   * Hover over the help button (Playwright specific for visual testing)
   */
  async hoverHelp(): Promise<void> {
    await this.helpButton.hover();
  }

  /**
   * Hover over the delete button (Playwright specific for visual testing)
   */
  async hoverDelete(): Promise<void> {
    await this.deleteButton.hover();
  }
}
