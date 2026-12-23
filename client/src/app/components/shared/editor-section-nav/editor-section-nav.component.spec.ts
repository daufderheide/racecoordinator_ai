import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import { TranslationService } from "@app/services/translation.service";

import {
  EditorNavGroup,
  EditorNavOption,
  EditorSectionNavComponent,
} from "./editor-section-nav.component";

describe("EditorSectionNavComponent", () => {
  let fixture: ComponentFixture<EditorSectionNavComponent>;
  let component: EditorSectionNavComponent;

  const groups: EditorNavGroup[] = [
    {
      id: "race",
      label: "Race",
      items: [
        { id: "general-section", label: "General" },
        { id: "heats-section", label: "Heats" },
      ],
    },
    {
      id: "points",
      label: "Points",
      items: [
        { id: "points-scoring-section", label: "Points Scoring" },
        { id: "season-points-section", label: "Season Points" },
      ],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditorSectionNavComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string) => k,
            getCurrentLanguage: () => ({ subscribe: () => ({}) }),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EditorSectionNavComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("groups", groups);
    fixture.componentRef.setInput("activeId", "heats-section");
    fixture.detectChanges();
  });

  const items = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll(".section-nav-item"),
    ) as HTMLButtonElement[];
  const search = (text: string) => {
    const input = fixture.nativeElement.querySelector(
      "#editor-section-nav-search",
    ) as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    return input;
  };

  it("shows the sections in their groups and highlights the one in view", () => {
    const labels = Array.from(
      fixture.nativeElement.querySelectorAll(".section-nav-group-label"),
    ).map((e: any) => e.textContent.trim());
    expect(labels).toEqual(["Race", "Points"]);
    expect(items().map((b) => b.textContent!.trim())).toEqual([
      "General",
      "Heats",
      "Points Scoring",
      "Season Points",
    ]);
    const active = items().filter((b) => b.classList.contains("active"));
    expect(active.map((b) => b.dataset["section"])).toEqual(["heats-section"]);
    expect(active[0].getAttribute("aria-current")).toBe("true");
  });

  it("opens a section when it's clicked", () => {
    const clicked: string[] = [];
    component.itemClicked.subscribe((id) => clicked.push(id));
    items()[2].click();
    expect(clicked).toEqual(["points-scoring-section"]);
  });

  it("finds sections by name or group, and Enter opens the first one", () => {
    const clicked: string[] = [];
    component.itemClicked.subscribe((id) => clicked.push(id));
    const input = search("season");
    expect(items().map((b) => b.dataset["section"])).toEqual([
      "season-points-section",
    ]);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(clicked).toEqual(["season-points-section"]);
    // A group name finds all of its sections.
    search("points");
    expect(items().length).toBe(2);
  });

  it("says so when nothing matches", () => {
    search("zzz");
    expect(items().length).toBe(0);
    expect(
      fixture.nativeElement.querySelector(".section-nav-empty"),
    ).toBeTruthy();
  });

  it("shows On or Off next to the optional features", () => {
    fixture.componentRef.setInput("itemStates", {
      "points-scoring-section": false,
      "season-points-section": true,
    });
    fixture.detectChanges();
    const chips = Array.from(
      fixture.nativeElement.querySelectorAll(".section-nav-state"),
    ) as HTMLElement[];
    expect(chips.map((c) => c.textContent!.trim())).toEqual([
      "EDITOR_NAV_OFF",
      "EDITOR_NAV_ON",
    ]);
    expect(chips[0].classList).toContain("off");
  });

  it("has no bar unless it can fold", () => {
    expect(
      fixture.nativeElement.querySelector("#editor-section-nav-toggle"),
    ).toBeNull();
  });

  it("folds to a bar that names the section in view", () => {
    fixture.componentRef.setInput("collapsible", true);
    fixture.detectChanges();
    const bar = fixture.nativeElement.querySelector(
      "#editor-section-nav-toggle",
    ) as HTMLButtonElement;
    const titleRow = bar.querySelector(".nav-bar-title-row") as HTMLElement;
    const summary = bar.querySelector(".nav-bar-summary") as HTMLElement;
    expect(titleRow.textContent).toContain("EDITOR_NAV_TITLE");
    const count = bar.querySelector(".nav-bar-count") as HTMLElement;
    expect(count.textContent?.trim()).toMatch(/^\d+$/);
    expect(summary.textContent).toContain("Heats");
    expect(summary.textContent).not.toContain("EDITOR_NAV_SUMMARY");
    expect(bar.getAttribute("aria-expanded")).toBe("true");
    bar.click();
    fixture.detectChanges();
    expect(component.collapsed()).toBeTrue();
    expect(items().length).toBe(0);
    expect(bar.getAttribute("aria-expanded")).toBe("false");
    bar.click();
    fixture.detectChanges();
    expect(items().length).toBe(4);
  });

  describe("option search", () => {
    const sampleOptions: EditorNavOption[] = [
      {
        id: "min-lap-time-input",
        sectionId: "general-section",
        label: "Minimum Lap Time (s)",
        hint: "Lap filters",
      },
      {
        id: "drift-time-input",
        sectionId: "general-section",
        label: "Drift Time (s)",
        hint: "Lap filters",
      },
      {
        id: "reverse-heats-input",
        sectionId: "heats-section",
        label: "Reverse Heats",
        hint: "Rotation",
      },
      {
        id: "heat-times-through-input",
        sectionId: "heats-section",
        label: "Heat Times Through",
        hint: "Rotation",
      },
      {
        id: "points-heat-fastest-lap-input",
        sectionId: "points-scoring-section",
        label: "Fastest Lap",
        hint: "Heat Bonuses",
      },
      {
        id: "season-overall-fastest-lap-input",
        sectionId: "season-points-section",
        label: "Fastest Lap",
        hint: "Overall Bonuses",
      },
    ];

    beforeEach(() => {
      fixture.componentRef.setInput("options", sampleOptions);
      fixture.componentRef.setInput("searchPlaceholderKey", "RE_NAV_SEARCH");
      fixture.componentRef.setInput("noMatchKey", "RE_NAV_NO_MATCH");
      fixture.detectChanges();
    });

    it("uses custom search placeholder and no-match keys", () => {
      const input = fixture.nativeElement.querySelector(
        "#editor-section-nav-search",
      ) as HTMLInputElement;
      expect(input.getAttribute("placeholder")).toBe("RE_NAV_SEARCH");
      search("zzz");
      const empty = fixture.nativeElement.querySelector(".section-nav-empty");
      expect(empty.textContent.trim()).toBe("RE_NAV_NO_MATCH");
    });

    it("returns multiple matching options across sections as the user types", () => {
      search("lap");
      const matches = items();
      expect(matches.map((b) => b.dataset["option"])).toEqual([
        "min-lap-time-input",
        "drift-time-input",
        "points-heat-fastest-lap-input",
        "season-overall-fastest-lap-input",
      ]);
      const headers = Array.from(
        fixture.nativeElement.querySelectorAll(".section-nav-group-label"),
      ).map((e: any) => e.textContent.trim());
      expect(headers).toEqual(["General", "Points Scoring", "Season Points"]);
    });

    it("supports multi-word filtering and highlights the clicked option", () => {
      const clicked: EditorNavOption[] = [];
      component.optionClicked.subscribe((opt) => clicked.push(opt));

      search("heat bonus");
      expect(items().map((b) => b.dataset["option"])).toEqual([
        "points-heat-fastest-lap-input",
      ]);

      items()[0].click();
      expect(clicked.length).toBe(1);
      expect(clicked[0].id).toBe("points-heat-fastest-lap-input");

      fixture.componentRef.setInput(
        "activeOptionId",
        "points-heat-fastest-lap-input",
      );
      fixture.detectChanges();
      expect(items()[0].classList).toContain("active");
    });

    it("emits the first matching option on Enter and clears via clear button", () => {
      const clicked: EditorNavOption[] = [];
      component.optionClicked.subscribe((opt) => clicked.push(opt));

      const input = search("reverse");
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      expect(clicked.map((o) => o.id)).toEqual(["reverse-heats-input"]);

      const clearBtn = fixture.nativeElement.querySelector(
        "#editor-section-nav-clear",
      ) as HTMLButtonElement;
      expect(clearBtn).toBeTruthy();
      clearBtn.click();
      fixture.detectChanges();
      expect(input.value).toBe("");
      expect(items().length).toBe(4);
    });

    it("falls back to matching section names when no option inside matches", () => {
      search("general");
      expect(items().map((b) => b.dataset["option"])).toEqual([
        "general-section",
      ]);
    });

    it("defaults search placeholder and empty message to option keys when options are supplied", () => {
      const bareFixture = TestBed.createComponent(EditorSectionNavComponent);
      bareFixture.componentRef.setInput("groups", groups);
      bareFixture.componentRef.setInput("options", sampleOptions);
      bareFixture.detectChanges();

      const input = bareFixture.nativeElement.querySelector(
        "#editor-section-nav-search",
      ) as HTMLInputElement;
      expect(input.getAttribute("placeholder")).toBe("RE_NAV_SEARCH");

      input.value = "zzz";
      input.dispatchEvent(new Event("input"));
      bareFixture.detectChanges();
      const empty = bareFixture.nativeElement.querySelector(
        ".section-nav-empty",
      ) as HTMLElement;
      expect(empty.textContent?.trim()).toBe("RE_NAV_NO_MATCH");
    });

    it("jumps to the nearest matching option on Enter and cycles through matches", () => {
      const clicked: EditorNavOption[] = [];
      component.optionClicked.subscribe((opt) => clicked.push(opt));

      const nearestSpy = spyOn(
        EditorNavScroll,
        "nearestOption",
      ).and.returnValue(sampleOptions[4]);

      const input = search("lap");
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      expect(nearestSpy).toHaveBeenCalled();
      expect(clicked.map((o) => o.id)).toEqual([
        "points-heat-fastest-lap-input",
      ]);

      fixture.componentRef.setInput(
        "activeOptionId",
        "points-heat-fastest-lap-input",
      );
      fixture.detectChanges();
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      expect(clicked.map((o) => o.id)).toEqual([
        "points-heat-fastest-lap-input",
        "season-overall-fastest-lap-input",
      ]);

      fixture.componentRef.setInput(
        "activeOptionId",
        "season-overall-fastest-lap-input",
      );
      fixture.detectChanges();
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", shiftKey: true }),
      );
      expect(clicked.map((o) => o.id)).toEqual([
        "points-heat-fastest-lap-input",
        "season-overall-fastest-lap-input",
        "points-heat-fastest-lap-input",
      ]);
    });

    it("matches keywords by word prefix without false substring hits in prose hints", () => {
      fixture.componentRef.setInput("options", [
        ...sampleOptions,
        {
          id: "tech-flags-after-each-heat-input",
          sectionId: "general-section",
          label: "Also show the flags after each heat",
          hint: "Tech Inspection Flags",
          keywords:
            "Off: the flags only show once the race is over, so a racer can't see a flag coming and ease off.",
        },
        {
          id: "auto-yellow-on-min-lap-time-input",
          sectionId: "general-section",
          label: "Auto Yellow",
          hint: "Lap filters",
          keywords:
            "Trigger a yellow flag or pause when a lap is under min lap time",
        },
      ]);
      fixture.detectChanges();

      search("min");
      expect(items().map((b) => b.dataset["option"])).toEqual([
        "min-lap-time-input",
        "auto-yellow-on-min-lap-time-input",
      ]);
    });
  });
});

describe("EditorSectionNavComponent parts under a section", () => {
  let fixture: ComponentFixture<EditorSectionNavComponent>;
  let component: EditorSectionNavComponent;

  const groups: EditorNavGroup[] = [
    {
      id: "hardware",
      label: "Hardware",
      items: [
        { id: "add", label: "Add hardware" },
        {
          id: "interface-arduino-0",
          label: "Arduino 1",
          children: [
            { id: "arduino-main-section-0", label: "Main settings" },
            { id: "arduino-wiring-section-0", label: "Wiring" },
          ],
        },
        {
          id: "interface-ds-1",
          label: "DS 1",
          children: [{ id: "ds-lanes-1", label: "Lane status" }],
        },
      ],
    },
  ];

  const children = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll(".section-nav-child"),
    ) as HTMLButtonElement[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditorSectionNavComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: { translate: (k: string) => k },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EditorSectionNavComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput("groups", groups);
    fixture.detectChanges();
  });

  it("lists each section's parts right under it", () => {
    const all = Array.from(
      fixture.nativeElement.querySelectorAll(".section-nav-item"),
    ) as HTMLElement[];
    expect(all.map((b) => b.textContent?.trim())).toEqual([
      "Add hardware",
      "Arduino 1",
      "Main settings",
      "Wiring",
      "DS 1",
      "Lane status",
    ]);
    expect(children().map((c) => c.getAttribute("data-child"))).toEqual([
      "arduino-main-section-0",
      "arduino-wiring-section-0",
      "ds-lanes-1",
    ]);
  });

  it("opens a part like a found option: its section and its element", () => {
    const picked: EditorNavOption[] = [];
    component.optionClicked.subscribe((o) => picked.push(o));
    children()[1].click();
    expect(picked).toEqual([
      {
        id: "arduino-wiring-section-0",
        sectionId: "interface-arduino-0",
        label: "Wiring",
      },
    ]);
  });

  it("highlights the part last opened", () => {
    fixture.componentRef.setInput("activeOptionId", "ds-lanes-1");
    fixture.detectChanges();
    const active = children().filter((c) => c.classList.contains("active"));
    expect(active.map((c) => c.getAttribute("data-child"))).toEqual([
      "ds-lanes-1",
    ]);
    expect(active[0].getAttribute("aria-current")).toBe("true");
  });

  it("finds a part by name and keeps every part of a matching section", () => {
    const input = fixture.nativeElement.querySelector(
      "#editor-section-nav-search",
    ) as HTMLInputElement;
    input.value = "wiring";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(children().map((c) => c.textContent?.trim())).toEqual(["Wiring"]);

    input.value = "arduino";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(children().map((c) => c.textContent?.trim())).toEqual([
      "Main settings",
      "Wiring",
    ]);
  });

  it("renders, emits, and filters nested sub-expanders inside a child item", () => {
    fixture.componentRef.setInput("groups", [
      {
        id: "hardware",
        label: "Hardware",
        items: [
          {
            id: "interface-arduino-0",
            label: "Arduino 1",
            children: [
              {
                id: "arduino-pin-layout-0",
                label: "Pin Layout",
                children: [
                  { id: "arduino-digital-0", label: "Digital Pins" },
                  { id: "arduino-analog-0", label: "Analog Pins" },
                ],
              },
            ],
          },
        ],
      },
    ]);
    fixture.detectChanges();

    const sub = fixture.nativeElement.querySelector(
      "[data-child='arduino-digital-0']",
    ) as HTMLButtonElement;
    expect(sub).not.toBeNull();
    expect(sub.classList.contains("section-nav-grandchild")).toBeTrue();

    const picked: EditorNavOption[] = [];
    component.optionClicked.subscribe((o) => picked.push(o));
    sub.click();
    expect(picked).toEqual([
      {
        id: "arduino-digital-0",
        sectionId: "interface-arduino-0",
        label: "Digital Pins",
      },
    ]);

    const input = fixture.nativeElement.querySelector(
      "#editor-section-nav-search",
    ) as HTMLInputElement;
    input.value = "digital";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(children().map((c) => c.textContent?.trim())).toEqual([
      "Pin Layout",
      "Digital Pins",
    ]);
  });
});

@Component({
  standalone: true,
  imports: [EditorSectionNavComponent],
  template: `
    <div
      class="scroll-host"
      style="height: 160px; overflow-y: auto; position: relative;"
    >
      <app-editor-section-nav
        [groups]="groups"
        [activeId]="activeId"
        [activeOptionId]="activeOptionId"
        [collapsible]="collapsible"
        [(collapsed)]="collapsed"
      ></app-editor-section-nav>
    </div>
  `,
})
class ScrollHostComponent {
  groups: EditorNavGroup[] = [
    {
      id: "g1",
      label: "Group 1",
      items: Array.from({ length: 8 }, (_, i) => ({
        id: `sec-${i}`,
        label: `Section ${i}`,
        ...(i === 7
          ? {
              children: [
                { id: "child-7a", label: "Child 7a" },
                { id: "child-7b", label: "Child 7b" },
              ],
            }
          : {}),
      })),
    },
  ];
  activeId: string | null = "sec-0";
  activeOptionId: string | null = null;
  collapsible = false;
  collapsed = false;
}

describe("EditorSectionNavComponent scrolling active item into view", () => {
  let fixture: ComponentFixture<ScrollHostComponent>;
  let host: ScrollHostComponent;
  let scrollHost: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScrollHostComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: {
            translate: (k: string) => k,
            getCurrentLanguage: () => ({ subscribe: () => ({}) }),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ScrollHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    scrollHost = fixture.nativeElement.querySelector(".scroll-host");
  });

  it("scrolls an off-screen active section into view and keeps visible ones still", () => {
    const scrollSpy = spyOn(scrollHost, "scrollTo").and.callFake(((
      opts: ScrollToOptions,
    ) => {
      if (typeof opts?.top === "number") scrollHost.scrollTop = opts.top;
    }) as any);

    // Selecting an already-visible section near the top does not scroll.
    host.activeId = "sec-1";
    fixture.detectChanges();
    expect(scrollSpy).not.toHaveBeenCalled();

    // Selecting a section off-screen below scrolls it into view.
    host.activeId = "sec-7";
    host.activeOptionId = "child-7b";
    fixture.detectChanges();
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    const childBtn = fixture.nativeElement.querySelector(
      '[data-child="child-7b"]',
    ) as HTMLElement;
    const hostRect = scrollHost.getBoundingClientRect();
    const childRect = childBtn.getBoundingClientRect();
    expect(childRect.bottom).toBeLessThanOrEqual(hostRect.bottom);
    expect(childRect.top).toBeGreaterThanOrEqual(hostRect.top);

    // Selecting the first section (now off-screen above) scrolls back up.
    scrollSpy.calls.reset();
    host.activeId = "sec-0";
    host.activeOptionId = null;
    fixture.detectChanges();
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    const firstBtn = fixture.nativeElement.querySelector(
      '[data-section="sec-0"]',
    ) as HTMLElement;
    expect(firstBtn.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      scrollHost.getBoundingClientRect().top,
    );
  });

  it("does not scroll while collapsed and scrolls active item into view when expanded", () => {
    host.collapsible = true;
    host.collapsed = true;
    fixture.detectChanges();

    const scrollSpy = spyOn(scrollHost, "scrollTo").and.callFake(((
      opts: ScrollToOptions,
    ) => {
      if (typeof opts?.top === "number") scrollHost.scrollTop = opts.top;
    }) as any);

    host.activeId = "sec-7";
    fixture.detectChanges();
    expect(scrollSpy).not.toHaveBeenCalled();

    host.collapsed = false;
    fixture.detectChanges();
    expect(scrollSpy).toHaveBeenCalledTimes(1);
  });
});
