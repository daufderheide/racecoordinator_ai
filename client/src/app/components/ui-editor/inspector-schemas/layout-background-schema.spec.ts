import { ComponentFixture, TestBed } from "@angular/core/testing";
import {
  allFields,
  isFieldChanged,
  isFieldVisible,
  registryDefaults,
  resetFieldWhereStored,
} from "@app/components/ui-editor/inspector-kit/inspector-schema";
import { KitBackgroundPatternSelectComponent } from "@app/components/ui-editor/inspector-kit/kit-background-pattern-select.component";
import { KitBackgroundPresetsComponent } from "@app/components/ui-editor/inspector-kit/kit-background-presets.component";
import { TranslationService } from "@app/services/translation.service";
import { mockTranslationService } from "@app/testing/unit-test-mocks";
import { LAYOUT_BACKGROUND_PRESETS } from "@app/utils/layout-background.utils";

import {
  applyPresetToFormSettings,
  formSettingsToLayoutBackground,
  layoutBackgroundToFormSettings,
} from "./layout-background-mapper";
import { LAYOUT_BACKGROUND_SCHEMA } from "./layout-background-schema";

describe("layout-background schema & mapper", () => {
  it("maps empty config to defaults and back to undefined", () => {
    const form = layoutBackgroundToFormSettings(undefined);
    expect(form["mode"]).toBe("default");
    expect(form["effectPattern"]).toBe("none");
    expect(formSettingsToLayoutBackground(form)).toBeUndefined();
  });

  it("round-trips solid, gradient, image, tint, and effects cleanly", () => {
    const src = {
      mode: "image" as const,
      color: "#112233",
      opacity: 80,
      imageUrl: "assets/uploads/track.png",
      imageFit: "contain" as const,
      imagePosition: "top",
      imageOpacity: 75,
      tintColor: "#ef4444",
      tintOpacity: 40,
      blendMode: "multiply" as const,
      letterboxScope: "canvas" as const,
      effects: {
        blur: 8,
        brightness: 90,
        contrast: 110,
        saturation: 120,
        vignetteIntensity: 55,
        vignetteColor: "#000000",
        pattern: "carbon" as const,
        patternOpacity: 45,
        patternScale: 130,
        glowPrimaryColor: "#38bdf8",
        glowSecondaryColor: "#a855f7",
        glowIntensity: 50,
      },
    };
    const form = layoutBackgroundToFormSettings(src);
    expect(formSettingsToLayoutBackground(form)).toEqual(src);
  });

  it("handles presets, visibility rules, change tracking, and reset", () => {
    const form = layoutBackgroundToFormSettings(undefined);
    const defaults = registryDefaults("layout-background");
    const fields = allFields(LAYOUT_BACKGROUND_SCHEMA);
    const byId = (id: string) => fields.find((f) => f.id === id)!;

    expect(isFieldVisible(byId("imageUrl"), form)).toBeFalse();
    expect(isFieldVisible(byId("effectBlur"), form)).toBeTrue();
    expect(isFieldChanged(byId("mode"), form, defaults)).toBeFalse();

    const cyber = LAYOUT_BACKGROUND_PRESETS.find((p) => p.id === "cyber-neon")!;
    applyPresetToFormSettings(form, cyber);
    expect(form["mode"]).toBe("gradient");
    expect(form["effectPattern"]).toBe("grid");
    expect(isFieldVisible(byId("gradientStartColor"), form)).toBeTrue();
    expect(isFieldChanged(byId("mode"), form, defaults)).toBeTrue();
    expect(isFieldChanged(byId("effectPattern"), form, defaults)).toBeTrue();

    resetFieldWhereStored(byId("effectPattern"), form, null, defaults);
    expect(form["effectPattern"]).toBe("none");
  });
});

describe("KitBackgroundPresetsComponent & KitBackgroundPatternSelectComponent", () => {
  beforeEach(() => {
    mockTranslationService.translate.and.callFake((k: string) => k);
  });

  it("renders presets, detects results default label, and applies preset on click", async () => {
    await TestBed.configureTestingModule({
      imports: [KitBackgroundPresetsComponent],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();
    const fixture: ComponentFixture<KitBackgroundPresetsComponent> =
      TestBed.createComponent(KitBackgroundPresetsComponent);
    const settings = layoutBackgroundToFormSettings(undefined);
    const notify = jasmine.createSpy("notify");
    fixture.componentRef.setInput("settings", settings);
    fixture.componentRef.setInput("notify", notify);
    fixture.componentRef.setInput("context", {
      widget: null,
      totalLanes: 4,
      customUi: {
        layoutJson: JSON.stringify({ purpose: "race-results", widgets: [] }),
      },
    });
    fixture.detectChanges();

    const rcBtn = fixture.nativeElement.querySelector(
      '[data-preset="rc-classic"]',
    ) as HTMLButtonElement;
    expect(rcBtn.textContent).toContain("LE_BG_PRESET_RESULTS_DEFAULT");

    const carbonBtn = fixture.nativeElement.querySelector(
      '[data-preset="carbon-pit"]',
    ) as HTMLButtonElement;
    carbonBtn.click();
    expect(settings["mode"]).toBe("gradient");
    expect(settings["effectPattern"]).toBe("carbon");
    expect(notify).toHaveBeenCalled();
  });

  it("updates effectPattern and notifies parent", async () => {
    await TestBed.configureTestingModule({
      imports: [KitBackgroundPatternSelectComponent],
      providers: [
        { provide: TranslationService, useValue: mockTranslationService },
      ],
    }).compileComponents();
    const fixture: ComponentFixture<KitBackgroundPatternSelectComponent> =
      TestBed.createComponent(KitBackgroundPatternSelectComponent);
    const settings = layoutBackgroundToFormSettings(undefined);
    const notify = jasmine.createSpy("notify");
    fixture.componentRef.setInput("settings", settings);
    fixture.componentRef.setInput("notify", notify);
    fixture.detectChanges();

    fixture.componentInstance.onPatternChange("stripes");
    expect(settings["effectPattern"]).toBe("stripes");
    expect(notify).toHaveBeenCalled();
  });
});
