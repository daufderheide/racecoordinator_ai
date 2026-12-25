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
  eventFacts,
  RacedayLayoutHost,
  raceDetails,
  startBlocker,
} from "./raceday-layout";

/** Picks the season this race counts for. */
@Component({
  standalone: true,
  selector: "app-rdl-season-select",
  styleUrls: ["./raceday-layouts.css"],
  styles: [":host:host{display:block;flex:none;padding:0;overflow:visible}"],
  imports: [TranslatePipe, CustomSelectComponent, CustomOptionComponent],
  template: `
    <div class="rdl-box-head">
      <span class="rdl-label" id="rdl-season-select-label">{{
        "RDL_SEASON" | translate
      }}</span>
      @if (host().selectedSeason) {
        <button
          type="button"
          class="rdl-edit-link"
          id="rdl-edit-season"
          [title]="'RDS_BTN_EDIT_SEASON' | translate"
          (click)="host().editSelectedSeason()"
        >
          <span class="material-icons" aria-hidden="true">edit</span
          >{{ "RDL_EDIT" | translate }}
        </button>
      }
    </div>
    <app-custom-select
      class="rdl-select"
      aria-labelledby="rdl-season-select-label"
      [value]="host().selectedSeason?.entity_id ?? ''"
      [title]="'RDL_SEASON' | translate"
      (change)="pick($event)"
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
export class RdlSeasonSelectComponent {
  host = input.required<RacedayLayoutHost>();

  pick(id: string): void {
    const season = this.host().seasons.find((s) => s.entity_id === id);
    this.host().selectSeason(season);
  }
}

/** Picks the race or event, with the season beside it and its details below. */
@Component({
  standalone: true,
  selector: "app-rdl-race-box",
  styleUrls: ["./raceday-layouts.css"],
  styles: [":host:host{display:block;flex:none;padding:12px;overflow:visible}"],
  imports: [
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
    RdlSeasonSelectComponent,
  ],
  template: `
    <div class="rdl-select-row">
      <div class="rdl-select-col">
        <div class="rdl-box-head">
          <span class="rdl-label" id="rdl-race-select-label">{{
            "RDL_RACE_OR_EVENT" | translate
          }}</span>
          @if (
            !isEventSelected() &&
            host().selectedRace?.compatibility?.is_read_only
          ) {
            <span
              class="rdl-compat-badge badge-danger"
              [title]="'RE_BANNER_READ_ONLY_DESC' | translate"
            >
              <span class="material-icons" aria-hidden="true">lock</span>
              {{ "RD_BADGE_READ_ONLY" | translate }}
            </span>
          } @else if (
            !isEventSelected() &&
            host().selectedRace?.compatibility?.status === "DEGRADED"
          ) {
            <span
              class="rdl-compat-badge badge-warning"
              [title]="'RE_BANNER_DEGRADED_DESC' | translate"
            >
              <span class="material-icons" aria-hidden="true"
                >warning_amber</span
              >
              {{ "RD_BADGE_IGNORED_SETTINGS" | translate }}
            </span>
          }
          @if (canEdit()) {
            <button
              type="button"
              class="rdl-edit-link"
              id="rdl-edit-race"
              [title]="
                (isEventSelected()
                  ? 'RDS_TOOLTIP_EDIT_EVENT'
                  : 'RDS_TOOLTIP_EDIT_RACE'
                ) | translate
              "
              (click)="editSelection()"
            >
              <span class="material-icons" aria-hidden="true">edit</span
              >{{ "RDL_EDIT" | translate }}
            </button>
          }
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
            <app-custom-option
              [value]="'race:' + race.entity_id"
              [badgeIcon]="raceBadgeIcon(race)"
              [badgeClass]="raceBadgeClass(race)"
              [badgeTitle]="raceBadgeTitle(race)"
              >{{ race.name }}</app-custom-option
            >
          }
          @for (ev of host().events ?? []; track ev.entity_id) {
            <app-custom-option [value]="'event:' + ev.entity_id"
              >{{ "RDL_EVENT_PREFIX" | translate }}
              {{ ev.name }}</app-custom-option
            >
          }
        </app-custom-select>
      </div>
      <app-rdl-season-select
        class="rdl-select-col"
        [host]="host()"
      ></app-rdl-season-select>
    </div>
    @if (host().isEventMode && host().selectedEvent) {
      <ul class="rdl-facts">
        @for (fact of facts(); track fact.text) {
          <li>
            <span class="material-icons" aria-hidden="true">{{
              fact.icon
            }}</span
            ><span>{{ fact.text }}</span>
          </li>
        }
      </ul>
    } @else if (host().selectedRace) {
      <dl class="rdl-details">
        @for (d of details(); track d.labelKey) {
          <div>
            <dt>{{ d.labelKey | translate }}</dt>
            <dd [title]="d.value">{{ d.value }}</dd>
          </div>
        }
      </dl>
    } @else {
      <p class="rdl-empty-note">{{ "RDL_PICK_A_RACE" | translate }}</p>
    }
  `,
})
export class RdlRaceBoxComponent {
  host = input.required<RacedayLayoutHost>();
  private readonly t = inject(TranslationService);

  details() {
    return raceDetails(this.host(), this.t);
  }

  facts() {
    return eventFacts(this.host(), this.t);
  }

  selectedId(): string {
    const h = this.host();
    if (h.isEventMode && h.selectedEvent) {
      return "event:" + h.selectedEvent.entity_id;
    }
    return h.selectedRace ? "race:" + h.selectedRace.entity_id : "";
  }

  isEventSelected(): boolean {
    const h = this.host();
    return Boolean(h.isEventMode && h.selectedEvent);
  }

  canEdit(): boolean {
    const h = this.host();
    return (
      this.isEventSelected() || (!h.isEventMode && Boolean(h.selectedRace))
    );
  }

  editSelection(): void {
    const h = this.host();
    if (this.isEventSelected()) {
      h.editSelectedEvent?.();
    } else {
      h.editSelectedRace();
    }
  }

  pick(value: string): void {
    const h = this.host();
    const [kind, id] = String(value || "").split(":");
    if (kind === "race") {
      const race = h.races.find((r) => r.entity_id === id);
      if (race) h.selectRace(race);
    } else if (kind === "event") {
      const ev = h.events?.find((e) => e.entity_id === id);
      if (ev) h.selectEvent?.(ev);
    }
  }

  raceBadgeIcon(race: Race): string | undefined {
    const compat = (race as any)?.compatibility;
    if (compat?.is_read_only) return "lock";
    if (compat?.status === "DEGRADED") return "warning_amber";
    return undefined;
  }

  raceBadgeClass(race: Race): string {
    const compat = (race as any)?.compatibility;
    if (compat?.is_read_only) return "badge-danger";
    if (compat?.status === "DEGRADED") return "badge-warning";
    return "";
  }

  raceBadgeTitle(race: Race): string {
    const compat = (race as any)?.compatibility;
    if (compat?.is_read_only) {
      return this.t.translate("RE_BANNER_READ_ONLY_DESC");
    }
    if (compat?.status === "DEGRADED") {
      return this.t.translate("RE_BANNER_DEGRADED_DESC");
    }
    return "";
  }
}

/**
 * Start / Demo (or Join / End while a race runs), with why Start is off.
 * Start is wide and comes first; Demo is the small one beside it.
 */
@Component({
  standalone: true,
  selector: "app-rdl-start",
  styleUrls: ["./raceday-layouts.css"],
  styles: [
    `
      :host:host {
        display: block;
        flex: none;
        padding: 0;
        overflow: visible;
      }
    `,
  ],
  imports: [TranslatePipe],
  template: `
    <p class="rdl-why" aria-live="polite">{{ reason() }}</p>
    @if (canDuplicateToRun()) {
      <button
        type="button"
        class="rdl-duplicate"
        id="duplicate-to-run-btn"
        [title]="'RD_BTN_DUPLICATE_TO_RUN' | translate"
        (click)="host().duplicateSelectedRace?.()"
      >
        <span class="material-icons" aria-hidden="true">content_copy</span>
        {{ "RD_BTN_DUPLICATE_TO_RUN" | translate }}
      </button>
    }
    <div class="rdl-start-row">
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
        <div class="rdl-demo-group">
          <button
            type="button"
            class="rdl-demo"
            id="demo-race-btn"
            [disabled]="!!blocker()"
            [title]="'RDS_TOOLTIP_DEMO_RACE' | translate"
            (click)="host().startDemo()"
          >
            {{ "RDS_BTN_DEMO_RACE" | translate }}
          </button>
          <button
            type="button"
            class="rdl-demo rdl-demo-gear"
            id="demo-settings-btn"
            [title]="'RDS_DEMO_CONFIG_TITLE' | translate"
            [attr.aria-label]="'RDS_DEMO_CONFIG_TITLE' | translate"
            (click)="host().openDemoSettings()"
          >
            <span class="material-icons" aria-hidden="true">settings</span>
          </button>
        </div>
      }
    </div>
  `,
})
export class RdlStartComponent {
  host = input.required<RacedayLayoutHost>();
  private readonly t = inject(TranslationService);

  blocker(): string {
    return startBlocker(this.host(), this.t);
  }

  /** The reason to show; none while a race runs (then it's Join / End). */
  reason(): string {
    return this.host().isRaceRunning ? "" : this.blocker();
  }

  canDuplicateToRun(): boolean {
    const h = this.host();
    return (
      !h.isRaceRunning &&
      !h.isEventMode &&
      (h.selectedRace as any)?.compatibility?.can_run === false
    );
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
    ":host:host{display:inline-flex;flex-direction:row;gap:4px;flex:none;padding:0;overflow:visible}",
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
    ":host:host{display:block;padding:0;overflow:visible}",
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

/** Which tab shows below the season; remembered on this PC. */
export type RdlRankTab = "season" | "elo" | "projections";
const RANK_TAB_KEY = "rc2.raceday.rankTab";

/**
 * The season's standings, the driver rankings and the pre-race projections, as
 * tabs. Follows the season until the user picks a tab; then that is remembered.
 */
@Component({
  standalone: true,
  selector: "app-rdl-standings",
  styleUrls: ["./raceday-layouts.css"],
  styles: [
    ":host:host{display:flex;flex-direction:column;min-height:0;padding:0;overflow:hidden}",
  ],
  imports: [
    TranslatePipe,
    SeasonSummaryComponent,
    EloSummaryComponent,
    ProjectionSummaryComponent,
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
    </div>
    <div class="rdl-tab-body rdl-scroll" role="tabpanel">
      @if (tab() === "season") {
        @if (host().selectedSeason) {
          <app-season-summary
            [season]="host().selectedSeason"
            [standings]="host().seasonStandings"
            [showName]="false"
            [compact]="true"
          ></app-season-summary>
        } @else {
          <p class="rdl-empty-note">{{ "RDL_NO_SEASON_NOTE" | translate }}</p>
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
          (help)="showProjectionsHelp()"
        ></app-projection-summary>
      }
    </div>
  `,
})
export class RdlStandingsComponent implements OnDestroy {
  host = input.required<RacedayLayoutHost>();
  private readonly help = inject(HelpService, { optional: true });
  private readonly t = inject(TranslationService);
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
        targetId: "projection-summary-title",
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
}

function readRankTab(): RdlRankTab | null {
  try {
    const v = localStorage.getItem(RANK_TAB_KEY);
    return v === "season" || v === "elo" || v === "projections" ? v : null;
  } catch {
    return null;
  }
}
