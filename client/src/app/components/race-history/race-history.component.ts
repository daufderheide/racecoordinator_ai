import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
import { DisallowLapRecordsDialogComponent } from "@app/components/shared/disallow-lap-records-dialog/disallow-lap-records-dialog.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import {
  EditorSavedItem,
  EditorSavedListComponent,
} from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import {
  buildEditorNavOptions,
  EditorOptionDef,
} from "@app/components/shared/editor-section-nav/editor-nav-options";
import { EditorSectionClickDirective } from "@app/components/shared/editor-section-nav/editor-section-click.directive";
import { EditorSectionNavComponent } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { PreviewBadgeComponent } from "@app/components/shared/preview-badge/preview-badge.component";
import {
  GroupedRaceHistory,
  RaceHistoryDialogComponent,
} from "@app/components/shared/race-history-dialog/race-history-dialog.component";
import { RacePackageModalComponent } from "@app/components/shared/race-package-modal/race-package-modal.component";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { DateTimeFormatService } from "@app/services/date-time-format.service";
import { GuideStep } from "@app/services/help.service";
import { TranslationService } from "@app/services/translation.service";

const RACE_HISTORY_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "race-history-runs-table",
    sectionId: "race-history-runs-section",
    labelKey: "RHD_CARD_RUNS",
    hintKey: "RHD_CARD_RUNS",
    keywordKeys: ["RHD_BTN_OPEN_RACE"],
  },
  {
    id: "race-history-edit-laps-btn",
    sectionId: "race-history-records-section",
    labelKey: "RHD_BTN_EDIT_LAPS",
    hintKey: "RHD_CARD_LAP_RECORDS",
  },
  {
    id: "race-history-reset-records-btn",
    sectionId: "race-history-records-section",
    labelKey: "RHD_BTN_RESET_RECORDS",
    hintKey: "RHD_CARD_LAP_RECORDS",
  },
  {
    id: "race-history-export-package-btn",
    sectionId: "race-history-share-section",
    labelKey: "RHD_BTN_EXPORT_PACKAGE",
    hintKey: "RHD_CARD_SHARE",
  },
];

/**
 * Race History as a page in the editor layout. It reuses all the logic of the Race History
 * dialog (loading, grouping runs, opening a run, lap records, race packages) by extending it,
 * and only adds the page layout: the race list on the left and cards on the right.
 */
@Component({
  standalone: true,
  selector: "app-race-history",
  templateUrl: "./race-history.component.html",
  styleUrls: ["./race-history.component.css"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    LocalDatePipe,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSavedListComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    EditorSectionClickDirective,
    DisallowLapRecordsDialogComponent,
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    RacePackageModalComponent,
    PreviewBadgeComponent,
  ],
})
export class RaceHistoryComponent
  extends RaceHistoryDialogComponent
  implements OnInit
{
  private readonly t = inject(TranslationService);
  private readonly dates = inject(DateTimeFormatService);
  private readonly pageCdr = inject(ChangeDetectorRef);

  /** Empty state: back to Race Day Setup, where races (and demo races) start. */
  goToRaceDaySetup(): void {
    this.router.navigate(["/raceday-setup"]);
  }

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;
  /** The race list folded to its header bar. */
  savedListCollapsed = false;
  /** The race (group of runs) shown on the right. */
  pickedGroupId: string | null = null;

  readonly nav = new EditorCardNav({
    groups: [
      {
        id: "race",
        labelKey: "RHD_PAGE_GROUP_RACE",
        sections: [
          { id: "race-history-runs-section", titleKey: "RHD_CARD_RUNS" },
          {
            id: "race-history-records-section",
            titleKey: "RHD_CARD_LAP_RECORDS",
          },
          { id: "race-history-share-section", titleKey: "RHD_CARD_SHARE" },
        ],
      },
    ],
    container: ".race-history-sections-wrapper",
    storageKey: "race_history_cards",
    translation: this.t,
    options: () => buildEditorNavOptions(RACE_HISTORY_OPTION_DEFS, this.t),
  });

  private groupCache: { src: any[]; groups: GroupedRaceHistory[] } | null =
    null;

  override ngOnInit(): void {
    super.ngOnInit();
    this.loadHistories();
  }

  /** The grouped races, computed once per load instead of on every check. */
  override get groupedHistories(): GroupedRaceHistory[] {
    if (!this.groupCache || this.groupCache.src !== this.raceHistories) {
      this.groupCache = {
        src: this.raceHistories,
        groups: super.groupedHistories,
      };
    }
    return this.groupCache.groups;
  }

  /** The race list, rebuilt only when the races, the search or the language change. */
  get savedItems(): EditorSavedItem[] {
    const groups = this.groupedHistories;
    const demo = this.t.translate("RHD_BADGE_DEMO");
    const key = `${this.searchTerm}\u0000${demo}`;
    const c = this.savedCache;
    if (c && c.groups === groups && c.key === key) return c.items;
    const items = this.filteredHistories.map((g) => ({
      id: g.id,
      name: g.raceName,
      tagKey: g.isDemo ? demo : String(g.races.length),
    }));
    this.savedCache = { groups, key, items };
    return items;
  }

  private savedCache: {
    groups: GroupedRaceHistory[];
    key: string;
    items: EditorSavedItem[];
  } | null = null;

  /** The race shown on the right: the picked one, else the newest. */
  get pickedGroup(): GroupedRaceHistory | null {
    const groups = this.groupedHistories;
    return (
      groups.find((g) => g.id === this.pickedGroupId) ??
      this.filteredHistories[0] ??
      null
    );
  }

  onPickGroup(id: string): void {
    this.pickedGroupId = id;
    this.pageCdr.markForCheck();
  }

  runId(run: any): string {
    return run?._id || run?.id || run?.entity_id || "";
  }

  isSelectedRun(group: GroupedRaceHistory, run: any): boolean {
    return this.getSelectedRaceId(group) === this.runId(run);
  }

  /** Opens one run in the race screen (same as the dialog's Open Race). */
  openRun(group: GroupedRaceHistory, run: any): void {
    this.onSelectRaceForGroup(group.id, this.runId(run));
    this.openRace(group);
  }

  runDrivers(run: any): string {
    const list: any[] = Array.isArray(run?.drivers) ? run.drivers : [];
    const names = list
      .map((d) => (d?.driver?.name || d?.name || "").trim())
      .filter((n) => !!n);
    if (names.length <= 3) return names.join(", ");
    return `${names.slice(0, 3).join(", ")} +${names.length - 3}`;
  }

  runTrack(group: GroupedRaceHistory, run: any): string {
    return run?.track?.name || group.trackName || "";
  }

  private shortDate(ts: number | null): string {
    return ts === null
      ? ""
      : this.dates.format(ts, { day: "numeric", month: "short" });
  }

  /** Band text: the dates the race was run and its track. */
  get bandBlurb(): string {
    const g = this.pickedGroup;
    if (!g) return "";
    const first = this.dates.format(g.earliestDate, "shortDate");
    const last = this.dates.format(g.latestDate, "shortDate");
    const dates = first && last && first !== last ? `${first} – ${last}` : last;
    return [dates, g.trackName].filter((s) => !!s).join(" · ");
  }

  get runsSummary(): string {
    const g = this.pickedGroup;
    if (!g) return "";
    const date = this.shortDate(g.latestDate);
    return this.t.translate(
      g.races.length === 1 ? "RHD_RUNS_SUMMARY_ONE" : "RHD_RUNS_SUMMARY",
      { count: g.races.length, date },
    );
  }

  get recordsSummary(): string {
    const count = this.pickedGroup?.ineligibleLapCount ?? 0;
    if (count === 0) return this.t.translate("RHD_RECORDS_SUMMARY_NONE");
    return this.t.translate(
      count === 1 ? "RHD_RECORDS_SUMMARY_ONE" : "RHD_RECORDS_SUMMARY",
      { count },
    );
  }

  /** The run the Lap records and Share cards act on. */
  get selectedRunLabel(): string {
    const g = this.pickedGroup;
    if (!g) return "";
    const ts = this.getNumericRaceTimestamp(this.getSelectedRace(g));
    return this.dates.format(ts, "short");
  }

  get shareSummary(): string {
    return this.t.translate("RHD_SHARE_SUMMARY", {
      date: this.selectedRunLabel,
    });
  }

  getHelpSteps(): GuideStep[] {
    const t = this.t;
    return [
      {
        title: t.translate("RHD_HELP_WELCOME_TITLE"),
        content: t.translate("RHD_HELP_WELCOME_CONTENT"),
        position: "center",
      },
      {
        targetId: "race-history-panel",
        selector: "#race-history-panel",
        title: t.translate("RHD_HELP_LIST_TITLE"),
        content: t.translate("RHD_HELP_LIST_CONTENT"),
        position: "right",
      },
      {
        targetId: "race-history-runs-section",
        selector: "#race-history-runs-section",
        title: t.translate("RHD_HELP_RUNS_TITLE"),
        content: t.translate("RHD_HELP_RUNS_CONTENT"),
        position: "left",
      },
    ];
  }
}
