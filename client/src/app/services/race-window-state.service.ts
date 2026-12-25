import { Injectable } from "@angular/core";
import { BehaviorSubject } from "rxjs";
import {
  SavedChildWindowState,
  SavedRaceWindowState,
  SavedWindowMode,
} from "@app/models/settings";
import { LoggerService } from "@app/services/logger.service";
import { SettingsService } from "@app/services/settings.service";

export interface WindowRestoreResult {
  opened: number;
  blocked: SavedChildWindowState[];
  multiScreenUnavailable: boolean;
}

export interface ViewerRouteLabel {
  key: string;
  params?: Record<string, string>;
}

/**
 * Persists and restores Race Day window/tab states per race or event, as well
 * as sticky remote viewer routes (e.g., a dedicated lane Driver Station).
 */
@Injectable({
  providedIn: "root",
})
export class RaceWindowStateService {
  private activeRaceKey: string | null = null;
  private pendingRestoreKey: string | null = null;
  private restoredSessionKey: string | null = null;
  private isExitingRace = false;

  private blockedWindowsSubject = new BehaviorSubject<SavedChildWindowState[]>(
    [],
  );
  public blockedWindows$ = this.blockedWindowsSubject.asObservable();

  constructor(
    private settingsService: SettingsService,
    private logger: LoggerService,
  ) {}

  buildRaceKey(
    raceId?: string | null,
    eventId?: string | null,
    isEvent?: boolean,
  ): string | null {
    if ((isEvent || !raceId) && eventId) {
      return `event:${eventId}`;
    }
    if (raceId) {
      return `race:${raceId}`;
    }
    return null;
  }

  resolveKeyFromRace(race: any): string | null {
    if (!race) {
      return null;
    }
    return this.buildRaceKey(
      race.entity_id,
      race.event_id,
      Boolean(race.is_event),
    );
  }

  resolveKeyFromSystemState(state: any): string | null {
    if (!state) {
      return null;
    }
    const eventId = state.activeEventId || state.active_event_id;
    const raceId = state.activeRaceId || state.active_race_id;
    return this.buildRaceKey(raceId, eventId, Boolean(eventId));
  }

  setActiveRaceKey(raceKey: string | null): void {
    this.activeRaceKey = raceKey;
    if (raceKey) {
      this.isExitingRace = false;
    }
  }

  getActiveRaceKey(): string | null {
    return this.activeRaceKey;
  }

  markExitingRace(exiting: boolean): void {
    this.isExitingRace = exiting;
  }

  isCurrentlyExitingRace(): boolean {
    return this.isExitingRace;
  }

  armRestore(raceKey: string | null): void {
    this.pendingRestoreKey = raceKey;
    this.restoredSessionKey = null;
    this.clearBlockedWindows();
  }

  consumePendingRestoreKey(): string | null {
    const key = this.pendingRestoreKey;
    this.pendingRestoreKey = null;
    return key;
  }

  hasRestoredForKey(raceKey: string): boolean {
    return this.restoredSessionKey === raceKey;
  }

  markRestoredForKey(raceKey: string): void {
    this.restoredSessionKey = raceKey;
  }

  resetSession(): void {
    this.activeRaceKey = null;
    this.pendingRestoreKey = null;
    this.restoredSessionKey = null;
    this.isExitingRace = false;
    this.clearBlockedWindows();
  }

  getBlockedWindows(): SavedChildWindowState[] {
    return this.blockedWindowsSubject.value;
  }

  setBlockedWindows(windows: SavedChildWindowState[]): void {
    this.blockedWindowsSubject.next([...windows]);
  }

  clearBlockedWindows(): void {
    if (this.blockedWindowsSubject.value.length > 0) {
      this.blockedWindowsSubject.next([]);
    }
  }

  getSavedState(raceKey: string | null): SavedRaceWindowState | undefined {
    if (!raceKey) {
      return undefined;
    }
    const settings = this.settingsService.getSettings();
    return settings.raceWindowStates?.[raceKey];
  }

  saveState(raceKey: string, state: SavedRaceWindowState): void {
    if (!raceKey) {
      return;
    }
    const settings = this.settingsService.getSettings();
    settings.raceWindowStates = {
      ...(settings.raceWindowStates || {}),
      [raceKey]: state,
    };
    this.settingsService.saveSettings(settings);
  }

  updateMainRoute(raceKey: string | null, routeUrl: string): void {
    if (!raceKey || !routeUrl || this.isExitingRace) {
      return;
    }
    const cleanRoute = this.sanitizeRaceMainRoute(routeUrl);
    if (!cleanRoute) {
      return;
    }
    const existing = this.getSavedState(raceKey);
    this.saveState(raceKey, {
      mainRoute: cleanRoute,
      childWindows: existing?.childWindows || [],
      updatedAt: Date.now(),
    });
  }

  updateChildWindows(
    raceKey: string | null,
    childWindows: SavedChildWindowState[],
  ): void {
    if (!raceKey) {
      return;
    }
    const existing = this.getSavedState(raceKey);
    this.saveState(raceKey, {
      mainRoute: existing?.mainRoute || "/raceday",
      childWindows,
      updatedAt: Date.now(),
    });
  }

  getViewerPreferredRoute(): string | undefined {
    const settings = this.settingsService.getSettings();
    return settings.viewerPreferredRoute || undefined;
  }

  setViewerPreferredRoute(routeUrl?: string): void {
    const settings = this.settingsService.getSettings();
    const cleaned = routeUrl ? this.sanitizeViewerRoute(routeUrl) : undefined;
    if (settings.viewerPreferredRoute === cleaned) {
      return;
    }
    settings.viewerPreferredRoute = cleaned;
    this.settingsService.saveSettings(settings);
  }

  clearViewerPreferredRoute(): void {
    this.setViewerPreferredRoute(undefined);
  }

  resolveViewerTargetRoute(raceKey?: string | null): string {
    const preferred = this.getViewerPreferredRoute();
    if (preferred) {
      return preferred;
    }
    const saved = raceKey ? this.getSavedState(raceKey)?.mainRoute : undefined;
    if (saved) {
      return saved;
    }
    return "/raceday";
  }

  /**
   * Formats a saved viewer route into a localized label descriptor for UI display.
   */
  formatViewerRouteLabel(routeUrl?: string): ViewerRouteLabel | null {
    if (!routeUrl) {
      return null;
    }
    const path = routeUrl.split("?")[0];
    if (path.startsWith("/driver-station/")) {
      const lane = path.substring("/driver-station/".length);
      return {
        key: "RDS_VIEWER_SAVED_DRIVER_STATION",
        params: { lane },
      };
    }
    if (path.startsWith("/driver-view/")) {
      return { key: "RDS_VIEWER_SAVED_DRIVER_VIEW" };
    }
    return { key: "RDS_VIEWER_SAVED_CUSTOM_VIEW" };
  }

  /**
   * Extracts tab vs. popup classification and outer/viewport geometry from a child window.
   */
  extractWindowGeometry(
    childWin: Window,
    parentWin: Window,
  ): {
    mode: SavedWindowMode;
    left?: number;
    top?: number;
    width?: number;
    height?: number;
  } {
    try {
      const cX = this.readNumber(childWin, "screenX", "screenLeft");
      const cY = this.readNumber(childWin, "screenY", "screenTop");
      const cOuterW = this.readNumber(childWin, "outerWidth");
      const cOuterH = this.readNumber(childWin, "outerHeight");
      const cInnerW = this.readNumber(childWin, "innerWidth");
      const cInnerH = this.readNumber(childWin, "innerHeight");

      const pX = this.readNumber(parentWin, "screenX", "screenLeft");
      const pY = this.readNumber(parentWin, "screenY", "screenTop");
      const pOuterW = this.readNumber(parentWin, "outerWidth");
      const pOuterH = this.readNumber(parentWin, "outerHeight");

      const hasCoords =
        cX !== undefined &&
        cY !== undefined &&
        cOuterW !== undefined &&
        cOuterH !== undefined;
      const hasParentCoords =
        pX !== undefined &&
        pY !== undefined &&
        pOuterW !== undefined &&
        pOuterH !== undefined;

      if (hasCoords && hasParentCoords) {
        const tolerance = 4;
        const sharesFrame =
          Math.abs(cX! - pX!) <= tolerance &&
          Math.abs(cY! - pY!) <= tolerance &&
          Math.abs(cOuterW! - pOuterW!) <= tolerance &&
          Math.abs(cOuterH! - pOuterH!) <= tolerance;

        if (!sharesFrame) {
          return {
            mode: "popup",
            left: Math.round(cX!),
            top: Math.round(cY!),
            width: Math.max(200, Math.round(cInnerW || cOuterW!)),
            height: Math.max(200, Math.round(cInnerH || cOuterH!)),
          };
        }
      }
    } catch {
      // Cross-origin or closed window access; default to tab
    }
    return { mode: "tab" };
  }

  /**
   * Builds a `window.open` feature string for popup windows; returns undefined for tabs.
   */
  buildWindowFeatures(state: SavedChildWindowState): string | undefined {
    if (state.mode !== "popup") {
      return undefined;
    }
    const parts: string[] = ["popup=yes"];
    if (typeof state.left === "number" && !isNaN(state.left)) {
      parts.push(`left=${Math.round(state.left)}`);
    }
    if (typeof state.top === "number" && !isNaN(state.top)) {
      parts.push(`top=${Math.round(state.top)}`);
    }
    if (typeof state.width === "number" && state.width > 0) {
      parts.push(`width=${Math.round(state.width)}`);
    }
    if (typeof state.height === "number" && state.height > 0) {
      parts.push(`height=${Math.round(state.height)}`);
    }
    return parts.join(",");
  }

  /**
   * Restores saved child windows, requesting multi-screen details when available
   * and recording any windows blocked by the browser popup blocker.
   */
  async restoreChildWindows(
    childWindows: SavedChildWindowState[],
    openFn: (item: SavedChildWindowState, features?: string) => Window | null,
    options?: { fromUserGesture?: boolean },
  ): Promise<WindowRestoreResult> {
    if (!childWindows || childWindows.length === 0) {
      this.clearBlockedWindows();
      return { opened: 0, blocked: [], multiScreenUnavailable: false };
    }

    const needsMultiScreen = childWindows.some((w) =>
      this.isOutsidePrimaryScreen(w),
    );
    let multiScreenUnavailable = false;
    if (needsMultiScreen) {
      multiScreenUnavailable = !(await this.ensureMultiScreenAccess(
        Boolean(options?.fromUserGesture),
      ));
    }

    let opened = 0;
    const blocked: SavedChildWindowState[] = [];

    for (const item of childWindows) {
      const features = this.buildWindowFeatures(item);
      const win = openFn(item, features);
      if (win) {
        opened++;
        if (
          item.mode === "popup" &&
          typeof item.left === "number" &&
          typeof item.top === "number"
        ) {
          try {
            win.moveTo?.(Math.round(item.left), Math.round(item.top));
          } catch {
            // Browser may disallow moveTo after open; ignore
          }
        }
      } else {
        blocked.push(item);
      }
    }

    if (opened > 0 && typeof window !== "undefined") {
      try {
        window.focus?.();
      } catch {
        // Ignore if browser blocks programmatic focus
      }
    }

    this.setBlockedWindows(blocked);
    return { opened, blocked, multiScreenUnavailable };
  }

  private isOutsidePrimaryScreen(state: SavedChildWindowState): boolean {
    if (
      state.mode !== "popup" ||
      typeof window === "undefined" ||
      !window.screen
    ) {
      return false;
    }
    const screen = window.screen as any;
    const availLeft =
      typeof screen.availLeft === "number" ? screen.availLeft : 0;
    const availTop = typeof screen.availTop === "number" ? screen.availTop : 0;
    const availWidth =
      typeof screen.availWidth === "number"
        ? screen.availWidth
        : screen.width || 1920;
    const availHeight =
      typeof screen.availHeight === "number"
        ? screen.availHeight
        : screen.height || 1080;

    if (
      typeof state.left === "number" &&
      (state.left < availLeft - 20 || state.left >= availLeft + availWidth - 20)
    ) {
      return true;
    }
    if (
      typeof state.top === "number" &&
      (state.top < availTop - 20 || state.top >= availTop + availHeight - 20)
    ) {
      return true;
    }
    return false;
  }

  private async ensureMultiScreenAccess(
    fromUserGesture: boolean,
  ): Promise<boolean> {
    if (typeof window === "undefined") {
      return false;
    }
    const getScreenDetails = (window as any).getScreenDetails;
    if (typeof getScreenDetails !== "function") {
      return false;
    }
    try {
      if (navigator?.permissions?.query) {
        const status = await navigator.permissions.query({
          name: "window-management" as PermissionName,
        });
        if (status.state === "granted") {
          await getScreenDetails.call(window);
          return true;
        }
        if (status.state === "denied" || !fromUserGesture) {
          return false;
        }
      } else if (!fromUserGesture) {
        return false;
      }
      await getScreenDetails.call(window);
      return true;
    } catch (e) {
      this.logger?.debug?.("Window management permission unavailable", e);
      return false;
    }
  }

  private sanitizeRaceMainRoute(routeUrl: string): string | null {
    if (!routeUrl) {
      return null;
    }
    const cleanPath = routeUrl.split("?")[0].split("#")[0];
    if (
      cleanPath === "/raceday" ||
      cleanPath === "/default-raceday" ||
      cleanPath.startsWith("/driver-station/") ||
      cleanPath.startsWith("/driver-view/")
    ) {
      // Strip transient returnUrl param so restored URL stays clean
      const [pathPart, queryPart] = routeUrl.split("?");
      if (!queryPart) {
        return pathPart;
      }
      const params = new URLSearchParams(queryPart);
      params.delete("returnUrl");
      const qs = params.toString();
      return qs ? `${pathPart}?${qs}` : pathPart;
    }
    return null;
  }

  private sanitizeViewerRoute(routeUrl: string): string | undefined {
    const cleanPath = routeUrl.split("?")[0].split("#")[0];
    if (
      cleanPath.startsWith("/driver-station/") ||
      cleanPath.startsWith("/driver-view/")
    ) {
      return this.sanitizeRaceMainRoute(routeUrl) || undefined;
    }
    return undefined;
  }

  private readNumber(
    win: any,
    primaryKey: string,
    fallbackKey?: string,
  ): number | undefined {
    const val = win?.[primaryKey];
    if (typeof val === "number" && !isNaN(val)) {
      return val;
    }
    if (fallbackKey) {
      const fb = win?.[fallbackKey];
      if (typeof fb === "number" && !isNaN(fb)) {
        return fb;
      }
    }
    return undefined;
  }
}
