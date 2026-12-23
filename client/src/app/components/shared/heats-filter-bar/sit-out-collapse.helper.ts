export interface SitOutCollapseOptions {
  defaultCollapsed?: boolean;
  storageKey?: string;
}

interface PersistedSitOutState {
  defaultCollapsed: boolean;
  overrides: Record<string, boolean>;
}

/** Loads a boolean collapsed preference from localStorage. */
export function loadCollapsedPreference(
  storageKey: string,
  defaultValue: boolean,
): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      const val = localStorage.getItem(storageKey);
      if (val !== null) {
        return val === "true";
      }
    }
  } catch {
    // Fallback to default if storage is unavailable
  }
  return defaultValue;
}

/** Saves a boolean collapsed preference to localStorage. */
export function saveCollapsedPreference(
  storageKey: string,
  collapsed: boolean,
): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(storageKey, String(collapsed));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Tracks expand/collapse state for per-heat sit-out sections with a global
 * default, per-heat overrides, and optional localStorage persistence.
 */
export class SitOutCollapseController {
  private defaultCollapsed: boolean;
  private readonly storageKey?: string;
  private readonly overrides = new Map<string, boolean>();

  constructor(options: SitOutCollapseOptions = {}) {
    this.defaultCollapsed = options.defaultCollapsed ?? false;
    this.storageKey = options.storageKey;
    this.load();
  }

  isCollapsed(key: string): boolean {
    return this.overrides.get(key) ?? this.defaultCollapsed;
  }

  toggleHeat(key: string): void {
    this.overrides.set(key, !this.isCollapsed(key));
    this.save();
  }

  areAllCollapsed(keysWithSitOuts: readonly string[]): boolean {
    if (keysWithSitOuts.length === 0) {
      return this.defaultCollapsed;
    }
    return keysWithSitOuts.every((key) => this.isCollapsed(key));
  }

  toggleAll(keysWithSitOuts: readonly string[]): void {
    const nextCollapsed = !this.areAllCollapsed(keysWithSitOuts);
    this.defaultCollapsed = nextCollapsed;
    this.overrides.clear();
    this.save();
  }

  reset(): void {
    this.defaultCollapsed = false;
    this.overrides.clear();
    this.save();
  }

  private load(): void {
    if (!this.storageKey || typeof localStorage === "undefined") {
      return;
    }
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedSitOutState>;
      if (typeof parsed.defaultCollapsed === "boolean") {
        this.defaultCollapsed = parsed.defaultCollapsed;
      }
      if (parsed.overrides && typeof parsed.overrides === "object") {
        this.overrides.clear();
        for (const [k, v] of Object.entries(parsed.overrides)) {
          if (typeof v === "boolean") {
            this.overrides.set(k, v);
          }
        }
      }
    } catch {
      // Ignore malformed stored state
    }
  }

  private save(): void {
    if (!this.storageKey || typeof localStorage === "undefined") {
      return;
    }
    try {
      const payload: PersistedSitOutState = {
        defaultCollapsed: this.defaultCollapsed,
        overrides: Object.fromEntries(this.overrides),
      };
      localStorage.setItem(this.storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }
}
