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

export class EditorNavScroll {
  /**
   * How long a menu click's smooth scroll may take. Until then the clicked section stays
   * highlighted: near the end of the page the scroll stops with a later section lowest in view.
   */
  static readonly SCROLL_SETTLE_MS = 1200;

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
}
