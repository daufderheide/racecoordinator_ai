import { EditorNavScroll } from "./editor-nav-scroll";

describe("EditorNavScroll", () => {
  let container: HTMLElement;

  function addSection(id: string, height: number): HTMLElement {
    const el = document.createElement("div");
    el.id = id;
    el.style.height = `${height}px`;
    container.appendChild(el);
    return el;
  }

  beforeEach(() => {
    container = document.createElement("div");
    container.className = "nav-scroll-test";
    container.style.height = "200px";
    container.style.overflowY = "auto";
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  describe("sectionInView", () => {
    it("returns null without a container", () => {
      expect(EditorNavScroll.sectionInView(null, ["a"])).toBeNull();
    });

    it("returns null when none of the sections exist", () => {
      expect(EditorNavScroll.sectionInView(container, ["missing"])).toBeNull();
    });

    it("returns the first section before any scrolling", () => {
      addSection("a", 300);
      addSection("b", 300);
      expect(EditorNavScroll.sectionInView(container, ["a", "b"])).toBe("a");
    });

    it("returns the section whose top has reached the container's top", () => {
      addSection("a", 300);
      addSection("b", 300);
      addSection("c", 300);
      container.scrollTop = 320;
      expect(EditorNavScroll.sectionInView(container, ["a", "b", "c"])).toBe(
        "b",
      );
    });

    it("counts a section once its title passes the upper third of a tall panel", () => {
      container.style.height = "600px";
      addSection("a", 300);
      addSection("b", 300);
      addSection("c", 600);
      container.scrollTop = 120; // b's title is 180px down a 600px panel
      expect(EditorNavScroll.sectionInView(container, ["a", "b", "c"])).toBe(
        "b",
      );
    });

    it("returns the lowest section in view once scrolled to the end", () => {
      addSection("a", 300);
      addSection("b", 100);
      addSection("c", 50);
      container.scrollTop = container.scrollHeight;
      expect(EditorNavScroll.sectionInView(container, ["a", "b", "c"])).toBe(
        "c",
      );
    });
  });

  describe("scrollContainerTo", () => {
    it("scrolls the container so the element sits the offset below its top", () => {
      addSection("a", 300);
      const b = addSection("b", 300);
      const spy = spyOn(container as any, "scrollTo");
      EditorNavScroll.scrollContainerTo(".nav-scroll-test", b, 24);
      expect(spy).toHaveBeenCalledWith({ top: 276, behavior: "smooth" });
    });

    it("never scrolls above the top", () => {
      const a = addSection("a", 300);
      const spy = spyOn(container as any, "scrollTo");
      EditorNavScroll.scrollContainerTo(".nav-scroll-test", a, 24);
      expect(spy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    });

    it("falls back to scrollIntoView without a container", () => {
      const a = addSection("a", 300);
      const spy = spyOn(a, "scrollIntoView");
      EditorNavScroll.scrollContainerTo(".no-such-container", a, 24);
      expect(spy).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    });

    it("does nothing without an element", () => {
      const spy = spyOn(container as any, "scrollTo");
      EditorNavScroll.scrollContainerTo(".nav-scroll-test", null, 24);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe("flashHighlight", () => {
    it("adds the highlight class and removes it again", () => {
      jasmine.clock().install();
      try {
        const a = addSection("a", 10);
        EditorNavScroll.flashHighlight(a);
        expect(a.classList).toContain("option-search-highlight");
        jasmine.clock().tick(1900);
        expect(a.classList).not.toContain("option-search-highlight");
      } finally {
        jasmine.clock().uninstall();
      }
    });

    it("restarts the timer when the same element is highlighted again", () => {
      jasmine.clock().install();
      try {
        const a = addSection("a", 10);
        EditorNavScroll.flashHighlight(a);
        jasmine.clock().tick(1000);
        EditorNavScroll.flashHighlight(a);
        jasmine.clock().tick(1000);
        expect(a.classList).toContain("option-search-highlight");
        jasmine.clock().tick(900);
        expect(a.classList).not.toContain("option-search-highlight");
      } finally {
        jasmine.clock().uninstall();
      }
    });
  });

  describe("nearestOption", () => {
    it("picks the matching option closest to the current scroll position", () => {
      const secA = addSection("sec-a", 400);
      const optA = document.createElement("div");
      optA.id = "opt-a";
      optA.style.height = "40px";
      secA.appendChild(optA);

      const secB = addSection("sec-b", 400);
      const optB = document.createElement("div");
      optB.id = "opt-b";
      optB.style.height = "40px";
      secB.appendChild(optB);

      const secC = addSection("sec-c", 400);
      const optC = document.createElement("div");
      optC.id = "opt-c";
      optC.style.height = "40px";
      secC.appendChild(optC);

      const opts = [
        { id: "opt-a", sectionId: "sec-a" },
        { id: "opt-b", sectionId: "sec-b" },
        { id: "opt-c", sectionId: "sec-c" },
      ];

      container.scrollTop = 0;
      expect(EditorNavScroll.nearestOption(opts, container)?.id).toBe("opt-a");

      container.scrollTop = 750;
      expect(EditorNavScroll.nearestOption(opts, container)?.id).toBe("opt-c");

      container.scrollTop = 320;
      expect(EditorNavScroll.nearestOption(opts, container)?.id).toBe("opt-b");
    });

    it("falls back to a collapsed card header when the option element is hidden", () => {
      addSection("sec-a", 400);
      const secB = addSection("sec-b", 100);
      const optB = document.createElement("div");
      optB.id = "opt-b";
      optB.style.display = "none";
      secB.appendChild(optB);

      const opts = [
        { id: "missing-a", sectionId: "sec-a" },
        { id: "opt-b", sectionId: "sec-b" },
      ];

      container.scrollTop = 380;
      expect(EditorNavScroll.nearestOption(opts, container)?.id).toBe("opt-b");
    });

    it("returns undefined for empty options and first option without a container", () => {
      expect(EditorNavScroll.nearestOption([], container)).toBeUndefined();
      const opts = [
        { id: "a", sectionId: "sa" },
        { id: "b", sectionId: "sb" },
      ];
      expect(EditorNavScroll.nearestOption(opts, null)?.id).toBe("a");
    });
  });

  describe("sectionForTarget", () => {
    it("maps top-level, child, and grandchild ids and resolves the deepest match", () => {
      const lookup = EditorNavScroll.buildSectionLookup([
        {
          sections: [
            {
              id: "card-a",
              children: [
                {
                  id: "child-1",
                  children: [{ id: "grandchild-1" }],
                },
              ],
            },
          ],
        },
        {
          items: [{ id: "card-b" }],
        },
      ]);

      const cardA = addSection("card-a", 100);
      const child1 = document.createElement("div");
      child1.id = "child-1";
      const grandchild1 = document.createElement("div");
      grandchild1.id = "grandchild-1";
      const input = document.createElement("input");
      const textNode = document.createTextNode("label");
      const label = document.createElement("label");
      label.appendChild(textNode);
      grandchild1.append(input, label);
      child1.appendChild(grandchild1);
      cardA.appendChild(child1);

      expect(
        EditorNavScroll.sectionForTarget(input, lookup, container),
      ).toEqual({
        sectionId: "card-a",
        childId: "grandchild-1",
      });
      expect(
        EditorNavScroll.sectionForTarget(textNode, lookup, container),
      ).toEqual({
        sectionId: "card-a",
        childId: "grandchild-1",
      });
      expect(
        EditorNavScroll.sectionForTarget(child1, lookup, container),
      ).toEqual({
        sectionId: "card-a",
        childId: "child-1",
      });
      expect(
        EditorNavScroll.sectionForTarget(cardA, lookup, container),
      ).toEqual({
        sectionId: "card-a",
        childId: null,
      });

      const cardB = addSection("card-b", 100);
      expect(
        EditorNavScroll.sectionForTarget(cardB, lookup, container),
      ).toEqual({
        sectionId: "card-b",
        childId: null,
      });
    });

    it("returns null for clicks outside any known section or at the boundary", () => {
      const lookup = EditorNavScroll.buildSectionLookup([
        { sections: [{ id: "card-a" }] },
      ]);
      container.id = "card-a"; // boundary itself should be ignored
      const outside = document.createElement("div");
      container.appendChild(outside);

      expect(
        EditorNavScroll.sectionForTarget(outside, lookup, container),
      ).toBeNull();
      expect(
        EditorNavScroll.sectionForTarget(container, lookup, container),
      ).toBeNull();
      expect(
        EditorNavScroll.sectionForTarget(null, lookup, container),
      ).toBeNull();
    });
  });

  describe("scrollItemIntoView", () => {
    it("does nothing for null or an item without a scrollable parent", () => {
      const item = document.createElement("button");
      expect(() => EditorNavScroll.scrollItemIntoView(null)).not.toThrow();
      expect(() => EditorNavScroll.scrollItemIntoView(item)).not.toThrow();
    });

    it("does not scroll when the item is already visible inside the container", () => {
      const item = addSection("visible-item", 30);
      addSection("spacer", 400);
      const scrollSpy = spyOn(container as any, "scrollTo");

      EditorNavScroll.scrollItemIntoView(item);

      expect(scrollSpy).not.toHaveBeenCalled();
    });

    it("scrolls down when the item is below the container's visible bounds", () => {
      addSection("top-spacer", 300);
      const item = addSection("bottom-item", 30);
      addSection("tail-spacer", 100);
      const scrollSpy = spyOn(container as any, "scrollTo");

      EditorNavScroll.scrollItemIntoView(item, 8);

      // container height is 200; item sits at 300..330 -> scrolls so bottom is at 200 - 8
      expect(scrollSpy).toHaveBeenCalledWith({
        top: 138,
        behavior: "smooth",
      });
    });

    it("scrolls up when the item is above the container's visible bounds", () => {
      addSection("lead-spacer", 40);
      const item = addSection("top-item", 30);
      addSection("bottom-spacer", 400);
      container.scrollTop = 200;
      const scrollSpy = spyOn(container as any, "scrollTo");

      EditorNavScroll.scrollItemIntoView(item, 8);

      // item is at 40..70, scrollTop is 200 -> scrolls up to 40 - 8 = 32
      expect(scrollSpy).toHaveBeenCalledWith({
        top: 32,
        behavior: "smooth",
      });
    });

    it("falls back to setting scrollTop when scrollTo is unavailable", () => {
      addSection("top-spacer", 300);
      const item = addSection("bottom-item", 30);
      addSection("tail-spacer", 100);
      (container as any).scrollTo = undefined;

      EditorNavScroll.scrollItemIntoView(item, 8);

      expect(container.scrollTop).toBe(138);
    });
  });
});
