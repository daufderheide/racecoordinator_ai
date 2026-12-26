import {
  AfterViewChecked,
  AfterViewInit,
  booleanAttribute,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  NgZone,
  OnDestroy,
} from "@angular/core";

export interface FitTextOptions {
  /** Minimum font size in pixels before falling back to wrapping or clipping. */
  minFontPx?: number;
  /** Minimum letter-spacing in pixels when shrinking tracked text. */
  minLetterSpacingPx?: number;
  /** Step size in pixels per shrink iteration. */
  stepPx?: number;
  /** Allow multi-line wrapping if text still overflows after reaching `minFontPx`. */
  allowWrap?: boolean;
}

/**
 * Shrinks an element's inline font size (and positive letter-spacing) until its
 * single-line content fits within `clientWidth` or reaches `minFontPx`.
 * Optionally enables multi-line wrapping at `minFontPx` instead of clipping.
 * Clears inline overrides first so short text stays at its stylesheet size.
 */
export function fitTextToWidth(
  el: HTMLElement,
  options: FitTextOptions = {},
): void {
  if (typeof window === "undefined" || el.clientWidth <= 0) {
    return;
  }

  const minFontPx = options.minFontPx ?? 8.5;
  const minLetterSpacingPx = options.minLetterSpacingPx ?? 0;
  const stepPx = options.stepPx ?? 0.5;

  el.style.fontSize = "";
  el.style.letterSpacing = "";
  el.style.whiteSpace = "";
  el.style.overflow = "";
  el.style.textOverflow = "";

  if (el.scrollWidth <= el.clientWidth + 1) {
    return;
  }

  const computed = window.getComputedStyle(el);
  const baseFontPx = parseFloat(computed.fontSize);
  if (!Number.isFinite(baseFontPx) || baseFontPx <= minFontPx) {
    return;
  }

  const parsedLs = parseFloat(computed.letterSpacing);
  const baseLetterSpacingPx = Number.isFinite(parsedLs) ? parsedLs : 0;
  const span = baseFontPx - minFontPx;

  let appliedFontPx = minFontPx;
  for (
    let size = baseFontPx - stepPx;
    size >= minFontPx - 0.001;
    size -= stepPx
  ) {
    const clamped = Math.max(minFontPx, Math.round(size * 100) / 100);
    el.style.fontSize = `${clamped}px`;
    if (baseLetterSpacingPx > minLetterSpacingPx && span > 0) {
      const ratio = (clamped - minFontPx) / span;
      const ls =
        Math.round(
          (minLetterSpacingPx +
            (baseLetterSpacingPx - minLetterSpacingPx) * ratio) *
            100,
        ) / 100;
      el.style.letterSpacing = `${ls}px`;
    }
    appliedFontPx = clamped;
    if (el.scrollWidth <= el.clientWidth + 1) {
      return;
    }
  }

  el.style.fontSize = `${appliedFontPx}px`;
  if (baseLetterSpacingPx > minLetterSpacingPx) {
    el.style.letterSpacing = `${minLetterSpacingPx}px`;
  }
  if (options.allowWrap) {
    el.style.whiteSpace = "normal";
    el.style.overflow = "visible";
    el.style.textOverflow = "clip";
  }
}

/**
 * Automatically shrinks single-line label/heading text down to `appFitTextMin`
 * when it overflows its container width, preventing avoidable truncation.
 */
@Directive({
  standalone: true,
  selector: "[appFitText]",
})
export class FitTextDirective
  implements AfterViewInit, AfterViewChecked, OnDestroy
{
  readonly enabled = input(true, {
    alias: "appFitText",
    transform: booleanAttribute,
  });
  readonly appFitTextMin = input(8.5);
  readonly appFitTextMinLetterSpacing = input(0);
  readonly appFitTextAllowWrap = input(false, { transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly ngZone = inject(NgZone);
  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;
  private rafId: number | null = null;
  private destroyed = false;
  private viewReady = false;
  private lastText = "";
  private lastParentWidth = -1;
  private lastFittedSelfWidth = -1;

  constructor() {
    effect(() => {
      const isEnabled = this.enabled();
      this.appFitTextMin();
      this.appFitTextMinLetterSpacing();
      this.appFitTextAllowWrap();
      if (!this.viewReady) {
        return;
      }
      if (!isEnabled) {
        this.resetInlineStyles();
        return;
      }
      this.invalidateCache();
      this.applyFit();
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    if (this.enabled()) {
      this.applyFit();
    }

    const host = this.el.nativeElement;
    this.ngZone.runOutsideAngular(() => {
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => this.scheduleFit());
        this.resizeObserver.observe(host);
        if (host.parentElement) {
          this.resizeObserver.observe(host.parentElement);
        }
      }

      if (typeof MutationObserver !== "undefined") {
        this.mutationObserver = new MutationObserver(() => this.scheduleFit());
        this.mutationObserver.observe(host, {
          characterData: true,
          childList: true,
          subtree: true,
        });
      }

      if (typeof document !== "undefined" && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (!this.destroyed && this.enabled()) {
            this.invalidateCache();
            this.scheduleFit();
          }
        });
      }
    });
  }

  ngAfterViewChecked(): void {
    if (this.viewReady && this.enabled()) {
      this.applyFit();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
  }

  private invalidateCache(): void {
    this.lastText = "";
    this.lastParentWidth = -1;
    this.lastFittedSelfWidth = -1;
  }

  private resetInlineStyles(): void {
    const host = this.el.nativeElement;
    host.style.fontSize = "";
    host.style.letterSpacing = "";
    host.style.whiteSpace = "";
    host.style.overflow = "";
    host.style.textOverflow = "";
    this.invalidateCache();
  }

  private scheduleFit(): void {
    if (this.destroyed || !this.enabled()) {
      return;
    }
    if (typeof requestAnimationFrame === "undefined") {
      this.applyFit();
      return;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.applyFit();
    });
  }

  private applyFit(): void {
    if (this.destroyed || !this.enabled()) {
      return;
    }
    const host = this.el.nativeElement;
    if (host.clientWidth <= 0) {
      return;
    }

    const text = (host.textContent ?? "").trim();
    const parentWidth = host.parentElement?.clientWidth ?? host.clientWidth;
    if (
      text === this.lastText &&
      parentWidth === this.lastParentWidth &&
      Math.abs(host.clientWidth - this.lastFittedSelfWidth) <= 1
    ) {
      return;
    }

    fitTextToWidth(host, {
      minFontPx: this.appFitTextMin(),
      minLetterSpacingPx: this.appFitTextMinLetterSpacing(),
      allowWrap: this.appFitTextAllowWrap(),
    });

    this.lastText = text;
    this.lastParentWidth = host.parentElement?.clientWidth ?? host.clientWidth;
    this.lastFittedSelfWidth = host.clientWidth;
  }
}
