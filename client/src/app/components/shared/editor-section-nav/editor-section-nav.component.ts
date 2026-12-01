import { Component, computed, input, output, signal } from "@angular/core";
import { EditorTab } from "@app/components/shared/editor-tabs/editor-tabs.component";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/** A group of sections in the editor menu, such as "Points". */
export interface EditorNavGroup {
  id: string;
  label: string;
  items: EditorTab[];
}

/**
 * An editor's section menu: the sections in groups, the one in view highlighted, and a box to find a
 * section by name. Replaces the row of tabs above the settings, which grew to three rows.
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
  /** The section in view. */
  readonly activeId = input<string | null>(null);
  readonly itemClicked = output<string>();

  protected readonly query = signal("");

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

  /** Enter opens the first section found. */
  protected onSearchEnter(): void {
    const first = this.visibleGroups()[0]?.items[0];
    if (first) this.itemClicked.emit(first.id);
  }

  protected onItemClick(id: string): void {
    this.itemClicked.emit(id);
  }
}
