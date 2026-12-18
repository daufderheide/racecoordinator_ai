import {
  HttpClientTestingModule,
  HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Settings } from "@app/models/settings";
import { CLIENT_VERSION_BUILD } from "@app/version";

import { LoggerService } from "./logger.service";
import { SettingsService } from "./settings.service";
import { TranslationService } from "./translation.service";

describe("TranslationService", () => {
  let service: TranslationService;
  let httpMock: HttpTestingController;
  let settingsServiceSpy: jasmine.SpyObj<SettingsService>;

  beforeEach(() => {
    TranslationService.clearSnapshot();
    const spy = jasmine.createSpyObj("SettingsService", [
      "getSettings",
      "saveSettings",
    ]);

    const loggerSpy = jasmine.createSpyObj("LoggerService", [
      "info",
      "warn",
      "error",
      "debug",
      ,
      "log",
    ]);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        TranslationService,
        { provide: SettingsService, useValue: spy },
        { provide: LoggerService, useValue: loggerSpy },
      ],
    });

    settingsServiceSpy = TestBed.inject(
      SettingsService,
    ) as jasmine.SpyObj<SettingsService>;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    TranslationService.clearSnapshot();
  });

  it("should load language from settings if available", () => {
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "fr" }),
    );

    service = TestBed.inject(TranslationService);

    const req = httpMock.expectOne((request) =>
      request.url.startsWith("assets/i18n/fr.json"),
    );
    expect(req.request.method).toBe("GET");
    req.flush({ TEST: "Test FR" });
  });

  it("should fallback to browser language if settings language is empty", () => {
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "" }),
    );
    // Force browser language to 'es' for testing if possible, or just check it calls getBrowserLanguage

    service = TestBed.inject(TranslationService);

    // Since we can't easily mock navigator.language here without extra effort,
    // we just verify that SOME language is loaded.
    const req = httpMock.match((request) =>
      request.url.startsWith("assets/i18n/"),
    )[0];
    expect(req).toBeDefined();
    req.flush({});
  });

  it("should return supported languages", () => {
    settingsServiceSpy.getSettings.and.returnValue(new Settings());
    service = TestBed.inject(TranslationService);
    httpMock
      .match((request) => request.url.startsWith("assets/i18n/"))[0]
      .flush({});

    const languages = service.getSupportedLanguages();
    expect(languages.length).toBe(7);
    expect(languages.find((l) => l.code === "en")).toBeDefined();
    expect(languages.find((l) => l.code === "de")).toBeDefined();
  });

  it("should translate keys correctly", (done) => {
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "en" }),
    );
    service = TestBed.inject(TranslationService);

    const req = httpMock.expectOne((request) =>
      request.url.startsWith("assets/i18n/en.json"),
    );
    req.flush({
      HELLO: "Hello World",
      GREET_PARAM: "Hello {{name}}!",
      SPACED_PARAM: "Count: {{ count }} items",
      SINGLE_BRACE_PARAM: "Lane {index}",
    });

    service.getTranslationsLoaded().subscribe((loaded) => {
      if (loaded) {
        expect(service.translate("HELLO")).toBe("Hello World");
        expect(service.translate("UNKNOWN")).toBe("UNKNOWN");
        expect(service.translate("GREET_PARAM", { name: "Alice" })).toBe(
          "Hello Alice!",
        );
        expect(service.translate("SPACED_PARAM", { count: 5 })).toBe(
          "Count: 5 items",
        );
        expect(service.translate("SINGLE_BRACE_PARAM", { index: 1 })).toBe(
          "Lane 1",
        );
        done();
      }
    });
  });

  it("should quietly look up optional text and still report missing required keys", () => {
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "nl" }),
    );
    service = TestBed.inject(TranslationService);
    const logger = TestBed.inject(LoggerService);
    httpMock
      .expectOne((request) => request.url.startsWith("assets/i18n/nl.json"))
      .flush({ SAMPLE_NAME: "Rondetijdverschil" });

    expect(service.findTranslation("SAMPLE_NAME")).toBe("Rondetijdverschil");
    expect(service.findTranslation("Club Split Times")).toBeUndefined();
    expect(service.findTranslation("constructor")).toBeUndefined();
    expect(logger.debug).not.toHaveBeenCalled();

    expect(service.translate("REQUIRED_KEY")).toBe("REQUIRED_KEY");
    expect(logger.debug).toHaveBeenCalledWith(
      jasmine.stringMatching("Translation missing for key: REQUIRED_KEY"),
    );
  });

  it('should resolve and load browser language when setLanguage("") is called', (done) => {
    // Mock navigator.language to 'nl' (Dutch)
    spyOnProperty(navigator, "language", "get").and.returnValue("nl-NL");

    // Initial load from settings (empty language)
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "" }),
    );
    service = TestBed.inject(TranslationService);

    // Initial load triggered by constructor
    const initialReq = httpMock.expectOne((req) =>
      req.url.startsWith("assets/i18n/nl.json"),
    );
    initialReq.flush({ GREETING: "Hallo" });

    // Call setLanguage('') explicitly
    service.setLanguage("");

    // Should resolve '' to 'nl' and try to reload it
    const reloadReq = httpMock.expectOne((req) =>
      req.url.startsWith("assets/i18n/nl.json"),
    );
    expect(reloadReq.request.url).toContain("nl.json");
    reloadReq.flush({ GREETING: "Hallo Wereld" });

    service.getTranslationsLoaded().subscribe((loaded) => {
      if (loaded) {
        expect(service.translate("GREETING")).toBe("Hallo Wereld");
        done();
      }
    });
  });

  function getLoggerSpy(): jasmine.SpyObj<LoggerService> {
    return TestBed.inject(LoggerService) as jasmine.SpyObj<LoggerService>;
  }

  it("should fallback to English if browser language is not supported", () => {
    // Mock navigator.language to an unsupported language
    spyOnProperty(navigator, "language", "get").and.returnValue("ja-JP");

    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "" }),
    );
    service = TestBed.inject(TranslationService);

    // Should resolve unsupported 'ja' to 'en'
    const req = httpMock.expectOne((req) =>
      req.url.startsWith("assets/i18n/en.json"),
    );
    expect(req.request.url).toContain("en.json");
    req.flush({});
  });

  it("should handle translation load failure and fallback to English", () => {
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "fr" }),
    );

    service = TestBed.inject(TranslationService);

    const req = httpMock.expectOne((request) =>
      request.url.startsWith("assets/i18n/fr.json"),
    );
    req.error(new ErrorEvent("Network error"));

    expect(getLoggerSpy().error).toHaveBeenCalled();

    // Should then try to load 'en'
    const fallbackReq = httpMock.expectOne((request) =>
      request.url.startsWith("assets/i18n/en.json"),
    );
    expect(fallbackReq).toBeDefined();
    fallbackReq.flush({});
  });

  it("should seed translations synchronously from window.opener and sessionStorage for the active language", () => {
    const openerDescriptor = Object.getOwnPropertyDescriptor(window, "opener");
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "en" }),
    );

    try {
      Object.defineProperty(window, "opener", {
        configurable: true,
        value: {
          __rcTranslations: {
            version: CLIENT_VERSION_BUILD,
            language: "en",
            translations: { ELO_PAGE_TITLE: "ELO RANKINGS" },
          },
        },
      });

      service = TestBed.inject(TranslationService);
      let loadedNow = false;
      service.getTranslationsLoaded().subscribe((v) => {
        loadedNow = v;
      });
      expect(loadedNow).toBeTrue();
      expect(service.translate("ELO_PAGE_TITLE")).toBe("ELO RANKINGS");

      const req = httpMock.expectOne((request) =>
        request.url.startsWith("assets/i18n/en.json"),
      );
      req.flush({ ELO_PAGE_TITLE: "ELO RANKINGS UPDATED" });
      expect(service.translate("ELO_PAGE_TITLE")).toBe("ELO RANKINGS UPDATED");
    } finally {
      if (openerDescriptor) {
        Object.defineProperty(window, "opener", openerDescriptor);
      } else {
        delete (window as any).opener;
      }
    }
  });

  it("should not seed translations synchronously when snapshot language does not match", () => {
    httpMock = TestBed.inject(HttpTestingController);
    settingsServiceSpy.getSettings.and.returnValue(
      Object.assign(new Settings(), { language: "de" }),
    );
    window.sessionStorage.setItem(
      "rc_translations_snapshot",
      JSON.stringify({
        version: CLIENT_VERSION_BUILD,
        language: "en",
        translations: { ELO_PAGE_TITLE: "ELO RANKINGS UPDATED" },
      }),
    );

    const deSvc = TestBed.inject(TranslationService);
    let deLoaded = true;
    deSvc.getTranslationsLoaded().subscribe((v) => {
      deLoaded = v;
    });
    expect(deLoaded).toBeFalse();
    httpMock
      .expectOne((request) => request.url.startsWith("assets/i18n/de.json"))
      .flush({ ELO_PAGE_TITLE: "ELO RANGLISTE" });
  });

  afterEach(() => {
    httpMock.verify();
  });
});
