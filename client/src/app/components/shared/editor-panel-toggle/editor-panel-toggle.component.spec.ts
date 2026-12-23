import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslationService } from "@app/services/translation.service";

import {
  EDITOR_PANEL_COLLAPSED_KEY,
  EditorPanelToggleComponent,
} from "./editor-panel-toggle.component";

describe("EditorPanelToggleComponent", () => {
  let fixture: ComponentFixture<EditorPanelToggleComponent>;
  let component: EditorPanelToggleComponent;

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector(
      '[data-testid="editor-panel-toggle"]',
    );
  }

  beforeEach(async () => {
    localStorage.removeItem(EDITOR_PANEL_COLLAPSED_KEY);
    await TestBed.configureTestingModule({
      imports: [EditorPanelToggleComponent],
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
  });

  afterEach(() => {
    localStorage.removeItem(EDITOR_PANEL_COLLAPSED_KEY);
  });

  function create(): void {
    fixture = TestBed.createComponent(EditorPanelToggleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it("starts open with a Hide button", () => {
    create();
    expect(component.collapsed()).toBeFalse();
    expect(button().getAttribute("aria-expanded")).toBe("true");
    expect(button().getAttribute("aria-label")).toBe("EDITOR_PANEL_HIDE");
    expect(button().textContent).toContain("keyboard_double_arrow_left");
  });

  it("folds on click, shows the rail label and remembers it", () => {
    create();
    button().click();
    fixture.detectChanges();
    expect(component.collapsed()).toBeTrue();
    expect(button().getAttribute("aria-label")).toBe("EDITOR_PANEL_SHOW");
    expect(button().querySelector(".rail-label")?.textContent).toContain(
      "EDITOR_NAV_TITLE",
    );
    expect(localStorage.getItem(EDITOR_PANEL_COLLAPSED_KEY)).toBe("true");
  });

  it("unfolds on a second click", () => {
    create();
    component.toggle();
    component.toggle();
    expect(component.collapsed()).toBeFalse();
    expect(localStorage.getItem(EDITOR_PANEL_COLLAPSED_KEY)).toBe("false");
  });

  it("starts folded when it was folded before", () => {
    localStorage.setItem(EDITOR_PANEL_COLLAPSED_KEY, "true");
    create();
    expect(component.collapsed()).toBeTrue();
  });

  it("emits the change for two-way binding", () => {
    create();
    const seen: boolean[] = [];
    component.collapsed.subscribe((v) => seen.push(v));
    component.toggle();
    expect(seen).toEqual([true]);
  });
});
