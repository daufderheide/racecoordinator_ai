import { Injectable, signal } from "@angular/core";

/** One line of the shortcuts sheet: what it does and its key(s). */
export interface ShortcutRow {
  /** Translation key of the action. */
  label: string;
  /** Text shown as is, instead of a translated label (layout buttons). */
  text?: string;
  /** One or more key combinations, e.g. ["Ctrl+Y", "Ctrl+Shift+Z"]. */
  keys: string[];
  /** How the keys are joined: "or" (default), "then", or side by side. */
  join?: "or" | "then" | "space";
}

/** A titled block of shortcuts on the sheet. */
export interface ShortcutGroup {
  id: string;
  /** Material icon name. */
  icon: string;
  /** Translation key of the title. */
  title: string;
  rows: ShortcutRow[];
}

/** Gives the shortcuts of a page; called each time the sheet opens. */
export type ShortcutProvider = () => ShortcutGroup[];

export const IS_MAC =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "");

/**
 * Splits a key combination into the key caps to draw. On a Mac, Ctrl is
 * shown as Cmd and Alt as Option, like the rest of the app does.
 */
export function shortcutCaps(combo: string, mac = IS_MAC): string[] {
  return combo
    .split("+")
    .map((k) => k.trim())
    .filter((k) => k.length > 0)
    .map((k) => {
      if (!mac) return k;
      if (k === "Ctrl") return "Cmd";
      if (k === "Alt") return "Option";
      return k;
    });
}

/** True while the user is typing in a box (shortcuts stay off then). */
export function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    (el as HTMLElement).isContentEditable === true
  );
}

/**
 * Keeps the keyboard shortcuts of the pages on screen and opens the
 * shortcuts sheet (Help → Keyboard Shortcuts, or the ? key).
 *
 * A page registers a provider while it is open; the sheet lists those groups
 * first and then the shortcuts that work everywhere.
 */
@Injectable({ providedIn: "root" })
export class KeyboardShortcutsService {
  readonly isOpen = signal(false);
  private readonly providers = new Map<string, ShortcutProvider>();

  /** Adds a page's shortcuts; call the returned function when it closes. */
  register(id: string, provider: ShortcutProvider): () => void {
    this.providers.set(id, provider);
    return () => {
      if (this.providers.get(id) === provider) this.providers.delete(id);
    };
  }

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    this.isOpen.update((v) => !v);
  }

  /**
   * The page's groups (only those with rows; the newest first, so an open
   * window comes before the page under it), then "Everywhere".
   */
  groups(): ShortcutGroup[] {
    const page: ShortcutGroup[] = [];
    for (const provider of [...this.providers.values()].reverse()) {
      for (const group of provider()) {
        if (group.rows.length) page.push(group);
      }
    }
    return [...page, this.everywhere()];
  }

  /** The ids of the pages on screen that registered keys, oldest first. */
  livePages(): string[] {
    return [...this.providers.keys()];
  }

  /** The groups (with rows) of the given pages, if they are on screen. */
  liveGroups(ids: string[]): ShortcutGroup[] {
    const out: ShortcutGroup[] = [];
    for (const id of ids) {
      for (const group of this.providers.get(id)?.() ?? []) {
        if (group.rows.length) out.push(group);
      }
    }
    return out;
  }

  everywhere(): ShortcutGroup {
    const rows: ShortcutRow[] = [
      { label: "KS_SHOW_LIST", keys: ["?"] },
      { label: "KS_CLOSE", keys: ["Esc"] },
    ];
    // Only the main menu bar moves with the arrow keys (not Race Day's).
    if (
      typeof document !== "undefined" &&
      document.getElementById("setup-menu-bar")
    ) {
      rows.push(
        { label: "KS_MENU_KEYBOARD", keys: ["Tab", "Enter"], join: "then" },
        { label: "KS_MENU_MOVE", keys: ["↑", "↓", "←", "→"], join: "space" },
      );
    }
    return {
      id: "everywhere",
      icon: "public",
      title: "KS_GROUP_EVERYWHERE",
      rows,
    };
  }
}
