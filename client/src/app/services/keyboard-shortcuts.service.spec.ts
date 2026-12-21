import { TestBed } from "@angular/core/testing";

import {
  isTypingTarget,
  KeyboardShortcutsService,
  shortcutCaps,
  ShortcutGroup,
} from "./keyboard-shortcuts.service";

describe("KeyboardShortcutsService", () => {
  let service: KeyboardShortcutsService;
  let menuBar: HTMLElement | null = null;

  const group = (id: string, rows = 1): ShortcutGroup => ({
    id,
    icon: "star",
    title: "T_" + id,
    rows: Array.from({ length: rows }, (_, i) => ({
      label: `${id}_${i}`,
      keys: ["Ctrl+" + i],
    })),
  });

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(KeyboardShortcutsService);
  });

  afterEach(() => {
    menuBar?.remove();
    menuBar = null;
  });

  it("opens, closes and toggles the sheet", () => {
    expect(service.isOpen()).toBeFalse();
    service.open();
    expect(service.isOpen()).toBeTrue();
    service.close();
    expect(service.isOpen()).toBeFalse();
    service.toggle();
    expect(service.isOpen()).toBeTrue();
    service.toggle();
    expect(service.isOpen()).toBeFalse();
  });

  it("lists only the Everywhere group when no page is registered", () => {
    const groups = service.groups();
    expect(groups.length).toBe(1);
    expect(groups[0].id).toBe("everywhere");
    expect(groups[0].title).toBe("KS_GROUP_EVERYWHERE");
    expect(groups[0].rows.map((r) => r.label)).toEqual([
      "KS_SHOW_LIST",
      "KS_CLOSE",
    ]);
    expect(groups[0].rows[0].keys).toEqual(["?"]);
  });

  it("adds the menu keys when the main menu bar is on screen", () => {
    menuBar = document.createElement("div");
    menuBar.id = "setup-menu-bar";
    document.body.appendChild(menuBar);
    const rows = service.groups()[0].rows;
    expect(rows.map((r) => r.label)).toEqual([
      "KS_SHOW_LIST",
      "KS_CLOSE",
      "KS_MENU_KEYBOARD",
      "KS_MENU_MOVE",
    ]);
    expect(rows[2].join).toBe("then");
    expect(rows[3].join).toBe("space");
  });

  it("puts the page groups first, newest first, and skips empty groups", () => {
    service.register("page", () => [group("page"), group("empty", 0)]);
    service.register("window", () => [group("window")]);
    expect(service.groups().map((g) => g.id)).toEqual([
      "window",
      "page",
      "everywhere",
    ]);
  });

  it("asks the provider again each time", () => {
    let rows = 1;
    service.register("page", () => [group("page", rows)]);
    expect(service.groups()[0].rows.length).toBe(1);
    rows = 3;
    expect(service.groups()[0].rows.length).toBe(3);
  });

  it("removes a page's shortcuts with the returned function", () => {
    const unregister = service.register("page", () => [group("page")]);
    unregister();
    expect(service.groups().map((g) => g.id)).toEqual(["everywhere"]);
  });

  it("does not remove a newer provider registered under the same id", () => {
    const oldUnregister = service.register("page", () => [group("old")]);
    service.register("page", () => [group("new")]);
    oldUnregister();
    expect(service.groups().map((g) => g.id)).toEqual(["new", "everywhere"]);
  });

  describe("shortcutCaps", () => {
    it("splits a combination into key caps", () => {
      expect(shortcutCaps("Ctrl+Shift+Z", false)).toEqual([
        "Ctrl",
        "Shift",
        "Z",
      ]);
      expect(shortcutCaps(" Alt + F5 ", false)).toEqual(["Alt", "F5"]);
      expect(shortcutCaps("?", false)).toEqual(["?"]);
    });

    it("drops empty parts", () => {
      expect(shortcutCaps("Ctrl++S", false)).toEqual(["Ctrl", "S"]);
    });

    it("shows Cmd and Option on a Mac", () => {
      expect(shortcutCaps("Ctrl+Alt+C", true)).toEqual(["Cmd", "Option", "C"]);
      expect(shortcutCaps("Shift+Esc", true)).toEqual(["Shift", "Esc"]);
    });
  });

  describe("isTypingTarget", () => {
    it("is false for nothing and for ordinary elements", () => {
      expect(isTypingTarget(null)).toBeFalse();
      expect(isTypingTarget(document.createElement("div"))).toBeFalse();
      expect(isTypingTarget(document.createElement("button"))).toBeFalse();
    });

    it("is true for inputs, text areas and selects", () => {
      expect(isTypingTarget(document.createElement("input"))).toBeTrue();
      expect(isTypingTarget(document.createElement("textarea"))).toBeTrue();
      expect(isTypingTarget(document.createElement("select"))).toBeTrue();
    });

    it("is true for editable content", () => {
      const div = document.createElement("div");
      div.contentEditable = "true";
      document.body.appendChild(div);
      try {
        expect(isTypingTarget(div)).toBeTrue();
      } finally {
        div.remove();
      }
    });
  });
});
