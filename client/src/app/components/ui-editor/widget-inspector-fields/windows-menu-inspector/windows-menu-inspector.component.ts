import { CommonModule } from "@angular/common";
import { Component, inject, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { InspectorContext } from "@app/components/ui-editor/inspector-kit/inspector-schema";
import { getThemeDisplayNameKey } from "@app/components/ui-editor/ui-editor-crud.helper";
import { sortThemesForDisplay } from "@app/components/ui-editor/ui-editor-theme.helper";
import {
  AbsoluteWidgetNode,
  DEFAULT_WINDOWS_MENU_ITEMS,
  WindowsMenuItemConfig,
} from "@app/models/settings";
import { Theme } from "@app/models/theme";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";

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

  private themeService = inject(ThemeService, { optional: true });
  private translationService = inject(TranslationService, { optional: true });

  selectedThemeToAdd = "";

  get items(): WindowsMenuItemConfig[] {
    const raw = this.settings()?.["windowsMenuItems"];
    if (Array.isArray(raw) && raw.length > 0) {
      return raw;
    }
    return DEFAULT_WINDOWS_MENU_ITEMS.map((item) => ({ ...item }));
  }

  get availableThemes(): Theme[] {
    const themes = this.themeService?.getThemes?.() || [];
    return sortThemesForDisplay(themes);
  }

  getDefaultLabelKey(item: WindowsMenuItemConfig): string {
    if (item.kind === "theme" && item.themeId) {
      const theme = this.availableThemes.find(
        (t) => t.entity_id === item.themeId,
      );
      return theme
        ? getThemeDisplayNameKey(theme, this.translationService ?? undefined)
        : item.themeId;
    }
    switch (item.action) {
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
      case "THEMES":
        return "RD_MENU_THEMES";
      default:
        return item.id;
    }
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

  toggleVisible(index: number): void {
    const next = this.items.map((item, i) =>
      i === index ? { ...item, visible: item.visible === false } : { ...item },
    );
    this.commitItems(next);
  }

  updateLabel(index: number, label: string): void {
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

  addThemeItem(): void {
    if (!this.selectedThemeToAdd) return;
    const next = this.items.map((item) => ({ ...item }));
    next.push({
      id: `theme_${this.selectedThemeToAdd}_${Date.now()}`,
      kind: "theme",
      themeId: this.selectedThemeToAdd,
      label: "",
      visible: true,
    });
    this.selectedThemeToAdd = "";
    this.commitItems(next);
  }

  removeItem(index: number): void {
    const item = this.items[index];
    if (!item || item.kind !== "theme") return;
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
