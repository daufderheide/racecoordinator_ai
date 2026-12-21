/**
 * Remembers computed values for the length of one Angular change-detection
 * pass over a component, so a value read by many template bindings (and by
 * `ngAfterViewChecked`) is worked out once per pass instead of once per read.
 *
 * Call `begin()` from `ngDoCheck` and `end()` at the end of
 * `ngAfterViewChecked`. Outside that window every `get` computes fresh, so
 * event handlers and code that runs between passes never see old values.
 *
 * Race Day perf: with 54 drivers each grid cell re-read the same driver,
 * value and last-laps getters many times per pass, on every race-data
 * message, which kept a slower PC busy most of the time.
 */
export class CheckPassMemo {
  private active = false;
  private readonly values = new Map<string, unknown>();

  begin(): void {
    this.values.clear();
    this.active = true;
  }

  end(): void {
    this.active = false;
    this.values.clear();
  }

  /** Forget everything remembered in this pass (after a change mid-pass). */
  invalidate(): void {
    this.values.clear();
  }

  get isActive(): boolean {
    return this.active;
  }

  get<T>(key: string, compute: () => T): T {
    if (!this.active) {
      return compute();
    }
    if (this.values.has(key)) {
      return this.values.get(key) as T;
    }
    const value = compute();
    this.values.set(key, value);
    return value;
  }
}
