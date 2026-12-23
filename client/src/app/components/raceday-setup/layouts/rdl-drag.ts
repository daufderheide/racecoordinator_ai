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

  constructor(
    private readonly host: () => RacedayLayoutHost,
    private readonly scrollContainer?: () => HTMLElement | null,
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

  leave(index: number): void {
    if (this.overSlot === index) {
      this.overSlot = -1;
      this.dropEdge = null;
    }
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
    if (!box) {
      this.stopAutoScroll();
      return;
    }
    const related = event.relatedTarget as Node | null;
    if (related && box.contains(related)) return;
    const rect = box.getBoundingClientRect();
    if (
      event.clientX <= rect.left ||
      event.clientX >= rect.right ||
      event.clientY <= rect.top ||
      event.clientY >= rect.bottom
    ) {
      this.stopAutoScroll();
    }
  }

  drop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.from;
    const h = this.host();
    const n = h.selectedParticipants.length;
    const { edge, insertAt } = from
      ? this.resolveInsertTarget(event, index, n)
      : { edge: "before" as DropEdge, insertAt: index };
    this.end();
    if (!from) return;

    if (from.kind === "pool") {
      h.toggleParticipantSelection(from.p, false);
      const at = h.selectedParticipants.indexOf(from.p);
      if (at >= 0 && insertAt < at) h.moveParticipant(at, insertAt);
      return;
    }

    if (edge === "swap" && index < n) {
      if (from.index !== index) h.swapParticipants(from.index, index);
      return;
    }

    if (insertAt === from.index || insertAt === from.index + 1) return;
    const to = from.index < insertAt ? insertAt - 1 : insertAt;
    h.moveParticipant(from.index, to);
  }

  /** A lane dragged over the driver list: dropping takes the driver out. */
  overList(event: DragEvent): void {
    this.stopAutoScroll();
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
    this.stopAutoScroll();
  }

  private resolveInsertTarget(
    event: DragEvent,
    index: number,
    n: number,
  ): { slot: number; edge: DropEdge; insertAt: number } {
    if (index >= n) {
      return n > 0
        ? { slot: n - 1, edge: "after", insertAt: n }
        : { slot: 0, edge: "before", insertAt: 0 };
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
