import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  ViewChild,
} from "@angular/core";
import { EditorNavScroll } from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import { FitTextDirective } from "@app/directives/fit-text.directive";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/** A group of sections in the editor menu, such as "Points". */
/** One entry of a section list: an element id and its label. */
export interface EditorTab {
  id: string;
  label: string;
  active?: boolean;
  /**
   * Parts inside the section (such as an interface's Main settings and Wiring), listed under it
   * in the menu. A click opens the section and scrolls to the part, like a found option.
   */
  children?: EditorTab[];
}

export interface EditorNavGroup {
  id: string;
  label: string;
  items: EditorTab[];
}

/** A searchable configuration option belonging to a section in the editor menu. */
export interface EditorNavOption {
  /** Element id to scroll to and highlight inside the section. */
  id: string;
  /** The section id this option belongs to (e.g. "heats-section"). */
  sectionId: string;
  /** Display label of the option. */
  label: string;
  /** Secondary context (e.g. sub-group heading) shown next to or below the label. */
  hint?: string;
  /** Extra search terms matched alongside label and hint. */
  keywords?: string;
}

/** A section heading with its matching options in search results. */
export interface EditorNavOptionGroup {
  sectionId: string;
  sectionLabel: string;
  items: EditorNavOption[];
}

/**
 * An editor's section menu: the sections in groups, the one in view highlighted, and a box to find
 * a section or configuration option by name.
 */
@Component({
  standalone: true,
  selector: "app-editor-section-nav",
  templateUrl: "./editor-section-nav.component.html",
  styleUrls: ["./editor-section-nav.component.css"],
  imports: [TranslatePipe, FitTextDirective],
})
export class EditorSectionNavComponent {
  readonly groups = input<EditorNavGroup[]>([]);
  /** Searchable config options across sections; when provided, typing searches options. */
  readonly options = input<EditorNavOption[]>([]);
  /** The section in view. */
  readonly activeId = input<string | null>(null);
  /** The last option picked from search results. */
  readonly activeOptionId = input<string | null>(null);
  /** On or off, for sections that are optional features; shown next to their name. */
  readonly itemStates = input<Record<string, boolean>>({});
  /** The menu can fold away to one line that names the section in view. */
  readonly collapsible = input(false);
  readonly collapsed = model(false);
  readonly searchPlaceholderKey = input<string>();
  readonly noMatchKey = input<string>();
  /** Optional selector of the scrolling container, used to pick the nearest search match. */
  readonly scrollContainer = input<string>();
  readonly itemClicked = output<string>();
  readonly optionClicked = output<EditorNavOption>();

  private readonly hostEl = inject(ElementRef<HTMLElement>);

  constructor() {
    afterRenderEffect(() => {
      const activeId = this.activeId();
      const activeOptionId = this.activeOptionId();
      const collapsed = this.collapsible() && this.collapsed();
      this.groups();
      this.query();
      if (collapsed || (!activeId && !activeOptionId)) return;
      const nav = this.hostEl.nativeElement;
      const target =
        (activeOptionId
          ? (nav.querySelector(
              ".section-nav-child.active, .section-nav-option-item.active",
            ) as HTMLElement | null)
          : null) ??
        (nav.querySelector(".section-nav-item.active") as HTMLElement | null);
      EditorNavScroll.scrollItemIntoView(target);
    });
  }

  protected readonly effectiveSearchPlaceholderKey = computed(
    () =>
      this.searchPlaceholderKey() ??
      (this.options().length > 0 ? "RE_NAV_SEARCH" : "EDITOR_NAV_SEARCH"),
  );

  protected readonly effectiveNoMatchKey = computed(
    () =>
      this.noMatchKey() ??
      (this.options().length > 0 ? "RE_NAV_NO_MATCH" : "EDITOR_NAV_NO_MATCH"),
  );

  @ViewChild("searchInput")
  private readonly searchInputRef?: ElementRef<HTMLInputElement>;

  /** The label of the section in view, for the folded menu. */
  protected readonly activeLabel = computed(() => {
    const id = this.activeId();
    for (const g of this.groups()) {
      const item = g.items.find((i) => i.id === id);
      if (item) return item.label;
    }
    return "";
  });

  protected readonly sectionCount = computed(() =>
    this.groups().reduce((n, g) => n + g.items.length, 0),
  );

  protected toggleCollapsed(): void {
    this.collapsed.set(!this.collapsed());
  }

  protected stateOf(id: string): boolean | undefined {
    return this.itemStates()[id];
  }

  protected readonly query = signal("");

  protected readonly isOptionSearchActive = computed(
    () => this.options().length > 0 && this.query().trim().length > 0,
  );

  /** Matching config options grouped by section when searching with an options catalog. */
  protected readonly optionSearchResults = computed<EditorNavOptionGroup[]>(
    () => {
      const q = this.query().trim().toLowerCase();
      const allOptions = this.options();
      if (!q || allOptions.length === 0) return [];
      const tokens = q.split(/\s+/).filter(Boolean);
      const matchesAll = (text: string) =>
        tokens.every((t) => text.includes(t));
      const toWords = (text: string) =>
        text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
      const matchesOption = (opt: EditorNavOption) => {
        const labelAndHint = [opt.label, opt.hint]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const kwLower = (opt.keywords ?? "").toLowerCase();
        const kwWords = kwLower ? toWords(kwLower) : [];
        const kwChunks = kwLower ? kwLower.split(/\s+/).filter(Boolean) : [];
        return tokens.every(
          (t) =>
            labelAndHint.includes(t) ||
            kwWords.some((w) => w.startsWith(t)) ||
            kwChunks.some((c) => c.startsWith(t)),
        );
      };

      const results: EditorNavOptionGroup[] = [];
      for (const group of this.groups()) {
        for (const section of group.items) {
          const matched = allOptions.filter(
            (opt) => opt.sectionId === section.id && matchesOption(opt),
          );
          if (matched.length > 0) {
            results.push({
              sectionId: section.id,
              sectionLabel: section.label,
              items: matched,
            });
          } else if (
            matchesAll(`${section.label} ${group.label}`.toLowerCase())
          ) {
            results.push({
              sectionId: section.id,
              sectionLabel: section.label,
              items: [
                {
                  id: section.id,
                  sectionId: section.id,
                  label: section.label,
                },
              ],
            });
          }
        }
      }
      return results;
    },
  );

  /** The groups with only the sections matching the search; empty groups are left out. */
  protected readonly visibleGroups = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.groups();
    const has = (text: string) => text.toLowerCase().includes(q);
    const filterTab = (tab: EditorTab): EditorTab | null => {
      if (has(tab.label)) return tab;
      if (!tab.children?.length) return null;
      const matched = tab.children
        .map(filterTab)
        .filter((c): c is EditorTab => c !== null);
      return matched.length > 0 ? { ...tab, children: matched } : null;
    };
    return this.groups()
      .map((g) => ({
        ...g,
        items: has(g.label)
          ? g.items
          : g.items.map(filterTab).filter((i): i is EditorTab => i !== null),
      }))
      .filter((g) => g.items.length > 0);
  });

  protected onSearch(value: string): void {
    this.query.set(value);
  }

  protected clearSearch(): void {
    this.query.set("");
    this.searchInputRef?.nativeElement?.focus();
  }

  /**
   * Enter jumps to the nearest matching option (minimizing scrolling) on first press,
   * or cycles to the next (Shift+Enter: previous) match when an option is already active.
   */
  protected onSearchEnter(reverse = false): void {
    if (this.isOptionSearchActive()) {
      const flat = this.optionSearchResults().flatMap((g) => g.items);
      if (flat.length === 0) return;

      const activeId = this.activeOptionId();
      const activeIdx = activeId
        ? flat.findIndex((o) => o.id === activeId)
        : -1;
      let target: EditorNavOption | undefined;
      if (activeIdx >= 0 && flat.length > 1) {
        const step = reverse ? -1 : 1;
        target = flat[(activeIdx + step + flat.length) % flat.length];
      } else {
        target =
          EditorNavScroll.nearestOption(flat, this.resolveScrollContainer()) ??
          flat[0];
      }
      if (target) this.optionClicked.emit(target);
      return;
    }
    const first = this.visibleGroups()[0]?.items[0];
    if (first) this.itemClicked.emit(first.id);
  }

  private resolveScrollContainer(): Element | null {
    const selector = this.scrollContainer();
    if (selector) return document.querySelector(selector);
    return (
      this.hostEl.nativeElement
        .closest(".content-split")
        ?.querySelector(".sections-wrapper") ?? null
    );
  }

  protected onItemClick(id: string): void {
    this.itemClicked.emit(id);
  }

  protected onOptionClick(option: EditorNavOption): void {
    this.optionClicked.emit(option);
  }

  /** A part of a section: opened and scrolled to like a found option. */
  protected onChildClick(parent: EditorTab, child: EditorTab): void {
    this.optionClicked.emit({
      id: child.id,
      sectionId: parent.id,
      label: child.label,
    });
  }
}
