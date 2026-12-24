import { TestBed } from "@angular/core/testing";
import { ActivatedRouteSnapshot } from "@angular/router";

import { racedayTitleResolver, routes } from "./app.routes";
import { CarEditorComponent } from "./components/car-editor/car-editor.component";
import { UIEditorComponent } from "./components/ui-editor/ui-editor.component";
import { CustomUiService } from "./services/custom-ui.service";
import { TranslationService } from "./services/translation.service";

describe("app.routes and racedayTitleResolver", () => {
  let mockCustomUiService: any;
  let mockTranslationService: any;

  beforeEach(() => {
    mockCustomUiService = {
      getCustomUI: jasmine.createSpy("getCustomUI").and.returnValue(undefined),
    };

    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((key: string) => {
        if (key === "UE_LABEL_DEFAULT_RACEDAY_UI") return "Race Day (RC2)";
        if (key === "UE_LABEL_DEFAULT_PRACTICE_UI") return "Practice (RC2)";
        if (key === "UE_LABEL_DEFAULT_FUEL_UI") return "Fuel (RC2)";
        return key;
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: CustomUiService, useValue: mockCustomUiService },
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

  it("guards the Slotcar editor like the other editors", async () => {
    const carRoute = routes.find((r) => r.path === "car-editor");
    const teamRoute = routes.find((r) => r.path === "team-editor");

    expect(await carRoute?.loadComponent?.()).toBe(CarEditorComponent);
    expect(carRoute?.canActivate).toEqual(teamRoute?.canActivate);
    expect(carRoute?.canDeactivate).toEqual(teamRoute?.canDeactivate);
    expect(carRoute?.runGuardsAndResolvers).toBe("always");
  });

  it("should return Raceday when layoutId and windowRole are absent", () => {
    const route = { queryParams: {} } as unknown as ActivatedRouteSnapshot;
    const title = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(route, {} as any),
    );
    expect(title).toBe("Raceday");
  });

  it("should prefer windowTitle, windowRole, and layoutId", () => {
    const roleRoute = {
      data: { windowRole: "heat-results" },
      queryParams: {},
    } as unknown as ActivatedRouteSnapshot;
    const roleTitle = TestBed.runInInjectionContext(() =>
      racedayTitleResolver(roleRoute, {} as any),
    );
    expect(roleTitle).toBe("Heat Results");

    const predRoute = {
      data: { windowRole: "prediction-results" },
      queryParams: {},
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

  it("should configure ui-editor route correctly", async () => {
    const uiEditorRoute = routes.find((r) => r.path === "ui-editor");
    expect(uiEditorRoute).toBeDefined();
    expect(await uiEditorRoute?.loadComponent?.()).toBe(UIEditorComponent);
    expect(uiEditorRoute?.title).toBe("UI Editor");
    expect(uiEditorRoute?.data?.["animation"]).toBe("UIEditorPage");
    expect(uiEditorRoute?.runGuardsAndResolvers).toBe("always");
  });
});
