/**
 * Scroll helpers for editors with a section menu (Race Editor, Theme Editor): which section is in
 * view, scrolling a section or option into place, and briefly highlighting it.
 */

/** A section counts as in view once its top is this close to the container's top. */
const IN_VIEW_OFFSET = 80;
/** Part of the panel height a section title must pass to count as current. */
const IN_VIEW_SHARE = 1 / 3;

/** How long the search highlight stays on an option. */
const HIGHLIGHT_MS = 1800;

const highlightTimers = new WeakMap<Element, ReturnType<typeof setTimeout>>();

export interface SectionSelection {
  sectionId: string;
  childId: string | null;
}

export interface NavSectionNode {
  id: string;
  children?: readonly NavSectionNode[];
}

export class EditorNavScroll {
  /**
   * How long a menu click's smooth scroll may take. Until then the clicked section stays
   * highlighted: near the end of the page the scroll stops with a later section lowest in view.
   */
  static readonly SCROLL_SETTLE_MS = 1200;

  /**
   * Brief grace window after clicking inside a section so collapsing an expander near the
   * bottom of the page doesn't let the browser's scroll-clamp jump the highlight elsewhere.
   */
  static readonly CLICK_SETTLE_MS = 150;

  /**
   * Builds a lookup from every section and nested child element id to its top-level section id
   * and optional child id.
   */
  static buildSectionLookup(
    groups: readonly {
      sections?: readonly NavSectionNode[];
      items?: readonly NavSectionNode[];
    }[],
  ): Map<string, SectionSelection> {
    const map = new Map<string, SectionSelection>();
    const addChildren = (
      sectionId: string,
      nodes: readonly NavSectionNode[] | undefined,
    ) => {
      if (!nodes) return;
      for (const node of nodes) {
        map.set(node.id, { sectionId, childId: node.id });
        addChildren(sectionId, node.children);
      }
    };
    for (const group of groups) {
      const top = group.sections ?? group.items ?? [];
      for (const section of top) {
        map.set(section.id, { sectionId: section.id, childId: null });
        addChildren(section.id, section.children);
      }
    }
    return map;
  }

  /**
   * Walks up from the clicked target (stopping at `boundary`) to find the deepest matching
   * section or child section in `lookup`.
   */
  static sectionForTarget(
    target: EventTarget | null,
    lookup: ReadonlyMap<string, SectionSelection>,
    boundary?: Element | null,
  ): SectionSelection | null {
    if (!target || lookup.size === 0) return null;
    let el: Element | null =
      target instanceof Element
        ? target
        : ((target as Node | null)?.parentElement ?? null);
    while (el && el !== boundary) {
      if (el.id) {
        const hit = lookup.get(el.id);
        if (hit) return hit;
      }
      el = el.parentElement;
    }
    return null;
  }

  /** The section the settings are scrolled to: the last one whose top has reached the top. */
  static sectionInView(
    container: Element | null,
    ids: string[],
  ): string | null {
    if (!container) return null;
    const box = container.getBoundingClientRect();
    // A section is "current" once its title passes the upper third of the panel,
    // so the highlight follows the card that fills the screen, not one that only
    // shows its last lines at the top.
    const top =
      box.top +
      Math.max(IN_VIEW_OFFSET, container.clientHeight * IN_VIEW_SHARE);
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

  /** Smoothly scrolls the element to just below the top of the scrolling container. */
  static scrollContainerTo(
    containerSelector: string,
    element: HTMLElement | null,
    offsetTop: number,
  ): void {
    const container = document.querySelector(containerSelector);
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

  /** Briefly highlights an element; clicking the same option again replays it. */
  static flashHighlight(element: Element): void {
    const prevTimer = highlightTimers.get(element);
    if (prevTimer) {
      clearTimeout(prevTimer);
    }
    element.classList.remove("option-search-highlight");
    // Force reflow so re-clicking the same option replays the highlight animation.
    void (element as HTMLElement).offsetWidth;
    element.classList.add("option-search-highlight");
    const timer = setTimeout(() => {
      element.classList.remove("option-search-highlight");
      highlightTimers.delete(element);
    }, HIGHLIGHT_MS);
    highlightTimers.set(element, timer);
  }

  /**
   * Returns the option closest to `container`'s current scroll position so jumping from
   * search minimizes scrolling. Falls back to `options[0]` when no container or layout exists.
   */
  static nearestOption<T extends { id: string; sectionId: string }>(
    options: readonly T[],
    container: Element | null,
  ): T | undefined {
    if (options.length === 0) return undefined;
    if (!container) return options[0];
    const box = container.getBoundingClientRect();
    const currentTop = container.scrollTop;
    let best = options[0];
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const opt of options) {
      const optEl = document.getElementById(opt.id);
      const secEl = document.getElementById(opt.sectionId);
      const isSectionOnly =
        !optEl ||
        opt.id === opt.sectionId ||
        optEl.getBoundingClientRect().height === 0;
      const target = isSectionOnly ? secEl : optEl;
      if (!target) continue;
      const rect = target.getBoundingClientRect();
      if (rect.height === 0 && target !== secEl) continue;
      const offsetTop = isSectionOnly ? 24 : 96;
      const targetScrollTop = Math.max(
        0,
        rect.top - box.top + currentTop - offsetTop,
      );
      const distance = Math.abs(targetScrollTop - currentTop);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = opt;
      }
    }
    return best;
  }

  /**
   * Scrolls the nearest scrollable ancestor of `item` only when `item` sits outside its
   * visible bounds, keeping an already-visible item still.
   */
  static scrollItemIntoView(item: HTMLElement | null, padding = 8): void {
    if (!item) return;
    let parent = item.parentElement;
    while (parent) {
      const style = getComputedStyle(parent);
      const scrollable =
        (style.overflowY === "auto" || style.overflowY === "scroll") &&
        parent.scrollHeight > parent.clientHeight;
      if (scrollable) {
        const itemRect = item.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();
        if (itemRect.height === 0 || parentRect.height === 0) return;
        if (
          itemRect.top >= parentRect.top &&
          itemRect.bottom <= parentRect.bottom
        ) {
          return;
        }
        const top =
          itemRect.top < parentRect.top
            ? Math.max(
                0,
                parent.scrollTop - (parentRect.top - itemRect.top) - padding,
              )
            : Math.max(
                0,
                parent.scrollTop +
                  (itemRect.bottom - parentRect.bottom) +
                  padding,
              );
        if (typeof parent.scrollTo === "function") {
          parent.scrollTo({ top, behavior: "smooth" });
        } else {
          parent.scrollTop = top;
        }
        return;
      }
      parent = parent.parentElement;
    }
  }
}
