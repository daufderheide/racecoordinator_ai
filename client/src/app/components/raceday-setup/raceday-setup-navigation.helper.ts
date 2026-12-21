import { Season } from "@app/models/season";

import {
  isDriver,
  isTeam,
  Participant,
} from "./raceday-setup-participant.helper";

/** The five top menus of the Race Day Setup screen. */
export type SetupMenuId = "home" | "setup" | "customize" | "settings" | "help";

export class RacedaySetupNavigationHelper {
  static buildMenuItems(host: any): {
    id: SetupMenuId;
    label: string;
    tooltip: string;
    action: (event: MouseEvent) => void;
  }[] {
    return [
      {
        id: "home",
        label: "MENU_HOME",
        tooltip: "MENU_TOOLTIP_HOME",
        action: (event: MouseEvent) => host.toggleMenu("home", event),
      },
      {
        id: "setup",
        label: "MENU_RACE_SETUP",
        tooltip: "MENU_TOOLTIP_RACE_SETUP",
        action: (event: MouseEvent) => host.toggleMenu("setup", event),
      },
      {
        id: "customize",
        label: "MENU_CUSTOMIZATION",
        tooltip: "MENU_TOOLTIP_CUSTOMIZATION",
        action: (event: MouseEvent) => host.toggleMenu("customize", event),
      },
      {
        id: "settings",
        label: "MENU_SETTINGS",
        tooltip: "MENU_TOOLTIP_SETTINGS",
        action: (event: MouseEvent) => host.toggleMenu("settings", event),
      },
      {
        id: "help",
        label: "MENU_HELP",
        tooltip: "MENU_TOOLTIP_HELP",
        action: (event: MouseEvent) => host.toggleMenu("help", event),
      },
    ];
  }

  /** Closes every top menu before another one opens. */
  static closeAllMenus(host: any): void {
    host.closeFileDropdown();
    host.closeConfigDropdown();
    host.closeCustomizeDropdown();
    host.closeOptionsDropdown();
    host.closeHelpDropdown();
  }

  static isMenuOpen(host: any, id: SetupMenuId): boolean {
    switch (id) {
      case "home":
        return host.isFileDropdownOpen;
      case "setup":
        return host.isConfigDropdownOpen;
      case "customize":
        return host.isCustomizeDropdownOpen;
      case "settings":
        return host.isOptionsDropdownOpen;
      case "help":
        return host.isHelpDropdownOpen;
    }
  }

  static openMenu(host: any, id: SetupMenuId): void {
    switch (id) {
      case "home":
        host.isFileDropdownOpen = true;
        break;
      case "setup":
        host.isConfigDropdownOpen = true;
        break;
      case "customize":
        host.isCustomizeDropdownOpen = true;
        break;
      case "settings":
        host.isOptionsDropdownOpen = true;
        break;
      case "help":
        host.isHelpDropdownOpen = true;
        break;
    }
  }

  static toggleMenu(host: any, id: SetupMenuId, event: Event): void {
    event.stopPropagation();
    const wasOpen = RacedaySetupNavigationHelper.isMenuOpen(host, id);
    RacedaySetupNavigationHelper.closeAllMenus(host);
    if (!wasOpen) {
      RacedaySetupNavigationHelper.openMenu(host, id);
    }
    host.cdr.detectChanges();
  }

  static closeOptionsDropdown(host: any): void {
    host.isOptionsDropdownOpen = false;
    host.isLogDropdownOpen = false;
    host.isClientLogOpen = false;
    host.isServerLogOpen = false;
  }

  static toggleLogDropdown(host: any, event: Event): void {
    event.stopPropagation();
    host.isLogDropdownOpen = !host.isLogDropdownOpen;
    if (!host.isLogDropdownOpen) {
      host.isClientLogOpen = false;
      host.isServerLogOpen = false;
    }
    host.cdr.detectChanges();
  }

  static toggleClientLogDropdown(host: any, event: Event): void {
    event.stopPropagation();
    host.isClientLogOpen = !host.isClientLogOpen;
    if (host.isClientLogOpen) {
      host.isServerLogOpen = false;
    }
    host.cdr.detectChanges();
  }

  static toggleServerLogDropdown(host: any, event: Event): void {
    event.stopPropagation();
    host.isServerLogOpen = !host.isServerLogOpen;
    if (host.isServerLogOpen) {
      host.isClientLogOpen = false;
    }
    host.cdr.detectChanges();
  }

  static setClientLogLevel(host: any, level: string): void {
    const settings = host.settingsService.getSettings();
    settings.clientLogLevel = level;
    host.settingsService.saveSettings(settings);
    host.currentClientLogLevel = level;
    host.logger.setLevel(level as any);
    host.closeOptionsDropdown();
  }

  static setServerLogLevel(host: any, level: string): void {
    const settings = host.settingsService.getSettings();
    settings.serverLogLevel = level;
    host.settingsService.saveSettings(settings);
    host.currentServerLogLevel = level;
    host.dataService.setServerLogLevel(level).subscribe({
      next: () => host.logger.info(`Server log level set to ${level}`),
      error: (err: any) =>
        host.logger.error("Failed to set server log level", err),
    });
    host.closeOptionsDropdown();
  }

  static closeHelpDropdown(host: any): void {
    host.isHelpDropdownOpen = false;
  }

  static isAnyMenuDropdownOpen(host: any): boolean {
    return (
      host.isFileDropdownOpen ||
      host.isConfigDropdownOpen ||
      host.isCustomizeDropdownOpen ||
      host.isOptionsDropdownOpen ||
      host.isHelpDropdownOpen ||
      host.showErrorModal ||
      host.showDemoConfigModal ||
      host.demoConfigService?.isOpen() ||
      host.showRacingRosterDialog ||
      host.showQuitBlockedModal ||
      host.showEndRacePrompt ||
      host.showTrackEditorPrompt ||
      host.showAutoSavePrompt ||
      host.showLoadRaceModal ||
      host.isAboutModalVisible
    );
  }

  static onMenuItemHover(host: any, id: SetupMenuId): void {
    if (!host.isAnyMenuDropdownOpen()) return;
    if (RacedaySetupNavigationHelper.isMenuOpen(host, id)) return;
    RacedaySetupNavigationHelper.closeAllMenus(host);
    RacedaySetupNavigationHelper.openMenu(host, id);
    host.cdr.detectChanges();
  }

  static openDriverManager(host: any): void {
    host.closeConfigDropdown();
    if (host.selectedParticipantItem) {
      host.router.navigate(["/driver-editor"], {
        queryParams: { id: host.selectedParticipantItem.entity_id },
      });
    } else {
      host.router.navigate(["/driver-editor"]);
    }
  }

  static editParticipant(host: any, participant?: Participant | null): void {
    const target =
      participant ||
      host.selectedParticipantItem ||
      host.clickedParticipantItem;
    if (!target) return;
    sessionStorage.setItem("skipIntro", "true");
    const queryParams = {
      id: target.entity_id,
      edit: "true",
      from: "raceday-setup",
      returnUrl: "/raceday-setup",
    };
    if (isDriver(target)) {
      host.router.navigate(["/driver-editor"], { queryParams });
    } else if (isTeam(target)) {
      host.router.navigate(["/team-editor"], { queryParams });
    }
  }

  static openTeamManager(host: any): void {
    host.closeConfigDropdown();
    if (host.selectedParticipantItem) {
      host.router.navigate(["/team-editor"], {
        queryParams: { id: host.selectedParticipantItem.entity_id },
      });
    } else {
      host.router.navigate(["/team-editor"]);
    }
  }

  static openCarManager(host: any): void {
    host.closeConfigDropdown();
    host.router.navigate(["/car-editor"]);
  }

  static openTrackManager(host: any): void {
    host.closeConfigDropdown();
    if (host.isRaceRunning) {
      host.showTrackEditorPrompt = true;
      host.cdr.detectChanges();
    } else {
      host.router.navigate(["/track-editor"]);
    }
  }

  static openLayoutEditor(host: any): void {
    host.closeCustomizeDropdown();
    const returnUrl = host.router?.url
      ? host.router.url.split("?")[0]
      : "/raceday-setup";
    host.router.navigate(["/layout-editor"], {
      queryParams: { returnUrl },
    });
  }

  static configureCustomUI(host: any): void {
    host.closeOptionsDropdown();
    host.router.navigate(["/ui-editor"]);
  }

  static openHelpCenter(host: any): void {
    host.closeHelpDropdown();
    host.helpLinkService.openHelp("");
  }

  static openBugReport(host: any): void {
    host.closeHelpDropdown();
    host.bugReportService?.open("Raceday Setup");
  }

  static openAbout(host: any): void {
    host.closeHelpDropdown();
    host.requestAbout.emit();
  }

  static onConfirmTrackEditor(host: any): void {
    host.showTrackEditorPrompt = false;
    host.dataService.endRace().subscribe({
      next: (success: boolean) => {
        if (success) {
          host.logger.info(
            "Race ended successfully, navigating to track manager",
          );
          host.router.navigate(["/track-editor"]);
        } else {
          host.logger.warn("Failed to end race");
        }
      },
      error: (err: any) => {
        host.logger.error("Error ending race", err);
      },
    });
  }

  static editSelectedRace(host: any): void {
    if (!host.selectedRace) return;
    sessionStorage.setItem("skipIntro", "true");
    const queryParams: any = {
      id: host.selectedRace.entity_id,
      from: "raceday-setup",
      returnUrl: "/raceday-setup",
    };
    if (host.selectedParticipants?.length > 0) {
      queryParams.driverCount = host.selectedParticipants.length;
    }
    host.router.navigate(["/race-editor"], { queryParams });
  }

  static editSelectedEvent(host: any): void {
    if (!host.selectedEvent) return;
    sessionStorage.setItem("skipIntro", "true");
    const queryParams = {
      id: host.selectedEvent.entity_id,
      edit: "true",
      from: "raceday-setup",
      returnUrl: "/raceday-setup",
    };
    host.router.navigate(["/event-editor"], { queryParams });
  }

  static editSelectedSeason(host: any): void {
    if (!host.selectedSeason) return;
    sessionStorage.setItem("skipIntro", "true");
    const queryParams: any = {
      id: host.selectedSeason.entity_id,
      from: "raceday-setup",
      returnUrl: "/raceday-setup",
    };
    host.router.navigate(["/season-editor"], { queryParams });
  }

  static openRaceManager(host: any): void {
    const queryParams: any = host.selectedRace
      ? { id: host.selectedRace.entity_id }
      : {};
    if (host.selectedParticipants.length > 0) {
      queryParams.driverCount = host.selectedParticipants.length;
    }
    host.closeConfigDropdown();
    host.router.navigate(["/race-editor"], { queryParams });
  }

  /** Home > Race History: opens the Race History page. */
  static openRaceHistory(host: any): void {
    host.isFileDropdownOpen = false;
    host.router.navigate(["/race-history"]);
  }

  static openEventManager(host: any): void {
    const queryParams: any = host.selectedEvent
      ? { id: host.selectedEvent.entity_id }
      : {};
    host.closeConfigDropdown();
    host.router.navigate(["/event-editor"], { queryParams });
  }

  static onSeasonChange(host: any): void {
    host.calculateSeasonStandings();
    if (host.selectedSeason?.entity_id) {
      host.dataService
        .getSeasonStandings(host.selectedSeason.entity_id)
        .subscribe({
          next: (standings: any) => {
            host.seasonStandings = standings;
            host.cdr.detectChanges();
          },
          error: (err: any) => {
            host.logger.warn("Failed to fetch season standings", err);
          },
        });
    }
    host.saveSettings();
  }

  static selectSeason(host: any, season?: Season): void {
    host.selectedSeason = season;
    host.calculateSeasonStandings();
    if (season?.entity_id) {
      host.dataService.getSeasonStandings(season.entity_id).subscribe({
        next: (standings: any) => {
          if (host.selectedSeason?.entity_id === season.entity_id) {
            host.seasonStandings = standings;
            host.cdr.detectChanges();
          }
        },
        error: (err: any) => {
          host.logger.warn("Failed to fetch season standings", err);
        },
      });
    }
    host.saveSettings();
  }

  static compareSeasons(s1?: Season, s2?: Season): boolean {
    if (!s1 && !s2) return true;
    if (!s1 || !s2) return false;
    return s1.entity_id === s2.entity_id;
  }

  static openSeasonManager(host: any): void {
    const queryParams: any = host.selectedSeason
      ? { id: host.selectedSeason.entity_id }
      : {};
    host.closeConfigDropdown();
    host.router.navigate(["/season-editor"], { queryParams });
  }

  static onBrandingClick(host: any): void {
    RacedaySetupNavigationHelper.closeAllMenus(host);
    host.openHelpCenter();
  }

  static onBrandingKeyDown(host: any, event: KeyboardEvent): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      host.onBrandingClick();
    }
  }

  static onCheckForUpdates(host: any): void {
    if (host.isUpdateBannerVisible()) return;
    host.closeFileDropdown();
    host.closeOptionsDropdown();
    host.closeHelpDropdown();
    host.requestCheckForUpdates.emit();
  }

  static onChannelSelected(host: any, _channel: any): void {
    host.closeFileDropdown();
    host.closeOptionsDropdown();
    host.closeHelpDropdown();
    host.requestCheckForUpdates.emit();
  }
}
