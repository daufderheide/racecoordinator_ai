import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, ParamMap } from "@angular/router";
import { Subscription } from "rxjs";
import {
  EloHistoryGraphComponent,
  EloTimelineEvent,
} from "@app/components/elo-rankings/elo-history-graph/elo-history-graph.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { EditorPanelToggleComponent } from "@app/components/shared/editor-panel-toggle/editor-panel-toggle.component";
import { EditorSavedListComponent } from "@app/components/shared/editor-saved-list/editor-saved-list.component";
import { EditorSectionComponent } from "@app/components/shared/editor-section/editor-section.component";
import { EditorCardNav } from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorTitleComponent } from "@app/components/shared/editor-title/editor-title.component";
import { isAtLeast, Role } from "@app/models/role";
import { LocalDatePipe } from "@app/pipes/local-date.pipe";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AuthService } from "@app/services/auth.service";
import { DateTimeFormatService } from "@app/services/date-time-format.service";
import {
  EloAuditPoint,
  EloAuditRow,
  EloExplorerQuery,
  EloExplorerResponse,
  EloExplorerScope,
  EloExplorerService,
  EloPreviewEntrantRequest,
  EloPreviewResponse,
  EloRaceLedger,
  EloResetPayload,
  EloSyncBundlePayload,
  EloSyncConfigUpdate,
  EloSyncStatus,
  EloSyncSummary,
} from "@app/services/elo-explorer.service";
import { HelpService } from "@app/services/help.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { TranslationService } from "@app/services/translation.service";

import {
  buildExplorerCsv,
  downloadJsonBundle,
  EloExplorerSavedConfig,
  ExplorerSortColumn,
  ExplorerTab,
  getEloExplorerHelpSteps,
  getLedgerStatusKey,
  loadEloExplorerConfig,
  normalizeSavedConfig,
  saveEloExplorerConfig,
  sortAuditRows,
} from "./elo-explorer.utils";
import {
  ELO_EXPLORER_CARD_GROUPS,
  headToHeadSummary,
  historySummary,
  leaderboardSummary,
  ledgerSummary,
  rankedDriverItems,
  ratingSummary,
  simulatorSummary,
} from "./elo-explorer-cards.helper";
import { EloResetModalComponent } from "./elo-reset-modal/elo-reset-modal.component";
import {
  EloRulesDraft,
  EloRulesModalComponent,
} from "./elo-rules-modal/elo-rules-modal.component";
import {
  EloSimulatorComponent,
  SimulatorLineupEntry,
} from "./elo-simulator/elo-simulator.component";
import { EloSyncModalComponent } from "./elo-sync-modal/elo-sync-modal.component";

@Component({
  standalone: true,
  selector: "app-elo-explorer",
  templateUrl: "./elo-explorer.component.html",
  styleUrls: ["./elo-explorer.component.css"],
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    LocalDatePipe,
    EditorTitleComponent,
    EditorPanelToggleComponent,
    EditorSavedListComponent,
    EditorSectionComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    EloHistoryGraphComponent,
    EloResetModalComponent,
    EloRulesModalComponent,
    EloSimulatorComponent,
    EloSyncModalComponent,
  ],
})
export class EloExplorerComponent implements OnInit, OnDestroy {
  private readonly eloExplorerService = inject(EloExplorerService);
  private readonly authService = inject(AuthService, { optional: true });
  private readonly helpLinkService = inject(HelpLinkService, {
    optional: true,
  });
  private readonly helpService = inject(HelpService, { optional: true });
  private readonly translationService = inject(TranslationService, {
    optional: true,
  });
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dateFormat = inject(DateTimeFormatService, {
    optional: true,
  });

  /** The left column (filters and ranked drivers) folded to a rail. */
  sidePanelCollapsed = false;
  rankedListCollapsed = false;
  /** Which cards are open, remembered between visits. */
  readonly nav = new EditorCardNav({
    groups: ELO_EXPLORER_CARD_GROUPS,
    container: ".elo-sections-wrapper",
    storageKey: "elo_explorer_cards",
    translation: this.translationService as TranslationService,
  });

  data = signal<EloExplorerResponse | null>(null);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  isMutating = signal<boolean>(false);
  isDirector = signal<boolean>(false);

  scope = signal<EloExplorerScope>("overall");
  demoMode = signal<boolean>(false);
  selectedRaceId = signal<string>("");
  selectedSeasonId = signal<string>("");
  entryKind = signal<"all" | "driver" | "team">("all");
  activeMonths = signal<number>(0);
  ignoreReset = signal<boolean>(false);
  searchTerm = signal<string>("");

  activeTab = signal<ExplorerTab>("leaderboard");
  sortColumn = signal<ExplorerSortColumn>("position");
  sortDirection = signal<"ascending" | "descending">("ascending");

  selectedDriverKey = signal<string>("");
  compareDriverKey = signal<string>("");
  expandedDriverRaceIds = signal<Set<string>>(new Set());

  ledgerFilter = signal<"all" | "counted" | "excluded">("all");
  selectedHistoryId = signal<string>("");
  expandedLedgerEntries = signal<Set<string>>(new Set());

  previewResult = signal<EloPreviewResponse | null>(null);
  isSimulating = signal<boolean>(false);

  showResetModal = signal<boolean>(false);
  showRulesModal = signal<boolean>(false);
  showSyncModal = signal<boolean>(false);
  syncStatus = signal<EloSyncStatus | null>(null);
  syncFeedback = signal<string | null>(null);
  syncFeedbackIsError = signal<boolean>(false);
  rulesPreviewOverride = signal<EloRulesDraft | null>(null);
  simulatorLineup = signal<SimulatorLineupEntry[] | null>(null);
  leaderboardGraphKeys = signal<string[] | null>(null);

  private pendingDriverId: string | null = null;
  private lastRealRaceId = "";
  private lastDemoRaceId = "";
  private hasExplicitRaceQueryParam = false;
  private hasExplicitSeasonQueryParam = false;
  private reloadingStaleSelection = false;
  private activeLoadSub: Subscription | null = null;
  private configInitialized = false;
  private autoPullAttempted = false;
  private subs = new Subscription();

  constructor() {
    effect(() => {
      const snapshot = this.getCurrentConfigSnapshot();
      if (this.configInitialized) {
        saveEloExplorerConfig(snapshot);
      }
    });
  }

  readonly sortedRankings = computed(() =>
    sortAuditRows(
      this.data()?.rankings || [],
      this.sortColumn(),
      this.sortDirection(),
      this.searchTerm(),
    ),
  );

  readonly graphRows = computed(() =>
    this.eloExplorerService.toGraphRows(this.data()?.rankings || []),
  );

  readonly activeScopeName = computed(() => {
    const d = this.data();
    if (!d) return undefined;
    if (d.scope === "race") {
      return d.races.find((r) => r.race_id === d.race_id)?.race_name;
    }
    if (d.scope === "season") {
      return d.seasons.find((s) => s.season_id === d.season_id)?.season_name;
    }
    return undefined;
  });

  readonly selectedDriver = computed<EloAuditRow | null>(() => {
    const rows = this.data()?.rankings || [];
    if (rows.length === 0) return null;
    const key = this.selectedDriverKey();
    return rows.find((r) => `${r.kind}:${r.id}` === key) || rows[0];
  });

  readonly driverHistoryNewestFirst = computed<EloAuditPoint[]>(() => {
    const driver = this.selectedDriver();
    if (!driver) return [];
    return [...(driver.history || [])].reverse();
  });

  readonly comparisonKeys = computed<string[] | null>(() => {
    const driver = this.selectedDriver();
    if (!driver) return null;
    const keys = [`${driver.kind}:${driver.id}`];
    const cmp = this.compareDriverKey();
    if (cmp && cmp !== keys[0]) {
      keys.push(cmp);
    }
    return keys;
  });

  readonly filteredLedgers = computed<EloRaceLedger[]>(() => {
    const all = [...(this.data()?.race_ledgers || [])].reverse();
    const filter = this.ledgerFilter();
    if (filter === "counted") {
      return all.filter((l) => l.status === "COUNTED");
    }
    if (filter === "excluded") {
      return all.filter((l) => l.status !== "COUNTED");
    }
    return all;
  });

  readonly selectedLedger = computed<EloRaceLedger | null>(() => {
    const ledgers = this.filteredLedgers();
    if (ledgers.length === 0) return null;
    const id = this.selectedHistoryId();
    return ledgers.find((l) => l.history_id === id) || ledgers[0];
  });

  readonly topGainer = computed<EloAuditRow | null>(() => {
    const rows = this.data()?.rankings || [];
    let best: EloAuditRow | null = null;
    for (const r of rows) {
      if (!best || r.net_change > best.net_change) best = r;
    }
    return best;
  });

  readonly widestDriverOptionLabel = computed(() => {
    let longest = "";
    for (const r of this.data()?.rankings || []) {
      const label = `#${r.position} ${r.name} (${r.rating.toFixed(1)})`;
      if (label.length > longest.length) {
        longest = label;
      }
    }
    return longest;
  });

  readonly rankedItems = computed(() =>
    rankedDriverItems(this.data()?.rankings || []),
  );

  /** A driver picked in the left column opens on Driver Breakdown. */
  onRankedDriverPicked(key: string): void {
    const row = (this.data()?.rankings || []).find(
      (r) => `${r.kind}:${r.id}` === key,
    );
    if (row) this.inspectDriver(row);
  }

  get leaderboardSummary(): string {
    return leaderboardSummary(this.data(), this.tr);
  }

  get ratingSummary(): string {
    const total = this.data()?.rankings?.length || 0;
    return ratingSummary(this.selectedDriver(), total, this.tr);
  }

  get historySummary(): string {
    const cmp = this.compareDriverKey();
    const rival =
      (this.data()?.rankings || []).find((r) => `${r.kind}:${r.id}` === cmp) ||
      null;
    return historySummary(this.selectedDriver(), rival, this.tr);
  }

  get ledgerSummary(): string {
    return ledgerSummary(this.selectedDriver(), this.tr, (ts) =>
      this.dateFormat
        ? this.dateFormat.format(ts, { day: "numeric", month: "short" })
        : new Date(ts).toLocaleDateString(),
    );
  }

  get headToHeadSummary(): string {
    return headToHeadSummary(this.selectedDriver(), this.tr);
  }

  get simulatorSummary(): string {
    return simulatorSummary(this.simulatorLineup()?.length || 0, this.tr);
  }

  private readonly tr = (key: string, params?: Record<string, string>) =>
    this.translate(key, params);

  ngOnInit(): void {
    this.restoreSavedConfig();
    if (this.authService?.currentRole$) {
      this.subs.add(
        this.authService.currentRole$.subscribe((role) => {
          this.isDirector.set(isAtLeast(role, Role.DIRECTOR));
        }),
      );
    }
    if (this.route?.queryParamMap) {
      this.subs.add(
        this.route.queryParamMap.subscribe((params) => {
          this.applyRouteQueryParams(params);
          this.loadExplorer();
        }),
      );
    } else {
      this.loadExplorer();
    }
    this.loadSyncStatus();
    this.configInitialized = true;
  }

  ngOnDestroy(): void {
    if (this.configInitialized) {
      saveEloExplorerConfig(this.getCurrentConfigSnapshot());
    }
    this.activeLoadSub?.unsubscribe();
    this.subs.unsubscribe();
  }

  loadExplorer(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    const query = this.buildCurrentQuery();
    this.activeLoadSub?.unsubscribe();
    this.activeLoadSub = this.eloExplorerService.getExplorer(query).subscribe({
      next: (res) => {
        this.data.set(res);
        this.syncSelectionsFromResponse(res);
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.reloadingStaleSelection = false;
        this.errorMessage.set("ELO_EXPLORER_LOAD_ERROR");
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
    });
  }

  setScope(nextScope: EloExplorerScope): void {
    if (this.scope() === nextScope) return;
    this.scope.set(nextScope);
    this.selectedHistoryId.set("");
    this.expandedDriverRaceIds.set(new Set());
    this.expandedLedgerEntries.set(new Set());
    this.loadExplorer();
  }

  setDemoMode(demo: boolean): void {
    if (this.demoMode() === demo) return;
    this.demoMode.set(demo);
    this.hasExplicitRaceQueryParam = false;
    this.selectedRaceId.set(demo ? this.lastDemoRaceId : this.lastRealRaceId);
    this.loadExplorer();
  }

  onRaceChange(raceId: string): void {
    this.hasExplicitRaceQueryParam = false;
    this.selectedRaceId.set(raceId);
    this.setLastViewedRaceId(raceId, this.demoMode());
    this.selectedHistoryId.set("");
    this.loadExplorer();
  }

  onSeasonChange(seasonId: string): void {
    this.hasExplicitSeasonQueryParam = false;
    this.selectedSeasonId.set(seasonId);
    this.selectedHistoryId.set("");
    this.loadExplorer();
  }

  onEntryKindChange(kind: "all" | "driver" | "team"): void {
    this.entryKind.set(kind);
    this.loadExplorer();
  }

  onActiveMonthsChange(val: string): void {
    this.activeMonths.set(Number(val) || 0);
    this.loadExplorer();
  }

  toggleIgnoreReset(): void {
    this.ignoreReset.set(!this.ignoreReset());
    this.loadExplorer();
  }

  sortBy(col: ExplorerSortColumn): void {
    if (this.sortColumn() === col) {
      this.sortDirection.set(
        this.sortDirection() === "ascending" ? "descending" : "ascending",
      );
    } else {
      this.sortColumn.set(col);
      this.sortDirection.set(
        col === "position" || col === "name" ? "ascending" : "descending",
      );
    }
  }

  inspectDriver(row: EloAuditRow): void {
    this.selectedDriverKey.set(`${row.kind}:${row.id}`);
    this.expandedDriverRaceIds.set(new Set());
    this.activeTab.set("driver");
  }

  onGraphRaceSelected(ev: EloTimelineEvent): void {
    const match = (this.data()?.race_ledgers || []).find(
      (l) => l.history_id === ev.raceId || l.race_id === ev.raceId,
    );
    if (match) {
      this.ledgerFilter.set("all");
      this.selectedHistoryId.set(match.history_id);
      this.expandedLedgerEntries.set(new Set());
      this.activeTab.set("race");
    }
  }

  toggleDriverRaceExpand(historyId: string): void {
    const next = new Set(this.expandedDriverRaceIds());
    if (next.has(historyId)) next.delete(historyId);
    else next.add(historyId);
    this.expandedDriverRaceIds.set(next);
  }

  findDriverLedgerEntryMatchups(historyId: string) {
    const driver = this.selectedDriver();
    if (!driver) return [];
    const ledger = (this.data()?.race_ledgers || []).find(
      (l) => l.history_id === historyId,
    );
    const entry = ledger?.entries.find(
      (e) => e.kind === driver.kind && e.id === driver.id,
    );
    return entry?.matchups || [];
  }

  toggleLedgerEntryExpand(key: string): void {
    const next = new Set(this.expandedLedgerEntries());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.expandedLedgerEntries.set(next);
  }

  toggleRaceExclusion(ledger: EloRaceLedger): void {
    if (
      !this.isDirector() ||
      !ledger.can_toggle_exclusion ||
      this.isMutating()
    ) {
      return;
    }
    this.isMutating.set(true);
    this.subs.add(
      this.eloExplorerService
        .updateRaceRankingExclusion(ledger.race_id, !ledger.excluded_by_setting)
        .subscribe({
          next: () => {
            this.isMutating.set(false);
            this.loadExplorer();
          },
          error: () => {
            this.isMutating.set(false);
          },
        }),
    );
  }

  onConfirmReset(payload: EloResetPayload): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.subs.add(
      this.eloExplorerService.resetRatings(payload).subscribe({
        next: () => {
          this.isMutating.set(false);
          this.showResetModal.set(false);
          this.ignoreReset.set(false);
          this.loadExplorer();
        },
        error: () => {
          this.isMutating.set(false);
        },
      }),
    );
  }

  onApplyRulesPreview(draft: EloRulesDraft): void {
    this.rulesPreviewOverride.set(draft);
    this.showRulesModal.set(false);
    this.loadExplorer();
  }

  onSaveRulesDefaults(draft: EloRulesDraft): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.subs.add(
      this.eloExplorerService.updateSettings(draft).subscribe({
        next: () => {
          this.isMutating.set(false);
          this.rulesPreviewOverride.set(null);
          this.showRulesModal.set(false);
          this.loadExplorer();
        },
        error: () => {
          this.isMutating.set(false);
        },
      }),
    );
  }

  clearRulesPreview(): void {
    this.rulesPreviewOverride.set(null);
    this.loadExplorer();
  }

  openSyncModal(): void {
    this.syncFeedback.set(null);
    this.syncFeedbackIsError.set(false);
    this.showSyncModal.set(true);
    this.loadSyncStatus();
  }

  loadSyncStatus(): void {
    if (typeof this.eloExplorerService.getSyncStatus !== "function") {
      return;
    }
    this.subs.add(
      this.eloExplorerService.getSyncStatus().subscribe({
        next: (st) => {
          this.syncStatus.set(st);
          if (
            !this.autoPullAttempted &&
            st?.enabled &&
            st?.cloud_enabled &&
            st?.auto_sync &&
            Boolean(
              st?.hub_url ||
              st?.using_default_hub ||
              st?.default_hub_available !== false,
            )
          ) {
            this.autoPullAttempted = true;
            this.onSyncNow(false, true);
          }
          this.cdr.markForCheck();
        },
        error: () => {
          // Ignore sync status errors on unconfigured instances.
        },
      }),
    );
  }

  onSaveSyncConfig(payload: EloSyncConfigUpdate): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.syncFeedback.set(null);
    this.subs.add(
      this.eloExplorerService.updateSyncConfig(payload).subscribe({
        next: (st) => {
          this.isMutating.set(false);
          this.syncStatus.set(st);
          this.syncFeedbackIsError.set(false);
          this.syncFeedback.set(this.translate("ELO_SYNC_SAVED_OK"));
          this.loadExplorer();
        },
        error: (err) => {
          this.isMutating.set(false);
          this.syncFeedbackIsError.set(true);
          this.syncFeedback.set(
            err?.error || this.translate("ELO_SYNC_FAILED"),
          );
        },
      }),
    );
  }

  onSyncNow(pushAll: boolean, silent = false): void {
    if (typeof this.eloExplorerService.syncNow !== "function") return;
    if (!silent) {
      if (!this.isDirector() || this.isMutating()) return;
      this.isMutating.set(true);
      this.syncFeedback.set(null);
    }
    this.subs.add(
      this.eloExplorerService.syncNow(pushAll).subscribe({
        next: (res) => {
          if (!silent) {
            this.isMutating.set(false);
            this.syncFeedbackIsError.set(false);
            this.syncFeedback.set(this.formatSyncSummaryMessage(res));
          }
          this.refreshAfterSync(res.added_races > 0);
        },
        error: (err) => {
          if (!silent) {
            this.isMutating.set(false);
            this.syncFeedbackIsError.set(true);
            this.syncFeedback.set(
              err?.error || this.translate("ELO_SYNC_OFFLINE_MSG"),
            );
          }
          this.loadSyncStatus();
        },
      }),
    );
  }

  /** A "Same person?" answer or an Unlink (#1328); the ratings change, so they're reloaded. */
  onAnswerSyncPerson(answer: {
    uidA: string;
    uidB: string;
    same: boolean;
  }): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.syncFeedback.set(null);
    this.subs.add(
      this.eloExplorerService
        .answerSyncPerson(answer.uidA, answer.uidB, answer.same)
        .subscribe({
          next: (st) => {
            this.isMutating.set(false);
            this.syncStatus.set(st);
            this.syncFeedbackIsError.set(false);
            this.syncFeedback.set(this.translate("ELO_SYNC_ANSWER_SAVED"));
            this.loadExplorer();
          },
          error: (err) => {
            this.isMutating.set(false);
            this.syncFeedbackIsError.set(true);
            this.syncFeedback.set(
              err?.error || this.translate("ELO_SYNC_FAILED"),
            );
          },
        }),
    );
  }

  onExportSyncBundle(exportAll: boolean): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.syncFeedback.set(null);
    this.subs.add(
      this.eloExplorerService.exportSyncBundle(exportAll, true).subscribe({
        next: (bundle) => {
          this.isMutating.set(false);
          const club = bundle.club_id || "club";
          downloadJsonBundle(
            `${club}-elo-sync-${Date.now()}.rcelo.json`,
            bundle,
          );
          this.syncFeedbackIsError.set(false);
          this.syncFeedback.set(
            this.translate("ELO_SYNC_EXPORTED_OK", {
              count: String(bundle.races?.length || 0),
            }),
          );
          this.loadSyncStatus();
        },
        error: (err) => {
          this.isMutating.set(false);
          this.syncFeedbackIsError.set(true);
          this.syncFeedback.set(
            err?.error || this.translate("ELO_SYNC_FAILED"),
          );
        },
      }),
    );
  }

  onImportSyncBundle(bundle: EloSyncBundlePayload): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.syncFeedback.set(null);
    this.subs.add(
      this.eloExplorerService.importSyncBundle(bundle).subscribe({
        next: (res) => {
          this.isMutating.set(false);
          this.syncFeedbackIsError.set(false);
          this.syncFeedback.set(this.formatSyncSummaryMessage(res));
          this.refreshAfterSync(true);
        },
        error: (err) => {
          this.isMutating.set(false);
          this.syncFeedbackIsError.set(true);
          this.syncFeedback.set(
            err?.error || this.translate("ELO_SYNC_FAILED"),
          );
        },
      }),
    );
  }

  onRelaySyncBundle(bundle: EloSyncBundlePayload): void {
    if (!this.isDirector() || this.isMutating()) return;
    this.isMutating.set(true);
    this.syncFeedback.set(null);
    this.subs.add(
      this.eloExplorerService.relaySyncBundle(bundle).subscribe({
        next: (res) => {
          this.isMutating.set(false);
          if (res.bundle) {
            const club = res.bundle.club_id || "club";
            downloadJsonBundle(
              `${club}-elo-snapshot-${Date.now()}.rcelo.json`,
              res.bundle,
            );
          }
          this.syncFeedbackIsError.set(false);
          this.syncFeedback.set(this.formatSyncSummaryMessage(res));
          this.refreshAfterSync(true);
        },
        error: (err) => {
          this.isMutating.set(false);
          this.syncFeedbackIsError.set(true);
          this.syncFeedback.set(
            err?.error || this.translate("ELO_SYNC_FAILED"),
          );
        },
      }),
    );
  }

  private refreshAfterSync(reloadLeaderboard: boolean): void {
    this.eloExplorerService.getSyncStatus?.().subscribe({
      next: (st) => {
        this.syncStatus.set(st);
        this.cdr.markForCheck();
      },
    });
    if (reloadLeaderboard) {
      this.loadExplorer();
    }
  }

  private formatSyncSummaryMessage(res: EloSyncSummary): string {
    return this.translate("ELO_SYNC_RESULT_SUMMARY", {
      added: String(res.added_races || 0),
      pushed: String(res.pushed_races || 0),
      skipped: String(res.skipped_duplicates || 0),
    });
  }

  private translate(key: string, params?: Record<string, string>): string {
    return this.translationService?.translate(key, params) || key;
  }

  onRunSimulatorPreview(entrants: EloPreviewEntrantRequest[]): void {
    if (!entrants || entrants.length < 2) {
      this.previewResult.set(null);
      return;
    }
    this.isSimulating.set(true);
    const rules = this.rulesPreviewOverride();
    const d = this.data();
    this.subs.add(
      this.eloExplorerService
        .previewMatchups({
          scope: this.scope(),
          demo: this.demoMode(),
          race_id: d?.race_id,
          season_id: d?.season_id,
          k_factor: rules?.k_factor ?? d?.settings?.k_factor,
          start_rating: rules?.start_rating ?? d?.settings?.start_rating,
          provisional_races:
            rules?.provisional_races ?? d?.settings?.provisional_races,
          provisional_multiplier:
            rules?.provisional_multiplier ??
            d?.settings?.provisional_multiplier,
          entrants,
        })
        .subscribe({
          next: (res) => {
            this.previewResult.set(res);
            this.isSimulating.set(false);
            this.cdr.markForCheck();
          },
          error: () => {
            this.isSimulating.set(false);
          },
        }),
    );
  }

  exportCsv(): void {
    const d = this.data();
    if (!d) return;
    const csv = buildExplorerCsv(d);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `elo-${d.scope}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  getHelpSteps() {
    return getEloExplorerHelpSteps((tab) => this.activeTab.set(tab));
  }

  startGuidedHelp(): void {
    this.helpService?.startGuide(this.getHelpSteps());
  }

  openHelpCenter(): void {
    this.helpLinkService?.openHelp("elo-explorer");
  }

  getStatusKey(status: EloRaceLedger["status"]): string {
    return getLedgerStatusKey(status);
  }

  formatSigned(val: number): string {
    const rounded = Math.round(val * 10) / 10;
    return `${rounded > 0 ? "+" : ""}${rounded.toFixed(1)}`;
  }

  getTeamsLabelKey(mode?: string): string {
    if (mode === "share") return "ELO_RULES_OPT_TEAMS_SHARE";
    if (mode === "skip") return "ELO_RULES_OPT_TEAMS_SKIP";
    return "ELO_RULES_OPT_TEAMS_TEAM";
  }

  getGroupsLabelKey(mode?: string): string {
    return mode === "overall"
      ? "ELO_RULES_OPT_GROUPS_OVERALL"
      : "ELO_RULES_OPT_GROUPS_SEPARATE";
  }

  private buildCurrentQuery(): EloExplorerQuery {
    const rules = this.rulesPreviewOverride();
    return {
      scope: this.scope(),
      demo: this.demoMode(),
      raceId: this.scope() === "race" ? this.selectedRaceId() : undefined,
      seasonId: this.scope() === "season" ? this.selectedSeasonId() : undefined,
      kind: this.entryKind(),
      activeMonths: this.activeMonths(),
      ignoreReset: this.ignoreReset() ? true : undefined,
      kFactor: rules?.k_factor,
      startRating: rules?.start_rating,
      provisionalRaces: rules?.provisional_races,
      provisionalMultiplier: rules?.provisional_multiplier,
      teams: rules?.teams_mode,
      groups: rules?.groups_mode,
    };
  }

  private syncSelectionsFromResponse(res: EloExplorerResponse): void {
    if (res.scope === "race") {
      if (
        !this.hasExplicitRaceQueryParam &&
        this.selectedRaceId() &&
        res.races.length > 0 &&
        !res.races.some((r) => r.race_id === res.race_id) &&
        !this.reloadingStaleSelection
      ) {
        this.reloadingStaleSelection = true;
        this.selectedRaceId.set("");
        this.setLastViewedRaceId("", res.demo);
        this.loadExplorer();
        return;
      }
      this.reloadingStaleSelection = false;
      if (res.race_id) {
        this.setLastViewedRaceId(res.race_id, res.demo);
        if (res.demo === this.demoMode()) {
          this.selectedRaceId.set(res.race_id);
        }
      }
    } else if (
      !this.hasExplicitRaceQueryParam &&
      this.selectedRaceId() &&
      res.races.length > 0 &&
      !res.races.some((r) => r.race_id === this.selectedRaceId())
    ) {
      this.selectedRaceId.set("");
      this.setLastViewedRaceId("", this.demoMode());
    }

    if (res.scope === "season") {
      if (res.season_id) {
        this.selectedSeasonId.set(res.season_id);
      } else {
        this.selectedSeasonId.set("");
      }
    } else if (
      !this.hasExplicitSeasonQueryParam &&
      this.selectedSeasonId() &&
      res.seasons.length > 0 &&
      !res.seasons.some((s) => s.season_id === this.selectedSeasonId())
    ) {
      this.selectedSeasonId.set("");
    }
    const rows = res.rankings || [];
    if (this.pendingDriverId) {
      const target = rows.find((r) => r.id === this.pendingDriverId);
      this.pendingDriverId = null;
      if (target) {
        this.selectedDriverKey.set(`${target.kind}:${target.id}`);
      }
    }
    const curKey = this.selectedDriverKey();
    if (rows.length > 0 && !rows.some((r) => `${r.kind}:${r.id}` === curKey)) {
      this.selectedDriverKey.set(`${rows[0].kind}:${rows[0].id}`);
    }
    const curCmp = this.compareDriverKey();
    if (
      curCmp &&
      (curCmp === this.selectedDriverKey() ||
        !rows.some((r) => `${r.kind}:${r.id}` === curCmp))
    ) {
      this.compareDriverKey.set("");
    }
    const ledgers = res.race_ledgers || [];
    const curHist = this.selectedHistoryId();
    if (ledgers.length > 0 && !ledgers.some((l) => l.history_id === curHist)) {
      this.selectedHistoryId.set(ledgers[ledgers.length - 1].history_id);
    }
  }

  private applyRouteQueryParams(params: ParamMap): void {
    const scopeParam = params.get("scope");
    if (
      scopeParam === "overall" ||
      scopeParam === "race" ||
      scopeParam === "season"
    ) {
      this.scope.set(scopeParam);
    }
    const demoParam = params.get("demo");
    if (demoParam === "true" || demoParam === "false") {
      this.demoMode.set(demoParam === "true");
    }
    const raceParam = params.get("raceId");
    if (raceParam) {
      this.hasExplicitRaceQueryParam = true;
      this.selectedRaceId.set(raceParam);
      this.setLastViewedRaceId(raceParam, this.demoMode());
    }
    const seasonParam = params.get("seasonId");
    if (seasonParam) {
      this.hasExplicitSeasonQueryParam = true;
      this.selectedSeasonId.set(seasonParam);
    }
    const driverParam = params.get("driverId");
    if (driverParam) {
      this.pendingDriverId = driverParam;
    }
    const tabParam = params.get("tab") as ExplorerTab | null;
    if (
      tabParam === "leaderboard" ||
      tabParam === "driver" ||
      tabParam === "race" ||
      tabParam === "simulator"
    ) {
      this.activeTab.set(tabParam);
    } else if (driverParam) {
      this.activeTab.set("driver");
    }
  }

  private restoreSavedConfig(): void {
    const cfg = normalizeSavedConfig(loadEloExplorerConfig());
    if (cfg.scope) this.scope.set(cfg.scope);
    if (cfg.demoMode !== undefined) this.demoMode.set(cfg.demoMode);
    this.lastRealRaceId = cfg.lastRealRaceId;
    this.lastDemoRaceId = cfg.lastDemoRaceId;
    this.selectedRaceId.set(cfg.selectedRaceId);
    if (cfg.selectedSeasonId !== undefined)
      this.selectedSeasonId.set(cfg.selectedSeasonId);
    if (cfg.entryKind) this.entryKind.set(cfg.entryKind);
    if (cfg.activeMonths !== undefined) this.activeMonths.set(cfg.activeMonths);
    if (cfg.ignoreReset !== undefined) this.ignoreReset.set(cfg.ignoreReset);
    if (cfg.searchTerm !== undefined) this.searchTerm.set(cfg.searchTerm);
    if (cfg.rulesPreviewOverride !== undefined)
      this.rulesPreviewOverride.set(cfg.rulesPreviewOverride);
    if (cfg.activeTab) this.activeTab.set(cfg.activeTab);
    if (cfg.sortColumn) this.sortColumn.set(cfg.sortColumn);
    if (cfg.sortDirection) this.sortDirection.set(cfg.sortDirection);
    if (cfg.selectedDriverKey !== undefined)
      this.selectedDriverKey.set(cfg.selectedDriverKey);
    if (cfg.compareDriverKey !== undefined)
      this.compareDriverKey.set(cfg.compareDriverKey);
    if (cfg.expandedDriverRaceIds)
      this.expandedDriverRaceIds.set(new Set(cfg.expandedDriverRaceIds));
    if (cfg.ledgerFilter) this.ledgerFilter.set(cfg.ledgerFilter);
    if (cfg.selectedHistoryId !== undefined)
      this.selectedHistoryId.set(cfg.selectedHistoryId);
    if (cfg.expandedLedgerEntries)
      this.expandedLedgerEntries.set(new Set(cfg.expandedLedgerEntries));
    if (cfg.simulatorLineup !== undefined)
      this.simulatorLineup.set(cfg.simulatorLineup);
    if (cfg.leaderboardGraphKeys)
      this.leaderboardGraphKeys.set(cfg.leaderboardGraphKeys);
  }

  private setLastViewedRaceId(raceId: string, demo: boolean): void {
    if (demo) {
      this.lastDemoRaceId = raceId;
    } else {
      this.lastRealRaceId = raceId;
    }
  }

  private getCurrentConfigSnapshot(): EloExplorerSavedConfig {
    return {
      scope: this.scope(),
      demoMode: this.demoMode(),
      selectedRaceId: this.selectedRaceId(),
      lastRealRaceId: this.lastRealRaceId,
      lastDemoRaceId: this.lastDemoRaceId,
      selectedSeasonId: this.selectedSeasonId(),
      entryKind: this.entryKind(),
      activeMonths: this.activeMonths(),
      ignoreReset: this.ignoreReset(),
      searchTerm: this.searchTerm(),
      activeTab: this.activeTab(),
      sortColumn: this.sortColumn(),
      sortDirection: this.sortDirection(),
      selectedDriverKey: this.selectedDriverKey(),
      compareDriverKey: this.compareDriverKey(),
      expandedDriverRaceIds: Array.from(this.expandedDriverRaceIds()),
      ledgerFilter: this.ledgerFilter(),
      selectedHistoryId: this.selectedHistoryId(),
      expandedLedgerEntries: Array.from(this.expandedLedgerEntries()),
      rulesPreviewOverride: this.rulesPreviewOverride(),
      simulatorLineup: this.simulatorLineup(),
      leaderboardGraphKeys: this.leaderboardGraphKeys(),
    };
  }
}
