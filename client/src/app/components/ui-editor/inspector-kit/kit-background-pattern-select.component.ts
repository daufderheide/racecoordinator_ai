import { Component, input } from "@angular/core";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { InspectorContext } from "@app/components/ui-editor/inspector-kit/inspector-schema";
import { LayoutBackgroundPattern } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";

const PATTERN_OPTIONS: {
  value: LayoutBackgroundPattern;
  labelKey: string;
}[] = [
  { value: "none", labelKey: "LE_BG_PATTERN_NONE" },
  { value: "grid", labelKey: "LE_BG_PATTERN_GRID" },
  { value: "carbon", labelKey: "LE_BG_PATTERN_CARBON" },
  { value: "stripes", labelKey: "LE_BG_PATTERN_STRIPES" },
  { value: "checkered", labelKey: "LE_BG_PATTERN_CHECKERED" },
  { value: "dots", labelKey: "LE_BG_PATTERN_DOTS" },
  { value: "scanlines", labelKey: "LE_BG_PATTERN_SCANLINES" },
];

@Component({
  standalone: true,
  selector: "app-kit-background-pattern-select",
  imports: [CustomOptionComponent, CustomSelectComponent, TranslatePipe],
  template: `
    <div class="kit-row">
      <div class="kit-label">
        <span class="kit-label-text">{{
          "LE_BG_EFFECT_PATTERN" | translate
        }}</span>
      </div>
      <div class="kit-ctrl">
        <app-custom-select
          id="kit-effectPattern"
          [value]="settings()['effectPattern'] || 'none'"
          (change)="onPatternChange($event)"
        >
          @for (opt of patternOptions; track opt.value) {
            <app-custom-option [value]="opt.value">
              {{ opt.labelKey | translate }}
            </app-custom-option>
          }
        </app-custom-select>
      </div>
    </div>
  `,
})
export class KitBackgroundPatternSelectComponent {
  settings = input.required<Record<string, any>>();
  widget = input<any>();
  context = input<InspectorContext>();
  notify = input<() => void>();

  readonly patternOptions = PATTERN_OPTIONS;

  onPatternChange(value: string): void {
    const s = this.settings();
    if (!s) return;
    s["effectPattern"] = value || "none";
    this.notify()?.();
  }
}
