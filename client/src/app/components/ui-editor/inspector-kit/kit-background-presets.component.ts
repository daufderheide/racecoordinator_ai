import { CommonModule } from "@angular/common";
import { Component, input } from "@angular/core";
import { InspectorContext } from "@app/components/ui-editor/inspector-kit/inspector-schema";
import { applyPresetToFormSettings } from "@app/components/ui-editor/inspector-schemas/layout-background-mapper";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  DEFAULT_RESULTS_BACKGROUND_IMAGE,
  LAYOUT_BACKGROUND_PRESETS,
  LayoutBackgroundPreset,
} from "@app/utils/layout-background.utils";

@Component({
  standalone: true,
  selector: "app-kit-background-presets",
  imports: [CommonModule, TranslatePipe],
  template: `
    <div class="kit-bg-presets">
      @for (preset of presets(); track preset.id) {
        <button
          type="button"
          class="kit-bg-preset"
          [class.active]="isPresetActive(preset)"
          [attr.data-preset]="preset.id"
          [title]="presetLabelKey(preset) | translate"
          (click)="selectPreset(preset)"
        >
          <span
            class="kit-bg-preset-swatch"
            [style.background]="presetPreview(preset)"
            [style.background-size]="
              preset.id === 'rc-classic' &&
              context()?.customUi &&
              isResultsPurpose()
                ? 'cover'
                : null
            "
          ></span>
          <span class="kit-bg-preset-name">{{
            presetLabelKey(preset) | translate
          }}</span>
        </button>
      }
    </div>
  `,
})
export class KitBackgroundPresetsComponent {
  settings = input.required<Record<string, any>>();
  widget = input<any>();
  context = input<InspectorContext>();
  notify = input<() => void>();

  readonly allPresets = LAYOUT_BACKGROUND_PRESETS;

  presets(): LayoutBackgroundPreset[] {
    return this.allPresets;
  }

  isResultsPurpose(): boolean {
    const json = this.context()?.customUi?.layoutJson;
    if (typeof json === "string") {
      return (
        json.includes('"heat-results"') ||
        json.includes('"race-results"') ||
        json.includes('"driver-results"')
      );
    }
    return false;
  }

  presetLabelKey(preset: LayoutBackgroundPreset): string {
    if (preset.id === "rc-classic" && this.isResultsPurpose()) {
      return "LE_BG_PRESET_RESULTS_DEFAULT";
    }
    return preset.labelKey;
  }

  presetPreview(preset: LayoutBackgroundPreset): string {
    if (preset.id === "rc-classic" && this.isResultsPurpose()) {
      return DEFAULT_RESULTS_BACKGROUND_IMAGE;
    }
    return preset.previewCss;
  }

  isPresetActive(preset: LayoutBackgroundPreset): boolean {
    const s = this.settings();
    if (!s) return false;
    const mode = s["mode"] || "default";
    if (preset.id === "rc-classic") {
      return (
        mode === "default" &&
        (s["effectPattern"] || "none") === "none" &&
        (s["effectBlur"] || 0) === 0 &&
        (s["effectVignetteIntensity"] || 0) === 0 &&
        !s["effectGlowPrimaryColor"] &&
        !s["effectGlowSecondaryColor"]
      );
    }
    if (preset.id === "transparent") {
      return mode === "solid" && s["color"] === "transparent";
    }
    if (preset.config.mode !== mode) return false;
    if (mode === "solid") {
      return s["color"] === preset.config.color;
    }
    return (
      s["gradientStartColor"] === preset.config.gradientStartColor &&
      (s["gradientCenterColor"] || "") ===
        (preset.config.gradientCenterColor || "") &&
      s["gradientEndColor"] === preset.config.gradientEndColor &&
      (s["effectPattern"] || "none") ===
        (preset.config.effects?.pattern || "none")
    );
  }

  selectPreset(preset: LayoutBackgroundPreset): void {
    const s = this.settings();
    if (!s) return;
    applyPresetToFormSettings(s, preset);
    this.notify()?.();
  }
}
