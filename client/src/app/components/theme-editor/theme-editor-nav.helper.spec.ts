import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import { TranslationService } from "@app/services/translation.service";

import {
  THEME_NAV_GROUPS,
  THEME_SECTIONS,
  ThemeEditorNavHelper,
  ThemeEditorNavState,
  ThemeEditorSections,
  ThemeNavHost,
  themeSlotElementId,
} from "./theme-editor-nav.helper";

describe("ThemeEditorNavHelper", () => {
  const t = {
    translate: (key: string) => `t:${key}`,
  } as unknown as TranslationService;

  function closedSections(): ThemeEditorSections {
    return {
      general: false,
      flags: false,
      countdown: false,
      fuelGauge: false,
      audio: false,
      driverAudioOverrides: false,
    };
  }

  it("puts every section in exactly one menu group", () => {
    const inGroups = THEME_NAV_GROUPS.flatMap((g) => g.items).sort();
    expect(inGroups).toEqual(THEME_SECTIONS.map((s) => s.id).sort());
  });

  it("builds the Look and Sound groups with the cards' titles", () => {
    const groups = ThemeEditorNavHelper.getNavGroups(t);
    expect(groups.map((g) => g.label)).toEqual([
      "t:THM_NAV_GROUP_LOOK",
      "t:THM_NAV_GROUP_SOUND",
    ]);
    expect(groups[0].items.map((i) => i.label)).toEqual([
      "t:THM_CARD_GENERAL",
      "t:THM_CARD_FLAGS",
      "t:THM_CARD_START_LIGHTS",
      "t:THM_CARD_FUEL",
    ]);
    expect(groups[1].items.map((i) => i.id)).toEqual([
      "theme-audio-section",
      "theme-driver-audio-section",
    ]);
  });

  it("lists the UI layout and every slot as a search option with its card as hint", () => {
    const options = ThemeEditorNavHelper.getNavOptions(t, {
      "theme-flags-section": [{ id: "f1", labelKey: "FLAG_1" }],
      "theme-audio-section": [{ id: "a1", labelKey: "SOUND_1" }],
    });
    expect(options).toEqual([
      {
        id: "theme-ui-selector",
        sectionId: "theme-general-section",
        label: "t:THM_UI_LAYOUT",
        hint: "t:THM_CARD_GENERAL",
      },
      {
        id: "f1",
        sectionId: "theme-flags-section",
        label: "t:FLAG_1",
        hint: "t:THM_CARD_FLAGS",
      },
      {
        id: "a1",
        sectionId: "theme-audio-section",
        label: "t:SOUND_1",
        hint: "t:THM_CARD_SOUNDS",
      },
    ]);
  });

  it("maps section ids to their expander keys", () => {
    expect(ThemeEditorNavHelper.sectionKeyOf("theme-fuel-section")).toBe(
      "fuelGauge",
    );
    expect(ThemeEditorNavHelper.sectionKeyOf("nope")).toBeUndefined();
  });

  it("makes element ids from slot names", () => {
    expect(themeSlotElementId("flag.racing_yellow")).toBe(
      "theme-slot-flag-racing-yellow",
    );
    expect(themeSlotElementId("lamp.red.dim")).toBe("theme-slot-lamp-red-dim");
  });

  it("asks the shared scroll helper for the section in view", () => {
    const spy = spyOn(EditorNavScroll, "sectionInView").and.returnValue(
      "theme-flags-section",
    );
    const el = document.createElement("div");
    expect(ThemeEditorNavHelper.sectionInView(el)).toBe("theme-flags-section");
    expect(spy).toHaveBeenCalledWith(el, ThemeEditorNavHelper.sectionIds());
  });

  it("opens a closed section and scrolls to it", () => {
    jasmine.clock().install();
    try {
      const sections = closedSections();
      const scroll = spyOn(EditorNavScroll, "scrollContainerTo");
      expect(
        ThemeEditorNavHelper.openSection("theme-countdown-section", sections),
      ).toBeTrue();
      expect(sections.countdown).toBeTrue();
      jasmine.clock().tick(1);
      expect(scroll).toHaveBeenCalled();
      expect(
        ThemeEditorNavHelper.openSection("theme-countdown-section", sections),
      ).toBeFalse();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it("opens an option's section, scrolls to the option and highlights it", () => {
    jasmine.clock().install();
    const target = document.createElement("div");
    target.id = "opt-x";
    document.body.appendChild(target);
    try {
      const sections = closedSections();
      const scroll = spyOn(EditorNavScroll, "scrollContainerTo");
      const flash = spyOn(EditorNavScroll, "flashHighlight");
      ThemeEditorNavHelper.openOption(
        { id: "opt-x", sectionId: "theme-audio-section", label: "x" },
        sections,
      );
      expect(sections.audio).toBeTrue();
      jasmine.clock().tick(1);
      expect(scroll).toHaveBeenCalledWith(
        ".theme-sections-wrapper",
        target,
        96,
      );
      expect(flash).toHaveBeenCalledWith(target);
    } finally {
      target.remove();
      jasmine.clock().uninstall();
    }
  });
});

describe("ThemeEditorNavState", () => {
  let host: jasmine.SpyObj<ThemeNavHost> & ThemeNavHost;
  let lang: string;

  beforeEach(() => {
    lang = "en";
    host = {
      sectionsExpanded: {
        general: true,
        flags: false,
        countdown: false,
        fuelGauge: false,
        audio: false,
        driverAudioOverrides: false,
      },
      translationService: {
        translate: (key: string) => `${lang}:${key}`,
      } as unknown as TranslationService,
      cdr: jasmine.createSpyObj("cdr", ["detectChanges"]),
      saveSections: jasmine.createSpy("saveSections"),
      searchSlots: jasmine.createSpy("searchSlots").and.returnValue({}),
    } as any;
  });

  it("caches groups and options until the language changes", () => {
    const state = new ThemeEditorNavState(host);
    const first = state.groups;
    expect(state.groups).toBe(first);
    expect(state.options.length).toBe(1);
    lang = "nl";
    expect(state.groups).not.toBe(first);
    expect(host.searchSlots).toHaveBeenCalledTimes(2);
  });

  it("saves the state when the menu opens a closed section", () => {
    spyOn(ThemeEditorNavHelper, "openSection").and.returnValue(true);
    const state = new ThemeEditorNavState(host);
    state.openSection("theme-flags-section");
    expect(state.activeSectionId).toBe("theme-flags-section");
    expect(host.saveSections).toHaveBeenCalled();
    expect(host.cdr.detectChanges).toHaveBeenCalled();
  });

  it("does not save when the section was already open", () => {
    spyOn(ThemeEditorNavHelper, "openSection").and.returnValue(false);
    const state = new ThemeEditorNavState(host);
    state.openSection("theme-general-section");
    expect(host.saveSections).not.toHaveBeenCalled();
  });

  it("remembers the picked option and its section", () => {
    spyOn(ThemeEditorNavHelper, "openOption").and.returnValue(true);
    const state = new ThemeEditorNavState(host);
    state.openOption({
      id: "help-audio-countdown",
      sectionId: "theme-audio-section",
      label: "x",
    });
    expect(state.activeSectionId).toBe("theme-audio-section");
    expect(state.activeOptionId).toBe("help-audio-countdown");
    expect(host.saveSections).toHaveBeenCalled();
  });

  it("follows scrolling, but not right after a menu click", () => {
    const inView = spyOn(ThemeEditorNavHelper, "sectionInView").and.returnValue(
      "theme-fuel-section",
    );
    spyOn(ThemeEditorNavHelper, "openSection").and.returnValue(false);
    const state = new ThemeEditorNavState(host);
    const event = { target: document.createElement("div") } as any;

    state.onScroll(event);
    expect(state.activeSectionId).toBe("theme-fuel-section");

    state.openSection("theme-general-section");
    inView.calls.reset();
    state.onScroll(event);
    expect(inView).not.toHaveBeenCalled();
    expect(state.activeSectionId).toBe("theme-general-section");
  });
});
