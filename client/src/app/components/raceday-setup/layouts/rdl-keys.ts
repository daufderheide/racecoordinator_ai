import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";

import { RacedayLayoutHost } from "./raceday-layout";

/**
 * Keyboard support for the Race Day layouts, the same as Classic has:
 *
 * In the "Find a driver" box: Up/Down/Left/Right picks a driver, Enter adds them,
 * Shift+Enter (or Ctrl+Enter) adds everyone shown, Esc clears the search,
 * Ctrl+E edits the picked driver.
 *
 * On a lane (Tab to it): Delete, Backspace or Enter takes the driver out,
 * Up/Down moves to the next lane, Alt+Up/Down swaps with that lane,
 * Ctrl+E edits the driver.
 */
export class RdlKeys {
  /** The driver picked with arrow keys in the list of drivers to add. */
  active = 0;
  private poolNavigating = false;

  constructor(
    private readonly host: () => RacedayLayoutHost,
    private readonly pool: () => Participant[],
    private readonly clearSearch: () => void,
  ) {}

  /** Whether this driver in the list is the one Enter would add. */
  isActive(index: number): boolean {
    return index === this.clampedActive();
  }

  /** Keys typed in the "Find a driver" box. */
  onSearchKey(event: KeyboardEvent): void {
    const list = this.pool();
    const input = event.target as HTMLInputElement | undefined;
    if (isEditKey(event)) {
      const p = list[this.clampedActive()];
      if (p && this.host().editParticipant) {
        event.preventDefault();
        this.host().editParticipant!(p);
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        this.poolNavigating = true;
        this.moveVertical(1, input);
        break;
      case "ArrowUp":
        event.preventDefault();
        this.poolNavigating = true;
        this.moveVertical(-1, input);
        break;
      case "ArrowRight":
        if (this.shouldMovePoolHorizontal(1, input)) {
          event.preventDefault();
          this.poolNavigating = true;
          this.moveHorizontal(1, input);
        }
        break;
      case "ArrowLeft":
        if (this.shouldMovePoolHorizontal(-1, input)) {
          event.preventDefault();
          this.poolNavigating = true;
          this.moveHorizontal(-1, input);
        }
        break;
      case "Enter":
        event.preventDefault();
        if (event.shiftKey || event.ctrlKey || event.metaKey) {
          [...list].forEach((p) =>
            this.host().toggleParticipantSelection(p, false, input),
          );
          this.active = 0;
          this.poolNavigating = false;
        } else {
          const p = list[this.clampedActive()];
          if (p) this.host().toggleParticipantSelection(p, false, input);
          this.active = Math.min(this.active, Math.max(0, list.length - 2));
          this.scrollActive(input);
        }
        break;
      case "Escape":
        event.preventDefault();
        this.clearSearch();
        this.active = 0;
        this.poolNavigating = false;
        break;
      default:
        break;
    }
  }

  /** The search text changed: start again at the top of the list. */
  onSearchChanged(): void {
    this.active = 0;
    this.poolNavigating = false;
  }

  /** Keys pressed on a lane that has a driver. */
  onLaneKey(event: KeyboardEvent, index: number, p: Participant): void {
    const host = this.host();
    if (isEditKey(event)) {
      if (host.editParticipant) {
        event.preventDefault();
        host.editParticipant(p);
      }
      return;
    }
    const count = host.selectedParticipants.length;
    switch (event.key) {
      case "Delete":
      case "Backspace":
      case "Enter":
        event.preventDefault();
        host.toggleParticipantSelection(p, true);
        focusLane(Math.min(index, host.selectedParticipants.length - 1));
        break;
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        const to = index + (event.key === "ArrowDown" ? 1 : -1);
        if (to < 0 || to >= count) break;
        if (event.altKey) host.swapParticipants(index, to);
        focusLane(to);
        break;
      }
      default:
        break;
    }
  }

  private shouldMovePoolHorizontal(
    direction: -1 | 1,
    input?: HTMLInputElement,
  ): boolean {
    if (!input || !input.value) return true;
    if (this.poolNavigating) return true;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (direction > 0) {
      return start === input.value.length && end === input.value.length;
    }
    return start === 0 && end === 0;
  }

  private moveHorizontal(delta: -1 | 1, input?: HTMLInputElement): void {
    const list = this.pool();
    if (list.length === 0) return;
    const cur = this.clampedActive();
    const cards = this.poolElements(input);
    const curEl = cards.get(cur);
    const curRect = curEl?.getBoundingClientRect();
    if (!curRect || curRect.height === 0 || cards.size < 2) {
      this.active = Math.min(Math.max(cur + delta, 0), list.length - 1);
      this.scrollActive(input);
      return;
    }

    const rowTolerance = 4;
    const candidates: { index: number; rect: DOMRect }[] = [];
    for (const [idx, el] of cards.entries()) {
      const rect = el.getBoundingClientRect();
      if (rect.height === 0) continue;
      if (Math.abs(rect.top - curRect.top) > rowTolerance) continue;
      if (
        delta > 0
          ? rect.left > curRect.left + rowTolerance
          : rect.left < curRect.left - rowTolerance
      ) {
        candidates.push({ index: idx, rect });
      }
    }
    if (candidates.length === 0) {
      this.scrollActive(input);
      return;
    }

    candidates.sort((a, b) =>
      delta > 0 ? a.rect.left - b.rect.left : b.rect.left - a.rect.left,
    );
    this.active = candidates[0].index;
    this.scrollActive(input);
  }

  private moveVertical(direction: -1 | 1, input?: HTMLInputElement): void {
    const list = this.pool();
    if (list.length === 0) return;
    const cur = this.clampedActive();
    const cards = this.poolElements(input);
    const curEl = cards.get(cur);
    const curRect = curEl?.getBoundingClientRect();
    if (!curRect || curRect.height === 0 || cards.size < 2) {
      this.active = Math.min(Math.max(cur + direction, 0), list.length - 1);
      this.scrollActive(input);
      return;
    }

    const rowTolerance = 4;
    const candidates: { index: number; rect: DOMRect }[] = [];
    for (const [idx, el] of cards.entries()) {
      const rect = el.getBoundingClientRect();
      if (rect.height === 0) continue;
      if (
        direction > 0
          ? rect.top > curRect.top + rowTolerance
          : rect.top < curRect.top - rowTolerance
      ) {
        candidates.push({ index: idx, rect });
      }
    }
    if (candidates.length === 0) {
      this.scrollActive(input);
      return;
    }

    const targetRowTop =
      direction > 0
        ? Math.min(...candidates.map((c) => c.rect.top))
        : Math.max(...candidates.map((c) => c.rect.top));
    const curCenterX = curRect.left + curRect.width / 2;
    const rowItems = candidates.filter(
      (c) => Math.abs(c.rect.top - targetRowTop) <= rowTolerance,
    );
    rowItems.sort((a, b) => {
      const aGap = horizontalGap(curCenterX, a.rect);
      const bGap = horizontalGap(curCenterX, b.rect);
      if (aGap !== bGap) return aGap - bGap;
      const aDist = Math.abs(a.rect.left + a.rect.width / 2 - curCenterX);
      const bDist = Math.abs(b.rect.left + b.rect.width / 2 - curCenterX);
      return aDist - bDist;
    });
    this.active = rowItems[0].index;
    this.scrollActive(input);
  }

  private poolElements(input?: HTMLInputElement): Map<number, Element> {
    const scope: ParentNode = input?.closest?.(".rdl-panel") ?? document;
    const map = new Map<number, Element>();
    scope.querySelectorAll("[data-rdl-pool-index]").forEach((el) => {
      const idx = Number(el.getAttribute("data-rdl-pool-index"));
      if (Number.isInteger(idx)) map.set(idx, el);
    });
    return map;
  }

  private clampedActive(): number {
    const n = this.pool().length;
    return n === 0 ? 0 : Math.min(Math.max(this.active, 0), n - 1);
  }

  private scrollActive(input?: HTMLInputElement): void {
    const i = this.clampedActive();
    setTimeout(() => {
      const scope: ParentNode = input?.closest?.(".rdl-panel") ?? document;
      scope
        .querySelector(`[data-rdl-pool-index="${i}"]`)
        ?.scrollIntoView?.({ block: "nearest" });
    });
  }
}

function horizontalGap(x: number, rect: DOMRect): number {
  if (x < rect.left) return rect.left - x;
  if (x > rect.right) return x - rect.right;
  return 0;
}

/** Ctrl+E (Cmd+E on a Mac): edit the driver, like Classic. */
function isEditKey(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    (event.key === "e" || event.key === "E")
  );
}

/** Puts the keyboard on a lane after the page has redrawn. */
export function focusLane(index: number): void {
  if (index < 0) return;
  setTimeout(() =>
    (
      document.querySelector(`[data-rdl-lane="${index}"]`) as HTMLElement | null
    )?.focus(),
  );
}
