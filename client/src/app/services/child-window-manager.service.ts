import { inject, Injectable, OnDestroy } from "@angular/core";
import { SavedChildWindowState } from "@app/models/settings";
import {
  RaceWindowStateService,
  WindowRestoreResult,
} from "@app/services/race-window-state.service";

interface ManagedChildWindow {
  win: Window;
  action: string;
  url: string;
  title?: string;
}

interface BroadcastChildEntry {
  tabId: string;
  action: string;
  url: string;
  title?: string;
  mode: "tab" | "popup";
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  updatedAt: number;
}

@Injectable({
  providedIn: "root",
})
export class ChildWindowManagerService implements OnDestroy {
  private static readonly WINDOW_SYNC_CHANNEL = "rc_window_sync";
  private static readonly TAB_ID_STORAGE_KEY = "rc_window_tab_id";

  private heatResultsWindow: Window | null = null;
  private raceResultsWindow: Window | null = null;
  private seasonResultsWindow: Window | null = null;
  private predictionResultsWindow: Window | null = null;
  private eloRankingsWindow: Window | null = null;
  private leaderBoardWindow: Window | null = null;
  private driverStationTabs: Window[] = [];
  private layoutTabs: Window[] = [];
  private managedWindows: ManagedChildWindow[] = [];
  private broadcastChildren = new Map<string, BroadcastChildEntry>();
  private syncChannel: BroadcastChannel | null = null;
  private suppressChildBye = false;
  private tabId: string | null = null;

  private raceWindowStateService = inject(RaceWindowStateService, {
    optional: true,
  });

  ngOnDestroy(): void {
    if (this.syncChannel) {
      try {
        this.syncChannel.close();
      } catch {
        // ignore
      }
      this.syncChannel = null;
    }
  }

  /**
   * Initializes cross-tab window state synchronization on the main Race Day tab.
   */
  initMainWindowSync(): void {
    const channel = this.ensureSyncChannel();
    if (!channel) {
      return;
    }
    channel.onmessage = (event) => {
      const data = event?.data;
      if (!data || typeof data.type !== "string") {
        return;
      }
      if (data.type === "child_update" && data.tabId && data.url) {
        this.broadcastChildren.set(data.tabId, {
          tabId: data.tabId,
          action: data.action || "CHILD",
          url: data.url,
          title: data.title,
          mode: data.mode === "popup" ? "popup" : "tab",
          left: data.left,
          top: data.top,
          width: data.width,
          height: data.height,
          updatedAt: Date.now(),
        });
      } else if (data.type === "child_bye" && data.tabId) {
        this.broadcastChildren.delete(data.tabId);
      }
    };
  }

  /**
   * Broadcasts this secondary tab/window's current URL and geometry to the main Race Day tab.
   */
  announceAsChildWindow(action: string, url: string, title?: string): void {
    const channel = this.ensureSyncChannel();
    if (!channel || typeof window === "undefined") {
      return;
    }
    channel.onmessage = (event) => {
      if (event?.data?.type === "close_race_windows") {
        this.suppressChildBye = true;
        try {
          window.close();
        } catch {
          // ignore
        }
      }
    };
    const tabId = this.getOrCreateTabId();
    const geom = this.extractSelfGeometry();
    try {
      channel.postMessage({
        type: "child_update",
        tabId,
        action,
        url,
        title,
        ...geom,
      });
    } catch {
      // ignore
    }
  }

  /**
   * Notifies the main window that this secondary tab was closed manually by the user.
   */
  notifyChildWindowClosed(): void {
    if (this.suppressChildBye) {
      return;
    }
    const channel = this.ensureSyncChannel();
    if (!channel) {
      return;
    }
    try {
      channel.postMessage({
        type: "child_bye",
        tabId: this.getOrCreateTabId(),
      });
    } catch {
      // ignore
    }
  }

  getHeatResultsWindow(): Window | null {
    return this.heatResultsWindow;
  }

  setHeatResultsWindow(win: Window | null): void {
    this.heatResultsWindow = win;
  }

  getRaceResultsWindow(): Window | null {
    return this.raceResultsWindow;
  }

  setRaceResultsWindow(win: Window | null): void {
    this.raceResultsWindow = win;
  }

  getSeasonResultsWindow(): Window | null {
    return this.seasonResultsWindow;
  }

  setSeasonResultsWindow(win: Window | null): void {
    this.seasonResultsWindow = win;
  }

  getPredictionResultsWindow(): Window | null {
    return this.predictionResultsWindow;
  }

  setPredictionResultsWindow(win: Window | null): void {
    this.predictionResultsWindow = win;
  }

  getEloRankingsWindow(): Window | null {
    return this.eloRankingsWindow;
  }

  setEloRankingsWindow(win: Window | null): void {
    this.eloRankingsWindow = win;
  }

  getLeaderBoardWindow(): Window | null {
    return this.leaderBoardWindow;
  }

  setLeaderBoardWindow(win: Window | null): void {
    this.leaderBoardWindow = win;
  }

  getDriverStationTabs(): Window[] {
    return this.driverStationTabs;
  }

  addDriverStationTab(win: Window | null): void {
    if (win) {
      this.driverStationTabs.push(win);
    }
  }

  clearDriverStationTabs(): void {
    this.driverStationTabs = [];

    this.layoutTabs.forEach((tab) => {
      if (tab && !tab.closed) {
        tab.close();
      }
    });
    this.layoutTabs = [];
  }

  openWindow(
    action: string,
    url: string,
    title?: string,
    features?: string,
  ): Window | null {
    const win = features
      ? window.open(url, "_blank", features)
      : window.open(url, "_blank");
    if (!win) {
      return null;
    }

    this.registerWindowReference(action, win, url, title);

    if (title && win.document) {
      try {
        win.document.title = title;
      } catch {
        // Ignore potential cross-origin access issues
      }
    }

    return win;
  }

  openLayoutWindow(
    url: string,
    title?: string,
    features?: string,
  ): Window | null {
    const win = this.openWindow("LAYOUT", url, title, features);
    if (win) {
      this.layoutTabs.push(win);
    }
    return win;
  }

  /**
   * Captures all currently open child windows (including their tab vs. popup
   * mode, position, and size) so they can be restored on next race launch.
   */
  captureOpenWindows(): SavedChildWindowState[] {
    const parentWin = typeof window !== "undefined" ? window : ({} as Window);
    const results: SavedChildWindowState[] = [];
    const seenUrls = new Set<string>();

    // Prune closed managed windows first
    this.managedWindows = this.managedWindows.filter(
      (entry) => entry.win && !entry.win.closed,
    );

    for (const entry of this.managedWindows) {
      const liveUrl = this.readWindowUrl(entry.win) || entry.url;
      const geom = this.raceWindowStateService
        ? this.raceWindowStateService.extractWindowGeometry(
            entry.win,
            parentWin,
          )
        : { mode: "tab" as const };
      results.push({
        action: entry.action,
        url: liveUrl,
        ...(entry.title ? { title: entry.title } : {}),
        ...geom,
      });
      seenUrls.add(this.normalizeUrlKey(liveUrl));
    }

    // Include any manually opened or navigated child windows reported via BroadcastChannel
    for (const bc of this.broadcastChildren.values()) {
      const key = this.normalizeUrlKey(bc.url);
      if (seenUrls.has(key)) {
        continue;
      }
      const mode = this.inferModeFromBroadcast(bc, parentWin);
      results.push({
        action: bc.action,
        url: bc.url,
        title: bc.title,
        mode,
        ...(mode === "popup"
          ? {
              left: bc.left,
              top: bc.top,
              width: bc.width,
              height: bc.height,
            }
          : {}),
      });
      seenUrls.add(key);
    }

    return results;
  }

  /**
   * Restores saved child windows for the given race/event key.
   */
  async restoreWindowsForRace(
    raceKey: string,
    options?: { fromUserGesture?: boolean },
  ): Promise<WindowRestoreResult> {
    const saved = this.raceWindowStateService?.getSavedState(raceKey);
    if (!saved || !saved.childWindows || saved.childWindows.length === 0) {
      this.raceWindowStateService?.clearBlockedWindows();
      return { opened: 0, blocked: [], multiScreenUnavailable: false };
    }
    return this.raceWindowStateService!.restoreChildWindows(
      saved.childWindows,
      (item, features) => this.openRestoredItem(item, features),
      options,
    );
  }

  /**
   * Re-attempts opening any child windows that were blocked by the popup blocker.
   */
  async restoreBlockedWindows(): Promise<WindowRestoreResult> {
    const blocked = this.raceWindowStateService?.getBlockedWindows() || [];
    if (!this.raceWindowStateService || blocked.length === 0) {
      return { opened: 0, blocked: [], multiScreenUnavailable: false };
    }
    return this.raceWindowStateService.restoreChildWindows(
      blocked,
      (item, features) => this.openRestoredItem(item, features),
      { fromUserGesture: true },
    );
  }

  closeAllWindows(): void {
    const activeKey = this.raceWindowStateService?.getActiveRaceKey();
    if (activeKey && this.raceWindowStateService) {
      const snapshot = this.captureOpenWindows();
      this.raceWindowStateService.updateChildWindows(activeKey, snapshot);
      this.raceWindowStateService.resetSession();
    }

    if (this.syncChannel) {
      try {
        this.syncChannel.postMessage({ type: "close_race_windows" });
      } catch {
        // ignore
      }
    }

    if (this.leaderBoardWindow && !this.leaderBoardWindow.closed) {
      this.leaderBoardWindow.close();
    }
    this.leaderBoardWindow = null;

    if (this.heatResultsWindow && !this.heatResultsWindow.closed) {
      this.heatResultsWindow.close();
    }
    this.heatResultsWindow = null;

    if (this.raceResultsWindow && !this.raceResultsWindow.closed) {
      this.raceResultsWindow.close();
    }
    this.raceResultsWindow = null;

    if (this.seasonResultsWindow && !this.seasonResultsWindow.closed) {
      this.seasonResultsWindow.close();
    }
    this.seasonResultsWindow = null;

    if (this.predictionResultsWindow && !this.predictionResultsWindow.closed) {
      this.predictionResultsWindow.close();
    }
    this.predictionResultsWindow = null;

    if (this.eloRankingsWindow && !this.eloRankingsWindow.closed) {
      this.eloRankingsWindow.close();
    }
    this.eloRankingsWindow = null;

    this.driverStationTabs.forEach((tab) => {
      if (tab && !tab.closed) {
        tab.close();
      }
    });
    this.driverStationTabs = [];

    this.layoutTabs.forEach((tab) => {
      if (tab && !tab.closed) {
        tab.close();
      }
    });
    this.layoutTabs = [];

    this.managedWindows.forEach((entry) => {
      if (entry.win && !entry.win.closed) {
        entry.win.close();
      }
    });
    this.managedWindows = [];
    this.broadcastChildren.clear();
  }

  private openRestoredItem(
    item: SavedChildWindowState,
    features?: string,
  ): Window | null {
    if (item.action === "LAYOUT") {
      return this.openLayoutWindow(item.url, item.title, features);
    }
    return this.openWindow(item.action, item.url, item.title, features);
  }

  private registerWindowReference(
    action: string,
    win: Window,
    url: string,
    title?: string,
  ): void {
    if (action === "HEAT_RESULTS") {
      this.heatResultsWindow = win;
    } else if (action === "RACE_RESULTS") {
      this.raceResultsWindow = win;
    } else if (action === "SEASON_RESULTS") {
      this.seasonResultsWindow = win;
    } else if (action === "PREDICTION_RESULTS") {
      this.predictionResultsWindow = win;
    } else if (action === "ELO_RANKINGS") {
      this.eloRankingsWindow = win;
    } else if (action === "LEADERBOARD") {
      this.leaderBoardWindow = win;
    }

    const existingIdx = this.managedWindows.findIndex(
      (entry) =>
        entry.win === win ||
        (action !== "LAYOUT" &&
          action !== "DRIVER_STATION" &&
          action !== "DRIVER_VIEW" &&
          action !== "DRIVER_RESULTS" &&
          entry.action === action),
    );
    const record: ManagedChildWindow = { win, action, url, title };
    if (existingIdx >= 0) {
      this.managedWindows[existingIdx] = record;
    } else {
      this.managedWindows.push(record);
    }
  }

  private readWindowUrl(win: Window): string | null {
    try {
      const loc = win.location;
      if (
        loc &&
        typeof loc.pathname === "string" &&
        loc.pathname !== "about:blank"
      ) {
        return `${loc.pathname}${loc.search || ""}`;
      }
    } catch {
      // Cross-origin or unavailable
    }
    return null;
  }

  private normalizeUrlKey(url: string): string {
    try {
      const [path, query] = url.split("?");
      if (!query) {
        return path;
      }
      const params = new URLSearchParams(query);
      params.delete("windowTitle");
      const qs = params.toString();
      return qs ? `${path}?${qs}` : path;
    } catch {
      return url;
    }
  }

  private inferModeFromBroadcast(
    bc: BroadcastChildEntry,
    parentWin: Window,
  ): "tab" | "popup" {
    if (
      typeof bc.left === "number" &&
      typeof bc.top === "number" &&
      typeof bc.width === "number" &&
      typeof bc.height === "number" &&
      typeof parentWin?.screenX === "number" &&
      typeof parentWin?.screenY === "number" &&
      typeof parentWin?.outerWidth === "number" &&
      typeof parentWin?.outerHeight === "number"
    ) {
      const tolerance = 4;
      const samePos =
        Math.abs(bc.left - parentWin.screenX) <= tolerance &&
        Math.abs(bc.top - parentWin.screenY) <= tolerance;
      if (!samePos) {
        return "popup";
      }
    }
    return bc.mode;
  }

  private extractSelfGeometry(): {
    mode: "tab" | "popup";
    left?: number;
    top?: number;
    width?: number;
    height?: number;
  } {
    if (typeof window === "undefined") {
      return { mode: "tab" };
    }
    const left =
      typeof window.screenX === "number"
        ? Math.round(window.screenX)
        : undefined;
    const top =
      typeof window.screenY === "number"
        ? Math.round(window.screenY)
        : undefined;
    const width =
      typeof window.innerWidth === "number" && window.innerWidth > 0
        ? Math.round(window.innerWidth)
        : undefined;
    const height =
      typeof window.innerHeight === "number" && window.innerHeight > 0
        ? Math.round(window.innerHeight)
        : undefined;
    let mode: "tab" | "popup" = "tab";
    try {
      if (
        window.opener &&
        window.opener !== window &&
        this.raceWindowStateService
      ) {
        const geom = this.raceWindowStateService.extractWindowGeometry(
          window,
          window.opener,
        );
        return geom;
      }
    } catch {
      // Cross-origin opener access blocked; fallback to values above
    }
    return { mode, left, top, width, height };
  }

  private ensureSyncChannel(): BroadcastChannel | null {
    if (
      this.syncChannel ||
      typeof BroadcastChannel === "undefined" ||
      (typeof window !== "undefined" && (window as any).isPlaywright)
    ) {
      return this.syncChannel;
    }
    try {
      this.syncChannel = new BroadcastChannel(
        ChildWindowManagerService.WINDOW_SYNC_CHANNEL,
      );
    } catch {
      this.syncChannel = null;
    }
    return this.syncChannel;
  }

  private getOrCreateTabId(): string {
    if (this.tabId) {
      return this.tabId;
    }
    try {
      const existing = sessionStorage.getItem(
        ChildWindowManagerService.TAB_ID_STORAGE_KEY,
      );
      if (existing) {
        this.tabId = existing;
        return existing;
      }
      const generated = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(
        ChildWindowManagerService.TAB_ID_STORAGE_KEY,
        generated,
      );
      this.tabId = generated;
      return generated;
    } catch {
      this.tabId = `tab_${Date.now()}`;
      return this.tabId;
    }
  }

  isRacePreservingRoute(url?: string): boolean {
    if (!url) {
      return false;
    }
    const cleanUrl = url.split("?")[0].split("#")[0];
    if (cleanUrl.includes("raceday-setup")) {
      return false;
    }
    return (
      cleanUrl === "/raceday" ||
      cleanUrl === "/default-raceday" ||
      cleanUrl.startsWith("/driver-results") ||
      cleanUrl.startsWith("/heat-results") ||
      cleanUrl.startsWith("/race-results") ||
      cleanUrl.startsWith("/season-results") ||
      cleanUrl.startsWith("/prediction-results") ||
      cleanUrl.startsWith("/elo-rankings") ||
      cleanUrl.startsWith("/elo-explorer") ||
      cleanUrl.startsWith("/ui-editor") ||
      cleanUrl.startsWith("/layout-editor") ||
      cleanUrl.startsWith("/layout-manager") ||
      cleanUrl.startsWith("/modify-heats") ||
      cleanUrl.startsWith("/driver-station") ||
      cleanUrl.startsWith("/driver-view") ||
      cleanUrl.startsWith("/team-editor") ||
      cleanUrl.startsWith("/team-manager") ||
      cleanUrl.startsWith("/driver-editor") ||
      cleanUrl.startsWith("/driver-manager")
    );
  }
}
