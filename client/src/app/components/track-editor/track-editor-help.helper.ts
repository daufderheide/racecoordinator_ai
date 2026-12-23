import { QueryList } from "@angular/core";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { getEditorToolbarHelpStep } from "@app/components/shared/toolbar/toolbar.component";
import { ArduinoEditorComponent } from "@app/components/track-editor/arduino-editor/arduino-editor.component";
import { BartEditorComponent } from "@app/components/track-editor/bart-editor/bart-editor.component";
import { DsEditorComponent } from "@app/components/track-editor/ds-editor/ds-editor.component";
import { PhidgetEditorComponent } from "@app/components/track-editor/phidget-editor/phidget-editor.component";
import { TrakmateEditorComponent } from "@app/components/track-editor/trakmate-editor/trakmate-editor.component";
import {
  ArduinoConfig,
  BartConfig,
  DsConfig,
  PhidgetConfig,
  TrackmateConfig,
} from "@app/models/track";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

export interface TrackEditorHelpEditors {
  arduinoEditors?: QueryList<ArduinoEditorComponent>;
  bartEditors?: QueryList<BartEditorComponent>;
  phidgetEditors?: QueryList<PhidgetEditorComponent>;
  trakmateEditors?: QueryList<TrakmateEditorComponent>;
  dsEditors?: QueryList<DsEditorComponent>;
}

export interface TrackEditorHelpConfigs {
  arduinoConfigs?: ArduinoConfig[];
  bartConfigs?: BartConfig[];
  phidgetConfigs?: PhidgetConfig[];
  trackmateConfigs?: TrackmateConfig[];
  dsConfigs?: DsConfig[];
}

function scrollElementToTopOfPreview(targetId: string): void {
  const element = document.getElementById(targetId);
  const container =
    document.querySelector(".track-sections-wrapper") ??
    document.querySelector(".preview-panel");
  if (element && container) {
    const topPos =
      element.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop;
    container.scrollTo({
      top: Math.max(0, topPos - 12),
      behavior: "auto",
    });
  }
}

export class TrackEditorHelpHelper {
  static getBaseHelpSteps(
    translationService: TranslationService,
    sectionsExpanded?: {
      general?: boolean;
      interfaces?: boolean;
      lanes?: boolean;
    },
    nav?: EditorCardNav,
  ): GuideStep[] {
    const t = translationService;
    return [
      // 1) Track editor: Overview with link to help center
      {
        title: t.translate("TE_HELP_WELCOME_TITLE"),
        content: t.translate("TE_HELP_WELCOME_CONTENT"),
        position: "center",
      },
      // 2) Select track: Highlight selector and count
      {
        targetId: "editor-object-nav",
        selector: "#editor-object-nav",
        title: t.translate("TE_HELP_SELECTOR_TITLE"),
        content: t.translate("TE_HELP_SELECTOR_CONTENT"),
        position: "bottom",
      },
      // 3) Toolbar: Standard toolbar step pointing directly to pencil
      getEditorToolbarHelpStep(t, true),
      // 4) LHS: Track name & section navigation menu
      {
        targetId: "track-config-panel",
        selector: "#track-config-panel",
        title: t.translate("TE_HELP_NAV_TITLE"),
        content: t.translate("TE_HELP_NAV_CONTENT"),
        position: "right",
      },
      // 5) Track & Lanes card: Section count and scale
      {
        targetId: "track-general-settings",
        selector: "#track-general-settings",
        title: t.translate("TE_HELP_LHS_TITLE"),
        content: t.translate("TE_HELP_LHS_CONTENT"),
        position: "left",
        onEnter: () => {
          nav?.highlightForHelp("track-general-settings");
        },
      },
      // 6) Lane expander: Highlight expander and contents, onEnter expand
      {
        targetId: "lane-editor-section",
        selector: "#lane-editor-section",
        title: t.translate("TE_HELP_LANES_TITLE"),
        content: t.translate("TE_HELP_LANES_CONTENT"),
        position: "left",
        onEnter: () => {
          if (sectionsExpanded) {
            sectionsExpanded.lanes = true;
          }
          nav?.highlightForHelp("track-general-settings");
        },
      },
      // 7) Interface list: Highlight hardware tiles, onEnter expand
      {
        targetId: "interface-list-section",
        selector: "#interface-list-section",
        title: t.translate("TE_HELP_INTERFACE_LIST_TITLE"),
        content: t.translate("TE_HELP_INTERFACE_LIST_CONTENT"),
        position: "left",
        onEnter: () => {
          if (sectionsExpanded) {
            sectionsExpanded.interfaces = true;
          }
          nav?.highlightForHelp("interface-list-section");
        },
      },
    ];
  }

  static getInterfaceHelpSteps(
    translationService: TranslationService,
    editors: TrackEditorHelpEditors,
    configs: TrackEditorHelpConfigs,
    nav?: EditorCardNav,
  ): GuideStep[] {
    const steps: GuideStep[] = [];

    if (configs.arduinoConfigs && configs.arduinoConfigs.length > 0) {
      steps.push(this.buildArduinoHelpStep(translationService, editors, nav));
    }
    if (configs.trackmateConfigs && configs.trackmateConfigs.length > 0) {
      steps.push(this.buildTrackmateHelpStep(translationService, editors, nav));
    }
    if (configs.phidgetConfigs && configs.phidgetConfigs.length > 0) {
      steps.push(this.buildPhidgetHelpStep(translationService, editors, nav));
    }
    if (configs.bartConfigs && configs.bartConfigs.length > 0) {
      steps.push(this.buildBartHelpStep(translationService, editors, nav));
    }
    if (configs.dsConfigs && configs.dsConfigs.length > 0) {
      steps.push(this.buildDsHelpStep(translationService, editors, nav));
    }

    return steps;
  }

  private static buildArduinoHelpStep(
    t: TranslationService,
    editors: TrackEditorHelpEditors,
    nav?: EditorCardNav,
  ): GuideStep {
    return {
      targetId: "interface-arduino-0",
      selector: "#interface-arduino-0",
      title: t.translate("TE_HELP_ARDUINO_TITLE"),
      content: t.translate("TE_HELP_ARDUINO_CONTENT"),
      position: "left",
      onEnter: () => {
        nav?.highlightForHelp("interface-arduino-0");
        const firstArduino = editors.arduinoEditors?.first;
        if (firstArduino) {
          firstArduino.sectionsExpanded = {
            arduino: true,
            main: false,
            wiring: false,
            digital: false,
            analog: false,
            voltage: false,
            leds: false,
          };
          firstArduino.ledStringExpanded = [];
          (firstArduino as any).cdr?.detectChanges?.();
        }
        scrollElementToTopOfPreview("interface-arduino-0");
      },
    };
  }

  private static buildTrackmateHelpStep(
    t: TranslationService,
    editors: TrackEditorHelpEditors,
    nav?: EditorCardNav,
  ): GuideStep {
    return {
      targetId: "interface-trackmate-0",
      selector: "#interface-trackmate-0",
      title: t.translate("TE_HELP_TRAKMATE_TITLE"),
      content: t.translate("TE_HELP_TRAKMATE_CONTENT"),
      position: "left",
      onEnter: () => {
        nav?.highlightForHelp("interface-trackmate-0");
        const firstTrackmate = editors.trakmateEditors?.first;
        if (firstTrackmate) {
          firstTrackmate.sectionsExpanded = {
            trakmate: true,
            main: false,
            rw: false,
          };
          (firstTrackmate as any).cdr?.detectChanges?.();
        }
        scrollElementToTopOfPreview("interface-trackmate-0");
      },
    };
  }

  private static buildPhidgetHelpStep(
    t: TranslationService,
    editors: TrackEditorHelpEditors,
    nav?: EditorCardNav,
  ): GuideStep {
    return {
      targetId: "interface-phidget-0",
      selector: "#interface-phidget-0",
      title: t.translate("TE_HELP_PHIDGET_TITLE"),
      content: t.translate("TE_HELP_PHIDGET_CONTENT"),
      position: "left",
      onEnter: () => {
        nav?.highlightForHelp("interface-phidget-0");
        const firstPhidget = editors.phidgetEditors?.first;
        if (firstPhidget) {
          firstPhidget.sectionsExpanded = {
            phidget: true,
            main: false,
            wiring: false,
            pins: false,
            digitalIn: false,
            digitalOut: false,
          };
          (firstPhidget as any).cdr?.detectChanges?.();
        }
        scrollElementToTopOfPreview("interface-phidget-0");
      },
    };
  }

  private static buildBartHelpStep(
    t: TranslationService,
    editors: TrackEditorHelpEditors,
    nav?: EditorCardNav,
  ): GuideStep {
    return {
      targetId: "interface-bart-0",
      selector: "#interface-bart-0",
      title: t.translate("TE_HELP_BART_TITLE"),
      content: t.translate("TE_HELP_BART_CONTENT"),
      position: "left",
      onEnter: () => {
        nav?.highlightForHelp("interface-bart-0");
        const firstBart = editors.bartEditors?.first;
        if (firstBart) {
          firstBart.sectionsExpanded = {
            bart: true,
            main: false,
            rw: false,
          };
          (firstBart as any).cdr?.detectChanges?.();
        }
        scrollElementToTopOfPreview("interface-bart-0");
      },
    };
  }

  private static buildDsHelpStep(
    t: TranslationService,
    editors: TrackEditorHelpEditors,
    nav?: EditorCardNav,
  ): GuideStep {
    return {
      targetId: "interface-ds-0",
      selector: "#interface-ds-0",
      title: t.translate("TE_HELP_DS_TITLE"),
      content: t.translate("TE_HELP_DS_CONTENT"),
      position: "left",
      onEnter: () => {
        nav?.highlightForHelp("interface-ds-0");
        const firstDs = editors.dsEditors?.first;
        if (firstDs) {
          firstDs.ensureSectionsExpanded();
          (firstDs as any).cdr?.detectChanges?.();
        }
        scrollElementToTopOfPreview("interface-ds-0");
      },
    };
  }

  static getHelpSteps(
    translationService: TranslationService,
    editors: TrackEditorHelpEditors,
    configs: TrackEditorHelpConfigs,
    sectionsExpanded?: {
      general?: boolean;
      interfaces?: boolean;
      lanes?: boolean;
    },
    nav?: EditorCardNav,
  ): GuideStep[] {
    return [
      ...TrackEditorHelpHelper.getBaseHelpSteps(
        translationService,
        sectionsExpanded,
        nav,
      ),
      ...TrackEditorHelpHelper.getInterfaceHelpSteps(
        translationService,
        editors,
        configs,
        nav,
      ),
    ];
  }

  static getToolbarHelpSteps(
    translationService: TranslationService,
  ): GuideStep[] {
    return [getEditorToolbarHelpStep(translationService, true)];
  }

  static ensureSectionsExpandedForHelp(
    sectionsExpanded: {
      general?: boolean;
      interfaces?: boolean;
      lanes?: boolean;
    },
    hasLanes: boolean,
    _editors?: TrackEditorHelpEditors,
    _configs?: TrackEditorHelpConfigs,
  ): boolean {
    let changed = false;

    if (sectionsExpanded && !sectionsExpanded.lanes && hasLanes) {
      sectionsExpanded.lanes = true;
      changed = true;
    }

    if (sectionsExpanded && !sectionsExpanded.interfaces) {
      sectionsExpanded.interfaces = true;
      changed = true;
    }

    return changed;
  }
}
