import { CommonModule } from "@angular/common";
import { Component, input, output } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

import { KitStepperComponent } from "./kit-stepper.component";

/**
 * Shared horizontal alignment, vertical alignment, and vertical pixel offset
 * controls used by KitFontConfigComponent and standalone alignment fields
 * (e.g. text-info line alignment).
 */
@Component({
  standalone: true,
  selector: "app-kit-alignment-config",
  imports: [CommonModule, TranslatePipe, KitStepperComponent],
  template: `
    <div class="kit-alignment-config">
      @if (showAlign()) {
        <div class="kit-row" data-part-row="align">
          <div class="kit-label">
            <span class="kit-label-text">{{
              alignLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg">
              @if (alignAuto()) {
                <button
                  type="button"
                  [attr.aria-pressed]="!alignment()"
                  (click)="alignmentChange.emit('')"
                >
                  {{ "UE_KIT_AUTO" | translate }}
                </button>
              }
              @for (a of alignValues(); track a) {
                <button
                  type="button"
                  [attr.data-align]="a"
                  [attr.aria-pressed]="alignment() === a"
                  [title]="alignTitleKey(a) | translate"
                  [attr.aria-label]="alignTitleKey(a) | translate"
                  (click)="alignmentChange.emit(a)"
                >
                  <span class="material-icons">{{ alignIcon(a) }}</span>
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (showHorizontalOffset()) {
        <div class="kit-row" data-part-row="horizontalOffset">
          <div class="kit-label">
            <span class="kit-label-text">{{
              horizontalOffsetLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [inputId]="horizontalOffsetInputId()"
              [value]="horizontalOffset()"
              [min]="horizontalOffsetMin()"
              [max]="horizontalOffsetMax()"
              [step]="horizontalOffsetStep()"
              unit="px"
              [ariaLabel]="horizontalOffsetLabelKey() | translate"
              (valueChange)="horizontalOffsetChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
      }

      @if (showVerticalAlign()) {
        <div class="kit-row" data-part-row="verticalAlign">
          <div class="kit-label">
            <span class="kit-label-text">{{
              verticalAlignLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg">
              @if (verticalAlignAuto()) {
                <button
                  type="button"
                  [attr.aria-pressed]="!verticalAlignment()"
                  (click)="verticalAlignmentChange.emit('')"
                >
                  {{ "UE_KIT_AUTO" | translate }}
                </button>
              }
              @for (v of verticalAlignValues(); track v) {
                <button
                  type="button"
                  [attr.data-vertical-align]="v"
                  [attr.aria-pressed]="verticalAlignment() === v"
                  [title]="verticalAlignTitleKey(v) | translate"
                  [attr.aria-label]="verticalAlignTitleKey(v) | translate"
                  (click)="verticalAlignmentChange.emit(v)"
                >
                  <span class="material-icons">{{ verticalAlignIcon(v) }}</span>
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (showVerticalOffset()) {
        <div class="kit-row" data-part-row="verticalOffset">
          <div class="kit-label">
            <span class="kit-label-text">{{
              verticalOffsetLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [inputId]="verticalOffsetInputId()"
              [value]="verticalOffset()"
              [min]="verticalOffsetMin()"
              [max]="verticalOffsetMax()"
              [step]="verticalOffsetStep()"
              unit="px"
              [ariaLabel]="verticalOffsetLabelKey() | translate"
              (valueChange)="verticalOffsetChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
      }
    </div>
  `,
})
export class KitAlignmentConfigComponent {
  showAlign = input<boolean>(false);
  alignment = input<string>("");
  alignAuto = input<boolean>(false);
  alignValues = input<readonly string[]>(["left", "center", "right"]);
  alignLabelKey = input<string>("UE_KIT_ALIGN");

  showHorizontalOffset = input<boolean>(false);
  horizontalOffset = input<number>(0);
  horizontalOffsetMin = input<number>(-200);
  horizontalOffsetMax = input<number>(200);
  horizontalOffsetStep = input<number>(1);
  horizontalOffsetInputId = input<string>("");
  horizontalOffsetLabelKey = input<string>("UE_KIT_HORIZONTAL_OFFSET");

  showVerticalAlign = input<boolean>(false);
  verticalAlignment = input<string>("");
  verticalAlignAuto = input<boolean>(false);
  verticalAlignValues = input<readonly string[]>(["top", "center", "bottom"]);
  verticalAlignLabelKey = input<string>("UE_KIT_VERTICAL_ALIGN");

  showVerticalOffset = input<boolean>(false);
  verticalOffset = input<number>(0);
  verticalOffsetMin = input<number>(-200);
  verticalOffsetMax = input<number>(200);
  verticalOffsetStep = input<number>(1);
  verticalOffsetInputId = input<string>("");
  verticalOffsetLabelKey = input<string>("UE_KIT_VERTICAL_OFFSET");

  alignmentChange = output<string>();
  horizontalOffsetChange = output<number>();
  verticalAlignmentChange = output<string>();
  verticalOffsetChange = output<number>();

  alignIcon(val: string): string {
    if (val === "left" || val === "start") return "format_align_left";
    if (val === "right" || val === "end") return "format_align_right";
    return "format_align_center";
  }

  alignTitleKey(val: string): string {
    if (val === "left" || val === "start") return "UE_KIT_ALIGN_LEFT";
    if (val === "right" || val === "end") return "UE_KIT_ALIGN_RIGHT";
    return "UE_KIT_ALIGN_CENTRE";
  }

  verticalAlignIcon(val: string): string {
    if (val === "top") return "align_vertical_top";
    if (val === "bottom") return "align_vertical_bottom";
    return "align_vertical_center";
  }

  verticalAlignTitleKey(val: string): string {
    if (val === "top") return "UE_KIT_ALIGN_TOP";
    if (val === "bottom") return "UE_KIT_ALIGN_BOTTOM";
    return "UE_KIT_ALIGN_MIDDLE";
  }
}
