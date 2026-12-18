import { HttpClient } from "@angular/common/http";
import { Injectable, OnDestroy } from "@angular/core";
import { BehaviorSubject, Observable, Subscription } from "rxjs";
import { CLIENT_VERSION_BUILD } from "@app/version";

import { LoggerService } from "./logger.service";
import { SettingsService } from "./settings.service";

interface TranslationSnapshot {
  version: string;
  language: string;
  translations: { [key: string]: any };
}

const TRANSLATION_WINDOW_KEY = "__rcTranslations";
const TRANSLATION_SESSION_KEY = "rc_translations_snapshot";

@Injectable({
  providedIn: "root",
})
export class TranslationService implements OnDestroy {
  private currentLanguage = new BehaviorSubject<string>("en");
  private translationsLoaded = new BehaviorSubject<boolean>(false);
  private translations: { [key: string]: any } = {};
  private supportedLanguages = ["en", "es", "fr", "de", "nl", "pt", "it"];
  private activeLoadSub?: Subscription;
  private isDestroyed = false;

  constructor(
    private http: HttpClient,
    private settingsService: SettingsService,
    private logger: LoggerService,
  ) {
    // Load from settings if available, otherwise detect browser language
    const settings = this.settingsService.getSettings();
    const language = settings.language || this.getBrowserLanguage();
    const seeded = this.seedInitialSnapshot(language);
    this.loadTranslations(language, { preserveLoadedState: seeded });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.activeLoadSub?.unsubscribe();
    this.activeLoadSub = undefined;
  }

  /** Clears any in-memory/session translation snapshot used for fast startup. */
  static clearSnapshot(): void {
    if (typeof window === "undefined") {
      return;
    }
    try {
      delete (window as any)[TRANSLATION_WINDOW_KEY];
    } catch {
      (window as any)[TRANSLATION_WINDOW_KEY] = undefined;
    }
    try {
      window.sessionStorage?.removeItem(TRANSLATION_SESSION_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  private static parseSnapshot(
    raw: unknown,
    expectedLanguage: string,
  ): { [key: string]: any } | null {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    const candidate = raw as Partial<TranslationSnapshot>;
    if (
      candidate.version !== CLIENT_VERSION_BUILD ||
      candidate.language !== expectedLanguage ||
      !candidate.translations ||
      typeof candidate.translations !== "object" ||
      Object.keys(candidate.translations).length === 0
    ) {
      return null;
    }
    return candidate.translations;
  }

  private seedInitialSnapshot(language: string): boolean {
    if (typeof window === "undefined") {
      return false;
    }
    let seeded: { [key: string]: any } | null = null;
    try {
      if (window.opener && window.opener !== window) {
        seeded = TranslationService.parseSnapshot(
          (window.opener as Record<string, unknown>)[TRANSLATION_WINDOW_KEY],
          language,
        );
      }
    } catch {
      // Ignore cross-origin opener errors
    }

    if (!seeded) {
      try {
        const stored = window.sessionStorage?.getItem(TRANSLATION_SESSION_KEY);
        if (stored) {
          seeded = TranslationService.parseSnapshot(
            JSON.parse(stored),
            language,
          );
        }
      } catch {
        // Ignore storage or JSON errors
      }
    }

    if (!seeded) {
      return false;
    }

    this.translations = { ...seeded };
    this.currentLanguage.next(language);
    this.translationsLoaded.next(true);
    this.publishSnapshot(language, this.translations);
    return true;
  }

  private publishSnapshot(
    language: string,
    translations: { [key: string]: any },
  ): void {
    if (typeof window === "undefined") {
      return;
    }
    if (!translations || Object.keys(translations).length === 0) {
      return;
    }
    const snapshot: TranslationSnapshot = {
      version: CLIENT_VERSION_BUILD,
      language,
      translations,
    };
    try {
      (window as any)[TRANSLATION_WINDOW_KEY] = snapshot;
    } catch {
      // Ignore window write errors
    }
    try {
      window.sessionStorage?.setItem(
        TRANSLATION_SESSION_KEY,
        JSON.stringify(snapshot),
      );
    } catch {
      // Ignore storage quota or private mode errors
    }
  }

  /**
   * Get the browser's language preference
   */
  public getBrowserLanguage(): string {
    // Get browser language (e.g., 'en-US', 'es-ES', 'fr-FR')
    const browserLang = navigator.language || (navigator as any).userLanguage;

    // Extract language code (e.g., 'en' from 'en-US')
    const langCode = browserLang.split("-")[0].toLowerCase();

    // Return the language if supported, otherwise default to English
    return this.supportedLanguages.includes(langCode) ? langCode : "en";
  }

  /**
   * Load translations for a specific language
   */
  loadTranslations(
    language: string,
    options?: { preserveLoadedState?: boolean },
  ): void {
    this.logger.info(
      `TranslationService: Loading translations for ${language}...`,
    );
    if (!options?.preserveLoadedState) {
      this.translationsLoaded.next(false);
    }
    this.activeLoadSub?.unsubscribe();
    this.activeLoadSub = this.http
      .get(`assets/i18n/${language}.json?t=${Date.now()}`)
      .subscribe({
        next: (data: any) => {
          if (this.isDestroyed) {
            return;
          }
          this.logger.info(
            `TranslationService: Loaded translations for ${language}:`,
            data,
          );
          this.translations = data as { [key: string]: any };
          this.publishSnapshot(language, this.translations);
          this.currentLanguage.next(language);
          this.translationsLoaded.next(true);
          // Ensure Angular has finished change detection and the DOM has settled
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              (window as any).isTranslationsLoaded = true;
            });
          });
        },
        error: (error: any) => {
          if (this.isDestroyed) {
            return;
          }
          this.logger.error(
            `Failed to load translations for language: ${language}`,
            error,
          );
          // Fallback to English if loading fails
          if (language !== "en") {
            this.loadTranslations("en");
          }
        },
      });
  }

  /**
   * Look up optional text without reporting a missing translation.
   */
  findTranslation(key: string): string | undefined {
    if (!Object.prototype.hasOwnProperty.call(this.translations, key)) {
      return undefined;
    }
    const value = this.translations[key];
    return typeof value === "string" ? value : undefined;
  }

  /**
   * Get translated text by key
   */
  translate(key: string, params?: { [key: string]: any }): string {
    // TODO(aufderheide): Preload the en translation and use it
    // as a fallback if the selected translation does have
    // the requested key.  If even that doesn't have the key,
    // return the key itself.
    const val = this.translations[key];
    if (val === undefined) {
      this.logger.debug(
        `Translation missing for key: ${key}. keys loaded: ${
          Object.keys(this.translations).length
        }`,
      );
    }
    let translation = val || key;

    if (params) {
      Object.keys(params).forEach((paramKey) => {
        translation = translation.replace(
          new RegExp(`\\{{1,2}\\s*${paramKey}\\s*\\}{1,2}`, "g"),
          params[paramKey],
        );
      });
    }

    return translation;
  }

  /**
   * Set the current language
   */
  setLanguage(language: string): void {
    const langToLoad = language || this.getBrowserLanguage();
    this.loadTranslations(langToLoad);
  }

  /**
   * Select a language code, load it, and save to settings
   */
  selectLanguage(code: string): void {
    this.setLanguage(code);
    const settings = this.settingsService.getSettings();
    settings.language = code;
    this.settingsService.saveSettings(settings);
  }

  /**
   * Get the display name of a language code
   */
  getLanguageDisplayName(code: string): string {
    if (code === "") {
      const browserCode = this.getBrowserLanguage();
      const langNameKey = `RDS_LANG_${browserCode.toUpperCase()}`;
      const browserLangName = this.translate(langNameKey);
      return `${this.translate("RDS_LANG_DEFAULT")} (${browserLangName})`;
    }
    const lang = this.getSupportedLanguages().find((l) => l.code === code);
    return lang ? this.translate(lang.nameKey) : code;
  }

  /**
   * Get the current language as an observable
   */
  getCurrentLanguage(): Observable<string> {
    return this.currentLanguage.asObservable();
  }

  /**
   * Get the translations loaded state as an observable
   */
  getTranslationsLoaded(): Observable<boolean> {
    return this.translationsLoaded.asObservable();
  }

  /**
   * Get the current language value
   */
  getCurrentLanguageValue(): string {
    return this.currentLanguage.value;
  }

  /**
   * Get list of supported languages for UI
   */
  getSupportedLanguages(): { code: string; nameKey: string }[] {
    return this.supportedLanguages.map((code) => ({
      code,
      nameKey: `RDS_LANG_${code.toUpperCase()}`,
    }));
  }
}
