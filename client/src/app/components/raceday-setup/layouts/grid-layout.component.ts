import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  input,
  OnDestroy,
  signal,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import { Participant } from "../raceday-setup-participant.helper";
import {
  idOf,
  laneColor,
  laneCount,
  matchesSearch,
  RacedayLayoutHost,
} from "./raceday-layout";
import {
  RdlRaceFactsComponent,
  RdlRacePickerComponent,
  RdlStandingsComponent,
  RdlStartComponent,
} from "./rdl-parts.component";

/** What is being dragged: a driver from the paddock, or a grid box. */
type DragFrom =
  | { kind: "pool"; p: Participant }
  | { kind: "slot"; index: number };

/**
 * Race Day layout D: a starting grid. Two boxes side by side, staggered like
 * a real grid; one box per lane. Drivers beyond the lanes wait in the pits.
 */
@Component({
  standalone: true,
  selector: "app-raceday-grid-layout",
  templateUrl: "./grid-layout.component.html",
  styleUrls: ["./raceday-layouts.css", "./grid-layout.component.css"],
  imports: [
    FormsModule,
    TranslatePipe,
    RdlRacePickerComponent,
    RdlRaceFactsComponent,
    RdlStartComponent,
    RdlStandingsComponent,
  ],
})
export class GridLayoutComponent implements AfterViewInit, OnDestroy {
  host = input.required<RacedayLayoutHost>();
  private readonly t = inject(TranslationService);

  search = "";
  readonly idOf = idOf;
  private dragFrom: DragFrom | null = null;
  overSlot = -1;

  lanes(): number {
    return laneCount(this.host());
  }

  slots(): { index: number; p: Participant | null }[] {
    const list = this.host().selectedParticipants;
    return Array.from({ length: this.lanes() }, (_, i) => ({
      index: i,
      p: list[i] ?? null,
    }));
  }

  /** Drivers beyond the lanes: they race in the next heats. */
  pits(): Participant[] {
    return this.host().selectedParticipants.slice(this.lanes());
  }

  @ViewChild("slotsArea") slotsArea?: ElementRef<HTMLElement>;
  /** Height the grid boxes may use: the column's room left (0 = not measured). */
  private readonly areaHeight = signal(0);
  private resizeObserver: ResizeObserver | null = null;

  ngAfterViewInit(): void {
    const el = this.slotsArea?.nativeElement;
    if (!el || typeof ResizeObserver === "undefined") return;
    this.resizeObserver = new ResizeObserver(() =>
      this.areaHeight.set(el.clientHeight),
    );
    this.resizeObserver.observe(el);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  /**
   * Box height: the boxes grow to fill the column, so the grid is as tall as
   * the paddock and race columns. Rows are staggered by half a box, with a
   * small gap between rows.
   */
  boxHeight(): number {
    const rows = Math.ceil(this.lanes() / 2);
    const room = this.areaHeight();
    if (room <= 0) {
      return Math.max(58, Math.min(96, Math.floor(420 / (rows + 0.5))));
    }
    const units = rows + 0.18 * (rows - 1) + 0.5;
    return Math.max(58, Math.min(180, Math.floor((room - 6) / units)));
  }

  color(i: number): string {
    return laneColor(this.host(), i);
  }

  available(): Participant[] {
    return this.host().unselectedParticipants.filter((p) =>
      matchesSearch(this.host(), p, this.search),
    );
  }

  status(): { ready: boolean; text: string } {
    const n = this.host().selectedParticipants.length;
    const lanes = this.lanes();
    if (n === 0)
      return { ready: false, text: this.t.translate("RDL_GRID_EMPTY") };
    if (n < lanes) {
      return {
        ready: true,
        text: this.t.translate("RDL_GRID_EMPTY_LANES", { count: lanes - n }),
      };
    }
    return { ready: true, text: this.t.translate("RDL_GRID_READY") };
  }

  add(p: Participant): void {
    this.host().toggleParticipantSelection(p, false);
  }

  remove(p: Participant): void {
    this.host().toggleParticipantSelection(p, true);
  }

  // --- drag and drop ---

  dragPool(event: DragEvent, p: Participant): void {
    this.dragFrom = { kind: "pool", p };
    event.dataTransfer?.setData("text/plain", idOf(p));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  dragSlot(event: DragEvent, index: number): void {
    this.dragFrom = { kind: "slot", index };
    event.dataTransfer?.setData("text/plain", String(index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  }

  over(event: DragEvent, index: number): void {
    if (!this.dragFrom) return;
    event.preventDefault();
    this.overSlot = index;
  }

  leave(index: number): void {
    if (this.overSlot === index) this.overSlot = -1;
  }

  drop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.dragFrom;
    this.dragFrom = null;
    this.overSlot = -1;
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

  dragEnd(): void {
    this.dragFrom = null;
    this.overSlot = -1;
  }
}
