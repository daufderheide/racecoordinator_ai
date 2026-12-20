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
  trackOf,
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

/** Up to this many racing drivers are listed in one column. */
const ONE_COLUMN_MAX = 6;

interface CheckItem {
  state: "ok" | "warn" | "bad";
  text: string;
}

/**
 * Race Day layout A: three numbered steps from left to right —
 * 1 who's racing, 2 which race, 3 ready? (checklist and Start).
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
    RdlRacePickerComponent,
    RdlRaceFactsComponent,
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
  readonly drag = new RdlDrag(() => this.host());
  readonly avatarOf = avatarOf;
  readonly labelsOf = labelsOf;
  readonly getContrastColor = getContrastColor;
  readonly onAvatarError = onAvatarError;
  private readonly t = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);
  private readonly racingList =
    viewChild<ElementRef<HTMLElement>>("racingList");
  /** Whether the racing list is wide enough for 2 columns without clipping any driver name. */
  private readonly twoColumnsFit = signal(true);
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
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
  }

  lanes(): number {
    return laneCount(this.host());
  }

  /** Short lists stay one column; longer ones use two when all names fit. */
  columns(): number {
    return this.host().selectedParticipants.length > ONE_COLUMN_MAX &&
      this.twoColumnsFit()
      ? 2
      : 1;
  }

  /** Fills the list downwards, so the seeds read top to bottom. */
  gridRows(): string {
    const n = this.host().selectedParticipants.length;
    return `repeat(${Math.max(1, Math.ceil(n / this.columns()))}, auto)`;
  }

  /** Drops to 1 column if any driver name clips in 2-column layout; restores 2 when room returns. */
  fitColumns(): void {
    const participants = this.host().selectedParticipants;
    if (participants.length <= ONE_COLUMN_MAX) {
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
      if (
        shouldReset &&
        !this.twoColumnsFit() &&
        this.host().selectedParticipants.length > ONE_COLUMN_MAX
      ) {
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

  checklist(): CheckItem[] {
    const h = this.host();
    const n = h.selectedParticipants.length;
    const items: CheckItem[] = [
      n > 0
        ? {
            state: "ok",
            text: this.t.translate("RDL_CHECK_DRIVERS", { count: n }),
          }
        : { state: "bad", text: this.t.translate("RDL_CHECK_NO_DRIVERS") },
    ];
    items.push(this.raceItem());
    const limit = h.isEventMode ? h.getEventDriverLimitWarning?.() : null;
    if (limit) items.push({ state: "warn", text: limit });
    const track = trackOf(h);
    if (track) {
      items.push({
        state: "ok",
        text: this.t.translate("RDL_CHECK_TRACK", {
          name: track.name,
          lanes: this.lanes(),
        }),
      });
    }
    items.push(
      h.selectedSeason
        ? {
            state: "ok",
            text: this.t.translate("RDL_CHECK_SEASON", {
              name: h.selectedSeason.name,
            }),
          }
        : { state: "warn", text: this.t.translate("RDL_CHECK_NO_SEASON") },
    );
    if (h.showCarPick() && n > 0) {
      const without = h.selectedParticipants.filter(
        (p) => !h.carSummary(p),
      ).length;
      items.push(
        without === 0
          ? { state: "ok", text: this.t.translate("RDL_CHECK_CARS_ALL") }
          : {
              state: "warn",
              text: this.t.translate("RDL_CHECK_CARS_MISSING", {
                count: without,
              }),
            },
      );
    }
    return items;
  }

  /** The race (or event) line of the checklist. */
  private raceItem(): CheckItem {
    const h = this.host();
    if (h.isEventMode && h.selectedEvent) {
      return {
        state: h.selectedEvent.races?.length ? "ok" : "bad",
        text: this.t.translate("RDL_CHECK_EVENT", {
          name: h.selectedEvent.name,
          count: h.selectedEvent.races?.length ?? 0,
        }),
      };
    }
    return h.selectedRace
      ? {
          state: "ok",
          text: this.t.translate("RDL_CHECK_RACE", {
            name: h.selectedRace.name,
          }),
        }
      : { state: "bad", text: this.t.translate("RDL_PICK_A_RACE") };
  }

  icon(state: CheckItem["state"]): string {
    switch (state) {
      case "ok":
        return "check_circle";
      case "warn":
        return "error";
      default:
        return "cancel";
    }
  }
}
