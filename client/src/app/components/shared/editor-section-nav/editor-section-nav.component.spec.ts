import { ComponentFixture, TestBed } from "@angular/core/testing";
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
  });
});
