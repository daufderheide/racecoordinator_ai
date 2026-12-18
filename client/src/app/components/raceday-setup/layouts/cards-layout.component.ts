import { Component, inject, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Participant } from "@app/components/raceday-setup/raceday-setup-participant.helper";
import { Race } from "@app/models/race";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import {
  avatarOf,
  eloOf,
  idOf,
  laneColor,
  laneCount,
  onAvatarError,
  poolOf,
  raceChoices,
  RacedayLayoutHost,
  raceFacts,
  raceImage,
} from "./raceday-layout";
import { RdlDrag } from "./rdl-drag";
import { RdlKeys } from "./rdl-keys";
import {
  RdlLabelFilterComponent,
  RdlLineupToolsComponent,
  RdlRacePickerComponent,
  RdlStandingsComponent,
  RdlStartComponent,
} from "./rdl-parts.component";

/**
 * Race Day layout E: the race picture as a billboard, tonight's line-up as
 * driver cards on it, everyone else in the garage below.
 */
@Component({
  standalone: true,
  selector: "app-raceday-cards-layout",
  templateUrl: "./cards-layout.component.html",
  styleUrls: ["./raceday-layouts.css", "./cards-layout.component.css"],
  imports: [
    FormsModule,
    TranslatePipe,
    RdlRacePickerComponent,
    RdlStandingsComponent,
    RdlStartComponent,
    RdlLineupToolsComponent,
    RdlLabelFilterComponent,
  ],
})
export class CardsLayoutComponent {
  host = input.required<RacedayLayoutHost>();
  /** Drag drivers onto lanes, swap lanes, drag back to take out. */
  readonly drag = new RdlDrag(() => this.host());
  readonly avatarOf = avatarOf;
  readonly onAvatarError = onAvatarError;
  private readonly t = inject(TranslationService);

  search = "";
  /** Whether the "Find a driver" box has the keyboard. */
  searchFocused = false;
  readonly idOf = idOf;
  /** Up/Down/Enter in the search box, Delete on a lane card: like Classic. */
  readonly keys = new RdlKeys(
    () => this.host(),
    () => this.garage(),
    () => (this.search = ""),
  );

  lanes(): number {
    return laneCount(this.host());
  }

  choices(): Race[] {
    return raceChoices(this.host());
  }

  /** The selected race's place in the choices (for its picture and ‹ ›). */
  index(): number {
    const id = this.host().selectedRace?.entity_id;
    return Math.max(
      0,
      this.choices().findIndex((r) => r.entity_id === id),
    );
  }

  image(): string {
    return raceImage(this.index());
  }

  step(by: number): void {
    const list = this.choices();
    if (list.length === 0) return;
    const next = (this.index() + by + list.length) % list.length;
    this.host().selectRace(list[next]);
  }

  facts() {
    // The track line is on the billboard already; keep the rest short.
    return raceFacts(this.host(), this.t).slice(1, 5);
  }

  line(): { index: number; p: Participant | null }[] {
    const list = this.host().selectedParticipants;
    return Array.from({ length: this.lanes() }, (_, i) => ({
      index: i,
      p: list[i] ?? null,
    }));
  }

  nextHeats(): Participant[] {
    return this.host().selectedParticipants.slice(this.lanes());
  }

  garage(): Participant[] {
    return poolOf(this.host(), this.search, this.t);
  }

  color(i: number): string {
    return laneColor(this.host(), i);
  }

  elo(p: Participant) {
    return eloOf(this.host(), p);
  }

  add(p: Participant): void {
    this.host().toggleParticipantSelection(p, false);
  }

  remove(p: Participant): void {
    this.host().toggleParticipantSelection(p, true);
  }
}
