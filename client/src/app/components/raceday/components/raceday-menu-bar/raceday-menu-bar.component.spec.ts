import { TestbedHarnessEnvironment } from "@angular/cdk/testing/testbed";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BehaviorSubject, of } from "rxjs";
import { DataService } from "@app/data.service";
import { Role } from "@app/models/role";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AuthService } from "@app/services/auth.service";
import { HelpLinkService } from "@app/services/help-link.service";
import { NavigationService } from "@app/services/navigation.service";
import { RaceConnectionService } from "@app/services/race-connection.service";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";

import { RacedayMenuBarComponent } from "./raceday-menu-bar.component";
import { RacedayMenuBarHarness } from "./testing/raceday-menu-bar.harness";

describe("RacedayMenuBarComponent", () => {
  let component: RacedayMenuBarComponent;
  let fixture: ComponentFixture<RacedayMenuBarComponent>;
  let harness: RacedayMenuBarHarness;
  let mockAuthService: any;
  let mockDataService: any;
  let mockNavService: any;
  let mockHelpLinkService: jasmine.SpyObj<HelpLinkService>;
  let mockRaceConnectionService: any;
  let hardwareAlertSubject: BehaviorSubject<any>;
  let canGoBackSubject: BehaviorSubject<boolean>;
  let roleSubject: BehaviorSubject<Role>;

  beforeEach(async () => {
    mockTranslationService.translate.and.callFake((key: string) => key);
    roleSubject = new BehaviorSubject<Role>(Role.DIRECTOR);
    canGoBackSubject = new BehaviorSubject<boolean>(false);
    mockHelpLinkService = jasmine.createSpyObj("HelpLinkService", ["openHelp"]);
    hardwareAlertSubject = new BehaviorSubject<any>(null);
    mockRaceConnectionService = {
      hardwareAlert$: hardwareAlertSubject.asObservable(),
    };

    mockNavService = {
      canGoBack$: canGoBackSubject.asObservable(),
      canGoBack: () => canGoBackSubject.value,
      goBack: jasmine.createSpy("goBack"),
    };

    mockDataService = {
      getSystemStateValue: jasmine
        .createSpy("getSystemStateValue")
        .and.returnValue({
          hasMainRelay: false,
          hasPerLaneRelays: false,
        }),
      getDrivers: jasmine.createSpy("getDrivers").and.returnValue(of([])),
      getThemes: jasmine.createSpy("getThemes").and.returnValue(of([])),
    };

    mockAuthService = {
      currentRoleSubject: roleSubject,
      get currentRole$() {
        return this.currentRoleSubject.asObservable();
      },
      get currentRole() {
        return this.currentRoleSubject.value;
      },
    };

    await TestBed.configureTestingModule({
      imports: [RacedayMenuBarComponent, TranslatePipe],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: TranslationService, useValue: mockTranslationService },
        { provide: DataService, useValue: mockDataService },
        { provide: NavigationService, useValue: mockNavService },
        { provide: HelpLinkService, useValue: mockHelpLinkService },
        { provide: RaceConnectionService, useValue: mockRaceConnectionService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RacedayMenuBarComponent);
    component = fixture.componentInstance;
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      RacedayMenuBarHarness,
    );
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should open File menu when File button is clicked via harness", async () => {
    expect(component.isFileMenuOpen).toBeFalse();

    await harness.clickMenuButton("RD_MENU_FILE");
    expect(component.isFileMenuOpen).toBeTrue();
  });

  it("should emit fileMenuSelect output when File menu item is clicked", async () => {
    spyOn(component.fileMenuSelect, "emit");

    // Open File Menu
    await harness.clickMenuButton("RD_MENU_FILE");
    fixture.detectChanges();

    // Click "Save"
    await harness.clickMenuItem("RD_MENU_SAVE");
    expect(component.fileMenuSelect.emit).toHaveBeenCalledWith("SAVE");
    expect(component.isFileMenuOpen).toBeFalse(); // Should close menu
  });

  it("should conditionally render items based on role (Director vs Viewer)", async () => {
    // With DIRECTOR role, "Logout" and "Disallow Lap Records" should be visible (under Race Director menu)
    await harness.clickMenuButton("RD_MENU_RACE_DIRECTOR");
    fixture.detectChanges();

    let items = await fixture.nativeElement.querySelectorAll(".menu-item");
    let logoutBtnText = Array.from(items)
      .map((el: any) => el.innerText.trim())
      .find((t) => t.includes("RD_MENU_LOGOUT"));
    expect(logoutBtnText).toBeDefined();

    let disallowBtnText = Array.from(items)
      .map((el: any) => el.innerText.trim())
      .find((t) => t.includes("RD_MENU_DISALLOW_LAP_RECORDS"));
    expect(disallowBtnText).toBeDefined();

    // Close menu
    component.toggleMenu();
    fixture.detectChanges();

    // Change role to VIEWER
    roleSubject.next(Role.VIEWER);
    fixture.detectChanges();

    // With VIEWER role, "Login" should be visible and "Disallow Lap Records" should be hidden
    await harness.clickMenuButton("RD_MENU_RACE_DIRECTOR");
    fixture.detectChanges();

    const newItems = await fixture.nativeElement.querySelectorAll(".menu-item");
    const loginBtnText = Array.from(newItems)
      .map((el: any) => el.innerText.trim())
      .find((t) => t.includes("RD_MENU_LOGIN"));
    expect(loginBtnText).toBeDefined();

    const hiddenDisallow = Array.from(newItems)
      .map((el: any) => el.innerText.trim())
      .find((t) => t.includes("RD_MENU_DISALLOW_LAP_RECORDS"));
    expect(hiddenDisallow).toBeUndefined();
  });

  it("should emit fileMenuSelect with RACE_HISTORY when Race History menu item is clicked", async () => {
    spyOn(component.fileMenuSelect, "emit");
    await harness.clickMenuButton("RD_MENU_FILE");
    fixture.detectChanges();

    await harness.clickMenuItem("RD_MENU_RACE_HISTORY");
    expect(component.fileMenuSelect.emit).toHaveBeenCalledWith("RACE_HISTORY");
  });

  // https://github.com/daufderheide/racecoordinator_ai/issues/679
  it("should grey out Race Again and ignore clicks while it is disabled", async () => {
    roleSubject.next(Role.DIRECTOR);
    spyOn(component.fileMenuSelect, "emit");
    await harness.clickMenuButton("RD_MENU_FILE");
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector(".race-again-item");
    expect(item.classList).toContain("disabled");
    component.onFileMenuSelect("RACE_AGAIN");
    expect(component.fileMenuSelect.emit).not.toHaveBeenCalled();
  });

  it("should emit RACE_AGAIN when Race Again is enabled", async () => {
    roleSubject.next(Role.DIRECTOR);
    fixture.componentRef.setInput("isRaceAgainDisabled", false);
    spyOn(component.fileMenuSelect, "emit");
    await harness.clickMenuButton("RD_MENU_FILE");
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector(".race-again-item");
    expect(item.classList).not.toContain("disabled");
    await harness.clickMenuItem("RD_MENU_RACE_AGAIN");
    expect(component.fileMenuSelect.emit).toHaveBeenCalledWith("RACE_AGAIN");
  });

  it("should emit menuSelect with DISALLOW_LAP_RECORDS when Disallow Lap Records item is clicked", async () => {
    roleSubject.next(Role.DIRECTOR);
    spyOn(component.menuSelect, "emit");
    await harness.clickMenuButton("RD_MENU_RACE_DIRECTOR");
    fixture.detectChanges();

    await harness.clickMenuItem("RD_MENU_DISALLOW_LAP_RECORDS");
    expect(component.menuSelect.emit).toHaveBeenCalledWith(
      "DISALLOW_LAP_RECORDS",
    );
  });

  it("should emit trackPowerMainSelect when main power options are clicked", () => {
    mockDataService.getSystemStateValue.and.returnValue({
      hasMainRelay: true,
      hasPerLaneRelays: false,
    });
    spyOn(component.trackPowerMainSelect, "emit");

    component.onTrackPowerSelect("MAIN_ON");
    expect(component.trackPowerMainSelect.emit).toHaveBeenCalledWith(true);
    expect(component.isTrackPowerMenuOpen).toBeFalse();

    component.onTrackPowerSelect("MAIN_OFF");
    expect(component.trackPowerMainSelect.emit).toHaveBeenCalledWith(false);
  });

  it("should emit trackPowerLaneSelect when lane power options are clicked", () => {
    mockDataService.getSystemStateValue.and.returnValue({
      hasMainRelay: false,
      hasPerLaneRelays: true,
    });
    spyOn(component.trackPowerLaneSelect, "emit");

    component.onLanePowerSelect(1, true);
    expect(component.trackPowerLaneSelect.emit).toHaveBeenCalledWith({
      lane: 1,
      on: true,
    });
    expect(component.isTrackPowerMenuOpen).toBeFalse();

    component.onLanePowerSelect(2, false);
    expect(component.trackPowerLaneSelect.emit).toHaveBeenCalledWith({
      lane: 2,
      on: false,
    });
  });

  it("should return correct relay state from data service", () => {
    mockDataService.getSystemStateValue.and.returnValue({
      hasMainRelay: true,
      hasPerLaneRelays: false,
    });
    expect(component.hasMainRelay()).toBeTrue();
    expect(component.hasPerLaneRelays()).toBeFalse();

    mockDataService.getSystemStateValue.and.returnValue({
      hasMainRelay: false,
      hasPerLaneRelays: true,
    });
    expect(component.hasMainRelay()).toBeTrue();
    expect(component.hasPerLaneRelays()).toBeTrue();

    mockDataService.getSystemStateValue.and.returnValue(null);
    expect(component.hasMainRelay()).toBeFalse();
    expect(component.hasPerLaneRelays()).toBeFalse();
  });

  describe("driverViewMenuOptions", () => {
    it("should generate options correctly for teams and drivers, omitting empty lanes", () => {
      // Mock participants and allDrivers
      (component as any).allDrivers = [
        { objectId: "driver2", nickname: "Jesse" },
      ];

      fixture.componentRef.setInput("participants", [
        {
          driver: {
            name: "Solo Driver",
            entity_id: "driver1",
            isEmpty: () => false,
          },
        },
        {
          driver: { name: "", entity_id: "empty1", isEmpty: () => true }, // Empty driver
        },
        {
          team: {
            name: "Team Rocket",
            entity_id: "team1",
            driverIds: ["driver2"],
          },
        },
        {
          team: {
            name: "Team Rocket",
            entity_id: "team1",
            driverIds: ["driver2"],
          },
          driver: { name: "Jesse", entity_id: "driver2", isEmpty: () => false },
        },
      ]);
      const options = component.driverViewMenuOptions;

      expect(options.length).toBe(3);
      expect(options[0]).toEqual({
        id: "driver1",
        value: "driver1",
        label: "Solo Driver",
      });
      expect(options[1]).toEqual({
        id: "team1",
        value: "team1",
        label: "Team Rocket",
      });
      expect(options[2]).toEqual({
        id: "team1_driver2",
        value: "driver2",
        label: " - Jesse",
      });
    });

    it("should fall back to driver name when entity_id is empty", () => {
      fixture.componentRef.setInput("participants", [
        {
          driver: {
            name: "Bank Farter",
            entity_id: "",
            isEmpty: () => false,
          },
        },
        {
          driver: {
            name: "Sports mode",
            entity_id: "",
            isEmpty: () => false,
          },
        },
      ]);
      const options = component.driverViewMenuOptions;

      expect(options.length).toBe(2);
      expect(options[0]).toEqual({
        id: "Bank Farter",
        value: "Bank Farter",
        label: "Bank Farter",
      });
      expect(options[1]).toEqual({
        id: "Sports mode",
        value: "Sports mode",
        label: "Sports mode",
      });
    });
  });

  describe("Season Results Menu Item", () => {
    it("should compute isSeasonRace as true when race has season_id", () => {
      fixture.componentRef.setInput("race", { season_id: "season_100" });
      expect(component.isSeasonRace()).toBeTrue();
    });

    it("should compute isSeasonRace as false when race has no season_id", () => {
      fixture.componentRef.setInput("race", { entity_id: "race_1" });
      expect(component.isSeasonRace()).toBeFalse();
    });

    it("should disable Season Results item when isSeasonRace is false", () => {
      fixture.componentRef.setInput("race", null);
      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      );
      const seasonItem = items.find((el: any) =>
        el.innerText.includes("RD_WIN_SEASON_RESULTS"),
      ) as HTMLElement;

      expect(seasonItem).toBeDefined();
      expect(seasonItem.classList.contains("disabled")).toBeTrue();
    });

    it("should emit windowsMenuSelect output with SEASON_RESULTS when clicked and isSeasonRace is true", () => {
      fixture.componentRef.setInput("race", { season_id: "s1" });
      spyOn(component.windowsMenuSelect, "emit");

      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      );
      const seasonItem = items.find((el: any) =>
        el.innerText.includes("RD_WIN_SEASON_RESULTS"),
      ) as HTMLElement;

      expect(seasonItem).toBeDefined();
      expect(seasonItem.classList.contains("disabled")).toBeFalse();

      seasonItem.click();
      expect(component.windowsMenuSelect.emit).toHaveBeenCalledWith(
        "SEASON_RESULTS",
      );
    });

    it("should render ELO Rankings in the same Windows menu grouping as Predictions & Odds and emit ELO_RANKINGS", () => {
      spyOn(component.windowsMenuSelect, "emit");
      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      ) as HTMLElement[];
      const predIdx = items.findIndex((el) =>
        el.innerText.includes("RD_WIN_PREDICTION_RESULTS"),
      );
      const eloIdx = items.findIndex((el) =>
        el.innerText.includes("RD_WIN_ELO_RANKINGS"),
      );

      expect(predIdx).toBeGreaterThan(-1);
      expect(eloIdx).toBe(predIdx + 1);

      items[eloIdx].click();
      expect(component.windowsMenuSelect.emit).toHaveBeenCalledWith(
        "ELO_RANKINGS",
      );
    });
  });

  describe("Themes Submenu", () => {
    it("should toggle themes submenu and close other submenus", () => {
      component.isDriversStationOpen = true;
      component.isDriversViewOpen = true;
      component.toggleThemesMenu();

      expect(component.isThemesOpen).toBeTrue();
      expect(component.isDriversStationOpen).toBeFalse();
      expect(component.isDriversViewOpen).toBeFalse();

      component.toggleDriversStationMenu();
      expect(component.isDriversStationOpen).toBeTrue();
      expect(component.isThemesOpen).toBeFalse();

      component.toggleDriversViewMenu();
      expect(component.isDriversViewOpen).toBeTrue();
      expect(component.isThemesOpen).toBeFalse();
    });

    it("should display themes and emit onThemeMenuSelect", () => {
      spyOn(component.themeMenuSelect, "emit");
      spyOn(component.windowsMenuSelect, "emit");

      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: ["t_custom"],
        } as any),
      };
      (component as any).themeService = mockThemeSvc;

      component.themes = [
        { entity_id: "t_custom", name: "Custom Theme" } as any,
      ];
      component.isWindowsMenuOpen = true;
      component.isThemesOpen = true;
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".theme-option-item"),
      );
      expect(items.length).toBe(1);
      const themeItem = items[0] as HTMLElement;
      expect(themeItem.innerText.trim()).toBe("Custom Theme");

      themeItem.click();
      expect(component.themeMenuSelect.emit).toHaveBeenCalledWith("t_custom");
      expect(component.windowsMenuSelect.emit).toHaveBeenCalledWith(
        "THEME:t_custom",
      );
      expect(component.isWindowsMenuOpen).toBeFalse();
      expect(component.isThemesOpen).toBeFalse();
    });

    it("should render custom configured windowsMenuItems with custom labels, visibility, and theme items", () => {
      spyOn(component.windowsMenuSelect, "emit");
      spyOn(component.themeMenuSelect, "emit");
      fixture.componentRef.setInput("widget", {
        id: "menu",
        widgetType: "menu-bar",
        customSettings: {
          windowsMenuItems: [
            {
              id: "hidden_heat",
              kind: "builtin",
              action: "HEAT_RESULTS",
              visible: false,
            },
            {
              id: "custom_race",
              kind: "builtin",
              action: "RACE_RESULTS",
              label: "Final Standings",
              visible: true,
            },
            {
              id: "custom_theme",
              kind: "theme",
              themeId: "t_custom",
              label: "Pit Wall Board",
              visible: true,
            },
          ],
        },
      });
      component.themes = [
        { entity_id: "t_custom", name: "Custom Theme" } as any,
      ];
      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".top-dropdown > .menu-item"),
      ).map((el: any) => el.textContent.trim());
      expect(items).toEqual(["Final Standings", "Pit Wall Board"]);

      const themeEntry = fixture.nativeElement.querySelector(
        ".configured-theme-item",
      ) as HTMLElement;
      themeEntry.click();
      expect(component.themeMenuSelect.emit).toHaveBeenCalledWith("t_custom");
      expect(component.windowsMenuSelect.emit).toHaveBeenCalledWith(
        "THEME:t_custom",
      );
    });

    it("should render configured separators and collapse leading, consecutive, and trailing separators", () => {
      fixture.componentRef.setInput("track", null);
      fixture.componentRef.setInput("widget", {
        id: "menu",
        widgetType: "menu-bar",
        customSettings: {
          windowsMenuItems: [
            { id: "sep_lead", kind: "separator", visible: true },
            {
              id: "r1",
              kind: "builtin",
              action: "HEAT_RESULTS",
              visible: true,
            },
            { id: "sep_mid_1", kind: "separator", visible: true },
            {
              id: "hidden_station",
              kind: "builtin",
              action: "DRIVERS_STATION",
              visible: true,
            },
            { id: "sep_mid_2", kind: "separator", visible: true },
            {
              id: "r2",
              kind: "builtin",
              action: "RACE_RESULTS",
              visible: true,
            },
            { id: "sep_trail", kind: "separator", visible: true },
          ],
        },
      });
      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const dropdown = fixture.nativeElement.querySelector(
        ".top-dropdown",
      ) as HTMLElement;
      const children = Array.from(dropdown.children).map((el: any) =>
        el.classList.contains("menu-separator") ? "---" : el.textContent.trim(),
      );
      expect(children).toEqual([
        "RD_WIN_HEAT_RESULTS",
        "---",
        "RD_WIN_RACE_RESULTS",
      ]);
    });

    it("should render no entries when configured windowsMenuItems is explicitly empty", () => {
      fixture.componentRef.setInput("widget", {
        id: "menu",
        widgetType: "menu-bar",
        customSettings: {
          windowsMenuItems: [],
        },
      });
      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const dropdown = fixture.nativeElement.querySelector(
        ".top-dropdown",
      ) as HTMLElement;
      expect(dropdown.children.length).toBe(0);
    });

    it("should alphabetize themes in natural order and localize default themes when rendered in the menu", () => {
      mockTranslationService.translate.and.callFake((key: string) => {
        if (key === "UE_LABEL_DEFAULT_THEME") return "RC AI";
        return key;
      });

      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: [
            "t_zeta",
            "default_classic_rc_ai",
            "t_alpha",
            "t_beta_10",
            "t_beta_2",
          ],
        } as any),
      };
      (component as any).themeService = mockThemeSvc;

      component.themes = [
        { entity_id: "t_zeta", name: "Zeta Theme" } as any,
        {
          entity_id: "default_classic_rc_ai",
          name: "RC AI",
          is_default: true,
        } as any,
        { entity_id: "t_alpha", name: "Alpha Theme" } as any,
        { entity_id: "t_beta_10", name: "Beta 10 Theme" } as any,
        { entity_id: "t_beta_2", name: "Beta 2 Theme" } as any,
      ];
      component.isWindowsMenuOpen = true;
      component.toggleThemesMenu();
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".theme-option-item"),
      ).map((el: any) => el.innerText.trim());

      expect(items).toEqual([
        "Alpha Theme",
        "Beta 2 Theme",
        "Beta 10 Theme",
        "RC AI",
        "Zeta Theme",
      ]);
    });

    it("should alphabetize themes when loadThemes fetches from themeService", async () => {
      const mockThemeSvc = {
        getThemes: jasmine
          .createSpy("getThemes")
          .and.returnValue([
            { entity_id: "t_zeta", name: "Zeta" } as any,
            { entity_id: "t_alpha", name: "Alpha" } as any,
          ]),
        initialize: jasmine.createSpy("initialize").and.resolveTo(),
      };
      (component as any).themeService = mockThemeSvc;
      await component.loadThemes();
      expect(component.themes.map((t) => t.name)).toEqual(["Alpha", "Zeta"]);
    });

    it("should alphabetize themes when loadThemes falls back to dataService", async () => {
      (component as any).themeService = {
        getThemes: () => [],
        initialize: () => Promise.resolve(),
      };
      mockDataService.getThemes.and.returnValue(
        of([
          { entity_id: "t_zeta", name: "Zeta" } as any,
          { entity_id: "t_alpha", name: "Alpha" } as any,
        ]),
      );
      await component.loadThemes();
      expect(component.themes.map((t) => t.name)).toEqual(["Alpha", "Zeta"]);
    });

    it("should filter displayedThemes to companion_theme_ids when active theme defines them", () => {
      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: ["t_leaderboard", "t_pit"],
        } as any),
      };
      (component as any).themeService = mockThemeSvc;
      component.themes = [
        { entity_id: "t_main", name: "Main Theme" } as any,
        { entity_id: "t_leaderboard", name: "Leaderboard" } as any,
        { entity_id: "t_pit", name: "Pit Wall" } as any,
        { entity_id: "t_other", name: "Other Theme" } as any,
      ];

      expect(component.displayedThemes.map((t) => t.entity_id)).toEqual([
        "t_leaderboard",
        "t_pit",
      ]);

      component.isWindowsMenuOpen = true;
      component.isThemesOpen = true;
      fixture.detectChanges();

      const items = Array.from(
        fixture.nativeElement.querySelectorAll(".theme-option-item"),
      );
      expect(items.length).toBe(2);
      expect((items[0] as HTMLElement).innerText.trim()).toBe("Leaderboard");
      expect((items[1] as HTMLElement).innerText.trim()).toBe("Pit Wall");
    });

    it("should return empty displayedThemes when active theme has no companion_theme_ids", () => {
      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: [],
        } as any),
      };
      (component as any).themeService = mockThemeSvc;
      component.themes = [
        { entity_id: "t_main", name: "Main Theme" } as any,
        { entity_id: "t_other", name: "Other Theme" } as any,
      ];

      expect(component.displayedThemes.length).toBe(0);
    });

    it("should default displayedThemes to all themes when active theme has unconfigured companion_theme_ids (undefined or null)", () => {
      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: undefined,
        } as any),
      };
      (component as any).themeService = mockThemeSvc;
      component.themes = [
        { entity_id: "t_main", name: "Main Theme" } as any,
        { entity_id: "t_other", name: "Other Theme" } as any,
      ];

      expect(component.displayedThemes).toEqual(component.themes);

      // Also when null
      (mockThemeSvc.getActiveTheme as jasmine.Spy).and.returnValue({
        entity_id: "t_main",
        name: "Main Theme",
        companion_theme_ids: null,
      } as any);
      expect(component.displayedThemes).toEqual(component.themes);

      // Also when active theme itself is null/undefined
      (mockThemeSvc.getActiveTheme as jasmine.Spy).and.returnValue(null);
      expect(component.displayedThemes).toEqual(component.themes);
    });

    it("should return empty displayedThemes if active theme defines companion_theme_ids but none match loaded themes", () => {
      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: ["t_deleted"],
        } as any),
      };
      (component as any).themeService = mockThemeSvc;
      component.themes = [
        { entity_id: "t_main", name: "Main Theme" } as any,
        { entity_id: "t_other", name: "Other Theme" } as any,
      ];

      expect(component.displayedThemes.length).toBe(0);
    });

    it("should not render themes menu item when displayedThemes is empty", () => {
      const mockThemeSvc = {
        getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue({
          entity_id: "t_main",
          name: "Main Theme",
          companion_theme_ids: [],
        } as any),
      };
      (component as any).themeService = mockThemeSvc;
      component.themes = [{ entity_id: "t_main", name: "Main Theme" } as any];
      component.isWindowsMenuOpen = true;
      fixture.detectChanges();

      const themesMenuItem =
        fixture.nativeElement.querySelector("#themes-menu-item");
      expect(themesMenuItem).toBeNull();
    });
  });

  describe("Back Menu Option", () => {
    it("should disable Back menu item when canGoBack is false", () => {
      canGoBackSubject.next(false);
      component.isFileMenuOpen = true;
      fixture.detectChanges();

      const backItem = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      ).find((el: any) =>
        el.textContent.includes("RD_MENU_BACK"),
      ) as HTMLElement;

      expect(backItem).toBeTruthy();
      expect(backItem.classList.contains("disabled")).toBeTrue();
      expect(component.isBackActionDisabled()).toBeTrue();

      spyOn(component.fileMenuSelect, "emit");
      component.onFileMenuSelect("BACK");
      expect(component.fileMenuSelect.emit).not.toHaveBeenCalled();
    });

    it("should enable Back menu item when canGoBack is true", () => {
      canGoBackSubject.next(true);
      component.isFileMenuOpen = true;
      fixture.detectChanges();

      const backItem = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      ).find((el: any) =>
        el.textContent.includes("RD_MENU_BACK"),
      ) as HTMLElement;

      expect(backItem).toBeTruthy();
      expect(backItem.classList.contains("disabled")).toBeFalse();
      expect(component.isBackActionDisabled()).toBeFalse();

      spyOn(component.fileMenuSelect, "emit");
      component.onFileMenuSelect("BACK");
      expect(component.fileMenuSelect.emit).toHaveBeenCalledWith("BACK");
    });

    it("should allow overriding isBackDisabled via input", () => {
      canGoBackSubject.next(false);
      fixture.componentRef.setInput("isBackDisabled", false);
      fixture.detectChanges();

      expect(component.isBackActionDisabled()).toBeFalse();
    });
  });

  describe("Manage Menu", () => {
    it("should toggle manage menu and render Layout Editor and Theme Editor options", () => {
      expect(component.isManageMenuOpen).toBeFalse();

      component.toggleManageMenu();
      fixture.detectChanges();

      expect(component.isManageMenuOpen).toBeTrue();

      const dropdown = fixture.nativeElement.querySelector(".menu-dropdown");
      expect(dropdown).toBeTruthy();

      const items = Array.from(dropdown.querySelectorAll(".menu-item")).map(
        (el: any) => el.textContent.trim(),
      );

      expect(
        items.some((text: string) => text.includes("RDS_MENU_LAYOUT_EDITOR")),
      ).toBeTrue();
      expect(
        items.some((text: string) => text.includes("RDS_MENU_THEME_EDITOR")),
      ).toBeTrue();
    });

    it("should emit manageMenuSelect with LAYOUT_EDITOR when Layout Editor is clicked", () => {
      spyOn(component.manageMenuSelect, "emit");
      component.isManageMenuOpen = true;
      fixture.detectChanges();

      const layoutItem = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      ).find((el: any) =>
        el.textContent.includes("RDS_MENU_LAYOUT_EDITOR"),
      ) as HTMLElement;

      expect(layoutItem).toBeTruthy();
      layoutItem.click();

      expect(component.manageMenuSelect.emit).toHaveBeenCalledWith(
        "LAYOUT_EDITOR",
      );
      expect(component.isManageMenuOpen).toBeFalse();
    });

    it("should emit manageMenuSelect with THEME_EDITOR when Theme Editor is clicked", () => {
      spyOn(component.manageMenuSelect, "emit");
      component.isManageMenuOpen = true;
      fixture.detectChanges();

      const themeItem = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      ).find((el: any) =>
        el.textContent.includes("RDS_MENU_THEME_EDITOR"),
      ) as HTMLElement;

      expect(themeItem).toBeTruthy();
      themeItem.click();

      expect(component.manageMenuSelect.emit).toHaveBeenCalledWith(
        "THEME_EDITOR",
      );
      expect(component.isManageMenuOpen).toBeFalse();
    });
  });

  describe("Options Menu", () => {
    it("should toggle options menu and render customize UI and language selector without automatic updates, layout, or theme editors", () => {
      expect(component.isOptionsMenuOpen).toBeFalse();

      component.toggleOptionsMenu();
      fixture.detectChanges();

      expect(component.isOptionsMenuOpen).toBeTrue();

      const dropdown = fixture.nativeElement.querySelector(".menu-dropdown");
      expect(dropdown).toBeTruthy();

      const items = Array.from(dropdown.querySelectorAll(".menu-item")).map(
        (el: any) => el.textContent.trim(),
      );

      expect(
        items.some((text: string) => text.includes("RD_MENU_CUSTOMIZE_UI")),
      ).toBeTrue();
      expect(
        items.some((text: string) => text.includes("RDS_MENU_LAYOUT_EDITOR")),
      ).toBeFalse();
      expect(
        items.some((text: string) => text.includes("RDS_MENU_THEME_EDITOR")),
      ).toBeFalse();

      const languageSelector = dropdown.querySelector("app-language-selector");
      expect(languageSelector).toBeTruthy();

      // Verify automatic updates / update-selector is not present
      const updateSelector = dropdown.querySelector("app-update-selector");
      expect(updateSelector).toBeNull();
      expect(
        items.some((text: string) =>
          text.includes("RDS_MENU_AUTOMATIC_UPDATES"),
        ),
      ).toBeFalse();
    });

    it("should emit optionsMenuSelect with CUSTOMIZE_UI when Customize UI is clicked", () => {
      spyOn(component.optionsMenuSelect, "emit");
      component.isOptionsMenuOpen = true;
      fixture.detectChanges();

      const customizeItem = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-item"),
      ).find((el: any) =>
        el.textContent.includes("RD_MENU_CUSTOMIZE_UI"),
      ) as HTMLElement;

      expect(customizeItem).toBeTruthy();
      customizeItem.click();

      expect(component.optionsMenuSelect.emit).toHaveBeenCalledWith(
        "CUSTOMIZE_UI",
      );
      expect(component.isOptionsMenuOpen).toBeFalse();
    });

    it("should emit languageSelected when language is selected", () => {
      spyOn(component.languageSelected, "emit");
      component.isOptionsMenuOpen = true;

      component.onLanguageSelected();

      expect(component.languageSelected.emit).toHaveBeenCalled();
      expect(component.isOptionsMenuOpen).toBeFalse();
    });
  });

  describe("Menu Order", () => {
    it("should render top-level menu buttons in order: FILE, RACE DIRECTOR, MANAGE, OPTIONS, WINDOWS, HELP", () => {
      fixture.detectChanges();
      const menuButtons = Array.from(
        fixture.nativeElement.querySelectorAll(".menu-button-top"),
      ).map((btn: any) => btn.textContent.trim());

      expect(menuButtons).toEqual([
        "RD_MENU_FILE",
        "RD_MENU_RACE_DIRECTOR",
        "RD_MENU_MANAGE",
        "RD_MENU_OPTIONS",
        "RD_MENU_WINDOWS",
        "RD_MENU_HELP",
      ]);
    });
  });

  describe("RC AI Branding", () => {
    it("should render RaceCoordinator AI branding on the menu bar", () => {
      fixture.detectChanges();
      const brandingEl = fixture.nativeElement.querySelector(
        '[data-testid="raceday-menu-bar-branding"]',
      );
      expect(brandingEl).toBeTruthy();
      expect(brandingEl.textContent.trim()).toMatch(
        /RaceCoordinator AI|GEN_APP_BRANDING/,
      );
      expect(brandingEl.classList.contains("rc-ai-branding")).toBeTrue();
    });

    it("should open help center and close open menus when branding is clicked", () => {
      component.isFileMenuOpen = true;
      component.isMenuOpen = true;
      component.isOptionsMenuOpen = true;
      component.isHelpMenuOpen = true;

      component.onBrandingClick();

      expect(mockHelpLinkService.openHelp).toHaveBeenCalledWith("");
      expect(component.isFileMenuOpen).toBeFalse();
      expect(component.isMenuOpen).toBeFalse();
      expect(component.isOptionsMenuOpen).toBeFalse();
      expect(component.isHelpMenuOpen).toBeFalse();
    });

    it("should handle Enter and Space keydown events to trigger onBrandingClick", () => {
      spyOn(component, "onBrandingClick");

      const enterEvent = new KeyboardEvent("keydown", {
        key: "Enter",
        cancelable: true,
      });
      spyOn(enterEvent, "preventDefault");
      component.onBrandingKeyDown(enterEvent);
      expect(enterEvent.preventDefault).toHaveBeenCalled();
      expect(component.onBrandingClick).toHaveBeenCalledTimes(1);

      const spaceEvent = new KeyboardEvent("keydown", {
        key: " ",
        cancelable: true,
      });
      spyOn(spaceEvent, "preventDefault");
      component.onBrandingKeyDown(spaceEvent);
      expect(spaceEvent.preventDefault).toHaveBeenCalled();
      expect(component.onBrandingClick).toHaveBeenCalledTimes(2);

      const otherEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        cancelable: true,
      });
      spyOn(otherEvent, "preventDefault");
      component.onBrandingKeyDown(otherEvent);
      expect(otherEvent.preventDefault).not.toHaveBeenCalled();
      expect(component.onBrandingClick).toHaveBeenCalledTimes(2);
    });

    it("should trigger onBrandingClick when branding element is clicked in DOM", () => {
      spyOn(component, "onBrandingClick");
      fixture.detectChanges();
      const brandingEl = fixture.nativeElement.querySelector(
        '[data-testid="raceday-menu-bar-branding"]',
      );
      brandingEl.click();
      expect(component.onBrandingClick).toHaveBeenCalled();
    });

    it("should return false for hasOpenMenu when no menu is open", () => {
      expect(component.hasOpenMenu).toBeFalse();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.classList.contains("has-open-menu"),
      ).toBeFalse();
    });

    it("should return true for hasOpenMenu and apply has-open-menu class when a menu is open", () => {
      component.isFileMenuOpen = true;
      expect(component.hasOpenMenu).toBeTrue();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.classList.contains("has-open-menu"),
      ).toBeTrue();

      component.isFileMenuOpen = false;
      component.isMenuOpen = true;
      expect(component.hasOpenMenu).toBeTrue();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.classList.contains("has-open-menu"),
      ).toBeTrue();

      component.isMenuOpen = false;
      component.isManageMenuOpen = true;
      expect(component.hasOpenMenu).toBeTrue();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.classList.contains("has-open-menu"),
      ).toBeTrue();

      component.isManageMenuOpen = false;
      component.isOptionsMenuOpen = true;
      expect(component.hasOpenMenu).toBeTrue();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.classList.contains("has-open-menu"),
      ).toBeTrue();
    });

    it("should switch active menu onMenuItemHover when a menu is already open", () => {
      component.isFileMenuOpen = true;

      component.onMenuItemHover("manage");
      expect(component.isFileMenuOpen).toBeFalse();
      expect(component.isManageMenuOpen).toBeTrue();

      component.onMenuItemHover("options");
      expect(component.isManageMenuOpen).toBeFalse();
      expect(component.isOptionsMenuOpen).toBeTrue();

      component.onMenuItemHover("windows");
      expect(component.isOptionsMenuOpen).toBeFalse();
      expect(component.isWindowsMenuOpen).toBeTrue();
    });
  });

  describe("Hardware Alert Badge", () => {
    it("should not render hardware alert badge when count is 0", () => {
      fixture.detectChanges();
      const badge = fixture.nativeElement.querySelector(
        '[data-testid="raceday-menu-hardware-alert-badge"]',
      );
      expect(badge).toBeFalsy();
    });

    it("should render hardware alert badge when count > 0 and emit hardwareAlertClick when clicked", () => {
      hardwareAlertSubject.next({
        occurrenceCount: 3,
        titleKey: "ALERT_BROWNOUT_TITLE",
      });
      fixture = TestBed.createComponent(RacedayMenuBarComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector(
        '[data-testid="raceday-menu-hardware-alert-badge"]',
      );
      expect(badge).toBeTruthy();

      const countEl = badge.querySelector(".alert-badge-count");
      expect(countEl?.textContent?.trim()).toBe("3");

      spyOn(component.hardwareAlertClick, "emit");
      badge.click();
      expect(component.hardwareAlertClick.emit).toHaveBeenCalled();
    });
  });

  describe("Unified text styling and vertical alignment", () => {
    it("applies PartTextStyle and horizontal/vertical offset CSS variables from widget input", () => {
      fixture.componentRef.setInput("widget", {
        id: "menu-1",
        widgetType: "menu-bar",
        x: 0,
        y: 0,
        width: 800,
        height: 40,
        zIndex: 1,
        fontWeight: "bold",
        fontStyle: "italic",
        letterSpacing: 2,
        textTransform: "uppercase",
        horizontalOffset: 6,
        verticalAlignment: "bottom",
        verticalOffset: -3,
      } as any);
      fixture.detectChanges();

      const bar = fixture.nativeElement.querySelector(
        ".menu-bar",
      ) as HTMLElement;
      expect(bar.style.fontWeight).toBe("bold");
      expect(bar.style.fontStyle).toBe("italic");
      expect(bar.style.letterSpacing).toBe("2px");
      expect(bar.style.textTransform).toBe("uppercase");
      expect(bar.style.alignItems).toBe("flex-end");
      expect(bar.style.getPropertyValue("--menu-h-offset")).toBe("6px");
      expect(bar.style.getPropertyValue("--menu-v-offset")).toBe("-3px");
    });
  });

  describe("Customizable menu options", () => {
    const getButtonTexts = (): string[] =>
      Array.from(
        fixture.nativeElement.querySelectorAll(
          ".menu-button-top",
        ) as NodeListOf<HTMLElement>,
      ).map((el) => el.textContent?.trim() || "");

    it("shows all six menu options by default when widget or customSettings are omitted", () => {
      expect(getButtonTexts()).toEqual([
        "RD_MENU_FILE",
        "RD_MENU_RACE_DIRECTOR",
        "RD_MENU_MANAGE",
        "RD_MENU_OPTIONS",
        "RD_MENU_WINDOWS",
        "RD_MENU_HELP",
      ]);

      fixture.componentRef.setInput("widget", {
        id: "menu-1",
        widgetType: "menu-bar",
        x: 0,
        y: 0,
        width: 800,
        height: 40,
        zIndex: 1,
        customSettings: {},
      } as any);
      fixture.detectChanges();

      expect(getButtonTexts()).toEqual([
        "RD_MENU_FILE",
        "RD_MENU_RACE_DIRECTOR",
        "RD_MENU_MANAGE",
        "RD_MENU_OPTIONS",
        "RD_MENU_WINDOWS",
        "RD_MENU_HELP",
      ]);
    });

    it("hides individual optional menu buttons when disabled and always keeps Help visible", () => {
      const cases: [string, string][] = [
        ["showFile", "RD_MENU_FILE"],
        ["showRaceDirector", "RD_MENU_RACE_DIRECTOR"],
        ["showManage", "RD_MENU_MANAGE"],
        ["showOptions", "RD_MENU_OPTIONS"],
        ["showWindows", "RD_MENU_WINDOWS"],
      ];

      for (const [key, label] of cases) {
        fixture.componentRef.setInput("widget", {
          id: "menu-1",
          widgetType: "menu-bar",
          x: 0,
          y: 0,
          width: 800,
          height: 40,
          zIndex: 1,
          customSettings: { [key]: false },
        } as any);
        fixture.detectChanges();

        const texts = getButtonTexts();
        expect(texts).not.toContain(label);
        expect(texts).toContain("RD_MENU_HELP");
        expect(texts.length).toBe(5);
      }
    });

    it("keeps Help visible when all optional menus are disabled and blocks opening hidden menus", () => {
      fixture.componentRef.setInput("widget", {
        id: "menu-1",
        widgetType: "menu-bar",
        x: 0,
        y: 0,
        width: 400,
        height: 40,
        zIndex: 1,
        customSettings: {
          showFile: false,
          showRaceDirector: false,
          showManage: false,
          showOptions: false,
          showWindows: false,
        },
      } as any);
      fixture.detectChanges();

      expect(getButtonTexts()).toEqual(["RD_MENU_HELP"]);

      component.toggleFileMenu();
      component.toggleMenu();
      component.toggleManageMenu();
      component.toggleOptionsMenu();
      component.toggleWindowsMenu();
      expect(component.hasOpenMenu).toBeFalse();

      component.toggleHelpMenu();
      expect(component.isHelpMenuOpen).toBeTrue();
      component.onMenuItemHover("file");
      expect(component.isFileMenuOpen).toBeFalse();
      component.onMenuItemHover("race");
      expect(component.isMenuOpen).toBeFalse();
      component.onMenuItemHover("manage");
      expect(component.isManageMenuOpen).toBeFalse();
      component.onMenuItemHover("options");
      expect(component.isOptionsMenuOpen).toBeFalse();
      component.onMenuItemHover("windows");
      expect(component.isWindowsMenuOpen).toBeFalse();
    });
  });

  describe("Border glow option", () => {
    it("shows border glow by default when widget or borderGlow setting is omitted", () => {
      const menuBar = fixture.nativeElement.querySelector(
        ".menu-bar",
      ) as HTMLElement;
      expect(component.showBorderGlow).toBeTrue();
      expect(menuBar.classList.contains("no-border-glow")).toBeFalse();

      fixture.componentRef.setInput("widget", {
        id: "menu-1",
        widgetType: "menu-bar",
        x: 0,
        y: 0,
        width: 800,
        height: 40,
        zIndex: 1,
        customSettings: {},
      } as any);
      fixture.detectChanges();

      expect(component.showBorderGlow).toBeTrue();
      expect(menuBar.classList.contains("no-border-glow")).toBeFalse();
    });

    it("removes the border glow class and box-shadow when borderGlow is false and restores it when true", () => {
      const menuBar = fixture.nativeElement.querySelector(
        ".menu-bar",
      ) as HTMLElement;

      fixture.componentRef.setInput("widget", {
        id: "menu-1",
        widgetType: "menu-bar",
        x: 0,
        y: 0,
        width: 800,
        height: 40,
        zIndex: 1,
        customSettings: { borderGlow: false },
      } as any);
      fixture.detectChanges();

      expect(component.showBorderGlow).toBeFalse();
      expect(menuBar.classList.contains("no-border-glow")).toBeTrue();
      expect(getComputedStyle(menuBar).boxShadow).toBe("none");

      fixture.componentRef.setInput("widget", {
        id: "menu-1",
        widgetType: "menu-bar",
        x: 0,
        y: 0,
        width: 800,
        height: 40,
        zIndex: 1,
        customSettings: { borderGlow: true },
      } as any);
      fixture.detectChanges();

      expect(component.showBorderGlow).toBeTrue();
      expect(menuBar.classList.contains("no-border-glow")).toBeFalse();
      expect(getComputedStyle(menuBar).boxShadow).not.toBe("none");
    });
  });
});
