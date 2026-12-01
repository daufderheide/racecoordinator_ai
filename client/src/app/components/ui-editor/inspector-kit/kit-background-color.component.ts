import { Component, input, output } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

import { KitColorComponent } from "./kit-color.component";
import { KitStepperComponent } from "./kit-stepper.component";

/**
 * Unified background colour + opacity picker shared across all widget
 * inspectors (matching the Label widget's Fill controls). Supports hex/rgba
 * colours, a direct "Transparent" option, theme-default reset, and 0–100%
 * opacity stepping.
 */
@Component({
  standalone: true,
  selector: "app-kit-background-color",
  imports: [TranslatePipe, KitColorComponent, KitStepperComponent],
  template: `
    <div class="kit-bg-color">
      <div class="kit-row">
        <div class="kit-label">
          <span class="kit-label-text">{{ labelKey() | translate }}</span>
        </div>
        <div class="kit-ctrl">
          <app-kit-color
            [value]="color()"
            [placeholder]="placeholder()"
            [inputId]="inputId()"
            [ariaLabel]="labelKey() | translate"
            [allowTransparent]="true"
            [emptyLabelKey]="emptyLabelKey()"
            (valueChange)="colorChange.emit($event)"
          ></app-kit-color>
        </div>
      </div>
      @if (showOpacityRow()) {
        <div class="kit-row">
          <div class="kit-label">
            <span class="kit-label-text">{{
              opacityLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [value]="opacity() ?? 100"
              [min]="0"
              [max]="100"
              [step]="5"
              unit="%"
              [inputId]="inputId() + '-opacity'"
              [ariaLabel]="opacityLabelKey() | translate"
              (valueChange)="opacityChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
      }
    </div>
  `,
})
export class KitBackgroundColorComponent {
  color = input<string | null | undefined>("");
  opacity = input<number | null | undefined>(100);
  labelKey = input("UE_INSPECTOR_BACKGROUND_COLOR");
  opacityLabelKey = input("UE_KIT_BG_OPACITY");
  placeholder = input("#000022");
  emptyLabelKey = input("UE_KIT_THEME_DEFAULT");
  inputId = input("kit-backgroundColor");
  showOpacity = input(true);

  colorChange = output<string>();
  opacityChange = output<number>();

  showOpacityRow(): boolean {
    if (!this.showOpacity()) return false;
    const c = this.color()?.trim().toLowerCase();
    return Boolean(c && c !== "transparent");
  }
}
