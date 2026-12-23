import {
  CardNavGroup,
  EditorCardNav,
  EditorCardNavConfig,
} from "@app/components/shared/editor-section-nav/editor-card-nav";
import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import { EditorNavOption } from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

describe("EditorCardNav", () => {
  const STORAGE_KEY = "editor_card_nav_spec_cards";
  let prefix: string;
  let translation: TranslationService;

  const groups = (): CardNavGroup[] => [
    {
      id: "g1",
      labelKey: "G1",
      sections: [
        { id: "a", titleKey: "A" },
        { id: "b", titleKey: "B", title: "Literal B" },
      ],
    },
    { id: "g2", labelKey: "G2", sections: [{ id: "c", titleKey: "C" }] },
  ];

  const make = (extra: Partial<EditorCardNavConfig> = {}) =>
    new EditorCardNav({
      groups: groups(),
      container: ".spec-container",
      storageKey: STORAGE_KEY,
      translation,
      ...extra,
    });

  beforeEach(() => {
    prefix = "";
    translation = {
      translate: (k: string) => `${prefix}${k}`,
    } as unknown as TranslationService;
    localStorage.removeItem(STORAGE_KEY);
  });

  afterEach(() => localStorage.removeItem(STORAGE_KEY));

  it("lists the section ids in order and starts on the first one", () => {
    const nav = make();
    expect(nav.sectionIds()).toEqual(["a", "b", "c"]);
    expect(nav.activeSectionId).toBe("a");
    expect(nav.activeOptionId).toBeNull();
    expect(nav.navCollapsed).toBeFalse();
  });

  it("has no active section without cards", () => {
    const nav = make({ groups: [] });
    expect(nav.sectionIds()).toEqual([]);
    expect(nav.activeSectionId).toBeNull();
    expect(nav.groups).toEqual([]);
    expect(nav.allOpen).toBeTrue();
  });

  it("translates the groups, keeping a literal title", () => {
    expect(make().groups).toEqual([
      {
        id: "g1",
        label: "G1",
        items: [
          { id: "a", label: "A" },
          { id: "b", label: "Literal B" },
        ],
      },
      { id: "g2", label: "G2", items: [{ id: "c", label: "C" }] },
    ]);
  });

  it("keeps the same groups until the language changes", () => {
    const nav = make();
    const first = nav.groups;
    expect(nav.groups).toBe(first);
    prefix = "nl:";
    const next = nav.groups;
    expect(next).not.toBe(first);
    expect(next[0].label).toBe("nl:G1");
    expect(next[0].items[0].label).toBe("nl:A");
  });

  it("returns the searchable options, or none", () => {
    const opts: EditorNavOption[] = [
      { id: "opt", sectionId: "a", label: "Opt" } as EditorNavOption,
    ];
    const optionsFn = jasmine.createSpy("options").and.returnValue(opts);
    const nav = make({ options: optionsFn });
    expect(nav.options).toBe(opts);
    expect(nav.options).toBe(opts);
    expect(optionsFn).toHaveBeenCalledTimes(1);
    expect(make().options).toEqual([]);
  });

  it("starts every card open except the closed-by-default ones", () => {
    const nav = make({ closedByDefault: ["b"] });
    expect(nav.isOpen("a")).toBeTrue();
    expect(nav.isOpen("b")).toBeFalse();
    expect(nav.isOpen("unknown")).toBeTrue();
    expect(nav.allOpen).toBeFalse();
  });

  it("remembers open and closed cards in storage", () => {
    const nav = make();
    nav.setOpen("a", false);
    expect(nav.isOpen("a")).toBeFalse();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      a: false,
    });
    const again = make({ closedByDefault: ["b"] });
    expect(again.isOpen("a")).toBeFalse();
    expect(again.isOpen("b")).toBeFalse();
  });

  it("lets a remembered state win over closed-by-default", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ b: true }));
    expect(make({ closedByDefault: ["b"] }).isOpen("b")).toBeTrue();
  });

  it("ignores broken or non-object stored state", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(make().isOpen("a")).toBeTrue();
    localStorage.setItem(STORAGE_KEY, "null");
    expect(make().isOpen("a")).toBeTrue();
    localStorage.setItem(STORAGE_KEY, "42");
    expect(make().isOpen("a")).toBeTrue();
  });

  it("keeps working when storage cannot be written", () => {
    const nav = make();
    spyOn(Storage.prototype, "setItem").and.throwError("full");
    expect(() => nav.setOpen("a", false)).not.toThrow();
    expect(nav.isOpen("a")).toBeFalse();
  });

  it("opens all cards, or closes all when all are open", () => {
    const nav = make({ closedByDefault: ["c"] });
    expect(nav.allOpen).toBeFalse();
    nav.toggleAll();
    expect(nav.allOpen).toBeTrue();
    expect(nav.isOpen("c")).toBeTrue();
    nav.toggleAll();
    expect(["a", "b", "c"].every((id) => !nav.isOpen(id))).toBeTrue();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      a: false,
      b: false,
      c: false,
    });
  });

  describe("setGroups", () => {
    it("keeps the active section when it is still there", () => {
      const nav = make();
      nav.activeSectionId = "c";
      nav.setGroups([
        { id: "g", labelKey: "G", sections: [{ id: "c", titleKey: "C" }] },
      ]);
      expect(nav.activeSectionId).toBe("c");
      expect(nav.sectionIds()).toEqual(["c"]);
    });

    it("moves to the first section when the active one is gone", () => {
      const nav = make();
      nav.setGroups([
        {
          id: "g",
          labelKey: "G",
          sections: [
            { id: "x", titleKey: "X" },
            { id: "y", titleKey: "Y" },
          ],
        },
      ]);
      expect(nav.activeSectionId).toBe("x");
      nav.setGroups([]);
      expect(nav.activeSectionId).toBeNull();
    });

    it("rebuilds the translated groups and keeps the open states", () => {
      const nav = make();
      nav.setOpen("a", false);
      const before = nav.groups;
      nav.setGroups([
        { id: "g1", labelKey: "G1", sections: [{ id: "a", titleKey: "A" }] },
      ]);
      expect(nav.groups).not.toBe(before);
      expect(nav.groups[0].items.map((i) => i.id)).toEqual(["a"]);
      expect(nav.isOpen("a")).toBeFalse();
    });
  });

  describe("scrolling", () => {
    let scrollSpy: jasmine.Spy;
    let flashSpy: jasmine.Spy;
    let inViewSpy: jasmine.Spy;
    let el: HTMLElement;
    let optEl: HTMLElement;

    beforeEach(() => {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date(2026, 0, 1));
      scrollSpy = spyOn(EditorNavScroll, "scrollContainerTo");
      flashSpy = spyOn(EditorNavScroll, "flashHighlight");
      inViewSpy = spyOn(EditorNavScroll, "sectionInView");
      el = document.createElement("div");
      el.id = "c";
      optEl = document.createElement("div");
      optEl.id = "spec-option";
      document.body.append(el, optEl);
    });

    afterEach(() => {
      jasmine.clock().uninstall();
      el.remove();
      optEl.remove();
    });

    it("opens a closed card, makes it active and scrolls to it", () => {
      const nav = make({ closedByDefault: ["c"] });
      nav.activeOptionId = "old";
      nav.openSection("c");
      expect(nav.isOpen("c")).toBeTrue();
      expect(nav.activeSectionId).toBe("c");
      expect(nav.activeOptionId).toBeNull();
      expect(scrollSpy).not.toHaveBeenCalled();
      jasmine.clock().tick(1);
      expect(scrollSpy).toHaveBeenCalledWith(".spec-container", el, 24);
    });

    it("scrolls to an option and highlights it", () => {
      const nav = make({ closedByDefault: ["c"] });
      nav.openOption({
        id: "spec-option",
        sectionId: "c",
      } as EditorNavOption);
      expect(nav.isOpen("c")).toBeTrue();
      expect(nav.activeSectionId).toBe("c");
      expect(nav.activeOptionId).toBe("spec-option");
      jasmine.clock().tick(1);
      expect(scrollSpy).toHaveBeenCalledWith(".spec-container", optEl, 96);
      expect(flashSpy).toHaveBeenCalledWith(optEl);
    });

    it("lights up the option's nearest box when a selector is given", () => {
      const box = document.createElement("div");
      box.className = "spec-box";
      const field = document.createElement("input");
      field.id = "spec-field";
      box.append(field);
      document.body.append(box);
      const nav = make({ highlightClosest: ".spec-box" });
      nav.openOption({ id: "spec-field", sectionId: "c" } as EditorNavOption);
      jasmine.clock().tick(1);
      expect(flashSpy).toHaveBeenCalledWith(box);
      box.remove();
    });

    it("lights up the option itself when no box matches the selector", () => {
      const nav = make({ highlightClosest: ".spec-none" });
      nav.openOption({ id: "spec-option", sectionId: "c" } as EditorNavOption);
      jasmine.clock().tick(1);
      expect(flashSpy).toHaveBeenCalledWith(optEl);
    });

    it("falls back to the option's card when the option has no element", () => {
      const nav = make();
      nav.openOption({ id: "missing", sectionId: "c" } as EditorNavOption);
      jasmine.clock().tick(1);
      expect(scrollSpy).toHaveBeenCalledWith(".spec-container", el, 24);
      expect(flashSpy).toHaveBeenCalledWith(el);
    });

    it("scrolls to and highlights the card when option id equals sectionId", () => {
      const box = document.createElement("div");
      box.className = "editor-section";
      box.append(el);
      document.body.append(box);
      const nav = make();
      nav.openOption({ id: "c", sectionId: "c" } as EditorNavOption);
      jasmine.clock().tick(1);
      expect(scrollSpy).toHaveBeenCalledWith(".spec-container", el, 24);
      expect(flashSpy).toHaveBeenCalledWith(el);
      box.remove();
    });

    it("highlights nothing when neither element exists", () => {
      const nav = make();
      nav.openOption({ id: "missing", sectionId: "gone" } as EditorNavOption);
      jasmine.clock().tick(1);
      expect(scrollSpy).toHaveBeenCalledWith(".spec-container", null, 24);
      expect(flashSpy).not.toHaveBeenCalled();
    });

    it("invalidates cached options when invalidateOptions is called", () => {
      let version = 1;
      const nav = make({
        options: () => [
          {
            id: `opt-${version}`,
            sectionId: "a",
            label: `Opt ${version}`,
          },
        ],
      });
      expect(nav.options[0].id).toBe("opt-1");
      version = 2;
      expect(nav.options[0].id).toBe("opt-1");
      nav.invalidateOptions();
      expect(nav.options[0].id).toBe("opt-2");
    });

    it("follows the section in view while scrolling", () => {
      const nav = make();
      const target = document.createElement("div");
      inViewSpy.and.returnValue("b");
      nav.onScroll({ target } as unknown as Event);
      expect(inViewSpy).toHaveBeenCalledWith(target, ["a", "b", "c"]);
      expect(nav.activeSectionId).toBe("b");
    });

    it("keeps the active section when none is in view", () => {
      const nav = make();
      inViewSpy.and.returnValue(null);
      nav.onScroll({ target: el } as unknown as Event);
      expect(nav.activeSectionId).toBe("a");
    });

    it("ignores scrolling while a menu click's scroll settles", () => {
      const nav = make();
      nav.openSection("c");
      inViewSpy.and.returnValue("a");
      nav.onScroll({ target: el } as unknown as Event);
      expect(inViewSpy).not.toHaveBeenCalled();
      expect(nav.activeSectionId).toBe("c");
      jasmine.clock().tick(EditorNavScroll.SCROLL_SETTLE_MS + 1);
      nav.onScroll({ target: el } as unknown as Event);
      expect(nav.activeSectionId).toBe("a");
    });

    it("highlights a card for guided help without scrolling and pauses scroll-spy", () => {
      const nav = make({ closedByDefault: ["c"] });
      nav.activeOptionId = "old";
      nav.highlightForHelp("c");
      expect(nav.isOpen("c")).toBeTrue();
      expect(nav.activeSectionId).toBe("c");
      expect(nav.activeOptionId).toBeNull();
      jasmine.clock().tick(1);
      expect(scrollSpy).not.toHaveBeenCalled();

      inViewSpy.and.returnValue("b");
      nav.onScroll({ target: el } as unknown as Event);
      expect(inViewSpy).not.toHaveBeenCalled();
      expect(nav.activeSectionId).toBe("c");
    });
  });
});

describe("EditorCardNav parts under a card", () => {
  it("translates the parts and lists them under their card", () => {
    const nav = new EditorCardNav({
      groups: [
        {
          id: "g",
          labelKey: "G",
          sections: [
            {
              id: "card",
              titleKey: "CARD",
              children: [
                {
                  id: "part-a",
                  titleKey: "PART_A",
                  children: [{ id: "sub-a1", titleKey: "SUB_A1" }],
                },
                { id: "part-b", titleKey: "PART_B", title: "Literal" },
              ],
            },
            { id: "plain", titleKey: "PLAIN" },
          ],
        },
      ],
      container: ".x",
      storageKey: "editor_card_nav_spec_parts",
      translation: {
        translate: (k: string) => `t:${k}`,
      } as unknown as TranslationService,
    });
    const [card, plain] = nav.groups[0].items;
    expect(card.children).toEqual([
      {
        id: "part-a",
        label: "t:PART_A",
        children: [{ id: "sub-a1", label: "t:SUB_A1" }],
      },
      { id: "part-b", label: "Literal" },
    ]);
    expect("children" in plain).toBeFalse();
    // Parts are not cards of their own.
    expect(nav.sectionIds()).toEqual(["card", "plain"]);
    localStorage.removeItem("editor_card_nav_spec_parts");
  });

  it("highlights the clicked card or nested child and guards immediate clamp scrolls", () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 0, 1));
    const inViewSpy = spyOn(EditorNavScroll, "sectionInView");
    const wrapper = document.createElement("div");
    const card = document.createElement("div");
    card.id = "card";
    const partA = document.createElement("div");
    partA.id = "part-a";
    const subA1 = document.createElement("div");
    subA1.id = "sub-a1";
    const btn = document.createElement("button");
    subA1.appendChild(btn);
    partA.appendChild(subA1);
    card.appendChild(partA);
    const plain = document.createElement("div");
    plain.id = "plain";
    wrapper.append(card, plain);
    document.body.appendChild(wrapper);

    try {
      const nav = new EditorCardNav({
        groups: [
          {
            id: "g",
            labelKey: "G",
            sections: [
              {
                id: "card",
                titleKey: "CARD",
                children: [
                  {
                    id: "part-a",
                    titleKey: "PART_A",
                    children: [{ id: "sub-a1", titleKey: "SUB_A1" }],
                  },
                ],
              },
              { id: "plain", titleKey: "PLAIN" },
            ],
          },
        ],
        container: ".x",
        storageKey: "editor_card_nav_spec_click",
        translation: {
          translate: (k: string) => k,
        } as unknown as TranslationService,
      });

      expect(
        nav.onContentClick({
          target: btn,
          currentTarget: wrapper,
        } as unknown as Event),
      ).toBeTrue();
      expect(nav.activeSectionId).toBe("card");
      expect(nav.activeOptionId).toBe("sub-a1");

      // Immediate layout-clamp scroll does not override the clicked section.
      inViewSpy.and.returnValue("plain");
      nav.onScroll({ target: wrapper } as unknown as Event);
      expect(nav.activeSectionId).toBe("card");

      // Once settle window passes, scrolling updates normally.
      jasmine.clock().tick(EditorNavScroll.CLICK_SETTLE_MS + 1);
      nav.onScroll({ target: wrapper } as unknown as Event);
      expect(nav.activeSectionId).toBe("plain");

      // Clicking card itself clears activeOptionId.
      expect(
        nav.onContentClick({
          target: card,
          currentTarget: wrapper,
        } as unknown as Event),
      ).toBeTrue();
      expect(nav.activeSectionId).toBe("card");
      expect(nav.activeOptionId).toBeNull();

      // Clicking outside known sections does nothing.
      expect(
        nav.onContentClick({
          target: wrapper,
          currentTarget: wrapper,
        } as unknown as Event),
      ).toBeFalse();
    } finally {
      jasmine.clock().uninstall();
      wrapper.remove();
      localStorage.removeItem("editor_card_nav_spec_click");
    }
  });
});
