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

  it("should default to DEFAULT_WINDOWS_MENU_ITEMS when unconfigured", () => {
    fixture.componentRef.setInput("settings", {});
    fixture.detectChanges();
    expect(component.items.length).toBe(DEFAULT_WINDOWS_MENU_ITEMS.length);
  });

  it("should add, rename, reorder, toggle visibility, and reset window items", () => {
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

    component.selectedThemeToAdd = "heat_results_theme_rc_ai";
    component.addThemeItem();
    expect(settings["windowsMenuItems"].length).toBe(
      DEFAULT_WINDOWS_MENU_ITEMS.length + 1,
    );
    const addedIndex = settings["windowsMenuItems"].length - 1;
    expect(settings["windowsMenuItems"][addedIndex].kind).toBe("theme");
    expect(settings["windowsMenuItems"][addedIndex].themeId).toBe(
      "heat_results_theme_rc_ai",
    );

    component.updateLabel(addedIndex, "Live Heat Replay");
    expect(settings["windowsMenuItems"][addedIndex].label).toBe(
      "Live Heat Replay",
    );

    component.toggleVisible(0);
    expect(settings["windowsMenuItems"][0].visible).toBeFalse();

    component.moveItem(addedIndex, -1);
    expect(settings["windowsMenuItems"][addedIndex - 1].kind).toBe("theme");

    component.removeItem(addedIndex - 1);
    expect(settings["windowsMenuItems"].length).toBe(
      DEFAULT_WINDOWS_MENU_ITEMS.length,
    );

    component.resetToDefaults();
    expect(settings["windowsMenuItems"]).toBeUndefined();
    expect(notifySpy).toHaveBeenCalled();
  });
});
