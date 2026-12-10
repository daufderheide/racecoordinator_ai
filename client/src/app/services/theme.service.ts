import { Injectable } from "@angular/core";
import { BehaviorSubject, firstValueFrom } from "rxjs";
import { DataService } from "@app/data.service";
import { AudioConfig } from "@app/models/driver";
import {} from "@app/models/settings";
import { Theme } from "@app/models/theme";
import { LoggerService } from "@app/services/logger.service";
import { SettingsService } from "@app/services/settings.service";

/**
 * ThemeService manages the active theme and resolves asset IDs for theme slots.
 *
 * Resolution priority:
 *   1. Race-specific theme override (Settings.raceThemeOverrides[raceId])
 *   2. Global active theme (Settings.activeThemeId)
 *   3. Individual Settings override (e.g., Settings.flagRacing)
 *   4. Built-in default asset (name-based lookup)
 *   5. Hardcoded fallback
 *
 * Steps 3–5 are handled by the consuming component, not this service.
 */
@Injectable({
  providedIn: "root",
})
export class ThemeService {
  private activeTheme: Theme | null = null;
  private transientThemeId: string | null = null;
  private themes: Theme[] = [];
  private initialized = false;
  private initSeq = 0;
  private inFlightInitPromise: Promise<void> | null = null;
  private activeRaceContext: { raceId: string; knownThemeId?: string } | null =
    null;
  private activationSeq = 0;
  private activeThemeSubject = new BehaviorSubject<Theme | null>(null);
  readonly activeTheme$ = this.activeThemeSubject.asObservable();

  constructor(
    private dataService: DataService,
    private settingsService: SettingsService,
    private logger: LoggerService,
  ) {
    if (this.dataService?.socketConnected$) {
      this.dataService.socketConnected$.subscribe((connected) => {
        if (connected) {
          this.logger.info(
            "ThemeService: Socket connected, initializing themes...",
          );
          this.initialize().catch((err) => {
            this.logger.error(
              "ThemeService: Error in auto-initialization",
              err,
            );
          });
        }
      });
    }
  }

  private setActiveThemeInternal(theme: Theme | null, force = false): void {
    // Re-activating the exact same theme object is a no-op. Raceday calls
    // activateForRace() on every heat/race update (several times per second
    // while racing); re-emitting the same theme made subscribers clear QR code
    // caches, rebuild layouts and re-preload audio each time.
    if (!force && this.initialized && theme === this.activeTheme) {
      return;
    }
    this.activeTheme = theme;
    this.activeThemeSubject.next(this.activeTheme);
  }

  /**
   * Fetch all themes from the server and set the active theme.
   * Should be called once during app initialization or when the database changes.
   */
  async initialize(): Promise<void> {
    const seq = ++this.initSeq;
    const promise = (async () => {
      let loadedThemes: Theme[] = [];
      try {
        loadedThemes = await firstValueFrom(this.dataService.getThemes());
      } catch (e: any) {
        if (e.status !== 0) {
          this.logger.error("ThemeService: Failed to fetch themes", e);
        } else {
          this.logger.debug(
            "ThemeService: Server offline, unable to fetch themes.",
          );
        }
        loadedThemes = [];
      }

      if (seq !== this.initSeq) {
        return;
      }

      this.themes = loadedThemes;
      this.initialized = true;

      if (!this.transientThemeId && this.activeRaceContext) {
        const { raceId, knownThemeId } = this.activeRaceContext;
        await this.activateForRace(raceId, knownThemeId);
        return;
      }

      const settings = this.settingsService.getSettings();

      // Try to activate the configured theme, prioritizing transient override
      const themeIdToActivate = this.transientThemeId || settings.activeThemeId;
      let selectedTheme: Theme | null = null;
      if (themeIdToActivate) {
        selectedTheme =
          this.themes.find((t) => t.entity_id === themeIdToActivate) || null;
      }

      // Deleted theme or first-time user → fall back to default
      if (!selectedTheme) {
        selectedTheme = this.themes.find((t) => t.is_default) || null;
        if (selectedTheme && !this.transientThemeId) {
          settings.activeThemeId = selectedTheme.entity_id;
          this.settingsService.saveSettings(settings);
        }
      }

      // initialize() (re)loads themes from the server; always notify subscribers.
      this.setActiveThemeInternal(selectedTheme, true);
    })();

    this.inFlightInitPromise = promise;
    try {
      await promise;
    } finally {
      if (this.inFlightInitPromise === promise) {
        this.inFlightInitPromise = null;
      }
    }
  }

  /** Returns whether the service has been initialized. */
  isInitialized(): boolean {
    return this.initialized;
  }

  /** Clears cached themes and re-initializes from the active database. */
  async resetForDatabaseChange(): Promise<void> {
    this.initSeq++;
    this.activationSeq++;
    this.inFlightInitPromise = null;
    this.initialized = false;
    this.transientThemeId = null;
    this.activeRaceContext = null;
    this.themes = [];
    this.activeTheme = null;
    await this.initialize();
  }

  /** Returns all available themes. */
  getThemes(): Theme[] {
    return this.themes;
  }

  /** Returns the currently active theme, or null if none. */
  getActiveTheme(): Theme | null {
    return this.activeTheme;
  }

  /** Returns whether a theme is currently active. */
  isThemeActive(): boolean {
    return this.activeTheme !== null;
  }

  /**
   * Set the global active theme. Pass null to clear (no theme).
   * This is persisted to local storage.
   */
  setActiveTheme(themeId: string | null): void {
    this.activationSeq++;
    this.activeRaceContext = null;
    const settings = this.settingsService.getSettings();

    if (themeId) {
      this.setActiveThemeInternal(
        this.themes.find((t) => t.entity_id === themeId) || null,
      );
    } else {
      this.setActiveThemeInternal(null);
    }

    settings.activeThemeId = this.activeTheme?.entity_id;
    this.settingsService.saveSettings(settings);
  }

  /**
   * Sets the active theme for this specific browser session tab only.
   * Does NOT persist to local storage.
   */
  async setTransientActiveTheme(themeId: string): Promise<void> {
    this.activationSeq++;
    this.transientThemeId = themeId;
    let theme = this.themes.find((t) => t.entity_id === themeId);
    if (!theme) {
      this.inFlightInitPromise = null;
      await this.initialize();
      theme = this.themes.find((t) => t.entity_id === themeId);
    }
    if (theme) {
      this.setActiveThemeInternal(theme);
    }
  }

  getTransientThemeId(): string | null {
    return this.transientThemeId;
  }

  clearTransientActiveTheme(): void {
    if (!this.transientThemeId) {
      return;
    }
    const hadTransient = this.transientThemeId;
    this.transientThemeId = null;
    const settings = this.settingsService.getSettings();
    let themeToRestore: Theme | null = null;
    if (settings.activeThemeId) {
      themeToRestore =
        this.themes.find((t) => t.entity_id === settings.activeThemeId) || null;
    }
    if (!themeToRestore) {
      themeToRestore = this.themes.find((t) => t.is_default) || null;
    }
    if (themeToRestore && this.activeTheme?.entity_id === hadTransient) {
      this.setActiveThemeInternal(themeToRestore);
    }
  }

  /**
   * Resolve an asset entity ID for a given theme slot key.
   * Returns null if no theme is active or the slot is empty.
   */
  resolveAssetId(slotKey: string): string | null {
    if (!this.activeTheme) return null;
    return this.activeTheme.slots[slotKey] || null;
  }

  /**
   * Resolve an AudioConfig for a given theme audio slot key.
   * Returns null if no theme is active or the slot is empty.
   */
  resolveAudioConfig(slotKey: string): AudioConfig | null {
    if (!this.activeTheme) return null;
    let config = this.activeTheme.audio_slots?.[slotKey] || null;
    if (!config && this.activeTheme.slots?.[slotKey]) {
      const assetId = this.activeTheme.slots[slotKey];
      const isSet =
        slotKey === "audio.countdown" ||
        slotKey === "audio.seconds_left" ||
        slotKey === "audio.laps_left" ||
        slotKey === "audio.auto_start" ||
        slotKey === "audio.auto_advance";
      config = { type: isSet ? "audio_set" : "preset", url: assetId };
    }
    if (!config) {
      if (slotKey === "audio.countdown") {
        config = { type: "audio_set", url: "default_countdown" };
      } else if (slotKey === "audio.seconds_left") {
        config = { type: "audio_set", url: "default_seconds_left" };
      } else if (slotKey === "audio.laps_left") {
        config = { type: "audio_set", url: "default_laps_left" };
      } else if (slotKey === "audio.auto_start") {
        config = { type: "audio_set", url: "default_auto_start" };
      } else if (slotKey === "audio.auto_advance") {
        config = { type: "audio_set", url: "default_auto_advance" };
      }
    }
    return config;
  }

  /**
   * Resolves the effective audio configuration for a driver slot,
   * checking the active theme's driver audio overrides first.
   */
  resolveDriverAudio(driver: any, slotKey: string): AudioConfig | undefined {
    if (this.activeTheme?.driver_audio_overrides?.[slotKey] !== undefined) {
      return this.activeTheme.driver_audio_overrides[slotKey];
    }
    return driver?.[slotKey];
  }

  // --- Per-Race Theme Support ---

  /**
   * Called when a race is selected (e.g., on Raceday Setup).
   * Checks for a race-specific theme override and activates it.
   */
  async activateForRace(raceId: string, knownThemeId?: string): Promise<void> {
    const seq = ++this.activationSeq;
    this.activeRaceContext = { raceId, knownThemeId };
    if (this.transientThemeId) {
      if (!this.initialized) {
        await (this.inFlightInitPromise || this.initialize());
      }
      if (seq !== this.activationSeq) {
        return;
      }
      const transientTheme = this.themes.find(
        (t) => t.entity_id === this.transientThemeId,
      );
      if (transientTheme) {
        this.setActiveThemeInternal(transientTheme);
        return;
      }
    }
    if (!this.initialized) {
      await (this.inFlightInitPromise || this.initialize());
      if (seq !== this.activationSeq) {
        return;
      }
      if (this.transientThemeId && this.activeTheme) {
        return;
      }
    }
    const settings = this.settingsService.getSettings();
    const overrideThemeId = settings.raceThemeOverrides?.[raceId];

    if (overrideThemeId) {
      const overrideTheme = this.themes.find(
        (t) => t.entity_id === overrideThemeId,
      );
      if (overrideTheme) {
        this.setActiveThemeInternal(overrideTheme);
        return;
      }
      // Override points to a deleted theme — clean up
      delete settings.raceThemeOverrides[raceId];
      this.settingsService.saveSettings(settings);
    }

    // Fast path: if knownThemeId is provided, check if it matches in loaded themes
    if (knownThemeId) {
      const t = this.themes.find((t) => t.entity_id === knownThemeId) || null;
      if (t) {
        this.setActiveThemeInternal(t);
        return;
      }
    }

    // Fallback to the Race's defined themeId
    try {
      const races = await firstValueFrom(this.dataService.getRaces());
      if (seq !== this.activationSeq) {
        return;
      }
      const race = races.find((r) => r.entity_id === raceId);

      let themeId = race?.theme_id;
      if (themeId) {
        const t = this.themes.find((t) => t.entity_id === themeId) || null;
        if (t) {
          this.setActiveThemeInternal(t);
          return;
        }
      }
    } catch (e) {
      // ignore data fetch errors
    }

    if (seq !== this.activationSeq) {
      return;
    }

    // Fallback to default
    this.setActiveThemeInternal(this.themes.find((t) => t.is_default) || null);
  }

  /**
   * Set a per-race theme override. Pass null to clear.
   */
  setRaceThemeOverride(raceId: string, themeId: string | null): void {
    const settings = this.settingsService.getSettings();

    if (!settings.raceThemeOverrides) {
      settings.raceThemeOverrides = {};
    }

    if (themeId) {
      settings.raceThemeOverrides[raceId] = themeId;
    } else {
      delete settings.raceThemeOverrides[raceId];
    }

    this.settingsService.saveSettings(settings);
    this.activateForRace(raceId);
  }

  /**
   * Get the per-race theme override for a given race, if any.
   */
  getRaceThemeOverride(raceId: string): string | null {
    const settings = this.settingsService.getSettings();
    return settings.raceThemeOverrides?.[raceId] || null;
  }

  /**
   * Populate individual Settings overrides from the active theme's slots,
   * then clear the active theme. Used when user clicks "Detach Theme."
   */
  detachToSettings(assets: any[]): void {
    if (!this.activeTheme) return;

    this.activationSeq++;
    this.activeRaceContext = null;
    const settings = this.settingsService.getSettings();

    const resolveUrl = (slotKey: string): string | undefined => {
      const assetId = this.activeTheme!.slots[slotKey];
      if (!assetId) return undefined;
      const asset = assets.find(
        (a: any) => a.model?.entityId === assetId || a.entity_id === assetId,
      );
      return asset?.url || undefined;
    };

    settings.flagRacing = resolveUrl("flag.racing");
    settings.flagHeatPaused = resolveUrl("flag.heat_paused");
    settings.flagHeatOver = resolveUrl("flag.heat_over");
    settings.flagRaceOver = resolveUrl("flag.race_over");
    settings.flagNotStarted = resolveUrl("flag.not_started");
    settings.flagStarting = resolveUrl("flag.starting");
    settings.flagRestarting = resolveUrl("flag.restarting");
    settings.flagOneLapToGo = resolveUrl("flag.one_lap_to_go");
    settings.flagHeatFinishing = resolveUrl("flag.heat_finishing");
    settings.flagWarmup = resolveUrl("flag.warmup");
    settings.flagDriverFinished = resolveUrl("flag.driver_finished");
    settings.flagPenalty = resolveUrl("flag.penalty");
    settings.flagDisqualified = resolveUrl("flag.disqualified");
    settings.lampRedOn = resolveUrl("lamp.red.on");
    settings.lampRedDim = resolveUrl("lamp.red.dim");
    settings.lampGreen = resolveUrl("lamp.green");
    settings.fuelGaugeImageSet =
      this.activeTheme.slots["gauge.fuel"] ||
      this.activeTheme.slots["fuel_gauge"];
    settings.activeThemeId = undefined;

    this.setActiveThemeInternal(null);
    this.settingsService.saveSettings(settings);
  }

  /**
   * Refresh the theme list from the server. Call after creating/updating/deleting themes.
   */
  async refresh(): Promise<void> {
    try {
      this.themes = await firstValueFrom(this.dataService.getThemes());
    } catch (e: any) {
      if (e.status !== 0) {
        this.logger.error("ThemeService: Failed to refresh themes", e);
      } else {
        this.logger.debug(
          "ThemeService: Server offline, unable to refresh themes.",
        );
      }
    }

    if (this.transientThemeId) {
      const t =
        this.themes.find((t) => t.entity_id === this.transientThemeId) || null;
      if (t) {
        this.setActiveThemeInternal(t);
        return;
      }
    }

    // Re-validate active theme
    let newActiveTheme = this.activeTheme;
    if (newActiveTheme) {
      newActiveTheme =
        this.themes.find((t) => t.entity_id === newActiveTheme!.entity_id) ||
        null;
    }

    // If active theme was deleted, fall back to default
    if (!newActiveTheme) {
      const settings = this.settingsService.getSettings();
      newActiveTheme = this.themes.find((t) => t.is_default) || null;
      if (newActiveTheme) {
        settings.activeThemeId = newActiveTheme.entity_id;
        this.settingsService.saveSettings(settings);
      }
    }

    this.setActiveThemeInternal(newActiveTheme);
  }

  /**
   * Duplicate an existing theme.
   */
  async duplicateTheme(themeId: string, name?: string): Promise<Theme> {
    const result = await firstValueFrom(
      this.dataService.duplicateTheme(themeId, name),
    );
    await this.refresh();
    return result;
  }

  /**
   * Create a new theme.
   */
  async createTheme(theme: Partial<Theme>): Promise<Theme> {
    const result = await firstValueFrom(this.dataService.createTheme(theme));
    await this.refresh();
    return result;
  }

  /**
   * Delete a theme.
   */
  async deleteTheme(themeId: string): Promise<void> {
    await firstValueFrom(this.dataService.deleteTheme(themeId));
    await this.refresh();
  }
}
