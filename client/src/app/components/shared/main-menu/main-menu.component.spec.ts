import { ComponentFixture, TestBed } from "@angular/core/testing";
import { NavigationEnd, Router } from "@angular/router";
import { of, Subject } from "rxjs";
import { DataService } from "@app/data.service";
import { BugReportService } from "@app/services/bug-report.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { KeyboardShortcutsService } from "@app/services/keyboard-shortcuts.service";
import { SettingsService } from "@app/services/settings.service";
import { TranslationService } from "@app/services/translation.service";
import { provideMockAuthService } from "@app/testing/mock-auth.service";

import deJson from "../../../../assets/i18n/de.json";
import enJson from "../../../../assets/i18n/en.json";
import esJson from "../../../../assets/i18n/es.json";
import frJson from "../../../../assets/i18n/fr.json";
import itJson from "../../../../assets/i18n/it.json";
import nlJson from "../../../../assets/i18n/nl.json";
import ptJson from "../../../../assets/i18n/pt.json";
import { MainMenuComponent } from "./main-menu.component";
import { MainMenuService } from "./main-menu.service";

describe("MainMenuComponent", () => {
  let fixture: ComponentFixture<MainMenuComponent>;
  let component: MainMenuComponent;
  let menuService: jasmine.SpyObj<MainMenuService>;
  let helpLink: jasmine.SpyObj<HelpLinkService>;
  let bugReport: jasmine.SpyObj<BugReportService>;
  let shortcuts: jasmine.SpyObj<KeyboardShortcutsService>;
  let settings: any;
  let routerEvents: Subject<any>;
  const router: any = { url: "/driver-editor", navigate: jasmine.createSpy() };

  beforeEach(async () => {
    routerEvents = new Subject();
    router.events = routerEvents;
    router.url = "/driver-editor";
    settings = { clientLogLevel: "WARN", serverLogLevel: "INFO" };
    menuService = jasmine.createSpyObj("MainMenuService", ["run"]);
    helpLink = jasmine.createSpyObj("HelpLinkService", ["openHelp"]);
    bugReport = jasmine.createSpyObj("BugReportService", ["open"]);
    shortcuts = jasmine.createSpyObj("KeyboardShortcutsService", ["open"]);
    await TestBed.configureTestingModule({
      imports: [MainMenuComponent],
      providers: [
        provideMockAuthService(),
        { provide: MainMenuService, useValue: menuService },
        { provide: HelpLinkService, useValue: helpLink },
        { provide: BugReportService, useValue: bugReport },
        { provide: KeyboardShortcutsService, useValue: shortcuts },
        { provide: Router, useValue: router },
        {
          provide: SettingsService,
          useValue: {
            getSettings: () => settings,
            saveSettings: jasmine.createSpy("saveSettings"),
          },
        },
        {
          provide: DataService,
          useValue: {
            serverUrl: "",
            setServerLogLevel: jasmine
              .createSpy("setServerLogLevel")
              .and.returnValue(of({})),
          },
        },
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string) => k,
            getTranslationsLoaded: () => of(true),
            getCurrentLanguage: () => "en",
            getSupportedLanguages: () => ["en"],
            setLanguage: () => undefined,
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MainMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  const el = (): HTMLElement => fixture.nativeElement;
  const open = (id: string): void => {
    (
      el().querySelector(`[data-testid="setup-menu-${id}"]`) as HTMLElement
    ).click();
    fixture.detectChanges();
  };
  const dropdownText = (): string =>
    Array.from(el().querySelector(".setup-menu-dropdown")!.children)
      .filter((c) => c.tagName !== "INPUT")
      .map((c) =>
        c.tagName === "HR"
          ? "|"
          : c.tagName.startsWith("APP-")
            ? c.tagName.toLowerCase()
            : (c.firstChild?.textContent || "").trim(),
      )
      .join(" ");

  it("shows the six menus in order", () => {
    const labels = Array.from(el().querySelectorAll(".setup-menu-item")).map(
      (m) => m.textContent!.trim(),
    );
    expect(labels).toEqual([
      "MENU_HOME",
      "MENU_RACE_SETUP",
      "MENU_DRIVERS_CARS",
      "MENU_CUSTOMIZATION",
      "MENU_SETTINGS",
      "MENU_HELP",
    ]);
  });

  it("renders each menu with its items in order", () => {
    const menus: Record<string, string> = {};
    for (const id of ["home", "setup", "racers", "customize", "help"]) {
      component.closeAll();
      open(id);
      menus[id] = dropdownText();
    }
    expect(menus["racers"]).toContain("RDS_MENU_CAR_MANAGER");
    expect(menus["setup"]).toContain("RDS_MENU_TRACK");
    expect(menus["setup"]).toContain("MENU_RACE_FORMATS");
    expect(enJson.MENU_RACE_FORMATS).toBe("Race");
    expect(deJson.MENU_RACE_FORMATS).toBe("Rennen");
    expect(esJson.MENU_RACE_FORMATS).toBe("Carrera");
    expect(frJson.MENU_RACE_FORMATS).toBe("Course");
    expect(itJson.MENU_RACE_FORMATS).toBe("Gara");
    expect(nlJson.MENU_RACE_FORMATS).toBe("Race");
    expect(ptJson.MENU_RACE_FORMATS).toBe("Corrida");
    expect(menus["customize"]).toContain("MENU_LAYOUT_EDITOR");
    expect(menus["customize"]).not.toContain("MENU_THEME_EDITOR");
    expect(menus["customize"]).not.toContain("RDS_MENU_CUSTOM_UI");
    expect(menus["home"]).toContain("RDS_MENU_QUIT");
  });

  it("keeps Home short and puts history and rankings under Race Setup", () => {
    open("home");
    const home = dropdownText();
    expect(home).toContain("MENU_RESUME_SAVED_RACE");
    expect(home).not.toContain("RDS_MENU_RACE_HISTORY");
    expect(home).not.toContain("RDS_MENU_ELO_EXPLORER");
    const el = fixture.nativeElement as HTMLElement;
    expect(
      el.querySelector("#setup-menu-race-day-setup")!.textContent,
    ).toContain("RDS_TITLE");
    // The real Quit key: Ctrl+Q (Cmd+Q on a Mac), never Alt+F4.
    const key = el.querySelector(".setup-menu-shortcut")!.textContent!.trim();
    expect(["Ctrl+Q", "Cmd+Q"]).toContain(key);
    component.closeAll();
    open("setup");
    const setup = dropdownText();
    expect(setup).toContain("RDS_MENU_RACE_HISTORY");
    expect(setup).toContain("RDS_MENU_ELO_EXPLORER");
  });

  it("marks only Slotcars as a preview", () => {
    open("racers");
    const item = el().querySelector("#setup-menu-slotcars")!;
    expect(item.querySelector("app-preview-badge")).not.toBeNull();
    expect(
      el().querySelectorAll(".setup-menu-dropdown-item app-preview-badge")
        .length,
    ).toBe(1);
  });

  it("opens the Slotcar editor through the menu service and closes the menu", () => {
    open("racers");
    (el().querySelector("#setup-menu-slotcars") as HTMLElement).click();
    expect(menuService.run).toHaveBeenCalledWith("cars");
    expect(component.openMenu).toBeNull();
  });

  it("toggles a menu closed on a second click and closes on Escape", () => {
    open("setup");
    expect(component.isOpen("setup")).toBeTrue();
    open("setup");
    expect(component.openMenu).toBeNull();
    open("setup");
    component.onEscape();
    expect(component.openMenu).toBeNull();
  });

  it("closes when a control outside stops the click from bubbling", () => {
    open("setup");
    const outside = document.createElement("button");
    outside.addEventListener("click", (e) => e.stopPropagation());
    document.body.appendChild(outside);
    outside.click();
    outside.remove();
    expect(component.openMenu).toBeNull();
  });

  it("stays open when clicking inside it", () => {
    open("setup");
    (el().querySelector(".setup-menu-dropdown") as HTMLElement).click();
    expect(component.openMenu).toBe("setup");
  });

  it("switches menus on hover only while one is open", () => {
    component.onMenuItemHover("help");
    expect(component.openMenu).toBeNull();
    open("home");
    component.onMenuItemHover("help");
    expect(component.openMenu).toBe("help");
  });

  it("keeps a single dropdown open when clicking another top menu and does not snap shut after hover", () => {
    open("home");
    expect(el().querySelectorAll(".setup-menu-dropdown").length).toBe(1);
    open("racers");
    expect(component.openMenu).toBe("racers");
    expect(el().querySelectorAll(".setup-menu-dropdown").length).toBe(1);

    component.onMenuItemHover("settings");
    expect(component.openMenu).toBe("settings");
    // Clicking immediately after hovering keeps the menu open.
    open("settings");
    expect(component.openMenu).toBe("settings");
    // A subsequent click toggles it closed.
    open("settings");
    expect(component.openMenu).toBeNull();
  });

  it("opens the Help Center from the help menu and the logo", () => {
    open("help");
    (
      Array.from(el().querySelectorAll(".setup-menu-dropdown-item")).find((i) =>
        i.textContent!.includes("RDS_MENU_HELP_CENTER"),
      ) as HTMLElement
    )?.click();
    (
      el().querySelector(
        '[data-testid="raceday-setup-branding"]',
      ) as HTMLElement
    ).click();
    expect(helpLink.openHelp).toHaveBeenCalledTimes(2);
    expect(menuService.run).not.toHaveBeenCalled();
  });

  it("opens the keyboard shortcuts sheet from the help menu", () => {
    open("help");
    (
      el().querySelector("#setup-menu-keyboard-shortcuts") as HTMLElement
    ).click();
    expect(shortcuts.open).toHaveBeenCalled();
  });

  it("opens Report a Bug from the help menu", () => {
    open("help");
    (el().querySelector("#setup-menu-report-bug") as HTMLElement).click();
    expect(bugReport.open).toHaveBeenCalled();
    expect(menuService.run).not.toHaveBeenCalled();
  });

  it("has no Demo Race Setup item: the gear next to Demo Race opens those settings", () => {
    open("setup");
    expect(el().querySelector('[data-testid="menu-demo"]')).toBeNull();
  });

  it("opens Customize UI from the settings menu", () => {
    open("settings");
    (el().querySelector("#setup-menu-customize-ui") as HTMLElement).click();
    expect(menuService.run).toHaveBeenCalledWith("customize-ui");
    expect(component.openMenu).toBeNull();
  });

  it("marks the menu and entry of the current page", () => {
    expect(component.isCurrentMenu("racers")).toBeTrue();
    expect(component.isCurrent("drivers")).toBeTrue();
    routerEvents.next(new NavigationEnd(1, "/track-editor", "/track-editor"));
    expect(component.isCurrentMenu("setup")).toBeTrue();
    expect(component.isCurrent("track")).toBeTrue();
  });

  it("opens a menu with the keyboard and moves between menus", () => {
    const tops = el().querySelectorAll<HTMLElement>(".setup-menu-item");
    tops[0].focus();
    tops[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    fixture.detectChanges();
    expect(component.openMenu).toBe("home");
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    fixture.detectChanges();
    expect(component.openMenu).toBe("setup");
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(component.openMenu).toBeNull();
  });

  it("saves the client and server log levels", () => {
    component.setClientLogLevel("DEBUG");
    expect(settings.clientLogLevel).toBe("DEBUG");
    expect(component.currentClientLogLevel).toBe("DEBUG");
    component.setServerLogLevel("TRACE");
    expect(settings.serverLogLevel).toBe("TRACE");
    expect(TestBed.inject(DataService).setServerLogLevel).toHaveBeenCalledWith(
      "TRACE",
    );
  });

  it("reads the log levels from the settings", () => {
    expect(component.currentClientLogLevel).toBe("WARN");
    expect(component.currentServerLogLevel).toBe("INFO");
  });

  it("shrinks the title font size when compacting is not enough and restores it when space frees up", () => {
    const host = el();
    const row = host.parentElement!;
    const styleEl = document.createElement("style");
    styleEl.textContent = "h1.page-title { font-size: 40px; }";
    document.head.appendChild(styleEl);

    const title = document.createElement("h1");
    title.className = "page-title";
    title.textContent = "GESTIONNAIRE D'ASSETS";
    row.prepend(title);

    const nav = host.querySelector(".setup-menu-bar") as HTMLElement;
    let navClientWidth = 600;
    spyOnProperty(nav, "clientWidth", "get").and.callFake(() => navClientWidth);
    spyOnProperty(nav, "scrollWidth", "get").and.returnValue(580);

    let titleClientWidth = 300;
    spyOnProperty(title, "clientWidth", "get").and.callFake(
      () => titleClientWidth,
    );
    // Simulate linear width scaling with font size so shrinking past 25px fits.
    spyOnProperty(title, "scrollWidth", "get").and.callFake(() => {
      const px = parseFloat(title.style.fontSize || "40");
      return Math.round(px * 12);
    });

    try {
      component.fit();
      expect(component.compact()).toBeTrue();
      const shrunkPx = parseFloat(title.style.fontSize);
      expect(shrunkPx).toBeLessThanOrEqual(25);
      expect(shrunkPx).toBeGreaterThanOrEqual(16);

      // Re-run fit in compact mode while still narrow keeps the shrunk font size.
      component.fit();
      expect(component.compact()).toBeTrue();
      expect(parseFloat(title.style.fontSize)).toBeLessThanOrEqual(25);

      // Widen available nav and title space so logo and natural 40px title fit again.
      navClientWidth = 1200;
      titleClientWidth = 520;
      component.fit();
      expect(component.compact()).toBeFalse();
      expect(title.style.fontSize).toBe("");
    } finally {
      title.remove();
      styleEl.remove();
    }
  });

  it("defers ResizeObserver-triggered fit via requestAnimationFrame and cancels pending frame on destroy", () => {
    const originalRO = window.ResizeObserver;
    let observerCallback: ResizeObserverCallback | null = null;
    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        observerCallback = cb;
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }

    let rafCallback: FrameRequestCallback | null = null;
    const rafSpy = spyOn(window, "requestAnimationFrame").and.callFake(
      (cb: FrameRequestCallback) => {
        rafCallback = cb;
        return 42;
      },
    );
    const cancelSpy = spyOn(window, "cancelAnimationFrame");
    const fitSpy = spyOn(component, "fit").and.callThrough();

    (window as any).ResizeObserver = MockResizeObserver;
    try {
      component.ngAfterViewInit();
      // Initial layout runs synchronously once during ngAfterViewInit.
      expect(fitSpy).toHaveBeenCalledTimes(1);
      fitSpy.calls.reset();

      expect(observerCallback).toBeTruthy();
      observerCallback!([], {} as ResizeObserver);

      // Must NOT run fit() synchronously inside the ResizeObserver callback.
      expect(fitSpy).not.toHaveBeenCalled();
      expect(rafSpy).toHaveBeenCalledTimes(1);

      rafCallback!(16);
      expect(fitSpy).toHaveBeenCalledTimes(1);

      // Trigger another resize and destroy before the scheduled frame fires.
      observerCallback!([], {} as ResizeObserver);
      component.ngOnDestroy();
      expect(cancelSpy).toHaveBeenCalledWith(42);

      // Even if the frame callback fires afterward, destroyed guard skips fit().
      fitSpy.calls.reset();
      rafCallback!(32);
      expect(fitSpy).not.toHaveBeenCalled();
    } finally {
      (window as any).ResizeObserver = originalRO;
    }
  });
});
