import { ActivatedRoute, Router } from "@angular/router";
import { EditorTab } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

export interface RaceEditorSections {
  general: boolean;
  practice_format: boolean;
  start_method: boolean;
  scoring: boolean;
  points_scoring: boolean;
  season_points: boolean;
  heats: boolean;
  groups: boolean;
  fuel_analog: boolean;
  fuel_digital: boolean;
  team: boolean;
  crash_and_learn: boolean;
  tech_flags: boolean;
  media_images: boolean;
  media_audio: boolean;
  media_driver_audio: boolean;
}

export class RaceEditorUiHelper {
  static getRaceTabs(
    translationService: TranslationService,
    sectionsExpanded?: RaceEditorSections,
  ): EditorTab[] {
    return [
      {
        id: "general-section",
        label: translationService.translate("RE_GENERAL_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.general : false,
      },
      {
        id: "practice-format-section",
        label: translationService.translate("RE_PRACTICE_FORMAT_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.practice_format : false,
      },
      {
        id: "heats-section",
        label: translationService.translate("RE_HEATS_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.heats : false,
      },
      {
        id: "scoring-section",
        label: translationService.translate("RE_SCORING_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.scoring : false,
      },
      {
        id: "points-scoring-section",
        label: translationService.translate("RE_POINTS_SCORING_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.points_scoring : false,
      },
      {
        id: "group-section",
        label: translationService.translate("RE_GROUPS_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.groups : false,
      },
      {
        id: "start-method-section",
        label: translationService.translate("RE_START_METHOD_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.start_method : false,
      },
      {
        id: "team-options-section",
        label: translationService.translate("RE_TEAM_OPTIONS_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.team : false,
      },
      {
        id: "crash-and-learn-section",
        label: translationService.translate("RE_CNL_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.crash_and_learn : false,
      },
      {
        id: "tech-flags-section",
        label: translationService.translate("RE_TECH_FLAGS_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.tech_flags : false,
      },
      {
        id: "analog-fuel-section",
        label: translationService.translate("RE_ANALOG_FUEL_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.fuel_analog : false,
      },
      {
        id: "digital-fuel-outer-section",
        label: translationService.translate("RE_DIGITAL_FUEL_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.fuel_digital : false,
      },
      {
        id: "season-points-section",
        label: translationService.translate("SS_TITLE"),
        active: sectionsExpanded ? !!sectionsExpanded.season_points : false,
      },
      {
        id: "media-images-section",
        label: translationService.translate("RE_IMAGES_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.media_images : false,
      },
      {
        id: "media-audio-section",
        label: translationService.translate("RE_AUDIO_HEADER"),
        active: sectionsExpanded ? !!sectionsExpanded.media_audio : false,
      },
      {
        id: "media-driver-audio-section",
        label: translationService.translate("RE_DRIVER_AUDIO_OVERRIDES_HEADER"),
        active: sectionsExpanded
          ? !!sectionsExpanded.media_driver_audio
          : false,
      },
    ];
  }

  static navigateBack(
    route: ActivatedRoute,
    router: Router,
    onApproved: () => void,
  ): void {
    onApproved();
    sessionStorage.setItem("skipIntro", "true");
    const from = route.snapshot.queryParamMap.get("from");
    const returnUrl = route.snapshot.queryParamMap.get("returnUrl");
    if (returnUrl) {
      router.navigateByUrl(returnUrl);
      return;
    }
    if (from === "raceday-setup" || from === "raceday") {
      router.navigate(["/raceday-setup"], {
        queryParams: { skipIntro: "true" },
      });
      return;
    }
    router.navigate(["/raceday-setup"]);
  }
  static calculateScale(windowWidth: number, windowHeight: number): number {
    const targetWidth = 1600;
    const targetHeight = 900;
    const scaleX = windowWidth / targetWidth;
    const scaleY = windowHeight / targetHeight;
    const scale = Math.min(scaleX, scaleY);
    return scale <= 0 || isNaN(scale) ? 1 : scale;
  }

  static handleKeyboardEvent(
    event: KeyboardEvent,
    isEditMode: boolean,
    undo: () => void,
    redo: () => void,
  ): void {
    if (!isEditMode) return;
    if ((event.metaKey || event.ctrlKey) && event.key === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        redo();
      } else {
        undo();
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "y") {
      event.preventDefault();
      redo();
    }
  }

  static loadExpanderState(
    currentSections: RaceEditorSections,
  ): RaceEditorSections {
    try {
      const saved = localStorage.getItem("race_editor_expanders");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.fuel !== undefined) {
          parsed.fuel_analog = parsed.fuel;
          parsed.fuel_digital = parsed.fuel;
          delete parsed.fuel;
        }
        return { ...currentSections, ...parsed };
      }
    } catch {
      // Fallback to default
    }
    return currentSections;
  }

  static saveExpanderState(sections: RaceEditorSections): void {
    try {
      localStorage.setItem("race_editor_expanders", JSON.stringify(sections));
    } catch {
      // Storage unavailable
    }
  }

  static loadDriverCount(): number {
    try {
      const saved = localStorage.getItem("race_editor_driver_count");
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) {
          return parsed;
        }
      }
    } catch {
      // Storage error
    }
    return 4;
  }

  static saveDriverCount(count: number): void {
    try {
      localStorage.setItem("race_editor_driver_count", count.toString());
    } catch {
      // Storage unavailable
    }
  }

  /** A folded-or-not state of the left column (the menu). */
  static loadFolded(key: "nav"): boolean {
    try {
      return localStorage.getItem("race_editor_folded_" + key) === "true";
    } catch {
      return false;
    }
  }

  static saveFolded(key: "nav", folded: boolean): void {
    try {
      localStorage.setItem("race_editor_folded_" + key, String(folded));
    } catch {
      // Storage unavailable
    }
  }

  private static readonly SECTION_KEYS: Record<
    string,
    keyof RaceEditorSections
  > = {
    "general-section": "general",
    "practice-format-section": "practice_format",
    "start-method-section": "start_method",
    "scoring-section": "scoring",
    "points-scoring-section": "points_scoring",
    "season-points-section": "season_points",
    "heats-section": "heats",
    "group-section": "groups",
    "analog-fuel-section": "fuel_analog",
    "digital-fuel-outer-section": "fuel_digital",
    "team-options-section": "team",
    "crash-and-learn-section": "crash_and_learn",
    "tech-flags-section": "tech_flags",
    "media-images-section": "media_images",
    "media-audio-section": "media_audio",
    "media-driver-audio-section": "media_driver_audio",
  };

  /** The expanded-state key of a section, by its element id. */
  static sectionKeyOf(sectionId: string): keyof RaceEditorSections | undefined {
    return this.SECTION_KEYS[sectionId];
  }

  static scrollToAndExpandSection(
    tabId: string,
    sectionsExpanded: RaceEditorSections,
  ): void {
    const sectionKey = this.sectionKeyOf(tabId);
    if (sectionKey) {
      sectionsExpanded[sectionKey] = !sectionsExpanded[sectionKey];
      this.saveExpanderState(sectionsExpanded);
    }

    setTimeout(() => {
      const element = document.getElementById(tabId);
      const container = document.querySelector(".sections-wrapper");
      if (element && container) {
        const topPos =
          element.getBoundingClientRect().top -
          container.getBoundingClientRect().top +
          container.scrollTop;

        container.scrollTo({
          top: topPos - 24,
          behavior: "smooth",
        });
      } else if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  static areAllSectionsExpanded(sectionsExpanded: RaceEditorSections): boolean {
    return Object.values(sectionsExpanded).every(Boolean);
  }

  static toggleAllSections(
    sectionsExpanded: RaceEditorSections,
    forcedState?: boolean,
  ): void {
    const next =
      forcedState !== undefined
        ? forcedState
        : !this.areAllSectionsExpanded(sectionsExpanded);
    (Object.keys(sectionsExpanded) as Array<keyof RaceEditorSections>).forEach(
      (key) => {
        sectionsExpanded[key] = next;
      },
    );
    this.saveExpanderState(sectionsExpanded);
  }

  static toggleSection(
    sectionsExpanded: RaceEditorSections,
    section: keyof RaceEditorSections,
    forcedState?: boolean,
  ): void {
    sectionsExpanded[section] =
      typeof forcedState === "boolean"
        ? forcedState
        : !sectionsExpanded[section];
    this.saveExpanderState(sectionsExpanded);
  }

  static onToggleEditMode(component: any): void {
    if (!component.isEditMode) {
      if (component.selectedRace?.compatibility?.is_read_only) {
        alert(
          component.translationService.translate(
            "RE_ERROR_READ_ONLY_DOWNGRADE",
          ),
        );
        return;
      }
      component.isEditMode = true;
      component.focusNameInput();
      return;
    }
    if (component.isSaving) {
      component.transitionToReadOnlyOnSave = true;
      return;
    }
    if (component.isDirtyState()) {
      if (!component.isConfigValid()) {
        if (component.isNameDuplicate()) {
          alert(component.translationService.translate("RE_ERROR_NAME_EXISTS"));
        } else {
          alert(
            component.translationService.translate("RE_ERROR_NAME_REQUIRED"),
          );
        }
        return;
      }
      component.updateRace(false);
    } else {
      component.isEditMode = false;
    }
  }

  static onAddNewRace(component: any): void {
    if (component.isEditMode && component.isDirtyState()) {
      component.confirmDiscard().then((confirmed: boolean) => {
        if (confirmed) {
          component.startNewRace();
        }
      });
    } else {
      component.startNewRace();
    }
  }

  static onBackClicked(component: any): void {
    if (component.isConfigValid() && component.isDirtyState()) {
      component.navigateBackOnSave = true;
      component.updateRace();
    } else {
      component.onBack();
    }
  }

  static focusElementById(id: string): void {
    setTimeout(() => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.select();
      }
    }, 0);
  }

  static scrollElementToBottom(el?: HTMLElement | null): void {
    setTimeout(() => {
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 0);
  }

  static onSelectRaceById(component: any, id: string): void {
    if (component.isEditMode || component.selectedRaceId === id) return;
    const found = component.allRaces.find((r: any) => r.entity_id === id);
    if (!found) return;
    component.isSwitchingSelection = true;
    component.selectRace(found);
    component.navigationService.setLastEditedId("race", found.entity_id);
    component.router.navigate([], {
      relativeTo: component.route,
      queryParams: { id: found.entity_id },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }

  static handleConnectionLoss(component: any): void {
    const startTime = Date.now();
    const intervalId = setInterval(() => {
      if (!component.isConnectionLost) {
        clearInterval(intervalId);
        return;
      }
      if (Date.now() - startTime > 5000) {
        clearInterval(intervalId);
        component.router.navigate(["/raceday-setup"]);
      }
    }, 1000);
  }

  static openRaceEloExplorer(router: Router, selectedRaceId?: string): void {
    router.navigate(["/elo-explorer"], {
      queryParams:
        selectedRaceId && selectedRaceId !== "new"
          ? { scope: "race", raceId: selectedRaceId }
          : { scope: "race" },
    });
  }
}
