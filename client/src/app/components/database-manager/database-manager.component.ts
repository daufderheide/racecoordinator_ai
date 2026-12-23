import { DecimalPipe } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { firstValueFrom, forkJoin, Subscription } from "rxjs";
import { AcknowledgementModalComponent } from "@app/components/shared/acknowledgement-modal/acknowledgement-modal.component";
import { ConfirmationModalComponent } from "@app/components/shared/confirmation-modal/confirmation-modal.component";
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
import { ManagerHeaderComponent } from "@app/components/shared/manager-header/manager-header.component";
import { ConverterCache } from "@app/converters/converter_cache";
import { HeatConverter } from "@app/converters/heat.converter";
import { DataService } from "@app/data.service";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AudioService } from "@app/services/audio.service";
import {
  ConnectionMonitorService,
  ConnectionState,
} from "@app/services/connection-monitor.service";
import { CustomUiService } from "@app/services/custom-ui.service";
import { GuideStep, HelpService } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { NavigationService } from "@app/services/navigation.service";
import { PrintService } from "@app/services/print.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { saveFileAs } from "@app/utils/file-download.utils";

import { getDatabaseManagerHelpSteps } from "./database-manager-help";

const DATABASE_OPTION_DEFS: EditorOptionDef[] = [
  {
    id: "database-active-status",
    sectionId: "database-status-section",
    labelKey: "DBM_CARD_STATUS",
    hintKey: "DBM_CARD_STATUS",
    keywordKeys: ["DBM_BTN_USE", "DBM_BADGE_ACTIVE"],
  },
  {
    id: "db-stat-drivers",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_DRIVERS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-teams",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_TEAMS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-cars",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_CARS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-tracks",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_TRACKS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-races",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_RACES",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-events",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_EVENTS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-seasons",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_SEASONS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-assets",
    sectionId: "database-contents-section",
    labelKey: "DBM_STAT_ASSETS",
    hintKey: "DBM_CARD_CONTENTS",
  },
  {
    id: "db-stat-race-records",
    sectionId: "database-storage-section",
    labelKey: "DBM_STAT_RACE_RECORDS",
    hintKey: "DBM_CARD_STORAGE",
  },
  {
    id: "db-stat-saved-races",
    sectionId: "database-storage-section",
    labelKey: "DBM_STAT_SAVED_RACES",
    hintKey: "DBM_CARD_STORAGE",
  },
  {
    id: "db-stat-size",
    sectionId: "database-storage-section",
    labelKey: "DBM_STAT_SIZE",
    hintKey: "DBM_CARD_STORAGE",
  },
];

@Component({
  standalone: true,
  selector: "app-database-manager",
  templateUrl: "./database-manager.component.html",
  styleUrls: ["./database-manager.component.css"],
  imports: [
    ConfirmationModalComponent,
    AcknowledgementModalComponent,
    ManagerHeaderComponent,
    EditorPanelToggleComponent,
    EditorSavedListComponent,
    EditorSectionComponent,
    EditorSectionNavComponent,
    EditorSectionClickDirective,
    FormsModule,
    DecimalPipe,
    TranslatePipe,
  ],
})
export class DatabaseManagerComponent implements OnInit, OnDestroy {
  databases: any[] = [];
  selectedDatabase: any = null;
  currentDatabaseName: string = "";
  loading = false;
  scale: number = 1;
  private route = inject(ActivatedRoute);
  private params = toSignal(this.route.queryParams);
  private customUiService = inject(CustomUiService, { optional: true });
  private audioService = inject(AudioService, { optional: true });
  private navigationService = inject(NavigationService, { optional: true });
  private translation = inject(TranslationService);

  /** The left column folded into a rail. */
  sidePanelCollapsed = false;
  /** The Saved Databases list folded to its header bar. */
  savedListCollapsed = false;
  /** The section menu and which cards are open. */
  readonly nav = new EditorCardNav({
    groups: [
      {
        id: "database",
        labelKey: "DBM_GROUP_DATABASE",
        sections: [
          { id: "database-status-section", titleKey: "DBM_CARD_STATUS" },
          { id: "database-contents-section", titleKey: "DBM_CARD_CONTENTS" },
          { id: "database-storage-section", titleKey: "DBM_CARD_STORAGE" },
        ],
      },
    ],
    container: ".database-sections-wrapper",
    storageKey: "database_manager_cards",
    translation: this.translation,
    options: () =>
      buildEditorNavOptions(DATABASE_OPTION_DEFS, this.translation),
  });
  private savedItemsCache?: {
    dbs: any[];
    current: string;
    items: EditorSavedItem[];
  };

  /** Every database for the Saved Databases list; the one in use is tagged "Active". */
  get savedItems(): EditorSavedItem[] {
    const c = this.savedItemsCache;
    if (c?.dbs !== this.databases || c.current !== this.currentDatabaseName) {
      this.savedItemsCache = {
        dbs: this.databases,
        current: this.currentDatabaseName,
        items: this.databases.map((d) => ({
          id: d.name,
          name: d.name,
          tagKey:
            d.name === this.currentDatabaseName
              ? "DBM_BADGE_ACTIVE"
              : undefined,
        })),
      };
    }
    return this.savedItemsCache!.items;
  }

  /** One line for the Status card: in use or not. */
  get statusSummary(): string {
    return this.translation.translate(
      this.selectedDatabase?.name === this.currentDatabaseName
        ? "DBM_SUMMARY_ACTIVE"
        : "DBM_SUMMARY_NOT_ACTIVE",
    );
  }

  /** One line for the Contents card: drivers, cars, tracks and race formats. */
  get contentsSummary(): string {
    const db = this.selectedDatabase ?? {};
    return this.translation.translate("DBM_SUMMARY_CONTENTS", {
      drivers: db.driverCount ?? 0,
      cars: db.carCount ?? 0,
      tracks: db.trackCount ?? 0,
      races: db.raceCount ?? 0,
    });
  }

  /** One line for the Storage card: size, race records and saved races. */
  get storageSummary(): string {
    const db = this.selectedDatabase ?? {};
    const mb = (Number(db.sizeBytes) || 0) / 1024 / 1024;
    return this.translation.translate("DBM_SUMMARY_STORAGE", {
      size: mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10,
      records: db.raceRecordCount ?? 0,
      saved: db.savedRaceCount ?? 0,
    });
  }

  backTargetUrl = computed(() => {
    const p = this.params();
    const from = p?.["from"] || this.route.snapshot.queryParamMap.get("from");
    const returnUrl =
      p?.["returnUrl"] || this.route.snapshot.queryParamMap.get("returnUrl");
    if (from === "modify-heats") {
      return returnUrl || "/default-raceday";
    }
    return "/raceday-setup";
  });

  backQueryParams = computed(() => {
    const p = this.params();
    const from = p?.["from"] || this.route.snapshot.queryParamMap.get("from");
    return from === "modify-heats" ? { modifyHeats: "true" } : {};
  });

  // Connection Monitoring
  isConnectionLost = false;
  private connectionSubscription: Subscription | null = null;

  // Modal State
  showConfirmModal = false;
  confirmModalTitle = "";
  confirmModalMessage = "";
  confirmModalParams: any = {};
  private onConfirmAction: () => void = () => {};

  showAckModal = false;
  ackModalTitle = "";
  ackModalMessage = "";
  ackModalParams: any = {};

  showInputModal = false;
  inputModalTitle = "";
  inputModalMessage = "";
  inputModalParams: any = {};
  inputValue = "";
  private onInputConfirmAction: (value: string) => void = () => {};
  private focusTimer: ReturnType<typeof setTimeout> | null = null;
  @ViewChild("modalInput") modalInput?: ElementRef<HTMLInputElement>;

  constructor(
    private dataService: DataService,
    private settingsService: SettingsService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private connectionMonitor: ConnectionMonitorService,
    private raceConnectionService: RaceConnectionService,
    private logger: LoggerService,
    private printService: PrintService,
    private translationService: TranslationService,
    private helpService: HelpService,
  ) {}

  ngOnInit(): void {
    this.updateScale();
    this.connectionMonitor.startMonitoring();
    this.monitorConnection();
    this.initialLoad();
    this.raceConnectionService.connect();
  }

  ngOnDestroy(): void {
    if (this.focusTimer !== null) {
      clearTimeout(this.focusTimer);
      this.focusTimer = null;
    }
    this.raceConnectionService.disconnect();
    this.connectionMonitor.stopMonitoring();
    if (this.connectionSubscription) {
      this.connectionSubscription.unsubscribe();
    }
  }

  @HostListener("window:resize")
  onResize() {
    this.updateScale();
  }

  private updateScale() {
    const targetWidth = 1600;
    const targetHeight = 900;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    const scaleX = windowWidth / targetWidth;
    const scaleY = windowHeight / targetHeight;
    this.scale = Math.min(scaleX, scaleY);
  }

  initialLoad() {
    this.loading = true;
    this.cdr.detectChanges();

    forkJoin({
      dbs: this.dataService.getDatabases(),
      current: this.dataService.getCurrentDatabase(),
    }).subscribe({
      next: ({ dbs, current }) => {
        this.databases = dbs;
        this.currentDatabaseName = current.name;

        // Auto-select current database if no selection or if strictly loading fresh
        if (!this.selectedDatabase) {
          const found = this.databases.find(
            (d) => d.name === this.currentDatabaseName,
          );
          if (found) {
            this.selectedDatabase = found;
          }
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.logger.error("Error loading initial data", err);
        this.openAck("DBM_TITLE", "DBM_ERR_LOAD_INFO");
        this.loading = false;
      },
    });
  }

  loadDatabases() {
    this.loading = true;
    this.cdr.detectChanges(); // Ensure loading state renders immediately
    this.dataService.getDatabases().subscribe({
      next: (dbs) => {
        this.databases = dbs;

        // Re-establish selection object reference from new list
        if (this.selectedDatabase) {
          const found = this.databases.find(
            (d) => d.name === this.selectedDatabase.name,
          );
          if (found) {
            this.selectedDatabase = found;
          }
        } else if (this.currentDatabaseName) {
          // Fallback to current if nothing selected
          const found = this.databases.find(
            (d) => d.name === this.currentDatabaseName,
          );
          if (found) this.selectedDatabase = found;
        }

        this.loading = false;
        this.cdr.detectChanges(); // Ensure data updates render immediately
      },
      error: (err) => {
        this.logger.error("Error loading databases", err);
        this.openAck("DBM_TITLE", "DBM_ERR_LOAD_LIST");
        this.loading = false;
      },
    });
  }

  selectDatabase(db: any) {
    this.selectedDatabase = db;
  }

  /** A database picked in the Saved Databases list, by name. */
  onPickDatabase(name: string) {
    const db = this.databases.find((d) => d.name === name);
    if (db) this.selectDatabase(db);
  }

  monitorConnection() {
    this.connectionSubscription =
      this.connectionMonitor.connectionState$.subscribe((state) => {
        this.isConnectionLost = state === ConnectionState.DISCONNECTED;
        if (this.isConnectionLost) {
          this.handleConnectionLoss();
        }
      });
  }

  handleConnectionLoss() {
    let startTime = Date.now();
    const intervalId = setInterval(() => {
      if (!this.isConnectionLost) {
        clearInterval(intervalId);
        return;
      }
      if (Date.now() - startTime > 5000) {
        clearInterval(intervalId);
        this.router.navigate(["/raceday-setup"]);
      }
    }, 1000);
  }

  useDatabase() {
    if (!this.selectedDatabase) return;
    if (this.selectedDatabase.name === this.currentDatabaseName) {
      return;
    }

    this.openConfirm(
      "DBM_CONFIRM_SWITCH_TITLE",
      "DBM_CONFIRM_SWITCH_MSG",
      { name: this.selectedDatabase.name },
      () => {
        this.loading = true;
        this.cdr.detectChanges();

        const previousDbName = this.currentDatabaseName;
        this.dataService.switchDatabase(this.selectedDatabase.name).subscribe({
          next: (stats) => {
            this.currentDatabaseName = stats.name;
            this.handleActiveDatabaseChanged(stats.name, { previousDbName });
            this.loadDatabases(); // toggle loading off in here
          },
          error: (err) => {
            this.logger.error("Error switching database", err);
            this.openAck("DBM_TITLE", "DBM_ERR_SWITCH");
            this.loading = false;
          },
        });
      },
    );
  }

  createDatabase() {
    this.openInput(
      "DBM_PROMPT_CREATE_TITLE",
      "DBM_PROMPT_CREATE_MSG",
      {},
      (name) => {
        this.loading = true;
        this.cdr.detectChanges();

        const previousDbName = this.currentDatabaseName;
        this.dataService.createDatabase(name).subscribe({
          next: (stats) => {
            this.currentDatabaseName = stats.name;
            this.selectedDatabase = stats;
            this.handleActiveDatabaseChanged(stats.name, { previousDbName });
            this.loadDatabases(); // toggle loading off in here
          },
          error: (err) => {
            this.logger.error("Error creating database", err);
            this.loading = false;
            if (err.status === 409) {
              this.openAck("DBM_TITLE", "DBM_ERR_EXISTS");
            } else {
              this.openAck("DBM_TITLE", "DBM_ERR_CREATE");
            }
            this.cdr.detectChanges();
          },
        });
      },
    );
  }

  copyDatabase() {
    if (!this.selectedDatabase) return;
    const sourceName = this.selectedDatabase.name;

    this.openInput(
      "DBM_PROMPT_COPY_TITLE",
      "DBM_PROMPT_COPY_MSG",
      { name: sourceName },
      (newName) => {
        this.loading = true;
        this.cdr.detectChanges();

        this.dataService.copyDatabase(newName, sourceName).subscribe({
          next: (stats) => {
            this.openAck("DBM_TITLE", "DBM_SUCCESS_COPY", {
              name: stats.name,
            });
            this.selectedDatabase = stats; // Select the new copy
            this.loadDatabases(); // toggle loading off in here
          },
          error: (err) => {
            this.logger.error("Error copying database", err);
            this.loading = false;
            if (err.status === 409) {
              this.openAck("DBM_TITLE", "DBM_ERR_EXISTS");
            } else {
              this.openAck("DBM_TITLE", "DBM_ERR_COPY");
            }
            this.cdr.detectChanges();
          },
        });
      },
      this.generateUniqueName(`${sourceName}_copy`),
    );
  }

  resetDatabase() {
    if (!this.selectedDatabase) return;
    const dbName = this.selectedDatabase.name;

    this.openConfirm(
      "DBM_CONFIRM_RESET_TITLE",
      "DBM_CONFIRM_RESET_MSG_1",
      { name: dbName },
      () => {
        this.openConfirm(
          "DBM_CONFIRM_RESET_TITLE",
          "DBM_CONFIRM_RESET_MSG_2",
          {},
          () => {
            this.loading = true;
            this.cdr.detectChanges();

            this.dataService.resetDatabase(dbName).subscribe({
              next: (stats) => {
                // If we reset the ACTIVE database, reset DB-scoped settings and client caches
                if (dbName === this.currentDatabaseName) {
                  this.handleActiveDatabaseChanged(dbName, { isReset: true });
                } else {
                  this.settingsService.onDatabaseChanged?.(dbName, {
                    isReset: true,
                  });
                }
                this.openAck("DBM_TITLE", "DBM_SUCCESS_RESET", {
                  name: stats.name,
                });
                this.loadDatabases(); // toggle loading off in here
              },
              error: (err) => {
                this.logger.error("Error resetting database", err);
                this.openAck("DBM_TITLE", "DBM_ERR_RESET");
                this.loading = false;
              },
            });
          },
        );
      },
    );
  }

  deleteDatabase() {
    if (!this.selectedDatabase) return;
    const dbName = this.selectedDatabase.name;

    if (dbName === this.currentDatabaseName) {
      this.openAck("DBM_TITLE", "DBM_ERR_DELETE_ACTIVE");
      return;
    }

    this.openConfirm(
      "DBM_CONFIRM_DELETE_TITLE",
      "DBM_CONFIRM_DELETE_MSG",
      { name: dbName },
      () => {
        this.loading = true;
        this.cdr.detectChanges();

        this.dataService.deleteDatabase(dbName).subscribe({
          next: () => {
            this.openAck("DBM_TITLE", "DBM_SUCCESS_DELETE", {
              name: dbName,
            });
            this.selectedDatabase = null; // Clear selection
            this.loadDatabases();
          },
          error: (err) => {
            this.logger.error("Error deleting database", err);
            this.loading = false;
            this.openAck("DBM_TITLE", "DBM_ERR_DELETE");
            this.cdr.detectChanges();
          },
        });
      },
    );
  }

  async exportDatabase() {
    if (!this.selectedDatabase) return;
    const dbName = this.selectedDatabase.name;
    const timeStr = this.printService.formatExportTimestamp();
    const suggestedName = `${dbName}${timeStr}.zip`;
    this.loading = true;
    this.cdr.detectChanges();
    try {
      const blob = await firstValueFrom(
        this.dataService.exportDatabaseBlob(dbName),
      );
      await saveFileAs({
        suggestedName,
        data: blob,
        mimeType: "application/zip",
        description: "ZIP Files",
        extension: ".zip",
      });
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        this.logger.error("Error exporting database", err);
        this.openAck("DBM_TITLE", "DBM_ERR_EXPORT");
      }
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  importDatabase() {
    const fileInput = document.getElementById(
      "databaseImportInput",
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const baseName = file.name.replace(/\.[^/.]+$/, "");
    const uniqueName = this.generateUniqueName(baseName);

    this.openInput(
      "DBM_PROMPT_IMPORT_TITLE",
      "DBM_PROMPT_IMPORT_MSG",
      { filename: file.name },
      (name) => {
        this.loading = true;
        this.cdr.detectChanges();

        const previousDbName = this.currentDatabaseName;
        this.dataService.importDatabase(name, file).subscribe({
          next: (stats) => {
            this.currentDatabaseName = stats.name;
            this.handleActiveDatabaseChanged(stats.name, { previousDbName });
            this.openAck("DBM_TITLE", "DBM_SUCCESS_IMPORT", {
              name: stats.name,
            });
            this.selectedDatabase = stats; // Select the newly imported DB
            this.loadDatabases();
          },
          error: (err) => {
            this.logger.error("Error importing database", err);
            this.loading = false;
            this.openAck("DBM_TITLE", "DBM_ERR_IMPORT");
            this.cdr.detectChanges();
          },
        });
      },
      uniqueName,
    );
    // Reset input so the same file can be selected again
    event.target.value = "";
  }

  private handleActiveDatabaseChanged(
    newDbName: string,
    options?: { isReset?: boolean; previousDbName?: string },
  ): void {
    ConverterCache.clearAll();
    HeatConverter.clearCache();
    this.audioService?.clearCache?.();
    this.dataService.clearRaceData?.();
    this.dataService.setLoadedAssets?.([]);
    this.dataService.listAssets?.()?.subscribe?.({ error: () => {} });
    this.navigationService?.clearAllLastEditedIds?.();

    if (typeof this.settingsService.onDatabaseChanged === "function") {
      this.settingsService.onDatabaseChanged(newDbName, {
        isReset: options?.isReset,
        previousDatabaseName: options?.previousDbName,
      });
    } else if (options?.isReset) {
      this.settingsService.resetToDefaults();
    }

    this.customUiService?.resetForDatabaseChange?.().catch?.((err) => {
      this.logger.warn("Error resetting custom UIs after database change", err);
    });
    this.connectionMonitor?.notifyLocalDatabaseChanged?.(newDbName);
  }

  generateUniqueName(base: string): string {
    let name = base;
    let counter = 1;
    while (!this.isNameUnique(name)) {
      name = `${base}_${counter}`;
      counter++;
    }
    return name;
  }

  isNameUnique(name: string): boolean {
    return !this.databases.find(
      (db) => db.name.toLowerCase() === name.toLowerCase(),
    );
  }

  // Modal Helpers
  openConfirm(
    titleKey: string,
    messageKey: string,
    msgParams: any,
    onConfirm: () => void,
  ) {
    this.confirmModalTitle = titleKey;
    this.confirmModalMessage = messageKey;
    this.confirmModalParams = msgParams || {};
    this.onConfirmAction = onConfirm;
    this.showConfirmModal = true;
    this.cdr.detectChanges();
  }

  onConfirm() {
    this.showConfirmModal = false;
    this.onConfirmAction();
    this.cdr.detectChanges();
  }

  onCancelConfirm() {
    this.showConfirmModal = false;
    this.cdr.detectChanges();
  }

  openAck(titleKey: string, messageKey: string, msgParams: any = {}) {
    this.ackModalTitle = titleKey;
    this.ackModalMessage = messageKey;
    this.ackModalParams = msgParams;
    this.showAckModal = true;
    this.cdr.detectChanges();
  }

  onAck() {
    this.showAckModal = false;
    this.cdr.detectChanges();
  }

  openInput(
    titleKey: string,
    messageKey: string,
    msgParams: any,
    onConfirm: (val: string) => void,
    initialValue: string = "",
  ) {
    this.inputModalTitle = titleKey;
    this.inputModalMessage = messageKey;
    this.inputModalParams = msgParams || {};
    this.inputValue = initialValue;
    this.onInputConfirmAction = onConfirm;
    this.showInputModal = true;
    this.cdr.detectChanges();
    this.focusModalInput();
  }

  private focusModalInput(): void {
    this.modalInput?.nativeElement.focus();
    if (this.focusTimer !== null) {
      clearTimeout(this.focusTimer);
    }
    this.focusTimer = setTimeout(() => {
      this.focusTimer = null;
      if (this.showInputModal) {
        this.modalInput?.nativeElement.focus();
      }
    }, 0);
  }

  onInputConfirm() {
    if (this.inputValue && this.isNameUnique(this.inputValue)) {
      this.showInputModal = false;
      this.onInputConfirmAction(this.inputValue);
    }
    this.cdr.detectChanges();
  }

  onCancelInput() {
    this.showInputModal = false;
    this.cdr.detectChanges();
  }

  ensureSelectedDatabase(): void {
    if (!this.selectedDatabase && this.databases.length > 0) {
      this.selectedDatabase = this.databases[0];
      this.cdr.detectChanges();
    }
  }

  getHelpSteps(): GuideStep[] {
    return getDatabaseManagerHelpSteps(this.translationService, () =>
      this.ensureSelectedDatabase(),
    );
  }

  startHelp(): void {
    this.helpService.startGuide(this.getHelpSteps());
  }
}
