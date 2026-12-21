import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";

import { idOf, RacedayLayoutHost } from "./raceday-layout";

/** What is being dragged: a driver from the list, or a lane (slot). */
type DragFrom =
  | { kind: "pool"; p: Participant }
  | { kind: "slot"; index: number };

/**
 * Drag and drop shared by the Race Day layouts (Steps, Grid, Cards):
 * drag a driver from the list onto a lane, drag lanes onto each other to
 * swap them, and drag a lane back onto the list to take the driver out.
 */
export class RdlDrag {
  private from: DragFrom | null = null;
  /** Lane under the pointer (-1 none), for the highlight. */
  overSlot = -1;
  /** True while a lane hovers over the list (drop = remove). */
  overPool = false;

  constructor(private readonly host: () => RacedayLayoutHost) {}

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
    this.overSlot = index;
  }

  leave(index: number): void {
    if (this.overSlot === index) this.overSlot = -1;
  }

  drop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.from;
    this.end();
    if (!from) return;
    const h = this.host();
    if (from.kind === "pool") {
      h.toggleParticipantSelection(from.p, false);
      const at = h.selectedParticipants.indexOf(from.p);
      if (at >= 0 && index < at) h.moveParticipant(at, index);
      return;
    }
    if (from.index === index) return;
    const n = h.selectedParticipants.length;
    if (index < n) h.swapParticipants(from.index, index);
    else h.moveParticipant(from.index, n - 1);
  }

  /** A lane dragged over the driver list: dropping takes the driver out. */
  overList(event: DragEvent): void {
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
    this.overPool = false;
  }
}
