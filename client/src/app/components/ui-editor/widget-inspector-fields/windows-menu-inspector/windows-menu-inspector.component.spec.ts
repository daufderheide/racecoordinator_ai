import { ComponentFixture, TestBed } from "@angular/core/testing";
import { DEFAULT_WINDOWS_MENU_ITEMS } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";

import { WindowsMenuInspectorComponent } from "./windows-menu-inspector.component";

describe("WindowsMenuInspectorComponent", () => {
  let component: WindowsMenuInspectorComponent;
  let fixture: ComponentFixture<WindowsMenuInspectorComponent>;
  let mockThemeService: any;
  let mockTranslationService: any;

  beforeEach(async () => {
    mockThemeService = {
      getThemes: jasmine.createSpy("getThemes").and.returnValue([
        {
          entity_id: "default_classic_rc_ai",
          name: "RC AI",
          is_default: true,
        },
        {
          entity_id: "heat_results_theme_rc_ai",
          name: "RC AI (Heat Results)",
          is_default: false,
        },
      ]),
    };
    mockTranslationService = {
      translate: jasmine.createSpy("translate").and.callFake((k: string) => k),
    };

    await TestBed.configureTestingModule({
      imports: [WindowsMenuInspectorComponent, TranslatePipe],
      providers: [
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
    ).toBe(3);
  });

  it("should add, rename, reorder, remove any builtin/theme/separator item, and reset window items", () => {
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

    component.selectedItemToAdd = "theme:heat_results_theme_rc_ai";
    component.addItem();
    expect(settings["windowsMenuItems"].length).toBe(
      DEFAULT_WINDOWS_MENU_ITEMS.length + 1,
    );
    const themeIdx = settings["windowsMenuItems"].length - 1;
    expect(settings["windowsMenuItems"][themeIdx].kind).toBe("theme");
    expect(settings["windowsMenuItems"][themeIdx].themeId).toBe(
      "heat_results_theme_rc_ai",
    );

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

    component.updateLabel(themeIdx, "Live Heat Replay");
    expect(settings["windowsMenuItems"][themeIdx].label).toBe(
      "Live Heat Replay",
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
});
