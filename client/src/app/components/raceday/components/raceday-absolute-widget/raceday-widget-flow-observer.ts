import { NgZone } from "@angular/core";

export class RacedayWidgetFlowObserver {
  private resizeObserver?: ResizeObserver;
  private observedEl?: HTMLElement;
  private observedChild?: Element | null;
  private observedInner?: Element | null;
  private lastReportedHeight = -1;
  private pendingMicrotask = false;
  private latestRecordedHeight?: number | null;
  private latestEnabled = false;
  private latestWidgetId = "";
  private latestOnHeightChange?: (id: string, height: number) => void;

  sync(
    enabled: boolean,
    el: HTMLElement | undefined,
    widgetId: string,
    onHeightChange?: (id: string, height: number) => void,
    ngZone?: NgZone,
    recordedHeight?: number | null,
  ): void {
    if (!enabled) {
      this.teardown();
      return;
    }
    if (!el) return;
    this.latestEnabled = enabled;
    this.latestWidgetId = widgetId;
    this.latestOnHeightChange = onHeightChange;
    this.latestRecordedHeight = recordedHeight;

    const childEl = el.firstElementChild;
    const innerEl = childEl?.firstElementChild ?? null;
    if (
      this.observedEl !== el ||
      this.observedChild !== childEl ||
      this.observedInner !== innerEl
    ) {
      this.teardown();
      this.observedEl = el;
      this.observedChild = childEl;
      this.observedInner = innerEl;
      this.latestEnabled = enabled;
      this.latestWidgetId = widgetId;
      this.latestOnHeightChange = onHeightChange;
      this.latestRecordedHeight = recordedHeight;
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => {
          const report = () => this.measureAndReport();
          if (ngZone) {
            ngZone.run(report);
          } else {
            report();
          }
        });
        this.resizeObserver.observe(el);
        if (childEl) {
          this.resizeObserver.observe(childEl);
        }
        if (innerEl) {
          this.resizeObserver.observe(innerEl);
        }
      }
      this.scheduleMeasure();
    } else if (
      recordedHeight === null ||
      (recordedHeight !== undefined &&
        recordedHeight !== this.lastReportedHeight)
    ) {
      this.scheduleMeasure();
    }
  }

  teardown(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
    this.observedEl = undefined;
    this.observedChild = undefined;
    this.observedInner = undefined;
    this.lastReportedHeight = -1;
    this.pendingMicrotask = false;
    this.latestEnabled = false;
    this.latestRecordedHeight = undefined;
    this.latestOnHeightChange = undefined;
  }

  private scheduleMeasure(): void {
    if (this.pendingMicrotask) {
      return;
    }
    this.pendingMicrotask = true;
    Promise.resolve().then(() => {
      this.pendingMicrotask = false;
      this.measureAndReport();
    });
  }

  private measureAndReport(): void {
    const el = this.observedEl;
    if (!this.latestEnabled || !el) return;
    const child = el.firstElementChild as HTMLElement | null;
    const inner = child?.firstElementChild as HTMLElement | null;
    const childHeight = child
      ? Math.max(child.offsetHeight || 0, child.scrollHeight || 0)
      : 0;
    const innerHeight = inner
      ? Math.max(inner.offsetHeight || 0, inner.scrollHeight || 0)
      : 0;
    const wrapper = el.parentElement as HTMLElement | null;
    const borderOverhead = wrapper
      ? Math.max(0, (wrapper.offsetHeight || 0) - (wrapper.clientHeight || 0))
      : 0;
    const height = Math.ceil(
      Math.max(
        el.offsetHeight || 0,
        el.scrollHeight || 0,
        childHeight,
        innerHeight,
      ) + borderOverhead,
    );
    const recordedHeight = this.latestRecordedHeight;
    const matchesRecorded =
      recordedHeight === null
        ? false
        : recordedHeight === undefined
          ? height === this.lastReportedHeight
          : height === this.lastReportedHeight && height === recordedHeight;
    if (height <= 0 || matchesRecorded) {
      return;
    }
    this.lastReportedHeight = height;
    this.latestRecordedHeight = height;
    this.latestOnHeightChange?.(this.latestWidgetId, height);
  }
}
