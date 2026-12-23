import { ComponentFixture, TestBed } from "@angular/core/testing";
import {
  KeyboardShortcutsService,
  shortcutCaps,
} from "@app/services/keyboard-shortcuts.service";
import { TranslationService } from "@app/services/translation.service";

import { ShortcutsSheetComponent } from "./shortcuts-sheet.component";

describe("ShortcutsSheetComponent", () => {
  let fixture: ComponentFixture<ShortcutsSheetComponent>;
  let component: ShortcutsSheetComponent;
  let service: KeyboardShortcutsService;
  let unregister: () => void;
  let extra: HTMLElement[] = [];

  const el = (sel: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(sel);

  const press = (key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    window.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  const add = <T extends HTMLElement>(node: T): T => {
    document.body.appendChild(node);
    extra.push(node);
    return node;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShortcutsSheetComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (key: string) => key },
        },
      ],
    }).compileComponents();
    service = TestBed.inject(KeyboardShortcutsService);
    unregister = service.register("raceday-setup", () => [
      {
        id: "page",
        icon: "home",
        title: "PAGE_TITLE",
        rows: [
          { label: "SAVE", keys: ["Ctrl+S"] },
          { label: "REDO", keys: ["Ctrl+Y", "Ctrl+Shift+Z"] },
          { label: "STEPS", keys: ["Tab", "Enter"], join: "then" },
          { label: "ARROWS", keys: ["↑", "↓"], join: "space" },
          { label: "IGNORED", text: "My button", keys: ["F2"] },
        ],
      },
    ]);
    fixture = TestBed.createComponent(ShortcutsSheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    unregister();
    service.close();
    fixture.destroy();
    extra.forEach((n) => n.remove());
    extra = [];
  });

  it("renders nothing while closed", () => {
    expect(el("#keyboard-shortcuts-sheet")).toBeNull();
    expect(component.groups()).toEqual([]);
  });

  it("opens on the tab of the page on screen, with its live keys", () => {
    service.open();
    fixture.detectChanges();
    expect(component.activeTab()).toBe("setup");
    expect(el("#ks-tab-setup")!.classList).toContain("active");
    expect(el("#ks-tab-setup")!.classList).toContain("here");
    const sections = Array.from(
      fixture.nativeElement.querySelectorAll("section.ks-group"),
    ) as HTMLElement[];
    expect(sections.map((s) => s.getAttribute("data-testid"))).toEqual([
      "ks-group-page",
    ]);
    expect(sections[0].querySelector("h3")!.textContent).toContain(
      "PAGE_TITLE",
    );
  });

  it("shows every key of another page, and Everywhere, on their tabs", () => {
    service.open();
    fixture.detectChanges();
    el("#ks-tab-layout")!.click();
    fixture.detectChanges();
    expect(component.activeTab()).toBe("layout");
    expect(el("[data-testid='ks-group-canvas']")).not.toBeNull();

    el("#ks-tab-everywhere")!.click();
    fixture.detectChanges();
    const sections = Array.from(
      fixture.nativeElement.querySelectorAll("section.ks-group"),
    ) as HTMLElement[];
    expect(sections.length).toBe(1);
    expect(sections[0].classList).toContain("ks-everywhere");
  });

  it("opens on the page's tab again after the user picked another", () => {
    service.open();
    fixture.detectChanges();
    component.selectTab("editors");
    service.close();
    fixture.detectChanges();
    service.open();
    fixture.detectChanges();
    expect(component.activeTab()).toBe("setup");
  });

  it("opens on Everywhere when no page with keys is on screen", () => {
    unregister();
    service.open();
    fixture.detectChanges();
    expect(component.activeTab()).toBe("everywhere");
  });

  it("draws key caps and joins combinations", () => {
    service.open();
    fixture.detectChanges();
    const rows = Array.from(
      el("[data-testid='ks-group-page']")!.querySelectorAll(".ks-row"),
    ) as HTMLElement[];
    const caps = (row: HTMLElement) =>
      Array.from(row.querySelectorAll("kbd")).map((k) => k.textContent!.trim());
    const joins = (row: HTMLElement) =>
      Array.from(row.querySelectorAll(".ks-or")).map((k) =>
        k.textContent!.trim(),
      );

    expect(rows[0].querySelector(".ks-label")!.textContent!.trim()).toBe(
      "SAVE",
    );
    expect(caps(rows[0])).toEqual(shortcutCaps("Ctrl+S"));
    expect(rows[0].querySelectorAll(".ks-plus").length).toBe(1);
    expect(joins(rows[0])).toEqual([]);

    expect(caps(rows[1])).toEqual([
      ...shortcutCaps("Ctrl+Y"),
      ...shortcutCaps("Ctrl+Shift+Z"),
    ]);
    expect(joins(rows[1])).toEqual(["KS_OR"]);
    expect(joins(rows[2])).toEqual(["KS_THEN"]);
    expect(joins(rows[3])).toEqual([]);
    expect(caps(rows[3])).toEqual(["↑", "↓"]);
    // Free text is shown as is instead of the translated label.
    expect(rows[4].querySelector(".ks-label")!.textContent!.trim()).toBe(
      "My button",
    );
  });

  it("opens with the ? key", () => {
    const event = press("?");
    expect(service.isOpen()).toBeTrue();
    expect(event.defaultPrevented).toBeTrue();
    expect(el("#keyboard-shortcuts-sheet")).not.toBeNull();
  });

  it("does not open with ? and a modifier key", () => {
    press("?", { ctrlKey: true });
    press("?", { altKey: true });
    press("?", { metaKey: true });
    expect(service.isOpen()).toBeFalse();
  });

  it("does not open while typing in a box", () => {
    for (const tag of ["input", "textarea"]) {
      const box = add(document.createElement(tag));
      box.focus();
      const event = press("?");
      expect(service.isOpen()).withContext(tag).toBeFalse();
      expect(event.defaultPrevented).withContext(tag).toBeFalse();
      box.blur();
    }
    const editable = add(document.createElement("div"));
    editable.contentEditable = "true";
    editable.tabIndex = 0;
    editable.focus();
    press("?");
    expect(service.isOpen()).toBeFalse();
  });

  it("ignores other keys while closed", () => {
    const event = press("a");
    expect(service.isOpen()).toBeFalse();
    expect(event.defaultPrevented).toBeFalse();
  });

  for (const key of ["Escape", "?", "Enter", " "]) {
    it(`closes with ${JSON.stringify(key)} without the page seeing it`, () => {
      service.open();
      fixture.detectChanges();
      const pageHandler = jasmine.createSpy("pageHandler");
      window.addEventListener("keydown", pageHandler);
      try {
        const event = press(key);
        expect(service.isOpen()).toBeFalse();
        expect(event.defaultPrevented).toBeTrue();
        expect(pageHandler).not.toHaveBeenCalled();
      } finally {
        window.removeEventListener("keydown", pageHandler);
      }
    });
  }

  it("keeps other keys from the page while open but stays open", () => {
    service.open();
    fixture.detectChanges();
    const pageHandler = jasmine.createSpy("pageHandler");
    window.addEventListener("keydown", pageHandler);
    try {
      press("s", { ctrlKey: true });
      expect(service.isOpen()).toBeTrue();
      expect(pageHandler).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("keydown", pageHandler);
    }
  });

  it("lets Tab through while open", () => {
    service.open();
    fixture.detectChanges();
    const pageHandler = jasmine.createSpy("pageHandler");
    window.addEventListener("keydown", pageHandler);
    try {
      press("Tab");
      expect(pageHandler).toHaveBeenCalled();
      expect(service.isOpen()).toBeTrue();
    } finally {
      window.removeEventListener("keydown", pageHandler);
    }
  });

  it("closes with the close button", () => {
    service.open();
    fixture.detectChanges();
    (el("#keyboard-shortcuts-close") as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(service.isOpen()).toBeFalse();
    expect(el("#keyboard-shortcuts-sheet")).toBeNull();
  });

  it("closes on a backdrop click but not on a click inside the sheet", () => {
    service.open();
    fixture.detectChanges();
    (el(".ks-sheet") as HTMLElement).click();
    expect(service.isOpen()).toBeTrue();
    (el("#keyboard-shortcuts-sheet") as HTMLElement).click();
    expect(service.isOpen()).toBeFalse();
  });

  it("focuses the close button and gives focus back on close", async () => {
    const before = add(document.createElement("button"));
    before.focus();
    service.open();
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(el("#keyboard-shortcuts-close"));
    service.close();
    fixture.detectChanges();
    expect(document.activeElement).toBe(before);
  });

  it("stops listening for keys when destroyed", () => {
    fixture.destroy();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }));
    expect(service.isOpen()).toBeFalse();
  });
});
