import { ChangeDetectorRef } from "@angular/core";
import {
  EditorNavScroll,
  SectionSelection,
} from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import {
  EditorNavGroup,
  EditorNavOption,
} from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

import { RaceEditorOptionsHelper } from "./race-editor-options.helper";
import {
  RaceEditorSections,
  RaceEditorUiHelper,
} from "./race-editor-ui.helper";

/** The Race Editor's menu: its sections in groups, by section id. */
export const RACE_NAV_GROUPS: {
  id: string;
  labelKey: string;
  items: string[];
}[] = [
  {
    id: "race",
    labelKey: "RE_NAV_GROUP_RACE",
    items: [
      "general-section",
      "practice-format-section",
      "heats-section",
      "group-section",
      "team-options-section",
      "crash-and-learn-section",
    ],
  },
  {
    id: "start-scoring",
    labelKey: "RE_NAV_GROUP_START_SCORING",
    items: ["start-method-section", "scoring-section"],
  },
  {
    id: "points",
    labelKey: "RE_NAV_GROUP_POINTS",
    items: ["points-scoring-section", "season-points-section"],
  },
  {
    id: "fuel",
    labelKey: "RE_NAV_GROUP_FUEL",
    items: ["analog-fuel-section", "digital-fuel-outer-section"],
  },
  {
    id: "media",
    labelKey: "RE_NAV_GROUP_MEDIA",
    items: [
      "media-images-section",
      "media-audio-section",
      "media-driver-audio-section",
    ],
  },
  {
    id: "extras",
    labelKey: "RE_NAV_GROUP_EXTRAS",
    items: ["tech-flags-section"],
  },
];

/** Only there for a practice (#471). */
export const PRACTICE_SECTION_ID = "practice-format-section";

/** Where the settings scroll; the section in view is worked out against it. */
const SECTIONS_CONTAINER = ".sections-wrapper";

export class RaceEditorNavHelper {
  /**
   * How long a menu click's smooth scroll may take. Until then the clicked section stays
   * highlighted: near the end of the page the scroll stops with a later section lowest in view.
   */
  static readonly SCROLL_SETTLE_MS = EditorNavScroll.SCROLL_SETTLE_MS;

  /** The menu's groups, with the sections' own titles. */
  static getNavGroups(
    translationService: TranslationService,
    practice = false,
  ): EditorNavGroup[] {
    const labels = new Map(
      RaceEditorUiHelper.getRaceTabs(translationService).map((t) => [
        t.id,
        t.label,
      ]),
    );
    return RACE_NAV_GROUPS.map((g) => ({
      id: g.id,
      label: translationService.translate(g.labelKey),
      items: g.items
        .filter((id) => labels.has(id))
        .filter((id) => practice || id !== PRACTICE_SECTION_ID)
        .map((id) => ({ id, label: labels.get(id)! })),
    })).filter((g) => g.items.length > 0);
  }

  /** The section the settings are scrolled to: the last one whose top has reached the top. */
  static sectionInView(
    container: Element | null,
    ids: string[] = RACE_NAV_GROUPS.flatMap((g) => g.items),
  ): string | null {
    return EditorNavScroll.sectionInView(container, ids);
  }

  /** Opens a section from the menu and scrolls to it. Unlike the old tabs, it never closes one. */
  static openSection(id: string, sectionsExpanded: RaceEditorSections): void {
    const key = RaceEditorUiHelper.sectionKeyOf(id);
    if (key && !sectionsExpanded[key]) {
      sectionsExpanded[key] = true;
      RaceEditorUiHelper.saveExpanderState(sectionsExpanded);
    }
    setTimeout(() => {
      this.scrollContainerTo(document.getElementById(id), 24);
    });
  }

  /**
   * Opens the option's section, scrolls to the option control, and highlights it briefly.
   * When the option's section is turned off or disabled (so its body stays collapsed),
   * scrolls to and highlights the collapsed expander instead.
   */
  static openOption(
    option: EditorNavOption,
    sectionsExpanded: RaceEditorSections,
  ): void {
    const key = RaceEditorUiHelper.sectionKeyOf(option.sectionId);
    if (key && !sectionsExpanded[key]) {
      sectionsExpanded[key] = true;
      RaceEditorUiHelper.saveExpanderState(sectionsExpanded);
    }
    setTimeout(() => {
      const optionEl = document.getElementById(option.id);
      const sectionEl = document.getElementById(option.sectionId);
      const target = optionEl ?? sectionEl;
      const isSectionOnly = !optionEl || option.id === option.sectionId;
      this.scrollContainerTo(target, isSectionOnly ? 24 : 96);

      const highlightEl =
        !isSectionOnly && optionEl
          ? (optionEl.closest(
              ".editor-section, .config-section, .scoring-column, .card-group, .heat-preview-drivers",
            ) ?? optionEl)
          : sectionEl;
      if (highlightEl) {
        this.flashHighlight(highlightEl);
      }
    });
  }

  private static flashHighlight(element: Element): void {
    EditorNavScroll.flashHighlight(element);
  }

  private static scrollContainerTo(
    element: HTMLElement | null,
    offsetTop: number,
  ): void {
    EditorNavScroll.scrollContainerTo(SECTIONS_CONTAINER, element, offsetTop);
  }
}

export interface RaceNavHost {
  sectionsExpanded: RaceEditorSections;
  translationService: TranslationService;
  cdr: ChangeDetectorRef;
  editingRace?: any;
}

/** Owns the Race Editor's left-column nav state, option catalog cache, and scroll tracking. */
export class RaceEditorNavState {
  activeSectionId: string | null = "general-section";
  activeOptionId: string | null = null;
  navScrollUntil = 0;
  private navGroups?: { key: string; groups: EditorNavGroup[] };
  private navOptions?: { key: string; options: EditorNavOption[] };
  private sectionLookupCache?: {
    key: string;
    lookup: Map<string, SectionSelection>;
  };

  constructor(private readonly host: RaceNavHost) {}

  private get practice(): boolean {
    return !!this.host.editingRace?.practice;
  }

  /** The menu depends on the language, and a practice has a card of its own. */
  private get cacheKey(): string {
    return `${this.host.translationService.translate("RE_NAV_GROUP_RACE")}|${this.practice}`;
  }

  get groups(): EditorNavGroup[] {
    const key = this.cacheKey;
    if (this.navGroups?.key !== key) {
      this.navGroups = {
        key,
        groups: RaceEditorNavHelper.getNavGroups(
          this.host.translationService,
          this.practice,
        ),
      };
    }
    return this.navGroups.groups;
  }

  get options(): EditorNavOption[] {
    const key = this.cacheKey;
    if (this.navOptions?.key !== key) {
      this.navOptions = {
        key,
        options: RaceEditorOptionsHelper.getNavOptions(
          this.host.translationService,
        ).filter((o) => this.practice || o.sectionId !== PRACTICE_SECTION_ID),
      };
    }
    return this.navOptions.options;
  }

  openSection(id: string): void {
    RaceEditorNavHelper.openSection(id, this.host.sectionsExpanded);
    this.activeSectionId = id;
    this.activeOptionId = null;
    this.navScrollUntil = Date.now() + RaceEditorNavHelper.SCROLL_SETTLE_MS;
    this.host.cdr.detectChanges();
  }

  openOption(option: EditorNavOption): void {
    RaceEditorNavHelper.openOption(option, this.host.sectionsExpanded);
    this.activeSectionId = option.sectionId;
    this.activeOptionId = option.id;
    this.navScrollUntil = Date.now() + RaceEditorNavHelper.SCROLL_SETTLE_MS;
    this.host.cdr.detectChanges();
  }

  onScroll(event: Event): void {
    if (Date.now() < this.navScrollUntil) return;
    const id = RaceEditorNavHelper.sectionInView(event.target as Element);
    if (id && id !== this.activeSectionId) this.activeSectionId = id;
  }

  /**
   * Highlights the section containing the clicked element.
   * Returns true when the active highlight changed.
   */
  onContentClick(event: Event): boolean {
    const boundary =
      event.currentTarget instanceof Element ? event.currentTarget : null;
    const hit = EditorNavScroll.sectionForTarget(
      event.target,
      this.sectionLookup(),
      boundary,
    );
    if (!hit) return false;
    const changed =
      hit.sectionId !== this.activeSectionId ||
      hit.childId !== this.activeOptionId;
    this.activeSectionId = hit.sectionId;
    this.activeOptionId = hit.childId;
    this.navScrollUntil = Date.now() + EditorNavScroll.CLICK_SETTLE_MS;
    if (changed) this.host.cdr.markForCheck();
    return changed;
  }

  private sectionLookup(): Map<string, SectionSelection> {
    const key = this.cacheKey;
    if (this.sectionLookupCache?.key !== key) {
      this.sectionLookupCache = {
        key,
        lookup: EditorNavScroll.buildSectionLookup(this.groups),
      };
    }
    return this.sectionLookupCache.lookup;
  }
}
