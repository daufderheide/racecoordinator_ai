import {
  Component,
  computed,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import { FitTextDirective } from "@app/directives/fit-text.directive";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/** One saved item in the list, such as a theme. */
export interface EditorSavedItem {
  id: string;
  name: string;
  /** A short tag shown next to the name, such as "Built-in". */
  tagKey?: string;
}

/** Above this many items the list gets a filter box. */
export const SAVED_LIST_FILTER_THRESHOLD = 6;

/**
 * The saved items of an editor (such as all themes) as a list in the side panel, so one click
 * opens another. The list can fold away to one line that names the open item.
 */
@Component({
  standalone: true,
  selector: "app-editor-saved-list",
  templateUrl: "./editor-saved-list.component.html",
  styleUrls: [
    "../editor-section-nav/editor-section-nav.component.css",
    "./editor-saved-list.component.css",
  ],
  imports: [TranslatePipe, FitTextDirective],
})
export class EditorSavedListComponent {
  readonly items = input<EditorSavedItem[]>([]);
  readonly selectedId = input<string | null | undefined>(null);
  readonly titleKey = input("EDITOR_SAVED_TITLE");
  readonly countKey = input("EDITOR_SAVED_COUNT");
  readonly filterPlaceholderKey = input("EDITOR_SAVED_FILTER");
  readonly icon = input("bookmarks");
  /** Shown when there is nothing saved yet. */
  readonly emptyKey = input("EDITOR_SAVED_EMPTY");
  readonly collapsed = model(false);
  readonly picked = output<string>();

  protected readonly query = signal("");

  protected readonly selectedName = computed(
    () => this.items().find((i) => i.id === this.selectedId())?.name ?? "",
  );

  protected readonly showFilter = computed(
    () => this.items().length > SAVED_LIST_FILTER_THRESHOLD,
  );

  protected readonly visibleItems = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.items();
    return this.items().filter((i) => i.name.toLowerCase().includes(q));
  });

  protected toggleCollapsed(): void {
    this.collapsed.set(!this.collapsed());
  }

  protected onFilter(value: string): void {
    this.query.set(value);
  }

  protected onPick(id: string): void {
    if (id !== this.selectedId()) this.picked.emit(id);
  }
}
