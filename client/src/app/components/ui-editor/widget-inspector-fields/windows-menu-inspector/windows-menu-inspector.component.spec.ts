import { ComponentFixture, TestBed } from "@angular/core/testing";
import { DEFAULT_WINDOWS_MENU_ITEMS } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { CustomUiService } from "@app/services/custom-ui.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";

import { WindowsMenuInspectorComponent } from "./windows-menu-inspector.component";

describe("WindowsMenuInspectorComponent", () => {
  let component: WindowsMenuInspectorComponent;
  let fixture: ComponentFixture<WindowsMenuInspectorComponent>;
  let mockCustomUiService: any;
  let mockThemeService: any;
  let mockTranslationService: any;

  beforeEach(async () => {
    mockCustomUiService = {
      getCustomUIs: jasmine.createSpy("getCustomUIs").and.returnValue([
        {
          entity_id: "default_ui_layout_rc_ai",
          name: "RC AI",
          is_default: true,
        },
        {
          entity_id: "driver_station_ui_layout_rc_ai",
          name: "RC AI (Driver Station)",
          is_default: true,
        },
        {
          entity_id: "heat_results_ui_layout_rc_ai",
          name: "RC AI (Heat Results)",
          is_default: true,
        },
        {
          entity_id: "race_results_ui_layout_rc_ai",
          name: "RC AI (Race Results)",
          is_default: true,
        },
        {
          entity_id: "season_results_ui_layout_rc_ai",
          name: "RC AI (Season Results)",
          is_default: true,
        },
        {
          entity_id: "prediction_results_ui_layout_rc_ai",
          name: "RC AI (Prediction Results)",
          is_default: true,
        },
        {
          entity_id: "elo_rankings_ui_layout_rc_ai",
          name: "RC AI (ELO Rankings)",
          is_default: true,
        },
        {
          entity_id: "driver_results_ui_layout_rc_ai",
          name: "RC AI (Driver Results)",
          is_default: true,
        },
        {
          entity_id: "custom_pit_wall_layout",
          name: "Pit Wall Board",
          is_default: false,
        },
      ]),
    };
    mockThemeService = {
      getThemes: jasmine.createSpy("getThemes").and.returnValue([
        {
          entity_id: "default_classic_rc_ai",
          name: "RC AI",
          is_default: true,
        },
      ]),
    };
    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((k: string) => k),
    };

    await TestBed.configureTestingModule({
      imports: [WindowsMenuInspectorComponent, TranslatePipe],
      providers: [
        { provide: CustomUiService, useValue: mockCustomUiService },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WindowsMenuInspectorComponent);
    component = fixture.componentInstance;
  });

  it("should default to DEFAULT_WINDOWS_MENU_ITEMS (including separators) when unconfigured and render no visibility toggle", () => {
    fixture.componentRef.setInput("settings", {});
    fixture.detectChanges();
    expect(component.items.length).toBe(DEFAULT_WINDOWS_MENU_ITEMS.length);
    const icons = Array.from(
      fixture.nativeElement.querySelectorAll(".material-icons"),
    ).map((el: any) => el.textContent.trim());
    expect(icons).not.toContain("visibility");
    expect(icons).not.toContain("visibility_off");
    expect(
      fixture.nativeElement.querySelectorAll(".windows-menu-separator-preview")
        .length,
    ).toBe(2);
  });

  it("should add, rename, reorder, remove any builtin/layout/separator item, and reset window items", () => {
    const settings: Record<string, any> = {};
    const widget: any = {
      id: "menu",
      widgetType: "menu-bar",
      customSettings: settings,
    };
    const notifySpy = jasmine.createSpy("notify");

    fixture.componentRef.setInput("settings", settings);
    fixture.componentRef.setInput("widget", widget);
    fixture.componentRef.setInput("notify", notifySpy);
    fixture.detectChanges();

    component.selectedItemToAdd = "layout:custom_pit_wall_layout";
    component.addItem();
    expect(settings["windowsMenuItems"].length).toBe(
      DEFAULT_WINDOWS_MENU_ITEMS.length + 1,
    );
    const layoutIdx = settings["windowsMenuItems"].length - 1;
    expect(settings["windowsMenuItems"][layoutIdx].kind).toBe("layout");
    expect(settings["windowsMenuItems"][layoutIdx].layoutId).toBe(
      "custom_pit_wall_layout",
    );
    expect(
      component.getDefaultLabelKey(settings["windowsMenuItems"][layoutIdx]),
    ).toBe("Pit Wall Board");

    component.selectedItemToAdd = "builtin:RACE_RESULTS";
    component.addItem();
    const builtinIdx = settings["windowsMenuItems"].length - 1;
    expect(settings["windowsMenuItems"][builtinIdx].kind).toBe("builtin");
    expect(settings["windowsMenuItems"][builtinIdx].action).toBe(
      "RACE_RESULTS",
    );

    component.selectedItemToAdd = "separator";
    component.addItem();
    const sepIdx = settings["windowsMenuItems"].length - 1;
    expect(settings["windowsMenuItems"][sepIdx].kind).toBe("separator");

    component.updateLabel(layoutIdx, "Live Pit Board");
    expect(settings["windowsMenuItems"][layoutIdx].label).toBe(
      "Live Pit Board",
    );
    // Separators do not store labels
    component.updateLabel(sepIdx, "Ignored");
    expect(settings["windowsMenuItems"][sepIdx].label).toBeUndefined();

    component.moveItem(sepIdx, -1);
    expect(settings["windowsMenuItems"][sepIdx - 1].kind).toBe("separator");

    // Any item type (separator, builtin, theme) can be removed
    const beforeRemoveCount = settings["windowsMenuItems"].length;
    component.removeItem(0); // built-in HEAT_RESULTS
    expect(settings["windowsMenuItems"].length).toBe(beforeRemoveCount - 1);
    expect(settings["windowsMenuItems"][0].action).toBe("RACE_RESULTS");

    // Removing every remaining item preserves an explicit empty list instead of reverting to defaults
    while (component.items.length > 0) {
      component.removeItem(0);
    }
    expect(settings["windowsMenuItems"]).toEqual([]);
    expect(component.items).toEqual([]);

    component.resetToDefaults();
    expect(settings["windowsMenuItems"]).toBeUndefined();
    expect(component.items.length).toBe(DEFAULT_WINDOWS_MENU_ITEMS.length);
    expect(notifySpy).toHaveBeenCalled();
  });

  it("should exclude built-in secondary window factory layouts from availableLayouts and omit Layout prefix", () => {
    fixture.componentRef.setInput("settings", {});
    fixture.detectChanges();

    expect(component.availableLayouts.map((ui) => ui.entity_id)).toEqual([
      "custom_pit_wall_layout",
      "default_ui_layout_rc_ai",
    ]);

    const optionsText = Array.from(
      fixture.nativeElement.querySelectorAll("app-custom-option"),
    ).map((el: any) => el.textContent.trim());
    expect(optionsText).toContain("Pit Wall Board");
    expect(optionsText).toContain("UE_LABEL_DEFAULT_RACEDAY_UI");
    expect(
      optionsText.some((text: string) =>
        text.includes("UE_INSPECTOR_WINDOWS_MENU_LAYOUT_OPTION"),
      ),
    ).toBeFalse();
  });
});
