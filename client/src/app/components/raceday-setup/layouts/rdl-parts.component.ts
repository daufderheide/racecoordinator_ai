import { Component, inject, input } from "@angular/core";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { EloSummaryComponent } from "@app/components/shared/elo-summary/elo-summary.component";
import { SeasonSummaryComponent } from "@app/components/shared/season-summary/season-summary.component";
import { Race } from "@app/models/race";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { TranslationService } from "@app/services/translation.service";

import {
  RacedayLayoutHost,
  raceChoices,
  raceFacts,
  raceImage,
  startBlocker,
} from "./raceday-layout";

/** Race picture cards, then every format and event, then the season. */
@Component({
  standalone: true,
  selector: "app-rdl-race-picker",
  styleUrls: ["./raceday-layouts.css"],
  styles: [":host{display:block;flex:none;padding:0;overflow:visible}"],
  imports: [TranslatePipe, CustomSelectComponent, CustomOptionComponent],
  template: `
    <div class="rdl-formats" [style.grid-template-columns]="columns()">
      @for (race of cards(); track race.entity_id; let i = $index) {
        <button
          type="button"
          class="rdl-fmt"
          [class.active]="isActive(race)"
          [attr.aria-pressed]="isActive(race)"
          [style.background-image]="'url(' + image(i) + ')'"
          [title]="race.name"
          (click)="host().selectRace(race)"
        >
          @if (isActive(race)) {
            <span class="material-icons rdl-fmt-check" aria-hidden="true"
              >check_circle</span
            >
          }
          <span class="rdl-fmt-text">
            <span class="rdl-fmt-name">{{ race.name }}</span>
            <span class="rdl-fmt-sub">{{ host().getTrackName(race) }}</span>
          </span>
        </button>
      }
    </div>
    <app-custom-select
      class="rdl-select"
      [value]="selectedId()"
      [extendToPageBottom]="true"
      [title]="'RDS_TOOLTIP_RACE_SELECTOR' | translate"
      (change)="pick($event)"
    >
      @for (race of host().races; track race.entity_id) {
        <app-custom-option [value]="'race:' + race.entity_id">{{
          race.name
        }}</app-custom-option>
      }
      @for (ev of events(); track ev.entity_id) {
        <app-custom-option [value]="'event:' + ev.entity_id"
          >{{ "RDL_EVENT_PREFIX" | translate }} {{ ev.name }}</app-custom-option
        >
      }
    </app-custom-select>
    <app-custom-select
      class="rdl-select"
      [value]="host().selectedSeason?.entity_id ?? ''"
      [title]="'RDL_SEASON' | translate"
      (change)="pickSeason($event)"
    >
      <app-custom-option value="">{{
        "RDL_NO_SEASON" | translate
      }}</app-custom-option>
      @for (season of host().seasons; track season.entity_id) {
        <app-custom-option [value]="season.entity_id">{{
          season.name
        }}</app-custom-option>
      }
    </app-custom-select>
  `,
})
export class RdlRacePickerComponent {
  host = input.required<RacedayLayoutHost>();
  /** How many picture cards to show. */
  count = input(4);
  /** Cards per row. */
  perRow = input(2);

  cards(): Race[] {
    return raceChoices(this.host(), this.count());
  }

  columns(): string {
    return `repeat(${this.perRow()}, minmax(0, 1fr))`;
  }

  image(i: number): string {
    return raceImage(i);
  }

  events(): any[] {
    return (this.host() as any).events || [];
  }

  isActive(race: Race): boolean {
    const h: any = this.host();
    return !h.isEventMode && h.selectedRace?.entity_id === race.entity_id;
  }

  selectedId(): string {
    const h: any = this.host();
    if (h.isEventMode && h.selectedEvent) {
      return "event:" + h.selectedEvent.entity_id;
    }
    return h.selectedRace ? "race:" + h.selectedRace.entity_id : "";
  }

  pick(value: string): void {
    const h: any = this.host();
    const [kind, id] = String(value || "").split(":");
    if (kind === "race") {
      const race = h.races.find((r: Race) => r.entity_id === id);
      if (race) h.selectRace(race);
    } else if (kind === "event") {
      const ev = this.events().find((e) => e.entity_id === id);
      if (ev) h.selectEvent(ev);
    }
  }

  pickSeason(id: string): void {
    const season = this.host().seasons.find((s) => s.entity_id === id);
    this.host().selectSeason(season);
  }
}

/** "What happens" with the selected race, in plain words. */
@Component({
  standalone: true,
  selector: "app-rdl-race-facts",
  styleUrls: ["./raceday-layouts.css"],
  styles: [":host{display:block;flex:none;padding:0;overflow:visible}"],
  imports: [TranslatePipe],
  template: `
    <ul class="rdl-facts">
      @for (fact of facts(); track fact.text) {
        <li>
          <span class="material-icons" aria-hidden="true">{{ fact.icon }}</span
          ><span>{{ fact.text }}</span>
        </li>
      } @empty {
        <li>
          <span class="material-icons" aria-hidden="true">info</span
          ><span>{{ "RDL_PICK_A_RACE" | translate }}</span>
        </li>
      }
    </ul>
  `,
})
export class RdlRaceFactsComponent {
  host = input.required<RacedayLayoutHost>();
  private readonly t = inject(TranslationService);

  facts() {
    return raceFacts(this.host(), this.t);
  }
}

/** Start / Demo (or Join / End while a race runs), with why Start is off. */
@Component({
  standalone: true,
  selector: "app-rdl-start",
  styleUrls: ["./raceday-layouts.css"],
  styles: [":host{display:block;flex:none;padding:0;overflow:visible}"],
  imports: [TranslatePipe],
  template: `
    @if (host().isRaceRunning) {
      <button type="button" class="rdl-go" (click)="host().joinRace()">
        <span class="material-icons" aria-hidden="true">flag</span>
        {{ "RDS_BTN_JOIN_RACE" | translate }}
      </button>
      <button type="button" class="rdl-demo" (click)="host().promptEndRace()">
        {{ "RDS_BTN_END_RACE" | translate }}
      </button>
    } @else {
      <button
        type="button"
        class="rdl-go"
        id="start-race-btn"
        [disabled]="!!blocker()"
        [title]="blocker() || ('RDS_TOOLTIP_START_RACE' | translate)"
        (click)="host().startRace(false)"
      >
        <span class="material-icons" aria-hidden="true">flag</span>
        {{ "RDS_BTN_START_RACE" | translate }}
      </button>
      <p class="rdl-why" aria-live="polite">{{ blocker() }}</p>
      <button
        type="button"
        class="rdl-demo"
        id="demo-race-btn"
        [disabled]="!!blocker()"
        [title]="'RDS_TOOLTIP_DEMO_RACE' | translate"
        (click)="host().startRace(true)"
      >
        {{ "RDS_BTN_DEMO_RACE" | translate }}
      </button>
    }
  `,
})
export class RdlStartComponent {
  host = input.required<RacedayLayoutHost>();
  private readonly t = inject(TranslationService);

  blocker(): string {
    return startBlocker(this.host(), this.t);
  }
}

/** The season's standings, or the ELO top list when no season is picked. */
@Component({
  standalone: true,
  selector: "app-rdl-standings",
  styleUrls: ["./raceday-layouts.css"],
  styles: [":host{display:block;flex:none;padding:0;overflow:visible}"],
  imports: [SeasonSummaryComponent, EloSummaryComponent],
  template: `
    @if (host().selectedSeason) {
      <app-season-summary
        [season]="host().selectedSeason"
        [standings]="host().seasonStandings"
        [compact]="true"
        [showEdit]="true"
        (edit)="host().editSelectedSeason()"
      ></app-season-summary>
    } @else {
      <app-elo-summary
        [rankings]="host().eloRankings"
        [compact]="true"
        (explore)="host().openEloExplorer()"
      ></app-elo-summary>
    }
  `,
})
export class RdlStandingsComponent {
  host = input.required<RacedayLayoutHost>();
}
