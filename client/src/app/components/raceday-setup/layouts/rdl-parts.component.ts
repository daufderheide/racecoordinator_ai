import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  effect,
  inject,
  input,
  OnDestroy,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { EloSummaryComponent } from "@app/components/shared/elo-summary/elo-summary.component";
import { ProjectionSummaryComponent } from "@app/components/shared/projection-summary/projection-summary.component";
import { SeasonSummaryComponent } from "@app/components/shared/season-summary/season-summary.component";
import { Race } from "@app/models/race";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { HelpService } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

import {
  activeRace,
  raceChoices,
  RacedayLayoutHost,
  raceFacts,
  raceKindImage,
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
    <div
      class="rdl-formats"
      [class.rdl-shrink]="shrink()"
      [style.grid-template-columns]="columns()"
    >
      @for (race of cards(); track race.entity_id; let i = $index) {
        <button
          type="button"
          class="rdl-fmt"
          [class.active]="isActive(race)"
          [attr.aria-pressed]="isActive(race)"
          [style.background-image]="'url(' + image(race) + ')'"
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
    <div class="rdl-select-row">
      <div class="rdl-select-col">
        <div class="rdl-label" id="rdl-race-select-label">
          {{ "RDL_RACE_OR_EVENT" | translate }}
        </div>
        <app-custom-select
          class="rdl-select"
          aria-labelledby="rdl-race-select-label"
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
              >{{ "RDL_EVENT_PREFIX" | translate }}
              {{ ev.name }}</app-custom-option
            >
          }
        </app-custom-select>
      </div>
      <div class="rdl-select-col">
        <div class="rdl-label" id="rdl-season-select-label">
          {{ "RDL_SEASON" | translate }}
        </div>
        <app-custom-select
          class="rdl-select"
          aria-labelledby="rdl-season-select-label"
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
      </div>
    </div>
  `,
})
export class RdlRacePickerComponent {
  host = input.required<RacedayLayoutHost>();
  /** How many picture cards to show. */
  count = input(4);
  /** Cards per row. */
  perRow = input(2);
  /** On short windows, show only the first row of cards. */
  shrink = input(false);

  cards(): Race[] {
    return raceChoices(this.host(), this.count());
  }

  columns(): string {
    return `repeat(${this.perRow()}, minmax(0, 1fr))`;
  }

  image(race: Race): string {
    return raceKindImage(race);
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

/**
 * Start / Demo (or Join / End while a race runs), with why Start is off.
 * In the page header (inHeader) they sit in one row, Demo before Start, so
 * the two most important buttons are always in the same top-right spot.
 */
@Component({
  standalone: true,
  selector: "app-rdl-start",
  styleUrls: ["./raceday-layouts.css"],
  styles: [
    `
      :host {
        display: block;
        flex: none;
        padding: 0;
        overflow: visible;
      }
      :host(.in-header) {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 10px;
      }
      :host(.in-header) .rdl-go {
        width: auto;
        padding: 10px 26px;
        font-size: 17px;
        border-radius: 10px;
      }
      :host(.in-header) .rdl-demo {
        width: auto;
        margin: 0;
        padding: 9px 18px;
        font-size: 13px;
      }
      :host(.in-header) .rdl-why {
        margin: 0;
        max-width: 360px;
        text-align: right;
        min-height: 0;
        line-height: 1.25;
      }
    `,
  ],
  host: { "[class.in-header]": "inHeader()" },
  imports: [TranslatePipe, NgTemplateOutlet],
  template: `
    @if (host().isRaceRunning) {
      @if (inHeader()) {
        <button type="button" class="rdl-demo" (click)="host().promptEndRace()">
          {{ "RDS_BTN_END_RACE" | translate }}
        </button>
      }
      <button type="button" class="rdl-go" (click)="host().joinRace()">
        <span class="material-icons" aria-hidden="true">flag</span>
        {{ "RDS_BTN_JOIN_RACE" | translate }}
      </button>
      @if (!inHeader()) {
        <button type="button" class="rdl-demo" (click)="host().promptEndRace()">
          {{ "RDS_BTN_END_RACE" | translate }}
        </button>
      }
    } @else if (inHeader()) {
      <p class="rdl-why" aria-live="polite">{{ blocker() }}</p>
      <ng-container *ngTemplateOutlet="demoBtn"></ng-container>
      <ng-container *ngTemplateOutlet="startBtn"></ng-container>
    } @else {
      <ng-container *ngTemplateOutlet="startBtn"></ng-container>
      <p class="rdl-why" aria-live="polite">{{ blocker() }}</p>
      <ng-container *ngTemplateOutlet="demoBtn"></ng-container>
    }
    <ng-template #startBtn>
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
    </ng-template>
    <ng-template #demoBtn>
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
    </ng-template>
  `,
})
export class RdlStartComponent {
  host = input.required<RacedayLayoutHost>();
  /** Shown in the page header: one row, Demo before Start. */
  inHeader = input(false);
  private readonly t = inject(TranslationService);

  blocker(): string {
    return startBlocker(this.host(), this.t);
  }
}

/**
 * The line-up buttons Classic has, as small icon buttons: add everyone,
 * remove everyone, shuffle, sort by ELO, and the full roster.
 */
@Component({
  standalone: true,
  selector: "app-rdl-lineup-tools",
  styleUrls: ["./raceday-layouts.css"],
  styles: [
    ":host{display:inline-flex;flex-direction:row;gap:4px;flex:none;padding:0;overflow:visible}",
  ],
  imports: [TranslatePipe],
  template: `
    @if (
      host().unselectedParticipants.length > 0 && host().addAllParticipants
    ) {
      <button
        type="button"
        class="rdl-tool"
        id="rdl-add-all"
        [title]="'RDS_TOOLTIP_ADD_ALL' | translate"
        [attr.aria-label]="'RDS_TOOLTIP_ADD_ALL' | translate"
        (click)="host().addAllParticipants!()"
      >
        <span class="material-icons" aria-hidden="true">group_add</span>
      </button>
    }
    @if (
      host().selectedParticipants.length > 0 && host().removeAllParticipants
    ) {
      <button
        type="button"
        class="rdl-tool"
        id="rdl-remove-all"
        [title]="'RDS_TOOLTIP_REMOVE_ALL' | translate"
        [attr.aria-label]="'RDS_BTN_REMOVE_ALL' | translate"
        (click)="host().removeAllParticipants!()"
      >
        <span class="material-icons" aria-hidden="true">group_remove</span>
      </button>
    }
    @if (
      host().selectedParticipants.length > 1 && host().randomizeParticipants
    ) {
      <button
        type="button"
        class="rdl-tool"
        id="rdl-shuffle"
        [title]="'RDS_TOOLTIP_RANDOMIZE' | translate"
        [attr.aria-label]="'RDS_BTN_RANDOMIZE' | translate"
        (click)="host().randomizeParticipants!()"
      >
        <span class="material-icons" aria-hidden="true">shuffle</span>
      </button>
    }
    @if (
      host().selectedParticipants.length > 1 &&
      host().eloRankings?.length &&
      host().sortByRanking
    ) {
      <button
        type="button"
        class="rdl-tool"
        id="rdl-sort-elo"
        [title]="'RDS_TOOLTIP_SORT_BY_RANKING' | translate"
        [attr.aria-label]="'RDS_TOOLTIP_SORT_BY_RANKING' | translate"
        (click)="host().sortByRanking!()"
      >
        <span class="material-icons" aria-hidden="true">sort</span>
      </button>
    }
    @if (host().openRacingRosterDialog) {
      <button
        type="button"
        class="rdl-tool"
        id="rdl-roster"
        [title]="'RDS_TOOLTIP_VIEW_ROSTER' | translate"
        [attr.aria-label]="'RDS_TOOLTIP_VIEW_ROSTER' | translate"
        (click)="host().openRacingRosterDialog!()"
      >
        <span class="material-icons" aria-hidden="true">visibility</span>
      </button>
    }
  `,
})
export class RdlLineupToolsComponent {
  host = input.required<RacedayLayoutHost>();
}

/**
 * Filter the drivers to add by label, like Classic (and sharing its
 * choice). Only shown when there are driver labels.
 */
@Component({
  standalone: true,
  selector: "app-rdl-label-filter",
  styleUrls: ["./raceday-layouts.css"],
  styles: [
    ":host{display:block;padding:0;overflow:visible}",
    ".rdl-label-row{display:flex;gap:6px;align-items:center}",
  ],
  host: {
    "[style.display]": "host().driverLabels?.length ? null : 'none'",
  },
  imports: [
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
  template: `
    @if (host().driverLabels?.length) {
      <div class="rdl-label-row">
        <app-custom-select
          class="rdl-select rdl-label-select"
          id="rdl-label-filter"
          [multiple]="true"
          [ngModel]="host().selectedAvailableLabelIds ?? []"
          (ngModelChange)="host().onAvailableLabelFilterChange?.($event)"
          [placeholder]="'RDS_ALL_LABELS' | translate"
          [multiCountText]="'RDS_LABELS_SELECTED' | translate"
          [clearTooltip]="'RDS_CLEAR_LABEL_FILTER' | translate"
        >
          <app-custom-option value="">{{
            "RDS_ALL_LABELS" | translate
          }}</app-custom-option>
          @for (label of host().driverLabels; track label.entity_id) {
            <app-custom-option
              [value]="label.entity_id"
              [color]="label.color"
              >{{ label.name }}</app-custom-option
            >
          }
        </app-custom-select>
        @if ((host().selectedAvailableLabelIds?.length ?? 0) > 1) {
          <button
            type="button"
            class="rdl-tool rdl-match-mode"
            id="rdl-label-match-mode"
            [title]="'RDS_MATCH_MODE' | translate"
            (click)="host().toggleAvailableLabelMatchMode?.()"
          >
            {{
              (host().availableLabelMatchMode === "all"
                ? "RDS_MATCH_ALL"
                : "RDS_MATCH_ANY"
              ) | translate
            }}
          </button>
        }
      </div>
    }
  `,
})
export class RdlLabelFilterComponent {
  host = input.required<RacedayLayoutHost>();
}

/** Which tab the standings panel shows; remembered on this PC. */
export type RdlRankTab = "season" | "elo" | "projections";
const RANK_TAB_KEY = "rcai.raceday.rankTab";

/**
 * The season's standings, ELO rankings, and pre-race projections, as tabs.
 * Season is shown by default when a season is picked; the choice is remembered.
 */
@Component({
  standalone: true,
  selector: "app-rdl-standings",
  styleUrls: ["./raceday-layouts.css"],
  styles: [
    ":host{display:flex;flex-direction:column;min-height:0;padding:0;overflow:hidden}",
  ],
  imports: [
    TranslatePipe,
    SeasonSummaryComponent,
    EloSummaryComponent,
    ProjectionSummaryComponent,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
  template: `
    <div class="rdl-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="rdl-tab"
        id="rdl-tab-season"
        [class.active]="tab() === 'season'"
        [attr.aria-selected]="tab() === 'season'"
        (click)="setTab('season')"
      >
        <span class="material-icons" aria-hidden="true">emoji_events</span
        >{{ "RDL_SEASON" | translate }}
      </button>
      <button
        type="button"
        role="tab"
        class="rdl-tab"
        id="rdl-tab-elo"
        [class.active]="tab() === 'elo'"
        [attr.aria-selected]="tab() === 'elo'"
        (click)="setTab('elo')"
      >
        <span class="material-icons" aria-hidden="true">leaderboard</span
        >{{ "RDL_ELO_TAB" | translate }}
      </button>
      <button
        type="button"
        role="tab"
        class="rdl-tab"
        id="rdl-tab-projections"
        [class.active]="tab() === 'projections'"
        [attr.aria-selected]="tab() === 'projections'"
        (click)="setTab('projections')"
      >
        <span class="material-icons" aria-hidden="true">analytics</span
        >{{ "RDL_PROJECTIONS_TAB" | translate }}
      </button>
      @if (tab() === "projections") {
        <button
          type="button"
          class="rdl-tab-help"
          id="rdl-projections-help"
          [title]="'RDL_PROJ_HELP_TITLE' | translate"
          [attr.aria-label]="'RDL_PROJ_HELP_TITLE' | translate"
          (click)="showProjectionsHelp()"
        >
          <span class="material-icons" aria-hidden="true">help_outline</span>
        </button>
      }
    </div>
    <div class="rdl-tab-body rdl-scroll" role="tabpanel">
      @if (tab() === "season") {
        @if (host().selectedSeason) {
          <app-season-summary
            [season]="host().selectedSeason"
            [standings]="host().seasonStandings"
            [compact]="true"
            [showEdit]="true"
            (edit)="host().editSelectedSeason()"
          ></app-season-summary>
        } @else {
          <p class="rdl-empty-note">{{ "RDL_NO_SEASON_NOTE" | translate }}</p>
          @if (host().seasons.length) {
            <app-custom-select
              class="rdl-select"
              [value]="''"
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
          }
        }
      } @else if (tab() === "elo") {
        <app-elo-summary
          [rankings]="host().eloRankings"
          [compact]="true"
          (explore)="host().openEloExplorer()"
        ></app-elo-summary>
      } @else {
        <app-projection-summary
          [prediction]="host().preRacePrediction"
          [loading]="!!host().preRacePredictionLoading"
          [hasRace]="!!targetRace()"
          [hasDrivers]="host().selectedParticipants.length > 0"
          [raceName]="targetRace()?.name || ''"
          [isTimedRace]="isTimedRace()"
          [compact]="true"
          [resolveDriverName]="resolveDriverName"
          (refresh)="host().refreshPreRaceProjections?.()"
        ></app-projection-summary>
      }
    </div>
  `,
})
export class RdlStandingsComponent implements OnDestroy {
  host = input.required<RacedayLayoutHost>();
  private readonly help = inject(HelpService, { optional: true });
  private readonly t = inject(TranslationService);
  /** The tab the user picked, or null to follow the season. */
  private readonly picked = signal<RdlRankTab | null>(readRankTab());

  constructor() {
    effect(() => {
      this.host().setPreRaceProjectionsActive?.(this.tab() === "projections");
    });
  }

  ngOnDestroy(): void {
    this.host().setPreRaceProjectionsActive?.(false);
  }

  /** Plain-language explanation of the Projections tab, as a help popup. */
  showProjectionsHelp(): void {
    this.help?.startGuide([
      {
        targetId: "rdl-tab-projections",
        title: this.t.translate("RDL_PROJ_HELP_TITLE"),
        content: this.t.translate("RDL_PROJ_HELP_BODY"),
        position: "left",
      },
    ]);
  }

  tab(): RdlRankTab {
    return this.picked() ?? (this.host().selectedSeason ? "season" : "elo");
  }

  setTab(tab: RdlRankTab): void {
    this.picked.set(tab);
    try {
      localStorage.setItem(RANK_TAB_KEY, tab);
    } catch {
      /* private mode: just not remembered */
    }
  }

  targetRace(): Race | undefined {
    return activeRace(this.host());
  }

  isTimedRace(): boolean {
    const r: any = this.targetRace();
    return /time/i.test(String(r?.heat_scoring?.finish_method || ""));
  }

  readonly resolveDriverName = (
    driverId: string,
    fallbackName: string,
  ): string => {
    const h = this.host();
    const match = h.selectedParticipants.find((p) => p.entity_id === driverId);
    return match ? h.getLocalizedName(match) : fallbackName;
  };

  pickSeason(id: string): void {
    const season = this.host().seasons.find((s) => s.entity_id === id);
    this.host().selectSeason(season);
  }
}

function readRankTab(): RdlRankTab | null {
  try {
    const v = localStorage.getItem(RANK_TAB_KEY);
    return v === "season" || v === "elo" || v === "projections" ? v : null;
  } catch {
    return null;
  }
}
