import { CommonModule } from "@angular/common";
import { Component, inject, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { InspectorContext } from "@app/components/ui-editor/inspector-kit/inspector-schema";
import {
  getCustomUiDisplayNameKey,
  getThemeDisplayNameKey,
} from "@app/components/ui-editor/ui-editor-crud.helper";
import { sortCustomUisForDisplay } from "@app/components/ui-editor/ui-editor-custom-ui.helper";
import { sortThemesForDisplay } from "@app/components/ui-editor/ui-editor-theme.helper";
import { CustomUI } from "@app/models/custom-ui";
import {
  AbsoluteWidgetNode,
  BUILTIN_WINDOW_ACTIONS,
  BuiltinWindowAction,
  DEFAULT_WINDOWS_MENU_ITEMS,
  WindowsMenuItemConfig,
} from "@app/models/settings";
import { Theme } from "@app/models/theme";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { CustomUiService } from "@app/services/custom-ui.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";

const BUILTIN_WINDOW_ONLY_UI_IDS = new Set([
  "driver_station_ui_layout_rc_ai",
  "heat_results_ui_layout_rc_ai",
  "race_results_ui_layout_rc_ai",
  "season_results_ui_layout_rc_ai",
  "prediction_results_ui_layout_rc_ai",
  "elo_rankings_ui_layout_rc_ai",
  "driver_results_ui_layout_rc_ai",
]);

@Component({
  standalone: true,
  selector: "app-windows-menu-inspector",
  templateUrl: "./windows-menu-inspector.component.html",
  styleUrls: ["./windows-menu-inspector.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class WindowsMenuInspectorComponent {
  settings = input<Record<string, any>>({});
  widget = input<AbsoluteWidgetNode | null>(null);
  context = input<InspectorContext | null>(null);
  notify = input<() => void>(() => undefined);

  private customUiService = inject(CustomUiService, { optional: true });
  private themeService = inject(ThemeService, { optional: true });
  private translationService = inject(TranslationService, { optional: true });

  selectedItemToAdd = "";

  get items(): WindowsMenuItemConfig[] {
    const raw = this.settings()?.["windowsMenuItems"];
    if (Array.isArray(raw)) {
      return raw;
    }
    return DEFAULT_WINDOWS_MENU_ITEMS.map((item) => ({ ...item }));
  }

  get builtinWindowOptions(): { value: string; labelKey: string }[] {
    return BUILTIN_WINDOW_ACTIONS.map((action) => ({
      value: `builtin:${action}`,
      labelKey: this.getBuiltinLabelKey(action),
    }));
  }

  get availableLayouts(): CustomUI[] {
    const customUIs = (this.customUiService?.getCustomUIs?.() || []).filter(
      (ui) => !BUILTIN_WINDOW_ONLY_UI_IDS.has(ui.entity_id),
    );
    return sortCustomUisForDisplay(customUIs);
  }

  get availableThemes(): Theme[] {
    const themes = this.themeService?.getThemes?.() || [];
    return sortThemesForDisplay(themes);
  }

  private getBuiltinLabelKey(action?: BuiltinWindowAction): string {
    switch (action) {
      case "HEAT_RESULTS":
        return "RD_WIN_HEAT_RESULTS";
      case "RACE_RESULTS":
        return "RD_WIN_RACE_RESULTS";
      case "SEASON_RESULTS":
        return "RD_WIN_SEASON_RESULTS";
      case "PREDICTION_RESULTS":
        return "RD_WIN_PREDICTION_RESULTS";
      case "ELO_RANKINGS":
        return "RD_WIN_ELO_RANKINGS";
      case "DRIVERS_STATION":
        return "RD_MENU_DRIVERS_STATION";
      case "DRIVERS_VIEW":
        return "RD_MENU_DRIVERS_VIEW";
      default:
        return "";
    }
  }

  getDefaultLabelKey(item: WindowsMenuItemConfig): string {
    if (item.kind === "separator") {
      return "UE_INSPECTOR_WINDOWS_MENU_SEPARATOR";
    }
    if (item.kind === "layout" && item.layoutId) {
      const ui = (this.customUiService?.getCustomUIs?.() || []).find(
        (u) => u.entity_id === item.layoutId,
      );
      return ui
        ? getCustomUiDisplayNameKey(ui, this.translationService ?? undefined)
        : item.layoutId;
    }
    if (item.kind === "theme" && item.themeId) {
      const theme = this.availableThemes.find(
        (t) => t.entity_id === item.themeId,
      );
      return theme
        ? getThemeDisplayNameKey(theme, this.translationService ?? undefined)
        : item.themeId;
    }
    return this.getBuiltinLabelKey(item.action) || item.id;
  }

  getLayoutLabelKey(ui: CustomUI): string {
    return getCustomUiDisplayNameKey(ui, this.translationService ?? undefined);
  }

  getThemeLabelKey(theme: Theme): string {
    return getThemeDisplayNameKey(theme, this.translationService ?? undefined);
  }

  private commitItems(next: WindowsMenuItemConfig[]): void {
    const target = this.settings();
    if (target) {
      target["windowsMenuItems"] = next;
    }
    const w = this.widget();
    if (w) {
      if (!w.customSettings) w.customSettings = {};
      w.customSettings["windowsMenuItems"] = next;
    }
    this.notify()?.();
  }

  updateLabel(index: number, label: string): void {
    if (this.items[index]?.kind === "separator") return;
    const next = this.items.map((item, i) =>
      i === index ? { ...item, label } : { ...item },
    );
    this.commitItems(next);
  }

  moveItem(index: number, delta: -1 | 1): void {
    const list = this.items.map((item) => ({ ...item }));
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);
    this.commitItems(list);
  }

  addItem(): void {
    if (!this.selectedItemToAdd) return;
    const next = this.items.map((item) => ({ ...item }));
    const stamp = `${Date.now()}_${next.length}`;
    if (this.selectedItemToAdd === "separator") {
      next.push({
        id: `separator_${stamp}`,
        kind: "separator",
        visible: true,
      });
    } else if (this.selectedItemToAdd.startsWith("builtin:")) {
      const action = this.selectedItemToAdd.slice(
        "builtin:".length,
      ) as BuiltinWindowAction;
      next.push({
        id: `builtin_${action.toLowerCase()}_${stamp}`,
        kind: "builtin",
        action,
        visible: true,
      });
    } else if (this.selectedItemToAdd.startsWith("layout:")) {
      const layoutId = this.selectedItemToAdd.slice("layout:".length);
      next.push({
        id: `layout_${layoutId}_${stamp}`,
        kind: "layout",
        layoutId,
        label: "",
        visible: true,
      });
    } else if (this.selectedItemToAdd.startsWith("theme:")) {
      const themeId = this.selectedItemToAdd.slice("theme:".length);
      next.push({
        id: `theme_${themeId}_${stamp}`,
        kind: "theme",
        themeId,
        label: "",
        visible: true,
      });
    } else {
      return;
    }
    this.selectedItemToAdd = "";
    this.commitItems(next);
  }

  removeItem(index: number): void {
    if (!this.items[index]) return;
    const next = this.items
      .filter((_, i) => i !== index)
      .map((entry) => ({ ...entry }));
    this.commitItems(next);
  }

  resetToDefaults(): void {
    const target = this.settings();
    if (target) {
      delete target["windowsMenuItems"];
    }
    const w = this.widget();
    if (w?.customSettings) {
      delete w.customSettings["windowsMenuItems"];
    }
    this.notify()?.();
  }
}

@Component({
  standalone: true,
  selector: "app-windows-menu-part",
  imports: [WindowsMenuInspectorComponent],
  template: `
    <app-windows-menu-inspector
      [settings]="settings()"
      [widget]="widget()"
      [context]="context()"
      [notify]="notify()"
    ></app-windows-menu-inspector>
  `,
})
export class WindowsMenuPartComponent {
  settings = input<Record<string, any>>({});
  widget = input<any>(null);
  context = input<InspectorContext | null>(null);
  notify = input<() => void>(() => undefined);
}
