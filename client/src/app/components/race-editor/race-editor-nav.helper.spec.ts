import { RACE_NAV_GROUPS, RaceEditorNavHelper } from "./race-editor-nav.helper";

describe("RaceEditorNavHelper", () => {
  let container: HTMLElement;

  /** A section whose top sits at the given y. */
  const section = (id: string, top: number) => {
    const el = document.createElement("div");
    el.id = id;
    spyOn(el, "getBoundingClientRect").and.returnValue({ top } as DOMRect);
    container.appendChild(el);
  };

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    spyOn(container, "getBoundingClientRect").and.returnValue({
      top: 100,
    } as DOMRect);
  });

  afterEach(() => container.remove());

  it("puts every section in one group", () => {
    const ids = RACE_NAV_GROUPS.flatMap((g) => g.items);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts Crash and Learn with the race settings", () => {
    const race = RACE_NAV_GROUPS.find((g) => g.id === "race")!;
    expect(race.items).toContain("crash-and-learn-section");
  });

  it("takes the last section whose top has reached the top of the settings", () => {
    section("a", 20);
    section("b", 150);
    section("c", 400);
    expect(RaceEditorNavHelper.sectionInView(container, ["a", "b", "c"])).toBe(
      "b",
    );
  });

  it("takes the first section before any has reached the top", () => {
    section("a", 300);
    section("b", 600);
    expect(RaceEditorNavHelper.sectionInView(container, ["a", "b"])).toBe("a");
  });

  it("takes the lowest section in view once scrolled to the end", () => {
    (container.getBoundingClientRect as jasmine.Spy).and.returnValue({
      top: 100,
      bottom: 700,
    } as DOMRect);
    Object.defineProperty(container, "scrollHeight", { value: 2000 });
    Object.defineProperty(container, "clientHeight", { value: 600 });
    Object.defineProperty(container, "scrollTop", { value: 1400 });
    section("a", 20);
    section("b", 300);
    section("c", 500);
    expect(RaceEditorNavHelper.sectionInView(container, ["a", "b", "c"])).toBe(
      "c",
    );
  });

  it("gives nothing without a container or sections", () => {
    expect(RaceEditorNavHelper.sectionInView(null)).toBeNull();
    expect(RaceEditorNavHelper.sectionInView(container, ["none"])).toBeNull();
  });

  it("expands the option's section, scrolls to the option, and highlights it", (done) => {
    const sectionsExpanded: any = { heats: false };
    const sectionWrap = document.createElement("div");
    sectionWrap.className = "editor-section";
    const input = document.createElement("input");
    input.id = "reverse-heats-input";
    sectionWrap.appendChild(input);
    spyOn(sectionWrap, "getBoundingClientRect").and.returnValue({
      top: 400,
    } as DOMRect);
    spyOn(input, "getBoundingClientRect").and.returnValue({
      top: 400,
    } as DOMRect);
    container.className = "sections-wrapper";
    container.appendChild(sectionWrap);
    (container as any).scrollTo = jasmine.createSpy("scrollTo");

    RaceEditorNavHelper.openOption(
      {
        id: "reverse-heats-input",
        sectionId: "heats-section",
        label: "Reverse Heats",
      },
      sectionsExpanded,
    );

    expect(sectionsExpanded.heats).toBeTrue();
    setTimeout(() => {
      expect((container as any).scrollTo).toHaveBeenCalled();
      expect(
        sectionWrap.classList.contains("option-search-highlight"),
      ).toBeTrue();
      done();
    }, 20);
  });

  it("highlights the collapsed expander when the option is under a disabled/off group", (done) => {
    const sectionsExpanded: any = { fuel_analog: true };
    const sectionCard = document.createElement("div");
    sectionCard.id = "analog-fuel-section";
    sectionCard.className = "config-section section-card card-off";
    spyOn(sectionCard, "getBoundingClientRect").and.returnValue({
      top: 500,
    } as DOMRect);
    container.className = "sections-wrapper";
    container.appendChild(sectionCard);
    (container as any).scrollTo = jasmine.createSpy("scrollTo");

    RaceEditorNavHelper.openOption(
      {
        id: "fuel-refuel-rate-input",
        sectionId: "analog-fuel-section",
        label: "Refuel Rate",
      },
      sectionsExpanded,
    );

    setTimeout(() => {
      expect((container as any).scrollTo).toHaveBeenCalled();
      expect(
        sectionCard.classList.contains("option-search-highlight"),
      ).toBeTrue();
      done();
    }, 20);
  });

  it("excludes Practice Format from the race nav group", () => {
    const ts = { translate: (k: string) => k } as any;
    const groups = RaceEditorNavHelper.getNavGroups(ts);
    const race = groups.find((g) => g.id === "race")!;
    expect(race.items.map((i) => i.id)).not.toContain(
      "practice-format-section",
    );
  });
});
