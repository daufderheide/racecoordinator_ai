import { Track } from "@app/models/track";
import { TranslationService } from "@app/services/translation.service";

import {
  RaceEditorSummaries,
  RaceEditorSummaryHelper,
} from "./race-editor-summary.helper";
import { RaceEditorUiHelper } from "./race-editor-ui.helper";

/** An optional feature with a switch in its section card. */
export type RaceFeature =
  | "groups"
  | "cnl"
  | "analogFuel"
  | "digitalFuel"
  | "techFlags";

/** What the section cards need from the Race Editor. */
export interface RaceCardsHost {
  editingRace: any;
  tracks: Track[];
  themes: any[];
  generatedHeats: any[];
  hasDigitalFuel: boolean;
  translationService: TranslationService;
  getThemeDisplayNameKey(theme: any): string;
}

/** The section cards' summaries and switches, and the heat preview's line. */
export class RaceEditorCardsHelper {
  static summaries(host: RaceCardsHost): RaceEditorSummaries {
    const race = host.editingRace;
    const track = host.tracks.find((t) => t.entity_id === race?.track_entity_id);
    const theme = host.themes.find((t) => t.entity_id === race?.theme_id);
    return RaceEditorSummaryHelper.build(
      race,
      {
        trackName: track?.name,
        themeName: theme
          ? host.translationService.translate(host.getThemeDisplayNameKey(theme))
          : undefined,
        heatCount: host.generatedHeats?.length ?? 0,
        hasDigitalFuel: host.hasDigitalFuel,
      },
      host.translationService,
    );
  }

  static featureEnabled(
    race: any,
    hasDigitalFuel: boolean,
  ): Record<RaceFeature, boolean> {
    return {
      groups: !!race?.group_options?.enabled,
      cnl: !!race?.crash_and_learn_options?.enabled,
      analogFuel: !!race?.fuel_options?.enabled && !hasDigitalFuel,
      digitalFuel: !!race?.digital_fuel_options?.enabled && hasDigitalFuel,
      techFlags: !!race?.tech_flag_options?.enabled,
    };
  }

  /** Switches a feature on or off; false when the race has no options for it. */
  static setFeatureEnabled(
    race: any,
    feature: RaceFeature,
    enabled: boolean,
  ): boolean {
    const options = {
      groups: race?.group_options,
      cnl: race?.crash_and_learn_options,
      analogFuel: race?.fuel_options,
      digitalFuel: race?.digital_fuel_options,
      techFlags: race?.tech_flag_options,
    }[feature];
    if (!options) return false;
    options.enabled = enabled;
    return true;
  }

  /** On or off for the menu, by section id. */
  static navItemStates(
    f: Record<RaceFeature, boolean>,
  ): Record<string, boolean> {
    return {
      "group-section": f.groups,
      "crash-and-learn-section": f.cnl,
      "analog-fuel-section": f.analogFuel,
      "digital-fuel-outer-section": f.digitalFuel,
      "tech-flags-section": f.techFlags,
    };
  }

  /** The previous object while the values are the same, so the menu doesn't redraw. */
  static keepIfSame<T>(previous: T | undefined, next: T): T {
    return previous && JSON.stringify(previous) === JSON.stringify(next)
      ? previous
      : next;
  }

  static heatPreviewSummary(
    ts: TranslationService,
    heatCount: number,
    driverCount: number,
  ): string {
    return [
      ts.translate("RE_SUM_HEATS", { count: heatCount }),
      ts.translate("RE_SUM_DRIVERS", { count: driverCount }),
    ].join(" · ");
  }

  /** The driver count one step up or down, from 1 to 100. */
  static stepDriverCount(current: number, delta: number): number {
    return Math.min(100, Math.max(1, (current || 0) + delta));
  }
}

/** What the cards controller needs on top of the summaries. */
export interface RaceCardsControllerHost extends RaceCardsHost {
  isEditMode: boolean;
  driverCount: number;
  captureState(): void;
  onDriverCountChange(): void;
  openSection(id: string): void;
}

/**
 * The section cards and the left column, for the template: summaries, feature switches,
 * the menu's On/Off, the heat preview and what is folded.
 */
export class RaceEditorCards {
  private navStates?: Record<string, boolean>;
  private heatPreviewFolded = RaceEditorUiHelper.loadFolded("heat_preview");
  navCollapsed = RaceEditorUiHelper.loadFolded("nav");

  constructor(private readonly host: RaceCardsControllerHost) {}

  get summaries(): RaceEditorSummaries {
    return RaceEditorCardsHelper.summaries(this.host);
  }

  get featureEnabled(): Record<RaceFeature, boolean> {
    return RaceEditorCardsHelper.featureEnabled(
      this.host.editingRace,
      this.host.hasDigitalFuel,
    );
  }

  get navItemStates(): Record<string, boolean> {
    const next = RaceEditorCardsHelper.navItemStates(this.featureEnabled);
    this.navStates = RaceEditorCardsHelper.keepIfSame(this.navStates, next);
    return this.navStates;
  }

  setFeatureEnabled(feature: RaceFeature, enabled: boolean): void {
    if (!this.host.isEditMode) return;
    const race = this.host.editingRace;
    if (RaceEditorCardsHelper.setFeatureEnabled(race, feature, enabled)) {
      this.host.captureState();
    }
  }

  get heatListCollapsed(): boolean {
    return this.heatPreviewFolded;
  }

  set heatListCollapsed(folded: boolean) {
    this.heatPreviewFolded = folded;
    RaceEditorUiHelper.saveFolded("heat_preview", folded);
  }

  onNavCollapsedChange(collapsed: boolean): void {
    RaceEditorUiHelper.saveFolded("nav", collapsed);
  }

  get heatPreviewSummary(): string {
    return RaceEditorCardsHelper.heatPreviewSummary(
      this.host.translationService,
      this.host.generatedHeats?.length ?? 0,
      this.host.driverCount,
    );
  }

  stepDriverCount(delta: number): void {
    const current = this.host.driverCount;
    const next = RaceEditorCardsHelper.stepDriverCount(current, delta);
    if (next === current) return;
    this.host.driverCount = next;
    this.host.onDriverCountChange();
  }

  /** Opens the Heats card and scrolls to its wide heat preview. */
  openHeatPreviewWide(): void {
    this.host.openSection("heats-section");
    setTimeout(() => {
      document
        .getElementById("heat-preview-wide")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }
}
