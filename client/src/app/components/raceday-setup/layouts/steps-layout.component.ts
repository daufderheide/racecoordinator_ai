import { Component, inject, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import {
  avatarOf,
  idOf,
  laneColor,
  laneCount,
  matchesSearch,
  onAvatarError,
  RacedayLayoutHost,
  trackOf,
} from "./raceday-layout";
import { RdlDrag } from "./rdl-drag";
import {
  RdlRaceFactsComponent,
  RdlRacePickerComponent,
  RdlStandingsComponent,
  RdlStartComponent,
} from "./rdl-parts.component";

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
    RdlRacePickerComponent,
    RdlRaceFactsComponent,
    RdlStartComponent,
    RdlStandingsComponent,
  ],
})
export class StepsLayoutComponent {
  host = input.required<RacedayLayoutHost>();
  /** Drag drivers onto lanes, swap lanes, drag back to take out. */
  readonly drag = new RdlDrag(() => this.host());
  readonly avatarOf = avatarOf;
  readonly onAvatarError = onAvatarError;
  private readonly t = inject(TranslationService);

  search = "";
  readonly idOf = idOf;

  lanes(): number {
    return laneCount(this.host());
  }

  /** One row per lane (empty or not), plus a row per extra driver. */
  rows(): { index: number; p: Participant | null }[] {
    const list = this.host().selectedParticipants;
    const n = Math.max(this.lanes(), list.length);
    return Array.from({ length: n }, (_, i) => ({
      index: i,
      p: list[i] ?? null,
    }));
  }

  color(i: number): string {
    return laneColor(this.host(), i);
  }

  available(): Participant[] {
    return this.host().unselectedParticipants.filter((p) =>
      matchesSearch(this.host(), p, this.search),
    );
  }

  add(p: Participant): void {
    this.host().toggleParticipantSelection(p, false);
  }

  remove(p: Participant): void {
    this.host().toggleParticipantSelection(p, true);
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
    items.push(
      h.selectedRace
        ? {
            state: "ok",
            text: this.t.translate("RDL_CHECK_RACE", {
              name: h.selectedRace.name,
            }),
          }
        : { state: "bad", text: this.t.translate("RDL_PICK_A_RACE") },
    );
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

  icon(state: CheckItem["state"]): string {
    return state === "ok"
      ? "check_circle"
      : state === "warn"
        ? "error"
        : "cancel";
  }
}
