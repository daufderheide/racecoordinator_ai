import { NgTemplateOutlet } from "@angular/common";
import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  input,
  NgZone,
  OnDestroy,
  signal,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { getContrastColor } from "@app/components/raceday-setup/raceday-setup-formatting.helper";
import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";
import { DriverLabelsOverflowDirective } from "@app/directives/driver-labels-overflow.directive";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import {
  avatarOf,
  idOf,
  labelsOf,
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
  RdlRaceBoxComponent,
  RdlStandingsComponent,
  RdlStartComponent,
} from "./rdl-parts.component";

/**
 * Race Day layout: three columns left to right —
 * 1 who's available, 2 who's racing, 3 which race (its info, and Start/Demo).
 */
@Component({
  standalone: true,
  selector: "app-raceday-steps-layout",
  templateUrl: "./steps-layout.component.html",
  styleUrls: ["./raceday-layouts.css", "./steps-layout.component.css"],
  imports: [
    FormsModule,
    TranslatePipe,
    NgTemplateOutlet,
    DriverLabelsOverflowDirective,
    RdlRaceBoxComponent,
    RdlStandingsComponent,
    RdlStartComponent,
    RdlLineupToolsComponent,
    RdlLabelFilterComponent,
  ],
})
export class StepsLayoutComponent
  implements AfterViewInit, AfterViewChecked, OnDestroy
{
  host = input.required<RacedayLayoutHost>();
  /** Drag drivers onto lanes, swap lanes, drag back to take out. */
  readonly drag = new RdlDrag(
    () => this.host(),
    () => this.racingBox()?.nativeElement ?? null,
  );
  /** A practice can start without drivers (#471). */
  readonly canStartEmpty = () =>
    !this.host().isEventMode && !!this.host().selectedRace?.practice;
  readonly avatarOf = avatarOf;
  readonly labelsOf = labelsOf;
  readonly getContrastColor = getContrastColor;
  readonly onAvatarError = onAvatarError;
  private readonly t = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);
  private readonly racingList =
    viewChild<ElementRef<HTMLElement>>("racingList");
  /** The window the racing list scrolls in. */
  private readonly racingBox = viewChild<ElementRef<HTMLElement>>("racingBox");
  /** The available drivers grid container. */
  private readonly driverPool =
    viewChild<ElementRef<HTMLElement>>("driverPool");
  /** Whether everyone racing fits in one column without scrolling. */
  private readonly oneColumnFits = signal(true);
  /** Whether the racing list is wide enough for 2 columns without clipping any driver name. */
  private readonly twoColumnsFit = signal(true);
  /** Number of equal columns that fit across the available drivers pool. */
  private readonly poolColumnCount = signal(1);
  /** Max rendered width across `.rdl-first` badges so car icons align across rows. */
  readonly firstHeatWidth = signal(0);
  /** Max rendered width across `.rdl-first-lane` squares (e.g. 1- vs 2-digit lanes). */
  readonly firstLaneWidth = signal(0);
  private resizeObserver?: ResizeObserver;
  private lastLayoutKey = "";
  private failedListWidth = 0;
  private requiredListWidth = 0;
  private fitCheckScheduled = false;
  private resetPending = false;

  search = "";
  /** Whether the "Find a driver" box has the keyboard. */
  searchFocused = false;
  readonly idOf = idOf;
  /** Up/Down/Enter in the search box, Delete on a lane: like Classic. */
  readonly keys = new RdlKeys(
    () => this.host(),
    () => this.available(),
    () => (this.search = ""),
  );

  ngAfterViewInit(): void {
    const el = this.racingList()?.nativeElement;
    if (el && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.ngZone.run(() => this.fitColumns());
      });
      this.resizeObserver.observe(el);
      const box = this.racingBox()?.nativeElement;
      if (box) this.resizeObserver.observe(box);
      const pool = this.driverPool()?.nativeElement;
      if (pool) this.resizeObserver.observe(pool);
    }
    this.scheduleFitCheck();
  }

  ngAfterViewChecked(): void {
    const key = this.buildLayoutKey();
    if (key !== this.lastLayoutKey) {
      this.lastLayoutKey = key;
      this.failedListWidth = 0;
      this.requiredListWidth = 0;
      this.scheduleFitCheck(true);
    } else {
      this.scheduleFitCheck(false);
    }
  }

  ngOnDestroy(): void {
    this.drag.end();
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
  }

  lanes(): number {
    return laneCount(this.host());
  }

  /** One column while it fits; two (if all names fit) rather than scrolling. */
  columns(): number {
    return !this.oneColumnFits() && this.twoColumnsFit() ? 2 : 1;
  }

  /** Fills the list downwards, so the seeds read top to bottom. */
  gridRows(): string {
    const n = this.host().selectedParticipants.length;
    return `repeat(${Math.max(1, Math.ceil(n / this.columns()))}, auto)`;
  }

  /** Number of columns currently displayed in the available drivers pool. */
  poolColumns(): number {
    return this.poolColumnCount();
  }

  /** Explicit column tracks for the available pool when populated. */
  poolGridColumns(): string | null {
    return this.available().length > 0
      ? `repeat(${this.poolColumns()}, minmax(0, 1fr))`
      : null;
  }

  /** Row tracks sized so the first column gets the first half of available drivers. */
  poolGridRows(): string | null {
    const n = this.available().length;
    if (n === 0) return null;
    const rows = Math.max(1, Math.ceil(n / this.poolColumns()));
    return `repeat(${rows}, max-content)`;
  }

  /** Drops to 1 column if any driver name clips in 2-column layout; restores 2 when room returns. */
  fitColumns(): void {
    this.measurePoolColumns();
    this.measureFirstHeatWidth();
    this.measureOneColumn();
    if (this.oneColumnFits()) {
      this.failedListWidth = 0;
      this.requiredListWidth = 0;
      if (!this.twoColumnsFit()) {
        this.twoColumnsFit.set(true);
        this.cdr.markForCheck();
      }
      return;
    }

    const listEl = this.racingList()?.nativeElement;
    if (!listEl) return;
    const listWidth = listEl.clientWidth;
    if (listWidth <= 0) return;

    if (this.columns() === 2) {
      const lanes = Array.from(
        listEl.querySelectorAll<HTMLElement>(".rdl-lane"),
      );
      const anyTruncated = lanes.some((lane) => {
        const nameEl = lane.querySelector<HTMLElement>(".rdl-name");
        if (!nameEl) return false;
        return (
          nameEl.scrollWidth > nameEl.clientWidth + 1 ||
          lane.scrollWidth > lane.clientWidth + 1
        );
      });
      if (anyTruncated) {
        this.failedListWidth = listWidth;
        this.requiredListWidth = this.computeRequiredListWidth(
          listEl,
          listWidth,
          lanes,
        );
        this.twoColumnsFit.set(false);
        this.cdr.markForCheck();
      }
      return;
    }

    if (
      listWidth > this.failedListWidth &&
      listWidth >= this.requiredListWidth
    ) {
      this.twoColumnsFit.set(true);
      this.cdr.markForCheck();
    }
  }

  /** Aligns `.rdl-car` icons across rows by sizing all `.rdl-first` badges to the widest one. */
  private measureFirstHeatWidth(): void {
    const listEl = this.racingList()?.nativeElement;
    if (!listEl) return;
    const badges = Array.from(
      listEl.querySelectorAll<HTMLElement>(".rdl-first"),
    );
    if (badges.length === 0) {
      if (this.firstHeatWidth() !== 0 || this.firstLaneWidth() !== 0) {
        this.firstHeatWidth.set(0);
        this.firstLaneWidth.set(0);
        listEl.style.removeProperty("--rdl-first-width");
        listEl.style.removeProperty("--rdl-first-lane-width");
        this.cdr.markForCheck();
      }
      return;
    }

    listEl.style.setProperty("--rdl-first-width", "auto");
    listEl.style.setProperty("--rdl-first-lane-width", "18px");

    let maxLane = 18;
    for (const badge of badges) {
      const laneEl = badge.querySelector<HTMLElement>(".rdl-first-lane");
      if (laneEl) {
        const lw = Math.ceil(laneEl.getBoundingClientRect().width);
        if (lw > maxLane) maxLane = lw;
      }
    }

    listEl.style.setProperty("--rdl-first-lane-width", `${maxLane}px`);
    let maxFirst = 0;
    for (const badge of badges) {
      const w = Math.ceil(badge.getBoundingClientRect().width);
      if (w > maxFirst) maxFirst = w;
    }

    if (maxFirst > 0) {
      listEl.style.setProperty("--rdl-first-width", `${maxFirst}px`);
      if (
        maxFirst !== this.firstHeatWidth() ||
        maxLane !== this.firstLaneWidth()
      ) {
        this.firstHeatWidth.set(maxFirst);
        this.firstLaneWidth.set(maxLane);
        this.cdr.markForCheck();
      }
    } else {
      listEl.style.removeProperty("--rdl-first-width");
      listEl.style.removeProperty("--rdl-first-lane-width");
    }
  }

  /** Computes how many 190px-min columns fit across the available drivers pool. */
  private measurePoolColumns(): void {
    const pool = this.driverPool()?.nativeElement;
    if (!pool || pool.clientWidth <= 0) return;
    const colGap = parseFloat(getComputedStyle(pool).columnGap) || 8;
    const minTileWidth = 190;
    const cols = Math.max(
      1,
      Math.floor((pool.clientWidth + colGap) / (minTileWidth + colGap)),
    );
    if (cols === this.poolColumnCount()) return;
    this.poolColumnCount.set(cols);
    this.cdr.markForCheck();
  }

  /** Would all rows below each other fit the list's window? */
  private measureOneColumn(): void {
    const list = this.racingList()?.nativeElement;
    const box = this.racingBox()?.nativeElement;
    if (!list || !box || box.clientHeight <= 0) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>(".rdl-lane"));
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    const needed =
      rows.reduce((sum, row) => sum + row.offsetHeight, 0) +
      gap * Math.max(0, rows.length - 1);
    const fits = needed <= box.clientHeight;
    if (fits === this.oneColumnFits()) return;
    this.oneColumnFits.set(fits);
    this.cdr.markForCheck();
  }

  private scheduleFitCheck(resetToTwo = false): void {
    if (resetToTwo) {
      this.resetPending = true;
    }
    if (this.fitCheckScheduled) return;
    this.fitCheckScheduled = true;
    const run = () => {
      this.fitCheckScheduled = false;
      const shouldReset = this.resetPending;
      this.resetPending = false;
      if (shouldReset && !this.twoColumnsFit() && !this.oneColumnFits()) {
        this.twoColumnsFit.set(true);
        this.cdr.markForCheck();
        return;
      }
      this.fitColumns();
    };
    if (typeof queueMicrotask !== "undefined") {
      queueMicrotask(run);
    } else {
      setTimeout(run, 0);
    }
  }

  private buildLayoutKey(): string {
    const h = this.host();
    const showCar = h.showCarPick();
    return h.selectedParticipants
      .map((p, i) => {
        const first = h.firstHeats?.[i + 1];
        const heat = first ? `${first.heat}:${first.lane}` : "";
        const car = showCar ? h.carSummary(p) : "";
        return `${idOf(p)}|${this.racingLabel(p)}|${car}|${heat}`;
      })
      .join(";");
  }

  private computeRequiredListWidth(
    listEl: HTMLElement,
    listWidth: number,
    lanes: HTMLElement[],
  ): number {
    const colGap = parseFloat(getComputedStyle(listEl).columnGap) || 8;
    const colWidth = (listWidth - colGap) / 2;
    let maxNeededColWidth = colWidth;

    for (const lane of lanes) {
      const nameEl = lane.querySelector<HTMLElement>(".rdl-name");
      if (!nameEl) continue;
      const nameDeficit = Math.max(
        0,
        Math.ceil(nameEl.scrollWidth - nameEl.clientWidth),
      );
      const laneOverflow = Math.max(
        0,
        Math.ceil(lane.scrollWidth - lane.clientWidth),
      );
      if (nameDeficit === 0 && laneOverflow === 0) continue;

      const carEl = lane.querySelector<HTMLElement>(".rdl-car");
      let extraNeeded = nameDeficit + laneOverflow;
      if (carEl && carEl.scrollWidth > carEl.clientWidth + 1) {
        // .rdl-car is capped at 45% of column width and absorbs part of width growth.
        const carDeficit = Math.ceil(carEl.scrollWidth - carEl.clientWidth);
        extraNeeded =
          laneOverflow +
          Math.min(nameDeficit + carDeficit, Math.ceil(nameDeficit / 0.55));
      }
      const neededCol = colWidth + extraNeeded + 2;
      if (neededCol > maxNeededColWidth) {
        maxNeededColWidth = neededCol;
      }
    }

    return Math.max(listWidth + 1, Math.ceil(2 * maxNeededColWidth + colGap));
  }

  /** A lane's colour on the selected race's track. */
  color(i: number): string {
    return laneColor(this.host(), i);
  }

  /** Display label in the racing and pool lists: nickname when available, otherwise name. */
  racingLabel(p: Participant): string {
    return (
      this.host().getLocalizedNickname(p) || this.host().getLocalizedName(p)
    );
  }

  /** Secondary name shown underneath nickname in the available pool when distinct. */
  secondaryLabel(p: Participant): string {
    const nick = this.host().getLocalizedNickname(p);
    const name = this.host().getLocalizedName(p);
    return nick && nick !== name ? name : "";
  }

  /** Tooltip showing full name and nickname when both exist and differ. */
  participantTitle(p: Participant): string {
    const nick = this.host().getLocalizedNickname(p);
    const name = this.host().getLocalizedName(p);
    return nick && nick !== name ? `${name} (${nick})` : this.racingLabel(p);
  }

  available(): Participant[] {
    return poolOf(this.host(), this.search, this.t);
  }

  add(p: Participant): void {
    this.host().toggleParticipantSelection(p, false);
  }

  remove(p: Participant): void {
    this.host().toggleParticipantSelection(p, true);
  }

  /** Opens the Driver (or Team) Editor on this one; it comes back here. */
  edit(p: Participant, event?: Event): void {
    event?.stopPropagation();
    this.host().editParticipant?.(p);
  }

  /** What deserves a look before starting; never stops you. */
  notes(): string[] {
    const h = this.host();
    if (h.isRaceRunning) return [];
    const notes: string[] = [];
    const limit = h.isEventMode ? h.getEventDriverLimitWarning?.() : null;
    if (limit) notes.push(limit);
    return notes;
  }
}
