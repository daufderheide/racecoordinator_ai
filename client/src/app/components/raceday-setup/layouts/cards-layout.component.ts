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
  matchesSearch,
  onAvatarError,
  raceChoices,
  RacedayLayoutHost,
  raceFacts,
  raceImage,
} from "./raceday-layout";
import { RdlDrag } from "./rdl-drag";
import {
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
  readonly idOf = idOf;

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
    return this.host().unselectedParticipants.filter((p) =>
      matchesSearch(this.host(), p, this.search),
    );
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
