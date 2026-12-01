import { TranslationService } from "@app/services/translation.service";

import {
  RaceCardsControllerHost,
  RaceEditorCards,
  RaceEditorCardsHelper,
} from "./race-editor-cards.helper";
import { RaceEditorUiHelper } from "./race-editor-ui.helper";

describe("RaceEditorCardsHelper", () => {
  it("shows analog and digital fuel as on only on the matching track", () => {
    const race = {
      fuel_options: { enabled: true },
      digital_fuel_options: { enabled: true },
    };
    expect(RaceEditorCardsHelper.featureEnabled(race, false)).toEqual(
      jasmine.objectContaining({ analogFuel: true, digitalFuel: false }),
    );
    expect(RaceEditorCardsHelper.featureEnabled(race, true)).toEqual(
      jasmine.objectContaining({ analogFuel: false, digitalFuel: true }),
    );
  });

  it("switches a feature, unless the race has no options for it", () => {
    const race: any = { group_options: { enabled: false } };
    expect(RaceEditorCardsHelper.setFeatureEnabled(race, "groups", true)).toBeTrue();
    expect(race.group_options.enabled).toBeTrue();
    expect(RaceEditorCardsHelper.setFeatureEnabled(race, "cnl", true)).toBeFalse();
  });

  it("keeps the same object while the values don't change", () => {
    const first = { a: true };
    expect(RaceEditorCardsHelper.keepIfSame(first, { a: true })).toBe(first);
    const next = { a: false };
    expect(RaceEditorCardsHelper.keepIfSame(first, next)).toBe(next);
    expect(RaceEditorCardsHelper.keepIfSame(undefined, next)).toBe(next);
  });

  it("keeps the driver count between 1 and 100", () => {
    expect(RaceEditorCardsHelper.stepDriverCount(1, -1)).toBe(1);
    expect(RaceEditorCardsHelper.stepDriverCount(4, 1)).toBe(5);
    expect(RaceEditorCardsHelper.stepDriverCount(100, 1)).toBe(100);
  });

  it("maps the features to the menu's sections", () => {
    const states = RaceEditorCardsHelper.navItemStates({
      groups: true,
      cnl: false,
      analogFuel: true,
      digitalFuel: false,
      techFlags: false,
    });
    expect(states["group-section"]).toBeTrue();
    expect(states["crash-and-learn-section"]).toBeFalse();
    expect(Object.keys(states).length).toBe(5);
  });
});

describe("RaceEditorCards", () => {
  const ts = {
    translate: (k: string, p?: Record<string, unknown>) =>
      p ? `${k}(${Object.values(p).join(",")})` : k,
  } as unknown as TranslationService;

  const host = (): RaceCardsControllerHost => ({
    editingRace: { group_options: { enabled: false } },
    tracks: [],
    themes: [],
    generatedHeats: [{}, {}],
    hasDigitalFuel: false,
    translationService: ts,
    getThemeDisplayNameKey: () => "",
    isEditMode: true,
    driverCount: 4,
    captureState: jasmine.createSpy("captureState"),
    onDriverCountChange: jasmine.createSpy("onDriverCountChange"),
    openSection: jasmine.createSpy("openSection"),
  });

  it("switches a feature and records the change, only while editing", () => {
    const h = host();
    const cards = new RaceEditorCards(h);
    cards.setFeatureEnabled("groups", true);
    expect(h.editingRace.group_options.enabled).toBeTrue();
    expect(h.captureState).toHaveBeenCalledTimes(1);
    h.isEditMode = false;
    cards.setFeatureEnabled("groups", false);
    expect(h.editingRace.group_options.enabled).toBeTrue();
  });

  it("sums up the heat preview and steps the driver count", () => {
    const h = host();
    const cards = new RaceEditorCards(h);
    expect(cards.heatPreviewSummary).toBe("RE_SUM_HEATS(2) · RE_SUM_DRIVERS(4)");
    cards.stepDriverCount(1);
    expect(h.driverCount).toBe(5);
    expect(h.onDriverCountChange).toHaveBeenCalled();
  });

  it("remembers the folded heat preview and menu", () => {
    spyOn(RaceEditorUiHelper, "saveFolded");
    const cards = new RaceEditorCards(host());
    cards.heatListCollapsed = true;
    expect(cards.heatListCollapsed).toBeTrue();
    cards.onNavCollapsedChange(true);
    expect(RaceEditorUiHelper.saveFolded).toHaveBeenCalledWith(
      "heat_preview",
      true,
    );
    expect(RaceEditorUiHelper.saveFolded).toHaveBeenCalledWith("nav", true);
  });
});
