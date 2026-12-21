import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
} from "@angular/core";
import { LayoutBackgroundConfig } from "@app/models/settings";
import {
  LayoutBackgroundDefaultVariant,
  resolveLayoutBackgroundAssetUrl,
  resolveLayoutBackgroundStyle,
} from "@app/utils/layout-background.utils";

const PRELOAD_CLASSES = [
  "rc-results-preload",
  "rc-layout-preload",
  "rc-raceday-preload",
];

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
      [class.is-image-pending]="isImagePending()"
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

      .layout-background-root.is-image-pending {
        opacity: 0;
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
  private static readonly decodedImageUrls = new Set<string>();

  /** Clears decoded-image cache so unit tests stay isolated. */
  static clearDecodedCache(): void {
    LayoutBackgroundComponent.decodedImageUrls.clear();
  }

  private static hasDocumentPreloadBacking(): boolean {
    if (typeof document === "undefined") {
      return false;
    }
    const list = document.documentElement?.classList;
    if (!list) {
      return false;
    }
    return PRELOAD_CLASSES.some((cls) => list.contains(cls));
  }

  background = input<LayoutBackgroundConfig | null | undefined>(undefined);
  purpose = input<string | null | undefined>(undefined);
  serverUrl = input<string | null | undefined>(undefined);
  defaultVariant = input<LayoutBackgroundDefaultVariant | null | undefined>(
    undefined,
  );
  showCheckerboardOnTransparent = input(false);

  private readonly decodedRevision = signal(0);

  protected readonly resolved = computed(() =>
    resolveLayoutBackgroundStyle(this.background(), {
      purpose: this.purpose(),
      serverUrl: this.serverUrl(),
      defaultVariant: this.defaultVariant(),
    }),
  );

  private readonly resolvedImageUrl = computed(() => {
    const bg = this.background();
    if ((bg?.mode || "default") !== "image") {
      return "";
    }
    return resolveLayoutBackgroundAssetUrl(bg?.imageUrl, this.serverUrl());
  });

  protected readonly isImagePending = computed(() => {
    this.decodedRevision();
    const url = this.resolvedImageUrl();
    if (
      !url ||
      typeof Image === "undefined" ||
      !LayoutBackgroundComponent.hasDocumentPreloadBacking()
    ) {
      return false;
    }
    return !LayoutBackgroundComponent.decodedImageUrls.has(url);
  });

  constructor() {
    effect((onCleanup) => {
      const url = this.resolvedImageUrl();
      if (
        !url ||
        typeof Image === "undefined" ||
        !LayoutBackgroundComponent.hasDocumentPreloadBacking() ||
        LayoutBackgroundComponent.decodedImageUrls.has(url)
      ) {
        return;
      }

      let cancelled = false;
      const markReady = () => {
        if (cancelled) return;
        LayoutBackgroundComponent.decodedImageUrls.add(url);
        this.decodedRevision.update((v) => v + 1);
      };

      const timer = setTimeout(markReady, 400);
      const img = new Image();
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(markReady, markReady);
        } else {
          markReady();
        }
      };
      img.onerror = markReady;
      img.src = url;

      if (img.complete && img.naturalWidth > 0) {
        if (typeof img.decode === "function") {
          img.decode().then(markReady, markReady);
        } else {
          markReady();
        }
      }

      onCleanup(() => {
        cancelled = true;
        clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
      });
    });
  }
}
