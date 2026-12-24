import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  signal,
  viewChild,
} from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  isTypingTarget,
  KeyboardShortcutsService,
  shortcutCaps,
  ShortcutGroup,
} from "@app/services/keyboard-shortcuts.service";
import { SHORTCUT_TABS, ShortcutTab } from "@app/services/page-shortcuts";

/** Which page's tab opens first when several pages registered keys. */
const TAB_PRIORITY: ShortcutTab["id"][] = [
  "layout",
  "raceday",
  "setup",
  "editors",
];

/**
 * The keyboard shortcuts sheet: one tab per page (Race Day setup, Race Day,
 * the editors, the Layout Editor) plus the keys that work everywhere. It
 * opens on the tab of the page on screen, which shows that page's keys as
 * they are right now; the other tabs list all of their page's keys. Opens with the ? key or from the Help
 * menu. While it is open, keys don't reach the page below (so Space can't
 * start a heat behind it).
 */
@Component({
  standalone: true,
  selector: "app-shortcuts-sheet",
  templateUrl: "./shortcuts-sheet.component.html",
  styleUrls: ["./shortcuts-sheet.component.css"],
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShortcutsSheetComponent implements OnDestroy {
  private readonly shortcuts = inject(KeyboardShortcutsService);
  private readonly zone = inject(NgZone);
  private readonly closeBtn = viewChild<ElementRef<HTMLElement>>("closeBtn");
  private lastFocus: HTMLElement | null = null;

  readonly isOpen = this.shortcuts.isOpen;
  readonly tabs = SHORTCUT_TABS;
  /** The tab picked by the user; null means the page on screen. */
  readonly picked = signal<ShortcutTab["id"] | null>(null);

  /** The tab of the page on screen (read each time the sheet opens). */
  readonly pageTab = computed<ShortcutTab["id"]>(() => {
    if (!this.isOpen()) return "everywhere";
    const live = this.shortcuts.livePages();
    for (const id of TAB_PRIORITY) {
      const tab = SHORTCUT_TABS.find((t) => t.id === id)!;
      if (tab.pages.some((p) => live.includes(p))) return id;
    }
    return "everywhere";
  });

  readonly activeTab = computed(() => this.picked() ?? this.pageTab());

  /** The groups of the open tab: live for the page on screen, else all. */
  readonly groups = computed<ShortcutGroup[]>(() => {
    if (!this.isOpen()) return [];
    const id = this.activeTab();
    if (id === "everywhere") return [this.shortcuts.everywhere()];
    const tab = SHORTCUT_TABS.find((t) => t.id === id)!;
    const live =
      id === this.pageTab() ? this.shortcuts.liveGroups(tab.pages) : [];
    return live.length ? live : tab.all();
  });

  selectTab(id: ShortcutTab["id"]): void {
    this.picked.set(id);
  }

  readonly caps = shortcutCaps;

  private readonly onKey = (event: KeyboardEvent) => this.handleKey(event);

  constructor() {
    window.addEventListener("keydown", this.onKey, true);
    effect(() => {
      if (this.isOpen()) {
        this.picked.set(null);
        this.lastFocus = document.activeElement as HTMLElement | null;
        setTimeout(() => this.closeBtn()?.nativeElement.focus());
      } else if (this.lastFocus) {
        this.lastFocus.focus?.();
        this.lastFocus = null;
      }
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener("keydown", this.onKey, true);
  }

  /** Runs before every other key handler of the app (capture phase). */
  handleKey(event: KeyboardEvent): void {
    if (this.isOpen()) {
      if (event.key === "Tab") return;
      event.stopImmediatePropagation();
      event.stopPropagation();
      // Enter / Space would press the close button; close here instead so
      // the key can't also reach the page (Space starts a heat on Race Day).
      if (["Escape", "?", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        this.zone.run(() => this.shortcuts.close());
      }
      return;
    }
    if (
      event.key === "?" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !isTypingTarget(document.activeElement)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      event.stopPropagation();
      this.zone.run(() => this.shortcuts.open());
    }
  }

  close(): void {
    this.shortcuts.close();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }
}
