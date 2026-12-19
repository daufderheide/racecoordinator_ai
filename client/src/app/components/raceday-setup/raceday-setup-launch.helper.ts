import { Event as EventModel } from "@app/models/event";
import { Race } from "@app/models/race";
import { Settings } from "@app/models/settings";
import { TranslationService } from "@app/services/translation.service";

import { RacedaySetupCarsHelper } from "./raceday-setup-cars.helper";
import { RacedaySetupPredictionHelper } from "./raceday-setup-prediction.helper";

export interface ParsedInitializeRaceError {
  errorTitle: string;
  errorMessage: string;
  errorMessageParams: Record<string, string>;
}

export class RacedaySetupLaunchHelper {
  static toggleDropdown(host: any, event: Event): void {
    event.stopPropagation();
    if (host.isDropdownOpen) {
      RacedaySetupLaunchHelper.closeDropdown(host);
      host.cdr.detectChanges();
      return;
    }
    RacedaySetupLaunchHelper.openDropdown(host);
  }

  static openDropdown(host: any, resetSearch: boolean = true): void {
    host.closeFileDropdown();
    host.closeConfigDropdown();
    host.closeCustomizeDropdown();
    host.closeOptionsDropdown();
    host.closeHelpDropdown();
    if (resetSearch) {
      host.raceSearchQuery = "";
    }
    host.isDropdownOpen = true;
    RacedaySetupLaunchHelper.syncRaceDropdownActiveIndex(host);
    host.cdr.detectChanges();
    RacedaySetupLaunchHelper.focusRaceSearchInput(host);
    RacedaySetupLaunchHelper.scrollActiveRaceOptionIntoView(host);
  }

  static closeDropdown(host: any, restoreTriggerFocus: boolean = false): void {
    const wasOpen = host.isDropdownOpen;
    host.isDropdownOpen = false;
    host.isEventDropdownOpen = false;
    host.raceSearchQuery = "";
    host.raceDropdownActiveIndex = -1;
    if (wasOpen && restoreTriggerFocus) {
      host.cdr.detectChanges();
      host.raceDropdownTrigger?.nativeElement?.focus?.();
    }
  }

  static focusRaceSearchInput(host: any): void {
    const input = host.raceSearchInput?.nativeElement as
      | HTMLInputElement
      | undefined;
    if (!input) return;
    input.focus?.();
    const len = input.value?.length || 0;
    if (typeof input.setSelectionRange === "function") {
      input.setSelectionRange(len, len);
    }
  }

  static syncRaceDropdownActiveIndex(host: any): void {
    const races: Race[] = host.filteredRaces || [];
    const events: EventModel[] = host.filteredEvents || [];
    const total = races.length + events.length;
    if (total === 0) {
      host.raceDropdownActiveIndex = -1;
      return;
    }

    if (host.raceSearchQuery?.trim()) {
      host.raceDropdownActiveIndex = 0;
      return;
    }

    if (host.selectedRace) {
      const idx = races.findIndex(
        (r) => r.entity_id === host.selectedRace.entity_id,
      );
      if (idx !== -1) {
        host.raceDropdownActiveIndex = idx;
        return;
      }
    }

    if (host.selectedEvent) {
      const idx = events.findIndex(
        (e) => e.entity_id === host.selectedEvent.entity_id,
      );
      if (idx !== -1) {
        host.raceDropdownActiveIndex = races.length + idx;
        return;
      }
    }

    host.raceDropdownActiveIndex = 0;
  }

  static moveRaceDropdownActiveIndex(host: any, delta: number): void {
    const total =
      (host.filteredRaces?.length || 0) + (host.filteredEvents?.length || 0);
    if (total === 0) {
      host.raceDropdownActiveIndex = -1;
      return;
    }
    if (host.raceDropdownActiveIndex < 0) {
      host.raceDropdownActiveIndex = delta > 0 ? 0 : total - 1;
    } else {
      host.raceDropdownActiveIndex = Math.min(
        Math.max(host.raceDropdownActiveIndex + delta, 0),
        total - 1,
      );
    }
    host.cdr.detectChanges();
    RacedaySetupLaunchHelper.scrollActiveRaceOptionIntoView(host);
  }

  static selectActiveRaceDropdownItem(
    host: any,
    restoreTriggerFocus: boolean = false,
  ): void {
    const races: Race[] = host.filteredRaces || [];
    const events: EventModel[] = host.filteredEvents || [];
    const total = races.length + events.length;
    if (total === 0) return;

    const idx =
      host.raceDropdownActiveIndex >= 0 && host.raceDropdownActiveIndex < total
        ? host.raceDropdownActiveIndex
        : 0;
    if (idx < races.length) {
      host.selectRace(races[idx]);
    } else {
      host.selectEvent(events[idx - races.length]);
    }
    if (restoreTriggerFocus) {
      host.raceDropdownTrigger?.nativeElement?.focus?.();
    }
  }

  static onSearchChange(host: any): void {
    if (host.raceSearchQuery || host.isDropdownOpen) {
      host.isDropdownOpen = true;
    }
    RacedaySetupLaunchHelper.syncRaceDropdownActiveIndex(host);
    host.cdr.detectChanges();
    if (host.isDropdownOpen) {
      RacedaySetupLaunchHelper.scrollActiveRaceOptionIntoView(host);
    }
  }

  static clearRaceSearch(host: any, event: Event): void {
    event.stopPropagation();
    host.raceSearchQuery = "";
    RacedaySetupLaunchHelper.syncRaceDropdownActiveIndex(host);
    host.cdr.detectChanges();
    RacedaySetupLaunchHelper.focusRaceSearchInput(host);
    RacedaySetupLaunchHelper.scrollActiveRaceOptionIntoView(host);
  }

  static onRaceTriggerKeydown(host: any, event: KeyboardEvent): void {
    if (host.isDropdownOpen) return;
    if (
      event.key === "Enter" ||
      event.key === " " ||
      event.key === "ArrowDown" ||
      event.key === "ArrowUp"
    ) {
      event.preventDefault();
      event.stopPropagation();
      RacedaySetupLaunchHelper.openDropdown(host);
      return;
    }
    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key.length === 1
    ) {
      event.preventDefault();
      event.stopPropagation();
      host.raceSearchQuery = event.key;
      RacedaySetupLaunchHelper.openDropdown(host, false);
    }
  }

  static onRaceSearchKeydown(host: any, event: KeyboardEvent): void {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      RacedaySetupLaunchHelper.moveRaceDropdownActiveIndex(host, 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      RacedaySetupLaunchHelper.moveRaceDropdownActiveIndex(host, -1);
    } else if (event.key === "Enter") {
      if (event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      RacedaySetupLaunchHelper.selectActiveRaceDropdownItem(host, true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      RacedaySetupLaunchHelper.closeDropdown(host, true);
      host.cdr.detectChanges();
    } else if (event.key === "Tab") {
      RacedaySetupLaunchHelper.closeDropdown(host, false);
      host.cdr.detectChanges();
    }
  }

  static scrollActiveRaceOptionIntoView(host: any): void {
    setTimeout(() => {
      if (!host.isDropdownOpen) return;
      const menu = host.raceDropdownMenu?.nativeElement as
        | HTMLElement
        | undefined;
      const activeEl = menu?.querySelector(
        ".dropdown-item.active",
      ) as HTMLElement | null;
      activeEl?.scrollIntoView?.({ block: "nearest" });
    }, 0);
  }

  static toggleEventDropdown(host: any, e: MouseEvent): void {
    e.stopPropagation();
    const newState = !host.isEventDropdownOpen;
    if (newState) {
      host.closeFileDropdown();
      host.closeConfigDropdown();
      host.closeCustomizeDropdown();
      host.closeOptionsDropdown();
      host.closeHelpDropdown();
      host.closeDropdown();
    }
    host.isEventDropdownOpen = newState;
    host.cdr.detectChanges();
  }

  static selectEvent(host: any, event: EventModel): void {
    host.selectedEvent = event;
    host.selectedRace = undefined;
    host.saveSettings();
    host.closeDropdown();
    host.cdr.detectChanges();
  }

  static selectRace(host: any, race: Race): void {
    host.selectedRace = race;
    host.selectedEvent = undefined;
    host.saveSettings();
    host.closeDropdown();
    host.cdr.detectChanges();
  }

  static saveSettings(host: any, updateRecent: boolean = false): void {
    const settings = host.settingsService.getSettings();

    const selectedId = host.isEventMode
      ? host.selectedEvent?.entity_id || ""
      : host.selectedRace?.entity_id || "";

    if (selectedId) {
      settings.selectedRaceId = selectedId;
      settings.isEventMode = host.isEventMode;

      if (updateRecent) {
        let recentRaceIds = settings.recentRaceIds || [];
        recentRaceIds = [
          selectedId,
          ...recentRaceIds.filter((id: string) => id !== selectedId),
        ];
        settings.recentRaceIds = recentRaceIds.slice(0, 2);
      }
    }

    settings.selectedDriverIds = host.selectedParticipants.map((p: any) =>
      host.getParticipantUniqueId(p),
    );
    settings.demoConfig = host.demoConfig;
    settings.selectedSeasonId = host.selectedSeason?.entity_id || "";

    host.settingsService.saveSettings(settings);

    if (updateRecent) {
      host.updateQuickStartRaces(settings.recentRaceIds);
    }

    RacedaySetupPredictionHelper.onLineupOrRaceChanged(host);
  }

  static parseInitializeRaceError(
    response: any,
    selectedRaceName: string,
    selectedEventName: string,
    translationService: TranslationService,
  ): ParsedInitializeRaceError {
    const errorTitle = "RDS_ERR_VALIDATION_TITLE";
    let errorMessage: string;
    let errorMessageParams: Record<string, string>;

    if (response.errorCode === "DUPE_INDIVIDUAL_TEAM") {
      errorMessage = "RDS_ERR_DRIVER_DUPE_IND_TEAM";
      errorMessageParams = {
        driver: response.driverName,
        team: response.teamNames.join(", "),
      };
    } else if (response.errorCode === "DUPE_MULTIPLE_TEAMS") {
      errorMessage = "RDS_ERR_DRIVER_DUPE_TEAMS";
      errorMessageParams = {
        driver: response.driverName,
        teams: response.teamNames.join(", "),
      };
    } else if (response.errorCode === "TRACK_DELETED") {
      errorMessage = "RDS_ERR_TRACK_DELETED";
      errorMessageParams = {
        race: selectedRaceName || selectedEventName || "",
      };
    } else if (response.errorCode === "LAYOUT_DELETED") {
      errorMessage = "RDS_ERR_LAYOUT_DELETED";
      errorMessageParams = {
        race: selectedRaceName || selectedEventName || "",
      };
    } else if (response.errorCode === "NO_CUSTOM_ROTATIONS") {
      errorMessage = "RDS_ERR_NO_CUSTOM_ROTATIONS";
      errorMessageParams = {};
    } else {
      errorMessage = response.errorCode || "Unknown error";
      errorMessageParams = {};
    }

    if (response.errorCode) {
      const translatedMessage = translationService.translate(
        errorMessage,
        errorMessageParams,
      );
      const fixKey =
        response.errorCode === "NO_CUSTOM_ROTATIONS"
          ? "RDS_ERR_NO_CUSTOM_ROTATIONS_FIX"
          : response.errorCode === "TRACK_DELETED"
            ? "RDS_ERR_TRACK_DELETED_FIX"
            : response.errorCode === "LAYOUT_DELETED"
              ? "RDS_ERR_LAYOUT_DELETED_FIX"
              : "RDS_ERR_START_RACE_FIX_DESCRIPTION";
      const fixDescription = translationService.translate(fixKey);
      errorMessage = translatedMessage + "\n\n" + fixDescription;
      errorMessageParams = {};
    }

    return { errorTitle, errorMessage, errorMessageParams };
  }

  static computeQuickStartRaces(
    recentRaceIds: string[] = [],
    localSettings: Settings | undefined,
    races: Race[],
    events: EventModel[],
  ): (Race | EventModel)[] {
    const quickStartRaces: (Race | EventModel)[] = [];

    if (recentRaceIds && recentRaceIds.length > 0) {
      for (const id of recentRaceIds) {
        const isSelected = localSettings && localSettings.selectedRaceId === id;
        const isEventPreferred = isSelected && localSettings.isEventMode;

        if (isEventPreferred) {
          const event = events.find((e) => e.entity_id === id);
          if (event) {
            quickStartRaces.push(event);
            continue;
          }
        }

        const race = races.find((r) => r.entity_id === id);
        if (race) {
          quickStartRaces.push(race);
        } else {
          const event = events.find((e) => e.entity_id === id);
          if (event) {
            quickStartRaces.push(event);
          }
        }
      }
    }

    if (quickStartRaces.length < 2) {
      const defaults = [
        races.find((r) => r.name.toLowerCase().includes("grand prix")),
        races.find((r) => r.name.toLowerCase().includes("time trial")),
      ].filter(
        (r) =>
          r !== undefined &&
          !quickStartRaces.some((qsr) => qsr.entity_id === r.entity_id),
      ) as Race[];

      for (const d of defaults) {
        if (quickStartRaces.length < 2) {
          quickStartRaces.push(d);
        }
      }
    }

    if (quickStartRaces.length < 2) {
      const remainingRaces = races.filter(
        (r) => !quickStartRaces.some((qsr) => qsr.entity_id === r.entity_id),
      );
      for (const r of remainingRaces) {
        if (quickStartRaces.length < 2) {
          quickStartRaces.push(r);
        }
      }
    }

    if (quickStartRaces.length < 2) {
      const remainingEvents = events.filter(
        (e) => !quickStartRaces.some((qsr) => qsr.entity_id === e.entity_id),
      );
      for (const e of remainingEvents) {
        if (quickStartRaces.length < 2) {
          quickStartRaces.push(e);
        }
      }
    }

    return quickStartRaces;
  }

  static selectQuickStartItem(host: any, item: any): void {
    if (!item) return;
    const isEventItem = item.races && Array.isArray(item.races);
    if (isEventItem) {
      const foundEvent = host.events.find(
        (e: EventModel) => e.entity_id === item.entity_id,
      );
      if (foundEvent) {
        host.selectEvent(foundEvent);
        return;
      }
    }
    const foundRace = host.races.find(
      (r: Race) => r.entity_id === item.entity_id,
    );
    if (foundRace) {
      host.selectRace(foundRace);
    } else {
      const foundEvent = host.events.find(
        (e: EventModel) => e.entity_id === item.entity_id,
      );
      if (foundEvent) {
        host.selectEvent(foundEvent);
      }
    }
  }

  /**
   * "Race Again" (raceday File menu): start the previously run race again with
   * the restored race/event, season and drivers, in the same mode (demo or
   * official). A leftover auto-save of the previous run is discarded, exactly as
   * if the user had answered "No" to the load-auto-save prompt. The request is
   * flagged as race_again, so the server refuses it unless the race is over.
   * https://github.com/daufderheide/racecoordinator_ai/issues/679
   */
  static raceAgain(host: any): void {
    const settings = host.settingsService.getSettings();
    RacedaySetupLaunchHelper.startRace(host, !!settings.lastStartIsDemo, {
      discardAutoSave: true,
      raceAgain: true,
    });
  }

  static startRace(
    host: any,
    isDemo: boolean,
    options?: { discardAutoSave?: boolean; raceAgain?: boolean },
  ): void {
    host.pendingRaceAgain = !!options?.raceAgain;
    if (
      !host.isEventMode &&
      host.selectedRace?.compatibility?.can_run === false
    ) {
      host.errorTitle = "RDS_ERR_CANNOT_RUN_RACE";
      host.errorMessage = "RD_MSG_CANNOT_RUN_INCOMPATIBLE";
      host.errorMessageParams = {};
      host.showErrorModal = true;
      host.cdr.detectChanges();
      return;
    }

    const hasSelection = host.isEventMode
      ? host.selectedEvent && host.selectedParticipants.length > 0
      : host.selectedRace && host.selectedParticipants.length > 0;

    if (hasSelection) {
      const raceId = host.isEventMode
        ? host.selectedEvent?.entity_id || ""
        : host.selectedRace!.entity_id;

      host.dataService.getSavedRaces(isDemo).subscribe({
        next: (races: any[]) => {
          const autoSaveFile = races.find(
            (f) => f.filename === `autosave_${raceId}.json`,
          );
          if (autoSaveFile) {
            host.autoSaveFileToLoad = autoSaveFile.filename;
            host.pendingIsDemo = isDemo;
            if (options?.discardAutoSave) {
              RacedaySetupLaunchHelper.onCancelAutoSave(host);
              return;
            }
            host.showAutoSavePrompt = true;
            host.cdr.detectChanges();
            return;
          }
          host.proceedWithStart(isDemo);
        },
        error: (err: any) => {
          host.logger.error("Failed to check for auto-save:", err);
          host.proceedWithStart(isDemo);
        },
      });
    }
  }

  static proceedWithStart(host: any, isDemo: boolean): void {
    const validationResult = host.validationService.validate(
      host.selectedParticipants,
      host.allTeams,
      host.allDrivers,
    );

    if (!validationResult.isValid) {
      host.errorTitle = "RDS_ERR_VALIDATION_TITLE";
      host.errorMessage = host.validationService.getErrorMessage(
        validationResult,
        host.translationService,
      );
      host.errorMessageParams = {};
      host.showErrorModal = true;
      host.cdr.detectChanges();
      return;
    }

    host.saveSettings(true);
    const settings = host.settingsService.getSettings();
    settings.lastStartIsDemo = isDemo;
    host.settingsService.saveSettings(settings);

    const raceId = host.isEventMode ? "" : host.selectedRace?.entity_id || "";
    const eventId = host.isEventMode
      ? host.selectedEvent?.entity_id || ""
      : undefined;
    const seasonId = host.selectedSeason?.entity_id || undefined;
    const demoConfig = isDemo
      ? host.demoConfig || host.dataService.getDefaultDemoConfig()
      : undefined;

    const raceAgain = !!host.pendingRaceAgain;
    const carChoices = RacedaySetupCarsHelper.launchChoices(host);
    const laneCarIds = RacedaySetupCarsHelper.launchLaneCarIds(host);
    host.pendingRaceAgain = false;

    const initializeObservable =
      eventId || seasonId
        ? host.dataService.initializeRace(
            raceId,
            settings.selectedDriverIds,
            isDemo,
            demoConfig,
            eventId,
            seasonId,
            raceAgain,
            carChoices,
            laneCarIds,
          )
        : host.dataService.initializeRace(
            raceId,
            settings.selectedDriverIds,
            isDemo,
            demoConfig,
            undefined,
            undefined,
            raceAgain,
            carChoices,
            laneCarIds,
          );

    initializeObservable.subscribe({
      next: (response: any) => {
        if (response.success) {
          host.router.navigate(["/raceday"]);
        } else {
          host.handleInitializeRaceError(response);
        }
      },
      error: (err: any) => host.logger.error("Failed to initialize race", err),
    });
  }

  static onConfirmEndRace(host: any): void {
    host.showEndRacePrompt = false;
    host.dataService.endRace().subscribe({
      next: (success: boolean) => {
        if (success) {
          host.logger.info("Race ended successfully");
        } else {
          host.logger.warn("Failed to end race");
        }
      },
      error: (err: any) => {
        host.logger.error("Error ending race", err);
      },
    });
  }

  static onConfirmAutoSave(host: any): void {
    host.showAutoSavePrompt = false;
    host.saveSettings(true);
    if (host.autoSaveFileToLoad) {
      host.dataService
        .loadRace(host.autoSaveFileToLoad, host.pendingIsDemo)
        .subscribe({
          next: () => host.router.navigate(["/raceday"]),
          error: (err: any) =>
            host.logger.error("Failed to load auto-save:", err),
        });
    }
  }

  static onCancelAutoSave(host: any): void {
    host.showAutoSavePrompt = false;
    if (host.autoSaveFileToLoad) {
      host.dataService
        .deleteSavedRace(host.autoSaveFileToLoad, host.pendingIsDemo)
        .subscribe({
          error: (err: any) =>
            host.logger.error("Failed to delete auto-save:", err),
        });
    }
    host.proceedWithStart(host.pendingIsDemo);
  }

  static handleRaceAgainRequest(host: any): void {
    if (!host.route?.snapshot?.queryParamMap?.get("raceAgain")) return;
    host.router.navigate([], {
      relativeTo: host.route,
      queryParams: { raceAgain: null },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
    RacedaySetupLaunchHelper.raceAgain(host);
  }

  static duplicateSelectedRace(host: any): void {
    if (!host.selectedRace?.entity_id) return;
    host.dataService.copyRace(host.selectedRace.entity_id).subscribe({
      next: (copied: any) => {
        host.dataService.getRaces().subscribe((races: Race[]) => {
          host.races = races;
          const found =
            races.find((r) => r.entity_id === copied.entity_id) || copied;
          host.selectRace(found);
          host.cdr.detectChanges();
        });
      },
      error: (err: any) => {
        host.logger.error("Failed to copy incompatible race", err);
        host.errorTitle = "RDS_ERR_CANNOT_RUN_RACE";
        host.errorMessage = err.error || err.message || "Unknown error";
        host.showErrorModal = true;
        host.cdr.detectChanges();
      },
    });
  }

  static handleInitializeRaceError(host: any, response: any): void {
    const err = RacedaySetupLaunchHelper.parseInitializeRaceError(
      response,
      host.selectedRace?.name || "",
      host.selectedEvent?.name || "",
      host.translationService,
    );
    host.errorTitle = err.errorTitle;
    host.errorMessage = err.errorMessage;
    host.errorMessageParams = err.errorMessageParams;
    host.showErrorModal = true;
    host.cdr.detectChanges();
  }

  static updateQuickStartRaces(host: any, recentRaceIds: string[] = []): void {
    host.quickStartRaces = RacedaySetupLaunchHelper.computeQuickStartRaces(
      recentRaceIds,
      host.settingsService?.getSettings(),
      host.races,
      host.events,
    ) as Race[];
  }
}
