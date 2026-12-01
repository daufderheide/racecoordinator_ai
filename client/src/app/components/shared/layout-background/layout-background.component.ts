import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import {
  LayoutBackgroundConfig,
  ResultsLayoutPurpose,
} from "@app/models/settings";
import {
  LayoutBackgroundDefaultVariant,
  resolveLayoutBackgroundStyle,
} from "@app/utils/layout-background.utils";

@Component({
  selector: "app-layout-background",
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="layout-background-root"
      [class.is-transparent-preview]="
        showCheckerboardOnTransparent() && resolved().isTransparent
      "
      [style.background-color]="resolved().hostBackgroundColor"
      aria-hidden="true"
    >
      <div
        class="layout-bg-layer layout-bg-base"
        [ngStyle]="resolved().baseStyle"
      ></div>
      @if (resolved().tintStyle; as tint) {
        <div class="layout-bg-layer layout-bg-tint" [ngStyle]="tint"></div>
      }
      @if (resolved().glowStyle; as glow) {
        <div class="layout-bg-layer layout-bg-glow" [ngStyle]="glow"></div>
      }
      @if (resolved().patternStyle; as pattern) {
        <div
          class="layout-bg-layer layout-bg-pattern"
          [ngStyle]="pattern"
        ></div>
      }
      @if (resolved().vignetteStyle; as vignette) {
        <div
          class="layout-bg-layer layout-bg-vignette"
          [ngStyle]="vignette"
        ></div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        overflow: hidden;
      }

      .layout-background-root {
        position: absolute;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }

      .layout-background-root.is-transparent-preview {
        background-image: repeating-conic-gradient(
          #1e293b 0% 25%,
          #0f172a 0% 50%
        );
        background-size: 24px 24px;
      }

      .layout-bg-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
    `,
  ],
})
export class LayoutBackgroundComponent {
  background = input<LayoutBackgroundConfig | null | undefined>(undefined);
  purpose = input<ResultsLayoutPurpose | null | undefined>(undefined);
  serverUrl = input<string | null | undefined>(undefined);
  defaultVariant = input<LayoutBackgroundDefaultVariant | null | undefined>(
    undefined,
  );
  showCheckerboardOnTransparent = input(false);

  protected readonly resolved = computed(() =>
    resolveLayoutBackgroundStyle(this.background(), {
      purpose: this.purpose(),
      serverUrl: this.serverUrl(),
      defaultVariant: this.defaultVariant(),
    }),
  );
}
