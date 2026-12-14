import {
  Component,
  computed,
  ElementRef,
  input,
  model,
  output,
  signal,
  ViewChild,
} from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/** A group of sections in the editor menu, such as "Points". */
/** One entry of a section list: an element id and its label. */
export interface EditorTab {
  id: string;
  label: string;
  active?: boolean;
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
  imports: [TranslatePipe],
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
  readonly searchPlaceholderKey = input("EDITOR_NAV_SEARCH");
  readonly noMatchKey = input("EDITOR_NAV_NO_MATCH");
  readonly itemClicked = output<string>();
  readonly optionClicked = output<EditorNavOption>();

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

      const results: EditorNavOptionGroup[] = [];
      for (const group of this.groups()) {
        for (const section of group.items) {
          const matched = allOptions.filter(
            (opt) =>
              opt.sectionId === section.id &&
              matchesAll(
                [opt.label, opt.hint, opt.keywords]
                  .filter(Boolean)
                  .join(" ")
                  .toLowerCase(),
              ),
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
    return this.groups()
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) =>
            i.label.toLowerCase().includes(q) ||
            g.label.toLowerCase().includes(q),
        ),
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

  /** Enter opens the first option or section found. */
  protected onSearchEnter(): void {
    if (this.isOptionSearchActive()) {
      const first = this.optionSearchResults()[0]?.items[0];
      if (first) this.optionClicked.emit(first);
      return;
    }
    const first = this.visibleGroups()[0]?.items[0];
    if (first) this.itemClicked.emit(first.id);
  }

  protected onItemClick(id: string): void {
    this.itemClicked.emit(id);
  }

  protected onOptionClick(option: EditorNavOption): void {
    this.optionClicked.emit(option);
  }
}
