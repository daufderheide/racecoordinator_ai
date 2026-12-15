import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  viewChild,
} from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  isTypingTarget,
  KeyboardShortcutsService,
  shortcutCaps,
  ShortcutGroup,
} from "@app/services/keyboard-shortcuts.service";

/**
 * The keyboard shortcuts sheet: the shortcuts of the page on screen first,
 * then the ones that work everywhere. Opens with the ? key or from the Help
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
  /** Read again each time the sheet opens, so it shows the page as it is. */
  readonly groups = computed<ShortcutGroup[]>(() =>
    this.isOpen() ? this.shortcuts.groups() : [],
  );

  readonly caps = shortcutCaps;

  private readonly onKey = (event: KeyboardEvent) => this.handleKey(event);

  constructor() {
    window.addEventListener("keydown", this.onKey, true);
    effect(() => {
      if (this.isOpen()) {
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
