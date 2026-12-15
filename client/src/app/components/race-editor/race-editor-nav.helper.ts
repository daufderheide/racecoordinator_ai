import { ChangeDetectorRef } from "@angular/core";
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
    id: "extras",
    labelKey: "RE_NAV_GROUP_EXTRAS",
    items: ["tech-flags-section"],
  },
  {
    id: "media",
    labelKey: "RE_NAV_GROUP_MEDIA",
    items: ["media-images-section", "media-audio-section"],
  },
];

/** Where the settings scroll; the section in view is worked out against it. */
const SECTIONS_CONTAINER = ".sections-wrapper";

/** A section counts as in view once its top is this close to the container's top. */
const IN_VIEW_OFFSET = 80;

export class RaceEditorNavHelper {
  /**
   * How long a menu click's smooth scroll may take. Until then the clicked section stays
   * highlighted: near the end of the page the scroll stops with a later section lowest in view.
   */
  static readonly SCROLL_SETTLE_MS = 1200;
  private static readonly highlightTimers = new WeakMap<
    Element,
    ReturnType<typeof setTimeout>
  >();

  /** The menu's groups, with the sections' own titles. */
  static getNavGroups(
    translationService: TranslationService,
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
        .map((id) => ({ id, label: labels.get(id)! })),
    })).filter((g) => g.items.length > 0);
  }

  /** The section the settings are scrolled to: the last one whose top has reached the top. */
  static sectionInView(
    container: Element | null,
    ids: string[] = RACE_NAV_GROUPS.flatMap((g) => g.items),
  ): string | null {
    if (!container) return null;
    const box = container.getBoundingClientRect();
    const top = box.top + IN_VIEW_OFFSET;
    // Scrolled to the end, the last sections can't reach the top: take the lowest one in view.
    const atEnd =
      container.scrollHeight > container.clientHeight &&
      container.scrollTop + container.clientHeight >=
        container.scrollHeight - 2;
    if (atEnd) {
      const inView = ids
        .map((id) => ({ id, el: document.getElementById(id) }))
        .filter((s) => s.el && s.el.getBoundingClientRect().top < box.bottom)
        .sort(
          (a, b) =>
            b.el!.getBoundingClientRect().top -
            a.el!.getBoundingClientRect().top,
        );
      if (inView.length) return inView[0].id;
    }
    let current: { id: string; top: number } | null = null;
    let first: { id: string; top: number } | null = null;
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const elTop = el.getBoundingClientRect().top;
      if (!first || elTop < first.top) first = { id, top: elTop };
      if (elTop <= top && (!current || elTop > current.top)) {
        current = { id, top: elTop };
      }
    }
    return (current ?? first)?.id ?? null;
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
    const prevTimer = this.highlightTimers.get(element);
    if (prevTimer) {
      clearTimeout(prevTimer);
    }
    element.classList.remove("option-search-highlight");
    // Force reflow so re-clicking the same option replays the highlight animation.
    void (element as HTMLElement).offsetWidth;
    element.classList.add("option-search-highlight");
    const timer = setTimeout(() => {
      element.classList.remove("option-search-highlight");
      this.highlightTimers.delete(element);
    }, 1800);
    this.highlightTimers.set(element, timer);
  }

  private static scrollContainerTo(
    element: HTMLElement | null,
    offsetTop: number,
  ): void {
    const container = document.querySelector(SECTIONS_CONTAINER);
    if (element && container) {
      const topPos =
        element.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop;
      container.scrollTo({
        top: Math.max(0, topPos - offsetTop),
        behavior: "smooth",
      });
    } else if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
}

export interface RaceNavHost {
  sectionsExpanded: RaceEditorSections;
  translationService: TranslationService;
  cdr: ChangeDetectorRef;
}

/** Owns the Race Editor's left-column nav state, option catalog cache, and scroll tracking. */
export class RaceEditorNavState {
  activeSectionId: string | null = "general-section";
  activeOptionId: string | null = null;
  navScrollUntil = 0;
  private navGroups?: { lang: string; groups: EditorNavGroup[] };
  private navOptions?: { lang: string; options: EditorNavOption[] };

  constructor(private readonly host: RaceNavHost) {}

  get groups(): EditorNavGroup[] {
    const lang = this.host.translationService.translate("RE_NAV_GROUP_RACE");
    if (this.navGroups?.lang !== lang) {
      this.navGroups = {
        lang,
        groups: RaceEditorNavHelper.getNavGroups(this.host.translationService),
      };
    }
    return this.navGroups.groups;
  }

  get options(): EditorNavOption[] {
    const lang = this.host.translationService.translate("RE_NAV_GROUP_RACE");
    if (this.navOptions?.lang !== lang) {
      this.navOptions = {
        lang,
        options: RaceEditorOptionsHelper.getNavOptions(
          this.host.translationService,
        ),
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
}
