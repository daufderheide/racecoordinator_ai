import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable } from "rxjs";
import { AnchorPoint } from "@app/components/raceday/column_definition";
import { Settings } from "@app/models/settings";
import { LoggerService } from "@app/services/logger.service";

@Injectable({
  providedIn: "root",
})
export class SettingsService {
  private readonly STORAGE_KEY = "racecoordinator_settings";
  private readonly DB_SETTINGS_KEY = "racecoordinator_db_settings";
  private readonly LAYOUT_EDITOR_KEYS = [
    "rc.last_edited_layout_id",
    "rc.last_edited_layout_widgets",
    "rcai.eloExplorer.config",
  ];
  private settingsSubject = new BehaviorSubject<Settings>(this.getSettings());
  public settings$: Observable<Settings> = this.settingsSubject.asObservable();

  private cachedRawString: string | null = null;
  private cachedSnapshot: Settings | null = null;

  constructor(private logger: LoggerService) {}

  /**
   * Returns a cached, read-only snapshot of Settings.
   * Only re-parsed from localStorage when the underlying stored string changes.
   */
  getSettingsSnapshot(): Settings {
    const storedSettings = localStorage.getItem(this.STORAGE_KEY);
    if (
      storedSettings === this.cachedRawString &&
      this.cachedSnapshot !== null
    ) {
      return this.cachedSnapshot;
    }
    this.cachedRawString = storedSettings;
    this.cachedSnapshot = this.getSettings();
    return this.cachedSnapshot;
  }

  getSettings(): Settings {
    const storedSettings = localStorage.getItem(this.STORAGE_KEY);
    if (storedSettings) {
      try {
        const parsed = JSON.parse(storedSettings);
        // Ensure we return a proper Settings instance or object matching the interface
        const settings = Object.assign(new Settings(), parsed);

        // Backfill: Add driver state (flag) to lapCount column if not already set
        if (
          !settings.driverStateBackfilled &&
          settings.columnLayouts &&
          settings.columnLayouts["lapCount"]
        ) {
          const lapLayout = settings.columnLayouts["lapCount"];
          // Only add if bottom-left is empty (missing or null/undefined)
          if (!lapLayout[AnchorPoint.BottomLeft]) {
            lapLayout[AnchorPoint.BottomLeft] = "flag";
          }
          settings.driverStateBackfilled = true;
        }

        // Backfill: Add default custom template filename if base64 exists without a filename
        if (
          settings.customExportTemplateBase64 &&
          !settings.customExportTemplateName
        ) {
          settings.customExportTemplateName = "custom_export_template.xlsx";
          settings.customExportTemplatePath =
            settings.customExportTemplatePath || "custom_export_template.xlsx";
        }

        // Backfill: Migrate highlightLapStyle if not already set in stored settings
        if (parsed.highlightLapStyle === undefined) {
          settings.highlightLapStyle =
            parsed.highlightRowOnLap === false ? "none" : "classic";
        }
        if (parsed.highlightPracticeLapStyle === undefined) {
          settings.highlightPracticeLapStyle =
            parsed.highlightPracticeRowOnLap === false ? "none" : "classic";
        }

        return settings;
      } catch (e) {
        this.logger.error("Error parsing settings from localStorage", e);
        return new Settings();
      }
    }
    return new Settings();
  }

  saveSettings(settings: Settings): void {
    try {
      const raw = JSON.stringify(settings);
      localStorage.setItem(this.STORAGE_KEY, raw);
      this.cachedRawString = raw;
      this.cachedSnapshot = settings;
      this.settingsSubject.next(settings);
    } catch (e) {
      this.logger.error("Error saving settings to localStorage", e);
    }
  }

  resetToDefaults(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.cachedRawString = null;
    this.cachedSnapshot = new Settings();
    this.settingsSubject.next(this.cachedSnapshot);
  }

  /**
   * Switches or resets database-scoped settings (race, driver, car, theme, and
   * results-layout IDs) while keeping browser-level preferences (language, audio,
   * server address, layout templates) intact.
   */
  onDatabaseChanged(
    newDatabaseName: string,
    options?: { isReset?: boolean; previousDatabaseName?: string },
  ): void {
    const isReset = Boolean(options?.isReset);
    const previousDb = options?.previousDatabaseName;
    const dbMap = this.readDbSettingsMap();
    const current = this.getSettings();

    if (!isReset && previousDb && previousDb !== newDatabaseName) {
      dbMap[previousDb] = this.extractDbScopedFields(current);
    }
    if (isReset && newDatabaseName) {
      delete dbMap[newDatabaseName];
    }

    const defaults = new Settings();
    this.applyDbScopedFields(current, defaults);
    if (!isReset && newDatabaseName && dbMap[newDatabaseName]) {
      this.applyDbScopedFields(current, dbMap[newDatabaseName]);
    }

    this.writeDbSettingsMap(dbMap);
    this.clearEditorLocalStorageKeys();
    this.saveSettings(current);
  }

  private extractDbScopedFields(settings: Settings): Partial<Settings> {
    return {
      recentRaceIds: [...(settings.recentRaceIds || [])],
      selectedRaceId: settings.selectedRaceId || "",
      isEventMode: Boolean(settings.isEventMode),
      selectedSeasonId: settings.selectedSeasonId || "",
      selectedDriverIds: [...(settings.selectedDriverIds || [])],
      selectedCarChoices: { ...(settings.selectedCarChoices || {}) },
      selectedLaneCars: { ...(settings.selectedLaneCars || {}) },
      lastStartIsDemo: Boolean(settings.lastStartIsDemo),
      activeThemeId: settings.activeThemeId,
      raceThemeOverrides: { ...(settings.raceThemeOverrides || {}) },
      heatResultsLayoutId: settings.heatResultsLayoutId,
      raceResultsLayoutId: settings.raceResultsLayoutId,
      driverResultsLayoutId: settings.driverResultsLayoutId,
      layoutEditorCountdownPreview: {
        ...(settings.layoutEditorCountdownPreview || {}),
      },
    };
  }

  private applyDbScopedFields(
    target: Settings,
    source: Partial<Settings>,
  ): void {
    target.recentRaceIds = [...(source.recentRaceIds || [])];
    target.selectedRaceId = source.selectedRaceId || "";
    target.isEventMode = Boolean(source.isEventMode);
    target.selectedSeasonId = source.selectedSeasonId || "";
    target.selectedDriverIds = [...(source.selectedDriverIds || [])];
    target.selectedCarChoices = { ...(source.selectedCarChoices || {}) };
    target.selectedLaneCars = { ...(source.selectedLaneCars || {}) };
    target.lastStartIsDemo = Boolean(source.lastStartIsDemo);
    target.activeThemeId = source.activeThemeId;
    target.raceThemeOverrides = { ...(source.raceThemeOverrides || {}) };
    target.heatResultsLayoutId = source.heatResultsLayoutId;
    target.raceResultsLayoutId = source.raceResultsLayoutId;
    target.driverResultsLayoutId = source.driverResultsLayoutId;
    target.layoutEditorCountdownPreview = {
      ...(source.layoutEditorCountdownPreview || {}),
    };
  }

  private readDbSettingsMap(): Record<string, Partial<Settings>> {
    try {
      const raw = localStorage.getItem(this.DB_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return parsed;
        }
      }
    } catch (e) {
      this.logger.warn("Error reading per-database settings", e);
    }
    return {};
  }

  private writeDbSettingsMap(map: Record<string, Partial<Settings>>): void {
    try {
      localStorage.setItem(this.DB_SETTINGS_KEY, JSON.stringify(map));
    } catch (e) {
      this.logger.warn("Error writing per-database settings", e);
    }
  }

  private clearEditorLocalStorageKeys(): void {
    for (const key of this.LAYOUT_EDITOR_KEYS) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
    }
  }
}
