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
});
