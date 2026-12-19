import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";
import { TranslationServiceMock } from "@app/testing/translation-service.mock";

import {
  EntityOverviewComponent,
  OverviewCard,
  OverviewFilter,
  OverviewSort,
} from "./entity-overview.component";

const card = (
  id: string,
  name: string,
  extra: Partial<OverviewCard> = {},
): OverviewCard => ({
  id,
  name,
  sub: "",
  image: "",
  chips: [],
  stats: [],
  filterKeys: [],
  sortValues: { name },
  ...extra,
});

const CARDS: OverviewCard[] = [
  card("c", "Cleo", {
    sub: "Fast",
    filterKeys: ["kids"],
    sortValues: { name: "Cleo", elo: 1500, best: 5.2 },
  }),
  card("a", "Ann", {
    sub: "Speedy",
    filterKeys: ["pro"],
    sortValues: { name: "Ann", elo: 1600, best: 4.9 },
  }),
  card("b", "Bob", {
    filterKeys: ["kids", "pro"],
    sortValues: { name: "Bob", elo: 1400, best: 6.1 },
  }),
];

const FILTERS: OverviewFilter[] = [
  { id: "kids", label: "Kids", color: "#f00" },
  { id: "pro", label: "Pro" },
];

const SORTS: OverviewSort[] = [
  { id: "name", labelKey: "OV_SORT_NAME" },
  { id: "elo", labelKey: "OV_SORT_ELO" },
  { id: "best", labelKey: "OV_SORT_BEST_LAP", asc: true },
];

describe("EntityOverviewComponent", () => {
  let fixture: ComponentFixture<EntityOverviewComponent>;
  let component: EntityOverviewComponent;
  let el: HTMLElement;
  const STORAGE = "overview_view_spec";

  function create(inputs: Record<string, unknown> = {}): void {
    fixture = TestBed.createComponent(EntityOverviewComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.componentRef.setInput("cards", CARDS);
    fixture.componentRef.setInput("filters", FILTERS);
    fixture.componentRef.setInput("sorts", SORTS);
    fixture.componentRef.setInput("newKey", "OV_NEW_DRIVER");
    fixture.componentRef.setInput("searchKey", "OV_SEARCH");
    fixture.componentRef.setInput("countKey", "OV_COUNT");
    fixture.componentRef.setInput("storageKey", "spec");
    for (const [k, v] of Object.entries(inputs)) {
      fixture.componentRef.setInput(k, v);
    }
    fixture.detectChanges();
  }

  const shownIds = () => component.shown().map((c) => c.id);
  const cardButtons = () =>
    Array.from(
      el.querySelectorAll<HTMLButtonElement>("[data-testid^='overview-card-']"),
    );
  const buttonByText = (sel: string, text: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>(sel)).find(
      (b) => b.textContent?.trim() === text,
    )!;

  beforeEach(async () => {
    localStorage.removeItem(STORAGE);
    await TestBed.configureTestingModule({
      imports: [EntityOverviewComponent],
      providers: [
        { provide: TranslationService, useClass: TranslationServiceMock },
      ],
    }).compileComponents();
  });

  afterEach(() => localStorage.removeItem(STORAGE));

  it("shows every card sorted by name", () => {
    create();
    expect(shownIds()).toEqual(["a", "b", "c"]);
    expect(cardButtons().map((b) => b.dataset["testid"])).toEqual([
      "overview-card-a",
      "overview-card-b",
      "overview-card-c",
    ]);
  });

  it("search narrows by name and sub text, case-insensitive", () => {
    create();
    component.search.set("  SPEEDY ");
    expect(shownIds()).toEqual(["a"]);
    component.search.set("o");
    expect(shownIds()).toEqual(["b", "c"]);
    component.search.set("zzz");
    fixture.detectChanges();
    expect(cardButtons().length).toBe(0);
    expect(el.querySelector(".ov-empty")?.textContent).toContain(
      "OV_NONE_FOUND",
    );
  });

  it("typing in the search box filters the cards", async () => {
    create();
    const input = el.querySelector<HTMLInputElement>("#overview-search")!;
    input.value = "bob";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(component.search()).toBe("bob");
    expect(cardButtons().length).toBe(1);
  });

  it("filter chips narrow the cards and toggle off again", () => {
    create();
    buttonByText(".ov-chip", "Kids").click();
    fixture.detectChanges();
    expect(component.filter()).toBe("kids");
    expect(shownIds()).toEqual(["b", "c"]);
    expect(buttonByText(".ov-chip", "Kids").classList).toContain("on");

    buttonByText(".ov-chip", "Kids").click();
    fixture.detectChanges();
    expect(component.filter()).toBeNull();
    expect(shownIds()).toEqual(["a", "b", "c"]);
  });

  it("the All chip clears the filter", () => {
    create();
    component.toggleFilter("pro");
    expect(shownIds()).toEqual(["a", "b"]);
    buttonByText(".ov-chip", "OV_ALL").click();
    expect(component.filter()).toBeNull();
  });

  it("combines search and filter", () => {
    create();
    component.toggleFilter("kids");
    component.search.set("cle");
    expect(shownIds()).toEqual(["c"]);
  });

  it("hides the filter bar without filters", () => {
    create({ filters: [] });
    expect(el.querySelector(".ov-filters")).toBeNull();
  });

  it("sorts numbers high first, or low first when asc", () => {
    create();
    buttonByText(".ov-sort button", "OV_SORT_ELO").click();
    fixture.detectChanges();
    expect(component.sort()).toBe("elo");
    expect(shownIds()).toEqual(["a", "c", "b"]);
    expect(cardButtons()[0].dataset["testid"]).toBe("overview-card-a");

    buttonByText(".ov-sort button", "OV_SORT_BEST_LAP").click();
    expect(shownIds()).toEqual(["a", "c", "b"]);
    component.sort.set("best");
    fixture.componentRef.setInput("cards", [
      ...CARDS,
      card("d", "Dee", { sortValues: { name: "Dee", best: 3 } }),
    ]);
    expect(shownIds()).toEqual(["d", "a", "c", "b"]);
  });

  it("falls back to name order for ties and missing values", () => {
    create({
      cards: [
        card("z", "Zed", { sortValues: { name: "Zed", elo: 5 } }),
        card("y", "Yan", { sortValues: { name: "Yan", elo: 5 } }),
        card("x", "Xi", { sortValues: { name: "Xi" } }),
      ],
    });
    component.sort.set("elo");
    expect(shownIds()).toEqual(["x", "y", "z"]);
  });

  it("clicking a card emits open with its id", () => {
    create();
    const opened: string[] = [];
    component.open.subscribe((id) => opened.push(id));
    el.querySelector<HTMLButtonElement>(
      "[data-testid='overview-card-b']",
    )!.click();
    expect(opened).toEqual(["b"]);
  });

  it("the new card emits create", () => {
    create();
    let created = 0;
    component.create.subscribe(() => created++);
    const btn = el.querySelector<HTMLButtonElement>("#overview-new")!;
    expect(btn.textContent).toContain("OV_NEW_DRIVER");
    btn.click();
    expect(created).toBe(1);
  });

  it("disables the new card when disabled", () => {
    create({ disabled: true });
    expect(
      el.querySelector<HTMLButtonElement>("#overview-new")!.disabled,
    ).toBeTrue();
  });

  it("view toggle switches to list and persists it", () => {
    create();
    expect(component.view()).toBe("cards");
    el.querySelector<HTMLButtonElement>(
      "button[aria-label='OV_VIEW_LIST']",
    )!.click();
    fixture.detectChanges();
    expect(component.view()).toBe("list");
    expect(el.querySelector(".ov")!.classList).toContain("list");
    expect(localStorage.getItem(STORAGE)).toBe("list");

    component.setView("cards");
    expect(localStorage.getItem(STORAGE)).toBe("cards");
  });

  it("restores the saved view on init", () => {
    localStorage.setItem(STORAGE, "list");
    create();
    expect(component.view()).toBe("list");
  });

  it("ignores an unknown saved view", () => {
    localStorage.setItem(STORAGE, "weird");
    create();
    expect(component.view()).toBe("cards");
  });

  it("shows the count of shown cards", () => {
    create();
    const translate = TestBed.inject(TranslationService)
      .translate as jasmine.Spy;
    component.toggleFilter("pro");
    fixture.detectChanges();
    expect(translate).toHaveBeenCalledWith("OV_COUNT", { n: 2 });
  });

  it("shows a medal for the top three only", () => {
    create({
      cards: [card("a", "Ann", { rank: 1 }), card("b", "Bob", { rank: 4 })],
    });
    const medals = el.querySelectorAll(".ov-medal");
    expect(medals.length).toBe(1);
    expect(medals[0].textContent).toContain("#1");
  });

  it("draws a car picture placeholder in car look", () => {
    create({ look: "car", cards: [card("a", "Ann")] });
    expect(el.querySelector(".ov-pic svg")).not.toBeNull();
    expect(el.querySelector(".ov-av")).toBeNull();
    expect(el.querySelector(".ov")!.getAttribute("data-look")).toBe("car");
  });

  it("draws a Material icon per card in icon look", () => {
    create({
      look: "icon",
      cards: [card("a", "Alpha", { icon: "route" }), card("b", "Bravo")],
    });
    const icons = el.querySelectorAll(".ov-ico .material-icons");
    expect(icons.length).toBe(2);
    expect(icons[0].textContent!.trim()).toBe("route");
    expect(icons[1].textContent!.trim()).toBe("description");
    expect(el.querySelector(".ov-av")).toBeNull();
    expect(el.querySelector(".ov-pic")).toBeNull();
    expect(el.querySelector(".ov")!.getAttribute("data-look")).toBe("icon");
  });

  it("renders coloured dots with their text", () => {
    create({
      cards: [
        card("a", "Track", {
          dots: [
            {
              color: "rgb(255, 0, 0)",
              text: "1",
              textColor: "rgb(255, 255, 255)",
            },
            { color: "rgb(0, 0, 255)" },
          ],
        }),
        card("b", "No dots"),
      ],
    });
    const dots = el.querySelectorAll<HTMLElement>(".ov-dots i");
    expect(dots.length).toBe(2);
    expect(dots[0].style.background).toContain("rgb(255, 0, 0)");
    expect(dots[0].style.color).toBe("rgb(255, 255, 255)");
    expect(dots[0].textContent).toBe("1");
    expect(dots[1].textContent).toBe("");
    expect(el.querySelectorAll(".ov-dots").length).toBe(1);
  });

  it("renders image, chips, stats and members", () => {
    create({
      cards: [
        card("a", "Ann", {
          image: "http://s/a.png",
          chips: [{ text: "Kids", color: "#f00" }, { text: "Plain" }],
          stats: [{ labelKey: "OV_STAT_ELO", value: "1500" }],
          members: ["http://s/m1.png", "http://s/m2.png"],
        }),
      ],
    });
    expect(el.querySelector<HTMLImageElement>(".ov-av img")!.src).toBe(
      "http://s/a.png",
    );
    const tags = el.querySelectorAll(".ov-tag");
    expect(tags.length).toBe(2);
    expect(tags[0].classList).toContain("colored");
    expect(tags[1].classList).not.toContain("colored");
    expect(el.querySelector(".ov-stats")!.textContent).toContain("1500");
    expect(el.querySelectorAll(".ov-members img").length).toBe(2);
  });
});
