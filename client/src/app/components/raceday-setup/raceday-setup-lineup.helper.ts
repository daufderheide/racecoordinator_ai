import {
  laneCount,
  RacedayLayoutHost,
} from "@app/components/raceday-setup/layouts/raceday-layout";
import { MainMenuAction } from "@app/components/shared/main-menu/main-menu.service";

/** The part of the Race Day Setup page the line-up helpers work on. */
interface LineupHost extends Pick<
  RacedayLayoutHost,
  "tracks" | "selectedRace"
> {
  selectedParticipants: any[];
  filteredRacingParticipants: any[];
  saveSettings(): void;
}

/** Moves a racing driver to another place (lane) in the line-up. */
export function moveParticipant(host: LineupHost, from: number, to: number) {
  const list = [...host.selectedParticipants];
  if (from < 0 || from >= list.length) return;
  const target = Math.max(0, Math.min(to, list.length - 1));
  const [p] = list.splice(from, 1);
  list.splice(target, 0, p);
  host.selectedParticipants = list;
  host.saveSettings();
}

/** Swaps two racing drivers' places (lanes). */
export function swapParticipants(host: LineupHost, a: number, b: number) {
  const list = [...host.selectedParticipants];
  if (!list[a] || !list[b]) return;
  [list[a], list[b]] = [list[b], list[a]];
  host.selectedParticipants = list;
  host.saveSettings();
}

/**
 * Classic page: numbered "empty lane" slots after the racing drivers, so a
 * short list still shows how many lanes are free (not while searching).
 */
export function emptyLaneSlots(host: LineupHost): number[] {
  const racing = host.selectedParticipants.length;
  if (host.filteredRacingParticipants.length !== racing) return [];
  const free = laneCount(host) - racing;
  return Array.from({ length: Math.max(0, free) }, (_, k) => racing + k + 1);
}

/** Which page method each main menu entry runs on the Race Day Setup page. */
const MENU_METHODS: Partial<Record<MainMenuAction, string>> = {
  "resume-saved-race": "loadSavedRaces",
  "race-history": "openRaceHistory",
  "elo-explorer": "openEloExplorer",
  quit: "quit",
  drivers: "openDriverManager",
  teams: "openTeamManager",
  cars: "openCarManager",
  track: "openTrackManager",
  "race-formats": "openRaceManager",
  events: "openEventManager",
  seasons: "openSeasonManager",
  demo: "configureDemo",
  "layout-editor": "openLayoutEditor",
  "customize-ui": "configureCustomUI",
  assets: "openAssetManager",
  server: "openServerSettings",
  databases: "openDatabaseManager",
  "export-settings": "exportSettings",
  "import-settings": "triggerImportSettings",
  "check-updates": "onCheckForUpdates",
  "help-center": "openHelpCenter",
  about: "openAbout",
};

/** Runs an entry of the main menu bar on the Race Day Setup page. */
export function runSetupMenuAction(host: any, action: MainMenuAction): void {
  const method = MENU_METHODS[action];
  if (method) void host[method]();
}
