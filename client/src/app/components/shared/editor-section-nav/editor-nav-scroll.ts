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
}
