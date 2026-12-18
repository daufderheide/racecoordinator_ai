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
import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import {
  avatarOf,
  idOf,
  laneColor,
  laneCount,
  onAvatarError,
  poolOf,
  RacedayLayoutHost,
} from "./raceday-layout";
import { RdlDrag } from "./rdl-drag";
import { RdlKeys } from "./rdl-keys";
import {
  RdlLabelFilterComponent,
  RdlLineupToolsComponent,
  RdlRaceFactsComponent,
  RdlRacePickerComponent,
  RdlStandingsComponent,
  RdlStartComponent,
} from "./rdl-parts.component";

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
    RdlLineupToolsComponent,
    RdlLabelFilterComponent,
  ],
})
export class GridLayoutComponent implements AfterViewInit, OnDestroy {
  host = input.required<RacedayLayoutHost>();
  private readonly t = inject(TranslationService);

  search = "";
  /** Whether the "Find a driver" box has the keyboard. */
  searchFocused = false;
  readonly idOf = idOf;
  /** Up/Down/Enter in the search box, Delete on a grid box: like Classic. */
  readonly keys = new RdlKeys(
    () => this.host(),
    () => this.available(),
    () => (this.search = ""),
  );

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
    return poolOf(this.host(), this.search, this.t);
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

  // --- drag and drop (shared with Steps and Cards) ---

  readonly drag = new RdlDrag(() => this.host());
  readonly avatarOf = avatarOf;
  readonly onAvatarError = onAvatarError;

  get overSlot(): number {
    return this.drag.overSlot;
  }

  dragPool(event: DragEvent, p: Participant): void {
    this.drag.pool(event, p);
  }

  dragSlot(event: DragEvent, index: number): void {
    this.drag.slot(event, index);
  }

  over(event: DragEvent, index: number): void {
    this.drag.over(event, index);
  }

  leave(index: number): void {
    this.drag.leave(index);
  }

  drop(event: DragEvent, index: number): void {
    this.drag.drop(event, index);
  }

  dragEnd(): void {
    this.drag.end();
  }
}
