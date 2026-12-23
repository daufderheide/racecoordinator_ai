import {
  EditorNavScroll,
  SectionSelection,
} from "@app/components/shared/editor-section-nav/editor-nav-scroll";
import {
  EditorNavGroup,
  EditorNavOption,
  EditorTab,
} from "@app/components/shared/editor-section-nav/editor-section-nav.component";
import { TranslationService } from "@app/services/translation.service";

/** One card on an editor page: its element id and the key of its title. */
export interface CardNavSection {
  id: string;
  titleKey: string;
  /** A literal title (such as "Arduino 1") shown instead of translating titleKey. */
  title?: string;
  /** Parts inside the card, listed under it in the menu (element id and title key). */
  children?: CardNavSection[];
}

/** A band of cards, such as "Profile" or "Sounds". */
export interface CardNavGroup {
  id: string;
  labelKey: string;
  sections: CardNavSection[];
}

/** Default closest field/group box lit up around an option found by search. */
export const DEFAULT_EDITOR_SEARCH_HIGHLIGHT =
  ".editor-section, .control-group, .config-section, .card-group, .audio-section, .stat-item, .club-id";

export interface EditorCardNavConfig {
  groups: CardNavGroup[];
  /** CSS selector of the element the cards scroll in. */
  container: string;
  /** Where the open/closed state of the cards is remembered. */
  storageKey: string;
  translation: TranslationService;
  /** Cards that start closed when nothing is remembered yet; all others start open. */
  closedByDefault?: string[];
  /** Searchable options; when given, the menu's search box finds them. */
  options?: () => EditorNavOption[];
  /**
   * CSS selector of the box lit up around an option found by the search (its nearest match, such
   * as the field with its label); without it the option's own element is lit up.
   */
  highlightClosest?: string;
}

/**
 * The left column's section menu for an editor built from cards: which cards are open (and
 * remembered), which one is in view, and opening and scrolling to a card or an option.
 */
export class EditorCardNav {
  activeSectionId: string | null;
  activeOptionId: string | null = null;
  /** The menu folded to its header bar. */
  navCollapsed = false;
  private readonly open: Record<string, boolean>;
  private groupList: CardNavGroup[];
  private scrollUntil = 0;
  private sectionLookupCache?: Map<string, SectionSelection>;
  private cache?: {
    lang: string;
    groups: EditorNavGroup[];
    options: EditorNavOption[];
  };

  constructor(private readonly cfg: EditorCardNavConfig) {
    this.groupList = cfg.groups;
    this.activeSectionId = this.sectionIds()[0] ?? null;
    this.open = this.load();
  }

  sectionIds(): string[] {
    return this.groupList.flatMap((g) => g.sections.map((s) => s.id));
  }

  /**
   * Replaces the menu's groups, for pages whose cards come and go (such as one card per
   * hardware interface). Remembered open/closed states are kept.
   */
  setGroups(groups: CardNavGroup[]): void {
    this.groupList = groups;
    this.cache = undefined;
    this.sectionLookupCache = undefined;
    const ids = this.sectionIds();
    if (!this.activeSectionId || !ids.includes(this.activeSectionId)) {
      this.activeSectionId = ids[0] ?? null;
    }
  }

  /** Clears the cached translated groups and options so dynamic options rebuild. */
  invalidateOptions(): void {
    this.cache = undefined;
  }

  get groups(): EditorNavGroup[] {
    return this.translated().groups;
  }

  get options(): EditorNavOption[] {
    return this.translated().options;
  }

  isOpen(id: string): boolean {
    return this.open[id] ?? !(this.cfg.closedByDefault ?? []).includes(id);
  }

  setOpen(id: string, open: boolean): void {
    this.open[id] = open;
    this.save();
  }

  get allOpen(): boolean {
    return this.sectionIds().every((id) => this.isOpen(id));
  }

  /** Opens every card, or closes them all when all are open. */
  toggleAll(): void {
    const open = !this.allOpen;
    for (const id of this.sectionIds()) this.open[id] = open;
    this.save();
  }

  /** Opens a card (never closes one) and scrolls to it. */
  openSection(id: string): void {
    this.highlightForHelp(id, true);
    setTimeout(() =>
      EditorNavScroll.scrollContainerTo(
        this.cfg.container,
        document.getElementById(id),
        24,
      ),
    );
  }

  /**
   * Selects a section for guided help without issuing a smooth scroll, and
   * pauses scroll-spy briefly so help scrolls near the end of the page don't
   * jump the LHS menu highlight to a lower card.
   */
  highlightForHelp(id: string, open = true): void {
    if (open) this.setOpen(id, true);
    this.activeSectionId = id;
    this.activeOptionId = null;
    this.scrollUntil = Date.now() + EditorNavScroll.SCROLL_SETTLE_MS;
  }

  /** Opens the option's card, scrolls to the option and highlights it briefly. */
  openOption(option: EditorNavOption): void {
    this.setOpen(option.sectionId, true);
    this.activeSectionId = option.sectionId;
    this.activeOptionId = option.id;
    this.scrollUntil = Date.now() + EditorNavScroll.SCROLL_SETTLE_MS;
    setTimeout(() => {
      const optionEl = document.getElementById(option.id);
      const sectionEl = document.getElementById(option.sectionId);
      const isSectionOnly = !optionEl || option.id === option.sectionId;
      const target = isSectionOnly ? sectionEl : optionEl;
      EditorNavScroll.scrollContainerTo(
        this.cfg.container,
        target,
        isSectionOnly ? 24 : 96,
      );
      const selector =
        this.cfg.highlightClosest ?? DEFAULT_EDITOR_SEARCH_HIGHLIGHT;
      const box =
        !isSectionOnly && optionEl
          ? (optionEl.closest(selector) ?? optionEl)
          : sectionEl;
      if (box) EditorNavScroll.flashHighlight(box);
    });
  }

  onScroll(event: Event): void {
    if (Date.now() < this.scrollUntil) return;
    const id = EditorNavScroll.sectionInView(
      event.target as Element,
      this.sectionIds(),
    );
    if (id && id !== this.activeSectionId) this.activeSectionId = id;
  }

  /**
   * Highlights the section (and any nested child section) containing the clicked element.
   * Returns true when the active highlight changed.
   */
  onContentClick(event: Event): boolean {
    const boundary =
      event.currentTarget instanceof Element ? event.currentTarget : null;
    const hit = EditorNavScroll.sectionForTarget(
      event.target,
      this.sectionLookup(),
      boundary,
    );
    if (!hit) return false;
    const changed =
      hit.sectionId !== this.activeSectionId ||
      hit.childId !== this.activeOptionId;
    this.activeSectionId = hit.sectionId;
    this.activeOptionId = hit.childId;
    this.scrollUntil = Date.now() + EditorNavScroll.CLICK_SETTLE_MS;
    return changed;
  }

  private sectionLookup(): Map<string, SectionSelection> {
    if (!this.sectionLookupCache) {
      this.sectionLookupCache = EditorNavScroll.buildSectionLookup(
        this.groupList,
      );
    }
    return this.sectionLookupCache;
  }

  private load(): Record<string, boolean> {
    try {
      const raw = localStorage.getItem(this.cfg.storageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  private save(): void {
    try {
      localStorage.setItem(this.cfg.storageKey, JSON.stringify(this.open));
    } catch {
      // Storage full or blocked: the state only lasts this visit.
    }
  }

  /** Groups and options in the current language, rebuilt when the language changes. */
  private translated() {
    const t = this.cfg.translation;
    const first = this.groupList[0]?.labelKey ?? "";
    const lang = t.translate(first);
    const mapTab = (s: CardNavSection): EditorTab => ({
      id: s.id,
      label: s.title ?? t.translate(s.titleKey),
      ...(s.children?.length ? { children: s.children.map(mapTab) } : {}),
    });
    if (this.cache?.lang !== lang) {
      this.cache = {
        lang,
        groups: this.groupList.map((g) => ({
          id: g.id,
          label: t.translate(g.labelKey),
          items: g.sections.map(mapTab),
        })),
        options: this.cfg.options?.() ?? [],
      };
    }
    return this.cache;
  }
}
