import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import {
  EditorSavedItem,
  EditorSavedListComponent,
} from "./editor-saved-list.component";

describe("EditorSavedListComponent", () => {
  let fixture: ComponentFixture<EditorSavedListComponent>;
  let component: EditorSavedListComponent;

  const items = (n: number): EditorSavedItem[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `id${i}`,
      name: `Theme ${i}`,
      tagKey: i === 0 ? "THM_SAVED_BUILT_IN" : undefined,
    }));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditorSavedListComponent],
      providers: [
        {
          provide: TranslationService,
          useValue: {
            translate: (key: string) => key,
            getTranslationsLoaded: () => ({ subscribe: () => ({}) }),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EditorSavedListComponent);
    component = fixture.componentInstance;
  });

  function render(list: EditorSavedItem[], selectedId = "id1"): void {
    fixture.componentRef.setInput("items", list);
    fixture.componentRef.setInput("selectedId", selectedId);
    fixture.detectChanges();
  }

  const el = (): HTMLElement => fixture.nativeElement;
  const rows = (): HTMLButtonElement[] =>
    Array.from(el().querySelectorAll(".saved-list-item"));

  it("lists every item and marks the open one", () => {
    render(items(3));
    expect(rows().map((r) => r.textContent?.trim())).toEqual([
      jasmine.stringContaining("Theme 0") as any,
      "Theme 1",
      "Theme 2",
    ]);
    const active = el().querySelector(".saved-list-item.active");
    expect(active?.getAttribute("data-saved-id")).toBe("id1");
    expect(active?.getAttribute("aria-current")).toBe("true");
  });

  it("shows the tag next to a tagged item", () => {
    render(items(3));
    expect(
      rows()[0].querySelector(".section-nav-state")?.textContent,
    ).toContain("THM_SAVED_BUILT_IN");
    expect(rows()[1].querySelector(".section-nav-state")).toBeNull();
  });

  it("names the open item in the header bar", () => {
    render(items(3));
    expect(el().querySelector(".nav-bar-summary")?.textContent).toContain(
      "Theme 1",
    );
  });

  it("emits the id of another item when clicked", () => {
    render(items(3));
    const seen: string[] = [];
    component.picked.subscribe((id) => seen.push(id));
    rows()[2].click();
    rows()[1].click();
    expect(seen).toEqual(["id2"]);
  });

  it("has no filter box for a short list", () => {
    render(items(6));
    expect(
      el().querySelector('[data-testid="editor-saved-list-filter"]'),
    ).toBeNull();
  });

  it("filters a long list by name", () => {
    render(items(12));
    const input: HTMLInputElement = el().querySelector(
      '[data-testid="editor-saved-list-filter"]',
    )!;
    input.value = "theme 1";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(rows().map((r) => r.getAttribute("data-saved-id"))).toEqual([
      "id1",
      "id10",
      "id11",
    ]);
    input.value = "nothing";
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(rows().length).toBe(0);
    expect(el().querySelector(".section-nav-empty")).toBeTruthy();
  });

  it("folds to the header bar and back", () => {
    render(items(3));
    const bar: HTMLButtonElement = el().querySelector(
      '[data-testid="editor-saved-list-toggle"]',
    )!;
    bar.click();
    fixture.detectChanges();
    expect(component.collapsed()).toBeTrue();
    expect(bar.getAttribute("aria-expanded")).toBe("false");
    expect(rows().length).toBe(0);
    bar.click();
    fixture.detectChanges();
    expect(rows().length).toBe(3);
  });

  it("keeps item height and font readable without overlapping in a long scrollable list", () => {
    render(items(3));
    const taggedShortHeight = rows()[0].getBoundingClientRect().height;
    const untaggedShortHeight = rows()[1].getBoundingClientRect().height;
    const shortFontSize = getComputedStyle(rows()[1]).fontSize;

    render(items(29));
    const list = el().querySelector(".saved-list-items") as HTMLElement;
    const listRows = rows();
    expect(listRows.length).toBe(29);
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    expect(getComputedStyle(el()).flexShrink).toBe("0");

    for (let i = 0; i < listRows.length; i++) {
      const row = listRows[i];
      const rect = row.getBoundingClientRect();
      const expectedHeight = i === 0 ? taggedShortHeight : untaggedShortHeight;
      expect(getComputedStyle(row).flexShrink).toBe("0");
      expect(getComputedStyle(row).fontSize).toBe(shortFontSize);
      expect(rect.height).toBeCloseTo(expectedHeight, 1);
      expect(row.scrollHeight).toBeLessThanOrEqual(row.clientHeight + 1);
      if (i > 0) {
        const prevRect = listRows[i - 1].getBoundingClientRect();
        expect(rect.top).toBeGreaterThanOrEqual(prevRect.bottom);
      }
    }
  });

  it("shrinks long localized header titles to floor font and wraps cleanly beside count and chevron", () => {
    el().style.display = "block";
    el().style.width = "290px";
    fixture.componentRef.setInput("titleKey", "BASES DE DONNÉES ENREGISTRÉES");
    render(items(2));

    const titleEl = el().querySelector(".nav-bar-title") as HTMLElement;
    const countEl = el().querySelector(".nav-bar-count") as HTMLElement;
    const chevronEl = el().querySelector(".nav-bar-chevron") as HTMLElement;
    const fontPx = parseFloat(titleEl.style.fontSize);
    expect(fontPx).toBe(11);
    expect(fontPx).toBeLessThan(15);
    expect(getComputedStyle(titleEl).whiteSpace).toBe("normal");
    expect(titleEl.scrollWidth).toBeLessThanOrEqual(titleEl.clientWidth + 1);
    expect(titleEl.getBoundingClientRect().right).toBeLessThanOrEqual(
      countEl.getBoundingClientRect().left + 1,
    );
    expect(countEl.getBoundingClientRect().right).toBeLessThanOrEqual(
      chevronEl.getBoundingClientRect().left + 1,
    );
  });
});
