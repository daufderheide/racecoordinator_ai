import { NavigationEnd } from "@angular/router";
import { filter } from "rxjs/operators";
import { Role } from "@app/models/role";
import { WindowRestoreResult } from "@app/services/race-window-state.service";

export class RacedayWindowSyncHelper {
  static isSecondaryChildWindow(host: any): boolean {
    const hasOpener =
      typeof window !== "undefined" &&
      Boolean(window.opener && window.opener !== window);
    const hasLayoutParam = Boolean(
      host.route?.snapshot?.queryParams?.["layoutId"],
    );
    return Boolean(
      host.activeWindowRole || host.windowRole || hasLayoutParam || hasOpener,
    );
  }

  static initWindowStateSync(host: any): void {
    if (host.isUIEditorMode?.()) {
      return;
    }

    if (RacedayWindowSyncHelper.isSecondaryChildWindow(host)) {
      RacedayWindowSyncHelper.announceChildWindow(host);
      return;
    }

    host.childWindowManagerService?.initMainWindowSync?.();

    if (host.raceWindowStateService?.blockedWindows$) {
      host.subscriptions.push(
        host.raceWindowStateService.blockedWindows$.subscribe(
          (blocked: any[]) => {
            host.blockedRestoreWindows = blocked || [];
            if (!host.isDestroyed) {
              host.cdr?.markForCheck?.();
            }
          },
        ),
      );
    }

    if (host.router?.events) {
      host.subscriptions.push(
        host.router.events
          .pipe(filter((e: any) => e instanceof NavigationEnd))
          .subscribe(() => {
            if (host.isDestroyed) {
              return;
            }
            const activeKey = host.raceWindowStateService?.getActiveRaceKey();
            if (activeKey && host.router?.url) {
              host.raceWindowStateService?.updateMainRoute(
                activeKey,
                host.router.url,
              );
            }
            RacedayWindowSyncHelper.syncViewerPreferredRoute(host);
          }),
      );
    }

    RacedayWindowSyncHelper.syncViewerPreferredRoute(host);
  }

  static syncViewerPreferredRoute(host: any): void {
    if (
      host.authService?.currentRole !== Role.VIEWER ||
      RacedayWindowSyncHelper.isSecondaryChildWindow(host) ||
      host.raceWindowStateService?.isCurrentlyExitingRace?.()
    ) {
      return;
    }
    const currentUrl = host.router?.url || "";
    const cleanPath = currentUrl.split("?")[0].split("#")[0];
    if (
      cleanPath.startsWith("/driver-station/") ||
      cleanPath.startsWith("/driver-view/")
    ) {
      host.raceWindowStateService?.setViewerPreferredRoute(currentUrl);
    } else if (cleanPath === "/raceday" || cleanPath === "/default-raceday") {
      host.raceWindowStateService?.clearViewerPreferredRoute();
    }
  }

  static syncRaceWindowState(host: any, race: any): void {
    if (!race || host.isUIEditorMode?.()) {
      return;
    }
    if (RacedayWindowSyncHelper.isSecondaryChildWindow(host)) {
      RacedayWindowSyncHelper.announceChildWindow(host);
      return;
    }
    const stateService = host.raceWindowStateService;
    if (!stateService) {
      return;
    }
    const raceKey = stateService.resolveKeyFromRace(race);
    if (!raceKey) {
      return;
    }
    stateService.setActiveRaceKey(raceKey);
    if (host.router?.url) {
      stateService.updateMainRoute(raceKey, host.router.url);
    }
    RacedayWindowSyncHelper.syncViewerPreferredRoute(host);

    const pendingKey = stateService.consumePendingRestoreKey();
    if (
      pendingKey &&
      pendingKey === raceKey &&
      !stateService.hasRestoredForKey(raceKey)
    ) {
      stateService.markRestoredForKey(raceKey);
      host.childWindowManagerService
        ?.restoreWindowsForRace?.(raceKey)
        ?.then((result: WindowRestoreResult) => {
          if (result?.multiScreenUnavailable && !host.isDestroyed) {
            host.multiScreenUnavailableNotice = true;
            host.cdr?.markForCheck?.();
          }
        })
        ?.catch?.(() => {});
    }
  }

  static announceChildWindow(host: any): void {
    const url =
      host.router?.url ||
      (typeof window !== "undefined"
        ? `${window.location.pathname || ""}${window.location.search || ""}`
        : "");
    if (!url) {
      return;
    }
    const action = RacedayWindowSyncHelper.resolveChildAction(host, url);
    const title = host.titleService?.getTitle?.();
    host.childWindowManagerService?.announceAsChildWindow?.(
      action,
      url,
      title || undefined,
    );
  }

  static onResize(host: any): void {
    if (
      !host.isUIEditorMode?.() &&
      RacedayWindowSyncHelper.isSecondaryChildWindow(host)
    ) {
      RacedayWindowSyncHelper.announceChildWindow(host);
    }
  }

  static onPageHide(host: any): void {
    if (host.isUIEditorMode?.()) {
      return;
    }
    if (RacedayWindowSyncHelper.isSecondaryChildWindow(host)) {
      host.childWindowManagerService?.notifyChildWindowClosed?.();
      return;
    }
    host.raceWindowStateService?.markExitingRace?.(true);
    host.raceConnectionService?.disconnect?.();
    host.childWindowManagerService?.closeAllWindows?.();
  }

  static async restoreBlockedWindows(host: any): Promise<void> {
    const result =
      await host.childWindowManagerService?.restoreBlockedWindows?.();
    if (result?.multiScreenUnavailable && !host.isDestroyed) {
      host.multiScreenUnavailableNotice = true;
    }
    if (!host.isDestroyed) {
      host.cdr?.markForCheck?.();
    }
  }

  private static resolveChildAction(host: any, url: string): string {
    const role = host.activeWindowRole || host.windowRole;
    switch (role) {
      case "heat-results":
        return "HEAT_RESULTS";
      case "race-results":
        return "RACE_RESULTS";
      case "season-results":
        return "SEASON_RESULTS";
      case "prediction-results":
        return "PREDICTION_RESULTS";
      case "elo-rankings":
        return "ELO_RANKINGS";
      case "driver-results":
        return "DRIVER_RESULTS";
      default:
        break;
    }
    if (host.route?.snapshot?.queryParams?.["layoutId"]) {
      return "LAYOUT";
    }
    if (url.startsWith("/driver-station/")) {
      return "DRIVER_STATION";
    }
    if (url.startsWith("/driver-view/")) {
      return "DRIVER_VIEW";
    }
    return "CHILD";
  }
}
