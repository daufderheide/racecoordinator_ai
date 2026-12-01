import { EditorNavGroup } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

import { RaceEditorSections, RaceEditorUiHelper } from "./race-editor-ui.helper";

/** The Race Editor's menu: its sections in groups, by section id. */
export const RACE_NAV_GROUPS: { id: string; labelKey: string; items: string[] }[] =
  [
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

  /** The menu's groups, with the sections' own titles. */
  static getNavGroups(translationService: TranslationService): EditorNavGroup[] {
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
      container.scrollTop + container.clientHeight >= container.scrollHeight - 2;
    if (atEnd) {
      const inView = ids
        .map((id) => ({ id, el: document.getElementById(id) }))
        .filter((s) => s.el && s.el.getBoundingClientRect().top < box.bottom)
        .sort(
          (a, b) =>
            b.el!.getBoundingClientRect().top - a.el!.getBoundingClientRect().top,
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
      const element = document.getElementById(id);
      const container = document.querySelector(SECTIONS_CONTAINER);
      if (element && container) {
        const topPos =
          element.getBoundingClientRect().top -
          container.getBoundingClientRect().top +
          container.scrollTop;
        container.scrollTo({ top: topPos - 24, behavior: "smooth" });
      } else if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }
}
