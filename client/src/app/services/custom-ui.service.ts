import { Injectable } from "@angular/core";
import { BehaviorSubject, firstValueFrom } from "rxjs";
import { DataService } from "@app/data.service";
import { CustomUI } from "@app/models/custom-ui";
import { LoggerService } from "@app/services/logger.service";
import { CLIENT_VERSION_BUILD } from "@app/version";

interface CustomUiSnapshot {
  version: string;
  customUIs: CustomUI[];
}

const CUSTOM_UI_WINDOW_KEY = "__rcCustomUIs";
const CUSTOM_UI_SESSION_KEY = "rc_custom_uis_snapshot";

@Injectable({
  providedIn: "root",
})
export class CustomUiService {
  private customUIs: CustomUI[] = [];
  private initialized = false;
  private loadSeq = 0;
  private inFlightInit: Promise<void> | null = null;
  private customUIsSubject = new BehaviorSubject<CustomUI[]>([]);
  readonly customUIs$ = this.customUIsSubject.asObservable();

  constructor(
    private dataService: DataService,
    private logger: LoggerService,
  ) {
    this.seedInitialSnapshot();
    if (this.dataService?.socketConnected$) {
      this.dataService.socketConnected$.subscribe((connected) => {
        if (connected && !this.inFlightInit) {
          this.logger.info(
            "CustomUiService: Socket connected, initializing custom UIs...",
          );
          this.initialize().catch((err) => {
            this.logger.error(
              "CustomUiService: Error in auto-initialization",
              err,
            );
          });
        }
      });
    }
  }

  /** Clears any in-memory/session snapshot used for fast child-window startup. */
  static clearSnapshot(): void {
    if (typeof window === "undefined") {
      return;
    }
    try {
      delete (window as any)[CUSTOM_UI_WINDOW_KEY];
    } catch {
      (window as any)[CUSTOM_UI_WINDOW_KEY] = undefined;
    }
    try {
      window.sessionStorage?.removeItem(CUSTOM_UI_SESSION_KEY);
    } catch {
      // Ignore storage access errors (e.g. private browsing)
    }
  }

  private static parseSnapshot(raw: unknown): CustomUI[] | null {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    const candidate = raw as Partial<CustomUiSnapshot>;
    if (
      candidate.version !== CLIENT_VERSION_BUILD ||
      !Array.isArray(candidate.customUIs) ||
      candidate.customUIs.length === 0
    ) {
      return null;
    }
    return candidate.customUIs;
  }

  private seedInitialSnapshot(): void {
    if (typeof window === "undefined") {
      return;
    }
    let seeded: CustomUI[] | null = null;
    try {
      if (window.opener && window.opener !== window) {
        seeded = CustomUiService.parseSnapshot(
          (window.opener as Record<string, unknown>)[CUSTOM_UI_WINDOW_KEY],
        );
      }
    } catch {
      // Ignore cross-origin opener access errors
    }

    if (!seeded) {
      try {
        const stored = window.sessionStorage?.getItem(CUSTOM_UI_SESSION_KEY);
        if (stored) {
          seeded = CustomUiService.parseSnapshot(JSON.parse(stored));
        }
      } catch {
        // Ignore storage or JSON parse errors
      }
    }

    if (seeded) {
      this.customUIs = seeded.map((ui) => ({ ...ui }));
      this.initialized = true;
      this.publishSnapshot(this.customUIs);
      this.customUIsSubject.next(this.customUIs);
    }
  }

  private publishSnapshot(customUIs: CustomUI[]): void {
    if (typeof window === "undefined") {
      return;
    }
    if (!customUIs || customUIs.length === 0) {
      CustomUiService.clearSnapshot();
      return;
    }
    const snapshot: CustomUiSnapshot = {
      version: CLIENT_VERSION_BUILD,
      customUIs,
    };
    try {
      (window as any)[CUSTOM_UI_WINDOW_KEY] = snapshot;
    } catch {
      // Ignore window write errors
    }
    try {
      window.sessionStorage?.setItem(
        CUSTOM_UI_SESSION_KEY,
        JSON.stringify(snapshot),
      );
    } catch {
      // Ignore storage quota or private mode errors
    }
  }

  /**
   * Starts initialization if not already completed or in flight, returning the
   * active initialization promise so callers do not cancel each other's fetches.
   */
  ensureInitialized(): Promise<void> {
    if (this.initialized) {
      return Promise.resolve();
    }
    if (this.inFlightInit) {
      return this.inFlightInit;
    }
    return this.initialize();
  }

  async initialize(): Promise<void> {
    const seq = ++this.loadSeq;
    const initPromise = (async () => {
      let loaded: CustomUI[] = [];
      try {
        loaded = await firstValueFrom(this.dataService.getCustomUIs());
      } catch (e: any) {
        if (e.status !== 0) {
          this.logger.error("CustomUiService: Failed to fetch custom UIs", e);
        } else {
          this.logger.debug(
            "CustomUiService: Server offline, unable to fetch custom UIs.",
          );
        }
        loaded = [];
      }
      if (seq !== this.loadSeq) {
        return;
      }
      this.customUIs = loaded;
      this.initialized = true;
      this.publishSnapshot(this.customUIs);
      this.customUIsSubject.next(this.customUIs);
    })();
    this.inFlightInit = initPromise;
    try {
      await initPromise;
    } finally {
      if (this.inFlightInit === initPromise) {
        this.inFlightInit = null;
      }
    }
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  /** Clears cached custom UIs and reloads from the active database. */
  async resetForDatabaseChange(): Promise<void> {
    this.loadSeq++;
    this.inFlightInit = null;
    this.initialized = false;
    this.customUIs = [];
    CustomUiService.clearSnapshot();
    await this.initialize();
  }

  getCustomUIs(): CustomUI[] {
    return this.customUIs;
  }

  getCustomUI(id: string): CustomUI | undefined {
    return this.customUIs.find((ui) => ui.entity_id === id);
  }
}
