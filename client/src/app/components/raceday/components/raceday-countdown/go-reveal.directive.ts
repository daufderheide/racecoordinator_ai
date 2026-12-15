import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
} from "@angular/core";

/**
 * Shows its element at an exact moment on the page timeline (#1367).
 *
 * `goRevealAt` is a `performance.now()` time. The element starts hidden and a
 * Web Animation turns it visible at that moment. Opacity animations run on the
 * compositor, so the green lamps switch on time even when the page is busy
 * (a long render or a burst of race messages), which a timer can't promise.
 * 0 hides the element and cancels the animation.
 */
@Directive({
  selector: "[appGoReveal]",
  standalone: true,
})
export class GoRevealDirective implements OnDestroy {
  readonly goRevealAt = input<number>(0, { alias: "appGoReveal" });

  private readonly el = inject(ElementRef<HTMLElement>);
  private animation: Animation | null = null;

  constructor() {
    effect(() => this.arm(this.goRevealAt()));
  }

  ngOnDestroy(): void {
    this.cancel();
  }

  private arm(at: number): void {
    this.cancel();
    const el = this.el.nativeElement as HTMLElement;
    el.style.opacity = "0";
    if (!(at > 0) || typeof el.animate !== "function") return;
    const animation = el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 1,
      fill: "both",
    });
    // Start on the timeline at `at`, however late this code runs.
    animation.startTime = at;
    this.animation = animation;
  }

  private cancel(): void {
    this.animation?.cancel();
    this.animation = null;
  }
}
