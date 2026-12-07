import { CommonModule } from "@angular/common";
import { Component, computed, inject, input, output } from "@angular/core";
import { MAX_WIDGET_FONT_SIZE } from "@app/components/ui-editor/ui-editor-constants";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { FontService } from "@app/services/font.service";

import { KitAlignmentConfigComponent } from "./kit-alignment-config.component";
import { KitColorComponent } from "./kit-color.component";
import { KitStepperComponent } from "./kit-stepper.component";

export type KitFontWeightMode =
  | "none"
  | "auto-regular-bold"
  | "bold-boolean"
  | "normal-bold-bolder";

export type KitFontItalicMode =
  | "none"
  | "auto-regular-italic"
  | "italic-boolean";

/**
 * Shared font/typography control group used by both schema-driven
 * InspectorForm text parts and bespoke inspectors (e.g. LaneColumnInspector).
 */
@Component({
  standalone: true,
  selector: "app-kit-font-config",
  imports: [
    CommonModule,
    TranslatePipe,
    KitAlignmentConfigComponent,
    KitColorComponent,
    KitStepperComponent,
  ],
  template: `
    <div class="kit-font-config">
      @if (showFont()) {
        <div class="kit-row" data-part-row="font">
          <div class="kit-label">
            <span class="kit-label-text">{{ fontLabelKey() | translate }}</span>
          </div>
          <div class="kit-ctrl">
            <select
              class="kit-select"
              [attr.id]="fontInputId() || null"
              [attr.aria-label]="
                fontAriaLabel() || (fontLabelKey() | translate)
              "
              (focus)="fontService.loadLocalFonts()"
              (change)="onFontSelect($event)"
            >
              <option value="" [selected]="!fontFamily()">
                {{ fontDefaultLabelKey() | translate }}
              </option>
              @if (isCustomFont()) {
                <option [value]="fontFamily()" selected>
                  {{ fontFamily() }}
                </option>
              }
              @for (font of fontService.availableFonts(); track font) {
                <option [value]="font" [selected]="fontFamily() === font">
                  {{ font }}
                </option>
              }
            </select>
          </div>
        </div>
      }

      @if (showSize()) {
        <div class="kit-row" data-part-row="size">
          <div class="kit-label">
            <span class="kit-label-text">{{ sizeLabelKey() | translate }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [value]="numericSize()"
              [min]="sizeMin()"
              [max]="sizeMax()"
              unit="px"
              [inputId]="sizeInputId()"
              [disabled]="sizeDisabled()"
              [ariaLabel]="sizeAriaLabel() || (sizeLabelKey() | translate)"
              (valueChange)="fontSizeChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
      }

      @if (showSizeRange()) {
        <div class="kit-row" data-part-row="minSize">
          <div class="kit-label" [title]="minSizeTitleKey() | translate">
            <span class="kit-label-text">{{
              minSizeLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [value]="minFontSize()"
              [min]="minSizeMin()"
              [max]="minSizeMax()"
              unit="px"
              [inputId]="minSizeInputId()"
              [ariaLabel]="minSizeTitleKey() | translate"
              (valueChange)="minFontSizeChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
        <div class="kit-row" data-part-row="maxSize">
          <div class="kit-label" [title]="maxSizeTitleKey() | translate">
            <span class="kit-label-text">{{
              maxSizeLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [value]="maxFontSize()"
              [min]="maxSizeMin()"
              [max]="maxSizeMax()"
              unit="px"
              [inputId]="maxSizeInputId()"
              [ariaLabel]="maxSizeTitleKey() | translate"
              (valueChange)="maxFontSizeChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
      }

      @if (showColor()) {
        <div class="kit-row" data-part-row="color">
          <div class="kit-label">
            <span class="kit-label-text">{{
              colorLabelKey() | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-color
              [value]="textColor()"
              [placeholder]="colorPlaceholder()"
              [inputId]="colorInputId()"
              [ariaLabel]="colorAriaLabel() || (colorLabelKey() | translate)"
              (valueChange)="textColorChange.emit($event)"
            ></app-kit-color>
          </div>
        </div>
      }

      @if (
        showAlign() ||
        showHorizontalOffset() ||
        showVerticalAlign() ||
        showVerticalOffset()
      ) {
        <app-kit-alignment-config
          [showAlign]="showAlign()"
          [alignment]="alignment()"
          [alignAuto]="alignAuto()"
          [alignValues]="alignValues()"
          [showHorizontalOffset]="showHorizontalOffset()"
          [horizontalOffset]="horizontalOffset()"
          [horizontalOffsetMin]="horizontalOffsetMin()"
          [horizontalOffsetMax]="horizontalOffsetMax()"
          [horizontalOffsetInputId]="horizontalOffsetInputId()"
          [showVerticalAlign]="showVerticalAlign()"
          [verticalAlignment]="verticalAlignment()"
          [verticalAlignAuto]="verticalAlignAuto()"
          [verticalAlignValues]="verticalAlignValues()"
          [showVerticalOffset]="showVerticalOffset()"
          [verticalOffset]="verticalOffset()"
          [verticalOffsetMin]="verticalOffsetMin()"
          [verticalOffsetMax]="verticalOffsetMax()"
          [verticalOffsetInputId]="verticalOffsetInputId()"
          (alignmentChange)="alignmentChange.emit($event)"
          (horizontalOffsetChange)="horizontalOffsetChange.emit($event)"
          (verticalAlignmentChange)="verticalAlignmentChange.emit($event)"
          (verticalOffsetChange)="verticalOffsetChange.emit($event)"
        ></app-kit-alignment-config>
      }

      @if (weightMode() === "auto-regular-bold") {
        <div class="kit-row" data-part-row="weight">
          <div class="kit-label">
            <span class="kit-label-text">{{
              "UE_KIT_WEIGHT" | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg">
              @for (
                o of [
                  { v: "", k: "UE_KIT_AUTO" },
                  { v: "normal", k: "UE_KIT_WEIGHT_REGULAR" },
                  { v: "bold", k: "UE_KIT_WEIGHT_BOLD" },
                ];
                track o.v
              ) {
                <button
                  type="button"
                  [attr.data-weight]="o.v || 'auto'"
                  [attr.aria-pressed]="(fontWeight() || '') === o.v"
                  (click)="fontWeightChange.emit(o.v)"
                  [title]="o.k | translate"
                  [attr.aria-label]="o.k | translate"
                >
                  @if (o.v) {
                    <span class="kit-sample-letter" [style.font-weight]="o.v"
                      >A</span
                    >
                  } @else {
                    {{ o.k | translate }}
                  }
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (weightMode() === "bold-boolean") {
        <div class="kit-row" data-part-row="weight">
          <div class="kit-label">
            <span class="kit-label-text">{{
              "UE_KIT_WEIGHT" | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg" [attr.id]="boldInputId() || null">
              @for (
                o of [
                  { v: false, w: "normal", k: "UE_KIT_WEIGHT_REGULAR" },
                  { v: true, w: "bold", k: "UE_KIT_WEIGHT_BOLD" },
                ];
                track o.w
              ) {
                <button
                  type="button"
                  [attr.data-weight]="o.w"
                  [attr.aria-pressed]="fontBold() === o.v"
                  (click)="fontBoldChange.emit(o.v)"
                  [title]="o.k | translate"
                  [attr.aria-label]="o.k | translate"
                >
                  <span class="kit-sample-letter" [style.font-weight]="o.w"
                    >A</span
                  >
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (weightMode() === "normal-bold-bolder") {
        <div class="kit-row" data-part-row="weight">
          <div class="kit-label">
            <span class="kit-label-text">{{
              "UE_KIT_WEIGHT" | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg">
              @for (
                o of [
                  {
                    v: "normal",
                    w: "normal",
                    k: "UE_INSPECTOR_FONT_WEIGHT_NORMAL",
                  },
                  { v: "bold", w: "bold", k: "UE_KIT_WEIGHT_BOLD" },
                  {
                    v: "bolder",
                    w: "900",
                    k: "UE_INSPECTOR_FONT_WEIGHT_BOLDER",
                  },
                ];
                track o.v
              ) {
                <button
                  type="button"
                  [attr.data-weight]="o.v"
                  [attr.aria-pressed]="(fontWeight() || 'bold') === o.v"
                  (click)="fontWeightChange.emit(o.v)"
                  [title]="o.k | translate"
                  [attr.aria-label]="o.k | translate"
                >
                  <span class="kit-sample-letter" [style.font-weight]="o.w"
                    >A</span
                  >
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (effectiveItalicMode() === "auto-regular-italic") {
        <div class="kit-row" data-part-row="italic">
          <div class="kit-label">
            <span class="kit-label-text">{{
              "UE_INSPECTOR_FONT_ITALIC" | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg" [attr.id]="italicInputId() || null">
              @for (
                o of [
                  { v: "", k: "UE_KIT_AUTO" },
                  { v: "normal", k: "UE_KIT_WEIGHT_REGULAR" },
                  { v: "italic", k: "UE_INSPECTOR_FONT_ITALIC" },
                ];
                track o.v
              ) {
                <button
                  type="button"
                  [attr.data-italic]="o.v || 'auto'"
                  [attr.aria-pressed]="(fontStyle() || '') === o.v"
                  (click)="fontStyleChange.emit(o.v)"
                  [title]="o.k | translate"
                  [attr.aria-label]="o.k | translate"
                >
                  @if (o.v) {
                    <span class="kit-sample-letter" [style.font-style]="o.v"
                      >A</span
                    >
                  } @else {
                    {{ o.k | translate }}
                  }
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (effectiveItalicMode() === "italic-boolean") {
        <div class="kit-row" data-part-row="italic">
          <div class="kit-label">
            <span class="kit-label-text">{{
              "UE_INSPECTOR_FONT_ITALIC" | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg" [attr.id]="italicInputId() || null">
              @for (
                o of [
                  { v: false, s: "normal", k: "UE_KIT_WEIGHT_REGULAR" },
                  { v: true, s: "italic", k: "UE_INSPECTOR_FONT_ITALIC" },
                ];
                track o.s
              ) {
                <button
                  type="button"
                  [attr.data-italic]="o.v"
                  [attr.aria-pressed]="fontItalic() === o.v"
                  (click)="fontItalicChange.emit(o.v)"
                  [title]="o.k | translate"
                  [attr.aria-label]="o.k | translate"
                >
                  <span class="kit-sample-letter" [style.font-style]="o.s"
                    >A</span
                  >
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (showSpacing()) {
        <div class="kit-row" data-part-row="spacing">
          <div class="kit-label">
            <span class="kit-label-text">{{
              "UE_KIT_LETTER_SPACING" | translate
            }}</span>
          </div>
          <div class="kit-ctrl">
            <app-kit-stepper
              [inputId]="spacingInputId()"
              [value]="letterSpacing()"
              [min]="spacingMin()"
              [max]="spacingMax()"
              unit="px"
              [ariaLabel]="'UE_KIT_LETTER_SPACING' | translate"
              (valueChange)="letterSpacingChange.emit($event)"
            ></app-kit-stepper>
          </div>
        </div>
      }

      @if (showCase()) {
        <div class="kit-row" data-part-row="case">
          <div class="kit-label">
            <span class="kit-label-text">{{ "UE_KIT_CASE" | translate }}</span>
          </div>
          <div class="kit-ctrl">
            <div class="kit-seg">
              @for (
                o of [
                  { v: "", k: "UE_KIT_AUTO" },
                  { v: "none", k: "UE_KIT_CASE_AS_TYPED" },
                  { v: "uppercase", k: "UE_KIT_CASE_UPPER" },
                ];
                track o.v
              ) {
                <button
                  type="button"
                  [attr.data-case]="o.v || 'auto'"
                  [attr.aria-pressed]="(textTransform() || '') === o.v"
                  (click)="textTransformChange.emit(o.v)"
                  [title]="o.k | translate"
                  [attr.aria-label]="o.k | translate"
                >
                  @if (o.v === "none") {
                    <span class="kit-sample-letter">Aa</span>
                  } @else if (o.v === "uppercase") {
                    <span class="kit-sample-letter">AA</span>
                  } @else {
                    {{ o.k | translate }}
                  }
                </button>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class KitFontConfigComponent {
  readonly fontService = inject(FontService);

  showFont = input<boolean>(true);
  fontFamily = input<string>("");
  fontLabelKey = input<string>("UE_KIT_FONT");
  fontDefaultLabelKey = input<string>("UE_KIT_THEME_FONT");
  fontInputId = input<string>("");
  fontAriaLabel = input<string>("");

  showSize = input<boolean>(true);
  fontSize = input<number | string>(14);
  sizeMin = input<number>(6);
  sizeMax = input<number>(MAX_WIDGET_FONT_SIZE);
  sizeLabelKey = input<string>("UE_KIT_SIZE");
  sizeInputId = input<string>("");
  sizeAriaLabel = input<string>("");
  sizeDisabled = input<boolean>(false);

  showSizeRange = input<boolean>(false);
  minFontSize = input<number>(0);
  maxFontSize = input<number>(60);
  minSizeMin = input<number>(0);
  minSizeMax = input<number>(MAX_WIDGET_FONT_SIZE);
  maxSizeMin = input<number>(0);
  maxSizeMax = input<number>(MAX_WIDGET_FONT_SIZE);
  minSizeLabelKey = input<string>("UE_KIT_MIN_SIZE");
  maxSizeLabelKey = input<string>("UE_KIT_MAX_SIZE");
  minSizeTitleKey = input<string>("UE_INSPECTOR_MIN_FONT_SIZE");
  maxSizeTitleKey = input<string>("UE_INSPECTOR_MAX_FONT_SIZE");
  minSizeInputId = input<string>("");
  maxSizeInputId = input<string>("");

  showColor = input<boolean>(true);
  textColor = input<string>("");
  colorPlaceholder = input<string>("#ffffff");
  colorLabelKey = input<string>("UE_KIT_COLOR");
  colorInputId = input<string>("");
  colorAriaLabel = input<string>("");

  showAlign = input<boolean>(false);
  alignment = input<string>("");
  alignAuto = input<boolean>(false);
  alignValues = input<readonly string[]>(["left", "center", "right"]);

  showHorizontalOffset = input<boolean>(false);
  horizontalOffset = input<number>(0);
  horizontalOffsetMin = input<number>(-200);
  horizontalOffsetMax = input<number>(200);
  horizontalOffsetInputId = input<string>("");

  showVerticalAlign = input<boolean>(false);
  verticalAlignment = input<string>("");
  verticalAlignAuto = input<boolean>(false);
  verticalAlignValues = input<readonly string[]>(["top", "center", "bottom"]);

  showVerticalOffset = input<boolean>(false);
  verticalOffset = input<number>(0);
  verticalOffsetMin = input<number>(-200);
  verticalOffsetMax = input<number>(200);
  verticalOffsetInputId = input<string>("");

  weightMode = input<KitFontWeightMode>("none");
  fontWeight = input<string>("");
  fontBold = input<boolean>(true);
  boldInputId = input<string>("");

  showItalic = input<boolean>(false);
  italicMode = input<KitFontItalicMode>("none");
  fontStyle = input<string>("");
  fontItalic = input<boolean>(false);
  italicInputId = input<string>("");

  showSpacing = input<boolean>(false);
  letterSpacing = input<number>(0);
  spacingMin = input<number>(0);
  spacingMax = input<number>(8);
  spacingInputId = input<string>("");

  showCase = input<boolean>(false);
  textTransform = input<string>("");

  fontFamilyChange = output<string>();
  fontSizeChange = output<number>();
  minFontSizeChange = output<number>();
  maxFontSizeChange = output<number>();
  textColorChange = output<string>();
  alignmentChange = output<string>();
  horizontalOffsetChange = output<number>();
  verticalAlignmentChange = output<string>();
  verticalOffsetChange = output<number>();
  fontWeightChange = output<string>();
  fontBoldChange = output<boolean>();
  fontStyleChange = output<string>();
  fontItalicChange = output<boolean>();
  letterSpacingChange = output<number>();
  textTransformChange = output<string>();

  effectiveItalicMode = computed<KitFontItalicMode>(() => {
    const mode = this.italicMode();
    if (mode !== "none") return mode;
    return this.showItalic() ? "italic-boolean" : "none";
  });

  numericSize(): number {
    const val = Number(this.fontSize());
    return Number.isFinite(val) ? val : 0;
  }

  isCustomFont(): boolean {
    const f = this.fontFamily();
    return Boolean(f && !this.fontService.availableFonts().includes(f));
  }

  onFontSelect(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.fontFamilyChange.emit(value);
  }
}
