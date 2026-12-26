import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";

import { idOf, RacedayLayoutHost } from "./raceday-layout";

/** What is being dragged: a driver from the list, or a lane (slot). */
type DragFrom =
  | { kind: "pool"; p: Participant }
  | { kind: "slot"; index: number };

const AUTO_SCROLL_EDGE_PX = 48;
const AUTO_SCROLL_MIN_STEP = 4;
const AUTO_SCROLL_MAX_STEP = 18;

export type DropEdge = "before" | "after" | "swap";

/**
 * Drag and drop shared by the Race Day layouts (Steps, Grid, Cards):
 * drag a driver from the list onto a lane position, drag lanes to reorder
 * (or hold Alt to swap two lanes), and drag a lane back onto the list to
 * take the driver out.
 */
export class RdlDrag {
  private from: DragFrom | null = null;
  /** Lane under the pointer (-1 none), for the highlight. */
  overSlot = -1;
  /** Which side of `overSlot` will receive the drop ("swap" when Alt is held). */
  dropEdge: DropEdge | null = null;
  /** True while a lane hovers over the list (drop = remove). */
  overPool = false;
  private scrollBox: HTMLElement | null = null;
  private scrollSpeed = 0;
  private rafId: number | null = null;
  private pendingScrollSlot = -1;
  private pendingScrollBox: HTMLElement | null = null;

  constructor(
    private readonly host: () => RacedayLayoutHost,
    private readonly scrollContainer?: () => HTMLElement | null,
    private readonly onScrollNeeded?: () => void,
  ) {}

  get dragging(): boolean {
    return this.from !== null;
  }

  pool(event: DragEvent, p: Participant): void {
    this.from = { kind: "pool", p };
    event.dataTransfer?.setData("text/plain", idOf(p));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  slot(event: DragEvent, index: number): void {
    this.from = { kind: "slot", index };
    event.dataTransfer?.setData("text/plain", String(index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  over(event: DragEvent, index: number): void {
    if (!this.from) return;
    event.preventDefault();
    this.updateHoverTarget(event, index);
    this.autoScroll(event);
  }

  leave(index: number, event?: DragEvent): void {
    if (event && this.isPointerInsideContainer(event)) return;
    if (this.overSlot === index) {
      this.overSlot = -1;
      this.dropEdge = null;
    }
    if (event) this.leaveScroll(event);
  }

  /**
   * Clears the drop target highlight and stops auto-scrolling when the pointer
   * actually leaves the racing list container.
   */
  leaveContainer(event: DragEvent): void {
    if (this.isPointerInsideContainer(event)) return;
    this.overSlot = -1;
    this.dropEdge = null;
    this.stopAutoScroll();
  }

  /**
   * Auto-scrolls the racing list container when dragging near its top or bottom edge.
   */
  autoScroll(event: DragEvent): void {
    if (!this.from) {
      this.stopAutoScroll();
      return;
    }
    if (event.clientX === 0 && event.clientY === 0) return;
    const box = this.resolveScrollBox(event);
    if (!box || box.scrollHeight <= box.clientHeight) {
      this.stopAutoScroll();
      return;
    }
    const rect = box.getBoundingClientRect();
    const edge = Math.min(AUTO_SCROLL_EDGE_PX, rect.height / 3);
    if (edge <= 0) {
      this.stopAutoScroll();
      return;
    }
    let speed = 0;
    if (event.clientY < rect.top + edge) {
      const ratio = Math.min(
        1,
        Math.max(0, (rect.top + edge - event.clientY) / edge),
      );
      speed = -Math.round(
        AUTO_SCROLL_MIN_STEP +
          ratio * (AUTO_SCROLL_MAX_STEP - AUTO_SCROLL_MIN_STEP),
      );
    } else if (event.clientY > rect.bottom - edge) {
      const ratio = Math.min(
        1,
        Math.max(0, (event.clientY - (rect.bottom - edge)) / edge),
      );
      speed = Math.round(
        AUTO_SCROLL_MIN_STEP +
          ratio * (AUTO_SCROLL_MAX_STEP - AUTO_SCROLL_MIN_STEP),
      );
    }
    if (speed === 0) {
      this.stopAutoScroll();
      return;
    }
    this.scrollBox = box;
    this.scrollSpeed = speed;
    this.startAutoScrollLoop();
  }

  leaveScroll(event: DragEvent): void {
    const box = this.resolveScrollBox(event);
    if (!box || !this.isPointerInsideElement(box, event)) {
      this.stopAutoScroll();
    }
  }

  drop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.from;
    const h = this.host();
    const n = h.selectedParticipants.length;
    const box = this.resolveScrollBox(event);
    const { slot, edge, insertAt } = from
      ? this.resolveInsertTarget(event, index, n)
      : { slot: index, edge: "before" as DropEdge, insertAt: index };
    this.end();
    if (!from) return;

    if (from.kind === "pool") {
      h.toggleParticipantSelection(from.p, false);
      const at = h.selectedParticipants.indexOf(from.p);
      if (at >= 0) {
        if (insertAt < at) h.moveParticipant(at, insertAt);
        this.scheduleScrollIntoView(box, insertAt < at ? insertAt : at);
      }
      return;
    }

    if (edge === "swap" && slot < n) {
      if (from.index !== slot) {
        h.swapParticipants(from.index, slot);
        this.scheduleScrollIntoView(box, slot);
      }
      return;
    }

    if (insertAt === from.index || insertAt === from.index + 1) return;
    const to = from.index < insertAt ? insertAt - 1 : insertAt;
    h.moveParticipant(from.index, to);
    this.scheduleScrollIntoView(box, to);
  }

  /** A lane dragged over the driver list: dropping takes the driver out. */
  overList(event: DragEvent): void {
    this.stopAutoScroll();
    this.overSlot = -1;
    this.dropEdge = null;
    if (this.from?.kind !== "slot") return;
    event.preventDefault();
    this.overPool = true;
  }

  leaveList(): void {
    this.overPool = false;
  }

  dropOnList(event: DragEvent): void {
    const from = this.from;
    this.end();
    if (from?.kind !== "slot") return;
    event.preventDefault();
    const p = this.host().selectedParticipants[from.index];
    if (p) this.host().toggleParticipantSelection(p, true);
  }

  end(): void {
    this.from = null;
    this.overSlot = -1;
    this.dropEdge = null;
    this.overPool = false;
    this.pendingScrollSlot = -1;
    this.pendingScrollBox = null;
    this.stopAutoScroll();
  }

  /**
   * Scrolls the most recently dropped lane into view once rendered.
   */
  flushPendingScroll(explicitBox?: HTMLElement | null): void {
    if (this.pendingScrollSlot < 0) return;
    const index = this.pendingScrollSlot;
    if (index >= this.host().selectedParticipants.length) {
      this.pendingScrollSlot = -1;
      this.pendingScrollBox = null;
      return;
    }
    const box =
      explicitBox ?? this.pendingScrollBox ?? this.scrollContainer?.() ?? null;
    if (!box) {
      this.pendingScrollSlot = -1;
      this.pendingScrollBox = null;
      return;
    }
    const lane = box.querySelector<HTMLElement>(`[data-rdl-lane="${index}"]`);
    if (!lane) return;
    this.pendingScrollSlot = -1;
    this.pendingScrollBox = null;
    lane.scrollIntoView?.({ block: "nearest" });
  }

  private scheduleScrollIntoView(box: HTMLElement | null, index: number): void {
    if (!box && !this.scrollContainer) return;
    this.pendingScrollSlot = index;
    this.pendingScrollBox = box;
    if (this.onScrollNeeded) {
      this.onScrollNeeded();
      return;
    }
    setTimeout(() => this.flushPendingScroll(), 0);
  }

  private resolveInsertTarget(
    event: DragEvent,
    index: number,
    n: number,
  ): { slot: number; edge: DropEdge; insertAt: number } {
    if (index >= n) {
      if (n <= 0) {
        return { slot: 0, edge: "before", insertAt: 0 };
      }
      if (event.clientX !== 0 || event.clientY !== 0) {
        const container =
          (event.currentTarget as Element | null) ??
          this.resolveScrollBox(event);
        const lanes = container
          ? Array.from(
              container.querySelectorAll<HTMLElement>("[data-rdl-lane]"),
            )
          : [];
        if (lanes.length > 0) {
          return this.resolveTargetFromLanes(event, lanes, n);
        }
      }
      return { slot: n - 1, edge: "after", insertAt: n };
    }
    if (event.altKey && this.from?.kind === "slot") {
      return { slot: index, edge: "swap", insertAt: index };
    }
    const targetEl = event.currentTarget as Element | null;
    let edge: "before" | "after" = "before";
    if (targetEl && (event.clientX !== 0 || event.clientY !== 0)) {
      const rect = targetEl.getBoundingClientRect();
      if (rect.height > 0 && event.clientY >= rect.top + rect.height / 2) {
        edge = "after";
      }
    } else if (
      this.overSlot === index &&
      (this.dropEdge === "before" || this.dropEdge === "after")
    ) {
      edge = this.dropEdge;
    }
    return {
      slot: index,
      edge,
      insertAt: edge === "after" ? index + 1 : index,
    };
  }

  private resolveTargetFromLanes(
    event: DragEvent,
    lanes: HTMLElement[],
    n: number,
  ): { slot: number; edge: DropEdge; insertAt: number } {
    const canSwap = event.altKey && this.from?.kind === "slot";
    const rects = lanes.map((lane) => lane.getBoundingClientRect());
    if (!rects.some((r) => r.height > 0)) {
      return { slot: n - 1, edge: "after", insertAt: n };
    }

    if (event.clientY < rects[0].top) {
      return { slot: 0, edge: "before", insertAt: 0 };
    }

    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i];
      if (event.clientY <= rect.bottom) {
        if (canSwap) {
          return { slot: i, edge: "swap", insertAt: i };
        }
        const edge: "before" | "after" =
          rect.height > 0 && event.clientY >= rect.top + rect.height / 2
            ? "after"
            : "before";
        return {
          slot: i,
          edge,
          insertAt: edge === "after" ? i + 1 : i,
        };
      }
      if (i < rects.length - 1) {
        const nextRect = rects[i + 1];
        if (event.clientY < nextRect.top) {
          const gapMid = (rect.bottom + nextRect.top) / 2;
          const closerToPrev = event.clientY < gapMid;
          if (canSwap) {
            const slot = closerToPrev ? i : i + 1;
            return { slot, edge: "swap", insertAt: slot };
          }
          return closerToPrev
            ? { slot: i, edge: "after", insertAt: i + 1 }
            : { slot: i + 1, edge: "before", insertAt: i + 1 };
        }
      }
    }

    const last = Math.min(n - 1, rects.length - 1);
    return { slot: last, edge: "after", insertAt: n };
  }

  private isPointerInsideContainer(event: DragEvent): boolean {
    const box =
      this.resolveScrollBox(event) ?? (event.currentTarget as Element | null);
    return box ? this.isPointerInsideElement(box, event) : false;
  }

  private isPointerInsideElement(el: Element, event: DragEvent): boolean {
    const related = event.relatedTarget as Node | null;
    if (related) {
      return el.contains(related);
    }
    if (event.clientX === 0 && event.clientY === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return false;
    }
    return (
      event.clientX > rect.left &&
      event.clientX < rect.right &&
      event.clientY > rect.top &&
      event.clientY < rect.bottom
    );
  }

  private updateHoverTarget(event: DragEvent, index: number): void {
    const n = this.host().selectedParticipants.length;
    const { slot, edge, insertAt } = this.resolveInsertTarget(event, index, n);
    if (this.from?.kind === "slot") {
      const noopMove =
        edge !== "swap" &&
        (insertAt === this.from.index || insertAt === this.from.index + 1);
      const noopSwap = edge === "swap" && slot === this.from.index;
      if (noopMove || noopSwap) {
        this.overSlot = -1;
        this.dropEdge = null;
        return;
      }
    }
    this.overSlot = slot;
    this.dropEdge = edge;
  }

  private resolveScrollBox(event: DragEvent): HTMLElement | null {
    return (
      this.scrollContainer?.() ??
      ((event.currentTarget as Element | null)?.closest?.(
        ".rdl-lanes-fit",
      ) as HTMLElement | null) ??
      null
    );
  }

  private startAutoScrollLoop(): void {
    if (this.rafId !== null) return;
    const step = () => {
      this.rafId = null;
      const box = this.scrollBox;
      if (!this.from || !box || this.scrollSpeed === 0) return;
      if (this.scrollSpeed < 0 && box.scrollTop <= 0) return;
      if (
        this.scrollSpeed > 0 &&
        box.scrollTop + box.clientHeight >= box.scrollHeight - 1
      ) {
        return;
      }
      box.scrollTop += this.scrollSpeed;
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private stopAutoScroll(): void {
    this.scrollSpeed = 0;
    this.scrollBox = null;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
