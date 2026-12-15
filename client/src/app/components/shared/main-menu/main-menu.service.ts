import { inject, Injectable } from "@angular/core";
import { Router } from "@angular/router";

/** Every entry of the main menu bar (Home, Race Setup, Customization, Settings, Help). */
export type MainMenuAction =
  | "race-day-setup"
  | "resume-saved-race"
  | "race-history"
  | "elo-explorer"
  | "quit"
  | "drivers"
  | "teams"
  | "cars"
  | "track"
  | "race-formats"
  | "events"
  | "seasons"
  | "demo"
  | "layout-editor"
  | "theme-editor"
  | "custom-ui"
  | "assets"
  | "server"
  | "databases"
  | "export-settings"
  | "import-settings"
  | "check-updates"
  | "help-center"
  | "keyboard-shortcuts"
  | "about";

export type MainMenuHandler = (action: MainMenuAction) => void;

/** Pages the menu can open from anywhere, without the Race Day Setup page. */
const ROUTES: Partial<Record<MainMenuAction, string>> = {
  "race-day-setup": "/raceday-setup",
  "race-history": "/race-history",
  "elo-explorer": "/elo-explorer",
  drivers: "/driver-editor",
  teams: "/team-editor",
  cars: "/car-editor",
  track: "/track-editor",
  "race-formats": "/race-editor",
  events: "/event-editor",
  seasons: "/season-editor",
  "layout-editor": "/layout-editor",
  "theme-editor": "/theme-editor",
  "custom-ui": "/ui-editor",
  assets: "/asset-manager",
  databases: "/database-manager",
};

/** Which top menu and entry a page belongs to, for the "you are here" mark. */
const PAGE_PLACE: Record<string, { menu: string; action?: MainMenuAction }> = {
  "/raceday-setup": { menu: "home", action: "race-day-setup" },
  "/race-history": { menu: "home", action: "race-history" },
  "/elo-explorer": { menu: "home", action: "elo-explorer" },
  "/driver-editor": { menu: "racers", action: "drivers" },
  "/team-editor": { menu: "racers", action: "teams" },
  "/car-editor": { menu: "racers", action: "cars" },
  "/car-stats": { menu: "racers", action: "cars" },
  "/track-editor": { menu: "setup", action: "track" },
  "/race-editor": { menu: "setup", action: "race-formats" },
  "/custom-rotation-editor": { menu: "setup", action: "race-formats" },
  "/event-editor": { menu: "setup", action: "events" },
  "/season-editor": { menu: "setup", action: "seasons" },
  "/layout-editor": { menu: "customize", action: "layout-editor" },
  "/theme-editor": { menu: "customize", action: "theme-editor" },
  "/ui-editor": { menu: "customize", action: "custom-ui" },
  "/asset-manager": { menu: "customize", action: "assets" },
  "/database-manager": { menu: "settings", action: "databases" },
};

/** The top menu and entry the page at this URL belongs to, if any. */
export function mainMenuPlace(
  url: string,
): { menu: string; action?: MainMenuAction } | null {
  const path = (url || "").split(/[?#]/)[0];
  return PAGE_PLACE[path] ?? null;
}

/** Editors that return to the page they were opened from. */
const WITH_RETURN_URL = new Set<MainMenuAction>([
  "layout-editor",
  "theme-editor",
]);

/**
 * Runs main menu actions. The Race Day Setup page registers a handler while it
 * is open, so its menu behaves exactly as before. On every other page the menu
 * opens pages directly; actions that need the Race Day Setup page (dialogs such
 * as Server or About, Quit, saved races) go there first and run once it opens.
 */
@Injectable({ providedIn: "root" })
export class MainMenuService {
  private readonly router = inject(Router);
  private handler: MainMenuHandler | null = null;
  private pending: MainMenuAction | null = null;

  /** Registers the Race Day Setup handler. Returns the unregister function. */
  register(handler: MainMenuHandler): () => void {
    this.handler = handler;
    return () => {
      if (this.handler === handler) this.handler = null;
    };
  }

  /** The action to run once the Race Day Setup page has opened, if any. */
  takePending(): MainMenuAction | null {
    const action = this.pending;
    this.pending = null;
    return action;
  }

  run(action: MainMenuAction): void {
    if (this.handler) {
      this.handler(action);
      return;
    }
    const route = ROUTES[action];
    const currentUrl = (this.router.url || "").split("?")[0];
    if (route) {
      if (route === currentUrl) return;
      if (WITH_RETURN_URL.has(action)) {
        this.router.navigate([route], {
          queryParams: { returnUrl: currentUrl || "/raceday-setup" },
        });
      } else {
        this.router.navigate([route]);
      }
      return;
    }
    this.pending = action;
    this.router.navigate(["/raceday-setup"]);
  }
}
