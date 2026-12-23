import { Track } from "@app/models/track";
import { TranslationService } from "@app/services/translation.service";
import {
  applyBestLapLevel,
  BestLapLevel,
  bestLapLevel,
} from "@app/utils/tech-flags.utils";

import {
  PracticeSets,
  RaceEditorPracticeHelper,
} from "./race-editor-practice.helper";
import {
  RaceEditorSummaries,
  RaceEditorSummaryHelper,
} from "./race-editor-summary.helper";
import { RaceEditorUiHelper } from "./race-editor-ui.helper";

/** An optional feature with a switch in its section card. */
export type RaceFeature =
  | "practice"
  | "groups"
  | "cnl"
  | "analogFuel"
  | "digitalFuel"
  | "techFlags";

/** What the section cards need from the Race Editor. */
export interface RaceCardsHost {
  editingRace: any;
  tracks: Track[];
  layouts: any[];
  generatedHeats: any[];
  customRotationAssets?: any[];
  hasDigitalFuel: boolean;
  translationService: TranslationService;
  getLayoutDisplayNameKey(layout: any): string;
}

/** The section cards' summaries and switches, and driver count stepping. */
export class RaceEditorCardsHelper {
  static summaries(host: RaceCardsHost): RaceEditorSummaries {
    const race = host.editingRace;
    const track = host.tracks.find(
      (t) => t.entity_id === race?.track_entity_id,
    );
    const layout = host.layouts.find((l) => l.entity_id === race?.layout_id);
    return RaceEditorSummaryHelper.build(
      race,
      {
        trackName: track?.name,
        layoutName: layout
          ? host.translationService.translate(
              host.getLayoutDisplayNameKey(layout),
            )
          : undefined,
        heatCount: host.generatedHeats?.length ?? 0,
        hasDigitalFuel: host.hasDigitalFuel,
        rotationAssets: host.customRotationAssets,
      },
      host.translationService,
    );
  }

  static featureEnabled(
    race: any,
    hasDigitalFuel: boolean,
  ): Record<RaceFeature, boolean> {
    return {
      practice: !!race?.practice,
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
    if (feature === "practice") {
      if (!race) return false;
      // Practice races start excluded from driver rankings; user can re-enable rankings (#1252).
      race.practice = enabled;
      race.exclude_from_rankings = enabled;
      if (!enabled) RaceEditorPracticeHelper.onPracticeOff(race);
      return true;
    }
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
      "practice-format-section": f.practice,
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
}

/**
 * The section cards and the left column, for the template: summaries, feature switches,
 * the menu's On/Off and what is folded.
 */
export class RaceEditorCards {
  private navStates?: Record<string, boolean>;
  navCollapsed = RaceEditorUiHelper.loadFolded("nav");
  /** Set while "Custom %" is picked, so a custom value equal to a preset stays custom. */
  techFlagsBestLapCustom = false;

  constructor(private readonly host: RaceCardsControllerHost) {}

  get summaries(): RaceEditorSummaries {
    return RaceEditorCardsHelper.summaries(this.host);
  }

  /** What Practice Format sets, so Heats and Scoring grey it out (#471). */
  get practiceSets(): PracticeSets {
    return RaceEditorPracticeHelper.sets(
      this.host.editingRace,
      this.host.customRotationAssets,
    );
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

  onNavCollapsedChange(collapsed: boolean): void {
    RaceEditorUiHelper.saveFolded("nav", collapsed);
  }

  get techFlagsBestLapLevel(): BestLapLevel {
    const flags = this.host.editingRace?.tech_flag_options;
    return flags ? bestLapLevel(flags, this.techFlagsBestLapCustom) : "medium";
  }

  setTechFlagsBestLapLevel(level: BestLapLevel): void {
    this.techFlagsBestLapCustom = level === "percent";
    applyBestLapLevel(this.host.editingRace.tech_flag_options, level);
    this.host.captureState();
  }

  stepDriverCount(delta: number): void {
    const current = this.host.driverCount;
    const next = RaceEditorCardsHelper.stepDriverCount(current, delta);
    if (next === current) return;
    this.host.driverCount = next;
    this.host.onDriverCountChange();
  }
}
