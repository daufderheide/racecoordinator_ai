import {
  formSettingsToLayoutBackground,
  layoutBackgroundToFormSettings,
} from "@app/components/ui-editor/inspector-schemas/layout-background-mapper";
import { CustomUI } from "@app/models/custom-ui";
import { LayoutConfig } from "@app/models/settings";

import {
  parseLayoutConfig,
  saveLayoutConfig,
} from "./layout-editor-actions.helper";

export class LayoutBackgroundEditorController {
  private cachedWidget: any = null;
  private cachedId: string | null = null;
  private cachedJson: string | null = null;

  getWidget(editingLayout: CustomUI | null): any {
    const id = editingLayout?.entity_id || "__layout__";
    const bg = editingLayout
      ? parseLayoutConfig(editingLayout)?.background
      : undefined;
    const bgJson = JSON.stringify(bg || null);
    if (
      this.cachedWidget &&
      this.cachedId === id &&
      this.cachedJson === bgJson
    ) {
      return this.cachedWidget;
    }
    this.cachedId = id;
    this.cachedJson = bgJson;
    this.cachedWidget = {
      id: `__layout_background__${id}`,
      widgetType: "layout-background",
      customSettings: layoutBackgroundToFormSettings(bg),
    };
    return this.cachedWidget;
  }

  applyChange(
    editingLayout: CustomUI | null,
    targetWidget: any,
    syncPreview: (layout: LayoutConfig) => void,
  ): void {
    if (!editingLayout) return;
    const layout = parseLayoutConfig(editingLayout);
    const nextBg = formSettingsToLayoutBackground(targetWidget?.customSettings);
    if (nextBg) {
      layout.background = nextBg;
    } else {
      delete layout.background;
    }
    this.cachedJson = JSON.stringify(nextBg || null);
    saveLayoutConfig(editingLayout, layout);
    syncPreview(layout);
  }
}
