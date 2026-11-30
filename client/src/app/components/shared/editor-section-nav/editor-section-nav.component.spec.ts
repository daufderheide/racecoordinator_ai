import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import {
  EditorNavGroup,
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
});
