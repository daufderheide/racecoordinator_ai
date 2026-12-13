import { TestBed } from "@angular/core/testing";
import { ActivatedRouteSnapshot } from "@angular/router";

import { racedayTitleResolver, routes } from "./app.routes";
import { CarEditorComponent } from "./components/car-editor/car-editor.component";
import { CustomUiService } from "./services/custom-ui.service";
import { ThemeService } from "./services/theme.service";
import { TranslationService } from "./services/translation.service";

describe("app.routes and racedayTitleResolver", () => {
  let mockCustomUiService: any;
  let mockThemeService: any;
  let mockTranslationService: any;

  beforeEach(() => {
    mockCustomUiService = {
      getCustomUI: jasmine.createSpy("getCustomUI").and.returnValue(undefined),
    };
    mockThemeService = {
      getActiveTheme: jasmine.createSpy("getActiveTheme").and.returnValue(null),
      getThemes: jasmine.createSpy("getThemes").and.returnValue([]),
    };

    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((key: string) => {
        if (key === "UE_LABEL_DEFAULT_THEME") return "RC AI";
        if (key === "UE_LABEL_PRACTICE_THEME") return "RC AI (Practice)";
        if (key === "UE_LABEL_FUEL_THEME") return "RC AI (Fuel)";
        return key;
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: CustomUiService, useValue: mockCustomUiService },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    });
  });

  it("should define raceday routes with racedayTitleResolver", () => {
    const racedayRoute = routes.find((r) => r.path === "raceday");
    const defaultRacedayRoute = routes.find(
      (r) => r.path === "default-raceday",
    );

    expect(racedayRoute?.title).toBe(racedayTitleResolver);
    expect(defaultRacedayRoute?.title).toBe(racedayTitleResolver);
  });

  it("guards the Slotcar editor like the other editors", () => {
    const carRoute = routes.find((r) => r.path === "car-editor");
    const teamRoute = routes.find((r) => r.path === "team-editor");

    expect(carRoute?.component).toBe(CarEditorComponent);
    expect(carRoute?.canActivate).toEqual(teamRoute?.canActivate);
    expect(carRoute?.canDeactivate).toEqual(teamRoute?.canDeactivate);
    expect(carRoute?.runGuardsAndResolvers).toBe("always");
  });

  it("should return Raceday when themeId query param is absent", () => {
    const route = { queryParams: {} } as unknown as ActivatedRouteSnapshot;
    const title = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(route, {} as any),
    );
    expect(title).toBe("Raceday");
  });

  it("should return custom theme name when theme is found in themeService", () => {
    mockThemeService.getActiveTheme.and.returnValue({
      entity_id: "t_custom",
      name: "Custom Grand Prix",
    });

    const route = {
      queryParams: { themeId: "t_custom" },
    } as unknown as ActivatedRouteSnapshot;
    const title = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(route, {} as any),
    );
    expect(title).toBe("Custom Grand Prix");
  });

  it("should return localized title for practice theme", () => {
    const route = {
      queryParams: { themeId: "practice_theme_rc_ai" },
    } as unknown as ActivatedRouteSnapshot;
    const title = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(route, {} as any),
    );
    expect(title).toBe("RC AI (Practice)");
  });

  it("should return localized title for fuel theme", () => {
    const route = {
      queryParams: { themeId: "default_fuel_theme_rc_ai" },
    } as unknown as ActivatedRouteSnapshot;
    const title = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(route, {} as any),
    );
    expect(title).toBe("RC AI (Fuel)");
  });

  it("should return localized title for default classic theme", () => {
    const route = {
      queryParams: { themeId: "default_classic_rc_ai" },
    } as unknown as ActivatedRouteSnapshot;
    const title = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(route, {} as any),
    );
    expect(title).toBe("RC AI");
  });

  it("should prefer windowTitle, windowRole, and layoutId over inherited themeId", () => {
    mockThemeService.getActiveTheme.and.returnValue({
      entity_id: "default_classic_rc_ai",
      name: "RC AI",
    });
    const roleRoute = {
      data: { windowRole: "heat-results" },
      queryParams: { themeId: "default_classic_rc_ai" },
    } as unknown as ActivatedRouteSnapshot;
    const roleTitle = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(roleRoute, {} as any),
    );
    expect(roleTitle).toBe("Heat Results");

    const predRoute = {
      data: { windowRole: "prediction-results" },
      queryParams: { themeId: "default_classic_rc_ai" },
    } as unknown as ActivatedRouteSnapshot;
    const predTitle = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(predRoute, {} as any),
    );
    expect(predTitle).toBe("Predictions & Odds");

    mockCustomUiService.getCustomUI.and.returnValue({
      entity_id: "ui_pit_wall",
      name: "Pit Wall Board",
    });
    const layoutRoute = {
      queryParams: {
        layoutId: "ui_pit_wall",
        themeId: "default_classic_rc_ai",
      },
    } as unknown as ActivatedRouteSnapshot;
    const layoutTitle = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(layoutRoute, {} as any),
    );
    expect(layoutTitle).toBe("Pit Wall Board");

    const explicitTitleRoute = {
      data: { windowRole: "heat-results" },
      queryParams: {
        layoutId: "ui_pit_wall",
        themeId: "default_classic_rc_ai",
        windowTitle: "My Custom Window",
      },
    } as unknown as ActivatedRouteSnapshot;
    const explicitTitle = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(explicitTitleRoute, {} as any),
    );
    expect(explicitTitle).toBe("My Custom Window");
  });

  it("should configure layout-editor and layout-manager routes correctly", () => {
    const layoutEditorRoute = routes.find((r) => r.path === "layout-editor");
    expect(layoutEditorRoute).toBeDefined();
    expect(layoutEditorRoute?.title).toBe("Layout Editor");
    expect(layoutEditorRoute?.data?.["animation"]).toBe("LayoutEditorPage");

    const layoutManagerRoute = routes.find((r) => r.path === "layout-manager");
    expect(layoutManagerRoute).toBeDefined();
    expect(layoutManagerRoute?.redirectTo).toBe("layout-editor");
  });

  it("should configure theme-editor and theme-manager routes correctly", () => {
    const themeEditorRoute = routes.find((r) => r.path === "theme-editor");
    expect(themeEditorRoute).toBeDefined();
    expect(themeEditorRoute?.title).toBe("Theme Editor");
    expect(themeEditorRoute?.data?.["animation"]).toBe("ThemeEditorPage");

    const themeManagerRoute = routes.find((r) => r.path === "theme-manager");
    expect(themeManagerRoute).toBeDefined();
    expect(themeManagerRoute?.redirectTo).toBe("theme-editor");
  });
});
