import { NgTemplateOutlet } from "@angular/common";
import { Component, inject, input } from "@angular/core";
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
export class StepsLayoutComponent {
  host = input.required<RacedayLayoutHost>();
  /** Drag drivers onto lanes, swap lanes, drag back to take out. */
  readonly drag = new RdlDrag(() => this.host());
  readonly avatarOf = avatarOf;
  readonly labelsOf = labelsOf;
  readonly getContrastColor = getContrastColor;
  readonly onAvatarError = onAvatarError;
  private readonly t = inject(TranslationService);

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

  lanes(): number {
    return laneCount(this.host());
  }

  /** Short lists stay one column; longer ones use two, to show everyone. */
  columns(): number {
    return this.host().selectedParticipants.length > ONE_COLUMN_MAX ? 2 : 1;
  }

  /** Fills the list downwards, so the seeds read top to bottom. */
  gridRows(): string {
    const n = this.host().selectedParticipants.length;
    return `repeat(${Math.max(1, Math.ceil(n / this.columns()))}, auto)`;
  }

  /** A lane's colour on the selected race's track. */
  color(i: number): string {
    return laneColor(this.host(), i);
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
