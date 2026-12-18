import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";

import { RacedayLayoutHost } from "./raceday-layout";

/**
 * Keyboard support for the Race Day layouts, the same as Classic has:
 *
 * In the "Find a driver" box: Up/Down picks a driver, Enter adds them,
 * Shift+Enter (or Ctrl+Enter) adds everyone shown, Esc clears the search,
 * Ctrl+E edits the picked driver.
 *
 * On a lane (Tab to it): Delete, Backspace or Enter takes the driver out,
 * Up/Down moves to the next lane, Alt+Up/Down swaps with that lane,
 * Ctrl+E edits the driver.
 */
export class RdlKeys {
  /** The driver picked with Up/Down in the list of drivers to add. */
  active = 0;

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
        this.active = Math.min(this.clampedActive() + 1, list.length - 1);
        this.scrollActive();
        break;
      case "ArrowUp":
        event.preventDefault();
        this.active = Math.max(this.clampedActive() - 1, 0);
        this.scrollActive();
        break;
      case "Enter":
        event.preventDefault();
        if (event.shiftKey || event.ctrlKey || event.metaKey) {
          [...list].forEach((p) =>
            this.host().toggleParticipantSelection(p, false, input),
          );
          this.active = 0;
        } else {
          const p = list[this.clampedActive()];
          if (p) this.host().toggleParticipantSelection(p, false, input);
          this.active = Math.min(this.active, Math.max(0, list.length - 2));
          this.scrollActive();
        }
        break;
      case "Escape":
        event.preventDefault();
        this.clearSearch();
        this.active = 0;
        break;
      default:
        break;
    }
  }

  /** The search text changed: start again at the top of the list. */
  onSearchChanged(): void {
    this.active = 0;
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

  private clampedActive(): number {
    const n = this.pool().length;
    return n === 0 ? 0 : Math.min(Math.max(this.active, 0), n - 1);
  }

  private scrollActive(): void {
    const i = this.clampedActive();
    setTimeout(() =>
      document
        .querySelector(`[data-rdl-pool-index="${i}"]`)
        ?.scrollIntoView?.({ block: "nearest" }),
    );
  }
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
